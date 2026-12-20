# Echtzeit-Umbau — Plan

> **Stand 20.12.2026 (gegen `origin/staging` geprüft):** umgesetzt, nicht mehr "Entwurf". Echtzeit-Regeln `public/rt.js` seit Commit af0c479 (13.12.2026, "E1"); das Spiel läuft in Echtzeit. Der Plan unten ist Verlaufsdokument, bei Abweichungen gilt der Code.

Stand: 13.12.2026, Entwurf. Auftrag von Ben (Chat), Entscheidungen Ben am selben Tag. Gebaut wird direkt auf `main` (Ben, 13.12.2026), Push nur auf Bens Wort.

## 1. Problem · Intent · Goal

- **Problem:** Hexfront läuft in Runden mit getrennten Phasen (aufstellen, kämpfen). Soldaten entstehen erst als Rekrut, Waffen müssen gekauft und verteilt werden, Fahrzeuge werden bemannt und platziert. Das ist viel Verwaltung vor jedem Kampf.
- **Intent:** Das Spiel soll in Echtzeit laufen. Der Spieler kauft fertige Einheiten mit einem Klick und sieht sofort, wie sie kämpfen.
- **Goal (prüfbar):** Zwei Spieler spielen ohne Runden und ohne Phasen gegeneinander. Alle 20 Sekunden ein Tick: Die vorgemerkten Einheiten erscheinen an der eigenen Kaserne und laufen Richtung Gegner. Die erste Einheit im Gegnergelände entscheidet das Spiel.

## 2. Entscheidungen von Ben (13.12.2026)

1. **Zeit:** Echtzeit. Ein Tick alle **20 Sekunden** (Wert wird eine Konstante, später änderbar).
2. **Einheiten:** Nur noch fertige Einheiten, keine Rekruten, keine Waffenproduktion, kein Bemannen, kein Platzieren. Preise bleiben **wie heute**.
3. **Einheitenleiste unten**, Minecraft-artig, Karten nebeneinander. Ein Klick auf eine Karte erhöht deren Zähler (1, 2, 3 …). Bei jedem Tick entstehen an der Kaserne so viele Einheiten, wie der Zähler zeigt. **Der Zähler wird nicht zurückgesetzt**, er summiert sich.
4. **Kaserne** steht hinten, möglichst in der Mitte (Annahme in Abschnitt 4). Die Einheiten laufen zur Mitte, treffen den Gegner, kämpfen und rücken vor, bis sie auf Gegner treffen.
5. **Spielfeld** dreimal so lang, gleiche Breite.
6. **Geld:** stetig pro Sekunde. Die Geldanzeige bleibt, die kleine Anzeige zeigt Einkommen pro Sekunde.
7. **Mitte halten:** Wer mehr eigene Einheiten auf der Gegnerhälfte hat als der Gegner auf der eigenen, bekommt **+10 % Einkommen**.
8. **Sieg:** Die erste Einheit, die ins Gelände des Gegners läuft, gewinnt das Spiel sofort.
9. **Umfang:** Alle beweglichen Einheiten kommen als Karten (Schütze, Raketenwerfer, Panzer, Hubschrauber, Flugabwehr, Minigun-Panzer, Artillerie-Fahrzeug, soweit beweglich). **Befestigungen** (z. B. Artillerie) bekommen ein **zweites Menü im gleichen Stil rechts neben der Leiste**.

## 3. Was wegfällt, was bleibt

| Wegfall | Grund |
|---|---|
| Runden, Phasen `dep`/`bat`, Zeitlimit je Phase, Rundenwertung, Basisschaden | Echtzeit, Sieg durch erste Einheit |
| Rekruten, Waffenlager, `weapons`, `arm`, `armAll`, `man`, Parkplatz, Hof, Stellplatz | Einheiten kommen fertig |
| Reiter KAUFEN, AUSRÜSTEN (`tab-buy.js`, `tab-equip.js`), Platzier-Streifen, Platzieren per Klick | ersetzt durch die Leiste |
| Fabrik, Arbeiter, Wirtschaftsgebäude, Reiter WIRTSCHAFT | Einkommen ist jetzt pro Sekunde; Rückkehr im nächsten Schritt möglich |
| Rückzug, Reparieren, Evakuieren | keine Verwaltung mehr |

Bleibt: Simulation (`stepBattle`), Einheiten- und Waffenwerte, Preise, Hologramm-Feld und Kamera, Lobby, Bot (neu geschrieben), Farben.

## 4. Annahmen, die ich setze (Ben kann sie ändern)

- **A1 Kaserne:** je eine pro Spieler am eigenen Ende des Felds, **mittig in der Breite**. Einheiten erscheinen dort.
- **A2 Geld bei Klick:** Der Preis wird beim Klick abgebucht. Rechtsklick auf die Karte nimmt eine Einheit zurück und erstattet. Nach dem Tick ist nichts mehr erstattbar.
- **A3 Gegnergelände:** der Streifen am Ende des Felds in der Breite `NO_GO` (heute W/10). Betritt eine Einheit ihn, ist das Spiel aus.
- **A4 Mitte halten:** gezählt wird nach **Einheitenanzahl** auf der jeweils gegnerischen Hälfte, nicht nach Wert.
- **A5 Feld:** `W` 2400 → 7200 (Laufrichtung), `H` bleibt 1688. Die Kamera zeigt zuerst das ganze Feld.
- **A6 Befestigungen:** werden per Klick auf die Karte am Zeiger platziert, nur auf der eigenen Hälfte, sofort (kein Tick), mit höchstens 5 gleichzeitig wie heute.
- **A7 Bot:** wird neu geschrieben: kauft in jedem Tick nach einfacher Regel Einheiten.

## 4b. Von Ben bestätigt (13.12.2026, zweite Fragerunde)

- Kaserne am eigenen Ende, mittig in der Breite (A1).
- Kauf: einmalige Bestellung. Klick bucht den Preis sofort, Rechtsklick nimmt eine Einheit zurück und erstattet. Der Zähler steht beim Tick auf null zurück, der Spawn kostet nichts (A2).
- Mitte halten nach Anzahl der Einheiten (A4).
- Befestigung: Klick auf die Karte, dann Klick auf die eigene Hälfte, sofort gesetzt, höchstens 5 (A6).
- **Annahme A8 (Preise):** Preis einer Karte = Preis der Einheit + Besatzung zu je 10.000 (so viel zahlt man heute insgesamt). Schütze mit AK 60.000, mit Raketenwerfer 110.000, mit Schrot 70.000, Panzer 530.000.
- **Annahme A9 (Einkommen):** 25.000 pro Sekunde (entspricht 500.000 je Tick), Startgeld 1.000.000. Abstimmung später mit Ben (Balance ist der nächste Schritt).
- **Annahme A10:** Fahrzeuge haben keine Besatzung mehr in der Simulation (kein Aussteigen).

## 5a. Architektur-Änderung wegen Cloudflare-Limits (13.12.2026, Ben: so wenige Abfragen wie möglich)

Verworfen: Server rechnet die Simulation mit Alarm alle 250 ms (4 Anfragen/s je Spiel, Speicher geht beim Ruhen verloren, dann müsste die ganze Partie neu gerechnet werden).

**Neu: Relais.** Der Raum (`game-room.ts`) rechnet **keine** Simulation und hat **keine** Alarmschleife im Spiel. Er speichert Startwert, Startzeit (Serveruhr) und das Log der Aktionen und verteilt es. Er stempelt jede Aktion mit `Serveruhr-Tick + LEAD` (LEAD = 30 Ticks = 0,5 s), damit alle Browser sie am selben Tick anwenden. Die Browser rechnen dieselbe deterministische Simulation (`rt.js`) aus Startwert und Log. Den Sieg erkennt jeder Browser selbst und meldet ihn (`over`); der Raum übernimmt die erste Meldung.

- Kosten je Spiel: 1 eingehende Nachricht je Klick (WebSocket-Nachrichten zählen 20:1), 1 Speicherschreibvorgang je Aktion, kein Alarm außer der Aufräum-Frist nach 7 Tagen.
- Der Bot läuft im Browser des Menschen (`public/rt-bot.js`) und sendet seine Bestellungen als Aktionen des Bot-Sitzes.
- Wer sich spät verbindet, rechnet das Log bis jetzt nach (CPU im Browser, ca. 0,03 s je Spielsekunde).
- Betrug: Ein veränderter Browser kann nur seine eigene Ansicht verbiegen; der andere rechnet aus dem Log. Für ein Spiel unter Freunden genügt das.

## 5. Architektur (Server und Client)

- Heute rechnet der Server einen Kampf nach der Aufstellung in einem Zug, die Browser spielen ihn aus Seed und Aufstellung nach. Die Simulation ist deterministisch (`dsin`, `datan2`, `mulberry32`).
- **Neu:** Der Server (Durable Object `game-room.ts`) hält eine laufende Schlacht und rückt sie mit der Zeit vor (`stepBattle`, fester Schritt `DT`). Er rechnet bei jedem Ereignis und bei einem Alarm alle 250 ms bis zur aktuellen Zeit nach. Er schickt den Browsern **Ereignisse** (Spawn bei Tick N, Befestigung gesetzt, Kauf), die Browser rechnen mit derselben Simulation lokal mit und bekommen alle paar Sekunden einen Abgleich (Zustand oder Prüfsumme).
- Offen für die Technik: Wie oft Abgleich, ob Teilzustand statt Prüfsumme. Das entscheide ich nach einem Messlauf (CPU der Simulation bei ca. 200 Einheiten).

### Schnittstelle der Oberfläche (damit Server und Oberfläche parallel entstehen)

Reine Module wie `tab-buy.js`: Funktion liefert HTML, Klick-Funktion liefert eine Aktion. Karten stehen in `public/rt-cards.js` (`UNIT_CARDS`: ak, pzf, sg, kol, dro, flak, mini; `FORT_CARDS`: mor, mg, pak; `cardPrice(key)`).

- `hotbar(ctx)` → HTML der Einheitenleiste unten. `ctx` = `{ L, lang, money, queue: {key: n}, live: boolean, tickIn: Sekunden bis zum Tick, tickSecs }`.
- `hotbarClick(ctx, el, right)` → `{ type: "queue", key, d: 1 | -1 }` oder `null` (nicht bezahlbar, Rechtsklick bei 0, nicht live).
- `fortbar(ctx)` → HTML des zweiten Menüs. `ctx` zusätzlich `{ forts: Anzahl gesetzt, maxForts: 5, placing: key | null }`.
- `fortbarClick(ctx, el)` → `{ type: "fortSel", key }` (wählt/entwählt) oder `null`.
- Server-Aktionen: `queue {key, d}` und `fort {key, x, y}`.

## 6. Pakete

| Nr. | Paket | Ergebnis |
|---|---|---|
| E1 | Regeln und Simulation | Neues Spielmodell in `rules.ts`/`sim.js`: Tick, Spawn, Einkommen pro Sekunde, Mitte-Bonus, Sieg, Feld 7200 lang. Tests dafür. Kein Browser. |
| E2 | Server | `game-room.ts` rückt die Schlacht vor, sendet Ereignisse, Alarm; Test mit zwei Verbindungen. |
| E3 | Client Grundgerüst | Einheitenleiste unten, Zähler, Tick-Anzeige, Geldanzeige und Einkommen pro Sekunde, Hologramm mit langem Feld. Alte Reiter und Platzieren entfernen. |
| E4 | Befestigungen | Zweites Menü rechts, Platzieren auf dem Feld. |
| E5 | Bot | Neuer Bot für den Echtzeit-Modus. |
| E6 | Aufräumen und Abnahme | Tote Module, Tests und Hilfetexte weg, Layout-Prüfung für die neue Leiste, e2e neu, `CLAUDE.md`. |

Jedes Paket: Zieldefinition, Bau, Tests, Screenshot, Commit, Stand hier nachführen.

## 7. Stand

- 13.12.2026 **E1 bestanden (Regeln und Simulation):** `public/rt.js` (Bestellung, Tick-Spawn, Einkommen pro Sekunde, Mitte-Bonus, Sieg, Befestigungen, `rtAdvance` für Wiedergabe), kleine Haken in `public/sim.js` (`b.rt`: Vormarsch ohne Gegner, Feldbreite `b.w`, kein altes Kampfende, `simUnit` exportiert), `test/rt.test.ts` 10 Tests grün. Messung (`node rtperf.mjs`, je 80 Einheiten bestellt, 160 gespawnt): 60 s Spielzeit mit 79 lebenden Einheiten kosten 1,9 s Rechenzeit (ca. 3 % eines Kerns). Preise wie festgelegt (AK 60.000, Raketenwerfer 110.000, Schrot 70.000, Panzer 530.000).
- 13.12.2026 **E2 bestanden (Server):** `src/game-room.ts` neu (Echtzeit-Raum: Match aus Startwert und Aktionslog nachbaubar, Alarm alle 250 ms rückt die Simulation vor, Sitz-/Token-Wiedererkennung, Bot-Sitz, Ende bei Sieg oder nach 60 s ohne Verbindung), `src/rt-bot.ts` (Bot bestellt 3 s vor jedem Tick für ca. 80 % des Geldes), Typen `public/rt.d.ts`. Nachricht `state` (Startwert, Startzeit, Serveruhr, Log, Namen, Sieger) und ca. einmal pro Sekunde `sync` (Tick, Geld, Einkommen, Sekunden bis zum Tick). `node test/rt-room.mjs` gegen den Dev-Server: 6 Schritte ok (zwei Spieler, Log bei beiden, Fehlercode, sync, Befestigung abgelehnt, Bot bestellt). **Bekannt (A11):** Das Log verrät dem Gegner die Bestellungen der letzten Sekunden vor dem Spawn. `rules.ts`, `bot.ts` bleiben bis E6 als toter Code.
- 13.12.2026 **E2 ersetzt (Relais, Cloudflare-schonend):** `src/game-room.ts` rechnet keine Simulation und hat keine Alarmschleife; er stempelt jede Aktion mit Serveruhr-Tick + 30 und verteilt sie (`act`), speichert Startwert, Startzeit und Log. Bestellungen lassen sich mit `n` bündeln (eine Nachricht je Kartentyp). Bot läuft im Browser des Menschen (`public/rt-bot.js`, sendet `as:<Bot-Sitz>`). `node test/rt-room.mjs`: 8 Schritte ok.
- 13.12.2026 **E3 bestanden (Client):** `public/game.js` neu (Relais-Sitzung `rt-session.js`: Match aus Startwert + Log, Serveruhr, Neuaufbau bei zu spät kommender Aktion; Leisten `hotbar.js`/`fortbar.js`; Befestigung per Karte + Klick; Sofort-Anzeige eigener Klicks; Sieg meldet der Browser). Renderer für 7200 lange Feld mit Zielzonen und Kaserne mittig. `npm run test:e2e` (neu, zwei Browser): 7 Schritte ok. Bot gegen Bot (Skript): Siege nach 6,0 bis 12,4 Minuten, 1,6 bis 4,4 s Rechenzeit je Spiel im Browser.
- 13.12.2026 **E6 bestanden (bis auf Balance):** Konsole/Tablet für Echtzeit (Einkommen/s, Tick-Leiste, Einheitenzahl, Ende), tote Reiter-Module und ihre Tests entfernt (Benes `rules.ts`, `bot*.ts`, `stats`, `placing`, `instruments` bleiben bis Bene zustimmt), `CLAUDE.md` neu. Prüfung nach dem Aufräumen: vitest 138/138 (11 Dateien), `test/rt-room.mjs` 8 Schritte, `npm run test:e2e` 7 Schritte, `tsc` nur der bekannte Fehler, Layout `INJECT=console` 0 Treffer bei 4 Größen de+en, Screenshot 1600x900 mit laufendem Bot-Spiel angesehen.
- 13.12.2026 **Korrektur nach Bens Test:** (1) Bestellung ist eine **Dauerbestellung** (Zähler bleibt, jeder Tick spawnt erneut, bezahlt wird nur beim Klick); die frühere Antwort „einmalige Bestellung“ war ein Missverständnis. (2) Klicks gingen verloren, weil sich die Leiste durch die Tick-Anzeige jede Sekunde neu zeichnete; Tick-Anzeige aus der Leiste entfernt, in der Konsole als großer Countdown. (3) Leisten als Gruppe unten mittig, nur so breit wie nötig, Befestigungen direkt rechts daneben. Gemessen: 0 DOM-Änderungen der Leiste in 4 s, 2 Panzer nach 2 Ticks bei Zähler 1, vitest 141/141, e2e 7/7.
- 13.12.2026 **Balance (A8/A9 ersetzt):** Startgeld 400.000, Einkommen 1.500/s (vorher 1.000.000 und 25.000/s). Messung Bot gegen Bot (Skript, je 3 Seeds, 15 Minuten): mit Dauerbestellung und einmaliger Zahlung füllt sich das 80er-Limit bei JEDEM getesteten Einkommen (800 bis 25.000/s) und niemand gewinnt (12 von 12 Spielen ohne Sieger); Ursache: Einheiten kommen einzeln über das 7200 lange Feld und werden von der geballten Verteidigung nahe der Kaserne abgefangen; mehr Schaden („Überstunde“) änderte nichts. Lösung: Zeitlimit 12 Minuten (`RT.timeLimit`), dann entscheidet die Zahl der Einheiten auf der Gegnerhälfte, danach die Zahl lebender Einheiten. Bot-Spiele enden jetzt nach 12,0 Minuten. Leiste hält ihre Knoten (kein Neuaufbau, `morph` in game.js): Hover und langsamer Klick im echten Browser geprüft.
- Offen: Balance (Preise A8, Einkommen A9, Laufzeit über 7200 ca. 120 s je Soldat), Standard-Zoom der Kamera (Einheiten sind im ganzen Feld klein), Push auf main nur auf Bens Wort.

## Definition of Done

- [ ] `npx vitest run` grün
- [ ] Zwei Browser spielen ein ganzes Spiel (Kauf, Tick, Spawn, Kampf, Sieg) im e2e
- [ ] Layout-Prüfung 0 Treffer an den vier Fenstergrößen für die neue Leiste
- [ ] `CLAUDE.md` nachgeführt
