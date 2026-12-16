// Mesajul de afisat pentru o eroare venita de la server (BUG-10): erorile de utilizator vin ca ConvexError
// cu mesajul in romana in `data`; orice alta eroare (retea, bug) primeste un mesaj generic.
import { ConvexError } from "convex/values";

export function errorMessage(error: unknown, fallback = "Ceva n-a mers. Încearcă din nou."): string {
  if (error instanceof ConvexError && typeof error.data === "string") return error.data;
  return fallback;
}
