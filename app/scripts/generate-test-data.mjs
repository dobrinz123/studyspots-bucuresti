#!/usr/bin/env node
// D6 – Date de test: utilizatori si recenzii fictive pentru locurile din public/data/study-places.geojson.
//
// Rulare (din folderul app/):
//   node scripts/generate-test-data.mjs
//   node scripts/generate-test-data.mjs --seed 7 --users 60 --until 2026-12-15
//
// Rezultatul (data/test-data.json) e determinist: aceeasi samanta => aceleasi date.
// Toti utilizatorii au prefixul "test_", ca sa poata fi sterse usor din BD.
// Recenziile refera locurile prin osmId si utilizatorii prin username; la import (B11 + D6)
// se traduc in Id<"places"> si Id<"users">.
//
// Reguli respectate (vezi docs/Documentație proiect/Documentație funcțională și tehnică.md):
//  - fiecare criteriu e un intreg 1–5;
//  - un utilizator are cel mult o recenzie per loc;
//  - crowdedness: 1 = mereu plin, 5 = de obicei gol.

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";

const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(name);
  return i === -1 ? def : args[i + 1];
};

const SEED = Number(opt("--seed", 2026));
const USER_COUNT = Number(opt("--users", 45));
const SINCE = Date.parse(opt("--since", "2026-09-28") + "T08:00:00Z"); // inceputul semestrului
const UNTIL = Date.parse(opt("--until", "2026-11-25") + "T20:00:00Z");
const IN = opt("--in", "public/data/study-places.geojson");
const OUT = opt("--out", "data/test-data.json");

// mulberry32: generator pseudo-aleator mic, cu samanta.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(SEED);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const gauss = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
const clamp15 = (x) => Math.min(5, Math.max(1, Math.round(x)));

const CRITERIA = ["crowdedness", "outlets", "quietness", "wifi", "safety"];

// Profil mediu pe tip de loc (cat de bine iese de obicei la fiecare criteriu).
const PROFILE = {
  library: { crowdedness: 3.4, outlets: 3.0, quietness: 4.5, wifi: 3.2, safety: 4.2 },
  cafe: { crowdedness: 2.8, outlets: 2.4, quietness: 2.3, wifi: 3.8, safety: 4.0 },
  coworking: { crowdedness: 3.7, outlets: 4.6, quietness: 3.9, wifi: 4.6, safety: 4.3 },
};
// Cate recenzii primeste in medie un loc, pe tip (bibliotecile si coworking-urile sunt mai cautate de studenti).
const POPULARITY = { library: 7, cafe: 3.5, coworking: 6 };

const FIRST = ["ana", "andrei", "maria", "ioana", "mihai", "elena", "alex", "bianca", "radu", "irina", "vlad", "teodora",
  "stefan", "diana", "cristi", "raluca", "matei", "sara", "bogdan", "alina", "tudor", "carmen", "dan", "oana", "paul",
  "larisa", "george", "denisa", "victor", "roxana"];
const LAST = ["p", "i", "m", "d", "c", "s", "t", "r", "n", "g", "b", "v"];

const PHRASES = {
  quietness: {
    hi: ["Foarte liniștit, perfect pentru sesiune.", "Se poate lucra concentrat ore întregi.", "Liniște totală la etaj."],
    lo: ["Destul de zgomotos, mai ales după-amiaza.", "Muzica e cam tare pentru învățat.", "Multă lume vorbește la telefon."],
  },
  outlets: {
    hi: ["Prize la aproape fiecare masă.", "Am găsit mereu priză liberă."],
    lo: ["Greu de găsit o priză liberă.", "Prize doar pe un perete, vino cu bateria plină."],
  },
  wifi: {
    hi: ["Wi-Fi rapid și stabil.", "Internetul merge bine și pentru apeluri video."],
    lo: ["Wi-Fi-ul cade des.", "Internet lent la orele de vârf."],
  },
  crowdedness: {
    hi: ["Găsești ușor loc dimineața.", "Rareori e plin."],
    lo: ["Mereu plin după ora 16.", "În sesiune nu mai găsești loc."],
  },
  safety: {
    hi: ["Zonă sigură, aproape de metrou.", "Ușor de ajuns și seara."],
    lo: ["Seara zona nu e prea plăcută.", "Cam departe de transportul în comun."],
  },
};

function comment(r) {
  if (rand() < 0.2) return "";
  const notable = CRITERIA.filter((c) => r[c] >= 4 || r[c] <= 2).sort(() => rand() - 0.5);
  const parts = notable.slice(0, 1 + Math.floor(rand() * 2)).map((c) => pick(PHRASES[c][r[c] >= 4 ? "hi" : "lo"]));
  return parts.join(" ") || "Loc ok pentru câteva ore de învățat.";
}

// Mai multe recenzii spre sfarsitul intervalului (se apropie sesiunea): densitate ~ t^1.6.
function timestamp() {
  const u = rand() ** (1 / 2.6);
  const t = SINCE + u * (UNTIL - SINCE);
  const d = new Date(t);
  d.setUTCHours(7 + Math.floor(rand() * 13), Math.floor(rand() * 60), Math.floor(rand() * 60), 0); // 07:00–19:59 UTC = 09:00–22:59 ora Romaniei (EET/EEST, depinde de ora de vara)
  return Math.min(d.getTime(), UNTIL);
}

// Poisson simplu, pentru numarul de recenzii al unui loc.
function poisson(lambda) {
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= rand();
  } while (p > L);
  return k - 1;
}

const geo = JSON.parse(await readFile(IN, "utf8"));
// Locurile adaugate manual (metadata.manualOsmIds, vezi data/manual-places.json) nu primesc recenzii de test:
// astfel datele de test raman aceleasi cand lista manuala se schimba, iar locurile noi pornesc fara recenzii.
const manualIds = new Set(geo.metadata?.manualOsmIds ?? []);
// Nici locurile care nu vin din OSM (source "overture", D9) nu primesc recenzii de test: datele raman aceleasi dupa scraper.
const places = geo.features
  .map((f) => f.properties)
  .filter((p) => !manualIds.has(p.osmId) && (p.source ?? "osm") === "osm");

const users = [{ username: "test_admin", role: "admin" }];
const taken = new Set(users.map((u) => u.username));
while (users.length < USER_COUNT + 1) {
  const username = `test_${pick(FIRST)}.${pick(LAST)}`;
  if (taken.has(username)) continue;
  taken.add(username);
  users.push({ username, role: "student" });
}
const students = users.filter((u) => u.role === "student");

const reviews = [];
for (const place of places) {
  // Fiecare loc are "personalitatea" lui: abatere fata de profilul tipului.
  const bias = Object.fromEntries(CRITERIA.map((c) => [c, gauss() * 0.7]));
  const count = Math.min(students.length, poisson(POPULARITY[place.type]));
  const reviewers = [...students].sort(() => rand() - 0.5).slice(0, count);
  for (const user of reviewers) {
    const ratings = Object.fromEntries(
      CRITERIA.map((c) => [c, clamp15(PROFILE[place.type][c] + bias[c] + gauss() * 0.7)]),
    );
    reviews.push({ placeOsmId: place.osmId, username: user.username, ratings, comment: comment(ratings), createdAt: timestamp() });
  }
}
reviews.sort((a, b) => a.createdAt - b.createdAt);

const out = {
  description: "Date de test FICTIVE pentru StudySpots București (D6). Nu sunt recenzii reale.",
  generator: { script: "scripts/generate-test-data.mjs", seed: SEED, since: new Date(SINCE).toISOString(), until: new Date(UNTIL).toISOString() },
  counts: { users: users.length, reviews: reviews.length, reviewedPlaces: new Set(reviews.map((r) => r.placeOsmId)).size },
  users,
  reviews,
};

// Un utilizator / o recenzie pe linie: fisier lizibil, diff-uri mici.
const lines = (arr) => arr.map((x) => "    " + JSON.stringify(x)).join(",\n");
const { users: _u, reviews: _r, ...head } = out;
const body =
  JSON.stringify(head, null, 2).replace(/\n}$/, "") +
  `,\n  "users": [\n${lines(users)}\n  ],\n  "reviews": [\n${lines(reviews)}\n  ]\n}\n`;
await mkdir(dirname(OUT), { recursive: true });
await writeFile(OUT, body);
console.error(`scris ${OUT}:`, out.counts);
