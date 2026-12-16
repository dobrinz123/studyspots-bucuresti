import { ConvexError } from "convex/values";

// Toate erorile pentru utilizator se arunca cu ConvexError (BUG-10): mesajul (in romana) ajunge la client
// si pe un deployment de productie, in `error.data`, fara stack si fara caile fisierelor.
export function fail(message: string): never {
  throw new ConvexError(message);
}
