import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
const src = readFileSync("public/land-relief.js", "utf8").replace(/import \* as THREE.*/, "const THREE = {};")
const { landHeight, RELIEF } = await import("data:text/javascript," + encodeURIComponent(src))
describe("hills round the field", () => {
  for (const [HX, HZ, seed] of [[102, 30.5, 11], [102, 30.5, 23], [57, 25, 23]]) it(`the field ${HX} x ${HZ} stays flat, the land outside rises`, () => {
    const h = landHeight(HX, HZ, seed); let top = 0, n = 0
    for (let x = -HX - 110; x <= HX + 110; x += 3) for (let z = -HZ - 110; z <= HZ + 110; z += 3) {
      const v = h(x, z), d = Math.hypot(Math.max(Math.abs(x) - HX, 0), Math.max(Math.abs(z) - HZ, 0)); expect(Number.isFinite(v) && v >= 0).toBe(true)
      if (d <= RELIEF.from || d >= RELIEF.flat) expect(v).toBe(0); top = Math.max(top, v); if (v > 1) n++
    }
    expect(top).toBeGreaterThan(5); expect(top).toBeLessThan(24); expect(n).toBeGreaterThan(200)
  })
  it("the avenue keeps its valley and the blocks of flats stand level", () => { const h = landHeight(102, 30.5, 11, [[50, -80, 12]]); for (let z = 31; z < 140; z++) for (const x of [-3, 0, 3]) expect(h(x, z)).toBe(0); expect(h(50, -80)).toBe(0); expect(h(57, -86)).toBe(0) })
  it("is the same every time", () => { expect(landHeight(102, 30.5, 11)(40, 70)).toBe(landHeight(102, 30.5, 11)(40, 70)) })
  it("no rule knows it", () => { for (const f of ["rt", "sim", "city", "houses", "house-up", "deco"]) expect(readFileSync(`public/${f}.js`, "utf8")).not.toContain("land-relief") })
})
