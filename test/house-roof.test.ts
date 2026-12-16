// Roof emplacements and the garrison stand ON the top roof of a house, not inside its smaller top storey (Ben 17.12.2026).
import { describe, it, expect } from "vitest";
import { createRt } from "../public/rt.js";
import { topBox, roofSpot, garrisonSpot, roofZ } from "../public/house-up.js";
import { Q } from "../public/sim.js";

describe("house roof", () => {
  const rt: any = createRt(7);
  const houses = (rt.city as any[]).filter((c) => !c.stall);
  it("there are houses with two or more storeys", () => { expect(houses.some((c) => c.fl >= 2)).toBe(true); });
  it("every roof spot and garrison spot lies over the top roof, at the height of the top roof", () => {
    for (const c of houses) {
      const t = topBox(c);
      expect(roofZ(c)).toBe(Q * (2 + c.fl * 58 + 1.5));
      for (const key of ["mor", "mg", "pak"]) { const p = roofSpot(c, key); expect(Math.abs(p.x - t.x)).toBeLessThanOrEqual(t.hw + 0.01); expect(Math.abs(p.y - t.y)).toBeLessThanOrEqual(t.hh + 0.01); }
      for (let s = 0; s < 5; s++) { const p = garrisonSpot(c, s); expect(Math.abs(p.x - t.x)).toBeLessThanOrEqual(t.hw + 0.01); expect(Math.abs(p.y - t.y)).toBeLessThanOrEqual(t.hh + 0.01); }
    }
  });
  it("the top roof of a multi-storey house lies inside its footprint", () => {
    for (const c of houses.filter((h) => h.fl >= 2)) { const t = topBox(c); expect(Math.abs(t.x - c.x) + t.hw).toBeLessThanOrEqual(c.hw + 0.5); expect(Math.abs(t.y - c.y) + t.hh).toBeLessThanOrEqual(c.hh + 0.5); }
  });
});
