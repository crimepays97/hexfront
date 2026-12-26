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
- **Auto-Nachbestellen:** Häkchen rechts im Bestellmenü; nach dem Spawn steht dieselbe Formation wieder in der Warteschlange.
- **Forschung:** Symbol an der vorderen Ecke der Hauptgebäude-Umrandung öffnet den Forschungsbaum.
- **Aussehen der Stufen II und III (Bene 26.12.2026):** jede Einheit mit XP. Infanterie: `public/model-level.js` (Tarnung, Maske, Panzerung, Kopf je Fraktion; Sturmsoldat III hat ein eigenes Gewehr). Fahrzeuge und Luft: `public/model-level-veh.js` (Tarnlack als Shader-Zusatz, Anbauteile werden auf die abgetastete Oberfläche gesetzt; `KIT` je Einheit). Der Skin trägt `~2`/`~3` (`skinOf`, aus `u.xl`). Der Moment des Aufstiegs: `public/level-fx.js`. Wiki-Bilder: `WIKI=1 node tools/faction-scenes/cards.mjs <url> <ordner> ak-2,ak-3`. Ansehen: `gallery.html?k=ak,ak~2,ak~3&bare=1`, im Match `node tools/level-check.mjs`. Im Wiki heißen die Stufen der Einheiten I, II und goldener Stern, die der Stellungen weiter „Stufe 1“ bis „Stufe 3“. Gestaltung von der KI.
- **Aufstellung:** gleichmäßig über die ganze Linie verteilt und um ihre Mitte zentriert: eine Einheit in der Mitte, bei dreien die äußeren ganz an den Enden. Die Breite bestimmt, wie viele in eine Reihe passen (Mindestabstand 84). Fahrzeuge stehen vorn, dann die Schützen nach Reichweite, Flugzeuge hinten.
- **Tunnelausgang (Nunca Voltar):** ist ein großer Ausgang als Spawn-Punkt gewählt, kommen die Einheiten dort heraus.
- **Wellen:** was zusammen spawnt, ist eine Welle mit Nummer und eigener Strategie. Eine einzelne Einheit gehört zu keiner.
- **Obergrenze:** 80 lebende gekaufte Einheiten je Seite.
- **Lebenszeit:** keine. Zurückverkaufen gibt es nicht.
- **Level und XP (Bene 26.12.2026): je Einheitentyp**, Regeln in `public/type-levels.js`, Werte in `public/xp.js`.
  - Alle Einheiten eines Typs sammeln XP für ihren Typ: der volle Grundpreis jeder zerstörten Einheit oder Stellung, dazu 25 % vom Wert jeder eigenen verlorenen Einheit. Schmuggler und Erpresser sammeln auch für das Geld, das sie bringen. 1 XP = 100 $. Abschüsse von Stellungen und Taktiken gehören keinem Typ.
  - Schwelle: 5-facher (II) und 15-facher (III) Einheitenpreis an XP-Wert. Sie bleibt für jeden Typ gleich.
  - Kauf (Befehl `lvup`): 5- und 10-facher Einheitenpreis, je weiterem schon aufgewerteten Typ 25 % teurer.
  - Danach kostet die Einheit 15 % (II) oder 30 % (III) mehr. Alle lebenden Einheiten des Typs steigen sofort auf, ohne Heilung; neue erscheinen auf der Stufe.
  - Wirkung je Stufe: +20 % Leben, +20 % Schaden, +10 % Tempo. Boss, Sanitäts- und Radarwagen haben keine Stufen.
  - Name: nur eine Einheit mit 5 eigenen Abschüssen, ohne Bonus. Der goldene Stern steht für Stufe III des Typs.
  - Anzeige: XP-Balken in jeder Einheitenkarte; ist er voll, erscheint der Knopf zum Aufwerten (`levelBar` in `public/hotbar.js`). Der Bot kauft Stufen ebenfalls.
- **Lagekarten:** Umrüsten, Doppelte Welle, Vorposten, Schwarzmarkt und Letzter Mann entfallen (sie brauchen Dauerbestellung oder Lebenszeit). Bei nur sieben Karten kann eine zweimal kommen.
- **Statistik:** Partien zählen nicht in Statistik und Rangliste.

## Spielertext
Deutsch: „Wie Classic, aber Einheiten und Trupps direkt kaufen und setzen“. Englisch: „Like Classic, but buy and place units and squads directly“.

## Ablauf
Wie Classic (Fraktion, Taktikschläge, Häuser, Kisten, Lagekarten, Akte). Der 20-Sekunden-Takt bleibt als Intervall für das Punktezählen und steht weiter im Scoreboard; Einheiten bringt er keine mehr. Befestigungen, Sandsäcke und HESCO: docs/features/stellungssystem.md.

## Sieg
Wie Classic.
- **Langes Feld (25./26.12.2026):** 22.800 statt 11.400 lang und 6.076 statt 5.064 breit (`RT.hAlt`, +20 %); die Stadt nimmt denselben Anteil des Weges ein und ist davon noch einmal 32 % länger (`RT.wAlt`, `RT.altTown`, 552 Häuser samt Ständen). MG-Nester behalten ihren Anteil des Weges.
- **Mengen-Skala (26.12.2026):** Umschalt über einer Karte, Maus oder Mausrad, Loslassen legt bis zu 50 in die Warteschlange (Grenze `SQUAD.queue` 50, vorher 30); Leertaste spawnt die ganze Warteschlange.
- **Sandsäcke/HESCO ziehen:** die Reihe zeigt sich als Vorschau und wird beim Loslassen gebaut (Esc oder Rechtsklick verwirft).

## Gehört nicht dazu
Dauerbestellung, Sofortbefehl (Strg + Klick), Ranked, 2 gegen 2, Tutorial, Nachschubkosten.


## Entscheidungen
Bene (25.12.2026): Name, Einzelpreis statt Dauerbestellung, Preise durch 10, keine Lebenszeit, Level und XP anzeigen, 80 Einheiten je Seite, 20-Sekunden-Takt nur noch als Punkte-Intervall (weiter im Scoreboard).

Bene (26.12.2026): Warteschlange mit gelbem Spawn-Knopf, Strg + Klick spawnt sofort, Spawn-Linie am Boden statt Pfeil, immer zentriert auf der Linie und gleichmäßig über ihre ganze Breite verteilt.

Von der KI gewählt: Mindestbreite 504; Bezahlung erst beim Spawnen; Tunnelausgang geht vor; Aufrunden bei Chips und Schrott; 30 Punkte je Trupp; Aufstellung; wegfallende Lagekarten; Bot kauft alle 20 s einen Trupp; keine Statistik; XP-Schwellen (5- und 15-facher Preis), 1 XP = 100 $, Aufpreis 15 und 30 %.

## Krasny Vektor: Einkommen (Bene, 26.12.2026)

Nur im neuen Classic: Bohrturm Stufe 6 = 45 und Stufe 7 = 60 Öl/s (sonst 50 und 80), 250 $ je Öl (sonst 500), Grundeinkommen 500 $/s, das trotz `noIncome` zählt. Arbeiter bringen weiter nur Öl. Werte: `RT.altOilRate`, `RT.altOilSell`, `RT.altIncome`; Anzeigen lesen `oilRatesOf` und `oilSellOf`. Grund: Krasny verdiente nach 30 Minuten vier- bis neunmal so viel wie die anderen.

## Artillerie: Schaden der Ausbaustufen (Bene, 26.12.2026)

Nur im neuen Classic: Stufe 2 = 200 Schaden, Stufe 3 = 350 (sonst 144 und 174). Stufe 1 bleibt bei 120, Leben, Reichweite, Feuerrate und Preise bleiben gleich. Der äußere Splash macht weiter ein Viertel davon. Werte: `FORT_STATS_ALT` in `sim.js`, erkannt an `spot` in der Forschung des Spielers.
