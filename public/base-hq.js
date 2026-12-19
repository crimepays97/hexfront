// base-hq.js - the head quarters of every base (Bene 18.12.2026): one building for each faction, standing between the yard and the weapons factory.
// Scenery only (it cannot be bought, hit or used). Drawn with the same kit as base-military.js: units are kit units of the site (x towards the barracks,
// y sideways, z up), the ground is at 0, a soldier is 35 tall. The factions are the ids of factions.js:
//   aegis   Terra Firma    a tall glass slab with white ends and a low assembly hall, after the UN head quarters
//   krasny  Krasny Vektor  two mirrored glass drums with a notch between them, after the PMC Wagner Group Center (St. Petersburg)
//   cartel  Drogenkartell  a luxury hacienda with a pool, and goons who walk their rounds on the estate (machine)
//   freedom Rebellen       a tunnel mouth in a mound of earth, sandbags and all kinds of stuff in front
import * as THREE from 'three';
import { parts, PAL } from './model-parts.js';
import { flameAnchor } from './flame-kit.js';

/** Where the head quarters stand (the same numbers as YARD / WORKS in rt.js, in field units) and how big they may be. */
export { HQ_AT as HQ } from './rt.js';

const K = {
  APRON: '#a59d8a', APRON_D: '#938b79', PAVE: '#c4b79b', PAVE_D: '#b3a688', ROAD: '#a98c60',
  WHITE: '#e8e5da', WHITE_D: '#d3cfc2', CONC: '#b7b8b4', CONC_D: '#8f918e', STEEL: '#868f94', STEEL_D: '#4a5257', DARK: '#23282c',
  GLASS: '#5f8cb0', GLASS_D: '#3d6688', GLASS_L: '#86aecb', MIR: '#aec3d3', MIR_D: '#7f98ad', MIR_G: '#e3bd82', LAWN: '#6c8a4c', LAWN_D: '#587640',
  TILE: '#b4532f', TILE_D: '#964221', STUCCO: '#efe4cd', STUCCO_D: '#d9ccb0', WATER: '#3aa8cc', WATER_D: '#2a86a8', WOODD: '#6b512c', WOOD: '#8a6a3c',
  LEAF: '#4f7f3a', LEAF_D: '#3d6a2e', BARK: '#7a6044', PINK: '#c2307a', GOLD: '#d3a93e', BLACK: '#17191a',
  EARTH: '#8f7650', EARTH_D: '#7a6342', EARTH_L: '#a38a60', ROCK: '#756f63', TIN: '#8a8f8e', TIN_R: '#8a5a3a', RUSTY: '#7a4a28', OLIVE: '#5b6146', CANVAS: '#8c8663',
};

const tree = (P, x, y, h, col = K.LEAF) => { // a palm: a leaning trunk with rings and a crown of drooping fronds
  const top = [x + h * 0.08, y, h];
  P.tube([x, y, 3], top, 2.6, 1.6, K.BARK, 6);
  for (let z = 14; z < h; z += 14) P.tube([x + (z / h) * h * 0.08 - 2.4, y, z], [x + (z / h) * h * 0.08 + 2.4, y, z + 2.4], 2.8, 2.8, PAL.WOOD_D, 6);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    P.hull([[top[0], top[1], top[2]], [top[0] + c * 22, top[1] + s * 22, top[2] + 2], [top[0] + c * 38 - s * 4, top[1] + s * 38 + c * 4, top[2] - 14], [top[0] + c * 38 + s * 4, top[1] + s * 38 - c * 4, top[2] - 14], [top[0] + c * 22, top[1] + s * 22, top[2] - 1]], i % 2 ? col : K.LEAF_D);
  }
};
const flagPole = (P, fx, x, y, h, len, hgt, phase, col = K.STEEL) => { P.tube([x, y, 0], [x, y, h], 1.3, 0.8, col, 6); fx.flag(x, y, h - 2, len, hgt, 0, phase); P.disc(x, y, h, 3, 2, K.GOLD, 6); };
const sandWall = (P, x, y, len, ang, rows, col = PAL.BAG) => { // a wall of sandbags, rows stacked brick-wise
  P.at(x, y, ang, 0, () => {
    const n = Math.max(1, Math.round(len / 8.4));
    for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) P.bag(-len / 2 + (i + 0.5 + (r % 2 ? 0.5 : 0)) * (len / n), (r % 3 - 1) * 0.5, r * 3.0, (r % 2 ? 0.05 : -0.04) + (i % 3) * 0.02, (i + r) % 3 ? col : PAL.BAG_D);
  });
};
const barrel = (P, x, y, col, h = 11, r = 4.3) => { P.disc(x, y, 0, h, r, col, 10); P.disc(x, y, h * 0.3, 1.1, r + 0.35, K.STEEL_D, 10); P.disc(x, y, h * 0.68, 1.1, r + 0.35, K.STEEL_D, 10); P.disc(x, y, h, 0.5, r - 0.6, K.STEEL_D, 10); };
const tyre = (P, x, y, z) => P.disc(x, y, z, 3, 4.6, K.BLACK, 10);

// ======================================================================= Terra Firma: after the UN head quarters
function aegis({ P, A, fx }) {
  P.bev(0, 0, 290, 520, 0, 3, K.APRON); // plaza
  for (const s of [-1, 1]) P.box(s * 143, 0, 4, 516, 3, 1.5, A);
  P.box(0, 0, 290, 6, 3, 0.4, K.WHITE_D);
  // the secretariat: a tall slab, white at the ends and glass on the wide faces, a band for every floor
  const X = -70, H = 330, FL = 15;
  P.bev(X, 0, 52, 170, 3, H, K.WHITE, 1);
  for (const s of [-1, 1]) {
    P.box(X + s * 26.4, 0, 1.4, 166, 6, H - 8, K.GLASS);
    for (let z = 8 + FL; z < H; z += FL) P.box(X + s * 26.8, 0, 1.8, 168, z, 3.2, K.CONC);
    for (let y = -80; y <= 80; y += 20) P.box(X + s * 27.2, y, 1.2, 1.4, 6, H - 8, K.STEEL_D);
  }
  P.box(X, 0, 54, 172, H + 3, 3, K.CONC_D);
  P.bev(X, 0, 36, 116, H + 6, 18, K.CONC, 1); P.box(X, 0, 38, 118, H + 22, 3, A); // roof plant and the colour of the side
  P.tube([X, 40, H + 24], [X, 40, H + 74], 1.4, 0.6, K.STEEL, 6);
  P.box(X + 26.5, 0, 1.2, 140, H - 30, 8, A); // the band of the side high up on the glass
  P.bev(X, 0, 40, 150, 3, 28, K.CONC, 1); P.bev(X, 0, 60, 176, 0, 4, K.WHITE_D, 1); // the base
  // the general assembly: a low hall with a curved sloping roof and a covered entrance
  P.bev(30, -150, 130, 150, 3, 38, K.WHITE, 1.5);
  P.slab([-35, 95, -225, -75, 41], [-20, 80, -210, -90, 62], K.WHITE_D);
  P.disc(30, -150, 62, 7, 46, K.CONC, 18, 40);
  for (let i = -3; i <= 3; i++) P.box(96, -150 + i * 16, 1.5, 8, 8, 28, K.GLASS_D);
  P.box(100, -150, 22, 108, 36, 3, K.WHITE_D);
  for (let i = -3; i <= 3; i++) P.box(110, -150 + i * 17, 3, 3, 3, 33, K.WHITE);
  // the conference building along the front: a long low block with a glass strip
  P.bev(95, 40, 70, 250, 3, 30, K.WHITE_D, 1); P.box(131, 40, 1.4, 240, 9, 14, K.GLASS); P.box(95, 40, 72, 252, 33, 3, A);
  for (let y = -70; y <= 150; y += 22) P.box(131.8, 40 + (y - 40), 1.2, 1.4, 9, 14, K.STEEL_D);
  // the row of flagpoles in front of the plaza, the middle one is the tallest
  for (let i = -3; i <= 3; i++) flagPole(P, fx, 138, i * 38, 54 + (i === 0 ? 14 : 0) - Math.abs(i) * 2, 24, 14, i + 2);
  // fountain, hedges, trees
  P.disc(70, 150, 3, 5, 26, K.CONC, 14); P.disc(70, 150, 8, 1.2, 22, K.WATER, 14); P.disc(70, 150, 9, 18, 3, K.WHITE, 8, 1.6);
  for (const y of [-70, 70]) P.bev(60, 150 + y * 0.01, 8, 56, 3, 5, K.LAWN_D, 1);
  for (const [x, y] of [[-125, -200], [-125, 200], [-20, 235], [60, -235], [-110, -120], [-110, 120]]) { P.disc(x, y, 3, 14, 3, K.BARK, 6); P.hull([[x - 13, y - 13, 14], [x + 13, y - 13, 14], [x - 13, y + 13, 14], [x + 13, y + 13, 14], [x, y, 38], [x - 8, y, 22], [x + 8, y, 22]], K.LEAF); }
  fx.blink(X, 0, H + 80, '#ff3b2a', 1.3);
}

// ======================================================================= Krasny Vektor: after the Wagner Group Center
function krasny({ P, A, fx }) {
  P.bev(0, 0, 290, 520, 0, 3, K.APRON);
  for (const s of [-1, 1]) P.box(s * 143, 0, 4, 516, 3, 1.5, A);
  const glassDrum = (cx, cy, R, H, rings) => { // a mirrored drum: facets, mullions, ledge rings
    P.disc(cx, cy, 3, H, R, K.MIR, 20);
    P.disc(cx, cy, 3, H, R + 1.2, K.MIR_D, 20, R + 1.2);
    for (let i = 0; i < 20; i += 2) { const a = ((i + 0.5) / 20) * Math.PI * 2; P.at(cx + Math.cos(a) * (R + 1.8), cy + Math.sin(a) * (R + 1.8), a, 3, () => P.box(0, 0, 1.4, 12.5, 0, H, i % 6 === 0 ? K.MIR_G : K.MIR_D)); }
    for (let z = 3 + rings; z < H; z += rings) P.disc(cx, cy, z, 2.6, R + 2.6, K.STEEL_D, 20);
    P.disc(cx, cy, H + 3, 4, R + 3, K.CONC_D, 20); P.disc(cx, cy, H + 7, 3, R - 6, K.STEEL, 20);
    P.disc(cx, cy, 3, 14, R + 3, K.DARK, 20); // the ground floor, dark glass
  };
  glassDrum(-30, 70, 56, 250, 24);   // the tall one (to the right in the picture)
  glassDrum(0, -70, 62, 160, 24);    // the lower one with the sign on its roof
  // the notch between them: a dark glazed recess under a bridge
  P.bev(-12, 0, 56, 46, 3, 80, K.GLASS_D, 1); P.bev(-12, 0, 62, 56, 82, 18, K.MIR, 1.5); P.bev(-12, 0, 52, 52, 100, 8, K.MIR_D, 1);
  P.box(24, 0, 3, 44, 3, 58, K.DARK);
  // the sign on the roof of the low drum: a bar with letters, the W in the colour of the side
  P.bev(0, -70, 12, 110, 171, 12, K.WHITE_D, 1);
  for (let i = -5; i <= 3; i++) P.box(6.5, -70 + i * 9, 1.2, 5.4, 173, 8, K.WHITE);
  for (const [dy, s] of [[-1, -1], [1, 1]]) { P.tube([6.6, -70 + 40 + dy * 6, 181], [6.6, -70 + 40 + dy * 6 + s * 3, 173], 1.5, 1.5, A, 4); }
  P.tube([6.6, -70 + 40 - 12, 181], [6.6, -70 + 40 - 6, 173], 1.5, 1.5, A, 4); P.tube([6.6, -70 + 40 + 12, 181], [6.6, -70 + 40 + 6, 173], 1.5, 1.5, A, 4);
  // the low annex with dark glass and the car park
  P.bev(110, -150, 90, 140, 3, 38, '#cfd4d6', 1); P.box(155.5, -150, 1.2, 132, 10, 20, K.DARK); P.box(110, -150, 92, 142, 41, 3, A);
  P.bev(120, 70, 100, 170, 3, 2, K.PAVE_D);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) if ((i + j) % 3) { const x = 96 + j * 32, y = 20 + i * 24; P.bev(x, y, 22, 11, 5, 6, i % 2 ? K.CONC_D : '#d6d9db', 2); P.box(x - 1, y, 10, 9, 11, 3, K.GLASS_D); }
  // flagpole, lamps, a few bare trees in the colour of an autumn evening
  flagPole(P, fx, 130, 190, 90, 34, 20, 0.7);
  for (let i = -4; i <= 4; i++) { P.tube([138, i * 58, 3], [138, i * 58, 30], 0.9, 0.7, K.STEEL, 6); P.bev(138, i * 58, 6, 3, 30, 2, K.GLASS_L, 0.6); }
  for (const [x, y] of [[-125, -215], [-125, 215], [30, -235], [60, 235], [-120, 0]]) { P.tube([x, y, 3], [x, y, 22], 1.8, 1.2, K.BARK, 6); P.hull([[x - 11, y - 11, 20], [x + 11, y + 11, 20], [x - 11, y + 11, 20], [x + 11, y - 11, 20], [x, y, 42]], '#9a6a3c'); }
  fx.blink(-30, 70, 270, '#ff3b2a', 2.1);
}

// ======================================================================= Drogenkartell: the hacienda, its pool and the goons
const WALL = { x0: -150, x1: 130, y0: -230, y1: 230 };
function cartel({ P, A, fx, machine, S, mat, tm }) {
  P.bev(0, 0, 300, 560, 0, 2.4, K.PAVE); // the estate: paving and lawns
  for (const s of [-1, 1]) P.box(s * 148, 0, 4, 556, 2.4, 1.2, A);
  P.bev(-15, 0, 150, 120, 2.4, 0.6, K.PAVE_D);
  for (const y of [-165, 165]) P.bev(60, y, 120, 80, 2.4, 0.8, K.LAWN);
  P.bev(-100, 0, 40, 330, 2.4, 0.8, K.LAWN_D);
  // the perimeter wall with a gate in the middle of the front
  const wall = (x, y, L, W) => { P.bev(x, y, L, W, 2.4, 22, K.STUCCO, 0.8); P.box(x, y, L + 1.6, W + 1.6, 24.4, 2.4, K.TILE_D); };
  wall(WALL.x0, 0, 5, WALL.y1 * 2); wall((WALL.x0 + WALL.x1) / 2, WALL.y0, WALL.x1 - WALL.x0, 5); wall((WALL.x0 + WALL.x1) / 2, WALL.y1, WALL.x1 - WALL.x0, 5);
  for (const s of [-1, 1]) wall(WALL.x1, s * 128, 5, 204);
  for (const s of [-1, 1]) { P.bev(WALL.x1, s * 30, 9, 9, 2.4, 34, K.STUCCO_D, 0.8); P.hull([[WALL.x1 - 5.5, s * 30 - 5.5, 36.4], [WALL.x1 + 5.5, s * 30 - 5.5, 36.4], [WALL.x1 - 5.5, s * 30 + 5.5, 36.4], [WALL.x1 + 5.5, s * 30 + 5.5, 36.4], [WALL.x1, s * 30, 44]], K.TILE); P.bev(WALL.x1, s * 30, 4, 4, 44, 3, K.GOLD, 0.6); }
  for (let i = -3; i <= 3; i++) P.box(WALL.x1, i * 8, 1.2, 1.2, 2.4, 28, K.BLACK); P.box(WALL.x1, 0, 1.2, 56, 16, 1.6, K.BLACK); P.box(WALL.x1, 0, 1.4, 56, 28, 1.6, K.GOLD);
  P.box(WALL.x1 + 3, 0, 20, 40, 2.4, 0.4, K.PAVE_D); // the drive
  // the main house along the back: two floors, arcade in front, red tile roof with a bell tower
  P.bev(-118, 0, 60, 330, 2.4, 62, K.STUCCO, 1);
  P.hull([[-150, -168, 64], [-86, -168, 64], [-150, 168, 64], [-86, 168, 64], [-130, -168, 92], [-130, 168, 92], [-106, -168, 92], [-106, 168, 92]], K.TILE);
  P.box(-118, 0, 66, 336, 62.4, 2.4, K.TILE_D);
  for (let i = -6; i <= 6; i++) { P.box(-87.4, i * 24, 5, 5, 2.4, 26, K.STUCCO_D); P.box(-86.6, i * 24 + 12, 1.6, 18, 8, 14, K.DARK); P.box(-85, i * 24 + 12, 1.4, 19, 25, 2.4, K.STUCCO_D); P.box(-86.8, i * 24 + 12, 1.2, 12, 34, 14, K.GLASS_D); P.box(-84.6, i * 24 + 12, 3, 16, 33, 1.4, K.WOODD); }
  P.bev(-118, 0, 14, 22, 92, 40, K.STUCCO, 1); P.hull([[-125, -11, 132], [-111, -11, 132], [-125, 11, 132], [-111, 11, 132], [-118, 0, 150]], K.TILE); P.box(-110.8, 0, 1.2, 10, 110, 14, K.DARK);
  // two wings round the courtyard
  for (const s of [-1, 1]) {
    P.bev(-50, s * 190, 140, 60, 2.4, 50, K.STUCCO, 1);
    P.hull([[-122, s * 160, 52], [-122, s * 222, 52], [-50, s * 160, 80], [-50, s * 222, 80], [22, s * 160, 52], [22, s * 222, 52]], K.TILE);
    for (let i = 0; i < 4; i++) { P.box(-50 + (i - 1.5) * 28, s * 160 - s * 0.6, 12, 1.2, 22, 14, K.GLASS_D); P.box(-50 + (i - 1.5) * 28, s * 160 - s * 0.9, 16, 1.6, 20, 2, K.WOODD); }
  }
  // the pool with its coping, steps, loungers and umbrellas
  P.bev(-15, 0, 120, 82, 2.4, 2.4, K.WHITE_D, 1); P.bev(-15, 0, 108, 70, 4.2, 1.2, K.WATER, 0.3); P.bev(-15, 0, 84, 46, 5.2, 0.4, K.WATER_D, 0.3);
  for (let i = 0; i < 3; i++) P.box(30 + i * 0.01, -20 + i * 4, 6 - i * 1.2, 4, 5.4 - i * 0.4, 0.4, K.WHITE);
  for (const [x, y] of [[-65, -62], [-45, -62], [-25, -62], [10, 62], [30, 62], [-45, 62]]) { P.bev(x, y, 18, 6, 2.4, 3, K.WHITE, 0.8); P.hull([[x - 9, y - 3, 5.4], [x - 2, y - 3, 5.4], [x - 9, y + 3, 5.4], [x - 2, y + 3, 5.4], [x - 9, y - 3, 11], [x - 9, y + 3, 11]], K.WHITE); }
  for (const [x, y, c] of [[-35, -75, K.PINK], [20, 75, K.GOLD]]) { P.tube([x, y, 2.4], [x, y, 38], 0.9, 0.9, K.STEEL, 6); P.tube([x, y, 38], [x, y, 46], 17, 0.5, c, 8); }
  P.disc(-15, 0, 4, 14, 2.4, K.WHITE, 6, 1.4); P.disc(-15, 0, 18, 2, 8, K.WHITE, 10, 7); // a small fountain
  // gardens, palms, flowering bushes
  for (const [x, y] of [[-135, -95], [-135, 95], [90, -200], [90, 200], [-70, -120], [-70, 120], [60, -165], [60, 165]]) tree(P, x, y, 66 + ((x + y) % 7));
  for (const [x, y] of [[-132, -40], [-132, 40], [-100, -218], [-100, 218], [105, -90], [105, 90], [0, -215], [0, 215]]) P.hull([[x - 9, y - 7, 2.4], [x + 9, y - 7, 2.4], [x - 9, y + 7, 2.4], [x + 9, y + 7, 2.4], [x - 5, y, 14], [x + 5, y, 14]], K.PINK);
  // the cars at the gate: two black SUVs and a gold sports car
  const car = (x, y, a, body, big) => P.at(x, y, a, 2.4, () => { P.bev(0, 0, big ? 46 : 40, big ? 22 : 20, 3, big ? 11 : 8, body, 2.5); P.bev(-2, 0, big ? 26 : 20, 18, big ? 14 : 11, big ? 8 : 6, K.GLASS_D, 2); for (const sx of [-1, 1]) for (const sy of [-1, 1]) P.disc(sx * 14, sy * 10, 0, 4, 4.2, K.BLACK, 8); });
  car(112, -62, 1.57, K.BLACK, true); car(112, 62, 1.57, K.BLACK, true); car(60, 120, 0, K.GOLD, false);
  fx.flag(-130, 0, 150, 36, 21, 0, tm + 0.5); P.tube([-130, 0, 150], [-130, 0, 188], 1, 0.7, K.STEEL, 6);
  // the goons on their rounds (machine): they walk along the inside of the wall, two of them stand at the gate and look about
  machine((at) => {
    const man = (suit, tie) => {
      const grp = new THREE.Group(), body = new THREE.Group(), legs = [new THREE.Group(), new THREE.Group()];
      const mk = (parent, fn) => { const p = parts(S); fn(p); p.flush(parent, mat); };
      mk(body, (p) => { p.bev(0, 0, 4.6, 9, 17, 14, suit, 1.2); p.box(0.4, 0, 0.6, 3.6, 22, 7, K.WHITE); p.box(2.4, 0, 0.4, 1.6, 17, 11, tie); p.disc(0, 0, 31, 6.5, 3.6, '#c79b78', 8, 3.2); p.box(1.9, 0, 1.6, 6, 33.5, 1.6, K.BLACK); p.disc(0, 0, 37, 2, 3.8, K.BLACK, 8, 3.4); p.tube([1, 4.6, 27], [6, 8, 21], 1.4, 1.2, suit, 5); p.tube([1, -4.6, 27], [5, -4, 20], 1.4, 1.2, suit, 5); p.tube([4, 8, 21], [13, 8, 21], 1.1, 1.0, K.BLACK, 5); p.box(8, 8, 8, 1.6, 19.6, 2.6, K.BLACK); });
      [-1, 1].forEach((s, i) => { mk(legs[i], (p) => { p.tube([0, 0, 0], [0, 0, -17], 2.3, 1.8, K.BLACK, 6); p.box(1.4, 0, 6, 3.4, -18, 2, K.BLACK); }); legs[i].position.set(0, 17 * S, s * 2.4 * S); body.add(legs[i]); });
      body.position.y = 0; grp.add(body); grp.userData = { legs, body }; return grp;
    };
    const suits = ['#17191a', '#2a2c33', '#202a30', '#1c1c1c', '#2e2a26', '#1a2230'], ties = ['#b3282a', '#d3a93e', '#2a6fb5', '#b3282a', '#5a2a7a', '#d3a93e'];
    // round paths: [x, y] corners of a loop (kit units, the estate's own frame), speed in units per second
    const loopA = [[-140, -218], [118, -218], [118, -60], [-140, -60]];
    const loopB = [[118, 218], [-140, 218], [-140, 60], [118, 60]];
    const loopC = [[-95, -35], [-95, 35], [95, 35], [95, -35]];
    const loopD = [[-150, -150], [-150, 150], [-90, 150], [-90, -150]];
    const crew = [
      { path: loopA, sp: 15, at: 0, i: 0 }, { path: loopA, sp: 15, at: 0.5, i: 1 }, { path: loopB, sp: 14, at: 0.2, i: 2 }, { path: loopB, sp: 14, at: 0.7, i: 3 },
      { path: loopC, sp: 11, at: 0.1, i: 4 }, { path: loopD, sp: 12, at: 0.4, i: 5 },
      { stand: [118, -22, 3.14, 0.4], i: 0 }, { stand: [118, 22, 3.14, -0.5], i: 1 }, { stand: [-122, 0, 0, 0.3], i: 2 },
    ];
    for (const c of crew) {
      c.m = man(suits[c.i % 6], ties[c.i % 6]); c.m.scale.setScalar(1); at.add(c.m);
      if (c.path) { c.len = c.path.map((p, j) => Math.hypot(c.path[(j + 1) % c.path.length][0] - p[0], c.path[(j + 1) % c.path.length][1] - p[1])); c.tot = c.len.reduce((a, b) => a + b, 0); c.s = c.at * c.tot; }
    }
    const place = (c, x, y, a, swing, bob) => {
      c.m.position.set(x * S, (2.4 + bob) * S, y * S); c.m.rotation.y = -a;
      const [l0, l1] = c.m.userData.legs; l0.rotation.z = swing; l1.rotation.z = -swing;
    };
    return (t, dt) => {
      for (const c of crew) {
        if (c.stand) { const [x, y, a, w] = c.stand; place(c, x, y, a + Math.sin(t * 0.5 + w * 7) * 0.9 * w * 2, 0, 0); continue; }
        c.s = (c.s + c.sp * Math.min(dt, 0.1)) % c.tot;
        let d = c.s, j = 0; while (d > c.len[j]) { d -= c.len[j]; j = (j + 1) % c.len.length; }
        const p0 = c.path[j], p1 = c.path[(j + 1) % c.path.length], u = d / (c.len[j] || 1), x = p0[0] + (p1[0] - p0[0]) * u, y = p0[1] + (p1[1] - p0[1]) * u;
        const a = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), ph = c.s * 0.55;
        place(c, x, y, a, Math.sin(ph) * 0.55, Math.abs(Math.sin(ph)) * 0.5);
      }
    };
  });
}

// ======================================================================= Rebellen: a tunnel as a shelter, with everything in front of it
function freedom({ P, A, fx, S, machine }) {
  P.bev(0, 0, 300, 540, 0, 2, K.EARTH_L); // beaten earth
  for (const s of [-1, 1]) P.box(s * 148, 0, 4, 536, 2, 1.2, A);
  // the mound with the tunnel mouth in its front face
  const mound = (x, y, L, W, h, col) => P.hull([[x - L / 2, y - W / 2, 2], [x + L / 2, y - W / 2, 2], [x - L / 2, y + W / 2, 2], [x + L / 2, y + W / 2, 2], [x - L * 0.28, y - W * 0.3, h], [x + L * 0.1, y - W * 0.3, h * 0.92], [x - L * 0.28, y + W * 0.3, h], [x + L * 0.1, y + W * 0.3, h * 0.92]], col);
  mound(-60, 0, 190, 300, 92, K.EARTH); mound(-100, -120, 120, 130, 60, K.EARTH_D); mound(-100, 120, 120, 130, 56, K.EARTH_D); mound(-30, -190, 80, 70, 34, K.EARTH); mound(-20, 175, 70, 60, 28, K.EARTH_L);
  for (const [x, y, s] of [[-40, -118, 1], [-30, 120, 1.2], [-120, -90, 1.4], [-118, 92, 1.1], [-86, 0, 1.6]]) P.hull([[x - 14 * s, y - 12 * s, 2], [x + 14 * s, y - 12 * s, 2], [x - 14 * s, y + 12 * s, 2], [x + 12 * s, y + 14 * s, 2], [x - 6 * s, y, 22 * s], [x + 6 * s, y + 4 * s, 18 * s]], K.ROCK);
  // the tunnel mouth: dark half pipe, a concrete frame, timber props, rails running in
  const R = 38;
  P.tube([32, 0, 0], [86, 0, 0], R, R, '#100e0b', 12);
  P.tube([32, 0, 0], [37, 0, 0], R + 5, R + 5, K.CONC_D, 12); P.tube([30, 0, 0], [33, 0, 0], R + 9, R + 9, K.CONC, 12);
  for (const a of [0.25, 0.75, 1.25, 1.75, 2.25, 2.75]) { const yy = -Math.cos(a) * (R + 2), zz = Math.sin(a) * (R + 2); P.tube([34, yy, zz - 1], [34, yy * 0.99, zz + 1], 2.4, 2.4, K.RUSTY, 6); }
  for (const s of [-1, 1]) { P.tube([36, s * (R + 6), 0], [36, s * (R + 6), R + 10], 3, 3, K.WOODD, 6); P.tube([36, s * 24, 0], [36, s * 24, R * 0.8], 2.2, 2.2, K.WOOD, 6); }
  P.box(36, 0, 6, 2 * (R + 12), R + 8, 5, K.WOODD);
  for (let x = 40; x < 110; x += 8) P.box(x + 0.01, 0, 2.2, 22, 2, 1, K.WOODD);
  for (const s of [-1, 1]) P.box(76, s * 8, 110, 1.4, 3, 1.1, K.STEEL_D);
  P.box(100, -4, 18, 14, 3, 7, K.RUSTY); P.disc(100, -4, 10, 1.2, 6, K.STEEL_D, 8); P.box(100, 4, 2, 8, 3, 9, K.TIN); // an ore cart
  P.box(34.5, 0, 1.6, 44, 27, 6, K.OLIVE); P.box(35.4, 0, 0.4, 36, 27.8, 4, K.CANVAS); // a curtain, half pulled aside
  // sandbag walls in a ring in front, with gaps; behind them and on the mound
  sandWall(P, 118, -78, 96, 1.57, 4); sandWall(P, 118, 78, 96, 1.57, 4); sandWall(P, 94, -146, 70, 0.5, 3); sandWall(P, 94, 146, 70, -0.5, 3); sandWall(P, 20, -170, 100, 0, 3, PAL.BAG_L);
  sandWall(P, 20, 170, 100, 0, 3, PAL.BAG_D); sandWall(P, -20, 0, 40, 1.57, 5); sandWall(P, 60, -8, 26, 0.3, 2);
  // a machine gun behind the sandbags on the left
  P.at(108, -78, 0, 12, () => { P.tube([0, 0, 0], [14, 0, 0.6], 0.9, 0.7, K.STEEL_D, 6); P.box(-2, 0, 6, 3, -2, 3, K.STEEL_D); P.tube([-1, 0, -2], [-1, -3, -8], 0.5, 0.5, K.STEEL, 4); P.tube([-1, 0, -2], [-1, 3, -8], 0.5, 0.5, K.STEEL, 4); });
  // all kinds of stuff: crates, barrels, tyres, scrap plates, spools, pallets, jerrycans
  for (const [x, y, a, l, w, h] of [[86, -112, 0.1, 18, 14, 12], [86, -112, 0.3, 14, 12, 10], [70, -126, 0.6, 16, 12, 11], [92, 116, -0.2, 20, 14, 12], [92, 116, -0.5, 14, 12, 9], [72, 130, 0.1, 18, 13, 11], [-4, 190, 0.2, 18, 13, 11], [10, -198, 0.5, 16, 12, 10]]) P.crate(x, y, 2 + (y === 116 || y === -112 ? 0 : 0), a, l, w, h, [K.WOOD, K.OLIVE, K.TIN_R, K.CANVAS][((x + y) | 0) & 3]);
  for (const [x, y, c] of [[64, -108, K.RUSTY], [72, -104, '#445a73'], [60, -98, K.OLIVE], [96, 140, K.RUSTY], [104, 134, '#445a73'], [50, 150, K.TIN_R], [-10, -160, K.OLIVE], [0, -152, K.RUSTY]]) barrel(P, x, y, c);
  for (const [x, y] of [[48, -150], [56, -158], [52, -154], [38, 120], [34, 128], [30, 118], [40, 124]]) { tyre(P, x, y, 2); } for (const [x, y] of [[52, -154], [38, 124]]) tyre(P, x, y, 5);
  P.at(130, 26, 0.9, 2, () => { P.slab([-14, 14, -7, 7, 0], [-14, 14, -7, 7, 2], K.WOODD); for (let i = 0; i < 3; i++) P.box(0, (i - 1) * 4.6, 28, 2.4, 2, 1, K.WOOD); });
  for (const [x, y, a] of [[46, 40, 0.5], [50, -44, -0.4], [24, 90, 0.2]]) P.at(x, y, a, 2, () => { P.slab([-12, 12, 0, 2, 0], [-12, 12, 1.2, 3.2, 30], K.TIN); P.box(0, 3, 22, 0.8, 4, 22, K.TIN_R); });
  for (const [x, y] of [[52, 70], [36, -78]]) { P.disc(x, y, 2, 2, 9, K.WOODD, 10); P.disc(x, y, 4, 12, 3, K.WOOD, 8); P.disc(x, y, 16, 2, 9, K.WOODD, 10); }
  for (const [x, y] of [[104, 100], [108, 106], [100, 108]]) P.bev(x, y, 5, 2.6, 2, 7, K.OLIVE, 0.6);
  // a tarp lean-to, a camouflage net on poles, a generator with a pipe, an antenna mast
  P.hull([[-8, 100, 34], [-8, 150, 34], [30, 100, 8], [30, 150, 8], [-8, 100, 32], [-8, 150, 32]], K.CANVAS); for (const [x, y, z] of [[-8, 100, 34], [-8, 150, 34]]) P.tube([x, y, 2], [x, y, z], 1.2, 1.2, K.WOODD, 6);
  P.hull([[-30, -140, 52], [-30, -90, 52], [20, -140, 46], [20, -90, 46], [-30, -140, 50], [20, -90, 44]], K.OLIVE); for (const [x, y] of [[-30, -140], [-30, -90], [20, -140], [20, -90]]) P.tube([x, y, 2], [x, y, 48], 1.1, 1.1, K.WOODD, 6);
  P.bev(40, 160, 26, 14, 2, 13, K.OLIVE, 1); P.box(40, 160, 8, 8, 15, 3, K.STEEL_D); P.tube([36, 160, 17], [36, 160, 36], 1.6, 1.6, K.STEEL_D, 6); fx.steam(36, 160, 38, 1.7);
  P.tube([-60, 40, 108], [-60, 40, 178], 1.3, 0.7, K.STEEL, 6); for (let i = 0; i < 3; i++) P.box(-60, 40, 0.8, 16 - i * 4, 130 + i * 16, 0.8, K.STEEL);
  // the flag on top of the mound, a fire with a cooking pot in front, ropes of laundry
  P.tube([-52, -50, 100], [-52, -50, 168], 1.3, 0.9, K.WOODD, 6); fx.flag(-52, -50, 166, 34, 21, 0, 0.9);
  P.disc(70, 40, 2, 2, 8, K.ROCK, 8); P.disc(70, 40, 4, 1.4, 5, K.BLACK, 8); fx.pulse(70, 40, 4, 5, 4, '#ff6a1a', 0.4); machine((at) => { const m = new THREE.Object3D(); m.position.set(70 * S, 4 * S, 40 * S); at.add(m); flameAnchor(m, 6 * S, 1); return () => {}; }); // the embers, and the flames of flame-kit.js over them P.disc(70, 40, 9, 5, 4, K.STEEL_D, 8);
  P.tube([112, -30, 4], [112, -30, 34], 0.8, 0.8, K.WOODD, 5); P.tube([130, -30, 4], [130, -30, 34], 0.8, 0.8, K.WOODD, 5); P.box(121, -30, 20, 0.5, 30, 0.5, K.BLACK);
  for (const [dx, c] of [[-5, '#b9b49a'], [3, '#6c7a5a'], [10, '#8a6a3c']]) P.box(121 + dx, -30, 4, 0.5, 20, 10, c);
}

const MAKE = { aegis, krasny, cartel, freedom };
/** The head quarters of faction `fac` for team `tm` (does nothing for a faction without one, e.g. AURORA or before the factions are known). */
export function buildHq(fac, ctx) {
  const make = MAKE[fac];
  if (!make) return false;
  make(ctx);
  ctx.P.flush(ctx.g, ctx.mat);
  return true;
}
export const HQ_FACTIONS = Object.keys(MAKE);
