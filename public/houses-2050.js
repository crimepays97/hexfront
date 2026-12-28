// houses-2050.js - a house of the scenery style "2050" (map-theme.js): white, round-edged, smooth, with greenhouses under glass, planted walls and solar roofs.
// It stands on exactly the rectangle of the simulation and has its storeys and its set-back top storey (topBox, house-up.js); only DRAWN a storey is MAP.lift times as tall.
// The places of the roof emplacements, the garrison and the flag stay free. Looks only, everything random from c.seed. 32 kit units are one metre here.
// Not science fiction: doors, windows, balconies and planters of today, built well. Glass domes hold plants; there are no plain round roofs and no towers.
import { shade, mixc, rng, pick, mt } from './world-kit.js';
import { M } from './world-mats.js';
import { Q } from './sim.js';
import { topBox, roofSpot, garrisonSpot } from './house-up.js';
import { MAP } from './map-theme.js';
import { mkFace, fp } from './world-house.js';
import { rbox, tray, lathe, pole, ball, tube, slab, dome, flat, q4, glassOf, loft } from './smooth-kit.js';

/** The palette (the same keys as DESERT in city3d.js, so rubble and plates read it too). */
export const P2050 = {
  walls: ['#f4f4f0', '#eff1ee', '#f6f5f0', '#e8ebe8', '#f0eee6'], accent: ['#8fab92', '#a9c0b4', '#7f9ea0', '#cfdcd2', '#6f8f7a'],
  roof: ['#c9c8c0', '#bfc1ba', '#d2cfc4'], trim: '#f6f4ee', edge: '#b9bab2', dark: '#26343a', wood: '#b98d5e', shut: ['#2f7f78'], cloth: ['#e9e6dc'], steel: '#9aa5a6', char: '#4a4a46', dirt: '#8f8c80',
  earth: ['#a9b08a'], road: '#c9c6ba', yard: '#d6d3c8', leaf: '#5f9a3f', door: ['#2f7f78', '#b98d5e', '#3d5a63', '#5f8a5a'],
};
export const LEAF = ['#5f9a3f', '#79b04a', '#4c8a45', '#8fbf56', '#6aa35c'], SALAD = ['#8fd04a', '#7cc443', '#a5d95c', '#69b54a'];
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
  const q = rng((c.seed ^ 0x2050b) >>> 0), sub = () => rng(Math.floor(q() * 4294967296)), w = (2 * c.hw) / Q - 2, d = (2 * c.hh) / Q - 2, fl = c.fl, H = 58 * MAP.lift, big = !!c.top;
  const tb = topBox(c), set = fl >= 2 && !big, tx = set ? (tb.x - c.x) / Q : 0, ty = set ? (tb.y - c.y) / Q : 0, tw = set ? (2 * tb.hw) / Q : w, td = set ? (2 * tb.hh) / Q : d;
  const wall = pick(q, P2050.walls), acc = pick(q, P2050.accent), wall2 = q() < 0.2 ? acc : pick(q, P2050.walls), deckC = pick(q, P2050.roof), kind = c.seed % 5, seg = far ? 1 : 3;
  const R = Math.min([6, 9, 14, 20, 9][kind], Math.min(tw, td) * 0.3), hL = 2 + (set ? fl - 1 : fl) * H, top = 2 + fl * H, terrace = set && (tw < w - 10 || td < d - 10);

  // ---- the body: a dark joint at the foot, smooth walls that darken towards the ground, thin ledges at the storeys, a rounded rim round the deck
  SMOOTH(); loft(k, 0, 0, w + 1.6, d + 1.6, R + 0.8, seg, 0, [[0, 0, 0, '#8f918a'], [7, 0, 0, '#a7a9a1'], [8, 0.8, 1, '#b5b7ae']], null);
  loft(k, 0, 0, w, d, R, seg, 0, [[7, 0, 0, shade(wall, 0.7)], [34, 0, 0, shade(wall, 0.93)], [hL - 14, 0, 0, wall], [hL, 0, 0, shade(wall, 0.97)]], null); tray(k, 0, 0, hL, w, d, set ? 6 : 8, R, seg, wall, deckC);
  if (set) { loft(k, tx, ty, tw - 1, td - 1, R, seg, 0, [[hL + 1, 0, 0, shade(wall2, 0.72)], [hL + 22, 0, 0, shade(wall2, 0.95)], [top, 0, 0, wall2]], null); tray(k, tx, ty, top, tw - 1, td - 1, 8, R, seg, wall2, deckC); }
  if (!far) for (let s = 1; s * H + 2 < hL - 4; s++) loft(k, 0, 0, w + 3.4, d + 3.4, R + 1.7, seg, 0, [[s * H, 1.7, -0.9, shade(wall, 0.6)], [s * H + 0.6, 0, -0.3, shade(wall, 0.72)], [s * H + 3.4, 0, 0.2, shade(wall, 1.03)], [s * H + 4.2, 1.7, 1, shade(wall, 1.05)]], null);

  // ---- which stretches of a wall touch a neighbour: [u0, u1, storeys, a gap to see through]
  const lower = [0, 1, 2, 3].map((fi) => mkFace(0, 0, w, d, fi, 0, hL)), upper = set ? [0, 1, 2, 3].map((fi) => mkFace(tx, ty, tw - 1, td - 1, fi, hL, top)) : [];
  for (const o of all) { if (o === c || o.dead) continue; for (const f of lower) { const gap = f.nx ? Math.abs(o.x - c.x) - o.hw - c.hw : Math.abs(o.y - c.y) - o.hh - c.hh, side = (o.x - c.x) * f.nx + (o.y - c.y) * f.ny; if (side <= 0 || gap > 16) continue; const u = ((o.x - c.x) * f.tx + (o.y - c.y) * f.ty) / Q, hu = (f.nx ? o.hh : o.hw) / Q; if (Math.abs(u) - hu < f.len / 2) f.blk.push([u - hu - 1, u + hu + 1, o.fl]); } }
  const hidden = (f, u, pad, s) => f.blk.some((b) => u + pad > b[0] && u - pad < b[1] && b[2] > s);
  const N = (f) => [f.nx, f.ny, 0], T = (f, s = 1) => [f.tx * s, f.ty * s, 0], G = [['#2b3f49', '#8fb4bd'], ['#29404a', '#7fa9a6'], ['#33444c', '#a3bfc4']][c.seed % 3];

  /** A window: a rounded frame that stands out a little and falls back to the pane. */
  const win = (f, u, z, ww, hh, rr, lit) => {
    const c0 = lit === 2 ? '#6f9a45' : lit ? WARM[0] : G[0], c1 = lit === 2 ? '#d9f09a' : lit ? WARM[1] : G[1];
    if (far) { mt(lit ? M.none : M.glass); flat(k, fp(f, u - ww / 2, z, 0.8), fp(f, u + ww / 2, z, 0.8), fp(f, u + ww / 2, z + hh, 0.8), fp(f, u - ww / 2, z + hh, 0.8), N(f), rcol(c0), rcol(c0), rcol(c1), rcol(c1)); return; }
    const pts = [], sg = 2; for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= sg; i++) { const a = (a0 + i / sg) * 1.5708; pts.push([sx * (ww / 2 - rr), z + hh / 2 + sy * (hh / 2 - rr), Math.cos(a), Math.sin(a)]); }
    const ring = (grow, out) => pts.map(([a, b, x, y]) => fp(f, u + a + x * (rr + grow), b + y * (rr + grow), out)), nn = (s) => pts.map(([, , x, y]) => [f.tx * x * s, f.ty * x * s, y * s]);
    const A = ring(3.4, 0), B = ring(2.8, 2.6), C = ring(0.4, 2.6), D = ring(0, 0.4), n = pts.length, face = N(f), no = nn(1), ni = nn(-1), fc = rcol(shade(wall, 1.06)), fd = rcol(shade(wall, 0.52)), fs = rcol(shade(wall, 0.8)); SMOOTH();
    for (let i = 0; i < n; i++) { const e = (i + 1) % n; q4(k, A[i], A[e], B[e], B[i], no[i], no[e], no[e], no[i], fs, fs, fc, fc); q4(k, B[i], B[e], C[e], C[i], face, face, face, face, fc); q4(k, C[i], C[e], D[e], D[i], ni[i], ni[e], ni[e], ni[i], fs, fs, fd, fd); }
    mt(lit ? M.none : M.glass); const col = (p) => mixc(c0, c1, Math.min(1, Math.max(0, (p[2] - z) / hh))), m = fp(f, u, z + hh * 0.5, 0.4); for (let i = 0; i < n; i++) { const e = (i + 1) % n; k.tn(m, D[i], D[e], face, face, face, col(m), col(D[i]), col(D[e])); }
    SMOOTH(); for (let i = 1, m = Math.round(ww / 30); i < m; i++) { const e = u + (i / m - 0.5) * ww; tube(k, fp(f, e, z, 0.6), fp(f, e, z + hh, 0.6), 0.7, '#e6eae7', 3); } // the bars of a wide window
  };
  /** A box on a wall: middle u, foot z, wide, high, deep. */
  const on = (f, u, z, wu, hz, dep, col, o = {}) => { const p = fp(f, u, z, dep / 2 + (o.out ?? 0)); rbox(k, p[0], p[1], z, f.nx ? dep : wu, f.nx ? wu : dep, hz, col, { r: Math.min(2, dep * 0.4), seg: 1, open: true, ...o }); };

  // ---- the door wall: one without a neighbour if there is one
  const free = lower.filter((f) => !f.blk.some((b) => b[0] < 20 && b[1] > -20)), df = free.length ? pick(q, free) : lower[Math.floor(q() * 4)], du = (q() - 0.5) * Math.max(0, df.len - 2 * R - 56), doorC = pick(q, P2050.door);
  const green = lower.filter((f) => f !== df && f.len > 60), gf = green.length && (kind === 2 || q() < 0.45) ? pick(q, green) : null, gw = gf ? Math.min(54, gf.len * 0.5) : 0, gu = gf ? (q() - 0.5) * (gf.len - 2 * R - gw) * 0.8 : 0;
  const style = [['band', 86, 38, 3, 6], ['tall', 26, 66, 3, 7], ['band', 64, 44, 5, 9], ['tall', 34, 70, 3, 5], ['band', 110, 34, 6, 8]][kind];
  const walls = (list, s0, s1, low) => list.forEach((f, fi) => {
    const use = f.len - 2 * R * 0.8 - 6, pitch = style[1] + style[4] + 6, n = Math.max(1, Math.floor((use + 14) / pitch)), bay = use / n, balc = low && use > 60 && q() < 0.6 ? Math.floor(q() * n) : -1;
    for (let s = s0; s < s1; s++) for (let i = 0; i < n; i++) {
      const u = -use / 2 + (i + 0.5) * bay, z = 2 + s * H, ww = Math.min(style[1], bay - style[4]), rnd = q(), lit = rnd < 0.07 ? 1 : rnd < 0.13 ? 2 : 0; if (ww < 10 || hidden(f, u, bay / 2 - 3, s)) continue;
      if (low && s === 0 && f === df && Math.abs(u - du) < ww / 2 + 26) continue; if (f === gf && Math.abs(u - gu) < (ww + gw) / 2 + 3) continue;
      if (balc === i && s > 0) { // a balcony: a tall door, a round-edged slab, a rail of glass with plants behind it
        const bw = Math.min(bay - 2, 56); win(f, u, z + 6, Math.min(30, ww), 66, 5, lit); SMOOTH(); on(f, u, z - 1, bw, 5, 19, wall, { r: 7, seg: far ? 1 : 2 });
        if (!far) { const g = glassOf(k), t = rcol('#cfeee6'), e = 17.6; flat(g, fp(f, u - bw / 2 + 3, z + 4, e), fp(f, u + bw / 2 - 3, z + 4, e), fp(f, u + bw / 2 - 3, z + 32, e), fp(f, u - bw / 2 + 3, z + 32, e), N(f), t); SMOOTH(); tube(k, fp(f, u - bw / 2 + 2, z + 32.6, e), fp(f, u + bw / 2 - 2, z + 32.6, e), 1, acc, 4); const r = sub(), p = fp(f, u + bw * 0.3, z + 4, 11); mt(M.leaf2); ball(k, p[0], p[1], p[2] + 7, 6, 6, 8, pick(r, LEAF), { w: 0.002 }); }
        continue;
      }
      if (low && s === 0) win(f, u, z + 24, ww, 50, style[3], lit); else win(f, u, z + 26, ww, style[2], style[3], lit);
      if (!far && rnd > 0.8) { const r = sub(), p = fp(f, u, 0, 5.5); planter(k, p[0], p[1], z + 13, ww, 7, 6, r, { da: f.nx ? Math.PI / 2 : 0 }); } // a box of herbs under the window
    }
  });
  walls(lower, 0, set ? fl - 1 : fl, true); walls(upper, fl - 1, fl, false);

  // ---- the entrance: a warm recess, a door, a canopy with a strip of light, a step, two planters
  { const f = df, z = 6; SMOOTH(); on(f, du, 0, 58, 5, 20, '#c9c8be', { r: 5, top: '#d7d5ca' }); mt(M.woodNew); on(f, du, z, 46, 78, 2.4, '#b98d5e', { r: 1 }); SMOOTH(); on(f, du - 5, z, 27, 70, 1.6, doorC, { out: 2.2, r: 0.8 }); mt(M.glass); flat(k, fp(f, du + 11, z + 4, 2.8), fp(f, du + 20, z + 4, 2.8), fp(f, du + 20, z + 69, 2.8), fp(f, du + 11, z + 69, 2.8), N(f), rcol(G[0]), rcol(G[0]), rcol(G[1]), rcol(G[1])); SMOOTH(); on(f, du, z + 80, 60, 4.5, 24, wall, { r: 7, seg: far ? 1 : 2 });
    if (!far) { on(f, du + 4, z + 32, 1.6, 11, 1.6, '#e9ecea', { out: 3.8, r: 0.6 }); mt(M.none); flat(k, fp(f, du - 20, z + 79.6, 15), fp(f, du + 20, z + 79.6, 15), fp(f, du + 20, z + 79.6, 18), fp(f, du - 20, z + 79.6, 18), [0, 0, -1], GLOW); const r = sub(); for (const s of [-1, 1]) if (!hidden(f, du + s * 34, 8, 0) && Math.abs(du + s * 34) < f.len / 2 - 6) { const p = fp(f, du + s * 34, 0, 8); planter(k, p[0], p[1], 0, 13, 13, 14, r, { tall: 1.7 }); } } }

  // ---- a planted wall: tubes of water with salad and herbs, a strip of light above it
  if (gf && !hidden(gf, gu, gw / 2, 0)) { const f = gf, r = sub(), rows = Math.max(3, Math.floor((hL - 40) / 19)); SMOOTH(); on(f, gu, 14, gw + 6, hL - 26, 2.6, mixc(acc, '#ffffff', 0.35), { r: 1 }); for (let j = 0; j < rows; j++) { const z = 24 + j * 19; SMOOTH(); if (!far) tube(k, fp(f, gu - gw / 2, z, 6), fp(f, gu + gw / 2, z, 6), 2.4, '#f6f7f3', 5); mt(M.leaf2); const n = Math.round(gw / (far ? 16 : 10)); for (let i = 0; i < n; i++) { const p = fp(f, gu + ((i + 0.5) / n - 0.5) * gw, z + 5, 6.5), t = (far ? 8.4 : 5.6) * (0.8 + r() * 0.4); ball(k, p[0], p[1], p[2], t, t, t * 0.9, pick(r, j % 2 ? SALAD : LEAF), { w: 0.001 }); } } }
  if (kind === 3 && !far) { const f = upper.length ? upper[fdir(df)] : df, s = du > 0 ? -1 : 1, z0 = upper.length ? hL + 4 : hL - H + 8; mt(M.woodNew); for (let i = 0; i < 7; i++) { const u = s * (f.len / 2 - R - 4 - i * 5); if (Math.abs(u) < f.len / 2 && !hidden(f, u, 2, fl - 1)) on(f, u, z0, 1.8, H - 14, 3.4, '#b98d5e', { r: 0.5 }); } }
  function fdir(f) { return lower.indexOf(f); }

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
    if (!far && q() < 0.3 && (p = spot(A, 6))) windHelix(k, p[0], p[1], A.z, 30);
  }
  if (c.model === 'hospital') { const f = df, z = hL - 46; for (const g of lower) { if (hidden(g, 0, 16, fl - 1)) continue; mt(M.none); on(g, 0, z + 9, 34, 11, 2.4, '#2f9a5a', { out: 3 }); on(g, 0, z - 2.5, 11, 34, 2.6, '#2f9a5a', { out: 3 }); } void f; } // a green cross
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
