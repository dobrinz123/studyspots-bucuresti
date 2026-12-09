import { components, internal } from "./_generated/api";
import { setupConvexAuth } from "@convex-dev/auth/server";
import { setupUsernamePassword } from "@convex-dev/auth/methods/username-password/server";

const auth = setupConvexAuth({ component: components.auth });
export const { signOut, refreshSession, isAuthenticated } = auth;

// Cont = username + parola (hash-ul parolei e gestionat de Convex Auth, nu de aplicatie).
export const { signUpWithUsernamePassword, signInWithUsernamePassword, changePassword } = setupUsernamePassword(
  auth,
  {
    component: components.authPassword,
    usernameComponent: components.authUsername,
  },
).attachUserCallbacks({ createUser: internal.users.createUser });
