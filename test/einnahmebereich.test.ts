// The area in which a building is taken, shaped by the map (take-area.js, Bene 31.12.2026): a circle or a shape with knots, for every building that is taken but no home.
import { describe, it, expect } from "vitest";
// @ts-ignore
import { cleanZone, areaIn, areaGap, areaBox, areaSpots, tangled, surface, boxKnots, ringKnots, nearSide } from "../public/take-area.js";
// @ts-ignore
import { newMap, cleanMap, mapCity } from "../public/map-data.js";
// @ts-ignore
import { areaAt, shapes } from "../public/map-town.js";
// @ts-ignore
import { ASSETS } from "../public/map-assets.js";
// @ts-ignore
import { createRt, rtStep } from "../public/rt.js";
// @ts-ignore
import { simUnit } from "../public/sim.js";
// @ts-ignore
import { houseIn } from "../public/houses.js";
// @ts-ignore
import { postIn } from "../public/outpost.js";
// @ts-ignore
import { targetOf, atGoal } from "../public/conquer.js";

const base = (items: any[]) => { const m = newMap(6000, 3000); m.items = items; return cleanMap(m); };
const match = (map: any) => createRt(5, { probe: true, alt: true, factions: ["aegis", "krasny"], map } as any) as any;
const man = (b: any, team: number, x: number, y: number) => { const u = simUnit(b, { id: b.nid++, t: "sol", w: "ak", team, x, y } as any, 0); b.units.push(u); return u; };
const run = (b: any, ticks: number) => { for (let i = 0; i < ticks; i++) rtStep(b, []); };

describe("the shape of an area", () => {
  it("a circle is kept between its limits, a shape needs three knots, room and an outline that does not cross itself", () => {
    expect(cleanZone({ r: 10 })).toEqual({ r: 60 }); expect(cleanZone({ r: 9999 })).toEqual({ r: 1500 }); expect(cleanZone({ r: 240.4 })).toEqual({ r: 240 });
    expect(cleanZone({ p: [[0, 0], [100, 0]] })).toBeNull();
    expect(cleanZone({ p: [[0, 0], [10, 0], [0, 10]] })).toBeNull(); // too small for a man
    expect(cleanZone({ p: [[0, 0], [200, 200], [200, 0], [0, 200]] })).toBeNull(); // a bow tie
    expect(cleanZone({ p: [[-100, -100], [100, -100], [100, 100], [-100, 100], [-100, 100]] })).toEqual({ p: [[-100, -100], [100, -100], [100, 100], [-100, 100]] });
    expect(cleanZone({ p: [[-9000, 0], [100, -100], [100, 100]] })!.p[0]).toEqual([-1500, 0]);
    expect(cleanZone(null)).toBeNull(); expect(cleanZone({ p: "x" })).toBeNull();
    expect(tangled(boxKnots(150, 100, 90))).toBe(false); expect(surface(ringKnots(200))).toBeGreaterThan(100000);
  });
  it("inside, outside and how deep; the nearest side of a shape", () => {
    const c = { x: 500, y: 500, r: 100 }, s = { p: [[0, 0], [400, 0], [400, 200], [200, 200], [200, 400], [0, 400]] }; // an L
    expect(areaIn(c, 590, 500)).toBe(true); expect(areaIn(c, 590, 500, 20)).toBe(false); expect(areaIn(c, 610, 500)).toBe(false); expect(areaGap(c, 700, 500)).toBeCloseTo(100);
    expect(areaIn(s, 100, 300)).toBe(true); expect(areaIn(s, 300, 300)).toBe(false); expect(areaIn(s, 300, 100)).toBe(true);
    expect(areaIn(s, 190, 300, 20)).toBe(false); expect(areaIn(s, 100, 300, 20)).toBe(true);
    expect(areaGap(s, 300, 300)).toBeCloseTo(100); expect(areaGap(s, 100, 100)).toBe(0);
    expect(areaBox(s)).toEqual([0, 400, 0, 400]); expect(nearSide(s.p, 410, 100)[0]).toBe(1);
  });
  it("the places to stand keep off walls; an area with no room has none", () => {
    const s = { x: 0, y: 0, r: 200 }, half = areaSpots(s, (x: number) => x > 0);
    expect(half.list.length).toBeGreaterThan(10); expect(half.list.every(([x]: number[]) => x > 0)).toBe(true); expect(half.hold).toBe(12);
    expect(areaSpots({ x: 0, y: 0, r: 200 }, () => false).list).toEqual([]);
    expect(areaSpots({ p: [[0, 0], [300, 0], [300, 24], [0, 24]] }, () => true).hold).toBeLessThan(12); // a narrow strip: nearer the rim
  });
});

describe("the area of a building on a map", () => {
  it("homes keep their area, every other building that is taken and the great radio tower can be shaped", () => {
    expect(shapes(ASSETS.house22)).toBe(false); expect(shapes(ASSETS.cottage)).toBe(false); expect(shapes(ASSETS.slab)).toBe(false);
    for (const id of ["hospital", "bazaar", "factory", "bank", "bigMast"]) expect(shapes(ASSETS[id]), id).toBe(true);
    expect(shapes(ASSETS.radioMast)).toBe(false); expect(shapes(ASSETS.cityWall)).toBe(false);
    const m = base([{ a: "house22", x: 1000, y: 1000, r: 0, s: 1, zone: { r: 300 } }, { a: "hospital", x: 3000, y: 1500, r: 0, s: 1, fl: 4, zone: { r: 300 } }, { a: "bank", x: 4500, y: 1500, r: 0, s: 1, zone: { p: [[0, 0], [1, 1]] } }]);
    expect(m.items.map((i: any) => i.zone)).toEqual([undefined, { r: 300 }, undefined]);
  });
  it("the knots of a shape turn with their building", () => {
    const i = { a: "hospital", x: 3000, y: 1500, r: 90, s: 1, zone: { p: [[300, 0], [300, 100], [-300, 100], [-300, 0]] } };
    expect(areaAt(i).p).toEqual([[3000, 1800], [2900, 1800], [2900, 1200], [3000, 1200]]);
    expect(areaAt({ ...i, zone: { r: 250 } })).toEqual({ x: 3000, y: 1500, r: 250 }); expect(areaAt({ ...i, zone: undefined })).toBeNull();
    const city = mapCity(base([i]));
    expect(city.find((c: any) => c.item === 0).area.p.length).toBe(4);
  });
});

describe("taking a building with an area of its own", () => {
  // a hospital in the middle; its area is a square court 500 to its west, well away from its walls (and out of reach of the enemy's nests)
  const court = { p: [[-800, -150], [-500, -150], [-500, 150], [-800, 150]] };
  const map = (zone: any) => base([{ a: "hospital", x: 3000, y: 1500, r: 0, s: 1, fl: 4, ...(zone ? { zone } : {}) }]);
  it("only the shaped area counts: a man at the wall takes nothing, a man in the court does", () => {
    const b = match(map(court)), k = 0;
    expect(b.hz.ar[k].p.length).toBe(4); expect(houseIn(b, k, 2350, 1500)).toBe(true); expect(houseIn(b, k, 2750, 1500)).toBe(false);
    const at = man(b, 0, 2750, 1500); at.wait = 1; run(b, 60); expect(b.hz.ct[k]).toBe(-1); // right at the wall, inside the usual 90: not in the court
    at.x = 2350; at.y = 1500; run(b, 30); expect(b.hz.ct[k]).toBe(0); expect(b.hz.cs[k]).toBeGreaterThan(0);
  });
  it("without a zone the same map takes as ever", () => {
    const b = match(map(null)); expect(b.hz.ar).toBeUndefined();
    man(b, 0, 2750, 1500); run(b, 30); expect(b.hz.ct[0]).toBe(0);
  });
  it("a man with nothing else to do walks into the court and stays there until the house is his", () => {
    const b = match(map(court)), u = man(b, 0, 2650, 1750);
    let own = -1; for (let i = 0; i < 60 * 60 && own < 0; i++) { rtStep(b, []); own = b.hz.own[0]; }
    expect(own).toBe(0); expect(houseIn(b, 0, u.x, u.y)).toBe(true);
  });
  it("both sides in the court: nothing moves, and they go for each other", () => {
    const b = match(map(court)); man(b, 0, 2260, 1500); man(b, 1, 2440, 1500); run(b, 7);
    expect(b.hz.cm[0]).toBe(true); expect(b.hz.ct[0]).toBe(-1);
  });
  it("an area without room for a man (all of it inside the walls) does not count", () => {
    const b = match(map({ p: [[-60, -60], [60, -60], [60, 60], [-60, 60]] }));
    expect(b.hz.ar).toBeUndefined(); man(b, 0, 2750, 1500); run(b, 30); expect(b.hz.ct[0]).toBe(0);
  });
  it("a unit sent to the house stands in the court", () => {
    const b = match(map(court)), g = targetOf(b, "h0");
    expect(g.ar).toBe(b.hz.ar[0]); expect(atGoal(b, g, 2350, 1500)).toBe(true); expect(atGoal(b, g, 2750, 1500)).toBe(false);
  });
});

describe("the great radio tower with an area of its own", () => {
  const map = (zone: any) => base([{ a: "bigMast", x: 3000, y: 1500, r: 0, s: 1, ...(zone ? { zone } : {}) }]);
  it("a larger circle takes from farther away, a shape only inside it", () => {
    const wide = match(map({ r: 600 })), z = wide.posts[0];
    expect(z.area).toEqual({ x: 3000, y: 1500, r: 600 }); expect(postIn(z, 2450, 1500)).toBe(true); expect(postIn(match(map(null)).posts[0], 2450, 1500)).toBe(false);
    const u = man(wide, 0, 2450, 1500); u.wait = 1; run(wide, 12); expect(z.take).toBe(0);
    const yard = match(map({ p: [[-600, -200], [-200, -200], [-200, 200], [-600, 200]] })), y = yard.posts[0];
    const a = man(yard, 0, 3000, 1750); a.wait = 1; run(yard, 12); expect(y.take).toBe(-1); // beside the tower, in its usual circle: not in the yard
    a.x = 2600; a.y = 1500; run(yard, 12); expect(y.take).toBe(0);
    expect(atGoal(yard, targetOf(yard, "p0"), 2600, 1500)).toBe(true); expect(atGoal(yard, targetOf(yard, "p0"), 3000, 1750)).toBe(false);
  });
  it("a man with nothing else to do walks into the yard and takes the tower", () => {
    const b = match(map({ p: [[-600, -200], [-200, -200], [-200, 200], [-600, 200]] })), u = man(b, 0, 3000, 1800);
    for (let i = 0; i < 60 * 150 && b.posts[0].own < 0; i++) rtStep(b, []);
    expect(b.posts[0].own).toBe(0); expect(postIn(b.posts[0], u.x, u.y)).toBe(true);
  });
});
