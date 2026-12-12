# Paket: Runder Holo-Tisch mit Orbit-Kamera, UI am Bildschirm (12.12.2026, lokal, nicht gepusht)

## PIG
- **Problem:** Tablet und Tasten waren in den 3D-Tisch eingelassen. Dadurch hängt ihre Lesbarkeit von Kamera, Fenstergröße und Zeigerposition ab (Hover-Zoom, Flackern, Perspektive, Kopfbewegung).
- **Intent:** Die Bedienelemente kleben fest am Bildschirm, die Kamera bewegt sich nur durch bewusstes Orbit, Zoom und Verschieben des Spielers.
- **Goal:** Ein schlicht runder Holo-Tisch mit Orbit-Kamera; Tablet rechts unten und Tasten-/Geld-Konsole links unten, beide leicht geneigt und im bisherigen Design; keine Kamerabewegung durch den Zeiger; e2e grün.

## Entscheidung (Ben, 12.12.2026)
1. Tisch komplett rund, ohne eingelassene Podeste, Ausbuchtungen oder Tablet-Aussparungen.
2. Kamera: freier Orbit 360° um den Tisch (Gieren), Neigung nur über dem Tisch (etwa 5° bis 90°, nie darunter), Zoom, Verschieben. Keine Kamerabewegung durch Zeigerbewegung, kein Hover-Zoom, keine Kopfbewegung.
3. Tablet-Fenster bleibt (schöner Rahmen), fest am Bildschirm rechts unten, leicht geneigt wie ein Tablet-Bedienelement.
4. Anzeige mit Geld und Tasten fest links unten, ebenfalls angeschrägt, im bisherigen Design (Share Tech Mono, Cyan, 8-stelliges LED-Geld).
5. Hologramm-Panel über Einheiten (`#uholo`) und 2-s-Vorlauf bleiben.

## Annahmen (nicht von Ben, jederzeit änderbar)
- Steuerung: Rechte Maustaste ziehen = Orbit (Gieren und Neigung), Mausrad = Zoom zum Zeiger, mittlere Taste oder Umschalt+Rechts ziehen = Verschieben; Touch: ein Finger Orbit, zwei Finger Zoom und Verschieben. Linke Maustaste bleibt Platzieren und Auswählen.
- Unter 700 px Fensterbreite bleibt der bisherige flache Modus (Tablet unter dem Bild).
- Rundenstart: die Kamera gleitet zurück auf Zoom 1 und Mittelpunkt, Blickrichtung bleibt.

## Stand
- Teilpakete: T Tisch und Kamera (render3d.js) · U Bildschirm-UI (Tablet, Konsole, index.html, tablet*.css, game.js-Anbindung, e2e).
- **T fertig (12.12.2026, lokal, nicht committet).** Runder Tisch (Scheibe mit Fase, runde Mulde, kein Podest, kein CSS3D, kein Tablet-/Instrumenten-Code) und Orbit-Kamera in `public/render3d.js`.
  - Kamera: `cam.yawT` frei (endlos), `cam.tiltT` = Elevation 5..88 Grad (Alias `pitchT`), `cam.zoom` 0.5..4 (Abstand = D/zoom), `cam.px/py` = Zielverschiebung in der Tischebene (Welteinheiten, geklemmt auf Tischradius). Kein Zeiger-/Hover-Einfluss mehr. `R.orbit(yaw, tilt)` setzt jetzt auch die Neigung (geklemmt); `R.panPx(dx, dy, x, y)` greift den Tischpunkt unter (x,y) und wirkt bei jedem Zoom (game.js sperrt heute noch bei zoom <= 1.001, das ist U); `R.zoomAt` haelt den Punkt unter dem Zeiger fest; `R.home()` und Taste Home = Standardansicht; `R.reset(yaw)`. Beim Wechsel auf Phase `bat` gleitet die Kamera auf Zoom 1 und Mitte, Blickrichtung bleibt.
  - Rad-Handler am `#tablet` entfernt, render3d fasst `#tablet` nicht mehr an und setzt die Klasse `flat` NICHT mehr. Modus: `R.mode()` = `'wide'` (Fensterbreite >= 700) oder `'flat'`; bei Wechsel feuert `window` das Ereignis `hexfront-mode` (`detail` = Modus). U muss `flat` am `#tablet` selbst setzen (z. B. auf dieses Ereignis hoeren und einmal beim Start `R.mode()` lesen).
  - Duenne Stuetzfunktionen (No-ops, bis U sie aus game.js entfernt): `R.setInstruments`, `R.keyHover`, `R.keyPress`, `R.pickKey` (gibt null), `R.keyScreen` (gibt null).
  - `window.__hf3d` = `{ camera, cam, HG, K, HGY, ZG, def, tcam }` (`look` gibt es nicht mehr).
  - **`public/instruments3d.js` ist jetzt reiner 2D-Zeichencode ohne three.js**, Exporte fuer die DOM-Konsole: `drawKeyFace(ctx, w, h, name, state, extra, lang, pressed)` (name `undo|new|speed|ready`; state `locked|armed|down|waiting|both|pressed|active`; extra z. B. `'1/2'` fuer den Tempo-Zaehler), `drawMoneyFace(ctx, w, h, value, lang)` (value `null` = aus; zeichnet das 680x150-Bild skaliert auf w x h), `KEY_NAMES`, `KEY_SIZE` (empfohlene Canvasgroessen), `MONEY_SIZE`, `loadInstrumentFont(done)` (Share Tech Mono laden, dann neu zeichnen). Entfernt: `createInstruments`, `PANEL_W`, `PANEL_D`.

## DoD
- Screenshots 1600x900, 1100x900, 880x843 mit Orbit-Ansichten; keine Kamerabewegung bei Zeigerbewegung (Messung); Tasten klickbar; vitest und e2e grün; nichts gepusht.
