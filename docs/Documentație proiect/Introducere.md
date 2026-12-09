# Introducere

# 📗 Tema generală și obiectivele propuse

**Context și problemă.** Studenții din București au nevoie de locuri în care să poată învăța în afara căminului sau a casei: biblioteci, cafenele, spații de coworking. Informațiile despre aceste locuri sunt însă împrăștiate. Hărțile generale (Google Maps, Apple Maps) arată programul și un rating general, dar nu spun nimic despre ce contează de fapt pentru studiu: dacă e liniște, dacă există prize la mese, dacă Wi-Fi-ul merge, cât de aglomerat este locul și cât de sigură e zona seara. Recenziile text sunt greu de comparat, iar un student nou în oraș pierde timp mergând „la noroc".

**Soluția propusă.** StudySpots București este o aplicație web GIS care afișează pe hartă locurile potrivite pentru învățat din București. Fiecare loc este evaluat de studenți pe 5 criterii specifice studiului (aglomerație, prize, liniște, Wi-Fi, siguranța zonei), cu note de la 1 la 5. Mediile pe criterii permit filtrarea locurilor (de exemplu „liniște ≥ 4 și prize ≥ 4") și compararea lor obiectivă. Aplicația folosește poziția utilizatorului pentru a găsi cel mai apropiat loc care respectă filtrele, iar un dashboard arată statistici despre locuri și recenzii. Administratorul gestionează locațiile direct pe hartă.

**Motivarea soluției.** O hartă este forma naturală pentru o problemă de tipul „unde merg să învăț?": utilizatorul vede imediat locurile din jur, distanța și tipul lor. Ratingul structurat pe criterii transformă opiniile subiective în date comparabile și filtrabile. Datele inițiale despre locuri sunt importate din OpenStreetMap, astfel încât aplicația pornește cu locuri reale din București.

**Obiective**

- **O1** – afișarea pe hartă a locurilor de învățat din București, diferențiate pe tip (bibliotecă / cafenea / coworking);
- **O2** – recenzii cu rating pe 5 criterii: aglomerație, prize, liniște, Wi-Fi, siguranța zonei, plus comentariu;
- **O3** – filtrarea locurilor după tip și după praguri minime pe criterii;
- **O4** – găsirea celui mai apropiat loc de poziția utilizatorului (geolocalizare);
- **O5** – salvarea locurilor preferate la favorite, per utilizator;
- **O6** – administrarea locațiilor direct pe hartă (adăugare, editare, ștergere) de către administrator;
- **O7** – dashboard cu statistici despre locuri, ratinguri și recenzii.

**În afara scopului proiectului:** rezervarea locurilor, plăți, chat între utilizatori, aplicație mobilă nativă.

# 📚 Studiu de piață - aplicații / abordări similare în domeniu

| Aplicație | Ce face bine | Limitări pentru studenți | Ce facem diferit |
| --- | --- | --- | --- |
| Google Maps | Acoperire completă, program, rating general, fotografii, rute | Rating unic, general; nu există criterii precum prize, liniște sau Wi-Fi; nu se poate filtra după ele | Rating pe 5 criterii specifice studiului și filtrare după ele |
| Workfrom (workfrom.co) | Locuri pentru lucru remote, cu informații despre Wi-Fi, prize și zgomot | Orientat spre freelanceri și remote work la nivel global; acoperire slabă în București; nu include bibliotecile | Focus pe București și pe studenți; include biblioteci, cafenele și coworking |
| Foursquare / Yelp | Recenzii și sfaturi de la utilizatori, categorii de locuri | Recenzii text nestructurate, greu de comparat; orientate pe mâncare și divertisment | Recenzii structurate pe criterii, medii calculate automat și comparabile |
| Study spot finders universitare (ex. hărți ale spațiilor de studiu din campusuri) | Informații exacte despre sălile de lectură ale unei universități | Limitate la o singură instituție; fără cafenele sau coworking; de obicei fără recenzii | Acoperă tot orașul, toate tipurile de locuri, cu recenzii de la studenți |

**Concluzie.** Aplicațiile existente fie sunt generale (Google Maps, Foursquare) și nu au criterii relevante pentru studiu, fie sunt specializate pe remote work sau pe un singur campus. StudySpots București combină harta GIS a întregului oraș cu ratingul structurat pe criterii de studiu, filtrarea după aceste criterii și găsirea celui mai apropiat loc potrivit.
