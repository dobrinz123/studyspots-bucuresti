// Calcule geografice comune (fara PostGIS): distanta Haversine si limitele Bucurestiului.
import { fail } from "./errors";

const EARTH_RADIUS_M = 6_371_000;

/** Distanta pe sfera intre doua puncte, in metri (formula Haversine). */
export function haversineM(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const r = Math.PI / 180;
  const a =
    Math.sin(((lat2 - lat1) * r) / 2) ** 2 +
    Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(((lng2 - lng1) * r) / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(a));
}

// Dreptunghiul in care trebuie sa fie un loc (Bucuresti + Ilfov apropiat).
export const BUCHAREST_BBOX = { minLat: 44.3, maxLat: 44.6, minLng: 25.9, maxLng: 26.35 };

/** Coordonate valide (numere finite in intervalele WGS84). */
export function assertCoords(lat: number, lng: number) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    fail("Coordonate invalide");
  }
}

/** Coordonate valide si in Bucuresti (pentru locuri create, mutate sau propuse). */
export function assertInBucharest(lat: number, lng: number) {
  assertCoords(lat, lng);
  const b = BUCHAREST_BBOX;
  if (lat < b.minLat || lat > b.maxLat || lng < b.minLng || lng > b.maxLng) fail("Locul trebuie să fie în București");
}
