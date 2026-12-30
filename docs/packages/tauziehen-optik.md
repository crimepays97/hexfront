# Paket: Tauziehen – die Optik der Schlacht

Stufe klein (reine Darstellung, nur Testsystem-Modus). Nur `public/tug-scene.js` und `public/tug-look-fx.js`.

## Problem, Absicht, Ziel
- **Problem:** Man sieht im Tauziehen nicht auf einen Blick, wer vorne liegt, wo getroffen wird, wie es dem Haus geht und was eine Ausbaustufe bringt.
- **Absicht:** Die Schlacht liest sich ohne Zahlen (Zielbild von Ben bestätigt, 31.12.2026).
- **Ziel:** Front, Teamfarbe, Treffer, Tode, Wracks, Hausschaden und vier Ausbaustufen in drei Richtungen sind im Bild, ohne den Spielstand anzufassen.

## Stand (31.12.2026)
Gebaut und im lokalen Spiel angesehen (1600 × 900; Leistungsmodus auf 420 × 860):
- Boden in der Farbe des Halters, warm glühende wandernde Front.
- Weiches Teamlicht unter jeder Einheit (folgt der Option für das Licht am Boden).
- Treffer-Funken, Staub bei Toten, Feuerball bei Fahrzeugen; Krater, brennende und rauchende Wracks.
- Das Haus raucht unter 70 %, brennt unter 45 %, stark unter 20 %.
- Festung je `b.tug.keep[team]` (Bollwerk, Geschützkrone, Funkenwerk, Gerüst beim Bau, Versiegeln). Geprüft mit von Hand gesetztem Zustand.

## Offen
- `b.tug.keep` gibt es in den Regeln noch nicht: ohne dieses Feld wird keine Festung gezeichnet.
- Annahmen über das Feld: `at` = Tick, ab dem die Stufe steht; `seal` und `stun` = bis-Tick; `next` = Tick des nächsten Schusses. Blitze und Salve werden an `next` abgelesen, die Ziele nach Abstand und Haufen nachgerechnet. Liefern die Regeln Ereignisse mit Zielen, sollten die Effekte darauf umgestellt werden.
- Das Modell des Mauerbrechers fehlt (die Einheit gibt es noch nicht).
- Lange Bahn: Die Effekte lesen Länge und Häuser aus der Partie (`b.w`, Haus-Einheiten); mit der langen Bahn noch nicht angesehen.
- Bildzeit nicht gemessen (kein Belastungstest).

## Abnahme
- [x] 86 Tests der Tauziehen- und Zählerdateien grün (`npx vitest run test/tug*.test.ts test/spezialfall-budget.test.ts`, ohne `tug-room`). Nach den letzten Korrekturen 48 Tests in 4 Dateien (samt `tug-room`) erneut grün.
- [x] Zweiter Blick auf den Code durch einen Unbeteiligten: kein Absturz, kein Schreiben in den Spielstand; drei Funde behoben (Rest der alten Partie bei Revanche, neue Vektoren je Bild, zappelnde Blitze in der Pause).
- [ ] Ben sieht es auf dem Testsystem an.

## Kosten
Prüfdurchsicht: 140.596 Token, 55 s. Bau: nicht gemessen.
