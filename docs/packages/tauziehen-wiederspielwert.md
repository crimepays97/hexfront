# Tauziehen: Wiederspielwert

**Problem:** Eine Partie ähnelt der nächsten, und nach der Partie bleibt nichts.
**Intent:** Mehr Entscheidungen während der Partie und ein Grund, wiederzukommen.
**Goal:** Kiste in der Mitte, Welle aufsparen und Sturmangriff laufen im Spiel; Partien lassen sich als
Geist-Gegner abspielen; Monats-Saison und Langzeitwerte werden gespeichert und sind abrufbar.

Nur Testsystem, nur PC, nur die neuen Regeln (`b.tug.v2`).

## Plan

1. Regeln: Kiste, Aufsparen (höchstens 2 Lieferungen), Sturm-Leiste, auch für den Computer-Gegner.
2. Server: Partien speichern (begrenzt, ohne IP), Monats-Saison, Langzeitwerte, Abruf.
3. Verbinden: Partiewerte ans Ende melden, Geist-Gegner abspielen (zählt nicht für die Wertung).
4. Zweite, unabhängige Prüfung von Punkt 2 und 3, weil Nutzerdaten gespeichert werden.
5. Anzeige (Knöpfe, Auswertungsseite, Statistik, Geist-Wahl) folgt nach dem Zielbild.

## Stand

- 31.12.2026: begonnen.
- 31.12.2026: Regeln, Server und Verbinden gebaut: Geist-Partie (`public/tug-ghost.js`), Partiewerte ans Ende, Upload der Partien gegen den Computer (nur angemeldet), keine Kiste in der Einführung.
  Offen: Anzeige (Punkt 5), Ansehen im Browser.

## Fertig, wenn

- Modus-Tests grün, neue Werte genannt, alte Regeln unverändert.
- Speicherung von einer zweiten Person bzw. einem zweiten Prüfer angesehen.
