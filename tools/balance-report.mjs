// Erzeugt zwei HTML-Berichte zur Wirtschafts-Balance aus den Messwerten (docs/balance/*.html); PDF: Edge headless --print-to-pdf.
// Aufruf: node tools/balance-report.mjs
import { mkdirSync, writeFileSync } from "node:fs"
import { measure, FLEET_OIL, WINDOWS } from "./balance-check.mjs"
import { oilPriceOf, RT, extortPer } from "../public/rt.js"
import { BOSS, EXT } from "../public/sim.js"
import { facMods, PLAYABLE_IDS } from "../public/factions.js"

const NAME = { aegis: "Aegis", cartel: "Kartell", krasny: "Krasny Vektor", freedom: "Freedom (Rebellen)" }
const rows = PLAYABLE_IDS.map((f) => ({ f, ...measure(f) }))
const by = Object.fromEntries(rows.map((r) => [r.f, r]))
const n0 = (v) => Math.round(v).toLocaleString("de-DE")
const fx = (v, ref) => "×" + (v / ref).toFixed(1).replace(".", ",")
const ref = (i) => (by.aegis.net[i] + by.freedom.net[i]) / 2 // Referenz: Mittel der beiden Geld-Fraktionen

// Krasny aus den Konstanten (Rechnung, nicht Messung)
const K = facMods("krasny"), price = RT.oilPrice * K.oilSell
const kras = (oilSell, wk = 50, lvl = K.oilMax) => RT.oilRate[lvl] * (1 + wk * K.workerOil) * RT.oilPrice * oilSell + lvl * K.oilMoney
const fleetCost = (oilSell, i) => FLEET_OIL[i] * RT.oilPrice * oilSell
// Kartell: Grundeinkommen + Schutzgeld nach Anzahl Erpresser und Forschung
const baseCartel = (RT.income + facMods("cartel").income)
const ext = (n, key) => n * extortPer({ research: [key ? { [key]: true } : {}] }, 0)
const cartelRows = [
  ["Grundeinkommen ohne Erpresser", baseCartel],
  ["+ Kartellboss (+" + BOSS.income * 100 + " %)", baseCartel * (1 + BOSS.income)],
  ["+ 30 Erpresser à " + EXT.rate + " $/s", baseCartel * (1 + BOSS.income) + ext(30)],
  ["+ 60 Erpresser, Forschung Erpresserring (" + extortPer({ research: [{ erpresserring: true }] }, 0) + " $/s)", baseCartel * (1 + BOSS.income) + ext(60, "erpresserring")],
  ["+ 96 Erpresser (jedes Haus der Karte), Pax Mafiosa (" + extortPer({ research: [{ pax: true }] }, 0) + " $/s), Obergrenze", baseCartel * (1 + BOSS.income) + ext(96, "pax")],
]

const css = `body{font:12px/1.35 "Segoe UI",Arial,sans-serif;color:#1d2330;margin:0}.pg{padding:7mm 12mm}h1{font-size:24px;margin:0 0 4px}h2{font-size:15px;margin:12px 0 4px;border-bottom:2px solid #d9dee8;padding-bottom:3px}.sub{color:#5c6577;margin:0 0 12px}
.key{background:#fff4e5;border-left:6px solid #e07b00;padding:10px 14px;font-size:15px;margin:10px 0}table{border-collapse:collapse;width:100%;margin:6px 0}th,td{border:1px solid #cfd5e0;padding:2px 7px;text-align:right}th:first-child,td:first-child{text-align:left}th{background:#eef1f6}tr.k td{background:#fff4e5;font-weight:600}
.note{color:#5c6577;font-size:11.5px}.ok{color:#1a7f37}.bad{color:#b42318}.pb{page-break-before:always}ul{margin:4px 0 4px 18px;padding:0}li{margin:2px 0}svg text{font:12px "Segoe UI",Arial}`
const bars = (i, title) => {
  const items = rows.filter((r) => r.f !== "cartel").concat(rows.filter((r) => r.f === "cartel")), max = Math.max(...items.map((r) => r.net[i]))
  const h = items.map((r, k) => { const w = Math.round((r.net[i] / max) * 380), y = 22 + k * 24, c = r.f === "krasny" ? "#e07b00" : r.f === "cartel" ? "#9aa5b8" : "#3b6fd4"; return `<text x="0" y="${y + 15}">${NAME[r.f]}</text><rect x="150" y="${y}" width="${w}" height="18" fill="${c}"/><text x="${156 + w}" y="${y + 16}">${n0(r.net[i])} $/s</text>` }).join("")
  return `<svg width="640" height="${30 + items.length * 24}"><text x="0" y="14" font-weight="600">${title}</text>${h}</svg>`
}
const flag = (v, i) => { const q = v / ref(i); return q > 1.5 ? `<span class="bad">${fx(v, ref(i))}</span>` : q < 0.67 ? `<span class="note">${fx(v, ref(i))}</span>` : fx(v, ref(i)) }
const tbl = `<table><tr><th>Fraktion</th><th>0–5 min</th><th>5–15 min</th><th>15–30 min</th><th>Faktor 15 min</th><th>Faktor 30 min</th></tr>${rows.map((r) => `<tr class="${r.f === "krasny" ? "k" : ""}"><td>${NAME[r.f]}</td><td>${n0(r.net[0])}</td><td>${n0(r.net[1])}</td><td>${n0(r.net[2])}</td><td>${flag(r.net[1], 1)}</td><td>${flag(r.net[2], 2)}</td></tr>`).join("")}</table><p class="note">Einkommen in $/s, nach Ölverbrauch einer wachsenden Flotte (0 / 10 / 20 Fahrzeuge). Faktor = Einkommen geteilt durch den Mittelwert von Aegis und Freedom. Kartell: ohne Häuser und Schutzgeld, siehe Abschnitt 4 des Prüfberichts.</p>`
const whatif = [25, 15, 10, 5].map((s) => `<tr${s === 25 ? ' class="k"' : ""}><td>oilSell = ${s}${s === 25 ? " (heute)" : ""}</td><td>${n0(kras(s) - fleetCost(s, 2))}</td><td>${fx(kras(s) - fleetCost(s, 2), ref(2))}</td></tr>`).join("")

// Kurzfassung für Bene
const short = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${css}</style></head><body><div class="pg">
<h1>Krasny Vektor: Einkommen deutlich über allen anderen</h1><p class="sub">Balance-Prüfung der Wirtschaft · Hexfront · Stand 21.12.2026 · gemessen mit <code>node tools/balance-check.mjs</code> (feste Saat, ohne Grafik)</p>
<div class="key">Krasny Vektor verdient nach 15 Minuten das ${(by.krasny.net[1] / ref(1)).toFixed(1).replace('.', ',')}-Fache, nach 30 Minuten das ${(by.krasny.net[2] / ref(2)).toFixed(1).replace('.', ',')}-Fache von Aegis und Freedom, auch nach Abzug des Ölverbrauchs der Fahrzeuge.</div>
${bars(2, "Einkommen nach 15–30 Minuten ($/s, netto nach Ölverbrauch)")}
<h2>Zahlen</h2>${tbl}
<h2>Warum</h2><ul>
<li>Ein Öl bringt <b>${n0(price)} $</b> (Grundpreis ${RT.oilPrice} × Verkaufsfaktor ${K.oilSell}).</li>
<li>Der Ölturm auf Stufe ${K.oilMax} liefert ${RT.oilRate[K.oilMax]} Öl/s, mit 50 Arbeitern (je +${K.workerOil * 100} % Öl) ${n0(RT.oilRate[K.oilMax] * (1 + 50 * K.workerOil))} Öl/s, also rund <b>${n0(kras(K.oilSell))} $/s</b>.</li>
<li>Ein Arbeiter bringt bei Krasny rund ${n0(RT.oilRate[K.oilMax] * K.workerOil * price)} $/s, bei den anderen ${RT.workerPay} $/s. 
<li>Der Ölverbrauch hilft wenig: 20 Fahrzeuge verbrennen etwa ${FLEET_OIL[2]} von ${n0(RT.oilRate[K.oilMax] * (1 + 50 * K.workerOil))} Öl/s.</li></ul>
<h2>Hebel (Rechnung aus den Konstanten, nicht gemessen)</h2><table><tr><th>Verkaufsfaktor Öl</th><th>Einkommen netto, 50 Arbeiter, 20 Fahrzeuge ($/s)</th><th>Faktor zu Aegis/Freedom</th></tr>${whatif}</table>
<p class="note">Weitere Hebel in <code>public/factions.js</code>: <code>oilMax</code>, <code>workerOil</code>. <b>Grenzen:</b> gemessen wird nur die Wirtschaft (keine Gefechte, Einheitenpreise, Forschung); der Ölverbrauch ist angenommen (20 Fahrzeuge zu je 1,5 Öl/s). Ob Krasny mit dem Geld tatsächlich stärker ist, belegt das nicht. Ob es so gewollt ist, entscheidet ihr. Langfassung: Prüfbericht.</p>
</div></body></html>`

// Langfassung: alles, was geprüft wurde
const long = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${css}</style></head><body><div class="pg">
<h1>Wirtschafts-Balance: Prüfbericht</h1><p class="sub">Hexfront · Stand 21.12.2026 · Staging (V507) · alle Zahlen per Skript gemessen, Befehle dabei</p>
<div class="key">Ergebnis: Krasny Vektor verdient ab 15 Minuten das ${(by.krasny.net[1] / ref(1)).toFixed(1).replace('.', ',')}-Fache, ab 30 Minuten das ${(by.krasny.net[2] / ref(2)).toFixed(1).replace('.', ',')}-Fache von Aegis und Freedom. Aegis und Freedom sind gleich (±3 %). Das Kartell liegt ohne Schutzgeld deutlich darunter; mit Schutzgeld hängt es von der Stadtkontrolle ab (Abschnitt 4).</div>
<h2>1. Was geprüft wurde</h2><ul>
<li><b>Einkommen je Fraktion</b> nach 0–5, 5–15, 15–30 Minuten: <code>node tools/balance-check.mjs</code> (ca. 2 s), feste Saat, ohne Grafik. Standard-Eröffnung: alle 5 s Ölturm-Stufe und Arbeiter kaufen, Öl ganz verkaufen.</li>
<li><b>Ölverbrauch:</b> Flotte wächst auf 0 / 10 / 20 Fahrzeuge zu je 1,5 Öl/s (Werte <code>fuel</code> in <code>sim.js</code>: Panzer 1–1,5, Walze 2,5); wer vom Ölverkauf lebt, verliert den Verkaufspreis des verbrannten Öls.</li>
<li><b>Schutzgeld und Kartellboss:</b> aus den Konstanten berechnet (Abschnitt 4), nicht in einem Match simuliert.</li>
<li><b>Forschungs-Tempo:</b> kein Fehler. Boni (+10 Schmuggler, +10 Sturmsoldat, ×1,1 Walze) ändern den echten Wert; Zwischenspeicher bleiben konstant (Test).</li>
<li><b>Tests:</b> 687 grün (<code>npx vitest run</code>), drei absichtliche Fehler in der Mutationsprobe erkannt, Stapel-Tabelle der Wertquellen erzeugt (<code>docs/regeln/wertquellen.md</code>).</li></ul>
<h2>2. Ergebnis der Messung</h2>${bars(1, "Einkommen 5–15 Minuten ($/s, netto)")}${bars(2, "Einkommen 15–30 Minuten ($/s, netto)")}${tbl}
<h2>3. Krasny Vektor: Herleitung</h2><table>
<tr><td>Öl je Sekunde bei Turmstufe ${K.oilMax}</td><td>${RT.oilRate[K.oilMax]}</td></tr>
<tr><td>mal Arbeiterbonus (50 × ${K.workerOil * 100} %)</td><td>× ${1 + 50 * K.workerOil}</td></tr>
<tr><td>Preis je Öl (${RT.oilPrice} × ${K.oilSell})</td><td>${n0(price)} $</td></tr>
<tr><td>Ölverkauf</td><td>${n0(RT.oilRate[K.oilMax] * (1 + 50 * K.workerOil) * price)} $/s</td></tr>
<tr><td>plus Turm-Zuschlag (${K.oilMax} × ${K.oilMoney})</td><td>${n0(K.oilMax * K.oilMoney)} $/s</td></tr>
<tr class="k"><td>Summe (gemessen: ${n0(by.krasny.per[2])} $/s)</td><td>${n0(kras(K.oilSell))} $/s</td></tr></table>
<p class="note">Zum Vergleich Aegis: ${n0(RT.income)} $/s Grundeinkommen + 50 Arbeiter × ${RT.workerPay} $ = ${n0(RT.income + 50 * RT.workerPay)} $/s. Krasny hat Turmstufe ${K.oilMax} von Anfang an; die anderen dürfen höchstens Stufe 6 bauen (${n0(RT.oilCost.slice(0, 6).reduce((a, b) => a + b, 0))} $), und ihr Öl bringt nur ${RT.oilPrice} $ je Stück.</p>
<h2>Hebel</h2><table><tr><th>Verkaufsfaktor Öl</th><th>Einkommen netto, 50 Arbeiter, 20 Fahrzeuge ($/s)</th><th>Faktor zu Aegis/Freedom</th></tr>${whatif}</table><p class="note">Rechnung aus den Konstanten für den Zustand nach etwa 30 Minuten (gemessen: ${n0(by.krasny.net[2])} $/s, etwas darunter, weil das Öl in Abständen verkauft wird).</p>
<h2 class="pb">4. Kartell: Grundeinkommen, Kartellboss, Schutzgeld</h2>
<table><tr><th>Baustein</th><th>$/s</th></tr>${cartelRows.map(([a, v]) => `<tr><td>${a}</td><td>${n0(v)}</td></tr>`).join("")}</table>
<ul><li>Erpresser zahlen nur, solange sie in der Zone eines <b>eigenen</b> Hauses stehen (Haus muss erobert sein). Die Karte hat ${96} Haus-Komplexe. Wie viele Erpresser tatsächlich kassieren, hängt von der Stadtkontrolle ab und ist <b>nicht simuliert</b>.</li>
<li>Die Zeilen sind Berechnungen, keine Messungen. Bei etwa 60 Erpressern mit Erpresserring liegt das Kartell auf dem Niveau von Aegis und Freedom (${n0(ref(2))} $/s); mit weniger Erpressern liegt es darunter, mit mehr darüber.</li>
<li>Offen: ein Match-Test mit Hausbesitz, der die tatsächliche Zahl kassierender Erpresser misst.</li></ul>
<h2>5. Grenzen der Prüfung</h2><ul><li>Es wird die Wirtschaft allein gemessen, nicht die Stärke im Gefecht. Hohes Einkommen heißt nicht automatisch Sieg.</li><li>Der Flottenverbrauch ist eine Annahme; die Standard-Eröffnung ist einfach (keine Forschung, kein Einheitenkauf).</li><li>Aurora ist nicht spielbar und nicht enthalten. Kartell: siehe Abschnitt 4. Der Mittelbonus (+${RT.bonus * 100} % Einkommen beim Halten der Mitte) ist nicht modelliert.</li></ul>
<h2>6. Entscheidung</h2><p>Soll Krasny Vektor beim Einkommen auf Niveau der anderen (Hebel oben), bewusst stärker bleiben (dann bräuchte es einen Gegenpol, etwa teurere Fahrzeuge oder höheren Ölverbrauch), oder soll zuerst ein Gefechts-Test klären, wie viel das Einkommen wirklich bringt?</p>
</div></body></html>`
mkdirSync(new URL("../docs/balance/", import.meta.url), { recursive: true })
writeFileSync(new URL("../docs/balance/balance-krasny-kurz.html", import.meta.url), short)
writeFileSync(new URL("../docs/balance/balance-pruefbericht.html", import.meta.url), long)
console.log("ok", rows.map((r) => r.f + ":" + r.net.map(Math.round)).join(" "))
