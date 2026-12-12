# Paket: Grosser runder Holo-Tisch mit eingebauten Tablets

## PIG
- **Problem:** Die beiden Spieler sitzen an einem kleinen Modul mit freistehenden Tablets; das passt nicht zum Vorbild (Ratssaal-Tisch aus Clone Wars) und die Tasten haetten am Tablet-Koerper zu wenig Platz.
- **Intent:** Der Raum wirkt wie ein Kommandotisch: ein grosser runder Tisch bildet das Schlachtfeld ab, die Spieler stehen sich am Rand gegenueber, jeder hat sein Tablet fest im Tischrand.
- **Goal:** Screenshot 1600x900 zeigt einen grossen dunklen runden Tisch mit gezacktem/geriffeltem Ring und leuchtender Flaeche, das Holo-Feld schwebt in der Mitte darueber, beide Tablets sitzen in Aussparungen am Rand (eigenes unten, Gegner oben), Geld-Anzeige und Tasten liegen auf dem Rand vor dem eigenen Tablet. e2e bleibt gruen.

## Entscheidungen von Ben (12.12.2026)
1. Tisch **rund wie im Bild**, das rechteckige Feld schwebt darueber.
2. Spieler **gegenueber am Rand**, Feld dazwischen.
3. Geld-Anzeige und Tasten (Bereit, Tempo, Rueckgaengig, Neues Spiel) **in den Tischrand** vor dem Tablet. Ersetzt die Pultschraege aus `tablet-ui-neuordnung.md` 5.1/9.2 (Paket A2); die Zustandslogik aus `public/instruments.js` bleibt.
4. Optik: dunkles Metall, mehrere konzentrische Ringe, gezackter Aussenrand, blau leuchtende Flaeche und Ringkante, kleine Leuchtfelder am Rand (Referenzbild screenrant, Clone Wars Ratstisch).

## Plan
1. Tischkoerper in `public/render3d.js` (nur dieses Paket aendert die Datei): Zylinderringe, Zahnkranz, leuchtende Platte, Rand-Leuchtfelder; Platz fuer die Plattform-Dimension (Radius gross genug, dass das Feld mit Rand hineinpasst, Annahme Durchmesser = ca. 1,6 x Felddiagonale; am Screenshot nachstellen).
2. Hologramm-Modul (Saeule, Arme, Glow) entfernen oder in den Tisch umwandeln; Feld schwebt ueber der Mitte, Glow darunter bleibt.
3. Tablets: `TG` (nah) und `TG2` (fern) in Aussparungen am Rand gegenueber; Ausrichtung auf die Mitte.
4. Kamera `fitWide`/`fitFlat` auf den neuen Umriss; Hover-Zoom bleibt.
5. Rand-Instrumente: Geld-Anzeige (`drawSegments`) und vier Tasten mit Raycast (`pickKey`), danach Verdrahtung in `game.js` (Paket A9).
6. Abnahme: Screenshots 1600x900, 1100x900, 390x844, e2e, Vergleich mit Referenzbild.

## Stand
- 12.12.2026: Entscheidungen eingeholt, Plan geschrieben, Bau steht aus (wartet auf gruenen e2e).

## DoD
- [ ] Screenshot gegen Referenzbild abgenommen
- [ ] e2e gruen, vitest gruen
- [ ] Tasten klickbar (Raycast), Geld-Anzeige liest `view.sup`
