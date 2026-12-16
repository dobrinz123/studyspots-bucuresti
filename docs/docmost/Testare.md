# Testare

> Responsabil: **Susai Florian** (D7) · testele API cu Postman și cele automate: **Dobrin David Marius** (B12) · runda R1 rulată pe 16 decembrie 2026 (pe versiunea de atunci); după implementare: 57 de teste automate, colecția Postman (129 de cereri) și rundele R2 (parțial, în emulare) și R3 (interfața finală); R4 după publicare

Scop: verificăm aplicația cap-coadă pe scenariile S1–S9 (pagina Documentație funcțională și tehnică → Cazuri de utilizare), pe cele patru roluri (vizitator, student, proprietar loc, administrator), pe desktop și pe telefon. Bug-urile găsite se copiază ca și carduri în Trello (coloana **Backlog**, eticheta `bug`), cu ID-ul de aici.

# 🧪 Mediul de test

| Element | Valoare |
| --- | --- |
| Build | R1: branch `fix_florian_v1` (commit `aaf6666`), pachet principal 895,18 kB. Final: branch `final` (commit `74c5a88`), `npx tsc -b` și `vite build` reușite; chunk-ul de intrare 409,59 kB (gzip 122,74) față de 917,65 kB (gzip 261,62), CSS de intrare 28,21 kB față de 389,78 kB, harta ArcGIS într-un chunk separat (BUG-07, BUG-14) |
| Backend | deployment Convex local, anonim (`CONVEX_AGENT_MODE=anonymous npx convex dev`, `http://127.0.0.1:3210`). Autentificarea cu parolă a mers fără variabile de mediu JWT în această versiune de Convex Auth. Testele automate rulează pe o bază simulată (`convex-test`), Postman pe backend-ul local |
| Date | R1: 156 de locuri (32 / 115 / 9). Final: `npx convex run importData:places` (**197 de locuri**: 53 biblioteci, 133 cafenele, 11 coworking; 143 OSM, 13 manuale, 41 Overture) + `npx convex run importData:testData` (46 de utilizatori, 670 de recenzii, 1927 de check-in-uri fictive; 138 de locuri cu recenzii) |
| Conturi | conturi `qa_*` create în timpul testelor (student); `admin:makeAdmin` pentru contul de administrator; `proprietar_test` (cerere de revendicare aprobată) |
| Desktop | R1: Chromium headless 1366 × 768 (Playwright, randare WebGL software); R3–R4: Chrome și Firefox, ultima versiune, fereastră ≥ 1280 px |
| Telefon | R1: emulare Chromium 390 × 844 cu atingere (nu un telefon real); R2: Chrome pe Android și Safari pe iOS |
| Locație simulată | Piața Universității (44.4355, 26.1025); pentru check-in: coordonatele locului testat |
| Cum s-au rulat | cazurile de interfață cu scripturi Playwright (clicuri, citirea elementelor din pagină, capturi); cazurile „prin API” cu scripturi Node (`ConvexHttpClient`) și `npx convex run` |

Datele de test se pot reface oricând: `importData:clearTestData`, apoi `importData:testData`. După rularea testelor R1, baza de date a fost readusă la starea inițială (156 de locuri atunci; acum 197).

# ✅ Cazuri de test

Stare: **OK** = trece, **FAIL** = bug (vezi lista de bug-uri), **BLOCAT** = funcționalitatea nu exista în interfață la R1, **DE RULAT (R3)** = implementat, de verificat manual în interfața finală. Coloana „Rezultat R1” conține ce s-a observat la rularea din 16 decembrie 2026, pe versiunea de atunci; cifrele din aceste cazuri (156 de locuri etc.) sunt cele de la R1, iar în versiunea finală harta are 197 de locuri.

**Situația după implementare pentru cazurile R1 care nu treceau:**

| Caz R1 | Bug / lipsă | Acum | Cum e verificat |
| --- | --- | --- | --- |
| T14, T22, T23, T25 | formular de recenzie, editare, ștergere (F5, B6) | implementate | `reviews.test.ts`; Postman (Student); interfața: R3 |
| T26 | favorite (F10) | implementate | `favorites.test.ts`; R3 |
| T30, T32, T34, T15 | mod admin, moderare (F9, B6) | implementate | `places.test.ts`, `reviews.test.ts`; Postman; R3 |
| T43 | BUG-14 încărcare | harta și paginile în chunk-uri separate | build; remăsurare Fast 4G în R3 |
| T44 | BUG-15 bara de sus pe telefon | corectat în CSS | R2 (emulare 390 px) |
| T87 | BUG-19 username | politică nouă | `auth.test.ts`; Postman |
| T97 | BUG-12 `nearest` | `limit` validat | `places.test.ts`; Postman |
| T98 | BUG-11 validare loc | `placeFields.ts` | `places.test.ts`, `editRequests.test.ts` |
| T99 | BUG-13 `userId` în recenzii | scos | `reviews.test.ts`; Postman |
| T100 | BUG-10 `ConvexError` | toate erorile | Postman (`errorData`); producția neverificată (fără deployment de producție) |

## Vizitator (fără cont)

| ID | Scenariu | Pași | Rezultat așteptat | Stare | Rezultat R1 |
| --- | --- | --- | --- | --- | --- |
| T01 | Harta se încarcă | Deschid aplicația | Harta Bucureștiului cu cele 156 de locuri, simbol diferit pe tip, legendă vizibilă | OK | 156 de pini (32 albaștri, 115 portocaliu-închis, 9 verzi), legendă cu 3 intrări, titlul listei „156 locuri”. În consolă apare la fiecare încărcare o eroare ArcGIS („Failed to load basemap, id: osm”), fără efect vizibil: harta se desenează |
| T02 | Detalii loc | Click pe un marker | Se deschide cardul cu adresă, program, media generală și media pe fiecare criteriu, numărul de recenzii | OK | Bucharest Hubb: 4.4 la 9 recenzii, criteriile 3.2 / 4.4 / 4.6 / 5.0 / 4.8, exact ca în API. Programul apare când există (Starbucks: „Mo-Fr 08:00-21:00”). Cardul nu arată lista de recenzii (vine cu F5) |
| T03 | Detalii din listă | Click pe un loc din lista laterală | Harta se centrează pe loc, cardul de detalii se deschide | OK | Pinul ajunge în mijlocul zonei libere (lângă card), zoom 15, cardul se deschide |
| T04 | Filtru tip | Aleg „Biblioteci” | Pe hartă și în listă rămân doar bibliotecile (32); titlul listei arată „32 din 156 locuri” | OK | 32 de pini albaștri, 32 de locuri în listă, titlul „32 din 156 locuri” |
| T05 | Filtru note (S1) | Liniște ≥ 4 și Prize ≥ 4 | Rămân doar locurile cu ambele medii ≥ 4 (3 locuri: Bucharest Hubb, Biblioteca Dimitrie Bolintineanu, Throwback Coffee House); apare mesajul că locurile fără recenzii sunt ascunse | OK | Exact cele 3 locuri, titlul „3 din 156 locuri”, mesajul „Locurile fără recenzii sunt ascunse când filtrezi după rating.” |
| T06 | Fără rezultate | Toate criteriile ≥ 5 | 0 locuri; mesajul „Niciun loc nu se potrivește filtrelor” + buton „Resetează filtrele” care readuce toate locurile | OK | Mesajul și butonul apar, pe hartă 0 pini; după click revin cele 156 de locuri și cursoarele la „oricât” |
| T07 | Locația mea (S1) | „Folosește locația mea”, permit accesul | Apare poziția pe hartă, lista se sortează după distanță, primul loc e marcat „Cel mai aproape”, harta încadrează poziția și locul | OK | Din Universitate: primul este Starbucks, 81 m, cu eticheta; al doilea Bernschutz&Co, 111 m (loc din lista echipei, „nou”). Toate cele 156 de locuri sunt ordonate crescător, iar distanțele coincid (±1 %) cu un calcul haversine independent; poziția și locul sunt amândouă în cadru |
| T08 | Locație refuzată | „Folosește locația mea”, refuz accesul | Mesaj de eroare clar + posibilitatea de a alege punctul pe hartă | OK | „Nu ai permis accesul la locație. Poți alege un punct pe hartă.”; după refuz, alegerea pe hartă merge |
| T09 | Alegere pe hartă | „sau alege un punct pe hartă”, click pe hartă | Poziția se mută în punctul ales; distanțele se recalculează | OK | Banner „Dă click pe hartă acolo unde ești”; după click primul loc devine Bernschutz&Co (73 m), ca în calculul independent; „Șterge” readuce ordonarea „după rating” |
| T10 | Cel mai apropiat cu filtre (S1) | Locație setată + „Cafenele” + Liniște ≥ 4 | Rămân 3 cafenele (Throwback Coffee House, Tucano Coffee, Dolce Nera Coffee & More); cel mai apropiat evidențiat este Throwback Coffee House, la 2,7 km de Universitate; distanța se verifică cu un calcul independent (haversine) sau cu instrumentul de măsurare | OK | Ordinea și distanțele (2,7 / 4,1 / 4,1 km) coincid cu calculul independent; doar Throwback are eticheta „Cel mai aproape”. Notă: `places:nearest` (API) cu `type = cafe` ar întoarce Starbucks, pentru că nu primește notele (BUG-04) |
| T11 | Dashboard (S6) | Meniul „Statistici” | Se afișează cifrele (156 de locuri, 138 cu recenzii, 670 de recenzii, 45 de studenți, media 3.32), top 10, mediile pe tip, recenziile pe săptămână și comparația unui loc | OK | Cifrele de mai sus, 4 grafice, Top 10 identic cu un calcul independent pe `stats:dashboard`. Mici defecte vizuale (BUG-17, BUG-18), rezolvate și re-verificate pe 16.12.2026: etichetele graficului pe săptămâni nu se mai suprapun, iar „Compară un loc” scrie „1 recenzie” |
| T12 | Dashboard – filtre | Tip „Biblioteci”, criteriu „Liniște”, minim 5 recenzii | Locuri pe hartă 32, recenzii 224, studenți 44, media Liniște 4.44; Top 10 are 10 biblioteci din cele 26 cu ≥ 5 recenzii, primul fiind Biblioteca pentru copii și Tineret „Ion Creangă” (5.00, 8 recenzii); culorile tipurilor rămân aceleași | OK | Valorile coincid cu calculul independent. Graficele conțin doar albastru (#2563eb), fără portocaliu sau verde |
| T13 | Dashboard – BD goală | BD fără recenzii | Mesajul „Încă nu există recenzii” + buton pentru datele demonstrative | OK | Rulat după `importData:clearTestData`: mesajul și butonul „Arată datele demonstrative” apar; după click: 156 / 138 cu recenzii / 670 / 45 / 3.32 |
| T14 | Recenzie fără cont | Încerc să scriu o recenzie | Mi se cere autentificarea | BLOCAT (F5) | Nu există formular de recenzie în interfață (nici cu cont). Partea de server: vezi T90 |
| T15 | Funcții de admin ascunse | Caut opțiunile de admin | Nu apar în interfață | OK | Trivial până la F9: nici ca vizitator, nici ca administrator nu există opțiuni de administrare (meniu: Hartă, Statistici; apare doar insigna „admin”). Se reia după F9 |
| T16 | Locurile din lista echipei (13) | Caut în listă și pe hartă cele 13 locuri adăugate din lista echipei, deschid cardul fiecăruia | Fiecare apare în listă, cu pinul la coordonatele din `manual-places.json`, cu adresa și descrierea corecte; Camera din Față are adresa „Strada Dimitri Ivanovici Mendeleev 22” și apare o singură dată | OK | Toate cele 13 verificate (listă, poziția pinului cu toleranță 1e-5°, adresă, descriere). NOI Coffee Bar – Carol și FORMA au poziția aproximativă (~30–40 m) |
| T17 | Locuri închise definitiv | Deschid AYO Café, Acuarela, Bob George | Cardul arată „închis definitiv” în descriere | OK | „Cafenea · închis definitiv”, „Restaurant · închis definitiv”, „Închis definitiv”. Interfața nu le deosebește altfel (pin identic, pot ieși „Cel mai aproape”): BUG-16 |
| T18 | `places:seed` a dispărut | Apelez `places:seed` din client; caut „exemplu” în locuri | Eroare „Could not find public function”; nu există locuri „exemplu”; Biblioteca Centrală Universitară apare o singură dată | OK | Verificat: funcția nu mai există (commit `aaf6666`), 0 locuri „exemplu”, un singur „Biblioteca Centrală Universitară Carol I” |

## Student

| ID | Scenariu | Pași | Rezultat așteptat | Stare | Rezultat R1 |
| --- | --- | --- | --- | --- | --- |
| T20 | Cont nou | „Intră în cont” → „Creează cont” cu username + parolă | Contul se creează, numele apare în bara de sus | OK | Avatar cu inițiala, numele și butonul „Ieșire”; rolul implicit este student |
| T21 | Autentificare | Deconectare, apoi autentificare cu username + parolă; încerc și o parolă greșită | Sesiunea se reia și rămâne după reîncărcarea paginii; parola greșită dă un mesaj de eroare, fără să spună dacă username-ul există | OK | Sesiunea rămâne după reîncărcare. Parola greșită și un username inexistent dau același mesaj în interfață: „Username sau parolă greșită.” (API-ul întoarce coduri diferite, BUG-20) |
| T22 | Recenzie nouă (S2) | Selectez o bibliotecă, completez cele 5 note + comentariu, salvez | Recenzia apare în listă; mediile locului se actualizează pe hartă și în dashboard fără reîncărcare | BLOCAT (F5) | Nu există formular. Prin API, `reviews:add` a actualizat fără reîncărcare cardul deschis (3.0; „1 recenzie”) și dashboard-ul din alt browser (671 de recenzii); vezi T46 |
| T23 | Recenzie invalidă | Las un criteriu necompletat / trimit o notă 0 sau 6 prin API | Formularul arată eroarea; serverul răspunde „Rating invalid pentru <criteriu> (1-5)” | BLOCAT (interfață F5) | Partea de server: OK, vezi T93 |
| T24 | A doua recenzie la același loc | Scriu din nou o recenzie la același loc | Prima recenzie este înlocuită, nu dublată; `reviewCount` nu crește | OK | Prin API: după a doua recenzie a aceluiași student, `reviewCount` rămâne 1 și comentariul e cel nou; un al doilea student duce `reviewCount` la 2 și mediile la media celor două |
| T25 | Editare / ștergere recenzie proprie | Modific apoi șterg recenzia | Mediile se recalculează | BLOCAT (B6, F5) | Nu există funcție de ștergere sau editare separată în `reviews.ts` (doar `add`, care înlocuiește) |
| T26 | Favorite (S3) | Adaug 3 locuri la favorite, deschid pagina Favorite | Cele 3 locuri apar în listă și sunt evidențiate pe hartă; a doua apăsare le scoate | BLOCAT (F10) | Nu există interfață. Backend: `favorites:toggle` adaugă și scoate corect, `favorites:mine` le întoarce |
| T27 | Acces admin refuzat | Apelez `places:create` prin API cu tokenul de student | Eroare „Doar adminul poate face asta” | OK | Rulat cu token de student (script Node, nu Postman); vezi și T91. Colecția Postman (B12) rămâne de făcut |

## Administrator

| ID | Scenariu | Pași | Rezultat așteptat | Stare | Rezultat R1 |
| --- | --- | --- | --- | --- | --- |
| T30 | Adăugare loc (S4) | Mod admin → click pe hartă → formular → Salvează | Locul apare imediat pe hartă, și în alt browser deschis în paralel | BLOCAT (F9) | Nu există mod admin. `places:create` prin API: locul apare imediat în browserul deschis (157 de locuri), vezi T46 |
| T31 | Coordonate invalide | `places:create` cu lat = 100 | Eroare „Coordonate invalide” | OK | Ca administrator: lat = 100, lng = 200 și lat = NaN dau „Coordonate invalide”; la fel `places:update` cu lat = 91. Nu se creează nimic |
| T32 | Mutare / editare loc | Trag punctul în altă poziție, schimb programul | Poziția și detaliile se salvează; distanțele se recalculează | BLOCAT (F9) | Nu există interfață. `places:update` prin API: numele, programul și poziția se schimbă live în card și pe hartă (T46) |
| T33 | Ștergere loc | Șterg un loc cu recenzii și favorite | Locul dispare; recenziile și favoritele lui sunt șterse | OK | Prin API, pe un loc de test cu 2 recenzii și 2 favorite: locul, recenziile și favoritele dispar (verificat în tabelele `reviews` și `favorites`: 670 de recenzii, 0 orfane); dispare și din browserul deschis |
| T34 | Moderare recenzie (S5) | Șterg o recenzie spam | Recenzia dispare, mediile se recalculează | BLOCAT (B6, F9) | Nu există funcție de ștergere a recenziilor |
| T35 | Rolul de administrator | Cont nou → `admin:makeAdmin` | Contul nou e „student”; după `makeAdmin` e „admin” și are insigna „admin” în bara de sus; `makeAdmin` nu se poate apela din client (T92) | OK | Rolul s-a schimbat doar după `makeAdmin`; insigna „admin” apare |

## Date, import și performanță

| ID | Scenariu | Pași | Rezultat așteptat | Stare | Rezultat R1 |
| --- | --- | --- | --- | --- | --- |
| T40 | Import fără duplicate | Rulez `importData:places` de două ori | A doua rulare: `added: 0, updated: 0, skipped: 156` | OK | Ambele rulări au dat `{added: 0, updated: 0, skipped: 156}`; locurile au rămas neschimbate. Prima rulare pe o BD cu 143 de locuri (`added: 13, updated: 1, skipped: 142`) nu s-a repetat, BD avea deja 156 |
| T41 | Import date de test | `importData:testData` | 46 de utilizatori, 670 de recenzii, 138 de locuri actualizate; mediile din `places` = mediile din dashboard și = media brută din `test-data.json`, cu toleranță ±0,01 (`avgRatings` e rotunjit la 2 zecimale) | OK | `{users: 46, reviews: 670, placesUpdated: 138, reviewsWithoutPlace: 0}`. Diferența maximă față de media brută și față de dashboard: 0,005; numărul de recenzii se potrivește la toate cele 138 de locuri; media generală 3.32. A doua rulare: 0 recenzii noi |
| T42 | Ștergere date de test | `importData:clearTestData` | Recenziile fictive dispar, mediile locurilor revin la 0 | OK | `{users: 46, reviews: 670, placesUpdated: 138}`; toate cele 156 de locuri au `reviewCount` 0 și medii 0; conturile reale nu au fost atinse; a doua rulare: `{0, 0, 0}`. Reimportul a readus exact starea de dinainte |
| T43 | Timp de încărcare | Prima deschidere, cache gol, rețea „Fast 4G” | Harta interactivă în < 5 s | FAIL (BUG-14) | Build de producție, cache dezactivat, Fast 4G emulat (9 Mbps jos / 1,5 Mbps sus / 170 ms): lista apare după 7,6 s, harta cu toți pinii după 12,5–13,0 s; 3,3 MB și ~418 cereri (multe către `js.arcgis.com`). Fără limitare: 0,7 s și 1,8 s. Măsurat în Chromium headless cu randare software, deci cifra pentru hartă e orientativă; lista (rețeaua) e cea care depășește |
| T44 | Telefon | T01–T11 pe ecran de 390 px | Lista sub hartă, cardul de detalii jos, graficele încap pe lățime, nimic tăiat | FAIL (BUG-15) | Emulare 390 × 844: lista e sub hartă, cardul apare jos și locul selectat rămâne vizibil, filtrele și „Folosește locația mea” merg, graficele și cifrele din Statistici încap. Dar bara de sus nu încape: butonul „Intră în cont” e comprimat pe 3 rânduri, pagina are scroll orizontal (404 px), iar după autentificare numele și „Ieșire” ies din ecran (551 px) |
| T45 | Date reale = date demonstrative | Compar cifrele din „Date reale” cu „Date demonstrative” | Cifrele agregate sunt identice (156 de locuri, 670 de recenzii, 45 de studenți, media 3.32) | OK | Identice; diferă doar fereastra graficului pe săptămâni |
| T46 | Actualizare în timp real | Două browsere deschise; schimb datele prin API | Lista, harta, cardul și Statistici se actualizează fără reîncărcare | OK | Prin API: loc nou (lista 156 → 157), recenzie nouă (cardul deschis și Statistici din alt browser: 670 → 671), loc modificat (nume, program, poziție), loc șters (dispare, cardul se închide, Statistici revine la 156 / 670) |

## Check-in (B13, F12)

Funcționalitatea există din commit-urile `03b4596` (backend) și `74c5a88` (interfață). Fiecare caz are un test automat în `checkins.test.ts` (coloana „Acoperire automată”); „Rezultat R3” se completează după rularea manuală în interfață (agentul QA).

| ID | Scenariu | Pași | Rezultat așteptat | Acoperire automată | Stare | Rezultat R3 |
| --- | --- | --- | --- | --- | --- | --- |
| T50 | Check-in reușit (S7) | Locație simulată la ≤ 150 m de o bibliotecă → „Check-in aici”, aglomerare 4 | Check-in salvat; „1 student aici acum” apare imediat în detalii, pe marker și într-un al doilea browser | „check-in la 100 m trece”, `placeNow` | DE RULAT (R3) | *(de completat de QA)* |
| T51 | Prea departe | Locație simulată la 500 m de loc | Eroare „Ești prea departe de loc pentru check-in (N m; maximum 150 m)”; contorul nu se schimbă | „la 200 m e refuzat” | DE RULAT (R3) | *(de completat de QA)* |
| T52 | Fără cont / fără locație / loc închis | Check-in neautentificat; apoi cu locația refuzată; apoi la un loc închis | „Neautentificat” / „Intră în cont ca să faci check-in”; eroare de locație; „Locul este închis” | „erori: neautentificat, loc inexistent, loc închis, aglomerare invalidă” | DE RULAT (R3) | *(de completat de QA)* |
| T53 | Un singur check-in activ | Check-in la locul A, apoi la B | Contorul lui A scade, al lui B crește; în „Contul meu” A apare închis | „check-in-ul nou îl închide pe cel vechi” | DE RULAT (R3) | *(de completat de QA)* |
| T54 | Check-out și expirare | „Check-out”; separat, expirarea (funcția programată sau cronul) | Contorul scade o singură dată, fără reîncărcare | „check-out manual și expirarea … nu scad contorul de două ori”, `sweepExpired`, „contorul nu scade sub 0” | DE RULAT (R3) | *(de completat de QA)* |
| T55 | Confidențialitate | Citesc tabelul `checkIns` în dashboard-ul Convex | Nu există coordonatele utilizatorului, doar locul, ora, `distanceM`; în interfață nu apar nume, doar numărul | „nu salvează coordonatele utilizatorului” | DE RULAT (R3) | *(de completat de QA)* |
| T56 | Vizită confirmată | Scriu o recenzie la un loc unde am făcut check-in | Recenzia are eticheta „Vizită confirmată” | `reviews.test.ts`: „verifiedVisit: true doar cu check-in la loc” | DE RULAT (R3) | *(de completat de QA)* |
| T57 | Check-in automat: pornire | Activez „Check-in automat” din meniul contului; locația simulată la ≤ 75 m de un loc deschis, 2 minute | După ~2 minute apare check-in-ul cu eticheta „automat” | logica pură `autoCheckIn.ts` (fără test automat dedicat în `convex/`); partea de server: `auto` în „false implicit pentru auto” | DE RULAT (R3) | *(de completat de QA)* |
| T58 | Check-in automat: plecare | Cu check-in automat activ, mut locația la > 200 m | Se face check-out automat; contorul locului scade | `endCheckIn` (vezi T54) | DE RULAT (R3) | *(de completat de QA)* |
| T59 | După check-out manual | Check-out manual, rămân lângă loc | Nu se refac check-in-uri automate la acel loc până plec la > 200 m | – | DE RULAT (R3) | *(de completat de QA)* |
| T69 | Istoric | „Contul meu” → Istoric → „Șterge istoricul” (confirmare) | Istoricul dispare; un check-in activ este închis | „clearHistory șterge istoricul și închide check-in-ul activ” | DE RULAT (R3) | *(de completat de QA)* |

## Proprietar loc (B14, F13)

Teste automate: `owners.test.ts`, `places.test.ts` (`updateByOwner`), `reviews.test.ts` (`reply`).

| ID | Scenariu | Pași | Rezultat așteptat | Acoperire automată | Stare | Rezultat R3 |
| --- | --- | --- | --- | --- | --- | --- |
| T60 | Cerere de revendicare (S8) | Ca student: „Revendică locul”, completez funcția și contactul | Cererea apare „în așteptare” la „Contul meu” și în Admin → Revendicări | „revendicare: cerută -> aprobată -> myPlaces” | DE RULAT (R3) | *(de completat de QA)* |
| T61 | Cerere dublă / loc cu proprietar / mesaj scurt | A doua cerere la același loc; cerere la un loc cu proprietar; mesaj de 5 caractere | „Există deja o cerere în așteptare pentru acest loc”, „Locul are deja un proprietar”, „Mesajul trebuie să aibă între 10 și 1000 de caractere” | „a doua cerere … refuzată”, „validări și erori la requestClaim” | DE RULAT (R3) | *(de completat de QA)* |
| T62 | Aprobare | Ca admin: aprob cererea | Locul apare în „Locurile mele” (și în bara de sus); decizia are autorul și data | „cerută -> aprobată -> myPlaces”, „aprobarea … deja proprietar e refuzată” | DE RULAT (R3) | *(de completat de QA)* |
| T63 | Respingere | Ca admin: resping cu motiv | Solicitantul vede motivul în „Contul meu”; locul rămâne fără proprietar | „respingerea cu motiv” | DE RULAT (R3) | *(de completat de QA)* |
| T64 | Editare loc propriu | Ca proprietar: schimb programul, adaug un anunț, bifez „Închis temporar” | Modificările apar imediat pentru toți; locul închis temporar iese din „cel mai apropiat” | „updateByOwner: proprietar și admin; ceilalți refuzați; validare” | DE RULAT (R3) | *(de completat de QA)* |
| T65 | Loc străin | `places:updateByOwner` pentru alt loc (Postman) | „Nu ești proprietarul acestui loc” | `updateByOwner`; Postman, folderul „Permisiuni” | DE RULAT (R3) | *(de completat de QA)* |
| T66 | Răspuns la recenzie, fără ștergere | Ca proprietar: răspund la o recenzie; caut opțiunea de ștergere | Răspunsul apare sub recenzie; recenzia nu poate fi ștearsă de proprietar | „reviews:reply: proprietar sau admin; se păstrează la înlocuirea recenziei; text gol șterge”, „reviews:remove: autorul sau adminul” | DE RULAT (R3) | *(de completat de QA)* |
| T67 | Revocare | Ca admin: revoc proprietarul | Locul dispare din „Locurile mele”; editarea e refuzată | „revoke” | DE RULAT (R3) | *(de completat de QA)* |
| T68 | Statisticile locului | Ca proprietar: „Locurile mele” → Statistici | Note pe săptămâni, check-in-uri pe ore și zile, media tipului; un student fără drept primește „Nu ești proprietarul acestui loc” | `stats.test.ts`: „stats:place - permisiuni”, „cifre” | DE RULAT (R3) | *(de completat de QA)* |

## Cereri de modificare (B14, F13)

Teste automate: `editRequests.test.ts`.

| ID | Scenariu | Pași | Rezultat așteptat | Acoperire automată | Stare | Rezultat R3 |
| --- | --- | --- | --- | --- | --- | --- |
| T101 | Propunere de adresă / program | Ca student: „Propune o modificare”, schimb adresa și programul, trimit | Cerere „în așteptare” în „Contul meu”; Admin → Cereri de modificare arată „acum” și „propus” | „validări: cleanPlaceFields, mesaj lung, loc inexistent, neautentificat” | DE RULAT (R3) | *(de completat de QA)* |
| T102 | Mutarea pinului | Aleg „Mută pinul”, click pe hartă la ~300 m | Pin fantomă și distanța; cererea conține `lat` + `lng` | „mutarea pinului la 300 m: aprobată -> locul are noile coordonate, before are vechile” | DE RULAT (R3) | *(de completat de QA)* |
| T103 | Limita de 2 km | Mut pinul la 3 km | „Poziția nouă e prea departe de cea actuală (maximum 2 km)”; la 1999 m e acceptat; sub 1 m e ignorat | „mutare la 3 km refuzată, la 1999 m acceptată, sub 1 m ignorată” | DE RULAT (R3) | *(de completat de QA)* |
| T104 | Fără schimbări / cerere dublă | Trimit fără să schimb nimic; apoi două cereri la același loc | „Nu ai schimbat nimic”; „Ai deja o cerere în așteptare pentru acest loc” | „cerere fără schimbări refuzată; a doua cerere pending refuzată” | DE RULAT (R3) | *(de completat de QA)* |
| T105 | Aprobare | Ca admin: aprob | Locul se schimbă pentru toți, în timp real; cererea apare „aprobată” la autor | prima și ultima din fișier (`before`, „loc șters -> Loc inexistent; re-validare”) | DE RULAT (R3) | *(de completat de QA)* |
| T106 | Respingere cu motiv | Ca admin: resping cu motiv | Locul rămâne neschimbat; autorul vede motivul | „respingere cu motiv; locul rămâne neschimbat; permisiuni” | DE RULAT (R3) | *(de completat de QA)* |
| T107 | Student → decizie | Cu token de student: `editRequests:pending`, `editRequests:decide` | „Doar adminul poate face asta” | Postman, „Permisiuni” | DE RULAT (R3) | *(de completat de QA)* |

## Scraper (D9)

Teste automate: `importData.test.ts` (importul); scraper-ul însuși se verifică pe fișierul rezultat.

| ID | Scenariu | Pași | Rezultat așteptat | Stare | Rezultat |
| --- | --- | --- | --- | --- | --- |
| T70 | Formatul fișierului | Deschid `study-places.geojson` | 197 de locuri (53 / 133 / 11); aceleași proprietăți ca setul D3 + `source`, `sourceId`; coordonate `[lng, lat]` în București; `metadata.sources` cu atribuiri și licențe | OK | Verificat pe fișier: 143 `osm`, 13 `manual`, 41 `overture`; `metadata.counts` = 53 / 133 / 11; locurile din Overture au `sourceId` și nu au `osmId` |
| T71 | Fără duplicate între surse | Caut locuri prezente și în OSM, și în Overture | Apar o singură dată, cu datele OSM (106 duplicate unite în ultima rulare) | OK | Raportul `metadata.overture`: `duplicatesMerged: 106`, `added: 41` |
| T72 | Aplicația nu se schimbă | Import (`importData:places`), apoi T01–T03 | Locurile noi apar pe hartă și în detalii fără modificări de cod | DE RULAT (R3) | *(de completat de QA)* |
| T73 | Import repetat | Rulez importul de două ori | A doua rulare: `added: 0, updated: 0` | OK (automat) | `importData.test.ts`: „importă tot GeoJSON-ul, apoi a doua rulare nu schimbă nimic” |
| T74 | Nu suprascrie editările | Admin / proprietar editează un loc, apoi reimport | Editarea rămâne; importul completează doar `source`, `sourceId`, `website`, `permanentlyClosed` care lipsesc și adresa prelungită | OK (automat) | „un loc existent primește source/sourceId/website lipsă, dar nu suprascrie ce există” |
| T75 | Deduplicare după `sourceId` | Import cu un loc Overture (fără `osmId`) de două ori | Un singur loc | OK (automat) | „deduplică după sourceId când locul nu are osmId (Overture)” |
| T76 | Curatoriere | Caut în GeoJSON locurile excluse (ex. duplicatul Kahve Dünyası, la 7 m de cel din OSM) | Nu apar; sunt în `overture-review.json` cu motivul | OK | 11 excluse aplicate în ultima rulare (fișierul de curatoriere are 16 intrări de excludere) |
| T77 | Locuri închise | AYO Café, Acuarela, Bob George | Pin gri cu „x”, „Închis definitiv” în detalii, nu apar la „cel mai apropiat”, check-in refuzat | DE RULAT (R3) | *(de completat de QA)*; `nearest` și `checkIn` acoperite în `places.test.ts` și `checkins.test.ts` |

## Dashboard: check-in-uri (D10)

Teste automate: `stats.test.ts`, `checkins.test.ts` („stats: ora Bucureștiului (iarna și vara)”).

| ID | Scenariu | Pași | Rezultat așteptat | Stare | Rezultat R3 |
| --- | --- | --- | --- | --- | --- |
| T110 | Secțiunea Check-in-uri | Statistici → Date demonstrative | Ocuparea pe ore (ore de vârf 10–14 și 16–20), zilele săptămânii; „Cele mai pline locuri acum” anunță că „acum” nu există pe datele demonstrative | DE RULAT (R3) | *(de completat de QA)* |
| T111 | Date reale | Statistici → Date reale, după un check-in | „Cele mai pline locuri acum” arată locul cu 1 student | DE RULAT (R3) | *(de completat de QA)* |
| T112 | Filtrul de tip | Biblioteci / Cafenele | Graficele de check-in-uri se filtrează pe tip | DE RULAT (R3) | *(de completat de QA)* |
| T113 | Statisticile locului | Proprietar sau admin: „Locurile mele” / detalii loc | Cele 3 grafice ale locului; ora în fusul Bucureștiului | DE RULAT (R3) | *(de completat de QA)* |

## Testele automate de backend (vitest + convex-test)

`cd app && npm test` rulează **57 de teste în 9 fișiere** (ultima rulare: 57 trecute, 0 picate, ~21 s). Fiecare test folosește o bază de date Convex simulată în memorie (`test.setup.ts`).

| Fișier | Teste | Ce acoperă |
| --- | :---: | --- |
| `auth.test.ts` | 4 | politica de username (3–30 de caractere, caractere permise, prefixul `test_` rezervat), cont creat și autentificare, username luat și parolă scurtă raportate ca de bibliotecă (BUG-19) |
| `places.test.ts` | 9 | `list`, `get`, `listGeoJson`; `filter` și `includeUnrated` (BUG-08); `nearest` (sortare, tip, limită, locuri închise, `minRatings`; BUG-04, BUG-12); `create` / `update` / `updateByOwner` / `remove` cu permisiuni și validare (BUG-11); ștergerea în loturi a unui loc cu multe recenzii (BUG-02) |
| `reviews.test.ts` | 9 | adăugare și înlocuire, erori, `verifiedVisit`, `byPlace` fără `userId` (BUG-13), `mine`, `remove` (autor / admin), `reply`, `forModeration`, mediile corecte cu peste 1000 de recenzii (BUG-03) |
| `favorites.test.ts` | 3 | `toggle`, autentificare și loc existent, `mine` / `ids` |
| `checkins.test.ts` | 10 | raza de 150 m, coordonate nesalvate, erori, un singur check-in activ, expirare și check-out fără dublă scădere, `sweepExpired`, contor ≥ 0, `clearHistory`, `placeNow`, `stats` (ora Bucureștiului) |
| `owners.test.ts` | 5 | ciclul revendicare → aprobare → `myPlaces` → revocare, cerere dublă, loc cu proprietar, validări, permisiuni |
| `editRequests.test.ts` | 6 | mutarea pinului (cu `before`), limita de 2 km, fără schimbări / cerere dublă, validări, respingere cu motiv, aprobare după ștergerea locului |
| `importData.test.ts` | 5 | import idempotent, completarea câmpurilor lipsă fără suprascriere, dedup după `sourceId`, check-in-urile fictive o singură dată (toate încheiate), import și ștergere date de test |
| `stats.test.ts` | 6 | `stats:place`: permisiuni, loc gol, note pe săptămâni și media tipului, check-in-uri pe ore și zile (iarna +2 h, vara +3 h); `stats:dashboard` compatibil |

## Postman (B12)

Colecția `app/postman/StudySpots.postman_collection.json`, rulată cu Postman CLI 1.87.0 pe backend-ul local (`./postman/run.sh` creează un admin de test, rulează colecția și o curăță): **129 de cereri, 211 de aserțiuni, 0 picate**, ~4,6 s. Folderele: Public, Autentificare, Neautentificat, Permisiuni, Admin A (loc de test), Student, Admin B (decizii și curățare).

| ID | Scenariu | Rezultat |
| --- | --- | --- |
| T120 | Colecția completă | OK: 129 / 129 cereri, 211 / 211 aserțiuni |
| T121 | Erori `ConvexError` | OK: mesajele în română apar în `errorData` (BUG-10), fără stack |
| T122 | Autentificare | OK: nume deja folosit, caractere invalide, prefix `test_`, prea scurt / lung, parolă scurtă; la sign-in cu utilizator inexistent răspunsul este `USER_NOT_FOUND`, nu `INVALID_CREDENTIALS` (BUG-20) |
| T123 | Permisiuni | OK: studentul primește „Doar adminul poate face asta” la funcțiile de admin; `updateByOwner` la un loc străin: „Nu ești proprietarul acestui loc” |
| T124 | Curățare | OK: colecția readuce mediile și `reviewCount` la valorile inițiale; rămân doar conturile `pm_*` și cererile deja decise |

## Autentificare – cazuri negative

Rulate în interfață (T83 și partea de mesaje) și prin API (`auth:signUpWithUsernamePassword`, `auth:signInWithUsernamePassword`).

| ID | Scenariu | Pași | Rezultat așteptat | Stare | Rezultat R1 |
| --- | --- | --- | --- | --- | --- |
| T80 | Parolă prea scurtă | „Creează cont” cu o parolă de 9 caractere, apoi una de 10 | 9 caractere: „Parola trebuie să aibă cel puțin 10 caractere.”; 10 caractere (necomună): contul se creează | OK | Mesajul exact apare; 10 caractere sunt acceptate; o parolă goală e refuzată la fel; parola cu spațiu la început: „Parola nu poate începe sau se termina cu spațiu” |
| T81 | Parolă prea comună | Parola „1234567890” sau „password123” | „Parola e prea comună, alege alta.” | OK | Ambele refuzate (`PASSWORD_TOO_COMMON`) |
| T82 | Username deja luat | Creez un cont cu un username existent, apoi cu altă capitalizare | „Username-ul e deja folosit.” în ambele cazuri | OK | Identic, `QA_Student1` și `QA_STUDENT1` sunt refuzate; autentificarea nu ține cont de majuscule |
| T83 | Confirmare diferită | Parolele din cele două câmpuri nu coincid | „Parolele nu coincid.”, fără cerere către server | OK | Mesajul apare; contul nu s-a creat (verificat prin API: `USER_NOT_FOUND`) |
| T84 | Limitarea încercărilor | Repet autentificări greșite la același cont | După câteva încercări: „Prea multe încercări. Mai încearcă peste N secunde.”; nici parola corectă nu merge până expiră | OK | Mesajul apare la a 6-a încercare (greșită sau nu) în același minut; blocarea durează ~60 s; alte conturi nu sunt afectate. Fiecare încercare consumă un jeton din 5, cu reîncărcare de 1 pe minut (vezi BUG-20) |
| T85 | Utilizator fictiv | Autentificare cu `test_alex.d`, cu și fără parolă | Refuzat cu același mesaj ca o parolă greșită | OK | Refuzat în interfață („Username sau parolă greșită.”) și prin API (`USER_NOT_FOUND`) |
| T86 | Deconectare | „Ieșire”, apoi reîncarc pagina | Apare „Intră în cont”, numele dispare; după reîncărcare rămân deconectat; popover-ul se închide la Escape și la click în afară | OK | Totul confirmat; în `localStorage` nu rămân chei de autentificare |
| T87 | Username invalid | Creez conturi cu username de un caracter, cu spațiu sau „!” în interior, cu spații la margini, gol, de 1000 de caractere | Toate refuzate cu mesaj | FAIL (BUG-19) | Refuzate: gol, spații la margini, > 100 de caractere. Acceptate: „a”, „qa user!”, un username de 80 de caractere |

## Securitate și validare (prin API)

| ID | Scenariu | Pași | Rezultat așteptat | Stare | Rezultat R1 |
| --- | --- | --- | --- | --- | --- |
| T90 | Apeluri fără token | `reviews:add`, `favorites:toggle`, `places:create`, `places:update`, `places:remove` fără autentificare; `favorites:mine`, `users:me` | Mutațiile dau eroare „Neautentificat”; `favorites:mine` întoarce `[]`, `users:me` întoarce `null` | OK | Exact așa |
| T91 | Student → funcții de admin | Cu tokenul unui student: `places:create`, `places:update`, `places:remove` | Eroare „Doar adminul poate face asta”; baza de date neschimbată | OK | Cele 3 apeluri refuzate; 156 de locuri, nume neschimbat |
| T92 | Funcții interne din client | Apelez din client `admin:makeAdmin`, `importData:places`, `importData:testData`, `importData:clearTestData`, `users:createUser` | Eroare „Could not find public function” | OK | Toate 5 refuzate; locurile au rămas 156 |
| T93 | Note invalide | `reviews:add` cu nota 3.5, NaN, 0, 6, −1, Infinity, text, null, criteriu lipsă, criteriu în plus | Eroare; nicio recenzie salvată | OK | 3.5, NaN, 0, 6, −1, Infinity: „Rating invalid pentru <criteriu> (1-5)”. Text, null, criteriu lipsă sau în plus: eroare de validare a argumentelor. `reviewCount` a rămas 0 |
| T94 | Comentariu prea lung | Comentariu de 2001, apoi de 2000 de caractere | 2001: „Comentariu prea lung”; 2000: acceptat | OK | Exact așa |
| T95 | Identificatori de loc greșiți | `placeId` = „abc”, gol, id dintr-alt tabel, id al unui loc șters | Eroare în toate cazurile | OK | „abc”, gol și id din alt tabel: eroare de validare (`v.id("places")`); loc șters: „Loc inexistent” la `reviews:add`, `favorites:toggle` și `places:remove` |
| T96 | XSS | Loc cu numele `<img src=x onerror=window.__xss=1>`, adresa `"><svg onload=...>`, descrierea cu `<script>`; recenzie cu `<img onerror>` și `<script>` în comentariu | Textul apare literal, nu se execută nimic (`window.__xss` rămâne nedefinit) | OK | În listă, card, Statistici (tabel, legendă, listă „Compară un loc”) apare ca text; niciun `img`, `svg` sau `script` nou în pagină. Comentariile nu se afișează încă nicăieri; textul e salvat literal pe server, iar la afișarea viitoare (F5) trebuie păstrat ca text |
| T97 | `places:nearest` cu valori limită | lat = 100, −90.5, lng = 181, NaN, Infinity; `limit` = 0, −5, 1.5, 50, Infinity, NaN; `type` = „bar” | Coordonatele greșite: „Coordonate invalide”; `limit` greșit: valoare implicită sau eroare, nu listă goală | FAIL (BUG-12) | Coordonatele: corect. `limit` 0, −5, 1.5 dau 1 rezultat; 50 și Infinity dau 20; **NaN dă 0 rezultate**. Rezultatele coincid cu calculul independent. `type` greșit: eroare de validare |
| T98 | Validare la creare / editare loc | Ca administrator: `places:create` cu nume gol; `places:update` cu nume gol sau de 100000 de caractere | Refuzate | FAIL (BUG-11) | `create` cu nume gol: „Numele e obligatoriu”. `update` cu nume gol și cu 100000 de caractere: acceptate |
| T99 | Date personale în recenzii | `reviews:byPlace` fără autentificare | Întoarce autorul ca nume, nu identificatorul brut | FAIL (BUG-13) | Întoarce `userId` brut (și `_id`, `placeId`) pentru oricine, fără nume |
| T100 | Forma erorilor | Citesc mesajul primit de client la o eroare | Mesaj scurt, în română, fără detalii interne (`ConvexError`) | FAIL (BUG-10) | Pe deployment-ul local mesajul vine ca „Server Error Uncaught Error: Neautentificat at requireUser (../../convex/users.ts:32:9) …”, adică cu stack și căi. Pe un deployment de producție Convex ascunde mesajul („Server Error”); nu s-a putut verifica, nu avem deployment de producție |

Testele marcate „prin API” se rulează cu colecția Postman din B12 (`POST /api/query`, `/api/mutation`; vezi secțiunea Postman). În R1 au fost rulate cu scripturi Node (`ConvexHttpClient`); acum sunt acoperite și de colecția Postman și de testele automate.

# 🐞 Lista de bug-uri

BUG-01…BUG-09 au fost găsite la revizuirea codului din 2 decembrie 2026, iar BUG-10…BUG-20 în runda R1 din 16 decembrie 2026 (reproduse pe rularea locală). Descrierile sunt cele de la găsire; coloana „Stare” arată situația din codul final. Severitate: **Mare** = blochează un scenariu, **Medie** = rezultat greșit într-un caz real, **Mică** = caz limită sau cosmetic.

| ID | Unde | Descriere | Severitate | Responsabil | Stare |
| --- | --- | --- | --- | --- | --- |
| BUG-01 | `convex/places.ts` – `seed` | `places:seed` adăuga 3 locuri inventate (inclusiv Biblioteca Centrală Universitară, care există deja în GeoJSON) și era o mutation publică, fără autentificare. Rulat după `importData:places`, dubla locul pe hartă | Medie | Dobrin David Marius | rezolvat (`seed` șters în `aaf6666`; verificat în T18) |
| BUG-02 | `convex/places.ts` – `remove` | Se șterg cel mult 500 de recenzii și 500 de favorite, apoi se șterge locul. Dacă un loc are mai multe, rămân recenzii care trimit la un loc inexistent. Propunere: refuz ștergerea dacă au rămas, sau ștergere în mai mulți pași (scheduler). | Mică | Dobrin David Marius | rezolvat: `places:remove` șterge locul imediat, iar `places:cleanupOrphans` șterge în loturi de 200 și se reprogramează singură; test „BUG-02” în `places.test.ts` (loc cu multe recenzii) și curățarea din Postman |
| BUG-03 | `convex/reviews.ts` – `add` | Mediile se recalculează din primele 1000 de recenzii ale locului. Peste 1000, media e greșită. Propunere: actualizare incrementală (suma + număr) în loc de recitire. | Mică | Dobrin David Marius | rezolvat: `recomputePlaceRatings` citește toate recenziile locului (fără limita de 1000), în aceeași tranzacție; test „BUG-03” în `reviews.test.ts` (peste 1000 de recenzii). Nu s-a ales varianta incrementală |
| BUG-04 | `convex/places.ts` – `nearest` | Query-ul primește doar `type`, nu și notele minime. Interfața calculează oricum cel mai apropiat loc în browser (operatorul geodezic ArcGIS) pe lista deja filtrată, deci funcționează; trebuie aliniate documentația și API-ul. | Mică | Dobrin David Marius | rezolvat: `places:nearest` primește `minRatings` (și `type`, `limit`); testat în `places.test.ts` („nearest”) și Postman |
| BUG-05 | interfață | Nu există încă formularul de recenzie (F5), favoritele (F10) și modul admin (F9). Scenariile S2–S5 nu se pot testa din browser. | Mare | Rusu Andrei Alexandru | rezolvat în cod: formularul de recenzie (F5), favoritele (F10) și modul admin (F9) există; de verificat în interfață la R3 |
| BUG-06 | `convex/reviews.ts` | Lipsesc editarea / ștergerea recenziei proprii și ștergerea de către admin (B6). | Medie | Dobrin David Marius | rezolvat: `reviews:add` (editare prin înlocuire), `remove` (autor / admin), `forModeration`, `reply`; `reviews.test.ts`, Postman |
| BUG-07 | build | Pachetul JavaScript principal are peste 1 MB (ArcGIS). Propunere: încărcarea separată (`import()`) a paginii Statistici și a widget-urilor ArcGIS folosite rar. | Mică | Rusu Andrei Alexandru | rezolvat: harta ArcGIS, Statistici și paginile contului sunt chunk-uri separate; chunk-ul de intrare a scăzut de la 917,65 kB (gzip 261,62) la 409,59 kB (gzip 122,74), CSS-ul de la 389,78 kB la 28,21 kB (`vite build`) |
| BUG-08 | filtre | Locurile fără recenzii au mediile 0, deci dispar la orice filtru de notă. Comportamentul e intenționat și e explicat în interfață (confirmat în T05), dar trebuie confirmat cu echipa (alternativă: o opțiune „include locurile fără recenzii”). | Mică | Rusu Andrei Alexandru, Susai Florian | rezolvat: opțiunea „Include locurile fără recenzii” în filtre (`includeUnrated` în `places:filter`); `places.test.ts` |
| BUG-09 | `README.md` | Pașii de rulare recomandau `places:seed` în loc de `importData:places` (vezi BUG-01). | Mică | Susai Florian | rezolvat (README-ul nu mai menționează `places:seed`) |
| BUG-10 | `convex/*.ts` – toate erorile | Erorile se aruncă cu `Error` simplu, nu cu `ConvexError`. Pe deployment-ul local clientul primește mesajul împreună cu stack-ul și căile fișierelor („Uncaught Error: Neautentificat at requireUser (../../convex/users.ts:32:9)”); pe un deployment de producție Convex ascunde mesajul („Server Error”), deci mesajele în română nu ajung la utilizator. Interfața de azi nu apelează încă aceste mutații, dar formularele F5, F9, F10 vor avea nevoie de ele (T100) | Medie | Dobrin David Marius | rezolvat: toate erorile sunt `ConvexError` cu mesaj în română (`errors.ts`); Postman verifică `errorData`. Comportamentul pe un deployment de producție nu a putut fi verificat (nu există încă) |
| BUG-11 | `convex/places.ts` – `update` | `places:update` acceptă `name = ""` (confirmat: se salvează un loc fără nume) și un nume de 100000 de caractere; `create` verifică numele gol, dar nici el nu are limite de lungime (T98) | Mică | Dobrin David Marius | rezolvat: `placeFields.ts` (nume nevid, limite de lungime, site `http(s)`, poziție în București) folosit de `create`, `update`, `updateByOwner` și cererile de modificare; `places.test.ts`, `editRequests.test.ts` |
| BUG-12 | `convex/places.ts` – `nearest` | `limit = NaN` întoarce o listă goală (0 rezultate). `limit` 0, negativ sau cu zecimale dă 1, iar peste 20 dă 20 (T97) | Mică | Dobrin David Marius | rezolvat: `nearest` cere `limit` întreg între 1 și 20 („Limita trebuie să fie un număr întreg între 1 și 20”), inclusiv pentru NaN; `places.test.ts` („BUG-12”) |
| BUG-13 | `convex/reviews.ts` – `byPlace` | Query-ul e public și întoarce `userId` brut, fără numele autorului. Pentru afișarea recenziilor (F5) trebuie întors numele de utilizator, nu identificatorul (T99) | Mică | Dobrin David Marius | rezolvat: `reviews:byPlace` întoarce `username`, fără `userId`; `reviews.test.ts` („BUG-13”), Postman |
| BUG-14 | încărcarea aplicației (`src/MapView.tsx`, ArcGIS) | Cu cache gol și Fast 4G emulat, lista apare după 7,6 s și harta cu pinii după 12,5–13 s (cerința: < 5 s). Se descarcă 3,3 MB în ~418 de cereri, multe fișiere ArcGIS de pe `js.arcgis.com` (de exemplu un fișier `.wasm` de 686 kB). Propuneri: `assetsPath` local sau încărcare amânată a modulelor ArcGIS, afișarea listei înainte de hartă (T43) | Medie | Rusu Andrei Alexandru | rezolvat în cod: harta ArcGIS încărcată leneș, lista apare înaintea hărții, chunk-ul de intrare 409,59 kB (gzip 122,74); remăsurarea cu Fast 4G emulat rămâne de făcut la R3 (cifrele R1: 7,6 s lista, 12,5–13 s harta) |
| BUG-15 | `src/` – bara de sus (`.topbar`, `.auth`) | Pe 390 px butonul „Intră în cont” e comprimat pe 3 rânduri și iese din ecran, iar pagina are scroll orizontal (404 px). După autentificare, numele și butonul „Ieșire” ies din ecran (551 px), deci pe telefon nu te poți deconecta fără scroll orizontal. Fereastra de autentificare iese cu ~13 px din ecran (T44) | Medie | Rusu Andrei Alexandru | rezolvat în cod: bara de sus și meniul contului s-au refăcut pentru 390 px; de verificat la R2 (emulare, apoi telefoane reale) |
| BUG-16 | interfață + date (3 locuri) | AYO Café, Acuarela și Bob George sunt închise definitiv, dar apar pe hartă ca oricare altul (același pin, intră în „Cel mai aproape”); mențiunea „închis definitiv” e doar în descriere (T17). Propunere: pin gri / etichetă, sau excludere din „cel mai apropiat” | Mică | Rusu Andrei Alexandru, Susai Florian | rezolvat: `permanentlyClosed` în schemă; pin gri cu „x”, mesaj „Închis definitiv”, excluse din `places:nearest`, check-in refuzat („Locul este închis”); `places.test.ts`, `checkins.test.ts` |
| BUG-17 | `src/dashboard` – graficul pe săptămâni | Când ultimele valori sunt 0 (pe datele reale, după 25 nov.), etichetele de la capătul liniilor („Biblioteci 0”, „Cafenele 0”, „Coworking 0”) se suprapun, iar cea de jos e tăiată (T11) | Mică | Susai Florian | rezolvat (16.12.2026): eticheta de capăt își calculează spațiul din dreapta din lățimea textului măsurat, iar etichetele apropiate se desfac pe verticală și rămân în interiorul graficului (`endLabels` din `charts.ts`); re-verificat în browser pe datele reale și pe cele demonstrative, la 1366 și 390 px |
| BUG-18 | `src/dashboard` – „Compară un loc” | Subtitlul spune „1 recenzii” (pluralul e fixat), la fel eticheta din tooltip; cardul de detalii de pe hartă scrie corect „1 recenzie” (T96, T22) | Mică | Susai Florian | rezolvat (16.12.2026): funcția `reviewsLabel` din `stats.ts` pune acordul din română (1 recenzie, 2–19 recenzii, 20 de recenzii, 100 de recenzii) în subtitlul „Compară un loc”, în tooltip și în „Minim recenzii”; re-verificat în browser (Piata9 și Chic Hub Cafe: „1 recenzie”) |
| BUG-19 | autentificare (`convex/auth.ts`) | Politica de username e prea permisivă: se acceptă „a” (1 caracter), „qa user!” (spațiu și semne) și username-uri de până la 100 de caractere; un cont real poate lua și numele unui utilizator fictiv (`test_alex.d`) (T87) | Mică | Dobrin David Marius | rezolvat: politică proprie de username în `auth.ts` (3–30 de caractere, `A-Za-z0-9._-`, prefixul `test_` rezervat), aplicată pe server; `auth.test.ts`, Postman |
| BUG-20 | autentificare (Convex Auth) | Limitarea încercărilor: cel mult 5 încercări pe minut pe cont, iar încercările reușite consumă și ele jetoane; 6 încercări greșite blochează contul ~60 s (inclusiv parola corectă), deci oricine poate bloca temporar contul altcuiva (risc cunoscut al bibliotecii). În plus, API-ul întoarce `USER_NOT_FOUND` și `INVALID_CREDENTIALS` (interfața le unifică în același mesaj), iar înregistrarea spune oricum „Username-ul e deja folosit” (T84, T21) | Mică | Dobrin David Marius | rămas, risc cunoscut al bibliotecii Convex Auth (limitarea la 5 încercări pe minut pe cont; `USER_NOT_FOUND` vs `INVALID_CREDENTIALS`); Postman a confirmat că la utilizator inexistent API-ul întoarce `USER_NOT_FOUND`; interfața unifică mesajul |

Observații fără număr de bug: pagina scoate o eroare ArcGIS în consolă la fiecare încărcare („Failed to load basemap, id: osm”), deși harta se afișează; la filtrul de tip activ (butonul „Biblioteci” etc.) bulina colorată din buton se pierde pe fundalul albastru.

Bug-uri rezolvate în timpul dezvoltării dashboard-ului (D5), păstrate pentru istoric:

| ID | Descriere | Rezolvare |
| --- | --- | --- |
| BUG-D1 | Etichetele lungi de pe axa graficelor (nume de locuri, „Siguranța zonei”) erau tăiate în stânga, pentru că graficul era desenat înainte să se încarce fontul | graficele se desenează după `document.fonts.ready`, iar numele se scurtează după lățimea graficului |
| BUG-D2 | `stats:dashboard` nu întorcea recenziile pe săptămână și recenzorii, cerute de dashboard | query-ul întoarce formatul `DashboardStats` (`places`, `placeCount`, `reviewers`, `weekly`) plus `truncated`, calculat cu aceeași funcție ca datele demonstrative |
| BUG-D3 | Nu exista nicio cale de a aduce locurile din GeoJSON și recenziile de test în BD (pe hartă apăreau doar cele 3 locuri din `seed`) | funcțiile interne `importData:places`, `importData:testData`, `importData:clearTestData` |

# 🔁 Rundele de testare

| Rundă | Când | Ce se testează | Rezultat |
| --- | --- | --- | --- |
| R0 | 2 dec 2026 | revizuirea codului, build, lint, dashboard pe datele demonstrative (desktop 1280 px și telefon 390 px) | build și lint fără erori; dashboard corect pe ambele lățimi; BUG-01…BUG-08 deschise |
| R1 | 16 dec 2026 | cazurile rulabile T01–T46 și T80–T100 (78 de cazuri în total, cu cele planificate), pe desktop 1366 × 768 (Chromium headless) și T44 în emulare 390 × 844. Mediu: Convex local anonim, Vite dev (build de producție pentru T43), 156 de locuri + date de test. Include T20–T21 după trecerea la autentificarea cu parolă (9 dec 2026) | **43 OK, 7 FAIL, 8 BLOCAT, 20 PLANIFICAT.** FAIL: T43 (BUG-14), T44 (BUG-15), T87 (BUG-19), T97 (BUG-12), T98 (BUG-11), T99 (BUG-13), T100 (BUG-10). BLOCAT: T14, T22, T23, T25, T26, T30, T32, T34 (F5, F9, F10, B6). Bug-uri noi: BUG-10…BUG-20. BUG-01 și BUG-09 rezolvate, BUG-07 parțial rezolvat |
| Automat | 16 dec 2026 | `npm test` (vitest + convex-test) și colecția Postman pe backend-ul local | **57 de teste trecute în 9 fișiere, 0 picate**; Postman: **129 de cereri, 211 de aserțiuni, 0 picate** (Postman CLI 1.87.0); BUG-02…BUG-04, BUG-08, BUG-10…BUG-13, BUG-16, BUG-19 verificate prin teste |
| R2 | după implementare, parțial în emulare | cazurile T01–T11, T20–T22, T26, T44 pe telefon: emulare Chromium 390 × 844 (telefoanele reale rămân pe echipă) | *(de completat cu rezultatele agentului QA: `scratchpad/qa/RESULTS.md`)* |
| R3 | după implementare | cazurile T50–T69 (check-in, proprietar), T101–T107 (cereri de modificare), T72, T77, T110–T113 (scraper, D10) și T14, T22, T23, T25, T26, T30, T32, T34 (recenzii, favorite, modul admin), pe interfața finală (197 de locuri); capturile pentru Ghid | *(de completat cu rezultatele agentului QA)* |
| R4 | L13, după corectarea bug-urilor și publicare | retestarea bug-urilor închise (inclusiv T43, T44, T87, T97–T100) + scenariile S1–S10 pe versiunea publicată, pe telefoane reale | |
