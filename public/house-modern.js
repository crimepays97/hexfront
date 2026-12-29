// house-modern.js - one house of the green theme (map-theme.js "terra"): a modern block of flats, built into ONE geometry (world-kit.js).
// It stands on exactly the rectangle of the simulation, with the same storeys and the same set-back top storey (topBox in house-up.js) as the
// desert house; only DRAWN each storey is MAP.lift times as tall and holds two floors. The places of the roof emplacements, the garrison and
// the flag stay free as there. Picture only, everything random from c.seed. Built lean: windows are flat quads, so a block costs fewer
// triangles than a desert house, and the far view (farKit) drops the small parts by itself.
import { noteDoor } from './house-door.js';
import { shade, mixc, vary, rng, pick, mt } from './world-kit.js';
import { M } from './world-mats.js';
import { Q } from './sim.js';
import { topBox, roofSpot, garrisonSpot } from './house-up.js';
import { MAP } from './map-theme.js';
import { mkFace, fp, fq, fb, antenna, acUnit, dish, solar, vent, hatch } from './world-house.js';

const FL = 58;
/** The palette of the green town (the same keys as DESERT in city3d.js, so rubble and plates read it too). */
export const TERRA = {
  walls: ['#e9e7e0', '#d8d6cf', '#b8bcc0', '#a4503a', '#c8a98a', '#9fae9a', '#5f7482', '#e0d3bb', '#8f4a38'],
  roof: ['#6d7072', '#7c7d7a', '#5f6366'], trim: '#f2f1ec', edge: '#9a9c9c', dark: '#232a30', wood: '#8a6a48', shut: ['#2f4652', '#8a3f30', '#3f5a44', '#c88a2e'],
  cloth: ['#c8ccc8', '#8fa4b0', '#e0ddd2', '#b86a4a'], steel: '#8a9096', char: '#2e2e30', dirt: '#6e6a66',
  earth: ['#8d9a5a', '#7f8f4e'], road: '#55585a', yard: '#9a9a94', leaf: '#4f7a38',
};
// per style: the walls, the frame of the windows, the accent (balconies, shop boards), the material of the wall in the high-quality mode
const STYLES = [
  { walls: ['#eceae3', '#e2e0d8', '#f0ebe0'], frame: '#3a4248', accent: '#a8784c', mat: 'concrete' }, // white render, timber
  { walls: ['#a4503a', '#94463a', '#b26444'], frame: '#efebe0', accent: '#d8d4c8', mat: 'mudbrick' }, // brick
  { walls: ['#b4bac0', '#c4c8ca', '#8f98a0'], frame: '#2f363c', accent: '#2f6f8a', mat: 'concrete' }, // grey concrete
  { walls: ['#9fae9a', '#d8c6a6', '#5f7482'], frame: '#f2f1ec', accent: '#c87f3a', mat: 'concrete' }, // coloured render
];
const GLASS = [['#263442', '#263442', '#4a6478', '#40586a'], ['#1f2c38', '#1f2c38', '#36505e', '#314856'], ['#2c3a46', '#2c3a46', '#6a8ca2', '#5c7c92']];
const SIGNS = ['#b8432f', '#2f6f8a', '#3f7a44', '#c8902e', '#5a4a7a', '#33383e'];

/** Builds the house c into the kit k (centred on the house). city: all houses (which walls touch a neighbour). */
export function buildModern(k, c, city = [], far = false) { // far: the far view leaves out frames and other small parts; both draw from the same random numbers
  const q = rng((c.seed ^ 0x5bd1e995) >>> 0), S = k.S;
  const sub = () => rng(Math.floor(q() * 4294967296)); // the far kit skips small shapes: anything that may be skipped draws from its own stream
  const w = (2 * c.hw) / Q - 2, d = (2 * c.hh) / Q - 2, fl = c.fl, H = FL * MAP.lift, FH = H / 2;
  const tb = topBox(c), tx = (tb.x - c.x) / Q, ty = (tb.y - c.y) / Q, tw = (2 * tb.hw) / Q, td = (2 * tb.hh) / Q;
  const st = STYLES[c.seed % STYLES.length], wall = pick(q, st.walls), wall2 = q() < 0.45 ? pick(q, st.walls) : wall, roofC = pick(q, TERRA.roof);
  const hL = 2 + (fl >= 2 ? fl - 1 : fl) * H, top = 2 + fl * H, wm = M[st.mat];
  mt(wm); k.box(0, 0, w + 1.4, d + 1.4, 0, 6, '#77797a');
  k.box(0, 0, w, d, 4, hL - 4, wall, 0, shade(wall, 0.9));
  if (fl >= 2) k.box(tx, ty, tw, td, hL, H, wall2, 0, shade(wall2, 0.93));

  // ---- which stretches of a wall touch a neighbour: [u0, u1, storeys]
  const lower = [0, 1, 2, 3].map((fi) => mkFace(0, 0, w, d, fi, 0, hL)), upper = fl >= 2 ? [0, 1, 2, 3].map((fi) => mkFace(tx, ty, tw, td, fi, hL, top)) : [];
  for (const o of city) {
    if (o === c || o.dead) continue;
    for (const f of lower) {
      const gap = f.nx ? Math.abs(o.x - c.x) - o.hw - c.hw : Math.abs(o.y - c.y) - o.hh - c.hh, side = (o.x - c.x) * f.nx + (o.y - c.y) * f.ny;
      if (side <= 0 || gap > 16) continue;
      const u = ((o.x - c.x) * f.tx + (o.y - c.y) * f.ty) / Q, hu = (f.nx ? o.hh : o.hw) / Q;
      if (Math.abs(u) - hu < f.len / 2) f.blk.push([u - hu - 1, u + hu + 1, o.stall ? 0.4 : o.fl, gap > 4]);
    }
  }
  const hidden = (f, u, pad, s) => f.blk.some((b) => u + pad > b[0] && u - pad < b[1] && b[2] > s && !b[3]); // a wall glued to a neighbour: no window

  // ---- the door face: one without a neighbour if there is one
  const open = lower.filter((f) => !f.blk.some((b) => b[0] < 20 && b[1] > -20)), df = open.length ? pick(q, open) : lower[Math.floor(q() * 4)];
  const du = (q() - 0.5) * Math.max(0, df.len - 60);
  const shop = q() < 0.6, sign = pick(q, SIGNS);

  const window1 = (f, u, z, wd, hh, frame, glass) => { // frame and pane, two flat quads; a few panes are lit
    if (!far) { mt(M.metalPaint); fq(k, f, u - wd / 2 - 1.4, z - 1.4, u + wd / 2 + 1.4, z + hh + 1.4, 0.35, frame); }
    mt(M.glass); const lit = q() < 0.05; fq(k, f, u - wd / 2, z, u + wd / 2, z + hh, 0.6, null, lit ? ['#e8b860', '#e8b860', '#ffdc9a', '#ffdc9a'] : glass);
  };
  const balconyCol = lower.map((f) => (f.len > 56 && q() < 0.55 ? Math.floor(q() * Math.max(1, Math.floor(f.len / 30))) : -1)); // one column of balconies on some faces

  // ---- the floors: a ground floor of shop fronts or flats, above it regular windows, balconies and a band at every floor
  const face = (f, s0, s1, fi, isLower) => {
    const n = Math.max(1, Math.floor(f.len / 30)), bay = (f.len - 8) / n, glass = GLASS[(c.seed + fi) % GLASS.length];
    for (let s = s0; s < s1; s++) for (let h = 0; h < 2; h++) {
      const z0 = 2 + s * H + h * FH, ground = isLower && s === 0 && h === 0;
      for (let i = 0; i < n; i++) {
        const u = -f.len / 2 + 4 + (i + 0.5) * bay;
        if (hidden(f, u, bay / 2 - 2, s)) continue;
        if (ground) {
          if (f === df && Math.abs(u - du) < bay / 2 + 11) continue;
          if (shop) window1(f, u, z0 + 7, Math.max(10, bay - 7), 28, st.frame, glass); else window1(f, u, z0 + 14, Math.min(17, bay - 8), 22, st.frame, glass);
          continue;
        }
        if (isLower && balconyCol[fi] === i) { // a balcony: a tall door, a slab, a rail of glass with a handrail
          window1(f, u, z0 + 3, Math.min(20, bay - 6), 32, st.frame, glass);
          const bw = Math.min(26, bay - 1);
          mt(M.concreteFloor); fb(k, f, u, z0 + 0.5, bw, 2.6, 9, '#c9cac6');
          mt(M.glass); fq(k, f, u - bw / 2, z0 + 3.1, u + bw / 2, z0 + 13.5, 8.8, null, ['#7aa0b0', '#7aa0b0', '#a8c8d4', '#a8c8d4']);
          mt(M.steel); fb(k, f, u, z0 + 13.5, bw + 0.6, 1.4, 1.6, st.accent, 7.9);
          if (q() < 0.4) { const s2 = sub(); if (!far) { mt(M.leaf); const p = fp(f, u - bw / 2 + 4, z0 + 3, 4.5); k.blob(p[0], p[1], p[2] + 4, 3.6, 3.6, 4.6, vary(TERRA.leaf, s2, 0.3), s2, 0.35, true, 0.2, 0.2 * S); } }
          continue;
        }
        window1(f, u, z0 + 13, Math.min(17, bay - 9), 24, st.frame, glass);
      }
    }
  };
  lower.forEach((f, fi) => face(f, 0, fl >= 2 ? fl - 1 : fl, fi, true));
  upper.forEach((f, fi) => face(f, fl - 1, fl, fi, false));

  // ---- the floor bands (thin slabs that show the floors from far off)
  mt(M.concreteFloor);
  const band = mixc(wall, '#ffffff', 0.45), band2 = mixc(wall2, '#ffffff', 0.45);
  for (let z = 2 + FH; z < hL + 1; z += FH) k.box(0, 0, w + 1.8, d + 1.8, z - 1.6, 2.4, band);
  if (fl >= 2) k.box(tx, ty, tw + 1.8, td + 1.8, hL + FH - 1.6, 2.4, band2);
  // a strip of accent cladding up one corner
  if (q() < 0.5) { const f = df, u = (du > 0 ? -1 : 1) * (f.len / 2 - 9); if (!hidden(f, u, 8, 0)) { mt(M.woodPlank); fq(k, f, u - 7, 4, u - 4, hL - 2, 0.9, st.accent); fq(k, f, u + 4, 4, u + 7, hL - 2, 0.9, st.accent); } }

  // ---- the entrance and the shop board
  noteDoor(k, df, du, 9.5, 2, 34, 1.1, '#4a6272');
  mt(M.none); fq(k, df, du - 11, 2, du + 11, 37, 0.7, '#1c2228');
  mt(M.glass); fq(k, df, du - 9.5, 2, du - 0.6, 34, 1.0, null, ['#2a3844', '#2a3844', '#56768a', '#4a687a']); fq(k, df, du + 0.6, 2, du + 9.5, 34, 1.0, null, ['#2a3844', '#2a3844', '#4a687a', '#56768a']);
  mt(M.concreteFloor); fb(k, df, du, 38, 30, 2.6, 10, '#d8d8d2');
  fb(k, df, du, 0, 30, 2.2, 9, '#b4b4ae');
  if (shop) {
    const bw = Math.min(df.len - 16, 90), bu = Math.max(-df.len / 2 + bw / 2 + 4, Math.min(df.len / 2 - bw / 2 - 4, du));
    mt(M.metalPaint); fb(k, df, bu, 41, bw, 8, 2.4, sign);
    mt(M.none); for (let i = 0, n = Math.floor(bw / 12); i < n; i++) { if (q() < 0.2) continue; fq(k, df, bu - bw / 2 + 4 + i * 12, 43, bu - bw / 2 + 4 + i * 12 + 6 + q() * 3, 47, 2.6, '#f4f1e8'); } // letters as blocks: no real words, no brands
  }

  // ---- roofs: gravel deck, a parapet, on a lower terrace some green
  const deck = (x, y, L, Wd, z, col) => {
    mt(M.roofFlat); k.box(x, y, L - 1, Wd - 1, z, 1.5, roofC);
    mt(wm); const ph = 7, th = 2.6, pc = mixc(col, '#ffffff', 0.25);
    k.box(x, y - Wd / 2 + th / 2, L, th, z, ph, pc); k.box(x, y + Wd / 2 - th / 2, L, th, z, ph, pc); k.box(x - L / 2 + th / 2, y, th, Wd - 2 * th, z, ph, pc); k.box(x + L / 2 - th / 2, y, th, Wd - 2 * th, z, ph, pc);
  };
  deck(tx, ty, tw, td, top, wall2);
  const terrace = fl >= 2 && (tw < w - 4 || td < d - 4);
  if (terrace) deck(0, 0, w, d, hL, wall);

  // ---- things on the roofs; the places of the emplacements, the garrison and the flag stay free (same rules as world-house.js)
  const taken = [], regions = [{ x: tx, y: ty, L: tw, Wd: td, z: top + 1.5 }];
  if (terrace) regions.push({ x: 0, y: 0, L: w, Wd: d, z: hL + 1.5, hole: true });
  const spot = (R, rad) => { for (let i = 0; i < 10; i++) { const x = R.x + (q() - 0.5) * Math.max(0, R.L - 2 * rad - 10), y = R.y + (q() - 0.5) * Math.max(0, R.Wd - 2 * rad - 10); if (R.hole && Math.abs(x - tx) < tw / 2 + rad + 2 && Math.abs(y - ty) < td / 2 + rad + 2) continue; if (taken.some((t) => t[3] === R && Math.hypot(t[0] - x, t[1] - y) < t[2] + rad)) continue; taken.push([x, y, rad, R]); return [x, y]; } return null; };
  for (const key of ['mor', 'mg', 'pak']) { const s = roofSpot(c, key); taken.push([(s.x - c.x) / Q, (s.y - c.y) / Q, 16, regions[0]]); }
  for (let i = 0; i < 5; i++) { const s = garrisonSpot(c, i); taken.push([(s.x - c.x) / Q, (s.y - c.y) / Q, 8, regions[0]]); }
  {
    const fr = rng(c.seed + 311), kind = Math.floor(fr() * 3), fx = ((fr() < 0.5 ? -1 : 1) * c.hw * 0.55) / Q, fy = ((fr() < 0.5 ? -1 : 1) * c.hh * 0.55) / Q;
    if (kind === 2) { const half = Math.min(c.hw * 1.1, 110) / 2 / Q; for (let i = -2; i <= 2; i++) taken.push([fx + (i * half) / 2, fy, 24 / Q, regions[0]]); }
    else for (const e of kind ? [0, 20] : [0, 30, 58]) taken.push([fx + e / Q, fy, 9 / Q, regions[0]]);
  }
  const R0 = regions[0], rz = R0.z; let p;
  const planter = (x, y, z) => { mt(M.concrete); k.box(x, y, 16, 7, z, 4, '#8f9092'); mt(M.leaf); const s2 = sub(); for (let i = 0; i < 3; i++) k.blob(x - 5 + i * 5, y, z + 6, far ? 5 : 3.6, far ? 5 : 3.4, 3.4, vary(TERRA.leaf, s2, 0.35), s2, 0.4, true, 0.2, 0.25 * S); };
  const stairHut = (x, y, z) => { mt(wm); k.box(x, y, 24, 20, z, 26, wall, 0, shade(wall, 0.9)); mt(M.concreteFloor); k.box(x, y, 27, 23, z + 26, 2.4, '#d0d1cc'); mt(M.metalPaint); k.box(x, y + 10.4, 9, 0.8, z, 19, '#4a545c'); mt(M.glass); k.box(x + 12.2, y, 0.6, 11, z + 12, 8, '#4a6478'); };
  const panels = (x, y, z) => { for (let i = -1; i <= 1; i += 2) solar(k, x + i * 10, y, z, sub()); };
  switch (c.roof) {
    case 0: if ((p = spot(R0, 20))) panels(p[0], p[1], rz); break;
    case 1: if ((p = spot(R0, 9))) antenna(k, p[0], p[1], rz, sub()); for (let i = 0; i < 2; i++) if ((p = spot(R0, 9))) acUnit(k, p[0], p[1], rz, sub()); break;
    case 2: for (let i = 0; i < 3; i++) if ((p = spot(R0, 9))) planter(p[0], p[1], rz); break;
    case 3: if ((p = spot(R0, 15))) stairHut(p[0], p[1], rz); if ((p = spot(R0, 6))) vent(k, p[0], p[1], rz, sub()); break;
    default: if ((p = spot(R0, 11))) solar(k, p[0], p[1], rz, sub()); if ((p = spot(R0, 9))) acUnit(k, p[0], p[1], rz, sub());
  }
  const EXTRA = [[acUnit, 9], [vent, 4], [dish, 9], [hatch, 7], [solar, 11], [planter, 9], [vent, 4]];
  for (const R of regions) for (let i = 0, n = Math.min(4, 1 + Math.floor((R.L * R.Wd) / 5200 + q())); i < n; i++) {
    const [fn, rad] = pick(q, EXTRA); if (!(p = spot(R, rad))) continue;
    if (fn === planter) planter(p[0], p[1], R.z); else fn(k, p[0], p[1], R.z, sub());
  }
}

/** The kiosk that stands where the desert town has a market stall: back to the wall, (nx,ny) is the way out. */
export function kiosk(k, x, y, nx, ny, r) {
  const tx = -ny, ty = nx, bx = (u, v, dp, wd, z, h, c) => k.box(x + nx * u + tx * v, y + ny * u + ty * v, nx ? dp : wd, nx ? wd : dp, z, h, c);
  const col = pick(r, SIGNS), W = 44 + r() * 8;
  mt(M.concrete); bx(11, 0, 20, W, 0, 3, '#8a8c8c');
  mt(M.metalPaint); bx(5, 0, 6, W - 4, 3, 38, '#dcdcd6'); for (const s of [-1, 1]) bx(13, s * (W / 2 - 3), 12, 3, 3, 38, col);
  bx(13, 0, 3, W - 8, 3, 17, '#c4c6c2'); // the counter
  mt(M.none); bx(8.4, 0, 0.6, W - 12, 22, 15, '#232c34');
  mt(M.metalPaint); bx(12, 0, 24, W + 8, 41, 3.4, col); mt(M.none); bx(24.2, 0, 0.5, W * 0.6, 41.8, 1.8, '#f4f1e8');
  mt(M.woodPlank); for (let i = 0; i < 4; i++) bx(14, -W / 2 + 10 + i * ((W - 20) / 3), 5, 5, 20, 3.4, pick(r, ['#c4522f', '#d9a53a', '#7a8f3a', '#b8452f']));
}
