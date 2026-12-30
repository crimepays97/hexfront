# Auswertung für die Balance (Datenvertrag)

**Problem:** Die Admin-Seite zeigt nur grobe Summen; es fehlt, welche Fraktion, Einheit, Forschung und später welches Loadout zu stark, zu schwach oder ungespielt ist.
**Intent:** Nach Live-Daten balancen, ohne Scheingenauigkeit aus wenigen Spielen.
**Goal:** Je Partie ein Datensatz; `GET /api/admin/balance` liefert gefilterte Quoten mit Spielzahl, Vertrauensbereich und Kennzeichen „noch nicht aussagekräftig“.

## Grundlagen (Recherche)
- Riot bewertet Stärke nach Siegquote und Bann-/Wahlrate je Spielstärke, nicht mit einem Gesamtwert; wo zu wenige Spiele vorliegen, wird die Siegquote nicht verwendet: [Champion Balance Framework](https://www.leagueoflegends.com/en-us/news/dev/dev-champion-balance-framework/). → Filter Spielstärke, Mindestzahl, Nutzungsquote neben Siegquote.
- Für Anteile empfiehlt das NIST-Handbuch das Wilson-Intervall (auch bei kleinen Zahlen brauchbar): [NIST 7.2.4.1](https://www.itl.nist.gov/div898/handbook/prc/section2/prc241.htm). → jede Quote trägt `lo`/`hi` (95 %).

## Vorläufige Entscheidungen
- **Mindestzahl 50** Partien je Quote (bei 50 ist der Bereich noch etwa ±14 Punkte, bei 100 ±10, bei 400 ±5). Per `minN` 10 bis 1000 änderbar.
- **„Zu stark“:** genug Partien und die ganze Spanne über 50 % (`lo > 0.5`). **„Zu schwach“:** `hi < 0.5`. **„Spielt keiner“:** mindestens `minN` Gelegenheiten und Nutzungsquote unter 5 %.
- **Kurz und einseitig (vorläufig):** Aus den Quoten bleiben Partien unter 120 s (`excluded.short`; die Admin-Seite wertet unter 2 min schon als Abbruch) und Ergebnisse, die nur der behauptete Sieger meldet (`excluded.unconfirmed`). Bestätigt sind: beide melden denselben Sieger, der Verlierer meldet seine Niederlage, Sieg durch Weggehen (Server entscheidet), Bot-Partie. Begründung aus dem Code (Live-Zahlen gibt es noch nicht): jeder Browser meldet das Ende selbst, sobald seine Simulation es sieht (`overDue` in `game.js`), eine ehrliche Partie liefert also zwei Meldungen, außer ein Tab ist geschlossen, getrennt oder im Hintergrund. Aufgeben gibt es nicht; wer ohne Ende geht, erzeugt gar keine Meldung. `all=1` zählt beides mit. Zwei Konten, die sich absprechen, erkennt das nicht.
- Spielzeit und gemeldeter Tick sind auf die Serveruhr begrenzt. `ts` ist auf die volle Stunde gerundet, `id` ist eine eigene Zufallszahl (kein Bezug zur Match-Historie der Konten).
- **Nur bekannte Schlüssel:** Fraktionen, Einheiten, Forschungen, Gebäude, Sonderschläge und Loadout-Wahlen stehen auf Listen aus den Spieldaten (`balance-record.ts`). `LOADOUT_CHOICES` ist leer, bis es Loadouts gibt.
- **2 gegen 2** (`mode=duo`, nie mit Classic vermischt): `seats` hat vier Einträge (Platz i spielt für Seite i % 2). Einheitenzahlen gibt es nur je Seite; ein Platz bekommt die Karten, die er selbst bestellt hat (beide: je die Hälfte der Anzahl). Eine Seite „nutzt“ etwas, wenn einer der Partner es nutzt. Keine `matchups`, keine Spielstärke; `kind` ist `bot`, sobald ein Bot mitspielt (also mit `kind=bot` abfragen), sonst `link`.
- **Drogenlabor (`meth`), Waffenfabrik (`fact`), Flugplatz (`air`) und die Wälle (`bag`, `hes`)** kommen aus dem, was der Spieler wirklich gesetzt hat (`detail.placed` der Endmeldung, `st.placed` der Simulation); abgelehnte Bestellungen zählen nicht. Datensätze ohne diese Angabe (älterer Stand) zählen bei diesen Zeilen auch nicht als Gelegenheit.
- **Gelisteten wird nur, was eine Partie bauen und erfassen kann:** ohne Forschungszentrum, Satellitenstation (Nebel aus) und versteckte Forschung; Chipfabrik und Drogenlabor nur bei den Fraktionen, die sie haben (`test/balance-lists.test.ts`).
- **Tauziehen** (`mode=tug`, nie mit anderen vermischt): Die Partie läuft nur im Browser; er meldet am Ende und beim Verlassen einmal `POST /api/tug-report` (`public/balance-tug.js`, `src/balance-tug.ts`). Immer gegen den Computer: die Ansicht schickt nur `mode=tug`, `kind` wird dort nicht beachtet (`filters.kind` ist `["bot"]`). Ein Eintrag je Partie mit einem Platz (dem Spieler), `bot` ist die Computerstärke; der Computer selbst wird nicht gezählt.
  - `units`: bestellte Karten und Stellungen (`mg`, `pak`, `mor`) mit Anzahl (netto) und Zeit der ersten Bestellung, Gelegenheit nur mit der Karte im Loadout; `loadouts`: je Karte, wie oft sie gewählt wurde; `buildings`: `worker`, `workerup`, `tier2` bis `tier4`; `powers`: `trench` (Zündungen); `factions`, `matchups`, `research` leer bzw. ohne Partien.
  - Die Siegquote ist die des Spielers, der etwas genutzt hat. „Zu stark/schwach“ misst sich an `baseline` (Anteil gewonnener Partien überhaupt), nicht an 50 %. `overtime` zählt Partien über die Verlängerungsmarke (12:00). Aufgeben = Niederlage (`endings.forfeit`, gemeldet im Moment der Aufgabe), Verlassen ohne Aufgabe = `excluded.aborted`, Unentschieden = `excluded.unrated`. Spielstärke gibt es nicht.
  - **Vertrauen (vorläufig):** Gäste dürfen melden (die meisten spielen ohne Konto, sonst gäbe es kaum Zahlen); weder Name noch Konto noch Adresse wird gespeichert. Angenommen wird nur von der eigenen Seite (`Origin`), bis 4 KB, nur bekannte Schlüssel und Zahlen in Grenzen (Dauer 5 s bis 20 min), je Absender 20 s Abstand und 20 je Stunde (Gäste: IPv4-Adresse bzw. IPv6-Netz /64; Angemeldete: das Konto), dazu je Stunde höchstens 500 Meldungen von Gästen und getrennt 500 von Angemeldeten (im Speicher der Stats-Instanz). Deckel je Stunde statt je Tag, damit Fluten nur die laufende Stunde sperrt und Angemeldete nie mit den Gästen ausfallen; wer dauerhaft aus vielen Netzen sendet, kann Gäste trotzdem jede Stunde neu verdrängen und bis 12.000 Zeilen am Tag erzeugen. Die Dauer kann der Server nicht nachprüfen, und wer will, kann erfundene, aber plausible Meldungen schicken: die Zahlen sind ein Hinweis, kein Beweis. `ver` ist die Version des Servers bei Eingang.
- **Spiegelpartien:** Die Fraktions-Siegquote zählt nur Partien mit zwei verschiedenen Fraktionen. Bei Einheiten, Forschungen, Gebäuden und Loadouts zählt die Siegquote nur Partien, in denen genau eine Seite sie genutzt hat (nutzen beide, sagt das Ergebnis nichts). Die Nutzungsquote zählt alle.
- Einheiten-Quoten sind ein Zusammenhang, keine Ursache (teure späte Einheiten sieht man eher bei dem, der ohnehin vorne liegt). Deshalb steht `medianSec` dabei.
- **Spielstärke:** Ranglisten-Punkte beider Plätze vor der Partie, nur ab 5 Ranglisten-Spielen; Mittelwert. `low` < 975, `mid` 975 bis 1074, `high` ≥ 1075.
- **Bot-Partien** sind ohne `kind=bot` draußen. Tutorial und Partien mit Test-Cheat (Geld schenken) werden nicht gezählt.
- Alte Partien (vor dieser Erfassung) werden nicht nachgetragen.

## Datensatz je Partie
Tabelle `balance_matches(id TEXT PRIMARY KEY, ts INTEGER, ver INTEGER, mode TEXT, data TEXT)` plus Index auf `(mode, ts)`, neu in der `Stats`-Datenbank. Bestehende Tabellen bleiben unverändert. Höchstens zwei Schreibzugriffe je Partie (erste Meldung, zweite Meldung). Keine Konto-IDs, keine Namen.

`data` (JSON):

| Feld | Inhalt |
|---|---|
| `id`, `ts` | eigene Zufalls-ID; Zeitpunkt auf die Stunde (ms) |
| `ver` | Regelversion, mit der gespielt wurde |
| `mode` | `alt` (Classic), `classic` (Endless Spawn), `duo` (2 gegen 2) oder `tug` (Tauziehen) |
| `kind` | `ranked` (Rangliste), `normal` (Gegnersuche ohne Wertung), `link` (Einladung), `bot` |
| `bot` | Bot-Stufe oder `null` |
| `end` | `normal`, `forfeit` (weggegangen und verloren), `aborted` (Server), `unrated` (keine Antwort), `disputed` (Meldungen widersprechen sich) |
| `winner` | 0, 1 oder `null` (bei `aborted`, `unrated`, `disputed`) |
| `dur` | Spielzeit in Sekunden |
| `checked` | 1 beide Browser melden dieselben Zahlen, 0 nur ein Bericht, -1 Berichte weichen ab (dann keine Einheitenzahlen) |
| `confirmed` | `false`: nur der behauptete Sieger hat gemeldet |
| `rating` | `[Punkte oder null, Punkte oder null]` |
| `seats[2].fac` | Fraktion |
| `seats[2].loadout` | `{einheit: wahl}` oder `null`. Heute immer `null`; die Lobby setzt es später (`GameRoom` Feld `loadouts`) |
| `seats[2].tactics` | die zwei gewählten Sonderschläge oder `null` |
| `seats[2].units` | `{karte: [anzahl, ersteSekunde]}` Einheiten und Befestigungen; Anzahl erschienen bzw. gesetzt; Sekunde = erste Bestellung laut Server-Protokoll |
| `seats[2].research` | `{forschung: sekunde}` |
| `seats[2].build` | `{gebäude oder ausbau: sekunde}` |
| `seats[2].powers` | `{strike/nuke/gunship/emp: anzahl}` |

Browser-Werte werden begrenzt: nur bekannte Schlüssel, Anzahl höchstens 5000, Sekunden 0 bis Spieldauer.

## Schnittstelle
`GET /api/admin/balance`, nur Konten aus `ADMIN_UIDS` (401 abgemeldet, 403 nicht freigegeben).

| Parameter | Werte | Standard |
|---|---|---|
| `mode` | `alt`, `classic`, `duo`, `tug` | `alt` |
| `ver` | Zahl, oder `verFrom` / `verTo` | alle |
| `days` | 1 bis 3650, oder `from` / `to` (ms) | alle |
| `kind` | Liste aus `ranked,normal,link,bot` | `ranked,normal,link` |
| `skill` | `all`, `low`, `mid`, `high` | `all` |
| `minN` | 10 bis 1000 | 50 |
| `all` | `1` = auch zu kurze und unbestätigte Partien | aus |
| `demo` | `1` = erfundene Beispieldaten (`"demo": true`), nie mit echten gemischt, nichts wird gespeichert | aus |

Gelesen werden je Abfrage höchstens die 5000 neuesten Partien des Modus (`window`); `truncated: true` heißt, ältere bleiben unberücksichtigt, auch wenn der Versions- oder Zeitfilter nach ihnen fragt. `versions` zählt innerhalb dieses Fensters.

### Antwort
```json
{
  "demo": false, "generatedAt": 1798675200000, "minN": 50,
  "filters": { "mode": "alt", "verFrom": null, "verTo": null, "from": null, "to": null, "kind": ["ranked","normal","link"], "skill": "all" },
  "versions": [ { "ver": 753, "matches": 120 } ],
  "matches": 118, "window": 5000, "truncated": false,
  "excluded": { "aborted": 1, "unrated": 0, "disputed": 1, "short": 4, "unconfirmed": 2 },
  "unfinished": 7,
  "endings": { "normal": 115, "forfeit": 3 },
  "checked": { "both": 90, "single": 25, "mismatch": 3 },
  "duration": { "medianSec": 612, "buckets": [ { "fromSec": 0, "n": 2 }, { "fromSec": 300, "n": 40 } ] },
  "factions": [ { "key": "aegis", "games": 80, "pickRate": 0.34, "mirrors": 6, "n": 68, "wins": 41, "rate": 0.603, "lo": 0.484, "hi": 0.711, "enough": true, "verdict": "even" } ],
  "matchups": [ { "a": "aegis", "b": "cartel", "n": 22, "wins": 13, "rate": 0.591, "lo": 0.387, "hi": 0.767, "enough": false } ],
  "units": [ { "key": "snp", "faction": "aegis", "eligible": 80, "used": 31, "useRate": 0.388, "both": 2, "n": 29, "wins": 17, "rate": 0.586, "lo": 0.407, "hi": 0.745, "enough": false, "avgCount": 6.2, "medianSec": 214, "verdict": "unclear" } ],
  "research": [ { "key": "junta", "faction": "cartel", "…": "wie units, ohne avgCount" } ],
  "buildings": [ { "key": "chip", "faction": null, "…": "wie research" } ],
  "powers": [ { "key": "nuke", "faction": null, "…": "wie research, mit avgCount" } ],
  "loadouts": [],
  "summary": {
    "tooStrong": [ { "type": "unit", "key": "snp", "faction": "aegis", "rate": 0.64, "lo": 0.55, "hi": 0.72, "n": 120 } ],
    "tooWeak": [], "unused": [ { "type": "unit", "key": "bos", "faction": "cartel", "useRate": 0.01, "eligible": 90 } ]
  }
}
```
- Anteile 0 bis 1. `n` = Partien, aus denen die Quote gerechnet ist; steht immer daneben. `rate`, `lo`, `hi` sind `null`, wenn `n` = 0.
- `enough: false` ⇒ Anzeige „noch nicht aussagekräftig“, `verdict: "unclear"`. `verdict`: `strong`, `weak`, `even`, `unclear`, `unused`.
- `faction` ist bei Einheiten, die mehrere Fraktionen haben, die Heimat-Fraktion; bei Forschungen/Gebäuden/Sonderschlägen für alle `null`. Forschungen und Einheiten sind je Schlüssel eine Zeile.
- `unfinished`: gestartete Partien ohne Ende, älter als 90 Minuten (nur Versions- und Zeitfilter).

## Lücken (vorläufig)
- Tauziehen: ein geschlossener Tab meldet nur, wenn der Browser `pagehide` noch zustellt; das Tutorial wird nicht gezählt.
- Ausbaustufen von Flugplatz, Waffenfabrik und Drogenlabor zählen nicht einzeln (nur der Bau).
- `units.medianSec` ist die erste Bestellung laut Server-Protokoll; eine abgelehnte Bestellung zählt dabei mit (etwas zu früh).
- `unfinished` enthält auch Server-Abbrüche und reicht höchstens 7 Tage zurück (so lange bleiben laufende Spiele gespeichert).
- `kind=bot`, Sieg durch Weggehen und Server-Abbruch sind nur durch Rechentests abgedeckt, nicht im Serverlauf.

## Vor der Auslieferung
Karte `auswertung` in `public/changes.json` anlegen (sonst schlägt `changes-coverage` an). Changelog und `VERSION` nur, falls die Seite für Spieler sichtbar würde; die Erfassung ändert keine Regeln. `public/messprotokoll.json`: neuer Eintrag „Balance-Datensatz je Partie“ mit Datum des Pushs (vorher nichts nachtragbar).

## Prüfen
`npx vitest run test/balance-numbers.test.ts test/balance-record.test.ts`; Serverlauf `test/rt-balance.mjs` (Kopf der Datei).

## Stand
Vertrag, Erfassung und Schnittstelle gebaut (30.12.2026). Laufzeit dieses Bau-Laufs etwa 15 Minuten; Token nicht messbar.
