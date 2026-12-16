# Introducere

# 📗 Tema generală și obiectivele propuse

> Responsabil: **Susai Florian** (D1) · versiune detaliată

**Context și problemă.** Studenții din București au nevoie de locuri în care să poată învăța în afara căminului sau a casei: biblioteci, cafenele, spații de coworking. Informațiile despre aceste locuri sunt însă împrăștiate. Hărțile generale (Google Maps, Apple Maps) arată programul și un rating general, dar nu spun nimic despre ce contează de fapt pentru studiu: dacă e liniște, dacă există prize la mese, dacă Wi-Fi-ul merge, cât de aglomerat este locul și cât de sigură e zona seara. Recenziile text sunt greu de comparat, iar un student nou în oraș pierde timp mergând „la noroc”. Răspunsurile circulă informal (grupuri de Facebook / WhatsApp ale studenților, recomandări de la colegi) și nu sunt legate de poziția pe hartă.

**Soluția propusă.** StudySpots București este o aplicație web GIS care afișează pe hartă locurile potrivite pentru învățat din București. Fiecare loc este evaluat de studenți pe 5 criterii specifice studiului (aglomerare, prize, liniște, Wi-Fi, siguranța zonei), cu note de la 1 la 5. Mediile pe criterii permit filtrarea locurilor (de exemplu „liniște ≥ 4 și prize ≥ 4”) și compararea lor obiectivă. Aplicația folosește poziția utilizatorului pentru a găsi cel mai apropiat loc care respectă filtrele, iar un dashboard arată statistici despre locuri și recenzii. Studenții pot face **check-in** când ajung într-un loc, astfel încât ceilalți văd câți studenți sunt acolo **acum**; check-in-ul se poate face și **automat** (opțional), iar orice student poate **propune o modificare** a unui loc (adresă, program, poziția pinului), pe care administratorul o aprobă sau o respinge. **Proprietarii** de cafenele și de spații de coworking își pot revendica locul și îl pot ține la zi (program, anunțuri, răspunsuri la recenzii), iar administratorul gestionează locațiile direct pe hartă. Cele **197 de locuri** (53 de biblioteci, 133 de cafenele, 11 spații de coworking) provin din OpenStreetMap (143), din lista echipei (13) și din Overture Maps (41), adunate de un **scraper** multi-sursă care elimină duplicatele. Un **traseu pe străzi**, pe jos sau cu mașina, duce până la locul ales.

**Motivarea soluției.**

- O hartă este forma naturală pentru o problemă de tipul „unde merg să învăț?”: utilizatorul vede imediat locurile din jur, distanța și tipul lor.
- Ratingul structurat pe criterii transformă opiniile subiective în date comparabile și filtrabile.
- Datele inițiale provin din seturi de date GIS standard (OpenStreetMap, Overture Maps), exportate ca **GeoJSON**, deci aplicația pornește cu locuri reale din București.
- Funcționalitățile GIS avansate cerute de proiect apar natural: **editarea pe hartă** (administratorul adaugă, mută și șterge locuri) și **calculul de distanțe** combinat cu filtre (cel mai apropiat loc potrivit, verificarea distanței la check-in).
- Rolurile au nevoi diferite (vizitator, student, proprietar, administrator), deci autentificarea și autorizarea au un rost real.
- Dashboard-ul cu statistici (inclusiv orele de vârf din check-in-uri) este elementul distinctiv.

**Criteriile de evaluare a unui loc.** Fiecare recenzie conține o notă de la 1 la 5 pe fiecare criteriu și un comentariu opțional. Pentru toate criteriile, 5 este cel mai bine. Scorul **general** al unui loc este media celor 5 criterii.

| Criteriu | Scală | Semnificație |
| --- | --- | --- |
| Aglomerare | 1–5 | cât de plin este de obicei (1 = mereu plin, 5 = de obicei liber) |
| Prize | 1–5 | cât de ușor găsești un loc lângă o priză |
| Liniște | 1–5 | nivelul de zgomot, cât de ușor te poți concentra |
| Wi-Fi | 1–5 | viteza și stabilitatea internetului |
| Siguranța zonei | 1–5 | cât de sigură și accesibilă este zona din jur, și seara |

**Utilizatorii aplicației**

| Rol | Ce poate face |
| --- | --- |
| Vizitator (neautentificat) | vede harta și detaliile locurilor (inclusiv câți studenți sunt acolo acum), folosește filtrele, caută cel mai apropiat loc și traseul până la el, vede dashboard-ul (inclusiv orele de vârf din check-in-uri) |
| Student (cont înregistrat) | tot ce poate vizitatorul + scrie, editează și șterge recenzii, salvează favorite, face check-in / check-out (manual sau automat), propune modificări ale locurilor, poate cere să devină proprietarul unui loc |
| Proprietar loc (administrator de locație) | tot ce poate studentul + editează detaliile locului său (program, descriere, site, anunț, „închis temporar”), răspunde la recenzii, vede statisticile locului său; numele, adresa și poziția le schimbă prin cerere către administrator |
| Administrator (al aplicației) | tot ce poate studentul + adaugă, mută, editează și șterge locuri pe hartă, moderează recenziile, aprobă sau respinge cererile de proprietar și de modificare, importă locuri noi din scraper |

**Obiective**

| ID | Obiectiv | Cum verificăm că e atins |
| --- | --- | --- |
| O1 | Hartă interactivă a Bucureștiului cu locurile de învățat, cu simbol diferit pe tip (bibliotecă / cafenea / coworking) | harta afișează setul de date GeoJSON (197 de locuri) și locurile adăugate de administrator |
| O2 | Recenzii structurate pe cele 5 criterii, cu medii calculate automat | după o recenzie nouă, mediile locului se actualizează pe hartă fără reîncărcarea paginii |
| O3 | Filtrare după tip și după nota minimă pe fiecare criteriu | harta arată doar locurile care respectă toate condițiile (ex. liniște ≥ 4 și prize ≥ 4) |
| O4 | Găsirea celui mai apropiat loc potrivit față de poziția utilizatorului | pornind de la poziția curentă și de la filtrele active, aplicația evidențiază locul cel mai apropiat și distanța până la el |
| O5 | Listă personală de favorite | locurile salvate apar evidențiate pe hartă și într-o pagină separată |
| O6 | Administrarea datelor direct pe hartă | administratorul adaugă, mută, editează și șterge un loc, iar schimbarea apare imediat pentru toți utilizatorii |
| O7 | Dashboard cu statistici (element distinctiv) | grafice: top locuri pe criteriu, medii pe tip de loc, recenzii în timp, comparația unui loc cu media tipului său |
| O8 | **Check-in**: ocuparea unui loc „acum”, din check-in-urile studenților | check-in-ul reușește doar la cel mult 150 m de loc; numărul „studenți aici acum” crește imediat pentru toți și scade la check-out sau după 2 ore |
| O9 | **Proprietar loc**: locul este ținut la zi de cel care îl administrează | după aprobarea cererii de către administrator, proprietarul își poate edita locul și răspunde la recenzii, dar nu poate șterge recenzii |
| O10 | **Scraper**: colectarea automată a locurilor din surse deschise | scriptul produce același format GeoJSON ca setul inițial, fără duplicate între surse (41 de locuri noi din Overture), iar importul îl încarcă fără modificări în aplicație |
| O11 | **Check-in automat** și **cereri de modificare** | cu check-in-ul automat activat, după ~2 minute la ≤ 75 m de un loc deschis se face check-in, iar la > 200 m check-out; o cerere de modificare aprobată de administrator se aplică locului pentru toți |

**În afara scopului proiectului:** rezervarea locurilor, plăți, chat între utilizatori, aplicație mobilă nativă (aplicația web este însă utilizabilă pe telefon), senzori de ocupare (ocuparea „acum” vine doar din check-in-urile voluntare ale studenților), extragerea datelor din paginile Google Maps (interzisă de termenii Google; vezi studiul de piață).

# 📚 Studiu de piață - aplicații / abordări similare în domeniu

> Responsabil: **Susai Florian** (D1) · versiune detaliată

Am analizat aplicațiile și abordările pe care un student le folosește astăzi ca să găsească un loc de învățat, proiectele dedicate exact acestei probleme și sursele de date din care se pot aduna locurile.

| Aplicație | Ce face bine | Limitări pentru studenți | Ce facem diferit |
| --- | --- | --- | --- |
| Google Maps | Acoperire completă, program, rating general, fotografii, rute, ore de vârf | Rating unic, general; nu există criterii precum prize, liniște sau Wi-Fi; nu se poate filtra după ele | Rating pe 5 criterii specifice studiului și filtrare după ele |
| Spacefinder (Cambridge, Leeds) | Căutarea spațiilor de studiu după zgomot, facilități și atmosferă | Limitată la o singură universitate; descrieri scrise de bibliotecă, nu de studenți | Tot orașul, note din recenziile studenților, cel mai apropiat loc, statistici |
| Workfrom (workfrom.co) | Locuri pentru lucru remote, cu informații despre Wi-Fi, prize și zgomot | Orientat spre freelanceri și remote work la nivel global; acoperire slabă în București; nu include bibliotecile | Focus pe București și pe studenți; include biblioteci, cafenele și coworking |
| Foursquare / Swarm / Yelp | Recenzii și sfaturi de la utilizatori, categorii de locuri, check-in-uri | Recenzii text nestructurate, greu de comparat; orientate pe mâncare și divertisment | Recenzii structurate pe criterii; check-in folosit pentru ocuparea „acum” și pentru recenzii verificate |
| Ghiduri „laptop friendly” și liste | Liste pe orașe cu locuri unde se poate lucra la laptop | Statice, întreținute manual, nefiltrabile | Date structurate, actualizate din recenzii, filtrare și distanțe automate |

## Google Maps

**Ce face:** acoperire completă a Bucureștiului, program de funcționare, rating general (1–5 stele), recenzii text și fotografii, graficul „ore de vârf” (cât de aglomerat este un loc, estimat din datele de localizare ale telefoanelor), navigare până la loc. Proprietarii își administrează locul prin **Google Business Profile** (program, fotografii, răspunsuri la recenzii).
**Limitări pentru studenți:** ratingul este unul singur și amestecă aspecte care nu contează pentru studiu (mâncarea, prețul, servirea). Nu se poate filtra după „are prize” sau „este liniște”; aceste informații trebuie căutate manual în textul recenziilor.
**Ca sursă de date:** termenii Google Maps Platform interzic extragerea automată (scraping) a conținutului, iar conținutul Places API nu poate fi folosit împreună cu o hartă care nu este Google; noi folosim ArcGIS Maps SDK, cu o hartă de bază care nu este Google (ArcGIS sau OpenStreetMap), și păstrăm locurile în baza noastră de date. De aceea **nu** folosim Google Maps ca sursă pentru scraper.
**Ce preluăm / ce facem diferit:** modelul hartă + detalii + recenzii, ideea de „cât de aglomerat e acum” și ideea ca proprietarul să-și țină locul la zi. Diferența: notăm fiecare loc pe 5 criterii separate și le folosim la filtrare; ocuparea „acum” vine din check-in-urile voluntare ale studenților, nu din urmărirea locației telefonului.

## Spacefinder (University of Cambridge Library)

**Ce face:** aplicație web a bibliotecii universității Cambridge (programul FutureLib), creată după ce un studiu a arătat că studenții găsesc greu spații potrivite pentru felul în care învață. Include biblioteci, dar și cafenele și spații comune. Căutarea se face după preferințe (nivel de zgomot, facilități, atmosferă), după cuvinte cheie sau pe hartă. Modelul a fost preluat și de alte universități (de exemplu University of Leeds, care a rescris interfața aplicației ca aplicație de tip SPA și a publicat codul ca open source).
**Limitări:** acoperă doar spațiile din jurul unei singure universități, iar descrierile sunt scrise de echipa bibliotecii, nu din recenziile studenților. Nu există o variantă pentru București.
**Ce preluăm / ce facem diferit:** este cea mai apropiată abordare de a noastră și confirmă că problema există. Preluăm ideea filtrării după zgomot și facilități. La noi notele vin din recenziile studenților (se actualizează singure), acoperim tot orașul, nu un campus, și adăugăm căutarea celui mai apropiat loc, ocuparea „acum” și statistici.

## Workfrom

**Ce face:** director colaborativ (crowdsourced) de locuri unde se poate lucra cu laptopul (cafenele, spații de coworking), cu informații despre Wi-Fi, prize și zgomot, completate de utilizatori. Proprietarii de cafenele pot marca dacă acceptă persoane care lucrează la laptop. După pandemie, compania s-a reorientat spre spații de lucru virtuale.
**Limitări:** este orientat spre lucrătorii la distanță (remote), nu spre studenți. Nu include biblioteci, iar acoperirea în București este redusă.
**Ce preluăm / ce facem diferit:** criteriile practice (Wi-Fi, prize, zgomot) și implicarea proprietarilor. Ne concentrăm pe studenți și includem bibliotecile publice și universitare.

## Foursquare / Swarm

**Ce face:** Foursquare a popularizat **check-in-ul** (utilizatorul anunță că a ajuns într-un loc); astăzi check-in-urile sunt în aplicația Swarm, iar recomandările și sfaturile (tips) în Foursquare City Guide. Proprietarii își pot revendica locul. Foursquare a publicat în 2024 setul de date deschis **FSQ OS Places** (licența Apache 2.0).
**Limitări:** check-in-ul este folosit pentru istoric personal și gamificare (insigne), nu pentru a arăta cât de plin este un loc acum; recenziile sunt text liber, orientate spre mâncare și divertisment.
**Ce preluăm / ce facem diferit:** preluăm check-in-ul și revendicarea locului de către proprietar, dar le folosim pentru studiu: numărul de studenți prezenți acum, ocuparea pe ore în dashboard și insigna „vizită confirmată” pe recenziile celor care au fost în loc.

## Ghiduri „laptop friendly” (laptopfriendly.co și alte liste)

**Ce fac:** ghiduri pe orașe cu cafenele, biblioteci și holuri de hotel unde se poate lucra sau învăța (Wi-Fi gratuit, prize, locuri comode); pe Foursquare există și liste de tipul „cele mai bune locuri unde poți lucra pe laptop”.
**Limitări:** sunt liste statice, întreținute manual și disponibile doar pentru anumite orașe. Informația nu este structurată pe criterii și nu poate fi filtrată.
**Ce facem diferit:** datele sunt structurate și se actualizează din recenzii și check-in-uri, iar filtrarea și ordonarea după distanță sunt automate.

## Site-urile operatorilor de coworking și ale bibliotecilor

**Ce fac:** operatorii de coworking din București (de ex. Regus, Spaces) își prezintă locațiile, cu abonamente și acces pe zi (day pass). Biblioteca Centrală Universitară și Biblioteca Metropolitană București își publică filialele și programul.
**Limitări:** fiecare sursă își prezintă doar propriile locații, fără păreri ale utilizatorilor și fără comparație cu alte tipuri de locuri.
**Ce facem diferit:** punem toate tipurile de locuri pe aceeași hartă și le comparăm cu aceleași criterii; prin rolul de proprietar, operatorii își pot ține locațiile la zi direct în aplicație.

## Surse de date pentru locuri (pentru scraper)

| Sursă | Ce oferă | Licență / termeni | Decizie |
| --- | --- | --- | --- |
| OpenStreetMap (Overpass API) | biblioteci, cafenele, coworking, cu program, Wi-Fi (`internet_access`), acces scaun rulant | ODbL 1.0: se pot stoca și redistribui, cu atribuire | **sursa principală**: 143 de locuri din selecția automată, plus 13 din lista echipei (coordonate tot din OSM / Nominatim) |
| Overture Maps Places | puncte de interes din mai multe surse (Meta, Microsoft, Foursquare), cu categorii, adresă, site, scor de încredere | tema `places`: CDLA-Permissive-2.0 (atribuire „© Overture Maps Foundation”); alte teme Overture au alte licențe (de ex. ODbL), de aceea folosim doar `places` și verificăm termenii la fiecare release | **a doua sursă** (release 2026-11-18.0): 41 de locuri noi, 52 de adrese / site-uri completate, 669 de candidați la verificare manuală |
| Foursquare OS Places | peste 100 de milioane de puncte de interes | Apache 2.0, acces pe bază de cont (Hugging Face) | alternativă la Overture (o parte din date sunt deja în Overture) |
| Google Places API | date foarte bogate și actuale | nu se pot stoca (cu excepția `place_id`), nu se pot afișa pe o hartă non-Google; scraping interzis | **nu se folosește** |

## Comparație

| Funcționalitate | Google Maps | Spacefinder | Workfrom | Foursquare / Swarm | Ghiduri / liste | **StudySpots București** |
| --- | :---: | :---: | :---: | :---: | :---: | :---: |
| Hartă interactivă | da | da | da | da | parțial | **da** |
| Acoperă Bucureștiul | da | nu | parțial | da | parțial | **da** |
| Include biblioteci | da | da | nu | da | parțial | **da** |
| Note pe criterii de studiu (prize, liniște, Wi-Fi) | nu | parțial (descrieri) | parțial | nu | nu | **da (1–5 pe 5 criterii)** |
| Filtrare după criterii | nu | da | parțial | nu | nu | **da** |
| Cel mai apropiat loc care respectă filtrele | nu | nu | nu | nu | nu | **da** |
| Ocupare „acum” | da (estimată din localizarea telefoanelor) | nu | nu | nu (check-in doar ca istoric) | nu | **da (din check-in-uri voluntare)** |
| Proprietarul își poate gestiona locul | da (Business Profile) | nu | parțial | da | nu | **da (după aprobarea administratorului)** |
| Statistici / dashboard | nu | nu | nu | nu | nu | **da** |
| Gratuit | da | da | – | da | da | **da** |

**Concluzie.** Nevoia este reală: există chiar aplicații universitare dedicate ei (Spacefinder). Aplicațiile generale (Google Maps, Foursquare) au date bogate, dar nestructurate pentru studiu, iar cele specializate acoperă un singur campus sau sunt orientate spre lucrătorii remote. StudySpots București combină: (1) acoperirea întregului oraș, din surse de date deschise (OpenStreetMap, Overture Maps); (2) note structurate pe criterii de studiu, calculate din recenziile studenților; (3) funcții GIS care lipsesc din toate variantele analizate: cel mai apropiat loc care îndeplinește criteriile, cu traseu pe străzi, check-in verificat prin distanță (manual sau automat) și administrarea datelor direct pe hartă; (4) proprietari care își țin locul la zi și corecturi propuse de studenți, aprobate de administrator; (5) statistici comparative.

**Surse**

- Spacefinder Cambridge: https://spacefinder.lib.cam.ac.uk/ și https://www.lib.cam.ac.uk/node/18702
- Spacefinder Leeds: https://library.leeds.ac.uk/news/article/206/new_spacefinder_app
- Cod sursă Spacefinder (versiunea Leeds): https://github.com/uol-library/spacefinder-ui/wiki/Home
- Workfrom: https://www.techstars.com/blog/startup-profile/workfrom-crowdsourcing-that-coworking-feeling și https://www.daily.co/blog/workfrom-making-the-virtual-workplace-more-dynamic/
- laptopfriendly.co (exemplu de oraș): https://laptopfriendly.co/brighton
- Google Maps, ore de vârf: https://androidauthority.com/google-maps-popular-times-3508007
- Termenii Google Maps Platform (secțiunea Places API): https://cloud.google.com/maps-platform/terms/maps-service-terms
- Overture Maps, ghidul temei Places: https://docs.overturemaps.org/guides/places
- Foursquare OS Places: https://foursquare.com/resources/blog/products/foursquare-open-source-places-a-new-foundational-dataset-for-the-geospatial-community/
- Coworking în București: https://www.regus.com/en-gb/romania/bucharest/coworking și https://www.spacesworks.com/en/ro/bucharest
