# High-Quality-Modus und Texturen

**Problem:** Die Gebäude (Basis und Stadt) wirken flach, nicht wie echte Materialien. Befund beim Lesen des Codes (18.12.2026): Es gibt an den Gebäuden keine Canvas-Muster. Die Stadt besteht aus flach schattierten Dreiecken mit einer Farbe je Ecke, ohne Texturkoordinaten (`world-kit.js`). Die Basis besteht aus einfarbigen Teilen (`models3d.js` `mat()`) und Teilen mit Eckenfarben (`base-*.js`).
**Intent:** Im High-Quality-Modus (`HQ.on` in `public/perf.js`) zeigen alle Gebäude echte Oberflächen. Normalmodus und Performance-Modus bleiben Bild für Bild gleich.
**Goal:** Jedes Material an einem Gebäude hat im HQ-Modus eine echte Oberfläche (Farbdetail, Unebenheit, Glanz), nahtlos, ohne sichtbare Wiederholung auf Hausgröße, im gleichen Wüsten-Look. Beleg: Bilder normal gegen HQ je Gebäudegruppe, auch aus der Nähe (Zoom 14).

## Plan

1. **Material je Fläche.** Der Welt-Baukasten merkt sich je Dreieck, woraus es ist (`mt(M.wood)` in `world-kit.js`, Tabelle `public/world-mats.js`, Attribut `aMat`). Die Zeichenfunktionen der Stadt setzen das Material vor jeder Teilgruppe. Prüfung: `test/hq-geo.mjs` bildet eine Prüfsumme über alle Ecken, Normalen und Farben; sie muss vor und nach dem Markieren gleich sein.
2. **Oberfläche ohne Texturkoordinaten.** `public/hq-tex.js` legt die Bilder nach der Lage der Fläche auf (drei Blickachsen, gemischt nach der Flächenrichtung). Das Bild färbt nicht, es moduliert: Farbdetail ist ein Verhältnis um 1 und multipliziert die vorhandene Farbe. Palette, Teamfarbe, Auswahlmarkierung und das Abdunkeln plattgefahrener Dinge bleiben dadurch erhalten. Unebenheit kippt die Flächenrichtung, Glanz gibt ein Glanzlicht der Sonne (mit Schatten). Gegen sichtbare Wiederholung wird dasselbe Bild siebenmal größer schwach darübergelegt.
3. **Nur im HQ-Modus.** Der Shader wird erst verändert und die Bilder erst geladen, wenn `HQ.on` gilt (`hqSet` aus `R.setQuality`). Beim Ausschalten werden die Bilder freigegeben und die alten Shader gelten wieder. Wechsel ohne Neuladen.
4. **Basis.** Die Basis-Teile sagen nicht, woraus sie sind. `public/hq-base.js` liest das Material aus der Farbe: zuerst aus den Namen der Paletten in `base-*.js` (STEEL, CONC, GLASS …), sonst nach einer Faustregel. Im HQ-Modus bekommt jedes Teil eine Kopie seines Materials mit Oberfläche; beim Ausschalten kommt das Original zurück.
5. **Bilder.** 27 Oberflächen von Poly Haven (CC0), je 1024 × 1024. `tools/hq-textures.mjs` lädt sie und rechnet je Oberfläche zwei Dateien nach `public/textures/hq/`: Farbdetail (WebP) und Unebenheit + Rauheit (JPG). Lizenzen: `docs/lizenzen-texturen.md`. Download erst nach Bens Ja.
6. **Abnahme.** `test/world-shots.mjs` mit `HQ=1` (HQ-Modus) und `PERFMODE=1` (Performance-Modus); Bilder normal gegen HQ je Ansicht; Gegenprobe, dass Normal- und Performance-Modus pixelgleich zum Stand vorher sind; Bildrate und Texturspeicher messen.

## Bestand

Die vollständige Tabelle (Gebäudeteil, Datei, bisher, Material) steht in `docs/packages/hq-texturen-bestand.md`.

## Stand (18.12.2026, abends)

- Gebaut und auf `staging`: Material je Fläche in der ganzen Stadt, HQ-Shader, Basis-Zuordnung, 27 Oberflächen von Poly Haven (Ben: „Ja, laden“, 18.12.2026), Werkzeuge.
- Bilder im Repo: 54 Dateien, 18,8 MB (`node tools/hq-textures.mjs build <ordner>`, letzte Zeile). Die Quellbilder (52,2 MB) liegen nicht im Repo.
- Belegbilder: `docs/packages/hq-texturen/normal-gegen-hq.jpg` (neun Ansichten, links normal, rechts HQ) und `nah-normal-gegen-hq.jpg` (drei Nahaufnahmen).

### Messwerte

| Was | Wert | Befehl |
|---|---|---|
| Prüfsumme der Welt-Geometrie vor und nach dem Markieren | `1b726d69`, mit eingestürzten Häusern `e5e671e0` | `node test/hq-geo.mjs`, `node test/hq-geo.mjs fall` |
| Dreiecke ohne Material | 2,7 % (Lampen, dunkle Öffnungen, Wasser) | `node test/hq-geo.mjs` |
| Umschalten an, aus, an | 307 Stadt-Teile und 73 Basis-Teile wechseln, nach „aus“ 0 MB | `node test/hq-switch.mjs` |
| Texturspeicher im HQ-Modus | 280 MB mit 42 Bildern (Grenze 400 MB) | `node test/hq-switch.mjs` |
| Bildzeit, 150 Einheiten in der Stadt, 1600 × 900, Platzhalter-Bilder | normal 4,3 bis 6,9 ms, HQ 4,3 bis 5,1 ms im Mittel (über 60 Bilder je Sekunde) | `node test/world-shots.mjs perf`, mit `HQ=1` |
| Tests | 545 von 545 | `npx vitest run` |

### Offen

- Gegenprobe „Normal- und Performance-Modus pixelgleich“ geht per Bildvergleich nicht: zwei gleiche Läufe weichen durch Wind und Rauch schon um 0,1 bis 3,3 % der Pixel ab (`node test/shot-diff.mjs`). Belegt ist: Geometrie unverändert, ohne HQ trägt kein Shader die Oberflächen (`hq-switch`: 0 Programme), Normalbild angesehen. Vom Performance-Modus gibt es kein Bild von vorher.
- Bildzeit ist bei 1600 × 900 gemessen, nicht bei 1080p, und nicht auf einem schwächeren Rechner.
- Bleiben flach: drehende Basis-Teile (Radar, Rotoren, Pumpe), halb durchsichtige Teile, fliegende Trümmer, Befestigungen, Zelte und Lager der Einheiten (MG-Nest, Sammellager; gehören zu den Einheiten-Modellen).
- Der Boden (Sand, Straßen) ist kein Gebäude und unverändert.
- Kein Vergleich gegen ein Referenzfoto eines Wüstenhauses (kein Foto geladen; Beurteilung nur am Bild selbst).
- Basis: Die Zuordnung Farbe → Material ist eine Faustregel; einzelne Teile können das falsche Korn tragen.
- Karte `hq-modus` steht nur auf `staging`, nicht auf `main` (Auftrag: nie auf `main` pushen).

## Nachträge von Ben (18.12.2026): Varianz, Szenenwirkung, ganze Auswahl, färbbare Stoffe

**Problem:** Eine Oberfläche je Materialname reicht nicht; liegt dasselbe Bild auf Dach, Wand und Boden, wirkt die Stadt wie tapeziert. **Intent:** Jede Fläche zeigt, was sie ist, Nachbarhäuser unterscheiden sich, Stoffe bleiben färbbar. **Goal:** Rolle vor Material, mindestens drei Fassungen je Hauptmaterial, Verwitterung in der Fläche, Abnahme als Szene.

### Gebaut (ohne neue Bilder)

1. **Variante je Haus** (`mv` in `world-kit.js`, zwei Bits in `aMat`): Jedes Haus trägt eine von vier Fassungen. Ein Haus nimmt die Fassung, die seine vier nächsten Nachbarn am wenigsten tragen (`city3d.js`, aus Lage und Seed, kein Zufall). Die Fassung wählt je Material ein anderes Bild, legt es größer oder kleiner (Faktor 1 · 1,3 · 0,82 · 1,12), versetzt es und tönt Wand und Dach leicht.
2. **Verwitterung in der Fläche** (nur Wand-Materialien): Schmutz am Fuß der Wand mit unruhiger Kante, senkrechte Laufspuren, hellere Oberkanten.
3. **Stoffe färbbar:** Stoffbilder geben nur Hell und Dunkel (Gewebe, Schmutz), nie Farbe. Die Fahnen der Häuser haben im HQ-Modus ein Gewebe; ihre Farbe bleibt die Teamfarbe. Geprüft mit drei Farbpaaren, zur Laufzeit umgeschaltet (`node test/hq-cloth.mjs <ordner>`, Bild `docs/packages/hq-texturen/stoff-teamfarben.jpg`).
4. **Szenen:** drei komponierte Ansichten in `test/world-shots.mjs` (`alley`, `roofs`, `market-near`); Montage `docs/packages/hq-texturen/szenen-normal-gegen-hq.jpg`, Gasse groß in `gasse-hq.jpg`.

### Rolle gegen Material (vier Fassungen je Rolle, Kachelgröße in Baukasten-Einheiten; ein Geschoss ist 58)

| Rolle | Material | Bild je Fassung 0 · 1 · 2 · 3 | Kachel |
|---|---|---|---|
| Wand (Hausputz) | plaster | clay_plaster · yellow_plaster · beige_wall_001 · plastered_wall_04 | 70 |
| Wand alt, Flicken, Sockel | plasterOld | rough_plaster_broken · damaged_plaster · worn_cracked_plaster · rough_plaster_brick_04 | 90 |
| Brüstung, Mauerkrone, Treppenwange | plasterCrack | cracked_concrete · worn_cracked_plaster · rough_plaster_broken · damaged_plaster | 55 |
| Lehmziegel (Gartenmauer, freiliegende Stellen) | mudbrick | white_sandstone_bricks_03 · mixed_brick_wall · brick_wall_10 · rough_plaster_brick_04 | 50 |
| Gewände, Simse, Stufen | sandstone | sandstone_blocks_05 · large_sandstone_blocks · patterned_clay_wall · white_sandstone_bricks_03 | 60 |
| Flachdach | roofFlat | dry_ground_01 · gravelly_sand · dry_ground_01 · sandstone_cracks | 70 |
| Boden: Pflaster, Brunnenrand | paving | cobblestone_floor_08 · cobblestone_floor_08 · cobblestone_floor_08 · cobblestone_floor_08 | 60 |
| Boden: Sand, Sandwehen | sand | gravelly_sand · gravelly_sand · gravelly_sand · gravelly_sand | 70 |
| Fels, Trümmerbrocken | rock | sandstone_cracks · sandstone_cracks · sandstone_cracks · sandstone_cracks | 60 |
| Altes Holz (Türen, Balken) | woodOld | weathered_planks · old_planks_02 · brown_planks_05 · wooden_gate | 46 |
| Bretter (Kisten, Stände) | woodPlank | weathered_brown_planks · raw_plank_wall · brown_planks_05 · old_planks_02 | 40 |
| Bemaltes Holz (Läden) | woodPaint | wood_peeling_paint_weathered · wood_shutter · wood_peeling_paint_weathered · wooden_gate | 44 |
| Stoff (Markisen, Wäsche, Fahnen) | cloth | rough_linen · hessian_380 · rough_linen · hessian_380 | 14 |
| Grober Stoff (Zelte, Planen, Säcke) | canvas | hessian_380 · rough_linen · hessian_380 · hessian_380 | 16 |
| Basis: glatte Wand | wallBase | concrete_wall_008 · concrete_wall_008 · concrete_wall_008 · concrete_wall_008 | 120 |
| Basis: Beton | concrete | dirty_concrete · dirty_concrete · dirty_concrete · dirty_concrete | 100 |

### Bild gegen Einsatzort (aus `public/world-mats.js` erzeugt)

| Bild | verbaut in Material |
|---|---|
| clay_plaster | plaster, clay |
| rough_plaster_broken | plasterOld, plasterCrack |
| cracked_concrete | plasterCrack |
| white_sandstone_bricks_03 | mudbrick, sandstone |
| sandstone_blocks_05 | sandstone |
| sandstone_cracks | rock, roofFlat |
| dirty_concrete | concrete |
| concrete_floor_worn_001 | concreteFloor |
| weathered_planks | woodOld |
| weathered_brown_planks | woodPlank |
| raw_plank_wall | woodPlank, woodNew |
| wood_peeling_paint_weathered | woodPaint |
| rough_linen | cloth, canvas |
| hessian_380 | cloth, canvas |
| dirty_carpet | rug |
| green_metal_rust | metalPaint |
| rusty_metal_02 | rust |
| corrugated_iron_02 | corrugated |
| rusty_metal_sheet | steel |
| dry_ground_01 | roofFlat, ash |
| clay_roof_tiles_02 | rooftile |
| gravelly_sand | roofFlat, sand |
| cobblestone_floor_08 | paving |
| brown_leather | leather |
| thatch_roof_angled | straw, leaf |
| rubberized_track | rubber |
| palm_tree_bark | bark |
| worn_cracked_plaster | plasterOld, plasterCrack |
| patterned_clay_wall | sandstone |
| damaged_plaster | plasterOld, plasterCrack |
| yellow_plaster | plaster |
| beige_wall_001 | plaster |
| plastered_wall_04 | plaster |
| large_sandstone_blocks | sandstone |
| brick_wall_10 | mudbrick |
| mixed_brick_wall | mudbrick |
| rough_plaster_brick_04 | plasterOld, mudbrick |
| concrete_wall_008 | wallBase |
| brown_planks_05 | woodOld, woodPlank |
| old_planks_02 | woodOld, woodPlank |
| wooden_gate | woodOld, woodPaint |
| wood_shutter | woodPaint |

### Kritische Runde (drei Stellen, die am ehesten billig wirkten)

1. Mauerkronen mit riesigen Rissen wie Marmor: Kachel von 80 auf 55, Farbdetail von 0,8 auf 0,65.
2. Dächer aller Häuser von oben gleich braun: Dächer werden jetzt je Fassung getönt und tragen drei verschiedene Bilder.
3. Fensterscheiben zu hell und blau: Himmelsspiegelung halbiert. Bleibt sichtbar bläulicher als im Normalmodus.

### Stand nach dem zweiten Download (18.12.2026, Ben: „Ja, laden“)

- Alle 15 fehlenden Bilder aus Bens Auswahl sind geladen und verbaut: jetzt 42 Bilder, 84 Dateien, 26,5 MB im Repo (`node tools/hq-textures.mjs build <ordner>`, letzte Zeile). Jedes Bild hat einen Einsatzort (Tabelle oben).
- Texturspeicher im HQ-Modus: 280 MB (`node test/hq-switch.mjs`). Farbdetail bleibt 1024 × 1024, Unebenheit und Rauheit werden beim Laden auf 512 × 512 verkleinert.
- Neues Material `wallBase` für die glatten sandfarbenen Wände der Basis (Bild concrete_wall_008).
- `tools/hq-textures.mjs` lädt und rechnet nur noch, was in `public/textures/hq/` fehlt.
- Fehler beim Einbau: Die 27 ersten Quellbilder (52,2 MB) wurden einmal versehentlich erneut geladen und sofort wieder gelöscht.

### Offen aus den Nachträgen

- Referenzfoto einer Wüstenstadt fehlt (wäre ein Download).
- Reihe aller Stoffteile in vier Farben nebeneinander fehlt; belegt sind Fahnen und Markisen-Streifen in drei Farbpaaren.
- Die Streifen der Fahnen-Markisen und die Fahnenmasten (Sammelnetz aus Quadern) haben kein Gewebe, weil Stoff und Holz dort ein Material teilen.
- Gasse „aus Augenhöhe mit der Folgen-Kamera“: aufgenommen mit flacher freier Kamera (Zoom 14, Neigung 0,14), nicht mit der Folgen-Kamera.
- Varianten gelten je Haus. Gegenstände am Boden (Kisten, Stände, Mauern) und die Basis tragen immer Fassung 0.

## Fehler: im echten Spiel luden die Bilder nie (18.12.2026, von Ben im Testsystem gefunden)

**Problem:** Ben schaltete im Testsystem den High-Quality-Modus ein und sah an den Gebäuden keinen Unterschied. **Intent:** Mit HQ sehen Wände, Dächer, Holz und Stoff sichtbar anders aus. **Goal:** Bildvergleich desselben Hauses im echten Spiel, HQ aus gegen an.

**Ursache:** `game.js` setzt `HQ.on` selbst (beim Laden und im Schalter der Optionen) und ruft danach `R.setQuality({hq})`. `setQuality` verglich `hq` mit `HQ.on`, sah deshalb nie einen Wechsel und rief `hqSet` nie auf. Der Weltbetrachter und `test/hq-switch.mjs` rufen `hqSet` direkt, darum fiel es dort nicht auf. Meine Abnahme lief nie im echten Spiel.

**Korrektur:** `setQuality` vergleicht jetzt mit dem Zustand von `hq-tex.js` selbst (`hqWanted()`).

**Beleg (`node test/hq-game.mjs <ordner>`, echtes Spiel gegen den leichten Bot über `npx wrangler dev`, Option per Klick):**

| Schritt | vorher (`OLD=1`) | jetzt |
|---|---|---|
| Option an: Anfragen nach `/textures/hq/` | 0 | 84, alle Status 200, 26,5 MB |
| Option an: `window.__hq` | on false, 0 Bilder | on true, 42 Bilder, 75 Materialien mit Bild, 280 MB |
| Option wieder aus | – | on false, 0 Bilder, 0 MB |
| Seite mitten im Spiel neu geladen (HQ gespeichert) | on false | on true, 42 Bilder, 75 Materialien |
| HQ schon vor dem Laden an (`wf_hq=1`) | on false | on true, 42 Bilder, 110 Materialien |
| Fehler in der Konsole | keine | keine |

Bild: `hq-texturen/spiel-aus-gegen-an.jpg` (oben Zoom 14, unten Zoom 5; links aus, rechts an).

Pixel-Differenz (Anteil der Pixel mit mehr als 12 von 255 Abweichung, 1600 × 900, pausiertes Spiel): nah aus gegen an 19,7 %, zwei Bilder ohne Änderung 1,4 %; normaler Zoom aus gegen an 16,1 %, ohne Änderung 2,9 %. Die Zahl enthält auch das schärfere Bild des HQ-Modus und Wind; „an gegen wieder aus“ weicht nah sogar 40,3 % ab, die Zahl taugt also nur als grober Hinweis, das Bild ist der Beleg.

**Entwickler-Anzeige:** `window.__hq` in der Konsole liefert `{on, wanted, bilderGeladen, materialienMitBild, speicherMB, fehler}`.

**Offen aus dieser Prüfung:**
- Bei normalem Zoom ist der Unterschied schwach (unteres Bildpaar). Ob die Wirkung dort stärker werden soll, entscheidet Ben.
- Die Stadt lag in den Bildern großteils unter dem Nebel; ein Bild mit eigenen Einheiten in der Stadt fehlt.
- Nicht eigens belegt: Häuser in der Fern-Stufe, ein Haus, das bei eingeschaltetem HQ einstürzt, und die Gegenprobe Normal- und Performance-Modus im echten Spiel (im Weltbetrachter belegt).

## Fleckige Wände und Flackern (18.12.2026, Ben nach dem ersten Blick im Testsystem)

**Problem:** Die Bilder wirkten „nur so fleckenhaft“: glatte Wand, darauf einzelne Rechtecke mit kräftigem Stein. Außerdem flackerten Flicken ineinander. **Intent:** einheitliche, schöne Flächen, mehr Vielfalt. **Goal:** Wand und Flicken eines Hauses wirken wie eine Fläche; kein Flackern.

**Ursache Flecken (gemessen):** Die Stärke von Hell und Dunkel der Bilder liegt weit auseinander: glatter Putz 0,04 (beige_wall_001 sogar 0,006), Flickputz 0,26 bis 0,34, Ziegel bis 0,58 (Standardabweichung der Helligkeit durch Mittelwert, 128 × 128, Tabelle `CONTRAST` in `world-mats.js`). Die Wand blieb also flach, die Flicken sprangen heraus.

**Korrektur:**
- Jedes Material hat eine Soll-Stärke (`EVEN` in `world-mats.js`: Hausputz 0,12, Flickputz 0,15, Ziegel 0,19, Flachdach 0,17, Stoff 0,07 …); der Anteil des Farbdetails wird je Fassung so gesetzt, dass jedes Bild sie erreicht (höchstens 2,8-fach).
- Eine gemeinsame weiche Tönung über die ganze Wand eines Hauses (dasselbe Bild für Wand und Flicken) bindet beides zusammen (`wash` in `hq-tex.js`).
- Vielfalt: dritte Putz-Fassung trägt gemusterten Lehm statt des fast leeren beige_wall_001 (das liegt jetzt auf Tontöpfen), dritte Dach-Fassung Lehmputz.

**Ursache Flackern:** Flicken, Ziegel und Risse liegen nur 0,3 bis 0,6 Bau-Einheiten vor der Wand, Flicken untereinander im selben Abstand. Der Tiefenpuffer (nah 0,3, fern 1500) kann das auf Entfernung nicht trennen. Im Normalmodus fiel es nicht auf, weil die Farben fast gleich sind.

**Korrektur:** Aufliegende Teile tragen eine Lage 1 bis 3 (`ly()` in `world-kit.js`, Attribut `aLay`, gesetzt in `world-house.js`); der HQ-Shader hebt jede Lage entlang der Flächennormale ab, mit der Entfernung wachsend. Die Geometrie selbst ist unverändert (Prüfsumme `1b726d69`), der Normalmodus liest `aLay` nicht.

Bild: `hq-texturen/flecken-vorher-nachher.jpg` (links vorher, rechts nachher).

**Offen:**
- Das Flackern ist an Standbildern nicht messbar; ob es in Bewegung weg ist, muss Ben im Testsystem ansehen.
- Straße und Boden des Schlachtfelds gehören nicht zum Baukasten der Gebäude und tragen kein HQ-Bild.
- Mehr verschiedene Bilder (weitere Stoffe, Dächer, Böden) wären ein neuer Download.

## Büsche neu, für alle Modi (18.12.2026, Ben)

**Problem:** Büsche und kleine Deko wirken neben den neuen Oberflächen hässlich und brechen das Bild. **Intent:** Die Deko passt zum Rest. **Goal (dieser Schritt):** Der Busch ist so fein gebaut wie die Palmen, in jedem Modus (Ben: „mach die mal doch für alle Modi … für die Büsche auch“).

- `bush()` in `world-plants.js`: 10 bis 12 Zweige aus einer Wurzel, die sich überneigen, jeder mit kleinen spitzen Blättern beidseits und ein bis zwei Seitentrieben; einzelne trockene Blätter, nach oben heller, bewegt sich im Wind. Etwa 330 Dreiecke (vorher Klumpen).
- Der Busch nimmt dem Zufallsgeber genau die Zahlen ab, die der alte nahm (der alte wird ins Leere gezeichnet). Darum steht alles, was danach gezeichnet wird, am alten Platz, und die Deko-Liste der Simulation ist unverändert.
- Der Normalmodus ändert sich damit bewusst (nur die Büsche). Neue Prüfsumme der Geometrie: `e9770a62` (vorher `1b726d69`), `node test/hq-geo.mjs`.
- Bildzeit Stadt mit 150 Einheiten, 1600 × 900: Median 4,6 / 4,2 / 4,0 ms (ganzes Feld, Zoom 6, Zoom 10), `node test/world-shots.mjs perf`.
- Tontöpfe tragen im HQ-Modus wieder das Lehmbild (das fast leere glatte Bild liegt auf einer Fassung der Basis-Wand).
- Bild: `hq-texturen/busch-vorher-nachher.jpg`.
- Falle beim Prüfen: Auf Port 8811 antwortete unter `127.0.0.1` ein fremder Server mit alten Dateien. Vor Bildern prüfen, ob die ausgelieferte Datei die eigene ist (`curl … | grep`).

**Offen:** Laternen, Markisen, Tontöpfe, Topfpflanzen und weitere kleine Deko sind noch nicht überarbeitet. Im Performance-Modus fehlt die weiche Deko ohnehin.

## Deko-Paket: Fahnen, Banner, Laternen (18.12.2026, Ben)

**Problem:** Kleine Deko, Fahnen und Banner wirken unfertig; Banner bewegen sich nicht passend zu ihrer Befestigung. **Intent:** Der HQ-Modus soll wie ein echter High-Quality-Grafikmodus wirken. **Goal:** Jede Deko-Art hat Oberfläche, Licht und Bewegung, die zum Rest passen.

Plan in Stufen:
1. Fahnen und Banner bewegen sich nach ihrer Befestigung (gebaut, dieser Abschnitt).
2. Laternen leuchten im HQ-Modus selbst (gebaut).
3. Oberflächen und feinere Modelle für Reifen, Tontöpfe, Markisen, Topfpflanzen, Kisten, Fässer (offen).
4. Lichtschein der Laternen auf Boden und Wand, Glanz auf Metall der Deko (offen).

Gebaut (`city3d.js`, gilt in allen Modi außer Performance, dort stehen die Tücher still wie bisher):
- Fahne: an einer Kante am Mast fest. Wellen laufen vom Mast zum freien Ende, schräg (die untere Ecke hängt nach), das ganze Tuch schwenkt langsam um den Mast, bei Flaute hängt es durch.
- Banner: an der Oberkante am Arm fest. Es pendelt, unten stärker, verdreht sich leicht, bläht sich in der Böe, kleine Wellen laufen nach unten.
- Die Falten werden beleuchtet (die Flächenrichtung folgt der Welle). Tuch feiner geteilt (16 × 6 statt 8 × 2 Felder).
- Befestigung sichtbar: Knauf, zwei Bindungen und Fuß am Fahnenmast; drei Ösen, Endknauf, Strebe und Fuß am Banner.
- Ob ein Tuch Fahne oder Banner ist, liest der Shader aus der Form (höher als breit = Banner). Während des Ein- und Ausrollens kann ein Banner kurz als Fahne zählen.
- Laternen und Lampen (`hq-tex.js`): die hellen Scheiben leuchten im HQ-Modus selbst, im Schatten so hell wie in der Sonne. Erkannt an der Farbe (Material ohne Bild, warmes Hellgelb).
- Bilder: `hq-texturen/fahnen-laternen.jpg`, `hq-texturen/banner-hq-gegen-normal.jpg`.

Von der KI gewählt: alle Wellenzahlen, Pendelweiten, Maße der Befestigungsteile, die Farbschwelle für Lampen.

## Deko-Paket Stufe 3: Töpfe, Reifen, Markisen (18.12.2026, Ben)

Gebaut, in allen Modi (Formen) bzw. nur HQ (Glanz):
- Tontöpfe (`jar` in `world-props.js`): 10 bis 12 Seiten statt 6 bis 8, mit Fuß, Bauch, bemaltem Band, Hals und Lippe.
- Reifen (`torus`, `tyrePile`): 16 × 6 Felder statt 8 × 4, Profilblöcke auf der Lauffläche, dunklere Innenseite.
- Blumentopf am Haus (`pot` in `world-house.js`): 10 Seiten, Fuß, gerollter Rand, Erde.
- Markise am Haus (`awning`): das Tuch hängt zwischen Wand und Stange durch, Zackenkante, Stange vorn, zwei Streben aus je zwei Brettern.
- Topf und Markise nehmen dem Zufallsgeber des Hauses keine Zahl mehr ab als vorher: das Haus dahinter bleibt, wie es war. Töpfe und Reifenstapel der Stadt haben ohnehin einen eigenen Zufallsgeber.
- HQ: mehr Glanz auf Ton (0,16), Gummi (0,12) und rostigem Eisen (0,3) in `world-mats.js`.
- Bild: `hq-texturen/deko-toepfe-reifen-markise.jpg`.

Nicht gebaut: Lichtschein der Laternen auf Boden und Wand. Grund: Die Szene spielt bei Tageslicht; ein Lichtkreis am Boden wäre in der Sonne falsch. Sinnvoll erst mit einer Abend- oder Nachtstimmung (Entscheidung Ben).

Von der KI gewählt: alle Profile, Seitenzahlen und Glanzwerte.

## Deko-Paket Stufe 4: Fässer, Kisten, Körbe (18.12.2026, Ben)

Gebaut, in allen Modi (`world-props.js`):
- Holzfass: 12 Seiten statt 8, runderer Bauch, vier Reifen statt zwei, überstehender Rand und Spund auf dem Deckel.
- Ölfass: 12 Seiten, gerollter Rand, Spund und Entlüftung auf dem Deckel.
- Kiste: vier Latten je Seite statt drei, zwei Querleisten mit Nagelköpfen auf dem Deckel.
- Korb: 10 Seiten, geflochtene Bänder, gerollter Rand.
- Der Marktstand ist unverändert: er zieht seine Zufallszahlen aus dem Strom der Stadt, eine Änderung würde alles dahinter verschieben.

Beleg, dass die Simulation unberührt ist: Die Deko-Liste, die die Simulation liest (`decoLayout` in `city3d.js`), ist gegenüber dem Stand vor allen Deko-Änderungen (`71c3c4a`) gleich: 1286 Einträge, Prüfsumme `fc3285b` vorher und nachher (im Browser auf `world-view.html` gerechnet).

Zahlen: Geometrie-Prüfsumme `7c3f7cc0`, 804.250 Dreiecke in der Stadt (`node test/hq-geo.mjs`). Bildzeit Stadt mit 150 Einheiten, 1600 × 900: Median 5,6 / 4,8 / 4,8 ms (`node test/world-shots.mjs perf`). Bild: `hq-texturen/deko-faesser-kisten.jpg`.

## Deko-Paket Stufe 5: Fahnen-Gewebe, Dach-Deko, Schatten, Nebel (18.12.2026)

**Problem:** Fahnen und Dach-Markisen, die den Besitzer eines Hauses zeigen, waren im HQ-Modus glatte Flächen. Wassertank und Klimagerät auf den Dächern waren grob. Dach-Deko steckte in Fahnen und Markisen. Schatten waren weich und kurz, der Nebel sah aus wie flache Scheiben.
**Intent:** Der HQ-Modus soll auch bei diesen Teilen hochwertig aussehen.
**Goal:** Gewebe in Teamfarbe sichtbar, Dach-Deko feiner, kein Ineinanderstecken am Fahnenplatz, Schatten schärfer und länger, Nebel mit mehr Körper und Bewegung. Normal- und Performance-Modus bei Schatten, Nebel und Gewebe unverändert.

1. **Gewebe:** Das vorhandene Stoffbild liegt jetzt in fester Größe auf Fahnen, Bannern und den Streifen der Dach-Markisen (`FLAT_FINE` in `hq-tex.js`), nur als Hell und Dunkel, die Teamfarbe bleibt. Die Markisen-Streifen haben dafür einen eigenen Zeichenstapel (`drawStripes` in `city3d.js`). Kein neuer Download.
2. **Dach-Deko:** Wassertank mit 14 Seiten, Rollrand, Deckel, drei Reifen, Streben, Leiter, Rohr mit Bogen und Überlauf. Klimagerät mit Lamellen, Lüfter, Kabelkanal und Rostfuß (`world-house.js`, alle Modi; die Zahl der Zufallszahlen ist gleich geblieben).
3. **Fahnenplatz frei:** Der Platz von Fahne, Banner oder Dach-Markise wird beim Verteilen der Dach-Deko freigehalten (`taken` in `world-house.js`, gleiche Zahlen wie `flags` in `city3d.js`). Dadurch stehen einzelne Dach-Teile an anderer Stelle (alle Modi).
4. **Schatten (nur HQ):** Die Sonne steht tiefer (`HQ_SUN` 0,72 ihrer Höhe, 15 % heller) und die Schattenkarte deckt nur den Bildausschnitt statt das ganze Feld (`shadowFit` in `render3d.js`).
5. **Nebel (nur HQ):** vier zusätzliche Schichten zwischen den sechs alten, feine Schwaden, die an- und abschwellen, Licht von der Sonnenseite, schnellere und pendelnde Drift (`uHq` im Nebel-Shader, `FOG_BASE`).

Bilder: `hq-texturen/fahnen-gewebe.jpg`, `hq-texturen/schatten-normal-gegen-hq.jpg` (links Normal, rechts HQ), `hq-texturen/nebel-normal-gegen-hq.jpg` (links Normal, rechts HQ).

**Befund Schleier (berichtigt 18.12.2026):** Die blassen, durchscheinenden Rechtecke an Wänden und Dächern waren nicht der Nebel. Es waren Putz- und Dachflicken in einem Nachbarton (`world-house.js`), durch die im HQ-Modus das Bild der Wand ungebrochen weiterlief. Lösung in Stufe 6.

## Deko-Paket Stufe 6: Sandsäcke, Laterne, Dach-Deko, Flicken, Fußspuren (18.12.2026)

- **Problem:** Sandsäcke waren spitze Klumpen, Laterne und Dach-Deko grob; an Wänden und Dächern lagen durchscheinend wirkende Rechtecke; Infanterie hinterließ keine Spuren.
- **Intent:** Der HQ-Modus soll aus der Nähe sauber wirken, ohne Geisterflächen; Soldaten sollen wie Fahrzeuge eine Spur im Sand lassen.
- **Goal:** Kissenförmige Sandsäcke, ausgearbeitete Laterne und Dach-Deko in allen Modi; im HQ-Modus keine Ton-Flicken mehr; Fußspuren, die nach 9 s verblassen.

1. **Sandsäcke** (`bag`, `sandbags` in `world-props.js`): Kissen mit Naht an den Enden, in Lagen gestapelt. Gilt für alle Modi.
2. **Laterne** (`lantern` in `world-props.js`): gedrehter Mast auf Steinfuß, Arm mit Schnörkel, sechsseitige Lampe mit Dach. Gilt für alle Modi.
3. **Dach-Deko** (`world-house.js`): Lüfter, Taubenschlag, Krüge, Dachluke feiner (Wassertank und Klimagerät aus Stufe 5). Stufe 7 (18.12.2026): auch Antenne (Mast in zwei Teilen, Yagi mit Elementen, Abspannseile mit Ankern), Schüssel (hohle Schale mit Rand, Speisearm auf drei Streben), Solar (Einzelzellen im Rahmen, Gestell mit Streben, liegender Boiler), Brennholz (runde Scheite mit hellen Schnittflächen), Tisch (Planken, Tablett mit Kanne und Gläsern, Stühle mit Lehne und Kissen), Plane (Saum, Kiste und Fass am Rand, Seile zu vier Heringen), Pergola (Steinfüße, Balken, Latten, Streben, niedriger Teetisch). Dafür sind `tube` und `beam` aus `world-props.js` exportiert. Kein zusätzlicher Zufallszug. Gemessen: `node test/hq-geo.mjs` Prüfsumme `35060cf8`, 969.736 Dreiecke; `HQ=1 node test/world-shots.mjs perf` 5,3 / 4,9 / 4,5 ms; Bilder normal, Performance und HQ ohne Fehler.
4. **Flicken:** Ton-Flicken an Putz und Dach tragen die Lagen 5 und 6 (`ly(5 + (i % 2))`); `hq-tex.js` zeichnet sie im HQ-Modus nicht (`aLay > 4.5`). Normal- und Performance-Modus zeigen sie wie vorher.
5. **Fußspuren** (`public/foot-tracks.js`, eingehängt in `render3d.js`): jeder Infanterist am Boden setzt alle 17 Feldeinheiten einen Abdruck, links und rechts im Wechsel; nach 30 s weg, die letzten 10 s blenden aus (Ben 18.12.2026: länger sichtbar, vorher 9 s); höchstens 14.000 zugleich; im Performance-Modus aus; nur für Einheiten, die voll sichtbar sind (der Nebel verrät nichts). Gilt für alle Modi außer Performance.

6. **Abgetretener Boden** (`foot-tracks.js`, Ben 18.12.2026): Jede Bodeneinheit, Soldat wie Fahrzeug, dunkelt mit jedem Schritt einen weichen Fleck (etwa 110 Feldeinheiten breit) in einem Bild von 512 × 256 Zellen über dem Feld. Das Bild nimmt über das Match nur zu; am Ende sind die meistbenutzten Wege am dunkelsten. Etwa 60 Soldaten auf einer Spur ergeben die halbe, etwa 200 die volle Abdunklung (50 % dunkler); ein Fahrzeug zählt wie knapp drei Soldaten. Neues Match: Boden wieder frisch. Im Performance-Modus aus. Geprüft im echten Spiel im Zeitraffer (Abnutzung vierzigfach); über ein ganzes 20-Minuten-Match noch nicht angesehen.

**Gemessen (18.12.2026):** `node test/hq-geo.mjs` Prüfsumme `e76124eb` (neu wegen der feineren Deko), 320 Netze, 938.984 Dreiecke; `node test/hq-switch.mjs` ohne Fehler; `HQ=1 node test/world-shots.mjs perf` Bildzeit 4,8 / 4,9 / 4,8 ms (Feld, Zoom 6, Zoom 10, 150 Einheiten). Fußspuren im echten Spiel gesehen (Bild aus `wrangler dev`, vier Sturmsoldaten). `npx vitest run`: 547 von 548, der eine Fehlschlag (`test/guerilla-biker.test.ts`, „swings out and strikes again“) kommt aus einer fremden, ungesicherten Änderung an `public/sim.js`, nicht aus diesem Paket.

**Nicht gepusht:** Auf Bens Wort wird erst gepusht, wenn alles zu den Texturen steht; Karte und VERSION folgen dann.

## DoD

- Tests grün (`npx vitest run`).
- Prüfsumme der Welt-Geometrie unverändert (`node test/hq-geo.mjs`, auch mit `fall`).
- Normalmodus und Performance-Modus pixelgleich zu vorher.
- Bilder normal gegen HQ je Gebäudegruppe, nah und gesamt, Sonne und Schatten.
- Bildrate in der Stadtmitte bei 1080p und Texturspeicher gemessen und hier notiert.
- Lizenz je Bild in `docs/lizenzen-texturen.md`.

## Stufe 8: Eckschatten und Wolkenschatten (18.12.2026)

- **Problem:** Der HQ-Modus hatte Bilder und scharfe Schatten, aber das Licht stand still, und Körper wirkten wie auf den Boden gelegt statt hineingestellt.
- **Intent:** Mehr Tiefe und ein lebendigeres Licht, nur im HQ-Modus, ohne Spielwirkung.
- **Goal:** Weiche Schatten in Ecken und am Fuß von Körpern; langsam ziehende, leichte Wolkenschatten; Bildzeit weiter unter 16,7 ms.

1. **Eckschatten** (`render3d.js`, `GTAOPass` von three.js zwischen Szene und Leuchten): nur bei `HQ.on`, in halber Bildgröße. Ins Tiefenbild gehen nur beleuchtete, feste Körper mit Flächenrichtung; Überlagerungen, Nebel, Spuren, Sprites und instanzierte Fahnen bleiben draußen. Das Himmelsbild wird für diesen Durchgang abgehängt: three.js zeichnet es sonst als stehende Fläche in der Feldmitte ins Tiefenbild, das gab ein dunkles Rechteck über der Stadt. Flächen mit Richtung der Länge null zählen als zur Kamera gewandt.
2. **Wolkenschatten** (`public/cloud-shade.js`, eingehängt in `render3d.js`): eine durchsichtige Lage knapp über den Dächern multipliziert das Bild darunter; große weiche Flecken wandern und ändern langsam die Form, leicht kühler als das Sonnenlicht. Nur HQ-Modus, nur Wüsten-Design, nicht in der Analyse-Ansicht; blendet in etwa 1 s ein und aus.
3. **Gemessen:** `HQ=1 node test/world-shots.mjs perf` 7,4 / 6,8 / 6,3 ms (vorher 5,3 / 4,9 / 4,5); `node test/hq-switch.mjs` ohne Fehler; `node test/hq-game.mjs` ohne Fehler, 280 MB; Bilder normal und Performance ohne Fehler.
4. **Offen:** Stärke und Tempo der Wolken nach Bens Blick im Spiel; Eckschatten bei 1080p auf Bens Rechner nicht gemessen.

## Stufe 9: Boden und Wege im HQ-Modus (18.12.2026)

- **Problem:** Der Boden ist ein gemaltes Bild über das ganze Feld (höchstens ein halber Bildpunkt je Feldeinheit); neben den Häusern wirkte er im HQ-Modus unscharf.
- **Intent:** Boden und Wege in der Schärfe der Gebäude, ohne neuen Download.
- **Goal:** Im HQ-Modus feiner Kiessand und rissige, festgetretene Erde auf den Wegen; Normal- und Performance-Modus unverändert.

1. `public/hq-ground.js` (eingehängt in `render3d.js`, `hqUniforms` aus `hq-tex.js`): die Farben des gemalten Bodens bleiben; darüber liegen nach der Lage die vorhandenen Bilder `gravelly_sand` (überall) und `dry_ground_01` (wo die Malerei dunkel ist: Wege und dunkler Stadtgrund), dazu dasselbe Sandbild groß gegen sichtbare Wiederholung und die Unebenheit fürs Licht. Solange der Modus aus ist, bleibt der Shader der alte.
2. **Gemessen:** `HQ=1 node test/world-shots.mjs perf` 9,1 / 11,7 / 10,0 ms (Median; ein Lauf, während eine andere Sitzung auf dem Rechner arbeitete); `node test/hq-switch.mjs`, `node test/hq-game.mjs`, Normal- und Performance-Bild ohne Fehler.
3. **Offen:** Bildzeit bei 1080p auf ruhigem Rechner nachmessen; Stärke und Korngröße nach Bens Blick.

## Stufe 10: Kasernenreihe hinter der eigenen Linie (18.12.2026)

- **Problem:** Die Kaserne trug im HQ-Modus schon Bilder, aber die falschen: ihre Sandtöne liegen so eng beieinander, dass die Faustregel Lehmwände, Sandsäcke und Erdwälle als lackiertes Metall las, Zelte als Stahl, zwei Container als Glas.
- **Intent:** Jedes Teil der Kaserne zeigt die Oberfläche, aus der es ist; das gilt auch für den feineren Neubau der anderen Sitzung.
- **Goal:** Wände Lehmputz, Zelte und Sandsäcke Gewebe, Erdfüllung Sand, Container Wellblech.

1. `public/hq-base.js`, Tabelle `CAMP`: die Farben aus `desert-barracks.js` sind nach dem Teil benannt (33 Farbwerte, 7 Materialien). Nur HQ-Modus; die Farbe selbst ändert sich nie.
2. **Für den Neubau der Kaserne:** Die Zuordnung hängt am Farbwert. Bleiben die Palette-Konstanten oben in `desert-barracks.js` (`SD`, `CV`, `BAG`, `EARTH`, `RUST`), greift sie von selbst. Jede neue Farbe braucht eine Zeile in `CAMP`, sonst rät die Faustregel.
3. **Geprüft:** vier Nahaufnahmen der Reihe im HQ-Modus, Konsole ohne Fehler; `node test/hq-switch.mjs` ohne Fehler.
4. **Offen:** nach dem Neubau der anderen Sitzung die Farben neu abgleichen.

## Nachtrag zu Stufe 10 und Stand für die anderen Sitzungen (18.12.2026)

1. **Drei neue Kasernen-Farben** der Modell-Sitzung stehen in `CAMP` (`public/hq-base.js`): `a8643c` Tontöpfe = Ton, `e8d9a0` Lampenglas = ohne Bild, `7d6a48` Ölflecken am Boden = Sand (behält die Körnung des Bodens darunter; von der KI gewählt). Die Farben des Drogenlabors sind noch nicht abgeglichen.
2. **Eckschatten und Wolkenschatten sind gesichert:** Commit `b81b371` (`public/cloud-shade.js`, `public/render3d.js`), Boden `5fe93b2` (`public/hq-ground.js`), Kaserne `36af71a`; alle lokal auf `feature/stadt-und-effekte`, nicht gepusht.
3. **Fassadentiefe, was schon gebaut ist:** Jedes HQ-Bild hat eine Unebenheits-Karte (512 × 512, zweiter Bildstapel `tHqN` in `hq-tex.js`), die nach der Lage der Fläche aufgelegt wird und die Flächenrichtung fürs Licht kippt (`NORMAL_F`, Stärke je Material in `world-mats.js` Spalte `bump`); der Boden nutzt dieselben Karten (`hq-ground.js`). **Nicht gebaut:** Parallax-Mapping, Höhenkarten, Selbstverschattung der Fugen. Die Bildstapel enthalten keine Höhe; dafür wären neue Bilder oder ein dritter Stapel nötig (Download: erst Ben fragen).
4. **Für Parallax auf `hq-tex.js`:** Die Gebäude haben keine Texturkoordinaten, die Lage kommt aus Position und Flächenrichtung (drei Achsen). Wer dort Parallax einbaut, muss den Versatz je Achse rechnen; bitte in `COLOR_F`/`NORMAL_F` ergänzen statt sie zu ersetzen, und danach `node test/hq-switch.mjs` und `node test/hq-game.mjs <ordner>` laufen lassen.
