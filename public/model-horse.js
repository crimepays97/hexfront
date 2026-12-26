// model-horse.js - the horse of the mounted Guerrillero (card gur). Since Bene 23.12.2026 built with the same builder as the soldiers
// (model-tf.js): smooth barrel, muscled legs with joints and fetlocks, a shaped head, mane and tail in locks, a woven rug under a leather
// saddle with bags and a bedroll, bridle, reins and irons. Each rigid part is computed once and shared (tfMesh).
// Units are field units like model-soldier.js: x forward, y sideways (+ = right), z height (hooves at 0). About 29 long (nose to tail), withers 16 high.
// The rider is the Guerrillero's body (model-soldier.js); he sits at SEAT_HIP and his legs hang in the RIDE pose below. Everything is merged per rigid part:
// body, neck with head and mane, tail, and two parts (upper and lower) for each of the four legs.
import { pivotGroup } from './model-tank.js';
import { tfMesh, pattern } from './model-tf.js';
import { levelHorse } from './model-level.js';

const COAT = pattern('blotch', '#6e4427', '#6a4125', '#73482a', '#653e23'); // a bay coat, a little uneven
const RUG = pattern('check', '#8a4638', '#c2a578', '#3f5a52', '#5e2f27'); // the woven blanket
const BODYD = '#4a2b18', LEGD = '#2a1a10', HOOF = '#1a1410', MANE = '#1d1410', MANE_L = '#2e2016', NOSE = '#33251d', STAR = '#d8cdb8';
const SADDLE = '#5a3c22', SADDLE_D = '#3e2916', LEATHER = '#2a1c12', IRON = '#8a8f92', EYE = '#0c0a08', CANVAS = '#6c6a48', ROLL = '#4b5236';

/** Where the rider sits: the height of his hip joint above the hooves, and how his legs hang (thigh angle, knee angle, thigh turned outwards, toes turned in to point ahead). */
export const SEAT_HIP = 17.0;
export const RIDE = { hip: 1.1, knee: -0.95, yaw: 0.5, toe: 0.5 };
export const SEAT_Z = 16.0; // top of the saddle seat

/** A smooth cross section of the horse at x: top and bottom height, half width w. */
const sec = (x, top, bot, w, n) => Array.from({ length: n }, (_, i) => {
  const a = ((i + 0.5) / n) * TAU, c = Math.cos(a), k = Math.sin(a), e = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.86);
  return [x, e(c) * w * (k < -0.2 ? 0.9 : 1), (top + bot) / 2 + (e(k) * (top - bot)) / 2];
});
/** Height of the back and half width of the barrel at x, for things strapped round it. */
const BARREL = [[-12.7, 14.0, 12.4, 0.5], [-12.0, 15.0, 11.0, 1.55], [-10.6, 15.6, 9.9, 2.35], [-8.6, 15.8, 9.3, 2.65], [-6.4, 15.25, 8.5, 2.45], [-4.0, 14.85, 7.7, 2.45], [-1.6, 14.85, 7.1, 2.65], [0.9, 15.15, 7.2, 2.62], [2.9, 16.0, 7.5, 2.4], [4.4, 16.1, 8.2, 2.15], [5.8, 15.1, 9.0, 1.85], [6.9, 13.7, 10.2, 1.05]];

// ---- where the rider's feet end up (the same numbers as in the pose), so the stirrups can hang there ----
const L1 = 3.9, L2 = 3.5, HIPY = 1.08, ANK = 1.0;
/** The rider's ankle for one side (side = -1 left, 1 right) in the horse's coordinates. */
function rideAnkle(side) {
  const a = RIDE.hip, b = RIDE.hip + RIDE.knee;
  const fx = L1 * Math.sin(a) + L2 * Math.sin(b), fz = -(L1 * Math.cos(a) + L2 * Math.cos(b));
  return [fx * Math.cos(RIDE.yaw), side * (HIPY + fx * Math.sin(RIDE.yaw)), SEAT_HIP + fz];
}

/** The barrel with everything that sits on it. */
function barrel(b) {
  const n = b.lite ? 10 : 20;
  b.rings(BARREL.map(([x, t, u, w]) => sec(x, t, u, w, n)), COAT, 60);
  for (const s of [-1, 1]) { // shoulders and quarters, standing out under the skin
    b.tube([[5.2, s * 1.35, 14.6, 0.5, 0.9], [4.6, s * 1.75, 12.6, 0.95, 1.9], [4.3, s * 1.65, 10.4, 0.7, 1.35], [4.35, s * 1.5, 9.0, 0.25, 0.5]], COAT, 12);
    b.tube([[-9.0, s * 1.3, 15.2, 0.5, 1.0], [-9.2, s * 1.9, 13.0, 1.1, 2.7], [-8.9, s * 1.8, 10.8, 0.85, 2.0], [-8.6, s * 1.5, 9.4, 0.3, 0.6]], COAT, 12);
  }
  b.tube([[-11.9, 0, 14.5, 0.75], [-12.6, 0, 13.6, 0.6]], BODYD, 10);
  // the woven rug, its fringe and the leather edge
  const rug = (x, f) => Array.from({ length: 11 }, (_, i) => { const a = -1.15 + (i / 10) * 2.3; const [, t, u, w] = BARREL.find((r) => r[0] >= x) || BARREL[BARREL.length - 1]; return [x, Math.sin(a) * (w + f), (t + u) / 2 + Math.cos(a) * ((t - u) / 2 + f) - 0.1]; });
  for (const [x0, x1] of [[-4.4, -1.6], [-1.6, 0.9], [0.9, 3.4]]) {
    const A = rug(x0, 0.28), B = rug(x1, 0.28);
    for (let i = 0; i < 10; i++) b.hull([A[i], A[i + 1], B[i], B[i + 1], ...[A[i], A[i + 1], B[i], B[i + 1]].map(([x, y, z]) => [x, y * 0.92, z - 0.25])], RUG, 40);
  }
  b.fine(() => { for (const s of [-1, 1]) for (let x = -4.2; x < 3.4; x += 0.45) { const p = rug(x, 0.3)[s < 0 ? 0 : 10]; b.tube([[p[0], p[1], p[2] + 0.1, 0.09], [p[0], p[1] + s * 0.12, p[2] - 0.85, 0.05]], '#c2a578', 4); } });
  // saddle: deep seat, high cantle, pommel with its horn, side flaps
  b.hull([-1, 1].flatMap((s) => [[-3.0, s * 1.15, 15.45], [2.5, s * 1.0, 15.75], [-3.0, s * 1.25, SEAT_Z], [-1.2, s * 1.3, SEAT_Z - 0.25], [1.2, s * 1.1, SEAT_Z - 0.2], [2.5, s * 0.75, SEAT_Z + 0.15], [-3.2, s * 0.9, 15.6]]), SADDLE, 40);
  b.tube([[-3.0, -1.2, 15.9, 0.34], [-3.25, -0.7, 16.95, 0.4], [-3.35, 0, 17.25, 0.42], [-3.25, 0.7, 16.95, 0.4], [-3.0, 1.2, 15.9, 0.34]], SADDLE_D, 10);
  b.tube([[2.45, -0.85, 15.8, 0.3], [2.65, -0.35, 16.6, 0.36], [2.7, 0, 16.8, 0.36], [2.65, 0.35, 16.6, 0.36], [2.45, 0.85, 15.8, 0.3]], SADDLE_D, 10);
  b.tube([[2.7, 0, 16.7, 0.26], [2.9, 0, 17.6, 0.26], [2.95, 0, 17.8, 0.4]], SADDLE_D, 8);
  for (const s of [-1, 1]) {
    b.hull([[-2.8, s * 2.5, 15.3], [2.0, s * 2.45, 15.5], [-2.4, s * 2.95, 12.9], [1.5, s * 2.95, 13.0], [-0.4, s * 3.0, 12.4], [-2.8, s * 2.2, 15.2], [2.0, s * 2.2, 15.4], [-2.4, s * 2.7, 12.9], [1.5, s * 2.7, 13.0]], SADDLE, 30);
    const a = rideAnkle(s);
    b.strap([[-0.2, s * 2.4, 15.3], [-0.1, s * 3.0, 13.6], [a[0] + 0.1, a[1], a[2] + 0.5]], 0.55, 0.14, LEATHER, [1, 0, 0]); // stirrup leather
    b.tube([[a[0] + 0.1, a[1], a[2] + 0.5, 0.14], [a[0] - 0.5, a[1] - 0.85, a[2] - 0.3, 0.14], [a[0] - 0.4, a[1] - 0.8, a[2] - 1.0, 0.14], [a[0] + 0.3, a[1], a[2] - 1.1, 0.16], [a[0] - 0.4, a[1] + 0.8, a[2] - 1.0, 0.14], [a[0] - 0.5, a[1] + 0.85, a[2] - 0.3, 0.14], [a[0] + 0.1, a[1], a[2] + 0.5, 0.14]], IRON, 6);
    // a saddle bag behind the leg with its flap and buckle
    b.body(-5.3, s * 2.75, [[11.6, 0.6, 2.0], [11.9, 1.0, 2.6], [13.9, 1.0, 2.6], [14.3, 0.7, 2.2]], CANVAS, 0.6);
    b.box(-5.3, s * 3.2, 13.2, 2.7, 0.3, 1.1, LEATHER, 0.12);
    b.fine(() => { b.box(-5.3, s * 3.38, 12.9, 0.4, 0.14, 0.45, IRON, 0.04); b.strap([[-5.3, s * 3.3, 14.2], [-5.0, s * 2.0, 15.5], [-4.2, s * 0.8, 15.7]], 0.5, 0.12, LEATHER, [1, 0, 0]); });
  }
  // a rolled blanket behind the cantle
  b.tube([[-4.4, -2.3, 15.6, 0.55], [-4.4, -2.0, 15.75, 0.85], [-4.4, 2.0, 15.75, 0.85], [-4.4, 2.3, 15.6, 0.55]], ROLL, 14);
  b.fine(() => { for (const y of [-1.1, 1.1]) b.tube([[-4.4, y - 0.16, 15.75, 0.9], [-4.4, y + 0.16, 15.75, 0.9]], LEATHER, 14); });
  // girth, breast strap and crupper
  const band = (x, f, col, w) => { const r = BARREL.find((q) => q[0] >= x); const [, t, u, hw] = r; b.strap(Array.from({ length: 13 }, (_, i) => { const a = 0.9 + (i / 12) * (TAU - 1.8); return [x, Math.sin(a) * (hw + f), (t + u) / 2 + Math.cos(a) * ((t - u) / 2 + f)]; }), w, 0.18, col, [1, 0, 0]); };
  band(2.7, 0.18, LEATHER, 1.0);
  for (const s of [-1, 1]) {
    b.strap([[2.4, s * 2.6, 13.2], [4.4, s * 2.35, 12.2], [6.3, s * 1.55, 11.6], [7.25, s * 0.4, 11.4]], 0.6, 0.14, LEATHER, [0, 0, 1]);
    b.strap([[-4.6, s * 0.9, 15.45], [-8.4, s * 1.2, 16.0], [-11.0, s * 1.4, 15.45], [-12.2, s * 0.9, 14.3]], 0.35, 0.12, LEATHER, [0, 1, 0]);
  }
  b.fine(() => { for (const s of [-1, 1]) b.box(2.7, s * 2.7, 12.6, 0.8, 0.14, 0.8, IRON, 0.06); b.box(7.35, 0, 11.15, 0.2, 0.55, 0.55, IRON, 0.1); });
}
/** Neck, head, mane and bridle. */
function neckHead(b) {
  b.tube([[3.6, 0, 13.2, 1.7, 2.6], [5.4, 0, 15.2, 1.45, 2.65], [7.2, 0, 17.9, 1.12, 2.05], [8.9, 0, 20.1, 0.92, 1.6], [10.1, 0, 21.5, 0.86, 1.4], [10.7, 0, 22.0, 0.7, 1.0]], COAT, 16);
  b.tube([[5.0, 0, 12.3, 1.25, 1.5], [7.0, 0, 15.3, 0.95, 1.2], [9.0, 0, 18.4, 0.65, 0.8], [10.6, 0, 20.4, 0.6, 0.6]], COAT, 12); // throat
  b.tube([[9.9, 0, 22.0, 0.8, 0.9], [10.8, 0, 21.8, 1.18, 1.55], [12.0, 0, 21.0, 1.12, 1.55], [13.4, 0, 20.1, 0.82, 1.08], [14.9, 0, 19.2, 0.66, 0.82], [15.7, 0, 18.85, 0.7, 0.86]], COAT, 16); // skull and face
  b.tube([[15.5, 0, 18.95, 0.72, 0.88], [16.2, 0, 18.6, 0.78, 0.92], [16.75, 0, 18.3, 0.55, 0.66], [16.95, 0, 18.15, 0.2, 0.25]], NOSE, 16); // muzzle
  b.tube([[13.6, 0, 19.0, 0.42, 0.4], [15.2, 0, 18.15, 0.5, 0.35], [16.1, 0, 17.85, 0.35, 0.22]], NOSE, 10); // lower lip
  for (const s of [-1, 1]) {
    b.tube([[11.0, s * 0.7, 20.6, 0.45, 0.75], [11.6, s * 0.85, 20.2, 0.3, 0.9], [13.0, s * 0.55, 19.55, 0.2, 0.3]], COAT, 10); // jaw
    b.tube([[10.55, s * 0.72, 22.55, 0.42, 0.55], [10.35, s * 0.98, 23.5, 0.32, 0.42], [10.1, s * 1.12, 24.5, 0.05]], COAT, 10); // ears
    b.tube([[10.75, s * 0.8, 22.75, 0.2, 0.3], [10.4, s * 1.06, 23.7, 0.14, 0.2], [10.22, s * 1.12, 24.2, 0.04]], BODYD, 8);
    b.tube([[11.9, s * 0.92, 21.35, 0.34], [11.95, s * 1.14, 21.35, 0.3], [11.95, s * 1.26, 21.35, 0.12]], EYE, 10);
    b.tube([[16.45, s * 0.42, 18.55, 0.24], [16.72, s * 0.62, 18.45, 0.18]], EYE, 8); // nostrils
    b.fine(() => {
      b.tube([[11.45, s * 1.1, 21.72, 0.13], [11.95, s * 1.24, 21.82, 0.17], [12.45, s * 1.06, 21.6, 0.12]], BODYD, 6); // lid
      b.box(12.08, s * 1.36, 21.42, 0.1, 0.05, 0.1, '#e8e4da', 0.01); // the light in its eye
    });
    // bridle and rein
    b.strap([[10.7, s * 1.12, 22.25], [11.6, s * 1.3, 20.95], [13.4, s * 1.02, 20.05], [14.7, s * 0.86, 19.1]], 0.3, 0.12, LEATHER, [1, 0, 1]);
    b.strap([[14.9, s * 0.82, 19.9], [14.75, s * 0.9, 18.95], [14.45, s * 0.7, 18.35], [14.4, 0, 18.15]], 0.34, 0.12, LEATHER, [1, 0, 1]);
    b.tube([[14.9, s * 0.95, 19.2, 0.1], [15.2, s * 0.98, 18.8, 0.1], [14.95, s * 0.98, 18.4, 0.1], [14.62, s * 0.95, 18.8, 0.1], [14.9, s * 0.95, 19.2, 0.1]], IRON, 6); // bit ring
    b.strap([[14.95, s * 1.0, 18.75], [12.4, s * 1.45, 17.6], [9.0, s * 1.35, 17.9], [5.6, s * 0.9, 17.0], [3.6, s * 0.35, 17.2]], 0.24, 0.1, LEATHER, [0, 0, 1]);
  }
  b.strap([[10.95, -1.05, 22.2], [11.35, -0.6, 22.75], [11.45, 0, 22.9], [11.35, 0.6, 22.75], [10.95, 1.05, 22.2]], 0.3, 0.12, LEATHER, [1, 0, 1]); // brow band
  b.strap([[14.95, -0.82, 19.9], [15.05, 0, 20.15], [14.95, 0.82, 19.9]], 0.34, 0.12, LEATHER, [1, 0, 1]); // nose band
  b.strap([[10.8, -1.12, 22.1], [11.0, -0.8, 20.5], [11.0, 0, 20.0], [11.0, 0.8, 20.5], [10.8, 1.12, 22.1]], 0.22, 0.1, LEATHER, [1, 0, 0]); // throat latch
  b.fine(() => b.tube([[11.55, 0, 22.8, 0.1, 0.1], [13.2, 0, 21.35, 0.42, 0.14], [14.7, 0, 20.15, 0.1, 0.08]], STAR, 8)); // the blaze down its face
  // mane: locks falling to the right along the crest, and the forelock
  b.tube([[3.6, 0, 16.0, 0.5, 0.35], [6.0, 0, 18.9, 0.45, 0.45], [8.4, 0, 21.6, 0.4, 0.45], [10.4, 0, 23.0, 0.3, 0.35]], MANE, 8);
  const locks = b.lite ? 9 : 30;
  for (let i = 0; i < locks; i++) {
    const f = i / (locks - 1), x = 3.5 + f * 6.8, z = 15.9 + f * 7.0, side = i % 6 === 0 ? -1 : 1, len = 2.0 + 1.3 * ((i * 7) % 5) / 5;
    b.tube([[x, side * 0.15, z, 0.3, 0.45], [x - 0.6, side * (1.0 + 0.25 * (1 - f)), z - len * 0.45, 0.16, 0.4], [x - 1.15, side * (1.2 + 0.4 * (1 - f)), z - len, 0.03, 0.05]], i % 3 ? MANE : MANE_L, 5);
  }
  for (let i = -2; i <= 2; i++) b.tube([[10.5, i * 0.18, 23.0, 0.2, 0.25], [11.6, i * 0.34, 22.95, 0.13, 0.18], [12.4 - Math.abs(i) * 0.15, i * 0.5, 21.9 - Math.abs(i) * 0.2, 0.03]], i % 2 ? MANE_L : MANE, 5);
}
function tailHair(b) {
  b.tube([[-12.1, 0, 14.4, 0.75], [-13.2, 0, 13.6, 0.5], [-13.8, 0, 12.4, 0.35]], MANE, 8);
  const n = b.lite ? 8 : 26;
  for (let i = 0; i < n; i++) {
    const a = (i * 2.4) % TAU, r = 0.25 + 0.75 * (((i * 5) % 9) / 9), y = Math.sin(a) * r, x = Math.cos(a) * r * 0.6, end = 4.2 + 3.2 * (((i * 7) % 11) / 11);
    b.tube([[-12.4 + x * 0.3, y * 0.35, 14.2, 0.24], [-14.0 + x, y * 0.9, 11.6, 0.4], [-14.6 + x * 1.3, y * 1.15, 8.6, 0.28], [-14.5 + x * 1.5, y * 0.9, end, 0.03]], i % 3 ? MANE : MANE_L, 5);
  }
}
function legUpper(b, hind, y) {
  if (hind) {
    b.tube([[-8.6, y * 0.95, 13.6, 0.95, 1.9], [-8.3, y, 11.4, 0.92, 1.55], [-8.9, y, 9.6, 0.68, 1.1], [-9.9, y, 8.0, 0.5, 0.85], [-10.15, y, 7.0, 0.56, 0.9]], COAT, 14);
    b.tube([[-10.15, y, 7.6, 0.45, 0.6], [-10.35, y, 7.0, 0.55, 0.7], [-10.0, y, 6.3, 0.4, 0.55]], LEGD, 12); // the hock
    b.tube([[-9.6, y, 9.2, 0.14, 0.2], [-10.55, y, 7.6, 0.18, 0.22]], BODYD, 6); // its tendon
  } else {
    b.tube([[4.0, y * 0.95, 13.2, 0.85, 1.45], [4.15, y, 11.0, 0.78, 1.22], [4.3, y, 8.8, 0.52, 0.75], [4.35, y, 7.4, 0.46, 0.6]], COAT, 14);
    b.tube([[4.35, y, 7.7, 0.46, 0.6], [4.45, y, 6.9, 0.6, 0.76], [4.38, y, 6.1, 0.42, 0.55]], LEGD, 12); // the knee
  }
}
function legLower(b, hind, y) {
  const x = hind ? -10.05 : 4.35, f = hind ? 0.42 : -0.12, foot = x + f + (hind ? 0.55 : 0.2), hx = hind ? -8.8 : 4.85;
  b.tube([[x, y, 6.7, 0.42, 0.55], [x + 0.05, y, 5.6, 0.36, 0.46], [x + f * 0.6, y, 3.6, 0.34, 0.44], [x + f, y, 2.4, 0.37, 0.48], [x + f, y, 1.85, 0.52, 0.66], [foot, y, 1.15, 0.4, 0.5], [foot + 0.15, y, 0.9, 0.46, 0.56]], LEGD, 14);
  b.body(hx, y, [[0, 1.55, 2.15], [0.22, 1.52, 2.1], [0.7, 1.3, 1.8, -0.08], [1.05, 1.1, 1.5, -0.16]], HOOF, 0.95, 16);
  b.body(hx, y, [[0, 1.62, 2.22], [0.18, 1.62, 2.22]], IRON, 0.95, 16); // the shoe
  b.fine(() => { for (let i = -2; i <= 2; i++) b.tube([[x + f - 0.4, y + i * 0.16, 2.0, 0.14], [x + f - 0.62, y + i * 0.3, 1.15, 0.04]], LEGD, 4); }); // feathering
}

/** Builds the horse into the group `parent` (the rig of the soldier). Returns the parts for poseHorse. */
export function buildHorse({ parent, mat, S, lv = 1, sh }) { // lv: the rider's level, his horse wears armour too
  const root = pivotGroup(parent, [0, 0, SEAT_Z], [0, 0, SEAT_Z], S); // everything bobs and pitches about the saddle
  const R = root.I;
  const part = (pivot, host = R) => pivotGroup(host, pivot, pivot, S);
  const skin = (host, name, draw) => tfMesh(host, mat, S, `horse|${name}${lv > 1 ? `~${lv}|${sh.C}` : ''}`, lv > 1 ? levelHorse(lv, name, draw, sh) : draw);
  skin(R, 'barrel', barrel);
  const neck = part([4.2, 0, 15.4]); skin(neck.I, 'neck', neckHead);
  const tail = part([-12.0, 0, 14.3]); skin(tail.I, 'tail', tailHair);
  // the four legs: the upper part from the body to the knee (hock), the lower part to the hoof
  const legs = [];
  for (const [hind, x0] of [[false, 4.2], [true, -8.3]]) for (const s of [-1, 1]) {
    const y = s * (hind ? 1.85 : 1.7), top = hind ? [x0, y, 12.7] : [x0, y, 12.4], knee = hind ? [-10.0, y, 6.9] : [4.35, y, 6.5];
    const up = part(top); skin(up.I, `up|${hind}|${s}`, (b) => legUpper(b, hind, y));
    const lo = part(knee, up.I); skin(lo.I, `lo|${hind}|${s}`, (b) => legLower(b, hind, y));
    legs.push({ up: up.G, lo: lo.G, hind, side: s });
  }
  return { root: root.G, neck: neck.G, tail: tail.G, legs, S };
}

const TAU = Math.PI * 2, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// when in the cycle each leg is at its front (0..1): the walk goes left front, right hind, right front, left hind; the gallop: the hind legs together, a beat later the fore legs
const OFF = { walk: { FL: 0, HR: 0.25, FR: 0.5, HL: 0.75 }, gallop: { HL: 0, HR: 0.08, FL: 0.42, FR: 0.5 } };

/** Poses the horse. ph = phase of its stride in radians, gg = 0 (walk) .. 1 (gallop), k = 0 (standing: the legs stay still) .. 1 (moving), ts = time in seconds, s1 = his own random number.
 *  Returns how far the saddle rises (bob, field units) and how much the horse pitches (rad); the rider follows both. */
export function poseHorse(h, ph, gg, k, ts, s1 = 0) {
  const A = (0.3 + 0.34 * gg) * k, B = (0.55 + 0.55 * gg) * k;
  const sm = (x) => x * x * (3 - 2 * x); // ease in and out
  for (const l of h.legs) {
    const key = (l.hind ? 'H' : 'F') + (l.side < 0 ? 'L' : 'R'), off = OFF.walk[key] + (OFF.gallop[key] - OFF.walk[key]) * gg, th = ph + TAU * off;
    const u = ((th / TAU) % 1 + 1) % 1; // 0 = leg at its front, then the stance (back), from 0.5 the swing forward again
    // the stance sweeps back at an even pace (the hoof does not slide); the swing is quick, with a pause at either end
    const sw = u < 0.5 ? 0 : Math.sin(Math.PI * (u - 0.5) * 2), lift = Math.pow(sw, 0.8), lag = Math.sin(Math.PI * clamp((u - 0.5) * 2 - 0.08, 0, 1)); // the lower leg folds a moment after the upper one lifts
    const lead = u < 0.5 ? 0 : sm(clamp((u - 0.5) * 2, 0, 1));
    const fwd = u < 0.5 ? A * (1 - 4 * u) : A * (-1 + 2 * lead);
    if (l.hind) { l.up.rotation.z = 0.9 * fwd + 0.04 * gg * k; l.lo.rotation.z = B * lag * 1.15; }
    else { l.up.rotation.z = fwd - 0.03 * gg * k - 0.12 * k * lift; l.lo.rotation.z = -B * lag * 1.25; }
  }
  const idle = 1 - k, br = Math.sin(ts * 1.6 + s1 * 5) * idle; // idle: the flanks breathe
  const nod = k * (0.06 + 0.08 * gg), headLag = k * 0.05 * Math.sin(ph + 0.4 - 1.0);
  h.neck.rotation.z = 0.035 * Math.sin(ts * 0.9 + s1 * 6) * idle + nod * Math.sin(ph + 1.3) + headLag - 0.05 * gg * k + 0.012 * br; // the head nods in step, a little lower at a gallop
  h.neck.rotation.y = 0.05 * k * Math.sin(ph * 0.5 + 0.6) + 0.04 * Math.sin(ts * 0.5 + s1 * 3) * idle; // and turns a little from side to side
  h.tail.rotation.z = -0.1 - 0.3 * gg * k + 0.08 * Math.sin(ts * 1.3 + s1 * 9) + k * 0.12 * Math.sin(2 * ph + 0.7); // streams back, swings with the stride
  h.tail.rotation.y = 0.12 * Math.sin(ts * 1.7 + s1 * 5) * (0.4 + idle) + 0.22 * k * (1 - 0.6 * gg) * Math.sin(ph - 0.5); // sways from side to side against the hips
  const bob = k * (0.18 + 0.6 * gg) * Math.cos(2 * ph - 0.6), pitch = k * (0.02 + 0.045 * gg) * Math.sin(ph + 0.4);
  h.root.position.y = (SEAT_Z + bob) * h.S; h.root.rotation.z = pitch;
  h.root.rotation.x = k * (0.035 - 0.015 * gg) * Math.sin(ph + 0.2) + 0.006 * br; // the barrel rolls over the standing legs
  h.root.rotation.y = k * (0.03 - 0.012 * gg) * Math.sin(ph + 1.6); // the spine twists a little, the quarters swing against the shoulders
  return { bob, pitch };
}
