# Drive-by-Überfall  (Datei: docs/features/taktik-driveby.md)

## Zweck
La Familia räumt ein breites Gebiet voller leichter Infanterie mit einer Horde Uzi-Biker.

## Werte
- 50.000 $, Abklingzeit 60 s, nur La Familia, einer der zwei gewählten Schläge (`DRIVE`, `TAC_NEW.drive` in `public/tac-new.js`).
- 10 Uzi-Biker (Modell und Einheit `bku` aus dem Tauziehen) kommen nach 1 s vom näheren langen Feldrand, fahren nebeneinander durch das Gebiet (Radius 550) und verlassen das Feld wieder.
- Jeder Biker: 280 Leben, 9 Schaden alle 0,1 s an jedem Gegner am Boden in 230 Umkreis und Sicht. Der Luftschlag macht einmal 300 Schaden im Umkreis 230.

## Spielertext
Name, Beschreibung und Zahlen Deutsch und Englisch in `public/tac-new-text.js`, erzeugt aus den Spielwerten (Auswahl vor dem Match, Kartenfenster, Vorführraum, Kommandozentrale).

## Stark und schwach gegen
Verheerend gegen leichte Infanterie in Gruppen. Schwach gegen gepanzerte Fahrzeuge, weil die Panzerung von jedem kleinen Treffer abgezogen wird; die Biker können abgeschossen werden. Keine Wirkung auf Lufteinheiten und Männer auf Dächern.

## Entscheidungen
- Bene 01.01.2027: nur La Familia, 50.000 $, Uzi-Biker aus dem Tauziehen, schnell und aus dem Nichts, breites Gebiet, verheerend gegen leichte Infanterie.
- Von der KI gewählt: Anzahl, Leben, Schaden, Radius, Tempo, Abklingzeit, keine Warnung des Gegners; die Biker lassen sich nicht befehligen und nehmen nichts ein; abgeschossene liegen 60 s als Wrack.
- Von der KI gewählt: Bots und das Los bei fehlender Bestätigung nehmen nur die vier alten Schläge; die Lagekarte „Drittes“ kann auch die neuen geben.
- Geprüfte unangenehme Fälle (`test/tac-new.test.ts`): Fahrt durch die Stadt ohne Hängenbleiben, kein Biker bleibt übrig, abgeschossene Biker.
