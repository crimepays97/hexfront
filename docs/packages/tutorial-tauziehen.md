# Drehbuch: Tutorial Tauziehen (ENTWURF)

**Entwurf, nicht zum Bauen freigegeben.** Grundlage: Zweig `feature/tauziehen`, Commit `25e53f74` (Aufgaben 1 bis 3), Worktree `hexfront/.claude/worktrees/tauziehen`, gelesen 29.12.2026. Dort lagen nicht committete Änderungen an `tug-bot.js`, `tug-match.js`, `tug-stats.js`. Ist der Modus fertig, alle Zahlen und Selektoren neu gegen den Code prüfen (Bens Wort: Tutorial erst dann).

## Regeln, die das Tutorial lehrt (aus `tug.js`, `tug-cards.js`)
Einmal bezahlt, jede Karte kommt alle 20 s wieder. Höchstens 10 Plätze (Tier 1/2/3/4: 1/3/5/7), Feld höchstens 50 Punkte, keine Lebenszeit. Abbestellen gibt 30 % zurück. Geld fließt durchgehend (1,5/s, je Arbeiter +0,5, höchstens 6). Stufe freikaufen 50, Arbeiter 30, MG/Pak/Mörser auf dem Haus je 50 und unzerstörbar. Sieg: Haus zerstören (40.000 Leben); ab 7:00 verlieren beide Häuser 1 % je Sekunde. Kein Nebel, keine Befehle.

## Technik (weicht vom Classic-Tutorial ab)
- Tauziehen läuft in einer eigenen Ansicht über dem Menü (`tug-view.js`, Bedienung `tug-hud.js`), nicht in `game.js`, und lokal ohne Server (`newTugMatch`). `tutorial.js` braucht deshalb eine eigene `ctx`-Anbindung: `B()` = `M.b`, Befehle über `M.act`, Pause über den `pause`-Schalter der Ansicht. Die Ansicht fängt Tasten selbst ab (`stopPropagation`).
- Fester Gegner: `newTugMatch({ bot: [] })`, das Tutorial gibt die Befehle der Seite 1 selbst per `M.act`.
- Es gibt keinen `give`-Befehl. Geschenktes Geld setzt das Tutorial im lokalen Match direkt (`b.money[0]`). Von der KI gewählt.
- Feste Karten: `TUG_LOADOUT` (Hoodlum, Sturmsoldat, Grenadier, RPG, Scorcher, Scharfschütze, Panzerfaust, Tigr, Kampfpanzer, Cobra, Mastodon); die Kartenwahl wird übersprungen.

## Fester Gegner (Startwerte, ungetestet)
| Zeit | Aktion |
|---|---|
| 0:05 | zweimal `queue uzi` |
| 0:45 | `queue uzi` |
| 1:30 | `queue ak`, `queue ak` |
| 2:30 | `tierup` |
| 3:00 | `queue snp` |

Bezahlbarkeit mit dem Einkommen von 1,5/s beim Bau nachrechnen; `M.act` lehnt zu teure Befehle ab.

## Schritte (10)
Art wie in Classic (`info` hält an, `task` läuft, Überspringen). `hi` = Selektor der Tauziehen-Ansicht. Zahlen aus `TUG`.

| # | id | Art | Hervorhebung | Erfüllt | Zahlenquelle |
|---|---|---|---|---|---|
| 1 | `goal` | info | `.tug-life[data-team="1"]` | – | `TUG.hqHp` |
| 2 | `order` | task | `[data-buy="ak"]` | `b.queue[0].ak >= 2` | `TUG.price[1]` |
| 3 | `takt` | task | `.tg-takt` | eigene Einheit mit `born` | `TUG.takt` |
| 4 | `money` | info | `.tg-money` | – | `TUG.income` |
| 5 | `worker` | task | `.tg-worker` | `b.workers[0] >= 1` | `workerPrice`, `workerIncome`, `maxWorkers` |
| 6 | `cancel` | info | `[data-less="ak"]` | – | `refund` |
| 7 | `tier` | task | `.tg-unlock` | `b.tug.tier[0] >= 2` | `tierPrice` |
| 8 | `fort` | task | `[data-fort="mg"]` | `b.tug.forts[0].mg` | `fortPrice` |
| 9 | `counter` | info | `.tg-tier[data-tier="2"]` | – | `places`, `orderMax` |
| 10 | `end` | info, danach Spiel zu Ende | `.tg-clock` | – | `overtime`, `drain` |

### Texte
**1 goal**
- **DE** Ziel: Zerstöre das Haus des Gegners ({hp} Leben), bevor er deines zerstört. Deine Leute laufen und kämpfen von selbst.
- **EN** Goal: destroy the enemy house ({hp} health) before he destroys yours. Your people walk and fight by themselves.

**2 order**
- **DE** Tippe eine Karte: einmal bezahlt ({p1} $), steht die Einheit in deiner Bestellung.
- **EN** Tap a card: pay once (${p1}) and the unit is in your order.
- Hinweis DE: Bestelle zwei Sturmsoldaten. / EN: Order two Assault troopers.

**3 takt**
- **DE** Alle {takt} s schickt dein Haus die ganze Bestellung los, kostenlos, immer wieder. Was aufs Feld nicht passt, fällt diesmal aus.
- **EN** Every {takt} s your house sends the whole order, for free, again and again. What does not fit on the field is left out this time.
- Hinweis DE: Warte auf die erste Lieferung. / EN: Wait for the first delivery.

**4 money**
- **DE** Geld fließt durchgehend: {inc} $ je Sekunde. Es zahlt Karten, Arbeiter, Stufen und Waffen.
- **EN** Money flows all the time: ${inc} per second. It pays for cards, workers, tiers and guns.

**5 worker**
- **DE** Ein Arbeiter kostet {wp} $ und bringt {wi} $ je Sekunde mehr. Höchstens {wm}, sie sind sicher.
- **EN** A worker costs ${wp} and earns ${wi} more per second. At most {wm}; they are safe.
- Hinweis DE: Stelle einen Arbeiter ein. / EN: Hire a worker.

**6 cancel**
- **DE** Mit „−“ oder Rechtsklick nimmst du eine Karte aus der Bestellung und bekommst {ref} % zurück. Wer schon läuft, bleibt.
- **EN** “−” or right click removes a card from your order and refunds {ref} %. Units already walking stay.

**7 tier**
- **DE** Stärkere Einheiten schaltest du stufenweise frei, je {tp} $.
- **EN** Unlock stronger units tier by tier, ${tp} each.
- Hinweis DE: Kaufe Stufe 2 frei. / EN: Unlock tier 2.

**8 fort**
- **DE** MG, Pak und Mörser stehen auf deinem Haus: je {fp} $, einmal, unzerstörbar. Erster Tipp zeigt die Reichweite, zweiter baut.
- **EN** MG, anti-tank gun and mortar sit on your house: ${fp} each, once, indestructible. The first tap shows the range, the second builds.
- Hinweis DE: Baue das MG. / EN: Build the MG.

**9 counter**
- **DE** {max} Plätze sind wenig: Stufe 1 bis 4 belegt 1, 3, 5, 7. Misch die Bestellung: Kugeln prallen an Panzern ab, Raketen knacken sie, Fläche räumt Gruppen.
- **EN** {max} places are few: tiers 1 to 4 take 1, 3, 5, 7. Mix your order: bullets bounce off tanks, rockets crack them, blast clears groups.

**10 end**
- **DE** Ab Minute {ot} verlieren beide Häuser {dr} % Leben je Sekunde. P pausiert. Viel Erfolg!
- **EN** From minute {ot} both houses lose {dr} % health per second. P pauses. Good luck!

## Offen
- Texte „Raketen knacken Panzer“ und „Fläche räumt Gruppen“ aus `tauziehen.md`, nicht im Spiel gemessen.
- Ob Tauziehen live geht, braucht Benes Ja; die Kachel ist nur im Testsystem sichtbar (`MODES` in `start.js`).
- Balance laut Paket noch offen; der Gegner-Ablauf ist ungetestet.
