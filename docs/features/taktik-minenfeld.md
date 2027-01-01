# Minenfeld  (Datei: docs/features/taktik-minenfeld.md)

## Zweck
Die Rebellen sperren einen Weg oder Platz, ohne dort Männer zu binden.

## Werte
- 40.000 $, Abklingzeit 60 s, nur Rebellen, einer der zwei gewählten Schläge (`MINES`, `TAC_NEW.mines` in `public/tac-new.js`).
- Immer 16 Minen im Radius 420, nie in einem Haus; scharf nach 3 s, 180 s lang. Je Mine 140 Schaden im Umkreis 95.

## Spielertext
Name, Beschreibung und Zahlen Deutsch und Englisch in `public/tac-new-text.js`, erzeugt aus den Spielwerten (Auswahl vor dem Match, Kartenfenster, Vorführraum, Kommandozentrale).

## Stark und schwach gegen
Stark gegen Infanterie und leichte Fahrzeuge auf engen Wegen. Schwach gegen Panzer (viel Leben, Panzerung) und wirkungslos gegen Hubschrauber.

## Entscheidungen
- Bene 01.01.2027: nur Rebellen, mittelgroßer Bereich, feste Anzahl kleiner Sprengminen, vor allem gegen Infanterie und leichte Fahrzeuge.
- Von der KI gewählt: Preis, Abklingzeit, Anzahl, Schaden, Umkreis, Dauer; Minen sind für den Gegner unsichtbar und werden nicht angekündigt; eigene Einheiten lösen sie nicht aus; der Besitzer sieht sie mit rotem Blinklicht auch im Nebel, sie geben aber keine Sicht.
- Von der KI gewählt: Bots und das Los bei fehlender Bestätigung nehmen nur die vier alten Schläge; die Lagekarte „Drittes“ kann auch die neuen geben.
- Geprüfte unangenehme Fälle (`test/tac-new.test.ts`): feste Anzahl auch zwischen Häusern, eigene Einheiten und Hubschrauber lösen nichts aus, das Feld verschwindet nach Ablauf.
