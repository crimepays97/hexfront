# Paket: Tablet-Bedienung und festes Sitzen am Holotisch

## PIG
- **Problem:** Die Kamera wird frei um das Feld gedreht und geneigt; die Bedienung ist eine Knopfleiste am unteren Rand. Das passt weder zum Holo-Tisch noch zum geplanten Spielgefuehl.
- **Intent:** Man sitzt an einem festen Platz vor dem Holo-Tisch, dreht nur das Hologramm und bedient das Spiel ueber ein Tablet im Holo-Stil, auf dem wir spaeter aufbauen.
- **Goal:** Kamera fest (nur Zoom), Hologramm dreht sich um die Brettmitte, Tisch und Raum stehen still. Unten ein Tablet im Stil des Referenzbilds (Reiterleiste, Listenmenue, Scanlinien) mit den bisherigen Bedienelementen. Spielregeln, Server, Platzieren unveraendert.

## Plan
1. Alles Hologramm-Inhaltliche (Insel, Basen, Einheiten, Effekte, Decals) in eine Gruppe `holo`, die per `rotation.y` gedreht wird; Tisch, Projektor, Licht bleiben fest.
2. Kamera fest (Neigung und Blickrichtung konstant), nur Zoom bleibt. Drehen: Maus rechts ziehen (nur waagerecht), Q/E, Pfeil links/rechts, ein Finger waagerecht, zwei Finger drehen.
3. Picking und Projektion rechnen ueber die Gruppen-Matrix, damit Platzieren, Einheiten-Klick und Lebensleisten unveraendert funktionieren.
4. Tablet als HTML-Flaeche unten mitte, perspektivisch gekippt, Holo-Stil: Reiter Einheiten / Forschung / Gebaeude / Einstellungen, darunter die Liste, Fusszeile mit Rueckgaengig, Wiederherstellen, Tempo, Ton, Link, Gegner suchen, Neues Spiel.
5. Pruefen: e2e, Screenshots (Desktop, Handy), Platzieren per Klick bei gedrehtem Hologramm.

## Stand
- 12.12.2026: Gebaut und per e2e (19 Schritte) und Screenshots (Desktop, Handy) geprueft. Kamera fest (SEATYAW), Gruppe HG dreht sich, Picking und Projektion ueber HG; Tablet als HTML-Flaeche mit Reitern, Listenmenue und Fussleiste. Naechster Ausbau: Tablet 3D-artig in die Szene, Bereit und Statusanzeige aufs Tablet, eigene Tabs fuer Einstellungen/Name.

## DoD
- [x] Kamera fest, nur das Hologramm dreht sich
- [x] Platzieren, Anklicken, Lebensleisten bei jeder Drehung korrekt
- [x] Tablet mit Reitern und Liste, Holo-Stil
- [x] e2e gruen, Screenshots Desktop und Handy

---

# Ausbau 2: Tablet als echtes Geraet am Holotisch (12.12.2026)

## PIG
- **Problem:** Das Tablet ist eine Bildschirm-Flaeche ueber dem Spiel; seine Groesse haengt vom Inhalt ab, und die Kamera zoomt.
- **Intent:** Man sitzt dem Holotisch gegenueber; das Tablet ist ein Bildschirm, der am Tisch angebaut ist und in der Spielwelt steht. Keine Zoom-Bedienung mehr.
- **Goal:** Feste Kamera ohne Zoom. Tisch, Hologramm mit Spielflaeche und Tablet sind bei jeder Fenstergroesse vollstaendig im Bild (Kamera passt sich an). Tablet hat feste Groesse, echter 3D-Koerper am Tisch, Inhalt bleibt bedienbares HTML. Auf kleinen Bildschirmen (Handy hochkant) bleibt die flache Tablet-Leiste unten.

## Plan
1. `CSS3DRenderer`: das vorhandene Tablet-HTML (feste Groesse 800 x 500) wird als `CSS3DObject` in die Szene gelegt, gleiche Kamera wie WebGL, Klicks gehen nativ durch.
2. 3D-Koerper: Konsole am Tisch, Tablet-Rahmen mit Streben, Cyan-Kante.
3. Kamera-Einpassung: Rand von Insel, Tisch und Tablet werden fuer die Fenstergroesse so projiziert, dass alles sichtbar ist; Zoom entfaellt.
4. Kleine Bildschirme: Fallback auf flache Leiste, Kamera nur auf die Insel.
5. Pruefen: e2e (Touch-Test ohne Zoom), Screenshots Desktop und Handy, Platzieren und Tablet-Klicks.

## Stand
- 12.12.2026: Gebaut und geprueft (e2e 19 Schritte, Screenshots 1600x900, 1024x768, 800x600). CSS3DRenderer legt das HTML-Tablet (560x350) als 3D-Bildschirm an den Tisch; feste Kamera ohne Zoom, Einpassung per fitWide; Tisch breiter als Insel (r 8,4), Hologramm und Tisch mit K=0,72 relativ zum Tablet; Handy und kleine Fenster nutzen die flache Leiste. Beim Bau gefunden: Anklick-Radius 12 px fing Platzier-Klicks ab, beim Platzieren jetzt 5 px. Verworfen: flachere Blickrichtung mit steilem Tablet (Tablet riesig, Feld kleiner). Offen: Einheiten wirken auf 16:9 klein.

## DoD
- [ ] Kein Zoom, Kamera fest, passt sich dem Fenster an
- [ ] Tablet als 3D-Geraet am Tisch, feste Groesse, bedienbar per Klick
- [ ] Hologramm, Tisch, Tablet vollstaendig sichtbar (Desktop 16:9, 4:3)
- [ ] Handy: Fallback funktioniert
- [ ] e2e gruen

## Stand 12.12.2026 (Ausbau 3)

- Feld 2400x1350 (vorher 1600x900), Kampfdauer 90 s; Einheiten behalten ihre Groesse (Ben: "Regeln anpassen").
- Tisch, Tablets und Konsolen wachsen mit dem Feld (`FS = W/1600`); beide Tablets sitzen fest auf dem Tisch (kein Verschieben mehr).
- Zweites Tablet (Rueckseite) und Stuhl des Gegners gegenueber; Kamera passt sich dem Tablet an (Tablet ca. 1/3 des Bildes).
- Zoom ist jetzt eine Kamera-Linse (Fernglas): Kamera bleibt am Platz, weicher Zoom bis 1,8x, Ziehen lenkt den Blick; das Hologramm selbst zoomt nicht mehr.
- Offen: einfache Gegner-Figur auf dem Stuhl (Ben: erstmal weglassen); staerkeres Hochschauen mit Tablet teils aus dem Bild.
- 12.12.2026: Hologramm-Insel ist ein abgerundetes Rechteck in Feldform (Feld + 90 Einheiten Rand), abgeleitet aus W/H in sim.js; aendert Bene Form oder Groesse, folgt die Insel. Tablet-Position und -Groesse loest die Kamera-Anpassung pro Fenster (oberer Rand knapp unter dem Inselrand, Tablet ca. ein Drittel).
- 12.12.2026 (Ausbau 4): Raum fest, Hologramm variabel. Tisch (Brettspieltisch 22,8 x 24,4), beide Tablets (feste Skalierung 0,9, Position z = ±7,6), Stuhl-Paar und Kamera haengen nur an Konstanten (`FX/FZ`, `TXH/TZH`, `CT`, `TSC`, `PZ`, `TILT`), nie an der Feldgroesse. Das Hologramm wird mit `K = min(FX/HX, FZ/HZ)` in den festen Fussabdruck eingepasst. Hologramm-Rand: Haarlinie plus Eckwinkel statt leuchtendem Ring, feines Gitter auf dem Boden, vier Haarstrahlen von der Projektorplatte.
- 12.12.2026 (Ausbau 5): kein Tisch mehr. Ein Hologramm-Modul sitzt tief in der Mitte, drei Arme (zu mir, zum Gegner, zur Seite) tragen die fest montierten Tablets; das Hologramm schwebt auf Hoehe der Tablets. Zoom ueber dem Tablet: weicher Zoom um 25 % ueber dem aktuellen Zoom.
- 12.12.2026 (Ausbau 6): Die vier festen Eckenlinien (Strahlen vom Modul, Eckwinkel) sind weg. Stattdessen ein Glow unter dem Hologramm in der Grundform des Feldes, der sich zum Modul in der Mitte verjuengt, ausblendet und mit dem Hologramm mitdreht (Teil von `HG`). Hover-Zoom prueft die Ruhe-Flaeche des Tablets, damit das wachsende Tablet den Cursor nicht festhaelt. Das Tablet darf das Feld bei bestimmter Drehung verdecken (Perspektiv-Effekt, Ben). e2e: Cursor vom Tablet nehmen, Zoom abwarten, freien Klickpunkt waehlen.
- 12.12.2026 (Ausbau 7): Stuehle entfernt. Das Hologramm-Modul steht auf einer runden, im Weltraum schwebenden Plattform (Radius 23, Kante und ein Fuehrungsring als Haarlinien), breit genug, um neben den Tablets zu stehen. Drumherum: ca. 2600 Sterne, ein Mond rechts und die Erde klein links in der Ferne (`addSpace` in render3d.js; eigene Shader mit Sonnenrichtung, Nebel aus, Kamera-Reichweite 1500).
- 12.12.2026 (Ausbau 8): Weltraum dunkler (Clear-Farbe 0x010204), ca. 10 000 Sterne in vier Ebenen mit weichem Glow und einem schwachen Staubband; Erde und Mond sehr weit weg, klein und verblasst (`fade`). Plattform mit Bodenoberflaeche: Platten mit Fugen, gelbe Randlinie, Warnstreifen an der Kante, 24 kleine Randlichter, Rumpf mit Kiel darunter.
- 12.12.2026 (Ausbau 9): Hover-Zoom gleitend: Gewicht `look.w` waechst mit der Naehe des Cursors zum Tablet-Bildschirm (0 bei 220 px Abstand, 1 auf dem Bildschirm, gemessen an der Ruhe-Flaeche); die Menue-Oberkante bleibt dabei stehen (gemessen 571 bis 575 px bei 1600x900). Plattform im Clone-Wars-Landedeck-Look: Creme-Platten, Republik-Blau-Ring mit Pfeilen, orange Linien, acht Randpylone mit Lichtern, gestufter Rumpf mit vier Triebwerken. Plan fuer die Tablet-Oberflaeche: `tablet-ui-neuordnung.md`.
- 12.12.2026 (Ausbau 10): Hover-Zoom rechnet die Ruhe-Flaeche jedes Mal aus der echten Tablet-Flaeche zurueck (Hover-Zoom herausgerechnet), nichts wird gespeichert und kann nicht mehr veralten (vorher blieb der Zoom nach Linsen-Zoom haengen). Plattform dunkler (Material-Farbton, dunkler Rumpf), passend zur Nacht.
