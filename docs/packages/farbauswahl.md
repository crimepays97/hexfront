# Paket: Farbauswahl im Zahnrad (UI, eigene, Gegnerfarbe)

**Problem:** Die Farben sind fest: UI cyan, eigene Seite blau, Gegner rot. Wer sie nicht mag oder nicht gut sieht, kann nichts ändern.
**Intent:** Spieler stellen ihr Bild selbst ein, ohne dass sich die Voreinstellung ändert.
**Goal:** Im Zahnrad stehen drei Zeilen (UI-Farbe, Eigene Farbe, Gegnerfarbe) mit je einem Farbfeld. Klick auf das Feld öffnet einen Farbkreis (Winkel = Farbton, Abstand = Sättigung, Regler = Helligkeit, nur Team-Farben). Die Wahl wirkt sofort, bleibt gespeichert (`wf_col_ui|own|enemy`), „Zurücksetzen" stellt die alte Farbe her. Ohne Eingriff sieht alles aus wie vorher.

## Plan
1. `public/colors.js`: Rechnung (HSV/HSL, UI-Verschiebung, Team-Abstufungen), Speicher, DOM-Variablen `--ui-dh` / `--ui-sat`, `--tx-own` / `--tx-foe`. Getestet in `test/colors.test.ts`.
2. UI: alle 226 Cyan-Farben in `public/*.css` lesen jetzt `hsl(calc(Farbton + var(--ui-dh)) …)`; Zeichnungen der Konsole und Tasten (`instruments3d.js`, `console.js`) nutzen `ui()`. Grün, Gelb und Rot der Oberfläche bleiben.
3. Team: `models3d.js` (Einheiten, Basen), `render3d.js` (Zonen auf dem Feld, Neuaufbau bei Wechsel), `game.js` (Lebensbalken über den Einheiten), Lebenszeilen in der Konsole.
4. `public/color-picker.js` + Zeilen im Zahnrad (`tablet-system.js`, `.css`).
5. Test: vitest, e2e-Schritt in „Optionen", Screenshots.

## Stand
Gebaut 13.12.2026: vitest 123/123, tsc nur alter Fehler, e2e auf Kopie 23/23 (148 s, neuer Farb-Schritt in "Optionen"), Screenshots 1600x900 Standard und Grün/Violett/Orange geprüft. Zusätzlich: Knopf "Hauptmenü" im Sieg-Fenster.

## Grenzen
- Gefallene Soldaten (Leichen) behalten die Farbe vom Zeitpunkt des Todes.
- Banner „Sieg/Niederlage" bleibt blau/rot (Ergebnisfarben, keine Teamfarben).
- Der Hologramm-Vorschau-Block (`holo.js`) hat eigene Farben (Cyan/Orange) und bleibt unverändert.
