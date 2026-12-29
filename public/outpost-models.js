// outpost-models.js - the things of the ground in front of the town (maps/classic-front.js) that no other table had: the radio mast and the field. Same form as PIECES in plaza-models.js.
import { tuft } from './leafage.js';
import { M, mt, shade, pick } from './arch-kit.js';
import * as PL from './world-plants.js';
import * as PR from './world-props.js';

const RED = '#b5402c', WHITE = '#e8e4da', STEEL = '#8d9497', H = 330, LOW = 27, TOP = 6; // height and half width of the lattice at the foot and at the top, kit units
const bar = (k, a, b, r, c) => PR.tube(k, a, b, r, r, c, null, { seg: 5, v: 0 });
export const OUTPOST = {
  /** A lattice mast, red and white, with two dishes, aerials and the cabin of the transmitter at its foot. */
  radioMast(k, r) {
    mt(M.concreteFloor); k.box(0, 0, 84, 84, 0, 2, '#a59d8d'); for (const x of [-1, 1]) for (const y of [-1, 1]) k.box(x * LOW, y * LOW, 13, 13, 2, 6, '#8f887b');
    const at = (i, x, y) => { const w = LOW + (TOP - LOW) * (i / 11); return [x * w, y * w, 6 + (H * i) / 11]; }; mt(M.metalPaint);
    for (let i = 0; i < 11; i++) {
      const c = i % 2 ? WHITE : RED, q = i > 7 ? 1.3 : 1.9;
      for (const x of [-1, 1]) for (const y of [-1, 1]) bar(k, at(i, x, y), at(i + 1, x, y), q, c);
      for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) { bar(k, at(i, ...a), at(i + 1, ...b), 0.9, c); bar(k, at(i + 1, ...a), at(i + 1, ...b), 0.8, c); }
    }
    mt(M.steel); k.frustum(0, 0, 6 + H, 1.6, 0.7, 62, STEEL, 6); for (const [z, a] of [[H - 20, 0], [H - 42, 1.57], [H + 24, 0.8]]) for (const s of [-1, 1]) k.box(Math.cos(a) * s * 9, Math.sin(a) * s * 9, 2, 2, z, 26, '#d9dbd6');
    mt(M.metalPaint); for (const [x, y, z, s] of [[1, 0.35, H * 0.6, 17], [-0.8, 0.7, H * 0.74, 13], [0.2, -1, H * 0.5, 14]]) { const l = Math.hypot(x, y), u = x / l, v = y / l, o = 15; bar(k, [u * 4, v * 4, z], [u * (o + 8), v * (o + 8), z], 1.4, STEEL); PR.tube(k, [u * o, v * o, z], [u * (o + 7), v * (o + 7), z], s * 0.35, s, '#dedfd8', null, { seg: 14, v: 0 }); }
    mt(M.none); k.blob(0, 0, 6 + H + 62, 2.6, 2.6, 2.6, '#e8362a', r, 0); // the red light on the tip
    mt(M.concrete); k.box(0, 0, 34, 28, 2, 26, '#c9bfa8'); mt(M.roofFlat); k.box(0, 0, 38, 32, 28, 3, '#8b8272'); mt(M.steel); k.box(17.4, 0, 0.8, 11, 3, 20, '#5a6468'); k.box(-6, 14.6, 12, 1.4, 9, 10, '#727b7e');
  },
  /** A field: ploughed earth, ridges and young green in rows, some of it dry. */
  cropField(k, r) {
    const W = 330, D = 244, c = pick(r, ['#7fa03c', '#6f9a3a', '#b9a24c']); mt(M.sand); k.box(0, 0, W, D, 0, 0.7, '#94744d');
    for (let i = 0; i < 12; i++) {
      const y = -D / 2 + (D / 12) * (i + 0.5); mt(M.sand); k.box(0, y, W - 8, 9, 0.7, 1.6, shade('#83633f', 0.94 + r() * 0.12));
      mt(M.leaf); for (let j = 0; j < 17; j++) if (r() > 0.12) { const x = -W / 2 + 14 + j * 18.8 + (r() - 0.5) * 5, h = 13 + r() * 8; tuft(k, x, y + (r() - 0.5) * 3, 2.6 + h * 0.5, 9.4, 7.5, h * 0.62, shade(c, 0.9 + r() * 0.3), { w: 0.004, n: 6 }); }
    }
    for (let i = 0; i < 9; i++) PL.grassTuft(k, (r() - 0.5) * W, (r() < 0.5 ? -1 : 1) * (D / 2 + 3), r, 5, 7);
  },
};
