# 2 gegen 2 (Bene 22.12.2026, V586)

Auftrag: zwei Partner teilen sich eine Basis, jeder baut auf seiner Hälfte eigene Gebäude, bildet eigene Einheiten aus und wählt seine Fraktion selbst. Bestell-Limit 20 statt 30. Ergänzung: Einheiten erscheinen nur zwischen der eigenen Seite und der Feldmitte.

## Aufbau in einem Satz
Es gibt vier Spieler (Plätze 0 bis 3), die Seite ist `Platz & 1` (0 und 2 gegen 1 und 3). `u.team` bleibt die Seite, `u.own` ist der Spieler (nur im 2 gegen 2). Was dem Spieler gehört (Geld, Bestellung, Forschung, Fraktion, Gebäude, Stellungen), liegt in Listen der Länge 4; was der Seite gehört (Häuser, Punkte, Sieg), bleibt bei Länge 2.

## Checkliste (docs/regeln/neue-mechanik.md)
1. **Lebenszyklus:** Der erste Spieler öffnet den Raum mit vier Plätzen (`join {size: 4}`), leere Plätze füllt er mit Freunden (Link) oder Bots. Verlässt ein Mensch das laufende Spiel, kämpfen seine Einheiten und Bestellungen weiter; er kann zurückkommen. Kein Bot übernimmt ihn (von der KI gewählt).
2. **Beteiligte:** Jeder befiehlt nur seine eigenen Einheiten (`own(u)`), auch Strategie-Modi, Boss, Abreißen, Gunship. Bots spielt der Browser des ersten anwesenden Menschen.
3. **Wechselwirkungen:** Nebel und GNSS gelten für die Seite; Haus-Bonus, Punkte und Sieg ebenso. Forschung und Fraktionsboni wirken nur auf die eigenen Einheiten.
4. **Stapelung Bestell-Limit:** Grundwert 20 (`RT.maxQueueDuo`), dazu wie bisher Boss und Forschung, je Spieler.
5. **Einfachheit:** „Vier Spieler, zwei Seiten; jeder hat seine eigene Hälfte der Basis.“
6. **Sinnprobe:** kein Fraktions-Sonderfall, sondern ein Spielmodus.
7. **Spannweite:** Zwei Einkommen je Seite, dafür je Spieler ein Drittel weniger Bestellplätze: zusammen 40 statt 30 je Seite und Tick. Die Punkte zum Sieg blieben gleich, Spiele dürften also kürzer werden. Nicht gemessen.
8. **Mittel:** Grundwerte und Tabellen reichen nicht, weil ein zweiter Spieler je Seite eine neue Zuordnung ist; daher `own()` und `playersOf()` in `estate.js`. 1 gegen 1 bleibt bitgleich (`node tools/tactics-measure.mjs hash`).

## Von der KI gewählt
Plätze: wer eintritt, sitzt zuerst neben dem Gastgeber und darf wechseln; Bots für leere Plätze, keine Gegnersuche; zählt in keiner Statistik und nicht für den Rang; Gebäude 20 % kleiner (`DUO` in `estate.js`); Zaun zwischen den Hälften; Partner sehen gegenseitig die Fraktionswahl; Einheiten des Partners haben hellere Lebensbalken; Dachstellungen eines eroberten Hauses gehen an den Partner, dessen Mann am nächsten steht; Befestigungen dürfen auf der ganzen eigenen Seite stehen, nur der große Tunnelausgang (ein Spawn-Punkt) nicht jenseits der Mitte.

## Abschlussfeld
1. Ein Spieler versucht, Einheiten des Partners zu befehlen oder abzureißen: abgelehnt.
2. Spawn-Pfeil oder großer Tunnelausgang über die Feldmitte: Pfeil bleibt an der Grenze, Ausgang wird abgelehnt (`lane`).
3. Beide Partner sind La Familia: zwei Bosse, nie im selben Haus.

Tests: `test/zwei-gegen-zwei.test.ts`, Server `node test/rt-duo-room.mjs`.
