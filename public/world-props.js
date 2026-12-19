// world-props.js - the props of the desert world, drawn with the collector of world-kit.js straight in FINAL size (no scaling afterwards):
// barrels, crates, jars, sacks, lanterns, market stalls, wells, carts, sandbags, camps, mud walls and the things of a market, a yard and an army camp.
// Every piece takes its numbers from the r() it is given (one stream per piece), so both browsers build the same world; nothing here uses Math.random.
// Kit units: x, y on the ground, z up; a soldier is 35 tall, a door 42, a storey 58. A point may carry a fourth number: the wind (k.S = one world unit).
import { mixc, shade, vary, pick, mt } from './world-kit.js';
import { M } from './world-mats.js';

const TAU = Math.PI * 2;
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rr = (r, a, b) => a + r() * (b - a);
const flat = () => 0.5;

const WOODC = ['#6b4a2e', '#7a5a38', '#5e4128', '#85633d'], WOODD = '#4a3626', IRON = '#3d3a36', ROPE = '#a08a5c', CHAR = '#2a231d';
const CLAY = ['#a5643c', '#b8744a', '#8e5535', '#c08456', '#9a6a46'];
const CANVAS = ['#c8b98c', '#b9a878', '#d6c89c', '#a89a74'];
const CLOTH = ['#b5702c', '#a8592f', '#3f6a7a', '#7a8a3a', '#8a3f2c', '#c9a23a', '#6a4a7a', '#4f7a5a', '#d8c59a'];
const METAL = ['#8a4a2a', '#6f7274', '#59603a', '#a08a5c', '#7a6a58'];
const OLIVE = ['#59603a', '#4f5a34', '#646a40'];
const STONE = ['#b7a483', '#a8976f', '#c2b190', '#9c8c6c'];
const STRAW = ['#c2b070', '#b8a866', '#a39a5c', '#d0c07c', '#948c50'];
const FRUIT = ['#c4522f', '#d9a53a', '#7a8f3a', '#b8452f', '#e0c068'];

/** A frame on the ground: f(u, v, z) turns local coordinates (u along the heading a) into world ones. */
function frame(x, y, a = 0) {
  const c = Math.cos(a), s = Math.sin(a), f = (u, v, z = 0) => [x + c * u - s * v, y + s * u + c * v, z];
  f.a = a; f.d = (u, v, z = 0) => [c * u - s * v, s * u + c * v, z]; return f;
}
/** A frame lying on its side (turned psi round its long axis, lifted by off). */
function lie(f, psi, off) {
  const c = Math.cos(psi), s = Math.sin(psi), g = (u, v, z = 0) => f(u, v * c - z * s, v * s + z * c + off);
  g.a = f.a; g.d = (u, v, z = 0) => f.d(u, v * c - z * s, v * s + z * c); return g;
}
const fbox = (k, f, u, v, L, W, z, h, col, cb, da = 0) => { const p = f(u, v); k.box(p[0], p[1], L, W, z, h, col, f.a + da, cb); };
function basis(ax) {
  const A = norm(ax), e1 = Math.abs(A[2]) > 0.98 ? [1, 0, 0] : norm(cross(A, [0, 0, 1]));
  return [A, e1, cross(A, e1)];
}
/** A body of revolution: prof = [[radius, height], ...] along the axis ax from org; col: one colour or one per band; o: seg, ax, rot, v (spread of the faces),
 *  g (shade at the foot and at the top), cap / bot (colour of the end faces), jag (ragged last ring), sy (squeeze). */
function lathe(k, org, prof, col, r, o = {}) {
  r = r || flat;
  const seg = o.seg || 8, [A, e1, e2] = basis(o.ax || [0, 0, 1]), rot = o.rot || 0, v = o.v ?? 0.1, sy = o.sy || 1, n = prof.length - 1;
  const g0 = o.g ? o.g[0] : 0.82, g1 = o.g ? o.g[1] : 1, H = prof.map((p) => p[1]), rings = [];
  const multi = Array.isArray(col) && typeof col[0] !== 'number';
  for (let j = 0; j <= n; j++) {
    const ring = [];
    for (let i = 0; i < seg; i++) {
      const t = rot + (i / seg) * TAU, c = Math.cos(t) * prof[j][0], s = Math.sin(t) * prof[j][0] * sy, h = prof[j][1] + (j === n && o.jag ? (r() - 0.5) * o.jag + (i % 2 ? o.jag * 0.3 : 0) : 0);
      ring.push([org[0] + A[0] * h + e1[0] * c + e2[0] * s, org[1] + A[1] * h + e1[1] * c + e2[1] * s, org[2] + A[2] * h + e1[2] * c + e2[2] * s]);
    }
    rings.push(ring);
  }
  for (let b = 0; b < n; b++) {
    const cb = multi ? col[b % col.length] : col, f0 = g0 + (g1 - g0) * (b / n), f1 = g0 + (g1 - g0) * ((b + 1) / n), hm = (H[b] + H[b + 1]) / 2;
    const ref = [org[0] + A[0] * hm, org[1] + A[1] * hm, org[2] + A[2] * hm], R0 = rings[b], R1 = rings[b + 1];
    for (let i = 0; i < seg; i++) {
      const j = (i + 1) % seg, f = 1 + (r() - 0.5) * v, c0 = shade(cb, f * f0), c1 = shade(cb, f * f1);
      if (prof[b + 1][0] < 0.001) k.tri(R0[i], R0[j], R1[i], cb, ref, [c0, c0, c1]);
      else if (prof[b][0] < 0.001) k.tri(R0[i], R1[j], R1[i], cb, ref, [c0, c1, c1]);
      else k.quad(R0[i], R0[j], R1[j], R1[i], cb, ref, [c0, c0, c1, c1]);
    }
  }
  if (o.cap && prof[n][0] > 0.001) k.fan(rings[n], shade(o.cap, 1 + (r() - 0.5) * 0.1), [org[0] + A[0] * (H[n] - 1), org[1] + A[1] * (H[n] - 1), org[2] + A[2] * (H[n] - 1)]);
  if (o.bot && prof[0][0] > 0.001) k.fan(rings[0], shade(o.bot, 1 + (r() - 0.5) * 0.1), [org[0] + A[0] * (H[0] + 1), org[1] + A[1] * (H[0] + 1), org[2] + A[2] * (H[0] + 1)]);
}
const radAt = (prof, h) => { for (let i = 0; i < prof.length - 1; i++) if (h <= prof[i + 1][1]) { const t = (h - prof[i][1]) / (prof[i + 1][1] - prof[i][1] || 1); return prof[i][0] + (prof[i + 1][0] - prof[i][0]) * t; } return prof[prof.length - 1][0]; };
/** A round rod from A to B. */
export function tube(k, A, B, r0, r1, col, r, o = {}) { lathe(k, A, [[r0, 0], [r1, len(sub(B, A))]], col, r, { seg: 6, v: 0.06, g: [0.85, 1], ...o, ax: sub(B, A) }); }
/** A square beam from A to B (w across, t thick); wd: the direction of the width. */
export function beam(k, A, B, w, t, col, wd) {
  const d = sub(B, A), D = norm(d); let s = wd ? norm(wd) : cross(D, [0, 0, 1]); if (len(s) < 0.05) s = [1, 0, 0]; s = norm(s);
  const u = norm(cross(s, D)); k.obox(mul(add(A, B), 0.5), mul(d, 0.5), mul(s, w / 2), mul(u, t / 2), col);
}
/** A flat strip from A to B lying in the plane with normal nrm. */
function strip(k, A, B, w, col, nrm) { const h = mul(norm(cross(sub(B, A), nrm)), w / 2); k.quad(sub(A, h), add(A, h), add(B, h), sub(B, h), col, null); }
/** A cloth: G[i][j] points; qc(i, j) gives one colour or four corner colours. */
function sheet(k, G, qc) {
  for (let i = 0; i < G.length - 1; i++) for (let j = 0; j < G[i].length - 1; j++) {
    const c = qc(i, j), four = Array.isArray(c) && c.length === 4;
    k.quad(G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1], four ? null : c, null, four ? c : null);
  }
}
/** A flat many-cornered plate in the plane of e1, e2 round C. */
function plate(k, C, ax, rad, seg, col, rot = 0) {
  const [A, e1, e2] = basis(ax), pts = [];
  for (let i = 0; i < seg; i++) { const t = rot + (i / seg) * TAU; pts.push(add(C, add(mul(e1, Math.cos(t) * rad), mul(e2, Math.sin(t) * rad)))); }
  k.fan(pts, col, sub(C, A));
}
const OCT_V = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], OCT_F = [[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]];
const PHI = (1 + Math.sqrt(5)) / 2, IL = Math.hypot(1, PHI);
const ICO_V = [[-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0], [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI], [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1]].map((v) => v.map((q) => q / IL));
const ICO_F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
/** A lumpy ball turned by a round z: low = 8 faces, else 20; lighter on top, darker at the foot (g). */
function lump(k, C, rx, ry, rz, a, col, r, o = {}) {
  const V = o.low ? OCT_V : ICO_V, F = o.low ? OCT_F : ICO_F, jit = o.jit ?? 0.3, g = o.g ?? 0.25, ca = Math.cos(a), sa = Math.sin(a), up = [];
  const pts = V.map((v) => { const s = 1 + (r ? (r() - 0.5) * jit : 0), lx = v[0] * rx * s, ly = v[2] * ry * s; up.push(v[1]); return [C[0] + lx * ca - ly * sa, C[1] + lx * sa + ly * ca, C[2] + v[1] * rz * s, o.w || 0]; });
  for (const t of F) { const f = 1 + (r ? (r() - 0.5) * 0.14 : 0); k.tri(pts[t[0]], pts[t[1]], pts[t[2]], col, C, t.map((i) => shade(col, f * (1 - g + (g * (up[i] + 1)) / 2)))); }
}
/** A ring (tyre, hoop): C centre, ax axis, R big radius, rr = [radial, axial] half sizes of the section; faces that look down are left out when skipDown. */
function torus(k, C, ax, R, rd, col, r, o = {}) {
  const [A, e1, e2] = basis(ax), ms = o.ms || 8, ns = o.ns || 4, rad = rd[0], axl = rd[1], P = [];
  for (let i = 0; i <= ms; i++) {
    const t = (i / ms) * TAU + (o.rot || 0), row = [], dir = add(mul(e1, Math.cos(t)), mul(e2, Math.sin(t)));
    for (let j = 0; j < ns; j++) { const p = (j / ns) * TAU + TAU / (2 * ns); row.push(add(C, add(mul(dir, R + Math.cos(p) * rad), mul(A, Math.sin(p) * axl)))); }
    P.push(row);
  }
  for (let i = 0; i < ms; i++) for (let j = 0; j < ns; j++) {
    const j2 = (j + 1) % ns, a = P[i][j], b = P[i + 1][j], c = P[i + 1][j2], d = P[i][j2];
    const nz = (cross(sub(b, a), sub(d, a))[2]) / (len(cross(sub(b, a), sub(d, a))) || 1), cz = (a[2] + b[2] + c[2] + d[2]) / 4;
    if (o.skipDown && (cz < C[2] - 0.4 * axl) && Math.abs(nz) > 0.3 && cz < C[2]) continue;
    const mid = add(C, mul(add(mul(e1, Math.cos(((i + 0.5) / ms) * TAU + (o.rot || 0))), mul(e2, Math.sin(((i + 0.5) / ms) * TAU + (o.rot || 0)))), R));
    const out = o.tread ? Math.cos(((j + 1) / ns) * TAU) : 0, f = (1 + (r() - 0.5) * 0.18) * (out > 0.6 ? (i % 2 ? 0.7 : 1.12) : out < -0.6 ? 0.85 : 1); k.quad(a, b, c, d, col, mid, [shade(col, f * 0.85), shade(col, f * 0.85), shade(col, f * 1.05), shade(col, f * 1.05)]);
  }
}
/** A wheel with a tyre: C centre, ax axle, R radius. */
function tyreWheel(k, C, ax, R, r, o = {}) {
  const w = o.w || 3.4, [A] = basis(ax), tyre = o.tyre || '#2c2824';
  mt(M.rubber); lathe(k, sub(C, mul(A, w / 2)), [[R, 0], [R, w]], tyre, r, { seg: 8, ax: A, rot: 0.2, v: 0.2, cap: shade(tyre, 1.25), bot: shade(tyre, 1.1), g: [0.9, 1.05] });
  mt(M.rust); plate(k, add(C, mul(A, w / 2 + 0.15)), A, R * 0.5, 6, o.hub || '#6a4a38', 0.3);
}
/** A spoked wheel of a cart: rim in two bands, eight flat spokes, a hub. */
function spokeWheel(k, C, ax, R, r, wood, iron) {
  const [A, e1, e2] = basis(ax), rot = r() * TAU, at = (rad, t, h = 0) => add(C, add(mul(A, h), add(mul(e1, Math.cos(t) * rad), mul(e2, Math.sin(t) * rad))));
  const org = sub(C, mul(A, 1.2));
  mt(M.rust); lathe(k, org, [[R, 0], [R, 2.4]], iron, r, { seg: 8, ax: A, rot, v: 0.15 });
  mt(M.woodOld); lathe(k, org, [[R - 2.1, 0], [R - 2.1, 2.4]], wood, r, { seg: 8, ax: A, rot, v: 0.15 });
  for (let i = 0; i < 8; i++) { const t = rot + ((i + 0.5) / 8) * TAU; k.quad(at(2, t - 0.1), at(2, t + 0.1), at(R - 2, t + 0.06), at(R - 2, t - 0.06), shade(wood, 0.9 + r() * 0.2)); }
  tube(k, at(0, 0, -2.3), at(0, 0, 2.3), 2.1, 2.1, shade(wood, 0.8), r, { seg: 6, cap: shade(iron, 1.2), bot: shade(iron, 1.2) });
}

// ---------------------------------------------------------------- barrels
const BARREL_PROF = [[7.1, 0], [7.9, 2.4], [8.5, 5], [8.85, 7.6], [8.9, 9], [8.85, 10.4], [8.5, 13], [7.9, 15.6], [7.1, 18]]; // a rounder belly (Ben 18.12.2026: finer small decoration)
function woodBarrel(k, x, y, z, r, o = {}) {
  const col = o.col || pick(r, WOODC), lying = o.lying !== undefined, seg = o.seg || (o.simple ? 8 : 12), prof = o.simple ? [[7.1, 0], [8.7, 9], [7.1, 18]] : BARREL_PROF, H = 18;
  const ax = lying ? [Math.cos(o.lying), Math.sin(o.lying), 0] : [0, 0, 1], org = lying ? [x - (ax[0] * H) / 2, y - (ax[1] * H) / 2, z + 8.9] : [x, y, z];
  const L = (p, c, ex = {}) => lathe(k, org, p, c, r, { seg, ax, rot: o.water ? 0 : 0.2, ...ex });
  mt(M.woodOld); L(prof, col, { v: 0.22, cap: o.open ? null : mixc(col, '#b89868', 0.3), bot: lying ? shade(col, 0.9) : null });
  mt(M.rust); for (const h of o.simple ? [3.2] : [1.8, 6.2, 11.8, 16.2]) L([[radAt(prof, h - 0.7) + 0.3, h - 0.7], [radAt(prof, h + 0.7) + 0.3, h + 0.7]], IRON, { v: 0.1, g: [0.9, 1] }); // four hoops
  if (!o.simple && !lying && !o.open) { mt(M.woodOld); L([[7.1, 18], [7.3, 18.6], [6.5, 18.6], [6.3, 17.7]], shade(col, 0.85), { v: 0.1 }); k.box(x + 3.2, y + 1.4, 1.5, 1.5, z + 17.7, 0.9, shade(col, 0.6), 0.4); } // the chime standing over the head, and the bung
  mt(M.none); if (o.water) k.disc(x, y, z + 15.6, radAt(prof, 15.6) - 0.6, '#33403f', seg);
}
function oilDrum(k, x, y, z, r, o = {}) {
  const m = o.col || pick(r, METAL), seg = o.seg || (o.cheap ? 8 : 12), lying = o.lying !== undefined, H = 19, rust = '#7a4020';
  const prof = o.cheap ? [[6.9, 0], [7.5, 1.2], [7.5, 17.8], [6.9, 19]] : [[6.9, 0], [7.5, 1.3], [7.5, 9], [6.9, 10.2], [7.5, 11.4], [7.5, 17.6], [6.9, 19]];
  const cols = o.cheap ? [mixc(m, rust, r() * 0.5), m, shade(m, 1.06)] : [mixc(m, rust, 0.2 + r() * 0.4), mixc(m, rust, r() * 0.3), m, m, m, shade(m, 1.08)];
  const ax = lying ? [Math.cos(o.lying), Math.sin(o.lying), 0] : [0, 0, 1], org = lying ? [x - (ax[0] * H) / 2, y - (ax[1] * H) / 2, z + 7.5] : [x, y, z];
  mt(o.cheap ? M.metalPaint : M.rust); lathe(k, org, prof, cols, r, { seg, ax, rot: 0.2, v: 0.14, cap: shade(m, 0.8), bot: lying ? shade(m, 0.8) : null });
  if (!o.cheap && !lying) { mt(M.rust); lathe(k, [x, y, z], [[6.9, 19], [7.2, 19.5], [6.4, 19.5], [6.2, 18.9]], shade(m, 0.9), r, { seg, rot: 0.2, v: 0.1 }); plate(k, [x + 3.4, y + 1.6, z + 19.15], [0, 0, 1], 1.2, 6, shade(m, 0.55), 0.2); plate(k, [x - 3.6, y - 2.2, z + 19.1], [0, 0, 1], 0.6, 5, shade(m, 0.6), 0.1); } // the rolled rim, the bung and the vent
  if (!o.cheap && !lying) { const t = r() * TAU; k.quad([x + Math.cos(t - 0.4) * 7.6, y + Math.sin(t - 0.4) * 7.6, z + 3], [x + Math.cos(t + 0.4) * 7.6, y + Math.sin(t + 0.4) * 7.6, z + 3], [x + Math.cos(t + 0.4) * 7.6, y + Math.sin(t + 0.4) * 7.6, z + 7.5], [x + Math.cos(t - 0.4) * 7.6, y + Math.sin(t - 0.4) * 7.6, z + 7.5], mixc(rust, '#2a1a10', 0.4)); }
}
export function barrel(k, x, y, r, o = {}) {
  const t = r(), lyAng = r() * Math.PI, kind = o.kind || (t < 0.42 ? 'wood' : t < 0.65 ? 'oil' : t < 0.8 ? 'lying' : 'open');
  if (kind === 'wood') woodBarrel(k, x, y, 0, r, { simple: o.simple });
  else if (kind === 'oil') oilDrum(k, x, y, 0, r, {});
  else if (kind === 'lying') { if (r() < 0.5) woodBarrel(k, x, y, 0, r, { lying: lyAng }); else oilDrum(k, x, y, 0, r, { lying: lyAng }); }
  else woodBarrel(k, x, y, 0, r, { open: true, water: true });
  if (!o.simple && kind !== 'lying' && r() < 0.3) { const a = r() * TAU; woodBarrel(k, x + Math.cos(a) * 18.5, y + Math.sin(a) * 18.5, 0, r, { simple: true, seg: 6 }); }
}

// ---------------------------------------------------------------- crates
/** A slatted box: a dark core with slats, corner strips and a brace laid on its faces (flat strips, so a crate costs about 60 triangles). */
function slatBox(k, x, y, z, W, D, H, a, r, o = {}) {
  const col = o.col || pick(r, WOODC), f = frame(x, y, a), ns = o.slats || 4, FACES = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  mt(M.woodPlank); k.box(x, y, W - 0.8, D - 0.8, z, H, '#35271a', a);
  for (let s = 0; s < 4; s++) {
    const [nu, nv] = FACES[s], cu = (nu * W) / 2, cv = (nv * D) / 2, tu = -nv, tv = nu, hw = (nu ? D : W) / 2;
    const P = (off, t, zz) => f(cu + nu * off + tu * t, cv + nv * off + tv * t, zz);
    for (let j = 0; j < ns; j++) {
      const z0 = z + (j * H) / ns + 0.35, z1 = z + ((j + 1) * H) / ns - 0.45, c = shade(col, 1.25 + (r() - 0.5) * 0.22);
      k.quad(P(0.4, -hw + 0.3, z0), P(0.4, hw - 0.3, z0), P(0.4, hw - 0.3, z1), P(0.4, -hw + 0.3, z1), c, null, [shade(c, 0.78), shade(c, 0.78), c, c]);
    }
    for (const sg of [-1, 1]) k.quad(P(0.7, sg * (hw - 1.8), z), P(0.7, sg * hw, z), P(0.7, sg * hw, z + H), P(0.7, sg * (hw - 1.8), z + H), shade(col, 0.8));
    if (s % 2 === 0 && !o.noBrace) k.quad(P(0.75, -hw + 1.6, z + 1.2), P(0.75, -hw + 3.4, z + 1.2), P(0.75, hw - 1.6, z + H - 1.2), P(0.75, hw - 3.4, z + H - 1.2), shade(col, 0.92));
  }
  if (o.top !== false) for (let j = 0; j < 3; j++) {
    const u0 = -W / 2 + 0.6 + (j * (W - 1.2)) / 3, u1 = u0 + (W - 1.2) / 3 - 0.7, zt = z + H + 0.35, c = shade(col, 1.02 + (r() - 0.5) * 0.2);
    k.quad(f(u0, -D / 2 + 0.2, zt), f(u1, -D / 2 + 0.2, zt), f(u1, D / 2 - 0.2, zt), f(u0, D / 2 - 0.2, zt), c);
  }
  if (o.top !== false && !o.noBrace) for (const sg of [-1, 1]) { const v0 = sg * (D / 2 - 2.6), zt = z + H + 0.7, c = shade(col, 0.82); k.quad(f(-W / 2 + 0.3, v0 - 0.9, zt), f(W / 2 - 0.3, v0 - 0.9, zt), f(W / 2 - 0.3, v0 + 0.9, zt), f(-W / 2 + 0.3, v0 + 0.9, zt), c); mt(M.rust); for (const su of [-1, 0, 1]) { const p = f(su * (W / 2 - 2), v0, zt + 0.12); k.quad([p[0] - 0.3, p[1] - 0.3, p[2]], [p[0] + 0.3, p[1] - 0.3, p[2]], [p[0] + 0.3, p[1] + 0.3, p[2]], [p[0] - 0.3, p[1] + 0.3, p[2]], '#2e2a26'); } mt(M.woodPlank); } // battens and nails
}
export function crate(k, x, y, r, o = {}) {
  const t = r(), W = rr(r, 14.5, 18), H = rr(r, 12, 15), a = r() * TAU, kind = o.kind || (t < 0.3 ? 'single' : t < 0.55 ? 'stack' : t < 0.75 ? 'open' : t < 0.88 ? 'tarp' : 'single');
  if (kind === 'single') slatBox(k, x, y, 0, W, W * rr(r, 0.85, 1), H, a, r);
  else if (kind === 'stack') {
    slatBox(k, x, y, 0, W, W, H, a, r);
    const f = frame(x, y, a), p = f(rr(r, -1.5, 1.5), rr(r, -1.5, 1.5));
    slatBox(k, p[0], p[1], H, W * 0.86, W * 0.86, H * 0.85, a + rr(r, -0.35, 0.35), r);
  } else if (kind === 'open') {
    slatBox(k, x, y, 0, W, W, H, a, r, { top: false });
    const straw = r() < 0.5, f = frame(x, y, a);
    if (straw) { mt(M.straw); lathe(k, [x, y, H - 0.5], [[W / 2 - 1, 0], [W / 2 - 2.2, 2], [3, 4.2]], pick(r, STRAW), r, { seg: 6, v: 0.3 }); for (let i = 0; i < 4; i++) { const p = f(rr(r, -5, 5), rr(r, -5, 5), H + 2); k.tri(p, add(p, [rr(r, -3, 3), rr(r, -3, 3), 3]), add(p, [rr(r, -2, 2), rr(r, -2, 2), 0.2]), shade(pick(r, STRAW), 1.1)); } }
    else { mt(M.leaf); const c = pick(r, FRUIT); for (let i = 0; i < 7; i++) { const p = f(-4.5 + (i % 3) * 4.5 + rr(r, -1, 1), -3.5 + Math.floor(i / 3) * 3.6 + rr(r, -1, 1)); lump(k, [p[0], p[1], H + 0.6 + (i % 2) * 0.5], 2.3, 2.3, 2, 0, i % 4 === 3 ? pick(r, FRUIT) : c, r, { low: true, jit: 0.25 }); } }
  } else { // a crate under a tarp
    slatBox(k, x, y, 0, W, W, H, a, r); const f = frame(x, y, a), tc = pick(r, [...CANVAS, '#6f7a4a', '#8a6a3c']), q = W / 2, G = [];
    for (const u of [-q - 2, -q - 0.4, -q * 0.4, q * 0.4, q + 0.4, q + 2.2]) { const edge = Math.abs(u) > q, row = []; for (const v of [-q - 1.6, 0, q + 1.6]) row.push(f(u, v, (edge ? H - 3.5 : H + 0.9) - (Math.abs(v) > q ? 2.5 : 0), edge || Math.abs(v) > q ? 0.35 * k.S : 0)); G.push(row); }
    mt(M.canvas); sheet(k, G, (i, j) => shade(tc, 0.92 + ((i + j) % 2) * 0.12));
  }
}

// ---------------------------------------------------------------- jars
function jar(k, x, y, r, type, o = {}) {
  const c = o.col || pick(r, CLAY), band = o.band || mixc(c, '#3a2214', 0.35);
  mt(M.clay); if (type === 0) { // an amphora with two handles
    const P = [[2.6, 0], [2.3, 0.7], [4.2, 2.4], [5.5, 4.6], [5.8, 6.6], [5.6, 7.4], [5.1, 9.6], [3.9, 11.8], [2.6, 13.4], [2.5, 14.3], [3.4, 15.0], [3.3, 15.5]]; // foot, belly, a painted band, shoulder, neck, lip
    lathe(k, [x, y, 0], P, [shade(c, 0.8), c, c, c, band, c, c, shade(c, 0.95), c, shade(c, 1.12), shade(c, 1.05)], r, { seg: 12, rot: 0.2, v: 0.1, cap: '#2a1a10' });
    const th = r() * TAU, tg = [-Math.sin(th) * 0.55, Math.cos(th) * 0.55, 0];
    for (const s of [0, Math.PI]) { const cs = Math.cos(th + s), sn = Math.sin(th + s), p = (rad, z, w = 1) => [x + cs * rad + tg[0] * w * (s ? -1 : 1), y + sn * rad + tg[1] * w * (s ? -1 : 1), z]; const N = [2.9, 13.4], O = [7.0, 11.0], Sh = [5.7, 8.4]; k.quad(p(N[0], N[1], -1), p(N[0], N[1], 1), p(O[0], O[1], 1), p(O[0], O[1], -1), shade(c, 0.85)); k.quad(p(O[0], O[1], -1), p(O[0], O[1], 1), p(Sh[0], Sh[1], 1), p(Sh[0], Sh[1], -1), shade(c, 0.85)); }
  } else if (type === 1) { // a wide pot
    lathe(k, [x, y, 0], [[3.8, 0], [3.5, 0.6], [5.2, 2.2], [6.0, 4.0], [6.1, 5.4], [5.9, 6.2], [5.3, 8.0], [4.0, 9.8], [3.9, 10.4], [4.6, 10.9], ...(o.broken ? [] : [[4.5, 11.4]])], [shade(c, 0.8), c, c, band, c, c, c, shade(c, 0.95), shade(c, 1.12), shade(c, 1.05)], r, { seg: 10, rot: 0.1, v: 0.1, cap: o.broken ? null : '#2a1a10', jag: o.broken ? 5 : 0 });
  } else lathe(k, [x, y, 0], [[2.5, 0], [2.3, 0.5], [3.4, 1.9], [3.9, 3.4], [3.8, 4.6], [3.3, 6.2], [2.3, 7.8], [2.0, 8.6], [2.7, 9.2], [2.6, 9.6]], [shade(c, 0.8), c, c, band, c, c, shade(c, 0.95), shade(c, 1.12), shade(c, 1.05)], r, { seg: 10, rot: 0.3, v: 0.1, cap: '#2a1a10' });
}
export function jars(k, x, y, r, o = {}) {
  const n = o.n || 1 + Math.floor(r() * 3), types = [0, 1, 2], placed = [], off = Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const type = n === 1 ? pick(r, [0, 1, 2]) : types[(i + off) % 3], rad = [6.4, 6.4, 4.4][type];
    let p = [x, y]; for (let t = 0; t < 12; t++) { const a = r() * TAU, d = i ? 8 + r() * 6 : 0; p = [x + Math.cos(a) * d, y + Math.sin(a) * d]; if (placed.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > q[2] + rad + 0.6)) break; }
    placed.push([p[0], p[1], rad]); const broken = i === n - 1 && type === 1 && r() < 0.18;
    jar(k, p[0], p[1], r, type, { broken });
    mt(M.clay); if (broken) for (let s = 0; s < 6; s++) { const a = r() * TAU, d = 6 + r() * 6, q = [p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d], sz = 1.4 + r() * 1.8, w = r() * TAU; k.tri([q[0], q[1], 0.3], [q[0] + Math.cos(w) * sz, q[1] + Math.sin(w) * sz, 0.3 + r()], [q[0] + Math.cos(w + 2) * sz * 0.8, q[1] + Math.sin(w + 2) * sz * 0.8, 0.3], pick(r, CLAY)); }
  }
}

// ---------------------------------------------------------------- sacks
export function sacks(k, x, y, r, o = {}) {
  const n = o.n || 3 + Math.floor(r() * 3), m = n >= 4 ? 3 : 2, a = r() * TAU, f = frame(x, y, a), rz = 3.9, tone = r() < 0.3 ? '#d8ccaa' : null;
  const one = (u, v, z, swap, top) => {
    const p = f(u, v), c = vary(tone || pick(r, CANVAS), r, 0.12), ang = f.a + (swap ? 1.5708 : 0) + rr(r, -0.3, 0.3), ca = Math.cos(ang), sa = Math.sin(ang);
    mt(M.canvas); lump(k, [p[0], p[1], z + rz * 0.8], 8.2, 5, rz * 0.92, ang, c, r, { jit: 0.12, g: 0.14 }); // a filled sack lying on its side
    k.box(p[0] + ca * 8.3, p[1] + sa * 8.3, 2.6, 2.2, z + rz * 0.45, 2.2, shade(c, 0.7), -ang); mt(M.straw); k.box(p[0] + ca * 7, p[1] + sa * 7, 0.9, 3.2, z + rz * 0.3, 3, '#5a4630', -ang); // the tied neck and its cord
  };
  for (let i = 0; i < m; i++) one((i - (m - 1) / 2) * 12 + rr(r, -1, 1), rr(r, -2, 2), 0, i % 2 === 1);
  for (let i = 0; i < n - m; i++) one((i - (n - m - 1) / 2) * 11, rr(r, -1.5, 1.5), 5.4, i % 2 === 0, true);
}

// ---------------------------------------------------------------- lantern
export function lantern(k, x, y, ux, uy, r) { // Ben 18.12.2026 (worked out finer): a turned post on a stone foot, a scrolled arm, a six-sided lamp hanging from it
  const l = Math.hypot(ux, uy) || 1; ux /= l; uy /= l;
  const metal = pick(r, ['#2f2a26', '#3a342c', '#33302a']), stone = pick(r, STONE), hi = shade(metal, 1.3), rot = 0.31;
  mt(M.rust); lathe(k, [x, y, 0], [[4.4, 0], [4.4, 1.8], [3.3, 2.6], [2.5, 6.5], [1.5, 8], [1.6, 9], [1.05, 10], [0.95, 39], [1.35, 39.6], [1.35, 40.6], [0.9, 41.4], [0.85, 58], [1.25, 58.5], [0.4, 60.8]],
    [stone, stone, metal, metal, hi, metal, metal, hi, hi, metal, metal, hi, metal], r, { seg: 10, rot, v: 0.1, g: [0.75, 1.05] });
  const A = 11.5, ax = x + ux * A, ay = y + uy * A, at = (u, z) => [x + ux * u, y + uy * u, z];
  beam(k, at(0, 57), at(A + 1.2, 57), 1.1, 1.1, metal); k.box(ax + ux * 1.6, ay + uy * 1.6, 1.5, 1.5, 56.2, 1.6, hi, 0); // the arm and its end knob
  for (let i = 0; i < 5; i++) { const a0 = (i / 5) * 1.5708, a1 = ((i + 1) / 5) * 1.5708; tube(k, at(8.5 * (1 - Math.cos(a0)), 46.5 + 10.2 * Math.sin(a0)), at(8.5 * (1 - Math.cos(a1)), 46.5 + 10.2 * Math.sin(a1)), 0.5, 0.5, metal, r, { seg: 4 }); } // the scroll under the arm
  for (let i = 0; i < 4; i++) { const a0 = (i / 4) * 4.4, a1 = ((i + 1) / 4) * 4.4; tube(k, at(3.2 + 1.5 * Math.cos(a0), 53 + 1.5 * Math.sin(a0)), at(3.2 + 1.5 * Math.cos(a1), 53 + 1.5 * Math.sin(a1)), 0.35, 0.35, metal, r, { seg: 3 }); } // and its curl
  beam(k, [x - uy * 5.5, y + ux * 5.5, 43], [x + uy * 5.5, y - ux * 5.5, 43], 0.8, 0.8, metal); // the bar the lamplighter leans his ladder on
  tube(k, [ax, ay, 55.4], [ax, ay, 57], 0.35, 0.35, metal, r, { seg: 4 });
  lathe(k, [ax, ay, 52.4], [[4.3, 0], [4.0, 0.5], [1.5, 2.3], [0.8, 3]], [metal, hi, metal], r, { seg: 6, rot, v: 0.06 }); // the roof of the lamp
  lathe(k, [ax, ay, 43.4], [[0.3, 0], [0.7, 0.8], [2.3, 1.4], [2.3, 1.9]], [metal, hi, metal], r, { seg: 6, rot, v: 0.06 }); // its foot with a drop below
  mt(M.none); lathe(k, [ax, ay, 45.3], [[2.1, 0], [3.4, 7.1]], '#ffd27a', null, { seg: 6, rot, v: 0, g: [1, 1] }); k.box(ax, ay, 1.3, 1.3, 46, 3.6, '#ffe9b0', 0); // six panes, wider at the top, and the flame behind them
  mt(M.rust); for (let i = 0; i < 6; i++) { const t = rot + (i / 6) * TAU, c = Math.cos(t), s = Math.sin(t); tube(k, [ax + c * 2.2, ay + s * 2.2, 45.3], [ax + c * 3.5, ay + s * 3.5, 52.4], 0.3, 0.3, metal, r, { seg: 3 }); } // the bars between the panes
}

// ---------------------------------------------------------------- fire pit
export function firePit(k, x, y, r, o = {}) {
  const lit = o.lit ?? r() > 0.2, n = o.lite ? 6 : 8, R0 = o.lite ? 9 : 10, nl = o.lite ? 2 : 3;
  mt(M.rock); for (let i = 0; i < n; i++) { const a = (i / n) * TAU + rr(r, -0.1, 0.1); lump(k, [x + Math.cos(a) * R0, y + Math.sin(a) * R0, 1.9], rr(r, 3.9, 4.7), rr(r, 3, 3.6), rr(r, 2.8, 3.6), a, pick(r, STONE), r, { low: true, jit: 0.35 }); }
  mt(M.ash); k.disc(x, y, 0.4, R0 - 3, '#4a4540', 8); k.disc(x + 1.5, y - 1, 0.55, 4.5, '#8a8176', 7);
  const a0 = r() * TAU;
  mt(M.woodOld); for (let i = 0; i < nl; i++) { const t = a0 + (i / nl) * TAU + rr(r, -0.3, 0.3); tube(k, [x + Math.cos(t) * 6.8, y + Math.sin(t) * 6.8, 3.2], [x - Math.cos(t) * 2.5, y - Math.sin(t) * 2.5, 1.5], 1.3, 1.1, pick(r, [CHAR, '#3b3027']), r, { seg: 5, cap: lit ? '#ff9a3a' : '#2a231d' }); }
  mt(M.none); lump(k, [x, y, 1.2], 2.6, 2.6, 1.5, 0, lit ? '#ff9a3a' : '#3a342e', r, { low: true, g: 0.1 });
  if (lit) { lump(k, [x + 2.5, y + 1.5, 1.3], 1.6, 1.6, 1.1, 0, '#ffcf5a', r, { low: true, g: 0 }); lump(k, [x - 2, y - 2.4, 1.1], 1.5, 1.5, 1, 0, '#ff9a3a', r, { low: true, g: 0 }); }
  return { smoke: [x, y, lit ? 5 : 3] };
}

// ---------------------------------------------------------------- trough
export function trough(k, x, y, a, r) {
  const f = frame(x, y, a), stone = r() < 0.55, col = stone ? pick(r, STONE) : pick(r, WOODC), cb = stone ? '#8f7f62' : shade(col, 0.7), L = rr(r, 34, 38), W = 11, H = stone ? 8.5 : 8, t = stone ? 2.6 : 1.5;
  mt(stone ? M.sandstone : M.woodOld); fbox(k, f, 0, -(W - t) / 2, L, t, 0, H, col, cb); fbox(k, f, 0, (W - t) / 2, L, t, 0, H, col, cb);
  for (const s of [-1, 1]) fbox(k, f, s * (L - t) / 2, 0, t, W - 2 * t + 0.2, 0, H, shade(col, 0.92), cb);
  const wl = rr(r, 4.6, 6.6), c = '#3a4e4c'; mt(M.none); k.quad(f(-L / 2 + t, -W / 2 + t, wl), f(L / 2 - t, -W / 2 + t, wl), f(L / 2 - t, W / 2 - t, wl), f(-L / 2 + t, W / 2 - t, wl), c, null, [c, shade(c, 1.15), c, shade(c, 1.15)]);
  mt(stone ? M.sandstone : M.woodOld); if (stone) { fbox(k, f, rr(r, -8, 8), -W / 2 - 0.1, 7, 0.4, 0.5, 5, mixc(col, '#6a7a3a', 0.5)); } else for (const s of [-1, 1]) fbox(k, f, s * (L / 2 - 4), 0, 2, W + 1, 0, 1.4, WOODD);
}

// ---------------------------------------------------------------- baskets
export function baskets(k, x, y, r) {
  const n = 2 + Math.floor(r() * 3), weave = [['#b8955a', '#a07c46'], ['#8a6a3c', '#745630'], ['#c4a468', '#b08c54']][Math.floor(r() * 3)], placed = [], kinds = [['dates', '#6a3f26'], ['lemons', '#d9c24a'], ['oranges', '#d08a30'], ['spice', '#b5702c'], ['spice', '#8a3f2c'], ['spice', '#7a8a3a'], ['spice', '#d9b84a'], ['dates', '#7a4a2a']];
  for (let i = 0; i < n; i++) {
    let p = [x, y]; for (let t = 0; t < 14; t++) { const a = r() * TAU, d = i ? 11 + r() * 5 : 0; p = [x + Math.cos(a) * d, y + Math.sin(a) * d]; if (placed.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > 12.6)) break; } placed.push(p);
    const big = 0.9 + r() * 0.3, [kind, kc] = pick(r, kinds);
    mt(M.straw); lathe(k, [p[0], p[1], 0], [[4.2, 0], [4.9, 1.4], [5.5, 2.9], [5.9, 4.3], [6.2, 5.6], [6.4, 6.6], [6.9, 6.9], [6.8, 7.4], [6.3, 7.2]].map(([a, b]) => [a * big, b * big]), [weave[0], weave[1], weave[0], weave[1], weave[0], shade(weave[1], 0.85), shade(weave[0], 1.1), weave[1]], r, { seg: 10, rot: r(), v: 0.2, cap: shade(kc, 0.75) });
    const hz = 7.2 * big;
    mt(kind === 'spice' ? M.none : M.leaf); if (kind === 'spice') lathe(k, [p[0], p[1], hz - 1], [[5.6 * big, 0], [0, 4.2]], kc, r, { seg: 6, rot: 0.3, v: 0.1 });
    else for (let j = 0; j < 2; j++) lump(k, [p[0] + (j ? 2 : -2), p[1] + (j ? -1.2 : 1.4), hz + 0.7], 3, 3, 2.5, 0, vary(kc, r, 0.2), r, { low: true, jit: 0.2, g: 0.2 });
    if (i === 0 && r() < 0.6) { mt(M.straw); const th = r() * TAU, c = [p[0] + Math.cos(th) * 5.6, p[1] + Math.sin(th) * 5.6], d = [-Math.sin(th) * 0.5, Math.cos(th) * 0.5, 0]; k.quad(sub([p[0] + Math.cos(th) * 5.9, p[1] + Math.sin(th) * 5.9, hz], d), add([p[0] + Math.cos(th) * 5.9, p[1] + Math.sin(th) * 5.9, hz], d), add([p[0] - Math.cos(th) * 5.9, p[1] - Math.sin(th) * 5.9, hz], d), sub([p[0] - Math.cos(th) * 5.9, p[1] - Math.sin(th) * 5.9, hz], d), weave[1]); void c; }
  }
}

// ---------------------------------------------------------------- market stall (back to the wall; (x,y) is the middle of the back edge, (nx,ny) points out)
export function stall(k, x, y, nx, ny, r) {
  const l = Math.hypot(nx, ny) || 1, f = frame(x, y, Math.atan2(ny / l, nx / l)), S = k.S;
  const pair = pick(r, [['#b5702c', '#e6dcc0'], ['#3f6a7a', '#e6dcc0'], ['#8a3f2c', '#e0d4b0'], ['#7a8a3a', '#e6dcc0'], ['#c9a23a', '#efe6cc'], ['#6a4a7a', '#e0d4b0']]), wood = pick(r, WOODC);
  mt(M.woodOld); for (const sv of [-1, 1]) { tube(k, f(2, sv * 25.5, 0), f(2, sv * 25.5, 50), 1.15, 1, WOODD, r, { seg: 5, cap: '#5a3f28' }); tube(k, f(19.5, sv * 25.5, 0), f(19.5, sv * 25.5, 42), 1.15, 1, WOODD, r, { seg: 5, cap: '#5a3f28' }); }
  beam(k, f(19.5, -27, 41.6), f(19.5, 27, 41.6), 1.6, 1.6, WOODD); beam(k, f(2, -27, 49.6), f(2, 27, 49.6), 1.6, 1.6, WOODD);
  // the counter
  mt(M.woodPlank); fbox(k, f, 14, 0, 12, 40, 14.6, 1.8, wood); fbox(k, f, 13.4, 0, 10.4, 38.6, 0, 14.6, '#35271a');
  for (let i = 0; i < 12; i++) { const v0 = -19.6 + i * 3.27, c = shade(wood, 0.78 + r() * 0.3); k.quad(f(20.1, v0, 0), f(20.1, v0 + 2.9, 0), f(20.1, v0 + 2.9, 14.6), f(20.1, v0, 14.6), c, null, [shade(c, 0.8), shade(c, 0.8), c, c]); }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const u0 = 8.2 + i * 3.8, c = shade(wood, 0.85 + r() * 0.25); k.quad(f(u0, s * 19.9, 0), f(u0 + 3.4, s * 19.9, 0), f(u0 + 3.4, s * 19.9, 14.6), f(u0, s * 19.9, 14.6), c); }
  // the awning: stripes, sagging, a scalloped lip with a free edge in the wind
  const G = [], rowsU = [[-0.5, 49.6], [7, 47], [14, 44.2], [21.5, 41], [24, 38.4]];
  for (let i = 0; i <= 9; i++) { const v = -27 + i * 6; G.push(rowsU.map(([u, z], j) => f(u, v, z - Math.sin((i / 9) * Math.PI) * (j > 0 && j < 4 ? 1.6 : 0.6), j === 4 ? 0.8 * S : 0))); }
  mt(M.cloth); sheet(k, G, (i, j) => { const c = i % 2 ? pair[1] : pair[0]; return [shade(c, 0.85 + j * 0.05), shade(c, 0.85 + j * 0.05), shade(c, 0.92 + j * 0.06), shade(c, 0.92 + j * 0.06)].length === 4 ? [shade(c, 0.88 + j * 0.04), shade(c, 0.88 + j * 0.04), shade(c, 0.88 + j * 0.04 + 0.04), shade(c, 0.88 + j * 0.04 + 0.04)] : c; });
  for (let i = 0; i < 9; i++) { const v0 = -27 + i * 6, c = i % 2 ? pair[1] : pair[0], p0 = f(24, v0, 38.4, 0.8 * S), p1 = f(24, v0 + 6, 38.4, 0.8 * S); k.quad(f(24, v0, 38.4), f(24, v0 + 6, 38.4), f(24.4, v0 + 6, 34.8, 0.7 * S), f(24.4, v0, 34.8, 0.7 * S), shade(c, 0.9)); k.tri(f(24.4, v0, 34.8, 0.7 * S), f(24.4, v0 + 6, 34.8, 0.7 * S), f(24.6, v0 + 3, 32.6, 1 * S), shade(c, 0.95)); void p0; void p1; }
  // goods on the counter: baskets with fruit and spices
  const goods = [[-14, 'fruit'], [-2, 'spice'], [11, 'fruit']];
  for (const [v, kind] of goods) {
    mt(M.straw); const px = f(14.2 + rr(r, -1.5, 1.5), v + rr(r, -1.5, 1.5)), bc = pick(r, ['#b8955a', '#a07c46', '#8a6a3c']);
    lathe(k, [px[0], px[1], 16.4], [[3, 0], [4.2, 3.2]], bc, r, { seg: 6, rot: r(), v: 0.14, cap: '#3a2a1a' });
    mt(kind === 'spice' ? M.none : M.leaf); if (kind === 'spice') lathe(k, [px[0], px[1], 18.8], [[3.9, 0], [0, 3.6]], pick(r, ['#b5702c', '#8a3f2c', '#d9b84a', '#7a8a3a']), r, { seg: 6, v: 0.1 });
    else for (let j = 0; j < 2; j++) lump(k, [px[0] + (j ? 1.3 : -1.3), px[1] + (j ? -1 : 1), 20], 2.2, 2.2, 1.9, 0, pick(r, FRUIT), r, { low: true, jit: 0.2 });
  }
  // hanging goods on strings from the front beam
  const hv = [-21, -13, -5, 4, 13, 21];
  for (const v of hv) { const L = rr(r, 6, 10), p = f(19.2, v), c = pick(r, ['#8a3f2c', '#c9a23a', '#7a8a3a', '#d8c59a', '#6a3f26']); mt(M.straw); tube(k, [p[0], p[1], 41.2], [p[0], p[1], 41.2 - L], 0.3, 0.3, ROPE, r, { seg: 3 }); mt(M.leaf); lump(k, [p[0], p[1], 41.2 - L - 2], 1.7, 1.7, 2.4, 0, c, r, { low: true, jit: 0.2 }); }
  // beside the stall: a sack and a crate
  const sp = f(12, 23.5); mt(M.canvas); lump(k, [sp[0], sp[1], 4.4], 4.6, 3.6, 4.6, f.a + 0.4, vary(pick(r, CANVAS), r, 0.1), r, { jit: 0.2, g: 0.2 });
  const cp = f(14, -23.2); slatBox(k, cp[0], cp[1], 0, 9, 8, 8, f.a + rr(r, -0.2, 0.2), r, { top: false, noBrace: true, slats: 2 });
}

// ---------------------------------------------------------------- well
/** A block with five faces (no floor): about like k.box but cheaper where it stands on something. */
function blk(k, x, y, L, W, z, h, col, a) { const f = frame(x, y, a), t = z + h, q = (u, v, zz) => f(u, v, zz), hl = L / 2, hw = W / 2, c2 = shade(col, 0.82); k.quad(q(-hl, -hw, t), q(hl, -hw, t), q(hl, hw, t), q(-hl, hw, t), shade(col, 1.08)); k.quad(q(-hl, -hw, z), q(hl, -hw, z), q(hl, -hw, t), q(-hl, -hw, t), col, null, [c2, c2, col, col]); k.quad(q(hl, -hw, z), q(hl, hw, z), q(hl, hw, t), q(hl, -hw, t), shade(col, 0.9), null, [c2, c2, col, col]); k.quad(q(hl, hw, z), q(-hl, hw, z), q(-hl, hw, t), q(hl, hw, t), col, null, [c2, c2, col, col]); k.quad(q(-hl, hw, z), q(-hl, -hw, z), q(-hl, -hw, t), q(-hl, hw, t), shade(col, 0.9), null, [c2, c2, col, col]); }
export function well(k, x, y, r) {
  const a = r() * Math.PI, f = frame(x, y, a), roof = r() < 0.5, wood = pick(r, WOODC), stone = pick(r, STONE);
  mt(M.paving); lathe(k, [x, y, 0], [[13, 0], [13, 7.5]], shade(stone, 0.9), r, { seg: 8, rot: 0.39, v: 0.25 });
  lathe(k, [x, y, 0], [[9.4, 0], [9.4, 7.5]], shade(stone, 0.6), r, { seg: 8, rot: 0.39, v: 0.2 });
  for (let i = 0; i < 8; i++) { const t = ((i + 0.5) / 8) * TAU + 0.39 + 0.39 * 0, c = [x + Math.cos(t) * 11.2, y + Math.sin(t) * 11.2]; blk(k, c[0], c[1], 9.2, 3.8, 7.5, 7.5, vary(pick(r, STONE), r, 0.2), t + Math.PI / 2 + rr(r, -0.04, 0.04)); }
  mt(M.none); k.disc(x, y, 13.4, 9, '#161c1d', 8);
  const ph = roof ? 47 : 44;
  mt(M.woodOld); for (const s of [-1, 1]) tube(k, f(0, s * 13.8, 0), f(0, s * 13.8, ph), 1.4, 1.2, wood, r, { seg: 4, rot: 0.785, cap: shade(wood, 1.1) });
  beam(k, f(0, -15, ph), f(0, 15, ph), 2.2, 2.2, shade(wood, 0.85));
  tube(k, f(0, -13.8, 36), f(0, 14.4, 36), 2.1, 2.1, shade(wood, 0.9), r, { seg: 6, cap: WOODD, bot: WOODD });
  const hd = f(0, 17.5, 36), hp = f(0, 17.5, 30); beam(k, f(0, 14.4, 36), hd, 1.2, 1.2, WOODD); beam(k, hd, hp, 1.2, 1.2, WOODD); tube(k, hp, f(0, 21.5, 30), 0.9, 0.9, shade(wood, 1.2), r, { seg: 4 });
  const bz = rr(r, 17, 26), bp = f(0, -2, bz); mt(M.straw); tube(k, f(0, -2, 36), [bp[0], bp[1], bz + 4.5], 0.4, 0.4, ROPE, r, { seg: 3 });
  mt(M.woodPlank); lathe(k, [bp[0], bp[1], bz], [[2.6, 0], [3.3, 4.5]], pick(r, ['#6b4a2e', '#7a5a38']), r, { seg: 6, v: 0.15, cap: '#161c1d' }); mt(M.rust); tube(k, f(0, -2 - 3.3, bz + 4.5), f(0, -2 + 3.3, bz + 4.5), 0.35, 0.35, IRON, r, { seg: 3 });
  if (roof) { mt(M.woodOld); const rc = shade(pick(r, WOODC), 0.85); for (const s of [-1, 1]) beam(k, f(s * 10, 0, 43), f(s * 0.5, 0, 54), 34, 1.2, rc, f.d(0, 1, 0)); }
  else { const tp = f(rr(r, 18, 24), rr(r, -6, 6)); trough(k, tp[0], tp[1], a + rr(r, -0.2, 0.2) + Math.PI / 2, r); }
  const pp = f(-14, rr(r, -8, 8)); mt(M.none); k.disc(pp[0], pp[1], 0.3, rr(r, 5, 7), '#7b6a4e', 7, 0.7);
}

// ---------------------------------------------------------------- cart
export function cart(k, x, y, a, r) {
  const f = frame(x, y, a), wood = pick(r, WOODC), dark = shade(wood, 0.72), iron = '#3d3a36', load = pick(r, ['hay', 'sacks', 'jars', 'empty']);
  // bed: deck, two sides, two ends
  mt(M.woodOld); fbox(k, f, 0, 0, 38, 18, 9, 1.6, wood); 
  for (const s of [-1, 1]) { fbox(k, f, 0, s * 8.9, 38, 1.3, 10.6, 5.2, shade(wood, 0.95 + s * 0.05)); }
  fbox(k, f, 19.3, 0, 1.3, 16.5, 10.6, 5.2, shade(wood, 0.85)); fbox(k, f, -19.3, 0, 1.3, 16.5, 10.6, 4.4, shade(wood, 1.1));
  for (const s of [-1, 1]) { beam(k, f(-6, s * 6, 8.2), f(44, s * 3.8, 3.6), 1.7, 1.7, dark); }
  beam(k, f(40, -4.6, 3.8), f(40, 4.6, 3.8), 1.4, 1.4, shade(wood, 1.1));
  mt(M.rust); tube(k, f(0, -13, 10), f(0, 13, 10), 1.2, 1.2, iron, r, { seg: 4 });
  for (const s of [-1, 1]) spokeWheel(k, f(0, s * 12, 10), f.d(0, 1, 0), 10, r, wood, iron);
  mt(load === 'hay' || load === 'empty' ? M.straw : load === 'sacks' ? M.canvas : M.clay); if (load === 'hay') { for (let i = 0; i < 3; i++) lump(k, f(-9 + i * 9, rr(r, -2, 2), 12 + 3.2), 9, 7.5, 6, f.a, pick(r, STRAW), r, { jit: 0.35, g: 0.3 }); }
  else if (load === 'sacks') for (let i = 0; i < 4; i++) { const p = f(-11 + (i % 3) * 11 + (i > 2 ? 5 : 0), rr(r, -3, 3)); lump(k, [p[0], p[1], i > 2 ? 18.5 : 14.4], 5.6, 4.4, 4.8, f.a + rr(r, -0.3, 0.3), pick(r, CANVAS), r, { jit: 0.2, g: 0.2 }); }
  else if (load === 'jars') for (let i = 0; i < 2; i++) { const p = f(-7 + i * 14, rr(r, -3, 3)); lathe(k, [p[0], p[1], 10.6], [[2.4, 0], [5.4, 4.2], [5, 8.8], [2.6, 12.6], [3.2, 14]], pick(r, CLAY), r, { seg: 6, v: 0.16, cap: '#2a1a10' }); }
  else { const p = f(rr(r, -12, 12), rr(r, -4, 4)); tube(k, [p[0], p[1], 11], add([p[0], p[1], 11], f.d(rr(r, 8, 14), rr(r, -3, 3), 0)), 1.3, 1.3, ROPE, r, { seg: 4 }); }
}

// ---------------------------------------------------------------- sandbags
// Two models of a sandbag met in the merge of 18.12.2026: sack() from staging (round pillow with a tied neck, also what barracks and emplacements show)
// and bag() (pillow with sewn seams at both ends, layers sagging into the gaps, one bag fallen off the end). Both stay until Ben has chosen;
// ?sandbag=bag shows the other one for a comparison.
const SANDBAG = typeof location !== 'undefined' && new URLSearchParams(location.search).get('sandbag') === 'bag' ? 'bag' : 'sack';
/** A filled bag lying flat (Ben 18.12.2026: the sandbags were lumps with points): a pillow with rounded sides, a flat underside, ends pressed
 *  flat into a sewn seam, sagging a little at both ends. C centre, L/W/H half sizes, ang the direction of its length. */
function bag(k, C, L, W, H, ang, col, r, o = {}) {
  const nu = o.nu || 6, nv = o.nv || 8, ca = Math.cos(ang), sa = Math.sin(ang), sag = o.sag || 0, rings = [], ups = [];
  const sq = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.62);
  for (let i = 0; i <= nu; i++) {
    const t = -1 + (2 * i) / nu, e = Math.abs(t), w = W * (1 - 0.2 * e * e * e), h = H * (1 - 0.76 * e * e * e), zc = C[2] - sag * e * e * H, ring = [];
    for (let j = 0; j < nv; j++) {
      const th = (j / nv) * TAU + 0.39, sx = sq(Math.cos(th)), sz = sq(Math.sin(th)), s = 1 + (r() - 0.5) * 0.1, lat = sx * w * s, z = sz * h * (sz < 0 ? 0.8 : 1) * s;
      ring.push([C[0] + ca * t * L - sa * lat, C[1] + sa * t * L + ca * lat, zc + z, 0]); if (i === 0) ups.push(sz);
    }
    rings.push(ring);
  }
  for (let i = 0; i < nu; i++) { const e = Math.abs(-1 + (2 * i + 1) / nu), crease = e > 0.7 ? 0.88 : 1; for (let j = 0; j < nv; j++) { const j1 = (j + 1) % nv, f = (1 + (r() - 0.5) * 0.08) * crease, c0 = shade(col, f * (0.74 + 0.15 * (ups[j] + 1))), c1 = shade(col, f * (0.74 + 0.15 * (ups[j1] + 1))); k.quad(rings[i][j], rings[i][j1], rings[i + 1][j1], rings[i + 1][j], c0, C, [c0, c1, c1, c0]); } }
  for (const s of [-1, 1]) { // the seam at each end: the cloth pressed flat and sewn, a lip that sticks out
    const ring = rings[s < 0 ? 0 : nu], t0 = s * L, t1 = s * (L + 1.5), w0 = W * 0.8, w1 = W * 0.7, z = C[2] - sag * H, dark = shade(col, 0.78), p = (t, lat, dz) => [C[0] + ca * t - sa * lat, C[1] + sa * t + ca * lat, z + dz, 0];
    const mid = [C[0] + ca * t0, C[1] + sa * t0, z, 0]; for (let j = 0; j < nv; j++) k.tri(mid, ring[j], ring[(j + 1) % nv], dark, C);
    k.quad(p(t0, -w0, 0.45), p(t0, w0, 0.45), p(t1, w1, 0.3), p(t1, -w1, 0.3), shade(col, 0.9), [C[0], C[1], z - 9]); k.quad(p(t0, -w0, -0.35), p(t0, w0, -0.35), p(t1, w1, -0.2), p(t1, -w1, -0.2), dark, [C[0], C[1], z + 9]);
    k.quad(p(t1, -w1, 0.3), p(t1, w1, 0.3), p(t1, w1, -0.2), p(t1, -w1, -0.2), dark, C);
  }
}
/** A filled sandbag: a pillow with a rounded-rectangle outline, flatter underneath, its ends drooping a little, a tied neck at one end.
 *  Fine facets and a shade running from the dark underside to the lit top make it read as cloth, not as a stone. */
function sack(k, C, rx, ry, rz, a, col, r) {
  const M = 12, N = 6, ca = Math.cos(a), sa = Math.sin(a), sq = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e), rows = [], f = 1 + (r() - 0.5) * 0.1, droop = 0.1 + r() * 0.14;
  const at = (lx, ly, z) => [C[0] + lx * ca - ly * sa, C[1] + lx * sa + ly * ca, C[2] + z, 0];
  for (let j = 1; j < N; j++) {
    const ph = -Math.PI / 2 + (j / N) * Math.PI, cz = Math.pow(Math.cos(ph), 0.55), sz = Math.sin(ph), row = [];
    for (let i = 0; i < M; i++) {
      const th = (i / M) * TAU, lx = sq(Math.cos(th), 0.55) * cz * rx, ly = sq(Math.sin(th), 0.7) * cz * ry;
      row.push({ p: at(lx, ly, (sz < 0 ? sz * 0.7 : sz) * rz - droop * rz * (lx / rx) ** 2), c: shade(col, f * (0.72 + 0.34 * (sz + 1) / 2)) });
    }
    rows.push(row);
  }
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < M; i++) { const A = rows[j][i], B = rows[j][(i + 1) % M], D = rows[j + 1][i], E = rows[j + 1][(i + 1) % M]; k.quad(A.p, B.p, E.p, D.p, col, C, [A.c, B.c, E.c, D.c]); }
  for (const [row, z, sh] of [[rows[0], -0.7 * rz, 0.72], [rows[rows.length - 1], rz, 1.06]]) { const pole = at(0, 0, z), pc = shade(col, f * sh); for (let i = 0; i < M; i++) { const A = row[i], B = row[(i + 1) % M]; k.tri(pole, A.p, B.p, col, C, [pc, A.c, B.c]); } }
  const n0 = at(rx * 0.99, 0, -droop * rz); k.box(n0[0], n0[1], 2.2, ry * 0.42, n0[2] - 0.9, 1.8, shade(col, 0.82), a); // the tied neck
}
export function sandbags(k, x, y, ang, n, r) {
  const f = frame(x, y, ang), layers = 2 + (r() < 0.4 ? 1 : 0), tone = [pick(r, ['#b7a67a', '#a8976c', '#c2b184']), pick(r, ['#a8976c', '#b7a67a'])];
  mt(M.canvas); for (let L = 0; L < layers; L++) {
    const m = L === 0 ? n : n - (L % 2);
    for (let i = 0; i < m; i++) {
      if (SANDBAG === 'bag') {
        const p = f((i - (m - 1) / 2) * 14.6, (L === 2 ? 0.8 : 0) + rr(r, -0.9, 0.9)), c = vary(pick(r, [...tone, '#b9a878']), r, 0.14);
        bag(k, [p[0], p[1], L * 5.2 + 3.1], 7.6, 5.4, 3.3, ang + rr(r, -0.12, 0.12), c, r, { sag: L ? 0.3 : 0.08 }); // each layer lies in the gaps of the one below and sags into them
      } else {
        const p = f((i - (m - 1) / 2) * 14.4 + (L % 2 ? 0 : 0), (L === 2 ? 0.8 : 0) + rr(r, -0.7, 0.7)), c = vary(pick(r, [...tone, '#b9a878']), r, 0.14);
        sack(k, [p[0], p[1], L * 5.2 + 2.8], 8.2, 5.4, 3.6, ang + rr(r, -0.1, 0.1), c, r);
      }
    }
  }
  if (SANDBAG === 'bag' && r() < 0.5) { const p = f((n / 2) * 14.6 + 5, rr(r, -2, 2)); bag(k, [p[0], p[1], 3.1], 7.6, 5.4, 3.3, ang + 1.2 + rr(r, -0.3, 0.3), vary(pick(r, tone), r, 0.14), r, { sag: 0.08 }); } // one fallen off the end
}

// ---------------------------------------------------------------- mud wall
export function mudWall(k, x, y, ang, r, wallColors) {
  const f = frame(x, y, ang), cols = wallColors && wallColors.length ? wallColors : ['#c49a6c', '#b98a5f', '#a8794f'], col = pick(r, cols), brick = mixc(col, '#9a6a3c', 0.4), sand = '#d3bd94';
  mt(M.mudbrick); for (let i = -3; i <= 3; i++) {
    if (r() < 0.16 && Math.abs(i) < 3) continue;
    const u = i * 19.5, h1 = Math.max(4, 22 - Math.abs(i) * 4 + (r() - 0.5) * 12), h2 = h1 + rr(r, 2, Math.abs(i) < 2 ? 9 : 4), side = r() < 0.5 ? -1 : 1;
    fbox(k, f, u, 0, 19, 7.2, 0, h1, col, sand);
    const uo = u + side * 3.5; fbox(k, f, uo, 0, 11, 6.8, h1, h2 - h1, shade(col, 0.96), null);
    for (let b = 0; b < 2; b++) fbox(k, f, uo - side * 5.2 - side * b * 1.2, 0, 4.6, 7.4, h1 + b * 3.2, 1.6, brick);
    const p = f(uo, 0, h2 + 0.01); k.tri(f(uo - 5.5, -3.4, h2), f(uo + 5.5, -3.4, h2), f(uo + rr(r, -2, 2), 3.4, h2 + rr(r, 1, 3)), shade(col, 1.1));
  }
  for (let i = 0; i < 6; i++) { const u = rr(r, -66, 66), o = (r() < 0.5 ? -1 : 1) * (7 + r() * 14), p = f(u, o); k.box(p[0], p[1], rr(r, 4.2, 6), 2.8, 0, rr(r, 1.8, 3), r() < 0.5 ? brick : col, r() * 3); }
}

// ---------------------------------------------------------------- camp
export function camp(k, x, y, r) {
  const a = r() * TAU, f = frame(x, y, a), S = k.S, cl = pick(r, [['#8a3f2c', '#c8b183'], ['#4a5a62', '#cdb98c'], ['#6e5a3a', '#d8c59a'], ['#7a6a3a', '#d6c28e']]);
  const T = (u, v, z, w = 0) => f(u - 30, v, z, w);
  // tent: eight-sided ridge roof of stripes, valance, gables, entrance, poles, ropes
  const prof = [[-23, 14], [-11.5, 22.8], [0, 34], [11.5, 22.8], [23, 14]], G = [];
  for (let i = 0; i <= 6; i++) G.push(prof.map(([v, z]) => T(-30 + i * 10, v, z)));
  mt(M.canvas); sheet(k, G, (i, j) => { const c = cl[i % 2], b = j === 1 || j === 2 ? 1.08 : 0.9; return [shade(c, b * 0.9), shade(c, b * 0.9), shade(c, b), shade(c, b)]; });
  for (const s of [-1, 1]) { const W = []; for (let i = 0; i <= 6; i++) W.push([T(-30 + i * 10, s * 23, 14), T(-30 + i * 10, s * 23, 1.5, 0.4 * S)]); sheet(k, W, (i) => shade(cl[(i + 1) % 2], 0.7)); }
  k.fan([T(-30, -23, 1.5), T(-30, 23, 1.5), T(-30, 23, 14), T(-30, 0, 34), T(-30, -23, 14)], shade(cl[0], 0.8), T(-20, 0, 15));
  k.fan([T(30, -23, 1.5), T(30, 23, 1.5), T(30, 23, 14), T(30, 0, 34), T(30, -23, 14)], shade(cl[0], 0.85), T(20, 0, 15));
  mt(M.none); k.quad(T(30.3, -7, 1.5), T(30.3, 7, 1.5), T(30.3, 7, 19), T(30.3, -7, 19), '#1d1712');
  mt(M.canvas); for (const s of [-1, 1]) k.quad(T(30.6, s * 7, 1.5), T(30.6, s * 13, 1.5), T(30.6, s * 9.5, 21), T(30.6, s * 7, 21), shade(cl[1], 0.85), null, null);
  mt(M.woodOld); beam(k, T(-34, 0, 34.5), T(34, 0, 34.5), 1.6, 1.6, WOODD);
  for (const e of [-31, 31]) tube(k, T(e, 0, 0), T(e, 0, 34.5), 1.3, 1.1, '#4a3626', r, { seg: 6 });
  for (const [u, v, uu, vv] of [[-34, 0, -58, 0], [34, 0, 58, 0], [-30, -23, -44, -38], [-30, 23, -44, 38], [30, -23, 44, -38], [30, 23, 44, 38]]) { mt(M.straw); tube(k, T(u, v, v === 0 ? 34.5 : 14), T(uu, vv, 0.6), 0.28, 0.28, ROPE, r, { seg: 3 }); mt(M.woodOld); tube(k, T(uu, vv, 0), T(uu - Math.sign(u) * 1.2, vv, 4), 0.5, 0.4, WOODD, r, { seg: 3 }); }
  // rug in front, cushions, fire with tripod and pot
  const rg = pick(r, ['#8a2f28', '#6e5a3a', '#7a2f3a', '#4a5a32']); mt(M.rug); k.quad(f(2, -14, 0.3), f(28, -14, 0.3), f(28, 14, 0.3), f(2, 14, 0.3), rg); k.quad(f(4, -11.5, 0.5), f(26, -11.5, 0.5), f(26, 11.5, 0.5), f(4, 11.5, 0.5), '#d8c08a'); k.quad(f(6, -9, 0.7), f(24, -9, 0.7), f(24, 9, 0.7), f(6, 9, 0.7), shade(rg, 1.15));
  for (let i = 0; i < 3; i++) { const p = f(18 + (i - 1) * 3, (i - 1) * 8.5 + rr(r, -1, 1)); lump(k, [p[0], p[1], 2.8], 4.4, 3.2, 2.4, f.a + rr(r, -0.6, 0.6), pick(r, CLOTH), r, { low: true, jit: 0.15, g: 0.2 }); }
  const fp = f(52, -4), fire = firePit(k, fp[0], fp[1], r, { lite: true, lit: true });
  const legs = [0, 1, 2].map((i) => { const t = a0f(i, r); return [fp[0] + Math.cos(t) * 9, fp[1] + Math.sin(t) * 9]; });
  mt(M.woodOld); for (const l of legs) tube(k, [l[0], l[1], 0], [fp[0], fp[1], 25], 0.7, 0.5, WOODD, r, { seg: 3 });
  mt(M.rust); tube(k, [fp[0], fp[1], 25], [fp[0], fp[1], 14], 0.3, 0.3, IRON, r, { seg: 3 });
  lathe(k, [fp[0], fp[1], 8.4], [[3.2, 0], [5.6, 3.4], [5.4, 6.6], [5.8, 7]], '#2e2a26', r, { seg: 7, v: 0.12, cap: '#4a3a2a' });
  // the household
  const ja = f(70, 20); jars(k, ja[0], ja[1], r, { n: 1 }); const sa = f(66, -22); sacks(k, sa[0], sa[1], r, { n: 3 }); const ba = f(-36, 36); barrel(k, ba[0], ba[1], r, { kind: 'wood', simple: true });
  return { smoke: [fire.smoke[0], fire.smoke[1], 8] };
}
const a0f = (i, r) => (i / 3) * TAU + 0.5;

// ---------------------------------------------------------------- rug stand
const RUGS = [['#8a3f2c', '#c8a24a', '#2f2a22', '#d8c59a'], ['#3f5a5a', '#d8c59a', '#8a3f2c', '#c9a23a'], ['#6e5a3a', '#c8b183', '#4a5a32', '#8a3f2c'], ['#7a3a3a', '#e0c890', '#3a4a4a', '#b5702c']];
export function rugStand(k, x, y, a, r) {
  const f = frame(x, y, a), S = k.S, wood = pick(r, WOODC), m = 2 + (r() < 0.5 ? 1 : 0);
  mt(M.woodOld); for (const sv of [-1, 1]) { tube(k, f(0, sv * 24, 0), f(0, sv * 24, 45), 1.5, 1.2, wood, r, { seg: 5, cap: shade(wood, 1.1) }); fbox(k, f, 0, sv * 24, 22, 2.4, 0, 2.2, WOODD); }
  beam(k, f(0, -26, 43.5), f(0, 26, 43.5), 2.2, 2.2, shade(wood, 0.9));
  const w = (46 - (m - 1) * 1.2) / m;
  for (let q = 0; q < m; q++) {
    const pal = pick(r, RUGS), v0 = -23 + q * (w + 1.2), Ln = rr(r, 22, 31), cols = 4, G = [];
    const rows = [[0, 44.6, 0], [1.7, 43.3, 0], [1.9, 43.3 - Ln * 0.2, 0.2], [2, 43.3 - Ln * 0.6, 0.45], [2, 43.3 - Ln * 0.85, 0.7], [2, 43.3 - Ln, 1]];
    for (const [u, z, ww] of rows) { const row = []; for (let j = 0; j <= cols; j++) row.push(f(u, v0 + (j * w) / cols, z, ww * 0.9 * S)); G.push(row); }
    mt(M.rug); sheet(k, G, (i, j) => { if (i === 0) return shade(pal[0], 0.9); if (i === 1) return pal[3]; if (i === 4) return pal[0]; return (i + j) % 2 ? pal[1] : pal[2]; });
    const last = G[G.length - 1];
    for (let j = 0; j < cols; j++) k.tri(last[j], last[j + 1], add([(last[j][0] + last[j + 1][0]) / 2, (last[j][1] + last[j + 1][1]) / 2, last[j][2] - 2.6], [0, 0, 0]).concat([1.1 * S]), shade(pal[3], 0.95));
  }
  const rc = r() < 0.5 ? 0 : 1, colr = [pick(r, CLOTH), pick(r, CLOTH), pick(r, CLOTH)];
  void rc;
  const roll = (u, v, z, c, c2) => tube(k, f(u, v - 11, z), f(u, v + 11, z), 3, 3, c, r, { seg: 5, cap: c2, bot: c2 });
  roll(15, 0, 3, colr[0], colr[1]); roll(15, 6.3, 3, colr[1], colr[2]); roll(15.5, 3, 8.6, colr[2], colr[0]);
}

// ---------------------------------------------------------------- washing line
export function clothesLine(k, x, y, a, r) {
  const f = frame(x, y, a), S = k.S, wood = pick(r, WOODC), ends = [f(-30, 0), f(30, 0)];
  mt(M.woodOld); for (let i = 0; i < 2; i++) { const t = rr(r, -0.04, 0.04); tube(k, [ends[i][0], ends[i][1], 0], [ends[i][0] + t * 36, ends[i][1], 35], 1.3, 0.9, wood, r, { seg: 5, cap: shade(wood, 1.1) }); }
  const sag = (u) => 33 - 2.4 * (1 - (u / 30) * (u / 30)), N = 4;
  mt(M.straw); for (let i = 0; i < N; i++) { const u0 = -30 + (i * 60) / N, u1 = -30 + ((i + 1) * 60) / N; tube(k, f(u0, 0, sag(u0)), f(u1, 0, sag(u1)), 0.3, 0.3, '#8a7a5a', r, { seg: 3 }); }
  mt(M.cloth); const n = 5 + Math.floor(r() * 4); let u = -26;
  for (let i = 0; i < n && u < 26; i++) {
    const kind = Math.floor(r() * 3), wd = kind === 0 ? rr(r, 7, 9) : kind === 1 ? 7 : rr(r, 5, 6.5), hg = kind === 0 ? rr(r, 8, 11) : kind === 1 ? rr(r, 10, 13) : rr(r, 12, 16), c = pick(r, [...CLOTH, '#e6dcc0', '#d8d0b8', '#e8e0cc', '#c8d0c8']), z0 = sag(u + wd / 2);
    const p = (du, z, w = 0) => f(u + du, 0, z, w);
    if (kind === 0) { k.quad(p(0, z0), p(wd, z0), p(wd, z0 - hg, 0.9 * S), p(0, z0 - hg, 0.9 * S), c, null, [shade(c, 1.05), shade(c, 1.05), shade(c, 0.88), shade(c, 0.88)]); k.tri(p(wd * 0.3, z0 - hg, 0.9 * S), p(wd * 0.7, z0 - hg, 0.9 * S), p(wd * 0.5, z0 - hg - 2.4, 1.2 * S), shade(c, 0.8)); }
    else if (kind === 1) { k.quad(p(0, z0), p(wd, z0), p(wd * 0.9, z0 - hg, 0.8 * S), p(wd * 0.1, z0 - hg, 0.8 * S), c, null, [shade(c, 1.05), shade(c, 1.05), shade(c, 0.9), shade(c, 0.9)]); k.tri(p(0, z0), p(-3.2, z0 - 4.4, 0.7 * S), p(0.9, z0 - 6, 0.5 * S), shade(c, 0.95)); k.tri(p(wd, z0), p(wd + 3.2, z0 - 4.4, 0.7 * S), p(wd - 0.9, z0 - 6, 0.5 * S), shade(c, 0.95)); }
    else { const h2 = wd / 2; k.quad(p(0, z0), p(wd, z0), p(wd, z0 - hg * 0.4, 0.4 * S), p(0, z0 - hg * 0.4, 0.4 * S), c); k.quad(p(0, z0 - hg * 0.4, 0.4 * S), p(h2 - 0.3, z0 - hg * 0.4, 0.4 * S), p(h2 - 0.3, z0 - hg, 1 * S), p(0.3, z0 - hg, 1 * S), shade(c, 0.9)); k.quad(p(h2 + 0.3, z0 - hg * 0.4, 0.4 * S), p(wd, z0 - hg * 0.4, 0.4 * S), p(wd - 0.3, z0 - hg, 1 * S), p(h2 + 0.3, z0 - hg, 1 * S), shade(c, 0.9)); }
    u += wd + rr(r, 0.8, 2.6);
  }
  const bp = f(rr(r, 8, 18), 11); mt(M.straw); lathe(k, [bp[0], bp[1], 0], [[4.4, 0], [5.6, 4.8]], '#a8885a', r, { seg: 6, v: 0.14, cap: '#2a2018' }); mt(M.cloth); lump(k, [bp[0], bp[1], 4.6], 4, 4, 2, 0, pick(r, ['#e6dcc0', '#c8d0c8']), r, { low: true, jit: 0.3 });
}

// ---------------------------------------------------------------- clay oven
export function clayOven(k, x, y, r) {
  const a = r() * TAU, f = frame(x, y, a), clay = pick(r, ['#b89368', '#a98258', '#c2a074', '#b08a60']), stone = pick(r, STONE), rot = a - Math.PI / 8;
  mt(M.sandstone); lathe(k, [x, y, 0], [[13.6, 0], [13.2, 3.4], [12, 6]], [stone, shade(stone, 0.95)], r, { seg: 8, rot, v: 0.2 });
  const dome = [[11.4, 0], [12, 3], [10.8, 7.5], [8, 12.2], [4.4, 15.6], [2.0, 17.6]];
  mt(M.clay); lathe(k, [x, y, 6], dome, clay, r, { seg: 8, rot, v: 0.2, g: [0.85, 1.06], cap: '#2a2018' });
  const inr = (h) => radAt(dome, h) * Math.cos(Math.PI / 8) + 0.25, P = (u, v, h) => f(inr(h) * 1 + 0 * u, v, 6 + h);
  mt(M.none); k.fan([P(0, -3.4, 1.2), P(0, 3.4, 1.2), P(0, 3.4, 5.6), P(0, 0, 7.6), P(0, -3.4, 5.6)], '#1d1510', P(-3, 0, 4));
  k.quad(P(0, -3.4, 5.8), P(0, 3.4, 5.8), P(0, 2.2, 12), P(0, -2.2, 12), '#4a3a2c', null, ['#2a2018', '#2a2018', '#6a5238', '#6a5238']);
  for (let i = 0; i < 5; i++) { const p = f(-3 + (i < 3 ? 0 : 1) * 0.5, 17 + (i < 3 ? i * 3.5 - 3.5 : i * 3.5 - 8.5)); void p; }
  mt(M.woodOld); for (let i = 0; i < 5; i++) { const row = i < 3 ? 0 : 1, c = (i < 3 ? i - 1 : i - 3.5) * 3.5, z = 1.7 + row * 3.1; tube(k, f(-9, 20 + c * 1, z), f(5, 20 + c, z), 1.7, 1.6, pick(r, WOODC), r, { seg: 4, rot: 0.785, bot: '#a0825a', cap: '#a0825a' }); }
  tube(k, f(-22, -18, 0.9), f(7, -16, 0.9), 0.7, 0.7, '#6b4a2e', r, { seg: 4 }); beam(k, f(7, -16, 0.9), f(17, -15, 0.9), 8, 0.7, '#5a4630', [0, 1, 0]);
  mt(M.woodPlank); fbox(k, f, 22, 12, 10, 7, 0, 1.2, shade(pick(r, WOODC), 1.1)); mt(M.none); for (let i = 0; i < 3; i++) { const p = f(22 + (i - 1) * 3, 12 + rr(r, -1, 1)); lump(k, [p[0], p[1], 2.7], 2.2, 1.8, 1.5, f.a, pick(r, ['#c8964a', '#b8843a', '#d0a458']), r, { low: true, jit: 0.2 }); }
  return { smoke: [x, y, 24.5] };
}

// ---------------------------------------------------------------- chicken coop
function hen(k, x, y, a, r) {
  const c = pick(r, ['#e6dcc0', '#8a5a34', '#a85a2c', '#5a3f2a', '#d8c59a']), f0 = frame(x, y, a), f = (u, v, z = 0) => f0(u * 1.5, v * 1.5, z * 1.5);
  mt(M.none); lump(k, f(0, 0, 3.6), 3.4, 2.4, 2.6, a, c, r, { low: true, jit: 0.15 }); lump(k, f(3.4, 0, 6.2), 1.5, 1.4, 1.5, a, shade(c, 1.1), r, { low: true, jit: 0.1 });
  k.tri(f(4.8, -0.5, 6), f(4.8, 0.5, 6), f(6.4, 0, 5.7), '#c9a23a'); k.tri(f(3, -0.2, 7.4), f(3.6, 0.2, 7.4), f(3.3, 0, 8.4), '#a04a38');
  k.tri(f(-3, -1, 4), f(-3, 1, 4), f(-5.4, 0, 6.4), shade(c, 0.8));
}
export function coop(k, x, y, a, r) {
  const f = frame(x, y, a), wood = pick(r, WOODC), W = 24, D = 16, H = 14, z0 = 2.4;
  mt(M.woodOld); for (const sx of [-1, 1]) for (const sy of [-1, 1]) tube(k, f(sx * 10.5, sy * 6.5, 0), f(sx * 10.5, sy * 6.5, z0 + H), 0.8, 0.7, WOODD, r, { seg: 4, rot: 0.785 });
  mt(M.woodPlank); fbox(k, f, 0, 0, W, D, z0, 1.1, shade(wood, 0.8));
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const u = -W / 2 + 1 + i * 3.2; k.quad(f(u, s * D / 2, z0 + 1.1), f(u + 1.4, s * D / 2, z0 + 1.1), f(u + 1.4, s * D / 2, z0 + H), f(u, s * D / 2, z0 + H), shade(wood, 0.9 + r() * 0.25)); }
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const v = -D / 2 + 1 + i * 3.4; k.quad(f(s * W / 2, v, z0 + 1.1), f(s * W / 2, v + 1.4, z0 + 1.1), f(s * W / 2, v + 1.4, z0 + H), f(s * W / 2, v, z0 + H), shade(wood, 0.85 + r() * 0.25)); }
  beam(k, f(-W / 2 - 2, 0, z0 + H + 1), f(W / 2 + 2, 0, z0 + H + 3), D + 3, 1, shade(wood, 1.15), [0, 1, 0]);
  mt(M.woodOld); tube(k, f(-9, 0, z0 + 6), f(9, 0, z0 + 6), 0.6, 0.6, WOODD, r, { seg: 4 });
  const n = 2 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const p = f(rr(r, 17, 26), (i - (n - 1) / 2) * 8 + rr(r, -2, 2)); hen(k, p[0], p[1], r() * TAU, r); }
  const bp = f(16, -11); mt(M.woodOld); lathe(k, [bp[0], bp[1], 0], [[3, 0], [3.8, 1.8]], '#7a5a38', r, { seg: 6, cap: '#c2b070' });
}

// ---------------------------------------------------------------- tarp shelter
export function tarpShelter(k, x, y, a, r) {
  const f = frame(x, y, a), S = k.S, hs = [rr(r, 32, 36), rr(r, 28, 31), rr(r, 28, 30), rr(r, 31, 35)], px = [[-25, -20], [25, -20], [25, 20], [-25, 20]], tc = pick(r, ['#6f7a4a', '#a89a6c', '#8a6a3c', '#5f6e6a', '#b0a07a']), G = [];
  mt(M.woodOld); for (let i = 0; i < 4; i++) tube(k, f(px[i][0], px[i][1], 0), f(px[i][0], px[i][1], hs[i]), 1.1, 0.9, pick(r, WOODC), r, { seg: 5, cap: '#5a3f28' });
  const NU = 5, NV = 4, h = (u, v) => { const tu = (u + 25) / 50, tv = (v + 20) / 40, lo = hs[0] * (1 - tu) + hs[1] * tu, hi = hs[3] * (1 - tu) + hs[2] * tu; return lo * (1 - tv) + hi * tv; };
  for (let i = 0; i <= NU; i++) { const row = []; for (let j = 0; j <= NV; j++) { const u = -25 + (i * 50) / NU, v = -20 + (j * 40) / NV, edge = i === 0 || i === NU || j === 0 || j === NV, sag = edge ? 0 : 2.4 * Math.sin((i / NU) * Math.PI) * Math.sin((j / NV) * Math.PI); row.push(f(u, v, h(u, v) - sag - (i === 0 || i === NU ? 0 : (j === 0 || j === NV ? 1.2 : 0)), j === 0 ? 0.8 * S : 0)); } G.push(row); }
  mt(M.canvas); sheet(k, G, (i, j) => { const b = 0.86 + ((i + j) % 2) * 0.1; return shade(tc, b); });
  mt(M.straw); for (const [u, v] of px) { const p = f(u * 1.35, v * 1.4); tube(k, [f(u, v)[0], f(u, v)[1], h(u, v) - 1], [p[0], p[1], 0.4], 0.3, 0.3, ROPE, r, { seg: 3 }); }
  const cp = f(-8, 8); slatBox(k, cp[0], cp[1], 0, 14, 14, 12, f.a + rr(r, -0.3, 0.3), r, { top: false });
  const bp = f(10, -9); woodBarrel(k, bp[0], bp[1], 0, r, { simple: true, seg: 6 });
  const sp = f(10, 10); mt(M.canvas); lump(k, [sp[0], sp[1], 4.4], 5.4, 4.2, 4.6, f.a, pick(r, CANVAS), r, { jit: 0.2, g: 0.2 });
  fbox(k, f, 0, 0, 30, 22, 0, 0.5, mixc(tc, '#c8b98c', 0.5));
}

// ---------------------------------------------------------------- sign post
export function signPost(k, x, y, a, r) {
  const tx = rr(r, -0.07, 0.07), ty = rr(r, -0.07, 0.07), at = (h) => [x + tx * h, y + ty * h, h], wood = pick(r, WOODC), shop = r() < 0.25;
  mt(M.woodOld); tube(k, [x, y, 0], at(41), 1.4, 1.0, wood, r, { seg: 5, cap: shade(wood, 1.1) });
  const board = (phi, zc, L, hh, tip, c, mark) => {
    const d = [Math.cos(phi), Math.sin(phi), 0], nm = [-Math.sin(phi), Math.cos(phi), 0], base = add(at(zc), mul(nm, 1.6)), P = (t, dz, o = 0.35) => add(add(base, mul(d, t)), add(mul(nm, o), [0, 0, dz]));
    const pts = (o) => [P(-3, -hh, o), P(L - 3 - tip, -hh, o), P(L - 3, 0, o), P(L - 3 - tip, hh, o), P(-3, hh, o)];
    mt(M.woodPlank); k.fan(pts(0.35), c, P(0, 0, -2)); k.fan(pts(-0.35), shade(c, 0.9), P(0, 0, 3));
    const F = pts(0.35), B = pts(-0.35); for (const [i, j] of [[3, 4], [0, 1], [1, 2], [2, 3]]) k.quad(F[i], F[j], B[j], B[i], shade(c, 0.7));
    k.quad(P(-1, -0.4, 0.5), P(L - 7, -0.4, 0.5), P(L - 7, 0.4, 0.5), P(-1, 0.4, 0.5), mark); k.quad(P(L - 6, -1.1, 0.5), P(L - 4.6, 0, 0.5), P(L - 6, 1.1, 0.5), P(L - 6.4, 0, 0.5), mark);
  };
  const cols = ['#c8b183', '#b89868', '#d6c28e', '#a08a5c'], marks = ['#6a2f22', '#2f2a22', '#3a4a5a', '#7a5a2a'];
  if (shop) { const arm = at(38), d = [Math.cos(a), Math.sin(a)]; beam(k, arm, [arm[0] + d[0] * 20, arm[1] + d[1] * 20, 38], 1.2, 1.2, wood); mt(M.rust); for (const t of [3, 16]) tube(k, [arm[0] + d[0] * t, arm[1] + d[1] * t, 37.6], [arm[0] + d[0] * t, arm[1] + d[1] * t, 36.4], 0.25, 0.25, IRON, r, { seg: 3 }); board(a, 31, 20, 5.6, 0.01, pick(r, cols), pick(r, marks)); }
  else { const n = 1 + Math.floor(r() * 3); for (let i = 0; i < n; i++) board(a + (i ? rr(r, -2.6, 2.6) : 0) + (i === 2 ? Math.PI : 0), 35 - i * 7.2, rr(r, 18, 22), 3, 4.4, pick(r, cols), pick(r, marks)); }
}

// ---------------------------------------------------------------- hay
export function hayStack(k, x, y, r) {
  const kind = r() < 0.5 ? 'mound' : 'bales', a = r() * TAU;
  if (kind === 'mound') {
    mt(M.straw); lathe(k, [x, y, 0], [[11, 0], [12.5, 3.5], [9.5, 9.5], [4.5, 14], [0, 16.5]], pick(r, STRAW), r, { seg: 8, rot: 0.2, v: 0.28, g: [0.7, 1.08] });
    for (let i = 0; i < 6; i++) { const t = r() * TAU, h = rr(r, 3, 12), rd = radAt([[11, 0], [12.5, 3.5], [9.5, 9.5], [4.5, 14]], h), c = [x + Math.cos(t) * rd, y + Math.sin(t) * rd, h], d = rr(r, 3, 5); k.tri(c, [c[0] + Math.cos(t + 0.3) * d, c[1] + Math.sin(t + 0.3) * d, c[2] - d * 0.4], [c[0] + Math.cos(t) * d * 0.5, c[1] + Math.sin(t) * d * 0.5, c[2] + 0.6], shade(pick(r, STRAW), 1.12)); }
  } else {
    const f = frame(x, y, a), bale = (u, v, z, da) => { const c = shade(pick(r, STRAW), 0.9 + r() * 0.2), p = f(u, v); mt(M.straw); k.box(p[0], p[1], 14, 8, z, 7, c, f.a + da, shade(c, 0.7)); for (const s of [-1, 1]) { const q = (du, dz) => add(f(u, v), [0, 0, 0]); void q; const g = frame(p[0], p[1], f.a + da), uu = s * 3; mt(M.rust); k.quad(g(uu - 0.3, -4.05, z), g(uu + 0.3, -4.05, z), g(uu + 0.3, -4.05, z + 7), g(uu - 0.3, -4.05, z + 7), '#3a3a30'); k.quad(g(uu - 0.3, 4.05, z), g(uu + 0.3, 4.05, z), g(uu + 0.3, 4.05, z + 7), g(uu - 0.3, 4.05, z + 7), '#3a3a30'); k.quad(g(uu - 0.3, -4, z + 7.05), g(uu + 0.3, -4, z + 7.05), g(uu + 0.3, 4, z + 7.05), g(uu - 0.3, 4, z + 7.05), '#3a3a30'); } };
    bale(0, -5, 0, rr(r, -0.1, 0.1)); bale(1, 4.5, 0, rr(r, -0.1, 0.1)); if (r() < 0.8) bale(-2, -1, 7, rr(r, -0.2, 0.2)); if (r() < 0.45) bale(16, 2, 0, rr(r, -0.3, 0.3));
  }
  const fp = [x + rr(r, 12, 16), y + rr(r, -8, -4)], tp = [fp[0] + 3, fp[1] - 3.4, 31];
  mt(M.woodOld); tube(k, [fp[0], fp[1], 0], tp, 0.6, 0.5, '#6b4a2e', r, { seg: 4 }); mt(M.rust); beam(k, [fp[0] + 0.3, fp[1] - 0.4, 6.4], [fp[0] + 0.3, fp[1] - 0.4, 6.6], 5.5, 0.6, IRON, [1, 1, 0]);
  for (const s of [-1, 0, 1]) tube(k, [fp[0] + s * 2.2, fp[1] - s * 2.2, 6.5], [fp[0] + s * 2.2, fp[1] - s * 2.2, 0], 0.35, 0.2, IRON, r, { seg: 3 });
}

// ---------------------------------------------------------------- tyre pile
export function tyrePile(k, x, y, r) {
  const n = 3 + Math.floor(r() * 4), start = k.count, cols = ['#2a2724', '#34302c', '#3a3632', '#4a3f35'], a = r() * TAU, f = frame(x, y, a);
  const tyre = (C, ax, rim) => { mt(M.rubber); torus(k, C, ax, 5.2, [2, 2.2], pick(r, cols), r, { ms: 16, ns: 6, rot: r(), skipDown: true, tread: true }); if (rim) { mt(M.rust); plate(k, C, ax, 3.2, 8, '#6a4a38', 0.2); } };
  const pos = [[-7, 0, 2.2], [7, 1.5, 2.2], [0, -12.5, 2.2], [0, 0.8, 6.6], [-6, -11, 6.6]];
  for (let i = 0; i < Math.min(n, 5) && k.count - start < 900; i++) { const p = f(pos[i][0] + rr(r, -0.8, 0.8), pos[i][1] + rr(r, -0.8, 0.8)); tyre([p[0], p[1], pos[i][2]], [rr(r, -0.1, 0.1), rr(r, -0.1, 0.1), 1], r() < 0.3); }
  if ((n >= 6 || (n >= 4 && r() < 0.5)) && k.count - start < 940) { const lam = 0.3, ph = a + rr(r, 1.2, 2); tyre([x + Math.cos(a + 2.4) * 9, y + Math.sin(a + 2.4) * 9, 6.9], [Math.cos(ph) * Math.cos(lam), Math.sin(ph) * Math.cos(lam), Math.sin(lam)], false); }
}

// ---------------------------------------------------------------- burnt-out car
/** Rings of points (arrays of equal length) joined by faces; col is a colour or (band, i) => colour. */
function loft(k, rings, col, r, skip) {
  const n = rings[0].length, cen = rings.flat().reduce((s, p) => add(s, p), [0, 0, 0]).map((v) => v / (rings.length * n));
  for (let b = 0; b < rings.length - 1; b++) for (let i = 0; i < n; i++) {
    if (skip && skip(b, i)) continue; const j = (i + 1) % n, c = typeof col === 'function' ? col(b, i) : col;
    k.quad(rings[b][i], rings[b][j], rings[b + 1][j], rings[b + 1][i], c, cen);
  }
  k.fan(rings[0], typeof col === 'function' ? col(0, 3) : col, cen); k.fan(rings[rings.length - 1], typeof col === 'function' ? col(rings.length - 2, 3) : col, cen);
}
const sec = (f, u, hw, zb, zt) => [f(u, -hw * 0.92, zb), f(u, hw * 0.92, zb), f(u, hw, zb + (zt - zb) * 0.45), f(u, hw * 0.9, zt), f(u, -hw * 0.9, zt), f(u, -hw, zb + (zt - zb) * 0.45)];
export function carWreck(k, x, y, a, r) {
  const f = frame(x, y, a), t = r(), kind = t < 0.6 ? 'car' : t < 0.85 ? 'pickup' : 'scooter';
  const soot = '#2b2622', rust = pick(r, ['#6a4a38', '#5a4334', '#7a5a3a', '#74503a']), paint = pick(r, ['#6a8076', '#8a7a52', '#7a6a5a']);
  const bodyCol = (b, i) => { const q = r(); return q < 0.4 ? shade(soot, 1 + r() * 0.5) : q < 0.52 ? shade(paint, 0.7) : shade(rust, 0.85 + r() * 0.4); };
  if (kind === 'scooter') { scooter(k, f, r, soot, rust, paint); return; }
  const pick4 = kind === 'pickup';
  const S = pick4 ? [[-10, 15, 4.2, 15], [10, 15, 4.2, 15], [26, 14.6, 4.4, 13.8], [35, 13, 5, 11]] : [[-35, 13.5, 5, 12.5], [-30, 14.5, 4.6, 14.5], [-14, 15, 4.2, 14.8], [12, 15, 4.2, 14.6], [28, 14.6, 4.4, 13.4], [35, 12.8, 5.2, 10.8]];
  const interior = '#1f1a16';
  mt(M.rust); loft(k, S.map(([u, hw, zb, zt]) => sec(f, u, hw, zb, zt)), bodyCol, r, (b, i) => i === 3 && (pick4 ? b >= 1 : b >= 3) ? true : false);
  // the open bonnet and the engine under it
  const hu = pick4 ? 10 : 12; beam(k, f(hu, 0, 15), f(hu + 6, 0, 31), 27, 0.8, shade(rust, 1.1), [0, 1, 0].map((q, i) => f.d(0, 1, 0)[i]));
  fbox(k, f, 24, 0, 14, 14, 5, 8, '#3a3430'); fbox(k, f, 30, 0, 4, 20, 6, 8, '#4a3a30');
  // cabin: empty window holes between the pillars
  const cu = pick4 ? [-10, 10] : [-17, 11];
  for (const s of [-1, 1]) { beam(k, f(cu[1], s * 14, 14.6), f(cu[1] - 7, s * 12.6, 23.6), 1.7, 1.7, shade(rust, 0.9)); beam(k, f(cu[0] + 6, s * 14.5, 14.8), f(cu[0] + 6, s * 13, 24), 1.5, 1.5, shade(soot, 1.5)); beam(k, f(cu[0], s * 14.5, 14.8), f(cu[0] - 3, s * 12.5, 23.2), 1.7, 1.7, shade(rust, 0.8)); }
  beam(k, f(cu[0] - 3, 0, 23.8), f(cu[1] - 7, 0, 24.6), 25, 0.9, shade(rust, 0.9 + r() * 0.3), f.d(0, 1, 0));
  mt(M.none); fbox(k, f, (cu[0] + cu[1]) / 2 - 2, 0, cu[1] - cu[0] - 6, 26, 14.9, 0.3, interior);
  mt(M.leather); for (const s of [-1, 1]) lump(k, f(cu[0] + 8, s * 5.5, 18.6), 4.2, 4, 3.6, f.a, '#2a2420', r, { low: true, g: 0.1 });
  mt(M.rust); fbox(k, f, cu[1] - 3, 0, 3, 24, 15, 4, '#26201c');
  if (pick4) { // the bed: floor, sides, front wall, tailgate down
    fbox(k, f, -23, 0, 26, 28, 5, 1.2, shade(rust, 0.8)); for (const s of [-1, 1]) fbox(k, f, -23, s * 14, 26, 1.4, 6.2, 6.5, shade(rust, 1 + s * 0.1)); fbox(k, f, -11, 0, 1.4, 28, 6.2, 6.5, shade(rust, 0.9));
    beam(k, f(-36, 0, 6.5), f(-41, 0, 5), 27, 1, shade(rust, 1.05), f.d(0, 1, 0));
  }
  // wheels: one is gone
  const miss = Math.floor(r() * 4), wp = pick4 ? [[22, -15.5], [22, 15.5], [-22, -15.5], [-22, 15.5]] : [[21, -15.5], [21, 15.5], [-21, -15.5], [-21, 15.5]];
  wp.forEach(([u, v], i) => { const C = f(u, v, 6.2), ax = f.d(0, 1, 0); if (i === miss) { mt(M.rust); tube(k, [C[0] - ax[0] * 2 * Math.sign(v), C[1] - ax[1] * 2 * Math.sign(v), 6.2], [C[0] + ax[0] * 2.5 * Math.sign(v), C[1] + ax[1] * 2.5 * Math.sign(v), 6.2], 1.4, 1.4, '#6a4a38', r, { seg: 5 }); lathe(k, [C[0] + ax[0] * 1.4 * Math.sign(v), C[1] + ax[1] * 1.4 * Math.sign(v), 6.2], [[4, 0], [4, 1.6]], '#7a5a40', r, { seg: 6, ax, cap: '#5a3f30' }); } else tyreWheel(k, C, ax, 6.2, r, { w: 3.4 }); });
  // bumpers and a headlamp hole
  mt(M.rust); fbox(k, f, 36, 0, 3, 28, 4.5, 2.4, shade(rust, 0.7)); beam(k, f(-36, -14, 7), f(-36, 14, 4.2), 3, 2, shade(rust, 0.85), [0, 0, 1]);
  mt(M.none); k.quad(f(35.1, -12, 8.6), f(35.1, -7.5, 8.6), f(35.1, -7.5, 10.8), f(35.1, -12, 10.8), '#161210'); k.quad(f(35.1, 7.5, 8.6), f(35.1, 12, 8.6), f(35.1, 12, 10.8), f(35.1, 7.5, 10.8), '#161210');
}
function scooter(k, f0, r, soot, rust, paint) {
  const f = lie(f0, 1.45, 14), body = [shade(rust, 1), shade(paint, 0.7), shade(soot, 1.4), shade(rust, 0.8)];
  const ring = (u, hw, zb, zt) => [f(u, -hw, zb), f(u, hw, zb), f(u, hw * 0.9, zt * 0.7), f(u, 0, zt), f(u, -hw * 0.9, zt * 0.7)];
  mt(M.rust); loft(k, [ring(-17, 5, 6, 13), ring(-9, 6.2, 5, 16), ring(-1, 5.6, 4, 12)], (b, i) => pick(r, body), r);
  beam(k, f(-2, 0, 3.4), f(12, 0, 3.6), 11, 1.2, shade(rust, 0.7), f.d(0, 1, 0)); mt(M.metalPaint); beam(k, f(11, 0, 4), f(13, 0, 22), 8, 2.4, shade(paint, 0.8), f.d(0, 1, 0));
  mt(M.steel); for (const s of [-1, 1]) tube(k, f(16.5, s * 2.4, 5.4), f(13.5, s * 2.4, 21), 0.7, 0.6, '#55585a', r, { seg: 4 });
  tube(k, f(13.5, -8, 23), f(13.5, 8, 23), 0.7, 0.7, '#3a3a38', r, { seg: 5 }); mt(M.none); lump(k, f(15, 0, 24.6), 2.6, 3, 2.2, f.a, '#8a7a5a', r, { low: true });
  mt(M.leather); lump(k, f(-8, 0, 17.6), 8, 4.4, 2.2, f.a, '#2f2a26', r, { low: true, jit: 0.15 }); mt(M.rust); tube(k, f(-17, 3, 4.6), f(-26, 4, 5.6), 1.1, 1.1, '#6a4a38', r, { seg: 4 });
  tyreWheel(k, f(-12, 0, 5.4), f.d(0, 1, 0), 5.4, r, { w: 3.4 }); tyreWheel(k, f(16.5, 0, 5.4), f.d(0, 1, 0), 5.4, r, { w: 3 });
}

// ---------------------------------------------------------------- army camp
const budget = (k, start, max) => k.count - start >= max;
function drum(k, x, y, r, seg, o = {}) { oilDrum(k, x, y, 0, r, { cheap: true, seg, ...o }); }
export function oilDrums(k, x, y, r) {
  const n = 3 + Math.floor(r() * 4), seg = n >= 6 ? 6 : n === 5 ? 7 : 8, cols = [...OLIVE, '#8a4a2a', '#6f7274', '#7a6a58'], placed = [], a = r() * TAU;
  const lyingI = Math.floor(r() * n);
  for (let i = 0; i < n; i++) {
    let p = [x, y]; for (let t = 0; t < 16; t++) { const ang = r() * TAU, d = i ? 12 + r() * 9 : 0; p = [x + Math.cos(ang) * d, y + Math.sin(ang) * d]; if (placed.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > 15.8)) break; }
    placed.push(p); drum(k, p[0], p[1], r, seg, { col: pick(r, cols), lying: i === lyingI && i > 0 ? a : undefined });
  }
}
export function palletStack(k, x, y, a, r) {
  const f = frame(x, y, a), start = k.count;
  mt(M.woodNew); for (const v of [-7, 0, 7]) fbox(k, f, 0, v, 24, 2.6, 0, 2.4, pick(r, WOODC)); fbox(k, f, 0, 0, 24, 18, 2.4, 1, shade(pick(r, WOODC), 1.1));
  const sacks = r() < 0.4, lay = 2;
  mt(sacks ? M.canvas : M.woodNew); for (let l = 0; l < lay; l++) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const u = (i - 0.5) * 11.4 + rr(r, -0.3, 0.3), v = (j - 0.5) * 8.8 + rr(r, -0.3, 0.3), z = 3.4 + l * 7.2;
    if (sacks) { const p = f(u, v); lump(k, [p[0], p[1], z + 3.4], 5.6, 4.4, 3.8, f.a + rr(r, -0.2, 0.2), pick(r, CANVAS), r, { jit: 0.2, g: 0.2 }); }
    else fbox(k, f, u, v, 10.8, 8.4, z, 7, pick(r, [...OLIVE, '#7a5a38', '#8a7a52']), null, rr(r, -0.05, 0.05));
  }
  const sc = '#b87f2c'; mt(M.canvas); for (const u of [-6, 5]) { k.quad(f(u - 0.5, -9.3, 3.4), f(u + 0.5, -9.3, 3.4), f(u + 0.5, -9.3, 17.8), f(u - 0.5, -9.3, 17.8), sc); k.quad(f(u - 0.5, 9.3, 3.4), f(u + 0.5, 9.3, 3.4), f(u + 0.5, 9.3, 17.8), f(u - 0.5, 9.3, 17.8), sc); k.quad(f(u - 0.5, -9.3, 17.9), f(u + 0.5, -9.3, 17.9), f(u + 0.5, 9.3, 17.9), f(u - 0.5, 9.3, 17.9), sc); }
  void start;
}
export function ammoBoxes(k, x, y, a, r) {
  const f = frame(x, y, a), start = k.count, col = pick(r, OLIVE), rows = [[0, 3], [1, 2], [2, 1]];
  for (const [l, m] of rows) for (let i = 0; i < m && !budget(k, start, 170); i++) {
    const u = (i - (m - 1) / 2) * 15 + (l ? 0 : 0) + rr(r, -0.5, 0.5), z = l * 7.2, c = i % 2 ? shade(col, 1.08) : shade(col, 0.95), da = rr(r, -0.06, 0.06), p = f(u, 0);
    mt(M.woodNew); k.box(p[0], p[1], 14, 7.2, z, 7, c, f.a + da, shade(c, 0.65)); const g = frame(p[0], p[1], f.a + da);
    k.quad(g(-7.05, -3.6, z + 5.2), g(7.05, -3.6, z + 5.2), g(7.05, -3.6, z + 5.7), g(-7.05, -3.6, z + 5.7), shade(c, 0.6)); k.quad(g(-4, -3.65, z + 1.8), g(-1.5, -3.65, z + 1.8), g(-1.5, -3.65, z + 4), g(-4, -3.65, z + 4), '#c8b24a');
    mt(M.rust); for (const s of [-1, 1]) k.quad(g(s * 7.1, -1.6, z + 6), g(s * 7.1, 1.6, z + 6), g(s * 8.1, 1.2, z + 4.4), g(s * 8.1, -1.2, z + 4.4), '#3a3a34');
  }
}
export function jerrycans(k, x, y, r) {
  const n = 3 + Math.floor(r() * 4), a = r() * TAU, f = frame(x, y, a), cols = [...OLIVE, '#b09a60', '#7a6a58', '#8a4a2a'];
  for (let i = 0; i < n; i++) {
    const u = (i % 3 - 1) * 8.4 + rr(r, -0.6, 0.6), v = (Math.floor(i / 3) - 0.5) * 5 + rr(r, -0.4, 0.4), p = f(u, v), c = pick(r, cols), da = rr(r, -0.25, 0.25);
    mt(M.metalPaint); k.box(p[0], p[1], 7, 3.4, 0, 9, c, f.a + da, shade(c, 0.7)); const g = frame(p[0], p[1], f.a + da);
    k.quad(g(-1.5, -1.8, 9.01), g(1.5, -1.8, 9.01), g(1.5, 1.8, 9.01), g(-1.5, 1.8, 9.01), shade(c, 0.75)); k.quad(g(0.4, -1.75, 9), g(3.2, -1.75, 9), g(3.2, -1.75, 6.6), g(1.6, -1.75, 6.6), shade(c, 0.6));
    tube(k, g(-2.2, 0.6, 9), g(-2.2, 0.6, 11.2), 0.9, 0.8, shade(c, 0.5), r, { seg: 4 });
  }
}
export function hesco(k, x, y, ang, n, r) {
  const f = frame(x, y, ang), fabric = pick(r, ['#a89a78', '#b0a07c', '#9c9070']), earth = pick(r, ['#a8845c', '#9c7a52', '#b08a60']);
  for (let i = 0; i < n; i++) {
    const u = (i - (n - 1) / 2) * 22.2, p = f(u, 0), c = shade(fabric, 0.94 + r() * 0.1);
    mt(M.canvas); k.box(p[0], p[1], 22, 22, 0, 24, c, ang, shade(c, 0.72)); const g = frame(p[0], p[1], ang);
    for (const s of [-1, 1]) { for (const z of [6, 12, 18]) k.quad(g(-11, s * 11.12, z - 0.3), g(11, s * 11.12, z - 0.3), g(11, s * 11.12, z + 0.3), g(-11, s * 11.12, z + 0.3), '#3a3a38'); for (const uu of [-7, 0, 7]) k.quad(g(uu - 0.3, s * 11.15, 0), g(uu + 0.3, s * 11.15, 0), g(uu + 0.3, s * 11.15, 24), g(uu - 0.3, s * 11.15, 24), '#3a3a38'); }
    mt(M.sand); lump(k, [p[0], p[1], 24.4], 10.6, 10.6, 2.8, ang, earth, r, { jit: 0.55, g: 0.15 });
  }
}
export function floodlight(k, x, y, a, r) {
  const f = frame(x, y, a), H = 75, hwAt = (z) => 3.4 - (1.5 * z) / H, metal = '#5a5e60', fl = (sx, sy, z) => [x + sx * hwAt(z), y + sy * hwAt(z), z], rot = (sx, sy) => [sx * Math.cos(a) - sy * Math.sin(a), sx * Math.sin(a) + sy * Math.cos(a)];
  mt(M.concrete); fbox(k, f, 0, 0, 10, 10, 0, 2.6, '#8a8478', '#6a6458');
  const corner = (i, z) => { const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i], q = rot(c[0], c[1]); return [x + q[0] * hwAt(z), y + q[1] * hwAt(z), z]; };
  mt(M.steel); for (let i = 0; i < 4; i++) tube(k, corner(i, 2.6), corner(i, H), 0.55, 0.4, metal, r, { seg: 3 });
  const lv = [2.6, 20, 38, 56, H];
  for (let l = 0; l < 4; l++) for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, A = corner(i, lv[l]), B = corner(j, lv[l + 1]), A2 = corner(j, lv[l]), B2 = corner(i, lv[l + 1]), mid = mul(add(A, B), 0.5), nrm = [mid[0] - x, mid[1] - y, 0]; strip(k, l % 2 ? A2 : A, l % 2 ? B2 : B, 0.8, shade(metal, 0.9), nrm); }
  for (const z of lv.slice(1)) for (let i = 0; i < 4; i++) { const A = corner(i, z), B = corner((i + 1) % 4, z), mid = mul(add(A, B), 0.5); strip(k, A, B, 0.7, metal, [mid[0] - x, mid[1] - y, 0]); }
  fbox(k, f, 0, 0, 9, 9, H, 1, '#4a4a48');
  for (const s of [-1, 1]) { const lp = f(2.4, s * 3.6, H + 3.6); mt(M.steel); beam(k, f(0, s * 3.6, H + 1), f(2, s * 3.6, H + 3), 1, 1.4, metal); mt(M.metalPaint); k.box(lp[0], lp[1], 4.4, 6.4, H + 0.9, 6.6, '#3f4244', f.a); const g = f(4.7, s * 3.6, H + 4.2); mt(M.none); k.quad(f(4.65, s * 3.6 - 2.6, H + 1.7), f(4.65, s * 3.6 + 2.6, H + 1.7), f(4.65, s * 3.6 + 2.6, H + 6.2), f(4.65, s * 3.6 - 2.6, H + 6.2), '#ffe8a8'); void g; }
}
export function hedgehog(k, x, y, r) {
  const phi = r() * TAU, L = 34, up = Math.sqrt(1 / 3), hz = Math.sqrt(2 / 3), cz = (L / 2) * up, C = [x, y, cz], cols = ['#5a5e60', '#6a4a38', '#4f5456', '#74503a'];
  mt(M.steel); for (let i = 0; i < 3; i++) { const t = phi + (i * TAU) / 3, d = [Math.cos(t) * hz, Math.sin(t) * hz, up]; beam(k, sub(C, mul(d, L / 2)), add(C, mul(d, L / 2)), 2.8, 2.8, pick(r, cols)); }
  mt(M.sand); for (let i = 0; i < 3; i++) { const t = phi + (i * TAU) / 3; lump(k, [x - Math.cos(t) * hz * L / 2 * 0.9, y - Math.sin(t) * hz * L / 2 * 0.9, 0.8], 3.4, 3, 1.6, t, '#c4ae84', r, { low: true, jit: 0.3 }); }
}
export function campTable(k, x, y, a, r) {
  const f = frame(x, y, a), start = k.count, TL = 36, TW = 22, TH = 17, wood = pick(r, WOODC), metal = '#4a4a46';
  mt(M.woodPlank); fbox(k, f, 0, 0, TL, TW, TH, 1.4, wood, shade(wood, 0.7));
  mt(M.steel); for (const s of [-1, 1]) { tube(k, f(s * 13, -9, 0), f(s * 13, 9, TH), 0.6, 0.6, metal, r, { seg: 4 }); tube(k, f(s * 13, 9, 0), f(s * 13, -9, TH), 0.6, 0.6, metal, r, { seg: 4 }); }
  tube(k, f(-13, 0, 7), f(13, 0, 7), 0.4, 0.4, metal, r, { seg: 3 });
  const z = TH + 1.45, mc = '#d8cba0'; mt(M.cloth); k.quad(f(-14, -9, z), f(2, -9, z), f(2, 9, z), f(-14, 9, z), mc); k.quad(f(-12, -6, z + 0.05), f(-5, -6, z + 0.05), f(-5, 1, z + 0.05), f(-12, 1, z + 0.05), '#a8b27a'); k.quad(f(-4, 2, z + 0.05), f(0, 2, z + 0.05), f(0, 7, z + 0.05), f(-4, 7, z + 0.05), '#b8946a');
  k.quad(f(-13, 3, z + 0.1), f(-1, -2, z + 0.1), f(-0.6, -1.4, z + 0.1), f(-12.6, 3.6, z + 0.1), '#2f2a22'); k.quad(f(-8, -8, z + 0.1), f(-7.5, -8, z + 0.1), f(-7.5, 8, z + 0.1), f(-8, 8, z + 0.1), '#3a4a5a');
  mt(M.woodNew); fbox(k, f, 11, -5, 10, 7, z, 6, pick(r, OLIVE), '#3a3f2a'); mt(M.steel); tube(k, f(14, -7, z + 6), f(15, -8, z + 24), 0.3, 0.2, '#2a2a28', r, { seg: 3 }); mt(M.woodNew); k.quad(f(8.2, -8.55, z + 3), f(11, -8.55, z + 3), f(11, -8.55, z + 5), f(8.2, -8.55, z + 5), '#c8b24a');
  mt(M.steel); fbox(k, f, 9, 6, 4, 3, z, 2.4, '#3a3a34', null, 0.4); mt(M.cloth); k.quad(f(1, 5, z + 0.1), f(5, 5.5, z + 0.1), f(5, 8, z + 0.1), f(1, 8, z + 0.1), '#e0d8c0');
  for (const s of [-1, 1]) { const p = f(s * 6, -19.5 * 1 - 0), q = f(s * 6, 19.5); for (const [P, rot] of [[p, 0], [q, 0.5]]) { const sc = shade(pick(r, OLIVE), 1.1); mt(M.canvas); k.box(P[0], P[1], 8, 8, 10.4, 1.2, sc, f.a + rot); for (let i = 0; i < 3; i++) { const t = f.a + rot + (i / 3) * TAU; mt(M.steel); tube(k, [P[0], P[1], 10.4], [P[0] + Math.cos(t) * 4, P[1] + Math.sin(t) * 4, 0], 0.5, 0.4, metal, r, { seg: 3 }); } } void start; break; }
}
