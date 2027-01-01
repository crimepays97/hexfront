// model-vip.js - the VIPs of the other factions (vip.js, Bene 01.01.2027), on the same joints as every soldier (model-tf.js); the Cartel boss himself is in model-cartel.js.
// Invented men, no real person, no real badges: the President of Terra Magnum from the campaign picture (Bene); looks of the others designed by the AI: the Oil baron of Krasny Vektor in fur and gold,
// the Comandante of Nunca Voltar with his cartridge belts. Colour of the side: cap band, scarf, neckerchief. Plain colours only (no new tile in the camouflage atlas).
import { addRoles, TF_HOLD, TF_GUNS, torsoBase, face, BLACK, BRASS, SKIN, SKIN_D, SKIN_L } from './model-tf.js';
import { bandolier, beret, glasses, jacket } from './model-wear.js';
import { beretta, chromePistol, goldPistol } from './model-guns.js';
import { chain, lapels, tails } from './model-cartel.js';

const GOLD = '#c9a23c';
const GREY = '#b9b6ae', COAT = '#23242a', FUR = '#6b5038', FUR_L = '#8a6a4b', FIELD = '#565b38', FIELD_D = '#3f4329', BEARD = '#4a4038';
const ROUND = (i, n) => { const a = ((i + 0.5) / n) * Math.PI * 2; return [Math.cos(a), Math.sin(a)]; };

// ---------------------------------------------------------------- the President ----
// (Bene 01.01.2027: the man of the campaign poster, menu picture aegis21: navy suit, silver hair swept back, white shirt, green tie, gold pin; the band on his sleeves is the colour of his side)
const NAVY = '#1f2e4d', NAVY_L = '#2c3e63', NAVY_D = '#141e35', SHIRT = '#f4f1ea', TIE = '#2c8a43', TIE_D = '#1e6b33', TIE_L = '#7fc08a', SILVER = '#cfccc5', SILVER_L = '#eceae4', SILVER_D = '#a5a29b', CREASE = '#b98a6c';
function prsChest(b, sh, R) {
  torsoBase(b, R, 1.04);
  // the jacket: shaped at the waist, closed with one button, its skirt over the hips with two vents behind
  b.body(0, 0, [[8.75, 4.25, 2.95], [9.6, 4.05, 2.8], [10.7, 3.72, 2.56], [11.5, 3.95, 2.7], [12.3, 4.45, 2.95]], NAVY, 0.8, 18);
  for (const s of [-1, 1]) b.hull([[-0.9, s * 2.3, 14.86], [0.75, s * 2.3, 14.84], [-0.9, s * 2.72, 14.3], [0.8, s * 2.72, 14.3], [0, s * 1.2, 15.0], [-0.7, s * 2.5, 13.8], [0.7, s * 2.5, 13.8]], NAVY, 50); // padded shoulders
  // shirt front, its collar, the tie with its knot and stripes
  b.hull([[1.12, -0.6, 14.95], [1.12, 0.6, 14.95], [1.5, -0.8, 14.3], [1.5, 0.8, 14.3], [1.67, -0.62, 13.2], [1.67, 0.62, 13.2], [1.56, -0.22, 11.4], [1.56, 0.22, 11.4], [1.1, -0.95, 14.3], [1.1, 0.95, 14.3], [1.2, -0.22, 11.4], [1.2, 0.22, 11.4]], SHIRT, 20);
  b.body(0.12, 0, [[14.5, 1.85, 1.85, 0.05], [15.12, 1.6, 1.68, 0.1]], SHIRT, 0.95, 16);
  for (const s of [-1, 1]) b.hull([[1.0, s * 0.1, 15.06], [0.75, s * 0.75, 15.14], [1.45, s * 0.2, 14.72], [1.42, s * 0.82, 14.2], [1.1, s * 0.9, 14.62], [1.22, s * 0.2, 14.6]], '#ffffff', 15);
  b.hull([[1.4, -0.3, 14.86], [1.4, 0.3, 14.86], [1.66, -0.24, 14.78], [1.66, 0.24, 14.78], [1.62, -0.14, 14.36], [1.62, 0.14, 14.36], [1.3, 0, 14.4]], TIE_D, 25);
  b.hull([[1.56, -0.15, 14.42], [1.56, 0.15, 14.42], [1.74, -0.36, 12.3], [1.74, 0.36, 12.3], [1.7, 0, 11.5], [1.46, -0.15, 14.42], [1.46, 0.15, 14.42], [1.6, -0.36, 12.3], [1.6, 0.36, 12.3]], TIE, 20);
  b.fine(() => { for (let i = 0; i < 5; i++) { const q = 13.95 - i * 0.42, w = 0.17 + i * 0.045, x = 1.63 + i * 0.03; b.strap([[x + 0.02, -w, q - 0.1], [x + 0.02, w, q + 0.12]], 0.1, 0.06, TIE_L, [0, 0, 1]); } b.box(1.78, 0, 13.0, 0.08, 0.62, 0.09, GOLD, 0.02); }); // stripes, a gold clip
  // lapels with their notch, lying on the chest, a lighter edge
  for (const s of [-1, 1]) {
    b.hull([[1.5, s * 0.16, 11.35], [1.72, s * 0.2, 11.4], [1.72, s * 1.5, 13.55], [1.5, s * 1.55, 13.5], [1.4, s * 0.85, 14.2], [1.62, s * 0.8, 14.05], [1.66, s * 0.38, 12.3]], NAVY_L, 15);
    b.hull([[1.1, s * 0.62, 14.92], [1.3, s * 0.72, 14.75], [1.62, s * 0.88, 14.0], [1.6, s * 1.42, 13.95], [1.25, s * 1.42, 14.45], [0.85, s * 1.15, 14.9], [1.4, s * 0.9, 13.95]], NAVY_L, 15);
    b.fine(() => b.tube([[1.74, s * 0.24, 11.5, 0.05], [1.76, s * 1.48, 13.5, 0.05], [1.64, s * 0.95, 13.86, 0.05]], NAVY_D, 5));
    b.hull([[1.5, s * 0.85, 10.05], [1.5, s * 0.85, 10.4], [1.02, s * 1.85, 10.05], [1.02, s * 1.85, 10.4], [1.62, s * 0.88, 10.05], [1.62, s * 0.88, 10.38], [1.14, s * 1.9, 10.05], [1.14, s * 1.9, 10.38]], NAVY_L, 20); // pocket flaps
    b.fine(() => b.tube([[-1.38, s * 0.85, 11.2, 0.05], [-1.5, s * 0.85, 8.85, 0.05]], NAVY_D, 5)); // the vents
  }
  b.fine(() => b.tube([[1.44, 0.1, 11.3, 0.05], [1.5, 0.16, 8.85, 0.05]], NAVY_D, 5)); // where the front closes
  for (const q of [11.2, 10.45]) b.tube([[1.4, 0, q, 0.17], [1.6, 0, q, 0.15]], '#0e1424', 10);
  // the handkerchief in the colour of his side, folded in points; the gold star on the other lapel
  b.hull([[1.5, 1.55, 12.95], [1.42, 2.1, 12.95], [1.66, 1.6, 12.95], [1.56, 2.1, 12.95], [1.6, 1.62, 13.35], [1.58, 1.8, 13.2], [1.55, 1.98, 13.42], [1.48, 2.08, 13.1]], sh.C, 10);
  b.fine(() => b.box(1.58, 1.84, 12.9, 0.1, 0.72, 0.1, NAVY_D, 0.02));
  { const P = [], c = [1.8, -1.02, 13.1]; for (let i = 0; i < 10; i++) { const q = (i * Math.PI) / 5 + Math.PI / 2, r = i % 2 ? 0.11 : 0.27; P.push([c[0], c[1] + Math.cos(q) * r, c[2] + Math.sin(q) * r]); } for (let i = 1; i < 10; i += 2) b.leaf(P[i], P[(i + 1) % 10], P[(i + 2) % 10], GOLD); b.tube([[1.72, c[1], c[2], 0.14], [1.83, c[1], c[2], 0.13]], GOLD, 5); }
}
function prsHead(b, sh, R) {
  face(b, R, false);
  const sk = R.skin;
  // an older face: broad jaw, chin, cheeks, the folds beside the mouth, lines on the brow, heavy grey brows, a campaign smile
  b.body(0.3, 0, [[14.98, 1.05, 1.15, 0.36], [15.3, 1.72, 1.78, 0.16], [15.7, 1.96, 2.06, 0.08], [16.0, 2.04, 2.22]], sk, 0.84, 18);
  b.hull([[1.3, -0.34, 15.12], [1.3, 0.34, 15.12], [1.46, -0.26, 15.3], [1.46, 0.26, 15.3], [1.0, -0.4, 14.98], [1.0, 0.4, 14.98], [1.2, 0, 15.42]], sk, 60);
  for (const s of [-1, 1]) b.hull([[1.2, s * 0.34, 16.02], [1.0, s * 0.86, 16.04], [1.33, s * 0.42, 15.86], [1.3, s * 0.62, 15.86], [1.12, s * 0.84, 15.84], [1.14, s * 0.56, 15.5], [0.85, s * 0.9, 15.6]], sk, 80);
  b.hull([-1, 1].flatMap((s) => [[1.3, s * 0.4, 15.79], [1.44, s * 0.38, 15.79], [1.49, s * 0.2, 15.57], [1.35, s * 0.2, 15.57], [1.49, 0, 15.74]]), '#f6f2e8', 20); // teeth: a smile, its corners up
  b.tube([[1.4, -0.43, 15.82, 0.03], [1.46, -0.22, 15.56, 0.055], [1.48, 0, 15.51, 0.06], [1.46, 0.22, 15.56, 0.055], [1.4, 0.43, 15.82, 0.03]], '#a8604f', 6, 60); b.tube([[1.41, -0.42, 15.82, 0.025], [1.5, 0, 15.77, 0.04], [1.41, 0.42, 15.82, 0.025]], '#a8604f', 6, 60);
  for (const s of [-1, 1]) b.hull([[1.36, s * 0.18, 16.54], [1.34, s * 0.78, 16.44], [1.53, s * 0.2, 16.54], [1.44, s * 0.76, 16.44], [1.48, s * 0.22, 16.66], [1.34, s * 0.74, 16.56], [1.48, s * 0.48, 16.7]], SILVER_D, 30);
  b.fine(() => {
    for (const s of [-1, 1]) { b.tube([[1.4, s * 0.25, 15.95, 0.03], [1.345, s * 0.45, 15.76, 0.035], [1.3, s * 0.5, 15.56, 0.02]], CREASE, 5); b.tube([[1.43, s * 0.3, 16.13, 0.03], [1.4, s * 0.62, 16.12, 0.03]], CREASE, 5); b.tube([[1.2, s * 0.86, 16.34, 0.03], [1.0, s * 0.98, 16.42, 0.03]], CREASE, 5); b.box(1.5, s * 0.45, 16.28, 0.04, 0.1, 0.12, '#2f6f8a', 0.02); }
    for (const q of [16.86, 17.04]) b.tube([[1.22, -0.5, q, 0.025], [1.3, 0, q + 0.04, 0.03], [1.22, 0.5, q, 0.025]], CREASE, 5);
  });
  // the silver hair: full at the sides and the nape, on top combed back in heavy locks that rise over the brow and fall behind
  b.body(-0.3, 0, [[15.55, 1.45, 1.0, -0.1], [15.95, 1.95, 1.4, -0.05], [16.5, 2.4, 1.85, 0.02], [17.1, 2.56, 2.15, 0.08], [17.6, 2.46, 2.3, 0.15], [18.0, 1.9, 1.95, 0.12]], SILVER, 0.9, 20);
  for (const s of [-1, 1]) b.hull([[0.6, s * 1.08, 16.75], [0.62, s * 1.2, 17.3], [0.42, s * 1.1, 16.15], [0.62, s * 1.04, 16.2], [0.2, s * 1.18, 16.62], [-0.3, s * 1.26, 16.7], [-0.3, s * 1.28, 17.3], [0.95, s * 0.95, 17.3]], SILVER, 45);
  for (let i = -4; i <= 4; i++) {
    const y = i * 0.26, k = Math.abs(i) / 4, up = (i < 0 ? 0.1 : 0) - k * k * 0.34, c = [SILVER, SILVER_L, SILVER][((i + 9) % 3)];
    b.tube([[1.24 - k * 0.3, y * 0.95, 17.34, 0.12], [1.42 - k * 0.32, y * 1.0 + 0.04, 17.72 + up * 0.5, 0.24], [1.12 - k * 0.3, y * 1.04 + 0.08, 18.14 + up, 0.31], [0.4 - k * 0.1, y * 1.08 + 0.08, 18.26 + up, 0.33], [-0.5, y * 1.1, 18.08 + up, 0.33], [-1.06, y * 1.0, 17.55 + up * 0.5, 0.28], [-1.16, y * 0.88, 16.8, 0.2], [-0.98, y * 0.75, 15.95, 0.06]], c, 9, 60);
  }
  b.fine(() => { for (let i = -5; i <= 5; i++) { const y = i * 0.23 + 0.11, k = Math.abs(y) / 1.2; b.tube([[1.5 - k * 0.3, y, 17.78 - k * 0.15, 0.03], [1.2 - k * 0.3, y * 1.04, 18.42 - k * 0.34, 0.045], [0.3, y * 1.06, 18.56 - k * 0.36, 0.05], [-0.7, y * 1.08, 18.26 - k * 0.3, 0.045], [-1.34, y * 0.95, 17.4, 0.03]], i % 2 ? SILVER_D : SILVER_L, 5); } });
}

// ---------------------------------------------------------------- the Oil baron ----
function obaChest(b, sh, R) {
  torsoBase(b, R, 1.16); // a big man
  lapels(b, R, COAT, '#3a1418', 11.2);
  tails(b, R.cloth, 5.4); // a coat down to the knees
  b.body(0, 0, [[9.2, 4.45, 3.1], [10.6, 4.4, 3.05], [12.0, 4.6, 3.1]], R.cloth, 0.8);
  // the fur collar: thick, over the shoulders and down the front
  b.body(-0.1, 0, [[14.0, 4.5, 3.2], [14.7, 4.3, 3.3], [15.3, 3.1, 2.7], [15.55, 2.3, 2.1]], FUR, 0.85, 18);
  for (const s of [-1, 1]) b.tube([[1.2, s * 1.5, 14.6, 0.5], [1.6, s * 1.15, 13.2, 0.42], [1.66, s * 0.95, 11.9, 0.34], [1.6, s * 0.9, 11.0, 0.2]], FUR_L, 8, 60);
  b.fine(() => { for (let i = 0; i < 26; i++) { const [c, s] = ROUND(i, 26), z = 14.5 + (i % 3) * 0.25; b.leaf([c * 1.5 - 0.1, s * 2.05 - 0.1, z], [c * 1.5 - 0.1, s * 2.05 + 0.1, z], [c * 1.95 - 0.1, s * 2.5, z - 0.5], i % 2 ? FUR_L : FUR); } });
  b.body(0.3, 0, [[14.3, 2.3, 2.2, 0.3], [15.0, 1.95, 2.0, 0.25]], sh.C, 0.9, 14); b.strap([[1.9, 0.25, 14.3], [2.2, 0.35, 13.0], [2.2, 0.4, 11.9]], 0.75, 0.14, sh.C, [0, 1, 0]); // silk scarf of his side
  chain(b, 11.4, 2.25, 0.2);
  for (const z of [9.6, 10.5]) for (const s of [-1, 1]) b.box(2.02, s * 0.5, z, 0.14, 0.34, 0.34, GOLD, 0.1); // gold buttons
}
function obaHead(b, sh, R) {
  face(b, R);
  b.body(0.36, 0, [[14.92, 1.1, 1.25, 0.42], [15.2, 1.66, 1.84, 0.26], [15.52, 1.94, 2.16, 0.1]], '#8b8378', 0.9, 14); // short grey beard
  b.box(1.5, 0, 15.72, 0.3, 1.1, 0.22, '#8b8378', 0.1);
  glasses(b, '#c98a2c'); // amber lenses
  // the tall fur hat
  b.body(0.14, 0, [[16.72, 2.6, 2.95], [17.3, 2.75, 3.1], [18.3, 2.65, 3.0], [18.95, 2.35, 2.7, -0.05], [19.1, 1.4, 1.7, -0.05]], FUR, 0.9, 18);
  b.fine(() => { for (let i = 0; i < 48; i++) { const [c, s] = ROUND(i % 16, 16), z = 17.0 + Math.floor(i / 16) * 0.65; b.leaf([0.14 + c * 1.34, s * 1.5 - 0.1, z], [0.14 + c * 1.34, s * 1.5 + 0.1, z], [0.14 + c * 1.6, s * 1.78, z - 0.3], i % 2 ? FUR_L : FUR); } });
  b.box(1.52, 0, 17.5, 0.16, 0.62, 0.62, GOLD, 0.16); b.box(1.62, 0, 17.64, 0.1, 0.34, 0.34, sh.C, 0.1); // a gold pin with a stone
  b.tube([[1.55, -0.45, 15.42, 0.2], [2.9, -0.95, 15.35, 0.23]], '#4f3320', 8); b.tube([[2.9, -0.95, 15.35, 0.24], [3.12, -1.03, 15.34, 0.2]], '#b9b1a4', 8); b.tube([[3.1, -1.03, 15.34, 0.19], [3.24, -1.08, 15.33, 0.1]], '#e8792b', 8); // his cigar
}

// ---------------------------------------------------------------- the Comandante ----
function comChest(b, sh, R) {
  torsoBase(b, R, 1.06);
  jacket(b, R, 1.06, FIELD_D, '#3b2c1b');
  bandolier(b, '#5b3a22', '#8a7348', true);
  // the second belt, crossing the first
  b.strap([[1.6, 1.7, 14.2], [1.92, 0.6, 12.9], [1.95, -0.6, 11.7], [1.55, -1.8, 10.5], [-0.2, -2.1, 10.2], [-1.75, -1.0, 11.5], [-1.75, 0.8, 13.6], [-0.8, 1.6, 14.7], [0.4, 1.65, 14.85]], 0.8, 0.2, '#5b3a22', [0, 0.66, -0.75]);
  for (let i = 0; i < 6; i++) { const f = i / 5, y = 1.3 - 2.7 * f, z = 13.55 - 2.5 * f; b.tube([[2.15, y + 0.22, z - 0.26, 0.17], [2.15, y - 0.14, z + 0.14, 0.17], [2.15, y - 0.3, z + 0.32, 0.05]], BRASS, 7); }
  b.body(0.15, 0, [[14.4, 2.9, 2.8], [14.95, 2.5, 2.5, 0.05], [15.25, 2.0, 2.15, 0.08]], sh.C, 0.9, 16); b.hull([[1.5, -0.6, 14.9], [1.5, 0.6, 14.9], [2.15, 0, 13.3], [1.3, 0, 14.8]], sh.C, 20); // neckerchief of his side
  b.fine(() => { b.box(0.4, 2.45, 9.4, 1.0, 0.5, 1.7, '#3b2c1b', 0.16); b.box(0.2, 2.5, 11.0, 0.55, 0.36, 0.7, BLACK, 0.1); b.box(0.5, -2.4, 9.6, 1.3, 0.5, 1.5, '#8a7b52', 0.16); }); // holster, map case
}
function comHead(b, sh, R) {
  face(b, R);
  b.body(-0.4, 0, [[14.9, 1.7, 1.2, -0.1], [16.2, 2.2, 1.65], [17.0, 2.05, 1.6, 0.05]], BEARD, 0.9, 14); // hair down to the collar
  b.body(0.4, 0, [[14.05, 0.8, 0.8, 0.62], [14.55, 1.35, 1.25, 0.5], [15.05, 1.8, 1.9, 0.3], [15.5, 2.02, 2.24, 0.1], [15.8, 1.95, 2.0, -0.1]], BEARD, 0.9, 16); // a long full beard, grey at the chin
  b.body(0.62, 0, [[13.95, 0.5, 0.5, 0.62], [14.5, 0.85, 0.7, 0.66], [14.9, 0.7, 0.4, 0.8]], GREY, 0.9, 12);
  b.box(1.54, 0, 15.68, 0.34, 1.25, 0.28, BEARD, 0.12);
  glasses(b, '#1c2126');
  beret(b, '#6a1f22', sh.C);
}

const officer = (o) => ({ civil: true, gear: '#2a2c30', gearD: '#1a1b1e', skin: SKIN, glove: o.skin || SKIN, sole: '#1c1712', ...o });
addRoles({
  prs: officer({ cloth: NAVY, pants: '#1a2742', skin: SKIN_L, hair: SILVER_D, boot: '#121214', sole: '#0a0a0b', gearD: NAVY_D, belt: 'none', armband: true, cuff: SHIRT, chest: prsChest, head: prsHead }),
  oba: officer({ cloth: COAT, pants: '#2b2a2f', skin: SKIN, hair: '#8b8378', glove: '#15151a', boot: '#151417', buckle: GOLD, chest: obaChest, head: obaHead }),
  com: officer({ cloth: FIELD, pants: FIELD_D, skin: SKIN_D, hair: BEARD, boot: '#3a2a1a', belt: '#3b2c1b', chest: comChest, head: comHead }),
});
const ONE = { ws: 0.62, R: [3.1, 1.3, 4.6], mode: 'gang' };
Object.assign(TF_HOLD, { prs: ONE, oba: ONE, com: ONE });
Object.assign(TF_GUNS, { prs: beretta, oba: goldPistol, com: chromePistol });
