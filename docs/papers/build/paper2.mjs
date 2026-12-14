// Paper 2: training and results. Reads docs/papers/data/{matrix,train-log,eval}.json. Run: node docs/papers/build/paper2.mjs
import { readFileSync } from "node:fs";
import { renderPaper, fig, table, resetFigures } from "./paper.mjs";
import { C, PAL, barChart, heatmap, lineChart, wilson, sequential, diverge } from "./charts.mjs";

resetFigures();
const dir = new URL("../", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const rd = (f) => JSON.parse(readFileSync(dir + "data/" + f, "utf8"));
const M = rd("matrix.json"), LOG = rd("train-log.json"), EV = rd("eval.json");
const pct = (v) => Math.round(v * 100) + " %";
const fx = (v, d = 2) => v.toFixed(d).replace(".", ",");
const GENE = ["ak", "uzi", "snp", "gl", "flame", "pzf", "jav", "kol", "mini", "flak", "dro", "counter", "hire", "hireShare", "workers", "payback", "spend", "danger", "forts", "strikeF"];

// ---- counter matrix (rows beat columns) -----------------------------------------------------------------------------------------------
const NAME = { ak: "Sturmgewehr", uzi: "Gangster", snp: "Scharfschütze", gl: "Granatwerfer", flame: "Flammsoldat", pzf: "Stinger", jav: "Javelin", kol: "Kampfpanzer", mini: "Schnellfeuer", flak: "Flugabwehr", dro: "Hubschrauber" };
const k = M.kinds, rate = k.map((_, i) => k.map((_, j) => (i === j ? null : M.wins[i][j] / M.games[i][j])));
const fMatrix = fig(heatmap({ rows: k.map((x) => NAME[x]), cols: k.map((x) => NAME[x].slice(0, 5)), vals: rate, cell: 40, left: 100, text: (r, c) => (rate[r][c] === null ? "" : Math.round(rate[r][c] * 100)), legend: ["verliert", "", "gewinnt"], rowTitle: "Zeile gegen Spalte" }),
  `Konter-Matrix: Gewinnanteil der Zeile gegen die Spalte (Prozent), je zwei Bots mit nur <em>einer</em> Karte, ${M.gamesPerPair} Spiele je Paar, höchstens ${M.maxMin} Minuten. Sturmgewehr schlägt Gangster, Gangster schlägt Scharfschütze, Scharfschütze schlägt Sturmgewehr: ein Schere-Stein-Papier-Zyklus an der Spitze.`);
const rowSum = k.map((_, i) => rate[i].filter((v) => v !== null).reduce((a, b) => a + b, 0) / 10);
const fRow = fig(barChart({ items: k.map((x, i) => ({ label: NAME[x], v: rowSum[i], color: i < 3 ? C.a : "#9fb3c0" })).sort((a, b) => b.v - a.v), w: 560, xTitle: "mittlere Gewinnrate gegen die zehn anderen Einzelkarten-Bots", ref: 0.5 }),
  "Mittlere Gewinnrate der Einzelkarten-Bots. Billige Infanterie dominiert; Panzer und Luftbots verlieren, weil nur Bodeneinheiten den Zielstreifen nehmen dürfen und weil ein Panzer (530.000) gegen die gleiche Summe in Sturmgewehren (30.000 je Stück) nicht bestehen kann.");

// ---- training curves ------------------------------------------------------------------------------------------------------------------
const gens = LOG.map((e) => e.gen + 1);
const fCurve = fig(lineChart({
  series: [
    { name: "Champion (Mittel)", pts: LOG.map((e) => [e.gen + 1, e.meanScore]), color: C.a },
    { name: "bester Kandidat", pts: LOG.map((e) => [e.gen + 1, e.bestScore]), color: C.d },
    { name: "Mittel der Kandidaten", pts: LOG.map((e) => [e.gen + 1, e.sampleMean]), color: C.b, dash: "5 3" },
    { name: "schlechtester", pts: LOG.map((e) => [e.gen + 1, e.sampleWorst]), color: C.f, dash: "2 3" },
  ], w: 600, h: 300, xTitle: "Generation", yTitle: "mittlere Punkte gegen den Pool", ymin: 0, ymax: 1, yFmt: (v) => v.toFixed(1).replace(".", ","), xFmt: (v) => Math.round(v), xmin: 1,
}), "Trainingsverlauf. Punkte: Sieg 1, Remis ½, Niederlage 0, gemittelt über alle Gegner des Pools (Pool wächst um die Ruhmeshalle). Da der Pool sich mit der Ruhmeshalle ändert, ist die Kurve nicht streng vergleichbar; die Prüfung im Abschnitt 5 tut das mit festen Gegnern.");

const opp = LOG[0].opponents.filter((n) => !n.startsWith("hof"));
const fOpp = fig(lineChart({
  series: opp.map((n, i) => ({ name: n, pts: LOG.map((e) => [e.gen + 1, e.perOpponentMean[e.opponents.indexOf(n)]]), color: PAL[i % PAL.length], dots: false })),
  w: 600, h: 300, xTitle: "Generation", yTitle: "Punkte des Champions gegen …", ymin: 0, ymax: 1, yFmt: (v) => v.toFixed(1).replace(".", ","), xFmt: (v) => Math.round(v), xmin: 1,
}), "Punkte des Champion-Mittelwerts gegen jeden Trainingsgegner einzeln. Zeigt, wo der Fortschritt herkommt und welche Gegner nicht zu schlagen sind.");

// share of each card in the weights, over generations
const share = (m, i) => { const sum = m.slice(0, 11).reduce((a, b) => a + b, 0) || 1; return m[i] / sum; };
const fGene = fig(lineChart({
  series: [0, 1, 2, 3, 4, 7].map((i, j) => ({ name: NAME[GENE[i]] || GENE[i], pts: LOG.map((e) => [e.gen + 1, share(e.m, i)]), color: PAL[j], dots: false })),
  w: 600, h: 290, xTitle: "Generation", yTitle: "Anteil an den Kartengewichten", ymin: 0, yFmt: (v) => Math.round(v * 100) + " %", xFmt: (v) => Math.round(v), xmin: 1,
}), "Wie sich die Kartenmischung des Champions im Training verschiebt (Anteil am Gewicht, die Gewichte werden vor dem Würfeln gegen die gegnerische Armee verbogen).");
const fSig = fig(lineChart({
  series: [0, 1, 2, 12, 14, 15].map((i, j) => ({ name: GENE[i], pts: LOG.map((e) => [e.gen + 1, e.s[i]]), color: PAL[j], dots: false })),
  w: 600, h: 260, xTitle: "Generation", yTitle: "Streuung σ (Anteil des Wertebereichs)", ymin: 0, yFmt: (v) => v.toFixed(2).replace(".", ","), xFmt: (v) => Math.round(v), xmin: 1,
}), "Streuung der Suche für einige Parameter. Sinkt σ, ist die Suche dort „sicher“; bleibt σ hoch, ist der Parameter für die Bewertung egal oder das Rauschen zu groß.");

// ---- Bradley–Terry ladder --------------------------------------------------------------------------------------------------------------
const names = [...new Set(EV.ladder.flatMap((r) => [r.a, r.b]))];
const ix = Object.fromEntries(names.map((n, i) => [n, i]));
const W = names.map(() => names.map(() => 0));
for (const r of EV.ladder) { W[ix[r.a]][ix[r.b]] += r.w + r.d / 2 + 0.5; W[ix[r.b]][ix[r.a]] += r.l + r.d / 2 + 0.5; }
let p = names.map(() => 1);
for (let it = 0; it < 2000; it++) { p = p.map((pi, i) => { let num = 0, den = 0; names.forEach((_, j) => { if (j === i) return; const n = W[i][j] + W[j][i]; num += W[i][j]; den += (n + 1) / (pi + p[j]); }); return num / den; }); const g = Math.exp(p.map(Math.log).reduce((a, b) => a + b, 0) / p.length); p = p.map((x) => x / g); }
const elo = p.map((x) => (400 * Math.log10(x)));
const ranking = names.map((n, i) => ({ n, e: elo[i] })).sort((a, b) => b.e - a.e);
const LAB = { old: "alter Bot", easy: "leicht", medium: "mittel", hardByHand: "schwer (von Hand)", trained: "schwer (trainiert)", akRush: "Nur Sturmgewehr", mixEco: "Mischung + Wirtschaft" };
const fLadder = fig(barChart({ items: ranking.map((r) => ({ label: LAB[r.n] || r.n, v: r.e, color: r.n === "trained" ? C.a : r.n === "hardByHand" ? C.d : "#9fb3c0", note: Math.round(r.e) })), w: 600, xmin: Math.min(-100, ...elo) - 20, xmax: Math.max(100, ...elo) + 60, xFmt: (v) => Math.round(v), ref: 0, xTitle: "Bradley-Terry-Stärke in Elo-Einheiten (Mittel aller Bots = 0)" }),
  `Rangfolge aller Bots aus allen Paarungen (je ${EV.G} Spiele, Sitze getauscht, Saatkörner getrennt vom Training). Elo-Einheiten über ein Bradley-Terry-Modell gefittet (Maximum Likelihood, Remis als halbes Spiel). Jedes Paar hat zur Stabilisierung ein halbes Pseudo-Spiel je Richtung bekommen, sonst wären 10:0-Ergebnisse unendlich stark. Die Abstände sind deshalb grobe Größenordnungen, belastbar ist nur die Reihenfolge. Bei Konter-Zyklen sagt eine einzige Zahl nur die halbe Wahrheit, siehe Abb. 8.`);
const mat = names.map((a) => names.map((b) => { if (a === b) return null; const r = EV.ladder.find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a)); const w = r.a === a ? r.w + r.d / 2 : r.l + r.d / 2; return w / r.games; }));
const order = ranking.map((r) => r.n), mo = order.map((a) => order.map((b) => mat[names.indexOf(a)][names.indexOf(b)]));
const SHORT = { trained: "trainiert", hardByHand: "Hand", mixEco: "Misch.", medium: "mittel", easy: "leicht", old: "alt", akRush: "1 Karte" };
const fPair = fig(heatmap({ rows: order.map((n) => LAB[n] || n), cols: order.map((n) => SHORT[n] || n), vals: mo, cell: 50, left: 130, text: (r, c) => (mo[r][c] === null ? "" : Math.round(mo[r][c] * 100)), legend: ["verliert", "", "gewinnt"], rowTitle: "Zeile gegen Spalte", textColor: (v) => (v < 0.2 || v > 0.8 ? "#fff" : C.ink) }),
  "Gewinnanteil (Prozent) jeder Zeile gegen jede Spalte. Die Zeilen sind nach Stärke geordnet; Abweichungen vom reinen Dreiecksmuster zeigen Konter-Beziehungen.");

// ---- held-out + ablation ---------------------------------------------------------------------------------------------------------------
const ho = EV.heldOut, hoOpp = [...new Set(ho.map((r) => r.opp))];
const hoItems = []; for (const o of hoOpp) for (const who of ["hardByHand", "trained"]) { const r = ho.find((x) => x.who === who && x.opp === o), [lo, hi, pp] = wilson(r.w + r.d / 2, r.games); hoItems.push({ label: `${LAB[who]} · ${o}`, v: pp, lo, hi, color: who === "trained" ? C.a : C.d }); }
const fHeld = fig(barChart({ items: hoItems, w: 640, left: 220, rowH: 22, ref: 0.5, xTitle: "Gewinnanteil mit 95-%-Wilson-Intervall" }),
  `Prüfung gegen vier Gegner, die das Training nie gesehen hat (je ${EV.G} Spiele).`);
const abl = EV.ablation.map((r) => { const [lo, hi, pp] = wilson(r.w + r.d / 2, r.games); return { label: ({ counter: "ohne Konter-Wahl", lane: "ohne Bahnführung", hire: "ohne Arbeiter", forts: "ohne Befestigungen", strike: "ohne Luftschlag", exact: "Zufall statt Aufteilung" })[r.knob] || r.knob, v: pp, lo, hi, color: hi < 0.5 ? C.d : lo > 0.5 ? C.b : "#9fb3c0" }; });
const fAbl = fig(barChart({ items: abl, w: 640, left: 170, ref: 0.5, xTitle: "Gewinnanteil des Bots mit abgeschaltetem Baustein gegen den vollen Bot (Wilson 95 %)" }),
  "Ablation: Je Baustein ein Bot, bei dem genau dieser Baustein abgeschaltet ist, gegen den vollen trainierten Bot. Liegt das ganze Intervall links von 50 %, hilft der Baustein nachweislich (grün); liegt es rechts davon, schadet er in dieser Arena (orange); sonst ist kein Unterschied nachweisbar (grau).");

// ---- tables -----------------------------------------------------------------------------------------------------------------------------
const GEN = EV.state ? EV.trained : null;
const tune = EV.trained;
const rows = [["Sturmgewehr (ak)", "ak"], ["Gangster (uzi)", "uzi"], ["Scharfschütze (snp)", "snp"], ["Granatwerfer (gl)", "gl"], ["Flammsoldat (flame)", "flame"], ["Stinger (pzf)", "pzf"], ["Javelin (jav)", "jav"], ["Kampfpanzer (kol)", "kol"], ["Schnellfeuerpanzer (mini)", "mini"], ["Flugabwehr (flak)", "flak"], ["Hubschrauber (dro)", "dro"]];
const cmpCards = table(["Karte", "von Hand (schwer)", "trainiert"], rows.map(([l, key]) => [l, fx(EV.hand.base[key] ?? 0, 1), fx(tune.base[key] ?? 0, 1)]), { caption: "<b>Tabelle 2.</b> Kartengewichte der schweren Stufe: handgeschrieben und nach dem Training.", num: [1, 2] });
const cmpKnobs = table(["Parameter", "von Hand", "trainiert"], [["Arbeiter je Welle", EV.hand.hire, tune.hire], ["Obergrenze Arbeiter", EV.hand.workers, tune.workers], ["Amortisation (s)", EV.hand.payback, tune.payback], ["Konter-Stärke", fx(EV.hand.counter), fx(tune.counter)], ["Anteil Geld je Einstellung", fx(EV.hand.hireShare), fx(tune.hireShare)], ["Ausgabeanteil", fx(EV.hand.spend), fx(tune.spend)], ["Befestigungen (max.)", EV.hand.forts, tune.forts], ["Luftschlag-Schwelle", fx(EV.hand.strikeF), fx(tune.strikeF)], ["Gefahrenabstand", EV.hand.danger, tune.danger]].map((r) => r.map(String)), { caption: "<b>Tabelle 3.</b> Übrige Parameter, handgeschrieben und trainiert.", num: [1, 2] });
const ladTable = table(["Paarung", "Siege", "Remis", "Niederlagen", "Anteil A", "95 %-Intervall", "mittlere Dauer"], EV.ladder.map((r) => { const [lo, hi, pp] = wilson(r.w + r.d / 2, r.games); return [`${LAB[r.a] || r.a} – ${LAB[r.b] || r.b}`, r.w, r.d, r.l, pct(pp), `${pct(lo)} bis ${pct(hi)}`, Math.round(r.secs / r.games) + " s"].map(String); }), { caption: "<b>Tabelle 4.</b> Alle Paarungen. „Anteil A“ ist der Gewinnanteil des zuerst genannten Bots.", num: [1, 2, 3, 4, 6] });

const tr = ranking.findIndex((r) => r.n === "trained"), hb = ranking.findIndex((r) => r.n === "hardByHand");
const dir_ = EV.ladder.find((x) => (x.a === "trained" && x.b === "hardByHand") || (x.a === "hardByHand" && x.b === "trained"));
const tvH = dir_.a === "trained" ? dir_.w + dir_.d / 2 : dir_.l + dir_.d / 2, [tvLo, tvHi] = wilson(tvH, dir_.games);
const totalMatches = LOG.reduce((a, e) => a + e.matches, 0), trainHours = LOG.reduce((a, e) => a + e.seconds, 0) / 3600;

const body = `
<h2>1 Fragestellung</h2>
<p><b>Problem.</b> Die Bots von Hexfront sollten stärker und in drei Stufen spielbar werden. Per Hand lässt sich eine Stufe schnell schreiben, aber nicht belegen, dass sie gut ist. <b>Ziel.</b> Wir wollen messbar zeigen, (a) dass die Stufen in der gewünschten Reihenfolge stehen, (b) ob ein Training die handgeschriebene schwere Stufe übertrifft, (c) welche Bausteine wirklich helfen und (d) ob das Ergebnis auf unbekannte Gegner übertragbar ist. Methodik und Literatur stehen in Paper 1.</p>

<h2>2 Aufbau des Bots und was wir über das Spiel gelernt haben</h2>
<p>Der Bot besteht aus einem Plan je Welle (alle 20 Sekunden, kurz vor dem Tick) und einer Reaktion alle drei Sekunden (Befestigung, Luftschlag). Er sieht nur, was ein Mensch sieht, nämlich die Einheiten auf dem Feld, und handelt nur mit normalen Aktionen. Die Stufen unterscheiden sich in <em>Wissen</em>, nicht in Schummelei:</p>
${table(["Baustein", "leicht", "mittel", "schwer"], [["Arbeiter und Ölturm", "wenige (bis 8)", "mehr (bis 14)", "viele (bis 40), nach Amortisation"], ["Konter-Wahl nach gegnerischer Armee", "schwach", "stark", "voll"], ["Eine Bahn statt zufälliger Spawn-Höhe", "nein", "ja", "ja"], ["Befestigungen an der Front", "keine", "bis 2", "bis 5"], ["Luftschlag auf dichte Gruppen", "nein", "nein", "ja"], ["Aufteilung der Karten", "gewürfelt", "gewürfelt", "nach größter Lücke"]], { caption: "<b>Tabelle 1.</b> Was jede Stufe kann (Ausgangswerte der handgeschriebenen Fassung)." })}
<h3>2.1 Konter-Struktur</h3>
<p>Bevor wir etwas trainierten, haben wir alle elf Karten als Einzelkarten-Armeen gegeneinander gespielt (${M.kinds.length * (M.kinds.length - 1) / 2} Paare × ${M.gamesPerPair} Spiele). Zwei Ergebnisse sind wichtig: Erstens gibt es einen Zyklus Sturmgewehr → Gangster → Scharfschütze → Sturmgewehr (Abb. 1), ein Bot darf also keine feste Mischung spielen. Zweitens dominiert billige Infanterie (Abb. 2): Luftbots und Panzer verlieren, weil nur Bodeneinheiten den Zielstreifen nehmen dürfen und weil gleiche Summen in Infanterie mehr Einheiten bedeuten.</p>
<div class="box warn"><div class="t">Grenze der Messung</div>Jedes Paar gewann in allen ${M.gamesPerPair} Spielen derselbe Bot (die Matrix enthält nur 0 % und 100 %). Einzelkarten-Bots haben keinen Zufall außer der Saat; die Saat ändert die Spawn-Streuung kaum. Die Matrix zeigt Richtung und Zyklus, nicht die Stärke des Vorsprungs.</div>
${fMatrix}${fRow}

<h2>3 Trainingsaufbau</h2>
<p>Wir haben ${GENE.length} Parameter des schweren Bots trainiert: elf Kartengewichte, Konter-Stärke, Arbeiter je Welle, Anteil Geld je Einstellung, Obergrenze Arbeiter, Amortisationszeit, Ausgabeanteil, Gefahrenabstand, Zahl der Befestigungen und Luftschlag-Schwelle. Das Verfahren ist eine <b>rangbasierte Evolutionsstrategie mit unabhängiger Streuung je Parameter</b> (eine „separable“ Cross-Entropy-/ES-Variante, nicht die volle CMA-ES). Je Generation: ${LOG[0].matches / (LOG[0].opponents.length * 2)} Kandidaten (der Mittelwert plus Stichproben) spielen gegen ${LOG[0].opponents.length} Gegner, je zwei Spiele mit getauschten Sitzen und denselben Saatkörnern für alle Kandidaten. Das beste Drittel bestimmt den neuen Mittelwert (log-Rang-Gewichte), die Streuung folgt der Streuung der Besten (geglättet, untere Grenze 0,04). Der Gegnerpool besteht aus altem Bot, leicht, mittel, drei Einzelkarten-Armeen, drei Armeen mit Wirtschaft und den beiden zuletzt besten Champions der Ruhmeshalle.</p>
<p>Insgesamt liefen <b>${LOG.length} Generationen mit ${totalMatches} Spielen in ${fx(trainHours, 1)} Stunden</b> auf 11 Kernen (Zahl aus den Protokollen in <code>docs/papers/data/train-log.json</code>).</p>
${fCurve}${fOpp}

<h2>4 Was das Training verändert hat</h2>
${fGene}${fSig}
${cmpCards}${cmpKnobs}

<h2>5 Ergebnisse</h2>
<h3>5.1 Reihenfolge der Stufen</h3>
<p>Abbildung ${"7"} und Tabelle 4 zeigen alle Paarungen. Der trainierte schwere Bot steht auf Rang ${tr + 1} von ${names.length}, die handgeschriebene schwere Stufe auf Rang ${hb + 1}. Direkt gegeneinander gewann der trainierte Bot ${pct(tvH / dir_.games)} der Spiele (95-%-Intervall ${pct(tvLo)} bis ${pct(tvHi)}, ${dir_.games} Spiele).</p>
${fLadder}${fPair}${ladTable}

<h3>5.2 Übertragbarkeit auf unbekannte Gegner</h3>
${fHeld}

<h3>5.3 Welche Bausteine helfen?</h3>
<p>Abbildung 10 schaltet je einen Baustein ab und lässt den Bot gegen die volle trainierte Fassung spielen. Gelesen wird der Balken als Gewinnanteil des <em>abgeschalteten</em> Bots: unter 50 % heißt, der Baustein hilft.</p>
${fAbl}
<p><b>Befund.</b> Nachweislich helfen nur zwei Bausteine: die <b>Arbeiter</b> (ohne sie gewinnt der Bot kein einziges Spiel) und die <b>Aufteilung der Karten nach größter Lücke</b> (ohne sie 1 von 10). Konter-Wahl, Bahnführung, Befestigungen und Luftschlag zeigen in dieser Arena <em>keinen Nutzen</em>; der Bot ohne sie gewann sogar 6 bis 8 von 10 Spielen (Intervalle groß, bei 10 Spielen nicht sicher von 50 % zu trennen). Das widerspricht unserer Annahme aus Paper 1 und ist ein echtes Ergebnis: Das Spielwissen, das wir für wichtig hielten, wirkt in 8-Minuten-Spielen gegen diese Gegner kaum; die Wirtschaft entscheidet.</p>
<div class="box warn"><div class="t">Warum das nicht das letzte Wort ist</div><ul>
<li><b>Messartefakt.</b> Fast alle Spiele endeten nach 8 Minuten durch die Punktewertung (Einheiten auf der gegnerischen Hälfte), nicht durch einen Durchbruch. Befestigungen und Luftschlag zahlen sich eher in langen Spielen und gegen Menschen aus; im echten Spiel sind es 20 Minuten.</li>
<li><b>Der Pool kennt keine Luftschläge und kaum Befestigungen</b>, also lohnt es sich nicht, darauf zu antworten.</li>
<li>Der Bot wurde nur 6 Generationen trainiert; ein Teil der Parameter hat sich kaum von der Startfassung entfernt.</li>
</ul></div>

<h2>6 Grenzen</h2>
<div class="box warn"><div class="t">Was dieses Paper nicht belegt</div><ul>
<li>Die Stärke gilt für <b>diese Gegner und diese Regeln</b>. Gegen Menschen haben wir nicht getestet; Menschen sind unberechenbarer und spielen anders als die Skript-Gegner.</li>
<li>Das Training nutzt eine <b>Evolutionsstrategie mit unabhängiger Streuung</b>, nicht die volle CMA-ES; es gab keinen Vergleich mit anderen Verfahren (Bayessche Optimierung, SPSA), nur mit der Handabstimmung.</li>
<li><b>Rauschen:</b> ${EV.G} Spiele je Paarung genügen für große Unterschiede, nicht für kleine (siehe Paper 1, Abb. 4). Intervalle stehen bei jedem Ergebnis.</li>
<li>Die Simulation ist deterministisch bis auf die Saat; der Zufall im Bot ist begrenzt. Sehr ähnliche Spiele können daher gleich ausgehen (siehe Konter-Matrix).</li>
<li>Die Spieldauer ist auf 8 Minuten begrenzt; danach entscheidet die Punktewertung. Ein Teil der Spiele endet so (Spalte „mittlere Dauer“).</li>
<li>Die Rangfolge in Elo-Einheiten nimmt eine eindimensionale Stärke an; bei Konter-Zyklen ist das eine Vereinfachung.</li>
</ul></div>

<h2>7 Nachbau</h2>
<p>Alle Skripte liegen im Repo unter <code>test/</code>; die Daten unter <code>docs/papers/data/</code>.</p>
<pre>node test/bot-matrix.mjs 6 8          # Konter-Matrix  -> data/matrix.json
node test/bot-train.mjs 12 8 2 8      # Training       -> data/train-state.json, train-log.json
node test/bot-eval.mjs 16 8           # Auswertung     -> data/eval.json
node docs/papers/build/paper2.mjs     # dieses PDF</pre>
`;

await renderPaper({
  kicker: "Forschungs- und Lernpapier 2 von 2",
  title: "Training der Hexfront-Bots: Methodik, Verlauf und Ergebnisse",
  subtitle: "Evolutionsstrategie gegen einen Gegnerpool mit Ruhmeshalle, geprüft an unbekannten Gegnern",
  meta: "Hexfront · Winning Son Studios · Stand 14.12.2026 · Entwurf zur Durchsicht",
  abstract: `Wir haben die schwere Stufe des Hexfront-Bots mit einer rangbasierten Evolutionsstrategie trainiert: ${LOG.length} Generationen, ${totalMatches} ganze Spiele, ${fx(trainHours, 1)} Stunden Rechenzeit auf 11 Kernen. Bewertet wurde gegen einen Pool aus altem Bot, Stufen, Einzelkarten- und Wirtschafts-Armeen sowie den früheren Champions. Der trainierte Bot gewinnt direkt gegen die handgeschriebene schwere Stufe ${pct(tvH / dir_.games)} der Spiele (Intervall ${pct(tvLo)} bis ${pct(tvHi)}). Das Paper zeigt Konter-Struktur, Trainingsverlauf, verschobene Parameter, Rangfolge, Prüfung an vier unbekannten Gegnern und Ablationen der einzelnen Bausteine; die Grenzen stehen im letzten Abschnitt.`,
  body,
  outPdf: dir + "Hexfront-Bot-Training-2-Ergebnisse.pdf",
  outHtml: dir + "build/paper2.html",
});
console.log("paper 2 written");
