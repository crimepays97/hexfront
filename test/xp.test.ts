import { describe, it, expect } from "vitest";
// @ts-ignore plain JS modules
import { createRt, rtAdvance } from "../public/rt.js";
// @ts-ignore
import { statsFor } from "../public/sim.js";
// @ts-ignore
import { vetStep } from "../public/probe-army.js";
// @ts-ignore
import { XP, rankOf } from "../public/xp.js";

describe("levels of the new Classic", () => {
  const man = () => ({ id: 901, t: "sol", w: "ass", team: 0, x: 500, y: 500, hp: 100, mh: 100, born: 0 });
  const step = (b: any, u: any, kills: number) => { b.stat[u.id] = { dmg: 0, kills }; b.tick = 6; vetStep(b, []); };
  it("II after two kills, III after five: +20 % health and +10 % speed each, no veteran", () => {
    const b = createRt(3, { factions: ["aegis", "krasny"], probe: true, alt: true }), u: any = man();
    b.units.push(u);
    const s = statsFor(b, u).s;
    step(b, u, 1); expect([u.xl, u.mh]).toEqual([undefined, 100]);
    step(b, u, 2); expect([u.xl, Math.round(u.mh), Math.round(u.hp)]).toEqual([2, 120, 120]);
    u.hp = 50; step(b, u, 5); expect([u.xl, Math.round(u.mh), Math.round(u.hp), u.vet]).toEqual([3, 140, 70, undefined]);
    expect(statsFor(b, u).s).toBeCloseTo(s * (1 + 2 * XP.spd));
    expect(b.stat[u.id].lv).toBe(3); expect(rankOf(u).next).toBeNull();
  });
  it("leaves Endless Spawn 20s with its veterans", () => {
    const b = createRt(3, { factions: ["aegis", "krasny"], probe: true }), u: any = man();
    b.units.push(u); step(b, u, 5);
    expect([u.vet, u.xl]).toEqual([1, undefined]);
  });
});
