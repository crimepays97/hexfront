// @ts-nocheck
import { afterEach, describe, expect, it } from "vitest";
import { groundHit, setRelief, terrainH } from "../public/terrain.js";
import { newMap } from "../public/map-data.js";
import { setHeights } from "../public/map-height.js";

// The point of the ground under the pointer on a map with hills (Bene 31.12.2026: placing and deleting on a plateau hit the wrong spot).
afterEach(() => setRelief(null));
const table = () => { const m = newMap(4000, 4000); setRelief(setHeights(m, (x, y) => (Math.hypot(x - 2000, y - 2000) < 600 ? 1000 : 0))); };
describe("ground under a ray", () => {
  it("meets the plateau, its cliff and the flat ground, always the first that is seen", () => {
    table();
    for (const [tx, ty] of [[2000, 2000], [1700, 1900], [2000, 2500], [500, 3500]]) {
      const z = terrainH(tx, ty), d = [0, -1, -1.2], s = 3000, q = groundHit(tx - d[0] * s, ty - d[1] * s, z - d[2] * s, ...d); // from the south, looking north and down
      expect(Math.hypot(q[0] - tx, q[1] - ty)).toBeLessThan(2); expect(Math.abs(q[2] - terrainH(q[0], q[1]))).toBeLessThan(1e-9);
    }
    const behind = groundHit(2000, 4000, 900, 0, -1, -0.3); // the flat ground behind the plateau is hidden: the cliff is met
    expect(behind[1]).toBeGreaterThan(2500); expect(behind[2]).toBeGreaterThan(0);
  });
  it("flat ground, and a ray into the sky", () => { setRelief(null); const q = groundHit(0, 0, 100, 1, 0, -1); expect(q[0]).toBeCloseTo(100, 0); expect(groundHit(0, 0, 100, 1, 0, 0.1)).toBe(null); });
});
