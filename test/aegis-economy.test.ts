import { describe, it, expect } from "vitest";
import { createRt, rtApply, workerPrice, chipRate, RT } from "../public/rt.js";

describe("Terra Firma economy (Bene 23.12.2026)", () => {
  it("a worker costs 40.000 and every further one 2.5 % more, the same for every faction (V673)", () => {
    expect(workerPrice(0)).toBe(40_000);
    for (const f of ["aegis", "cartel", "krasny", "freedom"]) expect(workerPrice(2, f), f).toBe(Math.round(40_000 * 1.025 * 1.025));
  });
  it("in the new Classic the first one costs 20.000, for every faction (Bene 26.12.2026)", () => {
    for (const f of ["aegis", "krasny", "freedom"]) expect([workerPrice(0, f, true), workerPrice(2, f, true)], f).toEqual([20_000, Math.round(20_000 * 1.025 * 1.025)]);
    for (const [alt, price] of [[true, 20_000], [false, 40_000]] as const) {
      const b = createRt(5, { factions: ["krasny", "aegis"], probe: true, alt }) as any, m = b.money[0];
      expect(rtApply(b, 0, { type: "worker" })).toBeNull();
      expect(m - b.money[0]).toBe(price);
    }
  });
  it("half the chips per factory level, other factions unchanged", () => {
    const mk = (f: string) => ({ chipLv: [3, 3], factions: [f, f], research: [{}, {}] }) as any;
    expect(chipRate(mk("aegis"), 0)).toBeCloseTo(RT.chipRate[3] * 0.5);
    expect(chipRate(mk("freedom"), 0)).toBeCloseTo(RT.chipRate[3]);
  });
});
