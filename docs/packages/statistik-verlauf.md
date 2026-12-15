# Statistik am Spielende neu: Verlauf als Graphen

## Problem · Intent · Goal

- **Problem:** Die Seite am Ende eines Spiels zeigt nur Endsummen (Tabelle und Balken). Wer wann wie viele Einheiten, wie viel Geld, Öl, Chips oder Arbeiter hatte, lässt sich nicht nachvollziehen.
- **Intent:** Man soll nach dem Spiel den Verlauf beider Seiten über die Zeit sehen und verstehen, wo das Spiel gekippt ist.
- **Goal:** Die Endseite hat einen Reiter „Verlauf“ mit Liniendiagrammen für die Kernzahlen beider Seiten, mit Filtern (Spieler, Zeitraum, Bereich, Tier) und gemeinsamem Fadenkreuz mit Werten; der bisherige Inhalt bleibt als Reiter „Zahlen“.

## Daten

Die Simulation selbst zeichnet auf (`b.series`, alle 5 s = 300 Ticks, `RT.sampleTicks`, in `rtStep`), damit Neuaufbau und Spielstand-Kopien (`structuredClone`) dieselben Werte liefern. Je Probe und Seite:

| Schlüssel | Bedeutung |
|---|---|
| `field` | lebende bewegliche Einheiten nach Tier [I, II, III] |
| `town` | davon im Stadtband [I, II, III] |
| `power` | Kampfkraft (`strength().total`) |
| `townPts` | gesammelte Stadtpunkte |
| `money`, `inc` | Geld und Einnahmen pro Sekunde |
| `oil`, `chips` | Lagerbestand |
| `workers` | Arbeiter |
| `kills`, `lost` | Abschüsse und Verluste (kumuliert) |

## Plan

1. `rt.js`: Probe `sample(b)` und `b.series`; Test (wächst im 5-s-Takt, gleich nach Neuaufbau).
2. `match-series.js`: macht daraus je Kennzahl zwei Reihen (ich, Gegner) mit Zeit in Sekunden; Filterfunktionen (Zeitraum, Tier).
3. `stats-charts.js`: SVG-Liniendiagramme (Treppen für Zählwerte, Linien für Mengen), Achsen, gemeinsames Fadenkreuz mit Werten.
4. `stats-view.js` und `stats-view.css`: Reiter Verlauf/Zahlen, Filterleiste, Diagramm-Raster, Vergrößern je Diagramm.
5. Test, Screenshot im Browser (1600×900), Push nur auf Bens Wort.

## Stand

- [x] 1 Probe in `rt.js` · [x] 2+3 `stats-charts.js` (Reihen, Filter, SVG, Fadenkreuz) · [x] 4 Reiter in `stats-view.js`/`.css` · [x] 5 Test `test/series.test.ts`, Screenshot geprüft (Bot gegen Bot, 4 min, Filter Ich/Stufe I/Bereich)
- 17.12. Erweiterung (VERSION 192): Abschüsse, Verluste, Schaden/min, Geld ausgegeben/min, Bestellung gefüllt, Abschüsse je 100.000 $, Anteil der Armee in der Stadt, Einheiten-Mix je Seite, Streifen „Stadt gehalten“, Ereignis-Marken (`b.events`, Wrapper um `rtApply`), Wendepunkte der Kampfkraft.

## DoD

- `npx vitest run` grün, echter Screenshot der Endseite geprüft, VERSION erhöht (Regelzustand bekommt `series`), Bene vor dem Push informiert.
