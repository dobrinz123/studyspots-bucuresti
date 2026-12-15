// Date demonstrative pentru dashboard (comutatorul "Date demonstrative" sau BD fara recenzii):
// locurile reale din GeoJSON (D3) + recenziile FICTIVE din data/test-data.json (D6).
import testDataUrl from "../../data/test-data.json?url";
import { computeStats, type DashboardStats, type PlaceInput, type PlaceType, type ReviewInput, type Ratings } from "./stats";

type Feature = { properties: { osmId: string; name: string; type: PlaceType } };
type TestData = {
  generator: { until: string };
  reviews: { placeOsmId: string; username: string; ratings: Ratings; createdAt: number }[];
};

// Calea se rezolva fata de baza aplicatiei (vite `base`), nu fata de radacina serverului.
const placesUrl = `${import.meta.env.BASE_URL}data/study-places.geojson`;

async function fetchJson<T>(url: string, what: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url);
  } catch {
    throw new Error(`Nu am putut descărca ${what} (verifică conexiunea).`);
  }
  if (!res.ok) throw new Error(`Nu am putut descărca ${what} (HTTP ${res.status}).`);
  try {
    return (await res.json()) as T;
  } catch {
    throw new Error(`${what[0].toUpperCase()}${what.slice(1)} nu are un format valid.`);
  }
}

/** `asOf` = data ultimei recenzii fictive: sfarsitul ferestrei din graficul pe saptamani (in varianta
 *  demonstrativa fereastra ramane fixata pe intervalul datelor, nu se muta odata cu ziua de azi). */
export async function loadDemoStats(): Promise<{ stats: DashboardStats; asOf: number }> {
  const [geo, test] = await Promise.all([
    fetchJson<{ features: Feature[] }>(placesUrl, "fișierul cu locurile (GeoJSON)"),
    fetchJson<TestData>(testDataUrl, "fișierul cu recenziile demonstrative"),
  ]);
  const places: PlaceInput[] = geo.features.map((f) => ({
    id: f.properties.osmId,
    name: f.properties.name,
    type: f.properties.type,
  }));
  const reviews: ReviewInput[] = test.reviews.map((r) => ({
    placeId: r.placeOsmId,
    userId: r.username,
    ratings: r.ratings,
    createdAt: r.createdAt,
  }));
  return { stats: computeStats(places, reviews), asOf: Date.parse(test.generator.until) };
}
