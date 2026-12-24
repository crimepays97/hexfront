// Schneller Balance-Check (docs/regeln/balance.md): Einkommen je Fraktion nach 5, 15 und 30 Minuten, ohne Grafik, feste Saat.
// Aufruf: node tools/balance-check.mjs
// Messmodell (bewusst einfach, es misst die Wirtschaft, nicht das Gefecht): jede Fraktion allein auf der Karte, kein Gegner, kein Bot.
// Standard-Eroeffnung: alle 5 Sekunden Oelturm-Stufe (nur wer einen Turm hat) und einen Arbeiter kaufen, solange Geld und Platz reichen.
// Nicht erfasst: Haeuser und Schutzgeld (Kartell lebt davon), Forschung, Einheitenkauf, die tatsaechliche Flotte (der Oelverbrauch ist ein fester Abzug, Annahme FLEET_OIL). Auffaelligkeit ist ein Befund fuer den Auftraggeber, kein Fehler.
import { createRt, oilPriceOf, RT, rtAdvance, rtApply } from "../public/rt.js"
import { PLAYABLE_IDS } from "../public/factions.js"

export const WINDOWS = [5, 15, 30]; const SEED = 1, THRESH = 1.5
export const FLEET_OIL = [0, 15, 30] // Öl/s, das die Flotte je Fenster verbrennt: 0, 10 und 20 Fahrzeuge zu je 1,5 (fuel in sim.js: Panzer 1 bis 1,5, Walze 2,5); verbrannt wird, was sonst verkauft würde
const earned = (b) => b.st.income[0] + b.st.oilSales[0]
// Spielweisen (von-bis): wie gut ein Spieler seine Wirtschaft ausbaut. Die Grenzen sind Annahmen, keine Messung von Spielern.
export const POLICIES = {
  niedrig: { label: "wenig ausgebaut", workerCap: 20, oilCap: 3, research: [] },
  mittel: { label: "solide", workerCap: 35, oilCap: 5, research: ["gazprom"] },
  hoch: { label: "voll ausgebaut + Wirtschafts-Forschung", workerCap: 50, oilCap: 7, research: ["opec", "gazprom"] },
}
export function measure(faction, policy = POLICIES.hoch) {
  const b = createRt(SEED, { factions: [faction, faction] })
  const cum = []
  let tick = RT.ticks
  for (const m of WINDOWS) {
    const end = RT.ticks + m * 3600
    for (; tick < end; tick += 300) { rtAdvance(b, tick); if (b.oilLv[0] < policy.oilCap) rtApply(b, 0, { type: "upgrade" }); if (b.workers[0] < policy.workerCap) rtApply(b, 0, { type: "worker" }); for (const k of policy.research) if (!b.research[0][k] && !b.study[0][k]) rtApply(b, 0, { type: "research", key: k }); rtApply(b, 0, { type: "sell", n: 1_000_000 }) }
    rtAdvance(b, end); tick = end
    cum.push(earned(b))
  }
  const per = cum.map((c, i) => (c - (i ? cum[i - 1] : 0)) / (WINDOWS[i] - (i ? WINDOWS[i - 1] : 0)) / 60) // $/s je Fenster
  const oilShare = b.st.oilSales[0] / Math.max(1, earned(b)) // nur wer hauptsächlich vom Ölverkauf lebt, verliert durch verbranntes Öl Einkommen
  const net = per.map((v, i) => (oilShare > 0.5 ? v - FLEET_OIL[i] * oilPriceOf(b, 0) : v))
  return { workers: b.workers[0], per, net }
}
export function table() {
  const rows = PLAYABLE_IDS.map((f) => ({ f, ...measure(f) }))
  const med = WINDOWS.map((_, i) => { const v = rows.map((r) => r.net[i]).sort((a, b) => a - b); return v[Math.floor(v.length / 2)] })
  const lines = ["| Fraktion | Arbeiter | $/s 0-5 min | $/s 5-15 min | $/s 15-30 min | netto nach Ölverbrauch (" + FLEET_OIL.join("/") + " Öl/s) 0-5 / 5-15 / 15-30 | Auffällig (netto, Faktor zum Median, Schwelle " + THRESH + ") |", "|---|---|---|---|---|---|---|"]
  for (const r of rows) {
    const flags = r.net.map((v, i) => { const q = v / med[i]; return q > THRESH || q < 1 / THRESH ? `${WINDOWS[i]} min: ×${q.toFixed(2)}` : null }).filter(Boolean)
    lines.push(`| ${r.f} | ${r.workers} | ${r.per.map((v) => Math.round(v)).join(" | ")} | ${r.net.map((v) => Math.round(v)).join(" / ")} | ${flags.join("; ") || "–"} |`)
  }
  return lines.join("\n")
}
if (process.argv[1] && process.argv[1].endsWith("balance-check.mjs")) console.log(table())
