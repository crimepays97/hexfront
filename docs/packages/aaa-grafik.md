# AAA-Grafik für den High-Quality-Modus

**Problem:** Der High-Quality-Modus hat Schatten, Bloom, Tilt-Shift, Wind, Nebelschichten und HQ-Texturen, wirkt aber noch nicht wie ein AAA-Spiel: alle Materialien sind einfaches Lambert ohne Glanz oder Spiegelung, es gibt keine Farbkorrektur, keine echten Lichtwirkungen von Explosionen, wenig Atmosphäre in Luft und Rauch, Gebäude und Einheiten wirken statisch.
**Intent:** Ben will optisch richtig AAA-Grafik-Feeling, ohne dass Regeln, Simulation oder der Normal- und Performance-Modus sich ändern.
**Goal (prüfbar):** Alle 19 Punkte sind im HQ-Modus sichtbar umgesetzt (je Punkt Vorher/Nachher-Screenshot), jeder Effekt ist einzeln abschaltbar und hat eine gemessene Bildzeit; ein Benchmark im Menü empfiehlt in höchstens 10 Sekunden Performance, Normal oder HQ; die Grafikwahl oben rechts ist ein Dropdown mit drei Einträgen; alle Tests grün.

Auftrag von Ben, 18.12.2026 (wörtlich in `docs/packages/auftrag-aaa-grafik.md` im Hauptordner, gehört der Hauptsitzung). Zweig `aaa-grafik`, Worktree `keel-harness/.claude/worktrees/hexfront-aaa`. Push nur nach Bens ausdrücklichem Ja, nur auf `staging`.

## 1. Zuordnung der Gruppen (ANNAHME, von der KI gewählt, Ben bestätigt im ersten Fragenblock)

Die Liste im Auftrag ist von 1 bis 19 nummeriert. Die Gruppen A bis F nennen Nummern aus Bens ursprünglicher Liste mit 20 Punkten; dort war 11 „Tageszeit und Wetter“ (entfällt). Befund: Jede Gruppennummer über 11 meint den Listenpunkt mit der um 1 kleineren Nummer; mit dieser Verschiebung passt jeder Inhalt zu seiner Gruppe und kein Punkt fällt heraus (5 + 5 + 3 + 4 + 1 + 1 = 19).

| Nr. (Liste) | Nr. im Gruppen-Satz | Punkt | Gruppe |
|---|---|---|---|
| 1 | 1 | Echte Materialien (PBR) für Fahrzeuge, Metall, Glas, Gummi | B Licht und Material |
| 2 | 2 | Weiche Kontaktschatten, bläuliche Schattenfarbe | B Licht und Material |
| 3 | 3 | Filmische Farbkorrektur, Vignette, Filmkorn | A Nachbearbeitung |
| 4 | 4 | Gegenlicht, Sonnenstrahlen, Streulicht an der Linse | A Nachbearbeitung |
| 5 | 5 | Hitzeflimmern (Verzerrungspass: A) und Staubwolken von Fahrzeugen (D) | A und D |
| 6 | 6 | Dynamisches Licht von Mündungsfeuer und Explosionen | B Licht und Material |
| 7 | 7 | Öl unter Wracks | D Effekte |
| 8 | 8 | Schärfentiefe der Kamera | A Nachbearbeitung |
| 9 | 9 | Volumetrischer Rauch und Feuer | D Effekte |
| 10 | 10 | Kantenglättung und dezente Schärfung | A Nachbearbeitung |
| 11 | 12 | Spiegelung auf Glas | B Licht und Material |
| 12 | 13 | Tiefe auf Fassaden und Dächern | C Welt |
| 13 | 14 | Lebendige Einheiten | E Einheiten |
| 14 | 15 | Sichtbare Schäden an Gebäuden | C Welt |
| 15 | 16 | Lebende Stadt | C Welt |
| 16 | 17 | Bessere Explosionen und Treffereffekte | D Effekte |
| 17 | 18 | Kamera- und Linseneffekte im Gefecht | A Nachbearbeitung |
| 18 | 19 | Eigenes Licht von Lampen und Feuer | B Licht und Material |
| 19 | 20 | Grafik-Benchmark und Grafik-Dropdown | F Menü und Benchmark |

Nicht umgesetzt (Ben hat es nicht gewählt): Tageszeit und Wetter.

## 2. Befund am Bestand (18.12.2026, gelesen und gemessen)

- Basis des Zweigs: `37c5282` (`feature/stadt-und-effekte`), `origin/staging` ist enthalten (`git log HEAD..origin/staging` leer).
- **GTAO und Wolkenschatten sind noch nicht eingecheckt.** Sie liegen als ungesicherte Änderung der Texturen-Sitzung im Hauptordner (`render3d.js` +17 Zeilen, neue Datei `cloud-shade.js`). Der Zweig `aaa-grafik` hat sie deshalb noch nicht; sie kommen per Merge, sobald die Texturen-Sitzung committet. Die Passreihenfolge unten sieht ihren Platz vor.
- Composer-Kette heute (`render3d.js` ab Zeile 1344): `RenderPass` → NaN-Wäsche → `UnrealBloomPass` → Tilt-Shift → `OutputPass`. Halbfloat-Ziel, 2 Samples (HQ 4).
- Licht: `HemisphereLight` + eine Sonne (`DirectionalLight`, PCF-Soft-Schatten, jede zweite Bild neu), 5 Punktlichter `LIGHTS` für `flashLight`.
- Schaltung: `HQ.on`/`PERF.on` in `perf.js`, Optionen `gfxPerf`/`gfxHq` in `tablet-system.js`, Verdrahtung `game.js` Zeile 524 bis 536, `R.setQuality({scale, shadows, hq})`.

### Basis-Bildzeit (vor jeder Änderung)

1600 × 900, 60 Einheiten in der Stadt, Wüste, Bildratengrenze aus. Befehl: `N=60 SECS=6 node test/world-shots.mjs perf` und dasselbe mit `HQ=1` (Server `http://127.0.0.1:8898`, eigener Worktree; Port 8897 gehört am 18.12.2026 dem Dev-Server einer anderen Sitzung im Hauptordner).

| Ansicht | Normal Median / p95 (ms) | HQ Median / p95 (ms) |
|---|---|---|
| ganzes Feld | 5,8 / 6,8 | 4,3 / 7,4 |
| Zoom 6 | 4,0 / 6,9 | 4,8 / 7,3 |
| Zoom 10 | 2,9 / 4,8 | 4,5 / 8,6 |

Bis zum Ziel p95 ≤ 22 ms (Annahme) sind im HQ-Modus rund 14 ms frei. Grenze der Messung: Vorführ-Szene ohne Gefecht (kein Rauch, keine Explosionen); die Gefechts-Messung folgt mit dem Messskript des Gerüsts.

Basis-Bilder (HQ, Wüste): `docs/packages/aaa-grafik/basis/` (overview, town-z6, street, market, house-a, base, palms). Befehl: `HQ=1 node test/world-shots.mjs shots <ordner> <ansichten>`.

## 3. Plan

1. **Welle 0 (Hauptsitzung):** dieses Paket, Basis-Messung, Gerüst `public/hq-fx/index.js` (Registratur `register(name, { init, update, dispose, cost })`, Lichtbudget, Kostenmesser, HQ-Schaltung), Einhängepunkte in `render3d.js` als Einzeiler.
2. **Welle 1 (parallel, ein Eigentümer je Datei, jeder Agent im eigenen Worktree):** Gruppen A bis F nach der Tabelle oben. F (Dropdown, Benchmark) startet sofort.
3. **Unabhängige Prüfung je Effekt** (anderer Agent, nur Code und Bilder): AAA-Wirkung, Artefakte, Normal/Performance unverändert.
4. **Welle Z (Hauptsitzung):** alles zusammen im echten Spiel (`node test/hq-game.mjs`), Gesamtbildzeit gegen das Budget, Galerie mit mindestens 8 Szenen.

### Geplante Passreihenfolge (ein Besitzer: `public/hq-fx/post.js`)

`RenderPass` → NaN-Wäsche → [GTAO der Texturen-Sitzung] → Hitzeflimmern (5) → Sonnenstrahlen (4) → Schärfentiefe (8) → Bloom → Tilt-Shift → Linse/Randunschärfe (17) → Farbkorrektur, Vignette, Korn (3) → Kantenglättung und Schärfung (10) → `OutputPass`.

### Dateien und Eigentümer

| Gruppe | Dateien (neu, unter `public/hq-fx/`) |
|---|---|
| Gerüst | `index.js`, `budget.js` |
| A | `post.js`, `grade.js`, `sunrays.js`, `dof.js`, `aa.js`, `lens.js`, `heat.js` |
| B | `sky-env.js`, `pbr.js`, `contact.js`, `glass.js`, `dyn-light.js`, `lamps.js` |
| C | `facade-depth.js`, `house-damage.js`, `town-life-*.js` |
| D | `dust.js`, `oil.js`, `smoke.js`, `blast.js` |
| E | `unit-life.js` |
| F | `gfx-menu.js`, `benchmark.js` (unter `public/`, laufen in allen Modi) |

## 4. Stand je Punkt

Ein Punkt gilt erst als fertig mit gemessener Bildzeit und Vorher/Nachher-Bild.

| Nr. | Punkt | Stand | Kosten (ms) | Bild |
|---|---|---|---|---|
| 0 | Gerüst (`public/hq-fx/index.js`, `budget.js`, `all.js`, 20 Platzhalter-Module, vier Einzeiler in `render3d.js`) | gebaut, Selbsttest 7 von 7 (`node test/hq-fx.mjs`), `node test/hq-switch.mjs` in Ordnung | 0 (keine Pässe, 8 Lichter mit Stärke 0) | – |
| 1 bis 19 | siehe Tabelle 1 | offen | – | – |

### Gerüst: so hängt ein Effekt sich ein

- Datei `public/hq-fx/<name>.js` (Platzhalter liegt schon da, steht schon in `all.js`): `import { register } from './index.js'` und `register(name, { init(ctx), update(state, frame), dispose(state, ctx), cost, skins })`.
- Nachbearbeitung: `ctx.post.add(slot, pass)` mit einem Platz aus `ORDER` (`ao, heat, rays, dof, bloom, tilt, lens, grade, aa`), `ctx.post.remove(pass)` beim Freigeben.
- Licht: `ctx.lights.claim(key, weltPosition, farbe, stärke, reichweite, vorrang)` je Bild; die 8 stärksten bekommen ein Licht (`MAX` in `budget.js`, von der KI gewählt).
- Ein Effekt einzeln an und aus: `window.__hqfx.enable(name, false)`; Kosten: `node test/hq-fx.mjs cost` (Bildzeit mit allen Effekten, dann je Effekt ohne ihn).
- Die Module werden erst beim ersten Einschalten des HQ-Modus geladen (`import('./all.js')`).

## 5. Annahmen (von der KI gewählt, bis Ben sie bestätigt)

- Zuordnung der Gruppen nach Inhalt (Tabelle 1).
- Bildzeit-Ziel: HQ p95 ≤ 22 ms bei 1600 × 900 und rund 60 Einheiten im Gefecht; Benchmark-Schwellen HQ ≤ 22 ms, Normal ≤ 22 ms, sonst Performance.
- Keine Downloads geplant: Farbtabelle, Linsenschmutz, Rauch- und Schadensbilder werden im Code erzeugt. Wird doch ein Download nötig, erst Frage mit gemessener Größe.

## 6. Abnahme (DoD)

- Je Punkt: Modul, an/aus zur Laufzeit, Kosten gemessen, Vorher/Nachher bei 1600 × 900 in Wüste und Hologramm, unabhängige Prüfung.
- `npx vitest run` grün, `node test/hq-geo.mjs`, `node test/hq-switch.mjs`, `node test/hq-game.mjs <ordner>`.
- Normal- und Performance-Modus unverändert.
- Karte `aaa-grafik` in `public/changes.json`, Changelog je VERSION, VERSION hochgezählt.
