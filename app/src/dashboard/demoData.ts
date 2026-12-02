// Date demonstrative pentru dashboard (comutatorul "Date demonstrative" sau BD fara recenzii):
// locurile reale din GeoJSON (D3) + recenziile FICTIVE din data/test-data.json (D6).
import testDataUrl from "../../data/test-data.json?url";
import { computeStats, type DashboardStats, type PlaceInput, type PlaceType, type ReviewInput, type Ratings } from "./stats";

type Feature = { properties: { osmId: string; name: string; type: PlaceType } };
type TestData = {
  generator: { until: string };
  reviews: { placeOsmId: string; username: string; ratings: Ratings; createdAt: number }[];
};

export async function loadDemoStats(): Promise<DashboardStats> {
  const [geo, test] = await Promise.all([
    fetch("/data/study-places.geojson").then((r) => r.json() as Promise<{ features: Feature[] }>),
    fetch(testDataUrl).then((r) => r.json() as Promise<TestData>),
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
  return computeStats(places, reviews, Date.parse(test.generator.until));
}
