# Ghid de utilizare

> Responsabil: **Susai Florian** (D8) · în lucru: secțiunile marcate *(în lucru)* descriu funcții planificate; ghidul se completează cu capturi de ecran la versiunea finală.

StudySpots te ajută să găsești un loc bun de învățat în București: o bibliotecă, o cafenea sau un spațiu de coworking. Fiecare loc are note de la 1 la 5 date de studenți pe cinci criterii. Pentru toate criteriile, **5 este cel mai bine**.

| Criteriu | Ce înseamnă nota 5 |
| --- | --- |
| Aglomerație | de obicei găsești loc liber |
| Prize | găsești ușor o masă lângă priză |
| Liniște | te poți concentra fără zgomot |
| Wi-Fi | internet rapid și stabil |
| Siguranța zonei | zonă sigură și ușor de ajuns, și seara |

Nota **generală** a unui loc este media celor cinci criterii.

# 🗺️ Ecranul Hartă

```plantuml
@startsalt
title Mockup - vederea Harta
{+
  { <b>StudySpots București | [Harta] | [Statistici] | [Favorite] | [Locurile mele] | [Admin] | [Autentificare] }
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
      .        (insigna pe marker: studenti aici acum)
      .
    } | {+
      <b>Detalii loc
      Adresa, program
      Anunt proprietar: program prelungit in sesiune
      Aglomeratie 3.8 | Prize 4.2
      Liniste 4.5 | Wi-Fi 4.0
      Siguranta 4.6
      Acum: 3 studenti aici | aglomerare 2/5
      [Check-in aici] | [Check-out]
      [Favorit] | [Adauga recenzie]
      --
      <b>Recenzii
      ana.m - Vizita confirmata - 4.6
      Raspunsul proprietarului: Multumim!
      --
      Sunteti proprietarul? | [Revendica locul]
    }
  }
}
@endsalt
```

Ecranul are trei părți:

- **bara de sus**: trecerea între *Hartă* și *Statistici* și butonul *Intră în cont*;
- **panoul din stânga** (pe telefon: sub hartă): locația ta, filtrele și lista locurilor;
- **harta**: fiecare loc este un punct colorat după tip – albastru = bibliotecă, portocaliu = cafenea, verde = coworking. Legenda este în colțul hărții.

**Vezi detaliile unui loc.** Apasă pe un punct de pe hartă sau pe un loc din listă. Se deschide un card cu adresa, programul, nota generală, nota pe fiecare criteriu și numărul de recenzii. Locurile fără recenzii au eticheta „nou" în listă și mesajul „Nicio recenzie încă" în card. Cardul se închide din butonul ×.

**Filtrează locurile.** În cardul **Filtre**:

1. alege tipul: *Toate*, *Biblioteci*, *Cafenele* sau *Coworking*;
2. mută cursorul unui criteriu ca să ceri o notă minimă (de exemplu *Liniște ≥ 4*). Poți combina mai multe criterii.

Harta și lista se actualizează imediat. Titlul listei arată câte locuri au rămas („12 din 143 locuri"). Butonul **Resetează** anulează toate filtrele. Atenție: când filtrezi după note, locurile fără recenzii nu apar, pentru că nu au încă note.

**Găsește cel mai apropiat loc potrivit.**

1. Apasă **Folosește locația mea** și permite accesul la locație în browser.
2. Dacă nu vrei sau nu poți da acces, apasă **sau alege un punct pe hartă**, apoi apasă pe hartă acolo unde ești.
3. Lista se ordonează după distanță, iar primul loc care respectă filtrele tale este marcat pe hartă și în detalii cu eticheta „Cel mai aproape".

Poți schimba poziția oricând (**Mută pe hartă**) sau o poți șterge; lista revine la ordonarea după notă.

# 👤 Contul tău

Ca să scrii recenzii, să salvezi favorite și să faci check-in ai nevoie de un cont cu **username și parolă**.

- **Cont nou:** *Intră în cont* → *Creează cont* → alege un username și o parolă de cel puțin 10 caractere, scrie parola încă o dată → *Creează cont*. Parolele prea comune sunt refuzate.
- **Autentificare:** *Intră în cont* → username și parolă → *Intră*. După mai multe încercări greșite trebuie să aștepți puțin înainte să încerci din nou.
- **Deconectare:** butonul *Ieșire*, lângă numele tău din bara de sus.

**Scrie o recenzie** *(în lucru)*. Deschide detaliile locului → **Adaugă recenzie** → dă o notă de la 1 la 5 pe fiecare criteriu și, dacă vrei, un comentariu → salvează. Notele locului se recalculează imediat, pentru toți utilizatorii. Poți avea o singură recenzie la un loc: dacă scrii din nou, recenzia ta anterioară este înlocuită. Dacă ai făcut check-in la acel loc, recenzia ta primește eticheta „Vizită confirmată".

**Favorite** *(în lucru)*. Din detaliile unui loc apasă **Favorit**. Locurile salvate apar evidențiate pe hartă și în pagina *Favorite*. O a doua apăsare scoate locul din favorite.

**Check-in** *(în lucru)*. Când ajungi într-un loc, deschide-i detaliile și apasă **Check-in aici**. Aplicația îți cere locația și verifică dacă ești la cel mult 150 m de loc; opțional spui cât de aglomerat e acum (1–5). Ceilalți văd doar câți studenți sunt acolo acum, nu și cine. Când pleci, apasă **Check-out**; dacă uiți, check-in-ul se închide singur după 2 ore. Un check-in nou la alt loc îl închide pe cel vechi.

# 🏪 Proprietar loc *(în lucru)*

Dacă administrezi o cafenea, o bibliotecă sau un spațiu de coworking de pe hartă:

1. intră în cont, deschide detaliile locului și apasă **Revendică locul**;
2. scrie ce funcție ai în local și cum poate fi verificată (site-ul oficial, adresa de e-mail sau telefonul localului) și trimite cererea;
3. administratorul aplicației verifică cererea; vezi starea ei (în așteptare, aprobată sau respinsă, cu motivul) în **Locurile mele**.

După aprobare, din **Locurile mele** poți:

- schimba programul, descrierea și site-ul locului, publica un **anunț** scurt (de exemplu „deschis până la 23:00 în sesiune") sau marca locul **închis temporar**;
- **răspunde la recenzii** (răspunsul apare sub recenzie);
- vedea **statisticile locului**: notele în timp și orele cu cele mai multe check-in-uri.

Proprietarul nu poate șterge sau modifica recenziile și nici nu poate muta sau șterge locul; pentru acestea, scrie administratorului.

# 📊 Statistici

Pagina **Statistici** (din bara de sus) nu cere cont. Sus ai filtrele care se aplică pe toată pagina: tipul de loc, criteriul și numărul minim de recenzii pe care trebuie să le aibă un loc ca să intre în clasament.

| Element | Ce arată |
| --- | --- |
| Cifrele de sus | câte locuri sunt pe hartă, câte recenzii, câți studenți au scris recenzii, media pe criteriul ales |
| Top 10 locuri | cele mai bine notate locuri pe criteriul ales; culoarea barei = tipul locului. *Vezi ca tabel* arată aceleași date ca tabel |
| Media pe criteriu, pe tip de loc | compară bibliotecile, cafenelele și spațiile de coworking pe fiecare criteriu |
| Recenzii pe săptămână | câte recenzii s-au scris în fiecare săptămână, pe tip de loc; ultima săptămână este în curs |
| Compară un loc | alegi un loc din listă și îi vezi notele lângă media tipului său |
| Ocuparea pe ore *(în lucru)* | la ce ore și în ce zile se fac cele mai multe check-in-uri |

Ține mouse-ul (sau degetul) pe o bară sau pe grafic ca să vezi valoarea exactă. Dacă încă nu există recenzii, pagina propune **Date demonstrative**: locurile reale din OpenStreetMap cu recenzii **fictive**, generate pentru prezentare. Comutatorul *Date reale / Date demonstrative* din dreapta sus arată tot timpul ce vezi.

# 🛡️ Administrator *(în lucru)*

Contul de administrator are în plus:

- **Adaugă loc:** apasă pe hartă unde este locul, completează numele, tipul, adresa, programul și descrierea, apoi salvează. Locul apare imediat pentru toți utilizatorii.
- **Mută / editează un loc:** trage punctul în poziția corectă sau modifică detaliile din formular.
- **Șterge un loc:** se șterg și recenziile și favoritele lui.
- **Moderează recenziile:** șterge recenziile nepotrivite sau spam.
- **Revendicări:** aprobă sau respinge cererile de proprietar (cu motiv) și poate retrage dreptul unui proprietar.
- **Locuri noi din scraper:** echipa rulează scraper-ul și importul din consolă (`npx convex run importData:places`); locurile noi apar pe hartă fără alte modificări.

Un cont devine administrator doar din consola Convex (`npx convex run admin:makeAdmin`), nu din aplicație.

# ❓ Probleme frecvente

| Problemă | Ce poți face |
| --- | --- |
| „Nu ai permis accesul la locație" | Permite locația din setările browserului (iconița de lângă adresă) sau alege punctul pe hartă |
| „Niciun loc nu se potrivește filtrelor" | Scade notele minime sau apasă *Resetează filtrele* |
| „Username sau parolă greșită" | Verifică username-ul și parola; după mai multe încercări greșite, așteaptă puțin |
| „Ești prea departe de loc pentru check-in" *(în lucru)* | Check-in-ul merge doar la cel mult 150 m de loc; verifică dacă telefonul are locația precisă activată |
| Un loc lipsește sau are adresa greșită | Datele vin din OpenStreetMap și Overture Maps; anunță administratorul (sau proprietarul locului), care îl poate adăuga sau corecta |

**Sursa datelor.** Locurile provin din OpenStreetMap (© OpenStreetMap contributors, licența ODbL) și, după scraper, și din Overture Maps (Overture Maps Foundation). Notele vin din recenziile utilizatorilor aplicației, iar ocuparea „acum" din check-in-urile lor.
