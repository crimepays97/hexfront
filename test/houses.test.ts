// Houses as the objective (docs/packages/haeuser-flaggen.md): taking, points, bonuses, ruins, fog knowledge, breakthrough, target.
import { describe, expect, it, onTestFinished } from "vitest";
// @ts-ignore rt.js has no type file
import { createRt, rtAdvance, rtApply, rtStep, rate, RT, strength } from "../public/rt.js";
// @ts-ignore
import { incomeParts } from "../public/money-info.js";
// @ts-ignore
import { scoreInfo } from "../public/match-info.js";
// @ts-ignore
import { scoreModel } from "../public/console-view.js";
// @ts-ignore
import { HOUSE, goalOf, houseGoal, houseReach, houseValue } from "../public/houses.js";

const run = (b: any, secs: number) => rtAdvance(b, b.tick + Math.round(secs * 60));
/** A match without start nests; the house in the middle of the town is the test house. */
function world(seed = 7) {
  const b: any = createRt(seed);
  b.units = [];
  const mid = RT.w / 2;
  const k = b.hz.ids.reduce((best: number, id: number, i: number) => (Math.abs(b.city[id].x - mid) < Math.abs(b.city[b.hz.ids[best]].x - mid) ? i : best), 0);
  return { b, k, c: b.city[b.hz.ids[k]] };
}
const man = (b: any, team: number, x: number, y: number) => {
  const u: any = { id: b.nid++, t: "sol", w: "ak", team, x, y, hp: 1e7, mh: 1e7, cd: 999, ret: 0, crew: [], empty: false, dead: false, home: false, flee: false };
  b.units.push(u);
  return u;
};
const at = (c: any) => [c.x, c.y + c.hh + 40]; // inside the area: 40 from the wall

describe("houses", () => {
  it("there are houses to take, no stalls", () => {
    const { b } = world();
    expect(b.hz.ids.length).toBeGreaterThan(30);
    expect(b.hz.ids.every((id: number) => !b.city[id].stall)).toBe(true);
  });
  it("a side alone in the area takes the house after 3 s, not before; it then pays a point per second", () => {
    const { b, k, c } = world();
    const [x, y] = at(c);
    man(b, 0, x, y);
    run(b, 2.5);
    expect(b.hz.own[k]).toBe(-1);
    run(b, 1);
    expect(b.hz.own[k]).toBe(0);
    expect(b.hz.n[0]).toBeGreaterThanOrEqual(1); // the area can reach a neighbouring house as well
    expect(b.hz.n[1]).toBe(0);
    const p = b.town[0], held = b.hz.n[0];
    run(b, 20); // the ticker pays once in 20 s: 1 point a house (0.05 per second)
    expect(b.town[0] - p).toBeGreaterThanOrEqual(1 * held - 0.01);
    expect(b.town[0] - p).toBeLessThan(1 * (held + 3) * 1.2 + 1);
    expect(b.town[1]).toBe(0);
  });
  it("units of both sides in the area: the counter stands still, nobody takes it", () => {
    const { b, k, c } = world();
    const [x, y] = at(c);
    man(b, 0, x, y); man(b, 1, x + 10, y + 10);
    run(b, 6);
    expect(b.hz.own[k]).toBe(-1);
  });
  it("the enemy takes it over, also when it has fallen in (the flag then stands on the heap)", () => {
    const { b, k, c } = world();
    const [x, y] = at(c);
    const a = man(b, 0, x, y);
    run(b, 3.5);
    expect(b.hz.own[k]).toBe(0);
    a.dead = true;
    c.dead = true; c.dieTick = b.tick;
    man(b, 1, x, y);
    run(b, 3.5);
    expect(b.hz.own[k]).toBe(1);
  });
  it("outside the area nothing counts", () => {
    const { b, k, c } = world();
    man(b, 0, c.x, c.y + c.hh + HOUSE.zone + 30);
    run(b, 6);
    expect(b.hz.own[k]).toBe(-1);
  });
  it("more than 50 % of the houses: +10 % points; more than 80 %: +20 %; the side with more houses gets the income bonus", () => {
    const { b } = world();
    const n = b.hz.ids.length;
    const set = (own0: number) => { b.hz.own.fill(-1); for (let k = 0; k < own0; k++) b.hz.own[k] = 0; };
    const worth = (own0: number) => b.hz.val.slice(0, own0).reduce((a: number, v: number) => a + v, 0);
    const rate = () => { b.town = [0, 0]; b.over = false; run(b, 20); return b.town[0] / 20; };
    set(Math.floor(n * 0.4)); const r40 = rate();
    expect(b.hz.mult[0]).toBe(1);
    set(Math.floor(n * 0.6)); const r60 = rate();
    expect(b.hz.mult[0]).toBe(1.1);
    expect(Math.abs(r60 - worth(Math.floor(n * 0.6)) * 1.1 * 0.05)).toBeLessThan(0.08);
    set(Math.floor(n * 0.9)); rate();
    expect(b.hz.mult[0]).toBe(1.2);
    expect(Math.abs(r40 - worth(Math.floor(n * 0.4)) * 0.05)).toBeLessThan(0.08);
    expect(b.holder).toBe(0);
    expect(b.bonusOf).toEqual([true, false]);
    b.hz.own.fill(-1); run(b, 1);
    expect(b.holder).toBeNull();
  });
  it("the new Classic pays no extra points for many houses, and says so nowhere (Bene 01.01.2027)", () => {
    for (const share of [0.45, 0.6, 1]) {
      const b = createRt(5, { factions: ["aegis", "krasny"], probe: true, alt: true }) as any, n = b.hz.ids.length, own = Math.floor(n * share);
      b.hz.own.fill(-1); for (let k = 0; k < own; k++) b.hz.own[k] = 0;
      for (let i = 0; i < HOUSE.every * 60 + 1; i++) rtStep(b, []);
      expect(b.hz.mult).toEqual([1, 1]);
      expect(b.town[0]).toBeCloseTo(b.hz.v[0], 5); // one payout: the plain value of the houses
      for (const lang of ["de", "en"]) expect(JSON.stringify(scoreInfo(b, 0, lang))).not.toMatch(/80 %/);
    }
    for (const lang of ["de", "en"]) { const tip = (alt: boolean) => (scoreModel({ lang, me: 0, alive: [0, 0], alt } as any) as any).townTip; expect(tip(true)).not.toMatch(/80 %|\(\)/); expect(tip(false)).toMatch(/80 %/); }
  });
  it("the new Classic: more than half of the houses pays +10 % income, added to the +10 % of the square", () => {
    const b = createRt(5, { factions: ["aegis", "krasny"], probe: true, alt: true }) as any, n = b.hz.ids.length, base = rate(b, 0);
    const hold = (k: number) => { b.hz.own.fill(-1); for (let i = 0; i < k; i++) b.hz.own[i] = 0; for (let i = 0; i < 6; i++) rtStep(b, []); return rate(b, 0) / base; };
    expect(hold(Math.floor(n / 2))).toBeCloseTo(1, 6); // exactly half (or just under): nothing
    expect(scoreInfo(b, 0, "de").sheet).not.toContain("mi-gold");
    expect(hold(Math.floor(n / 2) + 1)).toBeCloseTo(1.1, 6);
    expect(hold(n)).toBeCloseTo(1.1, 6);
    b.hz.own.fill(1); for (let i = 0; i < n * 0.4; i++) b.hz.own[i] = i < n * 0.25 ? 0 : -1; for (let i = 0; i < 6; i++) rtStep(b, []); expect(rate(b, 0) / base).toBeCloseTo(1, 6);
    expect(b.plaza).toBeUndefined(); b.plaza = { x0: -9, x1: -9, y0: -9, y1: -9, own: 0, take: -1, p: 0, lock: 0, both: false }; // the maps of today have no square, older ones and those of the community do
    expect(hold(0)).toBeCloseTo(1.1, 6); expect(hold(n)).toBeCloseTo(1.2, 6);
    expect(incomeParts(b, 0).reduce((a: number, x: any) => a + x.v, 0)).toBeCloseTo(rate(b, 0), 6);
    expect(incomeParts(b, 0).map((x: any) => x.k)).toEqual(expect.arrayContaining(["bonus", "half"]));
    b.plaza.own = 1; hold(n); expect(b.bonusOf).toEqual([false, true]); expect(rate(b, 0) / base).toBeCloseTo(1.1, 6);
  });
  it("a small house is worth 1, a large one 2, industry 3; the target is all of them times 40", () => {
    const at = (c: any) => houseValue([c], c);
    expect([at({ fl: 1 }), at({ fl: 3 }), at({ fl: 2, zone: "city" }), at({ fl: 1, zone: "industry" })]).toEqual([1, 2, 2, 3]);
    const { b } = world(), sum = b.hz.val.reduce((a: number, v: number) => a + v, 0);
    expect(Math.abs(goalOf(b) - sum * 40)).toBeLessThanOrEqual(250);
    expect(goalOf(b) % 500).toBe(0);
  });
  it("the first side to the target wins; the higher one when both are over", () => {
    const { b } = world();
    const goal = goalOf(b);
    b.town = [goal - 0.01, 10];
    b.hz.own[0] = 0; b.hz.n = [1, 0];
    run(b, 21); // the next payout of the ticker
    expect(b.over).toBe(true);
    expect(b.winner).toBe(0);
    expect(strength(b).town[0]).toBeGreaterThanOrEqual(goal);
  });
  it("the owner of a far house stays unknown to the enemy while it is in the fog, and is learnt when a unit sees it", () => {
    (RT as any).fog = true; onTestFinished(() => { (RT as any).fog = false; }); // the rule rests while the fog is out of the game
    const { b, k, c } = world();
    b.gnss = [false, false];
    const [x, y] = at(c);
    man(b, 1, x, y); // the enemy (team 1) takes it
    run(b, 3.5);
    expect(b.hz.own[k]).toBe(1);
    expect(b.hz.kn[1][k]).toBe(1);
    expect(b.hz.kn[0][k]).toBe(-1); // team 0 has not seen it
    b.units = [];
    man(b, 0, c.x, c.y + c.hh + 300); // a unit of team 0 sees it from near
    run(b, 1);
    expect(b.hz.kn[0][k]).toBe(1);
  });
  it("a unit with no enemy in sight walks to a house it does not hold and stays in its area until it is taken", () => {
    const { b, k, c } = world(9);
    const u = man(b, 0, c.x - 900, c.y);
    u.cd = 0.5; // can shoot, nobody to shoot at
    run(b, 40);
    expect(b.hz.own.filter((o: number) => o === 0).length).toBeGreaterThanOrEqual(1);
    expect(u.home).toBe(false);
  });
  it("a ground unit that gets into the enemy end strip is used up and pays by tier; aircraft cannot", () => {
    const { b } = world();
    b.hz.ids.length = 0; // no house to take: it marches on
    const u = man(b, 0, RT.w - RT.zone - 400, RT.h / 2 + 900);
    run(b, 20);
    expect(u.home).toBe(true);
    expect(b.town[0]).toBeGreaterThanOrEqual(HOUSE.through[1]);
    expect(b.over).toBe(false);
  });
  it("houseGoal only picks houses in reach: far away there is none and the unit marches on", () => {
    const { b, c } = world();
    const u: any = man(b, 0, c.x, c.y - c.hh - 40);
    expect(houseGoal(b, u)).not.toBeNull();
    const far: any = man(b, 0, -400, RT.h / 2);
    expect(houseReach(b, far)).toBeLessThan(3000);
    for (const id of b.hz.ids) { const h = b.city[id]; if (Math.hypot(h.x - far.x, h.y - far.y) <= houseReach(b, far) + 600) b.hz.kn[0][b.hz.ids.indexOf(id)] = 0; }
    expect(houseGoal(b, far)).toBeNull();
  });
  it("houseGoal needs a taker: aircraft and emplacements get none", () => {
    const { b } = world();
    const [hx, hy] = at(b.city[b.hz.ids[0]]);
    const u: any = man(b, 0, hx, hy);
    expect(houseGoal(b, u)).not.toBeNull();
    u.t = "mg";
    expect(houseGoal(b, u)).toBeNull();
  });
});

describe("complexes (Ben 17.12.2026: a plot of several buildings is taken once and pays once)", () => {
  it("buildings that men cannot walk between belong together; the main building is the biggest; every building is in exactly one complex", () => {
    const { b } = world();
    const all = b.hz.mem.flat();
    expect(new Set(all).size).toBe(all.length);
    expect(all.length).toBe(b.city.filter((c: any) => !c.stall).length);
    expect(b.hz.mem.some((m: number[]) => m.length > 1)).toBe(true);
    b.hz.mem.forEach((m: number[], k: number) => { expect(m).toContain(b.hz.ids[k]); expect(Math.max(...m.map((i) => b.city[i].hw * b.city[i].hh))).toBe(b.city[b.hz.ids[k]].hw * b.city[b.hz.ids[k]].hh); });
  });
  it("standing near the second building of a complex takes the whole complex once; points count once", () => {
    const { b } = world();
    const k = b.hz.mem.findIndex((m: number[]) => m.length > 1);
    const other = b.city[b.hz.mem[k].find((i: number) => i !== b.hz.ids[k])];
    man(b, 0, other.x, other.y + other.hh + 40);
    run(b, 3.5);
    expect(b.hz.own[k]).toBe(0);
    expect(b.hz.n[0]).toBeGreaterThanOrEqual(1);
    const held = b.hz.n[0], p = b.town[0];
    run(b, 20);
    expect(b.town[0] - p).toBeGreaterThanOrEqual(1 * held - 0.01);
    expect(b.town[0] - p).toBeLessThan(1 * (held + 2) * 1.2 + 1); // not once per building
  });
  it("a ruin stays part of its complex", () => {
    const { b } = world();
    const k = b.hz.mem.findIndex((m: number[]) => m.length > 1);
    for (const i of b.hz.mem[k]) b.city[i].dead = true;
    const c = b.city[b.hz.ids[k]];
    man(b, 1, c.x, c.y + c.hh + 40);
    run(b, 3.5);
    expect(b.hz.own[k]).toBe(1);
  });
});

describe("two enemies in the area of one house (Bene 18.12.2026)", () => {
  it("do not wait: each goes for the other until one has fallen", () => {
    const { b, k, c } = world();
    const a = man(b, 0, c.x - c.hw - 60, c.y), e = man(b, 1, c.x + c.hw + 60, c.y); // opposite sides of the house: the walls hide them from each other
    a.hp = e.hp = 60; a.mh = e.mh = 60; a.cd = e.cd = 0; // they can die now
    a.hf = e.hf = null;
    const x0 = [a.x, e.x];
    run(b, 1);
    expect(b.hz.cm[k]).toBe(true); // contested
    let moved = false;
    for (let i = 0; i < 60 * 40 && !(a.dead || e.dead); i++) { rtAdvance(b, b.tick + 1); if (Math.abs(a.x - x0[0]) > 40 || Math.abs(e.x - x0[1]) > 40 || Math.abs(a.y - c.y) > 40) moved = true; }
    expect(moved).toBe(true);
    expect(a.dead || e.dead).toBe(true);
  });
});
