import { query } from "./_generated/server";
import { computeStats } from "../src/dashboard/stats";

const KEYS = ["crowdedness", "outlets", "quietness", "wifi", "safety"] as const;
const MAX_REVIEWS = 20000;

// Statistici pentru dashboard (B10 + D5).
// Campurile de sus (totaluri, medii, top 5) raman pentru compatibilitate; `places`, `placeCount`,
// `reviewers` si `weekly` sunt formatul DashboardStats din src/dashboard/stats.ts, calculat cu
// aceeasi functie ca in varianta demonstrativa a dashboard-ului.
export const dashboard = query({
  args: {},
  handler: async (ctx) => {
    const places = await ctx.db.query("places").take(1000);
    const reviews = await ctx.db.query("reviews").take(MAX_REVIEWS);
    const totalReviews = places.reduce((s, p) => s + p.reviewCount, 0);

    const averages = { crowdedness: 0, outlets: 0, quietness: 0, wifi: 0, safety: 0 };
    if (totalReviews > 0) {
      for (const k of KEYS) {
        // medie ponderata cu numarul de recenzii al fiecarui loc
        const sum = places.reduce((s, p) => s + p.avgRatings[k] * p.reviewCount, 0);
        averages[k] = Math.round((sum / totalReviews) * 100) / 100;
      }
    }

    const placesByType = { library: 0, cafe: 0, coworking: 0 };
    for (const p of places) placesByType[p.type] += 1;

    const topPlaces = places
      .filter((p) => p.reviewCount > 0)
      .map((p) => ({
        _id: p._id,
        name: p.name,
        type: p.type,
        reviewCount: p.reviewCount,
        overall: Math.round((KEYS.reduce((s, k) => s + p.avgRatings[k], 0) / KEYS.length) * 100) / 100,
      }))
      .sort((a, b) => b.overall - a.overall || b.reviewCount - a.reviewCount)
      .slice(0, 5);

    const detailed = computeStats(
      places.map((p) => ({ id: p._id, name: p.name, type: p.type })),
      reviews.map((r) => ({ placeId: r.placeId, userId: r.userId, ratings: r.ratings, createdAt: r.createdAt })),
      Date.now(),
    );

    return {
      totalPlaces: places.length,
      totalReviews,
      averages,
      placesByType,
      topPlaces,
      ...detailed,
      truncated: reviews.length === MAX_REVIEWS,
    };
  },
});
