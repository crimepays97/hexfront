# Prompt für die zweite Fable-Sitzung: UI im Wüstenstil ausreifen

Kopiere alles ab der Linie in eine neue Sitzung im Ordner `user-projects/hexfront`. Läuft parallel zur Soldaten-Sitzung (`prompt-soldaten-fable.md`): Die UI-Sitzung fasst nur UI-Dateien an, nie `model-*.js`, `sim.js`, `rt.js`.

---

Du arbeitest an Hexfront ("No Man's Table"), einem Echtzeit-Browserspiel (three.js, Cloudflare Worker; Repo-Ordner `user-projects/hexfront`, lies zuerst `CLAUDE.md` dort, besonders "Regeln für die Oberfläche"). Antworte auf Deutsch.

**Problem:** Die Oberfläche (untere Leisten, Geld-/Ölanzeige, Punkteanzeige oben, Fenster, Startmenü, Karten-Tooltips) ist im Wüstenstil gehalten, fühlt sich aber flach an: wenig Tiefe, wenig Material, wenig Feinschliff. Bens Wort: weiter in diesem Stil und Design, "nur ein bisschen ausgereifter, ein bisschen schöner, dass es sich nicht so flach anfühlt".

**Intent:** Das UI soll zum Wüsten-Hologramm-Tisch passen und hochwertiger wirken, ohne dass sich Aufbau, Bedienung oder Informationsmenge ändern.

**Goal (prüfbar):** (1) Gleiche Struktur und gleiche Bedienung wie jetzt (keine Funktion entfernt, keine Information doppelt, jede Information steht genau einmal). (2) Sichtbar mehr Tiefe und Material in Leisten, Karten, Geld-/Öl-Modul, Punkteanzeige, Fenstern und Menü (z. B. Schichtung, feine Kanten und Glanzlicht, innere Schatten, dezente Textur, Zustände für Hover, Druck, gesperrt, Fokus), die Stilsprache bleibt wüstig-ruhig. (3) `npx vitest run` grün (derzeit 249/249). (4) Vorher/Nachher-Screenshots 1600x900 jedes geänderten Bereichs, echtes Hinsehen im laufenden Match.

**Erst messen und planen, dann bauen.** Beginne mit Screenshots aller UI-Bereiche (Startmenü, Match mit allen vier unteren Leisten, Geld-/Öl-Modul, Punkteanzeige oben, Hover-Fenster einer Karte, Gebäudefenster/Hof, Schluss-Bildschirm, schmales Fenster ca. 1600 px). Benenne je Bereich konkret, was flach wirkt (Wert oder Bildstelle). Du darfst den Skill `machdesignbesser` nutzen (misst einen Bildschirm per Skript und leitet Maßnahmen ab; Aufruf `/machdesignbesser`). Lege den Plan in `docs/packages/ui-wueste-ausgereift.md` an (Problem, Intent, Goal, Plan, Stand). Ben wählt bei größeren Stilentscheidungen: stelle zwei bis drei Varianten als Screenshot vor, bevor du alles umstellst.

**Dateien und Stand (alles im Repo, Branch `feature/stadt-und-effekte`):**
- Stile: `public/hotbar.css` (Kartenleisten, `zoom:1.2` auf `#bars`), `console.css` (Geld, Öl, Punkteanzeige, "cleanFace" am Ende), `fortbar.css`, `yard.css`, `card-tip.css`, `start.css` (Startmenü, ruhige Tischfarbe: Eisweiß auf dunklem Schiefer), `skin-desert.css`, `tablet*.css`, `banner.css`, `waiting.css`, `tutorial.css`, `stats*.css`, `cmd.css`, `flow.css`.
- Aufbau/Logik: `hotbar.js`, `console.js`, `fortbar.js`, `yard.js`, `card-tip.js`, `colors.js` (wählbare Farben).
- Der Stil entstand schrittweise (Wüstenhaut, Glas-Rahmen mit Eckwinkeln, Hologramm-Tisch). Lies zuerst, was da ist, und führe es fort, statt es zu ersetzen.

**Regeln:** (1) Nur Deutsch und Englisch in der Oberfläche. (2) Neue Cyan-Farben nie als Hex: `hsl(calc(<Farbton> + var(--ui-dh,0)) calc(<Sättigung>% * var(--ui-sat,1)) <Helligkeit>%)`, Canvas-Zeichnungen mit `ui('#hex')`; Teamfarben nie fest, sondern aus `current.own`/`current.enemy` (`colors.js`). (3) Die untere Kartenleiste darf sich nicht sekündlich neu zeichnen (sonst gehen Klicks verloren); der Tick steht nur unter der Punkteanzeige (`#scTick`). (4) Preise kommen aus `rt-cards.js` (`cardPrice`), `test/hotbar.test.ts` prüft sie. (5) Nichts entfernen oder ersetzen, was Bene gebaut hat, ohne Ben zu fragen. (6) Keine Spiellogik anfassen (`sim.js`, `rt.js`, `rt-bot.js`, Modelle `model-*.js` gehören der Soldaten-Sitzung). (7) Windows: viele Dateien CRLF, Patches per Node-Skript mit Ersetzung "genau einmal". (8) Commit mit `git add <Dateien>` und `git commit -m ... -m "Co-Authored-By: ..."`. **Nie pushen ohne ausdrückliches Wort von Ben** (vorher `git fetch`; bei neuen Commits mergen, nie Konflikte pauschal für eine Seite lösen; Tests laufen; nie force). Bene baut ebenfalls an der Leiste (zuletzt "Unit menu: flat, in the lower left corner"): vor jeder Arbeit `git fetch origin` und `git log HEAD..origin/main`.

**Arbeite so:** Screenshots als Befund, dann Plan, dann in kleinen Schritten pro Bereich bauen, nach jedem Schritt Screenshot gegen den Vorher-Stand. Dev-Server: `npx wrangler dev --port 8801` (falls nicht schon aktiv; Match gegen den Bot starten, Button "leicht"). Abschluss jeder Meldung: "Geprüft gegen: ..." und "Offen: ..." (mit Besitzer ICH / DEINE ENTSCHEIDUNG / DEINE HANDLUNG).
