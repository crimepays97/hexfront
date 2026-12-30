# Paket: Hauspunkte und Zielpunktzahl

## Problem · Intent · Goal
Jedes Haus zählt gleich viel, und die Zielpunktzahl ist eine feste Zahl je Modus. Ben will, dass größere Häuser mehr lohnen und das Ziel zur Karte passt. Kleines Haus 1, großes 2, Industrie 3; Ziel = Summe aller Häuser mal 40, gerundet.

## Plan
1. Wert je Haus und Ziel je Match in `public/houses.js` rechnen.
2. Auszahlung, Anzeige-Texte und Tests umstellen.
3. Als V762 auf das Testsystem.

## Stand
- 30.12.2026 gebaut. Zahlen (Startwert 1): „Außenposten“ 72 kleine, 62 große, 6 Industrie, Ziel 8.500. Classic 231 / 39 / 0, Ziel 12.500. Endlos 76 / 20 / 0, Ziel 4.500. 2 gegen 2 109 / 13 / 0, Ziel 5.500.
- Von der KI gewählt: „groß“ ab 3 Stockwerken, Rundung auf 500, Bonus und K.O. zählen weiter die Anzahl.

## DoD
Vollsuite grün, auf dem Testsystem. Offen: Spieldauer nicht durchgespielt; im Spiel sieht man den Wert eines Hauses nicht.
