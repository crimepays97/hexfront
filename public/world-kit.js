// world-kit.js - the collector the desert world is built with (houses, props, palms): triangles with a flat normal and a colour per corner,
// pushed straight into arrays and handed out as ONE geometry. Everything is given in kit units as in city3d.js (x along the field, y across,
// z up; a soldier is 35 tall, a storey 58); S turns a kit unit into a world unit.
//   box / frustum / blob / tri / quad / fan    the shapes
//   a point may carry a fourth number: how far the wind moves it (world-plants.js), kit.phase is the phase of the plant being drawn
// Flat shading on purpose: the same faceted look as the soldiers (docs/packages/welt-stilsprache.md).
import { roomWind } from './rooms.js';
import * as THREE from 'three';
import { M } from './world-mats.js';
import { tuft } from './leafage.js';
import { toneShape } from './scene-tone.js';

const _c = new THREE.Color(), cache = new Map();
/** '#hex' or [r,g,b] (linear) -> [r,g,b] (linear). */
export const rgb = (c) => { if (typeof c !== 'string') return c; let v = cache.get(c); if (!v) { _c.set(c); v = [_c.r, _c.g, _c.b]; cache.set(c, v); } return v; };
export const mixc = (a, b, t) => { a = rgb(a); b = rgb(b); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
export const shade = (c, f) => { c = rgb(c); return [c[0] * f, c[1] * f, c[2] * f]; };
/** A colour a little lighter or darker (amt = full width of the spread), drawn from r(). */
export const vary = (c, r, amt = 0.12) => shade(c, 1 + (r() - 0.5) * amt);
export const rng = (seed) => { let s = seed >>> 0; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; };
export const pick = (r, a) => a[Math.floor(r() * a.length)];
// What a face is made of (world-mats.js, M.plaster, M.wood ...): one number per corner (attribute aMat). Only the high-quality mode reads it
// (hq-tex.js lays a real surface over the vertex colour); everywhere else it is not used. mt(id) sets the material of everything drawn from
// now on and returns the one before, so a helper can put it back: const was = mt(M.wood); ...; mt(was).
let CUR = 0;
/** Are leaves being drawn? Then round things are tufts of leaves (leafage.js). */
export const leafy = () => CUR === M.leaf || CUR === M.leaf2;
export const mt = (id) => { const was = CUR; CUR = id | 0; return was; };
// The variant of the thing being drawn (0..3, the two top bits of aMat): a whole house wears one, so that neighbours differ in wall, roof,
// wood and cloth (hq-tex.js picks another picture, size and tint by it). city3d.js sets it per house; everything else is variant 0.
let VAR = 0;
export const mv = (v) => { VAR = (v & 3) << 6; };
// Thin pieces that lie on a face (plaster patches, bare bricks, cracks, repair patches of a roof) say in which layer they lie: 0 = the face
// itself, 1..3 above it (attribute aLay). They sit only a third of a unit off the wall, which the depth buffer cannot tell apart from the wall
// at a distance, so two of them flicker through each other. Only the high-quality mode reads it (hq-tex.js lifts each layer a little).
let LAY = 0;
export const ly = (n) => { LAY = n | 0; };

// an icosahedron (12 corners, 20 faces) and an octahedron for the round things
const T = (1 + Math.sqrt(5)) / 2, IL = Math.hypot(1, T);
const ICO_V = [[-1, T, 0], [1, T, 0], [-1, -T, 0], [1, -T, 0], [0, -1, T], [0, 1, T], [0, -1, -T], [0, 1, -T], [T, 0, -1], [T, 0, 1], [-T, 0, -1], [-T, 0, 1]].map((v) => v.map((q) => q / IL));
const ICO_F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
const OCT_V = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const OCT_F = [[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]];

export function makeWorldKit(S) {
  const P = [], N = [], C = [], W = [], MT = [], LY = [];
  let windy = false;
  const k = {
    phase: 0, count: 0, S,
    /** Where a point is drawn, or null (as given): the houses are drawn taller than they are built (stretch, onRoof below). */
    rise: null,
    /** How high the ground lies under what is drawn now (kit units, land-relief.js): everything stands that much higher. */
    land: 0,
    /** One triangle. ref: a point on the inner side (the face is turned away from it); without ref the corners are taken as given. cols: a colour per corner. */
    tri(a, b, c, col, ref, cols) {
      if (k.rise) { a = k.rise(a); b = k.rise(b); c = k.rise(c); ref = ref && k.rise(ref); }
      if (k.land) { const up = (p) => p && [p[0], p[1], p[2] + k.land, p[3]]; a = up(a); b = up(b); c = up(c); ref = up(ref); }
      let ax = a[0] * S, ay = a[2] * S, az = a[1] * S, bx = b[0] * S, by = b[2] * S, bz = b[1] * S, cx = c[0] * S, cy = c[2] * S, cz = c[1] * S;
      let nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay), ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az), nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      let ca = cols ? rgb(cols[0]) : rgb(col), cb = cols ? rgb(cols[1]) : ca, cc = cols ? rgb(cols[2]) : ca, wa = a[3] || 0, wb = b[3] || 0, wc = c[3] || 0;
      if (ref && ((ax + bx + cx) / 3 - ref[0] * S) * nx + ((ay + by + cy) / 3 - ref[2] * S) * ny + ((az + bz + cz) / 3 - ref[1] * S) * nz < 0) {
        nx = -nx; ny = -ny; nz = -nz; let t = bx; bx = cx; cx = t; t = by; by = cy; cy = t; t = bz; bz = cz; cz = t; t = cb; cb = cc; cc = t; t = wb; wb = wc; wc = t;
      }
      P.push(ax, ay, az, bx, by, bz, cx, cy, cz); N.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
      C.push(ca[0], ca[1], ca[2], cb[0], cb[1], cb[2], cc[0], cc[1], cc[2]);
      if (wa || wb || wc) windy = true;
      W.push(wa, k.phase, wb, k.phase, wc, k.phase); MT.push(CUR | VAR, CUR | VAR, CUR | VAR); LY.push(LAY, LAY, LAY); k.count++;
    },
    /** One triangle with a normal and a colour (linear, as rgb() gives it) per corner: smooth shapes (smooth-kit.js). It turns to the side its normals point to. */
    tn(a, b, c, na, nb, nc, ca, cb, cc) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; // kit axes; x, z, y in the world: the hand changes, so the turn is the other way round
      if ((uy * vz - uz * vy) * (na[0] + nb[0] + nc[0]) + (uz * vx - ux * vz) * (na[1] + nb[1] + nc[1]) + (ux * vy - uy * vx) * (na[2] + nb[2] + nc[2]) > 0) { let t = b; b = c; c = t; t = nb; nb = nc; nc = t; t = cb; cb = cc; cc = t; }
      for (const [p, n, q] of [[a, na, ca], [b, nb, cb], [c, nc, cc]]) { P.push(p[0] * S, (p[2] + k.land) * S, p[1] * S); N.push(n[0], n[2], n[1]); C.push(q[0], q[1], q[2]); const e = p[3] >= 8 ? Math.floor(p[3] / 8) : 0; if (p[3] < -1e6) W.push(...roomWind(p[3])); /* a pane with a room behind it, rooms.js */ else W.push((p[3] || 0) - e * 8, k.phase + e * 100); /* e: the corner of a spray, leafage.js */ if (p[3]) windy = true; MT.push(CUR | VAR); LY.push(LAY); }
      k.count++;
    },
    quad(a, b, c, d, col, ref, cols) { k.tri(a, b, c, col, ref, cols && [cols[0], cols[1], cols[2]]); k.tri(a, c, d, col, ref, cols && [cols[0], cols[2], cols[3]]); },
    /** A flat many-cornered face round its first point. */
    fan(pts, col, ref) { for (let i = 1; i < pts.length - 1; i++) k.tri(pts[0], pts[i], pts[i + 1], col, ref); },
    /** A box standing on z: centre (lx,ly), length L along x, width Wd, height h, turned by da. cb: colour of the foot of the walls (a soft run from cb up to c). No floor when it stands on the ground. */
    box(lx, ly, L, Wd, z, h, c, da = 0, cb) {
      const co = Math.cos(da), si = Math.sin(da), hx = L / 2, hy = Wd / 2, p = (u, v, zz) => [lx + u * co - v * si, ly + u * si + v * co, zz];
      const q = [[-hx, -hy], [hx, -hy], [hx, hy], [-hx, hy]], ref = [lx, ly, z + h / 2], top = z + h;
      c = rgb(c); const c0 = cb ? rgb(cb) : c;
      for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; k.quad(p(a[0], a[1], z), p(b[0], b[1], z), p(b[0], b[1], top), p(a[0], a[1], top), c, ref, cb && [c0, c0, c, c]); }
      k.quad(p(-hx, -hy, top), p(hx, -hy, top), p(hx, hy, top), p(-hx, hy, top), c, ref);
      if (z > 0.6) k.quad(p(-hx, -hy, z), p(hx, -hy, z), p(hx, hy, z), p(-hx, hy, z), c0, ref);
    },
    /** A box along any three half-axes (ux, uy, uz are vectors in kit units) round the centre m. */
    obox(m, ux, uy, uz, c) {
      const v = (a, b, d) => [m[0] + a * ux[0] + b * uy[0] + d * uz[0], m[1] + a * ux[1] + b * uy[1] + d * uz[1], m[2] + a * ux[2] + b * uy[2] + d * uz[2]];
      for (const s of [-1, 1]) { k.quad(v(s, -1, -1), v(s, 1, -1), v(s, 1, 1), v(s, -1, 1), c, m); k.quad(v(-1, s, -1), v(1, s, -1), v(1, s, 1), v(-1, s, 1), c, m); k.quad(v(-1, -1, s), v(1, -1, s), v(1, 1, s), v(-1, 1, s), c, m); }
    },
    /** A round post or cone: radius r0 at z, r1 at z+h, seg sides. o: { dx, dy } shift of the top, c1 colour of the top ring, cap (top face, default on), bot (floor),
     *  w0/w1 wind at the foot/top, rot turn of the sides, sy squeeze across. */
    frustum(x, y, z, r0, r1, h, c, seg = 6, o = {}) {
      const dx = o.dx || 0, dy = o.dy || 0, c1 = o.c1 ? rgb(o.c1) : rgb(c), c0 = rgb(c), w0 = o.w0 || 0, w1 = o.w1 || 0, rot = o.rot || 0, sy = o.sy || 1;
      const ref = [x + dx / 2, y + dy / 2, z + h / 2], A = [], B = [];
      for (let i = 0; i < seg; i++) { const a = rot + (i / seg) * 6.2832, co = Math.cos(a), si = Math.sin(a) * sy; A.push([x + co * r0, y + si * r0, z, w0]); B.push([x + dx + co * r1, y + dy + si * r1, z + h, w1]); }
      for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; if (r1 > 0.001) k.quad(A[i], A[j], B[j], B[i], c0, ref, [c0, c0, c1, c1]); else k.tri(A[i], A[j], B[i], c0, ref, [c0, c0, c1]); }
      if (o.cap !== false && r1 > 0.001) k.fan(B, c1, ref);
      if (o.bot) k.fan(A, c0, ref);
    },
    /** A lumpy ball (stone, bush, sack, jar): half-axes rx, ry, rz round (x,y,z). r() pushes the corners in and out by jit; low: an octahedron (8 faces) instead of 20. f: shade spread of the faces. */
    blob(x, y, z, rx, ry, rz, c, r, jit = 0.3, low = false, f = 0.14, w = 0) {
      const V = low ? OCT_V : ICO_V, F = low ? OCT_F : ICO_F, ref = [x, y, z];
      if (r && jit >= 0.3 && leafy()) { let f0 = 0; for (let i = 0; i < V.length; i++) r(); for (let i = 0; i < F.length; i++) f0 += r(); tuft(k, x, y, z, rx * 1.08, ry * 1.08, rz * 1.08, shade(c, 1.05 + (f0 / F.length - 0.5) * f), { w }); return; } // it takes the same dice as the lump did
      const pts = V.map((v) => { const s = 1 + (r ? (r() - 0.5) * jit : 0); return [x + v[0] * rx * s, y + v[2] * ry * s, z + v[1] * rz * s, w]; });
      c = rgb(c);
      for (const t of F) k.tri(pts[t[0]], pts[t[1]], pts[t[2]], r ? shade(c, 1 + (r() - 0.5) * f) : c, ref);
    },
    /** A flat round plate at height z. */
    disc(x, y, z, r, c, seg = 8, sy = 1) { const pts = []; for (let i = 0; i < seg; i++) { const a = (i / seg) * 6.2832; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r * sy, z]); } k.fan(pts, c, [x, y, z - 1]); },
    cyl(x, y, r, z, h, c, seg = 8) { k.frustum(x, y, z, r, r, h, c, seg); },
    done() {
      if (!P.length) return null;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3));
      g.setAttribute('color', new THREE.BufferAttribute(toneShape(new Float32Array(C), MT), 3));
      if (windy) g.setAttribute('aWind', new THREE.BufferAttribute(new Float32Array(W), 2));
      g.setAttribute('aMat', new THREE.BufferAttribute(new Uint8Array(MT), 1));
      g.setAttribute('aLay', new THREE.BufferAttribute(new Uint8Array(LY), 1));
      g.computeBoundingSphere(); g.computeBoundingBox();
      // the plain arrays have been copied into the typed arrays above; a kit lives as long as the closure that built it (buildCity keeps its strip kit for the whole
      // match), so emptied here they no longer hold ~130 MB of numbers per town (measured 20.12.2026: JS heap 159 -> 293 -> 426 MB over three matches in one tab)
      P.length = N.length = C.length = W.length = MT.length = LY.length = 0;
      return g;
    },
  };
  return k;
}

/** The normals of a finished geometry in one byte per axis instead of four: nothing to see, a fifth of the memory of a house less. Read them with getX/getY/getZ. */
export function slimNormals(g) {
  const n = g?.attributes.normal; if (!n || !(n.array instanceof Float32Array)) return g;
  const a = new Int8Array(n.count * 4); for (let i = 0; i < n.count; i++) for (let e = 0; e < 3; e++) a[i * 4 + e] = Math.round(n.array[i * 3 + e] * 127);
  g.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(a, 4), 3, 0, true));
  return g;
}

/** The same kit, everything grown by s round (ox,oy): props are drawn small and scaled to the size of the drawn men (as `sc` in city3d.js). */
export function scaled(k, ox, oy, s) {
  const p = (a) => [ox + (a[0] - ox) * s, oy + (a[1] - oy) * s, a[2] * s, a[3] || 0];
  const o = {
    get phase() { return k.phase; }, set phase(v) { k.phase = v; },
    tn: (a, b, c, ...q) => k.tn(p(a), p(b), p(c), ...q), tri: (a, b, c, col, ref, cols) => k.tri(p(a), p(b), p(c), col, ref && p(ref), cols), quad: (a, b, c, d, col, ref, cols) => k.quad(p(a), p(b), p(c), p(d), col, ref && p(ref), cols),
    fan: (pts, col, ref) => k.fan(pts.map(p), col, ref && p(ref)),
    box: (lx, ly, L, Wd, z, h, c, da, cb) => k.box(ox + (lx - ox) * s, oy + (ly - oy) * s, L * s, Wd * s, z * s, h * s, c, da, cb),
    obox: (m, ux, uy, uz, c) => k.obox(p(m), ux.map((v) => v * s), uy.map((v) => v * s), uz.map((v) => v * s), c),
    frustum: (x, y, z, r0, r1, h, c, seg, q = {}) => k.frustum(ox + (x - ox) * s, oy + (y - oy) * s, z * s, r0 * s, r1 * s, h * s, c, seg, { ...q, dx: (q.dx || 0) * s, dy: (q.dy || 0) * s }),
    blob: (x, y, z, rx, ry, rz, c, r, jit, low, f, w) => k.blob(ox + (x - ox) * s, oy + (y - oy) * s, z * s, rx * s, ry * s, rz * s, c, r, jit, low, f, w),
    disc: (x, y, z, r, c, seg, sy) => k.disc(ox + (x - ox) * s, oy + (y - oy) * s, z * s, r * s, c, seg, sy),
    cyl: (x, y, r, z, h, c, seg) => k.cyl(ox + (x - ox) * s, oy + (y - oy) * s, r * s, z * s, h * s, c, seg),
  };
  return o;
}

/** A kit that sorts what is drawn into strips of `width` kit units along x (by the first point of every shape), so the camera can skip the
 *  strips it does not see. done() gives one geometry per strip; all of them belong at the same place. */
export function stripKit(S, width) {
  const kits = new Map(); let phase = 0, land = 0;
  const at = (x) => { const i = Math.floor(x / width); let k = kits.get(i); if (!k) { k = makeWorldKit(S); kits.set(i, k); } k.phase = phase; k.land = land; return k; };
  return {
    S, at, get land() { return land; }, set land(v) { land = v; }, get phase() { return phase; }, set phase(v) { phase = v; },
    get count() { let n = 0; for (const k of kits.values()) n += k.count; return n; },
    /** How many triangles every strip holds now (strip number -> count); two readings tell which triangles a piece added. */
    counts() { const m = new Map(); for (const [i, k] of kits) m.set(i, k.count); return m; },
    /** The strip numbers in the order done() gives the geometries. */
    keys() { return [...kits.keys()]; },
    tn: (a, ...q) => at(a[0]).tn(a, ...q), tri: (a, ...q) => at(a[0]).tri(a, ...q), quad: (a, ...q) => at(a[0]).quad(a, ...q), fan: (pts, ...q) => at(pts[0][0]).fan(pts, ...q),
    box: (lx, ...q) => at(lx).box(lx, ...q), obox: (m, ...q) => at(m[0]).obox(m, ...q), frustum: (x, ...q) => at(x).frustum(x, ...q),
    blob: (x, ...q) => at(x).blob(x, ...q), disc: (x, ...q) => at(x).disc(x, ...q), cyl: (x, ...q) => at(x).cyl(x, ...q),
    done() { return [...kits.values()].map((k) => k.done()).filter(Boolean); },
  };
}

const GROUND = 2; // what lies under the first storey (map-theme.js wallTop)
/** For kit.rise: everything lift times as high; above `top` (a roof) things keep their height and only move up with it. */
export const stretch = (lift, top = Infinity) => (p) => [p[0], p[1], p[2] <= GROUND ? p[2] : p[2] <= top ? GROUND + (p[2] - GROUND) * lift : p[2] + (top - GROUND) * (lift - 1), p[3]];
/** For kit.rise: things that stand at height z on the roof at `roof`: moved up with it, `grow` times as high. */
export const onRoof = (lift, roof, z, grow = 1) => (p) => [p[0], p[1], z + (roof - GROUND) * (lift - 1) + (p[2] - z) * grow, p[3]];

/** The same kit for the far view: everything small is left out (sills, bars, bricks, pots ...), so a house keeps its shape, its windows and
 *  its colours with a fraction of the triangles. The caller runs the same building code on both kits, so both draw the same house. */
export function farKit(S, min = 70) {
  const k = makeWorldKit(S), tri = k.tri, quad = k.quad, fan = k.fan, box = k.box, frustum = k.frustum, blob = k.blob, disc = k.disc;
  const area = (a, b, c) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; return Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2; };
  let pass = 0; // inside a shape that is kept every face is drawn, however small
  const whole = (fn, a) => { pass++; fn(...a); pass--; };
  k.tri = (a, b, c, ...q) => { if (pass || area(a, b, c) >= min) tri(a, b, c, ...q); };
  k.quad = (a, b, c, d, ...q) => { if (pass || area(a, b, c) + area(a, c, d) >= min) whole(quad, [a, b, c, d, ...q]); };
  k.fan = (pts, ...q) => { if (pass || pts.length > 6) whole(fan, [pts, ...q]); };
  k.box = (lx, ly, L, Wd, z, h, ...q) => { if (pass || Math.max(L * Wd, L * h, Wd * h) >= min * 1.3) whole(box, [lx, ly, L, Wd, z, h, ...q]); };
  k.obox = () => {};
  k.frustum = (x, y, z, r0, r1, h, ...q) => { if (pass || (r0 + r1) * h >= min * 1.3) whole(frustum, [x, y, z, r0, r1, h, ...q]); };
  k.blob = (x, y, z, rx, ry, rz, ...q) => { if (pass || Math.max(rx * ry, rx * rz, ry * rz) * 3 >= min * 1.3) whole(blob, [x, y, z, rx, ry, rz, ...q]); };
  k.disc = (x, y, z, r, ...q) => { if (pass || r * r * 3 >= min) whole(disc, [x, y, z, r, ...q]); };
  return k;
}
