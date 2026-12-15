import { query } from "./_generated/server";
import { computeStats } from "../src/dashboard/stats";

const MAX_PLACES = 1000;
const MAX_REVIEWS = 20000;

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
