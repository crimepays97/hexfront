// model-fort-freedom.js - the emplacements of Nunca Voltar (Bene 23.12.2026: "improvised"): walls of field stone with brush
// on them, an old air-cooled machine gun on a cart wheel laid flat, a recoilless tube on a handcart and an old field gun on
// wooden wheels. Higher levels: a taller wall and corrugated iron, then a roof of palm fronds.
// Same interface as model-mg.js, model-pak.js and model-artillery.js. Looks only; the AI chose the details.
import * as THREE from 'three';
import { ART_EL, UNITS } from './sim.js';
import { parts, PAL } from './model-parts.js';
import { heavyGun } from './model-fort-heavy.js';
import { flinchAt } from './tank-recoil.js';
import { howitzerUp, shellScale } from './model-fort-howitzer.js';
import { GZ, seatGunner, standMan, ground, log, stone, spokedWheel, pennant, brass, ammoBelt, mgPose, grow } from './model-fort-kit.js';

const SOIL = '#967852', SOIL_D = '#7f6343', PEBBLE = '#a89a82';
const STONES = ['#8d8172', '#77695a', '#a0927d', '#857563'];
const WOOD = '#7a5c36', WOOD_D = '#5e452a', CUT = '#a8865a', CLAY = '#a8643c', CLOTH = '#6e5f46', IRON = '#6a665c', RUST = '#7d5236';
const LEAF = '#66753a', LEAF_L = '#7f8c48', LEAF_D = '#4f5c2e', FROND_DRY = '#94844a';

/** A dry-stone wall along an arc, `rows` high; `gap` opens the middle of the top row for the muzzle. */
function wall(b, R, span, rows, s = 1.9, gap = false) {
  for (let row = 0; row < rows; row++) {
    const r = R - row * 0.3, n = Math.max(3, Math.round((2 * span * r) / (s * 1.75)));
    for (let i = 0; i <= n - (row % 2); i++) {
      const a = -span + (2 * span * (i + (row % 2) * 0.5)) / n;
      if (gap && row === rows - 1 && Math.abs(a) < 0.17) continue;
      const seed = row * 37 + i;
      stone(b, Math.cos(a) * r, Math.sin(a) * r, GZ + row * s * 1.02, s * (0.95 + ((seed * 7) % 5) * 0.06), seed, STONES[(seed * 3) % 4]);
    }
  }
}
/** Cut brush thrown over a wall: a few flat leaf clumps. */
function brush(b, x, y, z, seed, size = 2.4) {
  for (let i = 0; i < 6; i++) {
    const a = seed + i * 1.05, c = [LEAF, LEAF_L, LEAF_D][i % 3];
    b.hull([[x, y, z], [x + Math.cos(a) * size, y + Math.sin(a) * size, z + 0.5 + (i % 3) * 0.5], [x + Math.cos(a + 0.5) * size * 0.6, y + Math.sin(a + 0.5) * size * 0.6, z + 1.0], [x + Math.cos(a - 0.4) * size * 0.6, y + Math.sin(a - 0.4) * size * 0.6, z + 0.2]], c);
  }
}
/** A clay jug with a neck and a handle. */
function jug(b, x, y, z = GZ, k = 1) {
  b.disc(x, y, z, 1.4 * k, 1.0 * k, CLAY, 9, 1.7 * k); b.disc(x, y, z + 1.4 * k, 1.6 * k, 1.7 * k, CLAY, 9, 0.75 * k); b.disc(x, y, z + 3.0 * k, 0.9 * k, 0.55 * k, CLAY, 8, 0.72 * k);
  b.tube([x, y + 1.5 * k, z + 2.0 * k], [x, y + 0.6 * k, z + 3.7 * k], 0.22 * k, 0.22 * k, '#8a4e2e', 5);
}
/** A rolled blanket tied twice. */
const bedroll = (b, x, y, z, ang) => b.at(x, y, ang, z, (q) => { q.tube([-3, 0, 1.1], [3, 0, 1.1], 1.1, 1.1, CLOTH, 9); for (const o of [-1.6, 1.6]) q.tube([o, 0, 1.1], [o + 0.4, 0, 1.1], 1.18, 1.18, WOOD_D, 9); });
/** Three rifles leaning together. */
function rifleStack(b, x, y) {
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + 0.5, fx = x + Math.cos(a) * 2.6, fy = y + Math.sin(a) * 2.6;
    b.tube([fx, fy, GZ], [fx + (x - fx) * 0.35, fy + (y - fy) * 0.35, GZ + 3.4], 0.55, 0.4, WOOD, 5);
    b.tube([fx + (x - fx) * 0.35, fy + (y - fy) * 0.35, GZ + 3.4], [x, y, GZ + 9.6], 0.28, 0.2, PAL.GUN, 5);
  }
}

/** The old machine gun (brass cooling rings on a bare barrel), pointing along +x, bore at z. */
function oldGun(r, z, sh) {
  r.bev(-0.2, 0, 5.8, 1.9, z - 1.0, 2.1, PAL.GUN, 0.25);
  r.tube([-3.1, 0, z], [-4.0, 0, z], 0.7, 0.7, PAL.STEEL, 8);
  for (const s of [-1, 1]) r.tube([-3.8, 0, z - 0.3], [-4.8, s * 1.2, z - 0.7], 0.28, 0.28, PAL.STEEL, 5);
  r.tube([-4.8, -1.2, z - 1.4], [-4.8, -1.2, z + 0.1], 0.4, 0.4, WOOD, 6); r.tube([-4.8, 1.2, z - 1.4], [-4.8, 1.2, z + 0.1], 0.4, 0.4, WOOD, 6);
  r.tube([2.7, 0, z], [12.4, 0, z], 0.55, 0.48, PAL.GUN, 8);
  for (let i = 0; i < 5; i++) r.tube([3.4 + i * 1.05, 0, z], [4.0 + i * 1.05, 0, z], 1.45 - i * 0.04, 1.45 - i * 0.04, PAL.BRASS, 10); // the five big cooling rings
  r.tube([9.4, 0, z], [10.2, 0, z], 0.72, 0.72, sh.C, 8);
  r.tube([12.4, 0, z], [13.4, 0, z], 0.75, 0.62, PAL.STEEL, 8); r.tube([13.4, 0, z], [13.46, 0, z], 0.34, 0.34, PAL.BLACK, 6);
  r.tube([11.8, 0, z + 0.4], [11.8, 0, z + 1.7], 0.2, 0.16, PAL.GUN, 5); r.tube([0.2, 0, z + 1.0], [0.2, 0, z + 2.3], 0.24, 0.24, PAL.GUN, 5);
}

export function mgFreedom({ g, mat, S, sh, compact = false, lv = 1, crew = '' }) {
  const AZ = 8.2, MANX = -8.6;
  const base = new THREE.Group(), tg = new THREE.Group(), gun = new THREE.Group(), belt = new THREE.Group();
  g.add(base, tg); tg.add(gun, belt);
  const b = parts(S);
  if (compact) { for (let i = -2; i <= 2; i++) b.bev(-1, i * 3, 17, 2.8, 0, GZ, i % 2 ? WOOD : WOOD_D, 0.12); jug(b, -5, 7); for (let i = 0; i < 4; i++) stone(b, 7.6, -4.8 + i * 3.2, GZ, 1.4, i + 60, STONES[i % 4]); }
  else {
    ground(b, 15, SOIL, SOIL_D, PEBBLE, 18);
    wall(b, 11.8, 2.1, 3, 1.95, true);
    for (const a of [-1.7, -0.9, 0.75, 1.6]) brush(b, Math.cos(a) * 11.6, Math.sin(a) * 11.6, GZ + 5.4, a * 7, 3);
    jug(b, -11.8, 6.6); jug(b, -12.8, 4.2, GZ, 0.7);
    bedroll(b, -12, -5.6, GZ, 1.2);
    rifleStack(b, -8, -11.6);
    brass(b, -1, 4.4, 10);
    pennant(b, -7, 13.2, 20, sh.C, WOOD_D, -7);
    for (const a of [-1.25, 1.2]) b.at(Math.cos(a) * 11.6, Math.sin(a) * 11.6, a, GZ + 6.6, (q) => q.box(0, 0, 2.6, 4.4, 0, 0.4, sh.C)); // a cloth over the wall
  }
  b.at(0.8, -6.6, 0.08, GZ, (q) => { q.bev(0, 0, 5, 3, 0, 2.8, WOOD, 0.2); q.box(0, 0, 4.2, 2.2, 2.6, 0.4, PAL.BRASS); });
  b.flush(base, mat);
  const t = parts(S);
  // the mount: a stump with a cart wheel laid flat on it, a forked iron post
  t.disc(1, 0, GZ, 3.0, 2.4, WOOD_D, 8, 2.0); t.disc(1, 0, GZ + 3.0, 0.2, 2.0, CUT, 8);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6, c = ((i + 1) * Math.PI) / 6;
    t.tube([1 + Math.cos(a) * 4.4, Math.sin(a) * 4.4, GZ + 3.7], [1 + Math.cos(c) * 4.4, Math.sin(c) * 4.4, GZ + 3.7], 0.5, 0.5, WOOD, 6);
    if (i % 2 === 0) t.tube([1, 0, GZ + 3.7], [1 + Math.cos(a) * 4.2, Math.sin(a) * 4.2, GZ + 3.7], 0.35, 0.3, WOOD_D, 5);
  }
  t.disc(1, 0, GZ + 3.4, 0.9, 1.3, IRON, 8);
  t.tube([1, 0, GZ + 4.2], [1, 0, AZ - 1.8], 0.55, 0.55, RUST, 7);
  for (const s of [-1, 1]) { t.tube([1, 0, AZ - 2.2], [1, s * 1.35, AZ - 0.8], 0.35, 0.35, RUST, 6); t.tube([1, s * 1.35, AZ - 0.8], [1, s * 1.35, AZ + 0.6], 0.35, 0.35, RUST, 6); }
  t.disc(MANX - 0.2, 0, GZ, 2.6, 2.6, WOOD_D, 8, 2.3); t.disc(MANX - 0.2, 0, GZ + 2.6, 0.4, 2.4, CUT, 8); // the gunner sits on a block of wood
  t.flush(tg, mat);
  const heavy = lv > 1 ? heavyGun('mg', 'freedom', { S, mat, sh, gun, z: AZ }) : null; // from level 2 on another weapon (model-fort-heavy.js)
  if (!heavy) { const r = parts(S); oldGun(r, AZ, sh); r.flush(gun, mat); }
  const bp = parts(S);
  ammoBelt(bp, [[1.0, -6.2, GZ + 3.2], [0.9, -5.0, 4.8], [0.6, -3.8, 6.2], [0.3, -2.4, 7.5], [0.1, -1.2, AZ + 0.1]], 10, CLOTH);
  bp.flush(belt, mat);
  belt.visible = !heavy; // the heavy guns feed from their own can, drum or pan
  const { d, lean } = seatGunner({ tg, mat, S, sh, crew, x: MANX, grips: [[-4.8, 1.2, AZ - 0.6], [-4.8, -1.2, AZ - 0.6]] });
  if (lv > 1) levelFreedom({ lv, kind: 'mg', compact, base, tg, mat, S, sh });
  const pose = mgPose(lean, belt, S);
  pose();
  return { nest: { base, tg, gun, ...(heavy && { one: !!heavy.one, muzzles: heavy.muzzles, backs: heavy.backs }) }, crew: [d], pose, variant: heavy ? 'freedom2' : 'freedom' };
}

export function pakFreedom({ g, mat, S, sh, compact = false, lv = 1, crew = '' }) {
  const TZ = 9.2;
  const base = new THREE.Group(), tg = new THREE.Group(), gun = new THREE.Group();
  g.add(base, tg); tg.add(gun);
  const round = (q, x, y, z) => { q.tube([x, y, z], [x + 4.6, y, z], 0.8, 0.8, PAL.BRASS, 8); q.tube([x + 4.6, y, z], [x + 5.4, y, z], 0.86, 0.86, sh.C, 8); q.tube([x + 5.4, y, z], [x + 7.6, y, z], 0.8, 0.2, '#5a6140', 8); };
  const b = parts(S);
  if (compact) { for (let i = -2; i <= 2; i++) b.bev(0, i * 3.2, 18, 3.0, 0, GZ, i % 2 ? WOOD : WOOD_D, 0.12); for (let i = 0; i < 2; i++) round(b, -8, -7 + i * 1.9, GZ + 0.9); }
  else {
    ground(b, 15, SOIL, SOIL_D, PEBBLE, 16);
    b.disc(-9.6, 0, GZ + 0.2, 0.08, 4.2, '#5a4630', 10);
    wall(b, 12.6, 1.75, 2, 2.1);
    for (const a of [-1.35, -0.55, 0.6, 1.4]) brush(b, Math.cos(a) * 12.4, Math.sin(a) * 12.4, GZ + 3.9, a * 5, 3.2);
    b.at(-11.6, 10.2, 0.3, GZ, (q) => { q.bev(0, 0, 10, 6, 0, 2.4, WOOD, 0.18); for (let i = 0; i < 3; i++) round(q, -3.8, -1.9 + i * 1.9, 3.1); });
    b.crate(-12.6, -9.4, GZ, -0.2, 8.6, 4.8, 3.0, WOOD, WOOD_D);
    jug(b, -7, -12.6); rifleStack(b, -13, -1.5);
    pennant(b, -3.6, -13.6, 19, sh.C, WOOD_D, 7);
    for (const a of [-0.95, 0.95]) b.at(Math.cos(a) * 12.6, Math.sin(a) * 12.6, a, GZ + 4.4, (q) => q.box(0, 0, 2.6, 4.6, 0, 0.4, sh.C));
  }
  b.flush(base, mat);
  const t = parts(S);
  for (const s of [-1, 1]) {
    spokedWheel(t, 0.4, s * 5.6, GZ + 4.0, 4.0, WOOD, PAL.GUN);
    log(t, [1.6, s * 2.6, GZ + 4.6], [-9.4, s * 3.6, GZ + 0.9], 0.6, WOOD_D, CUT); // the shafts of the cart rest on the ground
  }
  t.tube([0.4, -5.6, GZ + 4.0], [0.4, 5.6, GZ + 4.0], 0.5, 0.5, IRON, 8);
  t.bev(0.4, 0, 6, 6.4, GZ + 4.2, 1.1, WOOD, 0.2);
  t.tube([0.4, 0, GZ + 5.3], [0.4, 0, TZ - 0.9], 0.9, 0.8, RUST, 8);
  t.disc(-3.8, 5.0, GZ, 2.6, 2.1, WOOD_D, 8, 1.8);
  t.flush(tg, mat);
  const heavy = lv > 1 ? heavyGun('pak', 'freedom', { S, mat, sh, gun, z: TZ }) : null; // from level 2 on another weapon (model-fort-heavy.js)
  if (!heavy) {
    const r = parts(S);
    r.tube([-5.4, 0, TZ], [14.2, 0, TZ], 1.22, 1.1, '#5a6140', 10);
    r.tube([-7.0, 0, TZ], [-2.4, 0, TZ], 1.8, 1.8, '#474d33', 10);
    r.tube([-9.0, 0, TZ], [-7.0, 0, TZ], 2.0, 1.4, RUST, 10); r.tube([-9.06, 0, TZ], [-9.0, 0, TZ], 1.3, 1.3, PAL.BLACK, 10);
    for (const x of [-1.6, 5.6]) r.tube([x, 0, TZ], [x + 1.2, 0, TZ], 1.34, 1.34, CLOTH, 10); // sacking wound round the tube
    r.tube([9.6, 0, TZ], [10.5, 0, TZ], 1.3, 1.3, sh.C, 10);
    r.tube([13.4, 0, TZ], [14.4, 0, TZ], 1.3, 1.3, PAL.STEEL, 10); r.tube([14.4, 0, TZ], [14.46, 0, TZ], 0.82, 0.82, PAL.BLACK, 8);
    r.tube([-0.8, 0.6, TZ + 1.5], [4.4, 0.6, TZ + 1.5], 0.42, 0.42, PAL.GUN, 6); // the spotting rifle on top
    r.tube([-0.2, 1.9, TZ + 0.8], [1.8, 1.9, TZ + 0.8], 0.65, 0.65, PAL.BLACK, 8); r.tube([0.8, 1.2, TZ], [0.8, 1.9, TZ + 0.8], 0.25, 0.25, PAL.STEEL, 5);
    r.tube([-1.4, 1.2, TZ - 1.2], [-1.4, 3.0, TZ - 1.6], 0.3, 0.3, PAL.STEEL, 5); r.tube([-1.4, 3.0, TZ - 1.6], [-1.4, 3.4, TZ - 1.65], 1.1, 1.1, RUST, 8);
    r.flush(gun, mat);
  }
  const { d, lean } = seatGunner({ tg, mat, S, sh, crew, x: -3.8, y: 5.0, grips: [[0, 2.6, TZ + 0.5], [-1.4, 3.6, TZ - 1.6]] });
  if (lv > 1) levelFreedom({ lv, kind: 'pak', compact, base, tg, mat, S, sh });
  const pose = (u = {}) => { const k = u.rc || 0; lean.rotation.z = 0.12 * k; lean.rotation.x = -0.05 * k; };
  return { nest: { base, tg, gun, one: true, ...(heavy && { one: !!heavy.one, muzzles: heavy.muzzles, backs: heavy.backs }) }, crew: [d], pose, variant: heavy ? 'freedom2' : 'freedom' };
}

export function artFreedom({ g, mat, S, sh, compact = false, lv = 1, crew = '' }, scales) {
  const ec = Math.cos(ART_EL), es = Math.sin(ART_EL), PIV = [1.5, 8.6];
  const b = parts(S);
  if (compact) { for (let i = -2; i <= 2; i++) b.bev(0, i * 4.5, 25, 4.3, 0, GZ, i % 2 ? WOOD : WOOD_D, 0.14); for (let i = 0; i < 3; i++) b.shell([-11 + i * 2.6, 9, GZ], [0, 0, 1], '#5a6140'); }
  else {
    ground(b, 26, SOIL, SOIL_D, PEBBLE, 26);
    wall(b, 21.8, 2.2, 3, 2.7);
    for (let i = -4; i <= 4; i++) if (i % 2) brush(b, Math.cos(i * 0.5) * 21.4, Math.sin(i * 0.5) * 21.4, GZ + 7.6, i * 3, 4.2);
    for (let i = 0; i < 5; i++) b.shell([-16 + i * 2.5, 14.6 - i * 0.5, GZ], [0, 0, 1], '#5a6140');
    b.crate(-16.4, -12.5, GZ, 0.25, 9, 5.4, 3.5, WOOD, WOOD_D); b.crate(-15.8, -12.2, GZ + 3.5, 0.1, 8, 5, 3.1, WOOD, WOOD_D);
    b.disc(-20.6, 4, GZ, 6, 2.6, WOOD, 10, 2.3); for (const z of [1.2, 4.4]) b.disc(-20.6, 4, GZ + z, 0.45, 2.75, IRON, 10); b.disc(-20.6, 4, GZ + 6, 0.2, 2.1, '#4f6a70', 10); // a water barrel
    rifleStack(b, -18.4, -4); jug(b, -19, 10, GZ, 1.2); jug(b, -17, 11.6); bedroll(b, -9, -18.6, GZ, 0.5);
    for (let i = 0; i < 9; i++) b.tube([-12 + i * 0.9, 17 + (i % 3), GZ + 0.2], [-9 + i * 0.7, 19 - (i % 2), GZ + 0.4], 0.28, 0.24, '#b59a5c', 4); // straw
    pennant(b, -20, -16.5, 24, sh.C, WOOD_D, 11);
    for (const a of [-1.0, 1.0]) b.at(Math.cos(a) * 21.6, Math.sin(a) * 21.6, a, GZ + 8.4, (q) => q.box(0, 0, 3, 5.4, 0, 0.4, sh.C));
  }
  b.flush(g, mat);
  const tg = new THREE.Group(); tg.position.set(-S, 0, 0); g.add(tg);
  const t = parts(S, -1), A = (s, o = 0) => [PIV[0] + s * ec - o * es, 0, PIV[1] + s * es + o * ec];
  for (const s of [-1, 1]) {
    spokedWheel(t, 1.0, s * 7.6, GZ + 7.0, 7.0, WOOD, PAL.GUN);
    const y0 = s * 2.5, y1 = s * 3.5;
    t.hull([[-4.6, 3.4], [5.4, 4.6], [3.4, 10], [0.2, 10.8], [-4, 6]].flatMap(([x, z]) => [[x, y0, z], [x, y1, z]]), WOOD_D);
    for (const [x, z] of [[-3.4, 4.2], [4.2, 5.2], [2.6, 9.2]]) t.tube([x, y1, z], [x, s * 3.9, z], 0.34, 0.34, PAL.GUN, 6);
    // a small shield on each side of the barrel, dented
    t.slab([5.6, 6.3, s * 2.9, s * 6.2, 5.6], [4.8, 5.4, s * 2.9, s * 6.0, 13.4], IRON);
    t.slab([4.8, 5.4, s * 2.9, s * 6.0, 13.4], [4.2, 4.8, s * 3.2, s * 5.2, 15.2], RUST);
    t.box(5.95, s * 4.5, 0.3, 2.6, 9.4, 1.2, sh.C);
  }
  log(t, [-2.0, 0, 4.4], [-18.6, 0, 1.5], 1.3, WOOD, CUT); // the single wooden trail
  t.slab([-20.6, -18.2, -2.4, 2.4, GZ], [-19.4, -18.6, -1.8, 1.8, 3.6], IRON);
  for (const x of [-7, -13]) t.tube([x, -1.6, 3.6 + x * 0.14], [x, 1.6, 3.6 + x * 0.14], 0.45, 0.45, PAL.GUN, 7); // iron bands
  t.tube([1.0, -7.4, GZ + 7.0], [1.0, 7.4, GZ + 7.0], 0.8, 0.8, IRON, 8);
  t.tube([PIV[0], -4.0, PIV[1]], [PIV[0], 4.0, PIV[1]], 0.95, 0.95, PAL.STEEL, 8);
  t.tube([-1.5, 3.5, 9.4], [-1.5, 4.9, 9.4], 0.42, 0.42, PAL.STEEL, 6); t.tube([-1.5, 4.9, 9.4], [-1.5, 5.3, 9.4], 1.6, 1.6, PAL.BRASS, 10);
  t.tube(A(-1, -2.4), A(10, -2.4), 1.0, 1.0, PAL.BRASS, 8);
  t.crate(-10, -6.5, 0.6, 0.3, 4.6, 5, 2.6, WOOD, WOOD_D);
  t.flush(tg, mat);
  const bg = new THREE.Group(); tg.add(bg);
  const r = parts(S, -1), up = parts(S, -1);
  if (lv > 1) howitzerUp('freedom', lv, { r, t: up, sh, A }); // level 2 and 3: a longer, heavier gun (model-fort-howitzer.js)
  else {
    r.tube(A(-4.6), A(-0.2), 2.3, 2.3, PAL.GUN, 10); r.tube(A(-5.6), A(-4.6), 0.9, 1.7, PAL.BRASS, 10); // a brass breech
    r.tube(A(-0.2), A(9), 1.85, 1.6, '#474d33', 10); r.tube(A(9), A(24), 1.35, 1.1, '#5a6140', 10);
    for (const s0 of [0.2, 8.6, 22.6]) r.tube(A(s0), A(s0 + 0.9), s0 > 20 ? 1.45 : 2.0, s0 > 20 ? 1.45 : 2.0, PAL.BRASS, 10);
    r.tube(A(11), A(12.6), 1.5, 1.46, sh.C, 10);
    r.tube(A(24), A(24.14), 0.8, 0.8, PAL.BLACK, 8);
  }
  r.flush(bg, mat); up.flush(tg, mat);
  const layer = standMan({ tg, mat, S, sh, crew, x: -7.4, y: 6.6, ang: -0.35, grip: [[4.6, 0.3, 9.4], [4.6, -1.1, 8.4]] });
  const drop = 4.4, loader = standMan({ tg, mat, S, sh, crew, x: -9, y: -6.5, z: 0.6 - drop, ang: 0.3, grip: [[3.6, 1, 8.6 + drop], [3.6, -1, 8.6 + drop]] });
  for (const l of loader.d.legs) { l.hip.rotation.z = 1.4; l.knee.rotation.z = -0.55; l.foot.rotation.z = -0.85; l.hip.rotation.y = -0.28 * l.side; }
  const held = new THREE.Group(), rc = parts(S);
  rc.shell([-3.4, 0, 0], [1, 0, 0], '#5a6140', sh.C, 0.85, 7.0); rc.flush(held, mat);
  held.scale.setScalar(shellScale(lv)); held.position.set(3.4 * S, (8.4 + drop) * S, 0); held.rotation.y = Math.PI / 2; loader.lean.add(held);
  const CD = UNITS.mor.cd;
  const pose = (u, t2, m = {}) => {
    const k = flinchAt(m.shot ?? -1), since = m.shot >= 0 ? m.shot : u.cd > 0 ? CD - u.cd : 99;
    layer.lean.rotation.z = 0.2 * k; layer.lean.rotation.x = -0.12 * k; loader.lean.rotation.z = -0.22 * k; held.visible = !(since < 1.1);
  };
  if (lv > 1) levelFreedom({ lv, kind: 'mor', compact, base: g, tg, mat, S, sh });
  if (lv > 1 && !compact) grow(g, lv, scales);
  return { tg, bg, ec, es, piv: [(PIV[0] + 1) * S, PIV[1] * S], pose, crew: [layer.d, loader.d], variant: lv > 1 ? 'freedom' + lv : 'freedom' }; // its own muzzle per level (shot-fx.js)
}

/** A palm frond: a midrib with pairs of leaves, from p towards angle a, drooping. */
function frond(b, x, y, z, a, len, col) {
  const at = (f) => [x + Math.cos(a) * len * f, y + Math.sin(a) * len * f, z + 1.2 * f - 3.2 * f * f];
  for (let i = 0; i < 4; i++) {
    const p = at(i / 4), q = at((i + 1) / 4), w = 2.4 * (1 - i / 5), nx = -Math.sin(a) * w, ny = Math.cos(a) * w;
    b.tube(p, q, 0.22, 0.18, WOOD_D, 4);
    for (const s of [-1, 1]) b.hull([p, q, [q[0] + nx * s, q[1] + ny * s, q[2] - 0.7], [p[0] + nx * s * 0.7, p[1] + ny * s * 0.7, p[2] - 0.5], [p[0], p[1], p[2] + 0.12]], col);
  }
}

/** Level 2: a second wall with stakes and a sheet of corrugated iron on the gun. Level 3: a roof of poles and palm fronds, and a lantern. */
export function levelFreedom({ lv, kind, compact, base, tg, mat, S, sh }) {
  const R = compact ? 9 : kind === 'mor' ? 25.2 : 15, b = parts(S);
  if (compact) { for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) { stone(b, i * 3.8, s * 10.4, GZ, 1.9, i + s * 9 + 70, STONES[(i + 4) % 4]); if (lv >= 3 && i < 2) stone(b, i * 3.8 + 1.9, s * 10.4, GZ + 2, 1.6, i + s * 5 + 90, STONES[(i + 5) % 4]); } }
  else {
    const rows = lv >= 3 ? 3 : 2, s = kind === 'mor' ? 2.8 : 2.2;
    for (let row = 0; row < rows; row++) for (let i = 0; i < 9 - (row % 2); i++) {
      const a = -1.15 + ((i + (row % 2) * 0.5) * 2.3) / 8;
      stone(b, Math.cos(a) * R, Math.sin(a) * R, GZ + row * s, s, row * 53 + i, STONES[(row + i) % 4]);
    }
    for (const a of [-1.15, -0.4, 0.4, 1.15]) {
      b.tube([Math.cos(a) * (R + s), Math.sin(a) * (R + s), 0], [Math.cos(a) * (R + s * 0.6), Math.sin(a) * (R + s * 0.6), GZ + rows * s + 2.4], 0.6, 0.4, WOOD_D, 6);
      b.box(Math.cos(a) * (R + s * 0.6), Math.sin(a) * (R + s * 0.6), 1.1, 1.1, GZ + rows * s + 1.0, 0.9, sh.C);
    }
  }
  if (lv >= 3) {
    const lx = -R * 0.72, ly = -R * 0.64;
    log(b, [lx, ly, GZ], [lx, ly, 25], 0.55, WOOD_D, CUT);
    b.tube([lx, ly, 24.6], [lx + 2.4, ly, 24.6], 0.22, 0.22, IRON, 5); b.disc(lx + 2.4, ly, 22.4, 1.8, 0.9, '#e8d9a0', 8); b.disc(lx + 2.4, ly, 24.0, 0.5, 1.2, sh.C, 8, 0.4); // a lantern
    if (kind !== 'mor') {
      const px = R * 0.62, py = R * 0.72, z = compact ? 17 : 18.5;
      for (const [x, y] of [[px, py], [px, -py], [-px, py], [-px, -py]]) log(b, [x, y, GZ], [x * 0.98, y * 0.98, z], 0.62, WOOD_D, CUT);
      for (const x of [-px, px]) log(b, [x, -py - 1.4, z], [x, py + 1.4, z], 0.55, WOOD, CUT);
      for (let i = 0; i < 4; i++) log(b, [-px - 1.4, -py + (i * py * 2) / 3, z + 0.9], [px + 1.4, -py + (i * py * 2) / 3, z + 0.9], 0.45, WOOD, CUT);
      for (let i = 0; i < 26; i++) { const x = -px + ((i * 7) % 13) / 12 * px * 2, y = -py + ((i * 5) % 11) / 10 * py * 2; frond(b, x, y, z + 1.7 + (i % 3) * 0.35, i * 2.4, px * (0.75 + (i % 4) * 0.12), [LEAF, LEAF_L, LEAF_D, FROND_DRY][i % 4]); }
    }
  }
  b.flush(base, mat);
  if (kind === 'mor') return;
  const t = parts(S), big = lv >= 3 ? 1.25 : 1, sx = kind === 'mg' ? 4.4 : 5.2, w = (kind === 'mg' ? 5 : 6) * big, z0 = kind === 'mg' ? 4.4 : 4.2, h = 6.4 * big;
  for (const s of [-1, 1]) {
    t.slab([sx, sx + 0.5, s * 1.8, s * w, z0], [sx - 0.5, sx, s * 1.8, s * (w - 0.5), z0 + h - (s > 0 ? 1 : 0)], s > 0 ? IRON : RUST);
    for (let i = 0; i < 4; i++) t.tube([sx + 0.55, s * (2.3 + i * (w - 2.8) / 3), z0 + 0.2], [sx + 0.05, s * (2.3 + i * (w - 2.8) / 3), z0 + h - 1.2], 0.22, 0.22, PAL.STEEL, 4);
    t.box(sx + 0.4, s * (w * 0.62), 0.35, w * 0.55, z0 + h * 0.5, 1.0, sh.C);
  }
  t.flush(tg, mat);
}
