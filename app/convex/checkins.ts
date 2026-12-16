// Check-in la locuri (B13): utilizatorul confirma ca e la loc (raza 150 m), pentru 2 ore.
import { internalMutation, mutation, query, type MutationCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { fail } from "./errors";
import { haversineM, assertCoords } from "./geo";
import { requireUser } from "./users";
import { bucharestOffset } from "../src/dashboard/stats";

export const CHECKIN_RADIUS_M = 150;
export const CHECKIN_DURATION_MS = 2 * 60 * 60 * 1000;

const SWEEP_BATCH = 200;
const STATS_MAX_CHECKINS = 20_000;
const MAX_PLACES = 1000;

// Scade contorul unui loc (niciodata sub 0).
async function decrementCount(ctx: MutationCtx, placeId: Id<"places">) {
  const place = await ctx.db.get("places", placeId);
  if (place === null) return;
  await ctx.db.patch("places", placeId, { checkInsNow: Math.max(0, (place.checkInsNow ?? 0) - 1) });
}

// Inchide un check-in activ (idempotent): seteaza endedAt si scade contorul locului. true daca a inchis ceva.
async function endCheckIn(ctx: MutationCtx, checkIn: Doc<"checkIns">, now: number) {
  if (checkIn.endedAt !== undefined) return false;
  await ctx.db.patch("checkIns", checkIn._id, { endedAt: now });
  await decrementCount(ctx, checkIn.placeId);
  return true;
}

async function endActive(ctx: MutationCtx, userId: Id<"users">, now: number) {
  const active = await ctx.db
    .query("checkIns")
    .withIndex("by_user_and_endedAt", (q) => q.eq("userId", userId).eq("endedAt", undefined))
    .take(20);
  let ended = false;
  for (const c of active) ended = (await endCheckIn(ctx, c, now)) || ended;
  return ended;
}

export const checkIn = mutation({
  args: {
    placeId: v.id("places"),
    lat: v.number(),
    lng: v.number(),
    crowdNow: v.optional(v.number()),
    auto: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    const place = await ctx.db.get("places", args.placeId);
    if (place === null) fail("Loc inexistent");
    if (place.permanentlyClosed || place.temporarilyClosed) fail("Locul este închis");
    if (args.crowdNow !== undefined && (!Number.isInteger(args.crowdNow) || args.crowdNow < 1 || args.crowdNow > 5)) {
      fail("Aglomerarea trebuie să fie un număr întreg între 1 și 5");
    }
    assertCoords(args.lat, args.lng);
    const distanceM = haversineM(args.lat, args.lng, place.lat, place.lng);
    if (distanceM > CHECKIN_RADIUS_M) {
      fail(`Ești prea departe de loc pentru check-in (${Math.round(distanceM)} m; maximum ${CHECKIN_RADIUS_M} m)`);
    }

    const now = Date.now();
    await endActive(ctx, userId, now);

    const expiresAt = now + CHECKIN_DURATION_MS;
    // coordonatele utilizatorului nu se salveaza, doar distanta
    const checkInId = await ctx.db.insert("checkIns", {
      userId,
      placeId: args.placeId,
      createdAt: now,
      expiresAt,
      crowdNow: args.crowdNow,
      distanceM: Math.round(distanceM),
      auto: args.auto ?? false,
    });
    // locul se citeste din nou: contorul lui poate fi fost scazut mai sus (acelasi loc)
    const fresh = await ctx.db.get("places", args.placeId);
    await ctx.db.patch("places", args.placeId, { checkInsNow: (fresh?.checkInsNow ?? 0) + 1 });
    await ctx.scheduler.runAt(expiresAt, internal.checkins.expire, { checkInId });
    return { checkInId, distanceM: Math.round(distanceM) };
  },
});

export const checkOut = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUser(ctx);
    return { ended: await endActive(ctx, userId, Date.now()) };
  },
});

export const mine = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return { active: null, history: [] };
    const rows = await ctx.db.query("checkIns").withIndex("by_user", (q) => q.eq("userId", userId)).order("desc").take(50);
    const names = new Map<Id<"places">, string>();
    for (const r of rows) {
      if (!names.has(r.placeId)) names.set(r.placeId, (await ctx.db.get("places", r.placeId))?.name ?? "Loc șters");
    }
    const activeRow = await ctx.db
      .query("checkIns")
      .withIndex("by_user_and_endedAt", (q) => q.eq("userId", userId).eq("endedAt", undefined))
      .order("desc")
      .first();
    let active = null;
    if (activeRow !== null) {
      const placeName = names.get(activeRow.placeId) ?? (await ctx.db.get("places", activeRow.placeId))?.name ?? "Loc șters";
      active = {
        _id: activeRow._id,
        placeId: activeRow.placeId,
        placeName,
        createdAt: activeRow.createdAt,
        expiresAt: activeRow.expiresAt,
        auto: activeRow.auto,
        crowdNow: activeRow.crowdNow ?? null,
      };
    }
    return {
      active,
      history: rows.map((r) => ({
        _id: r._id,
        placeId: r.placeId,
        placeName: names.get(r.placeId) ?? "Loc șters",
        createdAt: r.createdAt,
        endedAt: r.endedAt ?? null,
        auto: r.auto,
      })),
    };
  },
});

// Sterge istoricul utilizatorului (inchide intai check-in-ul activ). Maxim 2000 de randuri pe apel.
export const clearHistory = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUser(ctx);
    await endActive(ctx, userId, Date.now());
    let deleted = 0;
    for (let i = 0; i < 4; i++) {
      const rows = await ctx.db.query("checkIns").withIndex("by_user", (q) => q.eq("userId", userId)).take(500);
      for (const r of rows) await ctx.db.delete("checkIns", r._id);
      deleted += rows.length;
      if (rows.length < 500) break;
    }
    return { deleted };
  },
});

// Cati oameni sunt acum la loc si cat de plin e (media crowdNow, 1 = foarte plin, 5 = aproape gol).
export const placeNow = query({
  args: { placeId: v.id("places") },
  handler: async (ctx, { placeId }) => {
    const rows = await ctx.db.query("checkIns").withIndex("by_place", (q) => q.eq("placeId", placeId)).order("desc").take(500);
    const active = rows.filter((r) => r.endedAt === undefined);
    const crowd = active.map((r) => r.crowdNow).filter((x): x is number => x !== undefined);
    const crowdAvg = crowd.length ? crowd.reduce((a, b) => a + b, 0) / crowd.length : null;
    return { count: active.length, crowdAvg };
  },
});

// Statistici publice: check-in-uri pe ore si zile (ora Bucurestiului) + cele mai aglomerate locuri acum.
export const stats = query({
  args: { placeId: v.optional(v.id("places")), type: v.optional(v.union(v.literal("library"), v.literal("cafe"), v.literal("coworking"))) },
  handler: async (ctx, { placeId, type }) => {
    const places = await ctx.db.query("places").take(MAX_PLACES);
    const typeOf = new Map(places.map((p) => [p._id, p.type]));
    const rows = await ctx.db.query("checkIns").withIndex("by_createdAt").order("desc").take(STATS_MAX_CHECKINS);
    const byHour = new Array<number>(24).fill(0);
    const byWeekday = new Array<number>(7).fill(0);
    let total = 0;
    for (const r of rows) {
      if (placeId !== undefined && r.placeId !== placeId) continue;
      if (type !== undefined && typeOf.get(r.placeId) !== type) continue;
      const local = new Date(r.createdAt + bucharestOffset(r.createdAt));
      byHour[local.getUTCHours()]++;
      byWeekday[(local.getUTCDay() + 6) % 7]++;
      total++;
    }
    const busiestNow = places
      .filter((p) => (p.checkInsNow ?? 0) > 0)
      .sort((a, b) => (b.checkInsNow ?? 0) - (a.checkInsNow ?? 0))
      .slice(0, 10)
      .map((p) => ({ placeId: p._id, name: p.name, type: p.type, count: p.checkInsNow ?? 0 }));
    return { total, byHour, byWeekday, busiestNow };
  },
});

// Programata la expiresAt; idempotenta (daca check-in-ul e deja inchis sau sters, nu face nimic).
export const expire = internalMutation({
  args: { checkInId: v.id("checkIns") },
  handler: async (ctx, { checkInId }) => {
    const c = await ctx.db.get("checkIns", checkInId);
    if (c === null) return;
    await endCheckIn(ctx, c, Date.now());
  },
});

// Plasa de siguranta (cron la 10 minute): inchide check-in-urile active expirate, in loturi de 200
// (in mod normal le inchide deja functia programata `expire`).
export const sweepExpired = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    // activele (endedAt lipsa) cu expiresAt <= now, exact, prin index; lot plin => se reprogrameaza
    const rows = await ctx.db
      .query("checkIns")
      .withIndex("by_endedAt_and_expiresAt", (q) => q.eq("endedAt", undefined).lte("expiresAt", now))
      .take(SWEEP_BATCH);
    for (const c of rows) await endCheckIn(ctx, c, now);
    if (rows.length === SWEEP_BATCH) await ctx.scheduler.runAfter(0, internal.checkins.sweepExpired, {});
  },
});
