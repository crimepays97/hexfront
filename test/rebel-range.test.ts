// Rebels' special trait (Ben 19.12.2026): every unit gets +200 range; other factions and emplacements are untouched.
import { describe, expect, it } from "vitest";
// @ts-ignore
import { createRt } from "../public/rt.js";
// @ts-ignore
import { simUnit, WEAPONS, UNITS, statsFor } from "../public/sim.js";
// @ts-ignore
import { facMods } from "../public/factions.js";

const world = () => { const b: any = createRt(5, { factions: ["freedom", "aegis"], houses: false, city: false }); b.units = []; return b; };
const mk = (b: any, t: string, w: string | undefined, team: number) => simUnit(b, { id: b.nid++, t, w, team, x: 2000, y: 2000 }, 0);

describe("Rebel range bonus", () => {
  it("+200 for every Rebel unit, nothing for the other side", () => {
    expect(facMods("freedom").range).toBe(200);
    expect(facMods("aegis").range).toBe(0);
    const b = world();
    expect(statsFor(b, mk(b, "sol", "gue", 0)).r).toBe(WEAPONS.gue.r + 200);
    expect(statsFor(b, mk(b, "sol", "ak", 1)).r).toBe(WEAPONS.ak.r);
    expect(statsFor(b, mk(b, "sol", "rsn", 0)).r).toBe(WEAPONS.rsn.r + 200);
    expect(statsFor(b, mk(b, "sol", "gue", 0)).r).toBe(statsFor(b, mk(b, "sol", "gue", 0)).r);
  });
  it("units without a gun and emplacements keep their numbers", () => {
    const b = world();
    expect(statsFor(b, mk(b, "mg", undefined, 0)).r).toBe(UNITS.mg.r);
  });
});
