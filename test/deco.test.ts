import { afterEach, describe, expect, it } from "vitest";
// @ts-ignore plain JS modules
import { createBattle, setDecoSource, stepBattle } from "../public/sim.js";
// @ts-ignore
import { KINDS, makeDecoIndex, decoNear } from "../public/deco.js";

const piece = (kind: string, x: number, y: number) => ({ kind, x, y, r: KINDS[kind][1], solid: !!KINDS[kind][0] });

/** a real-time field (no town) with the given decoration */
function field(units: any[], list: any[]) {
  const c = createBattle([units.filter((u) => u.team === 0), units.filter((u) => u.team === 1)], [{}, {}], 5) as any;
  c.rt = true; c.w = 11400; c.airLine = 280; c.over = false;
  for (const u of c.units) u.empty = false;
  setDecoSource(() => list);
  return c;
}
const run = (c: any, secs: number) => { for (let i = 0; i < secs * 60; i++) stepBattle(c, []); };
afterEach(() => setDecoSource(null));

describe("decoration and vehicles", () => {
  it("a tank flattens barrels, crates and tents on its way; infantry and the motorbike leave them alone", () => {
    for (const t of ["kol", "tec", "mas"]) {
      const list = [piece("barrel", 1500, 1688), piece("camp", 1900, 1690), piece("crate", 2300, 1684)];
      const c = field([{ id: 1, t, team: 0, x: 1100, y: 1688 }], list);
      run(c, 14);
      expect(Object.keys(c.dc).sort(), t).toEqual(["0", "1", "2"]);
    }
    for (const t of ["bik", "sol"]) {
      const list = [piece("barrel", 1500, 1688), piece("camp", 1900, 1690)];
      const c = field([{ id: 1, t, team: 0, x: 1100, y: 1688, w: t === "sol" ? "ak" : undefined }], list);
      run(c, 14);
      expect(c.units[0].x, t).toBeGreaterThan(2100); // it did go past
      expect(c.dc ?? {}, t).toEqual({});
    }
  });
  it("palms, trees and groves stand: every vehicle, the motorbike too, drives round them", () => {
    for (const t of ["kol", "mas", "tec", "bik"]) for (const dy of [0, 4, -9]) {
      const list = [piece("palm", 1700, 1688), piece("tree", 2300, 1688), piece("grove", 2900, 1688 + dy)];
      const c = field([{ id: 1, t, team: 0, x: 1100, y: 1688 + dy }], list);
      let near = 1e9;
      for (let i = 0; i < 20 * 60; i++) { stepBattle(c, []); const u = c.units[0]; for (const d of list) near = Math.min(near, Math.sqrt((u.x - d.x) ** 2 + (u.y - d.y) ** 2) - d.r); }
      expect(c.units[0].x, `${t} ${dy}`).toBeGreaterThan(3300);
      expect(near, `${t} ${dy}`).toBeGreaterThan(5); // never inside a piece
      expect(c.dc ?? {}).toEqual({});
    }
  });
  it("the motorbike cannot flatten small pieces, so it drives round them like a palm; and nothing stands pinned head-on in front of a palm", () => {
    for (const dy of [0, 3]) {
      const list = [piece("barrel", 1700, 1688), piece("camp", 2300, 1688), piece("crate", 2800, 1688)];
      const c = field([{ id: 1, t: "bik", team: 0, x: 1100, y: 1688 + dy }], list);
      let near = 1e9;
      for (let i = 0; i < 20 * 60; i++) { stepBattle(c, []); const u = c.units[0]; for (const d of list) near = Math.min(near, Math.sqrt((u.x - d.x) ** 2 + (u.y - d.y) ** 2) - d.r); }
      expect(c.units[0].x, "bik " + dy).toBeGreaterThan(3300);
      expect(near, "bik " + dy).toBeGreaterThan(0);
      expect(c.dc ?? {}).toEqual({});
    }
    // a technical drifting in a fight does not steer round anything: the palm only holds it off, and it slides past
    const list = [piece("palm", 1500, 1688)];
    const c = field([{ id: 1, t: "tec", team: 0, x: 1100, y: 1688 }, { id: 2, t: "kol", team: 1, x: 5000, y: 1688 }], list); // far enough that the Technical has to drive past the palm (it reaches 2720)
    run(c, 15);
    expect(c.units[0].x).toBeGreaterThan(1700);
  });
  it("without a list nothing changes: the same match with and without an empty list ends the same", () => {
    const mk = (src: any) => { const c = field([{ id: 1, t: "kol", team: 0, x: 1100, y: 1688 }, { id: 2, t: "sol", w: "ak", team: 1, x: 4000, y: 1700 }], []); setDecoSource(src); run(c, 10); return JSON.stringify(c.units.map((u: any) => [u.x, u.y, u.hp])); };
    expect(mk(() => [])).toBe(mk(null));
  });
  it("the list is searched by place", () => {
    const idx = makeDecoIndex([piece("palm", 100, 100), piece("barrel", 5000, 3000), piece("palm", 5010, 3010)]);
    const found: number[] = [];
    decoNear(idx, idx.solid, 5000, 3000, 30, (id: number) => found.push(id));
    expect(found).toEqual([2]);
  });
});
