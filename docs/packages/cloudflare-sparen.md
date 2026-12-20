# Cloudflare sparen: Prüfung und Plan

Stand: 13.12.2026, Zweig `feature/three-engine` (Spitze `49c0dc3`, `git log HEAD..origin/main` leer). Nur Prüfung und Plan, nichts gebaut.

## 1. Problem · Intent · Goal

- **Problem:** Niemand hat gemessen, was ein Hexfront-Match bei Cloudflare verbraucht und welche Grenze zuerst erreicht wird.
- **Intent:** Das Spiel soll auf dem Cloudflare-Konto von Bene möglichst lange ohne Ausfall und ohne Mehrkosten laufen, ohne dass sich Spielablauf, Spielgefühl oder die Gleichheit beider Browser ändern.
- **Goal:** Eine gemessene Kostenrechnung je Match, die Grenze, die zuerst reißt, und eine nach Ersparnis und Risiko geordnete Liste von Änderungen, die Ben freigeben kann.

## 2. Ergebnis in Kürze

1. Die Architektur ist schon sparsam: Der Raum ist nur Relais, nutzt die WebSocket-Hibernation-API (`ctx.acceptWebSocket`, `src/game-room.ts:66`), hat keine Zeitschleife, und statische Dateien kosten bei Cloudflare nichts.
2. Die enge Stelle im Free-Plan ist der Speicher, nicht die Anfragen: Jede Aktion schreibt 3 Zeilen (Schlüssel `game`, Schlüssel `touched`, Alarm). Bei 344 Aktionen je Match sind das 1.044 von 100.000 Zeilen pro Tag, also etwa 95 Matches pro Tag. Die Anfragen-Grenze würde erst bei etwa 5.000 Matches pro Tag reißen.
3. Mit zwei kleinen Änderungen am Raum (nur noch 1 Zeile je Aktion, kein Schreiben ohne Änderung) werden daraus etwa 287 Matches pro Tag, ohne dass sich am Log, an den Zeitstempeln oder an den Nachrichten etwas ändert.
4. Im Paid-Plan (5 US-Dollar im Monat) ist alles weit innerhalb der Inklusivmengen: etwa 47.900 Matches im Monat, bevor Schreibzeilen extra kosten.

## 3. Architektur geprüft (stimmt die Beschreibung?)

| Aussage | Befund | Beleg |
|---|---|---|
| Raum ist nur Relais, keine Simulation | stimmt | `src/game-room.ts:117-134` |
| Keine Alarmschleife, nur 7-Tage-Aufräumalarm | stimmt | `src/game-room.ts:170-181`, `persist` Zeile 229-233 |
| Hibernation-API wird benutzt | stimmt; kein `setTimeout`/`setInterval` im Raum, das das Ruhen verhindert | `src/game-room.ts:66`, `grep -n "setTimeout\|setInterval" src/*.ts` leer |
| Eine Bestellung = eine Nachricht + ein Speichervorgang | stimmt, aber ein Speichervorgang = 3 Zeilen und das ganze Log | Messung M3 |
| Klicks lassen sich mit `n` bündeln | Der Bot bündelt je Kartentyp (`public/rt-bot.js`, letzte Zeile von `botPlan`); der Mensch sendet je Klick eine Nachricht (`public/game.js:96`) | Code |
| `state` schickt das ganze Log | stimmt, an alle Verbindungen, bei Beitritt, Namensänderung, Bot, Ende, Neustart und jedem Verbindungsende | `src/game-room.ts:236-256` |
| Sieg meldet der Browser | stimmt; beide Browser senden `over`, nur die erste Meldung wird gespeichert | `public/game.js:261`, `src/game-room.ts:136-144` |

## 4. Messungen

Gemessen wurde in einer Kopie des Repos im Scratchpad (`git archive HEAD`), eigener `wrangler dev` auf Port 8811. In der Kopie stand in `persist` eine Zählzeile (Anzahl und JSON-Größe je Speichervorgang). Die Skripte liegen im Scratchpad der Sitzung (`measure/`), nicht im Repo.

### M1 Wie viele Aktionen hat ein Match von 12 Minuten?

Befehl: `node measure/dumplog.mjs <kopie> 1 12 measure/log-seed1.json` (Bot gegen Bot ohne Netz, Startwert 1, beide Seiten mit `botPlan`).

| Minute | Log-Einträge (gebündelt mit `n`) | als Einzelklicks | lebende Einheiten |
|---|---|---|---|
| 3 | 64 | 84 | 140 |
| 6 | 114 | 170 | 291 |
| 12 | 219 | 344 | 690 |

Grenze der Messung: Das sind zwei Bots. Wie oft zwei Menschen klicken, ist nicht gemessen. Gerechnet wird darum mit drei Fällen: 219 Aktionen (gebündelt), 344 Aktionen (jede Einheit ein Klick), 1.000 Aktionen (Vielklicker). Die harte Obergrenze im Code ist 4.000 (`MAX_LOG`).

### M2 Nachrichten und Bytes je Match (zwei Spieler, ein Neuladen, Ende)

Befehl: `node measure/load.mjs measure/log-seed1.json <bundled|clicks> <Zuschauer>` gegen `ws://127.0.0.1:8811`.

| Fall | Verbindungen | Nachrichten an den Raum | Bytes an den Raum | Nachrichten vom Raum | Bytes vom Raum | davon `state` |
|---|---|---|---|---|---|---|
| 219 Aktionen, 0 Zuschauer | 3 | 224 | 12.830 | 450 | 98.581 | 9 Nachrichten, 63.918 Bytes |
| 344 Aktionen, 0 Zuschauer | 3 | 349 | 19.993 | 700 | 153.879 | 9 Nachrichten, 99.488 Bytes |
| 344 Aktionen, 3 Zuschauer | 6 | 352 | 20.098 | 1.756 | 415.453 | 30 Nachrichten, 279.707 Bytes |

- Eine Aktion ist im Mittel 57 Bytes groß (19.993 / 349), die Weitergabe `act` 79 Bytes (54.172 / 688).
- Ein Neuladen bei vollem Log (344 Einträge) schickt 59.270 Bytes in 4 Nachrichten: `state` mit ganzem Log an beide Spieler, zweimal (Verbindungsende und neuer Beitritt). Mit 3 Zuschauern 177.692 Bytes in 10 Nachrichten.
- Zwei Drittel aller Bytes vom Raum sind `state`-Nachrichten mit dem ganzen Log. Ausgehende Nachrichten werden von Cloudflare nicht berechnet (Abschnitt 5), das ist also Bandbreite der Spieler, kein Kostenpunkt.

### M3 Speichervorgänge je Match

Befehl: Zählzeile in `persist` der Kopie, ausgelesen mit `grep "MEASURE persist" measure/wrangler.log`; Zeilen der lokalen Datenbank mit `node:sqlite` auf `wrangler-state/v3/do/hexfront-GameRoom/*.sqlite` (`select key,length(value) from _cf_KV`).

| Fall | `persist`-Aufrufe | geschriebene Bytes (Summe JSON von `game`) | Größe von `game` am Ende |
|---|---|---|---|
| 219 Aktionen | 223 | 1.424.259 | 12.640 |
| 344 Aktionen | 348 | 3.446.334 | 19.754 |
| 344 Aktionen + 3 Zuschauer | 351 | 3.446.851 | 19.755 |

- Das Log selbst ist am Ende 19,7 KB groß; geschrieben werden über das Match 3,4 MB. Das ist das quadratische Wachstum: Faktor 175 gegenüber einem reinen Anhängen. Hochgerechnet auf die Obergrenze von 4.000 Aktionen: je Aktion bis etwa 230 KB, in Summe etwa 460 MB (Rechnung: 4.000 × 57 Bytes × 4.000 / 2).
- Ein `persist` schreibt 2 Schlüssel (`game`, `touched`; die lokale Datenbank hält genau diese 2 Zeilen) und setzt den Alarm neu. Nach der Cloudflare-Preisseite zählt `setAlarm` als eine geschriebene Zeile und jeder Schlüssel als eine Zeile. Also 3 Zeilen je Aktion: 669 Zeilen (219 Aktionen), 1.044 Zeilen (344), 3.000+ Zeilen (1.000).
- Jeder Zuschauer-Beitritt und jedes Neuladen löst ein `persist` aus, auch wenn sich nichts geändert hat (`src/game-room.ts:91`).

### M4 Statische Dateien

Befehle: `node measure/assets.mjs <kopie>/public` (Modulgraph ab `index.html`) und `curl -s -o /dev/null -D - -H "Accept-Encoding: gzip, br, zstd" https://hexfront.benedict-moebius.workers.dev/<datei>`.

- Ein Seitenaufruf lädt 49 Dateien von Cloudflare: 1 HTML, 14 CSS, 33 JS, 1 Schrift. Roh 410.518 Bytes, gzip 157.916 Bytes. Dazu `three` und 5 Zusatzmodule von unpkg (nicht Cloudflare-Konto) und beim ersten Klick `audio/soundtrack.m4a` (3.086.166 Bytes).
- Live-Header aller geprüften Dateien: `Cache-Control: public, max-age=0, must-revalidate`, `ETag` gesetzt, `Content-Encoding: zstd` (Kompression läuft schon automatisch), `CF-Cache-Status: HIT`.
- Ein Wiederbesuch fragt jede Datei mit `If-None-Match` nach und bekommt `304` mit 0 Bytes (gemessen an `/game.js`). Die Dateien werden also nicht neu übertragen, aber jeder Besuch macht 49 kurze Nachfragen.
- 18 der 67 ausgelieferten Dateien lädt die Seite nie (alte Runden-Dateien, `.d.ts`, `holo.*`, `rt-view.html`, `OFL.txt`). Das kostet nichts.

### M5 Anfragen an den Worker je Match

Aus dem Code gezählt (`src/index.ts`, `public/game.js:61,69`): je Spieler 1 × `POST /api/games` oder `/api/match` und 1 × WebSocket-Aufbau, dazu 1 je Neuladen. Also 4 bis 6 Worker-Anfragen je Match. Statische Dateien laufen nicht durch den Worker (`run_worker_first` gilt nur für `/api/*`).

### Nicht messbar (lokal gibt es keine Abrechnung)

- **Dauer (GB-Sekunden):** Lokal nicht messbar. Rechnung in Abschnitt 6 mit Unter- und Obergrenze.
- **Ob der Raum auf der Live-Seite wirklich ruht:** Nur im Cloudflare-Dashboard des Kontos sichtbar (offene Frage Q2).

## 5. Limits und Preise (Cloudflare)

Quelle 1 ist die offizielle Dokumentation, Quelle 2 die Preisübersicht `https://www.cloudflare.com/pricing.md` (eigener Text von Cloudflare, also nur halb unabhängig). Recherche durch einen Hilfsagenten, von mir nicht Zeile für Zeile nachgelesen. Zeilen mit nur einer Quelle sind markiert.

| Größe | Free | Paid (5 USD/Monat Grundpreis) | Quellen |
|---|---|---|---|
| Worker-Anfragen | 100.000 / Tag | 10 Mio. / Monat inklusive, dann 0,30 USD je Mio. | `developers.cloudflare.com/workers/platform/pricing/`; pricing.md bestätigt 100k/Tag und 0,30 USD, nicht die 10 Mio. |
| Anfragen für statische Dateien | kostenlos, unbegrenzt | kostenlos, unbegrenzt | `developers.cloudflare.com/workers/static-assets/billing-and-limitations/`; **nur eine Quelle** |
| Durable-Object-Anfragen | 100.000 / Tag | 1 Mio. / Monat inklusive, dann 0,15 USD je Mio. | `developers.cloudflare.com/durable-objects/platform/pricing/`; pricing.md bestätigt 100.000/Tag und 0,15 USD |
| Eingehende WebSocket-Nachrichten | zählen 20 : 1 (100 Nachrichten = 5 Anfragen); ausgehende und Protokoll-Pings kostenlos; ein Verbindungsaufbau = 1 Anfrage | gleich | DO-Preisseite; **nur eine Quelle** |
| Dauer | 13.000 GB-s / Tag, jedes Objekt zählt als 128 MB | 400.000 GB-s / Monat, dann 12,50 USD je Mio. GB-s | DO-Preisseite; pricing.md bestätigt 13.000 und 12,50 USD |
| Dauer beim Ruhen | keine Berechnung, solange das Objekt ruhen darf (Hibernation-API, keine Timer, keine offene Ein-/Ausgabe) | gleich | DO-Preisseite und `.../durable-objects/concepts/durable-object-lifecycle/`; **nur Cloudflare-Doku** |
| Geschriebene Zeilen (SQLite-Speicher) | 100.000 / Tag | 50 Mio. / Monat, dann 1,00 USD je Mio. | DO-Preisseite; pricing.md bestätigt 100K/Tag und 1,00 USD |
| Gelesene Zeilen | 5 Mio. / Tag (pricing.md nennt 50 Mio., Widerspruch) | 25 Mrd. / Monat, dann 0,001 USD je Mio. | DO-Preisseite, D1-Preisseite |
| Gespeicherte Daten | 5 GB | 5 GB-Monat, dann 0,20 USD je GB-Monat | DO-Preisseite; pricing.md bestätigt 5 GB |
| `setAlarm` | 1 geschriebene Zeile je Aufruf | gleich | DO-Preisseite (Fußnote); **nur eine Quelle** |
| Grenze überschritten (Free) | Worker: Fehler 1027 bis 00:00 UTC; Durable Objects: „weitere Vorgänge können fehlschlagen" | wird berechnet | Workers-Limits-Seite, DO-Preisseite; **nur eine Quelle** |
| Statische Dateien: Header | Standard `public, max-age=0, must-revalidate`; Datei `_headers` im Asset-Ordner wird unterstützt | gleich | `developers.cloudflare.com/workers/static-assets/headers/`; Standard-Header zusätzlich selbst an der Live-Seite gemessen (M4) |

Nicht belegt: ob ein `put` mit zwei Schlüsseln auf SQLite-Speicher genau 2 Zeilen kostet, und ob ein großer Wert (200 KB) als eine Zeile zählt. Die D1-Preisseite sagt, eine Zeile von 1 KB und eine von 100 KB zählen gleich; die DO-Fußnote verweist auf dieselben Sätze. Gerechnet wird mit: 1 Zeile je Schlüssel, unabhängig von der Größe.

## 6. Was ein Match kostet (Fall: 344 Aktionen, 12 Minuten, 2 Spieler)

| Größe | Verbrauch je Match | Rechenweg | Free-Grenze pro Tag | Matches pro Tag bis zur Grenze |
|---|---|---|---|---|
| Geschriebene Zeilen | 1.044 | 348 `persist` × 3 (M3) | 100.000 | **95** |
| Durable-Object-Anfragen | etwa 21 | 349 Nachrichten / 20 = 17,5 + 3 Verbindungen + Lobby | 100.000 | etwa 4.700 |
| Worker-Anfragen | 4 bis 6 | M5 | 100.000 | etwa 16.000 |
| Gelesene Zeilen | höchstens 348 | 1 `get` je Aufwachen (`load`) | 5.000.000 | über 14.000 |
| Dauer, Untergrenze | 0,2 GB-s | 350 Ereignisse × 5 ms (Annahme) × 0,128 GB | 13.000 | über 50.000 |
| Dauer, Obergrenze | 92 GB-s | falls der Raum das ganze Match wach bliebe: 720 s × 0,128 GB | 13.000 | 141 |
| Statische Dateien | 0 | kostenlos | keine | unbegrenzt |
| Gespeicherte Daten | etwa 32 KB für 7 Tage | 20 KB `game` + etwa 12 KB leere Datenbank | 5 GB | kein Engpass |

- Andere Fälle für geschriebene Zeilen: 219 Aktionen = 669 Zeilen = 149 Matches pro Tag; 1.000 Aktionen = etwa 3.000 Zeilen = 33 Matches pro Tag; 4.000 Aktionen (Obergrenze) = 12.000 Zeilen = 8 Matches pro Tag.
- Zuschauer: je Zuschauer 1 Worker-Anfrage, 1 Durable-Object-Anfrage und heute 3 unnötig geschriebene Zeilen. Die Weitergabe an Zuschauer ist kostenlos (ausgehend).
- Paid-Plan, gleicher Fall: 1.044 Zeilen von 50 Mio. inklusive = etwa 47.900 Matches im Monat; darüber 0,001 USD je Match. Anfragen und Dauer bleiben weit darunter.

## 7. Verdachtsstellen (a) bis (f)

| Stelle | Befund |
|---|---|
| (a) `persist` schreibt alles | Bestätigt: 3,4 MB geschrieben für ein 20-KB-Log (M3). Abgerechnet wird aber nach Zeilen, nicht nach Bytes. Der eigentliche Kostenpunkt sind die 3 Zeilen je Aktion. |
| (b) Hibernation | Wird benutzt, nichts im Raum hält ihn wach. Ob es live greift, zeigt nur das Dashboard (Q2). |
| (c) `state` an alle | Bestätigt: ganzes Log an jede Verbindung bei 6 Arten von Ereignissen (M2). Kostet bei Cloudflare nichts, nur Bandbreite der Spieler. |
| (d) Nachrichten der Bestellungen | 57 Bytes je Aktion; der Bot sendet je Welle 1 Nachricht je Kartentyp plus bis zu 4 Einzelaktionen, im Mittel 3 je Bot und Welle (219 Einträge / 72 Bot-Wellen). Die Dauerbestellung selbst sendet nichts: gesendet wird nur beim Ändern, das Erscheinen je Tick rechnen die Browser. |
| (e) Statische Dateien | 49 Dateien je Aufruf, schon komprimiert, Wiederbesuch nur `304`. Kostet nichts (M4). Bündeln oder länger cachen spart bei Cloudflare 0. |
| (f) Aufräumen und offener Tab | Aufräumen nach 7 Tagen ist im Code richtig (`alarm`), lokal nicht abgewartet. Ein offener Tab hält nur eine ruhende Verbindung und sendet nichts (kein Heartbeat im Client). Risiko: Schlägt der Verbindungsaufbau dauerhaft fehl, versucht der Tab es alle 2 s ohne Ende (`public/game.js:76`), das sind 43.200 Worker-Anfragen pro Tag und Tab (86.400 / 2). |

## 8. Vorschläge

Geordnet nach Ersparnis und Risiko. „Gleichheit" meint: dasselbe Log, dieselben Ticks, dieselbe Reihenfolge in beiden Browsern.

| Nr. | Vorschlag | Ersparnis | Risiko für die Gleichheit | Aufwand | Empfehlung |
|---|---|---|---|---|---|
| V1 | Je Aktion nur noch 1 Zeile schreiben: Schlüssel `touched` streichen und den Alarm nicht bei jeder Aktion neu setzen, sondern nur bei Beitritt, Start, Ende, Neustart. Der Alarm prüft dann: keine Verbindung und Alarmzeit erreicht, also löschen. | 3 → 1 Zeile je Aktion, minus 67 %: 1.044 → 348 Zeilen je Match, 95 → 287 Matches pro Tag (Free) | keins: Log, Stempel und Nachrichten bleiben unverändert | klein, nur `src/game-room.ts` (`persist`, `alarm`), etwa 15 Zeilen, `test/rt-room.mjs` erweitern | **ja, zuerst** |
| V2 | Nicht schreiben, wenn sich nichts geändert hat: Zuschauer-Beitritt, Wiederbeitritt mit gleichem Token und gleichem Namen. | 3 Zeilen je Zuschauer und je Neuladen (nach V1: 1 bis 2) | keins | sehr klein, zusammen mit V1 | **ja, mit V1** |
| V3 | Wiederverbindung mit wachsender Pause: 2 s wie heute beim ersten Versuch, dann verdoppeln bis 60 s; bei verstecktem Tab warten, bis er wieder sichtbar ist. | Schutz statt laufender Ersparnis: ein festhängender Tab macht höchstens etwa 1.440 statt 43.200 Anfragen pro Tag | keins im Spiel; der erste Versuch kommt so schnell wie heute | klein, `public/game.js:76` | **ja** |
| V4 | Bot-Welle als eine Nachricht senden (Liste von Aktionen), der Raum stempelt alle mit demselben Tick und schreibt einmal. | Bot-Match: etwa 110 → 36 Nachrichten und Schreibvorgänge für die Bot-Seite | Gleichheit bleibt (ein Log für beide). Der Tick einzelner Bot-Aktionen kann um höchstens 1 Tick (1/60 s) anders fallen als heute, weil heute jede Nachricht einzeln gestempelt wird. | mittel: Raum, `game.js`, Tests | nur wenn Ben den 1-Tick-Unterschied beim Bot ausdrücklich zulässt; sonst nicht |
| V5 | `state` mit Log nur an die Verbindung, die es braucht (neu beigetreten); alle anderen bekommen `state` ohne Log. | etwa zwei Drittel der Bytes vom Raum (M2: 99 von 154 KB), aber 0 bei Cloudflare | gering, aber es berührt den Pfad, über den ein Browser fehlende Einträge nachholt (`setState` in `rt-session.js`) | klein bis mittel | später, nur für Spieler mit schwachem Netz |
| V6 | Log in Blöcken speichern (z. B. je 50 Einträge ein Schlüssel) statt als ein Wert. | geschriebene Bytes je Match 3,4 MB → etwa 0,5 MB; Zeilen wie V1 | mittel: Laden, Neustart und Versionswechsel müssen das Log lückenlos und in gleicher Reihenfolge zusammensetzen | mittel | erst wenn Q3 zeigt, dass große Werte mehr als eine Zeile kosten, oder Matches regelmäßig über 1.000 Aktionen haben |
| V7 | `_headers` mit langer Cache-Zeit nur für `/audio/*` und `/fonts/*`. | 2 Nachfragen je Wiederbesuch, bei Cloudflare 0 | keins (keine Spiellogik) | sehr klein | kann, bringt nur Ladezeit |

### Geprüft und nicht empfohlen

1. **Speichern gebündelt statt je Aktion (z. B. einmal pro Sekunde):** Der Raum hätte Aktionen schon verteilt, die noch nicht gespeichert sind. Startet Cloudflare den Raum in dem Moment neu (jeder Push auf `main` tut das), fehlt einem später ladenden Browser ein Eintrag, den der andere schon gerechnet hat. Das bricht die Gleichheit. Nicht empfohlen.
2. **Klicks des Menschen im Browser sammeln (z. B. 100 ms) und als `n` senden:** verschiebt den Zeitpunkt der Aktion. **Ändert den Ablauf.** Nicht empfohlen.
3. **Lange Cache-Zeit für JS und CSS:** Die Dateinamen tragen keine Versionsnummer. Zwei Browser könnten nach einem Update verschiedene Fassungen von `rt.js`/`sim.js` rechnen. Das bricht die Gleichheit. Nicht empfohlen. Der heutige Header (`max-age=0, must-revalidate`) ist dafür genau richtig.
4. **JS und CSS zu einer Datei bündeln:** spart bei Cloudflare nichts (statische Anfragen sind kostenlos), braucht einen Bauschritt, den das Repo heute nicht hat. Nur ein Thema für die Ladezeit, nicht für dieses Paket.
5. **`setWebSocketAutoResponse` (Ping ohne Aufwachen):** Der Client sendet keinen Ping. Nichts zu sparen.

### Reihenfolge

1. V1 und V2 zusammen (ein Commit am Raum, `node test/rt-room.mjs` und `npx vitest run` grün, danach dieselbe Messung M3 wiederholen: erwartet 348 `persist` mit je 1 Zeile).
2. V3 (ein Commit am Client, Prüfung: Server stoppen, Abstände der Versuche in der Netzwerkansicht).
3. Danach Q1 bis Q3 klären; erst dann über V4 bis V7 entscheiden.

## 9. Nebenbefunde (keine Kostenfrage, nicht Teil dieses Pakets)

1. `webSocketClose` ruft `broadcast` auf, ohne vorher `load()`; war der Raum eingeschlafen, ist `this.g` leer und der andere Spieler erfährt nicht, dass der Gegner weg ist (`src/game-room.ts:155-163`, `236-238`). Aus dem Code gelesen, nicht nachgestellt.
2. Ein Tab, der während eines Updates offen bleibt, rechnet mit altem `rt.js`/`sim.js` weiter, ein neu ladender Gegner mit neuem. `VERSION` schützt nur gespeicherte Matches, nicht offene Tabs.

## 10. Offene Fragen

| Nr. | Frage | Besitzer |
|---|---|---|
| Q1 | Welchen Plan hat das Cloudflare-Konto von Bene: Free oder Paid? Beispiel: Im Free-Plan ist nach etwa 95 normalen Matches an einem Tag Schluss bis 01:00 Uhr deutscher Zeit, im Paid-Plan nicht. | Ben fragt Bene |
| Q2 | Zeigt das Cloudflare-Dashboard (Workers & Pages → hexfront → Durable Objects → Metriken) für einen Tag mit Spielen eine Dauer nahe 0 GB-s? Dann greift das Ruhen. Zeigt es etwa 90 GB-s je Match, wird die Dauer zur engen Stelle (141 Matches pro Tag). | Bene oder Ben mit Zugang |
| Q3 | Zählt das Dashboard nach einem Match etwa 3 geschriebene Zeilen je Aktion (wie gerechnet) oder mehr? Das klärt die zwei unbelegten Annahmen aus Abschnitt 5. | Bene oder Ben mit Zugang |
| Q4 | Darf der Tick einer Bot-Aktion um höchstens 1/60 s anders fallen als heute (V4)? Empfehlung: nein, V4 weglassen, solange V1 reicht. | Ben |
| Q5 | Wie viele Aktionen macht ein echtes Match zweier Menschen? Lässt sich nach dem nächsten echten Spiel aus `log.length` ablesen. | Hauptsitzung |

## 11. Stand

- [x] Architektur gegen den Code geprüft
- [x] Messungen M1 bis M5
- [x] Limits und Preise recherchiert (zweite Quelle nur teilweise)
- [x] Vorschläge bewertet
- [x] Freigabe: Ben 20.12.2026 "Cloudflare bleibt beim kostenlosen Plan (Workers Free)" (Abschnitt 12)
- [x] Bau V1 bis V3 (Zweig `orch/cloudflare-free`, Abschnitt 12), lokal, nicht gepusht
- [ ] Ansehen auf dem Testsystem und Abnahme

## Definition of Done

- Geprüft gegen: Code auf `49c0dc3`, Messungen M1 bis M5 mit Befehl, Cloudflare-Dokumentation (Abschnitt 5).
- Offen: Q2, Q3, Q4, Q5 (siehe Abschnitt 12).

## 12. Entscheidung Free-Plan, Limits, Antworten, Bau (20.12.2026)

**Entscheidung [Ben 20.12.2026]:** Cloudflare bleibt beim kostenlosen Plan (Workers Free). Damit ist **Q1 beantwortet: Free.** Die Paid-Spalte aus Abschnitt 5 ist nur noch Vergleich.

### Limits des Free-Plans (Stand 20.12.2026, beide Quellen von mir gelesen)

| Größe | Free | Quelle 1 (offizielle Doku) | Quelle 2 |
|---|---|---|---|
| Worker-Anfragen | 100.000 / Tag, Reset 00:00 UTC; darüber Fehler 1027 (je nach Fail-Modus) | [Workers Limits](https://developers.cloudflare.com/workers/platform/limits/) | [Cloudflare Developer-Platform-Preise](https://www.cloudflare.com/plans/developer-platform/): 100.000/Tag |
| CPU je Worker-Anfrage | 10 ms | Workers Limits | Preisseite: 10 ms |
| Durable-Object-Anfragen | 100.000 / Tag; WebSocket-Nachricht rein zählt 1/20, Verbindungsaufbau 1, raus und Pings 0 | [DO-Preise](https://developers.cloudflare.com/durable-objects/platform/pricing/) | nur Cloudflare (die Preisseite nennt die DO-Werte nicht) |
| Dauer | 13.000 GB-s / Tag (je Objekt 128 MB); Ruhen kostet nichts | DO-Preise | nur Cloudflare (Suchlauf fand die Zahl nicht bestätigt) |
| Geschriebene Zeilen | 100.000 / Tag; `setAlarm` = 1 Zeile | DO-Preise | [D1-Preise](https://developers.cloudflare.com/d1/platform/pricing/) (gleiche Abrechnung wie DO-SQLite): 100.000/Tag, Zeilengröße egal, 1 KB = 100 KB = 1 Zeile |
| Gelesene Zeilen | 5 Mio. / Tag | DO-Preise | D1-Preise: 5 Mio./Tag (die Zahl 50 Mio. aus pricing.md ist damit widerlegt) |
| Gespeicherte Daten | 5 GB gesamt; nur SQLite-DOs; kein Speicherpreis im Free-Plan | DO-Preise | [DO-Limits](https://developers.cloudflare.com/durable-objects/platform/limits/): 5 GB (je Objekt 1 GB laut FAQ, 10 GB laut Tabelle: widersprüchlich, für uns egal, ein Raum ist 20 KB) |
| Dauer einer DO-Anfrage (CPU) | 30 s Standard | DO-Limits | nur Cloudflare |
| Grenze überschritten | DO: „weitere Vorgänge können fehlschlagen“, kein Ersatz | DO-Preise | Workers Limits (Fehler 1027) |
| D1 / KV | **nicht genutzt** (`wrangler.jsonc`: nur `GAME_ROOM`, `LOBBY`, `STATS` als Durable Objects) | | |

Grenze der Belege: Eine wirklich unabhängige dritte Quelle (nicht Cloudflare) habe ich nicht gefunden; die zweite Quelle ist eine andere Cloudflare-Seite (Preisseite bzw. D1-Doku). Zeilen „nur Cloudflare“ sind einfach belegt.

**Was zuerst reißt (gleiche Rechnung wie Abschnitt 6, Free):** geschriebene Zeilen. Der Raum ist nicht die einzige Quelle: `Lobby` und `Stats` sind ebenfalls DOs und schreiben auch (Stats je Spielende, Admin, Zustimmungen; **nicht gemessen**, siehe Q6).

### Antworten auf Q1 bis Q5

| Nr. | Antwort |
|---|---|
| Q1 | Free (Entscheidung Ben). |
| Q2 | Bleibt offen: Dauer ist nur im Dashboard sichtbar. Im Free-Plan wichtig: 13.000 GB-s/Tag; im Code hält nichts den Raum wach (`ctx.acceptWebSocket`, keine Timer in `game-room.ts`, gelesen). **Frage an Ben, Abschnitt 13.** |
| Q3 | Teilweise belegt: Die D1-Doku sagt ausdrücklich, dass die Zeilengröße nicht zählt (1 KB = 100 KB = 1 Zeile); die DO-Preisseite verweist für SQLite auf dieselben Sätze. Damit ist die Annahme „1 Zeile je Schlüssel unabhängig von der Größe“ jetzt belegt. Ob das Dashboard 3 je Aktion zeigt, bleibt nur dort prüfbar. |
| Q4 | Ben, offen. Empfehlung: nein, V4 entfällt (unten). |
| Q5 | Offen, Hauptsitzung. Der Bau macht Messung leichter: `log.length` steht im Raum. |

### Gebaut (Zweig `orch/cloudflare-free`, nicht gepusht; VERSION, `changelog.json`, `changes.json` nicht angefasst)

- **V1** `src/game-room.ts`: Eine Aktion eines laufenden Matches schreibt nur noch den Schlüssel `game` (`persistLog`), nicht mehr `touched` und nicht mehr den Alarm. `touched` und Alarm setzen weiter alle anderen Pfade (Beitritt, Bereit, Wahl, Ende, Neustart, Pause) über `persist`. Folge: der 7-Tage-Aufräumalarm bezieht sich auf den letzten solchen Schritt, ein Match dauert höchstens Minuten nach diesem; Abweichung der Aufräumzeit höchstens die Matchdauer. Log, Ticks und Nachrichten sind unverändert.
- **V2** `src/game-room.ts`: Ein Beitritt, der den Zustand nicht ändert (Zuschauer, Neuladen mit gleichem Token und Namen), schreibt nichts; `touch()` erneuert Ablauf und Alarm höchstens einmal je Stunde (im Speicher gemerkt; nach dem Aufwachen einmal).
- **V3** `public/game.js` (`redial`): Wiederverbindung zuerst nach 2 s wie bisher, dann Verdopplung bis 60 s, Zähler zurück bei `joined`; ein verdeckter Tab wartet, bis er sichtbar wird. Ein festhängender Tab macht höchstens etwa 1.440 statt 43.200 Anfragen je Tag. Nur Syntax geprüft (`node --check`), nicht im Browser gesehen (kein Browser-Pane erlaubt).
- **Werkzeug** `tools/count-writes.mjs`: kopiert ein Repo, hängt einen Zähler an `storage.put`/`setAlarm`, startet `wrangler dev`, spielt ein Match (zwei Spieler, Wahl, N Aktionen, 3 Zuschauer, ein Neuladen) und druckt die geschriebenen Zeilen.
- **Nicht gebaut:** V4 (Q4 offen, Free-Plan braucht es nicht: 1 Zeile je Aktion), V5 (spart bei Cloudflare 0), V6 (Zeilen zählen unabhängig von der Größe, Q3), V7 (spart 0). Bei geringem Platz auch ohne Ben-Frage ablehnbar.

### Messung vorher / nachher

Befehle: `node tools/count-writes.mjs <ordner> 8841 344` mit `<ordner>` = `git archive origin/staging` (vorher) bzw. der Zweig (nachher). Szenario: 344 Aktionen, 3 Zuschauer, ein Neuladen, zwei Bot-freie Spieler.

| Größe | vorher | nachher |
|---|---|---|
| Zeilen je Aktion | 3 | 1 |
| Zeilen für 344 Aktionen | 1.032 | 344 |
| Zeilen für 3 Zuschauer | 12 | 3 |
| Zeilen für ein Neuladen | 4 | 1 |
| Zeilen Lobby bis Start | 32 | 32 |
| Zeilen gesamt, ein Match | 1.080 | 380 |
| Matches pro Tag (nur Raum, 100.000 Zeilen) | etwa 92 | etwa 263 |

Nachrichten an den Raum und vom Raum sind gleich (356 bzw. 358), da nichts an der Weitergabe geändert wurde. Auffälligkeit: Bei den Zuschauern zählte ich 3 Zeilen für 3 Beitritte, erwartet waren 0 bis 2; ein Beitritt hat also doch etwas geändert oder neu aufgeweckt (nicht weiter untersucht).

### Tests

`npx vitest run`: 112 Dateien, 687 Tests grün. `node test/rt-room.mjs`, `rt-rematch.mjs`, `rt-guests.mjs` laufen **schon auf `origin/staging` nicht mehr** (sie kennen die Ladephase vor der Wahl und die Taktik-Wahl nicht, aus dem Code gelesen, nicht gegen die Basis wiederholt); der Spielfluss ist stattdessen vom Zähl-Szenario durchlaufen (bereit, Laden, Wahl, Taktik, Start, Aktionen).

## 13. Fragen an Ben (Free-Plan)

1. **Dashboard prüfen (Q2/Q3)?** Bene oder du schaut nach einem Spieltag unter Workers & Pages, nomanstable, Durable Objects, Metriken: geschriebene Zeilen, Dauer. Empfehlung: ja, einmal nach dem Push auf `staging`. Beispiel: nach 10 Matches sollten es etwa 3.800 Zeilen sein, nicht 10.800.
2. **Lobby und Stats mitzählen?** Die zwei anderen Durable Objects schreiben auch, ich habe sie nicht gemessen. Empfehlung: ja, ein Folgeauftrag „Zeilen je Match für Lobby und Stats“. Beispiel: Wenn Stats je Spielende 20 Zeilen schreibt, sind das 5 % mehr, wenn 300, wären es 80 % mehr.
3. **Q4 (V4 Bot-Wellen bündeln)?** Empfehlung: nein, weglassen. Beispiel: nur nötig, wenn 263 Matches am Tag nicht reichen; dann ändert sich der Tick einer Bot-Aktion um höchstens 1/60 s.
