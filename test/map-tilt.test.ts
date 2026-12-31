// Buildings turned freely and curved roads in the map editor (Bene 31.12.2026; docs/features/map-editor.md).
import { describe, it, expect } from "vitest";
import { newMap, cleanMap, mapCity, mapFight, fits, roadPath, roadAt, houseOf, junctions, cutLine } from "../public/map-data.js";
import { cityBlocked, cityHit, cityPush } from "../public/city.js";
import { inside, overlap, nearest, corners } from "../public/tilt.js";
import { duelStep } from "../public/duel-sim.js";

const house = (r: number, x = 1500, y = 1000) => ({ a: "house32", x, y, r, s: 7, fl: 2 });
const map = (items: any[], more: any = {}) => cleanMap({ ...newMap(3000, 2000), items, ...more });

describe("a building turned freely", () => {
  it("leaves buildings on the quarters exactly as they were", () => {
    for (const r of [0, 90, 180, 270]) { const h: any = houseOf(house(r)); expect(h.cs).toBeUndefined(); expect([h.hw, h.hh]).toEqual(r % 180 ? [96, 146] : [146, 96]); }
  });
  it("keeps its own sizes and gets the box round it", () => {
    const h: any = houseOf(house(45));
    expect([h.ow, h.oh].sort((a, b) => a - b)).toEqual([96, 146]);
    expect(h.hw).toBeCloseTo((146 + 96) * Math.SQRT1_2, 1);
    for (const [x, y] of corners(h)) { expect(Math.abs(x - h.x)).toBeLessThanOrEqual(h.hw + 1e-6); expect(Math.abs(y - h.y)).toBeLessThanOrEqual(h.hh + 1e-6); }
  });
  it("is walls where it stands, not where the box round it is", () => {
    const city: any = mapCity(map([house(30)])), c = city[0], corner: [number, number] = [c.x + c.hw - 8, c.y - c.hh + 8];
    expect(cityHit(city, c.x, c.y)).toBe(c);
    expect(cityHit(city, ...corner)).toBeNull();
    expect(cityBlocked(city, c.x - 600, c.y, c.x + 600, c.y)).toBe(true);
    expect(cityBlocked(city, corner[0] - 5, corner[1] - 5, corner[0] + 5, corner[1] + 5)).toBe(false);
    const u = { x: c.x + 10, y: c.y + 5 }; cityPush(city, u, 12);
    expect(inside(c, u.x, u.y, 11.9)).toBe(false);
    const [nx, ny] = nearest(c, c.x + 900, c.y); expect(inside(c, nx, ny, 0.01)).toBe(true);
  });
  it("men go round it, never through it", () => {
    const f = mapFight(map([house(40)], { units: [{ k: "ak", team: 0, x: 900, y: 1000 }, { k: "ak", team: 1, x: 2100, y: 1010 }] })), c: any = f.b.city[0];
    let worst = 0; const hp = f.b.units.reduce((a: number, u: any) => a + u.hp, 0);
    for (let n = 0; n < 900 && !f.over; n++) { duelStep(f); for (const u of f.b.units) if (!u.dead && inside(c, u.x, u.y, -3)) worst++; }
    expect(worst).toBe(0);
    expect(f.b.units.reduce((a: number, u: any) => a + Math.max(0, u.hp), 0)).toBeLessThan(hp); // they found each other round the house
  });
  it("two of them lie beside each other where their walls leave room", () => {
    const m = map([house(45, 1000, 1000)]);
    expect(fits(m, house(45, 1000, 1000))).toBe(false);
    const beside = house(45, 1000 - 200 * Math.SQRT1_2, 1000 + 200 * Math.SQRT1_2); // one depth further along the slant
    expect(fits(m, beside)).toBe(true);
    expect(overlap(houseOf(house(45, 1000, 1000)) as any, houseOf(house(45, 1100, 1000)) as any)).toBe(true);
  });
});

describe("curved roads", () => {
  it("are kept with the map, junk falls away", () => {
    const m: any = map([], { roads: [{ k: "aegis", n: 9, p: [[0, 0], [500, 400], [900, 100]] }, { k: "lava", p: [[0, 0], [9, 9]] }, { k: "dirt", p: [[5, 5]] }] });
    expect(m.roads).toEqual([{ k: "aegis", n: 5, p: [[0, 0], [500, 400], [900, 100]] }]);
    expect("roads" in map([])).toBe(false);
  });
  it("run through every point; two points are a straight road at any angle", () => {
    const line = roadPath([[0, 0], [500, 400], [900, 100]]);
    for (const q of [[0, 0], [500, 400], [900, 100]]) expect(line.some(([x, y]: number[]) => x === q[0] && y === q[1])).toBe(true);
    for (const [x, y] of roadPath([[100, 100], [700, 400]])) expect(y - 100).toBeCloseTo((x - 100) / 2, 6);
  });
  it("can be found under the pointer and are no obstacle", () => {
    const m: any = map([], { roads: [{ k: "aegis", n: 1, p: [[100, 100], [900, 900]] }] });
    expect(roadAt(m, 500, 520)).toBe(0);
    expect(roadAt(m, 800, 200)).toBe(-1);
    expect(mapCity(m).length).toBe(0);
  });
});

describe("crossings", () => {
  const curve = (k: string, p: number[][], n = 2) => ({ k, n, p });
  const made = (roads: unknown[]) => cleanMap({ ...newMap(), roads });
  it("two roads that cross make one crossing with four arms", () => {
    const j = junctions(made([curve("aegis", [[400, 900], [1800, 900]]), curve("krasny", [[1100, 200], [1100, 1600]])]));
    expect(j.length).toBe(1);
    expect(j[0].arms.length).toBe(4);
    expect(Math.hypot(j[0].x - 1100, j[0].y - 900)).toBeLessThan(5);
    for (const a of j[0].arms) expect(a.mouth).toBeGreaterThan(a.h); // the arm begins outside the other road
  });
  it("a road that stops on another one makes three arms, a bend none", () => {
    const t = junctions(made([curve("aegis", [[400, 900], [1800, 900]]), curve("aegis", [[1100, 1600], [1100, 900]])]));
    expect(t.map((j) => j.arms.length)).toEqual([3]);
    expect(junctions(made([curve("aegis", [[400, 900], [1100, 900]]), curve("aegis", [[1100, 1600], [1100, 900]])])).length).toBe(0);
  });
  it("painted roads cross too, dirt roads do not", () => {
    const paint = (k: string) => {
      const m = newMap() as any;
      for (let c = 4; c <= 18; c++) for (const r of [8, 9]) m.layers.road[c * 1000 + r] = k;
      for (let r = 2; r <= 15; r++) for (const c of [10, 11]) m.layers.road[c * 1000 + r] = k;
      return cleanMap(m);
    };
    const j = junctions(paint("aegis"));
    expect(j.map((q) => q.arms.length)).toEqual([4]);
    expect(junctions(paint("dirt")).length).toBe(0);
  });
  it("takes the roads out of the crossing, so that no line or road end reaches into it", () => {
    const j: any = junctions(made([curve("aegis", [[400, 900], [1800, 900]]), curve("aegis", [[1500, 1600], [1100, 900]])])); // ends on the other at a slant
    const [through, side] = [0, 1].map((q) => cutLine([[[400, 900], [1800, 900]], [[1500, 1600], [1100, 900]]][q], j.cuts.filter((c: any) => c.q === q)));
    expect(through.length).toBe(2); // left and right of the crossing
    expect(side.length).toBe(1);
    const [x, y] = side[0][side[0].length - 1];
    expect(y).toBeGreaterThan(900 + 41); // it stops before the other road, not at its middle
    expect(Math.hypot(x - 1100, y - 900)).toBeGreaterThan(60);
  });
  it("makes a flat fork two arms, with the crossing where they have come apart", () => {
    const j: any = junctions(made([curve("aegis", [[400, 900], [2400, 900]]), curve("aegis", [[800, 900], [1400, 800], [2000, 500]])]));
    expect(j.length).toBe(1);
    expect(j[0].arms.length).toBe(3);
    expect(Math.max(...j[0].arms.map((a: any) => a.mouth))).toBeGreaterThan(200);
  });
  it("joins two roads that end at each other without markings", () => {
    const j: any = junctions(made([curve("aegis", [[400, 500], [900, 900]]), curve("aegis", [[900, 900], [1400, 500]])]));
    expect(j.length).toBe(0);
    expect(j.bends.length).toBe(1);
    expect(j.cuts.length).toBe(2);
  });
});
