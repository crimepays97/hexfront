# Großer Funkturm (Datei: docs/features/grosser-funkturm.md)

Auftrag von Bene, 31.12.2026. Stufe **Neu** (in der Partie gibt es etwas Neues einzunehmen). Letzte Etappe von `gelaende-hoehen.md`.

## Zweck

Ein einzelnes, großes Ziel auf einer Karte des Map-Editors: Wer den großen Funkturm hält, sieht die ganze Karte. Er gibt einer Karte einen Ort, um den sich das Spiel dreht, ohne Punkte zu vergeben.

## Werte

| Was | Großer Funkturm | Zum Vergleich: Funkmast |
|---|---|---|
| Einnehmen (Bene) | 120 s allein im Bereich, egal wie viele | 60 s |
| Wer nimmt ein | Infanterie und Bodenfahrzeuge (`taker`), wie beim Funkmast | gleich |
| Wirkung (Bene) | die ganze Karte ist aufgedeckt, wie mit GNSS-Lizenz | etwa die halbe Stadt |
| Besitz (Bene) | bleibt, bis der Gegner ihn genauso zurücknimmt | gleich |
| GNSS-Lizenz (Bene) | bleibt käuflich (2.500 $/s), für den Halter ohne Mehrwert | – |
| Anzahl (Bene) | höchstens einer je Karte, nur Karten des Editors | beliebig |
| Preis, Punkte | keiner, keine | keine |
| Bereich | 320 um die Mitte (von der KI gewählt) | 260 |
| Grundfläche | 300 x 300, gesperrt sind die mittleren 210 x 210 (von der KI gewählt) | 100 x 100 |
| Zerstörbar | nein (von der KI gewählt) | nein |

In einer Partie ohne Nebel steht er als Kulisse, niemand nimmt ihn ein (wie der Funkmast).

## Spielertext

Deutsch: „Großer Funkturm“. „Wer ihn hält, sieht die ganze Karte. Einnehmen: 2 Minuten allein im Bereich.“
Englisch: "Great radio tower". "Whoever holds it sees the whole map. Taking it: 2 minutes alone in its area, infantry only."
Mitteilung beim Wechsel: „Großer Funkturm eingenommen“ / „Großer Funkturm verloren“ ("Great radio tower taken" / "Great radio tower lost"). Nimmt der Gegner den noch freien Turm, wird das immer gemeldet (er sieht ab dann alles).

## Stark und schwach gegen

- Stark gegen alles, was vom Nebel lebt: Flankenläufe, versteckte Stellungen, Schmuggler, Tunnelausgänge werden gesehen. Bogenwaffen der eigenen Seite haben überall Ziele.
- Schwach: Er steht fest und offen, bindet Truppen zur Bewachung, und zwei Minuten Einnahme lassen dem Gegner Zeit zum Stören. Die GNSS-Lizenz gleicht ihn für 2.500 $/s aus.

## Entscheidungen

Von Bene (31.12.2026): deckt die ganze Karte auf; GNSS-Lizenz und Turm bleiben nebeneinander; 2 Minuten halten; Bauteil im Editor, höchstens einer je Karte, offizielle Karten bleiben vorerst.

Von der KI gewählt: Bereich 320, Grundfläche, nicht zerstörbar, keine Punkte, Fahrzeuge wie beim Funkmast (Bene 31.12.2026: Fahrzeuge nehmen wieder Gebäude ein), Kulisse ohne Nebel, Aussehen (Gittermast, 25 m hoch, zwei Plattformen, Schüsseln, Station), Meldung auch beim ersten Einnehmen durch den Gegner.

## Bau

Bauteil `bigMast` (`map-assets.js`, `one`, `tower`), Posten der Art `tower` (`towerPost` in `rt.js`, `POST.towerSecs`, `POST.towerR`, `holdsTower` in `outpost.js`), Sicht über `seesAll` (`sim.js`), Modell `OUTPOST.bigMast` (`outpost-models.js`). Test `test/grosser-funkturm.test.ts`.

Geprüfte unangenehme Fälle: mehr Männer nehmen nicht schneller ein und ein Panzer nimmt in derselben Zeit ein; stehen beide Seiten im Bereich, läuft nichts; ein zweiter Turm in einer Kartendatei fällt beim Laden weg.

## Kreis statt ganzer Karte (Bene, 01.01.2027; gilt vor allem oben)

Der Halter sieht einen großen Kreis um den Turm, auch hinter Häuser: so groß, dass 80 % des Feldes offen liegen, seine eigene Hälfte eingerechnet. Nebel bleibt im letzten Stück vor der gegnerischen Basis und an den Rändern dort etwas weiter vor. Auf der Standardkarte sind das 186 m, auf Citadel 211 m. Die GNSS-Lizenz deckt weiter alles auf und lohnt sich damit auch für den Halter. Von der KI gewählt: Die 80 % zählen die ganze Karte; die Lagekarte „Funkstille“ begrenzt den Turm wie den Funkmast. Der Turm ist ein Gitter: man sieht und schießt hindurch, läuft aber außen herum.
