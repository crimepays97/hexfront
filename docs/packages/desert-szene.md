# Paket: Wüsten-Szene (Kaserne, Hof-Gebäude, Umgebung)

## Problem
Im Wüsten-Theme wirkt die Basis wie ein blaugrauer Hologramm-Block im Sand; Hof-Gebäude sind schlicht und still, die Umgebung leer.

## Intent
Die Szene soll lebendig und stimmig sein: Die Basis erzählt, was aus ihr kommt (Infanterie, Fahrzeuge, Hubschrauber), und es bewegt sich etwas.

## Goal
1. Kaserne als **Mischung**: Mitte Infanterie-Kaserne (Lehmziegel, Tore, Zinnen), daneben Fahrzeughallen mit Tarnnetz und geparkten Panzern, an den Enden Landeplätze auf dem Dach mit Hubschraubern (drehender Rotor). Wehende Flaggen in der Spielerfarbe an Dach, Türmen und Mast.
2. Hof-Gebäude (Ölbohrturm, Chipfabrik, Forschungszentrum, Satellitenstation) detaillierter und mit kleinen Animationen (Ventilator, Radar, Dampf, Blinklicht, Flackerflamme).
3. Spielfeld und Umgebung schöner (Mesas am Horizont, Büsche, tote Bäume, treibender Staub, Requisiten).
4. Wüsten-Palette für alle Gebäude; Hologramm-Theme bleibt unverändert. Nur Optik, keine Regeln.

## Plan
1. `public/models3d.js`: Warm-Palette im Wüsten-Skin (`TINT`), Effekt-Register `fx` (flag, rotor, blink, pulse, steam), Hof-Gebäude ausbauen.
2. `public/desert-barracks.js`: eine gemischte Kaserne statt drei Varianten (Taste B entfällt).
3. `public/render3d.js`: `animateBases` kennt die neuen Arten.
4. `public/desert3d.js`: Umgebung.
5. Prüfung: echte Screenshots (Wüste, gegen Bot), Konsole, `npx vitest run`.

## Stand
Zweig `feature/desert-kaserne` (lokal, nicht gepusht). Vorstufe: drei Varianten (Commit 92f919c), Ben wollte stattdessen die Mischung.

## DoD
- [ ] Kaserne gemischt, Flaggen wehen
- [ ] Hof-Gebäude detailliert, je mindestens eine Animation
- [ ] Umgebung bereichert
- [ ] Screenshots geprüft, Tests grün
- [ ] Ben hat gesehen (nicht gepusht)

## Stand 14.12.2026 (abends)
- Kaserne als Mischung: Mitte Lehm-Kaserne (Infanterie), daneben Fahrzeughallen mit Tarnnetz und Panzer, an beiden Enden Hubschrauber-Landeplaetze auf dem Dach mit drehendem Rotor, Tuerme mit Blinklicht; die drei Varianten und die B-Taste sind entfernt.
- Wehende Flaggen in Spielerfarbe (Dachkanten, Tuerme, Mast in der Mitte).
- Hofgebaeude: Wuestenpalette; Bohrturm (Huette, Fass, Fackel, Blinklicht), Chipfabrik (Saegedach, Luefter, Schornsteine mit Dampf), Forschungszentrum (Radar dreht, Kuppel, Tank), Satellitenstation (Blinklichter, Mast).
- Umgebung: Mesas, Buesche, tote Baeume, Fass/Kisten/Reifen/Sandsack/Wracks am Zaun, Staub.
- Belegt: Screenshots im Spiel, vitest 217/217.

## Stand 14.12.2026 (spaet): Korrektur nach Bens Sicht
- Felsen am Horizont: keine gestapelten Quader mehr, sondern verwitterte Formationen (Gesteinsschichten, Taille, Felsbrocken, Nadel) in `crag()` in `desert3d.js`.
- Steine, Buesche, tote Baeume und Zaun-Requisiten im Massstab zu den Einheiten verkleinert (etwa Faktor 2 bis 4).
- Keine Hubschrauber mehr auf den Landeplaetzen (Pad bleibt leer, ein Dach-Landeplatz im Padhaus).
- Kaserne: 14 verschiedene Abschnitte (Rundturm, Zeltreihe, Sandsteinhaus, Fahrzeughof, Hangar, Kommando, Tor, Langbau, Kuechenzelt, Munitionslager, Lazarett, Funkposten, Padhaus, Eckturm), je mit eigener Vor-/Rueckversetzung und Bodenfarbe; neue Kit-Formen `prism`/`pyr` fuer Zeltdaecher.
