// Erweiterte Pruefung: dieselben Kaempfe wie der Balance-Bericht, aber MIT Stadt (Haeuser blockieren Weg und Sicht) und mit Startbefestigung (MG-Nester).
// Datenquellen: docs/balance/data/{duelle,armeen,duelle-stadt,armeen-stadt,armeen-stadt-nest,duelle-stadt-nest}.json
// Aufruf: node tools/balance-erweitert.mjs  ->  docs/balance/hexfront-balance-erweitert.html (PDF: Edge headless)
import { readFileSync, writeFileSync, existsSync } from "node:fs"
import { cardName } from "../public/rt-cards.js"

const J = (f) => (existsSync(new URL("../docs/balance/data/" + f, import.meta.url)) ? JSON.parse(readFileSync(new URL("../docs/balance/data/" + f, import.meta.url), "utf-8")) : null)
const U0 = J("duelle.json"), US = J("duelle-stadt.json"), UN = J("duelle-stadt-nest.json"), A0 = J("armeen.json"), AS = J("armeen-stadt.json"), AN = J("armeen-stadt-nest.json")
const FN = { aegis: "Aegis", cartel: "Kartell", krasny: "Krasny Vektor", freedom: "Freedom" }
const COL = { aegis: "#3b6fd4", cartel: "#8a5a2b", krasny: "#c2410c", freedom: "#1a7f37" }
const nm = (k) => cardName(k, "de").replace(/\u00ad/g, "")
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0)
const n0 = (v) => Math.round(v).toLocaleString("de-DE"), f2 = (v) => v.toFixed(2).replace(".", ","), gv = (v) => (v >= 0 ? "+" : "") + f2(v)
const info = Object.fromEntries(U0.cards.map((c) => [c.key, c])), keys = U0.cards.map((c) => c.key)
const sv = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" width="100%" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI,Arial" font-size="10">${body}</svg>`

// Karten: Kante je Karte gegen alle anderen (optional nur Gegner-Filter, Budget-Filter)
function cardEdges(U, budgets = null) {
  const e = {}
  for (const [x, y, , b, rx, ry] of U.rows) { if (rx === null || x === y) continue; if (budgets && !budgets.includes(b)) continue; const v = rx - ry; ;((e[x] ??= {})[y] ??= []).push(v); ;((e[y] ??= {})[x] ??= []).push(-v) }
  return e
}
const score = (e, k, pred = () => true) => mean(Object.entries(e[k] ?? {}).filter(([o]) => pred(o)).map(([, a]) => mean(a)))
const facScore = (e, f) => mean(keys.filter((k) => info[k].fac === f).map((k) => score(e, k, (o) => info[o].fac !== f)))
const perBudget = (U, k) => U.budgets.map((b) => score(cardEdges(U, [b]), k))

// Armeen
function armyFac(A) {
  const acc = {}
  for (const d of A.duels) { if (d.err) continue; ;(acc[d.fx + ":" + d.mx + "|" + d.fy + ":" + d.my + "|" + d.budget] ??= []).push(d.rest[0] - d.rest[1]) }
  const edge = {}
  for (const k in acc) { const [a, b, bu] = k.split("|"), m = mean(acc[k]); ;((edge[a] ??= {})[b] ??= {})[bu] = m; ;((edge[b] ??= {})[a] ??= {})[bu] = -m }
  const out = {}
  for (const f of Object.keys(FN)) { const v = []; for (const a of Object.keys(edge).filter((s) => s.startsWith(f + ":"))) for (const b of Object.keys(edge[a]).filter((s) => !s.startsWith(f + ":"))) v.push(mean(Object.values(edge[a][b]))); out[f] = mean(v) }
  return out
}
const nAr = (A) => A?.duels.length ?? 0

const have = !!(US && AS)
const eB = cardEdges(U0), eS = US && cardEdges(US)
const sorted = (e) => keys.map((k) => ({ k, s: score(e, k) })).sort((a, b) => b.s - a.s)
const rank = (e, k) => sorted(e).findIndex((x) => x.k === k) + 1
const delta = keys.map((k) => ({ k, b: score(eB, k), s: score(eS, k), d: score(eS, k) - score(eB, k) })).sort((a, b) => b.d - a.d)
const fB = Object.fromEntries(Object.keys(FN).map((f) => [f, facScore(eB, f)])), fS = Object.fromEntries(Object.keys(FN).map((f) => [f, facScore(eS, f)]))
const aB = armyFac(A0), aS = AS ? armyFac(AS) : null, aN = AN ? armyFac(AN) : null
const PKGN = ["paket-c1.json", "paket-c4.json", "paket-c5.json"].reduce((a, f) => a + (J(f)?.n ?? 0), 0)
const TOTAL = (US?.rows.length ?? 0) + (UN?.rows.length ?? 0) + nAr(AS) + nAr(AN) + PKGN

const css = `@page{size:A4;margin:0}body{font:11px/1.42 "Segoe UI",Arial,sans-serif;color:#1d2330;margin:0}.page{width:210mm;height:297mm;box-sizing:border-box;padding:11mm 13mm 9mm;page-break-after:always;overflow:hidden;position:relative}.page:last-child{page-break-after:auto}
h1{font-size:25px;margin:0 0 2px;color:#fff}h2{font-size:16px;margin:0 0 6px;color:#12233f;border-bottom:3px solid #e07b00;padding-bottom:3px}h3{font-size:12px;margin:9px 0 3px;color:#12233f}p{margin:4px 0}.sub{color:#c8d3e6;margin:0}
.band{background:#12233f;color:#fff;padding:10px 14px;border-radius:6px;margin:-2px 0 10px}.key{background:#fff4e5;border-left:5px solid #e07b00;padding:7px 11px;margin:6px 0;font-size:11.5px}
table{border-collapse:collapse;width:100%;margin:4px 0;font-size:10px}th,td{border:1px solid #d3d9e4;padding:2px 5px;text-align:left}th{background:#eef1f6}td.r,th.r{text-align:right}.note{color:#5c6577;font-size:9.5px}
.cols{display:flex;gap:12px}.cols>div{flex:1}.box{border:1px solid #d9dee8;border-radius:6px;padding:6px 9px;background:#fbfcfe}.kpis{display:flex;gap:8px;margin:8px 0}.kpi{flex:1;border:1px solid #d9dee8;border-radius:6px;padding:6px 8px;background:#f6f8fb;text-align:center}.kn{font-size:20px;font-weight:700;color:#12233f}.kl{font-size:9.5px;color:#5c6577}
ul{margin:3px 0 3px 16px;padding:0}.foot{position:absolute;bottom:5mm;left:13mm;right:13mm;font-size:8.5px;color:#8a93a5;display:flex;justify-content:space-between}code{font-size:9.5px}.ok{color:#1a7f37;font-weight:600}.bad{color:#b42318;font-weight:600}`
const NP = 8
const pg = (n, body) => `<div class="page">${body}<div class="foot"><span>Hexfront Balance-Bericht, erweiterte Prüfung · Stand 21.12.2026 · Staging V507 · kein Spielwert geändert</span><span>Seite ${n} von ${NP}</span></div></div>`
const kpi = (n, l) => `<div class="kpi"><div class="kn">${n}</div><div class="kl">${l}</div></div>`
const bars = (rows, w = 520, h0 = 17, x0 = 120, sc = 1) => { const X = (v) => x0 + ((w - x0 - 44) / 2) * (1 + Math.max(-1, Math.min(1, v / sc))); let b = `<line x1="${X(0)}" y1="1" x2="${X(0)}" y2="${rows.length * h0 + 3}" stroke="#333"/>`; rows.forEach(([l, v, c], i) => { const y = 3 + i * h0; b += `<text x="${x0 - 6}" y="${y + 11}" text-anchor="end" font-size="10">${l}</text><rect x="${Math.min(X(0), X(v))}" y="${y + 1}" width="${Math.max(1, Math.abs(X(v) - X(0)))}" height="${h0 - 5}" fill="${c}" rx="2"/><text x="${v >= 0 ? X(v) + 4 : X(0) + 4}" y="${y + 11}" text-anchor="start" font-size="9.5" font-weight="600">${gv(v)}</text>` }); return sv(w, rows.length * h0 + 6, b) }
const lineChart = (series, xs, w = 255, h = 150, lab = "") => { const l = 38, r = 8, t = 8, bt = 34, X = (i) => l + (i / (xs.length - 1)) * (w - l - r), Y = (v) => t + (1 - (Math.max(-1, Math.min(1, v)) + 1) / 2) * (h - t - bt); let b = [-1, -0.5, 0, 0.5, 1].map((g) => `<line x1="${l}" y1="${Y(g)}" x2="${w - r}" y2="${Y(g)}" stroke="${g === 0 ? "#333" : "#e3e7ee"}"/><text x="${l - 4}" y="${Y(g) + 3}" text-anchor="end" font-size="8.5">${g > 0 ? "+" : ""}${g}</text>`).join(""); xs.forEach((x, i) => { b += `<text x="${X(i)}" y="${h - bt + 12}" text-anchor="middle" font-size="8.5">${x >= 1e6 ? x / 1e6 + " Mio" : x / 1e3 + "k"}</text>` }); for (const [n, c, ys, dash] of series) b += `<polyline fill="none" stroke="${c}" stroke-width="2" ${dash ? 'stroke-dasharray="5,3"' : ""} points="${ys.map((v, i) => X(i) + "," + Y(v)).join(" ")}"/>`; b += `<text x="${(l + w - r) / 2}" y="${h - 3}" text-anchor="middle" font-size="9">${lab}</text>`; return sv(w, h, b) }

// ---- Seite 1
const pIntro = pg(1, `<div class="band"><h1>Hexfront: erweiterte Prüfung</h1><p class="sub">Dieselben Kämpfe wie im ersten Bericht, aber mit Stadt und Befestigung · Ergänzung zum Balance-Bericht (10 Seiten)</p></div>
<div class="key"><b>Frage:</b> Der erste Bericht prüfte Kämpfe auf freiem Feld. Im echten Spiel steht eine Stadt in der Mitte: Häuser blockieren Wege und Sicht, und jede Seite startet mit einem MG-Nest. Ändert das, welche Karten und Fraktionen stark sind? <b>Antwort in einem Satz: ${have ? summarySentence() : "Läufe noch nicht fertig."}</b></div>
<div class="kpis">${kpi(n0(TOTAL), "zusätzliche Kämpfe (Stadt, Nester)")}${kpi("37", "Karten erneut geprüft")}${kpi(AS ? "4 × 3" : "–", "Fraktions-Armeen")}${kpi("3", "Bedingungen im Vergleich")}</div>
<h3>Die drei Bedingungen</h3>
<table><tr><th>Bedingung</th><th>Was ist anders</th><th class="r">Kämpfe</th><th>Befehl</th></tr>
<tr><td>A · freies Feld (erster Bericht)</td><td>keine Häuser, keine Nester</td><td class="r">${n0((U0?.rows.length ?? 0) + nAr(A0))}</td><td><code>unit-duel.mjs</code>, <code>army-duel.mjs</code></td></tr>
<tr><td>B · Stadt</td><td>Stadt in der Mitte: Häuser blockieren Weg und Sicht</td><td class="r">${n0((US?.rows.length ?? 0) + nAr(AS))}</td><td><code>CITY=1 node tools/unit-duel.mjs</code></td></tr>
<tr><td>C · Stadt und Nester</td><td>zusätzlich bleiben die MG-Nester der Startaufstellung stehen</td><td class="r">${n0((UN?.rows.length ?? 0) + nAr(AN))}</td><td><code>CITY=1 KEEPNEST=1 node tools/…</code></td></tr></table>
<p class="note">Alles läuft im echten Spiel-Simulator, deterministisch, beide Startseiten, gleicher Geldwert je Seite. Bedingung C ist kleiner (drei Budgets bei den Karten), weil sie nur den Nest-Einfluss zeigen soll.</p>
<h3>Was weiterhin nicht gemessen wird</h3><div class="cols"><div class="box"><b class="bad">nicht enthalten</b><ul><li>Forschung und Fähigkeiten</li><li>Menschen: Taktik, Ausweichen, Fokusfeuer</li><li>Gebäude besetzen (Garnison), Schutzgeld, Tunnel</li><li>mehrere Spuren, Flankieren</li></ul></div><div class="box"><b class="ok">neu enthalten</b><ul><li>Häuser: Wegsuche und Sichtlinie</li><li>Nester der Startaufstellung</li><li>längere Gefechte (Stadt dehnt Kämpfe auf das Doppelte)</li></ul></div></div>
<p class="note">So liest du die Zahlen: Kante +1 = gewinnt ohne Verlust, 0 = ausgeglichen, −1 = wird ausgelöscht. „Verschiebung“ = Kante mit Stadt minus Kante auf freiem Feld.</p>`)

function summarySentence() {
  const big = delta.filter((x) => Math.abs(x.d) > 0.2).length
  const spreadB = Math.max(...Object.values(aB)) - Math.min(...Object.values(aB)), spreadS = aS ? Math.max(...Object.values(aS)) - Math.min(...Object.values(aS)) : null
  const oB = Object.keys(aB).sort((a, b) => aB[b] - aB[a]), oS = Object.keys(aS).sort((a, b) => aS[b] - aS[a]); return `${big} von 37 Karten verschieben sich um mehr als 0,2. Spitze (${FN[oS[0]]}) ${oS[0] === oB[0] ? "und" : "wechselt, "}${oS[3] === oB[3] ? "Schlusslicht (" + FN[oS[3]] + ") bleiben gleich" : "Schlusslicht ändert sich"}, der Abstand zwischen stärkster und schwächster Fraktion sinkt von ${f2(spreadB)} auf ${f2(spreadS)}.`
}

// ---- Seite 2: Fraktionen
const facRows = (o) => Object.keys(FN).map((f) => [FN[f], o[f], COL[f]])
const pFac = pg(2, `<h2>Fraktionen: freies Feld gegen Stadt</h2>
<p>Mittlere Kante gegen die anderen drei Fraktionen. Je Fraktion drei Balken, gleiche Reihenfolge in beiden Diagrammen.</p>
<div class="cols"><div><b>Karten</b> <span class="note">(Mittel der Fraktions-Karten)</span>${bars(Object.keys(FN).flatMap((f) => [[FN[f] + " · frei", fB[f], "#b9c0cc"], [FN[f] + " · Stadt", fS[f], COL[f]]]), 270, 15, 132)}</div>
<div><b>Armeen</b> <span class="note">(billig, voll, schwer)</span>${aS ? bars(Object.keys(FN).flatMap((f) => [[FN[f] + " · frei", aB[f], "#b9c0cc"], [FN[f] + " · Stadt", aS[f], "#8fa6c8"], ...(aN ? [[FN[f] + " · +Nest", aN[f], COL[f]]] : [])]), 270, 13, 132) : "<p class='note'>Armee-Lauf noch nicht fertig.</p>"}</div></div>
<table><tr><th>Fraktion</th><th class="r">Karten frei</th><th class="r">Karten Stadt</th><th class="r">Verschiebung</th><th class="r">Armeen frei</th><th class="r">Armeen Stadt</th><th class="r">Armeen Stadt+Nest</th></tr>${Object.keys(FN).map((f) => `<tr><td><b style="color:${COL[f]}">${FN[f]}</b></td><td class="r">${gv(fB[f])}</td><td class="r">${gv(fS[f])}</td><td class="r"><b>${gv(fS[f] - fB[f])}</b></td><td class="r">${gv(aB[f])}</td><td class="r">${aS ? gv(aS[f]) : "–"}</td><td class="r">${aN ? gv(aN[f]) : "–"}</td></tr>`).join("")}</table>
${aS ? `<div class="key"><b>Lesart:</b> Abstand stärkste zu schwächste Fraktion (Armeen): frei <b>${f2(Math.max(...Object.values(aB)) - Math.min(...Object.values(aB)))}</b>, Stadt <b>${f2(Math.max(...Object.values(aS)) - Math.min(...Object.values(aS)))}</b>${aN ? `, Stadt+Nest <b>${f2(Math.max(...Object.values(aN)) - Math.min(...Object.values(aN)))}</b>` : ""}. ${Math.max(...Object.values(aS)) - Math.min(...Object.values(aS)) < Math.max(...Object.values(aB)) - Math.min(...Object.values(aB)) ? "Die Stadt bremst Freedoms Vorsprung." : "Die Stadt ändert den Abstand kaum bis nicht."}</div>` : ""}
<h3>Stärkenprofil über die Spielphase: frei gegen Stadt</h3>
<div class="cols"><div><b>freies Feld</b>${lineChart(Object.keys(FN).map((f) => [FN[f], COL[f], U0.budgets.map((b) => { const e = cardEdges(U0, [b]); return facScore(e, f) })]), U0.budgets, 255, 150, "Geld je Seite (früh bis spät)")}</div><div><b>Stadt</b>${lineChart(Object.keys(FN).map((f) => [FN[f], COL[f], US.budgets.map((b) => { const e = cardEdges(US, [b]); return facScore(e, f) })]), US.budgets, 255, 150, "Geld je Seite (früh bis spät)")}</div></div>
<p class="note">${Object.keys(FN).map((f) => `<span style="color:${COL[f]}">■</span> ${FN[f]}`).join(" &nbsp; ")}</p>
<p class="note">Karten: ${n0(US?.rows.length ?? 0)} Duelle mit Stadt. Armeen: ${n0(nAr(AS))} Kämpfe mit Stadt, ${n0(nAr(AN))} mit Stadt und Nestern.</p>`)

// ---- Seite 3: Gewinner und Verlierer
const win = delta.slice(0, 9), lose = delta.slice(-9).reverse()
const pCards = pg(3, `<h2>Welche Karten ändern sich durch die Stadt?</h2>
<p>Verschiebung der Kante einer Karte (gegen alle anderen, ${n0(US?.rows.length ?? 0)} Duelle) durch die Stadt. Links profitieren Karten von Häusern, rechts verlieren sie.</p>
<div class="cols"><div><b class="ok">Gewinnen durch die Stadt</b>${bars(win.map((x) => [nm(x.k) + " · " + FN[info[x.k].fac].slice(0, 3), x.d, COL[info[x.k].fac]]), 255, 16, 120, 0.5)}</div><div><b class="bad">Verlieren durch die Stadt</b>${bars(lose.map((x) => [nm(x.k) + " · " + FN[info[x.k].fac].slice(0, 3), x.d, COL[info[x.k].fac]]), 255, 16, 120, 0.5)}</div></div>
<table><tr><th>Karte</th><th>Fraktion</th><th class="r">Kante frei</th><th class="r">Kante Stadt</th><th class="r">Rang frei → Stadt</th></tr>${[...win.slice(0, 4), ...lose.slice(0, 4)].map((x) => `<tr><td>${nm(x.k)}</td><td>${FN[info[x.k].fac]}</td><td class="r">${gv(x.b)}</td><td class="r">${gv(x.s)}</td><td class="r">${rank(eB, x.k)} → <b>${rank(eS, x.k)}</b></td></tr>`).join("")}</table>
<h3>Ausreißer mit Stadt</h3>
<p>Karten über 1,5 robuste Streuungen vom Median (wie im ersten Bericht): ${(() => { const s = sorted(eS), med = s.map((x) => x.s).sort((a, b) => a - b)[s.length >> 1], mad = s.map((x) => Math.abs(x.s - med)).sort((a, b) => a - b)[s.length >> 1] * 1.4826 || 0.1; const st = s.filter((x) => (x.s - med) / mad > 1.5).map((x) => nm(x.k) + " " + gv(x.s)), sw = s.filter((x) => (x.s - med) / mad < -1.5).map((x) => nm(x.k) + " " + gv(x.s)); return `<b>zu stark:</b> ${st.join(", ") || "keine"}; <b>zu schwach:</b> ${sw.join(", ") || "keine"}.` })()}</p>
<p class="note">Auffällig: Die schwächsten Karten des ersten Berichts (Molotow-Werfer, Sicario, RPG-Schütze, Elitesoldat, Scorcher) gewinnen in der Stadt am meisten, schwere Fahrzeuge (K2-Volga, Panzerkarre, Mastodon) und der Bomber verlieren. Die Zahlen sind die Messung, nicht die Erklärung; wahrscheinlich helfen Häuser kurzen Reichweiten und stören Fahrzeuge beim Zielen und Fahren.</p>`)

// ---- Seite 4: Panzerfaust
const KQ = ["rkt", "jav", "gl", "gue", "rpg", "mol"].filter((k) => info[k])
const vsClass = (e, k, pred) => score(e, k, (o) => pred(info[o]))
const pRkt = pg(4, `<h2>Panzerfaust der Rebellen (Karte „${nm("rkt")}“)</h2>
<div class="key"><b>Eindruck:</b> sie fühlt sich zu stark an. <b>Messung:</b> frei Rang ${rank(eB, "rkt")} von 37 (${gv(score(eB, "rkt"))}), mit Stadt Rang <b>${rank(eS, "rkt")}</b> (${gv(score(eS, "rkt"))}).</div>
<div class="cols"><div><b>Kante über das Budget (frei gestrichelt, Stadt durchgezogen)</b>${lineChart([[nm("rkt") + " frei", "#9aa4b5", perBudget(U0, "rkt"), 1], [nm("rkt") + " Stadt", "#1a7f37", perBudget(US, "rkt")]], U0.budgets, 270, 160, "Geld je Seite")}</div>
<div><b>Gegen wen?</b> (mittlere Kante der Panzerfaust)<table><tr><th>Gegnerklasse</th><th class="r">frei</th><th class="r">Stadt</th></tr>${[["Infanterie (bis 3 Plätze)", (c) => c.places <= 3], ["leichte Fahrzeuge (4 Plätze)", (c) => c.places === 4], ["schwere Fahrzeuge (5+ Plätze)", (c) => c.places >= 5]].map(([l, p]) => `<tr><td>${l}</td><td class="r">${gv(vsClass(eB, "rkt", p))}</td><td class="r">${gv(vsClass(eS, "rkt", p))}</td></tr>`).join("")}<tr><td>Luftfahrzeuge</td><td class="r">${gv(score(eB, "rkt", (o) => ["dhe", "vos", "hal", "dro", "bmb"].includes(o)))}</td><td class="r">${gv(score(eS, "rkt", (o) => ["dhe", "vos", "hal", "dro", "bmb"].includes(o)))}</td></tr></table><p class="note">Klassen nach Kartenplätzen, Luft nach Kartenliste. Jede Zelle mittelt über alle Budgets und beide Sitze.</p></div></div>
<h3>Vergleich mit verwandten Karten (Kante frei → Stadt)</h3>
<table><tr><th>Karte</th><th>Fraktion</th><th class="r">Preis</th><th class="r">frei</th><th class="r">Stadt</th><th class="r">Rang frei → Stadt</th></tr>${KQ.map((k) => `<tr><td>${nm(k)}</td><td>${FN[info[k].fac]}</td><td class="r">${n0(info[k].price)}</td><td class="r">${gv(score(eB, k))}</td><td class="r">${gv(score(eS, k))}</td><td class="r">${rank(eB, k)} → <b>${rank(eS, k)}</b></td></tr>`).join("")}</table>
<p><b>Fazit:</b> ${rank(eS, "rkt") <= 12 ? "Mit Stadt rückt die Panzerfaust ins obere Drittel (kein Ausreißer, aber deutlich stärker als auf freiem Feld). Dein Eindruck bestätigt sich teilweise: gegen Infanterie und schwere Fahrzeuge in der Stadt ist sie stark." : rank(eS, "rkt") <= 20 ? "Mit Stadt bleibt die Panzerfaust im Mittelfeld oder darüber, ohne Ausreißer zu sein. Der Eindruck kommt eher von einzelnen Situationen als vom Gesamtwert." : "Auch mit Stadt liegt die Panzerfaust unter dem Mittelfeld. Der Eindruck kommt aus Situationen, die diese Messung nicht abbildet."}</p>
<p class="note">Werte der Karte: 300 Schaden alle 8 Sekunden, Reichweite 1.000, 80 Leben, trifft Luft und Boden, 200.000 $ (Datenblatt im Detailbericht).</p>`)

// ---- Seite 5: Nester
const nestBudgets = UN?.budgets ?? []
const eN = UN && cardEdges(UN), eS3 = US && cardEdges(US, nestBudgets)
const dN = UN ? keys.map((k) => ({ k, d: score(eN, k) - score(eS3, k), s: score(eN, k) })).sort((a, b) => b.d - a.d) : []
const pNest = pg(5, `<h2>Befestigung: was ändern die MG-Nester?</h2>
${UN ? `<p>Vergleich Stadt gegen Stadt mit stehenden MG-Nestern (Budgets ${nestBudgets.map((b) => b / 1000 + "k").join(", ")}; ${n0(UN.rows.length)} Duelle). Die Nester gehören beiden Seiten; die Verschiebung zeigt, welche Karten gut mit Befestigungen umgehen.</p>
<div class="cols"><div><b class="ok">kommen besser mit Nestern klar</b>${bars(dN.slice(0, 8).map((x) => [nm(x.k) + " · " + FN[info[x.k].fac].slice(0, 3), x.d, COL[info[x.k].fac]]), 255, 16, 120, 0.5)}</div><div><b class="bad">leiden unter Nestern</b>${bars(dN.slice(-8).reverse().map((x) => [nm(x.k) + " · " + FN[info[x.k].fac].slice(0, 3), x.d, COL[info[x.k].fac]]), 255, 16, 120, 0.5)}</div></div>
<table><tr><th>Fraktion</th><th class="r">Karten Stadt</th><th class="r">Karten Stadt+Nest</th><th class="r">Verschiebung</th></tr>${Object.keys(FN).map((f) => { const a = facScore(eS3, f), b = facScore(eN, f); return `<tr><td><b style="color:${COL[f]}">${FN[f]}</b></td><td class="r">${gv(a)}</td><td class="r">${gv(b)}</td><td class="r"><b>${gv(b - a)}</b></td></tr>` }).join("")}</table>
<p class="note">Die Nester stehen an der Startlinie jeder Seite. Gepanzerte Fahrzeuge (Mastodon, Kampfpanzer, Tigr) kommen besser mit Nestern klar, Infanterie (Hoodlum, Biker, Heckenschütze, Guerillero) schlechter. Das ist ein Hinweis auf Befestigungs-Konter, kein Test von Forschungsstufen der Befestigung (Stufe 2 und 3 sind nicht enthalten).</p>` : "<p class='note'>Lauf noch nicht fertig.</p>"}`)

// ---- Seite 6: Folgerung
const pEnd = pg(7, `<h2>Folgerungen und nächste Schritte</h2>
<h3>Was die erweiterte Prüfung bestätigt</h3><ul>
<li>Fraktions-Reihenfolge frei gegen Stadt (Armeen): ${aS ? Object.keys(aB).sort((a, b) => aB[b] - aB[a]).map((f) => FN[f]).join(" > ") + " gegen " + Object.keys(aS).sort((a, b) => aS[b] - aS[a]).map((f) => FN[f]).join(" > ") : "–"}.</li>
<li>Karten mit der größten Verschiebung: ${delta.slice(0, 3).map((x) => nm(x.k) + " " + gv(x.d)).join(", ")} (besser) und ${delta.slice(-3).reverse().map((x) => nm(x.k) + " " + gv(x.d)).join(", ")} (schlechter).</li>
<li>Panzerfaust: Rang ${rank(eB, "rkt")} → ${rank(eS, "rkt")}.</li></ul>
<h3>Wirkung auf die Empfehlungen aus dem ersten Bericht</h3>
<p>Die Pakete 1, 4 und 5 sind jetzt auch mit Stadt gemessen (Seite 6). Das Ergebnis stützt die Empfehlung: im echten Spiel reicht Paket 4, Paket 5 ist nur eine Reserve. Weil die Preisfaktoren Sprünge von ×2 enthalten, sollte der Bau in kleinen Stufen laufen und nach jeder Stufe gemessen werden.</p>
<h3>Was weiterhin nur Menschen oder weitere Läufe klären</h3>
<table><tr><th>Thema</th><th>Stand</th><th>Wer</th></tr><tr><td>Forschung (Befestigung Stufe 2/3, Fahrzeug-Upgrades)</td><td>nicht gemessen; Simulator unterstützt es</td><td>ICH (nächster Lauf)</td></tr><tr><td>Garnison in Häusern, Schutzgeld, Tunnel</td><td>nicht gemessen; braucht Bot-Logik</td><td>Probespiel Ben und Bene</td></tr><tr><td>Gezieltes Kontern von Helikoptern</td><td>nur frontal, ohne Fokusfeuer</td><td>Probespiel Ben und Bene</td></tr><tr><td>Mehrere Spuren, Flankieren</td><td>eine Spur</td><td>Probespiel Ben und Bene</td></tr></table>
<h3>Nachweis</h3><table><tr><th>Datei</th><th>Inhalt</th></tr><tr><td><code>docs/balance/data/duelle-stadt.json</code></td><td>Karten-Duelle mit Stadt</td></tr><tr><td><code>armeen-stadt.json</code>, <code>armeen-stadt-nest.json</code>, <code>duelle-stadt-nest.json</code></td><td>Armeen und Nester</td></tr><tr><td><code>tools/balance-erweitert.mjs</code></td><td>erzeugt dieses Dokument</td></tr></table>
<p class="note">Wiederholen: <code>CITY=1 OUTNAME=duelle-stadt node tools/unit-duel.mjs</code> (ca. 10 Minuten), <code>CITY=1 OUTNAME=armeen-stadt node tools/army-duel.mjs</code>, danach <code>node tools/balance-erweitert.mjs</code>.</p>`)


// ---- Pakete mit Stadt nachgemessen
const PKG = [["heute", "paket.json", "vorher", "paket-c1.json", "vorher"], ["Paket 1", "paket.json", "nachher", "paket-c1.json", "nachher"], ["Paket 2", "paket-v2.json", "nachher", "paket-c2.json", "nachher"], ["Paket 3", "paket-v3.json", "nachher", "paket-c3.json", "nachher"], ["Paket 4", "paket-v4.json", "nachher", "paket-c4.json", "nachher"], ["Paket 5", "paket-v5.json", "nachher", "paket-c5.json", "nachher"]]
function pkgStats(PF, set) {
  const ar = {}, cs = {}
  for (const [st, a, b, , , rx, ry] of PF.armies) { if (st !== set || rx === null) continue; const e = rx - ry; ;((ar[a] ??= {})[b] ??= []).push(e); ;((ar[b] ??= {})[a] ??= []).push(-e) }
  for (const [st, x, y, , , rx, ry] of PF.cards) { if (st !== set || rx === null || x === y) continue; const e = rx - ry; ;((cs[x] ??= {})[y] ??= []).push(e); ;((cs[y] ??= {})[x] ??= []).push(-e) }
  const out = {}
  for (const f of Object.keys(FN)) {
    const own = Object.keys(ar).filter((x) => x.startsWith(f + ":")), v = own.map((a) => mean(Object.entries(ar[a]).filter(([b]) => !b.startsWith(f + ":")).map(([, e]) => mean(e)))).filter((x) => !Number.isNaN(x))
    const ks = keys.filter((k) => info[k].fac === f && cs[k]), cv = ks.map((k) => mean(Object.entries(cs[k]).filter(([o]) => info[o].fac !== f).map(([, e]) => mean(e)))).filter((x) => !Number.isNaN(x))
    out[f] = { a: mean(v), c: mean(cv) }
  }
  return out
}
const pkgRows = PKG.map(([label, ff, fs, cf, cs_]) => { const F = J(ff), C = J(cf); return { label, fr: F ? pkgStats(F, fs) : null, st: C ? pkgStats(C, cs_) : null } })
const spr = (o, key) => { const v = Object.values(o).map((x) => x[key]); return Math.max(...v) - Math.min(...v) }
const SH = ["#b9c0cc", "#b7d6bf", "#8cc09b", "#5fa876", "#3f8f56", "#1a6e3a"]
const pkgChart = (key, cond) => { const w = 330, x0 = 52, rowH = 6 * 11 + 10, X = (v) => x0 + ((w - x0 - 34) / 2) * (1 + Math.max(-1, Math.min(1, v))); let b = `<line x1="${X(0)}" y1="1" x2="${X(0)}" y2="${4 * rowH}" stroke="#333"/>`; Object.keys(FN).forEach((f, fi) => { const y0 = 3 + fi * rowH; b += `<text x="${x0 - 6}" y="${y0 + 36}" text-anchor="end" font-size="10.5" font-weight="700" fill="${COL[f]}">${FN[f].split(" ")[0]}</text>`; pkgRows.forEach((r, i) => { if (!r[cond]) return; const v = r[cond][f][key]; b += `<rect x="${Math.min(X(0), X(v))}" y="${y0 + i * 11}" width="${Math.max(1, Math.abs(X(v) - X(0)))}" height="9" fill="${SH[i]}"/><text x="${v >= 0 ? X(v) + 3 : X(0) + 3}" y="${y0 + i * 11 + 8}" font-size="8.5">${gv(v)}</text>` }) }); return sv(w, 4 * rowH + 4, b) }
const pPkg = pg(6, `<h2>Wertepakete: mit Stadt nachgemessen</h2>
<p>Die fünf Pakete aus dem ersten Bericht (Preise, Sturmsoldat, Helikopter-Leben, Javelin, stärkere Variante) wurden erneut mit Stadt gerechnet: Kante gegen die drei anderen Fraktionen, Armeen und Karten, drei Budgets, beide Sitze. Balken je Fraktion von oben nach unten: heute, Paket 1 bis 5.</p>
<p class="note">${PKG.map(([l], i) => `<span style="display:inline-block;width:10px;height:10px;background:${SH[i]};margin:0 3px 0 8px"></span>${l}`).join("")}</p>
<div class="cols"><div><b>Armeen, freies Feld</b>${pkgChart("a", "fr")}</div><div><b>Armeen, Stadt</b>${pkgChart("a", "st")}</div></div>
<table><tr><th>Paket</th><th class="r">Abstand Armeen frei</th><th class="r">Abstand Armeen Stadt</th><th class="r">Abstand Karten frei</th><th class="r">Abstand Karten Stadt</th><th class="r">Freedom Armeen Stadt</th><th class="r">Krasny Armeen Stadt</th></tr>${pkgRows.map((r) => `<tr><td>${r.label}</td><td class="r">${r.fr ? f2(spr(r.fr, "a")) : "–"}</td><td class="r"><b>${r.st ? f2(spr(r.st, "a")) : "–"}</b></td><td class="r">${r.fr ? f2(spr(r.fr, "c")) : "–"}</td><td class="r">${r.st ? f2(spr(r.st, "c")) : "–"}</td><td class="r">${r.st ? gv(r.st.freedom.a) : "–"}</td><td class="r">${r.st ? gv(r.st.krasny.a) : "–"}</td></tr>`).join("")}</table>
<div class="key">${(() => { const ok = pkgRows.filter((r) => r.st); if (!pkgRows[0].st || !pkgRows[5].st) return "Nachmessung unvollständig."; const best = ok.slice(1).reduce((a, r) => (spr(r.st, "a") < spr(a.st, "a") ? r : a)); const p5 = pkgRows[5]; return `<b>Ergebnis:</b> Mit Stadt sind die Fraktionen schon heute enger beieinander (Abstand ${f2(spr(ok[0].st, "a"))} statt ${f2(spr(ok[0].fr, "a"))}). Den kleinsten Abstand erreicht <b>${best.label}</b> (${f2(spr(best.st, "a"))}). Paket 5 liegt mit Stadt bei ${f2(spr(p5.st, "a"))}: Freedom ${gv(p5.st.freedom.a)}, Krasny ${gv(p5.st.krasny.a)}, Aegis ${gv(p5.st.aegis.a)}, Kartell ${gv(p5.st.cartel.a)}. ${Math.min(...Object.values(p5.st).map((x) => x.a)) < -0.25 ? "Paket 5 schießt mit Stadt über das Ziel hinaus: mindestens eine Fraktion fällt deutlich ab." : "Paket 5 bleibt auch mit Stadt in einem vertretbaren Rahmen."}` })()}</div>
<p class="note">Kämpfe: ${n0(PKGN)} (heute und Paket 1 zusammen 9.372, Paket 4 und 5 je 4.686). Die Abstände sind aus drei Budgets gerechnet und weichen deshalb leicht von den 0,44 auf Seite 2 (vier Budgets) ab. Pakete 2 und 3 wurden mit Stadt nicht nachgemessen (Zeit); sie sind Zwischenschritte von Paket 4. Bei „heute“ und Paket 1 laufen beide Seiten im selben Lauf.</p>`)
const mk = (ico, col, t, body) => `<div style="flex:1;border:1px solid #d9dee8;border-top:5px solid ${col};border-radius:6px;padding:7px 9px;background:#fbfcfe"><div style="font-size:20px;line-height:1">${ico}</div><div style="font-weight:700;color:#12233f;margin:3px 0 2px">${t}</div><div style="font-size:10.5px">${body}</div></div>`
const okP = !!(pkgRows[0].st && pkgRows[4].st && pkgRows[5].st), p5s = pkgRows[5]?.st, p4s = pkgRows[4]?.st, hs = pkgRows[0]?.st
const pFazit = pg(8, `<div class="band"><h1>Fazit in einer Minute</h1><p class="sub">Erweiterte Prüfung: was sich mit Stadt und Nestern ändert und was wir empfehlen</p></div>
<div class="key"><b>Kurz gesagt:</b> Die Stadt macht das Spiel ausgeglichener: Freedoms Vorsprung halbiert sich (Armeen ${gv(aB.freedom)} → ${gv(aS.freedom)}), der Abstand zwischen stärkster und schwächster Fraktion von ${f2(Math.max(...Object.values(aB)) - Math.min(...Object.values(aB)))} auf ${f2(Math.max(...Object.values(aS)) - Math.min(...Object.values(aS)))}. Die Rebellen-Panzerfaust ist mit Stadt deutlich stärker (Rang ${rank(eB, "rkt")} → ${rank(eS, "rkt")}), aber kein Ausreißer. ${okP ? `Pakete: mit Stadt (dem echten Spiel) schließt schon Paket 4 die Lücke (Abstand ${f2(spr(hs, "a"))} → ${f2(spr(p4s, "a"))}), Paket 5 liegt bei ${f2(spr(p5s, "a"))}.` : ""}</div>
<h3>1 · Frei gegen Stadt: wer gewinnt, wer verliert?</h3>
<div class="cols"><div><b>Fraktionen (Armeen)</b>${bars(Object.keys(FN).flatMap((f) => [[FN[f] + " · frei", aB[f], "#b9c0cc"], [FN[f] + " · Stadt", aS[f], COL[f]]]), 270, 15, 132)}</div>
<div><b>Karten mit der größten Verschiebung</b>${bars([...delta.slice(0, 4), ...delta.slice(-4)].map((x) => [nm(x.k), x.d, COL[info[x.k].fac]]), 250, 15, 100, 0.5)}</div></div>
<h3>2 · Die vier wichtigsten Erkenntnisse</h3>
<div style="display:flex;gap:8px">${mk("🏙️", "#3b6fd4", "Stadt gleicht aus", "Häuser entwerten Reichweite. Freedom verliert Vorsprung, schwache Karten gewinnen.")}${mk("🚀", COL.freedom, "Panzerfaust", `Rang ${rank(eB, "rkt")} → ${rank(eS, "rkt")} von 37. Stark gegen Infanterie und schwere Fahrzeuge in der Stadt.`)}${mk("🧱", COL.cartel, "Nester klein", "Befestigung hilft gepanzerten Fahrzeugen, schadet Infanterie. Wirkung unter ±0,05 je Fraktion.")}${mk("📦", COL.krasny, "Pakete", okP ? `Abstand mit Stadt: heute ${f2(spr(hs, "a"))}, Paket 4 ${f2(spr(p4s, "a"))}, Paket 5 ${f2(spr(p5s, "a"))}.` : "Nachmessung läuft noch.")}</div>
<h3>3 · Was wir empfehlen</h3>
<table><tr><th style="width:26px">Nr.</th><th>Schritt</th><th>Grund</th><th>Wer</th></tr>
<tr><td>1</td><td><b>Paket 4 auf Staging bauen, in Stufen</b> (Preise in 2 bis 3 Runden, nach jeder Runde messen)</td><td>${okP ? `Abstand mit Stadt (echtes Spiel): ${f2(spr(hs, "a"))} → ${f2(spr(p4s, "a"))}; Paket 5 ${f2(spr(p5s, "a"))} nur bei Bedarf` : "–"}</td><td>Claude auf Ja</td></tr>
<tr><td>2</td><td><b>Probespiel in der Stadt:</b> Panzerfaust, Helikopter, Freedom gegen Aegis</td><td>Garnison, Fokusfeuer und Taktik sind nicht messbar</td><td>Ben und Bene</td></tr>
<tr><td>3</td><td><b>Panzerfaust nur anfassen, wenn das Probespiel es bestätigt</b> (kleiner Preisschritt, höchstens +10 bis 15 %)</td><td>Rang 11 von 37 ist kein Ausreißer</td><td>Ben und Bene</td></tr>
<tr><td>4</td><td><b>Forschung (Befestigung Stufe 2 und 3)</b> als weiterer Lauf</td><td>bisher nicht gemessen</td><td>Claude</td></tr></table>
<div class="kpis">${kpi(n0(TOTAL), "Kämpfe in dieser Prüfung")}${kpi("0", "Spielwerte geändert")}${kpi("3", "Bedingungen (frei, Stadt, Nester)")}${kpi("2", "Dokumente, ein Gesamtbild")}</div>`)
writeFileSync(new URL("../docs/balance/hexfront-balance-erweitert.html", import.meta.url), `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Hexfront Balance: erweiterte Prüfung</title><style>${css}</style></head><body>${pIntro}${pFac}${pCards}${pRkt}${pNest}${pPkg}${pEnd}${pFazit}</body></html>`)
console.log("ok", TOTAL, "Kämpfe;", Object.keys(FN).map((f) => f + " " + f2(fB[f]) + "→" + f2(fS[f])).join(" | "), "rkt", rank(eB, "rkt"), "→", rank(eS, "rkt"))
