// Importul datelor initiale in BD (B11 + D6). Functii interne: se ruleaza doar din terminal
// (sau din dashboard-ul Convex), nu pot fi apelate din browser.
//
//   npx convex run importData:places        locurile din GeoJSON-ul D3 (fara duplicate, dupa osmId)
//   npx convex run importData:testData      utilizatorii si recenziile FICTIVE din data/test-data.json
//   npx convex run importData:clearTestData sterge tot ce a adaugat testData
//
// Fisierele sunt incluse in bundle la deploy (import JSON), deci dupa ce le regenerati
// cu scripturile din app/scripts/ trebuie sa rulati din nou `npx convex dev`.
import { internalMutation, type MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import geo from "../public/data/study-places.geojson" with { type: "json" };
import testFile from "../data/test-data.json" with { type: "json" };

const KEYS = ["crowdedness", "outlets", "quietness", "wifi", "safety"] as const;
type PlaceType = "library" | "cafe" | "coworking";

type GeoFeature = {
  geometry: { coordinates: [number, number] };
  properties: {
    osmId: string;
    name: string;
    type: PlaceType;
    address: string | null;
    openingHours: string | null;
    description: string | null;
  };
};

// Recalculeaza avgRatings si reviewCount pentru un loc (aceeasi regula ca in reviews:add).
async function recompute(ctx: MutationCtx, placeId: Id<"places">) {
  const all = await ctx.db.query("reviews").withIndex("by_place", (q) => q.eq("placeId", placeId)).take(1000);
  const avg = { crowdedness: 0, outlets: 0, quietness: 0, wifi: 0, safety: 0 };
  if (all.length > 0) {
    for (const k of KEYS) avg[k] = Math.round((all.reduce((s, r) => s + r.ratings[k], 0) / all.length) * 100) / 100;
  }
  await ctx.db.patch("places", placeId, { avgRatings: avg, reviewCount: all.length });
}

export const places = internalMutation({
  args: {},
  handler: async (ctx) => {
    let added = 0;
    let skipped = 0;
    for (const f of (geo as { features: GeoFeature[] }).features) {
      const p = f.properties;
      const existing = await ctx.db
        .query("places")
        .withIndex("by_osmId", (q) => q.eq("osmId", p.osmId))
        .first();
      if (existing) {
        skipped++;
        continue;
      }
      const [lng, lat] = f.geometry.coordinates;
      await ctx.db.insert("places", {
        osmId: p.osmId,
        name: p.name,
        type: p.type,
        address: p.address ?? "",
        lat,
        lng,
        description: p.description ?? "",
        openingHours: p.openingHours ?? "",
        avgRatings: { crowdedness: 0, outlets: 0, quietness: 0, wifi: 0, safety: 0 },
        reviewCount: 0,
      });
      added++;
    }
    return { added, skipped };
  },
});

export const testData = internalMutation({
  args: {},
  handler: async (ctx) => {
    // 1. utilizatorii fictivi (o singura data, dupa testUsername)
    const userIds = new Map<string, Id<"users">>();
    for (const u of testFile.users) {
      const existing = await ctx.db
        .query("users")
        .withIndex("by_testUsername", (q) => q.eq("testUsername", u.username))
        .first();
      userIds.set(
        u.username,
        existing?._id ??
          (await ctx.db.insert("users", { testUsername: u.username, role: u.role === "admin" ? "admin" : "student" })),
      );
    }

    // 2. recenziile, pe locurile deja importate cu importData:places
    const placeIds = new Map<string, Id<"places"> | null>();
    const touched = new Set<Id<"places">>();
    let added = 0;
    let missingPlace = 0;
    for (const r of testFile.reviews) {
      if (!placeIds.has(r.placeOsmId)) {
        const place = await ctx.db
          .query("places")
          .withIndex("by_osmId", (q) => q.eq("osmId", r.placeOsmId))
          .first();
        placeIds.set(r.placeOsmId, place?._id ?? null);
      }
      const placeId = placeIds.get(r.placeOsmId);
      if (!placeId) {
        missingPlace++;
        continue;
      }
      const userId = userIds.get(r.username)!;
      const existing = await ctx.db
        .query("reviews")
        .withIndex("by_place_and_user", (q) => q.eq("placeId", placeId).eq("userId", userId))
        .first();
      if (existing) continue; // un utilizator are cel mult o recenzie per loc
      await ctx.db.insert("reviews", { placeId, userId, ratings: r.ratings, comment: r.comment ?? "", createdAt: r.createdAt });
      touched.add(placeId);
      added++;
    }

    for (const placeId of touched) await recompute(ctx, placeId);
    if (missingPlace > 0 && added === 0) {
      throw new Error("Locurile nu sunt in BD. Rulati intai: npx convex run importData:places");
    }
    return { users: userIds.size, reviews: added, placesUpdated: touched.size, reviewsWithoutPlace: missingPlace };
  },
});

export const clearTestData = internalMutation({
  args: {},
  handler: async (ctx) => {
    const touched = new Set<Id<"places">>();
    let users = 0;
    let reviews = 0;
    for (const u of testFile.users) {
      const user = await ctx.db
        .query("users")
        .withIndex("by_testUsername", (q) => q.eq("testUsername", u.username))
        .first();
      if (!user) continue;
      for (const r of await ctx.db.query("reviews").withIndex("by_user", (q) => q.eq("userId", user._id)).take(1000)) {
        await ctx.db.delete("reviews", r._id);
        touched.add(r.placeId);
        reviews++;
      }
      for (const f of await ctx.db.query("favorites").withIndex("by_user", (q) => q.eq("userId", user._id)).take(1000)) {
        await ctx.db.delete("favorites", f._id);
      }
      await ctx.db.delete("users", user._id);
      users++;
    }
    for (const placeId of touched) await recompute(ctx, placeId);
    return { users, reviews };
  },
});
