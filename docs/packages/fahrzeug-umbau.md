# Fahrzeug-Umbau: flüssiger und realistischer (Plan 21.12.2026)

**Problem:** 400 Fahrzeuge kosten 39 ms je Bild (25 Bilder/s), 400 Soldaten nur 5 ms. Jedes Fahrzeug baut eigene Geometrien (4.938 Geometrien bei 400 Fahrzeugen, 245 bei 400 Soldaten). Zudem sollen die Fahrzeuge realistischer aussehen und die Türme der Kampfpanzer drehbar sein.
**Intent:** Das Einheitenlimit später anheben können, ohne dass es ruckelt; Fahrzeuge im Look des Zielbilds (Ben, 21.12.2026: sandfarbener Kampfpanzer mit Keilturm, Seitenschürzen, Staugut, in warmer Wüstenstadt).
**Goal:** 400 gemischte Einheiten höchstens 16 ms je Bild (`N=400 node test/perf.mjs`); Kampfpanzer, Zar, Matador, Planierpanzer im Zielbild-Look; Türme drehbar, wo gewünscht.

## Messung (`test/perf.mjs`, perf-view, 400 Einheiten, 21.12.2026)
| Einheiten | Bildzeit Median | Geometrien |
|---|---|---|
| 400 Infanterie | 5,0 ms | 245 |
| 400 Fahrzeuge (Kampfpanzer, Zar, Matador, Planierpanzer, BTR, Panzerkarre, Tigr, Búfalo, Technical, Narco) | 39,3 ms (P95 52,8) | 4.938 |

Schluss: Das Teilen von Geometrien (Instanzierung) ist der richtige Hebel. Die Modelle sind schon je Farbe zusammengefasst (`model-tank.js`), werden aber je Fahrzeug neu gebaut und einzeln gezeichnet.

## Plan (billig zuerst, Rundenlimit 2 bis 3 je Modell)
1. **Zielbild bestätigen:** Pilot Kampfpanzer in `model-view.html`, ein Bild gegen Bens Screenshot. Erst bei Bens Ja weitere Modelle.
2. **Instanzierung:** Geometrien je Fahrzeugtyp und Teil einmal bauen und teilen; je Teil ein `InstancedMesh` (Wanne, Turm, Rohr, Räder), Pose per Instanz-Matrix. Turm und Rohr bleiben eigene Teile, damit sie sich drehen. Vertex-Animation per Textur nur für Ketten und Laufwerk, nachrangig.
3. **Neue Modelle** in Reihenfolge Kampfpanzer, Zar, Matador, Planierpanzer, BTR, Panzerkarre, Rest. Bestehende Formen bleiben Vorbild, Stil realistischer (Schürzen, Staugut, Verwitterung, Fraktionsfarbe).
4. **Turmdrehung** (Spielverhalten, siehe Entscheidung unten).
5. **Messen:** `perf.mjs` mit 100 bis 600 Einheiten, Ergebnis in `einheitenlimit-messung.md`; erst dann das Limit anfassen.

## Türme: Ist-Stand im Code (`public/sim.js`)
| Gruppe | Fahrzeuge | Verhalten heute |
|---|---|---|
| Turm dreht unabhängig, Rumpf behält den Weg | BTR-97, Panzerkarre, Tigr, Búfalo | `aim()` |
| Begrenzter Schwenk (bewusst) | Mastodon (±10°, Rumpf dreht langsam), Mosquito (±30°) | `MAS`, `MINIG` |
| Ganzer Rumpf dreht zum Ziel (Modell hat aber einen Turm) | Kampfpanzer, Zar, Matador, Planierpanzer | `turn()` |
| Werfer ohne Turm, gerichtet über den Rumpf | K2-Volga, Babushka | Rumpf |
| Sonderfälle | Lobster (Flammenpanzer), Narco-Pickup, Technical (nur Waffe dreht im Kampf) | prüfen |

**Entscheidung nötig:** Kampfpanzer, Zar, Matador, Planierpanzer auf drehbare Türme umstellen heißt Spielverhalten ändern (Rumpf behält seinen Weg, Schüsse unabhängig). Dafür gilt die Folgenabschätzung (`docs/regeln/neue-mechanik.md`) und die Zustimmung von Ben und Bene. Vorschlag: Werfer (Volga, Babushka) bleiben fest.

## Stand 21.12.2026 (Zweig `experiment/fahrzeuge`, nicht gepusht)
- **Kampfpanzer-Pilot** (3 Runden): Sand, Team nur als Streifen/Flecken, Turm auf 0,8 Hoehe, schlankeres Rohr, Staugut, Staub. Falle: `poseUnit` setzt `bg.position` je Bild zurueck (Rueckstoss), darum liegt der Hoehenversatz in einer Innengruppe `bgi`.
- **Andere Fahrzeuge:** Huellfarben mit Sand gemischt (`sand()` in `model-parts.js`; Zar, Sherman, Planierpanzer, BTR, Panzerkarre, Tigr, M113, Lobster, Mastodon, Volga, Babushka). Fraktionston bleibt als Hauch. Turm nicht abgeflacht (Zar ist schon flach, Sherman soll hoch bleiben).
- **Messung CPU-Profil** (400 Fahrzeuge, `Profiler` ueber CDP): Szenengraph, nicht Animation: `updateMatrixWorld` 16 %, `multiplyMatrices` 6 %, `projectObject` 6 %, Draw-Aufrufe; Gleis-/Radrechnung nur 3 %. Der Besatzungs-Rig (rund 30 Knochen je Fahrzeug) und viele Teilnetze treiben das.
- **Gebaut: Fern-Stufe fuer Fahrzeuge** (`render3d.js` `VFAR`, `LOD_VEH_PX = 60`; `models3d.js poseUnit`): Fahrzeug unter 60 Pixel Laenge: Besatzung aus der Szene, Laufwerk steht still, kein Schatten der Raeder und Ketten, keine Pose-Rechnung. Ausgenommen: das gewaehlte Fahrzeug, Markierte, Geister.
- **Nicht gebaut:** Instanzierung ueber mehrere Fahrzeuge und Vertex-Animation. Grund: der Profiler zeigt Szenengraph-Kosten, die die Fern-Stufe zuerst beseitigt; Instanzierung ueber Einheiten ist ein Umbau von `render3d.js` mit eigenem Risiko (Teamfarben, Turmdrehung, Rueckstoss, Verblassen).

## Messung nach dem Umbau (`perf-view`, Edge, Median Bildzeit in ms, Feld-Ansicht; alt = Staging V510, neu = Zweig)
| Einheiten | nur 8 Panzer-Typen alt / neu | alle Typen gemischt alt / neu |
|---|---|---|
| 100 | 5,6 / 4,4 | 7,1 / 4,5 |
| 200 | 8,7 / 9,2 | 30,7 / 9,5 |
| 400 | 23,6 / 10 bis 17 (Streuung) | 40,4 / 19,9 |
| 600 | 27,7 / 16,6 | 39,7 / 17,5 |
Wiederholung 400 Panzer, drei Laeufe nacheinander: alt 13,1 / 13,1 / 13,6, neu 9,7 / 9,7 / 10,9. Die Rechnerlast schwankt (andere Sitzungen), darum je Messreihe nur das Verhaeltnis lesen: etwa 25 bis 55 % weniger Bildzeit. P95 bleibt um 30 ms (Spitzen).
- Tests: Vollsuite 687 von 687 bestanden (`npx vitest run --exclude ".claude/**" --exclude "node_modules/**"`).

## Grenzen / offen
- Simulation (Tickzeit 8 ms bei 400, 10 ms bei 600) ist nicht angefasst.
- Fern-Stufe nur im Renderer; Schwelle `LOD_VEH_PX` per `__hf3d.lodVeh()` einstellbar, nicht per Regler.
- Echtes Spiel (mit Anmeldung) nicht geprueft; nur `perf-view`.
