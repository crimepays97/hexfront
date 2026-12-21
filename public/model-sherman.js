// model-sherman.js - the battle tank "Matador" (Tier III, Drogenkartell), after Ben's picture of an M4 Sherman: a tall hull with a sloped glacis and the
// rounded cast differential cover in front, the cast turret with a short 75 mm gun and a counterweight bustle, the commander's cupola with a machine gun,
// three bogies of paired road wheels a side under a volute suspension, three return rollers, sprocket in front. Bribed-army olive.
// Same size and interface as model-zar.js: { tg, bg, ec, es, pose }. Units: x forward, y sideways, z height.
import * as THREE from 'three';
import { parts, wheelSet, trackSet, sand } from './model-parts.js';
import { PERF } from './perf.js';

const HULL = sand('#5a6140', 0.62), HULL_L = sand('#6c7550', 0.62), HULL_D = sand('#444a30', 0.62), DARK = '#25271f', BLACK = '#141513', RUB = '#232325', TRACK = '#3a342c', STEEL = '#5b6064', LAMP = '#ffe2a0', STAR = '#d8d2b4';
const both = [-1, 1], ZW = 3.6, TY = 10.6;
const GLASS = '#34464c', RUST = '#5a3d27', MUD = '#6b5a3c', CAN = '#6a6f4c', TARP = '#6e6a4e', WELD = '#4d5436';

export function buildSherman({ g, mat, S, sh }) {
  const h = parts(S);
  // ---- hull: a tall tub, the sloped glacis, the rounded differential cover, the engine deck behind ----
  h.hull([[-21, -9.4, 4.4], [-21, 9.4, 4.4], [12, -9.4, 4.4], [12, 9.4, 4.4], [-21, -9.4, 11.4], [-21, 9.4, 11.4], [12, -9.4, 11.4], [12, 9.4, 11.4]], HULL_D);
  h.hull([[12, -9.4, 11.4], [12, 9.4, 11.4], [20, -8.2, 6.2], [20, 8.2, 6.2], [12, -9.4, 4.4], [12, 9.4, 4.4], [10, -9.4, 12.6], [10, 9.4, 12.6]], HULL); // glacis
  h.hull([[14, -4.6, 6.2], [14, 4.6, 6.2], [21.6, -3.4, 5.6], [21.6, 3.4, 5.6], [14.4, -5, 11.4], [14.4, 5, 11.4], [19, -3.6, 9.8], [19, 3.6, 9.8]], HULL_L); // the cast differential cover, a rounded nose
  h.bev(14.6, 0, 6, 8.4, 11.2, 0.9, HULL_D, 0.3); // the transmission hatches
  for (const s of both) { h.bev(11.4, s * 5.6, 3.2, 3.4, 12.2, 1.4, HULL_L, 0.5); h.box(11.4, s * 5.6, 2.2, 1.2, 13.6, 0.4, STEEL); }
  h.bev(-9, 0, 24, 17.8, 11.4, 1.2, HULL, 0.4); // the engine deck
  for (let x = -19; x <= -9; x += 2.2) h.box(x, 0, 0.7, 10, 12.65, 0.2, BLACK); // grilles
  h.box(-21.4, 0, 0.6, 15, 8.2, 3.4, HULL_D); // rear plate
  h.tube([-22.2, -3.6, 7.2], [-22.8, -3.6, 7.2], 1.1, 1.1, STEEL, 8); h.tube([-22.2, 3.6, 7.2], [-22.8, 3.6, 7.2], 1.1, 1.1, STEEL, 8); // exhausts
  for (const s of both) {
    h.bev(-2, s * 10.2, 40, 2.4, 9.4, 1.4, HULL, 0.4); // the fender line over the track
    h.box(-2, s * 11.3, 40, 0.4, 7.2, 3.2, HULL_D); // the sponson side
    h.bev(-14, s * 10.6, 9, 3.4, 10.8, 2.2, HULL_D, 0.45); // stowage box
    h.bev(2, s * 10.6, 6, 3.4, 10.8, 2.2, HULL_L, 0.45);
    h.tube([17, s * 7.8, 9], [18.4, s * 7.8, 9], 1.0, 1.1, DARK, 8); h.tube([18.4, s * 7.8, 9], [18.8, s * 7.8, 9], 0.8, 0.8, LAMP, 8); // lamps
    h.bev(20.4, s * 6, 1.6, 1.6, 5.6, 1.5, STEEL, 0.3); // tow eyes
    h.box(5, s * 11.45, 6, 0.3, 4.2, 1.8, sh.C); // the colour of the side
    h.tube([-6, s * 11.7, 8.0], [8, s * 11.7, 8.0], 0.35, 0.35, STEEL, 5); // a tow cable
    h.box(-17, s * 11.45, 2.6, 0.3, 4.6, 2.2, STAR); // a white star, the usual army marking, kept small
  }
  // ---- the details that make a worn machine: weld seams, appliqué plates, spare tracks, stowage, hatches, mud and rust ----
  for (const x of [-16, -10, -4, 2, 8]) h.box(x, 0, 0.35, 17.6, 12.7, 0.12, WELD); // seams across the engine deck
  h.box(-9, 0, 24, 0.35, 12.7, 0.12, WELD);
  for (let i = 0; i < 6; i++) h.box(14.4 + i * 1.1, 0, 0.5, 15.4 - i * 0.7, 11.6 - i * 0.82 + 1.1, 0.1, WELD); // seams over the glacis
  for (const s of both) {
    h.hull([[12.2, s * 2.4, 10.6], [12.2, s * 8.6, 10.6], [18.2, s * 2.4, 7.0], [18.2, s * 7.8, 7.0], [12.2, s * 2.4, 11.0], [12.2, s * 8.6, 11.0], [18.2, s * 2.4, 7.5], [18.2, s * 7.8, 7.5]], HULL_L); // an appliqué plate on the glacis
    h.bev(15.4, s * 6.0, 3.0, 2.4, 9.1, 1.0, HULL_D, 0.3); h.box(15.4, s * 6.0, 1.8, 1.2, 10.15, 0.25, GLASS); // the driver's and the assistant's hatch, with a periscope
    h.bev(12.6, s * 4.6, 2.2, 2.2, 11.8, 1.5, HULL_D, 0.4); h.tube([12.6, s * 4.6, 13.3], [12.6, s * 4.6, 13.7], 0.7, 0.7, DARK, 6);
    for (let k = 0; k < 5; k++) { const x = 14.6 + k * 1.1, z = 10.2 - k * 0.78; h.tube([x, s * 8.6, z], [x, s * 7.6, z - 0.5], 0.18, 0.18, STEEL, 4); } // bolts along the plate
    h.bev(-19, s * 8.0, 3.2, 3.2, 12.6, 1.6, CAN, 0.4); h.bev(-16, s * 8.0, 3.2, 3.2, 12.6, 1.6, CAN, 0.4); // jerry cans
    h.box(-18.2, s * 8.0, 0.5, 3.0, 14.2, 0.2, DARK); h.box(-15.2, s * 8.0, 0.5, 3.0, 14.2, 0.2, DARK);
    h.bev(-12.2, s * 8.2, 6.4, 3.4, 12.6, 2.2, TARP, 0.8); h.tube([-12.2, s * 7.4, 14.6], [-12.2, s * 9.0, 14.6], 0.2, 0.2, DARK, 4); // a rolled tarpaulin
    h.bev(-2, s * 11.5, 9, 1.6, 9.2, 1.2, WELD, 0.4); // a spare road wheel mounted on the rear fender (as seen on many machines)
    h.bev(-6, s * 11.9, 1.6, 0.8, 7.6, 2.6, MUD, 0.3); h.bev(7, s * 11.9, 5.6, 0.8, 5.2, 1.4, MUD, 0.3); h.bev(-14, s * 11.9, 4.2, 0.8, 4.6, 1.8, MUD, 0.3); // mud splashes
    h.bev(18.6, s * 9.4, 3.6, 2.4, 4.8, 1.8, RUST, 0.4); // rusty front fender corner
    h.tube([20.6, s * 8.6, 8.6], [21.6, s * 8.6, 8.6], 1.4, 1.4, DARK, 8); h.tube([21.6, s * 8.6, 8.6], [21.9, s * 8.6, 8.6], 1.2, 1.2, LAMP, 8); h.hull([[21.7, s * 7.2, 7.6], [21.7, s * 10, 7.6], [22.5, s * 7.2, 9.6], [22.5, s * 10, 9.6]], STEEL); // headlight with its guard
  }
  // spare track links on the glacis, the unmistakable Sherman habit
  for (let r = 0; r < 3; r++) for (let c = -2; c <= 2; c++) h.bev(14.2 + r * 1.35, c * 2.7, 1.2, 2.4, 10.6 - r * 1.06, 0.9, TRACK, 0.2);
  h.tube([20.3, -3.0, 7.0], [20.3, 3.0, 7.0], 0.3, 0.3, STEEL, 5); // a tow cable across the bow
  h.tube([20.3, -3.0, 6.1], [20.3, 3.0, 6.1], 0.3, 0.3, STEEL, 5);
  h.bev(19.8, 4, 1.3, 1.3, 6.4, 1.4, STEEL, 0.3); h.bev(19.8, -4, 1.3, 1.3, 6.4, 1.4, STEEL, 0.3); // tow shackles
  // bow machine gun in its ball mount (assistant driver)
  h.disc(17.2, -5.4, 8.2, 1.0, 1.4, DARK, 8); h.tube([17.2, -5.4, 8.7], [20.4, -5.4, 8.7], 0.3, 0.3, BLACK, 5);
  h.flush(g, mat);

  // ---- running gear: sprocket in front, idler behind, six road wheels in three bogies, small return rollers; the track wraps exactly round all of them ----
  const SR = 3.4, SZ = ZW + 0.5, SX = 19.5, IX = -19.5, WR = 2.9; // sprocket / idler radius and centre height, road wheel radius
  const path = [[IX, SZ + SR], [SX, SZ + SR]];
  for (const a of [60, 30, 0, -30, -60, -90]) path.push([SX + SR * Math.cos((a * Math.PI) / 180), SZ + SR * Math.sin((a * Math.PI) / 180)]);
  for (const a of [-90, -120, -150, -180, -210, -240]) path.push([IX + SR * Math.cos((a * Math.PI) / 180), SZ + SR * Math.sin((a * Math.PI) / 180)]);
  const tracks = trackSet(g, mat, S, path, [-TY, TY], 2.3, (p) => p.slab([-0.9, 0.9, -2.3, 2.3, -0.3], [-0.6, 0.6, -2, 2, 0.45], TRACK));
  const WX = [-13.4, -8, -2.6, 2.8, 8.2, 13.6]; // the road wheels sit inside the loop: bottom of the wheel on the lower run of the track
  const road = both.flatMap((s) => WX.map((x) => ({ x, y: s * TY, z: SZ - SR + WR, r: WR })));
  const roadSet = wheelSet(g, mat, S, road, (p) => {
    p.tube([0, -1.7, 0], [0, 1.7, 0], 2.9, 2.9, RUB, 12); p.tube([0, -2.0, 0], [0, 2.0, 0], 1.9, 1.9, HULL_D, 10); p.tube([0, -2.2, 0], [0, 2.2, 0], 0.6, 0.6, BLACK, 6);
    for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3; p.tube([Math.cos(a) * 1.3, -2.1, Math.sin(a) * 1.3], [Math.cos(a) * 1.3, -2.45, Math.sin(a) * 1.3], 0.18, 0.18, STEEL, 4); }
    p.tube([0, -1.5, 0], [0, 1.5, 0], 2.55, 2.55, '#1b1b1d', 12);
  });
  const rolSet = wheelSet(g, mat, S, both.flatMap((s) => [-9, 2.6, 11].map((x) => ({ x, y: s * TY, z: SZ + SR - 1.35 - 0.4, r: 1.35 }))), (p) => {
    p.tube([0, -1.2, 0], [0, 1.2, 0], 1.35, 1.35, RUB, 8); p.tube([0, -1.4, 0], [0, 1.4, 0], 0.8, 0.8, HULL_D, 8);
  });
  const sprSet = wheelSet(g, mat, S, both.map((s) => ({ x: SX, y: s * TY, z: SZ, r: SR })), (p) => {
    p.tube([0, -1.4, 0], [0, 1.4, 0], 1.9, 1.9, HULL_D, 8);
    for (let k = 0; k < 11; k++) { const a = (k * 2 * Math.PI) / 11; p.tube([Math.cos(a) * 1.8, 0, Math.sin(a) * 1.8], [Math.cos(a) * 3.2, 0, Math.sin(a) * 3.2], 0.5, 0.4, STEEL, 4); }
  });
  const idlSet = wheelSet(g, mat, S, both.map((s) => ({ x: IX, y: s * TY, z: SZ, r: SR })), (p) => {
    p.tube([0, -1.5, 0], [0, 1.5, 0], 3.2, 3.2, RUB, 14); p.tube([0, -1.8, 0], [0, 1.8, 0], 2.2, 2.2, HULL_D, 10); p.tube([0, -2.0, 0], [0, 2.0, 0], 0.7, 0.7, BLACK, 6);
  });
  // the bogie frames (do not turn)
  const fr = parts(S);
  for (const s of both) for (const x of [-10.7, 0.1, 10.9]) { fr.bev(x, s * (TY + 0.2), 6.4, 1.4, ZW + 1.6, 2.4, HULL_D, 0.4); fr.tube([x - 2.4, s * (TY + 0.6), ZW + 3.2], [x + 2.4, s * (TY + 0.6), ZW + 3.2], 0.5, 0.5, DARK, 6); }
  for (const s of both) for (const x of [-10.7, 0.1, 10.9]) { // volute springs and the bogie arms
    for (let k = 0; k < 4; k++) fr.disc(x - 1.2 + k * 0.8, s * (TY + 1.2), ZW + 4.0, 2.0 - k * 0.1, 0.8 + 0.05 * k, STEEL, 6);
    fr.tube([x - 2.5, s * (TY + 0.9), ZW + 0.9], [x + 2.5, s * (TY + 0.9), ZW + 0.9], 0.45, 0.45, DARK, 6);
  }
  fr.flush(g, mat);

  // ---- turret: cast and rounded, the bustle behind, the cupola with a machine gun ----
  const OX = -1, tg = new THREE.Group();
  tg.position.set(OX * S, 0, 0);
  g.add(tg);
  const t = parts(S, OX);
  t.disc(OX, 0, 12.4, 0.9, 8.4, DARK, 14);
  t.hull([[-9, -7.2, 13.2], [-9, 7.2, 13.2], [5, -8.4, 13.2], [5, 8.4, 13.2], [9, -4.2, 13.2], [9, 4.2, 13.2], [-8, -6, 19.2], [-8, 6, 19.2], [4, -6.6, 19.6], [4, 6.6, 19.6], [8, -3.2, 18.4], [8, 3.2, 18.4]], HULL); // the cast shell
  t.hull([[-9, -6.4, 14], [-9, 6.4, 14], [-15.6, -5.4, 14.4], [-15.6, 5.4, 14.4], [-9, -5.4, 19], [-9, 5.4, 19], [-14.6, -4.4, 18.2], [-14.6, 4.4, 18.2]], HULL_D); // the bustle
  t.bev(-13.6, 0, 3, 7, 18.2, 1.0, HULL_L, 0.3);
  for (const s of both) {
    t.box(-1, s * 8.55, 7, 0.3, 14.8, 2.8, HULL_L); // casting seam
    t.box(-1, s * 8.75, 5, 0.3, 15.4, 1.8, sh.C); // the colour of the side
    t.tube([-3, s * 7, 19], [-3.8, s * 7.4, 20.4], 0.3, 0.3, DARK, 4);
  }
  // commander's cupola with its machine gun, loader's hatch
  t.disc(-4.6, 2.8, 19.4, 1.2, 2.8, HULL_D, 10); t.disc(-4.6, 2.8, 20.6, 0.5, 2.1, BLACK, 10);
  t.tube([-4.6, 2.8, 21.4], [-4.6, 2.8, 22.4], 0.5, 0.5, DARK, 6);
  t.tube([-6.6, 2.8, 22.6], [0.4, 2.8, 22.6], 0.38, 0.34, BLACK, 6); t.box(-7.4, 2.8, 2.2, 1.2, 22.2, 1.4, DARK);
  t.bev(-4.8, -3.8, 4.4, 4.0, 19.6, 1.0, HULL_D, 0.4); t.disc(-4.8, -3.8, 20.6, 0.8, 1.6, HULL_L, 8);
  t.tube([-6, -6, 19.4], [-6.2, -6, 24.4], 0.2, 0.14, BLACK, 4); // antenna
  // periscopes, hatch handles, lifting eyes, rain gutter, stowage on the bustle, spent-case chute
  for (const s of both) { t.box(0.5, s * 3.6, 1.4, 0.7, 19.7, 0.5, GLASS); t.bev(-6.8, s * 6.6, 1.6, 1.6, 19.2, 0.8, STEEL, 0.25); }
  t.tube([-4.8 - 1.4, -3.8, 21.4], [-4.8 + 1.4, -3.8, 21.4], 0.2, 0.2, STEEL, 4); // loader's hatch handle
  t.tube([-3.2, 3.8, 20.4], [-3.2, 1.8, 20.4], 0.15, 0.15, STEEL, 4);
  for (const s of both) t.tube([-2, s * 6.4, 19.6], [-2, s * 5.6, 20.2], 0.28, 0.28, STEEL, 5); // lifting eyes
  t.box(2, 0, 3.4, 11.6, 19.3, 0.15, HULL_D); // rain gutter ridge
  t.bev(-15.2, 0, 1.4, 7.0, 15.2, 2.4, TARP, 0.4); t.bev(-15.6, 2.4, 1.8, 2.4, 18.2, 1.0, CAN, 0.3); // a roll and a can on the bustle
  t.bev(-15.5, -1.6, 1.4, 3.4, 13.8, 0.9, RUST, 0.3);
  t.box(-12, -4.6, 2.8, 0.3, 14.7, 2.0, WELD); t.box(-12, 4.6, 2.8, 0.3, 14.7, 2.0, WELD);
  t.bev(3, 5.8, 4.4, 1.0, 17.2, 1.2, RUST, 0.3); // worn paint along the turret side
  t.flush(tg, mat);

  // ---- the gun: short 75 mm with the muzzle brake-less tip and the rounded mantlet ----
  const bg = new THREE.Group();
  tg.add(bg);
  const gn = parts(S, OX), Z = 16.4;
  gn.bev(8.6, 0, 3.6, 8.4, 13.8, 5.2, HULL_L, 0.8); // mantlet
  gn.tube([9, 0, Z], [26, 0, Z], 0.95, 0.85, HULL_D, 10);
  gn.tube([9, 0, Z], [12.6, 0, Z], 1.6, 1.4, HULL, 10);
  gn.tube([26, 0, Z], [27.4, 0, Z], 1.15, 1.15, DARK, 10);
  gn.tube([9.4, 3.1, Z - 0.4], [14, 3.1, Z - 0.4], 0.4, 0.4, BLACK, 5); // the coaxial machine gun
  gn.tube([26.4, 0, Z], [27.2, 0, Z], 1.25, 1.25, STEEL, 10); // thread protector
  gn.tube([10, 0, Z + 2.0], [10, 0, Z + 3.2], 0.3, 0.3, DARK, 5); gn.box(10.6, 0, 1.6, 0.8, Z + 3.0, 0.5, DARK); // travelling lock stub
  gn.box(10.2, -4.3, 2.0, 1.4, Z + 1.6, 0.8, HULL_D); gn.box(10.2, 4.3, 2.0, 1.4, Z + 1.6, 0.8, HULL_D);
  gn.bev(9.8, 0, 1.4, 11, Z - 2.4, 0.9, HULL_D, 0.3); // the mantlet cover
  gn.flush(bg, mat);

  const pose = (u = {}, tt = 0, m = {}) => { if (PERF.on) return; const dist = m.dist || 0; tracks.run(dist); roadSet.roll(dist); sprSet.roll(dist); idlSet.roll(dist); rolSet.roll(dist); };
  return { tg, bg, ec: 1, es: 0, pose, piv: [(8.6 - OX) * S, Z * S], ej: [(-15.6 - OX) * S, 16.6 * S] };
}
