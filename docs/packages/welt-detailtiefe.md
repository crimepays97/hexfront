NACHTLAUF FERTIG 15.12.2026 06:50

# Welt in der Detailtiefe der Soldaten

## Merge origin/main (15.12.2026)

Benes sechs Commits (9971906 Schlüsselmoment, 4ac01a1 Einsatzpunkte je Tier, fa7a32c Gunship, 0dc1202 Atombombe, 5ddd9d5 Kopfgeld, b84ee02 Lebensbalken) sind in `feature/stadt-und-effekte` eingemischt. Merge-Commit lokal, kein Push. Ohne `-X`, keine Datei pauschal von einer Seite.

**Was kollidierte (5 Stellen in 2 Dateien, alle anderen 22 Dateien ohne Konflikt):**

| Datei | Stelle | Benes Seite | Unsere Seite | Lösung |
|---|---|---|---|---|
| `public/game.js` | `blownCp` / `mkCp` | `wreck` und `blownCp` mit Flug nach der Atombombe (`flung`) | `killerOf` und `by:` im Leichen-Datensatz (Sterbeanimation) | Benes `wreck` und `blownCp`, dazu unser `killerOf` und unser `mkCp` |
| `public/game.js` | Aufruf `R.frame` | `gunView()`, `gunship`, `nukes`, `tick`, `boom`, `bounties(L)` | `emps`, `yard` | Benes Zeile, `emps` und `yard` eingesetzt |
| `public/render3d.js` | Wrack anlegen | `flying`-Liste und Flug der Wracks | `body.userData.fall = w` (Absturz der Cobra) | Benes Block, unsere Markierung in der Zeile ergänzt |
| `public/render3d.js` | Effekte anlegen | `gunshipFx`, `nukeFx`, `boom` | `shot` (Mündungsanker), Hof-Arbeiter, `empFx3` | alle Zeilen beider Seiten |
| `public/render3d.js` | Geschosse zeichnen | `nukeFx(...)`, `gunshipFx(...)` | `shot.bullets(...)` statt der alten Strahlen | Benes zwei Aufrufe, danach unsere Geschoss-Zeile |

**Auf unserer Seite nachgezogen (nur Darstellung):**

- `public/soldier-death.js`: ein von der Atombombe geschleuderter Körper (`c.nuke`) gilt wie der Panzertreffer als geworfen, damit die Sterbepose nicht gegen Benes Flug arbeitet.
- `public/wreck-fall.js`: ein von der Atombombe geschleudertes Wrack (`w.nuke`) behält Benes Flug, der Absturz der Cobra greift dort nicht.
- `sim.js`, `rt.js`, `rt-cards.js`, `src/` sind byte-gleich mit `origin/main` (`git diff --stat origin/main -- public/sim.js public/rt.js public/rt-cards.js src` ist leer).

**Messwerte:**

- `npx vitest run`: 261 von 261 bestanden, 22 Dateien (vorher 252; neu `bounty`, `gunship`, `nuke`).
- `npx tsc --noEmit`: 88 Fehler, alle in `test/`. Vorher 74; die 14 neuen stehen in Benes neuen Testdateien (`bounty` 6, `nuke` 5, `gunship` 3), außerhalb von `test/` keiner.
- Seitenfehler in drei Botspielen (eigener Edge headless, 1600x900): keine.

**Im Bild angesehen (Botspiel, Wüstenhaut):**

- Einsatzpunkte-Zähler „15/30“ und +1/+3/+5 an den Tiers, Taktik-Karten Gunship und Atombombe: `img/welt/merge-01-leisten.png`
- Lebensbalken, schmal und flach: `img/welt/merge-02-balken-nah.png`
- Atombombe, Pilz und Verstrahlung: `img/welt/merge-25-atom-pilz.png`, `img/welt/merge-27-atom-nah-verstrahlt.png`
- Gunship, Sicht des Schützen mit beiden Geschützen: `img/welt/merge-10-gunship-schuss.png`
- Kopfgeld-Zahl „+100“ über dem Schützen: `img/welt/merge-31-kopfgeld-nah.png`
- Mündungsanker und Fernstufe: Leuchtspuren des Gunships laufen über Benes `beam`, die übrigen Geschosse über `shot-fx.js`; im Kampfbild kein Doppelbild, keine Seitenfehler.

**Offen:**

- Gunship aus Sicht des Gegners (Flugzeug und Leuchtspuren über dem Feld) ist nicht im Bild geprüft: der Bot setzt es nicht ein, dafür braucht es zwei Browser.
- Schlüsselmoment nach dem Briefing (`highlight.js`) ist nicht im Bild geprüft: kein Spiel bis zum Ende gespielt.
- Die Gunship-Ansicht des Schützen ist dunkel mit blauen Rahmen, nicht in der Wüstenhaut (siehe Bild). Das ist Benes Entwurf (Modellansicht), hier nichts geändert; Entscheidung bei Ben.
- Bildrate nach dem Merge nicht neu gemessen.
- Push: nur auf Bens Wort.

Auftrag im Wortlaut: `auftrag-welt-detailtiefe.md`. Stilregeln: `welt-stilsprache.md`.

## Problem
Die Soldaten sind facettiert, gegliedert und animiert. Fahrzeuge, Hubschrauber, Befestigungen, Gebäude und Taktikschläge sind gröber, Zerstörung ist einfach gehalten. Die Welt passt stilistisch nicht zusammen.

## Intent
Eine einheitliche, hochwertige Spielwelt aus der Nahansicht (Zoom bis 14) wie aus der Übersicht: gleiche Formensprache, glaubwürdige Mechanik an jedem beweglichen Teil, überzeugende Zerstörung.

## Goal
1. Zu jeder Position ein Vorher/Nachher-Bild aus der Galerie und aus dem Spiel (Zoom 6 bis 10).
2. Eine Gesamtreihe aller Typen nebeneinander in gleicher Stilsprache.
3. Frame-Zeit mit 150 Einheiten nicht merklich schlechter als der Ausgangswert unten.
4. Spiellogik unverändert (`sim.js`, `rt.js` werden nicht angefasst).
5. `npx vitest run` grün, `npx tsc --noEmit` ohne neue Fehler.

## Werkzeuge (Welle 0 und 1, vorhanden)
| Was | Aufruf |
|---|---|
| Galerie (jedes Modell in eigener Zelle, Zustand, Zeitregler, Einfrieren, Winkel) | `/gallery.html`, z. B. `?k=row&cols=7`, `?k=kol&state=fire&t=100`, `?k=art` |
| Aufnahmen | `node test/gallery-shots.mjs <tag> "<name>=<query>"` |
| Leistung (150 Einheiten im echten Renderer) | `node test/perf.mjs` (Seite `/perf-view.html`) |
| Bausteine | `public/model-parts.js` (`parts()`: `bev`, `slab`, `tube`, `disc`, `profile`, `bag`, `crate`, `shell`, `at`) |

## Befund (gemessen 16.12.2026, `STATS=1 node test/gallery-shots.mjs vorher "reihe=k=row&cols=7&t=1500"`)
Maßstab Sturmsoldat: 1.612 Dreiecke, 14 Zeichenaufrufe, 15 bewegliche Teile, facettierte Hüllen, vier Materialien.

| Nr. | Position | Datei (Zeilen) | Dreiecke | Aufrufe | Bewegl. Teile | Was gegenüber den Soldaten fehlt |
|---|---|---|---|---|---|---|
| P1 | Technical `tec` | `model-technical.js` (106) | 3.676 | 20 | 8 | Quader ohne Fasen, kein Fahrer, keine Federung, keine Schadensstufen am Modell |
| P2 | Kampfpanzer `kol` | `model-tank.js` (253, mit Mosquito) | 5.700 | 3 | 2 | Kette und Laufrollen stehen still, keine Federung, Rohr ohne Vorlaufphase, keine Besatzung, glatte Zylinder |
| P3 | Mosquito `mini` | `model-tank.js` | 4.084 | 10 | 10 | Räder drehen, aber keine Federung und Lenkung, Kanten ohne Fasen, keine Besatzung |
| P4 | Mastodon `mas` | `model-mastodon.js` (179) | 21.660 | 3 | 2 | Formreichtum ist da (Benes Entwurf bleibt), aber Kette, Laufrollen und Schwingarme stehen still; höchste Dreieckszahl, also nichts hinzufügen ohne anderswo zu sparen |
| P5 | Cobra `dro` | `model-heli.js` (85) | 948 | 6 | 3 | gröbstes Fahrzeug: Quader-Rumpf, Rotor als zwei Balken, keine Piloten, kein Absturz |
| P6 | Artillerie `mor` | `models3d.js` (16 Zeilen) | 348 | 29 | 2 | einfarbige Klötze ganz in Teamfarbe, Rohr aus 8 Quadern, keine Besatzung, kein Nachladen |
| P7 | Panzerabwehr `pak` | `models3d.js` (5 Zeilen) | 204 | 17 | 0 | einfarbige Klötze, nichts bewegt sich, kein Schwenk, keine Besatzung |
| P8 | MG-Nest `mg` | `models3d.js` (63 Zeilen) | 5.712 | 89 | 3 | Form gut, aber 89 Aufrufe (jeder Sandsack einzeln) und Kugel-Sandsäcke statt Facetten |
| P9 | Befestigtes Nest `mgx` | `model-mgx.js` (144) | 20.258 | 122 | 0 | detailreich, aber nichts bewegt sich (kein Rückstoß, Schützen starr), 122 Aufrufe |
| P10 | Kaserne | `desert-barracks.js` (221) | 40.720 | 120 | 44 | schon reich; nur Abgleich mit der Palette und Betrieb prüfen |
| P11 | Ölturm Stufe 3 | `models3d.js` (`site('oil')`) | 1.204 | 17 | 4 | Quader und glatte Zylinder, Pumpe und Block bewegen sich schon; Stufen 5 und 6 ebenso grob |
| P12 | Chipfabrik | `models3d.js` | 1.212 | 21 | 9 | Quader-Halle, kein Förderband, Dampf als Kugeln |
| P13 | Forschung | `models3d.js` | 920 | 16 | 4 | Quader, Kuppel aus Scheiben |
| P14 | Satellit | `models3d.js` | 3.580 | 41 | 3 | Schüssel gut, Sockel und Hütte Quader |
| P15 | Luftschlag | `strike-fx.js` (93) | nicht gemessen | | | Jet-Modell und Einschläge noch nicht bewertet (Welle 5) |
| P16 | EMP | `game.js` (`empFx`) | nicht gemessen | | | nur Störbild, kein Aufbau am Boden (Welle 5) |
| P17 | Wracks | `buildWreck` in `models3d.js` | wie Modell | | 0 | dasselbe Modell geschwärzt und gestaucht; Turm liegt schief daneben, kein Abflug |
| P18 | Explosion, Brand | `blowUp`, `damaged` in `game.js` | | | | ein einziger Moment (Blitz, Feuerball, Funken, Rauch); keine Verzögerung, keine fliegenden Teile, Hubschrauber ohne Absturz |
| P19 | Hauseinsturz | `city3d.js` (352) | | | | Haus wackelt, sinkt und wird in 1,5 s durch Schutt ersetzt; kein stockwerkweises Brechen |
| P20 | Sterben der Soldaten | `syncCorpses`, `flail` in `render3d.js` | | | | Zusammensacken und Wegschleudern (Panzertreffer) vorhanden; keine Unterschiede nach Trefferart, Waffe fällt nicht |

Bilder Vorher: `img/welt/vorher-reihe.png`, `vorher-fahrzeuge.png`, `vorher-stellungen.png`, `vorher-gebaeude.png`, `vorher-wracks.png`, `vorher-spiel-zoom6.png`, `vorher-spiel-zoom10.png`.

### Leistung, Ausgangswert
`node test/perf.mjs` (150 Einheiten, 20er-Mischung aller Typen, Edge mit abgeschalteter Bildratengrenze, 1600 × 900, je 8 s):

| Ansicht | Zeit je Bild, Median | 95 % |
|---|---|---|
| ganzes Feld | 13,2 ms | 31,2 ms |
| Zoom 6 auf die Mitte | 10,4 ms | 27,0 ms |
| Zoom 10 auf die Mitte | 12,0 ms | 32,5 ms |

Die Messung schwankt zwischen zwei Läufen um etwa 15 % (ganzes Feld 15,3 ms im ersten Lauf). „Merklich schlechter“ heißt darum: mehr als 20 % über dem Ausgangswert in zwei Läufen hintereinander.

## Pilot: Artillerie neu (`public/model-artillery.js`, seit 16.12. im Spiel)
Haubitze auf Drehscheibe mit Spreizlafette, Wiege, Bremse und Vorholer, Verschluss, Mündungsbremse, Sandsackwall aus facettierten Säcken, Granaten, Kisten, Wimpel, zwei Mann Besatzung (Richtschütze am Handrad, Ladeschütze mit der nächsten Granate). 6.324 Dreiecke, 30 Aufrufe (vorher 348 und 29). Bilder: `img/welt/pilot-art.png` (alt gegen neu), `pilot-art-varianten.png` (drei Stilvarianten).

## Zieltabelle (Nachtlauf)
| Goal-Punkt | Beleg (Bild, Messwert, Test) | erfüllt |
|---|---|---|
| 1a. Vorher/Nachher je Teil aus der Galerie | Bilder `img/welt/vorher-*.png` und `nachher-*.png`; alt und neu nebeneinander per `?old=mor,pak,mg,mgx,chip,lab,oil,sat,jet` | ja |
| 1b. Bild aus dem echten Spiel bei Zoom 6 bis 10 | `nachher-spiel-zoom8.png` (Fahrzeuge, Cobra, Stellungen, beide Teamfarben), `pilot-art-spiel-zoom10.png`, `nachher-truemmer-spiel.png`, `nachher-hauseinsturz-streifen.png`, `nachher-luftschlag-spiel.png`, `nachher-emp.png`, `nachher-hubschrauber-absturz.png` | ja |
| 2. Eine Reihe aller Typen nebeneinander | `vorher-reihe.png` und `nachher-reihe.png` (`STATS=1 node test/gallery-shots.mjs nachher "reihe=k=row&cols=7&t=1500"`) | ja |
| 3. Bildzeit mit 150 Einheiten vorher/nachher | `node test/perf.mjs`, Median vorher → nachher, zwei Läufe: Feld 13,2 → 6,4 und 7,1 ms; Zoom 6 10,4 → 8,8 und 10,6 ms; Zoom 10 12,0 → 11,3 und 13,1 ms. Schlechtester Fall plus 9 Prozent, Grenze war plus 20 Prozent. Andere Sitzungen nutzten dieselbe Grafikkarte, die Werte schwanken also | ja |
| 3b. Ein Mesh je starrem Teil, Partikel gedeckelt | Zeichenaufrufe in der Tabelle unten; Trümmer höchstens 160 Stück, Partikel bei 520 bis 560 gedeckelt | ja |
| 4. Spiellogik unberührt, Zufall fest oder rein lokal | `git log --stat` der eigenen Commits: kein Eintrag für `public/sim.js`, `public/rt.js`; Bewegungen aus `t`, `u.rc`, Tick und Einheiten-ID | ja |
| 5. Tests grün, keine neuen Typfehler | `npx vitest run`: 252 von 252; `npx tsc --noEmit`: 74 Fehler wie vorher, alle in `test/` | ja |
| Umfang: Stellungen `mor`, `mg`, `pak`, `mgx` | neu: Artillerie, MG-Nest, Panzerabwehr; verfeinert: befestigtes Nest (Form von Bene bleibt) | ja |
| Umfang: Fahrzeuge `kol`, `mini`, `dro`, `mas`, `tec` | neu: Kampfpanzer, Mosquito, Cobra; verfeinert ohne Umbau: Mastodon, Technical | ja |
| Umfang: Gebäude | neu: Ölturm Stufe 1 bis 6, Chipfabrik, Forschung; ergänzt: Satellitenstation; unverändert: Kaserne und Arbeiter (siehe Annahme 5) | ja |
| Umfang: Taktikschläge | Luftschlag: neuer Jet mit Nachbrenner und Abdrehen; EMP: Zielring, Kuppel, Stoßring, Lichtbögen | ja |
| Umfang: Zerstörung | Trümmer, Wracks für alle Maschinen und Stellungen, Hubschrauber-Absturz, Hauseinsturz stockwerkweise, Sterbeanimationen der Soldaten je Trefferart (`nachher-sterben-kugel.png`, `-scharfschuetze.png`, `-flamme.png`, im Spiel `folge-sterben-spiel-12.png`) | ja |

## Wellen und Stand
| Welle | Inhalt | Stand |
|---|---|---|
| 0 | Befund, Stilregeln, Plan | erledigt 16.12. |
| 1 | Galerie, Aufnahme- und Mess-Skript, Bausteine | erledigt |
| 2 | Fahrzeuge | erledigt: Mastodon, Kampfpanzer, Mosquito, Technical |
| 3 | Befestigungen, Cobra | erledigt: Artillerie, Panzerabwehr, MG-Nest, befestigtes Nest, Cobra |
| 4 | Gebäude | erledigt: Unterbau (`base-anim.js`, `NEW_SITE`, `EXTRA_SITE`), Chipfabrik, Forschung, Ölturm 1 bis 6, Satellit ergänzt |
| 5 | Taktikschläge | erledigt: Jet (`model-jet.js`), EMP (`emp-fx.js`) |
| 6 | Zerstörung | erledigt: Trümmer (`debris-fx.js`), Wracks, Absturz (`wreck-fall.js`), Hauseinsturz (`house-fall.js`), Sterben (`soldier-death.js`) |
| 7 | Gesamtprüfung | erledigt: Reihe, Spielbilder, Messung, Tests |

### Gemessen nach dem Umbau (`STATS=1 node test/gallery-shots.mjs ...`, Instanzen mitgezählt)
| Modell | Dreiecke vorher | nachher | Aufrufe vorher | nachher | Bild |
|---|---|---|---|---|---|
| Artillerie | 348 | 7.460 | 29 | 30 | `pilot-art.png`, `folge-artillerie-12.png` |
| MG-Nest | 5.712 | 5.784 | 89 | 17 | `nachher-stellungen.png` |
| Panzerabwehr | 204 | 5.256 | 17 | 18 | `nachher-pak-alt-neu.png` |
| Befestigtes Nest | 20.258 | 23.042 | 122 | 55 | `vorher-mgx.png`, `nachher-mgx.png` |
| Kampfpanzer | 5.700 | 8.900 | 3 | 8 | `nachher-panzer.png`, `folge-panzer-12.png` |
| Mosquito | 4.084 | 5.784 | 10 | 8 | `nachher-panzer.png` |
| Cobra | 948 | 3.108 | 6 | 5 | `nachher-cobra.png` |
| Mastodon | 21.660 | 19.388 | 3 | 8 | `nachher-mastodon.png` |
| Technical | 3.676 | 5.424 | 20 | 20 | `vorher-technical.png`, `nachher-technical.png` |
| Ölturm Stufe 3 | 1.204 | 4.632 | 17 | 12 | `nachher-oelturm-1-3-6.png` |
| Ölturm Stufe 6 | nicht gemessen | 10.928 | nicht gemessen | 38 | `nachher-oelturm-6.png` |
| Chipfabrik | 1.212 | 6.804 | 21 | 33 | `nachher-chip-forschung.png` |
| Forschung | 920 | 6.272 | 16 | 25 | `nachher-chip-forschung.png` |
| Satellit | 3.580 | 6.140 | 41 | 42 | `nachher-satellit.png` |
| Jet (Luftschlag) | nicht gemessen (Quader) | 830 | nicht gemessen | 3 | `nachher-jet.png` |

Vorher-Werte aus dem Befund oben (16.12.), Nachher-Werte aus dem genannten Befehl. Kampfpanzer und Mastodon haben mehr Aufrufe als vorher, weil Ketten, Räder und Besatzung jetzt eigene bewegte Teile sind.

### Kritische Runden
Runde 1 (schwächste Stellen der eigenen Bilder, behoben und neu angesehen):
1. EMP: Drahtkuppel dünn, Wirkungsphase kaum sichtbar. Behoben: Leuchtkörper in der Kuppel, schwache Fläche über der Zone, 16 längere Lichtbögen (`nachher-emp.png`).
2. MG-Nest: MG wirkte wie eine Kanone, Wall zu klein. Behoben: Mantel 1,25 dick, Länge 15,6, Hufeisenwall mit drei Reihen über 250 Grad (`nachher-stellungen.png`).
3. Wracks: Hubschrauber schwebte, Artillerierohr zeigte nach oben, Sandsäcke ganz schwarz. Behoben (`nachher-wracks.png`), dazu der Absturz als Bewegung (`nachher-hubschrauber-absturz.png`).

Bewegung als Bildfolge geprüft (12 Bilder über 2 s): Artillerie beim Feuern und Laden (`folge-artillerie-12.png`), Kampfpanzer mit schwenkendem Turm (`folge-panzer-12.png`); 8 Bilder über 1,9 s: Hauseinsturz, 8 Bilder über 1,2 s: Absturz.

Runde 2:
1. Hubschrauber-Absturz: die losen Wrackplatten schwebten während des Falls mit. Behoben: sie liegen erst nach dem Aufprall (`nachher-hubschrauber-absturz-2.png`).
2. Sterben: im Spiel fiel der Soldat nur wie ein Brett. Behoben: je Trefferart eigene Abläufe (Kugel: drei Varianten, Scharfschütze: zwei, Flamme: zwei, Druckwelle: schlaffe Endlagen ohne Glieder im Boden), Waffe fällt daneben; im echten Renderer als 12 Bilder über 2 s geprüft (`folge-sterben-spiel-12.png`, `nachher-sterben-spiel.png`).
3. Vorher-Zahlen im Dokument waren zum Teil geschätzt. Behoben: alle aus dem Befund vom 16.12. übernommen, Ungemessenes steht als „nicht gemessen“.

Bekannte Reste (klein, bewusst so gelassen): Bei zwei Endlagen liegt ein Arm bis 5 Modell-Einheiten über dem Boden (der Rucksack stützt den Körper). Die Blutlache liegt am alten Ort und nicht immer genau unter dem Körper. Die Trefferart wird im Bild aus dem nächsten Gegner am Ort des letzten Treffers abgeleitet (`killerOf` in `game.js`), die Simulation bleibt unberührt.

### Annahmen (ohne Rückfrage getroffen, änderbar)
1. Stellungen tragen die Teamfarbe als Akzent (Band, Wimpel, Tuch, Uniformen), nicht flächig. Umschalten: ein Parameter `style` in `model-parts.js` (`styleOf`), Vergleich in `img/welt/pilot-art-varianten.png`.
2. Die alten Modelle bleiben im Code und sind mit `?old=mor,pak,mg,mgx,chip,lab,oil,sat,jet` zum Vergleich sichtbar; gelöscht wurde nichts.
3. Jedes Modell bringt seine eigene Bewegung als `pose(u, t, m)` mit; Gebäude bringen bewegliche Teile über `machine(...)` mit.
4. Mastodon, Technical und befestigtes Nest sind Benes Entwürfe: Form und Gleitstil unverändert, nur Details, Laufwerk und Zusammenfassen von Meshes.
5. Kaserne (73.672 Dreiecke, 120 Aufrufe) und Arbeiter im Hof bleiben unverändert: Die Kaserne ist das von Bene zurückgeholte Originalmodell und schon dichter als alles andere; die Arbeiter sind Soldatenmodelle und gehören den Soldaten-Sitzungen.
6. Der Hauseinsturz ersetzt das Zusammenquetschen in `city3d.js` (zwei Zeilen Einhängung, Datei der Häuser-Sitzung): Stockwerke fallen von oben nach unten, Trümmerhaufen wie bisher.

## Für Ben am Morgen
Was sich geändert hat:
1. Alle Fahrzeuge, die Cobra und alle Stellungen sind neu oder verfeinert, mit drehenden Rädern, umlaufenden Ketten, Besatzung und Rückstoß.
2. Ölturm (6 Stufen), Chipfabrik und Forschungszentrum sind neu gebaut und bewegen sich; die Satellitenstation hat Details bekommen.
3. Luftschlag mit neuem Jet, EMP mit Kuppel und Lichtbögen in der 3D-Szene.
4. Zerstörung: Trümmer fliegen, Wracks für jede Maschine und Stellung, die Cobra stürzt ab, Häuser fallen stockwerkweise, Soldaten sterben je nach Trefferart anders.
5. Bildzeit mit 150 Einheiten: in der Feldansicht etwa halbiert (13,2 → 6,4 bis 7,1 ms), nah herangezoomt gleich bis 9 Prozent langsamer (Zoom 10: 12,0 → 11,3 bis 13,1 ms).

Die drei besten Vorher/Nachher-Bilder:
1. `docs/packages/img/welt/vorher-reihe.png` gegen `docs/packages/img/welt/nachher-reihe.png`
2. `docs/packages/img/welt/nachher-oelturm-6.png`
3. `docs/packages/img/welt/nachher-hauseinsturz-streifen.png`

Offene Entscheidungen mit Empfehlung:
1. Teamfarbe an Stellungen: Akzent (gebaut, empfohlen), flächige Teamfarbe oder Tarnflecken. Bild `pilot-art-varianten.png`.
2. Kaserne: so lassen (empfohlen) oder die 120 Zeichenaufrufe zusammenfassen; das wäre ein Eingriff in Benes Modell.
3. Alte Modelle hinter `?old=` behalten (empfohlen bis zur Abnahme) oder nach der Abnahme löschen; das Löschen braucht Benes Ja.
4. Nichts ist gepusht; alle Commits liegen lokal auf `feature/stadt-und-effekte`.

## Abhängigkeiten zu anderen Sitzungen
- `public/models3d.js`, `model-soldier.js`, `model-view.js` hatten am 16.12. ungesicherte Änderungen anderer Sitzungen. Neue Modelle entstehen deshalb als eigene Dateien; in `buildUnit` und `poseUnit` kommt je Modell nur eine Zeile, sobald die Datei sauber ist.
