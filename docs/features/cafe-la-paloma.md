# Café La Paloma

Karte `cafe-la-paloma`, Wunsch von Bene (02.01.2027). Das Gebäude aus dem Menübild `cartel41` als echtes Haus auf der Karte Citadel.

## Zweck

Ein einzelnes Gebäude in der Kartenmitte, das sich nur wegen des Geldes lohnt: Wer es hält, verdient mehr. Es gibt der Anhöhe am Funkturm ein zweites Ziel.

## Werte

- Einkommen +500 $/s für die Seite, die es hält (`BOONS.cafe.cash` in `public/boons.js`). Grundeinkommen 1.000 $/s, die freien Geld-Boni des Editors 50 und 100 $/s.
- Einnehmen dauert 20 s wie bei Krankenhaus und Basarhalle (`BOON.secs`). Kein Preis, keine Voraussetzung.
- Zählt als Haus: Punkte alle 20 s wie die anderen Sondergebäude, zählt zur Häuser-Mehrheit.
- Ein Café je Karte Citadel, bei (9700, 5420) neben dem großen Funkturm, 300 Einheiten von der Mittelachse (`tools/map-citadel.mjs`, `PALOMA`).
- Modell: `paloma` in `public/public-houses.js`, Asset `paloma` in `public/map-assets.js` (500 × 300, ein Stockwerk); im Editor unter den öffentlichen Gebäuden.

## Spielertext

- Name: „Café La Paloma“ / “Café La Paloma”.
- Wirkung: „Wer es hält: Einkommen +500 $/s“ / “Whoever holds it: income +500 $/s” (`boonLine`), im Fenster des Gebäudes und in der Analyse-Ansicht mit $-Zeichen.

## Stark und schwach gegen

- Stark: für den, der die Mitte früh hält; das Geld kommt sofort und ohne Bauzeit.
- Schwach gegen: jeden Vorstoß auf die Anhöhe, denn das Einkommen endet im selben Augenblick, in dem das Haus verloren geht; neben dem Funkturm liegt es im Blick beider Seiten.

## Entscheidungen

- Von Bene: das Gebäude, +500 $/s für den Halter, Platz 1 neben dem Funkturm.
- Von der KI gewählt: 20 s Einnahmezeit und Wertung als Haus (wie die übrigen Bonusgebäude); Schriftzug aus Kacheln in Großbuchstaben, offene Fenster, keine Gäste; genaue Stelle 100 weiter östlich und 180 weiter nördlich als gezeigt, weil dort der Feldweg zum Funkturm verläuft.
- Offen (Fairness): +500 $/s sind +50 % des Grundeinkommens aus einem Gebäude. Nicht gemessen.

## Abschlussfeld

Drei unangenehmste Fälle, alle in `test/cafe-la-paloma.test.ts`:

1. Der Gegner nimmt das Café: das Einkommen wechselt die Seite, niemand bekommt es doppelt.
2. Niemand hält es: keine Seite bekommt Geld.
3. Eine Seite ist näher dran: das Café steht höchstens 400 von der Mittelachse der Karte.
