// city3d.js - the town in the middle of the field: sandstone houses of all sizes in groups, trodden sand instead of streets, back yards,
// rubble, and the fall of a house. Every house is ONE mesh (vertex colours), so 100 houses cost about 100 draw calls.
// SCALE as in desert-barracks.js: a soldier is 35 kit units tall, a storey 58, a door 42; 1 kit unit = Q field units.
import { doorOf, setDoor } from './house-door.js';
import * as THREE from 'three';
import { fallHouse, standHouse, fallDust } from './house-fall.js';
import { createHeaps, createShards } from './house-bake.js';
import { f2w, mat } from './models3d.js';
import { terrainH } from './terrain.js';
import { WS } from './models3d.js';
import { Q } from './sim.js';
import { FH, FW } from './field-view.js';
import { nestXOf, RT } from './rt.js';
import { FLAGS, hasFlag } from './flag-skin.js';
import { cityHit } from './city.js';
import { corners } from './tilt.js';
import { makeWorldKit, farKit, stripKit, scaled, shade, rng as seeded, mt, slimNormals } from './world-kit.js';
import { M } from './world-mats.js';
import { buildHouse } from './world-house.js';
import { smokeSources } from './world-fx.js';
import * as PR from './world-props.js';
import * as PL from './world-plants.js';
import { KINDS, SOFT_CRUSH } from './deco.js';
import { PERF } from './perf.js';
import { hqMat, hqCloth, hqForget } from './hq-tex.js';
import { mv } from './world-kit.js';
import { HOUSE, houseComplexes, takeSecs } from './houses.js';
import { areaBox } from './take-area.js';
import { depot } from './model-depot.js';
import { topBox } from './house-up.js'; // the top roof of a house: from two storeys up it is smaller and sits against a corner, the flag must stand on it (Ben 20.12.2026: flags floated one storey above the lower roof)
import { flameAnchor } from './flame-kit.js'; // flames over fire pits and in clay ovens
import { ostHouse } from './ost-world.js';
import { MAP } from './map-theme.js'; // the surroundings of this match: desert or green (terra); the town plan and the rules are the same
import { buildModern, kiosk, TERRA } from './house-modern.js';
import { build2050, P2050 } from './houses-2050.js'; // the scenery style 2050
import { DRAW2050, KIND2050 } from './props-2050.js';
import { buildOutpost, P_OUTPOST } from './houses-outpost.js'; // the scenery style Outpost
import { DRAW_OUTPOST, DRAW_OUTPOST_BIG } from './props-outpost.js';
import { townBlocks } from './far-cost.js';
import { moved, paneMat, joinPanes } from './smooth-kit.js';
import { drawPiece, grass as meadowGrass, flowers as meadowFlowers } from './props-modern.js';

export const DESERT = {
  walls: ['#c49a6c', '#b98a5f', '#a8794f', '#cfa878', '#b8895c', '#d2b088', '#9f7550', '#c8a47a', '#d8bd92'],
  roof: ['#9a7650', '#a88960', '#8f6c49'], trim: '#dcc29a', edge: '#8a6342', dark: '#2a2018', wood: '#5a3f28', shut: ['#4f6a4a', '#7a4a32', '#3f5a6a', '#8a6a3a'],
  cloth: ['#a39a6c', '#c8b98c', '#8f8a62', '#9a5a3a'], steel: '#6b6f72', char: '#3b3027',
  earth: ['#c2a676', '#b99d6e', '#cdb184', '#b3946a', '#c7ad7f'], road: '#d3b98a', yard: '#a98c60', leaf: '#6f7a4a',
};
const FL = 58, S = Q * 0.01, FAR_AT = 9;
const rng = (seed) => { let s = seed >>> 0; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; };
const pick = (r, a) => a[Math.floor(r() * a.length)];
// ---------- steel plates round the façade of a fortified house (house-up.js, the bunker upgrade): riveted sheets with straps, welded on in a hurry
function plates(k, c, P, storey = FL) {
  const w = (2 * c.hw) / Q - 2, d = (2 * c.hh) / Q - 2, top = 2 + (c.fl >= 2 ? c.fl - 1 : c.fl) * storey, h = top - 10, z0 = 5, t = 2.4, off = 1.4, steel = '#5d6468', strap = '#2b3033', rivet = '#8d949a';
  const side = (cx, cy, len, alongX) => { // one wall: the sheet, three vertical straps, two horizontal ones, a row of rivets
    const W = alongX ? len : t, D = alongX ? t : len;
    mt(M.steel); k.box(cx, cy, W, D, z0, h, steel);
    const o = t / 2 + 0.5;
    mt(M.rust);
    for (let i = -3; i <= 3; i++) { const u = (i * len) / 7.5; k.box(cx + (alongX ? u : (cx > 0 ? o : -o)), cy + (alongX ? (cy > 0 ? o : -o) : u), alongX ? 3 : 1, alongX ? 1 : 3, z0, h, strap); }
    for (const zz of [z0 + h * 0.3, z0 + h * 0.7]) k.box(cx + (alongX ? 0 : (cx > 0 ? o : -o)), cy + (alongX ? (cy > 0 ? o : -o) : 0), alongX ? len : 1, alongX ? 1 : len, zz, 3, strap);
    mt(M.steel);
    for (let i = -6; i <= 6; i++) for (const zz of [z0 + h * 0.15, z0 + h * 0.5, z0 + h * 0.85]) { const u = (i * len) / 13.5; k.box(cx + (alongX ? u : (cx > 0 ? o + 0.4 : -o - 0.4)), cy + (alongX ? (cy > 0 ? o + 0.4 : -o - 0.4) : u), 1.2, 1.2, zz, 1.2, rivet); }
  };
  for (const s of [-1, 1]) { side(0, s * (d / 2 + off), w * 0.96, true); side(s * (w / 2 + off), 0, d * 0.96, false); }
}
// ---------- a standing house (one rectangle of the simulation), every one different
function house(k, c, P) {
  const r = rng(c.seed), w = (2 * c.hw) / Q - 2, d = (2 * c.hh) / Q - 2, fl = c.fl;
  const wall = pick(r, P.walls), wall2 = r() < 0.5 ? wall : pick(r, P.walls), roof = pick(r, P.roof);
  const H1 = 2 + fl * FL;
  // the body; from two storeys up the top one is smaller and sits against a corner (a roof terrace is left)
  let top = H1, tx = 0, ty = 0, tw = w, td = d;
  if (fl >= 2) {
    const fw = 0.55 + r() * 0.45, fd = 0.55 + r() * 0.45;
    tw = w * fw; td = d * fd; tx = (w - tw) / 2 * (r() < 0.5 ? -1 : 1) * (fw < 0.99 ? 1 : 0); ty = (d - td) / 2 * (r() < 0.5 ? -1 : 1) * (fd < 0.99 ? 1 : 0);
    k.box(0, 0, w, d, 0, 2 + (fl - 1) * FL, wall); k.box(tx, ty, tw, td, 2 + (fl - 1) * FL, FL, wall2);
  } else k.box(0, 0, w, d, 0, H1, wall);
  const lowTop = 2 + (fl >= 2 ? fl - 1 : fl) * FL;
  // flat roofs with a rim; the lower terrace gets one as well
  const rim = (x, y, L, Wd, z, col) => { k.box(x, y - Wd / 2 + 1.5, L, 3, z, 6, col); k.box(x, y + Wd / 2 - 1.5, L, 3, z, 6, col); k.box(x - L / 2 + 1.5, y, 3, Wd - 6, z, 6, col); k.box(x + L / 2 - 1.5, y, 3, Wd - 6, z, 6, col); };
  k.box(tx, ty, tw - 1, td - 1, top, 1.5, roof);
  rim(tx, ty, tw, td, top, P.edge);
  if (fl >= 2 && (tw < w - 4 || td < d - 4)) { k.box(0, 0, w - 1, d - 1, lowTop, 1.2, roof); rim(0, 0, w, d, lowTop, P.edge); }
  // wood beam ends under the rim and a light band at the storey line
  if (r() < 0.7) for (let x = -w / 2 + 8; x < w / 2 - 6; x += 13) { k.box(x, d / 2 + 1.5, 3, 4, lowTop - 8, 3, P.wood); k.box(x, -d / 2 - 1.5, 3, 4, lowTop - 8, 3, P.wood); }
  if (fl >= 2 && r() < 0.6) { k.box(0, 0, w + 1.2, d + 1.2, 2 + FL - 3, 2, P.trim); }
  // doors (arched) and windows on every face
  const dFace = Math.floor(r() * 4), dPos = (r() - 0.5) * 0.5, faces = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  faces.forEach(([nx, ny], fi) => {
    const long = nx ? d : w, n = Math.max(1, Math.floor(long / 34));
    for (let s = 0; s < fl; s++) {
      const top0 = fl >= 2 && s === fl - 1, w0 = top0 ? tw : w, d0 = top0 ? td : d, ox = top0 ? tx : 0, oy = top0 ? ty : 0, lg = nx ? d0 : w0;
      const nn = Math.max(1, Math.floor(lg / 34));
      for (let i = 0; i < nn; i++) {
        const t = ((i + 0.5) / nn - 0.5) * (lg - 18) + (nx ? oy : ox), z = 2 + s * FL + 22, ww = r() < 0.3 ? 11 : 13, hh = r() < 0.3 ? 20 : 22; // as the windows of the base: 13 x 22
        if (fi === dFace && s === 0 && Math.abs(t - dPos * long) < 26) continue;
        if (r() < 0.14) continue; // blank wall
        const sh = r() < 0.4 ? pick(r, P.shut) : null, fx = nx ? nx * ((top0 ? tw : w) / 2) + (top0 ? tx : 0) * 0 : 0;
        if (nx) { const x = nx * w0 / 2 + ox; k.box(x, t, 1.4, ww, z, hh, P.dark); k.box(x + nx * 0.4, t, 2.2, ww + 4, z - 2, 2, P.trim); if (sh) { k.box(x + nx * 1, t - ww / 2 - 2, 1.2, 4, z, hh, sh); k.box(x + nx * 1, t + ww / 2 + 2, 1.2, 4, z, hh, sh); } }
        else { const y = ny * d0 / 2 + oy; k.box(t, y, ww, 1.4, z, hh, P.dark); k.box(t, y + ny * 0.4, ww + 4, 2.2, z - 2, 2, P.trim); if (sh) { k.box(t - ww / 2 - 2, y + ny * 1, 4, 1.2, z, hh, sh); k.box(t + ww / 2 + 2, y + ny * 1, 4, 1.2, z, hh, sh); } }
        void fx; void n;
      }
    }
  });
  { // the door: wooden, with a lintel and a worn step
    const [nx, ny] = faces[dFace], long = nx ? d : w, t = dPos * long, col = pick(r, [P.wood, P.shut[0], P.shut[Math.min(1, P.shut.length - 1)]]);
    if (nx) { k.box(nx * w / 2, t, 1.6, 24, 2, 42, col); k.box(nx * (w / 2 + 0.4), t, 2.6, 30, 42, 3, P.trim); k.box(nx * (w / 2 + 4), t, 8, 26, 0, 3, P.trim); }
    else { k.box(t, ny * d / 2, 24, 1.6, 2, 42, col); k.box(t, ny * (d / 2 + 0.4), 30, 2.6, 42, 3, P.trim); k.box(t, ny * (d / 2 + 4), 26, 8, 0, 3, P.trim); }
    for (let i = 0; i < 2; i++) { const o = (r() - 0.5) * 30; if (nx) k.box(nx * (w / 2 + 12), t + o, 11, 11, 0, 11, '#7a5a38'); else k.box(t + o, ny * (d / 2 + 12), 11, 11, 0, 11, '#7a5a38'); }
  }
  // an outside stair to the roof terrace
  if (fl >= 2 && r() < 0.4) { const fi = (dFace + 1 + Math.floor(r() * 3)) % 4, [nx, ny] = faces[fi], n = 7, run = nx ? d : w, base = (r() - 0.5) * (run - 70); for (let i = 0; i < n; i++) { const z = 3 + i * (FL / n); if (nx) k.box(nx * (w / 2 + 5 + (n - i) * 5), base, 6, 18, 0, z + 4, wall2); else k.box(base, ny * (d / 2 + 5 + (n - i) * 5), 18, 6, 0, z + 4, wall2); } }
  // roof life on the highest roof
  const px = (u) => tx + (r() - 0.5) * u * tw, py = (u) => ty + (r() - 0.5) * u * td, rz = top + 1.5;
  switch (c.roof) {
    case 0: { const x = px(0.5), y = py(0.5); for (const sx of [-5, 5]) for (const sy of [-5, 5]) k.box(x + sx, y + sy, 2, 2, rz, 9, P.steel); k.cyl(x, y, 9, rz + 9, 15, P.steel); break; } // water tank
    case 1: { const x = px(0.5), y = py(0.5); k.cyl(x, y, 1.1, rz, 46, P.steel); k.box(x, y, 14, 1.2, rz + 36, 1.2, P.steel); for (let i = 0; i < 2; i++) k.box(px(0.7), py(0.7), 13, 11, rz, 10, '#9b9788'); break; } // antenna and cooling units
    case 2: { const x = px(0.3), y = py(0.3), L = Math.min(46, tw * 0.6), Wd = Math.min(34, td * 0.6); for (const sx of [-1, 1]) for (const sy of [-1, 1]) k.box(x + sx * L / 2, y + sy * Wd / 2, 1.8, 1.8, rz, 28, P.steel); k.box(x, y, L + 6, Wd + 6, rz + 28, 1.2, pick(r, P.cloth)); break; } // shade cloth
    case 3: { k.box(px(0.5), py(0.5), 22, 20, rz, 24, wall2); k.box(px(0.5), py(0.5), 25, 23, rz + 24, 2.5, P.trim); k.cyl(px(0.6), py(0.6), 4, rz, 18, wall); break; } // stair hut and a chimney
    default: { const x = px(0.4), y = py(0.4); k.box(x, y, 24, 1, rz + 26, 0.8, pick(r, P.cloth)); k.cyl(x - 12, y, 1, rz, 26, P.steel); k.cyl(x + 12, y, 1, rz, 26, P.steel); for (let i = 0; i < 3; i++) k.box(px(0.7), py(0.7), 11, 11, rz, 11, '#8a6a3a'); } // washing line and crates
  }
}

// ---------- what is left of it (Ben 17.12.2026: less low-poly): a lumpy heap with ash round it, many chunks of masonry of all sizes, leaning wall slabs,
// splintered beams sticking out, roof tiles lying about and wall stumps with a broken top. Drawn with the world kit (flat faces like the houses).
export function rubble(k, c, P) {
  const r = rng(c.seed + 77), w = (2 * c.hw) / Q, d = (2 * c.hh) / Q, cols = [...P.walls, ...P.walls, ...P.roof, P.trim], dirt = P.dirt || '#7d6246';
  const rise = (u, v) => Math.max(0, 1 - Math.hypot(u / w, v / d) * 1.5); // 1 in the middle, 0 at the rim: the heap is highest in the middle
  mt(M.ash);
  k.blob(0, 0, 0, w * 0.6, d * 0.6, 2.2, P.char, r, 0.3, false, 0.12); // the ash skirt
  mt(M.sand);
  k.blob(0, 0, 0, w * 0.47, d * 0.47, 11, shade(dirt, 0.85), r, 0.42, false, 0.2); // the heap
  mt(M.ash);
  for (let i = 0; i < 4; i++) { const u = (r() - 0.5) * w * 0.9, v = (r() - 0.5) * d * 0.9; k.disc(u, v, 0.5, 6 + r() * 12, P.char, 7, 0.55 + r() * 0.4); } // burnt patches
  const n = Math.round(30 + (w * d) / 300);
  mt(M.rock);
  for (let i = 0; i < n; i++) { // chunks of masonry, big and high in the middle, small ones all round
    const u = (r() - 0.5) * w * 0.94, v = (r() - 0.5) * d * 0.94, m = rise(u, v), s = 3 + r() * (6 + 12 * m * m);
    k.blob(u, v, 1 + m * 9 + s * 0.12, s * (0.75 + r() * 0.5), s * (0.75 + r() * 0.5), s * (0.35 + r() * 0.35), pick(r, cols), r, 0.6, r() < 0.4, 0.22);
  }
  mt(M.plasterOld);
  for (let i = 0; i < 9; i++) { // fallen wall slabs, leaning on the heap
    const u = (r() - 0.5) * w * 0.75, v = (r() - 0.5) * d * 0.75, a = r() * 6.283, T = 0.25 + r() * 0.75, L = 13 + r() * 20, H = 8 + r() * 11, th = 1.4 + r() * 1.2;
    const ca = Math.cos(a), sa = Math.sin(a), cT = Math.cos(T), sT = Math.sin(T), z = rise(u, v) * 9 + H / 2 * cT + L / 2 * sT * 0.6;
    k.obox([u, v, z], [ca * L / 2 * cT, sa * L / 2 * cT, L / 2 * sT], [-sa * th, ca * th, 0], [-ca * sT * H / 2, -sa * sT * H / 2, cT * H / 2], pick(r, P.walls));
  }
  mt(M.woodOld);
  for (let i = 0; i < 11; i++) { // beams: some lie, some stick out of the heap at a slant
    const u = (r() - 0.5) * w * 0.8, v = (r() - 0.5) * d * 0.8, a = r() * 6.283, T = 0.1 + r() * 0.65, L = 14 + r() * 26, th = 0.9 + r() * 0.5;
    const ca = Math.cos(a), sa = Math.sin(a), cT = Math.cos(T), sT = Math.sin(T), z = rise(u, v) * 8 + 1.5 + L / 2 * sT;
    k.obox([u, v, z], [ca * L / 2 * cT, sa * L / 2 * cT, L / 2 * sT], [-sa * th, ca * th, 0], [-ca * sT * th, -sa * sT * th, cT * th], r() < 0.3 ? P.dark : P.wood);
  }
  mt(M.rooftile);
  for (let i = 0; i < 46; i++) { // roof tiles and plaster flakes
    const u = (r() - 0.5) * w * 1.05, v = (r() - 0.5) * d * 1.05, z = rise(u, v) * 9 + 0.6, a = r() * 6.283, l = 2.2 + r() * 3.4, ca = Math.cos(a), sa = Math.sin(a);
    k.tri([u, v, z], [u + ca * l, v + sa * l, z + r() * 1.6], [u - sa * l * 0.7, v + ca * l * 0.7, z + r() * 1.2], pick(r, [...P.roof, P.trim, P.walls[0]]), [u, v, z - 4]);
  }
  mt(M.mudbrick);
  for (let i = 0; i < 4; i++) { // the remains of the walls: a broken, stepped top
    const horiz = r() < 0.5, sg = r() < 0.5 ? -1 : 1, off = (horiz ? d : w) / 2 - 2.5, len = 22 + r() * 40, segs = 5 + Math.floor(r() * 4), start = (r() - 0.5) * ((horiz ? w : d) - len), col = pick(r, P.walls);
    for (let j = 0; j < segs; j++) {
      const t = start - len / 2 + ((j + 0.5) / segs) * len, hgt = Math.max(4, 8 + r() * 30 - Math.abs(j - segs / 2) * 2.2 * r()), sl = len / segs + 0.4;
      if (horiz) { k.box(t, sg * off, sl, 4.4, 0, hgt, col, 0, shade(col, 0.7)); if (r() < 0.5) k.box(t + (r() - 0.5) * 2, sg * off, sl * 0.55, 4, hgt, 2 + r() * 5, col, 0); }
      else { k.box(sg * off, t, 4.4, sl, 0, hgt, col, 0, shade(col, 0.7)); if (r() < 0.5) k.box(sg * off, t + (r() - 0.5) * 2, 4, sl * 0.55, hgt, 2 + r() * 5, col, 0); }
    }
  }
}

// ---------- the ground of the town: painted into the field texture (paintTown), here only the things standing on it:
// lanterns, barrels, crates, jars, market stalls, wells, carts, trees, bushes and sandbags, thinning out towards both ends of the town
const WOODC = ['#6b4a2e', '#7a5a38', '#5e4128', '#85633d'];
const FRUIT = ['#c4522f', '#d9a53a', '#7a8f3a', '#b8452f', '#e0c068'];

/** The same kit, but everything drawn by it is grown by s around (ox,oy): the props are made small and scaled to the size of the drawn men. */
const sc = (k, ox, oy, s) => ({ box: (lx, ly, L, Wd, z, h, c, da) => k.box(ox + (lx - ox) * s, oy + (ly - oy) * s, L * s, Wd * s, z * s, h * s, c, da), cyl: (lx, ly, r, z, h, c) => k.cyl(ox + (lx - ox) * s, oy + (ly - oy) * s, r * s, z * s, h * s, c) });
function barrelOld(k, x, y, r) {
  const k0 = k; k = sc(k, x, y, 1.9);
  k.cyl(x, y, 4.6, 0, 9.5, pick(r, WOODC)); k.cyl(x, y, 4.9, 1.6, 1.1, '#3d3a36'); k.cyl(x, y, 4.9, 6.6, 1.1, '#3d3a36'); k.cyl(x, y, 3.9, 9.5, 0.5, '#2a2018');
  if (r() < 0.35) { const a = r() * 6; barrel(k0, x + Math.cos(a) * 13, y + Math.sin(a) * 13, () => 0.9); }
}
function crateOld(k, x, y, r, z = 0, top = true) { const k0 = k; if (top) k = sc(k, x, y, 1.7); const s = 8 + r() * 5, c = pick(r, WOODC); k.box(x, y, s, s, z, s * 0.85, c, r() * 3); k.box(x, y, s + 0.8, s + 0.8, z + s * 0.85, 1, '#9a7a52', 0); if (z === 0 && r() < 0.35) crate(k, x + (r() - 0.5) * 3, y + (r() - 0.5) * 3, () => 0.2, s * 0.85, false); void k0; }
function jarOld(k, x, y, r) { k = sc(k, x, y, 1.9); const c = pick(r, ['#a5643c', '#b8744a', '#8e5535']); k.cyl(x, y, 3, 0, 6.5, c); k.cyl(x, y, 1.8, 6.5, 2.2, c); k.cyl(x, y, 2.3, 8.2, 0.8, '#6e4025'); }
function sacksOld(k, x, y, r) { k = sc(k, x, y, 1.8); for (let i = 0; i < 3; i++) k.box(x + (i - 1) * 6 + (r() - 0.5) * 2, y + (r() - 0.5) * 3, 6.5, 5, 0, 4.5 + r() * 2, pick(r, ['#c8b98c', '#b9a878', '#d6c89c']), r() * 2); }
function lanternOld(k, x, y, ux, uy) { // a post with an arm and a warm lamp, the arm points over the way (ux,uy)
  k = sc(k, x, y, 1.35);
  k.cyl(x, y, 1.1, 0, 46, '#2f2a26'); k.cyl(x, y, 2.2, 0, 3, '#3d3a36');
  const ax = x + ux * 5, ay = y + uy * 5; k.box((x + ax) / 2, (y + ay) / 2, ux ? 5.5 : 1.4, uy ? 5.5 : 1.4, 43, 1.4, '#2f2a26');
  k.box(ax, ay, 4.6, 4.6, 34, 8, '#ffd27a'); k.box(ax, ay, 5.6, 5.6, 42, 1.4, '#2a2018'); k.box(ax, ay, 3.2, 3.2, 33, 1.2, '#2a2018');
}
function stallOld(k, x, y, nx, ny, r) { // a market stall against a wall: back to the wall, (nx,ny) is the way out
  k = sc(k, x, y, 1.45);
  const tx = -ny, ty = nx, bx = (u, v, dp, wd, z, h, c) => k.box(x + nx * u + tx * v, y + ny * u + ty * v, nx ? dp : wd, nx ? wd : dp, z, h, c);
  const W = 34 + r() * 6, D = 14, cloth = [pick(r, ['#b5452f', '#a8592f', '#3f6a7a', '#7a8a3a']), '#e6dcc0'];
  for (const sv of [-1, 1]) for (const su of [3, D - 1]) k.cyl(x + nx * su + tx * sv * (W / 2 - 1), y + ny * su + ty * sv * (W / 2 - 1), 0.9, 0, su < 5 ? 34 : 29, '#5a3f28');
  bx(D / 2 + 1, 0, D - 2, W - 4, 8, 2.4, pick(r, WOODC)); // the counter
  bx(D - 3, 0, 1.6, W - 4, 0, 8, '#6b4a2e'); // its front
  const n = 7; for (let i = 0; i < n; i++) bx(D / 2 + 1 - i * 0.0, ((i + 0.5) / n - 0.5) * (W + 2), D + 5 - (i % 2) * 0.01, (W + 2) / n, 34.5 - 0.35 * 0, 1.3, cloth[i % 2]); // the awning: stripes
  for (let i = 0; i < 5; i++) bx(3 + r() * (D - 7), (r() - 0.5) * (W - 10), 4.4, 4.4, 10.4, 3 + r() * 1.5, pick(r, FRUIT)); // goods on the counter
  bx(D / 2 + 1, W / 2 - 6, 6, 6, 0, 6.5, pick(r, WOODC)); bx(5, -W / 2 + 5, 7, 7, 0, 5, '#c8b98c'); bx(5, -W / 2 + 5, 6, 5.5, 5, 4, '#b9a878'); bx(7, -W / 2 + 12, 6, 5, 0, 4.5, '#d6c89c');
}
function wellOld(k, x, y, r) { k = sc(k, x, y, 1.6); k.cyl(x, y, 7.5, 0, 9, '#b7a483'); k.cyl(x, y, 5.6, 9, 0.8, '#1f1a14'); for (const s of [-1, 1]) k.box(x + s * 7.5, y, 1.8, 1.8, 0, 28, '#5a3f28'); k.box(x, y, 17, 2, 28, 2, '#5a3f28'); k.box(x + (r() - 0.5) * 3, y, 3.5, 3.5, 17, 4.5, '#6b4a2e'); }
function cartOld(k, x, y, a, r) { k = sc(k, x, y, 1.6); const c = Math.cos(a), s = Math.sin(a), p = (u, v) => [x + c * u - s * v, y + s * u + c * v]; // a two-wheeled hand cart, long axis along (c,s)
  const bed = p(0, 0); k.box(bed[0], bed[1], 26, 13, 7, 3, pick(r, WOODC), -a); for (const sv of [-1, 1]) { const w = p(0, sv * 8); k.cyl(w[0], w[1], 0.01, 0, 0.01, '#000'); k.box(w[0], w[1], 8, 1.6, 0.5, 8, '#4a3626', -a); const sd = p(0, sv * 6.4); k.box(sd[0], sd[1], 26, 1.4, 8.4, 5, '#6b4a2e', -a); }
  const sh = p(-21, 0); k.box(sh[0], sh[1], 16, 1.6, 8, 1.4, '#4a3626', -a); for (let i = 0; i < 3; i++) { const g = p((r() - 0.5) * 18, (r() - 0.5) * 6); k.box(g[0], g[1], 6, 5, 10, 5, pick(r, ['#c8b98c', '#d9a53a', '#c4522f']), r() * 3); } }
// ?oldworld=1 (development): the town as it was drawn before world-house.js and world-plants.js, for a fair before/after measurement (test/world-shots.mjs)
let OLDW = typeof location !== 'undefined' && /[?&]oldworld=1/.test(location.search);
const sub = (r) => seeded(Math.floor(r() * 4294967296)); // one number of the town's stream seeds a whole plant: changing a plant never moves its neighbours
function palm0(k, x, y, r) { if (OLDW) return palmOld(k, x, y, r); PL.palm(k, x, y, sub(r)); }
function palmOld(k, x, y, r) { k = sc(k, x, y, 1.5); const h = 34 + r() * 14; k.cyl(x, y, 1.8, 0, h, '#6a5238'); k.cyl(x, y, 2.4, 0, 3, '#5a4630'); for (let i = 0; i < 6; i++) { const a = i * 1.047 + r() * 0.4; k.box(x + Math.cos(a) * 7, y + Math.sin(a) * 7, 14, 3, h - 1 - (i % 2) * 2, 1.4, '#5f7a3a', -a); } k.box(x, y, 5, 5, h - 1, 3, '#4f6a30'); }
function bush0(k, x, y, r) { if (OLDW) return bushOld(k, x, y, r); const s = sub(r); if (s() < 0.3) PL.dryShrub(k, x, y, s, 1.5); else PL.bush(k, x, y, s, 1.4); }
function bushOld(k, x, y, r) { k = sc(k, x, y, 1.6); for (let i = 0; i < 3; i++) k.box(x + (r() - 0.5) * 7, y + (r() - 0.5) * 7, 6 + r() * 5, 6 + r() * 5, 0, 3 + r() * 4, pick(r, ['#7a7a45', '#8a8550', '#6a6e3c']), r() * 3); }
function sandbagsOld(k, x, y, ang, n, r) { k = sc(k, x, y, 1.8); const c = Math.cos(ang), s = Math.sin(ang); for (let row = 0; row < 2; row++) for (let i = 0; i < n - row; i++) { const u = (i - (n - 1) / 2 + row * 0.5) * 8.4; k.box(x + c * u, y + s * u, 8, 5, row * 4, 4, pick(r, ['#b7a67a', '#a8976c', '#c2b184']), -ang + (r() - 0.5) * 0.12); } }

// ---------- the bigger things of the transition between town and desert (no collision, like all the props)
function datePalm0(k, x, y, h, r) { if (OLDW) return datePalmOld(k, x, y, h, r); PL.palmTree(k, x, y, sub(r), { kind: 'date', h: h * 1.3 }); }
function datePalmOld(k, x, y, h, r) { // a leaning trunk in rings, drooping fronds in two pieces, bunches of dates
  const lx = (r() - 0.5) * 16, ly = (r() - 0.5) * 16, n = 7;
  for (let i = 0; i < n; i++) { const q = i / n, w = 7 - q * 2.6; k.cyl(x + lx * q * q, y + ly * q * q, w / 2 + (i % 2) * 0.5, q * h, h / n + 0.5, i % 2 ? '#7a5e3e' : '#6a5034'); }
  const tx = x + lx, ty = y + ly;
  for (let i = 0; i < 9; i++) { const a = i * 0.698 + r() * 0.3, c = Math.cos(a), s = Math.sin(a), col = i % 3 ? '#5f7a34' : '#76893c', L = 17 + r() * 8;
    k.box(tx + c * L * 0.4, ty + s * L * 0.4, L * 0.85, 7, h + 1 + (i % 2) * 3, 1.6, col, -a); k.box(tx + c * L, ty + s * L, L * 0.6, 4.5, h - 5 - r() * 4, 1.4, col, -a); }
  k.cyl(tx, ty, 4.5, h - 2, 7, '#4f6a2c');
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + r(); k.box(tx + Math.cos(a) * 5, ty + Math.sin(a) * 5, 3.5, 3.5, h - 8, 6, '#b5702c'); }
}
function grass0(k, x, y, R, n, r) { if (OLDW) return grassOld(k, x, y, R, n, r); PL.grassPatch(k, x, y, R, Math.ceil(n / 3), sub(r)); }
function grassOld(k, x, y, R, n, r) { for (let i = 0; i < n; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * R; k.box(x + Math.cos(a) * d, y + Math.sin(a) * d, 1.6 + r() * 2.4, 1.2, 0, 3 + r() * 7, pick(r, ['#8a8a4a', '#a39a5c', '#b8a866', '#76783e']), r() * 3); } }
function stones0(k, x, y, n, big, r) { if (OLDW) return stonesOld(k, x, y, n, big, r); PL.rocks(k, x, y, n, big, sub(r)); }
function stonesOld(k, x, y, n, big, r) { for (let i = 0; i < n; i++) { const a = r() * 6.283, d = i ? big * (0.7 + r()) : 0, s = i ? big * (0.3 + r() * 0.45) : big, col = pick(r, ['#a8845c', '#97764f', '#b8966a', '#8a6c4a']), X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d, t = r() * 3;
  k.box(X, Y, s * 1.3, s, 0, s * 0.5, col, t); k.box(X + (r() - 0.5) * 3, Y + (r() - 0.5) * 3, s * 0.85, s * 0.7, s * 0.45, s * 0.34, col, t + 0.5); } }
function grove0(k, x, y, r) { if (OLDW) return groveOld(k, x, y, r); PL.grove(k, x, y, sub(r)); }
function groveOld(k, x, y, r) { const n = 3 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const a = i * 2.4 + r(), d = i ? 24 + r() * 34 : 0; datePalmOld(k, x + Math.cos(a) * d, y + Math.sin(a) * d, 58 + r() * 40, r); } grass(k, x, y, 62, 46, r); stones(k, x + 40, y - 30, 3, 8, r); for (let i = 0; i < 4; i++) bush(k, x + (r() - 0.5) * 90, y + (r() - 0.5) * 90, r); }
function mudWallOld(k, x, y, ang, r, P) { // what is left of a garden wall: pieces of very different height with gaps and fallen bricks
  const c = Math.cos(ang), s = Math.sin(ang), col = pick(r, P.walls);
  for (let i = -3; i <= 3; i++) { if (r() < 0.18) continue; const u = i * 19, h = Math.max(4, 26 - Math.abs(i) * 5 + (r() - 0.5) * 14); k.box(x + c * u, y + s * u, 19.5, 7, 0, h, col, -ang); if (h > 14) k.box(x + c * u, y + s * u, 20, 8.5, h, 2.2, P.edge, -ang); }
  for (let i = 0; i < 9; i++) { const u = (r() - 0.5) * 140, o = (r() < 0.5 ? -1 : 1) * (7 + r() * 16); k.box(x + c * u - s * o, y + s * u + c * o, 6 + r() * 5, 4, 0, 2.5 + r() * 2, col, r() * 3); }
  grass(k, x, y, 46, 14, r);
}
function campOld(k, x, y, r, P) { // a nomad tent (a ridge roof of narrowing layers, striped), a fire ring and the household round it
  const a = r() * 6.283, c = Math.cos(a), s = Math.sin(a), cl = pick(r, [['#8a3f2c', '#c8b183'], ['#4a5a62', '#cdb98c'], ['#6e5a3a', '#d8c59a']]);
  for (let i = 0; i < 9; i++) k.box(x, y, 58 - i * 0.6, 46 * (1 - i / 9.4), 3 + i * 3.4, 3.5, cl[Math.floor(i / 2) % 2], -a);
  k.box(x, y, 66, 2, 33, 2, '#4a3626', -a); for (const e of [-33, 33]) k.cyl(x + c * e, y + s * e, 1.3, 0, 37, '#4a3626');
  k.box(x + c * 29.6, y + s * 29.6, 1.5, 15, 0, 20, P.dark, -a); k.box(x + c * 40, y + s * 40, 20, 24, 0, 0.9, cl[0], -a); // the way in and a rug
  const fx = x + c * 66, fy = y + s * 66;
  for (let i = 0; i < 8; i++) k.box(fx + Math.cos(i * 0.785) * 9, fy + Math.sin(i * 0.785) * 9, 5, 4, 0, 3.5, '#8a7a66', i * 0.785);
  k.box(fx, fy, 11, 2.4, 0.5, 2.4, P.char, 0.6); k.box(fx, fy, 11, 2.4, 1.6, 2.4, P.char, -0.7); k.box(fx, fy, 4, 4, 2, 4, '#ff9a3a', 0.4);
  jar(k, fx + s * 20, fy - c * 20, r); sacks(k, x - s * 40, y + c * 40, r); barrel(k, x + s * 40, y - c * 40, r);
}

// The things of the town come from world-props.js; the old ones stay for ?oldworld=1. Each takes one number from the town stream (sub).
const posr = (x, y) => seeded(((Math.round(x * 31) * 73856093) ^ (Math.round(y * 31) * 19349663)) >>> 0);
let FIRES = null; // filled while ground() runs: where a fire or an oven smokes (kit units of the ground)
const fire = (o) => { if (FIRES && o && o.smoke) FIRES.push(o.smoke); };
function barrel0(k, x, y, r) { if (OLDW) return barrelOld(k, x, y, r); PR.barrel(k, x, y, sub(r)); }
function crate0(k, x, y, r, z = 0, top = true) { if (OLDW) return crateOld(k, x, y, r, z, top); PR.crate(k, x, y, sub(r)); }
function jar0(k, x, y, r) { if (OLDW) return jarOld(k, x, y, r); PR.jars(k, x, y, sub(r)); }
function sacks(k, x, y, r) { if (OLDW) return sacksOld(k, x, y, r); PR.sacks(k, x, y, sub(r)); }
function lantern0(k, x, y, ux, uy) { if (OLDW) return lanternOld(k, x, y, ux, uy); PR.lantern(k, x, y, ux, uy, posr(x, y)); }
function stall(k, x, y, nx, ny, r) { if (OLDW) return stallOld(k, x, y, nx, ny, r); PR.stall(k, x, y, nx, ny, r); }
function well0(k, x, y, r) { if (OLDW) return wellOld(k, x, y, r); PR.well(k, x, y, sub(r)); }
function cart0(k, x, y, a, r) { if (OLDW) return cartOld(k, x, y, a, r); PR.cart(k, x, y, a, sub(r)); }
function sandbags0(k, x, y, ang, n, r) { if (OLDW) return sandbagsOld(k, x, y, ang, n, r); PR.sandbags(k, x, y, ang, n, sub(r)); }
function mudWall0(k, x, y, ang, r, P) { if (OLDW) return mudWallOld(k, x, y, ang, r, P); PR.mudWall(k, x, y, ang, sub(r), P.walls); }
function camp0(k, x, y, r, P) { if (OLDW) return campOld(k, x, y, r, P); fire(PR.camp(k, x, y, sub(r))); }
/** Decoration (palms, bushes, crates, wells, camps ...) is DECO times its modelled size (Bene 15.12.). Only the outermost call scales, around its own spot; what it calls inside
 *  (a grove's palms, the crates of a camp) is carried along by it, positions and sizes alike. */
const DECO = 1.5;
let decoDepth = 0;
let REC = null; // while ground() runs for a list: every piece of decoration a vehicle can meet (deco.js); the number in the list is the id of the piece
const note = (kind, X, Y, fn, rad) => {
  if (!REC) return fn();
  const k0 = REC.kit.counts ? REC.kit.counts() : null, out = fn(), K = KINDS[kind];
  const d = { kind, x: X * Q + REC.cx, y: Y * Q + REC.cy, r: rad ?? K[1], solid: !!K[0] };
  if (k0) { const k1 = REC.kit.counts(); d.rg = []; for (const [i, n] of k1) { const a = k0.get(i) || 0; if (n > a) d.rg.push([i, a, n]); } } // which triangles of which strip are this piece
  REC.items.push(d);
  return out;
};
const bigger = (fn, kind, radOf) => (k, x, y, ...a) => { if (decoDepth) return fn(k, x, y, ...a); decoDepth++; try { const run = () => fn(scaled(k, x, y, DECO), x, y, ...a); return kind ? note(kind, x, y, run, radOf && radOf(a)) : run(); } finally { decoDepth--; } };
const palm = bigger(palm0, 'palm');
const datePalm = bigger(datePalm0, 'datePalm');
const grove = bigger(grove0, 'grove');
const bush = bigger(bush0, 'bush');
const sandbags = bigger(sandbags0, 'sandbags');
const crate = bigger(crate0, 'crate');
const barrel = bigger(barrel0, 'barrel');
const jar = bigger(jar0, 'jar');
const well = bigger(well0, 'well');
const cart = bigger(cart0, 'cart');
const lantern = bigger(lantern0, 'lantern');
const grass = bigger(grass0);
const stones = bigger(stones0, 'stones', (a) => a[1] * 2);
const mudWall = bigger(mudWall0, 'mudWall');
const camp = bigger(camp0, 'camp');
// new pieces: by a wall (a = along the wall), in a back yard, loose in the lanes and out in the transition (d = distance beyond the town)
function wallExtra(k, X, Y, a, r) {
  const q = r(), s = sub(r);
  if (q < 0.2) note('baskets', X, Y, () => PR.baskets(k, X, Y, s)); else if (q < 0.38) note('clothesLine', X, Y, () => PR.clothesLine(k, X, Y, a, s)); else if (q < 0.5) note('signPost', X, Y, () => PR.signPost(k, X, Y, a, s)); else if (q < 0.62) note('coop', X, Y, () => PR.coop(k, X, Y, a, s));
  else if (q < 0.72) note('hayStack', X, Y, () => PR.hayStack(k, X, Y, s)); else if (q < 0.82) note('clayOven', X, Y, () => fire(PR.clayOven(k, X, Y, s))); else if (q < 0.91) note('trough', X, Y, () => PR.trough(k, X, Y, a, s)); else note('rugStand', X, Y, () => PR.rugStand(k, X, Y, a, s));
}
function yardExtra(k, X, Y, r) {
  const q = r(), s = sub(r), a = r() * 3.14;
  if (q < 0.3) note('clayOven', X, Y, () => fire(PR.clayOven(k, X, Y, s))); else if (q < 0.5) note('coop', X, Y, () => PR.coop(k, X, Y, a, s)); else if (q < 0.7) note('clothesLine', X, Y, () => PR.clothesLine(k, X, Y, a, s)); else if (q < 0.85) note('firePit', X, Y, () => fire(PR.firePit(k, X, Y, s))); else note('hayStack', X, Y, () => PR.hayStack(k, X, Y, s));
}
function looseExtra(k, X, Y, d, r) {
  const q = r(), s = sub(r), a = r() * 6.283;
  if (q < 0.12) note('plant', X, Y, () => PL.agave(k, X, Y, s, 1.2)); else if (q < 0.22) note('plant', X, Y, () => PL.opuntia(k, X, Y, s, 1.2)); else if (q < 0.34) note('plant', X, Y, () => PL.dryShrub(k, X, Y, s, 1.4));
  else if (q < 0.46) note('tyrePile', X, Y, () => PR.tyrePile(k, X, Y, s)); else if (q < 0.55) note('signPost', X, Y, () => PR.signPost(k, X, Y, a, s)); else if (q < 0.64) note('hayStack', X, Y, () => PR.hayStack(k, X, Y, s)); else if (q < 0.72) note('firePit', X, Y, () => fire(PR.firePit(k, X, Y, s)));
  else if (q < 0.79) note('trough', X, Y, () => PR.trough(k, X, Y, a, s)); else if (q < 0.87) { if (d > 60) note('carWreck', X, Y, () => PR.carWreck(k, X, Y, a, s)); else note('tyrePile', X, Y, () => PR.tyrePile(k, X, Y, s)); } else if (q < 0.94) note('baskets', X, Y, () => PR.baskets(k, X, Y, s)); else note('clothesLine', X, Y, () => PR.clothesLine(k, X, Y, a, s));
}
function ground(k, city, P, rec) {
  mt(M.none);
  FIRES = [];
  REC = rec ? (rec.kit = k, rec) : null;
  const H = city.h ?? RT.h, DENS = H / RT.h, LH = H > RT.h ? H : 3376; // the width this town was made for; a wider one gets as many more pieces. LH: how far across the landmarks reach
  const r = rng(4242), box = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 };
  for (const c of city) { box.x0 = Math.min(box.x0, c.x - c.hw); box.x1 = Math.max(box.x1, c.x + c.hw); box.y0 = Math.min(box.y0, c.y - c.hh); box.y1 = Math.max(box.y1, c.y + c.hh); }
  const cx = (box.x0 + box.x1) / 2, cy = H / 2; // the kit is centred on the middle of the town (in length) and of the field (in width)
  const kx = (x) => (x - cx) / Q, ky = (y) => (y - cy) / Q;
  if (REC) { REC.cx = cx; REC.cy = cy; }
  const free = (x, y, pad) => !cityHit(city, x, y, pad);
  const edge = (x) => Math.min(1, Math.min(x - (box.x0 - 220), box.x1 + 220 - x) / 260); // 0 at the far end of the transition, 1 inside the town
  const placed = [], clear = (x, y, d) => placed.every((p) => (p[0] - x) * (p[0] - x) + (p[1] - y) * (p[1] - y) > d * d), mark = (x, y) => placed.push([x, y]);
  // beside every house: what a street has by its walls, more in the town and less at the ends
  for (const c of city) {
    const n = Math.round((1.6 + r() * 2.6) * Math.max(0.35, edge(c.x)));
    for (let i = 0; i < n; i++) {
      const fi = Math.floor(r() * 4), [nx, ny] = [[1, 0], [-1, 0], [0, 1], [0, -1]][fi], tx = -ny, ty = nx, run = nx ? c.hh : c.hw, v = (r() - 0.5) * 2 * Math.max(0, run - 22);
      const o = 16 + r() * 6;
      const px = nx ? c.x + nx * (c.hw + o) : c.x + v, py = nx ? c.y + v : c.y + ny * (c.hh + o);
      if (!free(px, py, 11) || !free(px + nx * 40, py + ny * 40, 3) || !clear(px, py, 22)) continue;
      mark(px, py);
      const q = r(), X = kx(px), Y = ky(py);
      if (!OLDW && r() < 0.26) wallExtra(k, X, Y, Math.atan2(ty, tx), r);
      else if (q < 0.26) barrel(k, X, Y, r); else if (q < 0.5) crate(k, X, Y, r); else if (q < 0.62) { jar(k, X, Y, r); jar(k, X + (OLDW ? 6 : 22) * tx + 2, Y + (OLDW ? 6 : 22) * ty, r); } else if (q < 0.72) note('sacks', X, Y, () => sacks(k, X, Y, r));
      else if (q < 0.8) bush(k, X, Y, r); else if (q < 0.94) { crate(k, X, Y, r); crate(k, X + tx * 12, Y + ty * 12, r); }
      else lantern(k, X + nx * 2, Y + ny * 2, nx, ny);
    }
  }
  // lanterns along the avenues, one every 230 units on alternating sides
  for (const a of city.avenues || []) {
    const vert = a.hh > a.hw, L = vert ? a.hh : a.hw, off = (vert ? a.hw : a.hh) - 8;
    for (let t = -L + 120, s = 1; t < L - 60; t += 230, s = -s) { const px = vert ? a.x + s * off : a.x + t, py = vert ? a.y + t : a.y + s * off; if (px < box.x0 - 260 || px > box.x1 + 260 || py < 30 || py > H - 36 || !free(px, py, 16) || !clear(px, py, 40)) continue; mark(px, py); lantern(k, kx(px), ky(py), vert ? -s : 0, vert ? 0 : -s); }
  }
  for (const yd of city.yards || []) { // back yards: a tree, a well or a cart, crates
    const x = kx(yd.x) + (r() - 0.5) * yd.hw / Q, y = ky(yd.y) + (r() - 0.5) * yd.hh / Q;
    if (r() < 0.6) note('tree', x, y, () => PL.tree(k, x, y, sub(r), 1.25)); else note('yardPalm', x, y, () => PL.palmTree(k, x, y, sub(r), { kind: r() < 0.6 ? 'date' : 'young', h: 70 + r() * 30 }));
    const q = r(); if (q < 0.4) well(k, kx(yd.x) + (r() - 0.5) * yd.hw / Q * 1.2, ky(yd.y) + (r() - 0.5) * yd.hh / Q * 1.2, r); else if (q < 0.7) cart(k, kx(yd.x) + (r() - 0.5) * yd.hw / Q, ky(yd.y) + (r() - 0.5) * yd.hh / Q, r() * 3, r);
    for (let i = 0; i < 3; i++) crate(k, kx(yd.x) + (r() - 0.5) * 2 * yd.hw / Q, ky(yd.y) + (r() - 0.5) * 2 * yd.hh / Q, r);
    if (!OLDW) yardExtra(k, kx(yd.x) + (r() - 0.5) * 1.4 * yd.hw / Q, ky(yd.y) + (r() - 0.5) * 1.4 * yd.hh / Q, r);
  }
  // landmarks of the transition, spread along both ends: palm groves, boulders, remains of walls, camps and wells
  for (const side of [-1, 1]) {
    const kinds = ['grove', 'rocks', 'wall', 'camp', 'grove', 'wall', 'well', 'rocks', 'grove', 'camp', 'wall', 'grove'];
    for (let i = 0; i < 12; i++) for (let tries = 0; tries < 6; tries++) {
      const d = 90 + r() * 470, x = (side < 0 ? box.x0 : box.x1) + side * d, y = 120 + (i + 0.15 + r() * 0.7) * 260 * (LH / 3376);
      if (y > LH - 116 || !free(x, y, 70) || !clear(x, y, 130)) continue;
      mark(x, y); const X = kx(x), Y = ky(y), q0 = kinds[(i + (side > 0 ? 5 : 0)) % 12], q = OLDW ? q0 : q0 === 'rocks' && r() < 0.45 ? 'wreck' : q0 === 'wall' && r() < 0.35 ? 'shelter' : q0;
      if (q === 'wreck') { note('carWreck', X, Y, () => PR.carWreck(k, X, Y, r() * 6.283, sub(r))); note('tyrePile', X + 60, Y + 30, () => PR.tyrePile(k, X + 60, Y + 30, sub(r))); stones(k, X - 50, Y + 40, 4, 10, r); grass(k, X, Y, 60, 12, r); break; }
      if (q === 'shelter') { note('tarpShelter', X, Y, () => PR.tarpShelter(k, X, Y, r() * 3.14, sub(r))); note('firePit', X + 52, Y + 34, () => fire(PR.firePit(k, X + 52, Y + 34, sub(r)))); note('sacks', X - 46, Y + 30, () => PR.sacks(k, X - 46, Y + 30, sub(r))); note('hayStack', X + 30, Y - 50, () => PR.hayStack(k, X + 30, Y - 50, sub(r))); break; }
      if (q === 'grove') grove(k, X, Y, r); else if (q === 'rocks') { stones(k, X, Y, 6, 19, r); grass(k, X, Y, 44, 18, r); } else if (q === 'wall') mudWall(k, X, Y, r() * 3.14, r, P);
      else if (q === 'camp') camp(k, X, Y, r, P); else { well(k, X, Y, r); crate(k, X + 36, Y + 12, r); jar(k, X - 30, Y - 18, r); datePalm(k, X - 45, Y + 39, 62, r); grass(k, X, Y, 40, 16, r); }
      break;
    }
    // drifts of dry grass and pebbles that thin out into the open desert
    for (let i = 0; i < 130 * (LH / 3376); i++) { const d = Math.pow(r(), 1.4) * 720, x = (side < 0 ? box.x0 : box.x1) + side * (d - 30), y = 40 + r() * (LH - 86); if (!free(x, y, 24)) continue; const X = kx(x), Y = ky(y); if (r() < 0.65) grass(k, X, Y, 8 + r() * 18, 4 + Math.floor(r() * 9 * (1 - d / 760)), r); else stones(k, X, Y, 2 + Math.floor(r() * 3), 3 + r() * 4, r); }
  }
  // the transition: round both ends of the town a long, thinning scatter (480 units, no denser than at the edge itself): palms, bushes, tufts, sandbags, crates, barrels, jars,
  // broken wall pieces, an abandoned cart now and then, a lantern; the nearer the town, the denser
  const drop = (x, y, d) => { // one loose thing at (x,y); d = distance beyond the town (0 inside): further out it is more plants than rubble
    const q = r(), X = kx(x), Y = ky(y), fx = (a, b) => [X + (r() - 0.5) * a, Y + (r() - 0.5) * b];
    if (!OLDW && r() < 0.2) return looseExtra(k, X, Y, d, r);
    if (q < 0.16) { if (d > 0) palm(k, X, Y, r); else bush(k, X, Y, r); }
    else if (q < 0.34) { bush(k, X, Y, r); if (r() < 0.5) bush(k, ...fx(24, 24), r); }
    else if (q < 0.5) for (let t = 0; t < 4; t++) { const p = fx(22, 22); PL.grassTuft(k, p[0], p[1], sub(r), 4 + Math.floor(r() * 4), 6 + r() * 6); } // dry grass tufts
    else if (q < 0.62) sandbags(k, X, Y, r() * 3, 3 + Math.floor(r() * 3), r);
    else if (q < 0.72) { crate(k, X, Y, r); if (r() < 0.6) crate(k, ...fx(16, 16), r); }
    else if (q < 0.8) { barrel(k, X, Y, r); if (r() < 0.5) jar(k, ...fx(14, 14), r); }
    else if (q < 0.9) { const a = r() * 3, L = 22 + r() * 30; note('brokenWall', X, Y, () => { mt(M.mudbrick); k.box(X, Y, L, 5, 0, 8 + r() * 14, pick(r, P.walls), -a); if (r() < 0.6) k.box(X + Math.cos(a) * L * 0.55, Y + Math.sin(a) * L * 0.55, 8 + r() * 8, 5, 0, 3 + r() * 5, pick(r, P.walls), -a); }); } // a broken wall piece
    else if (q < 0.95 && d < 260) cart(k, X, Y, r() * 6, r);
    else if (d < 200) lantern(k, X, Y, r() < 0.5 ? 1 : -1, 0);
    else bush(k, X, Y, r);
  };
  for (const side of [-1, 1]) for (let i = 0; i < 190 * DENS; i++) {
    const d = r() * 480, x = (side < 0 ? box.x0 : box.x1) + side * (d - 40), y = 50 + r() * (H - 106);
    if (r() > 1 - d / 480 || !free(x, y, 16) || !clear(x, y, 30)) continue; mark(x, y);
    drop(x, y, d);
  }
  // inside the town: a loose scatter in the lanes, alleys and yards as well, away from the middle of the avenues (the tanks drive there)
  for (let i = 0; i < 520 * DENS; i++) {
    const x = box.x0 + r() * (box.x1 - box.x0), y = 60 + r() * (H - 126);
    if (!free(x, y, 20) || !clear(x, y, 34) || (city.avenues || []).some((a) => Math.abs(x - a.x) < a.hw - 30 && Math.abs(y - a.y) < a.hh - 30 && (a.hh > a.hw ? Math.abs(x - a.x) < 50 : Math.abs(y - a.y) < 50))) continue;
    mark(x, y); drop(x, y, 0);
  }
  // the rest of the battlefield: a few palms and boxes, widely scattered as a backdrop (nothing stands in the way: nests, the end strips, the town and the lanes of the units keep clear)
  const nests = [0, 1].flatMap((t) => RT.nestRows.map((f) => [t ? FW - nestXOf(FW) : nestXOf(FW), H * (t ? 1 - f : f)]));
  for (let i = 0; i < 700 * DENS; i++) {
    const x = 420 + r() * (FW - 840), y = 90 + r() * (H - 180);
    if (x > box.x0 - 520 && x < box.x1 + 520) continue; // the town and its transition have their own scatter
    if (nests.some((n) => Math.hypot(n[0] - x, n[1] - y) < 260) || !clear(x, y, 330)) continue;
    mark(x, y);
    const q = r(), X = kx(x), Y = ky(y), fx = (a, b) => [X + (r() - 0.5) * a, Y + (r() - 0.5) * b];
    if (q < 0.34) { palm(k, X, Y, r); if (r() < 0.45) palm(k, ...fx(60, 60), r); if (r() < 0.2) bush(k, ...fx(40, 40), r); }
    else if (q < 0.5) { bush(k, X, Y, r); if (r() < 0.5) bush(k, ...fx(30, 30), r); }
    else if (q < 0.72) { crate(k, X, Y, r); if (r() < 0.6) crate(k, ...fx(22, 22), r); }
    else if (q < 0.84) { barrel(k, X, Y, r); if (r() < 0.5) barrel(k, ...fx(20, 20), r); }
    else if (q < 0.93) { const t = OLDW ? 1 : r(); if (t < 0.35) { note('hedgehog', X, Y, () => PR.hedgehog(k, X, Y, sub(r))); { const p = fx(60, 60); note('hedgehog', p[0], p[1], () => PR.hedgehog(k, p[0], p[1], sub(r))); } } else if (t < 0.5) note('carWreck', X, Y, () => PR.carWreck(k, X, Y, r() * 6.283, sub(r))); else sandbags(k, X, Y, r() * 3, 3 + Math.floor(r() * 3), r); }
    else for (let t = 0; t < 5; t++) { const p = fx(40, 40); PL.grassTuft(k, p[0], p[1], sub(r), 4 + Math.floor(r() * 4), 6 + r() * 6); }
  }
  const fires = FIRES; FIRES = null; REC = null;
  return { cx, cy, fires, items: rec ? rec.items : null };
}

/** Paints the ground of the town into the ground texture of the field (same look as the rest, a little darker and rougher): a soft dark patch,
 *  dust speckles and pebbles, trodden lanes with wheel ruts, darker yards and a contact shadow under every house. */
export function paintTown(ctx, city, k) {
  const { TS, OX, OY, H } = k, r = rng(777);
  let x0 = 1e9, x1 = -1e9; for (const c of city) { x0 = Math.min(x0, c.x - c.hw); x1 = Math.max(x1, c.x + c.hw); }
  const h0 = x0, h1 = x1; x0 -= 700; x1 += 700; // the trodden ground runs out far into the desert
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.scale(TS, TS); ctx.translate(-OX, -OY);
  const fade = (x) => { const e = Math.min(x - x0, x1 - x) / 860; return e <= 0 ? 0 : Math.min(1, e * e * (3 - 2 * e)); };
  for (let i = 0; i < 640; i++) { // soft dark base
    const x = x0 + r() * (x1 - x0), y = r() * H, f = fade(x); if (r() > f) continue;
    const R = 70 + r() * 150, g = ctx.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, `rgba(78,54,30,${0.15 * f})`); g.addColorStop(1, 'rgba(78,54,30,0)');
    ctx.fillStyle = g; ctx.fillRect(x - R, y - R, 2 * R, 2 * R);
  }
  for (let i = 0; i < 7600; i++) { // roughness: dust speckles, darker grit and light pebbles
    const x = x0 + r() * (x1 - x0), y = r() * H, f = fade(x); if (r() > f) continue;
    const s = 2.5 + r() * 8, q = r();
    ctx.fillStyle = q < 0.5 ? `rgba(52,36,20,${0.12 + r() * 0.14})` : q < 0.8 ? `rgba(120,92,58,${0.12 + r() * 0.12})` : `rgba(232,208,160,${0.1 + r() * 0.12})`;
    ctx.beginPath(); ctx.ellipse(x, y, s, s * (0.5 + r() * 0.5), r() * 3, 0, 6.283); ctx.fill();
  }
  { // trodden lanes: a little smoother, with two wheel ruts. Every spot is painted once (a crossing does not get darker where two lanes meet) and the ends fade out
    // into the sand like a track that gets lost in it, instead of stopping at the edge of the town
    const av = city.avenues || [], FADE = 600, OUT = 250;
    const lane = (a, vert, pad, alpha, color, ruts) => {
      const L0 = vert ? a.y - a.hh : a.x - a.hw, L1 = vert ? a.y + a.hh : a.x + a.hw, e0 = L0 - OUT, e1 = L1 + OUT, hw = (vert ? a.hw : a.hh) + pad;
      const g = vert ? ctx.createLinearGradient(0, e0, 0, e1) : ctx.createLinearGradient(e0, 0, e1, 0), q = Math.min(0.49, FADE / (e1 - e0));
      for (const [at, k] of [[0, 0], [q, 1], [1 - q, 1], [1, 0]]) g.addColorStop(at, color.replace('A', String(alpha * k)));
      // the other direction takes the crossings: this lane leaves them out (the cross lane paints them in full)
      const cuts = !vert ? [] : av.filter((b) => (b.hh > b.hw) !== vert && (vert ? Math.abs(b.y - a.y) < a.hh + b.hh && Math.abs(a.x - b.x) < a.hw + b.hw + 1 : Math.abs(b.x - a.x) < a.hw + b.hw && Math.abs(a.y - b.y) < a.hh + b.hh + 1))
        .map((b) => (vert ? [b.y - b.hh - 10, b.y + b.hh + 10] : [b.x - b.hw - 10, b.x + b.hw + 10])).sort((p, q2) => p[0] - q2[0]);
      let from = e0; const parts = [];
      for (const [c0, c1] of cuts) { if (c0 > from) parts.push([from, Math.min(c0, e1)]); from = Math.max(from, c1); }
      if (from < e1) parts.push([from, e1]);
      ctx.fillStyle = g;
      for (const [p0, p1] of parts) for (const off of ruts ? [-30, 30] : [0]) {
        const w = ruts ? 5 + pad : hw;
        if (vert) ctx.fillRect(a.x + off - w, p0, 2 * w, p1 - p0); else ctx.fillRect(p0, a.y + off - w, p1 - p0, 2 * w);
      }
    };
    const order = [...av.filter((a) => a.hw > a.hh), ...av.filter((a) => a.hh >= a.hw)]; // along the field first: its crossings are painted in full
    for (const a of order) { const vert = a.hh > a.hw; lane(a, vert, 12, 0.1, 'rgba(52,36,20,A)'); lane(a, vert, 0, 0.24, 'rgba(52,36,20,A)'); lane(a, vert, 0, 0.26, 'rgba(34,22,12,A)', true); }
  }
  for (const side of [-1, 1]) { // beyond both ends: footpaths that wander out of the town, ripples of blown sand, patches of scrub
    const edgeX = side < 0 ? h0 : h1, lanes = (city.avenues || []).filter((a) => a.hw > a.hh).map((a) => a.y);
    for (const y0 of [...lanes, H * 0.18, H * 0.43, H * 0.66, H * 0.87]) {
      const bend = (r() - 0.5) * 420, len = 480 + r() * 420;
      for (const [w, al] of [[58, 0.07], [30, 0.1], [12, 0.14]]) for (let s = 0; s < 10; s++) { // drawn in pieces, so it thins and fades on the way out
        const at = (q) => [edgeX + side * (q * len - 60), y0 + bend * q * q + Math.sin(q * 7 + y0) * 34];
        ctx.strokeStyle = `rgba(56,38,20,${al * (1 - s / 10)})`; ctx.lineWidth = w * (1 - s * 0.05); ctx.lineCap = 'butt';
        ctx.beginPath(); ctx.moveTo(...at(s / 10)); ctx.lineTo(...at((s + 1) / 10)); ctx.stroke();
      }
    }
    for (let i = 0; i < 260; i++) { // ripples
      const d = 60 + r() * 700, x = edgeX + side * d, y = r() * H, L = 26 + r() * 70;
      ctx.strokeStyle = r() < 0.6 ? `rgba(244,220,170,${0.1 + r() * 0.14})` : `rgba(90,62,34,${0.07 + r() * 0.08})`; ctx.lineWidth = 2 + r() * 4;
      ctx.beginPath(); ctx.moveTo(x, y - L / 2); ctx.quadraticCurveTo(x + side * (8 + r() * 22), y, x, y + L / 2); ctx.stroke();
    }
    for (let i = 0; i < 90; i++) { // scrub: soft olive patches with dark specks
      const d = r() * 520, x = edgeX + side * d, y = r() * H, R = 22 + r() * 55, g = ctx.createRadialGradient(x, y, 0, x, y, R);
      g.addColorStop(0, `rgba(104,100,46,${0.26 * (1 - d / 600)})`); g.addColorStop(1, 'rgba(104,100,46,0)'); ctx.fillStyle = g; ctx.fillRect(x - R, y - R, 2 * R, 2 * R);
      ctx.fillStyle = 'rgba(70,66,30,.35)'; for (let j = 0; j < 9; j++) ctx.fillRect(x + (r() - 0.5) * R, y + (r() - 0.5) * R, 2 + r() * 4, 2 + r() * 3);
    }
  }
  for (const yd of city.yards || []) { ctx.fillStyle = 'rgba(70,48,26,.20)'; ctx.fillRect(yd.x - yd.hw, yd.y - yd.hh, 2 * yd.hw, 2 * yd.hh); }
  for (const c of city) { ctx.fillStyle = 'rgba(46,30,16,.26)'; ctx.fillRect(c.x - c.hw - 22, c.y - c.hh - 22, 2 * c.hw + 44, 2 * c.hh + 44); ctx.fillStyle = 'rgba(40,26,14,.28)'; ctx.fillRect(c.x - c.hw - 9, c.y - c.hh - 9, 2 * c.hw + 18, 2 * c.hh + 18); } // the alleys round the walls: trodden dark, darkest at the foot of the wall
  // (the marking of the town band is gone since 17.12.2026: the houses are the objective now, not a band)
  ctx.restore();
}

// ---------- the decoration as the simulation counts it (deco.js): the same walk through ground() with a kit that draws nothing
const NOOP = new Proxy({ S: 1, phase: 0, count: 0 }, { get: (t, p) => (p in t ? t[p] : () => {}), set: (t, p, v) => { t[p] = v; return true; } });
const layouts = new Map();
const townKey = (city) => city.length + ':' + city.reduce((s, c) => (s + Math.round(c.x * 3 + c.y * 5 + c.hw * 7 + c.hh * 11 + (c.seed || 0))) % 1000003, 0);
/** The list of the decoration of this town: [{ kind, x, y, r, solid }], the id of a piece is its place in the list. It does not depend on ?oldworld=1 (both players count alike). */
export function decoLayout(city) {
  if (city.$deco) return city.$deco; // the large map brings its own trees (outpost-map.js)
  const key = townKey(city); let l = layouts.get(key);
  if (!l) {
    const was = OLDW; OLDW = false;
    try { const rec = { items: [] }; ground(NOOP, city, DESERT, rec); l = rec.items.map(({ kind, x, y, r, solid }) => ({ kind, x, y, r, solid })); } finally { OLDW = was; }
    layouts.set(key, l);
  }
  return l;
}

// ---------- the green theme: the same pieces in the same places (decoLayout, what the simulation counts), only drawn differently (props-modern.js)
function terraGround(k, city, rec, extra) {
  const H = city.h ?? RT.h, list = decoLayout(city);
  let x0 = 1e9, x1 = -1e9; for (const c of city) { x0 = Math.min(x0, c.x - c.hw); x1 = Math.max(x1, c.x + c.hw); }
  const cx = (x0 + x1) / 2, cy = H / 2, av = city.avenues || [];
  rec.kit = k; rec.cx = cx; rec.cy = cy;
  const toStreet = (x, y) => { // the way from here to the nearest street: the lamps lean over it
    let best = null, bd = 1e9; for (const a of av) { const vert = a.hh > a.hw, d = vert ? Math.abs(x - a.x) : Math.abs(y - a.y); if (d < bd && (vert ? Math.abs(y - a.y) < a.hh : Math.abs(x - a.x) < a.hw)) { bd = d; best = vert ? Math.atan2(0, a.x - x) : Math.atan2(a.y - y, 0); } }
    return best;
  };
  for (const d of list) {
    const X = (d.x - cx) / Q, Y = (d.y - cy) / Q, r = posr(d.x, d.y), a = d.kind === 'lantern' ? toStreet(d.x, d.y) ?? r() * 6.283 : r() * 6.283, k0 = k.counts(), fine = [];
    const since = (from) => { const out = []; for (const [i, n] of k.counts()) { const was = from.get(i) || 0; if (n > was) out.push([i, was, n]); } return out; };
    mt(M.none);
    const own = MAP.id === 'outpost' ? (city.$zones ? DRAW_OUTPOST_BIG : DRAW_OUTPOST)[d.kind] : MAP.id === 'y2050' && DRAW2050[KIND2050[d.kind] ?? d.kind];
    if (own) own(moved(k.at(X), X, Y, a), r); else drawPiece(d.kind, k, X, Y, d.r / Q, a, r, (draw) => { const f0 = k.counts(); draw(); fine.push(...since(f0)); });
    rec.items.push({ ...d, rg: since(k0), fine });
  }
  // grass and flowers between the houses and on the meadow round the town: no pieces, nothing the simulation knows; hidden in performance mode
  const r = rng(6161), street = (x, y) => av.some((a) => Math.abs(x - a.x) < a.hw + 40 && Math.abs(y - a.y) < a.hh + 40) || av.some((a) => a.hw > a.hh && Math.abs(y - a.y) < 100);
  for (let i = 0; extra && i < 1100 * (H / RT.h); i++) {
    const x = x0 - 650 + r() * (x1 - x0 + 1300), y = 50 + r() * (H - 100);
    if (cityHit(city, x, y, 34) || street(x, y)) continue;
    const X = (x - cx) / Q, Y = (y - cy) / Q, s = seeded(Math.floor(r() * 4294967296));
    mt(M.leaf); if (r() < 0.2) meadowFlowers(extra, X, Y, s, 16 + r() * 16, 10); else meadowGrass(extra, X, Y, s, 4 + Math.floor(r() * 4), 6 + r() * 5);
  }
  return { cx, cy, fires: [], items: rec.items };
}

/** Builds the town from the houses of the battle (b.city); returns the root and update(tick) that plays the falls. */
export function buildCity(city, o = {}) { // o.made(house): the houses are there already and nothing else is drawn (map-view3d.js: the map editor)
  const y50 = MAP.id === 'y2050', out = MAP.id === 'outpost', terra = MAP.id === 'terra' || y50, storey = FL * MAP.lift; // the green theme: other drawings, taller houses (picture only)
  const P = out ? P_OUTPOST : y50 ? P2050 : terra ? TERRA : DESERT, root = new THREE.Group(), items = [], M_VC = mat('vc');
  const mesh = (geo) => { const m = new THREE.Mesh(geo, M_VC); m.castShadow = m.receiveShadow = true; return m; };
  const gk = stripKit(S, 1500 / Q), rec = { items: [] }, extra = terra ? stripKit(S, 1500 / Q) : null, { cx, cy, fires: gf } = o.made || MAP.id === 'ost' ? { cx: 0, cy: 0, fires: [] } : terra || out ? terraGround(gk, city, rec, extra) : ground(gk, city, P, rec), WM = hqMat(PL.windMaterial()), stripAt = new Map(gk.keys().map((key, n) => [key, n])); // strips of 1500 field units, so the camera skips what it does not see
  const gInfo = []; // the strips of the scenery stand on the relief (Bene 15.12.): every vertex rises with the ground below it
  for (const g of gk.done()) { const gm = new THREE.Mesh(g, WM); gm.castShadow = gm.receiveShadow = true; gm.position.copy(f2w(cx, cy)); root.add(gm); const gp = gm.geometry.attributes.position; gInfo.push({ gm, gp, gy: Float32Array.from(gp.array.filter((_, j) => j % 3 === 1)), gx0: gm.position.x, gz0: gm.position.z }); }
  const loose = []; // the meadow of the green town (grass, flowers): strips of their own, so that the performance mode can simply hide them
  if (extra) for (const g of extra.done()) { const gm = new THREE.Mesh(g, WM); gm.receiveShadow = true; gm.position.copy(f2w(cx, cy)); root.add(gm); loose.push(gm); const gp = gm.geometry.attributes.position; gInfo.push({ gm, gp, gy: Float32Array.from(gp.array.filter((_, j) => j % 3 === 1)), gx0: gm.position.x, gz0: gm.position.z }); }
  // performance mode: the pieces nothing has to drive round (barrels, crates, ...) are left out of the strips; the solid ones stay, they are obstacles
  const PALMS = new Set(['palm', 'datePalm', 'yardPalm', 'grove', 'tree']);
  let slim = false;
  const setSlim = (on) => {
    slim = on;
    for (const m of loose) m.visible = !on;
    gInfo.forEach(({ gm }, n) => {
      const geo = gm.geometry;
      if (!on) { geo.setIndex(null); return; }
      const count = geo.attributes.position.count, off = new Uint8Array(count);
      for (const d of rec.items) if (!d.solid) for (const [key, a, b] of d.rg || []) if (stripAt.get(key) === n) off.fill(1, a * 3, b * 3);
      // palms (Bene 18.12.2026): the trunk stays whole (first third of the triangles), of the crown every second pair of triangles goes: half the fronds' cost
      for (const d of rec.items) if (d.fine) for (const [key, a, b] of d.fine) { if (stripAt.get(key) === n) off.fill(1, a * 3, b * 3); } // the green trees: the outer balls of the crown go, trunk and middle stay
      for (const d of rec.items) if (!d.fine && PALMS.has(d.kind)) for (const [key, a, b] of d.rg || []) if (stripAt.get(key) === n) { const c0 = a + Math.floor((b - a) * 0.34); for (let t = c0; t < b; t++) if (((t - c0) >> 1) & 1) off.fill(1, t * 3, t * 3 + 3); }
      const keep = [];
      for (let j = 0; j < count; j++) if (!off[j]) keep.push(j);
      geo.setIndex(keep);
    });
  };
  const flat = new Map(); // id of a flattened piece -> the functions that stand it up again
  const decoOk = !o.made && decoLayout(city).length === rec.items.length; // false under ?oldworld=1 (another drawing, other numbers): the picture then stays as it is
  const flatten = (id) => {
    const undo = [], d = rec.items[id];
    for (const [key, a, b] of d && d.rg ? d.rg : []) {
      const gi = gInfo[stripAt.get(key)]; if (!gi) continue;
      const geo = gi.gm.geometry, col = geo.attributes.color, wind = geo.attributes.aWind, j0 = a * 3, j1 = b * 3;
      const gy0 = gi.gy.slice(j0, j1), c0 = col.array.slice(j0 * 3, j1 * 3), w0 = wind ? wind.array.slice(j0 * 2, j1 * 2) : null;
      for (let j = j0; j < j1; j++) { gi.gy[j] *= SOFT_CRUSH; gi.gp.setY(j, gi.gy[j]); col.setXYZ(j, col.getX(j) * 0.72, col.getY(j) * 0.68, col.getZ(j) * 0.62); if (wind) wind.setX(j, 0); }
      gi.gp.needsUpdate = true; col.needsUpdate = true; if (wind) wind.needsUpdate = true;
      undo.push(() => { gi.gy.set(gy0, j0); for (let j = j0; j < j1; j++) gi.gp.setY(j, gi.gy[j]); col.array.set(c0, j0 * 3); if (w0) wind.array.set(w0, j0 * 2); gi.gp.needsUpdate = true; col.needsUpdate = true; if (wind) wind.needsUpdate = true; });
    }
    return undo;
  };
  const relief = () => {
    const W = FW, h0 = terrainH(cx, cy);
    for (const { gm, gp, gy, gx0, gz0 } of gInfo) {
      gm.position.copy(f2w(cx, cy));
      for (let j = 0; j < gp.count; j++) gp.setY(j, gy[j] + (terrainH((gx0 + gp.getX(j)) / WS + W / 2, (gz0 + gp.getZ(j)) / WS + FH / 2) - h0) * WS);
      gp.needsUpdate = true; gm.geometry.computeBoundingSphere();
    }
  };
  relief();
  const fires = [], g0 = f2w(cx, cy); // where smoke rises: every third house with a chimney cooks, and the fires and ovens on the ground
  for (const p of gf) fires.push({ x: g0.x + p[0] * S, y: p[2] * S, z: g0.z + p[1] * S, s: 1.2, c: {} });
  // high-quality mode: every house wears one of four variants of wall, roof, wood and cloth (world-kit.js mv); a house takes the variant its nearest
  // neighbours use least, so no two houses side by side look the same. From the place and the seed only: the same town, the same variants.
  const variant = new Map();
  for (const c of city) {
    if (c.water) continue;
    const near = [...variant.keys()].map((o) => [Math.hypot(o.x - c.x, o.y - c.y), variant.get(o)]).sort((p, q) => p[0] - q[0]).slice(0, 4), score = [0, 0, 0, 0];
    near.forEach(([, v], i) => { score[v] += 4 - i; });
    let best = c.seed & 3; for (let j = 1; j < 4; j++) { const v = (c.seed + j) & 3; if (score[v] < score[best]) best = v; }
    variant.set(c, best);
  }
  const farAt = () => (PERF.on ? 0 : y50 || out ? 6 : FAR_AT); // the houses of a built map came with the distance of the editor (34): in a match they were never drawn the simple way (V725)
  for (const c of city) {
    if (c.water) { const hb = new THREE.Group(); root.add(hb); items.push({ c, hb, rb: null }); continue; }
    if (c.ost !== undefined && MAP.id === 'ost') { const hb = ostHouse(c); hb.position.copy(f2w(c.x, c.y)); root.add(hb); items.push({ c, hb, rb: null }); continue; } // the world Ost (ost-world.js) draws its own houses // water and the ground beyond the edge of a large map: nothing stands there
    if (o.made && (c.stall || c.item !== undefined)) { const hb = c.stall ? new THREE.Group() : o.made(c); if (hb.userData.east) hb.userData.cell = c; /* its door is noted when it is built (east-assets.js) */ setDoor(c, hb.userData.door); hb.position.copy(f2w(c.x, c.y)); root.add(hb); items.push({ c, hb, rb: null }); if (hb.isLOD) { hb.userData.far0 = hb.levels[1].distance; hb.levels[1].distance = farAt(); } continue; }
    mv(variant.get(c));
    const k = makeWorldKit(S), far = c.stall || (OLDW && !terra) ? null : farKit(S);
    if (out) { buildOutpost(k, c, city); if (far) buildOutpost(far, c, city, true); mt(M.none); }
    else if (y50) { if (c.stall) DRAW2050.stall(moved(k, 0, 0, Math.atan2(c.ny, c.nx) - Math.PI / 2), rng(c.seed)); else { build2050(k, c, city); build2050(far, c, city, true); } mt(M.none); }
    else if (terra) { if (c.stall) { const dh = (c.nx ? c.hw : c.hh) / Q; kiosk(k, -c.nx * dh, -c.ny * dh, c.nx, c.ny, rng(c.seed)); } else { buildModern(k, c, city); buildModern(far, c, city, true); } }
    else if (c.stall) { const dh = (c.nx ? c.hw : c.hh) / Q; stall(k, -c.nx * dh, -c.ny * dh, c.nx, c.ny, rng(c.seed)); } else if (OLDW) house(k, c, P); else { const o = buildHouse(k, c, P, city), w = f2w(c.x, c.y); buildHouse(far, c, P, city); if (c.seed % 3 === 0) for (const p of o.smoke) fires.push({ x: w.x + p[0] * S, y: p[2] * S, z: w.z + p[1] * S, s: 1, c }); } // a stall stands on its own spot, back to the wall
    mv(0); setDoor(c, k.door);
    const near = new THREE.Mesh(slimNormals(k.done()), WM); if (k.glass) near.add(new THREE.Mesh(k.glass.done(), paneMat())); near.castShadow = near.receiveShadow = true;
    let hb = near;
    if (far) { // two levels of detail: from FAR_AT world units on (about zoom 2.6 and further out) the house is drawn without its small parts
      const fm = new THREE.Mesh(slimNormals(far.done()), WM); fm.castShadow = fm.receiveShadow = true;
      hb = new THREE.LOD(); hb.addLevel(near, 0); hb.addLevel(fm, farAt());
    }
    if (k.glass) hb.userData.panes = near.children.slice(); hb.position.copy(f2w(c.x, c.y)); root.add(hb); // the wind material: washing, awnings and cloths on the houses sway
    items.push({ c, hb, rb: null });
  }
  const blocks = townBlocks(items, root); // far away a neighbourhood is one drawing
  const panes = joinPanes(items, root); // the glass of the style 2050
  const heaps = createHeaps(root, P, items, rubble), shards = createShards(root);
  // flags: every house carries a mark of who holds it (docs/packages/haeuser-flaggen.md): a flag on a pole, a hanging banner or a striped awning on the roof, a fallen house a flag on its heap.
  // The cloth is grey while nobody holds the house (Ben 17.12.2026: clearly not taken yet) and takes the colour of the side that took it (what the viewer last saw of it, fog).
  const FM = { none: new THREE.MeshLambertMaterial({ color: 0x7d7d7d, side: THREE.DoubleSide }), grey2: new THREE.MeshLambertMaterial({ color: 0xa9a9a9, side: THREE.DoubleSide }), cream: new THREE.MeshLambertMaterial({ color: 0xe6dcc0, side: THREE.DoubleSide }), own: new THREE.MeshLambertMaterial({ color: 0x5aa9ff, side: THREE.DoubleSide }), foe: new THREE.MeshLambertMaterial({ color: 0xff6f66, side: THREE.DoubleSide }), wood: new THREE.MeshLambertMaterial({ color: 0x4a3a2a }) };
  FM.white = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }); // a cloth with the player's own design: the picture is not tinted
  const flagG = new THREE.Group(), flagOf = new Map(), FLAGH = 0.78; root.add(flagG);
  // poles, cloths and awning stripes are placed and moved as objects of their own in `virt`, which is never drawn: the picture takes them all
  // from two instanced meshes (boxes and cloths), 2 draw calls instead of some 430
  const virt = new THREE.Group(), UNITBOX = new THREE.BoxGeometry(1, 1, 1), sized = (o, w, h, d) => { o.userData.dim = new THREE.Vector3(w, h, d); return o; };
  const cloth = (w, h, m) => { const o = sized(new THREE.Mesh(UNITBOX, m), w, h, 1); o.userData.cloth = true; return o; };
  const bar = (w, h, d, x, y, z) => { const o = sized(new THREE.Mesh(UNITBOX, FM.wood), w, h, d); o.position.set(x, y, z); return o; };
  const mains = new Set(houseComplexes(city).main); // one flag per complex of houses, on its biggest building
  items.forEach((it, id) => {
    const c = it.c; if (c.stall || !mains.has(id)) return;
    const r = seeded(c.seed + 311), real = (c.ost !== undefined && MAP.id === 'ost') || c.east !== undefined, kind = real ? 0 * r() : Math.floor(r() * 3), g = new THREE.Group(), // (a house of the world Ost, drawn in its real size: a flag on a pole, three times the size, on its real roof)
      tb = topBox(c), sx = (tb.x - c.x) * WS + (r() < 0.5 ? -1 : 1) * tb.hw * 0.55 * WS, sz = (tb.y - c.y) * WS + (r() < 0.5 ? -1 : 1) * tb.hh * 0.55 * WS;
    const top = real ? c.roofZ * WS : c.fl * storey * S + 0.05, rec = { g, kind, ph: r() * 6.28, sx, sz, top, big: real ? 3.2 : 1, mats: [], sw: null, pole: null };
    if (kind === 0) { // flag on a pole
      g.add(bar(0.025, FLAGH, 0.025, 0, FLAGH / 2, 0)); const f = cloth(0.62, 0.4, FM.none); f.position.y = FLAGH - 0.22; g.add(f); rec.sw = f; rec.cl = [f];
      g.add(bar(0.05, 0.035, 0.05, 0, FLAGH + 0.017, 0)); g.add(bar(0.04, 0.014, 0.04, 0, FLAGH - 0.03, 0)); g.add(bar(0.04, 0.014, 0.04, 0, FLAGH - 0.41, 0)); g.add(bar(0.045, 0.03, 0.045, 0, 0.015, 0)); // knob on top, the two ties of the cloth, a foot
    } else if (kind === 1) { // banner hanging from an arm
      g.add(bar(0.025, FLAGH * 0.9, 0.025, 0, FLAGH * 0.45, 0)); g.add(bar(0.3, 0.02, 0.02, 0.15, FLAGH * 0.88, 0));
      const f = cloth(0.34, 0.64, FM.none); f.position.set(0.02, FLAGH * 0.88 - 0.33, 0.0); g.add(f); rec.sw = f; rec.cl = [f];
      for (const rx of [0.045, 0.19, 0.335]) g.add(bar(0.012, 0.034, 0.03, rx, FLAGH * 0.88 - 0.006, 0)); g.add(bar(0.03, 0.03, 0.03, 0.305, FLAGH * 0.88, 0)); { const st = bar(0.2, 0.012, 0.012, 0.09, FLAGH * 0.8, 0); st.rotation.z = 0.72; g.add(st); } g.add(bar(0.045, 0.03, 0.045, 0, 0.015, 0)); // three rings on the arm, its end knob, a strut under the arm, a foot
    } else { // awning: slanted stripes in turn cloth colour and cream, two short posts
      const w = Math.min(tb.hw * 0.9, 110) * WS, n = 6, sw = w / n; rec.cl = [];
      for (let i = 0; i < n; i++) { const m = sized(new THREE.Mesh(UNITBOX, FM.none), sw * 0.98, 0.02, 0.4); m.position.set(-w / 2 + sw * (i + 0.5), 0.22, 0); m.rotation.x = 0.35; m.userData.stripe = i % 2; g.add(m); rec.cl.push(m); }
      g.add(bar(0.02, 0.26, 0.02, -w / 2 + 0.02, 0.13, -0.17)); g.add(bar(0.02, 0.26, 0.02, w / 2 - 0.02, 0.13, -0.17));
    }
    if (kind === 2) { // performance mode: no awning on the roof, a still flag on a pole instead (the mark of the holder stays)
      const alt = new THREE.Group(); alt.add(bar(0.025, FLAGH, 0.025, 0, FLAGH / 2, 0)); const f2 = cloth(0.62, 0.4, FM.none); f2.position.y = FLAGH - 0.22; alt.add(f2); alt.visible = false; g.add(alt); rec.alt = alt; rec.altCl = f2; rec.stat = [...g.children].filter((o) => o !== alt);
    }
    g.position.copy(it.hb.position); virt.add(g); flagOf.set(id, rec);
  });
  const boxParts = [], clothParts = [], stripeParts = []; // the stripes of the roof awnings are cloth too: their own batch, so the high-quality mode can lay a weave on them (not on the poles)
  for (const rec of flagOf.values()) rec.g.traverse((o) => { if (o.isMesh) (o.userData.cloth ? clothParts : o.userData.stripe !== undefined ? stripeParts : boxParts).push([rec, o]); });
  const white = new THREE.Color(0xffffff), partM = new THREE.Matrix4();
  const cloths = []; // given back with the town: while one stays in the list of hq-tex.js, the whole town stays in memory
  const batch = (geo, parts, side, wave, weave) => {
    const mt = new THREE.MeshLambertMaterial({ side }); cloths.push(mt);
    if (wave) { // the cloths wave in the one wind of the picture (PL.WIND), in the vertex shader: nothing per flag on the CPU. The wave runs from the pole (x = 0) to the free end and grows on the way, the end also flutters fast; a gust makes it beat harder; performance mode (gust 0): the cloth is flat and still.
      mt.onBeforeCompile = (sh) => {
        sh.uniforms.uWT = PL.WIND.t; sh.uniforms.uWG = PL.WIND.gust;
        // Ben 18.12.2026: the cloths move the way they are fastened. A FLAG is tied to its pole along one edge (x = 0): waves run from the pole to the
        // free end and grow on the way, slanted, because the lower corner lags; the whole cloth swings slowly round the pole; in a lull it sags.
        // A BANNER hangs from its arm by the upper edge: it swings like a pendulum, more the lower down, twists a little round its middle,
        // bellies in a gust, and small ripples run down it. The folds are lit: the normal follows the slope of the cloth.
        // Which of the two a cloth is, the shader reads from its shape (a banner is taller than wide).
        sh.uniforms.uLg = { value: FLAGS.atlas };
        sh.vertexShader = `uniform float uWT; uniform float uWG; attribute float aLogo; varying float vLogo; varying vec2 vLg;
          float flagF(vec2 p, float ph, float ban) {
            float g = (0.4 + 0.6 * uWG) * step(0.001, uWG);
            if (ban > 0.5) { float t = max(0.0, 0.5 - p.y);
              float sw = sin(uWT * 1.3 + ph) * 0.10 + sin(uWT * 2.9 + ph * 1.7) * 0.045 * uWG;
              return (sw * pow(t, 1.4) + sin(uWT * 5.0 - t * 6.0 + ph) * 0.016 * t + (p.x - 0.5) * sin(uWT * 1.9 + ph * 2.1) * 0.10 * t + sin(3.1416 * p.x) * t * 0.05 * uWG) * g; }
            float u = p.x, a = pow(u, 1.25);
            return ((sin(uWT * 5.2 - u * 8.0 - p.y * 2.2 + ph) * 0.07 + sin(uWT * 3.1 - u * 4.3 + p.y * 1.3 + ph * 1.7) * 0.045 + sin(uWT * 10.5 - u * 15.0 - p.y * 4.0 + ph * 2.3) * 0.02 * u) * a + sin(uWT * 0.8 + ph) * 0.16 * u) * g; }
          float flagPh = 0.0, flagBan = 0.0;\n` + sh.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
          #ifdef USE_INSTANCING
            flagPh = instanceMatrix[3].x * 7.0 + instanceMatrix[3].z * 5.0; flagBan = step(length(instanceMatrix[0].xyz) * 1.2, length(instanceMatrix[1].xyz));
          #endif
          // the player's own design (flag-skin.js): aLogo 0 none, 1 and 2 the picture of team 0 / 1 in the left / right half of the atlas; a banner shows all of it turned 90 degrees clockwise
          vLogo = aLogo; vec2 lgp = clamp(uv, 0.004, 0.996); vec2 lgi = mix(lgp, vec2(1.0 - lgp.y, lgp.x), flagBan); // a hanging banner shows the whole design turned 90 degrees clockwise
          vLg = vec2((lgi.x + max(aLogo - 1.0, 0.0)) * 0.5, lgi.y);
          float flagZ = flagF(position.xy, flagPh, flagBan);
          objectNormal = normalize(vec3(-(flagF(position.xy + vec2(0.02, 0.0), flagPh, flagBan) - flagZ) * 50.0, -(flagF(position.xy + vec2(0.0, 0.02), flagPh, flagBan) - flagZ) * 50.0, 1.0));`).replace('#include <begin_vertex>', `#include <begin_vertex>
          transformed.z += flagZ;
          transformed.y -= position.x * position.x * (0.12 + 0.10 * (0.5 - position.y)) * max(0.0, 1.0 - uWG) * step(0.001, uWG) * (1.0 - flagBan);`);
        sh.fragmentShader = 'uniform sampler2D uLg; varying float vLogo; varying vec2 vLg;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n if (vLogo > 0.5) diffuseColor.rgb = texture2D(uLg, vLg).rgb;');
      };
      mt.customProgramCacheKey = () => 'flagwave3';
      hqCloth(mt); // high-quality mode: a weave on the cloth; the colour stays the instance colour (team colour, free colours)
    }
    if (weave) hqCloth(mt);
    const lgA = wave ? new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, parts.length)), 1) : null; // which design a cloth shows (0 none, 1 / 2 team 0 / 1)
    if (lgA) geo.setAttribute('aLogo', lgA);
    const m = new THREE.InstancedMesh(geo, mt, Math.max(1, parts.length));
    m.userData.flag = !!(wave || weave); m.setColorAt(0, white); m.count = 0; m.castShadow = true; m.frustumCulled = false; flagG.add(m);
    return () => {
      let n = 0;
      for (const [rec, o] of parts) if (rec.g.visible && o.visible && o.parent.visible) { m.setMatrixAt(n, partM.copy(o.matrixWorld).scale(o.userData.dim)); m.setColorAt(n, o.material.color); if (lgA) lgA.setX(n, o.userData.logo || 0); n++; }
      m.count = n; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; if (lgA) lgA.needsUpdate = true;
    };
  };
  const clothGeo = new THREE.PlaneGeometry(1, 1, 16, 6); clothGeo.translate(0.5, 0, 0); // fine enough for the folds
  const drawBoxes = batch(UNITBOX, boxParts, THREE.FrontSide), drawCloths = batch(clothGeo, clothParts, THREE.DoubleSide, true), drawStripes = batch(UNITBOX, stripeParts, THREE.FrontSide, false, true);
  // progress ring over a house while it is being taken (Ben 17.12.2026): a billboard with a canvas, drawn only while the progress moves
  const ringOf = new Map(), ringTex = () => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return { cv, t }; };
  const RING_STEPS = 60; // redrawn at most this often while a house is taken: the line runs smoothly
  /** A thin line in the colour of the side on a faint track of the same colour, no disc behind it (Bene 29.12.2026: slim and modern, the thick grey circle is gone; do not bring it back). */
  const drawRing = (r, p, col) => {
    const g = r.cv.getContext('2d'), arc = (to, w, a) => { g.globalAlpha = a; g.lineWidth = w; g.beginPath(); g.arc(64, 64, 48, -1.5708, -1.5708 + 6.2832 * to); g.stroke(); };
    g.clearRect(0, 0, 128, 128); g.strokeStyle = col; g.lineCap = 'round';
    arc(1, 6, 0.35);
    g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 5; arc(Math.max(0.01, p), 12, 1); g.shadowColor = 'transparent'; g.shadowBlur = 0; g.globalAlpha = 1;
    r.t.needsUpdate = true;
  };
  const ringFor = (k, parent) => {
    let r = ringOf.get(k); if (r) return r;
    const { cv, t } = ringTex(), sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false }));
    sp.scale.setScalar(0.72); sp.renderOrder = 20; sp.visible = false; parent.add(sp);
    r = { sp, cv, t, last: -1, col: '' }; ringOf.set(k, r); return r;
  };
  // the Cartel boss has moved into this house (Bene 18.12.2026): a gold crown on a dark disc over the roof, only for the side it belongs to (the enemy must not see it)
  const crownOf = new Map(), crownFor = (k, parent) => {
    let sp = crownOf.get(k); if (sp) return sp;
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d');
    g.fillStyle = 'rgba(10,12,14,0.7)'; g.beginPath(); g.arc(32, 32, 28, 0, 6.2832); g.fill();
    g.fillStyle = '#e6bf3a'; g.strokeStyle = '#7a5a10'; g.lineWidth = 2; g.beginPath(); g.moveTo(14, 44); g.lineTo(12, 22); g.lineTo(24, 33); g.lineTo(32, 18); g.lineTo(40, 33); g.lineTo(52, 22); g.lineTo(50, 44); g.closePath(); g.fill(); g.stroke();
    g.fillRect(14, 46, 36, 6);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false })); sp.scale.setScalar(0.75); sp.renderOrder = 21; sp.visible = false; parent.add(sp); crownOf.set(k, sp); return sp;
  };
  // the area in which a house is taken (HOUSE.zone round its walls, all buildings of the complex), softly filled with a thin dashed line round it while it is being taken (Bene 29.12.2026: no thick blue ring)
  const zoneOf = new Map(), EDGE = 3, DASH = 20, KEEP = 5000; // field units: the line and one dash; ms after which the picture of an area nobody takes any more is thrown away
  const dropZone = (k, z) => { flagG.remove(z.m); z.m.geometry.dispose(); z.m.material.dispose(); z.t.dispose(); zoneOf.delete(k); };
  const zoneFor = (k, hz, col) => {
    let z = zoneOf.get(k);
    const ar = hz.ar?.[k], ab = ar && areaBox(ar); // the map shapes this area itself (take-area.js)
    const Z = HOUSE.zone, bb = ab ? [ab[0] + Z, ab[1] - Z, ab[2] + Z, ab[3] - Z] : hz.bb[k], x0 = bb[0] - Z - 6, y0 = bb[2] - Z - 6, w = bb[1] - bb[0] + 2 * Z + 12, h = bb[3] - bb[2] + 2 * Z + 12, px = Math.min(6, 1024 / Math.max(w, h)); // sharp enough for the thin line
    if (!z) {
      const cv = document.createElement('canvas'); cv.width = Math.ceil(w * px); cv.height = Math.ceil(h * px);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w * WS, h * WS), mat); m.rotation.x = -Math.PI / 2; m.renderOrder = 4; m.visible = false;
      const c0 = f2w(x0 + w / 2, y0 + h / 2); m.position.set(c0.x, 0.05, c0.z); flagG.add(m);
      z = { cv, t, m, col: '', x0, y0, px }; zoneOf.set(k, z);
    }
    if (z.col !== col) {
      z.col = col; const g = z.cv.getContext('2d'), T = (r, d) => [(r.x - r.hw - d - z.x0) * z.px, (r.y - r.hh - d - z.y0) * z.px, (2 * (r.hw + d)) * z.px, (2 * (r.hh + d)) * z.px];
      const path = (c, d) => { c.beginPath(); for (const i of hz.mem[k]) zoneShape(c, city[i], d); };
      // the outline of one house, grown by d; a turned one (tilt.js) is drawn as its own four corners with the same rounding
      const zoneShape = (c, r, d) => { const round = Math.max(1, d * z.px); if (r.cs === undefined) { const a = T(r, d); c.roundRect(a[0], a[1], a[2], a[3], round); return; } c.save(); c.translate((r.x - z.x0) * z.px, (r.y - z.y0) * z.px); c.rotate((r.rot * Math.PI) / 180); c.roundRect(-(r.ow + d) * z.px, -(r.oh + d) * z.px, 2 * (r.ow + d) * z.px, 2 * (r.oh + d) * z.px, round); c.restore(); };
      g.clearRect(0, 0, z.cv.width, z.cv.height);
      if (ar) { // its own shape: filled as softly, the same thin dashed line just inside its rim
        const P = (x, y) => [(x - z.x0) * z.px, (y - z.y0) * z.px];
        g.beginPath(); if (ar.r !== undefined) { const c = P(ar.x, ar.y); g.arc(c[0], c[1], Math.max(1, (ar.r - EDGE / 2) * z.px), 0, 6.2832); } else { ar.p.forEach(([x, y], i) => { const q = P(x, y); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.closePath(); }
        g.globalAlpha = 0.2; g.fillStyle = col; g.fill();
        g.globalAlpha = 1; g.strokeStyle = col; g.lineWidth = EDGE * z.px; g.lineJoin = 'round'; g.setLineDash([DASH * z.px, DASH * 0.7 * z.px]);
        if (ar.r === undefined) { g.save(); g.clip(); g.lineWidth = 2 * EDGE * z.px; g.stroke(); g.restore(); } else g.stroke();
        g.setLineDash([]); z.t.needsUpdate = true; return z;
      }
      g.globalAlpha = 0.2; g.fillStyle = col; path(g, Z); g.fill(); // the area, softly filled
      g.globalAlpha = 1; // and its edge: every outline dashed, then what lies inside the area taken out again
      const o = document.createElement('canvas'); o.width = z.cv.width; o.height = z.cv.height; const og = o.getContext('2d');
      og.strokeStyle = col; og.lineWidth = EDGE * z.px;
      for (const i of hz.mem[k]) { const r = city[i], d = Z - EDGE / 2, len = (4 * ((r.ow ?? r.hw) + (r.oh ?? r.hh)) + 6.2832 * d) * z.px, n = Math.max(8, Math.round(len / (DASH * 1.7 * z.px))); og.setLineDash([(len / n) * 0.6, (len / n) * 0.4]); og.beginPath(); zoneShape(og, r, d); og.stroke(); }
      og.globalCompositeOperation = 'destination-out'; path(og, Z - EDGE - 0.5); og.fill();
      g.drawImage(o, 0, 0); z.t.needsUpdate = true;
    }
    return z;
  };
  const ease = (x) => x * x * (3 - 2 * x), clamp01 = (x) => Math.max(0, Math.min(1, x)), HOIST = 1500; // ms for a hoist / unrolling
  const smoke = fires.length ? smokeSources(fires) : null;
  if (smoke) root.add(smoke.points);
  for (const f of fires) { const m = new THREE.Object3D(), oven = f.y > 12 * S; m.position.set(f.x, f.y - 2 * S, f.z); root.add(m); flameAnchor(m, (oven ? 2.4 : 4.2) * S, 0.6, oven ? 14 : 26); } // flame-kit.js: a flame over every fire pit and in the mouth of every clay oven (removed with the town)
  // the smugglers' warehouse on a house of La Familia (`c.dp` = its player, house-up.js): gate and goods round the walls, a load on a free roof
  function depotMesh(it, c, id) {
    if (c.dp === undefined || c.dead) { if (it.dp) it.dp.visible = false; return; }
    const team = c.dp & 1, roof = !(c.up?.mor || c.up?.mg || c.up?.pak || c.up?.pool) && !lastFlags?.hz.inside?.some((o) => o && lastFlags.hz.mem[o.k]?.includes(id));
    const col = '#' + (lastFlags && team !== lastFlags.me ? FM.foe : FM.own).color.getHexString(), key = team + col + roof;
    if (it.dpKey !== key) {
      if (it.dp) { it.hb.remove(it.dp); it.dp.geometry.dispose(); }
      const dk = makeWorldKit(S);
      depot(dk, c, team, col, storey, roof);
      it.dp = new THREE.Mesh(dk.done(), WM); it.dp.castShadow = it.dp.receiveShadow = true; it.hb.add(it.dp); it.dpKey = key;
    }
    it.dp.visible = true;
  }
  let lastFlags = null;
  return {
    root, relief,
    /** The houses of taken complexes for the analysis view: [[object, 0 = mine | 1 = the enemy's]]: always who holds them right now, also in the fog (Bene 27.12.2026; only the flags of the normal view keep to what the side has seen).
     *  free: also the houses nobody holds yet, as 3 (Bene 02.01.2027: the analysis view shows which houses can be taken at all; the others stay grey). */
    owned(free) {
      blocks.off();
      const out = []; if (!lastFlags) return out;
      const { hz, me } = lastFlags;
      hz.ids.forEach((_, k) => {
        const o = hz.own[k]; if (o < 0) { if (free) for (const i of hz.mem[k]) if (items[i]?.hb && !items[i].c.dead) out.push([items[i].hb, 3]); return; }
        for (const i of hz.mem[k]) { const it = items[i]; if (!it) continue; const t = o === me ? 0 : 1; if (it.hb) out.push([it.hb, t]); if (it.gone && !it.rb) { heaps.show(i, 0); root.add((it.rb = heaps.single(i, WM))); } if (it.rb) out.push([it.rb, t]); }
      });
      return out;
    },
    /** Colours and places of the flags. hz: the houses of the battle (houses.js); know: the side whose knowledge is shown (null: the truth, for spectators); me: the viewer's side (own colour); cols: { own, enemy }; boon: what each side gets from its bonus houses (the citadel: longer to take, houses.js takeSecs). */
    flags(hz, know, me, now, cols, boon) {
      lastFlags = hz ? { hz, know, me } : null;
      flagG.visible = !!hz;
      if (!hz) return;
      FM.own.color.set(cols.own); FM.foe.color.set(cols.enemy);
      hz.ids.forEach((id, k) => {
        const f = flagOf.get(id), it = items[id]; if (!f) return;
        const o = know === 0 || know === 1 ? hz.kn[know][k] : hz.own[k], m = o < 0 ? FM.none : o === me ? FM.own : FM.foe, c = it.c;
        if (f.prev === undefined) f.prev = o; // the first picture is not an event
        else if (f.prev !== o) { f.from = f.prev === -1 ? FM.none : f.prev === me ? FM.own : FM.foe; f.old = f.prev; f.t0 = now; f.prev = o; } // a new holder: the cloth comes down and the new one goes up
        const p = f.t0 === undefined || PERF.on ? 1 : clamp01((now - f.t0) / HOIST); // performance mode: no hoisting animation
        if (c.dead) { f.g.position.set(it.hb.position.x, it.hb.position.y + 0.12, it.hb.position.z); f.g.rotation.set(0.15, f.ph, 0.28); f.g.scale.setScalar(0.8 * f.big); }
        else { f.g.position.set(it.hb.position.x + f.sx, it.hb.position.y + f.top, it.hb.position.z + f.sz); f.g.rotation.set(0, f.kind === 2 ? 0 : 0, 0); f.g.scale.setScalar(f.big); }
        const early = p < 0.4, mat0 = early && f.from ? f.from : m; // first half: the old cloth, second half: the new one
        const own0 = early && f.from ? f.old : o, L = own0 >= 0 && hasFlag(own0) ? own0 + 1 : 0; // the side whose cloth is up now, and its own design (flag-skin.js)
        if (f.alt) { const pf = PERF.on || L > 0; f.alt.visible = pf; for (const o of f.stat) o.visible = !pf; f.altCl.material = L ? FM.white : m; f.altCl.userData.logo = L; if (pf) f.altCl.rotation.y = 0; } // an awning gives way to a flag on a pole when the holder has its own design
        for (const o2 of f.cl) o2.material = f.kind === 2 && o2.userData.stripe ? (o < 0 ? FM.grey2 : FM.cream) : mat0;
        if (f.kind !== 2) for (const o2 of f.cl) { o2.userData.logo = L; if (L) o2.material = FM.white; }
        if (f.sw) f.sw.rotation.y = PERF.on ? 0 : Math.sin(now / 1000 * 2.2 + f.ph) * 0.3 * (0.35 + 0.65 * PL.WIND.gust.value); // performance mode: the cloth hangs still
        if (f.kind === 0 && f.sw) { // flag: the old one slides down the pole, the new one is hoisted
          const hi = FLAGH - 0.22, lo = 0.12, y = p >= 1 ? hi : early ? hi - (hi - lo) * ease(p / 0.4) : lo + (hi - lo) * ease((p - 0.4) / 0.6);
          f.sw.position.y = y;
        } else if (f.kind === 1 && f.sw) { // banner: rolled up, then rolled out again from the arm
          const s = p >= 1 ? 1 : early ? 1 - ease(p / 0.4) : ease((p - 0.4) / 0.6), hgt = 0.64, topY = FLAGH * 0.88;
          f.sw.scale.y = Math.max(0.03, s); f.sw.position.y = topY - (hgt / 2) * Math.max(0.03, s);
        } else if (f.kind === 2) { // awning: the stripes roll in turn, one after the other
          f.cl.forEach((s, i) => { const q = p >= 1 ? 1 : clamp01((p - i * 0.08) / 0.5), v = q >= 1 ? 1 : q < 0.5 ? 1 - q * 2 : q * 2 - 1; s.scale.z = Math.max(0.05, v); s.material = (q < 0.5 && f.from && p < 1) ? (s.userData.stripe ? (f.from === FM.none ? FM.grey2 : FM.cream) : f.from) : (s.userData.stripe ? (o < 0 ? FM.grey2 : FM.cream) : m); });
        }
        // the ring: only for what the viewer does himself (and for spectators), so that the fog gives nothing away
        const tk = hz.ct[k], showRing = !c.dead && hz.cs[k] > 0 && tk >= 0 && (know === null || know === undefined ? true : tk === know) && f.g.visible !== false;
        const rg = ringFor(k, flagG);
        if (showRing && !hz.bon?.[k] /* the bonus houses have their wheel: post-mark.js */) {
          const q = Math.min(1, hz.cs[k] / takeSecs({ hz, boon }, k)), col = '#' + (tk === me ? FM.own : FM.foe).color.getHexString(), qq = Math.min(RING_STEPS, Math.ceil(q * RING_STEPS - 1e-6));
          if (qq !== rg.last || col !== rg.col) { rg.last = qq; rg.col = col; drawRing(rg, qq / RING_STEPS, col); }
          rg.sp.position.set(it.hb.position.x + f.sx, it.hb.position.y + f.top + (FLAGH + 0.6) * f.big, it.hb.position.z + f.sz); rg.sp.scale.setScalar(0.72 * f.big); rg.sp.visible = true;
        } else rg.sp.visible = false;
        const bsn = hz.boss && me !== null && me !== undefined ? [hz.boss[me], hz.boss[me + 2]].find((o) => o?.k === k) /* two against two: the partner's too */ : null, crown = crownFor(k, flagG);
        crown.visible = !!(bsn && bsn.k === k && !c.dead);
        if (crown.visible) crown.position.set(it.hb.position.x + f.sx, it.hb.position.y + f.top + (FLAGH + 1.7) * f.big, it.hb.position.z + f.sz);
        const zn = showRing ? zoneFor(k, hz, '#' + (tk === me ? FM.own : FM.foe).color.getHexString()) : zoneOf.get(k);
        if (zn) { zn.m.visible = showRing; if (showRing) { zn.seen = now; zn.m.material.opacity = 0.72 + 0.28 * Math.sin(now / 260); } else if (now - zn.seen > KEEP) dropZone(k, zn); } // the edge breathes while it is taken
        f.g.visible = !(it.hb.visible === false && !c.dead && !it.gone);
      });
      virt.updateMatrixWorld(true); drawBoxes(); drawCloths(), drawStripes();
    },
    /** `tick` is the tick of the battle: a house that fell shakes, sinks and is replaced by its rubble within 1.5 s. */
    update(tick, onDust, nukes) { // nukes: b.nukes, the houses in reach of a bomb are made ready for their fall; onDust(house, strength 0..1): called while a falling house throws up dust
      PL.tickWind(); // the one wind of the picture: palms, grass, cloth, flags, smoke (picture only, the browser's clock)
      if (smoke) smoke.update(PL.WIND.t.value, (i) => !fires[i].c.dead); // a fallen house smokes no more
      heaps.frame(); shards.frame(tick, nukes, items);
      for (let id = 0; id < items.length; id++) {
        const it = items[id], c = it.c;
        if (c.water || (o.made && c.stall)) continue; // water, main buildings and low walls of a built map: there is nothing here to bend
        if (c.bk && !it.pl) { const pk = makeWorldKit(S); plates(pk, c, P, storey); it.pl = new THREE.Mesh(pk.done(), WM); it.pl.castShadow = it.pl.receiveShadow = true; it.hb.add(it.pl); }
        if (it.pl) it.pl.visible = !!c.bk;
        depotMesh(it, c, id);
        panes?.show(id, !c.dead); // the panes break first
        if (!c.dead) { it.hb.visible = true; if (it.rb) { root.remove(it.rb); it.rb = null; } heaps.show(id, 0); it.hb.scale.set(1, 1, 1); it.hb.rotation.set(0, 0, 0); standHouse(it); continue; }
        const age = Math.max(0, (tick - c.dieTick) / 60);
        if (c.wv !== undefined && !it.gone && !PERF.on && shards.play(it, c, age)) { it.hb.visible = false; const q = Math.min(1, Math.max(0, (age - 0.35) / 0.9)); heaps.show(id, q * q * (3 - 2 * q)); continue; } // cut into pieces beforehand (house-bake.js)
        if (c.wv !== undefined && !it.gone && !PERF.on && age < 0.95) { // the blast wave: the whole house is pushed over and flattened. Only its placing moves: a hundred at once, storey by storey, held the picture up for seconds
          const q = age / 0.95, e = q * q * (3 - 2 * q), lean = 0.6 * Math.sin(Math.min(1, q * 1.4) * 1.5708);
          it.hb.visible = true; it.hb.scale.set(1 + 0.15 * e, 1 - 0.9 * e, 1 + 0.15 * e); it.hb.rotation.set(Math.sin(c.wv) * lean, 0, -Math.cos(c.wv) * lean);
          heaps.show(id, Math.max(0, (q - 0.45) / 0.55)); continue;
        }
        if (c.wv !== undefined) it.gone = true;
        // the fall itself: storey by storey from the top, see house-fall.js (the former squash of the whole house is gone)
        if (it.gone || PERF.on || !fallHouse(it, age, c, storey * S)) { it.gone = true; it.hb.visible = false; if (!it.rb) heaps.show(id, 1); continue; }
        it.hb.visible = true; heaps.show(id, it.heap ?? 0);
        if (onDust) { const d = fallDust(it, age); if (d > 0) onDust(c, d); }
      }
      blocks.frame();
    },
    /** The same town of another match: the houses of that match take the places of the old ones, all standing again. */
    rebind(next) { items.forEach((it, i) => { setDoor(next[i], doorOf(it.c)); it.c = next[i]; it.gone = false; }); this.sync(null); },
    /** What the vehicles drove over (dc: id -> tick, from the battle): those pieces lie flat, the others stand (so a rebuilt or a new match is right as well). */
    sync(dc) {
      if (slim !== PERF.on) { setSlim(PERF.on); for (const it of items) if (it.hb.isLOD) it.hb.levels[1].distance = farAt(); } // performance mode: the houses are always drawn in their far level, without the small parts (doors' awnings, balconies, pots, lamps ...)
      if (!decoOk) return;
      const want = dc || {};
      for (const id of [...flat.keys()]) if (!want[id]) { for (const u of flat.get(id)) u(); flat.delete(id); }
      for (const id in want) if (!flat.has(+id)) flat.set(+id, flatten(+id));
    },
    dispose() { blocks.dispose(); panes?.dispose(); if (o.made) for (const it of items) { root.remove(it.hb); if (it.hb.userData.far0) it.hb.levels[1].distance = it.hb.userData.far0; } shards.dispose(); heaps.dispose(); root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); WM.dispose(); for (const m of cloths) m.dispose(); hqForget(WM, ...cloths); },
  };
}
