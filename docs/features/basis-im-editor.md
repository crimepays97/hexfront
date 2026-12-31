# Basis je Spieler im Map-Editor

Bene, 31.12.2026: „spieler muss im map-editor festlegen können, wo spieler a und b jeweils ihre base haben und wie breit der base/spawnbereich ist“.

- Reiter „Basis“: Seite wählen, dann „Basis: Breite“ und „Basis: Lage“, oder im Bild an den drei Griffen ziehen (Mitte verschiebt, Enden ändern die Breite). „Volle Breite“ nimmt die Angabe weg.
- Gespeichert als `map.bases = [{ y, w }, { y, w }]` (`base-place.js`, ohne DOM). In der Partie ist es `b.pad`: Spawn-Pfeil, Bestellungen, Start-Nester, Flugplatz und Hacienda richten sich danach, die Gebäude der Basis stehen um ihre Mitte.
- Ohne Angabe gilt alles wie vorher.
- **Von der KI gewählt:** Die Basen bleiben am linken und rechten Ende und lassen sich nur entlang der Kante verschieben. Breite mindestens 1000 (kleinere Karte: ganze Höhe), Schritte 100 und 50, um die Mitte bleiben 1800 Platz für die Gebäude.
- **Abschlussfeld** (`test/basis-im-editor.test.ts`): (1) Unsinn in der Datei und eine verkleinerte Karte: beide Basen bleiben im Feld; (2) verschiedene Lage je Seite: Pfeil, Nester, Flugplatz und Hacienda ziehen mit; (3) eine Karte ohne Angabe spielt wie vorher.
