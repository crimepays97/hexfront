NACHTLAUF FERTIG 15.12.2026 07:05

# Paket: Häuser, Deko, Palmen, Atmosphäre und Map der Wüstenwelt

Auftrag von Ben (15.12.2026, über die Hexfront-Hauptsitzung). Dazu gelten `auftrag-durcharbeiten.md`, `auftrag-runde-2.md` und `auftrag-nachtlauf.md` (Nachtrag 05:35): keine Rückfragen, Annahmen hier notieren, kein Push.

## Für Ben am Morgen

**Was sich geändert hat**
1. Die 134 Häuser der Stadt sind neu aufgebaut (Grundriss und Typ gleich): Türen mit Rahmen, Fenster mit Läden und Gittern, Balkenköpfe, Zinnen, Dachaufbauten, Markisen, Putzflecken, Risse. Aus der Ferne wird eine sparsame Fassung gezeichnet.
2. Palmen sind etwa 30 % größer, mit gefiederten Wedeln und geringeltem Stamm, und bewegen sich im Wind. Dazu Dornbüsche, Agaven, Feigenkakteen, Dornbäume.
3. 31 Deko-Stücke sind neu oder feiner (`public/world-props.js`): unter anderem Teppichstand, Feuerstelle mit Rauch, Wäscheleine, Lehmofen, Hühnerstall, Plane, Wegweiser, Autowrack, Reifenstapel. Im Hof stehen Tanklager, Nachschubstapel, Gefechtsstand, Erdwall und Flutlichter.
4. Himmel mit Verlauf, Sonne, Schleierwolken und drei Reihen ferner Höhenzüge; Umland mit Sicheldünen, Steinfeldern und Palmengruppen; Boden mit Windrippeln, Trockenrissen, Fahrspuren und Trampelpfaden.
5. Leben: Rauch aus Kaminen und Feuerstellen, Wolkenschatten, Geier außerhalb des Zauns, Mauersegler über der Stadt, Staubwirbel und treibender Sand.

**Die drei besten Vorher/Nachher-Bilder** (Ordner `docs/packages/haeuser-atmosphaere/`)
1. `before/house-a.png` gegen `after/house-a.png` (Häuser aus der Nähe)
2. `before/palm-near.png` gegen `after/palm-near.png` (Palmen und Deko)
3. `before/sky-sun.png` gegen `after/sky-sun.png` (Stadt mit Himmel und Fernkulisse)

**Messwerte** (Befehle stehen im Abschnitt „Messungen“)
1. Zeit je Bild mit 150 Einheiten, Median aus fünf Läufen alt gegen neu im Wechsel: ganzes Feld 5,1 → 5,5 ms (+8 %), Zoom 6 4,9 → 5,1 ms (+4 %), Zoom 10 4,2 → 4,5 ms (+7 %). Grenze war +10 %.
2. Zeichenaufrufe 1.054 → 1.087 (ganzes Feld), Dreiecke 1,02 Mio. → 1,19 Mio.
3. `npx vitest run`: 252 von 252 grün.
4. Stadt-Test: 0 Einheiten-Sekunden in einem Haus, 0 Festhänger, Soldaten durch die Stadt 48 / 14 / 2, genau wie vor meinen Commits.

**Offene Entscheidungen für dich, mit meiner Empfehlung**
1. Gemalte Bodenspuren (Rippeln, Risse, Fahrspuren) behalten oder weglassen? Sie sind bewusst blass gehalten. Zum Vergleich: Adresse mit `?marks=0` öffnen. Empfehlung: behalten.
2. `test/city-behaviour.mjs` (fremde Datei) läuft nicht mehr: sie importiert `standing` aus `rt.js`, das es dort nicht mehr gibt. Ich habe mit einer Kopie ohne diesen Import geprüft und die Datei nicht angefasst. Empfehlung: die Sitzung, der `rt.js` gehört, entfernt den Import.
3. Kasernen der Basis: Ich habe nur Kleinteile verfeinert (Säcke, Kisten, Fässer, Türen, Fenster, Putz), die Anordnung ist unverändert. Ein größerer Umbau gehört der Welt-Sitzung. Empfehlung: so lassen, bis du die Basis gesehen hast.
4. Push und Merge nach `main`: nichts gepusht. Empfehlung: erst ansehen (`/world-view.html?n=150&x=5700&y=2400&zoom=6&tilt=0.7`), dann entscheiden.

## Problem
Die Wüstenwelt (Stadt in der Mitte, Basis mit Hof an beiden Enden, Gelände dazwischen) ist im Vergleich zu den Soldaten arm an Detail: Häuser sind Kisten mit wenigen Zutaten, Deko ist grob, Palmen sind klein und schlicht, Himmel, Licht und Boden wirken gleichförmig.

## Intent
Aus der Nahansicht (Zoom bis 14) und aus der Übersicht soll eine glaubwürdige, lebendige Wüstenwelt entstehen, die zum Detailniveau der Soldaten passt, ohne dass das Gefecht schlechter lesbar wird.

## Goal (prüfbar) und Beleg

| Goal-Punkt | Beleg | erfüllt |
|---|---|---|
| 1. Vorher/Nachher-Bilder aller Bereiche | 24 Ansichten in `haeuser-atmosphaere/before` und `after` mit gleichen Kameras, alle angesehen. Vorher-Bilder der später ergänzten Ansichten (`sky`, `sky-sun`, `dunes`, `horizon`, `palm-near`) stammen aus dem Schalter `?oldworld=1` | ja |
| 2a. Grundrisse und Kollision unverändert | Stadt-Test (Kopie, siehe Entscheidung 2) `3 4`: 0 Einheiten-Sekunden im Haus, 0 Festhänger, Soldaten 48 / 14 / 2, identisch zum Stand vor meinen Commits (`git archive f8153a7~1`). `sim.js`, `rt.js`, `city.js`, `rt-bot.js`, `src/` von mir nicht geändert | ja |
| 2b. `npx vitest run` grün | 252 von 252 | ja |
| 3. Zeit je Bild höchstens +10 %, Zeichenaufrufe und Dreiecke notiert | +8 % / +4 % / +7 % (Median aus fünf Wechselläufen), Zahlen unten | ja, knapp beim ganzen Feld |
| 4. Gefecht bleibt lesbar | `after/fight.png`, `after/fight-near.png` (150 Einheiten in der Stadt): Teamfarben heben sich von Häusern und Deko ab | ja |
| 5. Nie `Math.random` für Aufbauten | `grep -c "Math.random" public/world-*.js`: nur drei Kommentarzeilen, kein Aufruf | ja |
| Zusatz: Kriegsnebel „KLASSIFIZIERT“ funktioniert und bleibt lesbar | Echtes Spiel gegen den Bot (`node test/world-game-shots.mjs`): `after/fog-start.png`, `fog-town.png`, `fog-units.png`, keine Konsolenfehler | ja |
| Zusatz: Bewegung als Bildfolge | `after/strip-palm-near.png` und `strip-sky.png` (je 12 Bilder über 2 s). Geänderte Bildpunkte in 1,5 s, Palmen aus der Nähe: neu 5,25 %, alt 0,17 % (`node test/world-shots.mjs motion palm-near`) | ja |
| Zusatz: `npx tsc --noEmit` ohne neue Fehler | 74 Fehler, alle in fremden Testdateien, keiner in meinen Dateien | ja |

## Wellen
| Welle | Inhalt | Stand | Commit |
|---|---|---|---|
| 0 | Bestand, Werkzeuge, Vorher-Bilder, Messung, Abschnitt 7 in `welt-stilsprache.md` | erledigt | `f8153a7` |
| 1 | Palmen und Pflanzen (`public/world-plants.js`), Wind | erledigt | `f8153a7` |
| 2 | Häuser der Stadt (`public/world-house.js`), Fern-Fassung | erledigt | `baeedcc` |
| 3 | Hof der Basis: Boden, Kleinteile der Kasernen, Hof-Gerät | erledigt | `085e1c6`, `6b049d5` |
| 4 | Deko feiner und neue Stücke (`public/world-props.js`) | erledigt | `6b049d5` |
| 5 | Himmel, Boden, Fernkulisse, Umland (`public/world-desert.js`) | erledigt | `2b2701f` |
| 6 | Rauch, Wolkenschatten, Vögel, Staub (`public/world-fx.js`) | erledigt | `3f1d30c` |
| 7 | Gesamtprüfung, zwei kritische Runden, Mappe | erledigt | letzter Commit dieses Pakets |

## Messungen (15.12.2026, Edge ohne Bildratengrenze, 1600 × 900, 150 Einheiten in der Stadt, je 8 s)

`OLDWORLD=1 node test/world-shots.mjs perf` (alt) im Wechsel mit `node test/world-shots.mjs perf` (neu), fünf Paare, Rechenzeit je Bild (Median) in ms:

| Ansicht | alt (fünf Läufe) | neu (fünf Läufe) | Median alt → neu |
|---|---|---|---|
| ganzes Feld | 5,1 · 5,2 · 5,0 · 5,2 · 5,1 | 6,2 · 5,3 · 5,5 · 5,9 · 5,3 | 5,1 → 5,5 (+8 %) |
| Zoom 6 | 4,9 · 4,8 · 4,9 · 5,5 · 5,0 | 5,4 · 5,1 · 5,1 · 5,6 · 5,0 | 4,9 → 5,1 (+4 %) |
| Zoom 10 | 4,2 · 4,3 · 4,2 · 4,5 · 4,2 | 4,5 · 4,5 · 4,5 · 4,8 · 4,5 | 4,2 → 4,5 (+7 %) |

1. Die Läufe streuen, weil weitere Sitzungen denselben Rechner nutzen (ein neuer Lauf lag bei 6,2 ms). Deshalb der Median aus fünf Paaren.
2. Der Ausgangswert vom ersten Tag (9,5 bis 10 ms) ist nicht mehr vergleichbar: andere Sitzungen haben seitdem Zeichenaufrufe der Einheiten gesenkt. Verglichen wird deshalb gegen den Schalter `?oldworld=1` auf heutigem Stand.
3. Zeichenaufrufe und Dreiecke (`node test/world-shots.mjs stats`, 150 Einheiten, ganzes Feld): alt 1.054 Aufrufe und 1,02 Mio. Dreiecke, neu 1.087 bis 1.093 Aufrufe und 1,19 Mio. Dreiecke, davon 0,94 Mio. im Schatten-Durchgang.
4. Häuser: 134 Stück, Dreiecke je Haus kleinstes 908, Median 1.878, größtes 4.174.
5. Stadt-Test Fahrzeuge: 18 fahren hinein, 11 durchqueren. Vor meinen Commits waren es 12. Der Unterschied kommt aus Änderungen anderer Sitzungen an `public/sim.js` (`git diff --stat f8153a7~1 HEAD -- public/sim.js`: +35 / −9 Zeilen), nicht aus der Darstellung.

## Kritische Runden

**Runde 1, die drei schwächsten Stellen**
1. Dünen im Umland sahen aus wie runde Kleckse. Neu als Sicheldünen: langer flacher Rücken, scharfer Kamm, kurzer Steilhang, zwei Hörner (`dune` in `world-desert.js`). Bild `after/dunes.png`.
2. Die Ansicht `horizon` stand mitten in einer bestehenden Düne und zeigte nichts. Kamera verlegt, Vorher und Nachher neu aufgenommen.
3. Büsche waren grüne Klumpen. Neu als Dornbüsche aus vielen kleinen Büscheln auf sichtbaren Zweigen, 30 % davon als trockener Strauch. Bild `after/palm-near.png`.

**Runde 2, die drei schwächsten Stellen**
1. Geier wirkten im Spielbild wie schwarze Pfeilspitzen. Jetzt 40 % kleiner, braun statt schwarz, und nur außerhalb des Zauns. Bild `after/fog-units.png`.
2. Rauch war im Standbild kaum zu sehen. Deckkraft und Größe angehoben. Bildfolge `after/strip-sky.png`.
3. Säcke sahen von oben wie Zwiebeln aus (Befund des Hilfsagenten). Jetzt liegende Säcke mit zugebundenem Hals. Zu sehen in `after/street.png` und `after/market.png`.

**Was schwach bleibt**
1. Kasernen der Basis sind neben den Stadthäusern schlicht (siehe Entscheidung 3).
2. Der Himmel ist aus der normalen Spielkamera kaum zu sehen, weil sie steil nach unten schaut.
3. Roller-Variante des Wracks und die Steine der Feuerstelle sind nur grob erkennbar.

## Werkzeuge
| Was | Aufruf |
|---|---|
| Weltansicht: echter Renderer mit Stadt und erfundenen Einheiten | `/world-view.html?n=150&x=5700&y=2400&zoom=6&tilt=0.7` |
| Alte Welt zum Vergleich | dieselbe Adresse mit `&oldworld=1`, im Skript `OLDWORLD=1` |
| Bodenspuren aus | `&marks=0` |
| Bilder der festen Ansichten | `node test/world-shots.mjs shots <ordner> [ansicht,ansicht]` |
| Zeit je Bild | `node test/world-shots.mjs perf` |
| Zeichenaufrufe, Dreiecke, Dreiecke je Haus | `node test/world-shots.mjs stats` |
| Bewegung: Anteil geänderter Bildpunkte | `node test/world-shots.mjs motion [ansichten]` |
| Bildfolge, 12 Bilder über 2 s | `node test/world-shots.mjs strip <ordner> <ansicht> <x> <y>` |
| Echtes Spiel mit Nebel | `node test/world-game-shots.mjs <ordner>` |
| Deko-Stücke einzeln | entfernt am 23.12.2026 (Ben); Stadt und Deko zeigt `/world-view.html` |

## Dateien
1. Neu von mir: `public/world-kit.js`, `world-plants.js`, `world-house.js`, `world-props.js`, `world-desert.js`, `world-fx.js`, `world-view.html`, `props-view.html`, `test/world-shots.mjs`, `test/world-game-shots.mjs`, `test/props-shots.mjs`.
2. Geändert, nur kurze Aufrufe und Schalter: `public/city3d.js`, `public/desert3d.js`, `public/desert-barracks.js`.
3. `docs/packages/welt-stilsprache.md`: nur Abschnitt 7 angehängt.
4. Nicht angefasst: `sim.js`, `rt.js`, `city.js`, `rt-bot.js`, `src/`, `render3d.js`, `models3d.js`, `model-soldier.js`, CSS.
5. Nichts gelöscht: die alten Funktionen für Häuser, Pflanzen und Deko stehen als `*Old` in `city3d.js` und laufen mit `?oldworld=1`.

## Annahmen (statt Rückfragen)
1. Palmengröße: Kronenhöhe einzeln stehender Palmen 62 bis 98 Kit-Einheiten (vorher 51 bis 72, etwa +30 %), im Hain bis 128. Ein zweistöckiges Haus ist 118 hoch. Höher nicht, damit Kronen keine Einheiten verdecken.
2. Wind, Rauch, Vögel und Staub laufen nur im Bild (Zeit des Browsers), nicht im Spieltakt. Beide Browser sehen dieselben Dinge an denselben Stellen, aber nicht im Gleichtakt bewegt.
3. Deko steht nur dort, wo vorher schon Deko stehen durfte (dieselben Freiflächen-Prüfungen in `ground` von `city3d.js`). Sie ist für die Regeln unsichtbar und blockiert niemanden.
4. Hof-Gerät steht nur außerhalb der vier Bauplätze, der zweiten Platte hinter dem Ölturm und des Arbeiterbereichs.
5. Hitzeflimmern und Insekten sind nicht gebaut: Flimmern bräuchte einen zusätzlichen Bild-Durchgang (Bildzeit), Insekten wären bei dieser Größe nicht zu sehen.

## Stand
Alle Wellen erledigt, zwei kritische Runden gemacht, alles lokal auf `feature/stadt-und-effekte` committet, nichts gepusht.

## DoD
- [x] Vorher/Nachher-Bilder aller Bereiche liegen im Paket
- [x] Stadt-Test wie vorher (als Kopie, siehe Entscheidung 2), `npx vitest run` grün
- [x] Zeit je Bild höchstens 10 % über dem Vergleichswert, Zahlen und Befehl stehen hier
- [x] Gefecht in der Stadt lesbar (Bild)
- [x] Kriegsnebel funktioniert und ist lesbar (Bild aus dem echten Spiel)
- [ ] Ben hat gesehen (nicht gepusht)
