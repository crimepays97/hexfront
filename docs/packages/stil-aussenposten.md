# Paket: Vierter Szenerie-Stil „Außenposten“

**Problem:** Die Wüstenstadt erinnert an den Nahen Osten. **Intent:** ein vierter Stil zum Ausprobieren neben Standard, 2050 und Flat White. **Goal:** Im Grafikmenü wählbar; Wüste bleibt, die Gebäude sind erfunden und futuristisch, Antennen und Funkmasten stehen dazwischen und im Umland; Regeln unverändert.

## Formensprache (verbindlich)
- Eigene Entwürfe. Keine Motive aus Filmen oder Spielen (keine Lehmkuppel-Hütten mit Rundbogentür, keine Feuchtefarmen-Masten, keine Ring-Hangars, keine Doppelsonne, keine Filmraumschiffe).
- Nichts, was nach Nahem Osten aussieht: keine flachen Lehmkästen, Palmen, Stoffstände, Türme wie Minarette.
- Material: helle Keramik (Sand, Elfenbein, warmes Grau), dunkles Metall, getöntes Glas, wenige Leuchtstreifen (Cyan, Bernstein).
- Formen: facettierte Schalen, sich verjüngende Körper, auskragende Ringdecks, Kühlrippen, Stützbeine, gespannte Segel, Parabolschüsseln, Gittermasten.

## Grenzen
- Grundfläche und Stockwerke eines Hauses bleiben; das Dach-Deck liegt exakt auf der bisherigen Höhe, die Plätze für Stellungen und Soldaten bleiben frei.
- Deko bleibt auf ihrem Platz und in ihrem Radius (die Regeln zählen sie).
- Nicht mehr Dreiecke als 2050.

## Dateien
`public/houses-outpost.js` · `public/props-outpost.js` · `public/world-outpost.js` · Gerüst in `map-theme.js`, `city3d.js`, `map-models.js`, `render3d.js`, `tablet-system.js`, `world-view.html` (`?scenery=outpost`).

## Stand
- [x] Gerüst
- [x] Häuser
- [x] Deko, Boden, Umland
- [x] Abnahme am Bild (Standbilder), Tests, Dreieckszahl
- [x] Live seit V739 (Ben: „Ja, Bene ist dafür“); Nacht und Map-Editor vorher kurz angesehen

## Messung
- Dreiecke, 134 Häuser: nah 151.392, fern 80.084 (2050: 286.986 / 188.772).
- Bildzeit im Median 16,7 ms (Ansicht `world-view`, auch mit 80 Einheiten).
- Agentenläufe: Häuser 436 s + 365 s (ca. 355k Token), Umland 643 s + 835 s (Zählerstände 353k und 114k).

## Offen
- Nachtstunden, Map-Editor, umgeworfene Masten und Häuser-Einsturz nicht angesehen.
