# Paket: Darstellung auf three.js umstellen

Branch: `feature/three-engine` (von `proto/holo-three`, das auf `main` `0f064c7` aufbaut). Nur lokal, nicht gepusht.

## PIG

- **Problem:** Die Darstellung des Spiels ist ein 2D-Canvas mit handgeschriebener 2,5D-Projektion. Ein Hologramm-Tisch mit schwebender Insel (Star-Wars-Look) und echte Körper mit Licht und Schatten lassen sich so nicht sauber bauen.
- **Intent:** Nur die Engine wechseln. Regeln, Server, Simulation, Platzieren, Kaufen, Bedienung und Bildschirm-Texte bleiben so, wie sie heute sind. Der Freund baut parallel auf `main` weiter, also bleibt der Eingriff in `game.js` klein und klar abgegrenzt.
- **Goal:** `game.js` zeichnet das Spielfeld mit three.js: Feld 1600 × 900 und alle Maße der Figuren, Gebäude und Basen wie bisher (gleiche Zahlen aus `sim.js` und `drawUnit`/`mkbase`), das Feld rechteckig und möglichst platzfüllend in einer runden Holo-Insel über einem Hologramm-Tisch. Der Test `npm run test:e2e` läuft grün, ein Screenshot zeigt Platzieren und Kampf.

## Plan

1. `public/models3d.js`: Figuren und Basis-Gebäude als Körper, Zahl für Zahl aus `drawUnit`, `mkbase`, `groundBase` übernommen.
2. `public/render3d.js`: Szene (Tisch, Insel, Boden aus der bisherigen Wüsten-Textur, Zonen-Färbung, Ruinen), Kamera (gleiche Bedienung wie bisher), Effekte (Schüsse, Granaten, Explosionen, Rauch, Einschlagkrater, Leichen), Lebensbalken, Auswahl-Ringe, Platzier-Vorschau.
3. `public/game.js`: das 2D-Zeichnen und die Pixel-Kamera entfernen, Eingaben auf die neue Kamera umstellen. Spiellogik, Oberfläche und Netzwerk bleiben.
4. Prüfen: `npx tsc`, `npx vitest run`, `npm run test:e2e` mit `BROWSER=msedge`, Screenshots im Browser.

## Stand

- 12.12.2026: angelegt, Bau beginnt.

## DoD

- [ ] Maße 1:1 (Feld, Figuren, Basen) gegen `sim.js` und die alten Zeichenfunktionen geprüft
- [ ] Platzieren, Verkaufen, Info-Fenster, Rückgängig, Banner, Revanche wie vorher
- [ ] Kamera: Zoom, Drehen, Neigen, Verschieben, Touch wie vorher
- [ ] e2e grün, Konsole ohne Fehler
- [ ] Screenshot Platzieren und Kampf
