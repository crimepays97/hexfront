# Karte Citadel (Datei: docs/features/citadel.md)

Stufe groß (anderes Spielfeld). Steht nur auf dem Testsystem (`test: true` in `public/maps/list.js`), **das Ja von Ben steht noch aus**. Bau und Teile: `map-editor.md`.

## Zweck
Eine zweite Karte für den Classic, die nicht aus gleichmäßig verteilten Häusern besteht: eine Zitadelle auf dem Felsen, darunter eine Stadt mit Vierteln, ein Fluss mit Brücken und ein großer Funkturm in der Mitte.

## Werte
| | Citadel | Sandy Outpost |
|---|---|---|
| Feld | 20.000 × 10.000 (588 × 294 m) | 20.400 × 6.100 (600 × 179 m) |
| Häuser | 258 | 270 |
| Punkte zum Sieg | 12.000 | 12.500 |
| Gebäude mit Bonus | Krankenhaus +1 HP/s, Kesselhaus +2 Öl/s, 2 Basarhallen je −10 % auf alle Einheiten, Zitadelle: Gegner brauchen je Haus 3 s länger (`citadel-garnison.md`) | Krankenhaus, Basarhalle |
| Posten | ein großer Funkturm (deckt etwa 80 % der Karte auf, 120 s allein halten) | 2 Tankstellen, 2 Funkmasten, ein großer Funkturm |

Einnahmezeiten und Boni sind die der übrigen Karten. Dazu kommt seit 01.01.2027 die Garnison der Zitadelle.

## Spielertext
Deutsch und Englisch: „Citadel“. Das Kartenmenü zeigt Größe, Häuser, Punkte zum Sieg und die Gebäude mit ihren Boni aus den Spielwerten.

## Stark und schwach gegen
Die Brücken sind Engpässe: Flächenwaffen und Stellungen sind dort stark. Hubschrauber umgehen den Fluss. Die breite Karte lässt mehr Umgehungen zu als Sandy Outpost, wer nur in der Mitte steht, verliert die Randviertel. Zwei Basarhallen zusammen machen Einheiten 20 % billiger, wer beide hält, hat einen spürbaren Vorteil. Die Karte ist nicht gespiegelt, ob beide Seiten gleich gute Chancen haben, ist nicht gemessen.

## Entscheidungen
Von Bene (31.12.2026): die Karte selbst, Fluss mit Brücke, Funkturm in der Mitte, der Name „Citadel“, feste wählbare Karte, Ladebild und Draufsicht. Von der KI gewählt: Aufbau und Lage aller Viertel, keine Rangliste auf dieser Karte, vorerst nur auf dem Testsystem. Offen: das Ja von Ben für live.

## Wasserfall (Bene, 01.01.2027)

Von der Klippe über dem Quellsee läuft ein Wasserfall in den See. Nur Darstellung (`waterfall.js`, Eintrag `waterfall` am Ende der Karte): Die Regeln kennen ihn nicht, er hält niemanden auf. Der Lauf ergibt sich aus dem Hang. Sechs Pflanzen und Steine stehen dafür etwas weiter zur Seite. Von der KI gewählt: Ort in der Kerbe der Klippe, Breite, zwei Stufen, Schaum und Sprühnebel; im Performance-Modus ohne Sprühnebel.
