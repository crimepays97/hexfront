// model-heli.js - the Cobra, modelled on the AH-1Z Viper (Bene 23.12.2026: more detail): narrow deep fuselage, sight turret on the nose with a
// three-barrel cannon under it, long stepped tandem canopy with both crew visible, two engines high on the back with their boxy heat suppressors,
// transmission cover, mast with swashplate and pitch links, four-blade main rotor, stub wings with a rocket pod, four anti-tank missiles and an
// air-to-air missile on each tip, slim tail boom with stabilisers and end plates, swept fin with a four-blade tail rotor, landing skids.
// Built with parts() (faceted hulls, hard edges), see docs/packages/welt-stilsprache.md. Units are field units (x forward, y sideways, z height).
import * as THREE from 'three';
import { buildCockpit } from './model-cockpit.js';
import { parts, PAL } from './model-parts.js';

const Z = 26; // flying height (the same as the former model)
export const GUN_LENGTH = 10; // from the pivot of the gun to its muzzle
const GLASS = '#16323f', GLINT = '#3f6273';
const RX = -5, RZ = 12.3, R = 19; // main rotor: x of the mast, height of the hub, radius
const GX = 8, GZ = 0.9; // pivot of the chin gun

/** Builds the helicopter into group g. Returns { rg } (main rotor, turned every frame), { tr } (tail rotor), { gun } and pose(u, t, m). */
export function buildApache({ g, mat, S, sh }) {
  // army green (Bene 23.12.2026: it stays), the team colour only in the details (A)
  const B = '#5f6852', L = '#6e7760', D = '#454c3a', DD = '#33392b', SEAM = '#3a4030', A = sh.C, K = PAL.BLACK, M = PAL.STEEL, G = PAL.GUN;
  const ORD = '#8d9284', ORD_D = '#5c6156', SOOT = '#23251f';
  const P = parts(S);

  // an octagonal cross-section at x (half width hw, bottom zb, top zt): flat belly, widest at mid height, narrower roof
  const sec = (x, hw, zb, zt, cy = 0) => {
    const h = zt - zb;
    return [[x, cy - hw * 0.6, zb], [x, cy + hw * 0.6, zb], [x, cy - hw, zb + 0.26 * h], [x, cy + hw, zb + 0.26 * h],
      [x, cy - hw, zb + 0.66 * h], [x, cy + hw, zb + 0.66 * h], [x, cy - hw * 0.66, zt], [x, cy + hw * 0.66, zt]];
  };
  const loft = (st, col, cy = 0) => { for (let i = 0; i < st.length - 1; i++) P.hull([...sec(...st[i], cy), ...sec(...st[i + 1], cy)], col); };
  // a thin sloped pane from (xb, zb) up to (xt, zt)
  const pane = (xb, zb, xt, zt, wb, wt, col = GLASS, th = 0.22) => P.hull([[xb, -wb, zb], [xb, wb, zb], [xb - th, -wb, zb], [xb - th, wb, zb], [xt, -wt, zt], [xt, wt, zt], [xt - th, -wt, zt], [xt - th, wt, zt]], col);
  const rivets = (x0, x1, y, z0, z1, n, col = L) => { for (let i = 0; i <= n; i++) P.box(x0 + ((x1 - x0) * i) / n, y, 0.16, 0.12, z0 + ((z1 - z0) * i) / n, 0.16, col); };
  // one of the crew: torso in a flight vest, helmet with dark visor and a band in the team colour, the hands on the stick
  const pilot = (x, z) => {
    P.bev(x, 0, 1.2, 1.9, z, 1.2, DD, 0.3);
    P.box(x + 0.45, 0, 0.35, 1.3, z + 0.15, 0.75, '#4f563f'); // vest
    P.tube([x, 0, z + 1.2], [x, 0, z + 1.75], 0.5, 0.54, L, 9); P.tube([x, 0, z + 1.75], [x, 0, z + 2.15], 0.54, 0.3, L, 9);
    P.tube([x, 0, z + 1.6], [x, 0, z + 1.75], 0.57, 0.57, A, 9);
    P.box(x + 0.44, 0, 0.3, 0.8, z + 1.35, 0.38, K); P.box(x + 0.6, 0, 0.2, 0.34, z + 1.18, 0.14, M); // visor and microphone
    for (const s of [-1, 1]) P.tube([x + 0.1, s * 0.85, z + 0.9], [x + 1.15, s * 0.3, z + 0.55], 0.22, 0.17, DD, 5);
    P.tube([x + 1.2, 0, z - 0.1], [x + 1.2, 0, z + 0.7], 0.1, 0.1, K, 5); // the stick
  };

  P.at(0, 0, 0, Z, () => {
    // ---- fuselage and tail boom ----
    loft([[13.0, 0.5, 3.0, 4.4], [11.0, 1.15, 2.1, 5.0], [8.0, 1.55, 1.5, 5.3], [3.0, 1.7, 1.3, 5.9], [-4.0, 1.75, 1.4, 6.4], [-9.0, 1.45, 2.4, 6.4], [-13.0, 0.95, 3.6, 6.0]], B);
    loft([[-13.0, 0.95, 3.6, 6.0], [-22.0, 0.68, 4.2, 6.0], [-31.0, 0.42, 4.7, 6.2]], B);
    P.hull([[10.5, -0.75, 1.55], [10.5, 0.75, 1.55], [-7.5, -0.95, 1.55], [-7.5, 0.95, 1.55], [10.2, -0.6, 1.9], [10.2, 0.6, 1.9], [-7.5, -0.8, 1.9], [-7.5, 0.8, 1.9]], D); // belly keel
    for (const s of [-1, 1]) {
      // the cheeks along the cockpit hold the electronics and the ammunition: raised, with their own hatches
      P.hull([[9.2, s * 1.2, 2.3], [-5.0, s * 1.5, 2.2], [9.0, s * 1.9, 2.9], [-5.0, s * 2.3, 2.8], [9.0, s * 1.9, 4.0], [-5.0, s * 2.3, 4.3], [9.2, s * 1.2, 4.5], [-5.0, s * 1.5, 4.9]], D);
      for (const [x, w] of [[6.4, 2.4], [3.2, 2.8], [-0.4, 3.0], [-3.6, 1.8]]) { P.box(x, s * (2.0 + (6.4 - x) * 0.033), w - 0.35, 0.16, 2.95, 1.1, B); P.box(x + w / 2 - 0.45, s * (2.1 + (6.4 - x) * 0.033), 0.2, 0.12, 3.4, 0.2, M); }
      rivets(8.6, -4.6, s * 2.05, 4.15, 4.4, 22);
      P.box(1.2, s * 2.3, 1.2, 0.14, 3.2, 0.7, A); // a hatch in the colour of the side
      P.box(-7.4, s * 1.55, 3.4, 0.12, 3.6, 0.12, SEAM); P.box(-7.4, s * 1.55, 3.4, 0.12, 5.2, 0.12, SEAM);
      P.box(7.8, s * 1.62, 0.12, 0.12, 2.0, 2.9, SEAM); P.box(-9.2, s * 1.45, 0.12, 0.12, 3.0, 2.9, SEAM);
      P.box(-10.6, s * 1.3, 1.1, 0.14, 4.3, 0.5, K); // cooling slot
      P.box(2.6, s * 2.42, 1.3, 0.14, 1.9, 0.18, M); // boarding step
    }
    P.hull([[10.2, -0.35, 4.95], [10.2, 0.35, 4.95], [8.6, -0.5, 5.2], [8.6, 0.5, 5.2], [10.2, -0.3, 5.12], [10.2, 0.3, 5.12], [8.6, -0.45, 5.45], [8.6, 0.45, 5.45]], A); // accent on the nose deck
    // tail drive shaft cover along the top of the boom, with its inspection joints
    P.hull([[-12.5, -0.3, 6.0], [-12.5, 0.3, 6.0], [-28, -0.22, 6.15], [-28, 0.22, 6.15], [-12.5, -0.2, 6.55], [-12.5, 0.2, 6.55], [-28, -0.14, 6.55], [-28, 0.14, 6.55]], D);
    for (let x = -14.5; x > -28; x -= 2.6) P.box(x, 0, 0.22, 0.62, 6.1, 0.55, SEAM);
    for (const s of [-1, 1]) { rivets(-13.4, -29.5, s * 0.82, 4.6, 5.3, 16); P.box(-16.2, s * 0.92, 2.6, 0.3, 4.5, 1.0, D); for (let i = 0; i < 8; i++) P.box(-17.2 + (i % 4) * 0.62, s * 1.1, 0.3, 0.08, 4.68 + Math.floor(i / 4) * 0.42, 0.28, K); } // flare dispensers

    // ---- nose: the sight turret with its windows, a small camera above it, air data probes ----
    P.tube([12.4, 0, 3.7], [13.0, 0, 3.7], 0.8, 0.95, DD, 10);
    P.bev(13.9, 0, 1.9, 2.1, 2.75, 1.95, D, 0.42);
    for (const [y, z, r] of [[-0.48, 4.05, 0.46], [0.5, 4.15, 0.34], [0.2, 3.25, 0.3]]) { P.tube([14.8, y, z], [15.0, y, z], r + 0.09, r + 0.09, K, 9); P.tube([15.0, y, z], [15.06, y, z], r, r * 0.9, GLASS, 9); P.box(15.08, y - 0.08, 0.04, 0.14, z + 0.06, 0.14, GLINT); }
    P.bev(12.3, 0, 1.3, 0.9, 4.85, 0.7, D, 0.2); P.box(13.0, 0, 0.14, 0.55, 5.02, 0.34, GLASS);
    for (const s of [-1, 1]) { P.tube([11.4, s * 1.2, 3.6], [13.4, s * 1.75, 3.55], 0.08, 0.06, M, 4); P.box(13.5, s * 1.78, 0.5, 0.14, 3.48, 0.14, K); } // pitot probes
    P.tube([7.4, 0, 1.55], [7.4, 0, 0.75], 1.15, 1.0, D, 10); // the ring the cannon turns in
    P.profile([[10.0, 1.7], [9.0, 0.35], [8.7, 0.45], [9.5, 1.7]], -0.07, 0.07, M); // lower wire cutter

    // ---- stepped tandem cockpit: gunner in front and low, pilot behind and high ----
    pane(10.1, 5.05, 8.5, 7.5, 1.0, 0.9);
    pane(10.08, 5.3, 8.9, 7.1, 0.34, 0.3, GLINT, 0.18); // a reflection on the windscreen
    pane(4.3, 7.3, 3.0, 9.0, 1.15, 1.0);
    P.hull([[8.55, -0.9, 7.45], [8.55, 0.9, 7.45], [4.6, -1.05, 7.75], [4.6, 1.05, 7.75], [8.55, -0.78, 7.62], [8.55, 0.78, 7.62], [4.6, -0.92, 7.92], [4.6, 0.92, 7.92]], GLASS); // gunner roof
    P.hull([[3.05, -1.0, 8.95], [3.05, 1.0, 8.95], [-2.0, -1.1, 9.1], [-2.0, 1.1, 9.1], [3.05, -0.85, 9.14], [3.05, 0.85, 9.14], [-2.0, -0.95, 9.3], [-2.0, 0.95, 9.3]], GLASS); // pilot roof
    P.box(3.75, 0, 0.6, 2.7, 5.3, 1.9, DD); // armoured divider behind the gunner
    pilot(6.9, 5.15); pilot(-0.1, 6.35);
    for (const [x, z] of [[9.0, 5.2], [2.4, 6.4]]) { P.bev(x, 0, 0.9, 2.0, z, 0.75, K, 0.25); for (const y of [-0.5, 0.35]) P.box(x - 0.5, y, 0.1, 0.55, z + 0.25, 0.35, GLINT); } // instrument hoods with screens
    P.bev(5.5, 0, 0.7, 1.8, 5.6, 2.0, K, 0.22); P.bev(-1.6, 0, 0.8, 2.0, 6.4, 2.3, K, 0.25); // seat backs
    P.box(-1.6, 0, 0.55, 1.0, 8.6, 0.45, DD);
    for (const s of [-1, 1]) {
      P.box(6.9, s * 1.28, 5.8, 0.22, 5.1, 0.85, GLASS); // gunner side sill
      P.box(0.3, s * 1.36, 6.6, 0.22, 6.35, 0.95, GLASS); // pilot side sill
      P.tube([10.1, s * 1.0, 5.1], [8.5, s * 0.92, 7.55], 0.17, 0.17, D, 6); // front bow
      P.tube([8.5, s * 0.95, 7.55], [4.5, s * 1.12, 7.85], 0.17, 0.17, D, 6);
      P.tube([4.5, s * 1.15, 7.85], [4.3, s * 1.3, 5.6], 0.17, 0.17, D, 6);
      P.tube([4.3, s * 1.15, 7.4], [3.0, s * 1.0, 9.05], 0.17, 0.17, D, 6);
      P.tube([3.0, s * 1.05, 9.05], [-2.1, s * 1.15, 9.2], 0.18, 0.18, D, 6);
      P.tube([-0.2, s * 1.15, 9.1], [-0.3, s * 1.36, 7.3], 0.16, 0.16, D, 6); // mid post
      P.tube([-2.1, s * 1.15, 9.2], [-3.8, s * 1.4, 6.45], 0.2, 0.2, D, 6); // rear bow
      P.tube([6.2, s * 1.05, 7.7], [6.3, s * 1.33, 5.9], 0.12, 0.12, D, 5);
      P.box(6.6, s * 1.42, 0.9, 0.12, 5.45, 0.16, M); P.box(-0.6, s * 1.5, 0.9, 0.12, 6.75, 0.16, M); // door handles
    }
    for (const [x, z, w] of [[10.1, 5.1, 1.0], [8.5, 7.56, 0.95], [3.0, 9.08, 1.05], [-2.1, 9.22, 1.15]]) P.tube([x, -w, z], [x, w, z], 0.17, 0.17, D, 6);
    P.tube([8.5, 0, 7.64], [4.55, 0, 7.94], 0.1, 0.1, D, 5); P.tube([3.0, 0, 9.16], [-2.1, 0, 9.32], 0.1, 0.1, D, 5);
    P.profile([[3.6, 9.1], [4.7, 10.15], [4.95, 10.05], [4.1, 9.1]], -0.07, 0.07, M); // upper wire cutter

    // ---- transmission cover between the engines ----
    P.hull([[-9.6, -1.5, 6.2], [-9.6, 1.5, 6.2], [-2.2, -1.5, 6.2], [-2.2, 1.5, 6.2], [-8.4, -0.95, 9.3], [-8.4, 0.95, 9.3], [-4.4, -0.95, 9.8], [-4.4, 0.95, 9.8], [-3.0, -0.7, 8.9], [-3.0, 0.7, 8.9]], D);
    for (const s of [-1, 1]) { P.box(-5.4, s * 1.3, 2.0, 0.14, 7.1, 1.1, B); for (let i = 0; i < 4; i++) P.box(-6.2 + i * 0.5, s * 1.4, 0.16, 0.08, 7.3, 0.7, K); }
    P.box(-9.0, 0, 0.5, 0.5, 9.3, 0.45, '#6b3b30'); // warning lamp

    // ---- the two engines: intake with its ring, cowling panels, and the boxy heat suppressor blowing up and back ----
    for (const s of [-1, 1]) {
      const cy = s * 2.55;
      loft([[-1.8, 0.95, 5.3, 7.7], [-3.4, 1.15, 5.15, 8.25], [-7.6, 1.15, 5.15, 8.25], [-9.6, 0.95, 5.5, 8.0]], B, cy);
      P.tube([-0.9, cy, 6.5], [-1.8, cy, 6.5], 0.95, 1.1, DD, 10); // intake lip
      P.tube([-0.82, cy, 6.5], [-0.9, cy, 6.5], 0.72, 0.72, K, 10); P.tube([-0.7, cy, 6.5], [-0.82, cy, 6.5], 0.18, 0.34, M, 8);
      P.hull([[-9.6, cy - 1.0, 5.7], [-9.6, cy + 1.0, 5.7], [-9.6, cy - 1.0, 7.9], [-9.6, cy + 1.0, 7.9], [-12.4, cy - 0.85 + s * 0.35, 6.5], [-12.4, cy + 0.85 + s * 0.35, 6.5], [-12.4, cy - 0.85 + s * 0.35, 8.5], [-12.4, cy + 0.85 + s * 0.35, 8.5]], DD);
      for (let i = 0; i < 3; i++) P.box(-10.3 - i * 0.75, cy + s * (0.1 + i * 0.09), 0.4, 1.7, 7.95 + i * 0.2, 0.14, K); // louvres
      P.box(-12.45, cy + s * 0.35, 0.16, 1.35, 6.75, 1.5, SOOT);
      P.hull([[-3.6, cy - 0.3, 8.2], [-3.6, cy + 0.3, 8.2], [-7.4, cy - 0.3, 8.2], [-7.4, cy + 0.3, 8.2], [-3.6, cy - 0.25, 8.42], [-3.6, cy + 0.25, 8.42], [-7.4, cy - 0.25, 8.42], [-7.4, cy + 0.25, 8.42]], A); // trim stripe in the team colour
      for (const x of [-3.3, -5.5, -7.7]) P.box(x, s * 3.7, 0.12, 0.12, 5.9, 1.7, SEAM);
      rivets(-2.6, -9.2, s * 3.72, 6.2, 6.2, 12); P.box(-4.4, s * 3.72, 0.5, 0.12, 6.9, 0.18, M); P.box(-6.6, s * 3.72, 0.5, 0.12, 6.9, 0.18, M);
    }
    // mast, swashplate, the links up to the blade roots
    P.tube([RX, 0, 9.4], [RX, 0, RZ - 0.1], 0.55, 0.48, K, 9);
    P.tube([RX, 0, 10.05], [RX, 0, 10.35], 1.25, 1.25, M, 10); P.tube([RX, 0, 10.35], [RX, 0, 10.65], 0.9, 0.85, DD, 10);
    for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + 0.6; P.tube([RX + Math.cos(a) * 1.1, Math.sin(a) * 1.1, 10.3], [RX + Math.cos(a) * 1.15, Math.sin(a) * 1.15, RZ], 0.1, 0.1, M, 5); }
    for (const s of [-1, 1]) P.tube([RX + 0.9, s * 0.9, 9.4], [RX, s * 0.55, 10.1], 0.14, 0.14, M, 5);

    // ---- stub wings: rocket pod inboard, four anti-tank missiles outboard, an air-to-air missile on the tip ----
    for (const s of [-1, 1]) {
      const w = (x, y, z) => [x, s * y, z];
      P.hull([w(2.4, 1.6, 3.55), w(-1.8, 1.6, 3.55), w(1.5, 8.8, 3.1), w(-1.1, 8.8, 3.1), w(2.4, 1.6, 4.15), w(-1.8, 1.6, 4.15), w(1.5, 8.8, 3.6), w(-1.1, 8.8, 3.6)], B);
      P.hull([w(-1.1, 2.2, 3.6), w(-1.95, 2.2, 3.6), w(-0.75, 8.4, 3.18), w(-1.35, 8.4, 3.18), w(-1.1, 2.2, 3.85), w(-0.75, 8.4, 3.4)], D); // flap
      for (const y of [3.0, 5.2, 7.4]) P.box(0.4, s * y, 2.6, 0.12, 4.12 - y * 0.068, 0.12, SEAM);
      P.box(0.2, s * 8.95, 2.8, 0.35, 2.95, 0.75, A); // wing tip
      // rocket pod: nineteen tubes
      P.box(0.6, s * 3.9, 1.9, 0.42, 2.75, 0.75, D);
      P.tube([-1.9, s * 3.9, 1.85], [3.9, s * 3.9, 1.85], 0.98, 0.98, L, 12);
      P.tube([-2.6, s * 3.9, 1.85], [-1.9, s * 3.9, 1.85], 0.55, 0.98, D, 12);
      P.tube([3.9, s * 3.9, 1.85], [4.05, s * 3.9, 1.85], 0.9, 0.9, DD, 12);
      for (let i = 0; i < 7; i++) { const a = (i * Math.PI) / 3, r = i ? 0.56 : 0; P.tube([4.02, s * 3.9 + Math.cos(a) * r, 1.85 + Math.sin(a) * r], [4.14, s * 3.9 + Math.cos(a) * r, 1.85 + Math.sin(a) * r], 0.19, 0.19, K, 6); }
      for (const x of [-0.6, 2.4]) P.tube([x, s * 3.9, 1.85], [x + 0.3, s * 3.9, 1.85], 1.03, 1.03, M, 12);
      // four missiles on their rack
      P.box(0.5, s * 6.6, 2.2, 0.4, 2.35, 0.95, D); P.box(0.5, s * 6.6, 2.8, 1.5, 2.2, 0.22, DD);
      for (const [dy, z] of [[-0.48, 1.75], [0.48, 1.75], [-0.48, 0.95], [0.48, 0.95]]) {
        const y = s * 6.6 + dy;
        P.tube([-1.3, y, z], [2.9, y, z], 0.33, 0.33, ORD_D, 8); P.tube([2.9, y, z], [3.45, y, z], 0.33, 0.1, K, 8);
        P.tube([2.2, y, z], [2.45, y, z], 0.36, 0.36, A, 8);
        P.box(-1.0, y, 0.5, 0.95, z - 0.04, 0.09, M); P.box(-1.0, y, 0.5, 0.09, z - 0.47, 0.95, M); // fins
      }
      // air-to-air missile on the tip
      P.box(0.3, s * 9.35, 3.6, 0.3, 3.15, 0.3, DD);
      P.tube([-2.6, s * 9.75, 3.25], [3.8, s * 9.75, 3.25], 0.3, 0.3, ORD, 9); P.tube([3.8, s * 9.75, 3.25], [4.55, s * 9.75, 3.25], 0.3, 0.07, GLASS, 9);
      P.tube([-2.75, s * 9.75, 3.25], [-2.6, s * 9.75, 3.25], 0.2, 0.2, K, 8);
      P.box(-2.2, s * 9.75, 0.75, 1.3, 3.21, 0.08, ORD_D); P.box(-2.2, s * 9.75, 0.75, 0.08, 2.6, 1.3, ORD_D);
      P.box(3.1, s * 9.75, 0.35, 0.82, 3.22, 0.06, ORD_D); P.box(3.1, s * 9.75, 0.35, 0.06, 2.85, 0.82, ORD_D);
    }

    // ---- tail: stabilisers with end plates, swept fin, small fin below with the tail skid, gearbox, lamps ----
    for (const s of [-1, 1]) {
      P.hull([[-18.2, 0, 4.75], [-20.8, 0, 4.75], [-19.4, s * 5.0, 4.75], [-21.0, s * 5.0, 4.75], [-18.2, 0, 5.1], [-20.8, 0, 5.1], [-19.4, s * 5.0, 5.02], [-21.0, s * 5.0, 5.02]], B);
      P.profile([[-19.1, 3.8], [-19.6, 6.2], [-21.0, 6.2], [-21.3, 3.8]], s * 5.0 - 0.13, s * 5.0 + 0.13, D);
      P.profile([[-19.55, 5.8], [-19.6, 6.2], [-21.0, 6.2], [-21.05, 5.8]], s * 5.0 - 0.16, s * 5.0 + 0.16, A);
    }
    P.profile([[-26.0, 5.9], [-29.0, 13.4], [-31.4, 13.4], [-32.0, 6.0]], -0.26, 0.26, B);
    P.profile([[-28.6, 12.5], [-29.0, 13.4], [-31.4, 13.4], [-31.5, 12.5]], -0.3, 0.3, A);
    P.profile([[-29.9, 6.2], [-30.9, 12.3], [-31.3, 12.3], [-31.0, 6.2]], -0.32, 0.32, D); // rudder trim
    P.profile([[-27.6, 4.9], [-31.6, 4.8], [-31.0, 2.5], [-29.6, 2.5]], -0.2, 0.2, D);
    P.tube([-28.4, 0, 4.4], [-32.2, 0, 2.0], 0.18, 0.14, M, 6);
    P.bev(-30.3, -0.2, 1.7, 1.0, 7.7, 1.5, D, 0.3); P.tube([-30.3, 0.2, 8.4], [-30.3, 0.75, 8.4], 0.45, 0.35, M, 8);
    P.tube([-30.3, 0, 13.4], [-30.3, 0, 13.95], 0.22, 0.16, '#8a4a3a', 6); // beacon
    P.hull([[-31.0, -0.3, 4.7], [-31.0, 0.3, 4.7], [-32.6, -0.16, 5.0], [-32.6, 0.16, 5.0], [-31.0, -0.3, 6.1], [-31.0, 0.3, 6.1], [-32.6, -0.16, 5.7], [-32.6, 0.16, 5.7]], D); // tail cone
    P.box(-32.65, 0, 0.14, 0.24, 5.2, 0.28, '#d8d4bd'); // tail light
    P.profile([[-15.4, 6.5], [-15.9, 7.9], [-16.5, 7.9], [-16.7, 6.5]], -0.06, 0.06, DD); P.profile([[-23.8, 6.5], [-24.2, 7.4], [-24.7, 7.4], [-24.9, 6.5]], -0.06, 0.06, DD); // antenna blades

    // ---- landing skids on two arched cross tubes ----
    for (const s of [-1, 1]) {
      P.tube([-4.6, s * 3.35, -0.85], [6.6, s * 3.35, -0.85], 0.34, 0.34, DD, 8);
      P.tube([6.6, s * 3.35, -0.85], [8.3, s * 3.35, 0.15], 0.34, 0.24, DD, 8); P.tube([-5.3, s * 3.35, -0.7], [-4.6, s * 3.35, -0.85], 0.24, 0.34, DD, 8);
      for (const x of [3.9, -2.4]) { P.tube([x, s * 1.3, 1.75], [x, s * 2.6, 1.15], 0.28, 0.28, M, 7); P.tube([x, s * 2.6, 1.15], [x, s * 3.35, -0.75], 0.28, 0.28, M, 7); P.box(x, s * 3.35, 0.6, 0.8, -1.0, 0.34, K); }
    }
  });
  P.flush(g, mat);

  // ---- chin cannon with three barrels: turns to its target (aimed by the game), barrels along +x ----
  const gun = new THREE.Group();
  gun.position.set(GX * S, (Z + GZ) * S, 0);
  g.add(gun);
  const q = parts(S);
  q.bev(0.2, 0, 2.6, 1.7, -0.95, 1.6, D, 0.35);
  q.box(0.0, 0, 1.4, 2.0, -0.55, 0.8, DD);
  q.tube([1.0, 0, 0], [3.4, 0, 0], 0.62, 0.52, M, 9);
  for (let i = 0; i < 3; i++) { const a = (i * 2 * Math.PI) / 3 + Math.PI / 2, dy = Math.cos(a) * 0.27, dz = Math.sin(a) * 0.27; q.tube([3.4, dy, dz], [GUN_LENGTH, dy, dz], 0.17, 0.17, K, 6); q.tube([GUN_LENGTH - 0.45, dy, dz], [GUN_LENGTH, dy, dz], 0.22, 0.22, G, 6); }
  for (const x of [5.4, GUN_LENGTH - 1.0]) q.tube([x, 0, 0], [x + 0.3, 0, 0], 0.55, 0.55, M, 8); // barrel clamps
  q.flush(gun, mat);

  // ---- main rotor: hub with four arms, four wide blades with a light leading edge, drooping tips in the team colour ----
  const rg = new THREE.Group();
  rg.position.set(RX * S, (Z + RZ) * S, 0);
  g.add(rg);
  const h = parts(S);
  h.disc(0, 0, -0.25, 0.9, 1.15, D, 10, 1.0);
  h.disc(0, 0, 0.65, 0.3, 0.7, M, 10); h.disc(0, 0, 0.95, 0.45, 0.35, DD, 8, 0.15);
  const rr = (r) => (r - 1.5) / (R - 1.5), chord = (r) => 1.95 - 0.55 * rr(r), zr = (r) => 0.3 - 1.0 * Math.max(0, rr(r)) ** 1.6 - (r > 16.6 ? (r - 16.6) * 0.14 : 0), th = (r) => 0.3 - 0.1 * rr(r);
  for (let i = 0; i < 4; i++) h.at(0, 0, (i * Math.PI) / 2, 0, (b) => {
    const seg = (r0, r1, col, c0 = -0.5, c1 = 0.5, lift = 0) => {
      const pts = [];
      for (const r of [r0, r1]) for (const c of [c0, c1]) for (const dz of [lift, th(r) + lift]) pts.push([r, c * chord(r), zr(r) + dz]);
      b.hull(pts, col);
    };
    b.box(1.9, 0, 2.0, 0.55, 0.02, 0.32, M); b.box(1.4, 0.75, 0.55, 0.9, -0.05, 0.3, DD); // arm and pitch horn
    b.tube([2.7, 0.35, 0.2], [3.9, 0.55, 0.22], 0.17, 0.17, K, 6); // damper
    seg(2.8, 5.2, D, -0.34, 0.34);
    seg(5.2, 11, G); seg(11, 16.6, G); seg(16.6, R, A, -0.62, 0.38);
    seg(5.2, 16.6, M, 0.36, 0.5, 0.04); // leading edge strip
    b.box(12.0, -chord(12) * 0.56, 2.2, 0.28, zr(12) + 0.06, 0.1, D); // trim tab
  });
  h.flush(rg, mat);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ color: '#141414', transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }));
  disc.rotation.x = -Math.PI / 2; disc.scale.setScalar(R * S);
  rg.add(disc);

  // ---- tail rotor: hub and four blades (55 / 125 degrees apart), axle sideways ----
  const tr = new THREE.Group();
  tr.position.set(-30.3 * S, (Z + 8.4) * S, 1.0 * S);
  g.add(tr);
  const t = parts(S);
  t.tube([0, -0.15, 0], [0, 0.6, 0], 0.42, 0.36, D, 8); t.tube([0, 0.6, 0], [0, 0.95, 0], 0.2, 0.12, M, 6);
  for (const deg of [27.5, 152.5, 207.5, 332.5]) {
    const a = (deg * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
    const blade = (r0, r1, col) => {
      const pts = [];
      for (const r of [r0, r1]) for (const c of [-1, 1]) for (const y of [0.25, 0.48]) { const w = (1.15 - 0.3 * (r - 0.5) / 4.5) / 2 * c; pts.push([r * ca - w * sa, y, r * sa + w * ca]); }
      t.hull(pts, col);
    };
    blade(0.35, 0.95, M); blade(0.95, 4.2, G); blade(4.2, 5.0, A);
  }
  t.flush(tr, mat);

  // called every frame after poseUnit: the chin gun kicks back with a shot (set, never accumulated)
  const pose = (u = {}) => { gun.position.x = (GX - 1.1 * Math.min(1, u.rc || 0)) * S; };
  const { eye } = buildCockpit({ g, mat, S, sh, x: 0.6, z: 7.85 }); // the pilot's eyes, rear seat
  return { rg, tr, gun, pose, eye };
}
