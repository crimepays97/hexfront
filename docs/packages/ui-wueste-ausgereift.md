NACHTLAUF FERTIG 15.12.2026 07:23

## Für Ben am Morgen

Was sich geändert hat:

1. Alle Leisten, Fenster und Menüs sind geschichtete Platten mit Tasten, die Hover, gedrückt, gesperrt und Fokus zeigen.
2. Kopfzeilen der Leisten als abgesetztes Band, Uhr in einem versenkten Fenster, Startkarten mit Nietenrahmen.
3. Gesperrte Karten bleiben schraffiert, Name und Preis sind wieder lesbar.
4. Zuschauer-Leiste sitzt unter der Punkteanzeige; bei schmalem Fenster rückt die Punkteanzeige neben die Werkzeuge statt darunter.
5. Sprach-, Einstellungs- und Hilfe-Menü im selben Material.

Die drei besten Bilder:

1. `docs/packages/img/ui-wueste/nachher-zustaende-1600-1.jpg` (Startmenü und ganzes Fenster) gegen `vorher-01-start.jpg`
2. `docs/packages/img/ui-wueste/nachher-zustaende-1600-2.jpg` (alle Leisten mit Hover, gedrückt, Fokus)
3. `docs/packages/img/ui-wueste/nachher-schmal-1366.jpg` (schmales Fenster)

Messwerte: `npx vitest run` 252/252; Bilder im Repo siehe `du -sh docs/packages/img/ui-wueste`.

Offene Entscheidungen mit Empfehlung:

1. Benes sechs neue Commits auf `main` (Gunship, Atombombe, Einsatzpunkte +1/+3/+5, Kopfgeld) sind NICHT eingemischt: `git merge origin/main` bricht ab, weil `public/game.js` und `public/render3d.js` ungesicherte Änderungen anderer Sitzungen tragen. Empfehlung: die Hauptsitzung mischt ein, sobald diese Sitzungen committet haben; danach `node test/ui-states.mjs` laufen lassen und die zwei neuen Taktik-Karten ansehen. Der Streifen für die Einsatzpunkte (`.hb-tier-h`) ist schon vorbereitet, aber nur im Code geprüft.
2. Bei 1024 Breite wird der Gegnername gekürzt. Empfehlung: die zwei Test-Knöpfe ±1 Mio $ vor einer Veröffentlichung entfernen (steht so in `CLAUDE.md`), dann reicht der Platz.
3. Push: nur auf dein Wort.

# Paket: Oberfläche im Wüstenstil ausreifen (15.12.2026, lokal, nicht gepusht)

## PIG
- **Problem:** Die Oberfläche (untere Leisten, Geld-/Ölanzeige, Punkteanzeige, Fenster, Startmenü, Karten-Fenster) ist im Wüstenstil gehalten, fühlt sich aber flach an: wenig Tiefe, wenig Material, wenig Feinschliff.
- **Intent:** Das UI passt zum Wüsten-Tisch und wirkt hochwertiger, ohne dass sich Aufbau, Bedienung oder Informationsmenge ändern.
- **Goal:** (1) Gleiche Struktur und Bedienung, jede Information genau einmal. (2) Sichtbar mehr Tiefe und Material in Leisten, Karten, Geld-/Öl-Modul, Punkteanzeige, Fenstern und Menü, mit Zuständen für Hover, Druck, gesperrt, Fokus. (3) `npx vitest run` grün. (4) Vorher/Nachher-Screenshots 1600x900 jedes geänderten Bereichs.

## Befund (Vorher-Screenshots: `docs/packages/img/ui-wueste/vorher-*.jpg`, erzeugt mit `TAG=vorher OUT=docs/packages/img/ui-wueste node test/ui-shots.mjs`)

| Nr. | Bereich | Was flach wirkt (Stelle im Stil) |
|---|---|---|
| F1 | Vier untere Leisten (`#hotbar`, `#fortbar`, `#tacbar`, `#yardbar`) | Eine einzige Farbfläche mit 82 % Deckkraft, Rand 1 px mit 40 % Deckkraft, kein Schatten, keine Lichtkante (`hotbar.css`, erster Block: kein `box-shadow`). |
| F2 | Karten (`.hb-card`) | Flache Fläche ohne Verlauf und Schatten. Hover ändert nur Randfarbe und Füllung. Kein Zustand für Druck (`:active` fehlt). Gesperrt ist nur `opacity:.5`, die Karte bleibt optisch dieselbe. Bestellt (`.hb-on`) ist nur ein etwas hellerer Rand. |
| F3 | Zähler auf der Karte (`.hb-count`) | Gleiche Farbe wie die Karte, hebt sich kaum ab. |
| F4 | Geld-/Öl-Modul (`#console`) | Drei Materialien ineinander: Stahlplatte mit Nieten außen (`skin-desert.css`), darin das Öl-Modul als zweite Platte, darin das Geldfeld als blaues Glas mit Eckwinkeln (`rgba(5,14,21,.8)` aus `console.css`). Das Blau passt nicht zum Sand. |
| F5 | Punkteanzeige (`#scorebox`) | Platte hat schon Tiefe, aber Kräftebalken und Tick-Leiste sind flache Rechtecke ohne Rille und Glanz. |
| F6 | Werkzeuge oben rechts (`#tools`, `#helpBtn`) | Blaugraue Flächen (`rgba(20,26,40,.88)`, Rand `#6f80a8`) aus dem alten Hologramm-Stil, flach, andere Farbfamilie als der Menü-Knopf links. |
| F7 | Gebäudefenster (`#yardwin`), Karten-Fenster (`#cardtip`), Pause (`#pausebox`) | Flache Fläche, Knöpfe ohne Füllung (nur Rand), Pause in festem Blau (`rgba(6,16,24,.9)`). |
| F8 | Startmenü (`#start`) | Karten haben Platte und Nieten, Hover ändert nur Rand und Füllung, kein Anheben, kein Druck; Namensfeld und Tutorial-Leiste flach. |
| F9 | Umlaute | Die Pixelschrift hat keine Kleinbuchstaben ä/ö/ü: „GEB:UDE“, „N:CHSTER PREIS“, „L:UFT WEITER“, „R:CKGRAT“, „Z:HLT“ erscheinen mit einem winzigen Ersatzzeichen. Mit Großschreibung im ganzen Wüstenstil (`text-transform:uppercase`) erscheinen Ä/Ö/Ü richtig. |

## Plan
1. Stilentscheidung Material: drei Varianten als Screenshot, Ben wählt (`img/ui-wueste/varianten-vergleich.jpg`).
   - A Geschichtete Platte: weicher Verlauf, Lichtkante oben, innerer Schatten, weicher Schlagschatten; Karten als leicht erhabene Tasten.
   - B Stahl mit Pixelkante und Nieten: harte Kanten ohne Verlauf (passt zur Pixelschrift), harter Schatten.
   - C Hologramm-Glas über Sand: durchscheinend, unscharfer Hintergrund, helle Eckwinkel, warmes Licht von innen.
2. Gewählte Variante als neuer Abschnitt am Ende von `public/skin-desert.css` (nur Farbe, Verlauf, Schatten; keine Maße, damit kein Layout wandert).
3. Je Bereich bauen und gegen Vorher prüfen: Leisten und Karten (F1–F3), Geld-/Öl-Modul (F4), Punkteanzeige (F5), Werkzeuge (F6), Fenster (F7), Startmenü (F8), Umlaute (F9).
4. `npx vitest run`, Nachher-Screenshots, schmales Fenster 1280 und großes 1920 gegenprüfen.

Nicht angefasst: Aufbau der Leisten (`hotbar.js` usw.), Spiellogik, Modelle, Preise, Texte.

## Stand
- 15.12.2026: origin/main (663618f) eingemischt, Tests 249/249. Vorher-Screenshots und Befund fertig. Drei Varianten als Vorschau gebaut (nur eingespritztes CSS, nichts im Spiel geändert). Ben wählte am 15.12.2026: A Geschichtete Platte; gesperrte Karten schraffiert und vertieft; Geld und Öl als zwei gleiche Platten (äußere Platte und Blau entfallen); alles groß, damit Ä/Ö/Ü erscheinen.
- 15.12.2026 gebaut: neuer Abschnitt „Layered plate“ am Ende von `public/skin-desert.css` (nur Farbe, Verlauf, Schatten; keine Maße). F1–F9 umgesetzt: Platten mit Lichtkante, innerem Schatten und Schlagschatten; Karten als Tasten mit Hover (hebt 1 px), Druck (sinkt), bestellt (Bernstein-Linie), gewählt (heller Ring), gesperrt (Schraffur), Fokus (heller Rahmen); Zähler als Bernstein-Marke; Geldfenster vertieft mit Glasreflex; Kräftebalken mit Glanz, Tick-Leiste als Rille; Werkzeuge oben, Fenster-Knöpfe und Startmenü im selben Material.
- Nachher-Screenshots: `img/ui-wueste/nachher-*.jpg` (1600x900), dazu geprüft in 1280x720 und 1920x1080. `npx vitest run`: 250/250 (nach Merge von origin/main 05f72c0).
- Nebenwirkung der Großschreibung: Großbuchstaben der Pixelschrift sind schmaler als die Kleinbuchstaben, „GEGNER SUCHEN“ im Startmenü passt jetzt in eine Zeile.
- 15.12.2026 zweiter Durchgang (Ben: „Ja, nachziehen“): Warteraum (`.wx-b`), Tutorial-Fenster (`.tu-box`), Bereit-Bildschirm (`#vs`), Ende-Fenster (`#ended`), Zuschauer- und Replay-Leiste, Statistik-Seiten (`.sv-over`) im selben Plattenmaterial; Hauptaktion eines Fensters als Messing-Taste; erforschte Forschung als vertieftes grünes Feld; Lebenszeit-Ring der Einheiten-Info in Bernstein. Bilder: `nachher-40-warten`, `-41-tutorial`, `-50/-51/-52` (Karte Hover, gedrückt, Fokus), `-60-forschung`, `-64-gebaeude-4`, `-65-einheiten-info`, `-71-ende-2` (Briefing), `-73-ende-4` (Statistik), erzeugt mit `TAG=nachher OUT=docs/packages/img/ui-wueste node test/ui-shots-extra.mjs`. `npx vitest run`: 250/250.
- Das Briefing am Matchende (`tally.js`, Klasse `.bf`, von Bene) behält sein eigenes Aussehen und ist von der Großschreibung ausgenommen (`:not(.bf):not(.bf *)`); der erste Durchgang hatte es versehentlich groß geschrieben, das ist behoben.
- 15.12.2026 dritter Durchgang (Auftrag `auftrag-durcharbeiten.md`, Ben nicht am Rechner): mit zwei Browsern im selben Raum geprüft (`TAG=nachher OUT=docs/packages/img/ui-wueste node test/ui-shots-duo.mjs`): Bereit-Bildschirm (`nachher-81`, `-82`), Zuschauer-Leiste (`-83`), Hover der Werkzeug-Knöpfe (`-84`), Einstellungen (`-85`), Sprachmenü (`-86`), Statistik von oben (`-89`), Replay-Leiste (`-91`). Befund dabei: Sprach- und Einstellungsmenü waren noch blaugrau (`tablet-system.css`), jetzt Platte mit Bernstein-Reglern (Abschnitt „Third pass“ in `skin-desert.css`). `npx vitest run` nach Merge von origin/main (472bceb): siehe Commit.
- Annahme 15.12.2026 (statt Rückfrage): Bänder (`banner.css`) und Befehlszeile (`cmd.css`) bleiben unverändert, weil sie in keinem der aufgenommenen Bildschirme vorkommen.
- Nicht im Bild geprüft: Ende-Fenster `#ended` (erschien in keinem Durchlauf, auch nicht nach Verlassen des Gegners), Hilfe-Fenster `#help` (Klick im Skript traf nicht).
- Aufgefallen, nicht geändert (Layout, bestand schon vorher): die Zuschauer-Leiste liegt über der Punkteanzeige (`nachher-83`).
- Aufgefallen, nicht geändert (bestand schon vorher): bei 1280 px Breite überdeckt die Werkzeugleiste oben rechts den Gegnernamen in der Punkteanzeige; bei negativem Geld zeigt die Anzeige „$00.000.000“.

## DoD
- Je Bereich Vorher/Nachher-Screenshot 1600x900, `npx vitest run` grün, nichts gepusht.

## Runde 2 (15.12.2026, Auftrag `auftrag-runde-2.md`, Ben nicht am Rechner)

### Goal-Punkte gegen Beleg

| Goal-Punkt | Beleg | erfüllt |
|---|---|---|
| 1 Struktur und Bedienung gleich, jede Information genau einmal | Nur Farbe, Verlauf, Schatten in `skin-desert.css`; zwei Lage-Regeln (Zuschauer-Leiste, Punkteanzeige bei schmalem Fenster) verschieben, entfernen nichts. Bilder `nachher-zustaende-1600-1.jpg` (ganzes Fenster) gegen `vorher-*.jpg` | ja |
| 2 Mehr Tiefe und Material, Zustände Hover, gedrückt, gesperrt, Fokus | Zustandsblätter `nachher-zustaende-<breite>-1..4.jpg` für 1600, 1366, 1024: alle vier Leisten, Werkzeuge oben, Gebäudefenster-Knöpfe, Startmenü, Ende-Fenster je mit Hover, gedrückt, Fokus, gesperrt | ja |
| 3 `npx vitest run` grün | 252/252 nach Merge von origin/main (7d2a61b) | ja |
| 4 Vorher/Nachher bei 1600x900, echtes Hinsehen im laufenden Match | `vorher-*.jpg`, `nachher-*.jpg`, alle Blätter angesehen | ja |

### Abschnitt UI-Sitzung

1. Ende-Fenster (`#ended`, über `endedShow` aus `flow.js` direkt eingeblendet, beide Fassungen) und Hilfe-Fenster (`#help`, Knopf per Selektor) sind im Bild: Blatt 4 jeder Breite.
2. Zuschauer-Leiste: stammt von Ben (Commit 8fbb003, 14.12.2026), nicht von Bene. Sie sitzt jetzt unter der Punkteanzeige (`waiting.css`, eine Zeile, nur wenn die Punkteanzeige sichtbar ist). Beleg `nachher-83-zuschauer.jpg`.
3. Zustände: Skript `test/ui-states.mjs` (`TAG=nachher OUT=docs/packages/img/ui-wueste node test/ui-states.mjs`), 39 Kacheln je Breite.
4. Schmales Fenster: bei 1366 und 1024 lag die Punkteanzeige unter den Werkzeugen oben rechts (Gegnername und Uhr verdeckt). Jetzt rückt sie zwischen 901 und 1580 px links neben die Werkzeuge (`console.css`, letzte Zeile). Beleg `nachher-schmal-1366.jpg`, `nachher-schmal-1024.jpg`. Rest bei 1024: der Gegnername wird mit Auslassungspunkten gekürzt („BOT (LEIC…“); mit den zwei Test-Knöpfen ±1 Mio $ weg wäre Platz.
5. Bilder im Repo: alle PNG zu JPEG (Qualität 70) verkleinert, 17,3 MB auf 2,8 MB; mit den zwölf Zustandsblättern zusammen 6,2 MB (`du -sh docs/packages/img/ui-wueste`).

### Drei schwächste Stellen, nachgebessert (Abschnitt „Fourth pass“ in `skin-desert.css`)

1. Kopfzeile der Leisten war blanke Schrift auf der Platte: jetzt ein abgesetztes, dunkleres Band mit Messinglinie; Tier-Marken vertieft; Symbole geprägt (Schlagschatten).
2. Punkteanzeige hatte Tiefe nur in den Balken: die Uhr sitzt jetzt in einem versenkten Anzeigefenster wie das Geld.
3. Die großen Karten im Startmenü waren leere Platten: innere Haarlinie mit vier Nieten, Symbol geprägt.

### Annahmen (statt Rückfrage)

- Bewegung als Bildfolge (Punkt 4 „für alle“): die Oberfläche hat nur Übergänge von 0,1 s auf den Tasten; geprüft sind Anfangs- und Endzustand, keine Bildfolge.
- Der Tooltip der Karten überdeckt beim Hover die Kopfzeile der Leiste (Lage aus `card-tip.js`, bestand vorher): nicht geändert.

## Zweite kritische Runde (16.12.2026, Abschnitt „Fifth pass“ in `skin-desert.css`)

1. Gesperrte Karten waren schwer lesbar (Preis fast weg): Helligkeit 0,72 auf 0,86, Name und Preis in Sand `#b9a67c`. Beleg `nachher-zustaende-1600-4.jpg`, Kachel „Leisten · gesperrt“.
2. Tier-Kopf (Marke und, nach dem Merge, Einsatzpunkte) als ein versenkter Streifen. Nur im Code geprüft, weil der Merge blockiert ist.
3. Hilfe-Fenster war eine Wand aus Großbuchstaben: Zeilenabstand 1,6, ruhigerer Ton. Beleg Blatt 4, Kachel „Hilfe-Fenster“.

## Nachtrag 07:25 der Hauptsitzung: Info-Feld verdeckte die Kopfzeile

- Befund stimmte im echten Spiel: `game.js` (`tipShow`) setzt das Info-Feld 10 px über die Karte, die Kopfzeile der Leiste ist höher; Titel und Zähler lagen darunter. Der abgeschnittene Text („BOMB“) war dagegen nur der Bildausschnitt des Zustandsblatts.
- Behoben in `card-tip.css` (eine Zeile, `margin-top:-34px`), `game.js` nicht angefasst (trägt ungesicherte Änderungen anderer Sitzungen).
- Gemessen mit `node test/ui-states.mjs` (Zeilen „tip …“): Abstand Unterkante Info-Feld zur Oberkante der Leiste 15 bis 16 px bei 1600 und 1366, 20 bis 21 px bei 1024, an allen vier Leisten; Abstand zum Fensterrand oben mindestens 195 px, seitlich mindestens 68 px, also nichts abgeschnitten.
- Der Ausschnitt der Hover-Kacheln zeigt jetzt das ganze Info-Feld. Beleg `nachher-zustaende-1600-2.jpg`.
