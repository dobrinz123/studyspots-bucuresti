import { query } from "./_generated/server";
import { v } from "convex/values";
import { requirePlaceManager } from "./users";
import { CRITERIA, computeStats, localHourAndWeekday, mean, overallOf, weekStart, type Ratings } from "../src/dashboard/stats";

const MAX_PLACES = 1000;
const MAX_REVIEWS = 20000;
const PLACE_MAX_REVIEWS = 1000;
const PLACE_MAX_CHECKINS = 20_000;

// Statistici pentru dashboard (B10 + D5): formatul DashboardStats din src/dashboard/stats.ts, calculat cu
// aceeasi functie (computeStats) ca in varianta demonstrativa a dashboard-ului, plus `truncated`.
// Raspunsul nu contine "acum": query-urile Convex sunt cache-uite, iar sfarsitul ferestrei saptamanale
// il stabileste clientul. `truncated` = BD are mai multe locuri / recenzii decat se citesc aici.
export const dashboard = query({
  args: {},
  handler: async (ctx) => {
    const places = await ctx.db.query("places").take(MAX_PLACES);
    const reviews = await ctx.db.query("reviews").take(MAX_REVIEWS);

    const stats = computeStats(
      places.map((p) => ({ id: p._id, name: p.name, type: p.type })),
      reviews.map((r) => ({ placeId: r.placeId, userId: r.userId, ratings: r.ratings, createdAt: r.createdAt })),
    );

    return { ...stats, truncated: places.length === MAX_PLACES || reviews.length === MAX_REVIEWS };
  },
});

// Statisticile unui loc, pentru proprietar sau admin (D10): notele in timp (pe saptamani, ora Bucurestiului),
// check-in-urile pe ore / zile si media tipului ca reper. `overall` si `typeAverage` sunt null cat timp nu exista recenzii.
export const place = query({
  args: { placeId: v.id("places") },
  handler: async (ctx, { placeId }) => {
    const { place } = await requirePlaceManager(ctx, placeId);

    const reviews = await ctx.db.query("reviews").withIndex("by_place", (q) => q.eq("placeId", placeId)).take(PLACE_MAX_REVIEWS);
    const weeks = new Map<number, number[]>();
    for (const r of reviews) {
      const ws = weekStart(r.createdAt);
      const list = weeks.get(ws) ?? [];
      list.push(overallOf(r.ratings));
      weeks.set(ws, list);
    }
    const sorted = [...weeks.entries()].sort((a, b) => a[0] - b[0]);

    const rows = await ctx.db.query("checkIns").withIndex("by_place", (q) => q.eq("placeId", placeId)).order("desc").take(PLACE_MAX_CHECKINS);
    const byHour = new Array<number>(24).fill(0);
    const byWeekday = new Array<number>(7).fill(0);
    for (const c of rows) {
      const { hour, weekday } = localHourAndWeekday(c.createdAt);
      byHour[hour]++;
      byWeekday[weekday]++;
    }

    // media tipului: ponderata cu numarul de recenzii (= media tuturor recenziilor tipului), ca in dashboard
    const sameType = await ctx.db.query("places").withIndex("by_type", (q) => q.eq("type", place.type)).take(MAX_PLACES);
    const n = sameType.reduce((a, p) => a + p.reviewCount, 0);
    let typeAverage: { reviews: number; avg: Ratings; overall: number } | null = null;
    if (n > 0) {
      const avg = Object.fromEntries(
        CRITERIA.map((c) => [c, sameType.reduce((a, p) => a + p.avgRatings[c] * p.reviewCount, 0) / n]),
      ) as Ratings;
      typeAverage = { reviews: n, avg, overall: overallOf(avg) };
    }

    return {
      place: { name: place.name, type: place.type, reviewCount: place.reviewCount, avgRatings: place.avgRatings },
      overall: place.reviewCount > 0 ? overallOf(place.avgRatings) : null,
      weeklyReviews: sorted.map(([ws, xs]) => ({ weekStart: ws, count: xs.length })),
      weeklyAvg: sorted.map(([ws, xs]) => ({ weekStart: ws, overall: mean(xs) })),
      checkIns: { total: rows.length, byHour, byWeekday, now: place.checkInsNow ?? 0 },
      typeAverage,
    };
  },
});
