// The fog grid was made faster in V789 (houses near an eye as plain numbers, a standing eye keeps the cells it clears). It must give the same bytes as before.
import { describe, expect, it } from "vitest";
// @ts-ignore
import { buildFogGrid } from "../public/fog.js";
// @ts-ignore
import { buildFogGrid as before } from "./fog-ref.mjs";

describe("fog grid: speed-up without a change of the picture", () => {
  it("gives the same grid as the old code while eyes stand, walk and houses fall", () => {
    let seed = 7; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    let grids = 0;
    for (let round = 0; round < 3; round++) {
      const W = 20400, H = 6100, town: any[] = Array.from({ length: 300 }, () => ({ x: 6000 + rnd() * 8400, y: 300 + rnd() * 5500, hw: 40 + rnd() * 140, hh: 40 + rnd() * 120, fl: Math.floor(rnd() * 4) }));
      const eyes = Array.from({ length: 60 }, () => ({ x: 5000 + rnd() * 10000, y: 200 + rnd() * 5700, r: 500 + rnd() * 1200, vx: 0, vy: 0, roof: rnd() < 0.08 }));
      const mA = { m: null }, mN = { m: null };
      for (let step = 0; step < 24; step++) {
        for (const e of eyes) { if (rnd() < 0.08) { e.vx = (rnd() - 0.5) * 40; e.vy = (rnd() - 0.5) * 40; } if (rnd() < 0.15) e.vx = e.vy = 0; e.x += e.vx; e.y += e.vy; } // most stand for a while, some walk
        if (step === 9 || step === 17) town[Math.floor(rnd() * town.length)].dead = true;
        if (step === 13) town[Math.floor(rnd() * town.length)].low = true;
        const holes: any[] = eyes.map((e, i) => (e.roof ? [e.x, e.y, e.r, 120 + (i % 5) * 30, town[i % town.length]] : [e.x, e.y, e.r, null, null]));
        if (step % 7 === 3) holes.push([9000, 3000, 900 * rnd()]); // a clearing that closes
        const a = before(town, holes, W, H, mA, 0.15), n = buildFogGrid(town, holes, W, H, mN, 0.15);
        expect(n.cols).toBe(a.cols); expect(n.rows).toBe(a.rows);
        let diff = 0; for (let k = 0; k < a.data.length; k++) if (a.data[k] !== n.data[k]) diff++;
        expect(diff).toBe(0); grids++;
      }
    }
    expect(grids).toBe(72);
  }, 120000);
});
