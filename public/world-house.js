// world-house.js - one house of the town, built into ONE geometry (world-kit.js). The body is exactly the one city3d.js used to draw: the same
// rectangle of the simulation, the same storeys, the same set-back top storey and the same kind of roof (c.roof); what is new is everything on it:
// a plinth, plaster patches, bare bricks, cracks, windows of many kinds (sills, lintels, arches, shutters, grilles, wooden bays, curtains),
// arched doors with steps, balconies, awnings, parapets with horns or merlons, water spouts with their streaks, beam ends, an outside stair,
// drifts of sand at the foot of the walls and the life on the roofs (tanks, dishes, washing, rugs, pots, a pergola with cushions ...).
// Everything random comes from c.seed, so both browsers build the same town. Picture only: nothing here is read by the simulation.
import { noteDoor } from './house-door.js';
import { mixc, shade, vary, rng, pick, mt, ly, stretch, onRoof } from './world-kit.js';
import { MAP } from './map-theme.js';
import { M } from './world-mats.js';
import { agave } from './world-plants.js';
import { Q } from './sim.js';
import { roofSpot, garrisonSpot } from './house-up.js';
import { tube, beam } from './world-props.js';

const FL = 58, SAND = '#dcc49a', NRM = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const CLOTH = ['#b5452f', '#a8592f', '#3f6a7a', '#7a8a3a', '#c8a24a', '#8a4a6a', '#5a7a6a', '#b07a3a'], PALE = '#e6dcc0';
const RUGS = [['#8a2f28', '#d8c08a', '#2f4a5a'], ['#3f5a6a', '#d8c59a', '#8a3f2c'], ['#6e5a3a', '#c8b183', '#4a5a32'], ['#7a2f3a', '#e0c890', '#3a3a5a']];
const WASH = ['#e8e0cc', '#c8d0d8', '#d8b0a0', '#b8c8a8', '#e0d0a0', '#9ab0c0', '#d0a070', '#f0ece0'];
const CLAY = ['#a5643c', '#b8744a', '#8e5535', '#c08a5a'], BRICK = ['#9a6a44', '#a87850', '#8a5c3a', '#b08458'];

// ---- a wall face: u runs along it, z up, `out` is the distance in front of it
export const mkFace = (cx, cy, w, d, fi, z0, z1) => { const [nx, ny] = NRM[fi]; return { nx, ny, tx: -ny, ty: nx, cx, cy, half: nx ? w / 2 : d / 2, len: nx ? d : w, z0, z1, fi, blk: [] }; };
export const fp = (f, u, z, out = 0, w = 0) => [f.cx + f.nx * (f.half + out) + f.tx * u, f.cy + f.ny * (f.half + out) + f.ty * u, z, w];
export const fq = (k, f, u0, z0, u1, z1, out, col, cols) => k.quad(fp(f, u0, z0, out), fp(f, u1, z0, out), fp(f, u1, z1, out), fp(f, u0, z1, out), col, [f.cx, f.cy, (z0 + z1) / 2], cols);
export const fb = (k, f, u, z, wu, hz, dep, col, out = 0, cb) => { const m = f.half + out + dep / 2; k.box(f.cx + f.nx * m + f.tx * u, f.cy + f.ny * m + f.ty * u, f.nx ? dep : wu, f.nx ? wu : dep, z, hz, col, 0, cb); };
const blocked = (f, u, pad, s = 0) => f.blk.some((b) => u + pad > b[0] && u - pad < b[1] && b[2] > s);
const post = (k, x, y, z, h, rad, c) => k.frustum(x, y, z, rad, rad, h, c, 4, { rot: 0.785 });
const wire = (k, a, b, wid, c) => k.quad(a, b, [b[0], b[1], b[2] + wid, b[3] || 0], [a[0], a[1], a[2] + wid, a[3] || 0], c);
const rod = (k, A, B, rad, c, seg = 5) => tube(k, A, B, rad, rad, c, null, { seg, v: 0 }); // a thin round rod; draws no random number

// ---- things on a roof. (x, y) is the middle of the thing, z the roof it stands on.
export function tank(k, x, y, z, q, P) {
  const R = 8 + q() * 3, hh = 13 + q() * 5, leg = 8 + q() * 5, c = pick(q, [P.steel, '#7a7468', '#8a8f92', '#5f6a70']);
  mt(M.rust); for (const sx of [-1, 1]) for (const sy of [-1, 1]) post(k, x + sx * R * 0.62, y + sy * R * 0.62, z, leg, 1.1, '#4a443c');
  k.box(x, y, R * 1.5, 1.2, z + leg * 0.5, 1.2, '#4a443c'); k.box(x, y, 1.2, R * 1.5, z + leg * 0.5, 1.2, '#4a443c');
  // Ben 18.12.2026 (roof things looked rough): fourteen sides, a rolled rim, a lid with a hatch, three hoops, struts between the legs, a ladder, a pipe with an elbow and an overflow
  mt(M.metalPaint); k.frustum(x, y, z + leg, R, R, hh, shade(c, 0.86), 14, { c1: c, bot: true, cap: false }); k.frustum(x, y, z + leg + hh, R * 1.05, R * 1.05, 0.9, shade(c, 0.95), 14, { cap: false }); k.frustum(x, y, z + leg + hh + 0.9, R * 1.02, R * 0.3, 3.6, shade(c, 1.12), 14, { c1: shade(c, 1.2), cap: false }); k.frustum(x, y, z + leg + hh + 4.5, R * 0.3, R * 0.26, 1.1, shade(c, 0.8), 8);
  mt(M.rust); for (const t of [0.12, 0.5, 0.86]) k.frustum(x, y, z + leg + hh * t, R * 1.03, R * 1.03, 0.9, '#6a4a34', 14, { cap: false }); // three rusty hoops
  for (const s of [-1, 1]) { k.box(x, y + s * R * 0.62, R * 1.3, 0.7, z + leg * 0.2, 0.7, '#4a443c'); k.box(x + s * R * 0.62, y, 0.7, R * 1.3, z + leg * 0.2, 0.7, '#4a443c'); }
  mt(M.steel); k.box(x + R + 1, y, 1.4, 1.4, z, leg + hh * 0.4, '#5a5a58'); k.box(x + R * 0.5 + 0.8, y, R + 1.2, 1.4, z + leg + hh * 0.4, 1.4, '#5a5a58'); k.box(x, y + R + 0.8, 1, 2.4, z + leg + hh * 0.82, 1, '#4f4f4d'); // the pipe down with its elbow into the tank, the overflow
  for (const s of [-1, 1]) k.box(x - R - 0.9, y + s * 2, 0.6, 0.6, z, leg + hh + 1, '#4f4f4d'); for (let zz = z + 3; zz < z + leg + hh; zz += 3.4) k.box(x - R - 0.9, y, 0.5, 4, zz, 0.5, '#5f5f5d'); // the ladder
}
export function antenna(k, x, y, z, q) { // Ben 18.12.2026 (roof things finer): a bolted foot, a mast in two sections, a Yagi with boom, elements and folded dipole, a second small aerial, the cable, three guys with anchors
  const h = 40 + q() * 18, zb = z + h * 0.88, z2 = z + h * 0.66;
  mt(M.rust); k.box(x, y, 6, 6, z, 1, '#4a443c'); for (const sx of [-1, 1]) for (const sy of [-1, 1]) k.frustum(x + sx * 2.2, y + sy * 2.2, z + 1, 0.5, 0.5, 0.5, '#2f2c28', 5);
  mt(M.steel); k.frustum(x, y, z + 1, 1.5, 1.2, 2.2, '#4a4d4f', 8, { cap: false });
  k.frustum(x, y, z + 1, 1.0, 0.8, h * 0.55, '#55585a', 6, { cap: false }); k.frustum(x, y, z + 1 + h * 0.55, 1.1, 1.1, 1, '#3f4244', 6, { cap: false }); k.frustum(x, y, z + 2 + h * 0.55, 0.7, 0.5, h * 0.45 - 1, '#606467', 6);
  rod(k, [x - 9, y, zb], [x + 9, y, zb], 0.45, '#6b6f72');
  for (let i = 0; i < 6; i++) { const u = -8 + i * 3.2, L = i === 0 ? 9 : 7.6 - i * 0.7; rod(k, [x + u, y - L, zb + 0.5], [x + u, y + L, zb + 0.5], 0.28, '#7a7e81', 4); }
  rod(k, [x - 4.8, y - 6.9, zb + 1.3], [x - 4.8, y + 6.9, zb + 1.3], 0.28, '#7a7e81', 4); for (const sg of [-1, 1]) rod(k, [x - 4.8, y + sg * 6.9, zb + 0.5], [x - 4.8, y + sg * 6.9, zb + 1.3], 0.28, '#7a7e81', 4);
  mt(M.none); k.box(x - 4.8, y, 1.6, 1.6, zb - 0.9, 1.4, '#2f2f2d'); k.box(x + 1.1, y, 0.5, 0.5, z + 1, h * 0.86, '#1f1f1d');
  mt(M.steel); rod(k, [x, y - 6, z2], [x, y + 6, z2], 0.4, '#6b6f72'); for (let i = 0; i < 4; i++) { const v = -5 + i * 3.3; rod(k, [x - 3.2, y + v, z2 + 0.4], [x + 3.2, y + v, z2 + 0.4], 0.25, '#7a7e81', 4); }
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + q(), e = [x + Math.cos(a) * 16, y + Math.sin(a) * 16, z + 1.2], t = [x, y, z + h * 0.6];
    mt(M.steel); rod(k, t, e, 0.14, '#3a3a38', 3); rod(k, [t[0] + (e[0] - t[0]) * 0.84, t[1] + (e[1] - t[1]) * 0.84, t[2] + (e[2] - t[2]) * 0.84], [t[0] + (e[0] - t[0]) * 0.93, t[1] + (e[1] - t[1]) * 0.93, t[2] + (e[2] - t[2]) * 0.93], 0.4, '#55585a', 5);
    mt(M.rock); k.box(e[0], e[1], 2.6, 2.6, z, 1.4, '#6a6458', a);
  }
}
export function acUnit(k, x, y, z, q) {
  const a = q() < 0.5 ? 0 : 1.5708, c = pick(q, ['#9b9788', '#a8a498', '#8a8678']);
  mt(M.metalPaint); k.box(x, y, 13, 10, z + 2, 9, c, a, shade(c, 0.85)); k.box(x, y, 14, 11, z, 2, '#4a443c', a); mt(M.none); k.disc(x, y, z + 11.2, 3.8, '#2a2a28', 12);
  mt(M.none); k.box(x + (a ? 0 : 7.2), y + (a ? 7.2 : 0), a ? 9 : 0.6, a ? 0.6 : 9, z + 4, 5, '#3a3a38');
  mt(M.metalPaint); for (let i = 0; i < 5; i++) k.box(x + (a ? 0 : 7.6), y + (a ? 7.6 : 0), a ? 9.4 : 0.5, a ? 0.5 : 9.4, z + 4.3 + i, 0.4, shade(c, 0.78)); // the slats of the grille
  k.frustum(x, y, z + 11, 4.5, 4.5, 0.9, shade(c, 0.7), 12, { cap: false }); mt(M.steel); k.box(x, y, 7.4, 1.3, z + 11.5, 0.3, '#55585a', 0.5); k.box(x, y, 7.4, 1.3, z + 11.5, 0.3, '#55585a', 2.07); k.frustum(x, y, z + 11.3, 1.1, 1.1, 0.8, '#3a3a38', 6); // the fan: its ring, two blades, the hub
  k.box(x - (a ? 5 : 0), y - (a ? 0 : 4), 1, 1, z, 6, '#3f3f3d'); mt(M.rust); k.box(x, y, 14.6, 11.6, z, 0.6, '#5a4634', a); // the cable duct, a rusty foot
}
export function dish(k, x, y, z, q) { // Ben 18.12.2026: a hollow bowl of two rings with a rim and a dark back, a bracket on the post, the feed on three struts
  const a = q() * 6.283, R = 6.5 + q() * 3, ca = Math.cos(a), sa = Math.sin(a), el = 0.62, c = pick(q, ['#b8b4a8', '#a8a49a', '#c4beae']), N = 12;
  const n = [ca * Math.cos(el), sa * Math.cos(el), Math.sin(el)], e1 = [-sa, ca, 0], e2 = [-ca * Math.sin(el), -sa * Math.sin(el), Math.cos(el)];
  const C = [x + ca * 2.4, y + sa * 2.4, z + 11.5], P = (r, b, d) => [C[0] + e1[0] * r * Math.cos(b) + e2[0] * r * Math.sin(b) + n[0] * d, C[1] + e1[1] * r * Math.cos(b) + e2[1] * r * Math.sin(b) + n[1] * d, C[2] + e2[2] * r * Math.sin(b) + n[2] * d];
  const deep = (r) => 2.4 * (r / R) * (r / R), front = [C[0] + n[0] * 30, C[1] + n[1] * 30, C[2] + n[2] * 30], back = [C[0] - n[0] * 30, C[1] - n[1] * 30, C[2] - n[2] * 30];
  mt(M.rust); k.box(x, y, 5.5, 5.5, z, 1.2, '#4a443c'); mt(M.steel); k.frustum(x, y, z + 1.2, 1.0, 0.9, 9.5, '#4a4a48', 6);
  rod(k, [x, y, z + 9.5], [C[0] - n[0] * 0.6, C[1] - n[1] * 0.6, C[2] - n[2] * 0.6], 0.8, '#3f3f3d', 6); k.box(x, y, 2.6, 2.6, z + 8.6, 2, '#55585a', a);
  mt(M.metalPaint);
  for (let i = 0; i < N; i++) {
    const b0 = (i / N) * 6.2832, b1 = ((i + 1) / N) * 6.2832, li = 0.84 + 0.2 * (0.5 + 0.5 * Math.sin(b0 + 0.6)), r1 = R * 0.52;
    k.tri(P(0, 0, 0), P(r1, b0, deep(r1)), P(r1, b1, deep(r1)), shade(c, li * 0.94), back);
    k.quad(P(r1, b0, deep(r1)), P(r1, b1, deep(r1)), P(R, b1, deep(R)), P(R, b0, deep(R)), shade(c, li), back);
    k.quad(P(R, b0, deep(R)), P(R, b1, deep(R)), P(R * 1.04, b1, deep(R) - 0.5), P(R * 1.04, b0, deep(R) - 0.5), shade(c, 1.12), back); // the rolled rim
    k.tri(P(0, 0, -0.5), P(R * 1.04, b1, deep(R) - 0.5), P(R * 1.04, b0, deep(R) - 0.5), shade(c, 0.5 + (i % 2) * 0.05), front); // the back
  }
  const F = [C[0] + n[0] * R * 0.92, C[1] + n[1] * R * 0.92, C[2] + n[2] * R * 0.92];
  mt(M.steel); for (const b of [-1.5708, 0.6, 2.54]) rod(k, P(R * 0.98, b, deep(R)), F, 0.22, '#3a3a38', 4);
  mt(M.none); rod(k, [F[0] - n[0] * 1.6, F[1] - n[1] * 1.6, F[2] - n[2] * 1.6], [F[0] + n[0] * 0.8, F[1] + n[1] * 0.8, F[2] + n[2] * 0.8], 0.9, '#2f2f2d', 6); rod(k, [F[0] - n[0] * 2.2, F[1] - n[1] * 2.2, F[2] - n[2] * 2.2], [F[0] - n[0] * 1.6, F[1] - n[1] * 1.6, F[2] - n[2] * 1.6], 1.2, '#d8d4c8', 6);
}
export function solar(k, x, y, z, q) { // Ben 18.12.2026: single cells in a frame of aluminium, a rack with braces, a lying boiler on saddles with its pipes
  const a = q() < 0.5 ? 0 : 1.5708, ca = Math.cos(a), sa = Math.sin(a), L = 16, Wd = 11, lo = z + 2, hi = z + 10;
  const zAt = (v) => lo + ((hi - lo) * (v + Wd / 2)) / Wd, p = (u, v, d = 0) => [x + ca * u - sa * v, y + sa * u + ca * v, zAt(v) + d], g = (u, v, zz) => [x + ca * u - sa * v, y + sa * u + ca * v, zz];
  mt(M.steel); k.quad(p(-L / 2, -Wd / 2, -0.6), p(L / 2, -Wd / 2, -0.6), p(L / 2, Wd / 2, -0.6), p(-L / 2, Wd / 2, -0.6), '#5a5a58', [x, y, z + 40]);
  k.quad(p(-L / 2, -Wd / 2), p(L / 2, -Wd / 2), p(L / 2, Wd / 2), p(-L / 2, Wd / 2), '#8a8e90', [x, y, z - 20]); // the frame shows between the cells
  mt(M.glass); ly(1);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
    const u0 = -L / 2 + 0.5 + i * ((L - 0.6) / 4), u1 = u0 + (L - 0.6) / 4 - 0.4, v0 = -Wd / 2 + 0.5 + j * ((Wd - 0.6) / 3), v1 = v0 + (Wd - 0.6) / 3 - 0.4, c = ['#27343f', '#2c3b48', '#233039'][(i * 2 + j) % 3];
    k.quad(p(u0, v0, 0.12), p(u1, v0, 0.12), p(u1, v1, 0.12), p(u0, v1, 0.12), c, [x, y, z - 20], [shade(c, 0.85), shade(c, 0.9), shade(c, 1.3), shade(c, 1.15)]);
  }
  ly(0); mt(M.steel);
  for (const u of [-L / 2 + 1, L / 2 - 1]) {
    rod(k, g(u, Wd / 2 - 1, z), g(u, Wd / 2 - 1, hi - 1), 0.5, '#4a4a48'); rod(k, g(u, -Wd / 2 + 1, z), g(u, -Wd / 2 + 1, lo), 0.5, '#4a4a48');
    rod(k, g(u, -Wd / 2 + 1, z + 0.6), g(u, Wd / 2 - 1, hi - 2.5), 0.3, '#55585a', 4); // the brace
    for (const v of [-Wd / 2 + 1, Wd / 2 - 1]) { const f = g(u, v, z); k.box(f[0], f[1], 2, 2, z, 0.5, '#3f3f3d'); }
  }
  rod(k, g(-L / 2 + 1, Wd / 2 - 1, z + 4), g(L / 2 - 1, Wd / 2 - 1, z + 4), 0.3, '#55585a', 4);
  const b0 = g(-L / 2 + 1.5, Wd / 2 + 3.4, z + 11), b1 = g(L / 2 - 1.5, Wd / 2 + 3.4, z + 11);
  mt(M.metalPaint); tube(k, b0, b1, 2.7, 2.7, '#b8b4a8', null, { seg: 10, v: 0, g: [0.92, 1.05], cap: '#a8a498', bot: '#a8a498' });
  mt(M.steel); for (const t of [0.12, 0.5, 0.88]) { const m = [b0[0] + (b1[0] - b0[0]) * t, b0[1] + (b1[1] - b0[1]) * t]; k.box(m[0], m[1], a ? 5.8 : 0.7, a ? 0.7 : 5.8, z + 8.1, 0.5, '#6a6e70'); }
  for (const u of [-L / 2 + 2.5, L / 2 - 2.5]) { rod(k, g(u, Wd / 2 + 3.4, z), g(u, Wd / 2 + 3.4, z + 8.4), 0.45, '#4a4a48'); rod(k, g(u, Wd / 2 + 3.4, z + 9.2), g(u, Wd / 2 - 0.2, hi - 0.2), 0.3, '#7a5a3a', 4); }
}
export function vent(k, x, y, z, q) { const h = 7 + q() * 8, c = pick(q, ['#8a8678', '#77736a', '#9b9788']); mt(M.rust); k.frustum(x, y, z, 3.6, 3.2, 0.8, '#5a4a3a', 10, { cap: false }); mt(M.metalPaint); k.frustum(x, y, z + 0.8, 2.4, 2.2, h - 0.8, shade(c, 0.85), 10, { c1: c, cap: false }); k.frustum(x, y, z + h * 0.55, 2.5, 2.5, 0.7, shade(c, 0.7), 10, { cap: false }); k.frustum(x, y, z + h, 2.2, 2.2, 0.4, '#2a2a28', 10); mt(M.steel); for (const [sx, sy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) k.box(x + sx * 1.9, y + sy * 1.9, 0.4, 0.4, z + h, 1.4, '#4a4a48'); mt(M.metalPaint); k.frustum(x, y, z + h + 1.4, 3.9, 3.6, 0.5, shade(c, 0.9), 10, { cap: false }); k.frustum(x, y, z + h + 1.9, 3.6, 0.5, 2.4, shade(c, 1.1), 10); } // a foot flange, a band, an open mouth, a rain cap on four stays
function rugFlat(k, x, y, z, q, L = 26, Wd = 15) {
  const a = q() * 3.14, ca = Math.cos(a), sa = Math.sin(a), cs = pick(q, RUGS), n = 5, p = (u, v) => [x + ca * u - sa * v, y + sa * u + ca * v, z + 0.4];
  mt(M.rug); for (let i = 0; i < n; i++) { const u0 = -L / 2 + (L * i) / n, u1 = u0 + L / n; k.quad(p(u0, -Wd / 2), p(u1, -Wd / 2), p(u1, Wd / 2), p(u0, Wd / 2), i === 0 || i === n - 1 ? cs[1] : i === 2 ? cs[2] : cs[0], [x, y, z - 9]); }
}
function pot(k, x, y, z, q, big = 1) {
  const c = vary(pick(q, CLAY), q, 0.2), R = (2.6 + q() * 1.6) * big, h = (4.5 + q() * 3) * big;
  mt(M.clay); k.frustum(x, y, z, R * 0.62, R * 0.7, h * 0.08, shade(c, 0.7), 10, { c1: shade(c, 0.8), cap: false }); k.frustum(x, y, z + h * 0.08, R * 0.7, R, h * 0.52, shade(c, 0.85), 10, { c1: c, cap: false }); k.frustum(x, y, z + h * 0.6, R, R * 0.8, h * 0.3, c, 10, { c1: shade(c, 1.06), cap: false });
  k.frustum(x, y, z + h * 0.9, R * 0.88, R * 0.86, h * 0.1, shade(c, 1.15), 10, { c1: shade(c, 1.2), cap: false }); mt(M.ash); k.frustum(x, y, z + h * 0.86, R * 0.78, R * 0.78, h * 0.06, '#3b2a1c', 10, { c1: '#46301f' }); // the rolled rim, the soil
  if (q() < 0.7) { const o = { phase: k.phase, S: k.S, tri: (a, b, cc, col, ref, cols) => k.tri([a[0], a[1], a[2] + z + h, a[3]], [b[0], b[1], b[2] + z + h, b[3]], [cc[0], cc[1], cc[2] + z + h, cc[3]], col, ref, cols) }; mt(M.leaf); agave(o, x, y, q, 0.55 * big); }
}
function loft(k, x, y, z, q, wall) { // a pigeon loft: a small hut on stilts with braces, a pitched roof, holes with a landing board each, a ladder and a perch
  const c = vary(wall, q, 0.2), dk = '#5a3f28';
  mt(M.woodOld); for (const sx of [-1, 1]) for (const sy of [-1, 1]) post(k, x + sx * 5, y + sy * 4, z, 10, 0.8, dk);
  for (const sy of [-1, 1]) k.box(x, y + sy * 4, 10, 0.6, z + 4.5, 0.6, '#4a3626'); for (const sx of [-1, 1]) k.box(x + sx * 5, y, 0.6, 8, z + 6.5, 0.6, '#4a3626');
  k.box(x, y, 14, 12, z + 9.4, 0.8, '#6b4a2e'); mt(M.plaster); k.box(x, y, 13, 11, z + 10.2, 9, c, 0, shade(c, 0.85));
  mt(M.woodPlank); for (const u of [-4.3, 0, 4.3]) k.box(x + u, y + 5.6, 0.5, 0.3, z + 10.4, 8.6, shade(c, 0.7)); // battens over the joints of the front
  mt(M.woodOld); const rz = z + 19.2, r0 = (u, v, zz) => [x + u, y + v, zz]; // the pitched roof: two boards to a ridge, gables closed
  k.quad(r0(-7.6, -6.6, rz), r0(7.6, -6.6, rz), r0(7.6, 0, rz + 3.6), r0(-7.6, 0, rz + 3.6), '#6b4a2e', [x, y, z]); k.quad(r0(-7.6, 6.6, rz), r0(7.6, 6.6, rz), r0(7.6, 0, rz + 3.6), r0(-7.6, 0, rz + 3.6), '#7a5a38', [x, y, z]);
  for (const s of [-1, 1]) k.tri(r0(s * 6.5, -5.5, rz), r0(s * 6.5, 5.5, rz), r0(s * 6.5, 0, rz + 3.4), shade(c, 0.9), [x, y, rz]);
  k.box(x, y, 15.6, 0.8, rz + 3.3, 0.6, '#4a3626'); // the ridge board
  mt(M.none); for (const u of [-3.5, 0, 3.5]) { k.box(x + u, y + 5.6, 2, 0.5, z + 13.7, 2.4, '#1f1a14'); k.box(x + u, y + 5.6, 1.4, 0.5, z + 16.1, 0.7, '#1f1a14'); }
  mt(M.woodOld); for (const u of [-3.5, 0, 3.5]) k.box(x + u, y + 6.5, 2.6, 1.6, z + 13.1, 0.4, dk); k.box(x, y + 7.6, 13, 0.6, z + 11.4, 0.6, dk); for (const u of [-6, 6]) k.box(x + u, y + 6.8, 0.5, 2, z + 11.4, 0.5, dk); // landing boards, the perch on two arms
  for (const s of [-1, 1]) k.box(x - 7.4, y + s * 1.6, 0.5, 0.5, z, 10.2, '#4a3626'); for (let zz = z + 2; zz < z + 10; zz += 2.4) k.box(x - 7.4, y, 0.4, 3.4, zz, 0.4, dk); // the ladder
  mt(M.none); for (let i = 0; i < 3; i++) k.blob(x + (q() - 0.5) * 11, y + (q() - 0.5) * 9, z + 23.4, 1.5, 1, 1.2, pick(q, ['#d8d4cc', '#8a8a90', '#b8b0a8']), null, 0, true); // pigeons
}
function firewood(k, x, y, z, q) { // Ben 18.12.2026: round logs with pale cut ends between four stakes
  const a = q() < 0.5 ? 0 : 1.5708, P = (u, v, zz) => [x + (a ? v : u), y + (a ? u : v), zz];
  mt(M.woodPlank);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 4 - row; i++) {
    const u = (i - (3 - row) / 2) * 3.2, c = vary(pick(q, ['#6b4a2e', '#7a5a38', '#5e4128']), q, 0.2), sh = ((row * 3 + i) % 3 - 1) * 0.7, rr = 1.45 + ((row + i) % 2) * 0.15, end = mixc(c, '#d8c08a', 0.55);
    tube(k, P(u, -7 + sh, z + 1.5 + row * 2.7), P(u, 7 + sh, z + 1.5 + row * 2.7), rr, rr * 0.94, c, null, { seg: 7, v: 0, g: [0.8, 1.05], rot: 0.4 + row, cap: end, bot: shade(end, 0.9) });
  }
  mt(M.woodOld); for (const su of [-1, 1]) for (const sv of [-1, 1]) { const f = P(su * 6.6, sv * 4.5, z); post(k, f[0], f[1], z, 7.5, 0.6, '#4a3626'); }
}
function jars(k, x, y, z, q) { mt(M.clay); for (let i = 0, n = 2 + Math.floor(q() * 3); i < n; i++) { const px = x + (q() - 0.5) * 12, py = y + (q() - 0.5) * 12, c = vary(pick(q, CLAY), q, 0.2), R = 3 + q() * 1.5, h = 7 + q() * 4; k.frustum(px, py, z, R * 0.5, R * 0.6, h * 0.06, shade(c, 0.7), 10, { cap: false }); k.frustum(px, py, z + h * 0.06, R * 0.6, R, h * 0.44, shade(c, 0.85), 10, { c1: c, cap: false }); k.frustum(px, py, z + h * 0.5, R, R * 0.82, h * 0.2, c, 10, { c1: shade(c, 1.05), cap: false }); k.frustum(px, py, z + h * 0.56, R * 1.0, R * 0.98, h * 0.04, shade(c, 0.72), 10, { cap: false }); k.frustum(px, py, z + h * 0.7, R * 0.82, R * 0.42, h * 0.18, shade(c, 1.02), 10, { cap: false }); k.frustum(px, py, z + h * 0.88, R * 0.42, R * 0.56, h * 0.1, shade(c, 1.12), 10, { cap: false }); mt(M.none); k.disc(px, py, z + h * 0.95, R * 0.4, '#2a1d14', 10); mt(M.clay); } } // a foot, a belly with a painted band, a shoulder, a neck with a lip, the dark mouth
function tableSet(k, x, y, z, q) { // Ben 18.12.2026: a table of planks on an apron with tapered legs, a tray with a pot and glasses, two chairs with backs and cushions
  mt(M.woodPlank); for (let i = 0; i < 4; i++) k.box(x, y - 3.45 + i * 2.3, 12.6, 2.2, z + 6.6, 0.8, shade('#7a5a38', 0.92 + (i % 2) * 0.12));
  mt(M.woodOld); k.box(x, y, 11, 7.6, z + 5.5, 1.1, '#5e452c'); for (const sx of [-1, 1]) for (const sy of [-1, 1]) k.frustum(x + sx * 5, y + sy * 3.4, z, 0.45, 0.75, 5.5, '#5a3f28', 6, { cap: false });
  mt(M.steel); k.frustum(x + 1.5, y, z + 7.4, 3.4, 3.6, 0.3, '#a08a5c', 12); // the tray
  k.frustum(x + 2.2, y, z + 7.7, 1.0, 1.35, 1.0, '#b8964e', 8, { cap: false }); k.frustum(x + 2.2, y, z + 8.7, 1.35, 0.7, 1.0, '#c8a660', 8, { cap: false }); k.frustum(x + 2.2, y, z + 9.7, 0.75, 0.2, 0.6, '#d0b070', 8);
  rod(k, [x + 3.2, y, z + 8.4], [x + 4.6, y, z + 9.6], 0.22, '#b8964e', 4); rod(k, [x + 1.1, y, z + 8.2], [x + 0.6, y, z + 9.2], 0.18, '#8a7040', 4); rod(k, [x + 0.6, y, z + 9.2], [x + 1.4, y, z + 9.6], 0.18, '#8a7040', 4);
  mt(M.glass); for (const [gx, gy] of [[0.2, 1.8], [0.4, -1.9], [3.2, 2.2]]) k.frustum(x + gx, y + gy, z + 7.7, 0.4, 0.55, 1.2, '#c8d0c8', 6);
  mt(M.clay); k.frustum(x - 3.6, y + 1, z + 7.4, 0.9, 1.6, 0.9, '#d8d0c0', 8, { cap: false }); mt(M.none); k.disc(x - 3.6, y + 1, z + 8.2, 1.4, '#8a5a3a', 8);
  for (const s of [-1, 1]) {
    const cx = x + s * 11, c = pick(q, ['#6b4a2e', '#3f5a6a', '#7a4a32']);
    mt(M.woodPlank); k.box(cx, y, 6, 6, z + 4.5, 0.8, '#6b4a2e'); mt(M.woodOld); for (const sx of [-1, 1]) for (const sy of [-1, 1]) k.frustum(cx + sx * 2.5, y + sy * 2.5, z, 0.35, 0.5, sx === s ? 11.5 : 4.5, '#4a3626', 5);
    for (const zz of [7.6, 9.8]) k.box(cx + s * 2.5, y, 0.5, 5, z + zz, 1.3, '#5e452c'); k.box(cx, y, 5, 0.5, z + 2, 0.5, '#4a3626'); // the back's two slats, a stretcher
    mt(M.cloth); k.box(cx - s * 0.3, y, 4.8, 5, z + 5.3, 0.9, c, 0, shade(c, 0.8));
  }
}
function tarp(k, x, y, z, q) { // Ben 18.12.2026: the heap under the tarp shows a crate and a drum at its edge, ropes run to four pegs, stones weigh the hem
  const c = pick(q, ['#6a7a5a', '#8a7a4a', '#5a6a7a', '#9a8a6a']), rx = 9 + q() * 4, ry = 7 + q() * 3, rz = 6 + q() * 3;
  mt(M.canvas); k.blob(x, y, z + 1, rx, ry, rz, c, q, 0.35, false, 0.2);
  mt(M.rock); for (let i = 0; i < 3; i++) k.blob(x + (q() - 0.5) * 22, y + (q() - 0.5) * 18, z + 0.6, 1.6, 1.6, 1.2, '#8a7a66', null, 0, true);
  mt(M.canvas); k.frustum(x, y, z, rx * 1.12, rx * 0.96, 0.9, shade(c, 0.78), 10, { sy: ry / rx, cap: false }); // the hem lies on the roof
  mt(M.woodPlank); k.box(x + rx * 0.86, y - ry * 0.3, 5, 5, z, 4.6, '#7a5a38', 0.3, '#5e452c'); mt(M.woodOld); k.box(x + rx * 0.86, y - ry * 0.3, 5.3, 0.7, z + 2, 0.7, '#4a3626', 0.3);
  mt(M.metalPaint); k.frustum(x - rx * 0.8, y + ry * 0.5, z, 2.3, 2.3, 5.4, '#59603a', 10); mt(M.rust); for (const t of [1.6, 3.6]) k.frustum(x - rx * 0.8, y + ry * 0.5, z + t, 2.42, 2.42, 0.4, '#3f4428', 10, { cap: false });
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const e = [x + sx * (rx + 4), y + sy * (ry + 4), z];
    mt(M.cloth); rod(k, [x + sx * rx * 0.72, y + sy * ry * 0.72, z + rz * 0.45], [e[0], e[1], z + 1.2], 0.16, '#c8b98c', 3);
    mt(M.steel); rod(k, [e[0] - sx * 0.6, e[1] - sy * 0.6, z], [e[0] + sx * 0.5, e[1] + sy * 0.5, z + 2.2], 0.3, '#4a4a48', 4);
  }
}
export function hatch(k, x, y, z, q) { const c = vary('#7a5a38', q, 0.2); mt(M.woodOld); for (const s of [-1, 1]) { k.box(x, y + s * 5, 12, 1.6, z, 2.8, '#5a4630'); k.box(x + s * 5, y, 1.6, 8.4, z, 2.8, '#54412c'); } mt(M.woodPlank); for (let i = 0; i < 4; i++) k.box(x - 3.45 + i * 2.3, y, 2.1, 9.6, z + 2.8, 0.8, shade(c, 0.9 + (i % 2) * 0.14)); mt(M.woodOld); for (const s of [-1, 1]) k.box(x, y + s * 3, 9.4, 1.1, z + 3.6, 0.4, shade(c, 0.72)); mt(M.rust); for (const s of [-1, 1]) k.box(x - 4.4, y + s * 3, 2.2, 0.9, z + 3.7, 0.5, '#2f2a26'); k.box(x + 3.4, y, 0.5, 2.6, z + 4.2, 0.5, '#2f2a26'); for (const s of [-1, 1]) k.box(x + 3.4, y + s * 1.3, 0.5, 0.5, z + 3.6, 0.8, '#2f2a26'); } // a frame of four beams, four planks, two battens, strap hinges, a handle
function washing(k, x, y, z, q, L = 30) {
  const a = q() * 3.14, ca = Math.cos(a), sa = Math.sin(a), hh = 24, S = k.S, e0 = [x - ca * L / 2, y - sa * L / 2], e1 = [x + ca * L / 2, y + sa * L / 2];
  mt(M.woodOld); post(k, e0[0], e0[1], z, hh + 2, 0.8, '#5a4a38'); post(k, e1[0], e1[1], z, hh + 2, 0.8, '#5a4a38');
  mt(M.cloth); wire(k, [e0[0], e0[1], z + hh], [e1[0], e1[1], z + hh], 0.4, '#d8d0c0');
  for (let u = -L / 2 + 3; u < L / 2 - 4;) { // the washing: shirts, cloths, a sheet; the lower edge moves in the wind
    const wd = 3.5 + q() * 6, len = 6 + q() * 11, c = vary(pick(q, WASH), q, 0.15), sag = 0.6 + q() * 0.6, w = (0.8 + q() * 0.8) * S;
    const p = (uu, zz, ww) => [x + ca * uu, y + sa * uu, zz, ww];
    k.quad(p(u, z + hh - sag, 0), p(u + wd, z + hh - sag, 0), p(u + wd, z + hh - len, w), p(u, z + hh - len, w), c, null, [c, c, shade(c, 0.82), shade(c, 0.88)]);
    u += wd + 0.8 + q() * 2.5;
  }
}
function pergola(k, x, y, z, q, L, Wd, P) { // a shade cloth on four posts, sagging; under it rugs, cushions and a tea table. Ben 18.12.2026: posts on stone feet, two beams, battens, braces, a low table with pot and glasses
  const hh = 26 + q() * 5, c = pick(q, [...P.cloth, '#b07a3a', '#8a4a3a']), c2 = q() < 0.5 ? PALE : c, S = k.S;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const px = x + sx * L / 2, py = y + sy * Wd / 2;
    mt(M.rock); k.frustum(px, py, z, 2.2, 1.7, 1.6, '#8a7a66', 6);
    mt(M.woodOld); k.frustum(px, py, z + 1.6, 1.05, 0.85, hh - 0.6, '#5a4a38', 6);
    rod(k, [px, py, z + hh - 6], [px - sx * 6, py, z + hh + 0.4], 0.45, '#4a3c2c', 4); // a brace up to the beam
  }
  mt(M.woodOld); for (const sy of [-1, 1]) beam(k, [x - L / 2 - 2.5, y + sy * Wd / 2, z + hh + 1], [x + L / 2 + 2.5, y + sy * Wd / 2, z + hh + 1], 1.5, 1.7, '#54432f');
  for (let i = 0; i < 5; i++) { const u = -L / 2 + (L * i) / 4; beam(k, [x + u, y - Wd / 2 - 2.6, z + hh + 2.2], [x + u, y + Wd / 2 + 2.6, z + hh + 2.2], 0.9, 0.9, i % 2 ? '#5a4a38' : '#63513b'); }
  const n = 4;
  mt(M.cloth); for (let i = 0; i < n; i++) { // strips across, each sagging in the middle
    const u0 = -L / 2 - 2 + ((L + 4) * i) / n, u1 = u0 + (L + 4) / n, sag = (t) => 3.2 * (1 - Math.abs(t)), col = i % 2 ? c2 : c;
    const t0 = (u0 / (L / 2 + 2)), t1 = (u1 / (L / 2 + 2));
    for (const s of [-1, 1]) k.quad([x + u0, y + s * (Wd / 2 + 2), z + hh, 0], [x + u1, y + s * (Wd / 2 + 2), z + hh, 0], [x + u1, y, z + hh - sag(t1), 0.9 * S], [x + u0, y, z + hh - sag(t0), 0.9 * S], col, null, [col, col, shade(col, 0.84), shade(col, 0.84)]);
  }
  rugFlat(k, x, y, z, q, L * 0.8, Wd * 0.7);
  mt(M.rug); for (let i = 0; i < 4; i++) k.box(x + (q() - 0.5) * L * 0.7, y + (q() - 0.5) * Wd * 0.6, 5, 4, z + 0.5, 2, pick(q, CLOTH), q() * 3);
  mt(M.woodPlank); k.frustum(x, y, z + 3.2, 4.2, 4.2, 0.7, '#7a5a38', 8, { rot: 0.39 }); mt(M.woodOld); for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) k.frustum(x + sx * 2.4, y + sy * 2.4, z + 0.5, 0.4, 0.55, 2.7, '#5a3f28', 5, { cap: false });
  mt(M.steel); k.frustum(x, y, z + 3.9, 2.6, 2.8, 0.25, '#a08a5c', 10); k.frustum(x + 0.5, y, z + 4.15, 0.9, 1.2, 0.9, '#b8964e', 8, { cap: false }); k.frustum(x + 0.5, y, z + 5.05, 1.2, 0.6, 0.9, '#c8a660', 8, { cap: false }); k.frustum(x + 0.5, y, z + 5.95, 0.65, 0.2, 0.5, '#d0b070', 8); rod(k, [x + 1.4, y, z + 4.8], [x + 2.6, y, z + 5.8], 0.2, '#b8964e', 4);
  mt(M.glass); for (const [gx, gy] of [[-1.4, 1.2], [-1.2, -1.3]]) k.frustum(x + gx, y + gy, z + 4.15, 0.35, 0.5, 1.1, '#c8d0c8', 6);
}
function hut(k, x, y, z, q, P, wall, dome) { // the stair hut: a door, a slit of a window, its own rim, sometimes a dome
  const L = 22 + q() * 4, Wd = 19 + q() * 4, hh = 24 + q() * 5, c = vary(wall, q, 0.12);
  mt(M.plaster); k.box(x, y, L, Wd, z, hh, c, 0, shade(c, 0.88)); mt(M.sandstone); k.box(x, y, L + 2.4, Wd + 2.4, z + hh, 2.4, P.trim);
  const f = mkFace(x, y, L, Wd, Math.floor(q() * 4), z, z + hh);
  mt(M.none); fq(k, f, -5, z, 5, z + 19, 0.4, '#3a2c1e', ['#4a3626', '#4a3626', '#2a2018', '#2a2018']); mt(M.woodOld); fb(k, f, 0, z + 19, 13, 2, 1.2, P.wood);
  if (dome) { const R = Math.min(L, Wd) * 0.42; mt(M.plaster); k.frustum(x, y, z + hh + 2.4, R, R * 0.8, R * 0.42, shade(c, 1.05), 8, { cap: false }); k.frustum(x, y, z + hh + 2.4 + R * 0.42, R * 0.8, R * 0.3, R * 0.34, shade(c, 1.12), 8, { cap: false }); k.frustum(x, y, z + hh + 2.4 + R * 0.76, R * 0.3, 0, R * 0.2, shade(c, 1.18), 8); mt(M.steel); post(k, x, y, z + hh + 2.4 + R * 0.9, 5, 0.5, '#c0a060'); }
  return [L, Wd, hh];
}
function chimney(k, x, y, z, q, wall) { const h = 16 + q() * 10, c = shade(wall, 0.9); mt(M.plaster); k.frustum(x, y, z, 4.4, 3.4, h, shade(c, 0.9), 4, { rot: 0.785, c1: c, cap: false }); mt(M.sandstone); k.box(x, y, 7.4, 7.4, z + h, 1.6, '#6a5238'); mt(M.none); k.box(x, y, 4, 4, z + h + 1.6, 0.4, '#1f1a14'); return [x, y, z + h + 3]; }

/** Builds the house c into the kit k (centred on the house). city: all houses (which walls touch a neighbour). Returns { smoke } - where a chimney ends. */
export function buildHouse(k, c, P, city = []) {
  const r = rng(c.seed), w = (2 * c.hw) / Q - 2, d = (2 * c.hh) / Q - 2, fl = c.fl, S = k.S;
  // the body: the same numbers in the same order as the old picture, so every house keeps its colours, its storeys and its set-back top
  const wall = pick(r, P.walls), wall2 = r() < 0.5 ? wall : pick(r, P.walls), roofC = pick(r, P.roof);
  let tx = 0, ty = 0, tw = w, td = d;
  if (fl >= 2) { const fw = 0.55 + r() * 0.45, fd = 0.55 + r() * 0.45; tw = w * fw; td = d * fd; tx = (w - tw) / 2 * (r() < 0.5 ? -1 : 1) * (fw < 0.99 ? 1 : 0); ty = (d - td) / 2 * (r() < 0.5 ? -1 : 1) * (fd < 0.99 ? 1 : 0); }
  const q = rng((c.seed ^ 0x9e3779b9) >>> 0); // everything new draws from its own stream
  k.phase = q() * 6.283;
  // drawn taller than it is built (map-theme.js): walls, windows and doors together. On a roof what is made for a man to stand in or under grows with them, round and small things only move up
  const up = stretch(MAP.lift), flat = (roof, z) => onRoof(MAP.lift, roof, z), high = (roof, z) => onRoof(MAP.lift, roof, z, MAP.lift); k.rise = up;
  const hL = 2 + (fl >= 2 ? fl - 1 : fl) * FL, top = 2 + fl * FL, out = { smoke: [] };
  const plinth = mixc(wall, '#7a5c40', 0.3 + q() * 0.2), foot = mixc(SAND, wall, 0.25);
  mt(M.plasterOld); k.box(0, 0, w + 1.6, d + 1.6, 0, 7 + q() * 3, plinth, 0, foot);
  mt(M.plaster); k.box(0, 0, w, d, 5, hL - 5, wall, 0, shade(wall, 0.9));
  if (fl >= 2) k.box(tx, ty, tw, td, hL, FL, wall2, 0, shade(wall2, 0.92));
  // which stretches of the walls touch a neighbour (nothing may stick out there): [u0, u1, storeys of the neighbour]
  const lower = [0, 1, 2, 3].map((fi) => mkFace(0, 0, w, d, fi, 0, hL)), upper = fl >= 2 ? [0, 1, 2, 3].map((fi) => mkFace(tx, ty, tw, td, fi, hL, top)) : [];
  for (const o of city) {
    if (o === c || o.dead) continue;
    for (const f of lower) {
      const gap = f.nx ? Math.abs(o.x - c.x) - o.hw - c.hw : Math.abs(o.y - c.y) - o.hh - c.hh, side = (o.x - c.x) * f.nx + (o.y - c.y) * f.ny;
      if (side <= 0 || gap > 16) continue;
      const u = ((o.x - c.x) * f.tx + (o.y - c.y) * f.ty) / Q, hu = (f.nx ? o.hh : o.hw) / Q;
      if (Math.abs(u) - hu < f.len / 2) f.blk.push([u - hu - 2, u + hu + 2, o.stall ? 0.4 : gap > 4 ? 0.9 : o.fl]); // a stall or a near wall only bars the ground
    }
  }
  upper.forEach((f, i) => { const lf = lower[i]; if (Math.abs(f.half + (f.nx ? f.nx * tx : f.ny * ty) - lf.half) < 3) f.blk = lf.blk.map((b) => [b[0] - (f.nx ? ty : tx) * (f.tx + f.ty), b[1] - (f.nx ? ty : tx) * (f.tx + f.ty), b[2]]); });

  // ---- roofs: a deck with repair patches, a parapet of one of four kinds, water spouts with the streak they leave on the wall
  const pStyle = Math.floor(q() * 4), pCol = mixc(q() < 0.5 ? wall : wall2, P.edge, 0.35 + q() * 0.4), capCol = q() < 0.5 ? P.trim : shade(pCol, 1.15);
  const deck = (x, y, L, Wd, z, walls) => {
    k.rise = flat(z, z); mt(M.roofFlat); k.box(x, y, L - 1, Wd - 1, z, 1.5, roofC);
    for (let i = 0, n = 2 + Math.floor((L * Wd) / 5000); i < n; i++) { const px = x + (q() - 0.5) * (L - 30), py = y + (q() - 0.5) * (Wd - 30), a = 7 + q() * 12, b = 6 + q() * 10, cc = vary(mixc(roofC, q() < 0.5 ? '#6a5238' : '#b89a6c', 0.4), q, 0.1); ly(5 + (i % 2)); /* 5, 6: a patch of tone only, left out in the high-quality mode (hq-tex.js) */ k.quad([px - a, py - b, z + 1.75], [px + a * (0.7 + q() * 0.5), py - b * (0.7 + q() * 0.5), z + 1.75], [px + a, py + b, z + 1.75], [px - a * (0.7 + q() * 0.5), py + b * (0.8 + q() * 0.4), z + 1.75], cc, [px, py, z - 9]); } ly(0);
    k.rise = up;
    const ph = pStyle === 2 ? 5 : 6 + q() * 3, th = 3;
    mt(M.plasterCrack); k.box(x, y - Wd / 2 + th / 2, L, th, z, ph, pCol); k.box(x, y + Wd / 2 - th / 2, L, th, z, ph, pCol); k.box(x - L / 2 + th / 2, y, th, Wd - 2 * th, z, ph, pCol); k.box(x + L / 2 - th / 2, y, th, Wd - 2 * th, z, ph, pCol);
    if (pStyle === 1) for (const sx of [-1, 1]) for (const sy of [-1, 1]) k.frustum(x + sx * (L / 2 - 2.2), y + sy * (Wd / 2 - 2.2), z + ph, 3.4, 0.9, 8 + q() * 3, capCol, 4, { rot: 0.785 }); // horns on the corners
    else if (pStyle === 2) { for (const sy of [-1, 1]) for (let u = -L / 2 + 4; u < L / 2 - 3; u += 12) k.box(x + u, y + sy * (Wd / 2 - th / 2), 6, th, z + ph, 4.5, pCol); for (const sx of [-1, 1]) for (let v = -Wd / 2 + 10; v < Wd / 2 - 9; v += 12) k.box(x + sx * (L / 2 - th / 2), y + v, th, 6, z + ph, 4.5, pCol); } // merlons
    else if (pStyle === 3) { mt(M.sandstone); k.box(x, y - Wd / 2 + th / 2, L + 1.4, th + 1.4, z + ph, 1.3, capCol); k.box(x, y + Wd / 2 - th / 2, L + 1.4, th + 1.4, z + ph, 1.3, capCol); k.box(x - L / 2 + th / 2, y, th + 1.4, Wd - 2 * th, z + ph, 1.3, capCol); k.box(x + L / 2 - th / 2, y, th + 1.4, Wd - 2 * th, z + ph, 1.3, capCol); } // a light coping
    for (const f of walls) for (let i = 0, n = f.len > 70 ? 2 : 1; i < n; i++) { // spouts
      if (q() < 0.35) continue; const u = (q() - 0.5) * (f.len - 26), wc = f === upper[f.fi] ? wall2 : wall;
      if (blocked(f, u, 4, z / FL - 0.6)) continue;
      mt(M.woodOld); fb(k, f, u, z - 3.4, 2.6, 2, 6 + q() * 3, pick(q, [P.wood, '#8e5535', '#6b6f72']));
      const len = 16 + q() * 22; mt(M.plaster); ly(1); k.quad(fp(f, u - 1.6, z - 3.4, 0.3), fp(f, u + 1.6, z - 3.4, 0.3), fp(f, u + 0.6 + q() * 2, z - 3.4 - len, 0.3), fp(f, u - 0.6 - q() * 2, z - 3.4 - len, 0.3), wc, [f.cx, f.cy, z], [shade(wc, 0.7), shade(wc, 0.7), wc, wc]); ly(0);
    }
  };
  deck(tx, ty, tw, td, top, fl >= 2 ? upper : lower);
  const terrace = fl >= 2 && (tw < w - 4 || td < d - 4);
  if (terrace) deck(0, 0, w, d, hL, lower);
  // beam ends under the lower roof line and a light band at the first storey line (as before)
  mt(M.woodOld); if (r() < 0.7) for (const f of [lower[2], lower[3]]) for (let u = -w / 2 + 8; u < w / 2 - 6; u += 13) { if (!blocked(f, u, 2, hL / FL - 0.5)) fb(k, f, u, hL - 8, 3, 3, 3 + q() * 2.5, vary(P.wood, q, 0.25)); }
  mt(M.sandstone); if (fl >= 2 && r() < 0.6) k.box(0, 0, w + 1.2, d + 1.2, 2 + FL - 3, 2, P.trim);

  // ---- the skin of the walls: plaster patches in a neighbouring tone, bare bricks where it has fallen off, cracks
  const skin = (f, wc) => {
    const hgt = f.z1 - f.z0, zb = f.z0 + (f.z0 < 1 ? 9 : 2);
    for (let i = 0, n = Math.floor((f.len * hgt) / 3600) + (q() < 0.6 ? 1 : 0); i < n; i++) {
      const u = (q() - 0.5) * (f.len - 34), z = zb + 6 + q() * Math.max(4, hgt - 40), a = 8 + q() * 16, b = 7 + q() * 14, cc = vary(mixc(wc, pick(q, P.walls), 0.45), q, 0.08);
      if (blocked(f, u, a, z / FL)) continue;
      mt(M.plasterOld); ly(5 + (i % 2)); /* 5, 6: a patch of tone only, left out in the high-quality mode (hq-tex.js) */ k.quad(fp(f, u - a, z - b * (0.6 + q() * 0.4), 0.3), fp(f, u + a * (0.7 + q() * 0.3), z - b, 0.3), fp(f, u + a, z + b * (0.6 + q() * 0.4), 0.3), fp(f, u - a * (0.7 + q() * 0.3), z + b, 0.3), cc, [f.cx, f.cy, z]);
    }
    ly(0);
    if (f.z0 < 1 && q() < 0.45 && f.len > 50) { // bare bricks low on the wall, mostly near a corner
      const u0 = (q() < 0.5 ? -1 : 1) * (f.len / 2 - 14 - q() * 16), z0 = 9 + q() * 16, rows = 3 + Math.floor(q() * 3);
      if (!blocked(f, u0, 14, 0)) {
        mt(M.mudbrick); ly(2); k.quad(fp(f, u0 - 13, z0 - 3, 0.35), fp(f, u0 + 12, z0 - 2, 0.35), fp(f, u0 + 9, z0 + rows * 3.4 + 2, 0.35), fp(f, u0 - 10, z0 + rows * 3.4 + 4, 0.35), shade(wc, 0.74), [f.cx, f.cy, z0]); ly(3);
        for (let j = 0; j < rows; j++) for (let i = 0, n = 3 + Math.floor(q() * 2); i < n; i++) { const u = u0 - 9 + i * 6.2 + (j % 2) * 3 + q(), z = z0 + j * 3.4; if (q() < 0.2) continue; fq(k, f, u, z, u + 5.2, z + 2.6, 0.6, vary(pick(q, BRICK), q, 0.15)); }
      }
    }
    ly(0);
    if (q() < 0.4) { // a crack running down from the top
      let u = (q() - 0.5) * (f.len - 30), z = f.z1 - 4; const cc = shade(wc, 0.55);
      mt(M.none); ly(3); if (!blocked(f, u, 6, z / FL - 0.3)) for (let i = 0, n = 3 + Math.floor(q() * 3); i < n; i++) { const u1 = u + (q() - 0.5) * 9, z1 = z - (7 + q() * 10), wd = 0.75 - i * 0.1; k.quad(fp(f, u - wd, z, 0.45), fp(f, u + wd, z, 0.45), fp(f, u1 + wd * 0.7, z1, 0.45), fp(f, u1 - wd * 0.7, z1, 0.45), cc, [f.cx, f.cy, z]); u = u1; z = z1; }
    }
  };
  lower.forEach((f) => { skin(f, wall); ly(0); }); upper.forEach((f) => { skin(f, wall2); ly(0); });

  // ---- the door (arched or square) with steps, sometimes a lamp, an awning, pots, a bench or a mat
  const free = lower.filter((f) => !f.blk.some((b) => b[0] < 20 && b[1] > -20));
  const dFaceOld = Math.floor(r() * 4), dPos = (r() - 0.5) * 0.5, df = free.includes(lower[dFaceOld]) ? lower[dFaceOld] : free.length ? pick(q, free) : lower[dFaceOld];
  let du = dPos * df.len; for (let i = 0; i < 6 && blocked(df, du, 18, 0); i++) du = (q() - 0.5) * (df.len - 44);
  const awnings = [];
  const awning = (f, u, z, wd, dep) => { // striped cloth on two struts, the outer edge moves in the wind
    const c1 = pick(q, CLOTH), c2 = q() < 0.7 ? PALE : pick(q, CLOTH), n = Math.max(3, Math.round(wd / 6)), drop = 6 + q() * 3, wv = 0.7 * S;
    const at = (uu, t) => fp(f, uu, z - drop * t - 1.3 * Math.sin(Math.PI * t) * (0.6 + 0.4 * Math.cos(((uu - u) / wd) * Math.PI)), 0.5 + (dep - 0.5) * t, wv * t * t), sw = wd / n;
    mt(M.cloth); for (let i = 0; i < n; i++) {
      const u0 = u - wd / 2 + sw * i, u1 = u0 + sw, um = (u0 + u1) / 2, col = i % 2 ? c2 : c1;
      for (let j = 0; j < 4; j++) { const t0 = j / 4, t1 = (j + 1) / 4, sh = 1.04 - 0.16 * Math.sin(Math.PI * (t0 + t1) / 2); k.quad(at(u0, t0), at(u1, t0), at(u1, t1), at(u0, t1), shade(col, sh)); }
      const e0 = fp(f, u0, z - drop, dep, wv), e1 = fp(f, u1, z - drop, dep, wv), l0 = fp(f, u0, z - drop - 1.6, dep + 0.2, wv * 1.3), l1 = fp(f, u1, z - drop - 1.6, dep + 0.2, wv * 1.3);
      k.quad(e0, e1, l1, l0, shade(col, 0.85)); k.tri(l0, l1, fp(f, um, z - drop - 3.6, dep + 0.35, wv * 1.7), shade(col, 0.78)); // the lip and its scallop
    }
    mt(M.woodOld); k.quad(fp(f, u - wd / 2 - 0.6, z - drop + 0.35, dep - 0.1, wv), fp(f, u + wd / 2 + 0.6, z - drop + 0.35, dep - 0.1, wv), fp(f, u + wd / 2 + 0.6, z - drop - 0.35, dep - 0.1, wv), fp(f, u - wd / 2 - 0.6, z - drop - 0.35, dep - 0.1, wv), '#5a4230'); // the rail the cloth hangs over
    for (const s of [-1, 1]) { const us = u + s * wd / 2; k.quad(fp(f, us - 0.35, z - drop - 4.5, 0.4), fp(f, us + 0.35, z - drop - 4.5, 0.4), fp(f, us + 0.35, z - drop, dep, wv), fp(f, us - 0.35, z - drop, dep, wv), '#4a3626'); k.quad(fp(f, us, z - drop - 4.9, 0.4), fp(f, us, z - drop - 4.1, 0.4), fp(f, us, z - drop + 0.4, dep, wv), fp(f, us, z - drop - 0.4, dep, wv), '#3e2d20'); } // two struts, each a cross of two boards
    awnings.push([f, u, wd]);
  };
  {
    const f = df, arched = q() < 0.55, dw = 20 + q() * 5, dh = arched ? 34 : 41, wood = vary(pick(q, [P.wood, P.shut[0], P.shut[1], '#6b4a2e', '#3f5a6a', '#7a4a32']), q, 0.15), ajar = q() < 0.18;
    mt(M.none); fq(k, f, du - dw / 2, 2, du + dw / 2, dh + 2, 0.5, '#1f1812');
    mt(M.woodOld); const np = 4; for (let i = ajar ? 1 : 0; i < np; i++) fq(k, f, du - dw / 2 + (dw * i) / np + 0.3, 2, du - dw / 2 + (dw * (i + 1)) / np - 0.3, dh + 2, 0.85, shade(wood, 0.9 + (i % 2) * 0.16)); // planks
    mt(M.rust); fq(k, f, du - dw / 2 + (ajar ? dw / np : 0), 2 + dh * 0.3, du + dw / 2, 2 + dh * 0.3 + 1.6, 1.0, '#2a2018'); fq(k, f, du - dw / 2 + (ajar ? dw / np : 0), 2 + dh * 0.75, du + dw / 2, 2 + dh * 0.75 + 1.6, 1.0, '#2a2018'); // iron bands
    noteDoor(k, f, du, dw / 2, 2, dh + 2, 1.1, wood);
    mt(M.steel); fb(k, f, du + dw / 2 - 3.4, 2 + dh * 0.48, 1.3, 1.3, 1, '#c0a060'); // the knob
    mt(M.sandstone); for (const s of [-1, 1]) fb(k, f, du + s * (dw / 2 + 1.6), 2, 3.2, dh, 1.8, P.trim);
    if (arched) { // a round arch: the dark of the doorway, the leaf behind it and stones round it
      const R = dw / 2, zc = dh + 2, pts = [fp(f, du, zc, 0.85)], seg = 6;
      for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI; pts.push(fp(f, du + Math.cos(a) * R, zc + Math.sin(a) * R * 0.95, 0.85)); }
      mt(M.woodOld); for (let i = 1; i <= seg; i++) k.tri(pts[0], pts[i], pts[i + 1], shade(wood, 0.82 + (i % 2) * 0.12), [f.cx, f.cy, zc]);
      mt(M.sandstone); for (let i = 0; i < seg; i++) { const a0 = (i / seg) * Math.PI, a1 = ((i + 1) / seg) * Math.PI, R2 = R + 3.4, col = i % 2 ? P.trim : shade(P.trim, 0.86); k.quad(fp(f, du + Math.cos(a0) * R, zc + Math.sin(a0) * R * 0.95, 1.7), fp(f, du + Math.cos(a1) * R, zc + Math.sin(a1) * R * 0.95, 1.7), fp(f, du + Math.cos(a1) * R2, zc + Math.sin(a1) * R2 * 0.95, 1.7), fp(f, du + Math.cos(a0) * R2, zc + Math.sin(a0) * R2 * 0.95, 1.7), col, [f.cx, f.cy, zc]); }
    } else fb(k, f, du, dh + 2, dw + 8, 3.4, 2.4, q() < 0.5 ? P.wood : P.trim);
    mt(M.sandstone); fb(k, f, du, 0, dw + 9, 2.6, 8, P.trim, 0, shade(P.trim, 0.85)); if (q() < 0.5) fb(k, f, du, 0, dw + 16, 1.3, 12, shade(P.trim, 0.9));
    const zt = arched ? dh + 2 + dw / 2 + 5 : dh + 8;
    if (q() < 0.4) { const u = du + (q() < 0.5 ? -1 : 1) * (dw / 2 + 6); mt(M.rust); fb(k, f, u, zt - 12, 1, 1, 4, '#2f2a26', 0); mt(M.none); fb(k, f, u, zt - 18, 3.2, 5.5, 3.2, '#ffd27a', 2.4); mt(M.rust); fb(k, f, u, zt - 12.5, 4.2, 1, 4.2, '#2a2018', 1.9); } // a lamp beside the door
    else if (q() < 0.4 && zt + 6 < FL) awning(f, du, zt + 5, dw + 12, 14 + q() * 4);
    for (const s of [-1, 1]) if (q() < 0.45 && !blocked(f, du + s * (dw / 2 + 9), 4, 0)) { const p = fp(f, du + s * (dw / 2 + 8 + q() * 3), 0, 4.5); pot(k, p[0], p[1], 0, q, 1.15); }
    if (q() < 0.28) { const u = du + (q() < 0.5 ? -1 : 1) * (dw / 2 + 24); if (Math.abs(u) < f.len / 2 - 12 && !blocked(f, u, 12, 0)) { mt(M.woodPlank); fb(k, f, u, 5.2, 20, 1.4, 6, '#7a5a38', 0.6); fb(k, f, u - 8, 0, 1.6, 5.2, 5, '#5a3f28', 1); fb(k, f, u + 8, 0, 1.6, 5.2, 5, '#5a3f28', 1); } } // a bench
    if (q() < 0.25) { const p = fp(f, du, 0, 16); rugFlat(k, p[0], p[1], 0.1, () => (f.nx ? 0.5 : 0), 13, 9); }
    mt(M.woodPlank); for (let i = 0, n = Math.floor(q() * 3); i < n; i++) { const u = du + (q() < 0.5 ? -1 : 1) * (dw / 2 + 12 + q() * 14); if (Math.abs(u) > f.len / 2 - 6 || blocked(f, u, 7, 0)) continue; const p = fp(f, u, 0, 7 + q() * 3), s = 8 + q() * 4, cw = vary(pick(q, ['#7a5a38', '#6b4a2e', '#85633d']), q, 0.2); k.box(p[0], p[1], s, s, 0, s * 0.85, cw, q() * 0.5); k.box(p[0], p[1], s + 0.8, s + 0.8, s * 0.85, 0.9, shade(cw, 1.2), 0); } // crates by the door
  }

  // ---- windows: on every face and storey, each drawn in one of several kinds; one becomes a balcony, a few get an awning or a cooling unit
  const balc = fl >= 2 && q() < 0.55 ? { fi: Math.floor(q() * 4), s: 1 + Math.floor(q() * (fl - 1)) } : null; let balcDone = false, nAwn = 0;
  const balcony = (f, u, zf, wc) => {
    const bw = 26 + q() * 8, dep = 9 + q() * 2, solid = q() < 0.4, rail = vary(pick(q, [P.wood, '#3a3a38', '#6b4a2e']), q, 0.2);
    mt(M.none); fq(k, f, u - 6, zf, u + 6, zf + 36, 0.6, '#1f1812', ['#2a2018', '#2a2018', '#14100c', '#14100c']); mt(M.woodOld); fb(k, f, u, zf + 36, 15, 2.4, 1.6, P.wood); // the door to it
    mt(M.woodPaint); if (q() < 0.6) fq(k, f, u - 6, zf, u + 0.5, zf + 36, 0.9, vary(pick(q, P.shut), q, 0.2));
    mt(M.plaster); fb(k, f, u, zf - 2.6, bw, 2.6, dep, shade(wc, 0.82)); mt(M.woodOld); for (const s of [-1, 1]) k.tri(fp(f, u + s * (bw / 2 - 3), zf - 2.6, 0.2), fp(f, u + s * (bw / 2 - 3), zf - 11, 0.2), fp(f, u + s * (bw / 2 - 3), zf - 2.6, dep - 1), P.wood); // brackets
    if (solid) { mt(M.plaster); fb(k, f, u, zf, bw, 12, 1.6, shade(wc, 0.95), dep - 1.6); for (const s of [-1, 1]) fb(k, f, u + s * (bw / 2 - 0.8), zf, 1.6, 12, dep - 1.6, shade(wc, 0.95)); }
    else { mt(M.rust); for (let i = 0; i <= 5; i++) fb(k, f, u - bw / 2 + 0.6 + ((bw - 1.2) * i) / 5, zf, 0.9, 13, 0.9, rail, dep - 1); fb(k, f, u, zf + 13, bw, 1.2, 1.4, rail, dep - 1.2); for (const s of [-1, 1]) { fb(k, f, u + s * (bw / 2 - 0.6), zf + 13, 1.2, 1.2, dep - 1, rail); fb(k, f, u + s * (bw / 2 - 0.6), zf + 6, 0.8, 0.8, dep - 1, rail); } }
    if (q() < 0.6) { const c1 = vary(pick(q, [...WASH, ...CLOTH]), q, 0.1), u0 = u - bw / 2 + 3 + q() * (bw - 16), wd = 7 + q() * 5; mt(M.cloth); k.quad(fp(f, u0, zf + (solid ? 12.2 : 14.4), dep - 0.6), fp(f, u0 + wd, zf + (solid ? 12.2 : 14.4), dep - 0.6), fp(f, u0 + wd, zf + 2, dep + 0.5, 0.7 * S), fp(f, u0, zf + 2, dep + 0.5, 0.7 * S), c1, null, [c1, c1, shade(c1, 0.8), shade(c1, 0.8)]); } // a cloth over the rail
    if (q() < 0.6) { const p = fp(f, u + (q() < 0.5 ? -1 : 1) * (bw / 2 - 5), zf, dep * 0.5); pot(k, p[0], p[1], zf, q, 0.9); }
  };
  const windowAt = (f, u, z, s, wc, ground) => {
    const kq = q(), ww = q() < 0.3 ? 11 : 13, hh = q() < 0.3 ? 20 : 22, trim = q() < 0.75 ? P.trim : shade(wc, 1.16), glass = q() < 0.3 ? ['#1c242c', '#1c242c', '#34424e', '#2c3944'] : ['#1a140e', '#1a140e', '#2e241a', '#2a2018'];
    if (kq < 0.07) { mt(M.none); fq(k, f, u - ww / 2, z, u + ww / 2, z + hh, 0.5, '#241a12'); mt(M.woodOld); for (let i = 0; i < 3; i++) k.quad(fp(f, u - ww / 2 - 1.5, z + 2 + i * 7, 0.9), fp(f, u + ww / 2 + 1.5, z + 4 + i * 7 + (i % 2) * 3, 0.9), fp(f, u + ww / 2 + 1.5, z + 7 + i * 7 + (i % 2) * 3, 0.9), fp(f, u - ww / 2 - 1.5, z + 5 + i * 7, 0.9), vary('#7a5a38', q, 0.25), [f.cx, f.cy, z]); return; } // boarded up
    if (kq < 0.16 && s >= 1) { // a wooden bay with a lattice, on a corbel, under its own little roof
      const lat = vary(pick(q, ['#6b4a2e', '#5a3f28', '#7a5a38']), q, 0.15); mt(M.woodPlank); fb(k, f, u, z - 2, ww + 5, hh + 4, 5, lat, 0, shade(lat, 0.8)); fb(k, f, u, z + hh + 2, ww + 8, 1.6, 7, shade(lat, 0.75)); fb(k, f, u, z - 5, ww + 1, 3, 3, shade(lat, 0.7));
      mt(M.none); for (let i = 0; i < 3; i++) fq(k, f, u - ww / 2 + 1.2 + i * (ww / 3), z + 1, u - ww / 2 + i * (ww / 3) + ww / 3 - 1.2, z + hh - 1, 5.3, '#1f1812'); mt(M.woodPlank); fq(k, f, u - ww / 2 - 0.5, z + hh * 0.5, u + ww / 2 + 0.5, z + hh * 0.5 + 1.3, 5.5, lat); return;
    }
    mt(kq > 0.93 ? M.none : M.glass); fq(k, f, u - ww / 2, z, u + ww / 2, z + hh, 0.5, null, kq > 0.93 ? ['#e8b860', '#e8b860', '#ffd890', '#ffd890'] : glass); // the pane (a few are lit)
    mt(M.sandstone); fb(k, f, u, z - 2.4, ww + 5, 2.4, 2.6, trim, 0, shade(trim, 0.86)); // the sill
    if (kq > 0.5 && kq < 0.74) { const R = ww / 2, pts = [fp(f, u, z + hh, 0.5)]; for (let i = 0; i <= 4; i++) { const a = (i / 4) * Math.PI; pts.push(fp(f, u + Math.cos(a) * R, z + hh + Math.sin(a) * R * 0.8, 0.5)); } mt(M.none); for (let i = 1; i <= 4; i++) k.tri(pts[0], pts[i], pts[i + 1], '#241c14', [f.cx, f.cy, z]); mt(M.sandstone); fb(k, f, u, z + hh + R * 0.8, 5, 2, 1.4, trim); } // a round head with a keystone
    else fb(k, f, u, z + hh, ww + 4, 2.4, 1.7, q() < 0.5 ? vary(P.wood, q, 0.2) : trim); // the lintel
    const sk = q();
    if (sk < 0.42) { // shutters: flat on the wall, half open, or one gone
      const sh = vary(pick(q, P.shut), q, 0.18), open = q();
      mt(M.woodPaint); for (const sd of [-1, 1]) { if (q() < 0.12) continue; const lw = ww / 2, uc = u + sd * (ww / 2 + lw / 2 + 0.5); // a leaf is half the window wide
        if (open < 0.6) { fb(k, f, uc, z, lw, hh, 1, sh, 0.2); for (const t of [0.14, 0.3, 0.46, 0.62, 0.78]) fq(k, f, uc - lw / 2 + 0.8, z + hh * t, uc + lw / 2 - 0.8, z + hh * t + 0.7, 1.35, shade(sh, 0.74)); fq(k, f, uc - sd * (lw / 2 - 0.3) - 0.3, z + hh * 0.2, uc - sd * (lw / 2 - 0.3) + 0.3, z + hh * 0.3, 1.4, '#2a2620'); fq(k, f, uc - sd * (lw / 2 - 0.3) - 0.3, z + hh * 0.7, uc - sd * (lw / 2 - 0.3) + 0.3, z + hh * 0.8, 1.4, '#2a2620'); } // flat on the wall: slats and two hinges
        else k.quad(fp(f, u + sd * ww / 2, z, 0.6), fp(f, u + sd * (ww / 2 + lw * 0.5), z, 0.6 + lw * 0.87), fp(f, u + sd * (ww / 2 + lw * 0.5), z + hh, 0.6 + lw * 0.87), fp(f, u + sd * ww / 2, z + hh, 0.6), sh, null, [shade(sh, 0.85), sh, sh, shade(sh, 0.85)]); } // half open, standing out from its hinge
    } else if (sk < 0.6) { mt(M.rust); for (const o of [-ww / 4, 0, ww / 4]) fq(k, f, u + o - 0.35, z, u + o + 0.35, z + hh, 0.95, '#3a3632'); for (const o of [hh * 0.33, hh * 0.66]) fq(k, f, u - ww / 2, z + o, u + ww / 2, z + o + 0.7, 0.95, '#3a3632'); } // an iron grille
    else if (sk < 0.74) { const cc = vary(pick(q, [...CLOTH, PALE, PALE]), q, 0.12), part = 0.4 + q() * 0.4; mt(M.cloth); fq(k, f, u - ww / 2 + 0.6, z + hh * (1 - part), u + ww / 2 - 0.6, z + hh - 0.5, 0.75, cc, [shade(cc, 0.8), shade(cc, 0.8), cc, cc]); } // a curtain
    else if (sk < 0.82) { mt(M.clay); fb(k, f, u, z - 2.4 + 2.4, ww + 3, 3.2, 3.4, vary('#8e5535', q, 0.2), 0.2); mt(M.leaf); for (let i = 0; i < 4; i++) { const p = fp(f, u - ww / 2 + 1 + i * (ww / 3.2), z + 3.2, 2); k.blob(p[0], p[1], p[2] + 1.6, 2.2, 2.2, 2.2, vary(pick(q, ['#5f7a34', '#6f8a3c', '#b8452f', '#d9a53a']), q, 0.2), q, 0.4, true, 0.2, 0.3 * S); } } // a flower box
    if (ground && nAwn < 2 && q() < 0.16 && !blocked(f, u, ww, 0) && !awnings.some((a) => a[0] === f && Math.abs(a[1] - u) < (a[2] + ww) / 2 + 8)) { nAwn++; awning(f, u, z + hh + 7, ww + 12, 11 + q() * 4); }
    else if (s >= 1 && q() < 0.09) { mt(M.metalPaint); fb(k, f, u, z - 11.5, 10, 7, 6, '#9b9788', 0, '#807c70'); mt(M.none); fq(k, f, u - 3.5, z - 10.5, u + 3.5, z - 5.5, 6.2, '#3a3a38'); const len = 10 + q() * 12; mt(M.plaster); k.quad(fp(f, u - 1.2, z - 11.5, 0.3), fp(f, u + 1.2, z - 11.5, 0.3), fp(f, u + 1.8, z - 11.5 - len, 0.3), fp(f, u - 1.8, z - 11.5 - len, 0.3), wc, [f.cx, f.cy, z], [shade(wc, 0.72), shade(wc, 0.72), wc, wc]); } // a cooling unit with its drip
  };
  const storeys = (f, s0, s1, wc, isTop) => {
    const nn = Math.max(1, Math.floor(f.len / 34));
    for (let s = s0; s < s1; s++) for (let i = 0; i < nn; i++) {
      const u = ((i + 0.5) / nn - 0.5) * (f.len - 18), z = 2 + s * FL + 22;
      if (f === df && s === 0 && Math.abs(u - du) < 27) continue;
      if (blocked(f, u, 9, s)) continue;
      if (balc && !balcDone && f.fi === balc.fi && s === balc.s && (isTop || s < s1) && i === Math.floor(nn / 2) && f.len > 44 && !blocked(f, u, 20, s)) { balcDone = true; balcony(f, u, 2 + s * FL + 4, wc); continue; }
      if (q() < 0.12) continue; // a blank piece of wall
      windowAt(f, u, z, s, wc, s === 0);
    }
  };
  lower.forEach((f) => storeys(f, 0, fl >= 2 ? fl - 1 : fl, wall, false)); upper.forEach((f) => storeys(f, fl - 1, fl, wall2, true));

  // ---- an outside stair to the roof terrace (as before: on a wall without the door), now with treads and a side wall
  if (fl >= 2 && r() < 0.4) {
    const cand = lower.filter((f) => f !== df && f.len > 80), f = cand.length ? pick(q, cand) : null, n = 8, run = n * 5.2;
    if (f) { const base = (q() - 0.5) * (f.len - 76), endF = [c.x + (f.nx * (f.half + 6) + f.tx * base) * Q, c.y + (f.ny * (f.half + 6) + f.ty * base) * Q];
      if (!blocked(f, base, run / 2 + 6, 0) && !blocked(f, base, run / 2 + 6, 1) && !city.some((o) => o !== c && Math.abs(endF[0] - o.x) < o.hw + 30 && Math.abs(endF[1] - o.y) < o.hh + 30)) {
        const dir = q() < 0.5 ? -1 : 1, sc2 = vary(wall2, q, 0.1);
        for (let i = 0; i < n; i++) { const u = base + dir * (i - (n - 1) / 2) * 5.2, z = ((i + 1) * (FL - 2)) / n; mt(M.plaster); fb(k, f, u, 0, 5.4, z, 9, sc2, 0, shade(sc2, 0.85)); mt(M.sandstone); fb(k, f, u, z, 5.8, 1, 9.6, P.trim); }
        mt(M.plaster); fb(k, f, base + dir * ((n - 1) / 2 + 1) * 5.2 + dir * 2, 0, 9, FL - 2, 9, sc2, 0, shade(sc2, 0.85)); // the landing
        mt(M.plasterCrack); k.quad(fp(f, base - dir * run / 2, 0, 9.4), fp(f, base + dir * (run / 2 + 6.5), 0, 9.4), fp(f, base + dir * (run / 2 + 6.5), FL + 8, 9.4), fp(f, base - dir * run / 2, 9, 9.4), shade(sc2, 0.94), [f.cx, f.cy, 20]); // the side wall follows the steps
      } }
  }

  // ---- drifts of sand against the walls
  for (let i = 0, n = 1 + Math.floor(q() * 3); i < n; i++) { const f = lower[Math.floor(q() * 4)], u = (q() - 0.5) * (f.len - 20); if (blocked(f, u, 14, 0) || (f === df && Math.abs(u - du) < 30)) continue; const p = fp(f, u, 0, 1.5), L = 10 + q() * 12; mt(M.sand); k.blob(p[0], p[1], -0.8, f.nx ? 7 + q() * 3 : L, f.nx ? L : 7 + q() * 3, 2.2 + q() * 1.6, vary(SAND, q, 0.06), q, 0.25, false, 0.05); }

  // ---- life on the roofs: the main thing is the one the house always had (c.roof), smaller things stand round it
  const taken = [], regions = [{ x: tx, y: ty, L: tw, Wd: td, z: top + 1.5 }];
  if (terrace) regions.push({ x: 0, y: 0, L: w, Wd: d, z: hL + 1.5, hole: true });
  const spot = (R, rad) => { for (let i = 0; i < 10; i++) { const x = R.x + (q() - 0.5) * Math.max(0, R.L - 2 * rad - 10), y = R.y + (q() - 0.5) * Math.max(0, R.Wd - 2 * rad - 10); if (R.hole && Math.abs(x - tx) < tw / 2 + rad + 2 && Math.abs(y - ty) < td / 2 + rad + 2) continue; if (taken.some((t) => t[3] === R && Math.hypot(t[0] - x, t[1] - y) < t[2] + rad)) continue; taken.push([x, y, rad, R]); return [x, y]; } return null; };
  for (const key of ['mor', 'mg', 'pak']) { const s = roofSpot(c, key); taken.push([(s.x - c.x) / Q, (s.y - c.y) / Q, 16, regions[0]]); } // the places of the roof emplacements and of the garrison stay free of roof life
  for (let i = 0; i < 5; i++) { const s = garrisonSpot(c, i); taken.push([(s.x - c.x) / Q, (s.y - c.y) / Q, 8, regions[0]]); }
  { // the place of the mark of who holds the house (flag, banner or roof awning, city3d.js: same numbers from the same seed) stays free too, so no tank or vent sticks through the cloth (Ben 18.12.2026)
    const fr = rng(c.seed + 311), kind = Math.floor(fr() * 3), fx = ((fr() < 0.5 ? -1 : 1) * c.hw * 0.55) / Q, fy = ((fr() < 0.5 ? -1 : 1) * c.hh * 0.55) / Q;
    if (kind === 2) { const half = Math.min(c.hw * 1.1, 110) / 2 / Q; for (let i = -2; i <= 2; i++) taken.push([fx + (i * half) / 2, fy, 24 / Q, regions[0]]); }
    else for (const d of kind ? [0, 20] : [0, 30, 58]) taken.push([fx + d / Q, fy, 9 / Q, regions[0]]);
  }
  const R0 = regions[0], rz = R0.z; let p;
  const smoke = (o) => out.smoke.push(k.rise(o)), stand = (R, tall) => { k.rise = (tall ? high : flat)(R.z - 1.5, R.z); };
  stand(R0, c.roof === 2 || c.roof === 3 || c.roof > 3); // pergola, hut and washing line are as high as a man needs
  switch (c.roof) {
    case 0: if ((p = spot(R0, 12))) tank(k, p[0], p[1], rz, q, P); break;
    case 1: if ((p = spot(R0, 9))) antenna(k, p[0], p[1], rz, q); for (let i = 0; i < 2; i++) if ((p = spot(R0, 9))) acUnit(k, p[0], p[1], rz, q); break;
    case 2: { const L = Math.min(46, tw * 0.55), Wd = Math.min(34, td * 0.55); if ((p = spot(R0, Math.max(L, Wd) / 2 + 3))) pergola(k, p[0], p[1], rz, q, L, Wd, P); break; }
    case 3: if ((p = spot(R0, 15))) hut(k, p[0], p[1], rz, q, P, wall2, q() < 0.4); if ((p = spot(R0, 6))) smoke(chimney(k, p[0], p[1], rz, q, wall)); break;
    default: if ((p = spot(R0, 17))) washing(k, p[0], p[1], rz, q, Math.min(34, Math.min(tw, td) * 0.6)); for (let i = 0; i < 2; i++) if ((p = spot(R0, 7))) { const s = 9 + q() * 4, cw = vary('#8a6a3a', q, 0.25); mt(M.woodPlank); k.box(p[0], p[1], s, s, rz, s * 0.8, cw, q() * 0.6); k.box(p[0], p[1], s + 0.8, s + 0.8, rz + s * 0.8, 0.9, shade(cw, 1.2)); }
  }
  const EXTRA = [[dish, 9], [solar, 11], [vent, 4], [rugFlat, 14], [pot, 4], [loft, 9], [firewood, 8], [jars, 8], [tableSet, 15], [tarp, 12], [hatch, 7], [washing, 17], [vent, 4], [pot, 4], [acUnit, 9], [chimney, 6]];
  for (const R of regions) for (let i = 0, n = Math.min(6, 1 + Math.floor((R.L * R.Wd) / 4200 + q() * 1.6)); i < n; i++) {
    const [fn, rad] = pick(q, EXTRA); if (!(p = spot(R, rad))) continue;
    stand(R, fn === washing || fn === chimney || fn === loft);
    if (fn === loft) loft(k, p[0], p[1], R.z, q, wall); else if (fn === chimney) smoke(chimney(k, p[0], p[1], R.z, q, wall)); else if (fn === washing) washing(k, p[0], p[1], R.z, q, 26); else if (fn === rugFlat) rugFlat(k, p[0], p[1], R.z + 0.2, q); else if (fn === pot) { pot(k, p[0], p[1], R.z, q, 1.2); if (q() < 0.6) pot(k, p[0] + 6, p[1] + 2, R.z, q, 0.9); } else fn(k, p[0], p[1], R.z, q, P);
  }
  k.rise = null; return out;
}
