# Ghid de utilizare

> Responsabil: **Susai Florian** (D8) · capturile de ecran sunt făcute pe aplicația reală (16 decembrie 2026); secțiunile marcate *(în lucru)* descriu funcții planificate, care nu există încă în aplicație.

StudySpots te ajută să găsești un loc bun de învățat în București: o bibliotecă, o cafenea sau un spațiu de coworking. Harta are acum 156 de locuri. Fiecare loc are note de la 1 la 5 date de studenți pe cinci criterii. Pentru toate criteriile, **5 este cel mai bine**.

| Criteriu | Ce înseamnă nota 5 |
| --- | --- |
| Aglomerare | de obicei găsești loc liber |
| Prize | găsești ușor o masă lângă priză |
| Liniște | te poți concentra fără zgomot |
| Wi-Fi | internet rapid și stabil |
| Siguranța zonei | zonă sigură și ușor de ajuns, și seara |

Nota **generală** a unui loc este media celor cinci criterii.

Ce poți face acum: să explorezi harta, să filtrezi locurile, să găsești cel mai apropiat loc potrivit, să îți faci cont și să vezi pagina Statistici. Recenziile, favoritele, check-in-ul și funcțiile de proprietar și de administrator sunt în lucru.

# 🗺️ Ecranul Hartă

![Ecranul Hartă, cu cele 156 de locuri](../Documentație%20proiect/capturi/01-harta.png)

*Ecranul Hartă: panoul din stânga (locația ta, filtrele, lista) și harta cu cele 156 de locuri.*

Ecranul are trei părți:

- **bara de sus**: trecerea între *Hartă* și *Statistici* și butonul *Intră în cont*;
- **panoul din stânga** (pe telefon: sub hartă): locația ta, filtrele și lista locurilor;
- **harta**: fiecare loc este un pin colorat după tip – albastru = bibliotecă, portocaliu-închis = cafenea, verde = coworking. Legenda este în partea de jos a hărții.

**Vezi detaliile unui loc.** Apasă pe un pin de pe hartă sau pe un loc din listă. Se deschide un card cu adresa, programul (dacă îl avem), nota generală, nota pe fiecare criteriu și numărul de recenzii. Locurile fără recenzii au eticheta „nou” în listă și mesajul „Nicio recenzie încă” în card. Cardul se închide din butonul ×.

![Cardul de detalii al unui loc](../Documentație%20proiect/capturi/03-detalii-loc.png)

*Cardul de detalii (aici, Biblioteca Centrală Universitară Carol I): adresa, programul, nota generală, nota pe criterii și numărul de recenzii. Locul selectat are pinul negru.*

Câteva locuri sunt **închise definitiv** (AYO Café, Acuarela, Bob George). Apar tot pe hartă, iar în card scrie „închis definitiv”; ocolește-le când alegi un loc.

**Filtrează locurile.** În cardul **Filtre**:

1. alege tipul: *Toate*, *Biblioteci*, *Cafenele* sau *Coworking*;
2. mută cursorul unui criteriu ca să ceri o notă minimă (de exemplu *Liniște ≥ 4*); la început toate sunt pe „oricât”. Poți combina mai multe criterii.

![Filtre aplicate: Prize ≥ 4 și Liniște ≥ 4](../Documentație%20proiect/capturi/02-filtre.png)

*Filtre aplicate (Prize ≥ 4 și Liniște ≥ 4): pe hartă și în listă rămân 3 locuri.*

Harta și lista se actualizează imediat. Titlul listei arată câte locuri au rămas („3 din 156 locuri”). Butonul **Resetează** anulează toate filtrele. Dacă nu rămâne niciun loc, apare mesajul „Niciun loc nu se potrivește filtrelor” și butonul *Resetează filtrele*. Atenție: când filtrezi după note, locurile fără recenzii nu apar, pentru că nu au încă note; aplicația te anunță în panoul de filtre.

**Găsește cel mai apropiat loc potrivit.**

1. Apasă **Folosește locația mea** și permite accesul la locație în browser.
2. Dacă nu vrei sau nu poți da acces, apasă **sau alege un punct pe hartă**, apoi apasă pe hartă acolo unde ești („Dă click pe hartă acolo unde ești”).
3. Lista se ordonează după distanță („după distanță”), iar primul loc care respectă filtrele tale este marcat cu eticheta „Cel mai aproape”: apare în panoul **Cel mai apropiat loc potrivit**, în listă și în detalii, iar pe hartă este înconjurat de un cerc și legat de poziția ta cu o linie punctată. Apasă pe panou ca să deschizi detaliile locului.

![Cel mai apropiat loc, după „Folosește locația mea”](../Documentație%20proiect/capturi/04-cel-mai-aproape.png)

*Poziția ta (punctul albastru), cel mai apropiat loc (Starbucks, la 81 m) și lista ordonată după distanță.*

Poți schimba poziția oricând (**Mută pe hartă**) sau o poți șterge (**Șterge**); lista revine la ordonarea după notă.

**Pe telefon** (ecran de aproximativ 390 px) panoul și lista stau sub hartă, iar cardul de detalii se deschide în partea de jos a hărții; derulează cardul dacă nu încape.

![Harta pe telefon](../Documentație%20proiect/capturi/10-mobil-harta.png)

*Pe telefon: harta, iar sub ea panoul cu locația, filtrele și lista. Captura nu include bara de sus.*

![Cardul de detalii pe telefon](../Documentație%20proiect/capturi/11-mobil-detalii.png)

*Pe telefon, cardul de detalii se deschide jos, peste partea de jos a hărții; locul selectat rămâne vizibil deasupra lui.*

# 👤 Contul tău

Ca să scrii recenzii, să salvezi favorite și să faci check-in vei avea nevoie de un cont cu **username și parolă**. Contul se poate crea și folosi încă de pe acum, dar recenziile, favoritele și check-in-ul sunt în lucru.

- **Cont nou:** *Intră în cont* → *Creează cont* → alege un username și o parolă de cel puțin 10 caractere, scrie parola încă o dată → *Creează cont*. Parolele prea comune sunt refuzate („Parola e prea comună, alege alta.”), la fel cele care încep sau se termină cu spațiu.
- **Autentificare:** *Intră în cont* → username și parolă → *Intră*. Dacă greșești parola, apare „Username sau parolă greșită.” (mesajul e același și dacă username-ul nu există). După aproximativ 5 încercări într-un minut apare „Prea multe încercări. Mai încearcă peste N secunde.”, iar contul se deblochează după cam un minut.
- **Deconectare:** butonul *Ieșire*, lângă numele tău din bara de sus. Fereastra de autentificare se închide și cu tasta Escape.

![Fereastra de autentificare](../Documentație%20proiect/capturi/05-intra-in-cont.png)

*Intră în cont: username și parolă; dedesubt, linkul către „Creează cont”.*

![Crearea unui cont](../Documentație%20proiect/capturi/06-creeaza-cont.png)

*Creează cont: username, parola (minimum 10 caractere) și încă o dată parola. Dacă cele două parole diferă, apare „Parolele nu coincid.”; dacă username-ul e luat, „Username-ul e deja folosit.”*

![Utilizator autentificat](../Documentație%20proiect/capturi/07-autentificat.png)

*După autentificare, în bara de sus apar inițiala, numele tău și butonul „Ieșire”.*

**Scrie o recenzie** *(în lucru)*. Deschide detaliile locului → **Adaugă recenzie** → dă o notă de la 1 la 5 pe fiecare criteriu și, dacă vrei, un comentariu → salvează. Notele locului se recalculează imediat, pentru toți utilizatorii. Poți avea o singură recenzie la un loc: dacă scrii din nou, recenzia ta anterioară este înlocuită. Dacă ai făcut check-in la acel loc, recenzia ta primește eticheta „Vizită confirmată”.

**Favorite** *(în lucru)*. Din detaliile unui loc apasă **Favorit**. Locurile salvate apar evidențiate pe hartă și în pagina *Favorite*. O a doua apăsare scoate locul din favorite.

**Check-in** *(în lucru)*. Când ajungi într-un loc, deschide-i detaliile și apasă **Check-in aici**. Aplicația îți cere locația și verifică dacă ești la cel mult 150 m de loc; opțional spui cât de aglomerat e acum (1–5). Ceilalți văd doar câți studenți sunt acolo acum, nu și cine. Când pleci, apasă **Check-out**; dacă uiți, check-in-ul se închide singur după 2 ore. Un check-in nou la alt loc îl închide pe cel vechi.

# 🏪 Proprietar loc *(în lucru)*

Dacă administrezi o cafenea, o bibliotecă sau un spațiu de coworking de pe hartă:

1. intră în cont, deschide detaliile locului și apasă **Revendică locul**;
2. scrie ce funcție ai în local și cum poate fi verificată (site-ul oficial, adresa de e-mail sau telefonul localului) și trimite cererea;
3. administratorul aplicației verifică cererea; vezi starea ei (în așteptare, aprobată sau respinsă, cu motivul) în **Locurile mele**.

După aprobare, din **Locurile mele** poți:

- schimba programul, descrierea și site-ul locului, publica un **anunț** scurt (de exemplu „deschis până la 23:00 în sesiune”) sau marca locul **închis temporar**;
- **răspunde la recenzii** (răspunsul apare sub recenzie);
- vedea **statisticile locului**: notele în timp și orele cu cele mai multe check-in-uri.

Proprietarul nu poate șterge sau modifica recenziile și nici nu poate muta sau șterge locul; pentru acestea, scrie administratorului.

# 📊 Statistici

Pagina **Statistici** (din bara de sus) nu cere cont.

![Pagina Statistici, cu date reale](../Documentație%20proiect/capturi/08-statistici.png)

*Pagina Statistici pe datele din baza de date: filtre, cifre, Top 10, mediile pe tip de loc, recenziile pe săptămână și comparația unui loc.*

Sus ai **filtrele**: tipul de loc, criteriul și numărul minim de recenzii. Tipul și criteriul se aplică cifrelor, graficului pe tip, graficului pe săptămâni și Top 10; la „Media pe criteriu, pe tip de loc” se arată doar tipul și criteriul alese, iar criteriul *General* arată toate criteriile. *Minim recenzii (Top 10)* se aplică doar clasamentului: un loc intră în Top 10 doar dacă are cel puțin atâtea recenzii.

| Element | Ce arată |
| --- | --- |
| Cifrele de sus | câte locuri sunt pe hartă (și câte au recenzii), câte recenzii, câți studenți au scris recenzii, media pe criteriul ales |
| Top 10 locuri | cele mai bine notate locuri pe criteriul ales; culoarea barei = tipul locului. *Vezi ca tabel* arată aceleași date ca tabel |
| Media pe criteriu, pe tip de loc | compară bibliotecile, cafenelele și spațiile de coworking pe fiecare criteriu |
| Recenzii pe săptămână | câte recenzii s-au scris în fiecare săptămână, pe tip de loc; săptămânile încep luni, ora Bucureștiului, iar ultima săptămână este în curs |
| Compară un loc cu media tipului său | alegi un loc din listă și îi vezi notele lângă media tipului său |
| Ocuparea pe ore *(în lucru)* | la ce ore și în ce zile se fac cele mai multe check-in-uri |

Ține mouse-ul (sau degetul) pe o bară sau pe grafic ca să vezi valoarea exactă. Comutatorul **Date reale / Date demonstrative** din dreapta sus arată tot timpul ce vezi. Dacă încă nu există recenzii, pagina scrie „Încă nu există recenzii” și propune **Arată datele demonstrative**. Datele demonstrative sunt locurile reale din OpenStreetMap cu recenzii **fictive**, generate pentru prezentare; cifrele lor agregate (156 de locuri, 670 de recenzii, media 3.32) sunt identice cu cele din baza de date de test. Dacă datele demonstrative nu se încarcă, apare un mesaj de eroare și butonul „Încearcă din nou”. Datele reale se actualizează automat.

![Pagina Statistici, pe date demonstrative](../Documentație%20proiect/capturi/09-statistici-demo.png)

*Pe datele demonstrative apare o notă care spune că recenziile sunt fictive.*

# 🛡️ Administrator *(în lucru)*

Contul de administrator are în plus:

- **Adaugă loc:** apasă pe hartă unde este locul, completează numele, tipul, adresa, programul și descrierea, apoi salvează. Locul apare imediat pentru toți utilizatorii.
- **Mută / editează un loc:** trage punctul în poziția corectă sau modifică detaliile din formular.
- **Șterge un loc:** se șterg și recenziile și favoritele lui.
- **Moderează recenziile:** șterge recenziile nepotrivite sau spam.
- **Revendicări:** aprobă sau respinge cererile de proprietar (cu motiv) și poate retrage dreptul unui proprietar.
- **Locuri noi din scraper:** echipa rulează scraper-ul și importul din consolă (`npx convex run importData:places`); locurile noi apar pe hartă fără alte modificări.

Un cont devine administrator doar din consola Convex (`npx convex run admin:makeAdmin`), nu din aplicație. Până la modul de administrare din interfață, un administrator vede în bara de sus doar insigna „admin”.

# ❓ Probleme frecvente

| Problemă | Ce poți face |
| --- | --- |
| „Nu ai permis accesul la locație” | Permite locația din setările browserului (iconița de lângă adresă) sau alege punctul pe hartă |
| „Niciun loc nu se potrivește filtrelor” | Scade notele minime sau apasă *Resetează filtrele* |
| „Username sau parolă greșită.” | Verifică username-ul și parola |
| „Prea multe încercări. Mai încearcă peste N secunde.” | Așteaptă cam un minut, apoi încearcă din nou |
| „Parola e prea comună, alege alta.” / „Parola trebuie să aibă cel puțin 10 caractere.” | Alege o parolă mai lungă și mai neobișnuită |
| „Ești prea departe de loc pentru check-in” *(în lucru)* | Check-in-ul merge doar la cel mult 150 m de loc; verifică dacă telefonul are locația precisă activată |
| Un loc lipsește, are adresa greșită sau e închis | Datele vin din OpenStreetMap și din lista echipei; anunță echipa (sau administratorul), care îl poate adăuga sau corecta |

**Sursa datelor.** Locurile provin din OpenStreetMap (© OpenStreetMap contributors, licența ODbL): 143 din selecția automată și 13 din lista echipei (coordonatele lor vin tot din OpenStreetMap). Din Overture Maps (Overture Maps Foundation) vor veni locuri noi după scraper *(în lucru)*. Notele vin din recenziile utilizatorilor aplicației, iar ocuparea „acum” din check-in-urile lor *(în lucru)*; până atunci, recenziile din baza de date de test sunt fictive.
