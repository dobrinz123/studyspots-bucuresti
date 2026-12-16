# StudySpots București

Proiect ISI – aplicație web GIS pentru găsirea locurilor de învățat din București (biblioteci, cafenele, coworking): **197 de locuri** din OpenStreetMap, lista echipei și Overture Maps, cu recenzii pe 5 criterii de studiu, filtre, cel mai apropiat loc și traseu pe străzi, favorite, **check-in** (manual la ≤ 150 m și automat, opțional) pentru ocuparea „acum”, **proprietari** de locuri (revendicare aprobată de admin), **propuneri de modificare** aprobate de admin, modul administrator și un dashboard de statistici (inclusiv ocuparea pe ore din check-in-uri).

Stack: React 19 + TypeScript + Vite, ArcGIS Maps SDK for JavaScript, Convex (bază de date, funcții server, autentificare, funcții programate), Chart.js. Testare: 58 de teste automate (vitest + convex-test) și colecția Postman (129 de cereri).

Echipa: Dobrin David Marius 342C5 (lider), Rusu Andrei Alexandru 342C5, Susai Florian 342C5.

## Link-uri

- Board Trello: [trello.com/b/KF7M3PPl](https://trello.com/b/KF7M3PPl/studyspots-bucure%C8%99ti-proiect-isi)
- Repository GitHub: [github.com/dobrinz123/studyspots-bucuresti](https://github.com/dobrinz123/studyspots-bucuresti)

## Structură

```
docs/
  Documentație proiect/     # documentația (pagini .md) cu schemele ca imagini în diagrame/
  docmost/                  # aceleași pagini, cu schemele ca blocuri PlantUML – pentru import în Docmost
  diagrams/                 # sursele PlantUML (.puml) ale schemelor
  prezentari.md             # structura prezentărilor L10–L14 (intern)
  Documentație proiect/capturi/   # capturile de ecran folosite în Ghidul de utilizare
app/                        # aplicația: Vite + React + TypeScript + Convex + ArcGIS
  convex/                   # backend Convex: schema.ts, auth.ts, users.ts, admin.ts, places.ts, reviews.ts, favorites.ts,
                            #   checkins.ts, owners.ts, editRequests.ts, stats.ts, importData.ts, crons.ts, placeFields.ts, geo.ts, errors.ts
                            #   + testele *.test.ts (vitest + convex-test)
  src/                      # frontend: hartă, filtre, detalii loc, autentificare, traseu
  src/place/, src/checkin/  # recenzii, favorite, check-in manual, revendicare; check-in automat
  src/pages/, src/admin/    # Contul meu, Favorite, Locurile mele; pagina Admin
  src/dashboard/            # pagina Statistici (Chart.js) și statisticile locului
  public/data/study-places.geojson   # locurile (197: 143 OpenStreetMap, 13 lista echipei, 41 Overture Maps)
  data/manual-places.json   # lista echipei: 13 locuri adăugate peste cele din OSM (coordonate din OSM/Nominatim)
  data/overture-curation.json, overture-review.json   # curatorierea Overture și candidații de verificat manual
  data/test-data.json       # utilizatori, recenzii și check-in-uri FICTIVE pentru testare
  scripts/                  # scrape-places.mjs (scraper multi-sursă), osm-to-geojson.mjs, add-manual-places.mjs, generate-test-data.mjs
  postman/                  # colecția Postman (B12), mediul local, run.sh
```

Documentația: [Documentație proiect](docs/Documentație%20proiect/Documentație%20proiect.md) ·
[Introducere](docs/Documentație%20proiect/Introducere.md) ·
[Documentație funcțională și tehnică](docs/Documentație%20proiect/Documentație%20funcțională%20și%20tehnică.md) ·
[Organizare proiect](docs/Documentație%20proiect/Organizare%20proiect.md) ·
[Testare](docs/Documentație%20proiect/Testare.md) ·
[Ghid de utilizare](docs/Documentație%20proiect/Ghid%20de%20utilizare.md)

Fiecare secțiune a documentației are un responsabil; versiunea inițială se scrie la planificare, iar cel care implementează partea respectivă o rescrie detaliat după ce termină (regula este în [Organizare proiect](docs/Documentație%20proiect/Organizare%20proiect.md)); la 16 decembrie 2026 toate secțiunile sunt în versiune detaliată. Se editează pagina din `docs/Documentație proiect/`, apoi aceeași pagină din `docs/docmost/`.

## Randare diagrame PlantUML

Sursele sunt în `docs/diagrams/*.puml` (13 diagrame), imaginile în `docs/Documentație proiect/diagrame/`, iar în `docs/docmost/` aceleași diagrame apar ca blocuri ` ```plantuml ` inline (cu `<<PK>>` / `<<FK>>` scrise `[PK]` / `[FK]`).

```powershell
# necesită Java + plantuml.jar, sau extensia PlantUML din VS Code
java -jar plantuml.jar -tpng -o "../Documentație proiect/diagrame" docs/diagrams/*.puml
```

Fără Java, imaginile se pot randa cu serverul oficial PlantUML (`https://www.plantuml.com/plantuml/png/<cod>`, unde `<cod>` este sursa comprimată deflate și codificată cu alfabetul PlantUML; un script Python de câteva linii este suficient). Folosiți-l doar pentru diagrame fără date personale. Fără Graphviz instalat, diagramele de cazuri de utilizare, arhitectură și ER se randează cu motorul inclus în PlantUML: opțiunea `-Playout=smetana`.

## Rulare aplicație (app/)

Necesită Node.js 20.19+ sau 22.12+ (cerința Vite 8).

```powershell
cd app
npm install
npx convex dev        # prima data: login + creeaza deployment (sau backend local); genereaza convex/_generated si scrie VITE_CONVEX_URL in .env.local
```

În alt terminal, tot din `app/`:

```powershell
npx convex run importData:places     # cele 197 de locuri din GeoJSON (se poate rula de mai multe ori, fără duplicate)
npx convex run importData:testDataChunked   # opțional (în felii de 250, idempotent): 46 de utilizatori, 670 de recenzii și 1927 de check-in-uri FICTIVE, pentru filtre și dashboard
npm run dev                          # http://localhost:5173
```

- Fișierul `app/.env.local` (nu se pune în git) conține `VITE_CONVEX_URL`, scris de `npx convex dev`. Opțional se poate adăuga `VITE_ARCGIS_API_KEY=<cheia ta ArcGIS>`: cu cheie, harta de bază este ArcGIS (`arcgis/light-gray`) și funcționează traseul pe străzi (serviciul de rutare ArcGIS); fără cheie, harta de bază este OpenStreetMap.
- Un cont devine administrator cu `npx convex run admin:makeAdmin '{"userId":"<id>"}'` (id-ul din tabelul `users`, în dashboard-ul Convex). Proprietarii se fac din aplicație: revendicare, apoi aprobare de către admin (pagina Admin).
- `npx convex run importData:clearTestData` șterge utilizatorii fictivi (cei cu `testUsername`) și recenziile, favoritele și check-in-urile lor.
- Build de producție: `npm run build` (`tsc -b && vite build`); verificare de stil: `npm run lint`.

## Teste

```powershell
cd app
npm test                  # 58 de teste automate (vitest + convex-test, 9 fișiere în convex/*.test.ts), fără rețea și fără backend pornit
./postman/run.sh          # colecția Postman (129 de cereri, 211 de aserțiuni) pe backend-ul local, cu Postman CLI; vezi app/postman/README.md
```

`run.sh` cere backend-ul local pornit (`http://127.0.0.1:3210`); creează un cont admin de test, rulează colecția (auto-curățătoare) și o raportează. Cazurile de test manuale și lista de bug-uri sunt în pagina [Testare](docs/Documentație%20proiect/Testare.md).

## Date GIS

```powershell
cd app
node scripts/scrape-places.mjs         # scraper multi-sursă: OSM (Overpass) + Overture Maps (DuckDB pe S3; cere Python + `pip install duckdb`) -> public/data/study-places.geojson
node scripts/scrape-places.mjs --base  # OSM din fișierul existent, doar Overture reîmprospătat
node scripts/osm-to-geojson.mjs --fill-addresses   # doar partea OSM (descarcă din Overpass, completează adresele lipsă prin Nominatim)
node scripts/add-manual-places.mjs     # aplică data/manual-places.json peste study-places.geojson existent, fără rețea (idempotent)
node scripts/generate-test-data.mjs    # regenerează data/test-data.json (determinist, sămânța 2026)
```

`study-places.geojson` are **197 de locuri** (53 biblioteci, 133 cafenele, 11 coworking): 143 din OpenStreetMap (Overpass, 25.11.2026), 13 din lista echipei (`app/data/manual-places.json`; 3 sunt închise definitiv: AYO Café, Acuarela, Bob George) și 41 din Overture Maps (release 2026-11-18.0). Scraper-ul deduplică între surse (același tip, nume asemănător, sub 75 m), aplică curatorierea din `data/overture-curation.json` (16 excluderi, 6 corecturi) și scrie candidații incerți (669) în `data/overture-review.json`, de verificat manual. Opțiunile (`--osm-in`, `--overture-in`, `--no-overture`, `--release`, `--min-confidence`, `--force` etc.) sunt descrise în antetul `scripts/scrape-places.mjs`. Coordonatele locurilor din lista echipei vin doar din OpenStreetMap / Nominatim, nu din Google Maps. Scripturile nu scriu nimic dacă răspunsul Overpass are un `remark` de eroare, sub 100 de locuri (`--min N`) sau sub 80% din locurile OSM existente (`--force` ignoră pragurile).

După regenerarea locurilor: rulați din nou `node scripts/generate-test-data.mjs` dacă s-au schimbat locurile OSM (recenziile de test referă locurile prin `osmId`), reporniți `npx convex dev` (fișierele sunt incluse în funcțiile de import la deploy) și reimportați cu `importData:places` (și, dacă le folosiți, `importData:testData`). Importul deduplică după `osmId` sau `sourceId` și nu suprascrie modificările făcute de administratori sau proprietari.

Atribuire și licențe: © OpenStreetMap contributors, [ODbL 1.0](https://www.openstreetmap.org/copyright); © Overture Maps Foundation (tema Places, CDLA-Permissive-2.0; alte teme Overture au alte licențe, de aceea folosim doar Places). Recenziile, utilizatorii și check-in-urile din `app/data/test-data.json` sunt fictive și servesc doar la testare.
