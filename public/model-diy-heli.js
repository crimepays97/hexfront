// model-diy-heli.js - the DIY helicopter of the Rebels (card 'dhe'), modelled on a home-built single-seat helicopter: an open frame of welded steel tubes,
// a bare engine behind the seat, a seated pilot (white helmet with dark visor, white T-shirt, jeans, boots), a two-blade main rotor on a mast, a long thin
// tail boom (truss of thin tubes) with a small two-blade tail rotor and a fin in the team colour, two skids. Improvised on top: jerry cans, camouflage patches,
// rivets, a diamond-plate floor, and a rotary minigun (six barrels) on a bracket under the pilot's feet, like the Mosquito's (`gun` tips, `spin` turns while it fires).
// Same hooks as the Cobra (model-heli.js): rg = main rotor, tr = tail rotor; crew (the pilot) carries userData.crew, so the wreck loses him.
// Units are field units (x forward, y sideways, z height).
import * as THREE from 'three';
import { buildCockpit } from './model-cockpit.js';
import { parts, PAL } from './model-parts.js';
import { pivotGroup } from './model-tank.js';
import * as KIT from './model-kit.js';
import { buildSoldier } from './model-soldier.js';

const Z = 26; // flying height (as the Cobra: the wreck and the flight height of render3d.js rely on it)
const RX = -3.5, RZ = 22.8, R = 15; // main rotor: x of the mast, height of the hub, radius
const TX = -31.6, TZ = 12.2; // tail rotor hub
const GX = 9, GZ = 3.0; // pivot of the minigun
// the pilot dresses like the Rebels' infantry (the Guerrilla, model-soldier.js guerrillaGear): light shirt, olive field jacket, dark trousers, curly hair, full beard, black beret with a red star
const GLASS = '#14181c', SHIRT = '#cfc9b6', JEANS = '#3b4048', BOOT = '#1c1a18', SKIN = '#d6a47c', HELM = '#1b1411', JACKET = '#59623f', BERET = '#0d0d0d', STAR = '#b02a24', GOLD = '#e8c040';
const SAND = '#a99a6a', OLV = '#5b6146', BRN = '#6b4a2a', CAN = '#8a2f22';

/** Builds the helicopter into group g. Returns { rg, tr, gun, spin } and pose(u, t, m). */
export function buildDiyHeli({ g, mat, S, sh, rank = '' }) {
  const A = sh.C, D = sh.D, K = PAL.BLACK, M = PAL.STEEL, G = PAL.GUN, RU = PAL.RUST;
  const P = parts(S);
  const tube = (a, b, r = 0.42, col = M) => P.tube(a, b, r, r, col, 6);

  P.at(0, 0, 0, Z, () => {
    // ---- skids: two long runners, upturned in front, on four legs ----
    for (const s of [-1, 1]) {
      tube([-9, s * 5, 0.4], [10, s * 5, 0.4], 0.5, M);
      tube([10, s * 5, 0.4], [13, s * 5, 3.0], 0.5, M);
      tube([-9, s * 5, 0.4], [-10.2, s * 5, 1.2], 0.5, M);
      tube([6.5, s * 5, 0.4], [6.5, s * 4.2, 5.0], 0.45, M); // front leg
      tube([-6.5, s * 5, 0.4], [-6.5, s * 4.2, 5.0], 0.45, M); // rear leg
      tube([6.5, s * 5, 0.4], [3.0, s * 4.2, 5.0], 0.32, RU); // slanted brace
      tube([-6.5, s * 5, 0.4], [-3.0, s * 4.2, 5.0], 0.32, RU);
    }
    // ---- floor frame: side rails and cross tubes, diamond-plate floor under the feet ----
    for (const s of [-1, 1]) tube([-9, s * 4.2, 5.0], [9.5, s * 4.2, 5.0], 0.45, M);
    for (const x of [-9, -3, 3, 9.5]) tube([x, -4.2, 5.0], [x, 4.2, 5.0], 0.42, M);
    P.bev(5.2, 0, 7.4, 5.4, 4.5, 0.4, PAL.STEEL, 0.1);
    for (const x of [2.2, 8.2]) for (const y of [-2.2, 2.2]) P.box(x, y, 0.5, 0.5, 4.9, 0.25, K); // rivets
    // ---- seat: pan and back, a camouflaged back cover ----
    P.bev(1.2, 0, 4.2, 4.2, 6.3, 0.9, OLV, 0.25);
    P.bev(-1.4, 0, 0.9, 4.6, 6.8, 7.2, OLV, 0.25);
    P.box(-1.95, -0.6, 0.12, 2.2, 8.0, 2.6, SAND); P.box(-1.95, 1.2, 0.12, 1.6, 11.2, 2.4, BRN);
    for (const s of [-1, 1]) tube([-1.4, s * 2.1, 7.0], [-5.5, s * 3.6, 5.1], 0.35, M); // seat struts
    // ---- mast with A-frame ----
    tube([RX, 0, 5.0], [RX, 0, RZ - 0.2], 0.6, M);
    for (const s of [-1, 1]) {
      tube([-9, s * 4.2, 5.0], [RX, s * 0.3, RZ - 3], 0.42, M); // rear leg of the A
      tube([-0.5, s * 4.4, 5.2], [RX, s * 0.3, RZ - 5.5], 0.4, M); // front brace
      tube([-6.0, s * 4.2, 5.0], [-6.0, s * 4.2, 11.5], 0.32, RU); // short post for the cans
    }
    tube([-6.0, -4.2, 11.5], [-6.0, 4.2, 11.5], 0.32, RU); // cross tube over the engine
    tube([-9, -4.2, 5.0], [-9, 4.2, 5.0], 0.3, M);
    P.disc(RX, 0, RZ - 0.7, 0.5, 1.4, A, 8); // collar of the rotor head, team colour
    P.disc(RX, 0, RZ - 0.2, 0.7, 0.9, K, 8);
    P.disc(RX, 0, 12.2, 0.6, 2.1, K, 10); // belt pulley on the mast
    for (const s of [-1, 1]) { P.box(RX - 0.3, s * 0.9, 0.15, 0.15, 10.5, 0.2, A); tube([RX, 0, 12.5], [RX, s * 1.5, 15.0], 0.18, G); }

    // ---- engine behind the seat: block, two cylinder heads, carburettor, exhaust with bent pipe ----
    P.bev(-6.6, 0, 5.0, 5.6, 5.4, 5.6, G, 0.5);
    for (const s of [-1, 1]) { P.bev(-6.6, s * 3.6, 3.4, 2.4, 7.0, 3.2, RU, 0.4); P.tube([-6.6, s * 4.8, 7.0], [-6.6, s * 4.8, 10.2], 1.0, 0.6, M, 8); }
    P.bev(-3.6, 0, 1.4, 1.8, 7.4, 1.8, M, 0.3); // carburettor
    P.disc(-6.6, 0, 11.0, 0.3, 1.2, K, 8);
    for (const s of [-1, 1]) {
      tube([-6.6, s * 4.4, 7.4], [-10.0, s * 5.4, 7.6], 0.7, RU);
      tube([-10.0, s * 5.4, 7.6], [-12.5, s * 5.2, 5.4], 0.7, RU);
      P.tube([-12.5, s * 5.2, 5.4], [-13.5, s * 5.2, 5.0], 0.8, 0.55, K, 6);
    }
    // ---- jerry cans lashed to the frame (one olive, one red), straps, one more on the right rail ----
    for (const [y, col] of [[-4.9, OLV], [4.9, CAN]]) {
      P.bev(-2.0, y, 2.2, 1.7, 5.4, 3.8, col, 0.25);
      P.box(-2.0, y, 0.8, 0.5, 9.2, 0.7, K);
      P.box(-2.0, y, 2.3, 1.8, 7.0, 0.2, K);
    }
    P.bev(2.6, 4.9, 1.6, 1.4, 5.5, 3.0, SAND, 0.2);
    // ---- camouflage patches welded and tied onto the frame ----
    P.box(5.1, 4.28, 2.8, 0.14, 4.45, 0.9, OLV); P.box(0.2, -4.28, 2.2, 0.14, 4.5, 0.8, SAND); P.box(-4.5, 4.3, 3.0, 0.14, 4.6, 0.7, BRN);
    P.box(-0.2, 3.0, 1.0, 0.1, 6.4, 0.3, SAND);

    // ---- gun bracket (static): two struts from the floor cross tube down to the cradle of the minigun ----
    for (const s of [-1, 1]) tube([7.5, s * 2.4, 5.0], [GX + 0.4, s * 1.0, GZ + 0.4], 0.4, M);
    tube([GX, -2.0, GZ - 0.2], [GX, 2.0, GZ - 0.2], 0.5, K);
    tube([9.5, -4.2, 5.0], [GX + 0.4, -1.0, GZ + 0.4], 0.3, RU);

    // ---- tail boom: a truss of thin tubes with cross braces, wires to the mast ----
    tube([-9, 0, 10.4], [TX + 1.0, 0, TZ - 0.4], 0.6, M);
    for (const s of [-1, 1]) tube([-9.5, s * 1.0, 8.6], [TX + 1.2, s * 0.35, TZ - 1.4], 0.32, M);
    const bz = (x, k) => 10.4 + ((-9 - x) / (-(TX + 1.0) - 9)) * (TZ - 0.4 - 10.4) - k; // height of the upper tube at x, minus k
    const bl = (x, s) => [x, s * (1.0 - 0.65 * ((-9 - x) / (-(TX + 1.0) - 9))), 8.6 + ((-9.5 - x) / (-(TX + 1.2) - 9.5)) * (TZ - 1.4 - 8.6)];
    for (let i = 0; i < 6; i++) {
      const x0 = -10 - i * 3.6, x1 = x0 - 3.6;
      for (const s of [-1, 1]) tube(bl(x0, s), [x1, 0, bz(x1, 0)], 0.2, i % 2 ? RU : M);
    }
    tube([RX, 0, 20.0], [-21, 0, 11.6], 0.16, K); tube([RX, 0, 17.0], [-14, 0, 10.8], 0.16, K); // wires
    // gearbox of the tail rotor and fin (team colour with a camouflage patch), stabiliser
    P.bev(TX + 0.6, 0, 2.0, 1.4, TZ - 1.4, 2.2, G, 0.25);
    P.profile([[-27.0, 10.5], [-29.0, 18.0], [-32.8, 18.0], [-33.4, 10.0]], -0.22, 0.22, A);
    P.box(-30.6, 0.3, 2.2, 0.1, 13.0, 1.9, OLV); P.box(-31.2, -0.3, 1.8, 0.1, 15.0, 1.5, SAND);
    P.hull([[-28.0, -4.2, 10.3], [-30.4, -4.2, 10.3], [-27.0, 0, 10.3], [-31.0, 0, 10.3], [-28.0, 4.2, 10.3], [-30.4, 4.2, 10.3], [-28.0, -4.2, 10.7], [-30.4, -4.2, 10.7], [-27.0, 0, 10.7], [-31.0, 0, 10.7], [-28.0, 4.2, 10.7], [-30.4, 4.2, 10.7]], A);
    tube([-33.2, 0, 10.0], [-34.2, 0, 9.0], 0.5, M); // tail skid stub
  });
  P.flush(g, mat);
  KIT.detail(g, mat, S, 0, 'dhe-detail', sh, (p) => p.at(0, 0, 0, Z, () => {
    // weld clamps where the tubes meet, hose clamps, diamond plate
    for (const x of [-9, -3, 3, 9.5]) for (const s of [-1, 1]) p.tube([x - 0.45, s * 4.2, 5], [x + 0.45, s * 4.2, 5], 0.68, 0.68, '#6a5a44', 10);
    for (const s of [-1, 1]) for (const x of [-6.5, 6.5]) { p.tube([x, s * 4.85, 1], [x, s * 4.75, 1.9], 0.68, 0.68, KIT.STEEL, 10); KIT.boltRing(p, x, s * 5.5, 0.4, 0.3, 4, s, KIT.STEEL, 0.14); }
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) p.tube([2.2 + i * 1.2, -2 + j * 1.35, 4.92], [2.7 + i * 1.2, -1.7 + j * 1.35 - (i % 2) * 0.5, 4.92], 0.13, 0.13, KIT.STEEL, 4);
    // engine: cooling fins, spark plug leads, fuel line, belt
    for (let z = 6; z < 10.8; z += 0.75) p.box(-6.6, 0, 5.4, 6, z, 0.18, '#22282b');
    for (const s of [-1, 1]) {
      for (let z = 7.3; z < 10; z += 0.55) p.disc(-6.6, s * 4.8, z, 0.2, 1.35, KIT.STEEL_D, 12);
      p.tube([-6.6, s * 4.8, 10.2], [-6.6, s * 4.8, 10.9], 0.3, 0.2, '#d9d4c4', 8); p.tube([-6.6, s * 4.8, 10.9], [-4.6, s * 1.6, 11.6], 0.14, 0.14, KIT.RED, 5); p.tube([-4.6, s * 1.6, 11.6], [-4, 0, 9.4], 0.14, 0.14, KIT.RED, 5);
      for (let i = 0; i < 6; i++) p.tube([-10.2 - i * 0.4, s * 5.4, 7.55 - i * 0.36], [-10.35 - i * 0.4, s * 5.4, 7.4 - i * 0.36], 0.9, 0.9, '#8a6a3c', 8); // wrapped exhaust
    }
    p.tube([-2, -4.9, 9.4], [-3.6, -1.6, 9.8], 0.16, 0.16, '#c9a23c', 6); p.tube([-3.6, -1.6, 9.8], [-3.6, 0, 9.3], 0.16, 0.16, '#c9a23c', 6);
    p.disc(RX, 0, 12.0, 1.0, 2.4, '#1c1c1c', 18); KIT.boltRing(p, RX, 0, 12.5, 1.4, 6, 1, KIT.STEEL, 0.2);
    // jerry cans with their pressed crosses, rope coil, tool roll
    KIT.jerrycan(p, -2, -6.3, 5.4, 0, '#5b6146', 0.8); KIT.jerrycan(p, 3.4, -5.9, 5.4, 0, '#a99a6a', 0.7);
    KIT.ammoCan(p, 4, 5.4, 8.6, 0.1); KIT.ammoCan(p, 0.8, 5.4, 8.6, -0.15, '#6b4a2a');
    KIT.tarp(p, [-9.6, -3.6, 12.2], [-9.6, 3.6, 12.2], 1.1, '#8c8663');
    // landing lamp, mirrors, pitot wire, tail light and prayer ribbons
    KIT.headlight(p, 11.4, -4.4, 5.8, 1.1, '#2f3436', true);
    p.tube([9.5, 4.2, 5], [10.4, 6.2, 11.6], 0.18, 0.18, KIT.STEEL_D, 6); p.bev(10.5, 6.5, 0.6, 1.8, 11.4, 1.8, KIT.STEEL_D, 0.2); p.box(10.18, 6.5, 0.08, 1.4, 11.6, 1.4, '#9db4bd');
    p.tube([13, -5, 3], [13.6, -5, 5.4], 0.12, 0.12, KIT.STEEL, 5);
    for (let i = 0; i < 5; i++) p.hull([[-33.6 - i * 0.2, -0.05, 9.4 - i * 0.55], [-34.6 - i * 0.2, 0.05, 9.2 - i * 0.55], [-34.2 - i * 0.2, 0, 8.6 - i * 0.55]], i % 2 ? A : '#d8cdb0');
    KIT.antenna(p, -12, 0, 10.8, 9, -0.35);
    // rivets along the fin, chipped paint
    KIT.rivets(p, [-28, 0.25, 11.2], [-29.6, 0.25, 17], 8, [0, 1, 0], '#2f3436', 0.16); KIT.rivets(p, [-32.6, 0.25, 11.2], [-32.4, 0.25, 17], 8, [0, 1, 0], '#2f3436', 0.16);
    KIT.chips(p, 'side', -32.5, -28, 11, 17, 0.27, 8, [KIT.RUST, '#d8cdb0'], 51, 0.6);
    KIT.chips(p, 'side', -8.6, -4.6, 6, 10.4, 2.83, 8, [KIT.RUST, '#5a3823'], 57, 0.6);
  }));

  // ---- the pilot: seated, hands on the stick and the lever; separate group so that the wreck drops him ----
  const pg = new THREE.Group();
  pg.userData.crew = true;
  g.add(pg);
  const q = parts(S);
  q.at(0, 0, 0, Z, () => {
    q.tube([4.5, 0, 5.2], [5.2, 0.4, 11.4], 0.28, 0.28, K, 8); q.box(5.2, 0.4, 0.8, 0.8, 11.0, 0.9, K); // cyclic stick and grip
    q.tube([1.9, -3.5, 6.4], [1.9, -3.2, 9.5], 0.22, 0.22, K, 8); // collective lever
    q.bev(0.7, 0, 3.6, 4.4, 5.2, 1.4, '#4a3a26', 0.35); q.bev(-1.2, 0, 1.0, 4.2, 6.4, 7.0, '#4a3a26', 0.35); // the seat and its back
    for (const s of [-1, 1]) q.tube([-1.2, s * 1.9, 5.0], [-1.2, s * 1.9, 13.2], 0.3, 0.3, M, 8);
  });
  const man = new THREE.Group(); man.position.set(0.8 * S, (Z - 1) * S, 0); pg.add(man);
  const d = buildSoldier({ g: man, mat, S, sh, armed: false, weapon: 'pil' + rank, grip: [[4.4, 0.4, 12.0], [1.1, -3.2, 10.6]] });
  for (const l of d.legs) { l.hip.rotation.set(0, 0, 1.8); l.knee.rotation.z = -1.05; l.foot.rotation.set(0, 0, -0.75); } // sitting, feet on the plate
  q.flush(pg, mat);

  // ---- minigun: six barrels on a spinning shaft; `gun` tips, `spin` turns (as the Mosquito's) ----
  const pv = [GX, 0, Z + GZ], gun = pivotGroup(g, pv, pv, S), spin = pivotGroup(gun.I, pv, pv, S);
  const gn = parts(S);
  gn.at(0, 0, 0, Z, () => {
    gn.bev(GX + 1.4, 0, 3.6, 3.4, GZ - 1.7, 3.4, G, 0.45); // housing
    gn.bev(GX + 0.4, 0, 1.2, 4.2, GZ - 0.6, 1.2, M, 0.25); // trunnion block
    gn.tube([GX + 0.4, -2.9, GZ - 0.6], [GX + 3.6, -2.9, GZ - 0.6], 1.5, 1.5, PAL.OLIVE_D, 8); gn.tube([GX + 3.6, -2.9, GZ - 0.6], [GX + 3.9, -2.9, GZ - 0.6], 1.2, 1.2, K, 8); // ammunition drum
    gn.tube([GX + 2.4, -2.2, GZ - 0.4], [GX + 1.4, -0.7, GZ + 0.2], 0.5, 0.5, M, 6); // feed chute
    gn.bev(GX + 2.2, 0, 1.6, 1.6, GZ + 1.4, 0.7, RU, 0.2); // a patched cover
  });
  gn.flush(gun.I, mat);
  const br = parts(S);
  br.at(0, 0, 0, Z, () => {
    for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3, y = Math.cos(a) * 1.15, z = GZ + Math.sin(a) * 1.15; br.tube([GX + 3.2, y, z], [GX + 17.5, y, z], 0.3, 0.3, i % 2 ? K : G, 5); }
    br.tube([GX + 3.2, 0, GZ], [GX + 17, 0, GZ], 0.5, 0.5, PAL.OLIVE_D, 6); // the shaft
    for (const x of [GX + 6.5, GX + 11, GX + 16]) br.tube([x, 0, GZ], [x + 0.8, 0, GZ], 1.65, 1.65, M, 8); // the clamps that hold the barrels
  });
  br.flush(spin.I, mat);

  // ---- main rotor: hub and two tapered blades with a little droop, team colour at the tips ----
  const rg = new THREE.Group();
  rg.position.set(RX * S, (Z + RZ) * S, 0);
  g.add(rg);
  const h = parts(S);
  h.disc(0, 0, -0.1, 0.7, 1.3, G, 8, 1.1);
  h.disc(0, 0, 0.6, 0.35, 0.7, M, 8);
  const chord = (r) => 1.7 - 0.6 * (r - 1) / (R - 1), zr = (r) => 0.1 - 0.7 * (Math.max(0, r - 1) / (R - 1)) ** 1.6, th = 0.26;
  const seg = (b, r0, r1, col) => {
    const pts = [];
    for (const r of [r0, r1]) for (const sg of [-1, 1]) for (const dz of [0, th]) pts.push([r, (sg * chord(r)) / 2, zr(r) + dz]);
    b.hull(pts, col);
  };
  for (let i = 0; i < 2; i++) h.at(0, 0, i * Math.PI, 0, (b) => { seg(b, 0.8, 4.5, M); seg(b, 4.5, 11, G); seg(b, 11, 13.6, G); seg(b, 13.6, R, A); });
  h.flush(rg, mat);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ color: '#141414', transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide }));
  disc.rotation.x = -Math.PI / 2; disc.scale.setScalar(R * S);
  rg.add(disc);

  // ---- tail rotor: two small blades, axle sideways (as the Cobra's) ----
  const tr = new THREE.Group();
  tr.position.set(TX * S, (Z + TZ) * S, 1.1 * S);
  g.add(tr);
  const t = parts(S);
  t.tube([0, -0.4, 0], [0, 0.5, 0], 0.45, 0.4, K, 6);
  for (const deg of [20, 200]) {
    const a = (deg * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
    const blade = (r0, r1, col) => {
      const pts = [];
      for (const r of [r0, r1]) for (const c of [-1, 1]) for (const y of [0.15, 0.4]) { const w = (1.0 - 0.3 * (r - 0.4) / 4) / 2 * c; pts.push([r * ca - w * sa, y, r * sa + w * ca]); }
      t.hull(pts, col);
    };
    blade(0.4, 3.4, G); blade(3.4, 4.4, A);
  }
  t.flush(tr, mat);
  // the Cobra's tail rotor pivot has a disc too: none here, the blades blur on their own

  // the gun kicks back a little with a shot (set, never accumulated); the whole frame shakes a touch while it fires
  rg.userData.noJunk = tr.userData.noJunk = true; // the repaired look (model-improv.js) leaves the rotors alone
  const pose = (u = {}) => { gun.G.position.x = (GX - 0.8 * Math.min(1, u.rc || 0)) * S; };
  const { eye } = buildCockpit({ g, mat, S, x: 3.9, z: 16.3, bare: true }); // open helicopter: the eye sits just in front of the pilot's face
  return { rg, tr, gun: gun.G, spin: spin.G, pose, eye };
}
