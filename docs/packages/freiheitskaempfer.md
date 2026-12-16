# Paket: 5. Fraktion Freiheitskämpfer

**Problem:** Es gibt vier Fraktionen; eine fünfte (Widerstand) fehlt, ebenso Wracks, die man weiterverwenden kann.
**Intent:** Neue Spielweise: billig kaufen, Schlachtfeld-Schrott zurückholen.
**Goal:** Fraktion wählbar, 10 % Rabatt (Geld + Chips, nicht Öl), Pionier repariert Wracks (auch gegnerische), Fahrzeuge explodieren nicht mehr.

## Plan / Stand
1. Fraktion `freedom`, Logo (Faust im offenen Ring), Texte — erledigt
2. Rabatt `unitPrice`/`unitChips` in rt, Hotbar, game — erledigt
3. Pionier `pio` (Karte, Waffe, Modell mit Schweißbrenner und Helm) — erledigt
4. Wracks 60 s, kein Explosionseffekt, Reparatur, Wiederbelebung 80 %/80 %, 60 s, Verschwinden — erledigt (`test/freiheitskaempfer.test.ts`)
5. Flickwerk-Look `model-improv.js` — erledigt (Screenshot geprüft)

## DoD
- `npx vitest run` grün; Screenshots: Wahlbildschirm, wiederbelebter Kampfpanzer.
- Offen: Wrack-Look „neu“ (bisher vorhandenes verbranntes Modell), Pionier-Ikone Platzhalter, Bot nutzt Fraktion nicht gezielt.
