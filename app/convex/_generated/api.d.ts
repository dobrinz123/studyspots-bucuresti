/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as admin from "../admin.js";
import type * as auth from "../auth.js";
import type * as checkins from "../checkins.js";
import type * as crons from "../crons.js";
import type * as editRequests from "../editRequests.js";
import type * as errors from "../errors.js";
import type * as favorites from "../favorites.js";
import type * as geo from "../geo.js";
import type * as importData from "../importData.js";
import type * as owners from "../owners.js";
import type * as placeFields from "../placeFields.js";
import type * as places from "../places.js";
import type * as reviews from "../reviews.js";
import type * as stats from "../stats.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  admin: typeof admin;
  auth: typeof auth;
  checkins: typeof checkins;
  crons: typeof crons;
  editRequests: typeof editRequests;
  errors: typeof errors;
  favorites: typeof favorites;
  geo: typeof geo;
  importData: typeof importData;
  owners: typeof owners;
  placeFields: typeof placeFields;
  places: typeof places;
  reviews: typeof reviews;
  stats: typeof stats;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  auth: import("@convex-dev/auth/_generated/component.js").ComponentApi<"auth">;
  authPassword: import("@convex-dev/auth/components/password/_generated/component.js").ComponentApi<"authPassword">;
  authUsername: import("@convex-dev/auth/components/username/_generated/component.js").ComponentApi<"authUsername">;
};
