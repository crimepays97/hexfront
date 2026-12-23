import { describe, it, expect } from "vitest";
import { workerPrice, chipRate, RT } from "../public/rt.js";

describe("Terra Firma economy (Bene 23.12.2026)", () => {
  it("a worker costs 40.000 and every further one 2.5 % more, the same for every faction (V673)", () => {
    expect(workerPrice(0)).toBe(40_000);
    for (const f of ["aegis", "cartel", "krasny", "freedom"]) expect(workerPrice(2, f), f).toBe(Math.round(40_000 * 1.025 * 1.025));
  });
  it("half the chips per factory level, other factions unchanged", () => {
    const mk = (f: string) => ({ chipLv: [3, 3], factions: [f, f], research: [{}, {}] }) as any;
    expect(chipRate(mk("aegis"), 0)).toBeCloseTo(RT.chipRate[3] * 0.5);
    expect(chipRate(mk("freedom"), 0)).toBeCloseTo(RT.chipRate[3]);
  });
});
