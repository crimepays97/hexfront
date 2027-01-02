# Spielmodus „Classic Alternativ“: Einheiten und Trupps direkt kaufen (Datei: docs/features/classic-alternativ.md)

Stufe: Gross (Probe). Nur im Testsystem, gegen den Bot oder mit eingeladenem Freund. Für live braucht es das Ja von Bene und Ben.

## Zweck
Probieren, wie sich Classic ohne Dauerbestellung spielt: Jede Einheit wird einzeln bezahlt, erscheint genau einmal und bleibt, bis sie fällt. Der Spieler bestimmt Zeitpunkt und Aufstellung selbst. Überleben lohnt sich (Grundlage für Level und XP).

## Werte
Regeln in `public/squad.js`.

- **Preis:** ein Fünftel des Classic-Preises (Bene 26.12.2026, vorher ein Zehntel), für Dollar, Mikrochips und Schrott (aufgerundet, nie 0). Befestigungen, Taktikschläge, Gebäude, Arbeiter, Forschung kosten wie in Classic.
- **Warteschlange:** Klick auf eine Karte legt eine Einheit hinein, Rechtsklick nimmt sie heraus, Shift: fünf. Ab der ersten Einheit kommt oben aus dem Menü der gelbe Knopf „Spawn“ (auch Enter). Bezahlt wird erst beim Spawnen. Höchstens 30 Aufstellpunkte (Tier I–IV: 1, 3, 5, 7), dazu die Boni aus Classic.
- **Sofort:** Strg + Klick auf eine Karte spawnt die Einheit sofort, an der Warteschlange vorbei.
- **Spawn-Linie:** liegt flach auf der Übertretungslinie der eigenen Basis und ersetzt den Spawn-Pfeil. Linie ziehen: verschieben. Ein Ende ziehen: breiter oder schmaler, mindestens 504 breit. Klick in den eigenen Randstreifen: Linie dorthin. Marken zeigen, wo die Wartenden stehen werden.
- **Startkapital:** 100.000 $ (Bene 26.12.2026, vorher 50.000; andere Modi 250.000 $).
- **Bestellung speichern** (bis 26.12.2026 „Auto-Nachbestellen“): Häkchen rechts im Bestellmenü; nach dem Spawn steht dieselbe Formation wieder in der Warteschlange.
- **Forschung:** Symbol an der vorderen Ecke der Hauptgebäude-Umrandung öffnet den Forschungsbaum.
- **Aussehen der Stufen II und III (Bene 26.12.2026):** jede Einheit mit XP. Infanterie: `public/model-level.js` (Tarnung, Maske, Panzerung, Kopf je Fraktion; Sturmsoldat III hat ein eigenes Gewehr). Fahrzeuge und Luft: `public/model-level-veh.js` (Tarnlack als Shader-Zusatz, Anbauteile werden auf die abgetastete Oberfläche gesetzt; `KIT` je Einheit). Der Skin trägt `~2`/`~3` (`skinOf`, aus `u.xl`). Der Moment des Aufstiegs: `public/level-fx.js`. Wiki-Bilder: `WIKI=1 node tools/faction-scenes/cards.mjs <url> <ordner> ak-2,ak-3`. Ansehen: `gallery.html?k=ak,ak~2,ak~3&bare=1`, im Match `node tools/level-check.mjs`. Im Wiki heißen die Stufen der Einheiten I, II und goldener Stern, die der Stellungen weiter „Stufe 1“ bis „Stufe 3“. Gestaltung von der KI.
- **Aufstellung:** gleichmäßig über die ganze Linie verteilt und um ihre Mitte zentriert: eine Einheit in der Mitte, bei dreien die äußeren ganz an den Enden. Die Breite bestimmt, wie viele in eine Reihe passen (Mindestabstand 84). Fahrzeuge stehen vorn, dann die Schützen nach Reichweite, Flugzeuge hinten.
- **Tunnelausgang (Nunca Voltar):** ist ein großer Ausgang als Spawn-Punkt gewählt, kommen die Einheiten dort heraus.
- **Wellen:** was zusammen spawnt, ist eine Welle mit Nummer und eigener Strategie. Auch eine einzelne Einheit ist eine Welle (Bene 01.01.2027). Zeigen auf ihr Symbol oder Drücken hebt alle ihre Einheiten im Feld hervor. Umschalt + Klick auf ihr Symbol legt sie so, wie sie bestellt war, nochmal in die Warteschlange (`waveOrder`, 28.12.2026); Strg + Klick nimmt sie zur Auswahl dazu.
- **Obergrenze:** 80 lebende gekaufte Einheiten je Seite.
- **Lebenszeit:** keine. Zurückverkaufen gibt es nicht.
- **Tier-Sperre (Bene 27.12.2026):** Am Anfang sind nur Tier-I-Einheiten offen. Tier II, III, IV kosten nacheinander 150.000 / 350.000 / 700.000 $, nur Geld, ohne Punkt und ohne Commander-Stufe (Bene 28.12.2026, V721). Punkte heben nur Einheitentypen. Befehl `tierup`, `tierBuy` in `public/type-levels.js`, offenes Tier in `b.research[p].tr`, Prüfung `tierShut` in `public/rt-cards.js`. **La Familia:** Tier III (Búfalo, Matador, Halcón) hängt allein an der Forschung „Narco-Junta“, kein Punkt. `tierTop`: kein Punkt für ein Tier ohne Einheiten (La Familia bis II, Nunca Voltar bis III). Der Boss kommt weiter von selbst. Gesperrte Typen lassen sich nicht aufleveln. Leiste: Schloss auf jeder gesperrten Karte, goldener Knopf „Freischalten“ über dem nächsten Tier, sobald ein Punkt frei ist. Bot: erst alle Tiers, dann Stufen; kennt im neuen Classic jede offene Kampfeinheit (`fillWeights`). Von der KI gewählt: kein Geldpreis, erster Punkt schon bei 0,5 Mio. $, Sanitäts- und Spawn-LKW bleiben Tier II, Aussehen.
- **Commander-Level (Bene 26.12.2026):** Regeln in `public/type-levels.js`, Werte in `public/xp.js`. Ersetzt die XP je Einheitentyp.
  - Alle Einheiten eines Spielers sammeln in einen Topf (`b.cxp`): voller Grundpreis jeder zerstörten Einheit oder Stellung, 25 % vom Wert jeder eigenen verlorenen Einheit, 10 % vom Geld der Schmuggler und Erpresser, 50 XP je eingenommenem Haus und 1.000 XP für den Platz (`XP.house`, `XP.plaza`, Bene 28.12.2026). 1 XP = 100 $. Abschüsse von Stellungen und Taktiken zählen nicht.
  - Commander-Stufen 2 bis 8 bei 0,5 / 1,7 / 3,2 / 5,1 / 7,4 / 10,2 / 13,5 Mio. $ Wert (Bene 29.12.2026: nach Stufe 2 flacher, Zahlen von der KI). Jede bringt einen Punkt. Leveln soll bewusst spät kommen.
  - Ein Punkt hebt einen Einheitentyp um eine Stufe (Befehl `lvup`), Stufe III erst ab Commander-Stufe 3 (Bene 29.12.2026, vorher 5). Preis: II 30.000 $ + 4 × Einheitenpreis, III 60.000 $ + 8 ×, je weiterem schon aufgewerteten Typ 25 % teurer.
  - Danach kostet die Einheit 15 % (II) oder 30 % (III) mehr. Alle lebenden Einheiten des Typs steigen sofort auf, ohne Heilung; neue erscheinen auf der Stufe.
  - Wirkung je Stufe: +20 % Leben, +20 % Schaden, +10 % Tempo. Boss, Sanitäts-, Radar- und Spawn-LKW haben keine Stufen.
  - Keine Namen nach Abschüssen mehr (Bene, 29.12.2026). Der goldene Stern steht für Stufe III des Typs.
  - Anzeige: Wappen beider Spieler neben dem Punktestand (`public/commander-ui.js`: Profilbild oder Kämpfer der Fraktion, Rand = XP, Zahl = Stufe, Sterne = eigene freie Punkte). Aufgelevelt wird nur im Einheitenmenü: goldener Pfeil auf der Karte, beim Überfahren Preis und Knopf (`levelMark` in `public/hotbar.js`). Der Bot kauft Stufen ebenfalls.
- **Lagekarten:** Umrüsten, Doppelte Welle, Vorposten, Schwarzmarkt und Letzter Mann entfallen (sie brauchen Dauerbestellung oder Lebenszeit). Bei nur sieben Karten kann eine zweimal kommen.
- **Statistik:** Partien zählen nicht in Statistik und Rangliste.

## Spielertext
Deutsch: „Wie Classic, aber Einheiten und Trupps direkt kaufen und setzen“. Englisch: „Like Classic, but buy and place units and squads directly“.

## Ablauf
Wie Classic (Fraktion, Taktikschläge, Häuser, Kisten, Lagekarten, Akte). Der 20-Sekunden-Takt bleibt als Intervall für das Punktezählen und steht weiter im Scoreboard; Einheiten bringt er keine mehr. Befestigungen, Sandsäcke und HESCO: docs/features/stellungssystem.md.

## Sieg
Wie Classic.
- **Langes Feld (25./26.12.2026):** 22.800 statt 11.400 lang und 6.076 statt 5.064 breit (`RT.hAlt`, +20 %); die Stadt nimmt denselben Anteil des Weges ein und ist davon noch einmal 32 % länger (`RT.wAlt`, `RT.altTown`, 552 Häuser samt Ständen). MG-Nester behalten ihren Anteil des Weges.
- **Kürzerer Weg (Bene 27.12.2026):** Feld 20.400 statt 22.800 lang. An beiden Enden fallen 1.200 weg, der Weg vom Feldrand zur Stadt ist damit rund 15 % kürzer (6.461 statt 7.661). Stadt, Platz und Häuser sind gleich, die MG-Nester behalten ihren Abstand zur Stadt (`RT.nestAlt`). Karte: `public/maps/classic-v2.js`.
- **Punkteziel (Bene 27.12.2026):** 10.000 statt 4.000 (`HOUSE.targetAlt`); das Zeitlimit ist seit 01.01.2027 weg.
- **Mengen-Skala (26.12.2026):** Umschalt über einer Karte, Maus oder Mausrad, Loslassen legt bis zu 50 in die Warteschlange (Grenze `SQUAD.queue` 50, vorher 30); Leertaste spawnt die ganze Warteschlange.
- **Sandsäcke/HESCO ziehen:** die Reihe zeigt sich als Vorschau und wird beim Loslassen gebaut (Esc oder Rechtsklick verwirft).

## Gehört nicht dazu
Dauerbestellung, Sofortbefehl (Strg + Klick), Ranked, 2 gegen 2, Tutorial, Nachschubkosten.


## Entscheidungen
Bene (25.12.2026): Name, Einzelpreis statt Dauerbestellung, Preise durch 10, keine Lebenszeit, Level und XP anzeigen, 80 Einheiten je Seite, 20-Sekunden-Takt nur noch als Punkte-Intervall (weiter im Scoreboard).

Bene (26.12.2026): Warteschlange mit gelbem Spawn-Knopf, Strg + Klick spawnt sofort, Spawn-Linie am Boden statt Pfeil, immer zentriert auf der Linie und gleichmäßig über ihre ganze Breite verteilt.

Von der KI gewählt: Mindestbreite 504; Bezahlung erst beim Spawnen; Tunnelausgang geht vor; Aufrunden bei Chips und Schrott; 30 Punkte je Trupp; Aufstellung; wegfallende Lagekarten; Bot kauft alle 20 s einen Trupp; keine Statistik; XP-Schwellen (5- und 15-facher Preis), 1 XP = 100 $, Aufpreis 15 und 30 %.

## Krasny Vektor: Einkommen (Bene, 26.12.2026)

Nur im neuen Classic: Bohrturm Stufe 6 = 45 und Stufe 7 = 60 Öl/s (sonst 50 und 80), 100 $ je Öl (sonst 500; bis 26.12.2026 250 $), Bohrturm Stufe 1 bis 7 für 50k / 60k / 100k / 180k / 320k / 500k / 600k (`RT.altOilCost`, Bene 26.12.2026; andere Fraktionen: Bau seit V733 100k statt 250k, Ausbau unverändert, `RT.altOilCost.all`; Satellitenstation 200k statt 500k, `RT.altBuildCost`; Bene 29.12.2026), Grundeinkommen 1.000 $/s, das trotz `noIncome` zählt (seit V836 für jede Fraktion gleich, Bene 02.01.2027). Arbeiter bringen weiter nur Öl. Werte: `RT.altOilRate`, `RT.altOilSell`, `RT.altIncome`; Anzeigen lesen `oilRatesOf` und `oilSellOf`. Grund: Krasny verdiente nach 30 Minuten vier- bis neunmal so viel wie die anderen.

## Artillerie: Schaden der Ausbaustufen (Bene, 26.12.2026)

Nur im neuen Classic: Stufe 2 = 250 Schaden, Stufe 3 = 500 (Bene 29.12.2026, vorher 200 und 350) (sonst 144 und 174). Stufe 1 bleibt bei 120, Leben, Reichweite, Feuerrate und Preise bleiben gleich. Der äußere Splash macht weiter ein Viertel davon. Werte: `FORT_STATS_ALT` in `sim.js`, erkannt an `spot` in der Forschung des Spielers.

## Preise für Stellungen und Taktikschläge (Bene, 26.12.2026)
Nur im neuen Classic (`ALT_PRICE` in `rt-cards.js`, gelesen über `priceIn(key, alt)`): MG-Nest 50k, Panzerabwehr 50k, Artillerie 75k, Sammellager 25k, Stacheldraht 5k, Luftschlag 100k, EMP 50k, Gunship 500k (weiter +50 % je Einsatz), Atombombe unverändert 1 Mio. Ausbau auf II / III (`FORT_UP_ALT` in `rt.js`): MG 45k / 50k, Panzerabwehr 37k / 50k, Artillerie 38k / 75k. Auf Dächern gelten dieselben Preise. `paid` hält den bezahlten Preis für die Erstattung.

## Infofenster für Geld, Öl und Minimap, K.-o.-Sieg (Bene 27.12.2026)

- Maus über der Geldanzeige: Herkunft der Einnahmen, insgesamt eingenommen und ausgegeben. Maus über dem Ölstand oder dem eigenen Bohrturm: Turmstufe, Vorrat, Förderung, Verbrauch nach Fahrzeugen. Maus über der Minimap: Einheiten auf dem Feld, Häuser beider Seiten, gespawnte Einheiten.
- Mikrochip-Preise stehen nur noch auf der Karte, nicht im Infofenster.
- Verkaufte Chips und Geld aus Kisten und Lagekarten zählen als eingenommen (`ledger.js`), „ausgegeben“ in der Statistik stimmt damit.
- K.O.: alle Häuser länger als 90 s ohne Unterbrechung = Sieg, Uhr blinkt unter der Punkteanzeige, 1000 Punkte Kampfkraft Bonus.

## 14 neue Lagekarten und Lageanalyse (27.12.2026)

- Bene: „bau auch die neuen karten ein … ein System …, das die Spielsituation analysiert und z.B. feststellt, dass ein Spieler weit zurück liegt, und so die Drop Rate für die Karten zum Aufholen erhöhen. ziel ist, dass die karten allgemein auch in situationen oder punkten im spiel droppen, an dem sie einen Sinn machen.“
- **Ziehung** (`public/sit-look.js`, `drawAlt` in `situation.js`): zwei Karten sehen beide Seiten, die dritte („Für deine Lage“) ist die eigene. Jede Karte hat ein Gewicht aus der Lage; 0 = könnte nichts bewirken, kommt nicht.
- **Rückstand** = 45 % Punkte, 35 % Häuser, 30 % Armeewert (`LOOK`). Ab 0,15 werden Aufholkarten häufiger, ab 0,35 ist die eigene Karte sicher eine (Einberufung, Leihgabe, Blutrache, Sprengfalle). Aufholkarten liegen nie auf den gemeinsamen Plätzen, sonst hätte auch der Führende etwas davon.
- **Zeitpunkt** (`SIT.window`): 2:30–4:00, 6:40–8:40, 11:40–14:20. Innerhalb des Fensters sofort, wenn eine Seite weit zurückliegt, ein K.O.-Timer läuft oder 75 s kein Haus den Besitzer wechselt; sonst am Ende des Fensters.
- **Karten** (Zahlen in `SIT.cards`): Chefsache, Sprengfalle, Einberufung, Panzerkeil, Wette, Stadtsteuer, Pipeline-Klau, Panzerknacker, Adlerauge, Katakomben, Leihgabe, Trommelfeuer, Platzkönig, Blutrache.
- Von der KI gewählt: alle Zahlen und Gewichte; Leihgabe = 1 Mastodon / 1 Lobster / 2 Matador / 3 Planierpanzer, ohne Ölverbrauch, bringt weder XP noch Kopfgeld, Bergung oder Schrott; Katakomben: das Haus richtet sich nach der Höhe der Spawn-Linie; Trommelfeuer und Platzkönig wirken für beide Seiten.
- Die alte Ziehung (`draw`, drei gemeinsame Karten zu festen Zeiten) gilt nur noch im alten Classic. Tests: `test/lagekarten-neu.test.ts`.
- Kopfzeile des Infofensters bleibt immer stehen, ohne Inhalt ist sie leer (Bene 27.12.2026).

## Infofenster: Karten, Boni, Gebäude (27.12.2026)

- Die Kopfzeile bleibt immer stehen, ohne Wort, solange nichts gezeigt wird.
- Karte auf dem Tisch oder Bonus am Rand unter der Maus: `sit-info.js` (Bild, Besitzer, Satz aus Sicht des Spielers, laufende Werte). Was unter der Maus liegt, sagt `sitHover` in `situation-ui.js`.
- Gebäude haben ein drehendes 3D-Modell (`site-model.js`), Texte und Zahlen für Wiki und Vorführraum stehen in `site-info.js`. Im Wiki hat jede Fraktion den Block „Gebäude“, „Für alle“ den Block „Häuser der Stadt“.
- Beschreibungen zeigt das Fenster nur noch bei Draht, Sandsäcken, HESCO, Sammellager, Tunnel und Tunnelausgang (`EXPLAIN` in `unit-stats.js`), dazu bei Schlägen und Strategien. Stellungen zeigen keine Werte des Ausbaus, Strategien weder Taste noch „Aktiv“.
- Das Bild der Atombombe kommt aus `hero-defs3.js` (`tacNuke`, `wideNuke`) und nutzt die Wolke des Spiels.

## Timer, Punktetafel, Spielerbilder (27.12.2026)

- Der Timer der Versorgungskiste hängt als Plakette unter der Punktetafel (`dropPanel` in `probe-ui.js`, Stil `#scorebox #dropCard` in `console.css`): Zeit, ab der Ankündigung Bild und Inhalt, Rand in der Farbe dessen, der sie erobert.
- Maus über Timer, Punktetafel oder Spielerbild füllt das Infofenster (`match-info.js`). Bilanz, Form, Rang, Lieblingsfraktion und direkter Vergleich kommen beim Start vom Server (`cards` in `stats.ts`, `readCards` in `game-room.ts`). Spiele im neuen Classic zählt die Statistik bisher nicht mit (`settle`).

## Commander-Aufstieg (Bene 28.12.2026)

- Ereignis `cmd` der eigenen Seite: Fenster `promo.js` (Bild, neue Stufe, freie Punkte, 4 s, nicht anklickbar) und Fanfare `uiSnd('promo')`; ersetzt die frühere Textmeldung. Gestaltung und Klang von der KI gewählt.

## Haltebefehl und Erobern (Bene 27.12. und 28.12.2026)

- Modi 4 und 5 (`TAC.HOLD`, `TAC.TAKE`, `tacAlt` in `tactics.js`), Tasten 4 und 5, nur im neuen Classic, für die Auswahl und für neue Einheiten.
- Haltebefehl: steht, schießt auf Ziele in Reichweite. Der erste Treffer nach dem Befehl (`u.hat`) beendet ihn, danach neutral. Fahrzeuge (auch Hubschrauber) verbrauchen unter dem Befehl halb so viel Öl (`RT.holdFuel`, Bene 29.12.2026, V732).
- Erobern (V714, ersetzt „Zentrum einnehmen“; Blatt `erobern-714.md`): Der Spieler wählt ein Ziel im Feld oder auf der Minikarte (`goal-pick.js`), die Regeln stehen in `conquer.js` und `goalStep` in `sim.js`, der Weg in `cityWayTo` (`city.js`, ein Wegfeld je Ziel). Unterwegs wird geschossen, aber nicht verfolgt. Ist das Ziel eingenommen, ist die Einheit wieder Neutral.
- Von der KI gewählt: Schießen beim Halten, Neutral nach dem Treffer, Abstände der Plätze. Geprüfte unangenehme Fälle: Treffer kurz vor dem Befehl beendet ihn nicht; nicht getroffene Nachbarn halten weiter; Panzer und Soldaten bekommen getrennte Plätze (`test/strategie-halten-zentrum.test.ts`).
- Modi 6 und 7 (V716, Blatt `strategien-716.md`): Defensivhaltung (`GUARD`, nur Infanterie), Rückzug (`FLEE`).

## Fraktion des Bots, Hausbesitzer in der Analyse (Bene 27.12.2026)

- Gegen einen Bot (1 gegen 1) steht auf der Fraktionswahl die Zeile „Bot spielt“: Zufall oder eine Fraktion (Nachricht `botfaction`, `botFac` im Raum). Gilt bis zur eigenen Wahl und bleibt bei „Nochmal spielen“. Test `node test/rt-bot-faction.mjs`.
- Die Analyseansicht färbt jedes Haus nach dem echten Halter in diesem Moment, auch im Nebel (`owned()` in `city3d.js`). Die Flaggen der normalen Ansicht bleiben unter dem Nebel.

## Lagekarten im Wiki (Bene 27.12.2026)

- Eigene Seite „Lagekarten“ (`sit-wiki.js`, Seite `cards` in `units-menu.js`) mit Kachel auf der Startseite und Reiter, Aufbau wie „Für alle“: Kopf, Eckdaten der Ziehung, vier Gruppen, je Karte Bild, Name, Wirkung, Dauer, wem sie nützt und die Symbole aus dem Match.
- Gezeigt wird, was der neue Classic zieht (19 Karten); was dort fehlt, steht in `NOT_ALT` (`situation.js`).
- **Entfernt (Bene 27.12.2026, nicht wieder einbauen):** Austausch und Leuchtraketen ganz, Dachkommando und Funkstille aus dem neuen Classic; die beiden gibt es nur noch in „Endless Spawn 20s“.
- Texte und Zahlen kommen aus `SIT` und `situation-ui.js`. Eine neue Karte gehört in eine Gruppe in `SIT_GROUPS` (Test `test/sit-wiki.test.ts`). Gruppen von der KI gewählt.

## Splash, Angriffstempo, Platz-Anzeige (Bene 27.12.2026)

- **Splash ist immer 50 % des direkten Treffers**, für jede Waffe (`SPLASH`, `splashOf`, `directHit` in `sim.js`; nur `b.alt`). Den vollen Schaden bekommt genau eine Einheit: das Ziel, bei Wurf, Bombe und Rakete die nächste im Kern des Einschlags, ohne Kern nur, wen das Geschoss berührt. Alle anderen im Radius bekommen die Hälfte, gleich weit außen. Gilt auch für Luftschlag, Gunship und Trommelfeuer. Lesart der KI: Atombombe, Verstrahlung, Molotow-Feuer, Sprengfallen und Wracks haben keinen direkten Treffer und bleiben. Häuser nehmen Schaden wie bisher.
- Die Forschung „Thermobarische Ladung“ bringt damit nur noch Radius +30 (vorher auch Splash 50 → 80 %). Duell-Simulator und Vorführraum rechnen weiter mit den alten Regeln.
- Infofenster und Wiki nennen bei Fläche nur noch den Radius.
- **Strategie Angriff: +10 % Tempo** (`ATTACK_SPEED`, `tacRush` in `tactics.js`), auch auf dem Marsch; steht bei der Strategie und an der Einheit.
- **Platz:** Wem er gehört, der hat an der Seite ein Bild davon (`square` in `BOONS`, `img/sit/square.webp`, Ausschnitt aus `aegis20`), mit Einkommensbonus und Balken für die Sperrzeit; der Gegner sieht es rechts.
- Geprüfte unangenehme Fälle: Schuss trifft niemanden direkt (alle 50 %), zwei Einheiten im Kern (nur die nächste voll), alter Modus unverändert (`test/splash-halb.test.ts`).
- **Strategie „Stadtkontrolle“ entfernt** (Bene 27.12.2026; nicht wieder einbauen): `stratsOf`/`stratOk` in `tactics.js` nennen die wählbaren Strategien in der Reihenfolge der Tasten, im neuen Classic 1 Neutral, 2 Angriff, 3 Defensivposition, 4 Haltebefehl, 5 Zentrum. Der alte Modus behält sie.
- Karten und Boni an den Seiten 120 statt 150 px breit, Schrift und Symbole im selben Maß.

## Lagekarten in der Bildschirmmitte, neutrale Häuser (Bene, 28.12.2026)

- Die Karten zur Wahl und die beiden aufgedeckten stehen mitten im freien Bild zwischen Punktetafel und Leisten (`midTop` in `situation-ui.js`, Stil `.sk-mid` und `.sk-call` in `console.css`).
- Das Spiel steht für beide still (`b.hold`, `sitHold` in `situation.js`): 15 Sekunden Wahl, auch wenn beide früher fertig sind, dann 5 Sekunden beide Karten mit Namen und Wirkung. Die Karten wirken ab dem ersten Schritt danach.
- Technik: `b.tick` bleibt stehen, `b.held` zählt weiter. `sitNow(b)` ist die Zeit der Server-Uhr; Befehle, Kopien, Speicherstände und das Ende rechnen damit. So verschiebt sich kein Timer im Spiel.
- Das Tempo steht als Eintrag `speed` im Protokoll (nur der Server schreibt ihn), damit es bei 2x und 3x echte Sekunden bleiben.
- Von der KI gewählt: Fehlt eine Wahl, wartet das Spiel bis zu 15 weitere Sekunden, dann gilt die mittlere Karte. Andere Befehle sind gesperrt.
- Solange das Spiel stillsteht, liegt `#sitveil` über allem dahinter: unscharf und dunkel, 0,2 Sekunden Übergang (Bene, 28.12.2026).
- Geprüfte Fälle (`test/lagekarten-pause.test.ts`): ein Spieler wählt nicht; eine Wahl kommt verspätet im anderen Browser an; dreifaches Tempo.
- Von der KI gewählt: Überschrift mit Sekunden, goldener Rand, Rufton, Uhrticken; die letzten 5 Sekunden ohne Wahl rot und lauter. Bei reduzierter Bewegung pulsiert nichts.
- Der Häuserbalken zeigt die Häuser, die niemandem gehören, als grauen Teil in der Mitte (`scHBNone` in `console.js`), mit Zahl ab 8 % Breite.

## Neue Einheitenwerte (Bene, 28.12.2026)

- Ochotnik und Scharfschütze: 100 Schaden pro Schuss (`GUN_ALT` in `sim.js`). Scorcher: 250 Leben (`HP_ALT`).
- Preise (`ALT_UNIT` in `rt-cards.js`): Ochotnik 35k, Scorcher 40k, Tigr 80k, Rekruten-Trupp 15k.
- Ochotnik Tier I, Scorcher Tier II (`TIER_ALT`, gelesen über `tierIn(key, alt)`). Durchbruchspunkte und Plätze am Spawn-LKW folgen dem neuen Tier (`u.tier`).

## Werte vom 29.12.2026 (Bene, V731)
Nur im neuen Classic. Preise (`ALT_UNIT`): Sturmsoldat 10k (vorher 12k), Rekruten-Trupp 10k (15k), Elitesoldat 40k (50k), Javelin 40k (50k). Leben (`HP_ALT`): Tigr 600 (400), Elitesoldat 220 (180), Vostok-7 800 (900). Mikrochips, Schaden und alle anderen Modi unverändert.
Dazu am selben Tag: Ochotnik 30k (35k), Scharfschütze 30k (40k), Molotow-Werfer 15k (20k), Guerillero 10k (15k), Narco-Pickup 700 Leben (750), Scorcher 7,5 Schaden alle 0,1 s (5; `GUN_ALT.flame`).

## Feldlimit: 100 Punkte nach Tier (Bene, 29.12.2026, V731; ersetzt „80 Einheiten je Seite“)
Jede lebende Einheit belegt Punkte nach ihrem Tier im neuen Classic: I 1, II 3, III 5, IV 7 (`SQUAD.cap`, `fieldCount`, `fieldPoints` in `rt.js`). Die Warteschlange fasst weiter 50 Punkte und rechnet jetzt mit denselben Tiers. Von der KI gewählt: Jeder Rekrut zählt einzeln, ein Trupp belegt also 2 Punkte (mit Wehrpflicht 3); Geschenke und Leihfahrzeuge der Lagekarten zählen wie bisher mit.
Geprüfte Fälle (`test/classic-alternativ.test.ts`): bei 98 Punkten passt kein Tier II mehr, aber noch zwei Einheiten Tier I; was erst im nächsten Schritt erscheint, zählt schon; Ochotnik und Scorcher zählen nach ihrem neuen Tier.

## XP und Kartellboss (Bene, 29.12.2026, V731)
- Alles, was XP bringt, zählt 10 % mehr (`XP.gain`, in `gain` in `type-levels.js`).
- Der Boss im Versteck gibt im neuen Classic +15 % Commander-XP (`BOSS.xp`) statt +15 % Feuerrate; beide Faktoren multiplizieren sich. Die +20 % Einkommen bleiben. Die anderen Modi kennen keine XP und behalten die Feuerrate.

## Kein Punktebonus für viele Häuser (Bene, 01.01.2027)

**Einkommen (Bene, 01.01.2027):** Wer über die Hälfte aller Häuser hält, bekommt +10 % Einkommen (vorher auf Karten ohne Stadtplatz: wer mehr hält als der Gegner). Der Stadtplatz gibt auf Karten, die einen haben, seine +10 % weiter; wer beides hat, bekommt +20 % (Addieren von der KI gewählt).

**Kein Zeitlimit mehr (Bene, 01.01.2027):** Die Uhr zählt hoch. Eine Partie endet nur durch das Punkteziel, K.O. oder Aufgabe; der Gleichstand nach 30 Minuten entfällt. Die Nacht bleibt ab Minute 21 stehen. Strategie-Befehle: über 30 Minuten hinaus anteilig mehr (`TAC_PER_GAME`, höchstens dreifach, von der KI gewählt). Test `test/rt.test.ts`.

Häuser zahlen immer ihren einfachen Wert; × 1,1 ab 50 % und × 1,2 ab 80 % der Häuser (Ben, 17.12.2026) gelten hier nicht mehr. Lagekarten wie „Alles auf Rot“ wirken weiter. Folge: Der Führende braucht länger bis zum Ziel, Aufholen wird leichter. Geprüft in `test/houses.test.ts`: 45 %, 60 % und 100 % der Häuser.

## Reichweiten in Metern und Sicht (Bene, 01.01.2027)

10 m Macheten-Biker · 20 m Tunnelgräber · 25 m Hoodlum, Erpresser, Schmuggler, Kartellboss, Molotow-Werfer · 30 m Sturmsoldat, Rekruten, Grenadier, Guerillero · 35 m HUM-R, Technical, Tigr, Narco-Pickup, Sicario, Berittener Guerillero, Panzerfaust, RPG · 40 m Sanitäts-LKW · 50 m Mosquito, Kampfpanzer, Cobra, Búfalo, Matador, Halcón, BTR-97, Vostok-7, Panzerkarre, Planierpanzer, DIY-Helikopter, MG-Nest · 55 m Zar, Javelin (Bene 01.01.2027, vorher 35) · 60 m Lobster, Panzerabwehr, Flugabwehr · 65 m Mastodon · 90 m Heckenschütze · 100 m Scharfschütze, Ochotnik, Francotirador, Nordstar · 120 m DARIA-2, Babushka, Artillerie · 200 m K2-Volga.

Ausbaustufen behalten ihren Abstand zur Stufe 1 (MG 50 / 53 / 55 m, Panzerabwehr und Flugabwehr 60 / 63 / 66 m, Artillerie 120 / 124 / 128 m). Sicht und Nebel dazu: Abschnitt „Reichweiten in Metern“ in `CLAUDE.md`.
