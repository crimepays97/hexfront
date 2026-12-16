# Paket: Stacheldraht-Barrikade

**Problem:** Infanterie läuft ungehindert über das Feld; es fehlt eine billige Befestigung, die sie aufhält.
**Intent:** Eine Holz-Stachel-Barrikade (Wunsch Ben 17.12.2026), die Infanterie umlaufen muss, schwere Fahrzeuge aber überfahren.
**Goal:** Karte "Stacheldraht" in der Befestigungsleiste; 300 lang, mit R in 45°-Schritten drehbar (Geistvorschau), mind. 100 Abstand zwischen Barrikaden; Infanterie und leichte Fahrzeuge (Technical, Biker, LKW) werden aufgehalten, schwere Fahrzeuge zerstören sie im Überfahren; nie Ziel von Beschuss.

## Entscheidungen (Ben)
- Preis 40.000 $. Zählt zu den 10 Befestigungen und 4 je Art.
## Annahmen (Ben prüfen)
- Schwer = Kampfpanzer, Mastodon, Mosquito (Fahrzeug ohne `light`); Technical, Biker, Sanitäts-/Radar-LKW zählen als leicht und werden aufgehalten.
- Das Überfahren entfernt die Barrikade (verschwindet wie ein Ablauf), kein Wrack.
- Auch gegnerische Infanterie wird aufgehalten; Schaden nimmt die Barrikade nie.

## Stand
Gebaut: `public/wire.js` (Geometrie), `sim.js` (`wireStep`, Zielwahl/Schaden ausgenommen, Lenkung), `rt.js` (Platzierung, Abstand, Drehung `r`), `model-wire.js`, `game.js` (Taste R, Geist), Tests `test/wire.test.ts`.
