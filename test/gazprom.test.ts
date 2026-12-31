import { describe, it, expect } from "vitest";
// @ts-ignore
import { createRt, rate, rtApply, rtAdvance, RT } from "../public/rt.js";
// @ts-ignore
import { researchOpen } from "../public/rt-cards.js";
// @ts-ignore
import { researchCost } from "../public/research-tree.js";

// "Gazprom-Aktien" is a research of Krasny Vektor again (Bene 24.12.2026, V675; from 19.12. until then a trait).
describe("Krasny research Gazprom shares", () => {
  it("only Krasny Vektor has it, in the oil package with OPEC for 625.000, without a precondition", () => {
    for (const f of ["krasny", "aegis", "cartel", "aurora", "freedom"]) expect(researchOpen("gazprom", f), f).toBe(f === "krasny");
    expect(researchCost("gazprom", "krasny")).toBe(625_000);
  });
  it("pays 800 $/s for every level of the oil tower, without it nothing", () => {
    const b = createRt(1, { factions: ["krasny", "aegis"] });
    expect(rate(b, 0)).toBe(0);
    b.money[0] = 625_000;
    expect(rtApply(b, 0, { type: "research", key: "gazprom" })).toBeNull();
    expect(b.money[0]).toBe(0);
    rtAdvance(b, b.tick + 20 * 60 + 1);
    expect(rate(b, 0)).toBeCloseTo(RT.gazprom * b.oilLv[0]);
    b.oilLv[0] = 7;
    expect(rate(b, 0)).toBeCloseTo(5600);
  });
});
