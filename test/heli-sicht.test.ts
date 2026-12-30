import { describe, it, expect } from "vitest";
// @ts-ignore plain JS modules
import { createRt, rtStep } from "../public/rt.js";
// @ts-ignore
import { simUnit } from "../public/sim.js";
// @ts-ignore
import { buildFogGrid, FOG_CELL } from "../public/fog.js";
import { RT as FOGGY } from "../public/rt.js";
FOGGY.fog = true; // these rules rest while the fog is out of the game (test/nebel-aus.test.ts)

/** An enemy 450 from a unit of side 0, deep on the far side of the town, with a house between them. */
function seen(t: string, dist: number) {
  const b = createRt(3, { factions: ["aegis", "krasny"], houses: false, city: false });
  b.units = []; const house = { x: 8000 + dist / 2, y: 2500, hw: 60, hh: 200, mh: 2000, hp: 2000, dead: false, fl: 3, id: 0 };
  b.city = [house];
  const own = simUnit(b, { id: b.nid++, t, team: 0, x: 8000, y: 2500 }, 0), foe = simUnit(b, { id: b.nid++, t: "sol", team: 1, x: 8000 + dist, y: 2500 }, 0);
  own.cd = foe.cd = 99; b.units.push(own, foe); rtStep(b);
  return !foe.hid;
}

describe("helicopters uncover 500 round them", () => {
  it("also behind a house; further out the house hides as before", () => {
    expect(seen("dro", 450)).toBe(true);
    expect(seen("dro", 900)).toBe(false);
    expect(seen("sol", 450)).toBe(false);
  });
  it("the picture clears the ground behind a house, with the wider sight of the same unit there too", () => {
    const house = { x: 600, y: 500, hw: 60, hh: 200, mh: 2000, dead: false };
    const at = (holes: number[][]) => { const g = buildFogGrid([house], holes, 2000, 1000); return g.data[Math.floor(500 / FOG_CELL) * g.cols + Math.floor(700 / FOG_CELL)]; };
    const wide = [300, 500, 1500];
    expect(at([wide])).toBeGreaterThan(150);
    expect(at([wide, [300, 500, 625, 1e6, null as any]])).toBeLessThan(90);
  });
});
