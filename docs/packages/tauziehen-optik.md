# Paket: Tauziehen – die Optik der Schlacht

Stufe klein (reine Darstellung, nur Testsystem-Modus). Nur `public/tug-scene.js` und `public/tug-look-fx.js`.

## Problem, Absicht, Ziel
- **Problem:** Man sieht im Tauziehen nicht auf einen Blick, wer vorne liegt, wo getroffen wird, wie es dem Haus geht und was eine Ausbaustufe bringt.
- **Absicht:** Die Schlacht liest sich ohne Zahlen (Zielbild von Ben bestätigt, 31.12.2026).
- **Ziel:** Front, Teamfarbe, Treffer, Tode, Wracks, Hausschaden und vier Ausbaustufen in drei Richtungen sind im Bild, ohne den Spielstand anzufassen.

## Stand (31.12.2026)
Gebaut und im lokalen Spiel angesehen (1600 × 900; Leistungsmodus auf 420 × 860):
- Boden in der Farbe des Halters, warm glühende Front: fast gerade, in der Mitte zwischen den je drei Vordersten, folgt träge (höchstens 220 Einheiten je Sekunde; vorher zackig je Querstreifen, Ben 31.12.2026).
- Weiches Teamlicht unter jeder Einheit (folgt der Option für das Licht am Boden).
- Treffer-Funken, Staub bei Toten, Feuerball bei Fahrzeugen; Krater, brennende und rauchende Wracks.
- Das Haus raucht unter 70 %, brennt unter 45 %, stark unter 20 %.
- Festung je `b.tug.keep[team]` (Bollwerk, Geschützkrone, Funkenwerk, Gerüst beim Bau, Versiegeln). Geprüft mit von Hand gesetztem Zustand (auch Gerüst bei Stufe 1, Salve, Blitze). Eigenes Licht wird mit dem Tag abgedunkelt.

## Offen
- Auf `staging` gibt es `b.tug.keep` noch nicht: ohne das Feld wird keine Festung gezeichnet.
- Die Anzeige liest `level`, `dir`, `done` (Tick, an dem der Bau endet), `seal`, `stun`, `next` und `aim` wie auf dem Zweig mit den Ausbaustufen (noch in Arbeit). Ändern sich die Namen, muss die Anzeige mit. Die Ziele der Blitze rechnet sie selbst nach (nächste Gegner).
- Der Mauerbrecher hat kein eigenes Modell.
- Lange Bahn: Front und Schlacht angesehen, die Ausbaustufen dort noch nicht.
- Bildzeit nicht gemessen (kein Belastungstest).

## Abnahme
- [x] 86 Tests der Tauziehen- und Zählerdateien grün (`npx vitest run test/tug*.test.ts test/spezialfall-budget.test.ts`, ohne `tug-room`). Nach den letzten Korrekturen 48 Tests in 4 Dateien (samt `tug-room`) erneut grün.
- [x] Zweiter Blick auf den Code durch einen Unbeteiligten: kein Absturz, kein Schreiben in den Spielstand; drei Funde behoben (Rest der alten Partie bei Revanche, neue Vektoren je Bild, zappelnde Blitze in der Pause).
- [ ] Ben sieht es auf dem Testsystem an.

## Kosten
Prüfdurchsicht: 140.596 Token, 55 s. Bau: nicht gemessen.
