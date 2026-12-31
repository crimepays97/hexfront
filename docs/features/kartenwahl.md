# Kartenwahl im Classic (Datei: docs/features/kartenwahl.md)

## Zweck
Vor der Gegnersuche oder dem Bot-Start wählt man im Classic die Karte. Karten aus dem Editor lassen sich veröffentlichen und von anderen spielen. Vorerst nur auf dem Testsystem.

## Werte
- Kostet im Spiel nichts, ändert keinen Preis und keine Einheit.
- Community-Karten: Name 1 bis 40 Zeichen, Anzeigename bis 16 Zeichen, höchstens 600.000 Zeichen je Karte, höchstens 200 Karten (die älteste fällt weg). Größen wie im Editor (Breite 1.000 bis 24.000, Höhe 1.000 bis 10.000, bis 4.000 Dinge).
- Rangliste nur auf der heutigen Karte; je Karte eine eigene Warteschlange in der offenen Suche.
- Beim Einladungslink gilt die Karte des Gastgebers.

## Spielertext
- DE: „Karte wählen“, „Heutige Karte“, „Community-Karten“, „Veröffentlichen“, „Rangliste nur auf der heutigen Karte“.
- EN: "Choose a map", "Current map", "Community maps", "Publish", "Ranked only on the current map".

## Suche, Kartenfenster und Bewertung (Bene 31.12.2026)
- Über der Community-Liste steht eine Suche nach Kartenname und Ersteller.
- Ein Klick auf eine Karte öffnet ihr Fenster: Bild von oben, Ersteller, Größe in Metern, wie oft gespielt, Häuser, Einheiten, Datum, Bewertung; „Diese Karte spielen“ wählt sie.
- Gespielt zählt jedes gestartete Match auf der Karte (auch gegen den Bot und jede Revanche).
- Bewertet wird mit 1 bis 5 Sternen, nur angemeldet, eine Stimme je Konto (eine neue ersetzt die alte), höchstens 5.000 Konten je Karte. Fällt eine Karte aus der Liste, gehen ihre Zahlen mit.
- Spielertext DE: „Karte oder Ersteller suchen“, „Gespielt“, „Zum Bewerten anmelden“, „Diese Karte spielen“. EN: "Search map or creator", "Played", "Sign in to rate", "Play this map".
- Test: `test/community-maps.test.ts`.

## Stark und schwach gegen
Keine Einheit und keine Regel, daher kein Konter. Ungeprüft ist, ob eine selbst gebaute Karte fair ist: Sie muss nicht punktsymmetrisch sein.

## Entscheidungen
- Vom Menschen: Kartenwahl vor Suche und Bot-Start, Community-Karten ausklappbar, „Veröffentlichen“ im Editor, nur Testsystem ohne Moderation, Einladung nimmt die Karte des Gastgebers, Suche paart nur gleiche Karte.
- Von der KI gewählt (Kartenfenster): Sterne nur für Angemeldete (Gäste sehen sie), was das Fenster zeigt, dass Bot-Matches mitzählen.
- Von der KI gewählt: Rangliste nur auf der heutigen Karte, Grenzen 600.000 Zeichen und 200 Karten, auf Live kein Wahlfenster.
