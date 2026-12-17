import { describe, it, expect } from "vitest";
// @ts-ignore
import { createRt } from "../public/rt.js";
// @ts-ignore
import { simUnit, stepBattle, UNITS } from "../public/sim.js";

/** How deep the drawn hull (centre line, half width about 40) reaches into a standing house. */
const depth = (b: any, u: any) => {
  let worst = 0;
  for (let s = -1; s <= 1; s += 0.5) {
    const x = u.x + s * 50 * Math.cos(u.a ?? 0), y = u.y + s * 50 * Math.sin(u.a ?? 0);
    for (const c of b.city) if (!c.dead) worst = Math.max(worst, 40 - Math.hypot(Math.max(Math.abs(x - c.x) - c.hw, 0), Math.max(Math.abs(y - c.y) - c.hh, 0)));
  }
  return worst;
};

describe("long hulls in the town", () => {
  for (const t of ["btr", "bab"]) it(t + " drives through without clipping houses or getting stuck", () => {
    for (const seed of [1, 2, 3]) {
      const b = createRt(seed, { factions: ["krasny", "krasny"] });
      b.units = [];
      const units = [800, 1700, 2500, 3300, 4200].map((y) => { const u = simUnit(b, { t, team: 0, x: 3000, y }, 0); b.units.push(u); return u; });
      let worst = 0;
      for (let i = 0; i < 60 * 100; i++) { stepBattle(b, []); for (const u of units) if (i % 6 === 0) worst = Math.max(worst, depth(b, u)); }
      for (const u of units) expect(u.x).toBeGreaterThan(8000);
      expect(worst).toBeLessThan(8);
    }
  });
});
