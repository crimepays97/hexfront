# AAA-Grafik für den High-Quality-Modus

> **Stand 20.12.2026 (gegen `origin/staging` d7a8010 geprüft):** Die Tabelle in Abschnitt 4 ("1 bis 19: offen") ist veraltet.
> Die HQ-Effekte stehen als 23 Dateien unter `public/hq-fx/` auf `staging` (Gerüst, Lampen, Linse, Schärfentiefe, Glas, Öl, Staub, Explosion, Fassadentiefe, Hausschäden …); Nacharbeit V441 (Commit 9437c94 "Feuer neu, HQ-Effekte nachgebessert") ebenfalls. Maßgeblich ist der Abschnitt "Nacharbeit ab 19.12.2026" unten.
> Noch nicht auf `staging`: Nacharbeit V517/V518 (HQ-Explosion, Feuer, Staub) auf `orch/aaa-grafik` 206d2df. Offen bleiben die Punkte unter "Offen:" im Abschnitt "Stand 19.12.2026 nach der Nacharbeit".

**Problem:** Der High-Quality-Modus hat Schatten, Bloom, Tilt-Shift, Wind, Nebelschichten und HQ-Texturen, wirkt aber noch nicht wie ein AAA-Spiel: alle Materialien sind einfaches Lambert ohne Glanz oder Spiegelung, es gibt keine Farbkorrektur, keine echten Lichtwirkungen von Explosionen, wenig Atmosphäre in Luft und Rauch, Gebäude und Einheiten wirken statisch.
**Intent:** Ben will optisch richtig AAA-Grafik-Feeling, ohne dass Regeln, Simulation oder der Normal- und Performance-Modus sich ändern.
**Goal (prüfbar):** Alle 19 Punkte sind im HQ-Modus sichtbar umgesetzt (je Punkt Vorher/Nachher-Screenshot), jeder Effekt ist einzeln abschaltbar und hat eine gemessene Bildzeit; ein Benchmark im Menü empfiehlt in höchstens 10 Sekunden Performance, Normal oder HQ; die Grafikwahl oben rechts ist ein Dropdown mit drei Einträgen; alle Tests grün.

Auftrag von Ben, 18.12.2026 (wörtlich in `docs/packages/auftrag-aaa-grafik.md` im Hauptordner, gehört der Hauptsitzung). Zweig `aaa-grafik`, Worktree `keel-harness/.claude/worktrees/hexfront-aaa`. Push nur nach Bens ausdrücklichem Ja, nur auf `staging`.

## 1. Zuordnung der Gruppen (nach Inhalt; Ben 18.12.2026 im ersten Fragenblock)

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

**Bens Antwort (18.12.2026, wörtlich):** „nein ich meine schon die ursprüngliche liste, punkt 11 habe ich mit absicht weggelassen aber das mit dem Benchmark habe ich selbst hinzugefügt, das wird quasi 21 zu umsetzung“. Gelesen: Die Gruppennummern sind die der ursprünglichen Liste (Spalte 2), Punkt 11 fehlt mit Absicht, der Benchmark ist Bens eigener Zusatz und steht an der Stelle der alten Nummer 20 („Bildqualität nach Gerät“, im Auftrag als ersetzt genannt). Die Zuordnung nach Inhalt in der Tabelle bleibt damit unverändert; **von der KI gelesen, nicht von Ben Zeile für Zeile bestätigt.**

## 1a. Entscheidungen von Ben (18.12.2026, erster Fragenblock)

| Frage | Antwort von Ben | Folge |
|---|---|---|
| Bildzeit-Ziel für HQ | „Kein Ziel erstmal, es geht um die beste AAA Grafik“ | Effekte werden in voller Qualität gebaut. Kosten werden weiter je Effekt gemessen und im Paket geführt; die 22 ms sind kein Abbruchgrund mehr. Die Benchmark-Schwellen (Punkt 19) bleiben eine Annahme der KI. |
| Lampen- und Fensterlicht | „Löse Holo design überreste komplett, es gibt nurnoch die wüste. Holo gibts nicht mehr. Lösche nichts was gerade verwendet wird, aber alles was unverwendet rumliegt und nichtmehr angeschlossen ist oder so. aber generell alles nur auf Wüste anwenden“ | Alle Effekte nur für die Wüste; keine Hologramm-Bilder in der Abnahme. Eigener Arbeitsschritt „Hologramm-Reste entfernen“ (erst Bestandsliste, dann löschen, nur nachweislich Unbenutztes). Zum Lampenlicht selbst gibt es keine Antwort: **Annahme der KI:** Laternen und Fenster bekommen am Tag ein schwaches warmes Licht mit niedrigem Vorrang im Lichtbudget, Feuer und brennende Wracks ein starkes. |
| Wüsten-Effekte auch im Hologramm | „Nur Wüste“ | wie oben. |

Befund dazu: `public/skin.js` kennt seit 14.12.2026 nur noch `desert`; `skin()` liefert immer `'desert'`. Hologramm-Zweige in `render3d.js` (`holoFog`, `applySkin`), CSS und anderen Dateien sind tote Reste.

## 1b. Nachtrag der Hauptsitzung (18.12.2026, aus `auftrag-aaa-grafik.md`)

- **Punkt 12 Fassadentiefe:** Die Texturen-Sitzung hat je Bild eine Unebenheits-Karte (512 × 512, Stapel `tHqN` in `hq-tex.js`), die das Licht kippt. Nicht gebaut: Parallax, Höhenkarten, Selbstverschattung der Fugen. Die Stapel enthalten keine Höhe; echte Höhenbilder wären ein neuer Download (braucht Bens Ja). Parallax in `COLOR_F`/`NORMAL_F` ergänzen, nicht ersetzen; Versatz je Achse rechnen; danach `hq-switch` und `hq-game`.
- **Punkt 13 Lebendige Einheiten:** frei. Die Modell-Sitzung fasst `poseUnit`/`poseSoldier` nicht an und hat keine Bewegung an Einheiten gebaut.
- **Gehört der Modell-Sitzung (nicht ändern):** Wind in `public/world-plants.js`, Haus-Fahnen in `public/city3d.js`, Rauchdrift in `public/world-fx.js`, Basis-Fahnen in `public/base-anim.js`, Einsturz in `public/house-fall.js`. Stoffe an Einheiten lesen denselben Wind (`WIND` in `public/world-plants.js`), damit alles in eine Richtung weht.

## 1c. Stand nach dem Limit-Abbruch (18.12.2026 abends)

- **`origin/staging` ist 191 Commits weiter** (Spitze `76c6295`, VERSION 408; Befehl: `git log --oneline HEAD..origin/staging | wc -l`). Ein Probe-Merge in `aaa-grafik` gab sechs Konflikte: `public/changes.json`, `public/city3d.js`, `public/start.css`, `public/start.js`, `public/world-props.js`, `src/game-room.ts`. Keiner liegt in den Dateien dieses Pakets; sie entstehen zwischen `feature/stadt-und-effekte` und `staging`. In `world-props.js` stehen zwei verschiedene Sandsack-Modelle gegeneinander (`bag` gegen `sack`): das entscheidet die Modell-Sitzung. Der Merge ist abgebrochen (`git merge --abort`), `aaa-grafik` steht unverändert auf `7b123a3`. Offen: `staging` mergen, sobald `feature/stadt-und-effekte` es aufgenommen hat, spätestens vor Welle Z.
- **Alle Agenten-Worktrees liegen jetzt im Scratchpad** (`wt/menu`, `wt/post2`, `wt/light`, `wt/ground`, `wt/units`, `post1/wt`, `mat/wt`); alle sieben Agenten sind nach dem Limit fortgesetzt.

## 2. Befund am Bestand (18.12.2026, gelesen und gemessen)

- Basis des Zweigs: `37c5282` (`feature/stadt-und-effekte`), `origin/staging` ist enthalten (`git log HEAD..origin/staging` leer).
- **GTAO und Wolkenschatten** waren am Anfang nur ungesichert im Hauptordner. Seit Commit `b81b371` der Texturen-Sitzung sind sie gesichert und seit dem lokalen Merge `6cd9634` (18.12.2026, zusammen mit Boden `5fe93b2`, Kaserne `36af71a`, `c55de55`) im Zweig `aaa-grafik`; der GTAO-Pass sitzt am Platz `ao`. Ein Konflikt in `render3d.js` (eine Zeile in `setQuality`), beide Seiten behalten. Diese Commits sind nicht auf `origin/staging`: ein Push von `aaa-grafik` nimmt sie mit, das klärt Ben beim Push.
- Composer-Kette heute (`render3d.js` ab Zeile 1344): `RenderPass` → NaN-Wäsche → `UnrealBloomPass` → Tilt-Shift → `OutputPass`. Halbfloat-Ziel, 2 Samples (HQ 4).
- Licht: `HemisphereLight` + eine Sonne (`DirectionalLight`, PCF-Soft-Schatten, jede zweite Bild neu), 5 Punktlichter `LIGHTS` für `flashLight`.
- Schaltung: `HQ.on`/`PERF.on` in `perf.js`, Optionen `gfxPerf`/`gfxHq` in `tablet-system.js`, Verdrahtung `game.js` Zeile 524 bis 536, `R.setQuality({scale, shadows, hq})`.

### Basis-Bildzeit (vor jeder Änderung)

Hinweis: GTAO und Wolkenschatten sind in dieser Messung nicht enthalten (noch nicht eingecheckt, siehe oben).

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
- Tiefe der Szene für Pässe: `const d = ctx.depth.acquire()` in `init`, `d.release()` in `dispose`; `d.texture` enthält je Pixel den Abstand zur Kamera in Welteinheiten (`.r`), Himmel = `d.far`. Gezählt und geteilt: mehrere Effekte nutzen dieselbe Textur.

## 4a. Regeln für jeden Effekt-Agenten (verbindlich)

1. Eigener Worktree unter `C:/Users/benkn/AppData/Local/Temp/claude/s/081562686435/scratchpad/wt/<kürzel>` (nicht unter `.claude/worktrees`: dort sperrt ein Wächter Hilfsagenten das Schreiben, gefunden 18.12.2026) und Zweig `aaa/<kürzel>` von `aaa-grafik`; eigener Dev-Server auf dem zugeteilten Port, immer `http://127.0.0.1:<port>`. Port 8897 und der Hauptordner `user-projects/hexfront` gehören anderen Sitzungen: dort nichts ändern, keinen fremden Prozess beenden. Kein Push, kein `git add -A`, kein `git stash`, kein `-a`.
2. Nur die eigenen Dateien schreiben (Tabelle „Dateien und Eigentümer“). Fremde Dateien nur mit Einzeilen-Haken, per Node-Skript mit Einzeilen-Anker (Anker genau einmal vorhanden, Zeilenenden erhalten). Jeden Haken im Bericht nennen. `index.js`, `budget.js`, `all.js` gehören dem Gerüst: Änderungswünsche melden, nicht selbst ändern.
3. Nur Darstellung, nur bei `HQ.on`, nur Wüste. Nichts, was `sim.js`/`rt.js`/Server lesen. Kein `Math.random` für Dinge, die bei beiden Spielern gleich aussehen sollen: Hash aus Einheiten-ID, Haus-ID oder Position. `dispose` gibt alles frei (Pässe, Ziele, Texturen, Geometrie, Materialien, Lichter über das Budget).
4. Normal- und Performance-Modus bleiben unverändert: ohne HQ darf kein Shader, kein Material, kein Objekt anders sein. Prüfen mit `node test/hq-fx.mjs` und `node test/hq-switch.mjs` (beide mit `BASE_URL`).
5. Keine Downloads. Bilder (Rauschen, Linsenschmutz, Farbtabellen) im Code erzeugen. Braucht es doch eine Datei aus dem Netz: nicht laden, im Bericht mit Größe melden.
6. Halbfloat-Puffer: jeder Pass begrenzt sein Ergebnis (kein NaN, kein Unendlich, `max(…, 0.0)` vor `pow`/`sqrt`, keine Division durch 0), sonst macht der Bloom schwarze Quadrate daraus.
7. Abnahme je Effekt: Vorher/Nachher-Bild 1600 × 900 als JPG nach `docs/packages/aaa-grafik/<effekt>/` (derselbe Blick, Effekt per `window.__hqfx.enable` aus und an), Bild selbst ansehen, Kosten mit `node test/hq-fx.mjs cost <name>`, Wert als `cost` im `register`-Aufruf eintragen. Screenshots nur im eigenen Edge headless (playwright-core, wie die vorhandenen Testskripte), nie im Browser-Fenster der App.
8. Lokal committen (`git add <dateien>`, `git commit -m … -m "Co-Authored-By: …"`). Nicht anfassen: `CLAUDE.md`, `public/changes.json`, `public/changelog.json`, `VERSION`, `docs/packages/aaa-grafik.md` (das führt die Hauptsitzung nach dem Bericht nach).
9. Bericht am Ende: Zweig und Commit, Dateien, Haken in fremden Dateien, Kosten in ms mit Befehl, Pfade der Bilder, was nicht geht oder offen ist, getroffene Annahmen.

## 5. Annahmen (von der KI gewählt, bis Ben sie bestätigt)

- Zuordnung der Gruppen nach Inhalt (Tabelle 1).
- Benchmark-Schwellen (Punkt 19): HQ p95 ≤ 22 ms, Normal p95 ≤ 22 ms, sonst Performance. Ein Bildzeit-Ziel für den HQ-Modus selbst gibt es vorerst nicht (Ben 18.12.2026).
- Lichtbudget: 8 geteilte Punktlichter (`MAX` in `budget.js`).
- Lampen- und Fensterlicht am Tag schwach, niedriger Vorrang (siehe 1a).
- Keine Downloads geplant: Farbtabelle, Linsenschmutz, Rauch- und Schadensbilder werden im Code erzeugt. Wird doch ein Download nötig, erst Frage mit gemessener Größe.

## 6. Abnahme (DoD)

- Je Punkt: Modul, an/aus zur Laufzeit, Kosten gemessen, Vorher/Nachher bei 1600 × 900 in der Wüste (Hologramm gibt es nicht mehr, Ben 18.12.2026), unabhängige Prüfung.
- `npx vitest run` grün, `node test/hq-geo.mjs`, `node test/hq-switch.mjs`, `node test/hq-game.mjs <ordner>`.
- Normal- und Performance-Modus unverändert.
- Karte `aaa-grafik` in `public/changes.json`, Changelog je VERSION, VERSION hochgezählt.

## Nacharbeit ab 19.12.2026 (Ben: Fable orchestriert, Sonnet baut)

Stand 19.12.2026: fünf Sonnet-Agenten bessern die Mängel aus `aaa-grafik/bildabnahme-1.md` nach. Im Stamm sind: Fahrzeug-Materialien (wieder an), Glas, Schärfentiefe (wieder an, in der Folgen-Ansicht aus), Linse, Sonnenstrahlen, Explosionen, Wrack-Feuer. Noch in Arbeit: Schusslicht, Öl, Staub, Leistungstest im Grafik-Menü.

### Geplant: Feuer und Flammen überarbeiten (Ben 19.12.2026: „aktuell noch sehr hässlich“)

- **Problem:** Feuer und Flammen sehen in mehreren Szenarien schlecht aus: Wrack-Feuer ist ein weicher Klecks ohne Kontur, Bodenfeuer aus dem älteren Spielcode hat spitze flache Flammen, weitere Stellen sind ungeprüft.
- **Intent:** Feuer soll überall im Spiel glaubwürdig und einheitlich aussehen.
- **Goal:** Eine Sonnet-Sitzung überarbeitet Feuer und Flammen in allen Szenarien und belegt jedes mit Vorher- und Nachher-Bild, nah und in der Normalansicht.
- **Szenarien (Mindestliste, die Sitzung ergänzt, was sie im Code findet):** brennendes Wrack, Fahrzeug unter 20 % Leben (brennt), Molotow-Feuer, Scorcher- und Lobster-Flammenstrahl, Bodenfeuer nach Bombe und Luftschlag, Feuerball der Explosionen, Lagerfeuer am Rebellen-Hauptgebäude, Feuerstellen und Lehmöfen in der Stadt, Verstrahlung/Brand nach der Atombombe.
- **Regeln:** nur Darstellung (nichts in `sim.js`/`rt.js`), Performance-Modus beachten (`PERF.on`: kein Feuer-Effekt), HQ und Normal getrennt prüfen, Kosten je Effekt messen, kein Download ohne Bens Ja.
- **Status:** geplant, startet nach dem Zusammenführen der fünf laufenden Nachbesserungen (die Dateien `smoke.js`, `blast.js`, `dyn-light.js` dürfen nicht doppelt bearbeitet werden).

### Weitere offene Punkte aus der Abnahme vom 19.12.2026

- Harte waagerechte Kante im Bild (über der Linie heller Schleier, darunter nicht), gesehen in `pbr/bsv-near-on.jpg` und `blast/bomb-on-2.jpg`: Ursache unbekannt, per Ausschlussverfahren suchen.
- Weißer flacher Ring bei der Bombe (`bomb-fx.js`) und spitze Bodenflammen (`render3d.js`) stammen aus dem älteren Spielcode: Entscheidung von Ben offen, ob sie im HQ-Modus ausgeblendet werden.
- Nicht gestartet: Kontaktschatten stärker, Nicken der Fahrzeuge beim Bremsen, Brandspuren an Häusern, Beleg für Kantenglättung und Hitzeflimmern.

### Stand 19.12.2026 nach der Nacharbeit (V441, lokal im Zweig `aaa-grafik`)

Zusammengeführt: sieben Sonnet-Zweige (`aaa5/mat`, `post`, `boom`, `menu`, `light`, `fire`, `seam`) und `origin/staging` (V440). Feuer läuft in neun von elf Szenarien über `public/flame-kit.js` (Tabelle: `aaa-grafik/feuer.md`). Die waagerechte Bildkante kam von den Wolkenschatten (`cloud-shade.js`) und ist behoben, Prüfung `test/hq-seam.mjs`.

Geprüft auf dem zusammengeführten Stand: `npx vitest run` 619/619, `hq-fx` ok, `hq-switch` ok, `hq-geo` `c5ccd199`, `hq-leak` Exit 0, `hq-seam` ok.

Offen: Atombombe und HQ-Feuerball nicht auf dem Flammen-Baustein; kastenförmiger Block am Ziel des Flammenstrahls; Staub beim Einschlag als weiche Scheibe; weiße Streifen am Boden im HQ-Modus (Ursache ungeklärt); Rauchsäule über dem Wrack im Schlussbild kaum sichtbar; HQ-Kosten ohne Last nicht nachgemessen (Grafik-Test: HQ Median 29 ms unter Last); `bildabnahme-1.md` nicht neu bewertet; nicht gestartet: Kontaktschatten, Nicken beim Bremsen, Brandspuren, Beleg für Kantenglättung und Hitzeflimmern.

### Stand 19.12.2026 abends, zweite Nacharbeit (weiter V441, lokal)

Vier Sonnet-Läufe, vom Orchestrator im Bild geprüft und zusammengeführt:

1. Kasten am Ziel des Flammenstrahls behoben (Flammen-Teilchen wurden vom Boden hart abgeschnitten; Versatz zur Kamera, weicher Rand).
2. Atombombe (`nuke-fx.js`) und HQ-Feuerball (`hq-fx/blast.js`) nutzen den Flammen-Baustein.
3. Rauchsäule über brennenden Wracks höher und dunkler (`hq-fx/smoke.js`).
4. Weiße Bodenstreifen: Ursache Sandschleier in `hq-fx/town-life.js` (Farbe zu hell), jetzt sandfarben.
5. Einschlag-Staub als mehrere Fahnen aus festem Pool (`hq-fx/dust.js`).
6. Harte Kanten an Explosion und Atombombe und der bildfüllende blaugraue Schleier behoben (`blast.js`, `flame-kit.js`).
7. Kosten je Modul gemessen: `docs/packages/aaa-grafik/kosten-19-12.md` (alle an 9,70 ms; Schärfentiefe 1,10 ms, Rauch 0,50 ms, Kantenglättung 0,40 ms; Szene ohne Explosion und Stadt, Rechner mitbenutzt).

Offen: alter weißer Bomben-Ring im HQ (Entscheidung Ben), Kosten in Szenen mit Explosion und Stadt, `test/camp.test.ts` fällt unter Last gelegentlich mit Zeitüberschreitung aus (einzeln 16 von 16), `hq-game.mjs` auf dem Endstand nicht gelaufen, `bildabnahme-1.md` nicht neu bewertet.
