import { describe, it, expect } from "vitest";
import { workerPrice, chipRate, RT } from "../public/rt.js";

describe("Terra Firma economy (Bene 23.12.2026)", () => {
  it("each further worker is 5 % dearer instead of 7.5 %", () => {
    expect(workerPrice(0, "aegis")).toBe(RT.workerCost);
    expect(workerPrice(2, "aegis")).toBe(Math.round(RT.workerCost * 1.05 * 1.05));
    expect(workerPrice(2, "freedom")).toBe(workerPrice(2, "aegis"));
    expect(workerPrice(2, "cartel")).toBe(Math.round(RT.workerCost * 1.075 * 1.075));
    expect(workerPrice(2)).toBe(workerPrice(2, "krasny"));
  });
  it("half the chips per factory level, other factions unchanged", () => {
    const mk = (f: string) => ({ chipLv: [3, 3], factions: [f, f], research: [{}, {}] }) as any;
    expect(chipRate(mk("aegis"), 0)).toBeCloseTo(RT.chipRate[3] * 0.5);
    expect(chipRate(mk("freedom"), 0)).toBeCloseTo(RT.chipRate[3]);
  });
});
