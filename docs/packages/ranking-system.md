# Paket: Ranking-System (Rangpunkte, Leaderboard, Ranked/Unranked)

Stand: 18.12.2026 · Art: **Recherche und Vergleich, noch kein Bau** · Branch `claude/mystifying-chandrasekhar-8d07b2` (nicht gepusht)

Alles, was nicht aus einer Quelle oder der Simulation unten stammt, ist als **Annahme** markiert.

## Problem · Intent · Goal

- **Problem:** Spiele gegen Menschen zählen heute nur als Siege/Niederlagen (`src/stats.ts`, Tabellen `users`, `matches`). Es gibt keinen Wert, der Stärke ausdrückt, und keine Rangliste über alle Spieler.
- **Intent:** Wer gewinnt, soll Kampfkraft (Rangpunkte) bekommen und in einem Leaderboard im Menü stehen. Das System soll mit wenigen und mit vielen Spielern fair sein, mit der Zeit langsamer werden und sich angleichen, ohne zu inflationieren.
- **Goal (prüfbar):** (1) Rangpunkte und Leaderboard für Discord-Konten, nur aus „Ranked“-Spielen Mensch gegen Mensch; Bot-, Tutorial-, Gast- und Einladungslink-Spiele ändern nie Punkte. (2) Die Gegnersuche fragt nach „Ranked / Unranked“; der Einladungslink zeigt sichtbar „Unranked“. (3) Messbar (Simulation unten): Mittelwert aller Punkte bleibt bei ~1000 (keine Inflation), Punkte pro Sieg sinken mit der Spielzahl, die Rangfolge nähert sich der wahren Stärke an.

## Ist-Zustand im Code (gelesen, nicht erinnert)

- `src/game-room.ts` `settle()` (Zeile ~496): zählt erst, wenn beide Browser denselben Sieger melden; überspringt Tutorial; Gäste landen in `guest_matches`; sonst `Stats.record({... kind: bot ? "bot:<stufe>" : "human" ...})`. Hier gibt es schon die Unterscheidung Bot/Mensch.
- `src/stats.ts`: Durable Object mit SQLite; `users` (wins, losses, bot_wins, bot_losses, first_seen, last_seen), `matches` (je Spieler und Spiel eine Zeile, mit `opp_uid`, `dur`, `fac`, `opp_fac`, `ver`), `match_data`. Rangpunkte passen als Spalten an `users` plus eine Verlaufstabelle.
- `src/index.ts` Zeile ~144: Schnellsuche („Quick match“); `public/start.js`: Modi `match` | `invite` | `bot`. Einladung und Schnellsuche sind schon zwei getrennte Wege, es gibt aber **noch kein Merkmal „ranked“ im Raum** (muss neu in `Stored` in `game-room.ts`).
- Aufgabe/Disconnect: `settle()` braucht zwei übereinstimmende Siegermeldungen. Was bei Verlassen eines Spiels gemeldet wird, ist **nicht geprüft** und steht unten als offene Frage.

## Quellen (mindestens zwei je Ansatz)

Wichtig: Die Websuche lieferte zu einigen Punkten nur Snippets. Wo eine Zahl nur aus einer Zusammenfassung stammt, steht „(Snippet)“; vor dem Bau die Primärquelle öffnen.

| Ansatz | Quelle 1 | Quelle 2 |
|---|---|---|
| Elo, variabler K | [FIDE Rating Regulations (K = 40 neu bis 30 Spiele, 20 unter 2400, 10 ab 2400)](https://handbook.fide.com/chapter/B022024) | [US Chess Rating System Specs 2025 (Provisorisch, Spielgewicht, Staleness)](https://new.uschess.org/sites/default/files/media/documents/us_chess_rating_system_specs-2025-07-26.pdf) und [Basic Rating Formulae, ICU](https://ratings.icu.ie/articles/16) |
| Glicko / Glicko-2 | [Wikipedia: Glicko rating system](https://en.wikipedia.org/wiki/Glicko_rating_system) (verweist auf Glickmans Papiere glicko.net) | [R PlayerRatings: glicko2](https://search.r-project.org/CRAN/refmans/PlayerRatings/html/glicko2.html) (Startwerte 1500 / RD 350 / σ 0,06, τ 0,3–1,2, Rat: mind. 10–15 Spiele je Periode) und [Lichess: Ratings are not Glicko-2](https://lichess.org/@/Toadofsky/blog/lichess-ratings-are-not-glicko-2/x1bpwn38) |
| TrueSkill / TrueSkill 2 | [Herbrich, Minka, Graepel, TrueSkill (NIPS 2006)](https://papers.nips.cc/paper_files/paper/2006/file/f44ee263952e65b3610b8ba51229d1f9-Paper.pdf) | [Minka, Cleven, Zaykov, TrueSkill 2 (MSR-TR-2018-8)](https://www.microsoft.com/en-us/research/publication/trueskill-2-improved-bayesian-skill-rating-system/) |
| Bradley-Terry | [Hunter 2004, MM algorithms for generalized Bradley-Terry models](https://projecteuclid.org/journals/annals-of-statistics/volume-32/issue-1/MM-algorithms-for-generalized-Bradley-Terry-models/10.1214/aos/1079120141.full) | [Caron & Doucet, Efficient Bayesian inference for generalized Bradley-Terry models](https://arxiv.org/pdf/1011.1761) |
| Ligen/Divisionen | [Liquipedia: Battle.net Leagues (SC2)](https://liquipedia.net/starcraft2/Battle.net_Leagues) | [Blizzard: Patch 3.4 Ladder Revamp](https://starcraft2.com/en-us/news/20166423) und [Teamliquid: SC2 ladder analysis](https://tl.net/forum/starcraft-2/118212-sc2-ladder-analysis-what-you-need-to-know) |
| Fraktions-/Rassen-Rating | [Blizzard: Patch 3.7 Separate MMR per Race](https://news.blizzard.com/en-us/article/20308080/patch-3-7-separate-mmr-per-race) | [Teamliquid: MMR per opponent's race](https://www.teamliquid.net/forum/starcraft-2/532036-mmr-per-opponents-race?page=2) (Einwand: ein Rating je Paarung braucht ~9× mehr Spiele) |
| Inflation/Deflation, geschlossener Pool | [Lichess-Forum: Rating Hyperinflation](https://lichess.org/forum/lichess-feedback/rating-hyperinflation) | [Lichess-Blog: Why chess ratings don't mean what they used to](https://lichess.org/@/Vlad_G92/blog/why-chess-ratings-dont-mean-what-they-used-to/tVDQ1LiL) (beides Community-Stimmen, keine Primärforschung) |
| Smurf/Boost/Win-Trading | [Riot: Anti-boosting and other smurfing countermeasures (Valorant)](https://playvalorant.com/en-us/news/announcements/playing-fair-anti-boosting-and-other-smurfing-countermeasures) | [Riot Support: Win Trading (Strafen: Rang/Rangliste entziehen)](https://support.riotgames.com/en-us/wild-rift/account/bannable-offenses-win-trading) und [Gamerant: Overwatch-Placement-Exploit](https://gamerant.com/overwatch-competitive-placement-rank-exploit-smurfing/) |
| Matchmaking bei kleiner Spielerzahl | [AWS GameTech: Questions of matchmaking (Wartezeit gegen Qualität)](https://aws.amazon.com/blogs/gametech/questions-of-matchmaking/) | [Microsoft PlayFab: How matchmaking works (Fenster 0,2, +0,1 alle 5 s)](https://learn.microsoft.com/en-ca/xbox/playfab/multiplayer/matchmaking/how-matchmaking-works) und [Microsoft TrueMatch](https://www.microsoft.com/en-us/research/project/truematch/) |
| Inaktivität/Verfall | [Glicko: RD wächst mit der Inaktivität (Wikipedia)](https://en.wikipedia.org/wiki/Glicko_rating_system) | [Chess.com-Forum: Glicko RD increase](https://www.chess.com/forum/view/help-support/glicko-rd-increase); SC2 setzt Rang einer Rasse nach 4 Saisons ohne Spiel zurück (Blizzard 3.7, siehe oben) |

**Lücken, offen gesagt:** Zu Rematch-Farming (zwei Freunde schieben Punkte hin und her) fand ich keine Primärquelle; die Regeln unten sind eigene Annahmen, simuliert, nicht belegt. Die genauen Glicko-c-Werte weichen zwischen Implementierungen ab (63,2 / 15 / 34), nicht verwendet.

## Vergleichstabelle

Bewertung 1 (schlecht) bis 5 (gut). Die Zahlen für Fairness und Konvergenz stützen sich bei A, B, C auf die Simulation; bei TrueSkill, Bradley-Terry und Ligen sind sie **Einschätzung aus den Quellen, nicht simuliert**.

| Ansatz | Fairness bei wenigen Spielern | Skalierung (Punkte sinken, Konvergenz) | Manipulierbarkeit (Farming, Smurf) | Aufwand im Code | Speicher je Spieler (DO-SQLite) |
|---|---|---|---|---|---|
| **A Elo, fester K=32** | 3: braucht lange, Rang schwankt dauerhaft (Fehler 56 Pkt nach 150 Spielen bei 100 Spielern) | 2: Punkte pro Sieg bleiben ~16, nie langsamer | 2 | 5 (3 Zeilen) | 5: 1 Zahl |
| **B Elo, K fällt mit Spielzahl (FIDE/USCF-Prinzip)** | 4: Neulinge bewegen sich schnell (+25 pro Sieg zu Beginn) | 5: Sieg gegen Gleichen +32 → +8, Mittel bleibt 1000 (Elo ist nullsummig) | 3: Farming begrenzbar (unten), Smurfs steigen schnell | 5 (~15 Zeilen) | 5: Rating + Spielzahl + Zeit |
| **C Glicko (Rating + RD), je Spiel** | 5: schnellste Einordnung bei Neulingen (Korrelation 0,958 bei 10 Spielern nach 30 Spielen) | 4: RD sinkt von selbst, aber Mittel driftet leicht (+5 bei 100 Spielern, nicht nullsummig); nach Boden-RD wird die Genauigkeit nicht besser | 4: Inaktivität und Unsicherheit eingebaut | 3 (~40 Zeilen, Gleitkomma-Formeln) | 4: Rating + RD (+ Zeit) |
| Glicko-2 (zusätzlich Volatilität σ) | 5 | 4 | 4 | 2: Iteration für σ, für Periodenbetrieb gebaut; Glickman rät zu 10–15 Spielen je Periode, unsere Spielerzahl ist dafür zu klein (Quelle) | 3: 3 Zahlen |
| TrueSkill / TrueSkill 2 | 5 (Einschätzung) | 5 (Einschätzung; μ−3σ als sichtbarer Wert) | 4 | 1: Faktorgraph, Message Passing; TS2 braucht Zusatzdaten (Erfahrung, Gruppen), bei 1-gegen-1 bringt es laut Paper-Zusammenfassung vor allem in Shootern mit Teams etwas | 4 |
| Bradley-Terry (alle Spiele neu schätzen) | 5 für wenige Spieler (nutzt alle Ergebnisse gleichzeitig) | 3: Neuberechnung des ganzen Pools (Zermelo/MM-Iteration, langsam konvergierend), nicht live | 3 | 1: Batch-Job, Alarm im Worker | 2: alle Spiele müssen lesbar bleiben |
| Liga/Division (SC2) über Punkte | 2 allein; **gut als Anzeige über einem Elo/MMR** (SC2 matcht nach verstecktem MMR, die Ligenpunkte zeigen nur an) | 4 | 3 | 3 | 3 |
| Ladder mit Verfall | – (Zusatz, kein Rating) | – | 4 | +1 | +1 Zeit |

## Empfehlung: **B, Elo mit fallendem K**, plus Provisorisch-Phase, Inaktivitäts-K und Ligenanzeige

Warum B und nicht C: Elo ist **nullsummig** (das, was einer gewinnt, verliert der andere), also kann die mittlere Punktzahl gar nicht inflationieren; in der Simulation blieb sie bei 1000,0 ± 1 für alle Spielerzahlen, Glicko driftete auf 998–1005. Es braucht nur drei Zahlen je Spieler, ist im Browser, im Test und im Worker mit zehn Zeilen nachrechenbar (das Spiel ist deterministisch und wird in `test/*.test.ts` geprüft), und der Spieler versteht „+8 für einen Sieg gegen einen Gleichen“. Glicko ist bei Neulingen etwas schneller (Simulation unten), das holt B durch den hohen Anfangs-K größtenteils auf (Korrelation nach 15 Spielen je Kopf bei 5000 Spielern: B 0,875, C 0,886).
Quellen für das Prinzip: FIDE (K 40 → 20 → 10, abhängig von Spielzahl und Rating) und USCF (K aus der „effektiven Spielzahl“, Provisorium).

### Parameter (Vorschlag; die Zahlen mit * sind **Annahmen**, nicht belegt)

- **Startwert:** 1000*. Skala wie Elo (400 Punkte Unterschied = 10:1 Gewinnchance).
- **K-Faktor je Spieler:** `K(n) = 16 + 48·e^(−n/20)`, n = Anzahl bisheriger Ranked-Spiele*. Das ergibt:

  | Spiel Nr. | 0 | 5 | 10 | 20 | 30 | 50 | 100 | 200+ |
  |---|---|---|---|---|---|---|---|---|
  | K | 64,0 | 53,4 | 45,1 | 33,7 | 26,7 | 19,9 | 16,3 | 16,0 |
  | Sieg gegen Gleichen | +32,0 | +26,7 | +22,6 | +16,8 | +13,4 | +10,0 | +8,2 | +8,0 |

  (gemessen mit `node sim.mjs`, Ausgabe unten). Der Boden K=16 ist nötig, sonst „friert“ ein Spieler ein und holt eine echte Stärkeänderung nie auf.
- **Provisorium/Placement (von Ben auf 3 geändert):** die ersten 3 Ranked-Spiele zählen mit hohem K, die Rangliste zeigt den Spieler erst danach (bis dahin „Platzierung 1/3“). Quelle für das Prinzip: USCF „provisional“, Valorant/Overwatch mit Platzierungsspielen; Overwatch-Beispiel zeigt aber den Exploit „alle Platzierungsspiele verlassen“ → Aufgeben zählt als Niederlage (siehe offene Fragen).
- **Inaktivität:** **kein Punktabzug** (Punkte „verfallen“ zu lassen drückt nur das Mittel und wäre eine Deflations-Quelle). Stattdessen nach 60 Tagen* ohne Ranked-Spiel wird die Spielzahl `n` für die K-Berechnung um die Hälfte gesenkt* (K steigt wieder), das ist Glickos „RD wächst mit der Pause“ in einer Zeile. Die Rangliste blendet Inaktive **nicht** aus (Ben).
- **Boden:** Rating nie unter 100* (Anzeige) – ein harter Boden erzeugt Punkte aus dem Nichts (nicht mehr nullsummig); deshalb nur Anzeigegrenze, nicht Rechengrenze. **Entschieden 22.12.2026 (Ben):** Anzeige nie unter 100 (`RANK.floor`, `shownRating`), Rechnung und Sortierung unveraendert.
- **Aufgabe/Disconnect:**  (Vorschlag überholt, siehe Antworten von Ben, Punkt 6: Aufgeben-Knopf mit Bestätigung, Trennung nach 1 Minute = Sieg für den Übrigen, Server-Disconnect = nicht gewertet.)
- **Anti-Farming (Annahme, simuliert):** Höchstens 3* gewertete Ranked-Spiele je Paar und 24 h; ab dem 4. Spiel gegen denselben Gegner im selben Zeitraum läuft es als Unranked weiter. Zusätzlich halbiert sich der Gewinn je weiterem Spiel gegen denselben Gegner (Gewicht 1/2^k). Wirkung im Test unten.
- **Matchmaking bei kleiner Basis (Annahme, Prinzip aus PlayFab/AWS):** Ranked-Suche nimmt zuerst Gegner innerhalb ±100* Punkten, das Fenster wächst alle 10 s* um 50*, nach 60 s* gilt jeder. Bei wenigen Spielern bekommt man dann notfalls einen ungleichen Gegner, aber **die Punkte skalieren mit der Gewinnerwartung** (Elo), also bringt ein Sieg gegen Schwächere wenig und die Niederlage viel.
- **Fraktions-Asymmetrie (Annahme):** **ein** Rating für alle Fraktionen, kein Rating je Fraktion. Grund: SC2 trennt je Rasse (Blizzard 3.7), aber die Teamliquid-Diskussion nennt den Preis: jede Aufteilung braucht entsprechend mehr Spiele je Wert (für jede Paarung ~9×); bei uns wären es 5 Fraktionen. Die Fraktions-Siegquote steht bereits auf der Admin-Seite; ist eine Fraktion dauerhaft ungleich stark, ist das ein Balance-Thema, kein Rating-Thema. Offen: Ben entscheidet.
- **Liga-Anzeige (optional):** Ligen (Bronze … ) als reine Anzeige über der Zahl, Schwellen nach Perzentil der aktiven Spieler (wächst mit der Basis mit), nicht nach festen Punkten – bei 10 Spielern sonst alle in derselben Liga. Nicht nötig für v1.

## Simulationsergebnis

Skript: `scratchpad/sim.mjs` (nicht im Repo; erzeugt die Zahlen unten mit `node sim.mjs`, ca. 8 s). Modell: wahre Stärke ~ N(0, 200 Punkte), Siegchance logistisch (Elo-Skala), 20 % der Spieler steigen später ein, Gegnerwahl = der ähnlichste von 12 zufällig gezogenen Kandidaten (bei 10 Spielern alle). 5 Läufe (10 und 100 Spieler), 1 Lauf (5000). **Nicht simuliert: Fraktionsunterschiede, echte Spielergewohnheiten, Aufgaben, Zeit/Inaktivität.** Fehler = Streuung (RMSE) des Rating gegen die wahre Stärke in Punkten, nach Abzug des Mittelwerts, nur Spieler mit ≥ 20 Spielen; Korrelation Rating gegen wahre Stärke.

**Konvergenz (Korrelation / Fehler in Punkten, über den Lauf):**

| Spieler | System | früh | mittel | spät | Mittel-Rating |
|---|---|---|---|---|---|
| 10 (300 Sp./Kopf) | A Elo K=32 | 0,905 / 119 | 0,965 / 72 | 0,967 / 74 | 1000,0 |
| | **B Elo K fällt** | 0,945 / 97 | 0,977 / 73 | **0,981 / 44** | 997–1001 |
| | C Glicko | 0,958 / 66 | 0,984 / 61 | 0,979 / 67 | 983–998 |
| 100 (150 Sp./Kopf) | A | 0,890 / 121 | 0,946 / 79 | 0,961 / 56 | 1000,0 |
| | **B** | 0,869 / 94 | 0,968 / 72 | 0,974 / 56 | 999–1001 |
| | C | 0,902 / 88 | 0,974 / 80 | 0,981 / 84 | 1002–1005 |
| 5000 (60 Sp./Kopf) | A | 0,843 / 127 | 0,911 / 122 | 0,940 / 93 | 1000,0 |
| | **B** | 0,875 / 104 | 0,934 / 98 | **0,962 / 80** | 999,8–1000,1 |
| | C | 0,886 / 103 | 0,939 / 93 | 0,967 / 80 | 998,4–1000,0 |

(„früh/mittel/spät“ = bei 25 %/50 %/100 % der Spiele; bei 10 Spielern 30/75/300 Spiele je Kopf, bei 100 Spielern 15/75/150, bei 5000 15/30/60. Ausgabe vollständig in `sim-out.txt` im Scratchpad.)

**Punkte pro Sieg nach Spielnummer (Mittel aller Siege):**

| Spieler | System | Spiel 1–10 | 11–30 | 31–100 | über 100 |
|---|---|---|---|---|---|
| 10 | A | +15,4 | +15,4 | +14,5 | +14,5 |
| | **B** | **+25,5** | +16,6 | +8,6 | **+7,4** |
| | C | +65,0 | +19,3 | +8,8 | +9,0 |
| 100 | A | +16,0 | +15,8 | +15,7 | +15,6 |
| | **B** | **+27,2** | +17,1 | +9,3 | **+7,9** |
| | C | +68,9 | +19,4 | +9,7 | +9,6 |
| 5000 | A | +15,9 | +15,8 | +15,8 | – |
| | **B** | **+27,2** | +17,2 | +10,5 | – |
| | C | +68,9 | +19,4 | +9,9 | – |

**Was das zeigt (nur das Gemessene):**
1. **A (fester K) wird nie langsamer** (+16 immer) und bleibt am unruhigsten: sein Fehler stagniert (10 Spieler: 72 → 74 Punkte, kein Besserwerden). Das widerspricht Bens Wunsch „wird langsamer“.
2. **B senkt die Punkte pro Sieg von +25–27 auf +8** und erreicht bei 10 Spielern den geringsten Fehler (44). Das Mittel bleibt bei 1000, weil Elo nullsummig ist.
3. **C (Glicko) ist bei Neulingen am schnellsten** (Fehler 66 gegen 97 nach 30 Spielen bei 10 Spielern), hat aber durch seinen RD-Boden von 60 bei vielen Spielen einen etwas höheren Dauer-Fehler als B (84 gegen 56 bei 100 Spielern), und sein Mittel driftet (bis +5,3) – das Gegenteil von „kein Inflation“. Das ist eine Eigenschaft meiner Wahl RD-Boden 60 (Annahme), nicht Glicko an sich; mit höherem Boden würde der Fehler fallen, die Punkte pro Sieg aber nicht langsamer.
4. **Bei 5000 Spielern mit nur 60 Spielen je Kopf** liegt der Fehler bei allen Systemen um 80–93 Punkte: das ist keine Frage des Systems, sondern der Datenmenge. Es braucht mehr Spiele je Spieler, um unter 50 zu kommen. Wer „genau“ erwartet, braucht >150 Spiele.

**Farming-Test** (A gewinnt 50 Spiele in Folge gegen denselben Freund B; Start beide 1000, System B, 10 Spiele pro Tag):

| Regel | A | B |
|---|---|---|
| ohne Regel | 1253 | 747 |
| max. 3 gewertete Spiele je Paar und Tag | 1156 | 844 |
| Gewicht je Wiederholung 1/2^k | 1122 | 878 |

Eine einzelne Regel verhindert Farming nicht, sie begrenzt es: bei „3 je Tag“ sind es immer noch +156 in 5 Tagen. Ein Freund, der absichtlich verliert, gibt sein eigenes Rating ab (nullsummig); wer das mit einem Zweitkonto macht, „parkt“ Punkte im Zweitkonto (das ist ein Smurf-/Boost-Vorgang, Riot nennt das Win-Trading und bestraft mit Entzug von Rang und Rangliste). Beides lässt sich nicht vollständig technisch ausschließen, nur teurer machen; ein Mensch (Ben) kann auf der Admin-Seite Konten aus der Rangliste nehmen.

## Antworten von Ben (18.12.2026, in der Sitzung gestellt) und was noch offen ist

Entschieden (gilt für den Bau, hat Vorrang vor den Vorschlägen oben):

1. **Anzeige:** nur die Zahl (Start 1000), keine Ligen in v1.
2. **Placement:** **3** Einrang-Spiele (nicht 10). Bis dahin „Platzierung n/3“, danach in der Rangliste. Hinweis: Bei nur 3 Spielen ist der Rang noch ungenau (Simulation: Fehler nach 15 Spielen ~100 Punkte); der hohe Anfangs-K sorgt dafür, dass sich der Wert danach schnell nachzieht. Dass er nach 3 Spielen schon in der Liste steht, ist Bens Entscheidung.
3. **Inaktivität:** kein Punktabzug, K steigt nach 60 Tagen Pause wieder. Spieler mit Pause **bleiben in der Rangliste** (nur Admin-Sperre, kein Ausblenden).
4. **Fraktionen:** ein Rating für alle.
5. **Anti-Farming:** höchstens 3 gewertete Spiele je Paar und 24 h, Gewinn halbiert sich je Wiederholung. **Muss im Spiel sichtbar sein:** z. B. beim Suchen/Lobby „Du hast heute schon 3 Ranked-Spiele gegen X; weitere laufen unranked“ und in der Suche ein Hinweis, damit man sich nicht wundert, wenn man keinen Gegner findet (Ben: „man soll sich nicht wundern, wenn man auf einmal keinen Gegner findet“).
6. **Aufgabe und Verbindung:**
   - Im Spiel gibt es einen Aufgeben-Knopf oben links; das Aufgeben muss bestätigt werden (ebenso vor dem Gang ins Menü während eines Ranked-Spiels).
   - Trennt ein Spieler die Verbindung und das Spiel läuft schon **länger als 1 Minute**, **gewinnt der übrig gebliebene** Spieler.
   - Bei einem **Server-Disconnect** (nicht die Schuld eines Spielers) wird das Spiel gar nicht gewertet.
   - Unklar, nicht von Ben gesagt: Trennt jemand in den ersten 60 s, zählt das Spiel nicht (Annahme).
7. **Suchfenster:** wächst (±100 Punkte, alle 10 s +50, nach 60 s jeder). Die Zahlen sind Annahmen.
8. **Matchhistorie (neu, von Ben):** Jeder Spieler bekommt eine bessere Matchhistorie, in der man **Ranked und Unranked filtern** kann, Siege und Niederlagen sieht und sich ein Spiel nochmal in den Statistiken ansehen kann. Das gibt es heute teilweise (`stats-view.js`, `showMatchEnd` mit `readonly`, acht Filter laut `CLAUDE.md`); es kommt ein Filter „Ranked / Unranked / Alle“ dazu, dazu die Rating-Änderung je Spiel.
9. **Admin-Sperre:** Ben kann Konten aus der Rangliste nehmen und deren Punkte per `rank_log` zurückrechnen.

**Entscheidungen Ben 20.12.2026:**
- **Server-Abbruch zählt nicht:** Bricht ein Spiel durch den Server ab (Deploy, Serverfehler, Raum verloren; nicht ein Spieler, der geht), wird es nicht gewertet: kein Rating-Wechsel, keine Historienzeile, als „abgebrochen“ markiert.
- **Ranked nur mit Discord:** bleibt Pflicht, Gäste werden nie gewertet.

**Gebaut (Branch `orch/ranking-rules`, auf `staging` ab V401):**
- Server-Abbruch erkannt in `game-room.ts` (`dropCheck`): ein laufendes Spiel Mensch gegen Mensch gilt als abgebrochen, wenn beide Verbindungen innerhalb von `DROP_TOGETHER_MS` (5 s) wegfallen oder der Close-Code 1011 bis 1014 (Serverfehler/Neustart) ist. Dann `g.aborted`, `g.counted = true` (spätere „over“-Meldungen zählen nie), `Stats.recordAborted` (Tabelle `aborted_matches`, Spalte `ranked`), Zustandsfeld `aborted`. Admin-Seite zeigt „Abgebrochen durch Server (nicht gewertet)“ und „davon Ranked“. Messprotokoll-Eintrag `ranking-abbruch`.
- Nachrechnen korrigiert (Altfehler, schon in `staging` V401): `matches.rsearch` merkt dauerhaft, ob ein Spiel aus der Ranked-Suche kam; `rankRebuild` liest nur diese Spiele, Einladungsspiele zählen nie. Einmalige Neuberechnung beim ersten Start (`rank_v2`), Messprotokoll `ranking-neuberechnung`. Test `rt-rank.mjs` ist damit grün.
- Gäste: schon erzwungen. `/api/match?ranked=1` ohne Anmeldung gibt 401 (`index.ts`); `settle()` setzt `ranked` nur mit beiden Konten, `Stats.record` rechnet nur mit `r.uids[0] && r.uids[1]`; ein Gast im Ranked-Raum macht das Spiel unranked (Test `test/rt-abort.mjs`, Fall 3).
- Ein Spieler, der allein geht, ist kein Server-Abbruch: Heute wird das Spiel dann nicht gezählt, weil die zweite Siegermeldung fehlt (`settle()` wartet), also ohne Markierung.

**Noch nicht gebaut (Ben 18.12., Punkt 6):** Aufgeben-Knopf samt Bestätigung, „Trennung nach über 1 Minute: der Rest-Spieler gewinnt“, Anti-Farming-Hinweis im Spiel. Dafür fehlt im Code jede Grundlage (`grep` nach forfeit/aufgeben: keine Treffer).

**Offen:**
- **Rating-Boden** (Anzeige nie unter 100, Rechnung läuft weiter): **entschieden 22.12.2026 (Ben): nur Anzeige**, umgesetzt V528 (Karte `rating-untergrenze`).
- Trennt ein Spieler in den ersten 60 s, zählt das Spiel nicht (Annahme, von Ben nicht bestätigt; heutiges Verhalten ohnehin „nicht gezählt“).
- Gewinn durch Gegner-Abbruch mit voller Punktzahl (Annahme: ja), erst relevant, wenn die Aufgabe-Regel gebaut wird.
- Die 5-Sekunden-Regel für „beide gleichzeitig“ ist eine KI-Annahme und am echten Deploy nicht gemessen.

## Bau-Plan (erst nach Bens Antworten; Push nur auf `staging`, VERSION hochzählen)

1. **Datenmodell (`src/stats.ts`):** Spalten an `users`: `rating REAL DEFAULT 1000`, `rgames INTEGER DEFAULT 0` (gewertete Ranked-Spiele), `rlast INTEGER` (Zeit des letzten Ranked-Spiels); Index auf `rating`. Neue Tabelle `rank_log (match_id, uid, ts, before, after, delta, opp_uid, k)` für Nachvollziehbarkeit und Rücknahme (Konto aus der Rangliste nehmen). Neue Spalte `matches.ranked INTEGER`. Neue Methode `rankRecord(...)` im selben Aufruf wie `record`, **atomar** (ein Durable Object ⇒ keine zwei Schreiber), mit `INSERT OR IGNORE` auf Spiel-ID gegen Doppelzählung. Reine Rechenfunktion `public/rank.js` (kein DOM, wie `stats-filter.js`) mit Test `test/rank.test.ts` (Nullsumme, K-Verlauf, Anti-Farming-Grenze).
2. **Raum (`src/game-room.ts`):** Feld `ranked: boolean` in `Stored`, gesetzt von der Schnellsuche (`index.ts`) beim Zusammenführen nur wenn **beide** Ranked gewählt haben; der Einladungslink setzt es nie. In `settle()`: Punkte nur wenn `ranked && kind === "human" && beide uid vorhanden` (Bot, Tutorial, Gast, Einladung → nie). Nicht beide Browser einig ⇒ wie heute nicht gezählt.
3. **Gegnersuche (`public/start.js`, `src/index.ts`):** zweite Auswahl nach „Gegner suchen“: Ranked / Unranked (Ranked nur mit Discord-Anmeldung; für Gäste ausgegraut mit Hinweis). Zwei getrennte Warteschlangen (Ranked, Unranked) mit wachsendem Punktefenster (oben). Texte nur Deutsch und Englisch.
4. **Einladungslink:** Karte zeigt sichtbar „Unranked – zählt nicht für die Rangliste“ (Deutsch/Englisch), ebenso in der Lobby des Einladungsspiels.
5. **Matchhistorie:** Filter Ranked/Unranked/Alle und Rating-Änderung je Spiel (`stats-filter.js`, `stats-view.js`, Spalte `matches.ranked`).
5b. **Leaderboard im Menü:** neue Seite/Reiter in der Statistik (`public/stats-view.js`, `src/index.ts` Route `/api/leaderboard`, Top 100, mit Name, Avatar, Rating, Siege/Niederlagen, nur Spieler mit abgeschlossener Platzierung, 3 Spiele); eigene Zeile immer sichtbar. Ergebnis auf der Endseite: „+12 · Rating 1043“ (nur bei Ranked).
6. **Anti-Farming und Missbrauch:** Paarbegrenzung, Mindestdauer, Aufgeben-Knopf oben links mit Bestätigung (auch vor „zurück ins Menü“), Trennung > 1 min = Sieg des Übrigen, Server-Disconnect = nicht gewertet, Hinweis „weitere Spiele gegen X laufen unranked“ in Suche und Lobby; Admin kann ein Konto aus der Rangliste nehmen und Punkte per `rank_log` zurückrechnen.
7. **Admin-Seite folgt dem Spiel (CLAUDE.md):** im selben Zug `public/admin-page.html` (Ranked-Anteil, Rating-Verteilung, Spiele je Paar, Auffälligkeiten), `src/stats.ts` (Zählung), `public/messprotokoll.json` (Eintrag: ab wann Rang gezählt wird, was nicht nachträglich geht), Karte in `public/changes.json` (Status `test`, auch nach `main` als Karte).
8. **Tests:** `npx vitest run`, neuer `test/rank.test.ts`, Raum-Test analog `node test/rt-room.mjs` (Einladung zählt nie), Admin-Namenstest; Bildschirmabnahme Menü/Leaderboard in 1600×900.
9. **Testsystem prüfen** (`nomanstable-test`), dann gemeinsame Abnahme Ben und Bene wie in `CLAUDE.md`; nach `main` nur mit beiden Zustimmungen.

Speicherabschätzung (Annahme, nicht gemessen): `users` +24 Byte je Spieler; `rank_log` ca. 60 Byte je Spieler und Spiel. 5000 Spieler × 100 Spiele ≈ 30 MB, weit unter dem Limit eines Durable Objects mit SQLite (nicht geprüft, Limit vor dem Bau in der Cloudflare-Doku nachlesen).

## Stand

- Recherche und Simulation: fertig. Bau: Ranking V401 (Rangpunkte, Ranked-Suche, Leaderboard, Admin-Sperre, Nachrechnen) auf `staging`; Server-Abbruch-Regel 20.12.2026 auf Branch `orch/ranking-rules` (nicht gepusht).
- Tests: `test/rt-abort.mjs` (Server), `test/rt-rank.mjs`, `npx vitest run`.
- Geprüft gegen: `src/game-room.ts`, `src/stats.ts`, `src/index.ts`, `src/lobby.ts`, `public/rank.js`, `CLAUDE.md` · Offen: siehe „Offen“ oben.
