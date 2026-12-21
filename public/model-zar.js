// model-zar.js - the battle tank "Zar" (Tier III, Krasny Vektor), after the T-90M in Bene's picture: a low flat hull with a glacis full of
// armour blocks, broad front mudguards, six road wheels behind tiled side skirts, slat armour round the stern, a low wide turret whose
// arrow-shaped armour points forward, a long 125 mm gun with a yellow muzzle cap, sights and a remote machine gun on the roof.
// Same size and interface as buildTank in model-tank.js: { tg, bg, ec, es, pose }. Units: x forward, y sideways, z height.
import * as THREE from 'three';
import { parts, wheelSet, trackSet, sand } from './model-parts.js';
import { PERF } from './perf.js';

const HULL = sand('#4b5638', 0.62), HULL_L = sand('#5c6845', 0.62), HULL_D = sand('#38422b', 0.62), DARK = '#262a21', BLACK = '#141513', RUB = '#232325', TRACK = '#3a342c';
const STEEL = '#5b6064', LAMP = '#ffe2a0', CAP = '#b9a53a', GLASS = '#7fa9b8';
const both = [-1, 1], ZW = 3.6, TY = 11.4;

export function buildZar({ g, mat, S, sh }) {
  const h = parts(S);
  // ---- hull: low tub, long glacis with rows of armour blocks, flat engine deck ----
  h.hull([[-22, 3.4], [15, 3.4], [21.5, 6.4], [14.5, 9.4], [-22, 9.4]].flatMap(([x, z]) => both.map((s) => [x, s * 8.8, z])), HULL_D);
  h.hull([[14.5, -10, 9.4], [14.5, 10, 9.4], [22.5, -9, 6.6], [22.5, 9, 6.6], [14.5, -10, 8.4], [14.5, 10, 8.4], [22.5, -9, 5.8], [22.5, 9, 5.8]], HULL);
  for (let r = 0; r < 2; r++) for (let i = -2; i <= 2; i++) { const x = 17 + r * 3.1, z = 8.9 - r * 1.1; h.bev(x, i * 3.6, 2.5, 3.1, z - 0.3, 0.9, r ? HULL : HULL_L, 0.2); }
  h.bev(10, 0, 3, 5.4, 9.4, 0.8, HULL_L, 0.2); h.box(11.2, 0, 0.6, 3, 10.1, 0.5, GLASS); // the driver's hatch in the middle
  h.bev(-15, 0, 13, 17, 9.4, 0.8, HULL_D, 0.25);
  for (let x = -20.5; x <= -10; x += 2) h.box(x, 0, 0.9, 13, 10.15, 0.25, BLACK); // grilles
  for (const s of both) {
    h.bev(-3, s * 12, 36, 6.8, 8.6, 1.1, HULL, 0.3); // fender over the track
    h.hull([15, 24.6].flatMap((x, k) => [s * 8.8, s * 15.6].flatMap((y) => [[x, y, k ? 6.2 : 8.6], [x, y, k ? 8.0 : 10.4]])), HULL); // the broad front mudguard
    h.bev(-9, s * 12.6, 9, 4.6, 9.7, 1.8, HULL_D, 0.35); h.bev(3, s * 12.6, 8, 4.6, 9.7, 1.5, HULL_L, 0.35); // stowage boxes
    h.tube([20.6, s * 7.4, 8.2], [22.4, s * 7.4, 8.2], 1.1, 1.3, DARK, 8); h.tube([22.4, s * 7.4, 8.2], [22.7, s * 7.4, 8.2], 0.9, 0.9, LAMP, 8);
    h.bev(23, s * 4.6, 1.2, 1.4, 4.4, 1.4, STEEL, 0.25); // tow eyes
    // side skirt: seven tiles, ragged rubber under the first ones
    for (let i = 0; i < 7; i++) {
      const x = 14 - i * 5.4;
      h.box(x, s * 15.4, 5, 0.9, 5.4, 4, i % 2 ? HULL : HULL_L);
      h.box(x, s * 15.9, 4.4, 0.3, 7.8, 0.3, DARK);
      if (i < 3) h.hull([[x - 2.5, s * 15.3, 5.4], [x + 2.5, s * 15.3, 5.4], [x + 0.4, s * 15.3, 3.6], [x - 2.5, s * 15.8, 5.4], [x + 2.5, s * 15.8, 5.4], [x + 0.4, s * 15.8, 3.6]], HULL_D);
    }
    h.box(9, s * 15.95, 5, 0.3, 6.6, 1.8, sh.C); h.box(-12.6, s * 15.95, 5, 0.3, 6.6, 1.8, sh.C); // the colour of the side
    for (let i = 0; i < 6; i++) h.box(-24 + 0.1, s * (2 + i * 1.9), 0.4, 0.4, 4.4, 6, STEEL); // slats across the stern
    for (let x = -22.6; x <= -18; x += 1.5) h.box(x, s * 15.7, 0.4, 0.4, 4.8, 5.4, STEEL); // slats at the rear flanks
    h.box(-20.3, s * 15.7, 5.4, 0.5, 9.9, 0.4, STEEL);
  }
  for (const z of [5, 7.4, 9.8]) h.box(-23.9, 0, 0.5, 24, z, 0.4, STEEL);
  h.tube([-23, -6, 11.4], [-23, 6, 11.4], 1.4, 1.4, DARK, 8); // unditching log
  h.flush(g, mat);

  // ---- running gear: tracks, six road wheels a side, idler in front, sprocket behind ----
  const path = [[-18.5, 7.4], [18, 7.4]];
  for (const a of [60, 30, 0, -30, -60, -90]) path.push([20 + 3.2 * Math.cos((a * Math.PI) / 180), ZW + 0.2 + 3.2 * Math.sin((a * Math.PI) / 180)]);
  for (const a of [-90, -120, -150, -180, -210, -240]) path.push([-20 + 3.2 * Math.cos((a * Math.PI) / 180), ZW + 0.2 + 3.2 * Math.sin((a * Math.PI) / 180)]);
  const tracks = trackSet(g, mat, S, path, [-TY, TY], 2.4, (p) => p.slab([-0.9, 0.9, -2.3, 2.3, -0.3], [-0.6, 0.6, -2, 2, 0.45], TRACK));
  const road = both.flatMap((s) => [...Array(6).keys()].map((i) => ({ x: -13.5 + i * 5.8, y: s * TY, z: ZW, r: 3 })).concat([{ x: 20, y: s * TY, z: ZW + 0.2, r: 2.8 }]));
  const roadSet = wheelSet(g, mat, S, road, (p) => {
    p.tube([0, -1.8, 0], [0, 1.8, 0], 3, 3, RUB, 12); p.tube([0, -2.1, 0], [0, 2.1, 0], 2.1, 2.1, HULL_D, 10);
    for (let k = 0; k < 3; k++) { const a = (k * 2 * Math.PI) / 3; p.tube([Math.cos(a) * 1.3, -2.3, Math.sin(a) * 1.3], [Math.cos(a) * 1.3, 2.3, Math.sin(a) * 1.3], 0.3, 0.3, BLACK, 4); }
  });
  const sprSet = wheelSet(g, mat, S, both.map((s) => ({ x: -20, y: s * TY, z: ZW + 0.2, r: 3 })), (p) => {
    p.tube([0, -1.4, 0], [0, 1.4, 0], 1.8, 1.8, HULL_D, 8);
    for (let k = 0; k < 9; k++) { const a = (k * 2 * Math.PI) / 9; p.tube([Math.cos(a) * 1.7, 0, Math.sin(a) * 1.7], [Math.cos(a) * 3.1, 0, Math.sin(a) * 3.1], 0.55, 0.4, STEEL, 4); }
  });

  // ---- turret: low and wide, the arrow of armour blocks in front, bustle with slats behind ----
  const OX = -1.5, tg = new THREE.Group();
  tg.position.set(OX * S, 0, 0);
  g.add(tg);
  const t = parts(S, OX);
  t.disc(OX, 0, 9.4, 0.8, 8, DARK, 12);
  t.hull([[-13, -8, 10], [-13, 8, 10], [5, -8.6, 10], [5, 8.6, 10], [10, -3, 10], [10, 3, 10], [-12, -7, 15.4], [-12, 7, 15.4], [3, -6.6, 15.8], [3, 6.6, 15.8], [8, -2.4, 14.6], [8, 2.4, 14.6]], HULL_D);
  for (const s of both) {
    // the two wedges of the arrow, sharp edge forward, in tiles
    for (let i = 0; i < 3; i++) {
      const x0 = 12.6 - i * 3.6, y0 = 3 + i * 3, x1 = x0 - 3.3, y1 = y0 + 2.75;
      t.hull([[x0, s * y0, 12.4], [x1, s * y1, 12.4], [x0 - 3.4, s * (y0 - 0.4), 10.2], [x1 - 3.4, s * (y1 - 0.4), 10.2], [x0 - 4, s * (y0 - 0.8), 15.6], [x1 - 4, s * (y1 - 0.8), 15.6]], i % 2 ? HULL : HULL_L);
    }
    t.bev(-4, s * 10.4, 10, 2.8, 11, 3.4, HULL, 0.4); // side armour
    t.box(-4, s * 11.9, 6, 0.35, 11.8, 1.6, sh.C);
    for (let i = 0; i < 4; i++) { const x = -5.6 + i * 1.5; t.tube([x, s * 8, 15.2], [x + 1.4, s * 9.4, 17], 0.55, 0.55, DARK, 6); } // smoke dischargers
    for (let y = 1.5; y <= 9; y += 1.9) t.box(-18.4, s * y, 0.4, 0.4, 10.6, 4.6, STEEL); // bustle slats
    t.tube([-12, s * 6.4, 15.4], [-12.4, s * 6.4, s > 0 ? 30 : 27], 0.22, 0.14, BLACK, 4); // antennas
  }
  t.bev(-15.4, 0, 5, 15, 10.6, 4.2, HULL_D, 0.5); // bustle
  for (const z of [11, 13, 15]) t.box(-18.4, 0, 0.4, 18.4, z, 0.35, STEEL);
  t.disc(-2, 4, 15.8, 1, 3, HULL_L, 10); t.tube([-4.6, 4, 17], [-4.6, 4, 17.01], 0.1, 0.1, DARK, 4);
  t.hull([[-4.4, 1.6, 16.8], [-4.4, 6.4, 16.8], [-5.6, 1.6, 21], [-5.6, 6.4, 21], [-6.2, 1.6, 20.8], [-6.2, 6.4, 20.8], [-5, 1.6, 16.8], [-5, 6.4, 16.8]], HULL); // the hatch lid standing open
  t.bev(1.6, -4.2, 3.6, 3.2, 15.8, 3.2, HULL, 0.4); t.box(3.5, -4.2, 0.3, 2.2, 16.6, 1.6, GLASS); // gunner's sight
  t.disc(-7.4, -3.4, 15.4, 1.6, 2, DARK, 8); t.bev(-7.4, -3.4, 3, 2.6, 17, 2.6, HULL_D, 0.4); // remote machine gun
  t.tube([-6, -3.4, 18.6], [0.6, -3.4, 18.6], 0.32, 0.32, BLACK, 6); t.box(-7.6, -1.7, 1.8, 0.9, 17.4, 1.6, DARK);
  t.tube([-7.4, -3.4, 19.6], [-7.4, -3.4, 23], 0.4, 0.3, DARK, 6); t.box(-7.4, -3.4, 1.2, 2.2, 21.6, 1, BLACK); // wind sensor
  t.flush(tg, mat);

  // ---- the gun: long barrel with sleeve, evacuator and the yellow muzzle cap ----
  const bg = new THREE.Group();
  tg.add(bg);
  const gn = parts(S, OX), Z = 12.8;
  gn.bev(9.6, 0, 4, 5, 10.9, 3.8, HULL, 0.6); // mantlet
  gn.tube([11, 0, Z], [42, 0, Z], 0.95, 0.95, HULL_D, 10);
  gn.tube([11, 0, Z], [15, 0, Z], 1.7, 1.4, HULL_L, 10);
  gn.tube([15, 0, Z], [25, 0, Z], 1.25, 1.25, HULL, 10);
  gn.tube([25, 0, Z], [30, 0, Z], 1.6, 1.6, HULL_L, 10); // bore evacuator
  for (const x of [19.5, 33, 37.5]) gn.tube([x, 0, Z], [x + 0.6, 0, Z], 1.4, 1.4, DARK, 10);
  gn.tube([42, 0, Z], [44.4, 0, Z], 1.35, 1.35, CAP, 10); gn.tube([44.4, 0, Z], [44.7, 0, Z], 0.8, 0.8, BLACK, 8);
  gn.flush(bg, mat);

  /** Per frame: wheels and sprockets turn with the distance, the links run round the loop. */
  const pose = (u = {}, tt = 0, m = {}) => {
    if (PERF.on) return;
    const dist = m.dist || 0;
    tracks.run(dist); roadSet.roll(dist); sprSet.roll(dist);
  };
  return { tg, bg, ec: 1, es: 0, pose, piv: [(9.6 - OX) * S, Z * S], ej: [(-18 - OX) * S, 13.4 * S] };
}
