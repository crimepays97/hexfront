# Prompt für die Fable-Sitzung: Rekruten-Modell planen (nicht bauen)

Du bist der Planer für Hexfront (Repo `C:\Users\benkn\Claude\keel-harness\user-projects\hexfront`, Zweig `feature/three-engine`, Stand `main` = `f7b3410` oder neuer). **Du baust nichts.** Du schreibst einen Plan mit Oberflächen-Entwurf in `docs/packages/rekruten-modell-plan.md` (Format: `docs/packages/TEMPLATE.md`, also Problem, Intent, Goal, Plan, Stand, Definition of Done). Gebaut wird erst danach von einer anderen Sitzung, mit deinem Plan und deinen Erkenntnissen. Antworten auf Deutsch, Coding-Namen englisch, Antwort zuerst, höchstens fünf Listenpunkte pro Liste.

## Problem (Bens Worte, sinngemäß)

Heute kann man Rekruten kaufen, aber Karten wie „Soldat+AK" und Fahrzeuge mit Besatzung kaufen Rekruten stillschweigend mit (Pakete M15 und M16 im Plan `docs/packages/menue-plan-fable.md`, Aktionen `kit` und `buy` mit `crew:true` in `src/game/rules.ts`). Das ist doppelt: Rekruten haben einen eigenen Kaufweg und stecken zugleich in anderen Karten. Zurückgezogene Einheiten bekommen außerdem auf einem anderen Weg wieder eine Waffe als neue Käufe.

## Intent

Ein einziges, durchgängiges Modell: Der Soldat entsteht nur als Rekrut. Alles andere (Waffen, Fahrzeuge, Gebäude) wird einzeln gekauft und braucht Rekruten, die man vorher gekauft haben muss. Eine Waffe, ein Fahrzeug oder eine Besatzung wird immer einem vorhandenen Rekruten zugewiesen. So gibt es genau einen Weg, jemanden zu bewaffnen oder zu besetzen, egal ob die Waffe frisch gekauft, aus der Fabrik oder von einer zurückgezogenen Einheit ist. Außerdem kann man verschiedene Waffen an verschiedene Rekruten verteilen, je nachdem, was man produziert oder gekauft hat.

## Goal (prüfbar)

1. Kein Kauf bucht mehr Rekruten still mit. Fehlt ein Rekrut, sagt die Karte „Rekrut fehlt" (grau, mit Preis des fehlenden Rekruten als Hinweis, ohne zu kaufen). Das ersetzt die Regeln aus M15 („Rekruten zuerst, fehlende mitkaufen") und M16 (`crew:true`).
2. Es gibt einen einzigen Zuweisungsweg: Waffe oder Besatzung zu einem freien Rekruten, auch für zurückgezogene Einheiten und für Waffen aus dem Lager.
3. Die Oberfläche macht diesen Weg ohne Erklärung verständlich (Entwurf unten gefordert).
4. Der Plan nennt jede Änderung an Regeln, Oberfläche, Bot und Tests und die Reihenfolge, in der gebaut wird. Jede Änderung hat einen prüfbaren Test.

## Pflichtlektüre vor dem Planen (echter Code, nicht aus der Erinnerung)

1. `CLAUDE.md` im Repo (Regeln für Ben und Bene: nie force-pushen, vor Push `git fetch`).
2. `src/game/rules.ts`: Aktionen `recruit`, `weapons`, `arm`, `armAll`, `man`/Besatzung, `kit`, `buy`, `sell`, `repair`, `retreat`, `undo`; Limits (Soldaten 60, Fahrzeuge 20); Zustand `base` (Hof), `stock` (Lager), Feld, Parkplatz; `view()`.
3. `public/price.js` (`kitPlan`, `totalPrice`, freie Rekruten zuerst), `public/tab-personal.js`, `tab-tech.js`, `tab-build.js`, `tablet-kit.js`, `game.js` (`kitBuy`, Zuweisen aufs Feld, Rückzug).
4. `docs/packages/menue-plan-fable.md` (M4, M5, M6, M15, M16, Entscheidungen E1 bis E5) und `docs/packages/tablet-konzept.md`.
5. `src/bot.ts`, `src/bot-run.ts` (der Bot kauft über dieselben Aktionen und muss weiter spielen).
6. Die Live-Seite `https://hexfront.benedict-moebius.workers.dev` im Browser ansehen: Reiter PERSONAL, TECHNIK, GEBÄUDE, FORSCHUNG, Konsole links. Screenshot 1600x900 je Reiter.

## Was der Plan beantworten muss

1. **Datenmodell:** Was ist heute ein „Soldat", ein „Rekrut", eine „Waffe im Lager", eine „Besatzung"? Welche Zustände braucht das neue Modell (Rekrut frei, Rekrut mit Waffe, Besatzung eines Fahrzeugs, Einheit im Feld, Einheit zurückgezogen)? Was ändert sich in `rules.ts`, was kann bleiben?
2. **Zuweisung:** Wie wird eine Waffe oder ein Fahrzeug einem Rekruten zugewiesen (Klick, Ziehen, Mengenwähler)? Was passiert mit Mengen („5 AK an 5 Rekruten")? Wie wählt man verschiedene Waffen für verschiedene Rekruten? Was passiert, wenn mehr Waffen als Rekruten da sind (Waffe wartet im Lager) und umgekehrt (Rekruten ohne Waffe bleiben Rekruten)?
3. **Zurückgezogene Einheiten:** Wohin geht die Waffe? Muss man sie neu zuweisen? Vorschlag mit Begründung, welcher Weg am einfachsten und am wenigsten doppelt ist.
4. **Preise und Hinweise:** Wie zeigt eine Karte „kostet X, aber es fehlt ein Rekrut", ohne zu kaufen? Preis auf Karte = Abbuchung bleibt Pflicht (`test/price.test.ts`, e2e „Abnahme Menue").
5. **Rückgängig:** Ein Klick = ein Rückgängig-Schritt (E3) bleibt. Welche Aktionen entstehen neu, wie bleibt das atomar?
6. **Oberfläche:** Entwurf je Reiter (ASCII-Skizze oder SVG-Mockup, de und en): Wo steht der Rekrutenvorrat und wie viele sind frei? Wie sieht eine Waffenkarte aus („kaufen", „zuweisen", „im Lager")? Wie sieht eine Fahrzeugkarte mit Besatzung aus? Hinweis „Rekrut fehlt". Nicht mehr als nötig: jede Information genau einmal, nur Deutsch und Englisch, Lesbarkeit wie M12 (kleinste Schrift 10 px, Knopf 22 px).
7. **Bot und Tests:** Was ändert sich am Bot? Welche Tests in `test/rules.test.ts`, `test/price.test.ts`, `test/menue-tabs.test.ts`, `test/bot.test.ts`, `test/e2e.mjs` müssen angepasst oder neu geschrieben werden? Der Plan liefert die Liste.
8. **Bene:** Welche Dateien ändern sich, die Bene auch anfasst (`rules.ts`, `sim.js`, Tablet)? Reihenfolge und Zuschnitt so wählen, dass wenige Konflikte entstehen.

## Entscheidungen, die du nicht selbst triffst

Sammle alle echten Alternativen als Liste „Entscheidung E1 bis En": je Option mit Wirkung, ein Vorschlag von dir, ein konkretes Beispiel in Alltagssprache. Ben beantwortet sie in Viererblöcken, bevor gebaut wird. Rate nicht.

## Pakete

Zerlege den Bau in Pakete R1, R2, … wie in `menue-plan-fable.md` (Ziel, Dateien, Abhängigkeit, Test), mit einer Bau-Reihenfolge. Kleine Pakete, jedes für sich testbar (vitest) und im Browser prüfbar.

## Grenzen

- Kein Code, keine Commits, kein Push. Nur die Planungsdatei (und ggf. Skizzen unter `docs/packages/`).
- Keine Agenten, die das Browser-Pane der App benutzen. Eigene Tabs mit `tabId`.
- Ende der Antwort: „Geprüft gegen: …" und „Offen: …" mit Besitzer (ICH, DEINE ENTSCHEIDUNG, DEINE HANDLUNG).
