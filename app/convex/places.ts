import { internalMutation, query, mutation } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { v } from "convex/values";
import { requireAdmin, requirePlaceManager } from "./users";
import { fail } from "./errors";
import { assertCoords, assertInBucharest, haversineM } from "./geo";
import { cleanPlaceFields } from "./placeFields";

const MAX_PLACES = 1000;
// cate documente copil se sterg la un apel al lui cleanupOrphans (BUG-02)
const CLEANUP_BATCH = 200;

export const placeType = v.union(v.literal("library"), v.literal("cafe"), v.literal("coworking"));

const zero = { crowdedness: 0, outlets: 0, quietness: 0, wifi: 0, safety: 0 };

const criteriaMin = v.object({
  crowdedness: v.optional(v.number()),
  outlets: v.optional(v.number()),
  quietness: v.optional(v.number()),
  wifi: v.optional(v.number()),
  safety: v.optional(v.number()),
});

type MinRatings = {
  crowdedness?: number;
  outlets?: number;
  quietness?: number;
  wifi?: number;
  safety?: number;
};

// Locul trece pragurile? Locurile fara recenzii (medii 0) cad la orice prag > 0, afara de cazul includeUnrated.
function meetsMinimums(p: Doc<"places">, minRatings: MinRatings, includeUnrated: boolean) {
  if (includeUnrated && p.reviewCount === 0) return true;
  const mins = Object.entries(minRatings) as [keyof typeof zero, number | undefined][];
  return mins.every(([k, min]) => min === undefined || p.avgRatings[k] >= min);
}

export const list = query({
  args: {},
  handler: (ctx) => ctx.db.query("places").take(MAX_PLACES),
});

// Lista ca GeoJSON FeatureCollection (puncte), compatibila cu ArcGIS.
export const listGeoJson = query({
  args: {},
  handler: async (ctx) => {
    const places = await ctx.db.query("places").take(MAX_PLACES);
    return {
      type: "FeatureCollection" as const,
      features: places.map((p) => ({
        type: "Feature" as const,
        id: p._id,
        geometry: { type: "Point" as const, coordinates: [p.lng, p.lat] },
        properties: {
          name: p.name,
          type: p.type,
          address: p.address,
          description: p.description,
          openingHours: p.openingHours,
          reviewCount: p.reviewCount,
          permanentlyClosed: p.permanentlyClosed ?? false,
          temporarilyClosed: p.temporarilyClosed ?? false,
          checkInsNow: p.checkInsNow ?? 0,
          ...p.avgRatings,
        },
      })),
    };
  },
});

export const get = query({
  args: { placeId: v.id("places") },
  handler: (ctx, { placeId }) => ctx.db.get("places", placeId),
});

// Filtrare dupa tip si rating minim pe criterii (ex. quietness >= 4).
export const filter = query({
  args: { type: v.optional(placeType), minRatings: v.optional(criteriaMin), includeUnrated: v.optional(v.boolean()) },
  handler: async (ctx, { type, minRatings, includeUnrated }) => {
    const places =
      type === undefined
        ? await ctx.db.query("places").take(MAX_PLACES)
        : await ctx.db.query("places").withIndex("by_type", (q) => q.eq("type", type)).take(MAX_PLACES);
    if (!minRatings) return places;
    return places.filter((p) => meetsMinimums(p, minRatings, includeUnrated ?? false));
  },
});

// Cele mai apropiate `limit` locuri (implicit 1), sortate dupa distanta in km. Optional, doar de un anumit tip
// si cu praguri minime; locurile inchise (definitiv sau temporar) sunt excluse.
export const nearest = query({
  args: {
    lat: v.number(),
    lng: v.number(),
    limit: v.optional(v.number()),
    type: v.optional(placeType),
    minRatings: v.optional(criteriaMin),
  },
  handler: async (ctx, { lat, lng, limit, type, minRatings }) => {
    assertCoords(lat, lng);
    const n = limit ?? 1;
    if (!Number.isInteger(n) || n < 1 || n > 20) fail("Limita trebuie să fie un număr întreg între 1 și 20");
    const places =
      type === undefined
        ? await ctx.db.query("places").take(MAX_PLACES)
        : await ctx.db.query("places").withIndex("by_type", (q) => q.eq("type", type)).take(MAX_PLACES);
    return places
      .filter((p) => !p.permanentlyClosed && !p.temporarilyClosed)
      .filter((p) => !minRatings || meetsMinimums(p, minRatings, false))
      .map((place) => ({ place, km: haversineM(lat, lng, place.lat, place.lng) / 1000 }))
      .sort((a, b) => a.km - b.km)
      .slice(0, n);
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    type: placeType,
    address: v.string(),
    lat: v.number(),
    lng: v.number(),
    description: v.optional(v.string()),
    openingHours: v.optional(v.string()),
    website: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const clean = cleanPlaceFields(args);
    assertInBucharest(clean.lat, clean.lng);
    return await ctx.db.insert("places", {
      name: clean.name,
      type: clean.type,
      address: clean.address,
      lat: clean.lat,
      lng: clean.lng,
      description: clean.description ?? "",
      openingHours: clean.openingHours ?? "",
      ...(clean.website ? { website: clean.website } : {}),
      source: "admin",
      avgRatings: zero,
      reviewCount: 0,
    });
  },
});

export const update = mutation({
  args: {
    placeId: v.id("places"),
    name: v.optional(v.string()),
    type: v.optional(placeType),
    address: v.optional(v.string()),
    lat: v.optional(v.number()),
    lng: v.optional(v.number()),
    description: v.optional(v.string()),
    openingHours: v.optional(v.string()),
    website: v.optional(v.string()),
    announcement: v.optional(v.string()),
    temporarilyClosed: v.optional(v.boolean()),
    permanentlyClosed: v.optional(v.boolean()),
  },
  handler: async (ctx, { placeId, ...fields }) => {
    await requireAdmin(ctx);
    const place = await ctx.db.get("places", placeId);
    if (place === null) fail("Loc inexistent");
    const clean = cleanPlaceFields(fields, { requireBothCoords: false });
    if (clean.lat !== undefined || clean.lng !== undefined) {
      assertInBucharest(clean.lat ?? place.lat, clean.lng ?? place.lng);
    }
    await ctx.db.patch("places", placeId, clean);
  },
});

// Proprietarul (sau adminul) isi poate edita direct descrierea, programul, site-ul, anuntul si starea "inchis temporar".
export const updateByOwner = mutation({
  args: {
    placeId: v.id("places"),
    description: v.optional(v.string()),
    openingHours: v.optional(v.string()),
    website: v.optional(v.string()),
    announcement: v.optional(v.string()),
    temporarilyClosed: v.optional(v.boolean()),
  },
  handler: async (ctx, { placeId, ...fields }) => {
    await requirePlaceManager(ctx, placeId);
    await ctx.db.patch("places", placeId, cleanPlaceFields(fields));
  },
});

// Sterge locul imediat; copiii lui (recenzii, favorite, check-in-uri, cereri) se sterg in loturi, in fundal.
export const remove = mutation({
  args: { placeId: v.id("places") },
  handler: async (ctx, { placeId }) => {
    await requireAdmin(ctx);
    if ((await ctx.db.get("places", placeId)) === null) fail("Loc inexistent");
    await ctx.db.delete("places", placeId);
    await ctx.scheduler.runAfter(0, internal.places.cleanupOrphans, { placeId });
  },
});

// Sterge cel mult CLEANUP_BATCH documente copil ale unui loc sters si se reprogrameaza pana nu mai ramane nimic (BUG-02).
export const cleanupOrphans = internalMutation({
  args: { placeId: v.id("places") },
  handler: async (ctx, { placeId }) => {
    let budget = CLEANUP_BATCH;
    const reviews = await ctx.db.query("reviews").withIndex("by_place", (q) => q.eq("placeId", placeId)).take(budget);
    for (const d of reviews) await ctx.db.delete("reviews", d._id);
    budget -= reviews.length;
    const favorites = await ctx.db.query("favorites").withIndex("by_place", (q) => q.eq("placeId", placeId)).take(budget);
    for (const d of favorites) await ctx.db.delete("favorites", d._id);
    budget -= favorites.length;
    const checkIns = await ctx.db.query("checkIns").withIndex("by_place", (q) => q.eq("placeId", placeId)).take(budget);
    for (const d of checkIns) await ctx.db.delete("checkIns", d._id);
    budget -= checkIns.length;
    const claims = await ctx.db.query("ownerClaims").withIndex("by_place", (q) => q.eq("placeId", placeId)).take(budget);
    for (const d of claims) await ctx.db.delete("ownerClaims", d._id);
    budget -= claims.length;
    const requests = await ctx.db.query("placeEditRequests").withIndex("by_place", (q) => q.eq("placeId", placeId)).take(budget);
    for (const d of requests) await ctx.db.delete("placeEditRequests", d._id);
    budget -= requests.length;
    // bugetul epuizat inseamna ca poate au ramas documente
    if (budget === 0) await ctx.scheduler.runAfter(0, internal.places.cleanupOrphans, { placeId });
  },
});
