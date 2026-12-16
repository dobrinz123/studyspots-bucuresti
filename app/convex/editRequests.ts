// Cereri de modificare a unui loc catre admin (nume, tip, adresa, pozitie pe harta, descriere, program, site).
import { mutation, query } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { fail } from "./errors";
import { haversineM } from "./geo";
import { cleanPlaceFields } from "./placeFields";
import { placeChanges } from "./schema";
import { requireAdmin, requireUser, usernameOf } from "./users";

const MAX_MOVE_M = 2000;
type Changes = typeof placeChanges.type;
const TEXT_FIELDS = ["name", "type", "address", "description", "openingHours", "website"] as const;

// Valorile actuale ale locului pentru campurile prezente in `changes` (lat/lng impreuna).
function currentValues(place: Doc<"places">, changes: Changes): Changes {
  const out: Record<string, unknown> = {};
  for (const k of TEXT_FIELDS) if (changes[k] !== undefined) out[k] = place[k] ?? "";
  if (changes.lat !== undefined || changes.lng !== undefined) {
    out.lat = place.lat;
    out.lng = place.lng;
  }
  return out as Changes;
}

export const submit = mutation({
  args: { placeId: v.id("places"), changes: placeChanges, message: v.string() },
  handler: async (ctx, { placeId, changes, message }) => {
    const userId = await requireUser(ctx);
    const text = message.trim();
    if (text.length > 1000) fail("Mesajul poate avea cel mult 1000 de caractere");
    const place = await ctx.db.get("places", placeId);
    if (place === null) fail("Loc inexistent");
    const pending = await ctx.db
      .query("placeEditRequests")
      .withIndex("by_place_and_user_and_status", (q) => q.eq("placeId", placeId).eq("userId", userId).eq("status", "pending"))
      .first();
    if (pending !== null) fail("Ai deja o cerere în așteptare pentru acest loc");

    const clean = cleanPlaceFields(changes);
    const kept: Record<string, unknown> = {};
    for (const k of TEXT_FIELDS) {
      const value = clean[k];
      if (value !== undefined && value.trim() !== (place[k] ?? "").trim()) kept[k] = value;
    }
    if (clean.lat !== undefined && clean.lng !== undefined) {
      const moved = haversineM(place.lat, place.lng, clean.lat, clean.lng);
      if (moved >= 1) {
        if (moved > MAX_MOVE_M) fail("Poziția nouă e prea departe de cea actuală (maximum 2 km)");
        kept.lat = clean.lat;
        kept.lng = clean.lng;
      }
    }
    if (Object.keys(kept).length === 0) fail("Nu ai schimbat nimic");
    return await ctx.db.insert("placeEditRequests", {
      userId,
      placeId,
      changes: kept as Changes,
      message: text,
      status: "pending",
      createdAt: Date.now(),
    });
  },
});

export const mine = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return [];
    const rows = await ctx.db.query("placeEditRequests").withIndex("by_user", (q) => q.eq("userId", userId)).order("desc").take(100);
    return await Promise.all(
      rows.map(async (r) => ({
        _id: r._id,
        placeId: r.placeId,
        placeName: (await ctx.db.get("places", r.placeId))?.name ?? "Loc șters",
        changes: r.changes,
        message: r.message,
        status: r.status,
        createdAt: r.createdAt,
        decidedAt: r.decidedAt ?? null,
        reason: r.reason ?? null,
      })),
    );
  },
});

export const pending = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const rows = await ctx.db.query("placeEditRequests").withIndex("by_status", (q) => q.eq("status", "pending")).order("desc").take(200);
    return await Promise.all(
      rows.map(async (r) => {
        const place = await ctx.db.get("places", r.placeId);
        return {
          _id: r._id,
          placeId: r.placeId,
          placeName: place?.name ?? "Loc șters",
          current: place === null ? {} : currentValues(place, r.changes),
          changes: r.changes,
          message: r.message,
          username: await usernameOf(ctx, r.userId),
          createdAt: r.createdAt,
        };
      }),
    );
  },
});

export const decide = mutation({
  args: { requestId: v.id("placeEditRequests"), approve: v.boolean(), reason: v.optional(v.string()) },
  handler: async (ctx, { requestId, approve, reason }) => {
    const adminId = await requireAdmin(ctx);
    const req = await ctx.db.get("placeEditRequests", requestId);
    if (req === null) fail("Cerere inexistentă");
    if (req.status !== "pending") fail("Cererea a fost deja procesată");
    const motiv = reason?.trim();
    if (motiv !== undefined && motiv.length > 500) fail("Motivul poate avea cel mult 500 de caractere");
    let before: Changes | undefined;
    if (approve) {
      const clean = cleanPlaceFields(req.changes);
      const place = await ctx.db.get("places", req.placeId);
      if (place === null) fail("Loc inexistent");
      before = currentValues(place, clean);
      await ctx.db.patch("places", req.placeId, clean);
    }
    await ctx.db.patch("placeEditRequests", requestId, {
      status: approve ? "approved" : "rejected",
      decidedBy: adminId,
      decidedAt: Date.now(),
      ...(motiv ? { reason: motiv } : {}),
      ...(before ? { before } : {}),
    });
  },
});
