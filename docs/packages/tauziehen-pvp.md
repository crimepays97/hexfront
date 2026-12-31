# Paket: Tauziehen 1 gegen 1 und moderner Modus

## 1. Problem, Absicht, Ziel
- **Problem:** Tauziehen geht nur gegen den Computer und hat außer Bestellen, Ausbauen und Brandgraben wenig zu entscheiden.
- **Absicht:** Ein Modus, den zwei Menschen gern gegeneinander spielen: lesbarer Rhythmus, wenige Befehle, ein klares Ende.
- **Ziel:** Auf dem Testsystem 1 gegen 1 spielbar (Gegnersuche und Einladungslink), ohne dass beide Browser auseinanderlaufen, und mit den Ideen aus Abschnitt 2.

## 2. Ideen

Vorbilder sind Age of War, der Modus „Tug of War“ in WarSelection und Warpips; wie gut deren Regeln belegt sind, ist unterschiedlich (WarSelection: kaum). Namen, Grafiken und Texte sind eigene. Alle Zahlen sind Startwerte, die Paket 10 nachzieht. Erste spielbare Stufe: nach Paket 3 (1 gegen 1 per Einladungslink, nur Testsystem, noch ohne die neuen Ideen).

| Idee | Vorbild | Regel (Startzahlen) | Nutzen | Risiko |
|---|---|---|---|---|
| **Aufholgeld** | Warpips, Age of War (Lohn für Abschüsse), hier umgedreht | Wer eine Einheit verliert, bekommt 10 % ihres Preises zurück | der Zurückgedrängte kommt wieder auf die Beine | längeres Patt |
| **Nachschubwelle** | Eskalation wie bei Warpips und Age of War | ab 8:00 verdienen beide ×1,5; Ansage ab 7:30; Verlängerung ab 12:00 bleibt | größere Armeen, Partie kippt vor dem Zwang | Führender profitiert stärker in Geld |
| **Sammeln** (Befehl) | Warpips „Halten“ und „Stürmen“ | eigene Bodeneinheiten hinter x = 1000 (eigene Sicht) gehen nicht weiter; wer davor steht, läuft weiter; endet nach 20 s oder per zweitem Druck (= Sturm); 45 s Ladezeit ab Beginn | Angriffswelle planen; Sammellinie liegt hinter dem eigenen Brandgraben (1060 bis 1540) | beidseitiges Sammeln = Stillstand (Ladezeit begrenzt das) |
| **Sperrfeuer** (Schlag) | Spezialschlag aus Age of War und Warpips | ab 4:00, alle 90 s; Zielmarke per Klick, für beide 3 s sichtbar; Radius 220, 150 Schaden an gegnerischen Bodeneinheiten; nie Häuser, Luft, Dachwaffen, Pumpwerke | bricht Klumpen, Comeback | alle warten darauf; Schlag entscheidet allein |
| **Pumpwerk** | Warpips Ölförderer (zerstörbar) | 90 $, je Seite eines, bei x = 900, y = 700 (eigene Sicht: zwischen Haus und eigenem Graben, Bahnmitte); +1,5 $/s; 600 Leben; gegnerische Bodenmänner im Umkreis 200 ziehen je 5 pro halbe Sekunde ab, höchstens 8 zählen (mindestens 7,5 s bis zur Zerstörung); Neubau 60 s nach Verlust | Wirtschaft wird Angriffsziel, die Front hat Wert; Amortisation 60 s | fester Startkauf; Schneeball |
| **Stufensprung sichtbar** | Zeitalter aus Age of War | kein neuer Wert: beide sehen „Stufe n“ als Ansage, das Haus wächst sichtbar | Spannungsbogen, Gegner lesbar | nur Aufwand im Bild |

**Bewusst nicht übernommen:**
- Aufstieg über Erfahrung und zweite Währung (Age of War): Stufen bleiben für Geld (`tug-cards.js`), sonst ein zweites Konto zum Lesen.
- Heilung beim Aufstieg: verlängert Patts.
- Bonus für die Kartenmitte (WarSelection, unbelegt): stärkt den Führenden, arbeitet gegen das Aufholgeld.
- Begrenzte Reserve je Typ und Verbrauch oder Boni zwischen Partien (Warpips): Horten, unfair im Duell.
- Neue Turmplätze, Verkaufen von Türmen, eigener Aufwertungsbaum: die drei Dachwaffen, Arbeiter-Level und Stufen decken die Ausbau-Wahl schon ab.
- Zweites Loadout-Angebot oder Sperrphase vor der Partie: die Auswahl der 11 Karten gibt es schon.

**Nichts Bestehendes wird entfernt.** Der Computer-Gegner, der Brandgraben, die Dauerbestellung und das Tutorial bleiben. Die einzige Ersetzung: in Online-Partien gibt es keine Pause.

## 3. PvP-Aufbau

**Gleichlauf.** Wie bei Classic rechnen beide Browser dieselbe Simulation in festen Ticks; der Raum hält Seed, Startzeit und Befehls-Log und stempelt jeden Befehl mit dem Ausführungs-Tick (`src/game-room.ts`, Meldung `action`). Uhr, Zurückspulen und Vorlauf stehen in `public/rt-session.js` (`push`, `rebuild`, `advance`). `rt.js` leitet Befehle und Schritte schon an `tug.js` weiter.

**Gleicher Zustand wie offline.** Für Tauziehen gibt es im Raum keine Fraktionen, keine Taktiken und nicht die Classic-Regeln (`factions [null, null]`, `tactics [null, null]`, `probe false`, `alt false`); sonst wirkten Fraktionsboni über `simUnit` in der Partie (heute zieht `begin` Zufallsfraktionen und setzt `probe`). `opts()` liefert nur `{ tug: { loadouts, v2 } }`, ohne `levels` (Einkommensfaktor 1). `loadouts` und `v2` legt der Raum beim Start fest und schickt sie im `state`; der Browser leitet sie nie aus `cheats` ab.

**Prüfsumme.** Alle 600 Ticks (10 s) ein FNV-1a, gebildet in `rtAdvance` (so auch auf dem Weg ohne Zwischenschritte in `rt-session.js`) und nach einem Neuaufbau überschrieben: Tick, Zufallsstand, Geld, `b.tug`, `b.queue`, `b.nid`, Sieger, je Einheit id, hp, x, y; Zahlen als Float64-Bytes, Schlüssel in fester Reihenfolge. Gesendet 300 Ticks später als `{type:"sum", tick, hash, n, v}`: `n` = Log-Einträge mit Tick kleiner `tick`, `v` = Spielversion aus `/api/me` beim Laden der Seite. Der Raum hält je Sitz die letzten 6 Summen in der Socket-Anlage (kein Speicher-Schreiben) und vergleicht alle Paare mit gleichem `tick` und `n`.

**Abweichung.** Erste Abweichung: der Raum sendet `resync`; beide Browser legen einen neuen Zustand an (ohne IndexedDB), holen ihn über `advance` in Häppchen nach (nie `rebuild(0)` am Stück) und prüfen danach `b.over`; die Ringe im Raum werden geleert. Zweite Abweichung: `g.unrated` mit Grund `diverged`, endgültig bis zur Revanche; beide sehen „nicht gewertet“, der Raum protokolliert Tick und Browserkennung. Verschiedene `v`: sofort nicht gewertet, Hinweis „neu laden“.

**Rechnung zwischen Browser-Engines.** `sim.js` hat eigene `dsin`/`dcos`, nutzt aber an vier Stellen noch `Math.hypot/cos/sin`; diese werden ersetzt. `city.js` und `houses.js` enthalten weitere Aufrufe, werden in Tauziehen aber nicht erreicht (`b.city` ist leer).

**Raum-Ablauf.** Raum-Merkmal `tug` (gesetzt vom ersten `join`, wie `alt`); es überlebt Versions-Reset (`load`) und Revanche. Ein `join` ohne gültige 11 Karten (`loadoutOk`) bekommt in einem Tauziehen-Raum keinen Sitz; `joined` trägt `tug: true`. Die fremde Auswahl wird erst beim Start gesendet. Lobby → beide „Bereit“ → Ladeschirm (Phase `pick` mit `loaded`, wie heute) → direkt `begin`, ohne Fraktionswahl, Taktiken, Draft → 3-s-Countdown → Partie.

**Wertung.** Gewertet wird nur Ranked (wie beim neuen Classic): Link- und Unranked-Partien schreiben weder Statistik noch Punkte, Gastliste, Abbruch-Zeile oder Balance-Satz. Eine Funktion `modeOfRoom(g)` (`tug`/`alt`/`classic`) ersetzt die verstreuten `g.alt ? "alt" : "classic"`; PvP schreibt nichts in `balance_matches` (dort steht `tug` schon für Computerpartien in anderem Format).

**Gegnersuche** (Paket 5). Unranked und Ranked über `Lobby` mit eigener Warteschlange; `tug` kommt in `RANK_MODES` (`src/modes.ts`), sonst fällt `modeOf` auf Endless. Ranked nur mit Discord-Anmeldung. Eigene Rangliste „Tauziehen“, Punkte nach denselben Regeln wie in den anderen Modi.

**Einladungslink** (Paket 3). Adresse `?m=tug#<Raum>`: die Seite öffnet direkt die Tauziehen-Ansicht. Wer ohne `m=tug` in einen Tauziehen-Raum kommt, wird nach `joined` umgeleitet. Immer Unranked. Zuschauer: nicht in dieser Runde.

**Verbindungsabbruch.** Vorhandene Regeln: Wiederkommen per Reload baut den Stand aus dem Log; Ranked: 60 s Frist (`FORFEIT_MS`), dann Niederlage; reißt beides ab, keine Wertung (`dropCheck`). Unranked und Link: der andere wartet und kann selbst aufgeben oder gehen.

**Aufgeben.** Neue Meldung `resign`: der Raum beendet sofort mit Sieger = Gegner und setzt `g.forfeit = true` (sonst wartet `settle` auf eine zweite Meldung).

**Unentschieden.** `tugStep` kennt `winner = null`, `over` nimmt heute nur 0 oder 1. Neu: `{type:"over", draw:true, tick}` als eigener Zweig; in `claims` steht dafür 2 (`null` heißt weiter „noch nicht gemeldet“); Ergebnis `g.draw = true`, `g.winner = null`, keine Serie, `settle` setzt `counted` ohne Statistik. Unranked beendet die erste Meldung; Ranked siehe Paket 5.

**Sicht beider Seiten.** Die Regeln bleiben in Weltkoordinaten (Sitz 0 links). Quer spielt Sitz 1 von rechts nach links, die Kamera bleibt; „Du“, eigene Farbe, Balkenrichtung, Geld, Karten und der Grabenknopf folgen dem Sitz. Hochkant liegt das eigene Haus für beide unten (Kamera um 180° gedreht).

**Sperre.** Bis zur Abnahme durch beide: PvP und jede neue Regel nur, wenn `cheatsOn(env)` (`src/auth.ts`: Testsystem oder lokale Test-Anmeldung). Server: `join` mit `tug` sonst abgelehnt; `/api/match?mode=tug` 404 (mit Sperre offen erst ab Paket 5). Knopf: nur bei `el.dataset.test === '1'`. Die neuen Regeln hängen zusätzlich an `b.tug.v2` (aus `opts.tug.v2`), damit das Tauziehen gegen den Computer bis zur Abnahme unverändert rechnet; ohne Schalter lehnt `tugCheck` die neuen Befehle ab.

**Befehlsmenge.** Im Tauziehen-Raum nimmt der Server nur `queue, worker, workerup, tierup, ignite, fort` an (mit `v2` zusätzlich `hold, strike, rig`), keine `as`-Befehle und weder `pause` noch `speed`. Grenze je Sitz: 3000 Einträge je Partie und 8 je Sekunde (heute teilen sich beide 6000, `MAX_LOG`). Gehaltene Knöpfe feuern alle 150 ms; online werden Wiederholungen je 450 ms zu einem Befehl mit `n` gebündelt.

## 4. Baupakete (in dieser Reihenfolge)

**Stand 30.12.2026:** P1 bis P3 gebaut (Einladungslink, beide Sitze, Prüfsumme). Vollsuite 1652 von 1653 (es fehlt nur die Karte); lokale Partie in zwei Fenstern ohne abweichende Summe. Offen: Testsystem, zwei echte Rechner, andere Browser (P4), Englisch, hochkant liegt das eigene Haus unter der Kartenleiste.

Je Paket: gezielte Tests, danach einmal die Vollsuite (`npx vitest run`), Stand in `docs/features/tauziehen.md` nachziehen. Vor Paket 1 `git fetch` und gegen `origin/staging` prüfen. Für jeden Stand aufs Testsystem gelten die Regeln aus `CLAUDE.md` (`VERSION`, Karte in `changes.json`, Eintrag unter „Neuigkeiten“, Messprotokoll bei geänderter Zählung).

### P1 Gleichlauf-Kern
- **Dateien:** `public/rt.js`, `public/rt-session.js`, `public/tug.js`, `public/tug-match.js`, `public/sim.js`, neu `public/tug-sum.js`, neu `test/tug-sync.test.ts`; `test/rt-session.test.ts`, `test/tug.test.ts`, `test/rt.test.ts`.
- **Verhalten:**
  - `ignite` in `rtValid`/`rtEntry` (heute fehlt es, der Server lehnte es ab); Computer und Mensch zünden über `rtSchedule` statt direkt ins Log.
  - `opts()` für Tauziehen wie in Abschnitt 3; `tugSetup` übernimmt `v2` nach `b.tug.v2`.
  - `tug-sum.js` bildet die Summe; `rtAdvance` legt sie je 600 Ticks in `b.sums` ab.
  - `rt-session.js`: Neuaufbau für Tauziehen in Häppchen über `advance` (`MAX_STEPS`), auch bei zu spät kommenden Befehlen; heute rechnet `rebuild` ohne Grenze (älter als 7200 Ticks: ab Tick 0) und verwirft die Ereignisse. Das Ende wird an `b.over` erkannt, nicht am Ereignis `win`.
  - Die vier Trig-Stellen mit `dsin`/`dcos`/`Math.sqrt`. Das ändert Classic und Endless ohne Schalter; Karte und Neuigkeiten-Eintrag nennen es (über den Deploy laufende Partien können abweichen). Mit grep alle von `stepBattle` erreichten Module auf `Math.hypot/sin/cos/atan2/pow/exp` prüfen.
- **Tests:** zwei `createSession`-Stände mit verschiedener Verzögerung; verspätete Befehle inklusive `ignite`; Zurückspulen; Neuaufbau ab 0 in Häppchen; Wiederherstellen aus Kopie (`copyState`); Befehl älter als 7200 Ticks; verspätetes `ignite` nach Spielende; online gebauter Zustand == offline gebauter (ohne `levels`). Der Test läuft in einer Engine: er prüft Zurückspulen und Neuaufbau, keine Engine-Unterschiede (Paket 4).
- **Abnahme:** 10 simulierte Partien mit je mindestens 20 verspäteten Befehlen: 0 abweichende Summen; ein verfälschter Stand wird erkannt; kein Aufruf rechnet mehr als `MAX_STEPS`.

### P2 Raum und Sperre
- **Dateien:** `src/game-room.ts`, `src/index.ts`, `test/rt-helpers.mjs`, neu `test/rt-tug-room.mjs`, neu `test/tug-room.test.ts`.
- **Verhalten:** Abschnitt 3 (Merkmal, Karten je Sitz im neuen Feld `tugCards`, Ablauf, `sum`/`resync`, `resign`, Unentschieden, Wertung, Sperre, Befehlsmenge). Im Einzelnen:
  - `endLoading` geht bei `tug` direkt nach `begin`; `begin` setzt für `tug` die leeren Fraktionen, Taktiken und `probe false`; `draftIfRanked` überspringt `tug`.
  - `modeOfRoom(g)` an den drei Stellen (`captureBalance`, `settle`, `isRankedRoom`); `isRankedRoom` liefert für `tug` bis Paket 5 `false`; `captureBalance` kehrt bei `tug` sofort zurück; `settle` und `dropCheck` schreiben für nicht-ranked `tug` nichts außer `liveEnd`.
  - `over` mit eigenem Zweig für Unentschieden; `restart` setzt `draw`, `unrated` und Summen zurück; Karten bleiben.
  - Nicht erlaubte Befehlsarten werden abgewiesen, bevor sie ins Log gehen.
- **Tests:** `rt-tug-room.mjs` nach `rt-room.mjs` (zwei Clients: Start ohne Fraktionen, Befehle, gesperrte Befehlsarten, Grenze je Sitz, Unentschieden in beiden Reihenfolgen, Aufgeben, abweichende Summe einmal und zweimal, verschiedene `v`, Wiedereinstieg, Revanche); `tug-room.test.ts` für die Sperre (ohne Schalter Ablehnung und 404).
- **Abnahme:** Raumtest grün; ohne `cheatsOn` ist keine Tauziehen-Partie anzulegen; nach einer Link-Partie steht keine neue Zeile in `matches` oder `balance_matches`.

### P3 Oberfläche für beide Sitze und Einladungslink (erste spielbare Stufe)
- **Dateien:** neu `public/tug-net.js`; `tug-view.js`, `tug-hud.js`, `tug-scene.js`, `tug-look-fx.js`, `tug.css`, `start.js`, `game.js`; `test/tug-ui.mjs`; `public/changes.json`, `public/changelog.json`.
- **Verhalten:**
  - Einstieg: auf dem Testsystem bietet die Tauziehen-Kachel „Einladungslink“; Kartenwahl → `POST /api/games` → Adresse `?m=tug#<Raum>`. `game.js` und `start.js` verbinden bei `m=tug` nicht selbst, sondern öffnen die Tauziehen-Ansicht; der Eingeladene wählt erst seine Karten, dann `join`.
  - `tug-net.js`: eigener Socket, `createSession(now, null)`, Uhr-Abgleich (`clock`), `loaded`/`ready`, dieselbe Schnittstelle wie `newTugMatch` (`f`, `b`, `act`, `leave`, neu `seat`). `act` prüft mit den noch unterwegs befindlichen Befehlen (`rtPreview`). `f.step` holt den Stand auf die Server-Uhr und setzt nach einem Neuaufbau `f.b` und `SHOW.b` neu (`unit-stage.js` hält die Referenz). Summen senden, `resync` ausführen.
  - Verdeckter Tab: eigener Zeitgeber rechnet, meldet und summiert weiter (die Ansicht läuft nur über `requestAnimationFrame`). Verbindung weg: neu verbinden mit wachsender Pause wie `redial` in `game.js`.
  - Kein Bericht an `/api/tug-report` aus Online-Partien (sonst verfälschen sie die Computer-Zahlen).
  - Sitz statt fester 0 in Ansicht und HUD (Geld, Karten, Graben, Balken, Farben, Siegmeldung). Warten mit Link zum Kopieren, Gegnername, Verbindungsanzeige, „nicht gewertet“ mit Grund, Aufgeben (`resign`), Revanche (`restart`), kein Pause-Knopf, keine Taste P.
- **Tests:** `test/tug-ui.mjs` um zwei Browser-Fenster erweitern (Sitz 0 und 1: Befehle, ein Fenster verdeckt, ein Reload, Aufgeben, Revanche); `test/tug-tutorial.test.ts` bleibt grün.
- **Abnahme:** eine ganze Partie per Link in zwei Fenstern, lokal und auf dem Testsystem, ohne abweichende Summe; Bilder beider Sitze bei 1600×900, 1280×720 und hochkant angesehen; Spiel gegen den Computer unverändert.

### P4 Browser-Gleichlauf (Tor vor Ranked und den neuen Ideen)
- **Dateien:** neu `tools/tug-replay.mjs` (Seed, Loadouts und Log einer Partie nachrechnen, alle Summen ausgeben), Export im Testsystem (`tug-net.js`), Protokoll hier.
- **Verhalten:** dieselbe Partie in Node (V8), Firefox und WebKit (über `playwright-core`) nachrechnen und Summen vergleichen; wiederholbar ohne Handarbeit. Die Browser-Pakete sind noch nicht installiert (Download).
- **Protokoll (Node, Stand 30.12.2026):**
  - Speichern, nur Testsystem: in einer Online-Partie `Shift+E` drücken (oder `tugExport()` in der Konsole), auch nach dem Ende, solange die Ansicht offen ist. Die Datei `tug-<Seed>-<Tick>-seat<Sitz>.json` enthält Version, Seed, Karten, `v2`, Befehls-Log, Tick, Sieger, Endsumme und alle Summen, keine Namen. Während ein Neuaufbau läuft, wird nichts gespeichert.
  - Nachrechnen: `node tools/tug-replay.mjs <Datei> [weitere]`. Gibt je Tick die Summe aus und meldet die erste Abweichung; Exit 0 = gleich, 1 = Abweichung, 2 = Datei unbrauchbar. Mit demselben Code-Stand rechnen, mit dem gespielt wurde.
  - Offen: Firefox, WebKit, 10 Partien ab 10 Minuten, echte Partie Chrome gegen Firefox.
- **Abnahme:** 10 aufgezeichnete oder Bot-Partien ab 10 Minuten ohne abweichende Summe in allen drei Engines; dazu eine echte Partie Chrome gegen Firefox. Sonst zuerst die Ursache beheben.

### P5 Gegnersuche und Rangliste
- **Voraussetzung:** P4 bestanden; Messung mit 400 Partien zeigt Sitz 0 bei 45 bis 55 %.
- **Dateien:** `src/modes.ts`, `src/lobby.ts`, `src/index.ts`, `src/game-room.ts`, `src/stats.ts`, `public/leaderboard.js`, `public/stats-view.js`, `public/stats-filter.js`, `public/admin-page.html`, `public/start.js`, `public/game.js` (`matchUrl`), `public/messprotokoll.json`.
- **Verhalten:** „Gegner finden“ mit Ranked und Unranked; eigene Rangliste; Admin-Liste und Spielhistorie zeigen `tug` als eigenen Modus (heute wird alles außer `alt` zu Classic), Fraktions- und Einheitenzahlen bleiben leer.
  - Ranked-`over` schickt die letzte Summe mit; `settle` vergleicht die beiden: passt sie nicht, nicht gewertet. Eine gemeldete eigene Niederlage bleibt gültig, wenn die Summen davor passten und der Sieger nicht rechtzeitig meldet.
  - Ranked-Unentschieden: eine Meldung wartet `REPORT_MS` auf die zweite (`due` und `deadline` kennen die Kennzahl 2); Sieg gegen Unentschieden = nicht gewertet.
  - Abweichungen je Konto zählen und in `/admin` zeigen (ein gefälschtes `sum` annulliert sonst jede verlorene Partie); ab 3 in 24 h kein Ranked.
- **Tests:** `ranked-room.test.ts`, `ranked-stats.test.ts`, `rank.test.ts`, `rt-rank.mjs`, `rt-tug-room.mjs` (Ranked-Unentschieden beide Reihenfolgen, falsche Summe beim Ende) erweitern.
- **Abnahme:** zwei Test-Konten finden sich in beiden Arten; ein Ranked-Sieg ändert nur die Tauziehen-Punkte; Unentschieden und Abweichung ändern nichts.

### P6 Aufholgeld, Nachschubwelle, Stufen-Ansage
- **Dateien:** `tug-cards.js`, `tug.js` (`strike`, Einkommen), `tug-hud.js`, `tug-scene.js`, `tug-match.js` (Schalter), `tools/tug-measure.mjs`.
- **Verhalten:** wie Abschnitt 2, hinter `v2`; Rückgabe einmal je gefallenem Mann, mit dem Preisanteil. Vorher 400 Partien ohne Änderung messen.
- **Tests:** `test/tug.test.ts` (Rückgabe je Paar-Einheit, ab 8:00, ohne Schalter alles wie bisher).
- **Abnahme (Tor):** Median-Dauer und Verlängerungsquote nicht schlechter als vorher, sonst wird das Aufholgeld gestrichen.

### P7 Sammeln
- **Dateien:** `tug.js` (Klemme wie `wall`, vorige Position vor `stepBattle` merken), `tug-cards.js`, `rt.js` (`hold`), `src/game-room.ts` (erlaubte Befehle), `tug-hud.js` (Knopf, Taste H), `tug-view.js`, `tug-bot.js`, `tug-scene.js`.
- **Tests:** Linie gespiegelt, Vorausstehende laufen weiter, Luft unberührt, Ende und Ladezeit, Gleichlauf-Test mit `hold`.
- **Abnahme:** Strategie „immer sammeln“ gewinnt höchstens 55 % gegen den Computer mittel.

### P8 Sperrfeuer
- **Dateien:** `tug.js` (Feldgrenzen in `tugCheck` prüfen: `rt.js` leitet vorher an `tugApply` weiter), `tug-cards.js`, `rt.js` (`strike` gibt es in `rtValid` schon), `src/game-room.ts`, `tug-view.js` (Zielmarke per Klick, Abbruch mit Escape), `tug-hud.js` (Taste F), `tug-bot.js`, `tug-look-fx.js`, `tools/tug-measure.mjs`.
- **Tests:** Vorwarnzeit, Ziele, kein Haus, außerhalb des Felds abgelehnt, Ladezeit, gleichzeitige Schläge, Gleichlauf-Test.
- **Abnahme:** gemeinsamer Messmodus `holdfire` (Sammeln gegen Sperrfeuer, weil der Schlag gesammelte Klumpen trifft und niemand einzeln ausweichen kann): „immer sammeln“ liegt auch mit Sperrfeuer bei 40 bis 60 %; Median ≤ 8 % der verlorenen Einheitenwerte je Seite fallen durch Sperrfeuer.

### P9 Pumpwerk
- **Dateien:** `tug.js` (reiner Zustand `b.tug.rig`, keine neue Einheit, keine Änderung an `sim.js`), `tug-cards.js`, `rt.js` (`rig`), `src/game-room.ts`, `tug-hud.js`, `tug-view.js` (Lebensbalken), `tug-scene.js`, `tug-bot.js`.
- **Tests:** Kauf, Ertrag, Schaden mit Deckel, Zerstörung, Neubau, gespiegelt, Gleichlauf-Test.
- **Abnahme:** Strategie „Pumpwerk zuerst“ gewinnt 40 bis 60 %; Pumpwerk wird in 20 bis 70 % der gebauten Fälle zerstört. Sonst Lage oder Werte ändern.

### P10 Balance-Abschluss
- **Dateien:** `tug-cards.js`, `tug-stats.js`, `tug-bot.js`, `tools/tug-measure.mjs`, `test/tug-bot.test.ts`, dieses Paket.
- **Verhalten:** höchstens 3 Runden Werte-Änderung; je Runde Messung in Päckchen.
- **Abnahme:** alle Grenzen aus Abschnitt 5, sonst offene Lücke mit Zahl hier festhalten.

### P11 Tutorial und Texte (gebündelt, zuletzt)
- **Dateien:** `tug-tutorial.js`, `test/tug-tutorial.test.ts`, `tug-hud.js` (Regeltext, de/en), `docs/features/tauziehen.md`, `docs/packages/tutorial-tauziehen.md`.
- **Verhalten:** Brandgraben, Tauzieh-Balken, „?“, Computerstärke (fehlen schon heute) plus Sammeln, Sperrfeuer, Pumpwerk, Nachschubwelle.
- **Abnahme:** alle Schritte im Browser bei 1280×720 durchgeklickt, Kasten verdeckt „Du“ nicht.

## Große Schlachten (31.12.2026, nur hinter `tug.v2`, für beide Arten)

Auftrag: mehrere Wellen zugleich auf dem Feld, große Schlachten; Partiedauer ist kein Ziel. Alle Werte nach Rechnung und Urteil gesetzt (`TUG.v2` in `tug-cards.js`), **nicht mit Bot-Partien nachgemessen**.

| Größe | alt (live) | neu |
|---|---|---|
| Länge der Bahn | 4000 | 8000 (Brandgräben bei 2600 / 5400) |
| Lieferung | alle 20 s | alle 15 s, die erste bei 0:15 |
| Geld je Sekunde | 2 + Arbeiter | × 4/3 (Grundeinkommen und Arbeiter) |
| Haus-Leben, Verlängerung ab 12:00, Preise | unverändert | unverändert |

Rechnung: Ein Mann braucht für die Bahn bei etwa 180 je Sekunde rund 43 s (vorher 21 s), bei 15 s Takt sind das 2 bis 3 Wellen je Seite allein auf dem Marsch, dazu die im Kampf. Offen: ob wirklich mindestens 5 Wellen zugleich stehen, wie lange Partien jetzt dauern und wer bei 4:00 Führender gewinnt. `tools/tug-measure.mjs` zählt das (`V2='{}'`, Wellen und Einheiten ab 3:00); der Lauf wurde nicht zu Ende geführt. Das Geld wird mit den neuen Regeln in Tausendsteln gebucht, sonst gingen durch die Rundung 6 % verloren.

Gemessen vorher (`node tools/tug-measure.mjs 40 1`, alte Regeln): Median 12:38, Verlängerung 88 %, erster Treffer 28,3 s, wer bei 4:00 führt, gewinnt 48 %, Sitz 1 / 2 = 18 / 22.

Kamera (`tug-view.js`, `tug-map.js`): folgt der Front, Einheiten so groß wie bisher; Ziehen, A/D, Pfeile; Mausrad oder zwei Finger zoomen; F = wieder folgen, V = ganze Bahn; Übersichtsleiste oben ersetzt den Balken. Angesehen nur bei 1600 × 900; 1280 × 720 und hochkant offen.

Die Grenze „Dauer 9 bis 12 Minuten“ aus Abschnitt 5 ist damit hinfällig.

## 5. Messbare Abnahme

Gemessen mit `node tools/tug-measure.mjs <Spiele> <erster Seed>` (Computer gegen Computer) und den Modi `rush` und `one`; neue Modi `hold`, `holdfire` und `rig` kommen in P7 bis P9. Der Computer nutzt alle neuen Befehle, sonst misst man sie nicht. Lange Läufe in Päckchen zu 50 Spielen, Ergebnis je Päckchen eintragen.

| Größe | Grenze | Heute gemessen | Stichprobe |
|---|---|---|---|
| Dauer, Median | 9:00 bis 12:00 | 12:39 | 400 |
| Partien mit Verlängerung | ≤ 50 % | 94 % (18 Spiele) | 400 |
| Sitz 0 an entschiedenen Spielen, gleiche Karten | 45 bis 55 % | 8:10 (zu klein) | 400 |
| Wer zuerst führt, gewinnt | 45 bis 62 % | 50 % | 400 |
| Führungswechsel im Mittel / ohne Wechsel | ≥ 4 / ≤ 10 % | 6,1 / – | 400 |
| Unentschieden | ≤ 2 % | nicht gemessen | 400 |
| „6 Arbeiter, Masse Stufe 1/2“ (`rush`) | ≤ 60 % | 65 % (vor späterer Nachrunde) | 100 |
| Eine einzige Karte gegen „schwer“ (`one`) | keine über 50 % | RPG an der Grenze | je 8 |

Die Werte „Heute“ stammen aus früheren Messläufen mit kleiner Stichprobe. Menschen-Partien werden nicht per Bot belegt: vor dem Live-Gang auf dem Testsystem mindestens 6 Partien gegeneinander und das Ja von beiden; Dauer und Auffälligkeiten hier notieren.
**Gleichlauf:** P1-Test grün, P4 mit 0 Abweichungen; danach 0 Abweichungen in allen Testpartien. Es wird nicht gemessen, wie viele Einheiten flüssig laufen.

## 6. Grafik und Oberfläche

| Bedarf | Dateien | Paket |
|---|---|---|
| Sitz 1: eigene/fremde Farbe an Dach, Flagge, Graben, Balken, Lebensanzeigen; hochkant gedrehte Kamera | `tug-scene.js`, `tug-look-fx.js`, `tug-view.js`, `tug.css` | P3 |
| Online-Fenster: Warten mit Link, Gegner gefunden mit Namen, Verbindung weg mit Restzeit, „nicht gewertet“, Aufgeben, Revanche | `tug-hud.js`, `tug-view.js`, `tug.css` | P3 |
| Menü: Einladungslink (P3); „Gegner finden“ und Ranglisten-Reiter (P5) | `start.js`, `leaderboard.js` | P3, P5 |
| Ansage „Nachschubwelle“ und „Gegner: Stufe n“; Anbau am Haus je Stufe (eigenes Modell) | `tug-hud.js`, `tug-scene.js`, `tug-look.js` | P6 |
| Sammeln: Linie auf dem Boden, Fahne, Knopf mit Ladezeit | `tug-scene.js`, `tug-hud.js`, `tug.css` | P7 |
| Sperrfeuer: Zielmarke, Vorwarnring (für beide), Einschläge, Ton, Knopf | `tug-look-fx.js`, `tug-view.js`, `tug-hud.js` | P8 |
| Pumpwerk: Modell, Lebensbalken, Trümmer, Bau-Knopf | `tug-scene.js`, `tug-look.js`, `tug-view.js`, `tug-hud.js` | P9 |

Die Knopfleiste wird voller: bei 1280×720 und hochkant je Paket ansehen.

## 7. Annahmen (gelten bis Widerspruch)
- 1 gegen 1; kein 2 gegen 2, keine Zuschauer, keine eigenen Karten (Maps).
- Jede Seite wählt ihre 11 Karten selbst und verdeckt; kein Fraktionsbonus.
- Online keine Pause und kein Tempo-Knopf.
- Aufklärung: kein Nebel. Das Geld des Gegners wird nicht angezeigt, ist aber nicht geheim: beide Browser haben den ganzen Zustand.
- Unentschieden bringt keine Punkte.
- Die neuen Regeln gelten nach der Abnahme auch gegen den Computer.
- Ein neuer Modus braucht nach `CLAUDE.md` das Ja beider und läuft bis dahin hinter dem Schalter.

## Offene Risiken
1. **Stilles Auseinanderlaufen** zwischen Browser-Engines: nicht gemessen; Prüfsumme ab P1, Tor in P4.
2. **Nachholen großer Armeen** nach einem Neuaufbau: läuft in Häppchen, kann aber ruckeln und hinter der Server-Uhr bleiben; nicht gemessen.
3. **Alter Code im offenen Tab** nach einem Deploy: Versionsvergleich in der Summe bricht die Wertung ab.
4. **Sperrfeuer und Pumpwerk** können die Balance kippen; einzeln abschaltbar lassen.
5. **Computer als Messgerät:** er spielt nicht wie ein Mensch; die Grenzen belegen keinen Spielspaß.
6. **Eintönige Eröffnung:** verdeckte Auswahl bis zur ersten Lieferung (20 s) und 45 s Sammel-Ladezeit; gleiche Ladezeiten takten beide Seiten gleich. In den Testpartien beobachten.
7. **Cloudflare Free:** jeder Befehl schreibt eine Zeile; die Summen erhöhen die Zahl der Nachrichten.

## Stand 31.12.2026: Kartenwahl

- Kartenwahl vor jeder Partie (6/4/4/2 Einheiten und 2 Taktikschläge je Spieler), Level für Einheiten, drei neue Einheiten.
- Vom Inhaber gestrichen: Zielwahl für die Armee, Pumpwerk (P9), Sammeln (P7). Sperrfeuer (P8) ist als Taktikschlag in der Kartenwahl aufgegangen.
- Maßstab für alles Weitere: ultra simpel.
- Offen: Balance ungemessen, die drei neuen Figuren sind Platzhalter, der Allein-Teil von `test/tug-ui.mjs` klickt noch die alte Auswahl.
- Minenfeld (löst von selbst aus, lädt nach 40 s) und Dammbruch (Taste H, einmal je Partie) sind als Regeln drin; Werte ungemessen.

## Runde 2 (31.12.2026): Anfang, Ende, Spielstand
- **Früher Schlacht:** erste Lieferung nach 5 s (danach alle 15 s), Start 240 $, Einkommen das 2,5-Fache.
- **Ende auf dem Feld:** ab 12:00 sind Minen, Brandgraben und Damm für beide aus.
- **Wer vorne liegt:** der Frontbalken steht auch auf der langen Bahn, unter der Übersicht.
- Offen: Bildrate mit den größeren Wellen, Balance.

## Runde 3 (31.12.2026): Ruckeln, Werte, Preise
- **Ruckeln:** Rechenzeit je Schritt in Node gemessen (zwei Bots, ohne Grafik). Vorher 24 ms bei 1.760 und 54 ms bei 2.750
  Einheiten (erlaubt sind 16,7 ms), nachher 10 ms bei 1.600 und 18 ms bei 2.340. Über etwa 2.300 Einheiten reicht es noch nicht.
- **Werte:** jede Karte hat eigene Reichweite (330 bis 1.900), eigenes Tempo und einen eigenen Preis (`TUG.v2.cardPrice`,
  `tugCardPrice`).
- Offen: Bildrate im Browser (Darstellung), Balance.

## Runde 4 (31.12.2026): Zufall und Combos
- **Ausrüstung:** jede Karte zieht je Partie ein Teil aus der Werkstatt (`tug-gear.js`), Wirkung höchstens 15 %, Preis höchstens 10 %.
- **Combo:** Abschüsse innerhalb von 3 s zählen hoch; bei 5 / 10 / 20 sind die Einheiten 5 s lang 5 / 10 / 15 % schneller.
- **Bonus:** alle 5 Minuten zieht jede Seite Geld (200 $), doppelte Lieferung, einen Gratis-Schlag oder 30 s +20 % Schaden. Offen: Balance.
- Runde 6: eigener Stacheldraht schaltbar (30 s Sperre); aufgezogen bremst er eigene und gegnerische Bodeneinheiten, sonst niemanden (test/tug-fence.test.ts).
- Runde 6: Feld in den neuen Regeln 2280 statt 1820 breit (+25 %); alles übrige leitet sich daraus ab.
- Runde 6: ein fahrendes eigenes Fahrzeug wird an einem stehenden seitlich statt zurück gedrückt (sim.js, nur neue Regeln); Anteil kaum fahrender Fahrzeuge ohne Ziel 4,0 auf 1,9 % (Zwei-Bot-Lauf, 3 Partien).
- **Anzeige:** Kartenwahl als Automat, Plus/Minus je Karte, Serien-Zähler, Bonusziehung; in einer Partie gegen den Computer angespielt. Nicht geprüft: zu zweit online, Ton, reduzierte Bewegung, Bildrate.
- **Kosten der Anzeige:** Bau 278k Token in 19 min, Prüfung 167k Token in 3 min.
- **Kosten Runde 5/6 Oberfläche:** Kartenwahl 242k Token in 15 min, Draht-Knopf 284k in 13 min, Leiste/Infofenster/Einstellungen 245k in 22 min, Prüfung mit Nachbesserung 199k in 16 min. Nicht geprüft: Handy (pausiert), Ton, Kombo-Zähler, zu zweit online.
- Runde 9: nur neue Regeln teurer: Arbeiter 54 $ (vorher 36), Stufe 2/3/4 280/380/1200 $ (120/350/900), Aufstufen 105/270/630 $ (70/180/420); Leiste zeigt bis zur Umstellung noch die alten Preise (test/tug-prices.test.ts).
- Einheiten laufen ein Drittel früher ab: Lebensdauer 1,8-fach auf 1,2-fach des Wegs über die Bahn, Minimum 60 s auf 40 s (`public/tug-cards.js` `life`; Text in `docs/features/tauziehen-bahn.md` angepasst; Tests tug/preload/rt-session/grid/mirror grün, 192 Tests).
- Ruhiger Anfang (nur neue Regeln): Startgeld 120, alle Einnahmen laufen von 45 % (0:00) auf 100 % (4:00); Arbeiter 120, Stufen 220 / 550 / 1200.
- Gemessen: nur Wirtschaft gekauft ist alles voll nach 9:45 (vorher 4:30); Karten zu 24 $ bis 1:00 bezahlbar: 11 (vorher 22). Offen: der Arbeiter-Hinweis der Leiste nennt den vollen Ertrag, auch am Anfang.
Punktezählung (nur neue Regeln, nur Anzeige): je Abschuss Preis je Einheit × 4, mal Ortsfaktor ×1 in der eigenen Hälfte bis ×3 kurz vor dem gegnerischen Haus, auf 10 gerundet; die Serie vervielfacht wieder wie vorher (1 + Kombostufe, Feld `kill.series`; test/tug-score.test.ts).
