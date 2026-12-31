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
  /** The great radio tower (docs/features/grosser-funkturm.md): a broad steel lattice on four feet that narrows in a curve, two decks, the station under it, dishes and a long aerial. */
  bigMast(k, r) {
    const HH = 860, B = 82, T = 9, N = 18, half = (i) => T + (B - T) * (1 - i / N) ** 2.1, zAt = (i) => 10 + (HH * i) / N, at = (i, x, y) => [x * half(i), y * half(i), zAt(i)];
    mt(M.concreteFloor); k.box(0, 0, 250, 250, 0, 3, '#a59d8d'); for (const x of [-1, 1]) for (const y of [-1, 1]) { k.box(x * B, y * B, 30, 30, 3, 9, '#8f887b'); k.box(x * B, y * B, 18, 18, 12, 4, '#7c766b'); }
    mt(M.metalPaint);
    for (let i = 0; i < N; i++) {
      const c = Math.floor(i / 2) % 2 ? WHITE : RED, q = i > 12 ? 1.6 : i > 6 ? 2.4 : 3.4;
      for (const x of [-1, 1]) for (const y of [-1, 1]) bar(k, at(i, x, y), at(i + 1, x, y), q, c);
      for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) { bar(k, at(i, ...a), at(i + 1, ...b), q * 0.45, c); bar(k, at(i, ...b), at(i + 1, ...a), q * 0.45, c); bar(k, at(i + 1, ...a), at(i + 1, ...b), q * 0.5, c); }
    }
    for (const [i, hgt, wide, col] of [[6, 26, 1.5, '#cfd3cf'], [12, 18, 1.7, '#bfc4c2']]) { // the two decks: a platform with a rail, the cabin of glass and steel on it
      const w = half(i) * 2 * wide, z = zAt(i);
      mt(M.steel); k.box(0, 0, w + 14, w + 14, z, 3, '#6f7779'); for (const s of [-1, 1]) { k.box(s * (w / 2 + 6), 0, 1.2, w + 14, z + 3, 8, '#8d9497'); k.box(0, s * (w / 2 + 6), w + 14, 1.2, z + 3, 8, '#8d9497'); }
      mt(M.metalPaint); k.box(0, 0, w * 0.74, w * 0.74, z + 3, hgt, col); mt(M.none); k.box(0, 0, w * 0.76, w * 0.76, z + 3 + hgt * 0.38, hgt * 0.36, '#27343c'); mt(M.roofFlat); k.box(0, 0, w * 0.82, w * 0.82, z + 3 + hgt, 2.4, '#5d6568');
    }
    mt(M.steel); k.frustum(0, 0, zAt(N), 3.4, 1, 190, STEEL, 8); for (const [z, a, l] of [[60, 0, 30], [100, 1.57, 24], [136, 0.8, 18], [164, 2.3, 12]]) k.box(0, 0, l * 2, 2, zAt(N) + z, 2, '#d9dbd6', a);
    mt(M.metalPaint); for (const [x, y, i, s] of [[1, 0.2, 9, 30], [-0.9, 0.5, 10, 24], [0.3, -1, 8, 26], [-0.4, -0.9, 14, 18], [0.8, 0.8, 15, 16], [-1, -0.1, 13, 20]]) { const l = Math.hypot(x, y), u = x / l, v = y / l, o = half(i) + 6, z = zAt(i) + 10; bar(k, [u * 2, v * 2, z], [u * (o + 10), v * (o + 10), z], 1.8, STEEL); PR.tube(k, [u * o, v * o, z], [u * (o + 11), v * (o + 11), z], s * 0.35, s, '#dedfd8', null, { seg: 16, v: 0 }); }
    mt(M.none); k.blob(0, 0, zAt(N) + 192, 3.6, 3.6, 3.6, '#e8362a', r, 0); for (const x of [-1, 1]) for (const y of [-1, 1]) k.blob(x * (half(12) + 2), y * (half(12) + 2), zAt(12) + 12, 2, 2, 2, '#e8362a', r, 0); // the red lights
    mt(M.concrete); k.box(0, 0, 76, 58, 3, 34, '#c9bfa8'); mt(M.roofFlat); k.box(0, 0, 82, 64, 37, 3.4, '#8b8272'); mt(M.steel); k.box(38.4, 0, 0.8, 16, 4, 26, '#5a6468'); k.box(-14, 29.6, 22, 1.4, 14, 12, '#727b7e'); k.box(18, -29.6, 16, 1.4, 14, 12, '#727b7e');
    k.box(-62, 58, 26, 18, 3, 16, '#4f6a55'); k.box(-62, 58, 22, 14, 19, 5, '#66715f'); for (const x of [-30, 0]) k.cyl(64 + x * 0.3, -70 + x, 7, 3, 20, '#b6392c', 10); // the generator and two tanks beside the station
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
