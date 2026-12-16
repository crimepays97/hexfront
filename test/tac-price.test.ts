import { describe, expect, it } from "vitest";
import { createRt, rtApply, rtStep, RT, tacPrice } from "../public/rt.js";

describe("gunship and atom bomb get dearer with every use", () => {
  it("charges the card price first, then 50 % more each time, per side and per weapon", () => {
    const b: any = createRt(1, { houses: false });
    b.money = [20_000_000, 20_000_000];
    expect([tacPrice(b, 0, "nuke"), tacPrice(b, 0, "gunship")]).toEqual([1_000_000, 1_500_000]);
    const paid: number[] = [];
    for (let i = 0; i < 3; i++) {
      const before = b.money[0];
      expect(rtApply(b, 0, { type: "nuke", x: 5000, y: 2000 })).toBeNull();
      paid.push(before - b.money[0]);
      for (let t = 0; t <= RT.nukeCool; t++) rtStep(b);
    }
    expect(paid).toEqual([1_000_000, 1_500_000, 2_250_000]);
    expect(tacPrice(b, 1, "nuke")).toBe(1_000_000);
    expect(tacPrice(b, 0, "gunship")).toBe(1_500_000);
  });
});
