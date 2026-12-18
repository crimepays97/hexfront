import { describe, it, expect } from "vitest";
// @ts-ignore
import { createRt, rtStep } from "../public/rt.js";
// @ts-ignore
import { simUnit } from "../public/sim.js";

/** How deep a point of the hull reaches into a standing house (hull half width 17, nose and tail 28 out). */
const depth = (b: any, u: any) => {
  let worst = 0;
  for (let s = -1; s <= 1; s += 0.5) {
    const x = u.x + s * 28 * Math.cos(u.a ?? 0), y = u.y + s * 28 * Math.sin(u.a ?? 0);
    for (const c of b.city) if (!c.dead && !c.stall) worst = Math.max(worst, 17 - Math.hypot(Math.max(Math.abs(x - c.x) - c.hw, 0), Math.max(Math.abs(y - c.y) - c.hh, 0)));
  }
  return worst;
};

describe("Cartel cars in the town", () => {
  for (const t of ["nar", "bsv"]) it(t + " does not clip houses or zig-zag", () => {
    for (const seed of [1, 2, 3]) {
      const b: any = createRt(seed, { factions: ["cartel", "aegis"] });
      b.units = [];
      const us = [900, 1800, 2600, 3500].map((y) => { const u = simUnit(b, { id: b.nid++, t, team: 0, x: 3000, y }, 0); if (t === "bsv") u.cargo = []; b.units.push(u); return u; });
      if (t === "nar") { const f = simUnit(b, { id: b.nid++, t: "sol", w: "ak", team: 1, x: 9000, y: 2500 }, 0); f.hp = f.mh = 1e7; b.units.push(f); }
      let worst = 0, flips = 0, prev = us.map((u) => u.a ?? 0);
      for (let i = 0; i < 60 * 40; i++) {
        rtStep(b);
        us.forEach((u, j) => { if (i % 6 === 0) worst = Math.max(worst, depth(b, u)); const a = u.a ?? 0, d = a - prev[j]; if (Math.abs(d) > 0.5 && Math.abs(d) < 3) flips++; prev[j] = a; });
      }
      expect(worst).toBeLessThan(8);
      expect(flips).toBeLessThan(40);
    }
  });
});
