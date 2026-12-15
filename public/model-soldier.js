// model-soldier.js - the infantry soldier: one body for everybody (boots, legs with knee pads, belt with pouches, plate carrier with chest
// pouches, backpack, shoulder pads, neck, head with goggles and helmet, both arms with gloves) and, separately, one model per weapon in
// his hands. Soldiers look the same; only the weapon differs. Units are field units: x forward, y sideways, z height (feet at 0).
// Everything is merged per colour (a few draw calls per soldier).
import * as THREE from 'three';
import { collector, pivotGroup } from './model-tank.js';

const BLACK = '#17191a', DARK = '#2a2e30', STEEL = '#4a5257', OLIVE = '#4a5238', TAN = '#8a7a58', SKIN = '#c9a07e', GLASS = '#1d3a46', ORANGE = '#ff9b3d', RED = '#d32f2f';
const HAND_R = [3.6, 2.4, 6.7], HAND_L = [8, 0.6, 6.7]; // where the hands hold a normal rifle (x, y, z)

// ---- faceted shapes (convex hulls of a few rings): a little more body than boxes, still low poly and hard edged ----
const K = Math.cos(Math.PI / 8);
/** Octagon ring around centre (cx, cy, cz): w wide (sideways), d deep (forward). */
const ring = (cx, cy, cz, w, d) => Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) * Math.PI / 4; return [cx + Math.cos(a) * d / 2 / K, cy + Math.sin(a) * w / 2 / K, cz]; });
/** A stack of rings = one smooth-ish solid: rows [z, w, d] around centre (cx, cy). */
const loft = (c, cx, cy, rows, col) => c.hull(rows.flatMap(([z, w, d]) => ring(cx, cy, z, w, d)), col);
/** A limb from p0 to p1 with a rectangular-ish section w0 x d0 at p0 and w1 x d1 at p1. */
function limb2(c, p0, p1, w0, d0, w1, d1, col) {
  const ax = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], L = Math.hypot(...ax) || 1, a = ax.map((v) => v / L);
  let r = Math.abs(a[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]; const dp = r[0] * a[0] + r[1] * a[1] + r[2] * a[2];
  let f = [r[0] - a[0] * dp, r[1] - a[1] * dp, r[2] - a[2] * dp]; const fl = Math.hypot(...f) || 1; f = f.map((v) => v / fl);
  const s = [a[1] * f[2] - a[2] * f[1], a[2] * f[0] - a[0] * f[2], a[0] * f[1] - a[1] * f[0]], pts = [];
  for (const [p, w, d] of [[p0, w0, d0], [p1, w1, d1]]) for (let i = 0; i < 8; i++) { const an = (i + 0.5) * Math.PI / 4, cf = Math.cos(an) * d / 2 / K, cs = Math.sin(an) * w / 2 / K; pts.push([p[0] + f[0] * cf + s[0] * cs, p[1] + f[1] * cf + s[1] * cs, p[2] + f[2] * cf + s[2] * cs]); }
  c.hull(pts, col);
}

/** Torso, backpack, head: everything above the hip (drawn in one group that is turned and leant). u = uniform, v = vest, h = helmet.
 *  gang: the gangster - jacket instead of plate carrier and backpack, bare head with short hair and a cloth over mouth and nose.
 *  hc: the head goes into its own collector (a group on the neck, so it can turn on its own). */
function torso(c, u, v, h, gang, hc) {
  loft(c, 0, 0, [[5.0, 4.4, 3.0], [6.2, 5.3, 3.5]], u); // pelvis
  c.box(0, 0, 3.5, 5.5, 5.5, 0.8, BLACK); // belt
  if (gang) {
    loft(c, 0, 0, [[6.2, 5.0, 3.2], [7.8, 5.5, 3.5], [9.2, 6.6, 3.9]], u); // torso: narrow at the waist, broad at the shoulders
    for (const s of [-1, 1]) { loft(c, 0.45, s * 2.1, [[5.8, 2.7, 2.3], [7.8, 3.0, 2.6], [9.2, 3.3, 2.4]], v); limb2(c, [0, s * 3.0, 9.5], [0, s * 3.9, 8.3], 2.2, 2.6, 1.8, 2.2, v); } // open jacket, two halves, shoulders
    loft(c, -0.5, 0, [[9.0, 6.2, 2.6], [9.9, 4.6, 2.4]], v); // jacket collar
    loft(c, -1.6, 0, [[8.6, 3.8, 1.6], [10.2, 3.0, 1.8]], v); // hood bunched up at the neck
    limb2(c, [0.2, 0, 9.6], [0.4, 0, 10.9], 1.7, 1.7, 1.6, 1.6, SKIN); // neck
    loft(hc, 0.9, 0.5, [[10.8, 2.0, 2.2], [11.6, 2.8, 3.0], [12.5, 2.9, 3.1], [13.3, 2.3, 2.5]], SKIN); // head
    loft(hc, 0.75, 0.5, [[12.7, 3.7, 4.0], [13.7, 3.5, 3.6], [14.2, 2.4, 2.7]], BLACK); // short hair on top
    loft(hc, -0.6, 0.5, [[11.4, 2.8, 1.6], [12.6, 3.0, 1.8]], BLACK); // and at the back
    hc.box(2.35, 0.5, 0.3, 2.4, 12.1, 0.55, BLACK); // dark sunglasses
    loft(hc, 1.0, 0.5, [[10.4, 2.4, 2.8], [11.2, 3.0, 3.3]], RED); // the cloth over mouth and nose, tied round the head
    hc.box(2.5, 0.5, 0.35, 2.0, 9.7, 0.9, RED); // its tip hanging under the chin
    hc.box(-1.05, 0.5, 0.5, 0.9, 10.3, 1.0, RED); // the knot at the back
    return;
  }
  for (const s of [-1, 1]) c.box(1.9, s * 2.4, 1.3, 1.5, 5.4, 1.8, DARK); // belt pouches
  c.box(-2, 0, 1, 2.6, 4.9, 1.6, DARK); // rear pouch
  loft(c, 0, 0, [[6.2, 5.0, 3.2], [7.8, 5.4, 3.4], [9.2, 6.4, 3.8]], u); // torso: narrow at the waist, broad at the shoulders
  loft(c, 0.45, 0, [[6.6, 5.6, 4.2], [8.2, 6.4, 4.5], [9.4, 6.2, 3.9]], v); // plate carrier
  for (const y of [-1.8, 0, 1.8]) c.box(2.5, y, 1.1, 1.5, 6.9, 1.7, DARK); // chest pouches
  c.box(2.4, 0, 0.5, 4.2, 9, 0.8, STEEL); // collar plate
  c.box(-2.7, 0, 2.4, 4.6, 6.6, 3.8, DARK); // backpack
  loft(c, -2.7, 0, [[9.8, 4.2, 2.2], [10.3, 3.0, 1.6]], DARK); // its flap
  c.box(-3.6, 0, 1, 4, 9.2, 0.9, OLIVE); // rolled mat on top
  for (const s of [-1, 1]) limb2(c, [0, s * 3.1, 9.5], [0, s * 4.0, 8.3], 2.3, 2.7, 1.9, 2.3, v); // shoulder pads
  limb2(c, [0.2, 0, 9.6], [0.4, 0, 10.9], 1.7, 1.7, 1.6, 1.6, SKIN); // neck
  loft(hc, 0.9, 0.5, [[10.7, 2.4, 2.6], [11.6, 3.3, 3.6], [12.6, 3.5, 3.7], [13.5, 2.8, 3.0]], SKIN); // head, pushed a little forward and towards the stock
  hc.box(2.3, 0.5, 0.5, 2.5, 11.9, 0.9, GLASS); // goggles
  loft(hc, 0.55, 0.5, [[12.3, 4.1, 4.7], [13.2, 4.3, 4.9], [14.1, 3.6, 4.1], [14.7, 2.3, 2.9]], h); // helmet shell
  hc.box(2.5, 0.5, 0.9, 3.6, 12.9, 0.5, DARK); // helmet front edge
  loft(hc, -1.3, 0.5, [[11.6, 3.4, 1.0], [12.6, 3.5, 1.2]], DARK); // helmet rear with the strap
}

/** Legs as hinged groups (hip, knee, ankle) hanging straight down; poseSoldier() bends them: fighting stance at rest, a gait when moving. */
function legRig(g, mat, S, u) {
  const out = [];
  for (const side of [-1, 1]) { // -1 = left (front) leg, 1 = right (back) leg
    const y = side * 2.0, hip = [0, y, 8.4], knee = [0, y, 4.5], ank = [0, y, 1.0]; // longer legs: about 47 % of the height, like a man
    const h = pivotGroup(g, hip, hip, S), c1 = collector(S);
    limb2(c1, [0, y, hip[2] + 0.4], knee, 3.5, 3.5, 2.5, 2.6, u); // thigh, thick at the hip, slim at the knee
    c1.flush(h.I, mat);
    const k = pivotGroup(h.G, knee, [0, 0, knee[2] - hip[2]], S), c2 = collector(S);
    limb2(c2, [0, y, knee[2] + 0.2], ank, 2.5, 2.7, 1.9, 2.1, u); // shin
    limb2(c2, [0.9, y, 5.1], [1.1, y, 3.9], 2.1, 1.2, 2.0, 1.0, DARK); // knee pad
    c2.flush(k.I, mat);
    const f = pivotGroup(k.G, ank, [0, 0, ank[2] - knee[2]], S), c3 = collector(S);
    c3.hull([[-1.6, y - 1.0, 0.3], [-1.6, y + 1.0, 0.3], [-1.3, y - 1.1, 2.9], [-1.3, y + 1.1, 2.9], [0.8, y - 1.05, 2.5], [0.8, y + 1.05, 2.5], [2.6, y - 0.95, 1.5], [2.6, y + 0.95, 1.5], [3.3, y - 0.8, 0.4], [3.3, y + 0.8, 0.4], [3.3, y - 0.8, 0.9], [3.3, y + 0.8, 0.9]].map(([x, yy, z]) => [x * 0.82, y + (yy - y) * 0.8, z * 0.85]), BLACK); // boot: shaft, instep, toe cap
    c3.box(0.7, y, 4.2, 1.8, 0, 0.3, DARK); // sole
    c3.flush(f.I, mat);
    out.push({ side, hip: h.G, knee: k.G, foot: f.G });
  }
  return out;
}

const STANCE = { '-1': { hip: 0.22, knee: -0.12 }, '1': { hip: 0.0, knee: -0.28 } }; // joint angles at rest (hip forward +, knee bends back -)
/** Five slightly different gaits, handed out in turn at the spawn (unit id mod 5): cadence, stride, knee lift, step bob, sway, lean, arm swing. */
export const GAITS = [
  { cad: 1.0, amp: 1.0, knee: 1.0, bob: 1.0, sway: 1.0, lean: 0, arm: 1.0 }, // even
  { cad: 1.12, amp: 0.86, knee: 0.85, bob: 0.8, sway: 0.7, lean: 0.03, arm: 0.8 }, // short quick steps, a little forward
  { cad: 0.88, amp: 1.16, knee: 1.1, bob: 1.25, sway: 1.1, lean: -0.02, arm: 1.2 }, // long loping strides
  { cad: 0.96, amp: 0.95, knee: 1.25, bob: 0.9, sway: 1.45, lean: 0.01, arm: 1.05 }, // rolling, swaying from foot to foot
  { cad: 1.05, amp: 1.05, knee: 0.9, bob: 1.35, sway: 0.85, lean: 0.05, arm: 0.9 }, // springy, leaning into it
];
const CYCLE = 0.22; // gait phase (radians) per field unit walked: the feet keep up with the ground

/** Poses a soldier from how fast and how far he has moved (mv = speed in field units/s, dist = walked distance), rc = weapon recoil. */
export function poseSoldier(d, mv, dist, rc, t, s1 = 0, s2 = 0, aim = false, gv = 0, lk = 0) { const G = GAITS[gv % 5] || GAITS[0]; // s1, s2: this soldier's own random values (0..1): his step phase, cadence and stride differ from the others
  const g = d.gang, k = Math.min(1, mv / 14), ph = dist * CYCLE * G.cad * (g ? 0.8 : 0.88 + 0.24 * s2) + s1 * 6.283, amp = (g ? 0.6 : 0.78) * (0.85 + 0.3 * s1) * G.amp; // k: 0 = standing, 1 = walking or running
  // aim: eased towards 1 while the unit has a target (or just fired): rifles go to the shoulder, the gangster's arm comes up from the hip
  const dt = d.lt ? Math.min(0.1, (t - d.lt) / 1000) : 0; d.lt = t;
  d.aimK = (d.aimK || 0) + ((aim ? 1 : 0) - (d.aimK || 0)) * Math.min(1, dt * 7);
  // looking round (lk = how far the man wants to look, radians, from the simulation): the head turns first and fast, the shoulders and the weapon follow a little,
  // he sinks into a crouch while he clears a corner; the head stays level when the body bobs; the Hoodlum snaps round quicker and twitches
  const hz = !!g, tr = 1 - Math.exp(-dt * (hz ? 22 : 15)), looking = Math.abs(lk) > 0.02 ? 1 : 0;
  d.hl = (d.hl || 0) + (Math.max(-1.25, Math.min(1.25, lk)) - (d.hl || 0)) * tr;
  d.cr = (d.cr || 0) + (looking - (d.cr || 0)) * Math.min(1, dt * 5);
  const hl = d.hl, cr = d.cr;
  const kick = rc * (d.kick || 0); // recoil of the last shot: the shoulders and the head go back a little, the weapon kicks
  if (d.ag) d.ag.rotation.z = -d.low * (1 - d.aimK) + (g ? 0.14 * kick + 0.42 * G.arm * Math.sin(ph) * k * (1 - d.aimK) : 0); // carried muzzle down, raised when aiming; the gangster's gun arm swings while walking and jumps up with a shot
  if (d.la) d.la.rotation.z = -0.5 * G.arm * Math.sin(ph) * k; // his free arm swings against the left leg
  let ext = 0; // how far the lowest foot reaches below the hip: the whole man is lowered by what the legs lack, so the standing foot always touches the ground
  for (const l of d.legs) {
    const st = STANCE[l.side], p = ph + (l.side < 0 ? 0 : Math.PI);
    const hip = st.hip + (amp * Math.sin(p) - st.hip) * k + 0.12 * cr * (1 - k * 0.5);
    const knee = st.knee + (-(0.2 + 0.95 * G.knee * Math.max(0, Math.cos(p))) - st.knee) * k - 0.3 * cr * (1 - k * 0.5); // the knee folds while the leg swings forward; a crouch while looking round
    l.hip.rotation.z = hip; l.knee.rotation.z = knee; l.foot.rotation.z = -(hip + knee); // the boot stays flat
    ext = Math.max(ext, 3.9 * Math.cos(hip) + 3.5 * Math.cos(hip + knee) + 0.7);
  }
  const drop = Math.max(0, 8.1 - ext) * d.S;
  for (const l of d.legs) l.hip.position.y = (l.h0 ??= l.hip.position.y) - drop;
  // the gangster walks calmly and upright, leaning back a little, his shoulders turning a bit more than a soldier's
  d.up.position.x = -0.5 * kick * d.S;
  d.up.position.y = (k * (g ? 0.3 : 0.5) * G.bob * Math.abs(Math.sin(ph)) + (1 - k) * 0.1 * Math.sin(t / 430 + s1 * 6)) * d.S; // step bob, breathing at rest
  d.up.position.z = (g ? 0.6 : 0.9) * G.sway * Math.sin(ph) * k * d.S; // the body sways from one foot to the other
  d.up.rotation.x = (g ? 0.05 : 0.07) * Math.sin(ph + 0.6) * k; // and rolls with it
  d.up.rotation.z = ((g ? 0.04 : -0.03) - G.lean) * k + 0.07 * kick; // leans into the run (the gangster leans back); a shot pushes the upper body back
  d.up.rotation.y = (g ? 0.14 : 0.1) * Math.sin(ph) * k + hl * (hz ? 0.42 : 0.3); // shoulders swing against the hips; they follow the head a little
  d.up.position.y -= 0.45 * cr * d.S + drop; // the crouch, and the lowering that keeps the foot on the ground
  if (d.hd) { // the head: on its own, level against the body's roll and bob, a nod for every step, turned to look
    d.hd.rotation.y = hl - d.up.rotation.y * 0.6 + (hz ? 0.05 * Math.sin(t / 55 + s1 * 9) * looking : 0);
    d.hd.rotation.x = -d.up.rotation.x * 0.8 + 0.06 * Math.sin(ph * 2 + 0.4) * k + (0.1 * Math.abs(hl) - 0.04) * looking * (hz ? 1.4 : 1);
    d.hd.rotation.z = -d.up.rotation.z * 0.7 + 0.05 * hl * (hz ? 1.5 : 1);
  }
  if (d.ag && !aim) d.ag.rotation.y = 0.28 * hl + 0.04 * Math.sin(ph) * k; // the carried weapon follows the turn and rocks with the step
  if (d.wg) d.wg.position.x = d.wg0 - kick * 1.2 * d.S; // the weapon kicks back
}

/** Two-bone arm: shoulder s to hand h, the elbow bends towards hint. Returns the hand (pulled in when out of reach). */
function arm(c, sho, hand, hint, u) {
  const L = 5.1, d0 = [hand[0] - sho[0], hand[1] - sho[1], hand[2] - sho[2]], d = Math.hypot(...d0);
  const reach = 2 * L - 0.3, k = d > reach ? reach / d : 1, H = [sho[0] + d0[0] * k, sho[1] + d0[1] * k, sho[2] + d0[2] * k];
  const dd = Math.min(d, reach), uu = d0.map((x) => x / d), a = dd / 2, hh = Math.sqrt(Math.max(0, L * L - a * a));
  const dot = hint[0] * uu[0] + hint[1] * uu[1] + hint[2] * uu[2];
  let hv = [hint[0] - uu[0] * dot, hint[1] - uu[1] * dot, hint[2] - uu[2] * dot];
  const hl = Math.hypot(...hv) || 1; hv = hv.map((x) => x / hl);
  const E = [sho[0] + uu[0] * a + hv[0] * hh, sho[1] + uu[1] * a + hv[1] * hh, sho[2] + uu[2] * a + hv[2] * hh];
  limb2(c, sho, E, 2.3, 2.4, 1.8, 1.9, u); // upper arm, slimmer towards the elbow
  limb2(c, E, H, 1.8, 1.9, 1.3, 1.4, u); // forearm
  limb2(c, [E[0] - 0.5, E[1], E[2]], [E[0] + 0.5, E[1], E[2]], 2.1, 2.1, 2.1, 2.1, DARK); // elbow pad
  limb2(c, [H[0] - 0.5, H[1], H[2]], [H[0] + 1.3, H[1], H[2]], 1.7, 1.9, 1.5, 1.6, BLACK); // glove
}

/** Assault rifle (also the fallback): receiver, handguard, barrel with flash hider, curved magazine, stock, optic. */
function rifle(c) {
  c.box(5.6, 1.3, 7, 1.5, 6.2, 1.9, BLACK); // receiver
  limb2(c, [-0.2, 1.3, 6.0], [4.6, 1.3, 6.5], 1.1, 1.0, 1.8, 1.3, DARK); // stock, tapering to the shoulder
  c.box(-1.8, 1.3, 0.8, 1.3, 5.9, 2.4, STEEL); // butt plate
  limb2(c, [9.2, 1.3, 6.3], [14.6, 1.3, 6.3], 1.6, 1.4, 1.4, 1.3, DARK); // handguard
  c.tube(14, 19.5, 1.3, 7, 0.38, BLACK); // barrel
  c.tube(19.5, 21.2, 1.3, 7, 0.6, STEEL); // flash hider
  c.prism([[6.3, 6.2], [8.4, 6.2], [9.4, 3.8], [7.7, 3.8]], 0.7, 1.9, DARK); // curved magazine
  c.box(3.6, 1.3, 1.4, 1.2, 4.4, 2, BLACK); // pistol grip
  c.box(6.2, 1.3, 3.4, 1.1, 8.1, 0.9, BLACK); // optic
  c.box(6.2, 1.3, 1, 0.9, 9, 0.7, GLASS);
  c.box(13, 1.3, 0.6, 0.6, 7.7, 0.9, BLACK); // front sight
}

/** Submachine gun (Gangster): short boxy body, short barrel, straight magazine, wire stock. */
function smg(c) {
  c.box(5.4, 1.3, 5.6, 1.5, 6.2, 1.8, BLACK);
  c.box(8.6, 1.3, 1.4, 1.7, 6.1, 2, DARK); // barrel shroud
  c.tube(9.2, 11.4, 1.3, 7, 0.3, BLACK);
  c.box(5, 1.3, 1.3, 1.1, 3.4, 2.8, DARK); // straight magazine
  c.box(3.1, 1.3, 1.4, 1.1, 4.4, 1.8, BLACK); // grip
  c.box(1.1, 1.3, 3.4, 0.4, 6.8, 0.4, STEEL); c.box(-0.5, 1.3, 0.4, 0.4, 5.6, 1.6, STEEL); // folded wire stock
  c.box(5.6, 1.3, 2, 1, 8, 0.6, BLACK); // top rail
}

/** Sniper rifle (Scharfschuetze): long heavy barrel, big scope, bipod, thick stock with cheek rest. */
function sniper(c) {
  c.box(5, 1.3, 7, 1.5, 6.2, 1.9, DARK); // action
  c.box(-0.2, 1.3, 6, 1.5, 5.9, 2.3, OLIVE); // stock
  c.box(0.2, 1.3, 3, 1.5, 8.1, 0.9, OLIVE); // cheek rest
  c.box(-3.2, 1.3, 0.8, 1.5, 5.6, 2.7, BLACK); // butt pad
  c.tube(8.5, 26, 1.3, 7.2, 0.42, BLACK); // long barrel
  c.tube(26, 28.4, 1.3, 7.2, 0.7, STEEL); // muzzle brake
  c.tube(4, 10.4, 1.3, 8.9, 0.8, BLACK); // scope
  c.tube(3.4, 4.2, 1.3, 8.9, 1, DARK); c.tube(10.2, 11.2, 1.3, 8.9, 1.05, DARK); // scope bells
  c.box(5.3, 1.3, 0.9, 0.9, 7.8, 1.1, STEEL); c.box(9.2, 1.3, 0.9, 0.9, 7.8, 1.1, STEEL); // rings
  c.prism([[13.4, 6.8], [14.2, 6.8], [15.8, 3.4], [15, 3.4]], 0.4, 0.9, STEEL); c.prism([[13.4, 6.8], [14.2, 6.8], [15.8, 3.4], [15, 3.4]], 1.7, 2.2, STEEL); // bipod
  c.box(5.6, 1.3, 1.4, 1.1, 4.4, 1.8, BLACK); c.box(7.4, 1.3, 2.2, 1.1, 4.8, 1.4, DARK); // grip, magazine
}

/** Stinger (Luftabwehr): shoulder tube with a seeker head, grip stock and sight. */
function stinger(c) {
  c.tube(-4, 12, 2.5, 8.7, 1.25, OLIVE); // launch tube on the shoulder
  c.tube(-4.6, -4, 2.5, 8.7, 1.45, DARK); // rear cap
  c.tube(12, 13.5, 2.5, 8.7, 1.4, DARK); // front ring
  c.tube(13.5, 16.8, 2.5, 8.7, 0.85, STEEL); // seeker head
  c.box(15.8, 2.5, 1.2, 1.2, 8.1, 1.2, BLACK);
  c.box(4.4, 2.5, 2.4, 1.6, 6.2, 2.1, DARK); // grip stock
  c.box(2.8, 2.5, 1.2, 1.1, 4.8, 1.6, BLACK); // pistol grip
  c.box(6.6, 3.9, 2.4, 0.8, 8.9, 1.6, BLACK); // folded sight
  c.box(3.6, 3.6, 2.2, 1, 8.4, 1.4, STEEL); // battery unit
}

/** Grenade launcher: short thick barrel, revolving drum, wooden-style stock, sight. */
function launcher(c) {
  c.tube(7, 15.5, 1.3, 7, 1.0, DARK); // fat barrel
  c.tube(15.5, 16.8, 1.3, 7, 1.15, STEEL); // muzzle
  c.box(4.4, 1.3, 5.2, 1.8, 6, 2.2, BLACK); // frame
  c.wheel(7.2, 6.3, 1.7, 0.2, 2.4, STEEL); // revolving drum (axis sideways)
  c.wheel(7.2, 6.3, 0.9, -0.1, 2.7, BLACK);
  c.box(-0.4, 1.3, 4.6, 1.5, 6, 2, TAN); // stock
  c.box(3.2, 1.3, 1.4, 1.1, 4.4, 1.8, BLACK); // grip
  c.box(7.6, 1.3, 1.2, 1, 8.4, 1.3, BLACK); // rear sight
}

/** Javelin: fat launch tube on the shoulder with end covers and the command launch unit below. */
function javelin(c) {
  c.tube(-5, 12, 2.4, 8.7, 1.7, OLIVE); // launch tube
  c.tube(-5.6, -4.4, 2.4, 8.7, 1.95, DARK); // rear cover
  c.tube(11.4, 12.6, 2.4, 8.7, 1.95, DARK); // front cover
  c.box(4, 2.4, 5, 3, 5.4, 2.4, DARK); // command launch unit
  c.box(6.8, 2.4, 2.6, 2.4, 6.9, 1.7, BLACK); // thermal sight
  c.box(7.2, 2.4, 0.8, 1.9, 7.2, 1.2, GLASS);
  c.box(2.2, 2.4, 1.4, 1.1, 4.6, 1.8, BLACK); // grip
  c.box(-2.4, 2.4, 3.4, 1.2, 10.4, 0.6, STEEL); // carry strap
}

/** Flamethrower: two fuel tanks on the back, a hose, the gun with a nozzle and the pilot flame. */
function flame(c) {
  c.box(5.8, 1.3, 6.5, 1.5, 6.2, 1.8, DARK); // gun body
  c.tube(9, 16, 1.3, 7.1, 0.55, STEEL); // barrel
  c.tube(16, 17.4, 1.3, 7.1, 0.8, BLACK); // nozzle
  c.box(18, 1.3, 1.8, 1.8, 6.4, 1.8, ORANGE); // pilot flame
  c.box(18.8, 1.3, 1, 1.1, 6.8, 1, '#ffd36b');
  c.box(3.6, 1.3, 1.4, 1.1, 4.4, 1.8, BLACK); // grip
}

/** The flamethrower's two fuel tanks, worn on the back (drawn with the torso). */
function flameTanks(c) {
  for (const s of [-1, 1]) {
    c.post(-4, s * 1.7, 1.5, 3, 7.2, '#8a3a22'); // tank
    c.post(-4, s * 1.7, 1.7, 3, 0.7, STEEL); c.post(-4, s * 1.7, 1.7, 9.7, 0.7, STEEL); // bands
  }
  c.box(-4, 0, 1.4, 2.4, 9.8, 0.9, STEEL); // valve block
}

/** Pump shotgun (kept for old tests): barrel with tube magazine and pump. */
function shotgun(c) {
  c.box(5, 1.3, 6, 1.5, 6.2, 1.8, DARK);
  c.tube(8, 17, 1.3, 7.1, 0.42, BLACK);
  c.tube(8, 15, 1.3, 6.5, 0.4, STEEL);
  c.box(11, 1.3, 3, 1.5, 5.7, 1.2, TAN); // pump
  c.box(0.2, 1.3, 5, 1.3, 5.9, 2.2, TAN); // stock
  c.box(3.2, 1.3, 1.4, 1.1, 4.4, 1.8, BLACK);
}

const GUNS = { ak: rifle, uzi: smg, snp: sniper, pzf: stinger, gl: launcher, jav: javelin, flame, sg: shotgun };

// How each weapon is held. shift = where the weapon model sits against the body (x forward, y right, z up); R and L = where the right
// and the left hand grip it, in the weapon's own coordinates. Rifles are shouldered (stock in the shoulder pocket, cheek on the stock,
// the sighting line at eye height), launchers rest on the right shoulder with the left hand steadying the front, the flamethrower
// is carried low at the hip, the SMG tight against the chest.
const POSE = {
  ak: { shift: [1, 0.8, 2.2], R: [3.4, 1.3, 5.4], L: [8.8, 1.3, 6.1] },
  uzi: { shift: [2.2, 0.6, 1.8], R: [3.1, 1.3, 5.3], L: [6.9, 1.3, 5.2] },
  snp: { shift: [1.2, 0.8, 2.2], R: [5.6, 1.3, 5.3], L: [9.8, 1.3, 6.3] },
  gl: { shift: [1.4, 0.8, 2.2], R: [3.2, 1.3, 5.2], L: [7.8, 1.3, 5.2] },
  flame: { shift: [2.4, 0.2, 1.0], R: [3.6, 1.3, 5.2], L: [8, 1.3, 6.2] },
  pzf: { shift: [-2.7, 0.2, 2.0], R: [3, 2.5, 5.2], L: [9.5, 2.5, 7.4] },
  jav: { shift: [-2.4, 0.2, 2.0], R: [2.2, 2.4, 5.4], L: [7.6, 2.4, 6.3] },
  sg: { shift: [1.2, 0.8, 2], R: [3.2, 1.3, 5.2], L: [11, 1.3, 5.7] },
};
// the gangster fires the SMG one-handed with the arm stretched straight out at shoulder height, the gun tilted on its side;
// carrying, the same arm hangs down and swings (LOWER.uzi)
const GANG = { shift: [0, 0, 0], R: [8.2, 3.3, 8.4] };
// how far the weapon is lowered (radians, muzzle down) while there is nothing to shoot at; launchers and the flamethrower stay as they are
const WSC = { ak: 0.8, snp: 0.78 }; // the long guns are drawn a fifth smaller (they were longer than the man is tall), about the grip; the second hand moves with them
const LOWER = { ak: 0.55, snp: 0.6, gl: 0.45, sg: 0.5, uzi: 1.25 };
const KICK = { ak: 0.8, snp: 1.5, uzi: 0.5, gl: 1, pzf: 1.2, jav: 1.2, flame: 0, sg: 1.3 }; // how hard each weapon kicks
const RISE = 3.2; // the upper body sits this much higher than its pivot (longer legs)
const HIP = [0, 0, 5.2], YAW = -0.45, LEAN = -0.07; // the upper body turns about 26 degrees (left shoulder forward) and leans into the weapon

/** Builds one soldier into group g. weapon = key of WEAPONS ('' = no weapon in the hands: arms hang relaxed). */
export function buildSoldier({ g, mat, S, sh, armed, weapon, grip }) { // grip: [right hand, left hand] to hold something that is not his own weapon
  const key = weapon ? Object.keys(GUNS).find((k) => weapon.startsWith(k)) || 'ak' : '';
  const gang = key === 'uzi', gun = armed && key ? GUNS[key] : null, P = gun ? (gang ? GANG : POSE[key]) : null;
  const rest = collector(S); // arms, in field coordinates
  const legs = legRig(g, mat, S, sh.T);
  const up = new THREE.Group(); g.add(up); // everything above the legs moves together (step bob, sway)
  // upper body: built around the hip, so one group can turn and lean it
  const tc = collector(S), hc = collector(S);
  torso(tc, sh.T, sh.C, sh.D, gang, hc);
  if (key === 'flame' && gun) flameTanks(tc);
  const outer = new THREE.Group(), inner = new THREE.Group();
  outer.position.set(HIP[0] * S, (HIP[2] + RISE) * S, HIP[1] * S);
  outer.rotation.set(0, YAW, LEAN, 'YZX');
  inner.position.set(-HIP[0] * S, -HIP[2] * S, -HIP[1] * S);
  tc.flush(inner, mat);
  const NECK = [0.3, 0.5, 10.4], HG = pivotGroup(inner, NECK, NECK, S); hc.flush(HG.I, mat); // the head turns on the neck, on top of the body
  outer.add(inner); up.add(outer); outer.updateMatrix();
  const tw = (p) => { const v = new THREE.Vector3((p[0] - HIP[0]) * S, (p[2] - HIP[2]) * S, (p[1] - HIP[1]) * S).applyMatrix4(outer.matrix); return [v.x / S, v.z / S, v.y / S]; };
  const shoR = tw([0, 3, 8.7]), shoL = tw([0, -3, 8.7]);
  let wg = null, wg0 = 0, ag = null, low = 0, la = null;
  if (P) {
    const at = (p) => [p[0] + P.shift[0], p[1] + P.shift[1], p[2] + P.shift[2] + RISE];
    // arms and weapon in one group hinged at the shoulders (the gangster: at his right shoulder), lowered while carrying, raised to aim
    const piv = gang ? shoR : shoR.map((v, i) => (v + shoL[i]) / 2);
    const A = pivotGroup(up, piv, piv, S), ac = collector(S);
    ag = A.G; low = LOWER[key] || 0;
    if (gang) {
      arm(ac, shoR, at(P.R), [-0.6, 0.7, -0.5], sh.T);
      const LA = pivotGroup(up, shoL, shoL, S), lc = collector(S); // the free arm hangs on its own hinge and swings while walking
      arm(lc, shoL, [0.9, -3.9, 5.2 + RISE], [-1, -0.4, -0.3], sh.T);
      lc.flush(LA.I, mat); la = LA.G;
    } else {
      arm(ac, shoR, at(P.R), [-0.4, 0.7, -1], sh.T);
      const ws = WSC[key] || 1, hl = at(P.L), hr = at(P.R);
      arm(ac, shoL, [hr[0] + (hl[0] - hr[0]) * ws, hr[1] + (hl[1] - hr[1]) * ws, hr[2] + (hl[2] - hr[2]) * ws], [-0.2, -0.8, -1], sh.T);
    }
    ac.flush(A.I, mat);
    const wc = collector(S); gun(wc);
    const W = pivotGroup(A.I, P.R, at(P.R), S); // hinged at the grip
    wc.flush(W.I, mat); wg = W.G; wg0 = wg.position.x; if (WSC[key]) wg.scale.setScalar(WSC[key]);
    if (gang) wg.rotation.x = -1.0; // turned on its side
    if (key === 'flame') rest.limb(tw([-3.4, 2, 9.7]), at([3.2, 1.8, 6.6]), 0.7, BLACK); // hose from the tanks to the gun
  } else if (grip) { // hands on a grip outside the model (the gun of an emplacement)
    arm(rest, shoR, grip[0], [-0.4, 0.7, -1], sh.T);
    arm(rest, shoL, grip[1], [-0.2, -0.8, -1], sh.T);
  } else { // relaxed: hands hang beside the hips
    arm(rest, shoR, [0.6, 3.9, 5.2 + RISE], [-1, 0.4, -0.3], sh.T);
    arm(rest, shoL, [0.9, -3.9, 5.2 + RISE], [-1, -0.4, -0.3], sh.T);
  }
  rest.flush(up, mat);
  return { legs, up, hd: HG.G, wg, wg0, S, ag, low, la, gang, kick: gun ? KICK[key] ?? 1 : 0 };
}
