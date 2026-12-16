#!/usr/bin/env node
// D3 – Aplica data/manual-places.json peste un study-places.geojson existent, FARA retea.
//
// Rulare (din folderul app/):
//   node scripts/add-manual-places.mjs                       actualizeaza public/data/study-places.geojson
//   node scripts/add-manual-places.mjs --in a.geojson --out b.geojson --manual alt.json
//
// Scoate intai locurile manuale puse la o rulare anterioara (metadata.manualOsmIds), apoi le adauga din nou,
// deci poate fi rulat de oricate ori cu acelasi rezultat. Locurile din OSM raman neatinse (cu exceptia
// corecturilor din "overrides"). La o regenerare completa din Overpass (osm-to-geojson.mjs) aceeasi lista
// se aplica automat.
//
// Atentie: daca fisierul contine deja locuri din Overture (scrape-places.mjs), completarile de adresa/site facute de
// scraper la locurile manuale se pierd aici; in acel caz rulati `node scripts/scrape-places.mjs --base --overture-in data/overture-raw.json`.

import { readFile, writeFile } from "node:fs/promises";
import { applyManual, serialize } from "./osm-to-geojson.mjs";

const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(name);
  return i === -1 ? def : args[i + 1];
};
const IN = opt("--in", "public/data/study-places.geojson");
const OUT = opt("--out", IN);
const MANUAL = opt("--manual", "data/manual-places.json");

const fc = JSON.parse(await readFile(IN, "utf8"));
const manual = JSON.parse(await readFile(MANUAL, "utf8"));
const result = applyManual(fc, manual);
await writeFile(OUT, serialize(result));
console.error(`scris ${OUT}: ${result.features.length} locuri (din care ${result.metadata.manual ?? 0} manuale)`, result.metadata.counts);
