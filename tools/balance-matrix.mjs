// Probespiele Bot gegen Bot im echten Spiel, parallel auf Worker-Threads. Aufruf: node tools/balance-matrix.mjs [spiele=8]
// Messung A: jede Fraktion gegen jede andere, gleiche Bot-Stufe (medium, hard, veryhard), Sitze getauscht.
// Messung B: Kompetenz-Leiter: jede Fraktion in Stufe easy/medium/hard/veryhard gegen Aegis hard (wie schnell wird schwaches Spiel bestraft).
// Ergebnis: docs/balance/data/matrix.json. Grenze: der Bot spielt keine Schutzgeld-Erpresser, keine Tunnel und keine Forschung gezielt.
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads"
import { cpus } from "node:os"
import { mkdirSync, writeFileSync } from "node:fs"
import { playMatch } from "./balance-match.mjs"

if (!isMainThread) {
  parentPort.on("message", (j) => parentPort.postMessage({ id: j.id, r: playMatch(j.f0, j.l0, j.f1, j.l1, j.seed, 30, true) }))
} else {
  const G = +(process.argv[2] ?? 8), F = ["aegis", "cartel", "krasny", "freedom"], jobs = []
  const add = (tag, f0, l0, f1, l1) => { for (let i = 0; i < G; i++) { const sw = i % 2; jobs.push(sw ? { tag, f0: f1, l0: l1, f1: f0, l1: l0, seed: 100 + (i >> 1), sw, a: [f0, l0], b: [f1, l1] } : { tag, f0, l0, f1, l1, seed: 100 + (i >> 1), sw, a: [f0, l0], b: [f1, l1] }) } }
  for (const L of ["medium", "hard"]) for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) add("A", F[i], L, F[j], L)
  for (const f of F) for (const L of ["easy", "medium", "hard", "veryhard"]) add("B", f, L, "aegis", "hard")
  jobs.forEach((j, id) => (j.id = id))
  const n = Math.max(2, cpus().length - 1), ws = Array.from({ length: n }, () => new Worker(new URL(import.meta.url))), out = new Array(jobs.length)
  let next = 0, done = 0
  const t0 = Date.now()
  await new Promise((res) => { const feed = (w) => { if (next < jobs.length) w.postMessage(jobs[next++]) }
    for (const w of ws) { w.on("message", (m) => { out[m.id] = m.r; if (++done % 20 === 0) console.log(done + "/" + jobs.length, Math.round((Date.now() - t0) / 1000) + "s"); done === jobs.length ? res() : feed(w) }); feed(w) } })
  ws.forEach((w) => w.terminate())
  const rows = jobs.map((j, i) => { const r = out[i]; const aWon = r.win === null ? 0.5 : (r.win === 0) === !j.sw ? 1 : 0; return { tag: j.tag, a: j.a, b: j.b, seed: j.seed, aScore: aWon, secs: r.secs, time: r.time, townA: j.sw ? r.town[1] : r.town[0], townB: j.sw ? r.town[0] : r.town[1], snap: r.snap.map((x) => ({ min: x.min, earn: j.sw ? [x.earn[1], x.earn[0]] : x.earn, units: j.sw ? [x.units[1], x.units[0]] : x.units, houses: j.sw ? [x.houses[1], x.houses[0]] : x.houses, town: j.sw ? [x.town[1], x.town[0]] : x.town })) } })
  mkdirSync(new URL("../docs/balance/data/", import.meta.url), { recursive: true })
  writeFileSync(new URL("../docs/balance/data/matrix.json", import.meta.url), JSON.stringify({ gamesPerCell: G, seconds: (Date.now() - t0) / 1000, rows }))
  console.log("fertig in", Math.round((Date.now() - t0) / 1000), "s,", rows.length, "Spiele")
}
