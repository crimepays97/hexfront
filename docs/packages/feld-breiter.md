# Paket: Feld 50 % breiter, zwei MG-Nester je Seite

**Problem:** Das Feld (3376 breit, 10368 lang) ist für zwei Nester, Basis und Stadt zu schmal. 
**Intent:** Mehr Raum an der Front; jede Seite soll ihre ganze Breite mit befestigten MG-Nestern abdecken. 
**Goal:** `H` = 5064; je Seite zwei `mgx` bei 25 % und 75 % der Breite (Reichweite 1350 ≥ 1266, die Kreise überdecken die ganze Breite); Basis und Stadt füllen die neue Breite.

## Umsetzung (15.12.2026)
- Länge `RT.w` 10368 → 11400 (+10 %); Stadt, Kasernen, Nester (2880 vom Ende) und Kulisse folgen der Länge.
- `public/sim.js`: `H = 5064`.
- `public/rt.js`: `RT.nestRows = [0.25, 0.75]`; zwei Start-Nester je Seite. Start-Nester zählen nicht gegen das Befestigungs-Limit 5 (`fortCount`, Bot-`have`, `fortsOf` in `game.js`), sonst gingen zwei Bauplätze verloren.
- `public/desert-barracks.js`: Anzahl der Hofgruppen folgt der Breite (21 statt 14); die beiden Ecktürme bleiben außen, dazwischen wiederholen sich die Gruppen.
- `public/city.js`: bis zu 46 Hausgruppen (vorher 30), 158 Gebäude samt Ständen.
- Tests: `rt.test.ts` (vier Nester, Reichweite deckt Breite), `city-behaviour.mjs 3 5`: 0 Einheiten in Häusern, 0 Stillstände.

## Offen
- Balance (Bene): längere Front, mehr Laufweg, vier Nester gesamt.
- Leistung auf Bens Grafikkarte (158 Häuser plus Deko).
