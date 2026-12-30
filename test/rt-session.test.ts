import { describe, expect, it } from "vitest"
import { createSession } from "../public/rt-session.js"
import { createRt, leadOf, rtAdvance, RT } from "../public/rt.js"

const state = (over: any = {}) => ({ v: 100, ph: "play", seat: 0, seed: 7, startAt: 10_000, now: 10_000, log: [], names: ["a", "b"], bots: [false, false], online: [true, true], winner: null, endTick: 0, ...over })

describe("client session", () => {
  it("counts down before tick 0 and advances with the server clock", () => {
    let t = 7_000
    const s = createSession(() => t)
    s.setState(state({ now: 7_000 }))
    expect(s.countdown()).toBeCloseTo(3, 1)
    s.advance()
    expect(s.b!.tick).toBe(0)
    t = 12_000 // 2 s after tick 0
    expect(s.countdown()).toBeNull()
    s.advance()
    expect(s.b!.tick).toBe(114) // 120 ticks minus the delay of 6
  })

  it("measures the clock of the server: a state handled late does not put the match behind, the quickest answer counts", () => {
    let t = 7_000
    const s = createSession(() => t)
    t = 10_000
    s.setState(state({ now: 7_000 })) // three seconds old: the field was being built
    expect(s.off).toBe(-3_000)
    s.clock(9_960, 9_980) // 40 ms there and back
    expect(s.off).toBeCloseTo(0, 5)
    s.clock(9_000, 10_000) // a slow answer changes nothing
    expect(s.off).toBeCloseTo(0, 5)
    s.setState(state({ now: 7_000 }))
    expect(s.off).toBeCloseTo(0, 5)
  })

  it("stays a little further behind after an order that came too late, and creeps forward again", () => {
    let t = 10_000
    const s = createSession(() => t)
    s.setState(state({ now: t }))
    t += 3_000
    s.advance()
    s.push({ tick: s.b!.tick - 5, team: 0, a: { type: "queue", key: "ak", d: 1 } } as any)
    expect(s.lag).toBe(5)
    expect(s.target()).toBe(s.b!.tick - 5)
    for (let i = 0; i < 6; i++) { t += 5_100; s.advance() }
    expect(s.lag).toBe(0)
  })

  it("the server stamps orders 0.05 s ahead for one person, 0.15 s for two, the same time at every speed", () => {
    expect([leadOf(true), leadOf(false), leadOf(true, 3), leadOf(false, 2)]).toEqual([3, 9, 9, 18])
  })

  it("a late joiner replays the log and ends up equal to a client that was there", () => {
    const log = [{ tick: 30, team: 0, a: { type: "queue", key: "ak", d: 1, n: 3 } }, { tick: 40, team: 1, a: { type: "queue", key: "kol", d: 1 } }]
    let t = 10_000 + 45_000
    const late = createSession(() => t)
    late.setState(state({ now: t, log }))
    for (let i = 0; i < 20 && late.b!.tick < late.target(); i++) late.advance()
    const ref = createRt(7)
    ref.log = log as any
    rtAdvance(ref, late.b!.tick)
    expect(late.b!.units.length).toBe(ref.units.length)
    expect(late.b!.money).toEqual(ref.money)
    expect(late.b!.units.length).toBeGreaterThan(0) // spawned at tick 1200 = 20 s
  })

  it("an action that arrives for an already played tick triggers a rebuild with the same result", () => {
    let t = 10_000
    const s = createSession(() => t)
    s.setState(state({ now: t }))
    t += 10_000
    s.advance()
    const tick = s.b!.tick
    s.push({ tick: 100, team: 0, a: { type: "queue", key: "ak", d: 1 } } as any)
    s.catchUp() // advance() does this before the next picture
    expect(s.resyncs).toBe(1)
    expect(s.b!.tick).toBe(tick)
    expect(s.b!.queue[0].ak).toBe(1)
  })

  it("a late action rebuilds from a kept copy and ends exactly like a rebuild from tick 0", () => {
    let t = 10_000
    const log: any[] = []
    for (let i = 0; i < 20; i++) log.push({ tick: 30 + i * 200, team: i % 2, a: { type: "queue", key: i % 3 ? "ak" : "kol", d: 1, n: 3 } })
    const s = createSession(() => t)
    s.setState(state({ now: t, log }))
    for (let i = 0; i < 40; i++) { t += 3_000; s.advance(); s.advance() } // plays on and keeps copies on the way
    expect(s.snaps.length).toBeGreaterThan(2)
    const late = { tick: 2600, team: 0, a: { type: "queue", key: "uzi", d: 1, n: 2 } }
    const ref = createRt(7)
    ref.log = [...log, late] as any
    s.push(late as any)
    s.advance()
    expect(s.b!.tick).toBeGreaterThan(3000)
    rtAdvance(ref, s.b!.tick)
    const pick = (b: any) => JSON.stringify([b.tick, b.money, b.units.map((u: any) => [u.id, u.x, u.y, u.hp, u.dead]), b.rng])
    expect(pick(s.b)).toBe(pick(ref))
    expect(s.b!.rng()).toBe(ref.rng())
    expect(s.resyncs).toBe(1)
    expect(s.b!.log.length).toBe(21)
  }, 90_000);

  it("a \"Tauziehen\" room: only loadouts and switch go into the match, no factions or Classic rules", () => {
    const s = createSession(() => 10_000)
    s.setState(state({ tug: { v2: true, loadouts: [null, null] }, factions: ["cartel", "cartel"], probe: true }))
    expect(s.opts()).toEqual({ tug: { v2: true, loadouts: [null, null] } })
    expect([(s.b as any).tug.v2, (s.b as any).w, (s.b as any).factions?.filter(Boolean) ?? []]).toEqual([true, 8000, []])
  })

  it("batched queue action: n clicks in one message", () => {
    const b = createRt(1)
    b.money = [250_000, 250_000] // the test was written for the former start capital
    b.log = [{ tick: 0, team: 0, a: { type: "queue", key: "ak", d: 1, n: 4 } }] as any
    rtAdvance(b, 1)
    expect(b.queue[0].ak).toBe(4)
    expect(b.money[0]).toBeCloseTo(250_000 - 240_000, -3)
  })
})
