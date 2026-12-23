// model-sherman.js - the battle tank "Matador" (Tier III, Drogenkartell), after Ben's picture of an M4 Sherman: a tall hull with a sloped glacis and the
// rounded cast differential cover in front, the cast turret with a short 75 mm gun and a bustle, the commander's cupola with a heavy machine gun,
// three bogies of paired road wheels a side under a volute suspension, three return rollers, sprocket in front. Bribed-army olive, no national markings.
// Bene 23.12.2026: as fine as the other vehicles - rounded cast shapes, real track links and road wheels, hatches, welds, stowage and wear.
// Same size and interface as model-zar.js: { tg, bg, ec, es, pose }. Units: x forward, y sideways, z height.
import * as THREE from 'three';
import { solid, wheelSet, trackSet } from './model-parts.js';
import * as K from './model-kit.js';
import { commander, poseCommander } from './model-tank.js';
import { PERF } from './perf.js';

const HULL = '#2a4a33', HULL_L = '#355a3f', HULL_D = '#1f3727', // dark fir green (Bene 23.12.2026)
   DARK = '#25271f', BLACK = '#141513', RUB = '#232325', TRACK = '#3a342c', STEEL = '#5b6064', PAINT = '#d8d2b4';
const both = [-1, 1], ZW = 3.6, TY = 10.6;
const GLASS = '#34464c', RUST = '#5a3d27', MUD = '#6b5a3c', CAN = '#46583a', TARP = '#6e6a4e', WELD = '#2b452f', WOOD = '#7a5c36';
const OX = -1, Z = 16.4; // the middle of the turret ring, the height of the bore

const loft = (p, list, col) => { for (let i = 0; i + 1 < list.length; i++) p.hull([...list[i], ...list[i + 1]], col); };
/** A rounded cross-section at x: half width w, from z0 to z1. */
const oval = (x, w, z0, z1) => [[0.55, 0], [0.86, 0.1], [1, 0.34], [1, 0.66], [0.86, 0.9], [0.55, 1]].flatMap(([a, b]) => [[x, w * a, z0 + (z1 - z0) * b], [x, -w * a, z0 + (z1 - z0) * b]]);
/** A slice of the cast turret at height z, shrunk by k about the middle of the ring. */
const slice = (outline, z, k) => outline.flatMap(([x, y]) => [[OX + (x - OX) * k, y * k, z], [OX + (x - OX) * k, -y * k, z]]);

function drawHull(p, sh) {
  // ---- hull: a tall tub, the sloped glacis, the rounded differential cover, the sponsons over the tracks ----
  p.hull([[-21, -9.2, 4.4], [-21, 9.2, 4.4], [13, -9.2, 4.4], [13, 9.2, 4.4], [-21, -9.4, 12.4], [-21, 9.4, 12.4], [10, -9.4, 12.6], [10, 9.4, 12.6]], HULL_D);
  p.hull([[11.6, -9.4, 12.4], [11.6, 9.4, 12.4], [19.6, -8.4, 7.4], [19.6, 8.4, 7.4], [20.2, -8, 6.2], [20.2, 8, 6.2], [12, -9.3, 4.4], [12, 9.3, 4.4], [9.6, -9.4, 12.6], [9.6, 9.4, 12.6]], HULL); // glacis
  loft(p, [oval(13.6, 5.2, 4.8, 11.4), oval(18.2, 4.9, 4.6, 10.4), oval(20.8, 4.0, 5.0, 9.2), oval(22, 2.6, 5.7, 8.2)], HULL_L); // the cast differential cover
  for (const s of both) {
    p.hull([[-20.6, s * 9, 7.9], [12.4, s * 9, 7.9], [-20.6, s * 11.2, 8.2], [13.2, s * 11.2, 8.2], [-20.6, s * 11.4, 11], [12.4, s * 11.4, 11], [-20.4, s * 10.4, 12.45], [10.2, s * 10.4, 12.45], [10.2, s * 9, 12.6], [-20.6, s * 9, 12.5]], HULL); // sponson
    p.hull([[12.2, s * 8.6, 8.1], [18.4, s * 8.2, 8], [12.4, s * 11.3, 8.4], [18.4, s * 11.2, 8.4], [10.2, s * 8.6, 12.5], [10.2, s * 11, 12.3], [18.6, s * 11.2, 9.3]], HULL); // its nose, falling over the sprocket
    p.hull([[17.6, s * 8.6, 8.8], [18.2, s * 11.6, 8.8], [21.6, s * 8.8, 7.4], [22, s * 11.6, 7.2], [21.6, s * 8.8, 7.9], [22, s * 11.6, 7.7], [17.6, s * 8.6, 9.3], [18.2, s * 11.6, 9.3]], HULL_D); // front mudguard
    p.hull([[-20.6, s * 8.8, 9], [-20.6, s * 11.6, 9], [-23.2, s * 8.8, 7.6], [-23.2, s * 11.6, 7.6], [-23.2, s * 8.8, 8.1], [-23.2, s * 11.6, 8.1], [-20.6, s * 8.8, 9.6], [-20.6, s * 11.6, 9.6]], HULL_D); // rear mudguard
    p.box(-14, s * 11.45, 6.6, 0.3, 8.8, 2.1, sh.C); // the colour of the side
    for (let i = 0; i < 5; i++) p.box(-6 - i * 0.8, s * 11.46, 0.25, 0.28, 8.9, 1.7, PAINT); // tally marks painted on by the crew
    p.tube([-9.8, s * 11.62, 9.1], [-5.6, s * 11.62, 10.5], 0.1, 0.1, PAINT, 4);
  }
  p.bev(-10, 0, 21, 16.4, 12.3, 0.7, HULL, 0.3); // engine deck
  // rear: plate, two doors, exhaust pipes with their deflector
  p.hull([[-21, -9.2, 4.6], [-21, 9.2, 4.6], [-21, -9.4, 12.4], [-21, 9.4, 12.4], [-22, -8.6, 6], [-22, 8.6, 6], [-22, -8.8, 11.4], [-22, 8.8, 11.4]], HULL_D);
  for (const s of both) { p.tube([-21.6, s * 4, 7.4], [-23.4, s * 4, 7.2], 1.15, 1.15, RUST, 10); p.tube([-23.35, s * 4, 7.2], [-23.6, s * 4, 7.18], 0.85, 0.85, BLACK, 10); }
  p.hull([[-21.8, -6, 9], [-21.8, 6, 9], [-23.8, -6, 8.6], [-23.8, 6, 8.6], [-23.8, -6, 9], [-23.8, 6, 9], [-21.8, -6, 9.5], [-21.8, 6, 9.5]], HULL);
}

function drawHullDetail(p) {
  // ---- engine deck: grilles, filler caps, seams, lifting eyes ----
  for (const s of both) K.grille(p, -14.6, s * 3.9, 13, 8.4, 6.4, 9);
  K.grille(p, -5.6, 0, 13, 4.2, 11, 5);
  for (const s of both) { p.disc(-9.2, s * 6.8, 13, 0.5, 0.9, STEEL, 10); p.disc(-9.2, s * 6.8, 13.5, 0.2, 0.55, BLACK, 8); }
  for (const x of [-19, -10, -2.6]) K.weld(p, [x, -8, 13.05], [x, 8, 13.05], WELD, 0.2);
  for (const s of both) {
    K.weld(p, [-20.4, s * 9.5, 12.65], [9.6, s * 9.5, 12.65], WELD, 0.24);
    K.weld(p, [12, s * 9.3, 12.2], [19.4, s * 8.35, 7.5], WELD, 0.24);
    K.rivets(p, [-19.6, s * 11.42, 10.6], [-9.6, s * 11.42, 10.6], 7, [0, s, 0], STEEL, 0.24);
    K.rivets(p, [-1, s * 11.42, 10.6], [11, s * 11.42, 10.6], 8, [0, s, 0], STEEL, 0.24);
    K.rivets(p, [14.4, s * 5.4, 8.2], [20.4, s * 4.1, 7.8], 6, [0.3, s, 0], STEEL, 0.28); // bolt row of the differential cover
    for (const [x, y] of [[-19, 8.4], [8, 8.4]]) { p.tube([x, s * y - 0.8, 13], [x, s * y, 14], 0.25, 0.25, STEEL, 6); p.tube([x, s * y, 14], [x, s * y + 0.8, 13], 0.25, 0.25, STEEL, 6); }
    // the driver's and the assistant's hatch with their periscopes
    K.hatch(p, 9.2, s * 5.4, 12.4, 2.3, HULL_L); K.periscope(p, 11.5, s * 5.4, 12.6, 0, HULL_D);
    // headlights with guards, tow shackles, fire extinguisher handles
    K.headlight(p, 18.4, s * 7.6, 10.4, 1.05, HULL_D, true); p.tube([16.8, s * 7.6, 8.9], [17.6, s * 7.6, 9.9], 0.3, 0.3, DARK, 6);
    p.bev(20.6, s * 6.4, 1.8, 1.2, 5.4, 2, STEEL, 0.3); p.tube([21.4, s * 6.4 - 0.8, 5.6], [22.3, s * 6.4, 5.4], 0.28, 0.28, DARK, 6); p.tube([22.3, s * 6.4, 5.4], [21.4, s * 6.4 + 0.8, 5.6], 0.28, 0.28, DARK, 6);
    K.tailLight(p, -22.1, s * 7.4, 9.8);
    K.chips(p, 'side', -19, 11, 8.6, 10.8, s * 11.45, 22, [RUST, '#5d4a34', '#a89f86'], 5 + s);
    K.chips(p, (u, v, d) => [u, s * v, 12.4 - ((u - 11.6) * 5) / 8 + d + 0.05], 12.5, 19, 1, 8, 0, 9, [RUST, '#5d4a34'], 11 + s);
    for (const x of [-16, -6, 4]) p.bev(x, s * 11.5, 3.4 + s, 0.35, 8.2, 1.1, MUD, 0.12); // caked mud under the sponson
  }
  // spare track links on the glacis, the unmistakable Sherman habit, held by a bar
  for (let r = 0; r < 2; r++) for (let c = -2; c <= 2; c++) p.at(13.6 + r * 2.2, c * 2.75, 0, 0, () => {
    const z = 11.6 - r * 1.38;
    p.hull([[-0.8, -1.2, z + 0.5], [-0.8, 1.2, z + 0.5], [1.0, -1.2, z - 0.65], [1.0, 1.2, z - 0.65], [-0.45, -1.2, z + 1.1], [-0.45, 1.2, z + 1.1], [1.3, -1.2, z], [1.3, 1.2, z]], TRACK);
    p.box(0.15, 0, 0.55, 2.2, z + 0.42, 0.35, RUST);
  });
  p.tube([14.4, -7, 12.2], [14.4, 7, 12.2], 0.2, 0.2, STEEL, 6);
  // bow machine gun in its ball mount
  p.tube([17, -5.4, 8.9], [18.6, -5.4, 8.9], 1.35, 1.1, HULL_D, 12); p.tube([18.6, -5.4, 8.9], [21.8, -5.4, 8.9], 0.34, 0.34, BLACK, 7); p.tube([18.6, -5.4, 8.9], [20, -5.4, 8.9], 0.55, 0.55, DARK, 9);
  // stowage: boxes, cans, tools, tarpaulin, a spare road wheel, a log for soft ground, cables, chain
  for (const s of both) { p.bev(-16.6, s * 10.2, 6.4, 2.6, 12.4, 1.8, HULL_D, 0.45); p.box(-16.6, s * 10.2, 6.6, 0.4, 14.2, 0.2, DARK); for (const o of [-2, 2]) p.box(-16.6 + o, s * 11.55, 0.5, 0.3, 13, 1, STEEL); }
  K.jerrycan(p, -10.6, 9.9, 12.5, 0, CAN, 0.85); K.jerrycan(p, -7.6, 9.9, 12.5, 0, CAN, 0.85);
  K.ammoCan(p, -11, -9.9, 12.5, 0.1); K.ammoCan(p, -7.7, -9.8, 12.5, -0.12, '#3c4d35');
  K.tarp(p, [-19.4, -7.2, 14], [-19.4, 7.2, 14], 1.25, TARP);
  p.tube([-23.2, -8.4, 11.2], [-23.2, 8.4, 11.2], 1.05, 1.05, WOOD, 10); for (const s of both) { p.tube([-23.2, s * 8.4, 11.2], [-23.2, s * 8.55, 11.2], 0.75, 0.75, '#b99a68', 10); p.tube([-23.2, s * 5, 11.2], [-23.2, s * 5.5, 11.2], 1.14, 1.14, BLACK, 10); p.tube([-22, s * 5.25, 11.2], [-23.2, s * 5.25, 11.2], 0.25, 0.25, BLACK, 5); }
  K.tools(p, -1, 9.4, 11.75, 12.2, 1);
  K.cable(p, [[-19, -11.55, 11.6], [-10, -11.6, 10], [2, -11.6, 9.6], [9, -11.55, 10.8]], '#4a4640', 0.3);
  K.cable(p, [[21.6, -3.2, 6.6], [22.6, -1.2, 5.4], [22.6, 1.4, 5.4], [21.6, 3.2, 6.6]], '#4a4640', 0.3);
  K.chain(p, [-23.3, -7, 9.2], [-23.3, 7, 9.2], 2.4, 14);
    p.tube([-1.4, -11.5, 10.4], [-1.4, -12.6, 10.4], 2.3, 2.3, RUB, 14); p.tube([-1.4, -12.6, 10.4], [-1.4, -12.9, 10.4], 1.5, 1.4, HULL_D, 12); K.boltRing(p, -1.4, -12.9, 10.4, 0.85, 6, -1, STEEL, 0.22); // spare road wheel
}

export function buildSherman({ g, mat, S, sh }) {
  solid(g, mat, S, 0, 'shm-hull', sh, (p) => drawHull(p, sh));
  K.detail(g, mat, S, 0, 'shm-detail', sh, drawHullDetail);

  // ---- running gear: sprocket in front, idler behind, six road wheels in three bogies, small return rollers; the track wraps exactly round all of them ----
  const SR = 3.4, SZ = ZW + 0.5, SX = 19.5, IX = -19.5, WR = 2.9; // sprocket / idler radius and centre height, road wheel radius
  const path = [[IX, SZ + SR], [SX, SZ + SR]];
  for (const a of [60, 30, 0, -30, -60, -90]) path.push([SX + SR * Math.cos((a * Math.PI) / 180), SZ + SR * Math.sin((a * Math.PI) / 180)]);
  for (const a of [-90, -120, -150, -180, -210, -240]) path.push([IX + SR * Math.cos((a * Math.PI) / 180), SZ + SR * Math.sin((a * Math.PI) / 180)]);
  const lo = PERF.on ? '-lo' : '';
  const tracks = trackSet(g, mat, S, path, [-TY, TY], 2.3, PERF.on ? (p) => p.slab([-0.9, 0.9, -2.3, 2.3, -0.3], [-0.6, 0.6, -2, 2, 0.45], TRACK) : (p) => K.trackLink(p, 4.6, TRACK, RUST, 1.1), 0, 'shm-link' + lo);
  const WX = [-13.4, -8, -2.6, 2.8, 8.2, 13.6]; // the road wheels sit inside the loop: bottom of the wheel on the lower run of the track
  const road = both.flatMap((s) => WX.map((x) => ({ x, y: s * TY, z: SZ - SR + WR, r: WR })));
  const roadSet = wheelSet(g, mat, S, road, PERF.on ? (p) => p.tube([0, -1.7, 0], [0, 1.7, 0], 2.9, 2.9, RUB, 10) : (p) => K.roadWheel(p, WR, 3.4, HULL_D), 0, 'shm-road' + lo);
  const rolSet = wheelSet(g, mat, S, both.flatMap((s) => [-9, 2.6, 11].map((x) => ({ x, y: s * TY, z: SZ + SR - 1.35 - 0.4, r: 1.35 }))), PERF.on ? (p) => p.tube([0, -1.2, 0], [0, 1.2, 0], 1.35, 1.35, RUB, 8) : (p) => K.roadWheel(p, 1.35, 2.4, HULL_D), 0, 'shm-roll' + lo);
  const sprSet = wheelSet(g, mat, S, both.map((s) => ({ x: SX, y: s * TY, z: SZ, r: SR })), PERF.on ? (p) => p.tube([0, -1.4, 0], [0, 1.4, 0], 2.6, 2.6, HULL_D, 8) : (p) => K.sprocket(p, 3.15, 3.2, HULL_D, 13), 0, 'shm-spr' + lo);
  const idlSet = wheelSet(g, mat, S, both.map((s) => ({ x: IX, y: s * TY, z: SZ, r: SR })), PERF.on ? (p) => p.tube([0, -1.5, 0], [0, 1.5, 0], 3.1, 3.1, RUB, 10) : (p) => K.roadWheel(p, 3.1, 3.2, HULL_D), 0, 'shm-idl' + lo);
  // the bogie frames with their volute springs and arms (do not turn)
  solid(g, mat, S, 0, 'shm-bogies', null, (p) => {
    for (const s of both) for (const x of [-10.7, 0.1, 10.9]) {
      p.bev(x, s * (TY - 1.9), 6.4, 1.2, ZW + 1.2, 2.8, HULL_D, 0.4);
      p.hull([[x - 1.6, s * (TY + 1.7), ZW + 2.6], [x + 1.6, s * (TY + 1.7), ZW + 2.6], [x - 1, s * (TY + 2.5), ZW + 3], [x + 1, s * (TY + 2.5), ZW + 3], [x - 1.6, s * (TY + 1.7), ZW + 4], [x + 1.6, s * (TY + 1.7), ZW + 4], [x - 1, s * (TY + 2.5), ZW + 3.8], [x + 1, s * (TY + 2.5), ZW + 3.8]], HULL_D); // spring housing
      for (let k = 0; k < 4; k++) p.tube([x - 0.9 + k * 0.6, s * (TY + 2.5), ZW + 3.4], [x - 0.6 + k * 0.6, s * (TY + 2.5), ZW + 3.4], 0.75, 0.75, STEEL, 8);
      for (const d of [-2.7, 2.7]) { p.tube([x + d, s * (TY + 2.2), ZW], [x, s * (TY + 2.2), ZW + 2.8], 0.5, 0.6, DARK, 7); p.tube([x + d, s * (TY + 1.9), ZW], [x + d, s * (TY + 2.7), ZW], 0.65, 0.5, STEEL, 8); }
    }
  });

  // ---- turret: cast and rounded, the bustle behind, the cupola with a machine gun ----
  const tg = new THREE.Group();
  tg.position.set(OX * S, 0, 0);
  g.add(tg);
  solid(tg, mat, S, OX, 'shm-turret', sh, (p) => {
    p.disc(OX, 0, 12.4, 1.1, 8.6, DARK, 20);
    const shell = [[9.2, 2.6], [8.2, 5.4], [5, 7.9], [0, 8.8], [-5, 8.2], [-9, 6.6]];
    loft(p, [slice(shell, 13.3, 0.9), slice(shell, 14.6, 0.99), slice(shell, 16.6, 1.0), slice(shell, 18.4, 0.93), slice(shell, 19.4, 0.82), slice(shell, 19.85, 0.64)], HULL); // the cast shell
    loft(p, [[[-8, 6.4, 14.2], [-8, -6.4, 14.2], [-8, 6, 19.1], [-8, -6, 19.1]], [[-12.6, 6, 14.4], [-12.6, -6, 14.4], [-12.6, 5.4, 19], [-12.6, -5.4, 19]], [[-15, 4.6, 15], [-15, -4.6, 15], [-14.8, 4.2, 18.6], [-14.8, -4.2, 18.6]], [[-15.9, 2.4, 15.6], [-15.9, -2.4, 15.6], [-15.6, 2.2, 18], [-15.6, -2.2, 18]]], HULL_D); // the bustle
    for (const s of both) p.hull([[-4, s * 8.72, 15], [3, s * 8.82, 15], [-4, s * 8.66, 16.9], [3, s * 8.76, 16.9], [-4, s * 8.95, 15], [3, s * 9.0, 15], [-4, s * 8.9, 16.9], [3, s * 8.95, 16.9]], sh.C); // the colour of the side
    // commander's cupola, loader's hatch base, ventilator
    p.disc(-4.6, 2.9, 19.2, 1.5, 3.1, HULL_D, 18, 2.9); p.disc(-4.6, 2.9, 20.7, 0.5, 2.5, HULL_L, 18, 2.3);
    p.disc(1.6, 0, 19.7, 0.5, 1.5, HULL_D, 14, 1.2); p.disc(1.6, 0, 20.2, 0.5, 0.9, HULL_L, 12, 0.5);
    p.bev(-13.6, 0, 3, 7, 18.8, 0.7, HULL_L, 0.25);
  });
  K.detail(tg, mat, S, OX, 'shm-turret-detail', sh, (p) => {
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.5, x = -4.6 + Math.cos(a) * 3.05, y = 2.9 + Math.sin(a) * 3.05; p.at(x, y, a, 19.6, () => { p.box(0, 0, 0.4, 1.5, 0, 0.9, HULL_D); p.box(0.22, 0, 0.1, 1.1, 0.22, 0.45, GLASS); }); }
    p.disc(-4.6, 2.9, 21.15, 0.08, 1.9, BLACK, 16); // the open cupola: the commander stands in it, the lid hinged back
    p.hull([[-6.9, 1.2, 21.2], [-6.9, 4.6, 21.2], [-7.35, 1.2, 21.25], [-7.35, 4.6, 21.25], [-8, 1.6, 24.6], [-8, 4.2, 24.6], [-8.45, 1.6, 24.5], [-8.45, 4.2, 24.5]], HULL_D);
    p.tube([-8.5, 2.3, 23], [-8.5, 3.5, 23], 0.18, 0.18, STEEL, 6); p.tube([-6.9, 1, 21.2], [-6.9, 4.8, 21.2], 0.3, 0.3, BLACK, 6);
    K.hatch(p, -4.6, -4, 19.3, 2.1, HULL_L); K.periscope(p, -1.6, -4, 19.7, 0, HULL_D); K.periscope(p, 3.6, 3.4, 19.4, 0, HULL_D); K.periscope(p, 3.6, -3.4, 19.4, 0, HULL_D);
    // the heavy machine gun on its pintle beside the cupola
    p.disc(-7.4, 0, 19.6, 2.2, 0.55, DARK, 8);
    p.bev(-7, 0, 4.2, 1.3, 21.8, 1.5, DARK, 0.2); p.tube([-4.9, 0, 22.6], [-1.6, 0, 22.6], 0.55, 0.55, BLACK, 9); for (let i = 0; i < 5; i++) p.tube([-4.6 + i * 0.66, 0, 22.6], [-4.3 + i * 0.66, 0, 22.6], 0.66, 0.66, STEEL, 9);
    p.tube([-1.6, 0, 22.6], [1.6, 0, 22.6], 0.26, 0.26, BLACK, 7); p.tube([1.4, 0, 22.6], [2, 0, 22.6], 0.42, 0.42, DARK, 8);
    for (const s of both) { p.tube([-9.1, s * 0.45, 22.6], [-10.2, s * 0.8, 22.2], 0.22, 0.22, BLACK, 5); p.tube([-10.2, s * 0.8, 21.8], [-10.2, s * 0.8, 22.8], 0.26, 0.26, BLACK, 5); }
    K.ammoCan(p, -6.6, 1.5, 20.4, 0, CAN); for (let i = 0; i < 4; i++) p.box(-6.6, 1.0 - i * 0.22, 0.9, 0.22, 22.4 + i * 0.14, 0.24, '#d0a548');
    K.antenna(p, -10.6, -4.4, 19, 8.5, -0.12);
    for (const s of both) {
      for (const [x, y] of [[3.4, 7.2], [-7.6, 6.4]]) { p.tube([x - 0.8, s * y, 19], [x - 0.3, s * (y + 0.2), 19.9], 0.24, 0.24, STEEL, 6); p.tube([x - 0.3, s * (y + 0.2), 19.9], [x + 0.6, s * y, 19], 0.24, 0.24, STEEL, 6); } // lifting eyes
      K.weld(p, [-8.8, s * 6.75, 14.4], [-8.4, s * 6.1, 19], WELD, 0.22);
      K.rail(p, [-13.6, s * 5.7, 17.4], [-9.6, s * 6.55, 17.4], [0, s * 0.8, 0], STEEL, 0.18);
      p.tube([-12.6, s * 6.4, 15.2], [-10, s * 6.95, 15.2], 0.85, 0.85, s > 0 ? TARP : '#57503c', 9); // bedrolls under the rail
      K.chips(p, (u, v, d) => [u, s * (8.8 + d - 0.06 * Math.abs(v - 16) - 0.02 * Math.abs(u + 1) ** 1.4), v], -5, 3.6, 17, 17.8, 0, 8, [RUST, '#5d4a34', '#a89f86'], 7 + s, 0.8);
    }
    K.tarp(p, [-16.6, -3.6, 15.4], [-16.6, 3.6, 15.4], 1.05, TARP);
    K.jerrycan(p, -15.6, -3.2, 18.9, Math.PI / 2, CAN, 0.62); K.ammoCan(p, -14.6, 2.6, 19.4, 1.4, '#3c4d35');
    K.net(p, -13, -9.6, -5, 1.4, 19.35, 7);
  });

  const cmd = commander(tg, mat, S, sh, OX, -4.4, 2.9, 21.2);
  cmd.scale.setScalar(0.8); cmd.userData.crew = true; // a wreck has no crew (buildWreck)

  // ---- the gun: short 75 mm with the rounded mantlet, the coaxial machine gun beside it ----
  const bg = new THREE.Group();
  tg.add(bg);
  solid(bg, mat, S, OX, 'shm-gun', sh, (p) => {
    const cast = (x, w, z0, z1) => oval(x, w, z0, z1);
    loft(p, [cast(7.4, 4.8, 13.8, 19), cast(9, 4.6, 13.9, 18.9), cast(10.2, 3.6, 14.3, 18.5), cast(11, 2.0, 15, 17.8)], HULL_L); // mantlet
    p.tube([10.8, 0, Z], [13.4, 0, Z], 1.75, 1.45, HULL, 14); p.tube([13.4, 0, Z], [13.9, 0, Z], 1.55, 1.55, HULL_D, 14);
    p.tube([13.9, 0, Z], [26, 0, Z], 1.05, 0.88, HULL_D, 14);
    p.tube([26, 0, Z], [27.6, 0, Z], 1.2, 1.2, DARK, 14); p.tube([27.45, 0, Z], [27.75, 0, Z], 0.65, 0.65, BLACK, 10);
    p.tube([10, 3.1, Z - 0.4], [11.2, 3.1, Z - 0.4], 0.85, 0.7, HULL_D, 10); p.tube([11.2, 3.1, Z - 0.4], [15, 3.1, Z - 0.4], 0.34, 0.34, BLACK, 7);
    p.tube([10.4, -3, Z + 0.4], [11.2, -3, Z + 0.4], 0.62, 0.55, DARK, 9); p.tube([11.15, -3, Z + 0.4], [11.35, -3, Z + 0.4], 0.38, 0.32, GLASS, 8); // gunner's sight
    K.rivets(p, [8.6, -4.45, 17.6], [8.6, -4.45, 15.2], 4, [0, -1, 0], STEEL, 0.26); K.rivets(p, [8.6, 4.45, 17.6], [8.6, 4.45, 15.2], 4, [0, 1, 0], STEEL, 0.26);
    for (let i = 0; i < 3; i++) p.tube([22.6 + i * 0.9, 0, Z], [22.9 + i * 0.9, 0, Z], 1.03, 1.03, PAINT, 14); // rings painted on the barrel
  });

  const pose = (u = {}, tt = 0, m = {}) => { poseCommander(cmd, S, u, tt, 1.9); if (PERF.on) return; const dist = m.dist || 0; tracks.run(dist); roadSet.roll(dist); sprSet.roll(dist); idlSet.roll(dist); rolSet.roll(dist); };
  return { tg, bg, ec: 1, es: 0, pose, piv: [(8.6 - OX) * S, Z * S], ej: [(-15.6 - OX) * S, 16.6 * S] };
}
