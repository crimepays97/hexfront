# Paket: Tauziehen Runde 3 (Regeln, Werte, Bedienung)

## Problem, Absicht, Ziel
- **Problem:** Das Feld ist kurz, höhere Stufen kommen zu schnell, die Partie kippt nach dem ersten Vorsprung, auf dem Feld gibt es nichts zu tun, Bedienung für Neulinge lückenhaft.
- **Absicht:** Längeres Hin und Her, das man liest und mitsteuert.
- **Ziel (vorläufig):** etwa doppelt so lange Partien; der erste Führende gewinnt nicht mehr fast immer; die Strategie „6 Arbeiter, dann Masse Stufe 1/2“ gewinnt deutlich unter 86 %; ein Feld-Element, spiegelgleich, das der Computer nutzt; Bedienungsbefunde 3, 6, 7, 8 erledigt.

## Plan
1. Dieses Paket.
2. Feld 2700 → 4000 (Kamera `HALF` folgt der Länge).
3. Messen (vorher), Preise/Stufen/Verlängerung abstimmen (höchstens 2 bis 3 Runden), messen (nachher).
4. Feld-Element Brandgraben.
5. Bedienung 3, 6, 7, 8.
6. Test `tug-bot.test.ts` billiger machen, Vollsuite, Bilder.

## Dateien
- **Spiel:** `public/tug*.js` außer `tug-scene.js` und `tug-look*.js`, `public/tug.css`, `test/tug*`, `tools/tug-measure.mjs`, dieses Paket, `docs/features/tauziehen.md`.
- **Grafik:** `public/tug-scene.js`, `public/tug-look*.js`, `public/render3d.js`.
- `sim.js` und `rt.js` bleiben unverändert (Zünden geht als Log-Eintrag an `tugApply`), damit Classic und Endless gleich rechnen.

## Schnittstelle zum Feld-Element (für die Grafik)
**Brandgraben:** je Seite ein Tank mit einem Graben quer über die Bahn, in der eigenen Hälfte. Die Seite zündet ihn (Knopf über dem Tank, Taste G). Er brennt 4 s und trifft nur gegnerische Bodeneinheiten im Streifen. Danach lädt er 75 s nach, das erste Mal ab 1:00.

- Lage: `TUG.trench.x[team]` (Mitte des Streifens, Seite 0 links, Seite 1 gespiegelt), Streifenbreite `±TUG.trench.half` in x, Graben von `y = TUG.trench.y0` bis `TUG.trench.y1`, Tank bei `y = TUG.trench.tankY` (hinten, von der Kamera abgewandt, hinter der Bahn).
- Zustand: `b.tug.trench[team] = { ready, until }` in Ticks (60 je Sekunde). Es brennt, solange `b.tick < until`; geladen, sobald `b.tick >= ready`.
- Ereignis beim Zünden: `{ k: 'ignite', team }`.
- Übergabe an die Szene: `stage.frame(now, dt, fallen, b)` (vierter Parameter neu, in `tug-view.js` schon übergeben).
- Die Beschriftung und der Knopf über dem Tank kommen aus der Bedienung (`tug-view.js`); die Szene zeichnet Tank, Graben und Flammen.
- **Neue Feldlänge:** `TUG.w = 4000` (vorher 2700), `TUG.ch = 1400` unverändert. `BACKDROP` in `tug-scene.js` endet bei etwa x = 3000 und muss bis 4000 reichen.

## Vorläufige Entscheidungen
(werden nachgetragen)

## Stand
- [ ] Feld länger · [ ] Werte · [ ] Brandgraben · [ ] Bedienung · [ ] Test · [ ] Vollsuite und Bilder

## Definition of Done
Messung vorher/nachher hier eingetragen, Vollsuite grün, Bilder bei 1600×900 und 1280×720 angesehen.
