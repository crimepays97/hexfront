# Radaraufklärung  (Datei: docs/features/taktik-radaraufklaerung.md)

## Zweck
Zeigt für kurze Zeit, was in einem großen Gebiet unter dem Kriegsnebel steht, vor einem Angriff oder einem anderen Schlag.

## Werte
- 40.000 $, Abklingzeit 60 s, alle Fraktionen, einer der zwei gewählten Schläge (`TAC_NEW.recon` in `public/tac-new.js`).
- Radius 1700 Einheiten (50 m), 30 s, auch hinter Häusern. Der große Funkturm deckt dauerhaft etwa die halbe Stadt auf, muss aber gehalten werden.

- **VIP (Bene 01.01.2027):** Steht der gegnerische VIP im Kreis, im Freien, im Wagen oder in einem Haus, erscheint über ihm ein Ausrufezeichen, dazu Signalton und Meldung. Sein Besitzer bekommt eine eigene Meldung mit Warnton und sieht das Zeichen auch. Es folgt ihm und bleibt, solange er im Kreis und das Radar an ist. Nur lesen, kein neuer Zustand (`public/vip-scan.js`).

## Spielertext
Name, Beschreibung und Zahlen Deutsch und Englisch in `public/tac-new-text.js`, erzeugt aus den Spielwerten (Auswahl vor dem Match, Kartenfenster, Vorführraum, Kommandozentrale).

## Stark und schwach gegen
Stark gegen versteckte Artillerie, Scharfschützen und Anmarsch im Nebel. Kein Schaden, belegt aber einen der zwei Plätze; wer den Funkturm hält, braucht sie weniger.

## Entscheidungen
- Bene 01.01.2027: für alle, 30 s, Radius 1500; am selben Tag auf 50 m (1700) erhöht.
- Von der KI gewählt: Preis, Abklingzeit, der Gegner bekommt keinen Hinweis (außer sein VIP wird aufgedeckt, Bene), grüne Radarscheibe als Bild; nicht im Duell-Simulator (dort gibt es keinen Nebel).
- Von der KI gewählt: Bots und das Los bei fehlender Bestätigung nehmen nur die vier alten Schläge; die Lagekarte „Drittes“ kann auch die neuen geben.
- Von der KI gewählt: Das Ausrufezeichen ist beim Aufklärer gelb und beim Besitzer rot; je Radar und VIP nur eine Meldung; beide Töne berechnet; ein VIP in der Basis zählt auch.
- Geprüfte unangenehme Fälle zum VIP (`test/vip-scan.test.ts`): er läuft erst während des Radars in den Kreis; er sitzt im Wagen oder Haus statt als Einheit auf dem Feld; er stirbt, während das Zeichen steht.
- Geprüfte unangenehme Fälle (`test/tac-new.test.ts`): nur die eigene Seite sieht mehr, nach 30 s ist alles wieder verdeckt, Sicht hinter Häusern.
