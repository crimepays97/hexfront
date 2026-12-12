# Paket: Einblendungen zwischen und vor den Runden, Revanche

Branch: `feature/runden-einblendungen` (von `main`, Stand `c042654`). Nur lokal, nicht gepusht.

## PIG

- **Problem:** Der Spielablauf hat keine sichtbaren Übergänge. Runde, Kampf, Rundenausgang und Spielende erscheinen nur als Textzeile unter dem Feld. Eine Revanche gibt es nur über den kleinen Knopf „Neues Spiel“.
- **Intent:** Der Ablauf soll sich wie ein Spiel anfühlen und jeder Spieler soll auf einen Blick wissen, wo er steht.
- **Goal:** Zwischen und vor den Runden erscheinen kurze Einblendungen im Stil der Oberfläche. Am Spielende gibt es einen großen Gewonnen/Verloren-Bildschirm mit „Nochmal spielen“ gegen denselben Gegner. Kein Server-, Regel- oder Simulationscode ändert sich.

## Zeitliche Platzierung

1. Aufstellung beginnt (Runde 1, nach Revanche und nach jedem Rundenende): Einblendung „Runde n“, bei n > 1 mit „+Vorrat“.
2. Beide klicken „Bereit“, der Kampf beginnt: kurze Einblendung „Kampf“. Nicht bei der Kampf-Wiederholung.
3. Kampf zu Ende, Server meldet das Rundenergebnis: Einblendung „Sieg“, „Niederlage“ oder „Unentschieden“ mit Basisschaden, danach „Runde n+1“.
4. Eine Basis ist bei 0: kein Banner, sondern ein stehender Bildschirm „Gewonnen“ / „Verloren“ mit „Nochmal spielen“ und „Schließen“.

Zuschauer sehen nur die Rundeneinblendungen, keine Sieg-/Niederlage-Texte.

## Plan

1. `public/index.html`: Elemente `#bn` (Einblendung) und `#fin` (Endbildschirm) samt Stil. Gleiche Schrift und gleiche Kantenlinien wie Dock und Karten.
2. `public/game.js`: Warteschlange für Einblendungen, Auslöser in `applyView` und `startBattle`, Endbildschirm in `ui()`, Texte auf Deutsch, Englisch und Chinesisch.
3. Revanche: bestehende Aktion `restart` aus `src/game/rules.ts`. Keine Regeländerung.
4. Test: bestehende Tests laufen unverändert, Browser-Test mit zwei Spielern prüft Einblendungen und Revanche.

## Beachten

- `main` ändert sich laufend durch den Mitentwickler. Vor jedem Commit `git fetch origin` und Abgleich.
- Nichts an `sim.js`, `rules.ts`, `game-room.ts`. Die Simulation muss auf Server und Client identisch bleiben.

## Stand

- 12.12.2026: Gebaut, mit `origin/main` (Spitze `0ddc875`, Vollbild-Layout) zusammengeführt, Konflikte in `game.js` und `index.html` gelöst. Lokal committet, nicht gepusht.

## DoD

- [x] `npm test` grün, `npm run typecheck` grün
- [x] Zwei Browser spielen Runde 1, 2 und bis zum Ende: Einblendungen in der richtigen Reihenfolge
- [x] „Nochmal spielen“ startet bei beiden Spielern Runde 1
- [x] Screenshot der Einblendung und des Endbildschirms geprüft
- [x] Gegen `origin/main` abgeglichen (zwei Konflikte gelöst, danach alle Prüfungen erneut grün)
