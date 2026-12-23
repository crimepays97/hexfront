// model-fort-krasny.js - the emplacements of Krasny Vektor (Bene 23.12.2026: "rustic"): timber parapets and banked earth, a
// water-cooled Maxim on its small wheeled mount with a shield, a wheeled recoilless gun, and a field howitzer with solid wheels
// and a broad shield behind a log revetment. Higher levels: more timber and riveted plate, then a dugout roof of logs.
// Same interface as model-mg.js, model-pak.js and model-artillery.js. Looks only; the AI chose the details.
import * as THREE from 'three';
import { ART_EL, UNITS } from './sim.js';
import { parts, PAL } from './model-parts.js';
import { heavyGun } from './model-fort-heavy.js';
import { flinchAt } from './tank-recoil.js';
import { howitzerUp, shellScale } from './model-fort-howitzer.js';
import { GZ, seatGunner, standMan, ground, log, stone, spokedWheel, roadWheel, drum, pennant, brass, ammoBelt, mgPose, grow } from './model-fort-kit.js';

const LOG = '#6e5334', LOG_D = '#57412a', CUT = '#a8865a', EARTH = '#8b6e48', EARTH_D = '#765c3c', STRAW = '#b59a5c';
const GRN = '#47543a', GRN_D = '#343e2b', GRN_L = '#5d6a48';

/** Logs stacked along an arc of radius R from -span to span, `rows` high, `seg` straight runs; `gap` leaves the middle of the top row open. */
function wall(b, R, span, rows, seg, r = 1.3, gap = false) {
  for (let i = 0; i < seg; i++) {
    const a0 = -span + (2 * span * i) / seg, a1 = -span + (2 * span * (i + 1)) / seg;
    const p = (a, z, over) => [Math.cos(a) * R + Math.cos(a + Math.PI / 2) * over, Math.sin(a) * R + Math.sin(a + Math.PI / 2) * over, z];
    for (let row = 0; row < rows; row++) {
      if (gap && row === rows - 1 && Math.abs((a0 + a1) / 2) < 0.1) continue;
      const z = GZ + r + row * r * 1.82, out = (row + i) % 2 ? 0.9 : -0.2; // the ends cross over each other at the corners
      log(b, p(a0, z, -out), p(a1, z, out), r, (row + i) % 2 ? LOG : LOG_D, CUT);
    }
    b.tube([Math.cos(a0) * (R + r + 0.3), Math.sin(a0) * (R + r + 0.3), 0], [Math.cos(a0) * (R + r), Math.sin(a0) * (R + r), GZ + rows * r * 1.9 + 1.2], 0.55, 0.45, LOG_D, 6); // a stake that holds the timber
    const m = (a0 + a1) / 2, w = (R * (a1 - a0)) / 2 - 0.4; // earth banked up against the outside
    b.at(Math.cos(m) * (R + r), Math.sin(m) * (R + r), m, 0, (q) => q.slab([0, 3.2, -w, w, 0], [0, 0.7, -w * 0.9, w * 0.9, rows * r * 1.25], i % 2 ? EARTH : EARTH_D));
  }
}

/** A wooden ammunition box with rope handles. */
const box = (b, x, y, z, ang, l = 6, w = 3.8, h = 2.8) => b.at(x, y, ang, z, (q) => {
  q.bev(0, 0, l, w, 0, h, PAL.WOOD, 0.18); q.box(0, 0, l + 0.3, w + 0.3, h - 0.7, 0.4, PAL.WOOD_D);
  for (const s of [-1, 1]) q.tube([s * (l / 2 + 0.1), -0.9, h * 0.55], [s * (l / 2 + 0.1), 0.9, h * 0.55], 0.28, 0.28, STRAW, 6);
});

/** A small cooking fire with a kettle on a stick. */
function fire(b, x, y) {
  for (let i = 0; i < 7; i++) stone(b, x + Math.cos(i * 0.9) * 2.2, y + Math.sin(i * 0.9) * 2.2, GZ, 0.75, i + 3, '#77695a');
  b.disc(x, y, GZ, 0.35, 1.4, '#3a2a1e', 8); b.disc(x, y, GZ + 0.35, 0.25, 0.8, '#c8642a', 7);
  for (const s of [-1, 1]) b.tube([x, y + s * 2.4, GZ], [x, y + s * 2.4, GZ + 5], 0.22, 0.18, LOG_D, 5);
  b.tube([x, y - 2.5, GZ + 4.8], [x, y + 2.5, GZ + 4.8], 0.2, 0.2, PAL.STEEL, 5);
  b.disc(x, y, GZ + 2.2, 1.7, 1.15, '#2b2e2c', 8, 0.95); b.tube([x, y, GZ + 3.9], [x, y, GZ + 4.7], 0.12, 0.12, PAL.STEEL, 4);
  b.tube([x + 1.0, y, GZ + 2.9], [x + 2.0, y, GZ + 3.6], 0.25, 0.18, '#2b2e2c', 5);
}

/** The Maxim, pointing along +x, bore at height z: receiver, fluted water jacket, filler cap, muzzle booster, grips, sight. */
function maximGun(r, z, sh) {
  r.bev(0, 0, 6.2, 2.2, z - 1.2, 2.3, GRN_D, 0.3);
  r.slab([-2.8, 2.8, -0.85, 0.85, z + 1.1], [-2.4, 2.4, -0.6, 0.6, z + 1.45], PAL.STEEL);
  r.bev(-3.4, 0, 0.8, 2.8, z - 1.0, 1.9, PAL.BLACK, 0.15);
  r.tube([2.6, 0, z], [8.8, 0, z], 1.2, 1.2, GRN, 10);
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; r.tube([3.0, Math.cos(a) * 1.22, z + Math.sin(a) * 1.22], [8.4, Math.cos(a) * 1.22, z + Math.sin(a) * 1.22], 0.16, 0.16, GRN_L, 4); } // the flutes of the jacket
  for (const [x0, x1] of [[2.4, 3.0], [8.4, 9.2]]) r.tube([x0, 0, z], [x1, 0, z], 1.45, 1.45, PAL.STEEL, 10);
  r.tube([5.0, 0, z], [5.9, 0, z], 1.42, 1.42, sh.C, 10); // team band
  r.disc(6.9, 0, z + 1.2, 0.7, 0.75, PAL.STEEL, 8); r.disc(6.9, 0, z + 1.9, 0.25, 0.55, PAL.BRASS, 8); // the wide filler cap
  r.tube([9.2, 0, z], [10.4, 0, z], 0.5, 0.5, PAL.GUN, 8); r.tube([10.4, 0, z], [12, 0, z], 0.82, 0.68, PAL.STEEL, 8); r.tube([12, 0, z], [12.06, 0, z], 0.34, 0.34, PAL.BLACK, 6);
  r.tube([8.6, 0, z + 1.3], [8.6, 0, z + 2.3], 0.26, 0.22, PAL.GUN, 5);
  for (const s of [-1, 1]) { r.tube([-3.6, s * 0.7, z + 0.1], [-4.6, s * 1.35, z + 0.3], 0.3, 0.3, PAL.GUN, 6); r.tube([-4.6, s * 1.35, z - 0.3], [-4.6, s * 1.35, z + 1.0], 0.45, 0.45, PAL.WOOD_D, 6); }
  r.tube([-0.6, 0.6, z + 1.4], [-0.8, 0.6, z + 3.0], 0.24, 0.24, PAL.GUN, 5); r.box(-0.75, 0.6, 0.7, 0.55, z + 2.4, 0.4, PAL.BRASS);
}

/** The small wheeled mount of the Maxim with its shield. */
function maximMount(t, z, sh) {
  for (const s of [-1, 1]) {
    spokedWheel(t, 1.2, s * 3.9, GZ + 2.6, 2.6, GRN_D, PAL.GUN);
    t.tube([1.2, s * 1.4, z - 3.4], [-6.2, s * 1.9, GZ + 0.35], 0.42, 0.36, GRN, 6); // the two arms of the trail
    t.tube([1.0, s * 1.2, z - 2.4], [1.0, s * 1.2, z - 0.4], 0.45, 0.45, GRN_D, 6);
    // the shield: two plates beside the jacket, a sloped top
    t.slab([4.0, 4.7, s * 1.45, s * 4.6, z - 3.0], [3.6, 4.2, s * 1.45, s * 4.2, z + 2.2], GRN);
    t.slab([3.6, 4.2, s * 1.45, s * 4.2, z + 2.2], [2.8, 3.3, s * 1.6, s * 3.4, z + 3.3], GRN_L);
    for (const [y, h] of [[1.9, -2.5], [4.1, -2.5], [1.9, 1.6], [3.8, 1.6]]) t.tube([4.7, s * y, z + h], [4.95, s * y, z + h], 0.22, 0.22, PAL.STEEL, 5);
  }
  t.tube([1.2, -4.0, GZ + 2.6], [1.2, 4.0, GZ + 2.6], 0.35, 0.35, PAL.STEEL, 6); // axle
  t.bev(1.0, 0, 3.0, 2.8, z - 1.9, 0.6, GRN_D, 0.15);
  t.tube([-6.2, -1.9, GZ + 0.35], [-6.2, 1.9, GZ + 0.35], 0.32, 0.32, GRN_D, 6);
  t.box(4.2, 0, 0.3, 2.6, z + 1.5, 0.7, sh.C); // team stripe over the slot
}

export function mgKrasny({ g, mat, S, sh, compact = false, lv = 1, crew = '' }) {
  const AZ = 8.2, MANX = -8.6;
  const base = new THREE.Group(), tg = new THREE.Group(), gun = new THREE.Group(), belt = new THREE.Group();
  g.add(base, tg); tg.add(gun, belt);
  const b = parts(S);
  if (compact) { for (let i = -2; i <= 2; i++) b.bev(-1, i * 3, 17, 2.8, 0, GZ, i % 2 ? PAL.WOOD : PAL.WOOD_D, 0.12); box(b, -6, 7.4, GZ, 0.2, 4.6, 3, 2.4); }
  else {
    ground(b, 15, EARTH, EARTH_D, STRAW, 16);
    wall(b, 11.6, 2.1, 3, 5, 1.25, true);
    for (const s of [-1, 1]) b.bag(Math.cos(s * 0.42) * 11.6, Math.sin(s * 0.42) * 11.6, GZ + 7.1, s * 0.42 + Math.PI / 2, PAL.BAG_D, 6.2, 3.6, 2.2);
    box(b, -12, 6.6, GZ, 0.4); box(b, -12.2, 6.7, GZ + 2.8, 0.55, 5.4, 3.6, 2.4); box(b, -12.6, -5.8, GZ, -0.3);
    drum(b, -6.5, 12.6, GZ, '#6b512c', 2.3, 5.6);
    fire(b, -11.5, -11.2);
    brass(b, -1, 4.4, 10);
    pennant(b, -7, -13.6, 19, sh.C);
    for (const an of [-1.25, 1.25]) b.at(Math.cos(an) * 11.6, Math.sin(an) * 11.6, an, GZ + 7.0, (q) => q.box(0, 0, 2.6, 4.6, 0, 0.35, sh.C));
  }
  box(b, 1.0, -6.6, GZ, 0.05, 5, 3, 2.8); b.box(1.0, -6.6, 4.2, 2.2, GZ + 2.5, 0.4, PAL.BRASS);
  b.flush(base, mat);
  const t = parts(S);
  maximMount(t, AZ, sh);
  t.bev(MANX - 0.2, 0, 4.4, 5, GZ, 2.6, PAL.WOOD, 0.2); t.box(MANX - 0.2, 0, 4.8, 5.4, GZ + 2.6, 0.4, PAL.WOOD_D);
  t.flush(tg, mat);
  const heavy = lv > 1 ? heavyGun('mg', 'krasny', { S, mat, sh, gun, z: AZ }) : null; // from level 2 on another weapon (model-fort-heavy.js)
  if (!heavy) { const r = parts(S); maximGun(r, AZ, sh); r.flush(gun, mat); }
  const bp = parts(S);
  ammoBelt(bp, [[1.0, -6.2, GZ + 3.2], [0.9, -5.0, 4.8], [0.6, -3.8, 6.2], [0.3, -2.5, 7.5], [0.1, -1.3, AZ + 0.1]], 10, '#b59a5c'); // a canvas belt
  bp.flush(belt, mat);
  belt.visible = !heavy; // the heavy guns feed from their own can, drum or pan
  const { d, lean } = seatGunner({ tg, mat, S, sh, crew, x: MANX, grips: [[-4.6, 1.35, AZ + 0.3], [-4.6, -1.35, AZ + 0.3]] });
  if (lv > 1) levelKrasny({ lv, kind: 'mg', compact, base, tg, mat, S, sh });
  const pose = mgPose(lean, belt, S);
  pose();
  return { nest: { base, tg, gun, ...(heavy && { one: !!heavy.one, muzzles: heavy.muzzles, backs: heavy.backs }) }, crew: [d], pose, variant: heavy ? 'krasny2' : 'krasny' };
}

/** A recoilless round with fins, lying along dir from p. */
function round(b, p, sh, dir = [1, 0, 0]) {
  const at = (s) => [p[0] + dir[0] * s, p[1] + dir[1] * s, p[2] + dir[2] * s];
  b.tube(at(0), at(1.6), 0.35, 0.35, PAL.STEEL, 6); b.tube(at(1.6), at(5.4), 0.85, 0.85, GRN, 8); b.tube(at(5.4), at(6.0), 0.9, 0.9, sh.C, 8); b.tube(at(6.0), at(8.0), 0.85, 0.2, GRN_L, 8);
  b.hull([at(0), at(1.8), [p[0], p[1] - 1.2, p[2]], [p[0], p[1] + 1.2, p[2]]], PAL.STEEL);
}

export function pakKrasny({ g, mat, S, sh, compact = false, lv = 1, crew = '' }) {
  const TZ = 9.4;
  const base = new THREE.Group(), tg = new THREE.Group(), gun = new THREE.Group();
  g.add(base, tg); tg.add(gun);
  const b = parts(S);
  if (compact) { for (let i = -2; i <= 2; i++) b.bev(0, i * 3.2, 18, 3.0, 0, GZ, i % 2 ? PAL.WOOD : PAL.WOOD_D, 0.12); for (let i = 0; i < 2; i++) round(b, [-8, -7 + i * 1.9, GZ + 0.9], sh); }
  else {
    ground(b, 15, EARTH, EARTH_D, STRAW, 14);
    b.disc(-9, 0, GZ + 0.2, 0.08, 4.6, '#5a4630', 10); // scorched ground behind the breech: the back blast
    wall(b, 12.6, 1.85, 2, 5, 1.25);
    b.at(-11.5, 10.4, 0.25, GZ, (q) => { q.bev(0, 0, 10, 6, 0, 2.6, PAL.WOOD, 0.18); for (let i = 0; i < 3; i++) round(q, [-4, -1.9 + i * 1.9, 3.3], sh); });
    box(b, -12.6, -9.4, GZ, -0.2, 9.4, 4.6, 3); box(b, -12.9, -9.6, GZ + 3, 0.1, 8.6, 4, 2.6);
    drum(b, -5, -13, GZ, '#4a4f3a', 2.2, 5.4);
    pennant(b, -3.5, 13.6, 18, sh.C, PAL.WOOD_D, -5);
    for (const an of [-1.1, 1.1]) b.at(Math.cos(an) * 12.6, Math.sin(an) * 12.6, an, GZ + 4.9, (q) => q.box(0, 0, 2.6, 4.8, 0, 0.35, sh.C));
  }
  b.flush(base, mat);
  const t = parts(S);
  for (const s of [-1, 1]) {
    roadWheel(t, 0.6, s * 5.4, GZ + 3.6, 3.6, GRN);
    t.tube([0, s * 1.4, 5.4], [-7.6, s * 4.4, GZ + 0.4], 0.62, 0.5, GRN, 6);
    t.bev(-7.8, s * 4.5, 2.6, 2.4, GZ, 0.55, PAL.STEEL, 0.12);
  }
  t.tube([0.6, -5.2, GZ + 3.6], [0.6, 5.2, GZ + 3.6], 0.5, 0.5, PAL.STEEL, 8);
  t.tube([0, 0, 4.2], [0, 0, TZ - 1.6], 1.3, 1.0, GRN_D, 8);
  t.bev(0, 0, 4.6, 3.6, TZ - 2.0, 0.9, GRN_D, 0.2);
  t.bev(-3.6, 5.0, 3.4, 3.4, GZ, 2.6, PAL.WOOD, 0.18); // the gunner's box beside the tube
  t.flush(tg, mat);
  const heavy = lv > 1 ? heavyGun('pak', 'krasny', { S, mat, sh, gun, z: TZ }) : null; // from level 2 on another weapon (model-fort-heavy.js)
  if (!heavy) {
    const r = parts(S);
    r.tube([-5.8, 0, TZ], [13.2, 0, TZ], 1.2, 1.12, GRN, 10); // the long smooth tube
    r.tube([-6.4, 0, TZ], [-2.0, 0, TZ], 1.75, 1.75, GRN_D, 10); // the chamber
    r.tube([-9.4, 0, TZ], [-6.4, 0, TZ], 2.35, 1.3, PAL.STEEL, 10); r.tube([-9.46, 0, TZ], [-9.4, 0, TZ], 1.6, 1.6, PAL.BLACK, 10); // the flared nozzle
    r.tube([-6.6, 0, TZ], [-6.2, 0, TZ], 1.95, 1.95, PAL.BRASS, 10);
    r.tube([12.4, 0, TZ], [13.4, 0, TZ], 1.34, 1.34, PAL.STEEL, 10); r.tube([13.4, 0, TZ], [13.46, 0, TZ], 0.85, 0.85, PAL.BLACK, 8);
    for (const x of [1.6, 8.2]) r.tube([x, 0, TZ], [x + 0.9, 0, TZ], 1.36, 1.36, sh.C, 10);
    r.bev(-0.2, 2.1, 3.4, 1.3, TZ + 0.3, 2.0, PAL.BLACK, 0.2); r.tube([1.5, 2.1, TZ + 1.4], [2.8, 2.1, TZ + 1.4], 0.65, 0.65, PAL.GUN, 8); r.tube([-1.9, 2.1, TZ + 1.4], [-2.8, 2.1, TZ + 1.4], 0.45, 0.6, PAL.BLACK, 8); // the sight
    r.tube([-1.4, 1.2, TZ - 1.2], [-1.4, 3.0, TZ - 1.6], 0.3, 0.3, PAL.STEEL, 5); r.tube([-1.4, 3.0, TZ - 1.6], [-1.4, 3.4, TZ - 1.65], 1.1, 1.1, PAL.BLACK, 8); // the laying wheel
    r.flush(gun, mat);
  }
  const { d, lean } = seatGunner({ tg, mat, S, sh, crew, x: -3.8, y: 5.0, grips: [[0, 2.8, TZ + 0.6], [-1.4, 3.6, TZ - 1.6]] });
  if (lv > 1) levelKrasny({ lv, kind: 'pak', compact, base, tg, mat, S, sh });
  const pose = (u = {}) => { const k = u.rc || 0; lean.rotation.z = 0.12 * k; lean.rotation.x = -0.05 * k; };
  return { nest: { base, tg, gun, one: true, ...(heavy && { one: !!heavy.one, muzzles: heavy.muzzles, backs: heavy.backs }) }, crew: [d], pose, variant: heavy ? 'krasny2' : 'krasny' };
}

export function artKrasny({ g, mat, S, sh, compact = false, lv = 1, crew = '' }, scales) {
  const ec = Math.cos(ART_EL), es = Math.sin(ART_EL), PIV = [1.5, 8.6];
  const b = parts(S);
  if (compact) { for (let i = -2; i <= 2; i++) b.bev(0, i * 4.5, 25, 4.3, 0, GZ, i % 2 ? PAL.WOOD : PAL.WOOD_D, 0.14); for (let i = 0; i < 3; i++) b.shell([-11 + i * 2.6, 9, GZ], [0, 0, 1], GRN); }
  else {
    ground(b, 26, EARTH, EARTH_D, STRAW, 22);
    wall(b, 21.4, 2.2, 3, 7, 1.45);
    for (let i = 0; i < 6; i++) b.shell([-16 + i * 2.4, 14.8 - i * 0.6, GZ], [0, 0, 1], GRN);
    b.crate(-17, -12.5, GZ, 0.25, 9, 5.4, 3.5); b.crate(-16.4, -12.2, GZ + 3.5, 0.1, 8, 5, 3.1); b.crate(-8, -18, GZ, -0.5, 7.5, 5, 3.3);
    b.at(-16.6, -12.3, 0.15, GZ + 6.6, (q) => q.slab([-4.6, 4.8, -3.2, 3.2, 0], [-3.6, 3.8, -2.4, 2.4, 1.1], '#7d7455')); // a tarpaulin over the stack
    drum(b, -21, 3, GZ, '#6b512c', 2.6, 6); fire(b, -20, 11);
    for (let i = 0; i < 9; i++) log(b, [-6 - (i % 5) * 1.5, 17.5 + Math.floor(i / 5) * 0.4, GZ + 0.7 + Math.floor(i / 5) * 1.2], [-4 - (i % 5) * 1.5, 20 + Math.floor(i / 5) * 0.2, GZ + 0.7 + Math.floor(i / 5) * 1.2], 0.6, PAL.BRASS, '#8a6a2a'); // spent cases stacked
    pennant(b, -20, -17.5, 20, sh.C, PAL.WOOD_D, 8);
    for (const an of [-1.0, 1.0]) b.at(Math.cos(an) * 21.4, Math.sin(an) * 21.4, an, GZ + 8.0, (q) => q.box(0, 0, 3, 5.4, 0, 0.3, sh.C));
  }
  b.flush(g, mat);
  const tg = new THREE.Group(); tg.position.set(-S, 0, 0); g.add(tg);
  const t = parts(S, -1), A = (s, o = 0) => [PIV[0] + s * ec - o * es, 0, PIV[1] + s * es + o * ec];
  for (const s of [-1, 1]) {
    roadWheel(t, 1.4, s * 8.6, GZ + 5.6, 5.6, GRN, '#1f201d', 2.6); // solid steel wheels
    t.tube([-0.5, s * 3.0, 4.2], [-16.4, s * 7.8, 1.5], 1.25, 1.0, GRN, 6); // split trail
    t.slab([-18.4, -15.8, s * 7.8 - 2.6, s * 7.8 + 2.6, GZ], [-17.2, -16.2, s * 7.8 - 2.0, s * 7.8 + 2.0, 4.2], PAL.STEEL);
    t.tube([-14, s * 6.9, 2.6], [-14, s * 9.6, 2.6], 0.4, 0.4, PAL.STEEL, 6); // carrying handles
    const y0 = s * 2.6, y1 = s * 3.6;
    t.hull([[-4.6, 2.6], [6.2, 2.6], [4.4, 10], [0.2, 11], [-3.6, 7]].flatMap(([x, z]) => [[x, y0, z], [x, y1, z]]), GRN_D);
    // the broad shield in two leaves with a stepped top, and its stays
    t.slab([5.4, 6.3, s * 3.9, s * 12.4, 3.4], [4.6, 5.5, s * 3.9, s * 12.4, 14.2], GRN);
    t.slab([4.6, 5.5, s * 3.9, s * 9.0, 14.2], [3.9, 4.7, s * 3.9, s * 8.4, 17.2], GRN_L);
    t.slab([5.4, 6.3, s * 3.9, s * 12.4, 2.2], [5.5, 6.4, s * 3.9, s * 12.4, 3.4], PAL.GUN);
    t.tube([4.8, s * 10.5, 11], [0.5, s * 8.2, 6.4], 0.35, 0.35, GRN_D, 5);
    for (const [y, z] of [[4.8, 4.6], [8.2, 4.6], [11.4, 4.6], [4.8, 12.6], [8.2, 12.6], [11.4, 12.6]]) t.tube([5.9, s * y, z], [6.5, s * y, z], 0.34, 0.34, PAL.STEEL, 5);
    t.box(4.35, s * 6.4, 0.4, 5.0, 14.9, 1.3, sh.C);
  }
  t.tube([1.4, -8.4, GZ + 5.6], [1.4, 8.4, GZ + 5.6], 0.8, 0.8, PAL.STEEL, 8); // axle
  t.tube([PIV[0], -4.3, PIV[1]], [PIV[0], 4.3, PIV[1]], 1, 1, PAL.STEEL, 8);
  t.tube([-1.5, 3.6, 9.4], [-1.5, 5, 9.4], 0.42, 0.42, PAL.STEEL, 6); t.tube([-1.5, 5, 9.4], [-1.5, 5.45, 9.4], 1.7, 1.7, PAL.BLACK, 8);
  t.box(2.6, 4.4, 1.1, 0.9, 11, 2.4, PAL.BLACK); t.tube([2.6, 4.4, 13.4], [4.4, 4.4, 14], 0.5, 0.6, PAL.GUN, 6);
  t.tube(A(-1, -2.6), A(12, -2.6), 1.35, 1.35, GRN_D, 8); t.tube(A(12, -2.6), A(12.8, -2.6), 0.9, 0.9, PAL.STEEL, 8); // the recoil brake under the barrel
  t.tube(A(0.4, 0), A(3.0, 0), 2.9, 2.9, GRN, 8);
  t.crate(-10, -6.5, 0.6, 0.3, 4.6, 5, 2.6);
  t.flush(tg, mat);
  const bg = new THREE.Group(); tg.add(bg);
  const r = parts(S, -1), up = parts(S, -1);
  if (lv > 1) howitzerUp('krasny', lv, { r, t: up, sh, A }); // level 2 and 3: a longer, heavier gun (model-fort-howitzer.js)
  else {
    r.tube(A(-5.0), A(-0.2), 2.75, 2.75, PAL.GUN, 8); r.tube(A(-5.8), A(-5.0), 1.6, 1.8, PAL.STEEL, 8);
    r.tube(A(-0.2), A(14), 2.15, 1.95, GRN, 10); r.tube(A(14), A(25.5), 1.75, 1.55, GRN_L, 10); // shorter and thicker than the western gun
    r.tube(A(15.4), A(17.2), 1.9, 1.86, sh.C, 10);
    r.tube(A(25.5), A(27.2), 2.0, 2.0, PAL.STEEL, 10); r.tube(A(27.2), A(27.34), 1.2, 1.2, PAL.BLACK, 10); // a plain muzzle ring
  }
  r.flush(bg, mat); up.flush(tg, mat);
  const layer = standMan({ tg, mat, S, sh, crew, x: -7.0, y: 7.4, ang: -0.35, grip: [[4.4, 0.4, 9.4], [4.4, -1.0, 8.4]] });
  const drop = 4.4, loader = standMan({ tg, mat, S, sh, crew, x: -9, y: -6.5, z: 0.6 - drop, ang: 0.3, grip: [[3.6, 1, 8.6 + drop], [3.6, -1, 8.6 + drop]] });
  for (const l of loader.d.legs) { l.hip.rotation.z = 1.4; l.knee.rotation.z = -0.55; l.foot.rotation.z = -0.85; l.hip.rotation.y = -0.28 * l.side; }
  const held = new THREE.Group(), rc = parts(S);
  rc.shell([-3.4, 0, 0], [1, 0, 0], GRN, sh.C, 1.0, 7.4); rc.flush(held, mat);
  held.scale.setScalar(shellScale(lv)); held.position.set(3.4 * S, (8.4 + drop) * S, 0); held.rotation.y = Math.PI / 2; loader.lean.add(held);
  const CD = UNITS.mor.cd;
  const pose = (u, t2, m = {}) => {
    const k = flinchAt(m.shot ?? -1), since = m.shot >= 0 ? m.shot : u.cd > 0 ? CD - u.cd : 99;
    layer.lean.rotation.z = 0.2 * k; layer.lean.rotation.x = -0.12 * k; loader.lean.rotation.z = -0.22 * k; held.visible = !(since < 1.1);
  };
  if (lv > 1) levelKrasny({ lv, kind: 'mor', compact, base: g, tg, mat, S, sh });
  if (lv > 1 && !compact) grow(g, lv, scales);
  return { tg, bg, ec, es, piv: [(PIV[0] + 1) * S, PIV[1] * S], pose, crew: [layer.d, loader.d], variant: lv > 1 ? 'krasny' + lv : 'krasny' }; // its own muzzle per level (shot-fx.js)
}

/** Level 2: a second ring of timber with sandbags on it and a riveted plate on the gun. Level 3: a roof of logs and earth on posts. */
export function levelKrasny({ lv, kind, compact, base, tg, mat, S, sh }) {
  const R = compact ? 9 : kind === 'mor' ? 23.6 : 14.6, b = parts(S);
  if (compact) { for (const s of [-1, 1]) { log(b, [-8, s * 9, GZ + 1.2], [8, s * 9, GZ + 1.2], 1.2, LOG, CUT); if (lv >= 3) log(b, [-7, s * 9, GZ + 3.4], [7, s * 9, GZ + 3.4], 1.15, LOG_D, CUT); } }
  else {
    for (let i = -2; i <= 2; i++) {
      const a = i * 0.46, w = R * 0.2;
      b.at(Math.cos(a) * R, Math.sin(a) * R, a, GZ, (q) => {
        log(q, [0, -w, 1.3], [0, w, 1.3], 1.3, LOG, CUT); log(q, [0.1, -w * 0.92, 3.6], [0.1, w * 0.92, 3.6], 1.2, LOG_D, CUT);
        q.bag(0.1, 0, 4.7, Math.PI / 2, i % 2 ? PAL.BAG : PAL.BAG_D, w * 1.7, 3.2, 2.1);
        if (lv >= 3) q.bag(0.1, 0, 6.7, Math.PI / 2, PAL.BAG_L, w * 1.4, 2.9, 2.0);
      });
    }
  }
  if (lv >= 3) {
    b.tube([-R * 0.72, -R * 0.66, GZ], [-R * 0.72, -R * 0.66, 25], 0.45, 0.3, LOG_D, 6);
    b.disc(-R * 0.72, -R * 0.66, 25, 1.0, 1.0, sh.C, 6); // a lamp in the team colour on the pole
    if (kind !== 'mor') {
      const px = R * 0.66, py = R * 0.74, z = compact ? 17 : 18.5;
      for (const [x, y] of [[px, py], [px, -py], [-px, py], [-px, -py]]) log(b, [x, y, GZ], [x, y, z], 0.75, LOG_D, CUT);
      for (const x of [-px, px]) log(b, [x, -py - 1.5, z], [x, py + 1.5, z], 0.85, LOG, CUT);
      for (let i = 0; i < 9; i++) { const y = -py + (i * py * 2) / 8; log(b, [-px - 1.6, y, z + 1.4], [px + 1.6, y, z + 1.4], 0.9, i % 2 ? LOG : LOG_D, CUT); }
      b.slab([-px - 0.6, px + 0.6, -py - 0.4, py + 0.4, z + 2.1], [-px + 1.2, px - 1.2, -py + 1.4, py - 1.4, z + 3.2], EARTH_D); // earth thrown on top
      for (let i = 0; i < 16; i++) { const x = -px + 2.2 + ((i * 7) % 11) * (px * 2 - 4.4) / 10, y = -py + 2.4 + ((i * 5) % 9) * (py * 2 - 4.8) / 8; b.disc(x, y, z + 3.15, 0.25 + (i % 3) * 0.12, 0.9 + (i % 4) * 0.35, i % 3 === 0 ? '#6d6b3a' : i % 3 === 1 ? EARTH : STRAW, 6, 0.5); }
      b.box(px + 1.5, 0, 0.3, py * 1.2, z + 0.7, 1.4, sh.C);
      b.tube([-px * 0.4, py * 0.4, z + 1.5], [-px * 0.4, py * 0.4, z + 7], 0.75, 0.75, PAL.GUN, 7); b.disc(-px * 0.4, py * 0.4, z + 7, 0.5, 1.2, PAL.STEEL, 7, 0.3); // the stove pipe
    }
  }
  b.flush(base, mat);
  if (kind === 'mor') return; // the howitzer's own shield is broad enough
  const t = parts(S), big = lv >= 3 ? 1.25 : 1, sx = kind === 'mg' ? 4.9 : 5.4, w = (kind === 'mg' ? 4.4 : 6) * big, z0 = kind === 'mg' ? 5.0 : 4.6, h = 7 * big;
  for (const s of [-1, 1]) {
    t.slab([sx, sx + 1.0, s * 1.8, s * (w + 1.2), z0], [sx - 0.5, sx + 0.4, s * 1.8, s * w, z0 + h], PAL.STEEL);
    for (let i = 0; i < 4; i++) t.tube([sx + 0.6, s * (w - 0.4), z0 + 1 + (i * h) / 4.6], [sx + 1.3, s * (w - 0.4), z0 + 1 + (i * h) / 4.6], 0.3, 0.3, PAL.GUN, 5);
    t.box(sx + 0.5, s * (w * 0.6), 0.4, w * 0.6, z0 + h - 1.2, 0.9, sh.C);
  }
  t.flush(tg, mat);
}
