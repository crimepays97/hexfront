// model-recruit.js - the recruiting house of La Familia (unit 'wrb', Bene 27.12.2026): a taken house of the town becomes the place where new men come out. Round the house: a lit entrance
// with a striped awning towards the own end, black banners with the gold crown, crates, a table with the lists; on its roof a neon sign that is read from both sides, loudspeakers, a
// searchlight, a lookout under a tarpaulin and the flag. The unit stands on the roof; what hangs on the walls goes down from there. Units: model units, x towards the enemy, y sideways, z up.
// `look` = the measures of the house ("w_d_h_tx_ty_tw_td", recruitLook); without them (wiki, info window) the model brings a house of its own. Design by the AI.
import { collector } from './model-tank.js';

const PINK = '#ff4fa3', PINK_D = '#a92b68', BLACK = '#15171a', GOLD = '#dcae3c', IRON = '#23272b', STEEL = '#8d9499', WOOD = '#8a6a3c', WOOD_D = '#5a4128', CREAM = '#f1e7d2', PLASTER = '#d9b78d', PLASTER_D = '#b98f66';
const DARK = '#1c1512', LAMP = '#ffd58a', TARP = '#5c6448', TARP_D = '#4a5139', BAG = '#a39373', BAG_D = '#8c7f61', PAPER = '#efe9da', GREEN = '#3d4432';
/** Five by seven dots a letter: UNETE, "join us". */
const FONT = { U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'], N: ['10001', '11001', '11001', '10101', '10011', '10011', '10001'], E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'], T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'], '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'] };
const WORD = 'UNETE!';

export function buildRecruit({ g, mat, S, sh, look = '' }) {
  const h = collector(S), team = sh?.C ?? GOLD, m = look.split('_').map(Number), solo = m.length !== 7 || m.some((v) => !Number.isFinite(v));
  const [W, D, H, tx, ty, tw, td] = solo ? [30, 27, 40, 0, 0, 28, 25] : m, R = solo ? H : 0, G = R - H; // R: the roof, G: the ground
  if (solo) { // a house of its own
    h.box(0, 0, W * 2, D * 2, 0, H, PLASTER); h.box(0, 0, W * 2 + 1.4, D * 2 + 1.4, 0, 2.4, PLASTER_D); h.box(0, 0, W * 2 + 1, D * 2 + 1, H / 2, 1.2, PLASTER_D);
    for (const s of [-1, 1]) { h.box(0, s * (D - 0.8), W * 2, 1.6, H, 3, PLASTER_D); h.box(s * (W - 0.8), 0, 1.6, D * 2, H, 3, PLASTER_D); for (const x of [-18, 0, 18]) for (const z of [9, 28]) { h.box(x, s * D, 7, 0.9, z, 8, DARK); h.box(x, s * (D + 0.3), 8.4, 0.9, z - 1.2, 1.2, CREAM); } }
  }
  // ---- a banner on a wall: at (x, y), nx/ny the way it looks, its upper edge at z
  const crown = (x, y, nx, ny, z, k) => { const f = (a, b, dz, l, c = GOLD) => h.box(x + nx * 0.55 + (ny ? a : 0), y + ny * 0.55 + (nx ? a : 0), nx ? 0.5 : b, nx ? b : 0.5, z + dz, l, c); f(0, 5 * k, 0, 1.1 * k); for (const [a, l] of [[-2, 2.6], [0, 3.6], [2, 2.6]]) f(a * k, 1.1 * k, 1.1 * k, l * k); };
  const banner = (x, y, nx, ny, z, len, wide = 8) => { h.box(x, y, nx ? 0.6 : wide, nx ? wide : 0.6, z - len, len, BLACK); h.box(x + nx * 0.1, y + ny * 0.1, nx ? 0.7 : wide, nx ? wide : 0.7, z - len, 1.6, team); h.box(x, y, nx ? 1.4 : wide + 2, nx ? wide + 2 : 1.4, z, 1, GOLD); crown(x, y, nx, ny, z - Math.min(len * 0.55, 12), wide / 8); };
  const drop = Math.min(H - 5, 26), side = Math.min(D - 5, 17);
  // ---- the entrance in the wall towards the own end
  const bx = -W, door = Math.min(11, D * 0.6), dh = Math.min(15, H - 4);
  h.box(bx, 0, 1.6, door + 3.4, G, dh + 1.8, CREAM); h.box(bx - 0.6, 0, 1, door, G, dh, DARK); h.box(bx - 0.9, 0, 0.6, door - 2.4, G, dh - 2, LAMP);
  for (const s of [-1, 1]) { h.box(bx - 3.2, s * (door / 2 + 0.6), 5.4, 0.9, G, dh - 0.6, WOOD_D); h.box(bx - 3.2, s * (door / 2 + 1.1), 3.4, 0.4, G + 4, 4, GOLD); } // the open wings of the door
  for (const [a, z] of [[3, 1.6], [5.4, 0.8]]) h.box(bx - a, 0, 3, door + 6, G, z, CREAM);
  for (let i = 0; i < 7; i++) { const y = (i - 3) * ((door + 8) / 7), w = (door + 8) / 14, c = i % 2 ? CREAM : team; h.hull([[bx - 0.6, y - w, G + dh + 4.4], [bx - 0.6, y + w, G + dh + 4.4], [bx - 11, y - w, G + dh], [bx - 11, y + w, G + dh], [bx - 0.6, y - w, G + dh + 5.2], [bx - 0.6, y + w, G + dh + 5.2]], c); }
  for (const s of [-1, 1]) { h.rod([bx - 10.4, s * (door / 2 + 3), G], [bx - 10.4, s * (door / 2 + 3), G + dh], 0.6, 0.6, GOLD, 6); h.ball(bx - 1.8, s * (door / 2 + 4.6), G + dh - 2, 1.2, 1.2, 1.5, LAMP); }
  if (drop > 9) { for (const s of [-1, 1]) { banner(bx - 0.6, s * side, -1, 0, R - 1.5, drop); banner(W + 0.6, s * side, 1, 0, R - 1.5, drop); } if (W > 14) for (const s of [-1, 1]) banner(0, s * (D + 0.6), 0, s, R - 1.5, drop, 10); }
  // ---- in front of it: the table with the lists, a rope line for those who wait, crates of rifles, sandbags
  const fy = door / 2 + 8;
  h.box(bx - 14, fy, 5, 10, G + 5, 0.8, WOOD); for (const [x, y] of [[-2, -4.4], [2, -4.4], [-2, 4.4], [2, 4.4]]) h.box(bx - 14 + x, fy + y, 0.7, 0.7, G, 5, WOOD_D);
  for (const [y, k] of [[-3, 1], [0, 2], [3, 1]]) h.box(bx - 14, fy + y, 2.6, 2, G + 5.8, 0.3 * k, PAPER); h.box(bx - 13.4, fy + 1.6, 1.2, 1.2, G + 5.8, 1.8, GOLD);
  for (let i = 0; i < 4; i++) { const x = bx - 13 - i * 5; h.rod([x, -door / 2 - 3, G], [x, -door / 2 - 3, G + 5.4], 0.5, 0.4, GOLD, 6); h.ball(x, -door / 2 - 3, G + 5.7, 0.8, 0.8, 0.8, GOLD); if (i) h.limb([x, -door / 2 - 3, G + 4.6], [x + 5, -door / 2 - 3, G + 4.6], 0.6, PINK_D); }
  const crate = (x, y, z, l, w) => { h.box(x, y, l, w, z, 4, GREEN); h.box(x, y, l + 0.4, 1, z, 4.2, IRON); h.box(x, y, l + 0.3, w + 0.3, z + 3.4, 0.5, TARP_D); };
  crate(bx - 5, -fy - 3, G, 6, 12); crate(bx - 5, -fy - 3.6, G + 4.2, 5.6, 10); crate(bx - 12, -fy - 5, G, 6, 9);
  h.box(bx - 12, -fy - 5, 6.2, 9.4, G + 4, 0.3, WOOD); for (const y of [-2.4, 0, 2.4]) { h.limb([bx - 14.4, -fy - 5 + y, G + 4.9], [bx - 9.4, -fy - 5 + y, G + 4.9], 0.7, IRON); h.box(bx - 14, -fy - 5 + y, 1.8, 0.8, G + 4.4, 1.1, WOOD_D); } // rifles on an open lid
  for (let k = 0; k < 3; k++) for (let i = 0; i < 4 - k; i++) h.box(bx - 20, fy - 2 + (i + k / 2) * 4.8, 3.6, 4.6, G + k * 2.4, 2.3, (i + k) % 2 ? BAG : BAG_D);

  // ---- on the roof: the neon sign across it
  const len = Math.max(24, Math.min(2 * td + 6, 52)), c = len / (WORD.length * 6 + 1), hi = c * 9, z0 = R + 7, sx = tx;
  for (const y of [-len * 0.36, len * 0.36]) { h.limb([sx, ty + y, R], [sx, ty + y, z0 + hi], 1.3, IRON); for (const s of [-1, 1]) h.limb([sx + s * 7, ty + y, R], [sx, ty + y, z0 + hi * 0.6], 0.9, STEEL); }
  h.box(sx, ty, 1.6, len + 1.6, z0, hi, BLACK); for (const z of [z0 - 0.8, z0 + hi]) h.box(sx, ty, 2.4, len + 3, z, 0.9, GOLD); for (const s of [-1, 1]) h.box(sx, ty + s * (len / 2 + 1.2), 2.4, 0.9, z0, hi, GOLD);
  [...WORD].forEach((ch, n) => FONT[ch].forEach((row, j) => { for (let i = 0; i < 5; i++) if (row[i] === '1') for (const s of [-1, 1]) h.box(sx + s * 1.1, ty - s * (-len / 2 + c * (1 + n * 6 + i + 0.5)), 0.7, c * 0.94, z0 + c * (7 - j), c * 0.94, PINK); }));
  for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) h.ball(sx + s * 1.2, ty + (i / 8 - 0.5) * len, z0 + hi + 1.6, 0.7, 0.7, 0.7, LAMP);
  // the mast with four loudspeakers
  const mx = tx - tw * 0.62, my = ty + td * 0.68;
  h.rod([mx, my, R], [mx, my, R + 17], 0.8, 0.6, IRON, 6);
  for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + (k * Math.PI) / 2, cx = Math.cos(a), cy = Math.sin(a); h.rod([mx + cx, my + cy, R + 14.6], [mx + cx * 5.4, my + cy * 5.4, R + 15.4], 0.7, 2.5, STEEL, 9); }
  // a searchlight towards the enemy, the lookout under a tarpaulin, ammunition
  const lx = tx + tw * 0.68, ly = ty - td * 0.62;
  h.rod([lx, ly, R], [lx, ly, R + 4], 1.6, 1, IRON, 7); h.rod([lx - 1.6, ly, R + 5.2], [lx + 2.2, ly, R + 5.8], 2.2, 2.9, STEEL, 10); h.rod([lx + 2.2, ly, R + 5.8], [lx + 2.6, ly, R + 5.9], 2.5, 2.5, LAMP, 10);
  const ux = tx + tw * 0.6, uy = ty + td * 0.5;
  for (const [a, b] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) h.limb([ux + a, uy + b, R], [ux + a, uy + b, R + (a > 0 ? 10 : 12)], 0.7, WOOD_D);
  h.hull([[ux - 6.4, uy - 6.4, R + 12], [ux - 6.4, uy + 6.4, R + 12], [ux + 6.4, uy - 6.4, R + 9.8], [ux + 6.4, uy + 6.4, R + 9.8], [ux - 1, uy, R + 13.4]], TARP);
  for (let i = 0; i < 3; i++) h.box(ux + 5, uy - 4.4 + i * 4.4, 3, 4.2, R, 2.4, i % 2 ? BAG : BAG_D);
  crate(tx - tw * 0.55, ty - td * 0.55, R, 6, 8); crate(tx - tw * 0.55, ty - td * 0.5, R + 4.2, 5, 6);
  // the flag: black with the gold crown, its edge in the team's colour
  const px = tx - tw + 1.5, py = ty - td + 1.5;
  h.limb([px, py, R], [px, py, R + 38], 0.9, GOLD); h.ball(px, py, R + 38.8, 1.2, 1.2, 1.2, GOLD);
  h.box(px, py + 9, 0.8, 17, R + 25, 11.5, BLACK); h.box(px, py + 9, 1, 17, R + 25, 1.3, team);
  for (const s of [-1, 1]) crown(px, py + 9, s, 0, R + 28.4, 1.2);
  h.flush(g, mat);
  return {};
}
