# Kartenwahl im Classic (Datei: docs/features/kartenwahl.md)

## Zweck
Vor der Gegnersuche oder dem Bot-Start wählt man im Classic die Karte. Karten aus dem Editor lassen sich veröffentlichen und von anderen spielen. Vorerst nur auf dem Testsystem.

## Werte
- Kostet im Spiel nichts, ändert keinen Preis und keine Einheit.
- Community-Karten: Name 1 bis 40 Zeichen, Anzeigename bis 16 Zeichen, höchstens 600.000 Zeichen je Karte, höchstens 200 Karten (die älteste fällt weg). Größen wie im Editor (Breite 1.000 bis 32.000, Höhe 1.000 bis 24.000, bis 4.000 Dinge).
- Rangliste nur auf der Standardkarte „Sandy Outpost“; je Karte eine eigene Warteschlange in der offenen Suche.
- Beim Einladungslink gilt die Karte des Gastgebers.

## Spielertext
- DE: „Karte wählen“, „Sandy Outpost“ (Bene 31.12.2026, vorher „Sand Canyon“, davor „Heutige Karte“), „Community-Karten“, „Veröffentlichen“.
- EN: "Choose a map", "Sandy Outpost", "Community maps", "Publish".

## Ladebildschirm der Karte (Bene 31.12.2026)
- Beim Laden einer Partie im Classic steht statt des Ladekreises ein Vollbild: Action-Bild der Karte, ihr Name, unten eine laufende Linie (`map-loading.js`, Stil `.mapload` in `hotbar.css`). Bilder: `public/img/map/sand-canyon.webp`, `vostokgorod.webp` (1920 x 1080). Eine Karte ohne eigenes Bild (Außenposten, Community-Karten) zeigt das von Sand Canyon mit ihrem Namen; eine neue offizielle Karte bekommt eine Zeile in `ART`.
- Er steht an drei Stellen: Spielvorbereitung nach der Wahl im Menü, Aufbau des Felds vor der Fraktionswahl, Beginn der Partie (der Countdown zählt auf dem Bild).
- Er geht erst weg, wenn Feld und Shader stehen **und** 12 Bilder in Folge ohne Ruckler liefen (`smoothGate`: ein Ruckler ist ein Bild über 50 ms und über dem 1,6-Fachen des üblichen), spätestens nach 10 s; er blendet in 0,25 s aus. Erst dann meldet der Client dem Server `loaded`.
- Die Gegnersuche und „Tauziehen“ behalten den Ladekreis.
- Test `test/map-loading.test.ts`.

## Suche, Kartenfenster und Bewertung (Bene 31.12.2026)
- Über der Community-Liste steht eine Suche nach Kartenname und Ersteller.
- Jede offizielle Karte zeigt als Vorschau ihr Ladebild mit dem Kartennamen. Ein Klick klappt daneben ein Fenster auf: Draufsicht, Größe, Häuser, Punkte zum Sieg, dann Kästchen mit den Gebäuden und ihren Boni und den Häusern nach Punkten; bei Community-Karten dazu Ersteller, wie oft gespielt, Datum und Bewertung. „Diese Karte spielen“ wählt sie. Die Zahlen liest `mapFacts` aus einer echten Partie.
- Gespielt zählt jedes gestartete Match auf der Karte (auch gegen den Bot und jede Revanche).
- Bewertet wird mit 1 bis 5 Sternen, nur angemeldet, eine Stimme je Konto (eine neue ersetzt die alte), höchstens 5.000 Konten je Karte. Fällt eine Karte aus der Liste, gehen ihre Zahlen mit.
- Spielertext DE: „Karte oder Ersteller suchen“, „Gespielt“, „Zum Bewerten anmelden“, „Diese Karte spielen“. EN: "Search map or creator", "Played", "Sign in to rate", "Play this map".
- Test: `test/community-maps.test.ts`.

## Vostokgorod (Bene 31.12.2026)
- Nicht mehr bei den Hauptkarten, sondern eine Community-Karte „von No Man's Table“; der Server setzt sie selbst in die Liste. Gespielt wird das Original.

## Stark und schwach gegen
Keine Einheit und keine Regel, daher kein Konter. Ungeprüft ist, ob eine selbst gebaute Karte fair ist: Sie muss nicht punktsymmetrisch sein.

## Entscheidungen
- Vom Menschen: Kartenwahl vor Suche und Bot-Start, Community-Karten ausklappbar, „Veröffentlichen“ im Editor, nur Testsystem ohne Moderation, Einladung nimmt die Karte des Gastgebers, Suche paart nur gleiche Karte.
- Von der KI gewählt (Kartenfenster): Sterne nur für Angemeldete (Gäste sehen sie), was das Fenster zeigt, dass Bot-Matches mitzählen.
- Von der KI gewählt (Ladebildschirm): die zwei Motive (Schlacht um das Reiterdenkmal, Dach über Fluss und Brücke), Ersatzbild für Karten ohne eigenes, 12 Bilder / 50 ms / 10 s, Ladekreis bei Suche und Tauziehen.
- Von der KI gewählt: Rangliste nur auf der Standardkarte, Grenzen 600.000 Zeichen und 200 Karten, auf Live kein Wahlfenster.
