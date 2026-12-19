# Paket: Folgen-Kamera (Cockpit, Befestigungen) und Neuigkeiten im Menü

**Problem:** In der Folgen-Ansicht sah man bei Helikoptern von außen auf den Rumpf, bei eigenen Befestigungen nur freies Sichtfeld statt der Waffe, und die Einheit blieb orange umrandet. Spieler hatten keinen Ort, an dem steht, was neu ist.
**Intent:** Folgen soll die Sicht der Einheit zeigen (Pilot, Schütze, Soldat); Spieler sollen Änderungen kurz nachlesen können.
**Goal:** Pilotenansicht bei Cobra, Vostok-7, Halcón und DIY-Heli; Waffe sichtbar im MG-Nest; Einheit abgewählt; Knopf „Neuigkeiten“ im Menü (Testsystem: alle Versionen, Live: nur große Pushes).

## Stand (VERSION 400)
- Helis: `model-cockpit.js` (Augpunkt, Instrumente, Hände, Frontscheibe), `followStep` in `render3d.js` (Kamera am Augpunkt, Scheiben des Modells ausgeblendet; Halcón mit geschlossener Haut nur Außenseiten).
- Befestigungen: Kamera über der Schulter des Schützen, Lauf unten in der Bildmitte (MG-Nest geprüft, Panzerabwehr nicht eigens).
- Biker (`sim.js`): weichen gegnerischen Panzern aus, Wendekreis als Vorausschau, kein Bremsen im Marsch, keine Häuser; der Angriffsbogen nach dem Schlag bremst wie bisher (Test `guerilla-biker`).
- Neuigkeiten: `changelog-menu.js`, `changelog.json`, Regel in `CLAUDE.md`.

## Abnahme
Screenshots im lokalen Spiel: MG-Nest, Cobra, Vostok-7, Halcón, DIY-Heli, Menü und Fenster Neuigkeiten. `npx vitest run`: 159 Dateien, 1087 Tests grün.

## Offen
- Panzerabwehr und Mörser (kein `nest`) in der Folgen-Ansicht nicht eigens geprüft.
- Eintrag „v323“ im Changelog ist aus der Versionsnotiz geschrieben, nicht von Spielern gegengelesen.
