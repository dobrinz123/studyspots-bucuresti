# Organizare proiect

# 👥 Împărțirea responsabilităților

> Responsabil: **Susai Florian** (D1, D2) · versiune detaliată

| Membru | Arie | Task-uri |
| --- | --- | --- |
| Dobrin David Marius | Backend, bază de date, conturi | B1–B14 |
| Rusu Andrei Alexandru | Frontend (React + ArcGIS) | F1–F13 |
| Susai Florian | Documentație, date GIS, dashboard, testare | D1–D10 |

Lista de task-uri a fost scrisă inițial pentru Angular și Flask + Postgres/Supabase (sau Firebase). Proiectul folosește **React + Vite** pentru frontend și **Convex** pentru backend, bază de date și autentificare, deci task-urile de mai jos sunt descrise în varianta folosită efectiv: de exemplu „Flask + Postgres” devine proiectul Convex, „bcrypt” devine hash-ul parolei făcut de Convex Auth, „PostGIS” devine formula Haversine în funcțiile Convex. Task-urile B13, B14, F12, F13, D9 și D10 corespund funcționalităților adăugate după prezentarea inițială: check-in (manual și automat), proprietar loc, cereri de modificare și scraper; toate sunt acum făcute.

# ✅ Planificarea activităților

> Responsabil: **Susai Florian** (D1) · versiune detaliată

**Etape**

| Etapă | Obiectiv | Task-uri |
| --- | --- | --- |
| **L8** – Prezentare inițială | tema, documentația M0, Trello, GitHub, mockup | D1, D2, D4 |
| **L10** (11.12.2026) – Setup | proiectul pornește cap-coadă: BD, backend, frontend cu harta și datele GIS | B1, B2, F1, F2, D3 |
| **L11** (18.12.2026) – Implementare | conturi, roluri, API-urile principale, popup, recenzii, filtre, dashboard; scraper-ul | B3–B8, F3–F6, F8, D5, D9 (nou) |
| **L12** (08.01.2027) – Integrare + testare | cel mai apropiat loc, mod admin, favorite, statistici, import, teste; check-in și proprietar loc | B9–B14, F7, F9–F13, D6, D7, D10 |
| **L13** – Rezervă | corectarea bug-urilor găsite la testare, publicarea aplicației | toată echipa |
| **L14** (19.01.2027) – Final | demo complet, documentația finală cu ghid de utilizare | D8 + demo |

Datele sunt cele stabilite pentru prezentările de progres; pentru L8 și L13 nu este stabilită o dată în documentație.

**Starea reală la 16 decembrie 2026:** toate task-urile de implementare (B1–B14, F1–F13, D1–D10) sunt făcute pe branch-ul `final`, înaintea datelor din plan (commit-uri: `03b4596` backend, `29bd0eb` D9, `28106bd` B12, `f8bfd8f` D10, `74c5a88` frontend). Rămân L12–L14: testarea pe telefoane reale, verificarea datelor Overture, publicarea, video-ul demo și prezentările.

**Lista de task-uri** (starea la 16 decembrie 2026; la fiecare task sunt fișierele din `app/` unde este implementat)

| Task | Descriere | Responsabil | Laborator | Stare (16.12.2026) |
| --- | --- | --- | --- | --- |
| B1 | Schema BD: 7 tabele (`users`, `places`, `reviews`, `favorites`, `checkIns`, `ownerClaims`, `placeEditRequests`), chei străine `v.id(...)`, indecși + diagrama ER | Dobrin David Marius | L10 | făcut (`app/convex/schema.ts`) |
| B2 | Setup backend: proiect Convex, `.env.local` cu `VITE_CONVEX_URL`, fără secrete în git | Dobrin David Marius | L10 | făcut |
| B3 | Înregistrare + login cu username + parolă (Convex Auth, parola doar ca hash), sesiune JWT; politica de username (BUG-19) | Dobrin David Marius | L11 | făcut (`auth.ts`, `auth.test.ts`) |
| B4 | Roluri student / admin: `role`, `requireAdmin`, `requirePlaceManager`, comanda `admin:makeAdmin` | Dobrin David Marius | L11 | făcut (`users.ts`, `admin.ts`) |
| B5 | API locații: `places:list`, `listGeoJson`, `get`; `create`, `update`, `remove` (admin), `updateByOwner`; ștergere în loturi (BUG-02) și validarea câmpurilor (BUG-11) | Dobrin David Marius | L11 | făcut (`places.ts`, `placeFields.ts`) |
| B6 | API recenzii: `add` (și editare, prin înlocuire), `byPlace` fără `userId` (BUG-13), `mine`, `remove` (autor / admin), `reply`, `forModeration`; mediile recalculate peste toate recenziile (BUG-03) | Dobrin David Marius | L11 | făcut (`reviews.ts`) |
| B7 | API favorite: `toggle`, `mine`, `ids` | Dobrin David Marius | L11 | făcut (`favorites.ts`) |
| B8 | API filtrare: `places:filter` după tip și nota minimă, cu `includeUnrated` (BUG-08) | Dobrin David Marius | L11 | făcut |
| B9 | API cel mai apropiat loc: `places:nearest` (Haversine, `type`, `minRatings`, `limit` validat, locuri închise excluse; BUG-04, BUG-12) | Dobrin David Marius | L12 | făcut |
| B10 | API statistici: `stats:dashboard`; extins cu `stats:place` (D10) | Dobrin David Marius | L12 | făcut (`stats.ts`) |
| B11 | Import date inițiale: `importData:places` (dedup după `osmId` / `sourceId`), `testData`, `clearTestData` | Dobrin David Marius | L12 | făcut (scris de Florian, împreună cu D3 și D9) |
| B12 | Testarea API-ului: colecția Postman (129 de cereri, 211 aserțiuni, 0 picate, Postman CLI 1.87.0) + `run.sh` + 57 de teste automate vitest / convex-test în 9 fișiere | Dobrin David Marius | L12 | făcut (`app/postman/`, `app/convex/*.test.ts`) |
| B13 | API check-in: `checkIn`, `checkOut`, `mine`, `clearHistory`, `placeNow`, `stats`; ≤ 150 m, un check-in activ, expirare la 2 h (`expire` + cron la 10 minute), contorul `checkInsNow`, `verifiedVisit` | Dobrin David Marius | L12 | făcut (`checkins.ts`, `crons.ts`) |
| B14 | API proprietar loc: `ownerClaims`, `requestClaim`, `decideClaim`, `revoke`, `myClaims`, `myPlaces`, `ownedPlaces`; `updateByOwner`, `reviews:reply`; cereri de modificare (`editRequests.ts`) | Dobrin David Marius | L12 | făcut (`owners.ts`, `editRequests.ts`) |
| F1 | Setup frontend + ArcGIS (Vite + React), rute pe hash: Hartă, Statistici, Favorite, Contul meu, Locurile mele, Admin | Rusu Andrei Alexandru | L10 | făcut (`App.tsx`) |
| F2 | Harta Bucureștiului + locațiile din API (`GraphicsLayer`) | Rusu Andrei Alexandru | L10 | făcut (`MapView.tsx`) |
| F3 | Simboluri pe tip și stare (închis definitiv, temporar, favorit, studenți acum) + legendă | Rusu Andrei Alexandru | L11 | făcut (`Legend.tsx`, `placeMeta.ts`) |
| F4 | Panou loc: detalii, medii pe criterii, anunț, recenzii, butoane | Rusu Andrei Alexandru | L11 | făcut (`PlaceDetails.tsx`) |
| F5 | Recenzii: formular cu 5 criterii (stele), editare, ștergere, răspunsul proprietarului, „Vizită confirmată” | Rusu Andrei Alexandru | L11 | făcut (`place/Reviews.tsx`, `StarInput.tsx`) |
| F6 | Panou de filtrare (tip, rating minim, „Include locurile fără recenzii”) | Rusu Andrei Alexandru | L11 | făcut (`Sidebar.tsx`) |
| F7 | Locația mea + cel mai apropiat loc + **traseu pe străzi** (pe jos / cu mașina, serviciul de rutare ArcGIS) | Rusu Andrei Alexandru | L12 | făcut (`routing.ts`, `RouteCard.tsx`); în producție cere cheia ArcGIS |
| F8 | Login / înregistrare, sesiune, meniul contului, opțiunile de admin ascunse pentru studenți | Rusu Andrei Alexandru | L11 | făcut (`AuthPanel.tsx`) |
| F9 | Mod admin: adăugare loc prin click pe hartă, editare, mutare, ștergere; moderarea recenziilor; pagina Admin | Rusu Andrei Alexandru | L12 | făcut (`src/admin/`, `pages/MapTools.tsx`) |
| F10 | Pagina Favorite și butonul de favorit | Rusu Andrei Alexandru | L12 | făcut (`pages/FavoritesPage.tsx`, `place/FavoriteButton.tsx`) |
| F11 | Mesaje de eroare / încărcare, aspect pe mobil; BUG-14 (încărcare leneșă a hărții) și BUG-15 (bara de sus pe telefon) | Rusu Andrei Alexandru | L12 | făcut; de verificat pe telefoane reale (runda de testare R2) |
| F12 | Check-in în interfață: manual (butoane, aglomerare, „N studenți aici acum”, insigna pe marker) și **automat** (comutator în meniul contului) | Rusu Andrei Alexandru | L12 | făcut (`place/CheckInSection.tsx`, `checkin/`) |
| F13 | Proprietar loc: „Revendică locul”, „Locurile mele”, „Propune o modificare” cu pin pe hartă, „Contul meu”, filele Revendicări și Cereri de modificare pentru admin | Rusu Andrei Alexandru | L12–L13 | făcut (`place/ClaimSection.tsx`, `pages/`, `admin/`) |
| D1 | Documentația M0: temă, obiective, studiu de piață, use case, diagrame de activități, arhitectură (PlantUML), Gantt, riscuri | Susai Florian | L8 | făcut |
| D2 | Board Trello + README în repository | Susai Florian | L8 | README făcut; cardurile B13, B14, F12, F13, D9, D10 se adaugă pe board (manual) |
| D3 | Date GIS: OpenStreetMap → GeoJSON (156 de locuri: 143 din selecția automată și 13 din lista echipei) | Susai Florian | L10 | făcut |
| D4 | Mockup UI (împreună cu Andrei): Hartă, Statistici, Admin (diagramele 03, 10, 11) | Susai Florian | L8 | făcut; actualizat la versiunea finală |
| D5 | Dashboard cu grafice Chart.js din API-ul B10 – element distinctiv | Susai Florian | L11 | făcut; testat în R1 |
| D6 | Date de test: 46 de utilizatori, 670 de recenzii și 1927 de check-in-uri fictive, deterministe | Susai Florian | L12 | făcut; validate la import |
| D7 | Testare end-to-end + lista de bug-uri | Susai Florian | L12–L13 | R1 făcută (16.12.2026: 78 de cazuri, 43 OK, 7 FAIL, 8 BLOCAT, 20 PLANIFICAT); bug-urile BUG-02…BUG-19 rezolvate în cod; R2 (parțial, în emulare) și R3 în pagina Testare; R2 pe telefoane reale rămâne pe echipă |
| D8 | Prezentări L10–L14 + documentația finală cu ghid de utilizare | Susai Florian | L10–L14 | documentația finală scrisă (toate secțiunile în versiune detaliată); prezentările L11, L12, L14 se țin la datele laboratoarelor |
| D9 | Scraper multi-sursă (OSM + Overture Maps): deduplicare, curatoriere, același format GeoJSON, importul extins | Susai Florian | L11 | făcut (`scripts/scrape-places.mjs`, 197 de locuri, 41 noi din Overture); verificarea pe teren a celor 41 rămâne pe echipă |
| D10 | Dashboard: ocuparea pe ore și zile, cele mai pline locuri acum, statisticile locului pentru proprietar (`stats:place`), 1927 de check-in-uri fictive | Susai Florian | L12 | făcut (`dashboard/`, `stats.ts`) |

- B1–B14 – Dobrin David Marius
- F1–F13 – Rusu Andrei Alexandru
- D1–D10 – Susai Florian
- corectarea bug-urilor (L13), demo-ul final (L14) – toată echipa

```plantuml
@startuml

skinparam backgroundColor white
skinparam shadowing false
skinparam defaultFontName Arial
skinparam defaultFontSize 12
skinparam LegendBackgroundColor white
skinparam LegendBorderColor white

' Culori: albastru = Dobrin, verde = Andrei, portocaliu = Florian, gri = toata echipa.
' Starea la 16.12.2026: toate taskurile de implementare sunt facute (coloana "Realizat pana la 16.12.2026"); raman testarea pe telefoane,
' verificarea datelor, publicarea, video-ul si prezentarile (L11 - L14). L13 este saptamana de rezerva.
' Datele laboratoarelor L10, L11, L12 si L14 sunt cele din prezentari; pentru L8 si L13 nu exista o data stabilita in documentatie.
!define D() <#9CC9F5><U+00A0><U+00A0><U+00A0>
!define A() <#A8E6A1><U+00A0><U+00A0><U+00A0>
!define F() <#F8C67E><U+00A0><U+00A0><U+00A0>
!define T() <#C8C8C8><U+00A0><U+00A0><U+00A0>
!define O() <#FFFFFF><U+00A0><U+00A0><U+00A0>

legend
| Task | Responsabil | L8 | L10 (11.12.2026) | Realizat pana la 16.12.2026 | L11 (18.12.2026) | L12 (08.01.2027) | L13 | L14 (19.01.2027) |
| B1 Schema BD + diagrama ER | Dobrin David Marius | O() | D() | O() | O() | O() | O() | O() |
| B2 Setup backend Convex, .env | Dobrin David Marius | O() | D() | O() | O() | O() | O() | O() |
| B3 Inregistrare + login, sesiune JWT | Dobrin David Marius | O() | O() | D() | O() | O() | O() | O() |
| B4 Roluri student / admin | Dobrin David Marius | O() | O() | D() | O() | O() | O() | O() |
| B5 API locatii (GeoJSON, CRUD admin) | Dobrin David Marius | O() | O() | D() | O() | O() | O() | O() |
| B6 API recenzii (editare, stergere, moderare, raspuns) | Dobrin David Marius | O() | O() | D() | O() | O() | O() | O() |
| B7 API favorite | Dobrin David Marius | O() | O() | D() | O() | O() | O() | O() |
| B8 API filtrare | Dobrin David Marius | O() | O() | D() | O() | O() | O() | O() |
| B9 API cel mai apropiat loc | Dobrin David Marius | O() | O() | D() | O() | O() | O() | O() |
| B10 API statistici dashboard | Dobrin David Marius | O() | O() | D() | O() | O() | O() | O() |
| B11 Import date initiale din GeoJSON | Dobrin David Marius | O() | O() | D() | O() | O() | O() | O() |
| B12 Testare endpoint-uri (Postman, 129 de cereri) | Dobrin David Marius | O() | O() | D() | O() | O() | O() | O() |
| B13 API check-in | Dobrin David Marius | O() | O() | D() | O() | O() | O() | O() |
| B14 API proprietar loc + cereri de modificare | Dobrin David Marius | O() | O() | D() | O() | O() | O() | O() |
| F1 Setup frontend + ArcGIS, rute | Rusu Andrei Alexandru | O() | A() | O() | O() | O() | O() | O() |
| F2 Harta + locatiile din API | Rusu Andrei Alexandru | O() | A() | O() | O() | O() | O() | O() |
| F3 Simboluri pe tip + legenda | Rusu Andrei Alexandru | O() | O() | A() | O() | O() | O() | O() |
| F4 Panou detalii loc | Rusu Andrei Alexandru | O() | O() | A() | O() | O() | O() | O() |
| F5 Recenzii (formular, editare, stergere) | Rusu Andrei Alexandru | O() | O() | A() | O() | O() | O() | O() |
| F6 Panou filtrare | Rusu Andrei Alexandru | O() | O() | A() | O() | O() | O() | O() |
| F7 Locatia mea, cel mai apropiat, traseu pe strazi | Rusu Andrei Alexandru | O() | O() | A() | O() | O() | O() | O() |
| F8 Login / register, cont | Rusu Andrei Alexandru | O() | O() | A() | O() | O() | O() | O() |
| F9 Mod admin pe harta | Rusu Andrei Alexandru | O() | O() | A() | O() | O() | O() | O() |
| F10 Favorite | Rusu Andrei Alexandru | O() | O() | A() | O() | O() | O() | O() |
| F11 Mesaje eroare / incarcare, mobil | Rusu Andrei Alexandru | O() | O() | A() | O() | O() | O() | O() |
| F12 Check-in manual + automat | Rusu Andrei Alexandru | O() | O() | A() | O() | O() | O() | O() |
| F13 Proprietar, revendicari, cereri de modificare | Rusu Andrei Alexandru | O() | O() | A() | O() | O() | O() | O() |
| D1 Documentatia M0 | Susai Florian | F() | O() | O() | O() | O() | O() | O() |
| D2 Board Trello + README | Susai Florian | F() | O() | O() | O() | O() | O() | O() |
| D3 Date GIS din OSM -> GeoJSON | Susai Florian | O() | F() | O() | O() | O() | O() | O() |
| D4 Mockup UI (cu Andrei) | Susai Florian | F() | O() | O() | O() | O() | O() | O() |
| D5 Dashboard Chart.js | Susai Florian | O() | O() | F() | O() | O() | O() | O() |
| D6 Date de test | Susai Florian | O() | O() | F() | O() | O() | O() | O() |
| D7 Testare end-to-end + bug-uri (R1 facuta; R2, R3 in curs) | Susai Florian | O() | O() | F() | O() | O() | O() | O() |
| D9 Scraper multi-sursa (OSM + Overture) | Susai Florian | O() | O() | F() | O() | O() | O() | O() |
| D10 Dashboard: check-in + statistici loc | Susai Florian | O() | O() | F() | O() | O() | O() | O() |
| D7 Testare pe telefoane reale (R2), retestare (R4) | Susai Florian | O() | O() | O() | F() | F() | F() | O() |
| D8 Prezentari + documentatia finala | Susai Florian | O() | F() | O() | F() | F() | F() | F() |
| Verificarea pe teren a locurilor din Overture | Susai Florian | O() | O() | O() | F() | F() | O() | O() |
| Publicare: Convex cloud + hosting, cheia ArcGIS pentru traseu | Dobrin David Marius | O() | O() | O() | O() | D() | D() | O() |
| Video demo + prezentarea finala | Toata echipa | O() | O() | O() | O() | O() | T() | T() |
endlegend

@enduml
```

Culori: albastru = Dobrin, verde = Andrei, portocaliu = Florian, gri = toată echipa. Coloana „Realizat până la 16.12.2026” arată ce este gata; rândurile de jos sunt ce a rămas.

**Ce nu se poate face din cod și rămâne pe echipă:**

| Ce rămâne | Cine | Până când |
| --- | --- | --- |
| Cardurile Trello pentru B13, B14, F12, F13, D9, D10 și bug-urile | Florian | L11 |
| Publicarea: deployment Convex cloud + hosting pentru frontend, variabilele de mediu, `admin:makeAdmin` pe producție, linkul în „Documentație proiect” | Dobrin, Andrei | L13 |
| Cheia ArcGIS pentru traseu (și pentru harta `arcgis/light-gray`) în producție | Andrei | L13 |
| Testarea pe telefoane reale (Chrome pe Android, Safari pe iOS; runda de testare R2) | toată echipa | L12 |
| Verificarea pe teren a celor 41 de locuri din Overture și a listei `overture-review.json` (669 de candidați) | Florian | L12–L13 |
| Video / înregistrare demo (plan de rezervă) și prezentările | Florian, toată echipa | L13–L14 |
| Încărcarea paginilor din `docs/docmost/` în Docmost | Florian | înainte de L14 |

# 📝 Documentația: cine scrie și cum

> Responsabil: **Susai Florian** · versiune detaliată

**Cine scrie ce** (documentația o scriem toți, conform regulamentului):

- **Susai Florian:** tema și obiectivele, studiul de piață, cazurile de utilizare, diagramele de activitate, organizarea, riscurile; în plus datele GIS, dashboard-ul, testarea și ghidul de utilizare.
- **Dobrin David Marius:** structura bazei de date și interfețele API.
- **Rusu Andrei Alexandru:** interfața cu utilizatorul (layout, mockup) și tehnologiile frontend.

**Regula: întâi pe scurt, apoi detaliat de cel care a implementat.**

1. La planificare (sau când apare o funcționalitate nouă) se scrie o **versiune inițială**, scurtă: ce se va face, de ce, ce date și ce funcții sunt implicate. Secțiunea are marcajul „versiune inițială”; textul despre funcționalitățile care nu există încă are marcajul *(planificat)*.
2. După ce termină task-ul, **cel care l-a implementat** rescrie secțiunea detaliat, în aceeași pagină și în același format (titluri, tabele, diagrame PlantUML), și schimbă marcajul în „versiune detaliată”. De exemplu, la baza de date: secțiunea „Structurarea datelor” a descris la început pe scurt tabelele `checkIns` și `ownerClaims`; după B13 și B14 a fost completată cu ce s-a implementat efectiv (inclusiv `placeEditRequests`).
3. Versiunea detaliată conține:
   - ce s-a făcut efectiv și diferențele față de plan, cu motivul lor;
   - fișierele, tabelele și funcțiile implicate (ex. `app/convex/reviews.ts`, `reviews:add`);
   - deciziile importante și alternativele respinse (ex. Haversine în loc de PostGIS);
   - regulile de validare și mesajele de eroare;
   - cum se testează (cazurile din pagina Testare) și limitările cunoscute (bug-urile deschise);
   - diagramele actualizate, dacă s-a schimbat ceva.
4. Modificarea intră prin pull request, iar un alt membru citește secțiunea înainte de merge. Fiecare modifică doar secțiunile lui, ca să nu apară conflicte în aceleași fișiere.
5. Se editează pagina din `docs/Documentație proiect/` și sursa diagramei din `docs/diagrams/`; apoi se actualizează pagina corespunzătoare din `docs/docmost/` (aceeași pagină, cu diagramele ca blocuri PlantUML) și se randează din nou imaginile PNG.

**Starea documentației** (16 decembrie 2026: toate secțiunile sunt în versiune detaliată, codul fiind gata)

| Pagină → secțiune | Responsabil | Task-uri | Stare |
| --- | --- | --- | --- |
| Introducere → Tema generală și obiectivele | Susai Florian | D1 | detaliată |
| Introducere → Studiu de piață | Susai Florian | D1 | detaliată |
| Documentație funcțională și tehnică → Arhitectura | Dobrin David Marius, Rusu Andrei Alexandru | B2, F1 | detaliată |
| Documentație funcțională și tehnică → Structurarea datelor | Dobrin David Marius | B1, B11, B13, B14 | detaliată |
| Documentație funcțională și tehnică → Datele GIS (inclusiv scraper-ul D9 și datele de test) | Susai Florian | D3, D6, D9 | detaliată |
| Documentație funcțională și tehnică → Interfețele aplicației (API) | Dobrin David Marius | B3–B10, B12–B14 | detaliată |
| Documentație funcțională și tehnică → Interfața cu utilizatorul, mockup | Rusu Andrei Alexandru (mockup: împreună cu Florian) | F1–F13, D4 | detaliată |
| Documentație funcțională și tehnică → Pagina Statistici | Susai Florian | D5, D10 | detaliată |
| Documentație funcțională și tehnică → Cazuri de utilizare și funcționalități | Susai Florian | D1 | detaliată |
| Documentație funcțională și tehnică → Modelarea procesului | Susai Florian | D1 | detaliată (6 fluxuri: diagramele 05, 06, 08, 13, 12, 09) |
| Documentație funcțională și tehnică → Tehnologii | Rusu Andrei Alexandru (frontend), Dobrin David Marius (backend) | F1, B2 | detaliată |
| Organizare proiect | Susai Florian | D1, D2 | detaliată |
| Testare | Susai Florian (testele API: Dobrin, B12) | D7, B12 | detaliată (R1, testele automate, Postman); R2 și R3 completate cu rezultatele QA |
| Ghid de utilizare | Susai Florian | D8 | detaliată |

*Notă:* secțiunile „inițiale” ale lui Dobrin și Andrei au fost rescrise detaliat pe baza codului lor din branch-ul `final`; ei le citesc înainte de predare, conform regulii de mai sus.

# ⚠️ Identificarea riscurilor

> Responsabil: **Susai Florian** (D1) · versiune detaliată

Scor = probabilitate (1–5) × impact (1–5). Riscurile cu scor ≥ 12 sunt urmărite săptămânal, la fiecare laborator.

| ID | Risc | Probabilitate | Impact | Scor | Măsuri de contracarare | Responsabil |
| --- | --- | :---: | :---: | :---: | --- | --- |
| R1 | Proiectul nu este gata la timp (publicare, testare pe telefoane, prezentări în vacanța de iarnă) | 2 | 5 | 10 | **Implementarea este terminată (16.12.2026).** Rămân publicarea, testarea pe telefoane reale, verificarea datelor Overture și prezentările; L13 rezervată. Măsuri inițiale: MVP întâi (autentificare, hartă, detalii, recenzii, filtre, cel mai apropiat loc, mod admin, dashboard); check-in, proprietar loc și scraper au prioritate medie și se fac după MVP; task-uri mici în Trello, verificate la fiecare laborator; L13 rezervată | Susai Florian |
| R18 | Cerința din barem de **minim 2 funcționalități GIS avansate** (una la nivel de interfață și una la nivel de logică; 2 puncte) nu este acoperită sau nu este recunoscută | 1 | 5 | 5 | **Acoperit în cod:** cel mai apropiat loc cu filtre (distanță geodezică în interfață, Haversine pe server), traseul pe străzi (F7), editarea locurilor pe hartă (adăugare, mutare cu pin, ștergere; F9), propunerile de mutare a pinului cu pin fantomă și distanță, check-in verificat prin distanță, check-in automat. Rămâne de confirmat cu cadrul didactic ce funcții contează ca avansate; pe producție traseul cere cheia ArcGIS | Rusu Andrei Alexandru, Susai Florian |
| R2 | Frontend-ul și dashboard-ul așteaptă după API (B5–B14) | 1 | 3 | 3 | **Risc încheiat:** API-ul este complet și testat. Formatul fiecărei funcții stabilit dinainte (secțiunea „Structurarea interfețelor aplicațiilor”); frontend-ul și dashboard-ul se dezvoltă pe date de test până e gata API-ul | Dobrin David Marius |
| R3 | Prea puține recenzii și check-in-uri, deci filtrele și dashboard-ul nu arată nimic relevant | 3 | 3 | 9 | Date de test (D6, D10: 670 de recenzii, 1927 de check-in-uri fictive, comutatorul „Date demonstrative”); echipa și colegii lasă recenzii și fac check-in în locurile pe care le folosesc | Susai Florian |
| R4 | Tehnologie nouă pentru echipă (Convex, Convex Auth, ArcGIS SDK) | 2 | 4 | 8 | Risc redus (aplicația funcționează cu aceste tehnologii; rămâne configurarea Convex Auth și a cheii ArcGIS pe domeniul final). Prototip mic în L10 (hartă + o funcție Convex), documentația și exemplele oficiale, lucru în pereche la integrare | Dobrin David Marius, Rusu Andrei Alexandru |
| R14 | Termenii surselor de date pentru scraper: Google Maps interzice scraping-ul, stocarea conținutului Places și afișarea pe o hartă non-Google | 2 | 4 | 8 | Doar surse cu licență deschisă (OpenStreetMap – ODbL; Overture Maps, tema `places` – CDLA-Permissive-2.0, termenii se verifică la fiecare release); Google nu se folosește; atribuirea surselor în `metadata` din GeoJSON și în README | Susai Florian |
| R5 | Convex nu este în lista de tehnologii din laborator (Firebase / Flask + Supabase), iar alegerea poate fi contestată la punctajul „Backend + BD” | 2 | 5 | 10 | Alegerea se confirmă cu cadrul didactic; accesul la date este grupat în funcțiile din `app/convex/`, deci se poate înlocui dacă e nevoie | Dobrin David Marius |
| R6 | Editarea locurilor direct pe hartă este complexă | 3 | 3 | 9 | Etapizare: întâi adăugarea prin click + formular, apoi editarea, mutarea și ștergerea | Rusu Andrei Alexandru |
| R8 | Date OpenStreetMap / Overture incomplete sau greșite (adrese lipsă, puncte greșite, locuri închise) | 4 | 2 | 8 | Reguli de curățare în D3; scraper-ul (D9) completează din Overture și aplică curatoriera manuală; locurile închise sunt marcate; studenții propun corecturi, iar administratorul și proprietarii corectează locurile din aplicație; cele 41 de locuri Overture se verifică pe teren (echipa) | Susai Florian |
| R9 | Un membru al echipei devine indisponibil (examene, boală) | 2 | 4 | 8 | Task-uri documentate în Trello și în documentație; redistribuirea lor; cod revizuit de încă un membru | toți |
| R16 | Datele de localizare ale utilizatorilor (confidențialitate) | 2 | 4 | 8 | La check-in nu se salvează coordonatele utilizatorului, doar locul, ora și distanța; la check-in-ul automat poziția este urmărită doar în browser; public se afișează doar numărul de studenți; utilizatorul își poate șterge istoricul (`checkins:clearHistory`, din „Contul meu”) | Dobrin David Marius |
| R7 | Autentificarea nu funcționează după publicare (configurarea Convex Auth pe domeniul final) | 2 | 3 | 6 | Testare timpurie pe adresa publicată (L13); variabilele de mediu documentate în README | Dobrin David Marius |
| R10 | Geolocalizarea este refuzată sau imprecisă | 3 | 2 | 6 | Mesaj de eroare clar; poziția se poate alege pe hartă; check-in-ul acceptă o toleranță de 150 m | Rusu Andrei Alexandru |
| R11 | Limitele serviciilor gratuite (Convex, ArcGIS Online, servere Overpass aglomerate) | 2 | 3 | 6 | Datele GeoJSON salvate în repository, nu cerute la fiecare rulare; mai multe servere Overpass cu reîncercare; monitorizarea consumului Convex | Dobrin David Marius |
| R12 | Conflicte în repository (cod sau documentație modificate în paralel) | 2 | 3 | 6 | Branch-uri pe funcționalitate și pull request cu review; fiecare editează doar secțiunile lui din documentație | toți |
| R15 | Check-in-uri false (poziție GPS simulată) sau repetate | 3 | 2 | 6 | Verificarea distanței pe server (≤ 150 m); un singur check-in activ per utilizator; expirare după 2 h; check-in-ul nu modifică notele, doar numărul de prezenți și eticheta „Vizită confirmată” | Dobrin David Marius |
| R17 | Cereri de proprietar false sau proprietari care își manipulează locul | 2 | 3 | 6 | Aprobare manuală de administrator, cu dovadă; proprietarul nu poate șterge sau modifica recenzii; administratorul poate revoca dreptul | Dobrin David Marius, Rusu Andrei Alexandru |
| R13 | Recenzii false sau spam | 2 | 2 | 4 | O recenzie per utilizator per loc, doar pentru conturi; eticheta „Vizită confirmată”; moderare de către administrator | Dobrin David Marius |

**Matricea de evaluare a riscurilor** (în fiecare celulă, riscurile cu acea probabilitate și acel impact)

| Probabilitate \ Impact | 1 – minim | 2 – mic | 3 – mediu | 4 – mare | 5 – critic |
| --- | :---: | :---: | :---: | :---: | :---: |
| **5 – aproape sigur** |  |  |  |  |  |
| **4 – probabil** |  | R8 |  |  |  |
| **3 – posibil** |  | R10, R15 | R3, R6 |  |  |
| **2 – puțin probabil** |  | R13 | R7, R11, R12, R17 | R4, R9, R14, R16 | R1, R5 |
| **1 – rar** |  |  | R2 |  | R18 |

Zona critică (scor ≥ 12): niciun risc nu mai depășește pragul după încheierea implementării; cele mai mari scoruri sunt R1 (publicare și prezentări în vacanță) și R5 (alegerea Convex, de confirmat cu cadrul didactic), ambele 10. Se urmăresc în continuare la fiecare laborator, împreună cu cele ≥ 8.