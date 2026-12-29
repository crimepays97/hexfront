// public-2050.js - the two town goals in the scenery style "2050" that must be told from every other house at a glance (Bene, 29.12.2026; map-theme.js).
//   hospital2050  white and coral: glass bands all round, a red tower with a white cross that rises over the roofs, a landing place, a garden on the lower roof
//   bazaar2050    warm brick, timber and colour: an open market hall under a long vault of glass, striped awnings, a brick head building
// Both stand on the rectangle of the simulation and keep the places on their flat roof free (house-up.js). They are drawn lying along x with the front towards +y and turned as the house is. Looks only.
import { entrance, bit, pane } from './door-2050.js';
import { shade, mixc, rng, pick, mt } from './world-kit.js';
import { M } from './world-mats.js';
import { Q } from './sim.js';
import { roofSpot, garrisonSpot } from './house-up.js';
import { MAP } from './map-theme.js';
import { mkFace, fp } from './world-house.js';
import { walls, coping } from './wall-2050.js';
import { LEAF, greenhouse, solarPanel, planter } from './houses-2050.js';
import { rbox, tray, lathe, ball, tube, flat, glassOf, moved } from './smooth-kit.js';

const col = (c) => shade(c, 1), N = (f) => [f.nx, f.ny, 0], RED = '#d23f35', CREAM = '#f4efe2', BRICK = '#b5613f', TIMBER = '#c08a52', CLOTH = ['#e0a02e', '#c9402f', '#2f8f8a', '#d8703a', '#7a4a8a'];
const faces = (x, y, w, d, z0, z1) => [0, 1, 2, 3].map((i) => mkFace(x, y, w, d, i, z0, z1));
/** The kit turned as the house c, its size along its own axes, and the places on its roof nothing may stand on: [x, y, radius]. */
function lay(k, c) {
  const a = ((c.turn || 0) * Math.PI) / 180, co = Math.cos(a), si = Math.sin(a), side = Math.abs(si) > 0.5, w = (2 * (side ? c.hh : c.hw)) / Q - 2, d = (2 * (side ? c.hw : c.hh)) / Q - 2;
  const at = (p) => { const x = (p.x - c.x) / Q, y = (p.y - c.y) / Q; return [x * co + y * si, -x * si + y * co]; };
  return { k: moved(k, 0, 0, a), w, d, keep: [...['mor', 'mg', 'pak'].map((e) => [...at(roofSpot(c, e)), 17]), ...[0, 1, 2, 3, 4].map((i) => [...at(garrisonSpot(c, i)), 9])] };
}
const box = (k, f, u, z, wu, hz, dep, c, o = {}) => { const p = fp(f, u, z, dep / 2 + (o.out ?? 0)); rbox(k, p[0], p[1], z, f.nx ? dep : wu, f.nx ? wu : dep, hz, c, { r: 0.4, seg: 1, open: true, ...o }); };
/** A cross lying on a wall. */
const cross = (k, f, u, z, s, c, out) => { mt(M.none); for (const [a, b] of [[s, s / 3], [s / 3, s]]) flat(k, fp(f, u - a / 2, z - b / 2, out), fp(f, u + a / 2, z - b / 2, out), fp(f, u + a / 2, z + b / 2, out), fp(f, u - a / 2, z + b / 2, out), N(f), col(c)); };
const free = (keep, x, y, r) => keep.every((e) => Math.hypot(e[0] - x, e[1] - y) > e[2] + r);

export function hospital2050(k0, c, far = false) {
  const { k, w, d, keep } = lay(k0, c), r = rng((c.seed ^ 0x40571) >>> 0), H = 58 * MAP.lift, WHITE = '#fbfbf8', low = 2, zl = 2 + low * H, top = 2 + c.fl * H, ud = d * 0.66, uy = -(d - ud) / 2, tw = 58, td = 48, tx = w * 0.27, ty = d / 2 - td / 2 + 1, tz = top + 62;
  // glass bands on every storey, round all corners; the ground floor nearly all glass
  const bands = (F, s0, s1) => F.map((f) => Array.from({ length: s1 - s0 }, (_, i) => { const z = 2 + (s0 + i) * H, g = s0 + i === 0; return { u0: -f.len / 2, u1: f.len / 2, z0: z + (g ? 9 : 32), z1: z + (g ? 74 : 72), left: true, right: true, tint: 0, r: r() }; }));
  const A = faces(0, 0, w, d, 0, zl), B = faces(0, uy, w - 1, ud, zl, top);
  walls(k, A, bands(A, 0, low), WHITE, { far, foot: 0.85, room: 20 }); walls(k, B, bands(B, low, c.fl), WHITE, { far, foot: 0.85, room: 20 });
  tray(k, 0, 0, zl, w, d, 8, 0.01, 1, WHITE, '#cfd3cb'); coping(k, 0, 0, zl + 8, w, d, RED); tray(k, 0, uy, top, w - 1, ud, 8, 0.01, 1, WHITE, '#c9ccc6'); coping(k, 0, uy, top + 8, w - 1, ud, RED);
  mt(M.smooth); for (const f of A) box(k, f, 0, 2 + H - 8, f.len + 2, 9, 1.4, RED); // the red band over the ground floor
  // the red tower with the white cross on its free sides
  const T = faces(tx, ty, tw, td, 0, tz), front = T[2]; walls(k, T, T.map((f) => (f === T[3] ? [{ u0: -10, u1: 10, z0: top + 20, z1: tz - 12, tint: 0, r: 0.5 }] : [])), RED, { far, foot: 0.75, seam: RED, room: 20 }); tray(k, tx, ty, tz, tw, td, 5, 0.01, 1, RED, '#8f2f28'); coping(k, tx, ty, tz + 5, tw, td, '#f7f5ee');
  for (const f of [T[0], T[1], front]) cross(k, f, 0, tz - 34, 42, '#ffffff', 0.7); cross(k, T[3], 0, tz - 34, 42, '#ffffff', 0.9);
  if (!far) { mt(M.none); for (const s of [-1, 1]) flat(k, fp(front, s * 24 - 1.2, 84, 0.7), fp(front, s * 24 + 1.2, 84, 0.7), fp(front, s * 24 + 1.2, tz - 64, 0.7), fp(front, s * 24 - 1.2, tz - 64, 0.7), N(front), col('#ffd9cf')); }
  // the entrance: sliding doors under a long red canopy for the ambulances
  const f = A[2], ex = w * 0.12; /* u runs against x on this wall: away from the tower */ mt(M.smooth); for (const s of [-1, 1]) bit(k, f, ex + s * 29 - 3, ex + s * 29 + 3, 3, 78, -16, 7, '#f4f4f0', 0.8); bit(k, f, ex - 26, ex + 26, 70, 78, -16, 7, '#f4f4f0'); bit(k, f, ex - 26, ex + 26, 3, 4.4, -16, 7, '#8d9594');
  for (const s of [-1, 1]) { const a = Math.min(ex, ex + s * 26), b = a + 26, o = s > 0 ? 1.2 : 2.8; pane(k, f, a + 1.5, b - 1.5, 7, 67, o, { room: 21, lit: 1 }); mt(M.smooth); bit(k, f, a, a + 1.8, 4.4, 70, o - 1, o + 1.4, '#39474b'); bit(k, f, b - 1.8, b, 4.4, 70, o - 1, o + 1.4, '#39474b'); bit(k, f, a, b, 4.4, 8, o - 1, o + 1.4, '#39474b'); bit(k, f, a, b, 66.5, 70, o - 1, o + 1.4, '#39474b'); if (!far) { bit(k, f, a + 1.8, b - 1.8, 33, 35, o, o + 1, '#cfd4d3'); const e = ex + s * 3.6; tube(k, fp(f, e, 26, o + 3), fp(f, e, 46, o + 3), 0.8, '#cfd4d3', 6); } }
  if (!far) { mt(M.none); flat(k, fp(f, ex - 7, 72, 7.2), fp(f, ex + 7, 72, 7.2), fp(f, ex + 7, 76, 7.2), fp(f, ex - 7, 76, 7.2), N(f), col('#39474b')); }
  mt(M.smooth); box(k, f, ex, 80, 132, 7, 30, RED); box(k, f, ex, 78.6, 128, 1.4, 28, WHITE); box(k, f, ex, 0, 132, 3, 26, '#d9d8d0'); for (const s of [-1, 1]) { const p = fp(f, ex + s * 60, 0, 24); tube(k, [p[0], p[1], 0], [p[0], p[1], 80], 2, '#f1f1ec', far ? 4 : 7); }
  if (!far) { mt(M.none); for (const u of [-40, -20, 20, 40]) flat(k, fp(f, ex + u - 5, 78.4, 12), fp(f, ex + u + 5, 78.4, 12), fp(f, ex + u + 5, 78.4, 18), fp(f, ex + u - 5, 78.4, 18), [0, 0, -1], [0.97, 0.94, 0.62]); }
  // the landing place on the upper roof
  let R = Math.min(52, ud * 0.36), px = -w * 0.28; while (R > 30 && !free(keep, px, uy, R)) { R -= 3; px -= 3; } const z = top + 12;
  mt(M.smooth); for (let i = 0; i < 6; i++) { const a = i * 1.0472; tube(k, [px + Math.cos(a) * R * 0.8, uy + Math.sin(a) * R * 0.8, top], [px + Math.cos(a) * R * 0.8, uy + Math.sin(a) * R * 0.8, z], 2, '#c9ccc8', 4); }
  lathe(k, px, uy, z, [[R, 0, '#8e9694'], [R + 3, 4, RED], [R + 3, 5, RED], [R - 5, 5.1, RED]], RED, far ? 16 : 32, { cap: '#5c686b' }); mt(M.none); const mark = (x0, y0, x1, y1) => flat(k, [px + x0 * R, uy + y0 * R, z + 5.7], [px + x1 * R, uy + y0 * R, z + 5.7], [px + x1 * R, uy + y1 * R, z + 5.7], [px + x0 * R, uy + y1 * R, z + 5.7], [0, 0, 1], col('#ffffff')); mark(-0.4, -0.5, -0.22, 0.5); mark(0.22, -0.5, 0.4, 0.5); mark(-0.22, -0.09, 0.22, 0.09);
  // the garden of the patients on the lower roof, sun panels on the upper one
  const gy = d / 2 - (d - ud) / 2, gz = zl + 1.5, g = (d - ud) / 2 - 9; if (g > 14) { greenhouse(k, -w * 0.36, gy, gz, Math.min(g, 34), Math.min(g, 34), rng(c.seed + 5), far); for (let i = 0; i < 4; i++) { const x = -w * 0.2 + i * 36; if (x > tx - tw / 2 - 20) break; planter(k, x, gy + (i % 2 ? 9 : -9), gz, 26, 11, 7, rng(c.seed + 9 + i), { far, tall: 1.3 }); } }
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const x = w * 0.16 + i * 34, y = uy + s * ud * 0.27; if (x < w / 2 - 22 && free(keep, x, y, 19) && !(y > ty - td / 2 - 14 && Math.abs(x - tx) < tw / 2 + 18)) solarPanel(k, x, y, top + 1.5, 30, 20); }
}

export function bazaar2050(k0, c, far = false) {
  const { k, w, d, keep } = lay(k0, c), r = rng((c.seed ^ 0xba2a) >>> 0), H = 58 * MAP.lift, top = 2 + c.fl * H, hw = Math.min(110, w * 0.27), hx = w / 2 - hw / 2, x0 = -w / 2, x1 = w / 2 - hw, L = x1 - x0, mx = (x0 + x1) / 2, eave = 92, rise = top + 34 - eave;
  // the head building: brick, one tall sheet of glass round its corner, a flat roof with the places of the emplacements
  const dh = Math.min(23, (hw - 40) / 2 - 8), du = 20 - 1; // the door of the head building stands between its tall window and the corner
  const F = faces(hx, 0, hw, d, 0, top), tall = (f, left) => ({ u0: left ? -f.len / 2 : f.len / 2 - 40, u1: left ? -f.len / 2 + 40 : f.len / 2, z0: 10, z1: top - 26, left, right: !left, tint: 1, r: 0.4 });
  walls(k, F, [[tall(F[0], false), { u0: -d / 2 + 16, u1: d / 2 - 56, z0: 2 + H + 30, z1: 2 + H + 66, tint: 1, r: 0.7 }], [], [tall(F[2], true), { u0: du - dh, u1: du + dh, z0: 3.5, z1: 78, door: true }], [{ u0: -hw / 2 + 14, u1: hw / 2 - 14, z0: 2 + H + 26, z1: 2 + H + 68, tint: 1, r: 0.2 }]], BRICK, { far, foot: 0.75, seam: CREAM, room: 21 }); tray(k, hx, 0, top, hw, d, 9, 0.01, 1, BRICK, '#cdb793'); coping(k, hx, 0, top + 9, hw, d, CREAM);
  // the hall: brick piers with open bays between them, a beam of timber on top
  mt(M.smooth); rbox(k, mx, 0, 0, L, d, 3, '#d8c7a4', { r: 0.4, seg: 1 }); const n = Math.max(4, Math.round(L / 46)), bay = L / n;
  for (const s of [-1, 1]) {
    const y = s * (d / 2 - 5), out = s; mt(M.smooth);
    for (let i = 0; i <= n; i++) rbox(k, x0 + 5 + ((L - 10) * i) / n, y, 3, 10, 10, eave - 11, BRICK, { r: 0.4, seg: 1 }); mt(M.woodNew); rbox(k, mx, y, eave - 9, L, 12, 9, TIMBER, { r: 0.5, seg: 1 });
    for (let i = 0; i < n; i++) { // one stall in every bay: a counter with fruit, a striped awning over it
      const x = x0 + (i + 0.5) * bay, cc = CLOTH[(i + (s > 0 ? 0 : 2)) % CLOTH.length], b = bay - 12, m = far ? 4 : 6; mt(M.none); flat(k, [x - b / 2, y - out * 10, 3], [x + b / 2, y - out * 10, 3], [x + b / 2, y - out * 10, eave - 9], [x - b / 2, y - out * 10, eave - 9], [0, out, 0], col('#7a4a2c'), col('#7a4a2c'), col('#ffd48a'), col('#ffd48a'));
      mt(M.woodNew); rbox(k, x, y - out * 1, 3, b - 4, 12, 20, '#a8743f', { r: 0.4, seg: 1 }); if (!far) for (let j = 0; j < 7; j++) { mt(M.none); ball(k, x + (j - 3) * (b - 10) * 0.15, y + out * (j % 2 ? 1 : -2), 26, 3.6, 3.6, 3, pick(r, ['#e0572e', '#e8a52c', '#7fb23a', '#b8323a', '#f0cf4a']), { w: 0 }); }
      mt(M.cloth); for (let j = 0; j < m; j++) { const u0 = x - bay / 2 + 1.5 + ((bay - 3) * j) / m, u1 = u0 + (bay - 3) / m, e = col(j % 2 ? CREAM : cc), y0 = s * (d / 2 + 1), y1 = s * (d / 2 + 25), nn = [0, s * 0.45, 0.9]; flat(k, [u0, y0, 80], [u1, y0, 80], [u1, y1, 66], [u0, y1, 66], nn, e); flat(k, [u0, y0, 79.4], [u1, y0, 79.4], [u1, y1, 65.4], [u0, y1, 65.4], nn.map((v) => -v), col(shade2(j % 2 ? CREAM : cc))); flat(k, [u0, y1, 60], [u1, y1, 60], [u1, y1, 66], [u0, y1, 66], [0, s, 0], e); }
    }
  }
  // the vault: arches of glued timber, glass between them, a ridge; trees and coloured sails below
  const seg = far ? 6 : 10, A = (t, q = 0) => { const a = Math.PI * t; return [-Math.cos(a) * (d / 2 - 5 + q), eave + Math.sin(a) * (rise + q)]; }, nrm = (t) => { const a = Math.PI * t, y = -Math.cos(a) / (d / 2), z = Math.sin(a) / rise, l = Math.hypot(y, z); return [0, y / l, z / l]; }, gl = glassOf(k), ribs = n;
  for (let i = 0; i <= ribs; i++) { const x = x0 + 4 + ((L - 6) * i) / ribs; mt(M.woodNew); for (let j = 0; j < seg; j++) { const [ya, za] = A(j / seg), [yb, zb] = A((j + 1) / seg), [yc, zc] = A(j / seg, -7), [yd, zd] = A((j + 1) / seg, -7), na = nrm(j / seg), nb = nrm((j + 1) / seg), t0 = 2.6; k.tn([x - t0, ya, za], [x + t0, ya, za], [x + t0, yb, zb], na, na, nb, col(TIMBER), col(TIMBER), col(TIMBER)); k.tn([x - t0, ya, za], [x + t0, yb, zb], [x - t0, yb, zb], na, nb, nb, col(TIMBER), col(TIMBER), col(TIMBER)); for (const e of [-1, 1]) flat(k, [x + e * t0, ya, za], [x + e * t0, yb, zb], [x + e * t0, yd, zd], [x + e * t0, yc, zc], [e, 0, 0], col('#a8743f')); } }
  mt(M.woodNew); for (const t of far ? [0.5] : [0.2, 0.35, 0.5, 0.65, 0.8]) { const [y, z] = A(t, -1); tube(k, [x0 + 4, y, z], [x1, y, z], t === 0.5 ? 2.4 : 1.3, TIMBER, 4); }
  for (let j = 0; j < seg; j++) { const [ya, za] = A(j / seg, 0.6), [yb, zb] = A((j + 1) / seg, 0.6), na = nrm(j / seg), nb = nrm((j + 1) / seg), t = mixc('#a8dccb', '#f4fffb', Math.sin((Math.PI * (j + 0.5)) / seg)); gl.tn([x0 + 4, ya, za], [x1, ya, za], [x1, yb, zb], na, na, nb, t, t, t); gl.tn([x0 + 4, ya, za], [x1, yb, zb], [x0 + 4, yb, zb], na, nb, nb, t, t, t); gl.tn([x0 + 4, 0, eave], [x0 + 4, ya, za], [x0 + 4, yb, zb], [-1, 0, 0], [-1, 0, 0], [-1, 0, 0], t, t, t); }
  for (let i = 0; i < ribs; i++) { // under the glass: sails of cloth hung from arch to arch, now and then a tree
    const x = x0 + 4 + ((L - 6) * (i + 0.5)) / ribs, q = r(); if (i % 3 === 1) { mt(M.woodNew); tube(k, [x, 0, 3], [x, 0, eave + rise * 0.3], 2.4, '#8a6238', 5); mt(M.leaf2); for (let j = 0; j < (far ? 2 : 5); j++) ball(k, x + (r() - 0.5) * 26, (r() - 0.5) * 34, eave + rise * (0.3 + r() * 0.22), 17, 17, 14, pick(r, LEAF), { w: 0.001 }); continue; }
    mt(M.cloth); const cc = CLOTH[i % CLOTH.length], b = bay * 0.42, za = eave + rise * (0.42 + q * 0.12), Y = d * 0.27; for (let j = 0; j < 4; j++) { const p = (e) => [(e / 2 - 1) * Y, za - 16 * (1 - (e / 2 - 1) ** 2)], [ya, z0] = p(j), [yb, z1] = p(j + 1); flat(k, [x - b, ya, z0], [x + b, ya, z0], [x + b, yb, z1], [x - b, yb, z1], [0, 0, 1], col(cc)); flat(k, [x - b, ya, z0 - 0.5], [x + b, ya, z0 - 0.5], [x + b, yb, z1 - 0.5], [x - b, yb, z1 - 0.5], [0, 0, -1], col(shade2(cc))); }
  }
  // the gate at the open end: a frame of timber, a cloth over it
  { const f = mkFace(mx, 0, L, d, 1, 0, eave), y = d / 2 - 14; mt(M.woodNew); for (const s of [-1, 1]) box(k, f, s * 30, 2, 7, 88, 9, TIMBER); box(k, f, 0, 88, 78, 8, 11, TIMBER); mt(M.none); flat(k, fp(f, -27, 3, 0.6), fp(f, 27, 3, 0.6), fp(f, 27, 88, 0.6), fp(f, -27, 88, 0.6), N(f), col('#7a4a2c'), col('#7a4a2c'), col('#ffd48a'), col('#ffd48a')); mt(M.smooth); for (const s of [-1, 1]) box(k, f, s * ((y + 34) / 2 + 3), 3, y - 24, eave - 6, 4, BRICK, { out: -4 }); }
  // the doors of the head building under a sail
  { const f = F[2]; entrance(k, f, du, dh, 3, 78, { c: '#2f8f8a', wood: '#8a5a30', two: true, kind: 0, room: 21, lit: 1, far }); mt(M.cloth); const a = CLOTH[0]; for (let j = 0; j < 4; j++) { const u = du - 24 + j * 12; flat(k, fp(f, u, 88, 1), fp(f, u + 12, 88, 1), fp(f, u + 12, 76, 26), fp(f, u, 76, 26), [0, 0.45, 0.9], col(j % 2 ? CREAM : a)); flat(k, fp(f, u, 87.5, 1), fp(f, u + 12, 87.5, 1), fp(f, u + 12, 75.5, 26), fp(f, u, 75.5, 26), [0, -0.45, -0.9], col(shade2(j % 2 ? CREAM : a))); } }
  for (const [x, y] of [[hx - hw * 0.28, -d * 0.33], [hx + hw * 0.28, -d * 0.33], [hx - hw * 0.28, d * 0.33], [hx + hw * 0.28, d * 0.33]]) if (free(keep, x, y, 12)) planter(k, x, y, top + 1.5, 24, 10, 7, rng(c.seed + Math.round(x + y)), { far, c: CREAM });
}
/** The shaded underside of a cloth. */
const shade2 = (c) => mixc(c, '#3a2a20', 0.35);

