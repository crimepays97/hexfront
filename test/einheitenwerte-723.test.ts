import { describe, expect, it } from "vitest"
import { createRt, rtApply, rtStep, tierPoints } from "../public/rt.js"
import { placesOf, tierIn, tierShut, unitPrice } from "../public/rt-cards.js"
import { simUnit, statsFor } from "../public/sim.js"
import { cardStats } from "../public/card-tip.js"
import { ALT_RES } from "../public/squad.js"

const world = (alt: boolean, f = "krasny") => createRt(5, { factions: [f, "aegis"], probe: true, alt }) as any
const man = (b: any, w: string) => simUnit(b, { id: 9999, t: "sol", w, team: 0, x: 500, y: 2500 }, 0) as any

describe("numbers of the new Classic (Bene 28.12.2026)", () => {
  it("both snipers hit for 100 there, in the field and in the window; elsewhere as before", () => {
    const hit = (alt: boolean, f: string, w: string) => { const b = world(alt, f); return statsFor(b, man(b, w)).d }
    expect([hit(true, "krasny", "snk"), hit(true, "aegis", "snp"), hit(false, "krasny", "snk"), hit(false, "aegis", "snp")]).toEqual([100, 100, 170, 150])
    expect([cardStats("snk", ALT_RES, "krasny")!.dmg, cardStats("snp", ALT_RES, "aegis")!.dmg]).toEqual([100, 100])
  })
  it("the Scorcher has a quarter more health there, in the field and in the window", () => {
    const hp = (alt: boolean) => { const b = world(alt); return man(b, "flame").mh }
    expect(hp(true) / hp(false)).toBeCloseTo(1.25)
    expect(cardStats("flame", ALT_RES)!.hp).toBe(250); expect(cardStats("flame", {})!.hp).toBe(200)
  })
  it("prices", () => {
    expect(["snk", "flame", "tgr", "rek"].map((k) => unitPrice(k, "krasny", ALT_RES))).toEqual([35_000, 40_000, 80_000, 15_000])
  })
  it("Ochotnik in Tier I, Scorcher in Tier II, only there", () => {
    expect([tierShut("snk", ALT_RES), tierShut("flame", ALT_RES), tierShut("flame", { ...ALT_RES, tr: 2 }), tierShut("snk", {})]).toEqual([false, true, false, false])
    expect([tierIn("snk", false), tierIn("flame", false), placesOf("snk"), placesOf("flame", true)]).toEqual([2, 1, 3, 3])
    const b = world(true); b.money[0] = 1e6
    expect(rtApply(b, 0, { type: "deploy", units: { flame: 1 }, y1: 3700, y2: 3000 })).toBe("tier")
    expect(rtApply(b, 0, { type: "deploy", units: { snk: 1 }, y1: 3700, y2: 3000 })).toBeNull()
    for (let i = 0; i < 5; i++) rtStep(b)
    const u = b.units.find((o: any) => o.card === "snk"); expect(u && tierPoints(u)).toBe(1)
  })
})
