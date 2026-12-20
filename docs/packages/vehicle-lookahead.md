# Paket: Fahrzeuge vorausschauend lenken (orch/pathfinding)

Stand 20.12.2026 · Problem: Fahrzeuge fahren frontal auf Haeuser, drehen zu spaet, Sanitaets-LKW stehen ohne Grund. Goal: weniger Wandkontakte, kein langes Stehen, Simulation deterministisch.

## Ursachen
1. `steer` (sim.js) kannte Haeuser nicht: nur `pushWalls` schob Fahrzeuge nach dem Aufprall heraus.
2. Enge Kurven bei vollem Tempo: Wendekreis (Tempo / 2,2) groesser als der Abstand zum Wegpunkt, der Rumpf kreist um ihn.
3. `cityWay` (city.js): steht ein Fahrzeug naeher an einer Wand als die Freiraum-Stufe `PADS`, liegt es in einer gesperrten Zelle, kein Nachbar ist niedriger, der Weg ist die eigene Zelle: Stillstand.
4. `supportStep` (sim.js): Liegt der Heer-Schwerpunkt auch nur knapp hinter dem LKW und ist die Gerade blockiert, wartet der LKW unbegrenzt in der Stadt.

## Fix
`houseAhead` (Spur voraus gegen Haeuser, ausweichen und bremsen, wie `bikeWay`), Bremsen bei scharfer Kurve, Taschen-Ausweg und Rueckwaerts-Feld fuer den LKW. Der Spurtest laeuft nicht, wenn das Wegfeld der Stadt in diesem Tick fuehrt (`u.cwt`), und nicht fuer den Boss-SUV (`bsv`).

## Messung
`node tools/vehicle-measure.mjs [march|fight] [--seed n]`, Test `test/vehicle-lookahead.test.ts`, Gassen `node tools/path-measure.mjs lane-`.
