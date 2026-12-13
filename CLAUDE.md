# CLAUDE.md — Hexfront

Zwei Leute entwickeln hier gemeinsam: Bene (Repo-Besitzer) und Ben (Mitarbeiter). Jeder arbeitet mit eigenem Claude. Diese Datei sorgt dafür, dass sich niemand gegenseitig überschreibt, ohne dass jemand etwas Besonderes tun muss.

## Vor jeder Arbeit und vor jedem Push (verbindlich)

1. `git fetch origin` und `git log --oneline HEAD..origin/main`. Steht dort etwas, erst `git merge origin/main` (oder `git pull`), Konflikte lösen, Tests laufen lassen, dann weiterarbeiten.
2. **Nie `git push --force` oder `--force-with-lease` auf `main`.** Ist ein Push abgelehnt, heißt das: erst mergen, nicht erzwingen.
3. **Konflikte nie pauschal für die eigene Seite lösen** (kein `-X ours`/`theirs`, kein „meine Version übernehmen"). Beide Änderungen lesen und beide behalten. Beispiel: ändert die eine Seite Preise oder Regeln in `src/game/rules.ts` und die andere die Anzeige in `public/`, müssen beide Teile am Ende zusammenpassen.
4. Jeder Push auf `main` baut die Live-Seite (`hexfront.benedict-moebius.workers.dev`, Cloudflare Workers Builds). Pushe nur, wenn `npx vitest run` grün ist.
5. Löschst oder ersetzt du eine Funktion, die der andere gebaut hat, frage vorher den Menschen, mit dem du arbeitest.

## Aufbau in drei Sätzen

- Server (`src/`, Cloudflare Worker + Durable Object `game-room.ts`) besitzt alle Spielregeln. `src/game/rules.ts` und `public/sim.js` sind die gemeinsame Wahrheit für Server und Client; Preise und Werte stehen dort, nicht in der Oberfläche.
- Client (`public/`, three.js): `game.js` ist die Verdrahtung, `render3d.js` das Hologramm-Feld, `console.js` die Konsole links (Geld, Einnahmen, Kosten, Tasten), das Tablet rechts (640 × 405; Reiter KAUFEN/AUSRÜSTEN/WIRTSCHAFT, darunter Bestandsleiste `#army` aus `army-status.js`, unten Befehlsleiste `#cmd` „Alle Einheiten“; Plan: `docs/packages/menue-neuplanung-plan.md`) besteht aus den drei Reitern `tab-buy.js` (KAUFEN: Rekruten, Waffen, Fahrzeuge, Stellungen, Luftschlag), `tab-equip.js` (AUSRÜSTEN: Waffen an Rekruten, Soldaten und Fahrzeuge aufs Feld, bemannen, verkaufen) und `tab-build.js` (WIRTSCHAFT; Plan: `docs/packages/menue-kaufen-ausruesten-plan.md`) (Hilfen: `price.js`, `tablet-kit.js`, `tablet-icons.js`).
- Bot und Startbildschirm: `src/bot.ts`, `src/bot-run.ts`, `public/start.js`; der Bot sieht nur `view(game, seat)` und handelt nur über `applyAction`. Details in `docs/packages/bots.md`.

## Rekruten-Modell (seit 12.12.2026, Plan: `docs/packages/rekruten-modell-plan.md`)

- Ein Soldat entsteht nur als Rekrut (`recruit`). Waffen werden ins Lager gekauft (`weapons`) und im Reiter AUSRÜSTEN an freie Rekruten ausgegeben (`arm`, gesperrt wenn Rekruten fehlen). Fahrzeuge nehmen ihre Besatzung aus freien Rekruten (`buy`), **kein Kauf bucht Rekruten mit**.
- Nach dem Kampf: Ein zurückgezogener Soldat ist wieder Rekrut, seine Waffe liegt im Lager (`settle` in `rules.ts`). Ein zurückgezogenes Fahrzeug behält seine Besatzung.
- Die Server-Aktion `kit` liegt unbenutzt in `rules.ts` (kein Entfernen ohne Absprache); `buy` kennt kein `crew:true` mehr.
- Im Hologramm gibt es keinen Waffentausch und kein "besetzen" für geparkte Fahrzeuge; das geht über den Reiter AUSRÜSTEN (Waffenzeile, Fahrzeug-Zelle).

## Veteranen und Punkte (seit 13.12.2026)

- Es gibt keine Stufen mehr: keine Forschung (Reiter FORSCHUNG und Aktion `upgrade` entfernt) und kein Level-up durch Überleben (am 13.12. getestet und wieder entfernt: ohne Level-up gewinnt der Führende nach Runde 1 nur noch 67 % statt 83 % der Partien). `g.lv` in `rules.ts` wird nicht mehr gelesen.
- Kein Siegbonus und kein Kopfgeld.
- Basisschaden = Manpower der Überlebenden des Siegers (Soldat 1, Fahrzeug = Besatzung) × Rundenfaktor 0,5 + 0,15 je Runde, mindestens 1 (`baseDamage`). Die Anzeige in der Bildmitte nutzt `last.mp` und `last.f`.
- Höchstens 5 Gebäude (Artillerie, MG-Nest, PaK) gleichzeitig im Feld (`MAX_STRUCTURES`, Fehler `structures`).

## Zielwahl im Kampf (seit 13.12.2026)

- Jede Einheit greift den nächsten Gegner an und bleibt an dem ersten, der in Reichweite kommt, bis er ausgeschaltet ist (`target` in `sim.js`). Keine automatische Konter-Wahl, das ist Absicht: Der Spieler soll gut aufstellen. Läuft das Ziel aus der Reichweite, wechselt sie nur, wenn ein anderer Gegner in Reichweite ist.
- Panzerfaust und Panzerabwehr treffen Hubschrauber. Panzerfaust +50 % gegen MG-Nest (`vsMg`), Kampfpanzer +50 % gegen Stellungen (`vsBld`).

## Regeln für die Oberfläche

- Sprachen: nur Deutsch und Englisch. Kein Chinesisch, keine Sprachen auf Vorrat.
- Preis auf einer Karte muss der Abbuchung des Servers entsprechen. Das prüft die Abnahme im Test (`test/e2e.mjs`, Schritt „Abnahme Menue") und `test/price.test.ts`.
- Jede Information steht genau einmal (Geld, Einnahmen, Runde, Leben nur in der Konsole). Menü-Konzept und Befunde: `docs/packages/menue-plan-fable.md`, `docs/packages/tablet-konzept.md`.
- Farben (seit 13.12.2026, `public/colors.js`, Zahnrad-Menü): UI-, Eigen- und Gegnerfarbe sind wählbar. Neue Cyan-Farben im CSS nie als Hex schreiben, sondern als `hsl(calc(<Farbton> + var(--ui-dh,0)) calc(<Sättigung>% * var(--ui-sat,1)) <Helligkeit>%)`, Zeichnungen auf Canvas mit `ui('#hex')`; Team-Farben nie fest `#2f78ff`/`#ff3b3b`, sondern aus `current.own`/`current.enemy`.
- Server-Nutzlasten der Knöpfe (`data-a`) und die Ids `bUni bBld bFac #shop #msg #place` nicht ohne Not ändern, Tests hängen daran.

## Tests

- `npx vitest run` — Regeln, Preise, Bot, Tab-Rendern (schnell, vor jedem Push).
- `npx tsc --noEmit` — ein alter Fehler in `test/instruments.test.ts` ist bekannt.
- `npm run test:e2e` — zwei Browser gegen den laufenden Dev-Server (`npm run dev`). **Wrangler lädt neu und trennt alle Verbindungen, sobald sich eine Datei unter `src/` oder `public/` ändert; den Lauf darum gegen eine Kopie des Repos ohne laufende Bearbeitung fahren**, sonst scheitern Klicks scheinbar zufällig. Der Schritt „Befehl im Kampf kommt bei beiden an" hing bei Ben im Lauf auf einer Kopie; Bene prüft, ob er bei ihm läuft.
- Bei Änderungen an der Oberfläche: echter Screenshot im Browser ansehen (1600x900), nicht nur den Text lesen.
