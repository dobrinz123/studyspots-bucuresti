/// <reference types="vite/client" />
// Pregatirea testelor convex-test: toate modulele din convex/ (fara teste) + utilizatori autentificati.
import { convexTest } from "convex-test";
import { registerCore, sessionIdentity } from "@convex-dev/auth/test";
import { registerPassword } from "@convex-dev/auth/components/password/test";
import { registerUsername } from "@convex-dev/auth/components/username/test";
import schema from "./schema";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";

export const modules = import.meta.glob(["./**/*.ts", "!./**/*.test.ts", "!./test.setup.ts"]);

export function setup() {
  const t = convexTest(schema, modules);
  // componentele Convex Auth, cu numele din convex.config.ts
  registerCore(t, "auth");
  registerPassword(t, "authPassword");
  registerUsername(t, "authUsername");
  return t;
}

export type T = ReturnType<typeof setup>;

let counter = 0;

// Creeaza un cont real (sign-up prin Convex Auth, username + parola) si intoarce clientul autentificat ca el.
// Pentru role = "admin", rolul se seteaza direct in BD (ca admin:makeAdmin).
export async function userClient(t: T, role: "student" | "admin" = "student", username = `user${++counter}`) {
  const result = await t.mutation(api.auth.signUpWithUsernamePassword, { username, password: "parola-test-123" });
  if (result.status !== "complete") throw new Error(`sign-up esuat: ${JSON.stringify(result)}`);
  const as = t.withIdentity(sessionIdentity(result.tokens));
  const me = await as.query(api.users.me, {});
  if (me === null) throw new Error("sign-up fara utilizator");
  const userId = me._id as Id<"users">;
  if (role === "admin") await t.run((ctx) => ctx.db.patch("users", userId, { role: "admin" }));
  return { userId, username, as };
}

export const zeroRatings = { crowdedness: 0, outlets: 0, quietness: 0, wifi: 0, safety: 0 };

// Un loc minimal la coordonatele date (implicit Piata Universitatii).
export async function insertPlace(t: T, fields: Partial<{ name: string; lat: number; lng: number; type: "library" | "cafe" | "coworking" }> = {}) {
  return (await t.run((ctx) =>
    ctx.db.insert("places", {
      name: fields.name ?? "Loc test",
      type: fields.type ?? "cafe",
      address: "Strada Test 1",
      lat: fields.lat ?? 44.4355,
      lng: fields.lng ?? 26.1025,
      description: "",
      openingHours: "",
      avgRatings: zeroRatings,
      reviewCount: 0,
    }),
  )) as Id<"places">;
}
