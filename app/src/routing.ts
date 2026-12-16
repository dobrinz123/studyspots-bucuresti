// Trasee pe strazi cu serviciul de rutare ArcGIS (acelasi ca la Lab 3), pe jos sau cu masina.
import Graphic from "@arcgis/core/Graphic";
import Point from "@arcgis/core/geometry/Point";
import type Polyline from "@arcgis/core/geometry/Polyline";
import * as route from "@arcgis/core/rest/route";
import * as networkService from "@arcgis/core/rest/networkService";
import FeatureSet from "@arcgis/core/rest/support/FeatureSet";
import RouteParameters from "@arcgis/core/rest/support/RouteParameters";
import type TravelMode from "@arcgis/core/rest/support/TravelMode";
import "./arcgisConfig";
import type { LatLng } from "./placeMeta";

const ROUTE_URL = "https://route-api.arcgis.com/arcgis/rest/services/World/Route/NAServer/Route_World";

export type RouteMode = "walk" | "drive";

export const routeModes: Record<RouteMode, { label: string; serviceName: string; color: string }> = {
  walk: { label: "Pe jos", serviceName: "Walking Time", color: "#4f46e5" },
  drive: { label: "Mașină", serviceName: "Driving Time", color: "#0284c7" },
};

export type RouteStep = { text: string; km: number; minutes: number };

export type RouteResult = {
  path: Polyline;
  minutes: number;
  km: number;
  steps: RouteStep[];
};

// modurile de deplasare (pe jos, masina) le cer o singura data de la serviciu
let travelModes: Promise<TravelMode[]> | null = null;
function getTravelModes() {
  travelModes ??= networkService
    .fetchServiceDescription(ROUTE_URL)
    .then((d) => d.supportedTravelModes ?? [])
    .catch((e) => {
      travelModes = null; // la urmatoarea cerere incerc din nou
      throw e;
    });
  return travelModes;
}

const stop = (p: LatLng) => new Graphic({ geometry: new Point({ longitude: p.lng, latitude: p.lat }) });

export async function solveRoute(from: LatLng, to: LatLng, mode: RouteMode, signal: AbortSignal): Promise<RouteResult> {
  const travelMode = (await getTravelModes()).find((m) => m.name === routeModes[mode].serviceName);

  const params = new RouteParameters({
    stops: new FeatureSet({ features: [stop(from), stop(to)] }),
    travelMode,
    returnDirections: true,
    directionsLanguage: "ro",
    directionsLengthUnits: "kilometers",
  });

  const data = await route.solve(ROUTE_URL, params, { signal });
  const result = data.routeResults[0];
  if (!result?.route) throw new Error("Nu am găsit niciun traseu.");

  const directions = result.directions;
  // primul pas e "Pornire la Location 1"; il inlocuiesc cu ceva mai clar
  const steps = (directions?.features ?? []).map((f, i, all) => ({
    text: i === 0 ? "Pornești de la poziția ta" : i === all.length - 1 ? "Ai ajuns la destinație" : String(f.attributes.text),
    km: Number(f.attributes.length ?? 0),
    minutes: Number(f.attributes.time ?? 0),
  }));

  return {
    path: result.route.geometry as Polyline,
    minutes: directions?.totalTime ?? 0,
    km: directions?.totalLength ?? 0,
    steps,
  };
}

export function formatDuration(minutes: number) {
  const m = Math.max(1, Math.round(minutes));
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
}
