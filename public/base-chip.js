// base-chip.js - the chip factory of the base yard: a clean-room plant in the desert (docs/packages/welt-stilsprache.md).
// Main hall with panelled walls and a glazed sawtooth roof, loading dock with roller gates, office annex with a glazed entrance,
// roof fans and ducts, cooling towers with steam, exhaust stacks, a tank farm with a pipe bridge, a transformer cage, a fence.
// Levels (Bene 01.01.2027, design by the AI), each on top of the one before: 2 a second clean-room wing on the road side, 3 that wing two
// storeys taller with a dish and nitrogen columns, 4 a glazed wafer tower over the hall with a wafer disc on top.
// Operation: a forklift shuttles crates from a stack to the dock, the roller gate opens and closes, a beacon turns above it.
// Units: kit units of the site (x towards the barracks, y sideways, z up); the pad top is at Z. All heights below are relative to Z.
import * as THREE from 'three';
import { parts } from './model-parts.js';

const Z = 3.6;
const K = {
  WALL: '#c6b68e', WALL_B: '#b6a67e', WALL_D: '#a39470', CONC: '#a59d8a', CONC_L: '#b9b19c',
  ROOF: '#8f8062', ROOF2: '#9e8f6f', GLASS: '#3f6676', GLASS_L: '#5a8394',
  STEEL: '#868f94', STEEL_D: '#4a5257', DARK: '#2b3033', TANK: '#c9c2ab', TANK2: '#a6b1b0',
  PIPE: '#5b7f93', BRASS: '#c9993f', YEL: '#d0a548', WOOD: '#8a6a3c', WOOD_D: '#6b512c', AMBER: '#e0a030',
};

/** Small helpers on top of any parts() collector, heights relative to the pad. */
const kit = (Q) => ({
  bv: (x, y, L, W, z, h, col, b = 1) => Q.bev(x, y, L, W, Z + z, h, col, b),
  bx: (x, y, L, W, z, h, col) => Q.box(x, y, L, W, Z + z, h, col),
  tb: (p0, p1, r0, r1, col, n = 8) => Q.tube([p0[0], p0[1], Z + p0[2]], [p1[0], p1[1], Z + p1[2]], r0, r1, col, n),
  dc: (x, y, z, h, r, col, n = 8, r1 = r) => Q.disc(x, y, Z + z, h, r, col, n, r1),
});

const SM = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const MIX = (a, b, u) => a + (b - a) * u;

export function buildChip({ P, g, A, tm, lv, S, mat, fx, machine }) {
  const { bv, bx, tb, dc } = kit(P);

  // a cheaper crate than P.crate: body, lid and one iron band (boxes only)
  const crate = (x, y, z, a, l, w, h) => P.at(x, y, a, 0, () => { P.box(0, 0, l, w, Z + z, h - 0.8, K.WOOD); P.box(0, 0, l + 0.5, w + 0.5, Z + z + h - 0.8, 0.8, K.WOOD_D); P.box(0, 0, 0.8, w + 0.7, Z + z, h - 0.8, K.STEEL_D); });

  // ---------- main hall ----------
  const cx = -12, cy = 8, L = 116, W = 100, HH = 58; // hall centre, length (x), width (y), wall height
  bx(cx, cy, L + 3, W + 3, 0, 6, K.CONC);                 // plinth
  bv(cx, cy, L, W, 0, HH, K.WALL_D, 1.2);                    // body (shows in the joints between the panels)
  bx(cx, cy, L - 1, W - 1, HH, 0.6, K.ROOF);                 // roof deck
  // roof edge band in the team colour (parapet), four strips
  const band = (x, y, l, w, z, h, round = true) => {
    const q = round ? bv : (a, b, c2, d, e, f, col) => bx(a, b, c2, d, e, f, col);
    for (const s of [-1, 1]) { q(x, y + s * (w / 2 + 0.6), l + 3.2, 2.4, z, h, A, 0.7); q(x + s * (l / 2 + 0.6), y, 2.4, w + 3.2, z, h, A, 0.7); }
  };
  band(cx, cy, L, W, HH - 3, 6);

  // wall face drawn in its own frame: local +x points out of the wall, local y runs along it (centre at the middle of the face)
  const face = (x, y, ang, len, skip, wins, back) => P.at(x, y, ang, 0, () => {
    const n = Math.floor(len / 14), cw = len / n;
    for (let i = 0; i < n; i++) {
      const c = -len / 2 + (i + 0.5) * cw;
      if (skip && skip(c - cw / 2, c + cw / 2)) continue;
      P.box(0.3, c, 0.6, cw - 2.6, Z + 7, 43, i % 2 ? K.WALL_B : K.WALL);
    }
    for (const [c, z0, w, h] of wins || []) {
      P.box(1.2, c, 0.6, w, Z + z0, h, K.GLASS);                      // glass
      P.box(1.3, c, 2.2, w + 4, Z + z0 - 2.4, 1.2, K.CONC_L);        // sill
    }
    if (back) back();
  });
  // -y face (towards the tanks), +x face (towards the road), -x face (back), +y face (dock side)
  face(cx, HY0(), -Math.PI / 2, L, null, [-40, -20, 20, 40].map((c) => [c, 30, 10, 12]));
  face(cx + L / 2, cy, 0, W, (a, b) => b > -74 && a < -24, [-12, 6, 24, 42].map((c) => [c, 10, 10, 12]), () => {
    // the sign: a chip pictogram on a team-colour board
    P.bev(1.4, 12, 2.4, 44, Z + 33, 19, A, 0.6);
    P.box(2.9, 12, 1.2, 13, Z + 36, 13, K.DARK);
    P.box(3.0, 12, 1.0, 8, Z + 38.5, 8, K.STEEL_D);
    for (const k of [-3, 3]) {
      for (const s of [-1, 1]) { P.box(3.0, 12 + s * 8, 1.0, 3, Z + 41 + k * 0.7 - 0.4, 0.9, K.BRASS); P.box(3.0, 12 + k, 1.0, 0.9, Z + 36 + (s > 0 ? 13 : -2.6), 2.6, K.BRASS); }
    }
  });
  face(cx - L / 2, cy, Math.PI, W, null, [-30, 0, 30].map((c) => [c, 26, 10, 12]), () => {
    P.box(0.9, 0, 1.4, 12, Z + 6, 22, K.STEEL_D);   // service door
    P.box(1.3, 0, 0.6, 9.5, Z + 6, 19.5, K.STEEL);
  });
  face(cx, cy + W / 2, Math.PI / 2, L, (a, b) => b > -14 && a < 42, [-22, -38, -50, 50].map((c) => [c, 30, 10, 12]));

  function HY0() { return cy - W / 2; }

  // ---------- sawtooth roof with glazed faces ----------
  const roofZ = Z + HH + 0.6;
  for (let i = 0; i < 4; i++) {
    if (lv >= 4 && (i === 1 || i === 2)) continue; // the wafer tower stands there
    const x0 = -64 + i * 24;
    P.profile([[x0, roofZ], [x0 + 24, roofZ], [x0 + 24, roofZ + 15], [x0, roofZ + 3]], -38, 20, i % 2 ? K.ROOF : K.ROOF2);
    P.box(x0 + 24.4, -9, 0.8, 58, roofZ + 3, 12, K.GLASS_L);            // glazed face
    for (let j = 0; j <= 2; j++) P.box(x0 + 24.9, -38 + 1 + j * 28, 0.8, 1.2, roofZ + 3, 12.4, K.STEEL_D); // mullions
    P.box(x0 + 24.6, -9, 1, 58.6, roofZ + 14.6, 0.9, K.STEEL);           // head beam
  }
  // flat roof zone: ventilation units with fans, a main duct on posts, a roof hatch
  const vx = [-44, -10, 24];
  vx.forEach((x, i) => {
    bv(x, 40, 22, 18, 58.6, 10, K.WALL, 1);
    bx(x, 40, 17, 13, 68.6, 0.8, K.STEEL_D);                                 // grille
    bx(x, 40, 22.8, 1.4, 60.6, 1, A);
    fx.rotor(x, 40, Z + 69.7, 14, 14 + i * 2, 'cross');
    tb([x, 27, 65], [x, 31, 65], 2.8, 2.8, K.STEEL, 6);                      // riser to the unit
  });
  tb([-62, 27, 65], [40, 27, 65], 3.4, 3.4, K.STEEL, 6);                       // main duct
  for (const x of [-56, -34, -10, 14, 36]) { bx(x, 27, 2, 6, 58.6, 4.8, K.STEEL_D); }
  tb([-62, 27, 65], [-62, 27, 71], 3.4, 3.4, K.STEEL, 6);                      // duct end cap, turned up
  bx(-60, 46, 8, 7, 58.6, 5, K.STEEL_D); bx(-60, 46, 6, 5, 63.6, 0.6, K.STEEL);

  // ---------- level 2: a second clean-room wing on the road side; level 3: two storeys more on it ----------
  if (lv >= 2) {
    const wx = 75, wy = 22, wl = 54, ww = 60, top = lv >= 3 ? 82 : 40;
    bx(wx, wy, wl + 3, ww + 3, 0, 4, K.CONC);
    bv(wx, wy, wl, ww, 0, top, K.WALL, 1.2);
    for (let z = 14; z < top - 10; z += 28) { // a window band round every storey, with mullions on the road face
      bx(wx, wy, wl + 0.8, ww + 0.8, z, 12, K.GLASS_L);
      for (let j = -2; j <= 2; j++) bx(wx + wl / 2 + 0.6, wy + j * 12, 0.8, 1.4, z, 12, K.STEEL_D);
      bx(wx, wy, wl + 2, ww + 2, z + 12, 1.4, K.CONC_L);
    }
    band(wx, wy, wl, ww, top - 3, 6);
    bx(wx, wy, wl - 2, ww - 2, top, 0.6, K.ROOF);
    for (const y of [wy - 15, wy + 15]) { bv(wx - 8, y, 18, 18, top, 8, K.STEEL, 1); bx(wx - 8, y, 13, 13, top + 8, 0.8, K.STEEL_D); fx.rotor(wx - 8, y, Z + top + 9.5, 11, 16, 'cross'); }
    tb([46, wy, 46], [48, wy, 30], 3, 3, K.STEEL, 8); // duct from the hall into the wing
  }
  if (lv >= 3) {
    // a satellite dish on the wing and two tall nitrogen columns in front of it
    tb([90, 22, 82], [90, 22, 96], 2, 2, K.STEEL_D, 8);
    tb([90, 22, 96], [96, 22, 103], 3, 17, K.TANK2, 14);
    tb([96, 22, 103], [102, 22, 109], 0.7, 0.7, K.DARK, 6);
    for (const y of [56, 70]) {
      dc(94, y, 0, 5, 8.5, K.CONC, 10);
      tb([94, y, 5], [94, y, 96], 6.4, 6.4, '#e6e4dc', 12);
      tb([94, y, 96], [94, y, 102], 6.4, 2, '#e6e4dc', 12);
      for (const z of [30, 74]) tb([94, y, z], [94, y, z + 5], 6.8, 6.8, A, 12);
      for (let z = 12; z < 92; z += 16) tb([94, y, z], [94, y, z + 1.4], 6.7, 6.7, K.STEEL, 12); // frost rings
    }
    tb([94, 56, 20], [94, 70, 20], 1.4, 1.4, K.PIPE, 8);
    tb([94, 56, 20], [80, 50, 20], 1.4, 1.4, K.PIPE, 8);
    fx.blink(94, 70, Z + 106, '#ff3b2a', 1.1);
  }
  // ---------- level 4: the wafer tower over the middle of the hall ----------
  if (lv >= 4) {
    const tx = -16, ty = -9, w = 46, base = HH + 0.6;
    bv(tx, ty, w + 8, w + 14, base, 10, K.CONC, 1.4);
    bv(tx, ty, w, w + 6, base + 10, 88, K.GLASS, 2);
    for (let z = base + 22; z < base + 96; z += 14) bx(tx, ty, w + 1.6, w + 7.6, z, 1.6, K.STEEL);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) bx(tx + sx * w / 2, ty + sy * (w + 6) / 2, 4, 4, base + 10, 90, K.CONC_L);
    for (const sy of [-1, 1]) bx(tx, ty + sy * ((w + 6) / 2 + 0.6), 7, 1, base + 14, 80, '#8fd8ee'); // a lit seam up each side face
    band(tx, ty, w, w + 6, base + 95, 8);
    bx(tx, ty, w - 4, w + 2, base + 103, 1, K.ROOF);
    // the wafer: a wide silver disc with a gold die pattern, on a short column
    dc(tx, ty, base + 104, 8, 7, K.STEEL_D, 10);
    dc(tx, ty, base + 112, 4, 27, '#c6d3da', 28);
    dc(tx, ty, base + 116, 0.6, 22, '#7c93a8', 28);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (Math.abs(i) + Math.abs(j) < 4) bx(tx + i * 7.4, ty + j * 7.4, 5.6, 5.6, base + 116.6, 0.8, (i + j) % 2 ? K.BRASS : K.AMBER);
    tb([tx, ty, base + 117], [tx, ty, base + 140], 0.9, 0.5, K.STEEL, 6);
    fx.blink(tx, ty, Z + base + 142, '#6fd6ff', 0.6);
    for (const sy of [-1, 1]) fx.blink(tx + w / 2, ty + sy * (w + 6) / 2, Z + base + 106, '#ff3b2a', sy > 0 ? 0 : 1.6);
  }

  // ---------- loading dock on the +y side ----------
  bv(-26, 65, 50, 14, 0, 9, K.CONC, 1);                                         // platform
  bx(-26, 71.2, 50, 1.2, 9, 0.3, K.YEL);                                         // edge stripe
  for (const x of [-46, -26, -6]) bx(x, 72.6, 6, 1.4, 2.5, 5, K.DARK);          // bumpers
  P.slab([-68, -50, 58, 72, Z], [-51, -50, 58, 72, Z + 9], K.CONC_L);           // ramp at the west end
  for (const x of [-38, -14]) {
    bx(x, 58.3, 20, 0.8, 9, 24, K.DARK);                                         // dark opening
    for (const s of [-1, 1]) bx(x + s * 11.2, 59, 2.4, 3, 9, 25, K.STEEL_D);    // jambs
    bv(x, 61, 26, 6, 34, 23.5, K.WALL_B, 1);                                     // roller housing
    bx(x, 64.2, 25, 0.6, 50, 4, A);
    }
  slats(P, -38);                                                                  // the fixed gate; the other one rolls (machine)
  // beacon base above the rolling gate, the lamp turns (machine)
  dc(-14, 61, 57.5, 3, 2.6, K.STEEL_D, 6);
  fx.blink(-14, 61, Z + 66.5, '#ffb030', 0);
  crate(-46, 66, 9, 0.2, 9, 9, 8); crate(-6, 66, 9, -0.1, 9, 8, 7);
  bx(-6, 66, 10, 10, 9, 0.2, K.WOOD_D);
  // apron with lane marks, crate stack, bollards
  bx(2, 90, 130, 36, 0, 0.5, K.CONC_L);
  for (let x = -40; x <= 20; x += 20) bx(x, 98, 8, 0.8, 0.5, 0.2, K.YEL);
  for (const [x, y, z, a] of [[52, 92, 0, 0.1], [52, 101, 0, -0.1], [61, 93, 0, 0], [52, 92, 7.2, 0.35]]) {
    if (z === 0) bx(x, y, 10, 10, 0.5, 1.2, K.WOOD_D);
    crate(x, y, z || 1.7, a, 8.5, 8.5, 7);
  }
  for (const x of [-60, 0, 10]) dc(x, 76.5, 0.5, 9, 2.2, K.YEL, 6);

  // ---------- office annex with a glazed entrance ----------
  const ax = 71, ay = -41;
  bv(ax, ay, 46, 46, 0, 28, K.WALL, 1.2);
  band(ax, ay, 46, 46, 25, 5, false);
  bx(ax, ay, 44, 44, 28, 0.5, K.ROOF);
  bx(55, ay - 2, 10, 10, 28.5, 5, K.WALL_B);                                   // air handler on the roof
  bx(ax - 6, ay + 8, 7, 7, 28.5, 4, K.STEEL);
  P.at(ax + 23, ay, 0, 0, () => {                                                   // entrance, +x face
    P.box(0.7, 0, 1.4, 22, Z + 0.5, 21, K.STEEL_D);
    P.box(1.2, 0, 0.8, 19, Z + 1, 18, K.GLASS_L);
    P.box(1.7, 0, 0.8, 1, Z + 1, 18, K.STEEL_D);
    for (const s of [-1, 1]) { P.box(1.2, s * 15, 0.6, 10, Z + 11, 10, K.GLASS); P.box(1.3, s * 15, 2, 14, Z + 8.6, 1.2, K.CONC_L); }
  });
  P.slab([94, 105, ay - 15, ay + 15, Z + 22], [94, 101, ay - 15, ay + 15, Z + 24.6], A); // canopy in the team colour
  for (const s of [-1, 1]) tb([103.5, ay + s * 13, 0], [103.5, ay + s * 13, 22.5], 0.9, 0.9, K.STEEL, 6);
  bx(100, ay, 12, 34, 0, 0.6, K.CONC_L);                                            // plaza
  bx(97, ay, 5, 26, 0.6, 1.2, K.CONC);                                         // steps
  P.at(ax, ay - 23, -Math.PI / 2, 0, () => { for (const c of [-14, 0, 14]) { P.box(1.2, c, 0.6, 10, Z + 11, 10, K.GLASS); P.box(1.3, c, 2, 14, Z + 8.6, 1.2, K.CONC_L); } });
  bx(47, ay, 4, 14, 0, 14, K.WALL_B);                                          // link between hall and annex
  // mast with the team flag on the annex roof
  tb([90, -60, 28], [90, -60, 82], 1, 0.6, K.STEEL, 6);
  fx.flag(90, -60, Z + 81, 24, 14, 0, tm);
  fx.blink(90, -60, Z + 84.5, '#ff3b2a', 2.2);

  // ---------- cooling towers ----------
  for (const [x, y, ph] of [[-92, 28, 0], [-92, 62, 1]]) {
    dc(x, y, 0, 8, 16, K.STEEL_D, 8);
    tb([x, y, 8], [x, y, 28], 15.2, 11, K.TANK, 8);
    tb([x, y, 28], [x, y, 40], 11, 12.8, K.TANK2, 8);
    tb([x, y, 40], [x, y, 43.5], 13.2, 13.2, A, 8);
    dc(x, y, 43.2, 0.5, 10, K.DARK, 6);
    fx.rotor(x, y, Z + 44.5, 17, 9 + ph * 2, 'cross');
    fx.steam(x, y, Z + 46, ph);
    tb([x + 15, y, 14], [-71, y, 14], 1.8, 1.8, K.PIPE, 6);                         // supply pipe into the hall
    bx(-82, y, 2.6, 2.6, 0, 14, K.STEEL_D);
  }
  bv(-92, 45, 4, 40, 0, 1.5, K.CONC, 0.4);                                          // basin duct between the towers
  tb([-92, 28, 12], [-92, 62, 12], 1.8, 1.8, K.PIPE, 6);

  // ---------- exhaust stacks with a team band and warning light ----------
  [[-92, -12, 150, 0.4], [-92, -34, 122, 1.9]].forEach(([x, y, h, ph]) => {
    bx(x, y, 20, 20, 0, 8, K.CONC);
    tb([x, y, 8], [x, y, h * 0.42], 8, 6.6, K.TANK, 8);
    tb([x, y, h * 0.42], [x, y, h * 0.42 + 9], 6.8, 6.8, A, 8);
    tb([x, y, h * 0.42 + 9], [x, y, h - 4], 6.4, 5, K.TANK, 8);
    tb([x, y, h - 14], [x, y, h - 9], 5.7, 5.7, A, 8);
    tb([x, y, h - 4], [x, y, h], 5.6, 5.6, K.STEEL_D, 8);
    dc(x, y, h * 0.7, 1.2, 9.5, K.STEEL_D, 6);                                       // catwalk ring
    bx(x - 7.4, y, 1.2, 3.2, 8, h - 14, K.STEEL);                                    // ladder
    fx.blink(x, y, Z + h + 3, '#ff3b2a', ph);
    tb([-70, y, y > -20 ? 24 : 18], [x + 2, y, y > -20 ? 24 : 18], 3.6, 3.6, K.STEEL, 6); // flue from the hall
    bx(-79, y, 2, 2, 0, y > -20 ? 24 : 18, K.STEEL_D);
  });

  // ---------- tank farm with a pipe bridge into the hall ----------
  [[-44, -88], [-10, -88], [24, -88]].forEach(([x, y], i) => {
    dc(x, y, 0, 4, 15.5, K.CONC, 8);
    dc(x, y, 4, 30, 14, i === 1 ? K.TANK2 : K.TANK, 8);
    dc(x, y, 34, 3.5, 14, K.STEEL, 8, 9);                                            // roof cone
    dc(x, y, 14, 3.4, 14.5, A, 8);                                                   // team ring
    bx(x - 14.8, y + 4, 1.2, 2.6, 4, 32, K.STEEL);                                   // ladder
    tb([x, y + 13, 8], [x, -66, 8], 1.6, 1.6, K.PIPE, 6);                            // stub to the manifold
  });
  tb([-46, -66, 8], [26, -66, 8], 2, 2, K.PIPE, 6);                                  // manifold
  for (const x of [-30, -2, 14]) bx(x, -66, 1.6, 1.6, 0, 7, K.STEEL_D);
  tb([-9, -66, 8], [-9, -66, 27], 1.6, 1.6, K.PIPE, 6);                              // riser to the bridge
  tb([-9, -66, 27], [-9, -41, 27], 1.6, 1.6, K.PIPE, 6);
  tb([-2.5, -70, 27], [-2.5, -41, 27], 1.6, 1.6, K.BRASS, 6);
  for (const y of [-58, -48]) {
    for (const x of [-12, 0.5]) bx(x, y, 1.6, 1.6, 0, 24, K.STEEL_D);
    bx(-5.5, y, 15, 1.8, 24, 1.4, K.STEEL_D);
  }
  // the horizontal vessel with saddles, and the brass line back along the tanks
  tb([48, -88, 12], [80, -88, 12], 10, 10, K.TANK2, 8);
  tb([42, -88, 12], [48, -88, 12], 5, 10, K.TANK2, 8); tb([80, -88, 12], [86, -88, 12], 10, 5, K.TANK2, 8);
  tb([62, -88, 11], [66, -88, 11], 10.7, 10.7, A, 8);
  for (const x of [54, 76]) bx(x, -88, 5, 18, 0, 8, K.CONC);
  tb([60, -88, 21], [60, -88, 27], 1.6, 1.6, K.BRASS, 6);
  tb([60, -88, 27], [60, -70, 27], 1.6, 1.6, K.BRASS, 6);
  tb([60, -70, 27], [-2.5, -70, 27], 1.6, 1.6, K.BRASS, 6);
  tb([-2.5, -70, 27], [-2.5, -41, 27], 1.6, 1.6, K.BRASS, 6);
  for (const x of [40, 20]) bx(x, -70, 1.6, 1.6, 0, 26, K.STEEL_D);
  bx(60, -70, 1.8, 1.8, 0, 26, K.STEEL_D);

  // ---------- transformer cage ----------
  const tx = 80, ty = 86;
  bv(tx, ty, 32, 26, 0, 1.2, K.CONC, 0.4);
  for (const dx of [-8, 8]) {
    bx(tx + dx, ty, 11, 9, 1.2, 12, '#6c7a6f');
    for (const s of [-1, 1]) bx(tx + dx, ty + s * 5.2, 8, 1.2, 2.5, 9, K.STEEL_D);
    bx(tx + dx, ty, 9, 7, 13.2, 0.8, K.STEEL_D);
    for (let i = -1; i <= 1; i++) { dc(tx + dx + i * 3.2, ty, 14, 5, 1.3, '#b8a98a', 6, 0.9); }
  }
  bx(tx, ty, 24, 0.8, 19.6, 0.8, K.DARK);
  for (const [px, py] of [[-15, -12], [15, -12], [-15, 12], [15, 12]]) bx(tx + px, ty + py, 1.4, 1.4, 1.2, 20, K.STEEL_D);
  for (const z of [8, 17]) {
    for (const s of [-1, 1]) { bx(tx, ty + s * 12, 30, 0.6, z, 0.6, K.STEEL); bx(tx + s * 15, ty, 0.6, 24, z, 0.6, K.STEEL); }
  }
  bx(tx - 15.7, ty, 0.6, 7, 9, 6, K.YEL);                                           // warning sign

  // ---------- fence section and bollards ----------
  for (let y = 30; y <= 102; y += 12) bx(107, y, 1.8, 1.8, 0, 14, K.STEEL_D);
  for (const z of [4, 11]) bx(107, 66, 0.6, 72, z, 0.6, K.STEEL);
  for (const [x, y] of [[98, 26], [106, 26], [98, -26], [106, -26]]) dc(x, y, 0, 9, 2.2, K.YEL, 6);

  // ---------- operation: the roller gate, the forklift, the beacon ----------
  machine((at) => {
    const mk = (parent, fn) => { const grp = new THREE.Group(), M = parts(S); fn(M, kit(M)); M.flush(grp, mat); parent.add(grp); return grp; };
    const gate = mk(at, (M) => slats(M, -14));
    const beacon = mk(at, (M) => {
      M.disc(0, 0, Z + 60.5, 3.4, 2.1, K.AMBER, 6, 1.7);
      M.box(0, 0, 5.6, 0.9, Z + 61.6, 1.1, K.DARK);
      M.box(2.4, 0, 2, 3.4, Z + 60.5, 3.4, K.DARK);
    });
    beacon.position.set(-14 * S, 0, 61 * S);
    const body = mk(at, (M, k) => {
      k.bx(-1, 0, 18, 9, 2, 5.5, K.YEL);                                          // chassis
      k.bx(-8.5, 0, 5, 9.4, 2.5, 8, K.STEEL_D);                                   // counterweight
      k.bx(-1, 0, 18.4, 9.6, 5, 0.9, A);                                             // team stripe
      for (const [px, py] of [[-5.5, -3.7], [-5.5, 3.7], [2, -3.7], [2, 3.7]]) k.tb([px, py, 7.5], [px, py, 19], 0.6, 0.6, K.DARK, 6);
      k.bx(-1.8, 0, 11, 9.8, 19, 1, A);                                              // cab roof
      k.bx(-4, 0, 3.6, 4.4, 7.5, 3.4, K.DARK);                                  // seat
      k.bx(0.6, 0, 1.2, 4, 7.5, 6.5, K.STEEL_D);                                     // steering column
      for (const s of [-1, 1]) {
        k.bx(8, s * 2.8, 1.3, 1.3, 1, 23, K.STEEL);                                  // mast rails
        k.tb([5, s * 6.2, 3.2], [5, s * 3.9, 3.2], 3.2, 3.2, K.DARK, 8);              // front wheels
        k.tb([5, s * 5.6, 3.2], [5, s * 6.5, 3.2], 1.5, 1.5, K.STEEL, 6);
        k.tb([-7.5, s * 6, 2.6], [-7.5, s * 3.9, 2.6], 2.6, 2.6, K.DARK, 8);          // rear wheels
      }
      k.bx(8, 0, 1.3, 7.6, 22.4, 1.2, K.STEEL);
      k.bx(8, 0, 1.3, 7.6, 3.4, 1.2, K.STEEL);
    });
    const forks = mk(body, (M, k) => {
      k.bx(9.8, 0, 1.2, 9, 0.6, 9, K.STEEL_D);                                       // carriage
      for (const y of [-3, 3]) { k.bx(15, y, 11, 1.8, 0.2, 0.9, K.STEEL);  }
      k.bx(10.6, 0, 0.8, 9, 7.6, 3.4, K.STEEL);
    });
    const load = mk(forks, (M) => { M.crate(14.5, 0, Z + 1.1, 0, 8, 8, 7, K.WOOD, K.WOOD_D); });
    const X0 = 28, X1 = -14, YA = 92, YB = 84, CARRY = 2.5, TOP = 11;
    return (t) => {
      const ph = (t + tm * 9) % 24;
      let x = X0, y = YA, h = 0, f = 0, seeLoad = ph < 12.5 || ph >= 22.5;
      if (ph < 0.6) f = 0;
      else if (ph < 1.8) f = CARRY * SM(0.6, 1.8, ph);
      else {
        f = CARRY;
        if (ph < 2.8) h = Math.PI * SM(1.8, 2.8, ph);
        else if (ph < 7.4) { h = Math.PI; x = MIX(X0, X1, SM(2.8, 7.4, ph)); }
        else if (ph < 8.4) { x = X1; h = Math.PI + Math.PI / 2 * SM(7.4, 8.4, ph); }
        else if (ph < 10.6) { x = X1; h = Math.PI * 1.5; y = MIX(YA, YB, SM(8.4, 10.6, ph)); }
        else if (ph < 14) {
          x = X1; h = Math.PI * 1.5; y = YB;
          f = ph < 12 ? MIX(CARRY, TOP, SM(10.6, 12, ph)) : ph < 12.5 ? TOP : MIX(TOP, CARRY, SM(12.5, 14, ph));
        } else if (ph < 16.2) { x = X1; h = Math.PI * 1.5; y = MIX(YB, YA, SM(14, 16.2, ph)); }
        else if (ph < 17.2) { x = X1; h = Math.PI * 1.5 + Math.PI / 2 * SM(16.2, 17.2, ph); }
        else if (ph < 21.8) { h = Math.PI * 2; x = MIX(X1, X0, SM(17.2, 21.8, ph)); }
        else { h = Math.PI * 2; f = CARRY * (1 - SM(21.8, 22.5, ph)); }
      }
      body.position.set(x * S, 0, y * S);
      body.rotation.y = -h;
      forks.position.y = f * S;
      load.visible = seeLoad;
      gate.position.y = 22 * S * (SM(5, 6.6, ph) - SM(15.8, 17.4, ph));
      beacon.rotation.y = -t * 4.2;
    };
  });
}

/** A roller gate panel: stacked slats in front of the opening at x, closed position. */
function slats(Q, x) {
  const { bx } = kit(Q);
  for (let i = 0; i < 4; i++) bx(x, 59.3, 20.4, 0.9, 9 + i * 6, 5.7, i % 2 ? K.WALL_B : K.STEEL);
  bx(x, 59.6, 21.4, 1.4, 9, 1.2, K.STEEL_D);
}
