# Paket: Stadtpunkte in der oberen Leiste (17.12.2026)

**Problem:** Wer die Stadt hält, bekommt Punkte (1 pro Sekunde, `RT.townRate`, `b.town`), aber das war während der Runde nirgends zu sehen; erst die Auswertung am Ende zeigte sie. Dafür stand in der oberen Leiste die „Vorderste Einheit" (Prozent), die Ben nicht braucht.
**Intent:** Der Spieler soll in der Runde sehen, dass die Stadt Punkte bringt, und von wem.
**Goal:** Obere Leiste zeigt „STADT 7 : 0"; die Zahl des Halters glüht; jeder verdiente Punkt steigt als „+1" auf; die Zeile „Vorderste Einheit" ist weg.

## Umsetzung

- `console-view.js` `scoreModel`: statt `half/onMe/onFoe` jetzt `town`, `townTip`, `tMe`, `tFoe` (abgerundet) und `hold` (`me` / `foe` / leer).
- `console.js`: Zeile `#scTown` (Zahlen `#scTMe`, `#scTFoe`), je ein „+1" als `<i class="plus">` bei jedem neuen ganzen Punkt (nur Zuwächse bis 5, kein Sprung beim Laden).
- `console.css`: Animationen `scHold` (Glühen) und `scPlus` (Aufsteigen); bei `prefers-reduced-motion` nur ein fester Schein.
- `game.js`: übergibt `town` (Kopie von `b.town`) und `holder` statt `front`.
- Test: `test/rt.test.ts` (scoreModel mit Stadtpunkten und Halter).
- Regel unverändert: Beim Zeitlimit gewinnen die höheren Stadtpunkte (`rt.js`), danach Frontlinie, danach Stärke.

## Live geprüft

Bot-Match, 6 eigene Soldaten im Stadtband: Leiste „STADT 7 : 0", `data-hold=me`, Animation `scHold` aktiv, „+1" mit `scPlus` und fallender Deckkraft gemessen; kein Element `#scHalfL` mehr.
