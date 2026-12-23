// model-halcon.js - the "Halcón" (Tier III, Drogenkartell), after Ben's picture of an H145M: a camouflaged light utility helicopter with a rounded glazed
// nose, chin windows, a deep cabin with big side windows and sliding doors, a wide engine deck with two intakes and exhausts, clamshell doors at the cabin
// rear, a slim tail boom with a horizontal stabiliser (end plates) and a swept fin with a ducted tail rotor (fenestron), skids on cross tubes, a sensor ball
// under the nose, stub wings with a gun pod and a rocket pod each, a four-blade main rotor with hub cuffs. Bribed army machine, no national markings.
// Same return value as model-vostok.js: { rg, tr, gun, pose }. Units are field units (x forward, y sideways, z height); flying height as the Cobra.
import * as THREE from 'three';
import { buildCockpit } from './model-cockpit.js';
import { parts, PAL, sand } from './model-parts.js';
import * as KIT from './model-kit.js';

const Z = 26;
const GLASS = '#1b323f', GLASS_L = '#2d4a58', HULL = sand('#59613f', 0.45), HULL_L = sand('#6b7450', 0.45), HULL_D = sand('#444b30', 0.45), TAN = '#8d7f58', TAN_D = '#74683f';
const DARK = '#26291f', GREY = '#7d8074', STEEL = '#5b6064', LAMP = '#ffe2a0', RUST = '#5d4a2e', WIRE = '#1a1b17', PANEL = sand('#4f5736', 0.45);
const SOOT = '#14130f', NAV_R = '#e03a2a', NAV_G = '#3fc86a', BRASS = '#d0a548', PAINT = '#d8d2b4';
const RX = 0.6, RZ = 11.6, R = 19; // mast x, hub height, rotor radius
const GX = 12.8, GZ = 1.1; // pivot of the chin gun
const FX = -23.4, FZ = 10.2, FR = 3.3; // fenestron centre and radius

export function buildHalcon({ g, mat, S, sh }) {
  const A = sh.C, K = PAL.BLACK, M = PAL.STEEL, G = PAL.GUN;
  const P = parts(S);
  const sec = (x, hw, zb, zt) => { const h = zt - zb; return [[x, -hw * 0.6, zb], [x, hw * 0.6, zb], [x, -hw, zb + 0.28 * h], [x, hw, zb + 0.28 * h], [x, -hw, zb + 0.7 * h], [x, hw, zb + 0.7 * h], [x, -hw * 0.7, zt], [x, hw * 0.7, zt]]; };
  const loft = (st, col) => { for (let i = 0; i < st.length - 1; i++) P.hull([...sec(...st[i]), ...sec(...st[i + 1])], col); };
  /** a thin patch laid on the side skin at half width hw: a polygon [[x, z], ...] pushed out by 0.06 */
  const patch = (s, hw, pts, col) => P.hull(pts.flatMap(([x, z]) => [[x, s * hw, z], [x, s * (hw + 0.07), z]]), col);

  P.at(0, 0, 0, Z, () => {
    // ---- fuselage: nose, cabin, then the boom ----
    loft([[9.6, 2.8, 1.0, 8.2], [6, 3.1, 1.0, 8.8], [1.5, 3.2, 1.1, 9.0], [-3, 3.15, 1.3, 8.9], [-7, 2.85, 1.9, 8.4], [-9.6, 2.3, 2.9, 7.8]], HULL);
    loft([[-9.6, 2.3, 2.9, 7.8], [-12.4, 1.5, 3.8, 7.2], [-17, 1.05, 4.4, 6.7], [-21, 0.85, 4.5, 6.5], [-25, 0.7, 4.5, 6.4]], HULL);
    P.hull([[12, -1.1, 1.0], [12, 1.1, 1.0], [-6, -1.4, 1.2], [-6, 1.4, 1.2], [11, -1.0, 1.35], [11, 1.0, 1.35], [-6, -1.2, 1.55], [-6, 1.2, 1.55]], DARK); // belly panel
    // ---- engine deck: a wide hump with two intakes, a gearbox fairing and the exhausts ----
    P.hull([[5, -2.4, 8.7], [5, 2.4, 8.7], [-9, -2.0, 8.2], [-9, 2.0, 8.2], [4.2, -2.0, 10.9], [4.2, 2.0, 10.9], [-8, -1.5, 10.0], [-8, 1.5, 10.0]], HULL_L);
    P.hull([[3, -1.5, 10.4], [3, 1.5, 10.4], [-3.4, -1.4, 10.6], [-3.4, 1.4, 10.6], [2.4, -1.2, 12.0], [2.4, 1.2, 12.0], [-3, -1.1, 12.2], [-3, 1.1, 12.2]], HULL); // gearbox fairing
    for (const s of [-1, 1]) {
      P.tube([4.6, s * 1.6, 10.1], [3.7, s * 1.6, 10.1], 1.25, 1.25, DARK, 10); P.tube([4.7, s * 1.6, 10.1], [4.8, s * 1.6, 10.1], 1.0, 1.0, K, 10); // intake with a grille
      P.tube([-8, s * 1.5, 9.6], [-10.6, s * 1.5, 10.0], 0.95, 0.7, M, 8); P.tube([-10.6, s * 1.5, 10.0], [-11.2, s * 1.5, 10.0], 0.8, 0.8, K, 8); // exhaust
      for (const x of [2, -1.4, -4.8]) P.box(x, s * 2.1, 0.5, 1.6, 10.1, 0.12, DARK); // louvres
    }
    // ---- glazing: windscreen, roof windows, chin windows, big cabin windows ----
    // the nose: a hull below, the whole upper nose is one big windscreen of glass (no hull behind it), slim posts at the edges and in the middle
    const NS = [[14.2, 0.3, 2.5, 3.5], [13.6, 0.85, 1.9, 4.4], [12.8, 1.4, 1.5, 5.3], [11.6, 2.1, 1.15, 6.6], [9.6, 2.8, 1.0, 8.2]];
    const lo = (x, hw, zb, zt) => { const h = zt - zb; return [[x, -hw * 0.6, zb], [x, hw * 0.6, zb], [x, -hw, zb + 0.28 * h], [x, hw, zb + 0.28 * h], [x, -hw, zb + 0.5 * h], [x, hw, zb + 0.5 * h]]; };
    const up = (x, hw, zb, zt) => { const h = zt - zb; return [[x, -hw, zb + 0.5 * h], [x, hw, zb + 0.5 * h], [x, -hw, zb + 0.7 * h], [x, hw, zb + 0.7 * h], [x, -hw * 0.7, zt], [x, hw * 0.7, zt]]; };
    for (let i = 0; i < NS.length - 1; i++) { P.hull([...lo(...NS[i]), ...lo(...NS[i + 1])], HULL); P.hull([...up(...NS[i]), ...up(...NS[i + 1])], GLASS); }
    for (let i = 0; i < NS.length - 1; i++) for (const s of [-1, 1]) { // the posts: one at each edge of the glass, one over the middle
      const a = NS[i], b = NS[i + 1], za = a[2] + 0.7 * (a[3] - a[2]), zb = b[2] + 0.7 * (b[3] - b[2]);
      P.tube([a[0], s * a[1] * 1.01, za], [b[0], s * b[1] * 1.01, zb], 0.17, 0.17, HULL_D, 5);
      P.tube([a[0], s * a[1] * 0.7, a[3] + 0.05], [b[0], s * b[1] * 0.7, b[3] + 0.05], 0.15, 0.15, HULL_D, 5);
    }
    P.tube([13.8, 0, 3.55], [9.6, 0, 8.3], 0.16, 0.16, HULL_D, 5); // centre post
    P.tube([11.9, -1.7, 5.0], [11.9, 1.7, 5.0], 0.13, 0.13, HULL_D, 5); // one cross brace low in the glass
    for (const s of [-1, 1]) {
      patch(s, 2.85, [[9.2, 3.2], [8.2, 3.0], [8.0, 7.6], [9.4, 7.0]], GLASS); // cockpit side window
      patch(s, 3.17, [[6.4, 4.4], [2.0, 4.4], [2.0, 7.4], [6.4, 7.4]], GLASS_L); // cabin window front
      patch(s, 3.2, [[-1.0, 4.5], [-5.2, 4.6], [-5.2, 7.3], [-1.0, 7.4]], GLASS_L); // cabin window rear (sliding door)
      for (const x of [6.4, 2.0, -1.0, -5.2]) patch(s, 3.2, [[x - 0.2, 4.3], [x + 0.2, 4.3], [x + 0.2, 7.5], [x - 0.2, 7.5]], HULL_D); // window frames
      patch(s, 3.2, [[6.6, 1.6], [6.6, 8.0], [6.8, 8.0], [6.8, 1.6]], HULL_D); // cockpit door line
      patch(s, 3.18, [[-5.8, 2.2], [-5.8, 8.2], [-6.0, 8.2], [-6.0, 2.2]], HULL_D); // end of the sliding door
      P.tube([-5.0, s * 3.38, 8.0], [3.4, s * 3.38, 8.0], 0.18, 0.18, STEEL, 4); // the door rail
      P.tube([5.0, s * 3.3, 5.2], [5.0, s * 3.55, 5.2], 0.16, 0.16, STEEL, 4); P.tube([-0.6, s * 3.3, 5.2], [-0.6, s * 3.6, 5.2], 0.18, 0.18, STEEL, 4); // door handles
      P.bev(0.8, s * 3.2, 3.2, 0.7, 2.2, 0.6, DARK, 0.2); // a step under the doors
      P.box(2.2, s * 3.25, 4.2, 0.3, 0.9, 1.0, A); // the colour of the side
      // camouflage: tan and dark blotches on the skin
      patch(s, 3.19, [[7.6, 7.0], [5.2, 8.4], [3.4, 8.6], [4.4, 7.8]], TAN);
      patch(s, 3.2, [[0.4, 2.6], [-3.4, 2.4], [-4.4, 4.0], [-1.2, 4.0]], TAN_D);
      patch(s, 3.2, [[-1.4, 7.4], [-6.0, 7.6], [-6.8, 8.4], [-1.8, 8.6]], HULL_D);
      patch(s, 1.0, [[-13, 4.6], [-17.8, 4.8], [-18.4, 6.4], [-13.6, 6.3]], TAN);
      patch(s, 0.9, [[-19.4, 5.0], [-24, 5.0], [-23.2, 6.2], [-19.4, 6.0]], TAN_D);
      patch(s, 2.25, [[-8.4, 3.4], [-10.8, 4.4], [-10.4, 6.6], [-8.2, 7.0]], TAN);
      P.bev(-5.6, s * 3.1, 3.6, 0.6, 2.8, 0.9, RUST, 0.25); // worn sill
      P.box(-3.2, s * 3.2, 0.3, 0.2, 7.4, 1.0, PANEL); P.box(8.2, s * 2.9, 0.3, 0.2, 8.4, 0.8, PANEL); // service panels
    }
    // clamshell doors at the rear of the cabin
    P.hull([[-8.4, -2.0, 3.0], [-8.4, 2.0, 3.0], [-10.6, -1.6, 3.4], [-10.6, 1.6, 3.4], [-8.2, -2.1, 7.6], [-8.2, 2.1, 7.6], [-10.4, -1.3, 7.2], [-10.4, 1.3, 7.2]], HULL_D);
    P.box(-10.7, 0, 0.3, 0.2, 3.2, 3.6, DARK); P.box(-10.7, -0.7, 0.2, 0.2, 3.2, 3.6, STEEL);
    // ---- tail: slim boom, horizontal stabiliser with end plates, a swept fin carrying the fenestron ----
    P.hull([[-16.4, -2.8, 5.4], [-16.4, 2.8, 5.4], [-19.2, -2.8, 5.4], [-19.2, 2.8, 5.4], [-16.4, -2.8, 5.75], [-16.4, 2.8, 5.75], [-19.2, -2.8, 5.75], [-19.2, 2.8, 5.75]], HULL_D); // stabiliser
    for (const s of [-1, 1]) { P.hull([[-16.4, s * 2.7, 4.2], [-19.2, s * 2.7, 4.2], [-16.6, s * 2.9, 7.3], [-19.0, s * 2.9, 7.3]], HULL_D); P.box(-17.8, s * 2.93, 1.2, 0.12, 6.0, 0.7, A); } // end plates with a stripe
    // fin: leading wedge, rear trail and bottom, with the ring cut out between
    P.hull([[-17, -0.35, 6.2], [-17, 0.35, 6.2], [-20.2, -0.3, 12.6], [-20.2, 0.3, 12.6], [-21.4, -0.3, 6.2], [-21.4, 0.3, 6.2], [-21.6, -0.3, 11.2], [-21.6, 0.3, 11.2]], HULL); // leading edge of the fin
    P.hull([[-20.4, -0.3, 12.2], [-20.4, 0.3, 12.2], [-27.0, -0.3, 13.8], [-27.0, 0.3, 13.8], [-20.4, -0.3, 13.8], [-20.4, 0.3, 13.8], [-26.6, -0.3, 14.6], [-26.6, 0.3, 14.6]], HULL); // fin top
    P.hull([[-26.4, -0.3, 6.4], [-26.4, 0.3, 6.4], [-27.0, -0.3, 13.2], [-27.0, 0.3, 13.2], [-25.2, -0.3, 6.4], [-25.2, 0.3, 6.4], [-25.4, -0.3, 13.2], [-25.4, 0.3, 13.2]], HULL_D); // trailing edge
    P.hull([[-19, -0.3, 4.4], [-19, 0.3, 4.4], [-26.6, -0.3, 4.6], [-26.6, 0.3, 4.6], [-19, -0.3, 6.5], [-19, 0.3, 6.5], [-26.4, -0.3, 6.5], [-26.4, 0.3, 6.5]], HULL); // boom end
    P.hull([[-27.0, -0.35, 14.6], [-27.0, 0.35, 14.6], [-27.4, -0.3, 13.0], [-27.4, 0.3, 13.0], [-26.4, -0.3, 14.6], [-26.4, 0.3, 14.6]], A); // fin tip in the side colour
    for (let k = 0; k < 14; k++) { // the duct ring, hollow, a ring of flat segments
      const a0 = (k * 2 * Math.PI) / 14, a1 = ((k + 1) * 2 * Math.PI) / 14;
      P.tube([FX + Math.cos(a0) * FR, -0.55, FZ + Math.sin(a0) * FR], [FX + Math.cos(a1) * FR, -0.55, FZ + Math.sin(a1) * FR], 0.34, 0.34, DARK, 5);
      P.tube([FX + Math.cos(a0) * FR, 0.55, FZ + Math.sin(a0) * FR], [FX + Math.cos(a1) * FR, 0.55, FZ + Math.sin(a1) * FR], 0.34, 0.34, DARK, 5);
      P.tube([FX + Math.cos(a0) * FR, -0.55, FZ + Math.sin(a0) * FR], [FX + Math.cos(a0) * FR, 0.55, FZ + Math.sin(a0) * FR], 0.3, 0.3, HULL_D, 5);
    }
    for (let k = 0; k < 5; k++) { const a = Math.PI + k * 0.7 - 1.4; P.tube([FX + 0.3, 0, FZ], [FX + Math.cos(a) * FR, 0, FZ + Math.sin(a) * FR], 0.12, 0.12, STEEL, 4); } // stators
    P.tube([FX, -0.2, FZ], [FX, 0.2, FZ], 1.0, 1.0, DARK, 8);
    // ---- skids: two long tubes on two cross tubes, with the step and the toe ----
    for (const s of [-1, 1]) {
      P.tube([9.4, s * 4.0, -1.8], [-9.2, s * 4.0, -1.8], 0.42, 0.42, DARK, 6); P.tube([9.4, s * 4.0, -1.8], [11.2, s * 4.0, -0.7], 0.42, 0.3, DARK, 6);
      P.tube([-9.2, s * 4.0, -1.8], [-9.8, s * 4.0, -1.5], 0.42, 0.3, DARK, 6);
      for (const x of [4.6, -4.6]) P.tube([x, s * 4.0, -1.8], [x * 0.96, s * 2.5, 1.5], 0.34, 0.3, DARK, 5);
    }
    for (const x of [4.6, -4.6]) P.tube([x, -4.0, -1.5], [x, 4.0, -1.5], 0.3, 0.3, DARK, 5);
    // ---- nose: sensor ball under the chin, landing light, pitot, wire cutters, antennas, strobes ----
    P.disc(11.2, 0, 0.1, 1.9, 1.6, DARK, 10); P.disc(11.2, 0, 0.6, 1.4, 1.45, '#232a2c', 10); P.tube([11.2, -0.6, 1.2], [11.2, 0.6, 1.2], 0.5, 0.5, GLASS, 8);
    P.tube([13.2, 0, 2.6], [15.2, 0, 2.3], 0.16, 0.14, STEEL, 4); // pitot tube
    P.tube([9.2, 0, 8.3], [9.2, 0, 10.0], 0.16, 0.16, STEEL, 4); P.tube([9.2, 0, 10.0], [13.0, 0, 4.2], 0.08, 0.08, WIRE, 4); // wire cutter
    P.hull([[12.4, -0.8, 3.0], [12.4, 0.8, 3.0], [13.4, -0.5, 3.0], [13.4, 0.5, 3.0], [12.4, -0.7, 3.4], [12.4, 0.7, 3.4], [13.2, -0.4, 3.4], [13.2, 0.4, 3.4]], LAMP); // landing light
    P.tube([-9, 0, 10.2], [-9, 0, 11.4], 0.12, 0.12, STEEL, 4); P.tube([-9, 0, 11.4], [-20, 0, 6.6], 0.05, 0.05, WIRE, 4); // antenna with its wire along the boom
    P.tube([-5.6, 0, 8.6], [-5.6, 0, 9.4], 0.14, 0.14, STEEL, 4); P.bev(-5.6, 0, 1.2, 0.8, 9.4, 0.5, A, 0.1); // strobe
    P.bev(-1.8, 0, 1.2, 0.8, 0.95, 0.4, A, 0.1); // belly beacon
    P.bev(0.4, 0, 1.4, 1.2, 0.5, 0.8, DARK, 0.2); P.tube([0.4, 0, 0.5], [0.4, 0, -0.5], 0.2, 0.2, STEEL, 4); // cargo hook
    for (const s of [-1, 1]) { P.bev(3.6, s * 1.2, 2.2, 1.7, 1.6, 2.4, DARK, 0.4); P.bev(-1.4, s * 1.4, 2.2, 1.7, 1.6, 2.4, DARK, 0.4); P.bev(7.4, s * 1.0, 2.0, 1.5, 1.7, 2.2, DARK, 0.4); P.bev(-4.4, s * 1.4, 2.0, 1.6, 1.6, 2.2, DARK, 0.4); } // seats behind the glass
    // ---- stub wings with a gun pod and a rocket pod each ----
    for (const s of [-1, 1]) {
      P.hull([[2.2, s * 3.1, 5.2], [-2.2, s * 3.1, 5.2], [1.6, s * 9.4, 4.8], [-1.0, s * 9.4, 4.8], [2.2, s * 3.1, 5.7], [-2.2, s * 3.1, 5.7], [1.6, s * 9.4, 5.15], [-1.0, s * 9.4, 5.15]], HULL_D);
      P.tube([5.4, s * 6.2, 3.7], [-2.8, s * 6.2, 3.7], 0.8, 0.8, DARK, 8); P.tube([5.4, s * 6.2, 3.7], [6.4, s * 6.2, 3.7], 0.8, 0.3, GREY, 8); P.tube([6.4, s * 6.2, 3.7], [8.2, s * 6.2, 3.7], 0.2, 0.2, K, 5); // gun pod
      P.tube([4.8, s * 8.6, 3.9], [-2.4, s * 8.6, 3.9], 0.85, 0.85, HULL, 8); P.tube([4.8, s * 8.6, 3.9], [5.4, s * 8.6, 3.9], 0.85, 0.35, M, 8); // rocket pod
      for (const [dy, dz] of [[0.34, 0.34], [-0.34, 0.34], [0.34, -0.34], [-0.34, -0.34], [0, 0]]) P.tube([5.2, s * 8.6 + dy, 3.9 + dz], [5.5, s * 8.6 + dy, 3.9 + dz], 0.13, 0.13, K, 4);
      P.box(1, s * 6.2, 3.4, 0.5, 4.2, 1.0, STEEL); P.box(1, s * 8.6, 3.0, 0.5, 4.4, 0.8, STEEL); // pylons
    }
    // main rotor mast with swashplate and pitch links
    P.tube([RX, 0, 10.6], [RX, 0, 12.0], 0.55, 0.5, M, 8); P.tube([RX, 0, 11.0], [RX, 0, 11.4], 1.1, 1.1, DARK, 10);
    for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2 + 0.3; P.tube([RX + Math.cos(a) * 1.0, Math.sin(a) * 1.0, 11.3], [RX + Math.cos(a) * 1.35, Math.sin(a) * 1.35, 12.2], 0.07, 0.07, STEEL, 4); }
    // rivet line along the boom
    for (let x = -11; x > -24; x -= 1.7) { const w = 0.95 - 0.02 * (-11 - x), zz = 6.6 - 0.04 * (-11 - x); for (const s of [-1, 1]) P.tube([x, s * w, zz], [x, s * (w + 0.05), zz], 0.07, 0.07, DARK, 3); }
  });
  P.flush(g, mat);

  // ---- the fine layer (Bene 23.12.2026): rivets and panels, lights, the weapons' details, wear ----
  KIT.detail(g, mat, S, 0, 'hal-detail', sh, (p) => p.at(0, 0, 0, Z, () => {
    for (const s of [-1, 1]) {
      KIT.rivets(p, [6.2, s * 3.24, 3.4], [-6.6, s * 3.2, 3.4], 16, [0, s, 0], STEEL, 0.16);
      KIT.rivets(p, [6, s * 3.2, 4.0], [-5.4, s * 3.2, 4.0], 12, [0, s, 0], DARK, 0.13);
      KIT.rivets(p, [4, s * 2.3, 9.4], [-7.4, s * 1.9, 8.9], 12, [0, s, 0.4], DARK, 0.15);
      // engine cowling: louvred panel, latches, the soot behind the exhaust on the boom
      for (let i = 0; i < 6; i++) p.box(-5.6 - i * 0.5, s * 1.95, 0.22, 0.14, 9.0, 0.8, DARK);
      for (const x of [2.8, 0, -2.8]) p.box(x, s * 2.34, 0.55, 0.14, 9.25, 0.25, STEEL);
      for (let i = 0; i < 7; i++) p.hull([[-11.4 - i * 0.9, s * (1.55 - i * 0.075), 6.4 - i * 0.05], [-12.1 - i * 0.9, s * (1.5 - i * 0.075), 6.35 - i * 0.05], [-11.5 - i * 0.9, s * (1.45 - i * 0.075), 6.9 - i * 0.07], [-12.0 - i * 0.9, s * (1.42 - i * 0.075), 6.85 - i * 0.07]], SOOT);
      // fuel filler, hand holds, the foot steps up to the engine deck
      p.tube([-7.6, s * 2.7, 4.2], [-7.6, s * 2.92, 4.2], 0.65, 0.6, STEEL, 12); p.tube([-7.6, s * 2.9, 4.2], [-7.6, s * 3.0, 4.2], 0.35, 0.3, DARK, 10);
      KIT.rail(p, [1.4, s * 3.2, 8.0], [-0.6, s * 3.2, 8.0], [0, s * 0.6, 0], STEEL, 0.13);
      for (const z of [2.6, 4.2]) p.box(7.2, s * 3.12, 0.9, 0.35, z, 0.22, STEEL);
      // kill marks of the crew and a stencil stripe
      for (let i = 0; i < 4; i++) p.box(-3.4 - i * 0.45, s * 3.27, 0.14, 0.1, 5.0, 1.0, PAINT);
      p.tube([-5.2, s * 3.3, 5.1], [-3.0, s * 3.3, 5.9], 0.07, 0.07, PAINT, 4);
      KIT.chips(p, (u, v, d) => [u, s * (3.22 + d), v], -6, 6, 2.6, 3.8, 0, 14, [RUST, TAN_D, '#a89f86'], 4 + s, 0.8);
      KIT.chips(p, (u, v, d) => [u, s * (3.2 + d), v], -5.6, 6, 5.4, 6.8, 0, 7, [TAN_D, DARK], 8 + s, 1.0);
      // skids: abrasion shoes, a handling step, mud
      for (const x of [6.6, -6.6]) p.tube([x - 0.9, s * 4.0, -1.8], [x + 0.9, s * 4.0, -1.8], 0.52, 0.52, STEEL, 8);
      p.bev(1.6, s * 4.3, 4.4, 1.1, -1.55, 0.3, DARK, 0.08); for (const x of [0, 1.6, 3.2]) p.box(x, s * 4.3, 0.2, 0.9, -1.25, 0.1, STEEL);
      for (const x of [-8.2, 8.4]) p.bev(x, s * 4.0, 1.4, 1.1, -2.3, 0.45, '#6a5a3d', 0.15);
      // navigation lights: red to port, green to starboard, white at the tail
      p.tube([0.6, s * 9.4, 5.0], [0.6, s * 9.85, 5.0], 0.42, 0.22, s < 0 ? NAV_R : NAV_G, 8);
      p.hull([[1.7, s * 9.25, 3.9], [-1.2, s * 9.25, 3.9], [1.7, s * 9.55, 3.9], [-1.2, s * 9.55, 3.9], [1.2, s * 9.25, 6.3], [-0.8, s * 9.25, 6.3], [1.2, s * 9.55, 6.3], [-0.8, s * 9.55, 6.3]], HULL_D); // winglet
      // rocket pod: seven tubes in the open face, bands, warheads; gun pod: feed chute and belt
      for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; p.tube([5.35, s * 8.6 + Math.cos(a) * 0.55, 3.9 + Math.sin(a) * 0.55], [5.55, s * 8.6 + Math.cos(a) * 0.55, 3.9 + Math.sin(a) * 0.55], 0.23, 0.23, SOOT, 8); p.tube([5.55, s * 8.6 + Math.cos(a) * 0.55, 3.9 + Math.sin(a) * 0.55], [5.95, s * 8.6 + Math.cos(a) * 0.55, 3.9 + Math.sin(a) * 0.55], 0.16, 0.03, '#b23a2a', 7); }
      for (const x of [3.6, 1, -1.4]) { p.tube([x, s * 8.6, 3.9], [x + 0.3, s * 8.6, 3.9], 0.93, 0.93, DARK, 12); p.tube([x, s * 6.2, 3.7], [x + 0.3, s * 6.2, 3.7], 0.88, 0.88, STEEL, 12); }
      for (let i = 0; i < 9; i++) p.box(0.4, s * (3.4 + i * 0.27), 0.9, 0.2, 3.5 + Math.sin(i * 0.4) * 0.35, 0.2, BRASS);
      p.bev(0.4, s * 3.5, 1.6, 0.9, 2.9, 1.4, DARK, 0.2);
    }
    // nose: wiper, sensor ball lenses and yoke, the second pitot, a blade antenna, the tail skid
    p.tube([12.6, -0.5, 5.6], [11.0, -1.8, 7.0], 0.09, 0.09, DARK, 4);
    p.tube([12.45, -0.45, 1.1], [12.8, -0.45, 1.1], 0.52, 0.45, STEEL, 12); p.tube([12.78, -0.45, 1.1], [12.85, -0.45, 1.1], 0.34, 0.3, '#3a6c86', 10);
    p.tube([12.45, 0.65, 1.4], [12.75, 0.65, 1.4], 0.3, 0.26, DARK, 9); for (const s of [-1, 1]) p.tube([11.2, s * 1.55, 2.0], [11.2, s * 1.55, 0.9], 0.2, 0.2, STEEL, 6);
    p.tube([-25.4, 0, 4.6], [-27.2, 0, 2.8], 0.22, 0.16, STEEL, 5); p.tube([-27.2, 0, 2.8], [-28.2, 0, 3.1], 0.16, 0.1, STEEL, 5);
    p.tube([-27.3, 0, 7.2], [-27.75, 0, 7.2], 0.35, 0.2, '#fffbe4', 8);
    for (const x of [-12.6, -16.2]) p.hull([[x, -0.08, 6.9 + (x + 12) * 0.1], [x, 0.08, 6.9 + (x + 12) * 0.1], [x - 1.1, -0.08, 6.9 + (x + 12) * 0.1], [x - 1.1, 0.08, 6.9 + (x + 12) * 0.1], [x - 1.0, -0.05, 8.3 + (x + 12) * 0.1], [x - 1.0, 0.05, 8.3 + (x + 12) * 0.1], [x - 1.4, -0.05, 8.3 + (x + 12) * 0.1], [x - 1.4, 0.05, 8.3 + (x + 12) * 0.1]], DARK);
    // the cargo hoist over the right sliding door
    p.tube([2.0, 2.9, 8.3], [2.0, 4.6, 8.6], 0.22, 0.22, STEEL, 6); p.tube([1.2, 4.4, 8.6], [2.8, 4.4, 8.6], 0.55, 0.55, DARK, 10); p.tube([2.0, 4.6, 8.5], [2.0, 4.65, 6.4], 0.05, 0.05, WIRE, 4); p.tube([2.0, 4.65, 6.4], [2.0, 4.65, 5.9], 0.22, 0.16, STEEL, 6);
  }));

  // ---- chin gun beside the sensor ball: turns to its target (aimed by the game), barrel along +x ----
  const gun = new THREE.Group();
  gun.position.set(GX * S, (Z + GZ) * S, 0);
  g.add(gun);
  const q = parts(S);
  q.bev(0.2, 0, 2.4, 1.6, -0.9, 1.6, DARK, 0.3);
  q.tube([1.0, 0, 0], [5.8, 0, 0], 0.34, 0.3, K, 8); q.tube([5.8, 0, 0], [6.6, 0, 0], 0.55, 0.55, G, 6);
  q.tube([1.2, 0, -0.5], [4.0, 0, -0.5], 0.22, 0.22, STEEL, 5); // recoil sleeve
  q.flush(gun, mat);

  // ---- main rotor: hub with cuffs and four blades ----
  const rg = new THREE.Group();
  rg.position.set(RX * S, (Z + RZ) * S, 0);
  g.add(rg);
  const h = parts(S);
  h.disc(0, 0, -0.2, 1.1, 1.7, DARK, 10, 1.4);
  h.disc(0, 0, 0.8, 0.5, 1.1, M, 8);
  const chord = (r) => 1.7 - 0.45 * (r - 1.5) / (R - 1.5), zr = (r) => 0.3 - 0.8 * (Math.max(0, r - 1.5) / (R - 1.5)) ** 1.6, th = (r) => 0.32 - 0.1 * (r - 1.5) / (R - 1.5);
  const seg = (b, r0, r1, col) => { const pts = []; for (const r of [r0, r1]) for (const sg of [-1, 1]) for (const dz of [0, th(r)]) pts.push([r, (sg * chord(r)) / 2, zr(r) + dz]); b.hull(pts, col); };
  for (let i = 0; i < 4; i++) h.at(0, 0, (i * 2 * Math.PI) / 4, 0, (b) => {
    b.hull([[1.4, -0.7, -0.1], [1.4, 0.7, -0.1], [3.6, -0.55, 0], [3.6, 0.55, 0], [1.4, -0.6, 0.7], [1.4, 0.6, 0.7], [3.6, -0.45, 0.5], [3.6, 0.45, 0.5]], DARK); // cuff
    seg(b, 3.4, 6, M); seg(b, 6, 16.4, GREY); seg(b, 16.4, R - 1.4, HULL_D); seg(b, R - 1.4, R, A); // blade with a tip in the side colour
  });
  h.flush(rg, mat);
  // the hub's pitch links, dampers, blade bolts and the trim tabs
  KIT.detail(rg, mat, S, 0, 'hal-hub', sh, (p) => {
    p.disc(0, 0, 1.3, 0.45, 0.55, DARK, 10, 0.35);
    for (let i = 0; i < 4; i++) p.at(0, 0, (i * Math.PI) / 2, 0, (b) => {
      b.tube([1.1, 0.95, -0.5], [2.4, 0.75, 0.25], 0.13, 0.13, STEEL, 5); b.tube([1.2, -1.1, 0.25], [3.2, -0.65, 0.3], 0.24, 0.24, M, 7); b.tube([2.0, -0.95, 0.27], [2.6, -0.8, 0.28], 0.32, 0.32, DARK, 7);
      for (const x of [2.1, 2.9]) b.disc(x, 0, 0.6, 0.28, 0.22, STEEL, 7);
      b.box(13.5, -0.85, 2.2, 0.3, -0.12, 0.08, DARK);
    });
  });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ color: '#141414', transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }));
  disc.rotation.x = -Math.PI / 2; disc.scale.setScalar(R * S);
  rg.add(disc);

  // ---- fenestron blades: nine uneven blades in the duct, axle sideways ----
  const tr = new THREE.Group();
  tr.position.set(FX * S, (Z + FZ) * S, 0);
  g.add(tr);
  const t = parts(S);
  t.tube([0, -0.35, 0], [0, 0.35, 0], 0.6, 0.6, DARK, 8);
  for (let k = 0; k < 9; k++) {
    const a = (k * 2 * Math.PI) / 9 + (k % 3) * 0.05, ca = Math.cos(a), sa = Math.sin(a);
    const pts = []; for (const r of [0.5, FR - 0.35]) for (const c of [-1, 1]) for (const y of [-0.14, 0.14]) { const w = (r < 1.5 ? 0.22 : 0.36) * c; pts.push([r * ca - w * sa, y, r * sa + w * ca]); }
    t.hull(pts, G);
  }
  t.flush(tr, mat);

  const pose = (u = {}) => { gun.position.x = (GX - 0.8 * Math.min(1, u.rc || 0)) * S; };
  const { eye } = buildCockpit({ g, mat, S, sh, x: 7.3, y: 1.0, z: 6.3 }); // the pilot's eyes, right front seat
  eye.userData.solid = true; // the cabin skin is a closed solid around the seat: from the inside only its outer faces are drawn, so it does not hide the view
  return { rg, tr, gun, pose, eye };
}
