import { afterEach, expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { insertPlace, setup, userClient, zeroRatings, type T } from "./test.setup";

afterEach(() => {
  vi.useRealTimers();
});

const r5 = { crowdedness: 5, outlets: 5, quietness: 5, wifi: 5, safety: 5 };
const newPlace = { name: "Bibliotecă nouă", type: "library" as const, address: "Str. Test 2", lat: 44.43, lng: 26.1 };

async function rated(t: T, placeId: Id<"places">, ratings: typeof zeroRatings, reviewCount = 1) {
  await t.run((ctx) => ctx.db.patch("places", placeId, { avgRatings: ratings, reviewCount }));
}

test("list, get, listGeoJson cu campurile noi", async () => {
  const t = setup();
  const a = await insertPlace(t, { name: "A" });
  const b = await insertPlace(t, { name: "B" });
  await t.run((ctx) => ctx.db.patch("places", b, { permanentlyClosed: true, checkInsNow: 3 }));
  expect(await t.query(api.places.list, {})).toHaveLength(2);
  expect((await t.query(api.places.get, { placeId: a }))?.name).toBe("A");
  await t.run((ctx) => ctx.db.delete("places", a));
  expect(await t.query(api.places.get, { placeId: a })).toBeNull();
  const geo = await t.query(api.places.listGeoJson, {});
  expect(geo.type).toBe("FeatureCollection");
  expect(geo.features).toHaveLength(1);
  expect(geo.features[0].properties).toMatchObject({ permanentlyClosed: true, temporarilyClosed: false, checkInsNow: 3, name: "B" });
  expect(geo.features[0].geometry.coordinates).toEqual([26.1025, 44.4355]);
});

test("filter: tip, praguri, BUG-08 includeUnrated", async () => {
  const t = setup();
  const lib = await insertPlace(t, { name: "Lib", type: "library" });
  const cafe = await insertPlace(t, { name: "Cafe", type: "cafe" });
  const unrated = await insertPlace(t, { name: "Nou", type: "cafe" });
  await rated(t, lib, { ...r5, wifi: 2 });
  await rated(t, cafe, { ...r5, wifi: 5 });
  const names = async (args: Parameters<typeof t.query<typeof api.places.filter>>[1]) =>
    (await t.query(api.places.filter, args)).map((p) => p.name).sort();
  expect(await names({})).toEqual(["Cafe", "Lib", "Nou"]);
  expect(await names({ type: "cafe" })).toEqual(["Cafe", "Nou"]);
  expect(await names({ minRatings: { wifi: 4 } })).toEqual(["Cafe"]);
  expect(await names({ minRatings: { wifi: 4 }, includeUnrated: false })).toEqual(["Cafe"]);
  expect(await names({ minRatings: { wifi: 4 }, includeUnrated: true })).toEqual(["Cafe", "Nou"]);
  expect(await names({ type: "cafe", minRatings: { quietness: 5 }, includeUnrated: true })).toEqual(["Cafe", "Nou"]);
  void unrated;
});

test("nearest: sortare, km, tip, limit, locuri inchise, minRatings", async () => {
  const t = setup();
  const near = await insertPlace(t, { name: "Aproape", lat: 44.4355, lng: 26.1025 });
  const mid = await insertPlace(t, { name: "Mijloc", lat: 44.4455, lng: 26.1025, type: "library" });
  await insertPlace(t, { name: "Departe", lat: 44.5, lng: 26.1025 });
  const closed = await insertPlace(t, { name: "Inchis", lat: 44.4356, lng: 26.1025 });
  const temp = await insertPlace(t, { name: "Temporar", lat: 44.4357, lng: 26.1025 });
  await t.run(async (ctx) => {
    await ctx.db.patch("places", closed, { permanentlyClosed: true });
    await ctx.db.patch("places", temp, { temporarilyClosed: true });
  });
  const one = await t.query(api.places.nearest, { lat: 44.4355, lng: 26.1025 });
  expect(one.map((r) => r.place.name)).toEqual(["Aproape"]);
  expect(one[0].km).toBeCloseTo(0, 3);
  const three = await t.query(api.places.nearest, { lat: 44.4355, lng: 26.1025, limit: 3 });
  expect(three.map((r) => r.place.name)).toEqual(["Aproape", "Mijloc", "Departe"]);
  expect(three[1].km).toBeGreaterThan(1.0);
  expect(three[1].km).toBeLessThan(1.2);
  const lib = await t.query(api.places.nearest, { lat: 44.4355, lng: 26.1025, limit: 3, type: "library" });
  expect(lib.map((r) => r.place.name)).toEqual(["Mijloc"]);
  await rated(t, mid, r5);
  const rated4 = await t.query(api.places.nearest, { lat: 44.4355, lng: 26.1025, limit: 3, minRatings: { wifi: 4 } });
  expect(rated4.map((r) => r.place.name)).toEqual(["Mijloc"]);
  void near;
});

test("BUG-12: nearest refuza limite invalide", async () => {
  const t = setup();
  await insertPlace(t);
  for (const limit of [NaN, 0, -1, 1.5, 21]) {
    await expect(t.query(api.places.nearest, { lat: 44.43, lng: 26.1, limit })).rejects.toThrow(/între 1 și 20/);
  }
  expect(await t.query(api.places.nearest, { lat: 44.43, lng: 26.1, limit: 20 })).toHaveLength(1);
  expect(await t.query(api.places.nearest, { lat: 44.43, lng: 26.1, limit: 1 })).toHaveLength(1);
  await expect(t.query(api.places.nearest, { lat: 200, lng: 26.1 })).rejects.toThrow(/Coordonate invalide/);
});

test("create: doar adminul; validare; source admin; website", async () => {
  const t = setup();
  const student = await userClient(t);
  const admin = await userClient(t, "admin");
  await expect(t.mutation(api.places.create, newPlace)).rejects.toThrow(/Neautentificat/);
  await expect(student.as.mutation(api.places.create, newPlace)).rejects.toThrow(/Doar adminul/);
  const id = await admin.as.mutation(api.places.create, { ...newPlace, name: "  Bibl  ", website: "https://x.ro" });
  const p = await t.query(api.places.get, { placeId: id });
  expect(p).toMatchObject({ name: "Bibl", source: "admin", website: "https://x.ro", description: "", reviewCount: 0 });
  await expect(admin.as.mutation(api.places.create, { ...newPlace, name: "   " })).rejects.toThrow(/Numele e obligatoriu/);
  await expect(admin.as.mutation(api.places.create, { ...newPlace, name: "x".repeat(121) })).rejects.toThrow(/cel mult 120/);
  await expect(admin.as.mutation(api.places.create, { ...newPlace, lat: 48, lng: 2 })).rejects.toThrow(/în București/);
  await expect(admin.as.mutation(api.places.create, { ...newPlace, lat: NaN })).rejects.toThrow(/Coordonate invalide/);
  await expect(admin.as.mutation(api.places.create, { ...newPlace, website: "ftp://x" })).rejects.toThrow(/http/);
  const noSite = await admin.as.mutation(api.places.create, newPlace);
  expect((await t.query(api.places.get, { placeId: noSite }))?.website).toBeUndefined();
});

test("update: admin, campuri noi, BUG-11 validare la update", async () => {
  const t = setup();
  const placeId = await insertPlace(t);
  const student = await userClient(t);
  const admin = await userClient(t, "admin");
  await expect(student.as.mutation(api.places.update, { placeId, name: "x" })).rejects.toThrow(/Doar adminul/);
  await admin.as.mutation(api.places.update, {
    placeId,
    name: " Nou ",
    type: "library",
    website: "http://a.ro",
    announcement: "Anunt",
    temporarilyClosed: true,
    permanentlyClosed: false,
    lat: 44.44,
  });
  expect(await t.query(api.places.get, { placeId })).toMatchObject({
    name: "Nou",
    type: "library",
    website: "http://a.ro",
    announcement: "Anunt",
    temporarilyClosed: true,
    permanentlyClosed: false,
    lat: 44.44,
    lng: 26.1025,
  });
  await expect(admin.as.mutation(api.places.update, { placeId, name: "" })).rejects.toThrow(/Numele e obligatoriu/);
  await expect(admin.as.mutation(api.places.update, { placeId, name: "x".repeat(121) })).rejects.toThrow(/cel mult 120/);
  await expect(admin.as.mutation(api.places.update, { placeId, description: "x".repeat(2001) })).rejects.toThrow(/cel mult 2000/);
  await expect(admin.as.mutation(api.places.update, { placeId, lat: 10 })).rejects.toThrow(/în București/);
  await expect(admin.as.mutation(api.places.update, { placeId, lng: NaN })).rejects.toThrow(/Coordonate invalide/);
  expect((await t.query(api.places.get, { placeId }))?.name).toBe("Nou");
  await t.run((ctx) => ctx.db.delete("places", placeId));
  await expect(admin.as.mutation(api.places.update, { placeId, name: "x" })).rejects.toThrow(/Loc inexistent/);
});

test("updateByOwner: proprietar si admin; ceilalti refuzati; validare", async () => {
  const t = setup();
  const placeId = await insertPlace(t);
  const owner = await userClient(t);
  const other = await userClient(t);
  const admin = await userClient(t, "admin");
  await t.run((ctx) => ctx.db.patch("places", placeId, { ownerId: owner.userId }));
  await expect(t.mutation(api.places.updateByOwner, { placeId, description: "x" })).rejects.toThrow(/Neautentificat/);
  await expect(other.as.mutation(api.places.updateByOwner, { placeId, description: "x" })).rejects.toThrow(/proprietarul/);
  await owner.as.mutation(api.places.updateByOwner, {
    placeId,
    description: " Descriere ",
    openingHours: "L-V 8-18",
    website: "https://loc.ro",
    announcement: "Inchis luni",
    temporarilyClosed: true,
  });
  expect(await t.query(api.places.get, { placeId })).toMatchObject({
    description: "Descriere",
    openingHours: "L-V 8-18",
    website: "https://loc.ro",
    announcement: "Inchis luni",
    temporarilyClosed: true,
  });
  await expect(owner.as.mutation(api.places.updateByOwner, { placeId, announcement: "x".repeat(501) })).rejects.toThrow(/cel mult 500/);
  await expect(owner.as.mutation(api.places.updateByOwner, { placeId, website: "nu-e-url" })).rejects.toThrow(/http/);
  await admin.as.mutation(api.places.updateByOwner, { placeId, temporarilyClosed: false });
  expect((await t.query(api.places.get, { placeId }))?.temporarilyClosed).toBe(false);
});

test("remove: doar adminul, loc inexistent", async () => {
  const t = setup();
  const placeId = await insertPlace(t);
  const student = await userClient(t);
  const admin = await userClient(t, "admin");
  await expect(t.mutation(api.places.remove, { placeId })).rejects.toThrow(/Neautentificat/);
  await expect(student.as.mutation(api.places.remove, { placeId })).rejects.toThrow(/Doar adminul/);
  await admin.as.mutation(api.places.remove, { placeId });
  expect(await t.query(api.places.get, { placeId })).toBeNull();
  await expect(admin.as.mutation(api.places.remove, { placeId })).rejects.toThrow(/Loc inexistent/);
});

test("BUG-02: stergerea unui loc cu multe recenzii curata tot dupa functiile programate", async () => {
  vi.useFakeTimers();
  const t = setup();
  const placeId = await insertPlace(t);
  const keep = await insertPlace(t, { name: "Ramane" });
  const admin = await userClient(t, "admin");
  const u = await t.run((ctx) => ctx.db.insert("users", {}));
  await t.run(async (ctx) => {
    for (let i = 0; i < 450; i++) {
      await ctx.db.insert("reviews", { placeId, userId: u, ratings: r5, comment: "", createdAt: i });
    }
    for (let i = 0; i < 30; i++) {
      await ctx.db.insert("favorites", { userId: u, placeId, createdAt: i });
      await ctx.db.insert("checkIns", { userId: u, placeId, createdAt: i, expiresAt: i, distanceM: 1, auto: false });
      await ctx.db.insert("ownerClaims", { userId: u, placeId, message: "m", status: "rejected", createdAt: i });
      await ctx.db.insert("placeEditRequests", { userId: u, placeId, changes: {}, message: "m", status: "rejected", createdAt: i });
    }
    await ctx.db.insert("reviews", { placeId: keep, userId: u, ratings: r5, comment: "", createdAt: 1 });
  });
  await admin.as.mutation(api.places.remove, { placeId });
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  const left = await t.run(async (ctx) => ({
    reviews: await ctx.db.query("reviews").withIndex("by_place", (q) => q.eq("placeId", placeId)).collect(),
    favorites: await ctx.db.query("favorites").withIndex("by_place", (q) => q.eq("placeId", placeId)).collect(),
    checkIns: await ctx.db.query("checkIns").withIndex("by_place", (q) => q.eq("placeId", placeId)).collect(),
    claims: await ctx.db.query("ownerClaims").withIndex("by_place", (q) => q.eq("placeId", placeId)).collect(),
    requests: await ctx.db.query("placeEditRequests").withIndex("by_place", (q) => q.eq("placeId", placeId)).collect(),
    other: await ctx.db.query("reviews").withIndex("by_place", (q) => q.eq("placeId", keep)).collect(),
  }));
  expect(left.reviews).toHaveLength(0);
  expect(left.favorites).toHaveLength(0);
  expect(left.checkIns).toHaveLength(0);
  expect(left.claims).toHaveLength(0);
  expect(left.requests).toHaveLength(0);
  expect(left.other).toHaveLength(1);
}, 60_000);
