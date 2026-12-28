# Defensivhaltung und Rückzug  (Datei: docs/features/strategien-716.md)

## Zweck
Zwei weitere Strategien im neuen Classic: Infanterie hält kniend eine Linie, oder Einheiten rennen zur eigenen Basis.

## Werte
- Kostenlos, ohne Voraussetzung, Tasten 6 und 7. Zahlen in `public/tactics.js` (`GUARD_RANGE`, `HOME_LINE`), Ablauf in `public/sim.js` (`guardStep`, `fleeStep`).
- Defensivhaltung (`TAC.GUARD` 6): nur Infanterie zu Fuß, kniet, steht, +100 Reichweite (Deckung hinter Sandsäcken: +200, beides zusammen geht nicht). Endet nicht durch Treffer.
- Rückzug (`TAC.FLEE` 7): Marschtempo zur eigenen Basis, kein Schuss, keine Häuser, bis eine andere Strategie kommt.

## Spielertext
Deutsch und Englisch in `public/tactic-bar.js` (NAMES), mit Bild je Fraktion im Infofenster. Regelwerk: `public/regelwerk-data.js` (GUARD, FLEE).

## Stark und schwach gegen
Defensivhaltung ist stark gegen anlaufende Infanterie mit gleicher Reichweite, schwach gegen Artillerie und alles mit größerer Reichweite, weil niemand ausweicht. Der Rückzug rettet angeschlagene Einheiten, ist aber wehrlos.

## Entscheidungen
- Bene 28.12.2026: die drei Strategien und ihre Regeln, das Schild gehört jetzt zur Defensivhaltung, neues Icon für „Defensivposition besetzen“. Icon des Rückzugs: drei lange dünne pinke Pfeile nach unten.
- Bene 28.12.2026, nach dem ersten Bauen: „Kämpfender Rückzug“ wieder entfernt, „Fliehender Rückzug“ heißt nur noch „Rückzug“.
- Von der KI gewählt: Tasten 6 und 7; ein Treffer beendet die Haltung nicht; Berittene zählen nicht als Infanterie; in einer gemischten Auswahl behalten die anderen ihre Strategie; Luftfahrzeuge dürfen fliehen; Fliehende nehmen keine Häuser ein; neue Einheiten können nur die Defensivhaltung bekommen, keinen Rückzug.

## Abschlussfeld
Geprüft in `test/strategie-rueckzug.test.ts`:
1. Quer durch die Stadt bis zur Basis, ohne zwischen Bäumen und Häusern hängen zu bleiben.
2. Fliehende Fahrzeuge mit mehreren Waffen (Seitengeschütze, Schützen auf der Ladefläche, laufende Raketensalve) geben keinen Schuss ab.
3. Die 100 Reichweite gelten nur in der Haltung und sind mit dem nächsten Befehl weg.
