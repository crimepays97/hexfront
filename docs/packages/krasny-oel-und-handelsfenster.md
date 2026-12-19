# Krasny nur Öl, Handelsfenster, Arbeiterbild

**Problem:** Krasny Vektor lebte von Geld pro Sekunde wie alle; die Eigenschaften „+25 % Ölverbrauch" und „Arbeiter 250 $/s" sind sinnlos, seit jede Fraktion ein eigenes Einheiten-Set hat. Die Fenster von Ölbohrturm und Chipfabrik waren winzig (300 px, zwei Knöpfe). Die Arbeiter-Karte zeigte noch die alte Blockfigur.
**Intent:** Krasny soll rein vom Öl leben (Ben 19.12.2026). Die Handelsfenster sollen manuell steuerbar und verständlich sein.
**Goal:** Krasny hat 0 $/s, Arbeiter +2 % Öl (addiert, höchstens +100 %), Öl 20-fach wert (V500 kurz 25, V502 zurück auf 20), Fahrzeuge +50 % Ölverbrauch direkt auf der Einheit. Ein gemeinsames Fenster für Öl und Chips mit Prozent-Umschalter und Erlös-Vorschau. Arbeiterkarte zeigt den gelenkigen Hofarbeiter.

## Plan und Stand
1. Regeln: `factions.js` (`noIncome`, `workerOil`, `oilSell`; `pay` und `fuel` als Fraktionswerte entfernt), `rt.js` (`oilMul`, `oilRate`, `oilPriceOf`, `rate`, `workerYield`), `rt-bot.js` (Arbeiter-Rechnung), Texte in Fraktionskarte, `units-menu.js`, `card-tip.js`, `yard.js`. **Fertig.**
2. Fahrzeuge: `sim.js` Krasny-Einheiten mit Öl: vol 3,75, vos 3, tgr 1,5, btr 1,5, bab 3, zar 2,25, lob 3,75 (Flamme 0,75). **Fertig.**
3. Fenster: `trade-win.js` + `trade.css`, Prozent 25/50/75/100, Rechenzeile „Menge × Preis = Erlös", Ausbau mit „alt → neu". Vorbilder (2 Recherche-Agenten, nur Suchtreffer-Auszüge): Offworld, Anno 1800, EVE, AdVenture Capitalist, Timberborn. Entwurf 1 → Bewertung (Auswahl nicht sichtbar, Zonen kaum getrennt, Text zu klein, Fenster zu hoch) → Entwurf 2. **Fertig.**
4. Arbeiterkarte: `buildCardWorker()` in `yard-crew.js`. **Fertig.**

## Messungen
- `npx vitest run --exclude ".claude/**" --exclude "node_modules/**"`: 660 von 660.
- Echtes Spiel (Krasny gegen Bot, Port 8853): 50 % von 228 Öl = 112 Öl → +56.000 $ (500 $ je Öl); Geld pro Sekunde 0.

## Offen
- Gazprom-Forschung (Geld pro Sekunde je Turmstufe) bleibt bisher bestehen: Entscheidung Ben.
- Bot-Verhalten für Krasny ohne Geldeinkommen nur durch Regel gedeckt, nicht im Dauerlauf gemessen.


## Nachtrag 19.12.2026 (V502)
Die Gazprom-Forschung ist weg: Krasny bekommt +800 $/s je Stufe des Ölbohrturms als feste Eigenschaft (`oilMoney` in `factions.js`, gerechnet in `rt.js` `rate`). Die Ölwalze braucht jetzt nur noch OPEC. Alte Aufzeichnungen, in denen Gazprom erforscht wurde, laufen nicht mehr deterministisch.
