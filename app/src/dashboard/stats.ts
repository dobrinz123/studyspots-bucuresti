// D5 – Dashboard: contractul de date pentru statistici si calculul lor.
//
// `DashboardStats` este forma propusa pentru raspunsul query-ului `stats:dashboard` (B10).
// `computeStats` este o functie pura (fara DOM / fetch), deci poate fi folosita si pe server,
// in convex/stats.ts, peste ctx.db.query("places") si ctx.db.query("reviews").

export const PLACE_TYPES = ["library", "cafe", "coworking"] as const;
export type PlaceType = (typeof PLACE_TYPES)[number];

export const CRITERIA = ["crowdedness", "outlets", "quietness", "wifi", "safety"] as const;
export type Criterion = (typeof CRITERIA)[number];
export type Ratings = Record<Criterion, number>;

/** "overall" = media celor 5 criterii (toate sunt pe scala 1–5, unde 5 e cel mai bine). */
export type Metric = Criterion | "overall";

export const TYPE_LABEL: Record<PlaceType, string> = { library: "Bibliotecă", cafe: "Cafenea", coworking: "Coworking" };
export const TYPE_LABEL_PLURAL: Record<PlaceType, string> = { library: "Biblioteci", cafe: "Cafenele", coworking: "Coworking" };
export const METRIC_LABEL: Record<Metric, string> = {
  overall: "General",
  crowdedness: "Aglomerație",
  outlets: "Prize",
  quietness: "Liniște",
  wifi: "Wi-Fi",
  safety: "Siguranța zonei",
};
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
  /** Recenzii pe saptamana (luni 00:00 UTC, ms) si pe tip de loc; saptamanile fara recenzii lipsesc. */
  weekly: { weekStart: number; type: PlaceType; count: number }[];
  generatedAt: number;
};

export type PlaceInput = { id: string; name: string; type: PlaceType };
export type ReviewInput = { placeId: string; userId: string; ratings: Ratings; createdAt: number };

const DAY = 86_400_000;

/** Inceputul saptamanii (luni 00:00 UTC) pentru un timestamp in ms. */
export function weekStart(t: number): number {
  const day = Math.floor(t / DAY);
  const dow = (new Date(day * DAY).getUTCDay() + 6) % 7; // 0 = luni
  return (day - dow) * DAY;
}

export const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
export const overallOf = (r: Ratings) => mean(CRITERIA.map((c) => r[c]));

export function computeStats(places: PlaceInput[], reviews: ReviewInput[], now = Date.now()): DashboardStats {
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
    generatedAt: now,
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
