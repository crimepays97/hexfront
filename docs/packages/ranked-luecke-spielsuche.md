# Paket: Ranked-Lücke schließen, Spielsuche für Classic

**Problem:** Wer ein Ranked-Spiel verliert, entgeht der Wertung (Tab schließen oder falsche Siegmeldung); das neue Classic hat keine Gegnersuche. **Intent:** Rangpunkte stimmen; Classic lässt sich wie Endless Spawn spielen. **Goal:** Beide Fälle sind per Test belegt geschlossen, und Classic bietet Gegnersuche (Ranked, Unranked) und Einladungslink (unranked).

Auftrag: Ben, 29.12.2026. Ausgangsstand: `origin/staging` (V739), auf `staging` als V741.

Namen im Code: `alt` = neues Classic (im Menü „Classic“), `classic` = Endless Spawn.

## Teil 1: Ranked-Lücke

Gilt nur für Spiele aus der Ranked-Suche, zwei Menschen mit Konto. Einladung, Unranked, Bot und 2 gegen 2 bleiben wie heute.

| Fall | Ergebnis | Herkunft |
|---|---|---|
| Spiel läuft über 1 Minute, einer ist 60 s getrennt, der andere da | der andere gewinnt, gewertet | Ben 18.12., `ranking-system.md` Punkt 6 |
| Trennung in der ersten Minute, oder beide weg | nicht gewertet (wie heute) | Annahme aus `ranking-system.md` |
| Ein Browser meldet die eigene Niederlage | Spiel endet, gewertet; auf die Zahlen des Siegers wird höchstens 30 s gewartet | Annahme Team |
| Ein Browser meldet den eigenen Sieg | Spiel läuft weiter, bis der andere bestätigt (gewertet) oder widerspricht (nicht gewertet) | Annahme Team |
| Eigene Siegmeldung, Gegner verbunden, aber 30 s still | Spiel endet, nicht gewertet | Annahme Team |
| Meldung mit einem Tick, der in der Zukunft liegt | verworfen | Annahme Team |

Ist der Wartende höchstens 10 s weg (Neuladen, Netzaussetzer), läuft die 60-s-Frist des Gegners weiter und wird erst bei seiner Rückkehr vollzogen; länger weg gilt „beide weg“.

Wer mit offener eigener Siegmeldung die Verbindung verliert, verliert dadurch nicht: ungewertet, wenn der andere still bleibt.

Grenze, die bleibt: Der Server rechnet das Spiel nicht nach. Wer seinen Browser manipuliert, kann eine Niederlage weiter in „nicht gewertet“ verwandeln; mit einer falschen Siegmeldung endet das Spiel des Gegners nach 30 s (ungewertet). Einen Sieg kann er nicht mehr erschleichen.

Nicht in diesem Paket: Aufgeben-Knopf, Rückfrage vor dem Gang ins Menü, Anzeige „Gegner getrennt“.

## Teil 2: Spielsuche Classic

1. Menü: „Classic“ zeigt „Gegnersuche Ranked“, „Gegnersuche Unranked“, „Einladungslink“. Gegen den Computer bleibt. Kein 2 gegen 2 (Annahme: Classic ist 1 gegen 1).
2. `POST /api/match?mode=alt` (ohne `mode` = Endless Spawn), dazu wie bisher `ranked=1` und `own=`. Je Modus eigene Warteschlange.
3. Ranked-Classic zählt in einer **eigenen Rangliste**. Jeder Modus hat seine eigene: Classic, Endless Spawn, später Tauziehen (Ben 29.12.2026: „die Rangliste bei Classic und Endlos, und dann auch bei dem Tauziehen, die sind immer getrennt“). Die bisherigen Punkte sind die Endless-Spawn-Rangliste. Punkte, Platzierungsspiele, Tageslimit je Paar und Gegnersuche rechnen je Modus; eine Admin-Sperre gilt für alle. Die Rangliste-Ansicht schaltet zwischen den Modi (`?mode=alt`, ohne `mode` = Endless Spawn). Für Tauziehen wird nichts gebaut und keine Tauziehen-Datei angefasst; der Modus-Schlüssel muss ihn nur später aufnehmen können.
4. Aus Classic-Spielen werden keine Einheiten-Zahlen gespeichert (andere Preise und Einheitenwerte würden die Statistik verfälschen; Annahme).
5. Classic per Einladung, Unranked oder Bot bleibt ungezählt wie heute.

## Plan

| Schritt | Dateien |
|---|---|
| A Server | `src/game-room.ts`, `src/lobby.ts`, `src/index.ts`, `src/stats.ts`, `public/messprotokoll.json`, Tests `test/ranked-*.test.ts` |
| B Menü und Anzeige | `public/start.js`, `public/game.js` (klein), Tests `test/match-menu-*.test.ts` |
| C Prüfung | alles, nur lesen; Angriffe auf die Regeln, Testpartie mit zwei Browsern, Bild des Menüs |
| D Abnahme, Karte, Feature-Blatt | `public/changes.json`, `docs/features/` |

Vertrag zwischen A und B:
- Menü ruft `/api/match?mode=alt[&ranked=1][&own=<id>]`.
- `join` sendet wie bisher `alt: true`.
- Der Zustand (`state`) bekommt `forfeit: true`, wenn das Spiel durch Verlassen entschieden wurde; `winner` ist gesetzt, `ph` ist `over`.

## Stand

- [x] Plan
- [x] A Server (ranked 28/28, Vollsuite 1404/1410, die 6 roten waren Zeitüberschreitungen und einzeln grün)
- [x] B Menü und Anzeige
- [x] C Prüfung: zwei Durchgänge, Urteil „push-reif ja“; alte Datenbank läuft unverändert weiter
- [x] D Abnahme: Vollsuite 1429/1429 in 222 Dateien (`npx vitest run --testTimeout=120000`)

Bekannte Lücken: In der Admin-Liste stehen die neuen Zahlen versetzt unter den Überschriften. Ein Seitenfehler `isReady` trat einmal im Testbrowser auf, Ursache ungeklärt.

### Befunde aus der Prüfung (29.12.2026), alle behoben

1. MUSS: Wiederholtes `join` setzt die 30-s-Frist neu, das Ergebnis lässt sich beliebig aufschieben. Regel: Frist nur nach echter Trennung verlängern, höchstens einmal.
2. MUSS: Waren beide weg und einer kommt zurück, gewinnt er durch Verlassen. Regel: nach gleichzeitiger Trennung gewinnt niemand durch Verlassen, bis beide wieder da waren.
3. Ungewertetes Ende zeigt keinen Hinweis (`state.unrated`).
4. Ergebnis-Meldung geht bei Verbindungsabbruch verloren; „Warte auf Bestätigung“ sagt nicht, dass man warten muss.
5. Admin: Classic-Spieler erscheinen mit 1000 Punkten und 0 Spielen; Historie ohne Modus.

Grenze, bewusst: Ein verbundener, aber stiller Verlierer (auch ein eingefrorener Handy-Tab) führt zu „nicht gewertet“.

## DoD

Fälle aus der Tabelle je als Test grün · Vollsuite grün (rote Dateien einzeln wiederholt) · `node tools/push-gate.mjs` ohne Sperre · Screenshot des Classic-Fensters · zwei Browser finden sich in der Classic-Suche · gewertetes Classic-Spiel erscheint in der Rangliste.
