import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

const ratings = v.object({
  crowdedness: v.number(),
  outlets: v.number(),
  quietness: v.number(),
  wifi: v.number(),
  safety: v.number(),
});

const requestStatus = v.union(v.literal("pending"), v.literal("approved"), v.literal("rejected"));

// Campurile unui loc pe care un utilizator le poate propune spre modificare (placeEditRequests).
export const placeChanges = v.object({
  name: v.optional(v.string()),
  type: v.optional(v.union(v.literal("library"), v.literal("cafe"), v.literal("coworking"))),
  address: v.optional(v.string()),
  lat: v.optional(v.number()),
  lng: v.optional(v.number()),
  description: v.optional(v.string()),
  openingHours: v.optional(v.string()),
  website: v.optional(v.string()),
});

export default defineSchema({
  // username-ul si credentialele sunt gestionate de Convex Auth; aici doar campurile aplicatiei.
  // "Proprietar" nu e un rol: rezulta din places.ownerId (un student poate fi si proprietar).
  users: defineTable({
    role: v.optional(v.union(v.literal("student"), v.literal("admin"))),
    // doar pentru utilizatorii fictivi din datele de test (D6): "test_..."; nu se pot autentifica
    testUsername: v.optional(v.string()),
    // check-in automat activat de utilizator (F12); implicit dezactivat
    autoCheckIn: v.optional(v.boolean()),
  }).index("by_testUsername", ["testUsername"]),

  places: defineTable({
    name: v.string(),
    type: v.union(v.literal("library"), v.literal("cafe"), v.literal("coworking")),
    address: v.string(),
    lat: v.number(),
    lng: v.number(),
    description: v.string(),
    openingHours: v.string(),
    avgRatings: ratings,
    reviewCount: v.number(),
    // id-ul OpenStreetMap (ex. "node/123") pentru locurile importate din GeoJSON (D3/B11)
    osmId: v.optional(v.string()),
    // sursa locului (D9): osm / overture / manual (lista echipei) / admin (adaugat din aplicatie)
    source: v.optional(v.union(v.literal("osm"), v.literal("overture"), v.literal("manual"), v.literal("admin"))),
    // id-ul in sursa (ex. "overture/<id>"); cheie de deduplicare la import, alaturi de osmId
    sourceId: v.optional(v.string()),
    website: v.optional(v.string()),
    // proprietarul locului (B14), aprobat de admin printr-o cerere ownerClaims
    ownerId: v.optional(v.id("users")),
    announcement: v.optional(v.string()),
    temporarilyClosed: v.optional(v.boolean()),
    // inchis definitiv (BUG-16): ramane pe harta, gri, dar nu intra la "cel mai apropiat" si nu primeste check-in
    permanentlyClosed: v.optional(v.boolean()),
    // numarul de check-in-uri active (B13); lipsa = 0
    checkInsNow: v.optional(v.number()),
  })
    .index("by_type", ["type"])
    .index("by_osmId", ["osmId"])
    .index("by_sourceId", ["sourceId"])
    .index("by_owner", ["ownerId"]),

  reviews: defineTable({
    placeId: v.id("places"),
    userId: v.id("users"),
    ratings,
    comment: v.string(),
    createdAt: v.number(),
    // autorul a facut check-in la loc inainte de recenzie (stabilit la scriere)
    verifiedVisit: v.optional(v.boolean()),
    // raspunsul proprietarului (B14)
    ownerReply: v.optional(v.string()),
    ownerReplyAt: v.optional(v.number()),
  })
    .index("by_place", ["placeId"])
    .index("by_user", ["userId"])
    .index("by_place_and_user", ["placeId", "userId"]),

  favorites: defineTable({
    userId: v.id("users"),
    placeId: v.id("places"),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_place", ["placeId"])
    .index("by_user_and_place", ["userId", "placeId"]),

  // Check-in-uri (B13). Activ = endedAt lipseste. Coordonatele utilizatorului NU se salveaza, doar distanta.
  checkIns: defineTable({
    userId: v.id("users"),
    placeId: v.id("places"),
    createdAt: v.number(),
    // sfarsitul programat (createdAt + 2 h); la expirare, functia programata seteaza endedAt
    expiresAt: v.number(),
    // momentul real al sfarsitului: check-out manual, check-out automat sau expirare
    endedAt: v.optional(v.number()),
    // cat de plin e acum, dupa utilizator (1 = foarte plin, 5 = aproape gol), optional
    crowdNow: v.optional(v.number()),
    distanceM: v.number(),
    // facut automat de aplicatie (check-in automat), nu prin buton
    auto: v.boolean(),
  })
    .index("by_user", ["userId"])
    .index("by_user_and_endedAt", ["userId", "endedAt"])
    .index("by_user_and_place", ["userId", "placeId"])
    .index("by_place", ["placeId"])
    .index("by_createdAt", ["createdAt"])
    // check-in-urile active (endedAt lipsa) ordonate dupa expirare: curatarea periodica le gaseste exact
    .index("by_endedAt_and_expiresAt", ["endedAt", "expiresAt"]),

  // Cereri de revendicare a unui loc (B14), aprobate sau respinse de admin.
  ownerClaims: defineTable({
    userId: v.id("users"),
    placeId: v.id("places"),
    message: v.string(),
    status: requestStatus,
    createdAt: v.number(),
    decidedBy: v.optional(v.id("users")),
    decidedAt: v.optional(v.number()),
    reason: v.optional(v.string()),
  })
    .index("by_status", ["status"])
    .index("by_place", ["placeId"])
    .index("by_place_and_status", ["placeId", "status"])
    .index("by_user", ["userId"]),

  // Cereri de modificare a unui loc (nume, adresa, pozitie pe harta etc.), trimise de utilizatori
  // (inclusiv proprietari) si aplicate doar dupa aprobarea adminului.
  placeEditRequests: defineTable({
    userId: v.id("users"),
    placeId: v.id("places"),
    changes: placeChanges,
    message: v.string(),
    status: requestStatus,
    createdAt: v.number(),
    decidedBy: v.optional(v.id("users")),
    decidedAt: v.optional(v.number()),
    reason: v.optional(v.string()),
    // valorile locului inainte de aplicare (doar campurile schimbate), pentru istoric
    before: v.optional(placeChanges),
  })
    .index("by_status", ["status"])
    .index("by_place", ["placeId"])
    .index("by_place_and_user_and_status", ["placeId", "userId", "status"])
    .index("by_user", ["userId"]),
});
