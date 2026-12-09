# Organizare proiect

# ✅ Planificarea activităților

**Lista de task-uri**

| Task | Descriere | Responsabil | Laborator |
| --- | --- | --- | --- |
| T1 | Crearea repository-ului GitHub (README), a board-ului Trello și a spațiului Docmost | Dobrin David Marius | L7 |
| T2 | Inițializarea proiectului Vite + React + TypeScript și a deployment-ului Convex | Dobrin David Marius | L7 |
| T3 | Definirea schemei Convex (`users`, `places`, `reviews`, `favorites`) cu indecși și diagrama BD | Dobrin David Marius | L7–L8 |
| T4 | Autentificare cu username + parolă (Convex Auth) și panoul de login / înregistrare | Dobrin David Marius | L8 |
| T5 | Roluri `student` / `admin` și verificarea `requireAdmin` pe server | Dobrin David Marius | L8 |
| T6 | Funcțiile `places:list`, `places:listGeoJson`, `places:get` | Dobrin David Marius | L8–L10 |
| T7 | Funcțiile `places:create`, `places:update`, `places:remove` (doar admin, ștergere în cascadă) | Dobrin David Marius | L10 |
| T8 | Funcția `reviews:add` cu validare 1–5 și recalcularea mediilor în aceeași tranzacție; `reviews:byPlace` | Dobrin David Marius | L10 |
| T9 | Funcțiile `places:filter` (tip + praguri pe criterii) și `places:nearest` (Haversine) | Dobrin David Marius | L10 |
| T10 | Funcțiile `favorites:toggle` și `favorites:mine` | Dobrin David Marius | L11 |
| T11 | Mod administrator pe hartă: click pentru coordonate, formular de adăugare / editare, ștergere | Dobrin David Marius | L11–L12 |
| T12 | Inițializarea hărții ArcGIS (`Map`, `MapView`) centrată pe București, cu basemap ArcGIS Online | Rusu Andrei Alexandru | L7–L8 |
| T13 | Afișarea locurilor într-un `GraphicsLayer`, cu `PictureMarkerSymbol` diferit pe tip de loc | Rusu Andrei Alexandru | L8 |
| T14 | Legenda tipurilor de loc peste hartă | Rusu Andrei Alexandru | L8 |
| T15 | Panoul de detalii la click pe un loc (`hitTest`), cu mediile pe fiecare criteriu și recenziile | Rusu Andrei Alexandru | L10 |
| T16 | Bara laterală cu filtre pe tip și praguri minime pe cele 5 criterii, legată de `places:filter` | Rusu Andrei Alexandru | L10 |
| T17 | „Cel mai apropiat loc": Geolocation API, marker „Poziția mea", distanța cu `geodeticDistanceOperator`, sortarea listei | Rusu Andrei Alexandru | L10–L11 |
| T18 | Formularul de recenzie (5 ratinguri + comentariu) în panoul de detalii, cu mesaje de eroare | Rusu Andrei Alexandru | L11 |
| T19 | Butonul de favorit în panoul de detalii și lista locurilor favorite | Rusu Andrei Alexandru | L11–L12 |
| T20 | Extragerea locurilor reale din OpenStreetMap (Overpass) și conversia în GeoJSON (`osm-to-geojson.mjs`) | Susai Florian | L8 |
| T21 | Importul GeoJSON în tabela `places` (`importData:places`, deduplicare după `osmId`) | Susai Florian | L8–L10 |
| T22 | Generarea și importul datelor de test: utilizatori și recenzii (`generate-test-data.mjs`, `importData:testData`) | Susai Florian | L10 |
| T23 | Query-ul de statistici `stats:dashboard` (totaluri, medii, locuri pe tip, top locuri, evoluție săptămânală) | Susai Florian | L10–L11 |
| T24 | Pagina Dashboard (`#/statistici`): indicatori și grafice Chart.js (bar, doughnut, line) | Susai Florian | L11 |
| T25 | Moderarea recenziilor de către administrator (ștergere + recalcularea mediilor) | Susai Florian | L12 |
| T26 | Testarea funcțiilor API (Postman pe `/api/query` și `/api/mutation`) și corectarea erorilor | Susai Florian | L12 |
| T27 | Integrare, testare end-to-end, deploy și pregătirea prezentării finale | Toată echipa | L12–L13 |

- Task 1–11 – Dobrin David Marius
- Task 12–19 – Rusu Andrei Alexandru
- Task 20–26 – Susai Florian
- Task 27 – toată echipa

![07-gantt](diagrame/07-gantt.png)

# ⚠️ Identificarea riscurilor

| Risc | Probabilitate | Impact | Măsuri de contracarare |
| --- | --- | --- | --- |
| Proiectul nu este gata la timp | Medie | Mare | MVP întâi (autentificare, hartă, detalii, recenzii, filtre, cel mai apropiat loc), restul pe prioritate; task-uri mici urmărite în Trello |
| Un membru al echipei devine indisponibil | Mică | Mare | Task-uri documentate în Trello și în documentație; redistribuirea lor; pair programming |
| Tehnologie nouă pentru echipă (Convex, Convex Auth) | Medie | Medie | Spike de o zi în L7; folosirea documentației și a exemplelor oficiale; un membru responsabil de backend |
| Lipsa datelor reale despre locuri și a recenziilor | Mare | Medie | Import din OpenStreetMap; generarea de recenzii de test; recenzii reale adăugate de echipă |
| Geolocalizarea refuzată sau imprecisă | Medie | Mică | Mesaj de eroare clar; lista rămâne sortată după rating; alegerea manuală a poziției pe hartă |
| Limitări sau probleme ale serviciilor externe (ArcGIS Online, Convex) | Mică | Mare | Cheie API ArcGIS separată pentru dezvoltare; date de test locale (GeoJSON / JSON) pentru reîncărcarea bazei de date |
| Complexitatea editării locurilor direct pe hartă | Medie | Medie | Etapizare: întâi adăugarea prin click + formular, apoi editarea și ștergerea |
| Conflicte în repository | Medie | Mică | Branch-uri pe funcționalitate (`frontend`, backend); pull request cu review înainte de merge în `main` |
