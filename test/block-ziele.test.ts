// @ts-nocheck
import { describe, expect, it } from "vitest"
import { createRt, rtApply, rtStep } from "../public/rt.js"

const match = () => { const b = createRt(5, { probe: true, alt: true, factions: ["aegis", "krasny"], houses: false }); b.money = [5e6, 5e6]; b.oil = [1e6, 1e6]; b.hz = null; for (const u of b.units) u.dead = true; return b }
const put = (b, team, x, y, r = { t: "sol", w: "ak" }) => { const u = { id: b.nid++, card: r.w ?? r.t, crew: [], ret: 0, team, x, y, hp: 1e5, mh: 1e5, cd: 0, gi: b.nid, born: b.tick, a: team ? Math.PI : 0, ...r }; b.units.push(u); return u }
const block = (b, x, y, key = "bag") => { const u = { id: b.nid++, t: key, team: 0, x, y, hp: key === "hes" ? 1000 : 500, mh: key === "hes" ? 1000 : 500, cd: 0, gi: b.nid, crew: [], ret: 0 }; b.units.push(u); return u }
const steps = (b, n, f = () => false) => { for (let i = 0; i < n; i++) { rtStep(b); if (f()) return i } return n }

describe("sandbags and HESCO as targets (new Classic)", () => {
  for (const r of [{ t: "sol", w: "ak" }, { t: "zar" }, { t: "lob" }, { t: "vos" }]) it(`${r.w ?? r.t}: leaves an empty block alone and passes it, fires at once a man is in position`, () => {
    const b = match(), w = block(b, 1550, 1050, "hes"), foe = put(b, 1, 2100, 1050, r)
    steps(b, 60 * 12); expect(w.hp).toBe(1000); expect(foe.x).toBeLessThan(1950)
    const c = match(), v = block(c, 1550, 1050, "hes"), m = put(c, 0, 1523, 1050, { t: "sol", w: "ak", cov: v.id }); steps(c, 5); expect(m.ic).toBe(1); put(c, 1, 2300, 1050, r)
    expect(steps(c, 60 * 25, () => v.dead || v.hp < 1000)).toBeLessThan(60 * 25)
  })
  it("the man leaves: the fire on his block ends", () => {
    const b = match(), w = block(b, 1550, 1050, "hes"); w.hp = w.mh = 1e5; const m = put(b, 0, 1500, 1050, { t: "sol", w: "ak", cov: w.id }), foe = put(b, 1, 2050, 1050)
    steps(b, 60 * 20, () => w.hp < 1e5); expect(w.hp).toBeLessThan(1e5)
    m.dead = true; m.hp = 0; steps(b, 3); const hp = w.hp; steps(b, 120); expect(w.hp).toBe(hp); expect(foe.tg?.id).not.toBe(w.id)
  })
  it("a block in the way comes after every other target", () => {
    const b = match(), w = block(b, 1550, 1050, "hes"), foe = put(b, 1, 1625, 1050), m = put(b, 0, 1100, 1050); steps(b, 1); foe.wbk = w.id; foe.wbt = 180; m.x = 1100; foe.x = 1625; steps(b, 2)
    expect(foe.tg?.id).toBe(m.id)
  })
  it("blocks on the field leave the house of the Cartel boss alone (u.bk is his)", () => {
    const b = match(); block(b, 1550, 1050); const u = put(b, 1, 9000, 1050); u.bk = 7; steps(b, 5); expect(u.bk).toBe(7)
  })
  it("a wall right across the field does not lock the match: whoever it stops shoots his way through, but only after everything else", () => {
    for (const r of [{ t: "sol", w: "ak" }, { t: "zar" }]) {
      const b = match(), row = []; for (let y = 50; y < b.ch; y += 100) row.push(block(b, 1550, y, "hes"))
      const u = put(b, 1, 1900, 3050, r); const n = steps(b, 60 * 90, () => u.home || u.x < 1400)
      expect(n, JSON.stringify([r, u.x, u.y])).toBeLessThan(60 * 90); expect(row.filter((w) => w.dead || w.hp <= 0 || !b.units.includes(w)).length).toBeGreaterThan(0)
      expect(row.filter((w) => w.dead || !b.units.includes(w)).length).toBeLessThan(5)
    }
  }, 60000)
})
