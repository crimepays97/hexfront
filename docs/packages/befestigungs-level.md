# Befestigungs-Level, Forschungs-Reiter, Chips verkaufen

**Problem:** Befestigungen bleiben im Spiel gleich stark; das Forschungsfenster ist eine lange Liste; Chips lassen sich nicht zu Geld machen.
**Intent:** Forschung soll Befestigungen sichtbar und spürbar verbessern; Forschung übersichtlich sortiert; Chips wie Öl verkaufbar.
**Goal:** Reiter Hinterhof / Einheiten / Befestigung / Taktik (leer); zwei Forschungen `fort2` (600.000) und `fort3` (1.200.000, braucht `fort2`) heben alle eigenen Mörser, MG-Nester und Panzerabwehr (stehende und spätere, Boden und Dach) auf Stufe 2 / 3; Platzierpreis bleibt gleich; Chipfabrik-Fenster verkauft Chips (100 = 10.000 $).

## Werte (`FORT_LV` in `sim.js`)
| Stufe | HP | Schaden | Reichweite | Feuerpause |
|---|---|---|---|---|
| 1 | 1,00 | 1,00 | 1,00 | 1,00 |
| 2 | 1,35 | 1,20 | 1,08 | 1,00 |
| 3 | 1,80 | 1,45 | 1,16 | 0,90 |

HP werden einmal je Stufenwechsel angepasst (`fortLevels` in `rt.js`, Verhältnis der Stufen). Das Start-Nest `mgx` und Barrikaden sind nicht betroffen.

## Modelle (`model-fortlv.js`)
- Stufe 2: Boden Betonblock-Fächer, Dach Stahl-Eckplatten; Stahlschild mit Teamstreifen.
- Stufe 3: höhere Blöcke, größeres Schild, Tarndach auf vier Stangen (nicht Haubitze), Funkmast mit Teamlicht.
- Auswahl über `skinOf` (`roof`, `L2`, `L3`, `roofL3`), Ansicht `/model-view.html?k=mg,pak,mor&s=roofL3`.

## Chips
`sell {n, res:"chips"}`, `RT.chipPrice` 100; Knöpfe im Chipfabrik-Fenster.

## Stand
Gebaut und getestet (386 Tests). Werte nicht ausbalanciert (Annahme, Ben 17.12.2026: „guck selber, was balanced ist“).
