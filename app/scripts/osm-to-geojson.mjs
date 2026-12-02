#!/usr/bin/env node
// D3 – Date GIS: locuri de invatat din Bucuresti, din OpenStreetMap (Overpass API) -> GeoJSON.
//
// Rulare (din folderul app/):
//   node scripts/osm-to-geojson.mjs                  descarca din Overpass si scrie public/data/study-places.geojson
//   node scripts/osm-to-geojson.mjs --in raw.json    foloseste un raspuns Overpass salvat (fara retea)
//   node scripts/osm-to-geojson.mjs --save-raw r.json  salveaza si raspunsul brut
//   node scripts/osm-to-geojson.mjs --all-cafes      include toate cafenelele, nu doar cele potrivite pentru studiu
//   node scripts/osm-to-geojson.mjs --out alt.geojson
//   node scripts/osm-to-geojson.mjs --fill-addresses completeaza adresele lipsa prin Nominatim (reverse geocoding, 1 cerere/s)
//
// Proprietatile fiecarui punct corespund tabelului `places` din convex/schema.ts
// (name, type, address, openingHours, description), plus osmId pentru import (B11) fara duplicate.
// Coordonatele sunt in geometrie: [lng, lat], WGS84.
//
// Date © OpenStreetMap contributors, licenta ODbL 1.0 – https://www.openstreetmap.org/copyright

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";

const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(name);
  return i === -1 ? undefined : args[i + 1];
};
const flag = (name) => args.includes(name);

const OUT = opt("--out") ?? "public/data/study-places.geojson";
const ALL_CAFES = flag("--all-cafes");
const FILL_ADDRESSES = flag("--fill-addresses");
const USER_AGENT = "studyspots-bucuresti/0.1 (proiect student ISI)";

const QUERY = `[out:json][timeout:90];
area["name"="București"]["admin_level"="4"]->.b;
(
  nwr["amenity"="library"](area.b);
  nwr["amenity"="coworking_space"](area.b);
  nwr["office"="coworking"](area.b);
  nwr["amenity"="cafe"](area.b);
);
out center tags;`;

// Serverele publice Overpass sunt des ocupate; se incearca pe rand, cu pauza intre runde.
const ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];

async function fetchOverpass() {
  for (let round = 0; round < 3; round++) {
    for (const url of ENDPOINTS) {
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": USER_AGENT },
          body: new URLSearchParams({ data: QUERY }),
          signal: AbortSignal.timeout(150_000),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        console.error(`ok: ${url} (${json.elements.length} elemente)`);
        return json;
      } catch (e) {
        console.error(`esuat: ${url}: ${e.message}`);
      }
    }
    const wait = 10_000 * 2 ** round;
    console.error(`toate serverele au esuat, reincerc in ${wait / 1000}s`);
    await new Promise((r) => setTimeout(r, wait));
  }
  throw new Error("Overpass indisponibil. Reincercati mai tarziu sau folositi --in <fisier>.");
}

// ---------- reguli de selectie ----------

// Unele librarii (magazine de carte) sunt etichetate gresit ca amenity=library.
const BOOKSHOP = /^libr[aă]ri|papet[aă]ri|^clb$|t[aâ]rgul c[aă]r[tț]ii|fischer international/i;
// Sub-colectii din cladirea Bibliotecii Metropolitane, cartografiate ca puncte separate.
const SUB_COLLECTION = /^colec[tțţ]ia /i;
// Anticafenelele (plata pe ora, spatiu de lucru) sunt tratate ca spatii de coworking.
const ANTICAFE = /anti-?caf/i;
// Lanturi de cafenele cu locuri la mese, unde se poate sta cu laptopul.
const STUDY_CHAINS = /^(starbucks|ted'?s coffee|tucano|costa coffee|gloria jean|kahve d|coffee island)/i;
// Formate fara locuri de stat sau nepotrivite pentru invatat.
const NOT_FOR_STUDY_BRANDS = /^5 to go$/i;
const NOT_FOR_STUDY_CUISINE = /shisha|bubble_tea/;

function classify(t) {
  const name = (t.name ?? "").trim();
  if (!name) return null;
  if (t.opening_hours === "closed" || t.disused === "yes") return null;

  if (ANTICAFE.test(name)) return "coworking";
  if (t.office === "coworking" || t.amenity === "coworking_space") return "coworking";
  if (t.amenity === "library") return BOOKSHOP.test(name) || SUB_COLLECTION.test(name) ? null : "library";
  if (t.amenity === "cafe") {
    if (ALL_CAFES) return "cafe";
    if (NOT_FOR_STUDY_BRANDS.test(t.brand ?? name)) return null;
    if (t.takeaway === "only" || t.internet_access === "no") return null;
    if (NOT_FOR_STUDY_CUISINE.test(t.cuisine ?? "")) return null;
    const wifi = ["wlan", "yes", "wifi", "terminal"].includes(t.internet_access);
    const chain = STUDY_CHAINS.test(t.brand ?? "") || STUDY_CHAINS.test(name);
    return wifi || chain ? "cafe" : null;
  }
  return null;
}

function address(t) {
  const street = t["addr:street"];
  if (!street) return t["addr:place"] ?? "";
  return [street, t["addr:housenumber"]].filter(Boolean).join(" ");
}

function description(type, t, name) {
  let base;
  if (type === "library") {
    if (/universit|politehnic|usamv|academi|chimiei/i.test(name)) base = "Bibliotecă universitară";
    else if (/copii/i.test(name)) base = "Bibliotecă pentru copii și tineret";
    else if (/metropolitan/i.test(name + (t.operator ?? ""))) base = "Filială a Bibliotecii Metropolitane București";
    else if (/na[tțţ]ional/i.test(name)) base = "Bibliotecă națională";
    else base = "Bibliotecă";
  } else if (type === "cafe") {
    base = t.brand ? `Cafenea (${t.brand})` : "Cafenea";
  } else {
    base = ANTICAFE.test(name) ? "Anticafenea (plata pe oră)" : "Spațiu de coworking";
  }
  const extra = [];
  if (["wlan", "yes", "wifi"].includes(t.internet_access)) extra.push("Wi-Fi");
  if (t.outdoor_seating === "yes") extra.push("terasă");
  if (t.air_conditioning === "yes") extra.push("aer condiționat");
  if (t.wheelchair === "yes") extra.push("acces scaun rulant");
  return extra.length ? `${base} · ${extra.join(", ")}` : base;
}

const round6 = (x) => Math.round(x * 1e6) / 1e6;

function distanceM(a, b) {
  const r = Math.PI / 180;
  const h =
    Math.sin(((b[1] - a[1]) * r) / 2) ** 2 +
    Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(((b[0] - a[0]) * r) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

function toFeatures(elements) {
  const features = [];
  for (const e of elements) {
    const t = e.tags ?? {};
    const type = classify(t);
    if (!type) continue;
    const lat = e.lat ?? e.center?.lat;
    const lon = e.lon ?? e.center?.lon;
    if (lat == null || lon == null) continue;
    const name = t.name.trim();
    features.push({
      type: "Feature",
      geometry: { type: "Point", coordinates: [round6(lon), round6(lat)] },
      properties: {
        osmId: `${e.type}/${e.id}`,
        name,
        type,
        address: address(t),
        addressApprox: false,
        openingHours: t.opening_hours ?? "",
        description: description(type, t, name),
        website: t.website ?? t["contact:website"] ?? null,
        internetAccess: t.internet_access ?? null,
        wheelchair: t.wheelchair ?? null,
        _tagCount: Object.keys(t).length,
      },
    });
  }

  // Acelasi loc cartografiat de doua ori (ex. nod + cladire): acelasi nume si tip, la < 150 m.
  features.sort((a, b) => b.properties._tagCount - a.properties._tagCount);
  const kept = [];
  for (const f of features) {
    const dup = kept.find(
      (k) =>
        k.properties.type === f.properties.type &&
        k.properties.name.toLowerCase() === f.properties.name.toLowerCase() &&
        distanceM(k.geometry.coordinates, f.geometry.coordinates) < 150,
    );
    if (!dup) kept.push(f);
  }
  for (const f of kept) delete f.properties._tagCount;

  const order = { library: 0, coworking: 1, cafe: 2 };
  kept.sort(
    (a, b) =>
      order[a.properties.type] - order[b.properties.type] ||
      a.properties.name.localeCompare(b.properties.name, "ro") ||
      a.properties.osmId.localeCompare(b.properties.osmId),
  );
  return kept;
}

// Adresa lipsa -> strada cea mai apropiata, prin Nominatim (politica de utilizare: max 1 cerere/s,
// User-Agent care identifica aplicatia). Adresele obtinute asa sunt marcate addressApprox: true.
async function fillAddresses(features) {
  const missing = features.filter((f) => !f.properties.address);
  console.error(`adrese lipsa: ${missing.length}, completez prin Nominatim...`);
  for (const f of missing) {
    const [lon, lat] = f.geometry.coordinates;
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&addressdetails=1&accept-language=ro&lat=${lat}&lon=${lon}`;
    try {
      const res = await fetch(url, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(30_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const a = (await res.json()).address ?? {};
      const street = a.road ?? a.pedestrian ?? a.footway ?? a.square ?? a.neighbourhood;
      if (street) {
        f.properties.address = [street, a.house_number].filter(Boolean).join(" ");
        f.properties.addressApprox = true;
      }
    } catch (e) {
      console.error(`  ${f.properties.name}: ${e.message}`);
    }
    await new Promise((r) => setTimeout(r, 1100));
  }
}

// Un feature pe linie: fisierul ramane lizibil si diff-urile din git sunt mici.
function serialize(fc) {
  const { features, ...head } = fc;
  const lines = features.map((f) => "    " + JSON.stringify(f));
  const headJson = JSON.stringify(head, null, 2).replace(/\n}$/, "");
  return `${headJson},\n  "features": [\n${lines.join(",\n")}\n  ]\n}\n`;
}

const raw = opt("--in") ? JSON.parse(await readFile(opt("--in"), "utf8")) : await fetchOverpass();
if (opt("--save-raw")) await writeFile(opt("--save-raw"), JSON.stringify(raw));

const features = toFeatures(raw.elements);
if (FILL_ADDRESSES) await fillAddresses(features);
const counts = { library: 0, cafe: 0, coworking: 0 };
for (const f of features) counts[f.properties.type]++;

const fc = {
  type: "FeatureCollection",
  name: "studyspots-bucuresti",
  metadata: {
    source: "OpenStreetMap, prin Overpass API",
    attribution: "© OpenStreetMap contributors",
    license: "ODbL 1.0 (https://www.openstreetmap.org/copyright)",
    osmTimestamp: raw.osm3s?.timestamp_osm_base ?? null,
    selection: ALL_CAFES ? "toate cafenelele" : "cafenele cu Wi-Fi sau din lanturi cu locuri la mese",
    counts,
  },
  features,
};

await mkdir(dirname(OUT), { recursive: true });
await writeFile(OUT, serialize(fc));
console.error(`scris ${OUT}: ${features.length} locuri`, counts);
