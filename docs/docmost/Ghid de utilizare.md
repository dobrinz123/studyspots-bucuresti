# Ghid de utilizare

> Responsabil: **Susai Florian** (D8) · versiune detaliată; capturile de ecran sunt făcute pe aplicația reală (16 decembrie 2026).

StudySpots te ajută să găsești un loc bun de învățat în București: o bibliotecă, o cafenea sau un spațiu de coworking. Harta are 197 de locuri. Fiecare loc are note de la 1 la 5 date de studenți pe cinci criterii. Pentru toate criteriile, **5 este cel mai bine**.

| Criteriu | Ce înseamnă nota 5 |
| --- | --- |
| Aglomerare | de obicei găsești loc liber |
| Prize | găsești ușor o masă lângă priză |
| Liniște | te poți concentra fără zgomot |
| Wi-Fi | internet rapid și stabil |
| Siguranța zonei | zonă sigură și ușor de ajuns, și seara |

Nota **generală** a unui loc este media celor cinci criterii.

Ce poți face: să explorezi harta, să filtrezi locurile, să găsești cel mai apropiat loc potrivit și traseul până la el, să îți faci cont, să scrii recenzii, să salvezi favorite, să faci check-in (manual sau automat), să propui corecturi ale locurilor, să îți administrezi locul (dacă ești proprietar) și să vezi pagina Statistici.

# 🗺️ Ecranul Hartă

![Ecranul Hartă, cu cele 197 de locuri](../Documentație%20proiect/capturi/01-harta.png)

*Ecranul Hartă: panoul din stânga (locația ta, filtrele, lista) și harta cu cele 197 de locuri.*

Ecranul are trei părți:

- **bara de sus**: trecerea între *Hartă* și *Statistici* și butonul *Intră în cont*;
- **panoul din stânga** (pe telefon: sub hartă): locația ta, filtrele și lista locurilor;
- **harta**: fiecare loc este un pin colorat după tip – albastru = bibliotecă, portocaliu-închis = cafenea, verde = coworking. Legenda este în partea de jos a hărții.

**Vezi detaliile unui loc.** Apasă pe un pin de pe hartă sau pe un loc din listă. Se deschide un card cu adresa, programul (dacă îl avem), nota generală, nota pe fiecare criteriu și numărul de recenzii. Locurile fără recenzii au eticheta „nou” în listă și mesajul „Nicio recenzie încă” în card. Cardul se închide din butonul ×.

![Cardul de detalii al unui loc](../Documentație%20proiect/capturi/03-detalii-loc.png)

*Cardul de detalii (aici, Biblioteca Centrală Universitară Carol I): adresa, programul, nota generală, nota pe criterii și numărul de recenzii. Locul selectat are pinul negru.*

Câteva locuri sunt **închise definitiv** (AYO Café, Acuarela, Bob George). Apar pe hartă ca pin gri cu „x”, iar în card scrie „Închis definitiv”; nu apar la „cel mai apropiat loc” și nu primesc check-in. Un loc **închis temporar** (marcat de proprietar) este estompat. Pinurile cu contur auriu și inimă sunt favoritele tale, iar un cerc cu număr arată câți studenți sunt acolo acum.

**Filtrează locurile.** În cardul **Filtre**:

1. alege tipul: *Toate*, *Biblioteci*, *Cafenele* sau *Coworking*;
2. mută cursorul unui criteriu ca să ceri o notă minimă (de exemplu *Liniște ≥ 4*); la început toate sunt pe „oricât”. Poți combina mai multe criterii.

![Filtre aplicate: Prize ≥ 4 și Liniște ≥ 4](../Documentație%20proiect/capturi/02-filtre.png)

*Filtre aplicate (Prize ≥ 4 și Liniște ≥ 4): pe hartă și în listă rămân 3 locuri.*

Harta și lista se actualizează imediat. Titlul listei arată câte locuri au rămas („3 din 197 locuri”). Butonul **Resetează** anulează toate filtrele. Dacă nu rămâne niciun loc, apare mesajul „Niciun loc nu se potrivește filtrelor” și butonul *Resetează filtrele*. Atenție: când filtrezi după note, locurile fără recenzii nu apar, pentru că nu au încă note; bifează **Include locurile fără recenzii** dacă vrei să le vezi și pe ele.

**Găsește cel mai apropiat loc potrivit.**

1. Apasă **Folosește locația mea** și permite accesul la locație în browser.
2. Dacă nu vrei sau nu poți da acces, apasă **sau alege un punct pe hartă**, apoi apasă pe hartă acolo unde ești („Dă click pe hartă acolo unde ești”).
3. Lista se ordonează după distanță („după distanță”), iar primul loc care respectă filtrele tale este marcat cu eticheta „Cel mai aproape”: apare în panoul **Cel mai apropiat loc potrivit**, în listă și în detalii, iar pe hartă este înconjurat de un cerc și legat de poziția ta cu o linie punctată. Apasă pe panou ca să deschizi detaliile locului.

![Cel mai apropiat loc, după „Folosește locația mea”](../Documentație%20proiect/capturi/04-cel-mai-aproape.png)

*Poziția ta (punctul albastru), cel mai apropiat loc (Starbucks, la 81 m) și lista ordonată după distanță.*

Poți schimba poziția oricând (**Mută pe hartă**) sau o poți șterge (**Șterge**); lista revine la ordonarea după notă.

**Traseu.** În detaliile oricărui loc apasă **Traseu până aici**; pentru cel mai apropiat loc, traseul apare în panoul „Cel mai apropiat loc potrivit”. Alegi **Pe jos** sau **Mașină** și vezi traseul pe străzi, durata, distanța și pașii.

**Pe telefon** (ecran de aproximativ 390 px) panoul și lista stau sub hartă, iar cardul de detalii se deschide în partea de jos a hărții; derulează cardul dacă nu încape.

![Harta pe telefon](../Documentație%20proiect/capturi/10-mobil-harta.png)

*Pe telefon: harta, iar sub ea panoul cu locația, filtrele și lista. Captura nu include bara de sus.*

![Cardul de detalii pe telefon](../Documentație%20proiect/capturi/11-mobil-detalii.png)

*Pe telefon, cardul de detalii se deschide jos, peste partea de jos a hărții; locul selectat rămâne vizibil deasupra lui.*

# 👤 Contul tău

Ca să scrii recenzii, să salvezi favorite și să faci check-in ai nevoie de un cont cu **username și parolă**.

- **Cont nou:** *Intră în cont* → *Creează cont* → alege un username (3–30 de caractere: litere fără diacritice, cifre, `.`, `_`, `-`; prefixul `test_` e rezervat) și o parolă de cel puțin 10 caractere, scrie parola încă o dată → *Creează cont*. Parolele prea comune sunt refuzate („Parola e prea comună, alege alta.”), la fel cele care încep sau se termină cu spațiu.
- **Autentificare:** *Intră în cont* → username și parolă → *Intră*. Dacă greșești parola, apare „Username sau parolă greșită.” (mesajul e același și dacă username-ul nu există). După aproximativ 5 încercări într-un minut apare „Prea multe încercări. Mai încearcă peste N secunde.”, iar contul se deblochează după cam un minut.
- **Deconectare:** butonul *Ieșire* din meniul contului. Fereastra de autentificare se închide și cu tasta Escape; tot Escape închide panoul unui loc (nu și când scrii într-un câmp de formular).

![Fereastra de autentificare](../Documentație%20proiect/capturi/05-intra-in-cont.png)

*Intră în cont: username și parolă; dedesubt, linkul către „Creează cont”.*

![Crearea unui cont](../Documentație%20proiect/capturi/06-creeaza-cont.png)

*Creează cont: username, parola (minimum 10 caractere) și încă o dată parola. Dacă cele două parole diferă, apare „Parolele nu coincid.”; dacă username-ul e luat, „Username-ul e deja folosit.”*

![Utilizator autentificat](../Documentație%20proiect/capturi/07-autentificat.png)

*După autentificare, în bara de sus apar paginile Favorite și Contul meu, iar în dreapta inițiala și numele tău; apăsând pe ele se deschide meniul contului.*

## Recenzii

Deschide detaliile unui loc și coboară la secțiunea **Recenzii**.

1. **Adaugă:** în „Scrie o recenzie” dă o notă de la 1 la 5 (stele) pe fiecare dintre cele cinci criterii, scrie opțional un comentariu (cel mult 2000 de caractere) și apasă **Trimite**. Notele locului se recalculează imediat, pentru toți utilizatorii.
2. **Editează:** ai o singură recenzie la un loc. Formularul „Recenzia ta” se completează cu notele tale; modifică-le și apasă **Actualizează**.
3. **Șterge:** **Șterge recenzia mea**, apoi confirmă. Mediile locului se recalculează.

Dacă ai făcut check-in la acel loc înainte de recenzie, recenzia ta primește eticheta **Vizită confirmată**. Proprietarul locului poate răspunde la recenzii; răspunsul apare sub recenzie, dar nu poate șterge sau schimba recenzia.

![Panoul locului Bucharest Hubb cu formularul „Scrie o recenzie”: cinci criterii cu stele, comentariu de 62 de caractere din 2000 și butonul Trimite](../Documentație%20proiect/capturi/12-recenzie.png)

*Secțiunea Recenzii: lista cu „Vizită confirmată” și formularul cu stele pe cele cinci criterii.*

## Favorite

În detaliile unui loc apasă inima (**Favorit**). Locurile salvate au contur auriu pe hartă și apar în pagina **Favorite** din bara de sus, unde ai butoanele *Arată pe hartă* și *Scoate*. O a doua apăsare pe inimă scoate locul din favorite.

![Pagina Favorite cu trei locuri salvate și butoanele „Arată pe hartă” și „Scoate din favorite”](../Documentație%20proiect/capturi/21-favorite.png)

*Pagina Favorite: locurile salvate, cu „Arată pe hartă” și „Scoate”.*

## Check-in manual

Când ajungi într-un loc, deschide-i detaliile și, în secțiunea **Acum**, apasă **Check-in aici**. Opțional alegi cât de aglomerat e (1 = foarte plin, 5 = aproape gol). Browserul îți cere locația, iar serverul verifică doar dacă ești la **cel mult 150 m** de loc; coordonatele tale **nu se salvează**, doar distanța. Ceilalți văd doar câți studenți sunt acolo acum (și media aglomerării raportate), nu și cine. Check-in-ul durează **2 ore** și expiră singur; ai un singur check-in activ, iar unul nou îl închide pe cel vechi. Apasă **Check-out** când pleci (și din meniul contului).

![Panoul Bibliotecii „Ienăchiță Văcărescu” după check-in: „1 student aici acum”, „Ești aici de la 16:29 (expiră la 18:29)” și butonul Check-out; sus, insigna „Aici: …”](../Documentație%20proiect/capturi/13-check-in.png)

*Secțiunea Acum: „N studenți aici acum”, ora de început și de expirare, butonul Check-out.*

## Check-in automat

Dacă nu vrei să apeși de fiecare dată, activează **Check-in automat** din meniul contului (comutatorul este oprit implicit):

- cât timp este pornit, browserul îți urmărește poziția; poziția **rămâne în browser**, serverul primește coordonatele doar în clipa check-in-ului, ca să verifice distanța, și nu le salvează;
- dacă stai aproximativ **2 minute la cel mult 75 m** de un loc deschis, se face check-in (marcat „automat”);
- când te îndepărtezi la **peste 200 m**, se face check-out;
- dacă faci tu check-out manual, aplicația nu mai face check-in automat la acel loc până nu pleci la peste 200 m.

Funcționează doar cât pagina e deschisă și browserul are acces la locație. Îl oprești oricând din același comutator.

![Meniul contului cu comutatorul „Check-in automat” pornit; mesajul roșu apare când browserul a refuzat accesul la locație](../Documentație%20proiect/capturi/14-check-in-automat.png)

*Meniul contului, cu comutatorul „Check-in automat” și explicația lui.*

## Propune o modificare

Ai găsit o adresă greșită, un program vechi sau un pin pus aiurea? Deschide detaliile locului → **Propune o modificare**. Poți schimba numele, tipul, adresa, descrierea, programul și site-ul și poți **muta pinul**: apasă pe hartă unde e locul de fapt (apare un pin fantomă și distanța față de poziția veche; cel mult 2 km). Adaugă un mesaj și apasă **Trimite propunerea**. Se trimit doar câmpurile schimbate; poți avea o singură propunere în așteptare pe loc. Un administrator o verifică: dacă o aprobă, locul se schimbă pentru toți; dacă o respinge, vezi motivul în **Contul meu → Cererile mele de modificare**.

![Formularul „Propune o modificare” pentru Biblioteca Chimiei, cu pin fantomă pe hartă și „mutare de 204 m”](../Documentație%20proiect/capturi/15-propune-modificare.png)

*Formularul de propunere, cu câmpurile locului și mutarea pinului pe hartă.*

## Contul meu

Pagina **Contul meu** are: check-in-ul activ și **istoricul** tău (cu *Șterge istoricul*, după confirmare), **cererile mele de modificare** și **cererile mele de revendicare**, fiecare cu starea (în așteptare, aprobată, respinsă) și motivul respingerii.

![Pagina Contul meu: check-in activ, istoric și cererile de modificare cu starea Respinsă (cu motiv) și Aprobată](../Documentație%20proiect/capturi/20-contul-meu.png)

*Contul meu: check-in-uri, cereri de modificare și de revendicare.*

# 🏪 Proprietar loc

Dacă administrezi o cafenea, o bibliotecă sau un spațiu de coworking de pe hartă:

1. intră în cont, deschide detaliile locului și caută **Revendică locul**;
2. scrie funcția ta în local și un contact (telefon sau e-mail) – mesajul trebuie să aibă între 10 și 1000 de caractere – și trimite cererea;
3. administratorul o verifică; vezi starea ei (în așteptare, aprobată sau respinsă, cu motivul) în **Contul meu**.

![Formularul de revendicare a locului Ambient Cafe: funcția în local, contact și contorul 70/1000](../Documentație%20proiect/capturi/18-revendicare.png)

*Formularul „Revendică locul”.*

După aprobare apare pagina **Locurile mele**, unde poți:

- schimba direct **descrierea, programul și site-ul**, publica un **anunț** scurt (apare în detaliile locului) sau bifa **Închis temporar** (locul iese din „cel mai apropiat” și nu primește check-in);
- **răspunde la recenzii** din detaliile locului;
- vedea **statisticile locului**: nota generală pe săptămâni, check-in-urile pe ore și pe zile și media tipului de loc ca reper.

Numele, adresa și poziția nu se schimbă direct: le propui cu **Propune o modificare**, iar administratorul decide. Nu poți șterge sau modifica recenziile.

![Pagina Locurile mele: anunț, „Închis temporar”, patru cifre de statistică și graficul notei generale pe săptămâni](../Documentație%20proiect/capturi/19-locurile-mele.png)

*Locurile mele: formularul de editare și statisticile locului.*

# 📊 Statistici

Pagina **Statistici** (din bara de sus) nu cere cont.

![Pagina Statistici, cu date reale](../Documentație%20proiect/capturi/08-statistici.png)

*Pagina Statistici pe datele din baza de date: filtre, cifre, Top 10, mediile pe tip de loc, recenziile pe săptămână și comparația unui loc.*

Sus ai **filtrele**: tipul de loc, criteriul și numărul minim de recenzii. Tipul și criteriul se aplică cifrelor, graficului pe tip, graficului pe săptămâni, Top 10 și secțiunii Check-in-uri; la „Media pe criteriu, pe tip de loc” se arată doar tipul și criteriul alese, iar criteriul *General* arată toate criteriile. *Minim recenzii (Top 10)* se aplică doar clasamentului.

| Element | Ce arată |
| --- | --- |
| Cifrele de sus | câte locuri sunt pe hartă (și câte au recenzii), câte recenzii, câți studenți au scris recenzii, media pe criteriul ales |
| Top 10 locuri | cele mai bine notate locuri pe criteriul ales; culoarea barei = tipul locului. *Vezi ca tabel* arată aceleași date ca tabel |
| Media pe criteriu, pe tip de loc | compară bibliotecile, cafenelele și spațiile de coworking pe fiecare criteriu |
| Recenzii pe săptămână | câte recenzii s-au scris în fiecare săptămână, pe tip de loc; săptămânile încep luni, ora Bucureștiului, iar ultima săptămână este în curs |
| Compară un loc cu media tipului său | alegi un loc din listă și îi vezi notele lângă media tipului său |
| Check-in-uri: ocuparea pe ore | la ce ore se fac cele mai multe check-in-uri (ora Bucureștiului), cu orele de vârf scrise sub grafic |
| Check-in-uri: zilele săptămânii | în ce zile se fac cele mai multe check-in-uri |
| Cele mai pline locuri acum | locurile cu cei mai mulți studenți cu check-in activ în acest moment (nu există pe datele demonstrative) |

![Statistici: ocuparea pe ore, zilele săptămânii și cele mai pline locuri acum](../Documentație%20proiect/capturi/22-statistici-check-in.png)

*Secțiunea Check-in-uri: ocuparea pe ore, zilele săptămânii și cele mai pline locuri acum.*

Ține mouse-ul (sau degetul) pe o bară sau pe grafic ca să vezi valoarea exactă. Comutatorul **Date reale / Date demonstrative** din dreapta sus arată tot timpul ce vezi. Dacă încă nu există recenzii, pagina scrie „Încă nu există recenzii” și propune **Arată datele demonstrative**. Datele demonstrative sunt locurile reale cu recenzii și check-in-uri **fictive**, generate pentru prezentare (670 de recenzii, 1927 de check-in-uri; media 3.32). Dacă datele demonstrative nu se încarcă, apare un mesaj de eroare și butonul „Încearcă din nou”. Datele reale se actualizează automat.

![Pagina Statistici, pe date demonstrative](../Documentație%20proiect/capturi/09-statistici-demo.png)

*Pe datele demonstrative apare o notă care spune că recenziile sunt fictive.*

# 🛡️ Administrator

Un cont devine administrator doar din consola Convex (`npx convex run admin:makeAdmin '{"userId":"<id>"}'`), nu din aplicație. Administratorul vede în bara de sus pagina **Admin** (cu numărul cererilor în așteptare) și insigna „admin”.

![Pagina Administrare, fila „Cereri de modificare”: tabelul Câmp / Acum / Propus, „Mutare de 204 m”, câmpul Motiv și butoanele Respinge și Aprobă](../Documentație%20proiect/capturi/16-admin-cereri.png)

*Admin → Cereri de modificare: valorile „acum” și „propus”, motiv opțional, Respinge / Aprobă.*

Pagina **Admin** are patru file:

- **Cereri de modificare:** pentru fiecare propunere vezi un tabel *Acum / Propus*; la mutări poți apăsa „Vezi pe hartă” și previzualizezi noua poziție. Scrii opțional un motiv și apeși **Aprobă** (modificarea se aplică imediat) sau **Respinge**.
- **Revendicări:** cererile de proprietar în așteptare, cu mesajul solicitantului; aprobi sau respingi (cu motiv). Dedesubt, „Locuri cu proprietar”, de unde poți **revoca** dreptul unui proprietar.
- **Recenzii:** ultimele recenzii, cu **Șterge recenzia** (după confirmare) pentru spam sau conținut nepotrivit.
- **Locuri:** căutare după nume și **Adaugă loc**; pentru fiecare loc, *Arată pe hartă* și *Editează*.

**Pe hartă**, administratorul poate: **adăuga un loc** (*Adaugă loc* → click pe hartă unde este locul → nume, tip, adresă, program, descriere, site → salvează), **edita** un loc (inclusiv „închis temporar” și „închis definitiv”), **muta** un loc (pinul nou apare cu distanța față de cel vechi) și **șterge** un loc (după confirmare; se șterg și recenziile, favoritele, check-in-urile și cererile lui, în fundal).

![Panoul „Editează locul” al administratorului: nume, tip, adresă, descriere, program, site și „Alege poziția nouă pe hartă”](../Documentație%20proiect/capturi/17-admin-loc.png)

*Editarea unui loc de către administrator, cu acțiunile de mutare și ștergere.*

Locurile noi din scraper nu se adaugă din interfață: echipa rulează scraper-ul și importul din consolă (`npx convex run importData:places`), iar locurile apar pe hartă fără alte modificări.

# ❓ Probleme frecvente

| Problemă | Ce poți face |
| --- | --- |
| „Nu ai permis accesul la locație” / „Browserul a refuzat accesul la locație” | Permite locația din setările browserului (iconița de lângă adresă) sau alege punctul pe hartă; fără locație nu merg check-in-ul manual și cel automat |
| „Ești prea departe de loc pentru check-in (N m; maximum 150 m)” | Check-in-ul merge doar la cel mult 150 m de loc; apropie-te sau verifică dacă telefonul are locația precisă (GPS) activată |
| „Locul este închis” la check-in | Locurile închise temporar sau definitiv nu primesc check-in |
| Check-in-ul automat nu pornește | Verifică comutatorul din meniul contului, accesul la locație și că pagina e deschisă; trebuie să stai ~2 minute la cel mult 75 m de un loc deschis; după un check-out manual trebuie să pleci mai întâi la peste 200 m |
| „Niciun loc nu se potrivește filtrelor” | Scade notele minime, bifează „Include locurile fără recenzii” sau apasă *Resetează filtrele* |
| „Username sau parolă greșită.” | Verifică username-ul și parola |
| „Prea multe încercări. Mai încearcă peste N secunde.” | Așteaptă cam un minut, apoi încearcă din nou |
| „Parola e prea comună, alege alta.” / „Parola trebuie să aibă cel puțin 10 caractere.” | Alege o parolă mai lungă și mai neobișnuită |
| „Ai deja o cerere în așteptare pentru acest loc” | Ai deja o propunere sau o revendicare netratată la acel loc; așteaptă decizia administratorului |
| „Poziția nouă e prea departe de cea actuală (maximum 2 km)” | Pinul se poate muta cu cel mult 2 km printr-o propunere; pentru mutări mai mari scrie administratorului |
| Traseul nu apare | Traseul pe străzi cere serviciul de rutare ArcGIS (cheie API); dacă apare „Nu am putut calcula traseul”, încearcă din nou sau folosește distanța în linie dreaptă |
| Un loc lipsește, are adresa greșită sau e închis | Apasă „Propune o modificare” (adresă, program, poziție); locurile lipsă le adaugă administratorul |

**Sursa datelor.** Locurile provin din OpenStreetMap (© OpenStreetMap contributors, licența ODbL): 143 din selecția automată și 13 din lista echipei (coordonatele lor vin tot din OpenStreetMap), plus 41 din Overture Maps (© Overture Maps Foundation, tema Places, licența CDLA-Permissive-2.0), în total 197. Locurile din Overture urmează să fie verificate pe teren de echipă. Notele vin din recenziile utilizatorilor aplicației, iar ocuparea „acum” din check-in-urile lor; recenziile și check-in-urile din baza de date de test sunt fictive.
