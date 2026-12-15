# Prezentările de progres L10–L14 (D8)

Document intern (nu se copiază în Docmost). Fiecare prezentare durează ~5 minute: ce am promis la laboratorul trecut, ce s-a făcut (cu demo), ce urmează, riscuri. Prezintă Florian; fiecare membru arată partea lui la demo. Cifrele se actualizează în ziua prezentării, din pagina **Organizare proiect** (coloana Stare) și din pagina **Testare**.

# L10 – Setup (11 decembrie 2026)

| # | Slide | Conținut |
| --- | --- | --- |
| 1 | Titlu | StudySpots București – progres L10. Echipa și rolurile |
| 2 | Ce am promis în L8 | BD + backend pornit, frontend cu harta, date GIS (B1, B2, F1, F2, D3) |
| 3 | Arhitectura, acum în cod | diagrama de arhitectură; Vite + React + ArcGIS → Convex (funcții + BD) prin WebSocket |
| 4 | Datele GIS (D3) | 156 de locuri (32 biblioteci, 115 cafenele, 9 coworking): 143 din selecția automată OpenStreetMap și 13 din lista echipei (coordonate doar din OSM / Nominatim); cum le-am curățat (fără librării, fără duplicate, cafenele potrivite pentru studiu), format GeoJSON, licența ODbL |
| 5 | Demo | harta cu locurile importate (`importData:places`), simbol pe tip, legenda, panoul de detalii, filtrele, cel mai apropiat loc, autentificarea cu parolă |
| 6 | Funcționalități noi | check-in (ocuparea „acum”), proprietar loc (revendicare aprobată de admin), scraper multi-sursă (OSM + Overture Maps, de ce nu Google Maps); task-urile B13, B14, F12, F13, D9, D10 |
| 7 | Ce urmează (L11) | recenzii, favorite, roluri în interfață, dashboard pe date reale, scraper |
| 8 | Riscuri urmărite | R1 (timp), R2 (dependența de API), R4 (Convex / ArcGIS), R14 (termenii surselor de date): ce am făcut pentru fiecare |

# L11 – Implementare (18 decembrie 2026)

| # | Slide | Conținut |
| --- | --- | --- |
| 1 | Titlu | progres L11 |
| 2 | Ce am promis în L10 | B3–B8, F3–F6, F8, D5, D9 – bifat / nebifat |
| 3 | Conturi și roluri | Convex Auth cu username + parolă (hash gestionat de bibliotecă, limitarea încercărilor), `requireAdmin` pe server |
| 4 | Filtre + cel mai apropiat loc | demo S1: locația mea, liniște ≥ 4, prize ≥ 4, cea mai apropiată cafenea |
| 5 | Dashboard (D5) – elementul distinctiv | cele 4 grafice, filtrele, comparația unui loc cu media tipului; datele demonstrative vs. reale |
| 6 | Scraper (D9) | câte locuri noi a adus Overture Maps, câte duplicate a unit, același format GeoJSON |
| 7 | Ce urmează (L12) | mod admin, favorite, check-in, proprietar loc, integrare, testare |
| 8 | Riscuri | actualizarea matricei de riscuri |

# L12 – Integrare și testare (8 ianuarie 2027)

| # | Slide | Conținut |
| --- | --- | --- |
| 1 | Titlu | progres L12 |
| 2 | Ce am promis în L11 | B9–B14, F7, F9–F13, D6, D7, D10 |
| 3 | Editare pe hartă (admin) | demo S4: adăugare loc prin click, mutare, ștergere; schimbarea apare în alt browser fără reîncărcare |
| 4 | Check-in (S7) | demo: check-in la ≤ 150 m, „N studenți aici acum” pe hartă, refuzul la 500 m, expirarea |
| 5 | Proprietar loc (S8) | demo: cerere de revendicare, aprobare de către admin, anunț și răspuns la recenzie |
| 6 | Date de test și testare (D6, D7) | numărul de cazuri de test, câte trec, bug-urile pe severitate (din pagina Testare și din Trello) |
| 7 | Plan L13 | corectarea bug-urilor, publicarea aplicației |

# L14 – Prezentare finală + demo (19 ianuarie 2027)

| # | Slide | Conținut |
| --- | --- | --- |
| 1 | Titlu | StudySpots București: echipa, link aplicație, link GitHub |
| 2 | Problema | studenții nu au unde compara locurile de învățat după prize, liniște, Wi-Fi și nu știu cât de pline sunt acum |
| 3 | Ce am construit | harta, recenziile pe 5 criterii, filtrele, cel mai apropiat loc, check-in, proprietarii, modul admin, dashboard-ul, scraper-ul |
| 4 | Cerințele proiectului → unde le găsiți | ArcGIS SDK, seturi de date GIS standard (OSM, Overture Maps / GeoJSON), funcționalități GIS avansate (editare pe hartă, distanțe + filtre, check-in verificat prin distanță), backend + BD, autentificare + roluri, element distinctiv (dashboard) |
| 5–7 | Demo live | S1 (cel mai apropiat loc cu filtre) → S7 (check-in) → S2 (recenzie cu „Vizită confirmată”, mediile se schimbă pe hartă și în dashboard) → S4 (admin adaugă un loc) → S6 (dashboard) |
| 8 | Arhitectură și date | diagramele de arhitectură și ER, cifrele finale |
| 9 | Ce a mers / ce nu | lecții învățate, riscurile care s-au produs și cum le-am tratat |
| 10 | Întrebări | |

**Scriptul demo-ului final (~6 minute)**

1. **Pregătire:** BD cu datele importate și recenziile de test; un browser autentificat ca student, altul ca admin; locația simulată în Piața Universității (și coordonatele unei biblioteci apropiate pentru check-in).
2. **S1 – Student (1 min):** *Folosește locația mea* → *Cafenele* → *Liniște ≥ 4*, *Prize ≥ 4* → cel mai apropiat loc potrivit → detaliile locului.
3. **S7 – Check-in (1 min):** locația simulată la bibliotecă → *Check-in aici* → numărul de studenți crește imediat și în browserul de admin.
4. **S2 – Recenzie (1 min):** recenzie la aceeași bibliotecă (eticheta „Vizită confirmată”) → nota se schimbă pe hartă și, în al doilea tab, în *Statistici*.
5. **S4 – Admin (1,5 min):** în browserul de admin adaug un spațiu de coworking prin click pe hartă → apare instant în browserul studentului.
6. **S6 – Dashboard (1,5 min):** *Statistici* → top 10 după *Liniște* → comparația bibliotecilor cu cafenelele → ocuparea pe ore.

Plan de rezervă: dacă rețeaua sau Convex nu răspund, dashboard-ul merge pe *Date demonstrative*, iar pentru restul avem o înregistrare video a demo-ului făcută în L13.

# Documentația finală

Documentația finală (L14) este documentația din `docs/Documentație proiect/`, cu toate secțiunile în „versiune detaliată” (vezi tabelul „Starea documentației” din Organizare proiect):

| Pagină | Conținut |
| --- | --- |
| Documentație proiect | echipa, link-uri, cuprins |
| Introducere | tema, obiectivele, studiul de piață |
| Documentație funcțională și tehnică | arhitectură, date, API, interfață, cazuri de utilizare, procese, tehnologii |
| Organizare proiect | task-uri, Gantt, documentația, riscuri |
| Testare | cazuri de test, bug-uri, runde de testare |
| Ghid de utilizare | cu capturi de ecran din versiunea finală |

Înainte de predare: diagramele randate din nou în `docs/Documentație proiect/diagrame/`, paginile din `docs/docmost/` actualizate și copiate în Docmost, link-ul aplicației publicate în pagina Documentație proiect.
