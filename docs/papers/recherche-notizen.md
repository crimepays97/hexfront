# Recherche-Notizen Bot-Training (Rohfassung, Stand 14.12.2026)

Drei Recherche-Läufe (Trainingsverfahren, Black-Box-Optimierung, Auswertung/Theorie). Gelesen wurden Abstracts und Suchergebnisse, keine Volltexte. Was nicht belegt ist, steht als **Schätzung** oder **Lücke**.

## A. Verfahren für Spiel-Bots und ihre Eignung für Hexfront

| Verfahren | Kern | Aufwand laut Quelle | Eignung |
|---|---|---|---|
| AlphaStar, Liga-Training | Haupt-Agenten gegen alle, Exploiter suchen Schwächen, Start per Imitation | Hunderte Beschleuniger über Monate (384 TPUs laut Presse; SCC-Paper erreicht Ähnliches mit etwa einer Größenordnung weniger) | Verfahren: gering. Idee „Exploiter als Prüfer“: hoch |
| OpenAI Five, PPO + Self-Play | fast nur Self-Play, Teil der Partien gegen frühere Versionen (20 % laut Übersichtsarbeit, aus zweiter Hand) | 10 Monate, ca. 2 Mio. Frames je Batch | gering; Idee „auch gegen ältere Versionen“: hoch |
| AlphaZero / MCTS | Self-Play aus den Regeln, Netz + Suche | 24 h für Schach/Shogi/Go auf großer Hardware | gering bis mittel (Netz, Rollouts, Browser-Vorgabe) |
| Portfolio-/Skript-Suche (microRTS, Puppet Search) | Skripte als Bausteine, Parameter per Hill-Climbing oder Playout bewertet | läuft ohne GPU | hoch |
| Gym-μRTS (RL im Kleinen) | PPO auf kleiner RTS-Variante | ca. 60 h auf einer GPU, nur eine Karte | mittel, aber Netz im Browser nötig |
| Population Based Training | Population übernimmt Einstellungen der Besten | – | mittel |
| Fictitious Self-Play / PSRO | beste Antwort gegen das Gemisch aller bisherigen Gegner, zur Population hinzufügen | – | hoch, wenn die „Antwort“ eine Parameter-Optimierung ist (Mini-PSRO) |

## B. Black-Box-Optimierung für geskriptete Bots (20–40 Parameter, verrauscht)

| Verfahren | Kern | Eignung |
|---|---|---|
| OpenAI-ES | Gauß-Störungen, Schritt in Richtung der gewichteten Summe | mittel (für sehr viele Parameter gedacht) |
| CMA-ES | passt Mittelwert, Schrittweite und Kovarianz an; Hansen: besonders stark in niedriger bis mittlerer Dimension | hoch; bei Rauschen 2–4× größere Population (Schätzung: 30–60) |
| Cross-Entropy-Method | Elite behalten, Verteilung anpassen; ohne Zusatzrauschen kollabiert die Varianz früh (Tetris-Studien) | mittel |
| Genetischer Algorithmus / Co-Evolution | in StarCraft-Arbeiten für Build Orders und Micro; Co-Evolution liefert robustere Ergebnisse | mittel, als Gegnerpool-Mechanismus nützlich |
| Bayessche Optimierung (NTBEA, SMAC) | Ersatzmodell wählt die nächste Auswertung; in Planet Wars „model-based is best“ | mittel; Gauß-Prozess schwach ab ca. 20 Dimensionen |
| SPSA | Gradient aus zwei Auswertungen, Stockfish-Tuning | mittel; viele Iterationen nötig |

Lücke: keine microRTS-Studie gefunden, die einen Skript-Bot per Parameter-Tuning optimiert.

## C. Auswertung und Theorie

- **Elo / Bradley-Terry / TrueSkill:** Elo logistisch entspricht Bradley-Terry; bei fester Bot-Menge ist Maximum-Likelihood über alle Spiele sauberer als Online-Elo. BT-Annahmen werden in realen Spielen verletzt, besonders bei Konter-Zyklen.
- **Wilson-Intervall** (Brown, Cai, DasGupta) statt Wald für Gewinnraten. Faustregeln (aus dem Gedächtnis, nicht gegen Quelle gerechnet): 60 % von 50 % trennen ≈ 100 Spiele, 55 % ≈ 400 Spiele.
- **SPRT** wie bei Stockfish (Fishtest): laufend mitführen, bei Schranke stoppen.
- **Nicht-transitive Spiele:** Reale Spiele ähneln einem „Spinning Top“ (Czarnecki et al. 2020): transitive Stärke plus zyklischer Anteil. Deshalb Gegnerpool statt Einzelgegner; Auszahlungsmatrix aller gegen alle messen.
- **Lanchester:** Bei Fernkampf mit Fokusfeuer wächst die Kampfkraft quadratisch mit der Zahl, linear mit der Qualität; erklärt, warum billige Masse oft gewinnt. Kennzahl: (Schaden/s × Trefferpunkte) / Preis.
- **Gegnerpool gegen Überanpassung:** keine eigene Quelle; eigene Empfehlung (Archetypen + frühere Versionen, Seitentausch, feste Saatkörner, Prüf-Pool, der nie zum Training dient).

## D. Entscheidung für Hexfront
Skript-Bot mit ca. 20 Parametern. Training per **CMA-ES-ähnlicher Evolutionsstrategie** (rangbasiert, gemeinsame Zufallszahlen je Generation) gegen einen **Gegnerpool mit Hall of Fame** (Mini-PSRO), Bewertung per Gewinnrate mit Wilson-Intervall und Bradley-Terry-Rangfolge; Ergänzung durch **Ablationen** und **Konter-Matrix**. Kein Deep-RL: Budget, Browser-Vorgabe und die groben 20-s-Aktionen sprechen dagegen.

## Quellen
1. Salimans et al. 2017, Evolution Strategies as a Scalable Alternative to RL: https://arxiv.org/abs/1703.03864
2. Hansen 2016, The CMA Evolution Strategy: A Tutorial: https://arxiv.org/abs/1604.00772
3. Szita, Lőrincz 2006, Noisy Cross-Entropy Method (Tetris): https://cs.utexas.edu/~shivaram/readings/b2hd-SzitaLorincz2006.html
4. Thiery, Scherrer 2009, Improvements on Learning Tetris with Cross Entropy: https://hal.archives-ouvertes.fr/inria-00418930
5. Lucas et al. 2019, Efficient Evolutionary Methods for Game Agent Optimisation: Model-Based is Best: https://arxiv.org/abs/1901.00723
6. Ballinger, Co-Evolution von Build Orders (Dissertation): https://www.cse.unr.edu/~caballinger/papers/BallingerThesis.pdf
7. Liu, Louis, Ballinger 2014, Micro-Evolution: https://www.cse.unr.edu/~simingl/papers/publish/CIG2014IMPFMicro.pdf
8. Adhikari et al., Co-evolving Real-Time Strategy Game Micro: https://arxiv.org/pdf/1803.10314
9. Fishtest Mathematics (SPSA, SPRT): https://official-stockfish.github.io/docs/fishtest-wiki/Fishtest-Mathematics.html
10. DeepMind 2019, AlphaStar: https://deepmind.google/discover/blog/alphastar-grandmaster-level-in-starcraft-ii-using-multi-agent-reinforcement-learning/
11. Berner et al. 2019, Dota 2 with Large Scale Deep RL: https://arxiv.org/abs/1912.06680
12. Silver et al. 2017, AlphaZero: https://arxiv.org/abs/1712.01815
13. Churchill, Buro 2013, Portfolio Greedy Search: https://www.cs.mun.ca/~dchurchill/publications/pdf/combat13.pdf
14. Moraes et al. 2018, Search over script spaces in microRTS: https://webdocs.cs.ualberta.ca/~santanad/papers/2018/moraesML18.pdf
15. Huang et al. 2021, Gym-μRTS: https://arxiv.org/abs/2105.13807
16. Jaderberg et al. 2017, Population Based Training: https://arxiv.org/abs/1711.09846
17. Heinrich, Silver 2016, Neural Fictitious Self-Play: https://arxiv.org/abs/1603.01121
18. Czarnecki et al. 2020, Real World Games Look Like Spinning Tops: https://arxiv.org/abs/2004.09468
19. PSRO-Survey 2024: https://arxiv.org/html/2403.02227v2
20. Weng, Lin 2011, Bayesian Approximation for Online Ranking (TrueSkill-Familie): https://jmlr2020.csail.mit.edu/papers/volume12/weng11a/weng11a.pdf
21. Brown, Cai, DasGupta 2001, Interval Estimation for a Binomial Proportion: https://projecteuclid.org/euclid.ss/1009213286
22. Combat Models for RTS Games 2016: https://arxiv.org/pdf/1605.05305
23. Lanchester-Attrition für RTS, AIIDE 2015: https://ojs.aaai.org/index.php/AIIDE/article/download/12780/12628
24. Lanchester, FSU-Skript: https://www.math.fsu.edu/~mesterto/NewCourses/MAP5932/2016/Notes/lecture02.pdf
