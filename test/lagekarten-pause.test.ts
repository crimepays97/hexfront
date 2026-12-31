import { describe, expect, it } from "vitest"
import { createRt, rtAdvance, rtApply, rtStep } from "../public/rt.js"
import { SIT, handOf, sitNow } from "../public/situation.js"
import { createSession } from "../public/rt-session.js"

// the new Classic (Bene 28.12.2026): the match stands still for both while they choose, then both cards are shown, then it goes on
const T = SIT.window[0][1] * 60
const table = (spd?: number) => { const b = createRt(7, { factions: ["krasny", "aegis"], probe: true, alt: true } as any) as any; b.tick = T - 1; if (spd) rtApply(b, 0, { type: "speed", v: spd }); for (let i = 0; i < 3 && !b.hold; i++) rtStep(b); return b }
const until = (b: any, f: () => boolean, max = 9000) => { let n = 0; const ev: any[] = []; while (!f() && n < max) { rtStep(b, ev); n++ } return { n, ev } }

describe("the match stands still for the situation cards", () => {
  it("once both have chosen the rest of the countdown is skipped: then both cards for 5 s, then it goes on and they take effect", () => {
    const b = table(), at = b.tick, money = [...b.money]
    expect(b.hold).toBe(1)
    for (const t of [0, 1]) expect(rtApply(b, t, { type: "sit", i: t })).toBeNull()
    const keys = [0, 1].map((t) => handOf(b.sit.open, t)[t])
    const a = until(b, () => !b.sit.open); expect(a.n).toBe(Math.round(SIT.lock * 60)); expect(a.ev.some((e) => e.k === "sitshow")).toBe(true)
    expect(b.sit.shown.keys).toEqual(keys); expect([b.tick, b.money]).toEqual([at, money]); expect(b.sit.got.flat()).toEqual([])
    expect(until(b, () => !b.hold).n).toBe(5 * 60); expect(b.tick).toBe(at)
    rtStep(b); expect(b.tick).toBe(at + 1); expect(b.sit.got.map((l: string[]) => l[0])).toEqual(keys)
  })
  it("no second countdown: when the time is up, a side without a choice gets one of its cards at random", () => {
    const b = table(); rtApply(b, 0, { type: "sit", i: 0 }); const hands = [0, 1].map((t) => [...handOf(b.sit.open, t)])
    expect(until(b, () => !b.sit.open).n).toBe(SIT.think * 60); expect(b.sit.shown.keys[0]).toBe(hands[0][0]); expect(hands[1]).toContain(b.sit.shown.keys[1])
    const none = table(), both = [0, 1].map((t) => [...handOf(none.sit.open, t)]); until(none, () => !none.sit.open)
    for (const t of [0, 1]) expect(both[t]).toContain(none.sit.shown.keys[t])
    expect(rtApply(none, 1, { type: "sit", i: 2 })).toBe("bad")
  })
  it("15 real seconds at triple speed too", () => { const b = table(3); expect(b.sit.open.end - b.sit.open.at).toBe(45 * 60) })
  it("the other modes do not stand still", () => { const b = createRt(7, { factions: ["krasny", "aegis"], probe: true } as any) as any; b.tick = SIT.at[0] * 60 - 1; for (let i = 0; i < 5; i++) rtStep(b); expect(b.sit.open).not.toBeNull(); expect(b.hold).toBeUndefined() })
  it("a choice that comes too late to a browser ends in the same state as one in time", () => {
    const st = (log: any[]) => ({ ph: "play", seat: 0, names: ["a", "b"], bots: [false, false], online: [true, true], winner: null, endTick: 0, now: 0, startAt: 0, seed: 11, factions: ["krasny", "aegis"], tactics: [null, null], probe: true, alt: true, log })
    const make = (log: any[]) => { const c = { t: 0 }, s = createSession(() => c.t) as any; s.setState(st(log)); return { c, s, to(tick: number) { c.t = (tick / 60) * 1000; for (let i = 0; i < 400 && sitNow(s.b) < s.target(); i++) s.advance() } } }
    const a = make([]); a.to(150 * 60); let open = 0
    for (let t = 150 * 60; t <= 241 * 60 && !open; t += 60) { a.to(t); if (a.s.b.hold) open = a.s.b.sit.open.at }
    expect(open).toBeGreaterThan(0)
    const pick = { tick: open + 200, team: 1, a: { type: "sit", i: 2 } }
    a.to(open + 500); a.s.push(pick); a.to(open + 1500); expect(a.s.resyncs).toBe(1)
    const b = make([pick]); b.to(open + 1500 - a.s.lag)
    const plain = (x: any) => JSON.stringify({ t: x.tick, h: x.held, m: x.money, s: x.sit, u: x.units.length })
    rtAdvance(a.s.b, open + 1600); rtAdvance(b.s.b, open + 1600); expect(plain(a.s.b)).toBe(plain(b.s.b)); expect(a.s.b.held).toBeGreaterThan(1100)
  }, 60_000)
})
