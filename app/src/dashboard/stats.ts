// D5 – Dashboard: contractul de date pentru statistici si calculul lor.
//
// `DashboardStats` este forma propusa pentru raspunsul query-ului `stats:dashboard` (B10).
// `computeStats` este o functie pura si deterministica (fara DOM / fetch / ceas), deci poate fi folosita si
// pe server, in convex/stats.ts, peste ctx.db.query("places") si ctx.db.query("reviews"). "Acum" nu apare
// aici: query-urile Convex sunt cache-uite, deci sfarsitul ferestrei saptamanale il stabileste clientul.

// Numele tipurilor si ale criteriilor vin din placeMeta.ts (aceleasi ca pe harta si in filtre).
import { criteria, placeTypeKeys, placeTypes, type Criterion, type PlaceType } from "../placeMeta";

export type { Criterion, PlaceType };
export const PLACE_TYPES = placeTypeKeys;
export const CRITERIA = criteria.map((c) => c.key);
export type Ratings = Record<Criterion, number>;

/** "overall" = media celor 5 criterii (toate sunt pe scala 1–5, unde 5 e cel mai bine). */
export type Metric = Criterion | "overall";

export const TYPE_LABEL = Object.fromEntries(placeTypeKeys.map((t) => [t, placeTypes[t].label])) as Record<PlaceType, string>;
export const TYPE_LABEL_PLURAL = Object.fromEntries(placeTypeKeys.map((t) => [t, placeTypes[t].plural])) as Record<
  PlaceType,
  string
>;
/** Numar + substantiv, cu acordul din romana: 0 si 2–19 -> pluralul simplu ("5 recenzii"), 1 -> singularul
 *  ("1 recenzie"), 20 si peste (sau sute rotunde) -> cu "de" ("20 de recenzii", "100 de recenzii", "121 de recenzii"). */
export function countLabel(n: number, one: string, many: string): string {
  if (n === 1) return `1 ${one}`;
  const r = n % 100;
  return n !== 0 && (r === 0 || r >= 20) ? `${n} de ${many}` : `${n} ${many}`;
}
export const reviewsLabel = (n: number) => countLabel(n, "recenzie", "recenzii");

export const METRIC_LABEL = {
  overall: "General",
  ...Object.fromEntries(criteria.map((c) => [c.key, c.label])),
} as Record<Metric, string>;
export const METRIC_HINT: Record<Metric, string> = {
  overall: "media celor 5 criterii",
  crowdedness: "5 = de obicei liber",
  outlets: "5 = priză la orice masă",
  quietness: "5 = foarte liniștit",
  wifi: "5 = rapid și stabil",
  safety: "5 = zonă sigură, ușor accesibilă",
};

export type PlaceStats = {
  id: string;
  name: string;
  type: PlaceType;
  reviewCount: number;
  avg: Ratings;
  overall: number;
};

export type DashboardStats = {
  /** Doar locurile cu cel putin o recenzie. */
  places: PlaceStats[];
  /** Numarul total de locuri (inclusiv fara recenzii), pe tip. */
  placeCount: Record<PlaceType, number>;
  /** Utilizatori distincti care au scris recenzii: total si pe tip de loc. */
  reviewers: Record<PlaceType | "all", number>;
  /** Recenzii pe saptamana (luni 00:00, ora Bucurestiului, ca ms UTC) si pe tip de loc; saptamanile fara recenzii lipsesc. */
  weekly: { weekStart: number; type: PlaceType; count: number }[];
};

export type PlaceInput = { id: string; name: string; type: PlaceType };
export type ReviewInput = { placeId: string; userId: string; ratings: Ratings; createdAt: number };

const HOUR = 3_600_000;
const DAY = 86_400_000;

// Ultima duminica a unei luni (0 = ianuarie), la 00:00 UTC, in ms.
function lastSunday(year: number, month: number): number {
  const lastDay = Date.UTC(year, month + 1, 0);
  return lastDay - new Date(lastDay).getUTCDay() * DAY;
}

/** Decalajul Bucurestiului fata de UTC la momentul `t` (ms): +2 h iarna, +3 h vara (ora de vara a UE:
 *  de la ultima duminica din martie 01:00 UTC pana la ultima duminica din octombrie 01:00 UTC).
 *  Regula e scrisa direct (fara Intl), ca sa dea acelasi rezultat pe server (Convex) si in browser. */
export function bucharestOffset(t: number): number {
  const year = new Date(t).getUTCFullYear();
  const summer = t >= lastSunday(year, 2) + HOUR && t < lastSunday(year, 9) + HOUR;
  return (summer ? 3 : 2) * HOUR;
}

/** Inceputul saptamanii (luni 00:00, ora Bucurestiului) pentru un timestamp in ms; rezultatul e tot in ms UTC. */
export function weekStart(t: number): number {
  const local = t + bucharestOffset(t); // "ceasul de perete" din Bucuresti, citit ca UTC
  const day = Math.floor(local / DAY);
  const dow = (new Date(day * DAY).getUTCDay() + 6) % 7; // 0 = luni
  const mondayLocal = (day - dow) * DAY;
  // schimbarea orei are loc duminica noaptea, deci decalajul de luni 00:00 e fara echivoc
  return mondayLocal - bucharestOffset(mondayLocal - 3 * HOUR);
}

/** Inceputul saptamanii urmatoare (luni 00:00); saptamanile cu schimbarea orei au 167 sau 169 de ore. */
export const nextWeek = (w: number) => weekStart(w + 7 * DAY + 12 * HOUR);
/** Inceputul saptamanii anterioare. */
export const prevWeek = (w: number) => weekStart(w - 1);

export const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
export const overallOf = (r: Ratings) => mean(CRITERIA.map((c) => r[c]));

export function computeStats(places: PlaceInput[], reviews: ReviewInput[]): DashboardStats {
  const byId = new Map(places.map((p) => [p.id, p]));
  const sums = new Map<string, { n: number; s: Ratings }>();
  const reviewers = { all: new Set<string>(), library: new Set<string>(), cafe: new Set<string>(), coworking: new Set<string>() };
  const weekly = new Map<string, { weekStart: number; type: PlaceType; count: number }>();

  for (const r of reviews) {
    const place = byId.get(r.placeId);
    if (!place) continue;
    const acc = sums.get(r.placeId) ?? { n: 0, s: { crowdedness: 0, outlets: 0, quietness: 0, wifi: 0, safety: 0 } };
    acc.n++;
    for (const c of CRITERIA) acc.s[c] += r.ratings[c];
    sums.set(r.placeId, acc);

    reviewers.all.add(r.userId);
    reviewers[place.type].add(r.userId);

    const ws = weekStart(r.createdAt);
    const key = `${ws}|${place.type}`;
    const w = weekly.get(key) ?? { weekStart: ws, type: place.type, count: 0 };
    w.count++;
    weekly.set(key, w);
  }

  const placeStats: PlaceStats[] = [];
  for (const [id, { n, s }] of sums) {
    const p = byId.get(id)!;
    const avg = Object.fromEntries(CRITERIA.map((c) => [c, s[c] / n])) as Ratings;
    placeStats.push({ id, name: p.name, type: p.type, reviewCount: n, avg, overall: overallOf(avg) });
  }

  const placeCount = { library: 0, cafe: 0, coworking: 0 };
  for (const p of places) placeCount[p.type]++;

  return {
    places: placeStats,
    placeCount,
    reviewers: {
      all: reviewers.all.size,
      library: reviewers.library.size,
      cafe: reviewers.cafe.size,
      coworking: reviewers.coworking.size,
    },
    weekly: [...weekly.values()].sort((a, b) => a.weekStart - b.weekStart),
  };
}

/** Media ponderata cu numarul de recenzii (= media peste toate recenziile) pentru un grup de locuri. */
export function groupAverage(places: PlaceStats[]): { reviews: number; avg: Ratings; overall: number } | null {
  const n = places.reduce((a, p) => a + p.reviewCount, 0);
  if (n === 0) return null;
  const avg = Object.fromEntries(
    CRITERIA.map((c) => [c, places.reduce((a, p) => a + p.avg[c] * p.reviewCount, 0) / n]),
  ) as Ratings;
  return { reviews: n, avg, overall: overallOf(avg) };
}

export const metricOf = (p: PlaceStats, m: Metric) => (m === "overall" ? p.overall : p.avg[m]);

// ---- D10: check-in-uri (ocuparea pe ore si zile) ----

export const WEEKDAY_LABEL = ["Luni", "Marți", "Miercuri", "Joi", "Vineri", "Sâmbătă", "Duminică"];
export const checkInsLabel = (n: number) => countLabel(n, "check-in", "check-in-uri");

/** Aceeasi forma ca raspunsul `checkins:stats`. Orele si zilele sunt in ora Bucurestiului; 0 = luni. */
export type CheckInStats = {
  total: number;
  byHour: number[];
  byWeekday: number[];
  busiestNow: { placeId: string; name: string; type: PlaceType; count: number }[];
};

export type CheckInInput = { placeId: string; createdAt: number };

/** Ora (0–23) si ziua saptamanii (0 = luni) in ora Bucurestiului pentru un timestamp in ms. */
export function localHourAndWeekday(t: number): { hour: number; weekday: number } {
  const local = new Date(t + bucharestOffset(t));
  return { hour: local.getUTCHours(), weekday: (local.getUTCDay() + 6) % 7 };
}

/** Numara check-in-urile pe ora si pe zi; `type`/`placeId` filtreaza. `busiestNow` e gol: "acum" nu exista in
 *  datele demonstrative (toate check-in-urile fictive sunt incheiate), iar pe server il calculeaza `checkins:stats`. */
export function computeCheckInStats(
  places: PlaceInput[],
  checkIns: CheckInInput[],
  filter: { type?: PlaceType; placeId?: string } = {},
): CheckInStats {
  const typeOf = new Map(places.map((p) => [p.id, p.type]));
  const byHour = new Array<number>(24).fill(0);
  const byWeekday = new Array<number>(7).fill(0);
  let total = 0;
  for (const c of checkIns) {
    if (filter.placeId !== undefined && c.placeId !== filter.placeId) continue;
    if (filter.type !== undefined && typeOf.get(c.placeId) !== filter.type) continue;
    const { hour, weekday } = localHourAndWeekday(c.createdAt);
    byHour[hour]++;
    byWeekday[weekday]++;
    total++;
  }
  return { total, byHour, byWeekday, busiestNow: [] };
}
