# Documentație funcțională și tehnică

# 🧩 Arhitectura generală a aplicației

> Responsabili: **Dobrin David Marius** (backend, B2) și **Rusu Andrei Alexandru** (frontend, F1) · versiune detaliată

## Diagramă arhitectură / schemă bloc

![01-arhitectura](diagrame/01-arhitectura.png)

Aplicația este o aplicație web de tip SPA (Single Page Application). Clientul este scris în **React + TypeScript** (construit cu Vite) și afișează harta cu **ArcGIS Maps SDK for JavaScript**. Backend-ul, baza de date și autentificarea sunt asigurate de **Convex**: funcții server scrise în TypeScript (query / mutation), apelate din client printr-o conexiune WebSocket. Query-urile sunt reactive: când se adaugă o recenzie, se modifică un loc sau cineva face check-in, harta, detaliile locului și dashboard-ul se actualizează automat, fără reîncărcarea paginii. Locurile sunt adunate de un scraper Node.js rulat de echipă, nu de browser (`scripts/scrape-places.mjs`: OpenStreetMap + Overture Maps, cu deduplicare și curatoriere), într-un fișier GeoJSON importat apoi în baza de date cu `importData:places`.

Fluxul principal:

1. Utilizatorul deschide aplicația; clientul încarcă (leneș, într-un chunk separat) harta de bază, centrată pe București: `arcgis/light-gray` din ArcGIS Online dacă există cheia `VITE_ARCGIS_API_KEY` (în `app/.env.local`), altfel harta OpenStreetMap.
2. Clientul cere lista de locuri de la Convex și le desenează pe hartă într-un `GraphicsLayer`, cu simbol diferit pe tip (bibliotecă / cafenea / coworking); locurile închise definitiv sunt gri, cele favorite au contur auriu, iar markerul arată câți studenți sunt acolo acum.
3. La click pe un loc se deschide panoul de detalii: mediile pe criterii, recenziile (`reviews:byPlace`), ocuparea „acum” (`checkins:placeNow`), butoanele de favorit, check-in, propunere de modificare, revendicare și traseul.
4. Pentru „cel mai apropiat loc”, clientul ia poziția din Geolocation API și calculează distanța geodezică până la fiecare loc rămas după filtre (operatorul `geodeticDistanceOperator` din ArcGIS; pe server există și varianta Haversine în `places:nearest`). Traseul pe jos sau cu mașina (F7) vine din serviciul de rutare ArcGIS.
5. Operațiile care scriu date trec prin Convex Auth; rolul de administrator și dreptul proprietarului sunt verificate pe server (`requireAdmin`, `requirePlaceManager`), iar erorile sunt `ConvexError` cu mesaj în română.
6. **Check-in:** clientul trimite poziția curentă; serverul verifică distanța până la loc (≤ 150 m), salvează check-in-ul (fără coordonate, doar distanța) și crește `places.checkInsNow`; o funcție programată (`ctx.scheduler.runAt`) îl închide după 2 ore, iar un cron la 10 minute închide ce a scăpat. **Check-in automat** (opțional): browserul urmărește poziția și cheamă aceleași funcții (vezi mai jos).
7. **Proprietar loc:** cererea de revendicare este aprobată de administrator; apoi serverul permite proprietarului să editeze doar locul lui (`requirePlaceManager`).
8. **Cereri de modificare:** orice utilizator autentificat propune corecturi (inclusiv mutarea pinului); se aplică abia după aprobarea administratorului.
9. **Scraper:** `scrape-places.mjs` descarcă locurile din OSM (Overpass) și Overture Maps (DuckDB pe S3), le aduce la formatul GeoJSON existent, elimină duplicatele și aplică curatoriera manuală; `npx convex run importData:places` adaugă în baza de date doar locurile noi.

## Structurarea datelor

> Responsabil: **Dobrin David Marius** (B1, B11, B13, B14) · versiune detaliată. Subsecțiunea „Datele GIS”: **Susai Florian** (D3, D6, D9, D10).

Datele sunt stocate în baza de date **Convex**, o bază de date document-relațională. Schema este definită în `app/convex/schema.ts` și este validată la fiecare scriere. Legăturile dintre tabele (echivalentul cheilor străine) sunt câmpuri de tip `v.id("tabel")`, verificate de Convex. Username-ul și hash-ul parolei sunt păstrate în tabelele interne ale componentei Convex Auth, nu în tabelele aplicației.

Pe lângă baza de date se folosesc fișiere:

- `app/public/data/study-places.geojson` – **GeoJSON** (FeatureCollection de puncte, coordonate WGS84) cu **197 de locuri** din București (53 de biblioteci, 133 de cafenele, 11 spații de coworking), din trei surse: OpenStreetMap (143), lista echipei (13) și Overture Maps (41). Fiecare feature are proprietățile `name`, `type`, `address`, `openingHours`, `description`, `website`, `source`, `sourceId` și, pentru locurile din OSM sau din lista echipei, `osmId`. Fișierul este importat în tabela `places` prin mutația internă `importData:places`.
- `app/data/test-data.json` – **JSON** cu 46 de utilizatori, 670 de recenzii și 1927 de check-in-uri **fictive** (generat de `scripts/generate-test-data.mjs`), încărcat prin `importData:testData`, pentru ca dashboard-ul și filtrele să aibă date realiste.
- `app/data/overture-curation.json` (curatoriere manuală) și `app/data/overture-review.json` (candidați Overture trimiși la verificare manuală), folosite doar de scraper.

**Tabele** (diagrama ER mai jos)

| Tabel | Conținut | Câmpuri | Relații / indecși |
| --- | --- | --- | --- |
| users | Conturile aplicației | `role` (`student` / `admin`; „proprietar” nu e rol, rezultă din `places.ownerId`), `testUsername` (doar utilizatorii fictivi, prefix `test_`), `autoCheckIn` (check-in automat activat, implicit fals) | index `by_testUsername` |
| places | Locurile de învățat | `name`, `type` (`library` / `cafe` / `coworking`), `address`, `lat`, `lng`, `description`, `openingHours`, `avgRatings` (5 medii), `reviewCount`; `osmId`; `source` (`osm` / `overture` / `manual` / `admin`), `sourceId` (ex. `overture/<id>`), `website`; `ownerId`, `announcement`, `temporarilyClosed`; `permanentlyClosed`; `checkInsNow` (contorul check-in-urilor active; lipsă = 0) | `ownerId` → users; index `by_type`, `by_osmId`, `by_sourceId`, `by_owner` |
| reviews | Recenziile cu rating pe criterii | `placeId`, `userId`, `ratings` { `crowdedness`, `outlets`, `quietness`, `wifi`, `safety` } (1–5), `comment`, `createdAt`, `verifiedVisit` (autorul avea check-in la loc la scriere), `ownerReply`, `ownerReplyAt` | `placeId` → places, `userId` → users; index `by_place`, `by_user`, `by_place_and_user` |
| favorites | Locurile salvate de fiecare utilizator | `userId`, `placeId`, `createdAt` | index `by_user`, `by_place`, `by_user_and_place` |
| checkIns | Check-in-urile | `userId`, `placeId`, `createdAt`, `expiresAt` (= `createdAt` + 2 h), `endedAt` (lipsă = activ; setat la check-out manual, automat sau expirare), `crowdNow` (1–5, opțional), `distanceM`, `auto` (făcut de check-in-ul automat). Coordonatele utilizatorului **nu** se salvează. | `userId` → users, `placeId` → places; index `by_user`, `by_user_and_endedAt`, `by_user_and_place`, `by_place`, `by_createdAt`, `by_endedAt_and_expiresAt` |
| ownerClaims | Cereri de revendicare a unui loc | `userId`, `placeId`, `message`, `status` (`pending` / `approved` / `rejected`), `createdAt`, `decidedBy`, `decidedAt`, `reason` | index `by_status`, `by_place`, `by_place_and_status`, `by_user` |
| placeEditRequests | Cereri de modificare a unui loc | `userId`, `placeId`, `changes` (doar câmpurile propuse: `name`, `type`, `address`, `lat` + `lng`, `description`, `openingHours`, `website`), `message`, `status`, `createdAt`, `decidedBy`, `decidedAt`, `reason`, `before` (valorile vechi ale câmpurilor schimbate, scrise la aprobare) | index `by_status`, `by_place`, `by_place_and_user_and_status`, `by_user` |

Relații: un utilizator are mai multe recenzii, favorite, check-in-uri, cereri de revendicare și cereri de modificare; un loc are mai multe recenzii și check-in-uri și apare la favoritele mai multor utilizatori (relație N–M între `users` și `places` prin `favorites`); un loc are cel mult un proprietar, iar un proprietar poate avea mai multe locuri.

Reguli de integritate (toate verificate pe server, cu teste în `app/convex/*.test.ts`):

- ratingurile sunt numere întregi între 1 și 5 pentru fiecare din cele 5 criterii;
- un utilizator are cel mult o recenzie pe loc (index `by_place_and_user`; o recenzie nouă o înlocuiește pe cea veche, păstrând răspunsul proprietarului), iar o pereche (utilizator, loc) apare o singură dată în favorite;
- `places.avgRatings` și `reviewCount` se recalculează în aceeași mutație care salvează sau șterge recenzia (tranzacție atomică), citind **toate** recenziile locului, fără limita de 1000 (BUG-03);
- ștergerea unui loc îl șterge imediat, apoi funcția internă `places:cleanupOrphans` șterge în fundal, în loturi de 200 și reprogramându-se singură, recenziile, favoritele, check-in-urile, revendicările și cererile de modificare (BUG-02);
- un utilizator are cel mult un check-in activ; un check-in nou îl închide pe cel vechi; `places.checkInsNow` se modifică în aceeași mutație cu check-in-ul și nu scade sub 0;
- un loc are cel mult o cerere de revendicare `pending`, iar un utilizator cel mult o cerere de modificare `pending` pe loc; un loc cu proprietar nu mai poate fi revendicat;
- proprietarul nu poate șterge sau modifica recenzii și note, doar poate răspunde la ele.

![02-baza-de-date](diagrame/02-baza-de-date.png)

### Datele GIS: format, surse și date de test

> Responsabil: **Susai Florian** · D3, D6, D9 și D10 – versiune detaliată

**Setul inițial (D3).** Primul set al fișierului `app/public/data/study-places.geojson` a fost generat de `app/scripts/osm-to-geojson.mjs` din OpenStreetMap, prin Overpass API: **156 de locuri** (32 de biblioteci, 115 cafenele, 9 spații de coworking): **143** din selecția automată OpenStreetMap (date OSM din 25 noiembrie 2026) și **13** din lista echipei (`app/data/manual-places.json`, descrisă mai jos). Interogarea ia, din zona administrativă București (`admin_level=4`), toate elementele (noduri, căi, relații – cu centrul calculat) cu `amenity=library`, `amenity=coworking_space`, `office=coworking` și `amenity=cafe`. Scriptul încearcă pe rând patru servere Overpass publice, cu reîncercare, fiindcă sunt des ocupate.

Scraper-ul multi-sursă (D9, mai jos) a adăugat apoi 41 de locuri din Overture Maps, deci fișierul are acum **197 de locuri** (53 de biblioteci, 133 de cafenele, 11 spații de coworking). Regulile de curățare de mai jos se aplică părții OpenStreetMap.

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
- **Mecanismul.** `manual-places.json` are două liste, `places` (locurile noi) și `overrides` (corecturi la locuri OSM existente); câmpurile `status` și `note` sunt doar informative și nu ajung în GeoJSON. `osm-to-geojson.mjs` aplică lista automat după descărcare; `--no-manual` o dezactivează, iar `--manual <fișier>` alege alt fișier. `app/scripts/add-manual-places.mjs` o aplică peste GeoJSON-ul existent, fără rețea, și poate fi rulat de oricâte ori cu același rezultat (scoate întâi locurile din `metadata.manualOsmIds`, apoi le adaugă din nou). `generate-test-data.mjs` ignoră locurile manuale și pe cele din Overture, deci utilizatorii și recenziile din `test-data.json` nu s-au schimbat.

**Protecții ale scriptului.** `osm-to-geojson.mjs` refuză să scrie fișierul (cod de ieșire 1, fișierul rămâne neatins) dacă răspunsul Overpass are un `remark` de eroare, dacă are sub 100 de locuri (`--min N` schimbă pragul) sau sub 80% din locurile OSM existente; `--force` ignoră ambele praguri. Literele cu sedilă (forma veche a lui s și t cu cedilă, des întâlnită în datele OSM) sunt normalizate la ș/ț, cu virgulă, iar funcțiile scriptului sunt exportate, ca să poată fi refolosite în scraper (D9).

**Formatul GeoJSON** este contractul dintre date, import și hartă; orice sursă nouă (inclusiv scraper-ul) trebuie să producă exact acest format:

| Element | Conținut |
| --- | --- |
| `type`, `name` | `FeatureCollection`, `studyspots-bucuresti` |
| `metadata` | `source`, `attribution` (OSM și Overture), `license`, `osmTimestamp`, `selection` (regula pentru cafenele), `counts` (pe tip: 53 / 133 / 11), `manual` (13), `manualSource`, `manualOsmIds`, `sources` (lista surselor cu nume, atribuire, licență, versiune), `sourceCounts` (143 OSM, 13 manual, 41 Overture) și `overture` (raportul ultimei rulări) |
| `geometry` | `Point`, coordonate `[lng, lat]` în WGS84, rotunjite la 6 zecimale |
| `properties.osmId` | `node/…`, `way/…`, `relation/…` sau `manual/<slug>` (locurile manuale fără element OSM); lipsește la locurile din Overture. Cheie de deduplicare la import |
| `properties.source`, `properties.sourceId` | `osm` / `manual` / `overture` și identificatorul din sursă (ex. `overture/<id>`): a doua cheie de deduplicare |
| `properties.permanentlyClosed` | `true` pentru locurile închise definitiv (rămân în fișier, dar nu intră la „cel mai apropiat”) |
| `properties.name`, `properties.type` | numele; `library` / `cafe` / `coworking` |
| `properties.address`, `properties.addressApprox` | strada și numărul; `true` dacă adresa vine din reverse geocoding sau poziția este interpolată |
| `properties.openingHours` | sintaxa OSM `opening_hours` (ex. `Mo-Fr 08:00-20:00`) sau text gol |
| `properties.description` | textul generat din etichete |
| `properties.website`, `properties.internetAccess`, `properties.wheelchair` | din etichetele OSM, sau `null` |

Fișierul are câte un feature pe linie, ca diff-urile din git să fie mici. Importul (`importData:places`) folosește `name`, `type`, `address`, `openingHours`, `description`, coordonatele și `osmId`; rulat de mai multe ori nu creează duplicate: întoarce `{ added, updated, skipped }`; pe o BD goală, `added` este 197, iar a doua rulare dă `{ added: 0, updated: 0, skipped: 197 }`. Pentru un loc existent importul completează doar adresa (dacă noua adresă o prelungește pe cea veche) și câmpurile de sursă care lipsesc, ca să nu suprascrie modificările făcute de administrator sau de proprietari. Licențele sunt în `metadata` și în README: ODbL 1.0 pentru OSM, CDLA-Permissive-2.0 pentru tema `places` din Overture.

**Scraper-ul multi-sursă (D9).** Scriptul `app/scripts/scrape-places.mjs` adună locurile din mai multe surse deschise și scrie **același fișier, în același format**, astfel încât harta, panoul de detalii și importul funcționează fără modificări. Rezultatul actual: **197 de locuri** (53 de biblioteci, 133 de cafenele, 11 spații de coworking): 143 din OpenStreetMap, 13 din lista echipei și 41 noi din Overture Maps (21 de biblioteci, 18 cafenele, 2 coworking).

Pașii (în ordinea din script):

1. **OpenStreetMap** (sursa principală): aceeași interogare Overpass și aceleași reguli de curățare ca la D3 (funcțiile din `osm-to-geojson.mjs` sunt refolosite), apoi lista echipei (`data/manual-places.json`). Cu `--base`, OSM este luat din GeoJSON-ul existent (fără rețea pentru OSM); cu `--osm-in raw.json`, dintr-un răspuns Overpass salvat.
2. **Overture Maps Places** (a doua sursă), release-ul **2026-11-18.0**: locurile din dreptunghiul Bucureștiului (25,96–26,25 E și 44,33–44,55 N) cu categoriile `library`, `cafe` / `coffee_shop` și `coworking_space`, cu scor de încredere ≥ 0,7 și fără cele marcate închise (definitiv sau temporar). Datele se citesc cu **DuckDB** direct din fișierele GeoParquet publice de pe S3 (cere Python și pachetul `duckdb`: `pip install duckdb`; `--python <cale>` alege interpretorul) sau dintr-un export salvat (`--overture-in`, fără rețea și fără DuckDB).
3. **Normalizare** la formatul existent: tipul (din categorie), numele (normalizat; numele scrise cu majuscule se aduc la forma „Ted's Coffee Co.”), adresa (prima adresă din sursă), site-ul (primul din `websites`). `openingHours` rămâne gol când sursa nu îl are.
4. **Deduplicare între surse:** același tip, nume asemănător (comparat fără diacritice, majuscule și cuvinte generice) și distanță sub 75 m (200 m pentru biblioteci) înseamnă același loc. OSM și lista echipei au prioritate; Overture completează doar adresa sau site-ul care lipsesc (`filledFromOverture`).
5. **Regula „potrivit pentru studiu”:** bibliotecile și spațiile de coworking noi din Overture intră dacă numele arată a bibliotecă / coworking (categoria Overture conține și birouri, edituri, instituții); cafenelele noi intră doar dacă sunt din lanțurile cunoscute (`STUDY_CHAINS`); restul merg în `data/overture-review.json`, de verificat manual.
6. **Curatoriere** (`data/overture-curation.json`, făcută de mână de echipă și reaplicată la fiecare rulare, deci nu se pierde la regenerare): `exclude` = locuri Overture care nu intră (duplicate ale unor locuri OSM sau puncte greșite; ajung în `overture-review.json` cu motivul) și `overrides` = nume sau adrese corectate (aplicate înainte de deduplicare). Fișierul are 16 intrări de excludere și 6 corecturi.
7. **Metadata:** lista surselor (nume, atribuire, licență, versiune), `counts` pe tip și `sourceCounts` pe sursă, plus raportul Overture.
8. **Protecție:** scriptul nu scrie fișierul dacă locurile OSM + din lista echipei scad sub 80% față de fișierul existent (`--force` ignoră pragul).

Cifre (release-ul 2026-11-18.0): 877 de rânduri Overture în dreptunghi, 817 după filtrele de încredere și de stare; 106 duplicate unite cu locuri OSM / din lista echipei (1 duplicat între locuri Overture), 52 de câmpuri (adresă, site) completate din Overture; **41 de locuri noi adăugate**; **669 de candidați trimiși la verificare manuală** (636 de cafenele fără informații Wi-Fi și din afara lanțurilor, 20 de „biblioteci” al căror nume nu arată a bibliotecă, 2 coworking, 11 excluși prin curatoriere în această rulare).

Fiecare feature primește `source` (`osm` / `manual` / `overture`) și `sourceId` (ex. `overture/<id>`); locurile din Overture **nu** au `osmId`. Locurile închise definitiv (Acuarela, AYO Café, Bob George) au `permanentlyClosed: true`, iar importul le păstrează pe hartă (pin gri) dar nu le dă la „cel mai apropiat” și nu primesc check-in. Rularea este idempotentă: locurile Overture se reiau de la zero la fiecare rulare.

**Reîmprospătarea datelor** (din `app/`):

```powershell
node scripts/scrape-places.mjs            # OSM (Overpass) + Overture (DuckDB, S3) -> public/data/study-places.geojson
node scripts/scrape-places.mjs --base     # OSM din fișierul existent, doar Overture reîmprospătat
node scripts/generate-test-data.mjs       # abia apoi, dacă s-au schimbat locurile OSM (recenziile referă osmId)
npx convex dev                            # repornit: fișierele sunt incluse în funcția de import la deploy
npx convex run importData:places          # { added, updated, skipped }, fără duplicate
```

**Importul.** `importData:places` deduplică după `osmId` **sau** `sourceId` (indexul `by_sourceId`). Pentru un loc existent nu suprascrie nimic: completează adresa doar dacă noua adresă o prelungește pe cea din BD (ex. „Strada X” → „Strada X 22”, ca să nu atingă o adresă schimbată de un admin) și setează `source`, `sourceId`, `website`, `permanentlyClosed` doar dacă lipsesc. Răspunsul este `{ added, updated, skipped }`; a doua rulare consecutivă dă `added: 0, updated: 0` (testat în `importData.test.ts`).

**Licențe și atribuire.** OpenStreetMap: ODbL 1.0 („© OpenStreetMap contributors”). Overture Maps: „© Overture Maps Foundation”; scriptul declară pentru tema `places` licența CDLA-Permissive-2.0, iar alte teme Overture au alte licențe (de exemplu ODbL), de aceea folosim doar tema `places` și verificăm termenii la fiecare release nou. Sursele, atribuirile și licențele sunt scrise în `metadata` din GeoJSON și în README.

Google Maps nu este folosit: termenii Google Maps Platform interzic scraping-ul, stocarea conținutului Places (cu excepția identificatorului `place_id`) și afișarea lui pe o hartă care nu este Google (vezi Introducere → Studiu de piață).

**Ce rămâne pe echipă:** verificarea pe teren a celor 41 de locuri din Overture (existența, adresa, tipul) și parcurgerea listei `overture-review.json`; până atunci locurile Overture sunt marcate `source: "overture"` și pot fi corectate de admin sau prin cereri de modificare.

**Date de test (D6, D10).** `app/scripts/generate-test-data.mjs` scrie `app/data/test-data.json`: **46 de utilizatori fictivi** (cu prefixul `test_`, nu se pot autentifica), **670 de recenzii fictive** pentru 138 de locuri și **1927 de check-in-uri fictive**. Generarea este deterministă (generator pseudo-aleator mulberry32, sămânța 2026): la fiecare rulare rezultă aceleași date. Notele urmează un profil pe tip de loc (de exemplu liniștea ≈ 4,5 la biblioteci, prizele ≈ 2,4 la cafenele, Wi-Fi-ul ≈ 4,6 la coworking), cu variație aleatoare, rotunjite la întregi între 1 și 5; datele recenziilor sunt între 28 septembrie și 25 noiembrie 2026 (începutul semestrului). Se respectă regulile din baza de date: o recenzie per utilizator per loc, note întregi 1–5. Check-in-urile folosesc un generator separat (sămânța + 1), ca utilizatorii și recenziile să rămână identice cu cele generate înainte; au vârfuri realiste pe ore (10–14 și 16–20), sunt mai multe în zilele de lucru și în sesiune, și sunt toate **încheiate** (au `endedAt`), deci „acum” rămâne real. Importul: `npx convex run importData:testData` (traduce `osmId` în `Id<places>` și username-ul în `Id<users>`, apoi recalculează mediile; **idempotent**: a doua rulare nu adaugă nimic). `importData:testData` validează tot fișierul înainte de orice scriere (note întregi 1–5, exact cele 5 criterii, comentariu de cel mult 2000 de caractere, check-in-uri încheiate cu interval valid), iar `importData:clearTestData` șterge toți utilizatorii fictivi din BD (cei cu `testUsername`), împreună cu recenziile, favoritele și check-in-urile lor, și recalculează mediile. Locurile din lista echipei și cele din Overture nu primesc recenzii de test.

## Structurarea interfețelor aplicațiilor

> Responsabil: **Dobrin David Marius** (B3–B10, B12–B14) · versiune detaliată

**Tip de API:** funcții Convex (RPC tipizat), apelate din frontend prin clientul `convex/react` peste **WebSocket**. Query-urile sunt reactive (abonare: rezultatul se retrimite automat la orice modificare a datelor), mutațiile rulează ca tranzacții atomice. Pentru testare externă (Postman / curl) Convex expune și un API **HTTP**:

- query: `POST https://<deployment>.convex.cloud/api/query`, corp `{"path":"places:list","args":{},"format":"json"}`;
- mutation: `POST https://<deployment>.convex.cloud/api/mutation`, cu header `Authorization: Bearer <token>` pentru funcțiile care cer autentificare (tokenul de acces expiră după 60 de secunde).

Colecția Postman (B12, `app/postman/`) acoperă acest API: 129 de cereri, 211 de aserțiuni, 0 picate (Postman CLI 1.87.0), auto-curățătoare; se rulează cu `app/postman/run.sh`.

**Format date:** JSON; lista locurilor este disponibilă și ca **GeoJSON** (`places:listGeoJson`), compatibil direct cu ArcGIS.

**Autentificare:** Convex Auth, metoda username + parolă; sesiunea folosește un token JWT emis de Convex. Parolele sunt păstrate doar ca hash, de Convex Auth (minimum 10 caractere, parolele comune sunt refuzate de bibliotecă). Înregistrarea trece prin funcția proprie `auth:signUpWithUsernamePassword`, care aplică politica de username (BUG-19) înainte de logica bibliotecii: 3–30 de caractere, doar litere latine, cifre, `.`, `_`, `-`; prefixul `test_` este rezervat utilizatorilor fictivi. Erorile se întorc în forma bibliotecii (`USERNAME_TOO_SHORT`, `USERNAME_TOO_LONG`, `USERNAME_HAS_INVALID_CHARACTERS`, `USERNAME_TAKEN`). Mutația nevalidată a bibliotecii nu este exportată, deci nu poate fi apelată din client.

**Autorizare:** rolul se citește pe server. `requireUser` (autentificat), `requireAdmin` (rol `admin`) și `requirePlaceManager(ctx, placeId)` (administratorul sau utilizatorul din `places.ownerId`) sunt în `users.ts`. Rolul rămâne `student`, iar „proprietar” rezultă din locurile deținute, deci un student poate fi și proprietar. Funcțiile interne (`internalMutation`) nu pot fi apelate din client.

**Erori:** toate erorile pentru utilizator se aruncă cu `ConvexError(mesaj)` (funcția `fail` din `errors.ts`, BUG-10): mesajul în română ajunge la client în `error.data`, fără stack și fără căi de fișiere, inclusiv pe un deployment de producție. Interfața le afișează cu `errorMessage` (`src/errors.ts`). Argumentele de tip greșit sunt respinse de validatorii Convex (`v.id("places")`, `v.number()` etc.).

**Limitele câmpurilor unui loc** (`placeFields.ts`, comune pentru `places:create`, `places:update`, `places:updateByOwner` și cererile de modificare): nume ≤ 120 de caractere și nevid; adresă ≤ 200; descriere ≤ 2000; program ≤ 200; site ≤ 300 și, dacă nu e gol, începe cu `http://` sau `https://`; anunț ≤ 500. Textele se taie la capete (trim). Poziția cere ambele coordonate și trebuie să fie în dreptunghiul Bucureștiului (44,3–44,6 N; 25,9–26,35 E; `geo.ts`), altfel „Locul trebuie să fie în București”; coordonate nefinite sau în afara WGS84: „Coordonate invalide”. Alte limite: comentariu de recenzie ≤ 2000, răspunsul proprietarului ≤ 1000, mesajul de revendicare 10–1000, mesajul unei cereri de modificare ≤ 1000, motivul unei decizii ≤ 500.

### Funcțiile publice (query / mutation)

**Autentificare și utilizatori** (`auth.ts`, `users.ts`)

| Funcție | Tip | Acces | Argumente | Răspuns / erori |
| --- | --- | --- | --- | --- |
| `auth:signUpWithUsernamePassword` | mutation | public | `username`, `password` | `{ status, tokens… }` sau `{ status: "error", userError }` (politica de username, parolă prea scurtă / comună, `USERNAME_TAKEN`) |
| `auth:signInWithUsernamePassword`, `auth:signOut`, `auth:changePassword` | mutation | public / autentificat | username, parolă | sesiune (JWT); `USER_NOT_FOUND` / `INVALID_CREDENTIALS`; limitare: 5 încercări pe minut pe cont (BUG-20) |
| `users:me` | query | public | – | `{ _id, username, role, autoCheckIn, ownsPlaces }` sau `null` |
| `users:setAutoCheckIn` | mutation | autentificat | `enabled` | – (păstrat pe cont) |

**Locuri** (`places.ts`)

| Funcție | Tip | Acces | Argumente | Răspuns / erori |
| --- | --- | --- | --- | --- |
| `places:list` | query | public | – | până la 1000 de locuri |
| `places:listGeoJson` | query | public | – | GeoJSON FeatureCollection, cu `permanentlyClosed`, `temporarilyClosed`, `checkInsNow` și mediile |
| `places:get` | query | public | `placeId` | locul sau `null` |
| `places:filter` | query | public | `type?`, `minRatings?` { cele 5 criterii, opționale }, `includeUnrated?` | locurile care respectă filtrele; locurile fără recenzii (medii 0) cad la orice prag > 0, afară de cazul `includeUnrated` (BUG-08) |
| `places:nearest` | query | public | `lat`, `lng`, `limit?` (întreg 1–20, implicit 1), `type?`, `minRatings?` | lista `{ place, km }` sortată după distanță (Haversine); exclude locurile închise (definitiv sau temporar); erori: „Coordonate invalide”, „Limita trebuie să fie un număr întreg între 1 și 20” (BUG-04, BUG-12) |
| `places:create` | mutation | admin | `name`, `type`, `address`, `lat`, `lng`, `description?`, `openingHours?`, `website?` | id-ul locului (`source: "admin"`); validare `placeFields` |
| `places:update` | mutation | admin | `placeId` + orice câmp: nume, tip, adresă, poziție, descriere, program, site, `announcement`, `temporarilyClosed`, `permanentlyClosed` | – ; „Loc inexistent”; validare (BUG-11) |
| `places:updateByOwner` | mutation | proprietarul locului sau admin | `placeId` + `description?`, `openingHours?`, `website?`, `announcement?`, `temporarilyClosed?` | – ; „Nu ești proprietarul acestui loc” |
| `places:remove` | mutation | admin | `placeId` | – ; șterge locul imediat și programează `places:cleanupOrphans` (intern) pentru copii (BUG-02) |

**Recenzii** (`reviews.ts`)

| Funcție | Tip | Acces | Argumente | Răspuns / erori |
| --- | --- | --- | --- | --- |
| `reviews:add` | mutation | autentificat | `placeId`, `ratings` (5 × întreg 1–5), `comment` (≤ 2000) | id-ul recenziei; dacă utilizatorul are deja una, o **înlocuiește** (editare) și păstrează răspunsul proprietarului; `verifiedVisit` = există un check-in al autorului la loc; erori: „Notele trebuie să fie numere întregi între 1 și 5”, „Loc inexistent” |
| `reviews:byPlace` | query | public | `placeId` | ultimele 100 de recenzii, fără `userId` (BUG-13): `username`, note, comentariu, `verifiedVisit`, `ownerReply`, `mine` |
| `reviews:mine` | query | public | `placeId` | recenzia utilizatorului curent sau `null` |
| `reviews:remove` | mutation | autorul sau admin | `reviewId` | – ; recalculează mediile; „Nu poți șterge recenzia altcuiva” |
| `reviews:reply` | mutation | proprietarul locului sau admin | `reviewId`, `text` (≤ 1000; gol = șterge răspunsul) | – |
| `reviews:forModeration` | query | admin | – | ultimele 100 de recenzii, cu numele locului |

**Favorite** (`favorites.ts`): `favorites:toggle` (autentificat, `placeId`; întoarce `{ favorite }`), `favorites:mine` (locurile favorite; listă goală pentru anonim) și `favorites:ids` (doar id-urile, pentru inimioare).

**Check-in** (`checkins.ts`)

| Funcție | Tip | Acces | Argumente | Răspuns / erori |
| --- | --- | --- | --- | --- |
| `checkins:checkIn` | mutation | autentificat | `placeId`, `lat`, `lng`, `crowdNow?` (1–5), `auto?` | `{ checkInId, distanceM }`; erori: „Loc inexistent”, „Locul este închis”, „Aglomerarea trebuie să fie un număr întreg între 1 și 5”, „Ești prea departe de loc pentru check-in (N m; maximum 150 m)” |
| `checkins:checkOut` | mutation | autentificat | – | `{ ended }` |
| `checkins:mine` | query | public | – | `{ active, history }` (ultimele 50; goale pentru anonim) |
| `checkins:clearHistory` | mutation | autentificat | – | `{ deleted }`: închide check-in-ul activ și șterge istoricul (până la 2000 de rânduri pe apel) |
| `checkins:placeNow` | query | public | `placeId` | `{ count, crowdAvg }` (media `crowdNow`, 1 = foarte plin, 5 = aproape gol) |
| `checkins:stats` | query | public | `placeId?`, `type?` | `{ total, byHour[24], byWeekday[7], busiestNow }` (ora Bucureștiului; ultimele 20 000 de check-in-uri) |
| `checkins:expire`, `checkins:sweepExpired` | internalMutation | funcție programată / cron | `checkInId` / – | închid check-in-urile expirate, idempotent (`sweepExpired`: loturi de 200, reprogramat dacă lotul e plin) |

**Proprietar loc** (`owners.ts`)

| Funcție | Tip | Acces | Argumente | Răspuns / erori |
| --- | --- | --- | --- | --- |
| `owners:requestClaim` | mutation | autentificat | `placeId`, `message` (10–1000) | id-ul cererii; „Locul are deja un proprietar”, „Există deja o cerere în așteptare pentru acest loc” |
| `owners:myClaims`, `owners:myPlaces` | query | public (gol pentru anonim) | – | cererile utilizatorului / locurile deținute |
| `owners:pendingClaims`, `owners:ownedPlaces` | query | admin | – | cererile în așteptare / locurile cu proprietar |
| `owners:decideClaim` | mutation | admin | `claimId`, `approve`, `reason?` (≤ 500) | – ; „Cererea a fost deja procesată”; la aprobare setează `places.ownerId` |
| `owners:revoke` | mutation | admin | `placeId` | – (elimină proprietarul) |

**Cereri de modificare** (`editRequests.ts`)

| Funcție | Tip | Acces | Argumente | Răspuns / erori |
| --- | --- | --- | --- | --- |
| `editRequests:submit` | mutation | autentificat | `placeId`, `changes` (nume, tip, adresă, `lat` + `lng`, descriere, program, site), `message` (≤ 1000) | id-ul cererii; se păstrează doar câmpurile diferite de cele actuale (mutări sub 1 m sunt ignorate); erori: „Ai deja o cerere în așteptare pentru acest loc”, „Nu ai schimbat nimic”, „Poziția nouă e prea departe de cea actuală (maximum 2 km)”, validarea `placeFields` |
| `editRequests:mine` | query | public (gol pentru anonim) | – | cererile utilizatorului, cu starea și motivul |
| `editRequests:pending` | query | admin | – | cereri în așteptare, cu valorile `current` și `changes` |
| `editRequests:decide` | mutation | admin | `requestId`, `approve`, `reason?` | – ; la aprobare revalidează, aplică modificările și scrie `before` |

**Statistici** (`stats.ts`): `stats:dashboard` (public; locuri cu recenzii și medii pe criterii, locuri pe tip, recenzori distincți, recenzii pe săptămână – luni, ora Bucureștiului – și `truncated`) și `stats:place` (proprietarul locului sau admin; `placeId` → notele pe săptămâni, `checkIns` pe ore și zile, media tipului ca reper).

**Funcții interne** (doar din CLI sau dashboard-ul Convex): `admin:makeAdmin` (`userId`), `importData:places`, `importData:testData` (argumente opționale `part`, `from`, `limit`), `importData:testDataChunked` (acțiune care rulează `testData` în felii de 250, idempotent; varianta recomandată, fiindcă ~2700 de scrieri într-o singură tranzacție pot depăși limita de operații pe un mediu încărcat, BUG-22), `importData:clearTestData`, `users:createUser`.

Servicii externe folosite de client: ArcGIS Online (harta de bază `arcgis/light-gray`, doar când există cheia `VITE_ARCGIS_API_KEY`; serviciul de rutare pentru traseu, tot cu cheie) și Geolocation API al browserului. Scraper-ul (rulat de echipă, nu de aplicație) folosește Overpass API și fișierele publice Overture Maps.

## Structurarea interfețelor cu utilizatorul

> Responsabil: **Rusu Andrei Alexandru** (layout, mockup; F1–F13) · versiune detaliată. Subsecțiunea „Statistici”: **Susai Florian** (D5, D10). Mockup-ul (D4): Florian și Andrei.

Interfața este o singură pagină, cu vederi selectate din bara de sus (rutare pe hash). Paginile în afara hărții se încarcă leneș (`React.lazy`). Bara de sus: *Hartă* (`#/`), *Statistici* (`#/statistici`), iar pentru utilizatorii autentificați *Favorite* (`#/favorite`), *Contul meu* (`#/cont`), *Locurile mele* (`#/locurile-mele`, doar pentru proprietari) și *Admin* (`#/admin`, doar pentru administratori, cu numărul cererilor în așteptare).

- **Harta** (`#/`) – vederea principală (`App.tsx`, `MapView.tsx`, `Sidebar.tsx`, `PlaceDetails.tsx`):
  - harta ArcGIS ocupă tot spațiul disponibil, centrată pe București; locurile sunt markere cu iconiță diferită pe tip; gri cu „x” = închis definitiv (nu intră la „cel mai apropiat” și nu primesc check-in), estompat = închis temporar, contur auriu cu inimă = favorit, cerc numerotat = studenți aici acum; legenda este peste hartă;
  - **bara laterală** (stânga): cardul „Unde înveți azi?” cu butonul „Folosește locația mea” (sau „alege un punct pe hartă”), care evidențiază „Cel mai apropiat loc potrivit”; filtre pe tip de loc și praguri minime pe cele 5 criterii, cu opțiunea „Include locurile fără recenzii” (BUG-08); lista rezultatelor (sortată după distanță dacă poziția e cunoscută, altfel după scorul general);
  - **traseul** (F7, `routing.ts`, `RouteCard.tsx`): „Traseu până aici” sau traseul până la cel mai apropiat loc, pe jos sau cu mașina, pe străzi, cu durată, distanță și pași; hartă și traseu folosesc serviciul de rutare ArcGIS (cere cheia API);
  - **panoul de detalii** (dreapta), deschis la click pe un marker sau pe un element din listă: nume, tip, adresă, program, descriere, anunțul proprietarului, nota generală, mediile pe criterii, distanța; secțiunea **Acum** (check-in), **Recenzii** (listă, formular, răspunsul proprietarului), butonul de favorit, „Propune o modificare” și „Revendică locul”;
  - **panoul de autentificare / meniul contului** (colț dreapta-sus): login / înregistrare; după autentificare, avatar cu numele, insigna „admin”, check-in-ul activ cu „Check-out” și comutatorul **Check-in automat**.
- **Check-in** (F12), în panoul de detalii: „N studenți aici acum” și aglomerarea raportată; „Check-in aici” cu alegerea opțională a aglomerării 1–5 (verificarea distanței se face pe server); după check-in apar ora de început și de expirare și butonul „Check-out”; check-in-urile automate au eticheta „automat”. Recenziile autorilor care au fost în loc au eticheta „Vizită confirmată”.
- **Propune o modificare** (`pages/EditRequestForm.tsx`, `MapTools.tsx`): formular cu câmpurile nume, tip, adresă, descriere, program, site; poziția se mută printr-un click pe hartă, cu pin fantomă și distanța până la poziția veche; se trimit doar câmpurile schimbate.
- **Proprietar loc** (F13): „Revendică locul” (funcția în local și contact), pagina **Locurile mele** (editare directă: descriere, program, site, anunț, „Închis temporar”; răspuns la recenzii; statisticile locului).
- **Favorite** (`#/favorite`, F10): lista locurilor salvate, cu „Arată pe hartă” și „Scoate”.
- **Contul meu** (`#/cont`): check-in-ul activ și istoricul (cu ștergere, după confirmare), cererile mele de modificare și de revendicare, cu starea și motivul respingerii.
- **Admin** (`#/admin`, F9, F13; `src/admin/`): filele *Cereri de modificare* (acum / propus, „Vezi pe hartă” pentru mutări, aprobă / respinge cu motiv), *Revendicări* (aprobă / respinge; locuri cu proprietar, „Revocă”), *Recenzii* (moderare) și *Locuri* (căutare, „Adaugă loc”, „Arată pe hartă”, „Editează”, mutare cu pin pe hartă, ștergere). Funcțiile administratorului sunt vizibile doar pentru rolul `admin`; permisiunea se verifică oricum pe server.
- **Statistici** (`#/statistici`) – dashboard-ul (vezi mai jos).

![03-mockup-ui](diagrame/03-mockup-ui.png)

*Mockup-ul ecranului Hartă (D4), realizat împreună de Florian și Andrei; versiunea finală a aplicației urmează acest model.*

![10-mockup-dashboard](diagrame/10-mockup-dashboard.png)

*Mockup-ul paginii Statistici (D4, D5, D10), realizat împreună de Florian și Andrei, cu cifrele datelor demonstrative (197 de locuri, 670 de recenzii).*

![11-mockup-admin](diagrame/11-mockup-admin.png)

*Mockup-ul paginii Administrare (D4, F9, F13), realizat împreună de Florian și Andrei: fila „Cereri de modificare”, cu valorile „acum” și „propus”.*

**Performanța încărcării (BUG-14).** Harta ArcGIS este încărcată leneș, într-un chunk separat, iar lista de locuri apare înaintea hărții. Pachetul de intrare a scăzut de la 917,65 kB (gzip 261,62) la 409,59 kB (gzip 122,74), iar CSS-ul de intrare de la 389,78 kB la 28,21 kB; Statistici și paginile contului sunt tot chunk-uri separate. **Aspect pe telefon (BUG-15):** bara de sus și meniul contului încap pe 390 px.

### Pagina Statistici (dashboard)

> Responsabil: **Susai Florian** · D5 și D10 – versiune detaliată

Pagina este în `app/src/dashboard/` (`Dashboard.tsx` – pagina, `ChartCanvas.tsx` – desenarea graficelor, `charts.ts` – opțiunile comune Chart.js, `stats.ts` – calculul statisticilor, `demoData.ts` – datele demonstrative, `PlaceStats.tsx` – statisticile unui loc) și nu cere cont.

- **Filtre:** tipul de loc (toate / biblioteci / cafenele / coworking) și criteriul (general sau unul din cele 5) se aplică indicatorilor, graficului pe tip, graficului pe săptămâni și Top 10. La „Media pe criteriu, pe tip” se arată doar tipul și criteriul alese; „General” arată toate criteriile. „Minim recenzii (Top 10)” se aplică doar clasamentului.
- **Indicatori:** locuri pe hartă, recenzii, studenți care au scris recenzii, media pe criteriul ales.
- **Top 10 locuri** pe criteriul ales (grafic cu bare orizontale; culoarea barei = tipul locului; butonul „Vezi ca tabel” arată aceleași date ca tabel, pentru accesibilitate).
- **Media pe criteriu, pe tip de loc** (bare grupate).
- **Recenzii pe săptămână** (grafic linie, o linie pe tip de loc, cu tooltip la hover); săptămânile încep luni la 00:00, ora Bucureștiului; ultima săptămână este în curs (BUG-17: etichetele de capăt nu se mai suprapun).
- **Compară un loc cu media tipului său** (bare).
- **Check-in-uri (D10):** secțiune nouă, filtrată de același tip de loc: **ocuparea pe ore** (check-in-uri după ora sosirii, ora Bucureștiului, cu „ore de vârf” scrise sub grafic și tabel alternativ), **zilele săptămânii** și **cele mai pline locuri acum** (după `checkInsNow`, primele 10). Datele reale vin din `checkins:stats`; pe datele demonstrative graficele se calculează în browser din cele 1927 de check-in-uri fictive, iar „acum” lipsește (toate sunt încheiate). Check-in-urile se numără în ora Bucureștiului (vara +3 h, iarna +2 h).
- **Statisticile locului** (`stats:place`, pentru proprietar în „Locurile mele” și pentru administrator): nota generală pe săptămâni, numărul de recenzii pe săptămână, check-in-uri pe ore și pe zile și media tipului ca reper.
- **Date reale / Date demonstrative:** comutatorul din dreapta sus. Datele reale vin din `stats:dashboard`; cele demonstrative sunt locurile reale cu recenziile și check-in-urile fictive D6 / D10, calculate în browser cu **aceeași funcție** (`computeStats`) ca pe server, deci cifrele agregate sunt identice (197 de locuri, 670 de recenzii, media 3,32); diferă doar fereastra graficului pe săptămâni. Dacă datele demonstrative nu se încarcă, apar un mesaj de eroare și butonul „Încearcă din nou”. Dacă baza de date depășește limitele de citire, apare un avertisment (`truncated`). Când nu există recenzii, pagina afișează „Încă nu există recenzii” și propune datele demonstrative.
- Detalii de implementare: pagina Statistici (cu Chart.js) se încarcă separat; culorile și etichetele tipurilor vin din `placeMeta.ts`; graficele se desenează după `document.fonts.ready`, iar numele lungi se scurtează după lățimea graficului; pe telefon (390 px) graficele încap pe ecran.

# 🔀 Cazuri de utilizare și funcționalități

> Responsabil: **Susai Florian** (D1) · versiune detaliată

## Utilizatori

| Categorie | Descriere | Drepturi principale |
| --- | --- | --- |
| Vizitator | Utilizator neautentificat | Vizualizare hartă și locuri, filtrare, cel mai apropiat loc și traseu, detalii și recenzii, ocuparea „acum”, dashboard, înregistrare, autentificare |
| Student | Utilizator autentificat (rol `student`) | Toate drepturile vizitatorului + recenzii cu rating pe criterii (adăugare, editare, ștergere), favorite, check-in / check-out manual și automat, propuneri de modificare a locurilor, cerere de revendicare a unui loc |
| Proprietar loc | Student a cărui cerere de revendicare a fost aprobată (`places.ownerId`) | Toate drepturile studentului + editarea directă a detaliilor locului propriu (program, descriere, site, anunț, „închis temporar”), răspuns la recenzii, statisticile locului propriu; numele, adresa și poziția doar prin cerere de modificare |
| Administrator | Utilizator autentificat cu rol `admin` | Toate drepturile studentului + adăugare, mutare, editare și ștergere locuri pe hartă, moderare recenzii, aprobarea cererilor de revendicare și de modificare, revocarea proprietarilor, statisticile oricărui loc; importul de locuri noi din scraper se face din consolă |

## Cazuri de utilizare

![04-cazuri-de-utilizare](diagrame/04-cazuri-de-utilizare.png)

Actorii sunt în relație de generalizare: studentul moștenește cazurile de utilizare ale vizitatorului, iar proprietarul și administratorul pe cele ale studentului. Cazurile studentului care scriu date (recenzie, favorite, check-in, propunere de modificare, revendicare) includ («include») autentificarea, așa cum arată diagrama; check-in-ul automat extinde («extend») check-in-ul manual. Cazurile proprietarului și ale administratorului cer și ele un cont, dar acest lucru rezultă din generalizarea față de student. Proprietarul nu are drepturile administratorului: poate modifica direct doar câteva câmpuri ale locului lui și nu poate șterge recenzii. Importul de locuri din scraper se face din consolă (`npx convex run`), nu din interfață.

**Scenarii principale**

| # | Actor | Scenariu |
| --- | --- | --- |
| S1 | Student | Deschide aplicația, permite accesul la locație, setează „liniște ≥ 4” și „prize ≥ 4” și găsește cea mai apropiată cafenea care respectă condițiile; vede distanța și traseul pe jos. |
| S2 | Student | După ce a învățat la o bibliotecă, o selectează pe hartă și lasă o recenzie cu notă pe fiecare criteriu și un comentariu. Mediile locului se actualizează imediat; recenzia poate fi editată sau ștearsă. |
| S3 | Student | Salvează câteva locuri preferate la favorite, ca să le regăsească rapid în pagina Favorite. |
| S4 | Administrator | Adaugă un spațiu de coworking nou deschis: „Adaugă loc”, click pe hartă, completează numele, tipul, adresa și programul. |
| S5 | Administrator | Șterge o recenzie de tip spam de la un loc (Admin → Recenzii). |
| S6 | Vizitator | Deschide dashboard-ul și compară cele mai liniștite locuri, fără să aibă cont; vede și orele de vârf din check-in-uri. |
| S7 | Student | Ajunge la o bibliotecă, face **check-in** și marchează că e „destul de liber” (4/5). Colegii văd pe hartă „3 studenți aici acum”; după 2 ore check-in-ul expiră singur. Cu **check-in automat** activat, același lucru se întâmplă după ~2 minute petrecute lângă loc. |
| S8 | Proprietar loc | Managerul unei cafenele **revendică** locul; după aprobarea administratorului, actualizează programul, publică anunțul „deschis până la 23:00 în sesiune”, răspunde unei recenzii și își vede statisticile. |
| S9 | Administrator | Primește un fișier nou de la scraper, îl importă (`importData:places`) și verifică cererile de revendicare în așteptare. |
| S10 | Student | Observă că o cafenea are adresa greșită și pinul mutat: apasă „Propune o modificare”, corectează adresa și mută pinul pe hartă; administratorul compară „acum” cu „propus” și aprobă, iar harta se actualizează. |

**Lista funcționalităților**

1. Înregistrare și autentificare cu username + parolă; roluri `student` / `admin`.
2. Afișarea locurilor de învățat din București pe hartă, cu simbol diferit pe tip și legendă; locurile închise definitiv sunt gri.
3. Panou de detalii pentru un loc: date generale, mediile pe cele 5 criterii, recenziile, ocuparea „acum”.
4. Recenzii cu rating 1–5 pe criteriile aglomerare, prize, liniște, Wi-Fi, siguranța zonei, plus comentariu (adăugare, editare, ștergere), cu recalcularea automată a mediilor; eticheta „Vizită confirmată”.
5. Filtrarea locurilor după tip și praguri minime pe criterii (ex. „liniște ≥ 4 și prize ≥ 4”), cu opțiunea de a include locurile fără recenzii.
6. Găsirea celui mai apropiat loc de poziția utilizatorului (geolocalizare sau punct ales pe hartă), sortarea listei după distanță și traseul pe jos sau cu mașina.
7. Salvarea / eliminarea locurilor la favorite și pagina Favorite.
8. Administrarea locurilor direct pe hartă (adăugare, mutare, editare, ștergere) și moderarea recenziilor.
9. Dashboard cu statistici despre locuri, ratinguri și recenzii.
10. Importul locurilor reale din OpenStreetMap și Overture Maps (GeoJSON) și generarea datelor de test.
11. **Check-in / check-out** manual la un loc, verificat prin distanță (≤ 150 m); numărul de studenți prezenți acum, pe hartă și în detalii.
12. **Check-in automat** (opțional): check-in după ~2 minute la ≤ 75 m de un loc deschis, check-out la > 200 m.
13. **Cereri de modificare** a locurilor (nume, tip, adresă, program, site, poziție), aprobate de administrator.
14. **Proprietar loc:** cerere de revendicare, aprobată de administrator; editarea locului propriu, anunțuri, răspunsuri la recenzii, statisticile locului.
15. **Scraper** multi-sursă (OpenStreetMap, Overture Maps), cu deduplicare și curatoriere, în formatul GeoJSON existent.
16. Ocuparea pe ore, zilele săptămânii și cele mai pline locuri acum, din check-in-uri, în dashboard.
17. Pagina „Contul meu”: istoricul check-in-urilor (cu ștergere), cererile proprii, comutatorul check-in-ului automat.

## Funcționalități

Prioritate: **Mare** = obligatoriu pentru demo (MVP), **Medie** = important, **Mică** = dacă rămâne timp. Toate funcționalitățile de mai jos sunt implementate la 16 decembrie 2026.

| Modul | Funcționalitate | Task-uri | Responsabil | Prioritate |
| --- | --- | --- | --- | --- |
| Auth | Înregistrare cu username + parolă (Convex Auth), politica de username | B3 | Dobrin David Marius | Mare |
| Auth | Autentificare / delogare, sesiune JWT; fereastra de autentificare, meniul contului | B3, F8 | Dobrin David Marius, Rusu Andrei Alexandru | Mare |
| Auth | Roluri student / admin, verificare `requireAdmin` pe server, opțiunile de admin vizibile doar pentru admin | B4, F8, F9 | Dobrin David Marius, Rusu Andrei Alexandru | Mare |
| Bază de date | Schema Convex (7 tabele), indecși, reguli de integritate, diagrama ER | B1 | Dobrin David Marius | Mare |
| API | Funcții pentru locuri: listare, GeoJSON, filtrare, cel mai apropiat loc, CRUD admin, ștergere în loturi | B5, B8, B9 | Dobrin David Marius | Mare |
| API | Funcții pentru recenzii (validare 1–5, recalculare, editare, ștergere, moderare, răspuns) și favorite | B6, B7 | Dobrin David Marius | Mare |
| API | Testarea funcțiilor: colecția Postman (129 de cereri) + 58 de teste automate (vitest) | B12 | Dobrin David Marius | Medie |
| Hartă | Inițializarea hărții ArcGIS centrată pe București, afișarea locurilor în `GraphicsLayer` | F1, F2 | Rusu Andrei Alexandru | Mare |
| Hartă | Simboluri pe tip, stări (închis, favorit, studenți acum) și legendă | F3 | Rusu Andrei Alexandru | Medie |
| Hartă | Panou de detalii la click pe un loc | F4 | Rusu Andrei Alexandru | Mare |
| Hartă | Filtre pe tip și criterii în bara laterală | F6 | Rusu Andrei Alexandru | Mare |
| Hartă | Cel mai apropiat loc: geolocalizare, marker poziție, sortare după distanță; traseu pe străzi | F7 | Rusu Andrei Alexandru | Mare |
| Recenzii | Formular de recenzie (stele 1–5 pe 5 criterii), editare, ștergere, răspunsul proprietarului | F5 | Rusu Andrei Alexandru | Mare |
| Favorite | Buton favorit și pagina Favorite | F10 | Rusu Andrei Alexandru | Medie |
| Admin | Adăugare / mutare / editare / ștergere loc pe hartă, moderare recenzii, pagina Admin | F9, B5, B6 | Rusu Andrei Alexandru, Dobrin David Marius | Mare |
| Interfață | Mesaje de eroare și de încărcare, aspect pe telefon, performanța încărcării | F11 | Rusu Andrei Alexandru | Medie |
| Date | Locuri reale din OpenStreetMap în GeoJSON și importul în Convex | D3, B11 | Susai Florian, Dobrin David Marius | Mare |
| Date | Generarea și importul datelor de test (utilizatori, recenzii, check-in-uri) | D6, D10 | Susai Florian | Medie |
| Dashboard | Query-ul de statistici (`stats:dashboard`) | B10 | Dobrin David Marius | Medie |
| Dashboard | Pagina de statistici cu indicatori și grafice Chart.js | D5 | Susai Florian | Mare (element distinctiv) |
| Check-in | API check-in / check-out cu verificarea distanței, expirare automată, contor pe loc, ștergerea istoricului | B13 | Dobrin David Marius | Medie |
| Check-in | Butoanele de check-in / check-out, „N studenți aici acum”, insigna pe marker, „Vizită confirmată”, check-in automat | F12 | Rusu Andrei Alexandru | Medie |
| Proprietar | Revendicare, aprobare de către admin, `requirePlaceManager`, editarea locului propriu, răspuns la recenzii, cereri de modificare | B14 | Dobrin David Marius | Medie |
| Proprietar | „Revendică locul”, „Locurile mele”, „Propune o modificare”, filele Revendicări și Cereri pentru admin | F13 | Rusu Andrei Alexandru | Medie |
| Date | Scraper multi-sursă (OpenStreetMap + Overture Maps) în formatul GeoJSON existent, extinderea importului | D9 | Susai Florian | Medie |
| Dashboard | Ocuparea pe ore din check-in-uri, statisticile locului pentru proprietar | D10 | Susai Florian | Mică |

# 🏗️ Modelarea procesului

> Responsabil: **Susai Florian** (D1) · versiune detaliată

Am modelat șase fluxuri. Toate corespund cazurilor de utilizare de mai sus și componentelor din arhitectură (interfața web cu harta ArcGIS, funcțiile Convex, baza de date). Culoarele (swimlanes) separă ce face utilizatorul de ce face sistemul (browser + server).

**1. Adăugarea unei recenzii** (cazul „Adăugare recenzie”, scenariul S2; `reviews:add`, formularul din panoul de detalii) – funcționalitatea centrală a aplicației: din ea rezultă mediile pe criterii folosite la filtrare, la afișarea detaliilor și în dashboard.

![05-activitate-adaugare-recenzie](diagrame/05-activitate-adaugare-recenzie.png)

Ce surprinde diagrama:

- **decizie de acces:** utilizatorul neautentificat primește mesajul „Neautentificat” și panoul de autentificare;
- **repetare cu scenariu de eroare:** notele sunt validate pe server (întregi 1–5); la date invalide formularul rămâne completat și apare „Notele trebuie să fie numere întregi între 1 și 5”, până la date valide;
- **eroare de concurență:** dacă locul a fost șters între timp de administrator, apare „Loc inexistent”;
- **un singur rezultat per utilizator:** recenzia nouă o înlocuiește pe cea veche a aceluiași utilizator la același loc (aceasta este și editarea);
- **activități paralele:** după salvare, panoul de detalii, markerul de pe hartă și dashboard-ul se actualizează în paralel, prin query-urile reactive Convex.

**2. Găsirea celui mai apropiat loc** (cazurile „Cel mai apropiat loc” și „Filtrare”, scenariul S1).

![06-activitate-cel-mai-apropiat-loc](diagrame/06-activitate-cel-mai-apropiat-loc.png)

Ce surprinde diagrama:

- **scenariu alternativ:** dacă accesul la locație este refuzat, utilizatorul își alege poziția printr-un click pe hartă; dacă renunță, lista rămâne sortată după notă;
- **filtrele active** (tip și note minime) se aplică înainte de calculul distanțelor;
- **activități paralele:** sortarea listei și marcarea pe hartă a celui mai apropiat loc;
- **scenariu „fără rezultate”:** mesajul „Niciun loc nu se potrivește filtrelor” și butonul de resetare a filtrelor.

**3. Check-in manual la un loc** (cazul „Check-in / check-out”, scenariul S7; B13, F12).

![08-activitate-check-in](diagrame/08-activitate-check-in.png)

Ce surprinde diagrama:

- **condiții de acces:** autentificarea și permisiunea de localizare; locul trebuie să fie deschis;
- **verificarea spațială pe server:** distanța Haversine dintre poziția trimisă și loc trebuie să fie de cel mult 150 m; altfel „Ești prea departe de loc pentru check-in”;
- **regula „un singur check-in activ”:** un check-in nou îl închide pe cel anterior;
- **confidențialitate:** se salvează doar locul, ora și distanța, nu coordonatele utilizatorului;
- **finaluri ale check-in-ului:** check-out manual sau expirarea automată după 2 ore (funcție programată, cu cron la 10 minute ca plasă de siguranță);
- **activități paralele:** numărul de studenți prezenți se actualizează pe hartă și în dashboard.

**4. Check-in automat** (scenariul S7, varianta automată; F12).

![13-activitate-check-in-automat](diagrame/13-activitate-check-in-automat.png)

Ce surprinde diagrama:

- **opțional și local:** funcția se activează din meniul contului; poziția este urmărită doar în browser, iar serverul primește coordonatele doar la `checkins:checkIn` și nu le salvează;
- **reguli de decizie** (`src/checkin/autoCheckIn.ts`): cel mai apropiat loc deschis la ≤ 75 m, timp de cel puțin 2 minute → check-in cu `auto = true`; check-in activ și distanță > 200 m → check-out;
- **după un check-out manual** nu se refac check-in-uri automate la același loc până când utilizatorul se depărtează la > 200 m;
- **serverul rămâne autoritatea:** refuză check-in-ul la > 150 m sau la locuri închise; în acest caz clientul reîncearcă abia după alte 2 minute.

**5. Cererea de modificare a unui loc** (scenariul S10; B14, F13).

![12-activitate-cerere-modificare](diagrame/12-activitate-cerere-modificare.png)

Ce surprinde diagrama:

- **trei actori:** studentul propune, sistemul validează, administratorul decide;
- **o singură cerere în așteptare** pentru un utilizator și un loc; sunt păstrate doar câmpurile care diferă de cele actuale; mutarea pinului este limitată la 2 km;
- **aprobare:** valorile vechi se salvează în `before`, modificările se aplică imediat și apar pentru toți; **respingere:** cu motiv, locul rămâne neschimbat;
- **același mecanism** îl folosește și proprietarul pentru nume, adresă și poziție.

**6. Revendicarea unui loc de către proprietar** (cazurile „Revendicare loc” și „Aprobare revendicări”, scenariul S8; B14, F13).

![09-activitate-revendicare-loc](diagrame/09-activitate-revendicare-loc.png)

Ce surprinde diagrama:

- **trei actori:** proprietarul trimite cererea, sistemul o înregistrează, administratorul decide;
- **verificări înainte de cerere:** mesaj de 10–1000 de caractere, locul nu are deja proprietar și nu există o cerere în așteptare;
- **verificare manuală:** administratorul confirmă dovada (site oficial, telefon) înainte de aprobare; decizia este salvată (`decidedBy`, `decidedAt`), iar respingerea are un motiv;
- **activități paralele după aprobare:** editarea locului, răspunsul la recenzii, statisticile locului și cererile de modificare; administratorul poate revoca dreptul.

# 🛠️ Tehnologii

> Responsabili: **Rusu Andrei Alexandru** (tehnologii frontend) și **Dobrin David Marius** (backend) · versiune detaliată

Aplicația este o aplicație web scrisă integral în **TypeScript**: frontend React cu hartă ArcGIS și backend serverless Convex. Codul este păstrat în GitHub, task-urile sunt urmărite în Trello, iar documentația în Docmost.

## Generale

- **ArcGIS Maps SDK for JavaScript** (`@arcgis/core` 5.x) – harta, straturile grafice, simbolurile, calculul distanțelor geodezice, serviciul de rutare; harta de bază este ArcGIS Online (`arcgis/light-gray`, doar cu cheie API) sau OpenStreetMap (fără cheie).
- **React 19 + TypeScript 7**, construit cu **Vite 8** – interfața cu utilizatorul.
- **Convex** (1.51) – bază de date, funcții server (query / mutation), funcții programate (scheduler / cron), actualizări în timp real prin WebSocket.
- **Convex Auth** (`@convex-dev/auth` 2.1) – autentificare cu username + parolă și sesiuni.
- **Chart.js** – graficele din dashboard.
- **Geolocation API** (browser) – poziția utilizatorului (cel mai apropiat loc, check-in, check-in automat).
- **OpenStreetMap** (Overpass API) și **Overture Maps Places** (DuckDB pe GeoParquet) – sursele locurilor, aduse în GeoJSON de scripturi Node.js (scraper-ul).
- **Teste:** `vitest` + `convex-test` (58 de teste backend), colecția Postman rulată cu Postman CLI.
- Instrumente: Git / GitHub, Trello, Docmost, PlantUML pentru diagrame, oxlint.

## Specifice

- Harta: `Map` + `MapView` din `@arcgis/core`, cu basemap-ul `arcgis/light-gray` când există cheia `VITE_ARCGIS_API_KEY` (configurată prin `esriConfig.apiKey`), altfel cu basemap-ul `osm`. Cu basemap-ul Esri harta afișează atribuirea „© OpenStreetMap contributors”; basemap-ul OSM o afișează deja. Modulul hărții se încarcă leneș (`React.lazy`), într-un chunk separat.
- Markerele locurilor: `GraphicsLayer` populat din lista de locuri, câte un `Graphic` cu `Point` și simbol SVG diferit pe tip și stare (închis definitiv, închis temporar, favorit, numărul de studenți); un strat separat pentru poziția utilizatorului, traseu și pinul fantomă la propuneri de mutare.
- Încadrarea rezultatelor pe hartă: geometrie `Multipoint` și `view.goTo()`.
- Detaliile locului: panou React deschis la click pe hartă (`view.hitTest`) sau pe lista din bara laterală; recenziile și ocuparea se încarcă reactiv din `reviews:byPlace` și `checkins:placeNow`.
- Filtrarea: filtrele pe tip și praguri pe `avgRatings`, cu `includeUnrated`; reapelate automat la schimbarea filtrelor.
- Cel mai apropiat loc: `navigator.geolocation.getCurrentPosition` + `geodeticDistanceOperator` din `@arcgis/core/geometry/operators` în interfață; pe server, `places:nearest` cu formula Haversine (Convex nu oferă interogări geospațiale în baza de date însăși; există componenta `@convex-dev/geospatial`, pe care proiectul nu o folosește). Traseul: `@arcgis/core/rest/route` cu serviciul `Route_World` (modurile „Walking Time” / „Driving Time”).
- Administrarea locurilor: click pe hartă pentru coordonate (`pages/mapTool.ts`), formular pentru atribute, mutațiile `places:create|update|remove` cu verificarea rolului pe server.
- Stocarea utilizatorilor și a parolelor: Convex Auth (hash-ul parolei și token-ul JWT sunt gestionate de bibliotecă); politica de username este proprie (`auth.ts`).
- Recalcularea mediilor: în mutațiile `reviews:add` și `reviews:remove`, în aceeași tranzacție, peste toate recenziile locului.
- Importul datelor: `scripts/scrape-places.mjs` (Node.js, cu `osm-to-geojson.mjs` pentru partea OSM) produce GeoJSON-ul, apoi `npx convex run importData:places` îl încarcă în tabela `places`; `scripts/generate-test-data.mjs` + `importData:testDataChunked` pentru recenziile și check-in-urile de test.
- Dashboard: query-ul `stats:dashboard` + grafice Chart.js în `dashboard/Dashboard.tsx`; aceeași funcție `computeStats` pe server și pentru datele demonstrative; `checkins:stats` și `stats:place` pentru ocupare.
- Check-in: verificarea distanței cu Haversine pe server (`geo.ts`, aceeași formulă ca în `places:nearest`), expirarea cu `ctx.scheduler.runAt(expiresAt, …)` și cron la 10 minute (`crons.ts`, `checkins:sweepExpired`); în client, insigna cu numărul de studenți pe marker. Check-in-ul automat folosește `navigator.geolocation.watchPosition` și logica pură din `checkin/autoCheckIn.ts` (testabilă fără browser).
- Proprietar loc: funcția de autorizare `requirePlaceManager`, folosită de `places:updateByOwner`, `reviews:reply` și `stats:place`.
- Scraper: `scripts/scrape-places.mjs` (Node.js) + DuckDB prin Python pentru fișierele GeoParquet Overture; deduplicarea folosește aceeași distanță Haversine ca restul aplicației.
- Securitate: toate scrierile verifică pe server autentificarea și rolul; erorile sunt `ConvexError`; funcțiile de import și `admin:makeAdmin` sunt interne; textele introduse de utilizatori sunt afișate ca text (nu HTML), deci un nume ca `<img onerror=...>` nu se execută.
