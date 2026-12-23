// model-freedom.js - the fighters of Nunca Voltar (Bene 23.12.2026), with the same builder, joints and level of detail as the other
// soldiers (model-tf.js): olive field shirts, braces with pouches, black rubber boots, berets, soft caps and jungle hats. A broad sash
// across the chest and the patch on the shoulder are in the team colour. After Bene's photo of jungle guerrillas; no flags, no badges.
import { pattern, addRoles, TF_HOLD, TF_GUNS, TF_EXTRA, TF_BACK, torsoBase, face, h3, BLACK, SKIN, SKIN_D, SKIN_L, STEEL, BRASS } from './model-tf.js';
import { balaclava, boonie, fieldCap, beret, bandana, jacket, sack } from './model-wear.js';
import { m2, mosin, faust, faustHead, molotovTF, skorpion } from './model-guns.js';

const OLIVE = pattern('blotch', '#575f3d', '#4a5134', '#636a46', '#41462d');
const OLIVE_D = pattern('blotch', '#474d33', '#3c412c', '#52583a', '#333724');
const EARTH = pattern('blotch', '#6e573c', '#5c4831', '#7d6447', '#4a3a27'); // the digger's dirty clothes
const PANTS = pattern('blotch', '#4a4a3a', '#3d3d30', '#565543', '#343429');
const WEB = '#3b4228', WEB_D = '#2c321e', HAIR_B = '#17100c';

/** The sash from the left shoulder to the right hip, in the team colour with a dark edge; on front and back. */
function sash(b, c, edge) {
  const path = [[0.55, -1.5, 14.92], [1.5, -1.35, 14.25], [1.95, -0.45, 12.85], [1.98, 0.55, 11.6], [1.55, 1.7, 10.55]];
  const back = [[0.55, -1.5, 14.92], [-0.9, -1.45, 14.65], [-1.62, -0.6, 13.1], [-1.62, 0.6, 11.7], [-1.3, 1.7, 10.55]];
  for (const p of [path, back]) { b.strap(p, 0.95, 0.14, c, [0, 0.7, 0.72]); b.strap(p.map(([x, y, z]) => [x * 1.02, y + 0.36, z + 0.37]), 0.18, 0.16, edge, [0, 0.7, 0.72]); }
  b.strap([[1.55, 1.7, 10.55], [1.5, 2.2, 9.4], [1.35, 2.35, 8.2]], 0.6, 0.12, c, [0, 1, 0]); // its loose end at the hip
}
/** Braces with ammunition pouches on the belt and a canteen. */
function braces(b) {
  for (const s of [-1, 1]) {
    b.strap([[1.55, s * 1.45, 10.5], [1.78, s * 1.45, 12.6], [1.3, s * 1.4, 14.5], [0.1, s * 1.4, 15.0], [-1.35, s * 1.3, 14.4], [-1.72, s * 0.5, 12.6], [-1.5, -s * 0.9, 10.5]], 0.46, 0.14, WEB);
    for (const y of [1.05, 1.95]) { b.box(1.5 - (y > 1.5 ? 0.3 : 0), s * y, 9.35, 0.7, 0.8, 1.35, WEB, 0.14); b.box(1.55 - (y > 1.5 ? 0.3 : 0), s * y, 10.55, 0.78, 0.84, 0.3, WEB_D, 0.08); }
  }
  b.body(0, 0, [[9.75, 3.95, 2.7], [10.35, 3.9, 2.65]], WEB_D, 0.75);
  b.box(1.4, 0, 9.8, 0.16, 0.7, 0.48, BRASS);
  b.body(-0.9, 2.35, [[8.6, 0.7, 0.9], [9.0, 1.0, 1.25], [10.0, 0.95, 1.2], [10.3, 0.5, 0.6]], '#4f5638', 0.8, 12); // canteen
  b.fine(() => { for (const s of [-1, 1]) b.box(1.8, s * 1.45, 12.7, 0.14, 0.55, 0.4, BRASS, 0.04); });
}
/** What all fighters wear: the olive shirt, braces and the sash. */
function fighter(b, sh, R) {
  torsoBase(b, R);
  jacket(b, R, 1, '#2f3320', WEB_D);
  braces(b);
  sash(b, sh.C, sh.D);
}
const fightWith = (extra) => (b, sh, R) => { fighter(b, sh, R); extra?.(b, sh, R); };

/** The full beard: chin and cheeks, the moustache over it. */
function fullBeard(b) {
  b.body(0.36, 0, [[14.62, 0.8, 0.95, 0.5], [14.95, 1.5, 1.6, 0.36], [15.4, 1.98, 2.2, 0.14], [15.75, 1.9, 2.0, -0.1]], HAIR_B, 0.9, 16);
  b.box(1.5, 0, 15.68, 0.32, 1.2, 0.28, HAIR_B, 0.12);
}
function moustache(b) {
  b.box(1.5, 0, 15.68, 0.3, 1.1, 0.24, HAIR_B, 0.1);
  for (const s of [-1, 1]) b.box(1.42, s * 0.62, 15.5, 0.24, 0.24, 0.3, HAIR_B, 0.08);
}
const head = (hat) => (b, sh, R) => { face(b, R); b.body(-0.4, 0, [[15.3, 1.7, 1.2, 0.1], [16.2, 2.15, 1.6], [17.0, 2.0, 1.55, 0.05]], HAIR_B, 0.9); hat(b, sh, R); };

const gueHead = head((b) => { fullBeard(b); beret(b, '#15161a'); });
const gurHead = head((b, sh) => { moustache(b); boonie(b, '#4b5236', sh.C, true); b.body(0.2, 0, [[14.55, 2.0, 2.1, 0.1], [15.0, 1.8, 1.9, 0.14]], '#8a7c5c', 0.9, 14); });
const rsnHead = head((b, sh) => {
  boonie(b, '#545b3a', sh.C);
  b.body(0.24, 0, [[14.6, 2.3, 2.4], [15.1, 2.0, 2.3, 0.1], [15.7, 2.06, 2.42, 0.05]], '#69683f', 0.9, 14); // the scarf up over the mouth
  b.fine(() => { for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283185, x = 0.3 + Math.cos(a) * 1.3, y = Math.sin(a) * 1.3; b.leaf([x, y, 17.7], [x + 0.2, y + 0.2, 17.75], [x + Math.cos(a) * 1.1, y + Math.sin(a) * 1.1, 18.0 + 0.6 * h3(i, 3, 1) - 0.3], i % 2 ? '#7d8450' : '#5c6a3c'); } });
});
const rktHead = head((b, sh) => { moustache(b); fieldCap(b, OLIVE_D, sh.C); });
const molHead = head((b, sh) => {
  bandana(b, '#3f442c');
  b.body(0.26, 0, [[14.75, 1.75, 2.0, 0.12], [15.4, 1.98, 2.34, 0.12], [15.95, 2.14, 2.48]], sh.C, 0.9, 16); // the cloth over mouth and nose
  b.hull([[1.45, -0.5, 15.0], [1.45, 0.5, 15.0], [1.95, 0, 14.0], [1.25, 0, 14.9]], sh.C, 20);
});
function grbHead(b, sh, R) {
  face(b, R);
  b.body(0.3, 0, [[14.75, 1.75, 2.0, 0.1], [15.4, 1.98, 2.32, 0.1], [15.98, 2.14, 2.48]], '#8a7c5c', 0.9, 16); // the cloth against the dust
  b.body(0.14, 0, [[16.72, 2.5, 2.9], [17.25, 2.45, 2.8], [17.85, 2.1, 2.45, -0.06], [18.3, 1.35, 1.6, -0.1], [18.46, 0.5, 0.6, -0.1]], '#c9891c', 0.95, 18); // the old miner's helmet
  b.body(0.3, 0, [[16.68, 2.75, 3.3], [16.86, 2.72, 3.26]], '#a86f12', 0.95, 18); // its brim
  b.strap([[1.5, 0, 17.3], [0.3, 0, 18.52], [-1.0, 0, 17.9]], 0.4, 0.12, '#a86f12');
  b.box(1.68, 0, 17.15, 0.55, 0.85, 0.75, '#3a382f', 0.16); b.box(1.99, 0, 17.25, 0.14, 0.6, 0.52, '#fff0a0', 0.1); // the lamp
  b.fine(() => { b.tube([[1.45, 0.45, 17.4, 0.07], [0.2, 1.3, 17.55, 0.07], [-1.1, 0.4, 16.9, 0.07]], BLACK, 5); for (const s of [-1, 1]) b.box(1.3, s * 0.85, 15.9, 0.1, 0.45, 0.35, '#9a805e', 0.06); });
}

const gueChest = fightWith((b) => { b.body(-2.35, 0, [[10.9, 2.3, 0.9], [11.4, 2.7, 1.25], [13.0, 2.5, 1.1], [13.6, 1.7, 0.7]], WEB, 0.7); b.tube([[-2.3, -1.6, 13.9, 0.55], [-2.3, 1.6, 13.9, 0.55]], '#6b5f42', 12, 40); });
const rsnChest = fightWith((b) => { // the netting of leaves over shoulders and back
  b.body(-1.2, 0, [[11.0, 3.4, 0.6, -0.4], [12.6, 4.5, 1.0, -0.35], [14.0, 5.0, 1.4], [14.9, 3.2, 1.5, 0.35]], OLIVE_D, 0.75);
  const n = b.lite ? 30 : 120, tones = ['#6f7a42', '#4f5a32', '#8a8450', '#5d6b38'];
  for (let i = 0; i < n; i++) {
    const u = h3(i, 1, 2), v = h3(i, 3, 5), z = 10.8 + v * 4.0, y = (u - 0.5) * (3.2 + 2 * v), x = -1.9 - 0.3 * h3(i, 7, 7) + Math.max(0, z - 13.8) * 1.2, len = 0.6 + 0.9 * h3(i, 9, 4);
    b.leaf([x, y - 0.22, z], [x, y + 0.22, z], [x - 0.4 - 0.3 * h3(i, 6, 6), y + (h3(i, 2, 8) - 0.5), z - len], tones[i % 4]);
  }
});
const rktChest = fightWith((b) => { // a pack with two spare warheads
  b.body(-2.6, 0, [[10.2, 2.9, 1.1], [10.7, 3.3, 1.6], [12.8, 3.1, 1.45], [13.3, 2.3, 0.95]], WEB, 0.6);
  for (const y of [-0.85, 0.85]) { b.tube([[-2.75, y, 13.0, 0.3], [-2.85, y, 15.2, 0.3]], '#a8956a', 8); b.tube([[-2.85, y, 15.0, 0.35], [-2.9, y, 15.5, 0.8], [-3.0, y, 16.6, 0.8], [-3.1, y, 17.7, 0.14]], '#4f5a38', 10, 35); }
});
const molChest = fightWith((b) => { // a satchel of bottles at the left hip and rags in the belt
  b.body(0.1, -2.75, [[7.9, 0.9, 1.9], [8.4, 1.25, 2.5], [9.6, 1.2, 2.4], [9.9, 0.7, 1.7]], '#7a6b45', 0.6);
  for (const x of [-0.6, 0.3, 1.1]) { b.tube([[x, -2.8, 9.6, 0.38], [x, -2.82, 10.6, 0.38], [x, -2.85, 11.0, 0.18], [x, -2.85, 11.5, 0.17]], '#3f6a4a', 10, 40); b.tube([[x, -2.85, 11.45, 0.18], [x + 0.1, -2.95, 12.1, 0.24]], '#cfc6ac', 7); }
  b.fine(() => b.strap([[0.9, 2.0, 9.9], [1.25, 2.4, 8.8], [1.1, 2.5, 7.9]], 0.55, 0.1, '#c2b596', [0, 1, 0]));
});
function grbChest(b, sh, R) {
  torsoBase(b, R, 1.04);
  jacket(b, R, 1.04, '#3a2c1c', '#43321f');
  for (const s of [-1, 1]) {
    b.strap([[1.6, s * 1.35, 10.5], [1.82, s * 1.35, 12.6], [1.35, s * 1.35, 14.5], [-0.3, s * 1.35, 14.95], [-1.6, s * 1.2, 13.6], [-1.7, -s * 0.6, 11.0]], 0.5, 0.15, '#3d2e1e');
    b.box(1.55, s * 1.75, 9.2, 0.75, 1.05, 1.4, '#4a3a26', 0.18);
  }
  b.box(-2.3, 0, 10.6, 1.3, 2.9, 1.5, '#4a3a26', 0.3); // the roll under the spade
  b.fine(() => { b.tube([[1.9, -1.0, 9.9, 0.3], [2.05, -1.0, 8.4, 0.28]], '#8a5a2e', 8); b.box(2.05, -1.0, 8.1, 0.45, 1.0, 0.45, STEEL, 0.1); }); // a hand pick in the belt
}
/** The folding spade across the digger's back, a part of its own (he takes it into his hands to dig), in the place of the old one. */
function spade(b) {
  b.tube([[-2.7, -4.1, 11.8, 0.24], [-2.7, 3.3, 12.7, 0.24]], '#8a5a2e', 10, 40);
  b.hull([[-2.55, -3.0, 13.0], [-2.55, -3.0, 11.6], [-2.85, -5.4, 13.95], [-2.85, -5.6, 11.5], [-2.7, -7.5, 12.4], [-2.55, -4.0, 14.1], [-2.55, -6.6, 13.6], [-2.85, -3.0, 13.0], [-2.85, -3.0, 11.6], [-2.55, -5.4, 11.4], [-2.55, -6.8, 11.9]], STEEL, 20);
  b.box(-2.7, -3.0, 11.75, 0.6, 0.7, 1.1, '#3f474b', 0.12); // the hinge
  b.tube([[-2.7, 3.0, 12.65, 0.22], [-2.7, 4.2, 13.6, 0.2], [-2.7, 3.3, 14.3, 0.2], [-2.7, 2.9, 12.75, 0.2]], '#8a5a2e', 8, 40); // D grip
  b.fine(() => { for (const y of [-1.4, 1.3]) b.box(-2.72, y, 11.55, 0.7, 0.4, 1.75, '#2a2018', 0.1); });
}

const man = (o) => ({ cloth: OLIVE, pants: PANTS, gear: WEB, gearD: WEB_D, skin: SKIN_D, glove: o.skin || SKIN_D, boot: '#16170f', belt: WEB_D, holster: false, ...o });
const LEATHER = pattern('blotch', '#5a3c26', '#4e3320', '#64442c', '#442c1c'); // the pilot's flying jacket
const pilChest = fightWith((b) => {
  b.body(0.1, 0, [[14.5, 2.6, 2.9], [15.0, 2.3, 2.5], [15.25, 1.8, 2.0]], '#b8a47c', 0.9, 16); // the sheepskin collar
  for (const s of [-1, 1]) b.strap([[1.75, s * 0.9, 10.6], [2.05, s * 1.05, 12.8], [1.4, s * 1.15, 14.6], [-1.2, s * 1.1, 14.5]], 0.34, 0.12, '#2a2a26'); // seat harness
  b.box(2.05, 0, 11.6, 0.2, 0.9, 0.7, STEEL, 0.08);
});
const pilHead = head((b, sh) => {
  moustache(b);
  balaclava(b, '#4a2f1c'); // the leather flying helmet, the face open
  for (const s of [-1, 1]) { b.box(-0.05, s * 1.92, 16.0, 1.15, 0.5, 1.3, '#2b2f31', 0.2); b.box(-0.05, s * 2.2, 16.0, 0.7, 0.16, 0.8, '#7d858a', 0.08); } // headset
  b.tube([[0.1, 2.0, 15.6, 0.12], [1.35, 1.35, 15.15, 0.12], [1.85, 0.45, 15.2, 0.1]], '#1b1d1e', 8); b.box(1.9, 0.3, 15.2, 0.3, 0.45, 0.35, '#1b1d1e', 0.1); // microphone
  for (const s of [-1, 1]) { b.box(1.62, s * 0.55, 17.12, 0.3, 0.92, 0.6, '#2a2018', 0.16); b.box(1.8, s * 0.55, 17.12, 0.12, 0.66, 0.4, '#9cc3c9', 0.12); } // goggles pushed up
  b.strap([[1.6, -1.05, 17.15], [0.4, -1.95, 17.0], [-1.7, -1.1, 16.8], [-2.0, 0, 16.75], [-1.7, 1.1, 16.8], [0.4, 1.95, 17.0], [1.6, 1.05, 17.15]], 0.28, 0.1, '#2a2018', [0, 0, 1]);
  b.body(0.15, 0, [[14.3, 1.7, 1.95, 0.2], [14.75, 2.05, 2.2, 0.2], [15.05, 1.6, 1.8, 0.2]], sh.C, 0.9, 16); // the scarf in the colour of the side
  b.strap([[1.45, -0.7, 14.5], [1.95, -0.9, 13.6], [2.0, -1.0, 12.6]], 0.7, 0.1, sh.C, [0, 1, 0]);
});

addRoles({
  pil: man({ cloth: LEATHER, skin: SKIN, chest: pilChest, head: pilHead }),
  gue: man({ chest: gueChest, head: gueHead }),
  gur: man({ skin: SKIN, chest: gueChest, head: gurHead }),
  rsn: man({ cloth: OLIVE_D, pants: OLIVE_D, kneels: true, anim: 'bolt', chest: rsnChest, head: rsnHead }),
  rkt: man({ skin: SKIN_L, anim: 'rpg', kneels: true, chest: rktChest, head: rktHead }),
  mol: man({ bare: true, armband: true, chest: molChest, head: molHead }),
  grb: man({ cloth: EARTH, pants: EARTH, gear: '#5a4630', gearD: '#3d2e1e', glove: '#3a2a1b', boot: '#2e2216', armband: true, chest: grbChest, head: grbHead }),
});

Object.assign(TF_HOLD, {
  gue: { ws: 0.56, R: [3.4, 1.3, 5.4], L: [10.0, 1.3, 5.8], mode: 'rifle' },
  gur: { ws: 0.56, R: [3.4, 1.3, 5.4], L: [10.0, 1.3, 5.8], mode: 'rifle' },
  rsn: { ws: 0.52, R: [2.6, 1.3, 5.3], L: [10.0, 1.3, 6.0], mode: 'rifle' },
  rkt: { ws: 0.62, R: [2.2, 2.4, 5.4], L: [5.6, 2.4, 6.4], mode: 'tube' },
  mol: { ws: 0.7, R: [3, 1.3, 5.3], mode: 'throw' },
  grb: { ws: 0.62, R: [3.1, 1.3, 5.3], mode: 'gang' },
});
Object.assign(TF_GUNS, { gue: m2, gur: m2, rsn: mosin, rkt: faust, mol: molotovTF, grb: skorpion });
TF_EXTRA.rkt = { draw: faustHead, at: [0, 0, 0] };
TF_BACK.grb = spade;
