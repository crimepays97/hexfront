// Probespiel Bot gegen Bot im echten Spiel (ohne Grafik) fuer die Fraktions-Balance. Aufruf: node tools/balance-match.mjs
import { createRt, rtAdvance, rtApply, RT } from "../public/rt.js"
import { mulberry32 } from "../public/sim.js"
import { botDue, botPeriod, botPlan, botReact } from "../public/rt-bot.js"

// Wirtschaftshilfe (nur mit ECO=1; die Matrix vom 21.12.2026 lief ohne sie; auch mit ihr kauft der Bot fuer Krasny kaum Einheiten) fuer ALLE Fraktionen gleich (Befund 21.12.2026, Spielcode bleibt unveraendert): der Bot im Spiel rechnet den Oelertrag eines Arbeiters nicht mit
// (stellt bei Krasny keinen ein) und gibt sein Geld jede Welle fuer Einheiten aus, spart also nie fuer den Oelturm-Ausbau. Die Hilfe legt in den ersten 12 Minuten
// die Haelfte des Geldes je Welle in eine Ruecklage und kauft davon Arbeiter und Oelturm-Stufen bis zur Obergrenze der Bot-Stufe.
const ECO = { easy: { w: 5, o: 2 }, medium: { w: 20, o: 4 }, hard: { w: 40, o: 6 }, veryhard: { w: 50, o: 7 } }
export const ecoDone = (b, t, lvl) => { const c = ECO[lvl]; return (b.fac?.[t]?.noWorkers || b.workers[t] >= c.w) && !(b.oilLv[t] > 0 && b.oilLv[t] < c.o) }
export function ecoBuy(b, t, lvl) {
  const c = ECO[lvl]
  for (let g = 0; g < 6; g++) {
    if (!b.fac?.[t]?.noWorkers && b.workers[t] < c.w) rtApply(b, t, { type: "worker" })
    if (b.oilLv[t] > 0 && b.oilLv[t] < c.o) rtApply(b, t, { type: "upgrade" })
  }
}

/** Spielt Sitz 0 (fac0, level0) gegen Sitz 1 (fac1, level1). Ergebnis: { win: 0|1|null, secs, town: [p0,p1], time: bool } */
export function playMatch(fac0, lvl0, fac1, lvl1, seed, maxMin = 40, eco = !!process.env.ECO) {
  const b = createRt(seed, { factions: [fac0, fac1] }), lv = [lvl0, lvl1]
  const res = [0, 0], rnd = [mulberry32(seed * 7 + 1), mulberry32(seed * 7 + 2)], memo = [{}, {}], last = [-1, -1], maxTicks = Math.min(maxMin * 3600, RT.timeLimit)
  while (!b.over && b.tick < maxTicks) {
    for (const t of [0, 1]) {
      if (botDue(b) && botPeriod(b) !== last[t]) {
        last[t] = botPeriod(b)
        const save = eco && b.tick < 12 * 3600 && !ecoDone(b, t, lv[t]) ? b.money[t] * 0.5 : 0
        b.money[t] -= save; res[t] += save
        for (const a of botPlan(b, t, rnd[t], lv[t], memo[t])) rtApply(b, t, a)
        if (eco) { const m0 = b.money[t]; b.money[t] = res[t]; ecoBuy(b, t, lv[t]); res[t] = b.money[t]; b.money[t] = m0 }
        if (eco && ecoDone(b, t, lv[t])) { b.money[t] += res[t]; res[t] = 0 }
      }
      if (b.tick % 120 === 60 + t * 7) for (const a of botReact(b, t, rnd[t], lv[t], memo[t])) rtApply(b, t, a)
    }
    rtAdvance(b, b.tick + 1)
    if (process.env.TRACE && b.tick % 3600 === 0) console.log(b.tick / 3600 + "min money", b.money.map(Math.round), "res", res.map(Math.round), "oilLv", b.oilLv, "workers", b.workers, "units", [0, 1].map((t) => b.units.filter((u) => u.team === t && !u.dead).length), "town", b.town.map(Math.round))
  }
  return { win: b.over ? b.winner : null, secs: b.tick / 60, town: [...b.town], time: b.tick >= RT.timeLimit, money: [...b.money] }
}
if (process.argv[1]?.endsWith("balance-match.mjs")) {
  const t = Date.now(), r = playMatch(process.argv[2] ?? "aegis", process.argv[3] ?? "hard", process.argv[4] ?? "krasny", process.argv[5] ?? "hard", 1)
  console.log(JSON.stringify(r), Date.now() - t, "ms, RT.timeLimit", RT.timeLimit / 3600, "min")
}
