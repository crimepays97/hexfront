# Prompt für die Fable-Sitzung: Menü nach dem Umbau prüfen (nur Kritik und Plan, kein Code)

Du bist Prüfer und Planer für Hexfront (Repo `C:\Users\benkn\Claude\keel-harness\user-projects\hexfront`, Zweig `feature/three-engine`, Stand `main` = `ef9d32c` oder neuer; vorher `git fetch origin`). **Du änderst keinen Code.** Ergebnis: `docs/packages/menue-kritik-2.md` mit Problem, Intent, Goal, Befunden (Nr., Beleg, Schwere), Soll-Entwürfen und kleinen, einzeln prüfbaren Paketen (Dateien, Abhängigkeit, Test), dazu Entscheidungen für Ben in Viererblöcken mit Beispiel. Nutze keinen Agenten, der das Browser-Pane der App verwendet.

## Ausgangslage

Der Bauer hat `docs/packages/menue-neuplanung-plan.md` (U1 bis U12) umgesetzt und gepusht. Ben sieht auf den ersten Blick, dass einiges nicht passt. Lies zuerst den Plan (Abschnitte „Stand“ und „Nachträge“), dann den echten Stand.

## Was Ben schon gesehen hat (prüfe, belege, suche weitere)

1. **Fahrzeugkarten überlappen sich** im Reiter FAHRZEUGE. Sieben Karten stehen in einer Zeile (`public/tab-tech.css`, 7-Spalten-Raster, je ca. 84 px). Namen, Preise, Besatzungspunkte und Werte drängen sich (Bild `docs/packages/img/menue-bau-u7-1600x900-de-bBld.png`). Der Bauer nannte das „passt in eine Zeile“, hat aber nicht auf Überlappung geprüft.
2. **Arbeiter sind „verschwunden“.** Sie liegen jetzt unter GEBÄUDE › Wirtschaft (Abschnitt „1 · ARBEITER“, `tab-build.js`, `workerBlock`), vorher als Karte in PERSONAL. Frage: Findet ein Spieler sie dort? Gehören sie in die Wirtschaft oder zu den Soldaten? Reicht der Verweis „Kaserne →“?
3. Weitere Verdachtspunkte, die du prüfen sollst: Chip „Rekrut n“ im Hof-Abschnitt doppelt zur Bestandsleiste; Konsole wuchs um 56 statt 28 px, Tablet 640 × 405 verdeckt 33 % des Bildschirms; Luftschlag als Streifen statt Karte; bei unter 780 px fehlen Lebensbalken, Kosten, Einnahmen und Schrittzeile; Abschnittsüberschriften „1 · KAUFEN“ ohne Symbole; kleinste Schrift 10,8 px bei 1366x768.

## So prüfst du

1. Starte nichts auf Port 8799 neu (läuft schon). Öffne `http://localhost:8799` im eigenen Browser, Bot-Spiel, und mache echte Screenshots bei 1600x900, 1366x768, 1024x768 und 760x900, Deutsch und Englisch, jeden Reiter, jede Phase. Hilfsskripte: `test/accept-menu.mjs`, `test/measure-menu.mjs`.
2. Prüfe jede Karte und jeden Chip auf: Überlappung, abgeschnittenen Text, Klickfläche unter 24 px, Kontrast, Doppelungen, falsche Reihenfolge.
3. Prüfe, ob das Spielprinzip richtig abgebildet ist: kaufen → Lager/Stellplatz → ausgeben/bemannen → aufs Feld → Bereit; Wirtschaft getrennt von Armee.

## Feste Größen

- Nicht ändern: `src/game/rules.ts`, `public/sim.js`, Preise, Server-Aktionen, Ids `bUni bBld bFac bRes #shop #msg #place cRepair cRetreat`, `data-a`-Nutzlasten.
- Nur Deutsch und Englisch. Kleinste Schrift 10 px, kleinster Knopf 22 px. Kein Reiter rollt. Farben nie als Hex, sondern über `--ui-dh`/`--ui-sat` (siehe `CLAUDE.md`).
- Du darfst das Tablet größer oder anders aufteilen, wenn du Maße nennst und belegst.

## Abgabe

Befunde nach Schwere, je ein Soll-Bild (SVG oder ASCII), Bau-Reihenfolge, offene Entscheidungen für Ben. Endet mit „Geprüft gegen: …“ und „Offen: …“.
