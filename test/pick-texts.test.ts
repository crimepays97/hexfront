// @ts-ignore
import { researchOpen } from "../public/rt-cards.js";
import { describe, expect, it } from "vitest"
import { STYLE, ALT_ECO } from "../public/pick.js"
// @ts-ignore
import { createRt, extortPer, oilSellOf } from "../public/rt.js"
import { facMods, PLAYABLE_IDS } from "../public/factions.js"
import { RECRUIT } from "../public/rt-cards.js"
import { BOSS, EXT } from "../public/sim.js"

// The cards of the faction choice name numbers: they have to be the numbers of the game.
const text = (id: string, lang: string) => { const s = (STYLE as any)[id][lang]; return [...s.eco, ...s.army].join(" | ").replaceAll("\u00a0", " ") }
const n = (v: number, lang: string) => v.toLocaleString(lang === "de" ? "de-DE" : "en-US")

describe("texts of the faction choice", () => {
  it("every playable faction has economy and units in both languages, equally many lines", () => {
    for (const id of PLAYABLE_IDS) { const s = (STYLE as any)[id]; for (const k of ["eco", "army"]) { expect(s.de[k].length, id).toBeGreaterThan(1); expect(s.en[k].length, id).toBe(s.de[k].length) } }
  })
  it("the numbers are those of the game", () => {
    for (const lang of ["de", "en"]) {
      const pc = (v: number) => `${n(Math.round(v * 100), lang)}${lang === "de" ? " " : ""}%`
      expect(text("aegis", lang)).not.toMatch(/\+10\s?%/); expect(facMods("aegis").hp).toBe(1); // no health bonus any more (Bene, V675)
      expect(facMods("aegis").chipMul).toBe(0.5)
      expect(text("cartel", lang)).toContain(`+${n(facMods("cartel").income, lang)} $/s`)
      expect(text("cartel", lang)).toContain(` ${EXT.rate} $/s`)
      expect(text("cartel", lang)).toContain("+" + pc(BOSS.income))
      expect(text("krasny", lang)).toContain(pc(facMods("krasny").oilSell))
      expect(facMods("krasny")).toMatchObject({ oilMax: 7 }); expect(facMods("krasny").workerOil).toBeGreaterThan(0); expect(researchOpen("gazprom", "krasny")).toBe(true)
      expect(text("freedom", lang)).not.toMatch(/Reichweite|range/i) // no range bonus: it is in the base numbers (Ben 23.12.2026)
      expect(text("freedom", lang)).toContain(pc(1 - RECRUIT))
      expect(facMods("freedom").startWorkers).toBe(2)
    }
  })
})

describe("the new Classic on the faction cards", () => {
  it("names the oil price of Krasny Vektor; the base income is the same for all, no card names it", () => {
    const b = createRt(3, { factions: ["krasny", "aegis"], probe: true, alt: true });
    for (const l of ["de", "en"] as const) { const s = (ALT_ECO as any).krasny[l].join(" | "); expect(s).not.toMatch(/Grundeinkommen|base income/); expect(s.replaceAll("\u00a0", " ")).toContain(`${n(oilSellOf("krasny", true) * 100, l)}${l === "de" ? " " : ""}%`); }
  });
  it("names the extortion rate of La Familia", () => {
    const b = createRt(3, { factions: ["cartel", "aegis"], probe: true, alt: true });
    for (const l of ["de", "en"] as const) { const s = (ALT_ECO as any).cartel[l].join(" | "); expect(s).not.toMatch(/Grundeinkommen|base income/); expect(s).toContain(` ${extortPer(b, 0)} $/s`); }
  });
});
