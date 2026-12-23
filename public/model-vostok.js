// model-vostok.js - the "Vostok-7" (Tier III, Krasny Vektor), after Bene's pictures of a Mi-24/Mi-35 "Hind" (Bene 23.12.2026: more detail): a deep
// rounded fuselage with the double-bubble tandem cockpit (gunner low in front, pilot raised behind), two engines side by side on the roof behind their
// mushroom-shaped dust filters with the exhausts turned out, drooping stub wings with two rocket pods and two missile tubes on each side, a thick tail
// boom with stabilisers, swept fin and three-blade tail rotor, five-blade main rotor, tricycle gear, sensor ball and guidance pod under the nose.
// Same return value as model-heli.js (the Cobra): { rg, tr, gun, pose }. Units are field units (x forward, y sideways, z height).
import * as THREE from 'three';
import { buildCockpit } from './model-cockpit.js';
import { parts, PAL } from './model-parts.js';

const Z = 26; // flying height (the same as the Cobra)
const GLASS = '#1a3340', GLINT = '#46677a', HULL = '#202328', HULL_L = '#363d45', HULL_D = '#121417', CAMO = '#2a2f35', GREY = '#3d4247', SEAM = '#444b54' /* black (Bene 23.12.2026) */;
const RX = -2.0, RZ = 12.6, R = 21; // main rotor: x of the mast, height of the hub, radius
const GX = 11.5, GZ = 1.0; // pivot of the chin gun

/** Builds the gunship into group g. Returns { rg } (main rotor, turned every frame), { tr } (tail rotor), { gun } and pose(u). */
export function buildVostok({ g, mat, S, sh }) {
  const A = sh.C, D = sh.D, K = PAL.BLACK, M = PAL.STEEL, G = PAL.GUN, SOOT = '#0c0c0d';
  const P = parts(S);
  // a rounded cross-section at x: flat belly, ten points round the flanks and the roof
  const RING = [[-0.55, 0], [0.55, 0], [-0.92, 0.17], [0.92, 0.17], [-1, 0.48], [1, 0.48], [-0.9, 0.79], [0.9, 0.79], [-0.52, 1], [0.52, 1]];
  const sec = (x, hw, zb, zt, cy = 0) => RING.map(([y, z]) => [x, cy + y * hw, zb + z * (zt - zb)]);
  const loft = (st, col, cy = 0) => { for (let i = 0; i < st.length - 1; i++) P.hull([...sec(...st[i], cy), ...sec(...st[i + 1], cy)], col); };
  const oval = (cx, rx, ry, z) => Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5; return [cx + Math.cos(a) * rx, Math.sin(a) * ry, z]; });
  // a glazed bubble: three rings stacked into a dome, a frame along its middle and an arch across it, a bright reflection
  const bubble = (cx, rx, ry, z0, z1) => {
    const zm = z0 + (z1 - z0) * 0.62;
    P.hull([...oval(cx, rx, ry, z0), ...oval(cx - 0.1, rx * 0.86, ry * 0.86, zm)], GLASS);
    P.hull([...oval(cx - 0.1, rx * 0.86, ry * 0.86, zm), ...oval(cx - 0.35, rx * 0.42, ry * 0.44, z1)], GLASS);
    const arch = [[cx + rx, z0], [cx - 0.1 + rx * 0.86, zm], [cx - 0.35 + rx * 0.42, z1], [cx - 0.35 - rx * 0.42, z1], [cx - 0.1 - rx * 0.86, zm], [cx - rx, z0]];
    for (let i = 0; i < arch.length - 1; i++) P.tube([arch[i][0], 0, arch[i][1]], [arch[i + 1][0], 0, arch[i + 1][1]], 0.13, 0.13, HULL_L, 5);
    for (const s of [-1, 1]) { P.tube([cx - 0.1, s * ry * 0.87, zm], [cx - 0.35, s * ry * 0.45, z1 + 0.02], 0.12, 0.12, HULL_L, 5); P.tube([cx, s * ry, z0 + 0.1], [cx - 0.1, s * ry * 0.87, zm], 0.12, 0.12, HULL_L, 5); P.tube([cx + rx * 0.62, s * ry * 0.8, z0 + 0.2], [cx + rx * 0.3, s * ry * 0.58, zm + 0.35], 0.09, 0.05, GLINT, 4); }
    for (let i = 0; i < 10; i++) { const a = oval(cx, rx, ry, z0 + 0.05)[i], b = oval(cx, rx, ry, z0 + 0.05)[(i + 1) % 10]; P.tube(a, b, 0.17, 0.17, HULL_D, 5); }
  };
  const rivets = (x0, x1, y, z0, z1, n, col = SEAM) => { for (let i = 0; i <= n; i++) P.box(x0 + ((x1 - x0) * i) / n, y, 0.16, 0.12, z0 + ((z1 - z0) * i) / n, 0.16, col); };
  const wheel = (x, y, z, r, w) => { P.tube([x, y - w / 2, z], [x, y + w / 2, z], r, r, K, 12); P.tube([x, y - w / 2 - 0.06, z], [x, y + w / 2 + 0.06, z], r * 0.52, r * 0.52, M, 9); P.tube([x, y - w / 2 - 0.12, z], [x, y + w / 2 + 0.12, z], r * 0.18, r * 0.18, HULL_D, 6); };

  P.at(0, 0, 0, Z, () => {
    // ---- fuselage: round nose, deep cabin, thick root of the tail boom ----
    loft([[14.0, 0.55, 2.6, 3.8], [12.5, 1.5, 1.9, 4.6], [9.5, 2.15, 1.5, 5.4], [5.0, 2.55, 1.4, 6.2], [0.0, 2.75, 1.4, 7.6], [-7.0, 2.6, 2.0, 8.2], [-12.0, 1.7, 3.2, 7.6]], HULL);
    loft([[-12.0, 1.7, 3.2, 7.6], [-21.0, 1.1, 4.1, 7.1], [-31.0, 0.65, 4.9, 7.4]], HULL);
    P.hull([[12.0, -0.9, 1.45], [12.0, 0.9, 1.45], [-7, -1.3, 1.6], [-7, 1.3, 1.6], [11.6, -0.7, 1.85], [11.6, 0.7, 1.85], [-7, -1.1, 2.1], [-7, 1.1, 2.1]], HULL_D); // belly armour
    for (const s of [-1, 1]) {
      // the troop door in two halves with their windows, three round-cornered cabin windows, access hatches
      P.box(2.0, s * 2.68, 2.9, 0.22, 2.2, 3.9, CAMO);
      P.box(2.0, s * 2.82, 2.7, 0.1, 4.05, 0.14, HULL_D); for (const x of [0.6, 3.4]) P.box(x, s * 2.82, 0.14, 0.1, 2.2, 3.9, SEAM);
      P.box(2.0, s * 2.82, 1.5, 0.14, 4.55, 1.15, HULL_D); P.box(2.0, s * 2.9, 1.2, 0.08, 4.72, 0.82, GLASS); P.box(2.3, s * 2.95, 0.3, 0.04, 5.2, 0.24, GLINT);
      P.box(1.0, s * 2.92, 0.55, 0.14, 3.55, 0.18, M);
      for (const x of [-1.2, -3.4, -5.6]) { P.box(x, s * (2.72 - (x < -4 ? 0.04 : 0)), 1.55, 0.2, 4.45, 1.35, HULL_D); P.box(x, s * 2.84, 1.2, 0.1, 4.65, 0.95, GLASS); P.box(x + 0.3, s * 2.9, 0.28, 0.04, 5.2, 0.28, GLINT); }
      P.box(2.0, s * 2.86, 8.4, 0.1, 6.55, 0.42, A); // the colour of the side
      rivets(8.6, -10.4, s * 2.58, 2.5, 2.9, 30); rivets(7.6, -8.6, s * 2.64, 6.1, 6.7, 26);
      for (const x of [6.4, 4.2, -7.2, -9.6]) P.box(x, s * (x > 5 ? 2.42 : x > 0 ? 2.56 : x > -8 ? 2.6 : 2.16), 0.12, 0.1, 2.9, x > 0 ? 2.9 : 3.8, SEAM);
      P.box(-8.4, s * 2.52, 1.7, 0.14, 3.1, 1.2, CAMO); P.box(-8.4, s * 2.62, 0.3, 0.08, 3.6, 0.2, M);
      P.box(4.6, s * 2.66, 1.8, 0.16, 2.3, 0.16, M); // boarding step
      // the fairings the main wheels fold into
      P.hull([[1.8, s * 2.4, 1.8], [-3.2, s * 2.4, 1.8], [0.8, s * 3.55, 2.3], [-2.4, s * 3.55, 2.3], [0.8, s * 3.45, 3.3], [-2.4, s * 3.45, 3.3], [1.8, s * 2.5, 3.9], [-3.2, s * 2.5, 3.9]], HULL_L);
    }
    P.box(0.8, 0, 7.4, 0.55, 8.15, 0.14, A); // spine accent behind the cockpit
    // ---- tandem cockpit: the gunner's bubble low in front, the pilot's raised behind ----
    for (const [x, z] of [[10.6, 3.9], [5.6, 4.9]]) { P.bev(x, 0, 1.2, 1.7, z, 1.0, A, 0.3); P.box(x + 0.5, 0, 0.3, 1.0, z + 0.35, 0.45, K); } // the two men
    bubble(10.5, 2.35, 1.55, 4.6, 7.2);
    bubble(5.5, 2.75, 1.85, 5.9, 9.2);
    P.hull([[8.6, -1.1, 4.8], [8.6, 1.1, 4.8], [7.6, -1.5, 5.4], [7.6, 1.5, 5.4], [8.4, -0.9, 6.0], [8.4, 0.9, 6.0], [7.6, -1.2, 6.6], [7.6, 1.2, 6.6]], HULL); // step between the bubbles
    P.hull([[3.0, -1.6, 6.2], [3.0, 1.6, 6.2], [-0.6, -1.9, 7.2], [-0.6, 1.9, 7.2], [2.9, -1.0, 8.6], [2.9, 1.0, 8.6], [-0.6, -1.0, 9.0], [-0.6, 1.0, 9.0]], HULL); // fairing behind the pilot
    P.tube([9.3, -0.9, 6.5], [9.9, -0.9, 8.0], 0.06, 0.04, M, 4); // wiper post
    // ---- nose: air data probe, sensor ball on the right, guidance pod on the left, gun mount ----
    P.tube([13.7, 0.5, 3.6], [17.4, 0.9, 3.7], 0.11, 0.07, M, 5); P.box(17.4, 0.9, 0.6, 0.14, 3.64, 0.14, K);
    P.tube([13.8, 0, 3.2], [14.35, 0, 3.2], 0.5, 0.28, HULL_D, 9);
    P.tube([12.0, -1.75, 1.9], [12.0, -1.75, 1.45], 0.55, 0.85, HULL_L, 10); P.tube([12.0, -1.75, 1.45], [12.0, -1.75, 0.65], 0.85, 0.8, HULL_D, 10); P.tube([12.0, -1.75, 0.65], [12.0, -1.75, 0.35], 0.8, 0.4, HULL_D, 10); // sensor ball
    P.tube([12.8, -1.75, 1.05], [12.95, -1.75, 1.05], 0.42, 0.42, GLASS, 9); P.box(13.0, -1.9, 0.04, 0.16, 1.15, 0.16, GLINT);
    P.bev(11.2, 1.85, 2.9, 1.1, 0.95, 1.15, HULL_L, 0.3); P.tube([12.65, 1.85, 1.5], [12.8, 1.85, 1.5], 0.42, 0.42, K, 9); P.tube([12.78, 1.85, 1.5], [12.86, 1.85, 1.5], 0.3, 0.3, GLASS, 9); // guidance pod
    P.hull([[9.0, -0.9, 0.9], [9.0, 0.9, 0.9], [12.6, -0.9, 0.9], [12.6, 0.9, 0.9], [9.3, -0.7, 1.8], [9.3, 0.7, 1.8], [12.3, -0.7, 1.8], [12.3, 0.7, 1.8]], HULL_D);
    // ---- two engines side by side on the roof: dust filter dome, ribbed cowling, exhaust turned outwards ----
    for (const s of [-1, 1]) {
      const cy = s * 1.5;
      P.tube([-0.2, cy, 9.25], [-9.0, cy, 9.25], 1.4, 1.25, HULL_L, 12);
      // the filter: a mushroom in front of the intake with a dark gap behind its cap
      P.tube([-0.2, cy, 9.25], [0.5, cy, 9.25], 1.0, 1.0, SOOT, 12);
      P.tube([0.5, cy, 9.25], [1.3, cy, 9.25], 1.42, 1.42, CAMO, 12); P.tube([1.3, cy, 9.25], [2.2, cy, 9.25], 1.42, 0.9, HULL_L, 12); P.tube([2.2, cy, 9.25], [2.7, cy, 9.25], 0.9, 0.22, HULL_L, 12);
      for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; P.tube([-0.2, cy + Math.cos(a) * 1.12, 9.25 + Math.sin(a) * 1.12], [0.6, cy + Math.cos(a) * 1.22, 9.25 + Math.sin(a) * 1.22], 0.09, 0.09, M, 4); }
      P.tube([-2.6, cy, 9.25], [-3.2, cy, 9.25], 1.47, 1.47, A, 12); // team ring round the engine
      for (const x of [-1.4, -4.6, -6.4, -8.2]) P.tube([x, cy, 9.25], [x - 0.18, cy, 9.25], 1.44, 1.44, SEAM, 12);
      P.box(-5.4, s * 2.86, 2.2, 0.12, 8.7, 0.9, CAMO); for (let i = 0; i < 5; i++) P.box(-6.2 + i * 0.4, s * 2.94, 0.14, 0.06, 8.85, 0.6, SOOT);
      // exhaust pipe bent out to the side, with its hot mouth
      P.tube([-8.6, cy, 9.25], [-10.2, s * 2.3, 9.3], 1.05, 0.95, M, 10); P.tube([-10.2, s * 2.3, 9.3], [-10.9, s * 3.5, 9.3], 0.95, 0.9, HULL_D, 10); P.tube([-10.9, s * 3.5, 9.3], [-11.05, s * 3.75, 9.3], 0.72, 0.72, SOOT, 10);
      P.box(-12.2, s * 2.0, 2.0, 0.16, 6.9, 0.5, SOOT); // soot on the boom behind it
    }
    // gearbox fairing with its cooler intake, mast, swashplate and links
    P.hull([[-8.8, -1.5, 9.4], [-8.8, 1.5, 9.4], [0.0, -1.2, 9.4], [0.0, 1.2, 9.4], [-6.4, -0.8, 11.4], [-6.4, 0.8, 11.4], [-0.8, -0.8, 11.4], [-0.8, 0.8, 11.4]], HULL_D);
    P.tube([0.7, 0, 10.55], [-0.3, 0, 10.55], 0.55, 0.62, HULL_L, 10); P.tube([0.75, 0, 10.55], [0.7, 0, 10.55], 0.4, 0.4, SOOT, 10);
    for (const s of [-1, 1]) P.box(-4.2, s * 1.05, 2.4, 0.14, 10.0, 0.7, CAMO);
    P.tube([RX, 0, 11.0], [RX, 0, RZ - 0.1], 0.6, 0.5, K, 9);
    P.tube([RX, 0, 11.45], [RX, 0, 11.75], 1.3, 1.3, M, 10); P.tube([RX, 0, 11.75], [RX, 0, 12.0], 0.9, 0.85, HULL_D, 10);
    for (let i = 0; i < 5; i++) { const a = (i * 2 * Math.PI) / 5 + 0.5; P.tube([RX + Math.cos(a) * 1.15, Math.sin(a) * 1.15, 11.7], [RX + Math.cos(a) * 1.2, Math.sin(a) * 1.2, RZ], 0.1, 0.1, M, 5); }
    // infrared jammer lamp on the root of the boom
    P.tube([-10.6, 0, 8.1], [-10.6, 0, 9.0], 0.5, 0.5, HULL_D, 10); P.tube([-10.6, 0, 9.0], [-10.6, 0, 10.0], 0.62, 0.62, '#4a2c22', 8); P.tube([-10.6, 0, 10.0], [-10.6, 0, 10.35], 0.62, 0.25, HULL_D, 8);
    // ---- drooping stub wings: two rocket pods under each, two missile tubes at the tip ----
    for (const s of [-1, 1]) {
      const w = (x, y, z) => [x, s * y, z];
      P.hull([w(2.4, 2.4, 5.1), w(-3.2, 2.4, 5.1), w(1.4, 10.4, 3.5), w(-2.0, 10.4, 3.5), w(2.4, 2.4, 5.8), w(-3.2, 2.4, 5.8), w(1.4, 10.4, 4.0), w(-2.0, 10.4, 4.0)], HULL_L);
      P.hull([w(-2.0, 2.8, 5.2), w(-3.35, 2.8, 5.2), w(-1.4, 10.0, 3.75), w(-2.3, 10.0, 3.75), w(-2.0, 2.8, 5.55), w(-1.4, 10.0, 3.95)], CAMO); // flap
      for (const y of [4.2, 6.6, 9.0]) P.box(-0.2, s * y, 3.6, 0.12, 5.74 - (y - 2.4) * 0.22, 0.14, SEAM);
      P.box(-0.3, s * 10.6, 3.4, 0.4, 3.35, 0.75, A); // wing tip
      for (const y of [5.0, 8.3]) { // a rocket pod: twenty tubes, on its pylon under the drooping wing
        const top = 5.1 - (y - 2.4) * 0.2;
        P.box(-0.1, s * y, 2.2, 0.42, 3.3, top - 3.3 + 0.2, HULL_D);
        P.tube([-3.0, s * y, 2.35], [4.2, s * y, 2.35], 1.18, 1.18, CAMO, 14);
        P.tube([4.2, s * y, 2.35], [4.55, s * y, 2.35], 1.25, 1.2, GREY, 14);
        P.tube([4.55, s * y, 2.35], [4.62, s * y, 2.35], 1.02, 1.02, HULL_D, 14);
        for (const [n, r] of [[1, 0], [6, 0.38], [10, 0.76]]) for (let i = 0; i < n; i++) { const a = (i * 2 * Math.PI) / n; P.tube([4.58, s * y + Math.cos(a) * r, 2.35 + Math.sin(a) * r], [4.7, s * y + Math.cos(a) * r, 2.35 + Math.sin(a) * r], 0.15, 0.15, SOOT, 6); }
        P.tube([-3.9, s * y, 2.35], [-3.0, s * y, 2.35], 0.65, 1.18, M, 14);
        for (const x of [-1.6, 2.6]) P.tube([x, s * y, 2.35], [x + 0.22, s * y, 2.35], 1.23, 1.23, GREY, 14);
        P.tube([1.0, s * y, 2.35], [1.6, s * y, 2.35], 1.25, 1.25, A, 14); // band in the team colour
      }
      // two guided missiles in their launch tubes, stacked at the tip
      P.box(-0.3, s * 10.95, 1.5, 0.3, 1.9, 1.7, HULL_D);
      for (const z of [2.75, 1.75]) {
        P.tube([-2.2, s * 11.35, z], [3.4, s * 11.35, z], 0.42, 0.42, GREY, 9);
        P.tube([3.4, s * 11.35, z], [3.65, s * 11.35, z], 0.48, 0.48, HULL_D, 9); P.tube([3.65, s * 11.35, z], [3.75, s * 11.35, z], 0.3, 0.18, SOOT, 9);
        P.tube([-2.45, s * 11.35, z], [-2.2, s * 11.35, z], 0.48, 0.48, HULL_D, 9);
        P.tube([0.4, s * 11.35, z], [0.65, s * 11.35, z], 0.45, 0.45, M, 9);
      }
    }
    // ---- tail: drive shaft cover, stabilisers, swept fin with a gearbox, small ventral fin, aerial, lamps, flare boxes ----
    P.hull([[-11.5, -0.35, 7.5], [-11.5, 0.35, 7.5], [-28, -0.25, 7.25], [-28, 0.25, 7.25], [-11.5, -0.22, 8.05], [-11.5, 0.22, 8.05], [-28, -0.16, 7.65], [-28, 0.16, 7.65]], HULL_L);
    for (let x = -13.5; x > -28; x -= 2.4) P.box(x, 0, 0.22, 0.7, 7.35, 0.62 + (x + 28) * 0.012, SEAM);
    for (const s of [-1, 1]) {
      rivets(-13, -29, s * 1.0, 4.9, 5.8, 20);
      P.box(-15.4, s * 1.5, 2.4, 0.3, 4.7, 1.2, HULL_L); for (let i = 0; i < 8; i++) P.box(-16.35 + (i % 4) * 0.62, s * 1.68, 0.32, 0.06, 4.9 + Math.floor(i / 4) * 0.45, 0.3, SOOT); // flare dispensers
      P.hull([[-23.4, 0, 5.8], [-27.4, 0, 5.8], [-25.0, s * 5.6, 5.6], [-26.8, s * 5.6, 5.6], [-23.4, 0, 6.3], [-27.4, 0, 6.3], [-25.0, s * 5.6, 5.95], [-26.8, s * 5.6, 5.95]], HULL_L);
      P.box(-25.9, s * 5.65, 1.9, 0.22, 5.55, 0.5, A);
      P.tube([-24.4, s * 0.9, 4.9], [-25.6, s * 3.2, 5.6], 0.12, 0.12, M, 5); // brace
    }
    P.profile([[-26, 7.0], [-28.2, 15.4], [-31.4, 15.6], [-32.2, 13.4], [-31.8, 6.8]], -0.3, 0.3, HULL);
    P.profile([[-28.2, 14.4], [-28.2, 15.4], [-31.4, 15.6], [-31.7, 14.4]], -0.34, 0.34, A);
    P.profile([[-29.6, 7.4], [-30.7, 13.8], [-31.2, 13.8], [-30.9, 7.4]], -0.36, 0.36, CAMO);
    P.profile([[-27.8, 5.0], [-31.4, 5.0], [-31.0, 3.0], [-29.6, 3.0]], -0.2, 0.2, HULL_D);
    P.bev(-31.5, 0.85, 1.9, 1.3, 11.0, 2.1, HULL_D, 0.35); P.tube([-31.5, 1.2, 12.0], [-31.5, 1.9, 12.0], 0.5, 0.35, M, 8);
    P.tube([-9.0, 0, 9.4], [-29.4, 0, 15.2], 0.04, 0.04, M, 3); // aerial wire to the fin
    P.tube([-30.2, 0, 15.6], [-30.2, 0, 16.15], 0.22, 0.14, '#7a3a30', 6); // beacon
    P.box(-32.3, 0, 0.14, 0.24, 6.2, 0.28, '#d8d4bd'); // tail light
    for (const [x, h] of [[-18.2, 1.3], [-21.6, 0.9]]) P.profile([[x, 4.6 - (x + 18) * 0.07], [x - 0.4, 4.6 - h], [x - 0.9, 4.6 - h], [x - 1.0, 4.7 - (x + 18) * 0.07]], -0.06, 0.06, HULL_D); // antenna blades
    // ---- tricycle gear: the two main legs out of the fairings, twin nose wheels, tail skid ----
    for (const s of [-1, 1]) {
      P.tube([-0.2, s * 3.0, 2.4], [-0.6, s * 3.9, 0.2], 0.34, 0.3, M, 7); P.tube([-0.6, s * 3.9, 0.2], [-0.6, s * 3.9, -0.85], 0.22, 0.22, PAL.STEEL, 7);
      P.tube([1.2, s * 2.7, 1.9], [-0.55, s * 3.85, -0.3], 0.18, 0.18, HULL_L, 6); // drag brace
      wheel(-0.6, s * 4.15, -0.9, 1.1, 0.75);
      P.box(1.0, s * 3.15, 1.6, 0.14, 1.0, 1.0, HULL); // gear door
    }
    P.tube([9.0, 0, 1.6], [9.5, 0, -0.45], 0.3, 0.26, M, 7); P.tube([9.5, -0.55, -0.6], [9.5, 0.55, -0.6], 0.16, 0.16, M, 6);
    for (const s of [-1, 1]) wheel(9.5, s * 0.55, -0.7, 0.75, 0.38);
    P.tube([-24, 0, 5.0], [-26.6, 0, 1.0], 0.28, 0.24, M, 6); P.tube([-25.6, 0, 2.5], [-22.6, 0, 4.9], 0.14, 0.14, M, 5); P.tube([-26.6, -0.35, 0.8], [-26.6, 0.35, 0.8], 0.45, 0.45, K, 8);
  });
  P.flush(g, mat);

  // ---- chin gun: turns to its target (aimed by the game), barrels along +x ----
  const gun = new THREE.Group();
  gun.position.set(GX * S, (Z + GZ) * S, 0);
  g.add(gun);
  const q = parts(S);
  q.tube([0, 0, -1.0], [0, 0, 0.7], 1.15, 0.95, HULL_L, 10);
  q.bev(0.5, 0, 2.2, 1.5, -0.7, 1.4, HULL_D, 0.35);
  q.tube([1.2, 0, 0], [4.4, 0, 0], 0.7, 0.65, M, 10);
  for (const [dy, dz] of [[0.25, 0.25], [-0.25, 0.25], [0.25, -0.25], [-0.25, -0.25]]) q.tube([4.4, dy, dz], [9.1, dy, dz], 0.16, 0.16, K, 6); // four barrels
  for (const x of [5.8, 7.8]) q.tube([x, 0, 0], [x + 0.25, 0, 0], 0.52, 0.52, M, 9);
  q.tube([9.1, 0, 0], [10, 0, 0], 0.5, 0.5, G, 8);
  q.flush(gun, mat);

  // ---- main rotor: hub with five arms and dampers, five blades with a light leading edge ----
  const rg = new THREE.Group();
  rg.position.set(RX * S, (Z + RZ) * S, 0);
  g.add(rg);
  const h = parts(S);
  h.disc(0, 0, -0.25, 1.0, 1.35, HULL_D, 10, 1.15);
  h.disc(0, 0, 0.75, 0.35, 0.85, M, 10); h.disc(0, 0, 1.1, 0.55, 0.55, HULL_L, 8, 0.2);
  const rr = (r) => (r - 1.5) / (R - 1.5), chord = (r) => 1.8 - 0.5 * rr(r), zr = (r) => 0.3 - 0.9 * Math.max(0, rr(r)) ** 1.6, th = (r) => 0.3 - 0.09 * rr(r);
  for (let i = 0; i < 5; i++) h.at(0, 0, (i * 2 * Math.PI) / 5, 0, (b) => {
    const seg = (r0, r1, col, c0 = -0.5, c1 = 0.5, lift = 0) => {
      const pts = [];
      for (const r of [r0, r1]) for (const c of [c0, c1]) for (const dz of [lift, th(r) + lift]) pts.push([r, c * chord(r), zr(r) + dz]);
      b.hull(pts, col);
    };
    b.box(2.1, 0, 2.2, 0.55, 0.0, 0.34, M); b.box(1.5, 0.8, 0.6, 0.9, -0.08, 0.3, HULL_D);
    b.tube([2.9, 0.4, 0.2], [4.4, 0.65, 0.22], 0.18, 0.18, K, 6); // damper
    seg(3.1, 5.5, HULL_L, -0.3, 0.3);
    seg(5.5, 13, GREY); seg(13, 19, GREY); seg(19, R, A);
    seg(5.5, 19, M, 0.36, 0.5, 0.04);
    for (const r of [9.5, 15.5]) b.box(r, 0, 0.14, chord(r) * 0.72, zr(r) + th(r), 0.05, HULL_D);
  });
  h.flush(rg, mat);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ color: '#141414', transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }));
  disc.rotation.x = -Math.PI / 2; disc.scale.setScalar(R * S);
  rg.add(disc);

  // ---- tail rotor: hub and three blades, axle sideways, on the fin's gearbox ----
  const tr = new THREE.Group();
  tr.position.set(-31.6 * S, (Z + 12.0) * S, 1.9 * S);
  g.add(tr);
  const t = parts(S);
  t.tube([0, -0.15, 0], [0, 0.6, 0], 0.5, 0.45, HULL_D, 8); t.tube([0, 0.6, 0], [0, 1.0, 0], 0.24, 0.14, M, 6);
  for (const deg of [90, 210, 330]) {
    const a = (deg * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
    const blade = (r0, r1, col) => {
      const pts = [];
      for (const r of [r0, r1]) for (const c of [-1, 1]) for (const y of [0.25, 0.5]) { const w = (1.3 - 0.4 * (r - 0.5) / 4.5) / 2 * c; pts.push([r * ca - w * sa, y, r * sa + w * ca]); }
      t.hull(pts, col);
    };
    blade(0.4, 1.1, M); blade(1.1, 4.3, G); blade(4.3, 5.2, A);
  }
  t.flush(tr, mat);

  // called every frame after poseUnit: the chin gun kicks back with a shot (set, never accumulated)
  const pose = (u = {}) => { gun.position.x = (GX - 1.1 * Math.min(1, u.rc || 0)) * S; };
  const { eye } = buildCockpit({ g, mat, S, sh, x: 5.15, z: 7.0 }); // the pilot's eyes, raised rear seat
  const pods = [5.0, 8.3].map((y) => new THREE.Vector3(4.7 * S, (Z + 2.35) * S, y * S)); // the mouths of the rocket pods, one side (render3d mirrors them)
  return { rg, tr, gun, pose, eye, pods };
}
