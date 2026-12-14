import { describe, expect, it } from "vitest"
import { createSession } from "../public/rt-session.js"
import { createRt, rtAdvance, RT } from "../public/rt.js"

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
    expect(s.resyncs).toBe(1)
    expect(s.b!.tick).toBe(tick)
    expect(s.b!.queue[0].ak).toBe(1)
  })

  it("batched queue action: n clicks in one message", () => {
    const b = createRt(1)
    b.log = [{ tick: 0, team: 0, a: { type: "queue", key: "ak", d: 1, n: 4 } }] as any
    rtAdvance(b, 1)
    expect(b.queue[0].ak).toBe(4)
    expect(b.money[0]).toBeCloseTo(RT.start - 240_000, -3)
  })
})
