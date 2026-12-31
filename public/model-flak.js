// model-flak.js - the air defense emplacement (unit 'flak', "Luftabwehrsystem", Bene 31.12.2026), one look per faction and three
// levels each. Terra Magnum: a remote autocannon turret on a container base with its own fire-control radar (the picture Bene
// sent: Skyshield). Krasny Vektor: twin and quad guns on a towed carriage, at level 3 an armoured turret with a dish. La Familia:
// heavy machine guns on a pedestal of tyres under a parasol. Nunca Voltar: whatever fires, welded to a tractor wheel.
// Interface like the other emplacements: { nest: { base, tg, gun, muzzles }, crew, pose }. Field units: x forward, y sideways, z height.
import * as THREE from 'three';
import { parts, PAL } from './model-parts.js';
import { ground, seatGunner, flatTyre, pennant } from './model-fort-kit.js';

const GZ = 0.5;

/** The rig every look shares: what stands, what turns, and the raised cradle whose `gun` kicks back along its own axis. */
function rig(g, S, [px, pz], elev) {
  const base = new THREE.Group(), tg = new THREE.Group(), pivot = new THREE.Group(), gun = new THREE.Group();
  g.add(base, tg); tg.add(pivot); pivot.add(gun);
  pivot.position.set(px * S, pz * S, 0); pivot.rotation.z = elev;
  return { base, tg, gun };
}

/** Barrels from x0 to x1 in the cradle at the places [y, z]; returns their mouths for the muzzle flashes. */
function barrels(r, S, at, x0, x1, rad, col = PAL.GUN) {
  return at.map(([y, z]) => {
    r.tube([x0, y, z], [x1, y, z], rad, rad * 0.85, col, 8);
    r.tube([x0, y, z], [x0 + (x1 - x0) * 0.45, y, z], rad * 1.45, rad * 1.45, PAL.STEEL, 8); // the jacket
    r.tube([x1 - 1.4, y, z], [x1 + 0.2, y, z], rad * 1.3, rad * 1.3, PAL.BLACK, 8); // the brake
    return new THREE.Vector3((x1 + 0.6) * S, z * S, y * S);
  });
}

const done = (base, tg, gun, muzzles, variant, crew = [], pose = () => {}) => ({ nest: { base, tg, gun, muzzles, backs: [], one: muzzles.length === 1 }, crew, pose, variant });

/** A dish or bar that turns for ever; returns the pose function. */
const spin = (group) => () => { group.rotation.y = (performance.now() / 700) % (Math.PI * 2); };

export function flakTF({ g, mat, S, sh, lv = 1 }) {
  const TAN = '#b9a06a', TAN_D = '#978052', TAN_L = '#cdb782';
  const { base, tg, gun } = rig(g, S, [1.5, 13.4], 0.66);
  const b = parts(S);
  b.disc(0, 0, 0, GZ, 17, '#8f8a7c', 16, 16); // a gravel pad with a concrete slab
  b.bev(0, 0, 19, 19, GZ, 0.5, '#a9a497', 0.12);
  // the base: a box with hatches and a mesh deck
  b.bev(0, 0, 14.5, 13, GZ + 0.5, 6.2, TAN, 0.6);
  for (const s of [-1, 1]) { for (const x of [-4.6, 0, 4.6]) b.box(x, s * 6.55, 3.6, 0.25, 2, 4.2, TAN_D); b.box(0, s * 5.4, 12, 1.4, 7.2, 0.3, PAL.GUN); }
  b.box(-7.35, 0, 0.3, 4.4, 2.2, 3.6, TAN_D); b.box(7.35, 2.6, 0.3, 2.2, 3.4, 2.2, PAL.BLACK);
  b.box(4.6, -6.75, 3, 0.2, 5.6, 0.8, sh.C); b.box(-4.6, 6.75, 3, 0.2, 5.6, 0.8, sh.C);
  for (const [x, y, a] of [[8.6, 6.8, 0.1], [8.9, 3.4, -0.15], [8.4, -7, 0.2]]) { b.bag(x, y, GZ + 0.5, Math.PI / 2 + a, PAL.BAG, 5.4, 3.2, 2); b.bag(x - 0.3, y - 0.2, GZ + 2.4, Math.PI / 2 - a, PAL.BAG_D, 5, 3, 1.9); }
  // the fire-control radar beside it, behind a mound of bags; larger with every level
  const radar = new THREE.Group();
  if (lv >= 2) {
    const rx = -14.5, ry = 9, top = lv >= 3 ? 19 : 16;
    for (let row = 0; row < 3; row++) for (let i = 0; i < 4 - (row % 2); i++) b.bag(rx + 4 - row * 0.6, ry - 6 + i * 3.9 + (row % 2) * 1.9, GZ + row * 2.1, Math.PI / 2, [PAL.BAG, PAL.BAG_D, PAL.BAG_L][(i + row) % 3], 4.4, 3, 2.3);
    b.tube([rx, ry, GZ], [rx, ry, top], 1.6, 1.1, TAN_D, 8);
    const d = parts(S), k = lv >= 3 ? 1.3 : 1;
    d.bev(0, 0, 3.4, 4.2 * k, 0, 3.2, TAN, 0.4);
    d.tube([1.6, 0, 1.6], [2.6, 0, 1.6], 2.6 * k, 2.6 * k, TAN_L, 12); // the round tracking antenna
    d.box(0, 0, 0.8, 0.8, 3.2, 1.8, TAN_D);
    d.bev(0, 0, 2.4, 11 * k, 5, 2.1, TAN_L, 0.5); // the search antenna bar
    d.box(1.25, 0, 0.1, 10.4 * k, 5.6, 0.8, sh.C);
    d.flush(radar, mat);
    radar.position.set(rx * S, top * S, ry * S);
    base.add(radar);
  }
  b.flush(base, mat);
  // the turret: angular, sloped on all sides
  const t = parts(S);
  t.tube([0, 0, 7], [0, 0, 8.4], 5.6, 5.2, PAL.GUN, 12);
  t.slab([-6.5, 5.5, -4.6, 4.6, 8.2], [-9.5, 8.5, -6.8, 6.8, 11.4], TAN_D);
  t.slab([-9.5, 8.5, -6.8, 6.8, 11.4], [-6, 3.5, -4.6, 4.6, 15.4], TAN);
  for (const s of [-1, 1]) { t.box(-2, s * 5.9, 5, 0.3, 11.6, 1, sh.C); t.bev(4.2, s * 2.9, 3.6, 1.8, 12.6, 3, TAN_D, 0.3); }
  t.tube([-4.6, -2.6, 15], [-4.6, -2.6, 17.6], 0.9, 0.9, TAN_L, 8); t.box(-4.6, -2.6, 1.6, 1.8, 17, 1.4, PAL.BLACK); // the sight
  if (lv >= 3) for (const s of [-1, 1]) { // missile boxes on both cheeks
    t.bev(-1.5, s * 8.4, 9.6, 3.4, 10.4, 4, TAN_L, 0.4);
    for (const [dy, dz] of [[-0.8, 1.1], [0.8, 1.1], [-0.8, 2.9], [0.8, 2.9]]) t.tube([3.3, s * 8.4 + dy, 10.4 + dz], [3.55, s * 8.4 + dy, 10.4 + dz], 0.7, 0.7, PAL.BLACK, 8);
  }
  t.flush(tg, mat);
  const r = parts(S), at = lv >= 3 ? [[-1.3, 0], [1.3, 0]] : [[0, 0]];
  r.slab([-3, 13, -2.6, 2.6, -1.8], [-2, 9, -1.7, 1.7, 1.8], TAN); // the long tapering sleeve of the gun
  const muzzles = barrels(r, S, at, 8, 24, lv >= 2 ? 0.95 : 0.8);
  r.box(2, 0, 4, 4.4, 1.6, 0.8, TAN_D); r.box(10.5, 0, 1.2, 3.4, -1.2, 2.4, sh.C);
  r.flush(gun, mat);
  return done(base, tg, gun, muzzles, 'aegis' + lv, [], lv >= 2 ? spin(radar) : undefined);
}

export function flakKrasny({ g, mat, S, sh, lv = 1, crew = '' }) {
  const GRN = '#56603c', GRN_D = '#3f472c', GRN_L = '#6d7850';
  const { base, tg, gun } = rig(g, S, [1.2, lv >= 3 ? 13 : 10], 0.62);
  const b = parts(S);
  ground(b, 16, '#8a6f4c', '#765d3f', '#a9925c', 14);
  for (const an of [0.8, 2.35, 3.93, 5.5]) { // the four legs of the carriage with their jacks
    const x = Math.cos(an) * 12, y = Math.sin(an) * 12;
    b.tube([0, 0, 3.4], [x, y, GZ + 1], 0.9, 0.7, GRN_D, 6); b.disc(x, y, GZ, 1, 1.9, PAL.STEEL, 8);
  }
  b.disc(0, 0, 2.2, 2.2, 5, GRN, 12);
  b.crate(-12.6, 9.2, GZ, 0.4, 8, 5, 3.2); b.crate(-12.2, -9.4, GZ, -0.3, 8, 5, 3.2); b.crate(-12.4, -9.2, GZ + 3.2, 0.1, 7, 4.4, 2.8);
  pennant(b, -4, 14, 18, sh.C, PAL.WOOD_D, -5);
  b.flush(base, mat);
  const t = parts(S), dish = new THREE.Group();
  t.tube([0, 0, 4.2], [0, 0, 6], 4.4, 4.4, GRN_D, 12);
  if (lv < 3) {
    for (const s of [-1, 1]) { t.bev(0.6, s * 3.6, 4, 1.2, 5.4, 6, GRN, 0.3); t.bev(1, s * 5.6, 4.6, 2.8, 6.4, 3.6, GRN_D, 0.4); t.box(3.45, s * 5.6, 0.2, 2.4, 7.4, 1, sh.C); }
  } else { // an armoured turret round the four guns, the radar dish on its back
    t.bev(-1.5, 0, 13, 13, 6, 5, GRN, 1.4);
    t.slab([-8, 5, -6.5, 6.5, 11], [-7, 1, -5, 5, 15], GRN_L);
    for (const s of [-1, 1]) t.box(-2, s * 6.6, 7, 0.2, 8, 1.2, sh.C);
    t.tube([-6, 0, 15], [-6, 0, 17.4], 0.8, 0.8, GRN_D, 8);
    const d = parts(S);
    d.tube([-0.3, 0, 0], [0.5, 0, 0], 3.8, 4.2, GRN_L, 14); d.tube([0.5, 0, 0], [0.8, 0, 0], 3.6, 3.6, '#8f9a6c', 14); d.tube([0.8, 0, 0], [2.4, 0, 0], 0.35, 0.25, PAL.STEEL, 6);
    d.flush(dish, mat); dish.position.set(-6 * S, 20 * S, 0); tg.add(dish);
  }
  t.flush(tg, mat);
  const r = parts(S), at = lv === 1 ? [[-1.6, 0], [1.6, 0]] : [[-2.4, 1], [2.4, 1], [-2.4, -1.2], [2.4, -1.2]];
  r.bev(-0.5, 0, 6.5, lv === 1 ? 4.6 : 6.4, lv === 1 ? -1.3 : -2.2, lv === 1 ? 2.6 : 4.4, GRN_D, 0.4);
  const muzzles = barrels(r, S, at, 2.4, lv >= 3 ? 19 : 17, 0.62);
  for (const [y] of at.slice(0, 2)) r.bev(-1.2, y * 1.55, 3.6, 1.5, -1, 2.8, GRN_L, 0.25); // the ammunition boxes
  r.flush(gun, mat);
  if (lv >= 3) return done(base, tg, gun, muzzles, 'krasny3', [], () => { dish.rotation.y = Math.sin(performance.now() / 900) * 0.7; });
  const { d } = seatGunner({ tg, mat, S, sh, crew, x: -6.4, grips: [[-2.6, 1.2, 8.6], [-2.6, -1.2, 8.6]] });
  return done(base, tg, gun, muzzles, 'krasny' + lv, [d]);
}

export function flakCartel({ g, mat, S, sh, lv = 1, crew = '' }) {
  const WHITE = '#e7e2d4', GOLD = '#d4a93c', PINK = '#d8628f';
  const { base, tg, gun } = rig(g, S, [1.2, 11.2], 0.62);
  const b = parts(S);
  ground(b, 16, '#d9c08e', '#c7ac78', '#e8d6a8', 12);
  for (let i = 0; i < 3; i++) flatTyre(b, 0, 0, GZ + i * 2, 6.4 - i * 0.5, '#22221f', 2);
  b.tube([0, 0, GZ], [0, 0, 7.4], 2, 1.8, PAL.STEEL, 8);
  if (lv >= 2) for (let i = 0; i < 9; i++) { const an = -1.5 + i * 0.375; b.bag(Math.cos(an) * 12.4, Math.sin(an) * 12.4, GZ, an + Math.PI / 2, i % 2 ? PAL.BAG : PAL.BAG_L, 5, 3.2, 2.4); }
  b.crate(-12, 9, GZ, 0.5, 8, 5, 3.2); b.crate(-12.6, -8.6, GZ, -0.4, 7, 4.6, 3);
  b.tube([-9, -11, GZ], [-9, -11, 19], 0.35, 0.3, PAL.WOOD, 6); // the parasol
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4, c = a + Math.PI / 4, rr = 7.4;
    b.hull([[-9, -11, 20.6], [-9 + Math.cos(a) * rr, -11 + Math.sin(a) * rr, 18], [-9 + Math.cos(c) * rr, -11 + Math.sin(c) * rr, 18], [-9, -11, 19.9]], i % 2 ? sh.C : WHITE);
  }
  b.flush(base, mat);
  const t = parts(S), dish = new THREE.Group();
  t.disc(0, 0, 7.2, 1, 4, lv >= 3 ? GOLD : PAL.STEEL, 10);
  for (const s of [-1, 1]) t.bev(0.6, s * 3.4, 3.4, 0.9, 7.6, 4.8, WHITE, 0.25);
  t.bev(3.4, 0, 0.9, 9, 6.8, 3.4, PINK, 0.3); t.box(3.9, 0, 0.15, 7, 8, 0.8, lv >= 3 ? GOLD : sh.C);
  t.flush(tg, mat);
  const r = parts(S), at = lv === 1 ? [[-1.1, 0], [1.1, 0]] : [[-2.2, 0.9], [2.2, 0.9], [-2.2, -0.9], [2.2, -0.9]];
  r.bev(-0.6, 0, 6, lv === 1 ? 4 : 6, -1.5, 3, lv >= 3 ? GOLD : WHITE, 0.4);
  const muzzles = barrels(r, S, at, 2.2, 14.5, 0.48, lv >= 3 ? '#8a6d22' : PAL.GUN);
  for (const s of [-1, 1]) r.bev(-1, s * (lv === 1 ? 3 : 4), 3.4, 1.8, -1.6, 2.8, PAL.OLIVE, 0.25);
  r.flush(gun, mat);
  if (lv >= 3) { // a satellite dish from somebody's roof, used as a radar
    const d = parts(S);
    d.tube([-0.2, 0, 0], [0.5, 0, 0], 4.4, 4.8, WHITE, 14); d.tube([0.5, 0, 0], [2.8, 0, -0.6], 0.3, 0.2, PAL.STEEL, 5);
    d.flush(dish, mat); dish.position.set(-12 * S, 11 * S, 11 * S);
    const p = parts(S); p.tube([-12, 11, GZ], [-12, 11, 11], 0.6, 0.45, PAL.STEEL, 6); p.flush(base, mat); base.add(dish);
  }
  const { d } = seatGunner({ tg, mat, S, sh, crew, x: -6, grips: [[-2.6, 1.1, 9.6], [-2.6, -1.1, 9.6]] });
  return done(base, tg, gun, muzzles, 'cartel' + lv, [d], lv >= 3 ? () => { dish.rotation.y = Math.sin(performance.now() / 1100) * 1.1; } : undefined);
}

export function flakFreedom({ g, mat, S, sh, lv = 1, crew = '' }) {
  const RUSTY = '#8a5a34', PLATE = '#6f6a58', PLATE_D = '#55503f';
  const { base, tg, gun } = rig(g, S, [1.4, 11], 0.66);
  const b = parts(S);
  ground(b, 16, '#9c7b4e', '#85673f', '#b7a060', 14);
  flatTyre(b, 0, 0, GZ, 8.6, '#22221f', 3.4); b.disc(0, 0, GZ, 3, 4.6, RUSTY, 10); // a tractor wheel as the turntable
  b.tube([0, 0, 3], [0, 0, 8], 1.4, 1.1, RUSTY, 8);
  for (const an of [0.6, 2.5, 4.4]) b.tube([0, 0, 5], [Math.cos(an) * 9.5, Math.sin(an) * 9.5, GZ], 0.5, 0.4, RUSTY, 6);
  b.crate(-12.4, 8.8, GZ, 0.3, 8, 5, 3.2); b.tube([-11, -10, GZ], [-11, -10, 6.4], 2.6, 2.6, '#7d3c2c', 10); b.disc(-11, -10, 6.4, 0.3, 2.3, PAL.STEEL, 10);
  pennant(b, -5, -14, 19, sh.C, PAL.WOOD_D, -5);
  if (lv >= 2) for (let i = 0; i < 4; i++) { const an = -0.9 + i * 0.6; b.at(Math.cos(an) * 13, Math.sin(an) * 13, an, GZ, (q) => { q.box(0, 0, 0.7, 6.4, 0, 4.4 + (i % 2), i % 2 ? PLATE : RUSTY); q.box(0.45, 0, 0.1, 4, 2.4, 0.9, sh.C); }); }
  b.flush(base, mat);
  const t = parts(S);
  for (const s of [-1, 1]) { t.tube([0, s * 2.6, 6.4], [1.4, s * 2.6, 11], 0.55, 0.55, PAL.STEEL, 6); t.box(2.6, s * 4.8, 0.6, 3.6, 7.6, 5 + s, s > 0 ? PLATE : PLATE_D); }
  t.tube([0, -2.6, 7], [0, 2.6, 7], 0.7, 0.7, RUSTY, 8);
  t.flush(tg, mat);
  const r = parts(S), at = lv === 1 ? [[-1.3, 0], [1.3, 0]] : [[-2.6, 0.6], [-0.9, -0.6], [0.9, 0.8], [2.6, -0.4]];
  r.box(-0.5, 0, 6, lv === 1 ? 4 : 7, -1.2, 1.2, PAL.WOOD);
  const muzzles = barrels(r, S, at, 0.5, 15, 0.45, PAL.GUN);
  for (const [y, z] of at) r.bev(-1.4, y, 4.2, 1.2, z - 0.9, 1.8, RUSTY, 0.2);
  r.tube([4, -3.4, -0.6], [4, 3.4, -0.6], 0.4, 0.4, PAL.STEEL, 6); r.tube([-3.4, 0, -0.6], [-3.4, 0, 3.6], 0.3, 0.3, PAL.STEEL, 5); r.disc(-3.4, 0, 3.6, 0.3, 1.2, PAL.BRASS, 8); // a bicycle bell of a sight
  if (lv >= 3) for (const s of [-1, 1]) { // a bundle of pipes with home-made rockets on each side
    for (const [dy, dz] of [[0, 0], [1.6, 0], [0.8, 1.4]]) { r.tube([-3, s * (4.4 + dy), 1 + dz], [7, s * (4.4 + dy), 1 + dz], 0.75, 0.75, PLATE_D, 8); r.tube([7, s * (4.4 + dy), 1 + dz], [8.8, s * (4.4 + dy), 1 + dz], 0.65, 0.1, sh.C, 8); }
    r.box(2, s * 5.2, 1, 3.6, 0.6, 2.6, RUSTY);
  }
  r.flush(gun, mat);
  const { d } = seatGunner({ tg, mat, S, sh, crew, x: -6.2, grips: [[-2.8, 1.2, 9], [-2.8, -1.2, 9]] });
  return done(base, tg, gun, muzzles, 'freedom' + lv, [d]);
}

export const FLAK = { aegis: flakTF, krasny: flakKrasny, cartel: flakCartel, freedom: flakFreedom };
