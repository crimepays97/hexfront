// model-worker.js - the workers of the factions (Bene 27.12.2026), one figure each, with the builder, joints and level of detail of the soldiers (model-tf.js):
// Terra Magnum's technician (hard hat, ear defenders, hi-vis vest), Krasny Vektor's oil man (quilted jacket, fur cap, pipe wrench) and Nunca Voltar's
// field hand (straw hat, braces, machete). La Familia hires none. sh.C is the accent (vest or scarf); the foreman of the yard wears the colour of his side.
import { pattern, addRoles, torsoBase, face, h3, BLACK, DARK, STEEL, BRASS, SKIN, SKIN_D, SKIN_L } from './model-tf.js';
import { jacket } from './model-wear.js';

const REFLEX = '#e6ebe6', WOOD = '#8a5a2e', HAIR_B = '#17100c';
const CHECK = pattern('check', '#d8cba6', '#8f4a36', '#b98a63', '#6d3428'); // a plaid shirt
const WADDED = pattern('blotch', '#46525c', '#3d4850', '#505d68', '#364048');
const FUR = pattern('blotch', '#5a4634', '#4a392a', '#6b5540', '#3d2f22');

const belt = (b, c, buckle = BRASS) => { b.body(0, 0, [[9.55, 3.95, 2.72], [10.2, 3.86, 2.66]], c, 0.75); b.box(1.38, 0, 9.62, 0.16, 0.72, 0.5, buckle); };
/** A sleeveless vest over the shirt: open at the front, the two reflecting bands round it and over the shoulders. */
function vest(b, c, fat = 1) {
  b.body(0, 0, [[10.5, 3.85, 2.62], [12.1, 4.5, 3.06], [13.25, 5.0, 3.24], [14.05, 4.6, 2.86], [14.6, 3.5, 2.2]].map(([z, w, d]) => [z, w * fat, d * fat]), c, 0.78);
  for (const z of [11.0, 12.35]) b.body(0, 0, [[z, (z < 12 ? 4.12 : 4.72) * fat, (z < 12 ? 2.82 : 3.18) * fat], [z + 0.42, (z < 12 ? 4.28 : 4.86) * fat, (z < 12 ? 2.92 : 3.24) * fat]], REFLEX, 0.78);
  for (const s of [-1, 1]) b.strap([[1.62 * fat, s * 1.3, 11.2], [1.68 * fat, s * 1.35, 13.2], [1.2 * fat, s * 1.4, 14.5], [0, s * 1.4, 14.85], [-1.25 * fat, s * 1.35, 14.4], [-1.68 * fat, s * 1.3, 13.0], [-1.6 * fat, s * 1.3, 11.2]], 0.5, 0.16, REFLEX);
  b.strap([[1.38 * fat, 0, 10.55], [1.6 * fat, 0, 12.3], [1.66 * fat, 0, 13.3], [1.3 * fat, 0, 14.3]], 0.2, 0.12, DARK);
}

// ---- Terra Magnum: the technician ----
function aegisChest(b, sh, R) {
  torsoBase(b, R); vest(b, sh.C); belt(b, '#3a2c1e');
  b.box(0.35, -2.2, 8.2, 1.5, 0.6, 1.5, '#5a4128', 0.16); b.tube([[0.1, -2.3, 9.4, 0.14], [0.1, -2.35, 10.7, 0.14]], '#c23a2a', 8); b.tube([[0.65, -2.3, 9.4, 0.13], [0.65, -2.35, 10.5, 0.13]], '#e0b32c', 8); // tool pouch, two screwdrivers
  b.tube([[0.2, 2.25, 9.0, 0.62], [0.2, 2.62, 9.0, 0.62]], '#e0b32c', 14, 40); b.fine(() => b.tube([[0.2, 2.62, 9.0, 0.3], [0.2, 2.68, 9.0, 0.3]], DARK, 10, 40)); // tape measure
  b.box(1.72, 1.35, 12.75, 0.5, 0.62, 1.15, BLACK, 0.1); b.tube([[1.75, 1.55, 13.8, 0.07], [1.75, 1.55, 15.0, 0.05]], BLACK, 6); // radio
  b.fine(() => { b.box(1.72, -1.2, 12.95, 0.1, 0.85, 0.6, '#f2f4f0', 0.04); b.box(1.78, -1.2, 13.25, 0.06, 0.6, 0.16, '#2f6f9a', 0.02); }); // the pass
}
function aegisHead(b, sh, R) {
  face(b, R);
  const c = '#f1f1ea', edge = '#c9ccc4';
  b.body(0.14, 0, [[16.85, 2.5, 2.92], [17.3, 2.44, 2.82], [17.85, 2.08, 2.42, -0.06], [18.28, 1.35, 1.6, -0.1], [18.46, 0.5, 0.6, -0.1]], c, 0.95, 18);
  b.hull([[1.3, -1.0, 16.82], [1.3, 1.0, 16.82], [2.35, -0.62, 16.78], [2.35, 0.62, 16.78], [1.3, -1.0, 17.0], [1.3, 1.0, 17.0], [2.35, -0.62, 16.9], [2.35, 0.62, 16.9]], c, 30); // peak
  for (const y of [-0.5, 0, 0.5]) b.strap([[1.4, y, 17.62], [0.3, y, 18.5 - Math.abs(y) * 0.12], [-1.05, y, 17.75]], 0.2, 0.14, edge); // ribs
  b.body(0.14, 0, [[16.95, 2.56, 2.98], [17.22, 2.53, 2.93]], sh.C, 0.95, 18); // the band in the accent
  for (const s of [-1, 1]) { b.tube([[0.05, s * 1.0, 16.2, 0.6, 0.5], [0.05, s * 1.45, 16.2, 0.68, 0.56], [0.05, s * 1.62, 16.2, 0.4, 0.34]], '#c23a2a', 12, 45); b.strap([[0.05, s * 1.38, 16.6], [0.05, s * 1.42, 17.3]], 0.26, 0.12, DARK, [1, 0, 0]); } // ear defenders
  for (const s of [-1, 1]) b.box(1.55, s * 0.46, 16.1, 0.12, 0.8, 0.44, '#f0c040', 0.14); b.box(1.58, 0, 16.38, 0.08, 0.24, 0.1, BLACK, 0.02); // yellow safety glasses
}

// ---- Krasny Vektor: the oil man ----
function krasnyChest(b, sh, R) {
  torsoBase(b, R, 1.1);
  b.body(0, 0, [[8.0, 4.5, 3.1], [8.6, 4.55, 3.15], [10.0, 4.1, 2.8]], R.cloth, 0.8); // the skirt of the jacket
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283185 + 0.35, x = Math.cos(a), y = Math.sin(a); b.fine(() => b.tube([[x * 1.42, y * 2.1, 8.3, 0.06], [x * 1.3, y * 1.95, 10.4, 0.06], [x * 1.55, y * 2.36, 12.2, 0.06], [x * 1.66, y * 2.6, 13.4, 0.06]], '#2c353c', 5)); } // the seams of the quilting
  b.strap([[1.55, 0, 8.1], [1.45, 0, 10.4], [1.62, 0, 12.4], [1.68, 0, 13.4], [1.3, 0, 14.5]], 0.34, 0.14, '#2c353c');
  b.fine(() => { for (const z of [9.0, 10.8, 12.0, 13.2]) b.box(1.6 + (z > 11 ? 0.08 : 0), 0.05, z, 0.12, 0.26, 0.26, BRASS, 0.04); });
  b.body(0.1, 0, [[14.2, 3.2, 3.1], [14.75, 3.0, 2.9], [15.15, 2.3, 2.4]], FUR, 0.9, 14); // fur collar
  b.strap([[1.62, -1.55, 14.0], [1.86, -0.5, 12.9], [1.75, 0.7, 11.5], [1.5, 1.7, 10.5]], 0.8, 0.14, sh.C, [0, 0.66, 0.75]); // the sash of the shift
  b.strap([[-1.5, -1.5, 14.0], [-1.9, -0.4, 12.6], [-1.6, 1.6, 10.6]], 0.8, 0.14, sh.C, [0, 0.66, 0.75]);
  belt(b, '#2b2119', STEEL);
  b.tube([[0.1, 2.5, 5.6, 0.24], [0.1, 2.5, 10.2, 0.24]], '#b5342a', 8, 40); b.box(0.1, 2.5, 10.1, 1.0, 0.42, 0.7, STEEL, 0.1); b.box(-0.25, 2.5, 10.75, 0.34, 0.42, 0.75, STEEL, 0.06); b.box(0.5, 2.5, 11.05, 0.95, 0.42, 0.42, STEEL, 0.06); // pipe wrench
  b.body(-0.9, -2.45, [[8.2, 0.9, 1.2], [8.6, 1.15, 1.5], [9.6, 1.1, 1.4], [9.9, 0.5, 0.6]], '#6f2a1e', 0.8, 12); b.tube([[-0.9, -2.45, 9.8, 0.12], [-0.4, -2.6, 10.6, 0.08]], STEEL, 7); // oil can
  b.fine(() => { for (let i = 0; i < 7; i++) b.box(1.5 + 0.12 * h3(i, 1, 2), -1.7 + 3.2 * h3(i, 3, 5), 10.9 + 2.2 * h3(i, 7, 4), 0.16, 0.3 + 0.3 * h3(i, 2, 2), 0.28, '#1c1a18', 0.05); }); // oil stains
}
function krasnyHead(b, sh, R) {
  face(b, R);
  b.box(1.5, 0, 15.66, 0.34, 1.3, 0.32, '#5a3a22', 0.12); for (const s of [-1, 1]) b.box(1.42, s * 0.7, 15.45, 0.26, 0.28, 0.36, '#5a3a22', 0.1); // moustache
  b.body(0.2, 0, [[16.75, 2.5, 2.85], [17.5, 2.6, 2.95, -0.02], [18.1, 2.2, 2.5, -0.06], [18.35, 1.2, 1.4, -0.08]], '#3a3f45', 0.88, 16); // cap
  b.hull([[1.35, -1.05, 16.75], [1.35, 1.05, 16.75], [1.95, -0.95, 16.85], [1.95, 0.95, 16.85], [1.35, -1.05, 17.85], [1.35, 1.05, 17.85], [1.8, -0.9, 17.85], [1.8, 0.9, 17.85]], FUR, 40); // the fur flap over the forehead
  for (const s of [-1, 1]) b.hull([[-0.9, s * 1.05, 17.4], [0.85, s * 1.05, 17.4], [-0.75, s * 1.0, 15.0], [0.5, s * 1.0, 15.0], [-0.9, s * 1.6, 17.3], [0.85, s * 1.6, 17.3], [-0.7, s * 1.5, 15.1], [0.45, s * 1.5, 15.1]], FUR, 40); // ear flaps hanging down
  b.hull([[-1.0, -1.1, 17.4], [-1.0, 1.1, 17.4], [-1.5, -1.0, 17.2], [-1.5, 1.0, 17.2], [-0.95, -1.0, 15.3], [-0.95, 1.0, 15.3], [-1.4, -0.9, 15.4], [-1.4, 0.9, 15.4]], FUR, 40);
  b.box(1.88, 0, 17.15, 0.14, 0.5, 0.42, sh.C, 0.08); // the mark on the fur
}

// ---- Nunca Voltar: the field hand ----
function freedomChest(b, sh, R) {
  torsoBase(b, R); jacket(b, R, 1, '#6b5a3a', '#4a3320');
  for (const s of [-1, 1]) b.strap([[1.5, s * 1.1, 10.3], [1.85, s * 1.2, 12.6], [1.4, s * 1.3, 14.4], [0.1, s * 1.3, 14.95], [-1.35, s * 1.1, 14.4], [-1.72, s * 0.4, 12.6], [-1.5, -s * 0.7, 10.3]], 0.42, 0.14, '#4a3320'); // braces
  belt(b, '#4a3320');
  b.strap([[0.7, 2.25, 9.6], [-0.3, 2.45, 7.2], [-1.2, 2.55, 4.9]], 0.85, 0.24, '#5a3c22', [1, 0, 0.4]); b.tube([[0.75, 2.25, 9.6, 0.2], [1.25, 2.2, 10.9, 0.22]], WOOD, 8); // the machete in its sheath
  b.body(-0.7, -2.45, [[8.2, 0.75, 1.0], [8.7, 1.15, 1.6], [9.5, 1.05, 1.4], [9.9, 0.4, 0.5], [10.3, 0.35, 0.4]], '#b08a4e', 0.95, 12); // a gourd with water
  b.body(0.2, 0, [[14.3, 2.7, 2.8], [14.75, 2.35, 2.6, 0.1], [15.15, 1.95, 2.15, 0.14]], sh.C, 0.9, 14); b.hull([[1.5, -0.75, 14.6], [1.5, 0.75, 14.6], [1.95, 0, 13.0], [1.35, 0, 14.4]], sh.C, 25); // neckerchief
  b.strap([[-1.2, -0.9, 10.2], [-1.75, -1.0, 9.0], [-1.7, -1.05, 7.6]], 0.8, 0.12, '#cfc6ac', [0, 1, 0]); // a rag in the belt
}
function freedomHead(b, sh, R) {
  face(b, R);
  b.box(1.5, 0, 15.68, 0.3, 1.1, 0.24, HAIR_B, 0.1); for (const s of [-1, 1]) b.box(1.42, s * 0.62, 15.5, 0.24, 0.24, 0.3, HAIR_B, 0.08);
  b.fine(() => b.box(1.4, 0, 15.2, 0.16, 0.7, 0.3, HAIR_B, 0.08));
  const m = b.lite ? 12 : 24, straw = '#d9b765', ring = (z, sx, sy) => Array.from({ length: m }, (_, i) => { const a = ((i + 0.5) / m) * 6.283185, w = typeof z === 'function' ? z(a) : z; return [0.25 + Math.cos(a) * sx, Math.sin(a) * sy, w]; });
  const wave = (z) => (a) => z + 0.32 * Math.sin(a) ** 4 - 0.18 * Math.max(0, Math.cos(a)); // the brim: turned up at the sides, down over the eyes
  b.rings([ring(17.12, 1.25, 1.12), ring(wave(16.85), 3.35, 3.05), ring(wave(17.0), 3.32, 3.02), ring(17.3, 1.28, 1.14)], straw, 35);
  b.body(0.2, 0, [[17.05, 2.22, 2.52], [17.9, 2.0, 2.26, -0.04], [18.55, 1.5, 1.75, -0.06], [18.75, 0.7, 0.85, -0.06]], '#cfab58', 0.92, 16);
  b.body(0.2, 0, [[17.2, 2.28, 2.58], [17.6, 2.18, 2.46, -0.02]], sh.C, 0.92, 16); // ribbon
  b.fine(() => { for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283185, z = wave(16.95)(a); b.leaf([0.25 + Math.cos(a) * 3.2, Math.sin(a) * 2.95, z], [0.25 + Math.cos(a + 0.05) * 3.2, Math.sin(a + 0.05) * 2.95, z], [0.25 + Math.cos(a) * (3.5 + 0.35 * h3(i, 2, 3)), Math.sin(a) * (3.2 + 0.35 * h3(i, 4, 1)), z - 0.1], '#e6c97c'); } }); // frayed edge
}

const man = (o) => ({ civil: true, holster: false, ...o });
addRoles({
  'wrk-aegis': man({ cloth: '#5f7386', pants: '#3f4a55', gear: '#5a4128', gearD: '#3a2c1e', skin: SKIN, glove: '#d08a2e', boot: '#7a5530', chest: aegisChest, head: aegisHead }),
  'wrk-krasny': man({ cloth: WADDED, pants: '#33383a', gear: '#2b2119', gearD: '#2b2119', skin: SKIN_L, hair: '#5a3a22', glove: '#6a4a2a', boot: '#1f1e1b', chest: krasnyChest, head: krasnyHead }),
  'wrk-freedom': man({ cloth: CHECK, pants: '#4f5b74', gear: '#4a3320', gearD: '#4a3320', skin: SKIN_D, glove: SKIN_D, boot: '#4a2f1b', chest: freedomChest, head: freedomHead }),
});
/** The accents the men of a yard wear in turn. */
export const ACCENT = { aegis: ['#f07a1e', '#d9e03a'], krasny: ['#c8342a', '#e08a1e'], freedom: ['#c8342a', '#2f6aa8', '#d9a62e'] };
export const WORKER_FACS = Object.keys(ACCENT);
/** Whose worker is shown: without a faction, and for La Familia (hires none), Terra Magnum's. */
export const workerFac = (fac) => (Object.hasOwn(ACCENT, fac ?? '') ? fac : 'aegis');
