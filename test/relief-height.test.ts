import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
// @ts-expect-error plain JS module without types
import { N, heightFromNormals } from "../public/relief-height.js"

/** A normal map (RGBA, three.js convention) of a flat plate with one groove running down the picture, `w` pixels to each side of its middle. */
function groove(w: number, slope: number) {
  const px = new Uint8Array(N * N * 4).fill(255), mid = N / 2
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const d = x + 0.5 - mid, nx = Math.abs(d) < w ? -Math.sign(d) * slope : 0, l = Math.hypot(nx, 1), o = (y * N + x) * 4
    px[o] = Math.round(((nx / l) * 0.5 + 0.5) * 255); px[o + 1] = 128; px[o + 2] = Math.round((1 / l) * 127.5 + 127.5)
  }
  return px
}

describe("height maps of the surfaces (relief-height.js)", () => {
  it("a groove in the normals becomes a groove in the height, and its mirror image a ridge", () => {
    const at = (h: Uint8Array, x: number) => h[(N / 2) * N + x], deep = heightFromNormals(groove(12, 0.8), 0, new Uint8Array(N * N)), high = heightFromNormals(groove(12, -0.8), 0, new Uint8Array(N * N))
    expect(Math.abs(at(deep, N / 2) - at(deep, N / 2 - 40))).toBeGreaterThan(60)
    expect(Math.sign(at(deep, N / 2) - at(deep, N / 2 - 40))).toBe(-Math.sign(at(high, N / 2) - at(high, N / 2 - 40)))
  })
  it("the ground and the houses share one height texture, and the performance mode asks for none", () => {
    const read = (f: string) => readFileSync("public/" + f, "utf8")
    expect(read("hq-ground.js")).toContain("reliefGround("); expect(read("hq-fx/facade-depth.js")).toContain("reliefTick(")
    expect(read("relief.js")).toMatch(/if \(!hqReady\(\)\) \{ if \(state\) reliefFree\(\); return; \}/) // no surfaces (performance mode): no heights either
  })
})
