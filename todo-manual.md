# TODO manual – Florian (D1–D8)

Lucrurile pe care trebuie să le fac eu, de mână. Bifez `[x]` pe măsură ce le termin.

> Toate comenzile se rulează din terminalul **WSL (Ubuntu)**, nu din PowerShell: `node_modules` sunt instalate pentru Linux.

---

## 1. Pornesc backend-ul și încarc datele (~10 min)

- [ ] În primul terminal:
  ```bash
  cd /mnt/c/Users/flori/Desktop/isi_project/studyspots-bucuresti/app
  npx convex dev
  ```
  - prima dată cere autentificare → intru cu GitHub;
  - la proiect: îl aleg pe al lui Dobrin, dacă există (îi cer să mă adauge în echipa Convex), altfel creez unul nou;
  - las terminalul deschis (comanda creează `.env.local`).
- [ ] În al doilea terminal, tot în folderul `app`:
  ```bash
  npx convex run importData:places      # trebuie să afișeze added: 143
  npx convex run importData:testData    # trebuie să afișeze users: 46, reviews: 670
  ```
  Dacă apare o eroare → o trimit lui Claude.
- [ ] Pornesc aplicația: `npm run dev` și deschid http://localhost:5173 în Chrome.

## 2. Verific aplicația (~15 min)

- [ ] Harta arată 143 de locuri colorate; la click pe un loc se deschide cardul de detalii.
- [ ] Pagina **Statistici** cu **Date reale**: aceleași cifre ca la **Date demonstrative** (143 de locuri, 670 de recenzii).
- [ ] Filtrele funcționează; „Folosește locația mea” găsește cel mai apropiat loc.
- [ ] Cont: „Intră în cont” → username → „Continuă” → confirm cu Windows Hello.
- [ ] Rulez cazurile marcate „DE RULAT” din `docs/03-testare.md` și scriu în coloana Stare **OK** sau **FAIL**.
- [ ] Fiecare FAIL devine un bug nou în lista din `docs/03-testare.md`, secțiunea 3.
- [ ] Completez rândul **R1** din tabelul „Rundele de testare” (secțiunea 4).

## 3. Randez diagramele (~15 min)

Pe laptop nu am Java, așa că folosesc site-ul oficial https://www.plantuml.com/plantuml. Pentru fiecare fișier: copiez conținutul `.puml`, îl lipesc pe site, descarc **SVG** și îl salvez în `docs/diagrams/out/` cu același nume.

- [ ] `use-case.puml` → `use-case.svg`
- [ ] `activity.puml` → `activity.svg`
- [ ] `activity-nearest.puml` → `activity-nearest.svg`
- [ ] `architecture.puml` → `architecture.svg`
- [ ] `er.puml` → `er.svg`
- [ ] `gantt.puml` → `gantt.svg`
- [ ] `mockup-harta.puml` → `mockup-harta.svg`
- [ ] `mockup-admin.puml` → `mockup-admin.svg`
- [ ] `mockup-dashboard.puml` → `mockup-dashboard.svg`

Dacă un mockup dă eroare pe site → trimit mesajul lui Claude (sintaxa mockup-urilor n-a putut fi verificată local).
Folderul `out/` e exclus din git: imaginile sunt pentru Docmost și pentru prezentări.

## 4. Board Trello – D2 (~20 min)

- [ ] Creez board-ul **StudySpots București** pe trello.com.
- [ ] Coloanele: **Backlog, To Do, In Progress, Review, Done**.
- [ ] „Share” → îi invit pe Dobrin, Andrei și pe cadrul didactic.
- [ ] Etichete: una pe culoare pentru fiecare membru, plus `bug`, `L10`, `L11`, `L12`, `L14`.
- [ ] Câte un card pentru fiecare task din `docs/01-documentatie-initiala.md`, secțiunea 8 (B1–B12, F1–F11, D1–D8), cu responsabilul și eticheta etapei.
- [ ] Mut în **Done**: D1, D3, D4, D5, D6 + ce au terminat Dobrin și Andrei.
- [ ] Adaug BUG-01…BUG-08 din `docs/03-testare.md` în Backlog, cu eticheta `bug`.
- [ ] Pun link-ul board-ului în `docs/01-documentatie-initiala.md`, secțiunea 1, în locul lui `https://trello.com/b/<board-id>`.

## 5. Documentația și Docmost (~20 min)

- [ ] În `docs/01-documentatie-initiala.md`, secțiunea 1: completez tabelul echipei (nume, grupă, cine e lider).
- [ ] Copiez în Docmost, în Space-ul echipei:
  - [ ] `docs/01-documentatie-initiala.md` (cu imaginile de la pasul 3)
  - [ ] `docs/02-structura-bd-si-api.md`
  - [ ] `docs/03-testare.md`
  - [ ] `docs/04-ghid-utilizare.md`

## 6. Anunț echipa și urc pe GitHub

- [ ] **Lui Dobrin:**
  - în `convex/schema.ts` am adăugat două câmpuri opționale (`osmId` la locuri, `testUsername` la utilizatori);
  - am adăugat fișierul `convex/importData.ts` (importul locurilor și al datelor de test);
  - am extins `stats:dashboard` (câmpurile vechi au rămas la fel);
  - BUG-01: nu mai rulăm `places:seed` după import (dublează Biblioteca Centrală Universitară).
- [ ] **Lui Andrei:**
  - în bara de sus există acum meniul Hartă / Statistici;
  - mai are de făcut formularul de recenzie (F5), favoritele (F10) și modul admin (F9).
- [ ] Commit + pull request:
  ```bash
  cd /mnt/c/Users/flori/Desktop/isi_project/studyspots-bucuresti
  git checkout -b florian/dashboard-docs
  git add README.md app docs
  git commit -m "Dashboard statistici, import date in Convex, documentatie D1-D8"
  git push -u origin florian/dashboard-docs
  ```
  Apoi deschid pull request-ul pe GitHub.
  Nu urc `m0.pdf`, `proj_isi.pdf` și nici acest fișier (`todo-manual.md`): comanda de mai sus nu le include.

## 7. Prezentări și finalizare – D8 (după calendar)

Structura fiecărei prezentări este în `docs/05-prezentari.md`.

- [ ] **11 decembrie 2026 – L10:** prezentarea de setup (datele GIS, harta cu locurile importate).
- [ ] **18 decembrie 2026 – L11:** prezentarea de implementare (filtre, cel mai apropiat loc, dashboard).
- [ ] **8 ianuarie 2027 – L12:** prezentarea de integrare și testare (cifrele din `docs/03-testare.md`).
- [ ] După ce Andrei termină F5, F9 și F10: reiau testele marcate „BLOCAT” din `docs/03-testare.md` (rundele R1, R2).
- [ ] **L13 (11–15 ianuarie):**
  - [ ] retestez bug-urile închise (runda R3);
  - [ ] fac capturi de ecran din aplicația finală și le pun în `docs/04-ghid-utilizare.md`, în locul mockup-urilor;
  - [ ] scot mențiunile „*(în lucru)*” din ghid pentru funcțiile terminate;
  - [ ] înregistrez un video cu demo-ul (plan de rezervă pentru L14).
- [ ] **Înainte de L14:**
  - [ ] link-ul aplicației publicate în `docs/01`, secțiunea 1 (în locul lui `https://example.com`);
  - [ ] diagramele randate din nou, dacă s-au schimbat;
  - [ ] documentația finală copiată în Docmost (lista din `docs/05-prezentari.md`, secțiunea „Documentația finală”).
- [ ] **19 ianuarie 2027 – L14:** prezentarea finală + demo, după scriptul din `docs/05-prezentari.md`.
