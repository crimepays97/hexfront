// work-houses.js - small homes, the supermarket, factories and warehouses of the map editor, drawn like the other large houses (big-houses.js): (kit, { w, d, fl, r }), round (0, 0), front towards +y,
// the flag at topOf(fl) on the spot `top` of the row in map-assets.js (homes with a pitched roof: the ridge lies at that height, the top storey is under the roof).
// YARDS: the ground in front of a house that has one (row `body` in map-assets.js); it stays when the house falls. Round the middle of the whole item. No real signs or words.
import { noteDoor } from './house-door.js';
import { FL, topOf, FRONT, BACK, LEFT, RIGHT, ROUND, face, win, windows, wing, roofLife, board, arch, M, mt, shade, pick, fp, fq, fb, vent, acUnit } from './arch-kit.js';
import * as PR from './world-props.js';
import * as MOD from './props-modern.js';
import { ASSETS, BAY } from './map-assets.js';

const F = 1 / 1.15; // field units -> kit units
const HOME = ['#e9dfc8', '#e2cfa6', '#d9b88c', '#cfd3c4', '#dcc3a8', '#c9d2d4', '#e6d9b0'], TILES = ['#a4553a', '#8f4a34', '#6f4438', '#b5653f', '#5d5350'], DOOR = ['#3f6a7a', '#7a3a2e', '#4f6a48', '#6b4a2e', '#c08a3a'], SHUTTER = ['#3f6a7a', '#7a3a2e', '#4f6a48', '#5a5f62'];
const BRICK = ['#a8623f', '#9a5638', '#b57048'], SHEET = ['#aeb6b8', '#b9b4a4', '#9aa8ac'], ACCENT = ['#2f7a55', '#b8432f', '#2f6a9a', '#c8782e'], IRON = '#4a4f52', PALE = '#efe8d8';
const DARKGLASS = ['#22303a', '#22303a', '#5a7886', '#4a6876'];

/** A pitched roof over w x d from z0 (the eaves) to z1 (the ridge). The ridge runs along x, or along y (turn). wall: colour of the two gables. */
function gable(k, x, y, w, d, z0, z1, col, wall, o = {}) {
  const L = o.turn ? d : w, D = o.turn ? w : d, P = (u, v, z) => (o.turn ? [x + v, y + u, z] : [x + u, y + v, z]), ov = o.over ?? 5, e = z0 - ((z1 - z0) / (D / 2)) * ov, H = L / 2 + (o.side ?? 3), n = o.rows ?? 7, th = o.th ?? 2.6, inn = [x, y, z0 - 60];
  mt(o.wallMat ?? M.plaster); for (const s of [-1, 1]) k.tri(P((s * L) / 2, -D / 2, z0), P((s * L) / 2, D / 2, z0), P((s * L) / 2, 0, z1 - 1), wall, [x, y, z0 + 2]);
  const at = (s, t, dz = 0) => [s * (D / 2 + ov) * (1 - t), e + (z1 - e) * t + dz], Q = (u, [v, z]) => P(u, v, z);
  for (const s of [-1, 1]) {
    mt(o.mat ?? M.rooftile); for (let i = 0; i < n; i++) k.quad(Q(-H, at(s, i / n)), Q(H, at(s, i / n)), Q(H, at(s, (i + 1) / n)), Q(-H, at(s, (i + 1) / n)), shade(col, i % 2 ? 0.94 : 1.05), inn);
    mt(M.woodPaint); const up = [x, y, z1 + 80], trim = o.trim ?? shade(col, 0.72); k.quad(Q(-H, at(s, 0, -th)), Q(H, at(s, 0, -th)), Q(H, at(s, 1, -th)), Q(-H, at(s, 1, -th)), shade(col, 0.55), up);
    k.quad(Q(-H, at(s, 0, -th)), Q(H, at(s, 0, -th)), Q(H, at(s, 0)), Q(-H, at(s, 0)), trim, inn); for (const q of [-1, 1]) k.quad(Q(q * H, at(s, 0, -th)), Q(q * H, at(s, 1, -th)), Q(q * H, at(s, 1)), Q(q * H, at(s, 0)), trim, inn);
  }
  mt(o.mat ?? M.rooftile); const r = P(0, 0, 0); k.box(r[0], r[1], o.turn ? 4.4 : 2 * H, o.turn ? 2 * H : 4.4, z1 - 1.6, 2.4, shade(col, 0.82));
}
/** A window in the roof with its own little gable, its face at yf. */
function dormer(k, x, yf, z, w, h, dep, wall, col, r, s = 1) {
  mt(M.plaster); k.box(x, yf - (s * dep) / 2, w, dep, z, h, wall); gable(k, x, yf - (s * dep) / 2, w, dep, z + h, z + h + w * 0.42, col, wall, { turn: true, over: 2.4, side: 2.4, rows: 2, th: 1.6 });
  win(k, face(x, yf - (s * dep) / 2, w, dep, s > 0 ? FRONT : BACK), 0, z + 4, w - 10, h - 6, r, { frame: PALE, sill: false });
}
function chimney(k, x, y, z, h, col = '#9a5638') { mt(M.mudbrick); k.box(x, y, 9, 9, z, h, col); mt(M.concrete); k.box(x, y, 11.4, 11.4, z + h, 2.2, '#b8ac98'); mt(M.clay); for (const s of [-1, 1]) k.frustum(x + s * 2.2, y, z + h + 2.2, 1.7, 1.5, 4, '#a5643c', 7); }
/** The door of a home with its step, a small roof on brackets and a lamp. */
function homeDoor(k, f, u, col, r, o = {}) {
  noteDoor(k, f, u, 8, 2, 42, 1.6, col);
  mt(M.woodPaint); fq(k, f, u - 10.5, 2, u + 10.5, 45, 0.6, PALE); fq(k, f, u - 8, 2, u + 8, 42, 1.1, col); mt(M.glass); fq(k, f, u - 4.6, 24, u + 4.6, 37, 1.5, null, DARKGLASS); mt(M.metalPaint); fb(k, f, u + 5.4, 20, 1.2, 4, 1.4, '#d8c890', 1.1);
  mt(M.concrete); fb(k, f, u, 0, 28, 2.4, 11, '#b8b0a0'); fb(k, f, u, 0, 34, 1.2, 15, '#a8a090');
  if (o.hood !== false) { const c = o.hood ?? '#8f4a34', A = (q, z, out) => fp(f, u + q, z, out); mt(M.rooftile); k.quad(A(-16, 56, 0.4), A(16, 56, 0.4), A(17, 49, 15), A(-17, 49, 15), c, [f.cx, f.cy, 20]); k.quad(A(-17, 49, 15), A(17, 49, 15), A(17, 47, 15), A(-17, 47, 15), shade(c, 0.7), [f.cx, f.cy, 48]); mt(M.woodPaint); for (const s of [-1, 1]) k.tri(A(s * 15, 55, 0.4), A(s * 15, 40, 0.4), A(s * 15, 49, 13), PALE, [f.cx + f.tx * u, f.cy + f.ty * u, 48]); }
  mt(M.none); const p = fp(f, u + 14, 40, 2); k.blob(p[0], p[1], p[2], 1.8, 1.8, 2.4, '#ffe2a0', null, 0, true);
}
const flowerBox = (k, f, u, z, w, r) => { mt(M.woodPlank); fb(k, f, u, z, w, 4, 4.4, '#7a5636', 0.8); mt(M.leaf); for (let q = -w / 2 + 2.4; q < w / 2; q += 4.4) { const p = fp(f, u + q, z + 5.4, 3); k.blob(p[0], p[1], p[2], 2.4, 2.4, 2.2, pick(r, ['#5d7a38', '#c4522f', '#d9a53a', '#e07a8a', '#6f8a40']), r, 0.3, true); } };
/** A large window of an industrial building: panes in a grid of bars. */
function panes(k, f, u, z, w, h, nx, nz, r, col = IRON) {
  mt(M.steel); fq(k, f, u - w / 2 - 1.6, z - 1.6, u + w / 2 + 1.6, z + h + 1.6, 0.5, col); mt(M.glass);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = u - w / 2 + (w * i) / nx, b = z + (h * j) / nz, q = r(), g = q < 0.08 ? ['#8fa8a8', '#8fa8a8', '#b8ccc8', '#a8c0c0'] : q < 0.13 ? ['#1a1e20', '#1a1e20', '#262c2e', '#22282a'] : ['#33505c', '#33505c', '#5f8390', '#527684']; fq(k, f, a + 0.6, b + 0.6, a + w / nx - 0.6, b + h / nz - 0.6, 0.9, null, g); }
}
/** A roller gate with its frame. */
function gate(k, f, u, w, h, col, o = {}) {
  mt(M.concrete); fb(k, f, u, 0, w + 9, h + 6, 2.2, o.frame ?? '#d8d2c2'); mt(M.corrugated); fb(k, f, u, o.z ?? 0, w, h - (o.z ?? 0), 1.2, col, 2.2, shade(col, 0.88)); mt(M.none); for (let z = (o.z ?? 0) + 6; z < h - 3; z += 6.5) fq(k, f, u - w / 2 + 1, z, u + w / 2 - 1, z + 0.9, 3.6, shade(col, 0.74));
  if (o.hazard !== false) for (const s of [-1, 1]) for (let i = 0; i < 6; i++) fq(k, f, u + s * (w / 2 + 2.3) - 1.9, 1 + i * 5, u + s * (w / 2 + 2.3) + 1.9, 6 + i * 5, 2.5, i % 2 ? '#2a2a28' : '#e0b02e');
  mt(M.steel); fb(k, f, u, h + 6, w * 0.3, 3, 6, IRON); mt(M.none); const p = fp(f, u, h + 9, 7); k.blob(p[0], p[1], p[2], 2, 2, 1.6, '#ffe2a0', null, 0, true);
}
/** Ribs of sheet metal on a wall. */
const ribs = (k, f, z0, z1, col, step = 12, skip = () => false) => { mt(M.corrugated); for (let u = -f.len / 2 + step / 2; u < f.len / 2; u += step) if (!skip(u)) fb(k, f, u, z0, 2, z1 - z0, 1, col); };
const pipe = (k, x0, y0, x1, y1, z, R, col) => { const L = Math.hypot(x1 - x0, y1 - y0); if (L < 1) return; const ux = (x1 - x0) / L, uy = (y1 - y0) / L, n = 8; for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832, q = (t, s) => [x0 + ux * L * t - uy * Math.cos(s) * R, y0 + uy * L * t + ux * Math.cos(s) * R, z + Math.sin(s) * R]; k.quad(q(0, a), q(1, a), q(1, b), q(0, b), col, [(x0 + x1) / 2, (y0 + y1) / 2, z]); } };
/** A tall round chimney: a foot, rings, bands of colour at the top. */
function stack(k, x, y, R, h, col, o = {}) {
  const at = (z) => R * (1 - 0.34 * (z / h)); mt(M.concrete); k.box(x, y, R * 2.9, R * 2.9, 0, 12, shade(col, 0.7)); mt(o.mat ?? M.mudbrick); const cut = o.bands ? h * 0.66 : h; k.frustum(x, y, 12, at(12), at(cut), cut - 12, col, 14, { c1: shade(col, o.bands ? 1 : 0.7), cap: false });
  if (o.bands) { mt(M.metalPaint); const n = 4, s = (h - cut) / n; for (let i = 0; i < n; i++) k.frustum(x, y, cut + i * s, at(cut + i * s), at(cut + (i + 1) * s), s, i % 2 ? '#e8e2d4' : '#b8382c', 14, { cap: false }); }
  mt(M.steel); for (const t of [0.34, 0.62, 0.9]) k.frustum(x, y, h * t, at(h * t) + 0.8, at(h * t) + 0.8, 2, IRON, 14, { cap: false }); k.frustum(x, y, h - 1, at(h) + 1.6, at(h) + 1.6, 3, shade(col, 0.6), 14); mt(M.none); k.disc(x, y, h + 2.2, at(h) * 0.8, '#161412', 12);
  mt(M.steel); for (let z = 14; z < h - 4; z += 9) k.box(x, y + at(z) + 1.8, 6, 1, z, 1, '#5d6468'); for (const s of [-1, 1]) k.frustum(x + s * 3, y + at(12) + 1.8, 12, 0.6, 0.6, h - 14, '#5d6468', 4, { dy: at(h) - at(12), cap: false });
}
/** A silo on legs with a cone below and a ladder. */
function silo(k, x, y, R, h, col) {
  mt(M.steel); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(x + a * R * 0.64, y + b * R * 0.64, 3, 3, 0, 30, IRON); k.frustum(x, y, 12, 3, R, 20, shade(col, 0.8), 14, { cap: false }); mt(M.metalPaint); k.frustum(x, y, 32, R, R, h - 44, col, 14, { c1: shade(col, 1.08), cap: false }); k.frustum(x, y, h - 12, R + 0.6, 4, 12, shade(col, 0.9), 14);
  mt(M.steel); for (const t of [0.3, 0.6]) k.frustum(x, y, 32 + (h - 44) * t, R + 0.7, R + 0.7, 1.8, shade(col, 0.68), 14, { cap: false }); for (const s of [-1, 1]) k.box(x + s * 3, y + R + 2, 1, 1, 4, h - 14, '#5d6468'); for (let z = 8; z < h - 12; z += 8) k.box(x, y + R + 2, 6, 1, z, 1, '#5d6468');
}
/** A strip of roof glass on a flat roof. */
const skylight = (k, x, y, w, d, z) => { mt(M.steel); k.box(x, y, w + 3, d + 3, z, 4, '#8f9698'); mt(M.glass); const p = (u, v, q) => [x + (u * w) / 2, y + (v * d) / 2, z + q], ref = [x, y, z]; for (const s of [-1, 1]) k.quad(p(-1, s, 4), p(1, s, 4), p(1, 0, 11), p(-1, 0, 11), '#7fa4b0', ref); for (const s of [-1, 1]) k.tri(p(s, -1, 4), p(s, 1, 4), p(s, 0, 11), '#6a8e9a', ref); mt(M.steel); for (let i = 1; i < Math.round(w / 16); i++) { const u = (i * 2) / Math.round(w / 16) - 1; for (const s of [-1, 1]) k.quad(p(u - 1.4 / w, s, 4.3), p(u + 1.4 / w, s, 4.3), p(u + 1.4 / w, 0, 11.3), p(u - 1.4 / w, 0, 11.3), '#c4cacb', ref); } };
/** The sign of the supermarket: a basket. */
function basket(k, f, u, z, s, col, out) {
  const P = (a, b) => fp(f, u + a * s, z + b * s, out), ref = [f.cx, f.cy, z]; mt(M.none); k.quad(P(-0.62, 0.1), P(-0.42, -0.6), P(0.42, -0.6), P(0.62, 0.1), col, ref); k.quad(P(-0.72, 0.1), P(0.72, 0.1), P(0.72, 0.26), P(-0.72, 0.26), col, ref);
  for (let i = 0; i < 6; i++) { const a = 0.35 + (i * 2.44) / 6, b = 0.35 + ((i + 1) * 2.44) / 6, q = (t, R) => P(Math.cos(t) * R, 0.22 + Math.sin(t) * R * 1.1); k.quad(q(a, 0.46), q(b, 0.46), q(b, 0.58), q(a, 0.58), col, ref); }
}

export const WORK = {
  // ---- small homes ----
  /** A home for one family: a tiled roof with a window in it, a chimney, a green door. */
  cottage(k, { w, d, fl, r }) {
    const wall = pick(r, HOME), tile = pick(r, TILES), dc = pick(r, DOOR), sh = pick(r, SHUTTER), wd = w - 6, dd = d - 12, eave = topOf(fl - 1) + 12, top = topOf(fl) - 1; mt(M.plaster); k.box(0, 0, wd + 2, dd + 2, 0, 7, shade(wall, 0.68)); k.box(0, 0, wd, dd, 0, eave, wall, 0, shade(wall, 0.9));
    gable(k, 0, 0, wd, dd, eave, top, tile, wall); const f = face(0, 0, wd, dd, FRONT); homeDoor(k, f, wd * 0.2, dc, r, { hood: tile }); win(k, f, -wd * 0.23, 16, 18, 24, r, { shut: sh, frame: PALE }); flowerBox(k, f, -wd * 0.23, 8, 24, r);
    for (let s = 1; s < fl - 1; s++) windows(k, f, s, s + 1, r, { pitch: 30, gap: 0, shut: sh, w: 13, h: 23, frame: PALE }); windows(k, face(0, 0, wd, dd, BACK), 0, fl - 1, r, { pitch: 30, gap: 0, shut: sh, w: 13, h: 23, frame: PALE });
    for (const fi of [LEFT, RIGHT]) { const g = face(0, 0, wd, dd, fi); windows(k, g, 0, fl - 1, r, { pitch: 34, gap: 0.1, w: 13, h: 23, frame: PALE }); win(k, g, 0, topOf(fl - 1) + 11, 13, 19, r, { frame: PALE, arch: true, round: true }); }
    dormer(k, -wd * 0.2, dd / 2 - 7, eave - 1, 22, 22, 20, wall, tile, r); chimney(k, wd * 0.3, -dd * 0.14, top - 20, 30);
    mt(M.metalPaint); for (const s of [-1, 1]) k.box(s * (wd / 2 + 1), dd / 2 + 1.4, 1.8, 1.8, 0, eave - 6, '#8a9096'); MOD.shrub(k, wd * 0.46, dd / 2 + 1, r, 0.5); PR.jars(k, -wd * 0.46, dd / 2 + 2, r);
  },
  /** A bungalow: one long low storey under a wide flat roof, wood and glass, a car under its own roof. */
  bungalow(k, { w, d, fl, r }) {
    const wall = pick(r, HOME), wood = pick(r, ['#8a6242', '#a37a50', '#6f5038']), z = topOf(fl), mw = w * 0.66, mx = -(w - mw) / 2, cw = w - mw; mt(M.concrete); k.box(0, 0, w, d, 0, 3, '#b8b0a0'); mt(M.plaster); k.box(mx, -4, mw - 6, d - 14, 3, z - 9, wall, 0, shade(wall, 0.92));
    const f = face(mx, -4, mw - 6, d - 14, FRONT), W = mw - 6; mt(M.woodPlank); fb(k, f, W * 0.31, 3, W * 0.36, z - 10, 1.6, wood); for (let i = 1; i < 6; i++) fb(k, f, W * (0.13 + i * 0.06), 3, 0.8, z - 10, 2, shade(wood, 0.78));
    mt(M.glass); fq(k, f, -W * 0.46, 5, W * 0.08, 46, 0.8, null, DARKGLASS); mt(M.steel); for (let i = 0; i <= 4; i++) fb(k, f, -W * 0.46 + i * W * 0.135, 4, 1.8, 43, 1.8, PALE); for (const q of [4, 45.6]) fb(k, f, -W * 0.19, q, W * 0.55, 1.8, 1.9, PALE); mt(M.cloth); fq(k, f, -W * 0.45, 6, -W * 0.38, 45, 1.2, '#e6dcc8');
    homeDoor(k, face(mx, -1, mw - 6, d - 14, FRONT), W * 0.31, pick(r, DOOR), r, { hood: false }); for (const [fi, n] of [[LEFT, 1], [BACK, 1]]) windows(k, face(mx, -4, mw - 6, d - 14, fi), 0, n, r, { pitch: 38, gap: 0, w: 22, h: 20, z: 20, frame: PALE, cross: false });
    mt(M.concreteFloor); k.box(0, 0, w, d, z - 7, 7, '#e8e0d0'); k.box(0, 0, w + 3, d + 3, z - 4.4, 2, wood); mt(M.roofFlat); k.box(0, 0, w - 5, d - 5, z, 0.8, '#a59c88');
    mt(M.steel); for (const a of [0.1, 0.92]) for (const b of [-1, 1]) k.box(mx + mw / 2 + cw * a, b * (d / 2 - 5), 3, 3, 3, z - 10, '#4a4f52'); mt(M.woodPlank); for (let i = 0; i < 6; i++) k.box(w / 2 - cw / 2, -d / 2 + 4, cw - 8, 1.6, 6 + i * 8, 5.4, shade(wood, 0.94 + (i % 2) * 0.12));
    MOD.car(k, mx + mw / 2 + cw / 2, 1, -1.5708, r, 52); chimney(k, mx - mw * 0.26, -d * 0.2, z, 15, wall); for (const [fn, q] of [[acUnit, 0.1], [vent, 0.28]]) fn(k, mx + mw * q, -d * 0.22, z + 0.8, r); for (const s of [-0.42, 0.08]) { mt(M.concrete); k.box(mx + mw * s, d / 2 - 5, 20, 8, 3, 7, '#9a9c9a'); mt(M.leaf); for (const q of [-6, 0, 6]) k.blob(mx + mw * s + q, d / 2 - 5, 12, 4.6, 4, 4.4, pick(r, ['#5d7a38', '#6f8a40', '#4f6e34']), r, 0.4, true); }
  },
  /** Two homes under one roof, each with its own colour, door and gable. */
  semi(k, { w, d, fl, r }) {
    const tile = pick(r, TILES), a = pick(r, HOME); let b = pick(r, HOME); if (b === a) b = shade(a, 0.84); const dd = d - 16, eave = topOf(fl - 1) + 10, top = topOf(fl) - 1; for (const s of [-1, 1]) {
      const wall = s < 0 ? a : b, x = (s * w) / 4, W = w / 2 - 3, sh = pick(r, SHUTTER), f = face(x, -2, W, dd, FRONT), gw = 34, gx = x + s * W * 0.2; mt(M.plaster); k.box(x, -2, W + 1.6, dd + 2, 0, 7, shade(wall, 0.68)); k.box(x, -2, W, dd, 0, eave, wall, 0, shade(wall, 0.9));
      k.box(gx, dd / 2 - 2, gw, 12, 0, eave + 12, wall, 0, shade(wall, 0.9)); gable(k, gx, dd / 2 - 12, gw, 32, eave + 12, eave + 32, tile, wall, { turn: true, over: 3, rows: 3 }); const g = face(gx, dd / 2 - 2, gw, 12, FRONT);
      for (let q = 0; q < fl - 1; q++) win(k, g, 0, 2 + q * FL + 13, 20, 27, r, { frame: PALE, shut: null }); win(k, g, 0, topOf(fl - 1) + 3, 12, 15, r, { frame: PALE, arch: true, round: true }); flowerBox(k, g, 0, 6, 22, r);
      homeDoor(k, f, (x - s * W * 0.02 - x) * -1 + s * W * 0.27, pick(r, DOOR), r, { hood: tile }); for (let q = 1; q < fl - 1; q++) win(k, f, s * W * 0.27, topOf(q) + 16, 13, 22, r, { frame: PALE, shut: sh });
      windows(k, face(x, -2, W, dd, BACK), 0, fl - 1, r, { pitch: 34, gap: 0, w: 14, h: 23, shut: sh, frame: PALE }); const o = face(x, -2, W, dd, s < 0 ? LEFT : RIGHT); windows(k, o, 0, fl - 1, r, { pitch: 36, gap: 0.1, w: 13, h: 23, frame: PALE }); win(k, o, 0, topOf(fl - 1) + 10, 13, 18, r, { frame: PALE });
      chimney(k, s * w * 0.36, -8, top - 16, 25);
    }
    gable(k, 0, -2, w - 6, dd, eave, top, tile, a); mt(M.metalPaint); k.box(0, dd / 2 - 1, 2.2, 2.2, 0, eave - 5, '#8a9096'); mt(M.woodPaint); for (let i = 0; i < 4; i++) k.box(0, dd / 2 + 2 + i * 2.6, 1.4, 2, 0, 20, PALE);
  },
  /** Four narrow homes side by side, fire walls between their roofs. */
  rowHomes(k, { w, d, fl, r }) {
    const n = 4, W = w / n, dd = d - 14, eave = topOf(fl - 1) + 8, top = topOf(fl) - 1; for (let i = 0; i < n; i++) {
      const x = -w / 2 + W * (i + 0.5), wall = HOME[(i * 2 + Math.floor(r() * 2)) % HOME.length], tile = TILES[Math.floor(r() * 3)], dc = pick(r, DOOR), y = i % 2 ? -3 : -1, f = face(x, y, W - 1, dd, FRONT), s = i % 2 ? -1 : 1; mt(M.plaster); k.box(x, y, W - 1, dd, 0, eave, wall, 0, shade(wall, 0.9)); mt(M.mudbrick); fb(k, f, 0, 0, W - 1, 12, 1, '#a8623f');
      gable(k, x, y, W - 3, dd, eave, top, tile, wall, { side: 0, over: 4, rows: 6 }); homeDoor(k, f, s * W * 0.24, dc, r, { hood: tile }); win(k, f, -s * W * 0.2, 17, 18, 24, r, { frame: PALE }); for (let q = 1; q < fl - 1; q++) for (const u of [-0.24, 0.24]) win(k, f, u * W, topOf(q) + 14, 13, 24, r, { frame: PALE, shut: null });
      dormer(k, x, y + dd / 2 - 8, eave, 24, 18, 18, shade(wall, 1.04), tile, r); windows(k, face(x, y, W - 1, dd, BACK), 0, fl - 1, r, { pitch: 26, gap: 0, w: 13, h: 23, frame: PALE }); if (r() < 0.8) flowerBox(k, f, -s * W * 0.2, 9, 20, r); mt(M.metalPaint); k.box(x + s * W * 0.42, y + dd / 2 + 5, 7, 7, 0, 14, pick(r, ['#3f6a44', '#2f5f8a', '#4a4e52'])); chimney(k, x + W * 0.3, y - 9, top - 14, 22);
    }
    for (let i = 0; i <= n; i++) { const x = -w / 2 + W * i + (i === 0 ? 1.2 : i === n ? -1.2 : 0), D = dd + 3; mt(M.mudbrick); k.box(x, -2, 2.8, D, 0, eave, '#a8623f'); const p = (q, v, z) => [x + q * 1.4, -2 + (v * D) / 2, z]; for (const q of [-1, 1]) k.tri(p(q, -1, eave), p(q, 1, eave), p(q, 0, top + 3), '#a8623f', [x, -2, eave + 5]); mt(M.concrete); for (const v of [-1, 1]) k.quad(p(-1.3, v, eave), p(1.3, v, eave), p(1.3, 0, top + 3.6), p(-1.3, 0, top + 3.6), '#cfc6b4', [x, -2, eave]); }
    for (const fi of [LEFT, RIGHT]) for (let q = 0; q < fl - 1; q++) win(k, face(0, -2, w, dd, fi), 0, 2 + q * FL + 17, 13, 23, r, { frame: PALE });
  },
  /** A home with a garden (yard): a wide tiled roof, a glazed garden room, a terrace. */
  gardenHome(k, { w, d, fl, r }) {
    const wall = pick(r, HOME), tile = pick(r, TILES), sh = pick(r, SHUTTER), W = w * 0.7, x = -(w - W) / 2 + 2, dd = d - 12, eave = topOf(fl - 1) + 12, top = topOf(fl) - 1, f = face(x, -2, W, dd, FRONT); mt(M.plaster); k.box(x, -2, W + 2, dd + 2, 0, 7, shade(wall, 0.68)); k.box(x, -2, W, dd, 0, eave, wall, 0, shade(wall, 0.9)); gable(k, x, -2, W, dd, eave, top, tile, wall);
    homeDoor(k, f, 0, pick(r, DOOR), r, { hood: tile }); for (const s of [-1, 1]) { win(k, f, s * W * 0.3, 15, 20, 25, r, { shut: sh, frame: PALE }); flowerBox(k, f, s * W * 0.3, 7, 24, r); dormer(k, x + s * W * 0.27, dd / 2 - 9, eave - 1, 23, 22, 20, wall, tile, r); } for (let s = 1; s < fl - 1; s++) windows(k, f, s, s + 1, r, { pitch: 34, gap: 0, shut: sh, w: 13, h: 23, frame: PALE });
    windows(k, face(x, -2, W, dd, BACK), 0, fl - 1, r, { pitch: 36, gap: 0, shut: sh, w: 14, h: 23, frame: PALE }); for (const fi of [LEFT, RIGHT]) { const g = face(x, -2, W, dd, fi); if (fi === LEFT) windows(k, g, 0, fl - 1, r, { pitch: 34, gap: 0, w: 14, h: 23, frame: PALE }); win(k, g, 0, topOf(fl - 1) + 11, 15, 19, r, { frame: PALE, arch: true, round: true }); }
    const gx = x + W / 2 + (w - W) / 2 - 3, gw = w - W - 6, gd = dd * 0.72; mt(M.concrete); k.box(gx, 0, gw, gd, 0, 9, '#b8b0a0'); mt(M.glass); k.box(gx, 0, gw - 2, gd - 2, 9, 34, '#7fa4b0'); mt(M.steel); for (let i = 0; i <= 3; i++) for (const s of [-1, 1]) k.box(gx - gw / 2 + 1 + ((gw - 2) * i) / 3, s * (gd / 2 - 0.6), 1.8, 1.8, 9, 34, PALE); for (let i = 0; i <= 4; i++) k.box(gx + gw / 2 - 0.6, -gd / 2 + 1 + ((gd - 2) * i) / 4, 1.8, 1.8, 9, 34, PALE); k.box(gx, 0, gw + 2, gd + 2, 42, 2.4, PALE); mt(M.glass); k.quad([gx - gw / 2, -gd / 2, 54], [gx - gw / 2, gd / 2, 54], [gx + gw / 2, gd / 2, 44.4], [gx + gw / 2, -gd / 2, 44.4], '#8fb4c0', [gx, 0, 20]);
    chimney(k, x - W * 0.32, -10, top - 18, 28);
  },

  // ---- shops and stores ----
  /** A supermarket: a long flat hall with a glass front, a high entrance with a basket for a sign, a canopy, a ramp behind. Its car park is YARDS.supermarket. */
  supermarket(k, { w, d, fl, r }) {
    const wall = pick(r, ['#e6e0d2', '#ddd5c2', '#e9e6de']), acc = pick(r, ACCENT), z = topOf(fl), bd = d - 26, y = -13; wing(k, 0, y, w, bd, fl, wall, { mat: M.concrete, para: 13, roof: '#9a978c', cap: acc }); const f = face(0, y, w, bd, FRONT), G = w * 0.43, ey = y + bd / 2;
    mt(M.metalPaint); for (const fi of ROUND) fq(k, face(0, y, w, bd, fi), -(fi < 2 ? bd : w) / 2, z - 6, (fi < 2 ? bd : w) / 2, z + 4, 0.7, acc);
    for (const s of [-1, 1]) { const u0 = s * 38, u1 = s * G, n = 9; mt(M.glass); fq(k, f, Math.min(u0, u1), 8, Math.max(u0, u1), 42, 0.8, null, DARKGLASS); mt(M.steel); for (let i = 0; i <= n; i++) fb(k, f, u0 + ((u1 - u0) * i) / n, 8, 1.8, 34, 1.8, '#c9cfd0'); fb(k, f, (u0 + u1) / 2, 41, Math.abs(u1 - u0) + 2, 2, 2, '#c9cfd0'); mt(M.none); for (let i = 0; i < n; i++) if (r() < 0.55) { const u = u0 + ((u1 - u0) * (i + 0.5)) / n; fq(k, f, u - 6, 14, u + 6, 32, 1.2, pick(r, ['#e8c23a', '#d8502c', '#f0e8d4', '#5a9a4a'])); fq(k, f, u - 4, 23, u + 4, 29, 1.5, pick(r, ['#f6f0e0', '#b8302a', '#e8a23a'])); } }
    mt(M.concrete); k.box(0, ey + 8, 84, 22, 0, z + 24, wall, 0, shade(wall, 0.92)); mt(M.metalPaint); k.box(0, ey + 8, 87, 25, z + 24, 3, acc); const e = face(0, ey + 8, 84, 22, FRONT); fq(k, e, -40, z - 14, 40, z + 22, 0.8, acc); basket(k, e, 0, z + 5, 22, '#fbf6ea', 1.4); // the entrance
    mt(M.none); fq(k, e, -28, 1, 28, 42, 0.5, '#20262a'); mt(M.glass); for (const s of [-1, 1]) fq(k, e, s * 15 - 12, 2, s * 15 + 12, 40, 0.9, null, ['#3a5460', '#3a5460', '#7fa0ac', '#6a8c98']); mt(M.steel); for (const u of [-28, -2, 2, 28]) fb(k, e, u, 1, 1.8, 41, 1.8, '#c9cfd0');
    mt(M.concreteFloor); for (const s of [-1, 1]) { const cw = w / 2 - 46, cx = s * (43 + cw / 2); k.box(cx, ey + 11, cw, 22, 44.5, 3.4, '#e8e4d8'); mt(M.metalPaint); k.box(cx, ey + 21.6, cw, 1.6, 43.4, 6, acc); mt(M.steel); for (let i = 0; i < 4; i++) k.cyl(cx + s * (cw * (i / 3.2 - 0.44)), ey + 19, 1.8, 0, 44.5, '#c9cfd0', 8); mt(M.concreteFloor); }
    board(k, f, -w * 0.33, z - 3, 76, 13, shade(acc, 0.8), r, 0.6); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = s * (w * 0.31 + i * 13), g = ey + 6; mt(M.woodPlank); k.box(x, g, 11, 9, 0, 8, '#9a7a50'); mt(M.none); for (let j = 0; j < 4; j++) k.blob(x - 3 + (j % 2) * 6, g - 2 + (j >> 1) * 4, 9.4, 2.6, 2.4, 2.2, pick(r, ['#c8502c', '#d89a30', '#7f9a3a', '#e0c060', '#a8432f']), r, 0.25, true); }
    const n = 4; for (let i = 0; i < n; i++) skylight(k, -w * 0.12 + i * w * 0.15, y - bd * 0.02, w * 0.1, bd * 0.42, z + 1.5); mt(M.metalPaint); for (const q of [0, 1]) { const x = -w * 0.3 + q * 62; k.box(x, y - bd * 0.28, 46, 24, z + 4, 20, '#b4babb'); mt(M.none); for (const s of [-1, 1]) k.disc(x + s * 11, y - bd * 0.28, z + 24.4, 8, '#2a2e30', 12); mt(M.steel); k.box(x, y - bd * 0.28, 48, 26, z + 1.5, 2.5, IRON); mt(M.metalPaint); } roofLife(k, w * 0.2, y - bd * 0.36, w * 0.5, bd * 0.2, z, r, 4, { modern: true });
    const b = face(0, y, w, bd, BACK); mt(M.concrete); fb(k, b, w * 0.24, 0, 104, 9, 13, '#a49e90'); for (const u of [0.16, 0.32]) gate(k, b, w * u, 34, 44, '#8f989a', { z: 9 }); mt(M.woodPaint); fq(k, b, -6, 2, 12, 42, 1, '#6a7276'); for (let i = 0; i < 3; i++) { mt(M.metalPaint); fb(k, b, -w * 0.2 - i * 26, 0, 20, 17, 13, ['#3f6a44', '#2f5f8a', '#4a4e52'][i], 1); fb(k, b, -w * 0.2 - i * 26, 17, 21, 2.4, 14, '#33383a', 0.6); }
    for (const fi of [LEFT, RIGHT]) { const g = face(0, y, w, bd, fi); mt(M.concrete); for (let u = -bd / 2 + 26; u < bd / 2 - 10; u += 44) fb(k, g, u, 0, 6, z - 6, 1.8, shade(wall, 0.9)); windows(k, g, 0, 1, r, { pitch: 44, gap: 0.2, w: 24, h: 10, z: 33, cross: false, sill: false, frame: '#c9cfd0' }); }
  },
  /** An old brick warehouse: a loading door on every storey under a hoist, arched windows, a platform. */
  store(k, { w, d, fl, r }) {
    const wall = pick(r, BRICK), tr = '#d8c8a8', z = topOf(fl), bd = d - 20, y = -8; wing(k, 0, y, w, bd, fl, wall, { mat: M.mudbrick, bands: 2, band: tr, para: 10, cap: tr, roof: '#8f887a' });
    for (const fi of ROUND) { const f = face(0, y, w, bd, fi), mid = fi === FRONT || fi === BACK; windows(k, f, fi === FRONT ? 1 : 0, fl, r, { arch: true, round: true, w: 15, h: 31, z: 12, pitch: 31, gap: 0, frame: tr, skip: (u) => mid && Math.abs(u) < 27 }); const n = Math.floor((f.len - 14) / 31), bay = (f.len - 14) / n; mt(M.mudbrick); for (let i = 0; i <= n; i += i + 2 > n && i < n ? 1 : 2) { const u = i === 0 ? 4 - f.len / 2 : i === n ? f.len / 2 - 4 : (i - n / 2) * bay; if (!mid || Math.abs(u) > 27) fb(k, f, u, 0, 6, z - 2, 2.6, shade(wall, 0.9)); } // the pillars stand between the windows
      mt(M.steel); for (let s = 1; s < fl; s++) for (let u = -f.len / 2 + 34; u < f.len / 2 - 20; u += 62) { const a = fp(f, u, topOf(s), 1.9); k.blob(a[0], a[1], a[2], 2.4, 2.4, 2.4, '#3a3a38', null, 0, true); } }
    for (const fi of [FRONT, BACK]) { const f = face(0, y, w, bd, fi); mt(M.mudbrick); fb(k, f, 0, 0, 46, z + 26, 4, shade(wall, 1.06)); const g = face(0, y, w, bd + 8, fi); for (let s = 0; s < fl; s++) { mt(M.sandstone); arch(k, g, 0, s ? topOf(s) + 2 : 2, 31, 48, 0.5, tr, true); mt(M.woodOld); arch(k, g, 0, s ? topOf(s) + 3 : 2, 25, 43, 0.9, pick(r, ['#4f6a48', '#5a4a34', '#3f5a64']), true); mt(M.none); fq(k, g, -0.6, topOf(s) + 3, 0.6, topOf(s) + 42, 1.3, '#1f1a16'); mt(M.steel); for (const q of [12, 31]) for (const e of [-1, 1]) fq(k, g, e * 6 - 5, topOf(s) + q, e * 6 + 5, topOf(s) + q + 1.6, 1.4, '#2a2a28'); if (s) { mt(M.concreteFloor); fb(k, g, 0, topOf(s) - 1, 32, 2.6, 7, tr); } }
      mt(M.sandstone); fb(k, f, 0, z + 26, 52, 4, 7, tr, -1); mt(M.steel); fb(k, g, 0, z + 17, 4, 5, 26, IRON); const p = fp(g, 0, 0, 22); k.box(p[0], p[1], 0.8, 0.8, topOf(1) + 14, z + 17 - topOf(1) - 14, '#2f2f2d'); k.box(p[0], p[1], 6, 6, z + 11, 6, '#3f4447'); if (fi === FRONT) { mt(M.woodPlank); k.box(p[0], p[1], 20, 16, topOf(1) - 4, 14, '#8a6a44'); mt(M.canvas); for (const s of [-1, 1]) k.box(p[0] + s * 5, p[1], 1, 17, topOf(1) - 4.4, 15, '#c8b88a'); } }
    mt(M.concrete); k.box(0, d / 2 - 9, w * 0.86, 18, 0, 9, '#a49e90'); mt(M.woodPlank); k.box(0, d / 2 - 0.6, w * 0.86, 1.8, 3, 5, '#5a4630'); const f = face(0, y, w, bd, FRONT); for (const s of [-1, 1]) for (const q of [0.22, 0.38]) gate(k, f, s * w * q, 30, 46, pick(r, ['#5f6a5a', '#6a5a48', '#55666c']), { z: 9, hazard: false });
    for (const [x, fn] of [[-0.12, PR.crate], [-0.16, PR.barrel], [0.13, PR.sacks]]) fn(raised(k, 9), w * x, d / 2 - 8, r); mt(M.mudbrick); k.box(-w * 0.32, y - bd * 0.2, 40, 34, z + 1.5, 26, wall); mt(M.concrete); k.box(-w * 0.32, y - bd * 0.2, 44, 38, z + 27.5, 3, tr); roofLife(k, -w * 0.05, y - bd * 0.22, w * 0.3, bd * 0.4, z, r, 2); vent(k, -w * 0.12, y + bd * 0.2, z + 1.5, r);
  },
  /** Two round halls of corrugated sheet side by side. */
  tinStore(k, { w, d, fl, r }) {
    const H = topOf(fl) - 1, W = w / 2 - 2, n = 12, D = d - 22, c0 = pick(r, SHEET), at = (t) => { const a = Math.PI * t; return [-Math.cos(a) * (W / 2), 6 + (H - 6) * Math.pow(Math.sin(a), 0.82)]; };
    for (const s of [-1, 1]) {
      const x = (s * w) / 4, col = s < 0 ? c0 : shade(c0, 0.92), ref = [x, -4, 0]; mt(M.concrete); k.box(x, -4, W, D, 0, 6, '#a49e90'); mt(M.corrugated); const m = 7; for (let i = 0; i < n; i++) { const [a, za] = at(i / n), [b, zb] = at((i + 1) / n); for (let j = 0; j < m; j++) { const y0 = -4 - D / 2 + (D * j) / m, y1 = y0 + D / m, rust = r() < 0.12, c = rust ? pick(r, ['#8f6242', '#a07048']) : shade(col, 0.92 + r() * 0.14); mt(rust ? M.rust : M.corrugated); k.quad([x + a, y0, za], [x + b, y0, zb], [x + b, y1, zb], [x + a, y1, za], c, ref); } }
      mt(M.steel); for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) { const [a, za] = at(i / n), [b, zb] = at((i + 1) / n), y = -4 - D / 2 + (D * j) / m, q = 1.012; k.quad([x + a * q, y - 1.1, za + 0.7], [x + b * q, y - 1.1, zb + 0.7], [x + b * q, y + 1.1, zb + 0.7], [x + a * q, y + 1.1, za + 0.7], shade(col, 0.7), ref); }
      for (const e of [-1, 1]) { const y = -4 + e * (D / 2 - 1.5), pts = [[x, y, 6]]; for (let i = 0; i <= n; i++) { const [a, za] = at(i / n); pts.push([x + a, y, za]); } mt(M.corrugated); k.fan(pts, shade(col, 0.84), [x, -4, 20]); }
      const f = face(x, -4, W, D - 3, FRONT), b = face(x, -4, W, D - 3, BACK); mt(M.woodOld); const gc = pick(r, ['#4f6a58', '#7a4a34', '#4a6070']); for (const q of [-1, 1]) { fb(k, f, q * 11.5, 1, 22, 40, 1.8, gc); mt(M.steel); fb(k, f, q * 11.5, 20, 22, 2, 2.6, shade(gc, 0.7)); fb(k, f, q * 3, 18, 1.6, 7, 3.2, '#c9cfd0'); mt(M.woodOld); } mt(M.steel); fb(k, f, 0, 41, 50, 2.6, 3.4, IRON); panes(k, b, 0, 18, 26, 16, 4, 2, r); mt(M.none); const p = fp(f, 0, 48, 4); k.blob(p[0], p[1], p[2], 2.2, 2.2, 1.8, '#ffe2a0', null, 0, true);
      mt(M.steel); for (const q of [-0.28, 0.1]) { k.frustum(x, -4 + D * q, H - 1, 3.4, 3.4, 7, '#8a9094', 10); k.frustum(x, -4 + D * q, H + 6, 5.4, 2, 3.4, '#6f7678', 10); }
    }
    PR.oilDrums(k, 0, d / 2 - 12, r); PR.palletStack(k, w * 0.43, d / 2 - 9, 0.1, r); PR.crate(k, -w * 0.44, d / 2 - 9, r);
  },
  /** A modern warehouse: smooth panels, a row of docks for trucks, a glass corner for the office. Its apron is YARDS.logistics. */
  logistics(k, { w, d, fl, r }) {
    const wall = pick(r, ['#d6d8d4', '#c9ccc8', '#dcd8cc']), acc = pick(r, ACCENT), z = topOf(fl), bd = d - 12, y = -6; wing(k, 0, y, w, bd, fl, wall, { mat: M.metalPaint, para: 6, roof: '#a9a99f', cap: acc }); for (const fi of ROUND) { const f = face(0, y, w, bd, fi); ribs(k, f, 8, z - 15, shade(wall, 0.93), 21, (u) => fi === FRONT && u < -f.len / 2 + 78); mt(M.metalPaint); fq(k, f, -f.len / 2, z - 30, f.len / 2, z - 14, 1.3, acc); fq(k, f, -f.len / 2, z - 36, f.len / 2, z - 33, 1.3, shade(acc, 0.7)); }
    const f = face(0, y, w, bd, FRONT), n = 7, x0 = -w / 2 + 28, x1 = w / 2 - 92, B = (x1 - x0) / (n - 1); for (let i = 0; i < n; i++) { const u = -(x0 + B * i), up = r() < 0.3; mt(M.rubber); fb(k, f, u, 8, 40, 50, 5, '#22241f'); if (up) { mt(M.none); fq(k, f, u - 16, 12, u + 16, 50, 5.3, '#14171a'); mt(M.woodPlank); fb(k, f, u - 5, 12, 13, 14, 0.6, '#a07c4c', 5.2); } else { mt(M.corrugated); fq(k, f, u - 16, 12, u + 16, 50, 5.3, '#c4cacb'); mt(M.none); for (let q = 20; q < 49; q += 8) fq(k, f, u - 16, q, u + 16, q + 0.9, 5.5, '#8f989a'); }
      mt(M.steel); fb(k, f, u, 8, 34, 2.6, 9, '#6a7276'); mt(M.rubber); for (const s of [-1, 1]) fb(k, f, u + s * 13, 0, 5, 9, 8, '#1c1d1b'); mt(M.none); for (const s of [-1, 1]) fq(k, f, u + s * 23 - 1.4, 2, u + s * 23 + 1.4, 34, 1.5, '#e0b02e'); fq(k, f, u - 3.6, 61, u + 3.6, 68, 1.5, '#f4f1e8'); } mt(M.metalPaint); fb(k, f, -(x0 + x1) / 2, 72, x1 - x0 + 44, 2.6, 17, shade(acc, 0.85));
    const ox = w / 2 - 34; mt(M.concrete); k.box(ox, y + 5, 72, bd + 6, 0, z + 5, '#e6e2d6'); const o = face(ox, y + 5, 72, bd + 6, FRONT), s = face(ox, y + 5, 72, bd + 6, RIGHT); for (let q = 0; q < fl; q++) { const a = q ? topOf(q) + 9 : 6; mt(M.glass); fq(k, o, -31, a, 31, a + 36, 0.8, null, DARKGLASS); fq(k, s, -s.len / 2 + 6, a + 5, s.len / 2 - 6, a + 32, 0.8, null, DARKGLASS); mt(M.steel); for (let i = 0; i <= 4; i++) fb(k, o, -31 + i * 15.5, a, 1.6, 36, 1.6, '#cfd4d4'); for (let i = 0; i <= 12; i++) fb(k, s, -s.len / 2 + 6 + (i * (s.len - 12)) / 12, a + 5, 1.6, 27, 1.6, '#cfd4d4'); } mt(M.concreteFloor); fb(k, o, 0, 46, 44, 3, 14, acc);
    for (let i = 0; i < 5; i++) for (const q of [-0.27, 0.12]) skylight(k, -w * 0.4 + i * w * 0.155, y + bd * q, w * 0.1, 20, z + 1.5); mt(M.metalPaint); k.box(ox, y - bd * 0.28, 40, 26, z + 5, 17, '#b4babb'); vent(k, ox - 12, y + bd * 0.02, z + 5, r); const b = face(0, y, w, bd, BACK); for (const u of [-0.3, 0.1]) gate(k, b, u * w, 50, 56, '#8f989a'); mt(M.woodPaint); fq(k, b, w * 0.3, 2, w * 0.3 + 16, 42, 1.4, acc);
  },

  // ---- factories ----
  /** An old brick factory under a saw-tooth roof: high windows, a chimney, a tower for the tank. */
  sawHall(k, { w, d, fl, r }) {
    const wall = pick(r, BRICK), tr = '#d8c8a8', z = topOf(fl), e = z - 30, bd = d - 12, y = -6, T = 62, n = 5, W = w - T, x0 = -w / 2 + T, step = W / n; mt(M.mudbrick); k.box(T / 2, y, W, bd, 0, e, wall, 0, shade(wall, 0.86)); mt(M.concrete); k.box(T / 2, y, W + 2, bd + 2, 0, 8, '#8f887a'); mt(M.sandstone); k.box(T / 2, y, W + 3, bd + 3, e - 5, 5, tr);
    for (let i = 0; i < n; i++) { // the teeth: glass towards the left, the slope towards the right
      const a = x0 + i * step, b = a + step, Y = bd / 2, ref = [(a + b) / 2, y, e - 20]; mt(M.steel); k.box(a + 1, y, 2.4, bd, e, 28, '#6a7276'); mt(M.glass); const m = 12; for (let j = 0; j < m; j++) { const y0 = y - Y + 3 + ((bd - 6) * j) / m, y1 = y0 + (bd - 6) / m - 1.8; k.quad([a - 0.6, y0, e + 3], [a - 0.6, y1, e + 3], [a - 0.6, y1, e + 25], [a - 0.6, y0, e + 25], r() < 0.1 ? '#a8c0c0' : '#4f7482', [a + 5, y, e + 12]); }
      mt(M.corrugated); const N = 4; for (let j = 0; j < N; j++) { const p = (t) => [a + 1 + (step - 1) * t, e + 29 - 28 * t], [u0, v0] = p(j / N), [u1, v1] = p((j + 1) / N); k.quad([u0, y - Y - 2, v0], [u0, y + Y + 2, v0], [u1, y + Y + 2, v1], [u1, y - Y - 2, v1], shade('#8a8f8c', j % 2 ? 0.95 : 1.05), ref); } mt(M.mudbrick); for (const s of [-1, 1]) k.tri([a, y + s * Y, e], [b, y + s * Y, e], [a, y + s * Y, e + 28], wall, ref);
    }
    const f = face(T / 2, y, W, bd, FRONT), g = face(T / 2, y, W, bd, BACK), R = face(T / 2, y, W, bd, RIGHT), bays = (q, skip = -1) => { const m = Math.round(q.len / 56), B = q.len / m; for (let i = 0; i <= m; i++) { mt(M.mudbrick); fb(k, q, -q.len / 2 + i * B, 0, 9, e - 5, 3.4, shade(wall, 1.05)); } for (let i = 0; i < m; i++) if (i !== skip) { const u = -q.len / 2 + (i + 0.5) * B; panes(k, q, u, 20, B - 18, e - 38, 5, 5, r); mt(M.sandstone); fb(k, q, u, 15, B - 12, 3, 3, tr); fb(k, q, u, e - 16, B - 12, 4, 2, tr); } }; bays(f, 2); bays(g); bays(R); gate(k, f, 0, 42, 60, '#5f6a5a'); // the gate stands in the middle bay
    const tx = -w / 2 + T / 2; mt(M.mudbrick); k.box(tx, y + bd / 2 - T / 2, T, T, 0, z, shade(wall, 1.04), 0, shade(wall, 0.9)); mt(M.sandstone); for (const q of [topOf(1) - 2, z - 5]) k.box(tx, y + bd / 2 - T / 2, T + 3, T + 3, q, 4, tr); for (const fi of [FRONT, LEFT, BACK]) { const q = face(tx, y + bd / 2 - T / 2, T, T, fi); for (let s = 0; s < fl; s++) if (fi !== FRONT || s) for (const u of [-14, 14]) win(k, q, u, topOf(s) + 12, 15, 32, r, { arch: true, round: true, frame: tr }); } const df = face(tx, y + bd / 2 - T / 2, T, T, FRONT); mt(M.sandstone); arch(k, df, 0, 0, 30, 50, 0.6, tr, true); mt(M.woodOld); arch(k, df, 0, 2, 23, 44, 1, '#4f5a48', true);
    mt(M.concrete); k.box(tx, y + bd / 2 - T / 2, T - 4, T - 4, z, 1, '#a49e90'); for (const s of [-1, 1]) { k.box(tx + s * (T / 2 - 2), y + bd / 2 - T / 2, 4, T, z, 6, tr); k.box(tx, y + bd / 2 - T / 2 + s * (T / 2 - 2), T, 4, z, 6, tr); } mt(M.mudbrick); k.box(tx, y - T / 2 + 2, T - 6, bd - T - 4, 0, topOf(1), shade(wall, 0.96)); mt(M.concreteFloor); k.box(tx, y - T / 2 + 2, T - 3, bd - T - 1, topOf(1), 3, '#a49e90'); windows(k, face(tx, y - T / 2 + 2, T - 6, bd - T - 4, LEFT), 0, 1, r, { arch: true, round: true, w: 17, h: 30, z: 12, pitch: 34, gap: 0, frame: tr });
    stack(k, tx, -d * 0.24, 13, 214, pick(r, BRICK)); mt(M.metalPaint); pipe(k, tx, -d * 0.24, x0 + 8, -d * 0.24, 84, 5, '#7a7f80'); PR.palletStack(k, w * 0.4, d / 2 - 8, 0, r); PR.barrel(k, w * 0.29, d / 2 - 8, r);
  },
  /** A modern factory of sheet metal: a low pitched roof with strips of light, two gates, an office of two storeys, two silos. */
  factory(k, { w, d, fl, r }) {
    const col = pick(r, SHEET), acc = pick(r, ACCENT), z = topOf(fl), S = 62, O = 92, W = w - S, x = -S / 2, bd = d - 8, y = -4, e = z - 24, rd = z - 3; mt(M.concrete); k.box(x, y, W + 2, bd + 2, 0, 16, '#a49e90'); mt(M.metalPaint); k.box(x, y, W, bd, 16, e - 16, col, 0, shade(col, 0.92));
    gable(k, x, y, W, bd, e, rd, '#8f9698', col, { mat: M.corrugated, wallMat: M.metalPaint, over: 4, side: 2, rows: 5, trim: acc }); const sl = (v) => e + (rd - e) * (1 - Math.abs(v) / (bd / 2)); mt(M.glass); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const a = x - W / 2 + 26 + (i * (W - 52)) / 5, p = (q, v) => [a + q * 9, y + s * v, sl(v) + 1.2]; k.quad(p(-1, bd * 0.12), p(1, bd * 0.12), p(1, bd * 0.42), p(-1, bd * 0.42), '#a9c4ca', [a, y, e - 40]); }
    mt(M.steel); for (let i = 0; i < 4; i++) { const a = x - W * 0.36 + i * W * 0.24; k.box(a, y, 30, 17, rd - 3, 10, '#7f8789'); k.box(a, y, 34, 22, rd + 7, 2.4, '#5f676a'); }
    for (const fi of ROUND) { const f = face(x, y, W, bd, fi); if (fi !== RIGHT) ribs(k, f, 16, e - 2, shade(col, 0.9), 13); mt(M.metalPaint); fq(k, f, -f.len / 2, e - 9, f.len / 2, e, 1.4, acc); if (fi === BACK || fi === LEFT) for (let i = 0, m = Math.floor(f.len / 58); i < m; i++) panes(k, face(x, y, W + 2.4, bd + 2.4, fi), (i + 0.5 - m / 2) * 56, e - 34, 44, 18, 4, 1, r, '#c9cfd0'); }
    const ox = x - W / 2 + O / 2, od = bd * 0.42, oy = y + bd / 2 - od / 2 + 7; wing(k, ox, oy, O, od, fl, '#e6e0d2', { mat: M.concrete, para: 7, cap: acc, roof: '#a9a69a' }); for (const fi of [FRONT, LEFT]) { const f = face(ox, oy, O, od, fi); for (let s = 0; s < fl; s++) { const a = topOf(s) + 13; mt(M.glass); fq(k, f, -f.len / 2 + 6, a, f.len / 2 - 6, a + 25, 0.8, null, DARKGLASS); mt(M.steel); const m = Math.round(f.len / 15); for (let i = 0; i <= m; i++) fb(k, f, -f.len / 2 + 6 + (i * (f.len - 12)) / m, a, 1.6, 25, 1.6, '#cfd4d4'); } if (fi === FRONT) { mt(M.none); fq(k, f, -14, 2, 14, 42, 1.8, '#20262a'); mt(M.glass); fq(k, f, -11, 3, 11, 39, 2.2, null, ['#3a5460', '#3a5460', '#7fa0ac', '#6a8c98']); mt(M.concreteFloor); fb(k, f, 0, 44, 42, 3, 13, acc); } }
    const f = face(x, y, W, bd, FRONT); for (const q of [0.02, 0.32]) gate(k, f, -q * W, 62, 70, pick(r, ['#c8a23a', '#8f989a', '#5f7a86'])); panes(k, face(x, y, W + 2.4, bd + 2.4, FRONT), -W * 0.17, e - 30, 30, 16, 3, 1, r, '#c9cfd0'); mt(M.metalPaint); const lg = face(ox, oy, O, od, FRONT); fb(k, lg, O * 0.3, topOf(fl) - 12, 22, 22, 2, acc, 0.4); mt(M.none); for (let i = 0; i < 3; i++) fq(k, lg, O * 0.3 - 7 + i * 5, topOf(fl) - 8, O * 0.3 - 4 + i * 5, topOf(fl) - 2 + i * 4, 2.8, '#f6f0e0');
    for (const s of [-1, 1]) silo(k, w / 2 - S / 2 + 3, s * d * 0.22, 23, 150, s < 0 ? '#c4c8c4' : '#b8bdb9'); mt(M.steel); pipe(k, w / 2 - S / 2 + 3, -d * 0.22, w / 2 - S / 2 + 3, d * 0.22, 152, 3.4, '#8a9094'); pipe(k, w / 2 - S / 2 + 3, 0, x + W / 2 - 12, 0, 152, 3.4, '#8a9094'); k.frustum(x + W / 2 - 12, 0, z - 18, 3.4, 3.4, 172 - z, '#8a9094', 8); mt(M.concreteFloor); k.box(w / 2 - S / 2 + 2, 0, S - 4, d - 14, 0, 3, '#a8a296'); PR.palletStack(k, w / 2 - S / 2 + 2, d / 2 - 16, 0.2, r); PR.oilDrums(k, w / 2 - S / 2, 2, r);
  },
  /** A foundry: a high hall with a raised roof light, low side bays, two banded chimneys, a furnace with its pipes, heaps of ore. */
  foundry(k, { w, d, fl, r }) {
    const rust = pick(r, ['#7a6a5c', '#6f7270', '#80705c']), brick = pick(r, BRICK), z = topOf(fl), hw = w * 0.5, hx = -w * 0.06, hd = d * 0.82, y = -d * 0.06, e = z - 40; mt(M.concrete); k.box(0, 0, w, d, 0, 2, '#8a8478'); mt(M.mudbrick); k.box(hx, y, hw, hd, 0, 34, brick, 0, shade(brick, 0.82)); mt(M.corrugated); k.box(hx, y, hw - 2, hd - 2, 34, e - 34, rust);
    gable(k, hx, y, hw - 2, hd - 2, e, z - 16, '#6a6e6c', rust, { turn: true, mat: M.corrugated, wallMat: M.corrugated, over: 5, side: 3, rows: 4, trim: IRON }); mt(M.steel); k.box(hx, y, 46, hd - 34, z - 24, 21, '#5f6466'); for (const s of [-1, 1]) { const f = face(hx, y, 46, hd - 34, s > 0 ? RIGHT : LEFT); panes(k, f, 0, z - 17, hd - 44, 12, 14, 1, r); } mt(M.concreteFloor); k.box(hx, y, 52, hd - 28, z - 3, 3, '#7a7e7c');
    for (const fi of ROUND) { const f = face(hx, y, hw, hd, fi); ribs(k, f, 36, e - 3, shade(rust, 0.86), 15); mt(M.steel); fb(k, f, 0, e - 4, f.len, 4, 2, IRON); if (fi === FRONT || fi === BACK) { panes(k, face(hx, y, hw + 2.4, hd + 2.4, fi), 0, 84, hw * 0.6, 38, 8, 3, r); gate(k, f, 0, 66, 72, '#6a5a3a', { frame: '#8a8478' }); } }
    for (const s of [-1, 1]) { const sw = w * 0.2, sx = s < 0 ? -w / 2 + sw / 2 : hx + hw / 2 + sw / 2, sd = s < 0 ? hd * 0.94 : hd * 0.5, sy = s < 0 ? y : y - hd * 0.22; mt(M.mudbrick); k.box(sx, sy, sw, sd, 0, topOf(1), brick, 0, shade(brick, 0.84)); mt(M.corrugated); const a = sx - (s * sw) / 2, b = sx + s * (sw / 2 + 3); k.quad([a, sy - sd / 2 - 2, topOf(1) + 22], [a, sy + sd / 2 + 2, topOf(1) + 22], [b, sy + sd / 2 + 2, topOf(1)], [b, sy - sd / 2 - 2, topOf(1)], '#7a7e7c', [sx, sy, 20]); mt(M.mudbrick); for (const q of [-1, 1]) k.tri([a, sy + (q * sd) / 2, topOf(1)], [sx + (s * sw) / 2, sy + (q * sd) / 2, topOf(1)], [a, sy + (q * sd) / 2, topOf(1) + 21], brick, [sx, sy, topOf(1)]);
      const f = face(sx, sy, sw, sd, s < 0 ? LEFT : RIGHT), m = Math.floor(sd / 48); for (let i = 0; i < m; i++) { panes(k, f, ((i + 0.5) / m - 0.5) * (sd - 8), 16, 30, 30, 4, 4, r); mt(M.mudbrick); fb(k, f, (i / m - 0.5) * (sd - 8), 0, 7, topOf(1) - 2, 3, shade(brick, 1.08)); } const g = face(sx, sy, sw, sd, FRONT); if (s < 0) gate(k, g, 0, 38, 46, '#6f7a70'); }
    const fx = w * 0.36, fy = d * 0.2; mt(M.steel); k.box(fx, fy, 78, 78, 0, 8, '#8a8478'); k.frustum(fx, fy, 8, 27, 31, 40, '#5a4a40', 16, { cap: false }); mt(M.rust); k.frustum(fx, fy, 48, 31, 20, 74, '#7a5a44', 16, { c1: '#6a5244', cap: false }); mt(M.steel); k.frustum(fx, fy, 122, 20, 11, 20, '#5f6466', 16); for (const q of [48, 86, 120]) { k.frustum(fx, fy, q, q === 48 ? 38 : q === 86 ? 33 : 29, q === 48 ? 38 : q === 86 ? 33 : 29, 2, '#4a4f52', 16); const R = q === 48 ? 37 : q === 86 ? 32 : 28; for (let i = 0; i < 16; i++) k.box(fx + Math.cos(i * 0.3927) * R, fy + Math.sin(i * 0.3927) * R, 1, 1, q + 2, 11, '#c8a23a'); k.frustum(fx, fy, q + 12, R + 0.5, R + 0.5, 1.2, '#c8a23a', 16, { cap: false }); }
    mt(M.none); for (const a of [0.9, 1.57, 2.24]) k.box(fx + Math.cos(a) * 28.6, fy + Math.sin(a) * 28.6, 1.6, 9, 13, 12, '#f0903a', a); mt(M.steel); k.frustum(fx, fy, 142, 6, 6, 30, '#6a7072', 10); pipe(k, fx, fy, fx - 2, -d * 0.36, 168, 6, '#6a7072'); k.frustum(fx - 2, -d * 0.36, topOf(1), 6, 6, 114, '#6a7072', 10); pipe(k, fx - 26, fy + 6, hx + hw / 2 - 2, fy + 6, 100, 5, '#7a7f80'); pipe(k, fx - 26, fy - 12, hx + hw / 2 - 2, fy - 12, 74, 4, '#8a6a4a');
    stack(k, -w * 0.4, -d * 0.4, 15, 262, '#b8aa98', { mat: M.concrete, bands: true }); stack(k, w * 0.22, -d * 0.42, 15, 240, '#b8aa98', { mat: M.concrete, bands: true });
    for (const [x, c] of [[-0.41, '#4a3a34'], [-0.27, '#6a4634']]) { mt(M.sand); k.frustum(x * w, d * 0.45, 2, 19, 3, 20, c, 9, { sy: 0.75, c1: shade(c, 1.2) }); mt(M.rock); for (let i = 0; i < 6; i++) k.blob(x * w + (r() - 0.5) * 34, d * 0.45 + (r() - 0.5) * 24, 3.4, 3, 3, 2.4, shade(c, 1.1), r, 0.5, true); } PR.oilDrums(k, w * 0.1, d * 0.46, r);
  },
};
/** The kit with its floor lifted by dz (things on a platform). */
function raised(k, dz) {
  const p = (a) => [a[0], a[1], a[2] + dz, a[3] || 0]; return { ...k, S: k.S, tri: (a, b, c, col, ref, cols) => k.tri(p(a), p(b), p(c), col, ref && p(ref), cols), quad: (a, b, c, d, col, ref, cols) => k.quad(p(a), p(b), p(c), p(d), col, ref && p(ref), cols), fan: (pts, col, ref) => k.fan(pts.map(p), col, ref && p(ref)), box: (x, y, L, W, z, ...q) => k.box(x, y, L, W, z + dz, ...q), obox: (m, ...q) => k.obox(p(m), ...q), frustum: (x, y, z, ...q) => k.frustum(x, y, z + dz, ...q), blob: (x, y, z, ...q) => k.blob(x, y, z + dz, ...q), disc: (x, y, z, ...q) => k.disc(x, y, z + dz, ...q), cyl: (x, y, R, z, ...q) => k.cyl(x, y, R, z + dz, ...q) };
}

// ---- yards and small things: drawn like PIECES (plaza-models.js), round the middle of the item ----
const ASPHALT = '#5b5a55', LINE = '#e9e4d4', Z = 1.15, flat = (k, x0, y0, x1, y1, z, col) => k.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], col, [(x0 + x1) / 2, (y0 + y1) / 2, -99]);
/** Tarmac over a rectangle (field units), with cracks and patches. */
function tarmac(k, x0, y0, x1, y1, r) {
  mt(M.concrete); k.box(((x0 + x1) / 2) * F, ((y0 + y1) / 2) * F, (x1 - x0) * F, (y1 - y0) * F, 0, Z, ASPHALT); const n = Math.round(((x1 - x0) * (y1 - y0)) / 16000);
  for (let i = 0; i < n; i++) { const w = 14 + r() * 40, h = 10 + r() * 22, x = x0 + 8 + r() * (x1 - x0 - w - 16), y = y0 + 8 + r() * (y1 - y0 - h - 16); flat(k, x * F, y * F, (x + w) * F, (y + h) * F, Z + 0.12, shade(ASPHALT, 0.86 + r() * 0.24)); }
}
/** The lines of the bays: every car of the row in map-assets.js stands in one. */
function bays(k, list) {
  mt(M.none); for (const [a, x, y] of list) { if (a !== 'car' && a !== 'trolleys') continue; for (const s of [-1, 1]) flat(k, (x + (s * BAY.w) / 2 - 1) * F, (y - BAY.d / 2) * F, (x + (s * BAY.w) / 2 + 1) * F, (y + BAY.d / 2) * F, Z + 0.35, LINE); }
}
/** An arrow on the ground, half length s. dir: along y (-1, 1); 0: along x, to = 1 right, -1 left. */
const arrow = (k, x, y, s, dir, to = 1) => {
  mt(M.none); const X = x * F, Y = y * F, h = Z + 0.35, up = [X, Y, -99]; flat(k, X - (dir ? 1.6 : s), Y - (dir ? s : 1.6), X + (dir ? 1.6 : s), Y + (dir ? s : 1.6), h, LINE);
  if (dir) k.tri([X - 5, Y + dir * s, h], [X + 5, Y + dir * s, h], [X, Y + dir * (s + 9), h], LINE, up); else k.tri([X + to * s, Y - 5, h], [X + to * s, Y + 5, h], [X + to * (s + 9), Y, h], LINE, up);
};
const kerb = (k, x0, y0, x1, y1, r, green = true) => { mt(M.concrete); k.box(((x0 + x1) / 2) * F, ((y0 + y1) / 2) * F, (x1 - x0) * F, (y1 - y0) * F, 0, 4, '#b4b0a4'); if (!green) return; mt(M.leaf); k.box(((x0 + x1) / 2) * F, ((y0 + y1) / 2) * F, (x1 - x0) * F - 3, (y1 - y0) * F - 3, 4, 0.8, '#7a8a48'); for (let i = 0; i < ((x1 - x0) * (y1 - y0)) / 420; i++) MOD.grass(k, (x0 + 4 + r() * (x1 - x0 - 8)) * F, (y0 + 3 + r() * (y1 - y0 - 6)) * F, r, 4, 9); };

export const YARDS = {
  /** The car park of the supermarket. */
  supermarketYard(k, r) {
    tarmac(k, -250, 0, 250, 300, r); mt(M.concreteFloor); k.box(0, 0, 496 * F, 64 * F, 0, 2.6, '#b9b09c'); bays(k, ASSETS.supermarket.with); mt(M.none); for (let i = 0; i < 7; i++) flat(k, (-33 + i * 10) * F, 42 * F, (-27 + i * 10) * F, 112 * F, Z + 0.35, LINE); // the crossing in front of the doors
    for (const s of [-1, 1]) { kerb(k, s < 0 ? -250 : 66, 286, s < 0 ? -66 : 250, 300, r); arrow(k, s * 150, 162, 14, 0, s); arrow(k, s * 28, 246, 13, s); }
  },
  /** A car park of its own: two rows with a lane between. */
  parking(k, r) { tarmac(k, -150, -150, 150, 150, r); bays(k, ASSETS.parking.with); for (const s of [-1, 1]) { kerb(k, -150, s < 0 ? -150 : 142, 150, s < 0 ? -142 : 150, r); arrow(k, s * 60, s * 24, 15, 0, s); } },
  /** The garden: lawn, a path to the gate, a terrace, a fence at the way. */
  gardenHomeYard(k, r) {
    mt(M.leaf); k.box(0, 43 * F, 198 * F, 112 * F, 0, 0.9, '#7d9048'); // a little way under the house, so that no sand shows between them
    for (let i = 0; i < 34; i++) MOD.grass(k, (r() - 0.5) * 184 * F, (8 + r() * 82) * F, r, 3, 5); mt(M.paving); for (let i = 0; i < 6; i++) k.box((-29 + (r() - 0.5) * 3) * F, (10 + i * 16) * F, 20 * F, 13 * F, 0, 1.8, shade('#c4b592', 0.92 + r() * 0.14)); k.box(68 * F, 20 * F, 56 * F, 34 * F, 0, 1.6, '#c9bb9a');
    mt(M.woodPlank); k.cyl(68 * F, 20 * F, 1.4, 1.6, 12, '#6b4a2e'); k.cyl(68 * F, 20 * F, 9, 13, 1.4, '#a8784c', 12); mt(M.steel); k.cyl(68 * F, 20 * F, 0.8, 14, 26, '#c9cfd0', 6); mt(M.cloth); k.frustum(68 * F, 20 * F, 36, 21, 1, 8, pick(r, ['#c8583c', '#3f7f8a', '#d8a848']), 10); mt(M.woodPlank); for (const s of [-1, 1]) { k.box((68 + s * 17) * F, 20 * F, 8, 8, 6, 1.4, '#8a6242'); k.box((68 + s * 21) * F, 20 * F, 1.4, 8, 7, 9, '#8a6242'); for (const q of [-3, 3]) k.box((68 + s * 17) * F + q, 20 * F, 1.2, 7, 1, 5, '#6b4a2e'); } MOD.flowers(k, -78 * F, 18 * F, r, 10, 12);
  },
  /** The apron of the warehouse: lanes for the trucks up to the docks. */
  logisticsYard(k, r) { tarmac(k, -250, 80, 250, 200, r); mt(M.none); for (let i = 0; i < 8; i++) { const x = -249 + 16 + i * 49; flat(k, (x - 1.2) * F, 102 * F, (x + 1.2) * F, 176 * F, Z + 0.35, '#e0b02e'); } flat(k, -244 * F, 190 * F, 244 * F, 192.4 * F, Z + 0.35, LINE); },
  /** Shopping trolleys, pushed into each other under a small roof. */
  trolleys(k, r) {
    const acc = pick(r, ACCENT); mt(M.steel); for (const s of [-1, 1]) for (const q of [-1, 1]) k.box(s * 24, q * 11, 1.8, 1.8, 0, 36 + q * 3, '#8a9094'); mt(M.glass); k.quad([-28, -14, 34], [28, -14, 34], [28, 14, 40], [-28, 14, 40], '#a9c4ca', [0, 0, 0]); k.quad([-28, -14, 33.4], [28, -14, 33.4], [28, 14, 39.4], [-28, 14, 39.4], '#8fa8b0', [0, 0, 90]); mt(M.metalPaint); k.box(0, 14, 56, 1.6, 36, 5, acc);
    for (const v of [-5.4, 5.4]) for (let i = 0; i < 6; i++) { const x = -19 + i * 6.4; mt(M.steel); for (const s of [-1, 1]) { k.quad([x, v + s * 4, 11], [x + 15, v + s * 3.2, 13], [x + 15, v + s * 3.6, 21], [x, v + s * 4.4, 23], '#aeb6b8', [x + 7, v, 17]); k.box(x + 7, v + s * 3.4, 12, 0.8, 4, 0.8, '#8a9094'); } k.quad([x, v - 4, 11], [x, v + 4, 11], [x + 15, v + 3.2, 13], [x + 15, v - 3.2, 13], '#8a9094', [x, v, 40]); k.box(x - 1, v, 1.4, 9, 23, 1.4, acc); mt(M.rubber); for (const s of [-1, 1]) k.box(x + 1, v + s * 3.4, 2.4, 1, 0.4, 3, '#22221f'); }
  },
};
