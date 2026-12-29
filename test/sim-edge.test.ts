import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
const src = readFileSync("public/sim-edge.js", "utf8")
describe("the land runs out into a grid", () => {
  it("the land of 2050 (props up to 68 beyond the field) stays whole", () => { expect(Number(/from: (\d+)/.exec(src)![1])).toBeGreaterThanOrEqual(68) })
  it("no rule knows it", () => { for (const f of ["rt", "sim", "city", "houses"]) expect(readFileSync(`public/${f}.js`, "utf8")).not.toContain("sim-edge") })
})
