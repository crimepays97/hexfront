# Drehbuch: Tutorial Classic

Karte `tutorial-classic`. Stand: `origin/staging` V739 (Zweig `oberflaeche-texte-tutorial`, Basis `97ce75a9`). Classic ist intern `alt` (`B().alt`). Ersetzt inhaltlich die Schritte in `public/tutorial.js` (die lehrten Endless Spawn).

## Abgrenzung zum Classic-Rundgang (`public/classic-tour.js`, Zweig `classic-rundgang`)
- Rundgang: **wo** etwas steht und welche Tasten es gibt (Punktetafel, Geldfeld, Leisten, Strategie-Leiste, Infofenster, Minikarte, Kamera, Fenster verschieben).
- Tutorial: **Regeln und Handgriffe** durch Selbertun. Es erklärt keine Fenstergriffe, keine Minikarten-Ansichten, keine Tastenlisten.
- Im Tutorial-Match geht der Rundgang nicht auf (`wantsOffer` braucht dafür eine Ausnahme beim Zusammenführen).

## Spielaufbau (für den Bau)
- Server (`src/game-room.ts`), Gegner `tutorial`: `probe = true`, `alt = true` (alt gilt nur zusammen mit probe), `factions = ['aegis','aegis']` (Terra Magnum, damit Preise, Sperren und Befestigungen echtem Spiel entsprechen), `tactics = [['strike','emp'],['strike','emp']]`. Der Client tritt mit `alt: true` bei (Feldgröße). Von der KI gewählt.
- Lagekarten und Versorgungskisten bleiben an (Teil von Classic). Solange die Kartenwahl offen ist (`b.hold`), ist das Tutorial-Fenster ausgeblendet. Von der KI gewählt.
- Andere Modi (Endless Spawn 20s, Operation, 2 gegen 2) zeigen im Tutorial „Coming Soon“; Tauziehen bekommt sein eigenes Drehbuch (`tutorial-tauziehen.md`).

## Fester Gegner (ersetzt `ENEMY`)
Classic kennt keine Dauerbestellung (`queue` gibt `bad`, rt.js:531). Der Gegner spawnt mit `deploy` (ohne `y1/y2`: mittig). Ticks 60 je Sekunde, nichts Zufälliges:

| Tick | Zeit | Aktion |
|---|---|---|
| 1500 | 0:25 | `deploy {ak:2}` |
| 4200 | 1:10 | `deploy {ak:3}` |
| 7200 | 2:00 | `deploy {gl:2, ak:2}` |
| 10800 | 3:00 | `deploy {ak:4}` |
| 14400 | 4:00 | `deploy {ak:4, gl:1}` |

Kosten: höchstens 200.000 $ insgesamt; er hat 100.000 $ Start und 1.000 $/s, das reicht.

## Technik
`info` = Spiel hält an, „Weiter“. `task` = Spiel läuft, `done(ctx)` geht weiter, „Überspringen“ (außer Schritt 20). `hi` = Selektor oder Feldrechteck. `enter` darf wie bisher Geld schenken (`MONEY`). Der Bau braucht in `ctx` zusätzlich: `squad()` (Warteschlange `SQ`), `line()` (`lineNow()`), `selection()` (`TSEL`), `camera()` (`px`, `py`, `zoom`, `yaw`).

## Zahlen (Platzhalter `{…}`; im Bau aus den Konstanten einsetzen)
| Platzhalter | Wert | Quelle |
|---|---|---|
| `{goal}` `{mins}` | 10000 / 30 | `HOUSE.targetAlt` houses.js:26; `RT.timeLimit` rt.js |
| `{pts}` `{every}` `{secs}` `{through}` | 1 / 20 / 3 / 10, 30, 60, 100 | `HOUSE.pts*every`, `HOUSE.every`, `HOUSE.secs`, `HOUSE.through` houses.js:19–27 |
| `{ko}` | 90 | `KO.secs` ko.js |
| `{start}` `{income}` `{bonus}` | 100000 / 1000 / 10 | `RT.altStart`, `RT.altIncome.aegis`, `RT.bonus` rt.js:48–51 |
| `{ak}` | 10000 | `unitPrice('ak','aegis',ALT_RES)` rt-cards.js:113 |
| `{queue}` `{cap}` | 50 / 100 | `SQUAD.queue`, `SQUAD.cap` squad.js |
| `{tier2}` `{tier3}` `{tier4}` | 150000 / 350000 / 700000 | `XP.tier` xp.js |
| `{w1}` `{wpay}` `{wstep}` `{wmax}` | 20000 / 200 / 2,5 / 50 | `RT.altWorkerCost`, `RT.altWorkerPay.aegis`, `RT.workerStep`, `RT.maxWorkers` |
| `{oil}` `{chip}` `{sat}` `{gnss}` | 100000 / 150000 / 200000 / 2500 | `RT.altOilCost.all[0]`, `RT.chipCost[0]`, `RT.altBuildCost.sat`, `RT.gnssCost` |
| `{mg}` `{forts}` `{kind}` | 50000 / 10 / 3 | `ALT_PRICE.mg` rt-cards.js:86; `RT.maxForts`, `RT.maxPerFort` |
| `{strike}` `{emp}` `{cool}` | 100000 / 50000 / 60 | `ALT_PRICE`, `RT.strikeCool`/60 |
| `{post}` `{poil}` `{plaza}` `{lock}` | 20 / 2 / 30 / 90 | `POST.secs`, `POST.oil` outpost.js; `PLAZA.secs`, `PLAZA.lock` plaza.js |
| `{spwN}` `{spwT}` | 10 / 20 | `SPW.places`, `SPW.every/60` spawn-truck.js |
| `{crate}` `{next}` | 4 / 3 | `PROBE.drop.first`, `.every` probe.js |
| `{house}` `{plazaXp}` | 5 (`{house}` in Schritt 20 nach Stand, siehe dort) | Tutorial-Ziel (kein Spielwert), von der KI gewählt |

## Schritte (20)

### 1 `welcome` · info
Hervorhebung: keine.
- **DE** Willkommen in Classic: Hier lernst du die Regeln und Handgriffe, gegen einen Gegner, der immer gleich spielt. Während einer Erklärung hält das Spiel an.
- **EN** Welcome to Classic: you learn the rules and moves against an opponent who always plays the same way. The game stops while something is explained.

### 2 `goal` · info
Hervorhebung: Stadt (`ctx.world(...)` über `b.city.$town`, Feldbreite `b.w`, nicht `RT.w`).
- **DE** Ziel: {goal} Punkte. Jedes gehaltene Haus bringt alle {every} s {pts} Punkt, eine Bodeneinheit am gegnerischen Ende {through} je nach Tier. Nach {mins} min gewinnt der höhere Stand. Alle Häuser {ko} s lang: K.O.
- **EN** Goal: {goal} points. Each house you hold earns {pts} point every {every} s; a ground unit reaching the enemy end earns {through} by tier. After {mins} min the higher score wins. Hold all houses for {ko} s: K.O.

### 3 `camera` · task
Hervorhebung: Feldmitte. Erfüllt: `camera()` weicht vom Stand beim Schrittbeginn ab (`px`/`py` > 200 oder `zoom` > 10 %).
- **DE** Bring die Stadt ins Bild. Die Tasten dafür zeigt auch der Rundgang: W A S D schieben, Mausrad zoomen.
- **EN** Bring the town into view. The tour shows the keys too: W A S D to move, mouse wheel to zoom.
- Hinweis DE: Verschiebe oder zoome die Ansicht. / EN: Move or zoom the view.

### 4 `money` · info
Hervorhebung: `#console`.
- **DE** Du startest mit {start} $ und bekommst {income} $ je Sekunde. Wer den Stadtplatz hält, bekommt {bonus} % mehr. Jede Einheit bezahlst du einzeln, sie erscheint einmal und bleibt, bis sie fällt.
- **EN** You start with ${start} and get ${income} per second. Holding the town square pays {bonus} % more. You pay for each unit once; it appears once and stays until it falls.

### 5 `queue` · task
Hervorhebung: `#hotbar [data-card="ak"]`. Erfüllt: `squad().ak >= 2`.
- **DE** Klicke eine Karte, um Einheiten in die Warteschlange zu legen ({ak} $ je Sturmsoldat). Rechtsklick nimmt eine weg, Shift legt fünf. Bezahlt wird erst beim Spawnen.
- **EN** Click a card to put units into the queue (${ak} per Assault trooper). Right click removes one, Shift adds five. You pay only when they spawn.
- Hinweis DE: Lege zwei Sturmsoldaten in die Warteschlange. / EN: Queue two Assault troopers.

### 6 `spawn` · task
Hervorhebung: `#spawnbtn`. Erfüllt: mindestens 2 eigene Einheiten auf dem Feld (`u.card`, nicht `mgx`).
- **DE** Der gelbe Spawn-Knopf, die Leertaste oder Enter schickt die Warteschlange aufs Feld. Höchstens {queue} Punkte passen hinein, {cap} Punkte dürfen leben (Tier I: 1, II: 3, III: 5, IV: 7).
- **EN** The yellow spawn button, the space bar or Enter sends the queue into the field. It holds at most {queue} points; {cap} points may live (tier I: 1, II: 3, III: 5, IV: 7).
- Hinweis DE: Drücke Spawn. / EN: Press Spawn.

### 7 `line` · task
Hervorhebung: Spawn-Linie am eigenen Ende (`ctx.world` um `lineX()`, `line()`). Erfüllt: `line()` weicht vom Stand beim Schrittbeginn um mehr als 60 ab.
- **DE** Deine Spawn-Linie bestimmt, wo Einheiten erscheinen und wie breit. Zieh sie an der Mitte oder an den Enden, oder klick in deinen Randstreifen.
- **EN** Your spawn line decides where units appear and how wide. Drag it by its middle or ends, or click into your end strip.
- Hinweis DE: Verschiebe die Linie. / EN: Move the line.

### 8 `select` · task
Hervorhebung: `unitRect()`. Erfüllt: `selection().size > 0`.
- **DE** Wähle Einheiten aus: Zieh mit links einen Rahmen oder drücke Strg + A für alle. Ein Klick auf eine Einheit zeigt ihre Werte.
- **EN** Select units: drag a box with the left button or press Ctrl + A for all. Clicking a unit shows its numbers.
- Hinweis DE: Markiere deine Männer. / EN: Select your men.

### 9 `conquer` · task
Hervorhebung: `#tmbar`. Erfüllt: eine eigene Einheit mit `u.tac === 5`.
- **DE** Strategien sagen deinen Einheiten, wie sie kämpfen (Tasten 1 bis 7). 5 „Erobern“: Ziel mit gelbem Pfeil wählen (Stadtplatz, Krankenhaus, Basar, Tankstelle, Funkmast oder Kiste), die Auswahl geht hin und nimmt es ein. Auch 4 Halten und 7 Rückzug sind nützlich.
- **EN** Strategies tell your units how to fight (keys 1 to 7). 5 “Conquer”: pick a goal with a yellow arrow (town square, hospital, bazaar, filling station, radio mast or crate), the selection goes there and takes it. 4 Hold and 7 Retreat are useful too.
- Hinweis DE: Drücke 5 und klicke ein Ziel mit gelbem Pfeil (z. B. den Stadtplatz). / EN: Press 5 and click a goal with a yellow arrow (for example the town square).

### 10 `house` · task
Hervorhebung: Stadt wie Schritt 2. Erfüllt: `b.hz.n[ME] >= 1`. Ist das beim Betreten schon so (die ersten Männer halten meist schon Häuser), zeigt sich der Schritt wie eine Erklärung mit „Weiter“ und dem Hinweis „Dein erstes Haus hältst du schon.“ / “You already hold your first house.”
- **DE** Steht deine Seite {secs} s allein an einem Haus, gehört es dir: Ringe füllen sich, deine Flagge weht. Jedes Haus zählt für Punkte.
- **EN** When your side stands alone at a house for {secs} s it is yours: a ring fills and your flag flies. Every house counts for points.
- Hinweis DE: Nimm dein erstes Haus ein. Schick notfalls mehr Männer. / EN: Take your first house. Send more men if needed.

### 11 `tier` · task
Hervorhebung: `#hotbar [data-tierup]`. `enter`: Geld bis mindestens `{tier2}` + 20000. Erfüllt: `b.research[PL].tr >= 2`.
- **DE** Am Anfang ist nur Tier I offen. Tier II, III und IV schaltest du nacheinander für Geld frei ({tier2} / {tier3} / {tier4} $). Dann gibt es Scharfschützen, Panzer und mehr.
- **EN** At first only tier I is open. Unlock tiers II, III and IV one after the other with money (${tier2} / ${tier3} / ${tier4}). Then come snipers, tanks and more.
- Hinweis DE: Schalte Tier II frei. (Das Geld schenken wir dir.) / EN: Unlock tier II. (We give you the money.)

### 12 `commander` · info
Hervorhebung: `#scCmd .cm-b.me`.
- **DE** Zerstörte Gegner, eigene Verluste und Häuser füllen deinen Commander-Balken. Jede Stufe gibt einen Punkt: Er hebt einen Einheitentyp auf Stufe II, später III (mehr Leben, Schaden, Tempo).
- **EN** Destroyed enemies, your own losses and houses fill your commander bar. Each level gives a point: it lifts one unit type to level II, later III (more health, damage and speed).

### 13 `worker` · task
Hervorhebung: `#hotbar [data-build="worker"]`. `enter`: Geld bis mindestens `{w1}` + 20000. Erfüllt: `b.workers[PL] >= 1` (bei Terra Magnum keine Gratis-Arbeiter).
- **DE** Ein Arbeiter kostet {w1} $ und bringt {wpay} $ mehr je Sekunde. Jeder weitere ist {wstep} % teurer, höchstens {wmax}. Rechtsklick verkauft ihn.
- **EN** A worker costs ${w1} and earns ${wpay} more per second. Each further one costs {wstep} % more, at most {wmax}. Right click sells him.
- Hinweis DE: Stelle einen Arbeiter ein. / EN: Hire a worker.

### 14 `oil` · task
Hervorhebung: `#yardbar [data-build="oil"]`. `enter`: Geld bis mindestens `{oil}` + 20000. Erfüllt: `b.oilLv[PL] >= 1`.
- **DE** Fahrzeuge und Hubschrauber verbrauchen Öl; ohne Öl stehen sie, Hubschrauber stürzen ab. Der Ölbohrturm ({oil} $) fördert es. Überschuss verkaufst du im Bohrturm-Fenster.
- **EN** Vehicles and helicopters burn oil; without it they stand still and helicopters crash. The oil tower (${oil}) produces it. Sell surplus in the oil tower window.
- Hinweis DE: Baue den Ölbohrturm. / EN: Build the oil tower.

### 15 `buildings` · info
Hervorhebung: `#yardbar`.
- **DE** Die Chipfabrik ({chip} $) macht Mikrochips für Panzer und Javelin. Das Hauptgebäude öffnet die Forschung. Die Satellitenstation ({sat} $) verkauft die GNSS-Lizenz gegen den Nebel ({gnss} $/s).
- **EN** The chip factory (${chip}) makes microchips for tanks and Javelin. The head quarters opens research. The satellite station (${sat}) sells the GNSS licence against the fog (${gnss}/s).

### 16 `fort` · task
Hervorhebung: `#fortbar [data-card="mg"]`. `enter`: Geld bis mindestens `{mg}` + 20000. Erfüllt: eigene Einheit `u.card === 'mg'` auf dem Feld.
- **DE** Befestigungen stehen fest im Feld, zwischen deinem Ende und deiner vordersten Bodeneinheit. Höchstens {forts}, je Art {kind}. Sandsäcke zählen extra. MG-Nest: {mg} $.
- **EN** Emplacements stand fixed on the field, between your end and your foremost ground unit. At most {forts}, {kind} of each kind; sandbags count separately. MG nest: ${mg}.
- Hinweis DE: Wähle das MG-Nest und klicke auf deine Hälfte. Du brauchst Männer im Feld. / EN: Pick the MG nest and click on your half. You need men in the field.

### 17 `strike` · task
Hervorhebung: `#tacbar [data-card="strike"]`. `enter`: Geld bis mindestens `{strike}` + 20000. Erfüllt: `b.st.placed[PL].strike >= 1`.
- **DE** Taktikschläge treffen auf Befehl ein Gebiet: Luftschlag {strike} $, EMP {emp} $. Danach {cool} s Pause. Karte anklicken, dann das Ziel.
- **EN** Tactical strikes hit an area on your command: air strike ${strike}, EMP ${emp}. Then {cool} s to reload. Click the card, then the target.
- Hinweis DE: Rufe einen Luftschlag auf die Gegner. / EN: Call an air strike on the enemy.

### 18 `posts` · info
Hervorhebung: die zwei Tankstellen und Funkmasten (`b.posts`), Stadtplatz (`b.plaza`).
- **DE** Tankstelle ({poil} Öl/s), Funkmast (deckt Gegner auf) und Stadtplatz ({bonus} % mehr Geld) gehören, wer allein dort steht: {post} s, der Platz {plaza} s. Der Spawn-LKW ist ein zweiter Spawn-Punkt.
- **EN** Filling station ({poil} oil/s), radio mast (uncovers enemies) and town square ({bonus} % more money) go to whoever stands there alone: {post} s, the square {plaza} s. The spawn truck adds a second spawn point.

### 19 `events` · info
Hervorhebung: `#spd` (Pause und Tempo).
- **DE** Manchmal kommen Lagekarten: Das Spiel steht, du wählst eine. Ab Minute {crate} fallen Kisten, dann alle {next} min. P hält an, der Knopf oben ändert das Tempo.
- **EN** Situation cards appear now and then: the game stops and you pick one. From minute {crate} crates drop, then every {next} min. P pauses, the button above changes speed.

### 20 `win` · task (ohne Überspringen)
Hervorhebung: `#scorebox`. Erfüllt: `b.hz.n[ME] >= {house}`; `{house}` steht beim Betreten fest: mindestens 5 und mindestens 5 mehr als dann gehalten (höchstens alle Häuser). Danach Schlussfenster wie bisher (`finish`), Spiel pausiert.
- **DE** Jetzt alles zusammen: Spawne Trupps, nutze Befestigungen und Strategien, halte {house} Häuser zugleich. Dann ist das Tutorial geschafft.
- **EN** Now put it together: spawn squads, use emplacements and strategies and hold {house} houses at once. Then the tutorial is complete.
- Hinweis DE: Halte {house} Häuser. / EN: Hold {house} houses.

## Nicht abgedeckt (bewusst)
Fraktionsunterschiede (kommen im Wiki), Mengen-Skala, Spawn-LKW und Forschung zum Selbermachen, Luftkampf, Dachstellungen. Höchstens 20 Schritte.

## Unklar / offen
- Commander-Punkt: im Tutorial praktisch nicht erreichbar (0,5 Mio. $ Wert), deshalb nur Info.
- Schritt 16 verlangt eigene Bodeneinheiten im Feld; wenn alle fallen, hilft der Überspringen-Knopf.
- Die Kartenwahl der Lagekarten kann in jeden Schritt fallen (Fenster ab 2:30); der Bau blendet dann das Tutorial-Fenster aus.
