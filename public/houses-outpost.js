// houses-outpost.js - a house of the scenery style "Outpost" (docs/packages/stil-aussenposten.md): a far-future desert settlement of faceted ceramic shells, stacked and
// cantilevered decks, cooling fins, geodesic domes, tensile sails and dark struts. Same contract as houses-2050.js: build into the kit k, centred on the house, on the
// footprint and storeys of the simulation; the top deck lies at 2 + fl * H and the places of the emplacements and the garrison stay free. Looks only, all from c.seed.
import { noteDoor } from './house-door.js';
import { shade, mixc, rng, pick, mt } from './world-kit.js';
import { M } from './world-mats.js';
import { Q } from './sim.js';
import { topBox, roofSpot, garrisonSpot } from './house-up.js';
import { MAP } from './map-theme.js';
import { mkFace, fp } from './world-house.js';
import { tube, lathe, flat, dome, moved } from './smooth-kit.js';
import { buildZone } from './houses-outpost-zones.js';

/** The palette (the same keys as P2050, so rubble and plates read it too). */
export const P_OUTPOST = {
  walls: ['#e6dbc2', '#cfb489', '#c4b8a6', '#ece4d2', '#bfa276'], accent: ['#b06a3c', '#3f6a72', '#8a7f72', '#c08a3e', '#6d5a55'],
  roof: ['#b9ae9b', '#a89c88', '#c3b69c'], trim: '#efe7d4', edge: '#a89a80', dark: '#33383e', wood: '#8d7a66', shut: ['#3f6a72'], cloth: ['#e4d6b4'], steel: '#6d747c', char: '#45413c', dirt: '#9a8566',
  earth: ['#b59a70'], road: '#bba585', yard: '#cbb793', leaf: '#6f8f5a', door: ['#b06a3c', '#3f6a72', '#4a5058'],
};
const METAL = '#3a4047', METAL2 = '#575f68', PLINTH = '#6e675e', CYAN = '#7df2ff', AMBER = '#ffbe55', RED = '#c8463a', WHITE = '#f2eee4';
const col = (c) => shade(c, 1), SMOOTH = () => mt(M.smooth), LIT = () => mt(M.none);

// ---- shapes
/** The plan of a body, w x d: a rounded form between an ellipse and a rectangle (ch: how much the corners are taken off), SEG points going round. It still covers
 *  every place of the units (0.9 of the half length, 0.45 of the half width). */
let SEG = 16;
function oct(x, y, w, d, ch) {
  const a = w / 2, b = d / 2, q = ch / Math.min(a, b), e = 2 / (q < 0.13 ? 3.8 : q < 0.24 ? 3 : 2.4);
  return Array.from({ length: SEG }, (_, i) => { const t = (i / SEG) * 6.28318, c = Math.cos(t), s = Math.sin(t); return [x + Math.sign(c) * Math.abs(c) ** e * a, y + Math.sign(s) * Math.abs(s) ** e * b]; });
}
/** The point on the plan at the angle t (not only at its corners). */
const rim = (x, y, w, d, ch, t) => { const a = w / 2, b = d / 2, q = ch / Math.min(a, b), e = 2 / (q < 0.13 ? 3.8 : q < 0.24 ? 3 : 2.4), c = Math.cos(t), s = Math.sin(t); return [x + Math.sign(c) * Math.abs(c) ** e * a, y + Math.sign(s) * Math.abs(s) ** e * b]; };
/** A regular n-gon with the half axes a, b. */
const ngon = (x, y, a, b, n, turn = 0) => Array.from({ length: n }, (_, i) => { const t = (i / n) * 6.28318 + turn; return [x + Math.cos(t) * a, y + Math.sin(t) * b]; });
const unit = (v) => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/** The normal of the face a b d that looks towards `to`. */
const facing = (a, b, d, to) => { let n = unit(cross(sub(b, a), sub(d, a))); if (n[0] * to[0] + n[1] * to[1] + n[2] * to[2] < 0) n = n.map((e) => -e); return n; };
/** The skin between two rings of the same count: A at z0, B at z1. A band that goes down looks inwards, a flat one up when it closes in. */
export function band(k, A, z0, B, z1, ca, cb = ca) {
  const n = A.length, mid = (R) => R.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0]), m = mid(A), size = (R, c) => R.reduce((s, p) => s + Math.hypot(p[0] - c[0], p[1] - c[1]), 0);
  const flatBand = Math.abs(z1 - z0) < 0.01, up = flatBand && size(B, m) < size(A, m) ? 1 : -1;
  ca = col(ca); cb = col(cb);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = [...A[i], z0], b = [...A[j], z0], c = [...B[j], z1], d = [...B[i], z1];
    const to = flatBand ? [0, 0, up] : [((a[0] + c[0]) / 2 - m[0]) * Math.sign(z1 - z0), ((a[1] + c[1]) / 2 - m[1]) * Math.sign(z1 - z0), 0];
    const tri = Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.01 ? [a, c, d] : [a, b, c];
    const nn = facing(tri[0], tri[1], tri[2], to);
    k.tn(a, b, c, nn, nn, nn, ca, ca, cb); k.tn(a, c, d, nn, nn, nn, ca, cb, cb);
  }
}
export function cap(k, R, z, c, down = false) { const n = down ? [0, 0, -1] : [0, 0, 1], cc = col(c); for (let i = 1; i < R.length - 1; i++) k.tn([...R[0], z], [...R[i], z], [...R[i + 1], z], n, n, n, cc, cc, cc); }
/** A patch on face i of a band: u0..u1 along the face, v0..v1 up it (both 0..1), lifted off by `off`. */
function patch(k, A, z0, B, z1, i, u0, u1, v0, v1, ca, cb = ca, off = 0.6) {
  const j = (i + 1) % A.length, P = (u, v) => { const a = [A[i][0] + (A[j][0] - A[i][0]) * u, A[i][1] + (A[j][1] - A[i][1]) * u], b = [B[i][0] + (B[j][0] - B[i][0]) * u, B[i][1] + (B[j][1] - B[i][1]) * u]; return [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v, z0 + (z1 - z0) * v]; };
  const p = P(u0, v0), q = P(u1, v0), r = P(u1, v1), s = P(u0, v1), m = A.reduce((t, e) => [t[0] + e[0] / A.length, t[1] + e[1] / A.length], [0, 0]);
  const n = facing(p, q, r, [p[0] - m[0], p[1] - m[1], 0]), o = (e) => [e[0] + n[0] * off, e[1] + n[1] * off, e[2] + n[2] * off];
  flat(k, o(p), o(q), o(r), o(s), n, col(ca), col(ca), col(cb), col(cb));
}
const edgeLen = (R, i) => Math.hypot(R[(i + 1) % R.length][0] - R[i][0], R[(i + 1) % R.length][1] - R[i][1]);
/** A line of light round a band at v. */
const glowRing = (k, A, z0, B, z1, v, c, th = 2.2, every = 1) => { LIT(); const t = th / Math.max(th, Math.abs(z1 - z0)); for (let i = 0; i < A.length; i += every) patch(k, A, z0, B, z1, i, 0.06, 0.94, v, v + t, c, c, 0.9); };
/** Tinted windows along the long faces of a band. */
function glazing(k, A, z0, B, z1, v0, v1, far, o = {}) {
  for (let i = 0; i < A.length; i++) {
    const L = edgeLen(A, i); if (L < (o.min ?? 12) || (o.every && i % o.every)) continue;
    const n = far ? 1 : Math.max(1, Math.round(L / (o.bay ?? 34))), gap = far ? 0.08 : (o.gap ?? 0.16);
    for (let j = 0; j < n; j++) { const u0 = (j + gap / 2) / n, u1 = (j + 1 - gap / 2) / n, lit = o.r && o.r() < 0.12; if (lit) LIT(); else mt(M.glass); patch(k, A, z0, B, z1, i, u0, u1, v0, v1, lit ? '#ffd08a' : '#1c3a44', lit ? '#ffe4b0' : '#6fa9b4'); }
  }
}
/** A faceted half dome of ceramic with a few glazed facets and a lit seam at its foot. */
export function geo(k, x, y, z, R, h, c, far, r) {
  const n = far ? 8 : 10, lv = far ? 2 : 3, rings = Array.from({ length: lv }, (_, j) => { const e = (j / lv) * 1.5708; return { R: ngon(x, y, Math.cos(e) * R, Math.cos(e) * R, n, (j % 2) * 3.14159 / n), z: z + 3 + Math.sin(e) * h }; });
  SMOOTH(); band(k, ngon(x, y, R + 2, R + 2, n), z, ngon(x, y, R + 2, R + 2, n), z + 3, METAL2);
  for (let j = 0; j < lv; j++) {
    const A = rings[j], B = rings[j + 1] ?? { R: ngon(x, y, 0.1, 0.1, n, (lv % 2) * 3.14159 / n), z: z + 3 + h };
    for (let i = 0; i < n; i++) {
      const p = (i + 1) % n, odd = j % 2, up = odd ? B.R[p] : B.R[i], next = odd ? B.R[i] : B.R[(i + n - 1) % n], glass = j === 1 && i % 3 === 0;
      const face = (a, b, d, f) => { const nn = facing(a, b, d, [(a[0] + b[0] + d[0]) / 3 - x, (a[1] + b[1] + d[1]) / 3 - y, (a[2] + b[2] + d[2]) / 3 - z]); if (f) mt(M.glass); else SMOOTH(); const cc = col(f ? '#3f7f8c' : (i + j) % 2 ? c : shade(c, 0.93)); k.tn(a, b, d, nn, nn, nn, cc, cc, cc); };
      face([...A.R[i], A.z], [...A.R[p], A.z], [...up, B.z], glass);
      if (j < lv - 1) face([...A.R[i], A.z], [...up, B.z], [...next, B.z], false);
    }
  }
  if (!far) glowRing(k, ngon(x, y, R + 2.2, R + 2.2, n), z, ngon(x, y, R + 2.2, R + 2.2, n), z + 3, 0.2, r() < 0.5 ? CYAN : AMBER, 1.4);
}
/** A parabolic dish on a short post, looking towards a. */
export function dish(k, x, y, z, R, a, far) {
  SMOOTH(); const hz = z + R * 1.1, dx = Math.cos(a), dy = Math.sin(a);
  tube(k, [x, y, z], [x, y, hz - R * 0.2], Math.max(1, R * 0.14), METAL, far ? 3 : 5);
  const n = far ? 8 : 12, rim = Array.from({ length: n }, (_, i) => { const t = (i / n) * 6.28318, s = Math.cos(t) * R, u = Math.sin(t) * R; return [x - dy * s + dx * R * 0.2 - dx * u * 0.5, y + dx * s + dy * R * 0.2 - dy * u * 0.5, hz + u * 0.87]; });
  const m = [x - dx * R * 0.14, y - dy * R * 0.14, hz - R * 0.1];
  for (let i = 0; i < n; i++) { const A = rim[i], B = rim[(i + 1) % n], f = facing(m, A, B, [dx, dy, 0.6]), back = f.map((e) => -e), c = col(WHITE), d = col(METAL2); k.tn(m, A, B, f, f, f, shade(c, 0.82), c, c); k.tn([m[0] - dx, m[1] - dy, m[2]], A, B, back, back, back, d, d, d); }
  if (!far) { const tip = [x + dx * R * 0.85, y + dy * R * 0.85, hz + R * 0.45]; for (const i of [0, n / 2]) tube(k, rim[i], tip, 0.45, METAL, 3); tube(k, m, tip, 0.45, METAL, 3); LIT(); tube(k, tip, [tip[0] + dx * 2.4, tip[1] + dy * 2.4, tip[2] + 1.4], 1.3, AMBER, 4); }
}
/** A thin mast with cross bars and a lamp at its tip. */
export function antenna(k, x, y, z, h, r, far) {
  SMOOTH(); tube(k, [x, y, z], [x, y, z + h], 1.3, METAL, far ? 3 : 4, 0.6);
  if (far) return;
  for (let i = 0; i < 3; i++) { const u = z + h * (0.55 + i * 0.13), s = 7 - i * 1.8; tube(k, [x - s, y, u], [x + s, y, u], 0.55, METAL2, 3); }
  LIT(); tube(k, [x, y, z + h], [x, y, z + h + 3], 1.5, r() < 0.5 ? CYAN : '#ff6a50', 4);
}
/** A cloth of tensile membrane between three points, sagging in the middle. */
export function sail(k, A, B, C, c) {
  const m = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3, (A[2] + B[2] + C[2]) / 3 - 9]; SMOOTH();
  for (const [p, q] of [[A, B], [B, C], [C, A]]) { const e = [(p[0] + q[0]) / 2 * 0.72 + m[0] * 0.28, (p[1] + q[1]) / 2 * 0.72 + m[1] * 0.28, (p[2] + q[2]) / 2 - 4]; for (const [a, b] of [[p, e], [e, q]]) { const n = facing(a, b, m, [0, 0, 1]), under = n.map((v) => -v), hi = col(c), lo = shade(c, 0.6); k.tn(a, b, m, n, n, n, hi, hi, shade(hi, 0.9)); k.tn([a[0], a[1], a[2] - 0.5], [b[0], b[1], b[2] - 0.5], [m[0], m[1], m[2] - 0.5], under, under, under, lo, lo, lo); } }
}
/** A capsule tank lying or standing. */
export function tank(k, x, y, z, R, h, c, far) { SMOOTH(); lathe(k, x, y, z, [[R * 0.55, 0, METAL], [R * 0.55, 3, METAL], [R, 7, c], [R, h - 6], [R * 0.6, h - 1], [0.5, h]], c, far ? 6 : 10); if (!far) lathe(k, x, y, z + h * 0.55, [[R + 0.7, 0], [R + 0.7, 2.4]], METAL, 10, { cap: false }); }
/** A cantilevered deck: a slab with a chamfered underside, a low rim and the flat floor at z + 1.5 (house-up.js: what stands on it stands there).
 *  look: { rim: colour of the rim, mark: second colour of the floor, pat: 1 a ring, 2 sectors, 3 a disc in the middle }, all of it flat. */
function deck(k, x, y, z, w, d, ch, c, floor, under, glow, far, look = {}) {
  const O = oct(x, y, w, d, ch), I = oct(x, y, w - 8, d - 8, ch), U = oct(x, y, w - 16, d - 16, ch), rc = look.rim ?? c;
  SMOOTH(); band(k, U, z - 10, O, z - 3, shade(under, 0.8), under); band(k, O, z - 3, O, z + 5, shade(rc, 0.94), rc); band(k, O, z + 5, I, z + 7, shade(rc, 1.1)); if (!far) band(k, I, z + 7, I, z + 1.5, shade(rc, 0.62));
  cap(k, I, z + 1.5, floor);
  const at = (f) => oct(x, y, (w - 8) * f, (d - 8) * f, ch * f);
  if (look.pat === 1) { band(k, at(0.8), z + 1.9, at(0.62), z + 1.9, look.mark); if (!far) band(k, at(0.34), z + 1.9, at(0.24), z + 1.9, look.mark); }
  else if (look.pat === 2) { const A = at(0.9), B = at(0.3), mc = col(look.mark), up = [0, 0, 1]; for (let i = 0; i < A.length; i += 4) for (let j = i; j < i + 2; j++) flat(k, [...A[j], z + 1.9], [...A[(j + 1) % A.length], z + 1.9], [...B[(j + 1) % B.length], z + 1.9], [...B[j], z + 1.9], up, mc); }
  else if (look.pat === 3) { cap(k, at(0.62), z + 1.9, look.mark); if (!far) cap(k, at(0.36), z + 2.3, floor); }
  if (glow) glowRing(k, O, z - 3, O, z + 5, 0.25, glow, 2, far ? 2 : 1);
}

/** A halo: a ring deck round the body below the roof, on spokes, with a line of light. */
function halo(k, w, d, ch, z, c, glow, far) {
  const O = oct(0, 0, w + 30, d + 30, ch), I = oct(0, 0, w + 10, d + 10, ch), J = oct(0, 0, w - 20, d - 20, ch);
  SMOOTH(); band(k, I, z, O, z + 1, METAL2); band(k, O, z + 1, O, z + 6, c); band(k, O, z + 6, I, z + 7, shade(c, 1.08)); band(k, I, z + 7, I, z, METAL);
  for (let i = 1; i < O.length; i += far ? 4 : 2) tube(k, [...J[i], z - 16], [...I[i], z + 2], 1.8, METAL, 3);
  glowRing(k, O, z + 1, O, z + 6, 0.2, glow, 2.6);
}
/** A tall mast with rings and a lamp ball at its tip, thick enough to be read from far off. */
function mast(k, x, y, z, h, glow, far) {
  SMOOTH(); tube(k, [x, y, z - 4], [x, y, z + h], 3.4, METAL, far ? 3 : 5, 1.6);
  if (!far) for (const [u, R] of [[0.55, 7.5], [0.74, 5.5]]) { SMOOTH(); lathe(k, x, y, z + h * u, [[R, 0], [R, 2.4]], WHITE, 8, { cap: METAL2 }); }
  LIT(); lathe(k, x, y, z + h, [[1, 0], [5.5, 4], [5.5, 7], [1, 11]], glow, far ? 4 : 6);
}
/** A shell that rises from the back edge of the roof and curls outward: a curved fan of ceramic with a lit lip. */
function cowl(k, x, y, w, d, ch, z, t0, h, c, glow, far) {
  const n = far ? 3 : 6, span = 1.5, rows = [[-30, 1], [h * 0.3, 12], [h * 0.75, 16], [h, 11]];
  const P = (i, j) => { const u = i / n, t = t0 + (u - 0.5) * span, [rz, o] = rows[j], lift = Math.sin(u * 3.14159) * 0.55 + 0.45; return [...rim(x, y, w + 2 * o, d + 2 * o, ch, t), z + (j ? rz * lift : rz)]; };
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) {
    const a = P(i, j), b = P(i + 1, j), cc = P(i + 1, j + 1), e = P(i, j + 1), out = facing(a, b, cc, [Math.cos(t0), Math.sin(t0), 0.2]), inn = out.map((v) => -v);
    SMOOTH(); flat(k, a, b, cc, e, out, col(i % 2 ? c : shade(c, 0.9))); flat(k, a, b, cc, e, inn, col(shade(c, 0.66)));
  }
  for (let i = 0; i < n; i++) { LIT(); tube(k, P(i, 3), P(i + 1, 3), 1.6, glow, 3); }
}

// ---- the bodies: each fills w x d from the ground (or the floor below) up to z1 - 6; the deck lies on top
/** A battered shell: every storey a belt of facets with a bulge and a waist, ribbon windows. */
function shellBody(k, s) {
  const { x, y, w, d, ch, z0, z1, n, wall, far, r, glow } = s, h = (z1 - z0) / n;
  for (let i = 0; i < n; i++) {
    const z = z0 + i * h, R = (inset) => oct(x, y, w - 2 * inset, d - 2 * inset, ch), deep = Math.min(20, Math.min(w, d) * 0.2), A = R(i ? deep * 0.7 : deep), B = R(3), C = R(0), D = R(9), foot = i === 0 ? shade(wall, 0.8) : shade(wall, 0.88);
    SMOOTH(); band(k, A, z, B, z + h * 0.3, foot, wall); band(k, B, z + h * 0.3, C, z + h * 0.72, wall); band(k, C, z + h * 0.72, D, z + h - 4, shade(wall, 1.05)); band(k, D, z + h - 4, D, z + h, METAL); if (i < n - 1) band(k, D, z + h, R(7), z + h, METAL);
    glazing(k, B, z + h * 0.3, C, z + h * 0.72, 0.08, 0.94, far, { r, bay: 60, gap: 0.55, every: 2 });
    if (glow && i === 0) glowRing(k, C, z + h * 0.72, D, z + h - 4, 0.02, glow, 2);
    if (!far) { SMOOTH(); for (let e = 1; e < C.length; e += 4) { const a = C[e], b = D[e]; tube(k, [B[e][0], B[e][1], z + h * 0.3], [a[0], a[1], z + h * 0.72], 1.5, METAL, 4); tube(k, [a[0], a[1], z + h * 0.72], [b[0], b[1], z + h - 3], 1.5, METAL, 4); } }
  }
}
/** Stacked decks: a narrow glazed core, at every storey a wide cantilevered disc, struts from the ground. */
function discBody(k, s) {
  const { x, y, w, d, ch, z0, z1, n, wall, acc, far, glow } = s, h = (z1 - z0) / n, core = Math.min(24, Math.min(w, d) * 0.23);
  for (let i = 0; i < n; i++) {
    const z = z0 + i * h, A = oct(x, y, w - 2 * core, d - 2 * core, ch * 1.2), B = oct(x, y, w - 2 * core + 6, d - 2 * core + 6, ch * 1.2), last = i === n - 1;
    SMOOTH(); band(k, A, z, A, z + h * 0.12, METAL); mt(M.glass); band(k, A, z + h * 0.12, B, z + h * 0.6, '#1c3a44', '#5b98a6');
    if (!far) { SMOOTH(); for (let e = 0; e < A.length; e += 2) { tube(k, [A[e][0], A[e][1], z], [B[e][0], B[e][1], z + h * 0.62], 1.2, METAL2, 4); if (edgeLen(A, e) > 34) patch(k, A, z + h * 0.12, B, z + h * 0.6, e, 0.49, 0.51, 0, 1, METAL); } }
    const O = oct(x, y, w, d, ch), T = oct(x, y, w - 9, d - 9, ch), foot = z + h * 0.6, lip = z + h * 0.76, high = last ? z + h : z + h * 0.94;
    SMOOTH(); band(k, B, foot, O, lip, shade(acc, 0.85), shade(wall, 0.92)); band(k, O, lip, O, high, wall);
    if (!last) { band(k, O, high, T, z + h, shade(wall, 1.08)); cap(k, T, z + h, shade(wall, 0.84)); }
    if (glow) glowRing(k, O, lip, O, high, 0.05, glow, 2, far ? 2 : 1);
    if (!far && !last) glazing(k, O, lip, O, high, 0.35, 0.72, false, { bay: 40, gap: 0.6, every: 2 });
  }
  SMOOTH(); const F = oct(x, y, w, d, ch), I = oct(x, y, w - 2 * core, d - 2 * core, ch * 1.2);
  for (let e = Math.round(F.length / 8); e < F.length; e += Math.round(F.length / (far ? 2 : 4))) { const p = F[e], q = I[e]; tube(k, [p[0] - (p[0] - x) * 0.04, p[1] - (p[1] - y) * 0.04, 0], [q[0], q[1], z0 + h * 0.62], 2.6, METAL, far ? 3 : 6, 1.8); if (!far) lathe(k, p[0] - (p[0] - x) * 0.04, p[1] - (p[1] - y) * 0.04, z0, [[5.5, 0], [4, 4]], METAL2, 6); }
}
/** A pinched body: it narrows towards the middle and flares out to the deck, carried by dark buttresses. */
function flareBody(k, s) {
  const { x, y, w, d, ch, z0, z1, n, wall, acc, far, r, glow } = s, h = z1 - z0, pinch = Math.min(34, Math.min(w, d) * 0.3);
  const rings = [[0, 3], [0.08, 4], [0.46, pinch], [0.66, pinch * 0.9], [0.9, 2], [1, 2]].map(([t, i]) => [z0 + t * h, oct(x, y, w - 2 * i, d - 2 * i, ch * 1.3)]);
  const c = [shade(wall, 0.72), shade(wall, 0.92), acc, wall, shade(wall, 1.05)];
  SMOOTH(); for (let i = 0; i < 5; i++) band(k, rings[i][1], rings[i][0], rings[i + 1][1], rings[i + 1][0], i === 0 ? METAL : c[i], i === 0 ? METAL2 : c[i]);
  glazing(k, rings[1][1], rings[1][0], rings[2][1], rings[2][0], 0.16, n > 1 ? 0.62 : 0.8, far, { r, bay: 60, gap: 0.5, every: 2 });
  if (n > 1) glazing(k, rings[3][1], rings[3][0], rings[4][1], rings[4][0], 0.14, 0.8, far, { r, bay: 60, gap: 0.4, every: 2 });
  glowRing(k, rings[2][1], rings[2][0], rings[3][1], rings[3][0], 0.45, glow ?? AMBER, 3);
  SMOOTH(); const F = oct(x, y, w - 1, d - 1, ch), P = rings[2][1], T = oct(x, y, w - 5, d - 5, ch);
  for (let e = 1; e < F.length; e += far ? 4 : 2) { tube(k, [F[e][0], F[e][1], z0], [P[e][0], P[e][1], rings[2][0]], 2.6, METAL, far ? 3 : 5, 1.8); if (!far) tube(k, [P[e][0], P[e][1], rings[2][0]], [T[e][0], T[e][1], z1 - 4], 1.8, METAL, 5); }
}
/** A finned drum: a slim dark core behind curved cooling blades that stand on the ground, lean out and rise past the roof edge. */
function finBody(k, s) {
  const { x, y, w, d, ch, z0, z1, n, wall, acc, far, glow } = s, h = (z1 - z0) / n, core = Math.min(22, Math.min(w, d) * 0.22), A = oct(x, y, w - 2 * core, d - 2 * core, ch), O = oct(x, y, w - core, d - core, ch);
  SMOOTH(); band(k, O, z0, O, z0 + 7, METAL); band(k, O, z0 + 7, A, z0 + 13, shade(wall, 0.8)); band(k, A, z0 + 13, A, z1, shade(acc, 0.9), acc);
  for (let i = 0; i < n; i++) { const z = z0 + i * h; glazing(k, A, z, A, z + h, 0.3, 0.74, far, { bay: 40, gap: 0.55, every: 2 }); if (i) { SMOOTH(); const B = oct(x, y, w - core, d - core, ch); band(k, A, z - 3, B, z - 2, METAL); band(k, B, z - 2, B, z + 3, wall); band(k, B, z + 3, A, z + 4, shade(wall, 1.08)); } }
  if (glow) glowRing(k, A, z1 - h, A, z1, 0.82, glow, 2);
  const m = far ? 6 : 10;
  for (let j = 0; j < m; j++) {
    const t = ((j + 0.5) / m) * 6.28318, out = [Math.cos(t), Math.sin(t)], tip = j % 2 ? 6 : Math.min(64, h * 0.55);
    if (s.doorFace >= 0) { const nrm = [[0, -1], [1, 0], [0, 1], [-1, 0]][s.doorFace]; if (out[0] * nrm[0] + out[1] * nrm[1] > 0.88) continue; }
    blade(k, rim(x, y, w - 2 * core, d - 2 * core, ch, t), rim(x, y, w, d, ch, t), out, [[z0, -4, 0], [z0 + (z1 - z0) * 0.3, 0, -0.1], [z1 - 24, -3, -0.1], [z1 + tip * 0.4, 3, 0], [z1 + tip, 9, 0]], j % 4 ? wall : shade(acc, 1.15), far, z1);
  }
}
/** A curved blade: from the inner point P to the outer line through Q. prof: [height, how far past Q, share of the way back to P], the last point is the tip. */
function blade(k, P, Q, out, prof, c, far, roof, wd = 2) {
  const t = [-out[1], out[0], 0], at = ([z, o, back], side) => [Q[0] + (P[0] - Q[0]) * back + out[0] * o + t[0] * side, Q[1] + (P[1] - Q[1]) * back + out[1] * o + t[1] * side, z];
  const inn = ([z, o, back], side, i) => { const q = at([z, o, back], side), depth = i === prof.length - 1 ? 2 : z > roof - 30 ? Math.max(1, o - (wd > 2 ? 3 : 0)) : 13; /* above the roof a blade stays outside the edge: the units stand there */ return [q[0] - out[0] * depth, q[1] - out[1] * depth, z - (i === prof.length - 1 ? 6 : 0)]; };
  SMOOTH();
  for (let i = 0; i < prof.length - 1; i++) {
    const a = prof[i], b = prof[i + 1];
    for (const e of far ? [1] : [-1, 1]) flat(k, inn(a, e * wd, i), at(a, e * wd), at(b, e * wd), inn(b, e * wd, i + 1), [t[0] * e, t[1] * e, 0], col(shade(c, 0.9)));
    const wa = i === prof.length - 2 ? wd * 0.3 : wd; flat(k, at(a, -wd), at(a, wd), at(b, wa), at(b, -wa), [out[0], out[1], 0.1], col(shade(c, 1.1)));
    if (far) flat(k, inn(a, wd, i), at(a, wd), at(b, wd), inn(b, wd, i + 1), [-t[0], -t[1], 0], col(shade(c, 0.9)));
  }
}
/** A hexagonal port on the upright face from P to Q: middle u (0..1), half width a, middle height z, half height b. */
function hexPort(k, P, Q, u, a, z, b, lo, hi) {
  const t = unit([Q[0] - P[0], Q[1] - P[1], 0]), n = [t[1], -t[0], 0], cx = P[0] + (Q[0] - P[0]) * u + n[0] * 0.8, cy = P[1] + (Q[1] - P[1]) * u + n[1] * 0.8;
  const at = (x, y, o = 0) => [cx + t[0] * x * a + n[0] * o, cy + t[1] * x * a + n[1] * o, z + y * b], V = [[1, 0], [0.5, 1], [-0.5, 1], [-1, 0], [-0.5, -1], [0.5, -1]], c = (y) => col(y > 0 ? hi : lo);
  for (let i = 0; i < 6; i++) { const A = V[i], B = V[(i + 1) % 6]; k.tn(at(0, 0), at(...A), at(...B), n, n, n, col(lo), c(A[1]), c(B[1])); }
  const was = mt(M.smooth); for (let i = 0; i < 6; i++) { const A = V[i], B = V[(i + 1) % 6]; flat(k, at(A[0], A[1], 0.6), at(B[0], B[1], 0.6), at(B[0] * 1.22, B[1] * 1.22, 0.6), at(A[0] * 1.22, A[1] * 1.22, 0.6), n, col(METAL)); } mt(was);
}
/** Offset pods: every storey its own module, set a little aside, with hexagonal ports and a dark neck between them. */
function podBody(k, s) {
  const { x, y, w, d, ch, z0, z1, n, wall, wall2, far, r, glow } = s, m = n === 1 ? 1 : n, h = (z1 - z0) / m;
  for (let i = 0; i < m; i++) {
    const z = z0 + i * h, last = i === m - 1, o = last ? 0 : (i % 2 ? 1 : -1) * 8, px = x + (w > d ? o : 0), py = y + (w > d ? 0 : o), W = w - (last ? 0 : 16), D = d - (last ? 0 : 16);
    const N = oct(x, y, w - 28, d - 28, ch), A = oct(px, py, W - 14, D - 14, ch * 1.4), B = oct(px, py, W, D, ch * 1.4), c = i % 2 ? wall2 : wall, lo = z + 9, hi = last ? z + h : z + h - 2;
    SMOOTH(); band(k, N, z, N, lo, METAL); band(k, A, lo, A, lo, c); band(k, N, lo, A, lo + 0.01, METAL2); band(k, A, lo, B, lo + h * 0.18, shade(c, 0.8), shade(c, 0.95)); band(k, B, lo + h * 0.18, B, hi - h * 0.14, c); band(k, B, hi - h * 0.14, A, hi, shade(c, 1.06));
    if (!last) cap(k, A, hi, shade(c, 0.82));
    for (let e = 0; e < B.length; e += 2) {
      const L = edgeLen(B, e); if (L < 14) continue;
      const cnt = Math.max(1, Math.round(L / (far ? 90 : 46))), v0 = lo + h * 0.18, v1 = hi - h * 0.14, V = v1 - v0;
      for (let j = 0; j < cnt; j++) {
        const u = (j + 0.5) / cnt, hw = Math.min(13, L / cnt * 0.4) / L, lit = r() < 0.15, a = lit ? '#ffd9a0' : '#24505c', b = lit ? '#ffe8c2' : '#79b7c0';
        if (lit) LIT(); else mt(M.glass);
        if (far) { patch(k, B, v0, B, v1, e, u - hw, u + hw, 0.2, 0.82, a, b); continue; }
        hexPort(k, B[e], B[(e + 1) % B.length], u, hw * L, (v0 + v1) / 2, V * 0.3, a, b);
      }
    }
    if (glow) glowRing(k, B, lo + h * 0.18, B, hi - h * 0.14, 0.02, glow, 1.8, far ? 2 : 1);
  }
}
/** A crystal shell: a drum of triangles, the upper ring turned against the lower one, some facets glazed. */
function crystalBody(k, s) {
  const { x, y, w, d, ch, z0, z1, n, wall, wall2, far, r, glow } = s, h = (z1 - z0) / n;
  const wide = (i) => oct(x, y, w - 2 * i, d - 2 * i, ch * 1.7), slim = (i) => { const O = wide(i); return O.map((p, e) => { const q = O[(e + 1) % O.length]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; }); };
  for (let i = 0; i < n; i++) {
    const z = z0 + i * h, A = slim(Math.min(18, d * 0.2)), B = wide(0), C = slim(7), za = z + 5, zb = z + h * 0.52, zc = z + h - 5;
    SMOOTH(); band(k, A, z, A, za, METAL); band(k, C, zc, C, z + h, METAL2);
    for (let e = 0; e < A.length; e++) {
      const f = (e + 1) % A.length, a = [...A[e], za], a1 = [...A[f], za], b = [...B[e], zb], b1 = [...B[f], zb], c = [...C[e], zc], c1 = [...C[f], zc];
      [[a, a1, b1, false], [a, b1, b, true], [b, b1, c, false], [b1, c1, c, true]].forEach(([p, q, t, alt], j) => {
        const nn = facing(p, q, t, [(p[0] + q[0] + t[0]) / 3 - x, (p[1] + q[1] + t[1]) / 3 - y, 0]), glass = (e + j + i) % 5 === 1 || (j === 3 && e % 2 === 0);
        if (glass) mt(M.glass); else SMOOTH(); const cc = col(glass ? '#2f6674' : alt ? wall : j === 0 ? shade(wall2, 0.86) : wall2);
        k.tn(p, q, t, nn, nn, nn, cc, cc, cc);
      });
      if (!far) { SMOOTH(); tube(k, b, b1, 1.1, METAL, 3); }
    }
    if (glow) { LIT(); for (let e = 0; e < C.length; e += far ? 2 : 1) tube(k, [...C[e], zc], [...C[(e + 1) % C.length], zc], 1.3, glow, 3); }
  }
}
/** A hull: the walls bulge like the side of a vessel, between curved dark ribs that stand on the ground and hook over the deck. */
function hullBody(k, s) {
  const { x, y, w, d, ch, z0, z1, n, wall, acc, far, r, glow } = s, h = z1 - z0;
  const belly = Math.min(24, Math.min(w, d) * 0.22), prof = [[0, belly], [0.24, belly * 0.3], [0.52, 0], [0.8, belly * 0.35], [1, belly * 0.8]], R = prof.map(([t, i]) => [z0 + t * h, oct(x, y, w - 2 * i, d - 2 * i, ch * 1.2)]), cols = [shade(wall, 0.8), wall, acc, wall];
  SMOOTH(); for (let j = 0; j < 4; j++) band(k, R[j][1], R[j][0], R[j + 1][1], R[j + 1][0], cols[j]);
  for (let i = 0; i < n; i++) { const j = n === 1 ? 1 : [1, 3, 2][i % 3]; glazing(k, R[j][1], R[j][0], R[j + 1][1], R[j + 1][0], 0.2, 0.78, far, { r, bay: 60, gap: 0.45, every: 2 }); }
  if (glow) glowRing(k, R[2][1], R[2][0], R[3][1], R[3][0], 0.04, glow, 2.2);
  SMOOTH();
  const m = far ? 6 : 10;
  for (let j = 0; j < m; j++) {
    const t = ((j + 0.5) / m) * 6.28318, nrm = [[0, -1], [1, 0], [0, 1], [-1, 0]][s.doorFace]; if (nrm && Math.cos(t) * nrm[0] + Math.sin(t) * nrm[1] > 0.88) continue;
    const pts = [[0, -2], [0.24, 2], [0.55, 4], [0.8, 0], [1, -6]].map(([u, o]) => [...rim(x, y, w + 2 * o, d + 2 * o, ch * 1.2, t), z0 + u * h]);
    for (let q = 0; q < 4; q++) tube(k, pts[q], pts[q + 1], 2.8, METAL, far ? 3 : 4);
  }
}
const BODIES = [shellBody, discBody, flareBody, finBody, podBody, crystalBody, hullBody];

/** The entrance: an airlock of dark metal out to the line of the wall, split sliding door, cut corners, a lamp bar. */
export function airlock(k, f, u, c, glow, far) {
  const P = (v, z, o) => fp(f, u + v, z, o), N = [f.nx, f.ny, 0], T = [f.tx, f.ty, 0], DEEP = -38;
  const ring = [[-25, 0], [-25, 68], [-15, 80], [15, 80], [25, 68], [25, 0]], inner = [[-17, 3], [-17, 64], [-10, 71], [10, 71], [17, 64], [17, 3]];
  SMOOTH();
  for (let i = 0; i < 5; i++) {
    const [a, za] = ring[i], [b, zb] = ring[i + 1], [p, zp] = inner[i], [q, zq] = inner[i + 1], n = unit([-(zb - za) * f.tx, -(zb - za) * f.ty, b - a]);
    flat(k, P(a, za, DEEP), P(b, zb, DEEP), P(b, zb, 2), P(a, za, 2), n, col(shade(c, 0.9)));
    flat(k, P(a, za, 2), P(b, zb, 2), P(q, zq, 2), P(p, zp, 2), N, col(c));
    if (!far) flat(k, P(p, zp, 2), P(q, zq, 2), P(q, zq, -2), P(p, zp, -2), n.map((v) => -v), col(METAL));
  }
  for (const s of [-1, 1]) flat(k, P(0.4 * s, 3, -2), P(16.8 * s, 3, -2), P(16.8 * s, 66, -2), P(0.4 * s, 66, -2), N, col(shade(METAL2, 0.8)), col(shade(METAL2, 0.8)), col(METAL2), col(METAL2));
  flat(k, P(-10, 66, -2), P(10, 66, -2), P(10, 71, -2), P(-10, 71, -2), N, col(METAL));
  LIT(); flat(k, P(-0.9, 5, -1.4), P(0.9, 5, -1.4), P(0.9, 68, -1.4), P(-0.9, 68, -1.4), N, col(glow));
  flat(k, P(-13, 73.5, 2.6), P(13, 73.5, 2.6), P(13, 76.5, 2.6), P(-13, 76.5, 2.6), N, col(glow));
  if (far) return;
  for (const s of [-1, 1]) { mt(M.glass); flat(k, P(s * 6, 42, -1.3), P(s * 12, 42, -1.3), P(s * 12, 56, -1.3), P(s * 6, 56, -1.3), N, col('#1c3a44'), col('#1c3a44'), col('#6fa9b4'), col('#6fa9b4')); }
  SMOOTH(); flat(k, P(-22, 2.6, -2), P(22, 2.6, -2), P(18, 2.6, 12), P(-18, 2.6, 12), [0, 0, 1], col(METAL2)); flat(k, P(-18, 0, 12), P(18, 0, 12), P(18, 2.6, 12), P(-18, 2.6, 12), N, col(METAL));
  for (const s of [-1, 1]) flat(k, P(s * 25, 0, 2), P(s * 22, 2.6, -2), P(s * 18, 2.6, 12), P(s * 18, 0, 12), T.map((v) => v * s), col(METAL));
}

/** Builds the house c into the kit k (centred on the house). all: the houses near it. far: the far view, without the small parts. */
export function buildOutpost(k, c, all = [], far = false) {
  if (c.zone && !c.stall) return buildZone(k, c, all, far); // a house of a map with zones: drawn at true scale (houses-outpost-zones.js)
  if (c.stall) return stallOutpost(moved(k, 0, 0, Math.atan2(c.ny, c.nx) - Math.PI / 2), c);
  if (c.model === 'hospital') return hospital(k, c, far);
  if (c.model === 'bazaar') return bazaar(k, c, far);
  const q = rng(Math.imul(c.seed ^ 0x0b7905, 2654435761) >>> 0), dice = () => rng(Math.floor(q() * 4294967296));
  const w = (2 * c.hw) / Q - 2, d = (2 * c.hh) / Q - 2, fl = c.fl, H = 58 * MAP.lift, top = 2 + fl * H, big = !!c.top, set = fl >= 2 && !big;
  const tb = topBox(c), tx = set ? (tb.x - c.x) / Q : 0, ty = set ? (tb.y - c.y) / Q : 0, tw = set ? (2 * tb.hw) / Q : w, td = set ? (2 * tb.hh) / Q : d;
  const base = pick(q, P_OUTPOST.walls), wall = q() < 0.2 ? pick(q, ['#b9774a', '#5d8a8e', '#8d8781']) : base, wall2 = pick(q, P_OUTPOST.walls), acc = pick(q, P_OUTPOST.accent), glow = q() < 0.55 ? CYAN : AMBER, under = q() < 0.5 ? METAL2 : acc;
  // the form: a neighbour should not wear the same one, so the place counts too
  const kind = (Math.floor(c.x / 190) * 2 + Math.floor(c.y / 170) * 3 + (c.seed % 7)) % 7, cut = [0.1, 0.18, 0.3][Math.floor(q() * 3)];
  const chOf = (a, b) => Math.max(5, Math.min(a, b) * cut);
  const hL = 2 + (set ? fl - 1 : fl) * H, r = dice(), terrace = set && (w - tw > 8 || d - td > 8);

  // the door wall: one without a neighbour if there is one
  const faces = [0, 1, 2, 3].map((i) => mkFace(0, 0, w, d, i, 0, hL)), free = faces.filter((f) => !all.some((o) => o !== c && !o.dead && (f.nx ? Math.abs(o.x - c.x) - o.hw - c.hw < 24 && (o.x - c.x) * f.nx > 0 && Math.abs(o.y - c.y) < o.hh + c.hh : Math.abs(o.y - c.y) - o.hh - c.hh < 24 && (o.y - c.y) * f.ny > 0 && Math.abs(o.x - c.x) < o.hw + c.hw)));
  const df = free.length ? pick(q, free) : faces[Math.floor(q() * 4)], du = (q() - 0.5) * Math.max(0, df.len - 110) * 0.25, doorC = pick(q, P_OUTPOST.door), doorFace = faces.indexOf(df);

  const S = { x: 0, y: 0, w, d, ch: chOf(w, d), z0: 2, z1: hL, n: set ? fl - 1 : fl, wall, wall2, acc, far, r: dice(), glow, doorFace, du };
  SEG = far ? 10 : 12;
  const ROOFS = ['#c3b69c', '#a89c88', '#d8cfba', '#4f7c84', '#b56f45', '#565b63', '#c9a356'], look = () => { const f = pick(q, ROOFS); return { floor: f, rim: q() < 0.45 ? pick(q, ['#b06a3c', '#3f6a72', WHITE, METAL2, '#c08a3e']) : null, mark: pick(q, ROOFS.filter((e) => e !== f)), pat: Math.floor(q() * 4) }; };
  const low = look(), high = look();
  SMOOTH(); const G = oct(0, 0, w + 3, d + 3, S.ch); band(k, G, 0, oct(0, 0, w - 10, d - 10, S.ch), 3.5, PLINTH, shade(PLINTH, 1.15)); cap(k, oct(0, 0, w - 10, d - 10, S.ch), 3.5, PLINTH);
  BODIES[kind](k, S);
  deck(k, 0, 0, hL, w, d, S.ch, wall, low.floor, under, kind === 2 || kind === 0 || kind === 6 ? glow : null, far, low);
  if (set) {
    // the top storey: its own small form on the deck below
    const T = { ...S, x: tx, y: ty, w: tw - 2, d: td - 2, ch: chOf(tw, td), z0: hL + 1.5, z1: top, n: 1, wall: kind === 1 || kind === 4 ? wall : wall2, doorFace: -1, r: dice() };
    const tk = [0, 4, 5, 3, 4, 0, 5][(kind + (c.seed >> 3)) % 7]; BODIES[tk](k, T);
    deck(k, tx, ty, top, tw, td, T.ch, T.wall, high.floor, under, glow, far, high);
  }
  // ---- the crown of the house: what makes its outline. All of it stands at or outside the roof edge, clear of the units.
  const crown = rng(Math.imul(c.seed ^ 0xc0147, 2246822519) >>> 0), back = [1.5708, -1.5708, 3.14159, 0][Math.floor(crown() * 4)], cw = set ? tw : w, cd = set ? td : d, cc = chOf(cw, cd);
  const shape = crown(), diag = (i) => 0.7854 + i * 1.5708;
  if (shape < 0.22) halo(k, w, d, S.ch, hL - Math.min(34, H * 0.34), pick(q, [WHITE, acc, '#d9b56a']), glow, far);
  else if (shape < 0.42) { // horns: blades at the four corners that rise past the roof and lean out
    const rise = 46 + crown() * 46, tone = pick(q, [WHITE, acc, '#b9774a', METAL2]);
    for (let i = 0; i < 4; i++) { const t = diag(i); blade(k, rim(tx, ty, cw * 0.8, cd * 0.8, cc, t), rim(tx, ty, cw, cd, cc, t), [Math.cos(t), Math.sin(t)], [[top - H * 0.8, -6, 0], [top - 20, 2, 0], [top + rise * 0.5, 7, 0], [top + rise, 13, 0]], tone, far, top, 6); LIT(); const e = rim(tx, ty, cw + 26, cd + 26, cc, t); tube(k, [e[0], e[1], top + rise - 4], [e[0], e[1], top + rise + 5], 3.2, glow, 4); }
  } else if (shape < 0.6) cowl(k, tx, ty, cw, cd, cc, top, back, 46 + crown() * 34, pick(q, [WHITE, '#d9b56a', acc, '#5d8a8e']), glow, far);
  else if (shape < 0.72) { // leaning struts from the ground that meet the rim and go on past it
    for (let i = 0; i < 4; i++) { const t = diag(i), a = rim(0, 0, w + 4, d + 4, S.ch, t), b = rim(tx, ty, cw + 14, cd + 14, cc, t), e = rim(tx, ty, cw + 24, cd + 24, cc, t); SMOOTH(); tube(k, [a[0], a[1], 0], [b[0], b[1], top - 6], 4, METAL, far ? 3 : 6, 2.8); tube(k, [b[0], b[1], top - 6], [e[0], e[1], top + 44], 2.8, METAL, far ? 3 : 5, 1.2); LIT(); tube(k, [e[0], e[1], top + 44], [e[0], e[1], top + 52], 3, glow, 4); }
  }
  if (crown() < 0.46) { // masts at the corners, one to two storeys over the roof
    const i = Math.floor(crown() * 4), tip = crown() < 0.55 ? CYAN : AMBER;
    for (let j = 0, m = crown() < 0.3 ? 2 : 1; j < m; j++) { const t = [1.05, 2.09, 4.19, 5.24][(i + j * 2) % 4], p = rim(tx, ty, cw + 8, cd + 8, cc, t); mast(k, p[0], p[1], top + 2, H * (1.05 + crown() * 0.85) * (j ? 0.7 : 1), tip, far); }
  }

  airlock(k, df, du, kind === 3 ? METAL2 : METAL, glow === CYAN ? AMBER : CYAN, far);
  noteDoor(k, df, du, 17, 3, 71, -2, doorC);
  if (!far) { // a sail or a fin canopy over the entrance, now and then
    const P = (v, z, o) => fp(df, du + v, z, o);
    if (q() < 0.6 && H > 80) { SMOOTH(); sail(k, P(-46, 100, -8), P(46, 100, -8), P(q() < 0.5 ? 18 : -18, 86, 20), pick(q, [WHITE, '#d9b56a', '#c47a4c'])); tube(k, P(-46, 100, -8), P(-46, 0, -2), 1.2, METAL, 3); tube(k, P(46, 100, -8), P(46, 0, -2), 1.2, METAL, 3); }
    // conduits and a capsule tank beside the door
    const side = q() < 0.5 ? -1 : 1, u = du + side * 40;
    if (Math.abs(u) < df.len / 2 - S.ch - 12) { if (q() < 0.55) { const p = P(side * 40, 0, -8); tank(k, p[0], p[1], 0, 9, 46 + q() * 22, pick(q, [WHITE, acc, '#c9bda6']), false); } else { SMOOTH(); for (let i = 0; i < 3; i++) tube(k, P(side * (36 + i * 5), 0, -6), P(side * (36 + i * 5), hL - 12, -6), 1.5, i === 1 ? acc : METAL2, 5); } }
  }

  // a great dish or a shading wing on another wall
  const other = faces[(doorFace + 1 + Math.floor(q() * 3)) % 4], side = q();
  if (other.len > 70 && H > 80) {
    const u = (q() - 0.5) * (other.len - 60), P = (v, z, o) => fp(other, u + v, z, o), z = hL - 22;
    if (side < 0.22) { SMOOTH(); const p = P(0, 0, -11); tube(k, P(0, z - 30, -16), [p[0], p[1], z - 24], 2, METAL, far ? 3 : 4); dish(k, p[0], p[1], z - 26, 17, Math.atan2(other.ny, other.nx), far); }
    else if (side < 0.55) { const c2 = pick(q, [WHITE, '#d9b56a', '#c47a4c', '#5d8a8e']); sail(k, P(-30, hL - 18, -3), P(30, hL + 5, -3), P(q() < 0.5 ? 34 : -34, hL * 0.55, 9), c2); SMOOTH(); tube(k, P(30, hL + 5, -3), P(30, 0, -3), 1.2, METAL, 3); }
  }

  // ---- what stands on the roofs. Kept free: the emplacements, the garrison and the flag
  const taken = [], TOP = { x: tx, y: ty, L: tw, W: td, z: top + 1.5 };
  for (const key of ['mor', 'mg', 'pak']) { const s = roofSpot(c, key); taken.push([(s.x - c.x) / Q, (s.y - c.y) / Q, 19, TOP]); }
  for (let i = 0; i < 5; i++) { const s = garrisonSpot(c, i); taken.push([(s.x - c.x) / Q, (s.y - c.y) / Q, 11, TOP]); }
  { const cx = (tb.x - c.x) / Q, cy = (tb.y - c.y) / Q; for (const sx of [-1, 1]) for (const sy of [-1, 1]) taken.push([cx + (sx * tb.hw * 0.55) / Q, cy + (sy * tb.hh * 0.55) / Q, 9, TOP]); }
  const p = dice(), spot = (A, rad, tries = 18) => { if (A.L < 2 * rad + 10 || A.W < 2 * rad + 10) return null; for (let i = 0; i < tries; i++) { const x = A.x + (p() - 0.5) * (A.L - 2 * rad - 10), y = A.y + (p() - 0.5) * (A.W - 2 * rad - 10); if (A.hole && Math.abs(x - tx) < tw / 2 + rad + 2 && Math.abs(y - ty) < td / 2 + rad + 2) continue; if (taken.some((t) => t[3] === A && Math.hypot(t[0] - x, t[1] - y) < t[2] + rad)) continue; taken.push([x, y, rad, A]); return [x, y]; } return null; };
  const away = (x, y) => Math.atan2(y - ty, x - tx);
  let s;
  for (let i = 0, n = 1 + Math.floor(p() * 2); i < n; i++) if ((s = spot(TOP, 8))) antenna(k, s[0], s[1], TOP.z, 44 + p() * 60, p, far);
  if (p() < 0.6 && (s = spot(TOP, 17))) dish(k, s[0], s[1], TOP.z, 15, away(s[0], s[1]), far);
  if (!terrace && p() < 0.8 && (s = spot(TOP, 20, 30))) geo(k, s[0], s[1], TOP.z, 19, 17, pick(p, P_OUTPOST.walls), far, p);
  if (terrace) {
    const A = { x: 0, y: 0, L: w, W: d, z: hL + 1.5, hole: true };
    let main = false;
    for (const rad of [62, 50, 40, 32, 24, 18]) if ((s = spot(A, rad, 26))) {
      const t = (c.seed >> 5) % 4;
      if (t === 0) { SMOOTH(); lathe(k, s[0], s[1], A.z, [[rad + 1, 0], [rad + 1, 4], [rad - 2, 5]], METAL2, far ? 10 : 16, { cap: false }); mt(M.steel); dome(k, s[0], s[1], A.z + 4, rad - 1, rad * 0.9, { far, n: 10, lv: rad > 24 ? 3 : 2, s: 1, c: '#e9e2d0' }); LIT(); lathe(k, s[0], s[1], A.z, [[rad * 0.3, 0], [rad * 0.2, rad * 0.45], [1, rad * 0.55]], glow, 6); }
      else if (t === 1) geo(k, s[0], s[1], A.z, rad - 2, rad * 0.85, pick(p, P_OUTPOST.walls), far, p);
      else if (t === 2) dish(k, s[0], s[1], A.z, rad * 0.85, away(s[0], s[1]), far);
      else { const R = rad, z = A.z; SMOOTH(); for (const [a, h] of [[0.3, 62], [2.4, 46], [4.5, 30]]) tube(k, [s[0] + Math.cos(a) * R, s[1] + Math.sin(a) * R, z], [s[0] + Math.cos(a) * R, s[1] + Math.sin(a) * R, z + h], 1.3, METAL, far ? 3 : 5); sail(k, [s[0] + Math.cos(0.3) * R, s[1] + Math.sin(0.3) * R, z + 62], [s[0] + Math.cos(2.4) * R, s[1] + Math.sin(2.4) * R, z + 46], [s[0] + Math.cos(4.5) * R, s[1] + Math.sin(4.5) * R, z + 30], pick(p, [WHITE, '#d9b56a', '#c47a4c'])); }
      main = true; break;
    }
    for (let i = 0, n = main ? 2 : 3; i < n; i++) if ((s = spot(A, 10))) { const t = p(); if (t < 0.4) tank(k, s[0], s[1], A.z, 8, 22 + p() * 14, pick(p, [WHITE, acc]), far); else if (t < 0.7) { SMOOTH(); for (let j = 0; j < (far ? 2 : 4); j++) { const x = s[0] - 9 + j * (far ? 18 : 6); flat(k, [x, s[1] - 8, A.z], [x, s[1] + 8, A.z], [x + 4, s[1] + 8, A.z + 18], [x + 4, s[1] - 8, A.z + 18], [-0.97, 0, 0.22], col(METAL2)); flat(k, [x + 0.6, s[1] - 8, A.z], [x + 0.6, s[1] + 8, A.z], [x + 4.6, s[1] + 8, A.z + 18], [x + 4.6, s[1] - 8, A.z + 18], [0.97, 0, -0.22], col(shade(wall, 0.9))); } } else antenna(k, s[0], s[1], A.z, 40 + p() * 30, p, far); }
  }
}

// ---- the town goals and the stalls
/** The kit turned as the house c, its size along its own axes, and the places on its roof nothing may stand on: [x, y, radius]; top: the deck of its own (c.top). */
function lay(k, c) {
  const a = ((c.turn || 0) * Math.PI) / 180, co = Math.cos(a), si = Math.sin(a), side = Math.abs(si) > 0.5, w = (2 * (side ? c.hh : c.hw)) / Q - 2, d = (2 * (side ? c.hw : c.hh)) / Q - 2;
  const at = (p) => { const x = (p.x - c.x) / Q, y = (p.y - c.y) / Q; return [x * co + y * si, -x * si + y * co]; }, tb = topBox(c), t = at(tb);
  return { k: moved(k, 0, 0, a), w, d, top: { x: t[0], y: t[1], w: (2 * (side ? tb.hh : tb.hw)) / Q, d: (2 * (side ? tb.hw : tb.hh)) / Q }, keep: [...['mor', 'mg', 'pak'].map((e) => [...at(roofSpot(c, e)), 17]), ...[0, 1, 2, 3, 4].map((i) => [...at(garrisonSpot(c, i)), 9])] };
}
const clear = (keep, x, y, r) => keep.every((e) => Math.hypot(e[0] - x, e[1] - y) > e[2] + r);

/** The hospital: white shell decks with coral edges, a slim hexagonal beacon tower with a lit cross, a ring pad to land on, a dome. */
function hospital(k0, c, far) {
  SEG = far ? 12 : 20;
  const { k, w, d, top: T, keep } = lay(k0, c), r = rng((c.seed ^ 0x40571) >>> 0), H = 58 * MAP.lift, top = 2 + c.fl * H, low = Math.max(1, Math.min(2, c.fl - 1)), zl = 2 + low * H, ch = Math.min(w, d) * 0.14;
  const uw = Math.min(w - 20, Math.max(w * 0.64, T.w + 90)), ud = Math.min(d - 20, Math.max(d * 0.62, T.d + 30)), ux = Math.max(-(w - uw) / 2, Math.min((w - uw) / 2, T.x)), uy = Math.max(-(d - ud) / 2, Math.min((d - ud) / 2, T.y));
  SMOOTH(); band(k, oct(0, 0, w + 4, d + 4, ch), 0, oct(0, 0, w - 8, d - 8, ch), 4, PLINTH); cap(k, oct(0, 0, w - 8, d - 8, ch), 4, PLINTH);
  shellBody(k, { x: 0, y: 0, w, d, ch, z0: 2, z1: zl, n: low, wall: WHITE, far, r, glow: CYAN });
  deck(k, 0, 0, zl, w, d, ch, WHITE, '#bfc3bd', RED, null, far);
  shellBody(k, { x: ux, y: uy, w: uw, d: ud, ch, z0: zl + 1.5, z1: top, n: c.fl - low, wall: WHITE, far, r, glow: CYAN });
  deck(k, ux, uy, top, uw, ud, ch, WHITE, '#b9bdb8', RED, CYAN, far);
  // the beacon: beside the upper block, on the lower deck
  const R = Math.min(30, (w - uw) * 0.34, d * 0.2), bx = (ux <= 0 ? 1 : -1) * (w / 2 - R - 8), by = d / 2 - R - 8, bz = top + 74;
  if (R > 10) { // an open tripod of struts that carries a short, wide drum with the crosses
    const C = ngon(bx, by, R * 1.25, R * 1.25, 6), D = ngon(bx, by, R * 0.8, R * 0.8, 6);
    SMOOTH(); for (let i = 0; i < 3; i++) { const t = i * 2.0944 + 0.5; tube(k, [bx + Math.cos(t) * R, by + Math.sin(t) * R, zl], [bx - Math.cos(t) * R * 0.3, by - Math.sin(t) * R * 0.3, bz - 14], 3.4, METAL, far ? 3 : 6, 2.4); }
    band(k, D, bz - 26, C, bz - 16, METAL2); band(k, C, bz - 16, C, bz + 14, RED); band(k, C, bz + 14, D, bz + 20, shade(RED, 1.1)); cap(k, D, bz + 20, METAL2); cap(k, D, bz - 26, METAL, true);
    LIT(); for (let i = 0; i < 6; i++) { patch(k, C, bz - 16, C, bz + 14, i, 0.4, 0.6, 0.12, 0.88, '#ffffff', '#ffffff', 0.8); patch(k, C, bz - 16, C, bz + 14, i, 0.18, 0.82, 0.38, 0.62, '#ffffff', '#ffffff', 1); }
    glowRing(k, D, bz - 26, C, bz - 16, 0.3, CYAN, 2);
    antenna(k, bx, by, bz + 20, 34, r, far); dish(k, bx - R * 0.4, by, bz + 20, 9, 2.2, far);
  }
  // a lit cross on the face of the lower block towards +y, over the entrance
  const f = mkFace(0, 0, w, d, 2, 0, zl), P = (u, z, o) => fp(f, u, z, o), N = [f.nx, f.ny, 0], eu = 0;
  airlock(k, f, eu, RED, CYAN, far); noteDoor(k, f, eu, 17, 3, 71, -2, RED);
  SMOOTH(); flat(k, P(eu - 30, 83, 2), P(eu + 30, 83, 2), P(eu + 30, 141, 2), P(eu - 30, 141, 2), N, col(RED)); LIT(); for (const [a, b] of [[44, 14], [14, 44]]) flat(k, P(eu - a / 2, 112 - b / 2, 3), P(eu + a / 2, 112 - b / 2, 3), P(eu + a / 2, 112 + b / 2, 3), P(eu - a / 2, 112 + b / 2, 3), N, col('#ffffff'));
  // the landing ring, cantilevered over the upper roof where no emplacement stands
  let pr = Math.min(50, ud * 0.34), px = ux - uw / 2 + pr + 6; while (pr > 26 && !clear(keep, px, uy, pr)) { pr -= 3; px -= 2; }
  if (clear(keep, px, uy, pr)) {
    SMOOTH(); const z = top + 13; for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.785; tube(k, [px + Math.cos(a) * pr * 0.6, uy + Math.sin(a) * pr * 0.6, top], [px + Math.cos(a) * pr * 0.8, uy + Math.sin(a) * pr * 0.8, z], 2.2, METAL, 4); }
    const O = ngon(px, uy, pr, pr, 12), I = ngon(px, uy, pr * 0.82, pr * 0.82, 12); band(k, I, z, O, z + 3, METAL2); band(k, O, z + 3, I, z + 5, RED); cap(k, I, z + 5, '#596066');
    glowRing(k, O, z, O, z + 3, 0.1, CYAN, 1.6); LIT(); for (const [a, b] of [[0.6, 0.2], [0.2, 0.6]]) flat(k, [px - a * pr, uy - b * pr, z + 5.6], [px + a * pr, uy - b * pr, z + 5.6], [px + a * pr, uy + b * pr, z + 5.6], [px - a * pr, uy + b * pr, z + 5.6], [0, 0, 1], col('#ffffff'));
  }
  const g = Math.min(34, (d - ud) / 2 - 4, w * 0.14); if (g > 12) { const gx = -(bx > 0 ? 1 : -1) * w * 0.3, gy = uy <= 0 ? d / 2 - g - 5 : -(d / 2 - g - 5); geo(k, gx, gy, zl + 1.5, g, g * 0.9, WHITE, far, r); if (!far) for (let i = 1; i < 3; i++) tank(k, gx + (bx > 0 ? 1 : -1) * i * (g + 12), gy, zl + 1.5, 9, 28, i % 2 ? RED : WHITE, false); }
}

/** The bazaar: a long faceted vault of ceramic and glass on dark ribs, open along its sides over lit counters; a head tower with the flat deck (c.top). */
function bazaar(k0, c, far) {
  SEG = far ? 10 : 16;
  const { k, w, d, top: T, keep } = lay(k0, c), r = rng((c.seed ^ 0xba2a) >>> 0), H = 58 * MAP.lift, top = 2 + c.fl * H, hw = Math.min(w * 0.34, Math.max(T.w + 24, 90)), end = T.x >= 0 ? 1 : -1;
  const hx = end * (w / 2 - hw / 2), x0 = end > 0 ? -w / 2 : -w / 2 + hw, x1 = end > 0 ? w / 2 - hw : w / 2, L = x1 - x0, mx = (x0 + x1) / 2, ch = Math.min(hw, d) * 0.18, wall = '#d8c094';
  SMOOTH(); band(k, oct(0, 0, w + 4, d + 4, 14), 0, oct(0, 0, w - 8, d - 8, 14), 4, PLINTH); cap(k, oct(0, 0, w - 8, d - 8, 14), 4, shade(PLINTH, 1.2));
  podBody(k, { x: hx, y: 0, w: hw, d, ch, z0: 2, z1: top, n: c.fl, wall, wall2: '#b06a3c', far, r, glow: AMBER });
  deck(k, hx, 0, top, hw, d, ch, wall, '#b9a684', '#b06a3c', CYAN, far);
  const f = mkFace(hx, 0, hw, d, 2, 0, top); airlock(k, f, 0, '#b06a3c', CYAN, far); noteDoor(k, f, 0, 17, 3, 71, -2, '#b06a3c');
  // the vault: ribs of dark metal, panels of ceramic and glass in turn
  const PROF = [[-1, 62], [-0.93, 112], [-0.55, 160], [0, 180], [0.55, 160], [0.93, 112], [1, 62]].map(([y, z]) => [y * (d / 2 - 4), Math.min(z, top + 20)]);
  const n = Math.max(3, Math.round(L / (far ? 110 : 56))), bay = L / n, cols = ['#e6dbc2', '#c07a48', '#e6dbc2', '#3f6a72'];
  for (let i = 0; i < n; i++) {
    const a = x0 + i * bay, b = a + bay;
    for (let j = 0; j < PROF.length - 1; j++) {
      const [ya, za] = PROF[j], [yb, zb] = PROF[j + 1], nn = facing([a, ya, za], [b, ya, za], [b, yb, zb], [0, ya + yb, (za + zb) / 2 - 60]), glass = j === 2 || j === 3, c0 = col(glass ? '#4f929c' : j === 1 || j === 4 ? cols[i % 4] : '#cbbb9a');
      if (glass) mt(M.glass); else SMOOTH(); flat(k, [a, ya, za], [b, ya, za], [b, yb, zb], [a, yb, zb], nn, c0);
      SMOOTH(); const under = nn.map((v) => -v); flat(k, [a, ya, za - 1.5], [b, ya, za - 1.5], [b, yb, zb - 1.5], [a, yb, zb - 1.5], under, col('#7d6a50'));
    }
  }
  for (let i = 0; i <= n; i++) {
    const x = x0 + 3 + ((L - 6) * i) / n; SMOOTH();
    for (let j = 0; j < PROF.length - 1; j++) tube(k, [x, PROF[j][0], PROF[j][1] + 1], [x, PROF[j + 1][0], PROF[j + 1][1] + 1], 2.6, METAL, far ? 3 : 5);
    for (const s of [-1, 1]) tube(k, [x, s * (d / 2 - 1), 0], [x, s * (d / 2 - 4), 63], 3.4, METAL, far ? 3 : 6, 2.4);
  }
  SMOOTH(); const ridge = PROF[3][1]; tube(k, [x0 + 3, 0, ridge + 3], [x1 - 3, 0, ridge + 3], 3.2, METAL2, far ? 3 : 6);
  if (!far) for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * bay; for (const e of [-1, 1]) flat(k, [x - 12, 0, ridge + 2], [x + 12, 0, ridge + 2], [x + 5, 0, ridge + 24], [x - 9, 0, ridge + 24], [0, e, 0], col('#d9b56a')); LIT(); tube(k, [x - 9, 0, ridge + 24], [x + 5, 0, ridge + 24], 1.1, CYAN, 3); SMOOTH(); }
  LIT(); for (const s of [-1, 1]) flat(k, [x0, s * (d / 2 - 2.5), 60], [x1, s * (d / 2 - 2.5), 60], [x1, s * (d / 2 - 2.5), 64], [x0, s * (d / 2 - 2.5), 64], [0, s, 0], col(AMBER));
  // counters with goods under the vault
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const x = x0 + (i + 0.5) * bay, y = s * (d / 2 - 20), b = bay - 14, O = oct(x, y, b, 18, 5);
    SMOOTH(); band(k, oct(x, y, b - 8, 12, 4), 3, O, 24, METAL2); cap(k, O, 24, '#e6dbc2'); glowRing(k, oct(x, y, b - 8, 12, 4), 3, O, 24, 0.8, i % 2 ? CYAN : AMBER, 2.4);
    if (!far) { SMOOTH(); for (let j = 0; j < 4; j++) { const gx = x - b * 0.33 + j * b * 0.22, c1 = pick(r, ['#e0723a', '#d9a640', '#6fa35a', '#b8433c', '#5fa8b0']); lathe(k, gx, y, 24, [[4.6, 0], [5, 6], [2.4, 9]], c1, 6); } }
  }
  // a tensile sail over the open end, on two struts
  const ex = end > 0 ? x0 : x1, out = -end * 0.5; SMOOTH();
  for (const s of [-1, 1]) tube(k, [ex - out * 24, s * (d / 2 - 4), 0], [ex, s * (d / 2 - 4), 112], 2, METAL, far ? 3 : 5);
  sail(k, [ex, -(d / 2 - 4), 112], [ex, d / 2 - 4, 112], [ex - out * 30, 0, 150], '#d9b56a');
  for (const [x, y] of [[hx - hw * 0.34, -d * 0.36], [hx + hw * 0.34, d * 0.36], [hx - hw * 0.34, d * 0.36]]) if (clear(keep, x, y, 8)) antenna(k, x, y, top + 1.5, 36 + r() * 24, r, far);
}

/** A stall, its back to the wall at -y, the way out +y: a vending pod, a counter under a sail, or a booth with a cantilevered roof disc. */
function stallOutpost(k, c) {
  SEG = 10;
  const r = rng((c.seed ^ 0x57a11) >>> 0), kind = c.seed % 3, acc = pick(r, ['#b06a3c', '#3f6a72', '#c08a3e']), glow = r() < 0.5 ? CYAN : AMBER, GOODS = ['#e0723a', '#d9a640', '#6fa35a', '#b8433c', '#5fa8b0', '#f2eee4'];
  const counter = (y, b) => { const O = oct(0, y, b, 17, 6), U = oct(0, y, b - 10, 10, 4); SMOOTH(); band(k, U, 0, O, 22, METAL, METAL2); band(k, O, 22, O, 26, '#e6dbc2'); cap(k, O, 26, '#d8ccb0'); glowRing(k, U, 0, O, 22, 0.78, glow, 2.4); SMOOTH(); for (let j = 0; j < 4; j++) lathe(k, -b * 0.32 + j * b * 0.21, y + (j % 2 ? 2 : -2), 26, [[4, 0], [4.4, 5 + r() * 4], [2, 9 + r() * 3]], pick(r, GOODS), 6); };
  if (kind === 0) { // a hexagonal pod with a serving hatch and a tilted roof plate
    const A = ngon(0, -3, 17, 12, 6), B = ngon(0, -3, 23, 15, 6), C = ngon(0, -3, 18, 12, 6);
    SMOOTH(); band(k, A, 0, B, 24, METAL, '#e6dbc2'); band(k, B, 24, B, 58, '#e6dbc2'); band(k, B, 58, C, 70, acc); cap(k, C, 70, METAL2);
    LIT(); patch(k, B, 24, B, 58, 1, 0.08, 0.92, 0.12, 0.86, '#ffcf80', '#ffe6b4'); for (const i of [0, 2]) { mt(M.glass); patch(k, B, 24, B, 58, i, 0.2, 0.8, 0.25, 0.75, '#1c3a44', '#6fa9b4'); }
    glowRing(k, B, 24, B, 58, 0, glow, 2.2);
    SMOOTH(); band(k, oct(0, 12, 36, 7, 2), 30, oct(0, 12, 36, 7, 2), 34, METAL2); cap(k, oct(0, 12, 36, 7, 2), 34, '#d8ccb0'); antenna(k, -10, -6, 70, 24, r, false); dish(k, 9, -4, 70, 7, 1.2, false);
  } else if (kind === 1) { // a counter under a tensile sail on three struts
    counter(4, 48);
    SMOOTH(); for (const [x, y, h] of [[-27, -10, 86], [27, -10, 66], [20, 16, 72]]) tube(k, [x * 0.8, y * 0.8, 0], [x, y, h], 1.6, METAL, 5);
    sail(k, [-27, -10, 86], [27, -10, 66], [20, 16, 72], pick(r, [WHITE, '#d9b56a', '#c47a4c'])); LIT(); tube(k, [-27, -10, 86], [-27, -10, 90], 2, glow, 4);
  } else { // one mast at the back carries an octagonal roof disc, lit from below
    counter(3, 44);
    SMOOTH(); tube(k, [0, -11, 0], [0, -11, 72], 3, METAL, 6); tube(k, [0, -11, 52], [0, 6, 72], 1.6, METAL, 5);
    const O = oct(0, 1, 56, 30, 11), I = oct(0, 1, 40, 20, 8);
    band(k, I, 70, O, 76, METAL2, METAL); cap(k, I, 70, METAL2, true); band(k, O, 76, I, 82, acc); cap(k, I, 82, '#e6dbc2'); glowRing(k, I, 70, O, 76, 0.55, glow, 2);
    tank(k, -20, -8, 0, 6, 24, WHITE, false); antenna(k, 10, -4, 82, 22, r, false);
  }
}
