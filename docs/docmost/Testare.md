# Testare

> Responsabil: **Susai Florian** (D7) · testele API cu Postman: **Dobrin David Marius** (B12) · runda R1 rulată pe 16 decembrie 2026; R2–R4 în lucru

Scop: verificăm aplicația cap-coadă pe scenariile S1–S9 (pagina Documentație funcțională și tehnică → Cazuri de utilizare), pe cele patru roluri (vizitator, student, proprietar loc, administrator), pe desktop și pe telefon. Bug-urile găsite se copiază ca și carduri în Trello (coloana **Backlog**, eticheta `bug`), cu ID-ul de aici.

# 🧪 Mediul de test

| Element | Valoare |
| --- | --- |
| Build | branch `fix_florian_v1` (commit `aaf6666` și următoarele), `npx tsc -b` fără erori, `npm run lint` fără avertismente, `vite build` reușit (pachetul principal: 895,18 kB, vezi BUG-07) |
| Backend | deployment Convex local, anonim (`CONVEX_AGENT_MODE=anonymous npx convex dev`, `http://127.0.0.1:3210`). Autentificarea cu parolă a mers fără variabile de mediu JWT în această versiune de Convex Auth |
| Date | `npx convex run importData:places` (156 de locuri: 32 biblioteci, 115 cafenele, 9 coworking) + `npx convex run importData:testData` (46 de utilizatori, 670 de recenzii fictive, 138 de locuri cu recenzii) |
| Conturi | conturi `qa_*` create în timpul testelor (student); `admin:makeAdmin` pentru contul de administrator; `proprietar_test` (după B14: cerere de revendicare aprobată) |
| Desktop | R1: Chromium headless 1366 × 768 (Playwright, randare WebGL software); R3–R4: Chrome și Firefox, ultima versiune, fereastră ≥ 1280 px |
| Telefon | R1: emulare Chromium 390 × 844 cu atingere (nu un telefon real); R2: Chrome pe Android și Safari pe iOS |
| Locație simulată | Piața Universității (44.4355, 26.1025); pentru check-in: coordonatele locului testat |
| Cum s-au rulat | cazurile de interfață cu scripturi Playwright (clicuri, citirea elementelor din pagină, capturi); cazurile „prin API” cu scripturi Node (`ConvexHttpClient`) și `npx convex run` |

Datele de test se pot reface oricând: `importData:clearTestData`, apoi `importData:testData`. După rularea testelor, baza de date a fost readusă la starea inițială (156 de locuri, 46 de utilizatori fictivi, 670 de recenzii).

# ✅ Cazuri de test

Stare: **OK** = trece, **FAIL** = bug (vezi lista de bug-uri), **BLOCAT** = funcționalitatea nu există încă în interfață, **DE RULAT** = se rulează la o rundă ulterioară, **PLANIFICAT** = funcționalitate nouă, încă neimplementată. Coloana „Rezultat R1” conține ce s-a observat la rularea din 16 decembrie 2026.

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

În R1 nu există nimic de rulat: în `app/convex` și `app/src` nu apare nicio funcție de check-in. Toate cazurile rămân PLANIFICAT.

| ID | Scenariu | Pași | Rezultat așteptat | Stare |
| --- | --- | --- | --- | --- |
| T50 | Check-in reușit (S7) | Locație simulată la ≤ 150 m de o bibliotecă → „Check-in aici”, aglomerare 4 | Check-in salvat; „1 student aici acum” apare imediat în detalii, pe marker și într-un al doilea browser | PLANIFICAT |
| T51 | Prea departe | Locație simulată la 500 m de loc → „Check-in aici” | Eroare „Ești prea departe de loc pentru check-in”; contorul nu se schimbă | PLANIFICAT |
| T52 | Fără cont / fără locație | Încerc check-in neautentificat, apoi cu locația refuzată | Mi se cere autentificarea; apoi mesajul că check-in-ul cere acces la locație | PLANIFICAT |
| T53 | Un singur check-in activ | Check-in la locul A, apoi la locul B (ambele la ≤ 150 m) | Contorul lui A scade, al lui B crește; în „istoricul meu” A apare închis | PLANIFICAT |
| T54 | Check-out și expirare | „Check-out”; separat, un check-in lăsat 2 ore (sau durata scurtată în mediul de test) | Contorul scade la check-out și la expirare, fără reîncărcarea paginii | PLANIFICAT |
| T55 | Confidențialitate | Citesc tabelul `checkIns` în dashboard-ul Convex | Nu există coordonatele utilizatorului, doar locul, ora, distanța; în interfață nu apar nume, doar numărul | PLANIFICAT |
| T56 | Vizită confirmată | Scriu o recenzie la un loc unde am făcut check-in | Recenzia are eticheta „Vizită confirmată” | PLANIFICAT |

## Proprietar loc (B14, F13)

În R1 nu există nimic de rulat: nu există cereri de revendicare, `updateByOwner` sau rol de proprietar în cod. Toate cazurile rămân PLANIFICAT.

| ID | Scenariu | Pași | Rezultat așteptat | Stare |
| --- | --- | --- | --- | --- |
| T60 | Cerere de revendicare (S8) | Ca student: „Revendică locul” la o cafenea, completez cererea | Cererea apare cu starea „în așteptare” la mine și în lista adminului | PLANIFICAT |
| T61 | Cerere dublă | A doua cerere la același loc (de la mine sau de la alt cont) | Eroare „Există deja o cerere în așteptare” | PLANIFICAT |
| T62 | Aprobare | Ca admin: aprob cererea | Locul apare în „Locurile mele” ale proprietarului; decizia are autorul și data | PLANIFICAT |
| T63 | Respingere | Ca admin: resping o cerere cu un motiv | Solicitantul vede motivul; locul rămâne fără proprietar | PLANIFICAT |
| T64 | Editare loc propriu | Ca proprietar: schimb programul, adaug un anunț, marchez „închis temporar” | Modificările apar imediat în detaliile locului pentru toți | PLANIFICAT |
| T65 | Loc străin | Ca proprietar: apelez `places:updateByOwner` pentru alt loc (Postman) | Eroare „Nu ești proprietarul acestui loc” | PLANIFICAT |
| T66 | Răspuns la recenzie, fără ștergere | Ca proprietar: răspund la o recenzie; caut opțiunea de ștergere | Răspunsul apare sub recenzie; ștergerea nu există pentru proprietar (doar pentru admin) | PLANIFICAT |
| T67 | Revocare | Ca admin: revoc proprietarul | Locul dispare din „Locurile mele”; editarea e refuzată | PLANIFICAT |

## Scraper (D9)

În R1 nu există scraper multi-sursă: există doar `osm-to-geojson.mjs` și `add-manual-places.mjs` (OpenStreetMap + lista echipei), fără Overture și fără `sourceId`. Toate cazurile rămân PLANIFICAT.

| ID | Scenariu | Pași | Rezultat așteptat | Stare |
| --- | --- | --- | --- | --- |
| T70 | Formatul fișierului | Rulez scraper-ul | GeoJSON valid, aceleași proprietăți ca setul D3 (+ `source`, `sourceId`), coordonate `[lng, lat]` în București, `metadata` cu sursele, atribuirile și licențele | PLANIFICAT |
| T71 | Fără duplicate între surse | Caut locuri prezente și în OSM, și în Overture (ex. Biblioteca Centrală Universitară) | Apar o singură dată, cu datele OSM | PLANIFICAT |
| T72 | Aplicația nu se schimbă | Import (`importData:places`), apoi T01–T03 | Locurile noi apar pe hartă și în detalii fără nicio modificare de cod în interfață | PLANIFICAT |
| T73 | Import repetat | Rulez importul de două ori | A doua rulare nu adaugă nimic (deduplicare după `osmId` / `sourceId`) | PLANIFICAT |
| T74 | Nu suprascrie editările | Admin / proprietar editează un loc, apoi reimport | Editarea rămâne (importul completează doar adresa unui loc existent, și numai dacă noua adresă o prelungește pe cea veche) | PLANIFICAT |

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

Testele marcate „prin API” se rulează cu colecția Postman din B12 (`POST /api/query`, `/api/mutation`). În R1 au fost rulate cu scripturi Node (`ConvexHttpClient`), nu cu Postman; colecția rămâne de făcut.

# 🐞 Lista de bug-uri

BUG-01…BUG-09 au fost găsite la revizuirea codului din 2 decembrie 2026, iar BUG-10…BUG-20 în runda R1 din 16 decembrie 2026 (reproduse pe rularea locală). Severitate: **Mare** = blochează un scenariu, **Medie** = rezultat greșit într-un caz real, **Mică** = caz limită sau cosmetic.

| ID | Unde | Descriere | Severitate | Responsabil | Stare |
| --- | --- | --- | --- | --- | --- |
| BUG-01 | `convex/places.ts` – `seed` | `places:seed` adăuga 3 locuri inventate (inclusiv Biblioteca Centrală Universitară, care există deja în GeoJSON) și era o mutation publică, fără autentificare. Rulat după `importData:places`, dubla locul pe hartă | Medie | Dobrin David Marius | rezolvat (`seed` șters în `aaf6666`; verificat în T18) |
| BUG-02 | `convex/places.ts` – `remove` | Se șterg cel mult 500 de recenzii și 500 de favorite, apoi se șterge locul. Dacă un loc are mai multe, rămân recenzii care trimit la un loc inexistent. Propunere: refuz ștergerea dacă au rămas, sau ștergere în mai mulți pași (scheduler). | Mică | Dobrin David Marius | deschis (din cod, nereprodus în R1: ar fi nevoie de peste 500 de recenzii la un loc) |
| BUG-03 | `convex/reviews.ts` – `add` | Mediile se recalculează din primele 1000 de recenzii ale locului. Peste 1000, media e greșită. Propunere: actualizare incrementală (suma + număr) în loc de recitire. | Mică | Dobrin David Marius | deschis (din cod, nereprodus în R1) |
| BUG-04 | `convex/places.ts` – `nearest` | Query-ul primește doar `type`, nu și notele minime. Interfața calculează oricum cel mai apropiat loc în browser (operatorul geodezic ArcGIS) pe lista deja filtrată, deci funcționează; trebuie aliniate documentația și API-ul. | Mică | Dobrin David Marius | deschis, confirmat în R1 (T10: `nearest` cu `type = cafe` întoarce Starbucks, interfața alege corect Throwback Coffee House) |
| BUG-05 | interfață | Nu există încă formularul de recenzie (F5), favoritele (F10) și modul admin (F9). Scenariile S2–S5 nu se pot testa din browser. | Mare | Rusu Andrei Alexandru | planificat L11–L12; confirmat în R1 (T14, T22, T23, T26, T30, T32 blocate) |
| BUG-06 | `convex/reviews.ts` | Lipsesc editarea / ștergerea recenziei proprii și ștergerea de către admin (B6). | Medie | Dobrin David Marius | planificat L11; confirmat în R1 (T25, T34 blocate) |
| BUG-07 | build | Pachetul JavaScript principal are peste 1 MB (ArcGIS). Propunere: încărcarea separată (`import()`) a paginii Statistici și a widget-urilor ArcGIS folosite rar. | Mică | Rusu Andrei Alexandru | parțial rezolvat: Statistici e acum într-un chunk separat (184,00 kB), iar pachetul principal a scăzut de la 994,78 kB la 895,18 kB (verificat cu `vite build`); rămâne peste 500 kB din cauza ArcGIS |
| BUG-08 | filtre | Locurile fără recenzii au mediile 0, deci dispar la orice filtru de notă. Comportamentul e intenționat și e explicat în interfață (confirmat în T05), dar trebuie confirmat cu echipa (alternativă: o opțiune „include locurile fără recenzii”). | Mică | Rusu Andrei Alexandru, Susai Florian | de discutat |
| BUG-09 | `README.md` | Pașii de rulare recomandau `places:seed` în loc de `importData:places` (vezi BUG-01). | Mică | Susai Florian | rezolvat (README-ul nu mai menționează `places:seed`, verificat cu `grep` pe 16 decembrie 2026) |
| BUG-10 | `convex/*.ts` – toate erorile | Erorile se aruncă cu `Error` simplu, nu cu `ConvexError`. Pe deployment-ul local clientul primește mesajul împreună cu stack-ul și căile fișierelor („Uncaught Error: Neautentificat at requireUser (../../convex/users.ts:32:9)”); pe un deployment de producție Convex ascunde mesajul („Server Error”), deci mesajele în română nu ajung la utilizator. Interfața de azi nu apelează încă aceste mutații, dar formularele F5, F9, F10 vor avea nevoie de ele (T100) | Medie | Dobrin David Marius | deschis (comportamentul de producție nu a fost verificat) |
| BUG-11 | `convex/places.ts` – `update` | `places:update` acceptă `name = ""` (confirmat: se salvează un loc fără nume) și un nume de 100000 de caractere; `create` verifică numele gol, dar nici el nu are limite de lungime (T98) | Mică | Dobrin David Marius | deschis |
| BUG-12 | `convex/places.ts` – `nearest` | `limit = NaN` întoarce o listă goală (0 rezultate). `limit` 0, negativ sau cu zecimale dă 1, iar peste 20 dă 20 (T97) | Mică | Dobrin David Marius | deschis |
| BUG-13 | `convex/reviews.ts` – `byPlace` | Query-ul e public și întoarce `userId` brut, fără numele autorului. Pentru afișarea recenziilor (F5) trebuie întors numele de utilizator, nu identificatorul (T99) | Mică | Dobrin David Marius | deschis |
| BUG-14 | încărcarea aplicației (`src/MapView.tsx`, ArcGIS) | Cu cache gol și Fast 4G emulat, lista apare după 7,6 s și harta cu pinii după 12,5–13 s (cerința: < 5 s). Se descarcă 3,3 MB în ~418 de cereri, multe fișiere ArcGIS de pe `js.arcgis.com` (de exemplu un fișier `.wasm` de 686 kB). Propuneri: `assetsPath` local sau încărcare amânată a modulelor ArcGIS, afișarea listei înainte de hartă (T43) | Medie | Rusu Andrei Alexandru | deschis |
| BUG-15 | `src/` – bara de sus (`.topbar`, `.auth`) | Pe 390 px butonul „Intră în cont” e comprimat pe 3 rânduri și iese din ecran, iar pagina are scroll orizontal (404 px). După autentificare, numele și butonul „Ieșire” ies din ecran (551 px), deci pe telefon nu te poți deconecta fără scroll orizontal. Fereastra de autentificare iese cu ~13 px din ecran (T44) | Medie | Rusu Andrei Alexandru | deschis |
| BUG-16 | interfață + date (3 locuri) | AYO Café, Acuarela și Bob George sunt închise definitiv, dar apar pe hartă ca oricare altul (același pin, intră în „Cel mai aproape”); mențiunea „închis definitiv” e doar în descriere (T17). Propunere: pin gri / etichetă, sau excludere din „cel mai apropiat” | Mică | Rusu Andrei Alexandru, Susai Florian | de discutat |
| BUG-17 | `src/dashboard` – graficul pe săptămâni | Când ultimele valori sunt 0 (pe datele reale, după 25 nov.), etichetele de la capătul liniilor („Biblioteci 0”, „Cafenele 0”, „Coworking 0”) se suprapun, iar cea de jos e tăiată (T11) | Mică | Susai Florian | rezolvat (16.12.2026): eticheta de capăt își calculează spațiul din dreapta din lățimea textului măsurat, iar etichetele apropiate se desfac pe verticală și rămân în interiorul graficului (`endLabels` din `charts.ts`); re-verificat în browser pe datele reale și pe cele demonstrative, la 1366 și 390 px |
| BUG-18 | `src/dashboard` – „Compară un loc” | Subtitlul spune „1 recenzii” (pluralul e fixat), la fel eticheta din tooltip; cardul de detalii de pe hartă scrie corect „1 recenzie” (T96, T22) | Mică | Susai Florian | rezolvat (16.12.2026): funcția `reviewsLabel` din `stats.ts` pune acordul din română (1 recenzie, 2–19 recenzii, 20 de recenzii, 100 de recenzii) în subtitlul „Compară un loc”, în tooltip și în „Minim recenzii”; re-verificat în browser (Piata9 și Chic Hub Cafe: „1 recenzie”) |
| BUG-19 | autentificare (`convex/auth.ts`) | Politica de username e prea permisivă: se acceptă „a” (1 caracter), „qa user!” (spațiu și semne) și username-uri de până la 100 de caractere; un cont real poate lua și numele unui utilizator fictiv (`test_alex.d`) (T87) | Mică | Dobrin David Marius | deschis |
| BUG-20 | autentificare (Convex Auth) | Limitarea încercărilor: cel mult 5 încercări pe minut pe cont, iar încercările reușite consumă și ele jetoane; 6 încercări greșite blochează contul ~60 s (inclusiv parola corectă), deci oricine poate bloca temporar contul altcuiva (risc cunoscut al bibliotecii). În plus, API-ul întoarce `USER_NOT_FOUND` și `INVALID_CREDENTIALS` (interfața le unifică în același mesaj), iar înregistrarea spune oricum „Username-ul e deja folosit” (T84, T21) | Mică | Dobrin David Marius | de discutat |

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
| R2 | L12 | cazurile T01–T11, T20–T22, T26, T44 pe telefon (T44 s-a rulat deja în emulare în R1: FAIL, BUG-15) | |
| R3 | L12–L13 (după B13, B14, F12, F13, D9) | cazurile T50–T74, plus T14, T22, T23, T25, T26, T30, T32, T34 după F5, F9, F10, B6 | |
| R4 | L13, după corectarea bug-urilor | retestarea bug-urilor închise (inclusiv T43, T44, T87, T97–T100) + scenariile S1–S9 pe versiunea publicată | |
