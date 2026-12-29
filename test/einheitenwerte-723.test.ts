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
  it("Tigr, elite soldier and Vostok-7 have their own health there, in the field and in the window (Bene 29.12.2026)", () => {
    const hp = (alt: boolean) => { const b = world(alt), car = (t: string) => simUnit(b, { id: 9998, t, team: 0, x: 500, y: 2500 }, 0).mh; return [car("tgr"), man(b, "eli").mh, car("vos")] }
    expect(hp(true)).toEqual([600, 220, 800]); expect(hp(false)).toEqual([400, 180, 900])
    expect(["tgr", "eli", "vos"].map((k) => cardStats(k, ALT_RES, "krasny")!.hp)).toEqual([600, 220, 800])
  })
  it("Narco pickup 700 health, Scorcher half as much damage again, only there (Bene 29.12.2026)", () => {
    const of = (alt: boolean) => { const b = world(alt); return [simUnit(b, { id: 9997, t: "nar", team: 0, x: 500, y: 2500 }, 0).mh, statsFor(b, man(b, "flame")).d] }
    expect(of(true)).toEqual([700, 7.5]); expect(of(false)).toEqual([750, 5])
    expect([cardStats("nar", ALT_RES, "cartel")!.hp, cardStats("flame", ALT_RES, "krasny")!.dmg]).toEqual([700, 7.5])
  })
  it("prices", () => {
    expect(["snk", "flame", "tgr", "rek"].map((k) => unitPrice(k, "krasny", ALT_RES))).toEqual([30_000, 40_000, 80_000, 10_000])
    expect([unitPrice("snp", "aegis", ALT_RES), unitPrice("mol", "freedom", ALT_RES), unitPrice("gue", "freedom", ALT_RES)]).toEqual([30_000, 15_000, 10_000])
    expect(["ak", "jav"].map((k) => unitPrice(k, "aegis", ALT_RES)).concat(unitPrice("eli", "krasny", ALT_RES))).toEqual([10_000, 40_000, 40_000])
    expect(["ak", "rek", "eli", "jav"].map((k) => unitPrice(k, "krasny", {}))).toEqual([60_000, 100_000, 250_000, 250_000]) // the other modes keep theirs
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
