import { internalMutation, mutation, query, type QueryCtx } from "./_generated/server";
import { components } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { fail } from "./errors";

export const createUser = internalMutation({
  args: {
    method: v.object({ name: v.literal("usernamePassword"), profile: v.object({}) }),
  },
  returns: v.id("users"),
  handler: async (ctx) => {
    return await ctx.db.insert("users", { role: "student" });
  },
});

// Utilizatorul curent (sau null daca nu e autentificat). `ownsPlaces` = numarul locurilor detinute (proprietar).
export const me = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;
    const user = await ctx.db.get("users", userId);
    if (user === null) return null;
    const username = await usernameOf(ctx, user);
    const owned = await ctx.db.query("places").withIndex("by_owner", (q) => q.eq("ownerId", userId)).take(100);
    return {
      _id: userId,
      username,
      role: user.role ?? "student",
      autoCheckIn: user.autoCheckIn ?? false,
      ownsPlaces: owned.length,
    };
  },
});

// Activeaza / dezactiveaza check-in-ul automat (F12), pastrat pe cont.
export const setAutoCheckIn = mutation({
  args: { enabled: v.boolean() },
  handler: async (ctx, { enabled }) => {
    const userId = await requireUser(ctx);
    await ctx.db.patch("users", userId, { autoCheckIn: enabled });
  },
});

/** Numele afisat al unui utilizator: username-ul din Convex Auth sau, pentru utilizatorii fictivi, testUsername. */
export async function usernameOf(ctx: QueryCtx, user: Doc<"users"> | Id<"users">): Promise<string> {
  const doc = typeof user === "string" ? await ctx.db.get("users", user) : user;
  if (doc === null) return "utilizator șters";
  if (doc.testUsername) return doc.testUsername;
  const name = await ctx.runQuery(components.authUsername.public.getUsername, { userId: doc._id });
  return name ?? "utilizator";
}

// Utilizator autentificat obligatoriu; intoarce id-ul lui.
export async function requireUser(ctx: QueryCtx) {
  const userId = await getAuthUserId(ctx);
  if (userId === null) fail("Neautentificat");
  return userId;
}

/** true daca utilizatorul are rolul admin. */
export async function isAdmin(ctx: QueryCtx, userId: Id<"users">) {
  return (await ctx.db.get("users", userId))?.role === "admin";
}

// Folosit de functiile de admin (ex. places.create/update/remove): arunca eroare daca nu e admin.
export async function requireAdmin(ctx: QueryCtx) {
  const userId = await requireUser(ctx);
  if (!(await isAdmin(ctx, userId))) fail("Doar adminul poate face asta");
  return userId;
}

/**
 * Adminul sau proprietarul locului (places.ownerId). Intoarce { userId, place, isAdmin }.
 * Erori: Neautentificat, Loc inexistent, Nu ești proprietarul acestui loc.
 */
export async function requirePlaceManager(ctx: QueryCtx, placeId: Id<"places">) {
  const userId = await requireUser(ctx);
  const place = await ctx.db.get("places", placeId);
  if (place === null) fail("Loc inexistent");
  const admin = await isAdmin(ctx, userId);
  if (!admin && place.ownerId !== userId) fail("Nu ești proprietarul acestui loc");
  return { userId, place, isAdmin: admin };
}
