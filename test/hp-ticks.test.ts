import { describe, expect, it } from "vitest"
import { GAP, hpTicks } from "../public/hp-ticks.js"
describe("lines on the health bar", () => {
  it("one for every 20 health when there is room", () => {
    expect(hpTicks(100, 100).map((t: number[]) => t[0])).toEqual([20, 40, 60, 80])
    expect(hpTicks(80, 40)).toHaveLength(3)
    expect(hpTicks(200, 200).filter((t: number[]) => t[1] === 1).map((t: number[]) => t[0])).toEqual([100])
  })
  it("a narrow bar of a strong unit never becomes one black area", () => {
    for (const mh of [80, 350, 750, 1500, 3600]) for (const w of [6, 12, 20, 40, 90]) {
      const at = hpTicks(mh, w).map((t: number[]) => t[0]).sort((a: number, b: number) => a - b)
      for (let i = 1; i < at.length; i++) expect(at[i] - at[i - 1]).toBeGreaterThan(GAP[0] - 0.01)
    }
  })
  it("no line at the end of the bar, also with odd health (levels)", () => { expect(Math.max(...hpTicks(110, 110).map((t: number[]) => t[0]))).toBe(100) })
})
