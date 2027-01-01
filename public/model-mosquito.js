// model-mosquito.js - the "Mosquito" (card 'mini', Terra Firma), after the French AMX-10 RC (rebuilt 22.12.2026 for Bene): a wheeled hull like a boat with a
// long sloped bow and its folded trim vane, three wheels a side on trailing arms, a low angular turret, in place of the cannon a six-barrel minigun in an
// open cradle with its ammunition chute. Camouflage in two dusty tones, the team shows as small marks only. Same size as before (BODY in sim.js).
// Units are field units: x forward, y sideways, z height. Interface: { tg, bg, ec, es, wheels, gun, spin, fixed, pose }: gun tips up at aircraft, spin turns
// the barrels while it fires, fixed: the turret swings against the hull by u.go (MINIG in sim.js).
import * as THREE from 'three';
import { PERF } from './perf.js';
import { solid, wheelSet, sand, PAL } from './model-parts.js';
import { both, dice, face, tyre } from './model-detail.js';
import { commander, poseCommander, pivotGroup } from './model-tank.js';

const BODY = sand('#6b7049', 0.42), BODY_L = sand('#7f8259', 0.45), BODY_D = sand('#565a3d', 0.32), CAMO = sand('#5b452f', 0.22), CAMO_G = sand('#3d442e', 0.16), SEAM = '#4d4d38', BOLT = '#55553e', DUST = '#b8a77c';
const DARK = '#2b2c28', BLACK = '#151617', STEEL = '#585c5c', IRON = '#6c6a61', GUN = '#33373a', RUB = '#1e1f20', RUB_L = '#333230', SOOT = '#211e1b', RUST = '#68472f', GLASS = '#1d3a46', AMBERG = '#8a5a26', LAMP = '#ece2bd', RED = '#8a2c22', AMBER = '#b8722c';
const WR = 4.2, WY = 11.5, DECK = 10.3, ROOF = 15.2, OX = -1, GZ = 12.8;
const clamp = (v, lim) => Math.max(-lim, Math.min(lim, v));

export function buildAmx({ g, mat, S, sh }) {
  solid(g, mat, S, 0, 'mini-hull', sh, (h) => {
    const rnd = dice(10);
    // ---- the boat: belly, side walls that lean in at the top, long bow ----
    h.profile([[-16.4, 4.2], [-17.4, 7], [-16.9, DECK], [8.6, DECK], [17.5, 6.8], [18.1, 5.7], [15.4, 3.4], [-14.6, 3.2]], -8.6, 8.6, BODY);
    h.profile([[-15, 3.15], [-16.2, 4.3], [16.6, 4.3], [15.3, 3.3]], -8.75, 8.75, BODY_D);
    for (const s of both) {
      h.hull([[-16.8, s * 8.5, 7.4], [10, s * 8.5, 7.4], [-16.8, s * 9.3, 8.4], [9.6, s * 9.3, 8.4], [-16.8, s * 8.7, DECK - 0.1], [8.2, s * 8.7, DECK - 0.1]], BODY_L); // the shoulder above the wheels
      const A = face(h, [-16.8, s * 9.3, 8.4], [9.6, s * 9.3, 8.4], [-16.8, s * 8.7, DECK - 0.1], [0, 0, 7]);
      for (const a of [6.6, 13.6, 20]) A.plate(a, a + 0.18, 0.1, 1.8, 0, 0.08, SEAM); A.bolts(0.7, 1.5, 25, 1.5, 16, BOLT, 0.3, 0, 0.14); A.plate(8.2, 10.6, 0.35, 1.35, 0, 0.12, sh.C);
      // side wall between the wheels: hatch with hinges, filler caps, step
      const W = face(h, [-16, s * 8.6, 4.4], [15, s * 8.6, 4.4], [-16, s * 8.6, 8], [0, 0, 6]);
      W.plate(8.4, 13, 0.2, 3.2, 0, 0.3, BODY_L, 0.15); W.bolts(8.9, 0.6, 12.5, 0.6, 4, BOLT, 0.3, 0.28, 0.12); W.plate(19.4, 23.6, 0.2, 3.2, 0, 0.3, BODY_D, 0.15); W.plate(20.8, 22.2, 1.4, 1.8, 0.28, 0.5, DARK); for (const b of [0.5, 2.4]) W.plate(19, 19.7, b, b + 0.5, 0.05, 0.45, IRON);
      for (const x of [-5.5, 5.5]) { h.tube([x - 1.2, s * 9.6, 3.4], [x + 1.2, s * 9.6, 3.4], 0.22, 0.22, IRON, 5); for (const d of [-1.2, 1.2]) h.tube([x + d, s * 8.6, 4.2], [x + d, s * 9.6, 3.4], 0.2, 0.2, IRON, 5); } // steps for climbing up
      for (const x of [-11, 0, 11]) { h.tube([x + 4.4, s * 8.4, 5.4], [x, s * 9.4, WR], 1, 0.8, IRON, 7); h.tube([x + 4.4, s * 8.2, 5.4], [x + 4.4, s * 9.1, 5.4], 1.3, 1.3, DARK, 8); h.tube([x - 2.2, s * 8.9, 8], [x - 0.4, s * 9.1, 4.6], 0.5, 0.5, GUN, 6); h.tube([x - 2.2, s * 8.9, 8], [x - 1.4, s * 9, 6.5], 0.75, 0.75, BODY_D, 7);
        // mudguard: an arch of three plates with a rubber lip
        for (const [x0, z0, x1, z1] of [[-5.2, 7.5, -3.6, 9.1], [-3.6, 9.1, 3.6, 9.1], [3.6, 9.1, 5.2, 7.5]]) { h.hull([s * 9, s * 13.6].flatMap((y) => [[x + x0, y, z0], [x + x1, y, z1], [x + x0, y, z0 + 0.4], [x + x1, y, z1 + 0.4]]), x0 === -3.6 ? BODY : BODY_L); h.hull([s * 13.5, s * 13.85].flatMap((y) => [[x + x0, y, z0 - 0.45], [x + x1, y, z1 - 0.45], [x + x0, y, z0 + 0.45], [x + x1, y, z1 + 0.45]]), RUB_L); }
        { const G = face(h, [x - 3.6, s * 9, 9.5], [x + 3.6, s * 9, 9.5], [x - 3.6, s * 13.6, 9.5], [0, 0, 0]); if (x < 0) G.poly([[0, 0.6], [2.9, 0], [4.4, 1.9], [3.6, 4.5], [0, 4.5]], 0, 0.06, s < 0 ? CAMO : CAMO_G); if (x > 0) G.poly([[2.8, 0], [7.2, 0], [7.2, 2.6], [5, 4.5], [1.9, 3.4]], 0, 0.06, s < 0 ? CAMO_G : CAMO); }
        for (const d of [-2.6, 0, 2.6]) h.box(x + d, s * 11.3, 0.25, 4.4, 9.45, 0.14, BODY_D); }
      for (const x of [-16.6, -5.6, 5.4]) h.box(x, s * 11.4, 0.25, 4, 4.6, 3, RUB); // mud flaps
      // ---- what is lashed to the mudguards ----
      h.bev(0, s * 11.4, 5.8, 3.4, 9.5, 2, s < 0 ? BODY_L : BODY, 0.2); h.box(0, s * 11.4, 6, 3.6, 11.5, 0.2, s < 0 ? BODY_D : CAMO); for (const x of [-1.8, 1.8]) h.box(x, s * 13.2, 0.6, 0.25, 10.6, 1, IRON);
      for (const x of [-13.4, -11.4]) { h.bev(x, s * 11.7, 1.6, 3.4, 9.5, 2.9, x < -12 ? PAL.OLIVE_D : PAL.OLIVE, 0.25); h.box(x, s * 11.7, 0.5, 1.6, 12.4, 0.35, DARK); h.box(x, s * 13.45, 0.9, 0.15, 10.2, 1.4, PAL.OLIVE_L); } h.box(-12.4, s * 11.7, 4, 3.6, 10.8, 0.25, DARK);
      // lamps with their cage, tow hook, width marker
      h.bev(14.4, s * 7, 2.2, 2.6, 8.1, 1.7, BODY_D, 0.25); for (const y of [6.4, 7.7]) { h.tube([15.4, s * y, 9], [15.8, s * y, 9], 0.58, 0.58, DARK, 10); h.tube([15.8, s * y, 9], [15.9, s * y, 9], 0.45, 0.45, y < 7 ? LAMP : AMBER, 10); } for (const y of [5.7, 7.05, 8.4]) { h.tube([16.3, s * y, 7.2], [16.3, s * y, 9.9], 0.13, 0.13, DARK, 4); h.tube([16.3, s * y, 9.9], [14.8, s * y, 10], 0.13, 0.13, DARK, 4); } h.tube([16.3, s * 5.7, 9.9], [16.3, s * 8.4, 9.9], 0.13, 0.13, DARK, 4);
      h.bev(18, s * 5.4, 1.2, 0.9, 4.3, 1.4, STEEL, 0.18); h.tube([18.6, s * 4.8, 4.7], [18.6, s * 6, 4.7], 0.28, 0.28, IRON, 6); h.tube([13.4, s * 13.2, 9.4], [13.4, s * 13.3, 13.4], 0.12, 0.1, DARK, 4); h.disc(13.4, s * 13.3, 13.4, 0.45, 0.28, sh.C, 6);
      h.box(-17.5, s * 7.8, 0.4, 1, 7.4, 1.3, RED); h.box(-17.6, s * 6.8, 0.3, 0.7, 7.4, 1.3, AMBER);
    }
    // ---- bow: folded trim vane with ribs, tow cable over it, camouflage, the driver on the left ----
    const F = face(h, [17.5, -8.6, 6.8], [17.5, 8.6, 6.8], [8.6, -8.6, DECK], [0, 0, 5]);
    F.poly([[0, 1.2], [4, 0], [6.4, 0], [5.2, 4.6], [2.2, 9.5], [0, 9.5]], 0, 0.06, CAMO); F.poly([[12.4, 0], [17.2, 0], [17.2, 6.2], [13.8, 9.5], [10.6, 5.2]], 0, 0.06, CAMO_G); F.plate(4.4, 15, 0.7, 4.4, 0.05, 0.5, BODY_L, 0.2); for (const a of [6.6, 9.7, 12.8]) F.plate(a - 0.18, a + 0.18, 0.9, 4.2, 0.48, 0.72, BODY_D); for (const a of [5.4, 14]) { F.plate(a - 0.5, a + 0.5, 4, 4.9, 0.1, 0.75, IRON); } F.poly([[4.6, 0.9], [6.1, 0.9], [5.2, 4.2], [4.6, 4.2]], 0.49, 0.54, CAMO); F.poly([[12.3, 0.9], [14.8, 0.9], [14.8, 4.2], [11, 4.2]], 0.49, 0.54, CAMO_G); F.wear(rnd, [DUST], 6.8, 12, 1, 4.1, 2, 0.49, 1.1); F.bolts(4.9, 1.1, 14.5, 1.1, 7, BOLT, 0.3, 0.48, 0.14);
    F.rod(3.6, 0.35, 0.5, 13.8, 0.35, 0.5, 0.3, STEEL); F.plate(3, 4, -0.1, 0.8, 0.1, 0.8, IRON); F.plate(13.6, 14.6, -0.1, 0.8, 0.1, 0.8, IRON); F.plate(0.8, 2.8, 5.8, 7.2, 0, 0.1, sh.C);
    h.disc(8.4, -4.2, DECK - 1.1, 1.5, 2.5, BODY_D, 12); h.disc(8.4, -4.2, DECK + 0.4, 0.3, 2.1, BODY_L, 12); h.box(8.4, -4.2, 0.4, 1.6, DECK + 0.7, 0.22, DARK); for (const [x, y, a] of [[11.2, -4.2, 0], [10.4, -1.9, 0.7], [10.4, -6.5, -0.7]]) h.at(x, y, a, DECK - 1, () => { h.bev(0, 0, 1, 1.9, 0, 1.6, BODY_D, 0.15); h.box(0.48, 0, 0.16, 1.4, 0.85, 0.55, GLASS); });
    h.bev(7.6, 4.8, 3.8, 4.4, DECK - 0.1, 0.4, BODY_L, 0.15); for (let k = 0; k < 4; k++) h.box(6.4 + k * 0.85, 4.8, 0.35, 3.6, DECK + 0.3, 0.2, DARK); // ventilation of the gear box
    // ---- deck: seams, camouflage, engine under two grilles, exhaust on the left with its heat shield ----
    const T = face(h, [-16.8, -8.5, DECK], [8.4, -8.5, DECK], [-16.8, 8.5, DECK], [0, 0, 0]); T.poly([[0, 11], [3.4, 9], [7.4, 12.4], [6, 17], [0, 17]], 0, 0.06, CAMO); T.poly([[9.6, 0], [16.4, 0], [14.8, 4.2], [10.6, 3.6]], 0, 0.06, CAMO); T.poly([[14.6, 17], [16.2, 12.2], [21, 11.4], [23.6, 17]], 0, 0.06, CAMO_G); T.poly([[1, 0], [6.8, 0], [5.4, 4.4], [2.2, 4]], 0, 0.06, CAMO_G);
    h.disc(OX, 0, DECK - 0.05, 0.6, 5.9, STEEL, 16); h.bev(-12.8, 0, 7.4, 12.6, DECK, 0.35, BODY_D, 0.12);
    for (const s of both) { h.box(-13, s * 3.2, 6.2, 5.2, DECK + 0.3, 0.12, BLACK); for (let k = 0; k < 7; k++) h.hull([[-15.9 + k * 0.92, s * 0.8, DECK + 0.35], [-15.35 + k * 0.92, s * 0.8, DECK + 0.35], [-15.8 + k * 0.92, s * 0.8, DECK + 0.8], [-15.9 + k * 0.92, s * 5.6, DECK + 0.35], [-15.35 + k * 0.92, s * 5.6, DECK + 0.35], [-15.8 + k * 0.92, s * 5.6, DECK + 0.8]], k % 2 ? BODY : BODY_D); h.box(-13, s * 7.4, 0.9, 0.35, DECK, 0.8, IRON); h.disc(-9.2, s * 7.2, DECK - 0.02, 0.4, 0.75, STEEL, 8); }
    h.tube([-7.6, -9.7, 9.9], [-15.4, -9.7, 9.9], 0.95, 0.95, RUST, 10); h.tube([-15.4, -9.7, 9.9], [-17.9, -9.9, 10.3], 0.75, 0.75, SOOT, 10); h.tube([-17.9, -9.9, 10.3], [-18, -9.9, 10.32], 0.5, 0.5, BLACK, 8); for (const x of [-8.4, -11.4, -14.6]) h.tube([x, -9.7, 9.9], [x - 0.4, -9.7, 9.9], 1.1, 1.1, IRON, 10); h.hull([[-9, -10.9, 9.6], [-14, -10.9, 9.6], [-9, -10.4, 11], [-14, -10.4, 11], [-9, -9.5, 11.3], [-14, -9.5, 11.3], [-9, -10.7, 9.6], [-14, -10.7, 9.6], [-9, -9.5, 11.1], [-14, -9.5, 11.1]], BODY_L);
    h.tube([-14, 9.9, DECK + 0.1], [6, 9.9, DECK + 0.1], 0.3, 0.3, PAL.WOOD, 6); h.hull([[6, 9.2, DECK - 0.2], [6, 10.6, DECK - 0.2], [8.6, 9.3, DECK - 0.2], [8.6, 10.5, DECK - 0.2], [6.4, 9.9, DECK + 0.5], [8.4, 9.9, DECK + 0.2]], IRON); for (const x of [-12, -4, 4]) h.box(x, 9.9, 0.5, 1, DECK - 0.4, 0.95, DARK); // shovel
    // ---- stern: two louvred doors, coupling, ladder rungs, spare can ----
    const R = face(h, [-17.4, -8.6, 7], [-17.4, 8.6, 7], [-16.9, -8.6, DECK], [0, 0, 8]);
    for (const a of [2.4, 9.2]) { R.plate(a, a + 5.6, 0.3, 2.9, 0, 0.25, BODY_D, 0.1); for (let k = 0; k < 4; k++) R.plate(a + 0.5, a + 5.1, 0.55 + k * 0.55, 0.85 + k * 0.55, 0.24, 0.45, SOOT); }
    h.tube([-16.9, 0, 5.4], [-18.3, 0, 5.4], 0.6, 0.6, IRON, 8); h.bev(-17.1, 0, 1, 3, 4.4, 2, STEEL, 0.2); for (const s of both) { h.bev(-17.2, s * 5, 1, 0.9, 4.6, 1.5, STEEL, 0.18); } h.bev(-17.9, 5.4, 1.4, 3, 7.4, 2.6, PAL.OLIVE, 0.25); h.box(-17.9, 5.4, 1.6, 0.4, 7.3, 2.8, DARK);
  });

  // ---------- six wheels that turn; the front pair steers a little ----------
  const drawWheel = (p) => {
    const ax = (a, b, r, col, n = 16, r1 = r) => p.tube([0, a, 0], [0, b, 0], r, r1, col, n);
    tyre(p, WR, 1.55, RUB, RUB_L);
    for (const s of both) {
      ax(s * 1.5, s * 1.9, 2.5, BODY_D); ax(s * 1.85, s * 1.98, 2.05, SOOT, 14); ax(s * 1.8, s * 2.1, 1.6, BODY, 12, 1.4); ax(s * 2.05, s * 2.55, 0.75, IRON, 8, 0.6);
      for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; p.tube([Math.cos(a) * 1.12, s * 2, Math.sin(a) * 1.12], [Math.cos(a) * 1.12, s * 2.28, Math.sin(a) * 1.12], 0.17, 0.17, STEEL, 5); }
      p.tube([0.5, s * 2.4, 0.3], [2.1, s * 2.05, 1.2], 0.12, 0.12, BLACK, 4); // the line that pumps up the tyre
    }
  };
  const restSet = wheelSet(g, mat, S, both.flatMap((s) => [-11, 0].map((x) => ({ x, y: s * WY, z: WR, r: WR }))), drawWheel, 0, 'mini-wheel');
  const steer = both.map((s) => { const at = [11, s * WY, WR], pv = pivotGroup(g, at, at, S); return { G: pv.G, set: wheelSet(pv.I, mat, S, [{ x: 11, y: s * WY, z: WR, r: WR }], drawWheel, 0, 'mini-wheel') }; });

  // ---------- turret ----------
  const tg = new THREE.Group(); tg.position.set(OX * S, 0, 0); g.add(tg);
  solid(tg, mat, S, OX, 'mini-turret', sh, (t) => {
    const rnd = dice(134);
    t.hull(both.flatMap((s) => [[-9.4, s * 5.4, 10.9], [-10, s * 5.8, 13], [-9, s * 4.6, ROOF - 0.2], [-6, s * 4.9, ROOF], [3, s * 4.9, ROOF], [8, s * 3, ROOF - 1.2], [9.6, s * 3, 12.4], [8.8, s * 3, 10.9], [2.4, s * 6.4, 10.9], [2.6, s * 6.7, 12.8], [-5.6, s * 6.7, 12.8], [-5.6, s * 6.4, 10.9]]), BODY);
    for (const s of both) {
      const F = face(t, [-5.6, s * 6.7, 12.8], [2.6, s * 6.7, 12.8], [-5.6, s * 4.9, ROOF], [0, 0, 11]); F.plate(0.4, 4.4, 0.4, 2.5, 0, 0.35, BODY_L, 0.15); F.poly([[0, 0], [0.4, 0], [0.4, 2.9], [0, 2.9]], 0, 0.06, CAMO); F.poly([[3.3, 0.45], [4.3, 0.45], [4.3, 2.4], [2.5, 2.4]], 0.34, 0.39, s < 0 ? CAMO_G : CAMO); F.bolts(0.9, 0.8, 3.9, 0.8, 3, BOLT, 0.3, 0.34, 0.14); F.bolts(0.9, 2.1, 3.9, 2.1, 3, BOLT, 0.3, 0.34, 0.14); F.plate(4.8, 7.8, 0.4, 2.5, 0, 0.35, s < 0 ? CAMO_G : CAMO, 0.15); F.bolts(5.3, 0.8, 7.3, 0.8, 2, BOLT, 0.3, 0.34, 0.14); F.bolts(5.3, 2.1, 7.3, 2.1, 2, BOLT, 0.3, 0.34, 0.14); F.plate(1.6, 3.2, 1.1, 1.8, 0.34, 0.42, sh.C);
      const L = face(t, [-5.6, s * 6.4, 10.9], [2.4, s * 6.4, 10.9], [-5.6, s * 6.7, 12.8], [0, 0, 12]); L.bolts(0.6, 0.6, 7.4, 0.6, 7, BOLT, 0.3, 0, 0.14); L.plate(3, 5, 0.9, 1.5, 0, 0.3, DARK);
      const C = face(t, [2.6, s * 6.7, 12.8], [9.6, s * 3, 12.4], [3, s * 4.9, ROOF], [0, 0, 11]); C.poly([[0.6, 0.5], [6.6, 0.6], [5.2, 2], [1, 2.4]], 0, 0.35, BODY_L); C.poly([[0.7, 0.55], [2.1, 0.55], [2.9, 2.2], [1.05, 2.35]], 0.34, 0.39, s < 0 ? CAMO_G : CAMO); C.poly([[5, 0.6], [6.5, 0.62], [5.2, 1.95], [4.4, 2.05]], 0.34, 0.39, s < 0 ? CAMO : CAMO_G); C.bolts(1.2, 0.9, 6, 0.95, 4, BOLT, 0.3, 0.34, 0.14);
      t.at(0.6, s * 6.9, s * 0.9, 12.5, () => { t.bev(0, 0, 0.8, 4, -0.6, 0.9, STEEL, 0.15); for (const y of [-1.4, 0, 1.4]) { t.tube([0.2, y, 0], [1.8, y, 0.8], 0.48, 0.48, DARK, 8); t.tube([1.8, y, 0.8], [1.95, y, 0.88], 0.36, 0.36, y ? BODY_L : BLACK, 8); } }); // smoke dischargers
      for (const x of [-7.4, 2]) { t.tube([x, s * 4.4, ROOF - 0.2], [x, s * 4.4, ROOF + 0.45], 0.14, 0.14, IRON, 4); t.tube([x + 0.7, s * 4.4, ROOF - 0.2], [x + 0.7, s * 4.4, ROOF + 0.45], 0.14, 0.14, IRON, 4); t.box(x + 0.35, s * 4.4, 0.95, 0.28, ROOF + 0.4, 0.24, IRON); }
      // the cradle: two cheeks that carry the gun, with ribs and the pin of the trunnion
      t.hull([[8.4, s * 2.7, 10.9], [8.4, s * 2.7, 14.6], [13.2, s * 2.7, 11.8], [13.2, s * 2.7, 13.8], [11.4, s * 2.7, 14.6], [8.4, s * 3.3, 10.9], [8.4, s * 3.3, 14.6], [13.2, s * 3.1, 11.8], [13.2, s * 3.1, 13.8], [11.4, s * 3.3, 14.6]], BODY_D); t.tube([12, s * 2.6, GZ], [12, s * 3.7, GZ], 0.75, 0.75, IRON, 10); t.tube([12, s * 3.6, GZ], [12, s * 3.8, GZ], 0.35, 0.35, DARK, 6); t.box(9.8, s * 3.35, 1.8, 0.2, 11.4, 2.4, BODY_L);
    }
    // roof: seams, camouflage, the commander's ring of vision blocks with its open lid, gunner's hatch and sight, machine gun on its pintle
    const Q = face(t, [-6, -4.8, ROOF], [3, -4.8, ROOF], [-6, 4.8, ROOF], [0, 0, 0]); Q.poly([[0, 0], [3.6, 0], [2.8, 3.4], [0, 4.4]], 0, 0.06, CAMO); Q.poly([[4.4, 9.6], [5.2, 5.2], [8.4, 4.4], [9, 7.2], [9, 9.6]], 0, 0.06, CAMO_G); Q.poly([[5.6, 0], [9, 0], [9, 2.6], [6.6, 3]], 0, 0.06, CAMO); Q.wear(rnd, [BODY_L, DUST], 0.2, 8.8, 0.2, 9.4, 3, 0, 1.4); t.box(1.9, 0, 0.18, 9.4, ROOF, 0.08, SEAM); t.box(-6.2, 0, 0.18, 9.4, ROOF - 0.05, 0.12, SEAM);
    t.disc(-2, 2.6, ROOF - 0.05, 0.55, 2.55, BODY_D, 14, 2.35); t.disc(-2, 2.6, ROOF + 0.5, 0.16, 2.2, DARK, 14); t.disc(-2, 2.6, ROOF + 0.65, 0.04, 1.8, BLACK, 12); for (let i = 0; i < 6; i++) { const a = -1.75 + i * 0.7; t.at(-2, 2.6, a, ROOF, () => { t.bev(2.55, 0, 0.7, 1.25, 0, 0.85, BODY_D, 0.12); t.box(2.88, 0, 0.12, 0.95, 0.28, 0.45, GLASS); }); }
    t.hull([[-4.3, 1, ROOF + 0.5], [-4.3, 4.2, ROOF + 0.5], [-4.7, 1, ROOF + 0.5], [-4.7, 4.2, ROOF + 0.5], [-5.3, 1.3, ROOF + 3.6], [-5.3, 3.9, ROOF + 3.6], [-5.7, 1.3, ROOF + 3.5], [-5.7, 3.9, ROOF + 3.5]], BODY_L); t.box(-4.65, 2.6, 0.3, 1.2, ROOF + 2, 0.28, DARK);
    t.disc(-3.6, -2.6, ROOF - 0.05, 0.45, 2, BODY_D, 12); t.disc(-3.6, -2.6, ROOF + 0.4, 0.25, 1.7, BODY_L, 12); t.box(-3.6, -2.6, 0.3, 1.5, ROOF + 0.65, 0.2, DARK);
    t.tube([-6.4, -2.6, ROOF - 0.1], [-6.4, -2.6, ROOF + 2.2], 0.35, 0.28, IRON, 7); t.bev(-6, -2.6, 3, 0.85, ROOF + 2, 0.95, DARK, 0.12); t.tube([-4.6, -2.6, ROOF + 2.5], [-0.6, -2.6, ROOF + 2.5], 0.22, 0.22, BLACK, 7); t.tube([-4.5, -2.6, ROOF + 2.5], [-3, -2.6, ROOF + 2.5], 0.34, 0.34, STEEL, 7); t.bev(-6.2, -3.6, 1.5, 0.95, ROOF + 1.5, 1.3, PAL.OLIVE_D, 0.12);
    t.disc(2.4, -2.9, ROOF - 0.4, 0.7, 1.3, DARK, 10); t.bev(2.5, -2.9, 1.9, 1.9, ROOF + 0.3, 1.8, BODY_D, 0.25); t.box(3.47, -3.2, 0.12, 0.8, ROOF + 0.75, 0.9, AMBERG); t.box(3.47, -2.35, 0.12, 0.45, ROOF + 0.9, 0.5, GLASS); t.box(3.35, -2.9, 0.5, 1.9, ROOF + 1.95, 0.18, BODY_L); // sight
    t.box(0, -0.2, 1.8, 1.8, ROOF + 0.03, 0.1, sh.C);
    t.disc(-7.6, 4, ROOF - 0.35, 0.8, 0.65, DARK, 7); t.tube([-7.6, 4, ROOF + 0.4], [-8.4, 4, 25], 0.16, 0.08, BLACK, 4); t.disc(-7.6, -4, ROOF - 0.35, 0.8, 0.65, DARK, 7); t.tube([-7.6, -4, ROOF + 0.4], [-8, -4, 22], 0.16, 0.08, BLACK, 4);
    // rack at the back
    t.box(-11.4, 0, 3.6, 9.6, 11.1, 0.25, STEEL); for (const y of [-4.7, -2.3, 0, 2.3, 4.7]) t.box(-13.1, y, 0.22, 0.22, 11.1, 3, STEEL); for (const z of [12, 13, 14]) { t.box(-13.1, 0, 0.22, 9.6, z, 0.18, STEEL); for (const s of both) t.box(-11.4, s * 4.75, 3.6, 0.22, z, 0.18, STEEL); }
    t.tube([-11.5, -4.4, 12.4], [-11.5, -0.4, 12.4], 1.1, 1.1, PAL.CANVAS, 10); for (const y of [-3.6, -1.4]) t.tube([-11.5, y, 12.4], [-11.5, y + 0.3, 12.4], 1.2, 1.2, DARK, 10); t.crate(-11.5, 1.6, 11.35, 0, 2.6, 2.8, 2.1, PAL.OLIVE, PAL.OLIVE_D); for (const y of [3.5, 4.3]) t.bev(-11.5, y, 2, 0.7, 11.35, 2.5, y > 4 ? PAL.OLIVE_D : PAL.OLIVE, 0.12); t.tube([-11.6, -4.4, 14.2], [-11.6, 4.4, 14.2], 0.75, 0.75, sand('#5b6146', 0.35), 8);
  });
  const cmd = commander(tg, mat, S, sh, OX, -2, 2.6, ROOF + 0.65);
  cmd.scale.setScalar(0.78); cmd.userData.crew = true;

  // ---------- the minigun: receiver with motor, chute, six barrels in their clamps ----------
  const bg = new THREE.Group(); tg.add(bg);
  const pv = [12, 0, GZ], gun = pivotGroup(bg, pv, pv, S), spin = pivotGroup(gun.I, pv, pv, S);
  solid(gun.I, mat, S, OX, 'mini-receiver', sh, (b) => {
    b.tube([8.2, 0, GZ], [13.6, 0, GZ], 1.4, 1.4, GUN, 12); b.tube([13.6, 0, GZ], [14.3, 0, GZ], 1.4, 1.1, DARK, 12); for (const x of [9.2, 11, 12.8]) b.tube([x, 0, GZ], [x + 0.3, 0, GZ], 1.52, 1.52, STEEL, 12); b.box(10.4, 0, 4, 2.2, GZ + 1.5, 0.6, GUN); b.box(10.4, 0, 3, 0.4, GZ + 2.1, 0.3, STEEL);
    b.tube([9, -0.9, GZ + 2.6], [11.6, -0.9, GZ + 2.6], 0.6, 0.6, DARK, 8); b.tube([11.6, -0.9, GZ + 2.6], [11.9, -0.9, GZ + 2.6], 0.4, 0.4, PAL.BRASS, 8); b.tube([9.4, 0.9, GZ + 2.4], [12.2, 0.9, GZ + 2.4], 0.4, 0.4, BLACK, 7); b.tube([12.2, 0.9, GZ + 2.4], [12.4, 0.9, GZ + 2.4], 0.32, 0.32, AMBERG, 7); // motor, laser
    b.box(10.8, 0, 3.8, 1.3, GZ - 2.6, 0.9, STEEL); b.hull([[9, -0.7, GZ - 1.7], [9, 0.7, GZ - 1.7], [12.6, -0.7, GZ - 1.7], [12.6, 0.7, GZ - 1.7], [9.8, -0.5, GZ - 2.6], [9.8, 0.5, GZ - 2.6], [12, -0.5, GZ - 2.6], [12, 0.5, GZ - 2.6]], GUN);
    for (let i = 0; i < 6; i++) { const q = i / 5, x = 10.6 - 1.4 * q, z = GZ - 0.6 - 1.2 * q, y = 1.6 + 0.85 * Math.sin(q * 2.4); b.at(x, y, -0.35 * q, z, () => { b.box(0, 0, 1.7, 0.42, -0.2, 0.42, i % 2 ? STEEL : IRON); }); } // links of the chute
  });
  solid(spin.I, mat, S, OX, 'mini-barrels', null, (b) => {
    for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3, y = Math.cos(a) * 0.8, z = GZ + Math.sin(a) * 0.8; b.tube([13.6, y, z], [26.4, y, z], 0.25, 0.22, i % 2 ? GUN : DARK, 7); b.tube([26.4, y, z], [27, y, z], 0.29, 0.29, BLACK, 7); } // a 20 mm rotary cannon in its true size (Bene 01.01.2027)
    b.tube([13.6, 0, GZ], [25.6, 0, GZ], 0.3, 0.3, BLACK, 7);
    for (const [x, w] of [[15, 0.8], [20.2, 0.6], [25, 0.7]]) { b.tube([x, 0, GZ], [x + w * 0.7, 0, GZ], 1.16, 1.16, STEEL, 12); b.tube([x - 0.1, 0, GZ], [x + w + 0.1, 0, GZ], 0.54, 0.54, IRON, 8); for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3 + 0.52; b.tube([x - 0.12, Math.cos(a) * 0.93, GZ + Math.sin(a) * 0.93], [x + w + 0.12, Math.cos(a) * 0.93, GZ + Math.sin(a) * 0.93], 0.12, 0.12, DARK, 5); } }
  });

  const pose = (u = {}, tt = 0, m = {}) => {
    const dist = m.dist || 0, mv = Math.min(1, (m.mv || 0) / 8), lift = (i) => mv * 0.3 * (0.5 + 0.5 * Math.sin(dist * 0.1 + i * 2.3)), st = -clamp((m.yr || 0) * 0.3, 0.35);
    if (!PERF.on) { restSet.roll(dist, lift); steer.forEach((s, i) => { s.set.roll(dist, () => lift(i + 4)); s.G.rotation.y = st; }); }
    poseCommander(cmd, S, u, tt, 2.1);
  };
  return { tg, bg, ec: 1, es: 0, wheels: [], gun: gun.G, spin: spin.G, fixed: true, pose };
}
