# Organizare proiect

# 👥 Împărțirea responsabilităților

> Responsabil: **Susai Florian** (D1, D2) · versiune detaliată

| Membru | Arie | Task-uri |
| --- | --- | --- |
| Dobrin David Marius | Backend, bază de date, conturi | B1–B14 |
| Rusu Andrei Alexandru | Frontend (React + ArcGIS) | F1–F13 |
| Susai Florian | Documentație, date GIS, dashboard, testare | D1–D10 |

Lista de task-uri a fost scrisă inițial pentru Angular și Flask + Postgres/Supabase (sau Firebase). Proiectul folosește **React + Vite** pentru frontend și **Convex** pentru backend, bază de date și autentificare, deci task-urile de mai jos sunt descrise în varianta folosită efectiv: de exemplu „Flask + Postgres” devine proiectul Convex, „bcrypt” devine hash-ul parolei făcut de Convex Auth, „PostGIS” devine formula Haversine în funcțiile Convex. Task-urile marcate **(nou)** corespund funcționalităților adăugate după prezentarea inițială: check-in, proprietar loc și scraper.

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

**Lista de task-uri** (starea la 16 decembrie 2026)

| Task | Descriere | Responsabil | Laborator | Stare |
| --- | --- | --- | --- | --- |
| B1 | Schema BD: `users`, `places`, `reviews`, `favorites` (chei străine `v.id(...)`, indecși) + diagrama ER | Dobrin David Marius | L10 | făcut |
| B2 | Setup backend: proiect Convex, `.env.local` cu `VITE_CONVEX_URL`, fără secrete în git | Dobrin David Marius | L10 | făcut |
| B3 | Înregistrare + login cu username + parolă (Convex Auth, parola păstrată doar ca hash), sesiune cu token JWT | Dobrin David Marius | L11 | făcut |
| B4 | Roluri student / admin: câmpul `role`, `requireAdmin` în toate funcțiile de admin, comanda `admin:makeAdmin` | Dobrin David Marius | L11 | făcut |
| B5 | API locații: `places:list`, `places:listGeoJson` (listă GeoJSON), `places:get`; `places:create`, `places:update`, `places:remove` doar pentru admin | Dobrin David Marius | L11 | făcut |
| B6 | API recenzii: 5 criterii (aglomerare, prize, liniște, Wi-Fi, siguranță), validare 1–5, media pe criterii recalculată în aceeași tranzacție, `reviews:byPlace`; editarea / ștergerea recenziei proprii și moderarea de către admin | Dobrin David Marius | L11 | parțial: lipsesc editarea, ștergerea și moderarea |
| B7 | API favorite: `favorites:toggle` (adaugă / șterge), `favorites:mine` (listă) | Dobrin David Marius | L11 | făcut |
| B8 | API filtrare: `places:filter` după tipul locului și nota minimă pe fiecare criteriu | Dobrin David Marius | L11 | făcut |
| B9 | API cel mai apropiat loc: `places:nearest(lat, lng)`, distanța Haversine, lista sortată | Dobrin David Marius | L12 | făcut (fără filtrele de note, vezi BUG-04) |
| B10 | API statistici pentru dashboard: `stats:dashboard` (medii pe criterii pe loc, locuri pe tip, studenți distincți, recenzii pe săptămână) | Dobrin David Marius | L12 | făcut; extins și apoi simplificat de Florian la formatul cerut de D5 |
| B11 | Încărcarea datelor inițiale din GeoJSON în BD: `importData:places`, fără duplicate (după `osmId`) | Dobrin David Marius | L12 | făcut (scris de Florian, împreună cu D3) |
| B12 | Testarea endpoint-urilor cu Postman (`/api/query`, `/api/mutation`), inclusiv cazurile de eroare | Dobrin David Marius | L12 | de făcut |
| B13 | **(nou)** API check-in: `checkins:checkIn`, `checkOut`, `mine`, `clearHistory`, `stats`; distanța față de loc ≤ 150 m, un check-in activ per utilizator, expirare după 2 ore (funcție programată), contorul `places.checkInsNow`, `verifiedVisit` pe recenzii | Dobrin David Marius | L12 | planificat |
| B14 | **(nou)** API proprietar loc: tabelul `ownerClaims`, `owners:requestClaim`, `decideClaim`, `revoke`, `myPlaces`; `requirePlaceManager`, `places:updateByOwner`, `reviews:reply` | Dobrin David Marius | L12 | planificat |
| F1 | Setup frontend + ArcGIS (Vite + React), rutele: Hartă, Login, Favorite, Dashboard, Admin | Rusu Andrei Alexandru | L10 | parțial: Hartă și Statistici există; Favorite și Admin vin cu F9, F10 |
| F2 | Harta Bucureștiului + locațiile din API (`GraphicsLayer`) | Rusu Andrei Alexandru | L10 | făcut |
| F3 | Simboluri pe tip de loc (bibliotecă / cafenea / coworking) + legendă | Rusu Andrei Alexandru | L11 | făcut |
| F4 | Popup / panou loc: detalii, medii pe criterii, butoanele Recenzie și Favorit | Rusu Andrei Alexandru | L11 | parțial: detaliile și mediile; lipsesc recenziile și butoanele |
| F5 | Formular de recenzie cu 5 criterii (stele 1–5) | Rusu Andrei Alexandru | L11 | de făcut |
| F6 | Panou de filtrare (tip, rating minim) + actualizarea hărții | Rusu Andrei Alexandru | L11 | făcut |
| F7 | Locația mea + cel mai apropiat loc + rută pe jos până acolo | Rusu Andrei Alexandru | L12 | parțial: locația (sau punct ales pe hartă) și cel mai apropiat loc; lipsește ruta |
| F8 | Login / înregistrare, păstrarea sesiunii, opțiunile de admin ascunse pentru studenți | Rusu Andrei Alexandru | L11 | făcut (panoul de autentificare); ascunderea opțiunilor de admin odată cu F9 |
| F9 | Mod admin: adăugare loc cu click pe hartă, editare, mutare, ștergere; moderarea recenziilor | Rusu Andrei Alexandru | L12 | de făcut |
| F10 | Pagina Favorite | Rusu Andrei Alexandru | L12 | de făcut |
| F11 | Mesaje de eroare / încărcare + aspect pe mobil | Rusu Andrei Alexandru | L12 | în lucru |
| F12 | **(nou)** Check-in în interfață: butoanele Check-in / Check-out, aglomerarea „acum”, „N studenți aici acum” în detalii și pe marker, eticheta „Vizită confirmată” | Rusu Andrei Alexandru | L12 | planificat |
| F13 | **(nou)** Proprietar loc în interfață: „Revendică locul”, vederea „Locurile mele” (editare, anunț, răspuns la recenzii, statistici), lista de revendicări pentru admin | Rusu Andrei Alexandru | L12–L13 | planificat |
| D1 | Documentația M0: temă, obiective, studiu de piață, use case, diagrama de activități, arhitectură (PlantUML), Gantt, riscuri | Susai Florian | L8 | făcut |
| D2 | Board Trello + README în repository | Susai Florian | L8 | făcut; README cu linkuri Trello și GitHub; cardurile B13, B14, F12, F13, D9, D10 se adaugă pe board |
| D3 | Date GIS: biblioteci, cafenele și coworking din București din OpenStreetMap → GeoJSON (156 de locuri: 143 din selecția automată OSM și 13 din lista echipei, cu coordonate OSM) | Susai Florian | L10 | făcut |
| D4 | Mockup UI (împreună cu Andrei): Hartă, Statistici, Admin (diagramele 03, 10, 11) | Susai Florian | L8 | făcut |
| D5 | Dashboard cu grafice Chart.js din API-ul B10 – element distinctiv | Susai Florian | L11 | făcut; testat în runda R1 |
| D6 | Date de test: 46 de utilizatori și 670 de recenzii fictive, generate determinist | Susai Florian | L12 | făcut; validate la import |
| D7 | Testare end-to-end + lista de bug-uri | Susai Florian | L12–L13 | runda R1 făcută (16.12.2026: 78 de cazuri, 43 OK, 7 FAIL, 8 BLOCAT, 20 PLANIFICAT); urmează R2 după F5, F9, F10 |
| D8 | Prezentări L10–L14 + documentația finală cu ghid de utilizare | Susai Florian | L10–L14 | în lucru: ghidul are capturi reale pentru funcțiile existente; prezentările se fac pentru fiecare laborator |
| D9 | **(nou)** Scraper pentru locații din surse deschise (OpenStreetMap + Overture Maps): deduplicare, același format GeoJSON, extinderea importului | Susai Florian | L11 | planificat |
| D10 | **(nou)** Dashboard: ocuparea pe ore din check-in-uri, statisticile locului pentru proprietar, check-in-uri fictive în datele de test | Susai Florian | L12 | planificat |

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
' L13 este saptamana de rezerva (corectarea bug-urilor si publicarea aplicatiei).
' Datele laboratoarelor L10, L11, L12 si L14 sunt cele din prezentari; pentru L8 si L13 nu exista o data stabilita in documentatie.
!define D() <#9CC9F5><U+00A0><U+00A0><U+00A0>
!define A() <#A8E6A1><U+00A0><U+00A0><U+00A0>
!define F() <#F8C67E><U+00A0><U+00A0><U+00A0>
!define T() <#C8C8C8><U+00A0><U+00A0><U+00A0>
!define O() <#FFFFFF><U+00A0><U+00A0><U+00A0>

legend
| Task | Responsabil | L8 | L10 (11.12.2026) | L11 (18.12.2026) | L12 (08.01.2027) | L13 | L14 (19.01.2027) |
| B1 Schema BD + diagrama ER | Dobrin David Marius | O() | D() | O() | O() | O() | O() |
| B2 Setup backend Convex, .env | Dobrin David Marius | O() | D() | O() | O() | O() | O() |
| B3 Inregistrare + login, sesiune JWT | Dobrin David Marius | O() | O() | D() | O() | O() | O() |
| B4 Roluri student / admin | Dobrin David Marius | O() | O() | D() | O() | O() | O() |
| B5 API locatii (GeoJSON, CRUD admin) | Dobrin David Marius | O() | O() | D() | O() | O() | O() |
| B6 API recenzii (5 criterii, medii) | Dobrin David Marius | O() | O() | D() | O() | O() | O() |
| B7 API favorite | Dobrin David Marius | O() | O() | D() | O() | O() | O() |
| B8 API filtrare | Dobrin David Marius | O() | O() | D() | O() | O() | O() |
| B9 API cel mai apropiat loc | Dobrin David Marius | O() | O() | O() | D() | O() | O() |
| B10 API statistici dashboard | Dobrin David Marius | O() | O() | O() | D() | O() | O() |
| B11 Import date initiale din GeoJSON | Dobrin David Marius | O() | O() | O() | D() | O() | O() |
| B12 Testare endpoint-uri (Postman) | Dobrin David Marius | O() | O() | O() | D() | O() | O() |
| B13 API check-in (nou) | Dobrin David Marius | O() | O() | O() | D() | O() | O() |
| B14 API proprietar loc (nou) | Dobrin David Marius | O() | O() | O() | D() | O() | O() |
| F1 Setup frontend + ArcGIS, rute | Rusu Andrei Alexandru | O() | A() | O() | O() | O() | O() |
| F2 Harta + locatiile din API | Rusu Andrei Alexandru | O() | A() | O() | O() | O() | O() |
| F3 Simboluri pe tip + legenda | Rusu Andrei Alexandru | O() | O() | A() | O() | O() | O() |
| F4 Popup / panou detalii loc | Rusu Andrei Alexandru | O() | O() | A() | O() | O() | O() |
| F5 Formular recenzie (5 criterii) | Rusu Andrei Alexandru | O() | O() | A() | O() | O() | O() |
| F6 Panou filtrare | Rusu Andrei Alexandru | O() | O() | A() | O() | O() | O() |
| F7 Locatia mea, cel mai apropiat, ruta | Rusu Andrei Alexandru | O() | O() | O() | A() | O() | O() |
| F8 Login / register, optiuni admin ascunse | Rusu Andrei Alexandru | O() | O() | A() | O() | O() | O() |
| F9 Mod admin pe harta | Rusu Andrei Alexandru | O() | O() | O() | A() | O() | O() |
| F10 Pagina Favorite | Rusu Andrei Alexandru | O() | O() | O() | A() | O() | O() |
| F11 Mesaje eroare / incarcare, mobil | Rusu Andrei Alexandru | O() | O() | O() | A() | O() | O() |
| F12 Check-in in interfata (nou) | Rusu Andrei Alexandru | O() | O() | O() | A() | O() | O() |
| F13 Panou proprietar + revendicari (nou) | Rusu Andrei Alexandru | O() | O() | O() | A() | A() | O() |
| D1 Documentatia M0 | Susai Florian | F() | O() | O() | O() | O() | O() |
| D2 Board Trello + README | Susai Florian | F() | O() | O() | O() | O() | O() |
| D3 Date GIS din OSM -> GeoJSON | Susai Florian | O() | F() | O() | O() | O() | O() |
| D4 Mockup UI (cu Andrei) | Susai Florian | F() | O() | O() | O() | O() | O() |
| D5 Dashboard Chart.js | Susai Florian | O() | O() | F() | O() | O() | O() |
| D6 Date de test | Susai Florian | O() | O() | O() | F() | O() | O() |
| D7 Testare end-to-end + bug-uri | Susai Florian | O() | O() | O() | F() | F() | O() |
| D8 Prezentari + documentatie finala | Susai Florian | O() | F() | F() | F() | F() | F() |
| D9 Scraper locatii multi-sursa (nou) | Susai Florian | O() | O() | F() | O() | O() | O() |
| D10 Dashboard: check-in + proprietar (nou) | Susai Florian | O() | O() | O() | F() | O() | O() |
| Corectare bug-uri, publicare | Toata echipa | O() | O() | O() | O() | T() | O() |
| Prezentare finala + demo | Toata echipa | O() | O() | O() | O() | O() | T() |
endlegend

@enduml
```

Culori: albastru = Dobrin, verde = Andrei, portocaliu = Florian, gri = toată echipa.

# 📝 Documentația: cine scrie și cum

> Responsabil: **Susai Florian** · versiune detaliată

**Cine scrie ce** (documentația o scriem toți, conform regulamentului):

- **Susai Florian:** tema și obiectivele, studiul de piață, cazurile de utilizare, diagramele de activitate, organizarea, riscurile; în plus datele GIS, dashboard-ul, testarea și ghidul de utilizare.
- **Dobrin David Marius:** structura bazei de date și interfețele API.
- **Rusu Andrei Alexandru:** interfața cu utilizatorul (layout, mockup) și tehnologiile frontend.

**Regula: întâi pe scurt, apoi detaliat de cel care a implementat.**

1. La planificare (sau când apare o funcționalitate nouă) se scrie o **versiune inițială**, scurtă: ce se va face, de ce, ce date și ce funcții sunt implicate. Secțiunea are marcajul „versiune inițială”; textul despre funcționalitățile care nu există încă are marcajul *(planificat)*.
2. După ce termină task-ul, **cel care l-a implementat** rescrie secțiunea detaliat, în aceeași pagină și în același format (titluri, tabele, diagrame PlantUML), și schimbă marcajul în „versiune detaliată”. De exemplu, la baza de date: secțiunea „Structurarea datelor” descrie acum pe scurt tabelele `checkIns` și `ownerClaims`; după B13 și B14, Dobrin o completează cu ce a implementat efectiv.
3. Versiunea detaliată conține:
   - ce s-a făcut efectiv și diferențele față de plan, cu motivul lor;
   - fișierele, tabelele și funcțiile implicate (ex. `app/convex/reviews.ts`, `reviews:add`);
   - deciziile importante și alternativele respinse (ex. Haversine în loc de PostGIS);
   - regulile de validare și mesajele de eroare;
   - cum se testează (cazurile din pagina Testare) și limitările cunoscute (bug-urile deschise);
   - diagramele actualizate, dacă s-a schimbat ceva.
4. Modificarea intră prin pull request, iar un alt membru citește secțiunea înainte de merge. Fiecare modifică doar secțiunile lui, ca să nu apară conflicte în aceleași fișiere.
5. Se editează pagina din `docs/Documentație proiect/` și sursa diagramei din `docs/diagrams/`; apoi se actualizează pagina corespunzătoare din `docs/docmost/` (aceeași pagină, cu diagramele ca blocuri PlantUML) și se randează din nou imaginile PNG.

**Starea documentației** (16 decembrie 2026)

| Pagină → secțiune | Responsabil | Task-uri | Stare |
| --- | --- | --- | --- |
| Introducere → Tema generală și obiectivele | Susai Florian | D1 | detaliată |
| Introducere → Studiu de piață | Susai Florian | D1 | detaliată |
| Documentație funcțională și tehnică → Arhitectura | Dobrin David Marius, Rusu Andrei Alexandru | B2, F1 | inițială |
| Documentație funcțională și tehnică → Structurarea datelor | Dobrin David Marius | B1, B11, B13, B14 | inițială |
| Documentație funcțională și tehnică → Datele GIS | Susai Florian | D3, D6, D9 | detaliată (D9: inițială) |
| Documentație funcțională și tehnică → Interfețele aplicației (API) | Dobrin David Marius | B3–B10, B12–B14 | inițială |
| Documentație funcțională și tehnică → Interfața cu utilizatorul, mockup | Rusu Andrei Alexandru (mockup: împreună cu Florian) | F1–F13, D4 | inițială |
| Documentație funcțională și tehnică → Pagina Statistici | Susai Florian | D5, D10 | detaliată (D10: inițială) |
| Documentație funcțională și tehnică → Cazuri de utilizare și funcționalități | Susai Florian | D1 | detaliată |
| Documentație funcțională și tehnică → Modelarea procesului | Susai Florian | D1 | detaliată |
| Documentație funcțională și tehnică → Tehnologii | Rusu Andrei Alexandru (frontend), Dobrin David Marius (backend) | F1, B2 | inițială |
| Organizare proiect | Susai Florian | D1, D2 | detaliată |
| Testare | Susai Florian (testele API: Dobrin, B12) | D7, B12 | detaliată (runda R1); se completează la fiecare rundă |
| Ghid de utilizare | Susai Florian | D8 | în lucru |

# ⚠️ Identificarea riscurilor

> Responsabil: **Susai Florian** (D1) · versiune detaliată

Scor = probabilitate (1–5) × impact (1–5). Riscurile cu scor ≥ 12 sunt urmărite săptămânal, la fiecare laborator.

| ID | Risc | Probabilitate | Impact | Scor | Măsuri de contracarare | Responsabil |
| --- | --- | :---: | :---: | :---: | --- | --- |
| R1 | Proiectul nu este gata la timp (multe task-uri în L11–L12, vacanța de iarnă la mijloc, funcționalități noi) | 3 | 5 | **15** | MVP întâi (autentificare, hartă, detalii, recenzii, filtre, cel mai apropiat loc, mod admin, dashboard); check-in, proprietar loc și scraper au prioritate medie și se fac după MVP; task-uri mici în Trello, verificate la fiecare laborator; L13 rezervată | Susai Florian |
| R18 | Cerința din barem de **minim 2 funcționalități GIS avansate** (una la nivel de interfață și una la nivel de logică; 2 puncte) nu este acoperită la timp: în aplicație există acum doar „cel mai apropiat loc” (distanța geodezică, partea de logică); editarea locurilor pe hartă (F9) și ruta pe jos (F7) nu sunt implementate | 3 | 5 | **15** | F9 (adăugare, mutare și ștergere de loc pe hartă; funcțiile `places:create`, `places:update` și `places:remove` sunt deja gata) are prioritate față de F10, F12 și F13; F7 (ruta) se face doar dacă rămâne timp; cu cadrul didactic se confirmă ce funcții contează ca avansate (calculul distanțelor combinat cu filtre, editarea pe hartă); starea F9 / F7 se verifică la fiecare laborator; vezi și R6 | Rusu Andrei Alexandru, Susai Florian |
| R2 | Frontend-ul și dashboard-ul așteaptă după API (B5–B14) | 4 | 3 | **12** | Formatul fiecărei funcții stabilit dinainte (secțiunea „Structurarea interfețelor aplicațiilor”); frontend-ul și dashboard-ul se dezvoltă pe date de test până e gata API-ul | Dobrin David Marius |
| R3 | Prea puține recenzii și check-in-uri, deci filtrele și dashboard-ul nu arată nimic relevant | 4 | 3 | **12** | Date de test (D6, D10); echipa și colegii lasă recenzii și fac check-in în locurile pe care le folosesc | Susai Florian |
| R4 | Tehnologie nouă pentru echipă (Convex, Convex Auth, ArcGIS SDK) | 3 | 4 | **12** | Prototip mic în L10 (hartă + o funcție Convex), documentația și exemplele oficiale, lucru în pereche la integrare | Dobrin David Marius, Rusu Andrei Alexandru |
| R14 | Termenii surselor de date pentru scraper: Google Maps interzice scraping-ul, stocarea conținutului Places și afișarea pe o hartă non-Google | 3 | 4 | **12** | Doar surse cu licență deschisă (OpenStreetMap – ODbL, Overture Maps – CDLA / Apache 2.0); Google nu se folosește; atribuirea surselor în GeoJSON, în aplicație și în README | Susai Florian |
| R5 | Convex nu este în lista de tehnologii din laborator (Firebase / Flask + Supabase), iar alegerea poate fi contestată la punctajul „Backend + BD” | 2 | 5 | 10 | Alegerea se confirmă cu cadrul didactic; accesul la date este grupat în funcțiile din `app/convex/`, deci se poate înlocui dacă e nevoie | Dobrin David Marius |
| R6 | Editarea locurilor direct pe hartă este complexă | 3 | 3 | 9 | Etapizare: întâi adăugarea prin click + formular, apoi editarea, mutarea și ștergerea | Rusu Andrei Alexandru |
| R8 | Date OpenStreetMap incomplete sau greșite (adrese lipsă, librării etichetate ca biblioteci, puține spații de coworking) | 4 | 2 | 8 | Reguli de curățare în D3; scraper-ul (D9) completează din Overture Maps; administratorul și proprietarii corectează locurile din aplicație | Susai Florian |
| R9 | Un membru al echipei devine indisponibil (examene, boală) | 2 | 4 | 8 | Task-uri documentate în Trello și în documentație; redistribuirea lor; cod revizuit de încă un membru | toți |
| R16 | Datele de localizare ale utilizatorilor (confidențialitate) | 2 | 4 | 8 | La check-in nu se salvează coordonatele utilizatorului, doar locul, ora și distanța; public se afișează doar numărul de studenți; utilizatorul își poate șterge istoricul (`checkins:clearHistory`, planificat în B13) | Dobrin David Marius |
| R7 | Autentificarea nu funcționează după publicare (configurarea Convex Auth pe domeniul final) | 2 | 3 | 6 | Testare timpurie pe adresa publicată (L13); variabilele de mediu documentate în README | Dobrin David Marius |
| R10 | Geolocalizarea este refuzată sau imprecisă | 3 | 2 | 6 | Mesaj de eroare clar; poziția se poate alege pe hartă; check-in-ul acceptă o toleranță de 150 m | Rusu Andrei Alexandru |
| R11 | Limitele serviciilor gratuite (Convex, ArcGIS Online, servere Overpass aglomerate) | 2 | 3 | 6 | Datele GeoJSON salvate în repository, nu cerute la fiecare rulare; mai multe servere Overpass cu reîncercare; monitorizarea consumului Convex | Dobrin David Marius |
| R12 | Conflicte în repository (cod sau documentație modificate în paralel) | 2 | 3 | 6 | Branch-uri pe funcționalitate și pull request cu review; fiecare editează doar secțiunile lui din documentație | toți |
| R15 | Check-in-uri false (poziție GPS simulată) sau repetate | 3 | 2 | 6 | Verificarea distanței pe server; un singur check-in activ per utilizator; check-in-ul nu modifică notele, doar numărul de prezenți și eticheta „Vizită confirmată” | Dobrin David Marius |
| R17 | Cereri de proprietar false sau proprietari care își manipulează locul | 2 | 3 | 6 | Aprobare manuală de administrator, cu dovadă; proprietarul nu poate șterge sau modifica recenzii; administratorul poate revoca dreptul | Dobrin David Marius, Rusu Andrei Alexandru |
| R13 | Recenzii false sau spam | 2 | 2 | 4 | O recenzie per utilizator per loc, doar pentru conturi; eticheta „Vizită confirmată”; moderare de către administrator | Dobrin David Marius |

**Matricea de evaluare a riscurilor** (în fiecare celulă, riscurile cu acea probabilitate și acel impact)

| Probabilitate \ Impact | 1 – minim | 2 – mic | 3 – mediu | 4 – mare | 5 – critic |
| --- | :---: | :---: | :---: | :---: | :---: |
| **5 – aproape sigur** | | | | | |
| **4 – probabil** | | R8 | R2, R3 | | |
| **3 – posibil** | | R10, R15 | R6 | R4, R14 | R1, R18 |
| **2 – puțin probabil** | | R13 | R7, R11, R12, R17 | R9, R16 | R5 |
| **1 – rar** | | | | | |

Zona critică (scor ≥ 12): R1, R18, R2, R3, R4, R14. Pentru acestea, măsurile încep imediat, nu când apare problema.
