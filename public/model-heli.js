// model-heli.js - the gunship, modelled on the AH-64 Apache: faceted fuselage with tandem cockpit (gunner in front and lower, pilot behind
// and higher, both visible through the open canopy frames), nose sensor turret, chin cannon, two engine nacelles with intakes and exhausts,
// stub wings with rocket pods and missile rails, long tail boom with fin, stabilator and four-blade tail rotor, main rotor with four
// tapered, drooping blades, landing gear with wheels. Built with parts() (faceted hulls, hard edges), see docs/packages/welt-stilsprache.md.
// Units are field units (x forward, y sideways, z height).
import * as THREE from 'three';
import { buildCockpit } from './model-cockpit.js';
import { parts, PAL } from './model-parts.js';

const Z = 26; // flying height (the same as the former model)
export const GUN_LENGTH = 10; // from the pivot of the gun to its muzzle
const GLASS = '#16323f';
const RX = -5, RZ = 12.3, R = 19; // main rotor: x of the mast, height of the hub, radius
const GX = 8, GZ = 0.9; // pivot of the chin gun

/** Builds the helicopter into group g. Returns { rg } (main rotor, turned every frame), { tr } (tail rotor), { gun } and pose(u, t, m). */
export function buildApache({ g, mat, S, sh }) {
  const B = '#5f6852', A = sh.C, D = '#454c3a', /* military paint (Ben 21.12.2026): olive body, the team colour only in the details (A) */ K = PAL.BLACK, M = PAL.STEEL, G = PAL.GUN;
  const P = parts(S);

  // an octagonal cross-section at x (centre cy, half width hw, bottom zb, top zt): flat belly, widest at mid height, narrower roof
  const sec = (x, hw, zb, zt, cy = 0) => {
    const h = zt - zb;
    return [[x, cy - hw * 0.62, zb], [x, cy + hw * 0.62, zb], [x, cy - hw, zb + 0.28 * h], [x, cy + hw, zb + 0.28 * h],
      [x, cy - hw, zb + 0.62 * h], [x, cy + hw, zb + 0.62 * h], [x, cy - hw * 0.7, zt], [x, cy + hw * 0.7, zt]];
  };
  const loft = (st, col, cy = 0) => { for (let i = 0; i < st.length - 1; i++) P.hull([...sec(...st[i], cy), ...sec(...st[i + 1], cy)], col); };
  // a thin sloped pane from (xb, zb) up to (xt, zt)
  const pane = (xb, zb, xt, zt, wb, wt, th = 0.25) => P.hull([[xb, -wb, zb], [xb, wb, zb], [xb - th, -wb, zb], [xb - th, wb, zb], [xt, -wt, zt], [xt, wt, zt], [xt - th, -wt, zt], [xt - th, wt, zt]], GLASS);
  // a pilot: shoulders in the team shade, helmet in the accent colour with a dark visor
  const pilot = (x, z) => {
    P.bev(x, 0, 1.3, 2.0, z, 1.3, B, 0.3);
    P.tube([x, 0, z + 1.3], [x, 0, z + 1.8], 0.5, 0.52, A, 8); P.tube([x, 0, z + 1.8], [x, 0, z + 2.15], 0.52, 0.32, A, 8);
    P.box(x + 0.42, 0, 0.3, 0.75, z + 1.45, 0.4, K);
  };

  P.at(0, 0, 0, Z, () => {
    // ---- fuselage and tail boom in one loft; belly strip, nose, cockpit step ----
    loft([[12, 0.55, 2.6, 4.0], [10, 1.4, 1.9, 4.9], [6, 2.0, 1.4, 5.3], [3.7, 2.15, 1.4, 5.5], [3.2, 2.15, 1.4, 6.3], [-3.8, 2.15, 1.6, 6.3], [-11, 1.15, 3.0, 5.7]], B);
    loft([[-11, 1.15, 3.0, 5.7], [-20, 0.8, 3.9, 6.1], [-31, 0.45, 4.7, 6.8]], B);
    for (const [x0, x1, h0, h1] of [[10, 5, 1.82, 1.32], [5, -3, 1.32, 1.52]]) P.hull([[x0, -1.0, h0], [x0, 1.0, h0], [x1, -1.0, h1], [x1, 1.0, h1], [x0, -0.6, h0 + 0.25], [x0, 0.6, h0 + 0.25], [x1, -0.6, h1 + 0.25], [x1, 0.6, h1 + 0.25]], D); // dark belly strip
    for (const s of [-1, 1]) {
      P.box(4.4, s * 2.15, 2.0, 0.26, 2.7, 1.1, D); P.box(-0.6, s * 2.17, 2.6, 0.26, 2.8, 1.1, D); // access panels
      P.box(1.9, s * 2.17, 0.7, 0.26, 3.0, 0.8, A); // a team coloured hatch
    }
    P.hull([[8.2, -0.5, 5.3], [8.2, 0.5, 5.3], [3.8, -0.9, 5.5], [3.8, 0.9, 5.5], [8.2, -0.4, 5.42], [8.2, 0.4, 5.42], [3.8, -0.8, 5.62], [3.8, 0.8, 5.62]], A); // accent spine on the nose deck

    // ---- nose: sensor turret (TADS), night-vision sensor on top, lenses ----
    P.bev(11.4, 0, 3.6, 1.9, 2.4, 2.1, D, 0.3);
    P.slab([13.0, 13.2, -0.9, 0.9, 2.6], [13.4, 13.6, -0.6, 0.6, 3.1], K);
    P.box(13.5, -0.4, 0.5, 0.5, 2.9, 0.5, GLASS); P.box(13.5, 0.4, 0.5, 0.5, 3.8, 0.5, GLASS);
    P.bev(11.8, 0, 1.8, 1.2, 4.5, 0.85, D, 0.22); P.box(12.75, 0, 0.3, 0.7, 4.7, 0.45, GLASS);
    P.hull([[6.6, -1.0, 0.85], [6.6, 1.0, 0.85], [9.4, -1.0, 0.85], [9.4, 1.0, 0.85], [6.9, -0.8, 1.7], [6.9, 0.8, 1.7], [9.1, -0.8, 1.7], [9.1, 0.8, 1.7]], D); // gun mount under the chin

    // ---- tandem cockpit: gunner (front, low), pilot (rear, high); open frames so both crew can be seen ----
    pane(10.0, 4.85, 8.2, 7.9, 1.05, 0.95);
    pane(3.4, 7.2, 2.7, 9.0, 1.15, 1.0);
    P.box(3.6, 0, 0.7, 2.6, 5.5, 1.7, D); // armoured divider behind the gunner
    pilot(7.4, 5.25); pilot(-0.4, 6.3);
    P.bev(-3.1, 0, 1.0, 2.4, 6.3, 2.5, K, 0.25); // pilot seat back
    for (const s of [-1, 1]) {
      P.box(6.9, s * 1.2, 5.6, 0.3, 5.1, 1.0, GLASS); // gunner side sill
      P.box(-0.4, s * 1.25, 6.4, 0.3, 6.3, 1.15, GLASS); // pilot side sill
      P.tube([8.2, s * 1.0, 7.9], [4.3, s * 1.2, 7.7], 0.2, 0.2, D, 6); // gunner roof rail
      P.tube([4.3, s * 1.2, 7.7], [4.3, s * 1.2, 5.2], 0.2, 0.2, D, 6); // rear post
      P.tube([2.7, s * 1.0, 9.0], [-3.4, s * 1.2, 9.2], 0.22, 0.22, D, 6); // pilot roof rail
      P.tube([-0.4, s * 1.25, 7.4], [-0.4, s * 1.2, 9.15], 0.2, 0.2, D, 6); // mid post
      P.tube([-3.4, s * 1.2, 9.2], [-3.9, s * 1.3, 6.4], 0.22, 0.22, D, 6); // rear bow
    }
    P.tube([2.7, -1.0, 9.0], [2.7, 1.0, 9.0], 0.2, 0.2, D, 6); // windshield bow
    P.tube([-3.4, -1.2, 9.2], [-3.4, 1.2, 9.2], 0.2, 0.2, D, 6);

    // ---- engine nacelles with intakes, exhausts, vents, accent stripe ----
    for (const s of [-1, 1]) {
      const cy = s * 3.0;
      loft([[-2.0, 1.05, 5.3, 8.0], [-4, 1.2, 5.2, 8.6], [-8, 1.2, 5.2, 8.6], [-11.5, 0.8, 5.6, 7.9]], B, cy);
      P.hull([[-1.0, cy - 0.7, 5.8], [-1.0, cy + 0.7, 5.8], [-1.0, cy - 0.7, 7.3], [-1.0, cy + 0.7, 7.3], [-2.0, cy - 1.05, 5.4], [-2.0, cy + 1.05, 5.4], [-2.0, cy - 1.05, 7.8], [-2.0, cy + 1.05, 7.8]], K); // intake
      P.tube([-11.4, cy, 6.75], [-13.2, cy, 6.8], 0.95, 0.72, K, 8); P.tube([-13.2, cy, 6.8], [-13.5, cy, 6.8], 0.6, 0.5, D, 8); // exhaust
      P.box(-5.4, s * 4.2, 3.0, 0.3, 6.4, 0.75, K); P.box(-8.6, s * 4.2, 2.2, 0.3, 6.4, 0.75, K); // vents
      P.hull([[-3.6, cy - 0.35, 8.55], [-3.6, cy + 0.35, 8.55], [-7.8, cy - 0.35, 8.55], [-7.8, cy + 0.35, 8.55], [-3.6, cy - 0.3, 8.72], [-3.6, cy + 0.3, 8.72], [-7.8, cy - 0.3, 8.72], [-7.8, cy + 0.3, 8.72]], A); // trim stripe in the team colour
    }
    // mast fairing, mast, swashplate
    P.hull([[-8.4, -1.7, 6.0], [-8.4, 1.7, 6.0], [-3.6, -1.7, 6.0], [-3.6, 1.7, 6.0], [-7.2, -0.9, 9.6], [-7.2, 0.9, 9.6], [-4.2, -0.9, 9.6], [-4.2, 0.9, 9.6]], D);
    P.tube([RX, 0, 9.4], [RX, 0, RZ - 0.1], 0.55, 0.5, K, 8);
    P.tube([RX, 0, 10.2], [RX, 0, 10.7], 1.2, 1.2, M, 8);

    // ---- stub wings with rocket pods (faceted tubes, dark mouths) and missile rails ----
    for (const s of [-1, 1]) {
      const w = (x, y, z) => [x, s * y, z];
      P.hull([w(3.2, 1.8, 3.1), w(-1.2, 1.8, 3.1), w(2.6, 10.2, 3.0), w(-0.2, 10.2, 3.0), w(3.2, 1.8, 3.65), w(-1.2, 1.8, 3.65), w(2.6, 10.2, 3.5), w(-0.2, 10.2, 3.5)], B);
      P.box(1.2, s * 10.2, 2.9, 0.4, 3.0, 0.5, A); // wing tip
      for (const y of [4.8, 7.6]) {
        P.box(1.8, s * y, 2.2, 0.5, 2.9, 0.3, D); // pylon
        P.tube([-1.2, s * y, 2.0], [5.2, s * y, 2.0], 0.95, 0.95, PAL.OLIVE_D, 6);
        P.tube([-1.9, s * y, 2.0], [-1.2, s * y, 2.0], 0.5, 0.95, M, 6); // rear cone
        P.tube([5.2, s * y, 2.0], [5.45, s * y, 2.0], 0.8, 0.8, K, 6); // dark tube mouths
        P.tube([2.0, s * y, 2.0], [2.5, s * y, 2.0], 1.0, 1.0, M, 6); // band
      }
      P.bev(1.4, s * 9.2, 6.4, 1.4, 2.45, 0.45, K, 0.15); // missile rail
      for (const y of [8.75, 9.65]) { P.tube([-1.8, s * y, 2.05], [4.2, s * y, 2.05], 0.4, 0.4, A, 6); P.tube([4.2, s * y, 2.05], [5.0, s * y, 2.05], 0.4, 0.12, K, 6); }
    }

    // ---- tail: fin with tip cap, tail rotor gearbox, stabilator ----
    P.profile([[-24.2, 6.4], [-26.8, 13.2], [-29.5, 13.2], [-31.2, 11.0], [-31.4, 5.2]], -0.25, 0.25, B);
    P.profile([[-26.9, 12.4], [-26.8, 13.2], [-29.5, 13.2], [-29.7, 12.4]], -0.3, 0.3, A);
    P.bev(-30.2, 0.45, 1.9, 1.0, 7.6, 1.6, D, 0.25);
    for (const s of [-1, 1]) {
      P.hull([[-26.8, 0, 5.1], [-29.8, 0, 5.1], [-27.8, s * 4.8, 5.1], [-29.4, s * 4.8, 5.1], [-26.8, 0, 5.5], [-29.8, 0, 5.5], [-27.8, s * 4.8, 5.45], [-29.4, s * 4.8, 5.45]], B);
      P.box(-28.6, s * 4.85, 2.0, 0.5, 5.0, 0.6, A);
    }
    P.hull([[-30.2, -0.3, 4.4], [-30.2, 0.3, 4.4], [-32.4, -0.2, 4.7], [-32.4, 0.2, 4.7], [-30.2, -0.3, 5.4], [-30.2, 0.3, 5.4], [-32.4, -0.2, 5.2], [-32.4, 0.2, 5.2]], D); // tail cone

    // ---- landing gear: struts and wheels, tail wheel ----
    for (const s of [-1, 1]) {
      P.tube([1.6, s * 1.7, 2.6], [1.3, s * 2.8, -0.5], 0.3, 0.3, M, 6);
      P.tube([-1.2, s * 1.9, 2.4], [1.2, s * 2.8, -0.3], 0.3, 0.3, M, 6);
      P.tube([1.3, s * 2.8 - 0.45, -0.9], [1.3, s * 2.8 + 0.45, -0.9], 1.0, 1.0, K, 10);
      P.tube([1.3, s * 2.8 - 0.52, -0.9], [1.3, s * 2.8 + 0.52, -0.9], 0.5, 0.5, M, 8);
    }
    P.tube([-19, 0, 3.9], [-19.6, 0, -0.3], 0.3, 0.3, M, 6);
    P.tube([-19.6, -0.35, -0.6], [-19.6, 0.35, -0.6], 0.85, 0.85, K, 10);
    P.tube([-19.6, -0.42, -0.6], [-19.6, 0.42, -0.6], 0.4, 0.4, M, 8);
  });
  P.flush(g, mat);

  // ---- chin gun: turns to its target (aimed by the game), barrel along +x ----
  const gun = new THREE.Group();
  gun.position.set(GX * S, (Z + GZ) * S, 0);
  g.add(gun);
  const q = parts(S);
  q.bev(0.4, 0, 3.0, 1.8, -1.0, 1.9, D, 0.3);
  q.tube([1.2, 0, 0], [4.6, 0, 0], 0.75, 0.7, M, 8);
  q.tube([4.6, 0, 0], [GUN_LENGTH - 0.9, 0, 0], 0.32, 0.32, K, 6);
  q.tube([GUN_LENGTH - 0.9, 0, 0], [GUN_LENGTH, 0, 0], 0.5, 0.5, G, 6);
  q.flush(gun, mat);

  // ---- main rotor: hub, four tapered blades with droop and accent tips ----
  const rg = new THREE.Group();
  rg.position.set(RX * S, (Z + RZ) * S, 0);
  g.add(rg);
  const h = parts(S);
  h.disc(0, 0, -0.1, 1.0, 1.5, D, 8, 1.2);
  h.disc(0, 0, 0.9, 0.35, 0.9, M, 8);
  const chord = (r) => 1.9 - 0.7 * (r - 1.5) / (R - 1.5), zr = (r) => 0.3 - 1.0 * (Math.max(0, r - 1.5) / (R - 1.5)) ** 1.6, th = (r) => 0.34 - 0.1 * (r - 1.5) / (R - 1.5);
  const seg = (q0, r0, r1, col) => {
    const pts = [];
    for (const r of [r0, r1]) for (const sg of [-1, 1]) for (const dz of [0, th(r)]) pts.push([r, (sg * chord(r)) / 2, zr(r) + dz]);
    q0.hull(pts, col);
  };
  for (let i = 0; i < 4; i++) h.at(0, 0, (i * Math.PI) / 2, 0, (b) => { seg(b, 1.0, 5.5, M); seg(b, 5.5, 11, G); seg(b, 11, 16.6, G); seg(b, 16.6, R, A); });
  h.flush(rg, mat);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ color: '#141414', transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }));
  disc.rotation.x = -Math.PI / 2; disc.scale.setScalar(R * S);
  rg.add(disc);

  // ---- tail rotor: hub and four blades (55 / 125 degrees apart), axle sideways ----
  const tr = new THREE.Group();
  tr.position.set(-30.4 * S, (Z + 8.4) * S, 1.0 * S);
  g.add(tr);
  const t = parts(S);
  t.tube([0, -0.15, 0], [0, 0.6, 0], 0.45, 0.4, D, 6);
  for (const deg of [27.5, 152.5, 207.5, 332.5]) {
    const a = (deg * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
    const blade = (r0, r1, col) => {
      const pts = [];
      for (const r of [r0, r1]) for (const c of [-1, 1]) for (const y of [0.2, 0.5]) { const w = (1.2 - 0.4 * (r - 0.5) / 4.5) / 2 * c; pts.push([r * ca - w * sa, y, r * sa + w * ca]); }
      t.hull(pts, col);
    };
    blade(0.4, 4.1, G); blade(4.1, 5.0, A);
  }
  t.flush(tr, mat);

  // called every frame after poseUnit: the chin gun kicks back with a shot (set, never accumulated)
  const pose = (u = {}) => { gun.position.x = (GX - 1.1 * Math.min(1, u.rc || 0)) * S; };
  const { eye } = buildCockpit({ g, mat, S, sh, x: 0.6, z: 7.85 }); // the pilot's eyes, rear seat
  return { rg, tr, gun, pose, eye };
}
