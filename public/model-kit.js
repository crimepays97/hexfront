// model-kit.js - finer parts every vehicle shares (Bene 23.12.2026: the vehicles to the soldiers' level of detail): tyres with tread and
// lug nuts, road wheels and track links, rivets, weld seams, cans, tools, lamps, hatches, grab rails, cables, chains, nets and chipped paint.
// All draw into parts(S) of model-parts.js (field units: x forward, y sideways, z height). detail() hangs them on a vehicle as one extra
// mesh per rigid part, computed once per name and team colours; the performance mode does without it.
import { solid, PAL } from './model-parts.js';
import { PERF } from './perf.js';

const TAU = Math.PI * 2;
const RUBBER = '#1d1d1f', RUBBER_L = '#2a2a2d', STEEL = '#6a7175', STEEL_D = '#3d4347', BLACK = '#121314', GLASS = '#26353d', LENS = '#efe8c4', RED = '#a02a20', AMBER = '#d8892a', RUST = '#7a4a28';

/** One extra mesh of fine detail on a rigid part; its small things cast no shadow of their own (the hull's is under them). */
export function detail(parent, mat, S, ox, name, sh, draw) {
  if (PERF.on) return null;
  const m = solid(parent, mat, S, ox, name, sh, draw);
  m.castShadow = false;
  return m;
}

export const h3 = (i, j, k) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const plus = (a, b, s = 1) => a.map((v, i) => v + b[i] * s);

/** n rivets from a to b, standing out along `out` (a unit vector). */
export function rivets(p, a, b, n, out, col = STEEL_D, r = 0.3) {
  for (let i = 0; i < n; i++) { const c = lerp(a, b, n < 2 ? 0.5 : i / (n - 1)); p.tube(c, plus(c, out, r * 0.9), r, r * 0.55, col, 6); }
}
/** A weld bead from a to b: short overlapping lumps, a little uneven. */
export function weld(p, a, b, col = '#4a443c', r = 0.22) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(2, Math.round(len / (r * 3)));
  for (let i = 0; i < n; i++) {
    const c = lerp(a, b, i / n), d = lerp(a, b, (i + 1.25) / n), j = (k) => (h3(i, k, len) - 0.5) * r * 0.7;
    p.tube([c[0] + j(1), c[1] + j(2), c[2] + j(3)], [d[0] + j(4), d[1] + j(5), d[2] + j(6)], r, r * 0.8, col, 5);
  }
}
/** Ring of n bolt heads around a centre on a face that looks sideways (s = +1 right, -1 left). */
export function boltRing(p, x, y, z, ring, n, s, col = STEEL_D, r = 0.35) {
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU; p.tube([x + Math.cos(a) * ring, y, z + Math.sin(a) * ring], [x + Math.cos(a) * ring, y + s * r, z + Math.sin(a) * ring], r, r * 0.7, col, 6); }
}

/** A road tyre around the origin, axle along y: rounded shoulders, chevron tread, dished rim with holes, lug nuts and hub cap. */
export function tyre(p, r, w, rim = PAL.OLIVE, o = {}) {
  const hw = w / 2, n = 22;
  p.tube([0, -hw, 0], [0, -hw * 0.62, 0], r * 0.86, r * 0.97, RUBBER, n); p.tube([0, -hw * 0.62, 0], [0, hw * 0.62, 0], r * 0.97, r * 0.97, RUBBER, n); p.tube([0, hw * 0.62, 0], [0, hw, 0], r * 0.97, r * 0.86, RUBBER, n);
  const blocks = o.blocks || 18, t = r * 0.075 * Math.min(1, 24 / blocks); // more blocks are finer blocks
  for (let i = 0; i < blocks; i++) for (const s of [-1, 1]) {
    const a = ((i + (s > 0 ? 0.5 : 0)) / blocks) * TAU, b = a + 0.16 * Math.min(1, 24 / blocks);
    p.tube([Math.cos(a) * (r - t * 0.4), s * hw * 0.06, Math.sin(a) * (r - t * 0.4)], [Math.cos(b) * (r - t * 0.5), s * hw * 0.74, Math.sin(b) * (r - t * 0.5)], t, t, RUBBER_L, 4);
  }
  for (const s of [-1, 1]) {
    p.tube([0, s * hw * 0.99, 0], [0, s * (hw + 0.12), 0], r * 0.74, r * 0.72, RUBBER_L, n); // side wall bead
    p.tube([0, s * hw, 0], [0, s * (hw + 0.28), 0], r * 0.62, r * 0.58, rim, n); // rim flange
    p.tube([0, s * (hw + 0.2), 0], [0, s * (hw + 0.42), 0], r * 0.46, r * 0.4, STEEL_D, n); // the dish
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; p.tube([Math.cos(a) * r * 0.51, s * (hw + 0.24), Math.sin(a) * r * 0.51], [Math.cos(a) * r * 0.51, s * (hw + 0.34), Math.sin(a) * r * 0.51], r * 0.085, r * 0.085, BLACK, 7); }
    p.tube([0, s * (hw + 0.4), 0], [0, s * (hw + 0.95), 0], r * 0.19, r * 0.14, rim, 12); p.tube([0, s * (hw + 0.95), 0], [0, s * (hw + 1.2), 0], r * 0.09, r * 0.05, STEEL, 8); // hub
    boltRing(p, 0, s * (hw + 0.4), 0, r * 0.28, 8, s, STEEL, r * 0.055);
  }
  p.tube([r * 0.6, hw + 0.2, 0], [r * 0.64, hw + 0.75, 0], 0.16, 0.12, STEEL, 5); // valve
}
/** A road wheel of a tracked vehicle around the origin, axle along y: rubber band, dished disc, ribs, hub bolts. */
export function roadWheel(p, r, w, col = PAL.OLIVE_D) {
  const hw = w / 2, n = 20;
  p.tube([0, -hw, 0], [0, hw, 0], r, r, RUBBER, n);
  for (const s of [-1, 1]) {
    p.tube([0, s * hw, 0], [0, s * (hw + 0.2), 0], r * 0.8, r * 0.76, col, n);
    p.tube([0, s * (hw + 0.18), 0], [0, s * (hw + 0.3), 0], r * 0.56, r * 0.52, BLACK, n);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; p.tube([Math.cos(a) * r * 0.2, s * (hw + 0.36), Math.sin(a) * r * 0.2], [Math.cos(a) * r * 0.68, s * (hw + 0.34), Math.sin(a) * r * 0.68], r * 0.09, r * 0.07, col, 5); }
    p.tube([0, s * (hw + 0.2), 0], [0, s * (hw + 0.8), 0], r * 0.24, r * 0.18, col, 12);
    boltRing(p, 0, s * (hw + 0.8), 0, r * 0.11, 5, s, STEEL, r * 0.045);
    boltRing(p, 0, s * (hw + 0.2), 0, r * 0.68, 10, s, STEEL_D, r * 0.05);
  }
}
/** Drive sprocket around the origin: two toothed discs and a hub. */
export function sprocket(p, r, w, col = PAL.OLIVE_D, teeth = 13) {
  const hw = w / 2;
  for (const s of [-1, 1]) {
    p.tube([0, s * hw - 0.25, 0], [0, s * hw + 0.25, 0], r * 0.82, r * 0.82, col, 18);
    for (let i = 0; i < teeth; i++) { const a = (i / teeth) * TAU; p.tube([Math.cos(a) * r * 0.78, s * hw, Math.sin(a) * r * 0.78], [Math.cos(a) * r * 1.07, s * hw, Math.sin(a) * r * 1.07], r * 0.1, r * 0.05, STEEL, 4); }
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; p.tube([Math.cos(a) * r * 0.5, s * (hw + 0.26), Math.sin(a) * r * 0.5], [Math.cos(a) * r * 0.5, s * (hw + 0.34), Math.sin(a) * r * 0.5], r * 0.14, r * 0.14, BLACK, 7); }
  }
  p.tube([0, -hw, 0], [0, hw + 0.9, 0], r * 0.26, r * 0.2, STEEL_D, 12);
}
/** One track link lying along x, its outer face up, `w` wide: two pads, the grouser, pins at both ends and the guide horn inside. */
export function trackLink(p, w, col = '#3a352d', grouser = RUST, len = 1) {
  const hw = w / 2;
  for (const s of [-1, 1]) p.slab([-0.95 * len, 0.95 * len, s * hw * 0.1, s * hw, -0.3], [-0.7 * len, 0.7 * len, s * hw * 0.14, s * hw * 0.93, 0.3], col);
  p.box(0, 0, 0.55 * len, w * 0.96, 0.25, 0.45, grouser);
  for (const x of [-1.1 * len, 1.1 * len]) p.tube([x, -hw - 0.15, 0], [x, hw + 0.15, 0], 0.25, 0.25, STEEL_D, 6);
  p.hull([[-0.6, -0.3, -0.3], [0.6, -0.3, -0.3], [-0.6, 0.3, -0.3], [0.6, 0.3, -0.3], [0, -0.15, -1.3], [0, 0.15, -1.3]], col);
}

/** A jerry can standing at (x, y) from z, turned by ang: pressed cross on both faces, three handles and the cap. */
export function jerrycan(p, x, y, z, ang = 0, col = PAL.OLIVE, k = 1) {
  p.at(x, y, ang, z, () => {
    p.bev(0, 0, 3.2 * k, 1.5 * k, 0, 3.8 * k, col, 0.35 * k);
    for (const s of [-1, 1]) {
      p.tube([-1.15 * k, s * 0.76 * k, 0.5 * k], [1.15 * k, s * 0.76 * k, 3.0 * k], 0.13 * k, 0.13 * k, col, 5);
      p.tube([-1.15 * k, s * 0.76 * k, 3.0 * k], [1.15 * k, s * 0.76 * k, 0.5 * k], 0.13 * k, 0.13 * k, col, 5);
    }
    for (const o of [-0.55, 0.15, 0.85]) p.tube([o * k, -0.5 * k, 4.2 * k], [o * k, 0.5 * k, 4.2 * k], 0.14 * k, 0.14 * k, col, 5);
    for (const o of [-0.55, 0.85]) p.box(o * k, 0, 0.25 * k, 0.9 * k, 3.75 * k, 0.45 * k, col);
    p.disc(-1.15 * k, 0, 3.75 * k, 0.6 * k, 0.45 * k, BLACK, 8);
  });
}
/** A steel ammunition can with lid, latch and handle. */
export function ammoCan(p, x, y, z, ang = 0, col = '#4d5530') {
  p.at(x, y, ang, z, () => {
    p.bev(0, 0, 3, 1.4, 0, 2.1, col, 0.15); p.bev(0, 0, 3.2, 1.6, 2.1, 0.45, col, 0.12);
    p.box(1.66, 0, 0.14, 0.6, 1.3, 1.1, STEEL_D); p.tube([-0.8, 0, 2.85], [0.8, 0, 2.85], 0.12, 0.12, BLACK, 5);
    p.box(0, 0.72, 2, 0.05, 0.9, 0.5, '#c9b86a'); // stencil
  });
}
/** Lamp looking forward: housing, lens and a guard of bent bars. */
export function headlight(p, x, y, z, r = 1.2, col = PAL.OLIVE_D, cage = true) {
  p.tube([x - r * 1.1, y, z], [x, y, z], r * 0.72, r, col, 14);
  p.tube([x, y, z], [x + 0.22, y, z], r * 0.82, r * 0.7, LENS, 14);
  p.tube([x + 0.2, y, z], [x + 0.34, y, z], r * 0.3, r * 0.18, '#fffbe4', 8);
  if (cage) for (const d of [-0.45, 0.45]) p.tube([x - r * 0.6, y + d * r, z + r * 1.15], [x + r * 0.7, y + d * r, z + r * 0.55], 0.13, 0.13, BLACK, 5), p.tube([x + r * 0.7, y + d * r, z + r * 0.55], [x + r * 0.7, y + d * r, z - r * 0.8], 0.13, 0.13, BLACK, 5);
}
export function tailLight(p, x, y, z) {
  p.bev(x, y, 0.5, 1.9, z, 1.5, BLACK, 0.12);
  p.box(x - 0.3, y - 0.42, 0.14, 0.75, z + 0.3, 0.9, RED); p.box(x - 0.3, y + 0.42, 0.14, 0.75, z + 0.3, 0.9, AMBER);
}
/** A round hatch lying flat: rim, lid, two hinges, a handle and a ring of bolts. */
export function hatch(p, x, y, z, r, col = PAL.OLIVE_D) {
  p.disc(x, y, z, 0.45, r * 1.12, STEEL_D, 18); p.disc(x, y, z + 0.4, 0.5, r, col, 18, r * 0.94); p.disc(x, y, z + 0.88, 0.22, r * 0.4, col, 12, r * 0.3);
  for (const s of [-1, 1]) p.box(x - r, y + s * r * 0.45, 0.8, 0.5, z + 0.4, 0.55, BLACK);
  p.tube([x + r * 0.45, y - 0.7, z + 1.25], [x + r * 0.45, y + 0.7, z + 1.25], 0.14, 0.14, STEEL, 6);
  for (const s of [-0.7, 0.7]) p.box(x + r * 0.45, y + s, 0.2, 0.2, z + 0.8, 0.5, STEEL);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; p.disc(x + Math.cos(a) * r * 1.02, y + Math.sin(a) * r * 1.02, z + 0.45, 0.2, 0.2, STEEL, 6); }
}
/** A vision block: armoured hood with a glass slit, looking along ang. */
export function periscope(p, x, y, z, ang = 0, col = PAL.OLIVE_D) {
  p.at(x, y, ang, z, () => { p.slab([-0.7, 0.7, -1, 1, 0], [-0.6, 0.35, -0.85, 0.85, 1.05], col); p.box(0.62, 0, 0.16, 1.5, 0.35, 0.45, GLASS); });
}
/** Grab rail from a to b, standing out by `out` (vector). */
export function rail(p, a, b, out, col = STEEL_D, r = 0.2) {
  const A = plus(a, out), B = plus(b, out);
  p.tube(a, A, r, r, col, 6); p.tube(b, B, r, r, col, 6); p.tube(A, B, r, r, col, 8);
}
/** A shovel, an axe and a pick strapped in a row from x0 to x1 on a side wall at y (s = which side faces out). */
export function tools(p, x0, x1, y, z, s) {
  const wood = PAL.WOOD, head = STEEL;
  p.tube([x0, y, z], [x1 - 2.6, y, z], 0.3, 0.3, wood, 8); p.hull([[x1 - 2.8, y, z - 0.9], [x1 - 2.8, y, z + 0.9], [x1, y, z - 1], [x1, y, z + 1], [x1 + 0.7, y, z], [x1 - 2.8, y + s * 0.25, z - 0.9], [x1 - 2.8, y + s * 0.25, z + 0.9], [x1, y + s * 0.2, z - 1], [x1, y + s * 0.2, z + 1]], head);
  p.tube([x0 - 0.1, y, z - 0.55], [x0 - 0.1, y, z + 0.55], 0.22, 0.22, wood, 6);
  const z2 = z - 2.3;
  p.tube([x0 + 1, y, z2], [x1 - 1, y, z2], 0.3, 0.26, wood, 8); p.hull([[x0 + 0.3, y, z2 - 0.4], [x0 + 2, y, z2 - 0.4], [x0 - 0.2, y, z2 + 1.4], [x0 + 2.2, y, z2 + 1.4], [x0 + 0.3, y + s * 0.4, z2], [x0 + 2, y + s * 0.4, z2]], RED);
  for (const x of [x0 + 3, x1 - 4]) for (const zz of [z, z2]) p.box(x, y + s * 0.12, 0.6, 0.5, zz - 0.55, 1.1, BLACK);
}
/** A steel tow cable through the points, with an eye at each end. */
export function cable(p, pts, col = '#4a4640', r = 0.3) {
  for (let i = 0; i + 1 < pts.length; i++) p.tube(pts[i], pts[i + 1], r, r, col, 6);
  for (const c of [pts[0], pts[pts.length - 1]]) for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, b = ((i + 1) / 10) * TAU; p.tube([c[0] + Math.cos(a) * 0.8, c[1], c[2] + Math.sin(a) * 0.8], [c[0] + Math.cos(b) * 0.8, c[1], c[2] + Math.sin(b) * 0.8], r, r, STEEL_D, 6); }
}
/** A chain hanging from a to b with `sag`, links alternately turned. */
export function chain(p, a, b, sag = 1.5, n = 12, col = '#55585a') {
  const at = (t) => { const c = lerp(a, b, t); c[2] -= Math.sin(Math.PI * t) * sag; return c; };
  for (let i = 0; i < n; i++) {
    const c = at(i / n), d = at((i + 1) / n), m = lerp(c, d, 0.5), off = i % 2 ? [0, 0.28, 0] : [0, 0, 0.28];
    for (const s of [-1, 1]) { p.tube(c, plus(m, off, s), 0.11, 0.11, col, 4); p.tube(plus(m, off, s), d, 0.11, 0.11, col, 4); }
  }
}
/** A rolled tarpaulin from a to b with two straps. */
export function tarp(p, a, b, r = 1.2, col = PAL.CANVAS) {
  p.tube(a, lerp(a, b, 0.04), r * 0.75, r, col, 14); p.tube(lerp(a, b, 0.04), lerp(a, b, 0.96), r, r, col, 14); p.tube(lerp(a, b, 0.96), b, r, r * 0.75, col, 14);
  for (const t of [0.22, 0.78]) p.tube(lerp(a, b, t), lerp(a, b, t + 0.05), r * 1.07, r * 1.07, '#3b2f20', 14);
  for (const c of [a, b]) p.tube(c, lerp(c, lerp(a, b, 0.5), 0.02), r * 0.5, r * 0.45, '#6e6748', 10);
}
/** Whip antenna with a spring at the foot and a tip. */
export function antenna(p, x, y, z, h, lean = -0.12) {
  p.disc(x, y, z, 0.7, 0.75, STEEL_D, 10);
  for (let i = 0; i < 4; i++) p.disc(x, y, z + 0.75 + i * 0.32, 0.2, 0.42 - i * 0.02, BLACK, 8);
  p.tube([x, y, z + 2], [x + lean * h, y, z + h], 0.16, 0.06, BLACK, 5);
  p.disc(x + lean * h, y, z + h, 0.45, 0.2, RED, 6);
}
/** A grille of slats in a frame, lying flat. */
export function grille(p, x, y, z, L, W, n = 7, col = BLACK) {
  p.box(x, y, L, W, z, 0.18, col);
  for (let i = 0; i < n; i++) p.box(x - L / 2 + ((i + 0.5) * L) / n, y, (L / n) * 0.45, W - 0.5, z + 0.18, 0.3, STEEL_D);
  for (const s of [-1, 1]) { p.box(x, y + s * (W / 2), L + 0.4, 0.35, z, 0.55, STEEL_D); p.box(x + s * (L / 2), y, 0.35, W, z, 0.55, STEEL_D); }
}
/** A row of smoke dischargers, fanned, looking forward and out (s = side). */
export function smokePots(p, x, y, z, s, n = 4, col = PAL.OLIVE_D) {
  p.box(x, y, 0.8, n * 1.15, z - 0.6, 0.6, STEEL_D);
  for (let i = 0; i < n; i++) {
    const yy = y + (i - (n - 1) / 2) * 1.15, d = [0.75, s * (0.2 + 0.12 * i), 0.62], a = [x, yy, z];
    p.tube(a, plus(a, d, 2.4), 0.5, 0.5, col, 10); p.tube(plus(a, d, 2.4), plus(a, d, 2.55), 0.55, 0.55, BLACK, 10);
  }
}
/** Loose camouflage netting with leaves over a box [x0, x1] x [y0, y1] at height z. */
export function net(p, x0, x1, y0, y1, z, seed = 1, cols = ['#77744a', '#5c6040', '#8d8257', '#4e5236']) {
  const nx = Math.max(2, Math.round((x1 - x0) / 1.7)), ny = Math.max(2, Math.round((y1 - y0) / 1.7));
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const x = x0 + ((i + 0.5 + (h3(i, j, seed) - 0.5) * 0.7) / nx) * (x1 - x0), y = y0 + ((j + 0.5 + (h3(j, i, seed + 1) - 0.5) * 0.7) / ny) * (y1 - y0), zz = z + h3(i, j, seed + 2) * 0.55, a = h3(i, j, seed + 3) * TAU, l = 0.8 + 0.7 * h3(j, i, seed + 4);
    p.hull([[x + Math.cos(a) * l, y + Math.sin(a) * l, zz], [x + Math.cos(a + 2.3) * l, y + Math.sin(a + 2.3) * l, zz + 0.1], [x + Math.cos(a + 4.1) * l * 0.7, y + Math.sin(a + 4.1) * l * 0.7, zz - 0.05], [x, y, zz + 0.4]], cols[(i * 3 + j) % cols.length]);
  }
}
/** Chipped paint and dirt: n small flat scabs on a face. face = 'side' (in the plane x-z at y = at), 'top' (x-y at z = at) or 'end' (y-z at x = at), or a function (u, v, d) giving the point of a sloped face. */
export function chips(p, face, u0, u1, v0, v1, at, n, cols = [RUST, '#5d4a34', '#9a9486'], seed = 3, big = 0.9) {
  for (let i = 0; i < n; i++) {
    const u = u0 + h3(i, seed, 1) * (u1 - u0), v = v0 + h3(i, seed, 2) * (v1 - v0), r = 0.25 + big * h3(i, seed, 3) ** 2, col = cols[Math.floor(h3(i, seed, 4) * cols.length)], pts = [];
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * TAU + h3(i, k, seed) * 0.9, rr = r * (0.5 + 0.7 * h3(k, i, seed)), du = Math.cos(a) * rr, dv = Math.sin(a) * rr * 0.6;
      for (const d of [0, 0.07]) pts.push(typeof face === 'function' ? face(u + du, v + dv, d) : face === 'side' ? [u + du, at + (d - 0.035), v + dv] : face === 'top' ? [u + du, v + dv, at + d] : [at + (d - 0.035), u + du, v + dv]);
    }
    p.hull(pts, col);
  }
}
/** Spare track links hung in a row from x on a face. */
export function spareLinks(p, x, y, z, n, w, s, col = '#3a352d') {
  for (let i = 0; i < n; i++) {
    const xx = x + i * 2.3;
    p.bev(xx, y, 2.0, 0.7, z, w, col, 0.2); p.box(xx, y + s * 0.45, 0.55, 0.35, z + 0.2, w - 0.4, RUST); p.box(xx, y + s * 0.3, 0.9, 0.3, z + w * 0.4, 0.5, BLACK);
  }
  p.tube([x - 1, y + s * 0.5, z + w * 0.5], [x + (n - 1) * 2.3 + 1, y + s * 0.5, z + w * 0.5], 0.15, 0.15, STEEL_D, 5);
}
export { STEEL, STEEL_D, BLACK, RUBBER, GLASS, LENS, RED, AMBER, RUST };
