NACHTLAUF FERTIG 15.12.2026 08:36

# Geschosse, Austrittspunkte, Hof-Leben

Auftrag im Wortlaut: `auftrag-geschosse-hof.md`. Dauerregeln: `auftrag-durcharbeiten.md`, `auftrag-nachtlauf.md`.

## Für Ben am Morgen
1. Schüsse kommen jetzt sichtbar aus der Waffe, mit Mündungsfeuer, Hülsen, Leuchtspur und Einschlag je Zieltyp. Beste Bilder: `docs/packages/img/geschosse-hof/vorher-nachher-a.png` (links alt, rechts neu), `vorher-nachher-b.png`, `anker-alle-waffen.png`.
2. Der Hof arbeitet: 7 Tätigkeiten, 5 Kleidungen, Tankwagen, Stapler, Signalmasten. Bilder: `hof-vorher-arbeiter.png` gegen `hof-nachher-arbeiter.png`, Bewegung in `hof-nah-fels-strip.png`.
3. Messwerte: Zeit je Bild bei 150 feuernden Einheiten neu 14,5 bis 23,5 ms, alt 15,2 bis 24,4 ms, also nicht langsamer. `npx vitest run`: 252 von 252. Keine Änderung an `sim.js`, `rt.js`, `rt-bot.js`, `src/`.
4. Neu zum Ausprobieren: `http://localhost:8801/fx-lab.html?w=kol` (Waffe wählen, Feuer, Zeit bis Stillstand). Alte Fassung zum Vergleich: `/?fxold=1` und `/?old=workers`.
5. Drei Entscheidungen, jede mit Empfehlung, stehen unter „Offene Entscheidungen": weiße Einschlag-Ringe dünner (Benes Effekt), Rucksack-Form der Arbeiter weg, Betrieb an Gebäuden ohne Funktion lassen. Nichts ist gepusht; alles liegt als Commits auf `feature/stadt-und-effekte`.

## Problem
Die Soldaten sind fein ausgearbeitet; Geschosse, Raketen, Granaten und Mündungsfeuer waren Balken, die am Mittelpunkt der Einheit begannen. Der Hof und die Arbeiter bewegten sich nur grob.

## Intent
Jeder Schuss, jede Rakete und jeder Einschlag sieht aus wie das, was er ist, und kommt sichtbar aus der Waffe. Der Hof wirkt wie eine arbeitende Basis.

## Goal (prüfbar)
1. Austrittspunkt-Tabelle und Bilder mit eingefrorenem Schuss je Waffe.
2. Vorher/Nachher-Reihe je Geschossart (Abschuss, Flug, Einschlag) aus dem echten Spiel und aus einer Ansicht.
3. Hof: Vorher/Nachher der Gebäude im Betrieb, Arbeiter mit mindestens sechs Tätigkeiten und vier Varianten.
4. Leistung: höchstens 10 % mehr Zeit je Bild bei 150 feuernden Einheiten.
5. Spiellogik unverändert, `npx vitest run` grün.

## Ziel-Tabelle
| Goal-Punkt | Beleg | erfüllt |
|---|---|---|
| 1 Austrittspunkte: Tabelle und eingefrorener Schuss je Waffe | Tabelle unten („Austrittspunkte"), Bild `img/geschosse-hof/anker-alle-waffen.png` (13 Waffen, Ankermarken an), Artillerie und Scorcher in `img/geschosse-hof/vorher-nachher-b.png` und `-a.png` | ja |
| 2 Vorher/Nachher je Geschossart (Abschuss, Flug, Einschlag), Spiel und Ansicht | `img/geschosse-hof/vorher-nachher-a.png`, `-b.png` (18 Szenen, links alt, rechts neu, echtes Spiel); Ansicht `/fx-lab.html` mit Schießen, Zeitregler, Einfrieren, Waffenwahl | ja |
| 3 Hof: Gebäude im Betrieb, Arbeiter ≥ 6 Tätigkeiten, ≥ 4 Varianten | 7 Tätigkeiten, 5 Kleidungen plus Vorarbeiter (`yard-crew.js`), Tankwagen, Stapler, Laufwege, Signalmasten (`yard-life.js`); Bilder `img/geschosse-hof/hof-*.png`, Bildfolgen `hof-*-strip.png` (12 Bilder über 2 s) | ja |
| 4 Leistung ≤ 10 % mehr bei 150 feuernden Einheiten | Abschnitt „Leistung, Ergebnis" | ja |
| 5 Spiellogik unverändert | `git diff 62d597c~1 --stat -- public/sim.js public/rt.js public/rt-bot.js src/` leer; `npx vitest run` 252 von 252, darin `test/grid.test.ts` | ja |

## Werkzeuge
| Was | Aufruf |
|---|---|
| Bilder jeder Waffe im echten Spiel (Bot-Match, Szene aus einem Schützen und einem Ziel, Uhr eingefroren im Moment von Abschuss, Flug, Einschlag) | `node test/fx-shots.mjs <tag> [ak,kol,...]` |
| Leistung mit 150 feuernden Einheiten | `node test/fx-shots.mjs perf` |
| Alte Darstellung zum Vergleich | `QUERY=fxold=1 node test/fx-shots.mjs ...` oder `/?fxold=1` |
| Anker sichtbar machen | `/?fxmark=1` (magenta = Mündung, türkis = hinteres Rohrende) |
| Schuss-Ansicht (Entwicklung): Waffe und Ziel wählen, Feuer, Zeitregler bis Stillstand, ein Bild weiter | `/fx-lab.html?w=kol` |
| Bilder und Ankertabelle aus der Schuss-Ansicht | `node test/fx-lab-shots.mjs` → `test-results/fx/lab-sheet.png`, `anchors.json` |
| Übersichtsblatt, auch alt neben neu | `node test/fx-sheet.mjs alt,w2 <out.png> [szenen] [bild]` |
| Hof-Bilder und Bildfolgen (12 Bilder über 2 s) | `node test/yard-shots.mjs <tag> crew,rock,bench,lane`; `MAG=3` dreifach vergrößert; `QUERY=old=workers` alte Arbeiter |
| Leistung mit Profil | `CPUPROF=1 ZOOMS=1 node test/fx-shots.mjs perf` |

## Welle 0: Bestand (15.12.2026)
Wo ein Schuss vorher begann (alles aus `sim.js`, Funktion `fire`):

| Waffe | Beginn vorher | Darstellung vorher |
|---|---|---|
| Gewehre, MG, Minigun, Panzer, Mastodon, Technical, Panzerabwehr | Einheiten-Mitte plus 10 bis 70 Feldeinheiten in Schussrichtung, feste Höhe 7 bis 52 | zwei Balken (`glowBeams`, `coreBeams`), Mündungsfeuer ein weicher Punkt |
| Hubschrauber | Mündung der Bugkanone (`aimGun`), schon richtig | vier kurze Balken |
| Artillerie | Formel aus dem alten Blockmodell | Kugel mit Rauchpunkten |
| Granatwerfer, Javelin | Einheiten-Mitte, Höhe 14 | Kugel, Javelin mit Balkenspur |
| Flammenwerfer | Einheiten-Mitte plus 14, Höhe 14 | Feuerwolken (schon gut) |

Zeichenaufwand vorher: 4 Instanz-Meshes zu je 1.500 Balken, 700 einzelne Partikel-Sprites (je ein Zeichenaufruf), bis 1.200 Flammen-Sprites.

### Leistung, Ausgangswert
`SHOT=vorher node test/fx-shots.mjs perf` (echtes Spiel, 150 Einheiten aller Arten, 75 je Seite, alle feuern, niemand stirbt; Edge ohne Bildratengrenze, 1600 × 900, je 8 s). Gemessen am 15.12.2026, während sechs andere Sitzungen denselben Rechner belasten:

| Ansicht | Zeit je Bild, Median | 95 % |
|---|---|---|
| ganzes Feld | 41,6 ms | 51,5 ms |
| Zoom 6 | 49,4 ms | 68,1 ms |
| Zoom 10 | 43,8 ms | 55,4 ms |

Verglichen wird am Ende im selben Lauf hintereinander: neue Darstellung gegen `fxold=1`.

## Bauweise
- `public/shot-fx.js` (neu): Mündungsanker, Mündungsfeuer, Leuchtspuren, Hülsen, Rauch, Einschläge. Zwei Instanz-Meshes (eins addiert Licht, eins deckt), ein Bild-Atlas mit 16 Formen. Grenzen in `FX_LIMITS`.
- Anker: `rig()` sucht das Rohrende aus der Geometrie des Modells selbst (Mitte der vordersten Fläche entlang der Rohrrichtung). Formt eine andere Sitzung ein Rohr um, wandert der Anker mit; an den Modell-Dateien wurde dafür nichts geändert.
- Die Simulation bleibt, wie sie ist. Das Bild eines Geschosses wird vom Anker zum Körper des Ziels geführt: Versatz am Start, der bis zum Ziel auf null schrumpft. Treffer, Zeitpunkt und Schaden kommen weiter allein aus `sim.js`.

## Annahmen (ohne Rückfrage getroffen, änderbar)
1. 15.12.2026: Leuchtspuren bleiben für beide Seiten warm (gelb-orange), nicht in Teamfarbe; so sahen sie vorher aus.
2. 15.12.2026: Die alte Darstellung bleibt im Code und ist mit `?fxold=1` sichtbar; gelöscht wird nichts.
3. 15.12.2026: Die alten Arbeiter (`buildWorker`, `syncWorkers`) bleiben im Code und sind mit `?old=workers` sichtbar.
4. 15.12.2026: Arbeiter sind 72 % so groß wie Soldaten auf dem Feld, weil die Hof-Gebäude kleiner gebaut sind als die Kampffiguren.
5. 15.12.2026: Die Schuss-Ansicht ist eine eigene Seite `fx-lab.html`; der Auftrag nannte `model-view.html`, die aber eine andere Sitzung laufend ändert.
6. 15.12.2026: Hof-Bewegung läuft nach der Spielzeit (`b.tick`), damit beide Browser dasselbe zeigen; in der Pause steht der Hof.

## Austrittspunkte
Gefunden von `rig()` in `shot-fx.js` aus der Geometrie des Modells, ausgelesen mit `node test/fx-lab-shots.mjs` (`test-results/fx/anchors.json`, 15.12.2026). Angaben in Modell-Einheiten im Koordinatensystem des Teils, an dem der Anker hängt (vor, seitlich, hoch); der Anker bewegt sich mit diesem Teil.

| Waffe | Anker hängt an | Mündung | hinteres Rohrende |
|---|---|---|---|
| Sturmsoldat `ak` | Waffe in der Hand | 17,8 / 0 / 1,6 | |
| Hoodlum `uzi` | Waffe in der Hand | 8,3 / 0 / 1,7 | |
| Scharfschütze `snp` | Waffe in der Hand | 25,8 / 0 / 1,9 | |
| Grenadier `gl` | Waffe in der Hand | 13,6 / 0 / 1,8 | |
| Scorcher `flame` | Waffe in der Hand (Düse) | aus der Geometrie, Bild in `vorher-nachher-a.png` | |
| Javelin `jav` | Rohr auf der Schulter | 10,1 / 0 / 3,3 | −7,8 / 0 / 3,3 |
| Kampfpanzer `kol` | Rohrwiege im Turm | 41 / 0 / 12,8 | |
| Mosquito `mini` | Minigun | 15,9 / 0 / 0 | |
| Mastodon `mas` | Rohrwiege in der Kasematte | 52,5 / 0 / 17,2 | |
| Technical `tec` | MG auf der Ladefläche | 13,4 / 0 / 18,7 | |
| Cobra `dro` | Bugkanone | 10 / 0 / 0 | |
| MG-Nest `mg` | MG auf dem Dreibein | 12 / 0 / 8,2 | |
| Befestigtes MG-Nest `mgx` | Nest (dreht sich nie) | 26,4 / 0 / 10,7 (fest eingetragen) | |
| Panzerabwehr `pak` | Doppelrohr | 16,4 / ±2,5 / 9,6 (abwechselnd) | −5,3 / ±2,2 / 10 |
| Artillerie `mor` | Rohr | 9 / 0 / 39 | |
| Jet im Luftschlag | gehört der Welt-Sitzung (`model-jet.js`), nicht angefasst | | |

Soldaten in der Fernstufe (klein im Bild, ein gebackenes Mesh) haben keinen beweglichen Körper im Bild; für sie wird die Mündung aus Standort und Blickrichtung genommen (`farAt`).

## Was gebaut wurde
| Teil | Datei | Inhalt |
|---|---|---|
| Mündungsfeuer | `shot-fx.js` | Form je Waffe (Zunge, Stern, Seitenstrahlen der Mündungsbremse, Rauchring der Kanone), Hülsenauswurf, Rauch, Staub unter dem Rohr, Rückstrahl bei Javelin und Panzerabwehr |
| Geschosse | `shot-fx.js` | Leuchtspur mit weißem Kopf, Minigun-Fächer, Panzergranate mit Körper und Glutspur, Granate taumelnd mit Rauchfaden und Schatten, Javelin mit Kalt-Start, Zündung, Flamme, stehender Rauchspur und Sturzflug |
| Einschläge | `shot-fx.js` | je Zieltyp: Soldat (dunkler Nebel, heller Staub), Stellung (Sand, Splitter), Panzerung (Funken, Blitz); Granat-Explosion mit Kern, Splittern, Erde, Rauch, Bodenring |
| Artillerie, Scorcher | `render3d.js` (zwei kleine Stellen) | Geschossbild beginnt an der Mündung (`shellOff`), Flammstrahl an der Düse (`nozzle`) |
| Arbeiter | `yard-crew.js` | Gelenkkörper der Soldaten in Arbeitskleidung, 72 % der Soldatengröße; Hacken am Fels, Schaufeln, Kisten tragen, Schubkarre, Schweißen, Hämmern, Vorarbeiter; kurze Pausen; Hacken-Geräusch `pick` bleibt |
| Hof-Verkehr | `yard-life.js` | Tankwagen (ab Stufe 4 zwei, stehen ohne Öl), Stapler an der Chipfabrik, Laufwege am Forschungszentrum, Techniker an der Schüssel bei laufender Lizenz, Signalmast je Gebäude (grün läuft, rot blinkend steht, gelb blinkend im Bau) |
| Schuss-Ansicht | `fx-lab.html`, `fx-lab.js` | eigene Entwicklungsseite statt Umbau von `model-view.js` (die gehört der Laufanimations-Sitzung) |

Grenzen (`FX_LIMITS`): höchstens 1.800 leuchtende und 1.400 deckende Quads je Bild, 2.600 lebende Partikel, 96 Blitze, 220 Hülsen. Zwei Zeichenaufrufe für alle Effekte. Arbeiter und Hof-Verkehr werden nicht gestellt, wenn der Hof nicht im Bild ist.

## Leistung, Ergebnis
`node test/fx-shots.mjs perf` neu und `QUERY=fxold=1 node test/fx-shots.mjs perf` alt, im selben Lauf abwechselnd je zweimal (15.12.2026, `test-results/fx/perf-ab2.log`). 150 Einheiten aller Arten, alle feuern, 8 s je Ansicht, Zeit je Bild als Median.

| Ansicht | alt, Lauf 1 / 2 | neu, Lauf 1 / 2 | Unterschied der Mittelwerte |
|---|---|---|---|
| ganzes Feld | 16,6 / 15,2 ms | 14,9 / 14,5 ms | −8 % |
| Zoom 6 | 20,4 / 21,1 ms | 19,8 / 19,4 ms | −6 % |
| Zoom 10 | 24,4 / 24,1 ms | 23,1 / 23,5 ms | −4 % |

Die neue Darstellung ist in keiner Ansicht langsamer. Die Streuung zwischen zwei gleichen Läufen liegt bei etwa 1 ms; „nicht langsamer" ist belegt, „schneller" nicht. Die Funktionen von `shot-fx.js` selbst brauchen 0,4 ms je Bild (`fxMsPerFrame` im selben Lauf). Die Ausgangswerte von Welle 0 (41 bis 49 ms) sind nicht vergleichbar, damals liefen sechs andere Sitzungen.

Hof: 50 Arbeiter je Seite und alle Gebäude, ganzes Feld im Bild, 4 s, je zweimal: neu 16,4 / 15,5 ms, alte Arbeiter (`old=workers`) 17,1 / 16,9 ms. Vor der Fernstufe der Arbeiter waren es 19,1 / 20,0 ms gegen 16,3 / 16,6 ms; darum zeichnet `yard-crew.js` einen Arbeiter, der kleiner als 17 Pixel ist, als ein gebackenes Mesh wie die Soldaten in der Ferne. Nicht gemessen: Hof in Nahansicht (dort sind höchstens 50 Gelenkfiguren im Bild).

## Kritische Runden
**Runde 1** (Blätter `sheet-w1.png`, `sheet-w2-a.png`, `sheet-w2-b.png`), die drei schwächsten Stellen:
1. Mündungsfeuer, Funken und Staub waren auf dem hellen Sand nicht zu sehen. Nachgebessert: Feuer zusätzlich deckend, Staub hell mit dunklen Brocken.
2. Javelin und Granate waren im Flug ein Punkt, die Cobra hatte kein Mündungsfeuer. Nachgebessert: Körper und Flamme größer, Rauchfaden dichter, Sonderfall der Cobra entfernt.
3. Der Minigun-Fächer war schwächer als die alte Darstellung. Nachgebessert: Leuchtspuren breiter, Fächer zusätzlich deckend.

**Runde 2** (Leistungsmessung und Hof-Bilder), die drei schwächsten Stellen:
1. In der Feldansicht kostete die neue Darstellung etwa 3 ms je Bild mehr. Ursache per Ausschlussmessung gefunden: Bei Soldaten in der Fernstufe hing der Anker an einem Körper, der nicht im Bild ist; Blitze und Flammstrahlen begannen an falscher Stelle und zogen riesige Flächen über das Feld. Nachgebessert (`farAt`), das war zugleich ein Bildfehler.
2. Die Arbeiter standen in Soldatengröße zu dicht und trugen Tarnausrüstung. Nachgebessert: 72 % Größe, Arbeitsplatz in Bändern verteilt, Ausrüstung umgefärbt. Die Form des Rucksacks bleibt (Fund F11).
3. Der Signalmast hätte den Bauzustand des Gegners durch den Nebel gezeigt. Nachgebessert in `game.js`.

Geblieben nach beiden Runden: Das Mündungsfeuer des Mosquito ist kleiner als der alte orange Balken (Zeile `mini` in `vorher-nachher-a.png`); die Artilleriegranate ist im Flugbild beider Fassungen nicht zu erkennen, weil die Kamera des Aufnahme-Skripts dem hohen Bogen nicht folgt.

## Offene Entscheidungen
1. Weiße flache Ringe bei Einschlägen (Benes Effekt in `game.js`): dünner und kürzer oder lassen. Empfehlung: dünner und halb so lang.
2. Rucksack-Form der Arbeiter: Schalter „ohne Ausrüstung" in `buildSoldier` (`model-soldier.js`, Laufanimations-Sitzung). Empfehlung: einbauen lassen.
3. Stapler und Laufwege an Gebäuden ohne Funktion in den Regeln: lassen oder erst mit Funktion zeigen. Empfehlung: lassen.

## Wellen und Stand
| Welle | Inhalt | Stand |
|---|---|---|
| 0 | Bestand, Messung, Werkzeuge, Plan | erledigt |
| 1 | Anker und Mündungsfeuer | erledigt |
| 2 | Geschosse und Einschläge | erledigt |
| 3 | Javelin, Granaten, Artillerie, Hubschrauber, Schuss-Ansicht | erledigt; Luftschlag und EMP gehören der Welt-Sitzung |
| 4 | Hof-Verkehr und Signalmasten | erledigt; die Gebäude selbst hat die Welt-Sitzung belebt |
| 5 | Arbeiter | erledigt |
| 6 | Fundliste `fundliste-detail.md` | erledigt, F1 bis F10 umgesetzt |
| 7 | Gesamtprüfung | erledigt |
