# SkyWatch

Aplicație web GIS care arată unde se vede cel mai bine cerul nopții în jurul Bucureștiului (proiect ISI).
Stack: Angular + ArcGIS Maps SDK for JavaScript (`@arcgis/core`) + Firebase (Auth, Realtime Database, Hosting) + Open-Meteo + SunCalc.

## Pornire

```bash
npm install
cp src/environments/environment.example.ts src/environments/environment.ts   # apoi completează cheile
npm start          # http://localhost:4200
```

`environment.ts` conține cheile Firebase și API key-ul ArcGIS și **nu** se urcă pe GitHub.

## Structură

| Folder | Modul | Responsabil |
|---|---|---|
| `src/app/map` | Modul Hartă: straturi, legendă, locație, (M2) rază + rută | Catalin |
| `src/app/services/score` | Serviciu Scor: Open-Meteo + SunCalc + formula | Rares |
| `src/app/auth` | Login / înregistrare (Firebase Auth), `users/{uid}` | Robert |
| `src/app/observations` | Observații cu foto, locuri propuse (M2) | Robert |
| `src/app/admin` | Check-in live + aprobare locuri (M2/M3) | Robert |
| `database.rules.json` | Reguli Firebase Realtime Database | Robert |

## Straturi ArcGIS Online

`Poluare_Luminoasa` (poligoane, clasa_bortle 1–9), `Locuri_Observare` (puncte), `Observatii` (puncte + atașamente foto).
URL-urile Feature Service se pun în `environment.ts` → `arcgis.layers`.
