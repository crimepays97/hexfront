// model-vostok.js - the "Vostok-7" (Tier III, Krasny Vektor), after Bene's pictures of a Mi-24/Mi-35 "Hind": a deep, rounded fuselage with the
// double-bubble tandem cockpit (gunner low in front, pilot raised behind), two engines side by side on top of the cabin with round intakes, short stub
// wings carrying two rocket pods each, a long tail boom with a swept fin and a three-blade tail rotor, a five-blade main rotor, a chin gun under the nose.
// Built like model-heli.js (the Cobra): same return value { rg, tr, gun, pose }, same flying height and gun pivot logic. Units are field units
// (x forward, y sideways, z height).
import * as THREE from 'three';
import { buildCockpit } from './model-cockpit.js';
import { parts, PAL, sand } from './model-parts.js';

const Z = 26; // flying height (the same as the Cobra)
const GLASS = '#1a3340', HULL = sand('#6d7266', 0.5), HULL_L = sand('#7d8174', 0.5), HULL_D = sand('#585d52', 0.5), CAMO = sand('#4f5a43', 0.5), GREY = '#8a8d86';
const RX = -2.0, RZ = 12.6, R = 21; // main rotor: x of the mast, height of the hub, radius
const GX = 11.5, GZ = 1.0; // pivot of the chin gun

/** Builds the gunship into group g. Returns { rg } (main rotor, turned every frame), { tr } (tail rotor), { gun } and pose(u). */
export function buildVostok({ g, mat, S, sh }) {
  const A = sh.C, D = sh.D, K = PAL.BLACK, M = PAL.STEEL, G = PAL.GUN;
  const P = parts(S);
  const sec = (x, hw, zb, zt, cy = 0) => {
    const h = zt - zb;
    return [[x, cy - hw * 0.6, zb], [x, cy + hw * 0.6, zb], [x, cy - hw, zb + 0.3 * h], [x, cy + hw, zb + 0.3 * h], [x, cy - hw, zb + 0.7 * h], [x, cy + hw, zb + 0.7 * h], [x, cy - hw * 0.62, zt], [x, cy + hw * 0.62, zt]];
  };
  const loft = (st, col, cy = 0) => { for (let i = 0; i < st.length - 1; i++) P.hull([...sec(...st[i], cy), ...sec(...st[i + 1], cy)], col); };
  const bubble = (x0, x1, zb, zt, hw0, hw1) => P.hull([[x0, -hw0, zb], [x0, hw0, zb], [x1, -hw1, zb], [x1, hw1, zb], [x0, -hw0 * 0.55, zt], [x0, hw0 * 0.55, zt], [x1, -hw1 * 0.55, zt - 0.3], [x1, hw1 * 0.55, zt - 0.3]], GLASS);

  P.at(0, 0, 0, Z, () => {
    // ---- fuselage: round nose, deep cabin, tapering into the tail boom ----
    loft([[13.5, 0.6, 2.4, 3.6], [11.5, 1.7, 1.8, 5.2], [8, 2.3, 1.5, 5.8], [4, 2.6, 1.5, 6.6], [-1, 2.7, 1.6, 8.0], [-7, 2.5, 2.2, 8.4], [-12, 1.7, 3.2, 7.6]], HULL);
    loft([[-12, 1.7, 3.2, 7.6], [-20, 1.15, 4.0, 7.2], [-31, 0.7, 4.8, 7.4]], HULL);
    P.hull([[11.5, -1.0, 1.55], [11.5, 1.0, 1.55], [-6, -1.2, 1.9], [-6, 1.2, 1.9], [11.5, -0.7, 1.85], [11.5, 0.7, 1.85], [-6, -0.9, 2.15], [-6, 0.9, 2.15]], D); // belly strip
    for (const s of [-1, 1]) {
      P.hull([[-9, s * 2.55, 3.4], [-1.5, s * 2.75, 4.0], [-9, s * 2.5, 7.6], [-1.5, s * 2.7, 7.8]], CAMO); // a camouflage patch along the cabin
      P.box(5.6, s * 2.62, 3.6, 0.3, 3.0, 2.4, D); // door
      P.box(-4.4, s * 2.78, 3.6, 0.3, 2.2, 1.6, GLASS); // cabin window
      P.box(2.4, s * 2.7, 0.9, 0.3, 4.4, 1.0, A); // the colour of the side
    }
    P.box(0.8, 0, 7.4, 0.8, 7.0, 0.35, A); // spine accent behind the cockpit
    // ---- tandem cockpit: the gunner's bubble low in front, the pilot's raised behind ----
    bubble(12.0, 8.2, 3.9, 6.9, 1.3, 1.8);
    bubble(7.0, 2.4, 5.1, 8.9, 1.6, 2.2);
    P.box(9.4, 0, 0.5, 2.6, 6.7, 1.0, D); P.box(4.8, 0, 0.5, 2.8, 8.7, 1.0, D); // roof frames
    P.box(5.4, 0, 0.3, 4.2, 5.0, 1.6, D); // armoured plate between the crew
    for (const [x, z] of [[9.7, 4.2], [4.4, 5.4]]) { // the two men: dark visors in the colour of their helmets
      P.bev(x, 0, 1.2, 1.7, z + 1.0, 1.1, A, 0.3); P.box(x + 0.5, 0, 0.3, 1.0, z + 1.4, 0.45, K);
    }
    // ---- nose sensor and chin mount ----
    P.bev(12.9, 0, 2.2, 1.7, 2.6, 1.7, D, 0.3); P.box(13.9, -0.5, 0.4, 0.5, 2.9, 0.5, GLASS); P.box(13.9, 0.5, 0.4, 0.5, 3.4, 0.5, GLASS);
    P.hull([[9.0, -0.9, 0.9], [9.0, 0.9, 0.9], [12.6, -0.9, 0.9], [12.6, 0.9, 0.9], [9.3, -0.7, 1.8], [9.3, 0.7, 1.8], [12.3, -0.7, 1.8], [12.3, 0.7, 1.8]], D);
    // ---- two engines side by side on the roof, round intakes in front, exhausts behind, a dust filter on each ----
    for (const s of [-1, 1]) {
      const cy = s * 1.9;
      P.tube([-1.0, cy, 9.0], [-10.0, cy, 9.0], 1.55, 1.3, HULL_L, 10);
      P.tube([-0.2, cy, 9.0], [-1.0, cy, 9.0], 1.7, 1.55, K, 10); // intake lip
      P.tube([-10.0, cy, 9.0], [-12.6, cy, 8.6], 1.0, 0.7, K, 8); P.tube([-12.6, cy, 8.6], [-13.0, cy, 8.5], 0.65, 0.5, D, 8); // exhaust
      P.tube([-3.0, cy, 9.0], [-3.6, cy, 9.0], 1.62, 1.62, A, 10); // team ring round the engine
      P.hull([[-0.5, s * 3.0, 7.8], [-2.6, s * 3.0, 7.8], [-0.5, s * 3.3, 9.0], [-2.6, s * 3.3, 9.0], [-0.5, s * 2.6, 9.4], [-2.6, s * 2.6, 9.4]], D); // filter housing
    }
    P.hull([[-5.4, -1.8, 9.8], [-5.4, 1.8, 9.8], [0.4, -1.8, 9.8], [0.4, 1.8, 9.8], [-4.4, -0.9, 11.2], [-4.4, 0.9, 11.2], [-0.4, -0.9, 11.2], [-0.4, 0.9, 11.2]], D); // gearbox fairing
    P.tube([RX, 0, 11.0], [RX, 0, RZ - 0.1], 0.6, 0.5, K, 8);
    // ---- stub wings with two rocket pods each ----
    for (const s of [-1, 1]) {
      const w = (x, y, z) => [x, s * y, z];
      P.hull([w(2.6, 2.4, 4.4), w(-3.2, 2.4, 4.4), w(1.6, 10.6, 3.6), w(-2.2, 10.6, 3.6), w(2.6, 2.4, 4.9), w(-3.2, 2.4, 4.9), w(1.6, 10.6, 4.1), w(-2.2, 10.6, 4.1)], HULL_L);
      P.box(-0.3, s * 10.6, 0.5, 0.5, 3.8, 0.6, A); // wing tip
      for (const y of [5.0, 8.3]) { // a pod under the wing: a tube cluster with dark mouths
        P.box(-0.1, s * y, 2.0, 0.5, 3.3, 0.9, D); // pylon
        P.tube([-3.0, s * y, 2.5], [4.4, s * y, 2.5], 1.25, 1.25, CAMO, 8);
        P.tube([-3.9, s * y, 2.5], [-3.0, s * y, 2.5], 0.6, 1.25, M, 8); // rear cone
        P.tube([4.4, s * y, 2.5], [4.7, s * y, 2.5], 1.1, 1.1, K, 8); // mouths
        for (const [dy, dz] of [[0, 0.55], [0.5, -0.3], [-0.5, -0.3]]) P.tube([4.6, s * y + dy, 2.5 + dz], [4.9, s * y + dy, 2.5 + dz], 0.3, 0.3, G, 5);
        P.tube([1.0, s * y, 2.5], [1.6, s * y, 2.5], 1.32, 1.32, A, 8); // band in the team colour
      }
    }
    // ---- tail: swept fin with a gearbox on its tip, one stabiliser each side, tail rotor mount ----
    P.profile([[-26, 7.2], [-28.2, 15.4], [-31.4, 15.6], [-32.2, 13.4], [-31.8, 7.0]], -0.3, 0.3, HULL);
    P.profile([[-28.2, 14.4], [-28.2, 15.4], [-31.4, 15.6], [-31.7, 14.4]], -0.34, 0.34, A);
    P.bev(-31.6, 0.9, 2.0, 1.4, 12.0, 2.4, D, 0.3); // tail rotor gearbox
    for (const s of [-1, 1]) P.hull([[-25, 0, 5.8], [-28.6, 0, 5.8], [-26.2, s * 5.4, 5.6], [-28.0, s * 5.4, 5.6], [-25, 0, 6.2], [-28.6, 0, 6.2], [-26.2, s * 5.4, 6.0], [-28.0, s * 5.4, 6.0]], HULL_D);
    // ---- landing gear: two main legs with wheels under the wing roots, a nose wheel, a tail skid ----
    for (const s of [-1, 1]) {
      P.tube([-0.2, s * 2.4, 3.2], [-0.6, s * 3.8, -0.4], 0.32, 0.32, M, 6);
      P.tube([-0.6, s * 3.8 - 0.5, -0.9], [-0.6, s * 3.8 + 0.5, -0.9], 1.05, 1.05, K, 10); P.tube([-0.6, s * 3.8 - 0.56, -0.9], [-0.6, s * 3.8 + 0.56, -0.9], 0.5, 0.5, M, 8);
    }
    P.tube([8.6, 0, 2.2], [9.4, 0, -0.5], 0.3, 0.3, M, 6); P.tube([9.4, -0.4, -0.8], [9.4, 0.4, -0.8], 0.8, 0.8, K, 10);
    P.tube([-24, 0, 5.6], [-26.2, 0, 0.8], 0.3, 0.3, M, 6); P.tube([-26.2, -0.3, 0.6], [-26.2, 0.3, 0.6], 0.5, 0.5, K, 8);
  });
  P.flush(g, mat);

  // ---- chin gun: turns to its target (aimed by the game), barrel along +x ----
  const gun = new THREE.Group();
  gun.position.set(GX * S, (Z + GZ) * S, 0);
  g.add(gun);
  const q = parts(S);
  q.bev(0.2, 0, 2.6, 1.6, -0.9, 1.7, D, 0.3);
  q.tube([1.0, 0, 0], [4.4, 0, 0], 0.7, 0.65, M, 8);
  for (const [dy, dz] of [[0.25, 0.25], [-0.25, 0.25], [0.25, -0.25], [-0.25, -0.25]]) q.tube([4.4, dy, dz], [9.1, dy, dz], 0.16, 0.16, K, 5); // four barrels
  q.tube([9.1, 0, 0], [10, 0, 0], 0.5, 0.5, G, 6);
  q.flush(gun, mat);

  // ---- main rotor: hub and five tapered blades ----
  const rg = new THREE.Group();
  rg.position.set(RX * S, (Z + RZ) * S, 0);
  g.add(rg);
  const h = parts(S);
  h.disc(0, 0, -0.1, 1.1, 1.6, D, 8, 1.3);
  h.disc(0, 0, 0.9, 0.4, 1.0, M, 8);
  const chord = (r) => 1.8 - 0.55 * (r - 1.5) / (R - 1.5), zr = (r) => 0.3 - 0.9 * (Math.max(0, r - 1.5) / (R - 1.5)) ** 1.6, th = (r) => 0.32 - 0.09 * (r - 1.5) / (R - 1.5);
  const seg = (q0, r0, r1, col) => {
    const pts = [];
    for (const r of [r0, r1]) for (const sg of [-1, 1]) for (const dz of [0, th(r)]) pts.push([r, (sg * chord(r)) / 2, zr(r) + dz]);
    q0.hull(pts, col);
  };
  for (let i = 0; i < 5; i++) h.at(0, 0, (i * 2 * Math.PI) / 5, 0, (b) => { seg(b, 1.0, 5.5, M); seg(b, 5.5, 13, GREY); seg(b, 13, 19, GREY); seg(b, 19, R, A); });
  h.flush(rg, mat);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ color: '#141414', transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }));
  disc.rotation.x = -Math.PI / 2; disc.scale.setScalar(R * S);
  rg.add(disc);

  // ---- tail rotor: hub and three blades, axle sideways, on the fin's gearbox ----
  const tr = new THREE.Group();
  tr.position.set(-31.6 * S, (Z + 12.0) * S, 1.9 * S);
  g.add(tr);
  const t = parts(S);
  t.tube([0, -0.15, 0], [0, 0.6, 0], 0.5, 0.45, D, 6);
  for (const deg of [90, 210, 330]) {
    const a = (deg * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
    const blade = (r0, r1, col) => {
      const pts = [];
      for (const r of [r0, r1]) for (const c of [-1, 1]) for (const y of [0.2, 0.5]) { const w = (1.3 - 0.4 * (r - 0.5) / 4.5) / 2 * c; pts.push([r * ca - w * sa, y, r * sa + w * ca]); }
      t.hull(pts, col);
    };
    blade(0.4, 4.2, G); blade(4.2, 5.2, A);
  }
  t.flush(tr, mat);

  // called every frame after poseUnit: the chin gun kicks back with a shot (set, never accumulated)
  const pose = (u = {}) => { gun.position.x = (GX - 1.1 * Math.min(1, u.rc || 0)) * S; };
  const { eye } = buildCockpit({ g, mat, S, sh, x: 5.15, z: 7.0 }); // the pilot's eyes, raised rear seat
  return { rg, tr, gun, pose, eye };
}
