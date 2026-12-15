# Documentație funcțională și tehnică

# 🧩 Arhitectura generală a aplicației

> Responsabili: **Dobrin David Marius** (backend, B2) și **Rusu Andrei Alexandru** (frontend, F1) · versiune inițială, se detaliază după implementare

## Diagramă arhitectură / schemă bloc

![01-arhitectura](diagrame/01-arhitectura.png)

Aplicația este o aplicație web de tip SPA (Single Page Application). Clientul este scris în **React + TypeScript** (construit cu Vite) și afișează harta cu **ArcGIS Maps SDK for JavaScript**. Backend-ul, baza de date și autentificarea sunt asigurate de **Convex**: funcții server scrise în TypeScript (query / mutation), apelate din client printr-o conexiune WebSocket. Query-urile sunt reactive: când se adaugă o recenzie sau se modifică un loc (și, *(planificat)*, când se face un check-in), harta și dashboard-ul se actualizează automat, fără reîncărcarea paginii. Locurile sunt adunate din OpenStreetMap de un script Node.js rulat de echipă, nu de browser (`osm-to-geojson.mjs`), într-un fișier GeoJSON importat apoi în baza de date; *(planificat, D9)* scraper-ul multi-sursă adaugă și Overture Maps.

Fluxul principal:

1. Utilizatorul deschide aplicația; clientul încarcă harta de bază, centrată pe București: `arcgis/light-gray` din ArcGIS Online dacă există cheia `VITE_ARCGIS_API_KEY` (în `app/.env.local`), altfel harta OpenStreetMap.
2. Clientul cere lista de locuri (`places:filter`) de la Convex și le desenează pe hartă într-un `GraphicsLayer`, cu simbol diferit pe tip (bibliotecă / cafenea / coworking).
3. La click pe un loc se deschide panoul de detalii cu mediile pe criterii; *(planificat, F4)* lista recenziilor (`reviews:byPlace`).
4. Pentru „cel mai apropiat loc”, clientul ia poziția din Geolocation API și calculează distanța geodezică până la fiecare loc (operatorul `geodeticDistanceOperator` din ArcGIS; pe server există și varianta Haversine în `places:nearest`).
5. Operațiile care scriu date (recenzii, favorite, administrare locuri) trec prin Convex Auth; rolul de administrator este verificat pe server.
6. *(planificat)* **Check-in:** clientul trimite poziția curentă; serverul verifică distanța până la loc (≤ 150 m), salvează check-in-ul și crește numărul de studenți prezenți; o funcție programată (Convex scheduler) îl expiră după 2 ore.
7. *(planificat)* **Proprietar loc:** cererea de revendicare este aprobată de administrator; apoi serverul permite proprietarului să editeze doar locul lui (verificarea `requirePlaceManager`).
8. *(planificat)* **Scraper:** scripturile din `app/scripts/` descarcă locurile, le aduc la formatul GeoJSON existent și elimină duplicatele; `npx convex run importData:places` adaugă în baza de date doar locurile noi.

## Structurarea datelor

> Responsabil: **Dobrin David Marius** (B1, B11, B13, B14) · versiune inițială, se detaliază după implementare. Subsecțiunea „Datele GIS”: **Susai Florian** (D3, D6, D9).

Datele sunt stocate în baza de date **Convex**, o bază de date document-relațională găzduită în cloud. Schema este definită în `app/convex/schema.ts` și este validată la fiecare scriere. Legăturile dintre tabele (echivalentul cheilor străine) sunt câmpuri de tip `v.id("tabel")`, verificate de Convex. Username-ul și hash-ul parolei sunt păstrate în tabelele interne ale componentei Convex Auth, nu în tabelele aplicației.

Pe lângă baza de date se folosesc fișiere:

- `app/public/data/study-places.geojson` – **GeoJSON** (FeatureCollection de puncte, coordonate WGS84) cu locuri reale din București extrase din OpenStreetMap (biblioteci, cafenele, spații de coworking). Fiecare feature are proprietățile `name`, `type`, `address`, `openingHours`, `osmId`. Fișierul este importat în tabela `places` prin mutația internă `importData:places`.
- `app/data/test-data.json` – **JSON** cu utilizatori și recenzii de test (generat de `scripts/generate-test-data.mjs`), încărcat prin `importData:testData`, pentru ca dashboard-ul și filtrele să aibă date realiste.

**Tabele**

| Tabel | Conținut | Câmpuri principale | Relații / indecși |
| --- | --- | --- | --- |
| users | Conturile aplicației | `role` (`student` / `admin`), `testUsername` (doar pentru utilizatorii de test) | index `by_testUsername` |
| places | Locurile de învățat | `name`, `type` (`library` / `cafe` / `coworking`), `address`, `lat`, `lng`, `description`, `openingHours`, `avgRatings` (5 medii), `reviewCount`, `osmId` | index `by_type`, `by_osmId` |
| reviews | Recenziile cu rating pe criterii | `placeId`, `userId`, `ratings` { `crowdedness`, `outlets`, `quietness`, `wifi`, `safety` } (1–5), `comment`, `createdAt` | `placeId` → places, `userId` → users; index `by_place`, `by_user`, `by_place_and_user` |
| favorites | Locurile salvate de fiecare utilizator | `userId`, `placeId`, `createdAt` | `userId` → users, `placeId` → places; index `by_user`, `by_place`, `by_user_and_place` |

**Tabele și câmpuri noi (planificate: check-in, proprietar loc, scraper)**

| Tabel | Ce se adaugă | Relații / indecși |
| --- | --- | --- |
| checkIns *(nou)* | `userId`, `placeId`, `createdAt`, `expiresAt` (check-in-ul e activ cât timp `expiresAt` e în viitor; check-out = `expiresAt` devine momentul curent), `crowdNow` (1–5, opțional: cât de plin e acum), `distanceM` (distanța față de loc la check-in). Coordonatele utilizatorului **nu** se salvează. | `userId` → users, `placeId` → places; index `by_user`, `by_place_and_expiresAt` |
| ownerClaims *(nou)* | `userId`, `placeId`, `message` (funcția în local, contact, dovadă), `status` (`pending` / `approved` / `rejected`), `createdAt`, `decidedBy`, `decidedAt`, `reason` | `userId` → users, `placeId` → places, `decidedBy` → users; index `by_status`, `by_place`, `by_user` |
| places | `ownerId` (proprietarul, opțional), `website`, `announcement` (anunț scurt al proprietarului), `temporarilyClosed`, `checkInsNow` (contorul de check-in-uri active), `source` și `sourceId` (sursa scraper-ului: `osm` / `overture`) | `ownerId` → users; index `by_owner`, `by_sourceId` |
| reviews | `verifiedVisit` (autorul a făcut check-in la loc), `ownerReply`, `ownerReplyAt` (răspunsul proprietarului) | – |

Relații: un utilizator are mai multe recenzii, favorite, check-in-uri și cereri de revendicare; un loc are mai multe recenzii și check-in-uri și apare la favoritele mai multor utilizatori (relație N–M între `users` și `places` prin `favorites`); un loc are cel mult un proprietar, iar un proprietar poate avea mai multe locuri.

Reguli de integritate:

- ratingurile sunt validate pe server: număr întreg între 1 și 5 pentru fiecare din cele 5 criterii;
- un utilizator are cel mult o recenzie pe loc (index `by_place_and_user`), iar o pereche (utilizator, loc) apare o singură dată în favorite (index `by_user_and_place`);
- mediile din `places.avgRatings` și `reviewCount` se recalculează în aceeași mutație care salvează recenzia (tranzacție atomică), astfel încât filtrarea să fie rapidă;
- ștergerea unui loc șterge și recenziile și favoritele asociate (planificat: și check-in-urile și cererile de revendicare);
- *(planificat)* un utilizator are cel mult un check-in activ; un check-in nou îl închide pe cel vechi; `places.checkInsNow` se modifică în aceeași mutație cu check-in-ul;
- *(planificat)* un loc are cel mult o cerere de revendicare `pending`; proprietarul nu poate șterge sau modifica recenzii și note, doar poate răspunde la ele.

![02-baza-de-date](diagrame/02-baza-de-date.png)

### Datele GIS: format, surse și date de test

> Responsabil: **Susai Florian** · D3 și D6 – versiune detaliată; D9 (scraper) – planificat

**Setul inițial (D3).** `app/public/data/study-places.geojson` este generat de `app/scripts/osm-to-geojson.mjs` din OpenStreetMap, prin Overpass API: **156 de locuri** (32 de biblioteci, 115 cafenele, 9 spații de coworking): **143** din selecția automată OpenStreetMap (date OSM din 25 noiembrie 2026) și **13** din lista echipei (`app/data/manual-places.json`, descrisă mai jos). Interogarea ia, din zona administrativă București (`admin_level=4`), toate elementele (noduri, căi, relații – cu centrul calculat) cu `amenity=library`, `amenity=coworking_space`, `office=coworking` și `amenity=cafe`. Scriptul încearcă pe rând patru servere Overpass publice, cu reîncercare, fiindcă sunt des ocupate.

Reguli de curățare:

- se elimină locurile fără nume și cele închise (`opening_hours=closed`, `disused=yes`);
- se elimină librăriile (magazine de carte) etichetate greșit ca `amenity=library` și sub-colecțiile Bibliotecii Metropolitane cartografiate ca puncte separate;
- anticafenelele (plata pe oră, spațiu de lucru) devin tipul `coworking`;
- cafenelele rămân doar dacă sunt potrivite pentru studiu: au Wi-Fi (`internet_access` = `wlan` / `yes` / `wifi` / `terminal`) sau fac parte din lanțuri cu locuri la mese (Starbucks, Ted's Coffee, Tucano, Costa Coffee, Gloria Jean's, Kahve Dünyası, Coffee Island); se exclud cele doar la pachet, fără internet, cu narghilea sau bubble tea și formatele fără locuri; opțiunea `--all-cafes` le păstrează pe toate;
- același loc cartografiat de două ori (nod + clădire: același nume și tip la mai puțin de 150 m) se păstrează o singură dată, în varianta cu cele mai multe etichete;
- adresele lipsă se pot completa (`--fill-addresses`) prin Nominatim (reverse geocoding, cel mult o cerere pe secundă, conform politicii de utilizare) și sunt marcate `addressApprox: true`;
- descrierea se generează din etichete: tipul bibliotecii (universitară, pentru copii, filială a Bibliotecii Metropolitane, națională), lanțul cafenelei, plus Wi-Fi, terasă, aer condiționat, acces cu scaun rulant.

**Locurile din lista echipei (13).** Lista „Cafenele și locuri cute” a echipei are 14 locații; Camera din Față exista deja în datele OSM, deci celelalte 13 sunt adăugate din `app/data/manual-places.json`. Sursa listei este echipa, dar **coordonatele vin doar din OpenStreetMap / Nominatim** („© OpenStreetMap contributors”, ODbL), nu din Google Maps, fiindcă termenii Google nu permit stocarea și afișarea lor pe altă hartă. Locurile au fost localizate în trei feluri:

| Cum a fost localizat | Locuri | `osmId` |
| --- | --- | --- |
| POI în OSM (punctul locului, cu `osmId` real) | Bernschutz&Co, Garage Cafe Kiseleff, Ceainăria Infinitea, BOB Coffee Lab, Soeur Coffee Shop, Mingle – Vintage & Coffee Shop, Coftale Specialty Coffee Shop | `node/…` |
| POI în OSM, potrivit **doar după nume** (neconfirmat) | Acuarela: singurul „Acuarela” din București în OSM (restaurant pe Strada Polonă); echipa trebuie să confirme | `node/3404200024` |
| Nodul de adresă din Nominatim (potrivire exactă a numărului) | AYO Café, Animaletto House, Bob George | `manual/<slug>` |
| Interpolat între nodurile de adresă OSM vecine (`addressApprox: true`, precizie de aproximativ 30–40 m) | NOI Coffee Bar – Carol, FORMA Coffee Shop & Art Gallery | `manual/<slug>` |

- Trei locuri din listă sunt **închise definitiv** (AYO Café, Acuarela, Bob George): rămân în fișier, cu „închis definitiv” în descriere. Animaletto House este restaurant italian; are tipul `cafe`, fiindcă schema acceptă doar `library`, `cafe` și `coworking`.
- Bernschutz&Co, Ceainăria Infinitea și BOB Coffee Lab lipseau din cele 143 de locuri automate, fiindcă nu au eticheta Wi-Fi în OSM.
- **Camera din Față** exista deja (`node/3798121589`); i s-a completat doar adresa, ca „Strada Dimitri Ivanovici Mendeleev 22” (în listă: „Strada D. I. Mendeleev 22”). Importul actualizează adresa unui loc existent doar dacă noua adresă o prelungește pe cea veche.
- **Mecanismul.** `manual-places.json` are două liste, `places` (locurile noi) și `overrides` (corecturi la locuri OSM existente); câmpurile `status` și `note` sunt doar informative și nu ajung în GeoJSON. `osm-to-geojson.mjs` aplică lista automat după descărcare; `--no-manual` o dezactivează, iar `--manual <fișier>` alege alt fișier. `app/scripts/add-manual-places.mjs` o aplică peste GeoJSON-ul existent, fără rețea, și poate fi rulat de oricâte ori cu același rezultat (scoate întâi locurile din `metadata.manualOsmIds`, apoi le adaugă din nou). `generate-test-data.mjs` ignoră locurile manuale, deci `test-data.json` nu s-a schimbat.

**Protecții ale scriptului.** `osm-to-geojson.mjs` refuză să scrie fișierul (cod de ieșire 1, fișierul rămâne neatins) dacă răspunsul Overpass are un `remark` de eroare, dacă are sub 100 de locuri (`--min N` schimbă pragul) sau sub 80% din locurile OSM existente; `--force` ignoră ambele praguri. Literele cu sedilă (forma veche a lui s și t cu cedilă, des întâlnită în datele OSM) sunt normalizate la ș/ț, cu virgulă, iar funcțiile scriptului sunt exportate, ca să poată fi refolosite în scraper (D9).

**Formatul GeoJSON** este contractul dintre date, import și hartă; orice sursă nouă (inclusiv scraper-ul) trebuie să producă exact acest format:

| Element | Conținut |
| --- | --- |
| `type`, `name` | `FeatureCollection`, `studyspots-bucuresti` |
| `metadata` | `source`, `attribution`, `license`, `osmTimestamp`, `selection` (regula pentru cafenele), `counts` (număr de locuri pe tip, totalul final); când există locuri manuale: `manual` (13), `manualSource`, `manualOsmIds` |
| `geometry` | `Point`, coordonate `[lng, lat]` în WGS84, rotunjite la 6 zecimale |
| `properties.osmId` | `node/…`, `way/…`, `relation/…` sau `manual/<slug>` (locurile manuale fără element OSM): cheia de deduplicare la import |
| `properties.name`, `properties.type` | numele; `library` / `cafe` / `coworking` |
| `properties.address`, `properties.addressApprox` | strada și numărul; `true` dacă adresa vine din reverse geocoding sau poziția este interpolată |
| `properties.openingHours` | sintaxa OSM `opening_hours` (ex. `Mo-Fr 08:00-20:00`) sau text gol |
| `properties.description` | textul generat din etichete |
| `properties.website`, `properties.internetAccess`, `properties.wheelchair` | din etichetele OSM, sau `null` |

Fișierul are câte un feature pe linie, ca diff-urile din git să fie mici. Importul (`importData:places`) folosește `name`, `type`, `address`, `openingHours`, `description`, coordonatele și `osmId`; rulat de mai multe ori nu creează duplicate: întoarce `{ added, updated, skipped }`; prima rulare pe o BD cu cele 143 de locuri automate dă `{ added: 13, updated: 1, skipped: 142 }` (cele 13 locuri noi și adresa Camerei din Față), iar a doua `{ added: 0, updated: 0, skipped: 156 }`. Pentru un loc existent importul completează doar adresa, și numai dacă noua adresă începe cu cea veche, ca să nu suprascrie modificările făcute de administrator. Licența datelor este ODbL 1.0 („© OpenStreetMap contributors”), menționată în `metadata` și în README.

**Scraper-ul multi-sursă (D9, planificat).** Scriptul `app/scripts/scrape-places.mjs` adună locurile din mai multe surse deschise și scrie **același fișier, în același format**, astfel încât harta, panoul de detalii și importul să funcționeze fără nicio modificare:

1. **OpenStreetMap** (sursa principală): aceeași interogare și aceleași reguli de curățare ca la D3 (codul din `osm-to-geojson.mjs` este refolosit).
2. **Overture Maps Places** (a doua sursă): locurile din dreptunghiul Bucureștiului (aproximativ 25,96–26,25 E și 44,33–44,55 N), descărcate cu CLI-ul `overturemaps` (Python) sau cu DuckDB direct din fișierele GeoParquet publice. Se păstrează categoriile bibliotecă, cafenea / coffee shop și coworking, cu scor de încredere suficient (pragul se stabilește la implementare, ex. ≥ 0,7), apoi se aplică filtrul exact pe limita Bucureștiului.
3. **Normalizare** la formatul de mai sus: tipul (din categorie), numele, adresa (prima adresă din sursă), site-ul; `openingHours` rămâne gol când sursa nu îl are.
4. **Deduplicare între surse:** același tip, nume asemănător (comparat fără diacritice și majuscule) și distanță sub 75 m înseamnă același loc. Geometria și câmpurile OSM au prioritate; Overture completează doar ce lipsește (adresa, site-ul).
5. **Regula „potrivit pentru studiu”:** cafenelele din Overture fără informații despre Wi-Fi și care nu sunt din lanțurile cunoscute nu intră automat; sunt scrise într-un fișier separat, pe care îl verifică un membru al echipei.
6. **Ieșire:** `metadata` primește lista surselor, atribuirile („© OpenStreetMap contributors”, „Overture Maps Foundation”) și licențele; fiecare feature primește în plus `source` (`osm` / `overture`) și `sourceId` (ex. `overture/<id>`), iar `osmId` rămâne pentru locurile din OSM. Proprietățile noi sunt ignorate de codul existent.
7. **Import:** `importData:places` se extinde să deduplice și după `sourceId` (câmpurile opționale `source`, `sourceId` și indexul `by_sourceId`, adăugate în schemă de comun acord cu Dobrin). Importul doar adaugă locuri noi și nu suprascrie locurile editate de administrator sau de proprietari.
8. **Raport:** la final scriptul afișează câte locuri a găsit pe fiecare sursă, câte duplicate a unit și câte așteaptă verificarea manuală.

Google Maps nu este folosit: termenii Google Maps Platform interzic scraping-ul, stocarea conținutului Places (cu excepția identificatorului `place_id`) și afișarea lui pe o hartă care nu este Google (vezi Introducere → Studiu de piață).

**Date de test (D6).** `app/scripts/generate-test-data.mjs` scrie `app/data/test-data.json`: **46 de utilizatori fictivi** (cu prefixul `test_`, nu se pot autentifica) și **670 de recenzii fictive** pentru 138 de locuri. Generarea este deterministă (generator pseudo-aleator mulberry32, sămânța 2026): la fiecare rulare rezultă aceleași date. Notele urmează un profil pe tip de loc (de exemplu liniștea ≈ 4,5 la biblioteci, prizele ≈ 2,4 la cafenele, Wi-Fi-ul ≈ 4,6 la coworking), cu variație aleatoare, rotunjite la întregi între 1 și 5; bibliotecile și spațiile de coworking primesc în medie mai multe recenzii; datele recenziilor sunt între 28 septembrie și 25 noiembrie 2026 (începutul semestrului). Se respectă regulile din baza de date: o recenzie per utilizator per loc, note întregi 1–5. Importul: `npx convex run importData:testData` (traduce `osmId` în `Id<places>` și username-ul în `Id<users>`, apoi recalculează mediile); `importData:testData` validează notele înainte de import (întregi 1–5, exact cele 5 criterii, comentariu de cel mult 2000 de caractere), iar `importData:clearTestData` șterge toți utilizatorii fictivi din BD (cei cu `testUsername`), împreună cu recenziile și favoritele lor, și recalculează mediile. Locurile din lista echipei nu primesc recenzii de test. Planificat (D10): check-in-uri fictive, cu vârfuri realiste pe ore (10–14 și 16–20) și mai multe în sesiune, pentru graficele de ocupare.

## Structurarea interfețelor aplicațiilor

> Responsabil: **Dobrin David Marius** (B3–B10, B12–B14) · versiune inițială, se detaliază după implementare

**Tip de API:** funcții Convex (RPC tipizat), apelate din frontend prin clientul `convex/react` peste **WebSocket**. Query-urile sunt reactive (abonare: rezultatul se retrimite automat la orice modificare a datelor), mutațiile rulează ca tranzacții atomice. Pentru testare externă (Postman / curl) Convex expune și un API **HTTP**:

- query: `POST https://<deployment>.convex.cloud/api/query`, corp `{"path":"places:list","args":{},"format":"json"}`;
- mutation: `POST https://<deployment>.convex.cloud/api/mutation`, cu header `Authorization: Bearer <token>` pentru funcțiile care cer autentificare.

**Format date:** JSON; lista locurilor este disponibilă și ca **GeoJSON** (`places:listGeoJson`), compatibil direct cu ArcGIS.

**Autentificare:** Convex Auth, metoda username + parolă; sesiunea folosește un token JWT emis de Convex. Parolele sunt păstrate doar ca hash, de Convex Auth.

**Autorizare:** rolul se citește pe server (`requireAdmin`); funcțiile de administrare refuză orice apelant care nu are rolul `admin`. *(planificat)* Pentru proprietari, `requirePlaceManager(ctx, placeId)` acceptă administratorul sau utilizatorul din `places.ownerId`; rolul rămâne `student`, iar „proprietar” rezultă din locurile deținute, deci un student poate fi și proprietar.

| Funcție | Tip | Acces | Argumente | Răspuns |
| --- | --- | --- | --- | --- |
| `auth:signUpWithUsernamePassword` / `auth:signInWithUsernamePassword` / `auth:signOut` | mutation / action | public | username, parolă | sesiune (JWT) |
| `users:me` | query | autentificat | – | `{ _id, username, role }` sau `null` |
| `places:list` | query | public | – | lista locurilor |
| `places:listGeoJson` | query | public | – | GeoJSON FeatureCollection |
| `places:get` | query | public | `placeId` | locul cerut |
| `places:filter` | query | public | `type?`, `minRatings?` { `crowdedness?`, `outlets?`, `quietness?`, `wifi?`, `safety?` } | lista locurilor care respectă filtrele |
| `places:nearest` | query | public | `lat`, `lng`, `limit?`, `type?` | lista `{ place, km }` sortată după distanță (Haversine) |
| `places:create` | mutation | admin | `name`, `type`, `address`, `lat`, `lng`, `description`, `openingHours` | id-ul locului |
| `places:update` | mutation | admin | `placeId` + câmpurile modificate | – |
| `places:remove` | mutation | admin | `placeId` | – |
| `reviews:add` | mutation | autentificat | `placeId`, `ratings` (5 × 1–5), `comment` | id-ul recenziei |
| `reviews:byPlace` | query | public | `placeId` | recenziile locului |
| `favorites:toggle` | mutation | autentificat | `placeId` | `{ favorite: boolean }` |
| `favorites:mine` | query | autentificat | – | locurile favorite ale utilizatorului |
| `stats:dashboard` | query | public | – | statistici pentru dashboard: locuri cu recenzii (medii pe criterii), număr de locuri pe tip, studenți distincți, recenzii pe săptămână (luni, ora Bucureștiului) și `truncated` |
| `importData:places` / `importData:testData` | internalMutation | doar din CLI / server | date GeoJSON / JSON | import date inițiale |

**Funcții planificate** (recenzii – B6, check-in – B13, proprietar loc – B14, scraper – D9)

| Funcție | Tip | Acces | Argumente | Răspuns |
| --- | --- | --- | --- | --- |
| `checkins:checkIn` | mutation | autentificat | `placeId`, `lat`, `lng`, `crowdNow?` (1–5) | id-ul check-in-ului; eroare dacă distanța e peste 150 m |
| `checkins:checkOut` | mutation | autentificat | – | – |
| `checkins:mine` | query | autentificat | – | check-in-ul activ și istoricul utilizatorului |
| `checkins:clearHistory` | mutation | autentificat | – | numărul de check-in-uri șterse: tot istoricul utilizatorului (un check-in activ este închis întâi, iar `places.checkInsNow` scade); vezi riscul R16 |
| `checkins:expire` | internalMutation | funcție programată | `checkInId` | – (scade `places.checkInsNow`) |
| `checkins:stats` | query | public | `placeId?`, `type?` | check-in-uri pe oră și pe zi a săptămânii (pentru dashboard) |
| `owners:requestClaim` | mutation | autentificat | `placeId`, `message` | id-ul cererii |
| `owners:myClaims` / `owners:myPlaces` | query | autentificat | – | cererile utilizatorului și starea lor / locurile deținute |
| `owners:pendingClaims` | query | admin | – | cererile în așteptare |
| `owners:decideClaim` | mutation | admin | `claimId`, `approve`, `reason?` | – |
| `owners:revoke` | mutation | admin | `placeId` | – |
| `places:updateByOwner` | mutation | proprietarul locului sau admin | `placeId` + `description?`, `openingHours?`, `website?`, `announcement?`, `temporarilyClosed?` | – |
| `reviews:remove` | mutation | admin (moderare); autorul recenziei pentru recenzia proprie | `reviewId` | – (recalculează `avgRatings` și `reviewCount` ale locului în aceeași mutație) |
| `reviews:reply` | mutation | proprietarul locului | `reviewId`, `text` | – |
| `stats:place` | query | proprietarul locului sau admin | `placeId` | statisticile unui loc: note în timp, check-in-uri pe ore |
| `importData:places` *(extins)* | internalMutation | doar din CLI | GeoJSON-ul scraper-ului | `{ added, skipped }` pe sursă; deduplicare după `osmId` / `sourceId` |

Mesaje de eroare returnate de server: `Neautentificat`, `Doar adminul poate face asta`, `Rating invalid`, `Loc inexistent`; planificate: `Ești prea departe de loc pentru check-in`, `Nu ești proprietarul acestui loc`, `Există deja o cerere în așteptare`, `Locul are deja un proprietar`.

Servicii externe folosite de client: ArcGIS Online (harta de bază `arcgis/light-gray`, doar când există cheia `VITE_ARCGIS_API_KEY`, setată prin `esriConfig.apiKey`; fără cheie, harta de bază este OpenStreetMap) și Geolocation API al browserului (`navigator.geolocation`). Scraper-ul (rulat de echipă, nu de aplicație) folosește Overpass API și fișierele publice Overture Maps.

## Structurarea interfețelor cu utilizatorul

> Responsabil: **Rusu Andrei Alexandru** (layout, mockup; F1–F13) · versiune inițială, se detaliază după implementare. Subsecțiunea „Statistici”: **Susai Florian** (D5, D10). Mockup-ul (D4): Florian și Andrei.

Interfața este o singură pagină, cu vederi selectate din bara de sus (rutare pe hash):

- **Harta** (`#/`) – vederea principală:
  - harta ArcGIS ocupă tot spațiul disponibil, centrată pe București; locurile sunt markere cu iconiță diferită pe tip; legenda tipurilor este afișată peste hartă;
  - **bara laterală** (stânga): cardul „Unde înveți azi?” cu butonul „Folosește locația mea” (sau „alege un punct pe hartă”), care evidențiază „Cel mai apropiat loc potrivit”; filtre pe tip de loc și praguri minime pe cele 5 criterii (aglomerare, prize, liniște, Wi-Fi, siguranța zonei); lista rezultatelor (sortată după distanță dacă poziția e cunoscută, altfel după scorul general);
  - **panoul de detalii** (dreapta), deschis la click pe un marker sau pe un element din listă: nume, tip, adresă, program, descriere, nota generală, mediile pe fiecare criteriu și distanța până la loc; *(planificat)* lista recenziilor (F4), butonul de favorit (F10) și formularul de recenzie (F5);
  - **panoul de autentificare** (colț dreapta-sus): login / înregistrare, numele utilizatorului și insigna „admin”;
  - *(planificat, F9)* **mod administrator**: click pe hartă pentru a alege poziția unui loc nou, formular cu atributele locului, editare și ștergere din panoul de detalii.
- *(planificat)* **Check-in** (F12), în panoul de detalii: „N studenți aici acum” și cât de aglomerat e acum; butonul „Check-in aici” (activ doar pentru utilizatorii autentificați), cu alegerea opțională a aglomerării 1–5; după check-in, butonul „Check-out”. Pe hartă, markerul locului primește o insignă cu numărul de studenți prezenți. Recenziile autorilor care au fost în loc au eticheta „Vizită confirmată”.
- *(planificat)* **Proprietar loc** (F13): legătura „Revendică locul” în panoul de detalii (formularul cererii); vederea „Locurile mele” (`#/locurile-mele`) cu formularul de editare (program, descriere, site, anunț, „închis temporar”), răspunsul la recenzii și statisticile locului; anunțul proprietarului apare în panoul de detalii.
- *(planificat)* **Admin → Revendicări** (F13): lista cererilor în așteptare, cu aprobare / respingere și motiv.
- *(planificat)* **Favorite** (`#/favorite`, F10): lista locurilor salvate, evidențiate și pe hartă.
- **Statistici** (`#/statistici`) – dashboard-ul (vezi mai jos).

![03-mockup-ui](diagrame/03-mockup-ui.png)

*Mockup-ul ecranului Hartă (D4), realizat împreună de Florian și Andrei; elementele marcate (planificat) nu există încă în aplicație.*

![10-mockup-dashboard](diagrame/10-mockup-dashboard.png)

*Mockup-ul paginii Statistici (D4, D5), realizat împreună de Florian și Andrei, cu cifrele datelor demonstrative (156 de locuri, 670 de recenzii).*

![11-mockup-admin](diagrame/11-mockup-admin.png)

*Mockup-ul modului administrator (D4, F9), realizat împreună de Florian și Andrei; ecran planificat, care nu există încă în aplicație.*

### Pagina Statistici (dashboard)

> Responsabil: **Susai Florian** · D5 – versiune detaliată; D10 – planificat

Pagina este în `app/src/dashboard/` (`Dashboard.tsx` – pagina, `charts.ts` – opțiunile comune Chart.js, `stats.ts` – calculul statisticilor, `demoData.ts` – datele demonstrative) și nu cere cont.

- **Filtre:** tipul de loc (toate / biblioteci / cafenele / coworking) și criteriul (general sau unul din cele 5) se aplică indicatorilor, graficului pe tip, graficului pe săptămâni și Top 10. La „Media pe criteriu, pe tip” se arată doar tipul și criteriul alese; „General” arată toate criteriile. „Minim recenzii (Top 10)” se aplică doar clasamentului.
- **Indicatori:** locuri pe hartă, recenzii, studenți care au scris recenzii, media pe criteriul ales.
- **Top 10 locuri** pe criteriul ales (grafic cu bare orizontale; culoarea barei = tipul locului; butonul „Vezi ca tabel” arată aceleași date ca tabel, pentru accesibilitate).
- **Media pe criteriu, pe tip de loc** (bare grupate): compară bibliotecile, cafenelele și spațiile de coworking pe fiecare criteriu.
- **Recenzii pe săptămână** (grafic linie, o linie pe tip de loc, cu tooltip la hover); săptămânile încep luni la 00:00, ora Bucureștiului. Fereastra se termină în săptămâna curentă (după ceasul browserului), iar ultima săptămână este marcată ca fiind în curs. Pe datele demonstrative, fereastra rămâne fixă până la ultima recenzie fictivă (25 nov. 2026).
- **Compară un loc cu media tipului său** (bare): utilizatorul alege un loc și îi vede notele lângă media tipului.
- **Date reale / Date demonstrative:** comutatorul din dreapta sus. Datele reale vin din `stats:dashboard`; datele demonstrative sunt locurile reale cu recenziile fictive D6, calculate în browser cu **aceeași funcție** (`computeStats`) ca pe server, deci cifrele agregate sunt identice (156 de locuri, 670 de recenzii, media 3,32); diferă doar fereastra graficului pe săptămâni. Dacă datele demonstrative nu se încarcă, apar un mesaj de eroare și butonul „Încearcă din nou”. Dacă baza de date depășește limitele de citire, apare un avertisment că statisticile sunt parțiale (`truncated`). Când baza de date nu are recenzii, pagina afișează „Încă nu există recenzii” și propune datele demonstrative.
- Detalii de implementare: pagina Statistici (cu Chart.js) se încarcă separat, prin `React.lazy`, deci nu mai este în pachetul principal (chunk-ul Dashboard ≈ 184 kB; pachetul principal a scăzut de la 994,78 kB la 895,18 kB); culorile și etichetele tipurilor vin din `placeMeta.ts`, deci sunt aceleași ca pe hartă; graficele se desenează după `document.fonts.ready` (altfel etichetele lungi erau tăiate), iar numele lungi se scurtează după lățimea graficului; pe telefon (lățime de 390 px) graficele încap pe ecran.

*(planificat, D10)* Două grafice noi din check-in-uri: **ocuparea pe ore** (check-in-uri pe oră a zilei și pe zi a săptămânii, „ore de vârf”) și **cele mai pline locuri acum**; pentru proprietar, aceleași statistici filtrate pe locul lui (note în timp, check-in-uri pe ore), în „Locurile mele”.

# 🔀 Cazuri de utilizare și funcționalități

> Responsabil: **Susai Florian** (D1) · versiune detaliată

## Utilizatori

| Categorie | Descriere | Drepturi principale |
| --- | --- | --- |
| Vizitator | Utilizator neautentificat | Vizualizare hartă și locuri, filtrare, cel mai apropiat loc, detalii și recenzii, ocuparea „acum” *(planificat)*, dashboard, înregistrare, autentificare |
| Student | Utilizator autentificat (rol `student`) | Toate drepturile vizitatorului + adăugare recenzie cu rating pe criterii, gestionare favorite, check-in / check-out *(planificat)*, cerere de revendicare a unui loc *(planificat)* |
| Proprietar loc *(planificat)* | Student a cărui cerere de revendicare a fost aprobată (`places.ownerId`) | Toate drepturile studentului + editarea detaliilor locului propriu (program, descriere, site, anunț, „închis temporar”), răspuns la recenzii, statisticile locului propriu |
| Administrator | Utilizator autentificat cu rol `admin` | Toate drepturile studentului + adăugare, mutare, editare și ștergere locuri pe hartă *(interfața: planificat, F9)*, moderare recenzii *(planificat)*, aprobarea cererilor de proprietar *(planificat)*, import locuri noi din scraper *(planificat)* |

## Cazuri de utilizare

![04-cazuri-de-utilizare](diagrame/04-cazuri-de-utilizare.png)

Actorii sunt în relație de generalizare: studentul moștenește cazurile de utilizare ale vizitatorului, iar proprietarul și administratorul pe cele ale studentului. Cazurile studentului care scriu date (recenzie, favorite, check-in, revendicare) includ («include») autentificarea, așa cum arată diagrama. Cazurile proprietarului și ale administratorului cer și ele un cont, dar acest lucru rezultă din generalizarea față de student (cei doi moștenesc cazurile lui) și nu este desenat separat cu «include». Proprietarul nu are drepturile administratorului: poate modifica doar locul lui și nu poate șterge recenzii. Importul de locuri din scraper se face din consolă (`npx convex run`), nu din interfață.

**Scenarii principale**

| # | Actor | Scenariu |
| --- | --- | --- |
| S1 | Student | Deschide aplicația, permite accesul la locație, setează „liniște ≥ 4” și „prize ≥ 4” și găsește cea mai apropiată cafenea care respectă condițiile; vede distanța. |
| S2 | Student | După ce a învățat la o bibliotecă, o selectează pe hartă și lasă o recenzie cu notă pe fiecare criteriu și un comentariu. Mediile locului se actualizează imediat. |
| S3 | Student | Salvează câteva locuri preferate la favorite, ca să le regăsească rapid în pagina Favorite. |
| S4 | Administrator | Adaugă un spațiu de coworking nou deschis: apasă pe locul de pe hartă și completează numele, tipul, adresa și programul. |
| S5 | Administrator | Șterge o recenzie de tip spam de la un loc. |
| S6 | Vizitator | Deschide dashboard-ul și compară cele mai liniștite locuri, fără să aibă cont. |
| S7 | Student | Ajunge la o bibliotecă, face **check-in** și marchează că e „destul de liber” (4/5). Colegii văd pe hartă „3 studenți aici acum”; după 2 ore check-in-ul expiră singur. |
| S8 | Proprietar loc | Managerul unei cafenele **revendică** locul; după aprobarea administratorului, actualizează programul, publică anunțul „deschis până la 23:00 în sesiune” și răspunde unei recenzii. |
| S9 | Administrator | Primește un fișier nou de la scraper, îl importă (`importData:places`) și verifică cererile de revendicare în așteptare. |

Scenariile S2 (formularul de recenzie), S3 (favorite), S4 și S5 (modul admin, moderarea) au o parte din backend gata (`reviews:add`, `favorites:toggle`, `places:create|update|remove`), dar interfața lor este *(planificată)* (F5, F10, F9); pentru S5 lipsește și funcția API de ștergere a unei recenzii (`reviews:remove`, planificată). Scenariile S7–S9 sunt *(planificate)* în întregime.

**Lista funcționalităților propuse**

1. Înregistrare și autentificare cu username + parolă; roluri `student` / `admin`.
2. Afișarea locurilor de învățat din București pe hartă, cu simbol diferit pe tip (bibliotecă / cafenea / coworking) și legendă.
3. Panou de detalii pentru un loc: date generale, mediile pe cele 5 criterii; *(planificat)* lista recenziilor.
4. Adăugarea unei recenzii cu rating 1–5 pe criteriile aglomerare, prize, liniște, Wi-Fi, siguranța zonei, plus comentariu; recalcularea automată a mediilor (API-ul `reviews:add` există; formularul din interfață este *(planificat)*, F5).
5. Filtrarea locurilor după tip și praguri minime pe criterii (ex. „liniște ≥ 4 și prize ≥ 4”).
6. Găsirea celui mai apropiat loc de poziția utilizatorului (geolocalizare sau punct ales pe hartă), sortarea listei după distanță și *(planificat)* ruta pe jos până la loc.
7. Salvarea / eliminarea locurilor la favorite (API-ul `favorites:toggle` există; butonul și pagina Favorite sunt *(planificate)*, F10).
8. *(planificat, F9)* Administrarea locurilor direct pe hartă (adăugare, mutare, editare, ștergere) și moderarea recenziilor (funcțiile `places:create|update|remove` există; ștergerea unei recenzii nu are încă o funcție API).
9. Dashboard cu statistici despre locuri, ratinguri și recenzii.
10. Importul locurilor reale din OpenStreetMap (GeoJSON) și generarea datelor de test.
11. **Check-in / check-out** la un loc, verificat prin distanță; numărul de studenți prezenți acum, pe hartă și în detalii; eticheta „Vizită confirmată” pe recenzii.
12. **Proprietar loc:** cerere de revendicare, aprobată de administrator; editarea locului propriu, anunțuri, răspunsuri la recenzii, statisticile locului.
13. **Scraper** pentru locuri din surse deschise (OpenStreetMap, Overture Maps), cu deduplicare, în formatul GeoJSON existent.
14. Ocuparea pe ore în dashboard, din check-in-uri.

## Funcționalități

Prioritate: **Mare** = obligatoriu pentru demo (MVP), **Medie** = important, **Mică** = dacă rămâne timp. Funcționalitățile noi (check-in, proprietar, scraper) au prioritate medie: se fac după MVP.

| Modul | Funcționalitate | Task-uri | Responsabil | Prioritate |
| --- | --- | --- | --- | --- |
| Auth | Înregistrare cu username + parolă (Convex Auth) | B3 | Dobrin David Marius | Mare |
| Auth | Autentificare / delogare, sesiune JWT; paginile de login / înregistrare | B3, F8 | Dobrin David Marius, Rusu Andrei Alexandru | Mare |
| Auth | Roluri student / admin, verificare `requireAdmin` pe server, opțiunile de admin ascunse pentru studenți | B4, F8 | Dobrin David Marius, Rusu Andrei Alexandru | Mare |
| Bază de date | Schema Convex (users, places, reviews, favorites), indecși, reguli de integritate, diagrama ER | B1 | Dobrin David Marius | Mare |
| API | Funcții pentru locuri: listare, GeoJSON, filtrare, cel mai apropiat loc, CRUD admin | B5, B8, B9 | Dobrin David Marius | Mare |
| API | Funcții pentru recenzii (validare 1–5, recalcularea mediilor; moderare *(planificat)*) și favorite | B6, B7 | Dobrin David Marius | Mare |
| API | Testarea funcțiilor cu Postman | B12 | Dobrin David Marius | Medie |
| Hartă | Inițializarea hărții ArcGIS centrată pe București, afișarea locurilor în `GraphicsLayer` | F1, F2 | Rusu Andrei Alexandru | Mare |
| Hartă | Simboluri diferite pe tip de loc și legendă | F3 | Rusu Andrei Alexandru | Medie |
| Hartă | Panou de detalii la click pe un loc, cu mediile pe fiecare criteriu | F4 | Rusu Andrei Alexandru | Mare |
| Hartă | Filtre pe tip și criterii în bara laterală | F6 | Rusu Andrei Alexandru | Mare |
| Hartă | Cel mai apropiat loc: geolocalizare, marker poziție, sortare după distanță; ruta pe jos *(planificat)* | F7 | Rusu Andrei Alexandru | Mare |
| Recenzii | Formular de recenzie în panoul de detalii (stele 1–5 pe 5 criterii) *(planificat)* | F5 | Rusu Andrei Alexandru | Mare |
| Favorite | Buton favorit și pagina Favorite *(planificat)* | F10 | Rusu Andrei Alexandru | Medie |
| Admin | Adăugare / mutare / editare / ștergere loc direct pe hartă, moderare recenzii *(planificat)* | F9, B5, B6 | Rusu Andrei Alexandru, Dobrin David Marius | Mare |
| Interfață | Mesaje de eroare și de încărcare, aspect pe telefon | F11 | Rusu Andrei Alexandru | Medie |
| Date | Extragerea locurilor reale din OpenStreetMap în GeoJSON și importul în Convex | D3, B11 | Susai Florian, Dobrin David Marius | Mare |
| Date | Generarea și importul datelor de test (utilizatori, recenzii) | D6 | Susai Florian | Medie |
| Dashboard | Query-ul de statistici (`stats:dashboard`) | B10 | Dobrin David Marius | Medie |
| Dashboard | Pagina de statistici cu indicatori și grafice Chart.js | D5 | Susai Florian | Mare (element distinctiv) |
| Check-in | API check-in / check-out cu verificarea distanței, expirare automată, contor pe loc, ștergerea istoricului | B13 | Dobrin David Marius | Medie |
| Check-in | Butoanele de check-in / check-out, „N studenți aici acum”, insigna pe marker, „Vizită confirmată” | F12 | Rusu Andrei Alexandru | Medie |
| Proprietar | Cereri de revendicare, aprobare de către admin, `requirePlaceManager`, editarea locului propriu, răspuns la recenzii | B14 | Dobrin David Marius | Medie |
| Proprietar | „Revendică locul”, „Locurile mele”, lista de revendicări pentru admin | F13 | Rusu Andrei Alexandru | Medie |
| Date | Scraper multi-sursă (OpenStreetMap + Overture Maps) în formatul GeoJSON existent, extinderea importului | D9 | Susai Florian | Medie |
| Dashboard | Ocuparea pe ore din check-in-uri, statisticile locului pentru proprietar | D10 | Susai Florian | Mică |

# 🏗️ Modelarea procesului

> Responsabil: **Susai Florian** (D1) · versiune detaliată

Am modelat patru fluxuri. Toate corespund cazurilor de utilizare de mai sus și componentelor din arhitectură (interfața web cu harta ArcGIS, funcțiile Convex, baza de date). Culoarele (swimlanes) separă ce face utilizatorul de ce face sistemul (browser + server).

**1. Adăugarea unei recenzii** (cazul „Adăugare recenzie”, scenariul S2; backend-ul `reviews:add` există, formularul din interfață este *(planificat)*, F5) – funcționalitatea centrală a aplicației: din ea rezultă mediile pe criterii folosite la filtrare, la afișarea detaliilor și în dashboard.

![05-activitate-adaugare-recenzie](diagrame/05-activitate-adaugare-recenzie.png)

Ce surprinde diagrama:

- **decizie de acces:** utilizatorul neautentificat primește mesajul „Neautentificat” și panoul de autentificare;
- **repetare cu scenariu de eroare:** notele sunt validate pe server (întregi 1–5); la date invalide formularul rămâne completat și apare „Rating invalid”, până la date valide;
- **eroare de concurență:** dacă locul a fost șters între timp de administrator, apare „Loc inexistent”;
- **un singur rezultat per utilizator:** recenzia nouă o înlocuiește pe cea veche a aceluiași utilizator la același loc;
- **activități paralele:** după salvare, panoul de detalii, markerul de pe hartă și dashboard-ul se actualizează în paralel, prin query-urile reactive Convex.

**2. Găsirea celui mai apropiat loc** (cazurile „Cel mai apropiat loc” și „Filtrare”, scenariul S1).

![06-activitate-cel-mai-apropiat-loc](diagrame/06-activitate-cel-mai-apropiat-loc.png)

Ce surprinde diagrama:

- **scenariu alternativ:** dacă accesul la locație este refuzat, utilizatorul își alege poziția printr-un click pe hartă (așa cum funcționează aplicația acum: „sau alege un punct pe hartă”); dacă renunță, lista rămâne sortată după notă;
- **filtrele active** (tip și note minime) se aplică înainte de calculul distanțelor;
- **activități paralele:** sortarea listei și marcarea pe hartă a celui mai apropiat loc;
- **scenariu „fără rezultate”:** mesajul „Niciun loc nu se potrivește filtrelor” și butonul de resetare a filtrelor.

**3. Check-in la un loc** (cazul „Check-in / check-out”, scenariul S7) – planificat: B13, F12.

![08-activitate-check-in](diagrame/08-activitate-check-in.png)

Ce surprinde diagrama:

- **două condiții de acces:** autentificarea și permisiunea de localizare;
- **verificarea spațială pe server:** distanța Haversine dintre poziția trimisă și loc trebuie să fie de cel mult 150 m; altfel „Ești prea departe de loc pentru check-in”;
- **regula „un singur check-in activ”:** un check-in nou îl închide pe cel anterior;
- **confidențialitate:** se salvează doar locul, ora și distanța, nu coordonatele utilizatorului;
- **două finaluri ale check-in-ului:** check-out manual sau expirarea automată după 2 ore (funcție programată);
- **activități paralele:** numărul de studenți prezenți se actualizează pe hartă și în dashboard.

**4. Revendicarea unui loc de către proprietar** (cazurile „Revendicare loc” și „Aprobare revendicări”, scenariul S8) – planificat: B14, F13.

![09-activitate-revendicare-loc](diagrame/09-activitate-revendicare-loc.png)

Ce surprinde diagrama:

- **trei actori:** proprietarul trimite cererea, sistemul o înregistrează, administratorul decide;
- **verificări înainte de cerere:** locul nu are deja proprietar și nu există o cerere în așteptare;
- **verificare manuală:** administratorul confirmă dovada (site oficial, telefon) înainte de aprobare; decizia este salvată (`decidedBy`, `decidedAt`), iar respingerea are un motiv;
- **activități paralele după aprobare:** editarea locului, răspunsul la recenzii și statisticile locului.

# 🛠️ Tehnologii

> Responsabili: **Rusu Andrei Alexandru** (tehnologii frontend) și **Dobrin David Marius** (backend) · versiune inițială, se detaliază după implementare

Aplicația este o aplicație web scrisă integral în **TypeScript**: frontend React cu hartă ArcGIS și backend serverless Convex. Codul este păstrat în GitHub, task-urile sunt urmărite în Trello, iar documentația în Docmost.

## Generale

- **ArcGIS Maps SDK for JavaScript** (`@arcgis/core` 5.x) – harta, straturile grafice, simbolurile, calculul distanțelor geodezice; harta de bază este ArcGIS Online (`arcgis/light-gray`, doar cu cheie API) sau OpenStreetMap (fără cheie).
- **React 19 + TypeScript**, construit cu **Vite** – interfața cu utilizatorul.
- **Convex** – bază de date în cloud, funcții server (query / mutation), funcții programate (scheduler / cron), actualizări în timp real prin WebSocket.
- **Convex Auth** (`@convex-dev/auth`) – autentificare cu username + parolă și sesiuni.
- **Chart.js** – graficele din dashboard.
- **Geolocation API** (browser) – poziția utilizatorului (cel mai apropiat loc, check-in).
- **OpenStreetMap** (prin Overpass API) și **Overture Maps Places** – sursele locurilor reale din București, aduse în GeoJSON de scripturi Node.js (scraper-ul).
- Instrumente: Git / GitHub, Trello, Docmost, PlantUML pentru diagrame, oxlint, Postman.

## Specifice

- Harta: `Map` + `MapView` din `@arcgis/core` (modulele `@arcgis/core/Map`, `@arcgis/core/views/MapView`), cu basemap-ul `arcgis/light-gray` când există cheia `VITE_ARCGIS_API_KEY` (configurată prin `esriConfig.apiKey`), altfel cu basemap-ul `osm`. Cu basemap-ul Esri (cu cheie) harta afișează atribuirea „© OpenStreetMap contributors”; basemap-ul OSM o afișează deja.
- Markerele locurilor: `GraphicsLayer` populat din rezultatul query-ului `places:filter`, câte un `Graphic` cu `Point` și `PictureMarkerSymbol` diferit pe tip; un al doilea `GraphicsLayer` pentru poziția utilizatorului.
- Încadrarea rezultatelor pe hartă: geometrie `Multipoint` și `view.goTo()`.
- Detaliile locului: panou React deschis la click pe hartă (`view.hitTest`) sau pe lista din bara laterală; *(planificat, F4)* recenziile se încarcă reactiv din `reviews:byPlace`.
- Filtrarea: query-ul Convex `places:filter` (tip + praguri minime pe `avgRatings`), reapelat automat la schimbarea filtrelor.
- Cel mai apropiat loc: `navigator.geolocation.getCurrentPosition` + `geodeticDistanceOperator` din `@arcgis/core/geometry/operators`; pe server, `places:nearest` cu formula Haversine (Convex nu oferă interogări geospațiale în baza de date însăși; există componenta separată `@convex-dev/geospatial`, pe care proiectul nu o folosește).
- *(planificat, F9)* Administrarea locurilor: click pe hartă pentru coordonate, formular pentru atribute, mutațiile `places:create|update|remove` cu verificarea rolului pe server.
- Stocarea utilizatorilor și a parolelor: Convex Auth (hash-ul parolei și token-ul JWT sunt gestionate de bibliotecă, nu de aplicație).
- Recalcularea mediilor: în mutația `reviews:add`, în aceeași tranzacție cu salvarea recenziei.
- Importul datelor: scriptul `scripts/osm-to-geojson.mjs` (Node.js) transformă rezultatul Overpass în GeoJSON, apoi `npx convex run importData:places` îl încarcă în tabela `places`; `scripts/generate-test-data.mjs` + `importData:testData` pentru recenziile de test.
- Dashboard: query-ul `stats:dashboard` + grafice Chart.js (bare și linie) în componenta `dashboard/Dashboard.tsx`; aceeași funcție `computeStats` pe server și pentru datele demonstrative.
- *(planificat)* Check-in: verificarea distanței cu Haversine pe server (aceeași formulă ca în `places:nearest`), expirarea cu `ctx.scheduler.runAt(expiresAt, …)`; în client, insigna cu numărul de studenți pe marker (simbol text peste `PictureMarkerSymbol`).
- *(planificat)* Proprietar loc: funcția de autorizare `requirePlaceManager`, folosită de `places:updateByOwner` și `reviews:reply`.
- *(planificat)* Scraper: `scripts/scrape-places.mjs` (Node.js) + CLI-ul `overturemaps` (Python) sau DuckDB pentru fișierele GeoParquet Overture; deduplicarea folosește aceeași distanță Haversine ca restul aplicației.
