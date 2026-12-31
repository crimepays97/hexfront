# Tutorial Tauziehen

Stand: gebaut (`public/tug-tutorial.js`, Test `test/tug-tutorial.test.ts`). Regeln des Modus: `docs/packages/tauziehen.md`.

## Problem
Der Modus Tauziehen hatte kein Tutorial. Ein Neuling sah elf Karten, Arbeiter, Stufen und Befestigungen ohne Erklärung.

## Ziel
Nach höchstens elf Schritten ist klar: wie man gewinnt, wie die Kartenwahl geht, dass die Bestellung immer wiederkommt und Einheiten ablaufen, Geld und Arbeiter, Stufen, Karten-Level, das Haus, Taktikschläge, die Linien auf dem Feld, Damm und Brandgraben.

## Schritte
| Nr. | Art | Inhalt | Weiter, wenn |
|---|---|---|---|
| 1 | info | Ziel: das gegnerische Haus zerstören, Verlängerung | Weiter |
| 2 | task | Kartenwahl: eine Probewahl auf dem echten Bildschirm, Spiel steht | eine Karte genommen |
| 3 | task | Bestellen, Zurücknehmen, fünf auf einmal | etwas ist bestellt |
| 4 | task | Lieferung und Ablaufzeit | erste Lieferung ist draußen |
| 5 | task | Geld und Arbeiter | ein Arbeiter |
| 6 | task | Stufe 2 freischalten | Stufe 2 |
| 7 | task | Karte verstärken (Level) | Karte auf Level 2 |
| 8 | task | Haus: MG (zwei Klicks); Ausbau und Mauerbrecher erklärt | MG steht |
| 9 | task | Taktikschlag | ein Schlag gerufen |
| 10 | info | Stacheldraht, MG-Stellung, Minenfeld | Weiter |
| 11 | task | Damm brechen; Brandgraben erklärt | Damm gebrochen, danach „Nochmal“ oder Hauptmenü |

`info` hält das Spiel an, `task` läuft weiter und ist überspringbar (Ausnahme Kartenwahl: Spiel steht). Ist eine Aufgabe schon erledigt, erscheint sie als Erklärung. „Tutorial beenden“ geht jederzeit. Alle Zahlen in den Texten kommen aus den Konstanten.

## Entscheidungen
- Gespielt wird mit den Regeln einer echten Partie (lange Bahn, Level, Linien), aber mit festen 16 Karten, zwei festen Schlägen und ohne Ereignis. Ein Name ist nicht nötig.
- Die Probewahl ändert die Karten des Tutorials nicht; das sagt der Hinweis.
- Gegner: eine stehende Bestellung der ersten Karte, sonst nichts.
- Niemand verliert: beide Häuser fallen nie unter die Hälfte ihrer Leben.
- Fehlt für eine Aufgabe Geld, wird es im lokalen Spiel ergänzt. Wurde eine nötige frühere Aufgabe übersprungen, holt das Tutorial sie nach.
- Die Partie ist lokal und zählt nirgends: kein Ergebnis, keine Statistik, keine Rangliste, kein Server.
- Aussehen wie `tutorial.css`, das Fenster steht oben links.

## Offen
- Auf 1280×720 verdeckt das Fenster in manchen Schritten die Lebensanzeige des eigenen Hauses.
- Hochformat und Touch sind nicht im Browser geprüft.
- Hängt Schritt „Lieferung“, weil alles abbestellt wurde, sagt der Hinweis, wieder auf die Karte zu klicken; automatisch wird nichts neu bestellt.
- Classic-Tutorial: die erste Lagekarte kann vor dem Schritt kommen, der sie erklärt.
