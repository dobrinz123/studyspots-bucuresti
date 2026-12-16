// Logica pura a check-in-ului automat (F12): decide din pozitie, locuri si check-in-ul activ, fara efecte secundare.
// Formula Haversine e copiata din convex/geo.ts (frontend-ul nu importa cod de backend).

export const AUTO_DWELL_MS = 2 * 60 * 1000; // cat trebuie sa stai langa un loc
export const AUTO_ENTER_RADIUS_M = 75; // "langa" loc
export const AUTO_LEAVE_RADIUS_M = 200; // "ai plecat" de la loc

export type AutoPlace = { _id: string; lat: number; lng: number; permanentlyClosed?: boolean; temporarilyClosed?: boolean };
export type AutoPosition = { lat: number; lng: number };
export type AutoActive = { placeId: string; createdAt: number; expiresAt: number } | null;

export type AutoState = {
  // locul langa care stau si de cand
  candidate: { placeId: string; since: number } | null;
  // loc la care nu mai fac check-in automat pana plec > 200 m (dupa check-out)
  suppressedPlaceId: string | null;
};

export type AutoAction = { type: "none" } | { type: "checkIn"; placeId: string } | { type: "checkOut" };

export const initialAutoState: AutoState = { candidate: null, suppressedPlaceId: null };

const EARTH_RADIUS_M = 6_371_000;

export function haversineM(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const r = Math.PI / 180;
  const a =
    Math.sin(((lat2 - lat1) * r) / 2) ** 2 +
    Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(((lng2 - lng1) * r) / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(a));
}

const isOpen = (p: AutoPlace) => !p.permanentlyClosed && !p.temporarilyClosed;

export function decideAutoCheckIn(
  state: AutoState,
  position: AutoPosition,
  places: AutoPlace[],
  active: AutoActive,
  now: number,
): { action: AutoAction; nextState: AutoState } {
  const dist = (p: AutoPlace) => haversineM(position.lat, position.lng, p.lat, p.lng);

  // locul de la care am facut check-out nu mai conteaza dupa ce plec la > 200 m
  let suppressed = state.suppressedPlaceId;
  if (suppressed !== null) {
    const sp = places.find((p) => p._id === suppressed);
    if (!sp || dist(sp) > AUTO_LEAVE_RADIUS_M) suppressed = null;
  }

  if (active !== null) {
    const activePlace = places.find((p) => p._id === active.placeId);
    if (activePlace && dist(activePlace) > AUTO_LEAVE_RADIUS_M) {
      return { action: { type: "checkOut" }, nextState: { candidate: null, suppressedPlaceId: suppressed } };
    }
    return { action: { type: "none" }, nextState: { candidate: null, suppressedPlaceId: suppressed } };
  }

  // cel mai apropiat loc deschis
  let nearest: AutoPlace | null = null;
  let nearestM = Infinity;
  for (const p of places) {
    if (!isOpen(p)) continue;
    const d = dist(p);
    if (d < nearestM) {
      nearest = p;
      nearestM = d;
    }
  }
  if (nearest === null || nearestM > AUTO_ENTER_RADIUS_M || nearest._id === suppressed) {
    return { action: { type: "none" }, nextState: { candidate: null, suppressedPlaceId: suppressed } };
  }

  const since = state.candidate?.placeId === nearest._id ? state.candidate.since : now;
  if (now - since >= AUTO_DWELL_MS) {
    // dupa cerere reiau numaratoarea (daca serverul refuza, reincerc abia peste alte 2 minute)
    return {
      action: { type: "checkIn", placeId: nearest._id },
      nextState: { candidate: null, suppressedPlaceId: suppressed },
    };
  }
  return { action: { type: "none" }, nextState: { candidate: { placeId: nearest._id, since }, suppressedPlaceId: suppressed } };
}

// Apelat cand se schimba check-in-ul activ: un check-out facut de utilizator (nu de noi, nu prin expirare)
// opreste check-in-ul automat la acel loc pana pleaca > 200 m.
export function noteActiveChange(
  state: AutoState,
  previous: AutoActive,
  current: AutoActive,
  autoCheckOutPending: boolean,
  now: number,
): AutoState {
  if (previous === null || current !== null) return state;
  if (autoCheckOutPending || previous.expiresAt <= now) return state;
  return { candidate: null, suppressedPlaceId: previous.placeId };
}
