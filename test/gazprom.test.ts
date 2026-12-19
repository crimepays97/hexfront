import { describe, it, expect } from "vitest";
// @ts-ignore
import { createRt, rate } from "../public/rt.js";
// @ts-ignore
import { researchOpen } from "../public/rt-cards.js";

// The former Gazprom research is a trait of Krasny Vektor since 19.12.2026 (Ben): 800 $/s for every oil tower level, no research needed.
describe("Krasny oil tower pays money per level (trait)", () => {
  it("there is no Gazprom research any more", () => {
    for (const f of ["krasny", "aegis", "cartel", "aurora", "freedom"]) expect(researchOpen("gazprom", f)).toBe(false);
  });
  it("Krasny Vektor earns 800 $/s for every level of the oil tower, the others nothing", () => {
    const b = createRt(1, { factions: ["krasny", "aegis"] });
    expect(rate(b, 0)).toBeCloseTo(800 * b.oilLv[0]);
    b.oilLv[0] = 7;
    expect(rate(b, 0)).toBeCloseTo(5600);
    b.oilLv[1] = 7;
    expect(rate(b, 1)).toBe(rate(createRt(1, { factions: ["aegis", "aegis"] }), 1) + 0);
  });
});
