# Radaraufklärung verrät den VIP  (Datei: docs/features/radar-vip.md)

## Zweck
Der VIP entscheidet viel, war aber im Nebel kaum zu finden. Wer ihn mit der Radaraufklärung trifft, weiß jetzt sofort, wo er ist, und der Besitzer weiß, dass er handeln muss.

## Werte
- Kreis und Dauer der Radaraufklärung unverändert: 50 m, 30 s, 40.000 $ (Blatt `taktik-radaraufklaerung.md`).
- Gefunden wird der gegnerische VIP im Freien, im Wagen und im Haus, solange er im Kreis ist (`public/vip-scan.js`, liest nur). Gilt im neuen Classic.

## Spielertext
„Gegnerischer Ölbaron entdeckt“ für den Aufklärer, „Dein Präsident wurde aufgedeckt“ für den Besitzer, je mit eigenem Ton; Deutsch und Englisch in `public/alerts.js`. Die Karte des Schlags nennt den VIP (`public/tac-new-text.js`).

## Stark und schwach gegen
Stark gegen einen VIP, der lange im selben Versteck bleibt. Schwach, wenn der Besitzer ihn nach der Warnung verlegt oder schützt.

## Entscheidungen
- Bene 01.01.2027: Ausrufezeichen über seiner Position, Signalton, der Gegner erfährt es auch.
- Von der KI gewählt: Zeichen beim Aufklärer gelb, beim Besitzer rot; eine Meldung je Radar und VIP; Klick auf die Meldung führt die Kamera hin; Töne berechnet; im 2 gegen 2 wird nur der Besitzer gewarnt.
- Geprüfte unangenehme Fälle (`test/vip-scan.test.ts`): er läuft erst während des Radars in den Kreis; er sitzt im Wagen oder Haus; er stirbt, während das Zeichen steht.
