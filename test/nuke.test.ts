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
    expect(rtApply(b, 0, { type: "nuke", x: 1, y: 1 })).toBe("used");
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
    b.units = [foe]; // only the fallout: with the longer ranges the nests would shoot him as well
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
  const wave = (b: any) => { const n = { id: b.nid++, team: 0, x: 3000, y: 2500, tick: b.tick - NUKE.delay * 60 }; b.nukes = [n]; return n; };
  const put = (b: any, team: number, d: number, hp: number) => { const u = { ...b.units.find((o: any) => o.card === "ak"), id: b.nid++, team, x: 3000 + d, y: 2500, hp, mh: Math.max(hp, 100), dead: false }; b.units.push(u); return u; };
  it("sends out a wave: up to 4500 away, friend and foe below 1000 health die, the others stand it", () => {
    const b = spawned(); b.units = b.units.filter((u: any) => u.card === "ak");
    const near = put(b, 1, 1500, 999), own = put(b, 0, 3000, 200), tough = put(b, 1, 3000, 4000), out = put(b, 1, 5200, 100);
    wave(b); run(b, 10);
    expect(near.dead).toBe(false); // it takes its time to get there
    run(b, 120);
    expect([near.dead, own.dead, tough.dead, out.dead]).toEqual([true, true, false, false]);
    expect(near.blown.nuke).toBe(1);
  });
  it("brings down the houses in its way, one after the other, and only those", () => {
    const b = spawned(), s = wave(b), far = (c: any) => Math.hypot(Math.max(Math.abs(s.x - c.x) - c.hw, 0), Math.max(Math.abs(s.y - c.y) - c.hh, 0));
    const ev = run(b, 130), fell = ev.filter((e) => e.k === "bld");
    expect(fell.length).toBeGreaterThan(20);
    for (const c of b.city) expect(!!c.dead, `house at ${far(c)}`).toBe(far(c) <= NUKE.wave.r);
    expect(new Set(b.city.filter((c: any) => c.dead).map((c: any) => c.dieTick)).size).toBeGreaterThan(5);
  });
  it("nobody who runs towards the front slips through", () => {
    const b = spawned(), u = put(b, 1, 2600, 300); wave(b);
    for (let i = 0; i < 130; i++) { if (!u.dead) u.x -= 3; rtStep(b, []); }
    expect(u.dead).toBe(true);
  });
});
