# Welt in der Detailtiefe der Soldaten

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

## Wellen und Stand
| Welle | Inhalt | Stand |
|---|---|---|
| 0 | Befund, Stilregeln, Plan | erledigt 16.12. |
| 1 | Galerie, Aufnahme- und Mess-Skript, Bausteine | erledigt: Galerie, Skripte, Grundformen, drehende Räder und umlaufende Ketten (`wheelSet`, `trackSet`); offen: Partikel und Trümmer als Bausteine (kommen mit Welle 6) |
| 2 | Fahrzeuge P1 bis P4 | Mastodon erledigt (Kette läuft um, alle Räder drehen, Kommandant; Form unverändert); Kampfpanzer und Mosquito in Arbeit; Technical wartet auf die Laufanimations-Sitzung |
| 3 | Befestigungen P6 bis P9, Cobra P5 | Artillerie, Panzerabwehr und Cobra erledigt und im Spiel; MG-Nest und befestigtes MG-Nest offen (dort arbeitete die Laufanimations-Sitzung) |
| 4 | Gebäude P10 bis P14 | Unterbau erledigt (`base-anim.js`, eigene Maschinerie je Gebäude, `NEW_SITE`); Chipfabrik und Forschungszentrum in Arbeit; Ölturm, Kaserne, Hof offen |
| 5 | Taktikschläge P15, P16 | offen |
| 6 | Sterben, Hauseinsturz, Brand und Explosion P17 bis P20 | offen |
| 7 | Gesamtprüfung, Vorher/Nachher-Mappe | offen |

### Gemessen nach dem Umbau (`STATS=1 node test/gallery-shots.mjs ...`, Instanzen mitgezählt)
| Modell | Dreiecke vorher | nachher | Aufrufe vorher | nachher | bewegliche Teile vorher | nachher | Bild |
|---|---|---|---|---|---|---|---|
| Artillerie | 348 | 6.324 | 29 | 30 | 2 | 2 Gruppen und 2 Mann | `img/welt/pilot-art.png`, `pilot-art-spiel-zoom10.png` |
| Panzerabwehr | 204 | 4.688 | 17 | 18 | 0 | 8 | `img/welt/nachher-pak-alt-neu.png` |
| Cobra | 948 | 3.108 | 6 | 5 | 3 | 3 | `img/welt/nachher-cobra.png` |
| Mastodon | 21.660 | 19.388 | 3 | 8 | 2 | 7 | `img/welt/nachher-mastodon.png` |

### Annahmen (ohne Rückfrage getroffen, änderbar)
1. 16.12.2026: Stellungen tragen die Teamfarbe als Akzent (Band, Wimpel, Tuch, Uniformen), nicht flächig. Umschalten: ein Parameter `style` in `model-parts.js` (`styleOf`), Vergleich in `img/welt/pilot-art-varianten.png`.
2. 16.12.2026: Die alten Blockmodelle bleiben im Code und sind mit `?old=mor,pak,chip,lab` zum Vergleich sichtbar; gelöscht wird nichts.
3. 16.12.2026: Jedes Modell bringt seine eigene Bewegung als `pose(u, t, m)` mit; `poseUnit` ruft sie nach der bisherigen Bewegung auf (eine Zeile). Gebäude bringen bewegliche Teile über `machine(...)` mit.

## Offene Entscheidungen (Ben)
1. Wie viel Teamfarbe tragen Stellungen: Akzent (Sand und Oliv, Teamfarbe nur an Band, Wimpel, Tuch und Uniformen), Teamfarbe (Geschütz ganz in Teamfarbe) oder Tarnflecken (Oliv mit Flächen in Teamfarbe). Bild `pilot-art-varianten.png`.
2. Sterbeanimation der Soldaten: `model-soldier.js` und die Soldaten-Teile von `render3d.js` gehören gerade zwei anderen Sitzungen. Reihenfolge klären.

## Abhängigkeiten zu anderen Sitzungen
- `public/models3d.js`, `model-soldier.js`, `model-view.js` hatten am 16.12. ungesicherte Änderungen anderer Sitzungen. Neue Modelle entstehen deshalb als eigene Dateien; in `buildUnit` und `poseUnit` kommt je Modell nur eine Zeile, sobald die Datei sauber ist.
