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
- **Wellen:** was zusammen spawnt, ist eine Welle mit Nummer und eigener Strategie. Eine einzelne Einheit gehört zu keiner.
- **Obergrenze:** 80 lebende gekaufte Einheiten je Seite.
- **Lebenszeit:** keine. Zurückverkaufen gibt es nicht.
- **Tier-Sperre (Bene 27.12.2026):** Am Anfang sind nur Tier-I-Einheiten offen. Ein Commander-Punkt öffnet das nächste Tier (II, III, IV nacheinander, ohne Geld) oder hebt einen Typ um eine Stufe. Befehl `tierup`, `tierBuy` in `public/type-levels.js`, offenes Tier in `b.research[p].tr`, Prüfung `tierShut` in `public/rt-cards.js`. **La Familia:** Tier III (Búfalo, Matador, Halcón) hängt allein an der Forschung „Narco-Junta“, kein Punkt. `tierTop`: kein Punkt für ein Tier ohne Einheiten (La Familia bis II, Nunca Voltar bis III). Der Boss kommt weiter von selbst. Gesperrte Typen lassen sich nicht aufleveln. Leiste: Schloss auf jeder gesperrten Karte, goldener Knopf „Freischalten“ über dem nächsten Tier, sobald ein Punkt frei ist. Bot: erst alle Tiers, dann Stufen; kennt im neuen Classic jede offene Kampfeinheit (`fillWeights`). Von der KI gewählt: kein Geldpreis, erster Punkt schon bei 0,5 Mio. $, Sanitäts- und Spawn-LKW bleiben Tier II, Aussehen.
- **Commander-Level (Bene 26.12.2026):** Regeln in `public/type-levels.js`, Werte in `public/xp.js`. Ersetzt die XP je Einheitentyp.
  - Alle Einheiten eines Spielers sammeln in einen Topf (`b.cxp`): voller Grundpreis jeder zerstörten Einheit oder Stellung, 25 % vom Wert jeder eigenen verlorenen Einheit, 10 % vom Geld der Schmuggler und Erpresser. 1 XP = 100 $. Abschüsse von Stellungen und Taktiken zählen nicht.
  - Commander-Stufen 2 bis 8 bei 0,5 / 2,3 / 4,2 / 6,4 / 9 / 12 / 15,5 Mio. $ Wert. Jede bringt einen Punkt. Leveln soll bewusst spät kommen.
  - Ein Punkt hebt einen Einheitentyp um eine Stufe (Befehl `lvup`), Stufe III erst ab Commander-Stufe 5. Preis: II 30.000 $ + 4 × Einheitenpreis, III 60.000 $ + 8 ×, je weiterem schon aufgewerteten Typ 25 % teurer.
  - Danach kostet die Einheit 15 % (II) oder 30 % (III) mehr. Alle lebenden Einheiten des Typs steigen sofort auf, ohne Heilung; neue erscheinen auf der Stufe.
  - Wirkung je Stufe: +20 % Leben, +20 % Schaden, +10 % Tempo. Boss, Sanitäts-, Radar- und Spawn-LKW haben keine Stufen.
  - Name: nur eine Einheit mit 5 eigenen Abschüssen, ohne Bonus. Der goldene Stern steht für Stufe III des Typs.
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
- **Punkteziel (Bene 27.12.2026):** 10.000 statt 4.000 (`HOUSE.targetAlt`); das Zeitlimit bleibt.
- **Mengen-Skala (26.12.2026):** Umschalt über einer Karte, Maus oder Mausrad, Loslassen legt bis zu 50 in die Warteschlange (Grenze `SQUAD.queue` 50, vorher 30); Leertaste spawnt die ganze Warteschlange.
- **Sandsäcke/HESCO ziehen:** die Reihe zeigt sich als Vorschau und wird beim Loslassen gebaut (Esc oder Rechtsklick verwirft).

## Gehört nicht dazu
Dauerbestellung, Sofortbefehl (Strg + Klick), Ranked, 2 gegen 2, Tutorial, Nachschubkosten.


## Entscheidungen
Bene (25.12.2026): Name, Einzelpreis statt Dauerbestellung, Preise durch 10, keine Lebenszeit, Level und XP anzeigen, 80 Einheiten je Seite, 20-Sekunden-Takt nur noch als Punkte-Intervall (weiter im Scoreboard).

Bene (26.12.2026): Warteschlange mit gelbem Spawn-Knopf, Strg + Klick spawnt sofort, Spawn-Linie am Boden statt Pfeil, immer zentriert auf der Linie und gleichmäßig über ihre ganze Breite verteilt.

Von der KI gewählt: Mindestbreite 504; Bezahlung erst beim Spawnen; Tunnelausgang geht vor; Aufrunden bei Chips und Schrott; 30 Punkte je Trupp; Aufstellung; wegfallende Lagekarten; Bot kauft alle 20 s einen Trupp; keine Statistik; XP-Schwellen (5- und 15-facher Preis), 1 XP = 100 $, Aufpreis 15 und 30 %.

## Krasny Vektor: Einkommen (Bene, 26.12.2026)

Nur im neuen Classic: Bohrturm Stufe 6 = 45 und Stufe 7 = 60 Öl/s (sonst 50 und 80), 100 $ je Öl (sonst 500; bis 26.12.2026 250 $), Bohrturm Stufe 1 bis 7 für 50k / 60k / 100k / 180k / 320k / 500k / 600k (`RT.altOilCost`, Bene 26.12.2026; andere Fraktionen unverändert), Grundeinkommen 500 $/s, das trotz `noIncome` zählt. Arbeiter bringen weiter nur Öl. Werte: `RT.altOilRate`, `RT.altOilSell`, `RT.altIncome`; Anzeigen lesen `oilRatesOf` und `oilSellOf`. Grund: Krasny verdiente nach 30 Minuten vier- bis neunmal so viel wie die anderen.

## Artillerie: Schaden der Ausbaustufen (Bene, 26.12.2026)

Nur im neuen Classic: Stufe 2 = 200 Schaden, Stufe 3 = 350 (sonst 144 und 174). Stufe 1 bleibt bei 120, Leben, Reichweite, Feuerrate und Preise bleiben gleich. Der äußere Splash macht weiter ein Viertel davon. Werte: `FORT_STATS_ALT` in `sim.js`, erkannt an `spot` in der Forschung des Spielers.

## Preise für Stellungen und Taktikschläge (Bene, 26.12.2026)
Nur im neuen Classic (`ALT_PRICE` in `rt-cards.js`, gelesen über `priceIn(key, alt)`): MG-Nest 50k, Panzerabwehr 50k, Artillerie 75k, Sammellager 25k, Stacheldraht 5k, Luftschlag 100k, EMP 50k, Gunship 500k (weiter +50 % je Einsatz), Atombombe unverändert 1 Mio. Ausbau auf II / III (`FORT_UP_ALT` in `rt.js`): MG 45k / 50k, Panzerabwehr 37k / 50k, Artillerie 38k / 75k. Auf Dächern gelten dieselben Preise. `paid` hält den bezahlten Preis für die Erstattung.

## Infofenster für Geld, Öl und Minimap, K.-o.-Sieg (Bene 27.12.2026)

- Maus über der Geldanzeige: Herkunft der Einnahmen, insgesamt eingenommen und ausgegeben. Maus über dem Ölstand oder dem eigenen Bohrturm: Turmstufe, Vorrat, Förderung, Verbrauch nach Fahrzeugen. Maus über der Minimap: Einheiten auf dem Feld, Häuser beider Seiten, gespawnte Einheiten.
- Mikrochip-Preise stehen nur noch auf der Karte, nicht im Infofenster.
- Verkaufte Chips und Geld aus Kisten und Lagekarten zählen als eingenommen (`ledger.js`), „ausgegeben“ in der Statistik stimmt damit.
- K.O.: alle Häuser länger als 90 s ohne Unterbrechung = Sieg, Uhr blinkt unter der Punkteanzeige, 1000 Punkte Kampfkraft Bonus.
