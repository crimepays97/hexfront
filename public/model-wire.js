// model-wire.js - the barbed-wire barricade (unit 'wire'): a row of crossed sharpened timbers joined by two beams and strung with wire.
// 300 field units long = about 104 model units (the group is scaled by USC); it lies along the model's x axis, so u.ang turns it.
// Looks only: nothing moves, nothing shoots. Units are model units, z height.
import * as THREE from 'three';
import { parts, PAL } from './model-parts.js';

export function buildWire({ g, mat, S }) {
  const base = new THREE.Group();
  g.add(base);
  const b = parts(S), N = 8, half = 52, step = (2 * half) / N;
  for (let i = 0; i <= N; i++) { // an X of two timbers with sharp ends, standing in the ground
    const x = -half + i * step;
    b.tube([x, -5, 0.3], [x, 5, 15], 1.4, 0.15, PAL.WOOD, 5);
    b.tube([x, 5, 0.3], [x, -5, 15], 1.4, 0.15, PAL.WOOD_D, 5);
    b.tube([x - 1.5, 0, 8.0], [x + 1.5, 0, 8.0], 0.16, 0.16, PAL.STEEL, 4);
  }
  for (const z of [4, 9]) b.box(0, 0, 2 * half + 4, 1.8, z, 1.6, PAL.WOOD_D); // the beams
  for (let i = 0; i < N * 2; i++) { // wire: a zigzag of thin steel between the beams, with small barbs
    const x0 = -half + i * (step / 2), x1 = x0 + step / 2, up = i % 2 === 0;
    b.tube([x0, 0.9, up ? 5 : 11], [x1, 0.9, up ? 11 : 5], 0.13, 0.13, PAL.STEEL, 4);
    b.tube([x0, -0.9, up ? 11 : 5], [x1, -0.9, up ? 5 : 11], 0.13, 0.13, PAL.STEEL, 4);
    b.tube([x0, 0.9, 8], [x0 + 0.6, 3, 9], 0.1, 0.02, PAL.STEEL, 3);
  }
  b.flush(base, mat);
  return {};
}
