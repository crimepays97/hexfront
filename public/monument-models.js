// monument-models.js - the citadel of the mode Operation and what stands on its parade ground: a stepped fortress in the Babylonian style, colossal statues of armed rulers and a gate of crossed sabres.
// All rulers are invented, nobody real is shown (rule for the menu scenes since V590). Drawn into a world kit in kit units, front towards +y; the rows with size and rules are in map-assets.js.
import { FRONT, BACK, ROUND, STONE, face, fp, fq, fb, arch, M, mt, shade, pick } from './arch-kit.js';
import { makeWorldKit } from './world-kit.js';
import { tube, beam } from './world-props.js';

const BLUE = '#1f5f93', DEEP = '#173f68', GOLD = '#dcae42', CREAM = '#efe2bd', BRONZE = '#a5824a';
/** A kit that draws into k: grown by s, turned by a (radians), its origin at (x, y, z). */
function inner(k, x, y, z, s = 1, a = 0) { const c = Math.cos(a) * s, d = Math.sin(a) * s, p = (q) => [x + q[0] * c - q[1] * d, y + q[0] * d + q[1] * c, z + q[2] * s, q[3] || 0], o = makeWorldKit(1); o.tri = (A, B, C, col, ref, cols) => k.tri(p(A), p(B), p(C), col, ref && p(ref), cols); return o; }

// ---- the citadel ----
/** A block whose walls lean inwards by `lean`. */
function batter(k, x, y, w, d, z, h, lean, col) {
  const at = (sx, sy, up) => [x + sx * (w / 2 - (up ? lean : 0)), y + sy * (d / 2 - (up ? lean : 0)), z + (up ? h : 0)], ref = [x, y, z + h / 2], S = [[-1, -1], [1, -1], [1, 1], [-1, 1]], lo = shade(col, 0.8), hi = shade(col, 1.02);
  for (let i = 0; i < 4; i++) { const a = S[i], b = S[(i + 1) % 4]; k.quad(at(...a, 0), at(...b, 0), at(...b, 1), at(...a, 1), col, ref, [lo, lo, hi, hi]); } k.quad(...S.map((s) => at(...s, 1)), shade(col, 0.92), ref);
}
/** Stepped battlements along the edge of a roof. */
function merlons(k, x, y, w, d, z, col, size = 20) {
  mt(M.sandstone); for (const [L, along] of [[w, 1], [d, 0]]) { const n = Math.max(2, Math.round(L / (size * 1.7))); for (const s of [-1, 1]) for (let i = 0; i <= n; i++) { if (!along && (i === 0 || i === n)) continue; const u = (i / n - 0.5) * (L - size), px = along ? x + u : x + s * (w / 2 - size * 0.3), py = along ? y + s * (d / 2 - size * 0.3) : y + u; for (const [f, h, q] of [[1, 0.5, 0], [0.62, 0.4, 0.5], [0.28, 0.32, 0.9]]) k.box(px, py, along ? size * f : size * 0.5, along ? size * 0.5 : size * f, z + q * size, h * size, shade(col, 1 + q * 0.08)); } }
}
const rosette = (k, f, u, z, R, out) => { mt(M.none); for (const [q, c, o] of [[R, CREAM, 0], [R * 0.62, GOLD, 0.5]]) { const p = []; for (let i = 0; i < 8; i++) p.push(fp(f, u + Math.cos(i * 0.7854) * q, z + Math.sin(i * 0.7854) * q, out + o)); k.fan(p, c, [f.cx, f.cy, z]); } };
/** A glazed band with rosettes on a wall. */
function frieze(k, f, z, h, len, out) { mt(M.concreteFloor); fb(k, f, 0, z, len, h, 2.5, BLUE, out); mt(M.sandstone); for (const q of [z - 3, z + h]) fb(k, f, 0, q, len, 3, 4, GOLD, out); const n = Math.max(1, Math.floor(len / (h * 1.5))); for (let i = 0; i < n; i++) rosette(k, f, ((i + 0.5) / n - 0.5) * len, z + h / 2, h * 0.32, out + 3); }
/** A striding lion of gold on the glaze, s high, looking towards dir. */
function lion(k, f, u, z, s, dir, out) {
  mt(M.none); const q = (a, b, c, d, col = GOLD) => fb(k, f, u + dir * ((a + c) / 2) * s, z + b * s, Math.abs(c - a) * s, (d - b) * s, 2.4, col, out);
  q(-0.75, 0.38, 0.45, 0.78); q(0.3, 0.45, 0.72, 1.02, '#b8852c'); q(0.6, 0.6, 1, 0.94); for (const x of [-0.72, -0.42, 0.15, 0.42]) q(x, 0, x + 0.15, 0.42); q(-1, 0.66, -0.72, 0.73); q(-1.05, 0.7, -0.96, 0.98);
}
/** The blue gate: two towers, a great arch between them, lions, battlements. */
function blueGate(k, x, y, z, fi, w, h) {
  const g = fi === FRONT || fi === BACK, s = fi === FRONT || fi === 0 ? 1 : -1, T = w * 0.3, dep = 46, at = (u, o) => (g ? [x + u, y + s * o] : [x + s * o, y + u]), dim = (a, b) => (g ? [a, b] : [b, a]);
  mt(M.concreteFloor); { const [cx, cy] = at(0, dep * 0.3), [bw, bd] = dim(w - 2 * T + 4, dep * 0.6); k.box(cx, cy, bw, bd, z, h * 0.86, BLUE, 0, DEEP); merlons(k, cx, cy, bw, bd, z + h * 0.86, CREAM, 15); const f = face(cx, cy, bw, bd, fi), aw = (w - 2 * T) * 0.74; mt(M.sandstone); arch(k, f, 0, z, aw + 14, h * 0.7 + 10, 0.9, GOLD, true); mt(M.none); arch(k, f, 0, z, aw, h * 0.7, 1.8, '#1b130c', true); mt(M.woodOld); for (const e of [-1, 1]) fq(k, f, e < 0 ? -aw / 2 + 3 : 3, z, e < 0 ? -3 : aw / 2 - 3, z + h * 0.42, 2.8, '#5b3a1f'); mt(M.none); for (const e of [-1, 1]) for (let i = 0; i < 3; i++) rosette(k, f, e * aw * 0.25, z + 14 + i * h * 0.12, 4, 3.4); }
  for (const e of [-1, 1]) { const [cx, cy] = at(e * (w / 2 - T / 2), dep / 2), [bw, bd] = dim(T, dep); mt(M.concreteFloor); k.box(cx, cy, bw, bd, z, h, BLUE, 0, DEEP); merlons(k, cx, cy, bw, bd, z + h, CREAM, 15); const f = face(cx, cy, bw, bd, fi); for (let r = 0; r < 4; r++) lion(k, f, 0, z + h * (0.1 + r * 0.2), T * 0.32, -e, 0.6); mt(M.sandstone); for (const q of [0.05, 0.9]) fb(k, f, 0, z + h * q, T, 4, 3, GOLD); for (let r = 1; r < 4; r++) fb(k, f, 0, z + h * (0.08 + r * 0.2), T, 2, 2, CREAM); }
}
/** Stairs up a side of the first step: from the ground at distance r0 to the terrace at r1. */
function stairs(k, fi, w, r0, r1, z, col) {
  const g = fi === FRONT || fi === BACK, s = fi === FRONT || fi === 0 ? 1 : -1, n = 22, run = (r0 - r1) / n, put = (u, o, a, b, zz, h, c) => (g ? k.box(u, s * o, a, b, zz, h, c) : k.box(s * o, u, b, a, zz, h, c));
  mt(M.sandstone); for (let i = 0; i < n; i++) put(0, r0 - (i + 0.5) * run, w, run + 0.4, 0, (z * (i + 1)) / n, shade(col, i % 2 ? 1.1 : 1.02));
  for (const e of [-1, 1]) for (let i = 0; i < 4; i++) { const R = (r0 - r1) / 4, h = (z * (i + 1)) / 4 + 12; put(e * (w / 2 + 11), r0 - (i + 0.5) * R, 22, R, 0, h, shade(col, 0.95)); put(e * (w / 2 + 11), r0 - (i + 0.5) * R, 25, R + 0.6, h, 4, CREAM); if (i % 2 === 0) { const p = g ? [e * (w / 2 + 11), s * (r0 - (i + 0.5) * R)] : [s * (r0 - (i + 0.5) * R), e * (w / 2 + 11)]; mt(M.metalPaint); k.frustum(p[0], p[1], h + 4, 4, 11, 11, BRONZE, 10); mt(M.none); k.frustum(p[0], p[1], h + 14, 9, 0, 20, '#ff9a2e', 7); k.frustum(p[0], p[1], h + 14, 5, 0, 27, '#ffd66a', 5); mt(M.sandstone); } }
}
/** A long banner that hangs down a wall. */
function banner(k, f, u, z, w, h, out) { mt(M.cloth); fq(k, f, u - w / 2, z, u + w / 2, z + h, out, '#b32a22'); fq(k, f, u - w / 2 + 3, z + 4, u + w / 2 - 3, z + h - 6, out + 0.5, '#cf3a2c'); k.tri(fp(f, u - w / 2, z, out), fp(f, u + w / 2, z, out), fp(f, u, z - w * 0.5, out), '#b32a22', [f.cx, f.cy, z]); mt(M.none); star(k, f, u, z + h * 0.62, w * 0.34, out + 1); mt(M.metalPaint); fb(k, f, u, z + h, w + 8, 3, 4, GOLD, out - 1); }
/** A sun with eight long and eight short rays. */
function star(k, f, u, z, R, out, n = 8) { for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * 6.2832, q = i % 2 ? R * 0.62 : R, b = 0.17, P = (r, t) => fp(f, u + Math.cos(t) * r, z + Math.sin(t) * r, out); k.tri(P(q, a), P(R * 0.36, a + b), P(R * 0.36, a - b), GOLD, [f.cx, f.cy, z]); } const p = []; for (let i = 0; i < 14; i++) p.push(fp(f, u + Math.cos(i * 0.4488) * R * 0.38, z + Math.sin(i * 0.4488) * R * 0.38, out + 0.6)); k.fan(p, GOLD, [f.cx, f.cy, z]); }

export const MONUMENTS = {
  /** Three steps, a blue gate on each side, eight towers, a keep with a golden crown. The flag of the simulation lies on the second step (topOf(6) = 350). */
  citadel(k, { w, d }) {
    const wall = '#cda871', Z = [30, 160, 350, 480, 610], one = [w - 130, d - 130], two = [w - 340, d - 300], three = [w - 560, d - 460], keep = [w - 760, d - 620];
    mt(M.sandstone); k.box(0, 0, w, d, 0, 12, shade(wall, 0.78)); k.box(0, 0, w - 24, d - 24, 12, 10, shade(wall, 0.9)); k.box(0, 0, w - 48, d - 48, 22, 8, shade(wall, 1.04));
    const tier = ([tw, td], z0, z1, col, lean, size) => { mt(M.mudbrick); batter(k, 0, 0, tw, td, z0, z1 - z0 - 3, lean, col); mt(M.sandstone); k.box(0, 0, tw - 2 * lean + 9, td - 2 * lean + 9, z1 - 6, 6, shade(col, 1.12)); merlons(k, 0, 0, tw - 2 * lean + 8, td - 2 * lean + 8, z1, shade(col, 1.08), size);
      for (const fi of ROUND) { const f = face(0, 0, tw, td, fi), n = Math.floor(f.len / 52), B = f.len / n; mt(M.mudbrick); for (let i = 0; i <= n; i++) { const u = -f.len / 2 + i * B; if (Math.abs(u) < 118 && z0 < 300) continue; fb(k, f, Math.max(-f.len / 2 + 12, Math.min(f.len / 2 - 12, u)), z0, 20, z1 - z0 - 40, 7, shade(col, 1.05)); } frieze(k, face(0, 0, tw - 2 * lean, td - 2 * lean, fi), z1 - 34, 22, f.len - 2 * lean, 1); } };
    tier(one, Z[0], Z[1], wall, 8, 22); tier(two, Z[1], Z[2], shade(wall, 1.05), 10, 22); tier(three, Z[2], Z[3], shade(wall, 1.1), 7, 18); tier(keep, Z[3], Z[4], shade(wall, 1.15), 4, 16);
    for (const fi of ROUND) { const g = fi === FRONT || fi === BACK, i = g ? 1 : 0; stairs(k, fi, 190, (g ? d : w) / 2 - 1, one[i] / 2 - 58, Z[1], shade(wall, 1.12)); const s = fi === FRONT || fi === 0 ? 1 : -1, o = s * (two[i] / 2 - 6); blueGate(k, g ? 0 : o, g ? o : 0, Z[1], fi, 236, 226); }
    // the towers: four at the corners of the first step, four on the second
    const tower = (x, y, s, z0, z1) => { mt(M.mudbrick); batter(k, x, y, s, s, z0, z1 - z0, s * 0.07, shade(wall, 1.03)); const S = s * 0.92; mt(M.sandstone); k.box(x, y, S, S, z1, 14, shade(wall, 1.12)); merlons(k, x, y, S, S, z1 + 14, CREAM, s * 0.17); for (const fi of ROUND) { const f = face(x, y, s * 0.87, s * 0.87, fi); frieze(k, f, z1 - s * 0.3, s * 0.2, s * 0.87, 1); mt(M.none); for (const u of [-0.2, 0.2]) arch(k, f, u * s, z1 - s * 0.78, s * 0.13, s * 0.34, 3, '#241a12'); } mt(M.metalPaint); k.frustum(x, y, z1 + 14, S * 0.46, S * 0.3, s * 0.22, shade(GOLD, 0.92), 4, { rot: 0.7854 }); k.frustum(x, y, z1 + 14 + s * 0.22, S * 0.3, 0, s * 0.4, GOLD, 4, { rot: 0.7854 }); };
    for (const a of [-1, 1]) for (const b of [-1, 1]) { tower(a * (w / 2 - 75), b * (d / 2 - 75), 124, 0, 300); tower(a * (two[0] / 2 - 42), b * (two[1] / 2 - 42) - (a > 0 && b > 0 ? 0 : 0), 78, Z[1], 440); }
    // banners between the gates and the towers, windows and the sun on the upper steps
    for (const fi of ROUND) { const f2 = face(0, 0, two[0], two[1], fi), f3 = face(0, 0, three[0], three[1], fi), f4 = face(0, 0, keep[0], keep[1], fi); for (const e of [-1, 1]) banner(k, f2, e * (f2.len * 0.5 - 118), Z[1] + 40, 38, 108, 9); const n = Math.floor(f3.len / 48); for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n - 0.5) * (f3.len - 20); mt(M.sandstone); arch(k, f3, u, Z[2] + 14, 25, 66, 7.6, CREAM); mt(M.none); arch(k, f3, u, Z[2] + 16, 18, 58, 8.2, '#241a12'); } mt(M.metalPaint); star(k, f4, 0, Z[3] + 52, 42, 9); }
    // the golden crown
    mt(M.metalPaint); let z = Z[4] + 2; for (const [q, h] of [[0.78, 16], [0.6, 16], [0.42, 16]]) { k.box(0, 0, keep[0] * q, keep[1] * q, z, h, shade(GOLD, 0.86 + (0.78 - q) * 0.4)); z += h; } k.frustum(0, 0, z, keep[1] * 0.24, 0, 78, GOLD, 4, { rot: 0.7854 }); k.frustum(0, 0, z + 60, 2.4, 1.6, 96, '#6d6a62', 6); mt(M.cloth); const F = [[2, 0, z + 154], [66, 7, z + 148], [64, 2, z + 112], [2, 0, z + 116]]; k.quad(...F, '#cf3a2c', [30, 99, z + 130]); k.quad(...F, '#b32a22', [30, -99, z + 130]);
    // guards of stone beside the stairs: winged bulls in blocks
    for (const [x, y, a] of [[-150, d / 2 - 34, 0], [150, d / 2 - 34, 0], [-150, 34 - d / 2, Math.PI], [150, 34 - d / 2, Math.PI]]) bull(inner(k, x, y, 12, 1.15, a), shade(wall, 1.18));
  },
};
/** A winged bull with the head of a man: the guard of a gate, about 70 high. */
function bull(k, c) { mt(M.sandstone); k.box(0, 0, 34, 44, 0, 6, shade(c, 0.85)); for (const x of [-8, 8]) for (const y of [-13, 13]) k.box(x, y, 8, 9, 6, 22, c); k.box(0, -1, 24, 38, 26, 22, c); k.box(0, 14, 19, 14, 40, 18, shade(c, 1.05)); k.box(0, 18, 14, 13, 56, 15, c); mt(M.none); k.box(0, 24.6, 9, 2, 50, 12, shade(c, 0.7)); mt(M.metalPaint); k.frustum(0, 17, 71, 9, 8, 12, GOLD, 10); mt(M.sandstone); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.obox([s * 13.5, -6 - i * 5, 52 + i * 5], [1.4, 0, 0], [0, 13 - i * 2, 5], [0, -2, 5], shade(c, 1.1 - i * 0.07)); }

// ---- the statues: a figure is 100 high, its right hand at -x ----
const limb = (k, P, R, col) => { for (let i = 0; i < P.length - 1; i++) { tube(k, P[i], P[i + 1], R[i], R[i + 1], col, null, { seg: 12, v: 0 }); k.blob(...P[i + 1], R[i + 1] * 1.04, R[i + 1] * 1.04, R[i + 1] * 1.04, col, null); } };
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
/** An assault rifle from the grip at p along u, its magazine towards v. */
function rifle(k, p, u, v, s = 1) { const at = (a, b = 0) => add(add(p, u, a * s), v, b * s), c = '#3f382c', g = '#5c4c2e'; beam(k, at(-7), at(12), 3 * s, 4.6 * s, c, v); tube(k, at(12, -0.6), at(36, -0.6), 1.2 * s, 0.9 * s, c, null, { seg: 7, v: 0 }); tube(k, at(12, 0.4), at(24, 0.2), 1.9 * s, 1.6 * s, g, null, { seg: 7, v: 0 }); beam(k, at(-7), at(-22, 3), 2.4 * s, 5 * s, g, v); beam(k, at(-1, 1), at(-4, 8), 2.2 * s, 3 * s, g, u); beam(k, at(6, 1), at(9, 8), 2.2 * s, 4 * s, c, u); beam(k, at(9, 7), at(14, 14), 2.2 * s, 4 * s, c, u); beam(k, at(34, -0.6), at(34, -5), 1 * s, 1.4 * s, c, u); }
/** A curved sabre from the hand at p along u, bent towards v. */
function sabre(k, p, u, v, L) { const at = (t) => add(add(p, u, t * L), v, -Math.sin(t * 2.6) * L * 0.13), n = 9; mt(M.steel); for (let i = 0; i < n; i++) beam(k, at(i / n), at((i + 1.08) / n), L * 0.012, L * (0.062 - (i > 6 ? (i - 6) * 0.017 : 0)), '#d9d4c4', v); mt(M.metalPaint); beam(k, add(p, v, -L * 0.07), add(p, v, L * 0.07), L * 0.03, L * 0.03, GOLD, u); beam(k, p, add(p, u, -L * 0.13), L * 0.03, L * 0.04, GOLD, v); }
/** o: coat, robe, cape, hat, beard, glasses, medals; R, L: elbow and hand of the right and the left arm. */
function ruler(k, o) {
  const b = BRONZE, hi = shade(b, 1.18), lo = shade(b, 0.78); mt(M.metalPaint);
  if (o.robe) { k.frustum(0, 0, 2, 17, 12, 50, lo, 14, { sy: 0.78, c1: b, cap: false }); for (const s of [-1, 1]) k.box(s * 6, 9, 7, 12, 0, 4, lo); } else { for (const s of [-1, 1]) { limb(k, [[s * 5.5, 0, 52], [s * 7, s * 2, 28], [s * 8, s * 3.5, 6]], [7, 5.4, 4.6], b); k.box(s * 8.4, s * 3.5 + 3, 8.5, 17, 0, 6, lo); k.frustum(s * 8, s * 3.5, 6, 5.4, 6, 16, lo, 9); } if (o.coat) k.frustum(0, -0.5, 26, 16.5, 12, 28, b, 14, { sy: 0.74, cap: false, c1: hi }); }
  k.frustum(0, 0, 50, 12, 11, 6, lo, 14, { sy: 0.72 }); k.frustum(0, 0, 55, 11, 15.4, 22, b, 14, { sy: 0.66, c1: hi, cap: false }); k.frustum(0, 0, 77, 15.4, 6, 6, hi, 14, { sy: 0.62 }); mt(M.none); k.frustum(0, 0, 52.5, 12.4, 12.2, 2.6, GOLD, 14, { sy: 0.73 }); k.box(0, 8.9, 5, 1.4, 52, 3.6, GOLD); mt(M.metalPaint);
  for (const s of [-1, 1]) { k.blob(s * 14.5, 0, 77, 5.6, 5.4, 5, hi, null); if (o.coat) { mt(M.none); k.box(s * 15, 0, 9, 7, 81, 1.8, GOLD); mt(M.metalPaint); k.obox([s * 4.4, 9.6, 69], [2.2, 0, 0], [0, 0.7, 0], [s * 1.6, 0, 7], hi); k.box(s * 7.4, 9.4, 5.2, 1.6, 66, 1.6, lo); k.box(s * 7, 9.2, 6, 1.4, 43, 6.4, hi); k.box(s * 7, 9.6, 6.4, 1.4, 48.6, 1.4, lo); } }
  if (o.coat) { mt(M.none); for (let i = 0; i < 4; i++) k.box(0, 10.2 - Math.abs(i - 2) * 0.3, 1.4, 1, 57.4 + i * 4.6, 1.4, GOLD); mt(M.metalPaint); k.box(0, 9, 1, 2.2, 28, 24, lo); }
  if (o.medals) { mt(M.none); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) k.box(6.4 + i * 2.8, 10 - i * 0.6, 2, 1.2, 69 - j * 4, 2.6, (i + j) % 2 ? GOLD : '#b5452f'); mt(M.metalPaint); }
  if (o.sash) { mt(M.none); beam(k, [-11, 9.4, 76], [9, 9.2, 56], 3.6, 1.2, GOLD, [1, 0, 1]); mt(M.metalPaint); }
  if (o.belts) for (const s of [-1, 1]) { mt(M.none); for (let i = 0; i < 9; i++) k.box(s * (10 - i * 2.2), 9.8 + Math.sin(i * 0.4) * 0.5, 1.6, 1.8, 75 - i * 2.5, 2.4, GOLD); mt(M.metalPaint); }
  if (o.cape) { const G = 7; for (let i = 0; i < G; i++) { const a = -1 + (2 * i) / G, c = -1 + (2 * (i + 1)) / G, P = (t, z, q) => [t * q, -9 - (1 - t * t) * 5 - (80 - z) * 0.1 + (Math.round((t + 1) * 3.5) % 2) * 1.6, z]; for (const ref of [[0, 60, 40], [0, -90, 40]]) k.quad(P(a, 80, 15), P(c, 80, 15), P(c, 10, 23), P(a, 10, 23), i % 2 ? lo : b, ref); } }
  k.frustum(0, 0, 81, 4.6, 4.2, 6, b, 10); for (const [z, h, a, c] of [[83.6, 3, 3.6, 4.9], [86.6, 4, 4.9, 5.9], [90.6, 4.6, 5.9, 6], [95.2, 3.4, 6, 3.4]]) k.frustum(0, 0.6, z, a, c, h, hi, 14, { sy: 1.1, cap: z > 95 });
  k.frustum(0, 7.4, 88.6, 1.7, 0.8, 4.4, hi, 5, { rot: 0.3 }); for (const s of [-1, 1]) { k.box(s * 6, 0.4, 1.6, 3.2, 88.8, 4.4, b); k.box(s * 2.5, 6.8, 3.4, 1.4, 93.4, 1.1, lo); k.obox([s * 3.2, 5.9, 88.6], [1.7, 0, 0], [0, 0.8, 0], [0, -0.3, 1], hi); } k.box(0, 7, 3.4, 1.2, 86.3, 0.9, lo); mt(M.none); if (o.glasses) for (const s of [-1, 1]) k.box(s * 2.6, 6.6, 4.4, 1.6, 91.4, 2.8, '#1d1a16'); else for (const s of [-1, 1]) k.box(s * 2.5, 6.7, 2, 1, 91.8, 1.2, '#2a2216'); mt(M.metalPaint);
  if (o.beard) { k.blob(0, 4, 85, 5, 4.2, 5, lo, null); if (o.beard > 1) k.frustum(0, 4.6, 76, 1, 4, 8, lo, 8); } else if (o.moustache !== false) k.box(0, 7, 6.4, 1.8, 87.2, 1.5, lo);
  if (o.hat === 'cap') { k.frustum(0, 0, 95, 6.6, 6.8, 3, lo, 14); k.frustum(0, 0.6, 98, 7, 9.8, 4, b, 14, { sy: 1 }); k.frustum(0, 6.5, 95, 5.6, 5.2, 1, '#241d14', 10, { sy: 0.75 }); mt(M.none); k.box(0, 9, 3.4, 1.4, 98, 4, GOLD); mt(M.metalPaint); }
  else if (o.hat === 'beret') { k.frustum(0, 0, 95, 6.5, 7, 2, lo, 14); k.frustum(-2, 0, 97, 8.2, 6.4, 3.4, b, 14); mt(M.none); star(k, face(0, 0, 13.6, 13.6, FRONT), 2.4, 97.4, 2.6, 0.7, 5); mt(M.metalPaint); }
  else if (o.hat === 'cloth') { k.blob(0, -0.8, 94, 7.4, 7.4, 6.4, hi, null); k.frustum(0, -3.4, 70, 12, 7.2, 24, hi, 12, { sy: 0.62, cap: false }); mt(M.none); for (const z of [94.4, 96.6]) k.frustum(0, -0.6, z, 7.7, 7.6, 1.5, '#241d14', 14, { cap: false }); mt(M.metalPaint); }
  else k.blob(0, -1, 95, 6.2, 6.4, 5, lo, null);
  for (const [s, A] of [[-1, o.R], [1, o.L]]) { limb(k, [[s * 15, 0, 76], ...A], [5.6, 4.6, 3.6], b); const [E, H] = A, d = [0, 1, 2].map((i) => (H[i] - E[i]) / 24); tube(k, add(H, d, -4.4), add(H, d, -1.6), 4.7, 4.9, lo, null, { seg: 12, v: 0 }); k.blob(...H, 3.8, 3.8, 3.8, hi, null); for (let i = 0; i < 4; i++) k.blob(H[0] + (i - 1.5) * 1.7, H[1] + 2.9, H[2] + 0.6, 1.1, 1.6, 2.4, hi, null); }
}
/** The base under a statue: steps, a block with a golden plate and a frame. Returns the height of its top. */
function base(k, w, d, h, c) { mt(M.sandstone); for (let i = 0; i < 3; i++) k.box(0, 0, w - i * 14, d - i * 14, i * 6, 6, shade(c, 0.84 + i * 0.06)); k.box(0, 0, w - 58, d - 58, 18, h - 26, c, 0, shade(c, 0.86)); k.box(0, 0, w - 50, d - 50, 18, 7, shade(c, 0.94)); k.box(0, 0, w - 48, d - 48, h - 8, 8, shade(c, 1.12)); for (const fi of ROUND) { const f = face(0, 0, w - 58, d - 58, fi); mt(M.concreteFloor); fb(k, f, 0, h - 20, w > d && fi < 2 ? d - 58 : w - 58, 8, 2, BLUE); mt(M.metalPaint); fq(k, f, -26, 32, 26, h - 26, 1, GOLD); mt(M.none); for (let i = 0; i < 3; i++) fq(k, f, -20 + i * 3, h - 33 - i * 6, 20 - i * 3, h - 31 - i * 6, 1.6, '#5a4420'); } return h; }
const colossus = (o, arm) => (k, r) => { const z = base(k, 164, 164, 78, pick(r, STONE)), q = inner(k, 0, 0, z, 1.75); ruler(q, o); mt(M.metalPaint); arm?.(q); };
const up = [0, 0, 1];

export const STATUES = {
  /** The marshal: peaked cap, sunglasses, cape, the rifle thrust into the sky. */
  statueMarshal: colossus({ coat: 1, cape: 1, medals: 1, hat: 'cap', glasses: 1, R: [[-25, 2, 92], [-24, 6, 114]], L: [[25, 4, 62], [15, 10, 54]] }, (k) => rifle(k, [-24, 6, 115], [-0.22, 0.05, 0.97], [0.97, 0, 0.22], 1.25)),
  /** The revolutionary: beret, full beard, cartridge belts, a rocket launcher on his shoulder. */
  statueRebel: colossus({ belts: 1, hat: 'beret', beard: 2, R: [[-24, 9, 64], [-14, 18, 80]], L: [[24, 8, 88], [30, 12, 110]] }, (k) => { const y = (t) => [-14 - t * 0.12, t, 85 + t * 0.12]; tube(k, y(-34), y(34), 2.8, 2.8, '#3f382c', null, { seg: 10, v: 0 }); tube(k, y(-42), y(-34), 5, 2.8, '#3f382c', null, { seg: 10, v: 0 }); tube(k, y(34), y(44), 3, 6, GOLD, null, { seg: 10, v: 0 }); tube(k, y(44), y(58), 6, 0.6, GOLD, null, { seg: 10, v: 0 }); beam(k, y(8), add(y(8), up, -9), 2.4, 3, '#5c4c2e', [1, 0, 0]); beam(k, y(18), add(y(18), up, -8), 2.4, 3, '#5c4c2e', [1, 0, 0]); }),
  /** The emir: robe and headcloth, a curved sabre raised high. */
  statueEmir: colossus({ robe: 1, cape: 1, sash: 1, hat: 'cloth', beard: 1, R: [[-26, 3, 90], [-22, 7, 113]], L: [[24, 6, 60], [12, 12, 56]] }, (k) => sabre(k, [-22, 7, 114], [0.42, 0.04, 0.9], [0.9, 0, -0.42], 58)),
  /** The president: suit and sash, one hand showing the way, a golden pistol in the other. */
  statueLeader: colossus({ coat: 1, sash: 1, R: [[-22, 10, 82], [-32, 25, 94]], L: [[24, 2, 58], [22, 16, 66]] }, (k) => { mt(M.none); beam(k, [22, 15, 68], [22, 34, 69], 3, 4, GOLD, up); beam(k, [22, 17, 68], [22, 14, 59], 3, 4.6, '#5c4c2e', [0, 1, 0]); tube(k, [22, 33, 69.4], [22, 37, 69.4], 1.1, 1.1, '#3f382c', null, { seg: 7, v: 0 }); limb(k, [[-32, 25, 94], [-35, 30, 96]], [1.6, 1.2], shade(BRONZE, 1.18)); }),
  /** The rider: a rearing horse seen from the side, a sabre over it. */
  statueRider(k, r) {
    const z = base(k, 252, 164, 70, pick(r, STONE)), q = inner(k, -4, 0, z, 2), b = BRONZE, hi = shade(b, 1.16), lo = shade(b, 0.76); mt(M.metalPaint);
    tube(q, [-20, 0, 44], [12, 0, 66], 13, 11.5, b, null, { seg: 14, v: 0 }); q.blob(-20, 0, 44, 14, 12.6, 14, b, null); q.blob(13, 0, 67, 11.6, 10.6, 13, b, null); limb(q, [[14, 0, 70], [24, 0, 90], [29, 0, 98]], [10, 6.4, 5], b); limb(q, [[29, 0, 98], [42, 0, 91], [46, 0, 87]], [5.4, 4, 3.2], hi);
    for (const s of [-1, 1]) { q.frustum(28, s * 2.6, 102, 1.8, 0, 6, lo, 5); limb(q, [[-20, s * 7, 40], [-9, s * 8, 26], [-24, s * 8, 14], [-20, s * 8, 3]], [9, 5.4, 3.8, 3.4], b); q.box(-18.5, s * 8, 9, 7, 0, 5, lo); limb(q, [[16, s * 6, 62], [35, s * 7, 64 + s * 5], [36, s * 7, 48 + s * 6]], [6.4, 4.2, 3], b); q.box(37, s * 7, 6.5, 6, 42 + s * 6, 5, lo); }
    limb(q, [[-32, 0, 48], [-44, 0, 40], [-47, 0, 20], [-42, 0, 1]], [4, 5.4, 4.6, 1.6], lo); for (let i = 0; i < 7; i++) q.obox([13 + i * 2.6 - 7, 0, 80 + i * 3.7], [4.2, 0, -1], [0, 1.4, 0], [1, 0, 3.4], lo);
    mt(M.none); q.obox([-4, 0, 66.5], [10, 0, 6.6], [0, 11, 0], [-1, 0, 1.6], '#b32a22'); beam(q, [42, 3.6, 91], [6, 9, 78], 0.8, 1.2, GOLD, up); beam(q, [42, -3.6, 91], [6, -9, 78], 0.8, 1.2, GOLD, up); mt(M.metalPaint);
    const m = inner(q, -7, 0, 28, 0.82, -Math.PI / 2); m.frustum(0, 0, 50, 12, 11, 6, lo, 14, { sy: 0.72 }); ruler({ ...m, frustum: (x, y, zz, ...a) => zz >= 50 && m.frustum(x, y, zz, ...a), box: (x, y, L, W, zz, ...a) => zz >= 50 && m.box(x, y, L, W, zz, ...a), blob: (x, y, zz, ...a) => zz >= 50 && m.blob(x, y, zz, ...a), tri: (A, B, C, ...a) => Math.min(A[2], B[2], C[2]) >= 48 && m.tri(A, B, C, ...a), quad: m.quad, fan: m.fan, obox: m.obox }, { coat: 1, medals: 1, hat: 'cap', R: [[-24, 4, 90], [-22, 12, 112]], L: [[22, 8, 62], [9, 20, 62]] });
    for (const s of [-1, 1]) { limb(q, [[-6, s * 9, 70], [8, s * 14, 56], [2, s * 14, 38]], [6, 4.8, 3.8], b); q.box(5, s * 14, 14, 6.4, 33, 5, lo); } sabre(q, [3, 18, 121], [0.62, 0, 0.78], [0.78, 0, -0.62], 50);
  },
  /** Two fists hold sabres that cross high over the avenue: 600 wide, 400 of it open. */
  sabreGate(k) {
    const c = STONE[1]; for (const s of [-1, 1]) {
      const x = s * 217; mt(M.sandstone); k.box(x, 0, 84, 80, 0, 10, shade(c, 0.85)); k.box(x, 0, 72, 68, 10, 52, c); k.box(x, 0, 80, 76, 62, 8, shade(c, 1.12)); mt(M.concreteFloor); for (const fi of ROUND) fb(k, face(x, 0, 72, 68, fi), 0, 40, 60, 14, 2, BLUE); mt(M.metalPaint);
      tube(k, [x, 0, 68], [x, 0, 120], 21, 16, BRONZE, null, { seg: 14, v: 0 }); k.frustum(x, 0, 112, 19, 19, 8, GOLD, 14); k.blob(x, 0, 136, 20, 19, 19, shade(BRONZE, 1.12), null); for (let i = 0; i < 4; i++) k.blob(x - s * 13, -13 + i * 8.6, 138, 9, 4.8, 7, shade(BRONZE, 1.2), null);
      sabre(k, [x - s * 4, s * 4, 146], [-s * 0.62, 0, 0.785], [-s * 0.785, 0, -0.62], 430);
    }
  },
};
