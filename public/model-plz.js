// model-plz.js - the "Planierpanzer" (rebel main battle tank, home-made): a bulldozer chassis with a welded-on casemate of unequal raw steel plates,
// a thick dozer blade in front as armour on two push arms, side skirts of mismatched sheet, a turret box on a barrel ring, a fat pipe gun with a
// muzzle brake, upright exhaust, sandbags, jerrycans and wire mesh. Better than a wreck, still improvised.
// Same size, pivot (OX -1.5), gun height (Z 12.8) and muzzle (x 44.7) and same interface as buildZar: { tg, bg, ec, es, pose }.
import * as THREE from 'three';
import { parts, wheelSet, trackSet, sand } from './model-parts.js';
import { PERF } from './perf.js';

const PLATE = sand('#6b685f', 0.5), PLATE_L = sand('#7f7a6c', 0.5), PLATE_D = sand('#4e4b45', 0.5), RUST = '#7a4a2c', RUST_D = '#5a3823', DARK = '#26241f', BLACK = '#141412';
const BLADE = '#9a7a2e', BLADE_D = '#7a5f24', STEEL = '#8a8d8d', WELD = '#34322d', RUB = '#222224', TRACK = '#3a352d', BAG = '#a8946a', CAN = '#5f6b3c', MESH = '#58595a';
const both = [-1, 1], ZW = 3.6, TY = 11.4;

export function buildPlz({ g, mat, S, sh }) {
  const h = parts(S);
  const wl = (x0, y0, z0, x1, y1, z1) => h.tube([x0, y0, z0], [x1, y1, z1], 0.28, 0.28, WELD, 4); // weld seam
  // ---- chassis: dozer tub, flat deck ----
  h.hull([[-22, 3.4], [16, 3.4], [21.5, 6], [16, 9], [-22, 9.4]].flatMap(([x, z]) => both.map((s) => [x, s * 8.8, z])), PLATE_D);
  h.bev(-15, 0, 13, 17, 9.4, 0.8, RUST_D, 0.25); // engine deck
  for (let x = -20.5; x <= -10; x += 2.6) h.box(x, 0, 0.9, 13, 10.15, 0.25, BLACK);
  // ---- casemate: welded plates, uneven, sloped front ----
  h.hull([[-14, -8.4, 9.4], [-14, 8.4, 9.4], [10, -8.4, 9.4], [10, 8.4, 9.4], [20, -7, 9.4], [20, 7, 9.4], [-13, -7.4, 10.8], [-13, 7.4, 10.8], [8, -7.4, 10.8], [8, 7.4, 10.8], [15, -5.6, 10.8], [15, 5.6, 10.8]], PLATE);
  h.hull([[10, -8.4, 9.4], [10, 8.4, 9.4], [20.4, -7.2, 9.4], [20.4, 7.2, 9.4], [9, -7.6, 11], [9, 7.6, 11], [15.4, -5.6, 11], [15.4, 5.6, 11]], PLATE_L); // glacis plate
  h.hull([[16, -7, 9.8], [16, 0.2, 9.8], [20, -6.4, 9.8], [20, 0.2, 9.8], [15.6, -6.6, 10.8], [15.6, 0.2, 10.8]], RUST); // patch on the glacis, left
  h.box(14, 3.4, 4.2, 3.6, 10.9, 0.5, PLATE_D); h.box(11.4, -4.4, 3.2, 3, 10.9, 0.4, RUST_D);
  h.box(12, 0, 2.2, 0.8, 10.9, 0.3, BLACK); // driver slit
  wl(9, -8, 11, 15.4, -5.6, 11); wl(9, 8, 11, 15.4, 5.6, 11); wl(9.2, -8.2, 9.8, 9.2, -8.2, 10.8); wl(9.2, 8.2, 9.8, 9.2, 8.2, 10.8);
  for (const s of both) {
    // add-on plates on the casemate flanks, each a different size, a few rivets
    h.box(-6, s * 8.6, 9, 0.7, 9.6, 2.5, s > 0 ? RUST : PLATE_L); h.box(2.6, s * 8.7, 6.4, 0.7, 9.8, 2.3, s > 0 ? PLATE_D : RUST_D); h.box(-12, s * 7.8, 3.2, 0.7, 9.4, 2.6, PLATE_L);
    for (const [x, z] of [[-9.8, 10], [-2, 10], [-2, 11.3], [0, 10.4], [5, 10.6], [5, 11.6]]) h.box(x, s * 9.1, 0.7, 0.4, z, 0.5, STEEL);
    wl(-9.3, s * 8.9, 10.7, 8, s * 8.9, 10.7);
    // fenders and side skirt of mismatched sheets, team colour as stripes
    h.bev(-3, s * 12, 36, 6.8, 8.6, 1.1, PLATE_D, 0.3);
    const sx = [[14, 7, 4.2, PLATE_L], [6.8, 8, 5.2, RUST], [-1.8, 6, 3.6, PLATE], [-8.4, 7.4, 4.8, PLATE_D], [-15.6, 6.4, 4.4, RUST_D]];
    for (const [x, L, hz, c] of sx) { h.box(x, s * 15.4, L, 0.9, 8.6 - hz, hz, c); h.box(x, s * 15.9, L - 1.2, 0.3, 8.8 - hz, 0.3, WELD); }
    h.box(6.8, s * 15.95, 5, 0.3, 5, 1.6, sh.C); h.box(-8.4, s * 15.95, 5, 0.3, 5.6, 1.6, sh.C);
    // jerrycans and a roll of wire on the fender
    h.bev(-18.5, s * 12.6, 2.2, 1.4, 9.7, 2.6, CAN, 0.2); h.bev(-15.8, s * 12.6, 2.2, 1.4, 9.7, 2.6, RUST, 0.2);
    h.tube([4, s * 12.5, 11.2], [8, s * 12.5, 11.2], 1.1, 1.1, MESH, 6);
    // dozer push arms to the blade
    h.tube([13, s * 9.6, 5.4], [25, s * 9.6, 5.8], 1, 1, PLATE_D, 6); h.tube([15, s * 6.2, 5], [25.4, s * 6.4, 6], 0.7, 0.7, STEEL, 6);
    h.tube([14, s * 9.6, 8.4], [25, s * 9.2, 8], 0.5, 0.5, STEEL, 4); // hydraulic ram
    h.box(24.4, s * 9.6, 1.6, 2.2, 4.4, 3.6, PLATE_D); // blade bracket
  }
  // ---- the dozer blade: thick curved plate with a cutting edge, riveted ribs ----
  h.hull([[24, -15.5, 3], [24, 15.5, 3], [26.8, -15.5, 2], [26.8, 15.5, 2], [24.4, -15.5, 9.8], [24.4, 15.5, 9.8], [25.6, -15.5, 8.8], [25.6, 15.5, 8.8], [27.2, -15.5, 4.2], [27.2, 15.5, 4.2]], BLADE);
  h.box(26.4, 0, 1.2, 31, 1.4, 0.8, STEEL); // cutting edge
  h.box(25.2, 0, 1.2, 31, 9.8, 0.6, BLADE_D); // top lip
  for (let y = -12; y <= 12; y += 6) h.box(27.4, y, 0.5, 0.9, 3.4, 5.4, PLATE_D); // ribs
  h.hull([[26.9, -9, 4], [26.9, -4, 4], [27.6, -9, 8], [27.6, -4, 8], [26.9, -9, 7.4], [26.9, -4, 7.4]], RUST); // dented patch
  for (const y of [-13, -8, 8, 13]) for (const z of [4.4, 7.8]) h.box(27.7, y, 0.4, 0.5, z, 0.5, STEEL);
  // ---- stern: exhaust, towing log, wire mesh, barrel ----
  h.tube([-19, 6, 9.6], [-19, 6, 20], 0.7, 0.55, DARK, 6); h.tube([-19, 6, 20], [-19, 6, 20.5], 0.9, 0.9, RUST_D, 6);
  h.tube([-19, 9, 9.6], [-19, 9, 16], 0.5, 0.5, DARK, 6); // second, shorter pipe
  h.tube([-23, -6, 10.4], [-23, 6, 10.4], 1.3, 1.3, RUST_D, 8);
  h.box(-23.6, 0, 0.5, 20, 4, 5, MESH); for (const y of [-8, -2.7, 2.7, 8]) h.box(-23.8, y, 0.4, 0.4, 4, 5, STEEL);
  h.hull([[-23, -3, 9.6], [-23, 3, 9.6], [-20.5, -3, 9.6], [-20.5, 3, 9.6], [-23, -3, 13], [-23, 3, 13]], PLATE_D);
  h.bev(-17, -5, 4, 2.6, 9.7, 2.8, RUST, 0.3); h.bev(-17, 5.4, 3, 2.6, 9.7, 2.0, PLATE_L, 0.3);
  h.flush(g, mat);

  // ---- running gear: wide dozer tracks, six small road wheels, idler front, sprocket behind ----
  const path = [[-18.5, 7.4], [18, 7.4]];
  for (const a of [60, 30, 0, -30, -60, -90]) path.push([20 + 3.2 * Math.cos((a * Math.PI) / 180), ZW + 0.2 + 3.2 * Math.sin((a * Math.PI) / 180)]);
  for (const a of [-90, -120, -150, -180, -210, -240]) path.push([-20 + 3.2 * Math.cos((a * Math.PI) / 180), ZW + 0.2 + 3.2 * Math.sin((a * Math.PI) / 180)]);
  const tracks = trackSet(g, mat, S, path, [-TY, TY], 2.4, (p) => { p.slab([-0.9, 0.9, -2.3, 2.3, -0.3], [-0.6, 0.6, -2, 2, 0.45], TRACK); p.box(0, 0, 0.5, 4.2, 0.4, 0.55, RUST_D); });
  const road = both.flatMap((s) => [...Array(6).keys()].map((i) => ({ x: -13.5 + i * 5.8, y: s * TY, z: ZW, r: 3 })).concat([{ x: 20, y: s * TY, z: ZW + 0.2, r: 2.8 }]));
  const roadSet = wheelSet(g, mat, S, road, (p) => {
    p.tube([0, -1.8, 0], [0, 1.8, 0], 3, 3, RUB, 12); p.tube([0, -2.1, 0], [0, 2.1, 0], 2.1, 2.1, RUST_D, 10);
    for (let k = 0; k < 3; k++) { const a = (k * 2 * Math.PI) / 3; p.tube([Math.cos(a) * 1.3, -2.3, Math.sin(a) * 1.3], [Math.cos(a) * 1.3, 2.3, Math.sin(a) * 1.3], 0.3, 0.3, BLACK, 4); }
  });
  const sprSet = wheelSet(g, mat, S, both.map((s) => ({ x: -20, y: s * TY, z: ZW + 0.2, r: 3 })), (p) => {
    p.tube([0, -1.4, 0], [0, 1.4, 0], 1.8, 1.8, PLATE_D, 8);
    for (let k = 0; k < 8; k++) { const a = (k * 2 * Math.PI) / 8; p.tube([Math.cos(a) * 1.7, 0, Math.sin(a) * 1.7], [Math.cos(a) * 3.1, 0, Math.sin(a) * 3.1], 0.6, 0.45, STEEL, 4); }
  });

  // ---- turret: a plate box on a barrel ring, asymmetric ----
  const OX = -1.5, tg = new THREE.Group();
  tg.position.set(OX * S, 0, 0);
  g.add(tg);
  const t = parts(S, OX);
  t.disc(OX, 0, 10.2, 0.9, 7.4, DARK, 10); // slewing ring (barrel)
  t.disc(OX, 0, 10.6, 0.5, 7.8, RUST_D, 10);
  t.hull([[-12, -7.6, 11], [-12, 7.6, 11], [5, -8, 11], [5, 8, 11], [9, -4, 11], [9, 4, 11], [-11, -6.6, 15.8], [-11, 6.6, 15.8], [4, -7, 15.8], [4, 7, 15.8], [8.4, -3.4, 15.4], [8.4, 3.4, 15.4]], PLATE);
  t.hull([[5, -8, 11], [5, 8, 11], [9.4, -3.8, 11], [9.4, 3.8, 11], [4.6, -7.2, 16], [4.6, 7.2, 16], [8.6, -3, 15.6], [8.6, 3, 15.6]], PLATE_L); // front plate
  t.box(5.4, 0, 1.6, 9, 11.2, 3.6, RUST_D); t.box(2.5, -5.4, 4, 3, 15.8, 0.5, PLATE_D); // mantlet patch, roof plate
  for (const s of both) {
    t.box(-3, s * 8.2, 11.6, 0.9, 11.2, 3.6, s > 0 ? RUST : PLATE_L); // spaced add-on armour on the flanks
    t.box(-5.2, s * 8.7, 5, 0.6, 12.2, 1.6, PLATE_D);
    t.box(-3, s * 8.7, 6, 0.4, 14, 0.9, sh.C); // team stripe
    for (const x of [-8, -3, 2]) t.box(x, s * 8.8, 0.5, 0.5, 14.6, 0.5, STEEL);
    t.hull([[-3, s * 8.4, 15.6], [3, s * 8.4, 15.6], [-3, s * 8.8, 12.4], [3, s * 8.8, 12.4], [-3, s * 6.6, 15.8], [3, s * 6.6, 15.8]], PLATE_D);
  }
  t.box(-12.8, 0, 2.2, 13, 11.4, 3.4, MESH); t.box(-13.6, -4, 2, 3.4, 11.2, 4, CAN); // rear stowage cage with a can
  t.bev(-9, 4.2, 5, 3.4, 15.8, 1.2, PLATE_L, 0.3); t.disc(-5.4, -3.6, 15.8, 1.6, 2, DARK, 8); // hatch cover and cupola
  t.tube([-5.4, -3.6, 17.6], [1, -3.6, 17.6], 0.3, 0.3, BLACK, 6); // light mg
  t.bag(-9.4, -1.6, 15.8, 0.2, BAG, 6.4, 3.8, 2.4); t.bag(-9, 7.4, 11.2, 0.6, BAG, 7, 4, 2.4); t.bag(-9.4, -7.4, 11.2, -0.4, BAG, 7, 4, 2.4); // sandbags
  t.tube([-10, 5.8, 15.8], [-10.6, 5.8, 29], 0.2, 0.12, BLACK, 4); // antenna
  t.flush(tg, mat);

  // ---- the gun: a fat pipe with a welded collar and a slotted muzzle brake ----
  const bg = new THREE.Group();
  tg.add(bg);
  const gn = parts(S, OX), Z = 12.8;
  gn.bev(9.8, 0, 3.6, 5.6, 10.6, 4.4, RUST_D, 0.5); // mantlet lump
  gn.tube([10, 0, Z], [42, 0, Z], 1.05, 1.05, PLATE_D, 8);
  gn.tube([11, 0, Z], [22, 0, Z], 1.6, 1.5, PLATE, 8); // heavy sleeve
  gn.tube([22, 0, Z], [22.8, 0, Z], 1.9, 1.9, WELD, 8); gn.tube([30, 0, Z], [31, 0, Z], 1.6, 1.6, RUST, 8); gn.tube([36, 0, Z], [36.8, 0, Z], 1.5, 1.5, WELD, 8);
  gn.tube([22.8, 0.4, Z + 2.2], [30, 0.4, Z + 2.2], 0.35, 0.35, STEEL, 4); gn.tube([24, 0.4, Z + 1.7], [24, 0.4, Z + 2.2], 0.25, 0.25, STEEL, 4);
  gn.tube([42, 0, Z], [44.7, 0, Z], 1.5, 1.5, RUST_D, 8); // muzzle brake
  for (const x of [42.8, 43.9]) gn.tube([x, 0, Z], [x + 0.35, 0, Z], 1.75, 1.75, BLACK, 8);
  gn.flush(bg, mat);

  /** Per frame: wheels and sprockets turn with the distance, the links run round the loop. */
  const pose = (u = {}, tt = 0, m = {}) => {
    if (PERF.on) return;
    const dist = m.dist || 0;
    tracks.run(dist); roadSet.roll(dist); sprSet.roll(dist);
  };
  return { tg, bg, ec: 1, es: 0, pose, piv: [(9.8 - OX) * S, Z * S], ej: [(-13.6 - OX) * S, 14 * S] };
}
