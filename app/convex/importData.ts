// Importul datelor initiale in BD (B11 + D6). Functii interne: se ruleaza doar din terminal
// (sau din dashboard-ul Convex), nu pot fi apelate din browser.
//
//   npx convex run importData:places        locurile din GeoJSON-ul D3/D9 (OSM + manuale + Overture), fara duplicate,
//                                            dupa osmId SAU sourceId (indexul by_sourceId); raspuns { added, updated, skipped }.
//                                            La un loc existent: completeaza adresa (regula "prelungire") si seteaza
//                                            source / sourceId / website / permanentlyClosed DOAR daca lipsesc, ca sa nu
//                                            suprascrie modificarile adminului sau ale proprietarului
//   npx convex run importData:testData      utilizatorii, recenziile si check-in-urile (toate incheiate) FICTIVE din data/test-data.json
//   npx convex run importData:clearTestData sterge toti utilizatorii fictivi (testUsername), recenziile, favoritele si
//                                            check-in-urile lor
//
// Fisierele sunt incluse in bundle la deploy (import JSON), deci dupa ce le regenerati
// cu scripturile din app/scripts/ trebuie sa rulati din nou `npx convex dev`.
// La `tsc -b` modulul ajunge in proiectul aplicatiei prin _generated/api.d.ts; declaratia pentru *.geojson trebuie sa-l urmeze.
// oxlint-disable-next-line typescript/triple-slash-reference
/// <reference path="./geojson.d.ts" />
import { v } from "convex/values";
import { internalAction, internalMutation, type MutationCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { fail } from "./errors";
import geo from "../public/data/study-places.geojson" with { type: "json" };
import testFile from "../data/test-data.json" with { type: "json" };

const KEYS = ["crowdedness", "outlets", "quietness", "wifi", "safety"] as const;
type PlaceType = "library" | "cafe" | "coworking";
type PlaceSource = "osm" | "overture" | "manual";

// Locurile din Overture nu au osmId; cele din OSM / lista manuala au osmId si sourceId (vezi scripts/scrape-places.mjs).
type GeoFeature = {
  geometry: { coordinates: [number, number] };
  properties: {
    osmId?: string;
    sourceId?: string;
    source?: PlaceSource;
    name: string;
    type: PlaceType;
    address: string | null;
    openingHours: string | null;
    description: string | null;
    website?: string | null;
    permanentlyClosed?: boolean;
  };
};

// Locul existent dupa osmId sau, daca nu are, dupa sourceId.
async function findExisting(ctx: MutationCtx, p: GeoFeature["properties"]) {
  if (p.osmId) {
    const byOsm = await ctx.db.query("places").withIndex("by_osmId", (q) => q.eq("osmId", p.osmId)).first();
    if (byOsm) return byOsm;
  }
  if (p.sourceId) {
    return await ctx.db.query("places").withIndex("by_sourceId", (q) => q.eq("sourceId", p.sourceId)).first();
  }
  return null;
}

// Aceeasi regula ca `validate` din reviews.ts (acolo nu e exportata, iar fisierul nu e al acestui modul):
// exact cele 5 criterii, fiecare un numar intreg intre 1 si 5.
function validateRatings(ratings: Record<string, unknown>, where: string) {
  const keys = Object.keys(ratings);
  if (keys.length !== KEYS.length || !KEYS.every((k) => k in ratings)) {
    fail(`Date de test invalide (${where}): criteriile trebuie să fie exact ${KEYS.join(", ")}`);
  }
  for (const k of KEYS) {
    const x = ratings[k];
    if (typeof x !== "number" || !Number.isInteger(x) || x < 1 || x > 5) {
      fail(`Date de test invalide (${where}): rating ${k} = ${String(x)} (trebuie să fie întreg între 1 și 5)`);
    }
  }
}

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
    let updated = 0;
    let skipped = 0;
    for (const f of (geo as { features: GeoFeature[] }).features) {
      const p = f.properties;
      if (!p.osmId && !p.sourceId) fail(`Loc fără osmId și fără sourceId în GeoJSON: ${p.name}`);
      const existing = await findExisting(ctx, p);
      if (existing) {
        // Un loc existent nu e suprascris. Se completeaza doar: adresa, daca cea noua o prelungeste pe cea din BD
        // (ex. "Strada X" -> "Strada X 22"; o adresa schimbata de un admin nu se atinge), si campurile de sursa
        // (source, sourceId, website, permanentlyClosed) care lipsesc cu totul.
        const patch: {
          address?: string;
          source?: PlaceSource;
          sourceId?: string;
          website?: string;
          permanentlyClosed?: boolean;
        } = {};
        const next = p.address ?? "";
        if (next !== existing.address && next.startsWith(existing.address)) patch.address = next;
        if (existing.source === undefined && p.source) patch.source = p.source;
        if (existing.sourceId === undefined && p.sourceId) patch.sourceId = p.sourceId;
        if (existing.website === undefined && p.website) patch.website = p.website;
        if (existing.permanentlyClosed === undefined && p.permanentlyClosed === true) patch.permanentlyClosed = true;
        if (Object.keys(patch).length > 0) {
          await ctx.db.patch("places", existing._id, patch);
          updated++;
        } else {
          skipped++;
        }
        continue;
      }
      const [lng, lat] = f.geometry.coordinates;
      await ctx.db.insert("places", {
        ...(p.osmId ? { osmId: p.osmId } : {}),
        name: p.name,
        type: p.type,
        address: p.address ?? "",
        lat,
        lng,
        description: p.description ?? "",
        openingHours: p.openingHours ?? "",
        avgRatings: { crowdedness: 0, outlets: 0, quietness: 0, wifi: 0, safety: 0 },
        reviewCount: 0,
        ...(p.source ? { source: p.source } : {}),
        ...(p.sourceId ? { sourceId: p.sourceId } : {}),
        ...(p.website ? { website: p.website } : {}),
        ...(p.permanentlyClosed === true ? { permanentlyClosed: true } : {}),
      });
      added++;
    }
    return { added, updated, skipped };
  },
});

// `part`, `from`, `limit` (optionale) proceseaza doar o felie din fisier: o singura tranzactie cu ~2700 de scrieri poate
// depasi limita serverului ("too many system operations"), iar `testDataChunked` o ruleaza in felii. Fara argumente = tot.
export const testData = internalMutation({
  args: { part: v.optional(v.union(v.literal("users"), v.literal("reviews"), v.literal("checkIns"))), from: v.optional(v.number()), limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const slice = <T,>(part: "reviews" | "checkIns", all: T[]): T[] => {
      if (args.part !== undefined && args.part !== part) return [];
      if (args.part === undefined) return all;
      const from = Math.max(0, Math.floor(args.from ?? 0));
      return all.slice(from, from + Math.max(1, Math.floor(args.limit ?? all.length)));
    };
    // 0. validare completa INAINTE de orice scriere: nimic nu se insereaza daca fisierul are o problema
    const usernames = new Set(testFile.users.map((u) => u.username));
    testFile.reviews.forEach((r, i) => {
      const where = `recenzia #${i + 1}, ${r.username} la ${r.placeOsmId}`;
      if (!usernames.has(r.username)) fail(`Date de test invalide (${where}): utilizator inexistent în fișier`);
      validateRatings(r.ratings, where);
      if (typeof r.comment === "string" && r.comment.length > 2000) {
        fail(`Date de test invalide (${where}): comentariu prea lung`);
      }
      if (!Number.isFinite(r.createdAt)) fail(`Date de test invalide (${where}): createdAt lipsă`);
    });
    // check-in-urile: toate incheiate (altfel ar strica contorul "acum"), cu crowdNow 1–5 si distanta pozitiva
    testFile.checkIns.forEach((c, i) => {
      const where = `check-in-ul #${i + 1}, ${c.username} la ${c.placeOsmId}`;
      if (!usernames.has(c.username)) fail(`Date de test invalide (${where}): utilizator inexistent în fișier`);
      if (!Number.isFinite(c.createdAt) || !Number.isFinite(c.endedAt) || c.endedAt < c.createdAt) {
        fail(`Date de test invalide (${where}): check-in neîncheiat sau cu intervalul inversat`);
      }
      const crowd = (c as { crowdNow?: number }).crowdNow;
      if (crowd !== undefined && (!Number.isInteger(crowd) || crowd < 1 || crowd > 5)) {
        fail(`Date de test invalide (${where}): crowdNow trebuie să fie întreg între 1 și 5`);
      }
      if (!Number.isFinite(c.distanceM) || c.distanceM < 0) fail(`Date de test invalide (${where}): distanceM invalid`);
    });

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
    for (const r of slice("reviews", testFile.reviews)) {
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
    if (missingPlace > 0 && added === 0 && args.part !== "checkIns") {
      fail("Locurile nu sunt în baza de date. Rulați întâi: npx convex run importData:places");
    }

    // 3. check-in-urile (toate incheiate: checkInsNow nu se schimba); cheia de idempotenta = (utilizator, loc, createdAt)
    let checkInsAdded = 0;
    let checkInsWithoutPlace = 0;
    type FileCheckIn = { username: string; placeOsmId: string; createdAt: number; endedAt: number; crowdNow?: number; auto: boolean; distanceM: number };
    for (const c of slice<FileCheckIn>("checkIns", testFile.checkIns as FileCheckIn[])) {
      if (!placeIds.has(c.placeOsmId)) {
        const place = await ctx.db.query("places").withIndex("by_osmId", (q) => q.eq("osmId", c.placeOsmId)).first();
        placeIds.set(c.placeOsmId, place?._id ?? null);
      }
      const placeId = placeIds.get(c.placeOsmId);
      if (!placeId) {
        checkInsWithoutPlace++;
        continue;
      }
      const userId = userIds.get(c.username)!;
      const same = await ctx.db
        .query("checkIns")
        .withIndex("by_user_and_place", (q) => q.eq("userId", userId).eq("placeId", placeId))
        .take(500);
      if (same.some((x) => x.createdAt === c.createdAt)) continue;
      await ctx.db.insert("checkIns", {
        userId,
        placeId,
        createdAt: c.createdAt,
        expiresAt: c.createdAt + 2 * 60 * 60 * 1000,
        endedAt: c.endedAt,
        ...(c.crowdNow !== undefined ? { crowdNow: c.crowdNow } : {}),
        distanceM: c.distanceM,
        auto: c.auto,
      });
      checkInsAdded++;
    }
    return {
      users: userIds.size,
      reviews: added,
      placesUpdated: touched.size,
      reviewsWithoutPlace: missingPlace,
      checkIns: checkInsAdded,
      checkInsWithoutPlace,
    };
  },
});

// Sterge TOTI utilizatorii fictivi din BD (cei cu testUsername setat), cu recenziile, favoritele si check-in-urile lor,
// nu doar cei din fisierul curent:
// dupa o regenerare cu alta samanta, utilizatorii vechi ar ramane altfel in BD, cu recenziile lor.
// Utilizatorii reali nu au testUsername si nu sunt atinsi.
export const clearTestData = internalMutation({
  args: {},
  handler: async (ctx) => {
    const touched = new Set<Id<"places">>();
    let users = 0;
    let reviews = 0;
    let checkIns = 0;
    const testUsers = await ctx.db
      .query("users")
      .withIndex("by_testUsername", (q) => q.gt("testUsername", ""))
      .take(5000);
    for (const user of testUsers) {
      for (const r of await ctx.db.query("reviews").withIndex("by_user", (q) => q.eq("userId", user._id)).take(1000)) {
        await ctx.db.delete("reviews", r._id);
        touched.add(r.placeId);
        reviews++;
      }
      for (const f of await ctx.db.query("favorites").withIndex("by_user", (q) => q.eq("userId", user._id)).take(1000)) {
        await ctx.db.delete("favorites", f._id);
      }
      // check-in-urile fictive; cele active scad contorul locului (checkInsNow)
      for (const c of await ctx.db.query("checkIns").withIndex("by_user", (q) => q.eq("userId", user._id)).take(1000)) {
        if (c.endedAt === undefined) {
          const place = await ctx.db.get("places", c.placeId);
          if (place) await ctx.db.patch("places", c.placeId, { checkInsNow: Math.max(0, (place.checkInsNow ?? 0) - 1) });
        }
        await ctx.db.delete("checkIns", c._id);
        checkIns++;
      }
      await ctx.db.delete("users", user._id);
      users++;
    }
    for (const placeId of touched) await recompute(ctx, placeId);
    return { users, reviews, checkIns, placesUpdated: touched.size };
  },
});

type TestDataResult = { users: number; reviews: number; placesUpdated: number; reviewsWithoutPlace: number; checkIns: number; checkInsWithoutPlace: number };

// Aceleasi date ca `testData`, dar in felii de cate 250 (fiecare in tranzactia ei): `npx convex run importData:testDataChunked`.
// Idempotent, ca `testData`. Se foloseste cand importul intr-o singura tranzactie depaseste limita serverului.
export const testDataChunked = internalAction({
  args: {},
  handler: async (ctx): Promise<{ users: number; reviews: number; checkIns: number; reviewsWithoutPlace: number; checkInsWithoutPlace: number }> => {
    const CHUNK = 250;
    const total = { users: 0, reviews: 0, checkIns: 0, reviewsWithoutPlace: 0, checkInsWithoutPlace: 0 };
    const first: TestDataResult = await ctx.runMutation(internal.importData.testData, { part: "users" });
    total.users = first.users;
    for (let from = 0; from < testFile.reviews.length; from += CHUNK) {
      const r: TestDataResult = await ctx.runMutation(internal.importData.testData, { part: "reviews", from, limit: CHUNK });
      total.reviews += r.reviews;
      total.reviewsWithoutPlace += r.reviewsWithoutPlace;
    }
    for (let from = 0; from < testFile.checkIns.length; from += CHUNK) {
      const r: TestDataResult = await ctx.runMutation(internal.importData.testData, { part: "checkIns", from, limit: CHUNK });
      total.checkIns += r.checkIns;
      total.checkInsWithoutPlace += r.checkInsWithoutPlace;
    }
    return total;
  },
});
