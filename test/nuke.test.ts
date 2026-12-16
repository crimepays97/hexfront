import { describe, expect, it } from "vitest";
// @ts-ignore plain JS modules
import { createRt, RT, rtApply, rtEntry, rtStep } from "../public/rt.js";
// @ts-ignore no type file
import { NUKE } from "../public/sim.js";

const run = (b: any, n: number) => { const ev: any[] = []; for (let i = 0; i < n; i++) rtStep(b, ev); return ev; };
const spawned = () => {
  const b = createRt(1);
  b.money = [5_000_000, 5_000_000];
  for (const team of [0, 1]) rtApply(b, team, { type: "queue", key: "ak", d: 1, n: 3 });
  run(b, RT.ticks + 1);
  return b;
};
const of = (b: any, team: number) => b.units.filter((u: any) => u.team === team && u.card === "ak" && !u.dead);

describe("atom bomb", () => {
  it("costs 1,000,000 and goes off after 5 s, for both sides alike", () => {
    const b = spawned(), [foe] = of(b, 1), before = b.money[0];
    expect(rtApply(b, 0, { type: "nuke", x: foe.x, y: foe.y })).toBeNull();
    expect(before - b.money[0]).toBe(1_000_000);
    expect(rtApply(b, 0, { type: "nuke", x: 1, y: 1 })).toBe("cool");
    expect(run(b, NUKE.delay * 60 - 2).some((e) => e.k === "nukehit")).toBe(false);
    // whoever stands there when it goes off, friend or foe
    const [mine] = of(b, 0), [there] = of(b, 1);
    mine.x = there.x; mine.y = there.y;
    b.nukes[0].x = there.x; b.nukes[0].y = there.y;
    const ev = run(b, 4);
    expect(ev.filter((e) => e.k === "nukehit").length).toBe(1);
    expect(ev.filter((e) => e.k === "death" && e.u.team === 1).length).toBeGreaterThan(0);
    expect(mine.dead).toBe(true);
    expect(mine.blown.nuke).toBe(1);
  });
  it("leaves the ground contaminated for 20 s: 7 % of full health a second", () => {
    const b = spawned(), [foe] = of(b, 1);
    rtApply(b, 0, { type: "nuke", x: 6000, y: 2000 });
    run(b, NUKE.delay * 60 + 1);
    const at = b.nukes[0];
    const hold = (n: number) => { for (let i = 0; i < n; i++) { foe.x = at.x; foe.y = at.y; rtStep(b, []); } };
    const full = foe.hp;
    hold(4 * 60);
    expect(full - foe.hp).toBeCloseTo(foe.mh * 0.28, 0);
    foe.x = at.x + NUKE.r + 500;
    const out = foe.hp;
    run(b, 30);
    expect(foe.hp).toBe(out);
    run(b, NUKE.secs * 60);
    const after = foe.hp;
    hold(120);
    expect(foe.hp).toBe(after);
  });
  it("is a logged order", () => {
    expect(rtEntry(10, 0, { type: "nuke", x: 10.4, y: 1 }).a).toEqual({ type: "nuke", x: 10, y: 1 });
    expect(rtEntry(10, 0, { type: "nuke", x: -5, y: 1 })).toBeNull();
  });
});
