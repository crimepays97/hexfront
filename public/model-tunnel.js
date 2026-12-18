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
  if (!exit) entrance(b, sh); else hidden(b);
  b.flush(base, mat);
  if (big) base.scale.setScalar(1.9); // the large exit (tex): the same timber mouth, nearly twice as big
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
