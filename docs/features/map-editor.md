# Map-Editor  (Datei: docs/features/map-editor.md)

Stufe: Neu. Seit 24.12.2026 (Bene). Werkzeug zum Testen und Entwickeln neuer Modi und Ideen, im Hauptmenü unter „Map-Editor“.

## Zweck
Der Spieler baut in einer leeren Wüste auf einem Raster von 100 Einheiten eine eigene Karte, stellt Einheiten auf und lässt das Gefecht laufen. Echte Partien benutzen diese Karten nicht.

## Ablauf
1. Größe frei wählen: Breite 1.000 bis 20.000, Höhe 1.000 bis 10.000, in Schritten von 100. Was außerhalb liegt, fällt weg.
2. Malen und setzen: Wasser, Brücken, Straßen, Beläge zellenweise mit Pinsel 100 bis 500; Häuser, Basis, Öffentliches, Plätze, Pflanzen, Deko einzeln. Drehen in Vierteln, Deko auch ohne Raster (Umschalt). Rückgängig, Wiederholen, Radieren.
3. Einheiten beider Teams stellen, Fraktion und Forschung je Team wählen.
4. „Testen“: dieselbe Simulation wie im Duell-Simulator (`duelStep`), Tempo 1, 2, 4, Taktikschläge per Klick, Ergebnistabelle. „Zurück zum Bauen“ stellt alles wieder her.
5. Speichern unter einem Namen im Browser, dazu Datei speichern und öffnen. Der letzte Entwurf bleibt von selbst liegen.

## Werte
- **Wasser:** für Bodeneinheiten nicht passierbar, Hubschrauber und Schüsse gehen darüber. Brücken nur über Wasser.
- **Straßen:** Zellen derselben Art nebeneinander sind eine Straße dieser Breite, ohne Obergrenze (Bene, 25.12.2026; jedes weitere Feld ist eine Spur mehr). Die Straße läuft entlang ihrer längeren Seite. Gilt für alle fünf Arten, auch Feldweg und Bohlenweg. Kreuzungen derselben Art sind offen. Straßen ändern nur das Bild, nicht das Tempo.
- **Häuser:** Lebenspunkte 500 + 300 je Stockwerk wie in der Stadt; Häuser über 60.000 Quadrat-Einheiten entsprechend mehr, höchstens dreimal so viel. Höchstens 6 Stockwerke. Alle sind einnehmbar.
- **Häuser mit Hof** (Supermarkt, Haus mit Garten, Logistikhalle): Nur das Gebäude ist Haus (Leben, Einnahme, Deckung) und kann einstürzen. Der Hof davor ist offenes Gelände und bleibt stehen. Autos, Laternen und Hecken darauf sind normale Deko, zählen also auch so in den Regeln. Welche Stellplätze belegt sind, entscheidet der Zufallswert des Teils.
- **Neue Gebäude seit V678:** Einfamilienhaus 100 x 100, Bungalow 200 x 100, Doppelhaus 200 x 100, Reihenhäuser 300 x 100, Haus mit Garten 200 x 200 (Haus 200 x 100), Supermarkt 500 x 600 (Haus 500 x 300), Parkplatz 300 x 300, Backstein-Fabrik 400 x 300, Fabrikhalle 500 x 300, Gießerei 400 x 400, Logistikhalle 500 x 400 (Haus 500 x 300), Altes Lagerhaus 300 x 200, Wellblech-Lager 200 x 200.
- **Unzerstörbar, auch durch die Atombombe:** Wasser, Hauptgebäude, Stadtmauer, Stadttor, Mauerturm, Torbogen, Tankstelle.
- **Zerstörbar ohne Einnahme:** Marktplatz 600 je Teil, Marktstand und Kiosk 220, Säulengang 1.200, Container 1.500, Betonwand 1.200, Schanzkorb, Podest und großer Brunnen 900, Becken, Obelisk und Denkmal 700.
- **Bodentexturen (V766):** 32 Materialien, gemalt mit einem runden Pinsel von 50 bis 2.000 Durchmesser, Kante 0 % (weich) bis 100 % (hart), Deckkraft 5 bis 100 %. Je Punkt (alle 25) bis zu zwei Materialien. Nur Aussehen, keine Wirkung auf Regeln.
- Grenzen: 4.000 Teile, 300 Einheiten.

## Schräg und rund (31.12.2026)
- **Frei drehen:** Jedes Gebäude und jedes feste Teil lässt sich in jedem Winkel aufstellen (Regler „Drehung“ 0–359°, R = 15°, Umschalt+R = zurück). Auf den Vierteln (0, 90, 180, 270) liegt alles wie bisher im Raster; schräg liegt es auf Zehnerschritten (Umschalt: ganz frei). R überspringt Winkel, in denen kein Platz ist.
- **Regeln:** Ein schräges Haus steht für die Regeln da, wo seine Wände sind (Laufen, Schüsse, Sicht, Nebel, Besetzen, Dachstellungen, Einsturz): `public/tilt.js`. In der Liste `b.city` bleiben x, y, hw, hh der gerade Kasten darum; dazu kommen rot, cs, sn, ow, oh. Häuser auf den Vierteln tragen diese Felder nicht und rechnen genau wie vorher.
- **Kurvenstraßen:** Bei einer Straßenart „Verlauf: Kurve“ wählen, Anfang A und Ende B klicken (oder von A nach B ziehen). Zwischen beiden liegen 3 bis 7 Knoten zum Ziehen. Die Linie geht durch die Enden und die gezogenen Knoten und biegt dabei so wenig wie möglich (`road-knots.js`); die freien Knoten verteilen sich gleichmäßig darauf. Rechtsklick auf einen gezogenen Knoten lässt ihn wieder los. Knoten lassen sich auch mit „Auswählen“ ziehen, dort auch Breite ändern und löschen. Vor dem zweiten Klick bricht Rechtsklick oder Esc ab.
- **Einrasten:** Anfang und Ende einer Kurve halten sich an den Enden anderer Straßen (dann läuft die neue ohne Knick weiter) und auf deren Mittellinie (Abzweig, Kreuzung). Das gilt für Kurven, Rasterstraßen und Feldwege. Umschalt beim Ziehen dreht in 15°-Schritten. Ein Klick auf ein Ende beginnt dort die nächste Straße.
- **Raster (Taste G):** Eingeschaltet rasten Kurvenpunkte, Teile, Einheiten, Lineal, Texturpinsel und Bereich ein (Punkte in 50er-Schritten); ausgeschaltet liegt alles frei. Straßen haben vor dem Raster Vorrang.
- Format: `map.roads = [{ k, n, p: [[x, y], …], c?: Knoten, h?: gezogene Knoten }]`, höchstens 200 Straßen mit je 60 Punkten und 12 Knoten. Ältere Straßen ohne Knoten bekommen ihre Punkte als Knoten.
- Kurvenstraßen sind nur Bild, wie die Straßen im Raster. Über Wasser hören sie auf; dort trägt eine gemalte Brücke den Weg.

## Spielertext
Deutsch: „Map-Editor“, „Testen“, „Zurück zum Bauen“, Namen der Bausteine. Englisch: „Map editor“, „Test“, „Back to building“. Alle Namen stehen zweisprachig in `public/map-assets.js`.

## Sieg
Wie im Duell-Simulator: Wer zuletzt noch Einheiten hat, gewinnt das Testgefecht. Es zählt in keiner Statistik.

## Gehört nicht dazu
Mehrspieler auf eigenen Karten, Karten teilen über den Server, eigene Siegbedingungen.

## Gelände und großer Funkturm (Bene 31.12.2026)

Höhen (Heben, Senken, Glätten, Ebnen, Rampe, Treppe, Leiter) stehen in `gelaende-hoehen.md`, der große Funkturm (Gruppe Öffentlich, höchstens einer je Karte) in `grosser-funkturm.md`.
Lage und Breite der beiden Basen: `basis-im-editor.md`.

Behoben am 31.12.2026: Klicken, Setzen und Kamera treffen den gesehenen Boden (`groundHit` in `terrain.js`, Test `boden-treffer`); Absturz im Match bei Karten mit „Haus mit Garten“, Supermarkt oder Logistikhalle; Straßen verschwinden weder von weit weg (`GROUND_ORDER` in `ground-paint.js`: Boden, Farbe, dann alles andere) noch über abgesenktem Boden (`plain-geo.js`: Loch in der Sandebene unter dem Feld, Test `ebene-loch`).

## Citadel, Prototyp der neuen Classic-Karte (Bene 31.12.2026)

- `public/maps/citadel.json`, gebaut von `tools/map-citadel.mjs` (Zahl am Ende = Verteilung der Häuser), im Editor unter „Laden“ als Vorlage (erst beim Anklicken geholt). 20000 × 10000, ohne Spiegelung. Seit dem 31.12.2026 steht sie auf dem Testsystem auch in der Kartenauswahl (`citadel.md`; live erst mit dem Ja von beiden). Elf ihrer Teile (Stadtmauer, Mauerturm, Statuen, Parkplatz, Treppe, Markt u. a.) brauchen eine Zeichnung im Stil „2050“ (`test/scenery-2050.test.ts`); bis dahin sehen sie dort aus wie im Standard.
- Altstadt, Neustadt, Gartensiedlung, Dorf; Krankenhaus mit Ringstraße und Gärten; Gewerbepark am Hafen; Funkturm auf dem Hügel in der Mitte; Zitadelle auf dem Felsen als abgelegener Ort; Fluss mit fünf Brücken.
- Von der KI gewählt: die ganze Gestaltung. Eine Karte zum Teilen darf höchstens 600 KB groß sein (`MAP_BODY_MAX`), diese hat 548.

## Vostokgorod als Vorlage (Bene 31.12.2026)

`public/maps/vostokgorod.json`, gebaut von `tools/map-vostokgorod.mjs` bei laufendem Dev-Server: 30.600 × 22.100, alle 37 Gebäude, Fluss mit drei Brücken, Bäume, Autos, Laternen, zwei Funkmasten. Licht und Umland sind im Editor die der Wüste (von der KI so gelöst), das Original spielt man über die Community-Karten. Karten dürfen dafür jetzt bis 32.000 × 24.000 groß sein.

## Erweitern
| Was | Wo |
|---|---|
| Neue Bodentextur | Zeile am Ende von `GROUNDS` (`map-ground.js`), Bild mit `node tools/ground-photos.mjs` |
| Neues Deko-Stück | Zeichnung in `PIECES` (`plaza-models.js`) oder `DRAW` (`map-models.js`), Zeile in `map-assets.js` mit derselben id |
| Neues großes Haus | Funktion in `big-houses.js`, `public-houses.js` oder `work-houses.js` (Bauteile in `arch-kit.js`), Zeile mit `model(...)`: Größe, Stockwerke, Dachstück für die Fahne |
| Teil mit offenen Wegen | `boxes` in der Zeile: nur diese Rechtecke stehen im Weg |
| Haus mit Hof | `body` in der Zeile (der Teil, der Haus ist) und eine Zeichnung `<id>Yard` in `YARDS` (`work-houses.js`) |
| Deko, die mitkommt | `with` in der Zeile: Baustein, Ort, Drehung und wie oft er da ist (`partsOf` in `map-data.js`) |
| Neue Straßen- oder Belagsart | Name in `LAYERS`, Bild in `PAVE` (`base-roads.js`) oder `paveCell` (`plaza-models.js`) |
| Neue Ebene | `LAYERS`, `LAYER_AT`, `LAYER_NOT`, Bild in `map-view3d.js`, Wirkung in `mapCity` (`map-data.js`) |
| Neue Kartenregel | `map-data.js` (ohne 3D, läuft auch in node) |

Format der Karte: Kopf von `map-data.js`. Es trägt eine Versionsnummer; `cleanMap` liest alte und fremde Karten und wirft Unbekanntes weg.

Prüfen: `npx vitest run test/map-editor.test.ts` (Regeln) und `node test/map-editor-check.mjs` (zeichnet jeden Baustein in jeder Form im Browser).

**Kreuzungen.** Wo sich befestigte Straßen (Asphalt, Betonplatten, Terrakotta) kreuzen oder eine auf die andere stößt,
setzt das Bild von selbst eine Kreuzung: offene Fläche mit runden Ecken, auf jedem Arm Zebrastreifen, Haltelinie und
Ampel (breite Straßen mit Ausleger). Gerechnet in `junctions(map)` (map-data.js), gezeichnet in `junctionMesh`
(map-models.js). Nur Bild, keine Regel liest es. Feldwege bekommen keine. Eine Straße, die spitz (unter 25°) in eine
andere einläuft, gilt als Einfädelung und bekommt keine.

## Entscheidungen
- Bene (31.12.2026): Straßen diagonal und in richtigen Bögen bauen, Gebäude frei drehen. Von der KI gewählt: Bedienung, 15°-Schritte, Grenzen für Kurvenstraßen.
- Bene (31.12.2026): Kurven mit A und B und Knoten zum Ziehen, sauber verbindbar, gleichmäßig; Raster für alles zuschaltbar. Von der KI gewählt: 3 bis 7 Knoten, Art der Linie, Anschluss bis etwa 80° ohne Knick, Rasterweite 50, Pinsel eingeschlossen.
- Bene (24.12.2026): Editor aus allen vorhandenen Bausteinen, freie Maße, Raster 100, Flüsse und Brücken, Start in leerer Wüste, Einheiten und Gefechte wie im Duell-Simulator, Zugang über das Hauptmenü.
- Bene (24.12.2026): größere Wohnhäuser, öffentliche Gebäude, Beläge für Plätze, viel Deko; 2, 3 oder 4 Straßenzellen nebeneinander werden eine große Straße, ebenso Feldwege.
- Bene (25.12.2026): Supermarkt mit Parkplatz, kleine Wohnhäuser, Fabrikhallen, Lagerhäuser.
- Bene (25.12.2026): Die Karte von Classic liegt als Vorlage unter „Laden“ (`public/maps/classic.js`); Änderungen daran wirken nicht auf das Spiel.
- Von der KI gewählt: Auswahl und Aussehen der Gebäude, alle Lebenspunkte und Größen, Grenzen der Kartengröße, die vier Ansichten je Deko-Stück, was unzerstörbar ist.
- Bene (25./26.12.2026): 22 Orient-Gebäude (Moschee und Minarett nahm Bene am 26.12.2026 wieder heraus: man könnte sie zerstören), Feldweg-Kurven, Strg heftet bündig an, Rechtsklick ohne Ziehen löscht, der Drahtzaun sperrt den Weg (600 Leben, Schüsse gehen durch), Vorlagen „Classic Alternativ“ und „Big City Standard“.
- Bene (27.12.2026): Vorlage „CLASSIC V2“ unter „Laden“ (`public/maps/classic-v2.js`), die gekürzte Karte des neuen Classic. Änderungen im Editor wirken nicht auf das Spiel; die Datei selbst ist aber die Spielkarte.
- Bene (29.12.2026): Vorlage „Classic V3“ (`public/maps/classic-v3.js`), Kopie der Karte des neuen Classic, wie sie im Match steht: `classic-v2.js` samt Vorfeld aus `classic-front.js` (Feldwege, Tankstellen, Funkmasten, Felder). Von der KI gewählt: feste Kopie; das Spiel liest sie nicht, spätere Änderungen an der Spielkarte kommen nicht hinein.
- Bene (27.12.2026): Reichweitenkreis beim Platzieren (vor und nach dem Klick) und beim Anklicken einer Einheit (`reachOf` in `map-data.js`, `reach` in `map-editor.js`). Von der KI gewählt: die zuletzt gesetzte Einheit behält einen dünnen Kreis, kein Kreis im Testkampf.

## Saubere Einmündungen und echte Zebrastreifen (Bene 31.12.2026)

- Wo Straßen zusammentreffen, zeichnet das Bild dort nur noch die offene Fläche; die Straßen selbst enden an ihrem Rand (`cuts`, `cutLine` in `map-data.js`). So ragt keine Linie und kein Straßenende mehr hinein.
- Flache Abzweigungen sind zwei Arme, die Kreuzung beginnt dort, wo sie auseinander sind. Zwei Straßen, die sich im Winkel an den Enden treffen, werden ohne Markierungen verbunden (`bends`).
- Zebrastreifen: viele schmale Streifen längs der Straße mit gleich breiten Lücken.
- Von der KI gewählt: Streifenmaße, Grenze der Abzweigung (höchstens 700 Einheiten), die Verbindung am Knick. Nur Darstellung.
- Radieren: unveränderte Kurven werden nicht mehr neu gebaut, der Kurvenbau und die Kreuzungssuche sind schneller.
- Pinsel bis 1000 (Kurvenstraßen weiter höchstens 500, mehr Spuren gibt es nicht).

## Einnahmebereich je Gebäude (Bene 31.12.2026)

- Für jedes Gebäude, das man einnimmt, außer Wohnhäusern (`shapes(a)` in `map-town.js`): im Editor das Gebäude wählen, dann „Einnahmebereich“. Kreis (Radius 60 bis 1500) oder Form mit 3 bis 24 Knoten; Knoten ziehen, auf einer Kante klicken fügt einen hinzu, Rechtsklick entfernt ihn. „Standard“ nimmt die Angabe wieder weg.
- Gespeichert am Gegenstand als `zone` (`{ r }` oder `{ p: [[x, y], …] }`, um die Mitte des Gegenstands, dreht mit ihm). Geometrie ohne DOM und ohne Regeln: `take-area.js` (`cleanZone`, `areaIn`, `areaSpots`). Regeln: `areaAt` in `map-town.js`, `houseIn`/`houseArea`/`areaStand` in `houses.js`, Außenposten und großer Funkturm in `outpost.js`. Bild: `zoneFor` in `city3d.js`.
- Ohne `zone` gilt alles wie vorher (offizielle Karten unverändert, Prüfsummen gleich).
- Von der KI gewählt: die Grenzen (60 bis 1500, 3 bis 24 Knoten), Standardumriss = Grundriss + 90, Stehplätze im 40er-Raster, an Häusern mit eigener Form klopft kein Erpresser an.
- **Abschlussfeld**, geprüft in `test/einnahmebereich.test.ts`: (1) eine Form, die sich selbst kreuzt oder zu klein für einen Mann ist, wird beim Laden verworfen; (2) eine Form, die neben dem Haus liegt: Einheiten gehen dorthin und nehmen dort ein, nicht an der Mauer; (3) zwei Seiten in derselben Form: Streit wie im Standardbereich, niemand nimmt ein.

## Eigene Asset-Gruppen, Reiter „Eigene“ (Bene 31.12.2026)

- „Bereich“ aufziehen, dann „Als Asset speichern“: Gebäude, Deko, gemalte Flächen (Wasser, Brücke, Straße, Platz), Kurvenstraßen und Bodentexturen im Rechteck werden unter einem Namen gespeichert und stehen im Reiter „Eigene“. Anklicken, mit R in Vierteldrehungen drehen, setzen. Das X auf der Karte löscht die Gruppe.
- `map-stamp.js` (ohne DOM): `cut`, `turned`, `paste`, `cleanStamps`. Gespeichert im Browser (`wf_stamps`), nicht in der Karte: eine gesetzte Gruppe ist danach gewöhnlicher Karteninhalt.
- Von der KI gewählt: höchstens 60 Gruppen, Seite höchstens 4000, ein Gegenstand gehört nach seiner Mitte dazu, keine Einheiten und keine Höhen in einer Gruppe, nur Vierteldrehungen.
- Test `test/map-stamp.test.ts`.

## Vostokgorod (Bene 31.12.2026)

- Reiter „Vostokgorod“: die Stadt der Karte Vostokgorod als Einzelstücke. Wohnhäuser (Plattenbau 5 und 9 Etagen, Ziegelblock, Putzbau, Wohnhochhaus, Altbau), Gebäude zum Einnehmen (Krankenhaus, Schule, Kaufhaus, Fabrik, Kesselhaus, Garagenreihe, Trafohaus), zehn Autos und Wracks, Bäume und Straßenmöbel.
- Tabelle: Zeilen mit `g: 'east'` und Feld `east` in `map-assets.js`; Maße aus `ost/plan.js` im echten Maßstab (34 Einheiten = 1 m, `EAST_M`). Regeln: `eastBox`/`wingsOf` in `map-town.js` (ein Gebäude = ein Komplex aus Hauptteil und Flügeln, echte Dachhöhe `roofZ` für Sicht und Dachstellungen). Bild: `east-assets.js` lädt die Module aus `ost/` erst, wenn ein solches Stück gebraucht wird; die Palette wartet darauf (`whenEast`).

| Gebäude | Bonus (wie auf Vostokgorod) | Wert |
|---|---|---|
| Krankenhaus | `hospital` | groß |
| Schule | `school` | groß |
| Kaufhaus | `shop` | groß |
| Fabrik | `factory` | Industrie (3) |
| Kesselhaus | `boiler` | Industrie (3) |
| Garagenreihe | `garage` | nach Stockwerken |
| Trafohaus | `sub` | nach Stockwerken |

- Autos sind niedrige Hindernisse (600 HP, Laster 1500), Bäume und Möbel Deko mit Radius wie die übrige Deko.
- Von der KI gewählt: eigener Reiter, Auswahl und Namen der Stücke, die Boni der Stadt gelten auch für die Einzelstücke, Fabrik und Kesselhaus zählen als Industrie, die 20-s/60-s-Einnahmezeiten von Vostokgorod gelten auf Editor-Karten nicht (dort die üblichen Zeiten), Flügel fallen nur mit dem Hauptteil.
- **Abschlussfeld**, geprüft in `test/east-assets.test.ts`: (1) ein gedrehtes Krankenhaus: Hauptteil und beide Flügel drehen mit, bleiben ein Haus, zählen einmal; (2) Wohnhäuser bekommen keinen formbaren Einnahmebereich und keinen Bonus; (3) eine Karte ohne solche Stücke hat kein solches Haus, die Prüfsummen der Simulation sind gleich (`tools/tactics-measure.mjs hash`).

## Bonus eines Gebäudes wählen (Bene 01.01.2027)

- **Zweck:** Wer eine Karte baut, bestimmt selbst, welches Gebäude sich lohnt. Gilt für jedes einnehmbare Gebäude außer Wohnhäusern.
- **Werte:** Heilung 1 HP/s, Einheiten 10 % billiger, Fahrzeuge 10 % billiger, Öl 2/s, Commander-XP 10 %, Geld 100 $/s; „Keiner“ nimmt den üblichen Bonus weg, „Standard“ lässt ihn.
- **Spielertext:** Reihe „Bonus“, Wirkung beim Darüberfahren; in der Partie Rädchen und Fenster wie bei den übrigen Bonusgebäuden. Einnehmen dauert wie dort 20 s.
- **Entscheidungen:** alte Karten bleiben gleich (kein Feld = üblicher Bonus); Werte und Namen von der KI gewählt.
- **Abschlussfeld**, geprüft in `test/map-boon.test.ts`: (1) zwölf Gebäude mit Rabatt machen nichts kostenlos (höchstens 50 %); (2) ein Wohnhaus oder ein unbekannter Wert in der Kartendatei bekommt keinen Bonus; (3) „Keiner“ am Krankenhaus nimmt die Heilung wirklich weg.
