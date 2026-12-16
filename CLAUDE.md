# CLAUDE.md — Hexfront

Zwei Leute entwickeln hier gemeinsam: Bene (Repo-Besitzer) und Ben (Mitarbeiter). Jeder arbeitet mit eigenem Claude. Diese Datei sorgt dafür, dass sich niemand gegenseitig überschreibt, ohne dass jemand etwas Besonderes tun muss.

## Vor jeder Arbeit und vor jedem Push (verbindlich)

1. `git fetch origin` und `git log --oneline HEAD..origin/main`. Steht dort etwas, erst `git merge origin/main` (oder `git pull`), Konflikte lösen, Tests laufen lassen, dann weiterarbeiten.
2. **Nie `git push --force` oder `--force-with-lease` auf `main`.** Ist ein Push abgelehnt, heißt das: erst mergen, nicht erzwingen.
3. **Konflikte nie pauschal für die eigene Seite lösen** (kein `-X ours`/`theirs`, kein „meine Version übernehmen"). Beide Änderungen lesen und beide behalten. Beispiel: ändert die eine Seite Preise oder Regeln in `src/game/rules.ts` und die andere die Anzeige in `public/`, müssen beide Teile am Ende zusammenpassen.
4. Jeder Push auf `main` baut die Live-Seite (`hexfront.benedict-moebius.workers.dev`, Cloudflare Workers Builds). Pushe nur, wenn `npx vitest run` grün ist.
5. Löschst oder ersetzt du eine Funktion, die der andere gebaut hat, frage vorher den Menschen, mit dem du arbeitest.

## Echtzeit-Spiel (seit 13.12.2026, Plan: `docs/packages/echtzeit-umbau-plan.md`)

Hexfront ist kein Rundenspiel mehr. Keine Runden, keine Aufstellungs- und Kampfphase; das Spiel läuft für beide Spieler in Echtzeit.

- **Ticker:** alle 20 s ein Tick. Die Karten der unteren Leiste (`hotbar.js`: von links nach rechts nach Preis: Hoodlum 30k, Sturmsoldat 50k, Stinger 60k, Scorcher 60k, Grenadier 100k, Scharfschütze 100k, Javelin 250k, Mosquito, Kampfpanzer, Cobra) bestellt man per Klick als **Dauerbestellung** (+1, Preis einmal sofort abgebucht, Rechtsklick −1 mit Rückerstattung). Bei jedem Tick erscheinen die bestellten Einheiten erneut an der Kaserne (am eigenen Ende, an der Stelle des Spawn-Pfeils), der Zähler bleibt stehen, das Spawnen kostet nichts. Der Tick steht als stufenlos durchlaufende Leiste mit Sekunden unter der Punkteanzeige (`#scTick`, `console.js`), nicht in der Kartenleiste (die darf sich nicht sekündlich neu zeichnen, sonst gehen Klicks verloren). Preis einer Karte = Einheit (+ Besatzung zu je 10.000), siehe `rt-cards.js`.
- **Befestigungen** (Artillerie, MG-Nest, PaK) stehen **auf dem Schlachtfeld**: zweites Menü rechts (`fortbar.js`), Karte anklicken, dann auf die eigene Hälfte klicken; höchstens 5, sofort gesetzt. **Gebäude** sind etwas anderes (stehen in den Hinterhöfen der Basis, Menü „Gebäude“) und werden nie in diesem Menü stehen.
- **Feld:** 11400 × 5064 (`RT.w` × `RT.h`; seit 15.12.2026 50 % breiter und 10 % länger, `docs/packages/feld-breiter.md`). Einheiten laufen von selbst zum Gegner und kämpfen unterwegs.
- **Start:** jede Seite hat **zwei befestigte MG-Nester** (`mgx`) bei `RT.nestX` (2880 vom eigenen Ende) auf 25 % und 75 % der Breite (`RT.nestRows`), sie zählen nicht zum Limit von 5 Befestigungen: 50 % mehr HP als ein MG-Nest und Reichweite 1350 (MG-Nest 900). Dreht sich nicht und hat keine Sichtweite (`fixed` in `UNITS.mgx`): greift nur an, was in Reichweite ist, Klickbereich größer. Modell (model-mgx.js, Texturen dort gemalt): Sandsackmauern mit Lücken, rissiger Boden, Holzkisten, drei Soldaten, Tarnnetz auf vier Stangen mit Rand in Teamfarbe. Nicht kaufbar, nicht platzierbar.
- **Abbestellen** gibt 90 % des Preises zurück (`refund` in `rt.js`; bis 15.12.2026 die Hälfte).
- Artillerie hat eine Mindestreichweite von 750 (`min` in `sim.js`). Beim Anklicken einer Einheit mit Mindestreichweite schimmert der Bereich darin rot (`minGlow` in `render3d.js`). Sturmsoldat: Reichweite 700, ein Schuss alle 0,5 s. Hoodlum Reichweite 500, Scorcher Reichweite 600 und 180 HP, MG-Nest 600 HP und Reichweite 900, Panzerabwehr Reichweite 900 (befestigtes MG-Nest 900 HP, 1350).
- Javelin: Reichweite 1000, Sturzflug mit `JAV.speed` 1200, beim Einschlag Druckwelle und stärkeres Wackeln als bei allen anderen Waffen (`JSHK` in `game.js`).
- **Geld:** Start 250.000, danach 1.500/s, gebucht in Schritten von 0,1 s (`RT.payTicks`), +10 % für den, der die Stadt hält (seit 17.12.2026: größerer Tier-Wert aller beweglichen Einheiten, Luft eingeschlossen, im Stadtband `townValue`/`townHolder` in `rt.js`; Gleichstand: niemand). Der Halter sammelt dazu 1 Punkt/s (`RT.townRate`, `b.town`), die am Ende zur Kampfkraft addiert werden und auch ohne eigene Einheiten bleiben (Paket `docs/packages/stadt-wertung.md`).
- **Sieg:** die erste **Bodeneinheit** im Zielstreifen des Gegners (`RT.zone`) gewinnt sofort. Lufteinheiten dürfen nicht hinein: sie patrouillieren davor, bis ein Gegner in Reichweite ist. Nach 20 Minuten (`RT.timeLimit`) gewinnt, wer mehr Stadt-Punkte hat (`b.town`); bei Gleichstand wessen vorderste Bodeneinheit weiter vorn steht (`front()`), dann die höhere Kampfkraft. **Kampfkraft** (`strength()` in rt.js, enthält seit 17.12.2026 die Stadt-Punkte, `town`; die Auswertung zeigt sie als Zeile „Stadt“): Tier-Punkte (`TIER` in rt-cards.js: Soldaten und Technical 1, Minigun-, Kampfpanzer und Cobra 2, Mastodon 3) mal Gebiet, für beide Seiten gleich vom eigenen Ende aus (Drittel ×1 / ×1,5 / ×2, die Einheit im Zielstreifen ×10, dazu einmal +10 Siegbonus für den Sieger durch Durchbruch); Stellungen zählen nicht. Die Leiste oben zeigt nur die Tier-Punkte. Abrechnung am Matchende als Lagebriefing wie bei einem Analysedienst: tally.js (erst Sieger, dann Verlierer; Kamera fährt mit der Erfassung mit, Esc überspringt), dabei wird die Simulation „aufgedeckt“: sim-view.js zeichnet die Szene als untexturierte Modelle mit Kanten (nur Materialtausch für diesen Zeichengang, `R.sim` in render3d.js). Nüchtern halten, kein Mobile-Game-Look. Grund: Mit Dauerbestellung (einmal bezahlt) stehen sich gleich starke Seiten sonst endlos gegenüber (gemessen: 12 von 12 Bot-Spielen ohne Sieger nach 15 Minuten).
- Alle Zahlen stehen in `public/rt.js` (`RT`), die Annahmen A8/A9 im Plan sind noch nicht ausbalanciert.

## Scorcher (seit 13.12.2026, `WEAPONS.flame`)

- Karte 50.000, 180 HP, Reichweite 600. Alle 0,1 s 6 Schaden aufs Ziel und 50 % davon auf gegnerische Bodeneinheiten im Umkreis 60. Trifft keine Lufteinheiten.

## Scharfschütze (seit 13.12.2026, `WEAPONS.snp`)

- Karte 120.000, 80 HP, Tempo 50, Reichweite 480, ein Schuss (150 Schaden) alle 5,5 s. Trifft keine Lufteinheiten. Tarnkappe und langes Gewehr mit Zielfernrohr.

## Infanterie-Spezialwaffen (seit 13.12.2026, `WEAPONS`)

- Sturmsoldat: 50.000, Reichweite 700, Tempo 65. Stinger (`pzf`): nur Luftziele, Reichweite 800, 200 Schaden, alle 5 s, als Lock-on-Rakete mit sichtbarem Anflug (`STINGER` in `sim.js`). Grenadier (`gl`): nur Boden, Reichweite 800, alle 3 s, Flächenschaden-Radius 150 (voll bis 60) mit Druckwelle, 130.000. Javelin (`jav`): nur Fahrzeuge und Stellungen, Reichweite 1000, alle 10 s eine Rakete, 1250 Schaden, 300.000.
- Hubschrauber: Dreier-Salve, drei Schüsse zu je 20 im Abstand von 0,1 s (60 je Salve), danach 0,5 s Pause (`salvo`, `gap` in `UNITS.dro`).
- Reichweiten: Artillerie 1750 (alle 5,33 s, Geschosse 475 px/s, Flächenschaden-Radius 250 mit sichtbarer Druckwelle), Cobra 650, Mosquito 800 (Minigun, Boden und Luft, 15 Schaden alle 0,2 s, Kugeln 3164 px/s; der Lauf hebt sich bei Luftzielen). Eine eigene Flugabwehr-Einheit gibt es seit 14.12.2026 nicht mehr.

- Gangster (`uzi`): 30.000, 60 HP, 4 Schaden alle 0,2 s, Reichweite 300, Tempo 90, nur Boden.

## Ablaufdatum (seit 14.12.2026)

- Jede an der Kaserne erschienene Einheit verschwindet nach 8 Ticks = 160 s (seit 15.12.2026, vorher 6 Ticks = 120 s; `RT.lifeCycles`), als Hologramm in den Himmel. Befestigungen bleiben. Damit leben höchstens 6 Wellen je Dauerbestellung.
- **Fahrzeuge werden umlaufen, nicht geschoben** (`steer` und `spread` in sim.js): stehende, entgegenkommende oder viel langsamere Fahrzeuge sind Hindernisse, eine Reihe nebeneinander wird als Ganzes am näheren Ende umgangen. Ein Soldat verschiebt kein Fahrzeug; von zwei Fahrzeugen weicht das fahrende dem stehenden. Fahrzeuge halten untereinander den Platz ihres Rumpfes (`BODY`, `BODY_GAP`, `hullRoom` in sim.js: abgerundete Balken in Blickrichtung), also eng nebeneinander und weiter hintereinander; die runde Trefferfläche `HB` bleibt für Geschosse.
- Ohne Gegner in der Nähe laufen Einheiten mit Grundtempo + 115 (`MARCH_ADD`; in der Stadt ohne Bonus; bei Zielwechsel drehen sie in einem Bogen ein statt abzuknicken, `turn` in `sim.js`; die Beine laufen dabei nur 20 % schneller als im Normaltempo, `gait` in `render3d.js`), bis ein Gegner näher als eigene Reichweite + 300 (`MARCH_GAP`) ist.
- Klick auf eine Einheit zeigt Reichweite, Schaden, Abschüsse (`b.stat`) und die Restlebenszeit (`unit-stats.js`).

## Raster (seit 14.12.2026)

- Zielsuche, Abstand und Geschosstreffer schauen nur in Nachbarzellen (`GRID` in `sim.js`). Das ist reine Beschleunigung: `test/grid.test.ts` verlangt exakt dieselbe Partie wie ohne Raster. Wer die Zielwahl ändert, ändert sie in `target` für beide Wege.

## Ein Schadenssystem (seit 13.12.2026)

- Jede Einheit hat **einen** Schadenswert und **eine** HP-Zahl (`sim.js`). Keine Faktoren gegen gepanzerte, ungepanzerte oder befestigte Ziele, kein Sofort-Kill. Nicht wieder einführen. Was bleibt: wen eine Waffe anvisieren kann (nur Luft / nur Boden / nur Fahrzeuge) und Flächenschaden, der mit dem Abstand sinkt. Fahrzeuge fallen bei wenig HP nicht aus: unter 40 % rauchen sie, unter 20 % brennen sie (`damaged` in `game.js`, nur Optik).

## Bauzone, Luftschlag, kein Limit (seit 13.12.2026)

- Befestigungen: vom eigenen Ende bis zur vordersten eigenen Bodeneinheit (`fortZone`); ohne Einheit kein Bau. Höchstens 5, davon 2 je Art.
- Luftschlag: Karte im Taktik-Menü (zählt nicht zu den 5 Befestigungen), 250.000, Zielkreis mit Radius 230, Ziel frei wählbar, 40 Geschosse (Beim Befehl ertönt die Zielerfassung (beim Gegner ein höherer, schnellerer Alarm, und das Zielgebiet schimmert für ihn rot bis zum letzten Einschlag; beim Schützen blinkt es weiß), der Jet fliegt ab 2,2 s an, Abwurf 3,5 s nach dem Befehl, Einschläge 3,7 bis 4,5 s; er fliegt in gleichbleibendem Tempo vom Kartenrand durch und schießt im Anflug schräg in den Boden, mit kleinen Kratern und Staub), trifft nur Gegner (`STRIKE` in `sim.js`).
- Kein Einheitenlimit mehr. Schrot ist aus der Leiste entfernt (die Waffe bleibt in `sim.js` für alte Tests).
- Tote Einheiten, Wracks und deren Feuer werden 30 s nach dem Tod entfernt (`RT.corpseTicks`).
- Scharfschütze Reichweite 1250, Geschoss 3164 px/s; Hoodlum, Sturmsoldat und beide MG-Nester 2109 px/s, Mosquito 3164 px/s (`bs`, sonst 1406); MG-Nest und Mosquito ein Schuss alle 0,2 s.

## Abstand (seit 13.12.2026)

- Im Echtzeit-Spiel halten alle Einheiten zusätzlich zu ihrer Größe `SPACING` (22) Abstand (`separate` in `sim.js`), Lufteinheiten untereinander ebenso.

## Öl, Hof und Spawn-Pfeil (seit 13.12.2026, Zahlen in `public/rt.js`)

- **Ressourcen:** Geld, Öl (Start 200), Mikrochips (seit 16.12.2026 mit Funktion, siehe unten). Kampfpanzer 1, Cobra 1,5, Mosquito 0,6 Öl/s (`fuel` in `sim.js`), ab dem Erscheinen bis zur Zerstörung.
- **Ohne Öl** (weniger als 1 Öl im Lager, egal wie viel gefördert wird) stehen Fahrzeuge, kämpfen aber weiter. Hubschrauber stürzen ab, wenn das Lager leer ist und der Verbrauch über der Förderung liegt.
- **Hof** hinter der Kaserne, feste Bauplätze: Ölbohrturm 120.000 (4 Öl/s), Ausbauten 80.000 / 120.000 / 160.000 (7 / 11 / 16 Öl/s), Chipfabrik 150.000. Öl verkaufen: 40 je Einheit. Bedienung in `yard.js`.
- **Spawn-Pfeil:** am eigenen Ende ziehen; Aktion `spawn {y}`, die Kaserne ist so breit wie das Feld.

## Patch 14.12.2026

- **Umlaufen:** Bodeneinheiten biegen vor Befestigungen, Gebäuden und leeren Fahrzeugen seitlich ab (`steer` in `sim.js`), am Feldrand immer zur Mitte hin. `test/rt.test.ts` „patch 14.12.“ prüft das.
- Einheitenmodelle größer (`USC` 2,88 in `render3d.js`). Jeder Schuss setzt `u.rc` (Rückstoß, nur gezeichnet): Soldaten lehnen sich kurz zurück, Fahrzeuge und Stellungen rucken (`poseUnit`, `KICK` in `model-soldier.js`).
- **Startcountdown** 3-2-1 mit Ton (`#countdown`, `game.js`).
- **Tempo-Taste** (`#spd` oben rechts, wieder da seit 14.12.): 1×, 2×, 3×. Gegen den Bot sofort, im Mehrspieler erst, wenn beide dasselbe gewählt haben. Server und Browser zählen Ticks mit `clockTick` (`rt.js`) ab dem letzten Wechsel (`speedAt`, `speedTick`).
- **Test-Cheat** `#cheat` oben rechts: +1.000.000 $ für die eigene Seite (Aktion `give`, steht im Log, der Gegner sieht es). Nur zum Testen, vor einer Veröffentlichung entfernen.
- **Pause mit P:** gegen den Bot unbegrenzt, im Mehrspieler höchstens 30 s am Stück (`PAUSE_MS` in `game-room.ts`, danach geht es von selbst weiter). Die Pause verschiebt `startAt`; Befehle sind in der Pause gesperrt.
- **Spawn per Klick:** ein Klick in den eigenen Zielstreifen setzt den Spawn-Pfeil dorthin.
- **Reichweitenschimmer:** Bei einer ausgewählten Einheit leuchtet die Fläche ihrer Kampfreichweite warm orange, wie von unten durch den Tisch projiziert, und pulsiert alle 0,75 s (`rangeGlow` in `render3d.js`).
- Nach Spielende lassen sich Einheiten und Gebäude weiter anklicken (`looking` in `game.js`).
- Die Kaserne ist wieder das ursprüngliche Modell (die Prora-Version ist zurückgenommen).
- Geldanzeige ohne LED-Ziffern, schlichter Glas-Rahmen mit Eckwinkeln (`cleanFace` in `console.js`, Ende von `console.css`). Schlank: Summe rechtsbündig mit kleinem $, darunter klein „+ 1.500 $/s“ (`#cInc`); darüber das Öl als eigenes kleines Modul (`#oilbox` in `#console`). Die Spielernamen stehen oben in der Punkteanzeige auf der Seite des jeweiligen Spielers (`#scNmMe`/`#scNmFoe`), nicht mehr in der Konsole.
- **Name:** Das Spiel heißt jetzt **No Man's Table** (Titel, Startmenü). Startmenü in der ruhigen Tischfarbe (Eisweiß auf dunklem Schiefer) statt Neon-Türkis (Ende von `start.css`).
- **Gefallene Soldaten** sacken zusammen, fallen als ganzer Körper (gleiche Größe und Waffe wie lebend) und bleiben 30 s liegen (`syncCorpses` in `render3d.js`).
- Anzeigenamen (Schlüssel im Code unverändert): `flame` = **Scorcher**, `ak` = **Sturmsoldat** (en Assault trooper), `gl` = **Grenadier**, `mini` = **Mosquito** (früher MiG-Panzer), `dro` = **Cobra** (früher Hubschrauber).
- **Taktik-Menü** (`tacbar` in `fortbar.js`, `#tacbar`): der Luftschlag steht nicht mehr bei den Befestigungen. Öl verkaufen: 2.500 je 100 (`RT.oilPrice` 25, seit 15.12.2026; vorher 100).
- **Gangster:** kein Helm, Tuch vor Mund und Nase, Sonnenbrille, Jacke; lässiger, breitbeiniger Gang; feuert die Uzi einhändig mit ausgestrecktem Arm aus der Hüfte, die Waffe gekippt. Sturmsoldat, Scharfschütze, Grenadier tragen die Waffe gesenkt und legen erst an, wenn sie ein Ziel haben (`u.tg`, `poseSoldier` in `model-soldier.js`).

- **Kriegsnebel (seit 14.12.2026):** Die gegnerische Hälfte (samt Hof) liegt unter einem weiß-hellgelb pulsierenden „KLASSIFIZIERT“-Schleier mit schwebenden Nebelschichten (`fogMesh` in `render3d.js`, `fogUpdate` in `game.js`). Gegner, ihre Toten, Wracks und Gebäude darin sind unsichtbar und nicht anklickbar; eigene Einheiten lösen ihn weich auf: 4,8-fache Reichweite (1200 bis 4800; das befestigte MG-Nest vom Start deckt nichts auf), zum Rand hin weich auslaufend, mit einer hellen Naht am Rand des Aufgedeckten. Gegner blenden mit demselben Feld weich ein (`fogAt`/`unitAlpha` in `game.js`, `unitFade` in `render3d.js`) und sind erst im freien Bereich ganz da. Verschwindet eine Einheit, schließt sich ihre Lichtung weich in 1,6 s (`FOG_CLOSE`). Nur Darstellung: Die Simulation und der Bot sehen alles. Nach Spielende kein Nebel.
- **GNSS-Lizenz:** in der Satellitenstation, 5.000 $/s (`RT.gnssCost`, Aktion `gnss {on}`, `b.gnss`). Hebt den Nebel auf (Radar-Sweep und Radar-Ton); endet sie oder wird gekündigt, fährt der Satellit hörbar herunter (`radarOff`). Reicht das Geld nicht, endet sie (`gnssOff`, Meldung). Die Einnahmenanzeige zeigt dann den Saldo, rot bei Minus.
- **Hoodlum** heißt der frühere Gangster (`uzi`) und steht ganz links in der Leiste; er schwingt beim Laufen die Arme und feuert die Uzi mit gestrecktem Arm auf Schulterhöhe. Jede Karte hat im Hover-Fenster eine Kurzbeschreibung (`DESC` in `card-tip.js`).
- Öl-Modul über der Geldanzeige; die Geldanzeige bildet den Abschluss nach unten.
- Die Leisten unten (Einheiten, Befestigungen, Taktik, Gebäude) sind 20 % größer (`zoom:1.2` auf `#bars` in `hotbar.css`); bei schmalen Fenstern (etwa 1600 px) rutschen die Gebäude in eine zweite Zeile.
- **Schnellbestellung:** Shift+Klick auf eine Einheitenkarte bestellt 5 auf einmal. Tasten 1 = Hoodlum, 2 = Sturmsoldat (mit Shift: 5); eine kleine graue Ziffer oben rechts auf der Karte zeigt die Taste (`HOTKEY` in `hotbar.js`).
- **Luftschlag-Cooldown:** nach jedem Einsatz 60 s bis zum nächsten (`RT.strikeCool`, `b.strikeAt`, Fehler `cool`); die Karte zeigt die Restsekunden. Die GNSS-Lizenz lässt sich im Fenster der Satellitenstation jederzeit kündigen.
- Das Fenster der Satellitenstation öffnet sich über der Station und folgt der Kamera (`yardPos` in `game.js`); die anderen Gebäudefenster bleiben unten rechts.
- **Fünf Gangarten** je Einheit (`GAITS` in `model-soldier.js`: Takt, Schrittlänge, Kniehub, Wippen, Schwanken, Vorlage, Armschwung), beim Spawn reihum über die Einheiten-ID verteilt (`id % 5`); Fahrzeuge und Hubschrauber schaukeln entsprechend fünffach verschieden.
- Satellitenstation: Radioteleskop (Fachwerk-Sockel mit Treppe, Gabel, geneigte Schüssel mit Rippen, Empfänger auf vier Beinen), `site('sat')` in `models3d.js`.
- Reichweitenschimmer dezenter; die ausgewählte Einheit leuchtet im selben 0,75-s-Takt orange auf (`selLit` in `render3d.js`). Die Sichtweite wird nicht mehr angezeigt (kein `ring2`), sie wirkt nur noch in der Simulation.
- **Menü-Knopf (seit 14.12.2026):** `#menubtn` (in `game.js`) steht außerhalb des Startmenüs immer oben links, über allen Fenstern, auch beim Ansehen des Felds nach dem Spiel. In einem laufenden Match fragt der erste Klick „Match verlassen?“.

## Bauzeit (seit 14.12.2026)

- Stellungen und Gebäude brauchen 5 s (`RT.buildTicks`). Stellungen (`u.cons`) stehen sofort auf dem Feld und sind angreifbar, schießen aber erst fertig; Gebäude (`b.works`) wirken erst danach. Ausbaustufen des Bohrturms und Arbeiter haben keine Bauzeit. Das Start-Nest steht fertig da.
- Darstellung: gelbe Fortschrittsleiste und wachsendes Gerüst mit Staub und Funken; Hammerschläge (`ham`) bei Stellungen, leises Taschenuhr-Ticken alle 400 ms (`site`) bei Gebäuden. Jeder Arbeiter hackt in seinem eigenen Takt ab der Einstellung, die Schläge (`pick`) hört man nur, wenn die Kamera nah auf den Hof gezoomt ist (`earshot`: je weiter weg oder daneben, desto leiser; in der Normalansicht und über dem Schlachtfeld gar nicht).

## Arbeiter und Gebäude-Menü (seit 13.12.2026)

- Vier feste Bauplätze: Ölbohrturm, Chipfabrik 150.000, Forschungszentrum 200.000, Satellitenstation 500.000 (`RT.buildCost`); Chipfabrik und Forschungszentrum haben noch keine Funktion, die Satellitenstation verkauft die GNSS-Lizenz.

- Gebäude und Arbeiter haben ihr **eigenes Menü** „Gebäude“ (`#yardbar`, `yard.js`), getrennt von den Befestigungen.
- **Arbeiter:** einmalig 20.000, jeder weitere 7,5 % teurer, +500/s je Arbeiter, höchstens 50 (`RT.worker*`). Sie stehen sichtbar im Hof.
- Tick: Leiste unter der Punkteanzeige. Öl und Chips: eigenes Modul über der Geldanzeige (`#oilbox`).

## Aufbau in vier Sätzen

- **Server ist nur Relais** (Cloudflare-Limits): `src/game-room.ts` (Durable Object) rechnet keine Simulation und hat keine Alarmschleife im Spiel. Er speichert Startwert, Startzeit und das Log der Bestellungen, stempelt jede mit Serveruhr-Tick + 30 und verteilt sie. Eine Bestellung = eine Nachricht + ein Speichervorgang; Klicks lassen sich mit `n` bündeln.
- **Beide Browser rechnen dieselbe Simulation** aus Startwert und Log: `public/rt.js` (Regeln, deterministisch, auch im Test), `public/sim.js` (Kampf), `public/rt-session.js` (Uhr, Nachrechnen, Neuaufbau bei zu spät kommender Bestellung). Den Sieg meldet der Browser (`over`), der Raum übernimmt die erste Meldung.
- **Bot** läuft im Browser des Menschen (`public/rt-bot.js`) und bestellt über dieselben Aktionen (`as`: Bot-Sitz). Client: `game.js` (Verdrahtung, Kamera, Ton), `render3d.js` (Hologramm-Feld), `console.js` (Geld, Einnahmen/s, Tick-Leiste), Tablet nur für Namensabfrage, Lobby, Zuschauer, Ende.
- **Totes Erbe der Runden-Version** (nur noch von alten Tests genutzt, Bene entscheidet über Löschen): `src/game/rules.ts`, `src/game/stats.ts`, `src/bot*.ts`, `public/placing.js`, `public/stats.js`, `public/instruments.js`.

## Treffer (seit 14.12.2026)

- **Infanterie trifft immer:** Soldaten (`sol`, alle Waffen mit Geschoss) schießen ohne Streuung und Vorhalt direkt auf die Einheit; das Geschoss folgt ihr (`tg` am Geschoss, `moveBullets` in `sim.js`) und trifft sicher. Ein Geschoss kann nur sein eigenes Ziel treffen: Ist das Ziel weg (tot, abgezogen), verschwindet es, es fliegt nie in andere Einheiten weiter. Vorher: Sturmsoldat auf 450 nur 55 %, Hoodlum auf 280 nur 60 % Treffer gegen ein stehendes Ziel. Seit dem zweiten Schritt gilt das für alle Geschosse: Panzer, Mosquito, MG-Nester und Panzerabwehr treffen ebenso sicher (die Panzergranate platzt am Ziel mit Flächenschaden).

## Zielwahl im Kampf (seit 13.12.2026)

- **Sichtweite** = vierfache Reichweite (`SIGHT` in `sim.js`). Ohne Feind in Sichtweite läuft eine Einheit geradeaus Richtung gegnerische Basis; erst dann dreht sie auf das Ziel ein.

- Jede Einheit greift den nächsten Gegner an und bleibt an dem ersten, der in Reichweite kommt, bis er ausgeschaltet ist (`target` in `sim.js`). Keine automatische Konter-Wahl, das ist Absicht: Der Spieler soll gut aufstellen. Läuft das Ziel aus der Reichweite, wechselt sie, sobald ein anderer Gegner näher ist (auch eine Stellung).
- Stinger (nur Luft) und Panzerabwehr treffen Hubschrauber. 

## Regeln für die Oberfläche

- Sprachen: nur Deutsch und Englisch. Kein Chinesisch, keine Sprachen auf Vorrat.
- Preis auf einer Karte kommt aus `rt-cards.js` (`cardPrice`); `test/hotbar.test.ts` prüft die Preise.
- Jede Information steht genau einmal (Geld und Einnahmen/s nur in der Konsole; Tick nur unter der Punkteanzeige; Restzeit, Einheitenzahl und Punktestand nur oben in der Mitte, `#scorebox`; Kartenpreise nur auf den Karten).
- Farben (seit 13.12.2026, `public/colors.js`, Zahnrad-Menü): UI-, Eigen- und Gegnerfarbe sind wählbar. Neue Cyan-Farben im CSS nie als Hex schreiben, sondern als `hsl(calc(<Farbton> + var(--ui-dh,0)) calc(<Sättigung>% * var(--ui-sat,1)) <Helligkeit>%)`, Zeichnungen auf Canvas mit `ui('#hex')`; Team-Farben nie fest `#2f78ff`/`#ff3b3b`, sondern aus `current.own`/`current.enemy`.

- **Befestigung abreißen (seit 17.12.2026):** Klick auf eine eigene Befestigung (Artillerie, MG-Nest, Panzerabwehr, Sammellager; nicht das Start-Nest) zeigt im Fenster den Knopf „Abreißen · +n $" (`unit-stats.js`). Aktion `demolish {id}` (`rt.js`, `tearDown` im nächsten Schritt: HP 0, kein Kopfgeld), Rückzahlung `RT.demolishBack` 0,5 des Kartenpreises.
- **Guerilla-Biker (`bik`, seit 17.12.2026, Paket `docs/packages/guerilla-biker.md`):** Spezialeinheit des Kartells, nur mit dieser Fraktion bestellbar (`UNIT_FACTION` in `rt-cards.js`, Fehler `faction`; Karte goldhinterlegt ganz rechts in Tier I, nur bei `ctx.faction === 'cartel'`). 50.000, HP 250, Tempo 130, Schaden 115 (ein Treffer tötet jeden Soldaten), nur Infanterie als Ziel. Fährt an, gibt Vollgas, schlägt im Vorbeifahren zu (`bikeCharge`/`BIKE` in `sim.js`), schwenkt im Bogen aus und greift neu an. Er überquert die letzte Linie nie: wie der Hubschrauber patrouilliert er davor, auf echten Kurven (Wendekreis wächst mit dem Tempo, `bikeRate`/`bikePatrol` in `sim.js`), und die Bauzone reicht bis zu ihm (`noEnd` in `UNITS.bik`, `noEnd()` in `rt.js`) und gewinnt das Spiel nicht durch Überqueren. Opfer verlieren den Kopf (`BEHEAD` in `soldier-death.js`). Modell `model-biker.js`.

- **Spezialeinheiten der anderen drei Fraktionen (seit 17.12.2026, Paket `docs/packages/spezialeinheiten-krasny-aegis-aurora.md`, alle Tier I, goldene Karte, nur mit der eigenen Fraktion bestellbar):** Krasny Vektor `rek` Rekruten-Trupp (100.000, eine Karte = 5 Soldaten mit der Hoodlum-Waffe, je 40 HP, vier zusammengewürfelte Ausstattungen `REKS` in `model-soldier.js`, `skinOf` in `rt-cards.js`, Erscheinen in `spawnQueue`/`REK.off`); Aegis `med` Sanitäts-LKW (100.000, Tempo 80, Reichweite 400, heilt alle eigenen Einheiten und Stellungen darin 20 HP/s, nicht gestapelt, `healStep` in `sim.js`); AURORA `rad` Radar-LKW (180.000, Reichweite 1400, Drehstrahl alle 4 s, Pings auch im Nebel: `radar.js` rechnet, `radar-fx.js` zeichnet, nur Darstellung). Beide LKW greifen nie an, fahren in die Mitte des eigenen Heeres (`supportStep`), treten keinem Sammellager bei, zählen nicht als Durchbruch (`noEnd`). Der Bot kauft sie nicht.

## Tests

- `npx vitest run` — Echtzeit-Regeln, Sitzung, Leisten, Konsole, alte Regeltests (schnell, vor jedem Push).
- `npx tsc --noEmit` — ein alter Fehler in `test/instruments.test.ts` ist bekannt.
- `npm run test:e2e` — zwei Browser gegen den laufenden Dev-Server, ca. 45 s (ein 20-s-Tick). **Wrangler lädt neu und trennt alle Verbindungen, sobald sich eine Datei unter `src/` oder `public/` ändert; den Lauf darum gegen eine Kopie des Repos ohne laufende Bearbeitung fahren.** `node test/rt-room.mjs` prüft den Relais-Raum (Server) allein.
- Bei Änderungen an der Oberfläche: echter Screenshot im Browser ansehen (1600x900), nicht nur den Text lesen.

## Ölbohrturm und Satellitenstation

Ab Stufe 1 fördert der Bohrturm sichtbar: Pumpenbock nickt, Block läuft im Turm auf und ab. Die Satellitenschüssel schwenkt langsam hin und her, solange die GNSS-Lizenz aktiv ist (`buildBases` liefert `movers`, `animateBases` in `render3d.js`).
- **MG-Nest (kaufbar, `mg`):** Sandsackwall und Munitionskisten stehen fest, Dreibein, wassergekühltes MG und sitzender Schütze drehen sich weich zum Ziel (`buildMgNest`, `d.nest` in `models3d.js`).
- **Zerstörte Maschinen** explodieren (`blowUp` in `game.js`). Kampfpanzer und Mosquito bleiben 30 s als ausgebrannte, zusammengefallene Karosserie liegen (`buildWreck`/`HAS_WRECK` in `models3d.js`); ein neues Bodenfahrzeug dort eintragen.
- **Mosquito-Minigun:** 20 Schuss/s mit je 3,75 Schaden (genau alle 3 Takte), dazu rein gezeichnete zusätzliche Leuchtspuren (`b.mini` in `render3d.js`).
- **Forschungszentrum:** 7 Forschungen (`RT.research` in `rt.js`, Fenster in `yard.js`), sofort wirksam, auch auf Einheiten im Feld (`statsFor` in `sim.js`, HP in `harden`). Icons sind Platzhalter. Der Bot forscht nicht.
- **EMP** (Taktik, 250.000, 60 s Abklingzeit, `EMP` in `sim.js`): Radius 345, schlägt nach 3 s ein, 15 s lang 75 % langsamer, Javelins feuern nicht. Störbild: `empFx` in `game.js`. Der Bot nutzt ihn nicht.
- Shift+Rechtsklick auf eine Einheitenkarte nimmt 5 aus der Dauerbestellung. Kampfpanzer Tempo 50.
- Durch Forschung verbesserte Werte zeigt die Karten-Info beim Hovern gelb an (`cardTip(key, lang, research)`, Klasse `ct-up`).
- **Nebel gilt in den Regeln** (`hideInFog`/`FOG_SIGHT` 2,4 in `sim.js`): ohne GNSS (2.500 $/s) existiert ein Gegner tief im Nebel für die eigenen Einheiten nicht. Der Bot kauft kein GNSS.
- Stand Werte: Arbeiter 400 $/s, Kampfpanzer 400 Schaden, 3,5 s, Reichweite 900, Geschosstempo 2000; Cobra 500 HP; Sturmsoldat 60k, Scorcher 75k, Sniper 130k, Mosquito 500k.
- Tötet der Kampfpanzer einen Soldaten (Treffer oder Splash), fliegt er 190-260 weit zurück: zwei Saltos, rudernde Glieder, ein Aufprall (`blown.tank` in `sim.js`, `flail` in `render3d.js`).
- Feldlänge `RT.w` 11400 (vorher 10368, davor 8640), damit sich das GNSS-Abo mehr lohnt.
- **Kein Stinger mehr** im Echtzeitspiel (`pzf` bleibt nur im alten Rundenmodus). Die Javelin trifft auch Hubschrauber (`antiAir`). Ältere Stinger-Angaben oben gelten nicht mehr.

- Mastodon (`mas`, 1,6 Mio.): HP 3600, Schaden 1500 alle 5,8 s, Reichweite 1000, Tempo 50, Öl 2,5/s, nur Bodenziele; Flächenschaden 24 im Radius 70 (`MAS_SPLASH`). `huge`: eigenes Wegefeld in der Stadt (`PADS[2]`). Kanone fest im Aufbau: schwenkt nur 10° je Seite (`MAS` in sim.js, `lay()`); liegt ein Ziel außerhalb, dreht die ganze Wanne langsam (0,42 rad/s) und feuert erst, wenn die Kanone aufs Ziel zeigt. Modell: model-mastodon.js (Sturmgeschütz nach dem StuG III, Kasematte statt Turm); optischer Rückstoß in `poseUnit`, Effekte `masBlast`/`masHit` und Töne `mas`/`masx` in game.js. Kampfpanzer: Tempo 70.
- GNSS-Lizenz: nach Kaufen oder Kündigen 60 s nicht umschaltbar (`RT.gnssLock`, `b.gnssAt`); läuft sie mangels Geld aus, zählt das nicht.
- Technical (`tec`, 180k): HP 350, Schaden 25 alle 0,3 s, Reichweite 700, Tempo 110, nur Bodenziele, Öl 0,3/s; `armor: 1` nur, damit die Javelin es anvisieren kann; `light: 1`: es überrollt keine Häuser und Stände, sondern fährt wie Infanterie drum herum (in der Stadt mit Grundtempo). Es bremst vor Gegnern nicht ab, sondern driftet ab Reichweite + 150 aus voller Fahrt in die Angriffsstellung seitlich zum Ziel (`DRIFT` in sim.js, `drive()`), solange Ziele in Reichweite sind, dreht sich nur das MG (`u.ga`); erst nach erneutem Losfahren dreht es neu ein. Modell: model-technical.js, Reifenspuren und Staub: tyre-tracks.js.
- Stand VERSION 163: Javelin 450 Schaden alle 8 s (ersetzt 1250/10 s; ein Treffer zerstört Hubschrauber nicht mehr), Kampfpanzer HP 1200, Cobra Tempo 130, Grenadier Tempo 65; deutsch heißt `cd` in der Kartenbeschreibung „Feuerrate“.\n- Ölturm fördert je Stufe 2/5/10/18 Öl/s (vorher 4/7/11/16).
- Stand VERSION 165: Cobra HP 650; Ölturm 6 Stufen mit 2/5/10/18/30/50 Öl/s für 120/80/120/160/300/500 K, Stufe 5 (Raffinerie) und 6 (zweiter Bohrturm, Kugeltanks) liegen auf einer zweiten Platte hinter dem Bauplatz.

- **Marschtempo in der Stadt (seit 15.12.2026):** Der Bonus ohne Gegner in der Nähe (`MARCH_ADD` 115) schrumpft in der Stadt auf `MARCH_ADD_TOWN` 50 (`townFast` in `sim.js`); Soldaten dort weiter in Sprüngen (`cityPace`).

- **Soldaten in der Stadt (seit 15.12.2026):** Marschbonus `MARCH_ADD_TOWN_SOL` 85 (Fahrzeuge 50). In unregelmäßigen Abständen (2,5–9,5 s) bremsen sie an einer Häuserecke für 0,7–3 s (selten 4 s) auf 3–12 % des Tempos, schauen sich um (Körper schwenkt, `lookRound`) und laufen weiter (`cityPace` in `city.js`, Zufall aus Hash von Einheiten-ID, deterministisch). So entzerren sich Gruppen in der Stadt.

- **Abschussprämien:** Tötet eine Einheit (auch Befestigung) einen Gegner, bekommt ihr Team 100 / 500 / 1.000 $ nach dem Tier des Opfers (`RT.bounty`, `payBounties` in `rt.js`, Ereignis `bounty`; kleines grünes `+N` über dem Schützen, `bounties` in `game.js`). Nichts für Befestigungen, verlassene Fahrzeuge und für Abschüsse durch Luftschlag, Gunship und Atombombe.
- **Atombombe (Taktik, 750.000):** Order `nuke {x, y}`; 5 s später 10.000 Schaden im Radius 900 an allem, auch an eigenen Einheiten und Häusern, danach 20 s verstrahlt (7 % der vollen HP je Sekunde) (`NUKE`/`nukeStep` in `sim.js`, Abklingzeit `RT.nukeCool` 180 s). Bild in `nuke-fx.js` (Bombe, Feuerball, Pilz, Verstrahlung), Tote fliegen (`u.blown.nuke`, `flung` in `game.js`).
- **Gunship (Taktik, 500.000):** Order `gunship`, dann 30 s lang Orders `shot {gun, x, y}` (`GUNSHIP`/`gunShells` in `sim.js`, `gunAt`/`gunships` in `rt.js`, Abklingzeit `RT.gunCool` 90 s). Nur Gegner und Häuser werden getroffen. Der Schütze sieht das ganze Feld ohne Nebel als Modellansicht (`gunship.js`, Kamera kreist mit dem Flugzeug), alle anderen sehen Flugzeug und Leuchtspuren (`gunship-fx.js`, `shipAt` hängt nur vom Tick ab).
- **Spielstand-Kopien:** `rt-session.js` legt alle `SNAP` (600) Ticks eine Kopie des Spielstands an (höchstens `KEEP`); trifft eine Aktion für einen schon gespielten Tick ein, baut `rebuild(from)` ab der letzten Kopie davor neu auf statt ab Tick 0 (bei Tick 30000: 0,25 s statt 8 s). Der Zufallsgenerator `mulberry32` liefert dafür `get()`/`set()`.
- **Fraktionen (seit 15.12.2026, `factions.js`):** Nach „Bereit“ (gegen Bot sofort) wählt jeder in der Server-Phase `pick` (20 s, `PICK_MS`, Overlay `pick.js` über dem sichtbaren Feld; ohne Wahl entscheidet der Server per Los, per Alarm) eine von vier (Aegis Defence Group +10 % HP, Das Drogenkartell +10 % Tempo, AURORA Intelligence Satellitenstation und GNSS-Lizenz zum halben Preis, Krasny Vektor startet mit Bohrturm Stufe 1); Nachricht `faction` (einmal, endgültig), der Raum schreibt sie beim Start fest (Tutorial: keine; automatisierte Browser wählen sofort, außer mit `?pick`) (`factions` im Zustand; Bots bekommen eine zufällige; das Logo steht links/rechts im Punktebalken). `createRt(seed, {factions})` setzt `b.fac`; `simUnit` (HP), `statsFor` (Tempo), `buildPrice`/`gnssPrice` (rt.js) wenden es an. Beschreibungen, Spezialeinheiten, Ressourcen, Gebäude sind noch Platzhalter. `test/factions.test.ts`.
- **Radio:** `music.js` spielt eine Playlist (Main Theme, When Diplomacy Fails, Frenemies; Dateien `public/audio/*.m4a`, je Titel ein `gain` auf gleiche Lautstärke) der Reihe nach und wieder von vorn. Oben rechts unter der Werkzeugleiste `#radio` (Titel, Pause/Weiter, Nächster Titel; `game.js`, `tablet-system.css`). Neue Titel: als m4a nach `public/audio` und in `TRACKS` eintragen.
- **Bestell-Limit (seit 15.12.2026):** Die Dauerbestellung eines Spielers fasst 30 Plätze (früher 50, dann 20), Tier I belegt 1, Tier II 3, Tier III 5 (`TIER_PLACES`/`placesOf` in `rt-cards.js`; die Durchbruch-Wertung zählt weiter nach `TIER`) (`RT.maxQueue`, `queueTotal` in `rt.js`; Fehlercode `queue`, Meldung „Kein Platz mehr in der Bestellung …“). Es begrenzt nur, wie viele je Tick erscheinen, nicht was auf dem Feld steht. Abbestellen schafft Platz. Der Bot hält es ein (`room` in `rt-bot.js`). Mit Shift-Klick (+5) werden so viele übernommen, wie noch hineinpassen.

- **Nebel in der Stadt (seit 15.12.2026, `fog.js`):** Der Nebel beginnt an der Stadtgrenze der eigenen Seite, nicht an der Mittellinie (`fogReach` in `city.js`, 1490 über die Mitte). Aufgedeckt wird nur, was Einheiten wirklich sehen: Häuser in der Sichtlinie blockieren (ein Raster über das ganze Feld, `buildFogGrid`, 80er Zellen; umgekippte Häuser und niedrige Stände blockieren nicht). In der Stadt sehen Einheiten bis zu 25 % weniger weit (`townSight`, Rampe über 300 ab der Stadtgrenze). Erkundetes bleibt 2,5 s ganz offen und zieht dann über 5 s wieder zu (vorher 6 + 9, ganz am Anfang sofort) (`FOG_HOLD`, `FOG_FADE`). Die Regeln (`hideInFog` in `sim.js`) fragen dieselben Wände. Gegner in erkundetem, gerade nicht mehr gesehenem Gebiet sind auf dem Bildschirm sichtbar, für die Regeln aber schon versteckt.
- **Einheiten-Menü:** Kopfzeile „Einheiten n/30“ wie bei den Befestigungen (`hotbar.js`), an jedem Tier farbig +1/+3/+5; gesperrt ist jede Karte, deren Punkte nicht mehr hineinpassen (Meldung „Bestellung voll“).

- **Umschauen in der Stadt (seit 15.12.2026, `cityPace` in `city.js`, `lookRound` in `sim.js`):** Statt Hin-und-her-Schwenken drehen sich Soldaten in 2–3 schnellen Blicken (erst zackig drehen, dann halten, dann zur nächsten Seite, am Ende zurück). Gruppen (gleiche `id>>2`) haben einen gemeinsamen Takt von 5,5 s; gerade und ungerade IDs stoppen nacheinander, eine Hälfte läuft, die andere sichert (abwechselnd vorrücken). Nicht jeder stoppt in jedem Takt. Der Hoodlum (`uzi`) ist hektischer: Takt 3,8 s, 3–5 weitere und weitere Blicke, kürzere Stopps, schnelleres Drehen, leichtes Zittern, Schleichtempo 10–30 %.

- **Kopf und Glieder (seit 15.12.2026, `model-soldier.js`):** Der Kopf (samt Helm, Brille, Haar, Tuch) ist eine eigene Gruppe am Hals (`d.hd`). Beim Umschauen setzt die Simulation nur `u.lk` (Blickwinkel zur Seite, `lookRound`), der Körper behält seine Laufrichtung; `poseSoldier(…, lk)` dreht den Kopf zuerst und schnell (Hoodlum 22/s, andere 15/s), Schultern folgen zu 30 % (Hoodlum 42 %), getragene Waffe schwenkt mit, der Soldat geht beim Sichern in die Hocke (`d.cr`), der Kopf bleibt waagerecht gegen Wippen und Rollen des Körpers und nickt bei jedem Schritt. Hoodlum: zusätzliches Zittern, stärkere Neigung.

- **Soldatenmodelle facettiert (seit 15.12.2026):** Körper aus konvexen Hüllen (`loft`, `limb2` in `model-soldier.js`, `hull`/`rod`/`ball` im Sammler `collector` in `model-tank.js`) statt Quadern; Stil wie Plastik-Armeemännchen, nur ein bisschen realistischer. Kugeln und Zylinder wirkten aufgeblasen und sind raus. Ansicht zum Prüfen: `/model-view.html?walk=1&look=0.9&w=ak,uzi` (nur Entwicklung).
- **Blick-Bonus (seit 15.12.2026):** Dreht ein Soldat beim Umschauen den Kopf (`u.lk` ≥ 0,25), deckt eine zweite Lichtung in Blickrichtung weiter auf (`gazeEye` in `sim.js`, Mitte 0,55 r voraus, bis etwa 35 % weiter, wächst mit dem Drehwinkel). Gilt auf dem Bildschirm (`game.js`) und in den Regeln (`hideInFog`).

- **Lebendiger Gang (seit 16.12.2026, `poseSoldier` in `model-soldier.js`, Paket `docs/packages/laufanimation-lebendig.md`):** Becken dreht mit dem Schwungbein (etwa 10 bis 13°), Schultern dagegen; die Männer sitzen etwas in den Knien und sacken nach dem Aufsetzen kurz ein. Gangart je Waffe (`STYLE`), eigene Werte je Mann aus `s1`/`s2` (`own`), dazu alle 4 bis 6,5 s einer von fünf weich überblendeten Wechseln (Trab, Waffe umgreifen, Blick über die Schulter, Stolperschritt, lange Schritte). Schützen in Stellungen und auf dem Technical bewegen den Kopf (`poseGunner`, `crew`). Nur Darstellung, kein `Math.random`, kein Einfluss auf `sim.js`/`rt.js`. Ansicht: `/model-view.html?walk=1&mv=150&seed=3`, `vr=-1` ohne Zufall, `vr=0..4` ein Wechsel fest, `strip=8` Filmstreifen, `window.measure()`.
- **Gelände und Deko (seit 15.12.2026; Gelände seit 17.12.2026 abgeschaltet, `TERRAIN_AMP` 0 in `terrain.js`, Ben: verbuggte die Reichweitenansichten):** Außerhalb von Stadt, Basen und Feldrand hebt `terrainH(x, y)` (`terrain.js`, nur Optik, höchstens `TERRAIN_AMP` 50, nie unter der Ebene) den Boden sanft an. Bodennetz in `groundGeometry` (`render3d.js`); `f2w` (`models3d.js`) addiert die Höhe, damit Einheiten und Effekte auf dem Boden stehen; Szenerie (`city3d.js`) und `pick` folgen ihr. Der Nebel ist flach (mit Tiefentest, Häuser ragen teilweise heraus); die Hälfte unter dem Nebel bleibt eben (`setFlatSide` in `terrain.js`, `reRelief` in `render3d.js` hebt Boden und Szenerie neu), damit keine Hügel herausragen. Deko (Palmen, Büsche, Brunnen, Kisten …) ist mit `DECO` 1,5 in `city3d.js` 50 % größer.
- **Kartenfenster (seit 15.12.2026):** zeigt auch den Ölverbrauch (`fuel` in `cardStats`, `card-tip.js`; nur Fahrzeuge und Hubschrauber). Mastodon: Modell `SIZE` 0,72, `HB` 41, `BODY` 112×65.

- **Analyse-Ansicht (seit 16.12.2026):** Schalter `#viewbtn` (`◧ Analyse`) rechts neben dem Menü-Knopf oben links (`viewBtn`/`setSimV` in `game.js`) schaltet die Modell-Ansicht vom Ende des Matchs (`sim-view.js`, `R.sim`) im laufenden Spiel ein: dunkler Tisch, graue Modelle mit Kanten, Einheiten in den gewählten Teamfarben. Der Nebel bleibt dicht, denn Gegner, Gebäude und Wracks im Nebel sind gar nicht in der Szene (`HID`, `fogMask`). Der Schalter verschwindet bei Spielende, Auswertung, Highlight und Gunship (die steuern `R.sim` selbst). Kanten nur für sichtbare Meshes im Bild, höchstens 5 ms je Bild, keine über 20.000 Dreiecke.
- **Technical-Drift mit Anlauf (seit 15.12.2026):** Die volle Drift gibt es nur nach einem Anlauf bei voller Fahrt (`driftWeight` in `sim.js`: `u.run` Strecke seit dem letzten Halt, `DRIFT.run0` 250 bis `run1` 650, dazu Tempo); danach wächst Schwenk, Bogen und Auslauf stufenlos mit dem Anlauf, aus dem Stand oder nach einem kurzen Hopser gibt es keinen Schwenk und kaum Auslauf (`k.w`). Test „hardly drifts after a short hop“.
- **Biker-Vollgas (seit 15.12.2026):** Sobald der Biker einen Gegner sieht und auf ihn ausgerichtet ist (`BIKE.lined` 0,8), beschleunigt er mit `BIKE.accel` 420 auf `BIKE.gas` 3 × Tempo (390); in der Kurve bremst er auf 1,3 ×. Ausschwenken `outT` 1,0 s, damit er beim höheren Tempo nicht zu weit hinausschießt.

- **Mikrochips (seit 16.12.2026, Paket `docs/packages/mikrochips.md`, VERSION 190):** zweite Ressource, Start 0. Die Chipfabrik (Bau 150.000, `b.chipLv`) macht 0,75 / 1,5 / 2,625 / 4,5 Chips pro Sekunde auf Stufe 1 bis 4 (75 % des ersten Vorschlags, Ben 16.12.2026) (Ausbau 100.000 / 200.000 / 400.000, Aktion `upgrade {key:"chip"}`; `RT.chipRate`, `RT.chipCost`, gebucht im 0,1-s-Zahlschritt). Karten von Tier II und III kosten zusätzlich Chips (`CHIP_PRICE` in `rt-cards.js`: Mosquito 40, Kampfpanzer 40, Cobra 50, Mastodon 125; Tier I nichts), einmal beim Bestellen abgebucht, beim Abbestellen 90 % zurück; ohne genug Chips Fehler `chips`, Karte gesperrt, Chip-Preis oben rechts auf der Karte und im Hover-Fenster. Anzeige: zweite Zeile im Öl-Modul mit eigenem Chip-Symbol. Der Bot baut die Fabrik und bestellt Tier II/III nur mit Chips. Der Test-Cheat `#cheat` gibt zusätzlich 500 Chips (`give res:"chips"`). Messlauf: `node tools/chips-messlauf.mjs`.

- **Statistik am Spielende mit Verlauf (seit 17.12.2026, Paket `docs/packages/statistik-verlauf.md`, VERSION 192):** Die Simulation zeichnet alle 5 s (`RT.sampleTicks` 300) eine Probe auf (`sample()` und `b.series` in `rt.js`: je Seite Einheiten auf dem Feld und in der Stadt nach Tier, Kampfkraft, Stadtpunkte, Geld, Einnahmen/s, Öl, Chips, Arbeiter, Abschüsse, Verluste, Schaden, ausgegebenes Geld, Bestellung; dazu `b.events`: Luftschlag, Atombombe, Gunship, EMP, Forschung, Gebäude, Ausbau, GNSS, gesetzt im Wrapper um `rtApply`). Die Endseite hat zwei Reiter: Zahlen (wie bisher) und Verlauf (`stats-charts.js`, SVG-Liniendiagramme in den gewählten Teamfarben, Filter Seite / Zeitraum / Tier / Bereich, gemeinsames Fadenkreuz mit Werten aller Diagramme, Ereignis-Marken, Streifen „Stadt gehalten“, Einheiten-Mix, Wendepunkte der Kampfkraft). Die Reihe ist nur Lesen des Zustands und hat keinen Einfluss auf die Regeln.
- **Menü-Hintergrund (seit 17.12.2026, Paket `docs/packages/menue-hintergrund.md`, VERSION 193: Krankenwagen und Radar-LKW fahren anders, `supportStep`):** `menu-demo.js` spielt hinter Menü und Lobby eine feste Vorführung auf dem echten Feld (kein Bot: alle Einheitenarten, Stellungen, Fraktions-Spezialeinheit, endlos, stumm), solange es keinen Spielstand gibt (`body.menu`, `DEMO` in `game.js`). Automatisierte Browser überspringen sie, außer mit `?start` oder `?demo`; `?nodemo` schaltet sie aus. Die Stadt wird beim Rundenstart nicht neu gebaut (`rebind`). Öl und Chips: immer sichtbare Anzeigen im Ziffernstil des Geldes mit Pixel-Icons und Pfeil (`console.js`). Einheitenkarten ohne Namen, Chip-Preis in eigener Zeile. Krankenwagen und Radar-LKW warten in der Stadt, wenn das Heer hinter ihnen ist; Radar-Pings in Gegnerfarbe mit Kegel.
