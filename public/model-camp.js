// model-camp.js - the rally camp (unit 'camp'): a small supply depot about the size of the MG nest. A low arc of faceted sandbags
// at the back, a canvas lean-to on timber poles over stacked ammunition crates, a pallet of standing shells, a row of lying shells,
// barrels, jerrycans, an open crate, a flag in the team colour and cloth markers that read from above. Looks only: it does not shoot
// and nothing moves, so there is nothing to pose (the interface is the same as the nests, without { nest, crew, pose }).
// Units are field units: x forward (towards the enemy), y sideways, z height.
import * as THREE from 'three';
import { parts, PAL } from './model-parts.js';

const GZ = 0.5; // the ground surface

export function buildCamp({ g, mat, S, sh }) {
  const base = new THREE.Group();
  g.add(base);
  const b = parts(S), SB = [PAL.BAG, PAL.BAG_D, PAL.BAG_L];
  b.disc(0, 0, 0, GZ, 17, PAL.EARTH, 14, 16);
  b.disc(0, 0, GZ, 0.1, 13, PAL.EARTH_D, 12);

  // ---- the back wall: two rows of bags in a bond, an arc of about 220 degrees round the rear, open to the front ----
  const span = 1.9, nb = 8;
  for (let row = 0; row < 2; row++) {
    const R = 13.6 - row * 0.4, z = GZ + row * 2.3;
    const idx = row === 0 ? [...Array(nb).keys()].map((i) => i / (nb - 1)) : [...Array(nb - 1).keys()].map((i) => (i + 0.5) / (nb - 1));
    idx.forEach((f, i) => {
      const an = Math.PI - span + 2 * span * f;
      b.bag(Math.cos(an) * R, Math.sin(an) * R, z, an + Math.PI / 2 + ((i * 5 + row * 3) % 4 - 1.5) * 0.05, SB[(i + row * 2) % 3], 6.6, 4.0, 2.6);
    });
  }

  // ---- the lean-to: four timber poles, a sloped canvas roof with a team stripe, ammunition crates and a pallet below ----
  for (const [px, py, h] of [[0, -10, 7.6], [0, -2.6, 7.6], [-8.4, -10, 10.4], [-8.4, -2.6, 10.4]]) b.tube([px, py, GZ], [px, py, GZ + h], 0.38, 0.34, PAL.WOOD_D, 6);
  const roof = (x0, x1, y0, y1, z0, z1, t, col) => b.hull([[x0, y0, z0], [x0, y1, z0], [x1, y0, z1], [x1, y1, z1], [x0, y0, z0 + t], [x0, y1, z0 + t], [x1, y0, z1 + t], [x1, y1, z1 + t]], col);
  roof(1.0, -9.4, -11.0, -1.6, GZ + 7.4, GZ + 10.2, 0.5, PAL.CANVAS);
  roof(0.9, -9.3, -7.5, -5.1, GZ + 7.85, GZ + 10.65, 0.18, sh.C); // team stripe along the slope
  b.bev(-4.4, -6.3, 8.4, 6.2, GZ, 0.8, PAL.WOOD, 0.2); // pallet
  b.crate(-6.2, -7.2, GZ + 0.8, 0.05, 5.6, 4.0, 3.0, PAL.OLIVE_D, PAL.OLIVE); b.crate(-6.0, -4.6, GZ + 0.8, -0.1, 5.4, 3.8, 2.8, PAL.OLIVE_D, PAL.OLIVE);
  b.crate(-2.4, -6.0, GZ + 0.8, 0.12, 5.6, 4.2, 3.0, PAL.WOOD, PAL.WOOD_D);
  b.crate(-6.1, -6.0, GZ + 3.8, 0.3, 5.0, 3.6, 2.6, PAL.WOOD, PAL.WOOD_D); // one on top

  // ---- a pallet of standing shells on the other side (4 by 3), and a row of lying ones in front of it ----
  b.bev(-3.4, 7.4, 9.6, 7.2, GZ, 0.8, PAL.WOOD, 0.2);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) b.shell([-6.6 + i * 2.15, 5.1 + j * 2.3, GZ + 0.8], [0, 0, 1], j === 1 ? PAL.OLIVE : PAL.OLIVE_D, PAL.BRASS, 0.85, 6.6);
  b.bev(4.2, 10.4, 7.4, 3.2, GZ, 0.9, PAL.WOOD_D, 0.2);
  for (let k = 0; k < 4; k++) b.shell([0.6, 9.4 + (k % 2) * 2.0, GZ + 0.9 + (k > 1 ? 1.7 : 0)], [1, 0, 0], PAL.OLIVE_D, PAL.BRASS, 0.85, 6.6);

  // ---- barrels at the rear wall, jerrycans, an open crate with a tarp folded on it ----
  [[-10.4, 1.9, PAL.OLIVE_L], [-10.4, 4.4, PAL.RUST], [-8.4, 3.2, PAL.OLIVE_D]].forEach(([x, y, c]) => { b.disc(x, y, GZ, 4.8, 1.9, c, 9); b.disc(x, y, GZ + 3.2, 0.5, 1.98, PAL.STEEL, 9); });
  b.at(5.4, -9.6, 0.3, GZ, (q) => { q.bev(0, 0, 2.2, 3.0, 0, 3.6, PAL.OLIVE_L, 0.22); q.bev(0, 0, 2.4, 0.9, 3.6, 0.5, PAL.GUN, 0.12); q.box(0.8, 0, 0.5, 0.6, 3.3, 0.8, PAL.STEEL); });
  b.at(7.4, -8.2, -0.4, GZ, (q) => { q.bev(0, 0, 2.2, 3.0, 0, 3.6, PAL.OLIVE, 0.22); q.bev(0, 0, 2.4, 0.9, 3.6, 0.5, PAL.GUN, 0.12); });
  b.crate(9.0, -4.6, GZ, 0.35, 6.0, 4.2, 3.2, PAL.WOOD, PAL.WOOD_D);
  b.bev(9.0, -4.6, 5.2, 3.6, GZ + 3.2, 0.5, PAL.CANVAS, 0.2);

  // ---- the flag on a pole at the middle of the back wall in the team colour, and cloth markers that read from above ----
  b.tube([-11.6, 0, GZ], [-11.6, 0, GZ + 19.2], 0.42, 0.3, PAL.STEEL, 6);
  b.hull([[-11.6, 0.2, 18.8], [-11.6, 0.2, 14.4], [-11.6, 5.8, 16.6], [-11.9, 0.2, 18.8], [-11.9, 0.2, 14.4], [-11.9, 5.8, 16.6]], sh.C);
  b.box(8.4, 4.4, 6.4, 4.6, GZ + 0.05, 0.3, sh.C);
  b.box(-1.0, 12.2, 5.0, 3.0, GZ + 0.05, 0.3, sh.C);

  b.flush(base, mat);
  return {};
}
