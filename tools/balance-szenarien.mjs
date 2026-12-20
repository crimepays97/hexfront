// Szenario-Pruefungen im echten Kampf-Simulator: R2 Luftabwehr-Anteil, R3 Wert einzelner Werte (Reichweite, Tempo, Leben), R4 Oelmangel.
// Aufruf: node tools/balance-szenarien.mjs  ->  docs/balance/data/szenarien.json   (nur Rechnung, keine Spielwerte werden geaendert)
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads"
import { cpus } from "node:os"
import { mkdirSync, writeFileSync } from "node:fs"
import { createRt, rtAdvance, rtApply } from "../public/rt.js"
import { unitPrice, placesOf } from "../public/rt-cards.js"
import { facOf } from "./unit-duel.mjs"

const base = (k) => unitPrice(k, facOf(k), {})

/** Allgemeiner Kampf: armies = [{key:n}, {key:n}], mods = [{hp,range,spd}, ...] (Fraktionswerte der Seite), oil = [{lv,start}|null, ...]. Ergebnis: Rest-Geldwert je Seite (0 bis 1). */
export function fightG({ armies, factions, mods = [{}, {}], oil = [null, null], maxSecs = 230 }) {
  const b = createRt(1, { factions, city: false })
  b.units = b.units.filter((u) => u.t !== "mgx" && !u.card?.startsWith?.("mg"))
  b.research = b.research.map((r) => ({ ...r, junta: true })); b.money = [1e12, 1e12]; b.oil = [1e7, 1e7]; b.chips = [1e7, 1e7]; b.scrap = [1e7, 1e7]
  for (const t of [0, 1]) { const m = mods[t] ?? {}; if (m.hp) b.fac[t].hp *= m.hp; if (m.range) b.fac[t].range += m.range; if (m.spd) b.fac[t].spd *= m.spd; if (oil[t]) { b.oilLv[t] = oil[t].lv; b.oil[t] = oil[t].start ?? 200 } }
  for (const t of [0, 1]) for (const [k, n] of Object.entries(armies[t])) for (let i = 0; i < n; i++) { const e = rtApply(b, t, { type: "queue", key: k, d: 1 }); if (e) return { err: e + ":" + k } }
  const mine = (u, t) => u.team === t && armies[t][u.card] !== undefined
  const worth = (t) => Object.entries(armies[t]).reduce((a, [k, n]) => a + base(k) * n, 0)
  let spawned = false
  const alive = (t) => b.units.filter((u) => mine(u, t) && !u.dead && !u.home)
  for (let tick = 0; tick < 60 * maxSecs; tick += 30) {
    rtAdvance(b, b.tick + 30)
    if (!spawned && [0, 1].every((t) => b.units.some((u) => mine(u, t)))) { spawned = true; b.queue = [{}, {}] }
    if (spawned && (alive(0).length === 0 || alive(1).length === 0)) break
  }
  const val = (t) => b.units.filter((u) => mine(u, t) && !u.dead).reduce((a, u) => a + (Math.max(0, u.hp) / (u.mh || u.hp || 1)) * base(u.card), 0) / worth(t)
  return { rest: [val(0), val(1)], secs: b.tick / 60 }
}
const fitPlaces = (a) => Object.entries(a).reduce((s, [k, n]) => s + placesOf(k) * n, 0) <= 30

const job = (j) => {
  if (j.kind === "aa") return fightG({ armies: j.armies, factions: j.factions })
  if (j.kind === "stat") return fightG({ armies: j.armies, factions: j.factions, mods: j.mods })
  if (j.kind === "oil") return fightG({ armies: j.armies, factions: j.factions, oil: j.oil })
}
if (!isMainThread && workerData?.tool === "szen") parentPort.on("message", (j) => parentPort.postMessage({ id: j.id, r: job(j) }))
else if (isMainThread && process.argv[1]?.endsWith("balance-szenarien.mjs")) {
  const jobs = []
  // R2 Luftabwehr-Anteil: Verteidiger mischt eine Luftabwehr-faehige Karte (AA) mit einer, die keine Luftziele trifft (NO), Geldanteil 0..100 %, gegen Helikopter-Gruppen gleichen Geldwerts
  const HELIS = ["dhe", "vos", "hal", "dro"], DEF = [{ f: "aegis", aa: "ak", no: "gl" }, { f: "aegis", aa: "mini", no: "kol" }, { f: "aegis", aa: "jav", no: "gl" }, { f: "freedom", aa: "gue", no: "mol" }, { f: "krasny", aa: "tgr", no: "snk" }, { f: "cartel", aa: "sic", no: "nar" }]
  for (const B of [1500000, 3000000]) for (const h of HELIS) for (const d of DEF) for (let s = 0; s <= 10; s++) for (const swap of [false, true]) {
    const share = s / 10, nh = Math.max(1, Math.min(Math.floor(30 / placesOf(h)), Math.round(B / base(h)))), nAA = Math.round((share * nh * base(h)) / base(d.aa)), nNO = Math.round(((1 - share) * nh * base(h)) / base(d.no))
    const def = {}; if (nAA) def[d.aa] = nAA; if (nNO) def[d.no] = nNO
    if (!fitPlaces(def) || !Object.keys(def).length) continue
    const heli = { [h]: nh }, ar = swap ? [def, heli] : [heli, def], fa = swap ? [d.f, facOf(h)] : [facOf(h), d.f]
    jobs.push({ kind: "aa", h, def: d.f, aa: d.aa, share, budget: B, swap, nh, armies: ar, factions: fa })
  }
  // R3 Wert einzelner Werte: gleiche Karte, eine Seite mit Zusatzwert und weniger Einheiten; gesucht: Einheitenzahl bei Gleichstand
  const CARDS3 = [{ k: "gue", N: 20 }, { k: "tgr", N: 9 }, { k: "dhe", N: 6 }]
  const MODS = { "Reichweite +25": { range: 25 }, "Reichweite +50": { range: 50 }, "Reichweite +100": { range: 100 }, "Reichweite +200": { range: 200 }, "Tempo +20 %": { spd: 1.2 }, "Leben +20 %": { hp: 1.2 }, "Leben +50 %": { hp: 1.5 } }
  for (const { k, N } of CARDS3) for (const [mn, mod] of Object.entries(MODS)) for (let m = Math.max(1, Math.round(N * 0.25)); m <= N; m++) for (const swap of [false, true]) {
    const v = { [k]: m }, g = { [k]: N }, f = facOf(k)
    jobs.push({ kind: "stat", k, mod: mn, m, N, swap, armies: swap ? [g, v] : [v, g], factions: [f, f], mods: swap ? [{}, mod] : [mod, {}] })
  }
  // R4 Oelmangel: Gruppe mit begrenztem Oelturm (Stufe 0..5, Startvorrat 200) gegen Sturmsoldaten gleichen Geldwerts
  const OILK = ["dhe", "vos", "hal", "dro", "kol", "pkr"]
  for (const h of OILK) for (const lv of [0, 1, 2, 3, 4, 5, null]) for (const st of lv === null ? [200] : [0, 200]) for (const swap of [false, true]) {
    const B = 1500000, n = Math.max(1, Math.round(B / base(h))), nAk = Math.min(30, Math.round(B / base("ak"))), hv = { [h]: n }, ak = { ak: nAk }, f = facOf(h)
    jobs.push({ kind: "oil", h, lv, st, swap, n, armies: swap ? [ak, hv] : [hv, ak], factions: swap ? ["aegis", f] : [f, "aegis"], oil: swap ? [null, lv === null ? null : { lv, start: st }] : [lv === null ? null : { lv, start: st }, null] })
  }
  jobs.forEach((j, i) => (j.id = i))
  const ws = Array.from({ length: Math.max(2, cpus().length - 1) }, () => new Worker(new URL(import.meta.url), { workerData: { tool: "szen" } })), out = new Array(jobs.length)
  let next = 0, done = 0
  const t0 = Date.now()
  await new Promise((res) => { const feed = (w) => { if (next < jobs.length) w.postMessage(jobs[next++]) }; for (const w of ws) { w.on("message", (m) => { out[m.id] = m.r; if (++done % 100 === 0) console.log(done + "/" + jobs.length); done === jobs.length ? res() : feed(w) }); feed(w) } })
  ws.forEach((w) => w.terminate())
  mkdirSync(new URL("../docs/balance/data/", import.meta.url), { recursive: true })
  const rows = jobs.map((j, i) => { const { armies, factions, mods, oil, id, ...rest } = j; const r = out[i]; return { ...rest, err: r.err, a: r.err ? null : +(j.swap ? r.rest[1] : r.rest[0]).toFixed(3), b: r.err ? null : +(j.swap ? r.rest[0] : r.rest[1]).toFixed(3), secs: r.secs } })
  writeFileSync(new URL("../docs/balance/data/" + (process.env.OUT ?? "szenarien") + ".json", import.meta.url), JSON.stringify({ n: jobs.length, seconds: (Date.now() - t0) / 1000, rows }))
  console.log("fertig", Math.round((Date.now() - t0) / 1000), "s", jobs.length, "Kämpfe", rows.filter((r) => r.err).length, "Fehler")
}
