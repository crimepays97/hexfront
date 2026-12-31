# Fahrzeuge: bequeme Wege statt Straßenzwang (neuer Classic)

Bene, 31.12.2026. Gilt nur im neuen Classic (`b.alt`). Ersetzt die Regel vom selben Tag „keine Gebäude, Panzer nur auf Straßen“; nicht wieder einbauen.

- **Kein Straßenzwang:** Panzer und Fahrzeuge fahren überall. `road-net.js` (vorher `tank-road.js`) nennt nur noch, wo Straßen liegen; daran enden die Häuserblöcke.
- **Gebäude und „Erobern“:** Bodenfahrzeuge nehmen wieder Gebäude ein, halten eine Einnahme auf und bekommen den Befehl „Erobern“.
- **Bequem durchkommen:** Vor der Wahl des Wegs fragt ein Fahrzeug, ob es dort mit Abstand durchpasst (`ROOM`, `cityTight` in `city.js`). Zellen näher als 66 (große Fahrzeuge 70) an einer Wand oder 48 am Rand von Bäumen und Felsen sind eng; ein Schritt durch sie zählt achtfach (`DEAR`). So nimmt es den nächstbesten freien Umweg und zwängt sich nur durch, wo kein anderer Weg führt oder der Umweg um ein Vielfaches länger wäre.

## Rechenzeit
- Die Enge steckt in den Wegfeldern, die beide Seiten teilen: einmal je Karte gerechnet, nach einem Hausfall nur um die Lücke geflickt (`widen`, `mend`).
- Messung am 31.12.2026 (60 Fahrzeuge, 45 s): im Mittel 0,93 bis 1,03 ms je Tick (mit Straßenzwang 0,93 bis 1,02), 99. Perzentil 3,2 bis 3,5 ms (vorher 2,0 bis 3,0), längster Tick 64 bis 74 ms (vorher 95 bis 110).

## Von der KI gewählt
Abstände 66, 70 und 48, Faktor 8, die letzten 120 vor dem Ziel zählen nicht als eng (ein Haus nimmt man an seiner Wand ein).

## Abschlussfeld
Mittel: Datentabelle `ROOM` und Schrittkosten; ein Grundwert dafür fehlte, die Straßenregel wurde dabei entfernt. Geprüft in `test/fahrzeug-engstellen.test.ts` und `test/vehicles-capture.test.ts`:
1. Zwei Lücken: das Fahrzeug nimmt die breite, weiter entfernte, der Mann die schmale vor ihm.
2. Nur eine schmale Lücke: das Fahrzeug kommt trotzdem durch, statt davor stehen zu bleiben.
3. Vier Panzer fahren durch die ganze Stadt, ohne je 3 s stehen zu bleiben.

Alte Modi unverändert (`node tools/tactics-measure.mjs hash`).
