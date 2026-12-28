# Szenerie-Stil „2050“  (Datei: docs/features/szenerie-2050-724.md)

## Zweck
Ein zweites Aussehen für Stadt und Umland, wählbar in den Grafikoptionen. Das bisherige Wüstendorf erinnert zusammen mit den Maßen des Feldes zu sehr an reale Konflikte im Nahen Osten. „2050“ zeigt eine Greentech-Siedlung der nahen Zukunft: weiße, glatte Häuser, Gewächshäuser aus Glas, bepflanzte Wände, Solardächer. Kein Weltraum, kein Star Wars.

## Werte
- Option: „Szenerie-Stil“ mit „Standard“ und „2050“. Voreinstellung ist „Standard“. Gespeichert je Browser (`wf_scenery`), im laufenden Spiel umschaltbar.
- Nur Bild: Feld, Häuser, Hindernisse, Treffer und Sicht sind in beiden Stilen gleich. Jeder sieht seinen eigenen Stil, es wird nichts gesendet.
- Stockwerk in 2050 1,7-mal so hoch gezeichnet (`Y2050.lift`), rund 3,1 m bei einem Soldaten von 1,83 m. Vorher waren es rund 2 m.
- Einheiten in 2050 größer gezeichnet (`unitGrow`): Soldaten und Fahrzeuge 12 %, LKW 20 %, Drohne 40 %, Helikopter 60 %, Bomber 80 %. Mauern, Draht, Bunker, MG-Nester und Stellungen auf Dächern behalten ihre Größe.
- Code: `public/map-theme.js` (Schalter, Größen), `public/smooth-kit.js` (runde Formen, Glas), `public/houses-2050.js`, `public/props-2050.js`, `public/world-2050.js` (Boden, Licht, Umland).

## Spielertext
Deutsch: „Szenerie-Stil“: „Standard“, „2050“. Englisch: „Scenery style“: „Standard“, „2050“.

## Ablauf
Optionen, Bereich Grafik, „Szenerie-Stil“ wählen. Die Stadt baut sich sofort neu auf.

## Sieg
Unverändert.

## Gehört nicht dazu
Hauptmenü-Hintergrund, Karten- und Fraktionsbilder, Einheiten- und Basismodelle, Stadtmauern und Statuen des Karten-Editors: Sie sehen vorerst aus wie bisher.

## Entscheidungen
- Bene (28.12.2026): neue Option, Name „2050“, Mischung aus weißen Häusern und hydroponischen Glaskuppeln, realistische Größen von Einheiten und Umgebung zueinander.
- Von der KI gewählt: Die neuen Größen gelten nur in „2050“, „Standard“ bleibt unverändert. Grundflächen der Häuser bleiben, weil die Regeln sie festlegen; gewachsen ist die Höhe.
- Von der KI gewählt: Kuppeln sind immer aus Glas und voller Pflanzen, weiße Kuppeln gibt es nicht (sie wirken wie Orient oder Wüstenplanet).
- Geprüfte unangenehme Fälle (`test/scenery-2050.test.ts` und im lokalen Spiel): Umschalten mitten im Match und zurück; Häuser, die fallen, verlieren ihr Glas zuerst; kein Teil einer Spielkarte bleibt im alten Stil.
