// Schneller Balance-Check (docs/regeln/balance.md): Einkommen je Fraktion nach 5, 15 und 30 Minuten, ohne Grafik, feste Saat.
// Aufruf: node tools/balance-check.mjs
// Messmodell (bewusst einfach, es misst die Wirtschaft, nicht das Gefecht): jede Fraktion allein auf der Karte, kein Gegner, kein Bot.
// Standard-Eroeffnung: alle 5 Sekunden Oelturm-Stufe (nur wer einen Turm hat) und einen Arbeiter kaufen, solange Geld und Platz reichen.
// Nicht erfasst: Haeuser und Schutzgeld (Kartell lebt davon), Forschung, Einheitenkauf, Oelverbrauch durch Fahrzeuge (das Oel wird hier immer ganz verkauft). Auffaelligkeit ist ein Befund fuer den Auftraggeber, kein Fehler.
import { createRt, RT, rtAdvance, rtApply } from "../public/rt.js"
import { PLAYABLE_IDS } from "../public/factions.js"

const WINDOWS = [5, 15, 30], SEED = 1, THRESH = 1.5
const earned = (b) => b.st.income[0] + b.st.oilSales[0]
export function measure(faction) {
  const b = createRt(SEED, { factions: [faction, faction] })
  const cum = []
  let tick = RT.ticks
  for (const m of WINDOWS) {
    const end = RT.ticks + m * 3600
    for (; tick < end; tick += 300) { rtAdvance(b, tick); rtApply(b, 0, { type: "upgrade" }); rtApply(b, 0, { type: "worker" }); rtApply(b, 0, { type: "sell", n: 1_000_000 }) }
    rtAdvance(b, end); tick = end
    cum.push(earned(b))
  }
  const per = cum.map((c, i) => (c - (i ? cum[i - 1] : 0)) / (WINDOWS[i] - (i ? WINDOWS[i - 1] : 0)) / 60) // $/s je Fenster
  return { workers: b.workers[0], per }
}
export function table() {
  const rows = PLAYABLE_IDS.map((f) => ({ f, ...measure(f) }))
  const med = WINDOWS.map((_, i) => { const v = rows.map((r) => r.per[i]).sort((a, b) => a - b); return v[Math.floor(v.length / 2)] })
  const lines = ["| Fraktion | Arbeiter | $/s 0-5 min | $/s 5-15 min | $/s 15-30 min | Auffällig (Faktor zum Median, Schwelle " + THRESH + ") |", "|---|---|---|---|---|---|"]
  for (const r of rows) {
    const flags = r.per.map((v, i) => { const q = v / med[i]; return q > THRESH || q < 1 / THRESH ? `${WINDOWS[i]} min: ×${q.toFixed(2)}` : null }).filter(Boolean)
    lines.push(`| ${r.f} | ${r.workers} | ${r.per.map((v) => Math.round(v)).join(" | ")} | ${flags.join("; ") || "–"} |`)
  }
  return lines.join("\n")
}
if (process.argv[1] && process.argv[1].endsWith("balance-check.mjs")) console.log(table())
