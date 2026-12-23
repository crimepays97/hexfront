// HISTORISCH (vor V627): seit der Bonus in den Grundwerten steckt, sind die Werte unten ein Zuschlag obendrauf.
// Freedom-Reichweitenbonus 100 / 50 / 0 und Schaden der Guerillero-Linie x1 / 0,75 / 0,5 im Armee-Kampf (nur Rechnung). Aufruf: node tools/balance-range.mjs  ->  docs/balance/data/reichweite.json
import { Worker, isMainThread } from "node:worker_threads"
import { cpus } from "node:os"
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs"
import { FACS, MIX } from "./army-duel.mjs"

if (isMainThread) {
  const jobs = []
  const GM = Number(process.env.GMUL ?? 1)
  for (const fr of GM === 1 ? [100, 50, 0] : [100, 50]) for (const gmul of [GM]) for (const budget of [2000000, 3000000, 6000000]) for (const mx of Object.keys(MIX)) for (const fy of FACS) if (fy !== "freedom") for (const my of Object.keys(MIX)) for (const swap of [false, true]) jobs.push({ id: jobs.length, tool: "army", fr, gmul, fx: "freedom", mx, fy, my, budget, seed: 1, swap })
  const ws = Array.from({ length: Math.max(2, cpus().length - 1) }, () => new Worker(new URL("./army-duel.mjs", import.meta.url), { workerData: { tool: "army" } })), out = new Array(jobs.length)
  let next = 0, done = 0
  const t0 = Date.now()
  await new Promise((res) => { const feed = (w) => { if (next < jobs.length) w.postMessage(jobs[next++]) }; for (const w of ws) { w.on("message", (m) => { out[m.id] = m.r; if (++done % 100 === 0) console.log(done + "/" + jobs.length); done === jobs.length ? res() : feed(w) }); feed(w) } })
  ws.forEach((w) => w.terminate())
  mkdirSync(new URL("../docs/balance/data/", import.meta.url), { recursive: true })
  const f = new URL("../docs/balance/data/reichweite.json", import.meta.url), old = existsSync(f) ? JSON.parse(readFileSync(f, "utf-8")) : { n: 0, rows: [] }
  const mine = jobs.map((j, i) => [j.fr, j.gmul, j.mx, j.fy, j.my, j.budget, +j.swap, out[i].err ? null : +out[i].rest[0].toFixed(3), out[i].err ? null : +out[i].rest[1].toFixed(3)])
  const rows = [...old.rows.filter((r) => r[1] !== GM), ...mine]
  writeFileSync(f, JSON.stringify({ n: rows.length, seconds: (Date.now() - t0) / 1000, rows }))
  console.log("fertig", Math.round((Date.now() - t0) / 1000), "s", jobs.length, "Kämpfe")
}
