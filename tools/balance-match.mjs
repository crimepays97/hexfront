// Probespiel Bot gegen Bot im echten Spiel (ohne Grafik) fuer die Fraktions-Balance. Aufruf: node tools/balance-match.mjs [fac0 lvl0 fac1 lvl1]
// Fraktionsbewusste Bots (Befund 21.12.2026): die Kartenmischung des Spiel-Bots enthaelt nur Aegis-Fahrzeuge (kol, mini, dro, mas). Hier bekommt jede Fraktion
// ihre eigene Mischung (FAC_VEH), das Kartell dazu Erpresser; Arbeiter-Einstellung per Obergrenze je Stufe (der Spiel-Bot rechnet den Oelertrag nicht mit).
// Der Spielcode (public/rt-bot.js) bleibt unveraendert; die Bots stammen aus BOT_TUNE und werden hier nur unter eigenen Schluesseln registriert.
import { createRt, rtAdvance, rtApply, RT } from "../public/rt.js"
import { mulberry32 } from "../public/sim.js"
import { BOT_TUNE, botDue, botPeriod, botPlan, botReact } from "../public/rt-bot.js"

// Fahrzeug- und Sonderkarten je Fraktion (Gewicht relativ zur Infanterie der Stufe; Schluessel aus rt-cards: unitOpen)
export const FAC_VEH = {
  aegis: null, // behaelt die Mischung der Stufe (enthaelt kol, mini, dro, mas)
  krasny: { tgr: 2, btr: 2, zar: 2, bab: 1.2, vos: 1, vol: 0.6, lob: 0.6 },
  cartel: { erp: 5, bik: 3, nar: 2, apc: 2, shm: 2, hal: 1 },
  freedom: { pkr: 2, plz: 2, dhe: 1.2 },
}
const INF = ["ak", "uzi", "snp", "tec", "jav", "gl", "flame"]
export function tuneKey(level, faction, fb = true) {
  const key = fb ? level + ":" + faction : level
  if (!BOT_TUNE[key]) {
    const t = BOT_TUNE[level], v = FAC_VEH[faction]
    if (!fb || !v) BOT_TUNE[key] = t
    else { const inf = Object.fromEntries(INF.filter((k) => t.base[k]).map((k) => [k, t.base[k]])), s = Object.values(inf).reduce((a, x) => a + x, 0), vs = Object.values(v).reduce((a, x) => a + x, 0), f = (s * 0.45) / vs
      BOT_TUNE[key] = { ...t, base: { ...inf, ...Object.fromEntries(Object.entries(v).map(([k, w]) => [k, w * f])) } } }
  }
  return key
}
const ECO = { easy: { w: 5, o: 2 }, medium: { w: 20, o: 4 }, hard: { w: 40, o: 6 }, veryhard: { w: 50, o: 7 } }
function hireWorkers(b, t, lvl) { // Arbeiter bis zur Obergrenze der Stufe, hoechstens 40 % des Geldes je Welle
  let cap = b.money[t] * 0.4
  for (let g = 0; g < 4 && cap > 0 && !b.fac?.[t]?.noWorkers && b.workers[t] < ECO[lvl].w; g++) { const m = b.money[t]; rtApply(b, t, { type: "worker" }); cap -= m - b.money[t] }
}
// Wirtschaft zuerst fuer Fraktionen ohne Grundeinkommen (Krasny: Geld kommt nur aus dem Oelturm, Karten kosten 200.000 bis 800.000 $): erst Arbeiter und Oelturm bis zur Stufe der Bot-Stufe, dann Armee
function invest(b, t, lvl, cap) {
  for (let g = 0; g < 8; g++) {
    if (!b.fac?.[t]?.noWorkers && b.workers[t] < Math.min(ECO[lvl].w, cap.w ?? 99)) rtApply(b, t, { type: "worker" })
    if (b.oilLv[t] > 0 && b.oilLv[t] < Math.min(ECO[lvl].o, cap.o ?? 99)) rtApply(b, t, { type: "upgrade" })
  }
}
const earned = (b, t) => b.st.income[t] + b.st.oilSales[t]

/** Spielt Sitz 0 (fac0, lvl0) gegen Sitz 1. Ergebnis: win, secs, town, snap = alle 3 Minuten { earn, units, houses, town, money }. */
export function playMatch(fac0, lvl0, fac1, lvl1, seed, maxMin = 40, fb = true, opt = {}) {
  const b = createRt(seed, { factions: [fac0, fac1] }), lv = [lvl0, lvl1], fac = [fac0, fac1], key = [tuneKey(lvl0, fac0, fb), tuneKey(lvl1, fac1, fb)]
  const rnd = [mulberry32(seed * 7 + 1), mulberry32(seed * 7 + 2)], memo = [{}, {}], last = [-1, -1], maxTicks = Math.min(maxMin * 3600, RT.timeLimit), snap = [], inv = [b.oilLv[0] > 0 && !!fb, b.oilLv[1] > 0 && !!fb]
  while (!b.over && b.tick < maxTicks) {
    for (const t of [0, 1]) {
      if (botDue(b) && botPeriod(b) !== last[t]) { last[t] = botPeriod(b); if (fb) { if (inv[t] && b.tick < (opt.min ?? 12) * 3600) invest(b, t, lv[t], opt); else hireWorkers(b, t, lv[t]) } for (const a of botPlan(b, t, rnd[t], key[t], memo[t])) rtApply(b, t, a) }
      if (b.tick % 120 === 60 + t * 7) for (const a of botReact(b, t, rnd[t], key[t], memo[t])) rtApply(b, t, a)
    }
    rtAdvance(b, b.tick + 1)
    if (b.tick % 10800 === 0) snap.push({ min: b.tick / 3600, earn: [0, 1].map((t) => Math.round(earned(b, t))), units: [0, 1].map((t) => b.units.filter((u) => u.team === t && !u.dead).length), houses: [0, 1].map((t) => b.hz?.n?.[t] ?? 0), town: b.town.map(Math.round), workers: [...b.workers], oilLv: [...b.oilLv] })
    if (process.env.TRACE && b.tick % 3600 === 0) console.log(b.tick / 3600 + "min", JSON.stringify(snap.at(-1) ?? {}), b.money.map(Math.round))
  }
  return { win: b.over ? b.winner : null, secs: b.tick / 60, town: [...b.town], time: b.tick >= RT.timeLimit, snap }
}
if (process.argv[1]?.endsWith("balance-match.mjs")) {
  const a = process.argv.slice(2), t = Date.now(), r = playMatch(a[0] ?? "aegis", a[1] ?? "hard", a[2] ?? "krasny", a[3] ?? "hard", 1)
  console.log(JSON.stringify({ win: r.win, min: (r.secs / 60).toFixed(1), town: r.town.map(Math.round), last: r.snap.at(-1) }), Date.now() - t, "ms")
}
