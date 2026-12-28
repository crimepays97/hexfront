import { describe, expect, it } from "vitest"
import { midTop } from "../public/situation-ui.js"
import { scoreModel } from "../public/console-view.js"

describe("situation cards in the middle of the screen, free houses in the score box", () => {
  it("they stand in the free middle, never over the score box or the bars", () => {
    expect(midTop(110, 910, 240)).toBe(362)
    expect(midTop(110, 400, 240)).toBeGreaterThanOrEqual(110)
    expect(midTop(110, 400, 240) + 240).toBeLessThanOrEqual(400)
    expect(midTop(110, 300, 240)).toBe(110) // no room: under the score box as before
  })
  it("the houses nobody holds are what is left of all of them", () => {
    expect(scoreModel({ lang: "de", me: 0, alive: [0, 0], houses: [10, 30, 264] } as any)).toMatchObject({ hMe: 10, hFoe: 30, hNone: 224 })
  })
})
