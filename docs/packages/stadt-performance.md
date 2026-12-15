# Stadt-Performance ohne Detailverlust (16.12.2026)

**Problem:** Nach dem Zusammenführen mit Benes Stand ist die Stadt mit 150 Einheiten langsamer; Benes Zusammenfassen der Häuser zu einem Mesh passt nicht zu Fables Häusern mit zwei Detailstufen und Windmaterial.
**Intent:** Das Spiel soll in der Stadt flüssiger laufen, ohne dass ein Haus, eine Deko oder ein Soldat schlechter aussieht.
**Goal:** Rechenzeit je Bild (`node test/perf.mjs`, 150 Einheiten) messbar unter dem Wert vom 16.12. (8,2 / 8,3 / 8,6 ms), Bild unverändert, Tests grün.

## Messwerkzeuge (neu, alle gegen den laufenden Dev-Server)
1. `node test/perf.mjs` — Rechenzeit je Bild, ganzes Feld, Zoom 6, Zoom 10
2. `node test/city-cost.mjs` — Rechenzeit mit je einem Teil abgeschaltet (Schatten, Häuser, große Meshes, Einheiten)
3. `node test/city-cpu.mjs` — CPU-Profil, `CALLERS=<Funktion>` zeigt die Aufrufer
4. `node test/city-profile.mjs overview` — Dreiecke und Zeichenaufrufe nach Mesh-Art
5. `node test/city-mats.mjs` — Materialien, die sich verschiedene Mesh-Arten teilen

## Befunde (16.12.2026, nach dem Merge)
1. Einheiten kosten 5,4 von 9,6 ms; die statische Stadt (Häuser, große Meshes) fast nichts (`city-cost.mjs`: Häuser aus ±0,1 ms).
2. Schatten kosten 1,7 ms (`city-cost.mjs`).
3. 28 % der CPU-Zeit: `getParameters` (three.js wählt das Shader-Programm neu). Ursache: ein Hologramm-Material (`mat('vc')`) hing an 638 von 993 Objekten, an normalen, instanzierten und skinned Meshes zugleich; three.js sortiert nach Material und Tiefe, die Arten mischen sich, bei jedem Wechsel wird das Programm neu bestimmt.

## Maßnahme 1 (erledigt)
`kindMat(m, kind)` in `public/kind-mat.js`: je Mesh-Art eine Kopie des Materials (Uniforms bleiben geteilt, Aussehen gleich). Angewandt in `skinify` (models3d.js), `instanced` (model-parts.js), Trümmer (debris-fx.js).
Ergebnis (`node test/perf.mjs`, Median Rechenzeit): ganzes Feld 8,2 → 7,0 · Zoom 6 8,3 → 7,1 · Zoom 10 8,6 → 7,4 ms. `getProgram` im Hauptdurchgang 21 % → 1,5 %.

## Maßnahme 2 (erledigt): Schatten-Durchgang
Ursache: three.js r170 zeichnet im Schatten-Durchgang alle Objekte mit EINEM Tiefen-Material; jeder Wechsel normal / skinned / instanziert wählte das Programm neu (`node test/city-shadow.mjs`: 814 Objekte, 211 Wechsel je Bild). Lösung: `forKind(mesh, kind)` in `public/kind-mat.js` gibt skinned und instanzierten Meshes ein eigenes `customDepthMaterial`. `getParameters` 28 % → 2,1 % der CPU-Zeit.
Ergebnis (`node test/perf.mjs`, Median Rechenzeit): ganzes Feld 8,2 → 6,0 · Zoom 6 8,3 → 7,0 · Zoom 10 8,6 → 6,2 ms (Läufe streuen um etwa 0,5 ms, weil andere Sitzungen mitrechnen). Schatten der Soldaten im Modell-Viewer unverändert.

## Offen
1. (erledigt, siehe Maßnahme 2) Schatten-Durchgang: noch 10,7 % der CPU-Zeit in `getProgram`. Vermutung: Reihenfolge der Meshes je Einheit (skinned Körper, starre Waffe) wechselt die Tiefen-Variante. Prüfen: Kinder nach Art ordnen oder Waffe ins Skelett.
2. Schatten für kleine Teile (Waffen, Besatzung) abschalten würde 1,7 ms sparen, kostet aber Detail — nur mit Bens Entscheidung.

## Maßnahme 3 (erledigt): Auswertungsscreen ruckelte beim Aufdecken
Befund (`node test/tally-lag.mjs`, 150 Einheiten): beim Start des Aufdeckens (`R.sim`, `sim-view.js`) fror das Bild 1.520 ms ein, danach 6,7 ms je Bild (vorher 3,9). Ursache 1: Kantenlinien (`EdgesGeometry`) für alle 764 Geometrien in einem Bild, 1,7 s Rechenzeit, davon 0,5 s für nicht sichtbare Meshes und 0,45 s für fünf Bewuchs-Streifen mit je rund 50.000 Dreiecken (70 bis 120 ms je Stück). Ursache 2: erstes Kompilieren der Shader der Modell-Ansicht (127 ms).
Maßnahme: Kanten nur für sichtbare Meshes im Bild, höchstens 5 ms Rechenzeit je Bild (der Rest kommt in den nächsten Bildern), keine Kanten für Meshes über 20.000 Dreiecke (Bewuchs; dort wären die Linien nur Rauschen); Shader werden einmal 1,5 s nach Matchbeginn hinter einem Scissor der Breite 0 vorgewärmt (`simWait` in `render3d.js`).
Ergebnis (fünf Läufe): schlimmster Ruckler 1.520 ms → 32 bis 48 ms, laufend 7,6 ms je Bild.
Sichtbare Änderung: Bewuchs-Streifen mit über 20.000 Dreiecken haben in der Modell-Ansicht keine Kantenlinien mehr.
