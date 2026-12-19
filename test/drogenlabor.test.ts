// Bene 18.12.2026 / 19.12.2026: the drug lab, a yard building only the Cartel can build: 10.000 $, upkeep, makes diamond shards (3 levels).
import { describe, expect, it } from "vitest";
// @ts-ignore
import { createRt, rate, rtApply, rtStep, RT } from "../public/rt.js";

const built = () => {
  const b: any = createRt(3, { factions: ["cartel", "aegis"], houses: false });
  b.money[0] = 5_000_000;
  expect(rtApply(b, 0, { type: "build", key: "meth" })).toBeNull();
  for (let i = 0; i < RT.buildTicks + 2; i++) rtStep(b);
  return b;
};

describe("Drug lab", () => {
  it("costs 10.000 $, goes up in 5 s and costs 500 $/s upkeep", () => {
    const b: any = createRt(3, { factions: ["cartel", "aegis"] });
    expect(RT.buildCost.meth).toBe(10_000);
    b.money[0] = 3_000_000;
    const r0 = rate(b, 0);
    expect(rtApply(b, 0, { type: "build", key: "meth" })).toBeNull();
    expect(b.money[0]).toBe(2_990_000);
    expect(rtApply(b, 0, { type: "build", key: "meth" })).toBe("built");
    for (let i = 0; i < RT.buildTicks + 2; i++) rtStep(b);
    expect(b.meth[0]).toBe(true);
    expect(b.methLv[0]).toBe(1);
    expect(r0 - rate(b, 0)).toBeCloseTo(500, 6);
    expect(rate(b, 1)).toBe(RT.income);
  });
  it("is exclusive to the Cartel and needs the money", () => {
    const o: any = createRt(3, { factions: ["aegis", "cartel"] });
    o.money[0] = 3_000_000;
    expect(rtApply(o, 0, { type: "build", key: "meth" })).toBe("faction");
    const b: any = createRt(3, { factions: ["cartel", "aegis"] });
    b.money[0] = 9_999;
    expect(rtApply(b, 0, { type: "build", key: "meth" })).toBe("money");
  });
  it("makes a diamond shard every 5 s, twice as fast on level 2 and again on 3, upkeep 1.500 / 5.000", () => {
    const b = built();
    b.shards[0] = 0;
    const t0 = b.tick;
    for (let i = 0; i < 300; i++) rtStep(b);
    expect(b.shards[0]).toBe(1);
    const rl1 = rate(b, 0);
    expect(rtApply(b, 0, { type: "upgrade", key: "meth" })).toBeNull();
    expect(b.methLv[0]).toBe(2);
    expect(rl1 - rate(b, 0)).toBeCloseTo(1000, 6);
    b.shards[0] = 0;
    for (let i = 0; i < 300; i++) rtStep(b);
    expect(b.shards[0]).toBe(2);
    expect(rtApply(b, 0, { type: "upgrade", key: "meth" })).toBeNull();
    expect(b.methLv[0]).toBe(3);
    expect(rtApply(b, 0, { type: "upgrade", key: "meth" })).toBe("bad");
    b.shards[0] = 0;
    for (let i = 0; i < 300; i++) rtStep(b);
    expect(b.shards[0]).toBe(4);
    expect(RT.methCost).toEqual([0, 500_000, 1_200_000]);
    expect(RT.methUpkeep).toEqual([0, 500, 1500, 5000]);
    expect(t0).toBeGreaterThan(0);
  });
  it("a smuggler takes up to 10 shards along, each worth 10.000 $", () => {
    const b = built();
    b.shards[0] = 14;
    b.money[0] = 5_000_000;
    expect(rtApply(b, 0, { type: "queue", key: "smu", d: 1 })).toBeNull();
    for (let i = 0; i < RT.ticks + 5; i++) rtStep(b);
    const u = b.units.find((q: any) => q.team === 0 && q.w === "smu");
    expect(u).toBeTruthy();
    expect(u.sh).toBe(10);
    expect(b.shards[0]).toBeLessThanOrEqual(10);
  });
});
