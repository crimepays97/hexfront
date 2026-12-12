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
