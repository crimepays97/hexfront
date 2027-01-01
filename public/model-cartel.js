// model-cartel.js - the men of La Familia (Bene 23.12.2026), with the same builder, joints and level of detail as the soldiers
// (model-tf.js). They are civilians: shirts, coats and suits instead of uniforms, each one his own. The team colour only marks the cloth
// over the Hoodlum's face, hat bands, armbands and the Sicario's chest strap. Looks chosen by the AI.
import { pattern, addRoles, TF_HOLD, TF_GUNS, torsoBase, magRow, face, BLACK, BRASS, SKIN, SKIN_D, SKIN_L } from './model-tf.js';
import { boonie, glasses, balaclava, beanie, bandana, fieldCap, jacket, chestRig, bandolier } from './model-wear.js';
import { uzi, beretta, chromePistol, goldPistol, goldAk, barrett, GOLD } from './model-guns.js';

const PRINT = pattern('print', '#2f5d62', '#c9b48a', '#b9624a', '#e2d9c0'); // the Hoodlum's shirt: flowers on teal
const DENIM = pattern('blotch', '#4a6183', '#455b7c', '#50688b', '#425778');
const PINCREAM = pattern('pin', '#e6dfca', '#cfc6ac'); // the boss's suit
const PINBLACK = pattern('pin', '#191b20', '#2c3038'); // the Sicario's
const COAT = pattern('blotch', '#6d5a3b', '#5c4b30', '#7a6644', '#4c3e28'); // the Smuggler's long coat
const LEATHER = pattern('blotch', '#26262c', '#1d1d22', '#313138', '#151519'); // the racketeer's jacket

const DARKLENS = '#0d1013';
/** A thick chain round the neck with whatever hangs from it. */
export function chain(b, z = 11.8, x = 2.0, r = 0.14) {
  b.tube([[1.05, -1.05, 14.75, r], [x - 0.25, -0.85, 13.6, r], [x, 0, z, r], [x - 0.25, 0.85, 13.6, r], [1.05, 1.05, 14.75, r]], GOLD, 7);
}
/** Lapels of an open jacket: the shirt shows between them. */
export function lapels(b, R, c, shirt, low = 10.3) {
  b.hull([[1.45, -0.95, 14.0], [1.45, 0.95, 14.0], [1.5, -0.25, low], [1.5, 0.25, low], [1.2, -0.95, 14.0], [1.2, 0.95, 14.0], [1.25, -0.25, low], [1.25, 0.25, low]], shirt, 20);
  for (const s of [-1, 1]) b.hull([[1.1, s * 0.75, 14.8], [1.62, s * 0.9, 13.7], [1.66, s * 0.25, low], [1.5, s * 1.55, 13.2], [1.45, s * 1.5, 14.2], [1.35, s * 0.6, 12.0]], c, 15);
}
/** The tails of a long coat hanging from the hips, open in front. */
export function tails(b, c, low) {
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

// ---------------------------------------------------------------- nine more looks of the Hoodlum (Bene 23.12.2026) ----
// Ten in all with the flower shirt above; which one a man wears is rolled from his unit (hoodRoll in model-soldier.js).
const FLANNEL = pattern('check', '#6e3a30', '#2c2a2b', '#8a5446', '#1e1c1d');
const BDU = pattern('blotch', '#63683f', '#474d2f', '#80774e', '#2f2a1f');
const WHITE = '#e8e4da', BONE = '#d8d4c8', NEARBLACK = '#17181b', HAIR = '#1d140d';
/** A strip of shirt showing down the front, from the collar to z0. */
const front = (b, c, w = 0.8, z0 = 10.2, x = 1.5) => b.hull([[x, -w, 14.2], [x, w, 14.2], [x + 0.08, -w * 0.6, z0], [x + 0.08, w * 0.6, z0], [x - 0.3, -w, 14.2], [x - 0.3, w, 14.2], [x - 0.22, -w * 0.6, z0], [x - 0.22, w * 0.6, z0]], c, 20);
const waistGun = (b) => b.box(1.55, -1.05, 9.5, 0.35, 0.55, 1.15, BLACK, 0.1);
const moustache = (b, w = 1.05, c = HAIR) => b.box(1.5, 0, 15.72, 0.28, w, 0.22, c, 0.08);
const goatee = (b, c = HAIR) => { moustache(b, 0.8, c); b.body(0.34, 0, [[14.9, 0.55, 0.6, 0.72], [15.3, 0.85, 0.72, 0.66], [15.45, 0.7, 0.4, 0.8]], c, 0.9, 12); };
/** A ball cap worn the right way round, the patch in the team colour. */
function capFront(b, c, mark) {
  b.body(0.2, 0, [[16.9, 2.2, 2.56], [17.55, 2.1, 2.42, -0.04], [18.05, 1.4, 1.7, -0.08], [18.2, 0.6, 0.7, -0.1]], c, 0.92, 16);
  b.hull([[1.35, -0.9, 16.95], [1.35, 0.9, 16.95], [2.55, -0.6, 16.85], [2.55, 0.6, 16.85], [1.35, -0.9, 17.1], [1.35, 0.9, 17.1], [2.55, -0.6, 16.97], [2.55, 0.6, 16.97]], c, 30);
  b.box(1.45, 0, 17.2, 0.14, 0.95, 0.46, mark, 0.04);
}

// 1: white tank top, khaki shorts and sneakers, a cloth in the team colour round the shaved head
function tankChest(b, sh, R) {
  torsoBase(b, R);
  b.body(0, 0, [[9.8, 3.55, 2.34], [10.9, 3.65, 2.44], [12.1, 4.34, 2.88], [13.1, 4.9, 3.06], [13.55, 3.6, 2.9]], WHITE, 0.78);
  for (const s of [-1, 1]) b.strap([[1.45, s * 1.25, 13.4], [1.0, s * 1.3, 14.6], [-0.2, s * 1.3, 14.9], [-1.25, s * 1.2, 14.2], [-1.45, s * 1.2, 13.4]], 0.6, 0.16, WHITE);
  chain(b, 11.6, 1.95, 0.14); waistGun(b);
  b.fine(() => { for (let y = -1.2; y <= 1.2; y += 0.4) b.tube([[1.5, y, 12.6, 0.04], [1.32, y, 10.6, 0.04]], '#cdc9bd', 4); });
}
function tankHead(b, sh, R) { face(b, R, false); goatee(b); bandana(b, sh.C); b.fine(() => b.tube([[0.15, 1.2, 16.0, 0.16], [0.15, 1.3, 15.75, 0.16]], GOLD, 7)); }

// 2: a tracksuit with white stripes, a thick chain, white shoes
function trackChest(b, sh, R) {
  torsoBase(b, R, 1.04);
  b.body(0.05, 0, [[14.45, 2.4, 2.35], [15.3, 2.05, 2.1, 0.06]], R.cloth, 0.95, 14); // the collar stands up
  b.strap([[1.3, 0, 10.0], [1.52, 0, 11.6], [1.62, 0, 13.3], [1.3, 0, 14.6]], 0.16, 0.1, '#b9bfc4');
  for (const s of [-1, 1]) for (const d of [0, 0.32]) b.strap([[0.5, s * (1.45 + d), 14.98 - d * 0.3], [0.2, s * (2.0 + d), 14.5 - d], [0.1, s * (2.45 + d * 0.3), 13.7 - d]], 0.16, 0.08, WHITE, [1, 0, 0]);
  b.body(0, 0, [[9.5, 3.8, 2.5], [10.3, 3.74, 2.46]], '#152531', 0.75);
  chain(b, 11.0, 2.0, 0.24); b.box(2.05, 0, 10.35, 0.24, 0.75, 0.75, GOLD, 0.18);
}
function trackHead(b, sh, R) { face(b, R); glasses(b, DARKLENS); capFront(b, NEARBLACK, sh.C); moustache(b, 0.9); }

// 3: a plaid flannel shirt buttoned at the neck only, baggy chinos, a low beanie
function flanChest(b, sh, R) {
  torsoBase(b, R, 1.1);
  front(b, NEARBLACK, 0.95, 10.0, 1.62);
  for (const s of [-1, 1]) b.hull([[1.2, s * 0.25, 14.9], [1.72, s * 0.55, 13.95], [1.5, s * 1.35, 14.45], [0.8, s * 1.0, 15.0]], R.cloth, 15);
  b.box(1.66, 0, 13.85, 0.22, 0.9, 0.42, R.cloth, 0.08); b.box(1.8, 0, 13.96, 0.08, 0.2, 0.2, BONE, 0.03);
  b.body(0, 0, [[9.0, 4.1, 2.75], [10.2, 3.95, 2.62]], R.cloth, 0.8); // the long shirt tail
  b.fine(() => b.tube([[2.0, -1.4, 9.5, 0.1], [2.3, -1.9, 7.6, 0.1], [1.6, -2.3, 8.0, 0.1], [0.4, -2.35, 9.4, 0.1]], '#b9bcb4', 6)); // wallet chain
}
function flanHead(b, sh, R) { face(b, R, false); glasses(b, DARKLENS); moustache(b, 1.25); beanie(b, NEARBLACK, sh.C); }

// 4: the vaquero: straw hat, leather vest, cartridge belt, big buckle, cowboy boots
function vaqChest(b, sh, R) {
  torsoBase(b, R);
  for (const s of [-1, 1]) {
    b.hull([[10.2, 0.75, 1.3], [12.1, 0.8, 1.55], [13.4, 1.15, 1.62], [14.35, 1.5, 1.2]].flatMap(([z, y, x]) => [[x, s * y, z], [x, s * (y + 1.15), z], [x - 0.4, s * y, z], [x - 0.5, s * (y + 1.3), z]]), '#5b3a22', 25);
    b.fine(() => { for (let i = 0; i < 5; i++) b.tube([[1.55, s * (0.85 + i * 0.22), 10.25, 0.07], [1.62, s * (0.9 + i * 0.24), 9.3, 0.05]], '#8a6238', 4); b.box(1.82, s * 1.45, 12.6, 0.1, 0.24, 0.24, '#d8d4c8', 0.04); });
  }
  b.body(-0.45, 0, [[10.2, 3.6, 1.8], [12.1, 4.3, 2.4], [13.6, 4.7, 2.2], [14.45, 3.6, 1.6]], '#4e3120', 0.75); // the back of the vest
  b.strap([[1.55, -0.3, 14.3], [1.7, 0, 13.3], [1.6, -0.25, 11.9]], 0.1, 0.08, NEARBLACK); b.strap([[1.55, 0.3, 14.3], [1.7, 0, 13.3], [1.6, 0.25, 11.9]], 0.1, 0.08, NEARBLACK); b.box(1.75, 0, 13.15, 0.18, 0.55, 0.6, '#3f9a96', 0.16); // bolo tie
  bandolier(b, '#6d4824', '#6d4824', true);
  b.box(1.45, 0, 9.55, 0.3, 1.25, 0.9, GOLD, 0.25); waistGun(b);
}
function vaqHead(b, sh, R) {
  face(b, R); moustache(b, 1.5); b.box(1.45, -0.68, 15.35, 0.22, 0.2, 0.5, HAIR, 0.06); b.box(1.45, 0.68, 15.35, 0.22, 0.2, 0.5, HAIR, 0.06);
  boonie(b, '#c3a062', sh.C, true);
  b.fine(() => b.tube([[1.9, -0.55, 15.45, 0.08], [2.9, -0.95, 15.2, 0.06]], '#c9a85a', 5)); // a straw between his teeth
}

// 5: grey hoodie with the hood up, the face covered to the eyes
function hoodChest(b, sh, R) {
  torsoBase(b, R, 1.12);
  b.hull([[1.62, -1.5, 10.6], [1.62, 1.5, 10.6], [1.82, -1.1, 12.0], [1.82, 1.1, 12.0], [1.2, -1.6, 10.6], [1.2, 1.6, 10.6], [1.35, -1.2, 12.0], [1.35, 1.2, 12.0]], '#505256', 25); // kangaroo pocket
  b.body(0, 0, [[9.3, 4.05, 2.7], [10.1, 3.95, 2.62]], '#45474b', 0.75);
  for (const s of [-1, 1]) { b.tube([[1.55, s * 0.5, 14.45, 0.09], [1.85, s * 0.62, 13.3, 0.09], [1.86, s * 0.58, 12.3, 0.09]], WHITE, 5); b.tube([[1.86, s * 0.58, 12.3, 0.16], [1.86, s * 0.58, 11.8, 0.16]], sh.C, 6); }
}
function hoodHead(b, sh, R) {
  face(b, R, false); balaclava(b, NEARBLACK, false);
  b.body(-0.3, 0, [[14.75, 3.2, 2.3, -0.1], [15.9, 2.85, 2.7, -0.18], [17.2, 2.66, 2.85, -0.2], [17.95, 2.0, 2.3, -0.25], [18.28, 0.8, 1.0, -0.3]], R.cloth, 0.9, 16);
  b.tube([[0.9, -1.25, 15.0, 0.24], [1.15, -1.34, 16.5, 0.24], [1.1, -0.9, 17.72, 0.24], [1.08, 0, 18.02, 0.24], [1.1, 0.9, 17.72, 0.24], [1.15, 1.34, 16.5, 0.24], [0.9, 1.25, 15.0, 0.24]], R.cloth, 8); // the rim round the face
}

// 6: a football shirt with a big number, jeans, a mohawk and a sweatband
function jerseyChest(b, sh, R) {
  torsoBase(b, R, 1.08);
  for (const [x, s] of [[1.78, 1], [-1.78, -1]]) { // "13" front and back
    b.box(x, s * 0.72, 11.3, 0.14, 0.3, 1.9, WHITE, 0.03);
    for (const z of [11.3, 12.1, 12.9]) b.box(x, -s * 0.45, z, 0.14, 0.95, 0.3, WHITE, 0.03);
    b.box(x, -s * 0.82, 11.3, 0.15, 0.3, 1.9, WHITE, 0.03);
  }
  for (const s of [-1, 1]) b.strap([[1.3, s * 0.7, 14.75], [1.68, 0, 13.75]], 0.3, 0.1, NEARBLACK);
  b.body(0, 0, [[9.2, 4.0, 2.66], [10.1, 3.85, 2.56]], R.cloth, 0.8);
  chain(b, 12.4, 1.85, 0.11); waistGun(b);
}
function jerseyHead(b, sh, R) {
  face(b, R, false); goatee(b);
  b.hull([[1.25, -0.22, 17.55], [1.25, 0.22, 17.55], [0.55, -0.18, 18.85], [0.55, 0.18, 18.85], [-1.0, -0.18, 18.6], [-1.0, 0.18, 18.6], [-1.65, -0.25, 16.7], [-1.65, 0.25, 16.7], [-0.3, -0.4, 17.3], [-0.3, 0.4, 17.3]], HAIR, 25);
  b.body(0.26, 0, [[16.9, 2.14, 2.52], [17.25, 2.08, 2.44, -0.02]], sh.C, 0.9, 16);
}

// 7: a denim jacket with brass stitching over a white shirt, mullet, aviators, a cloth in the team colour at the neck
function denimChest(b, sh, R) {
  torsoBase(b, R, 1.04);
  front(b, WHITE, 0.9, 10.3, 1.55);
  jacket(b, R, 1.04, '#c9a24a', '#3a2a1c');
  b.hull([[1.55, -1.05, 14.35], [1.55, 1.05, 14.35], [1.9, 0, 13.0], [1.1, -1.0, 14.85], [1.1, 1.0, 14.85]], sh.C, 20);
}
function denimHead(b, sh, R) {
  face(b, R); glasses(b, '#3b5560');
  b.body(-0.62, 0, [[14.5, 1.55, 0.8], [15.5, 2.05, 1.25], [16.5, 2.2, 1.55, 0.1]], HAIR, 0.9, 14); // long at the back
  b.body(0.14, 0, [[16.95, 2.1, 2.5], [17.7, 1.85, 2.2, -0.06], [18.15, 1.1, 1.4, -0.05], [18.28, 0.4, 0.6]], HAIR, 0.9, 16); // short on top
  b.tube([[1.55, -0.4, 15.42, 0.09], [2.6, -0.8, 15.3, 0.09]], '#e8e4da', 6); b.tube([[2.6, -0.8, 15.3, 0.1], [2.75, -0.86, 15.29, 0.07]], '#e8792b', 6);
}

// 8: plays soldier: olive shirt, black chest rig, camouflage trousers, a skull mask under a field cap
function milChest(b, sh, R) {
  torsoBase(b, R, 1.02);
  chestRig(b, '#2a2c2f', '#1c1e20', 4);
  b.box(-0.55, -2.35, 11.6, 0.9, 0.55, 1.6, '#1c1e20', 0.14); b.tube([[-0.8, -2.35, 13.2, 0.08], [-1.5, -2.45, 17.0, 0.05]], BLACK, 5); // radio
  b.body(-2.45, 0, [[10.8, 2.4, 0.9], [11.4, 2.85, 1.3], [13.1, 2.6, 1.2], [13.8, 1.8, 0.8]], '#3f4430', 0.65);
  b.fine(() => { b.strap([[0.9, -0.55, 14.85], [1.62, 0, 13.3], [0.9, 0.55, 14.85]], 0.08, 0.05, '#b9bcb4'); b.box(1.7, 0, 12.95, 0.1, 0.35, 0.55, '#b9bcb4', 0.06); }); // dog tags
}
function milHead(b, sh, R) {
  face(b, R, false); balaclava(b, NEARBLACK, true);
  for (let i = -3; i <= 3; i++) b.box(1.74 - Math.abs(i) * 0.055, i * 0.24, 15.12, 0.12, 0.15, 0.38, BONE, 0.02); // the teeth
  b.box(1.72, 0, 15.52, 0.12, 1.55, 0.1, BONE, 0.02);
  fieldCap(b, '#474d2f', sh.C);
}

// 9: Miami: a rose shirt open over the chest, white linen trousers, a shoulder holster, slicked hair
function miamiChest(b, sh, R) {
  torsoBase(b, R);
  lapels(b, R, '#a96b70', R.skin, 11.2);
  chain(b, 11.7, 1.95, 0.16);
  for (const s of [-1, 1]) b.strap([[1.55, s * 1.75, 11.6], [1.3, s * 1.7, 14.5], [-0.2, s * 1.55, 14.95], [-1.45, s * 0.9, 13.8], [-1.6, -s * 0.9, 11.6]], 0.3, 0.1, '#3a2a1c');
  b.box(0.45, -2.45, 11.0, 1.3, 0.55, 1.55, '#3a2a1c', 0.14); b.box(1.0, -2.6, 12.4, 0.5, 0.35, 0.8, BLACK, 0.1); // the pistol under the arm
  b.box(1.72, 1.45, 12.95, 0.14, 0.8, 0.55, sh.C, 0.06);
}
function miamiHead(b, sh, R) {
  face(b, R); glasses(b, '#6a4a1c'); moustache(b, 1.2);
  b.body(0.1, 0, [[16.9, 2.14, 2.42, -0.06], [17.6, 2.02, 2.3, -0.14], [18.2, 1.55, 1.95, -0.2], [18.46, 0.7, 1.0, -0.26]], HAIR, 0.9, 16);
  b.fine(() => { for (const s of [-1, 1]) b.strap([[0.65, s * 1.17, 16.4], [0.1, s * 1.22, 16.42], [-0.3, s * 1.2, 16.3]], 0.14, 0.08, GOLD, [0, 0, 1]); });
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

// ---------------------------------------------------------------- the Francotirador ----
// The sniper from the desert (Bene 26.12.2026, look by the AI): a dark wool poncho with woven bands, a belt of .50 rounds across it, a black hat, the face
// covered by a cloth in the team colour, amber shooting glasses, jeans and cowboy boots.
const PONCHO = '#7d3f30', BAND = ['#d09a3a', '#e6dabd', '#2f5a58'];
function fcoChest(b, sh, R) {
  torsoBase(b, R);
  b.body(-0.05, 0, [[9.0, 4.7, 3.3], [10.6, 4.75, 3.35], [12.4, 5.0, 3.4], [13.6, 5.15, 3.3], [14.5, 4.4, 3.0], [15.05, 2.7, 2.6]], PONCHO, 0.82, 16);
  for (const [z, h, w, d, c] of [[9.35, 0.42, 4.82, 3.42, 0], [10.0, 0.16, 4.84, 3.44, 1], [10.35, 0.3, 4.86, 3.46, 2], [12.75, 0.16, 5.14, 3.5, 1], [13.1, 0.34, 5.2, 3.46, 0]]) b.body(-0.05, 0, [[z, w, d], [z + h, w + 0.03, d]], BAND[c], 0.82, 16);
  for (const [x, dir] of [[1.42, 1], [-1.5, -1]]) { // it hangs to a point in front and behind
    b.hull([[x, -1.9, 9.6], [x, 1.9, 9.6], [x + dir * 0.24, -1.7, 9.6], [x + dir * 0.24, 1.7, 9.6], [x + dir * 0.35, -0.25, 7.1], [x + dir * 0.35, 0.25, 7.1], [x + dir * 0.5, 0, 7.2]], PONCHO, 25);
    b.fine(() => { for (let i = -5; i <= 5; i++) { const y = i * 0.32, z = 7.15 + Math.abs(i) * 0.46; const o = x + dir * (0.4 - Math.abs(i) * 0.05); b.tube([[o, y, z + 0.3, 0.07], [o, y, z - 0.35, 0.05]], BAND[1], 4); } });
  }
  b.body(0.15, 0, [[14.5, 3.1, 3.0], [14.95, 2.7, 2.7, 0.05], [15.25, 2.1, 2.3, 0.08]], sh.C, 0.9, 16); // the cloth round the neck
  b.strap([[1.62, -1.75, 14.2], [1.96, -0.6, 12.9], [1.98, 0.6, 11.7], [1.6, 2.0, 10.4], [-0.2, 2.62, 10.1], [-1.66, 1.7, 11.0], [-1.86, 0.4, 12.3], [-1.84, -0.9, 13.6], [-1.2, -1.7, 14.6], [0.3, -1.9, 15.0]], 0.95, 0.2, '#5b3a22', [0, 0.66, 0.75]);
  for (let i = 0; i < 6; i++) { const f = i / 5, y = -1.35 + 2.8 * f, z = 13.6 - 2.6 * f; b.tube([[2.2, y - 0.3, z - 0.36, 0.2], [2.2, y + 0.16, z + 0.16, 0.2], [2.2, y + 0.24, z + 0.25, 0.13], [2.2, y + 0.44, z + 0.48, 0.04]], BRASS, 8); }
}
function fcoHead(b, sh, R) {
  face(b, R);
  b.body(0.26, 0, [[14.75, 1.8, 2.05, 0.12], [15.4, 2.02, 2.38, 0.12], [15.95, 2.16, 2.5]], sh.C, 0.9, 16);
  b.hull([[1.5, -0.55, 15.0], [1.5, 0.55, 15.0], [2.0, 0, 13.7], [1.65, -0.4, 14.4], [1.65, 0.4, 14.4], [1.3, 0, 14.9]], sh.C, 20);
  glasses(b, '#c47a1e');
  boonie(b, '#1b1a1c', '#6d4824', true);
  b.body(0.2, 0, [[17.9, 1.9, 2.2, -0.05], [18.45, 1.5, 2.0, -0.08], [18.7, 0.7, 1.4, -0.1]], '#1b1a1c', 0.9, 16); // the high crown
  b.fine(() => { b.box(1.44, 0, 17.3, 0.12, 0.42, 0.34, GOLD, 0.05); b.leaf([0.3, 1.16, 17.35], [-0.3, 1.2, 17.45], [-0.7, 1.9, 19.0], '#8a5a2e'); });
}

// ---------------------------------------------------------------- who is who ----
const civil = (o) => ({ civil: true, gear: '#2a2c30', gearD: '#1a1b1e', skin: SKIN, glove: o.skin || SKIN, sole: '#d8d4c8', ...o });
addRoles({
  uzi: civil({ cloth: PRINT, pants: DENIM, skin: SKIN_D, boot: '#e4e0d4', bare: true, armband: true, belt: '#3a2a1c', chest: uziChest, head: uziHead }),
  smu: civil({ cloth: COAT, pants: '#2e2d32', boot: '#4a3522', sole: '#231a12', armband: true, chest: smuChest, head: smuHead }),
  erp: civil({ cloth: LEATHER, pants: '#33373f', stripe: '#d8d4c8', skin: SKIN_L, boot: '#1d1d20', armband: true, chest: erpChest, head: erpHead }),
  bos: civil({ cloth: PINCREAM, skin: SKIN_D, boot: '#7a4a2a', sole: '#2a1c10', buckle: GOLD, belt: '#3a2a1c', chest: bosChest, head: bosHead }),
  fco: civil({ cloth: PONCHO, pants: DENIM, skin: SKIN_D, glove: '#2c2018', boot: '#5a3822', sole: '#2a1c10', buckle: GOLD, belt: '#3a2a1c', kneels: true, anim: 'rock', chest: fcoChest, head: fcoHead }),
  sic: civil({ cloth: PINBLACK, gear: '#2b2f35', gearD: '#1c1f23', boot: '#141416', sole: '#0c0c0d', armband: true, chest: sicChest, head: sicHead }),
});
/** The ten looks of the Hoodlum: 'uzi0' is the flower shirt again, for a picture that wants just that one. */
const look = (o) => civil({ armband: true, belt: '#3a2a1c', ...o });
const HOODS = [
  look({ cloth: PRINT, pants: DENIM, skin: SKIN_D, boot: '#e4e0d4', bare: true, chest: uziChest, head: uziHead }),
  look({ cloth: SKIN_D, pants: '#8b7c55', skin: SKIN_D, boot: '#e4e0d4', bare: true, shorts: true, chest: tankChest, head: tankHead }),
  look({ cloth: '#23384a', stripe: WHITE, skin: SKIN, boot: '#e8e4da', chest: trackChest, head: trackHead }),
  look({ cloth: FLANNEL, pants: '#6d6a62', skin: SKIN_D, boot: '#2a2a2c', chest: flanChest, head: flanHead }),
  look({ cloth: '#cfc4a8', pants: DENIM, skin: SKIN, boot: '#7a4a28', sole: '#2a1c10', buckle: GOLD, chest: vaqChest, head: vaqHead }),
  look({ cloth: '#5d5f63', pants: '#2b2d31', skin: SKIN_L, boot: '#8a6238', chest: hoodChest, head: hoodHead }),
  look({ cloth: '#a8842c', pants: DENIM, skin: SKIN_L, boot: '#26262a', bare: true, chest: jerseyChest, head: jerseyHead }),
  look({ cloth: DENIM, pants: '#2e2f35', skin: SKIN_L, boot: '#8a5a30', sole: '#2a1c10', chest: denimChest, head: denimHead }),
  look({ cloth: '#4d533a', pants: BDU, skin: SKIN, boot: '#3a2f22', sole: '#1c1710', bare: true, chest: milChest, head: milHead }),
  look({ cloth: '#c98a8c', pants: '#e2dbc6', skin: SKIN_D, boot: '#7a4a2a', sole: '#2a1c10', bare: true, chest: miamiChest, head: miamiHead }),
];
HOODS.forEach((role, i) => { addRoles({ [`uzi${i}`]: role }); TF_HOLD[`uzi${i}`] = { ws: 0.62, R: [3.1, 1.3, 5.3], mode: 'gang' }; TF_GUNS[`uzi${i}`] = uzi; });
// the gun hand of those who shoot one handed is where the Hoodlum's always was
const ONE = { ws: 0.62, R: [3.1, 1.3, 4.6], mode: 'gang' };
Object.assign(TF_HOLD, { uzi: { ws: 0.62, R: [3.1, 1.3, 5.3], mode: 'gang' }, smu: ONE, erp: ONE, bos: ONE, sic: { ws: 0.56, R: [3.4, 1.3, 5.4], L: [10.4, 1.3, 5.8], mode: 'rifle' }, fco: { ws: 0.52, R: [2.6, 1.3, 4.6], L: [11.0, 1.3, 5.9], mode: 'rifle' } });
Object.assign(TF_GUNS, { uzi, smu: beretta, erp: chromePistol, bos: goldPistol, sic: goldAk, fco: barrett });
