// Bene 18.12.2026: the drug lab, a yard building only the Cartel can build: 2 million, +15.000 $/s.
import { describe, expect, it } from "vitest";
// @ts-ignore
import { createRt, rate, rtApply, rtStep, RT } from "../public/rt.js";

describe("Drug lab", () => {
  it("costs 2 million, goes up in 5 s and brings 15.000 $/s", () => {
    const b: any = createRt(3, { factions: ["cartel", "aegis"] });
    expect(RT.buildCost.meth).toBe(2_000_000);
    b.money[0] = 3_000_000;
    const r0 = rate(b, 0);
    expect(rtApply(b, 0, { type: "build", key: "meth" })).toBeNull();
    expect(b.money[0]).toBe(1_000_000);
    expect(rtApply(b, 0, { type: "build", key: "meth" })).toBe("built");
    for (let i = 0; i < RT.buildTicks + 2; i++) rtStep(b);
    expect(b.meth[0]).toBe(true);
    expect(rate(b, 0) - r0).toBe(15_000);
    expect(rate(b, 1)).toBe(RT.income);
  });
  it("is exclusive to the Cartel and needs the money", () => {
    const o: any = createRt(3, { factions: ["aegis", "cartel"] });
    o.money[0] = 3_000_000;
    expect(rtApply(o, 0, { type: "build", key: "meth" })).toBe("faction");
    const b: any = createRt(3, { factions: ["cartel", "aegis"] });
    b.money[0] = 1_999_999;
    expect(rtApply(b, 0, { type: "build", key: "meth" })).toBe("money");
  });
});
