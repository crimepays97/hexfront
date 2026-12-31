// The plain round the field has a hole where the field lies (public/plain-geo.js): ground lowered below it would else vanish under sand.
import { expect, it } from "vitest";
import { plainMesh } from "../public/plain-geo.js";
import { HMIN } from "../public/map-height.js";

const ring = [[50, 30], [-50, 30], [-50, -20], [50, -20]]; // not the same on both sides: a mirrored hole would show
for (const [name, outline] of [["one way round", ring], ["the other way round", [...ring].reverse()]] as const) {
  const m = plainMesh(outline as number[][]);
  /** How many faces that look up lie at field point x, z (the plain is turned by -90 degrees round x: y = -z). */
  const at = (x: number, z: number) => {
    let c = 0; const P = (i: number) => m.pos.slice(3 * i, 3 * i + 3) as number[];
    for (let i = 0; i < m.idx.length; i += 3) {
      const [a, b, d] = [P(m.idx[i]), P(m.idx[i + 1]), P(m.idx[i + 2])]; if (a[2] || b[2] || d[2]) continue;
      const s = (p: number[], q: number[]) => (q[0] - p[0]) * (-z - p[1]) - (q[1] - p[1]) * (x - p[0]);
      if (s(a, b) > 0 && s(b, d) > 0 && s(d, a) > 0) c++;
    }
    return c;
  };
  it(`leaves the field open and lies everywhere else (${name})`, () => {
    for (const [x, z] of [[0.1, 0.2], [49, 29], [-49, 29], [49, -19], [0.3, 25]]) expect(at(x, z), `${x},${z}`).toBe(0);
    for (const [x, z] of [[51.3, 3.7], [1.3, 31.1], [1.3, -21.7], [0.7, -25.2], [600.1, 300.3], [-900.7, 10.9]]) expect(at(x, z), `${x},${z}`).toBe(1);
  });
  it(`closes the rim deeper than a map can be lowered (${name})`, () => { expect(Math.min(...m.pos.filter((_: number, i: number) => i % 3 === 2))).toBeLessThan(HMIN * 0.01); });
}
