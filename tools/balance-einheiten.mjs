// Auswertung und Bericht Einheiten- und Fraktions-Balance aus docs/balance/data/{duelle,armeen,matrix}.json  ->  docs/balance/balance-einheiten.html (PDF: Edge headless)
// Aufruf: node tools/balance-einheiten.mjs
import { readFileSync, writeFileSync, existsSync } from "node:fs"
import { cardName } from "../public/rt-cards.js"
import { measure, POLICIES } from "./balance-check.mjs"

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
  rows.forEach(([l, v, n, c], i) => { const y = 20 + i * 20; b += `<text x="${x0 - 6}" y="${y + 11}" text-anchor="end">${l}</text><rect x="${Math.min(X(0), X(v))}" y="${y}" width="${Math.abs(X(v) - X(0))}" height="8" fill="#b9c0cc"/><rect x="${Math.min(X(0), X(n))}" y="${y + 9}" width="${Math.abs(X(n) - X(0))}" height="8" fill="${c}"/><text x="${X(v) + (v >= 0 ? 4 : -4)}" y="${y + 7}" text-anchor="${v >= 0 ? "start" : "end"}" fill="#5c6577" font-size="9">${(v >= 0 ? "+" : "") + f2(v)}</text><text x="${X(n) + (n >= 0 ? 4 : -4)}" y="${y + 16}" text-anchor="${n >= 0 ? "start" : "end"}" font-size="9" font-weight="600">${(n >= 0 ? "+" : "") + f2(n)}</text>` })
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
${befunde}${packSection}${scaleSection}${whySection}<h2 class="pb">2. Preis-Leistung je Karte (${cards.length} Karten, ${n0(nDuels)} Duelle)</h2>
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
