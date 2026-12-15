# StudySpots București

Proiect ISI – aplicație web GIS pentru găsirea locurilor de învățat din București (biblioteci, cafenele, coworking), cu recenzii pe criterii de studiu și locuri din OpenStreetMap. Check-in-ul, proprietarii de locuri și scraper-ul multi-sursă (OpenStreetMap + Overture Maps) sunt planificate, nu există încă în aplicație.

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
app/                        # aplicația: Vite + React + TypeScript + Convex + ArcGIS
  convex/                   # backend Convex: schema.ts, auth.ts, users.ts, admin.ts, places.ts, reviews.ts, favorites.ts, stats.ts, importData.ts
  src/                      # frontend: hartă, filtre, detalii loc, autentificare
  src/dashboard/            # pagina Statistici (Chart.js)
  public/data/study-places.geojson   # locurile (143, din OpenStreetMap)
  data/test-data.json       # utilizatori și recenzii FICTIVE pentru testare
  scripts/                  # osm-to-geojson.mjs (date GIS), generate-test-data.mjs (date de test)
```

Documentația: [Documentație proiect](docs/Documentație%20proiect/Documentație%20proiect.md) ·
[Introducere](docs/Documentație%20proiect/Introducere.md) ·
[Documentație funcțională și tehnică](docs/Documentație%20proiect/Documentație%20funcțională%20și%20tehnică.md) ·
[Organizare proiect](docs/Documentație%20proiect/Organizare%20proiect.md) ·
[Testare](docs/Documentație%20proiect/Testare.md) ·
[Ghid de utilizare](docs/Documentație%20proiect/Ghid%20de%20utilizare.md)

Fiecare secțiune a documentației are un responsabil; versiunea inițială se scrie la planificare, iar cel care implementează partea respectivă o rescrie detaliat după ce termină (regula este în [Organizare proiect](docs/Documentație%20proiect/Organizare%20proiect.md)). Se editează pagina din `docs/Documentație proiect/`, apoi aceeași pagină din `docs/docmost/`.

## Randare diagrame PlantUML

```powershell
# necesită Java + plantuml.jar, sau extensia PlantUML din VS Code
java -jar plantuml.jar -tpng -o "../Documentație proiect/diagrame" docs/diagrams/*.puml
```

Fără Graphviz instalat, diagramele de cazuri de utilizare, arhitectură și ER se randează cu motorul inclus în PlantUML: opțiunea `-Playout=smetana` (echivalent cu `!pragma layout smetana` în diagramă).

## Rulare aplicație (app/)

Necesită Node.js 20.19+ sau 22.12+ (cerința Vite 8).

```powershell
cd app
npm install
npx convex dev        # prima data: login + creeaza deployment; genereaza convex/_generated si scrie VITE_CONVEX_URL in .env.local
```

În alt terminal, tot din `app/`:

```powershell
npx convex run importData:places     # cele 143 de locuri din GeoJSON (se poate rula de mai multe ori, fără duplicate)
npx convex run importData:testData   # opțional: 46 de utilizatori și 670 de recenzii FICTIVE, pentru filtre și dashboard
npm run dev                          # http://localhost:5173
```

- Fișierul `app/.env.local` (nu se pune în git) conține `VITE_CONVEX_URL`, scris de `npx convex dev`. Opțional se poate adăuga `VITE_ARCGIS_API_KEY=<cheia ta ArcGIS>`: cu cheie, harta de bază este ArcGIS (`arcgis/light-gray`); fără cheie, aplicația folosește harta de bază OpenStreetMap.
- `npx convex run importData:clearTestData` șterge utilizatorii și recenziile fictive.
- `places:seed` adaugă 3 locuri de exemplu; nu se rulează după `importData:places` (ar dubla Biblioteca Centrală Universitară).
- Un cont devine administrator cu `npx convex run admin:makeAdmin '{"userId":"<id>"}'` (id-ul din tabelul `users`, în dashboard-ul Convex).

## Date GIS

```powershell
cd app
node scripts/osm-to-geojson.mjs --fill-addresses   # descarcă din Overpass, completează adresele lipsă (Nominatim) și rescrie public/data/study-places.geojson
node scripts/generate-test-data.mjs    # regenerează data/test-data.json (determinist, sămânța 2026)
```

După regenerarea locurilor trebuie rulat din nou `node scripts/generate-test-data.mjs` (recenziile de test referă locurile prin `osmId`), apoi `npx convex dev` trebuie repornit (fișierele sunt incluse în funcțiile de import la deploy) și datele reimportate cu `importData:places` și, dacă le folosești, `importData:testData`. Scraper-ul multi-sursă (OpenStreetMap + Overture Maps, task D9) va scrie același fișier, în același format.

Locurile provin din OpenStreetMap: © OpenStreetMap contributors, licența [ODbL 1.0](https://www.openstreetmap.org/copyright). Recenziile din `app/data/test-data.json` sunt fictive și servesc doar la testare.
