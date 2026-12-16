# Paket: Deko-Kollision und bessere Hausruinen (Ben 17.12.2026)

## PIG

- **Problem:** Deko (Palmen, Bäume, Fässer, Zelte, Laternen ...) hat keine Kollision: Fahrzeuge fahren durch alles, Palmen wie Fässer. Eingestürzte Häuser liegen als grobe Quader-Trümmer da (zu low-poly).
- **Intent:** Die Welt soll auf Fahrzeuge reagieren, ohne dass die Einheiten dadurch hängen bleiben. Infanterie bleibt unberührt.
- **Goal:** (1) Alle Fahrzeuge außer dem Guerilla-Biker fahren Zelte, Fässer, Kisten, Laternen und anderes Kleinzeug platt; es bleibt nur ein flacher, dunkler Rest. (2) Palmen und Bäume (und Haine, Brunnen, Felsen, Panzersperren, Autowracks) bleiben stehen: alle Fahrzeuge, auch der Biker, fahren seitlich vorbei. (3) Infanterie ist unberührt. (4) Zwei Browser rechnen dasselbe (Simulation bleibt deterministisch). (5) Eingestürzte Häuser sehen als Schutthaufen sichtbar feiner aus.

## Annahmen (Ben prüft)

1. Der Biker fährt Kleinzeug **nicht** platt und zerstört nichts; es hindert ihn aber auch nicht (er fährt darüber hinweg). Nur Palmen/Bäume/Felsen sperren ihn wie alle anderen.
2. „Platt“ heißt: Teil schrumpft auf 10 % Höhe und wird dunkler (zerdrückter Rest), kein neues Modell.
3. Infanterie läuft weiter durch alles hindurch (wie bisher).

## Plan

1. `public/deco.js` (rein, ohne three): Arten (`solid`, Radius), Raster, Abfragen.
2. `city3d.js`: `ground()` notiert jede Deko (Art, Ort, Dreiecksbereiche im Streifen-Geometrie); `decoLayout(city)` rechnet dieselbe Reihenfolge mit einem Leer-Kit (unabhängig von `?oldworld`), damit Simulation und Bild dieselbe Nummerierung haben.
3. `sim.js`: Anbieter-Haken `setDecoSource`; `b.dc` (id → Tick) merkt Zerdrücktes; Fahrzeuge weichen Festem aus (`steer`), zerdrücken Weiches (`crushStep`).
4. Darstellung: `cityG.crush(ids)` flacht die Dreiecke ab; Haken in `render3d.js`/`game.js`.
5. Hausruinen (`rubble` in `city3d.js`): mehr, unregelmäßigere Stücke, gezackte Mauerreste, Balken, Ruß.
6. Tests: Determinismus, Zerdrücken (Fahrzeug ja, Biker/Infanterie nein), Ausweichen an Palmen, gleiche Nummerierung Leer-Kit und echtes Kit.

## Stand

- 17.12.2026: gebaut, VERSION 197.
  - `public/deco.js` (Arten, Raster), `decoLayout(city)` in `city3d.js` (Leer-Kit-Durchlauf von `ground()`, 1286 Teile im Testfeld, unabhängig von `?oldworld`), `setDecoSource`/`decoStep`/Ausweichen in `sim.js`, `b.dc` (id -> Tick + 1) in `rt.js`, `cityG.sync(dc)` flacht Dreiecke ab (Höhe 10 %, dunkler, ohne Wind) und stellt sie bei Neuaufbau wieder auf.
  - Fest (alle Fahrzeuge weichen aus, auch der Biker): Palmen, Dattelpalmen, Haine, Hofbäume, Brunnen, Felsen, Autowracks, Panzersperren. Alles andere ist weich.
  - Gemessen im Browser: Technical fuhr von x=1654 bis 7746, 10 Teile platt (Fass, Kisten, Feuerstelle, Mauerstück, Sandsäcke), nächster Abstand zu einem festen Teil 18 (Felsen). Alle weichen Teile per Hand zerdrückt und wieder aufgestellt: Bild ändert sich hin und zurück.
  - Hausruinen neu (`rubble` mit dem Welt-Baukasten): unregelmäßiger Haufen mit Ascherand, 30+ Brocken in drei Größen, 9 gekippte Wandplatten, 11 Balken, 46 Ziegel- und Putzscherben, Mauerreste mit gestuftem Rand. Ansicht: `/world-view.html?fall=1`.
  - Tests: `test/deco.test.ts` (zerdrücken: Kampfpanzer, Technical, Mastodon; Biker und Infanterie nicht; Palmen/Bäume/Haine: alle vier Fahrzeugarten kommen vorbei; ohne Liste nichts anders; Suche im Raster). 342/342 grün.

## DoD

- `npx vitest run` grün, neue Tests für Zerdrücken, Ausweichen, Nummerierung.
- Screenshot: Panzer fährt über Fässer/Zelte (flach), um Palmen; Hausruine.
- VERSION erhöht (Simulation ändert sich), CLAUDE.md ergänzt.
