// model-cartel.js - the men of La Familia (Bene 23.12.2026), with the same builder, joints and level of detail as the soldiers
// (model-tf.js). They are civilians: shirts, coats and suits instead of uniforms, each one his own. The team colour only marks the cloth
// over the Hoodlum's face, hat bands, armbands and the Sicario's chest strap. Looks chosen by the AI.
import { pattern, addRoles, TF_HOLD, TF_GUNS, torsoBase, magRow, face, BLACK, BRASS, SKIN, SKIN_D, SKIN_L } from './model-tf.js';
import { boonie, glasses, balaclava } from './model-wear.js';
import { uzi, beretta, chromePistol, goldPistol, goldAk, GOLD } from './model-guns.js';

const PRINT = pattern('print', '#2f5d62', '#c9b48a', '#b9624a', '#e2d9c0'); // the Hoodlum's shirt: flowers on teal
const DENIM = pattern('blotch', '#4a6183', '#3d5270', '#566f92', '#34465f');
const PINCREAM = pattern('pin', '#e6dfca', '#cfc6ac'); // the boss's suit
const PINBLACK = pattern('pin', '#191b20', '#2c3038'); // the Sicario's
const COAT = pattern('blotch', '#6d5a3b', '#5c4b30', '#7a6644', '#4c3e28'); // the Smuggler's long coat
const LEATHER = pattern('blotch', '#26262c', '#1d1d22', '#313138', '#151519'); // the racketeer's jacket

const DARKLENS = '#0d1013';
/** A thick chain round the neck with whatever hangs from it. */
function chain(b, z = 11.8, x = 2.0, r = 0.14) {
  b.tube([[1.05, -1.05, 14.75, r], [x - 0.25, -0.85, 13.6, r], [x, 0, z, r], [x - 0.25, 0.85, 13.6, r], [1.05, 1.05, 14.75, r]], GOLD, 7);
}
/** Lapels of an open jacket: the shirt shows between them. */
function lapels(b, R, c, shirt, low = 10.3) {
  b.hull([[1.45, -0.95, 14.0], [1.45, 0.95, 14.0], [1.5, -0.25, low], [1.5, 0.25, low], [1.2, -0.95, 14.0], [1.2, 0.95, 14.0], [1.25, -0.25, low], [1.25, 0.25, low]], shirt, 20);
  for (const s of [-1, 1]) b.hull([[1.1, s * 0.75, 14.8], [1.62, s * 0.9, 13.7], [1.66, s * 0.25, low], [1.5, s * 1.55, 13.2], [1.45, s * 1.5, 14.2], [1.35, s * 0.6, 12.0]], c, 15);
}
/** The tails of a long coat hanging from the hips, open in front. */
function tails(b, c, low) {
  for (const s of [-1, 1]) b.hull([[1.25, s * 0.6, 10.3], [1.0, s * 2.2, 10.3], [-1.35, s * 2.1, 10.3], [-1.55, s * 0.2, 10.3], [1.5, s * 0.9, low], [1.1, s * 2.6, low], [-1.75, s * 2.45, low], [-1.95, s * 0.2, low]], c, 30);
}

// ---------------------------------------------------------------- the Hoodlum ----
function uziChest(b, sh, R) {
  torsoBase(b, R);
  b.hull([[1.5, -0.8, 14.2], [1.5, 0.8, 14.2], [1.56, -0.45, 10.2], [1.56, 0.45, 10.2], [1.2, -0.8, 14.2], [1.2, 0.8, 14.2], [1.3, -0.45, 10.2], [1.3, 0.45, 10.2]], '#e8e4da', 20); // white vest
  for (const s of [-1, 1]) b.hull([[1.0, s * 0.7, 14.85], [1.66, s * 0.95, 13.5], [1.68, s * 0.55, 10.2], [1.45, s * 1.6, 13.2], [1.3, s * 1.2, 10.2], [1.35, s * 1.4, 14.3]], R.cloth, 15); // the open shirt
  b.body(0, 0, [[9.3, 3.9, 2.6], [10.3, 3.6, 2.4]], R.cloth, 0.8); // its hem, hanging over the belt
  chain(b, 12.0, 1.85, 0.12);
  b.box(1.55, -1.05, 9.5, 0.35, 0.55, 1.15, BLACK, 0.1); // a pistol in the waistband
  b.fine(() => { for (const s of [-1, 1]) b.box(1.72, s * 1.05, 12.2, 0.08, 0.85, 0.75, R.cloth, 0.04); });
}
function uziHead(b, sh, R) {
  face(b, R);
  b.body(0.26, 0, [[14.75, 1.75, 2.0, 0.12], [15.4, 1.98, 2.34, 0.12], [15.95, 2.14, 2.48]], sh.C, 0.9, 16); // the cloth over mouth and nose
  b.hull([[1.45, -0.5, 15.0], [1.45, 0.5, 15.0], [1.95, 0, 13.9], [1.6, -0.35, 14.5], [1.6, 0.35, 14.5], [1.25, 0, 14.9]], sh.C, 20);
  glasses(b, DARKLENS);
  b.body(0.2, 0, [[16.9, 2.2, 2.56], [17.55, 2.1, 2.42, -0.04], [18.05, 1.4, 1.7, -0.08], [18.2, 0.6, 0.7, -0.1]], '#1c1d21', 0.92, 16); // cap worn backwards
  b.hull([[-0.85, -0.85, 17.0], [-0.85, 0.85, 17.0], [-1.85, -0.55, 16.85], [-1.85, 0.55, 16.85], [-0.85, -0.85, 17.14], [-0.85, 0.85, 17.14], [-1.85, -0.55, 16.97], [-1.85, 0.55, 16.97]], '#1c1d21', 30);
  b.fine(() => b.box(1.5, 0, 17.05, 0.12, 0.8, 0.3, '#d9d5c8', 0.04));
}

// ---------------------------------------------------------------- the Smuggler ----
function smuChest(b, sh, R) {
  torsoBase(b, R, 1.08);
  lapels(b, R, '#57472e', '#d8d2c0');
  tails(b, R.cloth, 6.0);
  b.body(0, 0, [[10.1, 4.0, 2.75], [10.65, 4.0, 2.75]], '#3d3122', 0.75); // coat belt
  b.box(1.45, 0, 10.14, 0.16, 0.7, 0.48, BRASS);
  chain(b, 11.6, 1.75, 0.11);
  // the fat duffel bag with the cash on his back
  b.body(-3.05, 0, [[8.7, 3.0, 1.5], [9.2, 4.1, 2.2], [11.6, 4.5, 2.6, -0.15], [13.2, 3.9, 2.2, -0.05], [13.8, 2.6, 1.3, 0.15]], '#3e4d3c', 0.6);
  b.box(-4.45, 0, 9.6, 0.45, 2.8, 1.8, '#2f3a2e', 0.2);
  for (const y of [-1.1, 0.05, 1.15]) b.box(-3.05, y, 13.5, 1.5, 0.95, 0.75, '#77a574', 0.08); // bundles of notes
  b.fine(() => {
    for (const y of [-1.1, 0.05, 1.15]) b.box(-3.05, y, 13.9, 1.55, 0.3, 0.38, '#d8d2b8', 0.04);
    for (const s of [-1, 1]) b.strap([[-2.0, s * 1.5, 13.4], [-0.9, s * 1.6, 14.95], [0.6, s * 1.65, 14.75], [1.5, s * 1.7, 13.2], [1.25, s * 1.9, 11.4], [-1.2, s * 2.1, 11.0]], 0.5, 0.16, '#2f3a2e');
    b.leaf([-3.3, 1.9, 13.9], [-2.7, 2.0, 14.0], [-3.2, 2.9, 14.9], '#8dbb86'); b.leaf([-3.6, -1.6, 13.8], [-3.0, -1.8, 13.9], [-4.0, -2.4, 15.0], '#8dbb86'); // notes on the wind
  });
}
function smuHead(b, sh, R) {
  face(b, R);
  b.body(0.4, 0, [[14.95, 1.2, 1.3, 0.4], [15.25, 1.62, 1.8, 0.26], [15.55, 1.9, 2.14, 0.1]], '#4a382c', 0.9, 14); // stubble
  glasses(b, '#3b2c18');
  boonie(b, '#2c2723', sh.C, true); // the fedora
}

// ---------------------------------------------------------------- the racketeer ----
function erpChest(b, sh, R) {
  torsoBase(b, R, 1.1); // a heavy man
  lapels(b, R, '#17171b', '#202127', 10.0);
  b.body(0, 0, [[9.4, 4.1, 2.7], [10.3, 4.0, 2.65]], '#141417', 0.75); // the ribbed hem of the jacket
  chain(b, 11.4, 2.1, 0.22);
  b.box(2.2, 0, 10.75, 0.25, 0.85, 0.85, GOLD, 0.2); // pendant
  b.fine(() => { for (const s of [-1, 1]) { b.box(1.75, s * 1.35, 11.4, 0.1, 1.15, 0.14, BRASS, 0.02); b.box(1.82, s * 1.35, 12.9, 0.1, 0.2, 0.2, BRASS, 0.03); } });
}
function erpHead(b, sh, R) {
  face(b, R, false);
  balaclava(b, '#111215');
}

// ---------------------------------------------------------------- the boss ----
function bosChest(b, sh, R) {
  torsoBase(b, R, 1.14);
  lapels(b, R, R.cloth, '#2b2b33', 11.6);
  b.body(0, 0, [[9.5, 4.2, 2.9], [10.6, 4.15, 2.85], [11.7, 4.35, 2.95]], R.cloth, 0.8); // the jacket closed over his belly
  b.strap([[1.62, 0, 14.1], [1.86, 0, 12.9], [1.9, 0, 11.7]], 0.62, 0.14, GOLD); // gold tie
  chain(b, 11.2, 2.05, 0.17);
  for (const z of [10.2, 11.1]) b.box(1.66, 0.1, z, 0.14, 0.3, 0.3, GOLD, 0.08); // buttons
  b.box(1.72, -1.45, 12.95, 0.14, 0.8, 0.55, sh.C, 0.06); // the handkerchief in his breast pocket
  b.fine(() => { for (const s of [-1, 1]) b.box(1.62, s * 1.45, 10.45, 0.12, 1.1, 0.24, '#c9c0a6', 0.03); });
}
function bosHead(b, sh, R) {
  face(b, R);
  b.body(0.36, 0, [[14.9, 1.15, 1.3, 0.42], [15.2, 1.7, 1.86, 0.26], [15.5, 1.96, 2.18, 0.1]], '#3b2c20', 0.9, 14); // short beard
  b.box(1.5, 0, 15.72, 0.3, 1.15, 0.24, '#2b1f16', 0.1); // moustache
  glasses(b, DARKLENS);
  b.tube([[1.55, 0.45, 15.42, 0.2], [2.9, 0.95, 15.35, 0.24]], '#6b4a2a', 8); // the cigar
  b.tube([[2.9, 0.95, 15.35, 0.25], [3.15, 1.04, 15.34, 0.22]], '#b9b1a4', 8); b.tube([[3.15, 1.04, 15.34, 0.2], [3.3, 1.1, 15.33, 0.12]], '#e8792b', 8);
  b.fine(() => b.tube([[2.0, 0.62, 15.4, 0.25], [2.25, 0.71, 15.39, 0.25]], GOLD, 8));
  boonie(b, '#f1ecdc', '#141416', true); // the panama
  b.fine(() => b.box(1.95, 1.3, 17.25, 0.2, 0.55, 0.3, sh.C, 0.04));
}

// ---------------------------------------------------------------- the Sicario ----
function sicChest(b, sh, R) {
  torsoBase(b, R);
  lapels(b, R, '#0d0e11', '#eceae3', 11.0);
  tails(b, R.cloth, 8.2);
  chain(b, 12.2, 1.95, 0.12);
  // the ballistic vest over the suit with three magazine pouches
  b.hull([[1.7, 10.4], [1.75, 11.6], [1.5, 12.7]].flatMap(([w, z]) => [-1, 1].flatMap((s) => [[1.2, s * w, z], [2.0, s * (w - 0.2), z]])), R.gear, 25);
  b.hull([[1.7, 10.4], [1.75, 12.6], [1.4, 13.8]].flatMap(([w, z]) => [-1, 1].flatMap((s) => [[-1.1, s * w, z], [-1.9, s * (w - 0.2), z]])), R.gear, 25);
  for (const s of [-1, 1]) b.strap([[1.5, s * 1.05, 12.6], [1.2, s * 1.2, 14.5], [-0.6, s * 1.2, 14.75], [-1.5, s * 1.1, 13.8]], 0.55, 0.2, R.gearD);
  magRow(b, R, [-1.05, 0, 1.05], 2.3, '#7c5a30');
  b.strap([[2.12, -1.6, 12.65], [2.2, 0, 12.65], [2.12, 1.6, 12.65]], 0.55, 0.12, sh.C, [0, 0, 1]); // the strap in the team colour
  b.box(-0.3, 2.3, 9.3, 0.6, 0.4, 1.4, BLACK, 0.12); // a pistol on the hip
}
function sicHead(b, sh, R) {
  face(b, R, false);
  b.body(0.36, 0, [[14.92, 1.05, 1.2, 0.42], [15.18, 1.62, 1.8, 0.26], [15.52, 1.92, 2.14, 0.1], [15.75, 1.7, 1.7, -0.15]], '#241b14', 0.9, 14); // trimmed beard
  glasses(b, DARKLENS);
  b.body(0.1, 0, [[16.9, 2.14, 2.42, -0.06], [17.55, 2.02, 2.3, -0.14], [18.1, 1.55, 1.95, -0.2], [18.34, 0.7, 1.0, -0.26]], '#14100d', 0.9, 16); // slicked back hair
  b.body(-0.38, 0, [[15.55, 1.6, 1.15, 0.05], [16.5, 2.12, 1.55], [17.0, 2.0, 1.5, 0.05]], '#14100d', 0.9);
  b.fine(() => b.tube([[0.0, 1.14, 16.2, 0.1], [0.25, 1.3, 15.4, 0.07], [-0.3, 1.2, 14.7, 0.07]], '#d9d5c8', 5)); // the wire in his ear
}

// ---------------------------------------------------------------- who is who ----
const civil = (o) => ({ civil: true, gear: '#2a2c30', gearD: '#1a1b1e', skin: SKIN, glove: o.skin || SKIN, sole: '#d8d4c8', ...o });
addRoles({
  uzi: civil({ cloth: PRINT, pants: DENIM, skin: SKIN_D, boot: '#e4e0d4', bare: true, armband: true, belt: '#3a2a1c', chest: uziChest, head: uziHead }),
  smu: civil({ cloth: COAT, pants: '#2e2d32', boot: '#4a3522', sole: '#231a12', armband: true, chest: smuChest, head: smuHead }),
  erp: civil({ cloth: LEATHER, pants: '#33373f', stripe: '#d8d4c8', skin: SKIN_L, boot: '#1d1d20', armband: true, chest: erpChest, head: erpHead }),
  bos: civil({ cloth: PINCREAM, skin: SKIN_D, boot: '#7a4a2a', sole: '#2a1c10', buckle: GOLD, belt: '#3a2a1c', chest: bosChest, head: bosHead }),
  sic: civil({ cloth: PINBLACK, gear: '#2b2f35', gearD: '#1c1f23', boot: '#141416', sole: '#0c0c0d', armband: true, chest: sicChest, head: sicHead }),
});
// the gun hand of those who shoot one handed is where the Hoodlum's always was
const ONE = { ws: 0.62, R: [3.1, 1.3, 4.6], mode: 'gang' };
Object.assign(TF_HOLD, { uzi: { ws: 0.62, R: [3.1, 1.3, 5.3], mode: 'gang' }, smu: ONE, erp: ONE, bos: ONE, sic: { ws: 0.56, R: [3.4, 1.3, 5.4], L: [10.4, 1.3, 5.8], mode: 'rifle' } });
Object.assign(TF_GUNS, { uzi, smu: beretta, erp: chromePistol, bos: goldPistol, sic: goldAk });
