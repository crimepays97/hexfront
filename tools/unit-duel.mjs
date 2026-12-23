// Karten-Duell: jede Einheitenkarte gegen jede andere mit GLEICHEM Geldwert im echten Kampf-Simulator (ohne Bot, ohne Taktik).
// Misst Preis-Leistung je Karte unabhaengig von Bot-Strategie. Aufruf: node tools/unit-duel.mjs [budget=1500000]  ->  docs/balance/data/" + (process.env.EFF ? "duelle-eff.json" : (process.env.OUTNAME ?? "duelle") + ".json") + "
// Ablauf: beide Seiten bestellen N Einheiten (Geldwert gleich, hoechstens 30 Plaetze), ohne vorplatzierte MG-Nester, eine Welle, dann Kampf bis eine Seite keine Einheit mehr hat (hoechstens 150 s).
// Ergebnis je Duell: Rest-Anteil (Summe Leben/Maximalleben der Ueberlebenden geteilt durch Startzahl) je Seite; Kante = Rest X minus Rest Y.
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads"
import { cpus } from "node:os"
import { mkdirSync, writeFileSync } from "node:fs"
import { createRt, rtAdvance, rtApply, maxQueueOf } from "../public/rt.js"
import { UNIT_CARDS, UNIT_FACTION, unitPrice, unitChips, placesOf, unitOpen } from "../public/rt-cards.js"
import { UNITS, statsOf } from "../public/sim.js"

export const SKIP = new Set(["erp", "smu", "bos", "rek", "rad", "med"]) // keine Kampfkarten (Erpresser, Schmuggler, Boss, Rekrut, Aurora, Sanitaeter)
export const CARDS = UNIT_CARDS.filter((k) => !SKIP.has(k))
export const facOf = (k) => UNIT_FACTION[k] ?? "aegis"
export const MULT = {} // nur fuer Tweak-Rechnungen: Preisfaktor je Karte (aendert nichts im Spiel)
// Gesamtkosten (Umgebungsvariable EFF=1): Karte + Oelturm-Infrastruktur fuer den Dauerverbrauch (OIL_INFRA Dollar je Oel/s, aus den Turmkosten Stufe 5: 1,57 Mio je 30 Oel/s) + Chips zu 100 Dollar
// nur Rechnung (Umgebungsvariablen, gelten fuer den ganzen Prozess): AKMUL = Schaden des Sturmsoldaten, HELIHP = Leben von DIY-Helikopter und Vostok-7
if (process.env.AKMUL) statsOf("sol", "ak").d *= Number(process.env.AKMUL)
if (process.env.HELIHP) for (const k of ["dhe", "vos"]) UNITS[k].hp *= Number(process.env.HELIHP)
export const OIL_INFRA = 52000
export const EFFBASE = {}
if (process.env.EFF) for (const k of CARDS) { const f = facOf(k), p0 = unitPrice(k, f, {}); EFFBASE[k] = (p0 + (UNITS[k]?.fuel ?? 0) * OIL_INFRA + unitChips(k, f, {}) * 100) / p0 }
Object.assign(MULT, EFFBASE)
export const priceOf = (k) => unitPrice(k, facOf(k), {}) * (MULT[k] ?? 1)

/** Anzahl Einheiten je Karte bei gleichem Geldwert: so viele wie in `budget` passen, hoechstens 30 Plaetze, mindestens 1. */
export function countFor(k, budget) { return Math.max(1, Math.min(Math.floor(budget / priceOf(k)), Math.floor(30 / placesOf(k)))) }

export function duel(kx, ky, budget, seed = 1, swap = false, lane = 2532) {
  if (swap) { const r = duel(ky, kx, budget, seed, false, lane); return r.err ? r : { ...r, n: [...r.n].reverse(), rest: [...r.rest].reverse() } }
  const fx = facOf(kx), fy = facOf(ky), b = createRt(seed, { factions: [fx, fy], city: !!process.env.CITY })
  if (process.env.FRANGE !== undefined) for (const t of [0, 1]) if (b.factions[t] === "freedom") b.fac[t].range = Number(process.env.FRANGE) // nur Rechnung: Zuschlag auf die Grundreichweite der Freedom-Rebellen (im Spiel 0, seit V627)
  if (!process.env.KEEPNEST) b.units = b.units.filter((u) => !u.card?.startsWith?.("mg") && u.t !== "mgx")
  b.research = b.research.map((r) => ({ ...r, junta: true })) // Kartell-Fahrzeuge der Stufe III brauchen Narco-Junta
  b.money = [1e12, 1e12]; b.oil = [1e7, 1e7]; b.chips = [1e7, 1e7]; b.scrap = [1e7, 1e7]
  // gleicher Geldwert: die Seite mit der kleineren Stueckzahl bestimmt die Ausgaben
  const nx = countFor(kx, budget), ny = countFor(ky, budget), spend = Math.min(nx * priceOf(kx), ny * priceOf(ky))
  const n = [Math.max(1, Math.min(nx, Math.round(spend / priceOf(kx)))), Math.max(1, Math.min(ny, Math.round(spend / priceOf(ky))))]
  const keys = [kx, ky]
  if (lane !== 2532) for (const t of [0, 1]) rtApply(b, t, { type: "spawn", y: lane })
  for (const t of [0, 1]) for (let i = 0; i < n[t]; i++) { const e = rtApply(b, t, { type: "queue", key: keys[t], d: 1 }); if (e) return { err: e + ":" + keys[t] } }
  let spawned = false
  const alive = (t) => b.units.filter((u) => u.team === t && !u.dead && !u.home && u.card === keys[t])
  for (let tick = 0; tick < 60 * 190 && !b.over; tick += 30) {
    rtAdvance(b, b.tick + 30)
    if (!spawned && b.units.some((u) => u.card === keys[0]) && b.units.some((u) => u.card === keys[1])) { spawned = true; b.queue = [{}, {}] }
    if (spawned && (alive(0).length === 0 || alive(1).length === 0)) break
  }
  const rest = [0, 1].map((t) => b.units.filter((u) => u.team === t && !u.dead && u.card === keys[t]).reduce((a, u) => a + Math.max(0, u.hp) / (u.mh || u.hp || 1), 0) / n[t])
  return { n, spend, rest, secs: b.tick / 60 }
}

if (!isMainThread && workerData?.tool === "unit") parentPort.on("message", (j) => { for (const k of Object.keys(MULT)) delete MULT[k]; Object.assign(MULT, EFFBASE, j.mult ?? {}); parentPort.postMessage({ id: j.id, r: duel(j.kx, j.ky, j.budget, j.seed, j.swap) }) })
else if (isMainThread && process.argv[1]?.endsWith("unit-duel.mjs")) {
  const arg = process.argv[2]
  if (arg && !/^[\d,]+$/.test(arg)) { console.log(JSON.stringify(duel(arg, process.argv[3], +(process.argv[4] ?? 1500000)))); process.exit(0) }
  const budgets = (arg ?? "250000,500000,750000,1000000,1500000,2000000,3000000,4500000").split(",").map(Number), jobs = []
  for (const budget of budgets) for (let i = 0; i < CARDS.length; i++) for (let j = i; j < CARDS.length; j++) for (const swap of [false, true]) jobs.push({ id: jobs.length, kx: CARDS[i], ky: CARDS[j], budget, seed: 1, swap })
  const ws = Array.from({ length: Math.max(2, cpus().length - 1) }, () => new Worker(new URL(import.meta.url), { workerData: { tool: "unit" } })), out = new Array(jobs.length)
  let next = 0, done = 0
  const t0 = Date.now()
  await new Promise((res) => { const feed = (w) => { if (next < jobs.length) w.postMessage(jobs[next++]) }; for (const w of ws) { w.on("message", (m) => { out[m.id] = m.r; if (++done % 50 === 0) console.log(done + "/" + jobs.length, Math.round((Date.now() - t0) / 1000) + "s"); done === jobs.length ? res() : feed(w) }); feed(w) } })
  ws.forEach((w) => w.terminate())
  mkdirSync(new URL("../docs/balance/data/", import.meta.url), { recursive: true })
  writeFileSync(new URL("../docs/balance/data/" + (process.env.EFF ? "duelle-eff.json" : (process.env.OUTNAME ?? "duelle") + ".json") + "", import.meta.url), JSON.stringify({ budgets, cards: CARDS.map((k) => ({ key: k, fac: facOf(k), price: priceOf(k), places: placesOf(k) })), cols: "x,y,swap,budget,restX,restY,nX,nY,secs", rows: jobs.map((j, i) => out[i].err ? [j.kx, j.ky, +j.swap, j.budget, null, null, null, null, out[i].err] : [j.kx, j.ky, +j.swap, j.budget, +out[i].rest[0].toFixed(3), +out[i].rest[1].toFixed(3), out[i].n[0], out[i].n[1], +out[i].secs.toFixed(1)]), seconds: (Date.now() - t0) / 1000 }))
  console.log("fertig", Math.round((Date.now() - t0) / 1000), "s", jobs.length, "Duelle")
}
