// Bene 18.12.2026: the Cartel cannot hire workers; for that it has 2.000 $/s more base income.
import { describe, expect, it } from "vitest";
// @ts-ignore
import { createRt, rate, rtApply, RT } from "../public/rt.js";
// @ts-ignore
import { researchOpen } from "../public/rt-cards.js";

describe("Cartel economy", () => {
  it("hires no workers and earns 2.000 $/s more from the start", () => {
    const b: any = createRt(3, { factions: ["cartel", "aegis"] });
    expect(rate(b, 0) - rate(b, 1)).toBe(2000);
    expect(rate(b, 1)).toBe(RT.income);
    b.money[0] = b.money[1] = 1e7;
    expect(rtApply(b, 0, { type: "worker" })).toBe("faction");
    expect(b.workers[0]).toBe(0);
    expect(rtApply(b, 1, { type: "worker" })).toBeNull();
    expect(b.workers[1]).toBe(1);
  });
  it("cannot research the doping for workers, the others still can", () => {
    expect(researchOpen("stim", "cartel")).toBe(false);
    expect(researchOpen("stim", "aegis")).toBe(true);
    expect(researchOpen("stim", undefined)).toBe(true);
    expect(researchOpen("koks", "cartel")).toBe(true);
    const b: any = createRt(3, { factions: ["cartel", "aegis"] });
    b.money[0] = b.money[1] = 1e7;
    b.lab = [true, true]; // both have a research centre
    expect(rtApply(b, 0, { type: "research", key: "stim" })).toBe("faction");
    expect(rtApply(b, 1, { type: "research", key: "stim" })).toBeNull();
  });
});
