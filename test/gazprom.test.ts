import { describe, it, expect } from "vitest";
// @ts-ignore
import { createRt, rtApply, rate, RT } from "../public/rt.js";
// @ts-ignore
import { researchOpen } from "../public/rt-cards.js";

describe("Gazprom shares (Krasny Vektor)", () => {
  it("is open to Krasny Vektor only and costs 500,000", () => {
    expect(RT.research.gazprom).toBe(500_000);
    expect(researchOpen("gazprom", "krasny")).toBe(true);
    for (const f of ["aegis", "cartel", "aurora", "freedom"]) expect(researchOpen("gazprom", f)).toBe(false);
  });
  it("adds 1,000 $/s for every level of the oil tower", () => {
    const b = createRt(1, { factions: ["krasny", "aegis"] });
    const before = rate(b, 0);
    b.research[0].gazprom = true;
    expect(rate(b, 0) - before).toBeCloseTo(1000 * b.oilLv[0]);
    b.oilLv[0] = 7;
    expect(rate(b, 0) - before).toBeCloseTo(7000);
  });
});
