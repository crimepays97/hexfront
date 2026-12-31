# Editor: Kurvenstraßen, freies Drehen, Kreuzungen  (Datei: docs/features/editor-kurven.md)

## Zweck
Eigene Karten sollen nicht nur aus rechten Winkeln bestehen: Straßen laufen diagonal und in gleichmäßigen Bögen (A und B setzen, dann Knoten ziehen) und rasten aneinander ein, Gebäude stehen in jedem Winkel, und wo sich befestigte Straßen treffen, entsteht von selbst eine Kreuzung. Technik und Bedienung: docs/features/map-editor.md.

## Werte
Kein Preis, keine Dauer, keine Voraussetzung: Teile des Map-Editors. Kurven haben 3 bis 7 Knoten; das Raster (Taste G) rastet in 50er-Schritten. Straßenbreiten in fünf Stufen (82 Feldeinheiten, je Stufe 100 mehr). Rasternde Teile drehen in 15°-Schritten. Kreuzungen mit Zebrastreifen und Ampeln gibt es nur bei befestigten Straßen; Einmündungen unter 25° bekommen keine.

## Spielertext
Patchnotes, DE: „Editor: Gebäude frei drehen und Straßen als Kurven bauen.“ und „Befestigte Straßen: Kreuzungen bekommen von selbst Zebrastreifen und Ampeln.“
EN: „Editor: rotate buildings freely and build curved roads.“ und „Paved roads: junctions get zebra crossings and traffic lights on their own.“

## Stark und schwach gegen
Keine Kampfwerte. Gedrehte Häuser decken und versperren entlang ihrer gedrehten Wände. Kurvenstraßen tragen auch die Panzer, die im neuen Classic nur auf Straßen fahren.

## Entscheidungen
Bene (31.12.2026): diagonale und gebogene Straßen und frei drehbare Gebäude im Map-Editor; automatische Kreuzungen mit Fußgängerstreifen und Ampeln.
Von der KI gewählt: 15°-Schritte für rasternde Teile, keine Kreuzung bei unbefestigten Straßen und bei Winkeln unter 25°.
Bene (31.12.2026): Kurven-Werkzeug mit A, B und ziehbaren Knoten, Einrasten an Straßen und Ankerpunkten, Raster für alles zuschaltbar. Von der KI gewählt: Knotenzahl, Art der Linie, Anschluss ohne Knick bis etwa 80°, Rasterweite 50.
