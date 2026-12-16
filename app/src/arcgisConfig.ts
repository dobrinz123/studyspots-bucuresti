import esriConfig from "@arcgis/core/config";

// Cheia ArcGIS vine din app/.env.local (VITE_ARCGIS_API_KEY), care nu se pune in git.
// Cu cheie: harta Esri gri-deschis si rutare pe strazi. Fara cheie: OpenStreetMap si fara trasee.
const apiKey = import.meta.env.VITE_ARCGIS_API_KEY as string | undefined;
if (apiKey) esriConfig.apiKey = apiKey;

export const hasApiKey = Boolean(apiKey);
export const BASEMAP = hasApiKey ? "arcgis/light-gray" : "osm";
