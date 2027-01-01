// The turning model of the info window is never cut off (Bene 01.01.2027).
import { describe, expect, it } from "vitest";
// @ts-ignore
import { frameOf, slim } from "../public/model-frame.js";

const TILT = 0.38, TY = Math.tan((15 * Math.PI) / 180);
/** The largest share of the half picture any corner of a box reaches during one turn. */
function reach([w, h, d]: number[], aspect: number, shift = 0) {
  const pts: number[][] = [], rings: number[] = [];
  for (const x of [shift - w / 2, shift + w / 2]) for (const y of [0, h]) for (const z of [-d / 2, d / 2]) { pts.push([x, y, z]); rings.push(Math.hypot(x, z), y); }
  const fr = frameOf(rings, TILT, TY, TY * aspect), c = Math.cos(TILT), s = Math.sin(TILT);
  let most = 0;
  for (let a = 0; a < 6.3; a += 0.02) for (const [x, y, z] of pts) {
    const near = x * Math.cos(a) + z * Math.sin(a), side = -x * Math.sin(a) + z * Math.cos(a), up = y - fr.y, depth = fr.dist - near * c - up * s;
    expect(depth).toBeGreaterThan(0);
    most = Math.max(most, Math.abs(side) / (depth * TY * aspect), Math.abs(up * c - near * s) / (depth * TY));
  }
  return most;
}
describe("frame of a turning model", () => {
  it("keeps long, tall and off-centre shapes inside the picture and still fills it", () => {
    const shapes: [number[], number][] = [[[6, 1, 1], 0], [[1, 5, 1], 0], [[3, 2, 2], 1], [[300, 40, 200], 0]];
    const r: number[] = []; for (let i = 0; i < 4000; i++) r.push(Math.abs(Math.sin(i * 1.7)) * 3, (i % 211) / 50);
    expect(slim(r).length).toBeLessThan(400); expect(frameOf(slim(r), TILT, TY, TY).dist).toBeGreaterThanOrEqual(frameOf(r, TILT, TY, TY).dist - 1e-6);
    for (const aspect of [112 / 164, 1, 270 / 144]) for (const [size, shift] of shapes) {
      const m = reach(size, aspect, shift);
      expect(m).toBeLessThanOrEqual(0.93);
      expect(m).toBeGreaterThan(0.6);
    }
  });
});
