# Erobern  (Datei: docs/features/erobern-714.md)

## Zweck
Der Spieler schickt Einheiten gezielt los, um ein bestimmtes Gebäude oder einen Vorratsabwurf einzunehmen. Ersetzt die Strategie „Zentrum einnehmen“ (V707) im neuen Classic.

## Werte
- Kostenlos, ohne Voraussetzung, Taste 5, für die Auswahl, eine Welle und neue Einheiten (`TAC.TAKE` 5, Ziel in `u.to` und `b.tacTo`).
- Ziele (`public/conquer.js`): Stadtplatz, Krankenhaus, Basarhalle, beide Tankstellen, beide Funkmasten und der Vorratsabwurf ab der Ankündigung seiner Position. Seit 31.12.2026 (Bene) statt einzelner Wohnhäuser ganze Häuserblöcke: Klick auf ein Haus darin, ohne Pfeil (`houseGoalAt`, `targetOf("b<n>")`); `goalsOf` listet weiter nur die markierten Ziele. Ein Block, der ganz der eigenen Seite gehört, ist kein Ziel.
- Blöcke (`public/blocks.js`): Häuser, deren Wände nah beieinander stehen und zwischen denen keine Straße läuft; höchstens 8 Häuser, ein einzelnes Haus schließt sich dem Nachbarblock an. Die Abstände wachsen mit der Hausgröße der Karte. Gemessen am 31.12.2026: heutige Karte 54 Blöcke (im Mittel 5 Häuser), Vostokgorod 12, Außenposten 54.
- Soldaten und Bodenfahrzeuge teilen sich die Häuser des Blocks und nehmen sie ein (Fahrzeuge wieder seit 31.12.2026, Bene; `fahrzeuge-strassen.md`).
- Gehört das Ziel der eigenen Seite oder ist der Abwurf weg, ist die Einheit wieder Neutral.

## Spielertext
Deutsch und Englisch in `public/tactic-bar.js` (Name und Beschreibung), `public/goal-pick.js` (Namen der Ziele für Vorleseprogramme) und `public/regelwerk-data.js` (Eintrag TAKE).

## Stark und schwach gegen
Stark, um Posten, Boni und Abwürfe schnell zu sichern. Schwach gegen Verteidiger auf dem Weg: Wer getroffen wird, hält an und kämpft erst; Häuser am Weg bleiben liegen.

## Entscheidungen
- Bene 01.01.2027: Über dem Ziel unter dem Mauszeiger steht ein kleines Banner, das sagt, was die Einheit dort tut („Häuserblock einnehmen“, „Fabrik erobern“); ersetzt „Bei der Wahl keine Schrift über dem Feld“ vom 28.12. Von der KI gewählt: „einnehmen“ bei freien, „erobern“ mit rotem Rand bei gegnerischen Zielen (nach dem, was man im Nebel weiß), „Vorratsabwurf sichern“; das Banner ersetzt den Pfeil am Ziel und steht an der Maus, wenn darüber kein Platz ist (`goalTask`, `goalBanner` in `goal-pick.js`; `test/goal-banner.test.ts`).
- Bene 01.01.2027: Wer im Erobern-Modus angegriffen wird, unterbricht, stellt den Angreifer und geht danach zum ursprünglichen Ziel zurück (`strikeBack` in `sim.js`; Ziel bleibt in `u.to`, solange gilt der normale Kampf). Kein Grundwert und keine Tabelle konnten das ausdrücken, deshalb Code-Logik; sie ersetzt „verfolgt niemanden“. Von der KI gewählt: nur die getroffene Einheit selbst, nicht die ganze Welle; Abbruch nach 8 s ohne Treffer, bei mehr als 1500 Abstand (Artillerie, K2-Volga), wenn der Angreifer unsichtbar ist oder die Waffe ihn nicht treffen kann.
- Geprüfte unangenehme Fälle dazu (`test/erobern-angriff.test.ts`): Angreifer weiter weg als die eigene Reichweite; Angreifer, den die Waffe nicht treffen kann (Luft) oder der zu weit steht; das Ziel wird während des Kampfes von der eigenen Seite eingenommen.
- Bene 31.12.2026: Häuserblöcke statt einzelner Wohnhäuser; Fahrzeuge erobern wie Soldaten (die Streife der Panzer auf der Straße ist verworfen). Von der KI gewählt: die Einteilung (Abstände, höchstens 8 Häuser), der Befehl endet für alle, sobald der Block genommen ist. Geprüft: `test/erobern-block.test.ts`, `test/vehicles-capture.test.ts`.
- Bene 30.12.2026: „Erobern“ befehligt Einheiten auch, ein normales Haus einzunehmen. Von der KI gewählt: Häuser tragen keinen Pfeil (über hundert auf dem Feld), der Pfeil erscheint erst unter dem Mauszeiger; das Infofenster zeigt Punkte je 20 s und Einnahmezeit. Geprüft (`test/strategie-halten-zentrum.test.ts`): eigenes Haus ist kein Ziel, ein Haus, das es nicht gibt, auch nicht; nach dem Einnehmen sind die Einheiten wieder Neutral.
- Bene 28.12.2026: Name, welche Ziele es gibt, danach zurück in den Standard, Abwurf schon vor der Landung, Auswahl im Feld und auf der Minikarte. Bei der Wahl keine Schrift über dem Feld: Die Gebäude leuchten, darüber wippt ein kleiner Pfeil; Einzelheiten zum Ziel stehen beim Darüberfahren im Infofenster.
- Von der KI gewählt: Ohne Auswahl gilt das Ziel für neue Einheiten, bis es eingenommen ist. Lufteinheiten fliegen als Begleitschutz mit und nehmen nichts ein. Leuchten in Gelb, Esc oder Rechtsklick bricht ab.
- Geprüfte unangenehme Fälle (`test/strategie-halten-zentrum.test.ts`): Der Befehl für einen alten Abwurf gilt nicht für den nächsten; schwere Fahrzeuge und Biker bleiben auf dem Weg nicht hängen; verliert die Seite das Ziel vor dem Einnehmen oder nimmt es der Gegner, endet der Befehl nicht falsch.
- Bekannte Grenze: Um ein Haus passen nur einige schwere Fahrzeuge, bei zehn zugleich kreisen die letzten davor, bis es eingenommen ist.
