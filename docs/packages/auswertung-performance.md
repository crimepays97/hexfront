# Auswertungs-Kamerafahrt ohne Ruckeln (17.12.2026)

**Problem:** Die Kamerafahrt über das Feld im Auswertungsscreen am Ende eines Matches ruckelte wieder, die Replays danach liefen flüssig.
**Intent:** Die Auswertung soll so flüssig laufen wie der Rest des Spiels, ohne die Modellansicht (`sim-view.js`) zu verlieren.
**Goal:** Bildzeiten der Fahrt in der Modellansicht nahe an der normalen Ansicht (Messung `node test/tally-ride.mjs`), keine Ausreißer über 33 ms.

## Messung (150 Einheiten, 1600×900, `node test/tally-ride.mjs`, uneingeschränkte Bildrate)

| | Median | 95 % | 99 % | Maximum |
|---|---|---|---|---|
| normale Ansicht | 4,5 ms | 6,0 | 6,4–6,9 | 7–13 |
| Modellansicht vorher | 7,4 | 13,4 | 28,3 | 49 |
| Modellansicht nachher | 5,3 | 7,6 | 9,7 | 12 |

## Ursachen und Maßnahmen (Profil `PROFILE=1`)

1. `getParameters` 954 ms: ein Material für alle Meshes wechselte je Objekt zwischen normal, instanziert und Skinning, three baute das Programm je Objekt und Bild neu. Jetzt je Art ein eigenes Material (`variant` in `sim-view.js`), Teamfarben folgen in `tint()`.
2. `EdgesGeometry` 479 ms: Kanten wurden erst bei der Fahrt für neu ins Bild kommende Meshes gerechnet (je bis 19 ms). Jetzt im Leerlauf während des Matches vorgerechnet (`warmEdges`, aufgerufen nach 90 Bildern in `render3d.js`), und höchstens eine neue Kantengeometrie je Bild, Budget 2 ms statt 5.
3. Doppeltes `updateMatrixWorld`: das Bild unter dem Wisch wurde eben gezeichnet, die Matrizen sind aktuell (`matrixWorldAutoUpdate` aus, solange `reveal < 1`).

## Nachtrag: Ruckeln am Anfang der Auswertung (17.12.2026)

Ursache: Die Rekonstruktion des Schlüsselmoments (`prepareHighlight`, `rebuild` in `highlight.js`) rechnete das ganze Match in Stücken zu 1200 Ticks im Hauptthread nach, während die Auswertung lief. Gemessen mit 83 Einheiten: ein Stück blockierte 578 ms. Jetzt in Scheiben von 6 Ticks und höchstens 6 ms am Stück, dann Pause (`STEP`, `SLICE`); längster Stillstand der Ereignisschleife 155 ms auf 55 ms, gleiches Ergebnis. Echter Lauf auf Bens Rechner steht aus.

## Stand

- [x] Messwerkzeug `test/tally-ride.mjs`
- [x] drei Maßnahmen, Tests grün
- [ ] echter Lauf eines Matches bis zur Auswertung auf Bens Rechner (Rest-Ruckeln?)
