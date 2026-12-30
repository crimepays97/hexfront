// houses-outpost-zones.js - the houses of the scenery style "Outpost" on a map with zones (c.zone: suburb, city, industry, special), drawn at true scale next to a man of
// 2 m (68 field units): a storey of about 3.3 m, a door of 2.4 m, a row of windows per storey, rails of 1.1 m. Everything stays inside the footprint; the top deck lies
// at 2 + fl * H over the place topBox names (house-up.js), so the emplacements and the garrison stand on it. Looks only, all from c.seed.
import { noteDoor } from './house-door.js';
import { rng, pick, shade, mt } from './world-kit.js';
import { M } from './world-mats.js';
import { Q } from './sim.js';
import { topBox } from './house-up.js';
import { MAP } from './map-theme.js';
import { mkFace, fp } from './world-house.js';
import { tube, lathe, flat } from './smooth-kit.js';
import { P_OUTPOST, band, cap, airlock, geo, sail, tank, antenna, dish } from './houses-outpost.js';

const METAL = '#3a4047', METAL2 = '#575f68', PLINTH = '#6e675e', CYAN = '#7df2ff', AMBER = '#ffbe55', RED = '#c8463a', WHITE = '#f2eee4', FRAME = '#efe7d4';
const ADOBE = ['#d9b98c', '#cfa577', '#e8d6b0', '#c28e63', '#efe3c8', '#d2a983']; // sun-dried walls of the desert town
const CLOTH = ['#b5452f', '#d9a441', '#3f6a7a', '#7a8a3a', '#c47a4c'];
const INSET = 16; // the walls stand this far inside the footprint: the steps of the door and the canopies fit
const SMOOTH = () => mt(M.smooth), LIT = () => mt(M.none), C = (c) => shade(c, 1);
const UPV = [0, 0, 1];

// ---- rectangles {x, y, w, d} in kit units, and shapes on them
const R = (x, y, w, d) => ({ x, y, w, d });
const grow = (a, e) => R(a.x, a.y, a.w + 2 * e, a.d + 2 * e);
const union = (a, b) => { const x0 = Math.min(a.x - a.w / 2, b.x - b.w / 2), x1 = Math.max(a.x + a.w / 2, b.x + b.w / 2), y0 = Math.min(a.y - a.d / 2, b.y - b.d / 2), y1 = Math.max(a.y + a.d / 2, b.y + b.d / 2); return R((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0); };
const clip = (a, b) => { const x0 = Math.max(a.x - a.w / 2, b.x - b.w / 2), x1 = Math.min(a.x + a.w / 2, b.x + b.w / 2), y0 = Math.max(a.y - a.d / 2, b.y - b.d / 2), y1 = Math.min(a.y + a.d / 2, b.y + b.d / 2); return R((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0); };
/** A rectangle with its corners cut off by c (8 points). */
const cham = (a, c = 8) => { const hx = a.w / 2, hy = a.d / 2, q = Math.max(0.5, Math.min(c, hx * 0.6, hy * 0.6)); return [[hx, -hy + q], [hx, hy - q], [hx - q, hy], [-hx + q, hy], [-hx, hy - q], [-hx, -hy + q], [-hx + q, -hy], [hx - q, -hy]].map(([u, v]) => [a.x + u, a.y + v]); };
const prism = (k, a, z0, z1, c, ch = 8, c1 = c) => { const A = cham(a, ch); SMOOTH(); band(k, A, z0, A, z1, c, c1); };
const lid = (k, a, z, c, ch = 8) => { SMOOTH(); cap(k, cham(a, ch), z, c); };
const block = (k, a, z0, z1, c, ch = 6, top = c) => { prism(k, a, z0, z1, c, ch); lid(k, a, z1, top, ch); };
/** A deck: the floor at z + 1.5 (house-up.js topBox), a low rim round it, a chamfered underside. */
function deck(k, a, z, ch, wall, floor, under, far) {
  const O = cham(a, ch), I = cham(grow(a, -7), ch), U = cham(grow(a, -10), ch);
  SMOOTH(); band(k, U, z - 10, O, z - 3, under); band(k, O, z - 3, O, z + 4, wall); band(k, O, z + 4, I, z + 4, shade(wall, 1.1)); if (!far) band(k, I, z + 4, I, z + 1.5, shade(wall, 0.62));
  cap(k, I, z + 1.5, floor);
}
const face = (a, i) => mkFace(a.x, a.y, a.w, a.d, i, 0, 0);
/** A quad on the face f from u0..u1, z0..z1, `out` in front of it. */
const on = (k, f, u0, u1, z0, z1, out, c0, c1 = c0) => flat(k, fp(f, u0, z0, out), fp(f, u1, z0, out), fp(f, u1, z1, out), fp(f, u0, z1, out), [f.nx, f.ny, 0], C(c0), C(c0), C(c1), C(c1));
/** A bar standing out of a face: its front, its top and its sides. */
function ledge(k, f, u0, u1, z0, z1, out, c, far) {
  SMOOTH(); on(k, f, u0, u1, z0, z1, out, c);
  flat(k, fp(f, u0, z1, 0), fp(f, u1, z1, 0), fp(f, u1, z1, out), fp(f, u0, z1, out), UPV, C(shade(c, 1.1)));
  if (far) return;
  for (const [u, s] of [[u0, -1], [u1, 1]]) flat(k, fp(f, u, z0, 0), fp(f, u, z0, out), fp(f, u, z1, out), fp(f, u, z1, 0), [f.tx * s, f.ty * s, 0], C(shade(c, 0.85)));
}
const inGap = (gaps, f, u0, u1, z0) => gaps.some((g) => g.fi === f.fi && u1 > g.u - g.half && u0 < g.u + g.half && z0 < g.z);
/** One row of windows on every side of the wall a, for the storey whose floor is at z. Far: one strip per side. */
function windows(k, a, z, o) {
  const { far, r, gaps = [], wu = 36, bay = 84, sill = 30, hz = 38, margin = 22, sides = [0, 1, 2, 3], frame = FRAME, H } = o;
  const h = Math.min(hz, (H ?? 99) - sill - 16);
  for (const i of sides) {
    const f = face(a, i), L = f.len - 2 * margin; if (L < wu) continue;
    const n = Math.max(1, Math.round(L / bay));
    if (far) { mt(M.glass); const spans = [[-L / 2, L / 2]]; for (const g of gaps) if (g.fi === f.fi && z < g.z) spans.splice(0, 1, [-L / 2, g.u - g.half], [g.u + g.half, L / 2]); for (const [u0, u1] of spans) if (u1 - u0 > 20) on(k, f, u0 + 6, u1 - 6, z + sill, z + sill + h, 0.8, '#2d505c', '#4f7f8c'); continue; }
    for (let j = 0; j < n; j++) {
      const u = -L / 2 + (j + 0.5) * (L / n), hw = Math.min(wu, (L / n) * 0.8) / 2, lit = r() < 0.12;
      if (inGap(gaps, f, u - hw - 4, u + hw + 4, z + sill)) continue;
      SMOOTH(); on(k, f, u - hw - 3, u + hw + 3, z + sill - 4, z + sill + h + 3, 0.7, frame);
      if (lit) LIT(); else mt(M.glass);
      on(k, f, u - hw, u + hw, z + sill, z + sill + h, 1.5, lit ? '#ffd08a' : '#1c3a44', lit ? '#ffe4b0' : '#6fa9b4');
    }
  }
}
/** A rail of 1.1 m round the rectangle a on the floor at z. */
function rail(k, a, z, sides = [0, 1, 2, 3], step = 62) {
  SMOOTH();
  for (const i of sides) {
    const f = face(a, i), L = f.len - 4, n = Math.max(1, Math.round(L / step)), N = [f.nx, f.ny, 0], M2 = [-f.nx, -f.ny, 0];
    for (const [z0, z1] of [[z + 30, z + 34]]) { const q = [fp(f, -L / 2, z0), fp(f, L / 2, z0), fp(f, L / 2, z1), fp(f, -L / 2, z1)]; flat(k, ...q, N, C(METAL)); flat(k, ...q, M2, C(METAL2)); }
    for (let j = 0; j <= n; j++) { const u = -L / 2 + (j * L) / n; const q = [fp(f, u - 1.2, z), fp(f, u + 1.2, z), fp(f, u + 1.2, z + 30), fp(f, u - 1.2, z + 30)]; flat(k, ...q, N, C(METAL)); flat(k, ...q, M2, C(METAL)); }
  }
}
/** A round arch of pale stone standing out of the face f over u: radius R from height z. */
function arch(k, f, u, z, R, c, n = 7, out = 4) {
  SMOOTH(); const N = [f.nx, f.ny, 0];
  for (let i = 0; i < n; i++) { const a0 = (i / n) * 3.14159, a1 = ((i + 1) / n) * 3.14159, P = (a, rr) => fp(f, u - Math.cos(a) * rr, z + Math.sin(a) * rr, out);
    flat(k, P(a0, R), P(a1, R), P(a1, R + 7), P(a0, R + 7), N, C(c)); flat(k, P(a0, 1), P(a1, 1), P(a1, R), P(a0, R), N, C('#5b3d30')); }
}
/** A striped awning from the face f, sloping down and out. */
function awning(k, f, u0, u1, z, depth, c) {
  const n = Math.max(3, Math.round((u1 - u0) / 22)), N = [f.nx * 0.45, f.ny * 0.45, 0.9]; SMOOTH();
  for (let i = 0; i < n; i++) { const a = u0 + (i * (u1 - u0)) / n, b = u0 + ((i + 1) * (u1 - u0)) / n, col = i % 2 ? WHITE : c;
    const q = [fp(f, a, z, 0), fp(f, b, z, 0), fp(f, b, z - 16, depth), fp(f, a, z - 16, depth)]; flat(k, ...q, N, C(col)); flat(k, ...q, [-N[0], -N[1], -0.9], C(shade(col, 0.6))); }
}
/** A wind catcher: a square shaft with dark slots under a flat cap. */
function windTower(k, x, y, z, s, h, tone) {
  const a = R(x, y, s, s); block(k, a, z, z + h, tone, 3);
  for (let i = 0; i < 4; i++) { const f = face(a, i); SMOOTH(); for (const u of [-s * 0.26, 0, s * 0.26]) on(k, f, u - s * 0.07, u + s * 0.07, z + h * 0.56, z + h * 0.9, 0.8, '#4a3428'); }
  block(k, grow(a, 4), z + h, z + h + 6, '#efe3c8', 3); block(k, grow(a, -s * 0.2), z + h + 6, z + h + 12, tone, 2);
}
/** Merlons round the roof a. */
function parapet(k, a, z, tone) {
  for (let i = 0; i < 4; i++) { const f = face(a, i), n = Math.max(3, Math.round(f.len / 80)); SMOOTH(); for (let j = 0; j < n; j++) { const u = -f.len / 2 + ((j + 0.5) * f.len) / n; ledge(k, f, u - 13, u + 13, z + 2, z + 16, 3, tone, true); } }
}
/** A clay jar. */
const jar = (k, x, y, s, c) => { SMOOTH(); lathe(k, x, y, 2, [[s * 0.55, 0], [s, s * 0.9], [s * 0.85, s * 1.6], [s * 0.4, s * 2], [s * 0.55, s * 2.3]], c, 7); };
/** The entrance on side fi of the wall a: the airlock of the style (a door of 2.4 m), noted on the kit of the house. */
function entrance(k, a, fi, u, frame, lamp, leaf, far) {
  const f = face(a, fi); SMOOTH(); airlock(k, f, u, frame, lamp, far); noteDoor(k, f, u, 17, 3, 71, -2, leaf);
  if (!far) arch(k, f, u, 2 + 82, 28, '#efe3c8');
  return { fi: f.fi, u, half: 32, z: 2 + 86, f };
}
/** The side of the house with no neighbour before it, if there is one. */
function doorSide(c, all, r) {
  const free = [0, 1, 2, 3].filter((i) => { const f = mkFace(0, 0, 1, 1, i, 0, 0); return !all.some((o) => o !== c && !o.dead && (f.nx ? Math.abs(o.x - c.x) - o.hw - c.hw < 40 && (o.x - c.x) * f.nx > 0 && Math.abs(o.y - c.y) < o.hh + c.hh : Math.abs(o.y - c.y) - o.hh - c.hh < 40 && (o.y - c.y) * f.ny > 0 && Math.abs(o.x - c.x) < o.hw + c.hw)); });
  const i = Math.floor(r() * 4); return free.length ? free[i % free.length] : i;
}
const plinth = (k, a) => { SMOOTH(); band(k, cham(a, 14), 0, cham(grow(a, -5), 14), 3.5, PLINTH, shade(PLINTH, 1.15)); cap(k, cham(grow(a, -5), 14), 3.5, PLINTH); };
/** What the far view and the near view share for one house. */
function setup(c, far) {
  const r = rng(Math.imul(c.seed ^ 0x20e5, 2654435761) >>> 0), d = () => rng(Math.floor(r() * 4294967296));
  const w = (2 * c.hw) / Q - 2, dp = (2 * c.hh) / Q - 2, fl = c.fl, H = 58 * MAP.lift, top = 2 + fl * H, tb = topBox(c);
  const foot = R(0, 0, w, dp), roofAt = R((tb.x - c.x) / Q, (tb.y - c.y) / Q, (2 * tb.hw) / Q, (2 * tb.hh) / Q);
  const wall = pick(r, ADOBE), wall2 = pick(r, ADOBE), acc = pick(r, P_OUTPOST.accent), glow = r() < 0.55 ? CYAN : AMBER, floor = pick(r, ['#c3b69c', '#a89c88', '#d8cfba', '#b9ae9b']), door = pick(r, P_OUTPOST.door);
  return { r, dice: d, w, d: dp, fl, H, top, foot, roofAt, wall, wall2, acc, glow, floor, door, far };
}
/** The rectangle of the wall under a deck that must cover topBox: the deck over it, the wall a little inside. */
const under = (S, a) => { const roof = clip(union(a, S.roofAt), S.foot); return { roof, wall: clip(a, grow(roof, -6)) }; };
/** Is a spot of the roof free of the units, the emplacements and the flag (they keep to the middle 0.6 of topBox)? */
const freeOnRoof = (S, x, y, r) => Math.abs(x - S.roofAt.x) - r > Math.min(S.roofAt.w * 0.31, 70) || Math.abs(y - S.roofAt.y) - r > Math.min(S.roofAt.d * 0.31, 42);
/** Paint on the deck a at z (flat: whatever stands there stands on it). */
const paint = (k, a, z, c, ch = 4, lift = 2.2) => { SMOOTH(); cap(k, cham(a, ch), z + lift, c); };
/** A corner of the deck a, `e` inside its edges. */
const corner = (a, i, e) => [a.x + (i & 1 ? -1 : 1) * (a.w / 2 - e), a.y + (i & 2 ? -1 : 1) * (a.d / 2 - e)];

// ---- the suburb: houses of 8 to 12 m, one or two storeys, seven forms
function suburb(k, c, all, S) {
  const { r, H, top, fl, far, glow, foot, door } = S, form = (c.seed >>> 0) % 7, fi = doorSide(c, all, r);
  const tone = [S.wall, S.wall2, '#efe3c8', '#d9b98c', '#e8d6b0', '#c28e63', '#cfa577'][form], acc = S.acc;
  const roofC = ['#565b63', '#b56f45', '#d8cfba', '#4f7c84', '#c9a356', '#a89c88', '#8d6a52'][(form + (c.seed >>> 4)) % 7];
  const base = grow(foot, -INSET), f0 = face(base, fi);
  plinth(k, foot);
  // the ground storey (the only one of a one-storey house)
  const ch = [30, 6, 60, 4, 16, 8, 44][form];
  const U = fl === 1 ? under(S, base) : { roof: foot, wall: base };
  const ground = U.wall, z1 = 2 + H;
  prism(k, ground, 2, z1 - 8, tone, ch); prism(k, ground, 2, 14, METAL2, ch + 0.5);
  const gaps = [entrance(k, ground, fi, (r() - 0.5) * Math.max(0, f0.len - 150) * 0.6, form === 3 ? METAL2 : METAL, glow === CYAN ? AMBER : CYAN, door, far)];
  windows(k, ground, 2, { far, r, gaps, H, margin: ch * 0.7 + 14, bay: [90, 74, 96, 66, 110, 84, 100][form], wu: [42, 30, 34, 26, 56, 36, 30][form], hz: [34, 40, 34, 46, 30, 38, 34][form] });
  let roof = U.roof, upper = null;
  if (fl > 1) {
    deck(k, union(ground, grow(foot, -4)), 2 + H, ch, acc === S.wall ? tone : shade(tone, 0.95), S.floor, METAL2, far);
    const U2 = under(S, grow(S.roofAt, -10)); upper = U2.wall; roof = U2.roof;
    prism(k, upper, 2 + H + 1.5, top - 8, form % 2 ? tone : S.wall2, ch * 0.7);
    for (let i = 1; i < fl; i++) windows(k, upper, 2 + i * H, { far, r, H, margin: ch * 0.5 + 14, bay: 86, wu: form === 4 ? 56 : 34 });
    if (!far) rail(k, grow(foot, -9), 2 + H + 1.5);
  }
  const body = upper ?? ground;
  for (let s = 0; s < 4; s++) { const g = face(body, s); ledge(k, g, -g.len / 2 + ch * 0.6, g.len / 2 - ch * 0.6, top - 17, top - 11, 5, '#efe3c8', true); } // the cornice under the roof
  if (!far) { // life at the door: a cloth over it or two jars beside it
    const g = face(ground, fi), du = gaps[0].u;
    if (c.seed % 3 !== 0) awning(k, g, du - 62, du + 62, 2 + 132 > 2 + H - 14 ? 2 + H - 14 : 2 + 132, 44, CLOTH[(c.seed >>> 5) % CLOTH.length]);
    for (const s of [-1, 1]) if (c.seed % 3 === 0 || s > 0) { const p = fp(g, du + s * 56, 0, 9); jar(k, p[0], p[1], 9 + (c.seed & 3), s > 0 ? '#b06a3c' : '#c99a6b'); }
  }
  deck(k, roof, top, ch, form === 2 ? WHITE : form === 6 ? acc : tone, roofC, form % 2 ? acc : METAL2, far);
  // what tells the roofs apart from above: a second colour painted on the deck
  if (form === 1) for (let i = -1; i <= 1; i++) paint(k, R(roof.x + i * roof.w * 0.26, roof.y, roof.w * 0.11, roof.d - 22), top, '#e6dbc2');
  else if (form === 3) { paint(k, grow(roof, -20), top, '#e6dbc2'); paint(k, grow(roof, -34), top, roofC, 4, 2.6); }
  else if (form === 5) paint(k, R(roof.x, roof.y, roof.w - 24, roof.d * 0.34), top, acc);
  const at = Math.floor(r() * 4), put = (i, e, rad) => { const p = corner(roof, i, e); return freeOnRoof(S, p[0], p[1], rad) ? p : null; };
  const edgeSide = (fi + 1) % 4, side = face(roof, edgeSide);
  if (form === 0) { // the shell: a curved ceramic crest along one edge
    const n = far ? 4 : 8, L = side.len - 40, z = top + 4;
    for (let i = 0; i < n; i++) { const u0 = -L / 2 + (i * L) / n, u1 = u0 + L / n, h = (u) => 12 + 46 * Math.cos((u / L) * 3.14159), tilt = [side.nx, side.ny, 0]; const q = [fp(side, u0, z, -16), fp(side, u1, z, -16), fp(side, u1, z + h(u1), -3), fp(side, u0, z + h(u0), -3)]; SMOOTH(); flat(k, ...q, tilt, C(i % 2 ? WHITE : '#d9b56a')); flat(k, ...q, [-side.nx, -side.ny, 0.6], C(i % 2 ? '#e6dbc2' : '#c47a4c')); }
    LIT(); ledge(k, face(body, edgeSide), -body.d * 0.2, body.d * 0.2, top - 22, top - 19, 2, glow, true);
  } else if (form === 1) { // the terrace: a rail round the roof and a porch roof over the windows of the door side
    if (!far) rail(k, grow(roof, -5), top + 1.5);
    ledge(k, face(body, fi), -body.w * 0.3, body.w * 0.3, fl > 1 ? top - 24 : 2 + 78, fl > 1 ? top - 18 : 2 + 84, fl > 1 ? 9 : 14, acc, far);
    const p = put(at, 34, 16); if (p) tank(k, p[0], p[1], top + 1.5, 14, 36, WHITE, far);
  } else if (form === 2) { // the dome house: a small ceramic dome in one or two corners of the roof
    for (const i of [at, at ^ 3]) { const p = put(i, 31, 25); if (p) geo(k, p[0], p[1], top + 1.5, 25, 28, i === at ? WHITE : '#d9b56a', far, r); }
  } else if (form === 3) { // the ribbed house: tall fins on two walls that rise over the roof
    for (const s of [edgeSide, (edgeSide + 2) % 4]) { if (s === fi) continue; const f = face(body, s), n = Math.max(3, Math.round(f.len / (far ? 120 : 62))); for (let j = 0; j <= n; j++) { const u = -f.len / 2 + 14 + (j * (f.len - 28)) / n; ledge(k, f, u - 4, u + 4, fl > 1 ? 2 + H + 8 : 14, top + 26, 9, j % 2 ? acc : WHITE, far); } }
  } else if (form === 4) { // the sail house: a cloth over one end of the roof, a dish
    const p = corner(roof, at, 10), q = corner(roof, at ^ 2, 10), m = [roof.x + (at & 1 ? -1 : 1) * roof.w * 0.16, roof.y];
    if (freeOnRoof(S, m[0], m[1], 4)) { SMOOTH(); for (const [a, h] of [[p, 74], [q, 58], [m, 66]]) tube(k, [a[0], a[1], top], [a[0], a[1], top + h], 1.8, METAL, far ? 3 : 5); sail(k, [p[0], p[1], top + 74], [q[0], q[1], top + 58], [m[0], m[1], top + 66], pick(r, [WHITE, '#d9b56a', '#c47a4c'])); }
    const e = put(at ^ 1, 30, 18); if (e) dish(k, e[0], e[1], top + 1.5, 16, r() * 6.28, far);
  } else if (form === 5) { // the tower house: a round stair tower in a corner of the footprint, a storey higher than the roof
    const p = put(at, 34, 30) ?? corner(roof, at, 34);
    SMOOTH(); lathe(k, p[0], p[1], 2, [[28, 0, METAL2], [28, 14], [26, top + 46], [30, top + 50], [30, top + 56], [1, top + 70]], acc, far ? 6 : 10);
    LIT(); lathe(k, p[0], p[1], top + 26, [[27, 0], [27, 4]], glow, far ? 6 : 10, { cap: false }); antenna(k, p[0], p[1], top + 72, 46, r, far);
  } else { // the vaulted wings: two low rounded ridges along the short edges of the roof
    for (const s of [-1, 1]) {
      const x = roof.x + s * (roof.w / 2 - 32), L = roof.d - 24, n = far ? 4 : 6;
      if (!freeOnRoof(S, x, roof.y, 24)) continue;
      SMOOTH(); for (let j = 0; j < n; j++) { const a0 = (j / n) * 3.14159, a1 = ((j + 1) / n) * 3.14159, P = (a, y) => [x + Math.cos(a) * 24, y, top + 4 + Math.sin(a) * 26], nm = [Math.cos((a0 + a1) / 2), 0, Math.sin((a0 + a1) / 2)]; flat(k, P(a0, roof.y - L / 2), P(a0, roof.y + L / 2), P(a1, roof.y + L / 2), P(a1, roof.y - L / 2), nm, C(j % 2 ? acc : '#e6dbc2')); for (const e of [-1, 1]) k.tn([x, roof.y + (e * L) / 2, top + 4], P(a0, roof.y + (e * L) / 2), P(a1, roof.y + (e * L) / 2), [0, e, 0], [0, e, 0], [0, e, 0], C(METAL2), C(METAL2), C(METAL2)); }
    }
  }
  if (!far && (form === 2 || form === 6)) parapet(k, roof, top, tone);
  if ((c.seed >>> 6) % 3 === 0 && form !== 5) { const p = put(at ^ 1, 34, 26); if (p) windTower(k, p[0], p[1], top + 1.5, 46, 92, tone); }
  else if (!far && form !== 5) { const p = put(at ^ 2, 18, 8); if (p) antenna(k, p[0], p[1], top + 1.5, 40 + r() * 36, r, false); }
}

// ---- the town: 15 to 30 m, five to eight storeys, five variants
function town(k, c, all, S) {
  const { r, H, top, fl, far, glow, foot, wall, wall2, acc, floor, door } = S, form = (c.seed >>> 0) % 5, fi = doorSide(c, all, r);
  const base = grow(foot, -INSET), tone = [wall, WHITE, '#8a9096', wall2, '#cfb489'][form];
  plinth(k, foot);
  // the lobby storey: dark, glazed high, the door
  const g = base;
  prism(k, g, 2, 2 + H - 8, METAL2, form === 3 ? 70 : 12);
  const gaps = [entrance(k, g, fi, (r() - 0.5) * face(g, fi).len * 0.3, METAL, glow === CYAN ? AMBER : CYAN, door, far)];
  gaps[0].half = 50;
  windows(k, g, 2, { far, r, gaps, H, sill: 14, hz: 66, wu: 62, bay: 90, margin: form === 3 ? 74 : 24, frame: METAL });
  awning(k, face(g, fi), gaps[0].u - 90, gaps[0].u + 90, 2 + 148, 60, CLOTH[(c.seed >>> 5) % CLOTH.length]);
  if (!far) for (const s of [0, 1, 2, 3]) { const h = face(g, s), n = Math.floor((h.len - 80) / 120); for (let j = 0; j < n; j++) { const u = -h.len / 2 + 40 + (j + 0.5) * ((h.len - 80) / n); if (!inGap(gaps, h, u - 42, u + 42, 20)) arch(k, h, u, 2 + 80, 36, '#efe3c8', 6, 2); } }
  deck(k, grow(foot, -5), 2 + H - 6, form === 3 ? 76 : 14, tone, floor, METAL, true);
  // the storeys above: in one, two or three stacks; each stack is narrower than the one below and still carries topBox
  const cuts = form === 1 ? [1, Math.ceil(fl * 0.6), fl] : form === 4 ? [1, 1 + Math.ceil((fl - 1) / 3), 1 + Math.ceil(((fl - 1) * 2) / 3), fl] : [1, fl];
  let last = null;
  for (let t = 0; t < cuts.length - 1; t++) {
    const i0 = cuts[t], i1 = cuts[t + 1]; if (i1 <= i0) continue;
    const slim = grow(base, form === 1 ? -t * 46 : form === 4 ? -t * 40 : form === 3 ? -14 : -18);
    const U = under(S, slim), a = U.wall, z0 = 2 + i0 * H, z1 = 2 + i1 * H, ch = form === 3 ? Math.min(a.w, a.d) * 0.22 : form === 0 ? 34 : 10;
    last = { a, roof: U.roof, ch };
    if (form === 2) { // the glass tower
      mt(M.glass); const A = cham(a, ch); band(k, A, z0, A, z1 - 8, '#22424d', '#5f98a6');
      for (let i = i0; i < i1; i++) for (let s = 0; s < 4; s++) { const f = face(a, s), n = Math.max(2, Math.round(f.len / 100)); SMOOTH(); on(k, f, -f.len / 2 + ch, f.len / 2 - ch, 2 + i * H - 4, 2 + i * H + 14, 1, tone); if (!far && r() < 0.6) { const u = -f.len / 2 + ch + Math.floor(r() * (n - 1)) * ((f.len - 2 * ch) / n); LIT(); on(k, f, u, u + 34, 2 + i * H + 30, 2 + i * H + 70, 1.2, '#ffd08a', '#ffe4b0'); } }
      for (let s = 0; s < 4; s++) { const f = face(a, s), n = Math.max(2, Math.round(f.len / (far ? 260 : 100))); for (let j = 0; j <= n; j++) { const u = -f.len / 2 + ch + (j * (f.len - 2 * ch)) / n; ledge(k, f, u - 3, u + 3, z0, z1 - 8, 6, WHITE, far); } }
    } else {
      prism(k, a, z0, z1 - 8, tone, ch, shade(tone, 1.04));
      for (let i = i0; i < i1; i++) {
        const z = 2 + i * H;
        if (form === 0) { // wide floor plates that stand out, with a rail: balconies all round
          if (i > i0) { const plate = clip(grow(a, 16), foot); deck(k, plate, z - 1.5, ch + 10, i % 2 ? WHITE : acc, floor, METAL, true); if (!far) rail(k, grow(plate, -4), z, [fi, (fi + 2) % 4], 90); }
          windows(k, a, z, { far, r, H, sill: 22, hz: 50, wu: 62, bay: 92, margin: ch + 8 });
        } else if (form === 3) { // the round tower: ribbon windows
          mt(M.glass); const A = cham(grow(a, 1), ch); band(k, A, z + 30, A, z + 70, '#1c3a44', '#5b98a6');
          if (!far) { SMOOTH(); for (let e = 0; e < 8; e++) for (const t2 of [0, 0.5]) { const p = A[e], q = A[(e + 1) % 8], x = p[0] + (q[0] - p[0]) * t2, y = p[1] + (q[1] - p[1]) * t2; tube(k, [x, y, z + 30], [x, y, z + 70], 2, tone, 3); } const B = cham(grow(a, 2), ch); band(k, B, z - 2, B, z + 8, acc); }
        } else windows(k, a, z, { far, r, H, sill: form === 4 ? 18 : 30, hz: form === 4 ? 54 : 40, wu: form === 4 ? 50 : 34, bay: 80, margin: ch + 12, frame: form === 4 ? acc : METAL2 });
      }
    }
    if (t < cuts.length - 2) { deck(k, U.roof, z1 - 1.5, ch, tone, floor, METAL, far); if (!far) rail(k, grow(U.roof, -6), z1); }
  }
  const { a, roof, ch } = last;
  deck(k, roof, top, ch, form === 2 ? WHITE : tone, floor, acc, far);
  if (!far && (form === 0 || form === 4)) parapet(k, roof, top, '#efe3c8');
  LIT(); for (let s = 0; s < 4; s++) { const f = face(a, s); on(k, f, -f.len / 2 + ch + 4, f.len / 2 - ch - 4, top - 18, top - 14, 1.6, glow); }
  if (!far) rail(k, grow(roof, -5), top + 1.5, [0, 1, 2, 3], 80);
  // the crown and what climbs the wall
  const at = Math.floor(r() * 4), put = (i, e, rad) => { const p = corner(roof, i, e); return freeOnRoof(S, p[0], p[1], rad) ? p : null; };
  if (form === 1 || form === 4) { for (const i of [at, at ^ 3]) { const p = put(i, 48, 30); if (p) tank(k, p[0], p[1], top + 1.5, 28, 70, i === at ? WHITE : acc, far); } const p = put(at ^ 1, 52, 40); if (p) geo(k, p[0], p[1], top + 1.5, 38, 34, wall2, far, r); }
  else if (form === 2) { for (let i = 0; i < 4; i++) { const p = corner(roof, i, 14), x = p[0], y = p[1]; SMOOTH(); tube(k, [x, y, top - 40], [x, y, top + 86], 5, WHITE, far ? 3 : 5, 2); LIT(); tube(k, [x, y, top + 86], [x, y, top + 96], 3.5, glow, 4); } }
  else if (form === 3) { const f = face(a, (fi + 2) % 4); SMOOTH(); const p = fp(f, 0, 0, 10); lathe(k, p[0], p[1], 2 + H, [[12, 0], [12, top - H + 24], [1, top - H + 40]], acc, far ? 5 : 10); LIT(); tube(k, fp(f, 0, 2 + H, 23), fp(f, 0, top, 23), 1.6, glow, 3); }
  else { const p = put(at, 60, 30); if (p) dish(k, p[0], p[1], top + 1.5, 28, r() * 6.28, far); }
  for (const i of [at ^ 2, at ^ 1]) { const p = put(i, 20, 10); if (p) antenna(k, p[0], p[1], top + 1.5, 80 + r() * 90, r, far); }
}

// ---- industry: a hall of 30 to 60 m with a gate, tanks and chimneys
function industry(k, c, all, S) {
  const { r, H, top, far, glow, foot, roofAt, floor, door } = S, long = foot.w >= foot.d, L = long ? foot.w : foot.d, D = long ? foot.d : foot.w;
  const P = (u, v) => (long ? [u, v] : [v, u]), rect = (u, v, lu, lv) => R(...P(u, v), ...(long ? [lu, lv] : [lv, lu]));
  const tone = pick(r, ['#c4b8a6', '#cfb489', '#b9ae9b', '#d8cfba']), trim = pick(r, ['#b06a3c', '#3f6a72', '#c08a3e', '#6d5a55']);
  plinth(k, foot);
  // the hall takes the end of the footprint where topBox lies; what is left is the yard
  const tu = long ? roofAt.x : roofAt.y, end = tu > 1 ? 1 : tu < -1 ? -1 : r() < 0.5 ? -1 : 1, lu = L * 0.66;
  const U = under(S, clip(union(rect((end * (L - lu)) / 2, 0, lu - 2 * INSET, D - 2 * INSET), grow(roofAt, -4)), grow(foot, -INSET))), a = U.wall;
  const au = long ? a.x : a.y, al = long ? a.w : a.d, sides = long ? [2, 3] : [0, 1], fi = sides[Math.floor(r() * 2)];
  prism(k, a, 2, top - 8, tone, 10); prism(k, a, 2, 24, METAL2, 10.5); prism(k, a, top - 30, top - 20, trim, 10.5);
  // the gate (4.5 m wide, 4.3 m high) and the man door beside it
  const fg = face(a, fi), gu = fg.len * 0.12 * (r() < 0.5 ? -1 : 1), gw = 66, gh = 128;
  SMOOTH(); on(k, fg, gu - gw - 8, gu + gw + 8, 2, 2 + gh + 10, 1, METAL); on(k, fg, gu - gw, gu + gw, 3, 2 + gh, 1.8, '#5a626b', '#747d86');
  if (!far) for (let z = 16; z < gh; z += 14) on(k, fg, gu - gw, gu + gw, 2 + z, 2 + z + 2, 2.4, METAL);
  for (const s of [-1, 1]) { LIT(); on(k, fg, gu + s * (gw + 3) - 2, gu + s * (gw + 3) + 2, 20, 2 + gh, 2.6, glow); if (!far) { SMOOTH(); const p = fp(fg, gu + s * (gw + 14), 0, 8); lathe(k, p[0], p[1], 0, [[5, 0], [5, 30], [1, 34]], '#c8a24a', 5); } }
  const du = gu + (gu > 0 ? -1 : 1) * (gw + 70), gaps = [entrance(k, a, fi, du, METAL, AMBER, door, far), { fi: fg.fi, u: gu, half: gw + 16, z: 2 + gh + 14 }];
  windows(k, a, 2 + (c.fl - 1) * H, { far, r, H, gaps, sill: 42, hz: 22, wu: 56, bay: 104, margin: 28, frame: METAL2 }); // one high band of light, as a works hall has
  // pilasters between the bays
  for (let s = 0; s < 4; s++) { const f = face(a, s), n = Math.max(2, Math.round(f.len / (far ? 360 : 180))); for (let j = 0; j <= n; j++) { const u = -f.len / 2 + 14 + (j * (f.len - 28)) / n; if (!inGap(gaps, f, u - 7, u + 7, 2)) ledge(k, f, u - 6, u + 6, 3.5, top - 8, 7, shade(tone, 0.86), far); } }
  const roof = U.roof;
  const metal = pick(r, ['#8b9298', '#7d8a8c', '#a0765a', '#98938a']);
  deck(k, roof, top, 12, tone, metal, METAL, far);
  // the seams of the sheet roof, every 3 m or so
  for (let u = -(long ? roof.w : roof.d) / 2 + 90, i = 0; u < (long ? roof.w : roof.d) / 2 - 60; u += far ? 190 : 95, i++) paint(k, rect((long ? roof.x : roof.y) + u, long ? roof.y : roof.x, 7, (long ? roof.d : roof.w) - 20), top, shade(metal, i % 2 ? 0.72 : 1.3), 1);
  if (!far) rail(k, grow(roof, -6), top + 1.5, [0, 1, 2, 3], 110);
  // skylights and vents at both ends of the roof
  const ru = long ? roof.x : roof.y, rl = long ? roof.w : roof.d, rd = long ? roof.d : roof.w, rv = long ? roof.y : roof.x, far_ = -end;
  for (const s of [-1, 1]) for (let j = 0; j < 3; j++) {
    const [x, y] = P(ru + s * (rl / 2 - 60 - j * 56), rv);
    if (!freeOnRoof(S, x, y, 30)) continue;
    sawtooth(k, P, ru + s * (rl / 2 - 60 - j * 56), rv, 52, rd * 0.82, top + 1.5, 72, metal, far);
  }
  // the yard: tanks and chimneys; without a yard they stand at the far end of the hall roof
  const yard = L / 2 - (far_ * au + al / 2) - 8, stacks = 1 + Math.floor(r() * 3), th = top * 0.8;
  const yu = far_ * (L / 2 - Math.max(yard, 120) / 2 - 4);
  if (yard > 90) {
    const tr = Math.min(76, yard * 0.44, D * 0.17);
    for (let i = 0; i < 3; i++) { const [x, y] = P(far_ * (L / 2 - tr - 10), -D / 2 + tr + 14 + i * (tr * 2 + 18)); if (-D / 2 + 14 + (i + 1) * (tr * 2 + 18) > D * 0.18) break; tank(k, x, y, 2, tr, th + (i % 2) * 34, i % 2 ? trim : WHITE, far); }
    for (let i = 0; i < stacks; i++) { const [x, y] = P(far_ * (L / 2 - 40 - (i % 2) * Math.min(70, yard - 70)), D / 2 - 46 - i * 76); chimney(k, x, y, 0, top + 300 + r() * 180, trim, far); }
    crane(k, P, far_ * (L / 2 - yard * 0.5), D, top + 120, r, far);
    SMOOTH(); const [x0, y0] = P(far_ * (L / 2 - tr - 10), -D / 2 + tr + 14), [x1, y1] = P(au + far_ * (al / 2), -D / 2 + tr + 14); tube(k, [x0, y0, th * 0.6], [x1, y1, th * 0.6], 7, METAL2, far ? 3 : 6);
    if (!far) for (let i = 0; i < 4; i++) { const [x, y] = P(yu + (r() - 0.5) * 50, -D * 0.02 + i * 34); block(k, R(x, y, 30, 30), 2, 30 + (i % 2) * 14, i % 2 ? trim : '#8d7a66', 3); }
  } else for (let i = 0; i < stacks + 1; i++) { const [x, y] = P(ru + far_ * (rl / 2 - 34 - (i % 2) * 66), rv + (i < 2 ? 1 : -1) * (rd / 2 - 34)); if (freeOnRoof(S, x, y, 20)) chimney(k, x, y, top, i === 3 ? 90 : 200 + r() * 140, trim, far); }
  // the pipe bridge along the long wall that has no gate
  const bs = face(a, sides[0] === fi ? sides[1] : sides[0]), bl = bs.len / 2 - 30;
  SMOOTH(); for (const [z, o, rr, col] of [[top * 0.42, 12, 7, '#8b9298'], [top * 0.6, 11, 9, trim], [top * 0.76, 10, 5, '#c9bda6']]) tube(k, fp(bs, -bl, z, o), fp(bs, bl, z, o), rr, col, far ? 3 : 6);
  if (!far) for (let j = 0; j <= 5; j++) { const u = -bl + (j * 2 * bl) / 5; tube(k, fp(bs, u, 2, 14), fp(bs, u, top * 0.8, 14), 3, METAL, 4); }
}
function chimney(k, x, y, z, h, c, far) {
  SMOOTH(); lathe(k, x, y, z, [[36, 0, METAL2], [36, 24], [28, 30, '#c9bda6'], [20, h, '#b7a88f']], '#c9bda6', far ? 6 : 12, { cap: '#3a2a26' });
  for (const [t, col] of far ? [[0.9, RED]] : [[0.62, c], [0.76, RED], [0.84, WHITE], [0.92, RED]]) lathe(k, x, y, z + h * t, [[30 - t * 9, 0], [29.3 - t * 9, h * 0.055]], col, far ? 6 : 12, { cap: false });
}
/** One tooth of a sheet roof: a slope up and a glazed step down, across the hall. */
function sawtooth(k, P, u, v, lu, lv, z, h, c, far) {
  const at = (du, dv, dz) => { const [x, y] = P(u + du, v + dv); return [x, y, z + dz]; }, nu = P(1, 0), a = lu / 2, b = lv / 2;
  SMOOTH(); flat(k, at(-a, -b, 0), at(a, -b, h), at(a, b, h), at(-a, b, 0), [-nu[0] * 0.6, -nu[1] * 0.6, 0.8], C(c));
  mt(M.glass); flat(k, at(a, -b, 0), at(a, b, 0), at(a, b, h), at(a, -b, h), [nu[0], nu[1], 0], C('#4f7f8c'));
  SMOOTH(); if (!far) for (const s of [-1, 1]) k.tn(at(-a, s * b, 0), at(a, s * b, 0), at(a, s * b, h), [0, s, 0], [0, s, 0], [0, s, 0], C(METAL2), C(METAL2), C(METAL2));
}
/** A yellow gantry crane over the yard, its girder across the whole depth, a load on the hook. */
function crane(k, P, u, D, z, r, far) {
  const at = (du, v, h) => { const [x, y] = P(u + du, v); return [x, y, h]; }, gold = '#d9a53a', e = D / 2 - 14, hook = (r() - 0.5) * D * 0.5;
  SMOOTH();
  for (const s of [-1, 1]) { for (const du of [-34, 34]) tube(k, at(du, s * e, 2), at(du * 0.3, s * e, z), 6, gold, far ? 3 : 5); tube(k, at(-44, s * e, 4), at(44, s * e, 4), 7, METAL, 4); }
  for (const du of [-10, 10]) tube(k, at(du, -e, z), at(du, e, z), 7, gold, far ? 3 : 5);
  if (far) return;
  for (let i = 0; i < 6; i++) tube(k, at(-10, -e + (i * 2 * e) / 6, z), at(10, -e + ((i + 1) * 2 * e) / 6, z), 2.5, gold, 3);
  tube(k, at(0, hook, z), at(0, hook, 74), 1.6, METAL, 3);
  const [x, y] = P(u, hook); block(k, R(x, y, 56, 56), 34, 74, '#b5452f', 4);
}

// ---- special buildings
function cross(k, f, u, z, s, out) { LIT(); SMOOTH(); on(k, f, u - s * 0.62, u + s * 0.62, z - s * 0.62, z + s * 0.62, out, WHITE); on(k, f, u - s * 0.16, u + s * 0.16, z - s * 0.48, z + s * 0.48, out + 0.8, RED); on(k, f, u - s * 0.48, u + s * 0.48, z - s * 0.16, z + s * 0.16, out + 1.2, RED); }
function hospital(k, c, all, S) {
  const { r, H, top, fl, far, foot, floor } = S, fi = doorSide(c, all, r), U = under(S, grow(foot, -INSET - 4)), a = U.wall, roof = U.roof;
  plinth(k, foot);
  prism(k, a, 2, top - 8, WHITE, 24); prism(k, a, 2, 16, METAL2, 24.5);
  const gaps = [entrance(k, a, fi, 0, RED, CYAN, RED, far)]; gaps[0].half = 80;
  for (let i = 0; i < fl; i++) { windows(k, a, 2 + i * H, { far, r, H, gaps, sill: 28, hz: 44, wu: 46, bay: 76, margin: 30, frame: '#cfd3cc' }); for (let s = 0; s < 4; s++) { const f = face(a, s); SMOOTH(); on(k, f, -f.len / 2 + 24, f.len / 2 - 24, 2 + (i + 1) * H - 16, 2 + (i + 1) * H - 10, 1.2, RED); } }
  // a wide canopy over the entrance on two posts, the doors of the ambulance bay beside the door
  const f = face(a, fi); ledge(k, f, -96, 96, 2 + 90, 2 + 100, 17, RED, far);
  SMOOTH(); for (const s of [-1, 1]) { tube(k, fp(f, s * 90, 0, 16), fp(f, s * 90, 92, 16), 2.6, METAL, far ? 3 : 5); mt(M.glass); on(k, f, s * 36, s * 76, 8, 80, 1.6, '#1c3a44', '#6fa9b4'); SMOOTH(); }
  for (let s = 0; s < 4; s++) { const g = face(a, s); if (g.fi === f.fi && fl < 2) { cross(k, g, -g.len / 2 + 70, 2 + H * 0.55, 46, 3); continue; } cross(k, g, g.fi === f.fi ? 0 : (s % 2 ? 1 : -1) * g.len * 0.18, top - H * 0.5, Math.min(84, H * 0.84), 3); }
  deck(k, roof, top, 24, WHITE, '#b9bdb8', RED, far);
  // the landing mark, flat on the roof (units may stand on it)
  SMOOTH(); const m = Math.min(roof.w, roof.d) * 0.36, z = top + 2.2, x = roof.x, y = roof.y;
  for (const [aw, ad] of [[1.0, 0.3], [0.3, 1.0]]) cap(k, cham(R(x, y, m * aw, m * ad), 2), z + (aw < 1 ? 0.3 : 0), RED);
  const n = far ? 12 : 24, ring = (rr) => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.28318) * rr, y + Math.sin((i / n) * 6.28318) * rr]); band(k, ring(m * 0.82), z, ring(m * 0.72), z, WHITE);
  if (!far) rail(k, grow(roof, -5), top + 1.5);
  // the beacon in a free corner, a storey and a half over the roof
  for (let i = 0; i < 4; i++) {
    const p = corner(roof, (i + (c.seed >>> 2)) % 4, 40); if (!freeOnRoof(S, p[0], p[1], 34)) continue;
    const t = R(p[0], p[1], 96, 96); block(k, t, top + 1.5, top + 330, WHITE, 18, METAL2);
    for (let s = 0; s < 4; s++) { const g = face(t, s); cross(k, g, 0, top + 250, 76, 2); SMOOTH(); on(k, g, -40, 40, top + 150, top + 162, 1.5, RED); mt(M.glass); on(k, g, -30, 30, top + 60, top + 130, 1.5, '#2d505c', '#6fa9b4'); }
    SMOOTH(); lathe(k, p[0], p[1], top + 330, [[58, 0, RED], [52, 12, RED], [46, 14, WHITE], [40, 44], [24, 66], [1, 76]], WHITE, far ? 8 : 16);
    antenna(k, p[0], p[1], top + 404, 80, r, far); break;
  }
}
/** A stall under an awning of the market: a counter at hip height with goods, the cloth over it at 2.6 m. */
function counter(k, f, u, c, r, far) {
  SMOOTH(); const P = (v, z, o) => fp(f, u + v, z, o);
  const b = (v0, v1, o0, o1, z0, z1, cc) => { flat(k, P(v0, z0, o1), P(v1, z0, o1), P(v1, z1, o1), P(v0, z1, o1), [f.nx, f.ny, 0], C(shade(cc, 0.8))); flat(k, P(v0, z1, o0), P(v1, z1, o0), P(v1, z1, o1), P(v0, z1, o1), UPV, C(cc)); };
  b(-34, 34, -14, 6, 2, 32, '#e6dbc2');
  flat(k, P(-40, 94, -20), P(40, 94, -20), P(40, 78, 14), P(-40, 78, 14), [f.nx * 0.4, f.ny * 0.4, 0.9], C(c)); flat(k, P(-40, 93, -20), P(40, 93, -20), P(40, 77, 14), P(-40, 77, 14), [-f.nx * 0.4, -f.ny * 0.4, -0.9], C(shade(c, 0.6)));
  if (far) return;
  for (const s of [-1, 1]) tube(k, P(s * 38, 2, 12), P(s * 38, 79, 12), 1.4, METAL, 3);
  for (let j = 0; j < 3; j++) { const p = P(-20 + j * 20, 0, -4); lathe(k, p[0], p[1], 32, [[6, 0], [6.5, 6], [2, 10]], pick(r, ['#e0723a', '#d9a640', '#6fa35a', '#b8433c', '#5fa8b0']), 5); }
}
function market(k, c, all, S) {
  const { r, H, top, fl, far, glow, foot, floor, acc } = S, U = under(S, grow(foot, -44)), a = U.wall, roof = U.roof, fi = doorSide(c, all, r), CL = ['#b5452f', '#d9b56a', '#3f6a7a', '#7a8a3a', '#c47a4c', '#f2eee4'];
  plinth(k, foot);
  // the ground storey is an open arcade: columns at the edge, an inner kernel, counters between
  const core = grow(a, -Math.min(a.w, a.d) * 0.2);
  prism(k, core, 2, 2 + H - 8, '#cfb489', 16); const gaps = [entrance(k, core, fi, 0, METAL, CYAN, '#b06a3c', far)];
  windows(k, core, 2, { far, r, H, gaps, sill: 20, hz: 56, wu: 56, bay: 120, margin: 30 });
  for (let s = 0; s < 4; s++) {
    const f = face(a, s), n = Math.max(2, Math.round(f.len / 175));
    for (let j = 0; j <= n; j++) { const p = fp(f, -f.len / 2 + 10 + (j * (f.len - 20)) / n, 0, -8); SMOOTH(); tube(k, [p[0], p[1], 2], [p[0], p[1], 2 + H - 8], 8, '#e6dbc2', far ? 4 : 6, 6); }
    for (let j = 0; j < n; j++) { const u = -f.len / 2 + 10 + ((j + 0.5) * (f.len - 20)) / n; if (face(core, s).fi === gaps[0].fi && Math.abs(u) < 90) continue; counter(k, f, u, CL[(j + s + (c.seed & 7)) % CL.length], r, far); }
  }
  deck(k, fl > 1 ? clip(grow(a, 14), foot) : roof, 2 + H - (fl > 1 ? 6 : H - top + 2), 20, '#d8c094', floor, '#b06a3c', far);
  if (fl > 1) {
    prism(k, a, 2 + H - 5, top - 8, '#d8c094', 30);
    for (let i = 1; i < fl; i++) windows(k, a, 2 + i * H, { far, r, H, sill: 18, hz: 54, wu: 60, bay: 90, margin: 40, frame: '#b06a3c' });
    deck(k, roof, top, 30, '#d8c094', floor, '#b06a3c', far);
  }
  // the roof is one great striped market cloth, flat so the units stand on it
  const stripes = Math.max(4, Math.round(roof.w / 110)), sw = (roof.w - 40) / stripes, cloth = CL[(c.seed >>> 2) % 5];
  for (let i = 0; i < stripes; i += 2) paint(k, R(roof.x - roof.w / 2 + 20 + (i + 0.5) * sw, roof.y, sw, roof.d - 40), top, cloth, 2);
  LIT(); for (let s = 0; s < 4; s++) { const f = face(roof, s); on(k, f, -f.len / 2 + 30, f.len / 2 - 30, top - 2, top + 2, 0.8, s % 2 ? glow : AMBER); }
  // a tower with a tiled dome at every free corner of the roof, the landmark of the bazaar
  for (let i = 0; i < 4; i++) {
    const p = corner(roof, i, 40); if (!freeOnRoof(S, p[0], p[1], 36)) continue;
    const n = far ? 8 : 14, h = i === (c.seed >>> 3) % 4 ? 250 : 170;
    SMOOTH(); lathe(k, p[0], p[1], top, [[34, 0, '#d8c094'], [30, h - 30], [38, h - 24, '#efe3c8'], [38, h - 12], [30, h - 10, '#d8c094'], [30, h]], '#d8c094', n);
    lathe(k, p[0], p[1], top + h, [[36, 0, '#2f7f86'], [44, 22, '#3f9aa0'], [36, 48, '#2f7f86'], [16, 66], [1, 80]], '#3f9aa0', n);
    lathe(k, p[0], p[1], top + h + 80, [[5, 0], [2, 18], [6, 24], [1, 36]], '#d9a53a', 6);
    if (!far) for (let s = 0; s < 4; s++) { const g = face(R(p[0], p[1], 58, 58), s); on(k, g, -8, 8, top + h - 100, top + h - 50, 1, '#4a3428'); arch(k, g, 0, top + h - 50, 8, '#efe3c8', 5, 1.5); }
  }
}
function plazaSquare(k, c, all, S) {
  const { r, H, top, far, glow, foot, acc } = S, n = far ? 12 : 24;
  // the paved square: flat slabs and rings, open to all sides
  SMOOTH(); const g = cham(grow(foot, -2), 40); band(k, cham(foot, 40), 0, g, 2.5, PLINTH); cap(k, g, 2.5, '#b9ae9b');
  const ring = (x, y, a, b) => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.28318) * a, y + Math.sin((i / n) * 6.28318) * b]);
  const hx = foot.w / 2, hy = foot.d / 2;
  for (const [o, i, col] of [[0.95, 0.9, '#8a7f72'], [0.8, 0.78, acc], [0.3, 0.26, '#8a7f72']]) band(k, ring(0, 0, hx * o, hy * o), 3, ring(0, 0, hx * i, hy * i), 3, col);
  if (!far) for (let i = 1; i < 8; i++) { const u = -hx + (i * foot.w) / 8; cap(k, cham(R(u, 0, 4, foot.d * 0.62), 1), 2.8, '#a89c88'); }
  // the pavilion in the middle: a flat roof on slim columns, open underneath; its deck carries the units and the flag
  const p = R(0, 0, foot.w * 0.62, foot.d * 0.62);
  for (let s = 0; s < 4; s++) { const f = face(grow(p, -16), s), m = Math.max(2, Math.round(f.len / 170)); for (let j = 0; j < m; j++) { const q = fp(f, -f.len / 2 + (j * f.len) / m, 0, 0); SMOOTH(); tube(k, [q[0], q[1], 2], [q[0], q[1], top - 8], 6, WHITE, far ? 4 : 6, 4); } }
  deck(k, p, top, 50, WHITE, '#d8cfba', acc, far);
  for (const [o, col, l] of [[0.84, acc, 2.2], [0.66, '#d8cfba', 2.6], [0.3, '#8a7f72', 3]]) paint(k, R(0, 0, p.w * o, p.d * o), top, col, Math.min(p.w, p.d) * o * 0.3, l);
  LIT(); for (let s = 0; s < 4; s++) { const f = face(p, s); on(k, f, -f.len / 2 + 56, f.len / 2 - 56, top - 1, top + 2, 0.8, glow); }
  // under it a round fountain with a stone in it
  SMOOTH(); const m = Math.min(p.w, p.d) * 0.2; lathe(k, 0, 0, 2, [[m, 0, '#8a7f72'], [m, 18], [m - 8, 18], [m - 10, 10]], '#c4b8a6', far ? 10 : 20, { cap: '#4f929c' });
  lathe(k, 0, 0, 12, [[14, 0], [9, 40], [1, 54]], acc, far ? 5 : 8);
  // the monument: a tall pylon in one corner of the square, small ones at the others; benches along the edges
  const at = (c.seed >>> 3) % 4;
  for (let i = 0; i < 4; i++) {
    const x = (i & 1 ? -1 : 1) * hx * 0.82, y = (i & 2 ? -1 : 1) * hy * 0.82, big = i === at;
    block(k, R(x, y, big ? 70 : 34, big ? 70 : 34), 2.5, big ? 26 : 16, '#8a7f72', 10);
    SMOOTH(); const h = big ? top + 170 : 78; lathe(k, x, y, big ? 26 : 16, [[big ? 20 : 8, 0], [big ? 9 : 4, h], [1, h + (big ? 34 : 12)]], WHITE, big ? 4 : 4);
    LIT(); lathe(k, x, y, (big ? 26 : 16) + h * 0.7, [[big ? 14 : 6, 0], [big ? 13 : 5.6, big ? 10 : 5]], glow, big ? 6 : 4, { cap: false });
  }
  if (!far) for (let s = 0; s < 4; s++) { const f = face(grow(foot, -26), s); for (const u of [-f.len * 0.18, f.len * 0.18]) { const q = fp(f, u, 0, 0), b = R(q[0], q[1], f.nx ? 16 : 60, f.nx ? 60 : 16); block(k, b, 2.5, 17, '#8d7a66', 2); } }
}

/** Builds the zone house c into the kit k (centred on the house); same arguments as buildOutpost. */
export function buildZone(k, c, all = [], far = false) {
  const S = setup(c, far);
  if (c.zone === 'city' || c.zone === 'town') town(k, c, all, S); // inner town
  else if (c.zone === 'industry') industry(k, c, all, S);
  else if (c.zone === 'special') (c.model === 'hospital' ? hospital : c.model === 'bazaar' ? market : plazaSquare)(k, c, all, S);
  else suburb(k, c, all, S);
}
