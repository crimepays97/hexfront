import { describe, expect, it } from "vitest";
// @ts-ignore plain JS modules
import { createRt, RT, rtApply, rtStep } from "../public/rt.js";
// @ts-ignore no type file
import { GRID } from "../public/sim.js";

// The grid only saves work: a crowded match must run exactly as it does unit against unit.
const match = (on: boolean, seed: number) => {
  GRID.on = on;
  const b = createRt(seed);
  b.money = [50_000_000, 50_000_000];
  const orders: [string, number][] = [["ak", 14], ["uzi", 8], ["pzf", 4], ["gl", 4], ["jav", 3], ["flame", 4], ["snp", 3], ["kol", 3], ["dro", 3], ["flak", 2], ["mini", 2]];
  for (const team of [0, 1] as const) {
    rtApply(b, team, { type: "build", key: "oil" });
    for (const [key, n] of orders) for (let i = 0; i < n; i++) rtApply(b, team, { type: "queue", key, d: 1 });
  }
  const seen: string[] = [];
  let most = 0;
  for (let i = 0; i < RT.ticks * 6; i++) {
    rtStep(b, []);
    if (i % 600 === 0) seen.push(JSON.stringify(b.units.map((u: any) => [u.id, u.x, u.y, u.hp, u.dead])));
    most = Math.max(most, b.units.length);
  }
  GRID.on = true;
  return { seen, most };
};

describe("spatial grid", () => {
  it("gives the same match as comparing every unit with every other", () => {
    for (const seed of [3]) {
      const fast = match(true, seed), slow = match(false, seed);
      expect(fast.most).toBeGreaterThan(120);
      expect(fast.seen).toEqual(slow.seen);
    }
  }, 120_000);
});
