// Datenblatt aller Kampfkarten (Leben, Schaden je Schuss, Feuerrate, Reichweite, Tempo, Luft, Treibstoff) aus dem Simulator.  Aufruf: node tools/card-sheet.mjs  ->  docs/balance/data/datenblatt.json
import { writeFileSync, mkdirSync } from "node:fs"
import { createRt, rtAdvance, rtApply } from "../public/rt.js"
import { statsFor, WEAPONS, UNITS } from "../public/sim.js"
import { CARDS, facOf, priceOf } from "./unit-duel.mjs"

const out = {}
for (const k of CARDS) {
  const f = facOf(k), b = createRt(1, { factions: [f, f], city: false })
  b.research = b.research.map((r) => ({ ...r, junta: true })); b.money = [1e12, 1e12]; b.oil = [1e7, 1e7]; b.chips = [1e7, 1e7]; b.scrap = [1e7, 1e7]
  b.units = b.units.filter((u) => u.t !== "mgx")
  rtApply(b, 0, { type: "queue", key: k, d: 1 }); rtAdvance(b, 60 * 25)
  const u = b.units.find((x) => x.team === 0 && x.card === k)
  if (!u) { out[k] = null; continue }
  const st = statsFor(b, u), w = WEAPONS[u.w] ?? {}
  out[k] = { hp: Math.round(u.mh), dmg: st.d, cd: st.cd, salvo: w.salvo ?? 1, range: st.r, speed: st.s, air: !!st.air, fuel: st.fuel ?? 0, noAir: !!(w.noAir || UNITS[u.t]?.noAir), hitsAir: !(w.noAir || UNITS[u.t]?.noAir || (w.d === 0 && !w.salvo && !UNITS[u.t]?.d)), antiAir: !!w.antiAir, armorOnly: !!w.armorOnly, price: Math.round(priceOf(k)),
    dps: +(((st.d ?? 0) * (w.salvo ?? 1)) / Math.max(0.05, st.cd ?? 1)).toFixed(1) }
}
mkdirSync(new URL("../docs/balance/data/", import.meta.url), { recursive: true })
writeFileSync(new URL("../docs/balance/data/datenblatt.json", import.meta.url), JSON.stringify(out))
for (const k of ["ak", "gue", "gur", "pkr", "dhe", "vos", "eli", "flame", "sic", "uzi", "mol", "bab"]) console.log(k, JSON.stringify(out[k]))
