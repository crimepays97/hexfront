// model-mastodon.js - the heavy tank "Mastodon": a casemate tank destroyer after the StuG III, grown to the size of a heavy tank.
// No turret: a low hull with long fenders, a sloped casemate, the gun in a box mantlet that swings only a little (MAS in sim.js),
// seven double road wheels on swing arms, spoked sprocket and idler, spare wheels on the engine deck, track links on the casemate,
// an MG behind a shield on the roof, smoke dischargers, jerrycans. Old dark green paint, worn and rusty; only a few markings carry the team colour.
// Units are field units, like model-tank.js: x forward, y sideways, z height. Same interface as buildTank: { tg, bg, ec, es }.
import { PERF } from './perf.js';
import * as THREE from 'three';
import { collector } from './model-tank.js';
import { wheelSet, trackSet, ROLL, sand } from './model-parts.js';

const GREY = sand('#465034', 0.55), LIGHT = sand('#6b6446', 0.55), PLATE = sand('#3b442d', 0.55), DARK = '#2a2e30', BLACK = '#151718', TRACK = '#3a332d', CLEAT = '#564a3d';
const RUB = '#1d1e1f', HUB = '#525b3d', LAMP = '#e8e1c0', GLASS = '#1d2c33', CAN = '#5a5a3a', RED = '#8a2a22', RUST = '#6e4429';
const SIZE = 0.72; // of the field units the model is drawn in
const D = 17; // height of the deck and the fenders

/** collector() plus a few shapes: tb (a block from a bottom to a top rectangle), rod (a round bar between two points), loop (a profile with holes). */
function kit(S, ox = 0) {
  const c = collector(S, ox), P = (x, y, z) => new THREE.Vector3((x - ox) * S, z * S, y * S);
  c.tb = (b, t, col) => { // b, t = [x0, x1, y0, y1, z]: sloped plates, wedges, trapezoids
    const g = new THREE.BoxGeometry(1, 1, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const r = p.getY(i) > 0 ? t : b, v = P(p.getX(i) > 0 ? r[1] : r[0], p.getZ(i) > 0 ? r[3] : r[2], r[4]); p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); c.raw(g, col);
  };
  c.rod = (a, b, r, col, n = 10) => {
    const A = P(...a), B = P(...b), d = B.clone().sub(A), L = d.length(), g = new THREE.CylinderGeometry(r * S, r * S, L, n);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); c.raw(g, col);
  };
  c.loop = (outer, holes, y0, y1, col) => {
    const v = ([x, z]) => new THREE.Vector2((x - ox) * S, z * S), sh = new THREE.Shape(outer.map(v));
    for (const h of holes) sh.holes.push(new THREE.Path(h.map(v)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: (y1 - y0) * S, bevelEnabled: false }); g.translate(0, 0, y0 * S); c.raw(g, col);
  };
  return c;
}
const seeded = (seed) => { let s = seed >>> 0; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; };
/** Weathered paint: pixel patches over a face, handed to put(u, v, du, dv, colour, lift). */
function camo(rnd, pal, a0, a1, b0, b1, put, cell = 2.6) {
  for (let u = a0; u < a1 - 0.1; u += cell) for (let v = b0; v < b1 - 0.1; v += cell) {
    const r = rnd(); if (r < 0.62) continue; // the green base stays visible
    const col = r < 0.78 ? pal[0] : r < 0.92 ? pal[1] : r < 0.975 ? pal[2] : RUST;
    const du = Math.min(cell * (1 + Math.floor(rnd() * 2) * 0.5), a1 - u), dv = Math.min(cell * (1 + Math.floor(rnd() * 2) * 0.5), b1 - v);
    put(u, v, du, dv, col, 0.1 + rnd() * 0.08);
  }
}
const yr = (s, a, b) => (s > 0 ? [a, b] : [-b, -a]); // a range [a, b] on the side s
const arc = (cx, cz, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + r * Math.cos(a), cz + r * Math.sin(a)]; });

const ax = (y0, y1) => [[0, y0, 0], [0, y1, 0]]; // axle of a wheel drawn round the origin, along y
/** A spoked wheel on both sides (sprocket and idler), round the origin: rim, dark disc between the spokes, spokes, hub. Used as ONE instance. */
function spokedDraw(p, r, n) {
  for (const s of [-1, 1]) {
    p.tube(...ax(...yr(s, 17, 22.3)), r, r, GREY, 12);
    p.tube(...ax(...yr(s, 22.3, 22.45)), r - 0.9, r - 0.9, DARK, 12);
    for (let i = 0; i < n; i++) { const a = (i * 2 * Math.PI) / n + 0.2; p.tube([Math.cos(a) * 1.2, s * 22.6, Math.sin(a) * 1.2], [Math.cos(a) * (r - 0.6), s * 22.6, Math.sin(a) * (r - 0.6)], 0.45, 0.45, GREY, 4); }
    p.tube(...ax(...yr(s, 22.3, 23.3)), 1.6, 1.6, HUB, 8);
  }
}
/** One road wheel pair on both sides, round the origin: double rubber tyre, discs, hub, six bolts. */
function roadDraw(p) {
  for (const s of [-1, 1]) {
    p.tube(...ax(...yr(s, 16.2, 18.7)), 4.2, 4.2, RUB, 12); p.tube(...ax(...yr(s, 18.7, 18.9)), 3.3, 3.3, GREY, 12); // inner wheel
    p.tube(...ax(...yr(s, 19.6, 22.2)), 4.2, 4.2, RUB, 12); p.tube(...ax(...yr(s, 22.2, 22.5)), 3.4, 3.4, GREY, 12); // outer wheel
    p.tube(...ax(...yr(s, 22.5, 23.4)), 1.4, 1.4, HUB, 8);
    for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; p.tube([Math.cos(a) * 2.4, s * 22.5, Math.sin(a) * 2.4], [Math.cos(a) * 2.4, s * 22.85, Math.sin(a) * 2.4], 0.36, 0.36, DARK, 4); }
  }
}
/** A return roller pair on both sides, round the origin. */
function rollerDraw(p) {
  for (const s of [-1, 1]) { p.tube(...ax(...yr(s, 16.2, 20.4)), 1.8, 1.8, RUB, 10); p.tube(...ax(...yr(s, 15.4, 21)), 0.9, 0.9, HUB, 6); }
}
/** One track link, lying along x with its outer face up: plate on the belt and the two edge links at its sides. */
function linkDraw(p) {
  p.box(0, 0, 1.3, 7.2, -0.1, 0.45, CLEAT);
  for (const s of [-1, 1]) p.box(0, s * 3.65, 1.3, 0.3, -1.5, 1.4, CLEAT);
}

export function buildMastodon({ g, mat, S, sh }) {
  S *= SIZE;
  const pal = [sand('#3e472f', 0.55), sand('#505a3a', 0.55), LIGHT], rnd = seeded(5150), h = kit(S);
  // team colour: a square on each casemate side and on the engine deck, a band round the gun sleeve
  for (const s of [-1, 1]) h.tb([12.5, 19, ...yr(s, 23.2, 23.9), 19.4], [12.5, 19, ...yr(s, 20.9, 21.6), 25.4], sh.C);
  h.box(-22, 0, 3.2, 26, D + 1, 0.3, sh.C);

  // ---- hull: lower hull with sloped nose and tail, upper hull, the bolted armour box at the front ----
  h.tb([-40, 37, -15, 15, 2.6], [-43.5, 43, -15, 15, 9.5], DARK);
  h.box(0, 0, 87, 31, 9.5, D - 9.5, GREY);
  h.box(45, 0, 4.2, 34, 5.2, 11.6, GREY); // front armour box
  for (let y = -15; y <= 15.1; y += 3.75) for (const z of [6.6, 15]) h.box(47.25, y, 0.5, 0.9, z, 0.9, DARK);
  for (const s of [-1, 1]) { h.box(46.4, s * 12.5, 1.8, 1.4, 4, 1.4, DARK); h.box(41.5, s * 11, 1.8, 2.6, D, 1.6, DARK); h.box(42.5, s * 11, 0.4, 1.8, D + 0.4, 1, LAMP); }
  for (const s of [-1, 1]) { h.box(38, s * 6.6, 7.5, 9, D, 0.55, PLATE); h.box(34.6, s * 6.6, 0.8, 6, D + 0.55, 0.6, DARK); } // glacis hatches and their hinges
  camo(rnd, pal, 33, 43, -15, 15, (u, v, du, dv, c, l) => h.box(u + du / 2, v + dv / 2, du, dv, D, l, c));
  camo(rnd, pal, -17, 17, 5.2, 16.8, (u, v, du, dv, c, l) => h.box(47.1 + l / 2, u + du / 2, l, du, v, dv, c));

  // ---- fenders over the whole length, their lips bent down at both ends ----
  for (const s of [-1, 1]) {
    h.box(0, s * 21, 86, 12, D - 0.6, 0.6, GREY);
    h.box(0, s * 27.05, 86, 0.5, D - 1.4, 1.4, PLATE);
    h.tb([45.6, 46.8, ...yr(s, 15, 27), 13.6], [42.6, 43.8, ...yr(s, 15, 27), D], GREY);
    h.tb([-46.8, -45.6, ...yr(s, 15, 27), 13.6], [-43.8, -42.6, ...yr(s, 15, 27), D], GREY);
    for (const [a, b] of [[-42, -13], [22, 42]]) camo(rnd, pal, a, b, 15.5, 26.5, (u, v, du, dv, c, l) => h.box(u + du / 2, s * (v + dv / 2), du, dv, D, l, c));
  }

  // ---- running gear: the track loop, seven double road wheels on swing arms, four return rollers, sprocket in front, idler behind ----
  const SX = 38, IX = -39, CZ = 9.4;
  const outer = [[-31, 0], [31, 0], ...arc(SX, CZ, 6.4, -2.1, Math.PI / 2, 10), ...arc(IX, CZ, 6.4, Math.PI / 2, 4.19, 10)];
  const inner = [[-30.4, 1.6], [30.4, 1.6], ...arc(SX, CZ, 4.8, -2.1, Math.PI / 2, 10), ...arc(IX, CZ, 4.8, Math.PI / 2, 4.19, 10)];
  for (const s of [-1, 1]) {
    h.loop(outer, [inner], ...yr(s, 15.6, 22.6), TRACK);
    for (const x of [-27, -18, -9, 0, 9, 18, 27]) { // swing arms and bump stops stay in the hull; the wheels themselves are instanced below
      h.limb([x + 4, s * 15.4, 8.8], [x, s * 16.2, 5.8], 1.6, DARK); // swing arm
      h.box(x + 4.6, s * 15.6, 2.4, 1.2, 8.6, 2.2, DARK); // its bump stop
    }
  }

  // ---- the casemate: sloped all round, two front blocks either side of the gun, a roof plate over it ----
  const yAt = (z) => 24 - ((z - D) * 4.5) / 11.5; // half width of the casemate side at height z
  h.tb([-13, 22, -24, 24, D], [-10.5, 20, -19.5, 19.5, 28.5], GREY);
  for (const s of [-1, 1]) h.tb([22, 33, ...yr(s, 6.8, 23.6), D], [20, 26.4, ...yr(s, 7.4, 19.5), 28.5], GREY);
  h.box(22.6, 0, 5.2, 14.8, 27.8, 0.7, GREY);
  const xAt = (z) => 33 - ((z - D) * 6.6) / 11.5; // the sloped front face of the two blocks
  for (const s of [-1, 1]) camo(rnd, pal, 7.8, 19.2, D + 0.3, 28.2, (u, v, du, dv, c, l) => h.tb([xAt(v), xAt(v) + l, ...yr(s, u, u + du), v], [xAt(v + dv), xAt(v + dv) + l, ...yr(s, u, u + du), v + dv], c));
  h.tb([31.1, 32.4, 11, 18, 19.8], [29.3, 30.6, 11.3, 17.7, 23.6], PLATE); // the driver's visor
  h.tb([31.9, 32.5, 12, 17, 21.2], [31.3, 31.9, 12.2, 16.8, 22.4], GLASS);
  for (const s of [-1, 1]) {
    camo(rnd, pal, -10, 19.5, D + 0.2, 28.3, (u, v, du, dv, c, l) => h.tb([u, u + du, ...yr(s, yAt(v), yAt(v) + l), v], [u, u + du, ...yr(s, yAt(v + dv), yAt(v + dv) + l), v + dv], c));
    for (let i = 0; i < 3; i++) h.rod([26.5 - i * 0.4, s * (yAt(19.5 + i * 2.6) - 0.6), 19.5 + i * 2.6], [29.2 - i * 0.4, s * (yAt(19.5 + i * 2.6) + 1.6), 21.8 + i * 2.6], 0.85, DARK); // smoke dischargers
    for (let i = 0; i < 9; i++) { // spare track links hung on the side of the casemate
      const x = -6.5 + i * 2.9;
      h.tb([x - 1.1, x + 1.1, ...yr(s, yAt(19.6) - 0.4, yAt(19.6) + 0.7), 19.6], [x - 1.1, x + 1.1, ...yr(s, yAt(25.4) - 0.4, yAt(25.4) + 0.7), 25.4], TRACK);
      for (const z of [19.2, 25.4]) h.box(x - 0.5, s * (yAt(z) + 0.25), 0.8, 1.1, z, 0.9, CLEAT);
    }
    h.rod([-8.5, s * (yAt(22.4) + 0.9), 22.4], [19.5, s * (yAt(22.4) + 0.9), 22.4], 0.35, BLACK);
    h.rod([-12, s * 25.9, D + 0.5], [18, s * 25.9, D + 0.5], 0.45, DARK); // crowbar on the fender
    h.post(-9.5, s * 17.4, 0.9, 28.5, 1.4, DARK); h.post(-9.5, s * 17.4, 0.28, 28.5, 18, BLACK); // antennas
  }
  camo(rnd, pal, -10, 19.5, -19, 19, (u, v, du, dv, c, l) => h.box(u + du / 2, v + dv / 2, du, dv, 28.5, l, c));
  // commander's cupola with periscopes and its open hatch, roof hatch, sight, ventilator
  h.post(-4, -9, 5.2, 28.5, 2.4, GREY); h.post(-4, -9, 4.4, 30.9, 2.2, GREY); h.post(-4, -9, 3.5, 33, 0.25, DARK);
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; h.box(-4 + Math.cos(a) * 4.5, -9 + Math.sin(a) * 4.5, 1.3, 1.3, 31.3, 1.1, GLASS); }
  h.tb([-9.6, -8.9, -12.4, -5.6, 30.9], [-13.4, -12.7, -12.4, -5.6, 35], GREY); // its hatch lid, thrown open backwards
  // the commander looks out of the cupola: shoulders and arms on the rim, faceted head and helmet, goggles (merged into the hull mesh)
  const CX = -4, CY = -9, ring = (z, rx, ry, n = 8, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + (i * 2 * Math.PI) / n; return [CX + 0.2 + Math.cos(a) * rx, CY + Math.sin(a) * ry, z]; });
  h.hull([...ring(32.9, 2.2, 3.2), ...ring(35.2, 1.7, 3.0), ...ring(36.4, 1.1, 1.8)], sh.T); // torso and shoulders
  for (const s of [-1, 1]) h.rod([CX + 0.4, CY + s * 2.9, 34.9], [CX + 2.6, CY + s * 3.6, 33.2], 0.85, 0.7, sh.T, 5); // forearms on the cupola rim
  h.hull([...ring(36.2, 0.9, 0.9), ...ring(37.3, 1.45, 1.4), ...ring(38.5, 1.4, 1.35)], '#9a7a5c'); // head
  h.hull([...ring(38.0, 1.75, 1.7), ...ring(39.4, 1.55, 1.5), ...ring(40.4, 0.8, 0.8)], sh.T); // helmet
  h.box(CX + 1.6, CY, 0.7, 2.4, 38.0, 0.7, BLACK); // goggles
  h.box(3, 6, 6.5, 7, 28.5, 0.5, PLATE); h.post(6, -3, 1.6, 28.5, 1.2, DARK);
  h.box(16.5, -4.5, 2.4, 1.8, 28.5, 2.4, DARK); h.box(17.8, -4.5, 0.3, 1.2, 29.6, 0.9, GLASS);
  // the loader's MG behind its shield
  h.box(11, 9.5, 0.7, 11, 28.5, 4.5, GREY); h.box(11, 9.5, 0.7, 11, 34.6, 3.6, GREY);
  for (const s of [-1, 1]) h.box(11, 9.5 + s * 3.35, 0.7, 4.3, 33, 1.6, GREY);
  h.post(9.6, 9.5, 0.4, 28.5, 4.6, DARK); h.box(9.6, 9.5, 4.4, 1.3, 33.1, 1.5, BLACK); h.tube(11.5, 21.5, 9.5, 33.8, 0.38, BLACK);
  h.box(6.4, 9.5, 2.8, 0.9, 32.7, 1.6, BLACK); h.box(9.4, 10.6, 1.8, 1.4, 32.2, 1.6, BLACK);

  // ---- engine deck: grille combs, hatches, spare road wheels, jerrycans and a toolbox on the fenders ----
  h.box(-15.8, 0, 2.6, 22, D, 0.8, PLATE);
  for (let y = -9.5; y <= 9.6; y += 1.9) h.box(-15.8, y, 1.2, 0.9, D + 0.8, 2, DARK);
  for (const s of [-1, 1]) {
    h.box(-25, s * 6.2, 9.5, 10, D, 0.9, PLATE); h.box(-29.9, s * 6.2, 0.7, 7, D + 0.9, 0.5, DARK);
    h.box(-36.5, s * 3.6, 5.5, 5.8, D, 0.6, PLATE);
    for (let x = -40.5; x < -18; x += 2.1) h.box(x, s * 13.3, 0.8, 2.6, D, 1.8, DARK); // the louvres along the sides
    for (const z of [D, D + 2.2]) { h.post(-35, s * 10, 4.2, z, 1.7, RUB); h.post(-35, s * 10, 3.4, z + 1.7, 0.25, GREY); }
    h.post(-35, s * 10, 1.3, D, 5.1, HUB);
    for (const x of [-40.4, -37.2, -34]) { h.box(x, s * 22, 2.8, 5, D, 5.6, CAN); h.box(x, s * 22, 1, 2.6, D + 5.6, 0.7, CAN); }
    h.box(37.5, s * 22, 7, 4.6, D, 2.8, PLATE);
    h.box(-44.1, s * 12, 0.5, 2, 13.5, 1.4, RED); // tail lights
  }
  camo(rnd, pal, -43, -17.2, -15, 15, (u, v, du, dv, c, l) => h.box(u + du / 2, v + dv / 2, du, dv, D, l, c));
  h.tube(30, 36, -25.9, D + 1.2, 1.2, DARK); h.box(26, -25.6, 1.2, 1.6, D, 2.4, DARK); // the jack and its bracket
  // ---- rear: the transverse silencer with its pipes, tow coupling ----
  h.rod([-46.2, -11, 7.6], [-46.2, 11, 7.6], 2.2, DARK, 12);
  for (const s of [-1, 1]) h.rod([-46.2, s * 7, 5.6], [-47.4, s * 7, 2.4], 0.7, BLACK);
  h.box(-45, 0, 2.4, 4.4, 3.4, 3.2, DARK);
  h.flush(g, mat);

  // ---- moving running gear (instanced, one draw call each): links round the loop, road wheels, return rollers, sprocket, idler ----
  const Sx = S; // S is already scaled by SIZE
  const belt = outer.slice().reverse(); // the top run goes forward
  const tracks = trackSet(g, mat, Sx, belt, [-19.1, 19.1], 2.5, linkDraw);
  const road = wheelSet(g, mat, Sx, [-27, -18, -9, 0, 9, 18, 27].map((x) => ({ x, y: 0, z: 5.8, r: 4.2 })), roadDraw);
  const rollers = wheelSet(g, mat, Sx, [-24, -8, 8, 24].map((x) => ({ x, y: 0, z: 12.4, r: 1.8 })), rollerDraw);
  const sprocket = wheelSet(g, mat, Sx, [{ x: SX, y: 0, z: CZ, r: 6 }], (p) => spokedDraw(p, 4.7, 8));
  const idler = wheelSet(g, mat, Sx, [{ x: IX, y: 0, z: CZ, r: 6 }], (p) => spokedDraw(p, 4.5, 6));

  // ---- the gun: box mantlet (swings with the gun), thick sleeve, long barrel, double-baffle muzzle brake ----
  const tg = new THREE.Group();
  tg.position.set(23 * S, 0, 0);
  g.add(tg);
  const m = kit(S, 23);
  m.tb([21.5, 31.6, -6.4, 6.4, 15.8], [21.5, 28.4, -5.2, 5.2, 27.2], GREY);
  for (const y of [-4.6, 4.6]) for (const z of [17.5, 25]) m.box(31.2 - (z - 15.8) * 0.28, y, 0.6, 0.9, z, 0.9, DARK);
  m.flush(tg, mat);
  const bg = new THREE.Group();
  tg.add(bg);
  const b = kit(S, 23);
  b.tube(28, 37, 0, 21.5, 2.7, GREY); b.tube(36.6, 37.8, 0, 21.5, 2.25, PLATE);
  b.tube(37, 82, 0, 21.5, 1.6, GREY); b.tube(40, 43, 0, 21.5, 1.85, sh.C); b.tube(58, 59, 0, 21.5, 1.9, DARK);
  b.box(85, 0, 6.6, 4.8, 19.3, 4.4, GREY);
  for (const s of [-1, 1]) for (const x of [83.6, 86.4]) b.box(x, s * 2.42, 1.5, 0.1, 20, 3, BLACK);
  b.tube(88.3, 88.9, 0, 21.5, 1.3, DARK);
  b.flush(bg, mat);
  /** Called every frame after poseUnit: everything is set from m.dist (field units travelled), m.mv (speed) and t, nothing adds up. */
  const pose = (u, t, m) => {
    const dist = (m && m.dist) || 0, mv = (m && m.mv) || 0, k = Math.min(1, mv / 8), d = dist / ROLL;
    if (PERF.on) return;
    tracks.run(dist); road.roll(dist, (i) => 0.3 * k * (0.5 + 0.5 * Math.sin(d * 0.35 + i * 1.9))); // wheels only rise, so they never cut through the belt
    rollers.roll(dist); sprocket.roll(dist); idler.roll(dist);
  };
  return { tg, bg, ec: 1, es: 0, fixed: true, pose, piv: [(28 - 23) * S, 21.5 * S], ej: [-11 * S, 25.5 * S], ejHull: true };
}
