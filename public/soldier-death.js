// soldier-death.js - how a soldier dies: one short animation per kind of hit, played once, ending in a lying pose that stays.
// Looks only (the simulation never reads it). The game calls poseDeath(e, a, c, USC) every frame for every corpse AFTER its own plank rotation:
//   e = { g, pivot, man }  (pivot: THREE.Group holding man.group; man = buildUnit('sol', ...) with man.dyn = the limb groups)
//   a = seconds since the death (thrown bodies: seconds since landing, negative while flying)
//   c = the corpse record (by = what killed him, s = eight random numbers, fd = direction he falls to, w = weapon, tank / fx = thrown)
// Returns true when it has taken over the body (it has then set pivot.quaternion, position and scale itself), false to keep the plank.
// Everything is a pure function of (a, c): every value is set every frame, nothing accumulates, so a corpse re-created late looks the same.
//
// How: the pose is a vector of 31 numbers (see NAMES) that is read from sparse keyframes (monotone cubic, so no wobble between the keys).
// The body is turned about the pelvis (pitch, roll, yaw), the limbs are rotated at their joints, and finally the whole body is lowered or
// lifted so that its lowest point is exactly on the ground (a list of sample points per joint is transformed every frame): nothing sinks in,
// nothing floats (except the jump of the sniper's hit, which is added on top). The weapon leaves the hand, flies a short arc and lies beside him.
import * as THREE from 'three';

const HIPZ = 8.4; // hip height in field units (model-soldier.js)
const FLY = 0.7; // seconds in the air after a grenade (render3d.js FLY): the tumble starts that long before the landing
const sm = (x) => { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
const wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x));

// ---- the pose vector ----
// yf   yaw as a share of the way to his final heading (0 = as built, 1 = lying the way he falls), sp extra spin that comes and goes (rad)
// pitch / roll   the body leans forward / to his right about the pelvis (rad); px, pz the pelvis moves forward / right (field units); hop lifts the whole body (field units)
// cb chest bends forward, ct twists, cs leans to his right;  hn head nods forward, ht turns, hs tilts to his right
// legs l* / r*: hf thigh swings forward, ha outward, ht twisted outward (about the vertical, see below), k knee bends (backwards), f foot (toe up +)
// arms l* / r*: sf arm swings forward (up), sa outward, st twisted outward, e elbow bends forward
const NAMES = ['yf', 'sp', 'pitch', 'roll', 'px', 'pz', 'hop', 'cb', 'ct', 'cs', 'hn', 'ht', 'hs',
  'lhf', 'lha', 'lht', 'lk', 'lf', 'rhf', 'rha', 'rht', 'rk', 'rf', 'lsf', 'lsa', 'lst', 'le', 'rsf', 'rsa', 'rst', 're'];
const N = NAMES.length, I = {};
NAMES.forEach((n, i) => { I[n] = i; });
const SWAP = (() => { // mirrored animation: left and right swap places
  const m = NAMES.map((_, i) => i);
  for (const [l, r] of [['lhf', 'rhf'], ['lha', 'rha'], ['lht', 'rht'], ['lk', 'rk'], ['lf', 'rf'], ['lsf', 'rsf'], ['lsa', 'rsa'], ['lst', 'rst'], ['le', 're']]) { m[I[l]] = I[r]; m[I[r]] = I[l]; }
  return m;
})();
const NEG = new Set(['sp', 'roll', 'pz', 'ct', 'cs', 'ht', 'hs'].map((n) => I[n])); // these change sign when mirrored

/** Value of a sparse track [[t, v], ...] at t: monotone cubic through the keys, flat at both ends (so it eases in and comes to rest). */
function pchip(k, t) {
  const n = k.length;
  if (n === 1 || t <= k[0][0]) return k[0][1];
  if (t >= k[n - 1][0]) return k[n - 1][1];
  let i = 0; while (k[i + 1][0] < t) i++;
  const h = k[i + 1][0] - k[i][0], u = (t - k[i][0]) / h;
  const sl = (j) => {
    if (j === 0 || j === n - 1) return 0;
    const d0 = (k[j][1] - k[j - 1][1]) / (k[j][0] - k[j - 1][0]), d1 = (k[j + 1][1] - k[j][1]) / (k[j + 1][0] - k[j][0]);
    return d0 * d1 <= 0 ? 0 : (2 * d0 * d1) / (d0 + d1);
  };
  const m0 = sl(i) * h, m1 = sl(i + 1) * h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * k[i][1] + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * k[i + 1][1] + (u3 - u2) * m1;
}

/** An animation from keys [[t, {name: value}], ...] (a value holds until the next key that names it; everything starts at 0 = standing). */
function anim(keys, o = {}) {
  const tr = NAMES.map(() => []);
  for (const [t, v] of keys) for (const k in v) tr[I[k]].push([t, v[k]]);
  for (const k of tr) { if (!k.length) k.push([0, 0]); else if (k[0][0] > 0) k.unshift([0, 0]); }
  const mt = tr.map((_, i) => tr[SWAP[i]].map(([t, v]) => [t, NEG.has(i) ? -v : v]));
  return { tr: [tr, mt], end: Math.max(...keys.map((k) => k[0])), ti: 0.9, tr0: 0.12, bn: 0.1, ...o };
}
const last = (A, mir, name) => { const k = A.tr[mir ? 1 : 0][I[name]]; return k[k.length - 1][1]; };

// ---- the animations ----
// Conventions used below: pitch + = forward, roll + = onto his right side; a thigh that hangs absolutely vertical has hf = pitch (the legs
// turn with the pelvis), a shin lies back when hf - k - pitch is about -1.6. When lying face down or on the back the ground plane is the
// body's y-z plane: arms and legs only touch it when their forward swing (hf, sf) is 0 or pi and they spread with ha / sa.

// bullets (a): the knees buckle, he drops to his knees, folds forward and falls on his face, one arm under the body
const KNEEL = anim([
  [0.14, { yf: 0.25, cb: -0.1, hn: -0.4, lsf: 0.5, rsf: 0.45, le: 0.9, re: 0.8, lhf: 0.12, lk: 0.25, rhf: 0.1, rk: 0.2 }],
  [0.32, { yf: 0.8, pitch: 0.12, cb: 0.3, hn: 0.25, lhf: 0.7, lk: 1.1, rhf: 0.55, rk: 0.9, lf: -0.25, rf: -0.15, lsf: 0.3, lsa: 0.35, rsf: 0.3, rsa: 0.35, le: 0.5, re: 0.5, px: 0.4 }],
  [0.55, { yf: 1, pitch: 0.32, cb: 0.7, hn: 0.35, lhf: 0.35, lk: 1.7, lf: -1.25, rhf: 0.3, rk: 1.55, rf: -1.15, px: 1.8, lsf: 0.25, rsf: 0.15, le: 0.35, re: 0.4 }],
  [0.86, { pitch: 0.85, cb: 0.5, hn: 0, lhf: 0.75, lk: 1.3, lf: -1.1, rhf: 0.65, rk: 1.2, rf: -1.0, px: 3.4, lsf: 1.4, lsa: 0.3, le: 0.3, rsf: 0.7, re: 1.5 }],
  [1.15, { pitch: 1.45, cb: 0.1, hn: -0.1, lhf: 0.1, lk: 0.2, lf: -0.2, rhf: -0.1, rk: 0.4, rf: -0.3, px: 4.5, lsf: 2.9, lsa: 0.5, le: 0, rsf: 0.3, rsa: 0.05, re: 0.8 }],
  [1.7, { pitch: 1.5, cb: 0.05, hn: 0.05, ht: 1.1, hs: 0.3, lhf: 0.05, lk: 0.1, rhf: -0.05, rk: 0.45, lsf: 3.0, lsa: 0.7, rsf: 0.3, re: 0.75 }],
], { ti: 1.15 });

// bullets (b): the hit spins him a quarter turn, he falls on his side, legs scissored
const SPIN = anim([
  [0.12, { sp: 0.35, ct: -0.35, cb: -0.1, hn: -0.3, lsf: 0.9, rsf: 0.5, le: 0.9, re: 0.7, lhf: 0.15, lk: 0.2 }],
  [0.35, { yf: 0.5, sp: 0.85, roll: 0.25, pitch: 0.12, cb: 0.2, ct: -0.5, lhf: 0.5, lk: 0.8, rhf: -0.4, rk: 0.5, lsf: 1.6, lsa: 0.5, rsf: 0.8, le: 0.5, re: 0.6, px: -1 }],
  [0.7, { yf: 1, sp: 0.3, roll: 1.2, pitch: 0.1, cb: 0.3, ct: 0, lhf: 1.0, lk: 0.9, rhf: -0.6, rk: 0.4, lsf: 1.1, lsa: 0.2, rsf: 1.6, le: 0.8, re: 0.9, hn: 0.15 }],
  [1.0, { sp: 0, roll: 1.52, pitch: 0, cb: 0.3, lhf: 0.9, lk: 1.0, rhf: -0.7, rk: 0.5, lsf: 1.0, lsa: -0.45, le: 0.8, rsf: 2.3, rsa: 0.2, re: 0.9, hs: 0.2, ht: -0.2 }],
  [1.6, { lhf: 0.95, lk: 1.1, rhf: -0.8, rk: 0.55, lsf: 0.9, le: 0.9, hs: 0.35 }],
], { ti: 1.0 });

// bullets (c): he falls backwards, arms thrown up, lands flat, one knee up that slowly sinks
const BACK = anim([
  [0.12, { cb: -0.2, hn: -0.5, lsf: 1.6, rsf: 1.3, lsa: 0.4, rsa: 0.4, le: 0.5, re: 0.5 }],
  [0.3, { yf: 0.7, pitch: -0.25, cb: -0.2, hn: -0.45, lhf: -0.25, rhf: -0.25, px: -0.8, lsf: 2.5, lsa: 0.7, rsf: 2.2, rsa: 0.6, le: 0.4, re: 0.4 }],
  [0.55, { yf: 1, pitch: -0.8, cb: -0.1, hn: -0.2, lhf: -0.2, lk: 0.5, rhf: -0.15, rk: 0.3, px: -2.4, lsf: 2.2, lsa: 0.9, rsf: 2.0, rsa: 0.8, le: 0.2, re: 0.3 }],
  [0.85, { pitch: -1.5, cb: 0.35, hn: -0.3, lhf: 0.05, lk: 0.1, rhf: 0.9, rk: 1.4, lf: -0.1, rf: 0.0, px: -4.2, lsf: 0.3, lsa: 1.1, rsf: 0.2, rsa: 0.9, le: 0.1, re: 0.1 }],
  [1.3, { lsf: -0.3, rsf: -0.3 }],
  [2.6, { rhf: 0.3, rk: 0.9, rha: 0.55, lsa: 1.25, rsa: 1.0, ht: 0.35, hs: 0.2 }],
], { ti: 0.85 });

// sniper bullet (1): the head snaps back, he is knocked off his feet backwards (the hips hop), lands flat, arms spread
const SNP1 = anim([
  [0.07, { hn: -0.9, cb: -0.25, lsf: 0.6, rsf: 0.5, le: 0.8, re: 0.8 }],
  [0.2, { yf: 0.5, pitch: -0.3, px: -2.5, hop: 2.4, cb: -0.3, hn: -0.7, lhf: -0.15, lk: 0.3, rhf: -0.3, rk: 0.4, lsf: 1.5, lsa: 0.7, rsf: 1.4, rsa: 0.7, le: 0.3, re: 0.3 }],
  [0.42, { yf: 1, pitch: -0.85, px: -6, hop: 3.3, cb: -0.15, hn: -0.4, lhf: 0.1, lk: 0.15, rhf: 0, rk: 0.1, lsf: 2.2, lsa: 1.0, rsf: 2.1, rsa: 1.0, le: 0.2, re: 0.2 }],
  [0.65, { pitch: -1.35, px: -9, hop: 0.8, cb: 0, hn: -0.1, lhf: 0, lk: 0.05, rhf: 0, rk: 0.05, lsf: 0.6, lsa: 1.2, rsf: 0.5, rsa: 1.2 }],
  [0.9, { pitch: -1.52, px: -10.5, hop: 0, cb: 0.35, hn: -0.6, lha: 0.3, rha: 0.35, lsf: -0.3, rsf: -0.3, lsa: 1.35, rsa: 1.25, ht: 0.25 }],
], { ti: 0.65, bn: 0.15 });

// sniper bullet (2): the same knock-back, but he turns in the air and lands on his back with one arm over the chest
const SNP2 = anim([
  [0.07, { hn: -0.8, cb: -0.2, sp: 0.2, ct: -0.3, lsf: 0.6, rsf: 0.5, le: 0.8, re: 0.8 }],
  [0.2, { yf: 0.5, sp: 0.5, pitch: -0.3, px: -2.5, hop: 2.2, cb: -0.25, hn: -0.6, lhf: -0.1, lk: 0.3, rhf: -0.3, rk: 0.4, lsf: 1.6, lsa: 0.6, rsf: 1.2, rsa: 0.5, le: 0.5, re: 0.5 }],
  [0.42, { yf: 1, sp: 0.15, pitch: -0.85, px: -6, hop: 3.0, cb: -0.1, hn: -0.35, lhf: 0.1, lk: 0.1, rhf: 0.2, rk: 0.3, lsf: 2.4, lsa: 1.1, rsf: 1.0, rsa: 0.4, le: 0.2, re: 0.8 }],
  [0.68, { sp: 0, pitch: -1.35, px: -9, hop: 0.6, cb: 0, lhf: 0, lk: 0.05, rhf: 0.15, rk: 0.1, lsf: 0.5, lsa: 1.3, rsf: 0.3, rsa: 0.5, re: 0.6 }],
  [0.95, { pitch: -1.52, px: -10.5, hop: 0, cb: 0.35, hn: -0.6, lha: 0.2, rha: 0.1, rhf: 0.0, rk: 0.0, rsf: -0.3, lsf: -0.3, re: 0.2, rsa: 0.5, hs: -0.3, ht: -0.3 }],
], { ti: 0.68, bn: 0.15 });

// beheaded by the Guerilla Biker (by = 'bik'): the body stands for a moment with the arms thrown up, the knees give way, he sinks and falls forward
// (the head itself flies off at BH_CUT, see headStep)
const BEHEAD = anim([
  [0.1, { cb: -0.12, lsf: 1.0, rsf: 0.9, lsa: 0.35, rsa: 0.35, le: 0.8, re: 0.8, lhf: 0.1, rhf: -0.1 }],
  [0.4, { yf: 0.5, pitch: 0.06, cb: 0.05, px: 0.6, lhf: 0.25, lk: 0.55, rhf: 0.1, rk: 0.45, lsf: 1.9, lsa: 0.6, rsf: 1.7, rsa: 0.55, le: 0.35, re: 0.4 }],
  [0.75, { yf: 1, pitch: 0.3, cb: 0.45, px: 1.6, lhf: 0.45, lk: 1.55, lf: -1.2, rhf: 0.4, rk: 1.45, rf: -1.1, lsf: 1.1, lsa: 0.4, rsf: 0.9, rsa: 0.4, le: 0.9, re: 0.9 }],
  [1.1, { pitch: 0.9, cb: 0.4, px: 3.2, lhf: 0.7, lk: 1.3, lf: -1.1, rhf: 0.6, rk: 1.2, rf: -1.0, lsf: 1.6, lsa: 0.35, rsf: 0.9, le: 0.4, re: 1.1 }],
  [1.45, { pitch: 1.45, cb: 0.1, px: 4.5, lhf: 0.1, lk: 0.2, lf: -0.2, rhf: -0.1, rk: 0.4, rf: -0.3, lsf: 2.9, lsa: 0.5, rsf: 0.3, rsa: 0.05, re: 0.8 }],
  [2.0, { pitch: 1.5, cb: 0.05, lsf: 3.0, lsa: 0.7, rsf: 0.3, re: 0.75, rk: 0.45 }],
], { ti: 1.45, tr0: 0.45 });
const BH_CUT = 0.03, BH_FLY = 0.62;

// burning: he staggers two or three steps, both arms flailing above the head, drops to his knees and falls forward, curling slightly
const stagger = (P, t, s) => {
  const env = sm(t / 0.12) * (1 - sm((t - 0.95) / 0.3)), w = 15 + 4 * s[3]; // step rate (rad/s): two to three steps
  const ph = (i, f) => Math.sin(t * f + s[i] * 6.283);
  P[I.lhf] += 0.62 * Math.sin(t * w) * env; P[I.rhf] -= 0.62 * Math.sin(t * w) * env;
  P[I.lk] += 0.55 * (0.5 + 0.5 * Math.sin(t * w - 1.2)) * env; P[I.rk] += 0.55 * (0.5 + 0.5 * Math.sin(t * w + 1.94)) * env;
  P[I.lsf] += 0.45 * ph(4, 21) * env + 0.25 * ph(5, 34) * env; P[I.rsf] += 0.45 * ph(6, 19) * env + 0.25 * ph(7, 31) * env;
  P[I.lsa] += 0.35 * ph(5, 17) * env; P[I.rsa] += 0.35 * ph(6, 23) * env;
  P[I.le] += 0.4 * ph(7, 27) * env; P[I.re] += 0.4 * ph(4, 25) * env;
  P[I.roll] += 0.09 * Math.sin(t * w * 0.5) * env; P[I.hs] += 0.3 * ph(6, 13) * env; P[I.ht] += 0.35 * ph(5, 11) * env;
};
const FLM1 = anim([
  [0.15, { yf: 0.3, px: 1.2, pitch: 0.1, cb: -0.1, hn: -0.35, lsf: 2.5, lsa: 0.5, rsf: 2.4, rsa: 0.5, le: 0.5, re: 0.5 }],
  [0.6, { yf: 1, px: 5, pitch: 0.12, cb: 0.1, hn: -0.2, lsf: 2.6, lsa: 0.6, rsf: 2.5, rsa: 0.6 }],
  [0.98, { px: 8, pitch: 0.2, cb: 0.2, lsf: 2.4, rsf: 2.3 }],
  [1.25, { px: 9, pitch: 0.35, cb: 0.55, hn: 0.2, lhf: 0.5, lk: 1.7, lf: -1.25, rhf: 0.35, rk: 1.55, rf: -1.15, lsf: 1.2, rsf: 1.1, lsa: 0.5, rsa: 0.5, le: 0.8, re: 0.8 }],
  [1.65, { px: 11, pitch: 1.45, cb: 0.4, hn: 0.15, lhf: 0.8, lk: 1.6, lf: -0.5, rhf: 0.6, rk: 1.5, rf: -0.5, lsf: 0.5, rsf: 0.4, lsa: 0.2, rsa: 0.3, le: 1.6, re: 1.5 }],
  [2.4, { cb: 0.6, hn: 0.3, ht: 0.9, hs: 0.3, lhf: 0.95, lk: 1.75, rhf: 0.75, rk: 1.65, lsf: 0.4, le: 1.8, re: 1.7 }],
], { ti: 1.65, proc: stagger, bn: 0.08 });
// burning (2): he spins as he staggers, drops and rolls onto his side, curled up
const FLM2 = anim([
  [0.15, { yf: 0.3, sp: 0.5, px: 1.2, pitch: 0.1, cb: -0.1, hn: -0.35, lsf: 2.5, lsa: 0.5, rsf: 2.4, rsa: 0.5, le: 0.5, re: 0.5 }],
  [0.6, { yf: 0.6, sp: 1.5, px: 4, pitch: 0.12, cb: 0.1, hn: -0.2, lsf: 2.6, lsa: 0.6, rsf: 2.5, rsa: 0.6 }],
  [0.98, { yf: 1, sp: 2.4, px: 6, pitch: 0.2, cb: 0.2, lsf: 2.4, rsf: 2.3 }],
  [1.3, { sp: 0.6, px: 7, pitch: 0.35, roll: 0.3, cb: 0.55, hn: 0.2, lhf: 0.5, lk: 1.7, lf: -1.25, rhf: 0.35, rk: 1.55, rf: -1.15, lsf: 1.2, rsf: 1.1, lsa: 0.5, rsa: 0.5, le: 0.8, re: 0.8 }],
  [1.75, { sp: 0, pitch: 0.2, roll: 1.5, cb: 0.7, hn: 0.3, lhf: 1.4, lk: 1.9, rhf: 0.9, rk: 1.8, lf: -0.3, rf: -0.3, lsf: 1.0, rsf: 1.6, lsa: 0.1, rsa: 0.1, le: 1.7, re: 1.7, hs: 0.3 }],
  [2.4, { cb: 0.85, hn: 0.45, lhf: 1.5, rhf: 1.0, lsf: 1.1, rsf: 1.7, le: 1.85, re: 1.85 }],
], { ti: 1.75, proc: stagger, bn: 0.08 });

// a blast that did not throw him far: he is knocked back with his arms flung out
const BLAST = anim([
  [0.1, { cb: -0.25, hn: -0.5, lsf: 1.4, rsf: 1.2, lsa: 0.5, rsa: 0.5, le: 0.5, re: 0.5, lhf: 0.3, rhf: 0.2 }],
  [0.35, { yf: 0.8, pitch: -0.4, hop: 3, px: -3, cb: -0.2, hn: -0.4, lhf: 0.5, lk: 0.5, rhf: 0.6, rk: 0.6, lsf: 2.4, lsa: 1.0, rsf: 2.3, rsa: 1.0, le: 0.3, re: 0.3 }],
  [0.65, { yf: 1, pitch: -1.2, hop: 1.5, px: -6, cb: 0, hn: -0.1, lhf: 0.2, lk: 0.2, rhf: 0.2, rk: 0.2, lsf: 0.8, lsa: 1.2, rsf: 0.7, rsa: 1.2 }],
  [0.95, { pitch: -1.52, hop: 0, px: -8, cb: 0.35, hn: -0.6, lsf: -0.3, rsf: -0.3, lsa: 1.3, rsa: 1.2, lha: 0.35, rha: 0.3, ht: -0.3 }],
], { ti: 0.95, bn: 0.12 });

// ---- thrown bodies after the landing: a limp rest pose that lies flat ----
// Limbs lie in the ground plane (body y-z plane when on the back or face down), the elbows and knees bend in that plane (twisted limbs).
const rs = (s, i) => (s && s[i % s.length] !== undefined ? s[i % s.length] : 0.5);
/** The limbs of a man flung through the air (a = seconds since landing, negative in the air): arms up and out, legs trailing, all loose. */
function tumble(P, a, s) {
  const w = (i, f, o = 0) => Math.sin(a * f + rs(s, i) * 6.283 + o);
  P[I.lsf] = 2.2 + 0.9 * w(0, 17); P[I.rsf] = 2.0 + 0.9 * w(1, 13, 1); P[I.lsa] = 0.7 + 0.4 * w(2, 11); P[I.rsa] = 0.7 + 0.4 * w(3, 15, 2);
  P[I.le] = 0.55 + 0.4 * w(4, 19); P[I.re] = 0.55 + 0.4 * w(5, 14, 1);
  P[I.lhf] = 0.5 + 0.7 * w(6, 15); P[I.rhf] = -0.2 + 0.7 * w(7, 12, 3); P[I.lk] = 0.6 + 0.45 * w(1, 16); P[I.rk] = 0.5 + 0.45 * w(2, 13, 2);
  P[I.lf] = -0.2; P[I.rf] = -0.2; P[I.cb] = 0.2 + 0.1 * w(3, 9); P[I.hn] = 0.05 + 0.3 * w(4, 10); P[I.hs] = 0.2 * w(5, 8);
}
/** What flail() in render3d.js leaves at rest (the limbs of a man thrown by a tank shell, once he has stopped). */
function flailRest(P) {
  P[I.lhf] = 0.135; P[I.rhf] = -0.099; P[I.lk] = 0.09; P[I.rk] = 0.09; P[I.lf] = -0.5; P[I.rf] = -0.5;
}
/** The rest pose (target values) of a thrown man, from his own numbers: back = face up, otherwise face down. Three kinds each. */
function restP(P, s, back) {
  const r = (i) => rs(s, i), sg = r(0) < 0.5 ? 1 : -1, kind = Math.min(2, Math.floor(r(4) * 3));
  P[I.yf] = 1; P[I.pitch] = back ? -1.52 : 1.52; P[I.roll] = 0;
  P[I.ht] = sg * (0.2 + 0.9 * r(3)); P[I.hs] = sg * 0.25 * r(4); P[I.hn] = back ? -0.6 : 0.05;
  P[I.cb] = back ? 0.35 : 0.03; P[I.cs] = 0;
  // legs: apart, a little turned out
  P[I.lha] = 0.18 + 0.3 * r(1); P[I.rha] = 0.15 + 0.35 * r(2); P[I.lht] = 0.25 + 0.4 * r(5); P[I.rht] = 0.2 + 0.4 * r(6);
  P[I.lf] = back ? -0.1 : 0.0; P[I.rf] = back ? -0.1 : 0.0;
  // arms along the ground (their elbows bend in the ground plane: the upper arms are twisted by 1.3)
  if (back) { P[I.lsf] = -0.3; P[I.rsf] = -0.3; }
  P[I.lsa] = 0.5 + 0.8 * r(1); P[I.rsa] = 0.4 + 0.9 * r(2); P[I.lst] = -1.3; P[I.rst] = -1.3; P[I.le] = 0.3 + 0.5 * r(5); P[I.re] = 0.3 + 0.5 * r(6);
  if (!back) { // face down: one arm above the head along the ground
    P[I.lsf] = sg > 0 ? 3.0 : 0; P[I.rsf] = sg > 0 ? 0 : 3.0;
    P[I.lsa] = 0.35 + 0.7 * r(1); P[I.rsa] = 0.35 + 0.7 * r(2); P[I.le] = 0.2 + 0.4 * r(5); P[I.re] = 0.2 + 0.4 * r(6);
  }
  if (kind === 1) { // one leg pulled up sideways (frog), the knee bends in the ground plane (thigh twisted by 1.5)
    const L = sg > 0 ? I.rhf : I.lhf; P[L + 1] = 0.7; P[L + 2] = 1.5; P[L + 3] = 1.2;
  } else if (kind === 2) { // both arms above the head
    P[I.lsf] = 3.0; P[I.rsf] = 3.0; P[I.lsa] = 0.35 + 0.4 * r(1); P[I.rsa] = 0.35 + 0.4 * r(2); P[I.le] = 0.2; P[I.re] = 0.2;
  }
}

const BULLETS = new Set(['ak', 'uzi', 'mg', 'mgx', 'mini', 'tec', '']);

// ---- scratch objects ----
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const _q = new THREE.Quaternion(), _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _qc = new THREE.Quaternion(), _qd = new THREE.Quaternion();
const _e = new THREE.Euler(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _s = new THREE.Vector3();

/** Sets the rotation of a joint from three angles; w < 1 blends from the pose the model was built in (his carrying pose). */
function put(o, init, w, x, y, z, order) {
  _e.set(x, y, z, order || 'XYZ'); _q.setFromEuler(_e);
  if (init && w < 1) o.quaternion.copy(init).slerp(_q, w); else o.quaternion.copy(_q);
}

/** All joints from the pose vector P. */
function joints(d, D, P, w, wa = w) {
  const q = D.q0;
  for (let i = 0; i < 2; i++) {
    const l = d.legs[i], sd = l.side, o = sd < 0 ? I.lhf : I.rhf;
    put(l.hip, q.get(l.hip), w, -sd * P[o + 1], -sd * P[o + 2], P[o]);
    put(l.knee, q.get(l.knee), w, 0, 0, -P[o + 3]);
    put(l.foot, q.get(l.foot), w, 0, 0, P[o + 4]);
  }
  for (const a of d.arms) {
    const o = a.side < 0 ? I.lsf : I.rsf;
    put(a.s, q.get(a.s), wa, -a.side * P[o + 1], -a.side * P[o + 2], P[o]);
    put(a.e, q.get(a.e), wa, 0, 0, P[o + 3]);
  }
  put(d.up, q.get(d.up), w, P[I.cs], P[I.ct], -P[I.cb], 'YZX');
  put(d.hd, q.get(d.hd), w, P[I.hs], P[I.ht], -P[I.hn], 'YZX');
  d.pel.quaternion.identity(); d.pel.position.set(0, HIPZ * d.S, 0);
  if (d.ag) d.ag.rotation.set(0, 0, 0);
  if (d.la) d.la.rotation.set(0, 0, 0);
}

/** Points on the body that must not go below the ground: [joint group's inner group, point in field units (x forward, y right, z up), radius, name]. */
function mkSamples(d) {
  const S = d.S, out = [];
  const add = (g, x, y, z, r, n) => out.push({ o: g.children[0], p: new THREE.Vector3(x * S, z * S, y * S), r: r * S, n });
  for (const s of [-1, 1]) { add(d.pel, 1.4, s * 1.7, 8.6, 1.2, 'pelF'); add(d.pel, -1.5, s * 1.5, 8.6, 1.2, 'pelB'); add(d.up, 2.6, s * 2.2, 12.6, 1.0, 'chest'); add(d.up, -3.9, s * 1.5, 11.6, 0.7, 'pack'); }
  add(d.up, -3.9, 0, 14.3, 0.7, 'packTop'); add(d.up, 0.5, 0, 14.6, 1.0, 'neck');
  add(d.hd, 0.3, 0, 16.6, 2.5, 'head'); add(d.hd, 1.6, 0, 17.6, 1.2, 'helmet'); add(d.hd, -1.6, 0, 17.0, 1.3, 'helmetB');
  for (const l of d.legs) {
    const y = l.side * 1.08, n = l.side < 0 ? 'L' : 'R';
    add(l.hip, 0, y, 6.0, 1.6, 'thigh' + n); add(l.knee, 1.0, y, 4.3, 1.5, 'knee' + n); add(l.knee, -0.2, y, 2.8, 1.2, 'calf' + n);
    add(l.foot, 1.9, y, 0.7, 0.9, 'toe' + n); add(l.foot, -0.9, y, 0.9, 0.9, 'heel' + n);
  }
  for (const a of d.arms) {
    const y = a.side * 2.45, n = a.side < 0 ? 'L' : 'R';
    add(a.s, 0, y, 12.6, 1.1, 'upperArm' + n); add(a.s, 0, a.side * 3.0, 14.3, 1.1, 'shoulder' + n);
    add(a.e, -0.5, y, 10.9, 1.0, 'elbow' + n); add(a.e, 0, y, 9.2, 1.0, 'foreArm' + n); add(a.e, 0.1, y, 7.3, 1.1, 'hand' + n);
  }
  return out;
}

/** Matrices of everything below the pivot, as if the pivot's parent were the identity (so heights are heights above the corpse's ground point). */
function refresh(e) {
  const p = e.pivot; p.updateMatrix(); p.matrixWorld.copy(p.matrix);
  for (const ch of p.children) ch.updateMatrixWorld(true);
}
function lowest(D, k) {
  let m = Infinity;
  for (const s of D.samples) { _v.copy(s.p).applyMatrix4(s.o.matrixWorld); const y = _v.y - s.r * k; if (y < m) m = y; }
  return m;
}

/** The yaw that lays him down with his head towards fd, once he is tilted the way the animation ends. */
function psiFor(fd, pitch, roll) {
  _qb.setFromAxisAngle(Z, -pitch); _qc.setFromAxisAngle(X, roll); _qb.multiply(_qc);
  _v.set(0, 1, 0).applyQuaternion(_qb);
  return wrap(Math.atan2(_v.z, _v.x) - fd);
}

// ---- per corpse state (kept on e, rebuilt from c whenever needed) ----
function initD(e, d, c) {
  const s = c.s && c.s.length ? c.s : [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5], by = c.by || '', tank = !!c.tank || !!c.nuke, // a body flung by the atom bomb flails like one hit by a tank shell (render3d.js)
  thrown = tank || c.fx !== undefined;
  const beh = by === 'bik' && !thrown;
  const D = { beh, d, s, thrown, tank, samples: mkSamples(d), q0: new Map(), wg: d.wg || null, wgS: 'body', mir: rs(s, 1) >= 0.5 ? 1 : 0, ts: 0.92 + 0.16 * rs(s, 2) };
  const keep = [d.up, d.hd, ...d.legs.flatMap((l) => [l.hip, l.knee, l.foot]), ...d.arms.flatMap((a) => [a.s, a.e])];
  for (const o of keep) D.q0.set(o, o.quaternion.clone());
  if (D.wg) { D.wp0 = D.wg.position.clone(); D.wq0 = D.wg.quaternion.clone(); D.ws0 = D.wg.scale.clone(); D.wpar = D.wg.parent; D.wdur = 0.4; }
  if (thrown) { // the end of the plank's flight tells whether he lands face up or face down: his chest direction against the vertical
    _qa.setFromAxisAngle(_v.set(0, 1, 0).cross(_v2.set(Math.cos(c.fd), 0, Math.sin(c.fd))).normalize(), (tank ? 4 * Math.PI + 0.97 * Math.PI / 2 : 0.97 * (2 * Math.PI + Math.PI / 2)));
    const n = _v3.set(1, 0, 0).applyQuaternion(_qa); D.back = n.y > 0;
    D.A = null; D.psi = psiFor(c.fd, D.back ? -1.52 : 1.52, 0); D.tr = 0.12;
  } else {
    D.A = beh ? BEHEAD : by === 'snp' ? (s[0] < 0.5 ? SNP1 : SNP2) : by === 'flame' ? (s[0] < 0.5 ? FLM1 : FLM2) : BULLETS.has(by) ? (s[0] < 0.34 ? KNEEL : s[0] < 0.67 ? SPIN : BACK) : (s[0] < 0.5 ? BLAST : SPIN);
    D.psi = psiFor(c.fd, last(D.A, D.mir, 'pitch'), last(D.mir ? D.A : D.A, D.mir, 'roll'));
    D.tr = D.A.tr0 + 0.08 * rs(s, 3);
  }
  if (beh) { // the red stump of the neck, shown from the cut on
    const S = d.S, m = new THREE.Mesh(new THREE.CylinderGeometry(1.0 * S, 1.2 * S, 0.8 * S, 10), new THREE.MeshLambertMaterial({ color: 0x8a0f0f, emissive: 0x2a0000 }));
    m.position.set(0.5 * S, 14.35 * S, 0); m.visible = false; d.up.children[0].add(m); D.stump = m;
  }
  D.wgPre = thrown && !tank ? 'hand' : 'body';
  return D;
}

/** The pose vector at time t (animation time, already scaled) into P. */
function evalP(D, a, P) {
  P.fill(0);
  if (D.thrown) {
    const Q0 = new Float64Array(N), Q1 = new Float64Array(N);
    if (D.tank) flailRest(Q0); else tumble(Q0, 0, D.s);
    restP(Q1, D.s, D.back);
    const u = sm(a / 0.5);
    for (let i = 0; i < N; i++) P[i] = Q0[i] + (Q1[i] - Q0[i]) * u;
    P[I.yf] = 1;
    const b = Math.max(0, a), dec = Math.exp(-b * 7), osc = Math.sin(b * 22);
    P[I.hop] += 1.3 * dec * Math.abs(Math.sin(b * 13)); P[I.cb] += 0.12 * dec * osc; P[I.hn] -= 0.2 * dec * osc;
    for (const n of ['lsf', 'rsf', 'lhf', 'rhf']) P[I[n]] += 0.1 * dec * Math.sin(b * 17 + I[n]);
    return;
  }
  const A = D.A, tr = A.tr[D.mir], t = a / D.ts;
  for (let i = 0; i < N; i++) P[i] = pchip(tr[i], t);
  if (A.proc) A.proc(P, t, D.s);
  const b = t - A.ti;
  if (b > 0) { // the impact: the chest and the head bounce, the whole body hops a little
    const dec = Math.exp(-b * 6.5), osc = Math.sin(b * 24);
    P[I.cb] -= A.bn * dec * osc; P[I.hn] += 1.4 * A.bn * dec * osc; P[I.hop] += 0.9 * dec * Math.max(0, Math.sin(b * 17));
    P[I.lsf] += 0.35 * A.bn * dec * Math.sin(b * 21); P[I.rsf] += 0.35 * A.bn * dec * Math.sin(b * 21 + 1);
  }
  // the head lags behind the body's movement
  const m = a - 0.09;
  const lag = (tt) => pchip(tr[I.pitch], tt / D.ts) + pchip(tr[I.cb], tt / D.ts);
  P[I.hn] += 0.55 * (lag(Math.max(0, m)) - lag(a));
  P[I.hs] += 0.5 * (pchip(tr[I.roll], Math.max(0, m) / D.ts) - pchip(tr[I.roll], t));
}

const P1 = new Float64Array(N);
/** Sets joints, body orientation and position for time a (animation / landing time). */
function evalPose(e, D, c, a, USC, qPlank) {
  const d = D.d, P = P1;
  evalP(D, a, P);
  const w = D.thrown ? (D.tank ? 1 : sm((a + FLY) / 0.12)) : sm(a / 0.2);
  joints(d, D, P, w, D.tank ? sm(a / 0.3) : w); // after a tank shell only the arms start from the carrying pose (the game's flail has moved everything else)
  const dS = d.S * USC, pv = e.pivot;
  e.man.group.position.set(0, 0, 0);
  // orientation: yaw (towards his final heading, plus the spin of the hit), then pitch and roll about the pelvis
  const yaw = D.psi * P[I.yf] + P[I.sp];
  _qa.setFromAxisAngle(Y, yaw); _qb.setFromAxisAngle(Z, -P[I.pitch]); _qc.setFromAxisAngle(X, P[I.roll]);
  _qd.copy(_qa).multiply(_qb).multiply(_qc);
  const wq = D.thrown ? sm(a / 0.45) : 1;
  const hip = _v2.set(0, HIPZ * dS, 0).applyQuaternion(_qd);
  const c0 = Math.cos(yaw), s0 = Math.sin(yaw);
  pv.position.set((P[I.px] * c0 + P[I.pz] * s0) * dS - hip.x, 0, (-P[I.px] * s0 + P[I.pz] * c0) * dS - hip.z);
  if (D.thrown) { pv.position.x *= wq; pv.position.z *= wq; pv.quaternion.copy(qPlank).slerp(_qd, wq); } else pv.quaternion.copy(_qd);
  pv.scale.set(1, 1, 1);
  // lowest point on the ground
  refresh(e);
  let y = -lowest(D, USC);
  if (D.thrown) y = Math.max(wq * y, y);
  pv.position.y = y + P[I.hop] * dS;
  refresh(e);
}

// ---- the weapon: in his hands (flying: on the forearm), released, flies an arc and lies beside him ----
function setWg(e, D, st) {
  const wg = D.wg;
  if (!wg || D.wgS === st) return;
  if (wg.parent) wg.parent.remove(wg);
  if (st === 'body') { D.wpar.add(wg); wg.position.copy(D.wp0); wg.quaternion.copy(D.wq0); wg.scale.copy(D.ws0); }
  else if (st === 'hand') { // fixed to the right forearm, the muzzle pointing forward-down along it
    const a = D.d.arms.find((x) => x.side > 0), S = D.d.S;
    a.e.children[0].add(wg); wg.position.set(0.1 * S, 7.3 * S, 2.45 * S); wg.quaternion.setFromAxisAngle(Z, -1.0); wg.scale.copy(D.ws0);
  } else e.g.add(wg);
  D.wgS = st;
}
function gunBox(D) {
  if (D.box) return D.box;
  const b = new THREE.Box3(); D.wg.traverse((o) => { if (o.isMesh) { o.geometry.computeBoundingBox(); b.union(o.geometry.boundingBox); } });
  const pts = []; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) pts.push(new THREE.Vector3(x, y, z));
  return (D.box = pts);
}
/** Where the released weapon starts (its place at the moment of release) and where it comes to rest beside the body. */
function calcWeapon(e, D, c, USC, qPlank) {
  const wg = D.wg, d = D.d;
  setWg(e, D, D.wgPre);
  evalPose(e, D, c, D.tr, USC, qPlank);
  D.W0 = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  wg.matrixWorld.decompose(D.W0.p, D.W0.q, _s);
  // the body at rest: where the pelvis is and which way the head points
  evalPose(e, D, c, 99, USC, qPlank);
  const pel = _v3.setFromMatrixPosition(d.pel.matrixWorld).clone();
  const hd = _v.set(0, 1, 0).applyQuaternion(e.pivot.quaternion); hd.y = 0; if (hd.lengthSq() < 1e-6) hd.set(1, 0, 0); hd.normalize();
  const side = rs(D.s, 3) < 0.5 ? 1 : -1, lat = _v2.set(-hd.z, 0, hd.x).multiplyScalar(side);
  const dS = d.S * USC;
  const p = pel.clone().addScaledVector(hd, (rs(D.s, 6) - 0.4) * 16 * dS).addScaledVector(lat, 12 * dS);
  const ang = Math.atan2(hd.z, hd.x) + (rs(D.s, 5) - 0.5) * 1.2; // roughly along the body
  const q = new THREE.Quaternion().setFromAxisAngle(Y, -ang).multiply(new THREE.Quaternion().setFromAxisAngle(X, side * (1.45 + 0.2 * rs(D.s, 7))));
  // lift it onto the ground
  wg.position.copy(p); wg.quaternion.copy(q); wg.scale.copy(D.ws0).multiplyScalar(USC);
  wg.updateMatrix(); wg.matrixWorld.copy(wg.matrix); wg.children[0].updateMatrixWorld(true);
  let m = Infinity; for (const pt of gunBox(D)) { _v.copy(pt).applyMatrix4(wg.children[0].matrixWorld); if (_v.y < m) m = _v.y; }
  p.y -= m - 0.002;
  D.Wf = { p, q };
}
function weaponStep(e, D, a, USC) {
  const wg = D.wg; if (!wg) return;
  if (a < D.tr) { setWg(e, D, D.wgPre); return; }
  setWg(e, D, 'free');
  const u = Math.min(1, (a - D.tr) / D.wdur), { W0, Wf } = D;
  wg.position.lerpVectors(W0.p, Wf.p, u); wg.position.y = W0.p.y + (Wf.p.y - W0.p.y) * u * u + 0.06 * Math.sin(Math.PI * u) * (1 - u);
  wg.quaternion.copy(W0.q).slerp(Wf.q, sm(u));
  if (u < 1) { _q.setFromAxisAngle(X, 5.5 * (1 - u) * (1 - u)); wg.quaternion.multiply(_q); }
  wg.scale.copy(D.ws0).multiplyScalar(USC);
}

// ---- the head: leaves the neck at BH_CUT, flies an arc away from the body, bounces and lies on its side ----
const headMin = (h) => { let m = Infinity; h.traverse((o) => { if (!o.isMesh) return; o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) { _v.set(x, y, z).applyMatrix4(o.matrixWorld); if (_v.y < m) m = _v.y; } }); return m; };
/** The middle of the head's boxes in the frame of h's parent (the head group's own origin is not at the head: it sits a head's height below the neck). */
const headCenter = (h) => { const lo = new THREE.Vector3(1e9, 1e9, 1e9), hi = new THREE.Vector3(-1e9, -1e9, -1e9); h.traverse((o) => { if (!o.isMesh) return; o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) { _v.set(x, y, z).applyMatrix4(o.matrixWorld); lo.min(_v); hi.max(_v); } }); return lo.add(hi).multiplyScalar(0.5); };
function calcHead(e, D, c, USC, qPlank) {
  const d = D.d, hd = d.hd;
  evalPose(e, D, c, BH_CUT, USC, qPlank);
  // the men are drawn as ONE skinned mesh whose bones are the part meshes (models3d.js skinify: the parts sit on the unseen layer 31). So the clone of the head parts
  // must be put on the normal layer to be seen, and the head in the body mesh cannot be hidden with `visible` (that only hides the unseen bone): it is shrunk to nothing
  const cl = hd.clone(true); cl.traverse((o) => { o.layers.set(0); if (o.isMesh) o.castShadow = o.receiveShadow = true; }); e.g.add(cl); D.hc = cl;
  D.H0 = { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3() };
  hd.matrixWorld.decompose(D.H0.p, D.H0.q, D.H0.s);
  const org = e.g.position.clone(); // the clone hangs on the corpse's group, which stands on its field spot: everything below is in the group's own frame (in the game the group is far from the origin, only the model viewer has it at 0)
  D.H0.p.sub(org);
  evalPose(e, D, c, 99, USC, qPlank);
  const pel = _v3.setFromMatrixPosition(d.pel.matrixWorld).clone().sub(org), dS = d.S * USC;
  const side = rs(D.s, 3) < 0.5 ? 1 : -1, dir = _v.set(Math.cos(c.fd), 0, Math.sin(c.fd)), lat = _v2.set(-dir.z, 0, dir.x).multiplyScalar(side);
  const p = pel.clone().addScaledVector(dir, (14 + 6 * rs(D.s, 6)) * dS).addScaledVector(lat, (13 + 6 * rs(D.s, 7)) * dS);
  const q = new THREE.Quaternion().setFromAxisAngle(Y, rs(D.s, 5) * 6.28).multiply(new THREE.Quaternion().setFromAxisAngle(X, side * (1.2 + 0.4 * rs(D.s, 4))));
  cl.position.set(0, 0, 0); cl.quaternion.identity(); cl.scale.copy(D.H0.s);
  cl.updateMatrix(); cl.matrixWorld.copy(cl.matrix); for (const ch of cl.children) ch.updateMatrixWorld(true);
  const ctr = headCenter(cl).applyQuaternion(q); // turned about its middle, the head lands where p is, not a head's height away from it
  cl.position.copy(p).sub(ctr); cl.quaternion.copy(q);
  cl.updateMatrix(); cl.matrixWorld.copy(cl.matrix); for (const ch of cl.children) ch.updateMatrixWorld(true);
  p.copy(cl.position);
  p.y -= headMin(cl) - 0.002; // lies on the ground
  D.Hf = { p, q, k: 0.3 * dS };
  D.Hh = 13 * dS;
}
function headStep(e, D, a) {
  const hd = D.d.hd, cl = D.hc;
  if (a < BH_CUT || !cl) { hd.scale.setScalar(1); if (cl) cl.visible = false; if (D.stump) D.stump.visible = false; return; }
  hd.scale.setScalar(1e-5); cl.visible = true; D.stump.visible = true;
  const u = Math.min(1, (a - BH_CUT) / BH_FLY), { H0, Hf } = D;
  cl.position.lerpVectors(H0.p, Hf.p, u); cl.position.y = H0.p.y + (Hf.p.y - H0.p.y) * u + 4 * D.Hh * u * (1 - u);
  cl.quaternion.copy(H0.q).slerp(Hf.q, sm(u)); if (u < 1) { _q.setFromAxisAngle(X, 9 * (1 - u) * (1 - u)); cl.quaternion.multiply(_q); }
  if (u >= 1) { const t = a - BH_CUT - BH_FLY; cl.position.y += Hf.k * Math.exp(-t * 7) * Math.abs(Math.sin(t * 13)); }
  cl.scale.copy(H0.s);
}

/** The game's hook. See the top of this file. */
export function poseDeath(e, a, c, USC) {
  const d = e.man && e.man.dyn;
  if (!d || !d.legs || !d.up || !d.hd) return false;
  const D = e._sd || (e._sd = initD(e, d, c));
  const qPlank = e.pivot.quaternion.clone();
  if (D.thrown && a < 0) { // in the air: the game moves and turns the body; he only goes limp (a man thrown by a tank shell is flailed by the game)
    if (D.tank) { setWg(e, D, 'body'); return false; }
    tumble(P1.fill(0), a, D.s); joints(d, D, P1, sm((a + FLY) / 0.12)); setWg(e, D, 'hand');
    return false;
  }
  if (D.wg && a >= D.tr && !D.W0) calcWeapon(e, D, c, USC, qPlank);
  if (D.beh && !D.H0) calcHead(e, D, c, USC, qPlank);
  evalPose(e, D, c, a, USC, qPlank);
  weaponStep(e, D, a, USC);
  if (D.beh) headStep(e, D, a);
  return true;
}

/** For the development page: the height above the ground of every sample point (field units), to check the contact. */
export function deathContacts(e, USC) {
  const D = e._sd; if (!D) return {};
  const out = {}; refresh(e);
  for (const s of D.samples) { _v.copy(s.p).applyMatrix4(s.o.matrixWorld); out[s.n + (out[s.n] !== undefined ? '2' : '')] = Math.round((_v.y - s.r * USC) / (D.d.S * USC) * 10) / 10; }
  return out;
}
