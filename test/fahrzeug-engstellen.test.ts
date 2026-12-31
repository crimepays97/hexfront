// @ts-nocheck
import { describe, expect, it } from "vitest";
import { createRt, rtStep } from "../public/rt.js";
import { simUnit } from "../public/sim.js";
import { cityPath, cityTight, cityWay } from "../public/city.js";

// A vehicle takes a way with room to spare and squeezes through a narrow place only when nothing else leads there (new Classic, Bene 31.12.2026).
/** An open field 6000 x 4000 with bare walls at x = 3000: gaps given as [from, to]. */
function field(gaps, alt = true) {
  const b = createRt(5, { probe: true, alt, factions: ["aegis", "krasny"], map: { name: "t", w: 6000, h: 4000, items: [] } });
  rtStep(b, []); b.units = [];
  let y = 0; const box = (y0, y1) => b.city.push({ x: 3000, y: (y0 + y1) / 2, hw: 100, hh: (y1 - y0) / 2, fl: 1, seed: 1, hp: Infinity, mh: Infinity, dead: false, dieTick: -1 });
  for (const [a, z] of gaps) { if (a > y) box(y, a); y = z; } if (y < 4000) box(y, 4000);
  b.city.$town = b.city.$nav = { x0: 1500, x1: 4500 }; b.city.deco = [];
  return b;
}
const crossing = (b, cls, y = 2000) => { // follows the field from the west and tells at which height it goes through the wall
  const u = { team: 0, t: "kol", x: 1600, y };
  for (let i = 0; i < 600 && u.x < 3000; i++) { const w = cityWay(b, u, cls); if (!w?.x) break; const l = Math.hypot(w.x - u.x, w.y - u.y) || 1; u.x += ((w.x - u.x) / l) * 10; u.y += ((w.y - u.y) / l) * 10; }
  return u.y;
};

describe("vehicles and narrow places", () => {
  it("two gaps: the vehicle takes the wide one further off, a man the narrow one in front of him", () => {
    const b = field([[1945, 2055], [2700, 3100]]);
    expect(crossing(b, 1)).toBeGreaterThan(2700); expect(crossing(b, 0)).toBeLessThan(2100);
    const p = cityPath(b, 1, 0, 1600, 2000, 4400, 2000); expect(Math.max(...p.map((q) => q[1]))).toBeGreaterThan(2700);
  });
  it("only a narrow gap: it still goes through", () => {
    const b = field([[1945, 2055]]); const y = crossing(b, 1); expect(y).toBeGreaterThan(1945); expect(y).toBeLessThan(2055);
  });
  it("a narrow place in the straight line is noticed, open ground is not; other modes know none of it", () => {
    const b = field([[1945, 2055], [2700, 3100]]);
    expect(cityTight(b, 1, 1600, 2000, 4400, 2000)).toBe(true); expect(cityTight(b, 1, 1600, 2900, 4400, 2900)).toBe(false); expect(cityTight(b, 0, 1600, 2000, 4400, 2000)).toBe(false);
    b.alt = false; expect(cityTight(b, 1, 1600, 2000, 4400, 2000)).toBe(false);
  });
  it("a tank drives through the town without stopping dead", () => {
    const b = createRt(5, { probe: true, alt: true, factions: ["aegis", "krasny"] }); rtStep(b, []); b.units = []; b.hz.own.fill(0); b.hz.kn[0].fill(0); for (const p of b.posts) p.own = 0;
    const us = [900, 1800, 2700, 3600].map((y) => { const u = simUnit(b, { id: b.nid++, team: 0, t: "kol", x: 1500, y }, 0); u.hp = u.mh = 1e6; b.units.push(u); return u; });
    let still = 0; const at = us.map((u) => [u.x, u.y]);
    for (let i = 1; i <= 60 * 70; i++) { b.oil = [1e7, 1e7]; rtStep(b, []); if (i % 180 === 0) us.forEach((u, k) => { if (!u.dead && !u.home && b.units.includes(u) && Math.hypot(u.x - at[k][0], u.y - at[k][1]) < 60) still++; at[k] = [u.x, u.y]; }); }
    expect(still).toBe(0); for (const u of us) expect(u.x).toBeGreaterThan(8000);
  });
});
