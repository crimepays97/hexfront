# Haltebefehl und Zentrum einnehmen  (Datei: docs/features/strategien-707.md)

## Zweck
Zwei weitere Strategien im neuen Classic: eine Einheit an ihrem Platz halten, und Einheiten gezielt auf den Stadtplatz schicken.

## Werte
- Kostenlos, ohne Voraussetzung, für die Auswahl, neue Einheiten und Wellen. Tasten 5 und 6.
- Haltebefehl (`TAC.HOLD` 4): steht und schießt, was in Reichweite ist; der erste Treffer beendet ihn, danach Neutral.
- Zentrum einnehmen (`TAC.MID` 5): läuft auf den Stadtplatz, nimmt ihn mit ein und bleibt dort.

## Spielertext
Deutsch und Englisch in `public/regelwerk-data.js` (Einträge HOLD und MID), Namen in `public/tactic-bar.js`, mit Bild je Fraktion im Infofenster.

## Stark und schwach gegen
Haltebefehl ist stark für Hinterhalte und lange Reichweiten, schwach gegen Artillerie, die zuerst trifft. Zentrum einnehmen sichert den Platzbonus, lässt aber Häuser liegen und verfolgt niemanden.

## Entscheidungen
- Bene 27.12.2026: beide Modi und ihre Grundregel.
- Von der KI gewählt: Tasten, nach dem Treffer Neutral, Schießen unterwegs ohne Verfolgung, Plätze auf dem Stadtplatz, Bilder.
