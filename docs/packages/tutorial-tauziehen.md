# Tutorial Tauziehen

Stand: gebaut (`public/tug-tutorial.js`, Test `test/tug-tutorial.test.ts`). Regeln des Modus: `docs/packages/tauziehen.md`.

## Problem
Der Modus Tauziehen hatte kein Tutorial. Ein Neuling sah elf Karten, Arbeiter, Stufen und Befestigungen ohne Erklärung.

## Ziel
Nach höchstens zehn Schritten ist klar: wie man gewinnt, dass die Bestellung alle paar Sekunden wiederkommt, Geld, Arbeiter und ihre Level, Stufen, Befestigungen auf dem Haus, Abbestellen, viele auf einmal und die Verlängerung.

## Schritte
| Nr. | Art | Inhalt | Weiter, wenn |
|---|---|---|---|
| 1 | info | Ziel: das gegnerische Haus zerstören | Weiter |
| 2 | task | Bestellen (Karte, Taste) | etwas ist bestellt |
| 3 | task | Lieferung: die Bestellung kommt immer wieder | erste Lieferung ist draußen |
| 4 | task | Geld und Arbeiter | ein Arbeiter |
| 5 | task | Stufe 2 freischalten | Stufe 2 |
| 6 | task | Arbeiter-Level | ein Arbeiter auf Level 2 |
| 7 | task | Befestigung auf dem Haus (MG, zwei Klicks) | MG steht |
| 8 | task | Abbestellen (Rückzahlung) | eine Karte weniger |
| 9 | task | Viele auf einmal (Umschalt, Halten) | fünf mehr bestellt |
| 10 | info | Verlängerung | Weiter, danach „Nochmal“ oder Hauptmenü |

`info` hält das Spiel an, `task` läuft weiter und ist überspringbar. Ist eine Aufgabe schon erledigt (Lieferung, Arbeiter, Stufe, Level, MG), erscheint sie als Erklärung. „Tutorial beenden“ geht jederzeit. Alle Zahlen in den Texten kommen aus den Konstanten.

## Entscheidungen
- Kachel „Tauziehen“ im Fenster „Tutorial“ nur dort, wo der Modus angeboten wird (Testsystem, `tut: 'test'` in `MODES`). Auf Live erscheint weder Modus noch Tutorial. Ein Name ist nicht nötig.
- Ohne Kartenwahl: die Standard-Karten. Gegner: eine stehende Bestellung der ersten Karte, sonst nichts.
- Niemand verliert: beide Häuser fallen nie unter die Hälfte ihrer Leben.
- Fehlt für eine Aufgabe Geld, wird es im lokalen Spiel ergänzt. Wurde eine nötige frühere Aufgabe übersprungen (Arbeiter, Stufe, Bestellung), holt das Tutorial sie nach.
- Die Partie ist lokal und zählt nirgends: kein Ergebnis, keine Statistik, keine Rangliste, kein Server.
- Aussehen wie `tutorial.css`, das Fenster steht oben links.

## Offen
- Auf 1280×720 verdeckt das Fenster in manchen Schritten die Lebensanzeige des eigenen Hauses.
- Hochformat und Touch sind nicht im Browser geprüft.
- Hängt Schritt „Lieferung“, weil alles abbestellt wurde, sagt der Hinweis, wieder auf die Karte zu klicken; automatisch wird nichts neu bestellt.
- Classic-Tutorial: die erste Lagekarte kann vor dem Schritt kommen, der sie erklärt.
