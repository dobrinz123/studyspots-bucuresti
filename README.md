# StudySpots București

Proiect ISI – aplicație web GIS pentru găsirea locurilor de învățat din București (biblioteci, cafenele, coworking), cu recenzii pe criterii de studiu.

Echipa: Dobrin David Marius 342C5 (lider), Rusu Andrei Alexandru 342C5, Susai Florian 342C5.

## Structură

```
docs/
  Documentație proiect/     # documentația (4 pagini .md) cu schemele ca imagini în diagrame/
  docmost/                  # aceleași pagini, cu schemele ca blocuri PlantUML – pentru import în Docmost
  diagrams/                 # sursele PlantUML (.puml) ale schemelor
app/                        # aplicația: Vite + React + TypeScript + Convex + ArcGIS
```

Documentația: [Documentație proiect](docs/Documentație%20proiect/Documentație%20proiect.md) ·
[Introducere](docs/Documentație%20proiect/Introducere.md) ·
[Documentație funcțională și tehnică](docs/Documentație%20proiect/Documentație%20funcțională%20și%20tehnică.md) ·
[Organizare proiect](docs/Documentație%20proiect/Organizare%20proiect.md)

## Randare diagrame PlantUML

```powershell
# necesită Java + plantuml.jar, sau extensia PlantUML din VS Code
java -jar plantuml.jar -tpng -o "../Documentație proiect/diagrame" docs/diagrams/*.puml
```

## Rulare aplicație (app/)

```powershell
cd app
npm install
npx convex dev        # prima data: login + creeaza deployment; genereaza convex/_generated si scrie VITE_CONVEX_URL in .env.local
npx convex run places:seed   # date de test (alt terminal)
npm run dev
```
