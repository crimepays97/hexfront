// model-fort-heavy.js - the weapons of the upgraded MG nest and anti-tank gun (level 2 and 3), one of each per faction (Bene 23.12.2026).
// The mounts, walls and gunners stay those of the faction's own model (model-mg/pak.js, model-fort-*.js); only the weapon is another one.
// Every weapon returns the places of its muzzles (and rear nozzles) in the gun group, so the flashes of shot-fx.js sit on each barrel.
// Looks only. Units are field units: x forward, y sideways, z height.
import * as THREE from 'three';
import { parts, PAL } from './model-parts.js';

const GRN = '#47543a', GRN_D = '#343e2b', GRN_L = '#5d6a48';                        // Krasny Vektor
const PIPE = '#5c5f63', PIPE_D = '#43464a', RUST = '#7a4e33', TAPE = '#8d918c', GOLD = '#b9953f', GOLD_D = '#8c6f2c', ACID = '#3f566a'; // La Familia
const WOOD = '#7a5c36', WOOD_D = '#5e452a', CLOTH = '#6e5f46', OLD = '#474d33';     // Nunca Voltar

const at = (S, list) => list.map(([x, y, z]) => new THREE.Vector3(x * S, z * S, y * S));

/** Spade grips behind a receiver that ends at x = -3.4, where the gunner's hands are. */
function grips(r, z, col = PAL.GUN, wrap = PAL.BLACK) {
  for (const s of [-1, 1]) {
    r.tube([-3.4, s * 0.7, z + 0.1], [-4.7, s * 1.35, z + 0.3], 0.32, 0.32, col, 6);
    r.tube([-4.7, s * 1.35, z - 0.4], [-4.7, s * 1.35, z + 1.0], 0.45, 0.45, wrap, 6);
  }
}

// ---------- machine guns ----------

/** Terra Firma: a heavy machine gun with a long barrel in a perforated sleeve, a slotted muzzle brake, a thermal sight and a big ammo can. */
function mgAegis({ r, S, sh, z }) {
  r.bev(0.4, 0, 8, 2.7, z - 1.4, 2.8, PAL.OLIVE_D, 0.3);
  r.slab([-3, 4, -1.0, 1.0, z + 1.4], [-2.5, 3.5, -0.75, 0.75, z + 1.85], PAL.GUN);
  r.bev(-3.5, 0, 0.9, 3.0, z - 1.1, 2.2, PAL.BLACK, 0.15);
  r.tube([4.4, 0, z], [10.4, 0, z], 0.74, 0.74, PAL.STEEL, 10); // the cooling sleeve with its rows of holes
  for (let i = 0; i < 6; i++) for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3 + (i % 2) * 0.5; r.tube([4.9 + i * 0.95, Math.cos(a) * 0.66, z + Math.sin(a) * 0.66], [5.2 + i * 0.95, Math.cos(a) * 0.72, z + Math.sin(a) * 0.72], 0.14, 0.14, PAL.BLACK, 5); }
  r.tube([10.4, 0, z], [15.6, 0, z], 0.42, 0.38, PAL.STEEL, 8); // the long barrel
  r.tube([15.6, 0, z], [17.8, 0, z], 0.62, 0.62, PAL.GUN, 8); // muzzle brake
  for (const x of [16.0, 16.9]) r.box(x, 0, 0.45, 2.1, z - 0.35, 0.7, PAL.BLACK);
  r.tube([17.8, 0, z], [17.86, 0, z], 0.45, 0.45, PAL.BLACK, 6);
  r.tube([3.9, 0, z], [4.5, 0, z], 0.9, 0.9, sh.C, 10); // team band
  r.tube([0.4, 0, z + 1.8], [0.4, 0, z + 3.3], 0.3, 0.3, PAL.STEEL, 5); // carrying handle
  r.tube([0.4, 0, z + 3.3], [3.0, 0, z + 3.3], 0.3, 0.3, PAL.BLACK, 5); r.tube([3.0, 0, z + 3.3], [3.0, 0, z + 1.8], 0.3, 0.3, PAL.STEEL, 5);
  r.bev(0.6, 2.2, 4.2, 1.8, z + 0.6, 2.2, PAL.BLACK, 0.3); // thermal sight on the right
  r.tube([2.7, 2.2, z + 1.7], [3.6, 2.2, z + 1.7], 0.85, 0.85, PAL.GUN, 8); r.tube([3.6, 2.2, z + 1.7], [3.66, 2.2, z + 1.7], 0.6, 0.6, '#6fb4c8', 8);
  r.tube([-1.5, 2.2, z + 1.7], [-2.6, 2.2, z + 1.7], 0.5, 0.7, PAL.BLACK, 8);
  r.bev(0.6, -2.9, 4.4, 2.8, z - 1.7, 3.0, PAL.OLIVE, 0.25); // the big ammo can clamped on the left
  r.box(0.6, -2.9, 4.6, 3.0, z + 0.6, 0.3, PAL.OLIVE_D); r.box(0.6, -4.35, 2.2, 0.12, z - 0.4, 0.8, sh.C);
  grips(r, z);
  return { muzzles: at(S, [[17.9, 0, z]]) };
}

/** Krasny Vektor: two heavy machine guns side by side on one yoke, ribbed barrels, conical flash hiders, a drum on each side and a ring sight. */
function mgKrasny({ r, S, sh, z }) {
  const Y = 1.7;
  for (const s of [-1, 1]) {
    const y = s * Y;
    r.bev(0.2, y, 7.2, 1.9, z - 1.1, 2.2, GRN_D, 0.25);
    r.slab([-2.8, 3.2, y - 0.7, y + 0.7, z + 1.1], [-2.4, 2.8, y - 0.5, y + 0.5, z + 1.45], PAL.STEEL);
    r.tube([3.8, y, z], [11, y, z], 0.46, 0.42, PAL.GUN, 8);
    for (let i = 0; i < 20; i++) r.tube([4.2 + i * 0.32, y, z], [4.3 + i * 0.32, y, z], 0.66, 0.66, GRN, 8); // cooling ribs
    r.tube([11, y, z], [15.8, y, z], 0.36, 0.34, PAL.STEEL, 8);
    r.tube([15.8, y, z], [17.8, y, z], 0.42, 0.72, PAL.GUN, 8); r.tube([17.8, y, z], [17.86, y, z], 0.4, 0.4, PAL.BLACK, 8); // flash hider
    r.tube([10.4, y, z], [11.0, y, z], 0.56, 0.56, sh.C, 8);
    r.tube([0.4, s * (Y + 0.9), z - 0.2], [0.4, s * (Y + 3.0), z - 0.2], 2.0, 2.0, GRN, 12); // the drum
    r.tube([0.4, s * (Y + 3.0), z - 0.2], [0.4, s * (Y + 3.3), z - 0.2], 1.3, 1.3, GRN_L, 12);
    r.tube([0.4, s * (Y + 3.3), z - 0.2], [0.4, s * (Y + 3.45), z - 0.2], 0.45, 0.45, PAL.BRASS, 8);
  }
  r.bev(1.4, 0, 1.4, Y * 2 + 1.0, z - 1.7, 0.7, PAL.STEEL, 0.12); r.bev(-3.3, 0, 0.9, Y * 2 + 2.0, z - 0.8, 1.5, PAL.BLACK, 0.12);
  r.tube([7.4, -Y, z + 0.6], [7.4, Y, z + 0.6], 0.35, 0.35, PAL.STEEL, 6);
  r.tube([2.4, 0, z + 1.0], [2.4, 0, z + 4.2], 0.28, 0.28, PAL.GUN, 5); // ring sight against aircraft
  for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5, c = ((i + 1) * Math.PI) / 5; r.tube([2.4, Math.cos(a) * 1.5, z + 5.6 + Math.sin(a) * 1.5], [2.4, Math.cos(c) * 1.5, z + 5.6 + Math.sin(c) * 1.5], 0.2, 0.2, PAL.BLACK, 4); }
  r.tube([2.4, -1.5, z + 5.6], [2.4, 1.5, z + 5.6], 0.1, 0.1, PAL.BLACK, 4); r.tube([2.4, 0, z + 4.1], [2.4, 0, z + 7.1], 0.1, 0.1, PAL.BLACK, 4);
  grips(r, z, PAL.GUN, PAL.WOOD_D);
  return { muzzles: at(S, [[17.9, -Y, z], [17.9, Y, z]]) };
}

/** La Familia: a home-made rotary gun, six barrels in welded clamps, a starter motor, a car battery, jumper cables and a gold-plated housing. */
function mgCartel({ r, S, sh, z, mat, gun }) {
  r.bev(-0.4, 0, 5.6, 2.8, z - 1.5, 3.0, GOLD, 0.45); // the gold-plated housing
  r.box(-0.4, 0, 3.6, 2.9, z + 0.1, 0.5, GOLD_D);
  r.tube([-3.2, 0, z], [-4.2, 0, z], 1.15, 1.0, PIPE, 10); // starter motor at the back
  r.tube([-4.2, 0, z], [-4.5, 0, z], 0.5, 0.5, PAL.STEEL, 8);
  r.tube([2.4, 0, z], [3.6, 0, z], 1.75, 1.75, PIPE_D, 12); // the bearing
  r.tube([2.7, 0, z], [3.3, 0, z], 1.85, 1.85, sh.C, 12);
  r.bev(-1.2, -3.0, 3.6, 2.4, z - 3.4, 2.4, ACID, 0.25); // car battery
  for (const [x, col] of [[-2.2, '#a23b30'], [-0.2, '#1c1c1c']]) { r.disc(x, -3.0, z - 1.0, 0.45, 0.4, PAL.STEEL, 6); r.tube([x, -3.0, z - 0.6], [x - 0.6, -2.0, z + 1.6], 0.2, 0.2, col, 5); r.tube([x - 0.6, -2.0, z + 1.6], [-3.6, -0.6, z + 0.9], 0.2, 0.2, col, 5); }
  r.tube([0.2, 2.0, z - 0.6], [0.2, 4.4, z - 0.6], 2.1, 2.1, RUST, 12); r.tube([0.2, 4.4, z - 0.6], [0.2, 4.65, z - 0.6], 1.7, 1.7, GOLD_D, 12); // the belt drum, once a paint bucket
  r.tube([1.6, 0.6, z + 1.6], [4.6, 0.6, z + 1.9], 0.62, 0.8, PAL.BLACK, 8); r.tube([4.6, 0.6, z + 1.9], [4.66, 0.6, z + 1.9], 0.6, 0.6, '#e8e2b8', 8); // a torch taped on
  r.tube([2.4, 0.6, z + 1.68], [3.0, 0.6, z + 1.74], 0.75, 0.75, TAPE, 8);
  grips(r, z, PIPE, PAL.BLACK);
  // the barrel cluster turns round the bore: its own group on the axis
  const spin = new THREE.Group();
  spin.position.set(0, z * S, 0); gun.add(spin);
  const q = parts(S);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3, y = Math.cos(a) * 1.05, h = Math.sin(a) * 1.05;
    q.tube([3.6, y, h], [15.4, y, h], 0.38, 0.36, i % 3 === 0 ? RUST : PIPE, 6);
    q.tube([15.4, y, h], [15.46, y, h], 0.22, 0.22, PAL.BLACK, 6);
  }
  for (const [x, col] of [[6.4, PIPE_D], [10.6, TAPE], [14.4, GOLD]]) q.tube([x, 0, 0], [x + 0.7, 0, 0], 1.6, 1.6, col, 12);
  q.tube([3.6, 0, 0], [15.0, 0, 0], 0.4, 0.4, PAL.BLACK, 6);
  q.flush(spin, mat);
  return { muzzles: at(S, [[15.6, 0, z]]), spin };
}

/** Nunca Voltar: two old water-cooled guns lashed side by side on a wooden yoke, a flat pan magazine on each. */
function mgFreedom({ r, S, sh, z }) {
  const Y = 1.6;
  for (const s of [-1, 1]) {
    const y = s * Y;
    r.bev(-0.3, y, 6.0, 1.7, z - 1.0, 2.0, PAL.GUN, 0.22);
    r.tube([2.6, y, z], [13.8, y, z], 0.52, 0.46, PAL.GUN, 8);
    for (let i = 0; i < 6; i++) r.tube([3.3 + i * 1.0, y, z], [3.9 + i * 1.0, y, z], 0.82 - i * 0.03, 0.82 - i * 0.03, s > 0 ? PAL.BRASS : RUST, 10);
    r.tube([13.8, y, z], [15.0, y, z], 0.68, 0.9, PAL.STEEL, 8); r.tube([15.0, y, z], [15.06, y, z], 0.34, 0.34, PAL.BLACK, 6);
    r.disc(0.0, y * 1.25, z + 1.0, 0.6, 2.0, OLD, 12); r.disc(0.0, y * 1.25, z + 1.6, 0.3, 1.5, PAL.STEEL, 12); r.disc(0.0, y * 1.25, z + 1.9, 0.4, 0.4, PAL.BRASS, 8); // pan magazine
    r.tube([9.6, y, z], [10.2, y, z], 0.62, 0.62, sh.C, 8);
  }
  for (const x of [1.6, 7.8]) { r.bev(x, 0, 1.1, Y * 2 + 2.6, z - 2.0, 0.9, WOOD, 0.18); for (const s of [-1, 1]) r.tube([x, s * Y - 0.9, z - 1.2], [x, s * Y + 0.9, z + 0.6], 0.2, 0.2, CLOTH, 4); }
  r.bev(-3.3, 0, 1.0, Y * 2 + 1.8, z - 0.8, 1.2, WOOD_D, 0.15);
  r.tube([11.6, 0, z - 1.1], [11.6, 0, z + 2.0], 0.2, 0.14, PAL.GUN, 5); r.tube([11.6, -Y, z - 0.2], [11.6, Y, z - 0.2], 0.22, 0.22, PAL.STEEL, 5);
  grips(r, z, PAL.STEEL, WOOD);
  return { muzzles: at(S, [[15.1, -Y, z], [15.1, Y, z]]) };
}

// ---------- anti-tank guns ----------

/** A group per missile tip, shown while that tube is loaded (in the order of `muzzles`). */
function tipGroups(S, mat, gun, list, draw) {
  return list.map((p) => { const G = new THREE.Group(), q = parts(S); draw(q, p); q.flush(G, mat); gun.add(G); return G; });
}

/** Terra Firma: four launch tubes, two over two, with a large thermal sight on top. The hands stay on the grip bar of the head. */
function pakAegis({ r, S, sh, mat, gun, z }) {
  const Y = 2.5, X0 = -4.2, X1 = 13, lo = z - 1.3, hi = z + 1.9, list = [[-Y, lo], [Y, lo], [-Y, hi], [Y, hi]];
  for (const [y, h] of list) {
    r.tube([X0, y, h], [X1, y, h], 1.42, 1.38, PAL.OLIVE, 8);
    r.tube([X0 - 1.2, y, h], [X0, y, h], 1.85, 1.5, PAL.STEEL, 8); r.tube([X0 - 1.26, y, h], [X0 - 1.2, y, h], 1.0, 1.0, PAL.BLACK, 8);
    r.tube([X1 - 1.6, y, h], [X1 + 0.1, y, h], 1.58, 1.58, PAL.STEEL, 8); r.tube([X1 + 0.1, y, h], [X1 + 0.16, y, h], 1.12, 1.12, PAL.BLACK, 8);
    r.tube([9.2, y, h], [9.7, y, h], 1.45, 1.45, sh.C, 8);
  }
  for (const x of [-1.6, 6.4]) { r.bev(x, 0, 1.4, Y * 2 + 3.4, lo + 1.25, 0.7, PAL.GUN, 0.14); for (const s of [-1, 1]) r.bev(x, s * (Y + 1.75), 1.4, 0.5, lo - 0.8, 4.8, PAL.GUN, 0.12); }
  r.bev(0.8, 0, 5.4, 3.4, hi + 1.7, 2.6, PAL.BLACK, 0.45); // thermal sight
  r.tube([3.5, -0.8, hi + 3.0], [5.0, -0.8, hi + 3.0], 1.0, 0.95, PAL.GUN, 10); r.tube([5.0, -0.8, hi + 3.0], [5.08, -0.8, hi + 3.0], 0.72, 0.72, '#6fb4c8', 10);
  r.tube([3.5, 0.9, hi + 3.0], [4.2, 0.9, hi + 3.0], 0.6, 0.6, PAL.GUN, 8); r.tube([4.2, 0.9, hi + 3.0], [4.26, 0.9, hi + 3.0], 0.42, 0.42, PAL.BRASS, 8);
  r.tube([-1.9, 0, hi + 3.0], [-3.6, 0, hi + 3.0], 0.55, 0.85, PAL.BLACK, 8);
  r.tube([-1.0, 1.4, hi + 4.3], [-1.6, 1.4, hi + 8.0], 0.16, 0.1, PAL.GUN, 4); // antenna
  const tips = tipGroups(S, mat, gun, list, (p, [y, h]) => {
    p.tube([X1 - 2.2, y, h], [X1 + 1.4, y, h], 1.0, 0.95, PAL.OLIVE_D, 8); p.tube([X1 + 0.3, y, h], [X1 + 0.9, y, h], 1.05, 1.0, sh.C, 8);
    p.tube([X1 + 1.4, y, h], [X1 + 1.9, y, h], 0.95, 0.5, PAL.OLIVE_L, 8); p.tube([X1 + 1.9, y, h], [X1 + 3.3, y, h], 0.13, 0.13, PAL.STEEL, 5);
  });
  return { muzzles: at(S, list.map(([y, h]) => [X1 + 0.2, y, h])), backs: at(S, list.map(([y, h]) => [X0 - 1.3, y, h])), tips };
}

/** Krasny Vektor: a long anti-tank cannon: thick breech, recuperator over the barrel, a double-baffle muzzle brake. One barrel, no backblast. */
function pakKrasny({ r, S, sh, z }) {
  r.bev(-6.6, 0, 4.4, 3.8, z - 1.9, 3.8, GRN_D, 0.45); // breech block
  r.box(-8.9, 0, 0.3, 2.2, z - 1.1, 2.2, PAL.STEEL); r.tube([-8.4, 2.0, z - 0.4], [-9.6, 3.0, z - 1.4], 0.3, 0.3, PAL.BLACK, 5); // breech face and lever
  r.tube([-4.4, 0, z], [4.0, 0, z], 1.25, 1.1, GRN, 12); // real proportions (Bene 01.01.2027): the barrel was as thick as the gunner's thigh
  r.tube([4.0, 0, z], [19.4, 0, z], 0.74, 0.6, GRN, 12); // the long barrel
  r.tube([-3.0, 0, z + 1.75], [7.6, 0, z + 1.75], 0.6, 0.6, GRN_D, 8); r.tube([7.6, 0, z + 1.75], [10.4, 0, z + 1.75], 0.32, 0.32, PAL.STEEL, 8); r.bev(10.4, 0, 0.8, 1.2, z + 0.6, 1.7, GRN_D, 0.12); // recuperator
  r.tube([19.4, 0, z], [23.4, 0, z], 1.0, 1.0, PAL.STEEL, 12); // muzzle brake
  for (const x of [20.2, 21.9]) for (const s of [-1, 1]) r.box(x, s * 0.84, 1.0, 0.46, z - 0.45, 0.9, PAL.BLACK);
  r.tube([23.4, 0, z], [23.46, 0, z], 0.5, 0.5, PAL.BLACK, 10);
  for (const x of [8.0, 16.6]) r.tube([x, 0, z], [x + 1.0, 0, z], x < 10 ? 0.82 : 0.74, x < 10 ? 0.82 : 0.74, sh.C, 12);
  r.bev(-0.6, 2.6, 3.6, 1.4, z + 0.4, 2.2, PAL.BLACK, 0.2); r.tube([1.2, 2.6, z + 1.5], [2.6, 2.6, z + 1.5], 0.68, 0.68, PAL.GUN, 8); r.tube([-2.4, 2.6, z + 1.5], [-3.3, 2.6, z + 1.5], 0.45, 0.62, PAL.BLACK, 8); // the sight
  r.tube([-1.4, 1.2, z - 1.2], [-1.4, 3.0, z - 1.6], 0.3, 0.3, PAL.STEEL, 5); r.tube([-1.4, 3.0, z - 1.6], [-1.4, 3.4, z - 1.65], 1.1, 1.1, PAL.BLACK, 8); // laying wheel
  return { muzzles: at(S, [[23.5, 0, z]]), one: true };
}

/** La Familia: four water pipes, none like the other, welded into one frame with angle iron, the fuses taped down. */
function pakCartel({ r, S, sh, mat, gun, z }) {
  const Y = 2.3, X0 = -4.6, X1 = 12.6, lo = z - 1.2, hi = z + 1.9, list = [[-Y, lo], [Y, lo], [-Y, hi], [Y, hi]], cols = [RUST, PIPE, PIPE, GOLD_D];
  list.forEach(([y, h], i) => {
    const len = i === 2 ? 1.4 : i === 1 ? -0.8 : 0;
    r.tube([X0, y, h], [X1 + len, y, h], 0.92, 0.92, cols[i], 10); // slimmer pipes (Bene 01.01.2027)
    r.tube([X0 - 0.9, y, h], [X0, y, h], 1.1, 0.96, PIPE_D, 8); r.tube([X0 - 0.96, y, h], [X0 - 0.9, y, h], 0.68, 0.68, PAL.BLACK, 8);
    r.tube([X1 + len - 0.9, y, h], [X1 + len + 0.1, y, h], 1.08, 1.08, PIPE_D, 10); r.tube([X1 + len + 0.1, y, h], [X1 + len + 0.16, y, h], 0.72, 0.72, PAL.BLACK, 8);
    r.tube([-1.6 + i * 0.4, y, h], [-0.5 + i * 0.4, y, h], 1.02, 1.02, TAPE, 10);
    r.tube([3.2, y, h], [4.0, y, h], 1.0, 1.0, sh.C, 10);
  });
  for (const x of [-3.0, 7.8]) { // the welded frame
    for (const h of [lo - 1.7, z + 0.35, hi + 1.45]) r.bev(x, 0, 0.8, Y * 2 + 3.4, h - 0.25, 0.5, RUST, 0.08);
    for (const s of [-1, 1]) r.bev(x, s * (Y + 1.6), 0.8, 0.45, lo - 1.9, hi - lo + 3.6, RUST, 0.08);
    r.tube([x, -Y - 1.4, lo - 1.5], [x, Y + 1.4, hi + 1.3], 0.22, 0.22, PIPE_D, 4);
  }
  r.tube([1.0, 0, hi + 1.4], [1.0, 0, hi + 3.6], 0.3, 0.3, PIPE_D, 5); r.tube([-1.4, 0, hi + 3.8], [3.4, 0, hi + 3.8], 0.8, 0.8, PAL.BLACK, 8); r.tube([3.4, 0, hi + 3.8], [3.46, 0, hi + 3.8], 0.6, 0.6, '#6fb4c8', 8); // a hunting optic
  r.tube([-5.6, -3.6, 9.2], [-5.6, 3.6, 9.2], 0.34, 0.34, PAL.STEEL, 6); for (const s of [-1, 1]) r.tube([-5.6, s * 2.6, 9.2], [-3.6, s * Y, lo], 0.3, 0.3, PAL.STEEL, 5);
  const tips = tipGroups(S, mat, gun, list, (p, [y, h]) => {
    p.tube([X1 - 1.6, y, h], [X1 + 1.4, y, h], 0.66, 0.62, RUST, 8); p.tube([X1 + 0.4, y, h], [X1 + 1.0, y, h], 0.7, 0.68, sh.C, 8);
    p.tube([X1 + 1.4, y, h], [X1 + 3.6, y, h], 0.62, 0.12, PIPE_D, 8);
  });
  return { muzzles: at(S, list.map(([y, h]) => [X1 + 0.2, y, h])), backs: at(S, list.map(([y, h]) => [X0 - 1.0, y, h])), tips };
}

/** Nunca Voltar: two recoilless tubes side by side on the cart axle, tied with sacking, a spotting rifle between them. */
function pakFreedom({ r, S, sh, z }) {
  const Y = 1.65;
  for (const s of [-1, 1]) {
    const y = s * Y;
    r.tube([-5.4, y, z], [15.4, y, z], 1.22, 1.1, '#5a6140', 10);
    r.tube([-7.0, y, z], [-2.4, y, z], 1.5, 1.5, OLD, 10);
    r.tube([-9.4, y, z], [-7.0, y, z], 1.65, 1.25, RUST, 10); r.tube([-9.46, y, z], [-9.4, y, z], 1.1, 1.1, PAL.BLACK, 10);
    r.tube([14.4, y, z], [15.6, y, z], 1.34, 1.34, PAL.STEEL, 10); r.tube([15.6, y, z], [15.66, y, z], 0.82, 0.82, PAL.BLACK, 8);
    for (const x of [1.4, 7.0]) r.tube([x, y, z], [x + 1.2, y, z], 1.34, 1.34, CLOTH, 10);
    r.tube([11.4, y, z], [12.3, y, z], 1.3, 1.3, sh.C, 10);
  }
  for (const x of [-1.0, 9.0]) r.bev(x, 0, 1.2, Y * 2 + 2.6, z - 2.0, 0.8, WOOD, 0.16);
  r.tube([-1.6, 0, z + 2.2], [6.4, 0, z + 2.2], 0.45, 0.45, PAL.GUN, 6); r.tube([6.4, 0, z + 2.2], [7.2, 0, z + 2.2], 0.6, 0.6, PAL.STEEL, 6); // the spotting rifle
  r.tube([1.0, 0, z - 1.4], [1.0, 0, z + 2.0], 0.3, 0.3, PAL.STEEL, 5);
  r.tube([-0.4, 0, z + 3.2], [2.0, 0, z + 3.2], 0.6, 0.6, PAL.BLACK, 8);
  r.tube([-1.4, 1.2, z - 1.6], [-1.4, 3.6, z - 1.6], 0.3, 0.3, PAL.STEEL, 5); r.tube([-1.4, 3.6, z - 1.6], [-1.4, 4.0, z - 1.65], 1.1, 1.1, RUST, 8);
  return { muzzles: at(S, [[15.7, -Y, z], [15.7, Y, z]]), backs: at(S, [[-9.5, -Y, z], [-9.5, Y, z]]) };
}

const HEAVY = {
  mg: { aegis: mgAegis, krasny: mgKrasny, cartel: mgCartel, freedom: mgFreedom },
  pak: { aegis: pakAegis, krasny: pakKrasny, cartel: pakCartel, freedom: pakFreedom },
};

/** Draws the upgraded weapon into the gun group. kind 'mg' | 'pak', fac one of the four, z the height of the bore.
 *  Returns { muzzles, backs?, tips?, spin?, one? }. */
export function heavyGun(kind, fac, { S, mat, sh, gun, z }) {
  const r = parts(S), out = HEAVY[kind][fac]({ r, S, sh, mat, gun, z });
  r.flush(gun, mat);
  return out;
}
