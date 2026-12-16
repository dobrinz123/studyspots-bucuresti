/// <reference types="vite/client" />
// Teste pentru stats:place (D10): permisiuni, cifre pe un set mic, ora Bucurestiului; si stats:dashboard compatibil.
import { describe, expect, it } from "vitest";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { setup, userClient, insertPlace, type T } from "./test.setup";

const r = (n: number) => ({ crowdedness: n, outlets: n, quietness: n, wifi: n, safety: n });
const iso = (s: string) => Date.parse(s);

async function addReview(t: T, placeId: Id<"places">, ratings: ReturnType<typeof r>, createdAt: number) {
  const { userId } = await userClient(t);
  await t.run((ctx) => ctx.db.insert("reviews", { placeId, userId, ratings, comment: "", createdAt }));
}

// Seteaza avgRatings / reviewCount direct (stats:place citeste mediile din loc, ca restul aplicatiei).
const setAvg = (t: T, placeId: Id<"places">, n: number, reviewCount: number) =>
  t.run((ctx) => ctx.db.patch("places", placeId, { avgRatings: r(n), reviewCount }));

async function addCheckIn(t: T, placeId: Id<"places">, createdAt: number, endedAt?: number) {
  const { userId } = await userClient(t);
  await t.run((ctx) =>
    ctx.db.insert("checkIns", { userId, placeId, createdAt, expiresAt: createdAt + 7_200_000, endedAt, distanceM: 10, auto: false }),
  );
}

describe("stats:place - permisiuni", () => {
  it("respinge neautentificatul, studentul care nu e proprietar; accepta proprietarul si adminul", async () => {
    const t = setup();
    const placeId = await insertPlace(t);
    const owner = await userClient(t);
    const other = await userClient(t);
    const admin = await userClient(t, "admin");
    await t.run((ctx) => ctx.db.patch("places", placeId, { ownerId: owner.userId }));

    await expect(t.query(api.stats.place, { placeId })).rejects.toThrow();
    await expect(other.as.query(api.stats.place, { placeId })).rejects.toThrow(/proprietarul/);
    expect((await owner.as.query(api.stats.place, { placeId })).place.name).toBe("Loc test");
    expect((await admin.as.query(api.stats.place, { placeId })).place.name).toBe("Loc test");
  });

  it("loc inexistent", async () => {
    const t = setup();
    const placeId = await insertPlace(t);
    const admin = await userClient(t, "admin");
    await t.run((ctx) => ctx.db.delete("places", placeId));
    await expect(admin.as.query(api.stats.place, { placeId })).rejects.toThrow(/inexistent/);
  });
});

describe("stats:place - cifre", () => {
  it("loc fara date: totul gol", async () => {
    const t = setup();
    const placeId = await insertPlace(t);
    const admin = await userClient(t, "admin");
    const s = await admin.as.query(api.stats.place, { placeId });
    expect(s.overall).toBeNull();
    expect(s.typeAverage).toBeNull();
    expect(s.weeklyReviews).toEqual([]);
    expect(s.weeklyAvg).toEqual([]);
    expect(s.checkIns.total).toBe(0);
    expect(s.checkIns.byHour).toEqual(new Array(24).fill(0));
    expect(s.checkIns.byWeekday).toEqual(new Array(7).fill(0));
    expect(s.checkIns.now).toBe(0);
  });

  it("note pe saptamani, medii si media tipului", async () => {
    const t = setup();
    const placeId = await insertPlace(t, { type: "cafe" });
    const otherCafe = await insertPlace(t, { type: "cafe", name: "Alta" });
    const library = await insertPlace(t, { type: "library", name: "Biblioteca" });
    const admin = await userClient(t, "admin");
    // doua recenzii in saptamana de luni 2 nov. (ora Bucurestiului), una in cea dinainte (duminica 23:30 locala)
    await addReview(t, placeId, r(4), iso("2026-11-02T10:00:00Z"));
    await addReview(t, placeId, r(2), iso("2026-11-04T10:00:00Z"));
    await addReview(t, placeId, r(5), iso("2026-11-01T21:30:00Z"));
    await setAvg(t, placeId, 11 / 3, 3);
    await setAvg(t, otherCafe, 2, 1);
    await setAvg(t, library, 5, 10);

    const s = await admin.as.query(api.stats.place, { placeId });
    expect(s.place).toMatchObject({ name: "Loc test", type: "cafe", reviewCount: 3 });
    expect(s.overall).toBeCloseTo(11 / 3, 5);
    expect(s.weeklyReviews).toEqual([
      { weekStart: iso("2026-10-25T22:00:00Z"), count: 1 },
      { weekStart: iso("2026-11-01T22:00:00Z"), count: 2 },
    ]);
    expect(s.weeklyAvg[0]).toEqual({ weekStart: iso("2026-10-25T22:00:00Z"), overall: 5 });
    expect(s.weeklyAvg[1].overall).toBeCloseTo(3, 5);
    // media cafenelelor, ponderata: (11/3*3 + 2*1) / 4 = 3,25 (biblioteca nu intra)
    expect(s.typeAverage?.reviews).toBe(4);
    expect(s.typeAverage?.overall).toBeCloseTo(3.25, 5);
  });

  it("check-in-uri pe ore si zile in ora Bucurestiului (iarna +2 h, vara +3 h), doar ale locului", async () => {
    const t = setup();
    const placeId = await insertPlace(t);
    const other = await insertPlace(t, { name: "Alta" });
    const admin = await userClient(t, "admin");
    await addCheckIn(t, placeId, iso("2026-11-03T22:30:00Z"), iso("2026-11-03T23:30:00Z")); // miercuri 00:30 local
    await addCheckIn(t, placeId, iso("2026-07-06T21:30:00Z"), iso("2026-07-06T22:00:00Z")); // marti 00:30 local (vara)
    await addCheckIn(t, placeId, iso("2026-11-02T08:15:00Z"), iso("2026-11-02T09:00:00Z")); // luni 10:15
    await addCheckIn(t, placeId, iso("2026-11-08T14:00:00Z")); // duminica 16:00, inca activ
    await t.run((ctx) => ctx.db.patch("places", placeId, { checkInsNow: 1 }));
    await addCheckIn(t, other, iso("2026-11-02T08:15:00Z"), iso("2026-11-02T09:00:00Z")); // alt loc: nu se numara

    const { checkIns } = await admin.as.query(api.stats.place, { placeId });
    expect(checkIns.total).toBe(4);
    expect(checkIns.now).toBe(1);
    expect(checkIns.byHour[0]).toBe(2);
    expect(checkIns.byHour[10]).toBe(1);
    expect(checkIns.byHour[16]).toBe(1);
    expect(checkIns.byHour.reduce((a, b) => a + b, 0)).toBe(4);
    expect(checkIns.byWeekday).toEqual([1, 1, 1, 0, 0, 0, 1]);
  });
});

describe("stats:dashboard", () => {
  it("ramane compatibil: locuri, recenzii pe saptamani, truncated false", async () => {
    const t = setup();
    const placeId = await insertPlace(t);
    await addReview(t, placeId, r(4), iso("2026-11-02T10:00:00Z"));
    const s = await t.query(api.stats.dashboard, {});
    expect(s.truncated).toBe(false);
    expect(s.places).toHaveLength(1);
    expect(s.places[0].overall).toBe(4);
    expect(s.placeCount.cafe).toBe(1);
    expect(s.reviewers.all).toBe(1);
    expect(s.weekly).toEqual([{ weekStart: iso("2026-11-01T22:00:00Z"), type: "cafe", count: 1 }]);
  });
});
