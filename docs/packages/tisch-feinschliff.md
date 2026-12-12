# Paket: Tisch-Feinschliff (12.12.2026, lokal, nicht gepusht)

## PIG
- **Problem:** Auf dem Tisch flackert das Tablet, Geld und Tasten sind beim Blick aufs Tablet nicht im Bild, die Kamera kippt schon beim Zeigen aufs Feld nach unten, ist zu flach, und Einheiten-Werte stehen nur auf dem Tablet (im Gefecht schwer erreichbar). Das Rundenende startet ohne Vorlauf.
- **Intent:** Tablet und Feld bleiben auf einem Bild gut lesbar, die Kamera folgt ruhig der Absicht des Spielers, Einheiten-Bedienung ist dort, wo man hinschaut.
- **Goal:** Die acht Punkte unten sind lokal gebaut, per Screenshot und Messung belegt, e2e grün; Push erst auf Bens Wort.

## Punkte (Ben, 12.12.2026)
1. Kamera etwas weniger flach, Blickwinkel auf das Feld rund 35 Grad.
2. Tablet flackert nicht (Ursache klären, evtl. unterlegte Fläche mit Textur als Verdecker).
3. Geld und Tasten sind beim Blick aufs Tablet im Bild.
4. Tablet und Feld zugleich gut erkennbar, Tablet und Tasten ggf. größer.
5. Kamera kippt erst nach unten, wenn der Zeiger am Tablet ist (nicht schon über dem Feld); unterer Bildschirmstreifen (ca. 10 %) zählt immer als Tablet-Zone, kein Hochwischen zwischen den Tasten.
6. Einheiten-Werte und Befehle (Rückzug, Evakuieren, Verkaufen, Reparieren) als kleine Hologramm-Anzeige über der Einheit.
7. Rundenstart: Kamera fokussiert das Feld, die Einheiten starten erst nach 2 Sekunden.
8. Lesbarkeit von Tablet und Tasten hängt nicht vom Fensterformat ab.

## Stand
- B (Punkt 6) gebaut 12.12.2026: `#uholo` (unit-holo.js/.css), `test/e2e.mjs` auf `#uholo` umgestellt, e2e-Lauf steht aus. Teilpakete: A Kamera (render3d.js: 1-5, 7 Kamera, 8) · B Hologramm-Anzeige (game.js/base.js: 6) · C Startverzögerung (rules.ts, game.js: 7 Verzögerung).

## DoD
- Je Punkt: Screenshot oder Messwert, `npx vitest run` grün, e2e (Temp-Kopie) grün, nichts gepusht.
