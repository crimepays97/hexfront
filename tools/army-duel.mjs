// Fraktions-Armeen mit gleichem Geldwert im echten Kampf-Simulator. Aufruf: node tools/army-duel.mjs [budget=3000000]  ->  docs/balance/data/armeen.json
// Mixe je Fraktion (Geldanteile gleich verteilt auf die Karten): billig (Stufe I, 1 Platz), voll (alle Kampfkarten), schwer (Karten ab 3 Plaetzen).
// Beide Seiten bekommen denselben Geldwert (die durch 30 Plaetze begrenzte Seite bestimmt ihn). Sitze getauscht.
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads"
import { cpus } from "node:os"
import { mkdirSync, writeFileSync } from "node:fs"
import { createRt, rtAdvance, rtApply } from "../public/rt.js"
import { placesOf } from "../public/rt-cards.js"
import { statsOf } from "../public/sim.js"
import { CARDS, facOf, priceOf, MULT, EFFBASE } from "./unit-duel.mjs"

// nur Rechnung (Umgebungsvariable GMUL): Schaden der Guerillero-Linie (gue, gur) vervielfachen; gilt fuer den ganzen Prozess
if (process.env.GMUL) for (const k of ["gue", "gur"]) statsOf("sol", k).d *= Number(process.env.GMUL)
export const OPT = { fr: process.env.FRANGE !== undefined ? Number(process.env.FRANGE) : undefined } // nur fuer Rechnungen: Zuschlag auf die Grundreichweite der Freedom-Fraktion (im Spiel 0, seit V627; aendert nichts im Spiel)
export const FACS = ["aegis", "cartel", "krasny", "freedom"]
export const MIX = { billig: (k) => placesOf(k) === 1, voll: () => true, schwer: (k) => placesOf(k) >= 3 }
const cardsOf = (f, mix) => CARDS.filter((k) => facOf(k) === f && MIX[mix](k))

/** Armee aus einem Mix: reihum je Karte eine Einheit, solange Geld und 30 Plaetze reichen. Ergebnis { key: n }. */
export function build(f, mix, budget) {
  const ks = cardsOf(f, mix), army = {}; let left = budget, places = 30, any = true
  while (any) { any = false; for (const k of ks) if (priceOf(k) <= left && placesOf(k) <= places) { army[k] = (army[k] ?? 0) + 1; left -= priceOf(k); places -= placesOf(k); any = true } }
  return army
}
const spendOf = (a) => Object.entries(a).reduce((s, [k, n]) => s + priceOf(k) * n, 0)

export function fight(fx, mx, fy, my, budget, seed = 1, swap = false) {
  if (swap) { const r = fight(fy, my, fx, mx, budget, seed, false); return { ...r, rest: [...r.rest].reverse(), spend: r.spend } }
  let ax = build(fx, mx, budget), ay = build(fy, my, budget)
  const s = Math.min(spendOf(ax), spendOf(ay)); ax = build(fx, mx, s); ay = build(fy, my, s)
  const b = createRt(seed, { factions: [fx, fy], city: !!process.env.CITY }), arm = [ax, ay]
  if (!process.env.KEEPNEST) b.units = b.units.filter((u) => u.t !== "mgx" && !u.card?.startsWith?.("mg"))
  b.research = b.research.map((r) => ({ ...r, junta: true })); b.money = [1e12, 1e12]; b.oil = [1e7, 1e7]; b.chips = [1e7, 1e7]; b.scrap = [1e7, 1e7]
  for (const t of [0, 1]) for (const [k, n] of Object.entries(arm[t])) for (let i = 0; i < n; i++) { const e = rtApply(b, t, { type: "queue", key: k, d: 1 }); if (e) return { err: e + ":" + k } }
  if (OPT.fr !== undefined) for (const t of [0, 1]) if (b.factions[t] === "freedom") b.fac[t].range = OPT.fr
  const mine = (u, t) => u.team === t && arm[t][u.card] !== undefined
  let spawned = false
  const alive = (t) => b.units.filter((u) => mine(u, t) && !u.dead && !u.home)
  for (let tick = 0; tick < 60 * 230; tick += 30) {
    rtAdvance(b, b.tick + 30)
    if (!spawned && [0, 1].every((t) => b.units.some((u) => mine(u, t)))) { spawned = true; b.queue = [{}, {}] }
    if (spawned && (alive(0).length === 0 || alive(1).length === 0)) break
  }
  const val = (t) => b.units.filter((u) => mine(u, t) && !u.dead).reduce((a, u) => a + (Math.max(0, u.hp) / (u.mh || u.hp || 1)) * priceOf(u.card), 0) / s
  return { rest: [val(0), val(1)], spend: s, armies: arm, secs: b.tick / 60 }
}

if (!isMainThread && workerData?.tool === "army") parentPort.on("message", (j) => { for (const k of Object.keys(MULT)) delete MULT[k]; Object.assign(MULT, EFFBASE, j.mult ?? {}); if (j.fr !== undefined) OPT.fr = j.fr; parentPort.postMessage({ id: j.id, r: fight(j.fx, j.mx, j.fy, j.my, j.budget, j.seed, j.swap) }) })
else if (isMainThread && process.argv[1]?.endsWith("army-duel.mjs")) {
  const budgets = (process.argv[2] ?? "1000000,2000000,3000000,6000000").split(",").map(Number), jobs = []
  for (const budget of budgets) for (const fx of FACS) for (const mx of Object.keys(MIX)) for (const fy of FACS) for (const my of Object.keys(MIX)) for (const swap of [false, true]) if (fx < fy || (fx === fy && mx <= my)) jobs.push({ id: jobs.length, fx, mx, fy, my, budget, seed: 1, swap })
  const ws = Array.from({ length: Math.max(2, cpus().length - 1) }, () => new Worker(new URL(import.meta.url), { workerData: { tool: "army" } })), out = new Array(jobs.length)
  let next = 0, done = 0
  const t0 = Date.now()
  await new Promise((res) => { const feed = (w) => { if (next < jobs.length) w.postMessage(jobs[next++]) }; for (const w of ws) { w.on("message", (m) => { out[m.id] = m.r; if (++done % 20 === 0) console.log(done + "/" + jobs.length); done === jobs.length ? res() : feed(w) }); feed(w) } })
  ws.forEach((w) => w.terminate())
  mkdirSync(new URL("../docs/balance/data/", import.meta.url), { recursive: true })
  writeFileSync(new URL("../docs/balance/data/" + (process.env.OUTNAME ?? "armeen") + ".json", import.meta.url), JSON.stringify({ budgets, duels: jobs.map((j, i) => ({ fx: j.fx, mx: j.mx, fy: j.fy, my: j.my, swap: j.swap, budget: j.budget, ...out[i] })), seconds: (Date.now() - t0) / 1000 }))
  console.log("fertig", Math.round((Date.now() - t0) / 1000), "s", jobs.length, "Kämpfe")
}
