// props-outpost.js - the pieces of the town in the scenery style "Outpost": kind (deco.js KINDS) -> (k, r) => drawing round (0, 0). Picture only.
// Every kind of decoLayout has a row (a kind without one would be drawn as a tree of the green theme). Each stays inside the radius of its piece:
// the footprint in kit units is KINDS[kind][1] / Q (R below); height is free. Only k.tn is used (moved() of smooth-kit.js places the drawing).
// Shapes of an invented far-future desert outpost: pale ceramic, dark metal, tinted panels, few cyan and amber lights (docs/packages/stil-aussenposten.md).
import { rgb, shade, mixc, pick, mt } from './world-kit.js';
import { M } from './world-mats.js';
import { rbox, lathe, ball, tube, slab, loft } from './smooth-kit.js';

export const IVORY = '#e6dccb', SAND = '#cbb9a0', WARM = '#a99e97', METAL = '#3d4149', STEEL = '#6b727d', TINT = '#2f5568', PANEL = '#26344f', ROCK = '#7d6a72', ROCK2 = '#5f5266';
export const CYAN = [0.25, 1.5, 1.7], AMBER = [2.0, 0.95, 0.18], VIOLET = '#8c7bc4', MINT = '#6fc7b4', PLUM = '#a9639a';
const S = () => mt(M.smooth), c3 = (c) => shade(c, 1), UP = [0, 0, 1];

/** A faceted spike: a prism of `n` sides from (x,y,z), leaning (dx,dy), ending in a point. Flat faces. */
export function shard(k, x, y, z, R, h, c, o = {}) {
  const n = o.n ?? 5, dx = o.dx || 0, dy = o.dy || 0, rot = o.rot || 0, waist = o.waist ?? 0.72, top = [x + dx, y + dy, z + h];
  const at = (i, f, rr) => { const a = rot + (i / n) * 6.28318; return [x + dx * f + Math.cos(a) * rr, y + dy * f + Math.sin(a) * rr, z + h * f]; };
  const lo = shade(c, 0.7), mid = c3(c), hi = shade(c, 1.35);
  for (let i = 0; i < n; i++) {
    const a = rot + ((i + 0.5) / n) * 6.28318, nn = [Math.cos(a), Math.sin(a), 0.25], nt = [Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0.7];
    const A = at(i, 0, R), B = at(i + 1, 0, R), C = at(i + 1, waist, R * 0.82), D = at(i, waist, R * 0.82);
    k.tn(A, B, C, nn, nn, nn, lo, lo, mid); k.tn(A, C, D, nn, nn, nn, lo, mid, mid); k.tn(D, C, top, nt, nt, nt, mid, mid, hi);
  }
}
/** A parabolic dish round (x,y,z): radius R, looking at azimuth az with elevation el. Pale inside, dark back, a feed on three rods. */
export function dish(k, x, y, z, R, az, el, o = {}) {
  const seg = o.seg ?? 10, depth = R * 0.3, ca = Math.cos(az), sa = Math.sin(az), ce = Math.cos(el), se = Math.sin(el);
  const f = [ca * ce, sa * ce, se], u = [-sa, ca, 0], v = [-ca * se, -sa * se, ce];
  const P = (i, t) => { const a = (i / seg) * 6.28318, c = Math.cos(a) * R * t, s = Math.sin(a) * R * t, d = depth * t * t; return [x + u[0] * c + v[0] * s + f[0] * d, y + u[1] * c + v[1] * s + f[1] * d, z + u[2] * c + v[2] * s + f[2] * d]; };
  const N = (i, t, sg) => { const a = (i / seg) * 6.28318, c = Math.cos(a), s = Math.sin(a), q = (2 * depth * t) / R, n = [f[0] - (u[0] * c + v[0] * s) * q, f[1] - (u[1] * c + v[1] * s) * q, f[2] - (u[2] * c + v[2] * s) * q], l = Math.hypot(...n) * sg; return n.map((w) => w / l); };
  const front = rgb(o.c ?? IVORY), rim = shade(front, 0.82), back = rgb(o.back ?? STEEL);
  for (const [sg, c0, c1] of [[1, rim, front], [-1, back, back]]) for (const [t0, t1] of [[0, 0.55], [0.55, 1]]) for (let i = 0; i < seg; i++) {
    const A = P(i, t0), B = P(i, t1), C = P(i + 1, t1), D = P(i + 1, t0), cc0 = t0 ? front : c0, cc1 = sg > 0 && t1 === 1 ? rim : c1;
    k.tn(A, B, C, N(i, t0, sg), N(i, t1, sg), N(i + 1, t1, sg), cc0, cc1, cc1); if (t0) k.tn(A, C, D, N(i, t0, sg), N(i + 1, t1, sg), N(i + 1, t0, sg), cc0, cc1, cc0);
  }
  const F = [x + f[0] * R * 0.75, y + f[1] * R * 0.75, z + f[2] * R * 0.75];
  for (const i of [0, 1, 2]) tube(k, P((i / 3) * seg, 0.96), F, R * 0.02, METAL, 3);
  ball(k, F[0], F[1], F[2], R * 0.1, R * 0.1, R * 0.1, AMBER, { plain: true, dark: 0 });
}
/** A lattice mast: n legs that draw together, rings and diagonals, a beacon; panels: sector antennas near the top. */
export function lattice(k, x, y, z, R, h, o = {}) {
  const n = o.n ?? 3, lv = o.lv ?? 4, t = o.t ?? R * 0.09, c = o.c ?? METAL, top = o.top ?? 0.3;
  const P = (i, f) => { const a = (i / n) * 6.28318 + (o.rot || 0), rr = R * (1 - (1 - top) * f); return [x + Math.cos(a) * rr, y + Math.sin(a) * rr, z + h * f]; };
  for (let i = 0; i < n; i++) { tube(k, P(i, 0), P(i, 1), t, c, 3, t * 0.6); for (let j = 0; j < lv; j++) { tube(k, P(i, j / lv), P(i + 1, (j + 1) / lv), t * 0.45, c, 3); tube(k, P(i, (j + 1) / lv), P(i + 1, (j + 1) / lv), t * 0.45, c, 3); } }
  tube(k, [x, y, z + h], [x, y, z + h * 1.22], t * 0.7, STEEL, 4, t * 0.3);
  if (o.panels !== false) for (let i = 0; i < 3; i++) { const a = (i / 3) * 6.28318 + 0.5, m = [x + Math.cos(a) * R * 0.62, y + Math.sin(a) * R * 0.62, z + h * 0.9]; slab(k, m, [-Math.sin(a) * R * 0.14, Math.cos(a) * R * 0.14, 0], [0, 0, h * 0.075], R * 0.1, IVORY, STEEL); }
  ball(k, x, y, z + h * 1.24, t * 1.9, t * 1.9, t * 1.9, o.light ?? AMBER, { plain: true, dark: 0 });
}
/** A ring of light round a post. */
const band = (k, x, y, z, R, h, c = CYAN, seg = 8) => lathe(k, x, y, z, [[R, 0], [R, h]], c, seg, { cap: false });

/** A cargo pod: a chamfered box with dark corner frame and a light on its front. */
function pod(k, x, y, z, l, w, h, da, body) {
  S(); rbox(k, x, y, z, l, w, h, body, { r: Math.min(l, w) * 0.28, b: h * 0.22, seg: 1, da, top: shade(body, 1.06) });
  rbox(k, x, y, z + h * 0.36, l + 0.7, w + 0.7, h * 0.17, METAL, { r: Math.min(l, w) * 0.3, b: 0.1, seg: 1, da });
  const c = Math.cos(da), s = Math.sin(da), p = (u, v, zz) => [x + u * c - v * s, y + u * s + v * c, zz], e = w / 2 + 0.6, cy = rgb(CYAN), n = [-s, c, 0];
  const A = p(-l * 0.18, e, z + h * 0.6), B = p(l * 0.18, e, z + h * 0.6), C = p(l * 0.18, e, z + h * 0.72), D = p(-l * 0.18, e, z + h * 0.72);
  k.tn(A, B, C, n, n, n, cy, cy, cy); k.tn(A, C, D, n, n, n, cy, cy, cy);
}
/** An energy cell: a dark drum with a glowing ring and a pale cap. */
function cell(k, x, y, z, R, h, glow) { S(); lathe(k, x, y, z, [[R * 0.85, 0], [R, h * 0.1], [R, h * 0.82], [R * 0.7, h]], METAL, 8, { cap: STEEL }); band(k, x, y, z + h * 0.5, R * 1.03, h * 0.12, glow); lathe(k, x, y, z + h, [[R * 0.4, 0], [R * 0.3, h * 0.14]], IVORY, 6); }
/** A group of crystals. */
function crystals(k, x, y, r, R, h, n, col) { S(); for (let i = 0; i < n; i++) { const a = i * 2.39996 + r(), e = i ? R * (0.35 + r() * 0.3) : 0, s = i ? 0.55 + r() * 0.35 : 1, lean = i ? R * 0.28 : R * 0.08; shard(k, x + Math.cos(a) * e, y + Math.sin(a) * e, 0, R * 0.3 * s, h * s, col, { dx: Math.cos(a) * lean, dy: Math.sin(a) * lean, rot: r() * 6, n: 5 }); } }
/** Faceted boulders. */
function boulders(k, r, R) { S(); for (const [x, y, s] of [[0, 0, 1], [R * 0.45, R * 0.3, 0.55], [-R * 0.42, R * 0.3, 0.45]]) shard(k, x, y, -1, R * 0.5 * s, R * 0.85 * s, mixc(ROCK, ROCK2, r()), { n: 6, waist: 0.6, rot: r() * 6, dx: (r() - 0.5) * R * 0.2, dy: (r() - 0.5) * R * 0.2 }); }
/** An odd plant of the outpost: curved stalks that carry glowing bulbs. */
function bulbs(k, r, R, h, n, col) {
  S(); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + r(), e = R * (0.35 + r() * 0.4), z = h * (0.55 + r() * 0.45), m = [Math.cos(a) * e * 0.35, Math.sin(a) * e * 0.35, z * 0.65], t = [Math.cos(a) * e, Math.sin(a) * e, z];
    tube(k, [0, 0, 0], m, 1.3, '#4d6a6e', 3, 0.9); tube(k, m, t, 0.9, '#4d6a6e', 3, 0.5); ball(k, t[0], t[1], t[2], 2.6, 2.6, 3.4, col, { plain: true, dark: 0.3 }); }
  lathe(k, 0, 0, 0, [[R * 0.4, 0], [R * 0.25, 3]], ROCK2, 7);
}
/** A condenser: cooling fins stacked on a core. */
function fins(k, x, y, R, h, n = 6) {
  S(); lathe(k, x, y, 0, [[R * 0.6, 0], [R * 0.45, h * 0.14], [R * 0.2, h * 0.2], [R * 0.2, h * 0.94]], METAL, 8);
  for (let i = 0; i < n; i++) { const z = h * (0.28 + (i / n) * 0.66), w = R * (1 - (i / n) * 0.45); lathe(k, x, y, z, [[R * 0.2, 0], [w, h * 0.012], [w, h * 0.035], [R * 0.2, h * 0.05]], i % 2 ? IVORY : SAND, 10, { cap: false }); }
  lathe(k, x, y, h * 0.94, [[R * 0.34, 0], [R * 0.2, h * 0.06]], IVORY, 8); ball(k, x, y, h * 1.03, 2, 2, 2, CYAN, { plain: true, dark: 0 });
}
/** A dish on a pedestal. */
function dishPost(k, x, y, r, R, h, seg = 10) { S(); lathe(k, x, y, 0, [[R * 0.55, 0], [R * 0.5, 2.5], [R * 0.16, h * 0.3], [R * 0.13, h]], SAND, 8, { cap: false }); ball(k, x, y, h, R * 0.22, R * 0.22, R * 0.22, METAL, { plain: true, dark: 0.3 }); dish(k, x, y, h + R * 0.25, R, r() * 6.283, 0.55 + r() * 0.45, { seg }); }
/** A light post: a slim mast with a flat head towards +x. */
function lightPost(k, h, arm, glow) { S(); lathe(k, 0, 0, 0, [[3, 0], [2.2, 4], [1.1, 7], [0.9, h]], METAL, 6); tube(k, [0, 0, h], [arm, 0, h + 3], 0.9, METAL, 4); lathe(k, arm, 0, h + 1.5, [[2, 0], [4.2, 1.2], [3, 2.8]], IVORY, 8); lathe(k, arm, 0, h + 0.4, [[1.8, 0], [2.6, 1]], glow, 8, { cap: false }); ball(k, arm, 0, h + 0.4, 2.2, 2.2, 1.1, glow, { plain: true, dark: 0 }); band(k, 0, 0, h * 0.55, 1.5, 2, glow, 6); }
/** A barrier of faceted ceramic blocks along x. */
function barrier(k, l, da = 0) { S(); loft(k, 0, 0, l, 9, 2.5, 1, da, [[0, -0.5, 0, METAL], [4, 0, 0, METAL], [4, 0.5, 0, SAND], [11, 2.6, 0.45, IVORY]], IVORY); rbox(k, 0, 0, 6.2, l * 0.62, 8.4, 1.5, CYAN, { r: 0.7, b: 0.1, seg: 1, da }); }
/** A spar lying or standing between two points: a ceramic beam with metal collars. */
const beam = (k, A, B, R) => { tube(k, A, B, R, SAND, 6, R * 0.85); for (const t of [0.12, 0.88]) { const P = A.map((q, i) => q + (B[i] - q) * t), Q2 = A.map((q, i) => q + (B[i] - q) * (t + 0.05)); tube(k, P, Q2, R * 1.3, METAL, 6); } };

/** A tall antenna that shows between the houses (2 to 3 storeys): footprint R on the ground, a thick shaft, and high above it a head that may
 *  reach a little further (0: ring decks, 1: a great dish, 2: sector panels) with a glowing tip. */
function antenna(k, r, R, h, head) {
  const glow = r() < 0.5 ? CYAN : AMBER, a0 = r() * 6.283, w = R * 0.68, H = Math.max(R, 9); S(); // H: the head, high above everything, may be wider than a slim foot
  lathe(k, 0, 0, 0, [[R, 0], [R * 0.92, 3], [w, 9]], IVORY, 8, { cap: METAL });
  for (let i = 0; i < 3; i++) { const a = a0 + i * 2.094; tube(k, [Math.cos(a) * R * 0.92, Math.sin(a) * R * 0.92, 2], [0, 0, h * 0.28], 1.3, STEEL, 3); }
  lathe(k, 0, 0, 8, [[w, 0], [w * 0.7, h - 8]], METAL, 6);
  for (const f of [0.3, 0.55]) lathe(k, 0, 0, h * f, [[w * 1.05, 0], [w * 1.0, h * 0.07]], IVORY, 6, { cap: false });
  const deck = (z, W, c) => { lathe(k, 0, 0, z, [[2, 0], [W, 3], [W, 12], [2, 16]], IVORY, 10, { cap: false }); band(k, 0, 0, z + 5, W + 0.4, 5.5, c, 10); };
  if (head === 0) { deck(h * 0.72, H * 2.1, glow); deck(h * 0.9, H * 1.5, glow); }
  else if (head === 1) { deck(h * 0.66, H * 1.4, glow); ball(k, 0, 0, h, 6, 6, 6, STEEL, { plain: true, dark: 0.3 }); dish(k, Math.cos(a0) * 7, Math.sin(a0) * 7, h + 6, H * 2.4, a0, 0.6, { seg: 12 }); }
  else { deck(h * 0.64, H * 1.5, glow); for (let i = 0; i < 3; i++) { const a = a0 + i * 2.094, c = Math.cos(a), s = Math.sin(a), m = [c * H * 1.6, s * H * 1.6, h * 0.89]; tube(k, [0, 0, h * 0.89], m, 2, METAL, 3); slab(k, m, [-s * H * 0.75, c * H * 0.75, 0], [0, 0, h * 0.11], 3.5, IVORY, STEEL); } }
  tube(k, [0, 0, h - 2], [0, 0, h * 1.2], 2.6, METAL, 4, 1.2);
  ball(k, 0, 0, h * 1.2 + 5, 8.5, 8.5, 10, glow, { plain: true, dark: 0 });
}

export const yardLamp = (k, r) => lightPost(k, 46 + r() * 4, 9, r() < 0.5 ? AMBER : CYAN);

export const DRAW_OUTPOST = {
  // ---- where palms and trees stood: masts, pylons, condensers, dishes
  palm(k, r) { // the common piece of the open field: a bulky fin tower or a lattice mast with a pale deck, as wide as its radius allows
    if (r() < 0.36) return antenna(k, r, 9.5, 250 + r() * 90, Math.floor(r() * 3)); // about a third stand tall: the field is no forest
    const q = r(), h = 74 + r() * 30; S(); lathe(k, 0, 0, 0, [[9.5, 0], [9, 3], [5, 7]], SAND, 8, { cap: METAL });
    if (q < 0.55) { lathe(k, 0, 0, 6, [[3.6, 0], [2.4, h * 0.9]], METAL, 6); for (let i = 0; i < 4; i++) { const z = h * (0.46 + i * 0.15), w = 9.5 - i * 1.1; lathe(k, 0, 0, z, [[2.5, 0], [w, 1.4], [w, 4.6], [3, 7]], i % 2 ? SAND : IVORY, 9, { cap: i === 3 ? IVORY : false }); } band(k, 0, 0, h * 0.46 + 2.4, 9.75, 1.6, CYAN, 9); tube(k, [0, 0, h * 0.9], [0, 0, h * 1.2], 0.9, STEEL, 4, 0.4); ball(k, 0, 0, h * 1.2, 2, 2, 2.4, AMBER, { plain: true, dark: 0 }); }
    else { lattice(k, 0, 0, 5, 8.6, h, { lv: 4, t: 1.35, rot: r() * 6, c: STEEL }); lathe(k, 0, 0, 5 + h * 0.66, [[2, 0], [9.4, 1.5], [9.4, 4], [2, 5]], IVORY, 9); band(k, 0, 0, 5 + h * 0.66 + 2, 9.6, 1.2, AMBER, 9); }
  },
  datePalm(k, r) { // an energy pylon: a tapering shaft with ring decks
    const h = 270 + r() * 80; S(); lathe(k, 0, 0, 0, [[9.4, 0], [7, 7], [3.4, h * 0.3], [2, h * 0.78], [3, h * 0.82], [0.6, h]], IVORY, 8);
    for (const [f, R] of [[0.42, 8.5], [0.6, 6.8], [0.82, 5.6]]) { lathe(k, 0, 0, h * f, [[2, 0], [R, 1.6], [R, 3], [2, 4]], METAL, 10, { cap: false }); band(k, 0, 0, h * f + 1.7, R + 0.25, 1.1, CYAN, 10); }
    ball(k, 0, 0, h + 1.5, 1.8, 1.8, 2.4, CYAN, { plain: true, dark: 0 });
  },
  yardPalm(k, r) { antenna(k, r, 9.4, 260 + r() * 90, r() < 0.5 ? 2 : 0); },
  tree(k, r) { antenna(k, r, 13, 280 + r() * 90, r() < 0.6 ? 1 : 0); },
  grove(k, r) { // a small array: three dishes, a mast and a crystal outcrop on one field
    const t = r() * 6.283;
    for (let i = 0; i < 3; i++) { const a = t + i * 2.094; dishPost(k, Math.cos(a) * 26, Math.sin(a) * 26, r, 13, 24 + r() * 14); tube(k, [0, 0, 1], [Math.cos(a) * 24, Math.sin(a) * 24, 1], 1.4, METAL, 3); }
    antenna(k, r, 12, 330 + r() * 60, 1); pod(k, Math.cos(t + 1) * 25, Math.sin(t + 1) * 25, 0, 17, 11, 9, t, SAND); crystals(k, Math.cos(t + 3.1) * 28, Math.sin(t + 3.1) * 28, r, 11, 20, 3, VIOLET);
  },
  // ---- plants and stones
  bush(k, r) { if (r() < 0.55) crystals(k, 0, 0, r, 10, 15 + r() * 8, 4, pick(r, [VIOLET, MINT, PLUM])); else bulbs(k, r, 10, 19, 5, pick(r, ['#9fe8d8', '#d79ad0', '#f0c27a'])); },
  plant(k, r) { // a hexagon planter with blades
    S(); lathe(k, 0, 0, 0, [[6.4, 0], [8.4, 5.5], [7, 5.5], [6.6, 4.2]], IVORY, 6, { cap: METAL });
    const col = pick(r, [MINT, PLUM, VIOLET]); for (let i = 0; i < 7; i++) { const a = i * 0.898 + r(), e = i ? 3.5 : 0; shard(k, Math.cos(a) * e, Math.sin(a) * e, 4, 1.7, 9 + r() * 8, col, { n: 3, dx: Math.cos(a) * e * 0.8, dy: Math.sin(a) * e * 0.8 }); }
  },
  stones(k, r) { boulders(k, r, 20); crystals(k, -3, -7, r, 10, 22 + r() * 10, 4, pick(r, [VIOLET, MINT])); },
  // ---- cargo
  crate(k, r) { const da = (r() - 0.5) * 0.6, c = pick(r, [IVORY, SAND, WARM]); pod(k, 0, 0, 0, 13, 10, 9, da, c); if (r() < 0.35) pod(k, 0.5, -0.5, 9, 9, 8, 6.5, da + 0.4, pick(r, [IVORY, SAND])); },
  barrel(k, r) { cell(k, 0, 0, 0, 5.6, 13, r() < 0.7 ? CYAN : AMBER); if (r() < 0.3) cell(k, 4, 3, 0, 2.6, 7, AMBER); },
  jar(k, r) { S(); for (let i = 0; i < 3; i++) { const a = i * 2.094 + r(); lathe(k, Math.cos(a) * 4.2, Math.sin(a) * 4.2, 0, [[2, 0], [3.3, 2], [3.3, 9], [2, 11.5], [1, 12.5]], i ? IVORY : STEEL, 7); band(k, Math.cos(a) * 4.2, Math.sin(a) * 4.2, 6, 3.45, 1.1, CYAN, 7); } },
  sacks(k, r) { S(); const c = pick(r, [WARM, SAND]); for (const [x, y, z] of [[-4, -1.5, 0], [3.6, -2, 0], [0, 4, 0], [0, 0, 6]]) { lathe(k, x, y, z, [[3.4, 0], [4.1, 0.9], [4.1, 5], [3.4, 6]], c, 6, { rot: r(), cap: METAL }); } },
  baskets(k, r) { const da = r() * 6.28; pod(k, -3.5, 0, 0, 7, 9, 5.5, da, SAND); pod(k, 4, 1.5, 0, 7, 8, 7, da + 0.3, IVORY); if (r() < 0.6) cell(k, 0, -5, 0, 2.6, 6, CYAN); },
  // ---- barriers and walls
  sandbags(k) { barrier(k, 31); },
  mudWall(k, r) { // a conduit run: two anchor blocks and pipes on saddles
    S(); for (const s of [-1, 1]) { rbox(k, s * 29, 0, 0, 10, 14, 20, IVORY, { r: 3, b: 3, seg: 1 }); band(k, s * 29, 0, 20, 2.4, 3, s > 0 ? AMBER : CYAN, 6); }
    tube(k, [-27, -2.5, 8], [27, -2.5, 8], 3.2, STEEL, 7); tube(k, [-27, 3, 5], [27, 3, 5], 2, METAL, 6); tube(k, [-27, 0, 15], [27, 0, 15], 1.3, SAND, 5);
    for (const x of [-13, 0, 13]) rbox(k, x + (r() - 0.5) * 3, 0, 0, 3.5, 11, 8, WARM, { r: 1, seg: 1 });
  },
  brokenWall(k, r) { S(); beam(k, [-18, -4, 3], [2, -1, 4], 3.4); beam(k, [5, 3, 1], [17, -6, 13 + r() * 5], 3); rbox(k, -6, 8, 0, 11, 7, 6, WARM, { r: 1.5, b: 2, seg: 1, da: r() * 3 }); shard(k, 10, 8, 0, 4, 8, ROCK, { rot: r() * 6 }); },
  hedgehog(k, r) { S(); const t = r() * 6; for (let i = 0; i < 3; i++) { const a = t + i * 2.094, c = Math.cos(a) * 11, s = Math.sin(a) * 11; tube(k, [c, s, 0], [-c * 0.8, -s * 0.8, 20], 1.9, METAL, 5); ball(k, -c * 0.8, -s * 0.8, 20.5, 2.3, 2.3, 2.3, AMBER, { plain: true, dark: 0.3 }); ball(k, c, s, 1.5, 3, 3, 2.2, IVORY, { plain: true }); } },
  clothesLine(k, r) { // where a line was strung: a power feed between two insulator posts
    S(); for (const x of [-16, 16]) { lathe(k, x, 0, 0, [[2.6, 0], [1.6, 3], [1, 22]], METAL, 6); for (const z of [15, 19]) lathe(k, x, 0, z, [[1, 0], [2.3, 0.8], [1, 1.6]], IVORY, 8, { cap: false }); ball(k, x, 0, 23, 1.6, 1.6, 1.6, CYAN, { plain: true, dark: 0 }); }
    for (const z of [20.5, 16.5]) { tube(k, [-16, 0, z], [0, 0, z - 2.5 - r()], 0.45, STEEL, 3); tube(k, [0, 0, z - 2.5], [16, 0, z], 0.45, STEEL, 3); }
    cell(k, 0, 4, 0, 4, 8, CYAN);
  },
  // ---- vehicles and stations
  cart(k, r) { // a parked hover sled: a wedge hull over two glowing pads, its deck loaded
    S(); const body = pick(r, [IVORY, SAND, '#b9c4c4']);
    for (const x of [-8, 8]) { lathe(k, x, 0, 1.5, [[3.5, 0], [5.6, 1.2], [4, 2.8]], METAL, 8, { cap: false }); lathe(k, x, 0, 0.4, [[2.4, 0], [3.8, 1.2]], CYAN, 8, { cap: false }); }
    loft(k, 0, 0, 31, 14, 5, 2, 0, [[4, 2.5, -0.5, METAL], [6, 0, 0, shade(body, 0.85)], [9.5, 0.3, 0.2, body], [10.5, 2, 0.9, body]], body, METAL);
    rbox(k, 7, 0, 10.5, 9, 9, 4.5, TINT, { r: 3, b: 2.5, seg: 1 }); pod(k, -6, 0, 10.5, 9, 8, 5, (r() - 0.5) * 0.4, pick(r, [WARM, SAND]));
    rbox(k, -15.4, 0, 7, 1.2, 8, 2, AMBER, { r: 0.4, b: 0.1, seg: 1 });
  },
  carWreck(k, r) { // a hauler that will not lift again: tilted hull, a torn-off pod and scattered plates
    S(); const tilt = 4 + r() * 3;
    slab(k, [-3, 0, 7], [18, 0, tilt], [0, 10, 1.5], 6.5, '#8b8078', METAL); slab(k, [-9, -1, 15], [7, 1, tilt * 0.4], [-0.6, 7, 1], 6, '#5b5a60', METAL);
    slab(k, [8, 0, 9 + tilt * 0.6], [4, 0, tilt * 0.25], [0, 6.5, 1], 1, TINT, METAL);
    lathe(k, -16, 9, 0, [[3, 0], [5.4, 1.5], [3.6, 3.5]], METAL, 8); lathe(k, 17, -12, 0, [[4, 0], [5, 2], [3, 3]], '#4a4448', 7);
    for (let i = 0; i < 4; i++) { const a = r() * 6.283; slab(k, [Math.cos(a) * 20, Math.sin(a) * 18, 0.8], [4, r() * 3, 1], [-r() * 2, 2.6, 0.4], 0.8, pick(r, [WARM, '#6a6066', SAND]), METAL); }
    shard(k, 2, -6, 8, 2, 12, METAL, { n: 3, dx: 7, dy: -5 });
  },
  camp(k, r) { // a field station: a capsule on legs, a panel and a small mast
    S(); for (const x of [-9, 9]) for (const y of [-7, 7]) tube(k, [x * 1.35, y * 1.45, 0], [x, y * 0.6, 11], 1.3, METAL, 4);
    loft(k, -2, 0, 28, 17, 8, 3, 0, [[9, 3.5, -0.7, METAL], [13, 0.4, -0.2, SAND], [19, 0, 0.1, IVORY], [24, 2.5, 0.6, IVORY], [26, 6.5, 0.95, IVORY]], IVORY, METAL);
    band(k, -2, 0, 26, 5, 1.6, SAND, 8); rbox(k, 4, 0, 16.5, 10, 17.6, 3.2, TINT, { r: 1.4, b: 0.1, seg: 1 }); rbox(k, -10, 0, 17, 3, 17.6, 1.4, CYAN, { r: 0.6, b: 0.1, seg: 1 });
    lattice(k, 22, -12, 0, 5, 52 + r() * 14, { lv: 4, t: 0.65, panels: false });
    slab(k, [7, 20, 9], [11, 0, 0], [0, 6, 4], 0.9, PANEL, IVORY); tube(k, [7, 20, 0], [7, 20, 9], 1.1, METAL, 4);
    pod(k, -20, 14, 0, 11, 9, 8, r() * 3, WARM); cell(k, -22, -13, 0, 4.5, 11, AMBER);
  },
  tarpShelter(k, r) { // a shed of angled ceramic plates over its stores
    S(); for (const x of [-17, 17]) for (const y of [-12, 12]) tube(k, [x, y, 0], [x * 0.85, y * 0.8, y > 0 ? 24 : 18], 1.3, METAL, 5);
    for (const s of [-1, 1]) slab(k, [s * 9.6, 0, 23], [9, 0, -s * 1.8], [0, 13.5, 3.4], 1.4, IVORY, STEEL);
    tube(k, [0, -13, 21], [0, 13, 28], 1, CYAN, 4); pod(k, -8, 0, 0, 13, 10, 9, r() * 0.5, SAND); pod(k, 8, 2, 0, 11, 10, 8, -r() * 0.5, WARM);
  },
  // ---- small technical pieces
  lantern(k, r) { if (r() < 0.3) antenna(k, r, 4.3, 240 + r() * 80, Math.floor(r() * 3)); else yardLamp(k, r); }, // some street lamps are radio masts
  signPost(k, r) { antenna(k, r, 5.2, 230 + r() * 70, r() < 0.5 ? 2 : 0); }, // a slim radio mast by the way
  well(k, r) { // a cistern hub: a low faceted dome with feed pipes and a ring of light (no collector mast)
    S(); lathe(k, 0, 0, 0, [[16, 0], [16, 4], [12, 5]], SAND, 8, { cap: false }); lathe(k, 0, 0, 5, [[12, 0], [9, 5], [4, 7.5], [3.6, 9]], IVORY, 8, { cap: METAL }); band(k, 0, 0, 4.2, 14.2, 1, CYAN, 8);
    const t = r() * 6; for (let i = 0; i < 3; i++) { const a = t + i * 2.094, c = Math.cos(a), s = Math.sin(a); tube(k, [c * 13, s * 13, 3], [c * 20, s * 20, 3], 2, STEEL, 6); lathe(k, c * 19, s * 19, 0, [[2.6, 0], [2.6, 7]], METAL, 6); }
  },
  coop(k, r) { // a drone dock with a resting drone
    S(); lathe(k, 0, 0, 0, [[15, 0], [13.5, 4]], WARM, 6, { cap: STEEL }); band(k, 0, 0, 1.5, 14.9, 1, AMBER, 6);
    const a = r() * 6.28, c = Math.cos(a), s = Math.sin(a); for (const [u, v] of [[c, s], [-s, c], [-c, -s], [s, -c]]) { tube(k, [0, 0, 9], [u * 8, v * 8, 10], 0.9, METAL, 3); lathe(k, u * 8, v * 8, 10, [[3.4, 0], [3.4, 1]], PANEL, 7); }
    ball(k, 0, 0, 8.5, 4.5, 4.5, 3, IVORY, { plain: true }); tube(k, [0, 0, 4], [0, 0, 7], 1.2, METAL, 4); tube(k, [-11, -5, 0], [-11, -5, 16], 0.6, METAL, 3); ball(k, -11, -5, 17, 1.4, 1.4, 1.4, CYAN, { plain: true, dark: 0 });
  },
  hayStack(k, r) { // a solar array: three tilted panels on struts
    S(); const t = (r() - 0.5) * 0.3; for (let i = -1; i <= 1; i++) { const y = i * 11 + t * 4; tube(k, [-9, y, 0], [-9, y, 7], 0.9, METAL, 3); tube(k, [9, y, 0], [9, y, 7], 0.9, METAL, 3); slab(k, [0, y, 11], [11.5, t * 4, 0], [0, 4.6, 3.6], 1, PANEL, IVORY); slab(k, [0, y, 11.25], [0.45, 0, 0], [0, 4.6, 3.6], 0, CYAN); }
  },
  clayOven(k, r) { // a heat exchanger: fins round a glowing core
    S(); lathe(k, 0, 0, 0, [[11, 0], [11, 3], [7, 5], [6, 14], [3.5, 17]], METAL, 8, { cap: AMBER });
    const t = r(); for (let i = 0; i < 8; i++) { const a = t + (i / 8) * 6.283, c = Math.cos(a), s = Math.sin(a); slab(k, [c * 10, s * 10, 8], [c * 4.5, s * 4.5, 0], [0, 0.01, 6], 1.2, i % 2 ? IVORY : SAND, STEEL); }
    band(k, 0, 0, 12, 6.6, 1.4, AMBER, 8);
  },
  trough(k) { S(); rbox(k, 0, 0, 0, 22, 9, 7, IVORY, { r: 3, b: 1.5, seg: 1, top: CYAN }); for (const x of [-7, 0, 7]) rbox(k, x, 0, 0, 1.8, 10, 8.2, METAL, { r: 0.6, seg: 1 }); },
  rugStand(k, r) { // a relay cabinet with two small dishes
    S(); rbox(k, 0, 0, 0, 15, 8, 17, SAND, { r: 2, b: 2, seg: 1 }); for (let i = 0; i < 3; i++) rbox(k, 0, 0.2, 4 + i * 4, 11, 8.2, 1, i === 1 ? CYAN : METAL, { r: 0.3, b: 0.1, seg: 1 });
    dish(k, -4, 0, 21, 4.5, r() * 6, 0.7, { seg: 8 }); tube(k, [-4, 0, 16], [-4, 0, 21], 0.7, METAL, 3); tube(k, [5, 0, 17], [5, 0, 32], 0.5, METAL, 3); ball(k, 5, 0, 32.5, 1.2, 1.2, 1.2, AMBER, { plain: true, dark: 0 });
  },
  firePit(k) { S(); lathe(k, 0, 0, 0, [[10, 0], [9, 3.5], [6.5, 3.5], [6, 2]], METAL, 8, { cap: false }); lathe(k, 0, 0, 2, [[5.8, 0], [4, 1.4]], AMBER, 8); shard(k, 0, 0, 3, 2.4, 8, AMBER, { n: 4 }); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.4; tube(k, [Math.cos(a) * 9.5, Math.sin(a) * 9.5, 3], [Math.cos(a) * 6, Math.sin(a) * 6, 10], 0.8, STEEL, 3); } },
  tyrePile(k, r) { // spare coil rings
    S(); const ring = (x, y, z) => { lathe(k, x, y, z, [[3.5, 0], [6, 0.4], [6, 2.6], [3.5, 3]], METAL, 9, { cap: false }); lathe(k, x, y, z + 0.9, [[6.1, 0], [6.1, 1.1]], '#b7744a', 9, { cap: false }); };
    ring(-3, -2, 0); ring(-3 + r(), -2, 3); ring(-3, -2 + r(), 6); ring(5, 4, 0);
  },
};

// ---------- the large map (city.$zones): the same pieces at the places of the simulation, drawn to the size of a man of 2 m (68 field units).
// The old map of this style keeps DRAW_OUTPOST. Radii of the rules stay; only the picture grows.
const M1 = 34 / 1.15; // one metre in kit units (34 field units, Q = 1.15)
const BARK = '#b9a18f', LEAF = ['#4f8a7c', '#5f9d86', '#3f7a78', '#77a58a'], BLOSSOM = ['#9a6d9c', '#b57f9e'];

/** A tree of the outpost: a pale leaning trunk, a few boughs, flat pads of foliage high above the heads and the turrets. H: height, C: width of the crown (metres). */
export function outpostTree(k, r, H, C) {
  const h = H * M1, R = (C * M1) / 2, lean = r() * 6.283, tx = Math.cos(lean) * R * 0.12, ty = Math.sin(lean) * R * 0.12, fork = h * 0.42, t = [tx, ty, fork];
  const leaf = pick(r, r() < 0.2 ? BLOSSOM : LEAF);
  S(); lathe(k, 0, 0, 0, [[9.5, 0], [6.5, 7], [5.5, fork * 0.6], [4.5, fork]], BARK, 7, { dx: tx, dy: ty, cap: false });
  const pad = (x, y, z, w, th, c) => lathe(k, x, y, z, [[w * 0.12, 0, shade(c, 0.55)], [w * 0.82, th * 0.12, shade(c, 0.72)], [w, th * 0.4, shade(c, 0.95)], [w * 0.66, th * 0.82, shade(c, 1.18)], [w * 0.08, th, shade(c, 1.3)]], c, 9, { rot: r() * 6, cap: false });
  const n = 5, a0 = r() * 6.283;
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * 6.283 + (r() - 0.5) * 0.5, e = R * (0.5 + r() * 0.14), z = h * (0.66 + r() * 0.16), end = [tx + Math.cos(a) * e, ty + Math.sin(a) * e, z];
    tube(k, t, end, 3.6, BARK, 5, 1.6);
    pad(end[0], end[1], z - 4, R * (0.4 + r() * 0.1), h * (0.09 + r() * 0.03), mixc(leaf, pick(r, LEAF), r() * 0.35));
  }
  tube(k, t, [tx * 1.4, ty * 1.4, h * 0.86], 3.4, BARK, 5, 1.6); pad(tx * 1.4, ty * 1.4, h * 0.84, R * 0.55, h * 0.16, shade(leaf, 1.05));
}
/** The drawing k, stretched by sxy across and sz upwards. */
function grown(k, sxy, sz) {
  const p = (v) => [v[0] * sxy, v[1] * sxy, v[2] * sz, v[3] || 0], n = (v) => { const a = v[0] / sxy, b = v[1] / sxy, c = v[2] / sz, l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l]; };
  return { S: k.S, tn: (a, b, c, na, nb, nc, ...cols) => k.tn(p(a), p(b), p(c), n(na), n(nb), n(nc), ...cols) };
}
/** kind: [across, up]; what is not named keeps its size (masts and pylons are tall already). */
/** A date palm: a leaning ringed trunk and a crown of drooping fronds. H in metres. */
function desertPalm(k, r, H) {
  const top = H * M1, lx = (r() - 0.5) * top * 0.22, ly = (r() - 0.5) * top * 0.22, P = (t) => [lx * t * t, ly * t * t, top * t];
  mt(M.smooth);
  for (let i = 0; i < 6; i++) { const A = P(i / 6), B = P((i + 1) / 6), R = 9 - i * 0.7; tube(k, A, B, R, i % 2 ? '#9a7450' : '#a9835c', 6, R * 0.8); }
  const C = P(1), turn = r() * 6.283;
  for (let i = 0; i < 10; i++) {
    const a = turn + (i / 10) * 6.283 + r() * 0.25, up = i % 2 ? 0.42 : 0.1, L = (2.3 + r() * 0.7) * M1, ca = Math.cos(a), sa = Math.sin(a), col = pick(r, ['#5f8a4a', '#729b52', '#4f7a46']);
    const mid = [C[0] + ca * L * 0.55, C[1] + sa * L * 0.55, C[2] + L * up], tip = [C[0] + ca * L, C[1] + sa * L, C[2] - L * (0.34 - up * 0.5)];
    const side = (p, w) => [[p[0] - sa * w, p[1] + ca * w, p[2] - 3], [p[0] + sa * w, p[1] - ca * w, p[2] - 3]], [m0, m1] = side(mid, 15), n = [ca * 0.3, sa * 0.3, 0.9];
    for (const [A, B, D] of [[C, m0, mid], [C, mid, m1], [mid, m0, tip], [mid, tip, m1]]) k.tn(A, B, D, n, n, n, c3(col), c3(col), shade(col, 1.2));
  }
  ball(k, C[0], C[1], C[2] - 4, 9, 9, 8, '#c9852f', { plain: true, dark: 0.2 });
}

const GROW = {
  bush: [2.2, 2.6], plant: [1.8, 2.2], stones: [1.3, 2.2],
  crate: [2.2, 2.3], barrel: [2, 2.2], jar: [1.8, 2.2], sacks: [2, 2.3], baskets: [2, 2.3], sandbags: [1.3, 2.8],
  cart: [3.4, 3.2], carWreck: [2.2, 2.6], camp: [2.4, 2.8], tarpShelter: [2.2, 3], mudWall: [1.3, 2.2], brokenWall: [1.8, 2.4], hedgehog: [1.6, 2],
  clothesLine: [1.5, 4.6], well: [1.6, 2.6], coop: [2, 2.6], hayStack: [2, 2.6], clayOven: [1.8, 2.4], trough: [1.8, 2.2], rugStand: [2.2, 2.6], firePit: [1.6, 1.8], tyrePile: [2, 2.4],
};
export const DRAW_OUTPOST_BIG = Object.fromEntries(Object.entries(DRAW_OUTPOST).map(([kind, draw]) => { const g = GROW[kind]; return [kind, g ? (k, r) => draw(grown(k, g[0], g[1]), r) : draw]; }));
Object.assign(DRAW_OUTPOST_BIG, {
  palm(k, r) { if (r() < 0.65) outpostTree(k, r, 6 + r() * 1.8, 4 + r() * 1.2); else DRAW_OUTPOST.palm(grown(k, 1.5, 2.3), () => 0.4 + r() * 0.6); }, // trees, and between them the low masts grown to 6-8 m
  yardPalm(k, r) { desertPalm(k, r, 6.4 + r() * 1.8); },
  stones(k, r) { // weathered sandstone
    for (let i = 0, n = 3 + Math.floor(r() * 3); i < n; i++) { const a = r() * 6.283, d = i ? 14 + r() * 26 : 0, R = i ? 7 + r() * 9 : 20 + r() * 10; mt(M.smooth); ball(k, Math.cos(a) * d, Math.sin(a) * d, R * 0.3, R, R * (0.7 + r() * 0.4), R * (0.45 + r() * 0.25), pick(r, ['#b9895f', '#a87752', '#c49b72']), { plain: true, dark: 0.35 }); }
  },
  tree(k, r) { outpostTree(k, r, 8 + r(), 5.2 + r() * 0.8); },
  grove(k, r) { const t = r() * 6.283; for (let i = 0; i < 3; i++) { const a = t + i * 2.094; outpostTree(shifted(k, Math.cos(a) * 34, Math.sin(a) * 34), r, 6 + i * 1.3 + r() * 0.4, 4 + r()); } crystals(k, 0, 0, r, 22, 52, 4, VIOLET); },
  lantern(k, r) { yardLamp(grown(k, 1.7, 2.8), r); }, // 4.5 m
});
/** The drawing k, set down at (x, y). */
function shifted(k, x, y) { const p = (v) => [v[0] + x, v[1] + y, v[2], v[3] || 0]; return { S: k.S, tn: (a, b, c, ...rest) => k.tn(p(a), p(b), p(c), ...rest) }; }
