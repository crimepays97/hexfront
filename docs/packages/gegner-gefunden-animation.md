# Gegner-gefunden-Bildschirm mit Annahme-Animation

**Problem:** Der Bildschirm „Gegner gefunden" war eine statische Karte; Annehmen änderte nur Text und Rahmen. Außerdem baute jede Änderung das ganze DOM neu und startete die Einflug-Animation erneut.
**Intent:** Das Matchmaking soll sich nach einem Ereignis anfühlen (Ben 19.12.2026).
**Goal:** Karten fliegen ein, VS schlägt ein (Schockringe), Annehmen zeichnet einen Ring um den Avatar und stempelt BEREIT; haben beide angenommen, rasen die Karten zusammen, VS explodiert, Blitz, dann Fraktionswahl bzw. Ladescreen.

## Plan und Stand
1. `flow.js`: DOM einmal je Spielerpaar bauen, danach nur Klassen und Texte setzen; beim Ausblenden nach Annahme läuft die Start-Animation zu Ende (Entfernen nach `animationend`, spätestens nach 4 s). **Fertig.**
2. `flow.css`: Animationen Einflug, Schock, Ring, Stempel, Clash, Blitz; `prefers-reduced-motion` schaltet alles ab. **Fertig.**
3. Version 499, Changelog. **Fertig.**

## Messungen
- Gegen Bot im echten Spiel (Port 8851): Einflug, Ring und Stempel, Clash-Bild; Bildschirm verschwindet nach Blitz (ca. 2 s).
- `npx vitest run --exclude ".claude/**" --exclude "node_modules/**"`.

## Offen
- Zwei echte Spieler (Annahme zeitversetzt) nicht gesehen, nur Bot.
- Auf einem schwachen Rechner startet die Animation wegen des Spielaufbaus verzögert.
