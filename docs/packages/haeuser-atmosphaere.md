# Paket: Häuser, Deko, Palmen, Atmosphäre und Map der Wüstenwelt

Auftrag von Ben (15.12.2026, über die Hexfront-Hauptsitzung). Zusätzlich gilt `auftrag-durcharbeiten.md`: Ben ist nicht am Rechner, keine Rückfragen, eigene Empfehlung als Annahme hier notieren, kein Push.

## Problem
Die Wüstenwelt (Stadt in der Mitte, Basis mit Hof an beiden Enden, Gelände dazwischen) ist im Vergleich zu den Soldaten arm an Detail: Häuser sind Kisten mit wenigen Zutaten, Deko ist grob, Palmen sind klein und schlicht, Himmel, Licht und Boden wirken gleichförmig.

## Intent
Aus der Nahansicht (Zoom bis 14) und aus der Übersicht soll eine glaubwürdige, lebendige Wüstenwelt entstehen, die zum Detailniveau der Soldaten passt, ohne dass das Gefecht schlechter lesbar wird.

## Goal (prüfbar)
1. Vorher/Nachher-Bilder aller Bereiche (Ordner `haeuser-atmosphaere/before` und `haeuser-atmosphaere/after`, gleiche Kameras).
2. Grundrisse und Kollision unverändert: `node test/city-behaviour.mjs 3 4` wie vorher, `npx vitest run` grün (250).
3. Leistung: Zeit je Bild mit 150 Einheiten höchstens 10 % über dem Ausgangswert unten.
4. Gefecht bleibt lesbar (Bild mit 150 Einheiten in der Stadt).
5. Alles Zufällige kommt aus Position und Index (fester Samen), nie `Math.random` für Aufbauten.

## Werkzeuge (Welle 0, vorhanden)
| Was | Aufruf |
|---|---|
| Weltansicht: echter Renderer mit Stadt und erfundenen Einheiten, Kamera per Adresse | `/world-view.html?n=150&x=5700&y=2400&zoom=6&tilt=0.7` |
| Bilder der festen Ansichten | `node test/world-shots.mjs shots <ordner> [ansicht,ansicht]` |
| Zeit je Bild (150 Einheiten in der Stadt: ganzes Feld, Zoom 6, Zoom 10) | `node test/world-shots.mjs perf` |
| Zeichenaufrufe und Dreiecke | `node test/world-shots.mjs stats` |
| Baukasten für Häuser, Deko, Pflanzen (Dreiecke mit Vertexfarben, ein Mesh) | `public/world-kit.js` |

## Ausgangswert (gemessen 16.12.2026, vor jeder Änderung)
`node test/world-shots.mjs perf` (Edge ohne Bildratengrenze, 1600 × 900, 150 Einheiten in der Stadt, je 8 s, zwei Läufe):

| Ansicht | Zeit je Bild, Median (Lauf 1 / Lauf 2) | 95 % (Lauf 1 / Lauf 2) |
|---|---|---|
| ganzes Feld | 9,5 / 10,0 ms | 14,9 / 14,4 ms |
| Zoom 6 auf die Stadt | 6,6 / 6,9 ms | 9,7 / 10,1 ms |
| Zoom 10 in der Stadt | 6,8 / 6,1 ms | 12,9 / 9,6 ms |

Zeichenaufrufe und Dreiecke (`__stats()` in derselben Messung): 2.315 Aufrufe, 918.939 Dreiecke mit 150 Einheiten; ohne Einheiten 503 Aufrufe und 443.311 Dreiecke. Die Zeit je Bild ist gleich der Rechenzeit im Browser (`cpuMedian` = `frameMedian`): begrenzt wird durch die Zahl der Aufrufe, nicht durch die Dreiecke. Darum bleibt jedes Haus ein Mesh, die Deko liegt in wenigen Streifen-Meshes.

Hinweis: Vier weitere Sitzungen nutzen denselben Rechner und Dev-Server, die Zahlen schwanken um etwa 10 %. Verglichen wird deshalb immer mit zwei Läufen.

## Wellen
| Welle | Inhalt | Stand |
|---|---|---|
| 0 | Bestand, Werkzeuge, Vorher-Bilder, Messung, Stilabschnitt in `welt-stilsprache.md`, dieser Plan | erledigt |
| 1 | Palmen und Pflanzen (`public/world-plants.js`), Wind | erledigt, siehe unten |
| 2 | Häuser der Stadt (`public/world-house.js`) | offen |
| 3 | Hof der Basis: Boden und Deko (Gebäudemodelle gehören der Welt-Sitzung) | offen |
| 4 | Deko feiner, neue Stücke (`public/world-props.js`) | offen |
| 5 | Himmel, Licht, Boden, Fernkulisse (`public/desert3d.js`) | offen |
| 6 | Partikel und Leben (Staub, Vögel, Rauch) | offen |
| 7 | Gesamtprüfung, Messung, Vorher/Nachher-Mappe | offen |

## Abgrenzung zur Welt-Sitzung (`welt-detailtiefe.md`)
1. In `public/city3d.js` ändere ich nur Hausaufbau, Deko, Palmen und Boden. Einsturz (`update`) und Schutt (`rubble`) gehören der Welt-Sitzung.
2. Neuer Code liegt in eigenen Dateien (`world-kit.js`, `world-plants.js`, `world-house.js`, `world-props.js`); in `city3d.js` stehen nur kurze Aufrufe.
3. An der Basis nur Hof, Boden und Deko. Kaserne, Ölturm, Chipfabrik, Forschung, Satellit bleiben bei der Welt-Sitzung.

## Annahmen (statt Rückfragen, Ben ist nicht am Rechner)
1. 16.12.2026, Palmengröße: Kronenhöhe der einzeln stehenden Palmen 62 bis 98 Kit-Einheiten (vorher 51 bis 72, also etwa +30 %), im Hain bis 128. Ein zweistöckiges Haus ist 118 hoch. Höher gehe ich nicht, damit Kronen keine Einheiten verdecken.
2. 16.12.2026, Stil der Palmen: gefiederte Wedel aus einzelnen Dreiecken (kein Bild auf einer Fläche), facettierter Stamm in Ringen. Das passt zur Regel "facettiert, harte Kanten" der Soldaten.
3. 16.12.2026, Wind: Bewegung nur im Bild (Vertex-Shader, Zeit des Browsers), nicht aus dem Spieltakt. Beide Browser sehen dieselben Pflanzen an denselben Stellen, die Wedel schwingen aber nicht im Gleichtakt. Das wird zwischen den Browsern nicht verglichen.

## Welle 1: Palmen und Pflanzen (erledigt 16.12.2026)
1. `public/world-plants.js`: Dattelpalme in vier Arten (jung, ausgewachsen, alt mit dichtem Rock aus toten Wedeln, abgestorben mit Stumpf), 9 bis 14 gefiederte Wedel in drei Ringen (aufrecht, schräg, hängend), Stamm in Ringen mit Blattnarben, geneigt und gebogen, Datteltrauben. Dazu Grasbüschel, Busch, Dornstrauch, Agave, Feigenkaktus, Dornbaum (Akazie), Felsen, Hain mit Unterwuchs.
2. Wind im Vertex-Shader (`windMaterial`), kostet keine Rechenzeit im Browser.
3. Die Deko der ganzen Karte liegt jetzt in Streifen von 1.500 Feldeinheiten statt in einem Mesh: die Kamera überspringt, was sie nicht sieht.
4. Bilder: `haeuser-atmosphaere/after/grove.png`, `palm-near.png`, `palms.png`.

## Stand
Welle 1 fertig, Welle 2 läuft.

## DoD
- [ ] Vorher/Nachher-Bilder aller Bereiche liegen im Paket
- [ ] `node test/city-behaviour.mjs 3 4` wie vorher, `npx vitest run` grün
- [ ] Zeit je Bild höchstens 10 % über dem Ausgangswert, Zahlen und Befehl stehen hier
- [ ] Gefecht in der Stadt lesbar (Bild)
- [ ] Kriegsnebel funktioniert und ist lesbar (Bild)
- [ ] Ben hat gesehen (nicht gepusht)
