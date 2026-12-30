# Erobern  (Datei: docs/features/erobern-714.md)

## Zweck
Der Spieler schickt Einheiten gezielt los, um ein bestimmtes Gebäude oder einen Vorratsabwurf einzunehmen. Ersetzt die Strategie „Zentrum einnehmen“ (V707) im neuen Classic.

## Werte
- Kostenlos, ohne Voraussetzung, Taste 5, für die Auswahl, eine Welle und neue Einheiten (`TAC.TAKE` 5, Ziel in `u.to` und `b.tacTo`).
- Ziele (`public/conquer.js`): Stadtplatz, Krankenhaus, Basarhalle, beide Tankstellen, beide Funkmasten und der Vorratsabwurf ab der Ankündigung seiner Position. Seit 30.12.2026 (Bene) auch jedes normale Haus: Klick auf das Haus, ohne Pfeil darüber (`houseGoalAt`, `targetOf("h<n>")`); `goalsOf` listet weiter nur die markierten Ziele. Eigene Ziele nicht.
- Gehört das Ziel der eigenen Seite oder ist der Abwurf weg, ist die Einheit wieder Neutral.

## Spielertext
Deutsch und Englisch in `public/tactic-bar.js` (Name und Beschreibung), `public/goal-pick.js` (Namen der Ziele für Vorleseprogramme) und `public/regelwerk-data.js` (Eintrag TAKE).

## Stark und schwach gegen
Stark, um Posten, Boni und Abwürfe schnell zu sichern. Schwach gegen Verteidiger auf dem Weg: Die Einheiten schießen, verfolgen aber niemanden und lassen Häuser liegen.

## Entscheidungen
- Bene 30.12.2026: „Erobern“ befehligt Einheiten auch, ein normales Haus einzunehmen. Von der KI gewählt: Häuser tragen keinen Pfeil (über hundert auf dem Feld), der Pfeil erscheint erst unter dem Mauszeiger; das Infofenster zeigt Punkte je 20 s und Einnahmezeit. Geprüft (`test/strategie-halten-zentrum.test.ts`): eigenes Haus ist kein Ziel, ein Haus, das es nicht gibt, auch nicht; nach dem Einnehmen sind die Einheiten wieder Neutral.
- Bene 28.12.2026: Name, welche Ziele es gibt, danach zurück in den Standard, Abwurf schon vor der Landung, Auswahl im Feld und auf der Minikarte. Bei der Wahl keine Schrift über dem Feld: Die Gebäude leuchten, darüber wippt ein kleiner Pfeil; Einzelheiten zum Ziel stehen beim Darüberfahren im Infofenster.
- Von der KI gewählt: Ohne Auswahl gilt das Ziel für neue Einheiten, bis es eingenommen ist. Lufteinheiten fliegen als Begleitschutz mit und nehmen nichts ein. Leuchten in Gelb, Esc oder Rechtsklick bricht ab.
- Geprüfte unangenehme Fälle (`test/strategie-halten-zentrum.test.ts`): Der Befehl für einen alten Abwurf gilt nicht für den nächsten; schwere Fahrzeuge und Biker bleiben auf dem Weg nicht hängen; verliert die Seite das Ziel vor dem Einnehmen oder nimmt es der Gegner, endet der Befehl nicht falsch.
- Bekannte Grenze: Um ein Haus passen nur einige schwere Fahrzeuge, bei zehn zugleich kreisen die letzten davor, bis es eingenommen ist.
