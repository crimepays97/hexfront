// Heights of a map in the rules of a match (docs/features/gelaende-hoehen.md): a cliff stops everybody, a steep slope stops vehicles and slows men, stairs lead men over a cliff,
// a hill hides what stands behind it, and who stands higher reaches a little farther. A flat map knows nothing of all this.
import { describe, expect, it } from "vitest";
// @ts-ignore
import { SLOPE, STEP, paceAt, setHeights } from "../public/map-height.js";
// @ts-ignore
import { newMap, cleanMap, mapCity, mapFight } from "../public/map-data.js";
// @ts-ignore
import { reliefOf } from "../public/map-town.js";
// @ts-ignore
import { duelStep } from "../public/duel-sim.js";

const field = (w: number, h: number, height: ((x: number, y: number) => number) | null, units: any[], items: any[] = []) => {
  const m = newMap(w, h); m.sides.forEach((s: any) => { s.fac = null; }); m.units = units; m.items.push(...items);
  if (height) setHeights(m, height);
  return cleanMap(m);
};
/** Runs the fight for `secs` seconds and returns how far east the first unit of team 0 came. */
const march = (map: any, secs: number) => { const f = mapFight(map, 3); let far = 0; for (let i = 0; i < secs * 60 && !f.over; i++) { duelStep(f, []); far = Math.max(far, f.b.units.find((u: any) => u.team === 0)?.x ?? 0); } return far; };
const wall = (x: number) => (x <= 1500 ? 0 : x >= 1600 ? 680 : (x - 1500) * 6.8); // 20 m up within 100: a cliff right across the map
const slope = (x: number) => Math.max(0, Math.min(300, (x - 1500) * 0.6)); // steep, no cliff
const foe = { k: "mg", team: 1, x: 2800, y: 600 };

describe("heights in the rules of a match", () => {
  it("a flat map has no slope boxes and no relief; the switch makes a map with heights flat again", () => {
    const flat = mapCity(field(3000, 1200, null, []));
    expect(flat.$relief).toBeNull(); expect(flat.some((c: any) => c.cliff || c.steep)).toBe(false);
    const hilly = field(3000, 1200, wall, []), on = mapCity(hilly), off = mapCity(hilly, { relief: false });
    expect(on.$relief?.f).toBeTruthy(); expect(on.filter((c: any) => c.cliff).length).toBeGreaterThan(0);
    expect(off.$relief).toBeNull(); expect(off.some((c: any) => c.cliff || c.steep)).toBe(false);
  });

  it("a cliff stops a man and a tank; stairs lead the man over it, the tank stays below", () => {
    expect(march(field(3000, 1200, wall, [{ k: "ak", team: 0, x: 600, y: 600 }, foe]), 25)).toBeLessThan(1530);
    expect(march(field(3000, 1200, wall, [{ k: "kol", team: 0, x: 600, y: 600 }, foe]), 25)).toBeLessThan(1530);
    const stairs = [{ a: "stairs", x: 1550, y: 600, r: 90, s: 0 }];
    expect(march(field(3000, 1200, wall, [{ k: "ak", team: 0, x: 600, y: 600 }, foe], stairs), 25)).toBeGreaterThan(1650);
    expect(march(field(3000, 1200, wall, [{ k: "kol", team: 0, x: 600, y: 600 }, foe], stairs), 25)).toBeLessThan(1530);
  });

  it("a steep slope lets a man up, more slowly, and no tank", () => {
    expect(march(field(3000, 1200, slope, [{ k: "ak", team: 0, x: 600, y: 600 }, foe]), 25)).toBeGreaterThan(1700);
    expect(march(field(3000, 1200, slope, [{ k: "kol", team: 0, x: 600, y: 600 }, foe]), 25)).toBeLessThan(1530);
    const rel = reliefOf(field(3000, 1200, slope, []));
    expect(paceAt(rel, 1750, 600)).toBe(SLOPE.pace); expect(paceAt(rel, 700, 600)).toBe(1); expect(paceAt(rel, 2500, 600)).toBe(1);
    const lad = reliefOf(field(3000, 1200, wall, [], [{ a: "ladder", x: 1550, y: 600, r: 0, s: 0 }]));
    expect(paceAt(lad, 1550, 600)).toBe(STEP.ladder);
  });

  it("a hill between two riflemen hides them from each other until one has climbed it", () => {
    const two = [{ k: "ak", team: 0, x: 1150, y: 600 }, { k: "ak", team: 1, x: 1850, y: 600 }];
    const hurtAfter = (map: any, ticks: number) => { const f = mapFight(map, 3); for (let i = 0; i < ticks; i++) duelStep(f, []); return f.b.units.some((u: any) => u.hp < u.mh) || f.b.units.length < 2; };
    const ridge = (x: number) => Math.max(0, 204 - Math.abs(x - 1500) * 0.35); // 6 m, gentle on both sides
    expect(hurtAfter(field(3000, 1200, null, two), 90)).toBe(true); // in range and in sight on flat ground
    expect(hurtAfter(field(3000, 1200, ridge, two), 30)).toBe(false);
    expect(hurtAfter(field(3000, 1200, ridge, two), 20 * 60)).toBe(true); // they still find each other
  });

  it("high ground: the nest on the plateau reaches the nest below, the lower one does not reach up", () => {
    const nests = [{ k: "mg", team: 0, x: 990, y: 600 }, { k: "mg", team: 1, x: 2760, y: 600 }]; // 1770 apart, the nest shoots 1700 (50 m)
    const after = (map: any) => { const f = mapFight(map, 3); for (let i = 0; i < 6 * 60; i++) duelStep(f, []); const u = (t: number) => f.b.units.find((q: any) => q.team === t); return [u(0) ? u(0).hp / u(0).mh : 0, u(1) ? u(1).hp / u(1).mh : 0]; };
    expect(after(field(3200, 1200, null, nests))).toEqual([1, 1]);
    const [high, low] = after(field(3200, 1200, (x) => (x <= 1000 ? 680 : Math.max(0, 680 - (x - 1000) * 1.36)), nests));
    expect(high).toBe(1); expect(low).toBeLessThan(1);
  });
});
