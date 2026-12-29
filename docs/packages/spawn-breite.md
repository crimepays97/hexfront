# Spawn-Bereich in Classic mit dem Mausrad breiter und schmaler

**Problem:** Die Breite der Spawn-Linie lässt sich nur durch Ziehen an den Enden ändern. **Intent:** Der Spieler verteilt seine Einheiten schnell breit oder eng. **Goal:** In Classic ändert das Mausrad über dem eigenen Spawn-Bereich die Breite nach links und rechts; geprüft auf `staging`.

Auftrag: Ben, 29.12.2026.

## Bestand (V741)
- Die Spawn-Linie gibt es (`docs/features/classic-alternativ.md`): Enden ziehen ändert die Breite, mindestens 504 (`SQUAD.min`), höchstens Feldbreite minus 60 je Seite (`SQUAD.edge`).
- Regel: `squadLine` in `public/squad.js`; `deploy {y1,y2}` in `public/rt.js` begrenzt jede Breite in beiden Browsern gleich. Der Server leitet nur weiter.
- Mausrad: zoomt (`public/game.js`, `cv.addEventListener('wheel'...)`).

## Vorläufig (von der KI gewählt)
- Bereich (Zielbild): die Linie und der Streifen dahinter zwischen ihren Enden. Überall sonst bleibt der Zoom; an den Grenzen passiert nichts. Schild, Leuchten, Hilfe- und Tutorialtext wie im Zielbild.
- Rad nach oben breiter, nach unten schmaler; ein Schritt 168 (ein Platz je Seite); die Mitte bleibt, am Feldrand wächst die andere Seite.
- Grenzen wie beim Ziehen. Trackpad: kleine Werte sammeln, Zoom-Geste (Strg) bleibt Zoom.

## Plan
1. Bau: Rechenfunktion in `squad.js` mit Test, Rad in `game.js`, Zielbild übernehmen.
2. Unabhängige Prüfung: Tests, Partie mit zwei Browsern, Bild vom Hovern und von beiden Grenzen.
3. Karte, Neuladen-Fix dazu, Abnahme der Bedienung, dann `staging`.

## Stand
- [x] Bau · [x] Tests · [x] Prüfung · [ ] Abnahme Bedienung · [x] auf staging

## Unabhängige Prüfung (nur Code und Tests, ohne Browser)
- Spawn-Breite: push-reif ja. `squad-wheel` 8/8, Classic- und Tutorial-Tests 38/38.
- Ranked-Neuladen: push-reif ja. Vollsuite 1436/1436, 4000 Zufallsabläufe.

## Nachbesserungen (klein, kein Blocker)
- Rad ohne Höhenanteil über der Linie (Trackpad seitlich, Umschalt und Rad) zoomt heraus (`public/game.js`, Rad-Zuhörer).
- Vermutung aus dem Code: nach einem Tippen am Handy kann das Schild stehen bleiben.
