# Paket: Oberfläche im Wüstenstil ausreifen (15.12.2026, lokal, nicht gepusht)

## PIG
- **Problem:** Die Oberfläche (untere Leisten, Geld-/Ölanzeige, Punkteanzeige, Fenster, Startmenü, Karten-Fenster) ist im Wüstenstil gehalten, fühlt sich aber flach an: wenig Tiefe, wenig Material, wenig Feinschliff.
- **Intent:** Das UI passt zum Wüsten-Tisch und wirkt hochwertiger, ohne dass sich Aufbau, Bedienung oder Informationsmenge ändern.
- **Goal:** (1) Gleiche Struktur und Bedienung, jede Information genau einmal. (2) Sichtbar mehr Tiefe und Material in Leisten, Karten, Geld-/Öl-Modul, Punkteanzeige, Fenstern und Menü, mit Zuständen für Hover, Druck, gesperrt, Fokus. (3) `npx vitest run` grün. (4) Vorher/Nachher-Screenshots 1600x900 jedes geänderten Bereichs.

## Befund (Vorher-Screenshots: `docs/packages/img/ui-wueste/vorher-*.png`, erzeugt mit `TAG=vorher OUT=docs/packages/img/ui-wueste node test/ui-shots.mjs`)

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
1. Stilentscheidung Material: drei Varianten als Screenshot, Ben wählt (`img/ui-wueste/varianten-vergleich.png`).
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
- Nachher-Screenshots: `img/ui-wueste/nachher-*.png` (1600x900), dazu geprüft in 1280x720 und 1920x1080. `npx vitest run`: 250/250 (nach Merge von origin/main 05f72c0).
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
