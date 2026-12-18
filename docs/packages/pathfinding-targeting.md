# Paket: Pathfinding und Zielwahl (Target-Finding) aller Einheiten

Stand: 18.12.2026 · Zweig `pathfinding-targeting` (von `origin/staging` 94110a0) · Status: **GEBAUT auf `staging`-Zweig, Freigabe von Ben 18.12.2026, Messung siehe Abschnitt 11**

## 1. Problem · Intent · Goal

- **Problem:** Einheiten bewegen sich teils verwirrend. Die Hauswahl nutzt `houseReach = max(700, 2,5 × Reichweite)` statt einer klaren Sichtweite. Festhängende Einheiten (Panzer in der Stadt, Infanterie zwischen Häusern) werden erst nach 8 s befreit, und die Befreiung ist grob (ein Umweg 50° zur Seite). Gemessen: einzelne Zarewitsch, BTR und Biker kommen in 150 s gar nicht durch die Stadt.
- **Intent:** Jede Einheit soll nachvollziehbar handeln: Grundziel ist immer geradeaus hinter die gegnerische Linie; sie dreht nur ab, wenn etwas in ihrer **Sichtweite** liegt, und diese Sichtweite ist beim Anklicken sichtbar. Nie dauerhaft stuck.
- **Goal (prüfbar):** Die Messzahlen aus Abschnitt 5 erreichen die Messlatte; `npx vitest run` grün; Sichtweite beim Anklicken im Browser per Screenshot belegt; Simulation bleibt deterministisch (beide Browser rechnen gleich).

## 2. Bens Wortlaut (Soll)

1. Grundziel: immer geradeaus Richtung Gegner.
2. Häuser: Ziel nur, wenn in der **Sichtweite = Reichweite + 200**; nur uneingenommene oder gegnerische Häuser; Häuser verdecken einander **nicht**. Beispiel: Freies Haus ganz rechts außerhalb der Sichtweite → die Einheit links an der Stadt läuft geradeaus aus der Stadt; sobald etwas in Sicht kommt, dreht sie dorthin.
3. Anzeige: Klick auf eine Einheit zeigt die Sichtweite (nur Optik, Renderer, nicht `sim.js`).
4. Schießen und Gegner sehen: normale Reichweite; Häuser können das blocken, Nebel sowieso.
5. Festhängen: schneller und besser lösen, für große Panzer UND normale Einheiten (zwischen Häusern, aus dem Tunnel); nie dauerhaft stuck, kein Kreislaufen, keine Riesenumwege, kein langes Stehen.

## 3. Bestandsaufnahme (belegt, `public/`)

### 3.1 Ablauf je Einheit und Tick (`stepBattle`, `sim.js` 1140–1234)

1. Ziel: `target()` (`sim.js:815`). Feind nur „gesehen“, wenn näher als `SIGHT × Reichweite` (`SIGHT = 4`, `sim.js:22`, `seen` in `sim.js:850`); fest stehende Stellungen (`fixed`, `mgx`) kennen nur ihre Reichweite. Nebel: `hideInFog`, `FOG_SIGHT` 2,4 (`sim.js:1076`).
2. Kein Feind: Sonderziele in fester Reihenfolge (`sim.js:1193`): `tunnelPull` → (Boss-SUV `bossCarGoal` | Erpresser `extortGoal` | Boss `bossGoal` | Wache `escortGoal`) → `houseGoal`. Ohne Treffer: geradeaus Richtung Gegnerende (`sim.js:1209`), in der Stadt entlang `cityWay`.
3. Haus: `houseGoal` (`houses.js:289`) wählt neu alle 90+ Ticks: nächstes Haus, das die eigene Seite nicht als eigenes kennt (`h.kn`), Entfernung `gapK` ≤ `houseReach` (`houses.js:117`: **max(700, 2,5 × Waffenreichweite)**), Kosten = Abstand + 700, wenn das Haus hinter der Einheit liegt, + Streuung nach Einheiten-ID. Nebel-Wissen `h.kn` (`houseKnow`, `houses.js:100`).
4. Weg: nur in der Stadt (`cityWay`, `city.js:311`): Distanzfeld je Seite und Klasse (Zelle 10, Abstand zur Wand `PADS` = Mann 18, Fahrzeug 48, Mastodon 50; 8 Nachbarn, keine Eckenschnitte), danach Glättung über bis zu 7 Zellen. Außerhalb der Stadt: gerade Linie, Hindernisse nur über `steer`.
5. Ausweichen: `steer` (`sim.js:738`; Sperrliste `blocks`, Deko, Reihen als Ganzes, Biker `bikeWay`), `separate` (Abstand 22), `pushWalls` (`sim.js:322`), `wireStep`, `decoStep`.
6. Stuck heute: `unstick` (`sim.js:581`): alle 2 s Stand prüfen, < 14 Einheiten bewegt → nach 4 Prüfungen (= **8 s**) ein Umweg 50° zur Seite (Seite wechselt) für 2,5 s + 1,2 s je Fehlversuch (höchstens 9,7 s) über `detour` (`sim.js:568`). Es gibt dabei keine neue Wegsuche und kein Gedächtnis über Engstellen.
7. Tunnel: Eingang zieht Infanterie ohne Ziel aus 500 an (`tunnelPull`, `sim.js:615`); Ausgang setzt die Männer bei `ex + ((id·37)%7 − 3)·10` ab (`surface`, `sim.js:604`), `vx/vy = 0`, kein eigener Freiraum-Test.

### 3.2 Alle 34 Typen in `UNITS` (Reichweite · Tempo · Besonderheit der Bewegung/Zielwahl)

| Gruppe | Typ(en) | Reichweite · Tempo | Bewegung / Zielwahl |
|---|---|---|---|
| Infanterie | `sol` (+ 20 Waffen `u.w`: ak, eli, bos, smu, erp, gue, pzf, rpg, gur, grb, uzi, rkt, mol, gl, jav, sg, snp, rsn, snk, flame) | `UNITS.sol.r` 238, real nach Waffe 77…1375 · 55 | Standard-Ablauf 3.1; Sonderfälle: `smu` Schmuggler rennt ohne Häuser, `erp` Erpresser `extortGoal`, `bos` Boss `bossGoal`, `grb` Gräber `tunnelPull`, `gur` Reiter geht nie in den Tunnel, Rebellen `scrapStep` (läuft zu Wracks) |
| Kampfpanzer | `kol` · `zar` · `shm` · `plz` | 900/900/850/900 · 70/60/60/60 | Fahrzeugklasse (PAD 48); `zar/shm/plz` lang (`long`, `wall`); beschießen Häuser (`houseShot`) |
| Schwer | `mas` Mastodon · `lob` Lobster | 1000/800 · 50/60 | `huge` (PAD 50), Mastodon: Kanone schwenkt nur ±10° (`lay`) |
| Radpanzer/Jeeps | `btr` · `pkr` · `apc` · `tgr` | 800/800/800/750 · 60/60/80/90 | Turm dreht allein, Wanne behält Fahrt; `btr/pkr` lang |
| Leicht | `tec` Technical · `nar` Narco-Pickup | 700/650 · 110/110 | `tec`: Drift (`drive`), `nar`: Angriffsläufe (`narRun`) |
| Artillerie-Fahrzeug | `bab` Babushka · `vol` Volga | 1200/2000 · 90/40 | `bab` bleibt zum Laden stehen, `vol` richtet Rakete auf (`scudStep`) |
| Motorrad | `bik` Biker | 300 · 130 | eigene Fahrt (`bikeWay`, `bikeCharge`, `bikePatrol`), patrouilliert vor der Endlinie |
| Support | `med` · `rad` · `bsv` | 400/1400/0 · 80/80/100 | `supportStep` (in der Mitte des Heeres), `bsv` fährt zum Haus des Bosses (`bossCarGoal`) |
| Luft | `hal` · `dhe` · `vos` · `dro` · `mini` | 650/650/800/650/800 · 130/130/120/130/85 | keine Wegfindung, `patrol`, Ausweichen `airAvoid`; `mini` ist **kein** `air` in `UNITS` (Mosquito, Bodenfahrzeug-Eintrag `armor`) |
| Bomber | `bmb` | 700 · 350 | `bomberStep`/`bomberHome`, Flugplatz |
| Stellungen (stehen) | `mor` `mg` `mgx` `pak` `camp` `wire` `tun` `tex` `tux` | 0…2000 · 0 | keine Bewegung; Zielwahl nur über `target()`; `mgx` ohne Sicht |

(`mini` zählt im Code als Bodenfahrzeug-Eintrag; wird bei der Umsetzung gegen `UNITS.mini.air` geprüft, bevor eine Regel darauf baut.)

## 4. Messwerkzeug

`tools/path-measure.mjs` (headless auf der echten Sim, kein Browser): Szenarien `lane-<typ>` (20 Bahnen quer durch die Stadt, ohne Feind, Hausregeln aus, Öl unbegrenzt), `inf-crowd` (40 Männer), `tunnel-exit` (26 freie Stellen in der Stadt), `house-<typ>-<Abstand>-ahead|behind` (alle Häuser schon eigen außer einem). Aufruf: `node tools/path-measure.mjs [Szenario-Anfang …] [--json datei]`; ein voller Lauf dauert ca. 5 s.
Kennzahlen: erreicht, t50/t90, Weg ÷ Luftlinie, längste Zeit ohne Bewegung (`still`, < 10 Einheiten/s), längste Zeit ohne 40 Einheiten Fortschritt (`noProg`), Richtungsumkehrungen (`rev`), volle Drehungen (`loops`), ms pro Tick.

## 5. IST-Messung (18.12.2026, Befehl `node tools/path-measure.mjs`, Stand 94110a0)

| Szenario | erreicht | t50 / t90 (s) | Weg÷Luftlinie med/max | still (s) | noProg (s) | rev | loops med/max | ms/Tick |
|---|---|---|---|---|---|---|---|---|
| lane-kol | 20/20 | 34 / 41 | 1,15 / 1,33 | 9 | 15 | 14 | 1,7 / 6,6 | 0,08 |
| lane-zar | **19/20** | 38 / 46 | 1,13 / **2,04** | 9 | **110** | 19 | 1,7 / **14,7** | 0,05 |
| lane-btr | **19/20** | 37 / 47 | 1,13 / 1,39 | 9 | **118** | 22 | 1,7 / **15,8** | 0,06 |
| lane-mas | 20/20 | 41 / **101** | 1,15 / 2,04 | **17** | 65 | **62** | 2,1 / **19,3** | 0,07 |
| lane-lob | 20/20 | 37 / 57 | 1,17 / 1,52 | 8 | 23 | 52 | 2,3 / 9,8 | 0,12 |
| lane-bab | 20/20 | 29 / 41 | 1,14 / 1,48 | 9 | 16 | 7 | 1,8 / 3,1 | 0,11 |
| lane-tec | 20/20 | 26 / 42 | 1,12 / 1,92 | 9 | 36 | 5 | 1,3 / 3,3 | 0,10 |
| lane-apc | 20/20 | 31 / 49 | 1,15 / 1,61 | 9 | 19 | 7 | 1,7 / 3,8 | 0,09 |
| lane-tgr | 20/20 | 29 / 44 | 1,13 / 1,48 | 9 | 19 | 4 | 1,7 / 2,7 | 0,11 |
| lane-bik | **16/20** | 24 / – | 1,06 / 1,14 | 7 | **142** | 60 | 1,0 / **75,3** | 0,05 |
| inf-crowd | 40/40 | 30 / 33 | 1,06 / 1,11 | 2 | 4 | 6 | 1,6 / 3,6 | 0,22 |
| tunnel-exit | 26/26 | 14 / 28 | 1,09 / 1,31 | 2 | 3 | 0 | 0,6 / 1,3 | 0,13 |

Haus-Szenarien (Mann `sol`, Reichweite 700 → heute `houseReach` 700): Haus 250/450/650/900 voraus: genommen in 4–10 s; **1300 voraus: nicht genommen** (läuft geradeaus weiter, richtig); 450 hinter ihm: genommen (5 s, Umweg ×1,65); 900 hinter ihm: nicht genommen. Kampfpanzer `kol` nimmt Häuser bis 1300 voraus (`houseReach` 2250), Umweg bis ×1,75.
Lesart: Die meisten Fahrzeuge schaffen die Stadt, aber ein Teil bleibt 65–142 s hängen oder kreist (`loops` bis 75). `still` 7–9 s gilt für alle Fahrzeuge gleich (Start); die Verzögerung wird in der Umsetzung als Messfehler oder Startverhalten geklärt (**offen, ICH**).
Rechenzeit der ganzen Sim: 0,02–0,22 ms je Tick und Szenario (bis 40 Einheiten).

## 6. Plan

### 6.1 Zielwahl (Vorschlag, hängt an Antworten Abschnitt 7)

Reihenfolge je Tick: (1) Gegner in Reichweite/Sicht (`target()`, unverändert in der Wahl, Häuser/Nebel blocken wie heute), (2) Sonderziele der Spezialeinheiten (Boss, Erpresser, Tunnel, Schrott), (3) **Haus in Sichtweite** (neu: `Reichweite + 400`, Luft `+ 800`, nur nicht eigene oder gegnerische Häuser, **ohne** Sichtlinienprüfung gegen andere Häuser, nächstes zuerst), (4) sonst geradeaus zur gegnerischen Endlinie. `houseReach` und `SIGHT = 4 ×` werden dazu durch `sightOf(u)` ersetzt (`sim.js`/`houses.js`, Konstanten `SIGHT_PAD = 400`, `SIGHT_PAD_AIR = 800`, ein Ort für die Formel, den auch die Anzeige liest).

### 6.2 Wegfindung (Vorschlag)

Beibehalten: Distanzfeld je Seite und Klasse (Zelle 10, deterministisch, nur bei Hausfall neu). Ergänzen: (a) **Engstellen-Gedächtnis**: Zellen, in denen jemand festhing, werden für 30 s für die ganze Seite teurer (Kosten +), damit Nachfolger anders laufen; (b) Fahrzeuge, die in Klasse 1 (PAD 48) nicht weiterkommen, fahren nach Stuck-Stufe 3 zuerst rückwärts und nehmen danach eine andere Zelle; die schmale Klasse 0 dürfen sie erst in Stufe 4 nutzen; (c) Tunnelausgang: beim Auftauchen freie Zelle suchen (nächste unblockierte Zelle der Klasse 0), nicht blind versetzen. Rechenzeit: Distanzfeld bleibt ein Dijkstra pro Hausfall und Klasse; neu nur kleine Zusatzkosten je Tick. Messlatte: ≤ 2× der IST-ms/Tick (Annahme).

### 6.3 Stuck-Erkennung und Befreiung (Vorschlag, Stufen in Ticks, 60 Ticks = 1 s)

Prüfung jede Sekunde statt alle 2 s (kein Fortschritt: < 14 Einheiten in 60 Ticks, Einheit wollte laufen).

| Stufe | nach | Maßnahme |
|---|---|---|
| 1 | 60 Ticks (1 s) | Wegpunkt neu wählen: andere Nachbarzelle des Distanzfelds, Zelle als „Engstelle“ merken |
| 2 | 120 Ticks (2 s) | Seitenschritt 90° zur Seite, die laut Test frei ist (zuerst die freiere Seite, nicht abwechselnd), 1,5 s |
| 3 | 240 Ticks (4 s) | Rückwärts/zurück auf dem eigenen Weg etwa 150 Einheiten, dann neu wegsuchen |
| 4 | 480 Ticks (8 s) | Fahrzeug: Weg der kleineren Klasse zulassen (kein Beschuss von Häusern, Bens Entscheidung) |
| 5 | 720 Ticks (12 s) | letzte Maßnahme: auf die nächste freie Zelle setzen (Ortskorrektur, von Ben erlaubt) |

Ziel: kein Stand länger als 4 s ohne Grund (Kampf, Warten, Laden); `noProg` ≤ 12 s.

### 6.4 Sichtweiten-Anzeige

Nur Renderer (`render3d.js`, `game.js`): beim Auswählen einer Einheit ein feiner Kreis mit Radius = Sichtweite, getrennt vom orangen Reichweitenschimmer (`rangeGlow`). Quelle der Zahl: dieselbe Funktion wie die Sim (`sightOf(u)`), damit Anzeige und Verhalten nicht auseinanderlaufen. Performance-Modus: Kreis bleibt (billig). Beleg: Screenshot 1600×900.

### 6.5 Pakete (nach Freigabe)

1. P1 `sightOf` + Haus-Zielwahl (Sichtweite statt `houseReach`), Messung Haus-Szenarien, Test.
2. P2 Sichtweiten-Anzeige, Screenshot.
3. P3 Stuck-Stufen 1–3 + Gedächtnis, Messung `lane-*`/`inf-crowd`/`tunnel-exit`.
4. P4 Stuck-Stufen 4–5, Tunnelausgang-Freiraum, Messung.
5. P5 Gesamtlauf (`npx vitest run`, `node test/city-behaviour.mjs`, Bot-Matches), Karte `public/changes.json`, VERSION +1, Push nur `staging`.

## 7. Entscheidungen von Ben (18.12.2026, Block 1)

1. **Sichtweite = Reichweite + 400** (nicht +200), für alle Bodeneinheiten **einheitlich, für Häuser UND Gegner** (ersetzt `SIGHT = 4 ×` bei der Gegner-Erkennung).
2. **Luft = Reichweite + 800.**
3. **Gegner zuerst**, dann Haus; mehrere Häuser in Sicht: das nächste zuerst.
4. **Anzeige:** feiner kühler Ring, ohne Pulsieren, getrennt vom orangen Reichweitenschimmer.
5. *Annahme der KI (von Ben nicht gesagt):* der Mindestwert 700 der Hauswahl entfällt (eine Formel für alle).

## 7b. Entscheidungen von Ben (18.12.2026, Block 2)

1. Sonderlogik (Boss, Erpresser, Schmuggler, Biker, Narco, Bomber, Sanitäter/Radar) **bleibt**; sie nutzen nur die neue Sichtweite für Gegner- und Hauswahl.
2. **Notausgang erlaubt:** letzte Stufe (12 s) setzt die Einheit auf die nächste freie Stelle; ein Panzer schießt kein Haus kaputt.
3. **Tunnelausgang:** Männer werden beim Auftauchen auf die nächste freie Stelle (bis ca. 30 Einheiten) gesetzt.
4. **Balancing gewollt**, mit Bot-Check vor dem Push (Dauer, Sieger, Stadtpunkte vorher/nachher; Nebel und GNSS unverändert).

Offen: nur noch Bens **Freigabe des Plans** als Ganzes (Abschnitte 6 und 8).

## 8. Messlatte (Vorschlag, **Zahlen sind Annahmen**, Ben bestätigt mit dem Plan)

| Kennzahl | IST (schlechtester Wert) | Latte |
|---|---|---|
| erreicht (lane-*, inf-crowd, tunnel-exit) | 16/20 (bik), 19/20 (zar, btr) | **100 %** in 150 s |
| noProg | 142 s | **≤ 12 s** |
| still (ohne Kampf) | 17 s | **≤ 4 s** außer Startverzögerung |
| Weg ÷ Luftlinie max | 2,04 | **≤ 1,5** |
| loops max | 75 | **≤ 3** |
| rev | 62 | **≤ 10** je Szenario |
| ms/Tick | 0,22 | ≤ 2× IST |
| Haus im Sichtbereich genommen | – | 100 % innerhalb Sicht, 0 % außerhalb |

## 9. Stand

- [x] Bestandsaufnahme (Abschnitt 3)
- [x] Messwerkzeug und IST-Messung (Abschnitte 4, 5)
- [x] Plan (Abschnitte 6, 8)
- [x] Antworten von Ben (Abschnitte 7, 7b)
- [x] Freigabe des Plans durch Ben (18.12.2026)
- [x] P1 `sightOf` (sim.js), Zielwahl Gegner und Häuser
- [x] P1b Weg ZUM Haus `cityHouseWay` (city.js), Haus neben/hinter der Einheit
- [x] P2 Sichtring (game.js `selSight`, render3d.js `ringSight`), Screenshot 18.12.2026
- [x] P3 Stuck-Stufen 1–3 (`unstick`, sim.js)
- [x] P4 Stufen 4–5, Tunnelausgang auf freier Stelle (`freeSpot`), Motorrad-Vorausblick
- [ ] Push `staging` (wartet auf Bens Wort)

## 10. DoD

Messlatte (8) erfüllt · `npx vitest run` grün · Determinismus (zwei Läufe, gleiche Positionen; `test/grid.test.ts`) · Screenshot der Sichtweiten-Anzeige · Karte in `changes.json` · VERSION +1 · Push nur `staging` · Abdeckung: alle 34 Typen und 20 Waffen in der Messung/Tabelle · Zielerfüllung: Messzahlen gegen Latte.

## 11. Messung nachher (18.12.2026, `node tools/path-measure.mjs`)

Gassenfahrten: alle zehn Typen 20/20 angekommen; `still` höchstens 5 s (mas), sonst 2 s; `noProg` höchstens 24 s (bik), 21 (mas), 20 (apc), sonst ≤ 12; Weg-Verhältnis max 1,28–1,93; Schleifen max 2,4–9,7; Fußtrupp 40/40, Tunnelausgänge 26/26, Häuser in Sicht werden genommen (250–900 vor, 450 und 900 hinter der Einheit), 1300 voraus (außerhalb der Sicht 1100) nicht beim Start. Bot-Spiele (`bot-compare.mjs`, 3×6 min): Rechenzeit je Tick gleich, nie eine Einheit im Haus, Stillstand 20 s: 0/2/0 (vorher 0/1/0). **Latte nicht überall erreicht:** `noProg` ≤ 12 s verfehlt bei bik 24, mas 21, apc 20; Weg-Verhältnis ≤ 1,5 verfehlt bei mas 1,61, apc 1,67, bik 1,93; Schleifen ≤ 3 verfehlt bei sechs Typen (Kolonnen drehen sich an Ecken, kein Festhängen).
