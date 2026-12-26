// model-biker.js - the "Guerilla Biker", special unit of the cartel: a motorcycle in the style of the first half of the 20th century (flat-twin engine with
// its cylinders out at the sides, teardrop tank, sprung leather saddle, springer fork, big round lamp, canvas bags on the rack) with a rider in the Hoodlum
// look who holds a machete instead of a gun. Units are field units like model-technical.js: x forward, y sideways (right +), z height.
import { PERF } from './perf.js';
import * as THREE from 'three';
import { collector, pivotGroup } from './model-tank.js';
import { sand } from './model-parts.js';
import * as K from './model-kit.js';
import { buildSoldier, poseSoldier } from './model-soldier.js';

const OLIVE = sand('#707c5f', 0.5), OLIVE_D = sand('#4d5530', 0.5), LEATHER = '#9a6a35', LEATHER_D = '#6d4824', STEEL = '#565c60', CHROME = '#aeb2b0', BLACK = '#141414', DARK = '#2b2b2c';
const CANVAS_D = '#6f6a4a', LAMP = '#efe8c4', RED = '#8e2a20', CANVAS = '#8c8663', ALU = '#8d9396', BRASS = '#b08d3c', BLADE = '#cfd3d4', BLADE_D = '#8f9597', GRIP = '#3b2a1c';
const R = 3.5, FX = 7.9, RX = -7.6; // wheel radius, front and rear axle
const HEAD = [5.6, 9.6]; // the steering head (x, z): fork, front wheel, lamp and bars swing about it
const SEAT = -1.6; // the rider sits at this x
const X3 = new THREE.Vector3(1, 0, 0), tmp = new THREE.Vector3(), q0 = new THREE.Quaternion(), ev1 = new THREE.Vector3(), ev2 = new THREE.Vector3(), ev3 = new THREE.Vector3(), mx = new THREE.Matrix4();
const lerp = (a, b, k) => a + (b - a) * k, ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

// ---- rounded building blocks ----
const pt = (x, y, z) => [x, y, z];
/** A ring of n points of an ellipse (half width w, from z0 to z1) at x: the cross-section of a tank or a saddle. */
const ring = (x, w, z0, z1, n = 10) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return pt(x, Math.cos(a) * w, (z0 + z1) / 2 + Math.sin(a) * ((z1 - z0) / 2)); });
/** A smooth body through cross-sections [x, half width, z bottom, z top]: one convex piece per pair of neighbours. */
function loft(h, secs, col, n = 10) { for (let i = 0; i < secs.length - 1; i++) h.hull([...ring(...secs[i], n), ...ring(...secs[i + 1], n)], col); }
/** A valanced mudguard over a wheel: a crown with the sides turned down, from angle a0 to a1 (radians from straight up, + forward). */
function fender(h, cx, a0, a1, w, col, trim) {
  const N = 12, at = (a, r, y) => pt(cx + Math.sin(a) * r, y, R + Math.cos(a) * r);
  for (let i = 0; i < N; i++) {
    const p = a0 + ((a1 - a0) * i) / N, q = a0 + ((a1 - a0) * (i + 1)) / N, pts = [];
    for (const a of [p, q]) pts.push(at(a, R + 0.95, 0), at(a, R + 0.8, w * 0.32), at(a, R + 0.8, -w * 0.32), at(a, R + 0.4, w * 0.5), at(a, R + 0.4, -w * 0.5), at(a, R + 0.12, w * 0.52), at(a, R + 0.12, -w * 0.52));
    h.hull(pts, col);
  }
  h.rod(at(a0, R + 0.2, w * 0.52), at(a1, R + 0.2, w * 0.52), 0.1, 0.1, trim, 5); // bead along the edges
}
/** A tyre: a torus (major radius R - t, tube radius t) round the axle at x, with its centre z = R. */
function tyre(c, x, t, col, S) { const g = new THREE.TorusGeometry((R - t) * S, t * S, 10, 30); g.translate(x * S, R * S, 0); c.raw(g, col); }
function ringOf(c, x, r, t, col, S, y = 0) { const g = new THREE.TorusGeometry(r * S, t * S, 6, 24); g.translate(x * S, R * S, y * S); c.raw(g, col); }
/** A coil spring along a line from p to q: short bright turns. */
function coil(c, p, q, r, n, col) { for (let i = 0; i < n; i++) { const f0 = (i + 0.15) / n, f1 = (i + 0.75) / n; c.rod([lerp(p[0], q[0], f0), lerp(p[1], q[1], f0), lerp(p[2], q[2], f0)], [lerp(p[0], q[0], f1), lerp(p[1], q[1], f1), lerp(p[2], q[2], f1)], r, r, col, 6); } }
/** A pipe through points (a smooth bend: round segments with a ball at every joint). */
function pipe(c, pts, r, col) { for (let i = 0; i < pts.length - 1; i++) c.rod(pts[i], pts[i + 1], r, r, col, 8); for (let i = 1; i < pts.length - 1; i++) c.ball(...pts[i], r, r, r, col, 7); }

// ---- the fine layer (Bene 23.12.2026): tread blocks, guards, weapons, loot and wear ----
const TREAD = '#0b0b0c', RUST = '#6a4426', MUD = '#7a6646', WOOD = '#7a4f2a', WRAP = '#b8a57c', NOTE = '#6f9a5a', BAND = '#d8d2b4', GUNM = '#2e3134';
function treads(p, x) {
  const n = 26;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, o = i % 2 ? 0.16 : -0.16, at = (b, r, y) => pt(x + Math.cos(b) * r, y + o, R + Math.sin(b) * r);
    p.hull([0, 0.11].flatMap((d) => [at(a + d, R - 0.12, -0.5), at(a + d, R - 0.12, 0.5), at(a + d, R + 0.2, -0.42), at(a + d, R + 0.2, 0.42)]), TREAD);
  }
  p.tube([x, -0.55, R - 1.5], [x, -0.55, R - 0.95], 0.11, 0.11, BRASS, 5); // valve
}
function bikeDetail(p) {
  // heat wrap round the exhaust, rust and straps on the silencer
  for (const [a, b] of [[[1.05, 5.3, 4.0], [1.0, 5.75, 3.45]], [[0.6, 5.72, 3.3], [-0.4, 5.45, 2.65]], [[-1.2, 5.0, 2.55], [-2.8, 4.3, 2.42]]]) for (let i = 0; i < 5; i++) { const k0 = i / 5, k1 = k0 + 0.13; p.tube(a.map((v, j) => lerp(v, b[j], k0)), a.map((v, j) => lerp(v, b[j], k1)), 0.52, 0.52, WRAP, 9); }
  for (const x of [-5.8, -9.0]) p.tube([x, 2.9, 2.55], [x - 0.3, 2.9, 2.55], 1.02, 1.02, BLACK, 10);
  K.chips(p, (u, v, d) => [u, 2.9 + Math.sqrt(Math.max(0, 0.9 - (v - 2.55) ** 2)) + d, v], -9.8, -5.2, 2.2, 2.9, 0, 7, [RUST], 3, 0.6);
  // a sawn-off shotgun in its leather boot along the left saddlebag
  p.tube([-9.9, -5.35, 4.9], [-5.6, -5.45, 6.4], 0.55, 0.62, LEATHER_D, 9); p.tube([-10.5, -5.33, 4.7], [-9.9, -5.35, 4.9], 0.42, 0.42, GUNM, 8);
  for (const o of [-0.2, 0.2]) p.tube([-5.8, -5.45 + o, 6.35], [-3.9, -5.5 + o, 7.0], 0.2, 0.2, GUNM, 6);
  p.hull([[-4.2, -5.1, 6.6], [-4.2, -5.85, 6.6], [-2.6, -5.2, 7.9], [-2.6, -5.75, 7.9], [-2.0, -5.2, 6.9], [-2.0, -5.75, 6.9], [-4.0, -5.1, 7.1], [-4.0, -5.85, 7.1]], WOOD);
  for (const x of [-6.4, -8.8]) { const z = 4.9 + ((x + 9.9) / 4.3) * 1.5; p.tube([x, -4.9, z + 0.7], [x, -5.95, z], 0.16, 0.16, BLACK, 5); }
  // the machete's sheath and a canteen on the right saddlebag
  p.hull([[-4.8, 5.0, 4.6], [-10.2, 5.0, 5.0], [-4.8, 5.45, 4.6], [-10.2, 5.45, 5.0], [-4.8, 5.0, 5.8], [-10.8, 5.0, 6.2], [-4.8, 5.45, 5.8], [-10.8, 5.45, 6.2]], LEATHER);
  for (const x of [-5.6, -7.6, -9.4]) p.tube([x, 5.5, 4.6], [x, 5.5, 6.2], 0.14, 0.14, BRASS, 5);
  p.tube([-6.4, 4.9, 3.0], [-6.4, 5.7, 3.0], 1.05, 1.05, '#5d6444', 12); p.tube([-6.4, 5.3, 4.0], [-6.4, 5.3, 4.5], 0.25, 0.22, STEEL, 6);
  // the loot: a duffel bag on the pillion, open, with bundles of notes
  p.tube([-6.9, -2.5, 9.0], [-6.9, 2.5, 9.0], 0.95, 0.95, '#3d3f34', 12); for (const s of [-1, 1]) p.tube([-6.9, s * 2.5, 9.0], [-6.9, s * 2.95, 9.0], 0.95, 0.5, '#33352c', 12);
  for (const [dx, y] of [[0, -1.0], [-0.5, 0.2], [0.35, 1.1]]) { p.bev(-6.9 + dx, y, 0.75, 1.2, 9.75, 0.55, NOTE, 0.08); p.box(-6.9 + dx, y, 0.8, 0.25, 9.95, 0.38, BAND); }
  p.tube([-6.9, -1.6, 9.95], [-6.9, -2.3, 8.2], 0.12, 0.12, BLACK, 5); p.tube([-6.9, 1.7, 9.95], [-6.9, 2.3, 8.2], 0.12, 0.12, BLACK, 5);
  // rivets on the chain guard and the tool box, welds at the frame joints, dust on bags and guard
  K.rivets(p, [-6.8, 1.92, R + 1.0], [-2.0, 1.92, R + 0.55], 5, [0, 1, 0], STEEL, 0.14);
  K.rivets(p, [-2.0, -3.2, 5.3], [0.2, -3.2, 5.3], 3, [0, -1, 0], BRASS, 0.14);
  for (const q of [[HEAD[0] - 0.4, 0, HEAD[1] - 0.4], [1.0, 0, 3.8], [-3.6, 0, 7.4]]) p.tube([q[0] - 0.3, 0, q[2]], [q[0] + 0.3, 0, q[2]], 0.52, 0.52, DARK, 8);
  for (const s of [-1, 1]) K.chips(p, (u, v, d) => [u, s * (4.62 + d), v], -9.2, -5.4, 3.9, 5.0, 0, 9, [MUD, '#8d7a56'], 7 + s, 0.9);
}
function forkDetail(p) {
  const x = HEAD[0] + 3.5, z = HEAD[1] + 1.8;
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, b = ((i + 1) / 16) * Math.PI * 2; p.tube([x, Math.cos(a) * 1.35, z + Math.sin(a) * 1.35], [x, Math.cos(b) * 1.35, z + Math.sin(b) * 1.35], 0.12, 0.12, DARK, 5); }
  for (const y of [-0.7, 0, 0.7]) p.tube([x + 0.02, y, z - 1.2], [x + 0.02, y, z + 1.2], 0.09, 0.09, DARK, 4);
  p.tube([x, -1.3, z], [x, 1.3, z], 0.09, 0.09, DARK, 4);
  p.tube([HEAD[0] - 0.7, -3.4, HEAD[1] + 2.0], [HEAD[0] - 1.6, -3.9, HEAD[1] + 0.4], 0.14, 0.08, RED, 5); p.tube([HEAD[0] - 0.7, -3.1, HEAD[1] + 2.0], [HEAD[0] - 1.9, -3.0, HEAD[1] + 0.9], 0.14, 0.08, RED, 5); // a red bandana on the bar
  p.box(FX - 2.3, 0, 0.2, 1.7, R + 3.4, 1.1, BAND); // plate on the front guard
}

/** Builds the biker into group g. Returns { pose } and the parts the pose moves (see poseBiker). */
export function buildBiker({ g, mat, S, sh, rank = '' }) {
  const h = collector(S);
  const W = 1.0;
  // ---- frame: round tubes ----
  const fr = (p, q, r = 0.34) => { h.rod(p, q, r, r, OLIVE_D, 8); };
  fr([HEAD[0], 0, HEAD[1] - 0.5], [1.0, 0, 3.8], 0.4); // down tube
  fr([HEAD[0] - 0.1, 0, HEAD[1] - 0.1], [-3.6, 0, 7.4], 0.36); // top tube
  fr([HEAD[0] - 0.3, 0, HEAD[1] - 0.4], [HEAD[0] - 0.4, 0, HEAD[1] + 0.6], 0.5); // head tube
  for (const s of [-1, 1]) {
    fr([-3.6, s * 0.9, 7.2], [RX, s * 0.95, R], 0.28); fr([0.8, s * 0.9, 3.6], [RX, s * 0.95, R], 0.28); fr([-3.4, s * 0.8, 7.0], [0.4, s * 0.9, 3.8], 0.3);
    fr([-5.2, s * 1.0, 5.3], [-3.6, s * 0.9, 7.2], 0.2); // rear shock mount
    coil(h, [-5.0, s * 1.5, 4.0], [-4.1, s * 1.5, 6.9], 0.5, 6, CHROME); h.rod([-5.0, s * 1.5, 3.9], [-4.1, s * 1.5, 7.0], 0.24, 0.24, DARK, 6); // rear shock with its spring
  }
  // ---- flat twin engine: round barrels with fins, heads, valve covers, plugs, pushrods, carburettor, gearbox, chain ----
  h.hull([pt(-1.9, -1.55, 3.5), pt(-1.9, 1.55, 3.5), pt(-1.9, -1.55, 6.3), pt(-1.9, 1.55, 6.3), pt(3.1, -1.55, 3.5), pt(3.1, 1.55, 3.5), pt(3.1, -1.4, 6.2), pt(3.1, 1.4, 6.2), pt(0.6, -1.7, 2.8), pt(0.6, 1.7, 2.8)], ALU); // crankcase
  h.hull([pt(-4.6, -1.2, 3.0), pt(-4.6, 1.2, 3.0), pt(-4.6, -1.0, 5.4), pt(-4.6, 1.0, 5.4), pt(-1.8, -1.5, 3.0), pt(-1.8, 1.5, 3.0), pt(-1.8, -1.4, 5.6), pt(-1.8, 1.4, 5.6)], STEEL); // gearbox
  h.wheel(-2.2, 4.5, 1.15, -1.7, 1.7, STEEL); h.wheel(3.2, 4.8, 1.25, -1.45, 1.45, ALU); // clutch cover and the round front cover
  h.wheel(3.2, 4.8, 0.5, -1.55, 1.55, BRASS);
  for (const s of [-1, 1]) {
    h.tube(0.1, 1.6, s * 3.3, 4.9, 1.2, STEEL); // barrel
    for (let i = 0; i < 6; i++) h.tube(0.0 + i * 0.3, 0.0 + i * 0.3 + 0.14, s * 3.4, 4.9, 1.65, ALU); // cooling fins
    h.hull(ring(0.5, 1.5, 3.4, 6.4, 8).map((p) => pt(p[0], s * 4.6 + s * 0.2 * (p[1] / 1.5), p[2])).concat(ring(0.9, 1.1, 3.9, 5.9, 8).map((p) => pt(p[0], s * 5.9, p[2]))), ALU); // head
    h.wheel(0.9, 4.9, 0.95, s * 5.6, s * 6.2, OLIVE_D); // valve cover
    h.rod([1.9, s * 3.5, 6.0], [2.4, s * 1.8, 7.3], 0.17, 0.17, CHROME, 5); // pushrod tube
    h.rod([0.5, s * 4.8, 6.3], [0.5, s * 4.9, 7.6], 0.16, 0.16, BLACK, 5); h.ball(0.5, s * 4.9, 7.8, 0.35, 0.35, 0.35, BRASS, 6); // plug lead and cap
    h.rod([1.4, s * 2.8, 4.2], [2.2, s * 1.2, 2.4], 0.4, 0.3, STEEL, 6); // intake from the head down to the carburettor
    h.hull([pt(1.6, s * 1.0, 1.7), pt(2.6, s * 1.0, 1.7), pt(1.6, s * 1.8, 1.7), pt(2.6, s * 1.8, 1.7), pt(1.6, s * 1.0, 3.0), pt(2.6, s * 1.0, 3.0), pt(1.6, s * 1.8, 3.0), pt(2.6, s * 1.8, 3.0)], BRASS); // carburettor
    h.rod([0.6, s * 3.5, 2.6], [0.6, s * 3.5, 2.0], 0.5, 0.5, STEEL, 6); // footboard bracket
    h.hull([pt(-0.9, s * 2.6, 2.3), pt(2.5, s * 2.6, 2.3), pt(-0.9, s * 4.5, 2.3), pt(2.5, s * 4.5, 2.3), pt(-0.7, s * 2.6, 2.7), pt(2.3, s * 2.6, 2.7), pt(-0.7, s * 4.4, 2.7), pt(2.3, s * 4.4, 2.7)], BLACK); // footboard
    h.rod([-0.9, s * 3.4, 2.6], [2.5, s * 3.4, 2.6], 0.12, 0.12, STEEL, 5); // its strip
  }
  h.ball(2.5, 0, 7.4, 1.5, 1.1, 0.8, STEEL, 8); h.ball(2.5, 0, 7.5, 1.1, 0.8, 0.9, BLACK, 7); // air cleaner
  h.hull([pt(-2.6, 0.7, 2.4), pt(-2.6, -0.7, 2.4), pt(-1.0, 0.7, 2.4), pt(-1.0, -0.7, 2.4), pt(-2.6, 0.7, 3.4), pt(-2.6, -0.7, 3.4), pt(-1.0, 0.7, 3.4), pt(-1.0, -0.7, 3.4)], OLIVE_D); // oil tank under the saddle
  // ---- right side: exhaust pipe (curved down and back) with a long rounded silencer, chain guard with sprocket, kick starter on the left ----
  pipe(h, [[1.1, 5.1, 4.2], [1.0, 5.8, 3.4], [-0.5, 5.4, 2.6], [-3.0, 4.2, 2.4], [-4.4, 3.2, 2.4]], 0.4, CHROME);
  h.ball(-7.4, 2.9, 2.55, 3.6, 0.95, 0.95, STEEL, 9); h.ball(-10.6, 2.9, 2.55, 0.9, 0.7, 0.7, BLACK, 7); h.rod([-4.4, 3.2, 2.4], [-5.2, 3.0, 2.5], 0.55, 0.9, CHROME, 8);
  h.rod([-3.0, 3.2, 2.4], [-3.0, 3.2, 3.8], 0.12, 0.12, CHROME, 4); // pipe bracket
  h.hull([pt(-7.4, 1.4, R + 1.6), pt(-1.4, 1.5, R + 0.9), pt(-7.4, 1.4, R - 1.2), pt(-1.4, 1.5, R - 0.9), pt(-7.4, 1.8, R + 1.4), pt(-1.4, 1.9, R + 0.7), pt(-7.4, 1.8, R - 1.0), pt(-1.4, 1.9, R - 0.7)], OLIVE_D); // chain guard
  h.wheel(RX, R, 1.15, 1.05, 1.5, STEEL);
  h.rod([-3.2, -1.6, 2.5], [-4.6, -2.6, 1.4], 0.2, 0.2, STEEL, 5); h.hull([pt(-4.7, -2.4, 1.1), pt(-4.7, -3.2, 1.1), pt(-5.6, -2.4, 1.3), pt(-5.6, -3.2, 1.3), pt(-4.7, -2.4, 1.6), pt(-5.6, -3.2, 1.6)], BLACK); // kick starter
  h.ball(-0.6, -1.5, 2.6, 0.3, 0.3, 0.3, STEEL, 6); h.rod([-0.6, -1.5, 2.6], [-3.0, -1.7, 2.9], 0.2, 0.2, STEEL, 6); h.hull([pt(-3.0, -1.4, 2.7), pt(-3.9, -1.4, 2.7), pt(-3.0, -2.3, 2.7), pt(-3.9, -2.3, 2.7), pt(-3.0, -1.4, 3.1), pt(-3.9, -1.4, 3.1), pt(-3.0, -2.3, 3.1), pt(-3.9, -2.3, 3.1)], BLACK); // side stand swung up, the foot pad at its end
  // ---- the tank: a rounded teardrop, chrome strip along the top, filler cap, an instrument panel with a round speedometer, knee pads, a strap ----
  loft(h, [[-2.4, 0.7, 7.9, 9.0], [-0.6, 1.45, 7.6, 10.2], [1.6, 1.62, 7.3, 10.7], [3.6, 1.35, 7.5, 10.4], [5.0, 0.8, 8.3, 9.6]], OLIVE, 10);
  loft(h, [[-1.2, 0.5, 9.6, 10.45], [1.0, 0.7, 9.9, 11.0], [3.2, 0.55, 9.8, 10.7]], sh.C, 8); // the stripe of the team colour, raised a little
  h.ball(1.2, 0, 11.1, 0.7, 0.7, 0.45, CHROME, 8); h.ball(1.2, 0, 11.45, 0.25, 0.25, 0.2, BLACK, 6); // filler cap
  for (const s of [-1, 1]) { h.hull([pt(0.2, s * 1.55, 8.2), pt(2.8, s * 1.55, 8.2), pt(0.2, s * 1.8, 8.4), pt(2.8, s * 1.8, 8.4), pt(0.2, s * 1.55, 9.8), pt(2.8, s * 1.55, 9.8), pt(0.4, s * 1.8, 9.6), pt(2.6, s * 1.8, 9.6)], LEATHER_D); h.ball(1.5, s * 1.9, 9.0, 0.18, 0.18, 0.18, BRASS, 5); } // knee pads with a rivet
  h.rod([-2.0, -1.7, 8.6], [-1.6, -0.6, 10.2], 0.06, 0.06, BRASS, 4);
  h.rod([-0.2, -1.5, 8.2], [0.0, 0.0, 10.7], 0.13, 0.13, LEATHER_D, 5); h.rod([0.0, 0.0, 10.7], [-0.2, 1.5, 8.2], 0.13, 0.13, LEATHER_D, 5); // a strap over the tank
  // hand shift lever on the left of the tank
  h.rod([2.4, -1.75, 9.0], [2.6, -2.3, 9.6], 0.12, 0.12, STEEL, 4); h.ball(2.6, -2.35, 9.7, 0.3, 0.3, 0.3, BLACK, 6);
  // ---- saddle: a sprung solo saddle of leather with a raised nose and rear, rivets round the rim, springs below, a pillion pad ----
  loft(h, [[SEAT - 3.0, 1.0, 7.55, 8.3], [SEAT - 1.6, 1.5, 7.5, 8.45], [SEAT + 0.4, 1.55, 7.45, 8.3], [SEAT + 2.0, 1.1, 7.5, 8.2], [SEAT + 2.8, 0.5, 7.6, 8.3]], LEATHER, 9);
  loft(h, [[SEAT - 2.8, 0.9, 7.35, 7.7], [SEAT + 2.4, 0.9, 7.3, 7.65]], LEATHER_D, 6);
  for (let i = 0; i < 6; i++) { const x = SEAT - 2.2 + i * 0.9; for (const s of [-1, 1]) h.ball(x, s * (1.45 - Math.abs(i - 2.5) * 0.06), 8.05, 0.14, 0.14, 0.14, BRASS, 5); }
  for (const s of [-1, 1]) { coil(h, [SEAT - 1.7, s * 1.0, 6.2], [SEAT - 1.7, s * 1.0, 7.5], 0.42, 5, CHROME); coil(h, [SEAT + 1.2, s * 1.0, 6.0], [SEAT + 1.2, s * 1.0, 7.5], 0.42, 5, CHROME); }
  loft(h, [[-8.2, 1.2, 7.2, 7.9], [-6.4, 1.8, 7.3, 8.3], [-4.9, 1.6, 7.4, 8.2]], LEATHER_D, 8); // pillion pad
  // ---- rear mudguard with its tail lamp and plate, rack, two canvas bags, a rolled blanket with straps ----
  fender(h, RX, -1.7, 1.25, 2.8, OLIVE, CHROME);
  h.rod([RX, 1.2, R + 3.9], [-3.4, 1.0, 7.2], 0.14, 0.14, STEEL, 5); h.rod([RX, -1.2, R + 3.9], [-3.4, -1.0, 7.2], 0.14, 0.14, STEEL, 5);
  h.hull([pt(-10.0, 0, 5.7), pt(-9.4, -1.0, 6.4), pt(-9.4, 1.0, 6.4), pt(-9.4, -1.0, 5.4), pt(-9.4, 1.0, 5.4), pt(-8.8, 0, 6.0)], RED); h.ball(-10.0, 0, 5.8, 0.45, 0.45, 0.45, LAMP, 6); // tail lamp
  h.hull([pt(-9.5, -1.7, 4.2), pt(-9.5, 1.7, 4.2), pt(-9.5, -1.7, 5.2), pt(-9.5, 1.7, 5.2), pt(-9.7, -1.6, 4.3), pt(-9.7, 1.6, 4.3)], CHROME); // plate
  h.hull([pt(-5.2, -2.4, 7.6), pt(-9.8, -2.4, 7.6), pt(-5.2, 2.4, 7.6), pt(-9.8, 2.4, 7.6), pt(-5.2, -2.3, 7.8), pt(-9.7, -2.3, 7.8), pt(-5.2, 2.3, 7.8), pt(-9.7, 2.3, 7.8)], STEEL); // rack
  for (const s of [-1, 1]) {
    h.hull([pt(-5.2, s * 2.1, 3.7), pt(-9.4, s * 2.1, 3.7), pt(-5.2, s * 4.5, 3.8), pt(-9.4, s * 4.5, 3.8), pt(-5.0, s * 2.0, 7.4), pt(-9.6, s * 2.0, 7.4), pt(-5.0, s * 4.4, 7.2), pt(-9.6, s * 4.4, 7.2), pt(-5.6, s * 4.9, 5.6), pt(-9.0, s * 4.9, 5.6)], OLIVE_D); // saddlebag
    h.hull([pt(-5.1, s * 2.0, 7.4), pt(-9.7, s * 2.0, 7.4), pt(-5.1, s * 4.4, 7.2), pt(-9.7, s * 4.4, 7.2), pt(-5.3, s * 3.2, 7.9), pt(-9.5, s * 3.2, 7.9)], CANVAS); // flap
    h.rod([-6.6, s * 4.6, 7.2], [-6.5, s * 5.0, 4.4], 0.13, 0.13, LEATHER_D, 4); h.rod([-8.2, s * 4.6, 7.2], [-8.1, s * 5.0, 4.4], 0.13, 0.13, LEATHER_D, 4); h.box(-6.5, s * 5.05, 0.5, 0.2, 4.6, 0.8, BRASS); h.box(-8.1, s * 5.05, 0.5, 0.2, 4.6, 0.8, BRASS); // straps and buckles
  }
  h.rod([-9.0, -2.5, 9.0], [-9.0, 2.5, 9.0], 0.95, 0.95, CANVAS, 10); h.ball(-9.0, -2.55, 9.0, 0.95, 0.5, 0.95, CANVAS_D, 8); h.ball(-9.0, 2.55, 9.0, 0.95, 0.5, 0.95, CANVAS_D, 8); // rolled blanket
  for (const y of [-1.5, 0, 1.5]) h.ball(-9.0, y, 9.0, 1.0, 0.16, 1.02, LEATHER_D, 6); // three straps round it
  // toolbox on the left side under the saddle, with a latch
  h.hull([pt(-2.4, -2.2, 3.6), pt(0.6, -2.2, 3.6), pt(-2.4, -3.2, 3.8), pt(0.6, -3.2, 3.8), pt(-2.4, -2.2, 5.8), pt(0.6, -2.2, 5.8), pt(-2.4, -3.1, 5.6), pt(0.6, -3.1, 5.6)], OLIVE_D); h.box(-0.9, -3.25, 0.5, 0.3, 4.4, 0.7, BRASS);
  h.flush(g, mat);
  K.detail(g, mat, S, 0, 'bik-detail', sh, bikeDetail);

  // ---- wheels: round tyres, steel rims, many spokes, drum brakes ----
  const wheels = [];
  const wheel = (parent, x) => {
    const w = pivotGroup(parent, [x, 0, R], [x, 0, R], S), c = collector(S);
    tyre(c, x, 0.72, BLACK, S); // the tyre: a torus
    ringOf(c, x, R - 1.05, 0.12, CHROME, S, -0.4); ringOf(c, x, R - 1.05, 0.12, CHROME, S, 0.4); // the rim
    ringOf(c, x, R - 1.25, 0.1, STEEL, S);
    for (let i = 0; i < 18; i++) { const a = (i * Math.PI * 2) / 18; c.rod([x + Math.cos(a) * 0.9, -0.45, R + Math.sin(a) * 0.9], [x + Math.cos(a + 0.5) * (R - 1.1), -0.42, R + Math.sin(a + 0.5) * (R - 1.1)], 0.045, 0.045, CHROME, 4); c.rod([x + Math.cos(a + 0.2) * 0.9, 0.45, R + Math.sin(a + 0.2) * 0.9], [x + Math.cos(a - 0.3) * (R - 1.1), 0.42, R + Math.sin(a - 0.3) * (R - 1.1)], 0.045, 0.045, CHROME, 4); }
    c.wheel(x, R, 1.15, -0.85, 0.85, CHROME); c.wheel(x, R, 0.55, -1.15, 1.15, STEEL); // hub drum and axle nut
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; c.rod([x + Math.cos(a) * 0.5, -0.9, R + Math.sin(a) * 0.5], [x + Math.cos(a) * 1.05, -0.9, R + Math.sin(a) * 1.05], 0.06, 0.06, DARK, 4); } // cooling fins of the drum
    c.flush(w.I, mat);
    K.detail(w.I, mat, S, 0, `bik-wheel|${x}`, null, (p) => treads(p, x));
    wheels.push(w.G);
    return w;
  };
  wheel(g, RX);

  // ---- the steering head: springer fork with coil springs, front wheel and drum, mudguard, round lamp with a visor, horn, mirror, bars with grips and cables ----
  const fk = pivotGroup(g, [HEAD[0], 0, HEAD[1]], [HEAD[0], 0, HEAD[1]], S);
  const f = collector(S);
  for (const s of [-1, 1]) {
    f.rod([HEAD[0] + 0.45, s * 1.45, HEAD[1] - 0.7], [FX, s * 1.45, R], 0.24, 0.24, CHROME, 8); // fork leg: from the crown straight down to the axle
    coil(f, [HEAD[0] + 0.6, s * 1.95, HEAD[1] - 1.0], [FX - 0.3, s * 1.95, R + 1.3], 0.34, 8, CHROME); f.rod([HEAD[0] + 0.6, s * 1.95, HEAD[1] - 1.0], [FX - 0.3, s * 1.95, R + 1.3], 0.16, 0.16, DARK, 5); f.rod([HEAD[0] + 0.5, s * 1.45, HEAD[1] - 0.8], [HEAD[0] + 0.6, s * 1.95, HEAD[1] - 1.0], 0.14, 0.14, STEEL, 4); f.rod([FX - 0.3, s * 1.95, R + 1.3], [FX - 0.1, s * 1.45, R + 0.9], 0.14, 0.14, STEEL, 4); // spring on the outside, fixed to the leg at both ends
    f.hull([pt(FX - 0.7, s * 1.25, R + 0.9), pt(FX + 0.7, s * 1.25, R + 0.9), pt(FX - 0.7, s * 1.7, R + 0.9), pt(FX + 0.7, s * 1.7, R + 0.9), pt(FX - 0.5, s * 1.25, R - 0.8), pt(FX + 0.5, s * 1.25, R - 0.8), pt(FX - 0.5, s * 1.7, R - 0.8), pt(FX + 0.5, s * 1.7, R - 0.8)], STEEL); f.ball(FX, s * 1.8, R, 0.5, 0.2, 0.5, CHROME, 8); // the fork end plate round the axle, with the axle nut
  }
  f.hull([pt(HEAD[0] - 0.5, -1.7, HEAD[1] - 0.8), pt(HEAD[0] + 1.0, -1.7, HEAD[1] - 0.8), pt(HEAD[0] - 0.5, 1.7, HEAD[1] - 0.8), pt(HEAD[0] + 1.0, 1.7, HEAD[1] - 0.8), pt(HEAD[0] - 0.4, -1.3, HEAD[1] - 0.1), pt(HEAD[0] + 0.9, -1.3, HEAD[1] - 0.1), pt(HEAD[0] - 0.4, 1.3, HEAD[1] - 0.1), pt(HEAD[0] + 0.9, 1.3, HEAD[1] - 0.1)], STEEL); // fork crown
  f.rod([HEAD[0] + 0.15, 0, HEAD[1] + 0.2], [HEAD[0] - 0.15, 0, HEAD[1] + 1.6], 0.42, 0.34, STEEL, 8); // stem
  const bar = [[-0.7, -4.7, HEAD[1] + 1.95], [-0.7, -3.0, HEAD[1] + 1.93], [-0.5, -1.8, HEAD[1] + 1.8], [-0.2, -0.7, HEAD[1] + 1.65], [0.0, 0, HEAD[1] + 1.6], [-0.2, 0.7, HEAD[1] + 1.65], [-0.5, 1.8, HEAD[1] + 1.8], [-0.7, 3.0, HEAD[1] + 1.93], [-0.7, 4.7, HEAD[1] + 1.95]];
  for (let i = 0; i < bar.length - 1; i++) f.rod([HEAD[0] + bar[i][0], bar[i][1], bar[i][2]], [HEAD[0] + bar[i + 1][0], bar[i + 1][1], bar[i + 1][2]], 0.2, 0.2, CHROME, 7);
  for (const s of [-1, 1]) {
    f.rod([HEAD[0] - 0.72, s * 3.0, HEAD[1] + 1.93], [HEAD[0] - 0.7, s * 4.7, HEAD[1] + 1.95], 0.36, 0.36, LEATHER_D, 8); f.ball(HEAD[0] - 0.7, s * 4.75, HEAD[1] + 1.97, 0.3, 0.2, 0.3, BLACK, 6); // leather grip
    f.rod([HEAD[0] + 0.1, s * 3.0, HEAD[1] + 2.0], [HEAD[0] + 1.6, s * 2.7, HEAD[1] + 1.7], 0.08, 0.08, STEEL, 4); f.ball(HEAD[0] + 1.65, s * 2.7, HEAD[1] + 1.7, 0.18, 0.18, 0.18, BLACK, 5); // lever
    f.rod([HEAD[0] + 1.6, s * 2.7, HEAD[1] + 1.7], [FX - 0.4, s * 1.5, R + 0.8], 0.035, 0.035, BLACK, 4); // cable down to the drum
  }
  // lamp: a round chrome bucket with a domed glass, a visor above, a bracket; the horn beside it
  f.hull([...ring(HEAD[0] + 0.7, 1.5, HEAD[1] + 0.3, HEAD[1] + 3.3, 12), ...ring(HEAD[0] + 2.7, 1.5, HEAD[1] + 0.3, HEAD[1] + 3.3, 12)], STEEL);
  f.hull([...ring(HEAD[0] + 2.6, 1.55, HEAD[1] + 0.25, HEAD[1] + 3.35, 12), ...ring(HEAD[0] + 3.0, 1.45, HEAD[1] + 0.35, HEAD[1] + 3.25, 12)], CHROME);
  f.ball(HEAD[0] + 2.95, 0, HEAD[1] + 1.8, 0.45, 1.15, 1.15, LAMP, 10); // the glass
  f.hull([pt(HEAD[0] + 1.8, -1.25, HEAD[1] + 3.2), pt(HEAD[0] + 3.4, -1.25, HEAD[1] + 3.0), pt(HEAD[0] + 1.8, 1.25, HEAD[1] + 3.2), pt(HEAD[0] + 3.4, 1.25, HEAD[1] + 3.0), pt(HEAD[0] + 1.8, -1.1, HEAD[1] + 3.5), pt(HEAD[0] + 3.0, -1.1, HEAD[1] + 3.4), pt(HEAD[0] + 1.8, 1.1, HEAD[1] + 3.5), pt(HEAD[0] + 3.0, 1.1, HEAD[1] + 3.4)], OLIVE); // visor
  f.rod([HEAD[0] + 0.6, 0, HEAD[1] + 0.4], [HEAD[0] + 1.0, -2.1, HEAD[1] - 0.4], 0.12, 0.12, STEEL, 4);
  for (const s of [-1, 1]) { f.rod([HEAD[0] + 0.5, s * 1.45, HEAD[1] - 0.7], [HEAD[0] + 1.4, s * 1.5, HEAD[1] + 1.4], 0.14, 0.14, STEEL, 5); f.ball(HEAD[0] + 1.4, s * 1.55, HEAD[1] + 1.8, 0.35, 0.3, 0.35, CHROME, 6); } // lamp brackets from the fork legs to the bucket
  f.ball(HEAD[0] + 1.4, -2.2, HEAD[1] + 1.0, 0.55, 0.55, 0.55, BRASS, 8); f.rod([HEAD[0] + 1.5, -2.2, HEAD[1] + 1.0], [HEAD[0] + 2.6, -2.5, HEAD[1] + 1.2], 0.18, 0.5, BRASS, 8); // horn
  f.rod([HEAD[0] - 0.5, 4.4, HEAD[1] + 1.95], [HEAD[0] - 0.7, 4.8, HEAD[1] + 4.0], 0.07, 0.07, CHROME, 4); f.ball(HEAD[0] - 0.7, 4.85, HEAD[1] + 4.2, 0.1, 0.55, 0.35, CHROME, 6); // mirror
  fender(f, FX, -0.75, 1.3, 2.4, OLIVE, CHROME);
  for (const s of [-1, 1]) for (const a of [-0.6, 1.1]) { const r = R + 0.55; f.rod([FX, s * 1.55, R], [FX + Math.sin(a) * r, s * 1.1, R + Math.cos(a) * r], 0.1, 0.1, STEEL, 4); } // fender stays from the axle plate to the guard
  f.ball(FX + 3.1, 0, R + 1.0, 0.35, 0.8, 0.25, sh.C, 6); // a flag colour on the nose of the mudguard
  f.flush(fk.I, mat);
  K.detail(fk.I, mat, S, 0, 'bik-fork', sh, forkDetail);
  wheel(fk.I, FX);

  // ---- the rider: the Hoodlum look, hands on the bars (the right one with the machete), seated ----
  const man = new THREE.Group();
  man.position.set(SEAT * S, 0.45 * S, 0);
  g.add(man); man.userData.crew = true; // a wreck has no rider (buildWreck)
  const rel = (p) => [p[0] - SEAT, p[1], p[2] - 0.45];
  const gripL = [HEAD[0] - 0.6, -4.4, HEAD[1] + 1.95], gripR = [HEAD[0] - 0.6, 4.4, HEAD[1] + 1.95];
  const d = buildSoldier({ g: man, mat, S, sh, armed: false, weapon: 'uzi' + rank, grip: [rel(gripR), rel(gripL)] });
  d.lod = false;
  // seated: thighs forward and down to the footboards, knees bent, feet flat on the boards
  d.legs.forEach((l) => { l.hip.rotation.z = 1.05; l.knee.rotation.z = -1.25; l.foot.rotation.z = 0.2; l.hip.rotation.y = -0.2 * l.side; });
  // ---- the machete: its own group at the right hand; the pose moves it with the hand ----
  const B = new THREE.Group();
  man.add(B);
  const b = collector(S);
  b.box(0.7, 0, 1.5, 0.55, -0.3, 0.6, GRIP); // handle
  b.box(1.5, 0, 0.35, 1.2, -0.45, 0.9, BRASS); // guard
  b.prism([[1.6, -0.55], [5.4, -0.95], [6.7, 0.35], [6.0, 0.9], [1.6, 0.5]], -0.1, 0.1, BLADE); // the broad blade: a straight back, the belly curving out towards a cut-off tip
  b.prism([[1.6, 0.42], [6.0, 0.8], [6.0, 0.98], [1.6, 0.6]], -0.15, 0.15, BLADE_D); // the thick back
  b.prism([[2.0, -0.2], [5.6, -0.5], [5.6, -0.4], [2.0, -0.1]], -0.12, 0.12, BLADE_D); // the fuller (groove)
  b.flush(B, mat);
  return { pose: poseBiker, bk: { man, d, B, fk, wheels, gripL, gripR, S, cur: null, st: 0, lt: 0, lean: 0 } };
}

// The poses of the right hand (rider's own coordinates: x forward, y right, z up; h = hand, v = where the blade points, e = how much the cutting edge faces forward (0: down)).
// Riding: the blade trails low beside the hip. A target ahead: cocked up and back. The swing (u.bk.t since the start, BIKE.tHit = 0.18 s is the instant the blade is where
// the target is: sim.js judges the blow then): wind-up back, then out to the right at neck height with the edge forward, follow-through forward, and back to the carry.
const POSE = {
  carry: { h: [2.2, 5.6, 8.2], v: [-0.8, 0.35, 0.3], e: 0 },
  ready: { h: [0.6, 5.0, 14.2], v: [-0.55, 0.45, 0.65], e: 0.2 },
};
const SWING = [ // [t, pose]
  [0.0, { h: [0.6, 5.0, 14.2], v: [-0.55, 0.45, 0.65], e: 0.2 }],
  [0.07, { h: [-1.2, 5.4, 15.2], v: [-0.85, 0.45, 0.45], e: 0.4 }], // fully cocked behind the shoulder
  [0.18, { h: [3.6, 5.8, 13.8], v: [0.3, 1, 0.03], e: 1 }], // the cut: the blade points out to the right, across the target's neck
  [0.3, { h: [5.0, 4.2, 13.0], v: [0.9, 0.45, -0.1], e: 0.8 }], // follow-through, forward
  [0.4, { h: [4.2, 4.6, 11.8], v: [0.8, 0.3, -0.35], e: 0.4 }],
];
const mixPose = (a, b, k) => ({ h: a.h.map((x, i) => lerp(x, b.h[i], k)), v: a.v.map((x, i) => lerp(x, b.v[i], k)), e: lerp(a.e, b.e, k) });
function swingPose(t) {
  if (t <= SWING[0][0]) return SWING[0][1];
  for (let i = 1; i < SWING.length; i++) if (t <= SWING[i][0]) { const [t0, p0] = SWING[i - 1], [t1, p1] = SWING[i]; return mixPose(p0, p1, ease((t - t0) / (t1 - t0))); }
  return SWING[SWING.length - 1][1];
}

/** Per frame: wheels roll, the bars steer, the body leans into a turn; the blade follows the right hand (poses above). */
function poseBiker(u, t, m) {
  const d = m.dyn, k = d.bk, S = k.S, dt = k.lt ? Math.min(0.1, (t - k.lt) / 1000) : 0;
  k.lt = t;
  if (!PERF.on) for (const w of k.wheels) w.rotation.z = -(m.dist || 0) / 3.4;
  const yr = m.yr || 0, steer = Math.max(-0.35, Math.min(0.35, -yr * 0.12));
  k.st += (steer - k.st) * Math.min(1, dt * 10);
  k.fk.G.rotation.y = k.st;
  const gp = m.group, mv = Math.min(1, (m.mv || 0) / 12);
  k.lean += (Math.max(-0.5, Math.min(0.5, yr * 0.16)) - k.lean) * Math.min(1, dt * 6);
  gp.rotation.x = k.lean; // banks into the turn
  gp.rotation.z += 0.04 * mv; // a little nose-up on the move; every other vehicle sets this, so this is added on top of its calm swell
  // the pose of the right hand
  const bk = u.bk, sw = bk && bk.ph === 'swing', out = bk && bk.ph === 'out';
  let tgt, rate = Math.min(1, dt * 9);
  if (sw) { tgt = swingPose(bk.t); rate = 1; } // the swing is on the clock of the sim
  else if (out) { tgt = bk.t < 0.35 ? swingPose(0.4 + bk.t * 0.3) : POSE.ready; rate = bk.t < 0.35 ? 1 : Math.min(1, dt * 5); } // back to the ready pose, then on
  else tgt = u.tg ? POSE.ready : POSE.carry;
  k.cur = k.cur && rate < 1 ? mixPose(k.cur, tgt, rate) : tgt;
  // the left hand is on its grip, turned with the bars
  const c = Math.cos(k.st), s = Math.sin(k.st), hx = k.gripL[0] - 5.6, hy = k.gripL[1];
  const rel = (x, y, z) => [x - (-1.6), y, z - 0.45];
  k.d.grip[1] = rel(5.6 + hx * c - hy * s, hx * s + hy * c, k.gripL[2]);
  k.d.grip[0] = k.cur.h.slice();
  k.d.lean = Math.max(k.d.lean || 0, 0.5);
  poseSoldier(k.d, 0, 0, 0, t, m.s1 || 0, m.s2 || 0, false);
  // the seat again (poseSoldier stands the legs straight)
  k.d.legs.forEach((l) => { l.hip.rotation.z = 1.05; l.knee.rotation.z = -1.25; l.foot.rotation.z = 0.2; l.hip.rotation.y = -0.2 * l.side; });
  // the blade sits in the right hand, pointing along v
  const h = k.cur.h, v = tmp.set(k.cur.v[0], k.cur.v[2], k.cur.v[1]).normalize();
  k.B.position.set(h[0] * S, h[2] * S, h[1] * S);
  // the blade's width axis (local up) is chosen so that the cutting edge (local down) faces e between 'down' and 'forward'
  const ef = ev1.set(k.cur.e, -(1 - k.cur.e), 0); ef.addScaledVector(v, -ef.dot(v)); if (ef.lengthSq() < 1e-6) ef.set(0, -1, 0); ef.normalize();
  const yc = ev2.copy(ef).negate(), zc = ev3.crossVectors(v, yc);
  k.B.quaternion.setFromRotationMatrix(mx.makeBasis(v, yc, zc));
}
