// Starea "uneltelor" de pe harta: formulare care se deschid in locul panoului locului si care pot cere o pozitie de pe harta.
import type { Id } from "../../convex/_generated/dataModel";
import { placeTypes, type LatLng, type PlaceType } from "../placeMeta";

export type MapTool = {
  kind: "propose" | "edit" | "move" | "create";
  placeId: Id<"places"> | null; // null la "create"
  position: LatLng | null; // pozitia aleasa pe harta (noua)
  picking: boolean; // asteapta un click pe harta
};

export const LIMITS = { name: 120, address: 200, description: 2000, openingHours: 200, website: 300, announcement: 500, message: 1000, reason: 500 } as const;

// campurile unei cereri de modificare, in ordinea afisarii
export type ChangeSet = {
  name?: string;
  type?: PlaceType;
  address?: string;
  lat?: number;
  lng?: number;
  description?: string;
  openingHours?: string;
  website?: string;
};

export const fieldLabels: Record<string, string> = {
  name: "Nume",
  type: "Tip",
  address: "Adresă",
  description: "Descriere",
  openingHours: "Program",
  website: "Site",
  position: "Poziție pe hartă",
};

export const textFieldOrder = ["name", "type", "address", "description", "openingHours", "website"] as const;

export function showValue(key: string, value: unknown): string {
  if (value === undefined || value === null || value === "") return "(gol)";
  if (key === "type") return placeTypes[value as PlaceType]?.label ?? String(value);
  return String(value);
}

export const formatCoords = (p: LatLng) => `${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`;

export const formatDate = (ms: number) =>
  new Date(ms).toLocaleString("ro-RO", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export const statusLabel = { pending: "În așteptare", approved: "Aprobată", rejected: "Respinsă" } as const;
