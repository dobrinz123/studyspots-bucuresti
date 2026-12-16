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
//   node scripts/osm-to-geojson.mjs --no-manual      nu adauga locurile din data/manual-places.json (implicit se adauga)
//   node scripts/osm-to-geojson.mjs --manual alt.json  foloseste alt fisier de locuri manuale
//
// Locurile manuale (data/manual-places.json: lista curatoriata a echipei, cu coordonate din OpenStreetMap/Nominatim)
// se adauga dupa filtrarea Overpass, ca sa nu se piarda la o regenerare. Pentru a le aplica fisierului existent,
// fara retea: node scripts/add-manual-places.mjs
//
// Protectii (un raspuns Overpass gol sau partial nu trebuie sa suprascrie datele bune):
//   - un raspuns cu "remark" de eroare (ex. "runtime error: Query timed out") e socotit esuat; la descarcare
//     se incearca urmatorul server, iar cu --in scriptul se opreste;
//   - nu se scrie nimic daca sunt sub 100 de locuri (--min N schimba pragul) sau sub 80% din cate are
//     deja fisierul de iesire; --force ignora aceste doua praguri. Iesirea e atunci cod 1, fisierul ramane neatins.
//
// Functiile pure (classify, toFeatures, serialize, normalizeRo...) sunt exportate, ca sa poata fi refolosite
// (de ex. de scraperul D9); linia de comanda ruleaza doar cand fisierul e pornit direct.
//
// Sursa fiecarui loc (D9): proprietatile `source` si `sourceId`, adaugate dupa celelalte (ordinea veche nu se schimba):
//   - source "osm"    + sourceId "osm/<osmId>"   (ex. "osm/node/123"): elementele din Overpass;
//   - source "manual" + sourceId = osmId din lista manuala ("manual/<slug>" pentru locurile fara POI OSM, sau
//     "node/123" pentru cele care au un POI OSM; fara prefixul "osm/", ca sa se deosebeasca de cele din Overpass);
//   - source "overture" + sourceId "overture/<id>" (vezi scrape-places.mjs; aceste locuri nu au osmId).
// `permanentlyClosed: true` apare DOAR la locurile din lista manuala cu status "closed" (BUG-16).
//
// Proprietatile fiecarui punct corespund tabelului `places` din convex/schema.ts
// (name, type, address, openingHours, description), plus osmId pentru import (B11) fara duplicate.
// Coordonatele sunt in geometrie: [lng, lat], WGS84.
//
// Date © OpenStreetMap contributors, licenta ODbL 1.0 – https://www.openstreetmap.org/copyright

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { pathToFileURL } from "node:url";

const USER_AGENT = "studyspots-bucuresti/0.1 (proiect student ISI)";
const DEFAULT_OUT = "public/data/study-places.geojson";
const DEFAULT_MANUAL = "data/manual-places.json"; // locuri curatoriate, adaugate peste cele din OSM
const DEFAULT_MIN = 100; // sub atatea locuri, raspunsul Overpass e considerat gol/partial
const KEEP_RATIO = 0.8; // si nu mai putin de 80% din locurile din fisierul existent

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

// Overpass raspunde cu HTTP 200 chiar si cand interogarea a esuat (timeout, lipsa de memorie), punand
// motivul in "remark"; "elements" e atunci gol sau partial.
const REMARK_ERROR = /error|timed out|timeout|out of memory|too many requests|rate.?limit/i;
export function assertUsableResponse(json) {
  if (!json || typeof json !== "object" || !Array.isArray(json.elements)) {
    throw new Error("raspuns Overpass fara lista \"elements\"");
  }
  if (typeof json.remark === "string" && REMARK_ERROR.test(json.remark)) {
    throw new Error(`Overpass a raportat o eroare: ${json.remark}`);
  }
}

export async function fetchOverpass() {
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
        assertUsableResponse(json); // HTTP 200 poate veni cu "remark": "runtime error: Query timed out"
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

// ---------- text ----------

// OSM contine adesea formele cu sedila (ş ţ Ş Ţ, U+015E/F, U+0162/3) in loc de cele corecte cu virgula
// (ș ț Ș Ț, U+0218/9, U+021A/B). Se inlocuiesc doar aceste litere, in rest textul ramane neschimbat.
const CEDILLA_TO_COMMA = { "\u015F": "\u0219", "\u0163": "\u021B", "\u015E": "\u0218", "\u0162": "\u021A" };
export const normalizeRo = (s) => (typeof s === "string" ? s.replace(/[\u015E\u015F\u0162\u0163]/g, (c) => CEDILLA_TO_COMMA[c]) : s);

// ---------- reguli de selectie ----------

// Unele librarii (magazine de carte) sunt etichetate gresit ca amenity=library.
const BOOKSHOP = /^libr[aă]ri|papet[aă]ri|^clb$|t[aâ]rgul c[aă]r[tț]ii|fischer international/i;
// Sub-colectii din cladirea Bibliotecii Metropolitane, cartografiate ca puncte separate.
const SUB_COLLECTION = /^colec[tțţ]ia /i;
// Anticafenelele (plata pe ora, spatiu de lucru) sunt tratate ca spatii de coworking.
const ANTICAFE = /anti-?caf/i;
// Lanturi de cafenele cu locuri la mese, unde se poate sta cu laptopul.
export const STUDY_CHAINS = /^(starbucks|ted'?s coffee|tucano|costa coffee|gloria jean|kahve d|coffee island)/i;
// Formate fara locuri de stat sau nepotrivite pentru invatat.
const NOT_FOR_STUDY_BRANDS = /^5 to go$/i;
const NOT_FOR_STUDY_CUISINE = /shisha|bubble_tea/;

export function classify(t, { allCafes = false } = {}) {
  const name = (t.name ?? "").trim();
  if (!name) return null;
  if (t.opening_hours === "closed" || t.disused === "yes") return null;

  if (ANTICAFE.test(name)) return "coworking";
  if (t.office === "coworking" || t.amenity === "coworking_space") return "coworking";
  if (t.amenity === "library") return BOOKSHOP.test(name) || SUB_COLLECTION.test(name) ? null : "library";
  if (t.amenity === "cafe") {
    if (allCafes) return "cafe";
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
  if (!street) return normalizeRo(t["addr:place"] ?? "");
  return normalizeRo([street, t["addr:housenumber"]].filter(Boolean).join(" "));
}

export function description(type, t, name) {
  let base;
  if (type === "library") {
    if (/universit|politehnic|usamv|academi|chimiei/i.test(name)) base = "Bibliotecă universitară";
    else if (/copii/i.test(name)) base = "Bibliotecă pentru copii și tineret";
    else if (/metropolitan/i.test(name + (t.operator ?? ""))) base = "Filială a Bibliotecii Metropolitane București";
    else if (/na[tțţ]ional/i.test(name)) base = "Bibliotecă națională";
    else base = "Bibliotecă";
  } else if (type === "cafe") {
    base = t.brand ? `Cafenea (${normalizeRo(t.brand)})` : "Cafenea";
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

export function toFeatures(elements, { allCafes = false } = {}) {
  const features = [];
  for (const e of elements) {
    const t = e.tags ?? {};
    const type = classify(t, { allCafes });
    if (!type) continue;
    const lat = e.lat ?? e.center?.lat;
    const lon = e.lon ?? e.center?.lon;
    if (lat == null || lon == null) continue;
    const name = normalizeRo(t.name.trim().normalize("NFC"));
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
        source: "osm",
        sourceId: `osm/${e.type}/${e.id}`,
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
  return sortFeatures(kept);
}

// Ordinea din fisier: tip (biblioteci, coworking, cafenele), apoi nume (colatie romaneasca), apoi osmId.
// Sorteaza pe loc si returneaza aceeasi lista.
export function sortFeatures(features) {
  const order = { library: 0, coworking: 1, cafe: 2 };
  return features.sort(
    (a, b) =>
      order[a.properties.type] - order[b.properties.type] ||
      a.properties.name.localeCompare(b.properties.name, "ro") ||
      (a.properties.osmId ?? a.properties.sourceId ?? "").localeCompare(b.properties.osmId ?? b.properties.sourceId ?? ""),
  );
}

// Adauga `source`/`sourceId` locurilor care nu le au (cele din OSM, din fisiere mai vechi); functie pura, nu
// modifica argumentul. Locurile care le au deja (manual, overture) raman neschimbate.
export function tagSources(features) {
  return features.map((f) => {
    const p = f.properties;
    if (p.source && p.sourceId) return f;
    if (!p.osmId) throw new Error(`loc fara osmId si fara sourceId: ${p.name}`);
    return { ...f, properties: { ...p, source: p.source ?? "osm", sourceId: p.sourceId ?? `osm/${p.osmId}` } };
  });
}

// ---------- locuri adaugate manual (data/manual-places.json) ----------

// Proprietatile unui loc manual, in aceeasi ordine ca la cele din OSM (fisierul ramane uniform).
// `status` si `note` din fisierul manual sunt informative si nu ajung in GeoJSON.
function manualFeature(m) {
  return {
    type: "Feature",
    geometry: { type: "Point", coordinates: [round6(m.lng), round6(m.lat)] },
    properties: {
      osmId: m.osmId,
      name: normalizeRo(m.name.trim().normalize("NFC")),
      type: m.type,
      address: normalizeRo(m.address ?? ""),
      addressApprox: m.addressApprox === true,
      openingHours: m.openingHours ?? "",
      description: normalizeRo(m.description ?? ""),
      website: m.website ?? null,
      internetAccess: m.internetAccess ?? null,
      wheelchair: m.wheelchair ?? null,
      source: "manual",
      sourceId: m.osmId,
      ...(m.status === "closed" ? { permanentlyClosed: true } : {}),
    },
  };
}

// Aplica corecturile si adauga locurile manuale peste lista de features din OSM; functie pura (nu modifica
// argumentele). `manual` = { places: [...], overrides: [...] }.
//  - override: schimba address/addressApprox ale unui loc existent (dupa osmId); daca locul nu e in date (de ex.
//    nu mai trece de selectia Overpass) corectura se ignora si apare in `unmatchedOverrides`;
//  - loc manual al carui osmId exista deja (de ex. OSM l-a inclus intre timp in selectie) => se pastreaza cel din OSM;
//  - rezultatul e sortat cu aceeasi regula ca restul datelor.
// Intoarce { features, added: [osmId...], skipped: [osmId...], unmatchedOverrides: [osmId...] }.
export function mergeManualPlaces(features, manual) {
  const places = manual?.places ?? [];
  const overrides = manual?.overrides ?? [];
  const out = features.map((f) => ({ ...f, properties: { ...f.properties } }));
  const byId = new Map(out.map((f) => [f.properties.osmId, f]));

  const unmatchedOverrides = [];
  for (const o of overrides) {
    const f = byId.get(o.osmId);
    if (!f) {
      unmatchedOverrides.push(o.osmId);
      continue;
    }
    if (typeof o.address === "string") f.properties.address = normalizeRo(o.address);
    if (typeof o.addressApprox === "boolean") f.properties.addressApprox = o.addressApprox;
  }

  const added = [];
  const skipped = [];
  for (const m of places) {
    if (!/^(node|way|relation|manual)\/[^\s/]+$/.test(m.osmId ?? "")) throw new Error(`osmId invalid in lista manuala: ${m.osmId}`);
    if (!["library", "cafe", "coworking"].includes(m.type)) throw new Error(`${m.osmId}: tip invalid (${m.type})`);
    if (!Number.isFinite(m.lat) || !Number.isFinite(m.lng)) throw new Error(`${m.osmId}: coordonate lipsa`);
    if (byId.has(m.osmId)) {
      skipped.push(m.osmId);
      continue;
    }
    const f = manualFeature(m);
    byId.set(m.osmId, f);
    out.push(f);
    added.push(m.osmId);
  }
  return { features: sortFeatures(out), added, skipped, unmatchedOverrides };
}

// Aplica lista manuala unui FeatureCollection complet: scoate locurile manuale puse la o rulare anterioara
// (metadata.manualOsmIds), le adauga din nou si actualizeaza metadata (counts = totalul final).
// Idempotent: a doua rulare cu aceleasi date da exact acelasi rezultat.
export function applyManual(fc, manual, { warn = console.error } = {}) {
  const previous = new Set(fc.metadata?.manualOsmIds ?? []);
  const base = tagSources(fc.features.filter((f) => !previous.has(f.properties.osmId)));
  const merged = mergeManualPlaces(base, manual);
  for (const id of merged.unmatchedOverrides) warn(`atentie: corectura pentru ${id} ignorata (locul nu e in date)`);
  for (const id of merged.skipped) warn(`atentie: ${id} exista deja in date, se pastreaza varianta din OSM`);
  const { counts: _counts, manual: _m, manualSource: _s, manualOsmIds: _i, ...metadata } = fc.metadata ?? {};
  const manualIds = merged.added;
  return {
    ...fc,
    metadata: {
      ...metadata,
      counts: countByType(merged.features),
      ...(manualIds.length > 0
        ? { manual: manualIds.length, manualSource: manual.source ?? null, manualOsmIds: manualIds.slice().sort() }
        : {}),
    },
    features: merged.features,
  };
}

// Adresa lipsa -> strada cea mai apropiata, prin Nominatim (politica de utilizare: max 1 cerere/s,
// User-Agent care identifica aplicatia). Adresele obtinute asa sunt marcate addressApprox: true.
export async function fillAddresses(features) {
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
        f.properties.address = normalizeRo([street, a.house_number].filter(Boolean).join(" "));
        f.properties.addressApprox = true;
      }
    } catch (e) {
      console.error(`  ${f.properties.name}: ${e.message}`);
    }
    await new Promise((r) => setTimeout(r, 1100));
  }
}

// Un feature pe linie: fisierul ramane lizibil si diff-urile din git sunt mici.
export function serialize(fc) {
  const { features, ...head } = fc;
  const lines = features.map((f) => "    " + JSON.stringify(f));
  const headJson = JSON.stringify(head, null, 2).replace(/\n}$/, "");
  return `${headJson},\n  "features": [\n${lines.join(",\n")}\n  ]\n}\n`;
}

export function countByType(features) {
  const counts = { library: 0, cafe: 0, coworking: 0 };
  for (const f of features) counts[f.properties.type]++;
  return counts;
}

export function buildFeatureCollection(raw, features, { allCafes = false } = {}) {
  return {
    type: "FeatureCollection",
    name: "studyspots-bucuresti",
    metadata: {
      source: "OpenStreetMap, prin Overpass API",
      attribution: "© OpenStreetMap contributors",
      license: "ODbL 1.0 (https://www.openstreetmap.org/copyright)",
      osmTimestamp: raw.osm3s?.timestamp_osm_base ?? null,
      selection: allCafes ? "toate cafenelele" : "cafenele cu Wi-Fi sau din lanturi cu locuri la mese",
      counts: countByType(features),
    },
    features,
  };
}

// Numarul de locuri din fisierul de iesire existent (null daca nu exista sau nu e un GeoJSON valid).
// Locurile manuale nu se numara: comparatia e intre locurile din OSM.
async function existingCount(path) {
  try {
    const old = JSON.parse(await readFile(path, "utf8"));
    // doar locurile din OSM: fara cele manuale si fara cele din Overture
    const manual = new Set(old.metadata?.manualOsmIds ?? []);
    return Array.isArray(old.features)
      ? old.features.filter((f) => (f.properties?.source ?? "osm") === "osm" && !manual.has(f.properties?.osmId)).length
      : null;
  } catch (e) {
    if (e.code !== "ENOENT") console.error(`atentie: nu pot citi ${path} pentru comparatie (${e.message})`);
    return null;
  }
}

async function main() {
  const args = process.argv.slice(2);
  const opt = (name) => {
    const i = args.indexOf(name);
    return i === -1 ? undefined : args[i + 1];
  };
  const flag = (name) => args.includes(name);

  const out = opt("--out") ?? DEFAULT_OUT;
  const allCafes = flag("--all-cafes");
  const force = flag("--force");
  const min = opt("--min") === undefined ? DEFAULT_MIN : Number(opt("--min"));
  if (!Number.isInteger(min) || min < 0) throw new Error(`--min trebuie sa fie un numar intreg >= 0 (primit: ${opt("--min")})`);

  const raw = opt("--in") ? JSON.parse(await readFile(opt("--in"), "utf8")) : await fetchOverpass();
  assertUsableResponse(raw);
  if (opt("--save-raw")) await writeFile(opt("--save-raw"), JSON.stringify(raw));

  const features = toFeatures(raw.elements, { allCafes });

  // Protectie: un raspuns gol/partial nu are voie sa suprascrie fisierul bun.
  const previous = await existingCount(out);
  const problems = [];
  if (features.length < min) problems.push(`doar ${features.length} locuri (minim ${min}, vezi --min)`);
  if (previous !== null && features.length < KEEP_RATIO * previous) {
    problems.push(`${features.length} locuri, sub ${KEEP_RATIO * 100}% din cele ${previous} din ${out}`);
  }
  if (problems.length > 0 && !force) {
    throw new Error(
      `REFUZ sa scriu ${out}: ${problems.join("; ")}. Fisierul nu a fost modificat. ` +
        `Raspunsul Overpass e probabil gol sau partial; reincercati mai tarziu sau folositi --force daca scaderea e intentionata.`,
    );
  }
  if (problems.length > 0) console.error(`atentie (--force): ${problems.join("; ")}`);

  if (flag("--fill-addresses")) await fillAddresses(features);
  let fc = buildFeatureCollection(raw, features, { allCafes });
  if (!flag("--no-manual")) {
    const manual = JSON.parse(await readFile(opt("--manual") ?? DEFAULT_MANUAL, "utf8"));
    fc = applyManual(fc, manual);
  }

  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, serialize(fc));
  console.error(`scris ${out}: ${fc.features.length} locuri (din care ${fc.metadata.manual ?? 0} manuale)`, fc.metadata.counts);
}

// Linia de comanda ruleaza doar cand fisierul e pornit direct (nu cand e importat).
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => {
    console.error(`eroare: ${e.message}`);
    process.exit(1);
  });
}
