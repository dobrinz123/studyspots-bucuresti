import { afterEach, expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { insertPlace, setup, userClient, type T } from "./test.setup";
import { CHECKIN_DURATION_MS } from "./checkins";

afterEach(() => {
  vi.useRealTimers();
});

const LAT = 44.4355;
const LNG = 26.1025;
const M100 = 100 / 111_195; // grade de latitudine ~ 100 m

const count = (t: T, placeId: Id<"places">) => t.run(async (ctx) => (await ctx.db.get("places", placeId))?.checkInsNow ?? 0);

test("check-in la 100 m trece, la 200 m e refuzat", async () => {
  const t = setup();
  const placeId = await insertPlace(t);
  const { as } = await userClient(t);
  const ok = await as.mutation(api.checkins.checkIn, { placeId, lat: LAT + M100, lng: LNG });
  expect(ok.distanceM).toBeGreaterThan(95);
  expect(ok.distanceM).toBeLessThan(105);
  await expect(as.mutation(api.checkins.checkIn, { placeId, lat: LAT + 2 * M100, lng: LNG })).rejects.toThrow(
    /Ești prea departe de loc pentru check-in \(\d+ m; maximum 150 m\)/,
  );
  expect(await count(t, placeId)).toBe(1);
});

test("check-in nu salveaza coordonatele utilizatorului si e false implicit pentru auto", async () => {
  const t = setup();
  const placeId = await insertPlace(t);
  const { as } = await userClient(t);
  const { checkInId } = await as.mutation(api.checkins.checkIn, { placeId, lat: LAT, lng: LNG, crowdNow: 3 });
  const doc = await t.run((ctx) => ctx.db.get("checkIns", checkInId));
  expect(doc).not.toHaveProperty("lat");
  expect(doc).not.toHaveProperty("lng");
  expect(doc?.auto).toBe(false);
  expect(doc?.expiresAt).toBe(doc!.createdAt + CHECKIN_DURATION_MS);
  const auto = await as.mutation(api.checkins.checkIn, { placeId, lat: LAT, lng: LNG, auto: true });
  expect((await t.run((ctx) => ctx.db.get("checkIns", auto.checkInId)))?.auto).toBe(true);
});

test("erori: neautentificat, loc inexistent, loc inchis, aglomerare invalida", async () => {
  const t = setup();
  const placeId = await insertPlace(t);
  const closed = await insertPlace(t);
  const gone = await insertPlace(t);
  await t.run(async (ctx) => {
    await ctx.db.patch("places", closed, { temporarilyClosed: true });
    await ctx.db.delete("places", gone);
  });
  const perm = await insertPlace(t);
  await t.run((ctx) => ctx.db.patch("places", perm, { permanentlyClosed: true }));
  const { as } = await userClient(t);
  const pos = { lat: LAT, lng: LNG };
  await expect(t.mutation(api.checkins.checkIn, { placeId, ...pos })).rejects.toThrow(/Neautentificat/);
  await expect(as.mutation(api.checkins.checkIn, { placeId: gone, ...pos })).rejects.toThrow(/Loc inexistent/);
  await expect(as.mutation(api.checkins.checkIn, { placeId: closed, ...pos })).rejects.toThrow(/Locul este închis/);
  await expect(as.mutation(api.checkins.checkIn, { placeId: perm, ...pos })).rejects.toThrow(/Locul este închis/);
  for (const crowdNow of [0, 6, 2.5]) {
    await expect(as.mutation(api.checkins.checkIn, { placeId, ...pos, crowdNow })).rejects.toThrow(
      /Aglomerarea trebuie să fie un număr întreg între 1 și 5/,
    );
  }
  await expect(t.mutation(api.checkins.checkOut, {})).rejects.toThrow(/Neautentificat/);
  await expect(t.mutation(api.checkins.clearHistory, {})).rejects.toThrow(/Neautentificat/);
});

test("check-in-ul nou il inchide pe cel vechi si contoarele ambelor locuri sunt corecte", async () => {
  const t = setup();
  const a = await insertPlace(t);
  const b = await insertPlace(t, { name: "B" });
  const { as, userId } = await userClient(t);
  const other = await userClient(t);
  await as.mutation(api.checkins.checkIn, { placeId: a, lat: LAT, lng: LNG });
  await other.as.mutation(api.checkins.checkIn, { placeId: a, lat: LAT, lng: LNG });
  expect(await count(t, a)).toBe(2);
  await as.mutation(api.checkins.checkIn, { placeId: b, lat: LAT, lng: LNG });
  expect(await count(t, a)).toBe(1);
  expect(await count(t, b)).toBe(1);
  const mine = await as.query(api.checkins.mine, {});
  expect(mine.active?.placeId).toBe(b);
  expect(mine.history).toHaveLength(2);
  expect(mine.history.filter((h) => h.endedAt === null)).toHaveLength(1);
  // acelasi loc de doua ori: contorul ramane 1
  await as.mutation(api.checkins.checkIn, { placeId: b, lat: LAT, lng: LNG });
  expect(await count(t, b)).toBe(1);
  const active = await t.run((ctx) =>
    ctx.db.query("checkIns").withIndex("by_user_and_endedAt", (q) => q.eq("userId", userId).eq("endedAt", undefined)).collect(),
  );
  expect(active).toHaveLength(1);
});

test("check-out manual si expirarea programata nu scad contorul de doua ori", async () => {
  vi.useFakeTimers();
  const t = setup();
  const placeId = await insertPlace(t);
  const first = await userClient(t);
  const second = await userClient(t);
  await first.as.mutation(api.checkins.checkIn, { placeId, lat: LAT, lng: LNG });
  await second.as.mutation(api.checkins.checkIn, { placeId, lat: LAT, lng: LNG });
  expect(await count(t, placeId)).toBe(2);
  expect(await first.as.mutation(api.checkins.checkOut, {})).toEqual({ ended: true });
  expect(await first.as.mutation(api.checkins.checkOut, {})).toEqual({ ended: false });
  expect(await count(t, placeId)).toBe(1);
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  // expirarea programata: primul era deja inchis (nu scade), al doilea expira
  expect(await count(t, placeId)).toBe(0);
  const m = await second.as.query(api.checkins.mine, {});
  expect(m.active).toBeNull();
  expect(m.history[0].endedAt).not.toBeNull();
});

test("sweepExpired inchide doar check-in-urile expirate, idempotent", async () => {
  vi.useFakeTimers();
  const t = setup();
  const placeId = await insertPlace(t);
  const { as, userId } = await userClient(t);
  const now = Date.now();
  await as.mutation(api.checkins.checkIn, { placeId, lat: LAT, lng: LNG });
  // un check-in vechi, ramas activ (programarea s-a pierdut)
  await t.run(async (ctx) => {
    await ctx.db.insert("checkIns", {
      userId,
      placeId,
      createdAt: now - CHECKIN_DURATION_MS - 60_000,
      expiresAt: now - 60_000,
      distanceM: 10,
      auto: false,
    });
    await ctx.db.patch("places", placeId, { checkInsNow: 2 });
  });
  await t.mutation(internal.checkins.sweepExpired, {});
  expect(await count(t, placeId)).toBe(1);
  await t.mutation(internal.checkins.sweepExpired, {});
  expect(await count(t, placeId)).toBe(1);
  expect((await as.query(api.checkins.mine, {})).active).not.toBeNull();
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  expect(await count(t, placeId)).toBe(0);
});

test("contorul nu scade sub 0", async () => {
  const t = setup();
  const placeId = await insertPlace(t);
  const { as } = await userClient(t);
  const { checkInId } = await as.mutation(api.checkins.checkIn, { placeId, lat: LAT, lng: LNG });
  await t.run((ctx) => ctx.db.patch("places", placeId, { checkInsNow: 0 }));
  await t.mutation(internal.checkins.expire, { checkInId });
  expect(await count(t, placeId)).toBe(0);
});

test("clearHistory sterge istoricul si inchide check-in-ul activ", async () => {
  const t = setup();
  const a = await insertPlace(t);
  const b = await insertPlace(t);
  const { as } = await userClient(t);
  const other = await userClient(t);
  await as.mutation(api.checkins.checkIn, { placeId: a, lat: LAT, lng: LNG });
  await as.mutation(api.checkins.checkIn, { placeId: b, lat: LAT, lng: LNG });
  await other.as.mutation(api.checkins.checkIn, { placeId: b, lat: LAT, lng: LNG });
  expect(await as.mutation(api.checkins.clearHistory, {})).toEqual({ deleted: 2 });
  expect(await as.query(api.checkins.mine, {})).toEqual({ active: null, history: [] });
  expect(await count(t, b)).toBe(1);
  expect((await other.as.query(api.checkins.mine, {})).history).toHaveLength(1);
  expect(await t.query(api.checkins.mine, {})).toEqual({ active: null, history: [] });
});

test("placeNow: numar si media aglomerarii, public", async () => {
  const t = setup();
  const placeId = await insertPlace(t);
  expect(await t.query(api.checkins.placeNow, { placeId })).toEqual({ count: 0, crowdAvg: null });
  const u1 = await userClient(t);
  const u2 = await userClient(t);
  const u3 = await userClient(t);
  await u1.as.mutation(api.checkins.checkIn, { placeId, lat: LAT, lng: LNG, crowdNow: 2 });
  await u2.as.mutation(api.checkins.checkIn, { placeId, lat: LAT, lng: LNG, crowdNow: 5 });
  await u3.as.mutation(api.checkins.checkIn, { placeId, lat: LAT, lng: LNG });
  expect(await t.query(api.checkins.placeNow, { placeId })).toEqual({ count: 3, crowdAvg: 3.5 });
  await u2.as.mutation(api.checkins.checkOut, {});
  expect(await t.query(api.checkins.placeNow, { placeId })).toEqual({ count: 2, crowdAvg: 2 });
});

test("stats: ora Bucurestiului (iarna si vara), filtre si busiestNow", async () => {
  const t = setup();
  const cafe = await insertPlace(t, { name: "Cafenea", type: "cafe" });
  const lib = await insertPlace(t, { name: "Biblioteca", type: "library" });
  const { userId } = await userClient(t);
  const row = (placeId: Id<"places">, createdAt: number) => ({
    userId,
    placeId,
    createdAt,
    expiresAt: createdAt + CHECKIN_DURATION_MS,
    endedAt: createdAt + 1000,
    distanceM: 5,
    auto: false,
  });
  const winter = Date.UTC(2026, 0, 14, 8, 30); // miercuri 10:30 ora Romaniei (UTC+2)
  const summer = Date.UTC(2026, 6, 15, 7, 30); // miercuri 10:30 ora Romaniei (UTC+3)
  await t.run(async (ctx) => {
    await ctx.db.insert("checkIns", row(cafe, winter));
    await ctx.db.insert("checkIns", row(cafe, summer));
    await ctx.db.insert("checkIns", row(lib, Date.UTC(2026, 0, 17, 22, 30))); // duminica 00:30 ora Romaniei, 18 ian
    await ctx.db.patch("places", cafe, { checkInsNow: 3 });
    await ctx.db.patch("places", lib, { checkInsNow: 1 });
  });
  const all = await t.query(api.checkins.stats, {});
  expect(all.total).toBe(3);
  expect(all.byHour[10]).toBe(2);
  expect(all.byHour[0]).toBe(1);
  expect(all.byWeekday[2]).toBe(2);
  expect(all.byWeekday[6]).toBe(1);
  expect(all.busiestNow).toEqual([
    { placeId: cafe, name: "Cafenea", type: "cafe", count: 3 },
    { placeId: lib, name: "Biblioteca", type: "library", count: 1 },
  ]);
  expect((await t.query(api.checkins.stats, { type: "library" })).total).toBe(1);
  const one = await t.query(api.checkins.stats, { placeId: cafe });
  expect(one.total).toBe(2);
  expect(one.byHour[10]).toBe(2);
});
