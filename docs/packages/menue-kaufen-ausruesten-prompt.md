# Prompt für die Fable-Sitzung: Reiter KAUFEN und AUSRÜSTEN planen (nur Plan, kein Code)

Du bist Planer für Hexfront (Repo `C:\Users\benkn\Claude\keel-harness\user-projects\hexfront`, Zweig `feature/three-engine`; vorher `git fetch origin`). **Du änderst keinen Code.** Ergebnis: `docs/packages/menue-kaufen-ausruesten-plan.md`. Ein anderer Bauer setzt ihn danach um; er bekommt nur diese Datei, also muss jedes Maß und jede Reihenfolge darin stehen.

## Problem · Intent · Goal

- **Problem:** Der Reiter SOLDATEN mischt drei Dinge: Kaufen (Rekruten, Waffen), Lager-Ausgabe (Waffen an Rekruten) und Hof (aufs Feld, verkaufen). Rekruten und Waffen stehen ohne Abstand nebeneinander. Gekaufte Waffen erscheinen als Chips nebeneinander in einer Zeile und sind schwer zu lesen. FAHRZEUGE ist wieder ein eigener Kaufreiter, die Besatzung wird aber woanders vergeben.
- **Intent:** Ben will zwei klar getrennte Tätigkeiten: **KAUFEN** (alles, was Geld kostet) und **AUSRÜSTEN** (alles, was schon gekauft ist, verteilen und aufs Feld bringen).
- **Goal:** Ein Spieler findet in jeder Lage in unter drei Sekunden, wo er etwas kauft und wo er es verteilt; die Gruppen sind visuell getrennt; das Prüfskript `node test/layout-check.mjs` bleibt bei 0 Treffern.

## Bens Wunsch (Originalton, sinngemäß)

1. Unter „Kaufen“ eine **Lücke zwischen Rekruten und Waffen**, damit man sie visuell besser trennt.
2. Gekaufte Waffen **untereinander** statt nebeneinander (Liste statt Chip-Reihe).
3. Das Bewaffnen und Ausrüsten anders lösen. Ben schlägt vor: ein Reiter **KAUFEN** (Waffen, Rekruten, Fahrzeuge, schön getrennt und kategorisiert) und ein Reiter **AUSRÜSTEN** (aus dem Lager Waffen an Leute geben, Sachen verkaufen, Leute in Fahrzeuge setzen, aufs Feld stellen). Diese zwei ersetzen SOLDATEN und FAHRZEUGE.
4. FORSCHUNG bleibt. WIRTSCHAFT kann Ben noch nicht bewerten: nicht umbauen, nur einordnen (Reihenfolge der Reiter, Name).

## Lies zuerst

- `CLAUDE.md` (Rekruten-Modell, Regeln für die Oberfläche), `docs/packages/menue-kritik-2.md` (Stand, Maße, Entscheidungen), `docs/packages/menue-neuplanung-plan.md`.
- Code: `public/tab-personal.js` + `.css` (SOLDATEN), `public/tab-tech.js` + `.css` (FAHRZEUGE), `public/tablet-kit.js` (Karten `card()`), `public/army-status.js` (`#army`), `public/game.js` (`TABS`, `openTab`, `gotoMod`), `public/price.js`.
- Echten Stand ansehen: `http://localhost:8799` (läuft, nicht neu starten), eigenes Playwright/Edge-Skript wie `test/layout-check.mjs` (`SHOTS=1`). Nicht das Browser-Pane des Hauptfensters benutzen.

## Zu klären und festzulegen (mit Begründung)

1. **Aufteilung** der heutigen Inhalte auf KAUFEN und AUSRÜSTEN: Rekruten, Waffen (Kauf), Fahrzeuge (Kauf, Luftschlag), Lager-Ausgabe, Besatzung, Hof/aufs Feld, Verkaufen, Rückzug. Jede Funktion steht genau einmal.
2. **Gruppierung in KAUFEN:** Kategorien mit Überschrift und sichtbarem Abstand (Linie, Hintergrund oder Rahmen). Passt das in 275 px Höhe ohne Rollen? Wenn nicht: Maße, Spalten oder Unterabschnitte nennen, nie Schrift unter 10 px.
3. **Gekaufte Waffen untereinander:** Zeilenaufbau (Name, Menge, was man damit tun kann), Maße, Verhalten bei vielen Sorten und vielen Waffen.
4. **AUSRÜSTEN als Ablauf:** Lager → an freie Rekruten ausgeben → in Fahrzeuge setzen → aufs Feld; wie sieht jede Zeile aus, was passiert bei „kein Rekrut frei“, was bei „Fahrzeug ohne Besatzung“?
5. **Bestandsleiste `#army` und Befehlsleiste `#cmd`:** bleiben sie, wandern sie, welcher Chip öffnet welchen Reiter?
6. **Reiter-Namen und Reihenfolge** (de/en), Tastenkürzel, Wirkung auf Konsole (Klick auf Einnahmen) und `gotoMod`.
7. **Platzieren-Phase** (`#place`) und Klick auf eigene Gebäude/Einheiten im Feld: wohin springt es?
8. **Schmales Fenster (<780 px)** und Tablet 640 × 405 (Platzieren 440): jedes Maß für 1600x900, 1366x768, 1024x768, 760x900.

## Feste Größen

- **Nicht ändern:** `src/game/rules.ts`, `public/sim.js`, Preise, Limits, Server-Aktionen; `data-a`-Nutzlasten, `data-kit`, `data-veh`, `data-cat`, `data-qty`; Ids `bUni bBld bFac bRes #shop #msg #place cRepair cRetreat #skip #sp #rep` (Reiter-Ids dürfen bleiben, auch wenn sich der Name ändert; wenn du eine Id ändern willst, nenne jede Test-Zeile, die daran hängt).
- Nur Deutsch und Englisch. Kleinste Schrift 10 px, kleinster Knopf 22 px, kein Reiter rollt. Farben nie als Hex, sondern `hsl(calc(<Ton> + var(--ui-dh,0)) calc(<Sättigung>% * var(--ui-sat,1)) <Helligkeit>%)`.
- Preis auf der Karte = Abbuchung des Servers (`test/price.test.ts`, e2e „Abnahme Menue").
- Nicht Teil der Aufgabe: neue Spielregeln, Kamera, 3D-Feld, Bot, Balance.
- **Bene hat Funktionen gebaut** (PaK, Panzerfaust, Mehrfachbefehle, Platzier-Warteschlange). Nichts davon streichen; Zweifel als Frage an Ben.

## So prüfst du Maße

Rechne jedes Maß aus und prüfe es im Browser mit einem Wegwerf-Prototyp im Scratchpad (nicht im Repo, nicht in `public/`). Ein Maß, das du nicht belegen kannst, kennzeichnest du als Annahme und nennst die Rückfalllösung.

## Abgabe

`docs/packages/menue-kaufen-ausruesten-plan.md` im Format von `docs/packages/TEMPLATE.md` mit:

1. Soll-Bild je Reiter (SVG oder ASCII mit Maßen, de und en).
2. Zuordnungstabelle: jede heutige Funktion → neuer Ort.
3. Pakete K10 ff. mit Reihenfolge, je Paket Dateien, Maße, Testzeilen, die sich ändern, Messkriterium.
4. Erweiterung des Prüfskripts `test/layout-check.mjs` (neue Reiternamen, neue Zustände).
5. Entscheidungen für Ben als Vierer-Blöcke mit Beispiel und Empfehlung, keine Fachwörter ohne Erklärung.

Endet mit „Geprüft gegen: …“ und „Offen: …“.
