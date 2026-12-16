/// <reference types="vite/client" />
// Teste pentru importul datelor initiale (D9 + D6): deduplicare dupa osmId / sourceId, completarea campurilor de
// sursa fara suprascriere, clearTestData cu check-in-uri. Foloseste fisierele reale din public/data si data/.
import { describe, expect, it, vi } from "vitest";
import { api, internal } from "./_generated/api";
import { setup, insertPlace } from "./test.setup";
import geo from "../public/data/study-places.geojson";
import testFile from "../data/test-data.json";

// vitest nu stie sa importe fisiere .geojson (vitest.config.ts nu are un plugin pentru ele; Convex le include in bundle ca JSON),
// asa ca modulul se inlocuieste cu continutul real al fisierului, citit ca text (?raw). Acelasi lucru pentru importData.ts.
vi.mock("../public/data/study-places.geojson", async () => ({
  default: JSON.parse((await import("../public/data/study-places.geojson?raw")).default),
}));

const features = (geo as { features: { properties: { source?: string; osmId?: string; sourceId?: string; permanentlyClosed?: boolean; website?: string | null } }[] }).features;

describe("importData:places", () => {
  it("importa tot GeoJSON-ul, apoi a doua rulare nu schimba nimic", async () => {
    const t = setup();
    const first = await t.mutation(internal.importData.places, {});
    expect(first).toEqual({ added: features.length, updated: 0, skipped: 0 });
    const second = await t.mutation(internal.importData.places, {});
    expect(second).toEqual({ added: 0, updated: 0, skipped: features.length });

    const places = await t.run((ctx) => ctx.db.query("places").collect());
    expect(places).toHaveLength(features.length);
    // sourceId unic, source setat, permanentlyClosed doar la cele inchise
    expect(new Set(places.map((p) => p.sourceId)).size).toBe(features.length);
    expect(places.every((p) => p.source !== undefined)).toBe(true);
    const closed = features.filter((f) => f.properties.permanentlyClosed).length;
    expect(closed).toBe(3);
    expect(places.filter((p) => p.permanentlyClosed === true)).toHaveLength(closed);
    const overture = places.filter((p) => p.source === "overture");
    expect(overture.length).toBeGreaterThan(0);
    expect(overture.every((p) => p.osmId === undefined && p.sourceId!.startsWith("overture/"))).toBe(true);
    expect(places.filter((p) => p.website).length).toBe(features.filter((f) => f.properties.website).length);
  });

  it("un loc existent primeste source/sourceId/website lipsa, dar nu suprascrie ce exista", async () => {
    const t = setup();
    const withSite = features.find((f) => f.properties.osmId && f.properties.website)!.properties;
    const other = features.find((f) => f.properties.osmId && f.properties.osmId !== withSite.osmId)!.properties;
    // loc vechi, fara campurile noi (ca inainte de D9) + un loc cu website si sursa setate de admin
    await t.run(async (ctx) => {
      const base = { type: "cafe" as const, address: "", lat: 44.43, lng: 26.1, description: "", openingHours: "", reviewCount: 0,
        avgRatings: { crowdedness: 0, outlets: 0, quietness: 0, wifi: 0, safety: 0 } };
      await ctx.db.insert("places", { ...base, name: "vechi", osmId: withSite.osmId });
      await ctx.db.insert("places", { ...base, name: "editat", osmId: other.osmId, source: "admin", sourceId: "admin/x", website: "https://admin.example" });
    });
    const res = await t.mutation(internal.importData.places, {});
    expect(res.added).toBe(features.length - 2);
    expect(res.updated).toBe(2); // ambele au adresa goala, deci primesc adresa din GeoJSON (regula "prelungire")
    const places = await t.run((ctx) => ctx.db.query("places").collect());
    const old = places.find((p) => p.osmId === withSite.osmId)!;
    expect(old.name).toBe("vechi");
    expect(old.source).toBe("osm");
    expect(old.sourceId).toBe(`osm/${withSite.osmId}`);
    expect(old.website).toBe(withSite.website);
    const edited = places.find((p) => p.osmId === other.osmId)!;
    expect(edited.source).toBe("admin");
    expect(edited.sourceId).toBe("admin/x");
    expect(edited.website).toBe("https://admin.example");
  });

  it("deduplica dupa sourceId cand locul nu are osmId (Overture)", async () => {
    const t = setup();
    const ov = features.find((f) => f.properties.source === "overture")!.properties;
    await t.run((ctx) =>
      ctx.db.insert("places", { name: "deja aici", type: "library", address: "", lat: 44.43, lng: 26.1, description: "", openingHours: "",
        reviewCount: 0, avgRatings: { crowdedness: 0, outlets: 0, quietness: 0, wifi: 0, safety: 0 }, sourceId: ov.sourceId }),
    );
    await t.mutation(internal.importData.places, {});
    const same = await t.run((ctx) => ctx.db.query("places").withIndex("by_sourceId", (q) => q.eq("sourceId", ov.sourceId)).collect());
    expect(same).toHaveLength(1);
    expect(same[0].name).toBe("deja aici");
    expect(same[0].source).toBe("overture"); // lipsea, s-a completat
  });
});

describe("importData:testData / clearTestData", () => {
  it("importa check-in-urile fictive o singura data si toate sunt incheiate", async () => {
    const t = setup();
    await t.mutation(internal.importData.places, {});
    const first = await t.mutation(internal.importData.testData, {});
    expect(first.checkIns).toBe(testFile.checkIns.length);
    expect(first.checkInsWithoutPlace).toBe(0);
    const second = await t.mutation(internal.importData.testData, {});
    expect(second.checkIns).toBe(0); // idempotent
    expect(second.reviews).toBe(0);

    await t.run(async (ctx) => {
      const rows = await ctx.db.query("checkIns").collect();
      expect(rows).toHaveLength(testFile.checkIns.length);
      expect(rows.every((r) => r.endedAt !== undefined && r.endedAt >= r.createdAt)).toBe(true);
      // contorul "acum" ramane neatins
      const places = await ctx.db.query("places").collect();
      expect(places.every((p) => (p.checkInsNow ?? 0) === 0)).toBe(true);
    });
    // check-in-urile se vad in statisticile publice (care numara si check-in-urile incheiate)
    const st = await t.query(api.checkins.stats, {});
    expect(st.total).toBe(testFile.checkIns.length);
    expect(st.busiestNow).toEqual([]);
  }, 60_000);

  it("importul in felii (part/from/limit si testDataChunked) da acelasi rezultat ca importul intr-o singura tranzactie", { timeout: 120_000 }, async () => {
    const t = setup();
    await t.mutation(internal.importData.places, {});
    const users = await t.mutation(internal.importData.testData, { part: "users" });
    expect(users.reviews).toBe(0);
    expect(users.checkIns).toBe(0);
    const r1 = await t.mutation(internal.importData.testData, { part: "reviews", from: 0, limit: 300 });
    const r2 = await t.mutation(internal.importData.testData, { part: "reviews", from: 300, limit: 10_000 });
    expect(r1.reviews).toBe(300);
    expect(r1.checkIns).toBe(0);
    expect(r1.reviews + r2.reviews).toBe(testFile.reviews.length);
    // restul (check-in-uri) in felii, prin actiune; recenziile deja importate nu se dubleaza
    const total = await t.action(internal.importData.testDataChunked, {});
    expect(total.reviews).toBe(0);
    expect(total.checkIns).toBe(testFile.checkIns.length);
    expect(total.users).toBe(testFile.users.length);
    const again = await t.mutation(internal.importData.testData, {});
    expect(again.reviews).toBe(0);
    expect(again.checkIns).toBe(0);
    await t.run(async (ctx) => {
      expect(await ctx.db.query("reviews").collect()).toHaveLength(testFile.reviews.length);
      expect(await ctx.db.query("checkIns").collect()).toHaveLength(testFile.checkIns.length);
    });
  });

  it("importa datele de test si le sterge cu tot cu check-in-uri", { timeout: 60_000 }, async () => {
    const t = setup();
    await t.mutation(internal.importData.places, {});
    const td = await t.mutation(internal.importData.testData, {});
    expect(td.reviews).toBeGreaterThan(0);

    // un check-in activ si unul incheiat pentru un utilizator fictiv + un utilizator real cu check-in activ
    const placeId = await insertPlace(t);
    const { testUserId, realUserId } = await t.run(async (ctx) => {
      const testUser = await ctx.db.query("users").withIndex("by_testUsername", (q) => q.gt("testUsername", "")).first();
      const real = await ctx.db.insert("users", { role: "student" });
      const now = Date.now();
      await ctx.db.insert("checkIns", { userId: testUser!._id, placeId, createdAt: now, expiresAt: now + 1000, distanceM: 10, auto: false });
      await ctx.db.insert("checkIns", { userId: testUser!._id, placeId, createdAt: now - 5000, expiresAt: now - 1000, endedAt: now - 1000, distanceM: 10, auto: true });
      await ctx.db.insert("checkIns", { userId: real, placeId, createdAt: now, expiresAt: now + 1000, distanceM: 10, auto: false });
      await ctx.db.patch("places", placeId, { checkInsNow: 2 });
      return { testUserId: testUser!._id, realUserId: real };
    });

    const cleared = await t.mutation(internal.importData.clearTestData, {});
    expect(cleared.users).toBe(td.users);
    expect(cleared.checkIns).toBe(td.checkIns + 2); // cele importate + cele 2 ale utilizatorului fictiv

    await t.run(async (ctx) => {
      expect(await ctx.db.get("users", testUserId)).toBeNull();
      expect(await ctx.db.get("users", realUserId)).not.toBeNull();
      const left = await ctx.db.query("checkIns").collect();
      expect(left).toHaveLength(1);
      expect(left[0].userId).toBe(realUserId);
      expect((await ctx.db.get("places", placeId))!.checkInsNow).toBe(1);
      expect(await ctx.db.query("reviews").collect()).toHaveLength(0);
    });
  });
});
