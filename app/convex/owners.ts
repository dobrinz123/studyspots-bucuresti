// Proprietari de locuri (B14): cereri de revendicare aprobate de admin.
import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { fail } from "./errors";
import { requireAdmin, requireUser, usernameOf } from "./users";

export const requestClaim = mutation({
  args: { placeId: v.id("places"), message: v.string() },
  handler: async (ctx, { placeId, message }) => {
    const userId = await requireUser(ctx);
    const text = message.trim();
    if (text.length < 10 || text.length > 1000) fail("Mesajul trebuie să aibă între 10 și 1000 de caractere");
    const place = await ctx.db.get("places", placeId);
    if (place === null) fail("Loc inexistent");
    if (place.ownerId !== undefined) fail("Locul are deja un proprietar");
    const pending = await ctx.db
      .query("ownerClaims")
      .withIndex("by_place_and_status", (q) => q.eq("placeId", placeId).eq("status", "pending"))
      .first();
    if (pending !== null) fail("Există deja o cerere în așteptare pentru acest loc");
    return await ctx.db.insert("ownerClaims", { userId, placeId, message: text, status: "pending", createdAt: Date.now() });
  },
});

export const myClaims = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return [];
    const claims = await ctx.db.query("ownerClaims").withIndex("by_user", (q) => q.eq("userId", userId)).order("desc").take(100);
    return await Promise.all(
      claims.map(async (c) => ({
        _id: c._id,
        placeId: c.placeId,
        placeName: (await ctx.db.get("places", c.placeId))?.name ?? "Loc șters",
        status: c.status,
        createdAt: c.createdAt,
        decidedAt: c.decidedAt ?? null,
        reason: c.reason ?? null,
      })),
    );
  },
});

export const myPlaces = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return [];
    return await ctx.db.query("places").withIndex("by_owner", (q) => q.eq("ownerId", userId)).take(100);
  },
});

export const pendingClaims = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const claims = await ctx.db.query("ownerClaims").withIndex("by_status", (q) => q.eq("status", "pending")).order("desc").take(200);
    return await Promise.all(
      claims.map(async (c) => {
        const place = await ctx.db.get("places", c.placeId);
        return {
          _id: c._id,
          placeId: c.placeId,
          placeName: place?.name ?? "Loc șters",
          placeAddress: place?.address ?? "",
          userId: c.userId,
          username: await usernameOf(ctx, c.userId),
          message: c.message,
          createdAt: c.createdAt,
        };
      }),
    );
  },
});

// Pentru admin: locurile care au proprietar, cu numele proprietarului.
// In indexul by_owner, documentele fara ownerId (undefined) sunt primele, deci gt(undefined) le sare.
export const ownedPlaces = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const places = await ctx.db
      .query("places")
      .withIndex("by_owner", (q) => q.gt("ownerId", undefined))
      .take(500);
    return await Promise.all(
      places.map(async (p) => ({
        _id: p._id,
        name: p.name,
        address: p.address,
        ownerId: p.ownerId!,
        ownerUsername: await usernameOf(ctx, p.ownerId!),
      })),
    );
  },
});

export const decideClaim = mutation({
  args: { claimId: v.id("ownerClaims"), approve: v.boolean(), reason: v.optional(v.string()) },
  handler: async (ctx, { claimId, approve, reason }) => {
    const adminId = await requireAdmin(ctx);
    const claim = await ctx.db.get("ownerClaims", claimId);
    if (claim === null) fail("Cerere inexistentă");
    if (claim.status !== "pending") fail("Cererea a fost deja procesată");
    const motiv = reason?.trim();
    if (motiv !== undefined && motiv.length > 500) fail("Motivul poate avea cel mult 500 de caractere");
    if (approve) {
      const place = await ctx.db.get("places", claim.placeId);
      if (place === null) fail("Loc inexistent");
      if (place.ownerId !== undefined) fail("Locul are deja un proprietar");
      await ctx.db.patch("places", claim.placeId, { ownerId: claim.userId });
    }
    await ctx.db.patch("ownerClaims", claimId, {
      status: approve ? "approved" : "rejected",
      decidedBy: adminId,
      decidedAt: Date.now(),
      ...(motiv ? { reason: motiv } : {}),
    });
  },
});

export const revoke = mutation({
  args: { placeId: v.id("places") },
  handler: async (ctx, { placeId }) => {
    await requireAdmin(ctx);
    const place = await ctx.db.get("places", placeId);
    if (place === null) fail("Loc inexistent");
    await ctx.db.patch("places", placeId, { ownerId: undefined });
  },
});
