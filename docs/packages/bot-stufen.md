# Paket: Bot-Stufen leicht, mittel, schwer (Echtzeit)

## PIG
- **Problem:** Der Echtzeit-Bot (`public/rt-bot.js`) kauft nur zufällig nach festen Gewichten. Er sieht den Gegner nicht an, baut keine Befestigungen, wirft keinen Luftschlag und nutzt die Wirtschaft kaum. Mittel und schwer sind im Startmenü gesperrt, der Server lässt nur `easy` zu.
- **Intent:** Allein gegen einen Gegner üben können, der das Spiel versteht; stufenweise stärker.
- **Goal:** Drei freigeschaltete Stufen. Messbar: im Bot-gegen-Bot-Test (`test/bot-arena.mjs`) gewinnt schwer gegen mittel und mittel gegen leicht jeweils deutlich häufiger als umgekehrt, und leicht schlägt den alten Bot.

## Regeln (gelten für alle Stufen)
1. Der Bot sieht nur, was ein Mensch sieht: Einheiten, Geld, Öl, eigene Bestellungen. Nicht die Bestellungen des Gegners.
2. Er handelt nur über die normalen Aktionen (`queue`, `spawn`, `worker`, `build`, `upgrade`, `sell`, `fort`, `strike`), gleiche Prüfung wie bei Menschen.
3. Keine Zufallsquelle außer der übergebenen `rnd` (im Browser `Math.random`, im Test ein festes Saatkorn).
4. Gedächtnis des Bots liegt in einem eigenen Objekt (`memo`) im Browser, nie im Spielzustand.

## Stufen
| Stufe | Was er tut |
|---|---|
| leicht | gibt früh fast alles in die Dauerbestellung, Öl und Fahrzeuge im Gleichgewicht, bis 8 Arbeiter, einfache Gegenwehr gegen Luft |
| mittel | dazu: Aufklärung (Luft, Panzer, Infanterie des Gegners), Mischung passend zum Gegner, Arbeiter nach Amortisation, Befestigungen an der Front, Aufstellung gegenüber dem Gegner |
| schwer | alles davon, schärfer: Wirtschaft nach Amortisation, Konter-Mischung nach Gewicht der Bedrohung, Befestigungen nach Bedarf, Luftschlag auf dichte Gegnerhaufen, Aufstellung dort, wo der Gegner dünn ist |

## Plan
1. Arena `test/bot-arena.mjs`: zwei Bots spielen ohne Browser ganze Matches (feste Saatkörner, beide Sitze).
2. `public/rt-bot.js`: Aufklärung, Mischung, Wirtschaft, Befestigungen, Luftschlag; Stufe als Parameter.
3. `public/game.js`: ruft den Bot mit Stufe und Gedächtnis; zusätzlich alle 3 s die Reaktionen (Befestigung, Luftschlag).
4. `src/game-room.ts`, `public/start.js`: Stufen freischalten, Stufe im Zustand an den Browser geben.
5. Messen: Gewinnraten in der Arena, vitest, e2e.

## Stand (14.12.2026)
Gebaut und lokal committet, nicht gepusht (Ben: erst morgen ansehen).
- Alle drei Stufen im Menü, Server und Browser; Stufe bleibt nach Neuladen erhalten.
- Gemessen (8 Minuten, Sitze getauscht): mittel schlägt leicht 8:0, schwer(Hand) schlägt mittel 8:0, trainiert schlägt Handfassung 10:0 und alle anderen Bots.
- Seit 14.12.2026 vier Stufen: "schwer" = handgeschriebene Fassung, "sehr schwer" (`veryhard`) = trainierte Fassung (6 Generationen Evolutionsstrategie, Werte auf 2 Stellen gerundet). Messung: sehr schwer schlägt schwer 6:0 (`node test/bot-arena.mjs veryhard hard 6 8`). Handfassung auch in docs/papers/data/hard-by-hand.json.
- Befund: Nur Arbeiter und die Kartenaufteilung nach größter Lücke helfen nachweislich; Konter-Wahl, Bahn, Befestigungen, Luftschlag zeigen in 8-Minuten-Spielen keinen Nutzen (Paper 2, Abschnitt 5.3).
- Papiere: docs/papers/Hexfront-Bot-Training-1-Methodik.pdf und ...-2-Ergebnisse.pdf; Daten, Skripte und Nachbau siehe Paper 2, Abschnitt 7.

## DoD
- [x] drei Stufen spielbar, [x] Reihenfolge gemessen, [x] Tests grün (175), [x] Browser-Check
- [ ] Lange Spiele (20 Min) und Spiele gegen Menschen nicht gemessen
