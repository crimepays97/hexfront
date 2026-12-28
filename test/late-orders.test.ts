import { describe, expect, it } from "vitest"
import { copyState, createSession } from "../public/rt-session.js"
import { createRt, rtAdvance } from "../public/rt.js"

const FACS = ["krasny", "aegis"]
const state = (over: any = {}) => ({ v: 100, ph: "play", seat: 0, seed: 7, startAt: 10_000, now: 10_000, log: [], names: ["a", "b"], bots: [false, true], online: [true, true], winner: null, endTick: 0, factions: FACS, tactics: [null, null], probe: true, alt: true, ...over })
const pick = (b: any) => JSON.stringify([b.tick, b.money, b.oil, b.workers, b.units.map((u: any) => [u.id, u.x, u.y, u.hp])])

describe("orders that come too late (new Classic)", () => {
  it("many at once: one rebuild, the drawn map stays the same object, the result is that of a match with all orders in time", () => {
    let t = 10_000
    const s = createSession(() => t) as any
    s.setState(state({ now: t }))
    for (let i = 0; i < 12; i++) { t += 1_000; s.advance() }
    const map = s.b.city.$map, city = s.b.city
    expect(map).toBeTruthy()
    const log = Array.from({ length: 5 }, (_, i) => ({ tick: s.b.tick - 20 + i * 2, team: 0, a: { type: "worker" } }))
    for (const e of log) s.push(e)
    expect(s.resyncs).toBe(0)
    expect(s.lag).toBe(20) // as far behind as the latest of them, not the sum
    s.advance()
    expect(s.resyncs).toBe(1)
    expect(s.late).toBeNull()
    expect(s.b.city).not.toBe(city)
    expect(s.b.city.$map).toBe(map)
    const ref = createRt(7, { factions: FACS, tactics: [null, null], probe: true, alt: true } as any) as any
    ref.log = log
    rtAdvance(ref, s.b.tick)
    expect(s.b.workers[0]).toBeGreaterThan(0)
    expect(pick(s.b)).toBe(pick(ref))
  }, 60000)

  it("without a kept copy the match starts from tick 0, still with the same map object", () => {
    let t = 10_000
    const s = createSession(() => t) as any
    s.setState(state({ now: t }))
    t += 1_500; s.advance()
    const map = s.b.city.$map
    s.push({ tick: 5, team: 0, a: { type: "worker" } })
    s.advance()
    expect(s.resyncs).toBe(1)
    expect(s.b.city.$map).toBe(map)
    expect(s.b.workers[0]).toBe(1 + createRt(7, { factions: FACS, probe: true, alt: true } as any).workers[0])
  }, 60000)

  it("an order that is late when the match ends is worked in before the result is read", () => {
    let t = 10_000
    const s = createSession(() => t) as any
    s.setState(state({ now: t }))
    t += 3_000; s.advance()
    const e = { tick: s.b.tick - 5, team: 0, a: { type: "worker" } }
    s.push(e)
    s.setState(state({ now: t, ph: "over", winner: 0, endTick: s.b.tick, log: [e] }))
    expect(s.late).toBeNull()
    expect(s.resyncs).toBe(1)
  }, 60000)

  it("a copy is independent of the match in everything but the map", () => {
    const b = createRt(7, { factions: FACS, probe: true, alt: true } as any) as any, map = b.city.$map, c = copyState(b)
    expect(b.city.$map).toBe(map)
    expect(c.city.$map).toBe(map)
    c.city[0].hp = -1; c.money[0] = -1
    expect(b.city[0].hp).not.toBe(-1)
    expect(b.money[0]).not.toBe(-1)
  })
})
