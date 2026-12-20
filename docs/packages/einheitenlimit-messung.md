# Einheitenlimit: wo ruckelt es? (Messung 21.12.2026)

**Problem:** Ben will das Einheitenlimit (`maxQueue: 30` Plaetze je Welle, `public/rt.js:30`) anheben koennen, ohne dass es stark ruckelt; unklar ist der Flaschenhals.
**Intent:** Vor jeder Grafik- oder Limit-Arbeit die Engpaesse messen statt schaetzen.
**Goal:** Tabelle Einheiten gegen Bildzeit (Grafik) und Tickzeit (Simulation), daraus der naechste Hebel.

## Grafik (`N=<n> SECS=4 node test/perf.mjs`, Edge, 1600x900, nur Renderer ohne Simulation; Median Bildzeit in ms)
| Einheiten | gemischt mit Fahrzeugen: Feld / Zoom 6 / Zoom 10 | nur Infanterie: Feld / Zoom 6 / Zoom 10 |
|---|---|---|
| 100 | 4,7 / 5,2 / 6,5 | 2,5 / 2,4 / 4,3 |
| 200 | 9,6 / 9,6 / 11,6 | 2,9 / 3,0 / 8,0 |
| 400 | 18,1 / 14,4 / 16,1 (P95 bis 33,8) | 4,0 / 3,4 / 7,3 |
| 600 | 24,5 / 19,1 / 20,8 (P95 bis 34,3) | 4,3 / 3,8 / 8,7 |

Befund: Infanterie waechst kaum (vorgebackene Fernstufe, `laufanimation-lebendig.md`); gemischte Einheiten wachsen etwa linear, rund 0,04 ms je Einheit. Fahrzeuge sind der Grafik-Engpass (viele Einzelteile je Fahrzeug).

## Simulation (headless, `createRt` mit Stadt, Freedom-Guerilleros, `RT.maxQueue` angehoben; ms je Tick, beide Seiten zusammen)
| Einheiten | ms je Tick |
|---|---|
| 64 | 0,35 |
| 204 | etwa 2,0 |
| 404 | 7,5 bis 8,5 |
| 604 | 9,4 bis 9,8 |

Bei 60 Ticks je Sekunde sind 8 ms je Tick rund die Haelfte eines Prozessorkerns.

## Folgerung (Summe Grafik + Simulation ist geschaetzt, nicht zusammen gemessen)
- Gemischt: etwa 250 Einheiten halten 60 Bilder/s; 400 gemischt liegen bei etwa 25 ms (40 Bilder/s), 600 bei etwa 34 ms (30 Bilder/s).
- Nur Infanterie: auch 600 bleiben bei etwa 14 ms.
- Hebel 1: Fahrzeug-Grafik (Instanzierung/Vertex-Animation). Danach wuerde die Simulation (etwa 10 ms bei 600) zum Engpass.
- Hebel 2: Simulation ab etwa 400 Einheiten (Zielsuche, Wegfindung).
- Limit anheben veraendert die Balance (Reichweite, Flaechenschaden); vorher mit `tools/army-duel.mjs` pruefen.

## Grenzen
- Nur eine Rechnerausstattung (Edge, diese GPU); Simulation und Renderer nicht im selben Lauf.
- Simulationsmessung nur mit einer Einheitenart (Guerillero); Fahrzeug-Wegfindung kann teurer sein.
