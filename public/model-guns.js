// model-guns.js - the weapons of Krasny Vektor, La Familia and Nunca Voltar as detailed models (Bene 23.12.2026), like the ones of Terra
// Firma in model-tf.js. In the frame of the holds: x forward, y 1.3 = the middle of the weapon, the bore of a rifle at z 6.9; a man
// holds it scaled by ws. Shapes after the real weapons, chosen by the AI.
import { Y, bar, slab, rail, BLACK, DARK, GUN, STEEL, BRASS } from './model-tf.js';

const WOOD = '#7a4212', WOOD_D = '#5e300c', // saturated on purpose: unit-skin.js reads these as oiled wood (kind 10), a paler brown on a man is skin or leather
   PLUM = '#4a2f2c', POLY = '#1d1f20', BLUED = '#2b3034', OLIVE = '#5a6040', ORANGE = '#e8792b';

/** A curved box magazine: ribbed, hanging from x = 6..8 and swinging forward. */
function banana(b, c, rib, len = 1) {
  b.hull([[6.0, 5.6], [7.95, 5.6], [8.35, 4.4], [6.45, 4.3]].flatMap(([x, z]) => [[x, Y - 0.36, z], [x, Y + 0.36, z]]), c, 20);
  b.hull([[6.45, 4.35], [8.35, 4.45], [9.05, 5.6 - 2.9 * len], [7.3, 5.6 - 3.2 * len]].flatMap(([x, z]) => [[x, Y - 0.36, z], [x, Y + 0.36, z]]), c, 20);
  b.hull([[7.25, 5.6 - 3.2 * len], [9.1, 5.6 - 2.9 * len], [9.9, 5.6 - 3.75 * len], [8.2, 5.6 - 4.2 * len]].flatMap(([x, z]) => [[x, Y - 0.34, z], [x, Y + 0.34, z]]), c, 20);
  b.fine(() => { for (const s of [-1, 1]) for (const dx of [0.45, 1.15]) b.tube([[6.0 + dx, Y + s * 0.38, 5.3, 0.06], [6.45 + dx, Y + s * 0.38, 4.0, 0.06], [7.2 + dx, Y + s * 0.38, 5.6 - 3.3 * len, 0.06]], rib, 5); });
}
/** Trigger guard, trigger and pistol grip behind the magazine. */
function grip(b, c, x = 2.9) {
  slab(b, [[x, 5.65], [x + 1.25, 5.65], [x + 0.7, 3.55], [x - 0.45, 3.55]], 0.8, c);
  b.tube([[x + 1.3, Y, 5.5, 0.09], [x + 2.1, Y, 4.8, 0.09], [x + 3.05, Y, 5.35, 0.09]], BLACK, 6);
  b.fine(() => b.tube([[x + 1.7, Y, 5.5, 0.07], [x + 1.6, Y, 5.0, 0.06]], BLACK, 5));
}
const sling = (b, c, pts) => b.fine(() => b.tube(pts.map(([x, y, z]) => [x, Y + y, z, 0.12]), c, 6));

/** The old AKM of the recruits: stamped receiver, wooden stock and handguard, gas tube, slant muzzle, a steel magazine. */
export function akm(b) {
  slab(b, [[1.6, 5.7], [1.6, 7.0], [8.6, 7.0], [8.6, 5.7]], 1.05, BLUED);
  b.hull([1.9, 7.6].flatMap((x) => [[x, Y - 0.5, 7.0], [x, Y + 0.5, 7.0], [x, Y - 0.32, 7.5], [x, Y + 0.32, 7.5]]), BLUED, 30); // the rounded dust cover
  slab(b, [[-3.3, 4.3], [-3.3, 6.5], [-1.5, 6.8], [1.6, 6.9], [1.6, 5.8], [-0.2, 5.4]], 0.9, WOOD); // stock
  b.box(-3.45, Y, 4.25, 0.35, 1.0, 2.3, BLUED, 0.1);
  grip(b, WOOD_D);
  banana(b, BLUED, '#40464b');
  slab(b, [[8.6, 5.75], [8.6, 6.75], [13.3, 6.75], [13.1, 5.95]], 1.2, WOOD); // lower handguard
  b.tube([[8.9, Y, 7.35, 0.42], [12.6, Y, 7.35, 0.42]], WOOD_D, 10, 40); // upper handguard over the gas tube
  bar(b, 12.6, 14.6, 7.4, 0.28, BLUED);
  bar(b, 13.3, 18.8, 6.85, 0.3, BLUED);
  b.box(14.7, Y, 6.75, 0.8, 0.55, 1.0, BLUED, 0.08); // gas block
  b.box(17.4, Y, 6.8, 0.55, 0.45, 1.2, BLUED, 0.08); b.box(17.4, Y, 8.0, 0.14, 0.1, 0.45, BLACK, 0.02); // front sight
  b.hull([[18.8, Y - 0.34, 6.55], [18.8, Y + 0.34, 6.55], [18.8, Y - 0.34, 7.2], [18.8, Y + 0.34, 7.2], [19.55, Y - 0.3, 6.55], [19.55, Y + 0.3, 6.55], [20.0, Y - 0.2, 7.2], [20.0, Y + 0.2, 7.2]], BLUED, 20); // slant brake
  b.box(8.4, Y, 7.45, 1.1, 0.5, 0.45, BLUED, 0.08); // rear sight leaf
  b.fine(() => { bar(b, 13.4, 18.4, 6.45, 0.1, STEEL); b.tube([[5.2, Y + 0.56, 6.6, 0.12], [5.6, Y + 0.95, 6.6, 0.12]], STEEL, 6); for (const x of [2.4, 3.6, 7.6]) b.box(x, Y + 0.56, 6.1, 0.2, 0.06, 0.2, STEEL, 0.02); });
  sling(b, '#6b6346', [[-2.6, -0.5, 5.0], [2.0, -0.9, 3.4], [8.0, -0.9, 3.6], [13.0, -0.6, 5.9]]);
}

/** The black rifle of the gun crews (AK-74M): polymer furniture, a plum magazine, a slotted muzzle brake. */
export function ak74m(b) {
  slab(b, [[1.6, 5.7], [1.6, 7.0], [8.6, 7.0], [8.6, 5.7]], 1.05, BLUED);
  b.hull([1.9, 7.6].flatMap((x) => [[x, Y - 0.5, 7.0], [x, Y + 0.5, 7.0], [x, Y - 0.32, 7.5], [x, Y + 0.32, 7.5]]), BLUED, 30);
  slab(b, [[-3.2, 4.5], [-3.2, 6.7], [-0.8, 6.85], [1.6, 6.9], [1.6, 5.9], [-0.6, 5.5]], 0.85, POLY);
  b.box(-3.35, Y, 4.45, 0.35, 0.95, 2.3, BLACK, 0.1);
  grip(b, POLY);
  banana(b, PLUM, '#5b3b36');
  b.hull([8.6, 13.4].flatMap((x) => [[x, Y - 0.42, 5.8], [x, Y + 0.42, 5.8], [x, Y - 0.66, 6.25], [x, Y + 0.66, 6.25], [x, Y - 0.6, 6.75], [x, Y + 0.6, 6.75]]), POLY, 20);
  b.tube([[8.9, Y, 7.35, 0.44], [12.8, Y, 7.35, 0.44]], POLY, 10, 40);
  bar(b, 12.8, 18.4, 6.85, 0.3, BLUED);
  b.box(14.6, Y, 6.75, 0.8, 0.55, 1.0, BLUED, 0.08); b.box(17.2, Y, 6.8, 0.55, 0.45, 1.2, BLUED, 0.08);
  bar(b, 18.4, 20.4, 6.85, 0.5, DARK, Y, 10);
  b.fine(() => { for (const x of [18.9, 19.6]) bar(b, x, x + 0.25, 6.85, 0.54, BLACK, Y, 10); for (let x = 9.6; x < 12.8; x += 1.1) for (const s of [-1, 1]) b.box(x, Y + s * 0.66, 6.35, 0.6, 0.06, 0.2, BLACK, 0.02); });
  b.box(8.4, Y, 7.45, 1.1, 0.5, 0.45, BLUED, 0.08);
  sling(b, '#35382a', [[-2.6, -0.5, 5.1], [2.0, -0.9, 3.4], [8.0, -0.9, 3.6], [13.0, -0.6, 5.9]]);
}

/** The AK-12 of the elite soldier: rails, a folding stock on a tube, holographic sight, fore grip, light, a long suppressor. */
export function ak12(b) {
  slab(b, [[1.6, 5.6], [1.6, 7.3], [9.0, 7.3], [9.0, 5.6]], 1.12, POLY);
  bar(b, -1.6, 1.7, 6.75, 0.34, GUN);
  slab(b, [[-3.3, 4.4], [-3.3, 7.1], [-1.7, 7.2], [-0.4, 6.95], [-0.6, 6.2], [-1.9, 5.2]], 0.95, POLY); // the adjustable stock
  b.box(-3.45, Y, 4.35, 0.4, 1.1, 2.8, BLACK, 0.12);
  b.box(-2.2, Y, 7.15, 1.5, 0.9, 0.4, DARK, 0.1); // cheek piece
  grip(b, POLY);
  banana(b, DARK, BLACK, 0.96);
  b.hull([9.0, 15.2].flatMap((x) => [[x, Y - 0.42, 5.85], [x, Y + 0.42, 5.85], [x, Y - 0.66, 6.3], [x, Y + 0.66, 6.3], [x, Y - 0.6, 7.3], [x, Y + 0.6, 7.3]]), POLY, 20); // handguard
  b.fine(() => { for (let x = 9.8; x < 14.8; x += 1.1) for (const s of [-1, 1]) b.box(x, Y + s * 0.65, 6.55, 0.7, 0.08, 0.35, BLACK, 0.02); });
  rail(b, 1.9, 15.2, 7.34);
  bar(b, 15.2, 17.2, 6.85, 0.3, BLUED);
  bar(b, 16.8, 23.0, 6.85, 0.7, BLACK, Y, 12); // suppressor
  b.fine(() => { for (const x of [17.1, 18.6, 22.5]) bar(b, x, x + 0.25, 6.85, 0.74, GUN, Y, 12); });
  b.box(5.0, Y, 7.65, 1.9, 1.0, 0.45, BLACK, 0.08); // holographic sight
  for (const s of [-1, 1]) b.box(5.4, Y + s * 0.44, 8.1, 1.0, 0.14, 0.9, BLACK, 0.04);
  b.box(5.4, Y, 8.95, 1.05, 1.05, 0.16, BLACK, 0.04); b.box(5.75, Y, 8.12, 0.08, 0.76, 0.8, '#6b3b1e', 0.02);
  b.box(2.6, Y, 7.66, 0.55, 0.55, 0.75, BLACK, 0.08); b.box(14.4, Y, 7.66, 0.55, 0.55, 0.75, BLACK, 0.08); // folding sights
  slab(b, [[10.6, 5.9], [11.65, 5.9], [11.45, 3.55], [10.7, 3.55]], 0.75, BLACK); // vertical fore grip
  bar(b, 12.2, 14.2, 6.6, 0.34, BLACK, Y + 0.98); bar(b, 14.2, 14.6, 6.6, 0.42, DARK, Y + 0.98);
  b.fine(() => b.box(14.62, Y + 0.98, 6.4, 0.06, 0.4, 0.4, '#d9e6e8', 0.02));
  sling(b, '#141517', [[-2.6, -0.55, 5.2], [3.0, -0.9, 3.4], [9.0, -0.85, 3.6], [14.0, -0.6, 6.0]]);
}

/** The marksman's bullpup (Ochotnik, after the SVU): one long dark wooden body, the magazine behind the grip, a PSO scope, cloth wound round it. */
export function svu(b) {
  b.hull([[-3.2, 4.4], [-3.2, 7.3], [1.6, 7.35], [3.0, 6.9], [11.2, 6.9], [11.2, 5.9], [4.2, 5.5], [-0.4, 4.4]].flatMap(([x, z]) => [[x, Y - 0.58, z], [x, Y + 0.58, z]]), WOOD_D, 25);
  b.box(-3.4, Y, 4.3, 0.4, 1.25, 3.05, BLACK, 0.12); // butt pad
  b.box(-1.0, Y, 7.3, 3.2, 1.0, 0.6, WOOD, 0.2); // cheek riser
  grip(b, BLACK, 3.6);
  slab(b, [[0.1, 4.9], [2.4, 5.0], [2.6, 2.6], [0.6, 2.5]], 0.75, DARK); // magazine behind the grip
  bar(b, 11.2, 19.0, 6.6, 0.32, BLUED); bar(b, 11.2, 15.0, 7.25, 0.24, BLUED);
  bar(b, 19.0, 22.6, 6.6, 0.75, DARK, Y, 12); // the fat slotted brake
  b.fine(() => { for (const x of [19.5, 20.5, 21.5]) bar(b, x, x + 0.35, 6.6, 0.79, BLACK, Y, 12); });
  rail(b, 2.6, 10.4, 6.95);
  for (const x of [3.6, 7.4]) b.box(x, Y, 7.25, 0.6, 0.8, 0.75, BLACK, 0.1);
  bar(b, 2.2, 9.8, 8.45, 0.52, BLACK, Y, 12);
  b.tube([[9.4, Y, 8.45, 0.52], [10.4, Y, 8.45, 0.8], [12.0, Y, 8.45, 0.8]], BLACK, 12, 40); // objective hood
  b.tube([[0.8, Y, 8.45, 0.72], [2.4, Y, 8.45, 0.55]], BLACK, 12, 40); // eyepiece and rubber cup
  b.tube([[5.6, Y, 8.9, 0.36], [5.6, Y, 9.5, 0.36]], DARK, 10, 40); b.tube([[5.6, Y - 0.4, 8.45, 0.36], [5.6, Y - 1.0, 8.45, 0.36]], DARK, 10, 40);
  for (const s of [-1, 1]) b.tube([[11.0, Y + s * 0.5, 5.9, 0.16], [15.8, Y + s * 0.62, 5.6, 0.13]], BLACK, 6); // folded bipod
  for (const [x, c] of [[-1.6, '#7f8a62'], [6.4, '#5c6a48'], [8.8, '#9a9370'], [12.4, '#6b6247'], [16.4, '#7f8a62']]) b.tube([[x, Y, x > 11 ? 6.6 : 6.3, x > 11 ? 0.55 : 0.82], [x + 1.0, Y, x > 11 ? 6.6 : 6.3, x > 11 ? 0.45 : 0.7]], c, 7, 30); // cloth strips
  b.fine(() => { for (let i = 0; i < 9; i++) { const x = -1.4 + i * 2.0; b.leaf([x, Y + 0.75, 6.0], [x + 0.6, Y + 0.75, 6.1], [x + 0.2, Y + 1.0 + 0.1 * (i % 3), 4.7 - 0.2 * (i % 2)], i % 2 ? '#8d8a5e' : '#65704a'); } });
}

/** The grenade itself (PG-7), a part of its own: it is gone while the next one is fetched. */
export function rpgRound(b) {
  const y = 2.4, z = 8.7;
  b.tube([[11.0, y, z, 0.6], [12.2, y, z, 0.6], [13.4, y, z, 1.25], [15.2, y, z, 1.3], [17.6, y, z, 0.55], [18.6, y, z, 0.3]], '#565c3a', 12, 35);
  b.tube([[18.6, y, z, 0.3], [19.3, y, z, 0.14]], STEEL, 8, 30);
  b.fine(() => bar(b, 13.3, 13.65, z, 1.32, '#3c4129', y, 12));
}
/** RPG-7: steel tube, wooden heat guard, flared tail, two grips, the PGO-7 sight on the left. */
export function rpg7(b) {
  const y = 2.4, z = 8.7;
  bar(b, -5.8, 11.2, z, 0.72, '#3a4030', y, 14);
  b.tube([[-9.0, y, z, 1.55], [-6.6, y, z, 0.8], [-5.6, y, z, 0.74]], '#3a4030', 14, 30); // venturi
  b.tube([[-9.05, y, z, 1.62], [-8.7, y, z, 1.62]], DARK, 14, 30);
  b.tube([[-0.6, y, z, 1.0], [4.6, y, z, 1.0]], WOOD, 14, 40); // heat guard
  b.fine(() => { for (const x of [-0.7, 2.0, 4.5]) bar(b, x, x + 0.28, z, 1.06, DARK, y, 14); });
  for (const x of [1.3, 4.9]) slab(b, [[x, 7.9], [x + 1.2, 7.9], [x + 0.65, 5.3], [x - 0.45, 5.3]], 0.75, x > 3 ? DARK : WOOD_D, y);
  b.tube([[5.9, y, 7.9, 0.09], [6.9, y, 6.9, 0.09], [7.6, y, 8.0, 0.09]], BLACK, 6);
  b.box(3.9, y - 1.15, 8.9, 2.8, 0.9, 1.35, BLUED, 0.18); // PGO-7
  bar(b, 5.3, 6.4, 9.6, 0.5, BLACK, y - 1.15, 10); bar(b, 1.4, 2.5, 9.6, 0.42, BLACK, y - 1.15, 10); bar(b, 0.9, 1.4, 9.6, 0.6, DARK, y - 1.15, 10);
  b.box(10.2, y, 9.4, 0.35, 0.3, 0.9, BLACK, 0.05); b.box(6.6, y, 9.4, 0.35, 0.3, 0.7, BLACK, 0.05); // folded iron sights
  b.fine(() => b.strap([[-4.8, y + 0.75, 9.0], [-1.0, y + 1.3, 6.6], [4.0, y + 1.3, 6.4], [9.6, y + 0.75, 8.6]], 0.3, 0.1, '#6b6346', [0, 0, 1]));
}

/** The Scorcher's flame thrower: a heavy gun body, a shrouded barrel, the igniters under the muzzle and the hose back to the tanks. */
export function flamer(b) {
  slab(b, [[1.4, 5.5], [1.4, 7.6], [8.8, 7.6], [8.8, 5.5]], 1.45, DARK);
  b.box(4.4, Y, 7.6, 3.0, 0.9, 0.5, BLUED, 0.14);
  bar(b, 8.8, 17.4, 6.9, 0.5, STEEL, Y, 12);
  bar(b, 9.0, 13.6, 6.9, 0.92, BLUED, Y, 12); // shroud
  b.fine(() => { for (let x = 9.5; x < 13.4; x += 0.9) bar(b, x, x + 0.4, 6.9, 0.96, BLACK, Y, 12); });
  b.tube([[17.0, Y, 6.9, 0.62], [18.0, Y, 6.9, 0.92], [19.2, Y, 6.9, 0.92]], BLACK, 12, 30); // nozzle
  bar(b, 16.0, 19.0, 5.6, 0.32, BRASS, Y, 8); b.box(17.0, Y, 5.6, 0.5, 0.5, 1.0, STEEL, 0.08); // igniter
  b.box(19.5, Y, 5.2, 0.8, 0.75, 0.75, ORANGE, 0.22); b.box(20.0, Y, 5.4, 0.55, 0.45, 0.45, '#ffd36b', 0.14); // pilot flame
  grip(b, BLACK);
  slab(b, [[9.6, 5.9], [10.8, 5.9], [10.6, 3.9], [9.8, 3.9]], 0.8, BLACK);
  b.tube([[6.6, Y, 5.6, 0.62], [6.6, Y, 3.7, 0.62], [6.6, Y, 3.3, 0.3]], '#8a3a22', 12, 35); // the little ignition bottle
  b.tube([[1.6, Y, 6.2, 0.45], [-0.4, Y + 1.1, 4.8, 0.45], [-2.0, Y + 0.9, 5.4, 0.45], [-3.0, Y + 0.2, 7.2, 0.45]], BLACK, 8);
  b.fine(() => { bar(b, 2.0, 8.2, 7.9, 0.14, BRASS, Y - 0.4, 6); b.tube([[3.0, Y + 0.75, 6.8, 0.55], [3.0, Y + 1.0, 6.8, 0.55]], STEEL, 12); b.tube([[3.0, Y + 1.0, 6.8, 0.42], [3.0, Y + 1.05, 6.8, 0.42]], '#e4ddd2', 12); });
}

export { WOOD, WOOD_D, BLUED, POLY, OLIVE, ORANGE };

// ---------------------------------------------------------------- La Familia ----
const GOLD = '#c9a23c', GOLD_D = '#9a7826', CHROME = '#aeb6bc';

/** The Uzi: a stamped box with the cocking knob on top, the magazine in the grip, a short barrel with its nut, the folded stock. */
export function uzi(b) {
  slab(b, [[1.2, 5.9], [1.2, 7.55], [8.6, 7.55], [8.6, 5.9]], 1.3, BLACK);
  b.hull([1.4, 8.4].flatMap((x) => [[x, Y - 0.55, 7.55], [x, Y + 0.55, 7.55], [x, Y - 0.34, 7.95], [x, Y + 0.34, 7.95]]), DARK, 30);
  bar(b, 4.6, 5.2, 8.15, 0.3, STEEL); // cocking knob
  bar(b, 8.6, 9.3, 6.95, 0.55, DARK, Y, 10); bar(b, 9.3, 11.0, 6.95, 0.3, BLUED); // barrel nut and barrel
  slab(b, [[5.6, 5.95], [8.4, 5.95], [8.2, 5.0], [5.8, 5.0]], 1.2, DARK); // handguard
  slab(b, [[3.0, 5.9], [4.5, 5.9], [4.0, 3.5], [2.5, 3.5]], 1.0, POLY); // grip
  slab(b, [[3.05, 3.55], [3.95, 3.55], [3.55, 1.6], [2.65, 1.6]], 0.6, BLUED); // the long magazine sticking out below
  b.tube([[4.6, Y, 5.8, 0.09], [5.3, Y, 5.0, 0.09], [6.0, Y, 5.6, 0.09]], BLACK, 6);
  for (const s of [-1, 1]) b.strap([[1.3, Y + s * 0.72, 6.9], [5.6, Y + s * 0.74, 6.5], [7.2, Y + s * 0.72, 6.5]], 0.28, 0.1, STEEL, [0, 0, 1]); // folded stock
  b.fine(() => { for (const x of [1.9, 8.0]) b.box(x, Y, 7.95, 0.3, 0.7, 0.35, BLACK, 0.05); for (let x = 1.6; x < 2.8; x += 0.35) b.box(x, Y + 0.68, 6.4, 0.14, 0.06, 0.9, STEEL, 0.01); });
}
/** A semi automatic pistol in one hand: serrated slide, frame, grip plates, hammer. */
const pistolOf = (slide, frame, plate, long = 0) => (b) => {
  slab(b, [[2.0, 5.85], [2.2, 7.15], [7.2 + long, 7.15], [7.4 + long, 5.85]], 1.0, slide);
  slab(b, [[2.3, 5.2], [2.3, 5.9], [7.0 + long, 5.9], [6.6 + long, 5.2]], 0.95, frame);
  slab(b, [[2.4, 5.35], [3.9, 5.35], [3.3, 2.9], [1.8, 2.9]], 0.9, frame); // grip
  for (const s of [-1, 1]) slab(b, [[2.55, 4.9], [3.55, 4.9], [3.1, 3.25], [2.1, 3.25]], 0.1, plate, Y + s * 0.5);
  b.tube([[4.0, Y, 5.2, 0.09], [4.7, Y, 4.3, 0.09], [5.5, Y, 5.2, 0.09]], frame, 6);
  bar(b, 7.2 + long, 7.7 + long, 6.6, 0.3, BLACK);
  b.fine(() => { b.tube([[4.4, Y, 5.2, 0.07], [4.3, Y, 4.6, 0.06]], BLACK, 5); b.box(2.1, Y, 7.0, 0.35, 0.3, 0.45, BLACK, 0.05); b.box(6.9 + long, Y, 7.15, 0.3, 0.22, 0.3, BLACK, 0.03); for (let x = 2.6; x < 3.8; x += 0.3) for (const s of [-1, 1]) b.box(x, Y + s * 0.52, 6.1, 0.12, 0.05, 0.85, BLACK, 0.01); });
};
export const beretta = pistolOf(BLUED, BLACK, '#5a3a24');
export const chromePistol = pistolOf(CHROME, '#8d959c', BLACK, 0.3);
export const goldPistol = pistolOf(GOLD, GOLD_D, '#e9e2cf', 1.0);

/** The Sicario's AK: gold plated receiver and muzzle, polished wood, a drum underneath. */
export function goldAk(b) {
  slab(b, [[1.6, 5.7], [1.6, 7.0], [8.6, 7.0], [8.6, 5.7]], 1.08, GOLD);
  b.hull([1.9, 7.6].flatMap((x) => [[x, Y - 0.52, 7.0], [x, Y + 0.52, 7.0], [x, Y - 0.34, 7.52], [x, Y + 0.34, 7.52]]), GOLD_D, 30);
  slab(b, [[-3.3, 4.3], [-3.3, 6.5], [-1.5, 6.8], [1.6, 6.9], [1.6, 5.8], [-0.2, 5.4]], 0.9, WOOD);
  b.box(-3.45, Y, 4.25, 0.35, 1.0, 2.3, GOLD, 0.1);
  grip(b, WOOD_D);
  b.tube([[7.6, Y - 0.55, 3.9, 1.7], [7.6, Y + 0.55, 3.9, 1.7]], BLACK, 16, 40); // drum
  b.tube([[7.6, Y - 0.62, 3.9, 0.7], [7.6, Y + 0.62, 3.9, 0.7]], GOLD, 10, 40);
  slab(b, [[6.6, 5.0], [8.4, 5.0], [8.4, 5.7], [6.6, 5.7]], 0.75, BLUED);
  slab(b, [[8.6, 5.75], [8.6, 6.75], [13.3, 6.75], [13.1, 5.95]], 1.2, WOOD);
  b.tube([[8.9, Y, 7.35, 0.42], [12.6, Y, 7.35, 0.42]], WOOD_D, 10, 40);
  bar(b, 12.6, 14.6, 7.4, 0.28, GOLD); bar(b, 13.3, 18.8, 6.85, 0.3, BLUED);
  b.box(14.7, Y, 6.75, 0.8, 0.55, 1.0, GOLD, 0.08); b.box(17.4, Y, 6.8, 0.55, 0.45, 1.2, GOLD, 0.08);
  bar(b, 18.8, 20.2, 6.85, 0.42, GOLD, Y, 10);
  b.box(8.4, Y, 7.45, 1.1, 0.5, 0.45, GOLD_D, 0.08);
  sling(b, '#141517', [[-2.6, -0.5, 5.0], [2.0, -0.9, 3.0], [8.0, -1.4, 3.0], [13.0, -0.6, 5.9]]);
}
export { GOLD, CHROME };

/** The heavy .50 rifle of the Francotirador after Bene's photo (a Barrett M82): one long black housing, a fluted barrel with a two-chamber arrow brake,
 *  rows of slots in the hand guard, a perforated bipod, a carrying handle at the side, a deep box magazine, a scope on a cut-out rail, a frame stock. */
export function barrett(b) {
  const HULL = '#34393d', EDGE = '#565d62', LOW = '#24282b', HOLE = '#08090a';
  // housing: a six-sided tube from the butt to the hand guard
  const house = (x0, x1, c, w = 0.62) => b.hull([x0, x1].flatMap((x) => [[x, Y - w * 0.62, 7.72], [x, Y + w * 0.62, 7.72], [x, Y - w, 7.3], [x, Y + w, 7.3], [x, Y - w, 6.35], [x, Y + w, 6.35], [x, Y - w * 0.7, 6.02], [x, Y + w * 0.7, 6.02]]), c, 20);
  house(-3.3, 10.2, HULL);
  house(10.2, 16.6, '#3c4246', 0.7);
  b.fine(() => { for (const s of [-1, 1]) b.box(3.4, Y + s * 0.62, 6.42, 13.2, 0.05, 0.07, EDGE, 0.02); b.box(10.25, Y, 6.0, 0.12, 1.44, 1.76, LOW, 0.03); });
  // the slots of the hand guard: a row at the side, one under it, one on top
  const slot = (x, y, z, out) => b.hull([[x - 0.3, 0], [x - 0.2, 0.13], [x + 0.2, 0.13], [x + 0.3, 0], [x + 0.2, -0.13], [x - 0.2, -0.13]].flatMap(([u, v]) => out[1] ? [[u, y, z + v], [u, y + out[1], z + v]] : [[u, y + v, z], [u, y + v, z + 0.04]]), HOLE, 20);
  b.fine(() => { for (let i = 0; i < 7; i++) { const x = 10.95 + i * 0.86; for (const s of [-1, 1]) { slot(x, Y + s * 0.69, 7.05, [0, s * 0.05]); slot(x + 0.2, Y + s * 0.69, 6.5, [0, s * 0.05]); } if (i > 0) slot(x, Y, 7.72, [0, 0]); } });
  // fluted barrel and the arrow brake: a wedge open to both sides with two chambers
  bar(b, 16.5, 17.6, 6.9, 0.46, LOW, Y, 12); bar(b, 17.5, 26.4, 6.9, 0.38, '#2c3134', Y, 12);
  b.fine(() => { for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283185 + 0.26; b.tube([[17.9, Y + Math.cos(a) * 0.37, 6.9 + Math.sin(a) * 0.37, 0.08], [25.6, Y + Math.cos(a) * 0.37, 6.9 + Math.sin(a) * 0.37, 0.08]], i % 2 ? '#6a7278' : '#14171a', 5); } });
  bar(b, 25.4, 26.6, 6.9, 0.52, '#6b7277', Y, 12);
  b.hull([[25.7, 1.22], [26.3, 1.3], [28.7, 0.62], [29.0, 0.4]].flatMap(([x, w]) => [-1, 1].flatMap((s) => [[x, Y + s * w, 6.42], [x, Y + s * w, 7.38]])), HULL, 20);
  for (const s of [-1, 1]) for (const [x0, x1, w0, w1] of [[26.35, 27.25, 1.3, 1.04], [27.5, 28.35, 0.97, 0.73]]) b.hull([[x0, w0], [x1, w1]].flatMap(([x, w]) => [[x, Y + s * (w - 0.1), 6.56], [x, Y + s * (w + 0.03), 6.56], [x, Y + s * (w - 0.1), 7.24], [x, Y + s * (w + 0.03), 7.24]]), HOLE, 20);
  b.fine(() => bar(b, 28.98, 29.04, 6.9, 0.24, HOLE, Y, 10));
  // lower part: the well with its slanted front, magazine, trigger, grip
  slab(b, [[3.6, 6.1], [9.0, 6.1], [8.3, 5.1], [5.5, 4.55], [4.3, 4.9], [3.6, 5.5]], 1.0, LOW);
  slab(b, [[5.5, 4.9], [8.2, 5.2], [8.45, 2.75], [5.75, 2.35]], 0.84, '#1a1d1f'); // ten rounds of .50
  b.fine(() => { for (const s of [-1, 1]) { b.tube([[6.4, Y + s * 0.43, 4.7, 0.07], [6.65, Y + s * 0.43, 2.65, 0.07]], '#3a4045', 5); b.tube([[7.4, Y + s * 0.43, 4.9, 0.07], [7.65, Y + s * 0.43, 2.8, 0.07]], '#3a4045', 5); for (const [x, z] of [[4.1, 5.7], [8.3, 5.75], [5.8, 4.95]]) b.tube([[x, Y + s * 0.48, z, 0.11], [x, Y + s * 0.55, z, 0.11]], EDGE, 6); } });
  slab(b, [[1.2, 6.1], [3.7, 6.1], [3.7, 5.4], [2.1, 5.3]], 0.8, LOW);
  slab(b, [[2.2, 5.6], [3.5, 5.5], [3.0, 4.4], [2.75, 3.1], [1.45, 3.15], [1.7, 4.4]], 0.82, BLACK);
  b.tube([[3.5, Y, 5.4, 0.09], [3.8, Y, 4.75, 0.09], [4.5, Y, 4.75, 0.09]], BLACK, 6);
  b.fine(() => b.tube([[4.05, Y, 5.4, 0.07], [3.95, Y, 5.0, 0.06]], BLACK, 5));
  // frame stock with its rubber pad
  b.box(-3.55, Y, 4.35, 0.6, 1.14, 3.45, BLACK, 0.2);
  slab(b, [[-3.3, 4.9], [-3.3, 4.45], [0.1, 4.75], [0.1, 5.1]], 0.7, HULL); slab(b, [[-0.3, 4.8], [0.15, 4.8], [0.35, 6.2], [-0.1, 6.2]], 0.7, HULL); slab(b, [[-3.3, 4.6], [-2.9, 4.6], [-2.8, 6.2], [-3.3, 6.2]], 0.7, HULL);
  // scope on its raised, cut-out rail
  b.box(5.9, Y, 7.7, 4.4, 0.62, 0.62, LOW, 0.06);
  b.fine(() => { for (const x of [4.5, 5.9, 7.3]) for (const s of [-1, 1]) b.box(x, Y + s * 0.3, 7.86, 0.95, 0.06, 0.26, '#8b9298', 0.02); });
  for (const x of [4.4, 7.4]) { b.box(x, Y, 8.25, 0.5, 0.66, 0.6, BLACK, 0.08); bar(b, x - 0.25, x + 0.25, 9.3, 0.68, BLACK, Y, 12); }
  bar(b, 2.9, 8.8, 9.3, 0.54, '#16181a', Y, 12);
  b.tube([[8.2, Y, 9.3, 0.54], [9.8, Y, 9.3, 0.86], [11.6, Y, 9.3, 0.9]], '#16181a', 12, 40); b.tube([[1.3, Y, 9.3, 0.8], [2.5, Y, 9.3, 0.76], [3.3, Y, 9.3, 0.54]], '#16181a', 12, 40);
  b.tube([[5.9, Y, 9.75, 0.44], [5.9, Y, 10.5, 0.44]], DARK, 10, 40); b.tube([[5.9, Y + 0.4, 9.3, 0.42], [5.9, Y + 1.1, 9.3, 0.42]], DARK, 10, 40);
  b.fine(() => { bar(b, 11.6, 11.66, 9.3, 0.74, '#3d6a80', Y, 12); b.tube([[1.25, Y, 10.05, 0.72], [0.95, Y, 10.8, 0.72]], BLACK, 12, 40); for (const x of [2.6, 9.9]) bar(b, x, x + 0.14, 9.3, x > 5 ? 0.9 : 0.8, '#7d858a', Y, 12); }); // lens, flipped-up cap, worn rings
  // folded iron sights
  b.box(15.6, Y, 7.72, 1.4, 0.44, 0.24, BLACK, 0.06); b.fine(() => { b.box(15.0, Y, 7.9, 0.3, 0.5, 0.3, BLACK, 0.05); b.box(2.0, Y, 7.72, 1.1, 0.4, 0.24, BLACK, 0.06); });
  // carrying handle hanging at the left side
  b.tube([[9.6, Y, 7.8, 0.13], [9.7, Y - 0.85, 7.7, 0.13], [9.75, Y - 0.98, 7.0, 0.13], [9.7, Y - 0.98, 5.0, 0.13]], BLACK, 6);
  b.tube([[9.8, Y - 0.98, 4.95, 0.3], [7.4, Y - 0.98, 4.6, 0.3]], BLACK, 8, 40);
  // bipod: a head under the guard, two legs of perforated channel with a rod inside, flat feet
  b.box(14.1, Y, 5.35, 0.8, 0.95, 0.75, BLACK, 0.12);
  for (const s of [-1, 1]) {
    const top = [14.1, Y + s * 0.4, 5.6], foot = [14.75, Y + s * 2.0, 0.75], at = (f) => top.map((v, i) => v + (foot[i] - v) * f);
    b.strap([at(0.04), at(0.86)], 0.62, 0.22, LOW, [1, 0, 0]); b.tube([[...at(0.5), 0.13], [...at(0.98), 0.13]], '#8b9298', 6);
    b.box(foot[0], foot[1], 0.55, 1.1, 0.62, 0.24, BLACK, 0.08);
    b.fine(() => { for (let i = 0; i < 8; i++) for (const d of [-0.19, 0.19]) { const p = at(0.12 + i * 0.092); b.box(p[0] + d, p[1] + s * 0.1, p[2], 0.13, 0.14, 0.17, '#a9b0b5', 0.03); } });
  }
  b.fine(() => b.tube([[14.6, Y + 0.72, 7.1, 0.07], [12.6, Y + 0.85, 6.3, 0.07], [10.2, Y + 0.8, 5.7, 0.07], [9.4, Y + 0.62, 5.9, 0.07]], '#6b6346', 5)); // the cord of the pin
}


// ---------------------------------------------------------------- Nunca Voltar ----
const WORN = '#74400f', IRONW = '#454a4d', SAND = '#a8956a';

/** The M2 carbine of the Guerillero: a one piece wooden stock, a slim barrel, a long curved magazine. */
export function m2(b) {
  // the stock in three pieces, so that the wrist stays slim: one convex hull filled the hollow between butt and grip with wood (Bene 01.01.2027)
  b.hull([[-3.4,3.9],[-3.4,6.3],[-1.2,6.55],[0.7,6.5],[0.8,5.55],[-0.5,4.5]].flatMap(([x, z]) => [[x, Y - 0.46, z], [x, Y + 0.46, z]]), WORN, 25); b.hull([[0.5,5.45],[0.5,6.5],[2.7,6.6],[2.7,5.5],[1.5,5.05]].flatMap(([x, z]) => [[x, Y - 0.36, z], [x, Y + 0.36, z]]), WORN, 25); b.hull([[2.5,5.5],[2.5,6.6],[11.4,6.55],[11.4,5.85],[5.4,5.6]].flatMap(([x, z]) => [[x, Y - 0.43, z], [x, Y + 0.43, z]]), WORN, 25);
  b.box(-3.55, Y, 3.85, 0.3, 1.0, 2.5, IRONW, 0.08);
  slab(b, [[2.4, 6.5], [2.4, 7.25], [8.2, 7.25], [8.2, 6.5]], 0.8, BLUED); // action
  b.tube([[8.2, Y, 7.05, 0.4], [12.4, Y, 7.05, 0.36]], WOOD_D, 10, 40); // handguard over the barrel
  bar(b, 11.4, 19.2, 6.85, 0.27, BLUED);
  b.box(18.2, Y, 6.9, 0.5, 0.35, 0.9, BLUED, 0.06); for (const s of [-1, 1]) b.box(18.2, Y + s * 0.28, 7.6, 0.4, 0.08, 0.4, BLUED, 0.02); // front sight with its ears
  b.box(3.0, Y, 7.25, 0.8, 0.6, 0.55, BLUED, 0.08); // rear sight
  banana(b, BLUED, '#50575b', 0.85);
  b.tube([[3.4, Y, 5.3, 0.08], [4.2, Y, 4.6, 0.08], [5.3, Y, 5.45, 0.08]], BLUED, 6);
  b.fine(() => { for (const x of [11.0, 13.4]) bar(b, x, x + 0.3, 6.85, 0.42, IRONW); b.tube([[6.6, Y + 0.42, 6.9, 0.1], [6.9, Y + 0.95, 7.0, 0.1]], STEEL, 6); });
  sling(b, '#8a7a50', [[-2.6, -0.5, 4.4], [2.0, -0.9, 3.4], [7.0, -0.9, 3.5], [13.0, -0.55, 6.2]]);
}
/** The sniper's old bolt action rifle: a long wooden stock up to the muzzle, a short scope on the side, sacking wound round it. */
export function mosin(b) {
  b.hull([[-3.6,3.8],[-3.6,6.4],[-0.8,6.6],[0.9,6.55],[1,5.6],[-0.3,4.45]].flatMap(([x, z]) => [[x, Y - 0.47, z], [x, Y + 0.47, z]]), WORN, 25); b.hull([[0.7,5.5],[0.7,6.55],[2.6,6.65],[2.6,5.6],[1.7,5.15]].flatMap(([x, z]) => [[x, Y - 0.36, z], [x, Y + 0.36, z]]), WORN, 25); b.hull([[2.4,5.62],[2.4,6.65],[18,6.6],[18,5.98],[5,5.66]].flatMap(([x, z]) => [[x, Y - 0.43, z], [x, Y + 0.43, z]]), WORN, 25);
  b.box(-3.75, Y, 3.75, 0.3, 1.0, 2.7, IRONW, 0.08);
  slab(b, [[2.2, 6.55], [2.2, 7.25], [8.0, 7.25], [8.0, 6.55]], 0.75, BLUED);
  b.tube([[8.0, Y, 7.0, 0.36], [17.0, Y, 7.0, 0.3]], WOOD_D, 10, 40);
  bar(b, 17.0, 26.0, 6.95, 0.26, BLUED); b.box(25.2, Y, 7.1, 0.35, 0.25, 0.65, BLUED, 0.04);
  for (const x of [10.6, 16.4]) bar(b, x, x + 0.35, 6.75, 0.55, IRONW);
  bar(b, 3.2, 9.4, 8.35, 0.42, BLACK, Y, 12); bar(b, 9.4, 10.6, 8.35, 0.6, BLACK, Y, 12); bar(b, 2.2, 3.2, 8.35, 0.54, BLACK, Y, 12); // the scope
  for (const x of [4.2, 7.8]) b.box(x, Y, 7.25, 0.5, 0.55, 0.85, BLUED, 0.06);
  b.tube([[5.4, Y + 0.4, 6.95, 0.14], [5.5, Y + 1.25, 6.45, 0.14]], STEEL, 8); b.tube([[5.5, Y + 1.25, 6.45, 0.3], [5.55, Y + 1.5, 6.3, 0.3]], IRONW, 8); // the bolt
  b.tube([[3.4, Y, 5.4, 0.08], [4.2, Y, 4.6, 0.08], [5.2, Y, 5.55, 0.08]], BLUED, 6);
  b.fine(() => {
    for (const [x, c] of [[11.4, '#8d8a5e'], [13.0, '#5f6a44'], [19.4, '#9a8a66'], [21.6, '#5f6a44']]) b.tube([[x, Y, 6.8, 0.68], [x + 1.1, Y, 6.8, 0.5]], c, 7, 30);
    for (let i = 0; i < 8; i++) { const x = 9.0 + i * 1.8; b.leaf([x, Y + 0.5, 6.2], [x + 0.5, Y + 0.5, 6.3], [x + 0.1, Y + 0.8, 4.9 - 0.3 * (i % 2)], i % 2 ? '#8d8a5e' : '#65704a'); }
  });
  sling(b, '#6b5a3c', [[-2.8, -0.5, 4.3], [2.0, -0.9, 3.4], [9.0, -0.9, 3.8], [16.0, -0.55, 6.1]]);
}
/** The warhead of the Panzerfaust, a part of its own: gone for a moment after the shot. */
export function faustHead(b) {
  const y = 2.4, z = 8.7;
  b.tube([[11.4, y, z, 0.75], [12.4, y, z, 1.75], [14.8, y, z, 1.8], [17.6, y, z, 0.55], [18.2, y, z, 0.15]], '#4f5a38', 14, 35);
  b.fine(() => bar(b, 12.5, 12.9, z, 1.84, '#8b2f22', y, 14));
}
/** The Panzerfaust: a long sand coloured tube, a flip up sight, the firing lever and a grip bound with cloth. */
export function faust(b) {
  const y = 2.4, z = 8.7;
  bar(b, -6.2, 11.6, z, 0.78, SAND, y, 14);
  bar(b, -6.9, -6.2, z, 0.95, IRONW, y, 14); bar(b, 11.2, 11.8, z, 0.95, IRONW, y, 14);
  b.box(8.6, y, 9.4, 0.25, 0.9, 1.6, IRONW, 0.05); b.box(8.6, y, 10.2, 0.3, 0.4, 0.3, '#14171a', 0.02); // the sight
  b.box(5.6, y, 9.4, 1.9, 0.45, 0.35, '#7c2a20', 0.08); // the firing lever
  slab(b, [[4.6, 7.95], [5.8, 7.95], [5.25, 5.3], [4.15, 5.3]], 0.75, WOOD_D, y);
  b.tube([[0.6, y, z, 0.9], [3.2, y, z, 0.9]], '#6b5639', 12, 35); // cloth wound round as a grip
  b.fine(() => { for (const x of [0.9, 1.7, 2.5]) bar(b, x, x + 0.18, z, 0.95, '#4a3c28', y, 12); b.strap([[-5.0, y + 0.8, 8.9], [-1.0, y + 1.3, 6.6], [4.0, y + 1.3, 6.5], [10.0, y + 0.8, 8.8]], 0.3, 0.1, '#6b5a3c', [0, 0, 1]); });
}
/** A bottle of petrol with a rag in its neck. */
export function molotovTF(b) {
  b.tube([[3.2, Y, 4.0, 0.7], [3.2, Y, 4.4, 1.0], [3.2, Y, 7.4, 1.0], [3.2, Y, 8.5, 0.45], [3.2, Y, 10.3, 0.4]], '#3f6a4a', 14, 40);
  b.tube([[3.2, Y, 4.45, 1.04], [3.2, Y, 6.3, 1.04]], '#b7791f', 14, 40); // the petrol in it
  b.tube([[3.2, Y, 6.5, 1.03], [3.2, Y, 7.2, 1.03]], '#d8cfb4', 14, 40); // an old label
  b.tube([[3.2, Y, 10.2, 0.48], [3.2, Y, 10.55, 0.48]], '#2c4a33', 10);
  b.tube([[3.2, Y, 10.4, 0.38], [3.25, Y + 0.1, 11.5, 0.55]], '#cfc6ac', 8, 40);
  b.fine(() => b.strap([[3.3, Y + 0.3, 11.0], [3.6, Y + 1.1, 9.8], [3.9, Y + 1.3, 8.2]], 0.45, 0.08, '#c2b596', [1, 0, 0]));
}
/** The tunnel digger's machine pistol (a Skorpion): short, a curved magazine, the wire stock folded over it. */
export function skorpion(b) {
  slab(b, [[1.8, 5.9], [1.8, 7.3], [8.0, 7.3], [8.0, 5.9]], 1.15, BLACK);
  slab(b, [[2.4, 5.95], [3.8, 5.95], [3.3, 3.6], [1.9, 3.6]], 0.95, WOOD_D);
  b.hull([[5.6, 5.9], [6.9, 5.9], [7.6, 3.4], [6.4, 3.2]].flatMap(([x, z]) => [[x, Y - 0.36, z], [x, Y + 0.36, z]]), BLUED, 20);
  b.hull([[6.4, 3.25], [7.6, 3.4], [8.7, 1.9], [7.6, 1.4]].flatMap(([x, z]) => [[x, Y - 0.36, z], [x, Y + 0.36, z]]), BLUED, 20);
  b.tube([[3.9, Y, 5.8, 0.08], [4.6, Y, 5.0, 0.08], [5.4, Y, 5.75, 0.08]], BLACK, 6);
  bar(b, 8.0, 9.3, 6.85, 0.34, BLUED);
  for (const s of [-1, 1]) b.strap([[2.0, Y + s * 0.62, 7.0], [2.4, Y + s * 0.6, 8.0], [6.6, Y + s * 0.55, 7.9]], 0.18, 0.12, STEEL, [0, 0, 1]);
  b.fine(() => { b.box(3.0, Y, 7.3, 0.35, 0.3, 0.45, BLACK, 0.03); b.box(7.6, Y, 7.3, 0.3, 0.2, 0.4, BLACK, 0.02); });
}
