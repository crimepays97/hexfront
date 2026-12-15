# Laufanimation lebendiger (16.12.2026)

## Problem
Die Laufanimation der Soldaten wirkt mechanisch und gleichförmig. Bens Wort: dynamischer, ein bisschen zufällig; die Hüfte soll leicht eindrehen, die Soldaten sollen ein bisschen in die Knie gehen, mit Variationen, die immer wieder durchwechseln.

## Intent
Soldatengruppen sollen beim Marschieren lebendig und unterscheidbar aussehen, ohne albern zu wirken, und ohne dass die Simulation davon abhängt.

## Goal
1. Hüftdrehung: Becken dreht mit dem vorschwingenden Bein, Schultern dagegen.
2. Federn in den Knien: Absenkung nach dem Aufsetzen, Standbein nie durchgestreckt.
3. Variation: eigene Werte je Einheit (aus der ID) und wechselnde Gangvarianten über die Zeit, weich überblendet.
4. Gilt für alle Waffen und die Männer in Stellungen und Fahrzeugen.
5. Tests grün, Vorher/Nachher-Bilder, Sicht im echten Spiel.

## Befund vorher (gemessen in `/model-view.html`, `window.measure()`, Sturmsoldat, 8 Schrittphasen)

| Was | Gehen (Tempo 30) | Laufen (65) | Sprint (180, Marsch im Spiel) |
|---|---|---|---|
| Beckendrehung, größter Wert | 3,4° | 6,4° | 6,8° |
| Schultern gegen Becken, größter Wert | 6,0° | 11,1° | 11,9° |
| Standbein, kleinster Kniewinkel | 8,4° | 18,1° | 8,4° |
| Hüfthöhe, tiefster bis höchster Wert | 7,89 bis 8,30 | 7,87 bis 8,15 | 7,63 bis 8,34 |

Dazu: Der tiefste Punkt lag genau beim Aufsetzen und kam aus einer harten Begrenzung (Knick in der Kurve). Alle Männer einer Gangart bewegten sich gleich; über die Zeit änderte sich nichts.

## Plan
1. Hüfte: Beckendrehung etwa verdoppeln, Schultern je Waffe verschieden stark dagegen, Stiefel zeigen trotzdem geradeaus.
2. Knie: dauernd etwas tiefer sitzen, tiefster Punkt kurz nach dem Aufsetzen, Begrenzung weich statt hart.
3. Variation: eigene Werte je Mann, Gangart je Waffe, fünf Wechsel über die Zeit, langsames Treiben von Kopf und Schultern.
4. Schützen in Stellungen und auf dem Technical: Kopf bewegt sich.
5. Entwicklungsansicht: Messwerte, Zeitreihe, Zeitraffer.

## Stand: gebaut (alles nur Darstellung, `sim.js` und `rt.js` unberührt)

### Ergebnis (gleiche Messung, `vr=-1` = ohne Zufall)

| Was | Gehen (30) | Laufen (65) | Sprint (180) |
|---|---|---|---|
| Beckendrehung, größter Wert | 9,7° | 13,5° | 13,2° |
| Schultern gegen Becken, größter Wert | 15,5° | 21,6° | 21,1° |
| Standbein, kleinster Kniewinkel | 28,4° | 27,2° | 25,7° |
| Hüfthöhe, tiefster bis höchster Wert | 7,64 bis 8,07 | 7,52 bis 7,88 | 7,26 bis 7,98 |

### Was sich geändert hat (`public/model-soldier.js`, `poseSoldier`)
- **Hüfte:** Drehung `tw` = (0,20 + 0,07 × Sprintanteil) × Waffe × Mann. Die Brust dreht um `ctr` × `tw` dagegen (Hoodlum 1,75, Sturmsoldat 1,6, Javelin 1,15). Die Stiefel drehen um 85 % zurück, damit die Zehen nicht mitschwenken.
- **Knie:** Der Mann sitzt um `sink` tiefer (0,26 + 0,14 × Sprintanteil, mal Waffe, mal Mann). Beim Gehen liegt der tiefste Punkt 13 % eines Schritts nach dem Aufsetzen, der höchste beim Durchschwingen des anderen Beins. Die Begrenzung auf die Beinlänge ist weich (`smin`), kein Knick mehr. Ein Bein am Boden ist nie ganz gestreckt.
- **Gangart je Waffe** (`STYLE`): Hoodlum locker und wiegend, Scharfschütze tief und ruhig, Scorcher und Javelin schwer (tiefer in den Knien, breiter, kürzere Schritte, Vorlage).
- **Eigene Werte je Mann** (`own`, aus `s1` und `s2`, also aus der Einheiten-ID): Hüftdrehung ±20 %, Kniebeuge ±30 %, Armschwung ±20 %, lockerer Kopf, eigener Takt der Wechsel.
- **Wechsel über die Zeit:** Die Zeit ist je Mann in Abschnitte von 4 bis 6,5 s geteilt. In etwa 6 von 10 Abschnitten macht er eines von fünf Dingen, weich an- und abschwellend (`bump`), nie zwei zugleich:
  1. kurzer Trab (schnellerer Takt, kürzerer Schritt, mehr Federn),
  2. Waffe umgreifen (Gewehr quer vor die Brust, Rohr auf der Schulter hochrücken, Hoodlum hebt die Uzi an),
  3. Blick über die Schulter (Kopf bis etwa 50°, Schultern folgen leicht),
  4. Stolperschritt (kurzes Einsacken, Vorlage, Arme weiter ab),
  5. lange Schritte.
  Im Stehen werden Trab und lange Schritte zu einer Gewichtsverlagerung. Beim Zielen und beim Umschauen in der Stadt ruhen Umgreifen und Schulterblick.
- **Zielen:** Die Mündung steht nie ganz still (sehr kleines Treiben).
- **Schützen in Stellungen und auf dem Technical** (`poseGunner`, aufgerufen in `poseUnit`): Kopf treibt langsam und schaut ab und zu zur Seite; der Schütze am MG schaut beim Feuern am Lauf entlang. Dafür geben `buildMgNest`, `buildFortNest` und `buildTechnical` ihre Männer als `crew` zurück.
- **Kein Einfluss auf das Spiel:** Der Zufall kommt aus `s1`/`s2` (Einheiten-ID) und aus der Bildzeit, kein `Math.random`. Der Blick über die Schulter setzt `u.lk` nicht, deckt also keinen Nebel auf. Ein Fuß am Boden läuft weiter genau so schnell zurück, wie der Mann vorwärtskommt.

### Entwicklungsansicht (`public/model-view.js`)
- `vr=-1`: ohne Wechsel und ohne eigene Werte (Vergleichsbilder). `vr=0..4`: immer dieser Wechsel (0 Trab, 1 Waffe, 2 Blick, 3 Stolpern, 4 lange Schritte).
- `strip=8&step=0.5&t0=0`: ein Mann zu 8 Zeitpunkten nebeneinander (Filmstreifen). `speed=4`: Zeitraffer. `seed=3`: andere Männer.
- `window.measure()`: Hüfthöhe, Becken-, Brust- und Kopfdrehung, Kniewinkel je Mann.
- Beispiele: `/model-view.html?cycle=8&walk=1&mv=65&w=ak&yaw=0&pitch=1.45&vr=-1` (Draufsicht), `/model-view.html?walk=1&mv=150&seed=3` (alle Waffen, lebendig), `/model-view.html?walk=1&mv=120&strip=8&w=ak&vr=2&step=0.5`.

### Bilder (`docs/packages/img/`)
- `lauf-vorher-*.png` gegen `lauf-nachher-*.png`: Gehen, Laufen, Sprint von der Seite; Laufen von vorn und von oben.
- `lauf-wechsel-waffe-ak.png`, `lauf-wechsel-blick-ak.png`, `lauf-wechsel-stolpern-ak.png`: Filmstreifen der Wechsel.
- `lauf-alle-waffen.png`: alle sechs Waffen im Lauf.
- `lauf-spiel-zoom8.png`, `lauf-spiel-zoom12.png`: Bot-Spiel, erste Welle mit allen Soldatenarten.

### Geprüft
- `npx vitest run`: 19 Dateien, 251 Tests grün.
- Bot-Spiel im Browser-Skript (Edge über `playwright-core`): keine Seitenfehler, Marschgruppe bei Zoom 8,6 und 12,1 aufgenommen.

## Offen
- Ben schaut bewegt im Spiel an: Stärke von Hüftdrehung und Kniebeuge, Häufigkeit der Wechsel. Die Standbilder belegen die Posen, nicht den Bewegungseindruck.
- Bildrate mit mehreren hundert Soldaten nicht gemessen (je Mann kommen wenige Sinus- und Hash-Aufrufe dazu).
- Rückstoß und Wegschleudern durch Panzertreffer nicht neu geprüft (Code dort unverändert).
- Nicht gepusht.

## Runde 2 (16.12.2026, abgebrochen am Nutzungslimit)

Gemessen mit `test/perf.mjs`, 400 Soldaten (`N=400 EXTRA="&only=ak,uzi,snp,gl,flame,jav"`), ganzes Feld, Rechner ohne Nebenlast: vor Commit `5470a37` 34,2 ms je Bild (29 Bilder/s), danach 40,1 ms (25 Bilder/s). Ziel 45 Bilder/s ist nicht erreicht.

Befund aus dem JavaScript-Profil (400 Soldaten): die Zeit liegt in three.js beim Durchlaufen der Objekte (`updateMatrixWorld` 15 %, `projectObject` 8 %, Matrizen und Zeichenaufrufe je Teil), `poseSoldier` selbst nur etwa 3 %. Ursache sind die 14 beweglichen Teile samt etwa 30 Gruppen je Soldat.

Versuch Fernstufe (ein vorgebackenes Netz je Soldat unter 30 Pixel Höhe, Körper solange aus der Szene genommen): gebaut, zeichnet richtig, brachte aber keinen Gewinn; im Profil lief `poseSoldier` weiter, die Fernstufe griff also nicht. Ursache nicht mehr gefunden. Der Versuch ist NICHT im Repo, er liegt als Patch im Notizordner der Sitzungen (`laufanimation-fernstufe-wip.patch`).

Offen aus Runde 2: Bildrate (Fernstufe zum Greifen bringen), Wechsel als 12-Bilder-Folge samt Rutsch-Messung der Füße, Spielbild ohne Lebensbalken, Rückstoß/Hocke/Zielen/Wegschleudern mit dem neuen Gang, Goal-Tabelle.
