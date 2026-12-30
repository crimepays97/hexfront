// ost/kit.js - the collector of the style probe "Ost" (docs/packages/welt-ost.md): quads with a flat normal, a UV and a tint per corner, gathered per material and
// handed out as one mesh each. Everything is in metres, y up. Not part of the game yet (ost-lab.html).
import * as THREE from 'three';

export const rng = (seed) => { let s = (seed >>> 0) || 1; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; };
export const pick = (r, a) => a[Math.floor(r() * a.length)];
const V = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3();

export class Kit {
  constructor() { this.bufs = new Map(); this.M = new THREE.Matrix4(); this.stack = []; this.col = [1, 1, 1]; }
  buf(mat) { let b = this.bufs.get(mat); if (!b) this.bufs.set(mat, b = { p: [], n: [], u: [], c: [] }); return b; }
  /** Everything until pop() is moved to x, y, z and turned by ry about the vertical. */
  push(x, y, z, ry = 0) { this.stack.push(this.M.clone()); this.M.multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)); return this; }
  pop() { this.M = this.stack.pop(); return this; }
  tint(c) { const was = this.col; this.col = c; return was; }
  /** a, b, c, d go round counter-clockwise seen from the front; uv = [u0, v0, u1, v1] for a..c or eight numbers. */
  quad(mat, a, b, c, d, uv = [0, 0, 1, 1], col = this.col) {
    const o = this.buf(mat), P = [a, b, c, d].map((q) => V.set(q[0], q[1], q[2]).applyMatrix4(this.M).toArray());
    A.fromArray(P[1]).sub(V.fromArray(P[0])); B.fromArray(P[3]).sub(V.fromArray(P[0])); N.crossVectors(A, B).normalize();
    const U = uv.length === 8 ? uv : [uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]];
    for (const i of [0, 1, 2, 0, 2, 3]) { o.p.push(...P[i]); o.n.push(N.x, N.y, N.z); o.u.push(U[i * 2], U[i * 2 + 1]); o.c.push(col[0], col[1], col[2]); }
  }
  tri(mat, a, b, c, col = this.col) {
    const o = this.buf(mat), P = [a, b, c].map((q) => V.set(q[0], q[1], q[2]).applyMatrix4(this.M).toArray());
    A.fromArray(P[1]).sub(V.fromArray(P[0])); B.fromArray(P[2]).sub(V.fromArray(P[0])); N.crossVectors(A, B).normalize();
    P.forEach((p, i) => { o.p.push(...p); o.n.push(N.x, N.y, N.z); o.u.push(i === 1 ? 1 : 0, i === 2 ? 1 : 0); o.c.push(col[0], col[1], col[2]); });
  }
  /** A box standing on y: x and z are its middle. s: metres per repeat of the texture. no: faces left out ('t' top, 'b' bottom, 'n' 's' 'e' 'w'). */
  box(mat, x, y, z, w, h, d, { s = 4, no = 'b', col = this.col } = {}) {
    const x0 = x - w / 2, x1 = x + w / 2, y0 = y, y1 = y + h, z0 = z - d / 2, z1 = z + d / 2, q = (a, b, c, e, uv) => this.quad(mat, a, b, c, e, uv, col);
    if (!no.includes('s')) q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [x0 / s, y0 / s, x1 / s, y1 / s]);
    if (!no.includes('n')) q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [-x1 / s, y0 / s, -x0 / s, y1 / s]);
    if (!no.includes('e')) q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [-z1 / s, y0 / s, -z0 / s, y1 / s]);
    if (!no.includes('w')) q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [z0 / s, y0 / s, z1 / s, y1 / s]);
    if (!no.includes('t')) q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [x0 / s, z1 / s, x1 / s, z0 / s]);
    if (!no.includes('b')) q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0 / s, z0 / s, x1 / s, z1 / s]);
  }
  /** An upright wall from (x0, z0) to (x1, z1); its front is on the right hand going along it turned towards +z for a wall along +x. uv = [u0, v0, u1, v1]. */
  wall(mat, x0, z0, x1, z1, y0, y1, uv, col = this.col) { this.quad(mat, [x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], uv, col); }
  /** A tube from p to q with the radii r0, r1 and seg sides; s: metres per repeat. */
  tube(mat, p, q, r0, r1 = r0, seg = 6, { s = 2, caps = false, col = this.col } = {}) {
    const ax = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), len = ax.length(); if (len < 1e-6) return; ax.normalize();
    const u = new THREE.Vector3(0, 1, 0); if (Math.abs(ax.y) > 0.99) u.set(1, 0, 0); const e1 = new THREE.Vector3().crossVectors(ax, u).normalize(), e2 = new THREE.Vector3().crossVectors(ax, e1);
    const ring = (c, r, i) => { const t = (i / seg) * Math.PI * 2, cs = Math.cos(t) * r, sn = Math.sin(t) * r; return [c[0] + e1.x * cs + e2.x * sn, c[1] + e1.y * cs + e2.y * sn, c[2] + e1.z * cs + e2.z * sn]; };
    for (let i = 0; i < seg; i++) this.quad(mat, ring(p, r0, i), ring(p, r0, i + 1), ring(q, r1, i + 1), ring(q, r1, i), [i / seg * 6.28 * r0 / s, 0, (i + 1) / seg * 6.28 * r0 / s, len / s], col);
    if (caps) for (let i = 1; i < seg - 1; i++) { this.tri(mat, ring(q, r1, 0), ring(q, r1, i), ring(q, r1, i + 1), col); this.tri(mat, ring(p, r0, 0), ring(p, r0, i + 1), ring(p, r0, i), col); }
  }
  /** A roof with two slopes over w (along x) by d: ridge along x, rise high, eaves at y. hip: the ends slope too over this length. */
  roof(mat, gableMat, x, y, z, w, d, rise, { hip = 0, s = 3, col = this.col } = {}) {
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, yr = y + rise, r0 = x0 + hip, r1 = x1 - hip, sl = Math.hypot(d / 2, rise);
    this.quad(mat, [x0, y, z1], [x1, y, z1], [r1, yr, z], [r0, yr, z], [x0 / s, 0, x1 / s, 0, r1 / s, sl / s, r0 / s, sl / s], col);
    this.quad(mat, [x1, y, z0], [x0, y, z0], [r0, yr, z], [r1, yr, z], [x1 / s, 0, x0 / s, 0, r0 / s, sl / s, r1 / s, sl / s], col);
    const end = (xa, ra, flip) => { const a = [xa, y, flip ? z0 : z1], b = [xa, y, flip ? z1 : z0], c = [ra, yr, z]; hip ? this.quad(mat, a, b, c, c, [0, 0, d / s, 0, d / 2 / s, sl / s, d / 2 / s, sl / s], col) : this.quad(gableMat, a, b, c, c, [0, 0, d / s, 0, d / 2 / s, rise / s, d / 2 / s, rise / s], col); };
    end(x1, r1, false); end(x0, r0, true);
  }
  /** A flat outline pts [[x, y], …] (counter-clockwise seen from +z, convex) pushed out to both sides: z from -hw to +hw; hw may be a list, one half width per point. */
  extrude(mat, pts, hw, { col = this.col, s = 2, caps = true, capMat = mat } = {}) {
    const n = pts.length, w = (i) => (Array.isArray(hw) ? hw[i] : hw);
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], wa = w(i), wb = w((i + 1) % n); this.quad(mat, [a[0], a[1], wa], [a[0], a[1], -wa], [b[0], b[1], -wb], [b[0], b[1], wb], [0, 0, 2 * wa / s, Math.hypot(b[0] - a[0], b[1] - a[1]) / s], col); }
    if (caps) for (let i = 1; i < n - 1; i++) { this.tri(capMat, [pts[0][0], pts[0][1], w(0)], [pts[i][0], pts[i][1], w(i)], [pts[i + 1][0], pts[i + 1][1], w(i + 1)], col); this.tri(capMat, [pts[0][0], pts[0][1], -w(0)], [pts[i + 1][0], pts[i + 1][1], -w(i + 1)], [pts[i][0], pts[i][1], -w(i)], col); }
  }
  /** Like quad, with a normal per corner (smooth surfaces). P and Nn: four points and four normals, U: eight numbers. */
  quadN(mat, P4, N4, U, col = this.col) {
    const o = this.buf(mat), P = P4.map((q) => V.set(q[0], q[1], q[2]).applyMatrix4(this.M).toArray()), Nn = N4.map((q) => V.set(q[0], q[1], q[2]).transformDirection(this.M).toArray());
    for (const i of [0, 1, 2, 0, 2, 3]) { o.p.push(...P[i]); o.n.push(...Nn[i]); o.u.push(U[i * 2], U[i * 2 + 1]); o.c.push(col[0], col[1], col[2]); }
  }
  /** A smooth skin over rows of points (every row the same count): the rows follow each other along the body, the points of a row go round it.
   *  The outside is where (next point - point) x (next row - row) points. uv(p, n) -> [u, v]; sel(i, k) -> material of that patch or null for a hole. */
  skin(mat, rows, { col = this.col, uv = (p) => [p[0], p[1]], flip = false, sel = null } = {}) {
    const n = rows.length, m = rows[0].length, Nr = rows.map((r) => r.map(() => [0, 0, 0]));
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < m - 1; k++) {
      const a = rows[i][k], b = rows[i][k + 1], c = rows[i + 1][k + 1], d = rows[i + 1][k];
      A.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); B.set(d[0] - b[0], d[1] - b[1], d[2] - b[2]); A.cross(B);
      for (const q of [Nr[i][k], Nr[i][k + 1], Nr[i + 1][k + 1], Nr[i + 1][k]]) { q[0] += A.x; q[1] += A.y; q[2] += A.z; }
    }
    for (const r of Nr) for (const q of r) { const l = (flip ? -1 : 1) / (Math.hypot(q[0], q[1], q[2]) || 1); q[0] *= l; q[1] *= l; q[2] *= l; }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < m - 1; k++) {
      const name = sel ? sel(i, k) : mat; if (!name) continue;
      const ix = flip ? [[i, k], [i + 1, k], [i + 1, k + 1], [i, k + 1]] : [[i, k], [i, k + 1], [i + 1, k + 1], [i + 1, k]], P = ix.map(([x, y]) => rows[x][y]), Nn = ix.map(([x, y]) => Nr[x][y]);
      this.quadN(name, P, Nn, P.flatMap((p, j) => uv(p, Nn[j])), col);
    }
  }
  /** One mesh per material. mats: name -> THREE.Material. */
  build(mats, { shadow = true } = {}) {
    const g = new THREE.Group();
    for (const [name, o] of this.bufs) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3));
      const mat = mats[name]; if (!mat) { console.warn('ost: no material', name); continue; }
      const m = new THREE.Mesh(geo, mat); m.castShadow = shadow && !mat.transparent && !mat.userData.noShadow; m.receiveShadow = true; m.name = name; g.add(m);
    }
    return g;
  }
}
