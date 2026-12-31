# Wertquellen (erzeugt, nicht von Hand ändern)

Erzeugt von `node tools/wertquellen.mjs` aus dem Code. Ein Test (`test/wertquellen.test.ts`) schlägt an, wenn diese Datei nicht mehr zum Code passt. Kommt eine Quelle für einen Wert dazu, erscheint sie hier und die Stapelung (Reihenfolge, Obergrenze) wird geprüft (`neue-mechanik.md`, Punkt 4).

Reihenfolge, in der `statsFor` (public/sim.js) die Quellen auf einen Wert anwendet: Grundwerte (UNITS, WEAPONS) → Fraktions-Tempo → Fraktions-Reichweite → Rekruten → Befestigungsstufe → Dach/Garnison (Reichweite) → Napalm → Forschung (Tabelle unten).

## Fraktion (facMods, Abweichung vom Standard)

| Fraktion | Abweichungen |
|---|---|
| aegis | chipMul: 0.5 |
| cartel | noWorkers: 1, income: 2000 |
| aurora | sat: 0.5, gnss: 0.5 |
| krasny | noChips: 1, oil: 1, oilMax: 7, noIncome: 1, workerOil: 0.02, oilSell: 20 |
| freedom | startWorkers: 2 |

## Forschung (RSTAT: Einheit oder Karte → Forschung → Wirkung)

`s` = Tempo plus, `sm` = Tempo mal, `r` = Reichweite plus, `dm` = Schaden mal, `cdm` = Wartezeit mal, `set` = setzt Werte.

| Einheit/Karte | Forschung | Wirkung |
|---|---|---|
| ak | combat | r: 100, s: 10 |
| gue | combat | r: 100, s: 10 |
| gue | volk | sm: 1.1 |
| gue | drill | sm: 1.1, cdm: 0.8695652173913044 |
| gur | combat | r: 100, s: 10 |
| gur | kav | sm: 1.1 |
| uzi | diy | cdm: 0.8333333333333334 |
| nar | killer | set: {"d":15,"cd":0.25}, r: 100 |
| jav | javblock | dm: 1.25, r: 150 |
| zar | walze | sm: 1.1 |
| btr | walze | sm: 1.1 |
| lob | thermo | set: {"splash":0.8,"blast":130} |
| lob | walze | sm: 1.1 |
| bab | walze | sm: 1.1 |
| smu | fracht | s: 10 |
| rsn | schule | r: 100, dm: 1.2 |
| mol | volk | sm: 1.1 |
| rkt | volk | sm: 1.1 |
| pkr | koenige | dm: 1.1 |
| plz | koenige | dm: 1.1 |
| eli | speznas | set: {"salvo":4} |
| snk | speznas | set: {"cd":4.5} |

## Befestigungsstufe (FORT_LV, Faktoren auf Leben, Schaden, Reichweite, Wartezeit)

| Stufe | Faktoren |
|---|---|
| 1 | hp: 1, d: 1, r: 1, cd: 1 |
| 2 | hp: 1.35, d: 1.2, r: 1.08, cd: 1 |
| 3 | hp: 1.8, d: 1.45, r: 1.16, cd: 0.9 |

## Feste Werte je Stufe (FORT_STATS: ersetzen Schaden und Reichweite aus den Faktoren)

| Stellung | Stufe | Werte |
|---|---|---|
| mg | 2 | d: 20, r: 1000 |
| mg | 3 | d: 23, r: 1075, cd: 0.1094 |
| pak | 2 | d: 350, r: 1200 |
| pak | 3 | d: 420, r: 1290 |
| flak | 2 | d: 40, r: 1300, cd: 0.2 |
| flak | 3 | d: 50, r: 1400, cd: 0.2 |
