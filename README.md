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

| Folder | Ce conține | Task-uri | Responsabil |
|---|---|---|---|
| `src/app/map` | Harta, straturile colorate, selectorul de oră, raza, Top 3, ruta, propunerea unui loc; `spot-panel/` = panoul locului selectat | T7, T8, T9 | Catalin |
| `src/app/services/weather` | Norii pe ore de la Open-Meteo | T3 | Rares |
| `src/app/services/score` | Luna (SunCalc) + formula scorului | T4 | Rares |
| `src/app/services/spots` | Locurile din `Locuri_Observare` (sau datele de test din `sample-spots.ts`) | T2, T8, T13 | Rares |
| `src/app/services/routing` | Ruta cu ArcGIS Routing | T9 | Catalin |
| `src/app/auth` | Login / înregistrare (Firebase Auth), `authGuard` | T11 | Robert |
| `src/app/observations` | Observații cu fotografie în stratul `Observatii` | T5, T12 | Robert |
| `src/app/favorites` | Favorite (`favorite/{uid}`) + pagina „Favoritele mele” | T13 | Robert |
| `src/app/checkins` | Check-in live „Observ aici diseară” (`checkins/{locId}`) | T14 | Robert |
| `database.rules.json` | Reguli Firebase Realtime Database | T11, T14 | Robert |

Cât timp `arcgis.layers.observationSpots` e gol în `environment.ts`, aplicația folosește 10 locuri de test din `sample-spots.ts`.

## Straturi ArcGIS Online

`Poluare_Luminoasa` (poligoane, clasa_bortle 1–9), `Locuri_Observare` (puncte), `Observatii` (puncte + atașamente foto).
URL-urile Feature Service se pun în `environment.ts` → `arcgis.layers` (`lightPollution`, `observationSpots`, `observations`).
