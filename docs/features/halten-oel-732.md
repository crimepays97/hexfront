# Haltebefehl spart Öl  (Datei: docs/features/halten-oel-732.md)

## Zweck
Wer Fahrzeuge in Reserve hält oder eine Linie sichert, zahlt dafür weniger Öl. Der Haltebefehl bekommt einen wirtschaftlichen Nutzen, große Panzergruppen lassen sich zwischen zwei Angriffen parken.

## Werte
- Verbrauch × 0,5 (`RT.holdFuel` in `rt.js`), solange die Einheit die Strategie Haltebefehl hat. Nur im neuen Classic, nur dort gibt es den Befehl. Kostet nichts, keine Voraussetzung.
- Beispiele je Sekunde: Zar, BTR-97, Babushka 8 → 4; K2-Volga 15 → 7,5; Mastodon 5 → 2,5; Kampfpanzer 2 → 1; Tigr 3 → 1,5; Cobra 3 → 1,5.
- Alle Quellen in einer Zeile: Grundverbrauch (je Fraktion) × Ölwalze 1,25 + Zuschlag beim Flammenwerfen, dann × 0,5. Untergrenze ist damit die Hälfte, nichts stapelt weiter.

## Spielertext
- Deutsch: „Stehen bleiben und nur schießen, was in Reichweite kommt. Fahrzeuge verbrauchen dabei nur halb so viel Öl. Endet, sobald die Einheit getroffen wird oder einen anderen Befehl bekommt.“
- Englisch: „Stand still and only shoot what comes into range. Vehicles burn only half the oil meanwhile. Ends as soon as the unit is hit or gets another order.“

## Stark und schwach gegen
Hilft bei Ölmangel, beim Sammeln für einen Angriff und Krasny Vektor am meisten (höchster Verbrauch). Schwach gegen Artillerie und weit reichende Einheiten: Wer steht, wird getroffen, und der erste Treffer beendet Befehl und Ersparnis. Stehende Fahrzeuge nehmen keine Häuser ein.

## Entscheidungen
- Bene, 29.12.2026: halber Verbrauch für Fahrzeuge mit Haltebefehl.
- Von der KI gewählt: Hubschrauber zählen mit; der Zuschlag des Lobsters beim Schießen halbiert sich auch; die Soldaten des Scorchers sind keine Fahrzeuge und behalten ihren Verbrauch; Fahrzeuge ohne Befehl, die nur gerade stehen, sparen nichts.
- Abschlussfeld, geprüfte unangenehme Fälle (`test/strategie-halten-zentrum.test.ts`): ein Treffer beendet die Ersparnis im nächsten Schritt; Ölwalze und Haltebefehl zusammen ergeben genau die Hälfte des erhöhten Werts; Flammen beim Halten: Lobster halb, Scorcher voll.
