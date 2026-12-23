// base-silo.js - the missile silo of the base yard (Bene 22.12.2026, V585; every faction since 23.12.2026): the atom bomb is launched from here.
// A raised concrete shaft with two open blast doors, the missile looking out of it, a service tower with a swing arm, a launch bunker,
// a fuel store with pipes, floodlights and a fence. lv 1: the missile stands ready, lv 2: it has flown, the rim is burnt.
// build({ P, g, A, tm, fac, lv, S, mat, fx, machine }) - units of the old kit like base-lab.js: x towards the barracks, y sideways, z up, pad 250 x 250.
import { PAL } from './model-parts.js';

const Z0 = 3.6; // top of the pad
const CON = '#a29b88', CON_D = '#857f6e', CON_L = '#b9b19b', WALL = '#b8a77e', WALL_D = '#9c8d68', DARK = '#1c1f20', BURN = '#4a4238', HAZ = '#c9a640', GLASS = '#2f4b58';
/** The missile of each faction: hull, bands, tip (also the one that flies, nuke-fx.js). */
export const MISSILE = { aegis: { hull: '#c9ccc6', dark: '#3b4247', tip: '#8d2f24' }, krasny: { hull: '#5f6a4a', dark: '#39402d', tip: '#a8322a' }, cartel: { hull: '#2c2c30', dark: '#161618', tip: '#c9a640' }, freedom: { hull: '#8a7a55', dark: '#4a3f2a', tip: '#b0432b' } };
export const SHAFT = { x: 8, y: 0, top: Z0 + 40, r: 21 }; // where the missile stands on the pad

/** The missile, its foot at (x, y, z), `h` high; drawn into parts P. */
export function drawMissile(P, x, y, z, h, fac) {
  const M = MISSILE[fac] ?? MISSILE.aegis, r = h * 0.085, tb = (a, b, r0, r1, c, n = 14) => P.tube([x, y, z + a * h], [x, y, z + b * h], r0, r1, c, n);
  tb(0, 0.05, r * 0.72, r * 0.86, PAL.GUN); // nozzle
  tb(0.05, 0.42, r, r, M.hull); tb(0.42, 0.45, r * 1.03, r * 1.03, M.dark); tb(0.45, 0.68, r, r, M.hull); // two stages with an interstage ring
  tb(0.12, 0.14, r * 1.03, r * 1.03, M.dark); tb(0.6, 0.62, r * 1.03, r * 1.03, HAZ);
  tb(0.68, 0.74, r, r * 0.8, M.dark); tb(0.74, 0.86, r * 0.8, r * 0.62, M.hull); tb(0.86, 0.95, r * 0.62, r * 0.28, M.tip); tb(0.95, 1, r * 0.28, 0.12, M.tip);
  for (let i = 0; i < 4; i++) P.at(x, y, (i * Math.PI) / 2 + 0.6, z, () => { // fins and a cable duct
    P.hull([[r * 0.8, -0.5, 0.05 * h], [r * 0.8, 0.5, 0.05 * h], [r * 1.9, -0.4, 0.04 * h], [r * 1.9, 0.4, 0.04 * h], [r * 0.8, -0.5, 0.19 * h], [r * 0.8, 0.5, 0.19 * h], [r * 1.7, -0.3, 0.1 * h], [r * 1.7, 0.3, 0.1 * h]], M.dark);
    if (i === 0) P.box(r, 0, 1, 1.6, 0.2 * h, 0.46 * h, M.dark);
  });
}

export function buildSilo({ P, A, fac, lv, fx }) {
  const bx = P.box, bv = P.bev, tb = P.tube, TAU = Math.PI * 2, { x: SX, y: SY, top: TOP, r: SR } = SHAFT, gone = lv === 2;

  // ---------------------------------------------------------------- the shaft: a ring of concrete blocks, so that one really looks into it
  const n = 12, arc = (r0, r1, z, h, col, k = 0.985) => { for (let i = 0; i < n; i++) { const a0 = ((i + 0.5 - k / 2) / n) * TAU, a1 = ((i + 0.5 + k / 2) / n) * TAU, p = []; for (const a of [a0, a1]) for (const r of [r0, r1]) for (const zz of [z, z + h]) p.push([SX + Math.cos(a) * r, SY + Math.sin(a) * r, zz]); P.hull(p, typeof col === 'function' ? col(i) : col); } };
  tb([SX, SY, Z0], [SX, SY, Z0 + 5], 58, 56, CON_D, 12); // foundation
  arc(SR + 1, 48, Z0 + 5, 14, (i) => (i % 3 ? CON : CON_L)); arc(SR + 1, 41, Z0 + 19, 13, (i) => (i % 4 === 1 ? CON_D : CON)); // two steps
  arc(SR, 36, Z0 + 32, 8, (i) => (gone ? BURN : i % 2 ? HAZ : PAL.GUN), 1); // the rim, black and yellow
  arc(41, 43.5, Z0 + 27, 3, A, 1); // band in the team colour
  tb([SX, SY, Z0 + 5], [SX, SY, Z0 + 5.6], SR + 1, SR + 1, DARK, 14); // the floor of the shaft
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.26; P.at(SX, SY, a, 0, () => { bx(50, 0, 3, 7, Z0 + 5, 10, PAL.OLIVE_D); for (const z of [7, 10, 13]) bx(51.7, 0, 0.6, 6, Z0 + z, 1, PAL.STEEL); }); } // exhaust louvres
  // blast doors: two thick half plates, swung up on both sides, with hinges and hydraulic rams
  for (const s of [-1, 1]) {
    const lo = 38, hi = 62, zl = TOP + 1, zh = TOP + 33, w = 21, plate = (d0, d1, y0, y1, k0, k1, col) => { const p = []; for (const k of [k0, k1]) for (const d of [d0, d1]) for (const y of [y0, y1]) p.push([SX + y, SY + s * (lo + (hi - lo) * k + d * 0.8), zl + (zh - zl) * k - d * 0.6]); P.hull(p, col); };
    plate(0, 7, -w, w, 0, 0.62, CON_L); plate(0, 7, -w * 0.78, w * 0.78, 0.62, 1, CON_L); // half of an octagon
    plate(-0.8, 0, -w * 0.86, w * 0.86, 0.06, 0.6, gone ? BURN : PAL.STEEL); plate(7, 7.8, -w * 0.9, w * 0.9, 0.08, 0.2, HAZ); plate(7, 7.8, -w * 0.7, w * 0.7, 0.66, 0.78, HAZ);
    plate(7, 8.2, -5, 5, 0.32, 0.54, A); // team plate on the outside
    for (const y of [-14, 14]) { tb([SX + y, SY + s * 34, TOP - 5], [SX + y, SY + s * 52, TOP + 14], 1.7, 1.2, PAL.STEEL, 8); bx(SX + y, SY + s * 38, 5, 7, TOP - 7, 8, PAL.GUN); }
  }
  if (!gone) drawMissile(P, SX, SY, Z0 + 6, 116, fac);
  for (const y of [-17, 17]) tb([SX, y, Z0 + 26], [SX, y * 0.62, Z0 + 26], 1.3, 1.3, PAL.STEEL, 6); // guide rollers

  // ---------------------------------------------------------------- service tower with a swing arm, behind the shaft
  const TX = -66, TY = 0, TH = 142, H = 9, at = (sx, sy, z) => [TX + sx * H, TY + sy * H, z];
  bv(TX, TY, 28, 28, Z0, 5, CON_D, 1);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) tb(at(sx, sy, Z0 + 5), at(sx, sy, TH), 1.5, 1.3, PAL.OLIVE_D, 6);
  for (let i = 0; i < 7; i++) { const z0 = Z0 + 5 + i * 19, z1 = z0 + 19; for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) { tb(at(...a, z1), at(...b, z1), 0.8, 0.8, PAL.OLIVE, 5); tb(at(...(i % 2 ? a : b), z0), at(...(i % 2 ? b : a), z1), 0.6, 0.6, PAL.STEEL, 5); } if (i % 2) bx(TX, TY, 19, 19, z1 - 1, 1.2, PAL.STEEL); }
  bv(TX, TY, 25, 25, TH, 2.4, PAL.GUN, 0.5); for (const s of [-1, 1]) { bx(TX, TY + s * 12, 25, 0.7, TH + 8, 0.8, HAZ); bx(TX + s * 12, TY, 0.7, 25, TH + 8, 0.8, HAZ); for (const q of [-1, 1]) bx(TX + s * 12, TY + q * 12, 0.9, 0.9, TH + 2, 7, HAZ); }
  bv(TX - 3, TY, 12, 14, TH + 2.4, 11, PAL.OLIVE_L, 0.8); tb([TX + 7, TY + 7, TH], [TX + 7, TY + 7, TH + 26], 0.6, 0.35, PAL.STEEL, 5); // winch house, lightning rod
  const reach = gone ? 30 : SX - TX - 11; // the arm: at the missile, or drawn back
  for (const [z, w] of [[98, 7], [70, 5]]) { for (const s of [-1, 1]) for (const q of [0, 7]) tb([TX + 9, TY + s * w / 2, z + q], [TX + 9 + reach, TY + s * w / 2, z + q], 0.8, 0.7, z > 90 ? PAL.OLIVE_L : PAL.STEEL, 5); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) tb([TX + 9 + (reach * i) / 6, TY + s * w / 2, z + (i % 2) * 7], [TX + 9 + (reach * (i + 1)) / 6, TY + s * w / 2, z + ((i + 1) % 2) * 7], 0.45, 0.45, PAL.STEEL, 4); bx(TX + 9 + reach / 2, TY, reach, w - 1, z, 0.8, PAL.GUN); }
  tb([TX + 9, TY - 5, Z0 + 5], [TX + 9, TY - 5, 98], 1.1, 1.1, PAL.RUST, 6); // fuel line up the tower
  fx.blink(TX + 7, TY + 7, TH + 28, '#ff3b2a', 0);

  // ---------------------------------------------------------------- launch bunker with sloped walls, roof hatch, antenna
  const X = 78, Y = -78;
  P.slab([X - 36, X + 36, Y - 34, Y + 34, Z0], [X - 27, X + 27, Y - 25, Y + 25, Z0 + 30], WALL); bv(X, Y, 58, 54, Z0 + 30, 5, CON_L, 1.4); bv(X, Y, 60, 56, Z0 + 32, 2, A, 0.4);
  for (const s of [-1, 1]) P.slab([X + s * 20 - 5, X + s * 20 + 5, Y + 25, Y + 38, Z0], [X + s * 20 - 5, X + s * 20 + 5, Y + 24, Y + 28, Z0 + 26], WALL_D); // buttresses
  bv(X, Y + 32, 19, 9, Z0, 23, CON_D, 0.8); bv(X, Y + 36.6, 13, 1.4, Z0, 19, PAL.STEEL, 0.4); bx(X, Y + 37.5, 13, 0.4, Z0 + 14, 2, HAZ); tb([X + 3, Y + 38, Z0 + 9], [X + 3, Y + 39, Z0 + 9], 1.8, 1.8, PAL.GUN, 8); // blast door with its wheel
  for (const s of [-1, 1]) { P.at(X + 31.5, Y + s * 13, 0, 0, () => { bx(0, 0, 3, 15, Z0 + 15, 6, CON_D); bx(1.6, 0, 0.6, 12, Z0 + 16.5, 3, GLASS); }); } // sight slits
  bv(X - 12, Y - 8, 14, 14, Z0 + 35, 6, PAL.OLIVE, 0.8); bv(X + 14, Y + 8, 10, 10, Z0 + 35, 3, PAL.STEEL, 0.6); fx.rotor(X - 12, Y - 8, Z0 + 42, 11, 9, 'cross');
  tb([X + 16, Y - 14, Z0 + 35], [X + 16, Y - 14, Z0 + 76], 0.9, 0.5, PAL.STEEL, 6); for (const z of [58, 66]) bx(X + 16, Y - 14, 12, 0.8, Z0 + z, 0.8, PAL.STEEL); fx.blink(X + 16, Y - 14, Z0 + 78, '#ff3b2a', 1.4);
  fx.flag(X - 24, Y + 22, Z0 + 66, 20, 11, 0.4, 0.8); tb([X - 24, Y + 22, Z0 + 35], [X - 24, Y + 22, Z0 + 68], 0.8, 0.6, PAL.STEEL, 6);
  // the trefoil on a yellow board, towards the front
  P.at(X, Y + 30, 0, 0, () => { bx(0, 0, 1, 1, Z0, 1, CON_D); });
  bv(98, 14, 2, 26, Z0 + 12, 24, HAZ, 0.4); for (const s of [-1, 1]) bx(97, 14 + s * 11, 1.6, 1.6, Z0, 14, PAL.STEEL);
  for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + (i / 3) * TAU, q = (r, d) => [14 + Math.cos(a + d) * r, Z0 + 24 + Math.sin(a + d) * r], pts = []; for (const [y, z] of [q(3, -0.5), q(3, 0.5), q(9, -0.5), q(9.6, 0), q(9, 0.5)]) for (const x of [99, 99.6]) pts.push([x, y, z]); P.hull(pts, PAL.BLACK); }
  tb([99, 14, Z0 + 24], [99.7, 14, Z0 + 24], 1.7, 1.7, PAL.BLACK, 10);

  // ---------------------------------------------------------------- fuel store: two tanks on saddles, pipes to the shaft, a pump
  for (const [y, c] of [[72, PAL.OLIVE_L], [96, WALL]]) {
    tb([-52, y, Z0 + 15], [26, y, Z0 + 15], 10, 10, c, 12); for (const [a, b] of [[-57, -52], [26, 31]]) tb([a, y, Z0 + 15], [b, y, Z0 + 15], a < -52 ? 6 : 10, a < -52 ? 10 : 6, c, 12);
    for (const x of [-38, -13, 12]) { bx(x, y, 5, 18, Z0, 7, CON_D); tb([x - 1, y, Z0 + 15], [x + 1, y, Z0 + 15], 10.4, 10.4, PAL.STEEL, 12); } bx(-13, y, 30, 4, Z0 + 25, 1, PAL.STEEL); tb([-25, y, Z0 + 24], [-25, y, Z0 + 29], 2.4, 2.4, PAL.RUST, 8);
  }
  tb([-26, 62, Z0 + 5], [-26, 46, Z0 + 5], 2, 2, PAL.RUST, 8); tb([-26, 46, Z0 + 5], [-14, 40, Z0 + 14], 2, 2, PAL.RUST, 8); tb([6, 62, Z0 + 5], [6, 48, Z0 + 12], 1.6, 1.6, PAL.STEEL, 8);
  bv(-46, 48, 18, 12, Z0, 12, PAL.OLIVE, 0.8); bx(-46, 48, 14, 8, Z0 + 12, 1.4, PAL.GUN); tb([-37, 48, Z0 + 5], [-26, 48, Z0 + 5], 1.6, 1.6, PAL.RUST, 6);
  // stores: crates, barrels, a cable drum, sandbags at the gate
  bv(-88, -70, 20, 14, Z0, 12, PAL.OLIVE_D, 0.6); bv(-88, -70, 16, 11, Z0 + 12, 9, PAL.WOOD, 0.5); bv(-66, -84, 14, 14, Z0, 11, PAL.WOOD_D, 0.5); bv(-104, -88, 12, 12, Z0, 9, PAL.OLIVE_L, 0.5);
  for (const [x, y, c] of [[-100, -46, PAL.RUST], [-92, -42, PAL.OLIVE], [-102, -36, PAL.STEEL]]) { tb([x, y, Z0], [x, y, Z0 + 12], 4.4, 4.4, c, 10); tb([x, y, Z0 + 5.5], [x, y, Z0 + 6.5], 4.7, 4.7, PAL.GUN, 10); }
  tb([-20, -98, Z0 + 9], [-20, -90, Z0 + 9], 5, 5, PAL.BLACK, 10); for (const y of [-99.5, -89.5]) tb([-20, y, Z0 + 9], [-20, y + 1.5, Z0 + 9], 9, 9, PAL.WOOD, 12);
  for (let i = 0; i < 6; i++) for (const z of [0, 1]) if (i + z < 6) bv(108, 34 + i * 9 + z * 4.5, 6, 8.4, Z0 + z * 4.4, 4.6, [PAL.BAG, PAL.BAG_D, PAL.BAG_L][(i + z) % 3], 1.6);

  // ---------------------------------------------------------------- floodlights and the fence
  for (const [x, y] of [[-108, 108], [108, 108], [-108, -110]]) { tb([x, y, Z0], [x, y, Z0 + 62], 1.4, 0.9, PAL.STEEL, 6); P.at(x, y, Math.atan2(-y, -x), Z0 + 58, () => { bx(1.5, 0, 2.4, 15, 0, 6, PAL.GUN); for (const s of [-1, 1]) bx(3, s * 3.6, 0.8, 5.6, 0.8, 4.4, '#efe6c4'); }); }
  const post = (x, y) => tb([x, y, Z0], [x, y, Z0 + 17], 0.8, 0.8, PAL.STEEL, 5), wire = (a, b) => { for (const z of [6, 11, 16]) tb([...a, Z0 + z], [...b, Z0 + z], 0.28, 0.28, PAL.GUN, 3); };
  const E = 118, line = (pts) => pts.forEach((p, i) => { post(...p); if (i) wire(pts[i - 1], p); });
  for (const s of [-1, 1]) line([-E, -79, -39, 0, 39, 79, E].map((x) => [x, s * E])); line([-E, -79, -39, 0, 39, 79, E].map((y) => [-E, y])); line([[E, -E], [E, -79], [E, -39]]); line([[E, 39], [E, 79], [E, E]]); // the gate lies towards the barracks
}
