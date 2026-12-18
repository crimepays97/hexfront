// model-horse.js - the horse of the mounted Guerrillero (card gur): a faceted low poly horse in the plastic army men style of the soldiers.
// Brown body, dark lower legs and hooves, a lighter mane and tail, a muted red saddle blanket on a plain saddle, bridle with reins.
// Units are field units like model-soldier.js: x forward, y sideways (+ = right), z height (hooves at 0). About 29 long (nose to tail), withers 16 high.
// The rider is the Guerrillero's body (model-soldier.js); he sits at SEAT_HIP and his legs hang in the RIDE pose below. Everything is merged per rigid part:
// body, neck with head and mane, tail, and two parts (upper and lower) for each of the four legs.
import { collector, pivotGroup } from './model-tank.js';

const K = Math.cos(Math.PI / 8);
const BODY = '#6a4125', BODYD = '#4f2f1a', LEGD = '#2c1b11', HOOF = '#17120e', MANE = '#b89560', NOSE = '#3a2a20', STAR = '#d8cdb8';
const BLANKET = '#8f4a40', BLANKET_D = '#6e3830', SADDLE = '#4a3220', LEATHER = '#241912', IRON = '#8a8f92', EYE = '#0c0a08';

/** Where the rider sits: the height of his hip joint above the hooves, and how his legs hang (thigh angle, knee angle, thigh turned outwards, toes turned in to point ahead). */
export const SEAT_HIP = 17.0;
export const RIDE = { hip: 1.1, knee: -0.95, yaw: 0.5, toe: 0.5 };
export const SEAT_Z = 16.0; // top of the saddle seat

const ring = (cx, cy, cz, w, d) => Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) * Math.PI / 4; return [cx + Math.cos(a) * d / 2 / K, cy + Math.sin(a) * w / 2 / K, cz]; });
const loft = (c, cx, cy, rows, col) => c.hull(rows.flatMap(([z, w, d, dx = 0]) => ring(cx + dx, cy, z, w, d)), col);
/** A limb from p0 to p1 with a rectangular-ish section w0 x d0 at p0 and w1 x d1 at p1 (w = sideways). */
function limb2(c, p0, p1, w0, d0, w1, d1, col) {
  const ax = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], L = Math.hypot(...ax) || 1, a = ax.map((v) => v / L);
  let r = Math.abs(a[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]; const dp = r[0] * a[0] + r[1] * a[1] + r[2] * a[2];
  let f = [r[0] - a[0] * dp, r[1] - a[1] * dp, r[2] - a[2] * dp]; const fl = Math.hypot(...f) || 1; f = f.map((v) => v / fl);
  const s = [a[1] * f[2] - a[2] * f[1], a[2] * f[0] - a[0] * f[2], a[0] * f[1] - a[1] * f[0]], pts = [];
  for (const [p, w, d] of [[p0, w0, d0], [p1, w1, d1]]) for (let i = 0; i < 8; i++) { const an = (i + 0.5) * Math.PI / 4, cf = Math.cos(an) * d / 2 / K, cs = Math.sin(an) * w / 2 / K; pts.push([p[0] + f[0] * cf + s[0] * cs, p[1] + f[1] * cf + s[1] * cs, p[2] + f[2] * cf + s[2] * cs]); }
  c.hull(pts, col);
}
/** One cross section of the barrel at x: top and bottom height, half width w (eight points: a rounded, slightly pinched oval). */
const sec = (x, top, bot, w) => { const h = top - bot; return [[x, -0.5 * w, top], [x, 0.5 * w, top], [x, -0.95 * w, top - 0.22 * h], [x, 0.95 * w, top - 0.22 * h], [x, -w, top - 0.6 * h], [x, w, top - 0.6 * h], [x, -0.6 * w, bot], [x, 0.6 * w, bot]]; };

// ---- where the rider's feet end up (the same numbers as in the pose), so the stirrups can hang there ----
const L1 = 3.9, L2 = 3.5, HIPY = 1.08, ANK = 1.0;
/** The rider's ankle for one side (side = -1 left, 1 right) in the horse's coordinates. */
function rideAnkle(side) {
  const a = RIDE.hip, b = RIDE.hip + RIDE.knee;
  const fx = L1 * Math.sin(a) + L2 * Math.sin(b), fz = -(L1 * Math.cos(a) + L2 * Math.cos(b));
  return [fx * Math.cos(RIDE.yaw), side * (HIPY + fx * Math.sin(RIDE.yaw)), SEAT_HIP + fz];
}

/** Builds the horse into the group `parent` (the rig of the soldier). Returns the parts for poseHorse. */
export function buildHorse({ parent, mat, S }) {
  const root = pivotGroup(parent, [0, 0, SEAT_Z], [0, 0, SEAT_Z], S); // everything bobs and pitches about the saddle
  const R = root.I;
  const part = (pivot, host = R) => pivotGroup(host, pivot, pivot, S);

  // ---- barrel, chest and rump (one hull each: the back dips between withers and croup) ----
  const b = collector(S);
  b.hull([...sec(2.0, 15.6, 7.6, 2.45), ...sec(5.8, 14.6, 8.5, 1.9), ...sec(3.5, 16.2, 7.5, 2.4)], BODY); // chest and withers
  b.hull([...sec(-5.0, 15.0, 7.9, 2.4), ...sec(2.0, 15.6, 7.6, 2.45), ...sec(-1.0, 15.0, 7.0, 2.5)], BODY); // the barrel
  b.hull([...sec(-12.0, 14.8, 10.6, 1.6), ...sec(-8.0, 15.7, 9.3, 2.55), ...sec(-5.0, 15.0, 7.9, 2.4)], BODY); // loins and rump
  b.hull([...sec(-1.0, 8.3, 7.0, 1.6), ...sec(3.5, 8.6, 7.5, 1.5)].map((p) => p), BODYD); // the belly, a little darker
  b.hull([[-11.6, -0.8, 14.6], [-11.6, 0.8, 14.6], [-12.6, -0.7, 14.0], [-12.6, 0.7, 14.0], [-12.2, 0, 12.6]], BODYD); // root of the tail
  // saddle blanket, hanging down both flanks, with a darker edge
  for (const s of [-1, 1]) {
    limb2(b, [-3.4, s * 1.2, 15.3], [-3.4, s * 2.65, 12.4], 1.4, 0.5, 1.0, 0.5, BLANKET);
    limb2(b, [3.2, s * 1.2, 15.3], [3.2, s * 2.65, 12.4], 1.4, 0.5, 1.0, 0.5, BLANKET);
    limb2(b, [-3.4, s * 2.6, 12.5], [3.2, s * 2.6, 12.5], 0.5, 0.5, 0.5, 0.5, BLANKET_D); // the hem
    b.hull([[-3.4, s * 1.2, 15.3], [3.2, s * 1.2, 15.3], [-3.4, s * 2.65, 12.4], [3.2, s * 2.65, 12.4], [-3.4, s * 2.1, 15.0], [3.2, s * 2.1, 15.0]], BLANKET); // the flap of the blanket over the ribs
  }
  b.hull([[-3.6, -1.1, 15.2], [3.4, -1.1, 15.2], [-3.6, 1.1, 15.2], [3.4, 1.1, 15.2], [-3.6, -1.0, 15.7], [3.4, -1.0, 15.7], [-3.6, 1.0, 15.7], [3.4, 1.0, 15.7]], BLANKET); // over the spine
  // saddle: seat, high cantle behind, pommel in front, and the girth round the belly
  b.hull([[-3.0, -1.0, 15.5], [2.6, -1.0, 15.5], [-3.0, 1.0, 15.5], [2.6, 1.0, 15.5], [-3.0, -1.15, SEAT_Z], [2.4, -1.15, SEAT_Z], [-3.0, 1.15, SEAT_Z], [2.4, 1.15, SEAT_Z], [-0.2, 0, SEAT_Z - 0.2]], SADDLE);
  limb2(b, [-3.1, 0, SEAT_Z - 0.2], [-3.3, 0, SEAT_Z + 1.3], 2.1, 0.7, 2.0, 0.6, SADDLE); // cantle
  limb2(b, [2.5, 0, SEAT_Z - 0.2], [2.7, 0, SEAT_Z + 1.5], 1.2, 0.9, 0.7, 0.7, SADDLE); // pommel
  for (const s of [-1, 1]) {
    limb2(b, [-2.6, s * 1.3, 15.7], [-2.6, s * 2.5, 12.2], 0.9, 0.35, 0.8, 0.35, SADDLE); limb2(b, [2.0, s * 1.3, 15.7], [2.0, s * 2.5, 12.2], 0.9, 0.35, 0.8, 0.35, SADDLE); // fenders
    const a = rideAnkle(s);
    limb2(b, [-0.2, s * 2.3, 15.2], [a[0] + 0.1, a[1], a[2] - 0.2], 0.3, 0.55, 0.3, 0.55, LEATHER); // stirrup leather, straight to the boot
    b.hull([[a[0] - 1.2, a[1] - 0.8, a[2] - 1.1], [a[0] + 1.6, a[1] - 0.8, a[2] - 1.1], [a[0] - 1.2, a[1] + 0.8, a[2] - 1.1], [a[0] + 1.6, a[1] + 0.8, a[2] - 1.1], [a[0] - 1.2, a[1] - 0.8, a[2] - 0.8], [a[0] + 1.6, a[1] - 0.8, a[2] - 0.8], [a[0] - 1.2, a[1] + 0.8, a[2] - 0.8], [a[0] + 1.6, a[1] + 0.8, a[2] - 0.8]], IRON); // the tread of the stirrup under the boot
  }
  loft(b, 2.6, 0, [[7.5, 4.0, 1.1], [11.0, 5.0, 1.1], [14.6, 4.2, 1.1]], LEATHER); // the girth round the belly
  b.flush(R, mat);

  // ---- neck, head, mane and bridle: one part that nods about the withers ----
  const NP = [4.2, 0, 15.4], neck = part(NP), n = collector(S);
  limb2(n, [4.3, 0, 14.0], [9.6, 0, 20.8], 3.6, 5.8, 1.7, 2.7, BODY); // neck
  limb2(n, [5.4, 0, 12.8], [7.6, 0, 16.6], 2.8, 4.4, 2.2, 3.4, BODY); // the chest under it
  limb2(n, [10.2, 0, 21.9], [15.6, 0, 18.9], 2.4, 3.3, 1.5, 1.9, BODY); // head
  limb2(n, [14.0, 0, 19.7], [16.5, 0, 18.4], 1.6, 2.0, 1.5, 1.8, NOSE); // muzzle
  limb2(n, [11.2, 0, 21.4], [14.0, 0, 20.0], 0.7, 0.5, 0.5, 0.4, STAR); // a small star down the forehead
  for (const s of [-1, 1]) {
    limb2(n, [10.4, s * 0.8, 22.2], [10.0, s * 0.95, 24.1], 0.65, 0.95, 0.3, 0.4, BODYD); // ears
    n.box(12.4, s * 1.22, 0.8, 0.5, 20.9, 0.5, EYE); // eyes
    n.box(16.35, s * 0.55, 0.5, 0.35, 18.8, 0.4, EYE); // nostrils
    limb2(n, [10.6, s * 1.15, 21.6], [14.4, s * 1.1, 19.4], 0.2, 0.3, 0.2, 0.3, LEATHER); // cheek strap
    limb2(n, [14.4, s * 1.0, 19.4], [9.5, s * 0.45, 19.0], 0.25, 0.25, 0.25, 0.25, LEATHER); // the rein, slack
    limb2(n, [9.5, s * 0.45, 19.0], [5.0, s * 0.45, 16.3], 0.25, 0.25, 0.25, 0.25, LEATHER);
    n.box(14.5, s * 1.15, 0.5, 0.5, 19.2, 0.5, IRON); // bit ring
  }
  limb2(n, [10.9, -1.2, 22.0], [10.9, 1.2, 22.0], 0.35, 0.4, 0.35, 0.4, LEATHER); // brow band
  limb2(n, [14.7, -1.0, 19.5], [14.7, 1.0, 19.5], 0.3, 0.3, 0.3, 0.3, LEATHER); // nose band
  // the mane along the crest of the neck, in tufts, and a fringe between the ears
  limb2(n, [3.4, 0, 16.0], [9.4, 0, 22.7], 0.9, 1.6, 0.8, 1.3, MANE);
  for (const [x0, z0, x1, z1] of [[4.0, 16.0, 3.3, 14.0], [5.6, 17.9, 5.0, 15.9], [7.2, 19.9, 6.6, 17.9], [8.6, 21.5, 8.0, 19.7]]) limb2(n, [x0, 0.5, z0], [x1, 0.55, z1], 0.5, 1.1, 0.3, 0.7, MANE);
  limb2(n, [10.2, 0, 23.0], [12.0, 0, 22.0], 0.8, 0.8, 0.6, 0.6, MANE); // fringe
  n.flush(neck.I, mat);

  // ---- tail ----
  const TP = [-12.0, 0, 14.3], tail = part(TP), t = collector(S);
  limb2(t, [-12.1, 0, 14.4], [-14.4, 0, 10.2], 1.5, 1.6, 1.0, 1.0, MANE);
  limb2(t, [-14.4, 0, 10.2], [-14.9, 0, 6.0], 1.0, 1.0, 0.45, 0.5, MANE);
  limb2(t, [-13.2, 0.35, 12.5], [-14.0, 0.5, 7.6], 0.6, 0.8, 0.3, 0.4, MANE);
  t.flush(tail.I, mat);

  // ---- the four legs: the upper part from the body to the knee (hock), the lower part to the hoof ----
  const legs = [];
  for (const [hind, x0] of [[false, 4.2], [true, -8.3]]) for (const s of [-1, 1]) {
    const y = s * (hind ? 1.85 : 1.7), top = hind ? [x0, y, 12.7] : [x0, y, 12.4], knee = hind ? [-10.0, y, 6.9] : [4.35, y, 6.5];
    const up = part(top), uc = collector(S);
    if (hind) { limb2(uc, [-8.0, y, 14.0], [-10.0, y, 7.0], 2.5, 4.2, 1.35, 1.9, BODY); limb2(uc, [-6.6, y * 0.9, 12.8], [-9.0, y, 9.4], 1.6, 2.4, 1.5, 2.0, BODY); } // gaskin and the stifle in front of it
    else { limb2(uc, [4.0, y, 13.4], [4.35, y, 6.7], 2.1, 3.1, 1.15, 1.5, BODY); limb2(uc, [4.4, y, 6.9], [4.35, y, 6.0], 1.3, 1.6, 1.3, 1.5, LEGD); } // forearm and the knee
    uc.flush(up.I, mat);
    const lo = part(knee, up.I), lc = collector(S);
    if (hind) { limb2(lc, [-10.0, y, 7.0], [-9.6, y, 1.9], 1.0, 1.5, 0.85, 1.0, LEGD); limb2(lc, [-9.6, y, 1.9], [-9.0, y, 0.9], 0.9, 1.0, 0.9, 1.0, LEGD); loft(lc, -8.8, y, [[0, 1.4, 2.0], [1.0, 1.15, 1.6]], HOOF); }
    else { limb2(lc, [4.35, y, 6.5], [4.15, y, 1.7], 1.0, 1.3, 0.85, 1.0, LEGD); limb2(lc, [4.15, y, 1.7], [4.6, y, 0.9], 0.9, 1.0, 0.9, 1.0, LEGD); loft(lc, 4.8, y, [[0, 1.4, 2.0], [1.0, 1.15, 1.6]], HOOF); }
    lc.flush(lo.I, mat);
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
