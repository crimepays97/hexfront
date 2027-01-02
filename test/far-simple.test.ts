import { describe, expect, it } from "vitest";
// @ts-ignore plain JS module
import { CELL, outside, STAGES, simplify, stageOf } from "../public/far-simple.js";

// A box as the models have it: no index, every face its own normal, one colour; each face cut into n x n squares.
const box = (w: number, h: number, d: number, n: number, at = [0, 0, 0], col = [0.2, 0.4, 0.6]) => {
  const pos: number[] = [], nor: number[] = [], rgb: number[] = [], s = [w / 2, h / 2, d / 2];
  for (let ax = 0; ax < 3; ax++) for (const side of [1, -1]) {
    const u = (ax + 1) % 3, v = (ax + 2) % 3;
    const p = (i: number, j: number) => { const q = [0, 0, 0]; q[ax] = side * s[ax]; q[u] = (i / n * 2 - 1) * s[u] * side; q[v] = (j / n * 2 - 1) * s[v]; return q.map((x, k) => x + at[k]); };
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { pos.push(...p(i + a, j + b)); const q = [0, 0, 0]; q[ax] = side; nor.push(...q); rgb.push(...col); }
  }
  return { position: { array: new Float32Array(pos), size: 3 }, normal: { array: new Float32Array(nor), size: 3 }, color: { array: new Float32Array(rgb), size: 3 } };
};
const join = (a: any, b: any) => Object.fromEntries(Object.keys(a).map((k) => [k, { size: a[k].size, array: new Float32Array([...a[k].array, ...b[k].array]) }]));

describe("simpler shapes for the far stage", () => {
  it("keeps outline, facing and colours of a finely cut box with far fewer triangles, without a gap", () => {
    const src = box(40, 12, 18, 24), r = simplify(src, null, 3)!, P = r.attrs.position.array, N = r.attrs.normal.array;
    expect(r.tris).toBeLessThan(src.position.array.length / 9 / 8);
    for (let e = 0; e < 3; e++) { const v = [...P].filter((_, i) => i % 3 === e); expect(Math.max(...v)).toBeGreaterThan([20, 6, 9][e] - 1.5); expect(Math.max(...v)).toBeLessThanOrEqual([20, 6, 9][e] + 1e-5); }
    const edges = new Map<string, number>(), key = (i: number) => [0, 1, 2].map((e) => P[i * 3 + e].toFixed(4)).join();
    for (let t = 0; t < r.tris; t++) {
      const [a, b, c] = [0, 1, 2].map((e) => r.index[t * 3 + e]), q = (i: number, e: number) => P[i * 3 + e];
      const u = [0, 1, 2].map((e) => q(b, e) - q(a, e)), v = [0, 1, 2].map((e) => q(c, e) - q(a, e)), f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      expect(f[0] * q(a, 0) + f[1] * q(a, 1) + f[2] * q(a, 2)).toBeGreaterThan(0); // still turned outwards
      for (const [i, j] of [[a, b], [b, c], [c, a]]) edges.set(key(i) + ">" + key(j), (edges.get(key(i) + ">" + key(j)) ?? 0) + 1);
      expect(Math.hypot(N[a * 3], N[a * 3 + 1], N[a * 3 + 2])).toBeCloseTo(1, 5);
    }
    for (const [k, n] of edges) expect(edges.get(k.split(">").reverse().join(">"))).toBe(n); // every edge has its other side: closed
    for (let i = 0; i < r.attrs.color.array.length; i += 3) expect(r.attrs.color.array[i]).toBeCloseTo(0.2, 5);
  });
  it("drops what is smaller than a cube, and says so when nothing is left", () => {
    const hull = box(40, 12, 18, 1), r = simplify(join(hull, box(0.3, 0.3, 0.3, 4, [0, 9.1, 0], [1, 0, 0])), null, 3)!;
    expect(r.tris).toBe(simplify(hull, null, 3)!.tris);
    expect(simplify(box(0.3, 0.3, 0.3, 2), null, 3)).toBe(null);
  });
  it("keeps a flat field of another colour above the roof it lies on", () => {
    const r = simplify(join(box(40, 12, 18, 8), box(10, 0.1, 8, 1, [0, 6.05, 0], [0, 0, 1])), null, 3)!, P = r.attrs.position.array, C = r.attrs.color.array;
    const top = (blue: boolean) => Math.max(...[...Array(P.length / 3).keys()].filter((i) => (C[i * 3 + 2] > 0.9) === blue && Math.abs(P[i * 3]) < 8 && Math.abs(P[i * 3 + 2]) < 6).map((i) => P[i * 3 + 1]));
    expect(top(true)).toBeGreaterThan(top(false));
  });
  it("takes out what sits inside a closed hull and keeps the hull", () => {
    const hull = simplify(box(40, 20, 20, 10), null, 2)!, all = simplify(join(box(40, 20, 20, 10), box(20, 8, 8, 4)), null, 2)!;
    expect(all.tris).toBeGreaterThan(hull.tris);
    expect(outside(all, 2).tris).toBe(hull.tris);
    expect(outside(hull, 2).tris).toBe(hull.tris);
  });
  it("leaves the shape it was given alone and reads an index", () => {
    const src = box(10, 10, 10, 4), was = src.position.array.slice(), plain = simplify(src, null, 2)!, n = was.length / 3;
    expect(simplify(src, Uint32Array.from({ length: n }, (_, i) => i), 2)!.tris).toBe(plain.tris);
    expect(src.position.array).toEqual(was);
  });
  it("changes the stage without flickering, and never uses a cube wider than a pixel", () => {
    expect(CELL).toBeLessThanOrEqual(1);
    expect([100, 60, 27, 10].map((px) => stageOf(px))).toEqual([0, 0, 1, 2]);
    expect(stageOf(30, 0)).toBe(0); expect(stageOf(30, 1)).toBe(1); expect(stageOf(STAGES[1] + 1, 1)).toBe(0);
  });
});
