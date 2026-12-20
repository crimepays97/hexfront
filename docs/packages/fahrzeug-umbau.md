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

## Stand
- Messung und Plan fertig. Gebaut ist noch nichts. Nächster Schritt: Pilot Kampfpanzer.
