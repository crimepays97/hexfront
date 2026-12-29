// The research texts name numbers: they have to be the numbers of the game, in both modes.
import { describe, expect, it } from "vitest"
// @ts-ignore
import { extortPer } from "../public/rt.js"
// @ts-ignore
import { nodeOf, whOf } from "../public/research-tree.js"
// @ts-ignore
import { FALLOUT } from "../public/sim.js"

describe("research texts", () => {
  it("racketeering ring names what the racketeer collects, in both modes", () => {
    for (const spot of [undefined, 0.2]) for (const l of [0, 1]) {
      const was = extortPer({ research: [{ spot }] }, 0), now = extortPer({ research: [{ spot, erpresserring: true }] }, 0)
      const t = whOf(nodeOf("erpresserring", "cartel"), l, spot)
      expect(t).toContain(`${now} `); expect(t).toContain(`${was} $/s`)
    }
  })
  it("Pax Mafiosa promises order places only where there is a standing order", () => {
    const nd = nodeOf("pax", "cartel")
    expect(whOf(nd, 0, undefined)).toContain("Bestell-Limit"); expect(whOf(nd, 0, 0.2)).not.toContain("Bestell-Limit")
  })
  it("the atomic warhead names the time of the fallout", () => {
    for (const l of [0, 1]) expect(nodeOf("warhead", "krasny").wh[l]).toContain(`Fallout ${FALLOUT.secs} s`)
  })
})
