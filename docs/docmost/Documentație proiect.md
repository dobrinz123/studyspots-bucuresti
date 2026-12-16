# Documentație proiect

**StudySpots București** – aplicație web GIS pentru găsirea locurilor potrivite pentru învățat din București (biblioteci, cafenele, spații de coworking), cu recenzii pe criterii specifice studiului, check-in (manual și automat) pentru ocuparea „acum”, proprietari care își administrează locul, propuneri de modificare aprobate de administrator și 197 de locuri adunate din surse de date deschise (OpenStreetMap, Overture Maps).

Documentația o scriem toți: fiecare secțiune are un responsabil și a fost scrisă întâi în „versiune inițială”, apoi rescrisă detaliat după implementare. La 16 decembrie 2026 toate secțiunile sunt în versiune detaliată. Regula și starea fiecărei secțiuni sunt în pagina **Organizare proiect**.

# 👥 Echipa proiectului

| Nume | Grupa | Rol |
| --- | --- | --- |
| Dobrin David Marius | 342C5 | Lider de echipă |
| Rusu Andrei Alexandru | 342C5 | Membru |
| Susai Florian | 342C5 | Membru |

# 🔗 Link-uri proiect

| Resursă | Link | Observații |
| --- | --- | --- |
| Board Trello | [https://trello.com/b/KF7M3PPl](https://trello.com/b/KF7M3PPl/studyspots-bucure%C8%99ti-proiect-isi) | Membrii echipei și cadrul didactic se adaugă pe board. Coloane: Backlog, To Do, In Progress, Review, Done. |
| Repository GitHub | [https://github.com/dobrinz123/studyspots-bucuresti](https://github.com/dobrinz123/studyspots-bucuresti) | Conține README cu pașii de rulare; accesibil cadrului didactic. |
| Aplicația (demo final) | https://example.com | Se completează după publicarea aplicației (deployment Convex cloud + hosting). |

# 📖 Cuprins

1. **Introducere**
   - Tema generală și obiectivele propuse
   - Studiu de piață – aplicații / abordări similare în domeniu
2. **Documentație funcțională și tehnică**
   - Arhitectura generală a aplicației (diagramă arhitectură, structurarea datelor – 7 tabele, datele GIS și scraper-ul multi-sursă, interfețele aplicației – API-ul Convex, interfața cu utilizatorul, pagina Statistici)
   - Cazuri de utilizare și funcționalități
   - Modelarea procesului (șase fluxuri: recenzie, cel mai apropiat loc, check-in manual, check-in automat, cerere de modificare, revendicare)
   - Tehnologii
3. **Organizare proiect**
   - Împărțirea responsabilităților
   - Planificarea activităților (starea task-urilor B1–B14, F1–F13, D1–D10, Gantt, ce rămâne pe echipă)
   - Documentația: cine scrie și cum
   - Identificarea riscurilor
4. **Testare**
   - Mediul de test, cazurile de test, testele automate (57) și colecția Postman (129 de cereri), lista de bug-uri, rundele de testare
5. **Ghid de utilizare**
