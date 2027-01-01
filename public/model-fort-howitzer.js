// model-fort-howitzer.js - the guns of the artillery at research level 2 and 3, one of each per faction (Bene 23.12.2026).
// Pit, wheels, trails and crew stay those of the faction's own model; the barrel is another one, longer and a little thicker with every level,
// and it brings its own breech, recoil gear and fittings. Looks only. Field units; a point is given along the barrel (A).
import { PAL } from './model-parts.js';

const GRN = '#47543a', GRN_D = '#343e2b', GRN_L = '#5d6a48';                                  // Krasny Vektor
const PIPE = '#5c5f63', PIPE_D = '#43464a', RUST = '#7a4e33', TAPE = '#8d918c', GOLD = '#b9953f', GOLD_D = '#8c6f2c', CHROME = '#c4c9cc'; // La Familia
const WOOD = '#7a5c36', WOOD_D = '#5e452a', CLOTH = '#6e5f46', OLD = '#474d33', OLD_L = '#5a6140', BRONZE = '#8a6b3a', BRONZE_D = '#6b5230'; // Nunca Voltar

/** Helpers on the barrel line: T a round length from s0 to s1, o above the bore and y beside it; ring a collar; holes dots round the barrel. */
// SLIM: everything round the barrel line is drawn this much thinner than the numbers below say (Bene 01.01.2027: real proportions, the barrels were
// as thick as a man). Lengths and the muzzle stay where they were, so shots and flashes need no change.
const SLIM = 0.64;
function kit(A) {
  const P = (s, y = 0, o = 0) => { const a = A(s, o); return [a[0], y, a[2]]; };
  const T = (b, s0, s1, r0, r1, col, n = 10, y = 0, o = 0) => b.tube(P(s0, y * SLIM, o * SLIM), P(s1, y * SLIM, o * SLIM), r0 * SLIM, r1 * SLIM, col, Math.max(n, 8));
  const ring = (b, s, rad, col, len = 0.9, n = 12) => T(b, s, s + len, rad, rad, col, n);
  const round = (b, s, rad, col, n, len = 0.45, size = 0.35) => { for (let i = 0; i < n; i++) { const a = (i * 2 * Math.PI) / n, y = Math.sin(a) * rad, o = Math.cos(a) * rad; T(b, s, s + len, size, size, col, 5, y, o); } };
  return { P, T, ring, round };
}

/** A slotted muzzle brake: a fat drum with dark windows cut in both sides and the dark bore on top. */
function brake({ T }, b, s0, s1, rad, col, slots, bore) {
  T(b, s0, s1, rad, rad, col, 12);
  const step = (s1 - s0) / (slots + 0.5);
  for (let i = 0; i < slots; i++) for (const side of [-1, 1]) T(b, s0 + step * (i + 0.4), s0 + step * (i + 1), rad * 0.55, rad * 0.55, PAL.BLACK, 6, side * rad * 0.6);
  T(b, s1, s1 + 0.14, bore, bore, PAL.BLACK, 10);
}

/** Cylinders of the recoil gear along the barrel: the sleeve with its polished rod. */
function cylinder({ T }, b, y, o, s0, s1, s2, rad, col, rod = PAL.STEEL) {
  T(b, s0, s1, rad, rad, col, 8, y, o); T(b, s1, s2, rad * 0.55, rad * 0.55, rod, 8, y, o); T(b, s2, s2 + 0.8, rad * 0.8, rad * 0.8, col, 8, y, o);
}

// ---------- Terra Firma: modern western howitzers, olive ----------
function aegis2({ K, r, t, sh, BODY, BODY_D, BODY_L }) {
  const { T, ring, P } = K;
  T(r, -5.2, -0.2, 3.0, 3.0, PAL.GUN, 4); T(r, -6.0, -5.2, 1.8, 2.1, PAL.STEEL, 8);
  T(r, -0.2, 13, 2.3, 2.1, BODY, 10); T(r, 13, 33, 1.75, 1.5, BODY_L, 10);
  ring(r, 16, 1.95, sh.C, 2);
  brake(K, r, 33, 37.4, 2.35, PAL.GUN, 3, 1.15);
  for (const s of [-1, 1]) cylinder(K, t, s * 1.5, 2.9, -0.5, 10.5, 13.5, 0.95, BODY_D);
  cylinder(K, t, 0, -3.3, -1, 11, 13, 1.35, BODY_D);
  ring(t, 0.4, 2.95, BODY, 2); ring(t, 9.6, 2.6, BODY, 1.4);
  t.box(3.6, -5.4, 2.2, 2.6, 9.4, 3.4, PAL.BLACK); t.box(2.44, -5.4, 0.14, 2.0, 10.2, 1.8, '#5fae78'); // the fire-control screen beside the gun
  t.tube(P(6, -2.2, 2.4), P(6, -5.4, 0), 0.3, 0.3, PAL.BLACK, 5);
}
function aegis3({ K, r, t, sh, BODY, BODY_D, BODY_L }) {
  const { T, ring, round, P } = K;
  T(r, -4.6, 0.6, 3.6, 3.6, PAL.GUN, 8); T(r, -5.6, -4.6, 2.2, 2.7, PAL.STEEL, 10);
  T(r, 0.6, 16, 2.85, 2.55, BODY, 10); T(r, 16, 39.5, 2.1, 1.8, BODY_L, 10);
  T(r, 23.5, 25, 2.1, 3.05, BODY_D, 12); T(r, 25, 29, 3.05, 3.05, BODY_D, 12); T(r, 29, 30.5, 3.05, 1.95, BODY_D, 12); // the bore evacuator
  ring(r, 17.5, 2.35, sh.C, 2.4); ring(r, 26.2, 3.15, sh.C, 1.2);
  T(r, 39.5, 45.5, 2.85, 2.85, PAL.GUN, 12); for (let i = 0; i < 4; i++) round(r, 40.3 + i * 1.3, 2.75, PAL.BLACK, 10, 0.55, 0.36); // a pepperpot muzzle brake
  ring(r, 45.5, 3.0, PAL.STEEL, 0.5); T(r, 46, 46.14, 1.4, 1.4, PAL.BLACK, 10);
  for (const s of [-1, 1]) cylinder(K, t, s * 2.0, 3.5, -0.5, 12, 15.5, 1.15, BODY_D);
  cylinder(K, t, 0, -4.0, -1, 12.5, 15, 1.65, BODY_D);
  ring(t, 0.4, 3.6, BODY, 2.4); ring(t, 10.4, 3.1, BODY, 1.8);
  t.box(4.2, -6.2, 2.8, 3.2, 8.6, 4.4, PAL.BLACK); t.box(2.74, -6.2, 0.14, 2.6, 9.6, 2.4, '#5fae78');
  t.bev(-7.6, 0, 6.4, 4.2, 1.6, 1.0, PAL.STEEL, 0.2); for (const s of [-1, 1]) t.box(-7.6, s * 2.3, 6.4, 0.4, 2.6, 1.1, BODY_D); // the loading tray behind the breech
  t.shell([-10.4, 0, 3.2], [1, 0, 0], BODY_D, sh.C, 1.35, 9.4);
  t.tube(P(7, 0, 4.6), P(7, 0, 7.0), 0.4, 0.4, PAL.GUN, 6); t.box(P(7, 0, 7.6)[0], 0, 1.0, 3.6, P(7, 0, 7.6)[2] - 1.2, 2.4, PAL.STEEL); // muzzle-velocity radar
}

// ---------- Krasny Vektor: heavy eastern guns, dark olive green ----------
function krasny2({ K, r, t, sh }) {
  const { T, ring } = K;
  T(r, -5.2, -0.2, 3.3, 3.3, PAL.GUN, 8); T(r, -6.0, -5.2, 1.9, 2.3, PAL.STEEL, 10);
  T(r, -0.2, 13, 2.6, 2.35, GRN, 12); T(r, 13, 33.5, 1.95, 1.7, GRN_L, 12);
  T(r, 19, 20.4, 1.85, 2.6, GRN_D, 12); T(r, 20.4, 24.4, 2.6, 2.6, GRN_D, 12); T(r, 24.4, 25.8, 2.6, 1.8, GRN_D, 12);
  ring(r, 15, 2.15, sh.C, 2.2);
  brake(K, r, 33.5, 39, 2.75, PAL.STEEL, 2, 1.25); ring(r, 36, 2.95, PAL.GUN, 0.6);
  for (const s of [-1, 1]) cylinder(K, t, s * 1.7, 3.2, -1.5, 11.5, 14, 1.25, GRN_D);
  cylinder(K, t, 0, -3.7, -1, 12, 14, 1.55, GRN_D);
  ring(t, 0.4, 3.3, GRN, 2.2); ring(t, 9.6, 2.85, GRN, 1.6);
  for (const s of [-1, 1]) t.tube([-2.6, s * 5.0, 2.4], [1.8, s * 3.9, 9.6], 0.9, 0.9, GRN_D, 8); // equilibrators
}
function krasny3({ K, r, t, sh }) {
  const { T, ring, P } = K;
  T(r, -4.6, 1, 4.3, 4.3, PAL.GUN, 10); T(r, -5.4, -4.6, 2.6, 3.2, PAL.STEEL, 10); ring(r, -2.4, 4.55, PAL.STEEL, 0.8, 10); // a massive breech
  T(r, 1, 18, 3.55, 3.15, GRN, 14); T(r, 18, 39, 2.7, 2.4, GRN_L, 14);
  for (const [s, rad] of [[6, 3.75], [13, 3.55], [18, 3.4], [28, 2.85]]) ring(r, s, rad, PAL.STEEL, 1.1, 14);
  ring(r, 20.6, 2.95, sh.C, 2.6, 14);
  T(r, 39, 40.2, 2.4, 3.15, PAL.GUN, 14); T(r, 40.2, 43, 3.15, 3.15, PAL.GUN, 14); T(r, 43, 43.14, 2.0, 2.0, PAL.BLACK, 14); // the swelled muzzle of a siege gun
  for (const s of [-1, 1]) cylinder(K, t, s * 2.4, 4.1, -2, 13, 16, 1.55, GRN_D);
  cylinder(K, t, 0, -4.8, -1, 13.5, 16, 1.9, GRN_D);
  ring(t, 0.4, 4.45, GRN, 2.6); ring(t, 10.4, 3.85, GRN, 2);
  for (const s of [-1, 1]) t.tube([-3.4, s * 5.6, 2.4], [2.2, s * 4.6, 11.4], 1.35, 1.35, GRN_D, 8);
  // a loading crane with its chain and the next shell on the hook
  t.tube([-6, 6.6, 1.4], [-6, 6.6, 19], 0.75, 0.6, GRN_D, 8); t.tube([-6, 6.6, 19], [-11.4, 1.6, 17.4], 0.55, 0.45, GRN_D, 8); t.tube([-6, 6.6, 13], [-8.8, 4.0, 18.2], 0.3, 0.3, PAL.STEEL, 5);
  t.tube([-11.4, 1.6, 17.4], [-11.4, 1.6, 8.6], 0.16, 0.16, PAL.BLACK, 5); t.shell([-11.4, 1.6, 2.4], [0, 0, 1], GRN, sh.C, 1.5, 6.2);
}

// ---------- La Familia: welded together from pipes, gas bottles and truck parts ----------
function cartel2({ K, r, t, sh }) {
  const { T, ring, round } = K;
  T(r, -5.0, 0, 3.5, 3.5, TAPE, 12); T(r, -6.0, -5.0, 2.0, 3.1, RUST, 12); ring(r, -3.4, 3.7, GOLD_D, 0.8); // a cut gas bottle as the breech
  T(r, 0, 32.5, 2.55, 2.4, PIPE, 14);
  for (const s of [0.2, 9, 19, 29]) { ring(r, s, 3.05, RUST, 1.2); round(r, s - 0.2, 2.9, PAL.BRASS, 6, 1.6, 0.36); }
  ring(r, 13.4, 2.75, sh.C, 2.6);
  T(r, 32.5, 33.5, 2.4, 3.4, PIPE_D, 12); T(r, 33.5, 37, 3.4, 3.4, PIPE_D, 12); round(r, 34.2, 3.3, PAL.BLACK, 9, 1.6, 0.55); ring(r, 37, 3.6, CHROME, 0.5); T(r, 37.5, 37.64, 1.8, 1.8, PAL.BLACK, 10); // a lorry silencer as muzzle brake
  for (const s of [-1, 1]) cylinder(K, t, s * 3.9, 0.6, -2, 9, 14.5, 1.2, RUST, CHROME); // the rams of a tipper truck
  ring(t, 0.4, 3.35, PIPE_D, 2); ring(t, 10.2, 3.1, PIPE_D, 1.6);
}
function cartel3({ K, r, t, sh }) {
  const { T, ring, round, P } = K;
  T(r, -4.4, 1, 4.4, 4.4, PIPE_D, 14); T(r, -5.4, -4.4, 2.4, 3.8, RUST, 14); for (const s of [-3.4, -0.8]) ring(r, s, 4.65, GOLD, 0.8, 14); // a whole propane tank as the breech
  T(r, 1, 21, 3.35, 3.1, PIPE, 14); T(r, 21, 40, 2.75, 2.6, PIPE, 14); // drill pipe from an oil field
  for (const s of [1, 10.5, 20.4, 30, 38]) { const rad = s < 21 ? 3.85 : 3.25; ring(r, s, rad, RUST, 1.3, 14); round(r, s - 0.2, rad - 0.1, PAL.BRASS, 8, 1.7, 0.4); }
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + Math.PI / 4, y = Math.sin(a), o = Math.cos(a); T(r, 2, 21, 0.35, 0.35, RUST, 5, y * 3.75, o * 3.75); T(r, 21, 38, 0.35, 0.35, RUST, 5, y * 3.15, o * 3.15); } // stiffening rods
  ring(r, 14, 3.55, sh.C, 3, 14); ring(r, 33, 2.95, sh.C, 1.4, 14);
  T(r, 40, 41.2, 2.6, 3.9, GOLD, 14); T(r, 41.2, 44.4, 3.9, 3.9, GOLD, 14); ring(r, 42.4, 4.1, GOLD_D, 0.8, 14); T(r, 44.4, 44.54, 2.2, 2.2, PAL.BLACK, 12); // the gold-plated muzzle
  for (const s of [-1, 1]) cylinder(K, t, s * 4.9, 0.8, -2.5, 10, 17, 1.6, RUST, CHROME);
  cylinder(K, t, 0, -4.9, -1, 11, 15, 1.6, PIPE_D, CHROME);
  ring(t, 0.4, 4.6, PIPE_D, 2.4); ring(t, 10.6, 3.85, PIPE_D, 2);
  for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) { const k = i / 8; t.disc(-4 + k * 6.4, s * (7.4 - k * 1.8), 2.2 + k * 8.6, 0.5, 0.55, TAPE, 6); } } // a chain to hold it down
  t.shell([-12.6, 9.6, 0.5], [0, 0, 1], GOLD, sh.C, 1.6, 8.2);
  void P;
}

// ---------- Nunca Voltar: an old field gun, then a bronze giant salvaged from a fort ----------
function freedom2({ K, r, t, sh }) {
  const { T, ring } = K;
  T(r, -4.8, -0.2, 2.9, 2.9, PAL.GUN, 12); T(r, -5.8, -4.8, 1.1, 2.1, PAL.BRASS, 12);
  T(r, -0.2, 12, 2.4, 2.1, OLD, 12); T(r, 12, 31, 1.7, 1.4, OLD_L, 12);
  for (const s of [0, 11.4, 21, 29]) ring(r, s, s < 12 ? 2.65 : 1.95, PAL.BRASS, 1);
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; T(r, 2.4, 9.6, 0.55, 0.55, i % 2 ? WOOD : WOOD_D, 5, Math.sin(a) * 2.35, Math.cos(a) * 2.35); } // wooden staves lashed round the chamber
  for (const s of [3.2, 8.2]) ring(r, s, 3.0, CLOTH, 0.9);
  ring(r, 14, 2.05, sh.C, 2.2);
  T(r, 31, 32.2, 1.4, 2.1, PAL.BRASS, 12); T(r, 32.2, 34, 2.1, 2.1, PAL.BRASS, 12); T(r, 34, 34.14, 1.05, 1.05, PAL.BLACK, 10);
  cylinder(K, t, 0, -3.3, -1, 10, 12.5, 1.3, PAL.BRASS);
  for (let i = 0; i < 4; i++) t.box(-1.6 + i * 0.2, 0, 7.6 - i * 1.3, 6.6, 2.6 + i * 0.42, 0.4, i % 2 ? PAL.GUN : PAL.STEEL); // leaf springs of a lorry
  ring(t, 0.4, 3.0, WOOD_D, 1.8); ring(t, 9.6, 2.5, WOOD_D, 1.4);
}
function freedom3({ K, r, t, sh }) {
  const { T, ring } = K;
  T(r, -5.8, -4.4, 1.2, 1.2, BRONZE_D, 10); T(r, -4.4, -3.4, 2.4, 3.9, BRONZE, 14); // the knob and the rounded end of an old cannon
  T(r, -3.4, 8, 4.0, 3.7, BRONZE, 14); T(r, 8, 22, 3.3, 2.9, BRONZE, 14); T(r, 22, 39, 2.75, 2.3, BRONZE, 14);
  for (const [s, rad] of [[-3, 4.35], [7.2, 4.05], [21.4, 3.3], [37.6, 2.7]]) { ring(r, s, rad, BRONZE_D, 1.1, 14); ring(r, s + 1.5, rad - 0.25, BRONZE_D, 0.4, 14); }
  ring(r, 24.6, 3.0, sh.C, 2.6, 14);
  T(r, 39, 41, 2.3, 3.3, BRONZE, 14); T(r, 41, 42.6, 3.3, 3.0, BRONZE_D, 14); T(r, 42.6, 42.74, 2.0, 2.0, PAL.BLACK, 12); // the flared mouth
  for (const s of [-1, 1]) {
    t.tube([-9, s * 5.4, 1.2], [3.4, s * 4.6, 10.4], 1.2, 1.2, WOOD, 4); t.tube([3.4, s * 4.6, 10.4], [7.6, s * 4.8, 1.2], 1.2, 1.2, WOOD_D, 4); // beams that carry the weight
    for (const [x, z] of [[-4.6, 4.5], [0, 7.9]]) t.tube([x, s * 4.0, z], [x, s * 6.2, z], 0.4, 0.4, PAL.GUN, 6);
    for (let i = 0; i < 8; i++) t.disc(-8 + i * 1.3, s * 6.4, 1.6 + i * 0.95, 0.5, 0.55, PAL.STEEL, 6); // chain
  }
  cylinder(K, t, 0, -4.8, -1, 11, 13.5, 1.6, BRONZE_D);
  ring(t, 0.4, 4.4, WOOD_D, 2.4); ring(t, 10.4, 3.7, WOOD_D, 2); ring(t, 0.9, 4.55, CLOTH, 0.8);
  for (const [x, y] of [[-13, 9], [-10.8, 10.4], [-11.8, 9.6]]) t.disc(x, y, 0.5, 2.6, 1.5, PAL.GUN, 10, 0.9); // round shot
}

const GUNS = { aegis: [aegis2, aegis3], krasny: [krasny2, krasny3], cartel: [cartel2, cartel3], freedom: [freedom2, freedom3] };

/** Draws the gun of level lv (2 or 3): r = the recoiling barrel's parts, t = those of the mount that turns, A = the barrel line. */
export function howitzerUp(fac, lv, o) {
  GUNS[fac][Math.min(lv, 3) - 2]({ ...o, K: kit(o.A) });
}

/** The round the loader holds grows with the gun. */
export const shellScale = (lv) => 1 + 0.22 * (Math.min(lv, 3) - 1);
