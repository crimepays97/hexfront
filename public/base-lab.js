// base-lab.js - the research centre of the base yard: a military test compound in the desert.
// Main laboratory block, observation tower with a turning scanner, a geodesic dome with a tracking instrument behind a slit,
// a weapons test stand (gun on a cradle, blast wall, sandbag berm, gantry with a hoist), an antenna mast with guy wires,
// roof fans and ducts, a solar field, a liquid tank with pipes, gas cylinders, crates, a cart, fence and bollards.
// build({ P, g, A, tm, lv, S, mat, fx, machine }) - units of the old kit: x towards the barracks, y sideways, z up, the pad is 250 x 250,
// its top lies at z = 3.6. Static geometry goes into P (the caller flushes it); moving parts come through machine(make).
import * as THREE from 'three';
import { parts, PAL } from './model-parts.js';

const Z0 = 3.6; // top of the pad
const C = {
  WALL: '#c6b58a', WALL_D: '#ab9a70', WALL_L: '#d5c6a0', // sandy plaster in three tones
  CONC: '#a29b88', CONC_D: '#857f6e', // concrete
  GLASS: '#2f4b58', GLASS_L: '#4a6e7c', DARK: '#2b2e30', PANEL: '#34506a', HAZ: '#c9a640',
  DOME: ['#cfc5aa', '#bdb195', '#c8bc9f'],
};
const smooth = (u) => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
const frac = (v) => v - Math.floor(v);

export function buildLab({ P, A, S, mat, fx, machine }) {
  const bx = P.box, bv = P.bev, tb = P.tube;
  const crate = (x, y, z, l, w, h, col) => { bx(x, y, l, w, z, h, col); bx(x, y, l + 0.5, w + 0.5, z + h - 1, 0.9, PAL.STEEL); bx(x, y, 0.8, w + 0.5, z, h, PAL.STEEL); }; // cheap crate: body, lid band, strap

  // ---------------------------------------------------------------- main laboratory block
  const BX = 20, BW = 80, BD = 110, WZ = Z0 + 4, WH = 50, RZ = WZ + WH; // centre x, length x, width y, wall start, wall height, roof level
  bx(BX, 0, BW + 4, BD + 4, Z0, 4, C.CONC_D, 1); // plinth
  bv(BX, 0, BW, BD, WZ, WH, C.WALL, 3); // the hall
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) bx(BX + sx * (BW / 2 - 1), sy * (BD / 2 - 1), 6, 6, WZ, WH, C.WALL_D); // corner pilasters
  const pane = (x, y, ang, i) => { // a wall panel with a window and a sill, facing outwards (ang: 0 = +x, 90 = +y ...)
    P.at(x, y, ang, 0, () => {
      bx(0.6, 0, 1.4, 17, WZ + 2, 44, i % 2 ? C.WALL_L : C.WALL_D);
      bx(1.1, 0, 1.0, 12, WZ + 25, 10, C.GLASS);
    });
  };
  [-40, -20, 20, 40].forEach((y, i) => pane(BX + BW / 2, y, 0, i));
  [-10, 10, 30, 50].forEach((x, i) => { pane(x + 0, -BD / 2, -Math.PI / 2, i); pane(x + 0, BD / 2, Math.PI / 2, i + 1); });
  [-40, -20, 0, 20, 40].forEach((y, i) => pane(BX - BW / 2, y, Math.PI, i));
  // glazed entrance, canopy, stairs, sign
  const ex = BX + BW / 2; // front wall x = 60
  bx(ex + 0.6, 0, 1.2, 22, WZ, 25, C.GLASS); // glass door
  for (const y of [-7.5, -2.5, 2.5, 7.5]) bx(ex + 1.3, y, 0.8, 0.9, WZ, 25, PAL.STEEL); // mullions
  bx(ex + 1.2, 0, 1, 24, WZ + 25, 1.2, PAL.STEEL);
  bx(ex + 9, 0, 18, 34, WZ + 28, 3, C.WALL_L, 0.7); // canopy plate
  bx(ex + 18, 0, 1.6, 34, WZ + 27.5, 4.2, A); // team colour edge of the canopy
  for (const y of [-14, 14]) { tb([ex + 16, y, WZ], [ex + 16, y, WZ + 28], 1.2, 1.2, PAL.STEEL, 8); bx(ex + 16, y, 4, 4, Z0, 4, C.CONC_D, 0.6); }
  bx(ex + 5, 0, 10, 30, Z0 + 3.2, 0.8, C.CONC, 0.3); bx(ex + 9, 0, 6, 30, Z0 + 0.4, 3.4, C.CONC, 0.3); // steps
  bx(ex + 0.9, 0, 1.6, 32, WZ + 38, 10, A, 0.4); bx(ex + 1.8, 0, 0.8, 24, WZ + 40, 6, C.WALL_L); // sign in team colour
  // roof: deck, parapet band in team colour, units
  bx(BX, 0, BW - 3, BD - 3, RZ, 1, C.CONC);
  for (const s of [-1, 1]) { bx(BX, s * (BD / 2 - 1.7), BW + 0.6, 3.4, RZ, 3.4, A, 0.6); bx(BX + s * (BW / 2 - 1.7), 0, 3.4, BD - 3, RZ, 3.4, A, 0.6); }
  const RT = RZ + 1;
  for (const [x, y, l, w, h, c] of [[38, -32, 18, 18, 9, PAL.OLIVE], [38, 30, 18, 18, 9, PAL.OLIVE], [-6, 36, 24, 15, 11, PAL.OLIVE_L]]) {
    bx(x, y, l, w, RT, h, c, 1); bx(x, y, l - 3, w - 3, RT + h, 0.6, C.DARK);
    for (const d of [-1, 1]) bx(x + d * (l / 2 - 0.5), y, 0.5, w - 4, RT + 2, h - 4, PAL.OLIVE_D); // side louvres
    fx.rotor(x, y, RT + h + 0.9, Math.min(l, w) - 4, 12 + x * 0.05, 'cross');
  }
  tb([38, -23, RT + 6], [38, 21, RT + 6], 2.4, 2.4, PAL.STEEL, 8); // ducts
  tb([5, 36, RT + 7], [29, 31, RT + 6], 2.2, 2.2, PAL.STEEL, 8);
  for (const [x, y] of [[38, -23], [38, 21], [5, 36]]) bx(x, y, 5, 5, RT + 3, 6, PAL.STEEL, 0.8);
  for (let i = 0; i < 3; i++) { // sawtooth skylight with glass fronts
    const x = 2 + i * 9;
    P.slab([x, x + 8, -48, -22, RT], [x + 6, x + 8, -48, -22, RT + 7], C.WALL_L);
    P.slab([x + 0.3, x + 6.2, -46.5, -23.5, RT + 0.6], [x + 1.4, x + 5.6, -46.5, -23.5, RT + 6.2], C.GLASS_L);
  }
  bx(30, 4, 9, 9, RT, 7, C.WALL_D, 0.8); bx(30, 4, 6, 6, RT + 7, 0.8, C.DARK); // roof hatch
  fx.flag(58, 52, RZ + 28, 18, 10, 0.4, 0); tb([58, 52, RT], [58, 52, RZ + 30], 0.8, 0.7, PAL.STEEL, 6); // roof flag in team colour
  // wall louvres and a pipe on the back wall
  for (let i = 0; i < 3; i++) bx(BX - BW / 2 - 0.6, 30 + i * 8, 1.2, 6, WZ + 26, 10, PAL.OLIVE_D);
  tb([BX - BW / 2 - 2.5, -48, Z0 + 3], [BX - BW / 2 - 2.5, -48, RT + 3], 1.4, 1.4, PAL.RUST, 6);

  // ---------------------------------------------------------------- antenna mast on the roof with guy wires
  const MX = -6, MY = -6, MH = 118, M0 = RT;
  const leg = (k) => { const a = (k * 2 * Math.PI) / 3 + 0.5; return (z) => { const r = 5.5 - 4.2 * ((z - M0) / MH); return [MX + Math.cos(a) * r, MY + Math.sin(a) * r, z]; }; };
  const legs = [0, 1, 2].map(leg);
  for (const L of legs) tb(L(M0), L(M0 + MH), 0.9, 0.55, PAL.STEEL, 6);
  const levels = [0, 60, 118];
  levels.forEach((u, i) => {
    const z = M0 + u;
    for (let k = 0; k < 3; k++) tb(legs[k](z), legs[(k + 1) % 3](z), 0.45, 0.45, PAL.OLIVE_D, 4);
    if (i < levels.length - 1) for (let k = 0; k < 3; k++) tb(legs[k](z), legs[(k + 1) % 3](M0 + levels[i + 1]), 0.35, 0.35, PAL.STEEL, 4);
  });
  tb([MX, MY, M0 + MH], [MX, MY, M0 + MH + 14], 0.45, 0.25, PAL.STEEL, 6); // whip
  bx(MX, MY, 7, 7, M0 - 0.6, 2.4, C.CONC_D, 0.6);
  for (const [z, a] of [[0.55, 0.3], [0.8, 2.2]]) { // two small dishes on the mast
    P.at(MX, MY, a, M0 + MH * z, () => { bx(5.5, 0, 1.4, 9, -4.5, 9, C.WALL_L, 0.4); bx(2.6, 0, 3.6, 1.8, -0.9, 1.8, PAL.STEEL); });
  }
  for (const [ax, ay, u] of [[52, 46, 0.62], [-14, 48, 0.8], [8, -50, 0.7]]) { // guy wires to anchors on the roof edge
    tb([MX, MY, M0 + MH * u], [ax, ay, RT + 0.5], 0.32, 0.32, PAL.GUN, 4);
    bx(ax, ay, 4, 4, RT, 2.6, PAL.STEEL, 0.5);
  }
  fx.blink(MX, MY, M0 + MH + 16, '#ff3b2a', 0.3);
  fx.blink(MX, MY, M0 + MH * 0.55, '#ff3b2a', 1.7);

  // ---------------------------------------------------------------- observation tower with the scanner
  const TX = -72, TY = -72, T0 = Z0 + 5, TH = 78, TT = T0 + TH;
  const hw = (f) => 16 - 3.5 * f;
  bx(TX, TY, 38, 38, Z0, 5, C.CONC_D, 1.2);
  P.slab([TX - 16, TX + 16, TY - 16, TY + 16, T0], [TX - hw(1), TX + hw(1), TY - hw(1), TY + hw(1), TT], C.WALL);
  for (const [sx, sy] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) tb([TX + sx * 16.5, TY + sy * 16.5, T0], [TX + sx * (hw(1) + 0.5), TY + sy * (hw(1) + 0.5), TT], 1.1, 1.0, PAL.STEEL, 6); // corner ribs
  for (const f of [0.2, 0.52, 0.84]) bx(TX, TY, 2 * hw(f) + 1.8, 2 * hw(f) + 1.8, T0 + f * TH, 4, A, 0.5); // team colour stripes
  for (const f of [0.14, 0.52]) {
    const z = T0 + f * TH, h = hw(f);
    bx(TX + h + 0.1, TY, 0.8, 10, z, 6, C.GLASS); bx(TX - h - 0.1, TY, 0.8, 10, z, 6, C.GLASS);
    bx(TX, TY + h + 0.1, 10, 0.8, z, 6, C.GLASS); bx(TX, TY - h - 0.1, 10, 0.8, z, 6, C.GLASS);
  }
  P.slab([TX - 12.5, TX + 12.5, TY - 12.5, TY + 12.5, TT - 6], [TX - 20, TX + 20, TY - 20, TY + 20, TT], C.CONC_D); // corbel
  bx(TX, TY, 40, 40, TT, 2.2, C.CONC, 0.6); // gallery floor
  const gz = TT + 2.2;
  const rp = [-19, 0, 19];
  for (const a of rp) for (const b of [-19, 19]) { bx(TX + a, TY + b, 1, 1, gz, 8, PAL.STEEL); if (Math.abs(a) < 19) bx(TX + b, TY + a, 1, 1, gz, 8, PAL.STEEL); }
  for (const s of [-1, 1]) for (const z of [gz + 4, gz + 8]) { bx(TX, TY + s * 19, 38, 0.7, z - 0.35, 0.7, PAL.STEEL); bx(TX + s * 19, TY, 0.7, 38, z - 0.35, 0.7, PAL.STEEL); }
  bv(TX, TY, 28, 28, gz, 16, C.WALL_L, 1.5); // cab
  const cz = gz + 6;
  bx(TX + 14.3, TY, 0.9, 22, cz, 8, C.GLASS_L); bx(TX - 14.3, TY, 0.9, 22, cz, 8, C.GLASS_L); bx(TX, TY + 14.3, 22, 0.9, cz, 8, C.GLASS_L); bx(TX, TY - 14.3, 22, 0.9, cz, 8, C.GLASS_L);
  bx(TX, TY, 34, 34, gz + 16, 2.4, A, 0.6); // roof edge in team colour
  P.slab([TX - 16, TX + 16, TY - 16, TY + 16, gz + 18.4], [TX - 9, TX + 9, TY - 9, TY + 9, gz + 21.6], C.WALL_D);
  const sz = gz + 21.6;
  P.disc(TX, TY, sz, 6, 3.6, PAL.STEEL, 8, 2.6); // scanner pedestal
  bx(TX + 17, TY + 17, 1, 1, sz - 9, 5, PAL.STEEL); fx.blink(TX + 17, TY + 17, sz - 3, '#ff3b2a', 0.9);
  // ladder on the back face
  for (const s of [-3, 3]) bx(TX - hw(0.5) - 1.2, TY + s, 0.7, 0.7, T0, TH, PAL.STEEL);
  for (let z = T0 + 4; z < TT; z += 13) bx(TX - hw((z - T0) / TH) - 1.2, TY, 0.6, 6, z, 0.6, PAL.STEEL);
  machine((at) => { // the scanner turns slowly on its pedestal
    const grp = new THREE.Group(); grp.position.set(TX * S, (sz + 6) * S, TY * S); at.add(grp);
    const M = parts(S);
    M.disc(0, 0, 0, 2.4, 3.4, PAL.STEEL, 8);
    M.bev(0, 0, 4, 44, 3.4, 10, C.WALL_L, 0.9); // the array
    M.box(-3, 0, 2, 38, 5.4, 6, PAL.OLIVE_L, 0.6); // frame at its back
    for (const s of [-1, 1]) { M.box(0.2, s * 21.3, 4.6, 3.2, 3.2, 10, A, 0.6); M.tube([2, s * 12, 8.4], [7.6, s * 12, 8.4], 0.9, 0.7, PAL.GUN, 6); }
    M.tube([-3, 0, 4], [-9, 0, 4], 2.2, 2.2, PAL.STEEL, 8); M.box(-12, 0, 6, 8, 2, 6, PAL.STEEL, 0.9); // counterweight
    M.flush(grp, mat);
    return (t) => { grp.rotation.y = -t * 1.2; };
  });

  // ---------------------------------------------------------------- geodesic dome with an instrument
  const DX = -68, DY = 62, R = 32, DB = Z0 + 7.8;
  P.disc(DX, DY, Z0, 6, 37, C.CONC_D, 10);
  P.disc(DX, DY, Z0 + 6, 1.8, 36, A, 10);
  const ELS = [0, 30, 58, 80].map((d) => (d * Math.PI) / 180);
  const jr = (i, j) => 0.955 + 0.09 * frac(Math.sin(((i % 10) + 10) % 10 * 12.9898 + j * 78.233) * 43758.5453);
  const az = (i) => ((i - 0.5) * 36 * Math.PI) / 180;
  const vt = (i, j, r) => { const e = j >= 4 ? Math.PI / 2 : ELS[j], a = az(i), rr = r * jr(i, j) * 1; return [DX + rr * Math.cos(e) * Math.cos(a), DY + rr * Math.cos(e) * Math.sin(a), DB + rr * Math.sin(e)]; };
  for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) {
    if (i === 0 && j >= 1) continue; // the open slit
    const p = [];
    for (const r of [R, R - 3.5]) for (const [a, b] of [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]]) p.push(vt(a, b, r));
    P.hull(p, C.DOME[(i + j * 2) % 3]);
  }
  { // closed cap
    const p = [];
    for (const r of [R, R - 3.5]) for (let i = 0; i < 10; i++) p.push(vt(i, 3, r));
    p.push(vt(0, 4, R));
    P.hull(p, C.DOME[1]);
  }
  { const p = []; for (const r of [R - 4.5, R - 6.5]) for (const [a, b] of [[0, 1], [1, 1], [0, 3], [1, 3]]) p.push(vt(a, b, r)); P.hull(p, C.DARK); } // dark inside seen through the slit
  for (const [j, a0, a1] of [[1, 0, 1]]) { for (const a of [a0, a1]) { const p = []; for (const r of [R + 0.4, R - 3]) for (const b of [1, 3]) p.push(vt(a, b, r)); P.hull(p, PAL.STEEL); } } // steel jambs of the slit
  P.disc(DX, DY, DB, 9, 7.5, PAL.STEEL, 8); // pedestal of the instrument
  bx(DX - R + 1, DY, 8, 11, DB, 14, C.WALL_D, 1); // entrance bulge at the back
  bx(DX - R - 3.2, DY, 0.8, 6, DB, 11, C.DARK);
  fx.blink(DX, DY, DB + R + 2, '#ff3b2a', 2.1);
  machine((at) => { // instrument behind the slit: turns a little and nods
    const PZ = DB + 12;
    const azg = new THREE.Group(); azg.position.set(DX * S, PZ * S, DY * S); at.add(azg);
    const M = parts(S);
    for (const s of [-1, 1]) M.box(0, s * 6.2, 6, 2.4, -3, 9, PAL.OLIVE, 0.6);
    M.box(0, 0, 7, 14, -5, 3, PAL.OLIVE_D, 0.6);
    M.flush(azg, mat);
    const elg = new THREE.Group(); azg.add(elg);
    const N = parts(S);
    N.tube([-9, 0, 0], [30, 0, 0], 4.4, 3.6, PAL.OLIVE_L, 8); // tube
    N.tube([24, 0, 0], [27, 0, 0], 4.0, 4.0, A, 8); N.tube([30, 0, 0], [31.6, 0, 0], 3.2, 3.2, PAL.GUN, 8);
    N.box(-11, 0, 5, 7, -3.5, 7, PAL.STEEL, 0.8); N.tube([8, -5.4, 0], [8, 5.4, 0], 1.6, 1.6, PAL.STEEL, 6);
    N.box(6, 0, 9, 3, 4, 3.4, PAL.STEEL, 0.5); // finder scope
    N.flush(elg, mat);
    return (t) => { azg.rotation.y = -0.14 * Math.sin(t * 0.35); elg.rotation.z = 0.8 + 0.2 * Math.sin(t * 0.5 + 1); };
  });

  // ---------------------------------------------------------------- weapons test stand
  const SY = -92, GX = 4, GZ = 15;
  bx(30, SY, 84, 34, Z0, 1.6, C.CONC, 0.8); // pad
  for (let i = 0; i < 6; i++) bx(-8 + i * 14, SY, 0.5, 33, Z0 + 1.6, 0.2, C.CONC_D); // joints
  bx(18, SY, 46, 12, Z0 + 1.6, 4, PAL.OLIVE_D, 1); // bed
  for (const s of [-1, 1]) bx(14, SY + s * 5.2, 14, 2.6, Z0 + 5.6, 14, PAL.OLIVE, 0.6); // cheeks
  tb([14, SY - 7, GZ], [14, SY + 7, GZ], 1.8, 1.8, PAL.STEEL, 8); // trunnion
  bx(26, SY, 6, 10, Z0 + 1.6, 9, PAL.STEEL, 0.8); // elevation screw housing
  bv(30, -74, 66, 5, Z0, 24, C.CONC, 1.2); // blast wall towards the hall
  bx(30, -74, 68, 6.4, Z0 + 21, 3.4, A, 0.8);
  for (let i = 0; i < 4; i++) bx(8 + i * 16, -71.2, 0.7, 12, Z0 + 4, 14, C.CONC_D); // wall panels
  bx(30, -76, 8, 4, Z0 + 3, 5, C.GLASS, 0.5); // armoured peep slot
  P.slab([78, 92, -108, -76, Z0], [80, 90, -105, -79, Z0 + 11], PAL.BAG); // sandbag berm: two stacked wedges with bands
  P.slab([79.5, 90.5, -106, -78, Z0 + 5.5], [80.5, 89.5, -105, -79, Z0 + 7.2], PAL.BAG_D); bx(79.6, -92, 0.8, 30, Z0 + 2.2, 0.7, PAL.BAG_D); bx(79.2, -92, 0.8, 30, Z0 + 8.8, 0.7, PAL.BAG_L);
  bx(80.6, SY, 0.8, 12, Z0 + 4, 9, PAL.RUST); bx(80.2, SY, 0.6, 6, Z0 + 6.5, 4, PAL.OLIVE_D);
  // ammunition rack and the stack of crates
  bx(4, -101, 14, 10, Z0 + 1.6, 1.4, PAL.STEEL, 0.4);
  crate(16, -101, Z0 + 1.6, 9, 7, 6.5, PAL.WOOD); crate(16, -100.5, Z0 + 8.1, 8, 6, 5.5, PAL.WOOD_D);
  P.shell([-8, -100, Z0 + 1.6], [0, 0, 1], PAL.OLIVE_D, PAL.BRASS, 1.6, 12);
  // exhaust stack with a glowing top, power generator
  P.disc(-6, -102, Z0 + 1.6, 26, 3.4, PAL.STEEL, 8, 2.8); P.disc(-6, -102, Z0 + 27.6, 1.6, 4.2, PAL.RUST, 8);
  fx.pulse(-6, -102, Z0 + 30, 5, 10, '#ff9b3d', 0.5);
  bx(-6, -86, 14, 10, Z0 + 1.6, 9, PAL.OLIVE_L, 0.9); bx(-6, -86, 11, 7, Z0 + 10.6, 0.6, C.DARK); bx(1.3, -86, 0.7, 7, Z0 + 4, 4, PAL.OLIVE_D);
  // gantry portal over the breech
  for (const y of [-107.5, -76.5]) { bx(GX, y, 4, 3.4, Z0 + 1.6, 36, PAL.STEEL); bx(GX, y, 7, 6, Z0 + 1.6, 2.4, PAL.OLIVE_D); }
  bx(GX, SY - 0.5, 5, 34, Z0 + 37.6, 3, PAL.OLIVE, 0.6); bx(GX, SY - 0.5, 5.6, 34, Z0 + 40.6, 0.8, A);
  for (const s of [-1, 1]) tb([GX, s * 15.8 + SY - 0.5, Z0 + 38], [GX, s * 15.8 + SY - 0.5, Z0 + 8], 0.6, 0.6, PAL.STEEL, 6); // inner posts of the bracing
  machine((at) => { // the barrel recoils through a fixed cycle, a flash shows at the muzzle
    const grp = new THREE.Group(); grp.position.set(GX * S, GZ * S, SY * S); at.add(grp);
    const M = parts(S);
    M.tube([0, 0, 0], [46, 0, 0], 4.2, 2.8, PAL.GUN, 8);
    M.tube([4, 0, 0], [24, 0, 0], 5.3, 5.3, PAL.OLIVE_L, 8);
    M.tube([29, 0, 0], [32.5, 0, 0], 3.7, 3.7, A, 8);
    M.bev(-4.5, 0, 9, 9, -4.5, 9, PAL.STEEL, 1.2); M.box(46.5, 0, 6.5, 7, -3.5, 7, PAL.GUN);
    M.flush(grp, mat);
    const fl = new THREE.Group(); at.add(fl);
    const F = parts(S);
    F.tube([0, 0, 0], [15, 0, 0], 4.8, 0.6, '#ffae40', 6); F.tube([0, 0, 0], [8, 0, 0], 3, 0.5, '#fff0b8', 6);
    F.tube([2, -8, 0], [2, 8, 0], 0.9, 0.9, '#ffae40', 6); F.tube([2, 0, -8], [2, 0, 8], 0.9, 0.9, '#ffae40', 6);
    F.flush(fl, mat);
    fl.visible = false;
    const T = 6, FIRE = 3;
    return (t) => {
      const ph = ((t % T) + T) % T;
      let r = 0;
      if (ph >= FIRE) r = ph < FIRE + 0.1 ? (ph - FIRE) / 0.1 : ph < FIRE + 0.4 ? 1 : 1 - smooth((ph - FIRE - 0.4) / 2.2);
      grp.position.x = (GX - 7 * r) * S; grp.position.y = (GZ + 0.3 * r * Math.sin(ph * 90)) * S;
      fl.visible = ph >= FIRE && ph < FIRE + 0.2;
      fl.position.set((GX + 51 - 7 * r) * S, GZ * S, SY * S);
      fl.scale.setScalar(0.8 + 0.4 * Math.sin(ph * 200));
    };
  });
  machine((at) => { // gantry trolley with rope and hook carrying a crate: fixed 12 s cycle between the rack and the breech
    const trol = new THREE.Group(), rope = new THREE.Group(), hook = new THREE.Group(); at.add(trol, rope, hook);
    const M = parts(S);
    M.box(0, 0, 9, 8, 0, 4, PAL.OLIVE_L, 0.7); M.box(0, 0, 9.6, 3, 4, 1.4, A, 0.4); M.tube([0, -3, -1], [0, 3, -1], 1.2, 1.2, PAL.STEEL, 6);
    M.flush(trol, mat);
    const R2 = parts(S); R2.tube([0, 0, 0], [0, 0, -1], 0.45, 0.45, PAL.GUN, 6); R2.flush(rope, mat);
    const H = parts(S);
    H.box(0, 0, 6, 6, -4, 4, PAL.STEEL, 0.7); H.tube([0, 0, -4], [-4.6, 0, -9], 0.35, 0.35, PAL.GUN, 6); H.tube([0, 0, -4], [4.6, 0, -9], 0.35, 0.35, PAL.GUN, 6);
    H.box(0, 0, 10.5, 7.5, -17, 8, PAL.WOOD_D); H.box(0, 0, 11, 8, -10.5, 1, PAL.STEEL); H.box(0, 0, 1.2, 8, -17, 8, PAL.STEEL);
    H.flush(hook, mat);
    const key = [[0, -92, 5.5], [1.5, -92, 5.5], [2.5, -92, 4], [4.5, -101.5, 4], [6, -101.5, 19.6], [7, -101.5, 19.6], [8.5, -101.5, 4], [10.5, -92, 4], [11.5, -92, 5.5], [12, -92, 5.5]];
    const TOP = Z0 + 37.6;
    return (t) => {
      const ph = ((t % 12) + 12) % 12;
      let i = 0; while (i < key.length - 2 && ph > key[i + 1][0]) i++;
      const a = key[i], b = key[i + 1], u = smooth((ph - a[0]) / (b[0] - a[0]));
      const y = a[1] + (b[1] - a[1]) * u, L = a[2] + (b[2] - a[2]) * u;
      trol.position.set(GX * S, TOP * S, y * S);
      rope.position.set(GX * S, TOP * S, y * S); rope.scale.y = L;
      hook.position.set(GX * S, (TOP - L) * S, y * S);
    };
  });

  // ---------------------------------------------------------------- solar field
  for (const x of [24, 40]) for (const y of [72, 94]) {
    const a = x - 5;
    for (const z of [0]) { // panel: low edge to the front (+x), high edge at the back
      const p = []; for (const yy of [y - 7, y + 7]) p.push([a, yy, Z0 + 10.2], [a, yy, Z0 + 11.2], [a + 10, yy, Z0 + 4.4], [a + 10, yy, Z0 + 5.4]);
      P.hull(p, C.PANEL);
      bx(a + 5, y, 4.6, 12.6, Z0 + 7.4, 0.5, C.GLASS_L); // cell strip
    }
    for (const yy of [y - 5, y + 5]) bx(a + 0.6, yy, 1.1, 1.1, Z0, 10.4, PAL.STEEL);
  }
  bx(52, 92, 8, 8, Z0, 7, PAL.OLIVE_L, 0.8); bx(52, 92, 6, 6, Z0 + 7, 0.5, C.DARK); // inverter box

  // ---------------------------------------------------------------- liquid tank with pipes
  const LX = 78, LY = 86;
  P.disc(LX, LY, Z0, 4.5, 15.5, C.CONC_D, 10);
  P.disc(LX, LY, Z0 + 4.5, 28, 13.5, C.WALL_L, 10);
  P.disc(LX, LY, Z0 + 20, 3, 14.2, A, 10);
  P.disc(LX, LY, Z0 + 32.5, 3.5, 13.5, C.WALL_D, 10, 7); P.disc(LX, LY, Z0 + 36, 2.2, 2.6, PAL.STEEL, 8);
  for (let z = Z0 + 9; z < Z0 + 30; z += 7) bx(LX + 14.1, LY - 4, 0.7, 7, z, 0.6, PAL.STEEL); // ladder rungs
  bx(LX + 14, LY - 7, 0.6, 0.6, Z0 + 5, 29, PAL.STEEL); bx(LX + 14, LY - 1, 0.6, 0.6, Z0 + 5, 29, PAL.STEEL);
  tb([LX - 13, LY, Z0 + 9], [52, LY, Z0 + 9], 1.5, 1.5, PAL.RUST, 8);
  tb([52, LY, Z0 + 9], [52, 60, Z0 + 9], 1.5, 1.5, PAL.RUST, 8);
  bx(52, LY, 4, 4, Z0 + 7.2, 4.4, PAL.STEEL, 0.6);
  tb([52, 60, Z0 + 9], [52, 56, Z0 + 9], 1.5, 1.5, PAL.RUST, 8);
  P.disc(66, LY, Z0 + 9.8, 1, 3.2, PAL.BRASS, 8); tb([66, LY, Z0 + 9], [66, LY, Z0 + 11], 0.5, 0.5, PAL.STEEL, 6); // valve wheel
  for (const x of [60, 72 - 8]) bx(x, LY, 1.2, 1.2, Z0, 7.4, PAL.STEEL); // pipe supports
  bx(46, 70, 1.2, 1.2, Z0, 7.4, PAL.STEEL);

  // ---------------------------------------------------------------- gas cylinders on a rack
  for (let i = 0; i < 4; i++) {
    const y = -44 + i * 6.2, c = i === 2 ? A : [PAL.OLIVE, PAL.OLIVE_L, C.WALL_D][i % 3];
    P.disc(-34, y, Z0 + 1.2, 12, 2.4, c, 6); P.disc(-34, y, Z0 + 13.2, 2.4, 2.4, PAL.STEEL, 6, 1.2); bx(-34, y, 1.2, 1.2, Z0 + 15.6, 1.2, PAL.BRASS);
  }
  bx(-34, -35, 2, 32, Z0 + 5, 0.9, PAL.STEEL); bx(-37.4, -29, 0.9, 32, Z0 + 5, 0.9, PAL.STEEL);
  bx(-34, -29, 5, 32, Z0, 1.4, C.CONC_D, 0.4);
  tb([-33, -44, Z0 + 17], [-33, -18, Z0 + 17], 0.7, 0.7, PAL.BRASS, 6);

  // ---------------------------------------------------------------- crates, cart, fence, bollards, guard hut
  crate(86, -56, Z0, 9, 7, 7, PAL.WOOD); crate(86, -46, Z0, 8, 8, 6, PAL.WOOD_D); crate(75, -60, Z0, 8, 6, 5.5, PAL.WOOD); crate(75.4, -59.6, Z0 + 5.5, 6, 5, 4.5, PAL.WOOD_D);
  P.at(80, -33, 0.6, Z0, () => { // a parked hand cart
    bx(0, 0, 15, 9, 3.6, 3, PAL.OLIVE, 0.6); bx(0, 0, 15.4, 9.4, 6.6, 0.6, PAL.WOOD_D); bx(-5, 0, 3, 9.8, 7.1, 0.8, A);
    for (const x of [-4.4, 4.4]) for (const y of [-5.4, 5.4]) tb([x, y - 0.5, 3.4], [x, y + 0.5, 3.4], 3.4, 3.4, PAL.BLACK, 6);
    tb([7, -3.6, 5.4], [14, -3, 8], 0.5, 0.5, PAL.STEEL, 6); tb([7, 3.6, 5.4], [14, 3, 8], 0.5, 0.5, PAL.STEEL, 6); tb([14, -3, 8], [14, 3, 8], 0.5, 0.5, PAL.STEEL, 6);
    crate(-1, 0, 7.2, 6, 5, 3.4, PAL.WOOD);
  });
  // fence: posts, two rails and a mesh strip along the east edge, north of the entrance, and again south of it
  const fence = (y0, y1) => {
    const n = Math.round((y1 - y0) / 20);
    for (let i = 0; i <= n; i++) bx(106, y0 + (i * (y1 - y0)) / n, 1.8, 1.8, Z0, 13, PAL.STEEL);
    bx(106, (y0 + y1) / 2, 0.8, y1 - y0, Z0 + 3, 0.8, PAL.STEEL); bx(106, (y0 + y1) / 2, 0.8, y1 - y0, Z0 + 11, 0.8, PAL.STEEL);
    bx(106, (y0 + y1) / 2, 0.3, y1 - y0, Z0 + 4, 7, PAL.GUN);
  };
  fence(30, 108); fence(-108, -30);
  for (const y of [-26, 26, -16, 16]) { P.disc(97, y, Z0, 8, 1.9, C.CONC, 6); bx(97, y, 3.4, 3.4, Z0 + 5.5, 1.4, y % 2 ? A : C.HAZ); } // bollards
  bx(96, -36, 12, 10, Z0, 15, C.WALL, 0.9); bx(101.9, -36, 0.8, 7, Z0 + 7, 5, C.GLASS); P.slab([90, 102, -42, -30, Z0 + 15], [91, 101, -41, -31, Z0 + 18.2], A); // guard hut
}
