// base-hq.js - the head quarters of every base (Bene 18.12.2026, monumental since 23.12.2026): one building for each faction, standing between the
// yard and the weapons factory. Scenery only (it cannot be bought, hit or used). Drawn with the same kit as base-military.js: units are kit units of the
// site (x towards the barracks, y sideways, z up), the ground is at 0, a soldier is 35 tall. The factions are the ids of factions.js:
//   aegis   Terra Firma    a command headquarters: a stepped glass tower between two wings on a podium, a colonnade, the domed assembly hall
//   krasny  Krasny Vektor  a stepped spire between two mirrored glass drums, a granite colonnade, eternal flames and a bronze soldier
//   cartel  Drogenkartell  a palace of a hacienda: arcades, a tiled dome and two bell towers, a great gate, and goons on their rounds (machine)
//   freedom Rebellen       a fortress cut into a mountain: a stone gate to the tunnel, terraces, watchtowers, a bridge, and all kinds of stuff in front
// The Cartel boss and his car wait at the gate (rt.js startBoss): keep the drive at y = -30..30 and the ground in front of it (x 125..195) clear.
import * as THREE from 'three';
import { parts, PAL } from './model-parts.js';
import { flameAnchor } from './flame-kit.js';
import { PERF } from './perf.js';
import { baseMan } from './base-units.js';
import { walkers } from './base-life.js';
import { poseSoldier } from './model-soldier.js';

/** Where the head quarters stand (the same numbers as YARD / WORKS in rt.js, in field units) and how big they may be. */
export { HQ_AT as HQ } from './rt.js';

const K = {
  APRON: '#a59d8a', APRON_D: '#938b79', PAVE: '#c4b79b', PAVE_D: '#b3a688', ROAD: '#a98c60',
  WHITE: '#e8e5da', WHITE_D: '#d3cfc2', CONC: '#b7b8b4', CONC_D: '#8f918e', STEEL: '#868f94', STEEL_D: '#4a5257', DARK: '#23282c',
  GLASS: '#5f8cb0', GLASS_D: '#3d6688', GLASS_L: '#86aecb', MIR: '#aec3d3', MIR_D: '#7f98ad', MIR_G: '#e3bd82', LAWN: '#6c8a4c', LAWN_D: '#587640',
  TILE: '#b4532f', TILE_D: '#964221', STUCCO: '#efe4cd', STUCCO_D: '#d9ccb0', WATER: '#3aa8cc', WATER_D: '#2a86a8', WOODD: '#6b512c', WOOD: '#8a6a3c',
  LAMP: '#efe8c4', BRONZE: '#5d6a52', BRONZE_D: '#46503e', GRANITE: '#77706a', GRANITE_D: '#5a544f', GRANITE_L: '#948c83', ROCK_L: '#8b8374', ROCK_D: '#5f594e',
  LEAF: '#4f7f3a', LEAF_D: '#3d6a2e', BARK: '#7a6044', PINK: '#c2307a', GOLD: '#d3a93e', BLACK: '#17191a',
  EARTH: '#8f7650', EARTH_D: '#7a6342', EARTH_L: '#a38a60', ROCK: '#756f63', TIN: '#8a8f8e', TIN_R: '#8a5a3a', RUSTY: '#7a4a28', OLIVE: '#5b6146', CANVAS: '#8c8663',
};

const tree = (P, x, y, h, col = K.LEAF) => { // a palm: a leaning trunk with rings and a crown of drooping fronds
  const top = [x + h * 0.08, y, h];
  P.tube([x, y, 3], top, 2.6, 1.6, K.BARK, 6);
  for (let z = 14; z < h; z += 14) P.tube([x + (z / h) * h * 0.08 - 2.4, y, z], [x + (z / h) * h * 0.08 + 2.4, y, z + 2.4], 2.8, 2.8, PAL.WOOD_D, 6);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    P.hull([[top[0], top[1], top[2]], [top[0] + c * 22, top[1] + s * 22, top[2] + 2], [top[0] + c * 38 - s * 4, top[1] + s * 38 + c * 4, top[2] - 14], [top[0] + c * 38 + s * 4, top[1] + s * 38 - c * 4, top[2] - 14], [top[0] + c * 22, top[1] + s * 22, top[2] - 1]], i % 2 ? col : K.LEAF_D);
  }
};
const flagPole = (P, fx, x, y, h, len, hgt, phase, col = K.STEEL) => { P.tube([x, y, 0], [x, y, h], 1.3, 0.8, col, 6); fx.flag(x, y, h - 2, len, hgt, 0, phase); P.disc(x, y, h, 3, 2, K.GOLD, 6); };
const sandWall = (P, x, y, len, ang, rows, col = PAL.BAG) => { // a wall of sandbags, rows stacked brick-wise
  P.at(x, y, ang, 0, () => {
    const n = Math.max(1, Math.round(len / 8.4));
    for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) P.bag(-len / 2 + (i + 0.5 + (r % 2 ? 0.5 : 0)) * (len / n), (r % 3 - 1) * 0.5, r * 3.0, (r % 2 ? 0.05 : -0.04) + (i % 3) * 0.02, (i + r) % 3 ? col : PAL.BAG_D);
  });
};
const barrel = (P, x, y, col, h = 11, r = 4.3) => { P.disc(x, y, 0, h, r, col, 10); P.disc(x, y, h * 0.3, 1.1, r + 0.35, K.STEEL_D, 10); P.disc(x, y, h * 0.68, 1.1, r + 0.35, K.STEEL_D, 10); P.disc(x, y, h, 0.5, r - 0.6, K.STEEL_D, 10); };
const tyre = (P, x, y, z) => P.disc(x, y, z, 3, 4.6, K.BLACK, 10);

// ---------------------------------------------------------------------- building blocks of the monumental architecture
const fine = () => !PERF.on; // small parts that only add detail are left out in the performance mode
/** A column: plinth, tapering shaft, capital. */
function column(P, x, y, z, h, r, col, cap = col) {
  P.bev(x, y, r * 2.8, r * 2.8, z, 3, cap, 0.6);
  P.disc(x, y, z + 3, h - 7.5, r, col, 10, r * 0.84);
  P.disc(x, y, z + h - 4.5, 2, r * 0.9, cap, 10, r * 1.3);
  P.bev(x, y, r * 2.8, r * 2.8, z + h - 2.5, 2.5, cap, 0.5);
}
/** A round arch in a wall facing +x: centre (x, y), springing at z, half span w, t thick, d deep. */
function arch(P, x, y, z, w, t, d, col, n = 7, rise = w) {
  for (let i = 0; i < n; i++) {
    const pts = [];
    for (const a of [(i / n) * Math.PI, ((i + 1) / n) * Math.PI]) for (const [ww, rr] of [[w, rise], [w + t, rise + t]]) for (const dx of [-d / 2, d / 2]) pts.push([x + dx, y + Math.cos(a) * ww, z + Math.sin(a) * rr]);
    P.hull(pts, col);
  }
}
/** A broad flight of steps going down towards +x from a terrace of height top whose edge is at x. */
function stairs(P, x, y, width, top, tread, col, edge) {
  const n = Math.max(2, Math.round(top / 2.6));
  for (let i = 0; i < n; i++) P.box(x + tread * (i + 0.5), y, tread + 0.1, width + i * 1.2, 0, top - (top / n) * (i + 1) + 0.8, i % 2 ? col : edge ?? col);
}
/** A balustrade from a to b: posts, little balusters and a rail. */
function balustrade(P, ax, ay, bx, by, z, col, h = 9) {
  const L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(L / (fine() ? 7 : 28)));
  for (let i = 0; i <= n; i++) { const x = ax + ((bx - ax) * i) / n, y = ay + ((by - ay) * i) / n; if (i % 6 === 0 || i === n) P.box(x, y, 3.2, 3.2, z, h + 1.6, col); else P.disc(x, y, z, h - 1, 1.1, col, 6, 0.8); }
  P.tube([ax, ay, z + h], [bx, by, z + h], 1.5, 1.5, col, 6);
}
/** A dome: rings of a curve, ribs over it and a lantern on top. */
function dome(P, x, y, z, R, H, col, rib, gold = K.GOLD, n = 24) {
  const m = 6, at = (j) => { const t = (j / m) * (Math.PI / 2) * 0.94; return [R * Math.cos(t), H * Math.sin(t)]; };
  P.disc(x, y, z - 3, 3, R + 2.5, rib, n);
  for (let j = 0; j < m; j++) { const [r0, z0] = at(j), [r1, z1] = at(j + 1); P.disc(x, y, z + z0, z1 - z0, r0, col, n, r1); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; for (let j = 0; j < m; j++) { const [r0, z0] = at(j), [r1, z1] = at(j + 1); P.tube([x + Math.cos(a) * (r0 + 0.4), y + Math.sin(a) * (r0 + 0.4), z + z0], [x + Math.cos(a) * (r1 + 0.4), y + Math.sin(a) * (r1 + 0.4), z + z1], 1.1, 1, rib, 4); } }
  const [rt, zt] = at(m);
  P.disc(x, y, z + zt, 3, rt + 2, rib, 12);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; P.tube([x + Math.cos(a) * rt * 0.8, y + Math.sin(a) * rt * 0.8, z + zt + 3], [x + Math.cos(a) * rt * 0.8, y + Math.sin(a) * rt * 0.8, z + zt + 15], 1.1, 1.1, rib, 5); }
  P.disc(x, y, z + zt + 15, 7, rt + 1, gold, 12, 2); P.tube([x, y, z + zt + 22], [x, y, z + zt + 36], 0.9, 0.4, gold, 6); P.disc(x, y, z + zt + 27, 3, 2.4, gold, 8, 0.6);
}
/** A row of windows on a face looking along +x (dir 1) or -x (dir -1). */
function windows(P, x, y0, y1, n, z, w, h, glass, frame, dir = 1) {
  for (let i = 0; i < n; i++) {
    const y = y0 + ((y1 - y0) * (i + 0.5)) / n;
    P.box(x, y, 1.2, w, z, h, glass);
    if (!fine()) continue;
    P.box(x + dir * 0.4, y, 1.2, w + 2.4, z - 1.6, 1.6, frame); P.box(x + dir * 0.4, y, 1.2, w + 2, z + h, 1.4, frame); P.box(x + dir * 0.5, y, 0.8, 0.8, z, h, frame);
  }
}
/** A street lamp. */
function lamp(P, x, y, h = 30, col = K.STEEL_D) {
  P.disc(x, y, 2, 4, 2.6, col, 8, 1.4); P.tube([x, y, 6], [x, y, h], 0.9, 0.7, col, 6);
  P.disc(x, y, h, 4.5, 2.2, K.LAMP, 8, 2.8); P.disc(x, y, h + 4.5, 2.2, 3.6, col, 8, 0.4);
}
/** A faceted boulder: three uneven rings, the same every time. */
function rock(P, x, y, z, rx, ry, h, col, seed = 1, n = 8) {
  let q = seed * 7919 + 17;
  const r = () => ((q = (q * 48271) % 2147483647) / 2147483647), pts = [];
  for (const [zz, k] of [[0, 1], [0.55, 0.86], [1, 0.5]]) for (let i = 0; i < n; i++) {
    const a = ((i + r() * 0.6) / n) * Math.PI * 2, f = k * (0.82 + r() * 0.34);
    pts.push([x + Math.cos(a) * rx * f, y + Math.sin(a) * ry * f, z + h * zz * (zz ? 0.86 + r() * 0.28 : 1)]);
  }
  P.hull(pts, col);
}
/** A parked car in front of a building. */
function parked(P, x, y, ang, body, trim = K.GOLD) {
  P.at(x, y, ang, 2.4, () => {
    P.bev(0, 0, 46, 21, 4, 9, body, 3); P.hull([[-14, -10, 13], [-14, 10, 13], [12, -10, 13], [12, 10, 13], [-11, -8.5, 20], [-11, 8.5, 20], [5, -8.5, 20], [5, 8.5, 20]], K.GLASS_D); P.bev(-3, 0, 17, 17.6, 19.4, 1.6, body, 0.6);
    for (const sx of [-14.5, 14.5]) for (const sy of [-1, 1]) { P.tube([sx, sy * 9, 4.6], [sx, sy * 12, 4.6], 4.6, 4.6, K.BLACK, 12); P.tube([sx, sy * 11.8, 4.6], [sx, sy * 12.5, 4.6], 2.4, 2, K.STEEL, 8); }
    for (const sy of [-6.6, 6.6]) { P.box(23.2, sy, 0.8, 4.4, 8.4, 2.6, K.LAMP); P.box(-23.2, sy, 0.8, 4, 9, 2.2, '#8e2a20'); }
    P.box(23.3, 0, 0.8, 8, 6, 3, K.STEEL_D); P.box(0, 0, 47, 21.6, 8.6, 0.8, trim);
  });
}

// ======================================================================= Terra Firma: a command headquarters
function aegis({ P, A, fx }) {
  P.bev(0, 0, 290, 520, 0, 3, K.APRON); // plaza with its joints and the edge in the colour of the side
  for (const s of [-1, 1]) P.box(s * 143, 0, 4, 516, 3, 1.5, A);
  if (fine()) { for (let x = -120; x <= 120; x += 30) P.box(x, 0, 0.8, 516, 3, 0.25, K.APRON_D); for (let y = -240; y <= 240; y += 40) P.box(0, y, 282, 0.8, 3, 0.3, K.APRON_D); }
  // the podium with its grand stair and balustrades
  P.bev(-70, 0, 120, 320, 3, 17, K.WHITE_D, 1.5); P.box(-70, 0, 122, 322, 6, 2, K.CONC_D); P.box(-70, 0, 122, 322, 18, 2, K.WHITE);
  stairs(P, -10, 0, 120, 20, 4.4, K.WHITE_D, K.WHITE);
  for (const s of [-1, 1]) { balustrade(P, -10, s * 72, -10, s * 158, 20, K.WHITE); balustrade(P, -10, s * 158, -128, s * 158, 20, K.WHITE); P.bev(12, s * 74, 44, 10, 3, 17, K.CONC, 1); lamp(P, 4, s * 74, 46); }
  // the tower: three steps of glass between white piers, a band at every floor
  const X = -82, FL = 17;
  const tier = (hw, ww, z0, z1) => {
    P.bev(X, 0, hw * 2, ww * 2, z0, z1 - z0, K.GLASS, 1.2);
    for (let z = z0 + FL; z < z1 - 4; z += FL) P.bev(X, 0, hw * 2 + 2, ww * 2 + 2, z, 3, K.CONC, 0.6);
    for (const sy of [-1, 1]) for (const sx of [-1, 1]) P.bev(X + sx * hw, sy * ww, 8, 9, z0, z1 - z0 + 6, K.WHITE, 1.4); // corner piers
    for (const sx of [-1, 1]) for (let y = -ww + 15; y <= ww - 14; y += fine() ? 14 : 28) P.box(X + sx * (hw + 1.4), y, 1.6, 2, z0, z1 - z0, K.STEEL_D); // fins
    for (const sy of [-1, 1]) P.box(X, sy * (ww + 1.4), 2, 1.6, z0, z1 - z0, K.STEEL_D);
    P.bev(X, 0, hw * 2 + 6, ww * 2 + 6, z1, 5, K.WHITE_D, 1.2);
    if (fine()) for (const sx of [-1, 1]) balustrade(P, X + sx * (hw + 2), -ww - 2, X + sx * (hw + 2), ww + 2, z1 + 5, K.STEEL, 5);
  };
  tier(32, 76, 20, 300); tier(26, 56, 305, 388); tier(19, 36, 393, 428);
  for (const sx of [-1, 1]) { P.box(X + sx * 33.6, 0, 1.2, 130, 276, 12, A); P.box(X + sx * 27.6, 0, 1.2, 96, 372, 7, A); }
  // the crest over the entrance side: a ring with the colour of the side (no emblem of any country)
  P.tube([X + 33, 0, 236], [X + 37, 0, 236], 22, 22, K.WHITE, 20); P.tube([X + 37, 0, 236], [X + 38, 0, 236], 18, 18, A, 20); P.tube([X + 38, 0, 236], [X + 39, 0, 236], 10, 10, K.WHITE, 6);
  // the crown: landing deck, masts and dishes
  P.disc(X, 0, 433, 3, 30, K.CONC_D, 24); P.disc(X, 0, 436, 0.6, 24, A, 24); P.disc(X, 0, 436.4, 0.4, 20, K.STEEL_D, 24);
  for (const [dx, dy] of [[0, -6], [0, 6]]) P.box(X + dx, dy, 18, 3, 436.8, 0.4, K.WHITE); P.box(X, 0, 3, 12, 436.8, 0.4, K.WHITE);
  P.tube([X - 12, 30, 428], [X - 12, 30, 512], 1.8, 0.6, K.STEEL, 6); for (let i = 0; i < 4; i++) P.box(X - 12, 30, 1, 18 - i * 3.5, 448 + i * 14, 1, K.STEEL);
  P.tube([X - 12, -30, 428], [X - 12, -30, 476], 1.4, 0.8, K.STEEL, 6);
  for (const [dx, dy, z] of [[4, -46, 400], [-6, 46, 400]]) { P.tube([X + dx, dy, z - 8], [X + dx, dy, z], 1.6, 1.6, K.STEEL, 6); P.tube([X + dx, dy, z], [X + dx + 6, dy, z + 5], 3, 13, K.WHITE, 14); P.tube([X + dx + 4, dy, z + 3], [X + dx + 13, dy, z + 11], 0.8, 0.8, K.STEEL_D, 4); }
  // the two wings
  for (const s of [-1, 1]) {
    const y = s * 114;
    P.bev(X, y, 48, 76, 20, 150, K.WHITE, 1.4);
    for (let z = 30; z < 165; z += 20) for (const sx of [-1, 1]) { P.box(X + sx * 24.3, y, 0.8, 66, z, 11, K.GLASS_D); if (fine()) for (let q = -28; q <= 28; q += 11) P.box(X + sx * 24.8, y + q, 0.6, 1, z, 11, K.WHITE_D); }
    for (let z = 30; z < 165; z += 20) P.box(X, y + s * 38.3, 34, 0.8, z, 11, K.GLASS_D);
    P.bev(X, y, 54, 82, 170, 6, K.CONC_D, 1.2); P.bev(X, y, 34, 58, 176, 10, K.CONC, 1); P.box(X, y, 36, 60, 186, 2.4, A);
    if (fine()) for (let i = 0; i < 6; i++) { P.bev(X - 6 + (i % 2) * 12, y - 20 + i * 8, 8, 6, 188, 4, K.STEEL, 0.6); P.disc(X - 6 + (i % 2) * 12, y - 20 + i * 8, 192, 1, 2.6, K.STEEL_D, 8); }
  }
  // the colonnade in front of the tower, with its heavy lintel
  for (let i = -4; i <= 4; i++) column(P, -28, i * 18, 20, 64, 4.2, K.WHITE, K.WHITE_D);
  P.bev(-36, 0, 30, 166, 84, 10, K.WHITE_D, 1.2); P.box(-20.6, 0, 0.8, 150, 86, 6, A); P.bev(-36, 0, 34, 172, 94, 4, K.CONC, 1);
  P.hull([[-20, -60, 98], [-20, 60, 98], [-20, 0, 116], [-30, -60, 98], [-30, 60, 98], [-30, 0, 116]], K.WHITE); P.tube([-20, 0, 105], [-18.6, 0, 105], 5.5, 5.5, A, 12);
  P.box(-49.8, 0, 1, 40, 20, 40, K.GLASS_D); arch(P, -49, 0, 48, 20, 4, 3, K.WHITE, 8, 16);
  // the domed assembly hall on the left, its drum ringed with columns
  P.bev(18, -200, 118, 108, 3, 40, K.WHITE, 1.5); P.box(18, -200, 122, 112, 43, 4, K.CONC);
  windows(P, 77.4, -250, -150, 8, 12, 7, 24, K.GLASS_D, K.WHITE_D);
  P.disc(18, -200, 47, 26, 46, K.WHITE_D, 24); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; column(P, 18 + Math.cos(a) * 49, -200 + Math.sin(a) * 49, 47, 26, 2.4, K.WHITE); }
  dome(P, 18, -200, 76, 50, 44, K.CONC, K.WHITE, K.GOLD);
  P.box(92, -200, 30, 64, 34, 4, K.WHITE_D); for (const q of [-28, -9, 9, 28]) column(P, 104, -200 + q, 3, 31, 2.8, K.WHITE);
  // the operations building on the right: three storeys, dishes on the roof
  P.bev(30, 200, 96, 104, 3, 58, K.WHITE_D, 1.5);
  for (let z = 12; z < 55; z += 17) { windows(P, 78.4, 152, 248, 8, z, 8, 10, K.GLASS_D, K.WHITE); P.box(30, 147.8, 84, 0.8, z, 10, K.GLASS_D); }
  P.bev(30, 200, 102, 110, 61, 4, K.CONC, 1); P.box(30, 200, 98, 106, 65, 2, A);
  for (const [x, y, r] of [[12, 180, 14], [48, 222, 10]]) { P.disc(x, y, 67, 9, 2.4, K.STEEL, 8); P.tube([x, y, 76], [x + 7, y, 82], 2.4, r, K.WHITE, 16); P.tube([x + 6, y, 81], [x + 16, y, 90], 0.7, 0.7, K.STEEL_D, 4); }
  // the reflecting pool before the stair, with its fountain
  P.bev(62, 0, 66, 112, 3, 3, K.CONC, 1); P.bev(62, 0, 56, 102, 5, 1.4, K.WATER, 0.3); P.bev(62, 0, 38, 84, 6, 0.5, K.WATER_D, 0.2);
  P.disc(62, 0, 6, 6, 8, K.WHITE, 12, 5); P.disc(62, 0, 12, 22, 2.6, K.WHITE, 8, 0.6); for (const s of [-1, 1]) P.disc(62, s * 30, 6, 12, 1.6, K.WHITE, 8, 0.4);
  // the avenue of flags, the gate posts, bollards, cars, hedges, trees and lamps
  for (let i = -4; i <= 4; i++) if (i) flagPole(P, fx, 136, i * 30, 74 - Math.abs(i) * 3, 26, 15, i + 4);
  for (const s of [-1, 1]) { P.bev(136, s * 14, 9, 7, 3, 16, K.CONC, 1); P.box(136, s * 14, 10, 8, 19, 2, A); P.bev(124, s * 188, 16, 16, 3, 20, K.WHITE_D, 1); P.box(132.2, s * 188, 0.8, 11, 13, 8, K.GLASS_D); P.bev(124, s * 188, 20, 20, 23, 3, A, 1); }
  if (fine()) for (let y = -110; y <= 110; y += 14) if (Math.abs(y) > 20) P.disc(112, y, 3, 8, 2, K.STEEL_D, 8, 1.6);
  for (const y of [140, -128]) if (fine() && fx.unit) fx.unit('hmr', 108, y, 1.571, 2.4); else parked(P, 108, y, 1.571, K.BLACK, K.STEEL);
  for (const s of [-1, 1]) { P.bev(44, s * 80, 44, 12, 3, 5, K.LAWN_D, 1); P.bev(92, s * 80, 36, 12, 3, 5, K.LAWN_D, 1); lamp(P, 112, s * 62, 36); }
  for (const [x, y] of [[-134, -240], [-134, 240], [-60, -244], [-60, 244], [96, -138], [92, 100], [92, -100], [-134, -186], [-134, 186]]) { P.disc(x, y, 3, 14, 3, K.BARK, 6); rock(P, x, y, 13, 14, 14, 26, K.LEAF, x + y * 3); rock(P, x, y, 27, 9, 9, 17, K.LEAF_D, x * 2 + y); }
  fx.blink(X - 12, 30, 514, '#ff3b2a', 1.3); fx.blink(X - 12, -30, 478, '#ffffff', 0.9);
}

// ======================================================================= Krasny Vektor: a spire between two mirrored drums
function krasny({ P, A, fx, S, machine }) {
  P.bev(0, 0, 290, 520, 0, 3, K.APRON);
  for (const s of [-1, 1]) P.box(s * 143, 0, 4, 516, 3, 1.5, A);
  if (fine()) for (let x = -130; x <= 130; x += 26) for (let y = -250; y <= 240; y += 26) if ((x / 26 + Math.round(y / 26)) % 2) P.box(x, y, 25, 25, 3, 0.25, K.APRON_D);
  // the granite base in two steps and the stair down to the square
  P.bev(-58, 0, 150, 380, 3, 14, K.GRANITE, 2); P.bev(-70, 0, 126, 340, 17, 12, K.GRANITE_D, 2); P.box(-70, 0, 128, 342, 27, 2.4, K.GRANITE_L);
  stairs(P, -7, 0, 150, 29, 3.6, K.GRANITE_L, K.GRANITE);
  for (const s of [-1, 1]) { balustrade(P, -7, s * 90, -7, s * 168, 29.4, K.GRANITE_L); P.bev(16, s * 90, 48, 14, 3, 24, K.GRANITE_D, 1.5); P.bev(16, s * 90, 52, 18, 27, 4, K.GRANITE_L, 1); }
  // the spire: shoulders that step in on the way up, piers running through, lit windows between them
  const X = -84;
  const step = (hw, z0, z1) => {
    P.bev(X, 0, hw * 2, hw * 2, z0, z1 - z0, K.GRANITE_L, 1.5);
    for (const sx of [-1, 1]) for (let i = -2; i <= 2; i++) { P.box(X + sx * (hw + 0.4), i * hw * 0.36, 1, hw * 0.2, z0 + 6, z1 - z0 - 14, K.GLASS_D); P.box(i * hw * 0.36 + X, sx * (hw + 0.4), hw * 0.2, 1, z0 + 6, z1 - z0 - 14, K.GLASS_D); }
    if (fine()) for (let z = z0 + 22; z < z1 - 10; z += 18) P.bev(X, 0, hw * 2 + 2.6, hw * 2 + 2.6, z, 1.6, K.GRANITE, 0.4);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { P.bev(X + sx * hw, sy * hw, hw * 0.3, hw * 0.3, z0, z1 - z0 + 10, K.GRANITE, 1); P.disc(X + sx * hw, sy * hw, z1 + 10, 16, hw * 0.13, K.GOLD, 6, 0.4); }
    P.bev(X, 0, hw * 2 + 9, hw * 2 + 9, z1, 7, K.GRANITE_D, 1.5);
  };
  step(44, 29, 206); step(32, 213, 302); step(22, 309, 372); step(13, 379, 420);
  P.disc(X, 0, 427, 30, 14, K.MIR_D, 8, 6); P.disc(X, 0, 457, 62, 3.4, K.STEEL, 8, 0.6); P.disc(X, 0, 470, 6, 7, K.GOLD, 6, 0.6); P.disc(X, 0, 464, 6, 0.6, K.GOLD, 6, 7);
  P.box(X + 45, 0, 1.2, 46, 150, 40, A); P.box(X + 45.6, 0, 0.8, 38, 156, 28, K.GRANITE_D); P.tube([X + 46, 0, 170], [X + 47.4, 0, 170], 10, 10, K.GOLD, 4);
  // the two mirrored drums
  const glassDrum = (cx, cy, R, H, rings) => {
    P.disc(cx, cy, 29, H, R, K.MIR, 28);
    for (let i = 0; i < 28; i += fine() ? 1 : 2) { const a = (i / 28) * Math.PI * 2; P.at(cx + Math.cos(a) * (R + 0.6), cy + Math.sin(a) * (R + 0.6), a, 29, () => P.box(0, 0, 1.6, i % 4 === 0 ? 3.4 : 1.2, 0, H, i % 4 === 0 ? K.MIR_G : K.MIR_D)); }
    for (let z = 29 + rings; z < 29 + H - 8; z += rings) P.disc(cx, cy, z, 2.6, R + 2.4, K.STEEL_D, 28);
    P.disc(cx, cy, 29 + H, 7, R + 5, K.GRANITE_D, 28); P.disc(cx, cy, 36 + H, 5, R - 3, K.STEEL, 28); P.disc(cx, cy, 41 + H, 14, R - 16, K.MIR_D, 20); P.disc(cx, cy, 55 + H, 4, R - 13, K.GRANITE_D, 20);
    if (fine()) for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; P.box(cx + Math.cos(a) * (R + 2), cy + Math.sin(a) * (R + 2), 3, 3, 36 + H, 8, K.GRANITE_L); }
    P.disc(cx, cy, 29, 24, R + 3, K.DARK, 28); P.disc(cx, cy, 53, 4, R + 5, K.GRANITE_L, 28);
    // a long banner in the colour of the side down the face
    P.box(cx + R + 3, cy, 1.4, 24, 29 + H * 0.34, H * 0.58, A); P.box(cx + R + 3.8, cy, 0.6, 5, 29 + H * 0.34, H * 0.58, K.WHITE); P.box(cx + R + 3, cy, 3, 30, 29 + H * 0.92, 4, K.GOLD);
    P.hull([[cx + R + 3, cy - 12, 29 + H * 0.34], [cx + R + 3, cy + 12, 29 + H * 0.34], [cx + R + 3, cy, 29 + H * 0.27], [cx + R + 4.4, cy - 12, 29 + H * 0.34], [cx + R + 4.4, cy + 12, 29 + H * 0.34], [cx + R + 4.4, cy, 29 + H * 0.27]], A);
  };
  glassDrum(-66, 104, 48, 250, 25); glassDrum(-66, -104, 48, 250, 25);
  // the colonnade in front: square piers, a heavy frieze with blocks
  for (let i = -3; i <= 3; i++) { const y = i * 22; P.bev(-22, y, 12, 9, 29, 4, K.GRANITE_D, 0.8); P.bev(-22, y, 9, 6.6, 33, 52, K.GRANITE_L, 0.8); if (fine()) P.box(-17, y, 1, 2, 36, 46, K.GRANITE); P.bev(-22, y, 12, 9, 85, 4, K.GRANITE_D, 0.8); }
  P.bev(-28, 0, 28, 152, 89, 14, K.GRANITE_L, 1.5); P.bev(-28, 0, 34, 160, 103, 6, K.GRANITE_D, 1.5);
  if (fine()) for (let y = -70; y <= 70; y += 10) P.box(-13.6, y, 1, 4, 92, 8, K.GRANITE_D);
  P.box(-13, 0, 0.8, 120, 100, 2.4, A);
  P.box(-39.5, 0, 1.2, 44, 29, 46, K.DARK); for (const s of [-1, 0, 1]) P.box(-38.6, s * 14, 0.8, 1.4, 29, 46, K.GOLD);
  // the bronze soldier on his pedestal (an invented figure): rifle raised to the sky
  P.bev(72, 0, 46, 46, 3, 8, K.GRANITE_D, 1.5); P.bev(72, 0, 34, 34, 11, 26, K.GRANITE, 2); P.bev(72, 0, 38, 38, 37, 5, K.GRANITE_L, 1.5); P.box(89.4, 0, 0.8, 22, 18, 12, K.GOLD);
  const B = K.BRONZE, BD = K.BRONZE_D;
  for (const s of [-1, 1]) { P.tube([72 + s * 3, s * 6, 42], [71, s * 4.6, 70], 3.4, 4.2, BD, 8); P.bev(74 + s * 3, s * 6, 11, 6, 42, 4, BD, 1); }
  P.hull([[66, -9, 66], [66, 9, 66], [77, -10, 66], [77, 10, 66], [68, -10, 94], [68, 10, 94], [76, -11, 94], [76, 11, 94], [72, -7, 99], [72, 7, 99]], B);
  P.hull([[65, -9, 68], [65, 9, 68], [70, -13, 52], [62, 0, 46], [70, 13, 52]], BD); // the coat blown back
  P.disc(72, 0, 99, 9, 4.6, B, 10, 4.2); P.disc(72, 0, 105, 5, 6.2, BD, 10, 3); // head and helmet
  P.tube([72, 9, 93], [75, 17, 106], 3.4, 2.8, B, 8); P.tube([75, 17, 106], [75, 15, 124], 2.8, 2.2, B, 8); P.disc(75, 15, 122, 5, 2.8, B, 8);
  P.tube([66, 15, 126], [92, 15, 132], 1.6, 1.1, BD, 6); P.tube([70, 15, 126], [66, 15, 119], 2.2, 1.6, BD, 6); P.box(78, 15, 5, 2.4, 121, 7, BD);
  P.tube([72, -9, 93], [76, -15, 76], 3.4, 2.6, B, 8); P.tube([76, -15, 76], [82, -12, 68], 2.6, 2.2, B, 8);
  // two eternal flames on their pylons
  for (const s of [-1, 1]) {
    const x = 96, y = s * 92;
    P.bev(x, y, 26, 26, 3, 6, K.GRANITE_D, 1.2); P.slab([x - 9, x + 9, y - 9, y + 9, 9], [x - 6, x + 6, y - 6, y + 6, 58], K.GRANITE); P.bev(x, y, 18, 18, 58, 4, K.GRANITE_L, 1); P.disc(x, y, 62, 7, 5, K.BLACK, 10, 10); P.box(x + 8.4, y, 0.8, 8, 20, 30, A);
    fx.pulse(x, y, 70, 9, 6, '#ff7a1a', 0.45);
    machine((at) => { const m = new THREE.Object3D(); m.position.set(x * S, 68 * S, y * S); at.add(m); flameAnchor(m, 11 * S, 1); return () => {}; });
  }
  // the barrack blocks at both ends, the cars, flags, lamps and firs
  for (const s of [-1, 1]) {
    const y = s * 224;
    P.bev(10, y, 130, 58, 3, 46, K.GRANITE_L, 1.5); P.bev(10, y, 136, 64, 49, 5, K.GRANITE_D, 1.2); P.box(10, y, 124, 52, 54, 3, A);
    for (const z of [12, 31]) for (let i = 0; i < 8; i++) { const x = -44 + i * 15.5; P.box(x, y - s * 29.3, 7, 0.8, z, 11, K.GLASS_D); if (fine()) P.box(x, y - s * 29.6, 9, 1, z - 2, 2, K.GRANITE_D); }
    flagPole(P, fx, 132, s * 190, 96, 34, 20, s + 1.7);
    for (let i = 0; i < 3; i++) lamp(P, 130, s * (40 + i * 44), 34);
  }
  for (let i = 0; i < 4; i++) { const y = 150 + (i % 2) * 2 - (i > 1 ? 290 : 0) + (i % 2) * 30; if (fine() && fx.unit) fx.unit('tgr', 112, y, 0, 2.4); else parked(P, 112, y, 0, i % 2 ? '#3b4148' : '#4d5530', K.STEEL); }
  for (const [x, y] of [[-134, -200], [-134, 200], [-134, -168], [-134, 168], [52, -160], [52, 160], [80, -168], [80, 168]]) { P.disc(x, y, 3, 10, 2.2, K.BARK, 6); for (let i = 0; i < 4; i++) P.disc(x, y, 11 + i * 11, 15, 12 - i * 2.4, i % 2 ? K.LEAF_D : K.LEAF, 8, 1); }
  fx.blink(X, 0, 522, '#ff3b2a', 2.1); fx.blink(-66, 104, 312, '#ffffff', 1.2); fx.blink(-66, -104, 312, '#ffffff', 1.5);
}

// ======================================================================= Drogenkartell: the hacienda, its pool and the goons
const WALL = { x0: -150, x1: 130, y0: -230, y1: 230 };
function cartel({ P, A, fx, machine, S, mat, tm }) {
  P.bev(0, 0, 300, 560, 0, 2.4, K.PAVE); // the estate: paving and lawns
  for (const s of [-1, 1]) P.box(s * 148, 0, 4, 556, 2.4, 1.2, A);
  P.bev(-15, 0, 150, 120, 2.4, 0.6, K.PAVE_D);
  for (const y of [-165, 165]) P.bev(60, y, 120, 80, 2.4, 0.8, K.LAWN);
  P.bev(-100, 0, 40, 330, 2.4, 0.8, K.LAWN_D);
  // the perimeter wall with a gate in the middle of the front
  const wall = (x, y, L, W) => { P.bev(x, y, L, W, 2.4, 22, K.STUCCO, 0.8); P.box(x, y, L + 1.6, W + 1.6, 24.4, 2.4, K.TILE_D); };
  wall(WALL.x0, 0, 5, WALL.y1 * 2); wall((WALL.x0 + WALL.x1) / 2, WALL.y0, WALL.x1 - WALL.x0, 5); wall((WALL.x0 + WALL.x1) / 2, WALL.y1, WALL.x1 - WALL.x0, 5);
  for (const s of [-1, 1]) wall(WALL.x1, s * 128, 5, 204);
  // the wall gets pilasters with tiled caps and lanterns
  for (let x = WALL.x0 + 2; x <= WALL.x1; x += 34) for (const y of [WALL.y0, WALL.y1]) { P.bev(x, y, 8, 8, 2.4, 27, K.STUCCO_D, 0.8); P.disc(x, y, 29.4, 4, 5.4, K.TILE, 4, 0.6); }
  for (const y of [-196, -162, -128, -94, -60, 60, 94, 128, 162, 196]) { P.bev(WALL.x1, y, 8, 8, 2.4, 27, K.STUCCO_D, 0.8); P.disc(WALL.x1, y, 29.4, 4, 5.4, K.TILE, 4, 0.6); if (Math.abs(y) % 68 === 60) { P.disc(WALL.x1 + 4.6, y, 18, 4, 1.4, K.LAMP, 6, 1.8); P.disc(WALL.x1 + 4.6, y, 22, 1.6, 2.4, K.BLACK, 6, 0.4); } }
  // the great gate: two towers of stucco, a wrought-iron arch with a golden medallion, the leaves standing open
  for (const s of [-1, 1]) {
    const y = s * 38;
    P.bev(WALL.x1, y, 20, 20, 2.4, 6, K.STUCCO_D, 1); P.bev(WALL.x1, y, 17, 17, 8.4, 50, K.STUCCO, 1); P.bev(WALL.x1, y, 21, 21, 58.4, 4, K.TILE_D, 0.8);
    P.disc(WALL.x1, y, 62.4, 14, 14, K.TILE, 4, 1.4); P.disc(WALL.x1, y, 76.4, 5, 2.6, K.GOLD, 8, 0.6);
    P.box(WALL.x1 + 8.8, y, 0.8, 8, 26, 16, K.DARK); P.disc(WALL.x1 + 10, y, 30, 6, 2, K.LAMP, 6, 2.6); P.disc(WALL.x1 + 10, y, 36, 2, 3.4, K.BLACK, 6, 0.5);
    for (let x = WALL.x1 - 8; x > WALL.x1 - 34; x -= fine() ? 4 : 8) { P.box(x, s * 28, 1.1, 1.1, 2.4, 34, K.BLACK); P.disc(x, s * 28, 36.4, 3, 1.4, K.GOLD, 5, 0.2); }
    for (const z of [7, 30]) P.box(WALL.x1 - 20, s * 28, 26, 1.4, z, 1.6, K.GOLD);
  }
  arch(P, WALL.x1, 0, 56, 29.5, 2, 2, K.BLACK, 12, 17); arch(P, WALL.x1, 0, 52, 29.5, 1.6, 1.6, K.GOLD, 12, 12);
  P.tube([WALL.x1 - 1.4, 0, 72], [WALL.x1 + 1.6, 0, 72], 8, 8, K.GOLD, 16); P.tube([WALL.x1 + 1.6, 0, 72], [WALL.x1 + 2.4, 0, 72], 4.6, 4.6, A, 16); P.tube([WALL.x1, 0, 80], [WALL.x1, 0, 92], 1.2, 0.3, K.GOLD, 6);
  P.box(WALL.x1 + 3, 0, 20, 52, 2.4, 0.4, K.PAVE_D); // the drive
  if (fine()) for (let x = -10; x <= 130; x += 9) P.box(x + 40, 0, 0.8, 52, 2.8, 0.2, K.PAVE);
  // the main house along the back: three storeys, arcades with round arches, a tiled roof
  const HX = -118;
  P.bev(HX, 0, 60, 330, 2.4, 98, K.STUCCO, 1);
  for (const z of [42, 76]) P.box(HX, 0, 63, 333, z, 2.6, K.STUCCO_D);
  P.box(HX, 0, 66, 336, 100.4, 3, K.TILE_D);
  P.hull([[-151, -169, 103], [-85, -169, 103], [-151, 169, 103], [-85, 169, 103], [-130, -148, 130], [-130, 148, 130], [-106, -148, 130], [-106, 148, 130]], K.TILE);
  if (fine()) for (let y = -156; y <= 156; y += 13) for (const sx of [-1, 1]) P.tube([HX + sx * 32, y, 103.6], [HX + sx * 12.4, y * 0.9, 130.4], 1.2, 1.2, K.TILE_D, 4); // the courses of the roof tiles
  for (let i = -6; i <= 6; i++) { // ground floor arcade and first floor loggia
    const y = i * 24;
    column(P, -85, y, 2.4, 25, 2.4, K.STUCCO, K.STUCCO_D);
    column(P, -85, y, 44.6, 19, 1.8, K.STUCCO, K.STUCCO_D);
    if (i === 6) continue;
    const m = y + 12;
    arch(P, -85, m, 27.4, 9.6, 3.2, 3, K.STUCCO_D, 7); arch(P, -85, m, 63.6, 9.6, 2.6, 2.6, K.STUCCO_D, 7, 8);
    P.box(-87.6, m, 0.8, 17, 4, 28, K.DARK); P.box(-87.4, m, 0.8, 15, 46, 24, K.GLASS_D); if (fine()) { P.box(-86.9, m, 0.8, 1, 46, 24, K.WOODD); P.box(-86.9, m, 0.8, 15, 58, 1, K.WOODD); }
    P.box(-87.4, m, 1, 9, 82, 12, K.GLASS_D); P.box(-86.8, m, 1.2, 12, 80, 1.8, K.STUCCO_D); arch(P, -87, m, 94, 4.5, 1.6, 1.2, K.STUCCO_D, 5);
  }
  balustrade(P, -82.6, -156, -82.6, -44, 44.4, K.STUCCO_D, 8); balustrade(P, -82.6, 44, -82.6, 156, 44.4, K.STUCCO_D, 8);
  // the portico in the middle with its pediment
  for (const y of [-42, -15, 15, 42]) column(P, -72, y, 2.4, 80, 4, K.WHITE, K.STUCCO_D);
  P.bev(-80, 0, 24, 100, 82.4, 9, K.STUCCO, 1); P.box(-67.8, 0, 0.8, 92, 85, 3, K.GOLD); P.bev(-80, 0, 28, 106, 91.4, 3.6, K.TILE_D, 0.8);
  P.hull([[-68, -52, 95], [-68, 52, 95], [-68, 0, 120], [-90, -52, 95], [-90, 52, 95], [-90, 0, 120]], K.STUCCO); for (const s of [-1, 1]) P.tube([-67.6, s * 54, 95], [-67.6, 0, 121], 2.6, 2.6, K.TILE, 6);
  P.tube([-68, 0, 104], [-66.4, 0, 104], 7, 7, K.GOLD, 14); P.tube([-66.4, 0, 104], [-65.8, 0, 104], 3.6, 3.6, A, 14);
  P.box(-87.8, 0, 1, 22, 4, 36, K.WOODD); arch(P, -86.6, 0, 40, 11, 4, 2.4, K.GOLD, 8); // the great door
  // the dome over the middle
  P.disc(HX, 0, 104, 36, 33, K.STUCCO, 16); P.disc(HX, 0, 138, 4, 36, K.STUCCO_D, 16);
  for (let i = 0; i < 16; i++) { const a = ((i + 0.5) / 16) * Math.PI * 2; P.at(HX + Math.cos(a) * 32.8, Math.sin(a) * 32.8, a, 112, () => { P.box(0, 0, 1.6, 7, 0, 18, K.GLASS_D); P.box(0, 0, 2.4, 9, 18, 2, K.GOLD); }); }
  dome(P, HX, 0, 145, 34, 36, K.TILE, K.TILE_D);
  // two bell towers
  for (const s of [-1, 1]) {
    const y = s * 148;
    P.bev(HX, y, 44, 44, 2.4, 138, K.STUCCO, 1.4); for (const z of [42, 76, 100]) P.box(HX, y, 46.4, 46.4, z, 2.6, K.STUCCO_D);
    for (const z of [52, 112]) { P.box(HX + 22.4, y, 0.8, 14, z, 18, K.DARK); arch(P, HX + 22.8, y, z + 18, 7, 2.6, 1.4, K.STUCCO_D, 6); P.box(HX + 23, y, 1.4, 18, z - 3, 2.6, K.STUCCO_D); }
    P.bev(HX, y, 50, 50, 140.4, 4, K.STUCCO_D, 1);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) P.bev(HX + sx * 16, y + sy * 16, 10, 10, 144.4, 30, K.STUCCO, 1);
    P.disc(HX, y, 152, 14, 9, K.GOLD, 10, 4); P.disc(HX, y, 166, 3, 2, K.GOLD, 6); // the bell
    for (const sx of [-1, 1]) arch(P, HX + sx * 17, y, 164, 11, 6, 5, K.STUCCO, 6, 8);
    P.bev(HX, y, 48, 48, 174.4, 6, K.STUCCO_D, 1); P.disc(HX, y, 180.4, 32, 33, K.TILE, 4, 2); P.tube([HX, y, 212], [HX, y, 228], 1.2, 0.4, K.GOLD, 6); P.disc(HX, y, 216, 4, 3.4, K.GOLD, 8, 0.8);
  }
  // two wings round the courtyard, arcades towards it
  for (const s of [-1, 1]) {
    P.bev(-44, s * 192, 148, 56, 2.4, 66, K.STUCCO, 1); P.box(-44, s * 192, 151, 59, 34, 2.4, K.STUCCO_D); P.box(-44, s * 192, 154, 62, 68, 2.6, K.TILE_D);
    P.hull([[-122, s * 159, 70], [-122, s * 225, 70], [34, s * 159, 70], [34, s * 225, 70], [-112, s * 192, 100], [20, s * 192, 100]], K.TILE);
    if (fine()) for (let x = -108; x <= 20; x += 13) for (const sy of [-1, 1]) P.tube([x, s * 192 + sy * 33, 70.6], [x, s * 192, 100.6], 1.2, 1.2, K.TILE_D, 4);
    P.at(-44, s * 162.6, Math.PI / 2, 0, () => {
      for (let i = -3; i <= 3; i++) column(P, 0, i * 22, 2.4, 20, 2, K.STUCCO, K.STUCCO_D);
      for (let i = -3; i < 3; i++) { arch(P, 0, i * 22 + 11, 22.4, 8.6, 2.8, 2.6, K.STUCCO_D, 7); P.box(s * 1.4, i * 22 + 11, 0.8, 15, 4, 24, K.DARK); P.box(s * 1.2, i * 22 + 11, 1, 11, 44, 16, K.GLASS_D); P.box(s * 0.6, i * 22 + 11, 1.6, 15, 41.6, 2, K.WOODD); P.box(s * 0.6, i * 22 + 11, 1.4, 13, 60, 2, K.STUCCO_D); }
    });
  }
  // a golden horse on its plinth, and a little round temple on the other lawn
  P.bev(20, -128, 40, 26, 2.4, 6, K.STUCCO_D, 1.2); P.bev(20, -128, 30, 18, 8.4, 18, K.WHITE, 1.2); P.bev(20, -128, 34, 22, 26.4, 3.6, K.STUCCO_D, 0.8);
  P.hull([[9, -133, 46], [9, -123, 46], [31, -133, 46], [31, -123, 46], [11, -132, 58], [11, -124, 58], [29, -133, 60], [29, -123, 60]], K.GOLD);
  for (const [x, y] of [[12, -131.5], [12, -124.5], [28, -124.5]]) { P.tube([x, y, 48], [x + 1, y, 39], 2.2, 1.6, K.GOLD, 6); P.tube([x + 1, y, 39], [x - 0.5, y, 30], 1.6, 1.3, K.GOLD, 6); }
  P.tube([28, -131.5, 49], [36, -131.5, 44], 2.2, 1.6, K.GOLD, 6); P.tube([36, -131.5, 44], [34, -131.5, 37], 1.6, 1.3, K.GOLD, 6); // the raised foreleg
  P.tube([28, -128, 57], [36, -128, 72], 4.6, 3, K.GOLD, 8); P.tube([36, -128, 73], [44, -128, 67], 3.4, 1.8, K.GOLD, 8); for (const y of [-130, -126]) P.disc(35, y, 74, 5, 1.2, K.GOLD, 5, 0.2);
  P.tube([30, -128, 66], [34, -128, 74], 2.4, 1.2, K.GOLD, 5); P.tube([10, -128, 56], [2, -128, 48], 2.4, 3.2, K.GOLD, 6); P.tube([2, -128, 48], [3, -128, 36], 3.2, 0.8, K.GOLD, 6);
  P.disc(8, 138, 2.4, 4, 26, K.STUCCO_D, 16); P.disc(8, 138, 6.4, 1.4, 22, K.PAVE, 16);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; column(P, 8 + Math.cos(a) * 19, 138 + Math.sin(a) * 19, 7.8, 36, 2.2, K.WHITE, K.STUCCO_D); }
  P.disc(8, 138, 43.8, 5, 23, K.STUCCO, 16); dome(P, 8, 138, 51.8, 21, 17, K.TILE, K.TILE_D);
  // the pool with its coping, steps, loungers and umbrellas
  P.bev(-15, 0, 120, 82, 2.4, 2.4, K.WHITE_D, 1); P.bev(-15, 0, 108, 70, 4.2, 1.2, K.WATER, 0.3); P.bev(-15, 0, 84, 46, 5.2, 0.4, K.WATER_D, 0.3);
  for (let i = 0; i < 3; i++) P.box(30 + i * 0.01, -20 + i * 4, 6 - i * 1.2, 4, 5.4 - i * 0.4, 0.4, K.WHITE);
  for (const [x, y] of [[-65, -62], [-45, -62], [-25, -62], [10, 62], [30, 62], [-45, 62]]) { P.bev(x, y, 18, 6, 2.4, 3, K.WHITE, 0.8); P.hull([[x - 9, y - 3, 5.4], [x - 2, y - 3, 5.4], [x - 9, y + 3, 5.4], [x - 2, y + 3, 5.4], [x - 9, y - 3, 11], [x - 9, y + 3, 11]], K.WHITE); }
  for (const [x, y, c] of [[-35, -75, K.PINK], [20, 75, K.GOLD]]) { P.tube([x, y, 2.4], [x, y, 38], 0.9, 0.9, K.STEEL, 6); P.tube([x, y, 38], [x, y, 46], 17, 0.5, c, 8); }
  P.disc(-15, 0, 4, 14, 2.4, K.WHITE, 6, 1.4); P.disc(-15, 0, 18, 2, 8, K.WHITE, 10, 7); // a small fountain
  // gardens, palms, flowering bushes
  for (const [x, y] of [[-135, -95], [-135, 95], [90, -200], [90, 200], [-70, -120], [-70, 120], [60, -165], [60, 165]]) tree(P, x, y, 66 + ((x + y) % 7));
  for (const [x, y] of [[-132, -40], [-132, 40], [-100, -218], [-100, 218], [105, -90], [105, 90], [0, -215], [0, 215]]) P.hull([[x - 9, y - 7, 2.4], [x + 9, y - 7, 2.4], [x - 9, y + 7, 2.4], [x + 9, y + 7, 2.4], [x - 5, y, 14], [x + 5, y, 14]], K.PINK);
  // the cars at the gate: two black SUVs and a gold sports car
  const car = (x, y, a, body, big) => P.at(x, y, a, 2.4, () => { P.bev(0, 0, big ? 46 : 40, big ? 22 : 20, 3, big ? 11 : 8, body, 2.5); P.bev(-2, 0, big ? 26 : 20, 18, big ? 14 : 11, big ? 8 : 6, K.GLASS_D, 2); for (const sx of [-1, 1]) for (const sy of [-1, 1]) P.disc(sx * 14, sy * 10, 0, 4, 4.2, K.BLACK, 8); });
  if (fine() && fx.unit) { fx.unit('bsv', 112, -66, 1.57, 2.4); fx.unit('bsv', 112, 66, 1.57, 2.4); } else { car(112, -62, 1.57, K.BLACK, true); car(112, 62, 1.57, K.BLACK, true); }
  car(60, 120, 0, K.GOLD, false);
  P.tube([-118, 0, 216], [-118, 0, 262], 1.2, 0.8, K.STEEL, 6); fx.flag(-118, 0, 260, 36, 21, 0, tm + 0.5);
  // the goons on their rounds (machine): they walk along the inside of the wall, two of them stand at the gate and look about
  machine((at) => {
    // the goons are the Sicarios of the field, as one skinned body each (base-units.js); every fourth a Hoodlum with his Uzi
    const who = walkers(at, 18 * S * 1.4);
    const man = (i) => { const g = baseMan(false, i % 4 === 3 ? `uzi${(i * 3) % 10}` : 'sic'); g.scale.setScalar(1.4); g.userData.i = i; return g; };
    // round paths: [x, y] corners of a loop (kit units, the estate's own frame), speed in units per second
    const loopA = [[-140, -218], [118, -218], [118, -60], [-140, -60]];
    const loopB = [[118, 218], [-140, 218], [-140, 60], [118, 60]];
    const loopC = [[-95, -35], [-95, 35], [95, 35], [95, -35]];
    const loopD = [[-150, -150], [-150, 150], [-90, 150], [-90, -150]];
    const crew = [
      { path: loopA, sp: 15, at: 0, i: 0 }, { path: loopA, sp: 15, at: 0.5, i: 1 }, { path: loopB, sp: 14, at: 0.2, i: 2 }, { path: loopB, sp: 14, at: 0.7, i: 3 },
      { path: loopC, sp: 11, at: 0.1, i: 4 }, { path: loopD, sp: 12, at: 0.4, i: 5 },
      { stand: [118, -22, 3.14, 0.4], i: 0 }, { stand: [118, 22, 3.14, -0.5], i: 1 }, { stand: [-122, 0, 0, 0.3], i: 2 },
    ];
    for (const c of crew) {
      c.m = man(crew.indexOf(c)); who.holder.add(c.m);
      if (c.path) { c.len = c.path.map((p, j) => Math.hypot(c.path[(j + 1) % c.path.length][0] - p[0], c.path[(j + 1) % c.path.length][1] - p[1])); c.tot = c.len.reduce((a, b) => a + b, 0); c.s = c.at * c.tot; }
    }
    const place = (c, x, y, a, speed, t) => { // speed in field units, for the stride
      const u = c.m.userData;
      c.m.position.set(x * S, 2.4 * S, y * S); c.m.rotation.y = -a;
      poseSoldier(u.d, speed, speed * t, 0, t * 1000, (u.i % 5) / 5, (u.i % 3) / 3, false, u.i % 5, speed ? 0 : 0.8 * Math.sin(t * 0.4 + u.i), undefined, -1);
    };
    return (t, dt) => {
      if (!who.shown()) return; // only close up (base-life.js)
      for (const c of crew) {
        if (c.stand) { const [x, y, a, w] = c.stand; place(c, x, y, a + Math.sin(t * 0.2 + w * 7) * w, 0, t); continue; }
        c.s = (c.s + c.sp * Math.min(dt, 0.1)) % c.tot;
        let d = c.s, j = 0; while (d > c.len[j]) { d -= c.len[j]; j = (j + 1) % c.len.length; }
        const p0 = c.path[j], p1 = c.path[(j + 1) % c.path.length], u = d / (c.len[j] || 1), x = p0[0] + (p1[0] - p0[0]) * u, y = p0[1] + (p1[1] - p0[1]) * u;
        place(c, x, y, Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), c.sp * 1.7, t);
      }
    };
  });
}

// ======================================================================= Rebellen: a tunnel as a shelter, with everything in front of it
function freedom({ P, A, fx, S, machine }) {
  P.bev(0, 0, 300, 540, 0, 2, K.EARTH_L); // beaten earth
  for (const s of [-1, 1]) P.box(s * 148, 0, 4, 536, 2, 1.2, A);
  // the mountain: boulders piled into a fortress, the peaks at the back
  const massif = [
    [-100, 0, 50, 78, 196, K.ROCK, 1], [-104, -112, 46, 66, 158, K.EARTH_D, 2], [-104, 112, 46, 68, 172, K.ROCK_D, 3], [-108, -196, 40, 56, 104, K.ROCK, 4], [-108, 198, 38, 56, 114, K.EARTH, 5],
    [-62, -82, 44, 52, 112, K.EARTH, 6], [-60, 84, 42, 50, 106, K.ROCK, 7], [-58, -176, 46, 54, 68, K.EARTH_L, 8], [-54, 184, 44, 52, 74, K.ROCK_L, 9], [-66, 0, 34, 62, 92, K.ROCK_D, 10],
    [-12, -102, 40, 40, 72, K.ROCK_L, 11], [-14, 102, 38, 40, 66, K.EARTH, 12], [0, -154, 32, 36, 40, K.ROCK, 13], [-2, 156, 30, 34, 44, K.EARTH_D, 14], [-34, -232, 40, 32, 34, K.EARTH, 15], [-32, 236, 36, 30, 38, K.ROCK, 16],
    [-128, -60, 26, 40, 208, K.ROCK_D, 17], [-128, 62, 24, 38, 190, K.EARTH_D, 18], [-126, -150, 24, 40, 130, K.ROCK_L, 19], [-126, 156, 24, 42, 140, K.ROCK, 20],
  ];
  for (const [x, y, rx, ry, h, col, seed] of massif) {
    rock(P, x, y, 0, rx, ry, h, col, seed, 9);
    if (fine()) for (let i = 0; i < 3; i++) { const a = -0.9 + i * 0.9 + (seed % 5) * 0.12; rock(P, x + Math.cos(a) * rx * 0.72, y + Math.sin(a) * ry * 0.72, h * (0.12 + 0.2 * i), rx * 0.3, ry * 0.26, h * 0.22, i % 2 ? K.ROCK_L : col, seed * 13 + i, 7); } // ledges
  }
  rock(P, -10, 0, 57, 40, 62, 40, K.EARTH_D, 31, 10); // the rock over the gate
  for (const [x, y, r] of [[30, -122, 12], [24, 126, 14], [-10, -200, 16], [6, 206, 13], [-20, 250, 12], [36, -168, 8], [44, 186, 9], [-140, -240, 20], [-140, 242, 18]]) rock(P, x, y, 0, r, r, r * 1.2, K.ROCK, x + y, 7);
  // the tunnel: a gate of hewn stone, timber leaves standing open, lanterns, rails running in
  const R = 40;
  P.tube([-30, 0, 0], [32, 0, 0], R, R, '#100e0b', 14);
  for (const sy of [-1, 1]) for (let i = 0; i < 4; i++) P.bev(34, sy * (R + 7), 14, 15 - (i % 2) * 2.4, i * 8, 7.6, i % 2 ? K.GRANITE_L : K.GRANITE, 1.2);
  const vs = 11;
  for (let i = 0; i < vs; i++) {
    const pts = [];
    for (const a of [(i / vs) * Math.PI + 0.012, ((i + 1) / vs) * Math.PI - 0.012]) for (const r of [R, R + (i === 5 ? 18 : 14)]) for (const x of [27, i === 5 ? 43 : 41]) pts.push([x, Math.cos(a) * r, 24 + Math.sin(a) * (r - 8)]);
    P.hull(pts, i % 2 ? K.GRANITE_L : K.GRANITE);
  }
  P.tube([43, 0, 74], [44.4, 0, 74], 6, 6, A, 6);
  for (const sy of [-1, 1]) {
    P.at(42, sy * 38, sy * -1.05, 0, () => { for (let i = 0; i < 4; i++) P.box(5 + i * 8.6, 0, 8, 3.2, 2, 46 - i * 1.5, i % 2 ? K.WOODD : K.WOOD); for (const z of [10, 36]) P.box(18, sy * 2, 36, 1.2, z, 3, K.STEEL_D); });
    P.tube([42, sy * (R + 7), 40], [50, sy * (R + 7), 44], 1, 1, K.STEEL_D, 5); P.disc(50, sy * (R + 7), 36, 7, 2.4, K.LAMP, 6, 3); P.disc(50, sy * (R + 7), 43, 2, 3.6, K.BLACK, 6, 0.6); fx.pulse(50, sy * (R + 7), 40, 4, 3, '#ffb347', 0.3);
  }
  for (let x = 4; x < 112; x += 8) P.box(x + 0.01, 0, 2.2, 22, 2, 1, K.WOODD);
  for (const s of [-1, 1]) P.box(58, s * 8, 112, 1.4, 3, 1.1, K.STEEL_D);
  P.box(100, -4, 18, 14, 3, 7, K.RUSTY); P.disc(100, -4, 10, 1.2, 6, K.STEEL_D, 8); P.box(100, 4, 2, 8, 3, 9, K.TIN); // an ore cart
  // terraces on the front shoulders, with ladders, sandbags and a machine gun each
  const terrace = (x, y, z, s) => {
    P.box(x, y, 46, 54, z, 3.4, K.WOODD); for (let q = -20; q <= 20; q += 8) P.box(x + q, y, 6.6, 55, z + 3.4, 0.8, K.WOOD);
    for (const sx of [-20, 20]) for (const sy of [-24, 24]) P.tube([x + sx, y + sy, z - 26], [x + sx, y + sy, z], 1.8, 1.8, K.WOODD, 6);
    sandWall(P, x + 21, y, 50, 1.57, 0); P.at(0, 0, 0, z + 4, () => { sandWall(P, x + 20, y, 46, 1.57, 3); sandWall(P, x, y + s * 24, 36, 0, 2, PAL.BAG_D); });
    P.tube([x + 18, y - s * 10, z + 15], [x + 40, y - s * 10, z + 16], 1.2, 0.9, K.STEEL_D, 6); P.box(x + 15, y - s * 10, 7, 3.4, z + 13, 3.4, K.STEEL_D); P.tube([x + 18, y - s * 10, z + 4], [x + 18, y - s * 10, z + 14], 1, 1, K.STEEL, 5);
    const top = [x + 16, y + s * 32, z + 3], foot = [x + 58, y + s * 34, 2];
    for (const o of [-5, 5]) P.tube([foot[0], foot[1] + o, foot[2]], [top[0], top[1] + o, top[2]], 1.1, 1.1, K.WOOD, 5);
    for (let i = 1; i < 10; i++) { const k = i / 10, px = foot[0] + (top[0] - foot[0]) * k, pz = foot[2] + (top[2] - foot[2]) * k; P.tube([px, foot[1] - 5, pz], [px, foot[1] + 5, pz], 0.8, 0.8, K.WOODD, 4); }
  };
  terrace(-4, -104, 74, -1); terrace(-6, 104, 70, 1);
  // timber watchtowers on two peaks
  const tower = (x, y, z, ph) => {
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { P.tube([x + sx * 17, y + sy * 17, z - 30], [x + sx * 13, y + sy * 13, z + 26], 2, 1.8, K.WOODD, 6); P.tube([x + sx * 13, y + sy * 13, z + 26], [x + sx * 13, y + sy * 13, z + 50], 1.4, 1.4, K.WOODD, 6); }
    for (const sy of [-1, 1]) { P.tube([x + 16, y + sy * 16, z - 8], [x - 13.5, y + sy * 14, z + 24], 0.9, 0.9, K.WOOD, 4); P.tube([x + sy * 16, y - 16, z - 8], [x + sy * 14, y + 13.5, z + 24], 0.9, 0.9, K.WOOD, 4); }
    P.box(x, y, 36, 36, z + 26, 3, K.WOOD); for (const sy of [-1, 1]) { P.box(x, y + sy * 17, 36, 1.6, z + 29, 11, K.WOODD); P.box(x + sy * 17, y, 1.6, 36, z + 29, 11, K.WOODD); }
    P.disc(x, y, z + 50, 17, 27, K.TIN_R, 4, 2); P.disc(x, y, z + 50, 1.6, 28, K.RUSTY, 4);
    fx.blink(x, y, z + 72, '#ffb347', ph);
  };
  tower(-104, -112, 156, 1.1); tower(-104, 112, 170, 2.3);
  // a rope bridge over the gate, between the two middle rocks
  const sag = (k) => 110 - Math.sin(k * Math.PI) * 11;
  for (let i = 0; i <= 18; i++) {
    const k = i / 18, y = -74 + 148 * k, x = -34;
    P.box(x, y, 18, 6.4, sag(k), 1.6, i % 3 ? K.WOOD : K.WOODD);
    for (const sx of [-9, 9]) { if (i % 3 === 0) P.tube([x + sx, y, sag(k)], [x + sx, y, sag(k) + 13], 0.6, 0.6, K.CANVAS, 4); if (i < 18) { const k1 = (i + 1) / 18; P.tube([x + sx, y, sag(k) + 13], [x + sx, -74 + 148 * k1, sag(k1) + 13], 0.7, 0.7, K.CANVAS, 4); } }
  }
  for (const s of [-1, 1]) for (const sx of [-9, 9]) P.tube([-34 + sx, s * 76, 80], [-34 + sx, s * 76, 126], 2.2, 1.8, K.WOODD, 6);
  // cave windows with the light of lamps behind them
  for (const [x, y, z, w] of [[-14, -74, 96, 14], [-16, 72, 90, 12], [-52, -28, 128, 12], [-52, 30, 140, 14], [-62, 0, 164, 12], [-20, 186, 40, 12], [-18, -182, 34, 14]]) {
    P.box(x, y, 16, w + 6, z - 3, 3, K.WOODD); P.box(x, y, 12, w + 4, z, 14, K.WOODD); P.box(x + 6.4, y, 0.8, w, z + 1, 11, '#2a1a0c'); P.box(x + 7, y, 0.4, w * 0.6, z + 2.5, 6, '#e8a23c'); P.box(x + 7.4, y, 0.5, 0.9, z + 1, 11, K.WOODD);
    P.hull([[x - 6, y - w / 2 - 5, z + 14], [x - 6, y + w / 2 + 5, z + 14], [x + 11, y - w / 2 - 5, z + 12], [x + 11, y + w / 2 + 5, z + 12], [x - 6, y, z + 20], [x + 9, y, z + 18]], K.TIN_R);
  }

  // sandbag walls in a ring in front, with gaps; behind them and on the mound
  sandWall(P, 118, -78, 96, 1.57, 4); sandWall(P, 118, 78, 96, 1.57, 4); sandWall(P, 94, -146, 70, 0.5, 3); sandWall(P, 94, 146, 70, -0.5, 3); sandWall(P, 20, -170, 100, 0, 3, PAL.BAG_L);
  sandWall(P, 20, 170, 100, 0, 3, PAL.BAG_D); sandWall(P, 74, -44, 26, 0.3, 2);
  // a machine gun behind the sandbags on the left
  P.at(108, -78, 0, 12, () => { P.tube([0, 0, 0], [14, 0, 0.6], 0.9, 0.7, K.STEEL_D, 6); P.box(-2, 0, 6, 3, -2, 3, K.STEEL_D); P.tube([-1, 0, -2], [-1, -3, -8], 0.5, 0.5, K.STEEL, 4); P.tube([-1, 0, -2], [-1, 3, -8], 0.5, 0.5, K.STEEL, 4); });
  // all kinds of stuff: crates, barrels, tyres, scrap plates, spools, pallets, jerrycans
  for (const [x, y, a, l, w, h] of [[86, -112, 0.1, 18, 14, 12], [86, -112, 0.3, 14, 12, 10], [70, -126, 0.6, 16, 12, 11], [92, 116, -0.2, 20, 14, 12], [92, 116, -0.5, 14, 12, 9], [72, 130, 0.1, 18, 13, 11], [-4, 190, 0.2, 18, 13, 11], [10, -198, 0.5, 16, 12, 10]]) P.crate(x, y, 2 + (y === 116 || y === -112 ? 0 : 0), a, l, w, h, [K.WOOD, K.OLIVE, K.TIN_R, K.CANVAS][((x + y) | 0) & 3]);
  for (const [x, y, c] of [[64, -108, K.RUSTY], [72, -104, '#445a73'], [60, -98, K.OLIVE], [96, 140, K.RUSTY], [104, 134, '#445a73'], [50, 150, K.TIN_R], [-10, -160, K.OLIVE], [0, -152, K.RUSTY]]) barrel(P, x, y, c);
  for (const [x, y] of [[48, -150], [56, -158], [52, -154], [38, 120], [34, 128], [30, 118], [40, 124]]) { tyre(P, x, y, 2); } for (const [x, y] of [[52, -154], [38, 124]]) tyre(P, x, y, 5);
  P.at(130, 26, 0.9, 2, () => { P.slab([-14, 14, -7, 7, 0], [-14, 14, -7, 7, 2], K.WOODD); for (let i = 0; i < 3; i++) P.box(0, (i - 1) * 4.6, 28, 2.4, 2, 1, K.WOOD); });
  for (const [x, y, a] of [[46, 40, 0.5], [50, -44, -0.4], [24, 90, 0.2]]) P.at(x + 20, y, a, 2, () => { P.slab([-12, 12, 0, 2, 0], [-12, 12, 1.2, 3.2, 30], K.TIN); P.box(0, 3, 22, 0.8, 4, 22, K.TIN_R); });
  for (const [x, y] of [[52, 70], [36, -78]]) { P.disc(x, y, 2, 2, 9, K.WOODD, 10); P.disc(x, y, 4, 12, 3, K.WOOD, 8); P.disc(x, y, 16, 2, 9, K.WOODD, 10); }
  for (const [x, y] of [[104, 100], [108, 106], [100, 108]]) P.bev(x, y, 5, 2.6, 2, 7, K.OLIVE, 0.6);
  // a tarp lean-to, a camouflage net on poles, a generator with a pipe, an antenna mast
  P.hull([[30, 104, 34], [30, 154, 34], [68, 104, 8], [68, 154, 8], [30, 104, 32], [30, 154, 32]], K.CANVAS); for (const y of [104, 154]) P.tube([30, y, 2], [30, y, 34], 1.2, 1.2, K.WOODD, 6);
  P.hull([[18, -160, 46], [18, -116, 46], [66, -160, 38], [66, -116, 38], [18, -160, 44], [66, -116, 36]], K.OLIVE); for (const [x, y, z] of [[18, -160, 46], [18, -116, 46], [66, -160, 38], [66, -116, 38]]) P.tube([x, y, 2], [x, y, z], 1.1, 1.1, K.WOODD, 6);
  P.bev(40, 164, 26, 14, 2, 13, K.OLIVE, 1); P.box(40, 164, 8, 8, 15, 3, K.STEEL_D); P.tube([36, 164, 17], [36, 164, 36], 1.6, 1.6, K.STEEL_D, 6); fx.steam(36, 164, 38, 1.7);
  P.tube([-108, -196, 96], [-108, -196, 190], 1.3, 0.7, K.STEEL, 6); for (let i = 0; i < 3; i++) P.box(-108, -196, 0.8, 16 - i * 4, 142 + i * 16, 0.8, K.STEEL);
  // the great flag on the highest peak, a fire with a cooking pot in front, ropes of laundry
  P.tube([-100, 0, 186], [-100, 0, 300], 2.4, 1.4, K.WOODD, 8); P.disc(-100, 0, 300, 5, 3.4, K.GOLD, 8, 0.6); fx.flag(-100, 0, 297, 62, 38, 0, 0.9);
  for (const s of [-1, 1]) P.tube([-100, 0, 268], [-106, s * 52, 176], 0.5, 0.5, K.CANVAS, 4);
  P.disc(70, 40, 2, 2, 8, K.ROCK, 8); P.disc(70, 40, 4, 1.4, 5, K.BLACK, 8); fx.pulse(70, 40, 4, 5, 4, '#ff6a1a', 0.4); machine((at) => { const m = new THREE.Object3D(); m.position.set(70 * S, 4 * S, 40 * S); at.add(m); flameAnchor(m, 6 * S, 1); return () => {}; }); // the embers, and the flames of flame-kit.js over them P.disc(70, 40, 9, 5, 4, K.STEEL_D, 8);
  P.tube([112, -30, 4], [112, -30, 34], 0.8, 0.8, K.WOODD, 5); P.tube([130, -30, 4], [130, -30, 34], 0.8, 0.8, K.WOODD, 5); P.box(121, -30, 20, 0.5, 30, 0.5, K.BLACK);
  for (const [dx, c] of [[-5, '#b9b49a'], [3, '#6c7a5a'], [10, '#8a6a3c']]) P.box(121 + dx, -30, 4, 0.5, 20, 10, c);
}

const MAKE = { aegis, krasny, cartel, freedom };
/** The head quarters of faction `fac` for team `tm` (does nothing for a faction without one, e.g. AURORA or before the factions are known). */
export function buildHq(fac, ctx) {
  const make = MAKE[fac];
  if (!make) return false;
  make(ctx);
  ctx.P.flush(ctx.g, ctx.mat);
  return true;
}
export const HQ_FACTIONS = Object.keys(MAKE);
