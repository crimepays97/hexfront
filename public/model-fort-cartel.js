// model-fort-cartel.js - the emplacements of La Familia (Bene 23.12.2026: "improvised"): what a yard and a car wreck give.
// Parapets of tyres, cinder blocks and drums; a heavy machine gun welded onto a wheel rim behind a car door; two rocket pipes
// on a car axle; a gun made of a length of oil pipe on a truck axle. Higher levels: concrete barriers, then a tin roof.
// Same interface as model-mg.js, model-pak.js and model-artillery.js. Looks only; the AI chose the details.
import * as THREE from 'three';
import { ART_EL, UNITS } from './sim.js';
import { parts, PAL } from './model-parts.js';
import { heavyGun } from './model-fort-heavy.js';
import { flinchAt } from './tank-recoil.js';
import { howitzerUp, shellScale } from './model-fort-howitzer.js';
import { GZ, seatGunner, standMan, ground, flatTyre, roadWheel, cinder, drum, pennant, brass, ammoBelt, mgPose, grow } from './model-fort-kit.js';

const DIRT = '#9a8263', DIRT_D = '#836d50', GRAVEL = '#b0a08a', OIL = '#4a3f33';
const PIPE = '#5c5f63', PIPE_D = '#43464a', RUST = '#7a4e33', TAPE = '#8d918c';
const TEAL = '#5f8583', TEAL_D = '#47686a', ROSE = '#b07a68', CREAM = '#cfc6ae', BLUE = '#3f566a', TIN = '#8b8d86', TIN_D = '#6f716b';

const stack = (b, x, y, n, R = 3.2) => { for (let i = 0; i < n; i++) flatTyre(b, x + (i % 2) * 0.35, y - (i % 2) * 0.25, GZ + i * 1.75, R, i % 2 ? '#262622' : '#1c1c1a', 1.8); };
const blocks = (b, R, span, rows, n) => {
  for (let row = 0; row < rows; row++) for (let i = 0; i < n - (row % 2); i++) {
    const a = -span + (2 * span * (i + (row % 2) * 0.5)) / (n - 1);
    cinder(b, Math.cos(a) * R, Math.sin(a) * R, GZ + row * 2.5, a + Math.PI / 2 + (((i * 5 + row) % 4) - 1.5) * 0.06, (i + row) % 3 ? '#9a958a' : '#8a857a');
  }
};
/** A white plastic chair, seat top at GZ + 3. */
function chair(b, x, y, col = CREAM) {
  b.bev(x, y, 4.4, 4.6, GZ + 2.5, 0.5, col, 0.15);
  for (const [dx, dy] of [[1.7, 1.8], [1.7, -1.8], [-1.7, 1.8], [-1.7, -1.8]]) b.tube([x + dx * 1.12, y + dy * 1.12, GZ], [x + dx, y + dy, GZ + 2.6], 0.35, 0.35, col, 6);
  b.slab([x - 2.3, x - 1.8, y - 2.2, y + 2.2, GZ + 3.0], [x - 3.0, x - 2.5, y - 2.0, y + 2.0, GZ + 7.6], col);
}
/** A cool box with a white lid and a few bottles beside it. */
function cooler(b, x, y, ang) {
  b.at(x, y, ang, GZ, (q) => {
    q.bev(0, 0, 6, 3.8, 0, 3.0, TEAL, 0.35); q.bev(0, 0, 6.3, 4.1, 3.0, 0.8, CREAM, 0.2); q.box(0, 0, 2, 0.6, 3.8, 0.5, PIPE_D);
    for (let i = 0; i < 4; i++) { const bx = 4.2 + (i % 2) * 1.1, by = -1.8 + i * 1.0; q.tube([bx, by, 0], [bx, by, 1.9], 0.45, 0.45, '#5a3b18', 6); q.tube([bx, by, 1.9], [bx, by, 2.9], 0.18, 0.18, '#5a3b18', 6); }
  });
}
/** A sports bag stuffed with bundles of notes. */
function cashBag(b, x, y, ang) {
  b.at(x, y, ang, GZ, (q) => {
    q.bev(0, 0, 7, 3.4, 0, 2.4, '#33363a', 0.8);
    for (let i = 0; i < 6; i++) { q.box(-2.3 + i * 0.95, ((i % 3) - 1) * 0.7, 0.85, 1.9, 2.35 + (i % 2) * 0.3, 0.5, '#6f8a5c'); q.box(-2.3 + i * 0.95, ((i % 3) - 1) * 0.7, 0.87, 0.5, 2.37 + (i % 2) * 0.3, 0.5, CREAM); }
  });
}
/** A rusty pipe rocket with fins. */
function pipeRocket(b, p, sh) {
  b.tube(p, [p[0] + 5.4, p[1], p[2]], 0.8, 0.8, RUST, 8); b.tube([p[0] + 5.4, p[1], p[2]], [p[0] + 7.6, p[1], p[2]], 0.95, 0.2, PIPE_D, 8);
  b.tube([p[0] + 2.4, p[1], p[2]], [p[0] + 3.3, p[1], p[2]], 0.86, 0.86, sh.C, 8);
  for (const s of [-1, 1]) b.hull([[p[0], p[1], p[2]], [p[0] + 1.8, p[1], p[2]], [p[0] - 0.2, p[1] + s * 1.4, p[2]], [p[0] - 0.2, p[1], p[2] + s * 1.4]], PIPE);
}

export function mgCartel({ g, mat, S, sh, compact = false, lv = 1, crew = '' }) {
  const AZ = 8.4, MANX = -9.0;
  const base = new THREE.Group(), tg = new THREE.Group(), gun = new THREE.Group(), belt = new THREE.Group();
  g.add(base, tg); tg.add(gun, belt);
  const b = parts(S);
  if (compact) { b.bev(-1, 0, 17, 16, 0, GZ, '#6f6b62', 0.4); stack(b, 4, 7, 2, 2.2); cashBag(b, -5, 6.4, 0.4); }
  else {
    ground(b, 15, DIRT, DIRT_D, GRAVEL, 14);
    for (const [a, n] of [[-1.95, 3], [-1.25, 4], [1.25, 4], [1.95, 3]]) stack(b, Math.cos(a) * 12, Math.sin(a) * 12, n);
    for (const s of [-1, 1]) for (let row = 0; row < 3; row++) b.bag(Math.cos(s * 0.55) * 11.6, Math.sin(s * 0.55) * 11.6, GZ + row * 2.3, s * 0.55 + Math.PI / 2, row % 2 ? PAL.BAG_D : PAL.BAG, 7.4, 4, 2.6);
    for (let i = 0; i < 3; i++) cinder(b, 11.8, (i - 1) * 5.3, GZ, Math.PI / 2);
    cinder(b, 11.8, -2.6, GZ + 2.5, Math.PI / 2); cinder(b, 11.8, 2.8, GZ + 2.5, Math.PI / 2 + 0.06);
    drum(b, -6.6, -12.6, GZ, BLUE, 2.6, 6.4);
    cooler(b, -13, 4.6, 0.5); cashBag(b, -12.4, -4.6, -0.5);
    brass(b, -1, 4.6, 12);
    pennant(b, -8, 13, 20, sh.C, PIPE_D, -6);
    for (const a of [-1.25, 1.25]) b.disc(Math.cos(a) * 12, Math.sin(a) * 12, GZ + 7.1, 0.3, 2.1, sh.C, 8);
  }
  b.at(0.8, -6.4, 0.1, GZ, (q) => { q.bev(0, 0, 4.8, 2.8, 0, 3.0, '#4f5a3c', 0.2); q.box(0, 0, 4.0, 2.0, 2.8, 0.4, PAL.BRASS); });
  b.flush(base, mat);
  const t = parts(S);
  // the foot: a truck rim lying flat on two blocks, a welded pipe post with braces
  flatTyre(t, 1, 0, GZ, 4.6, '#1d1d1b', 1.9); t.disc(1, 0, GZ + 0.4, 1.3, 3.0, RUST, 10); t.disc(1, 0, GZ + 1.7, 0.3, 1.6, PIPE, 10);
  t.tube([1, 0, GZ + 1.8], [1, 0, AZ - 1.9], 0.85, 0.75, PIPE, 8);
  for (const [x, y] of [[3.6, 0], [-0.6, 2.4], [-0.6, -2.4]]) t.tube([1, 0, AZ - 3.6], [x, y, GZ + 1.8], 0.36, 0.36, RUST, 6);
  t.bev(1, 0, 3.2, 2.4, AZ - 1.9, 0.7, PIPE_D, 0.15);
  // the shield: the door of a car, window frame and handle still on it
  t.slab([4.4, 5.2, -6.0, -1.3, 3.6], [4.1, 4.8, -6.0, -1.3, 9.0], TEAL);
  t.slab([4.4, 5.2, 1.3, 6.0, 3.6], [4.1, 4.8, 1.3, 6.0, 9.0], TEAL);
  t.box(4.6, 0, 0.6, 2.6, 3.6, 3.4, TEAL_D);
  for (const y of [-5.8, -1.5, 1.5, 5.8]) t.tube([4.4, y, 9.0], [3.6, y * 0.92, 12.0], 0.3, 0.3, TEAL_D, 6);
  for (const s of [-1, 1]) t.tube([3.6, s * 1.4, 12.0], [3.6, s * 5.34, 12.0], 0.3, 0.3, TEAL_D, 6);
  t.box(5.05, 3.6, 0.2, 1.6, 7.6, 0.45, CREAM); // the door handle
  t.box(4.95, -3.6, 0.2, 4.2, 5.4, 1.1, sh.C); t.box(4.95, 3.6, 0.2, 4.2, 5.4, 1.1, sh.C);
  for (const [y, z] of [[-4.4, 7.6], [-2.6, 4.6], [2.4, 7.0]]) t.tube([4.95, y, z], [5.15, y, z], 0.34, 0.34, PAL.BLACK, 6); // bullet holes
  chair(t, MANX - 0.2, 0);
  t.flush(tg, mat);
  const heavy = lv > 1 ? heavyGun('mg', 'cartel', { S, mat, sh, gun, z: AZ }) : null; // from level 2 on another weapon (model-fort-heavy.js)
  if (!heavy) {
    const r = parts(S);
    r.bev(0.4, 0, 7.4, 2.1, AZ - 1.1, 2.3, PAL.GUN, 0.25); // a long receiver
    r.bev(1.0, 0, 4.4, 1.5, AZ + 1.2, 0.45, PAL.STEEL, 0.12);
    r.bev(-3.6, 0, 0.8, 2.7, AZ - 0.9, 1.8, PAL.BLACK, 0.15);
    for (const s of [-1, 1]) { r.tube([-4.0, s * 0.7, AZ], [-4.9, s * 1.35, AZ], 0.28, 0.28, PAL.STEEL, 5); r.tube([-4.9, s * 1.35, AZ - 0.8], [-4.9, s * 1.35, AZ + 1.0], 0.42, 0.42, PAL.BLACK, 6); }
    r.tube([4.1, 0, AZ], [7.6, 0, AZ], 0.9, 0.9, PAL.STEEL, 8); for (let i = 0; i < 4; i++) r.tube([4.6 + i * 0.75, 0, AZ], [4.9 + i * 0.75, 0, AZ], 1.02, 1.02, PAL.BLACK, 8);
    r.tube([7.6, 0, AZ], [13.4, 0, AZ], 0.52, 0.46, PAL.GUN, 8); r.tube([13.4, 0, AZ], [14.8, 0, AZ], 0.72, 0.64, PAL.STEEL, 8); r.tube([14.8, 0, AZ], [14.86, 0, AZ], 0.34, 0.34, PAL.BLACK, 6);
    r.tube([7.8, 0, AZ], [8.6, 0, AZ], 0.95, 0.95, TAPE, 8); // tape round the barrel
    r.tube([2.4, 0, AZ + 1.4], [2.4, 0, AZ + 2.6], 0.22, 0.22, PAL.BLACK, 5); r.tube([-2.2, 0, AZ + 1.6], [-1.0, 0, AZ + 1.6], 0.75, 0.75, PAL.BLACK, 8); // a hunting optic
    r.flush(gun, mat);
  }
  const bp = parts(S);
  ammoBelt(bp, [[1.0, -6.0, GZ + 3.4], [0.9, -4.9, 5.0], [0.6, -3.7, 6.4], [0.3, -2.4, 7.7], [0.1, -1.3, AZ + 0.1]], 10);
  bp.flush(belt, mat);
  belt.visible = !heavy; // the heavy guns feed from their own can, drum or pan
  const { d, lean } = seatGunner({ tg, mat, S, sh, crew, x: MANX, seatTop: GZ + 3.0, grips: [[-4.9, 1.35, AZ], [-4.9, -1.35, AZ]] });
  if (lv > 1) levelCartel({ lv, kind: 'mg', compact, base, tg, mat, S, sh });
  const shake = mgPose(lean, belt, S);
  const pose = (u = {}, t = 0) => { shake(u); if (heavy && (u.rc || 0) > 0.02) heavy.spin.rotation.x = t / 30; }; // the barrels of the home-made gatling turn while it fires
  pose();
  return { nest: { base, tg, gun, ...(heavy && { one: !!heavy.one, muzzles: heavy.muzzles, backs: heavy.backs }) }, crew: [d], pose, variant: heavy ? 'cartel2' : 'cartel' };
}

export function pakCartel({ g, mat, S, sh, compact = false, lv = 1, crew = '' }) {
  const TY = 2.5, TZ = 9.6, TX0 = -4.6, TX1 = 12.6;
  const base = new THREE.Group(), tg = new THREE.Group(), gun = new THREE.Group();
  g.add(base, tg); tg.add(gun);
  const b = parts(S);
  if (compact) { b.bev(0, 0, 18, 16, 0, GZ, '#6f6b62', 0.4); for (let i = 0; i < 2; i++) pipeRocket(b, [-8, -7 + i * 2.2, GZ + 0.9], sh); }
  else {
    ground(b, 15, DIRT, DIRT_D, GRAVEL, 14);
    b.disc(-8, 0, GZ + 0.2, 0.08, 4.6, OIL, 10);
    blocks(b, 12.4, 1.75, 3, 8);
    for (const a of [-2.15, 2.15]) stack(b, Math.cos(a) * 12.4, Math.sin(a) * 12.4, 3, 2.8);
    b.at(-11.6, 9.8, 0.3, GZ, (q) => { q.bev(0, 0, 9.4, 6, 0, 2.2, PAL.WOOD_D, 0.18); for (let i = 0; i < 3; i++) pipeRocket(q, [-3.8, -1.9 + i * 1.9, 3.0], sh); });
    drum(b, -11.6, -9, GZ, RUST, 2.6, 6); cashBag(b, -6, -13, 0.2);
    pennant(b, -4, -13.6, 18, sh.C, PIPE_D);
    for (const a of [-0.9, 0.9]) b.at(Math.cos(a) * 12.4, Math.sin(a) * 12.4, a, GZ + 7.5, (q) => q.box(0, 0, 2.4, 4.6, 0, 0.35, sh.C));
  }
  b.flush(base, mat);
  const t = parts(S);
  for (const s of [-1, 1]) {
    roadWheel(t, 0.4, s * 5.6, GZ + 3.2, 3.2, s > 0 ? CREAM : RUST, '#1f201d', 1.8); // two wheels of two different cars
    t.tube([0, s * 1.2, 4.6], [-7.8, s * 4.6, GZ + 0.4], 0.55, 0.45, RUST, 4);
    t.bev(-8, s * 4.7, 2.4, 2.4, GZ, 0.45, PIPE_D, 0.08);
  }
  t.tube([0.4, -5.4, GZ + 3.2], [0.4, 5.4, GZ + 3.2], 0.45, 0.45, PIPE_D, 8);
  t.tube([0, 0, GZ + 3.4], [0, 0, TZ - 2.2], 1.0, 0.85, PIPE, 8);
  t.bev(0, 0, 5.4, 8.4, TZ - 2.3, 0.8, RUST, 0.12);
  // the shield: a plate cut from a car roof, ragged top
  t.slab([4.8, 5.6, -6.2, -4.2, 3.6], [4.2, 4.9, -6.2, -4.2, 11.6], ROSE); t.slab([4.8, 5.6, 4.2, 6.2, 3.6], [4.2, 4.9, 4.2, 6.2, 10.2], ROSE);
  t.slab([4.9, 5.6, -4.2, 4.2, 3.6], [4.5, 5.2, -4.2, 4.2, 7.4], ROSE);
  t.box(5.5, 0, 0.2, 8.0, 5.0, 1.0, sh.C);
  for (const [y, z] of [[-5.2, 8.6], [-5.0, 5.0], [5.2, 6.8], [1.8, 4.6]]) t.tube([5.3, y, z], [5.7, y, z], 0.34, 0.34, PAL.BLACK, 6);
  chair(t, -10.4, 0);
  t.flush(tg, mat);
  const heavy = lv > 1 ? heavyGun('pak', 'cartel', { S, mat, sh, gun, z: TZ }) : null; // from level 2 on another weapon (model-fort-heavy.js)
  if (!heavy) {
    const r = parts(S);
    for (const s of [-1, 1]) {
      const y = s * TY;
      r.tube([TX0, y, TZ], [TX1, y, TZ], 1.35, 1.35, s > 0 ? PIPE : RUST, 10); // two pipes that were not bought together
      r.tube([TX0 - 0.9, y, TZ], [TX0, y, TZ], 1.6, 1.4, PIPE_D, 8); r.tube([TX0 - 0.96, y, TZ], [TX0 - 0.9, y, TZ], 1.0, 1.0, PAL.BLACK, 8);
      r.tube([TX1 - 0.9, y, TZ], [TX1 + 0.1, y, TZ], 1.58, 1.58, PIPE_D, 10); r.tube([TX1 + 0.1, y, TZ], [TX1 + 0.16, y, TZ], 1.05, 1.05, PAL.BLACK, 8);
      for (const x of [-1.6, 6.4]) r.tube([x, y, TZ], [x + 1.1, y, TZ], 1.48, 1.48, TAPE, 10);
      r.tube([3.0, y, TZ], [3.8, y, TZ], 1.46, 1.46, sh.C, 10);
    }
    for (const x of [-3.0, 8.4]) r.bev(x, 0, 1.0, TY * 2 + 1.4, TZ - 1.9, 0.6, RUST, 0.1); // welded straps under both pipes
    r.tube([1.0, 0, TZ + 0.2], [1.0, 0, TZ + 2.4], 0.3, 0.3, PIPE_D, 5); r.tube([-1.4, 0, TZ + 2.6], [3.4, 0, TZ + 2.6], 0.75, 0.75, PAL.BLACK, 8); // the optic of a hunting rifle
    r.tube([-5.6, -3.6, 9.2], [-5.6, 3.6, 9.2], 0.34, 0.34, PAL.STEEL, 6); for (const s of [-1, 1]) r.tube([-5.6, s * 2.6, 9.2], [-3.6, s * TY, 9.0], 0.3, 0.3, PAL.STEEL, 5);
    r.flush(gun, mat);
  }
  const tips = heavy ? heavy.tips : [-1, 1].map((s) => {
    const G = new THREE.Group(), p = parts(S), y = s * TY;
    p.tube([TX1 - 1.6, y, TZ], [TX1 + 1.4, y, TZ], 0.95, 0.9, RUST, 8); p.tube([TX1 + 0.4, y, TZ], [TX1 + 1.0, y, TZ], 1.0, 0.98, sh.C, 8);
    p.tube([TX1 + 1.4, y, TZ], [TX1 + 3.6, y, TZ], 0.9, 0.15, PIPE_D, 8);
    p.flush(G, mat); gun.add(G);
    return G;
  });
  const { d, lean } = seatGunner({ tg, mat, S, sh, crew, x: -10.4, seatTop: GZ + 3.0, grips: [[-5.6, 2.4, 9.2], [-5.6, -2.4, 9.2]] });
  if (lv > 1) levelCartel({ lv, kind: 'pak', compact, base, tg, mat, S, sh });
  const CD = UNITS.pak ? UNITS.pak.cd : 2.4;
  let fired = -1, lastCd = 0, next = 0;
  const pose = (u = {}) => {
    const k = u.rc || 0, cd = u.cd || 0;
    if (cd > lastCd + 0.5) { fired = next; next = (next + 1) % tips.length; }
    lastCd = cd;
    lean.rotation.z = 0.14 * k; lean.rotation.x = -0.05 * k;
    const empty = fired >= 0 && cd > Math.min(1, CD * 0.4);
    tips.forEach((G, i) => { G.visible = !(empty && i === fired); });
  };
  return { nest: { base, tg, gun, ...(heavy && { one: !!heavy.one, muzzles: heavy.muzzles, backs: heavy.backs }) }, crew: [d], pose, variant: heavy ? 'cartel2' : 'cartel' };
}

export function artCartel({ g, mat, S, sh, compact = false, lv = 1, crew = '' }, scales) {
  const ec = Math.cos(ART_EL), es = Math.sin(ART_EL), PIV = [1.5, 8.6];
  const b = parts(S);
  /** A shell made of a gas bottle with a welded nose and fins, standing. */
  const bottle = (q, x, y, z, col) => { q.disc(x, y, z + 1.2, 4.4, 1.25, col, 10); q.disc(x, y, z + 5.6, 1.2, 1.25, PIPE_D, 10, 0.35); for (const a of [0, 1.57, 3.14, 4.71]) q.hull([[x, y, z], [x, y, z + 1.6], [x + Math.cos(a) * 1.7, y + Math.sin(a) * 1.7, z], [x + Math.cos(a + 0.12) * 1.1, y + Math.sin(a + 0.12) * 1.1, z + 0.4]], PIPE); };
  if (compact) { b.bev(0, 0, 25, 23, 0, GZ, '#6f6b62', 0.5); for (let i = 0; i < 3; i++) bottle(b, -10 + i * 3, 9, GZ, i % 2 ? BLUE : RUST); }
  else {
    ground(b, 26, DIRT, DIRT_D, GRAVEL, 22);
    b.disc(-9, 1, GZ + 0.2, 0.08, 6, OIL, 10);
    for (let i = -3; i <= 3; i++) { // a ring of tyre stacks and sheets of tin between them
      const a = i * 0.64;
      stack(b, Math.cos(a) * 22.4, Math.sin(a) * 22.4, i % 2 ? 4 : 3, 3.4);
      if (i < 3) { const m = a + 0.32; b.at(Math.cos(m) * 22, Math.sin(m) * 22, m, GZ, (q) => { q.box(0, 0, 0.5, 7.6, 0, 6.2 - (i % 2 ? 1 : 0), i % 2 ? TIN : RUST); for (let k = -3; k <= 3; k++) q.tube([-0.3, k * 1.1, 0], [-0.3, k * 1.1, 6 - (i % 2 ? 1 : 0)], 0.3, 0.3, TIN_D, 5); }); }
    }
    for (let i = 0; i < 6; i++) bottle(b, -16 + i * 2.8, 15.4 - i * 0.7, GZ, [BLUE, RUST, TEAL_D][i % 3]);
    for (let i = 0; i < 5; i++) cinder(b, -15 + (i % 3) * 3, -14.6 - Math.floor(i / 3) * 0.6, GZ + Math.floor(i / 3) * 2.5, 0.2);
    drum(b, -20.4, -4, GZ, BLUE, 2.9, 7); drum(b, -19.4, 2.6, GZ, ROSE, 2.9, 7);
    b.at(-9, -19, 0.35, GZ, (q) => { q.bev(0, 0, 7.6, 4.6, 0.8, 3.6, '#8a6a34', 0.4); q.disc(2.4, 0, 4.4, 1.3, 1.1, PIPE_D, 8); q.box(-1.6, 2.35, 3, 0.3, 1.8, 1.6, PAL.BLACK); for (const x of [-3, 3]) q.tube([x, -2.4, 0.8], [x, 2.4, 0.8], 0.8, 0.8, PAL.BLACK, 7); }); // the generator
    cashBag(b, -21.6, 9, 0.6); cooler(b, -13, 18.6, -0.4);
    pennant(b, -19, -16.5, 21, sh.C, PIPE_D, 8);
    for (const a of [-0.64, 0.64]) b.disc(Math.cos(a) * 22.4, Math.sin(a) * 22.4, GZ + 7.2, 0.3, 2.4, sh.C, 8);
  }
  b.flush(g, mat);
  const tg = new THREE.Group(); tg.position.set(-S, 0, 0); g.add(tg);
  const t = parts(S, -1), A = (s, o = 0) => [PIV[0] + s * ec - o * es, 0, PIV[1] + s * es + o * ec];
  for (const s of [-1, 1]) {
    roadWheel(t, 0.8, s * 8.4, GZ + 5.4, 5.4, s > 0 ? RUST : CREAM, '#1f201d', 3.2); // the wheels of a truck
    t.tube([-0.5, s * 3.2, 3.6], [-16.4, s * 7.4, 1.6], 1.3, 1.3, RUST, 4); // square beams as trails
    t.bev(-17, s * 7.6, 3.4, 4.6, GZ, 1.0, PIPE_D, 0.1);
    t.tube([-9, s * 5.4, 2.6], [-9, 0, 2.8], 0.5, 0.5, PIPE, 6);
    const y0 = s * 2.7, y1 = s * 3.8;
    t.hull([[-5, 2.4], [6.4, 2.4], [2.6, 10.6], [0.2, 10.8]].flatMap(([x, z]) => [[x, y0, z], [x, y1, z]]), s > 0 ? PIPE : PIPE_D);
    for (const [x, z] of [[-3.6, 3.2], [4.6, 3.2], [1.6, 8.6]]) t.tube([x, y1, z], [x, s * 4.3, z], 0.5, 0.5, PAL.BRASS, 6);
    t.slab([5.0, 5.9, s * 4.2, s * 8.0, 6.6], [3.6, 4.4, s * 4.2, s * 7.4, 14.4 - (s > 0 ? 1.6 : 0)], s > 0 ? TEAL : ROSE); // plates of different origin
    t.box(4.45, s * 6, 0.4, 3.2, 10.6, 1.2, sh.C);
  }
  t.tube([0.8, -8.2, GZ + 5.4], [0.8, 8.2, GZ + 5.4], 0.9, 0.9, PIPE_D, 8);
  t.tube([PIV[0], -4.4, PIV[1]], [PIV[0], 4.4, PIV[1]], 1.1, 1.1, PAL.STEEL, 8);
  t.tube([5.8, 0, GZ + 0.2], [5.4, 0, 3.4], 1.5, 1.5, RUST, 8); t.tube([5.4, 0, 3.4], A(8.5, -2.4), 0.8, 0.8, PAL.STEEL, 8); // a lorry jack holds the barrel up
  t.disc(5.8, 0, GZ, 0.6, 2.6, PIPE_D, 8);
  t.tube([-1.5, 3.8, 9.4], [-1.5, 5.4, 9.4], 0.42, 0.42, PAL.STEEL, 6); t.tube([-1.5, 5.4, 9.4], [-1.5, 5.9, 9.4], 2.0, 2.0, RUST, 10); // a steering wheel to lay the gun
  t.crate(-10, -6.5, 0.6, 0.3, 4.6, 5, 2.6);
  t.flush(tg, mat);
  const bg = new THREE.Group(); tg.add(bg);
  const r = parts(S, -1), up = parts(S, -1);
  if (lv > 1) howitzerUp('cartel', lv, { r, t: up, sh, A }); // level 2 and 3: a longer, heavier gun (model-fort-howitzer.js)
  else {
    r.tube(A(-5.2), A(-1.0), 3.0, 3.0, PIPE_D, 10); r.tube(A(-6.0), A(-5.2), 2.2, 2.6, RUST, 10); // the welded end of the pipe
    r.tube(A(-1.0), A(27), 2.1, 2.1, PIPE, 12);
    for (const s0 of [-0.6, 7.6, 16.4, 25.4]) { r.tube(A(s0), A(s0 + 1.1), 2.6, 2.6, RUST, 12); for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3, c = A(s0 - 0.2, Math.cos(a) * 2.4), e = A(s0 + 1.3, Math.cos(a) * 2.4); r.tube([c[0], Math.sin(a) * 2.4, c[2]], [e[0], Math.sin(a) * 2.4, e[2]], 0.32, 0.32, PAL.BRASS, 5); } } // bolted flanges
    r.tube(A(12), A(14.4), 2.24, 2.24, sh.C, 12);
    r.tube(A(27), A(27.14), 1.5, 1.5, PAL.BLACK, 10);
  }
  r.flush(bg, mat); up.flush(tg, mat);
  const layer = standMan({ tg, mat, S, sh, crew, x: -7.0, y: 7.4, ang: -0.35, grip: [[4.4, 0.4, 9.4], [4.4, -1.0, 8.4]] });
  const drop = 4.4, loader = standMan({ tg, mat, S, sh, crew, x: -9, y: -6.5, z: 0.6 - drop, ang: 0.3, grip: [[3.6, 1, 8.6 + drop], [3.6, -1, 8.6 + drop]] });
  for (const l of loader.d.legs) { l.hip.rotation.z = 1.4; l.knee.rotation.z = -0.55; l.foot.rotation.z = -0.85; l.hip.rotation.y = -0.28 * l.side; }
  const held = new THREE.Group(), rc = parts(S);
  rc.tube([-3.2, 0, 0], [2.0, 0, 0], 1.1, 1.1, RUST, 10); rc.tube([2.0, 0, 0], [3.4, 0, 0], 1.1, 0.3, PIPE_D, 10); rc.tube([0.4, 0, 0], [1.2, 0, 0], 1.18, 1.18, sh.C, 10); rc.flush(held, mat);
  held.scale.setScalar(shellScale(lv)); held.position.set(3.4 * S, (8.4 + drop) * S, 0); held.rotation.y = Math.PI / 2; loader.lean.add(held);
  const CD = UNITS.mor.cd;
  const pose = (u, t2, m = {}) => {
    const k = flinchAt(m.shot ?? -1), since = m.shot >= 0 ? m.shot : u.cd > 0 ? CD - u.cd : 99;
    layer.lean.rotation.z = 0.2 * k; layer.lean.rotation.x = -0.12 * k; loader.lean.rotation.z = -0.22 * k; held.visible = !(since < 1.1);
  };
  if (lv > 1) levelCartel({ lv, kind: 'mor', compact, base: g, tg, mat, S, sh });
  if (lv > 1 && !compact) grow(g, lv, scales);
  return { tg, bg, ec, es, piv: [(PIV[0] + 1) * S, PIV[1] * S], pose, crew: [layer.d, loader.d], variant: lv > 1 ? 'cartel' + lv : 'cartel' }; // its own muzzle per level (shot-fx.js)
}

/** Level 2: road barriers of concrete and a plate from a lorry door on the gun. Level 3: a roof of corrugated tin on scaffold tubes and a floodlight. */
export function levelCartel({ lv, kind, compact, base, tg, mat, S, sh }) {
  const R = compact ? 9 : kind === 'mor' ? 26 : 15.2, b = parts(S);
  if (compact) { for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) cinder(b, i * 5.4, s * 11.4, GZ, 0); if (lv >= 3) for (const s of [-1, 1]) for (const i of [-0.5, 0.5]) cinder(b, i * 5.4, s * 11.4, GZ + 2.5, 0); }
  else for (let i = -1; i <= 1; i++) {
    const a = i * 0.6, w = R * 0.25;
    b.at(Math.cos(a) * R, Math.sin(a) * R, a, GZ, (q) => { // a road barrier: wide foot, narrow top
      q.profile([[-2.2, 0], [2.2, 0], [2.2, 1.1], [0.95, 2.6], [-0.95, 2.6], [-2.2, 1.1]], -w, w, '#a39e93');
      q.slab([-0.95, 0.95, -w, w, 2.4], [-0.65, 0.65, -w, w, lv >= 3 ? 7.6 : 5.6], '#b0ab9f');
      for (const y of [-w * 0.55, w * 0.55]) q.box(0.95, y, 0.2, w * 0.5, 3.0, 1.2, sh.C);
    });
  }
  if (lv >= 3) {
    const lx = -R * 0.72, ly = -R * 0.64;
    b.tube([lx, ly, GZ], [lx, ly, 25], 0.4, 0.3, PIPE, 6);
    b.bev(lx + 0.6, ly, 1.6, 3.2, 24, 2.0, PIPE_D, 0.2); b.box(lx + 1.45, ly, 0.2, 2.6, 24.3, 1.4, '#e8d9a0'); b.box(lx, ly, 1.2, 1.2, 26, 0.8, sh.C);
    if (kind !== 'mor') {
      const px = R * 0.62, py = R * 0.72, z = compact ? 17 : 18.5;
      for (const [x, y] of [[px, py], [px, -py], [-px, py], [-px, -py]]) b.tube([x, y, GZ], [x, y, z + (x > 0 ? 1.6 : 0)], 0.42, 0.42, PIPE, 6);
      for (let i = 0; i < 6; i++) { // overlapping sheets, one of them rusty
        const y = -py - 1 + (i * (py * 2 + 2)) / 6, w = (py * 2 + 2) / 6 + 0.6;
        b.slab([-px - 2, px + 2, y, y + w, z + (i % 2) * 0.25], [-px - 2, px + 2, y, y + w, z + 0.45 + (i % 2) * 0.25], i === 2 ? RUST : i % 2 ? TIN : TIN_D);
        for (let k = 1; k < 4; k++) b.tube([-px - 2, y + (k * w) / 4, z + 0.55 + (i % 2) * 0.25], [px + 2, y + (k * w) / 4, z + 0.55 + (i % 2) * 0.25], 0.22, 0.22, TIN_D, 4);
      }
      flatTyre(b, -px * 0.3, py * 0.3, z + 0.9, 2.4, '#1d1d1b', 1.4); // a tyre weighs the roof down
      b.box(px + 2.1, 0, 0.3, py * 1.3, z - 0.6, 1.3, sh.C);
    }
  }
  b.flush(base, mat);
  if (kind === 'mor') return;
  const t = parts(S), big = lv >= 3 ? 1.25 : 1, sx = kind === 'mg' ? 5.4 : 6.0, w = (kind === 'mg' ? 6 : 7) * big, z0 = 2.6, h = (kind === 'mg' ? 5 : 6) * big;
  t.box(sx, 0, 0.7, w * 1.7, z0, h * 0.62, BLUE);
  for (let i = -3; i <= 3; i++) t.tube([sx + 0.45, i * w * 0.24, z0 + 0.3], [sx + 0.45, i * w * 0.24, z0 + h * 0.6], 0.24, 0.24, TIN_D, 4);
  t.box(sx + 0.45, 0, 0.2, w * 1.5, z0 + h * 0.62, 0.8, sh.C);
  t.flush(tg, mat);
}
