// model-tunnel.js - the two halves of the Rebels' tunnel (units 'tun' = entrance, 'tux' = exit). Both are flat fortifications, about the size of the barbed-wire barricade's middle.
// tun: a dark shaft in the ground framed by timber (posts, a lintel, log beams), a sandbag arc at the back, a short ladder leading down and a small flag in the team colour.
// tux: the same shaft, camouflaged: weathered boards and branches thrown crookedly over the hole, earth and leaves on top, no team colour, lower and plain.
// Looks only: nothing moves, nothing shoots. Units are model units (the group is scaled by USC), x forward, y sideways, z height.
import * as THREE from 'three';
import { parts, PAL } from './model-parts.js';

const GZ = 0.5; // the ground surface
const PIT = '#0b0a09', LEAF = '#5b6240', LEAF_D = '#464d31', BOARD = '#76603b', BOARD_D = '#5d4a2d', BRANCH = '#4d3b25', DIRT = '#8c7650', DIRT_D = '#765f3f';

/** A flat board from p0 to p1: w wide (sideways to its direction), t thick (upwards). */
function board(b, p0, p1, w, t, col) {
  const d = [p1[0] - p0[0], p1[1] - p0[1]], L = Math.hypot(d[0], d[1]) || 1, s = [(-d[1] / L) * (w / 2), (d[0] / L) * (w / 2)], pts = [];
  for (const [p, k] of [[p0, 0], [p1, 1]]) for (const sg of [-1, 1]) for (const dz of [0, t]) pts.push([p[0] + s[0] * sg, p[1] + s[1] * sg, p[2] + dz]);
  b.hull(pts, col);
}

export function buildTunnel({ g, mat, S, sh, exit, big }) {
  const base = new THREE.Group();
  g.add(base);
  const b = parts(S);
  if (big) bigExit(b, sh); else if (!exit) entrance(b, sh); else hidden(b);
  b.flush(base, mat);
  return {};
}

function entrance(b, sh) {
  b.disc(0, 0, 0, GZ, 15, PAL.EARTH, 14, 14.5); // trodden earth round the shaft
  b.disc(0, 0, GZ, 0.1, 11, PAL.EARTH_D, 12);
  b.box(0, 0, 11, 11, GZ + 0.1, 0.1, PIT); // the shaft: a black square in the ground
  b.box(2.6, 0, 5.4, 6.0, GZ + 0.18, 0.04, '#17140f'); // a little lighter where the ladder catches the light
  // timber frame: log beams lying round the opening, four posts, a lintel over the back
  const h = 5.9;
  board(b, [-6.3, -6.3, GZ], [6.3, -6.3, GZ], 1.5, 1.7, PAL.WOOD_D); board(b, [-6.3, 6.3, GZ], [6.3, 6.3, GZ], 1.5, 1.7, PAL.WOOD_D);
  board(b, [6.3, -6.3, GZ], [6.3, 6.3, GZ], 1.5, 1.7, PAL.WOOD); board(b, [-6.3, -6.3, GZ], [-6.3, 6.3, GZ], 1.5, 1.7, PAL.WOOD);
  for (const [x, y] of [[-6.3, -6.3], [-6.3, 6.3], [6.3, -6.3], [6.3, 6.3]]) b.tube([x, y, GZ], [x, y, GZ + (x < 0 ? h + 1.2 : h - 1.6)], 0.62, 0.55, PAL.WOOD, 6);
  b.tube([-6.3, -7.2, GZ + h + 1.1], [-6.3, 7.2, GZ + h + 1.1], 0.55, 0.55, PAL.WOOD_D, 6); // lintel on the two tall back posts
  for (const s of [-1, 1]) b.tube([-6.3, s * 6.3, GZ + 2.2], [-3.2, s * 6.3, GZ + h - 1.6], 0.28, 0.28, PAL.WOOD_D, 5); // braces
  b.tube([-6.3, -6.3, GZ + 3.2], [6.3, -6.3, GZ + 3.2], 0.2, 0.2, PAL.STEEL, 4); // a rope-like cross rail on the side
  // the ladder from the front rim down into the dark
  for (const s of [-1, 1]) b.tube([7.2, s * 1.5, GZ + 3.4], [2.4, s * 1.5, GZ + 0.3], 0.3, 0.3, PAL.WOOD, 5);
  for (let i = 0; i < 4; i++) { const f = (i + 0.5) / 4.6; b.tube([7.2 - 4.8 * f, -1.5, GZ + 3.4 - 3.1 * f], [7.2 - 4.8 * f, 1.5, GZ + 3.4 - 3.1 * f], 0.2, 0.2, PAL.WOOD_D, 4); }
  // sandbags in an arc round the back and the sides, two rows
  const SB = [PAL.BAG, PAL.BAG_D, PAL.BAG_L];
  for (let row = 0; row < 2; row++) {
    const nb = 7 - row, R = 11.6 - row * 0.3, z = GZ + row * 2.2;
    for (let i = 0; i < nb; i++) {
      const an = Math.PI - 1.35 + (2.7 * (i + (row ? 0.5 : 0))) / (7 - 1);
      b.bag(Math.cos(an) * R, Math.sin(an) * R, z, an + Math.PI / 2 + ((i * 5 + row * 3) % 4 - 1.5) * 0.05, SB[(i + row * 2) % 3], 6.0, 3.6, 2.3);
    }
  }
  b.bag(8.8, -9.4, GZ, 0.5, PAL.BAG_D, 5.4, 3.4, 2.1); b.bag(8.6, 9.6, GZ, -0.4, PAL.BAG, 5.4, 3.4, 2.1); // a bag each at the front corners
  // the pickaxe leaning on the frame, a shovel bite of earth beside it
  b.tube([9.4, -5.5, GZ], [8.4, -6.6, GZ + 7.6], 0.26, 0.26, PAL.WOOD, 5);
  b.tube([8.4, -8.4, GZ + 7.4], [8.4, -4.8, GZ + 7.7], 0.3, 0.12, PAL.STEEL, 4);
  b.bev(11.4, -3.2, 3.4, 2.6, GZ, 1.3, DIRT, 0.4);
  // the flag on a pole at a back corner, in the team colour
  b.tube([-9.4, 9.0, GZ], [-9.4, 9.0, GZ + 17.0], 0.34, 0.24, PAL.STEEL, 6);
  b.hull([[-9.4, 9.2, 16.6], [-9.4, 9.2, 12.4], [-9.4, 14.4, 14.5], [-9.7, 9.2, 16.6], [-9.7, 9.2, 12.4], [-9.7, 14.4, 14.5]], sh.C);
}

function hidden(b) {
  b.disc(0, 0, 0, GZ, 14, DIRT_D, 12, 13.5); // flat earth patch
  b.disc(0, 0, GZ, 0.1, 10.5, DIRT, 11);
  b.box(1.6, 0, 7.8, 7.4, GZ + 0.1, 0.1, PIT); // the opening, only partly covered
  // boards thrown over the hole, crooked and at different heights
  board(b, [-4.6, -5.8, GZ + 0.1], [5.4, -3.4, GZ + 1.9], 2.6, 0.5, BOARD);
  board(b, [-5.0, -2.4, GZ + 0.3], [4.6, -0.6, GZ + 2.3], 2.4, 0.5, BOARD_D);
  board(b, [-4.4, 1.8, GZ + 0.2], [3.2, 4.4, GZ + 1.6], 2.7, 0.5, BOARD);
  board(b, [-6.2, 5.4, GZ + 0.2], [-0.6, 6.6, GZ + 1.0], 2.2, 0.45, BOARD_D);
  board(b, [-0.4, -7.2, GZ + 2.0], [1.6, 0.8, GZ + 2.7], 2.0, 0.45, BOARD_D); // one leaning over the others
  // branches across the top, brush and leaves
  b.tube([-7.0, -1.0, GZ + 0.6], [6.6, -2.6, GZ + 3.2], 0.38, 0.14, BRANCH, 5);
  b.tube([-5.8, 6.4, GZ + 0.5], [5.0, 2.2, GZ + 3.0], 0.34, 0.12, BRANCH, 5);
  b.tube([-2.8, -7.6, GZ + 0.8], [3.4, 4.6, GZ + 3.4], 0.3, 0.1, BRANCH, 5);
  b.tube([1.0, 1.0, GZ + 3.1], [4.2, 6.4, GZ + 2.4], 0.2, 0.08, BRANCH, 4);
  for (const [x, y, z, r, c] of [[1.4, -1.8, 3.0, 2.3, LEAF], [-2.6, 3.4, 2.4, 2.0, LEAF_D], [4.0, 1.2, 3.2, 1.9, LEAF], [-1.6, -5.0, 2.1, 1.8, LEAF_D], [5.6, -5.6, 2.4, 1.5, LEAF]]) b.disc(x, y, GZ + z - 0.7, 0.9, r, c, 5, r * 0.55);
  // earth clumps piled on the boards and along the rim, to break the outline
  for (const [x, y, z, l, w, c] of [[-1.0, -3.4, 2.4, 3.2, 2.4, DIRT], [3.0, 2.8, 2.2, 2.6, 2.2, DIRT_D], [-5.8, 2.6, 0.5, 3.4, 2.6, DIRT], [6.4, -6.4, 0.5, 3.0, 2.4, DIRT_D], [-7.4, -5.4, 0.5, 3.4, 2.4, DIRT], [8.0, 4.6, 0.5, 3.0, 2.2, DIRT]]) b.bev(x, y, l, w, GZ + z - 0.5, 1.0, c, 0.35);
  b.bag(8.0, -1.0, GZ, 0.9, '#8f8665', 4.6, 3.0, 1.5); // one old sack half hidden under the earth
}

/** The large exit (tex, Ben 17.12.2026): a vehicle ramp coming up out of the ground. Earth walls grow from the open front (low) to the black timber portal at the back
 *  (high), the planked floor darkens towards the portal, so from above it reads as a ramp that runs down under the earth. 34 wide and 62 long, trucks and tanks fit. x forward (towards the enemy). */
function bigExit(b, sh) {
  const X0 = -18, X1 = 38, HW = 13.6, WH = 11; // portal at X0, open end at X1, half width, wall height at the portal
  const hAt = (x) => 1 + (WH - 1) * ((X1 - x) / (X1 - X0)); // wall height along the ramp
  // earth round the ramp: a low mound behind the portal and flanking banks
  b.bev(-26, 0, 22, 50, GZ, 9, DIRT_D, 3);
  for (const sg of [-1, 1]) b.hull([[X1, sg * 17, GZ], [X1, sg * 26, GZ], [X0 - 6, sg * 17, GZ], [X0 - 6, sg * 26, GZ], [X1, sg * 17, GZ + 1.4], [X1, sg * 22, GZ + 1.0], [X0 - 6, sg * 17, GZ + WH - 1], [X0 - 6, sg * 22, GZ + WH - 3]], DIRT);
  // the planked floor: eight strips, brighter at the open end, nearly black at the portal (it runs down into the dark)
  const FLOOR = ['#8d7248', '#806741', '#705a38', '#5c4a2f', '#483a25', '#34291a', '#201a11', '#120f0a'];
  for (let i = 0; i < 8; i++) b.box(X1 - 3.5 - i * 7, 0, 7.1, HW * 2, GZ + 0.08, 0.2, FLOOR[i]);
  for (let x = X1 - 4; x > X0 + 3; x -= 5.6) b.box(x, 0, 0.9, HW * 2 - 1, GZ + 0.3, 0.22, x > 14 ? BOARD_D : '#1d170f'); // cross planks
  for (const sg of [-1, 1]) { // two wheel tracks pressed into the planks
    b.box(8, sg * 6.4, 52, 2.8, GZ + 0.26, 0.06, '#2b2217');
  }
  b.box(X1 - 4, 0, 1.2, HW * 2, GZ + 0.34, 0.1, sh.C); b.box(X1 - 8.4, 0, 1.2, HW * 2, GZ + 0.34, 0.1, sh.C); // two bands in the colour of the side across the entrance
  // the retaining walls: a timber and earth wedge each side, growing towards the portal, posts every 9, logs along the top, sandbags on the crest
  for (const sg of [-1, 1]) {
    b.hull([[X1, sg * HW, GZ], [X1, sg * (HW + 2.8), GZ], [X0, sg * HW, GZ], [X0, sg * (HW + 2.8), GZ], [X1, sg * HW, GZ + 1], [X1, sg * (HW + 2.8), GZ + 1], [X0, sg * HW, GZ + WH], [X0, sg * (HW + 2.8), GZ + WH]], PAL.WOOD_D);
    for (let x = X1 - 3; x >= X0 + 2; x -= 9) {
      b.tube([x, sg * (HW - 0.2), GZ], [x, sg * (HW - 0.2), GZ + hAt(x) + 0.6], 0.62, 0.55, PAL.WOOD, 6);
      b.tube([x, sg * (HW - 0.2), GZ + hAt(x) * 0.55], [x - 6, sg * (HW - 0.2), GZ + hAt(x - 6) * 0.55], 0.3, 0.3, PAL.WOOD_D, 5); // a rail between the posts
    }
    b.tube([X1, sg * (HW + 1.4), GZ + 1.3], [X0, sg * (HW + 1.4), GZ + WH + 0.4], 0.8, 0.8, PAL.WOOD, 7); // the top log
    const SB = [PAL.BAG, PAL.BAG_D, PAL.BAG_L];
    for (let i = 0; i < 7; i++) { const x = X1 - 6 - i * 7.2; b.bag(x, sg * (HW + 1.4), GZ + hAt(x) + 1.1, 0.04 * sg, SB[i % 3], 6.4, 3.4, 2.2); }
  }
  // the portal: a black face with a heavy timber frame and a lintel, an earth roof on top
  b.box(X0 + 0.4, 0, 0.8, HW * 2, GZ + 0.1, WH - 1, PIT);
  for (const sg of [-1, 1]) b.tube([X0 + 1.6, sg * (HW - 0.4), GZ], [X0 + 1.6, sg * (HW - 0.4), GZ + WH - 1.2], 1.1, 1.0, PAL.WOOD, 7);
  b.tube([X0 + 1.6, -HW - 0.6, GZ + WH - 1.4], [X0 + 1.6, HW + 0.6, GZ + WH - 1.4], 1.2, 1.2, PAL.WOOD_D, 8);
  b.tube([X0 + 1.6, -HW, GZ + WH - 4.4], [X0 + 1.6, HW, GZ + WH - 4.4], 0.5, 0.5, PAL.WOOD, 6); // a second beam under the lintel
  for (const sg of [-1, 1]) b.tube([X0 + 1.6, sg * (HW - 0.4), GZ + 3.4], [X0 + 1.6, sg * 5, GZ + WH - 4.4], 0.35, 0.35, PAL.WOOD_D, 5); // braces
  b.bev(X0 - 1, 0, 7, HW * 2 + 6, GZ + WH - 1, 2.4, DIRT, 1.2); // the earth roof over the portal
  // a flag in the colour of the side on a tall pole at the open end, a few crates and barrels
  b.tube([X1 - 2, HW + 3.4, GZ], [X1 - 2, HW + 3.4, GZ + 26], 0.4, 0.3, PAL.STEEL, 6);
  b.hull([[X1 - 2, HW + 3.6, 25.6], [X1 - 2, HW + 3.6, 20.6], [X1 - 2, HW + 10.4, 23], [X1 - 2.3, HW + 3.6, 25.6], [X1 - 2.3, HW + 3.6, 20.6], [X1 - 2.3, HW + 10.4, 23]], sh.C);
  b.crate(X1 - 6, -HW - 5, GZ, 0.2, 5.4, 4.2, 3.4, PAL.WOOD, PAL.WOOD_D); b.crate(X1 - 11, -HW - 4.6, GZ, -0.1, 5.0, 3.8, 3.0, PAL.OLIVE_D, PAL.OLIVE);
  b.disc(X1 - 14, -HW - 5.4, GZ, 4.8, 1.9, PAL.OLIVE_L, 9);
}
