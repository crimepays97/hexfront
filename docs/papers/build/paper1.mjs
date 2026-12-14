// Paper 1: methods survey and the choice of training method. Run: node docs/papers/build/paper1.mjs
import { renderPaper, fig, table, resetFigures } from "./paper.mjs";
import { C, barChart, flow, lineChart } from "./charts.mjs";

resetFigures();
const out = new URL("../", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");

// ---- decision matrix (own assessment, 1 = poor, 5 = very good) ------------------------------------------------------------------------
const CRIT = [["Rechenbudget", 0.25], ["Läuft im Browser", 0.2], ["Robust gegen Rauschen", 0.15], ["Nachvollziehbar", 0.15], ["Robust gegen Konter-Zyklen", 0.15], ["Bauaufwand", 0.1]];
const METHODS = [
  ["Deep-RL mit Self-Play (PPO)", [1, 2, 4, 1, 3, 1]],
  ["Liga-Training (AlphaStar-Art)", [1, 1, 4, 1, 5, 1]],
  ["AlphaZero / MCTS mit Netz", [1, 2, 3, 2, 3, 1]],
  ["Portfolio- / Skript-Suche zur Laufzeit", [4, 3, 3, 4, 3, 3]],
  ["Evolutionsstrategie auf Skript-Parametern + Gegnerpool", [4, 5, 4, 5, 4, 4]],
  ["Bayessche Optimierung", [3, 5, 3, 4, 3, 3]],
  ["SPSA / Hill-Climbing", [3, 5, 2, 4, 2, 5]],
  ["Handabstimmung durch Experten", [5, 5, 1, 5, 1, 5]],
];
const score = (s) => CRIT.reduce((a, [, w], i) => a + w * s[i], 0);
const ranked = METHODS.map(([n, s]) => [n, score(s)]).sort((a, b) => b[1] - a[1]);

// ---- games needed to tell two bots apart (normal approximation, one-sided 5 %, power 80 %) ------------------------------------------------
const need = (p) => { const za = 1.645, zb = 0.8416; return Math.ceil(((za * 0.5 + zb * Math.sqrt(p * (1 - p))) / (p - 0.5)) ** 2); };
const needPts = []; for (let p = 0.55; p <= 0.901; p += 0.01) needPts.push([Math.round(p * 100), need(p)]);

const speed = fig(barChart({
  items: [{ label: "vorher (alle Paare)", v: 22.4, color: C.b, note: "22,4 ms" }, { label: "nachher (Raster)", v: 1.87, color: C.a, note: "1,87 ms" }],
  w: 560, xmin: 0, xmax: 25, xFmt: (v) => v.toFixed(0), rowH: 30, xTitle: "Rechenzeit je Simulationsschritt in ms, 778 Einheiten im Gefecht",
}), "Gemessene Rechenzeit der Simulation vor und nach der Optimierung (Raster für Zielsuche und Abstand, Ergebnis der Spiele bit-identisch). Messung mit <code>node</code> über 600 Schritte; Skript im Repo (<code>test/bot-arena.mjs</code> nutzt dieselbe Simulation).");

const f2 = fig(barChart({
  items: ranked.map(([n, v], i) => ({ label: n.length > 34 ? n.slice(0, 33) + "…" : n, v, note: v.toFixed(2), color: i === 0 ? C.a : "#9fb3c0" })),
  w: 640, xmin: 0, xmax: 5, xFmt: (v) => v.toFixed(0), rowH: 28, xTitle: "gewichtete Eignung für Hexfront (1 = schlecht, 5 = sehr gut)",
}), "Entscheidungsmatrix: gewichtete Eignung der Verfahren für unser Problem. Die Einzelnoten sind eigene Einschätzungen auf Grundlage der Recherche (Tabelle 2), keine Messwerte.");

const f1 = fig(flow({
  w: 640, h: 330,
  nodes: [
    { id: "dist", x: 10, y: 20, w: 150, h: 54, text: ["Suchverteilung", "Mittelwert μ, Streuung σ", "je Parameter"], color: "#eaf4f8" },
    { id: "samp", x: 245, y: 20, w: 150, h: 54, text: ["λ Kandidaten ziehen", "plus der Mittelwert selbst"] },
    { id: "arena", x: 480, y: 20, w: 150, h: 54, text: ["Arena", "ganze Matches, 11 Kerne,", "feste Saatkörner, beide Sitze"], color: "#eaf4f8" },
    { id: "pool", x: 480, y: 135, w: 150, h: 64, text: ["Gegnerpool", "alter Bot, Stufen, Einzelkarten-", "Armeen, frühere Champions"] },
    { id: "score", x: 245, y: 135, w: 150, h: 54, text: ["Bewertung", "Punkte je Gegner (Sieg 1,", "Remis ½), Mittel über den Pool"] },
    { id: "sel", x: 10, y: 135, w: 150, h: 54, text: ["Rangauswahl", "beste Drittel, log-Rang-Gewichte"] },
    { id: "hof", x: 245, y: 245, w: 150, h: 54, text: ["Ruhmeshalle", "bester Kandidat jeder Generation", "wird Gegner"], color: "#f6f0fa" },
    { id: "test", x: 10, y: 245, w: 150, h: 54, text: ["Prüfung", "Gegner, die das Training", "nie gesehen hat"], color: "#fdf6ee" },
  ],
  edges: [["dist", "samp"], ["samp", "arena"], ["pool", "arena"], ["arena", "score"], ["score", "sel"], ["sel", "dist", "neu μ, σ"], ["score", "hof"], ["hof", "pool"], ["sel", "test", "nach dem Lauf"]],
}), "Der Trainingskreislauf, den wir für Hexfront verwenden. Die Bewertung läuft über ganze Spiele; nach jeder Generation wird der beste Kandidat als Gegner in den Pool aufgenommen, damit der Bot nicht nur gegen feste Gegner optimiert wird.");

const f3 = fig(lineChart({
  series: [{ name: "Spiele nötig", pts: needPts, color: C.a, dots: false }], w: 600, h: 290, xTitle: "wahre Gewinnrate des stärkeren Bots (%)", yTitle: "Spiele je Vergleich", ymin: 0, yFmt: (v) => Math.round(v),
  xFmt: (v) => v, refY: [{ y: 100, label: "100" }],
}), "Wie viele Spiele man braucht, um einen Bot mit wahrer Gewinnrate p sicher vom Gleichstand (50 %) zu trennen (Normalnäherung, einseitig 5 %, Teststärke 80 %; eigene Rechnung nach der üblichen Formel für eine Binomialprobe). Bei 60 % sind es rund 150 Spiele, bei 55 % über 600.");

const body = `
<h2>1 Problem, Ziel, Vorgehen</h2>
<p><b>Problem.</b> Der Computergegner von Hexfront kaufte bisher zufällig nach festen Gewichten, sah den Gegner nicht an, baute keine Befestigungen, setzte keinen Luftschlag ein und nutzte die Wirtschaft kaum. Das Menü kannte nur „leicht“; „mittel“ und „schwer“ waren gesperrt.</p>
<p><b>Ziel.</b> Drei spielbare Stufen, von denen „schwer“ alles anwendet, was sich über das Spiel lernen lässt. Ob das gelungen ist, soll messbar sein: schwer schlägt mittel, mittel schlägt leicht, leicht schlägt den alten Bot.</p>
<p><b>Vorgehen.</b> Bevor wir etwas trainieren, klären wir, welche Wege es gibt, Bots für Strategiespiele zu trainieren (Abschnitt 3), welche davon zu unseren Randbedingungen passen (Abschnitt 4), und wie wir Fortschritt sauber messen (Abschnitt 6). Die gewählte Methode und ihre Ergebnisse stehen in Paper 2.</p>

<h2>2 Hexfront als Lernproblem</h2>
<p>Hexfront ist ein Echtzeit-Strategiespiel für zwei Spieler. Einheiten werden als <em>Dauerbestellung</em> gekauft: einmal bezahlt, erscheint dieselbe Einheit alle 20 Sekunden erneut an der Kaserne. Dazu kommen Arbeiter (mehr Einkommen), ein Ölturm (Treibstoff für Fahrzeuge), Befestigungen auf dem Feld und ein teurer Luftschlag. Gewonnen hat, wer als Erster mit einer Bodeneinheit den Zielstreifen des Gegners erreicht; nach 20 Minuten entscheidet, wer mehr Einheiten auf der gegnerischen Hälfte hat. Die Simulation ist deterministisch und läuft in beiden Browsern gleich; der Server leitet nur Bestellungen weiter.</p>
<p>Daraus ergeben sich Eigenschaften, die für die Methodenwahl zählen:</p>
<ul>
<li><b>Grobe Aktionen.</b> Der Bot entscheidet im Kern alle 20 Sekunden (Kaufrunde), dazu gelegentlich Befestigung oder Luftschlag. Das ist kein Hunderte-Aktionen-pro-Sekunde-Problem wie Mikrosteuerung in StarCraft.</li>
<li><b>Schnelle, deterministische Simulation.</b> Ohne Browser läuft ein Spiel mit rund 780 Einheiten in etwa 1,9 ms je Schritt (Abb. ${"1"}); ein Spiel von zehn Minuten kostet damit Sekunden bis eine Minute Rechenzeit. Auf 12 Kernen sind Hunderte Spiele pro Stunde möglich.</li>
<li><b>Konter-Zyklen.</b> Sturmgewehr schlägt Maschinenpistole, Maschinenpistole schlägt Scharfschütze, Scharfschütze schlägt Sturmgewehr (Messung in Paper 2). Ein Bot, der nur gegen <em>einen</em> Gegner trainiert, wird sich auf dessen Schwäche einstellen.</li>
<li><b>Rauschen.</b> Startwert und Reihenfolge der Spawns verändern den Ausgang; eine einzelne Partie sagt wenig über die Stärke.</li>
<li><b>Randbedingungen des Projekts.</b> Kein Grafikprozessor, ein Windows-Rechner mit 12 Kernen; der Bot muss im Browser als reine JavaScript-Funktion laufen; er darf nur sehen, was ein Mensch sieht, und nur handeln, was ein Mensch kann.</li>
</ul>
${speed}

<h2>3 Verfahren im Überblick</h2>
<p>Wir haben drei Fragen recherchiert: (a) wie Bots für Echtzeit-Strategie per Reinforcement Learning und Self-Play trainiert werden, (b) welche Black-Box-Verfahren Parameter von Skript-Bots optimieren, (c) wie man Spielstärke und Konter-Strukturen sauber auswertet. Gelesen wurden Zusammenfassungen und Suchergebnisse der unten genannten Quellen, keine Volltexte; Zahlen aus zweiter Hand sind als solche gekennzeichnet.</p>

<h3>3.1 Reinforcement Learning und Self-Play</h3>
<p><b>AlphaStar</b> trainiert eine „Liga“ von Agenten: Haupt-Agenten spielen gegen alle, Exploiter-Agenten suchen gezielt deren Schwächen; der Start erfolgt per Imitation menschlicher Partien. Das System erreichte Großmeister-Niveau in StarCraft II [10]; der Aufwand lag bei Hunderten Beschleunigern über Monate (Presseangabe: 384 TPUs) [10]. <b>OpenAI Five</b> nutzt eine große PPO-Variante, die fast nur gegen sich selbst spielt; ein Teil der Partien läuft gegen frühere Versionen (20 % laut einer Übersichtsarbeit, aus zweiter Hand), damit sich der Agent nicht überspezialisiert; Trainingszeit etwa zehn Monate [11]. <b>AlphaZero</b> lernt Schach, Shogi und Go allein aus Selbstspiel mit Netz und Baumsuche [12]. Im Kleinen zeigt <b>Gym-μRTS</b>, dass ein PPO-Bot auf einer Strategie-Miniatur mit einer GPU in etwa 60 Stunden alle getesteten Wettbewerbsbots schlagen kann, allerdings nur auf einer Karte [15].</p>
<p><b>Population Based Training</b> [16], <b>Neural Fictitious Self-Play</b> [17] und <b>PSRO</b> [19] behandeln das Grundproblem nicht-transitiver Spiele: Man trainiert gegen ein <em>Gemisch</em> der bisherigen Gegner und fügt laufend neue beste Antworten hinzu. Czarnecki et al. beschreiben reale Spiele als „Spinning Top“: eine transitive Stärke-Achse mit zyklischen Anteilen, die in der Mitte am größten sind. Daraus folgt, dass populationsbasiertes Training nötig ist, wenn man robuste Strategien will [18].</p>
<p><b>Fazit für uns:</b> Die großen Verfahren sind für unser Budget nicht machbar und brauchen ein neuronales Netz im Browser. Zwei Ideen daraus sind billig und übernehmen wir: (1) nie nur gegen den aktuellen Gegner trainieren, sondern auch gegen frühere Versionen (Ruhmeshalle); (2) einen Pool aus verschiedenen Spielweisen als Gegner und Prüfer.</p>

<h3>3.2 Suche über Skripte</h3>
<p>In microRTS und StarCraft-Kampfsimulationen haben sich <b>Skript-Portfolios</b> bewährt: Ein Bot wählt zur Laufzeit zwischen vorgefertigten Skripten und bewertet sie per Vorausschau. <b>Portfolio Greedy Search</b> schlug Alpha-Beta und UCT in StarCraft-Kämpfen [13]; <b>Puppet Search</b> macht Skripte zu Stellschrauben einer Suche [14]. Das braucht den Simulator zur Laufzeit; bei einem Match mit rund 780 Einheiten (1,9 ms je Schritt) wäre das im Browser neben der Darstellung nur eingeschränkt möglich. Die Idee, Skripte mit Parametern als Bausteine zu nehmen, übernehmen wir, die Suche nicht zur Laufzeit, sondern <em>vorab</em> im Training.</p>

<h3>3.3 Black-Box-Optimierung von Parametern</h3>
${table(["Verfahren", "Kern", "Stärken / Schwächen bei verrauschter Bewertung", "Eignung"], [
  ["Evolutionsstrategie (OpenAI-ES) [1]", "Gauß-Störungen auf den Parametern, Schritt entlang der gewichteten Summe", "einfach, sehr gut parallel; für sehr viele Parameter gedacht, bei 20–40 weniger effizient als CMA-ES (Einschätzung)", "mittel"],
  ["CMA-ES [2]", "passt Mittelwert, Schrittweite und Kovarianz der Suchverteilung an", "Hansen: besonders stark in niedriger bis mittlerer Dimension; bei Rauschen größere Population (Schätzung 2–4×)", "hoch"],
  ["Cross-Entropy-Method [3, 4]", "Eliten behalten, Verteilung daran anpassen", "einfach; ohne Zusatzrauschen kollabiert die Varianz zu früh (Tetris-Studien), ohne Kovarianz", "mittel bis hoch"],
  ["Genetische Algorithmen, Co-Evolution [6–8]", "Selektion, Kreuzung, Mutation; Individuen spielen gegeneinander", "in StarCraft-Arbeiten für Build Orders und Micro eingesetzt; Co-Evolution robuster, aber Rangzyklen und Überanpassung", "mittel"],
  ["Bayessche Optimierung (NTBEA, SMAC) [5]", "Ersatzmodell wählt die nächste Auswertung", "sehr sparsam mit Auswertungen; Gauß-Prozesse schwach ab etwa 20 Dimensionen; Rauschmodell heikel", "mittel"],
  ["SPSA [9]", "Gradient aus zwei Auswertungen, unabhängig von der Dimension", "einfach, im Schach (Stockfish) bewährt; viele Iterationen, empfindlich bei Rauschen", "mittel"],
], { caption: "<b>Tabelle 1.</b> Black-Box-Verfahren zur Parameteroptimierung (Quellen siehe Verzeichnis; Eignungsurteile sind eigene Einschätzungen).", num: [] })}
<p>Eine Lücke bleibt: Wir fanden keine Studie, die einen Skript-Bot in microRTS durch Parameter-Tuning optimiert. Die Belege stammen aus verwandten Aufgaben (Build-Order-Evolution in StarCraft, Micro-Parameter, Agentenoptimierung in Planet Wars).</p>

<h2>4 Welches Verfahren passt zu uns?</h2>
<p>Wir bewerten die Verfahren nach sechs Kriterien, die sich aus Abschnitt 2 ergeben: Rechenbudget, Lauffähigkeit im Browser, Robustheit gegen Rauschen, Nachvollziehbarkeit (wir wollen verstehen, <em>warum</em> der Bot etwas tut), Robustheit gegen Konter-Zyklen und Bauaufwand. Die Gewichte (25/20/15/15/15/10 %) und Noten (1 bis 5) sind unsere Einschätzung.</p>
${table(["Verfahren", ...CRIT.map(([n, w]) => `${n}<br>(${Math.round(w * 100)} %)`), "Summe"], [...METHODS.map(([n, s]) => [n, ...s.map(String), score(s).toFixed(2)])], { caption: "<b>Tabelle 2.</b> Noten je Kriterium (1 schlecht, 5 sehr gut) und gewichtete Summe.", num: [1, 2, 3, 4, 5, 6, 7] })}
${f2}
<p><b>Entscheidung.</b> Wir verwenden eine <b>Evolutionsstrategie auf den Parametern eines Skript-Bots</b> (rangbasiert, mit Cross-Entropy-artiger Anpassung der Streuung), bewertet durch ganze Spiele gegen einen <b>Gegnerpool mit Ruhmeshalle</b> (Mini-PSRO), geprüft an Gegnern, die das Training nie sah. Gründe: Die Parameter eines Skript-Bots lassen sich ohne Netz im Browser ausführen und sind lesbar; die Evolutionsstrategie braucht nur Spielergebnisse, parallelisiert trivial auf 11 Kernen und ist rangbasiert, also robust gegen Ausreißer; der Pool beantwortet das Konter-Problem. Die volle CMA-ES (mit Kovarianzmatrix) haben wir nicht umgesetzt; wir verwenden die einfachere Variante mit unabhängiger Streuung je Parameter und benennen das im Ergebnis-Paper offen.</p>
<p>Als Gegenprobe dient die <b>Handabstimmung</b> der drei Stufen: Sie ist die schnellste Variante, aber nach den Noten die unsicherste gegen Rauschen und Konter. Wir messen deshalb im Ergebnis-Paper, ob das Training die handgeschriebene Fassung tatsächlich übertrifft.</p>
${f1}

<h2>5 Was der Bot können muss: Wissen über das Spiel</h2>
<p>Unabhängig vom Verfahren braucht der Bot Spielwissen, sonst gibt es nichts zu optimieren. Wir haben es aus den Regeln und ersten Messungen abgeleitet und als Bausteine eingebaut; das Training stellt die <em>Mengen</em> ein, nicht die Regeln.</p>
<ol>
<li><b>Dauerbestellung = Zinseszins.</b> Eine einmal gekaufte Karte erzeugt alle 20 Sekunden eine Einheit. Geld sollte also früh in Bestellungen fließen.</li>
<li><b>Arbeiter amortisieren sich.</b> Ein Arbeiter kostet 20.000 (jeder weitere 10 % mehr) und bringt 500 Geld pro Sekunde; der erste zahlt sich nach rund 40 Sekunden aus. Der Bot stellt pro Welle einige ein, solange die Amortisationszeit unter einer Schwelle bleibt.</li>
<li><b>Konter.</b> Der Bot zählt die gegnerische Armee und verschiebt seine Kartengewichte: Sturmgewehr gegen Maschinenpistole, Maschinenpistole gegen Scharfschütze, Scharfschütze gegen Sturmgewehr; Javelin nur gegen Fahrzeuge, Stinger nur gegen Luft.</li>
<li><b>Eine Bahn.</b> Wellen, die an zufälligen Stellen der Kaserne erscheinen, treffen einzeln ein. Der Bot hält die Spawn-Position auf der Bahn des gegnerischen Schwerpunkts.</li>
<li><b>Öl.</b> Fahrzeuge verbrauchen Öl; ohne Vorrat stehen sie. Der Bot baut den Ölturm erst mit dem ersten Fahrzeug und rüstet nach Bedarf auf.</li>
<li><b>Befestigungen und Luftschlag</b> (mittel und schwer): Stellungen an der eigenen Front; Luftschlag nur auf dichte Gegnerhaufen, deren Wert den Preis des Schlags deckt.</li>
</ol>

<h2>6 Wie wir Fortschritt messen</h2>
<p><b>Gewinnrate mit Konfidenzintervall.</b> Jede Aussage „A schlägt B“ geben wir als Gewinnrate über feste Saatkörner mit beiden Sitzen an, mit <b>Wilson-Intervall</b> (95 %). Das Wald-Intervall hat bei kleinen Stichproben unzuverlässige Überdeckung; Brown, Cai und DasGupta empfehlen Wilson oder Jeffreys [21].</p>
<p><b>Wie viele Spiele?</b> Abb. ${"4"} zeigt, wie viele Spiele nötig sind, um einen Unterschied sicher zu erkennen. Bei kleinen Unterschieden (55 %) braucht man Hunderte; bei deutlichen (75 %) genügen etwa 30 Spiele. Deshalb vergleichen wir große Sprünge (Stufen) mit 8 bis 24 Spielen und kleine Änderungen (Ablationen) nur im Zusammenhang.</p>
${f3}
<p><b>Rangfolge über alle Bots.</b> Für eine feste Menge von Bots, die alle gegeneinander gespielt haben, ist ein Bradley-Terry-Modell (Maximum-Likelihood über alle Spiele) sauberer als ein laufendes Elo-Update; Elo in logistischer Form entspricht dem Bradley-Terry-Modell [20]. Wir berichten die Rangfolge in Elo-Einheiten, weisen aber darauf hin, dass die Annahme „Stärke ist eine Zahl“ bei Konter-Zyklen verletzt ist [18].</p>
<p><b>Sequentielle Tests.</b> Das Testsystem von Stockfish (Fishtest) nutzt einen sequentiellen Wahrscheinlichkeitsquotienten-Test (SPRT): Matches laufen, bis eine Schranke überschritten ist [9]. Das spart Spiele und verhindert „Zwischenergebnis-Gucken“. Wir haben es nicht umgesetzt; es bleibt ein möglicher Ausbau.</p>
<p><b>Prüfpool.</b> Gegen Überanpassung prüfen wir den fertigen Bot an vier Gegnern, die das Training nie gesehen hat. Dazu haben wir keine eigene Quelle; es ist eine Standardmaßnahme, die sich aus der Liga-Begründung in [10] und [18] ergibt.</p>

<h2>7 Risiken und Gegenmaßnahmen</h2>
${table(["Risiko", "Wirkung", "Gegenmaßnahme"], [
  ["Konter-Zyklen", "Bot gewinnt gegen den Trainingsgegner, verliert gegen eine andere Spielweise", "Gegnerpool aus mehreren Archetypen, Ruhmeshalle, Prüfpool"],
  ["Rauschen", "Schlechte Parameter gewinnen zufällig, gute verlieren", "gleiche Saatkörner für alle Kandidaten einer Generation, beide Sitze, Mittel über den Pool, Wilson-Intervalle"],
  ["Überanpassung an die Simulation", "Bot nutzt Eigenheiten der Regeln aus, die ein Mensch nicht erlebt", "Bot sieht nur, was ein Mensch sieht; Test, dass geheime Bestellungen des Gegners nichts ändern"],
  ["Sättigung der Bewertung", "Gewinnt der Bot gegen alles, zeigt die Fitness keine Richtung mehr", "starke Gegner im Pool (Archetypen mit Wirtschaft, handgeschriebene Fassung in der Ruhmeshalle)"],
  ["Lange Spiele kosten Rechenzeit", "wenige Auswertungen je Stunde", "Spieldauer auf 8 Minuten begrenzt, Entscheidung nach Punkten, schnelle Simulation (Abb. 1)"],
], { caption: "<b>Tabelle 3.</b> Risiken des Trainings und wie wir ihnen begegnen." })}

<h2>8 Grenzen dieser Recherche</h2>
<div class="box warn"><div class="t">Was belegt ist und was nicht</div>
<ul>
<li>Gelesen wurden Zusammenfassungen und Suchergebnisse; <b>keine Volltexte</b>. Aussagen zu Rechenaufwand (z. B. 384 TPUs, zehn Monate, 20 % Self-Play-Anteil) stammen aus zweiter Hand.</li>
<li>Formeln und Stichprobengrößen in Abschnitt 6 sind Standardwissen und von uns nachgerechnet bzw. aus dem Gedächtnis eingesetzt, <b>nicht gegen die Quelle geprüft</b> (Normalnäherung der Binomialprobe).</li>
<li>Keine Studie zu Parameter-Tuning von Skript-Bots in microRTS gefunden.</li>
<li>Die Eignungsnoten sind unsere Einschätzung. Ob sie stimmen, zeigt erst das Experiment in Paper 2.</li>
</ul></div>

<h2 class="pb">Quellenverzeichnis</h2>
<ol class="refs">
<li>Salimans, Ho, Chen, Sidor, Sutskever (2017): Evolution Strategies as a Scalable Alternative to Reinforcement Learning. https://arxiv.org/abs/1703.03864</li>
<li>Hansen (2016): The CMA Evolution Strategy: A Tutorial. https://arxiv.org/abs/1604.00772</li>
<li>Szita, Lőrincz (2006): Learning Tetris Using the Noisy Cross-Entropy Method. https://cs.utexas.edu/~shivaram/readings/b2hd-SzitaLorincz2006.html</li>
<li>Thiery, Scherrer (2009): Improvements on Learning Tetris with Cross Entropy. https://hal.archives-ouvertes.fr/inria-00418930</li>
<li>Lucas et al. (2019): Efficient Evolutionary Methods for Game Agent Optimisation: Model-Based is Best. https://arxiv.org/abs/1901.00723</li>
<li>Ballinger: Co-Evolution von Build Orders in StarCraft (Dissertation, Univ. of Nevada, Reno). https://www.cse.unr.edu/~caballinger/papers/BallingerThesis.pdf</li>
<li>Liu, Louis, Ballinger (2014): Evolving Effective Micro Behaviors in RTS Game. https://www.cse.unr.edu/~simingl/papers/publish/CIG2014IMPFMicro.pdf</li>
<li>Adhikari et al.: Co-evolving Real-Time Strategy Game Micro. https://arxiv.org/pdf/1803.10314</li>
<li>Fishtest Mathematics (Stockfish-Team): SPSA und SPRT. https://official-stockfish.github.io/docs/fishtest-wiki/Fishtest-Mathematics.html</li>
<li>DeepMind (2019): AlphaStar: Grandmaster level in StarCraft II using multi-agent reinforcement learning. https://deepmind.google/discover/blog/alphastar-grandmaster-level-in-starcraft-ii-using-multi-agent-reinforcement-learning/</li>
<li>Berner et al. (2019): Dota 2 with Large Scale Deep Reinforcement Learning. https://arxiv.org/abs/1912.06680</li>
<li>Silver et al. (2017): Mastering Chess and Shogi by Self-Play with a General RL Algorithm. https://arxiv.org/abs/1712.01815</li>
<li>Churchill, Buro (2013): Portfolio Greedy Search and Simulation for Large-Scale Combat in StarCraft. https://www.cs.mun.ca/~dchurchill/publications/pdf/combat13.pdf</li>
<li>Moraes et al. (2018): Search over script spaces in microRTS. https://webdocs.cs.ualberta.ca/~santanad/papers/2018/moraesML18.pdf</li>
<li>Huang et al. (2021): Gym-μRTS: Toward Affordable Full Game Real-time Strategy Games Research with Deep RL. https://arxiv.org/abs/2105.13807</li>
<li>Jaderberg et al. (2017): Population Based Training of Neural Networks. https://arxiv.org/abs/1711.09846</li>
<li>Heinrich, Silver (2016): Deep Reinforcement Learning from Self-Play in Imperfect-Information Games. https://arxiv.org/abs/1603.01121</li>
<li>Czarnecki et al. (2020): Real World Games Look Like Spinning Tops. https://arxiv.org/abs/2004.09468</li>
<li>Policy-Space Response Oracles: A Survey (2024). https://arxiv.org/html/2403.02227v2</li>
<li>Weng, Lin (2011): A Bayesian Approximation Method for Online Ranking (TrueSkill-Familie). https://jmlr2020.csail.mit.edu/papers/volume12/weng11a/weng11a.pdf</li>
<li>Brown, Cai, DasGupta (2001): Interval Estimation for a Binomial Proportion. https://projecteuclid.org/euclid.ss/1009213286</li>
<li>Combat Models for RTS Games (2016). https://arxiv.org/pdf/1605.05305</li>
<li>Lanchester-Modelle für RTS-Kämpfe, AIIDE 2015. https://ojs.aaai.org/index.php/AIIDE/article/download/12780/12628</li>
</ol>
`;

await renderPaper({
  kicker: "Forschungs- und Lernpapier 1 von 2",
  title: "Wie trainiert man einen Bot für ein Echtzeit-Strategiespiel?",
  subtitle: "Literaturübersicht, Methodenwahl und Messkonzept für die Hexfront-Bots",
  meta: "Hexfront · Winning Son Studios · Stand 14.12.2026 · Entwurf zur Durchsicht · Recherche: drei parallele Läufe (Verfahren, Black-Box-Optimierung, Auswertung)",
  abstract: `Der Computergegner von Hexfront war schwach und zufällig. Wir untersuchen, welche Wege es gibt, Bots für Echtzeit-Strategiespiele zu trainieren, und welcher zu unseren Randbedingungen passt: deterministische Simulation mit ${"1,9"} ms je Schritt, 12 Kerne, kein Grafikprozessor, Ausführung als reine Funktion im Browser. Große Verfahren (AlphaStar, OpenAI Five, AlphaZero) scheiden aus Budgetgründen aus, ihre Leitideen – Gegnerpool und Ruhmeshalle gegen Konter-Zyklen – übernehmen wir. Gewählt haben wir eine rangbasierte Evolutionsstrategie auf den Parametern eines lesbaren Skript-Bots, bewertet durch ganze Spiele gegen einen Pool aus alten Bots, Einzelkarten-Armeen und früheren Champions, geprüft an Gegnern, die das Training nie sah. Gewinnraten geben wir mit Wilson-Intervall an. Das Ergebnis-Paper (Paper 2) berichtet, was das Training gebracht hat.`,
  body,
  outPdf: out + "Hexfront-Bot-Training-1-Methodik.pdf",
  outHtml: out + "build/paper1.html",
});
console.log("paper 1 written");
