// base-military.js - the two big works at the back of every yard: the weapons factory and the airfield. Scenery only: they cannot be bought, hit or used.
// Units: kit units of the site (x towards the barracks, y sideways, z up); the ground is at 0.
import { parts } from './model-parts.js';

const K = {
  APRON: '#a59d8a', APRON_D: '#938b79', WALL: '#c6b68e', WALL_B: '#b3a37b', ROOF: '#8f8062', ROOF_D: '#7a6d54',
  GLASS: '#3f6676', STEEL: '#868f94', STEEL_D: '#4a5257', DARK: '#2b3033', ASPHALT: '#4b4f52', PAINT: '#e6e2d3',
  OLIVE: '#6c7248', OLIVE_D: '#535938', JET: '#98a3ab', JET_D: '#6f7a83', YEL: '#d0a548', TANK: '#c9c2ab', WOOD: '#8a6a3c',
};

/** A long hall with a gabled roof, its open gate towards +x. */
function hall(P, A, x, y, L, W, h) {
  P.bev(x, y, L, W, 0, 5, K.APRON_D);
  P.box(x, y, L - 8, W - 8, 5, h, K.WALL);
  for (let i = 0; i <= 6; i++) { const px = x - L / 2 + 8 + (i * (L - 16)) / 6; for (const s of [-1, 1]) P.box(px, y + s * (W / 2 - 3), 7, 5, 5, h + 3, K.WALL_B); } // buttresses
  P.at(x, y, 0, 0, () => P.hull([[-L / 2, -W / 2, h + 5], [L / 2, -W / 2, h + 5], [-L / 2, W / 2, h + 5], [L / 2, W / 2, h + 5], [-L / 2, 0, h + 5 + W * 0.2], [L / 2, 0, h + 5 + W * 0.2]], K.ROOF));
  P.box(x, y, L + 4, 10, h + 3 + W * 0.2, 5, A); // ridge in the colour of the side
  for (const s of [-1, 1]) P.box(x, y + s * (W / 2 - 3), L + 2, 8, h, 8, A);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) P.box(x - L / 2 + 34 + (i * (L - 68)) / 4, y + s * (W / 2 - 3.4), 24, 1.6, h * 0.45, h * 0.28, K.GLASS);
  P.box(x + L / 2 - 3, y, 2, W * 0.56, 5, h * 0.82, K.DARK); // the gate
  for (const s of [-1, 1]) P.box(x + L / 2 - 1, y + s * W * 0.36, 3, W * 0.17, 5, h * 0.82, K.STEEL); // the doors pushed aside
  P.box(x + L / 2 - 1, y, 4, W * 0.62, 5 + h * 0.84, 6, K.YEL);
}

/** A tank on the line: hull, tracks, turret and gun (nose towards +x). */
function tank(P, x, y, turret = true) {
  for (const s of [-1, 1]) P.bev(x, y + s * 17, 66, 11, 0, 13, K.DARK, 4);
  P.slab([x - 30, x + 30, y - 12, y + 12, 7], [x - 30, x + 20, y - 14, y + 14, 21], K.OLIVE);
  if (!turret) { P.disc(x, y, 21, 2, 10, K.DARK, 10); return; }
  P.bev(x - 4, y, 30, 24, 21, 11, K.OLIVE_D, 3);
  P.tube([x + 8, y, 27], [x + 48, y, 27], 2.4, 2.2, K.STEEL_D);
}

export function buildFactory({ P, g, A, tm, S, mat, fx }) {
  P.bev(0, 0, 430, 660, 0, 3, K.APRON);
  for (const s of [-1, 1]) { P.box(s * 214, 0, 4, 664, 3, 1.5, A); P.box(0, s * 330, 432, 4, 3, 1.5, A); }
  hall(P, A, -52, -170, 250, 200, 92);
  hall(P, A, -52, 60, 250, 200, 92);
  // the finished ones roll out in front of the halls
  P.at(0, 0, 0, 3, () => { tank(P, 118, -170); tank(P, 100, 60, false); tank(P, 176, -250); });
  // gantry crane over the second line, a turret on its hook
  for (const x of [104, 186]) { for (const y of [-2, 126]) P.box(x, y, 7, 7, 3, 96, K.YEL); P.box(x, 62, 8, 140, 99, 9, K.YEL); }
  P.box(145, 62, 90, 9, 101, 7, K.YEL); P.box(145, 62, 2, 2, 62, 40, K.DARK);
  P.bev(141, 62, 30, 24, 51, 11, K.OLIVE_D, 3); P.tube([153, 62, 57], [190, 62, 57], 2.4, 2.2, K.STEEL_D);
  // boiler house with two chimneys
  P.bev(-135, 250, 120, 100, 3, 66, K.WALL_B, 2); P.box(-135, 250, 124, 104, 69, 6, A);
  for (const x of [-165, -112]) { P.disc(x, 260, 75, 110, 13, K.TANK, 10, 10); P.disc(x, 260, 170, 8, 12, A, 10); fx.steam(x, 260, 192, x * 0.1 + tm); }
  fx.blink(-165, 260, 200, '#ff3b2a', tm);
  // office block with windows, shells and crates
  P.bev(20, 252, 100, 84, 3, 58, K.WALL, 1.5); P.box(20, 252, 104, 88, 61, 5, A);
  for (const z of [16, 40]) for (let i = -2; i <= 2; i++) P.box(70.5, 252 + i * 15, 1.5, 9, z, 12, K.GLASS);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) P.disc(120 + i * 12, 232 + j * 12, 3, 24, 4.2, K.YEL, 8, 1);
  for (let i = 0; i < 4; i++) P.bev(188, 186 + i * 26, 22, 22, 3, 18 + (i % 2) * 16, K.WOOD, 1);
  fx.flag(-200, -305, 150, 44, 26, 0, tm); P.box(-200, -305, 3, 3, 3, 176, K.STEEL_D);
  P.flush(g, mat);
}

/** A combat aircraft standing on the ground, nose towards +x. */
function jet(P, A, x, y) {
  P.tube([x - 40, y, 18], [x + 26, y, 18], 7, 7, K.JET, 8);
  P.tube([x + 26, y, 18], [x + 54, y, 18], 7, 0.6, K.JET_D, 8);
  P.hull([[x + 8, y - 6, 16], [x - 24, y - 46, 16], [x - 34, y - 46, 16], [x - 30, y - 6, 16], [x + 8, y - 6, 19], [x - 30, y - 6, 19]], K.JET);
  P.hull([[x + 8, y + 6, 16], [x - 24, y + 46, 16], [x - 34, y + 46, 16], [x - 30, y + 6, 16], [x + 8, y + 6, 19], [x - 30, y + 6, 19]], K.JET);
  for (const s of [-1, 1]) P.hull([[x - 28, y + s * 5, 19], [x - 40, y + s * 22, 19], [x - 46, y + s * 22, 19], [x - 42, y + s * 5, 19], [x - 40, y + s * 5, 21]], K.JET_D);
  P.hull([[x - 22, y - 1, 24], [x - 40, y - 1, 24], [x - 44, y - 1, 46], [x - 36, y - 1, 46], [x - 22, y + 1, 24], [x - 40, y + 1, 24], [x - 44, y + 1, 46], [x - 36, y + 1, 46]], A);
  P.bev(x + 16, y, 20, 8, 23, 6, K.GLASS, 3);
  for (const [wx, wy] of [[32, 0], [-20, -12], [-20, 12]]) { P.box(x + wx, y + wy, 2, 2, 4, 10, K.STEEL_D); P.tube([x + wx, y + wy - 2, 4], [x + wx, y + wy + 2, 4], 4, 4, K.DARK, 8); }
}

export function buildAirfield({ P, g, A, tm, mat, fx }) {
  P.bev(0, 0, 440, 1180, 0, 2, K.APRON);
  // runway along the back, across the yard
  P.box(-120, 0, 140, 1160, 2, 1, K.ASPHALT);
  for (let y = -470; y <= 470; y += 74) P.box(-120, y, 5, 40, 3, 0.4, K.PAINT);
  for (const s of [-1, 1]) { for (let i = -3; i <= 3; i++) P.box(-120 + i * 17, s * 540, 8, 46, 3, 0.4, K.PAINT); P.box(-120 + s * 64, 0, 4, 1150, 3, 0.4, K.PAINT); }
  for (let y = -560; y <= 560; y += 112) for (const s of [-1, 1]) fx.blink(-120 + s * 76, y, 6, '#ffd75a', y / 112);
  // taxiway and apron markings to the front
  for (const y of [-260, 90]) { P.box(-20, y, 70, 56, 2, 0.8, K.ASPHALT); P.box(-20, y, 66, 3, 2.8, 0.4, K.YEL); }
  // two arched hangars, open towards the field
  for (const y of [-430, -260]) {
    const R = 70, arc = [];
    for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; arc.push([Math.cos(a) * R, Math.sin(a) * R * 0.85]); }
    for (let i = 0; i < 8; i++) { const [y0, z0] = arc[i], [y1, z1] = arc[i + 1]; const p = []; for (const x of [15, 150]) p.push([x, y + y0, z0 + 2], [x, y + y1, z1 + 2], [x, y + y0 * 0.9, z0 * 0.9 + 2], [x, y + y1 * 0.9, z1 * 0.9 + 2]); P.hull(p, i === 3 || i === 4 ? A : i % 2 ? K.ROOF : K.ROOF_D); }
    P.box(18, y, 4, 116, 2, 46, K.DARK); // the dark back wall
    jet(P, A, 130, y);
  }
  jet(P, A, 70, 90);
  // control tower: shaft, gallery, glass cab, a turning radar
  P.bev(80, 300, 52, 52, 2, 130, K.WALL, 2); for (const z of [36, 72, 108]) P.box(106.5, 300, 1.5, 24, z, 12, K.GLASS);
  P.disc(80, 300, 132, 7, 50, K.STEEL_D, 8); P.disc(80, 300, 139, 32, 34, K.GLASS, 8, 44); P.disc(80, 300, 171, 7, 47, A, 8);
  P.box(80, 300, 3, 3, 178, 26, K.STEEL_D); fx.rotor(80, 300, 206, 46, 1.4, 'arm'); fx.blink(80, 300, 216, '#ff3b2a', tm);
  // helipad with its H
  P.disc(70, 450, 2, 1.4, 74, K.ASPHALT, 16); P.disc(70, 450, 3.4, 0.4, 62, K.PAINT, 16); P.disc(70, 450, 3.8, 0.3, 55, K.ASPHALT, 16);
  for (const s of [-1, 1]) P.box(70, 450 + s * 18, 56, 9, 4.1, 0.4, K.PAINT); P.box(70, 450, 9, 30, 4.1, 0.4, K.PAINT);
  // fuel depot and windsock
  for (const y of [190, 235]) { P.tube([150, y, 22], [200, y, 22], 18, 18, K.TANK, 10); for (const x of [158, 192]) P.box(x, y, 6, 30, 2, 10, K.STEEL_D); P.box(175, y, 8, 38, 20, 4, A); }
  P.box(185, 540, 3, 3, 2, 84, K.STEEL_D); fx.flag(185, 540, 74, 44, 16, 0, tm + 1.5);
  P.flush(g, mat);
}

/** A landing place of the bombers (i = 0..5): a concrete square with its ring, number bars, lights and a small service shed. */
export function buildPad({ P, g, A, i, mat, fx }) {
  P.bev(0, 0, 262, 262, 0, 2.4, K.APRON);
  for (const s of [-1, 1]) { P.box(s * 128, 0, 5, 262, 2.4, 1.2, A); P.box(0, s * 128, 262, 5, 2.4, 1.2, A); }
  P.disc(0, 0, 2.4, 0.6, 96, K.ASPHALT, 24); P.disc(0, 0, 3, 0.3, 82, K.PAINT, 24); P.disc(0, 0, 3.3, 0.3, 76, K.ASPHALT, 24);
  P.box(0, 0, 150, 6, 3.6, 0.4, K.YEL); // the line to line up on
  for (let n = 0; n <= i; n++) P.box(96, -((i * 14) / 2) + n * 14, 34, 7, 2.6, 0.8, K.PAINT); // its number, as bars
  P.bev(-104, -96, 34, 44, 2.4, 24, K.WALL, 1); P.box(-104, -96, 38, 48, 26.4, 4, A); // service shed
  for (let n = 0; n < 3; n++) P.disc(-108 + n * 12, -58, 2.4, 14, 5, n % 2 ? K.OLIVE : K.YEL, 8);
  P.box(-116, 112, 3, 3, 2.4, 60, K.STEEL_D); P.box(-112, 112, 10, 14, 60, 6, K.DARK); // flood light
  for (const [x, y] of [[-118, -118], [118, -118], [118, 118], [-118, 118]]) fx.blink(x, y, 8, '#ffd75a', i + x * 0.01);
  P.flush(g, mat);
}
