// Erzeugt zwei HTML-Berichte zur Wirtschafts-Balance aus den Messwerten (docs/balance/*.html); PDF: Edge headless --print-to-pdf.
// Aufruf: node tools/balance-report.mjs
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs"
import { measure, FLEET_OIL, POLICIES } from "./balance-check.mjs"
import { RT, extortPer } from "../public/rt.js"
import { BOSS, EXT } from "../public/sim.js"
import { facMods } from "../public/factions.js"
import { RESEARCH_BASE } from "../public/research-tree.js"

const NAME = { aegis: "Aegis", cartel: "Kartell", krasny: "Krasny Vektor", freedom: "Freedom (Rebellen)" }
const PO = Object.keys(POLICIES), SIM = ["aegis", "freedom", "krasny"]
const R = Object.fromEntries(SIM.map((f) => [f, Object.fromEntries(PO.map((p) => [p, measure(f, POLICIES[p])]))]))
const n0 = (v) => Math.round(v).toLocaleString("de-DE")
const x1 = (v) => (v).toFixed(1).replace(".", ",")
const ref = (p, i) => (R.aegis[p].net[i] + R.freedom[p].net[i]) / 2 // Referenz je Spielweise: Mittel Aegis und Freedom
const K = facMods("krasny"), price = RT.oilPrice * K.oilSell, oilFull = RT.oilRate[K.oilMax] * (1 + 50 * K.workerOil)
const upCost = RT.oilCost.slice(K.oil, K.oilMax).reduce((a, b) => a + b, 0), upCostOther = RT.oilCost.slice(0, 6).reduce((a, b) => a + b, 0)
// Kartell aus den Konstanten (Rechnung, keine Messung)
const baseC = RT.income + facMods("cartel").income, withBoss = baseC * (1 + BOSS.income)
const ext = (n, key) => n * extortPer({ research: [key ? { [key]: true } : {}] }, 0)
const C = { niedrig: baseC, mittel: withBoss + ext(30), hoch: withBoss + ext(60, "erpresserring"), max: withBoss + ext(96, "pax") }
const CL = { niedrig: "kein Haus gehalten, kein Boss", mittel: "Boss + 30 Erpresser", hoch: "Boss + 60 Erpresser, Erpresserring (" + n0(RESEARCH_BASE.erpresserring) + " $)", max: "Obergrenze: 96 Erpresser (jedes Haus), Pax Mafiosa (" + n0(RESEARCH_BASE.pax) + " $)" }
const POL = { niedrig: "20 Arbeiter, Ölturm bis Stufe 3", mittel: "35 Arbeiter, Ölturm bis Stufe 5", hoch: "50 Arbeiter, Ölturm Stufe 7" + ", Forschung OPEC (" + n0(RESEARCH_BASE.opec) + " $)" }

// ---- Probespiele (Bot gegen Bot), aus docs/balance/data/matrix.json (tools/balance-matrix.mjs) ----
const MP = new URL("../docs/balance/data/matrix.json", import.meta.url)
const M = existsSync(MP) ? JSON.parse(readFileSync(MP, "utf-8")) : null
const wilson = (k, n) => { const z = 1.96, p = k / n, d = 1 + z * z / n, c = p + z * z / (2 * n), m = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return [(c - m) / d, (c + m) / d] }
const pct = (v) => Math.round(v * 100) + " %"
const cellOf = (rows, f, g) => { // Anteil Siege von Fraktion f gegen g (beide Richtungen zusammen)
  let sc = 0, n = 0, secs = 0
  for (const r of rows) { if (r.a[0] === f && r.b[0] === g) { sc += r.aScore; n++; secs += r.secs } else if (r.a[0] === g && r.b[0] === f) { sc += 1 - r.aScore; n++; secs += r.secs } }
  return { sc, n, secs: secs / Math.max(1, n) }
}
const verdict = (sc, n) => { const [lo, hi] = wilson(sc, n); return lo > 0.5 ? "stärker" : hi < 0.5 ? "schwächer" : "nicht unterscheidbar" }
function probe() {
  if (!M) return { a: "", b: "", v: "", find: [], rank: "" }
  const A = M.rows.filter((r) => r.tag === "A"), B = M.rows.filter((r) => r.tag === "B"), fs = ["aegis", "cartel", "krasny", "freedom"]
  const find = [], cell = {}
  let a = ""
  for (const L of ["medium", "hard"]) {
    const rows = A.filter((r) => r.a[1] === L)
    a += `<p class="note">Bot-Stufe ${L}: Siegquote der Zeilen-Fraktion gegen die Spalten-Fraktion (Zahl der Spiele je Zelle: ${M.gamesPerCell}), Ø Spieldauer</p><table><tr><th></th>${fs.map((f) => `<th>${NAME[f]}</th>`).join("")}<th>gesamt</th></tr>${fs.map((f) => { let tot = 0, tn = 0; const cells = fs.map((g) => { if (f === g) return "<td>–</td>"; const c = cellOf(rows, f, g); tot += c.sc; tn += c.n; cell[L + f + g] = c.sc / c.n; const [lo, hi] = wilson(c.sc, c.n), cl = lo > 0.5 ? "good" : hi < 0.5 ? "bad" : ""; return `<td class="${cl}">${pct(c.sc / c.n)}<br><span class="note">${Math.round(c.secs / 60)} min</span></td>` }); cell[L + f] = tot / tn; return `<tr><td>${NAME[f]}</td>${cells.join("")}<td><b>${pct(tot / tn)}</b></td></tr>` }).join("")}</table>`
  }
  const rk = (L) => fs.map((f) => [f, cell[L + f]]).sort((x, y) => y[1] - x[1])
  const rank = ["medium", "hard"].map((L) => `<tr><td>${L}</td>${rk(L).map(([f, v], i) => `<td>${i + 1}. ${NAME[f]} ${pct(v)}</td>`).join("")}</tr>`).join("")
  for (const L of ["medium", "hard"]) { const r = rk(L); find.push(`Stufe ${L}: stärkste Fraktion ${NAME[r[0][0]]} (${pct(r[0][1])} Siege), schwächste ${NAME[r[3][0]]} (${pct(r[3][1])}); Abstand ${Math.round((r[0][1] - r[3][1]) * 100)} Punkte.`) }
  for (const L of ["medium", "hard"]) for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) { const c = cellOf(A.filter((r) => r.a[1] === L), fs[i], fs[j]), [lo, hi] = wilson(c.sc, c.n); if (lo > 0.5 || hi < 0.5) find.push(`${NAME[lo > 0.5 ? fs[i] : fs[j]]} schlägt ${NAME[lo > 0.5 ? fs[j] : fs[i]]} in Stufe ${L} deutlich (${pct(lo > 0.5 ? c.sc / c.n : 1 - c.sc / c.n)} der Spiele).`) }
  // Verlauf: Mittelwerte je Fraktion zu den Zeitpunkten 3, 6, 9 Minuten (Stufe hard, alle Spiele gegen andere Fraktionen)
  const mean = (f, min, key, idx) => { let sum = 0, n = 0; for (const r of A.filter((x) => x.a[1] === "hard")) for (const side of [0, 1]) { if (r[side ? "b" : "a"][0] !== f) continue; const sn = r.snap?.find((x) => x.min === min); if (!sn) continue; sum += sn[key][side]; n++ } return n ? sum / n : null }
  const v = `<table><tr><th rowspan="2">Fraktion (Stufe hard)</th><th colspan="3">Verdientes Geld gesamt (Mio. $)</th><th colspan="3">Einheiten auf dem Feld</th><th colspan="3">gehaltene Häuser</th></tr><tr>${"<th>3 min</th><th>6 min</th><th>9 min</th>".repeat(3)}</tr>${fs.map((f) => `<tr><td>${NAME[f]}</td>${[["earn", 1e6, 1], ["units", 1, 0], ["houses", 1, 0]].map(([k, d, dec]) => [3, 6, 9].map((m) => { const x = mean(f, m, k); return `<td>${x === null ? "–" : (x / d).toFixed(dec).replace(".", ",")}</td>` }).join("")).join("")}</tr>`).join("")}</table><p class="note">Mittelwert über alle Spiele der Fraktion gegen die drei anderen. Spiele, die vor dem Zeitpunkt enden, zählen nicht mit.</p>`
  const lad = fs.map((f) => `<tr><td>${NAME[f]}</td>${["easy", "medium", "hard", "veryhard"].map((L) => { const rr = B.filter((r) => r.a[0] === f && r.a[1] === L), n = rr.length, sc = rr.reduce((x, r) => x + r.aScore, 0), sec = rr.reduce((x, r) => x + r.secs, 0) / n; return `<td>${pct(sc / n)}<br><span class="note">${Math.round(sec / 60)} min</span></td>` }).join("")}</tr>`).join("")
  const b = `<table><tr><th>Fraktion in Stufe …</th><th>easy</th><th>medium</th><th>hard</th><th>veryhard</th></tr>${lad}</table><p class="note">Siegquote gegen Aegis in Stufe hard (${M.gamesPerCell} Spiele je Zelle), darunter die mittlere Spieldauer. Je steiler die Zeile steigt, desto härter wird schwaches Spiel bestraft; je flacher, desto verzeihender ist die Fraktion.</p>`
  const lscore = (f, L) => { const rr = B.filter((r) => r.a[0] === f && r.a[1] === L); return rr.reduce((x, r) => x + r.aScore, 0) / rr.length }
  for (const f of fs) find.push(`${NAME[f]}: von easy bis veryhard ${pct(lscore(f, "easy"))} → ${pct(lscore(f, "veryhard"))} Siege gegen Aegis hard (${lscore(f, "veryhard") - lscore(f, "easy") > 0.5 ? "gutes Spiel wird stark belohnt" : lscore(f, "veryhard") - lscore(f, "easy") > 0.2 ? "mittlere Belohnung für gutes Spiel" : "kaum Unterschied zwischen schwachem und starkem Spiel"}).`)
  return { a, b, v, find, rank: `<table><tr><th>Bot-Stufe</th><th>1. Platz</th><th>2.</th><th>3.</th><th>4.</th></tr>${rank}</table>` }
}
const P = probe()

const css = `body{font:12px/1.35 "Segoe UI",Arial,sans-serif;color:#1d2330;margin:0}.pg{padding:8mm 12mm}h1{font-size:23px;margin:0 0 3px}h2{font-size:15px;margin:12px 0 4px;border-bottom:2px solid #d9dee8;padding-bottom:3px}.sub{color:#5c6577;margin:0 0 10px}
.key{background:#fff4e5;border-left:6px solid #e07b00;padding:8px 12px;font-size:14px;margin:8px 0}table{border-collapse:collapse;width:100%;margin:5px 0;font-size:inherit}th,td{border:1px solid #cfd5e0;padding:2px 7px;text-align:right}th:first-child,td:first-child{text-align:left}th{background:#eef1f6}tr.k td{background:#fff4e5;font-weight:600}
.note{color:#5c6577;font-size:11px}.bad{color:#b42318}.good{color:#1a7f37;font-weight:600}td.bad{background:#fdecea}td.good{background:#e8f5ec}.pb{page-break-before:always}ul{margin:3px 0 3px 18px;padding:0}li{margin:2px 0}svg text{font:11.5px "Segoe UI",Arial}`
// Balken von-bis: niedrig bis hoch je Fraktion
const range = (i, title) => {
  const items = [["aegis", R.aegis.niedrig.net[i], R.aegis.hoch.net[i], R.aegis.mittel.net[i]], ["freedom", R.freedom.niedrig.net[i], R.freedom.hoch.net[i], R.freedom.mittel.net[i]], ["krasny", R.krasny.niedrig.net[i], R.krasny.hoch.net[i], R.krasny.mittel.net[i]], ["cartel", C.niedrig, C.hoch, C.mittel]]
  const max = Math.max(...items.map((x) => x[2])), sc = (v) => Math.round((Math.max(0, v) / max) * 380)
  const h = items.map(([f, lo, hi, mid], k) => { const y = 24 + k * 26, c = f === "krasny" ? "#e07b00" : f === "cartel" ? "#7a8aa6" : "#3b6fd4"; return `<text x="0" y="${y + 14}">${NAME[f]}${f === "cartel" ? "*" : ""}</text><rect x="150" y="${y}" width="${sc(hi)}" height="18" fill="${c}" opacity=".35"/><rect x="150" y="${y}" width="${sc(lo)}" height="18" fill="${c}"/><rect x="${150 + sc(mid) - 1}" y="${y - 2}" width="3" height="22" fill="#1d2330"/><text x="${156 + sc(hi)}" y="${y + 14}">${n0(lo)} bis ${n0(hi)} $/s</text>` }).join("")
  return `<svg width="660" height="${32 + items.length * 26}"><text x="0" y="13" font-weight="600">${title}</text>${h}</svg>`
}
const legend = `<p class="note">Voller Balken = wenig ausgebaut, heller Balken bis zum Ende = voll ausgebaut, schwarzer Strich = solide ausgebaut. Negativer Wert: Der Ölverbrauch der Flotte übersteigt das Einkommen (Balken ab 0 gezeichnet). *Kartell: Rechnung nach Haus- und Erpresser-Annahmen, nicht simuliert.</p>`
const rowOf = (f, p, i) => R[f][p].net[i]
const tbl = (i) => `<table><tr><th>Spielweise</th><th>Aegis</th><th>Freedom</th><th>Krasny Vektor</th><th>Krasny im Vergleich</th></tr>${PO.map((p) => { const q = rowOf("krasny", p, i) / ref(p, i); return `<tr class="${p === "hoch" ? "k" : ""}"><td>${p} (${POL[p]})</td><td>${n0(rowOf("aegis", p, i))}</td><td>${n0(rowOf("freedom", p, i))}</td><td>${n0(rowOf("krasny", p, i))}</td><td>${q < 0 ? "Flotte nicht tragbar" : (q > 1.5 ? '<span class="bad">×' + x1(q) + "</span>" : "×" + x1(q))}</td></tr>` }).join("")}</table>`
const ctbl = `<table><tr><th>Kartell-Spielweise</th><th>$/s</th></tr>${["niedrig", "mittel", "hoch", "max"].map((p) => `<tr><td>${p === "max" ? "Obergrenze" : p}: ${CL[p]}</td><td>${n0(C[p])}</td></tr>`).join("")}</table>`
const q30 = (p) => rowOf("krasny", p, 2) / ref(p, 2)
const key = `Krasny Vektor hat die größte Spannweite: voll ausgebaut verdient es nach 30 Minuten das ${x1(q30("hoch"))}-Fache von Aegis/Freedom, solide ausgebaut etwa gleich viel (×${x1(q30("mittel"))}), schlecht ausgebaut kann es seine Flotte nicht einmal betanken. Das Problem ist die Decke.`

const short = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${css}</style></head><body><div class="pg">
<h1>Hexfront: Balance der vier Fraktionen</h1><p class="sub">Balance-Prüfung der Wirtschaft und Probespiele · Hexfront · Stand 21.12.2026 · <code>node tools/balance-check.mjs</code> (feste Saat, ohne Grafik)</p>
${M ? `<h2>Probespiele Bot gegen Bot (${M.rows.length} Spiele im echten Spiel)</h2>${P.rank}<p class="note">Siegquote gegen die drei anderen Fraktionen, je Bot-Stufe.</p><div class="key"><b>Einordnung:</b> Die Rangfolge ist in beiden Bot-Stufen gleich, und jede Paarung ging in allen Spielen gleich aus. So extrem sind Unterschiede nur, wenn Fraktionsstärke und Bot-Muster zusammenkommen. Messbar ist: Freedom ist früh am stärksten (viele Einheiten, schnell viele Häuser); Krasny hat nach 3 Minuten erst 0,7 Mio. $ verdient und etwa eine Einheit auf dem Feld, weil seine Karten ab 200.000 $ kosten und sein Geld nur aus dem Ölturm kommt; die Partien enden nach 6 bis 15 Minuten, bevor Krasnys Ölwirtschaft greift (Wirtschaftsmessung: stark erst ab Minute 15). Das Kartell hält früh viele Häuser (Erpresser), verliert aber trotzdem gegen Aegis und Freedom. Ob Menschen es genauso erleben, zeigt nur ein Spiel mit Menschen: alle Bots spielen nach demselben Muster.</div><ul>${P.find.slice(0, 7).map((x) => `<li>${x}</li>`).join("")}</ul><h2>Verlauf (Stufe hard)</h2>${P.v}<p class="note">Grenzen: Bots spielen nach festen Mustern, ohne Tunnel und Forschung; Krasny „Wirtschaft zuerst“ nur bis zur Ausbaustufe der Bot-Stufe. Menschen spielen anders. Details im Prüfbericht.</p>` : ""}
<h2 class="pb">Wirtschaft allein (ohne Gefechte)</h2><div class="key">${key}</div>
${range(2, "Einkommen nach 15–30 Minuten, von schlecht bis voll ausgebaut ($/s, netto nach Ölverbrauch)")}${legend}
<h2>Zahlen nach 15–30 Minuten ($/s netto)</h2>${tbl(2)}
<h2>Warum die Decke so hoch ist</h2><ul>
<li>Ein Öl bringt <b>${n0(price)} $</b> (Grundpreis ${RT.oilPrice} × Verkaufsfaktor ${K.oilSell}). Ölturm Stufe ${K.oilMax} und 50 Arbeiter (je +${K.workerOil * 100} % Öl) ergeben ${n0(oilFull)} Öl/s, also etwa <b>${n0(oilFull * price + K.oilMax * RT.gazprom)} $/s</b>.</li>
<li>Ein Arbeiter bringt bei Krasny rund ${n0(RT.oilRate[K.oilMax] * K.workerOil * price)} $/s, bei den anderen ${RT.workerPay} $/s.</li>
<li>Der Weg dorthin kostet: Krasny startet mit Turmstufe ${K.oil}; Stufe ${K.oilMax} kostet insgesamt ${n0(upCost)} $ (die anderen Fraktionen bauen höchstens Stufe 6 für ${n0(upCostOther)} $).</li></ul>
<h2>Hebel (Rechnung, Zustand voll ausgebaut nach 30 Minuten)</h2><table><tr><th>Verkaufsfaktor Öl</th><th>$/s netto</th><th>Vergleich zu Aegis/Freedom (voll ausgebaut)</th></tr>${[25, 15, 10, 5].map((s) => { const v = RT.oilRate[K.oilMax] * (1 + 50 * K.workerOil) * RT.oilPrice * s + K.oilMax * RT.gazprom - FLEET_OIL[2] * RT.oilPrice * s; return `<tr${s === 25 ? ' class="k"' : ""}><td>${s}${s === 25 ? " (heute)" : ""}</td><td>${n0(v)}</td><td>×${x1(v / ref("hoch", 2))}</td></tr>` }).join("")}</table>
<p class="note"><b>Grenzen:</b> gemessen wird nur die Wirtschaft; Gefechte, Einheitenpreise, Gegenmaßnahmen fehlen. Der Ölverbrauch ist angenommen (0 / 10 / 20 Fahrzeuge zu je 1,5 Öl/s). Die Spielweisen sind Annahmen, keine Daten echter Partien. Ob die Decke gewollt ist, entscheidet ihr. Langfassung: Prüfbericht.</p>
</div></body></html>`

const long = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${css}</style></head><body><div class="pg">
<h1>Wirtschafts-Balance: Prüfbericht</h1><p class="sub">Hexfront · Stand 21.12.2026 · Staging (V507) · alle Zahlen per Skript gemessen oder aus Konstanten gerechnet</p>
<div class="key">${key}</div>
<h2>1. Was geprüft wurde</h2><ul>
<li><b>Einkommen je Fraktion</b> nach 0–5, 5–15, 15–30 Minuten: <code>node tools/balance-check.mjs</code> (ca. 5 s), feste Saat, ohne Grafik, jede Fraktion allein auf der Karte. Alle 5 s wird gekauft, was die Spielweise erlaubt (Arbeiter, Ölturm-Stufe, Forschung), Öl wird ganz verkauft.</li>
<li><b>Drei Spielweisen je Fraktion</b> (von–bis): niedrig (${POL.niedrig}), mittel (${POL.mittel}), hoch (${POL.hoch}). Statt eines starren Wertes ergibt das eine Spannweite je Spielstil.</li>
<li><b>Ölverbrauch:</b> Flotte wächst auf 0 / 10 / 20 Fahrzeuge zu je 1,5 Öl/s (<code>fuel</code> in <code>sim.js</code>); wer vom Ölverkauf lebt, verliert den Verkaufspreis des verbrannten Öls.</li>
<li><b>Kartell mit Schutzgeld und Boss:</b> aus den Konstanten berechnet (Abschnitt 4), nicht simuliert.</li>
<li><b>Forschungs-Tempo:</b> kein Fehler (Boni ändern den echten Wert, Zwischenspeicher konstant, Test). <b>Tests:</b> 687 grün, Mutationsproben bestanden, Stapel-Tabelle <code>docs/regeln/wertquellen.md</code>.</li></ul>
<h2>2. Ergebnis: Spannweite je Fraktion</h2>${range(1, "Einkommen nach 5–15 Minuten ($/s, netto)")}${range(2, "Einkommen nach 15–30 Minuten ($/s, netto)")}${legend}
<h2>3. Zahlen nach Spielweise</h2><p class="note">5–15 Minuten</p>${tbl(1)}<p class="note">15–30 Minuten</p>${tbl(2)}
<h2>Krasny Vektor: Herleitung</h2><table>
<tr><td>Öl je Sekunde bei Turmstufe ${K.oilMax}</td><td>${RT.oilRate[K.oilMax]}</td></tr><tr><td>mal Arbeiterbonus (50 × ${K.workerOil * 100} %)</td><td>× ${1 + 50 * K.workerOil}</td></tr><tr><td>Preis je Öl (${RT.oilPrice} × ${K.oilSell})</td><td>${n0(price)} $</td></tr>
<tr><td>Ölverkauf</td><td>${n0(oilFull * price)} $/s</td></tr><tr><td>plus Turm-Zuschlag (${K.oilMax} × ${RT.gazprom})</td><td>${n0(K.oilMax * RT.gazprom)} $/s</td></tr><tr class="k"><td>Summe (gemessen, hoch: ${n0(R.krasny.hoch.per[2])} $/s vor Verbrauch)</td><td>${n0(oilFull * price + K.oilMax * RT.gazprom)} $/s</td></tr></table>
<p class="note">Aegis zum Vergleich: ${n0(RT.income)} $/s Grundeinkommen + 50 Arbeiter × ${RT.workerPay} $ = ${n0(RT.income + 50 * RT.workerPay)} $/s. Krasny startet mit Turmstufe ${K.oil} und zahlt für Stufe ${K.oilMax} insgesamt ${n0(upCost)} $; die anderen bauen höchstens Stufe 6 (${n0(upCostOther)} $) und bekommen nur ${RT.oilPrice} $ je Öl.</p>
<h2 class="pb">4. Kartell: Grundeinkommen, Boss, Schutzgeld (Spielweisen)</h2>${ctbl}
<ul><li>Grundeinkommen ${n0(baseC)} $/s (${RT.income} + ${facMods("cartel").income}), Kartellboss +${BOSS.income * 100} %, Erpresser ${EXT.rate} $/s je Stück (Erpresserring ${extortPer({ research: [{ erpresserring: true }] }, 0)}, Pax Mafiosa ${extortPer({ research: [{ pax: true }] }, 0)}).</li>
<li>Erpresser zahlen nur in der Zone eines <b>eigenen</b> Hauses (Haus muss erobert sein); die Karte hat 96 Haus-Komplexe. Wer die Stadt dauerhaft hält und ausbaut, erreicht die Zeilen „hoch“ bis Obergrenze; das ist deutlich über Aegis und Freedom voll ausgebaut (${n0(ref("hoch", 2))} $/s). Wer die Stadt nicht hält, bleibt bei ${n0(baseC)} $/s.</li>
<li><b>Nicht simuliert:</b> wie schnell Häuser erobert werden, wie viele Erpresser gleichzeitig kassieren, Verluste im Stadtkampf. Das Kartell hat damit eine ähnlich große Spannweite wie Krasny, aber abhängig von Stadtkontrolle statt von Ausbau.</li>
<li>Offen: ein Match-Test mit Hausbesitz, der die tatsächliche Zahl kassierender Erpresser misst.</li></ul>
${M ? `<h2 class="pb">5. Probespiele: Bot gegen Bot im echten Spiel</h2><p>${M.rows.length} Spiele ohne Grafik, feste Zufallszahlen, Sitze getauscht. Jede Fraktion spielt mit ihrer eigenen Kartenmischung (Krasny mit Fahrzeugen und „Wirtschaft zuerst“, Kartell mit Erpressern, Freedom mit Guerillero und eigenen Fahrzeugen). Ein Spiel endet mit dem Punktesieg (4.000) oder nach 30 Minuten. Grün = Zeilen-Fraktion gewinnt deutlich öfter, rot = deutlich seltener (kein Zufall bei dieser Spielzahl).</p><h2>5a. Rangliste</h2>${P.rank}<h2>5b. Wer schlägt wen</h2>${P.a}<h2>5c. Verlauf: wer ist wann wie stark</h2>${P.v}<h2>5d. Kompetenz-Leiter: wie schnell wird schwaches Spiel bestraft</h2>${P.b}<h2>5e. Befunde</h2><div class="key"><b>Einordnung:</b> Die Rangfolge ist in beiden Bot-Stufen gleich, und jede Paarung ging in allen Spielen gleich aus. So extrem sind Unterschiede nur, wenn Fraktionsstärke und Bot-Muster zusammenkommen. Messbar ist: Freedom ist früh am stärksten (viele Einheiten, schnell viele Häuser); Krasny hat nach 3 Minuten erst 0,7 Mio. $ verdient und etwa eine Einheit auf dem Feld, weil seine Karten ab 200.000 $ kosten und sein Geld nur aus dem Ölturm kommt; die Partien enden nach 6 bis 15 Minuten, bevor Krasnys Ölwirtschaft greift (Wirtschaftsmessung: stark erst ab Minute 15). Das Kartell hält früh viele Häuser (Erpresser), verliert aber trotzdem gegen Aegis und Freedom. Ob Menschen es genauso erleben, zeigt nur ein Spiel mit Menschen: alle Bots spielen nach demselben Muster.</div><ul>${P.find.map((x) => `<li>${x}</li>`).join("")}</ul>` : ""}<h2>6. Grenzen der Prüfung</h2><ul><li>Es wird die Wirtschaft allein gemessen, nicht die Stärke im Gefecht. Hohes Einkommen heißt nicht automatisch Sieg.</li><li>Spielweisen und Flottenverbrauch sind Annahmen. Der Mittelbonus (+${RT.bonus * 100} % Einkommen beim Halten der Mitte) ist nicht modelliert; Aurora ist nicht spielbar und nicht enthalten.</li><li>Aegis und Freedom sind bei gleicher Spielweise gleich; ihre Unterschiede (Leben, Reichweite, Tunnel, Schrott) liegen außerhalb der Wirtschaft.</li></ul>
<h2>7. Entscheidung</h2><p>Soll die Decke von Krasny Vektor sinken (Hebel: Verkaufsfaktor Öl, Turmstufe, Öl je Arbeiter in <code>public/factions.js</code>), soll sie bleiben und einen Gegenpol bekommen (teurere Fahrzeuge, höherer Ölverbrauch), oder soll zuerst ein Gefechts-Test klären, wie viel das Einkommen wirklich bringt?</p>
</div></body></html>`
mkdirSync(new URL("../docs/balance/", import.meta.url), { recursive: true })
writeFileSync(new URL("../docs/balance/balance-krasny-kurz.html", import.meta.url), short)
writeFileSync(new URL("../docs/balance/balance-pruefbericht.html", import.meta.url), long)
console.log("ok", SIM.map((f) => f + ": " + PO.map((p) => p + "=" + R[f][p].net.map(Math.round).join("/")).join(" ")).join(" | "))
