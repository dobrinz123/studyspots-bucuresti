# Documentație funcțională și tehnică

# 🧩 Arhitectura generală a aplicației

## Diagramă arhitectură / schemă bloc

```plantuml
@startuml
title Arhitectura generala a aplicatiei GIS - StudySpots Bucuresti

 

left to right direction
skinparam componentStyle rectangle

actor "Utilizator\n(Student / Administrator)" as U
component "Interfata web\n(React + TypeScript)" as UI
component "Harta\n(ArcGIS Maps SDK for JavaScript)" as MAP
component "Dashboard statistici\n(Chart.js)" as DASH
component "Geolocation API\n(browser)" as GEO
component "Logica aplicatiei / API\n(functii Convex: query / mutation)" as API
component "Autentificare si roluri\n(Convex Auth)" as AUTH
cloud "ArcGIS Online\nbasemap" as GIS
database "Baza de date Convex\nusers, places,\nreviews, favorites" as DB
file "GeoJSON\nlocuri OpenStreetMap" as OSM

U --> UI
UI --> MAP
UI --> DASH
UI --> GEO : pozitia utilizatorului
MAP --> GIS : afisare harta
UI --> API : WebSocket (query-uri reactive)
API --> AUTH : verificare sesiune / rol
API --> DB : citire / scriere date
OSM --> API : import initial locuri
@enduml
```

Aplicația este o aplicație web de tip SPA (Single Page Application). Clientul este scris în **React + TypeScript** (construit cu Vite) și afișează harta cu **ArcGIS Maps SDK for JavaScript**. Backend-ul, baza de date și autentificarea sunt asigurate de **Convex**: funcții server scrise în TypeScript (query / mutation), apelate din client printr-o conexiune WebSocket. Query-urile sunt reactive: când se adaugă o recenzie sau se modifică un loc, harta și dashboard-ul se actualizează automat, fără reîncărcarea paginii.

Fluxul principal:

1. Utilizatorul deschide aplicația; clientul încarcă harta de bază din ArcGIS Online, centrată pe București.
2. Clientul cere lista de locuri (`places:filter`) de la Convex și le desenează pe hartă într-un `GraphicsLayer`, cu simbol diferit pe tip (bibliotecă / cafenea / coworking).
3. La click pe un loc se deschide panoul de detalii cu mediile pe criterii și recenziile (`reviews:byPlace`).
4. Pentru „cel mai apropiat loc", clientul ia poziția din Geolocation API și calculează distanța geodezică până la fiecare loc (operatorul `geodeticDistanceOperator` din ArcGIS; pe server există și varianta Haversine în `places:nearest`).
5. Operațiile care scriu date (recenzii, favorite, administrare locuri) trec prin Convex Auth; rolul de administrator este verificat pe server.

## Structurarea datelor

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

Relații: un utilizator are mai multe recenzii și mai multe favorite; un loc are mai multe recenzii și apare la favoritele mai multor utilizatori (relație N–M între `users` și `places` prin `favorites`).

Reguli de integritate:

- ratingurile sunt validate pe server: număr întreg între 1 și 5 pentru fiecare din cele 5 criterii;
- un utilizator are cel mult o recenzie pe loc (index `by_place_and_user`), iar o pereche (utilizator, loc) apare o singură dată în favorite (index `by_user_and_place`);
- mediile din `places.avgRatings` și `reviewCount` se recalculează în aceeași mutație care salvează recenzia (tranzacție atomică), astfel încât filtrarea să fie rapidă;
- ștergerea unui loc șterge și recenziile și favoritele asociate.

```plantuml
@startuml
title StudySpots - Diagrama bazei de date (Convex)
hide circle
skinparam linetype ortho
entity "users" as users {
  *_id : Id(users) [PK]
  --
  role : "student" | "admin"
  testUsername : string
}
entity "places" as places {
  *_id : Id(places) [PK]
  --
  *name : string
  *type : "library" | "cafe" | "coworking"
  *address : string
  *lat : number
  *lng : number
  description : string
  openingHours : string
  avgRatings : object (5 medii)
  reviewCount : number
  osmId : string
}
entity "reviews" as reviews {
  *_id : Id(reviews) [PK]
  --
  *placeId : Id(places) [FK]
  *userId : Id(users) [FK]
  *ratings.crowdedness : 1..5
  *ratings.outlets : 1..5
  *ratings.quietness : 1..5
  *ratings.wifi : 1..5
  *ratings.safety : 1..5
  comment : string
  createdAt : number
}
entity "favorites" as favorites {
  *_id : Id(favorites) [PK]
  --
  *userId : Id(users) [FK]
  *placeId : Id(places) [FK]
  createdAt : number
}
users ||--o{ reviews
places ||--o{ reviews
users ||--o{ favorites
places ||--o{ favorites
@enduml
```

## Structurarea interfețelor aplicațiilor

**Tip de API:** funcții Convex (RPC tipizat), apelate din frontend prin clientul `convex/react` peste **WebSocket**. Query-urile sunt reactive (abonare: rezultatul se retrimite automat la orice modificare a datelor), mutațiile rulează ca tranzacții atomice. Pentru testare externă (Postman / curl) Convex expune și un API **HTTP**:

- query: `POST https://<deployment>.convex.cloud/api/query`, corp `{"path":"places:list","args":{},"format":"json"}`;
- mutation: `POST https://<deployment>.convex.cloud/api/mutation`, cu header `Authorization: Bearer <token>` pentru funcțiile care cer autentificare.

**Format date:** JSON; lista locurilor este disponibilă și ca **GeoJSON** (`places:listGeoJson`), compatibil direct cu ArcGIS.

**Autentificare:** Convex Auth, metoda username + parolă; sesiunea folosește un token JWT emis de Convex. Parolele sunt păstrate doar ca hash, de Convex Auth.

**Autorizare:** rolul se citește pe server (`requireAdmin`); funcțiile de administrare refuză orice apelant care nu are rolul `admin`.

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
| `stats:dashboard` | query | public | – | totaluri, medii pe criterii, locuri pe tip, top locuri, evoluție săptămânală |
| `importData:places` / `importData:testData` | internalMutation | doar din CLI / server | date GeoJSON / JSON | import date inițiale |

Mesaje de eroare returnate de server: `Neautentificat`, `Doar adminul poate face asta`, `Rating invalid`, `Loc inexistent`.

Servicii externe folosite de client: ArcGIS Online (harta de baza, prin `esriConfig.apiKey`) și Geolocation API al browserului (`navigator.geolocation`).

## Structurarea interfețelor cu utilizatorul

Interfața este o singură pagină, cu două vederi selectate din bara de sus (rutare pe hash):

- **Harta** (`#/`) – vederea principală:
  - harta ArcGIS ocupă tot spațiul disponibil, centrată pe București; locurile sunt markere cu iconiță diferită pe tip; legenda tipurilor este afișată peste hartă;
  - **bara laterală** (stânga): filtre pe tip de loc și praguri minime pe cele 5 criterii (aglomerație, prize, liniște, Wi-Fi, siguranța zonei), butonul „Cel mai apropiat loc" și lista rezultatelor (sortată după distanță dacă poziția e cunoscută, altfel după scorul general);
  - **panoul de detalii** (dreapta), deschis la click pe un marker sau pe un element din listă: nume, tip, adresă, program, mediile pe fiecare criteriu, recenziile, butonul de favorit și formularul de recenzie;
  - **panoul de autentificare** (colț dreapta-sus): login / înregistrare, numele utilizatorului și insigna „admin";
  - **mod administrator**: click pe hartă pentru a alege poziția unui loc nou, formular cu atributele locului, editare și ștergere din panoul de detalii.
- **Statistici** (`#/statistici`) – dashboard cu indicatori (număr locuri, recenzii, utilizatori), grafice Chart.js (medii pe criterii, distribuția pe tipuri, evoluția recenziilor pe săptămâni) și clasamentul celor mai bine cotate locuri.

```plantuml
@startsalt
title Mockup - vederea Harta
{+
  { <b>StudySpots București | [Harta] | [Statistici] | . | . | . | [Autentificare] }
  --
  {
    {+
      <b>Filtre
      Tip: | ^Toate^
      Liniste min. | ^4^
      Prize min. | ^4^
      Wi-Fi min. | ^3^
      [Cel mai apropiat loc]
      --
      <b>Rezultate
      Biblioteca Centrala Universitara - 0.8 km
      Cafenea X - 1.2 km
      Coworking Y - 2.4 km
    } | {
      .
      .                 HARTA ArcGIS
      .        (markere pe tip de loc + pozitia mea)
      .
    } | {+
      <b>Detalii loc
      Adresa, program
      Aglomeratie 3.8 | Prize 4.2
      Liniste 4.5 | Wi-Fi 4.0
      Siguranta 4.6
      [Favorit] | [Adauga recenzie]
    }
  }
}
@endsalt
```

# 🔀 Cazuri de utilizare și funcționalități

## Utilizatori

| Categorie | Descriere | Drepturi principale |
| --- | --- | --- |
| Vizitator | Utilizator neautentificat | Vizualizare hartă și locuri, filtrare, cel mai apropiat loc, detalii și recenzii, dashboard, înregistrare, autentificare |
| Student | Utilizator autentificat (rol `student`) | Toate drepturile vizitatorului + adăugare recenzie cu rating pe criterii, gestionare favorite |
| Administrator | Utilizator autentificat cu rol `admin` | Toate drepturile studentului + adăugare, editare și ștergere locuri pe hartă, moderare recenzii |

## Cazuri de utilizare

```plantuml
@startuml
title StudySpots - Cazuri de utilizare
left to right direction
actor "Vizitator" as V
actor "Student" as S
actor "Administrator" as A
S --|> V
A --|> S
rectangle "StudySpots Bucuresti" {
  usecase "Inregistrare / autentificare" as UC0
  usecase "Vizualizare locuri pe harta" as UC1
  usecase "Filtrare dupa tip si criterii" as UC2
  usecase "Gasire cel mai apropiat loc" as UC3
  usecase "Consultare detalii loc" as UC4
  usecase "Vizualizare dashboard statistici" as UC5
  usecase "Adaugare recenzie\n(rating pe 5 criterii)" as UC6
  usecase "Gestionare favorite" as UC7
  usecase "Adaugare loc pe harta" as UC8
  usecase "Editare loc" as UC9
  usecase "Stergere loc" as UC10
  usecase "Moderare recenzii" as UC11
}
V --> UC0
V --> UC1
V --> UC2
V --> UC3
V --> UC4
V --> UC5
S --> UC6
S --> UC7
A --> UC8
A --> UC9
A --> UC10
A --> UC11
@enduml
```

Studentul moștenește cazurile de utilizare ale vizitatorului, iar administratorul pe cele ale studentului (generalizare între actori). Cazurile de utilizare ale studentului și ale administratorului cer autentificare.

Lista funcționalităților propuse:

1. Înregistrare și autentificare cu username + parolă; roluri `student` / `admin`.
2. Afișarea locurilor de învățat din București pe hartă, cu simbol diferit pe tip (bibliotecă / cafenea / coworking) și legendă.
3. Panou de detalii pentru un loc: date generale, mediile pe cele 5 criterii, recenziile.
4. Adăugarea unei recenzii cu rating 1–5 pe criteriile aglomerație, prize, liniște, Wi-Fi, siguranța zonei, plus comentariu; recalcularea automată a mediilor.
5. Filtrarea locurilor după tip și praguri minime pe criterii (ex. „liniște ≥ 4 și prize ≥ 4").
6. Găsirea celui mai apropiat loc de poziția utilizatorului (geolocalizare) și sortarea listei după distanță.
7. Salvarea / eliminarea locurilor la favorite.
8. Administrarea locurilor direct pe hartă (adăugare, editare, ștergere).
9. Dashboard cu statistici despre locuri, ratinguri și recenzii.
10. Importul locurilor reale din OpenStreetMap (GeoJSON) și generarea datelor de test.

## Funcționalități

| Modul | Funcționalitate | Responsabil | Prioritate |
| --- | --- | --- | --- |
| Auth | Înregistrare cu username + parolă (Convex Auth) | Dobrin David Marius | Mare |
| Auth | Autentificare / delogare, sesiune JWT | Dobrin David Marius | Mare |
| Auth | Roluri student / admin, verificare `requireAdmin` pe server | Dobrin David Marius | Mare |
| Bază de date | Schema Convex (users, places, reviews, favorites), indecși, reguli de integritate | Dobrin David Marius | Mare |
| API | Funcții pentru locuri: listare, GeoJSON, filtrare, cel mai apropiat loc, CRUD admin | Dobrin David Marius | Mare |
| API | Funcții pentru recenzii (validare 1–5, recalcularea mediilor) și favorite | Dobrin David Marius | Mare |
| Hartă | Inițializarea hărții ArcGIS centrată pe București, afișarea locurilor în `GraphicsLayer` | Rusu Andrei Alexandru | Mare |
| Hartă | Simboluri diferite pe tip de loc și legendă | Rusu Andrei Alexandru | Medie |
| Hartă | Panou de detalii la click pe un loc, cu mediile pe fiecare criteriu | Rusu Andrei Alexandru | Mare |
| Hartă | Filtre pe tip și criterii în bara laterală | Rusu Andrei Alexandru | Mare |
| Hartă | Cel mai apropiat loc: geolocalizare, marker poziție, sortare după distanță | Rusu Andrei Alexandru | Mare |
| Recenzii | Formular de recenzie în panoul de detalii | Rusu Andrei Alexandru | Mare |
| Favorite | Buton favorit și lista locurilor favorite | Rusu Andrei Alexandru | Medie |
| Admin | Adăugare / editare / ștergere loc direct pe hartă | Dobrin David Marius | Medie |
| Date | Extragerea locurilor reale din OpenStreetMap în GeoJSON și importul în Convex | Susai Florian | Mare |
| Date | Generarea și importul datelor de test (utilizatori, recenzii) | Susai Florian | Medie |
| Dashboard | Query-ul de statistici (`stats:dashboard`) | Susai Florian | Medie |
| Dashboard | Pagina de statistici cu indicatori și grafice Chart.js | Susai Florian | Medie |
| Admin | Moderare recenzii (ștergere) | Susai Florian | Mică |

# 🏗️ Modelarea procesului

Fluxul modelat este **adăugarea unei recenzii** (cazul de utilizare „Adăugare recenzie"), funcționalitatea centrală a aplicației: din ea rezultă mediile pe criterii folosite la filtrare, la afișarea detaliilor și în dashboard. Diagrama separă responsabilitățile între student și sistem (swimlanes), conține punctele de decizie pentru autentificare și validarea datelor, tratarea erorilor (utilizator neautentificat, date invalide, loc șters între timp) și actualizarea în paralel a hărții și a dashboard-ului.

```plantuml
@startuml
title Adaugarea unei recenzii
|Student|
start
:Selecteaza un loc pe harta sau din lista;
|Sistem|
:Afiseaza panoul de detalii\n(medii pe criterii, recenzii);
|Student|
:Apasa "Adauga recenzie";
|Sistem|
if (Utilizator autentificat?) then (Da)
  repeat
    |Student|
    :Completeaza ratingurile (aglomeratie, prize,\nliniste, Wi-Fi, siguranta) si comentariul;
    :Trimite recenzia;
    |Sistem|
    :Valideaza datele pe server\n(rating intreg 1-5 pentru fiecare criteriu);
    backward :Afiseaza mesajul "Rating invalid"\nsi pastreaza datele completate;
  repeat while (Date valide?) is (Nu) not (Da)
  if (Locul mai exista?) then (Da)
    :Salveaza sau inlocuieste recenzia utilizatorului\npentru acest loc;
    :Recalculeaza avgRatings si reviewCount\n(in aceeasi tranzactie);
    fork
      :Actualizeaza panoul de detalii\nsi markerul de pe harta (timp real);
    fork again
      :Actualizeaza statisticile din dashboard;
    end fork
    |Student|
    :Vede recenzia si noile medii;
  else (Nu)
    |Sistem|
    :Afiseaza mesajul "Loc inexistent";
  endif
else (Nu)
  :Afiseaza mesajul "Neautentificat"\nsi deschide panoul de autentificare;
endif
stop
@enduml
```

Al doilea flux modelat este **găsirea celui mai apropiat loc**, care folosește geolocalizarea și calculul de distanță geodezică:

```plantuml
@startuml
title Gasirea celui mai apropiat loc
|Student|
start
:Apasa "Cel mai apropiat loc";
|Sistem|
:Cere pozitia prin Geolocation API;
if (Permisiune acordata si pozitie obtinuta?) then (Da)
  :Deseneaza markerul "Pozitia mea" pe harta;
  :Calculeaza distanta geodezica pana la\nfiecare loc care respecta filtrele active;
  if (Exista locuri dupa filtrare?) then (Da)
    :Sorteaza lista dupa distanta;
    :Centreaza harta pe cel mai apropiat loc\nsi deschide detaliile lui;
    |Student|
    :Consulta locul si distanta in km;
  else (Nu)
    |Sistem|
    :Afiseaza "Niciun loc nu respecta filtrele";
  endif
else (Nu)
  :Afiseaza mesaj de eroare\n(permisiune refuzata / pozitie indisponibila);
endif
stop
@enduml
```

# 🛠️ Tehnologii

Aplicația este o aplicație web scrisă integral în **TypeScript**: frontend React cu hartă ArcGIS și backend serverless Convex. Codul este păstrat în GitHub, task-urile sunt urmărite în Trello, iar documentația în Docmost.

## Generale

- **ArcGIS Maps SDK for JavaScript** (`@arcgis/core` 5.x) – harta, straturile grafice, simbolurile, calculul distanțelor geodezice; harta de bază este servită de **ArcGIS Online**.
- **React 19 + TypeScript**, construit cu **Vite** – interfața cu utilizatorul.
- **Convex** – bază de date în cloud, funcții server (query / mutation), actualizări în timp real prin WebSocket.
- **Convex Auth** (`@convex-dev/auth`) – autentificare cu username + parolă și sesiuni.
- **Chart.js** – graficele din dashboard.
- **Geolocation API** (browser) – poziția utilizatorului.
- **OpenStreetMap** (prin Overpass API) – sursa locurilor reale din București, convertite în GeoJSON.
- Instrumente: Git / GitHub, Trello, Docmost, PlantUML pentru diagrame, oxlint.

## Specifice

- Harta: `Map` + `MapView` din `@arcgis/core` (modulele `@arcgis/core/Map`, `@arcgis/core/views/MapView`), cu basemap ArcGIS și cheie configurată prin `esriConfig.apiKey`.
- Markerele locurilor: `GraphicsLayer` populat din rezultatul query-ului `places:filter`, câte un `Graphic` cu `Point` și `PictureMarkerSymbol` diferit pe tip; un al doilea `GraphicsLayer` pentru poziția utilizatorului.
- Încadrarea rezultatelor pe hartă: geometrie `Multipoint` și `view.goTo()`.
- Detaliile locului: panou React deschis la click pe hartă (`view.hitTest`) sau pe lista din bara laterală; recenziile se încarcă reactiv din `reviews:byPlace`.
- Filtrarea: query-ul Convex `places:filter` (tip + praguri minime pe `avgRatings`), reapelat automat la schimbarea filtrelor.
- Cel mai apropiat loc: `navigator.geolocation.getCurrentPosition` + `geodeticDistanceOperator` din `@arcgis/core/geometry/operators`; pe server, `places:nearest` cu formula Haversine (Convex nu are interogări geospațiale native).
- Administrarea locurilor: click pe hartă pentru coordonate, formular pentru atribute, mutațiile `places:create|update|remove` cu verificarea rolului pe server.
- Stocarea utilizatorilor și a parolelor: Convex Auth (hash-ul parolei și token-ul JWT sunt gestionate de bibliotecă, nu de aplicație).
- Recalcularea mediilor: în mutația `reviews:add`, în aceeași tranzacție cu salvarea recenziei.
- Importul datelor: scriptul `scripts/osm-to-geojson.mjs` (Node.js) transformă rezultatul Overpass în GeoJSON, apoi `npx convex run importData:places` îl încarcă în tabela `places`; `scripts/generate-test-data.mjs` + `importData:testData` pentru recenziile de test.
- Dashboard: query-ul `stats:dashboard` + grafice Chart.js (bar, doughnut, line) în componenta `dashboard/Dashboard.tsx`.
