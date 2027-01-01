// Undo in the map editor builds only what differs, and the editor fights with the ranges of the game (V817).
import { describe, it, expect } from "vitest";
// @ts-ignore
import { takeOver, mapFight, reachOf, newMap } from "../public/map-data.js";
// @ts-ignore
import { ALT_RES } from "../public/squad.js";
// @ts-ignore
import { simUnit, statsFor, RANGE_ALT } from "../public/sim.js";
// @ts-ignore
import { createRt, spawnOf } from "../public/rt.js";

describe("undo in the map editor", () => {
  it("names the parts that differ and keeps the others as they are", () => {
    const a: any = newMap(); a.units = [{ k: "ak", team: 0, x: 500, y: 500 }]; a.ground = { 1: "x" };
    const b = JSON.parse(JSON.stringify(a)); b.units = [];
    expect(takeOver(a, b)).toEqual(["units"]); expect(b.ground).toBe(a.ground); expect(b.items).toBe(a.items); expect(b.units).toEqual([]);
    const c = JSON.parse(JSON.stringify(b)); delete c.ground; expect(takeOver(b, c)).toEqual(["ground"]); expect("ground" in c).toBe(false);
  });
});
describe("ranges in the map editor", () => {
  it("are those of the new Classic for every card with a range of its own", () => {
    const map: any = newMap(), f = mapFight(map), b: any = createRt(1, { factions: map.sides.map((s: any) => s.fac), city: false, houses: false }); b.research = [{ ...ALT_RES }, { ...ALT_RES }];
    for (const k of Object.keys(RANGE_ALT)) { let at; try { at = spawnOf(k); } catch { at = { t: k }; } const u = simUnit(b, { id: -1, ...(at ?? { t: k }), team: 0, x: 0, y: 0 }, 0); u.card = k; expect(reachOf(f, k, 0)?.r, k).toBeCloseTo(statsFor(b, u).r, 6); }
    expect(reachOf(f, "jav", 0).r).toBeCloseTo(55 * 34, 6);
  });
});
