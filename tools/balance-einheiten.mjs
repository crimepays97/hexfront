// Auswertung und Bericht Einheiten- und Fraktions-Balance aus docs/balance/data/{duelle,armeen,matrix}.json  ->  docs/balance/balance-einheiten.html (PDF: Edge headless)
// Aufruf: node tools/balance-einheiten.mjs
import { readFileSync, writeFileSync, existsSync } from "node:fs"
import { cardName } from "../public/rt-cards.js"
import { measure, POLICIES } from "./balance-check.mjs"
import { unitChips } from "../public/rt-cards.js"
import { RT } from "../public/rt.js"
import { UNITS } from "../public/sim.js"

const J = (f) => (existsSync(new URL("../docs/balance/data/" + f, import.meta.url)) ? JSON.parse(readFileSync(new URL("../docs/balance/data/" + f, import.meta.url), "utf-8")) : null)
const U = J("duelle.json"), A = J("armeen.json"), M = J("matrix.json"), T = J("tweaks.json"), P = J("paket.json"), D = J("datenblatt.json")
const FN = { aegis: "Aegis", cartel: "Kartell", krasny: "Krasny Vektor", freedom: "Freedom (Rebellen)" }
const nm = (k) => cardName(k, "de").replace(/\u00ad/g, "")
const n0 = (v) => Math.round(v).toLocaleString("de-DE"), f2 = (v) => v.toFixed(2).replace(".", ","), pc = (v) => Math.round(v * 100) + " %"
const SCRAP = new Set(["pkr", "plz", "dhe", "tec"]), CHIP = new Set(["jav", "mini", "kol", "zar", "vol", "vos", "dro", "btr", "mas", "lob", "bmb"])
const median = (a) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length

// ---- Karten-Duelle -> Kanten je Paar und Budget
const keys = U.cards.map((c) => c.key), info = Object.fromEntries(U.cards.map((c) => [c.key, c]))
const acc = {} // "x|y|budget" -> [edges]
let errs = 0
for (const [x, y, sw, b, rx, ry] of U.rows) { if (rx === null) { errs++; continue } const e = rx - ry; (acc[x + "|" + y + "|" + b] ??= []).push(e) }
const seat = []
for (const k in acc) { const [x, y] = k.split("|"); if (x !== y && acc[k].length === 2) seat.push(Math.abs(acc[k][0] - acc[k][1])) }
seat.sort((a, b) => a - b)
const seatMed = seat[seat.length >> 1], seat90 = seat[Math.floor(seat.length * 0.9)], seatBad = seat.filter((v) => v > 0.3).length
const edge = {} // edge[x][y][budget]
for (const k in acc) { const [x, y, b] = k.split("|"), m = mean(acc[k]); ((edge[x] ??= {})[y] ??= {})[b] = m; if (x !== y) ((edge[y] ??= {})[x] ??= {})[b] = -m }
const pairEdge = (x, y) => mean(U.budgets.map((b) => edge[x][y][b]))
const pairSigns = (x, y) => new Set(U.budgets.map((b) => Math.sign(Math.round(edge[x][y][b] * 20) / 20)))
const score = (k, pool) => mean(pool.filter((o) => o !== k).map((o) => pairEdge(k, o)))
const cards = keys.map((k) => {
  const own = keys.filter((o) => info[o].fac === info[k].fac), other = keys.filter((o) => info[o].fac !== info[k].fac)
  const perB = U.budgets.map((b) => mean(keys.filter((o) => o !== k).map((o) => edge[k][o][b])))
  const wins = keys.filter((o) => o !== k && pairEdge(k, o) > 0.05).length, stable = keys.filter((o) => o !== k && pairSigns(k, o).size === 1).length
  const vs = (pred) => { const o = keys.filter((x) => x !== k && pred(info[x])); return o.length ? mean(o.map((x) => pairEdge(k, x))) : 0 }
  return { perB: U.budgets.map((b) => mean(keys.filter((o) => o !== k).map((o) => edge[k][o][b]))), inf: vs((c) => c.places <= 3), veh: vs((c) => c.places >= 5), k, fac: info[k].fac, price: info[k].price, places: info[k].places, all: score(k, keys), other: score(k, other), own: own.length > 1 ? score(k, own) : null, wins, n: keys.length - 1, stable, lo: Math.min(...perB), hi: Math.max(...perB), mirror: Math.abs(edge[k][k] ? mean(U.budgets.map((b) => edge[k][k][b])) : 0) }
}).sort((a, b) => b.all - a.all)
const med = median(cards.map((c) => c.all)), mad = median(cards.map((c) => Math.abs(c.all - med))) * 1.4826 || 0.1
for (const c of cards) { c.z = (c.all - med) / mad; c.flag = c.z > 1.5 ? "zu stark" : c.z < -1.5 ? "zu schwach" : "" }
const byFac = Object.fromEntries(Object.keys(FN).map((f) => { const cs = cards.filter((c) => c.fac === f); return [f, { avg: mean(cs.map((c) => c.other)), pw: cs.reduce((a, c) => a + c.other * c.price, 0) / cs.reduce((a, c) => a + c.price, 0), cs }] }))
const nDuels = U.rows.length

// ---- Armeen
const mixes = ["billig", "voll", "schwer"], sides = Object.keys(FN).flatMap((f) => mixes.map((m) => f + ":" + m))
const aacc = {}
let anErr = 0
if (A) for (const d of A.duels) { if (d.err) { anErr++; continue } const a = d.fx + ":" + d.mx, b = d.fy + ":" + d.my; (aacc[a + "|" + b + "|" + d.budget] ??= []).push(d.rest[0] - d.rest[1]) }
const aedge = {}
for (const k in aacc) { const [a, b, bu] = k.split("|"), m = mean(aacc[k]); ((aedge[a] ??= {})[b] ??= {})[bu] = m; ((aedge[b] ??= {})[a] ??= {})[bu] = -m }
const aPair = (a, b) => { const v = Object.values(aedge[a]?.[b] ?? {}); return v.length ? mean(v) : null }
const aSide = (s) => { const v = sides.filter((o) => o.split(":")[0] !== s.split(":")[0]).map((o) => aPair(s, o)).filter((x) => x !== null); return v.length ? mean(v) : null }
const aFac = (f) => { const v = sides.filter((s) => s.startsWith(f + ":")).map(aSide).filter((x) => x !== null); return v.length ? mean(v) : null }

const eco = Object.fromEntries(["aegis", "krasny", "freedom"].map((f) => [f, Object.fromEntries(Object.keys(POLICIES).map((p) => [p, measure(f, POLICIES[p]).net[2]]))]))
const botWin = (f) => { if (!M) return null; const rows = M.rows.filter((r) => r.tag === "A" && r.a[1] === "hard"); let sc = 0, n = 0; for (const r of rows) { if (r.a[0] === f) { sc += r.aScore; n++ } else if (r.b[0] === f) { sc += 1 - r.aScore; n++ } } return n ? sc / n : null }
const tw = (k) => T?.rows.find((r) => r.k === k)
const tx = (k) => { const r = tw(k); return r ? `Preis ×${f2(r.mult)} bringt die Kante von ${f2(r.before)} auf ${f2(r.after)}` : "" }
const cd = (k) => cards.find((c) => c.k === k)

// ---- Paket Vorher/Nachher
const sv = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" width="100%" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI,Arial" font-size="10">${body}</svg>`
const COL = { aegis: "#3b6fd4", cartel: "#8a5a2b", krasny: "#c2410c", freedom: "#1a7f37" }
let pk = null
if (P) {
  const cs = { vorher: {}, nachher: {} }, ar = { vorher: {}, nachher: {} }
  for (const [set, x, y, b, sw, rx, ry] of P.cards) { if (rx === null) continue; const e = rx - ry; ((cs[set][x] ??= {})[y] ??= []).push(e); if (x !== y) ((cs[set][y] ??= {})[x] ??= []).push(-e) }
  const cScore = (set, k, pred = () => true) => { const v = Object.entries(cs[set][k] ?? {}).filter(([o]) => o !== k && pred(o)).map(([, a]) => mean(a)); return v.length ? mean(v) : 0 }
  for (const [set, a, b, bu, sw, rx, ry] of P.armies) { if (rx === null) continue; const e = rx - ry; ((ar[set][a] ??= {})[b] ??= []).push(e); if (a !== b) ((ar[set][b] ??= {})[a] ??= []).push(-e) }
  const aS = (set, f) => { const own = Object.keys(ar[set]).filter((x) => x.startsWith(f + ":")); const v = own.map((a) => { const o = Object.entries(ar[set][a]).filter(([b]) => !b.startsWith(f + ":")).map(([, e]) => mean(e)); return o.length ? mean(o) : null }).filter((x) => x !== null); return v.length ? mean(v) : 0 }
  const chg = Object.keys(P.paket)
  const facV = Object.keys(FN).map((f) => { const ks = keys.filter((k) => info[k].fac === f); return { f, cV: mean(ks.map((k) => cScore("vorher", k, (o) => info[o].fac !== f))), cN: mean(ks.map((k) => cScore("nachher", k, (o) => info[o].fac !== f))), aV: aS("vorher", f), aN: aS("nachher", f) } })
  pk = { chg, facV, cScore, nBefore: P.cards.filter((r) => r[0] === "vorher").length + P.armies.filter((r) => r[0] === "vorher").length }
}
const bars = (rows, w = 560) => { // rows: [label, vorher, nachher, color]
  const h = 20 * rows.length + 28, x0 = 170, sc = (w - x0 - 20) / 2
  const X = (v) => x0 + sc * (1 + Math.max(-1, Math.min(1, v)))
  let b = `<line x1="${X(0)}" y1="14" x2="${X(0)}" y2="${h - 6}" stroke="#333"/><text x="${X(-1)}" y="10" fill="#b42318">verliert alles</text><text x="${X(1)}" y="10" text-anchor="end" fill="#1a7f37">gewinnt ohne Verlust</text>`
  rows.forEach(([l, v, n, c], i) => { const y = 20 + i * 20; b += `<text x="${x0 - 6}" y="${y + 11}" text-anchor="end">${l}</text><rect x="${Math.min(X(0), X(v))}" y="${y}" width="${Math.abs(X(v) - X(0))}" height="8" fill="#b9c0cc"/><rect x="${Math.min(X(0), X(n))}" y="${y + 9}" width="${Math.abs(X(n) - X(0))}" height="8" fill="${c}"/><text x="${X(v) + (v >= 0 ? 4 : -4)}" y="${y + 7}" ${v === 0 ? 'display="none"' : ""} text-anchor="${v >= 0 ? "start" : "end"}" fill="#5c6577" font-size="9">${(v >= 0 ? "+" : "") + f2(v)}</text><text x="${X(n) + (n >= 0 ? 4 : -4)}" y="${y + 16}" text-anchor="${n >= 0 ? "start" : "end"}" font-size="9" font-weight="600">${(n >= 0 ? "+" : "") + f2(n)}</text>` })
  return sv(w, h, b)
}
const lines = (series, xs, w = 270, h = 150, xlab = "", fmtx = (x) => x) => { // series: [label,color,[y..]]
  const l = 34, r = 8, t = 8, bt = 24, X = (i) => l + ((w - l - r) * i) / (xs.length - 1), Y = (v) => t + ((h - t - bt) * (1 - Math.max(-1, Math.min(1, v)))) / 2
  let b = [-1, -0.5, 0, 0.5, 1].map((v) => `<line x1="${l}" x2="${w - r}" y1="${Y(v)}" y2="${Y(v)}" stroke="${v === 0 ? "#333" : "#e3e7ee"}"/><text x="${l - 4}" y="${Y(v) + 3}" text-anchor="end" fill="#5c6577" font-size="8">${v > 0 ? "+" : ""}${v}</text>`).join("")
  b += xs.map((x, i) => `<text x="${X(i)}" y="${h - 12}" text-anchor="middle" fill="#5c6577" font-size="8">${fmtx(x)}</text>`).join("") + `<text x="${(l + w) / 2}" y="${h - 2}" text-anchor="middle" fill="#5c6577" font-size="8">${xlab}</text>`
  for (const [lab, c, ys] of series) b += `<polyline fill="none" stroke="${c}" stroke-width="2" points="${ys.map((y, i) => X(i) + "," + Y(y)).join(" ")}"/>`
  const leg = series.map(([lab, c], i) => `<span style="color:${c};font-weight:600;margin-right:8px">&#9632; ${lab}</span>`).join("")
  return sv(w, h, b) + `<div class="note">${leg}</div>`
}
const dps100 = D ? Object.fromEntries(Object.entries(D).filter(([, v]) => v).map(([k, v]) => [k, (v.dps / v.price) * 100000])) : {}
const hp100 = D ? Object.fromEntries(Object.entries(D).filter(([, v]) => v).map(([k, v]) => [k, (v.hp / v.price) * 100000])) : {}
const medDps = median(Object.values(dps100)), medHp = median(Object.values(hp100))
const why = (k) => { const v = D?.[k]; if (!v) return ""; const r = (a, m) => (a / m >= 1 ? "×" + f2(a / m) : "×" + f2(a / m)); return `Leben ${n0(v.hp)} (${r(hp100[k], medHp)} des Medians je 100.000 $), Schaden/s ${f2(v.dps)} (${r(dps100[k], medDps)} des Medians je 100.000 $), Reichweite ${n0(v.range)}, Tempo ${n0(v.speed)}${v.air ? ", Luftziel" : ""}${v.noAir ? ", trifft keine Luftziele" : ""}${v.armorOnly ? ", nur gegen Panzerung" : ""}` }
const ROLE = { jav: "Infanterie (Fahrzeug-Konter)", gue: "Infanterie", gur: "schnelle Infanterie (Tempo 121)", pkr: "Fahrzeug", dhe: "Helikopter", vos: "Helikopter", eli: "Infanterie", flame: "Infanterie (Flamme)", sic: "Infanterie", bab: "Fahrzeug (Fernkampf)", mol: "Infanterie (Wurf)" }
const packSection = pk ? `<h2 class="pb">Vorher / Nachher: Wirkung des Vorschlags-Pakets</h2>
<p>Das Paket ändert nur Preise (Faktor in Klammern). Eine billigere Karte heißt bei gleichem Geld mehr Einheiten, eine teurere weniger. <b>Es ist ein Rechenvorschlag, im Spiel ist nichts geändert.</b> Gemessen: ${n0(P.n)} Kämpfe (<code>node tools/balance-paket.mjs</code>) (Vorher und Nachher je Karten-Duelle bei 3 Budgets und Armee-Kämpfe bei 3 Budgets, beide Sitze).</p>
<h3>Karten: Kante gegen alle anderen Karten (grau = heute, farbig = Paket)</h3>
${bars(pk.chg.map((k) => [nm(k) + " ×" + f2(P.paket[k]), pk.cScore("vorher", k), pk.cScore("nachher", k), COL[info[k].fac]]))}
<h3>Fraktionen: Kante gegen andere Fraktionen</h3>
<div class="note">Karten (Mittel aller Karten der Fraktion)</div>${bars(pk.facV.map((x) => [FN[x.f], x.cV, x.cN, COL[x.f]]))}<div class="note">Armeen (Mittel der drei Mixe billig, voll, schwer)</div>${bars(pk.facV.map((x) => [FN[x.f], x.aV, x.aN, COL[x.f]]))}
<table><tr><th>Fraktion</th><th>Karten heute</th><th>Karten Paket</th><th>Armeen heute</th><th>Armeen Paket</th></tr>${pk.facV.map((x) => `<tr><td>${FN[x.f]}</td><td>${f2(x.cV)}</td><td><b>${f2(x.cN)}</b></td><td>${f2(x.aV)}</td><td><b>${f2(x.aN)}</b></td></tr>`).join("")}</table>
<p>Auffällig: Mit dem Paket wird <b>Aegis</b> die schwächste Fraktion (Karten ${f2(pk.facV.find((x) => x.f === "aegis").cN)}, Armeen ${f2(pk.facV.find((x) => x.f === "aegis").aN)}), weil die anderen näher an die Mitte rücken. Ein zweiter Schritt müsste Aegis stärken (zum Beispiel Sturmsoldat, Grenadier, Mosquito billiger, Beleg Abschnitt 2). Das ist noch nicht gerechnet. Lesart: näher an 0 heißt ausgeglichener; bleibt eine Fraktion weit von 0, müssten Werte wie Leben, Schaden oder Wirtschaft ran.</p>` : ""
const scaleSection = `<h2 class="pb">Skalierung: wie sich Karten mit mehr Geld verhalten</h2>
<p>Je mehr Geld beide Seiten einsetzen, desto größer die Gruppen (250.000 $ bis 4.500.000 $). Eine flache Linie heißt: die Karte ist in kleinen und großen Gruppen gleich gut. Eine steigende Linie heißt: sie wird in großen Gruppen besser (Massen-Karte); eine fallende: sie ist ein Einzel-Held, der in Massen untergeht.</p>
<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px">${[["Freedom", ["gue", "gur", "pkr", "dhe"]], ["Krasny", ["vos", "eli", "bab", "flame"]], ["Kartell und Aegis", ["uzi", "sic", "ak", "jav"]]].map(([t, ks]) => `<div><b>${t}</b>${lines(ks.map((k, i) => [k, ["#1a7f37", "#3b6fd4", "#c2410c", "#8a5a2b"][i], cd(k).perB]), U.budgets, 270, 150, "Budget je Seite", (x) => (x >= 1e6 ? x / 1e6 + " Mio" : x / 1e3 + "k"))}</div>`).join("")}</div>
<h3>Wie der Preis wirkt (Preis-Faktor gegen Kante)</h3>
<p>Jede Linie zeigt, wie sich die Kante einer Karte ändert, wenn man ihren Preis verändert. Wo die Linie die Null-Linie kreuzt, ist der gerechte Preis. Linien, die auch bei hohem Preis über der Null-Linie bleiben (Vostok-7, DIY-Helikopter), lassen sich über den Preis kaum ausgleichen: der Hebel sitzt woanders.</p>
<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px">${[["Zu stark", ["gue", "gur", "pkr", "dhe", "vos"]], ["Zu schwach (Krasny)", ["eli", "flame", "bab"]], ["Zu schwach (andere)", ["mol", "jav", "sic"]]].map(([t, ks]) => `<div><b>${t}</b>${T ? lines(ks.map((k, i) => [k, ["#1a7f37", "#3b6fd4", "#c2410c", "#8a5a2b", "#7a3fb0"][i], tw(k).curve.map(([, e]) => e)]), tw(ks[0]).curve.map(([m]) => m), 270, 150, "Preis-Faktor", (x) => "×" + x) : ""}</div>`).join("")}</div>`
const whySection = `<h2 class="pb">Warum diese Empfehlungen: Werte der Karten</h2>
<p>Je Karte: was sie kostet, was sie kann, und wie sie im Vergleich zum Median aller 37 Karten steht (Leben und Schaden je 100.000 $ Preis). Werte stammen aus dem Simulator (<code>node tools/card-sheet.mjs</code>).</p>
<table style="font-size:10px"><tr><th>Karte</th><th>Typ</th><th>Preis</th><th>Leben</th><th>Schaden/s</th><th>Reichw.</th><th>Tempo</th><th>Leben je 100k (×Median)</th><th>Schaden/s je 100k (×Median)</th><th>Kante</th><th>Empfehlung</th></tr>
${["gue", "gur", "pkr", "dhe", "vos", "eli", "flame", "bab", "mol", "sic", "jav"].filter((k) => D?.[k]).map((k) => { const v = D[k], c = cd(k), r = tw(k); return `<tr class="${c.flag ? "k" : ""}"><td>${nm(k)} <span class="note">${FN[c.fac]}</span></td><td>${ROLE[k] ?? ""}</td><td>${n0(v.price)}</td><td>${n0(v.hp)}</td><td>${f2(v.dps)}</td><td>${n0(v.range)}</td><td>${n0(v.speed)}</td><td>${n0(hp100[k])} (×${f2(hp100[k] / medHp)})</td><td>${f2(dps100[k])} (×${f2(dps100[k] / medDps)})</td><td>${(c.all >= 0 ? "+" : "") + f2(c.all)}</td><td>${P?.paket[k] ? "Paket: Preis ×" + f2(P.paket[k]) : r ? "Test: Preis ×" + f2(r.mult) : ""}${r && Math.abs(r.after) > 0.15 ? " <span class=\"note\">(Preis allein reicht nicht: bester Preis lässt Kante " + f2(r.after) + ")</span>" : ""}</td></tr>` }).join("")}</table>
<p class="note">Median aller Karten: Leben ${n0(medHp)} und Schaden/s ${f2(medDps)} je 100.000 $. Ausreißer nach oben im Leben oder Schaden je Preis erklären die starke Kante; Karten, die in beidem unter dem Median liegen, sind zu teuer. Treibstoff, Schrott und Chips sind nicht eingerechnet.</p>
<h3>Warum die Helikopter trotzdem vorn liegen</h3><p>Der Vostok-7 hat nur ${f2(dps100.vos / medDps)}-fach den Median-Schaden je Preis und ${f2(hp100.vos / medHp)}-fach das Median-Leben, ist aber die zweitstärkste Karte. Der Grund steht nicht im Preis: nur ${Object.values(D ?? {}).filter((v) => v?.hitsAir).length} von ${Object.keys(D ?? {}).length} Karten können Luftziele treffen (die meisten Fahrzeuge und Wurf-Waffen sind <code>noAir</code>), und der Helikopter fliegt mit Tempo 120 bis 130. Er gewinnt also, weil der Gegner kaum antworten kann, nicht wegen seiner Werte. Hebel: Zahl der Luftabwehr-Karten, Luftabwehr-Reichweite oder Leben des Helikopters, nicht der Preis allein (Beleg: der Vostok-7 bleibt selbst bei 2,5-fachem Preis über der Null-Linie, Abschnitt Skalierung).</p>`
// ---- Darstellung
const heat = (e) => { const a = Math.min(1, Math.abs(e)); const c = e >= 0 ? `rgba(26,127,55,${(0.12 + a * 0.75).toFixed(2)})` : `rgba(180,35,24,${(0.12 + a * 0.75).toFixed(2)})`; return c }
const order = [...cards].sort((a, b) => Object.keys(FN).indexOf(a.fac) - Object.keys(FN).indexOf(b.fac) || b.price - a.price).map((c) => c.k)
const matrix = `<table class="hm"><tr><th style="width:150px"></th>${order.map((k) => `<th class="v">${k}</th>`).join("")}</tr>${order.map((x) => `<tr><th class="l">${nm(x)} <span class="note">${x}</span></th>${order.map((y) => x === y ? '<td class="d"></td>' : `<td style="background:${heat(pairEdge(x, y))}" title="${x} gegen ${y}: ${f2(pairEdge(x, y))}"></td>`).join("")}</tr>`).join("")}</table><p class="note">Grün: Zeilen-Karte gewinnt bei gleichem Geldwert, rot: verliert. Sortiert nach Fraktion (Aegis, Kartell, Krasny, Freedom), innerhalb nach Preis absteigend.</p>`
const cardTable = (list) => `<table><tr><th>Karte</th><th>Fraktion</th><th>Preis</th><th>Plätze</th><th>Mittel gegen alle</th><th>gegen andere Fraktionen</th><th>gegen Infanterie</th><th>gegen Fahrzeuge</th><th>Siege</th><th>stabil</th><th>Spanne über Budgets</th><th>Befund</th></tr>${list.map((c) => `<tr class="${c.flag ? "k" : ""}"><td>${nm(c.k)} <span class="note">${c.k}</span>${SCRAP.has(c.k) ? ' <span class="note">+ Schrott</span>' : ""}${CHIP.has(c.k) ? ' <span class="note">+ Chips</span>' : ""}</td><td>${FN[c.fac]}</td><td>${n0(c.price)}</td><td>${c.places}</td><td>${(c.all >= 0 ? "+" : "") + f2(c.all)}</td><td>${(c.other >= 0 ? "+" : "") + f2(c.other)}</td><td>${(c.inf >= 0 ? "+" : "") + f2(c.inf)}</td><td>${(c.veh >= 0 ? "+" : "") + f2(c.veh)}</td><td>${c.wins}/${c.n}</td><td>${c.stable}/${c.n}</td><td>${f2(c.lo)} bis ${f2(c.hi)}</td><td>${c.flag ? `<b class="${c.flag === "zu stark" ? "bad" : "note"}">${c.flag}</b>` : ""}</td></tr>`).join("")}</table>`


// ---- Runde 2: Gesamtkosten, Luftabwehr, Wert einzelner Werte, Kennzahlen, Klassen
const E = J("duelle-eff.json"), S2 = J("szenarien.json"), RG = J("reichweite.json")
const rgm = (fr, opp, g = 1) => { const v = RG.rows.filter((r) => r[0] === fr && r[1] === g && r[7] !== null && (!opp || r[3] === opp)).map((r) => r[7] - r[8]); return v.length ? mean(v) : 0 }
const simple = (Uj) => { const a = {}; for (const [x, y, , , rx, ry] of Uj.rows) { if (rx === null || x === y) continue; const e = rx - ry; (a[x] ??= []).push(e); (a[y] ??= []).push(-e) } return Object.fromEntries(Object.entries(a).map(([k, v]) => [k, mean(v)])) }
const rankOf = (sc) => Object.fromEntries(Object.entries(sc).sort((p, q) => q[1] - p[1]).map(([k], i) => [k, i + 1]))
const spear = (xs, ys) => { const r = (a) => { const o = a.map((v, i) => [v, i]).sort((p, q) => p[0] - q[0]), out = []; o.forEach(([, i], k) => (out[i] = k)); return out }, rx = r(xs), ry = r(ys), n = xs.length, mx = (n - 1) / 2; let c = 0, sx = 0, sy = 0; for (let i = 0; i < n; i++) { c += (rx[i] - mx) * (ry[i] - mx); sx += (rx[i] - mx) ** 2; sy += (ry[i] - mx) ** 2 } return c / Math.sqrt(sx * sy) }
const OIL_INFRA = 52000
const effRows = E ? (() => { const sH = simple(U), sE = simple(E), rH = rankOf(sH), rE = rankOf(sE); return keys.map((k) => { const v = D?.[k], fuel = v?.fuel ?? 0, chips = unitChips(k, info[k].fac, {}), oilC = fuel * OIL_INFRA, chipC = chips * 100, tot = info[k].price + oilC + chipC; return { k, price: info[k].price, fuel, oilC, chips, chipC, tot, up: (oilC + chipC) / info[k].price, h: sH[k], e: sE[k], rh: rH[k], re: rE[k] } }) })() : null
const effTable = effRows ? `<h2 class="pb">Gesamtkosten statt Kartenpreis</h2>
<p><b>Problem:</b> Der Kartenpreis ist nur ein Teil der Kosten. Fahrzeuge und Helikopter verbrauchen Öl (Dauerverbrauch), dafür muss ein Ölturm gebaut werden; viele Karten kosten außerdem Chips. <b>Rechnung:</b> Ölturm Stufe 5 liefert 30 Öl/s und kostet insgesamt 1.570.000 $, das sind etwa ${n0(OIL_INFRA)} $ je Öl/s Dauerverbrauch; ein Chip zählt 100 $ (Verkaufspreis). Gesamtkosten = Kartenpreis + Verbrauch × ${n0(OIL_INFRA)} $ + Chips × 100 $. Alle ${n0(E.rows.length)} Duelle wurden mit diesen Gesamtkosten als gleichem Geldwert wiederholt (<code>EFF=1 node tools/unit-duel.mjs</code>).</p>
<p class="note">Schrott (Freedom) ist nicht eingerechnet (kein Verkaufspreis im Spiel, kommt aus Wracks). Krasny Vektor verbrennt eigenes Öl, das sonst 25-fach verkauft werden könnte; dort sind die Ölkosten eher höher.</p>
<table style="font-size:10px"><tr><th>Karte</th><th>Fraktion</th><th>Kartenpreis</th><th>Öl/s</th><th>Öl-Infrastruktur</th><th>Chips</th><th>Gesamtkosten</th><th>Aufschlag</th><th>Kante (Kartenpreis)</th><th>Kante (Gesamtkosten)</th><th>Rang</th></tr>
${[...effRows].sort((p, q) => q.up - p.up).filter((r) => r.up > 0.03).map((r) => `<tr class="${Math.abs(r.re - r.rh) >= 3 ? "k" : ""}"><td>${nm(r.k)}</td><td>${FN[info[r.k].fac]}</td><td>${n0(r.price)}</td><td>${f2(r.fuel)}</td><td>${n0(r.oilC)}</td><td>${r.chips ? r.chips : ""}</td><td>${n0(r.tot)}</td><td>+${Math.round(r.up * 100)} %</td><td>${(r.h >= 0 ? "+" : "") + f2(r.h)}</td><td><b>${(r.e >= 0 ? "+" : "") + f2(r.e)}</b></td><td>${r.rh} → ${r.re}</td></tr>`).join("")}</table>
<p class="note">Nur Karten mit mehr als 3 % Aufschlag gezeigt; orange = Rang ändert sich um 3 oder mehr. Infanterie hat keinen Aufschlag.</p>
<h3>Ölturm: Was trägt wie viele Fahrzeuge?</h3>
<table style="font-size:10px"><tr><th>Turm-Stufe</th><th>Öl/s</th><th>Bau + Ausbau gesamt</th><th>$ je Öl/s</th><th>DIY-Helikopter (1,5/s)</th><th>Vostok-7 (3/s)</th><th>Kampfpanzer (1/s)</th><th>Hummer-Fahrzeug Lobster (3,75/s)</th></tr>
${[1, 2, 3, 4, 5, 6, 7].map((L) => { const rate = RT.oilRate[L], cum = RT.oilCost.slice(0, L).reduce((a, b) => a + b, 0); return `<tr><td>${L}${L === 7 ? " (nur Krasny)" : ""}</td><td>${rate}</td><td>${n0(cum)}</td><td>${n0(cum / rate)}</td><td>${Math.floor(rate / 1.5)}</td><td>${Math.floor(rate / 3)}</td><td>${Math.floor(rate / 1)}</td><td>${Math.floor(rate / 3.75)}</td></tr>` }).join("")}</table>
<p class="note">Ohne Öl stehen Fahrzeuge, Luftfahrzeuge stürzen ab (<code>burnOil</code> in rt.js). Im Test (Gefecht von etwa einer Minute, Gruppe von 1,5 Mio $ gegen Sturmsoldaten) ${S2 ? "genügt schon Stufe 2 und ein Startvorrat von 200; ohne Turm und ohne Vorrat stürzen Helikopter sofort ab (Kante −1,00)" : ""}. Ölmangel greift also im Dauerbetrieb, nicht im einzelnen Gefecht.</p>` : ""

const aaKeys = S2 ? [...new Set(S2.rows.filter((r) => r.kind === "aa").map((r) => r.aa + ":" + r.def))] : []
const aaEdge = (h, ak, share) => { const v = S2.rows.filter((r) => r.kind === "aa" && r.h === h && r.aa + ":" + r.def === ak && Math.round(r.share * 10) === share && !r.err); return v.length ? mean(v.map((r) => r.a - r.b)) : null }
const AAN = { "ak:aegis": "Aegis Sturmsoldat", "mini:aegis": "Aegis Mosquito", "jav:aegis": "Aegis Javelin", "gue:freedom": "Freedom Guerillero", "tgr:krasny": "Krasny Tigr", "sic:cartel": "Kartell Sicario" }
const AAC = ["#3b6fd4", "#0e7490", "#7a3fb0", "#1a7f37", "#c2410c", "#8a5a2b"]
const aaSection = S2 ? `<h2 class="pb">Luftabwehr: wie viel braucht man gegen Helikopter?</h2>
<p><b>Frage:</b> Nur ${Object.values(D ?? {}).filter((v) => v?.hitsAir).length} von ${Object.keys(D ?? {}).length} Karten können Luftziele treffen. Reicht das? <b>Test:</b> Ein Verteidiger setzt sein Geld zwischen 0 und 100 % auf eine Karte, die Luft trifft, den Rest auf eine, die es nicht tut. Gegner: Helikopter-Gruppe mit gleichem Geldwert (${[1500000, 3000000].map(n0).join(" und ")} $, beide Sitze, ${n0(S2.rows.filter((r) => r.kind === "aa").length)} Kämpfe). Die Linie zeigt den Vorsprung des <b>Helikopters</b>: über 0 gewinnt der Helikopter, unter 0 die Luftabwehr.</p>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${["dhe", "vos", "hal", "dro"].map((h) => `<div><b>${nm(h)}</b> <span class="note">${FN[info[h].fac]}</span>${lines(aaKeys.map((ak, i) => [AAN[ak] ?? ak, AAC[i], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((s) => aaEdge(h, ak, s) ?? 0)]), [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100], 300, 160, "Geldanteil der Luftabwehr-Karte in %", (x) => x)}</div>`).join("")}</div>
<table style="font-size:10px"><tr><th>Verteidiger (Luftabwehr-Karte)</th>${["dhe", "vos", "hal", "dro"].map((h) => `<th>${nm(h)}</th>`).join("")}</tr>
${aaKeys.map((ak) => `<tr><td>${AAN[ak] ?? ak}</td>${["dhe", "vos", "hal", "dro"].map((h) => { let first = null; for (let s = 0; s <= 10; s++) { const e = aaEdge(h, ak, s); if (e !== null && e < 0 && (aaEdge(h, ak, Math.min(10, s + 1)) ?? -1) < 0) { first = s * 10; break } } return `<td>${first === null ? '<b class="bad">nie</b>' : "ab " + first + " %"}</td>` }).join("")}</tr>`).join("")}</table>
<p class="note">Zelle: ab welchem Geldanteil an Luftabwehr der Verteidiger gegen die Helikopter-Gruppe vorn liegt. „nie“ = auch mit 100 % Luftabwehr-Karte verliert er. Kurven mit wenigen Helikoptern (Vostok-7: 2 bis 4 Stück) schwanken, weil eine Einheit mehr oder weniger viel ändert.</p>` : ""

const sFind = (k, mod) => { const row = {}; for (const r of S2.rows.filter((r) => r.kind === "stat" && r.k === k && r.mod === mod && !r.err)) (row[r.m] ??= []).push(r.a - r.b); const pts = Object.entries(row).map(([m, v]) => [+m, mean(v)]).sort((p, q) => p[0] - q[0]); let N = S2.rows.find((r) => r.kind === "stat" && r.k === k).N; for (let i = 1; i < pts.length; i++) if (pts[i - 1][1] < 0 && pts[i][1] >= 0) { const t = -pts[i - 1][1] / (pts[i][1] - pts[i - 1][1]); return { N, m: pts[i - 1][0] + t * (pts[i][0] - pts[i - 1][0]) } } return pts[0][1] >= 0 ? { N, m: pts[0][0], atMost: true } : { N, m: N, none: true } }
const MODN = ["Reichweite +25", "Reichweite +50", "Reichweite +100", "Reichweite +200", "Tempo +20 %", "Leben +20 %", "Leben +50 %"]
const statSection = S2 ? `<h2 class="pb">Was ist ein Wert wert? Reichweite, Tempo, Leben</h2>
<p><b>Frage:</b> Wie viele Einheiten ersetzt ein zusätzlicher Wert? <b>Test:</b> Dieselbe Karte, eine Seite mit Zusatzwert (über die Fraktionswerte des Spiels: Reichweite, Tempo, Leben) und weniger Einheiten, die andere Seite mit der Grundkarte. Gesucht ist die Einheitenzahl, bei der beide gleich stark sind. Beispiel: Gleichstand bei 10 statt 20 Einheiten heißt, der Wert verdoppelt die Armee (+100 % Kosten-Äquivalent). ${n0(S2.rows.filter((r) => r.kind === "stat").length)} Kämpfe, beide Sitze.</p>
<table><tr><th>Wert</th>${["gue", "tgr", "dhe"].map((k) => `<th>${nm(k)} (Grundzahl ${sFind(k, MODN[0]).N})</th>`).join("")}</tr>
${MODN.map((mn) => `<tr><td>${mn}</td>${["gue", "tgr", "dhe"].map((k) => { const r = sFind(k, mn), eq = r.N / r.m - 1; return `<td>${r.none ? "kein Vorteil messbar" : (r.atMost ? "mindestens " : "") + "+" + Math.round(eq * 100) + " % (Gleichstand bei " + f2(r.m) + " Stück)"}</td>` }).join("")}</tr>`).join("")}</table>
<p><b>Lesart:</b> Die Fraktionswerte ändern die Kämpfe sehr unterschiedlich stark. Die Reichweite ist der mit Abstand stärkste Hebel: Ein Schuss trifft immer, und die Infanterie ist in etwa einer Sekunde tot (Leben 100 gegen 75 Schaden/s). Wer zuerst schießt, gewinnt, weil der Gegner noch auf dem Weg in seine Reichweite ist. Leben und Tempo bringen dagegen kaum etwas, weil die Zeit bis zum Tod ohnehin kurz ist. <b>Das ist die Hauptursache für die Stärke von Freedom:</b> deren Fraktionswert „+100 Reichweite für jede Einheit“ ist nach dieser Messung so viel wert wie ${(() => { const r = sFind("gue", "Reichweite +100"); return Math.round((r.N / r.m - 1) * 100) })()} % mehr Einheiten bei der Infanterie und ${(() => { const r = sFind("tgr", "Reichweite +100"); return Math.round((r.N / r.m - 1) * 100) })()} % bei einem leichten Fahrzeug. Ein halber Wert (+50) ist noch ${(() => { const r = sFind("gue", "Reichweite +50"); return Math.round((r.N / r.m - 1) * 100) })()} % bei der Infanterie.</p>
<p class="note">Grenzen: Frontalkampf auf freier Fläche, ohne Deckung und ohne Ausweichen; Schaden und Feuerrate nicht einzeln getestet (kein Fraktionswert dafür, nach dem Gesetz der Gefechtsstärke wirken sie wie Leben). Im echten Spiel mit Gelände und Häusern dürfte die Reichweite weniger dominieren, das ist ungeprüft.</p>` : ""

const D2 = D ? Object.entries(D).filter(([k, v]) => v && !["bik", "bmb"].includes(k)).map(([k, v]) => ({ k, hp: v.hp, dps: v.dps, range: v.range, speed: v.speed, price: v.price, dpp: v.dps / v.price, hpp: v.hp / v.price, ttk: v.hp / Math.max(1, v.dps), air: v.air ? 1 : 0, hits: v.hitsAir ? 1 : 0 })) : []
const scoreOf = Object.fromEntries(cards.map((c) => [c.k, c.all]))
const corrRows = [["Reichweite", (x) => x.range], ["Leben", (x) => x.hp], ["Schaden/s", (x) => x.dps], ["Tempo", (x) => x.speed], ["Kartenpreis", (x) => x.price], ["Schaden/s je Preis", (x) => x.dpp], ["Leben je Preis", (x) => x.hpp], ["Luftziel (fliegt)", (x) => x.air], ["trifft Luftziele", (x) => x.hits]].map(([n, f]) => [n, spear(D2.map(f), D2.map((x) => scoreOf[x.k]))])
const CL = (k) => { const v = D?.[k]; if (!v) return null; if (v.air) return "Luft"; const isVeh = !!UNITS[k]?.armor; const pl = info[k].places; return isVeh ? (pl <= 3 ? "Fahrzeug leicht" : pl <= 5 ? "Fahrzeug mittel" : "Fahrzeug schwer") : pl <= 1 ? "Infanterie leicht" : "Infanterie stark" }
const CLS = ["Infanterie leicht", "Infanterie stark", "Fahrzeug leicht", "Fahrzeug mittel", "Fahrzeug schwer", "Luft"]
const clsEdge = (a, b) => { const xs = keys.filter((k) => CL(k) === a), ys = keys.filter((k) => CL(k) === b), v = []; for (const x of xs) for (const y of ys) if (x !== y) v.push(pairEdge(x, y)); return v.length ? mean(v) : null }
const corrSection = `<h2 class="pb">Kennzahlen und Klassen: was erklärt die Stärke?</h2>
<h3>Rangkorrelation der Kante (alle 37 Karten) mit den Kennzahlen</h3>
<p class="note">+1 = je höher die Kennzahl, desto stärker die Karte; 0 = kein Zusammenhang; −1 = umgekehrt (Spearman, <code>node tools/balance-einheiten.mjs</code>).</p>
${bars(corrRows.map(([n, c]) => [n, 0, c, c >= 0 ? "#1a7f37" : "#c2410c"]), 560).replace("verliert alles", "schwächer mit höherem Wert").replace("gewinnt ohne Verlust", "stärker mit höherem Wert")}
<h3>Klassen gegeneinander (mittlere Kante der Zeilen-Klasse gegen die Spalten-Klasse)</h3>
<table><tr><th>Klasse (Karten)</th>${CLS.map((c) => `<th>${c}</th>`).join("")}</tr>${CLS.map((a) => `<tr><td>${a} <span class="note">(${keys.filter((k) => CL(k) === a).length})</span></td>${CLS.map((b) => { const e = clsEdge(a, b); return e === null ? "<td></td>" : `<td style="background:${heat(e)}">${(e >= 0 ? "+" : "") + f2(e)}</td>` }).join("")}</tr>`).join("")}</table>
<p class="note">Mitgliedschaft: ${CLS.map((c) => c + ": " + keys.filter((k) => CL(k) === c).map((k) => nm(k)).join(", ")).join(" · ")}.</p>`

const ursachen = (() => {
  if (!S2 || !E) return ""
  const eq = (k, m) => { const r = sFind(k, m); return Math.round((r.N / r.m - 1) * 100) }
  const hel = (h, ak) => { for (let s = 0; s <= 10; s++) { const e = aaEdge(h, ak, s); if (e !== null && e < 0 && (aaEdge(h, ak, Math.min(10, s + 1)) ?? -1) < 0) return s * 10 } return null }
  const never = ["dhe", "vos"].flatMap((h) => aaKeys.filter((ak) => hel(h, ak) === null).map((ak) => nm(h) + " gegen " + (AAN[ak] ?? ak)))
  const big = [...effRows].filter((r) => Math.abs(r.re - r.rh) >= 5).sort((p, q) => Math.abs(q.re - q.rh) - Math.abs(p.re - p.rh)).slice(0, 4)
  return `<h2 class="pb">Ursachen: was die Zahlen erklärt (Runde 2)</h2>
<p>Die erste Fassung hat nur Karte gegen Karte bei gleichem Kartenpreis gemessen. Hier die Hebel des Spiels, die in den Daten wirken (und was sich als nicht entscheidend zeigte), jeweils mit dem Test, der sie belegt.</p>
<h3>U1 · Reichweite ist der stärkste Einzelwert, erklärt aber nicht allein Freedoms Vorsprung</h3><ul>
<li>Fraktionswert Freedom: +100 Reichweite für alle Einheiten (<code>public/factions.js</code>). Gemessen an einzelnen Karten (Abschnitt „Was ist ein Wert wert“): +100 Reichweite entspricht bei der Guerillero-Infanterie +${eq("gue", "Reichweite +100")} % Armeegröße, beim Tigr (leichtes Fahrzeug) +${eq("tgr", "Reichweite +100")} %, beim DIY-Helikopter +${eq("dhe", "Reichweite +100")} %. Leben +20 % und Tempo +20 % bringen bei der Infanterie dagegen etwa ${eq("gue", "Leben +20 %")} % und ${eq("gue", "Tempo +20 %")} %. Grund: Direktschüsse treffen immer, Infanterie stirbt in etwa einer Sekunde; wer zuerst in Reichweite ist, gewinnt.</li>
<li><b>Gegenprobe im Armee-Kampf</b> (${n0(RG?.n ?? 0)} Kämpfe, Freedom-Armeen gegen alle anderen Fraktionen und Mixe, 3 Budgets, beide Sitze): Freedoms mittlere Kante ist mit Bonus 100 <b>${f2(rgm(100))}</b>, mit 50 <b>${f2(rgm(50))}</b>, ganz ohne Bonus <b>${f2(rgm(0))}</b>. Der Bonus erklärt also nur etwa ${f2(rgm(100) - rgm(0))} des Vorsprungs; auch ohne ihn bleibt Freedom mit ${f2(rgm(0))} klar vorn.</li></ul>
<h3>U1b · Schaden je Preis: der Guerillero ist 2,5-mal so stark wie der Sturmsoldat</h3><ul>
<li>Der Guerillero kostet wie der Aegis-Sturmsoldat (60.000 $) und hat ${f2(D.gue.hp)} statt ${f2(D.ak.hp)} Leben, aber <b>${f2(D.gue.dps)} statt ${f2(D.ak.dps)} Schaden pro Sekunde</b> (Schaden je Schuss ${f2(D.gue.dmg)} statt ${f2(D.ak.dmg)}, Schussabstand ${f2(D.gue.cd)} statt ${f2(D.ak.cd)} s). Das ist das ${f2(D.gue.dps / D.ak.dps)}-fache bei gleichem Geld.</li>
<li>Schaden je 100.000 $ (Median aller Karten ${f2(medDps)}; ohne Macheten-Biker und Bomber, deren Schaden nicht als Dauerfeuer rechenbar ist): ${[...D2].sort((p, q) => q.dpp - p.dpp).slice(0, 5).map((x) => nm(x.k) + " " + f2(x.dpp * 100000)).join(", ")}. Die schwächsten: ${[...D2].sort((p, q) => p.dpp - q.dpp).slice(0, 4).map((x) => nm(x.k) + " " + f2(x.dpp * 100000)).join(", ")}.</li>
<li><b>Gegenprobe zum Schaden</b> (Armeen wie oben): Schaden von Guerillero und Berittenem Guerillero auf 75 % senkt Freedoms mittlere Kante von ${f2(rgm(100))} auf ${f2(rgm(100, undefined, 0.75))}, auf 50 % auf ${f2(rgm(100, undefined, 0.5))}. Auch beide Hebel zusammen (Bonus 50, Schaden 50 %) bringen nur ${f2(rgm(50, undefined, 0.5))}.</li>
<li><b>Schluss:</b> Freedoms Vorsprung hängt nicht an einem Wert oder einer Karte, sondern an vielen (Guerillero, DIY-Helikopter, Panzerkarre, Berittener Guerillero, Reichweiten-Bonus). Ein einzelner Eingriff verschiebt ihn nur um 0,04 bis 0,10; das Preispaket (Abschnitt Vorher/Nachher) um etwa 0,28 bei den Armeen. Empfehlung: über mehrere Karten gleichzeitig eingreifen.</li></ul>
<table style="font-size:10px"><tr><th>Freedom-Armee gegen</th><th>heute (Bonus 100)</th><th>Bonus 50</th><th>Bonus 0</th><th>Schaden 75 %</th><th>Schaden 50 %</th><th>Bonus 50 und Schaden 50 %</th></tr>${["aegis", "cartel", "krasny"].map((f) => `<tr><td>${FN[f]}</td><td>${f2(rgm(100, f))}</td><td>${f2(rgm(50, f))}</td><td>${f2(rgm(0, f))}</td><td>${f2(rgm(100, f, 0.75))}</td><td>${f2(rgm(100, f, 0.5))}</td><td>${f2(rgm(50, f, 0.5))}</td></tr>`).join("")}<tr><td><b>Mittel</b></td><td><b>${f2(rgm(100))}</b></td><td><b>${f2(rgm(50))}</b></td><td><b>${f2(rgm(0))}</b></td><td><b>${f2(rgm(100, undefined, 0.75))}</b></td><td><b>${f2(rgm(100, undefined, 0.5))}</b></td><td><b>${f2(rgm(50, undefined, 0.5))}</b></td></tr></table>
<h3>U2 · Luftabwehr-Lücke: Helikopter sind kaum zu kontern</h3><ul>
<li>Nur ${Object.values(D ?? {}).filter((v) => v?.hitsAir).length} von ${Object.keys(D ?? {}).length} Karten treffen Luftziele. Im Luftabwehr-Test gewinnt der Helikopter auch bei 100 % Luftabwehr-Karte in diesen Paarungen: ${never.join("; ") || "keine"}.</li>
<li>Gegen den Vostok-7 hilft Javelin erst ab ${hel("vos", "jav:aegis") ?? "nie"} % des Geldes, der Tigr ab ${hel("vos", "tgr:krasny") ?? "nie"} %; gegen den DIY-Helikopter konterte nur Freedoms Guerillero (ab ${hel("dhe", "gue:freedom") ?? "nie"} %, mit dem Reichweiten-Bonus).</li>
<li>Folge: Der Preis ist hier der falsche Hebel (Abschnitt Tweaks). Hebel: eine echte Luftabwehr-Karte je Fraktion, Leben oder Schaden der Helikopter.</li></ul>
<h3>U3 · Kartenpreis ist nicht Gesamtkosten</h3><ul>
<li>Öl-Dauerverbrauch und Chips verteuern Fahrzeuge und Helikopter um bis zu ${Math.round(Math.max(...effRows.map((r) => r.up)) * 100)} %. Mit Gesamtkosten ändert sich der Rang bei ${effRows.filter((r) => Math.abs(r.re - r.rh) >= 3).length} Karten um 3 oder mehr Plätze, am stärksten: ${big.map((r) => nm(r.k) + " " + r.rh + " → " + r.re).join(", ")}.</li>
<li>Die Rangfolge der besten und schlechtesten Karten bleibt weitgehend: die Empfehlungen aus Runde 1 gelten weiter.</li></ul>
<h3>U4 · Kennzahlen erklären die Stärke nur zum Teil</h3><ul>
<li>Rangkorrelation der Kante mit: ${corrRows.map(([n, c]) => n + " " + (c >= 0 ? "+" : "") + f2(c)).join(", ")}.</li>
<li>Keine einzelne Kennzahl erklärt die Rangfolge (kleiner als 0,5); am besten Leben je Preis und Tempo. Deshalb brauchte es die direkten Szenarien (U1, U2).</li></ul>
<h3>U5 · Luft schlägt in den Duellen jede Bodenklasse</h3><ul>
<li>Klasse Luft gegen: ${["Infanterie leicht", "Infanterie stark", "Fahrzeug leicht", "Fahrzeug mittel", "Fahrzeug schwer"].map((c) => c + " " + (clsEdge("Luft", c) >= 0 ? "+" : "") + f2(clsEdge("Luft", c))).join(", ")} (Abschnitt Klassen). Das hängt mit U2 zusammen: Bodenkarten, die Luft nicht treffen, können nur ausweichen oder verlieren.</li></ul>
<h3 class="pb">Empfehlungen aus Runde 2 (Ursache → Hebel → Vorschlag zum Prüfen)</h3>
<table style="font-size:10px"><tr><th>Thema</th><th>Ursache (Beleg)</th><th>Hebel</th><th>Vorschlag</th><th>Stand der Prüfung</th></tr>
<tr><td>Freedom zu stark</td><td>breit über viele Karten (U1, U1b); Bonus allein nur ${f2(rgm(100) - rgm(0))}</td><td>Preise mehrerer Karten</td><td>Preispaket aus Abschnitt Vorher/Nachher; Bonus +50 optional</td><td>Paket gerechnet (Armeen ${pk ? f2(pk.facV.find((x) => x.f === "freedom").aV) + " → " + f2(pk.facV.find((x) => x.f === "freedom").aN) : ""})</td></tr>
<tr><td>Helikopter nicht konterbar</td><td>nur ${Object.values(D ?? {}).filter((v) => v?.hitsAir).length} Karten treffen Luft; Luftabwehr-Test (U2)</td><td>Karte, Leben, Schaden</td><td>je Fraktion eine bezahlbare Luftabwehr-Karte; Leben des DIY-Helikopters und Vostok-7 prüfen</td><td>Lücke belegt, Gegenmaßnahme noch nicht gerechnet</td></tr>
<tr><td>Krasny früh schwach</td><td>Elitesoldat, Scorcher, Babushka schwach; Gesamtkosten +20 bis +35 % (U3)</td><td>Preis, Werte</td><td>Preis ×0,5 für Elitesoldat und Scorcher; Babushka über Werte</td><td>Paket gerechnet</td></tr>
<tr><td>Aegis wird schwächste Fraktion</td><td>Sturmsoldat: ${f2(D.ak.dps)} Schaden/s gegen ${f2(D.gue.dps)} beim Guerillero für gleichen Preis (U1b)</td><td>Schaden/Preis der Aegis-Infanterie</td><td>Sturmsoldat stärker oder billiger</td><td>noch nicht gerechnet</td></tr>
<tr><td>Preisvergleiche</td><td>Fahrzeuge verbrauchen Öl (U3)</td><td>Gesamtkosten statt Kartenpreis</td><td>bei Balance-Entscheidungen Gesamtkosten nennen</td><td>Rang neu gerechnet</td></tr></table>`
})()

const css = `body{font:11.5px/1.4 "Segoe UI",Arial,sans-serif;color:#1d2330;margin:0}.pg{padding:8mm 11mm}h1{font-size:23px;margin:0 0 3px}h2{font-size:15px;margin:13px 0 4px;border-bottom:2px solid #d9dee8;padding-bottom:3px}h3{font-size:12.5px;margin:9px 0 3px}.sub{color:#5c6577;margin:0 0 9px}.key{background:#fff4e5;border-left:6px solid #e07b00;padding:8px 12px;font-size:12.5px;margin:8px 0}table{border-collapse:collapse;width:100%;margin:5px 0;font-size:inherit}th,td{border:1px solid #cfd5e0;padding:2px 6px;text-align:right}th:first-child,td:first-child{text-align:left}th{background:#eef1f6}tr.k td{background:#fff4e5}.note{color:#5c6577;font-size:10.5px}.bad{color:#b42318}.good{color:#1a7f37;font-weight:600}.pb{page-break-before:always}ul{margin:3px 0 3px 18px;padding:0}li{margin:2px 0}code{font-size:10.5px}
table.hm{table-layout:fixed;font-size:8px}table.hm th.l{text-align:left;width:150px;font-weight:400;white-space:nowrap;overflow:hidden}table.hm th.v{writing-mode:vertical-rl;height:34px;padding:1px;font-weight:400}table.hm td{padding:0;height:12px;border:1px solid #fff}table.hm td.d{background:#eee}`
const top = cards.slice(0, 5), bottom = cards.slice(-5).reverse()
const flagged = cards.filter((c) => c.flag)
const facRank = Object.keys(FN).map((f) => [f, byFac[f].avg, aFac(f)]).sort((a, b) => b[1] - a[1])
const nArmy = A ? A.duels.length : 0, nBot = M ? M.rows.length : 0
const ratio = nBot ? `${nBot} Bot-Spiele` : ""
const befunde = `<h2 class="pb">Befunde und Empfehlungen</h2>
<p class="note">Jeder Befund nennt die Messungen, die ihn stützen. Nichts davon ist im Spiel geändert; die Entscheidung liegt bei Ben und Bene.</p>
<h3>B1 · Freedom (Rebellen) ist in allen Messungen die stärkste Fraktion</h3><ul>
<li>Belege: Karten ${f2(byFac.freedom.avg)} (Rang 1), Armeen ${A ? f2(aFac("freedom")) : "–"}, Bot-Spiele ${botWin("freedom") === null ? "–" : pc(botWin("freedom"))} Siege (hard), 4 der 6 stärksten Karten: ${["dhe", "gur", "gue", "pkr"].map((k) => nm(k) + " (" + f2(cd(k).all) + ")").join(", ")}.</li>
<li>Gegenprobe (Preis als Hebel): ${["gur", "pkr", "gue"].map((k) => nm(k) + ": " + tx(k)).join("; ")}. ${nm("dhe")}: ${tx("dhe")}, bleibt also trotz Verdopplung stark; hier greifen Leben, Schaden oder Reichweite, nicht der Preis.</li>
<li>Vorbehalt: Freedom-Fahrzeuge kosten zusätzlich Schrott (Panzerkarre 1.000, Planierpanzer 1.200, DIY-Helikopter 800, Technical 400), der im Duell nicht gezählt wird. Die Infanterie (Guerillero, Berittener Guerillero, Tunnelgräber) kostet keinen Schrott und ist trotzdem vorn.</li></ul>
<h3>B2 · Krasny Vektor: schwach in der Frühphase, sehr stark in der Spätphase</h3><ul>
<li>Belege: Karten ${f2(byFac.krasny.avg)} (Rang 4), Armeen ${A ? f2(aFac("krasny")) : "–"}, Bot-Spiele ${botWin("krasny") === null ? "–" : pc(botWin("krasny"))} Siege. Wirtschaft nach 15–30 Minuten: ${n0(eco.krasny.niedrig)} bis ${n0(eco.krasny.hoch)} $/s netto (Aegis: ${n0(eco.aegis.niedrig)} bis ${n0(eco.aegis.hoch)}).</li>
<li>Drei der fünf schwächsten Karten sind Krasny: ${["eli", "bab", "flame"].map((k) => nm(k) + " (" + f2(cd(k).all) + ")").join(", ")}. ${nm("vos")} ist dagegen die zweitstärkste Karte (${f2(cd("vos").all)}).</li>
<li>Gegenprobe: ${["eli", "flame", "bab"].map((k) => nm(k) + ": " + tx(k)).join("; ")}. ${nm("vos")}: ${tx("vos")}; auch bei ×2,5 bleibt sie über dem Mittel.</li>
<li>Die zwei Probleme sind getrennt: (1) frühe Einheiten zu schwach oder zu teuer, (2) späte Wirtschaft mit Decke etwa ×5 über den anderen. Eine Preissenkung der schwachen Karten löst (1), aber nicht (2).</li></ul>
<h3>B3 · Kartell: Mittelfeld, einzelne Ausreißer</h3><ul>
<li>Belege: Karten ${f2(byFac.cartel.avg)}, Armeen ${A ? f2(aFac("cartel")) : "–"}, Bot-Spiele ${botWin("cartel") === null ? "–" : pc(botWin("cartel"))} Siege. Der ${nm("uzi")} (30.000 $) ist mit ${f2(cd("uzi").all)} sehr stark für den Preis; ${nm("sic")} schwach (${f2(cd("sic").all)}; ${tx("sic")}).</li>
<li>Nicht gemessen: Schutzgeld und gehaltene Häuser im Kampf (Wirtschaft: Spannweite 3.500 bis 25.200 $/s, nur gerechnet).</li></ul>
<h3>B4 · Aegis: im Mittelfeld, ohne starke Karte</h3><ul>
<li>Belege: Karten ${f2(byFac.aegis.avg)}, Armeen ${A ? f2(aFac("aegis")) : "–"}, Bot-Spiele ${botWin("aegis") === null ? "–" : pc(botWin("aegis"))}. Keine Karte ist ein starker Ausreißer; ${nm("jav")} ist als Fahrzeug-Konter gebaut (gegen Fahrzeuge ${f2(cd("jav").veh)}, gegen Infanterie ${f2(cd("jav").inf)}) und wird im Gesamtmittel unterschätzt. Aegis hat dafür die gleichmäßigste Wirtschaft.</li></ul>
<h3>B5 · Reihenfolge der Maßnahmen (Vorschlag, nach Beleg und Risiko)</h3><ol>
<li>Freedom: Guerillero, Berittener Guerillero und Panzerkarre im Preis auf etwa das Doppelte oder entsprechend schwächere Werte prüfen; DIY-Helikopter über Werte, nicht über den Preis (Beleg: B1).</li>
<li>Krasny: Elitesoldat und Scorcher auf etwa den halben Preis oder stärkere Werte prüfen (Beleg: B2); zugleich Ölverkaufspreis und Turm-Ausbau prüfen, damit die Spätphase nicht ×5 über den anderen liegt (Wirtschaftsmessung).</li>
<li>Kartell: Sicario auf etwa den halben Preis, Hoodlum nicht anfassen (Beleg: B3).</li>
<li>Danach Messung wiederholen (jeweils Minuten, gleiche Befehle) und 3 Partien mit Menschen als Gegenprobe (Checkliste in <code>docs/regeln/neue-mechanik.md</code>).</li></ol>
<h3>Wirtschaft und Bot-Spiele (Kurzfassung)</h3>
<p>Wirtschaft netto nach 15–30 Minuten, voll ausgebaut: Aegis ${n0(eco.aegis.hoch)}, Freedom ${n0(eco.freedom.hoch)}, Krasny ${n0(eco.krasny.hoch)} $/s; schlecht ausgebaut: Aegis ${n0(eco.aegis.niedrig)}, Krasny ${n0(eco.krasny.niedrig)} $/s (<code>node tools/balance-check.mjs</code>, Prüfbericht Abschnitte 1–4). Bot-Partien (${nBot}): Siegquoten hard Freedom ${pc(botWin("freedom") ?? 0)}, Aegis ${pc(botWin("aegis") ?? 0)}, Kartell ${pc(botWin("cartel") ?? 0)}, Krasny ${pc(botWin("krasny") ?? 0)} (<code>docs/balance/balance-pruefbericht.pdf</code>).</p>
`
const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${css}</style></head><body><div class="pg">
<h1>Hexfront: Balance-Bericht Einheiten und Fraktionen</h1><p class="sub">Stand 21.12.2026 · Staging V507 · alle Zahlen per Skript gemessen, Befehle und Dateien unten · kein Spielwert wurde geändert</p>
<div class="key"><b>Kernaussage:</b> ${facRank.map(([f, v], i) => `${i + 1}. ${FN[f]} (${v >= 0 ? "+" : ""}${f2(v)})`).join(" · ")}. Zahl = mittlere Kante der Karten einer Fraktion gegen Karten anderer Fraktionen bei gleichem Geldwert (+1 = gewinnt ohne Verlust, −1 = wird ausgelöscht). ${flagged.length} von ${cards.length} Karten fallen als Ausreißer auf (robuste Streuung, Schwelle 1,5): ${flagged.map((c) => nm(c.k) + " (" + c.flag + ")").join(", ")}.</div>
<h2>1. Was gemessen wurde (Belegzahlen)</h2>
<table><tr><th>Messung</th><th>Anzahl</th><th>Was sie zeigt</th><th>Befehl</th></tr>
<tr><td>Karten-Duelle, gleicher Geldwert</td><td>${n0(nDuels)}</td><td>Preis-Leistung je Karte, Konter</td><td><code>node tools/unit-duel.mjs</code></td></tr>
<tr><td>Fraktions-Armeen, gleicher Geldwert</td><td>${n0(nArmy)}</td><td>Kampfstärke je Fraktion und Mix</td><td><code>node tools/army-duel.mjs</code></td></tr>
<tr><td>Bot-gegen-Bot-Partien (Wirtschaft + Kampf)</td><td>${n0(nBot)}</td><td>Verlauf bis zum Sieg, Wirtschaft im Spiel</td><td><code>node tools/balance-matrix.mjs 6</code></td></tr>
<tr><td>Preis-Gegenproben (Tweak-Rechnung, 12 Preisstufen)</td><td>${n0(T?.n ?? 0)}</td><td>welcher Preis eine Ausreißer-Karte ausgleicht</td><td><code>node tools/balance-tweaks.mjs</code></td></tr>
<tr><td>Freedom-Reichweitenbonus 100/50/0 (Armeen)</td><td>${n0(RG?.n ?? 0)}</td><td>wie viel erklärt der Bonus</td><td><code>node tools/balance-range.mjs</code></td></tr>
<tr><td>Szenarien: Luftabwehr, Wert einzelner Werte, Ölmangel</td><td>${n0(S2?.n ?? 0)}</td><td>Ursachen der Stärke</td><td><code>node tools/balance-szenarien.mjs</code></td></tr>
<tr><td>Duelle mit Gesamtkosten (Öl, Chips)</td><td>${n0(E?.rows.length ?? 0)}</td><td>Rang nach echten Kosten</td><td><code>EFF=1 node tools/unit-duel.mjs</code></td></tr>
<tr><td>Vorher/Nachher-Paket (10 Preisänderungen)</td><td>${n0(P?.n ?? 0)}</td><td>Wirkung des Vorschlags auf Karten und Fraktionen</td><td><code>node tools/balance-paket.mjs</code></td></tr>
<tr><td>Wirtschaftsläufe (3 Spielweisen × 4 Fraktionen)</td><td>12</td><td>Einkommen nach 5/15/30 Minuten</td><td><code>node tools/balance-check.mjs</code></td></tr>
<tr><td>Probeläufe der Messung selbst</td><td>${n0(U.rows.filter((r) => r[0] === r[1]).length)} Spiegelduelle</td><td>Verzerrung der Messung (muss gegen 0 gehen)</td><td>in <code>unit-duel.mjs</code></td></tr></table>
<p><b>Insgesamt ${n0(nDuels + nArmy + nBot + 12 + (T?.n ?? 0) + (P?.n ?? 0))} simulierte Kämpfe und Partien.</b> Alle laufen im echten Spiel-Simulator (<code>public/sim.js</code>, <code>public/rt.js</code>), nicht als Formel. Duelle sind kurz (etwa 1 Sekunde je Kampf), deshalb sind viele möglich. ${errs ? errs + " Duelle ungültig." : "Kein ungültiges Duell."}</p>
<h3>Was jede Messung ausschließt (Einschränkungen)</h3><ul>
<li><b>Kein Zufall im Simulator:</b> gleiche Eingabe gibt dasselbe Ergebnis. Streuung kommt aus ${U.budgets.length} Budgets (${U.budgets.map((b) => n0(b / 1000) + "k").join(", ")}) und beiden Sitzen, nicht aus Würfelwürfen. Spur und Zufallszahl änderten die Ergebnisse nachweislich nicht (Probe 5 Spuren, 5 Zahlen).</li>
<li><b>Duelle:</b> keine Befestigungen, kein Gelände, keine Forschung, kein Öl-Mangel, eine Welle. Schrott (Freedom: Panzerkarre, Plünderer, DIY-Helikopter, Tec) und Chips (Aegis, Krasny Fahrzeuge) sind im Geldwert nicht enthalten, sondern je Karte markiert. Luft-Einheiten sind nur gegen Bodenziele sinnvoll gemessen.</li>
<li><b>Armeen:</b> feste Mixe (billig, voll, schwer), höchstens 30 Plätze, kein Nachschub. Die Taktik ist die Standardlaufrichtung der Einheiten.</li>
<li><b>Bot-Spiele:</b> alle Bots folgen demselben Muster, ohne Tunnel und Forschung; Krasny „Wirtschaft zuerst“ nur bis zur Stufe der Bot-Stufe. Sie stützen die Duelle, ersetzen aber keinen Menschen.</li>
<li><b>Verzerrung der Messung:</b> Spiegelduell höchstens ${f2(Math.max(...cards.map((c) => c.mirror)))} (Kante zwischen gleichen Karten; ideal 0). Sitz-Unterschied Median ${f2(seatMed)} (Abschnitt 6).</li></ul>
${befunde}${ursachen}${effTable}${aaSection}${statSection}${corrSection}${packSection}${scaleSection}${whySection}<h2 class="pb">2. Preis-Leistung je Karte (${cards.length} Karten, ${n0(nDuels)} Duelle)</h2>
<p>Kante = Rest-Anteil der Karte minus Rest-Anteil des Gegners nach dem Kampf (Leben der Überlebenden im Verhältnis zur Startzahl). „Mittel gegen alle“: Durchschnitt über alle anderen Karten und alle ${U.budgets.length} Budgets. „stabil“: gegen wie viele Gegner das Vorzeichen bei allen Budgets gleich bleibt. Ausreißer: mehr als 1,5 robuste Streuungen vom Median (${f2(med)}) entfernt.</p>${cardTable(cards)}
<h2 class="pb">3. Wer schlägt wen (Konter-Matrix)</h2>${matrix}
<h2 class="pb">4. Fraktionen</h2>
<table><tr><th>Fraktion</th><th>Mittel der Karten gegen andere Fraktionen</th><th>preisgewichtet</th><th>Fraktions-Armeen (alle Mixe)</th><th>stärkste Karte</th><th>schwächste Karte</th></tr>${Object.keys(FN).map((f) => { const cs = byFac[f].cs; const a = aFac(f); return `<tr><td>${FN[f]}</td><td>${f2(byFac[f].avg)}</td><td>${f2(byFac[f].pw)}</td><td>${a === null ? "–" : f2(a)}</td><td>${nm(cs[0].k)} (${f2(cs[0].other)})</td><td>${nm(cs.at(-1).k)} (${f2(cs.at(-1).other)})</td></tr>` }).join("")}</table>
<h3>Fraktions-Armeen gegeneinander (Kante, Mittel über ${A ? A.budgets.length : 0} Budgets, beide Sitze)</h3>
<table><tr><th>Mix</th>${sides.map((s) => `<th class="note">${FN[s.split(":")[0]].split(" ")[0]}<br>${s.split(":")[1]}</th>`).join("")}<th>Mittel gegen andere Fraktionen</th></tr>${sides.map((a) => `<tr><td>${FN[a.split(":")[0]].split(" ")[0]} ${a.split(":")[1]}</td>${sides.map((b) => { if (a === b) return "<td>–</td>"; const e = aPair(a, b); return e === null ? "<td></td>" : `<td style="background:${heat(e)}">${(e >= 0 ? "+" : "") + f2(e)}</td>` }).join("")}<td><b>${f2(aSide(a) ?? 0)}</b></td></tr>`).join("")}</table>
<p class="note">Mixe: billig = Karten mit 1 Platz, voll = alle Kampfkarten der Fraktion, schwer = Karten ab 3 Plätzen; Geldanteile gleich verteilt, höchstens 30 Plätze. Beide Seiten bekommen denselben Geldwert (die durch Plätze begrenzte Seite bestimmt ihn).</p>
${T ? `<h2 class="pb">5. Tweak-Vorschläge mit Gegenprobe</h2><p>Für jede Ausreißer-Karte wurde der Preis im Test zwischen ×0,5 und ×2,5 verändert (12 Stufen) (die Karte wird dadurch billiger und zahlreicher oder teurer und seltener) und der Duell-Durchschnitt neu gemessen. Gesucht: der Preis-Faktor, bei dem die Karte gegen alle anderen im Mittel gleichauf liegt (Kante nahe 0). <b>Das sind Rechenvorschläge, keine Änderungen im Spiel</b>; Preis ist nur ein Hebel, Leben, Schaden und Reichweite wirken ähnlich.</p><table><tr><th>Karte</th><th>heute</th><th>Preis ×</th><th>Preis neu</th><th>Kante heute</th><th>Kante nach Änderung</th></tr>${T.rows.map((r) => `<tr><td>${nm(r.k)} <span class="note">${r.k}</span></td><td>${n0(r.price)}</td><td>${f2(r.mult)}${r.mult === 0.5 || r.mult === 2.5 ? " <span class=\"note\">(Rand des Suchbereichs: Preis allein reicht evtl. nicht)</span>" : ""}</td><td>${n0(r.price * r.mult)}</td><td>${f2(r.before)}</td><td>${f2(r.after)}</td></tr>`).join("")}</table><p class="note">Messung: ${T.n} Duelle (<code>node tools/balance-tweaks.mjs</code>).</p>` : ""}
<h2>6. Qualität der Messung</h2>
<ul><li>Spiegelduelle (gleiche Karte gegen sich): höchste Kante ${f2(Math.max(...cards.map((c) => c.mirror)))}.</li><li>Sitz-Unterschied (dasselbe Duell mit getauschten Seiten): Median ${f2(seatMed)}, 90 % unter ${f2(seat90)}; ${seatBad} von ${seat.length} Paarungen weichen um mehr als 0,3 ab (Sitz-abhängig, dort ist das Ergebnis unsicher; der Bericht mittelt beide Sitze).</li>
<li>Stabilität: ${f2(mean(cards.map((c) => c.stable / c.n)) * 100 / 100)} Anteil der Paarungen, deren Sieger bei allen ${U.budgets.length} Budgets gleich bleibt (Mittel über Karten).</li>
<li>Die Rangfolge der Karten ist über die Budgets ${cards.every((c) => c.hi - c.lo < 0.4) ? "stabil (Spanne unter 0,4 bei jeder Karte)" : "bei einzelnen Karten abhängig von der Gruppengröße (siehe Spalte Spanne)"}.</li></ul>
</div></body></html>`
writeFileSync(new URL("../docs/balance/balance-einheiten.html", import.meta.url), html)
console.log("ok", nDuels, "Duelle,", nArmy, "Armeekämpfe,", cards.length, "Karten; Ausreißer:", flagged.map((c) => c.k + ":" + c.flag).join(" "))
console.log("Fraktionen:", facRank.map(([f, v, a]) => f + " " + f2(v) + " Armee " + (a === null ? "-" : f2(a))).join(" | "))
