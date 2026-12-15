# Mikrochips — zweite Ressource für Tier II und III

## Problem · Intent · Goal

- **Problem:** Die Chipfabrik (150.000) hat keine Funktion, die Chips-Anzeige ist ein Platzhalter. Tier-II- und Tier-III-Einheiten kosten nur Geld.
- **Intent:** Chips sind eine zweite, knappere Ressource. Wer Kampfpanzer, Mosquito, Cobra oder Mastodon in die Dauerbestellung setzen will, braucht zusätzlich Chips. Die Fabrik wird so zur Frühentscheidung.
- **Goal:** Chips fließen aus der Fabrik (4 Stufen), werden beim Bestellen einmal abgebucht (90 % zurück beim Abbestellen), und ein Messlauf belegt die Zeiten bis zur ersten Einheit und zum vollen Plan.

## Zahlen (Ben 16.12.2026: „so übernehmen“)

| Was | Wert |
|---|---|
| Start | 0 Chips |
| Chipfabrik | Bau 150.000 (0,75 Chips/s), Stufe 2: 100.000 (1,5/s), Stufe 3: 200.000 (2,625/s), Stufe 4: 400.000 (4,5/s). Raten = 75 % des ersten Vorschlags (1 / 2 / 3,5 / 6), Ben 16.12.2026 |
| Kampfpanzer / Mosquito | 40 Chips |
| Cobra | 50 Chips |
| Mastodon | 125 Chips |
| Tier I | keine Chips |
| Abbestellen | 90 % der Chips zurück |

Herleitung: Preis in Geld ÷ 12.500, auf 5 gerundet. Ein voller Plan (30 Plätze, nur Mastodon) braucht höchstens etwa 750 Chips; deshalb endet die Produktion bei 6/s.

## Plan

1. Regeln: `RT.chipRate`, `RT.chipCost`, `b.chips`, `b.chipLv`, Abbuchen beim Bestellen, Produktion im Zahlschritt, Aktion `upgrade {key:"chip"}`, Fehlercode `chips`.
2. Karten: `CHIP_PRICE` und `chipPrice()` in `rt-cards.js`.
3. Bot: baut die Fabrik und bestellt Tier II/III nur mit Chips.
4. Tests, dann Messlauf (`tools/chips-messlauf.mjs`).
5. Oberfläche (eigener Schritt): Chips-Zähler, Preis auf der Karte, Fabrik-Fenster mit Upgrade, gesperrte Karte ohne Chips.

## Stand (16.12.2026)

- [x] 1 Regeln (`rt.js`) · [x] 2 Karten (`rt-cards.js`) · [x] 3 Bot (baut Fabrik, kauft Tier II/III nur mit Chips) · [x] 4 Tests (`test/chips.test.ts`, 328/328) und Messlauf · [x] 5 Oberfläche: Chip-Preis auf der Karte und im Hover-Fenster, gesperrte Karte, Fabrik-Fenster mit Ausbau, eigenes Chip-Symbol im Öl-Modul (Screenshot im Browser geprüft), Test-Cheat gibt zusätzlich 500 Chips
- VERSION 190. Nicht gepusht. Nicht geprüft: Mehrspieler, Bot-Partie über mehrere Minuten, Spiel auf dem Handy.

## Messlauf (`node tools/chips-messlauf.mjs`, echte Regeln aus `rt.js`, kein Kampf)

**1. Nur Chips (Geld unbegrenzt), Sekunden ab fertiger Fabrik**

| Ziel | Chips | Stufe 1 | Stufe 2 | Stufe 3 | Stufe 4 |
|---|---|---|---|---|---|
| 1 Kampfpanzer (gespielt) | 40 | 55 s | 28 s | 17 s | 10 s |
| 1 Mastodon (gespielt) | 125 | 168 s | 85 s | 49 s | 29 s |
| Plan B: 8 Tier II + 1 Mastodon (gerechnet) | 465 | 620 s | 310 s | 177 s | 103 s |
| Plan A: 6 Mastodon (gerechnet) | 750 | 1000 s | 500 s | 286 s | 167 s |

**2. Echte Wirtschaft (250.000 Start, 1.500 $/s; Arbeiter, Fabrik, Ausbau bis Stufe, dann die Karte)**

| Ziel | Arbeiter | Stufe | erste Bestellung | Chips lagen bereit ab | wartet auf |
|---|---|---|---|---|---|
| Kampfpanzer | 10 | 1 | 133 s | 96 s | Geld |
| Kampfpanzer | 10 | 4 | 261 s | 165 s | Geld |
| Mastodon | 10 | 1 | 328 s | 209 s | Geld |
| Mastodon | 10 | 4 | 455 s | 165 s | Geld |
| Kampfpanzer | 0 | 1 | 287 s | 59 s | Geld |

(Alle 16 Läufe: in jedem Lauf fehlte zuletzt das Geld, nie die Chips. Vollständige Tabelle beim erneuten Lauf des Skripts.)

**Befund:** Mit den übernommenen Zahlen sind die Chips in der ersten Hälfte des Spiels kein Engpass: Das Geld für die Karte fehlt immer länger als die Chips. Chips bremsen erst bei starker Wirtschaft (rund 20.000 $/s mit 50 Arbeitern: ein Plan mit 6 Mastodon kostet etwa 9,4 Mio. = 440 s Einkommen, die Chips brauchen auf Stufe 1 aber 1000 s, auf Stufe 2 500 s, auf Stufe 3 286 s, auf Stufe 4 167 s, also nur auf Stufe 3 und 4 weniger als das Geld). Stufe 3 und 4 (600.000 zusammen) lohnen sich damit vor allem zum schnellen Auffüllen nach Verlusten. Messlauf nach der Umstellung auf 75 % wiederholt (alle 16 Läufe: zuletzt fehlte nie die Chip-Zahl, sondern das Geld).

## DoD

- `npx vitest run` grün, Messlauf-Tabelle im Paket, Oberfläche per Screenshot geprüft, VERSION erhöht, Bene informiert vor dem Push (Regeländerung).
