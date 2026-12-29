// houses-2050.js - a house of the scenery style "2050" (map-theme.js): plain white cubes with sharp-edged glass set into the masonry, also round corners (Bauhaus, wall-2050.js), with greenhouses under glass, planted walls and solar roofs.
// It stands on exactly the rectangle of the simulation and has its storeys and its set-back top storey (topBox, house-up.js); only DRAWN a storey is MAP.lift times as tall.
// The places of the roof emplacements, the garrison and the flag stay free. Looks only, everything random from c.seed. 32 kit units are one metre here.
// Not science fiction: doors, windows, balconies and planters of today, built well. Glass domes hold plants; there are no plain round roofs and no towers.
import { noteDoor } from './house-door.js';
import { shade, mixc, rng, pick, mt } from './world-kit.js';
import { M } from './world-mats.js';
import { Q } from './sim.js';
import { topBox, roofSpot, garrisonSpot } from './house-up.js';
import { MAP } from './map-theme.js';
import { mkFace, fp } from './world-house.js';
import { walls, coping, nextWall } from './wall-2050.js';
import { entrance, doorside } from './door-2050.js';
import { hospital2050, bazaar2050 } from './public-2050.js';
import { rbox, tray, lathe, pole, ball, tube, slab, dome, flat, q4, glassOf, loft } from './smooth-kit.js';

/** The palette (the same keys as DESERT in city3d.js, so rubble and plates read it too). */
export const P2050 = {
  walls: ['#f4f4f0', '#eff1ee', '#f6f5f0', '#e8ebe8', '#f0eee6'], accent: ['#8fab92', '#a9c0b4', '#7f9ea0', '#cfdcd2', '#6f8f7a'],
  roof: ['#c9c8c0', '#bfc1ba', '#d2cfc4'], trim: '#f6f4ee', edge: '#b9bab2', dark: '#26343a', wood: '#b98d5e', shut: ['#2f7f78'], cloth: ['#e9e6dc'], steel: '#9aa5a6', char: '#4a4a46', dirt: '#8f8c80',
  earth: ['#a9b08a'], road: '#c9c6ba', yard: '#d6d3c8', leaf: '#5f9a3f', door: ['#2f7f78', '#b98d5e', '#3d5a63', '#5f8a5a'],
};
export const LEAF = ['#5f9a3f', '#79b04a', '#4c8a45', '#8fbf56', '#6aa35c'], SALAD = ['#8fd04a', '#7cc443', '#a5d95c', '#69b54a'];
const DOOR = 23; // half the width of the niche of a door
const GLOW = [0.97, 0.94, 0.62], WARM = ['#ffe6ac', '#fff0c8'], SMOOTH = () => mt(M.smooth), SOLAR = '#1f3a56';

/** A white rack of plants: rows of salad under strips of light. l long along u, n tiers. */
export function rack(k, x, y, z, l, n, gap, r, along = 0, far = false) {
  const ux = Math.cos(along), uy = Math.sin(along), w = 9; SMOOTH();
  for (const s of [-1, 1]) for (const e of far ? [0] : [-1, 1]) tube(k, [x + ux * s * l / 2 - uy * e * w / 2, y + uy * s * l / 2 + ux * e * w / 2, z], [x + ux * s * l / 2 - uy * e * w / 2, y + uy * s * l / 2 + ux * e * w / 2, z + n * gap + 3], 0.8, '#eef0ee', 3);
  for (let i = 0; i < n; i++) {
    const zz = z + 4 + i * gap; SMOOTH(); slab(k, [x, y, zz + 3], [ux * l / 2, uy * l / 2, 0], [-uy * w / 2, ux * w / 2, 0], 3, '#f4f5f1', '#dfe3de');
    const m = Math.max(2, Math.round(l / (far ? 13 : 8))); for (let j = 0; j < m; j++) { const u = ((j + 0.5) / m - 0.5) * l, q = (far ? 6.4 : 4.4) * (0.85 + r() * 0.3); ball(k, x + ux * u, y + uy * u, zz + 3 + q * 0.6, q, q, q * 0.8, pick(r, SALAD), { dark: 0.4, w: 0 }); }
    if (!far && i) { mt(M.none); slab(k, [x, y, zz - 0.4], [ux * l * 0.45, uy * l * 0.45, 0], [-uy * 1.6, ux * 1.6, 0], 1, GLOW, GLOW); }
  }
}
/** A greenhouse dome with racks inside, on a white ring. */
export function greenhouse(k, x, y, z, R, h, r, far = false) {
  SMOOTH(); lathe(k, x, y, z, [[R + 2, 0], [R + 2, 3.5], [R + 1, 5], [R - 2, 5]], '#f1efe8', far ? 10 : 20, { cap: '#cfd6c4' });
  mt(M.steel); dome(k, x, y, z + 4.5, R, h, { far, n: R > 40 ? 12 : 10, lv: R > 26 ? 3 : 2, s: R > 40 ? 1.2 : 0.8 });
  const a = r() * 3.14, tiers = Math.max(1, Math.floor((h * 0.62) / 17)), rows = R > 40 ? 3 : R > 20 ? 2 : 1;
  for (let i = 0; i < rows; i++) { const v = (i - (rows - 1) / 2) * R * 0.62, l = 2 * Math.sqrt(Math.max(0, R * R * 0.62 - v * v)) * 0.86; rack(k, x - Math.sin(a) * v, y + Math.cos(a) * v, z + 5, l, i === 1 || rows < 3 ? tiers : Math.max(1, tiers - 1), 17, r, a, far); }
}
/** A tilted solar panel on a light frame, l x w, standing at z. */
export function solarPanel(k, x, y, z, l, w, a = 0, tilt = 0.42) {
  const c = Math.cos(a), s = Math.sin(a), m = [x, y, z + 3 + (w / 2) * Math.sin(tilt)], u = [c * l / 2, s * l / 2, 0], v = [-s * Math.cos(tilt) * w / 2, c * Math.cos(tilt) * w / 2, Math.sin(tilt) * w / 2];
  SMOOTH(); slab(k, m, u, v, 1.4, '#dfe4e4', '#b7bfc0'); mt(M.glass);
  for (let i = 0; i < 3; i++) for (const j of [-1, 1]) { const at = (p, q) => [m[0] + u[0] * p + v[0] * q, m[1] + u[1] * p + v[1] * q, m[2] + u[2] * p + v[2] * q + 0.35], p0 = -0.95 + i * 0.64, p1 = p0 + 0.6; flat(k, at(p0, j * 0.48 - 0.44), at(p1, j * 0.48 - 0.44), at(p1, j * 0.48 + 0.44), at(p0, j * 0.48 + 0.44), [0, 0, 1], mixc(SOLAR, '#000000', 0), mixc(SOLAR, '#000000', 0), mixc(SOLAR, '#4f86a8', 0.45), mixc(SOLAR, '#4f86a8', 0.3)); }
  SMOOTH(); for (const p of [-0.7, 0.7]) tube(k, [m[0] + u[0] * p + v[0] * 0.6, m[1] + u[1] * p + v[1] * 0.6, z], [m[0] + u[0] * p + v[0] * 0.6, m[1] + u[1] * p + v[1] * 0.6, m[2] + v[2] * 0.6], 0.8, '#cfd4d3', 3);
}
/** A round-edged planter with a hedge or herbs, l x w, h high. */
export function planter(k, x, y, z, l, w, h, r, o = {}) {
  SMOOTH(); rbox(k, x, y, z, l, w, h, o.c ?? '#f1efe8', { r: Math.min(l, w) * 0.35, b: 1, top: '#5d5443', da: o.da ?? 0, seg: o.far ? 1 : 2 });
  const c = Math.cos(o.da ?? 0), s = Math.sin(o.da ?? 0), n = Math.max(2, Math.round(l / (w * 0.75))), q = w * 0.42; mt(M.leaf2);
  for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n - 0.5) * (l - w * 0.4), t = q * (0.85 + r() * 0.4); ball(k, x + c * u, y + s * u, z + h + t * 0.45, t * 1.1, t, t * (o.tall ?? 1), pick(r, LEAF), { w: 0.0016 }); }
}

/** Builds the house c into the kit k (centred on the house). all: the houses near it (which walls touch a neighbour). far: the far view, without the small parts. */
export function build2050(k, c, all = [], far = false) {
  if (c.model === 'hospital') return hospital2050(k, c, far);
  if (c.model === 'bazaar') return bazaar2050(k, c, far);
  const own = rng((c.seed ^ 0x51de) >>> 0), fine = () => rng(Math.floor(own() * 4294967296)); // the small parts of the near view: they must not move the dice of what both views draw
  const q = rng((c.seed ^ 0x2050b) >>> 0), sub = () => rng(Math.floor(q() * 4294967296)), w = (2 * c.hw) / Q - 2, d = (2 * c.hh) / Q - 2, fl = c.fl, H = 58 * MAP.lift, big = !!c.top;
  const tb = topBox(c), set = fl >= 2 && !big, tx = set ? (tb.x - c.x) / Q : 0, ty = set ? (tb.y - c.y) / Q : 0, tw = set ? (2 * tb.hw) / Q : w, td = set ? (2 * tb.hh) / Q : d;
  const wall = pick(q, P2050.walls), acc = pick(q, P2050.accent), wall2 = q() < 0.2 ? acc : pick(q, P2050.walls), deckC = pick(q, P2050.roof), kind = c.seed % 5, seg = 1, R = 0.01;
  const hL = 2 + (set ? fl - 1 : fl) * H, top = 2 + fl * H, terrace = set && (tw < w - 10 || td < d - 10);

  // ---- the body: a dark joint at the foot; the walls follow below, with their openings; a stone edge on the parapet round the deck
  mt(M.smooth); loft(k, 0, 0, w + 1.6, d + 1.6, R, 1, 0, [[0, 0, 0, '#8f918a'], [7, 0, 0, '#a7a9a1'], [8, 0.8, 1, '#b5b7ae']], null);
  tray(k, 0, 0, hL, w, d, set ? 6 : 8, R, seg, wall, deckC); coping(k, 0, 0, hL + (set ? 6 : 8), w, d);
  if (set) { tray(k, tx, ty, top, tw - 1, td - 1, 8, R, seg, wall2, deckC); coping(k, tx, ty, top + 8, tw - 1, td - 1); }

  // ---- which stretches of a wall touch a neighbour: [u0, u1, storeys, a gap to see through]
  const lower = [0, 1, 2, 3].map((fi) => mkFace(0, 0, w, d, fi, 7, hL)), upper = set ? [0, 1, 2, 3].map((fi) => mkFace(tx, ty, tw - 1, td - 1, fi, hL, top)) : [];
  for (const o of all) { if (o === c || o.dead) continue; for (const f of lower) { const gap = f.nx ? Math.abs(o.x - c.x) - o.hw - c.hw : Math.abs(o.y - c.y) - o.hh - c.hh, side = (o.x - c.x) * f.nx + (o.y - c.y) * f.ny; if (side <= 0 || gap > 16) continue; const u = ((o.x - c.x) * f.tx + (o.y - c.y) * f.ty) / Q, hu = (f.nx ? o.hh : o.hw) / Q; if (Math.abs(u) - hu < f.len / 2) f.blk.push([u - hu - 1, u + hu + 1, o.fl]); } }
  const hidden = (f, u, pad, s) => f.blk.some((b) => u + pad > b[0] && u - pad < b[1] && b[2] > s);
  const N = (f) => [f.nx, f.ny, 0], G = [['#2b3f49', '#8fb4bd'], ['#29404a', '#7fa9a6'], ['#33444c', '#a3bfc4']][c.seed % 3];

  /** A box on a wall: middle u, foot z, wide, high, deep. */
  const on = (f, u, z, wu, hz, dep, col, o = {}) => { const p = fp(f, u, z, dep / 2 + (o.out ?? 0)); rbox(k, p[0], p[1], z, f.nx ? dep : wu, f.nx ? wu : dep, hz, col, { r: Math.min(2, dep * 0.4), seg: 1, open: true, ...o }); };

  // ---- the door wall: one without a neighbour if there is one
  const free = lower.filter((f) => !f.blk.some((b) => b[0] < 20 && b[1] > -20)), df = free.length ? pick(q, free) : lower[Math.floor(q() * 4)], du = (q() - 0.5) * Math.max(0, df.len - 2 * R - 56), doorC = pick(q, P2050.door);
  const green = lower.filter((f) => f !== df && f.len > 60), gf = green.length && (kind === 2 || q() < 0.45) ? pick(q, green) : null, gw = gf ? Math.min(54, gf.len * 0.5) : 0, gu = gf ? (q() - 0.5) * (gf.len - 2 * R - gw) * 0.8 : 0;
  // ---- the openings. Each house has one kind of window ([wide, gap, foot, high]), corners where the glass goes round, sometimes one tall pane over several storeys
  const [WW, GAP, SILL, HIGH] = [[120, 24, 32, 38], [30, 28, 8, 74], [62, 28, 24, 54], [190, 26, 40, 30], [84, 32, 14, 66]][kind], tint = c.seed % 3, balconies = [];
  const plan = (F, s0, s1, low) => {
    const open = F.map(() => []), ends = F.map((f) => ({ f, g: nextWall(F, f), on: q() < 0.5, cw: 40 + q() * 34 })), stair = low && s1 - s0 > 1 && q() < 0.55 ? F.find((f) => f !== df && f !== gf && f.len > 90 && !f.blk.length) : null, su = stair ? (q() - 0.5) * (stair.len * 0.4) : 0;
    const clear = (f, a, b, s) => !hidden(f, (a + b) / 2, (b - a) / 2 + 2, s) && !(low && s === 0 && f === df && a < du + 36 && b > du - 36) && !(f === gf && a < gu + gw / 2 + 6 && b > gu - gw / 2 - 6) && !(f === stair && a < su + 22 && b > su - 22);
    if (!ends.some((e) => e.on)) ends[Math.floor(q() * 4)].on = true;
    if (low) open[F.indexOf(df)].push({ u0: du - DOOR, u1: du + DOOR, z0: 7.5, z1: 84, door: true });
    if (stair) open[F.indexOf(stair)].push({ u0: su - 14, u1: su + 14, z0: 12, z1: 2 + s1 * H - 18, tint, r: q() });
    for (let s = s0; s < s1; s++) {
      const z = 2 + s * H, front = low && s === 0 && WW > 40, z0 = z + (front ? 9 : SILL), z1 = z0 + (front ? 70 : HIGH), used = F.map((f) => [-f.len / 2 + 13, f.len / 2 - 13]);
      for (const e of ends) { // the glass round a corner: one opening at the right end of f, one at the left end of g
        const { f, g } = e, i = F.indexOf(f), j = F.indexOf(g), a = Math.min(e.cw, f.len * 0.36), b = Math.min(e.cw * 1.25, g.len * 0.36), keep = q() < 0.85, r = q(); if (!e.on || !keep || !clear(f, f.len / 2 - a, f.len / 2, s) || !clear(g, -g.len / 2, -g.len / 2 + b, s)) continue;
        open[i].push({ u0: f.len / 2 - a, u1: f.len / 2, z0, z1, right: true, tint, r }); open[j].push({ u0: -g.len / 2, u1: -g.len / 2 + b, z0, z1, left: true, tint, r }); used[i][1] = f.len / 2 - a - GAP; used[j][0] = -g.len / 2 + b + GAP;
      }
      F.forEach((f, i) => {
        const [l, e] = used[i], len = e - l; if (len < 18) return; const n = Math.max(1, Math.round((len + GAP) / (WW + GAP))), bay = (len + GAP) / n;
        for (let j = 0; j < n; j++) {
          const wide = Math.min(WW * 1.15, bay - GAP), u = l - GAP / 2 + (j + 0.5) * bay, dice = q(), b = q(), lit = dice < 0.05 ? 1 : dice < 0.1 ? 2 : 0; let a0 = u - wide / 2, a1 = u + wide / 2; if (wide < 16) continue;
          if (!clear(f, a0, a1, s)) { const half = wide / 2 - 4, side = [[a0, a0 + half], [a1 - half, a1]].find(([p, t]) => half > 18 && clear(f, p, t, s)); if (!side) continue; [a0, a1] = side; } // what stands before the wall takes one half of it: the other half stays a window
          if (low && s > 0 && wide > 26 && b < 0.16) { const m = Math.min(a1 - a0, 50); a0 = (a0 + a1 - m) / 2; a1 = a0 + m; balconies.push([f, a0 + m / 2, m + 12, z]); open[i].push({ u0: a0, u1: a1, z0: z + 5, z1: z + 80, lit, tint, r: dice }); continue; }
          open[i].push({ u0: a0, u1: a1, z0, z1, lit, tint, r: dice });
        }
      });
    }
    return open;
  };
  walls(k, lower, plan(lower, 0, set ? fl - 1 : fl, true), wall, { far }); if (set) walls(k, upper, plan(upper, fl - 1, fl, false), wall2, { far, foot: 0.8 });
  for (const [f, u, bw, z] of balconies) { // a balcony: a plain slab, a rail of glass, some plants
    SMOOTH(); on(f, u, z - 1, bw, 5, 19, wall, { r: 0.5 }); const g = glassOf(k), t = rcol('#cfeee6'), e = 18; for (const [a, b, i, o] of [[-1, 1, e, e], [-1, -1, 0, e], [1, 1, 0, e]]) flat(g, fp(f, u + (a * bw) / 2, z + 4, i), fp(f, u + (b * bw) / 2, z + 4, o), fp(f, u + (b * bw) / 2, z + 32, o), fp(f, u + (a * bw) / 2, z + 32, i), a === b ? [f.tx * a, f.ty * a, 0] : N(f), t);
    if (!far) { const r = fine(), p = fp(f, u + bw * 0.34, z + 4, 11); mt(M.leaf2); ball(k, p[0], p[1], p[2] + 7, 6, 6, 8, pick(r, LEAF), { w: 0.002 }); }
  }

  // ---- the entrance: a warm recess, a door, a canopy with a strip of light, a step, two planters
  { const f = df, z = 6; SMOOTH(); on(f, du, 0, 66, 2.8, 27, '#bdbcb2', { r: 0.5, top: '#cfcdc2' }); on(f, du, 2.8, 56, 3.4, 17, '#c9c8be', { r: 0.5, top: '#dbd9ce' });
    noteDoor(k, f, du - 4.5, DOOR - 9, 8.8, 68, -9, doorC); entrance(k, f, du, DOOR, 7, 84, { c: doorC, kind: c.seed % 3, tint: c.seed % 3, wood: doorC === '#b98d5e' ? '#4a5254' : '#b98d5e', far });
    SMOOTH(); on(f, du, 90, 62, 4.5, 24, wall, { r: 0.5 }); on(f, du, 89, 63.4, 1.6, 24.8, '#59625f', { r: 0.5 }); // the canopy with its edge of steel
    if (!far) { for (const s of [-1, 1]) tube(k, fp(f, du + s * 27, 94, 21), fp(f, du + s * 27, 110, 0), 0.7, '#59625f', 4); mt(M.none); flat(k, fp(f, du - 20, 88.9, 13), fp(f, du + 20, 88.9, 13), fp(f, du + 20, 88.9, 16), fp(f, du - 20, 88.9, 16), [0, 0, -1], GLOW);
      SMOOTH(); flat(k, fp(f, du - 15, 6.4, 2), fp(f, du + 9, 6.4, 2), fp(f, du + 9, 6.4, 13), fp(f, du - 15, 6.4, 13), [0, 0, 1], shade('#4b4f4a', 1)); // the mat
      if (Math.abs(du + 30) < f.len / 2 - 4) doorside(k, f, du + 30, 46, doorC); const r = fine(); for (const s of [-1, 1]) if (!hidden(f, du + s * 34, 8, 0) && Math.abs(du + s * 34) < f.len / 2 - 6) { const p = fp(f, du + s * 34, 0, 8); planter(k, p[0], p[1], 0, 13, 13, 14, r, { tall: 1.7 }); } } }

  // ---- a planted wall: tubes of water with salad and herbs, a strip of light above it
  if (gf && !hidden(gf, gu, gw / 2, 0)) { const f = gf, r = sub(), rows = Math.max(3, Math.floor((hL - 40) / 19)); SMOOTH(); on(f, gu, 14, gw + 6, hL - 26, 2.6, mixc(acc, '#ffffff', 0.35), { r: 1 }); for (let j = 0; j < rows; j++) { const z = 24 + j * 19; SMOOTH(); if (!far) tube(k, fp(f, gu - gw / 2, z, 6), fp(f, gu + gw / 2, z, 6), 2.4, '#f6f7f3', 5); mt(M.leaf2); const n = Math.round(gw / (far ? 16 : 10)); for (let i = 0; i < n; i++) { const p = fp(f, gu + ((i + 0.5) / n - 0.5) * gw, z + 5, 6.5), t = (far ? 8.4 : 5.6) * (0.8 + r() * 0.4); ball(k, p[0], p[1], p[2], t, t, t * 0.9, pick(r, j % 2 ? SALAD : LEAF), { w: 0.001 }); } } }

  // ---- roofs. Kept free: the places of the emplacements, the garrison and the flag (the same as in world-house.js)
  const taken = [], TOP = { x: tx, y: ty, L: tw, W: td, z: top + 1.5 }, regions = [TOP]; if (terrace) regions.push({ x: 0, y: 0, L: w, W: d, z: hL + 1.5, hole: true });
  for (const key of ['mor', 'mg', 'pak']) { const s = roofSpot(c, key); taken.push([(s.x - c.x) / Q, (s.y - c.y) / Q, 17, TOP]); }
  for (let i = 0; i < 5; i++) { const s = garrisonSpot(c, i); taken.push([(s.x - c.x) / Q, (s.y - c.y) / Q, 8, TOP]); }
  { const cx = (tb.x - c.x) / Q, cy = (tb.y - c.y) / Q; for (const sx of [-1, 1]) for (const sy of [-1, 1]) taken.push([cx + (sx * tb.hw * 0.55) / Q, cy + (sy * tb.hh * 0.55) / Q, 11, TOP]); }
  if (terrace) { // a winter garden on the terrace: glass leaning on the set-back storey, beds inside
    const gap = [[w / 2 - tx - tw / 2, 1, 0], [w / 2 + tx - tw / 2, -1, 0], [d / 2 - ty - td / 2, 0, 1], [d / 2 + ty - td / 2, 0, -1]].sort((a, b) => b[0] - a[0])[0], [g, ax, ay] = gap, dep = Math.min(g - 9, 40), len = (ax ? td : tw) - 2 * R - 4;
    if (dep > 13 && len > 26) {
      const r = sub(), gl = glassOf(k), P = (a, o, z) => (ax ? [tx + ax * (tw / 2 + o), ty + a, z] : [tx + a, ty + ay * (td / 2 + o), z]), z0 = hL + 1.5, hi = z0 + 64, lo = z0 + 40, n = Math.max(2, Math.round(len / 22)), tint = rcol('#c4ece0'), out = [ax, ay, 0], up = [ax * 0.5, ay * 0.5, 0.86], side = ax ? [0, 1, 0] : [1, 0, 0];
      SMOOTH(); for (let i = 0; i <= n; i++) { const a = (i / n - 0.5) * len; tube(k, P(a, dep, z0), P(a, dep, lo), 1.1, '#f4f6f3', 4); tube(k, P(a, dep, lo), P(a, 0, hi), 1.1, '#f4f6f3', 4); }
      tube(k, P(-len / 2, dep, lo), P(len / 2, dep, lo), 1.3, '#f4f6f3', 4); tube(k, P(-len / 2, dep, z0 + 2), P(len / 2, dep, z0 + 2), 2, '#f4f6f3', 4);
      flat(gl, P(-len / 2, dep, z0), P(len / 2, dep, z0), P(len / 2, dep, lo), P(-len / 2, dep, lo), out, tint); flat(gl, P(-len / 2, dep, lo), P(len / 2, dep, lo), P(len / 2, 0, hi), P(-len / 2, 0, hi), up, tint);
      for (const s of [-1, 1]) flat(gl, P(s * len / 2, 0, z0), P(s * len / 2, dep, z0), P(s * len / 2, dep, lo), P(s * len / 2, 0, hi), side.map((e) => e * s), tint);
      const m = P(0, dep * 0.45, z0); rack(k, m[0], m[1], z0, len - 8, 2, 19, r, ax ? 1.5708 : 0, far); taken.push([m[0], m[1], Math.max(len, dep) / 2, regions[1]]);
    }
  }
  const spot = (A, rad, tries = 14) => { for (let i = 0; i < tries; i++) { const x = A.x + (q() - 0.5) * (A.L - 2 * rad - 10), y = A.y + (q() - 0.5) * (A.W - 2 * rad - 10); if (A.L < 2 * rad + 10 || A.W < 2 * rad + 10) return null; if (A.hole && Math.abs(x - tx) < tw / 2 + rad + 2 && Math.abs(y - ty) < td / 2 + rad + 2) continue; if (taken.some((t) => t[3] === A && Math.hypot(t[0] - x, t[1] - y) < t[2] + rad)) continue; taken.push([x, y, rad, A]); return [x, y]; } return null; };
  for (const A of regions) { // the largest greenhouse that fits, then panels, planters, a small wind wheel
    let p = null; if (kind !== 3 || A.hole || big) for (const rad of [46, 36, 28, 22, 17]) if ((p = spot(A, rad, 26))) { greenhouse(k, p[0], p[1], A.z, rad, rad * (rad > 30 ? 0.95 : 1.25), sub(), far); break; }
    for (let i = 0, n = kind === 3 || big ? 5 : 2; i < n; i++) if ((p = spot(A, 17))) solarPanel(k, p[0], p[1], A.z, 32, 20);
    for (let i = 0, n = Math.min(5, 1 + Math.floor((A.L * A.W) / 5000)); i < n; i++) if ((p = spot(A, 10))) planter(k, p[0], p[1], A.z, 19, 9, 6, sub(), { da: q() < 0.5 ? 1.5708 : 0, far });
    if (q() < 0.3 && (p = spot(A, 6)) && !far) windHelix(k, p[0], p[1], A.z, 30);
  }
}
/** A small standing wind wheel: three slim blades wound round a pole. */
export function windHelix(k, x, y, z, h) {
  SMOOTH(); pole(k, x, y, z, 1, h * 1.45, '#e9ecea', 6); const n = 7, R = h * 0.22, z0 = z + h * 0.42, P = (t, u, r) => [x + Math.cos(t) * r, y + Math.sin(t) * r, z0 + u * h], N = (t) => [Math.cos(t), Math.sin(t), 0], c = rcol('#f6f8f5'), d = rcol('#d5dfda');
  for (let s = 0; s < 3; s++) {
    const a = s * 2.0944; for (let i = 0; i < n; i++) { const t = a + i * 0.3, e = t + 0.3, u = i / n, v = (i + 1) / n; q4(k, P(t, u, R), P(t + 0.5, u, R * 0.96), P(e + 0.5, v, R * 0.96), P(e, v, R), N(t), N(t + 0.5), N(e + 0.5), N(e), c, d, d, c); }
    for (const [t, u] of [[a + 0.55, 0.14], [a + 2.05, 0.86]]) tube(k, P(t, u, 0), P(t, u, R), h * 0.012, '#e9ecea', 4);
  }
}
const rcol = (c) => shade(c, 1);
