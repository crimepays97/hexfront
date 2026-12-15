# Geschosse, Austrittspunkte, Hof-Leben

Auftrag im Wortlaut: `auftrag-geschosse-hof.md`. Dauerregeln: `auftrag-durcharbeiten.md`, `auftrag-nachtlauf.md`.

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
| 1 Austrittspunkte | offen | nein |
| 2 Geschossarten | offen | nein |
| 3 Hof und Arbeiter | offen | nein |
| 4 Leistung | Ausgangswert unten | nein |
| 5 Spiellogik | offen | nein |

## Werkzeuge
| Was | Aufruf |
|---|---|
| Bilder jeder Waffe im echten Spiel (Bot-Match, Szene aus einem Schützen und einem Ziel, Uhr eingefroren im Moment von Abschuss, Flug, Einschlag) | `node test/fx-shots.mjs <tag> [ak,kol,...]` |
| Leistung mit 150 feuernden Einheiten | `node test/fx-shots.mjs perf` |
| Alte Darstellung zum Vergleich | `QUERY=fxold=1 node test/fx-shots.mjs ...` oder `/?fxold=1` |
| Anker sichtbar machen | `/?fxmark=1` (magenta = Mündung, türkis = hinteres Rohrende) |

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

## Wellen und Stand
| Welle | Inhalt | Stand |
|---|---|---|
| 0 | Bestand, Messung, Werkzeuge, Plan | erledigt |
| 1 | Anker und Mündungsfeuer | in Arbeit |
| 2 | Geschosse und Einschläge | in Arbeit |
| 3 | Javelin, Granaten, Artillerie, Hubschrauber | offen |
| 4 | Hof-Gebäude | offen |
| 5 | Arbeiter | offen |
| 6 | Fundliste | offen |
| 7 | Gesamtprüfung | offen |
