import { describe, expect, it } from "vitest"
import { sitClock } from "../public/sit-clock.js"

/** A browser whose panel is only drawn now and then, with a match that runs in bursts. */
function run(draws: number[], late: (t: number) => number, whole = 15000) {
  let t = 0, job: { at: number; f: () => void } | null = null
  const seen: [number, number][] = []
  const c = sitClock((n: number) => { if (seen.at(-1)?.[1] !== n) seen.push([t, n]) }, () => {}, { now: () => t, set: ((f: () => void, ms: number) => { job = { at: t + ms, f }; return 1 }) as any, clear: (() => { job = null }) as any })
  for (let i = 0; i < draws.length; i++) {
    t = draws[i]; c.see("a", whole - t + late(t), whole)
    const next = draws[i + 1] ?? whole
    while (job && (job as any).at < next) { const j: any = job; job = null; t = j.at; j.f() }
  }
  return { seen, c }
}
describe("the seconds of the situation cards run evenly", () => {
  it("one second apart, however unevenly the panel is drawn and the match runs", () => {
    const draws: number[] = [0]; while (draws.at(-1)! < 14700) draws.push(draws.at(-1)! + 200 + ((draws.length * 97) % 180))
    const { seen } = run(draws, (t) => (t ? (t * 7) % 400 : 0))
    expect(seen.map((s) => s[1])).toEqual([15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1])
    for (let i = 1; i < seen.length; i++) expect(Math.abs(seen[i][0] - seen[i - 1][0] - 1000)).toBeLessThan(5)
  })
  it("a jump of the match (reload, other speed) sets it right, a pause holds it", () => {
    let t = 0; const seen: number[] = [], c = sitClock((n: number) => seen.push(n), () => {}, { now: () => t, set: (() => 1) as any, clear: (() => {}) as any })
    c.see("a", 15000, 15000); t = 1000; c.see("a", 9000, 15000); expect(seen.at(-1)).toBe(9)
    const n = seen.length; t = 5000; c.see("a", 9000, 15000, true); expect(seen.length).toBe(n)
    t = 20000; c.see("a", 9000, 15000); expect(seen.at(-1)).toBe(9)
  })
})
