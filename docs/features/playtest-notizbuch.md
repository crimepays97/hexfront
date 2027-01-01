# Playtest-Notizbuch  (Datei: docs/features/playtest-notizbuch.md)

**Bleibt immer auf dem Testsystem und geht nie live (Bene, 1.1.2027).**

## Zweck
Bene und Ben halten beim Playtesten fest, was auffällt, ohne das Spiel zu verlassen. Die Eckdaten jedes Matches werden von selbst gespeichert, nur die Fragen beantworten sie.

## Ablauf
- Am Ende jedes Matches: Version, Zeit, Dauer, Karte, Fraktionen, Namen und Sieger werden gespeichert, dann öffnet sich der Bogen über dem Endfenster. Pflicht sind Spaß (1 bis 5) und „Sofort noch eine Runde?“.
- F8 im Match: Notizzeile mit Fehler, Unklar, Balance oder Idee, samt Tick. Das Spiel läuft weiter.
- Spielfehler (rote Zeile und nicht abgefangene Fehler) werden von selbst notiert, höchstens 5 je Seitenaufruf.
- Hauptmenü „Playtest“: Matches mit beiden Bögen nebeneinander, Notizen zum Abhaken, Spielplan (12 Matches), alles als Text kopieren.
- Ohne Verbindung wartet ein Eintrag im Browser und wird später gesendet.

## Werte
Höchstens 5000 Einträge, je Eintrag 8000 Zeichen. Der Bogen des anderen ist verdeckt, bis der eigene gespeichert ist, längstens 24 Stunden.

## Spielertext
Nur Deutsch, weil nur Bene und Ben es sehen: „Wie war das Match?“, „Spaß“, „Sofort noch eine Runde?“, „Wann war es entschieden, und wodurch?“, „Was war zu stark?“, „Was war nutzlos?“, „Wo war es langweilig?“, „Was war unklar?“.

## Sieg
Ändert nichts an Regeln, Punkten oder Sieg.

## Gehört nicht dazu
- Live: `/playtest.js` und `/api/playtest` antworten dort mit 404, das Spiel lädt nichts davon (`src/index.ts`, `test/playtest.test.ts`). Beim Übertragen nach `main` auf Live prüfen.
- Tauziehen: eigenes Endfenster, dort kommt der Bogen noch nicht.

## Entscheidungen
- Bene: nur Testsystem, Bogen nach jedem Match, Eckdaten von selbst, Übersicht im Hauptmenü.
- Von der KI gewählt: F8, die Fragen, das Verdecken bis zum eigenen Bogen, die Grenzen.
