# Paket: Rebellen-Einheiten (Berittener Guerillero, Panzerfaust, Molotow-Werfer)

**Problem:** Die Rebellen haben außer Guerillero, Tunnelgräber, Pionier und Technical wenig Auswahl.
**Intent:** Drei weitere Einheiten (Ben 17.12.2026), damit jede Stufe der Rebellen etwas Eigenes hat.
**Goal:** `gur` (Tier II), `rkt` (Tier II), `mol` (Tier I) bestellbar nur mit Rebellen, Werte wie unten, `test/mounted.test.ts`, `panzerfaust.test.ts`, `molotov.test.ts` grün.

## Entscheidungen (Ben)
- `gur`: Guerillero auf Pferd, Tempo 110, Pferd 200 Leben wird zuerst getroffen, danach kämpft ein normaler Guerillero (100 Leben) weiter.
- `rkt` Panzerfaust: Tier II, wie der Javelin, 300 Schaden, Reichweite 900, 200.000 $.
- `mol` Molotow-Werfer: Tier I, Werte wie der Grenadier; im ganzen Splash-Bereich brennt 5 s ein Feuer, jede Einheit darin verliert 5 % ihres Maximallebens pro Sekunde, nicht stapelbar.

## Annahmen der KI (zu bestätigen)
- Alle drei gehören den Rebellen (Fraktion nicht genannt).
- `gur` 150.000 $, 3 Bestellplätze; Reiter-Anteil = 1/3 der Gesamtleben (100 von 300).
- `rkt` Feuerrate 8 s (wie Javelin), keine Chips; `mol` Preis 100.000 $ wie der Grenadier.
- Feuer trifft auch eigene Bodeneinheiten, Lufteinheiten nicht; Feuer ohne Bild.

## Stand
Regeln und Tests gebaut; Modelle `gur` (Pferd), `rkt`, `mol` von Hilfsagenten. Offen: Feuerbild am Boden, Spielgefühl auf dem Testsystem.
