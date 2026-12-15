// Rally camp (docs/packages/sammellager.md): own units that come within its range gather in a formation and hold the position.
import { describe, expect, it } from "vitest";
import { campSlots, CAMP_RING } from "../public/camp-form.js";
import { createRt } from "../public/rt.js";
import { UNITS, stepBattle, simUnit, W, H } from "../public/sim.js";

const field = { w: W, h: H };
const mem = (list: [number, string, string?][]) => list.map(([id, t, w]) => ({ id, t, w }));

describe("camp formation", () => {
  const camp = { x: 1000, y: 2500, team: 0 };
  const members = mem([[1, "sol", "ak"], [2, "sol", "ak"], [3, "sol", "uzi"], [4, "kol"], [5, "sol", "gl"], [6, "sol", "snp"], [7, "mas"], [8, "tec"], [9, "dro"], [10, "sol", "jav"]]);
  const slots = campSlots(camp, members, field);
  it("gives every member exactly one place inside the ring", () => {
    expect(slots.size).toBe(members.length);
    for (const s of slots.values()) expect(Math.hypot(s.x - camp.x, s.y - camp.y)).toBeLessThanOrEqual(CAMP_RING + 1);
  });
  it("puts tanks in front, then the line, then support, the sniper far behind (towards the enemy = +x for team 0)", () => {
    const x = (id: number) => slots.get(id)!.x;
    expect(x(4)).toBeGreaterThan(x(1)); expect(x(7)).toBeGreaterThan(x(1)); // tanks before the infantry line
    expect(x(1)).toBeGreaterThan(x(5)); expect(x(1)).toBeGreaterThan(x(10)); // line before support
    expect(x(5)).toBeGreaterThan(x(6)); // support before the sniper
  });
  it("mirrors for team 1 and no two places coincide", () => {
    const s1 = campSlots({ ...camp, team: 1 }, members, field);
    expect(s1.get(4)!.x).toBeLessThan(s1.get(1)!.x);
    const pts = [...slots.values()].map((p) => `${Math.round(p.x)},${Math.round(p.y)}`);
    expect(new Set(pts).size).toBe(pts.length);
  });
  it("is the same every time and wraps a big row instead of leaving the ring", () => {
    const many = mem(Array.from({ length: 40 }, (_, i) => [100 + i, "sol", "ak"] as [number, string, string]));
    const a = campSlots(camp, many, field), b = campSlots(camp, many, field);
    expect([...a]).toEqual([...b]);
    for (const s of a.values()) expect(Math.hypot(s.x - camp.x, s.y - camp.y)).toBeLessThanOrEqual(CAMP_RING + 1);
  });
});

describe("camp in the simulation", () => {
  const mk = () => {
    const b: any = createRt(7);
    b.rt = true;
    return b;
  };
  it("is defined as a fortification that does not shoot", () => {
    expect(UNITS.camp.camp).toBe(1); expect(UNITS.camp.bld).toBe(1); expect(UNITS.camp.r).toBe(500); expect(UNITS.camp.d).toBe(0);
  });
  it("gathers own units in range, they stop at their place, and they march on when it falls", () => {
    const b = mk();
    b.units = []; b.city = [];
    const camp = simUnit(b, { id: 1, t: "camp", team: 0, x: 3000, y: 2500 }, 0);
    const a = simUnit(b, { id: 2, t: "sol", w: "ak", team: 0, x: 2700, y: 2500 }, 0);
    const far = simUnit(b, { id: 3, t: "sol", w: "ak", team: 0, x: 900, y: 1200 }, 0);
    b.units.push(camp, a, far);
    const ev: any[] = [];
    for (let i = 0; i < 900; i++) stepBattle(b, ev);
    expect(a.cp).toBe(1);
    expect(far.cp).toBeUndefined();
    const slotDist = Math.hypot(a.x - a.sx, a.y - a.sy);
    expect(slotDist).toBeLessThan(20); // standing on its place
    expect(Math.hypot(a.vx, a.vy)).toBeLessThan(1);
    camp.hp = 0; camp.dead = true;
    const x0 = a.x;
    for (let i = 0; i < 300; i++) stepBattle(b, ev);
    expect(a.cp).toBeUndefined();
    expect(a.x).toBeGreaterThan(x0 + 100); // on towards the enemy again
  });
});
