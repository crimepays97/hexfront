// model-halcon.js - the "Halcón" (Tier III, Drogenkartell), after Ben's picture of an H145M: a camouflaged light utility helicopter, round glazed nose,
// a deep cabin with sliding doors, two engines on top, a short tail boom with a fenestron (ducted tail rotor) and a tail plane, a four-blade main rotor,
// skids, stub wings with a gun pod and a rocket pod each, no national markings. A bribed army machine. Same return value as model-vostok.js:
// { rg, tr, gun, pose }. Units are field units (x forward, y sideways, z height); flying height as the Cobra.
import * as THREE from 'three';
import { parts, PAL } from './model-parts.js';

const Z = 26;
const GLASS = '#1c3340', HULL = '#59613f', HULL_L = '#6b7450', HULL_D = '#444b30', TAN = '#8d7f58', DARK = '#26291f', GREY = '#7d8074';
const STEEL = '#5b6064', LAMP = '#ffe2a0', RUST = '#5d4a2e', PANEL = '#4f5736', WIRE = '#1a1b17';
const RX = 0.5, RZ = 11.4, R = 19, GX = 12.2, GZ = 1.4;

export function buildHalcon({ g, mat, S, sh }) {
  const A = sh.C, K = PAL.BLACK, M = PAL.STEEL, G = PAL.GUN;
  const P = parts(S);
  const sec = (x, hw, zb, zt) => { const h = zt - zb; return [[x, -hw * 0.62, zb], [x, hw * 0.62, zb], [x, -hw, zb + 0.3 * h], [x, hw, zb + 0.3 * h], [x, -hw, zb + 0.72 * h], [x, hw, zb + 0.72 * h], [x, -hw * 0.66, zt], [x, hw * 0.66, zt]]; };
  const loft = (st, col) => { for (let i = 0; i < st.length - 1; i++) P.hull([...sec(...st[i]), ...sec(...st[i + 1])], col); };
  P.at(0, 0, 0, Z, () => {
    // cabin and nose, then the boom
    loft([[13.2, 0.7, 1.8, 4.4], [11.6, 2.0, 1.3, 6.2], [8, 2.9, 1.0, 8.4], [3, 3.2, 1.0, 8.8], [-3, 3.1, 1.3, 8.6], [-8, 2.5, 2.4, 8.0]], HULL);
    loft([[-8, 2.5, 2.4, 8.0], [-14, 1.5, 3.6, 7.2], [-23, 0.95, 4.6, 6.8]], HULL);
    // camouflage: tan patches, darker blotches
    for (const s of [-1, 1]) {
      P.hull([[6, s * 3.05, 2.4], [-1, s * 3.25, 2.6], [3, s * 3.2, 6.4], [-4, s * 3.1, 7.0]], TAN);
      P.hull([[10, s * 2.3, 3.0], [8, s * 2.9, 3.2], [9, s * 2.5, 6.6], [6, s * 3.0, 7.0]], HULL_D);
      P.hull([[-9, s * 2.0, 4.0], [-15, s * 1.3, 4.2], [-12, s * 1.55, 6.6], [-18, s * 1.1, 6.2]], TAN);
      P.box(-1.4, s * 3.3, 7.4, 0.3, 2.4, 3.8, HULL_D); P.box(-1.4, s * 3.5, 6.4, 0.3, 3.4, 2.6, GLASS); // sliding door with its window
      P.box(7.4, s * 3.0, 3.6, 0.3, 4.0, 2.8, GLASS); // cockpit side window
      P.box(2.2, s * 3.3, 1.0, 0.3, 3.8, 1.1, A); // the colour of the side
    }
    // glazed nose and windscreen
    P.hull([[12.8, -0.9, 3.0], [12.8, 0.9, 3.0], [10, -2.0, 3.4], [10, 2.0, 3.4], [11.4, -0.7, 5.6], [11.4, 0.7, 5.6], [8.6, -2.1, 8.2], [8.6, 2.1, 8.2]], GLASS);
    P.hull([[8.6, -2.4, 4.0], [8.6, 2.4, 4.0], [6.4, -3.1, 4.4], [6.4, 3.1, 4.4], [8.4, -2.0, 8.4], [8.4, 2.0, 8.4], [6.2, -2.6, 8.8], [6.2, 2.6, 8.8]], GLASS);
    // engine deck: two intakes and the gearbox fairing
    P.bev(-2, 0, 11, 5.6, 8.4, 2.2, HULL_L, 0.7);
    for (const s of [-1, 1]) { P.tube([3.4, s * 1.4, 10.7], [2.6, s * 1.4, 10.7], 1.1, 1.1, DARK, 8); P.tube([-7.6, s * 1.5, 9.2], [-10.4, s * 1.5, 9.6], 0.9, 0.6, M, 6); }
    P.bev(0.6, 0, 6, 3.4, 10.4, 2.0, HULL, 0.6);
    // tail boom stiffening and the tail plane, fin up and down
    P.hull([[-18, -0.4, 6.4], [-18, 0.4, 6.4], [-24.5, -0.35, 6.8], [-24.5, 0.35, 6.8], [-18.6, -0.3, 12], [-18.6, 0.3, 12], [-23.6, -0.3, 13.6], [-23.6, 0.3, 13.6]], HULL);
    P.box(-21.4, 0, 4.4, 9.6, 6.0, 0.4, HULL_D); // tail plane
    for (const s of [-1, 1]) P.box(-22.2, s * 4.8, 3.2, 0.4, 5.2, 2.6, A);
    P.box(-23.2, 0, 1.6, 0.3, 11.2, 1.2, A); // colour band on the fin
    // fenestron: a ring set into the fin, the blades turn in it
    P.tube([-24.1, -0.5, 10.4], [-24.1, 0.5, 10.4], 3.0, 3.0, DARK, 14); P.tube([-24.1, -0.55, 10.4], [-24.1, 0.55, 10.4], 2.3, 2.3, HULL_D, 14);
    // skids on struts
    for (const s of [-1, 1]) {
      P.tube([9, s * 3.9, -1.2], [-9, s * 3.9, -1.2], 0.38, 0.38, DARK, 6); P.tube([9, s * 3.9, -1.2], [10.6, s * 3.9, -0.4], 0.38, 0.3, DARK, 6);
      P.tube([4, s * 3.9, -1.2], [3.4, s * 2.7, 1.8], 0.3, 0.3, DARK, 5); P.tube([-5, s * 3.9, -1.2], [-5.6, s * 2.7, 1.8], 0.3, 0.3, DARK, 5);
    }
    // stub wings with a gun pod and a rocket pod each
    for (const s of [-1, 1]) {
      P.hull([[2.4, s * 3.0, 4.4], [-2.2, s * 3.0, 4.4], [1.8, s * 9.2, 4.2], [-1.0, s * 9.2, 4.2], [2.4, s * 3.0, 4.9], [-2.2, s * 3.0, 4.9], [1.8, s * 9.2, 4.6], [-1.0, s * 9.2, 4.6]], HULL_D);
      P.tube([5.2, s * 6.0, 3.0], [-2.6, s * 6.0, 3.0], 0.75, 0.75, DARK, 8); P.tube([5.2, s * 6.0, 3.0], [6.0, s * 6.0, 3.0], 0.75, 0.3, GREY, 8); // gun pod
      P.tube([4.4, s * 8.2, 3.2], [-2.2, s * 8.2, 3.2], 0.8, 0.8, HULL, 8); P.tube([4.4, s * 8.2, 3.2], [5.0, s * 8.2, 3.2], 0.8, 0.3, M, 8); // rocket pod
      for (const [dy, dz] of [[0.3, 0.3], [-0.3, 0.3], [0.3, -0.3], [-0.3, -0.3]]) P.tube([4.8, s * 8.2 + dy, 3.2 + dz], [5.1, s * 8.2 + dy, 3.2 + dz], 0.12, 0.12, K, 4);
    }
    // ---- details: panel lines, door handles, antennas, strobe, the nose sensor ball, lights, pitot, wire cutters, exhausts, cargo hook, seats ----
    for (const s of [-1, 1]) {
      for (const x of [-7, -4.6, 0.6, 4.6, 9]) P.box(x, s * 3.18, 0.25, 0.1, 2.6, 5.8, HULL_D); // panel lines down the cabin
      P.box(6.8, s * 3.2, 0.3, 0.3, 2.6, 5.4, HULL_D); P.box(-12, s * 1.9, 5.6, 0.1, 3.8, 3.2, HULL_D); // cockpit door line, boom hatch
      P.tube([4.4, s * 3.3, 5.4], [4.4, s * 3.5, 5.4], 0.16, 0.16, STEEL, 4); P.tube([-1.0, s * 3.4, 5.4], [-1.0, s * 3.6, 5.4], 0.2, 0.2, STEEL, 4); // door handles
      P.bev(-0.6, s * 3.4, 0.6, 0.5, 2.0, 0.8, DARK, 0.2); // a step
      P.bev(-5.6, s * 3.3, 3.8, 0.6, 3.0, 1.0, RUST, 0.25); // a worn sill
      P.box(-17.4, s * 1.0, 6.0, 0.2, 5.0, 1.6, PANEL); P.box(-10.6, s * 2.1, 3.6, 0.2, 3.8, 0.9, PANEL); // patched panels
      P.tube([-8.6, s * 1.2, 8.1], [-12, s * 1.1, 9.2], 0.25, 0.4, M, 6); P.tube([-12, s * 1.1, 9.2], [-12.7, s * 1.1, 9.2], 0.5, 0.5, DARK, 6); // exhaust stack
    }
    P.disc(8.8, 0, 3.2, 1.9, 1.5, DARK, 10); P.disc(8.8, 0, 3.2, 1.0, 1.6, GLASS, 10); // the nose sensor ball (thermal camera of the H145M)
    P.tube([10.4, 0, 1.7], [12.4, 0, 1.2], 0.18, 0.18, STEEL, 4); // pitot tube
    P.tube([6.4, 0, 9.0], [6.4, 0, 11.0], 0.18, 0.18, STEEL, 4); P.tube([6.4, 0, 11.0], [11.2, 0, 4.6], 0.1, 0.1, WIRE, 4); // wire cutter up front
    P.tube([-0.5, 0, 10.8], [-0.5, 0, 12.4], 0.2, 0.2, STEEL, 4); P.bev(-0.5, 0, 1.2, 0.8, 12.4, 0.5, A, 0.1); // the strobe on the mast
    P.tube([-9, 0, 8.0], [-9, 0, 9.4], 0.14, 0.14, STEEL, 4); // antenna
    P.tube([-9, 0, 9.4], [-21, 0, 6.8], 0.06, 0.06, WIRE, 4); // an antenna wire along the boom
    P.hull([[10, -1.1, 1.0], [10, 1.1, 1.0], [11.8, -0.8, 1.2], [11.8, 0.8, 1.2], [10, -1.0, 1.4], [10, 1.0, 1.4], [11.6, -0.7, 1.6], [11.6, 0.7, 1.6]], LAMP); // the landing light
    P.bev(0.4, 0, 1.4, 1.2, 1.0, 0.9, DARK, 0.2); P.tube([0.4, 0, 1.0], [0.4, 0, 0.1], 0.2, 0.2, STEEL, 4); // cargo hook
    for (const s of [-1, 1]) { P.bev(2.4, s * 1.1, 2.2, 1.6, 3.0, 1.8, DARK, 0.4); P.bev(-3.6, s * 1.4, 2.0, 1.6, 3.0, 1.8, DARK, 0.4); P.bev(6.6, s * 0.9, 1.8, 1.4, 3.2, 1.6, DARK, 0.4); } // seats behind the glass
    // main rotor mast with its swashplate and pitch links
    P.tube([RX, 0, 10.0], [RX, 0, 11.2], 0.5, 0.5, M, 8); P.tube([RX, 0, 10.4], [RX, 0, 10.9], 1.0, 1.0, DARK, 10);
    for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2; P.tube([RX + Math.cos(a) * 0.9, Math.sin(a) * 0.9, 10.7], [RX + Math.cos(a) * 1.2, Math.sin(a) * 1.2, 11.6], 0.07, 0.07, STEEL, 4); }
    // rivets along the tail boom seam
    for (let x = -10; x > -22; x -= 1.6) P.tube([x, 0.97 - 0.02 * (-10 - x), 6.6 - 0.05 * (-10 - x)], [x, 1.0 - 0.02 * (-10 - x), 6.6 - 0.05 * (-10 - x)], 0.07, 0.07, DARK, 3);
  });
  P.flush(g, mat);

  // ---- chin gun under the nose, turns to its target (aimed by the game), barrel along +x ----
  const gun = new THREE.Group();
  gun.position.set(GX * S, (Z + GZ) * S, 0);
  g.add(gun);
  const q = parts(S);
  q.bev(0.2, 0, 2.2, 1.4, -0.8, 1.5, DARK, 0.3);
  q.tube([1.0, 0, 0], [5.6, 0, 0], 0.32, 0.3, K, 8);
  q.tube([5.6, 0, 0], [6.4, 0, 0], 0.5, 0.5, G, 6);
  q.flush(gun, mat);

  // ---- main rotor: hub and four blades ----
  const rg = new THREE.Group();
  rg.position.set(RX * S, (Z + RZ) * S, 0);
  g.add(rg);
  const h = parts(S);
  h.disc(0, 0, -0.1, 1.0, 1.5, DARK, 8, 1.2);
  h.disc(0, 0, 0.8, 0.4, 0.9, M, 8);
  const chord = (r) => 1.6 - 0.5 * (r - 1.5) / (R - 1.5), zr = (r) => 0.3 - 0.8 * (Math.max(0, r - 1.5) / (R - 1.5)) ** 1.6, th = (r) => 0.3 - 0.08 * (r - 1.5) / (R - 1.5);
  const seg = (b, r0, r1, col) => { const pts = []; for (const r of [r0, r1]) for (const sg of [-1, 1]) for (const dz of [0, th(r)]) pts.push([r, (sg * chord(r)) / 2, zr(r) + dz]); b.hull(pts, col); };
  for (let i = 0; i < 4; i++) h.at(0, 0, (i * 2 * Math.PI) / 4, 0, (b) => { seg(b, 1.0, 5, M); seg(b, 5, 15, GREY); seg(b, 15, R, A); });
  h.flush(rg, mat);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ color: '#141414', transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }));
  disc.rotation.x = -Math.PI / 2; disc.scale.setScalar(R * S);
  rg.add(disc);

  // ---- fenestron blades: eight short blades in the ring, axle sideways ----
  const tr = new THREE.Group();
  tr.position.set(-24.1 * S, (Z + 10.4) * S, 0);
  g.add(tr);
  const t = parts(S);
  t.tube([0, -0.3, 0], [0, 0.3, 0], 0.5, 0.5, DARK, 6);
  for (let k = 0; k < 8; k++) {
    const a = (k * 2 * Math.PI) / 8, ca = Math.cos(a), sa = Math.sin(a);
    const pts = []; for (const r of [0.4, 2.7]) for (const c of [-1, 1]) for (const y of [-0.12, 0.12]) { const w = 0.3 * c; pts.push([r * ca - w * sa, y, r * sa + w * ca]); }
    t.hull(pts, G);
  }
  t.flush(tr, mat);

  const pose = (u = {}) => { gun.position.x = (GX - 0.8 * Math.min(1, u.rc || 0)) * S; };
  return { rg, tr, gun, pose };
}
