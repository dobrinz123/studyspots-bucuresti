import { query, mutation, type MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { requireAdmin, requirePlaceManager, requireUser, isAdmin, usernameOf } from "./users";
import { fail } from "./errors";

export const ratingsValidator = v.object({
  crowdedness: v.number(), // cat de aglomerat e de obicei (5 = linistit/liber)
  outlets: v.number(),
  quietness: v.number(),
  wifi: v.number(),
  safety: v.number(),
});

const KEYS = ["crowdedness", "outlets", "quietness", "wifi", "safety"] as const;
const MAX_COMMENT = 2000;
const MAX_REPLY = 1000;

function validate(ratings: Record<(typeof KEYS)[number], number>) {
  for (const k of KEYS) {
    const x = ratings[k];
    if (!Number.isInteger(x) || x < 1 || x > 5) fail("Notele trebuie să fie numere întregi între 1 și 5");
  }
}

// Recalculeaza avgRatings si reviewCount ale unui loc peste TOATE recenziile lui (BUG-03: fara limita de 1000).
export async function recomputePlaceRatings(ctx: MutationCtx, placeId: Id<"places">) {
  const sums = { crowdedness: 0, outlets: 0, quietness: 0, wifi: 0, safety: 0 };
  let count = 0;
  for await (const r of ctx.db.query("reviews").withIndex("by_place", (q) => q.eq("placeId", placeId))) {
    count++;
    for (const k of KEYS) sums[k] += r.ratings[k];
  }
  const avg = { ...sums };
  for (const k of KEYS) avg[k] = count === 0 ? 0 : Math.round((sums[k] / count) * 100) / 100;
  await ctx.db.patch("places", placeId, { avgRatings: avg, reviewCount: count });
}

// Adauga recenzia utilizatorului pentru un loc (daca exista deja una, o inlocuieste) si recalculeaza mediile.
export const add = mutation({
  args: { placeId: v.id("places"), ratings: ratingsValidator, comment: v.string() },
  handler: async (ctx, { placeId, ratings, comment }) => {
    const userId = await requireUser(ctx);
    validate(ratings);
    const text = comment.trim();
    if (text.length > MAX_COMMENT) fail(`Comentariul poate avea cel mult ${MAX_COMMENT} de caractere`);
    if ((await ctx.db.get("places", placeId)) === null) fail("Loc inexistent");

    const checkIn = await ctx.db
      .query("checkIns")
      .withIndex("by_user_and_place", (q) => q.eq("userId", userId).eq("placeId", placeId))
      .first();
    const existing = await ctx.db
      .query("reviews")
      .withIndex("by_place_and_user", (q) => q.eq("placeId", placeId).eq("userId", userId))
      .first();
    const doc = {
      placeId,
      userId,
      ratings,
      comment: text,
      createdAt: Date.now(),
      verifiedVisit: checkIn !== null,
      ...(existing?.ownerReply !== undefined ? { ownerReply: existing.ownerReply, ownerReplyAt: existing.ownerReplyAt } : {}),
    };
    let id: Id<"reviews">;
    if (existing) {
      await ctx.db.replace("reviews", existing._id, doc);
      id = existing._id;
    } else {
      id = await ctx.db.insert("reviews", doc);
    }
    await recomputePlaceRatings(ctx, placeId);
    return id;
  },
});

// Recenziile unui loc (max 100, cele mai noi primele), fara id-ul autorului (BUG-13).
export const byPlace = query({
  args: { placeId: v.id("places") },
  handler: async (ctx, { placeId }) => {
    const me = await getAuthUserId(ctx);
    const reviews = await ctx.db.query("reviews").withIndex("by_place", (q) => q.eq("placeId", placeId)).order("desc").take(100);
    return await Promise.all(
      reviews.map(async (r) => ({
        _id: r._id,
        ratings: r.ratings,
        comment: r.comment,
        createdAt: r.createdAt,
        username: await usernameOf(ctx, r.userId),
        verifiedVisit: r.verifiedVisit ?? false,
        ownerReply: r.ownerReply ?? null,
        ownerReplyAt: r.ownerReplyAt ?? null,
        mine: me !== null && r.userId === me,
      })),
    );
  },
});

// Recenzia utilizatorului curent pentru un loc (sau null).
export const mine = query({
  args: { placeId: v.id("places") },
  handler: async (ctx, { placeId }) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;
    const r = await ctx.db
      .query("reviews")
      .withIndex("by_place_and_user", (q) => q.eq("placeId", placeId).eq("userId", userId))
      .first();
    if (r === null) return null;
    return { _id: r._id, ratings: r.ratings, comment: r.comment, createdAt: r.createdAt };
  },
});

// Sterge recenzia (autorul sau adminul) si recalculeaza mediile.
export const remove = mutation({
  args: { reviewId: v.id("reviews") },
  handler: async (ctx, { reviewId }) => {
    const userId = await requireUser(ctx);
    const review = await ctx.db.get("reviews", reviewId);
    if (review === null) fail("Recenzie inexistentă");
    if (review.userId !== userId && !(await isAdmin(ctx, userId))) fail("Nu poți șterge recenzia altcuiva");
    await ctx.db.delete("reviews", reviewId);
    // locul poate lipsi (stergere in curs)
    if ((await ctx.db.get("places", review.placeId)) !== null) await recomputePlaceRatings(ctx, review.placeId);
  },
});

// Raspunsul proprietarului (sau al adminului) la o recenzie; text gol = sterge raspunsul.
export const reply = mutation({
  args: { reviewId: v.id("reviews"), text: v.string() },
  handler: async (ctx, { reviewId, text }) => {
    const review = await ctx.db.get("reviews", reviewId);
    if (review === null) fail("Recenzie inexistentă");
    await requirePlaceManager(ctx, review.placeId);
    const clean = text.trim();
    if (clean.length > MAX_REPLY) fail(`Răspunsul poate avea cel mult ${MAX_REPLY} de caractere`);
    if (clean === "") {
      await ctx.db.patch("reviews", reviewId, { ownerReply: undefined, ownerReplyAt: undefined });
    } else {
      await ctx.db.patch("reviews", reviewId, { ownerReply: clean, ownerReplyAt: Date.now() });
    }
  },
});

// Ultimele 100 de recenzii, pentru moderare (admin).
export const forModeration = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const reviews = await ctx.db.query("reviews").order("desc").take(100);
    return await Promise.all(
      reviews.map(async (r) => ({
        _id: r._id,
        placeId: r.placeId,
        placeName: (await ctx.db.get("places", r.placeId))?.name ?? "loc șters",
        username: await usernameOf(ctx, r.userId),
        ratings: r.ratings,
        comment: r.comment,
        createdAt: r.createdAt,
      })),
    );
  },
});
