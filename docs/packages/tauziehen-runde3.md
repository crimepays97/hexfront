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
- **Regeln und Bedienung (dieses Paket):** `public/tug*.js` außer `tug-scene.js` und `tug-look*.js`, `public/tug.css`, `test/tug*`, `tools/tug-measure.mjs`, dieses Paket, `docs/features/tauziehen.md`.
- **Aussehen (eigener Zweig):** `public/tug-scene.js`, `public/tug-look*.js`, `public/render3d.js`.
- `sim.js` und `rt.js` bleiben unverändert (Zünden geht als Log-Eintrag an `tugApply`), damit Classic und Endless gleich rechnen.

## Schnittstelle zum Feld-Element (für das Zeichnen)
**Brandgraben:** je Seite ein Tank mit einem Graben quer über die Bahn, in der eigenen Hälfte. Die Seite zündet ihn (Knopf über dem Tank, Taste G). Er brennt 4 s und trifft nur gegnerische Bodeneinheiten im Streifen. Ab dem Zünden lädt er 75 s, das erste Mal ist er ab 1:00 bereit.

- Lage: `TUG.trench.x[team]` (Mitte des Streifens, Seite 0 links, Seite 1 gespiegelt), Streifenbreite `±TUG.trench.half` in x, Graben von `y = TUG.trench.y0` bis `TUG.trench.y1`, Tank bei `y = TUG.trench.tankY` (hinten, von der Kamera abgewandt, hinter der Bahn).
- Zustand: `b.tug.trench[team] = { ready, until }` in Ticks (60 je Sekunde). Es brennt, solange `b.tick < until`; geladen, sobald `b.tick >= ready`.
- Ereignis beim Zünden: `{ k: 'ignite', team }`.
- Übergabe an die Szene: `stage.frame(now, dt, fallen, b)` (vierter Parameter neu, in `tug-view.js` schon übergeben).
- Die Beschriftung und der Knopf über dem Tank kommen aus der Bedienung (`tug-view.js`); die Szene zeichnet Tank, Graben und Flammen.
- **Neue Feldlänge:** `TUG.w = 4000` (vorher 2700), `TUG.ch = 1400` unverändert. `BACKDROP` in `tug-scene.js` endet bei etwa x = 3000 und muss bis 4000 reichen.

## Vorläufige Entscheidungen
- **Feld-Element:** Brandgraben, je Seite einer in der eigenen Hälfte. Herleitung aus den Vorbildern: aus dem Straßenkampf-Vorbild die Fässer, Wracks und die Tankstelle mitten auf der Bahn, die hochgehen, aus dem Epochen-Vorbild die Sonderaktion mit Ladezeit. Ein Punkt zum Erobern wurde verworfen, weil er dem Führenden noch mehr gibt; der Graben hilft dem, der zurückgedrängt wird.
- Werte: Bahn 4000; Preise 24/80/220/700; Freischalten 120/350/900; Arbeiter-Level 70/180/420; Start 72; Verlängerung ab 12:00; Graben 45 Schaden je halbe Sekunde, 4 s, Ladezeit 75 s, erstmals 1:00.
- Computerstärke über das Einkommen (70 % / 100 % / 130 %); „leicht“ zündet nicht.
- Farbring unter den Einheiten nicht gebaut: die Teamfarben reichen zusammen mit „Du“/„Computer“ und dem Tauzieh-Balken.

## Messung (`node tools/tug-measure.mjs <n> 1 [rush]`)
Computer gegen Computer, vorher 80 Spiele, nachher 24:

| | vorher | nachher |
|---|---|---|
| Dauer Median | 7:58 | 12:38 |
| Führungswechsel je Spiel | 3,0 | 5,5 |
| Spiele ohne Wechsel | 11 % | 0 % |
| Wer zuerst führt, gewinnt | 59 % | 58 % |
| Verlängerung | 91 % | 79 % |
| Einheiten gleichzeitig, Spitze (Median) | 177 | 129 |

Strategie „6 Arbeiter, dann Masse Stufe 1/2“ gegen den Computer, vorher 80 Spiele, nachher 40:

| | vorher | nachher |
|---|---|---|
| Siegquote | 83 % | 65 % |
| Dauer Median | 7:15 | 8:52 |

Zwischenstände: nur Preise und Feld, ohne Graben-Wirkung und ohne neue Regel des Computers, gewann die Strategie 95 bis 96 %; der Computer sparte auf teure Stufen und wurde überrannt.

**Offene Lücken:** Ziel „doppelt so lang“ nur teilweise (1,6-fach im Computerduell, 1,2-fach gegen die Arbeiter-Strategie); die Strategie bleibt mit 65 % die stärkere; die meisten Partien enden weiter in der Verlängerung. Computerstärken leicht/schwer nicht gemessen. Keine Messung mit Menschen. Gegen die Computerstärke mittel gewinnt man weiterhin mit nur einer Karte (RPG, Narco-Pickup, Flammenwerfer, Guerillero; kleine Stichproben, schon vor Runde 3 so); gegen schwer höchstens etwa die Hälfte (RPG). Nächster Schritt: nach dem Spielen entscheiden, ob Werte oder Computer nachgezogen werden.

## Stand
- [x] Feld länger · [x] Werte · [x] Brandgraben (Regeln, Knopf; das Bild des Grabens entsteht im Aussehen-Zweig) · [x] Bedienung 3, 6, 7, 8 · [x] Test · [x] Vollsuite (vor dem Zusammenführen: 1517 von 1517)
- Laufzeit: gegen 1,5 Stunden, der größte Teil davon Messläufe.

## Definition of Done
Messung vorher/nachher hier eingetragen, Vollsuite grün, Bilder bei 1600×900 und 1280×720 angesehen.

## Zusammenführen mit V754 (Tutorial)
Konflikte in `tug-view.js` und `tug.css`, beide Seiten behalten. Danach Vollsuite 232 Dateien, 1527 Tests grün; das Tutorial einmal im Browser (1280×720) durchgeklickt, alle zehn Schritte, ohne Fehler. Die Zahlen der Tutorialtexte kommen aus den Konstanten und stimmen mit den neuen Werten. Es fehlt darin: Brandgraben (Knopf, Taste G), Tauzieh-Balken, „?“, Computerstärke. Der Tutorialkasten oben links verdeckt bei 1280×720 das „Du“ am eigenen Haus.

## Nachrunde: eine Karte genügt nicht mehr (30.12.2026)

Messung `ONLY=mit node tools/tug-measure.mjs 4 51 one hard`: 6 Arbeiter, dann nur eine Karte, gegen den Computer „schwer“.

- Vor der Änderung (2 Spiele je Fall): Grenadier, RPG und Narco-Pickup 2/2, Guerilla 1/2; ohne Arbeiter keine Karte ein Sieg.
- Geändert nur in `tug-stats.js`: Grenadier Nachladen 5 s, Schaden 38, Radius 100 · RPG 8 s, 160, Leben 90 · Narco-Pickup Leben 280, Fahrerwaffe 2,5 · Guerilla Schaden 15 · Flammenwerfer Schaden 4, Leben 160.
- Durchlauf über alle 40 Karten: nur Flammenwerfer und Guerilla über der Hälfte (3/4); nachgezogen, danach 0/8 und 2/8. Grenadier 0/8, Narco 1/8 (später 0/4), RPG 3/6 und 2/4 (Grenze, nicht darüber).
- Grenzen: kleine Stichproben; die letzte Änderung (Guerilla, Flammenwerfer) wurde nicht noch einmal über alle Karten gemessen; „ohne Arbeiter“ und „mittel“ nach der Änderung nicht gemessen.
- Computerduell danach (18 Spiele): Median 12:39, Führungswechsel 6,1, wer zuerst führt gewinnt 50 %, Sitz 8:10, Verlängerung 94 %.
- Banner lässt Klicks durch und steht tiefer, Kartennamen brechen um, 75 s zählen laut Text ab dem Zünden.
