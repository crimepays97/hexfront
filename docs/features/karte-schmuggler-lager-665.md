# Schmuggler-Lager (La Familia)

## Zweck
Der Schmuggler verdient nicht mehr durch den Lauf zur gegnerischen Base. Er trägt die Diamantensplitter in ein eigenes Lager in der Stadt, läuft zurück zur eigenen Linie und kassiert dort. Das Lager ist ein Ziel, das der Gegner nehmen oder zerstören kann.

## Werte
- **Lager:** Ausbau eines gehaltenen Hauses im Haus-Fenster, 200.000 $, eines je Spieler. Geht zusätzlich zu Dachstellung und Bunker. Aufgeben bringt 100.000 $ zurück.
- **Schmuggler:** unverändert 40.000 $, 100 LP, Tempo 90, Pistole, Ablauf nach 140 s. Er nimmt an der eigenen Linie bis zu 10 Splitter mit, je Splitter 10.000 $ (15.000 $ mit „Doppelte Fracht“). Die 100.000 $ für den Durchbruch gibt es nicht mehr.
- **Ohne Lager:** Er lädt nichts und kämpft wie ein normaler Soldat.
- **Einkommen** (gemessen ohne Gegner, Lager im nächsten Haus, ein Schmuggler je Welle): Stufe 1 / 2 / 3 des Labors 2.000 / 4.000 / 8.000 $/s, nach Unterhalt 1.500 / 2.500 / 3.000 $/s; mit „Doppelte Fracht“ netto 2.500 / 4.500 / 7.000 $/s. Es kommt an, was das Labor herstellt; ein zweiter Schmuggler je Welle bringt nicht mehr.
- **Vergleich:** Grundeinkommen La Familia 3.500 $/s; Terra Firma und Nunca Voltar mit 50 Arbeitern rund 21.000 $/s (`tools/balance-check.mjs`).

## Spielertext
- DE: „Schmuggler-Lager: Jeder Schmuggler nimmt an deiner Linie bis zu 10 Splitter mit, bringt sie ins Lager, läuft zurück und kassiert 10.000 $ je Splitter. Nur ein Lager. Nimmt der Gegner das Haus oder stürzt es ein, ist das Lager weg.“
- EN: "Smuggler warehouse: every smuggler takes up to 10 shards at your line, carries them into the warehouse, walks back and collects $10,000 per shard. One warehouse only. If the enemy takes the house or it collapses, the warehouse is gone."

## Stark und schwach gegen
- **Stark:** gegen einen Gegner, der die Stadt nicht angreift; die Splitter werden dann sicher zu Geld.
- **Schwach:** gegen alles, was Häuser einnimmt oder beschießt (Infanterie, Artillerie, Nordstar, Atombombe), und gegen Einheiten auf dem Weg zwischen Linie und Lager. Ein Schmuggler hat 100 LP.

## Entscheidungen
Von Bene (23.12.2026):
- „Der Schmuggler verdient sein Geld nicht mehr, indem er mit den Diamantensplittern zur gegnerischen Base läuft.“ Er bringt sie ins Lager, läuft zurück, kassiert an der Linie und nimmt neue, bis er abläuft oder stirbt.
- Preis und Anzahl: 200.000 $, nur eins.
- Ertrag: überall 10.000 $ je Splitter.
- Lager weg: die Splitter gehen zurück in den Vorrat.

Von der KI gewählt:
- Aufgeben gibt 50 % zurück (wie Abreißen).
- Ohne Lager kämpft der Schmuggler wie ein normaler Soldat (er rennt nicht mehr am Gegner vorbei und nimmt Häuser ein).
- Läuft er ab, während er Splitter trägt, gehen sie in den Vorrat zurück. Abgeliefert, aber noch nicht kassiert: verloren. Beim Tod ist alles verloren.
- Er lädt nicht mehr, wenn seine Restzeit kürzer ist als seine letzte Runde.
- War er schon beim Lager und das Haus geht danach verloren, wird er an der Linie trotzdem bezahlt.
- Bot: baut das Lager ab 300.000 $ auf dem nächsten gehaltenen Haus und hält einen Schmuggler in der Bestellung.
- Aussehen des Lagers (`model-depot.js`): Rolltor zur eigenen Seite, Laderampe mit Blechdach, Kisten, Pakete, Taschen, Fässer, Ladung auf freiem Dach; Teamfarbe nur an Dachkante und zwei Lampen.
