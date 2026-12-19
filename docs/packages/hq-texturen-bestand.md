# Bestand: Gebäudeteile und ihr Material im High-Quality-Modus

Zu Paket `docs/packages/hq-texturen.md`. „Bisher“ ist überall eine flache Farbe (Eckenfarbe oder einfarbiges Material), nirgends ein Bild. „Material“ ist der Schlüssel aus `public/world-mats.js`; `none` heißt: bleibt ohne Oberfläche (leuchtet, ist eine dunkle Öffnung oder Wasser).

## Basis (`models3d.js`, `base-*.js`, `desert-barracks.js`)

Die Basis-Teile tragen kein Material. `public/hq-base.js` liest es aus der Farbe (Palettennamen der Dateien, sonst Faustregel). Gebäudetypen im Code (`buildBasesInner`: `site('oil' | 'chip' | 'lab' | 'meth' | 'sat')`, `factory`, `airfield`, Landeplätze `buildPad`, Kaserne mit Dock): 9.

| Gebäude | Datei: Funktion | bisher (Palette) | Material |
|---|---|---|---|
| Kaserne mit Dock: Wände | `desert-barracks.js: desertBarracks`, `models3d.js: buildBasesInner` | Sandtöne | plaster |
| Kaserne: dunkle Holzteile, Balken | wie oben | Brauntöne | woodOld |
| Kaserne: Stahlteile, Tore, Geländer | wie oben | Grautöne dunkel | steel |
| Kaserne: Teamfarben-Streifen, Fahnenfarbe | wie oben | Teamfarbe | metalPaint |
| Kaserne: Planen, olivfarbene Teile | wie oben | Oliv, Khaki | canvas |
| Ölturm: Fundament, Platten | `base-oil.js: buildOil` | CONC, CONC_D | concrete |
| Ölturm: Gerüst, Deck, Gestänge | `base-oil.js: buildOil` | STEEL, STEEL_D, DECK, ROD, DARK | steel |
| Ölturm: Tanks, Warnfarbe, Messing | `base-oil.js: buildOil` | TANK, TANK2, YEL, BRASS, OLIVE | metalPaint |
| Ölturm: Rost, rote Grundierung | `base-oil.js: buildOil` | RUST, REDP | rust |
| Ölturm: Erdwall, Sand | `base-oil.js: buildOil` | SAND, SAND_D, EARTH, EARTH_L | concrete (SAND), sand (EARTH) |
| Ölturm: Holz, Scheiben, Lampe | `base-oil.js: buildOil` | WOOD, GLASS, LAMP | woodPlank, glass, none |
| Chipfabrik: Wände, Beton | `base-chip.js: buildChip` | WALL, WALL_B, WALL_D, CONC, CONC_L | concrete |
| Chipfabrik: Sägezahndach | `base-chip.js: buildChip` | ROOF, ROOF2 | corrugated |
| Chipfabrik: Scheiben | `base-chip.js: buildChip` | GLASS, GLASS_L | glass |
| Chipfabrik: Stahl, Schornsteine | `base-chip.js: buildChip` | STEEL, STEEL_D, DARK | steel |
| Chipfabrik: Tanks, Rohre, Warnfarbe | `base-chip.js: buildChip` | TANK, TANK2, PIPE, BRASS, YEL, AMBER | metalPaint |
| Chipfabrik: Laderampe aus Holz | `base-chip.js: buildChip` | WOOD, WOOD_D | woodPlank |
| Labor: Wände, Beton | `base-lab.js: buildLab` | WALL, WALL_D, WALL_L, CONC, CONC_D | concrete |
| Labor: Scheiben, Solarfelder | `base-lab.js: buildLab` | GLASS, GLASS_L, PANEL | glass |
| Labor: dunkle Teile, Warnfarbe | `base-lab.js: buildLab` | DARK, HAZ | steel, metalPaint |
| Satellitenstation: Sockel, Beton | `base-sat.js: detailSat`, `models3d.js: site('sat')` | WALL_D, CONC, CONC_D | concrete |
| Satellitenstation: Schüssel, Gehäuse | wie oben | WHITE, GEN, HAZ | metalPaint |
| Satellitenstation: Scheiben, dunkle Teile | wie oben | GLASS, DARK | glass, steel |
| Methlabor: Wohnwagen, Schornstein, Fässer, Vordach | `models3d.js: site('meth')` | Creme, Braun, Grau | Faustregel: plaster, woodOld, steel |
| Waffenfabrik: Wände, Vorfeld, Dach | `base-military.js: buildFactory` | WALL, WALL_B, APRON, APRON_D, ROOF, ROOF_D | concrete, concreteFloor, corrugated |
| Waffenfabrik: Stahl, Scheiben, Anstrich | `base-military.js: buildFactory` | STEEL, STEEL_D, DARK, GLASS, PAINT, OLIVE, OLIVE_D, YEL, TANK, WOOD | steel, glass, metalPaint, woodPlank |
| Luftfeld: Vorfeld, Rollbahn | `base-military.js: buildAirfield` | APRON, APRON_D, ASPHALT | concrete, concreteFloor |
| Luftfeld: Halle, Flugzeuge, Markierung | `base-military.js: buildAirfield` | WALL, ROOF, JET, JET_D, PAINT, YEL | concrete, corrugated, steel, metalPaint |
| Landeplatz der Bomber | `base-military.js: buildPad` | APRON, ASPHALT, PAINT | concrete, concreteFloor, metalPaint |

Nicht erfasst (bleiben flach, siehe „Offen“ im Paket): drehende Teile der Basis (Radar, Rotoren, Pumpe: Einheitsformen, die gestreckt werden), halb durchsichtige Teile, Befestigungen, Zelte und Lager der Einheiten (MG-Nest, Sammellager: gehören zu den Einheiten-Modellen `models3d.js` / `model-*.js`).

## Stadt: Häuser (`world-house.js`)

| Gebäudeteil | Funktion | bisher (Farbe/Palette) | Material (M.x) |
|---|---|---|---|
| Wassertank: Beine und Streben | tank | '#4a443c' | rust |
| Wassertank: Behälter und Deckel | tank | P.steel oder Grau-Töne, abgedunkelt/aufgehellt | metalPaint |
| Wassertank: Rosttreifen | tank | '#6a4a34' | rust |
| Wassertank: Fallrohr | tank | '#5a5a58' | steel |
| Antenne: Mast, Fuß, Querstäbe, Abspannseile | antenne | '#55585a', '#4a443c', '#6b6f72', '#3a3a38' | steel |
| Kühlgerät (Dach): Gehäuse und Sockel | acUnit | '#9b9788' u. ä., Sockel '#4a443c' | metalPaint |
| Kühlgerät (Dach): Lüfteröffnung | acUnit | '#2a2a28' | none |
| Kühlgerät (Dach): Lamellen-Gitter | acUnit | '#3a3a38' | none |
| Satellitenschüssel: Mast und Fuß | dish | '#4a4a48', '#4a443c' | steel |
| Satellitenschüssel: Schale | dish | '#b8b4a8' u. ä. | metalPaint |
| Satellitenschüssel: Arm und Empfänger | dish | '#3a3a38', '#2f2f2d' | steel |
| Solarplatte: Paneel | solar | '#27343f' mit Eckfarben | glass |
| Solarplatte: Rückseite und Stützen | solar | '#5a5a58', '#4a4a48' | steel |
| Solarplatte: Regler-Kasten und Rohr | solar | '#b8b4a8', '#9a968c' | metalPaint |
| Lüftungsrohr (Dach) | vent | '#8a8678' u. ä. | metalPaint |
| Dach-Teppich flach | rugFlat | RUGS-Paletten (je 3 Töne) | rug |
| Topf: Körper | pot | CLAY-Palette | clay |
| Topf: Agave | pot (agave) | Pflanzenfarben aus world-plants.js | leaf |
| Taubenschlag: Stelzen | loft | '#5a3f28' | woodOld |
| Taubenschlag: Häuschen | loft | Wandfarbe (variiert) | plaster |
| Taubenschlag: Dach | loft | '#6b4a2e' | woodOld |
| Taubenschlag: Einflugslöcher | loft | '#1f1a14' | none |
| Taubenschlag: Sitzstange | loft | '#5a3f28' | woodOld |
| Taubenschlag: Tauben | loft | '#d8d4cc', '#8a8a90', '#b8b0a8' | none (unsicher, Federn haben kein Material) |
| Brennholz-Stapel | firewood | '#6b4a2e', '#7a5a38', '#5e4128' | woodPlank |
| Krüge | jars | CLAY-Palette | clay |
| Teeset: Tisch und Tischbeine | tableSet | '#7a5a38', '#5a3f28' | woodPlank |
| Teeset: Kanne | tableSet | '#c0a060' | steel |
| Teeset: Teller | tableSet | '#d8d0c0' | clay |
| Teeset: Hocker | tableSet | '#6b4a2e', '#3f5a6a', '#7a4a32' | woodPlank |
| Plane (Dach) | tarp | '#6a7a5a' u. ä. | canvas |
| Plane: Beschwerungssteine | tarp | '#8a7a66' | rock |
| Dachluke: Rahmen | hatch | '#5a4630' | woodOld |
| Dachluke: Deckel | hatch | '#7a5a38' | woodPlank |
| Dachluke: Griff | hatch | '#2f2a26' | rust |
| Wäscheleine: Pfosten | washing | '#5a4a38' | woodOld |
| Wäscheleine: Leine und Wäsche | washing | '#d8d0c0', WASH-Palette | cloth |
| Pergola: Pfosten | pergola | '#5a4a38' | woodOld |
| Pergola: Sonnentuch | pergola | P.cloth, '#b07a3a', '#8a4a3a', PALE | cloth |
| Pergola: Teppich | pergola (rugFlat) | RUGS | rug |
| Pergola: Kissen | pergola | CLOTH-Palette | rug |
| Pergola: Tisch | pergola | '#7a5a38' | woodPlank |
| Pergola: Kanne | pergola | '#c0a060' | steel |
| Treppenhaus-Hütte: Körper | hut | Wandfarbe | plaster |
| Treppenhaus-Hütte: Dachrand | hut | P.trim | sandstone |
| Treppenhaus-Hütte: Türloch | hut | '#3a2c1e'/'#2a2018' | none |
| Treppenhaus-Hütte: Türsturz | hut | P.wood | woodOld |
| Treppenhaus-Hütte: Kuppel | hut | Wandfarbe heller | plaster |
| Treppenhaus-Hütte: Kuppelspitze | hut | '#c0a060' | steel |
| Schornstein: Schaft | chimney | Wandfarbe 0,9 | plaster |
| Schornstein: Haube | chimney | '#6a5238' | sandstone |
| Schornstein: Rauchöffnung | chimney | '#1f1a14' | none |
| Sockel | buildHouse | Wand mit '#7a5c40' gemischt | plasterOld |
| Wände (untere und obere) | buildHouse | P.walls (wall, wall2) | plaster |
| Dach-Deck | buildHouse (deck) | P.roof | roofFlat |
| Dach-Flicken | buildHouse (deck) | Dachfarbe gemischt | roofFlat (Dachflicken, unsicher) |
| Brüstung (Rand) | buildHouse (deck) | Wand gemischt mit P.edge | plasterCrack |
| Brüstung: Hörner (Stil 1) | buildHouse (deck) | capCol | plasterCrack |
| Brüstung: Zinnen (Stil 2) | buildHouse (deck) | pCol | plasterCrack |
| Brüstung: leichte Abdeckung (Stil 3) | buildHouse (deck) | capCol | sandstone |
| Wasserspeier | buildHouse (deck) | P.wood, '#8e5535', '#6b6f72' | woodOld |
| Wasserspeier: Streifen an der Wand | buildHouse (deck) | Wandfarbe dunkler | plaster |
| Balkenköpfe | buildHouse | P.wood variiert | woodOld |
| Band am ersten Geschoss | buildHouse | P.trim | sandstone |
| Putzflicken | buildHouse (skin) | Wand gemischt mit P.walls | plasterOld |
| Freiliegende Ziegel: Fläche | buildHouse (skin) | Wand 0,74 | mudbrick |
| Freiliegende Ziegel: Einzelziegel | buildHouse (skin) | BRICK-Palette | mudbrick |
| Risse | buildHouse (skin) | Wand 0,55 | none |
| Tür: Türloch | buildHouse (Tür) | '#1f1812' | none |
| Tür: Bretter | buildHouse (Tür) | P.wood / P.shut / Braun-Blau-Töne | woodOld |
| Tür: Eisenbänder | buildHouse (Tür) | '#2a2018' | rust |
| Tür: Knauf | buildHouse (Tür) | '#c0a060' | steel |
| Tür: Gewände | buildHouse (Tür) | P.trim | sandstone |
| Tür: Rundbogen, Türblatt-Dreiecke | buildHouse (Tür) | Türfarbe | woodOld |
| Tür: Bogensteine | buildHouse (Tür) | P.trim | sandstone |
| Tür: Sturz (eckig) | buildHouse (Tür) | P.wood oder P.trim | sandstone (Struktur nicht anfassbar, unsicher) |
| Tür: Stufe | buildHouse (Tür) | P.trim | sandstone |
| Tür: Lampe, Halter und Kappe | buildHouse (Tür) | '#2f2a26', '#2a2018' | rust |
| Tür: Lampe, Leuchtkörper | buildHouse (Tür) | '#ffd27a' | none |
| Tür: Töpfe | buildHouse (Tür) | pot, CLAY | clay (Agave: leaf) |
| Tür: Bank | buildHouse (Tür) | '#7a5a38', '#5a3f28' | woodPlank |
| Tür: Matte | buildHouse (Tür) | rugFlat | rug |
| Tür: Kisten | buildHouse (Tür) | '#7a5a38' u. ä. | woodPlank |
| Markise: Stoffstreifen | buildHouse (awning) | CLOTH, PALE | cloth |
| Markise: Streben | buildHouse (awning) | '#4a3626' | woodOld |
| Balkon: Tür-Öffnung | buildHouse (balcony) | '#1f1812' | none |
| Balkon: Türsturz | buildHouse (balcony) | P.wood | woodOld |
| Balkon: Türflügel | buildHouse (balcony) | P.shut | woodPaint |
| Balkon: Platte | buildHouse (balcony) | Wand 0,82 | plaster |
| Balkon: Konsolen | buildHouse (balcony) | P.wood | woodOld |
| Balkon: massive Brüstung | buildHouse (balcony) | Wand 0,95 | plaster |
| Balkon: Gitter-Geländer | buildHouse (balcony) | P.wood, '#3a3a38', '#6b4a2e' | rust |
| Balkon: Tuch über dem Geländer | buildHouse (balcony) | WASH, CLOTH | cloth |
| Balkon: Topf | buildHouse (balcony) | pot | clay (Agave: leaf) |
| Fenster: zugenagelt, Öffnung | buildHouse (windowAt) | '#241a12' | none |
| Fenster: zugenagelt, Bretter | buildHouse (windowAt) | '#7a5a38' variiert | woodOld |
| Fenster: Holzerker | buildHouse (windowAt) | '#6b4a2e', '#5a3f28', '#7a5a38' | woodPlank |
| Fenster: Erker-Gitteröffnungen | buildHouse (windowAt) | '#1f1812' | none |
| Fenster: Scheibe | buildHouse (windowAt) | Dunkelbraun oder Blaugrau | glass |
| Fenster: Scheibe, erleuchtet | buildHouse (windowAt) | '#e8b860', '#ffd890' | none |
| Fenster: Sims | buildHouse (windowAt) | P.trim oder Wand 1,16 | sandstone |
| Fenster: Rundkopf (dunkel) | buildHouse (windowAt) | '#241c14' | none |
| Fenster: Schlussstein | buildHouse (windowAt) | trim | sandstone |
| Fenster: Sturz (eckig) | buildHouse (windowAt) | P.wood oder trim | sandstone (unsicher) |
| Fenster: Läden | buildHouse (windowAt) | P.shut | woodPaint |
| Fenster: Eisengitter | buildHouse (windowAt) | '#3a3632' | rust |
| Fenster: Vorhang | buildHouse (windowAt) | CLOTH/PALE | cloth |
| Fenster: Blumenkasten | buildHouse (windowAt) | '#8e5535' | clay |
| Fenster: Blumen | buildHouse (windowAt) | Grün/Rot/Gelb | leaf |
| Fenster: Kühlgerät Gehäuse | buildHouse (windowAt) | '#9b9788' | metalPaint |
| Fenster: Kühlgerät Gitter | buildHouse (windowAt) | '#3a3a38' | none |
| Fenster: Kühlgerät Tropfstreifen | buildHouse (windowAt) | Wandfarbe | plaster |
| Außentreppe: Stufen | buildHouse | Wand variiert | plaster |
| Außentreppe: Trittkanten | buildHouse | P.trim | sandstone |
| Außentreppe: Podest | buildHouse | Wand variiert | plaster |
| Außentreppe: Seitenwand | buildHouse | Wand 0,94 | plasterCrack |
| Sandwehen | buildHouse | SAND '#dcc49a' | sand |
| Dachleben: Kisten | buildHouse (Wäsche-Dach) | '#8a6a3a' | woodPlank |
| Dachleben: Aufruf der Dach-Helfer (Tank, Antenne, Kühlgerät, Pergola, Hütte, Schornstein, Wäsche, EXTRA-Liste) | buildHouse | siehe oben | je Helfer, siehe oben |

## Stadt: Gegenstände (`world-props.js`)


Alle 31 exportierten Funktionen; Ding-Helfer (Fass, Ölfass, Lattenkiste, Krug, Rad, Henne, Roller) setzen ihr Material selbst. Form-Helfer (lathe, tube, beam, strip, sheet, plate, lump, torus, fbox, blk, loft) setzen keins.

| Gegenstand / Teil | Funktion | bisher (Farbe/Palette) | Material (M.x) |
|---|---|---|---|
| Holzfass Körper, Deckel | woodBarrel (über barrel) | WOODC braun | M.woodOld |
| Holzfass Reifen | woodBarrel | IRON dunkelgrau | M.rust |
| Wasserfass Wasserfläche | woodBarrel (water) | #33403f dunkel | M.none |
| Ölfass (Lager, rostig, barrel) | oilDrum (über barrel) | METAL (rost/grau/oliv) mit Rostmischung | M.rust |
| Ölfass (Armee, cheap, oilDrums) | oilDrum/drum (über oilDrums) | OLIVE/rost/grau lackiert | M.metalPaint |
| Rostfleck am Ölfass | oilDrum | Rost-Braun | M.rust |
| Fass/Ölfass, auch liegend, Fassgruppe | barrel | – (ruft Helfer) | siehe oben |
| Lattenkiste (Kern, Latten, Ecken, Deckel) | slatBox (über crate) | WOODC braun, Kern #35271a | M.woodPlank |
| Kiste: Stroh-Füllung | crate (open) | STRAW | M.straw |
| Kiste: Früchte | crate (open) | FRUIT | M.leaf |
| Kiste: Plane | crate (tarp) | CANVAS/oliv/braun | M.canvas |
| Krug / Amphore / Topf, Henkel | jar (über jars) | CLAY, Band dunkler | M.clay |
| Scherben | jars | CLAY | M.clay |
| Säcke (Körper, Hals) | sacks | CANVAS beige | M.canvas |
| Säcke Halsschnur | sacks | #5a4630 | M.straw |
| Laterne: Mast, Arm, Gestell, Kappe | lantern | dunkles Eisen/Stein | M.rust |
| Laterne: leuchtende Scheibe | lantern | #ffd27a / #ffe9b0 | M.none |
| Feuerstelle: Steinkranz | firePit | STONE | M.rock |
| Feuerstelle: Boden, Asche | firePit | #4a4540, #8a8176 | M.ash |
| Feuerstelle: Holzscheite | firePit | CHAR/#3b3027 | M.woodOld |
| Feuerstelle: Glut, Flammen | firePit | #ff9a3a, #ffcf5a | M.none |
| Trog (Stein- oder Holzvariante) | trough | STONE bzw. WOODC | M.sandstone bzw. M.woodOld |
| Trog Wasser | trough | #3a4e4c | M.none |
| Trog Moos / Holzstützen | trough | Moosgrün / WOODD | M.sandstone bzw. M.woodOld |
| Körbe Geflecht, Tuchdecke | baskets | Weben braun | M.straw |
| Körbe Früchte (Datteln, Zitronen) | baskets | kind-Farben | M.leaf |
| Körbe Gewürzhaufen | baskets | Gewürzfarben | M.none |
| Marktstand: Pfosten, Balken | stall | WOODD | M.woodOld |
| Marktstand: Theke, Standbretter | stall | WOODC | M.woodPlank |
| Marktstand: Markise samt Zacken | stall | Paarfarben gestreift | M.cloth |
| Marktstand: Warenkorb | stall | Weben | M.straw |
| Marktstand: Gewürzhaufen | stall | Gewürzfarben | M.none |
| Marktstand: Früchte, Hängeware | stall | FRUIT, Hängefarben | M.leaf |
| Marktstand: Aufhängeschnüre | stall | ROPE | M.straw |
| Marktstand: Sack daneben | stall | CANVAS | M.canvas |
| Marktstand: Kiste daneben | stall (slatBox) | WOODC | M.woodPlank |
| Brunnen: Ring, Steinblöcke | well | STONE | M.paving |
| Brunnen: dunkle Öffnung | well | #161c1d | M.none |
| Brunnen: Pfosten, Balken, Walze, Kurbel, Dach | well | WOODC/WOODD | M.woodOld |
| Brunnen: Seil | well | ROPE | M.straw |
| Brunnen: Eimer | well | #6b4a2e/#7a5a38 | M.woodPlank |
| Brunnen: Eisenstift im Eimer | well | IRON | M.rust |
| Brunnen: Pfütze | well | #7b6a4e | M.none |
| Brunnen: Trog | well (trough) | siehe Trog | siehe Trog |
| Karren: Boden, Wände, Deichseln | cart | WOODC, dunkler | M.woodOld |
| Karren: Achse | cart | IRON | M.rust |
| Karren: Räder | cart (spokeWheel) | Felge Eisen, Holz | M.rust (Eisenband), M.woodOld (Holz, Speichen, Nabe) |
| Karren: Ladung Heu / Seil | cart | STRAW / ROPE | M.straw |
| Karren: Ladung Säcke | cart | CANVAS | M.canvas |
| Karren: Ladung Krüge | cart | CLAY | M.clay |
| Sandsäcke | sandbags | #b7a67a-Töne | M.canvas |
| Lehmmauer (Stümpfe, Ziegel, Schutt) | mudWall | wallColors / Lehm | M.mudbrick |
| Zeltlager: Zelt (Dach, Seiten, Giebel, Klappen) | camp | cl-Paare (rot/blau/braun) | M.canvas |
| Zeltlager: Eingang dunkel | camp | #1d1712 | M.none |
| Zeltlager: Firstbalken, Stangen, Heringe | camp | WOODD/#4a3626 | M.woodOld |
| Zeltlager: Abspannseile | camp | ROPE | M.straw |
| Zeltlager: Teppich, Kissen | camp | Teppichfarben, CLOTH | M.rug |
| Zeltlager: Dreibein | camp | WOODD | M.woodOld |
| Zeltlager: Kette, Kochtopf | camp | IRON, #2e2a26 | M.rust |
| Zeltlager: Feuer, Krug, Säcke, Fass | camp (Helfer) | siehe Helfer | siehe firePit/jars/sacks/barrel |
| Teppichständer: Pfosten, Balken, Füße | rugStand | WOODC/WOODD | M.woodOld |
| Teppichständer: Teppiche, Fransen, Rollen | rugStand | RUGS, CLOTH | M.rug |
| Wäscheleine: Stangen | clothesLine | WOODC | M.woodOld |
| Wäscheleine: Leine, Korb | clothesLine | #8a7a5a, #a8885a | M.straw |
| Wäscheleine: Wäsche, Wäschehaufen | clothesLine | CLOTH/weiß | M.cloth |
| Lehmofen: Sockel | clayOven | STONE | M.sandstone |
| Lehmofen: Kuppel | clayOven | #b89368 Lehm | M.clay |
| Lehmofen: Öffnung, Innenbogen | clayOven | #1d1510, #4a3a2c | M.none |
| Lehmofen: Holzstapel, Schieber, Schaufel | clayOven | WOODC, #6b4a2e, #5a4630 | M.woodOld |
| Lehmofen: Tischchen | clayOven | WOODC | M.woodPlank |
| Lehmofen: Brote | clayOven | #c8964a | M.none |
| Henne | hen (über coop) | #e6dcc0 / braun | M.none |
| Hühnerstall: Pfosten, Sitzstange, Futterschale | coop | WOODD, #7a5a38 | M.woodOld |
| Hühnerstall: Boden, Lattenwände, Dach | coop | WOODC | M.woodPlank |
| Planen-Unterstand: Pfosten | tarpShelter | WOODC | M.woodOld |
| Planen-Unterstand: Plane, Bodenplane, Sack | tarpShelter | tc / CANVAS | M.canvas |
| Planen-Unterstand: Spannseile | tarpShelter | ROPE | M.straw |
| Planen-Unterstand: Kiste, Fass | tarpShelter | slatBox / woodBarrel | M.woodPlank / M.woodOld (Helfer) |
| Schilderpfosten, Schildarm | signPost | WOODC | M.woodOld |
| Schilder (Bretter samt Schrift) | signPost | #c8b183-Töne | M.woodPlank |
| Schild-Haken | signPost | IRON | M.rust |
| Heuhaufen (Haufen, Strähnen) | hayStack | STRAW | M.straw |
| Heuballen | hayStack | STRAW | M.straw |
| Ballen-Bindedraht | hayStack | #3a3a30 | M.rust |
| Heugabel Stiel | hayStack | #6b4a2e | M.woodOld |
| Heugabel Eisen, Zinken | hayStack | IRON | M.rust |
| Reifenstapel Reifen | tyrePile | #2a2724-Töne | M.rubber |
| Reifenstapel Felgenscheibe | tyrePile | #6a4a38 | M.rust |
| Autowrack: Karosserie, Haube, Säulen, Ladefläche, Stoßstange | carWreck | rust/soot/paint | M.rust |
| Autowrack: Innenraum, Lampenlöcher | carWreck | #1f1a16, #161210 | M.none |
| Autowrack: Sitze | carWreck | #2a2420 | M.leather |
| Autowrack: Reifen, Felgen | carWreck (tyreWheel) | #2c2824, #6a4a38 | M.rubber, M.rust |
| Roller (Wrack): Karosserie, Auspuff | scooter (über carWreck) | rust/soot | M.rust |
| Roller: Lack, Gabel-Verkleidung | scooter | paint | M.metalPaint |
| Roller: Gabelrohre, Lenker | scooter | #55585a, #3a3a38 | M.steel |
| Roller: Scheinwerfer | scooter | #8a7a5a | M.none |
| Roller: Sitz | scooter | #2f2a26 | M.leather |
| Roller: Räder | scooter (tyreWheel) | Reifen/Nabe | M.rubber, M.rust |
| Ölfässer (Armeegruppe) | oilDrums | OLIVE/rost/grau | M.metalPaint (über oilDrum cheap) |
| Palettenstapel: Palette | palletStack | WOODC | M.woodNew |
| Palettenstapel: Kisten oder Säcke | palletStack | OLIVE/braun bzw. CANVAS | M.woodNew bzw. M.canvas |
| Palettenstapel: Umreifungsband | palletStack | #b87f2c | M.canvas |
| Munitionskisten Körper, Deckelband | ammoBoxes | OLIVE | M.woodNew |
| Munitionskisten Griffe | ammoBoxes | #3a3a34 | M.rust |
| Kanister Körper, Kappe, Hals | jerrycans | OLIVE/beige/rost | M.metalPaint |
| Hesco-Körbe Gewebe, Naht | hesco | #a89a78 | M.canvas |
| Hesco-Körbe Erdfüllung | hesco | #a8845c | M.sand |
| Flutlicht: Sockel | floodlight | #8a8478 | M.concrete |
| Flutlicht: Mast, Verstrebung, Plattform, Lampenarm | floodlight | #5a5e60, #4a4a48 | M.steel |
| Flutlicht: Lampengehäuse | floodlight | #3f4244 | M.metalPaint |
| Flutlicht: Leuchtfläche | floodlight | #ffe8a8 | M.none |
| Panzersperre (Igel) Träger | hedgehog | #5a5e60/rost | M.steel |
| Panzersperre Sandfuß | hedgehog | #c4ae84 | M.sand |
| Feldtisch: Platte | campTable | WOODC | M.woodPlank |
| Feldtisch: Beine, Querstange, Antenne, Gerät | campTable | #4a4a46 | M.steel |
| Feldtisch: Karte, Papier, Notizen | campTable | #d8cba0 und Farbtöne | M.cloth |
| Feldtisch: Funkkiste, Aufschrift | campTable | OLIVE | M.woodNew |
| Feldtisch: Hocker Sitz | campTable | OLIVE | M.canvas |
| Feldtisch: Hocker Beine | campTable | #4a4a46 | M.steel |

## Stadt, Pflanzen, Umland, Trümmer (`city3d.js`, `world-plants.js`, `world-desert.js`)


| Teil | Datei: Funktion | bisher (Farbe/Palette) | Material (M.x) |
|---|---|---|---|
| Aschesaum der Hausruine | city3d.js: rubble | `P.char` | M.ash |
| Schutthaufen | city3d.js: rubble | `#7d6246` (dirt) x 0.85 | M.sand |
| verbrannte Flecken | city3d.js: rubble | `P.char` | M.ash |
| Mauerbrocken | city3d.js: rubble | `cols` (P.walls x2, P.roof, P.trim) | M.rock |
| umgestürzte Wandplatten | city3d.js: rubble | `P.walls` | M.plasterOld |
| Balken | city3d.js: rubble | `P.wood` / `P.dark` | M.woodOld |
| Ziegel-/Putzsplitter | city3d.js: rubble | `P.roof`, `P.trim`, `P.walls[0]` | M.rooftile |
| Mauerstümpfe | city3d.js: rubble | `P.walls` (Fuß x 0.7) | M.mudbrick |
| Stahlblech der Platten | city3d.js: plates | `#5d6468` | M.steel |
| Bänder (senkrecht und waagerecht) | city3d.js: plates | `#2b3033` | M.rust |
| Nieten | city3d.js: plates | `#8d949a` | M.steel |
| Grundzustand am Anfang des Bodens | city3d.js: ground | - | M.none |
| kaputtes Wandstück (brokenWall, direkt mit k.box) | city3d.js: ground (in drop) | `P.walls` | M.mudbrick |
| Wurzelhügel, Stammringe, Stumpf, Stiefel unter der Krone | world-plants.js: palmTree | `TRUNK`-Paare | M.bark |
| Wedelstiel und Wedel (grün) | world-plants.js: frond (von palmTree) | `GREENS`, Rippe `#b0a060` | M.leaf |
| trockene Wedel (Rock, tote Palme) | world-plants.js: frond mit `DRY` | `DRY` | M.straw |
| Dattelstiel und Datteltrauben | world-plants.js: palmTree | `#a08650`, braun/orange | M.none |
| Grashalme | world-plants.js: grassTuft (und grassPatch) | `STRAW` | M.leaf |
| Busch (Büschel und Zweige) | world-plants.js: bush | `OLIVE`, Zweige `#6a5a3c` | M.leaf |
| trockenes Gestrüpp | world-plants.js: dryShrub | `#8a744c` u. a. | M.straw |
| Agave | world-plants.js: agave | grün-grau, Spitzen hell | M.leaf |
| Opuntie (Pads und Früchte) | world-plants.js: opuntia | `#6a8a4a` u. a., Früchte rot/gelb | M.leaf |
| Akazie: Stamm und Äste | world-plants.js: tree | `#5a4630` u. a. | M.bark |
| Akazie: Blattlagen | world-plants.js: tree | `#5f6f38` u. a. | M.leaf |
| Felsen | world-plants.js: rocks | `ROCK` | M.rock |
| Hain (grove) | world-plants.js: grove | zeichnet nichts selbst, ruft palmTree/grassPatch/bush/agave/opuntia/rocks | (über die Aufgerufenen) |
| Sicheldüne | world-desert.js: dune | `LIGHT`/`DARK`/`FOOT` (Sandtöne) | M.sand |

## Absichtlich nicht markiert

- city3d.js `house` (alte Fassung), alle `*Old`-Funktionen, `paintTown`, `buildCity`, `decoLayout`: laut Auftrag ausgenommen.
- city3d.js `wallExtra`, `yardExtra`, `looseExtra`: zeichnen nichts direkt mit `k.*`, nur über PR.* / PL.*, die ihr Material selbst setzen. Nichts zu markieren.
- city3d.js `ground`: außer `brokenWall` zeichnet nichts direkt mit `k.*`; alles andere läuft über PR.*, PL.* und die Hüllen `palm`/`bush`/`grass`/… (die rufen PL/PR).
- world-plants.js `windMaterial`: laut Auftrag ausgenommen (Material, keine Fläche).
- world-plants.js `grove`, `palm`, `grassPatch`: zeichnen nichts selbst.
- world-desert.js `groundDetail`, `buildSky`, `yardGround`: 2D-Leinwand bzw. Himmelskuppel, kein Baukasten.
- world-desert.js `buildOutskirts` und `buildYardDeco`: kein direkter `k.*`-Aufruf, nur PL.* / PR.* (setzen ihr Material selbst). Die Düne in `buildOutskirts` ist mit `DUNES = false` abgeschaltet, `dune` selbst ist markiert.

## Zerstörte Zustände

- Einsturz (`house-fall.js`): bewegt die fertigen Stockwerke des Hauses; ihre Flächen behalten ihr Material, und weil das Bild an der Lage im Haus hängt (nicht an der Lage in der Welt), wandert die Oberfläche mit.
- Trümmerhaufen (`city3d.js: rubble`): siehe Tabelle oben (Asche, Sand, Fels, alter Putz, altes Holz, Dachziegel, Lehmziegel).
- Fliegende Trümmer (`debris-fx.js`): eigene kleine Teile für Sekunden, bleiben flach.
