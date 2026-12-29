# Szenerie-Stil „2050“  (Datei: docs/features/szenerie-2050-724.md)

## Zweck
Ein zweites Aussehen für Stadt und Umland, wählbar in den Grafikoptionen. Das bisherige Wüstendorf erinnert zusammen mit den Maßen des Feldes zu sehr an reale Konflikte im Nahen Osten. „2050“ zeigt eine Greentech-Siedlung der nahen Zukunft: weiße, glatte Häuser, Gewächshäuser aus Glas, bepflanzte Wände, Solardächer. Kein Weltraum, kein Star Wars.

## Werte
- Option: „Szenerie-Stil“ mit „Standard“ und „2050“. Voreinstellung ist „Standard“. Gespeichert je Browser (`wf_scenery`), im laufenden Spiel umschaltbar.
- Nur Bild: Feld, Häuser, Hindernisse, Treffer und Sicht sind in beiden Stilen gleich. Jeder sieht seinen eigenen Stil, es wird nichts gesendet.
- Stockwerk 1,7-mal so hoch gezeichnet (`TALL`; seit V726 in beiden Stilen), rund 3,1 m bei einem Soldaten von 1,83 m. Vorher waren es rund 2 m.
- Einheiten größer gezeichnet (`unitGrow`; seit V726 in beiden Stilen): Soldaten und Fahrzeuge 12 %, LKW 20 %, Drohne 40 %, Helikopter 60 %, Bomber 80 %. Mauern, Draht, Bunker, MG-Nester und Stellungen auf Dächern behalten ihre Größe.
- Code: `public/map-theme.js` (Schalter, Größen), `public/smooth-kit.js` (runde Formen, Glas), `public/houses-2050.js`, `public/props-2050.js`, `public/world-2050.js` (Boden, Licht, Umland), `public/wall-2050.js` (dicke Wände, Fenster), `public/public-2050.js` (Krankenhaus, Basarhalle), `public/leafage.js` und `public/broad-tree.js` (Blätter und Laubbäume, für beide Stile).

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
- Bene (29.12.2026, V726): Die neuen Größen gelten auch in „Standard“. In V724 galten sie nur in „2050“.
- Von der KI gewählt (V726): In „Standard“ wachsen Wände, Fenster und Türen gemeinsam in die Höhe; runde und kleine Dinge auf Dächern behalten ihre Form (`stretch`, `onRoof` in `public/world-kit.js`).
- Bene (29.12.2026, V726): Fenster kantig, ohne Rahmen, sichtbar dünner als das Mauerwerk, auch um die Ecke; Krankenhaus und Basarhalle heben sich ab; Laubbäume nach dem Foto einer Linde, alles Grün im selben Stil.
- Von der KI gewählt (V726): roter Turm mit weißem Kreuz, Ziegel und Glasgewölbe, fünf Fensterarten, gemaltes Zweigbild (`leafPicture`), Größe der Kronen.
- Bene (29.12.2026, V728): Fenster wirklich durchsichtig mit gestalteten Innenräumen; Tür und Türrahmen detaillierter und plastischer. Räume: `public/rooms.js` (je Bildpunkt berechnet, keine Geometrie, aus im Performance-Modus), Türen: `public/door-2050.js`.
- Von der KI gewählt (V728): fünf Wohnraumarten, Krankenzimmer, Laden, drei Türarten, Glasschiebetür am Krankenhaus.
- Von der KI gewählt: Grundflächen der Häuser bleiben, weil die Regeln sie festlegen; gewachsen ist die Höhe.
- Von der KI gewählt: Kuppeln sind immer aus Glas und voller Pflanzen, weiße Kuppeln gibt es nicht (sie wirken wie Orient oder Wüstenplanet).
- Geprüfte unangenehme Fälle (`test/scenery-2050.test.ts` und im lokalen Spiel): Umschalten mitten im Match und zurück; Häuser, die fallen, verlieren ihr Glas zuerst; kein Teil einer Spielkarte bleibt im alten Stil.
