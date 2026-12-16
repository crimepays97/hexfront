# Paket: Spielerstatistik tief und filterbar, Match-Historie, Warnhinweis

- **Problem:** Die Statistikseite im Menü (Discord-Anmeldung, Summen, Gegner, Rangliste, letzte 15 Spiele) kennt nur Gesamtsummen. Man kann nichts eingrenzen (Zeitraum, Bot oder Mensch, Fraktion, Ergebnis), und ein beendetes Spiel lässt sich nach dem Verlassen nicht mehr ansehen. Weil das Spiel sich laufend ändert, sind alte Zahlen außerdem nicht mehr aussagekräftig, und das sieht man nirgends.
- **Intent:** Jeder angemeldete Spieler soll sein Spiel nachvollziehen und mit Freunden vergleichen können, ohne dass alte Regeln die Zahlen verfälschen.
- **Goal (prüfbar):**
  1. Oben auf der Statistikseite steht eine rote Warnung: Die Statistik wird immer wieder zurückgesetzt, weil am Spiel gearbeitet wird; ältere Kämpfe sind für das aktuelle Spiel nur eingeschränkt aussagekräftig.
  2. Filter: Zeitraum (heute, 7 Tage, 30 Tage, alles), Gegnerart (alle, Menschen, Bots, je Bot-Stufe), Ergebnis, eigene Fraktion, gegnerische Fraktion, Regelversion (nur aktuelle oder alle), Dauer (kurz, mittel, lang), Gegner (Name). Alle Zahlen der Seite (Überblick, Wirtschaft, Einheiten, Rekorde, Gegner) rechnen sich aus den gefilterten Spielen neu.
  3. Neue Auswertungen: Siegquote je Fraktion und je Gegner-Fraktion, Entwicklung über die Spiele (Siegquote gleitend, Abschüsse, Einnahmen je Spiel), Einheiten-Tabelle sortierbar.
  4. Match-Historie: jedes gezählte Spiel bleibt dauerhaft in der Liste (Datum, Gegner, Fraktionen, Ergebnis, Dauer, Version). Klick öffnet die Auswertung des Spiels noch einmal (Zahlen und Verlauf, wie am Spielende), nur zum Ansehen.
  5. Der Discord-Login bleibt wie er ist. Auf der Live-Seite fehlen noch die drei Geheimnisse (`/api/me` liefert `discord: false`); das richtet der Besitzer des Cloudflare-Kontos ein (`docs/packages/discord-live-einrichten.md`).

## Plan

1. **Server (`src/stats.ts`):** je Spiel zusätzlich speichern: Fraktion des Spielers und des Gegners, Regelversion (`VERSION`), die Kennzahlen-Tabelle des Spielers (`flat`) und eine Detail-Zeile mit dem Material der Endseite (Verlauf `series`, Ereignisse `events`, Kampfkraft, beide Tabellen, Namen, Dauer). Neuer Weg `GET /api/stats/matches` (kompakte Liste der eigenen Spiele) und `GET /api/stats/match?id=` (Detail, nur für Teilnehmer).
2. **Raum (`src/game-room.ts`):** der Browser schickt mit `over` ein `detail`-Objekt (Größe und Form geprüft); beim Zählen geht es mit Fraktionen und Version an `Stats.record`.
3. **Rechnung (`public/stats-filter.js`, rein, ohne DOM):** Filter anwenden, aus Zeilen ein Profil im selben Format wie `full()` bauen, Fraktions- und Verlaufs-Auswertungen. Test in `test/stats-filter.test.ts`.
4. **Oberfläche (`public/stats-view.js`, `stats-view.css`):** Warnbanner, Filterleiste, neue Abschnitte, Historie-Liste, Detail-Ansicht (`showMatchEnd` mit `readonly`).
5. **Prüfung:** `npx vitest run`, `node test/rt-stats.mjs` gegen den Dev-Server (zwei Fake-Konten, Spiel zählen, Historie, Detail), Screenshots der Seite.

## Stand

- 17.12.2026 gebaut und lokal geprüft (nicht gepusht): Server (`src/stats.ts`: Spalten `fac`, `opp_fac`, `ver`, `flat`, `seat`, Tabelle `match_data`; Wege `/api/stats/matches`, `/api/stats/match`), Raum (`cleanDetail`, `detail` im `over`), Rechnung `public/stats-filter.js`, Oberfläche in `stats-view.js`/`.css` (rote Warnung, acht Filter, Fraktions-Siegquoten, vier Verlaufs-Diagramme, Historie mit „Auswertung“ nur zum Ansehen). Gemessen: `npx vitest run` 366/366 (neu `test/stats-filter.test.ts`), `node test/rt-history.mjs` und `node test/rt-stats.mjs` gegen den Dev-Server grün, Browser mit Testkonto (15 Spiele): gefilterte Summen = Server-Summen, Auswertung eines echten Bot-Spiels öffnet mit Zahlen und Verlauf. Nicht getestet: zwei echte Discord-Konten, Fenster unter 760 px, Live-Seite (dort fehlen die Discord-Geheimnisse).
- Alte Spiele (vor diesem Paket) haben keine Einzel-Tabellen: Sie zählen in den Gesamtsummen ohne Filter weiter, bei aktiven Filtern nur als Sieg/Niederlage, ohne Detailzahlen und ohne Auswertung zum Öffnen.

## DoD

- Tests grün, Screenshots der Seite (Warnung, Filter, Historie, Detail), Zahlen der gefilterten Ansicht gegen die ungefilterte Summe gegengeprüft.
