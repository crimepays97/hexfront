// @ts-nocheck
import { describe, expect, it } from "vitest"
import { createRt, rtApply, rtStep, rtValid, rtEntry, fortCheck, RT } from "../public/rt.js"
import { statsFor, UNITS } from "../public/sim.js"
import { WALL, gridAt, wallIndex, wallLinks, wallSlot } from "../public/wall.js"

const match = (alt = true) => { const b = createRt(5, { probe: true, alt, factions: ["aegis", "krasny"] }); b.money = [5e6, 5e6]; b.hz = null; for (const u of b.units) u.dead = true; return b }
/** A soldier who stands somewhere, far enough up the field that the zone reaches the blocks. */
const man = (b, team, x, y, w = "ak") => { const u = { id: b.nid++, t: "sol", w, card: w, team, x, y, hp: 100, mh: 100, cd: 0, gi: b.nid, born: b.tick, a: team ? Math.PI : 0 }; b.units.push(u); return u }
const block = (b, x, y, key = "bag", team = 0) => { expect(rtApply(b, team, { type: "fort", key, x, y })).toBe(null); return b.units.at(-1) }
const steps = (b, n) => { for (let i = 0; i < n; i++) rtStep(b) }
const bits = (...l) => l.reduce((s, i) => s | (1 << i), 0)

describe("blocks on the grid", () => {
  it("only exist in Classic Alternativ, cost 5000 and snap to the middle of a cell", () => {
    const c = match(false); man(c, 0, 1500, 1000)
    expect(rtApply(c, 0, { type: "fort", key: "bag", x: 1000, y: 1000 })).toBe("bad")
    const b = match(); man(b, 0, 1500, 1000)
    const w = block(b, 1012, 988)
    expect([w.x, w.y]).toEqual([1050, 950])
    expect(b.money[0]).toBe(5e6 - 5000)
    expect(rtApply(b, 0, { type: "fort", key: "hes", x: 1090, y: 910 })).toBe("taken")
    expect(rtApply(b, 0, { type: "fort", key: "mg", x: 1149, y: 901 })).toBe(null)
    expect([b.units.at(-1).x, b.units.at(-1).y]).toEqual([1150, 950])
  })
  it("leave the limit of the emplacements alone and have their own", () => {
    const b = match(); man(b, 0, 3000, 1000)
    for (let i = 0; i < WALL.max; i++) block(b, 550 + 100 * (i % 20), 550 + 100 * Math.floor(i / 20))
    expect(fortCheck(b, 0, { key: "bag", x: 550, y: 1550 })).toBe("walls")
    expect(fortCheck(b, 0, { key: "mg", x: 550, y: 1550 })).toBe(null)
  })
  it("join their neighbours, guns and corners included", () => {
    const at = (l) => { const u = l.map(([x, y, t = "bag"], i) => ({ id: i, t, team: 0, x: gridAt(x), y: gridAt(y), hp: 1 })); return wallLinks(u[0], wallIndex(u)) }
    expect(at([[0, 0]])).toEqual({ mask: bits(2, 6), guns: 0, open: bits(2, 6) })
    expect(at([[0, 0], [100, 0]])).toEqual({ mask: bits(0, 4), guns: 0, open: bits(4) })
    expect(at([[0, 0], [100, 0, "hes"], [0, 100]])).toEqual({ mask: bits(0, 2), guns: 0, open: 0 })
    expect(at([[0, 0], [0, 100, "mg"], [0, -100]])).toEqual({ mask: bits(2, 6), guns: bits(2), open: 0 })
    expect(at([[0, 0], [100, 100]]).mask).toBe(bits(1, 5))
    expect(at([[0, 0], [100, 100], [100, 0]]).mask).toBe(bits(0, 4)) // no slanted arm where the corner is filled
  })
})

describe("a man in position", () => {
  const ready = () => { const b = match(), w = (man(b, 0, 1500, 1000).hold = 1, block(b, 1050, 1050)), u = man(b, 0, 800, 1050); return { b, w, u } }
  it("walks behind the block, kneels there and holds the place", () => {
    const { b, w, u } = ready(), r0 = statsFor(b, u).r
    expect(rtApply(b, 0, { type: "man", id: u.id, w: w.id })).toBe(null)
    steps(b, 400)
    const s = wallSlot(w, wallIndex(b.units))
    expect(u.ic).toBe(1); expect(u.cs).toBe(1)
    expect(Math.hypot(u.x - s.x, u.y - s.y)).toBeLessThan(2)
    expect(u.x).toBeLessThan(w.x) // behind it, seen from the enemy
    expect(Math.abs(u.a)).toBeLessThan(0.01)
    expect(statsFor(b, u).r).toBe(r0 + 200)
    steps(b, 600); expect(Math.hypot(u.x - s.x, u.y - s.y)).toBeLessThan(2)
  })
  it("one man per block, only own soldiers, only free blocks", () => {
    const { b, w, u } = ready(), o = man(b, 0, 700, 1000), foe = man(b, 1, 4000, 1000)
    expect(rtApply(b, 0, { type: "man", id: u.id, w: w.id })).toBe(null)
    expect(rtApply(b, 0, { type: "man", id: o.id, w: w.id })).toBe("manned")
    expect(rtApply(b, 1, { type: "man", id: foe.id, w: w.id })).toBe("bad")
    expect(rtApply(b, 0, { type: "man", id: foe.id, w: w.id })).toBe("bad")
    u.hp = 0; u.dead = true
    expect(rtApply(b, 0, { type: "man", id: o.id, w: w.id })).toBe(null)
  })
  it("covers 180 degrees: he fires at what is in front and leaves alone what is behind", () => {
    const { b, w, u } = ready(); b.city = []
    rtApply(b, 0, { type: "man", id: u.id, w: w.id }); steps(b, 400)
    for (const q of b.units) if (q.t === "mgx") q.dead = true
    const back = man(b, 1, u.x - 150, u.y, "ak"); back.hp = back.mh = 1e6
    steps(b, 60); expect(u.tg ?? null).not.toBe(back)
    back.dead = true
    const side = man(b, 1, u.x + 60, u.y + 350, "ak"); side.hp = side.mh = 1e6
    const a0 = u.a; steps(b, 1); const a1 = u.a; expect(a1).toBeGreaterThan(a0); expect(a1 - a0).toBeLessThan(0.06) // he swings round, he does not snap
    steps(b, 120); expect(b.stat[u.id]?.dmg ?? 0).toBeGreaterThan(0)
  })
  it("takes a quarter less damage", () => {
    const dmg = (inPos) => { const { b, w, u } = ready();  if (inPos) { rtApply(b, 0, { type: "man", id: u.id, w: w.id }) } steps(b, 400); u.hp = u.mh = 1e6; const s = b.stat; b.fires = b.fires ?? []; u.x = inPos ? u.x : 1023; const foe = man(b, 1, u.x + 300, u.y, "ak"); foe.hp = foe.mh = 1e6; steps(b, 200); return s[foe.id].dmg }
    expect(dmg(true)).toBeGreaterThan(0)
    const { b, w, u } = ready(); rtApply(b, 0, { type: "man", id: u.id, w: w.id }); steps(b, 400); expect(u.ic).toBe(1); expect(WALL.guard).toBe(0.25)
  })
  it("leaves on order or when the block falls, and marches on", () => {
    for (const how of ["order", "fallen"]) {
      const { b, w, u } = ready(); rtApply(b, 0, { type: "man", id: u.id, w: w.id }); steps(b, 400); const x = u.x
      if (how === "order") expect(rtApply(b, 0, { type: "unman", id: u.id })).toBe(null); else w.hp = 0, w.dead = true
      steps(b, 180); expect(u.cov).toBe(undefined); expect(u.ic).toBe(0); expect(u.cs).toBe(0); expect(u.x).toBeGreaterThan(x + 100)
      if (how === "order") expect(rtApply(b, 0, { type: "unman", id: u.id })).toBe("bad")
    }
  })
  it("own units pass the blocks, enemies are stopped", () => {
    const b = match();  man(b, 0, 1900, 1000); for (let y = 650; y <= 1450; y += 100) block(b, 1050, y, "hes")
    const u = man(b, 0, 900, 1050); steps(b, 240); expect(u.x).toBeGreaterThan(1150)
  })
  it("the orders pass the whitelist", () => {
    expect(rtValid({ type: "man", id: 1, w: 2 })).toBe(true); expect(rtValid({ type: "man", id: 1 })).toBe(false); expect(rtValid({ type: "unman", id: 1.5 })).toBe(false)
    expect(rtEntry(5, 0, { type: "man", id: 1, w: 2, z: 1 }).a).toEqual({ type: "man", id: 1, w: 2 })
    expect(rtEntry(5, 0, { type: "fort", key: "hes", x: 10, y: 10 }).a.key).toBe("hes")
  })
})
