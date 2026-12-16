// Validarea campurilor editabile ale unui loc, comuna pentru places:create, places:update,
// places:updateByOwner si placeEditRequests (BUG-11: limite de lungime, nume obligatoriu).
import { fail } from "./errors";
import { assertInBucharest } from "./geo";

export const LIMITS = {
  name: 120,
  address: 200,
  description: 2000,
  openingHours: 200,
  website: 300,
  announcement: 500,
} as const;

export type EditableFields = {
  name?: string;
  type?: "library" | "cafe" | "coworking";
  address?: string;
  lat?: number;
  lng?: number;
  description?: string;
  openingHours?: string;
  website?: string;
  announcement?: string;
};

const LABEL: Record<keyof typeof LIMITS, string> = {
  name: "Numele",
  address: "Adresa",
  description: "Descrierea",
  openingHours: "Programul",
  website: "Site-ul",
  announcement: "Anunțul",
};

/**
 * Verifica si normalizeaza (trim) campurile date; intoarce o copie doar cu campurile prezente.
 * Numele, daca e dat, nu poate fi gol. Pozitia, daca e data, trebuie sa aiba ambele coordonate si sa fie in Bucuresti.
 * Site-ul, daca nu e gol, trebuie sa inceapa cu http:// sau https://.
 */
export function cleanPlaceFields<F extends EditableFields>(fields: F, { requireBothCoords = true } = {}): F {
  const out = { ...fields };
  for (const key of Object.keys(LIMITS) as (keyof typeof LIMITS)[]) {
    const value = out[key];
    if (value === undefined) continue;
    if (typeof value !== "string") fail(`${LABEL[key]} trebuie să fie text`);
    const trimmed = value.trim();
    if (trimmed.length > LIMITS[key]) fail(`${LABEL[key]} poate avea cel mult ${LIMITS[key]} de caractere`);
    (out as Record<string, unknown>)[key] = trimmed;
  }
  if (out.name !== undefined && out.name === "") fail("Numele e obligatoriu");
  if (out.website && !/^https?:\/\/\S+$/i.test(out.website)) fail("Site-ul trebuie să înceapă cu http:// sau https://");
  const hasLat = out.lat !== undefined;
  const hasLng = out.lng !== undefined;
  if (requireBothCoords && hasLat !== hasLng) fail("Poziția are nevoie de ambele coordonate");
  if (hasLat && hasLng) assertInBucharest(out.lat!, out.lng!);
  return out;
}
