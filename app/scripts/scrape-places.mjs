#!/usr/bin/env node
// D9 – Scraper multi-sursa: OpenStreetMap + Overture Maps Places -> acelasi GeoJSON (public/data/study-places.geojson).
//
// Rulare (din folderul app/):
//   node scripts/scrape-places.mjs                       OSM din Overpass (descarcat) + Overture din S3 (prin DuckDB)
//   node scripts/scrape-places.mjs --base                OSM = locurile din GeoJSON-ul existent (fara retea pentru OSM)
//   node scripts/scrape-places.mjs --osm-in raw.json     OSM = un raspuns Overpass salvat
//   node scripts/scrape-places.mjs --overture-in x.json  Overture = un export salvat (.json sau .geojson), fara DuckDB si fara retea
//   node scripts/scrape-places.mjs --no-overture         doar OSM + lista manuala (ca osm-to-geojson.mjs)
//   optiuni: --out f.geojson  --review-out f.json  --manual f.json | --no-manual  --all-cafes (OSM)
//            --release 2026-11-18.0 (implicit cea mai recenta)  --min-confidence 0.7
//            --save-overture-raw f.json (salveaza exportul brut)  --python <cale> (python cu pachetul duckdb)
//            --curation f.json (implicit data/overture-curation.json; lipsa fisierului = fara curatoriere)
//            --force (ignora pragul de 80%)  --min N (ca la osm-to-geojson.mjs)
//
// Pasii (vezi documentatia, "Scraper-ul multi-sursa"):
//   1. OSM: aceleasi functii ca la D3 (osm-to-geojson.mjs), apoi lista manuala (data/manual-places.json);
//   2. Overture: locurile din dreptunghiul Bucurestiului cu categoriile library / cafe / coffee_shop /
//      coworking_space (categories.primary, la versiunile noi taxonomy.primary), confidence >= 0.7, fara cele
//      marcate inchise definitiv; citite cu DuckDB direct din GeoParquet-urile publice de pe S3 (python + pachetul
//      duckdb: `pip install duckdb`), sau dintr-un export salvat (--overture-in);
//   3. normalizare la formatul existent (nume cu normalizeRo, adresa din addresses[0], site din websites[0]);
//   4. deduplicare: acelasi tip, nume asemanator (fara diacritice/majuscule/cuvinte generice) si sub 75 m => acelasi loc.
//      OSM (si lista manuala) castiga; Overture completeaza doar adresa/site-ul lipsa (`filledFromOverture`);
//   5. "potrivit pentru studiu": bibliotecile si coworking-urile noi din Overture intra (daca numele lor arata a biblioteca /
//      coworking: categoria Overture contine multe birouri, edituri, institutii); cafenelele noi doar daca sunt din
//      lanturile STUDY_CHAINS; restul merg in data/overture-review.json, de verificat de mana;
//   5b. curatoriere (data/overture-curation.json, facuta de mana de echipa, aplicata dupa deduplicare si la fiecare rulare, deci
//      nu se pierde la regenerare): `exclude: [{ sourceId, reason }]` = locuri Overture care nu intra (duplicate ale unor locuri
//      OSM sau puncte gresite; ajung in overture-review.json cu motivul) si `overrides: [{ sourceId, name?, address? }]` =
//      nume / adresa corectate (se aplica inainte de deduplicare). Numele scrise cu MAJUSCULE se aduc automat la "Ted's Coffee Co.";
//   6. metadata: lista surselor (nume, atribuire, licenta, versiune), counts pe tip si sourceCounts pe sursa;
//   7. protectie: nu se scrie daca locurile OSM + manuale scad sub 80% fata de fisierul existent (--force o ignora).
//
// Locurile din Overture au `source: "overture"`, `sourceId: "overture/<id>"` si NU au osmId.
// Rularea e idempotenta: Overture se reia de la zero la fiecare rulare (locurile vechi din Overture se scot intai).
//
// Date © OpenStreetMap contributors (ODbL 1.0) si © Overture Maps Foundation (CDLA-Permissive-2.0 pentru theme=places).

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { pathToFileURL } from "node:url";
import {
  STUDY_CHAINS,
  applyManual,
  assertUsableResponse,
  buildFeatureCollection,
  countByType,
  description,
  fetchOverpass,
  normalizeRo,
  serialize,
  sortFeatures,
  tagSources,
  toFeatures,
} from "./osm-to-geojson.mjs";

const execFileAsync = promisify(execFile);

const DEFAULT_OUT = "public/data/study-places.geojson";
const DEFAULT_MANUAL = "data/manual-places.json";
const DEFAULT_REVIEW = "data/overture-review.json";
const DEFAULT_CURATION = "data/overture-curation.json";
const DEFAULT_MIN = 100;
const KEEP_RATIO = 0.8;
export const BBOX = { minLng: 25.96, maxLng: 26.25, minLat: 44.33, maxLat: 44.55 };
export const MIN_CONFIDENCE = 0.7;
export const DEDUPE_RADIUS_M = 75;
export const LIBRARY_RADIUS_M = 200;
const S3 = "https://overturemaps-us-west-2.s3.amazonaws.com";

export const OVERTURE_SOURCE = {
  id: "overture",
  name: "Overture Maps Places",
  attribution: "© Overture Maps Foundation",
  license: "CDLA-Permissive-2.0 (https://docs.overturemaps.org/attribution/)",
};

// Categoria Overture (categories.primary / taxonomy.primary) -> tipul din aplicatie.
export const CATEGORY_TYPE = {
  library: "library",
  cafe: "cafe",
  coffee_shop: "cafe",
  coworking_space: "coworking",
};

// ---------- distanta si nume ----------

export function distanceM(a, b) {
  const r = Math.PI / 180;
  const h =
    Math.sin(((b[1] - a[1]) * r) / 2) ** 2 +
    Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(((b[0] - a[0]) * r) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

// Cuvinte generice, care nu deosebesc doua locuri (dupa eliminarea diacriticelor si a majusculelor).
const GENERIC = new Set([
  "cafenea", "cafenele", "cafe", "caffe", "cafeteria", "coffee", "cofee", "kafe", "shop", "bar", "the", "la", "de", "si", "and",
  "biblioteca", "biblioteci", "library", "bibl", "filiala", "coworking", "cowork", "co", "working", "space", "spatiu", "hub",
  "ceainarie", "bistro", "roastery", "specialty",
]);

// Literele care nu se descompun in NFD (ı, ş/ș, ţ/ț, ß...) se aduc la litera de baza inainte de comparare.
const FOLD = { "ı": "i", "İ": "i", "ş": "s", "Ş": "s", "ș": "s", "Ș": "s", "ţ": "t", "Ţ": "t", "ț": "t", "Ț": "t", "ß": "ss", "ł": "l", "Ł": "l", "đ": "d", "Đ": "d", "ø": "o", "Ø": "o", "æ": "ae", "Æ": "ae", "œ": "oe", "Œ": "oe" };
export const foldLetters = (s) => s.replace(/[ıİşŞșȘţŢțȚßłŁđĐøØæÆœŒ]/g, (c) => FOLD[c]);

// Cuvinte care nu fac parte din "numele propriu" al unei biblioteci.
const LIBRARY_GENERIC = new Set(["metropolitana", "metropolitan", "bucuresti", "bucharest", "publica", "sediul", "central", "centrala", "principal", "principala", "nr", "no"]);
export const libraryProperName = (name) => nameTokens(name).filter((t) => !LIBRARY_GENERIC.has(t)).join(" ");

// "Cafeneaua Ținută" -> ["tinuta"]: fara diacritice, majuscule, punctuatie si cuvinte generice.
export function nameTokens(name) {
  const plain = foldLetters(String(name ?? ""))
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " si ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  const all = plain.split(" ").filter(Boolean);
  const stripped = all.filter((t) => !GENERIC.has(t) && !/^cafeneaua?$/.test(t));
  return stripped.length > 0 ? stripped : all;
}

// Nume asemanator: egale dupa normalizare, sau suprapunere mare a tokenilor (Jaccard >= 0.6), sau tokenii
// unuia sunt cuprinsi in celalalt (minim doi tokeni, ori un token de cel putin 5 litere).
export function similarNames(a, b) {
  const ta = nameTokens(a);
  const tb = nameTokens(b);
  if (ta.length === 0 || tb.length === 0) return false;
  if (ta.join(" ") === tb.join(" ")) return true;
  const sa = new Set(ta);
  const sb = new Set(tb);
  const inter = [...sa].filter((t) => sb.has(t)).length;
  if (inter === 0) return false;
  if (inter / (sa.size + sb.size - inter) >= 0.6) return true;
  const [small, big] = sa.size <= sb.size ? [sa, sb] : [sb, sa];
  if ([...small].every((t) => big.has(t))) return small.size >= 2 || [...small][0].length >= 5;
  return false;
}

// Categoria Overture "library" prinde si edituri, birouri, institutii; "coworking_space" la fel. Un loc nou intra automat
// doar daca numele lui arata a biblioteca / spatiu de lucru; altfel merge la verificare.
export const LIBRARY_NAME = /bibliotec|librar|mediatec|artotec|filial|lectur|\bbibl\b/i;
export const COWORKING_NAME = /co-?work|workspace|work ?hub|\bspaces?\b|\boffice|anti-?caf|startup|incubator|\bhub\b/i;

// ---------- Overture: citire si normalizare ----------

// Interogarea DuckDB. Schema Overture s-a schimbat: la versiunile noi categoria e in `taxonomy.primary`
// (si exista `operating_status`), la cele vechi in `categories.primary`. Se detecteaza coloanele.
const PYTHON_FETCH = `
import sys, json, duckdb
release, minx, maxx, miny, maxy, minconf = sys.argv[1], *map(float, sys.argv[2:7])
c = duckdb.connect()
c.execute("install httpfs; load httpfs; set s3_region='us-west-2'")
src = f"read_parquet('s3://overturemaps-us-west-2/release/{release}/theme=places/type=place/*', hive_partitioning=1)"
cols = {r[0] for r in c.execute(f"describe select * from {src}").fetchall()}
cat = "p.taxonomy.primary" if "taxonomy" in cols else "p.categories.primary"
status = "p.operating_status" if "operating_status" in cols else "NULL"
brand = "p.brand.names.primary" if "brand" in cols else "NULL"
q = f"""select p.id, p.names.primary, {cat}, p.confidence, p.addresses[1].freeform, p.addresses[1].locality,
  p.websites[1], p.bbox.xmin, p.bbox.ymin, {status}, {brand}
  from {src} p
  where p.bbox.xmin between {minx} and {maxx} and p.bbox.ymin between {miny} and {maxy}
    and {cat} in ('library','cafe','coffee_shop','coworking_space') and p.confidence >= {minconf}
  order by p.id"""
keys = ["id","name","category","confidence","address","locality","website","lng","lat","operatingStatus","brand"]
print(json.dumps([dict(zip(keys, r)) for r in c.execute(q).fetchall()], ensure_ascii=False))
`;

export async function latestRelease() {
  const res = await fetch(`${S3}/?list-type=2&prefix=release/&delimiter=/`, { signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} la lista versiunilor Overture`);
  const xml = await res.text();
  const releases = [...xml.matchAll(/<Prefix>release\/([^/<]+)\/<\/Prefix>/g)].map((m) => m[1]).sort();
  if (releases.length === 0) throw new Error("nu am gasit nicio versiune Overture");
  return releases[releases.length - 1];
}

// Descarca din S3 cu DuckDB (python). Intoarce exportul brut { release, rows }.
export async function fetchOverture({ release, python = "python3", minConfidence = MIN_CONFIDENCE } = {}) {
  const rel = release ?? (await latestRelease());
  console.error(`Overture ${rel}: interoghez S3 cu DuckDB (${python})...`);
  let stdout;
  try {
    ({ stdout } = await execFileAsync(
      python,
      ["-c", PYTHON_FETCH, rel, BBOX.minLng, BBOX.maxLng, BBOX.minLat, BBOX.maxLat, minConfidence].map(String),
      { maxBuffer: 256 * 1024 * 1024, timeout: 600_000 },
    ));
  } catch (e) {
    throw new Error(
      `nu pot citi Overture cu DuckDB (${e.message.split("\n")[0]}). Instalati pachetul: pip install duckdb ` +
        `(sau dati --python <python cu duckdb>), ori folositi --overture-in <export salvat>.`,
    );
  }
  return { release: rel, fetchedAt: new Date().toISOString().slice(0, 10), minConfidence, bbox: BBOX, rows: JSON.parse(stdout.trim().split("\n").pop()) };
}

const first = (x) => (Array.isArray(x) ? x[0] : x);

// Un rand brut (din exportul DuckDB sau din proprietatile unui GeoJSON Overture) -> forma comuna sau null.
export function rowFromAny(r) {
  const p = r.properties ?? r;
  const coords = r.geometry?.coordinates;
  const category =
    p.category ?? p.taxonomy?.primary ?? p.categories?.primary ?? p.basic_category ?? p["categories.primary"] ?? null;
  const name = typeof p.name === "string" ? p.name : (p.names?.primary ?? null);
  const address = typeof p.address === "string" ? p.address : (first(p.addresses)?.freeform ?? null);
  const website = typeof p.website === "string" ? p.website : (first(p.websites) ?? null);
  return {
    id: String(p.id ?? r.id ?? ""),
    name,
    category,
    confidence: Number(p.confidence ?? p.confidence_score ?? 1),
    address,
    locality: p.locality ?? first(p.addresses)?.locality ?? null,
    website,
    lng: Number(p.lng ?? coords?.[0] ?? p.bbox?.xmin),
    lat: Number(p.lat ?? coords?.[1] ?? p.bbox?.ymin),
    operatingStatus: p.operatingStatus ?? p.operating_status ?? null,
    brand: typeof p.brand === "string" ? p.brand : (p.brand?.names?.primary ?? null),
  };
}

// Citeste un export salvat: { rows: [...] }, un array, sau un FeatureCollection GeoJSON.
export function parseOvertureInput(json) {
  const list = Array.isArray(json) ? json : (json.rows ?? json.features ?? []);
  return { release: json.release ?? null, rows: list.map(rowFromAny) };
}

// "Strada X 5, București" / "..., Sector 2" -> "Strada X 5" (OSM are doar strada + numarul).
export function cleanAddress(a) {
  if (typeof a !== "string") return "";
  const parts = a
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .filter((s) => !/^(bucure[sş]ti|bucharest|sector(ul)?\s*\d|municipiul|rom[aâ]nia|\d{5,6})/i.test(s.normalize("NFC")));
  const joined = parts.join(", ");
  // fara cel putin un cuvant ("97-119", "15-17, room 2314") nu e o adresa utila
  if (!/[A-Za-z\u00C0-\u024F]{3}/.test(joined.replace(/\b(room|etaj|apt?|bl|bloc|ofc?|sector)\b/gi, ""))) return "";
  return normalizeRo(joined.normalize("NFC"));
}

// Scoate parametrii de urmarire (utm_*, igshid, fbclid...) si fragmentul din adresa site-ului.
export function cleanWebsite(w) {
  if (typeof w !== "string" || !/^https?:\/\//i.test(w.trim())) return null;
  try {
    const u = new URL(w.trim());
    for (const k of [...u.searchParams.keys()]) if (/^(utm_|igshid$|fbclid$|gclid$|source$|experience$)/i.test(k)) u.searchParams.delete(k);
    u.hash = "";
    return u.toString();
  } catch {
    return null;
  }
}

// "TED'S COFFEE CO." -> "Ted's Coffee Co." (doar cand tot numele e cu majuscule).
export function titleIfAllCaps(name) {
  if (!/[A-ZĂÂÎȘȚ]{2}/.test(name) || /[a-zăâîșț]/.test(name)) return name;
  return name.toLowerCase().replace(/(^|[\s\-(])(\p{L})/gu, (_, sep, c) => sep + c.toUpperCase());
}

const BUCHAREST_LOCALITY = /buc|bur?char|sector/i;

// Rand brut -> { id, name, type, address, website, lng, lat, brand } sau null (nu intra: alta categorie,
// incredere mica, inchis, in afara Bucurestiului, fara nume).
export function normalizeOverture(row, { minConfidence = MIN_CONFIDENCE } = {}) {
  const type = CATEGORY_TYPE[row.category];
  if (!type || !row.id) return null;
  const name = typeof row.name === "string" ? titleIfAllCaps(normalizeRo(row.name.trim().normalize("NFC"))) : "";
  if (!name) return null;
  if (!(row.confidence >= minConfidence)) return null;
  if (row.operatingStatus && row.operatingStatus !== "open") return null; // permanently_closed, temporarily_closed
  if (!Number.isFinite(row.lng) || !Number.isFinite(row.lat)) return null;
  if (row.lng < BBOX.minLng || row.lng > BBOX.maxLng || row.lat < BBOX.minLat || row.lat > BBOX.maxLat) return null;
  // filtrul exact: dreptunghiul prinde si localitati din Ilfov (Voluntari, Popesti-Leordeni...)
  if (row.locality && !BUCHAREST_LOCALITY.test(row.locality.normalize("NFD").replace(/[̀-ͯ]/g, ""))) return null;
  const website = cleanWebsite(row.website);
  return {
    id: row.id,
    name,
    type,
    address: cleanAddress(row.address),
    website,
    lng: Math.round(row.lng * 1e6) / 1e6,
    lat: Math.round(row.lat * 1e6) / 1e6,
    confidence: row.confidence,
    brand: row.brand ?? null,
  };
}

// Formatul din GeoJSON-ul existent, fara osmId (locurile din Overture nu au).
export function overtureFeature(o) {
  return {
    type: "Feature",
    geometry: { type: "Point", coordinates: [o.lng, o.lat] },
    properties: {
      name: o.name,
      type: o.type,
      address: o.address,
      addressApprox: false,
      openingHours: "",
      description: description(o.type, o.brand ? { brand: o.brand } : {}, o.name),
      website: o.website,
      internetAccess: null,
      wheelchair: null,
      source: "overture",
      sourceId: `overture/${o.id}`,
    },
  };
}

// ---------- deduplicare si fuziune ----------

// Cel mai apropiat loc existent cu acelasi tip si nume asemanator, la sub DEDUPE_RADIUS_M; sau null.
function findMatch(o, features) {
  let best = null;
  let bestD = Infinity;
  for (const f of features) {
    const p = f.properties;
    if (p.type !== o.type) continue;
    const d = distanceM(f.geometry.coordinates, [o.lng, o.lat]);
    // biblioteci cu acelasi nume propriu (fara "biblioteca", "filiala", "metropolitana"...): aceeasi pana la 200 m
    const radius =
      o.type === "library" && libraryProperName(p.name) !== "" && libraryProperName(p.name) === libraryProperName(o.name)
        ? LIBRARY_RADIUS_M
        : DEDUPE_RADIUS_M;
    if (d >= radius || !(radius === LIBRARY_RADIUS_M || similarNames(p.name, o.name))) continue;
    if (d < bestD) {
      best = f;
      bestD = d;
    }
  }
  return best;
}

// Imbina locurile din Overture cu cele existente (OSM + manuale); functie pura (nu modifica argumentele).
// Intoarce { features, review, report }. `existing` = lista de features; `overture` = randuri normalizate.
export function mergeOverture(existing, overtureRows, curation = {}) {
  const excluded = new Map((curation.exclude ?? []).map((e) => [e.sourceId, e.reason]));
  const overrides = new Map((curation.overrides ?? []).map((o) => [o.sourceId, o]));
  // corecturile de nume/adresa se aplica inainte de deduplicare
  const overture = overtureRows.map((o) => {
    const ov = overrides.get(`overture/${o.id}`);
    if (!ov) return o;
    return { ...o, ...(ov.name ? { name: normalizeRo(ov.name) } : {}), ...(ov.address !== undefined ? { address: normalizeRo(ov.address) } : {}) };
  });
  const out = existing.map((f) => ({ ...f, properties: { ...f.properties } }));
  const review = [];
  const report = { found: overture.length, duplicatesMerged: 0, duplicatesAmongOverture: 0, filled: 0, added: 0, review: 0, excluded: 0 };
  const addedByOverture = [];
  // cele cu incredere mare intai, ca la duplicate intre ele sa ramana varianta mai sigura
  const sorted = overture.slice().sort((a, b) => b.confidence - a.confidence || a.id.localeCompare(b.id));
  for (const o of sorted) {
    const match = findMatch(o, out.filter((f) => f.properties.source !== "overture"));
    if (match) {
      report.duplicatesMerged++;
      const p = match.properties;
      if (p.permanentlyClosed) continue; // un loc inchis definitiv nu se completeaza
      const filled = new Set(p.filledFromOverture ?? []);
      if (!p.address && o.address) {
        p.address = o.address;
        p.addressApprox = false;
        filled.add("address");
        report.filled++;
      }
      if (!p.website && o.website) {
        p.website = o.website;
        filled.add("website");
        report.filled++;
      }
      if (filled.size > 0) p.filledFromOverture = [...filled].sort();
      continue;
    }
    if (findMatch(o, addedByOverture)) {
      report.duplicatesAmongOverture++;
      continue;
    }
    const excludedWhy = excluded.get(`overture/${o.id}`);
    if (excludedWhy) {
      report.excluded++;
      report.review++;
      review.push({
        sourceId: `overture/${o.id}`, name: o.name, type: o.type, address: o.address, website: o.website,
        lat: o.lat, lng: o.lng, confidence: o.confidence, reason: `exclus (curatoriere): ${excludedWhy}`,
      });
      continue;
    }
    const isChain = STUDY_CHAINS.test(o.name) || STUDY_CHAINS.test(o.brand ?? "");
    const reason =
      o.type === "cafe" && !isChain
        ? "cafenea fara informatii Wi-Fi si din afara lanturilor cunoscute"
        : o.type === "library" && !LIBRARY_NAME.test(o.name)
          ? "categorie biblioteca, dar numele nu arata a biblioteca (birou, editura, institutie?)"
          : o.type === "coworking" && !COWORKING_NAME.test(o.name)
            ? "categorie coworking, dar numele nu arata a spatiu de lucru"
            : null;
    if (reason) {
      review.push({
        sourceId: `overture/${o.id}`,
        name: o.name,
        type: o.type,
        address: o.address,
        website: o.website,
        lat: o.lat,
        lng: o.lng,
        confidence: o.confidence,
        reason,
      });
      report.review++;
      continue;
    }
    const f = overtureFeature(o);
    addedByOverture.push(f);
    out.push(f);
    report.added++;
  }
  // total stabil la rulari repetate: campurile completate se numara dupa marcajele din features
  report.filled = out.reduce((n, f) => n + (f.properties.filledFromOverture?.length ?? 0), 0);
  review.sort((a, b) => a.name.localeCompare(b.name, "ro") || a.sourceId.localeCompare(b.sourceId));
  return { features: sortFeatures(out), review, report };
}

export function countBySource(features) {
  const counts = {};
  for (const f of features) counts[f.properties.source] = (counts[f.properties.source] ?? 0) + 1;
  return counts;
}

export function countByTypeAndSource(features) {
  const t = {};
  for (const f of features) {
    const k = f.properties.source;
    t[k] ??= { library: 0, cafe: 0, coworking: 0 };
    t[k][f.properties.type]++;
  }
  return t;
}

// metadata.sources + counts + sourceCounts + sumar Overture; pastreaza restul metadatelor (inclusiv cele manuale).
export function withSourcesMetadata(fc, { overture = null } = {}) {
  const osm = {
    id: "osm",
    name: "OpenStreetMap, prin Overpass API",
    attribution: "© OpenStreetMap contributors",
    license: "ODbL 1.0 (https://www.openstreetmap.org/copyright)",
    timestamp: fc.metadata?.osmTimestamp ?? null,
  };
  const sources = [osm];
  if ((fc.metadata?.manual ?? 0) > 0) {
    sources.push({
      id: "manual",
      name: "Lista curatoriata de echipa (data/manual-places.json)",
      attribution: "© OpenStreetMap contributors",
      license: "ODbL 1.0 (https://www.openstreetmap.org/copyright)",
      timestamp: null,
    });
  }
  const { overture: _o, sources: _s, sourceCounts: _c, ...rest } = fc.metadata ?? {};
  if (overture) {
    sources.push({ ...OVERTURE_SOURCE, release: overture.release, timestamp: overture.fetchedAt ?? null });
  }
  return {
    ...fc,
    metadata: {
      ...rest,
      attribution: sources.some((s) => s.id === "overture") ? `${osm.attribution}; ${OVERTURE_SOURCE.attribution}` : osm.attribution,
      sources,
      counts: countByType(fc.features),
      sourceCounts: countBySource(fc.features),
      ...(overture ? { overture: { release: overture.release, ...overture.report } } : {}),
    },
  };
}

// ---------- linia de comanda ----------

// Locurile OSM + manuale din fisierul de iesire existent (null daca lipseste), pentru pragul de 80%.
async function existingCount(path) {
  try {
    const old = JSON.parse(await readFile(path, "utf8"));
    return Array.isArray(old.features) ? old.features.filter((f) => (f.properties?.source ?? "osm") !== "overture").length : null;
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
  const reviewOut = opt("--review-out") ?? DEFAULT_REVIEW;
  const force = flag("--force");
  const min = opt("--min") === undefined ? DEFAULT_MIN : Number(opt("--min"));
  const minConfidence = opt("--min-confidence") === undefined ? MIN_CONFIDENCE : Number(opt("--min-confidence"));
  if (!Number.isInteger(min) || min < 0) throw new Error(`--min trebuie sa fie un numar intreg >= 0`);
  if (!(minConfidence >= 0 && minConfidence <= 1)) throw new Error(`--min-confidence trebuie sa fie intre 0 si 1`);

  // 1. OSM
  let fc;
  const report = {};
  if (flag("--base")) {
    const basePath = opt("--base")?.startsWith("--") ? undefined : opt("--base");
    const base = JSON.parse(await readFile(basePath ?? out, "utf8"));
    // se pastreaza doar locurile din OSM: cele manuale (metadata.manualOsmIds) si cele din Overture se refac
    const manualIds = new Set(base.metadata?.manualOsmIds ?? []);
    const osmFeatures = tagSources(base.features).filter(
      (f) => f.properties.source === "osm" && !manualIds.has(f.properties.osmId),
    );
    const { counts: _c, manual: _m, manualSource: _s, manualOsmIds: _i, ...meta } = base.metadata ?? {};
    fc = { ...base, metadata: meta, features: osmFeatures };
  } else {
    const raw = opt("--osm-in") ? JSON.parse(await readFile(opt("--osm-in"), "utf8")) : await fetchOverpass();
    assertUsableResponse(raw);
    fc = buildFeatureCollection(raw, toFeatures(raw.elements, { allCafes: flag("--all-cafes") }), { allCafes: flag("--all-cafes") });
  }
  report.osm = fc.features.length;
  if (!flag("--no-manual")) {
    fc = applyManual(fc, JSON.parse(await readFile(opt("--manual") ?? DEFAULT_MANUAL, "utf8")));
  }
  report.manual = fc.metadata.manual ?? 0;
  report.osm = fc.features.length - report.manual;

  // 2-5. Overture
  let overtureMeta = null;
  let review = [];
  if (!flag("--no-overture")) {
    let exported;
    if (opt("--overture-in")) exported = parseOvertureInput(JSON.parse(await readFile(opt("--overture-in"), "utf8")));
    else exported = await fetchOverture({ release: opt("--release"), python: opt("--python"), minConfidence });
    if (opt("--save-overture-raw")) {
      await writeFile(opt("--save-overture-raw"), JSON.stringify(exported) + "\n");
    }
    const normalized = exported.rows.map((r) => normalizeOverture(r, { minConfidence })).filter(Boolean);
    const curationPath = opt("--curation") ?? DEFAULT_CURATION;
    const curation = await readFile(curationPath, "utf8").then(JSON.parse, (e) => {
      if (e.code === "ENOENT" && !opt("--curation")) return {};
      throw e;
    });
    const merged = mergeOverture(fc.features, normalized, curation);
    fc = { ...fc, features: merged.features };
    review = merged.review;
    overtureMeta = {
      release: exported.release ?? opt("--release") ?? null,
      fetchedAt: exported.fetchedAt ?? null,
      report: { rows: exported.rows.length, ...merged.report },
    };
  }
  fc = withSourcesMetadata(fc, { overture: overtureMeta });

  // 7. Protectie
  const previous = await existingCount(out);
  const current = fc.features.filter((f) => f.properties.source !== "overture").length;
  const problems = [];
  if (report.osm < min) problems.push(`doar ${report.osm} locuri din OSM (minim ${min}, vezi --min)`);
  if (previous !== null && current < KEEP_RATIO * previous) {
    problems.push(`${current} locuri OSM + manuale, sub ${KEEP_RATIO * 100}% din cele ${previous} din ${out}`);
  }
  if (problems.length > 0 && !force) {
    throw new Error(`REFUZ sa scriu ${out}: ${problems.join("; ")}. Fisierele nu au fost modificate. Folositi --force daca scaderea e intentionata.`);
  }
  if (problems.length > 0) console.error(`atentie (--force): ${problems.join("; ")}`);

  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, serialize(fc));
  if (overtureMeta) {
    await mkdir(dirname(reviewOut), { recursive: true });
    const reviewFile = {
      description:
        "Locuri din Overture Maps care NU au fost adaugate automat: cafenele fara informatii despre Wi-Fi si din afara lanturilor cunoscute, plus biblioteci/coworking-uri cu nume dubios. " +
        "Un membru al echipei le verifica de mana; cele bune se adauga in data/manual-places.json.",
      source: { ...OVERTURE_SOURCE, release: overtureMeta.release },
      count: review.length,
      places: review,
    };
    const lines = review.map((p) => "    " + JSON.stringify(p)).join(",\n");
    const { places: _p, ...head } = reviewFile;
    await writeFile(reviewOut, `${JSON.stringify(head, null, 2).replace(/\n}$/, "")},\n  "places": [\n${lines}\n  ]\n}\n`);
  }

  console.error(`scris ${out}: ${fc.features.length} locuri`, fc.metadata.counts);
  console.error("pe sursa:", fc.metadata.sourceCounts, "| pe sursa si tip:", countByTypeAndSource(fc.features));
  if (overtureMeta) {
    const r = overtureMeta.report;
    console.error(
      `Overture ${overtureMeta.release}: ${r.rows} randuri, ${r.found} dupa filtre; ${r.duplicatesMerged} duplicate unite cu OSM/manual ` +
        `(${r.filled} completari de adresa/site), ${r.duplicatesAmongOverture} duplicate intre ele, ${r.added} locuri noi adaugate, ` +
        `${r.review} trimise la verificare (${reviewOut})`,
    );
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => {
    console.error(`eroare: ${e.message}`);
    process.exit(1);
  });
}
