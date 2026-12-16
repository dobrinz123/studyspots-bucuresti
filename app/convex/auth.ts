import { components, internal } from "./_generated/api";
import { mutation } from "./_generated/server";
import { v } from "convex/values";
import { setupConvexAuth } from "@convex-dev/auth/server";
import {
  setupUsernamePassword,
  type SignUpResult,
} from "@convex-dev/auth/methods/username-password/server";

const auth = setupConvexAuth({ component: components.auth });
export const { signOut, refreshSession, isAuthenticated } = auth;

// Cont = username + parola (hash-ul parolei e gestionat de Convex Auth, nu de aplicatie).
const methods = setupUsernamePassword(auth, {
  component: components.authPassword,
  usernameComponent: components.authUsername,
}).attachUserCallbacks({ createUser: internal.users.createUser });
export const { signInWithUsernamePassword, changePassword } = methods;
// varianta bibliotecii, nevalidata: ramane privata modulului (nu se exporta)
// `_handler` exista la rulare pe orice functie inregistrata, dar nu e in tipul public
const librarySignUp = methods.signUpWithUsernamePassword as unknown as {
  _handler: (ctx: unknown, args: { username: string; password: string }) => Promise<SignUpResult>;
};
// daca un upgrade Convex scoate `_handler`, deploy-ul esueaza aici cu un mesaj clar (nu se ajunge la un sign-up nevalidat)
if (typeof librarySignUp._handler !== "function") {
  throw new Error("auth.ts: signUpWithUsernamePassword din @convex-dev/auth nu mai are _handler; actualizati BUG-19");
}

// Politica de username (BUG-19), aplicata pe server inainte de crearea contului.
export const USERNAME_MIN = 3;
export const USERNAME_MAX = 30;
const USERNAME_CHARS = /^[A-Za-z0-9._-]+$/;

/** Intoarce eroarea (in forma bibliotecii Convex Auth) sau null daca username-ul e acceptat. */
export function usernamePolicyError(username: string) {
  if (username.length < USERNAME_MIN) {
    return { error: "USERNAME_TOO_SHORT" as const, minimumLength: USERNAME_MIN };
  }
  if (username.length > USERNAME_MAX) {
    return { error: "USERNAME_TOO_LONG" as const, maximumLength: USERNAME_MAX };
  }
  // "test_" e rezervat utilizatorilor fictivi din datele de test
  if (!USERNAME_CHARS.test(username) || username.toLowerCase().startsWith("test_")) {
    return { error: "USERNAME_HAS_INVALID_CHARACTERS" as const };
  }
  return null;
}

// Inregistrarea e proprie aplicatiei: valideaza username-ul si apoi ruleaza logica bibliotecii.
// Mutatia nevalidata a bibliotecii NU e exportata, deci nu e apelabila din client; o rulam
// direct prin `_handler`, in aceeasi tranzactie.
export const signUpWithUsernamePassword = mutation({
  args: { username: v.string(), password: v.string() },
  handler: async (ctx, args): Promise<SignUpResult> => {
    const userError = usernamePolicyError(args.username);
    if (userError !== null) return { status: "error", userError };
    return await librarySignUp._handler(ctx, args);
  },
});
