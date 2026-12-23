// model-krasny.js - the infantry of Krasny Vektor as real soldiers (Bene 23.12.2026), with the same builder, joints and level of detail as
// Terra Firma's (model-tf.js). Every role looks its own; the elite soldier stands out the most: black night gear, a four tube night sight,
// amber lenses. The team colour only marks the shoulders, the headgear or an armband. No flags, no ribbons, no real badges.
// Looks chosen by the AI after Bene's photos of Russian special forces.
import { pattern, addRoles, TF_HOLD, TF_GUNS, TF_EXTRA, torsoBase, carrier, magRow, radio, tourniquet, face, helmet, headset, h3, BLACK, DARK, STEEL, GLASS, SKIN, SKIN_D, SKIN_L } from './model-tf.js';
import { balaclava, beanie, boonie, bandana, steelDome, glasses, jacket, chestRig, bandolier, sack } from './model-wear.js';
import { akm, ak74m, ak12, svu, rpg7, rpgRound, flamer } from './model-guns.js';

const NIGHT = pattern('blotch', '#3b4144', '#2a2f33', '#474e50', '#191c1e'); // the elite soldier's dark camouflage
const EMR = pattern('digi', '#737a52', '#4d5838', '#9a9a6e', '#38321f'); // the pixel flora of the army
const REED = pattern('tiger', '#8d8d68', '#5f6b49', '#a7a17a', '#5a3b33'); // the old torn stripes of the nineties
const SMOCK = pattern('blotch', '#9aa192', '#7f8a78', '#b4b7a6', '#6e6b58'); // the marksman's faded smock
const KNIT = pattern('blotch', '#4f7a72', '#3a5c59', '#6b9086', '#7a4436');
const GORKA = pattern('blotch', '#8f7851', '#7d6845', '#9b855d', '#6b5839'); // the coyote mountain suit
const KHAKI = pattern('blotch', '#8c8359', '#79714b', '#989068', '#696141'); // the old field khaki
const FLORA = pattern('blotch', '#6e7457', '#4f5a42', '#8c8e6d', '#5e4a38');
const DENIM = pattern('blotch', '#43546c', '#364560', '#506179', '#2e3a4f'); // civilian jeans

const COAT = '#4f4a35', CANVAS = '#8a7b52', CANVAS_D = '#6d603f', KIRZA = '#1d1a17';

// ---------------------------------------------------------------- elite soldier ----
function eliChest(b, sh, R) {
  torsoBase(b, R);
  carrier(b, R);
  magRow(b, R, [-1.05, 0, 1.05], 2.22, DARK);
  b.box(2.08, 0.2, 12.85, 0.4, 2.0, 0.9, R.gearD, 0.16); // admin pouch
  for (const s of [-1, 1]) { b.box(0.5, s * 2.35, 10.9, 0.95, 0.55, 1.35, R.gear, 0.2); b.fine(() => b.tube([[0.5, s * 2.38, 12.2, 0.22], [0.5, s * 2.38, 12.6, 0.22]], STEEL, 8)); } // grenades
  b.body(0.05, 0, [[14.6, 3.1, 2.9], [15.15, 2.75, 2.6, 0.05]], R.gear, 0.8, 16); // the armoured collar
  b.hull([[1.55, -0.95, 10.6], [1.55, 0.95, 10.6], [1.6, -0.55, 8.5], [1.6, 0.55, 8.5], [1.2, -0.95, 10.6], [1.2, 0.95, 10.6], [1.3, -0.55, 8.5], [1.3, 0.55, 8.5]], R.gear, 20); // groin flap
  b.body(-2.4, 0, [[10.9, 2.7, 0.9], [11.4, 3.0, 1.2], [13.6, 2.8, 1.1], [14.1, 1.9, 0.7]], R.gearD, 0.55); // flat back panel
  b.fine(() => {
    for (const s of [-1, 1]) b.tube([[-2.6, s * 0.95, 14.0, 0.08], [-3.0, s * 1.2, 17.0 + s * 0.6, 0.05]], BLACK, 5); // two antennas
    b.box(-3.05, 0, 11.5, 0.3, 1.8, 0.5, BLACK, 0.08); b.box(-3.05, 0, 12.4, 0.3, 1.8, 0.5, BLACK, 0.08);
  });
  radio(b, R, 20.0);
  tourniquet(b);
}
function eliHead(b, sh, R) {
  face(b, R, false);
  balaclava(b, '#1b1e20');
  helmet(b, '#1f2224', sh.C);
  headset(b, '#151718', false);
  glasses(b, '#d8912c'); // amber lenses
  b.box(1.75, 0, 17.55, 0.4, 0.55, 0.5, BLACK, 0.08); // the arm of the night sight
  b.box(2.0, 0, 17.95, 0.45, 1.9, 0.3, DARK, 0.08); // its bridge
  for (const y of [-0.9, -0.33, 0.33, 0.9]) { // four tubes, flipped up
    b.tube([[1.75, y, 18.15, 0.27], [2.5, y * 1.06, 18.6, 0.27]], '#26292b', 10, 40);
    b.tube([[2.5, y * 1.06, 18.6, 0.32], [2.78, y * 1.08, 18.77, 0.32]], BLACK, 10, 40);
    b.fine(() => b.tube([[2.78, y * 1.08, 18.77, 0.22], [2.81, y * 1.08, 18.79, 0.22]], '#58c48a', 10, 40));
  }
  b.fine(() => { b.box(-1.0, 0, 18.0, 0.5, 0.45, 0.35, BLACK, 0.08); b.box(-1.0, 0, 18.36, 0.24, 0.24, 0.14, '#9fd8a8', 0.03); }); // strobe
}

// ---------------------------------------------------------------- the recruits (four of them) ----
function recruitChest(b, sh, R) {
  torsoBase(b, R, 1.06); // the jacket is a size too big
  jacket(b, R, 1.06, DARK, R.belt);
  if (R.kit === 'bandolier') { bandolier(b, CANVAS_D, CANVAS); b.box(0.9, -2.1, 9.7, 1.0, 0.6, 1.5, CANVAS, 0.2); b.box(-0.4, 2.15, 9.6, 1.0, 0.7, 1.4, '#59613f', 0.3); } // pouch and canteen
  else if (R.kit === 'rig') { chestRig(b, CANVAS, CANVAS_D, 3); sack(b, '#77704d', CANVAS_D, 0.85); }
  else if (R.kit === 'roll') { // the greatcoat rolled and slung across him
    b.tube([[1.75, 1.75, 10.5], [2.05, 0.4, 12.1], [1.6, -1.2, 14.0], [0.3, -1.75, 15.0], [-1.3, -1.5, 14.4], [-2.05, -0.1, 12.5], [-1.7, 1.5, 10.8], [0.0, 2.25, 10.1], [1.75, 1.75, 10.5]].map((p) => [...p, 0.55]), COAT, 10, 60);
    b.fine(() => { for (const p of [[2.05, 0.4, 12.1], [-2.05, -0.1, 12.5]]) b.tube([[p[0], p[1] - 0.14, p[2] - 0.16, 0.62], [p[0], p[1] + 0.14, p[2] + 0.16, 0.62]], BLACK, 10, 40); });
    for (const y of [-1.2, 0.0]) b.box(1.75, y - 0.3, 9.6, 0.55, 0.85, 1.2, CANVAS_D, 0.14);
  } else { // a gas mask bag on one strap and two pouches on the belt
    b.strap([[1.7, -1.4, 14.4], [1.9, 0.2, 12.2], [1.4, 1.9, 10.6], [0.4, 2.35, 9.8]], 0.45, 0.14, CANVAS_D, [0, 0.8, 0.6]);
    b.body(0.1, 2.5, [[8.3, 0.9, 1.5], [8.8, 1.25, 2.0], [10.2, 1.2, 1.9], [10.5, 0.7, 1.3]], CANVAS, 0.6);
    for (const y of [-1.35, 0.1]) b.box(1.7, y, 9.7, 0.55, 0.95, 1.3, '#585236', 0.14);
  }
  b.fine(() => { b.box(1.75, -1.3, 12.55, 0.08, 0.42, 0.42, sh.C, 0.03); }); // a small tab on the pocket
}
function recruitHead(b, sh, R) {
  face(b, R, R.hat !== 'pot');
  if (R.hat === 'pot') steelDome(b, '#545b3a', sh.C);
  else if (R.hat === 'beanie') beanie(b, '#2f3238', sh.C);
  else if (R.hat === 'panama') boonie(b, '#8a8058', sh.C);
  else { bandana(b, '#4d5238'); b.body(0.24, 0, [[16.86, 2.24, 2.62], [17.14, 2.22, 2.6]], sh.C, 0.92, 16); }
}

// ---------------------------------------------------------------- the marksman (Ochotnik) ----
function snkChest(b, sh, R) {
  torsoBase(b, R, 1.04);
  jacket(b, R, 1.04, '#55584a', '#3c3f33');
  b.body(-1.45, 0, [[13.0, 2.4, 0.9, -0.3], [14.0, 3.4, 1.6, -0.2], [14.9, 3.1, 1.6, 0.1], [15.4, 2.2, 1.1, 0.3]], R.cloth, 0.85, 14); // the hood lying on his back
  for (const y of [-0.95, 0.05]) b.box(1.85, y, 10.7, 0.55, 0.9, 1.35, R.gear, 0.14); // two pouches
  b.strap([[1.6, -1.6, 14.3], [1.85, -1.4, 12.2], [1.6, -1.55, 10.4]], 0.4, 0.14, R.gearD, [0, 1, 0]);
  b.strap([[1.6, 1.6, 14.3], [1.85, 1.4, 12.2], [1.6, 1.55, 10.4]], 0.4, 0.14, R.gearD, [0, 1, 0]);
  // the pixel rucksack with dry grass stuck into it and a wooden handle that looks out
  b.body(-3.0, 0, [[9.9, 2.8, 1.5], [10.5, 3.5, 2.2], [12.6, 3.6, 2.3, -0.1], [13.9, 3.0, 1.8], [14.4, 2.0, 1.2, 0.15]], EMR, 0.6);
  b.box(-4.35, 0, 10.5, 0.65, 2.5, 2.3, EMR, 0.28);
  for (const s of [-1, 1]) b.box(-3.0, s * 2.0, 10.4, 1.4, 0.7, 2.4, EMR, 0.28);
  b.tube([[-3.3, 1.2, 12.0, 0.24], [-3.6, 1.55, 16.6, 0.24]], '#9a6b3c', 8); b.box(-3.62, 1.57, 16.5, 0.6, 0.6, 0.5, '#7c532f', 0.14);
  b.fine(() => { for (const z of [10.8, 13.2]) b.strap([[-1.9, -1.7, z], [-4.1, -1.9, z], [-4.75, 0, z], [-4.1, 1.9, z], [-1.9, 1.7, z]], 0.2, 0.08, BLACK, [0, 0, 1]); });
  const n = b.lite ? 16 : 70, straw = ['#b9a862', '#9c8d52', '#7d8450', '#c9bb7c'];
  for (let i = 0; i < n; i++) {
    const u = h3(i, 11, 3), v = h3(i, 5, 9), y = (u - 0.5) * 3.8, x = -3.0 - 1.4 * h3(i, 2, 2), z = 13.1 + v * 1.3, len = 1.0 + 1.3 * h3(i, 8, 1), lean = (h3(i, 4, 7) - 0.5) * 1.4;
    b.leaf([x, y - 0.1, z], [x, y + 0.1, z], [x - 0.2 - 0.6 * h3(i, 6, 1), y + lean, z + len], straw[i % 4]);
  }
}
function snkHead(b, sh, R) {
  face(b, R, true);
  balaclava(b, '#272d38', false); // the dark face cloth up to the nose
  beanie(b, KNIT, sh.C);
}

// ---------------------------------------------------------------- the RPG man ----
/** The hood of the mountain suit, up: a shell round the back, the sides and the top, open in front. */
function hood(b, c) {
  const both = (pts) => b.hull(pts.flatMap(([x, y, z]) => [[x, -y, z], [x, y, z]]), c, 45);
  both([[-1.65, 0.6, 15.2], [-1.75, 1.0, 16.8], [-1.35, 0.85, 18.0], [-0.9, 1.45, 15.1], [-1.0, 1.62, 16.8], [-0.7, 1.4, 18.0], [-0.2, 0.9, 18.45]]); // back
  both([[-0.7, 1.35, 17.85], [-0.2, 0.9, 18.45], [1.0, 1.15, 18.15], [1.7, 0.75, 17.75], [1.55, 1.3, 17.45], [-0.6, 1.5, 17.45]]); // top with its brow
  for (const s of [-1, 1]) b.hull([[-1.0, 1.62, 15.0], [-1.0, 1.62, 17.6], [0.85, 1.45, 15.1], [1.55, 1.3, 17.5], [1.0, 1.55, 16.4], [-1.0, 1.25, 15.0], [-1.0, 1.25, 17.6], [0.85, 1.2, 15.1], [1.3, 1.1, 17.4]].map(([x, y, z]) => [x, s * y, z]), c, 45);
  b.body(0.1, 0, [[14.5, 3.1, 2.8], [15.1, 2.4, 2.4, 0.1]], c, 0.85, 16); // the collar of the hood
}
function rpgChest(b, sh, R) {
  torsoBase(b, R, 1.04);
  jacket(b, R, 1.04, '#4b3f2a', '#40382a');
  for (const y of [-1.0, 0.2]) b.box(1.82, y, 10.75, 0.55, 1.05, 1.45, R.gear, 0.14);
  for (const s of [-1, 1]) b.strap([[1.5, s * 1.35, 10.7], [1.7, s * 1.35, 13.0], [1.1, s * 1.35, 14.6], [-0.4, s * 1.35, 14.8], [-1.8, s * 1.1, 13.6]], 0.48, 0.16, R.gearD);
  b.body(-2.55, 0, [[9.8, 2.9, 1.1], [10.3, 3.4, 1.55], [12.6, 3.3, 1.5], [13.0, 2.6, 1.0]], R.gear, 0.6); // the satchel for the rounds
  for (const y of [-1.0, 0.0, 1.0]) { // three spare rockets looking out over his shoulders
    b.tube([[-2.6, y, 12.6, 0.3], [-2.75, y, 15.2 + 0.5 * (y === 0), 0.3]], '#3f4530', 8);
    const z = 15.2 + 0.5 * (y === 0);
    b.tube([[-2.75, y, z, 0.3], [-2.78, y, z + 0.5, 0.52], [-2.86, y, z + 1.5, 0.52], [-2.95, y, z + 2.3, 0.14]], '#5a603e', 10, 35);
  }
  b.fine(() => b.strap([[-3.4, -1.7, 11.6], [-3.45, 0, 11.6], [-3.4, 1.7, 11.6]], 0.22, 0.08, BLACK, [0, 0, 1]));
}
function rpgHead(b, sh, R) {
  face(b, R, false);
  balaclava(b, '#a1875c'); // tan mask
  hood(b, R.cloth);
  b.strap([[0.9, -1.62, 17.35], [-0.6, -1.74, 17.3], [-1.72, 0, 17.2], [-0.6, 1.74, 17.3], [0.9, 1.62, 17.35]], 0.42, 0.12, sh.C, [0, 0, 1]); // the band round the hood
}

// ---------------------------------------------------------------- the Scorcher ----
function flameChest(b, sh, R) {
  torsoBase(b, R, 1.05);
  const PL = R.gear, PD = R.gearD, HZ = '#d0701f';
  b.body(0, 0, [[9.9, 4.0, 2.9], [11.6, 5.1, 3.6], [13.3, 5.5, 3.7], [14.3, 4.4, 2.9], [14.8, 2.7, 2.2]], PD, 0.72, 16); // the fire proof vest
  for (const [x0, x1] of [[1.6, 2.35], [-1.6, -2.1]]) b.hull([[1.7, 10.9], [2.15, 12.0], [2.1, 13.3], [1.3, 14.2]].flatMap(([w, z]) => [-1, 1].flatMap((s) => [[x0, s * w, z], [x1, s * (w - 0.35), z]])), PL, 25); // breast and back plate
  b.box(2.36, 0, 11.75, 0.2, 3.5, 0.7, HZ, 0.08); // hazard band
  b.fine(() => {
    for (const y of [-1.2, -0.4, 0.4, 1.2]) b.box(2.48, y, 11.75, 0.08, 0.34, 0.7, BLACK, 0.02);
    for (const s of [-1, 1]) for (const z of [11.2, 13.1]) b.box(2.36, s * 1.55, z, 0.16, 0.26, 0.26, STEEL, 0.06); // bolts
  });
  b.hull([[2.1, -1.2, 10.4], [2.1, 1.2, 10.4], [2.0, -0.8, 8.2], [2.0, 0.8, 8.2], [1.6, -1.2, 10.4], [1.6, 1.2, 10.4], [1.55, -0.8, 8.2], [1.55, 0.8, 8.2]], PL, 20); // apron
  b.body(0.05, 0, [[14.55, 3.4, 3.1], [15.2, 3.0, 2.8, 0.05]], PL, 0.8, 16); // neck guard
  // the two fuel tanks with their bands, valves and gauge
  for (const s of [-1, 1]) {
    b.tube([[-3.35, s * 1.15, 9.6, 0.5], [-3.35, s * 1.15, 10.2, 1.05], [-3.35, s * 1.15, 14.2, 1.05], [-3.35, s * 1.15, 14.9, 0.55]], '#8b3b23', 14, 40);
    for (const z of [10.8, 13.4]) b.tube([[-3.35, s * 1.15, z, 1.12], [-3.35, s * 1.15, z + 0.35, 1.12]], STEEL, 14, 40);
    b.tube([[-3.35, s * 1.15, 14.9, 0.28], [-3.35, s * 1.15, 15.6, 0.28]], STEEL, 8);
    b.fine(() => b.tube([[-3.35, s * 1.15, 15.6, 0.5], [-3.35, s * 1.15, 15.75, 0.5]], '#c9a227', 10));
  }
  b.box(-2.4, 0, 10.6, 0.5, 3.6, 3.4, PD, 0.2); // the carrying frame
  b.tube([[-3.35, -1.15, 15.3, 0.16], [-3.35, 0, 15.9, 0.16], [-3.35, 1.15, 15.3, 0.16]], BLACK, 8);
  b.tube([[-3.6, 0.9, 9.9, 0.32], [-2.6, 2.6, 9.4, 0.32], [-0.4, 3.0, 10.4, 0.32], [1.4, 2.4, 11.2, 0.32]], BLACK, 8); // feed hose
  b.fine(() => { b.tube([[-4.45, 0, 12.3, 0.55], [-4.6, 0, 12.3, 0.55]], '#c9a227', 14); b.tube([[-4.6, 0, 12.3, 0.4], [-4.63, 0, 12.3, 0.4]], '#e4ddd2', 14); });
}
function flameHead(b, sh, R) {
  const PL = '#666c70', PD = R.gearD;
  b.body(0.22, 0, [[15.05, 2.9, 3.0], [15.6, 3.1, 3.3], [16.8, 3.2, 3.45], [17.8, 2.9, 3.1, -0.05], [18.45, 2.0, 2.2, -0.15], [18.72, 0.8, 0.95, -0.2]], PL, 0.9, 20); // the closed helmet
  b.hull([[1.95, -1.35, 15.6], [1.95, 1.35, 15.6], [2.15, -1.3, 17.15], [2.15, 1.3, 17.15], [1.4, -1.55, 15.5], [1.4, 1.55, 15.5], [1.5, -1.55, 17.25], [1.5, 1.55, 17.25]], '#15191d', 30); // visor
  b.box(2.18, 0, 16.5, 0.1, 2.3, 0.32, '#ff9b3d', 0.04); // the glowing slit
  for (const [z, h] of [[15.35, 0.28], [17.2, 0.3]]) b.box(1.9, 0, z, 0.55, 2.9, h, PD, 0.08); // visor frame
  for (const s of [-1, 1]) { b.tube([[0.9, s * 1.62, 16.8, 0.42], [0.9, s * 1.9, 16.8, 0.42]], PD, 10); b.tube([[1.7, s * 0.55, 15.25, 0.34], [2.0, s * 0.62, 15.05, 0.34]], PD, 10); b.tube([[1.85, s * 0.62, 15.1, 0.2], [1.7, s * 1.6, 14.0, 0.2], [0.4, s * 2.25, 13.0, 0.2], [-1.6, s * 2.0, 12.4, 0.2]], BLACK, 7); } // hinges, filters and their hoses
  b.strap([[1.55, 0, 17.95], [0.4, 0, 18.82], [-1.0, 0, 18.4], [-1.45, 0, 17.3]], 0.6, 0.14, sh.C, [0, 1, 0]); // the marking over the crown
}

// ---------------------------------------------------------------- the gun crews ----
function amaChest(b, sh, R) {
  torsoBase(b, R);
  jacket(b, R, 1, '#38321f', '#44402c');
  carrier(b, R);
  magRow(b, R, [-1.35, -0.45, 0.45, 1.35], 2.18, '#4a2f2c');
  radio(b, R);
  b.body(-2.25, 0, [[10.9, 2.2, 0.8], [11.4, 2.6, 1.1], [13.3, 2.4, 0.95], [13.8, 1.6, 0.55]], R.gearD, 0.65);
  b.box(-0.4, 2.3, 9.5, 1.0, 0.7, 1.5, R.gear, 0.3); // canteen
}
function amaHead(b, sh, R) {
  face(b, R, false);
  balaclava(b, '#17191a');
  helmet(b, EMR, sh.C);
  b.strap([[1.45, -1.3, 17.45], [1.95, 0, 17.55], [1.45, 1.3, 17.45]], 0.55, 0.14, BLACK, [0, 0, 1]); // goggles pushed up
  for (const s of [-1, 1]) b.box(1.92, s * 0.48, 17.35, 0.3, 0.82, 0.5, GLASS, 0.14);
  b.strap([[1.3, -1.45, 17.45], [-0.2, -1.66, 17.35], [-1.55, 0, 17.3], [-0.2, 1.66, 17.35], [1.3, 1.45, 17.45]], 0.2, 0.07, BLACK, [0, 0, 1]);
}

// ---------------------------------------------------------------- who is who ----
const recruit = (cloth, pants, kit, hat, skin, more = {}) => ({ cloth, pants, kit, hat, skin, gear: CANVAS, gearD: CANVAS_D, glove: skin, boot: KIRZA, belt: '#3d2f20', armband: true, chest: recruitChest, head: recruitHead, ...more });
addRoles({
  eli: { cloth: NIGHT, gear: '#24282a', gearD: '#17191b', skin: SKIN, glove: '#141516', boot: '#19191a', holster: true, elbow: true, plates: true, chest: eliChest, head: eliHead },
  rek0: recruit(REED, DENIM, 'bandolier', 'pot', SKIN),
  rek1: recruit(KHAKI, FLORA, 'rig', 'beanie', SKIN_L),
  rek2: recruit(FLORA, '#5b5a52', 'roll', 'panama', SKIN),
  rek3: recruit('#6d6a55', '#323b2e', 'bag', 'bandana', SKIN_D, { beard: true }),
  snk: { cloth: SMOCK, gear: '#5a614b', gearD: '#444a38', skin: SKIN, glove: '#2a2c2c', boot: '#3b3128', kneels: true, chest: snkChest, head: snkHead },
  rpg: { cloth: GORKA, gear: '#5d5b3d', gearD: '#454532', skin: SKIN, glove: '#2b2a27', boot: '#1c1b19', holster: false, elbow: true, anim: 'rpg', kneels: true, chest: rpgChest, head: rpgHead },
  flame: { cloth: '#3f3833', gear: '#5f656a', gearD: '#34383c', skin: SKIN, glove: '#27221f', boot: '#1b1a19', plates: 'heavy', thighPlate: true, chest: flameChest, head: flameHead },
  ama: { cloth: EMR, gear: '#5b6042', gearD: '#444a32', skin: SKIN, glove: '#1e1f1f', boot: '#1d1c1a', elbow: true, chest: amaChest, head: amaHead },
});

const RIFLE = { ws: 0.56, R: [3.4, 1.3, 5.4], L: [10.4, 1.3, 5.8], mode: 'rifle' };
const SQUAD = ['rek0', 'rek1', 'rek2', 'rek3'];
Object.assign(TF_HOLD, {
  eli: { ws: 0.56, R: [3.4, 1.3, 5.4], L: [10.8, 1.3, 5.6], mode: 'rifle' },
  ...Object.fromEntries(SQUAD.map((k) => [k, RIFLE])),
  ama: RIFLE,
  snk: { ws: 0.54, R: [3.9, 1.3, 5.2], L: [9.6, 1.3, 5.8], mode: 'rifle' },
  rpg: { ws: 0.62, R: [2.2, 2.4, 5.4], L: [5.4, 2.4, 6.4], mode: 'tube' },
  flame: { ws: 0.64, R: [3.6, 1.3, 5.2], L: [10.2, 1.3, 5.0], mode: 'hip' },
});
Object.assign(TF_GUNS, { eli: ak12, ...Object.fromEntries(SQUAD.map((k) => [k, akm])), ama: ak74m, snk: svu, rpg: rpg7, flame: flamer });
TF_EXTRA.rpg = { draw: rpgRound, at: [0, 0, 0] }; // the grenade leaves the tube and a new one is pushed in
