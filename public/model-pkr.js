// model-pkr.js - the "Panzerkarre" (pkr) of the Rebels: a home-made armoured truck. A box body welded from uneven raw steel plates, a
// cab with a mesh-guarded windscreen, sandbags and tyres as extra armour, and an open drum-ring turret with a heavy MG on a pipe stand.
// Same size, same turret centre (OX 14) and muzzle height (z 35) as the BTR, same interface: { tg, bg, ec, es, pose }.
import * as THREE from 'three';
import { parts, wheelSet, sand } from './model-parts.js';
import { PERF } from './perf.js';

const STEEL = sand('#7b7f80', 0.5), STEEL_D = sand('#5d6163', 0.5), STEEL_L = sand('#92948f', 0.5), RAW = '#a39b8a', RUST = '#7a4a2b', RUST_D = '#5a3520', RUST_L = '#94603a';
const DARK = '#2a2a2a', BLACK = '#131313', RUB = '#202022', TREAD = '#36363a', BAG = '#b6a37a', BAG_D = '#9c8a62', GLASS = '#1d2428';
const WELD = '#3d3a36', WOOD = '#8a6a3c', CAN = '#6c6f3a', LAMP = '#ffe2a0', RIM = '#8d4a2a', RIM2 = '#6d7468';
const SIZE = 0.57, both = [-1, 1];
/** where the two side guns stick out (kit units; y is mirrored) */
export const PKR_PORT = { x: -4, y: 19, z: 20 };

export function buildPkr({ g, mat, S, sh }) {
  S *= SIZE;
  const h = parts(S);
  // ---- chassis: dark frame between the wheels ----
  h.hull([[-54, -14, 8], [-54, 14, 8], [50, -14, 8], [50, 14, 8], [54, -13, 15], [54, 13, 15], [-55, -15, 15], [-55, 15, 15]], DARK);
  // ---- rear box body: uneven plates welded on, each a slightly different steel ----
  const plate = (x, y, L, W, z, hh, col) => h.box(x, y, L, W, z, hh, col);
  plate(-18, 0, 76, 40, 15, 2, STEEL_D); // floor / sill
  const rows = [[-52, -40, STEEL], [-40, -24, RUST_L], [-24, -8, RAW], [-8, 6, STEEL_L], [6, 20, RUST]];
  for (const s of both) {
    // side wall in raw plates, each a little thicker or higher than the next
    rows.forEach(([x0, x1, col], i) => {
      const zz = 17 + (i % 2) * 0.8, top = 29.5 - ((i * 7) % 3) * 0.8, ww = 1.6 + (i % 3) * 0.5;
      plate((x0 + x1) / 2, s * (20 - ww / 2 + (i % 2) * 0.4), x1 - x0 + 0.6, ww, zz, top - zz, col);
      // weld seam between plates, a thin dark box
      plate(x1, s * 20.4, 0.7, 2.4, zz - 0.2, top - zz + 0.4, WELD);
      for (const z of [zz + 1.5, top - 2]) for (const dx of [2.5, 6.5, 10.5]) if (x0 + dx < x1 - 1) plate(x0 + dx + 1, s * 21.5, 0.9, 0.9, z, 0.7, DARK); // rivets
    });
    // second layer: a patch plate and a crooked repair plate
    plate(-30, s * 22, 11, 0.8, 19, 7, STEEL_L); plate(-30, s * 22.4, 11.6, 0.4, 18.6, 0.6, WELD); plate(-30, s * 22.4, 11.6, 0.4, 26, 0.6, WELD);
    h.hull([[-9, s * 22, 18], [3, s * 22, 18], [-9, s * 22, 27], [-4, s * 22, 28], [-9, s * 23, 18.4], [3, s * 23, 18.4], [-9, s * 23, 26.6], [-4, s * 23, 27.4]], RUST_D);
    // firing slits with a hinged flap above
    for (const x of [-34, -14]) { plate(x, s * 22.2, 5, 0.6, 24, 1.6, BLACK); plate(x, s * 22.8, 7, 0.5, 25.8, 0.7, STEEL_D); }
    plate(PKR_PORT.x, s * 22.2, 4, 0.6, 22.4, 1.6, BLACK); // the side-gun port
    plate(-52, s * 22.1, 11, 0.7, 20, 6, sh.C); // the colour of the side, painted over the plates
    // spare wheel and fuel cans hung on the side
    h.tube([-26, s * 23.6, 28], [-26, s * 25.4, 28], 5, 5, RUB, 10); h.tube([-26, s * 25.4, 28], [-26, s * 25.9, 28], 2.4, 2.4, RIM2, 8);
    h.bev(-45, s * 24, 4.4, 2.4, 19, 6.4, CAN, 0.5); h.bev(-40.4, s * 24, 4.4, 2.4, 19, 6.4, RUST_D, 0.5);
    // sandbag ledge along the lower side
    for (let i = 0; i < 4; i++) h.bag(-18 + i * 8.6 + (s > 0 ? 0 : 3.5), s * 22.6, 15.4, 0, i % 2 ? BAG_D : BAG, 8.2, 4, 2.6);
    // exhaust pipe, bent up the back
    h.tube([-50, s * 8, 14], [-56, s * 8, 14], 1.7, 2, RUST_D, 7); h.tube([-56, s * 8, 14], [-56.4, s * 8, 20], 1.7, 1.5, RUST_D, 7);
  }
  // rear wall + top plates (open fighting compartment in the middle)
  plate(-55.2, 0, 1.6, 41, 17, 12, STEEL); plate(-55.6, 0, 0.7, 2.4, 17, 12.4, WELD); plate(-55.8, -9, 0.8, 18, 18, 8, RUST_L); plate(-55.8, 11, 0.8, 16, 20, 7, STEEL_L);
  plate(-45, 0, 17, 38, 29.6, 1.2, RUST_D); plate(-45, 0, 17.6, 3, 29.8, 1.2, WELD); plate(-34, 0, 5, 38, 29.6, 1.2, STEEL_L); // engine deck / roof bits
  for (let y = -14; y <= 14; y += 5) plate(-45, y, 14, 3.4, 30.8, 0.5, STEEL_D);
  plate(4, 0, 22, 1.6, 29.4, 0.8, STEEL_D); // cross strut over the troop bay
  h.tube([-30, 0, 29.6], [-31, 0, 52], 0.25, 0.15, BLACK, 4); // whip antenna
  h.tube([-31, 0, 52], [-31, 3, 52.4], 0.15, 0.15, BLACK, 3);
  // ---- cab at the front: boxy, mismatched plates, mesh guard over the windscreen ----
  plate(34, 0, 28, 38, 15, 14, RAW); // cab lower
  plate(36, 0, 22, 36, 28, 3, STEEL_D); // roof plate
  plate(34, 0, 28.8, 1.2, 28.6, 0.6, WELD);
  plate(47.5, -9, 8, 18, 15.6, 13, RUST); plate(47.5, 11, 8, 14, 15.6, 11, STEEL_L); // bonnet plates, uneven
  plate(51.6, 0, 1.2, 36, 17, 8, STEEL); // front plate
  for (let y = -12; y <= 12; y += 4) plate(52.4, y, 0.8, 1.2, 18, 6, DARK); // grille bars
  plate(46, 0, 0.8, 36, 23.6, 0.8, WELD);
  for (const s of both) {
    plate(44, s * 17, 6, 0.8, 21, 1.6, BLACK); // slit in the cab door
    plate(41, s * 19.8, 0.8, 1, 15.6, 12, WELD); // door seam
    h.tube([50, s * 17, 21], [53.2, s * 17, 21], 2.4, 2.8, DARK, 8); h.tube([53.2, s * 17, 21], [53.6, s * 17, 21], 2, 2, LAMP, 8); // lamps
    plate(26, s * 19.6, 1.2, 0.8, 18, 9, STEEL_D); // plate edge
  }
  plate(40, 0, 6, 28, 23.2, 4.2, GLASS); // windscreen glass behind the guard
  for (let y = -13; y <= 13; y += 3.4) plate(42.6, y, 0.8, 0.8, 22.8, 5.6, WELD); // guard bars up
  for (const z of [24, 26, 28]) plate(42.8, 0, 0.8, 30, z, 0.6, WELD); // guard bars across
  plate(43, -14, 0.6, 0.6, 22.5, 0.8, DARK);
  // roll cage / roof rack with tyres on the cab roof as extra armour
  for (const y of [-11, 11]) { h.tube([38, y, 31], [38, y, 31.1], 6, 6, RUB, 12); h.tube([38, y, 31.1], [38, y, 34.4], 6.4, 6.4, RUB, 12); h.disc(38, y, 34.2, 0.6, 3.6, STEEL_D, 12); }
  // front bumper ram of rail pieces
  h.tube([52.5, -20, 12], [52.5, 20, 12], 1.2, 1.2, RUST_D, 6); h.tube([52.5, -20, 12], [49, -20, 15], 1, 1, RUST_D, 5); h.tube([52.5, 20, 12], [49, 20, 15], 1, 1, RUST_D, 5);
  // tow hook / shovel / jerrycans on the cab
  h.tube([40, 20.6, 29], [28, 20.6, 29], 0.5, 0.5, WOOD, 5); h.box(44, 20.6, 4, 1, 28.6, 2.6, STEEL);
  h.flush(g, mat);

  // ---- six wheels: two small ones in front, four bigger behind, each with its own rim colour ----
  const mk = (rr, rim) => (p) => {
    p.tube([0, -4.4, 0], [0, -2.8, 0], rr - 1.2, rr, RUB, 12); p.tube([0, -2.8, 0], [0, 2.8, 0], rr, rr, RUB, 12); p.tube([0, 2.8, 0], [0, 4.4, 0], rr, rr - 1.2, RUB, 12);
    for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5; p.tube([Math.cos(a) * (rr - 0.1), -3.4, Math.sin(a) * (rr - 0.1)], [Math.cos(a) * (rr - 0.1), 3.4, Math.sin(a) * (rr - 0.1)], 0.8, 0.8, TREAD, 4); }
    for (const k of both) { p.tube([0, k * 4.2, 0], [0, k * 4.9, 0], rr * 0.5, rr * 0.46, rim, 10); p.tube([0, k * 4.9, 0], [0, k * 5.6, 0], 2, 1.4, STEEL_D, 6); }
    p.box(0, 0, 1.1, rr * 1.05, 3.3, 0.8, STEEL_L); // a mark that shows the wheel turning
  };
  const rear = [-38, -12], front = [24];
  const under = parts(S);
  for (const s of both) for (const x of [...rear, ...front]) under.tube([x, s * 12, 9.6], [x, s * 20, 9.6], 1.6, 1.6, DARK, 6);
  under.flush(g, mat);
  const wA = wheelSet(g, mat, S, both.flatMap((s) => rear.map((x) => ({ x, y: s * 23, z: 9.6, r: 9.6 }))), mk(9.6, RIM));
  const wB = wheelSet(g, mat, S, both.flatMap((s) => front.map((x) => ({ x, y: s * 23, z: 9.6, r: 9.6 }))), mk(9.6, RIM2));

  // ---- the turret: a steel drum ring on a ring mount, open on top, cage of bars, heavy MG on a pipe stand ----
  const OX = 14, tg = new THREE.Group();
  tg.position.set(OX * S, 0, 0);
  g.add(tg);
  const t = parts(S, OX);
  t.disc(OX, 0, 29.6, 1.4, 13, STEEL_D, 12); // the slewing ring
  t.disc(OX, 0, 31, 7, 11.4, RUST, 12, 11); // oil drum ring, rusty
  t.disc(OX, 0, 37.6, 0.8, 11.4, STEEL_L, 12, 11.6); // rolled rim
  for (const z of [33, 35.4]) t.disc(OX, 0, z, 0.5, 11.9, WELD, 12, 11.9); // ribs of the drum
  t.box(OX - 8, 0, 7, 12, 31, 8, STEEL_L); // a bolted-on shield plate at the back
  t.box(OX + 10.4, 0, 1.4, 14, 31.2, 6, RAW); // front shield plate with a gap for the gun
  t.box(OX + 10.6, -8, 1.5, 3, 31, 7.4, RUST_L); // spare patch
  for (const a of [0.8, 2.3, 3.9, 5.5]) t.tube([OX + Math.cos(a) * 10.6, Math.sin(a) * 10.6, 37.6], [OX + Math.cos(a) * 8.2, Math.sin(a) * 8.2, 44], 0.5, 0.5, STEEL_D, 4); // cage posts
  t.tube([OX + 5, -8, 44], [OX + 5, 8, 44], 0.4, 0.4, STEEL_D, 4); t.tube([OX - 7, -6, 44], [OX - 7, 6, 44], 0.4, 0.4, STEEL_D, 4);
  t.box(OX - 5, 0, 8, 12, 44, 0.5, RUST_D); // thin rear roof plate over the loader
  for (const s of both) { t.box(OX + 0.5, s * 11.6, 8, 0.8, 33, 4, sh.C); }
  for (let i = 0; i < 4; i++) t.bag(OX - 9 + i * 0.6, -5 + i * 3.4, 38.2, 0.3, i % 2 ? BAG_D : BAG, 5.6, 3.4, 2.2); // sandbags on the rim
  t.flush(tg, mat);
  const bg = new THREE.Group();
  tg.add(bg);
  const b = parts(S, OX);
  b.tube([OX + 1, 0, 31], [OX + 1, 0, 34], 2.2, 2.2, STEEL_D, 8); // pipe stand
  b.tube([OX + 1, 0, 34], [OX + 1, 0, 35.2], 3, 3, DARK, 8);
  b.bev(OX + 5, 0, 8, 5, 33.2, 4.4, DARK, 0.6); // receiver, ammo box beside it
  b.bev(OX + 3, 4.6, 4.4, 3, 31.6, 3.4, CAN, 0.4);
  b.tube([OX + 8, 0, 35], [OX + 22, 0, 35], 1.5, 1.5, DARK, 8); // thick jacket
  b.tube([OX + 22, 0, 35], [OX + 37, 0, 35], 0.9, 0.9, BLACK, 8);
  b.tube([OX + 35, 0, 35], [OX + 38.5, 0, 35], 1.6, 1.6, DARK, 8); // muzzle brake
  b.tube([OX - 2, 0, 35], [OX - 2.1, 0, 38], 0.5, 0.5, STEEL_D, 4); b.box(OX - 3.5, 0, 3, 0.5, 38, 0.5, BLACK); // handles/sight
  b.flush(bg, mat);
  // the barrels of the men inside, out of one slit on each side
  const side = parts(S);
  for (const s of both) { side.tube([PKR_PORT.x, s * 17, 23], [PKR_PORT.x, s * 27, 23], 0.8, 0.7, BLACK, 6); side.tube([PKR_PORT.x, s * 25, 23], [PKR_PORT.x, s * 27.4, 23], 1.1, 1.1, DARK, 6); }
  side.flush(g, mat);

  const pose = (u, time, m) => { if (!PERF.on) { const d = (m && m.dist) || 0; wA.roll(d); wB.roll(d); } };
  return { tg, bg, ec: 1, es: 0, pose };
}
