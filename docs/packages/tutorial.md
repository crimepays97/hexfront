# Paket: Tutorial

> **Stand 20.12.2026 (gegen `origin/staging` geprüft):** gebaut, der "Entwurf" unten ist umgesetzt. Commit 5bc0dd0 (14.12.2026, "Tutorial: Menü-Knopf, 21 Schritte mit Hervorhebung, fester Gegner"), `public/tutorial.js`, `public/tutorial.css`, Test `test/tutorial.test.ts`.

- **Problem:** Neue Spieler sehen ein Echtzeit-Spiel mit vielen Leisten (Einheiten, Befestigungen, Taktik, Gebäude, Geld, Öl, Ticker) und wissen nicht, was sie tun müssen.
- **Intent:** Wer das Spiel zum ersten Mal startet, lernt in wenigen Minuten, was man tun kann und tun muss, und endet in einem echten, gewonnenen Spiel.
- **Goal:** Im Hauptmenü gibt es unter den drei Karten einen Knopf „Tutorial“. Er startet ein Spiel gegen einen **festen, vorprogrammierten Gegner**. Ein Ablauf aus Schritten führt mit kurzen Erklärungen, Hervorhebungen und Pop-ups durch Ziel, Kamera, Geld, Ticker, Einheiten bestellen, Spawn-Pfeil, Einheiten anklicken, Befestigungen, Arbeiter, Öl, Taktik, Nebel, Pause/Tempo und führt zum Sieg gegen den Gegner.

## Entwurf

- **Gegner:** Bot-Stufe `tutorial` (Server nimmt sie an, Name „Bot (Tutorial)“, zählt nicht in die Statistik). Der Browser spielt ihn aus einem festen Zeitplan (`ENEMY` in `public/tutorial.js`, nach Match-Tick), ohne Zufall: immer derselbe Ablauf.
- **Schritte:** `public/tutorial.js`. Info-Schritte pausieren das Spiel (Bot-Spiel: Pause ohne Limit) und haben „Weiter“. Aufgaben-Schritte laufen weiter und gehen von selbst weiter, wenn die Bedingung erfüllt ist (Beispiel: „2 Hoodlums bestellt“); jeder hat „Überspringen“.
- **Hervorhebung:** pulsierender Rahmen um ein Element (per Selektor) oder um ein Feldstück (aus Weltkoordinaten); bei Info-Schritten dunkelt der Rest ab, Klicks gehen durch.
- **Geld:** Wo ein Schritt viel Geld braucht (Befestigung, Gebäude), schenkt das Tutorial es (Aktion `give`, steht im Log).
- **Ende:** Sieg oder Niederlage zeigen ein Tutorial-Fenster (Nochmal / Hauptmenü) statt der Statistik-Endseite. Abgeschlossen wird in `localStorage` (`wf_tut`) vermerkt.
- **Sprachen:** nur Deutsch und Englisch.

## Stand

- 14.12.2026 gebaut und lokal im Browser bis zum Sieg durchgespielt (Menü-Knopf, 21 Schritte, fester Gegner, Ende-Fenster). Nicht gepusht.

## DoD

- Menü-Knopf; kompletter Durchlauf im Browser bis zum Sieg; Hervorhebungen sitzen auf den richtigen Elementen (Screenshots); `npx vitest run` grün; Test für den festen Gegner (immer derselbe Ablauf).
- 17.12.2026 Durchsicht gegen den Spielstand: korrigiert Lebensdauer (160 s), Ölpreis (2.500 $ je 100), Luftschlag-Pause (60 s), Wertung nach 20 Minuten (Stadt-Punkte); neu: Schritt Fraktionen, Schritt Mikrochips (Chipfabrik bauen), Bestell-Limit 30 Plätze, Taktik-Menü mit EMP/Gunship/Atombombe. Jetzt 22 Schritte, im Browser bis zum Chip-Schritt durchgeklickt. Nicht gepusht.
