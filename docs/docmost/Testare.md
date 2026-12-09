# Testare

> Responsabil: **Susai Florian** (D7) · testele API cu Postman: **Dobrin David Marius** (B12) · în lucru

Scop: verificăm aplicația cap-coadă pe scenariile S1–S9 (pagina Documentație funcțională și tehnică → Cazuri de utilizare), pe cele patru roluri (vizitator, student, proprietar loc, administrator), pe desktop și pe telefon. Bug-urile găsite se copiază ca și carduri în Trello (coloana **Backlog**, eticheta `bug`), cu ID-ul de aici.

# 🧪 Mediul de test

| Element | Valoare |
| --- | --- |
| Build | branch `main`, `npm run build` fără erori de tip; `npm run lint` fără avertismente |
| Backend | deployment Convex de dezvoltare (`npx convex dev`) |
| Date | `npx convex run importData:places` (143 de locuri) + `npx convex run importData:testData` (46 de utilizatori, 670 de recenzii fictive) |
| Conturi | `student_test` (cont nou cu parolă, rol student), `admin_test` (promovat cu `admin:makeAdmin`), `proprietar_test` (după B14: cerere de revendicare aprobată) |
| Desktop | Chrome și Firefox, ultima versiune, fereastră ≥ 1280 px |
| Telefon | Chrome pe Android și Safari pe iOS (sau Chrome DevTools, profil 390 × 844) |
| Locație simulată | Chrome DevTools → Sensors → Location: Piața Universității (44.4353, 26.1025); pentru check-in: coordonatele locului testat |

Datele de test se pot reface oricând: `importData:clearTestData`, apoi `importData:testData`.

# ✅ Cazuri de test

Stare: **OK** = trece, **FAIL** = bug (vezi lista de bug-uri), **BLOCAT** = funcționalitatea nu există încă în interfață, **DE RULAT** = se rulează la integrarea din L12, **PLANIFICAT** = funcționalitate nouă, încă neimplementată.

## Vizitator (fără cont)

| ID | Scenariu | Pași | Rezultat așteptat | Stare |
| --- | --- | --- | --- | --- |
| T01 | Harta se încarcă | Deschid aplicația | Harta Bucureștiului cu cele 143 de locuri, simbol diferit pe tip, legendă vizibilă | DE RULAT |
| T02 | Detalii loc | Click pe un marker | Se deschide cardul cu adresă, program, media generală și media pe fiecare criteriu, numărul de recenzii | DE RULAT |
| T03 | Detalii din listă | Click pe un loc din lista laterală | Harta se centrează pe loc, cardul de detalii se deschide | DE RULAT |
| T04 | Filtru tip | Aleg „Biblioteci" | Pe hartă și în listă rămân doar bibliotecile; titlul listei arată „N din 143 locuri" | DE RULAT |
| T05 | Filtru note (S1) | Liniște ≥ 4 și Prize ≥ 4 | Rămân doar locurile cu ambele medii ≥ 4; apare mesajul că locurile fără recenzii sunt ascunse | DE RULAT |
| T06 | Fără rezultate | Toate criteriile ≥ 5 | Mesajul „Niciun loc nu se potrivește filtrelor" + buton „Resetează filtrele" care readuce toate locurile | DE RULAT |
| T07 | Locația mea (S1) | „Folosește locația mea", permit accesul | Apare poziția pe hartă, lista se sortează după distanță, primul loc e marcat „Cel mai aproape", harta încadrează poziția și locul | DE RULAT |
| T08 | Locație refuzată | „Folosește locația mea", refuz accesul | Mesaj de eroare clar + posibilitatea de a alege punctul pe hartă | DE RULAT |
| T09 | Alegere pe hartă | „sau alege un punct pe hartă", click pe hartă | Poziția se mută în punctul ales; distanțele se recalculează | DE RULAT |
| T10 | Cel mai apropiat cu filtre (S1) | Locație setată + „Cafenele" + Liniște ≥ 4 | Cel mai apropiat loc evidențiat respectă ambele filtre; distanța afișată corespunde (verificare pe hartă cu instrumentul de măsurare) | DE RULAT |
| T11 | Dashboard (S6) | Meniul „Statistici" | Se afișează cifrele, top 10, mediile pe tip, recenziile pe săptămână și comparația unui loc | DE RULAT |
| T12 | Dashboard – filtre | Tip „Biblioteci", criteriu „Liniște", minim 5 recenzii | Toate graficele și cifrele se actualizează; culorile tipurilor rămân aceleași | DE RULAT |
| T13 | Dashboard – BD goală | BD fără recenzii | Mesajul „Încă nu există recenzii" + buton pentru datele demonstrative | DE RULAT |
| T14 | Recenzie fără cont | Încerc să scriu o recenzie | Mi se cere autentificarea | BLOCAT (F5) |
| T15 | Funcții de admin ascunse | Caut opțiunile de admin | Nu apar în interfață | DE RULAT |

## Student

| ID | Scenariu | Pași | Rezultat așteptat | Stare |
| --- | --- | --- | --- | --- |
| T20 | Cont nou | „Intră în cont" → „Creează cont" cu username + parolă | Contul se creează, numele apare în bara de sus | DE RULAT |
| T21 | Autentificare | Deconectare, apoi autentificare cu username + parolă; încerc și o parolă greșită | Sesiunea se reia și rămâne după reîncărcarea paginii; parola greșită dă un mesaj de eroare, fără să spună dacă username-ul există | DE RULAT |
| T22 | Recenzie nouă (S2) | Selectez o bibliotecă, completez cele 5 note + comentariu, salvez | Recenzia apare în listă; mediile locului se actualizează pe hartă și în dashboard fără reîncărcare | BLOCAT (F5) |
| T23 | Recenzie invalidă | Las un criteriu necompletat / trimit o notă 0 sau 6 prin API | Formularul arată eroarea; serverul răspunde „Rating invalid" | parțial: server DE RULAT, interfață BLOCAT (F5) |
| T24 | A doua recenzie la același loc | Scriu din nou o recenzie la același loc | Prima recenzie este înlocuită, nu dublată; `reviewCount` nu crește | DE RULAT (prin API) |
| T25 | Editare / ștergere recenzie proprie | Modific apoi șterg recenzia | Mediile se recalculează | BLOCAT (B6, F5) |
| T26 | Favorite (S3) | Adaug 3 locuri la favorite, deschid pagina Favorite | Cele 3 locuri apar în listă și sunt evidențiate pe hartă; a doua apăsare le scoate | BLOCAT (F10) |
| T27 | Acces admin refuzat | Apelez `places:create` prin API cu tokenul de student | Eroare „Doar adminul poate face asta" | DE RULAT (Postman, B12) |

## Administrator

| ID | Scenariu | Pași | Rezultat așteptat | Stare |
| --- | --- | --- | --- | --- |
| T30 | Adăugare loc (S4) | Mod admin → click pe hartă → formular → Salvează | Locul apare imediat pe hartă, și în alt browser deschis în paralel | BLOCAT (F9) |
| T31 | Coordonate invalide | `places:create` cu lat = 100 | Eroare „Coordonate invalide" | DE RULAT (prin API) |
| T32 | Mutare / editare loc | Trag punctul în altă poziție, schimb programul | Poziția și detaliile se salvează; distanțele se recalculează | BLOCAT (F9) |
| T33 | Ștergere loc | Șterg un loc cu recenzii și favorite | Locul dispare; recenziile și favoritele lui sunt șterse | DE RULAT (prin API) |
| T34 | Moderare recenzie (S5) | Șterg o recenzie spam | Recenzia dispare, mediile se recalculează | BLOCAT (B6, F9) |

## Date, import și performanță

| ID | Scenariu | Pași | Rezultat așteptat | Stare |
| --- | --- | --- | --- | --- |
| T40 | Import fără duplicate | Rulez `importData:places` de două ori | A doua rulare: `added: 0, skipped: 143` | DE RULAT |
| T41 | Import date de test | `importData:testData` | 46 de utilizatori, 670 de recenzii, 138 de locuri actualizate; mediile din `places` = mediile din dashboard | DE RULAT |
| T42 | Ștergere date de test | `importData:clearTestData` | Recenziile fictive dispar, mediile locurilor revin la 0 | DE RULAT |
| T43 | Timp de încărcare | Prima deschidere, cache gol, rețea „Fast 4G" | Harta interactivă în < 5 s | DE RULAT |
| T44 | Telefon | T01–T11 pe ecran de 390 px | Lista sub hartă, cardul de detalii jos, graficele încap pe lățime, nimic tăiat | DE RULAT |

## Check-in (B13, F12)

| ID | Scenariu | Pași | Rezultat așteptat | Stare |
| --- | --- | --- | --- | --- |
| T50 | Check-in reușit (S7) | Locație simulată la ≤ 150 m de o bibliotecă → „Check-in aici", aglomerare 4 | Check-in salvat; „1 student aici acum" apare imediat în detalii, pe marker și într-un al doilea browser | PLANIFICAT |
| T51 | Prea departe | Locație simulată la 500 m de loc → „Check-in aici" | Eroare „Ești prea departe de loc pentru check-in"; contorul nu se schimbă | PLANIFICAT |
| T52 | Fără cont / fără locație | Încerc check-in neautentificat, apoi cu locația refuzată | Mi se cere autentificarea; apoi mesajul că check-in-ul cere acces la locație | PLANIFICAT |
| T53 | Un singur check-in activ | Check-in la locul A, apoi la locul B (ambele la ≤ 150 m) | Contorul lui A scade, al lui B crește; în „istoricul meu" A apare închis | PLANIFICAT |
| T54 | Check-out și expirare | „Check-out"; separat, un check-in lăsat 2 ore (sau durata scurtată în mediul de test) | Contorul scade la check-out și la expirare, fără reîncărcarea paginii | PLANIFICAT |
| T55 | Confidențialitate | Citesc tabelul `checkIns` în dashboard-ul Convex | Nu există coordonatele utilizatorului, doar locul, ora, distanța; în interfață nu apar nume, doar numărul | PLANIFICAT |
| T56 | Vizită confirmată | Scriu o recenzie la un loc unde am făcut check-in | Recenzia are eticheta „Vizită confirmată" | PLANIFICAT |

## Proprietar loc (B14, F13)

| ID | Scenariu | Pași | Rezultat așteptat | Stare |
| --- | --- | --- | --- | --- |
| T60 | Cerere de revendicare (S8) | Ca student: „Revendică locul" la o cafenea, completez cererea | Cererea apare cu starea „în așteptare" la mine și în lista adminului | PLANIFICAT |
| T61 | Cerere dublă | A doua cerere la același loc (de la mine sau de la alt cont) | Eroare „Există deja o cerere în așteptare" | PLANIFICAT |
| T62 | Aprobare | Ca admin: aprob cererea | Locul apare în „Locurile mele" ale proprietarului; decizia are autorul și data | PLANIFICAT |
| T63 | Respingere | Ca admin: resping o cerere cu un motiv | Solicitantul vede motivul; locul rămâne fără proprietar | PLANIFICAT |
| T64 | Editare loc propriu | Ca proprietar: schimb programul, adaug un anunț, marchez „închis temporar" | Modificările apar imediat în detaliile locului pentru toți | PLANIFICAT |
| T65 | Loc străin | Ca proprietar: apelez `places:updateByOwner` pentru alt loc (Postman) | Eroare „Nu ești proprietarul acestui loc" | PLANIFICAT |
| T66 | Răspuns la recenzie, fără ștergere | Ca proprietar: răspund la o recenzie; caut opțiunea de ștergere | Răspunsul apare sub recenzie; ștergerea nu există pentru proprietar (doar pentru admin) | PLANIFICAT |
| T67 | Revocare | Ca admin: revoc proprietarul | Locul dispare din „Locurile mele"; editarea e refuzată | PLANIFICAT |

## Scraper (D9)

| ID | Scenariu | Pași | Rezultat așteptat | Stare |
| --- | --- | --- | --- | --- |
| T70 | Formatul fișierului | Rulez scraper-ul | GeoJSON valid, aceleași proprietăți ca setul D3 (+ `source`, `sourceId`), coordonate `[lng, lat]` în București, `metadata` cu sursele, atribuirile și licențele | PLANIFICAT |
| T71 | Fără duplicate între surse | Caut locuri prezente și în OSM, și în Overture (ex. Biblioteca Centrală Universitară) | Apar o singură dată, cu datele OSM | PLANIFICAT |
| T72 | Aplicația nu se schimbă | Import (`importData:places`), apoi T01–T03 | Locurile noi apar pe hartă și în detalii fără nicio modificare de cod în interfață | PLANIFICAT |
| T73 | Import repetat | Rulez importul de două ori | A doua rulare nu adaugă nimic (deduplicare după `osmId` / `sourceId`) | PLANIFICAT |
| T74 | Nu suprascrie editările | Admin / proprietar editează un loc, apoi reimport | Editarea rămâne | PLANIFICAT |

Testele marcate „prin API" se rulează cu colecția Postman din B12 (`POST /api/query`, `/api/mutation`).

# 🐞 Lista de bug-uri

Găsite la revizuirea codului din 2 decembrie 2026 (înainte de testarea în browser). Severitate: **Mare** = blochează un scenariu, **Medie** = rezultat greșit într-un caz real, **Mică** = caz limită sau cosmetic.

| ID | Unde | Descriere | Severitate | Responsabil | Stare |
| --- | --- | --- | --- | --- | --- |
| BUG-01 | `convex/places.ts` – `seed` | `places:seed` adaugă 3 locuri inventate (inclusiv Biblioteca Centrală Universitară, care există deja în GeoJSON). Rulat după `importData:places`, dublează locul pe hartă. Propunere: ștergem `seed`, acum că există importul. | Medie | Dobrin David Marius | deschis |
| BUG-02 | `convex/places.ts` – `remove` | Se șterg cel mult 500 de recenzii și 500 de favorite, apoi se șterge locul. Dacă un loc are mai multe, rămân recenzii care trimit la un loc inexistent. Propunere: refuz ștergerea dacă au rămas, sau ștergere în mai mulți pași (scheduler). | Mică | Dobrin David Marius | deschis |
| BUG-03 | `convex/reviews.ts` – `add` | Mediile se recalculează din primele 1000 de recenzii ale locului. Peste 1000, media e greșită. Propunere: actualizare incrementală (suma + număr) în loc de recitire. | Mică | Dobrin David Marius | deschis |
| BUG-04 | `convex/places.ts` – `nearest` | Query-ul primește doar `type`, nu și notele minime. Interfața calculează oricum cel mai apropiat loc în browser (operatorul geodezic ArcGIS) pe lista deja filtrată, deci funcționează; trebuie aliniate documentația și API-ul. | Mică | Dobrin David Marius | deschis |
| BUG-05 | interfață | Nu există încă formularul de recenzie (F5), favoritele (F10) și modul admin (F9). Scenariile S2–S5 nu se pot testa din browser. | Mare | Rusu Andrei Alexandru | planificat L11–L12 |
| BUG-06 | `convex/reviews.ts` | Lipsesc editarea / ștergerea recenziei proprii și ștergerea de către admin (B6). | Medie | Dobrin David Marius | planificat L11 |
| BUG-07 | build | Pachetul JavaScript principal are peste 1 MB (ArcGIS). Propunere: încărcarea separată (`import()`) a paginii Statistici și a widget-urilor ArcGIS folosite rar. | Mică | Rusu Andrei Alexandru | deschis |
| BUG-08 | filtre | Locurile fără recenzii au mediile 0, deci dispar la orice filtru de notă. Comportamentul e intenționat și e explicat în interfață, dar trebuie confirmat cu echipa (alternativă: o opțiune „include locurile fără recenzii"). | Mică | Rusu Andrei Alexandru, Susai Florian | de discutat |
| BUG-09 | `README.md` | Pașii de rulare recomandă `places:seed` în loc de `importData:places` (vezi BUG-01). | Mică | Susai Florian | rezolvat (README actualizat) |

Bug-uri rezolvate în timpul dezvoltării dashboard-ului (D5), păstrate pentru istoric:

| ID | Descriere | Rezolvare |
| --- | --- | --- |
| BUG-D1 | Etichetele lungi de pe axa graficelor (nume de locuri, „Siguranța zonei") erau tăiate în stânga, pentru că graficul era desenat înainte să se încarce fontul | graficele se desenează după `document.fonts.ready`, iar numele se scurtează după lățimea graficului |
| BUG-D2 | `stats:dashboard` nu întorcea recenziile pe săptămână și recenzorii, cerute de dashboard | query-ul întoarce și formatul `DashboardStats` (`places`, `placeCount`, `reviewers`, `weekly`), calculat cu aceeași funcție ca datele demonstrative |
| BUG-D3 | Nu exista nicio cale de a aduce locurile din GeoJSON și recenziile de test în BD (pe hartă apăreau doar cele 3 locuri din `seed`) | funcțiile interne `importData:places`, `importData:testData`, `importData:clearTestData` |

# 🔁 Rundele de testare

| Rundă | Când | Ce se testează | Rezultat |
| --- | --- | --- | --- |
| R0 | 2 dec 2026 | revizuirea codului, build, lint, dashboard pe datele demonstrative (desktop 1280 px și telefon 390 px) | build și lint fără erori; dashboard corect pe ambele lățimi; BUG-01…BUG-08 deschise |
| R1 | L12 (după integrarea F5, F9, F10) | toate cazurile T01–T44, desktop; T20–T21 din nou, după trecerea la autentificarea cu parolă (9 dec 2026) | |
| R2 | L12 | cazurile T01–T11, T20–T22, T26, T44 pe telefon | |
| R3 | L12–L13 (după B13, B14, F12, F13, D9) | cazurile T50–T74 | |
| R4 | L13, după corectarea bug-urilor | retestarea bug-urilor închise + scenariile S1–S9 pe versiunea publicată | |
