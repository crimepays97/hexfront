import { describe, expect, it } from "vitest"
import { buildPrice, createRt, gnssPrice, RT, rtAdvance, rtApply } from "../public/rt.js"
import { statsFor } from "../public/sim.js"
import { cleanFaction, facMods, FACTION_IDS } from "../public/factions.js"

const play = (factions: any, n = 0) => {
  const b = createRt(5, { factions })
  b.money = [5e6, 5e6]; b.chips = [1e6, 1e6];
  for (const t of [0, 1]) b.queue[t] = { kol: 1 } // written directly: the cards of this test do not belong to every faction
  b.oil = [1000, 1000]
  rtAdvance(b, RT.ticks + 2 + n)
  return b
}

describe("factions", () => {
  it("knows five, anything else becomes the default", () => {
    expect(FACTION_IDS).toHaveLength(5)
    expect(cleanFaction("nope")).toBe("aegis")
    expect(facMods("cartel").spd).toBe(1.1)
    expect(facMods(null).hp).toBe(1)
  })

  it("Aegis: +10 % hit points for its own units only", () => {
    const b = play(["aegis", "krasny"])
    const a = b.units.find((u: any) => u.team === 0 && u.t === "kol"), f = b.units.find((u: any) => u.team === 1 && u.t === "kol")
    expect(a.mh).toBeCloseTo(1320)
    expect(f.mh).toBe(1200)
  })

  it("Cartel: +10 % speed, nobody else", () => {
    const b = play(["cartel", "aegis"])
    const a = b.units.find((u: any) => u.team === 0 && u.t === "kol"), f = b.units.find((u: any) => u.team === 1 && u.t === "kol")
    expect(statsFor(b, a).s).toBeCloseTo(statsFor(b, f).s * 1.1)
  })

  it("Cartel units really cover more ground", () => {
    const run = (f: any) => { const b = play(f, 600); const u = b.units.find((q: any) => q.team === 0 && q.t === "kol"); return u.x }
    expect(run(["cartel", "aegis"])).toBeGreaterThan(run(["aegis", "aegis"]) + 20)
  })

  it("Krasny Vektor starts with oil tower level 1", () => {
    const b = createRt(5, { factions: ["krasny", "aegis"] })
    expect(b.oilLv).toEqual([1, 0])
    expect(rtApply(b, 0, { type: "build", key: "oil" })).toBe("built")
  })

  it("Aurora pays half for the satellite station and the GNSS licence", () => {
    const b = createRt(5, { factions: ["aurora", "aegis"] })
    expect(buildPrice(b, 0, "sat")).toBe(RT.buildCost.sat / 2)
    expect(buildPrice(b, 1, "sat")).toBe(RT.buildCost.sat)
    expect(buildPrice(b, 0, "chip")).toBe(RT.buildCost.chip)
    expect(gnssPrice(b, 0)).toBe(RT.gnssCost / 2)
    b.money = [RT.buildCost.sat / 2, RT.buildCost.sat / 2]
    expect(rtApply(b, 0, { type: "build", key: "sat" })).toBeNull()
    expect(rtApply(b, 1, { type: "build", key: "sat" })).toBe("money")
  })

  it("without factions everything is as before", () => {
    const b = createRt(5)
    expect(b.oilLv).toEqual([0, 0])
    expect(gnssPrice(b, 0)).toBe(RT.gnssCost)
  })
})

import { PLAYABLE_IDS, FACTION_SOON, FACTION_IDS as ALL_FACTIONS } from "../public/factions.js";
describe("factions still to come", () => {
  it("AURORA is shown but cannot be picked, drawn by lot or played by a bot", () => {
    expect(FACTION_SOON).toEqual(["aurora"]);
    expect(PLAYABLE_IDS).not.toContain("aurora");
    expect(PLAYABLE_IDS.length).toBe(ALL_FACTIONS.length - 1);
  });
});
