// Preis-Tweaks fuer Ausreisser-Karten: sucht je Karte den Preisfaktor, bei dem ihre mittlere Duell-Kante gegen alle anderen Karten nahe 0 liegt.
// Aufruf: node tools/balance-tweaks.mjs ak,gue,...   ->  docs/balance/data/tweaks.json   (nur Rechnung, kein Spielwert wird geaendert)
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads"
import { cpus } from "node:os"
import { mkdirSync, writeFileSync } from "node:fs"
import { CARDS, priceOf, MULT } from "./unit-duel.mjs"

if (isMainThread) {
  const targets = (process.argv[2] ?? "").split(",").filter(Boolean), mults = [0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.15, 1.3, 1.5, 1.75, 2, 2.5], budgets = [1000000, 2000000, 3000000], jobs = []
  for (const k of targets) for (const m of mults) for (const o of CARDS) if (o !== k) for (const b of budgets) for (const swap of [false, true]) jobs.push({ id: jobs.length, kx: k, ky: o, budget: b, seed: 1, swap, mult: { [k]: m }, meta: [k, m] })
  const ws = Array.from({ length: Math.max(2, cpus().length - 1) }, () => new Worker(new URL("./unit-duel.mjs", import.meta.url), { workerData: { tool: "unit" } })), out = new Array(jobs.length)
  let next = 0, done = 0
  const t0 = Date.now()
  await new Promise((res) => { const feed = (w) => { if (next < jobs.length) w.postMessage(jobs[next++]) }; for (const w of ws) { w.on("message", (m) => { out[m.id] = m.r; if (++done % 2000 === 0) console.log(done + "/" + jobs.length); done === jobs.length ? res() : feed(w) }); feed(w) } })
  ws.forEach((w) => w.terminate())
  const sum = {}
  jobs.forEach((j, i) => { const r = out[i]; if (r.err) return; const e = r.rest[0] - r.rest[1]; const key = j.meta[0] + "|" + j.meta[1]; (sum[key] ??= []).push(e) })
  const rows = targets.map((k) => { const sc = mults.map((m) => { const v = sum[k + "|" + m]; return [m, v.reduce((a, b) => a + b, 0) / v.length] }), best = sc.reduce((a, b) => (Math.abs(b[1]) < Math.abs(a[1]) ? b : a)); return { k, price: priceOf(k), mult: best[0], before: sc.find(([m]) => m === 1)[1], after: best[1], curve: sc } })
  mkdirSync(new URL("../docs/balance/data/", import.meta.url), { recursive: true })
  writeFileSync(new URL("../docs/balance/data/tweaks.json", import.meta.url), JSON.stringify({ n: jobs.length, rows, seconds: (Date.now() - t0) / 1000 }))
  console.log("fertig", Math.round((Date.now() - t0) / 1000), "s", jobs.length, "Duelle")
}
