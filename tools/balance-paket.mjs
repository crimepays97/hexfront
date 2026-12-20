// Wirkung eines Preis-Pakets auf Karten und Fraktionen (Vorher/Nachher), nur Rechnung. Aufruf: node tools/balance-paket.mjs  ->  docs/balance/data/paket.json
// Paket (Preisfaktoren je Karte) steht unten; vorher = gleiche Messung ohne Faktoren. Karten: 3 Budgets, beide Sitze; Armeen: 3 Budgets.
import { Worker, isMainThread } from "node:worker_threads"
import { cpus } from "node:os"
import { mkdirSync, writeFileSync } from "node:fs"
import { CARDS } from "./unit-duel.mjs"
import { FACS, MIX } from "./army-duel.mjs"

export const PAKET = { gue: 2, gur: 2, pkr: 2, dhe: 2, mol: 0.5, eli: 0.5, flame: 0.5, bab: 0.5, vos: 1.75, sic: 0.5, ...JSON.parse(process.env.EXTRA ?? "{}") } // EXTRA: weitere Preisfaktoren; NAME: Ausgabe paket-<NAME>.json; nur die Seite "nachher" (SETS=nachher)
if (isMainThread) {
  const cb = [1000000, 2000000, 3000000], ab = [2000000, 3000000, 6000000], jobs = []
  for (const set of process.env.SETS ? process.env.SETS.split(",") : ["vorher", "nachher"]) {
    const mult = set === "nachher" ? PAKET : {}
    for (const b of cb) for (let i = 0; i < CARDS.length; i++) for (let j = i; j < CARDS.length; j++) for (const swap of [false, true]) jobs.push({ tool: "unit", set, kind: "card", kx: CARDS[i], ky: CARDS[j], budget: b, seed: 1, swap, mult })
    for (const b of ab) for (const fx of FACS) for (const mx of Object.keys(MIX)) for (const fy of FACS) for (const my of Object.keys(MIX)) for (const swap of [false, true]) if (fx < fy || (fx === fy && mx <= my)) jobs.push({ tool: "army", set, kind: "army", fx, mx, fy, my, budget: b, seed: 1, swap, mult })
  }
  jobs.forEach((j, i) => (j.id = i))
  const n = Math.max(2, cpus().length - 1), mk = (t) => new Worker(new URL(t === "unit" ? "./unit-duel.mjs" : "./army-duel.mjs", import.meta.url), { workerData: { tool: t } })
  const pools = { unit: Array.from({ length: Math.ceil(n * 0.6) }, () => mk("unit")), army: Array.from({ length: Math.max(1, Math.floor(n * 0.4)) }, () => mk("army")) }
  const out = new Array(jobs.length), queues = { unit: jobs.filter((j) => j.tool === "unit"), army: jobs.filter((j) => j.tool === "army") }
  let done = 0
  const t0 = Date.now()
  await new Promise((res) => {
    for (const t of ["unit", "army"]) { let nx = 0; const q = queues[t]; const feed = (w) => { if (nx < q.length) w.postMessage(q[nx++]) }
      for (const w of pools[t]) { w.on("message", (m) => { out[m.id] = m.r; if (++done % 1000 === 0) console.log(done + "/" + jobs.length); done === jobs.length ? res() : feed(w) }); feed(w) } }
  })
  for (const t in pools) pools[t].forEach((w) => w.terminate())
  mkdirSync(new URL("../docs/balance/data/", import.meta.url), { recursive: true })
  writeFileSync(new URL("../docs/balance/data/paket" + (process.env.NAME ? "-" + process.env.NAME : "") + ".json", import.meta.url), JSON.stringify({ paket: PAKET, cardBudgets: cb, armyBudgets: ab, n: jobs.length, seconds: (Date.now() - t0) / 1000, cards: jobs.filter((j) => j.kind === "card").map((j) => [j.set, j.kx, j.ky, j.budget, +j.swap, out[j.id].err ? null : +out[j.id].rest[0].toFixed(3), out[j.id].err ? null : +out[j.id].rest[1].toFixed(3)]), armies: jobs.filter((j) => j.kind === "army").map((j) => [j.set, j.fx + ":" + j.mx, j.fy + ":" + j.my, j.budget, +j.swap, out[j.id].err ? null : +out[j.id].rest[0].toFixed(3), out[j.id].err ? null : +out[j.id].rest[1].toFixed(3)]) }))
  console.log("fertig", Math.round((Date.now() - t0) / 1000), "s", jobs.length, "Kämpfe")
}
