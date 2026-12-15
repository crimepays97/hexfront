# Fundliste Detail: Geschosse und Hof

Eigene Suche der Sitzung „Geschosse und Hof" (15.12.2026), entstanden beim Ansehen der eigenen Bilder (`test-results/fx/`, `test-results/yard/`). Paket: `geschosse-hof.md`.

Spalte „Stand": **umgesetzt** (im Code, im Bild geprüft) · **offen** (mit Besitzer) · **Entscheidung** (braucht Ben oder Bene).

| Nr. | Fund | Wo gesehen | Stand |
|---|---|---|---|
| F1 | Auf dem hellen Wüstenboden ist Licht, das nur addiert wird, fast unsichtbar. Mündungsfeuer, Funken und Leuchtspuren waren da, aber man sah sie nicht. | `w1-ak-muzzle-*.png`, erster Lauf | umgesetzt: jede Feuer-Form wird zusätzlich deckend gezeichnet (`o.fire` in `shot-fx.js`) |
| F2 | Einschlag-Staub hatte die Farbe des Sandes, über den er fliegt. Treffer auf Soldaten und Stellungen waren nicht zu erkennen. | `sheet-w1.png`, Zeilen ak, uzi, snp, mini | umgesetzt: heller, fast weißer Staub mit dunklen Brocken, treibt gegen die Schussrichtung |
| F3 | Der Flammenstrahl begann an der Körpermitte und endete auf Bodenhöhe 14, nicht an der Düse. | `vorher-flame-*.png` | umgesetzt: `shot.nozzle(id)` liefert die Düse des Modells, `syncFlames` beginnt dort |
| F4 | Die Cobra bekam als einzige Einheit kein neues Mündungsfeuer. | `sheet-w1b.png`, Zeile dro | umgesetzt: Sonderfall entfernt, Blitz an der Bugkanone |
| F5 | Die Javelin war im Flug bei der nötigen Kameraentfernung ein Punkt. | `w1-jav-flight-*.png` | umgesetzt: Körper 46 lang, Flamme und weiße Rauchspur, Kalt-Start 0,2 s ohne Flamme |
| F6 | Artilleriegeschoss erschien neben dem Rohr statt an der Mündung. | `vorher-mor-muzzle-*.png` | umgesetzt: `shellOff` führt das Bild in der ersten Flugphase von der Mündung auf die Bahn der Regeln |
| F7 | 50 Arbeiter standen als orange Klötze in einem engen Raster und hoben nur einen Arm. | `test-results/yard/vorher-crew*.png` | umgesetzt: `yard-crew.js`, sieben Tätigkeiten, fünf Kleidungen, eigene Arbeitsplätze |
| F8 | Zwischen den Hof-Gebäuden bewegte sich nichts; ob ein Gebäude läuft oder steht, sah man nur am Gebäude selbst. | `vorher-yard.png` | umgesetzt: `yard-life.js`, Tankwagen, Stapler, Laufwege, Signalmast je Gebäude |
| F9 | Ohne Öl fuhr im Hof alles weiter. | Regel `b.dry` in `rt.js` | umgesetzt: Tankwagen bleiben stehen, Signalmast am Bohrturm blinkt rot |
| F10 | Der Bauzustand gegnerischer Gebäude hätte über den Signalmast durch den Nebel verraten werden können. | eigener Code, `st.yard.works` | umgesetzt: `game.js` gibt den Bauzustand des Gegners nur ohne Nebel weiter |
| F11 | Die Arbeiter tragen den Rucksack und die Brusttaschen der Soldaten, weil der Körper aus `model-soldier.js` kommt. Die Farben sind umgefärbt (Warnweste, graue Werkzeugtasche), die Form bleibt. | `z1-rock.png` | offen · Besitzer: Laufanimations-Sitzung (ein Schalter „ohne Ausrüstung" in `buildSoldier`); ich ändere die Datei nicht |
| F12 | Die weißen, flachen Ringe bei Einschlägen (aus `game.js`, nicht von mir) liegen wie Papier auf dem Boden und überdecken die neuen Einschläge. | `sheet-w1.png`, Zeilen gl, jav, kol, mas | Entscheidung: Ringe bei Granaten dünner und kürzer machen oder so lassen. Empfehlung: dünner und halb so lang; es ist Benes Effekt, darum nicht angefasst |
| F13 | Die Kamera kommt nicht näher als etwa Zoom 13 heran; Hülsen und Werkzeuge sind im Spiel nur wenige Pixel groß. | `z1-*.png` (dreifach vergrößert aufgenommen) | offen · kein Fehler, nur Hinweis: Detail unterhalb von etwa 3 Pixeln lohnt nicht |
| F14 | Beim Erscheinen einer Welle an der Kaserne passiert am Gebäude nichts (kein Tor, kein Licht). | `vorher-barracks.png` | offen · Besitzer: Welt-Sitzung (Kaserne gehört zu `buildBases`) |
| F15 | Chipfabrik und Forschungszentrum haben in den Regeln keine Funktion; der Stapler und die Laufwege zeigen Betrieb, der nichts bewirkt. | `rt.js` | Entscheidung: so lassen (wirkt lebendig) oder erst zeigen, wenn die Gebäude etwas tun. Empfehlung: so lassen |

## Was davon in dieser Sitzung gebaut wurde
F1 bis F10. F11 und F14 liegen bei anderen Sitzungen, F12 und F15 sind Entscheidungen, F13 ist ein Hinweis.

## Nachtrag aus der Leistungsmessung
| Nr. | Fund | Wo gesehen | Stand |
|---|---|---|---|
| F16 | Soldaten, die klein im Bild als ein gebackenes Mesh gezeichnet werden, haben keinen Gelenkkörper im Bild. Der Mündungsanker hing an diesem Körper: Blitz und Flammstrahl begannen an falscher Stelle, die Feldansicht wurde etwa 3 ms je Bild langsamer. | `ZOOMS=1 node test/fx-shots.mjs perf`, mit und ohne Anker | umgesetzt: `farAt` in `shot-fx.js` nimmt für diese Soldaten Standort und Blickrichtung |
| F17 | 100 Arbeiter als Gelenkfiguren kosteten in der Feldansicht etwa 3 ms je Bild (rund 1.500 Zeichenaufrufe). | gleiche Messung mit 50 Arbeitern je Seite | umgesetzt: Fernstufe in `yard-crew.js` unter 17 Pixeln Höhe |
