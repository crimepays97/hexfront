// model-shelter.js - the Cartel boss's hideout (unit 'bun', Bene 19.12.2026): the house he moves into gets his roof residence. Since V654 (Bene 23.12.2026: "a more fitting
// model") it is a narco penthouse instead of a sandbag fort: a tiled terrace behind a white garden wall with a gate, a pastel casita with arches and a terracotta roof, palms in
// pots, a satellite dish, cameras, pallets of cash and gold, the black banner with the gold crown; the team colour is in the awning, the lamps and the cloth on the wall.
// The unit stands on the roof (`u.rz` = the height of the house top). Units: field units, x forward, y sideways, z height. Design by the AI.
import { collector } from './model-tank.js';
import { buildHideout } from './model-hideouts.js';

const TILE_A = '#c4754f', TILE_B = '#b0603f', WALL = '#f1e7d2', CAP = '#a84b32', PINK = '#eeb49a', TRIM = '#fbf3e2', ROOF = '#b5533a', ROOF_D = '#973f2b';
const DARK = '#241a16', GLASS = '#ffd58a', WOOD = '#6a4328', IRON = '#23272b', STEEL = '#cfd4d6', GOLD = '#dcae3c', BLACK = '#15171a', RED = '#c2271c';
const PALM = '#3f7d3b', PALM_L = '#5a9a45', TRUNK = '#8a6a45', CASH = '#6f9e5c', BAND = '#f2eedd', BAG = '#a39373', BAG_D = '#8c7f61';

/** look: the faction whose VIP lives here (vip.js); the Cartel boss and the old modes have none. */
export function buildShelter({ g, mat, S, sh, pool = false, look }) {
  if (look && buildHideout(look, { g, mat, S, sh, pool })) return {};
  const h = collector(S);
  const R = 46, F = 1.6; // half the deck, the top of its floor
  const team = sh?.C ?? GOLD;
  // the terrace: terracotta tiles on the roof
  for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) h.box(-42 + i * 14, -42 + j * 14, 13.6, 13.6, 0, F, (i + j) % 2 ? TILE_A : TILE_B);
  // the garden wall with its tiled coping; a gate in the middle of the front
  const wall = (x, y, L, W) => { h.box(x, y, L, W, F, 7, WALL); h.box(x, y, L + 1.2, W + 1.2, F + 7, 1.5, CAP); };
  wall(-R, 0, 4, R * 2);
  wall(0, -R, R * 2, 4);
  wall(0, R, R * 2, 4);
  for (const s of [-1, 1]) wall(R, s * 29, 4, 34);
  for (const [x, y] of [[-R, -R], [-R, R], [R, -R], [R, R], [R, -11], [R, 11]]) { h.box(x, y, 6.4, 6.4, F, 11, WALL); h.box(x, y, 7.6, 7.6, F + 11, 1.6, CAP); h.ball(x, y, F + 14.4, 2.1, 2.1, 2.1, GOLD); }
  // the iron gate, its two wings standing open inwards
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++) h.box(R - 2.4 - k * 2.2, s * (10 - k * 0.7), 0.7, 0.7, F, 8.6 + k * 0.5, IRON);
    h.limb([R - 1.5, s * 10.2, F + 7.4], [R - 10, s * 7.6, F + 8.4], 0.8, IRON);
  }
  // team cloth over the front wall, left and right of the gate
  for (const s of [-1, 1]) h.box(R + 2.3, s * 27, 0.7, 13, F + 0.4, 6, team);

  // the casita at the back: pastel walls, three arches, a door and lit windows
  const CX = -26, CW = 30, CY = 56, Z0 = F, Z1 = F + 17;
  h.box(CX - 3, 0, CW - 8, CY, Z0, 17, PINK);
  h.box(CX - 3, 0, CW - 7, CY + 1, Z1 - 1.6, 1.6, TRIM);
  const front = CX - 3 + (CW - 8) / 2; // the wall behind the arcade
  h.box(front + 0.3, 0, 0.6, 9, Z0, 11.5, WOOD);
  h.box(front + 0.7, 2.6, 0.4, 0.9, Z0 + 5.4, 0.9, GOLD);
  for (const y of [-19, 19]) { h.box(front + 0.2, y, 0.6, 11, Z0 + 4, 8, TRIM); h.box(front + 0.6, y, 0.5, 8.6, Z0 + 5, 6, GLASS); h.box(front + 0.9, y, 0.4, 0.7, Z0 + 5, 6, WOOD); h.box(front + 0.9, y, 0.4, 8.6, Z0 + 8, 0.7, WOOD); }
  const porch = CX + CW / 2; // the arcade in front of it
  h.box((front + porch) / 2, 0, porch - front, CY - 2, Z0, 0.7, TRIM);
  for (const y of [-27, -9, 9, 27]) { h.rod([porch - 1.6, y, Z0], [porch - 1.6, y, Z0 + 11], 1.6, 1.4, TRIM, 8); h.box(porch - 1.6, y, 4, 4, Z0 + 11, 1.2, TRIM); }
  for (const y of [-18, 0, 18]) { // the round arches between the columns
    for (let k = 0; k < 7; k++) { const a = (Math.PI * (k + 0.5)) / 7, yy = y - Math.cos(a) * 8, zz = Z0 + 12 + Math.sin(a) * 4; h.box(porch - 1.6, yy, 3, 2.8, zz, Z1 - zz, PINK); }
  }
  h.box(porch - 1.6, 0, 3.6, CY, Z1 - 0.4, 1.6, TRIM);
  // the hipped roof of terracotta tiles with its ridge
  const ex0 = CX - CW / 2 - 2.5, ex1 = porch + 2.5, ey = CY / 2 + 3, rz = Z1 + 11.5;
  h.hull([[ex0, -ey, Z1 + 1.2], [ex0, ey, Z1 + 1.2], [ex1, -ey, Z1 + 1.2], [ex1, ey, Z1 + 1.2], [CX, -ey + 13, rz], [CX, ey - 13, rz]], ROOF);
  h.limb([CX, -ey + 13, rz], [CX, ey - 13, rz], 2.4, ROOF_D);
  for (const s of [-1, 1]) for (const x of [ex0, ex1]) h.limb([x, s * ey, Z1 + 1.4], [CX, s * (ey - 13), rz], 1.8, ROOF_D);
  for (let y = -ey + 14; y <= ey - 14; y += 5) for (const x of [ex0, ex1]) h.limb([x, y, Z1 + 1.6], [CX, y, rz + 0.2], 0.8, ROOF_D);
  // the striped awning over the door, in the team colour
  for (let k = 0; k < 6; k++) { const y = -7.5 + k * 3, col = k % 2 ? TRIM : team; h.hull([[porch - 0.4, y - 1.5, Z0 + 14.6], [porch - 0.4, y + 1.5, Z0 + 14.6], [porch + 7, y - 1.5, Z0 + 11], [porch + 7, y + 1.5, Z0 + 11], [porch - 0.4, y - 1.5, Z0 + 15.4], [porch - 0.4, y + 1.5, Z0 + 15.4]], col); }
  // satellite dish and antenna on the roof
  h.limb([CX - 4, -18, Z1 + 6], [CX - 4, -18, Z1 + 13], 1.2, IRON);
  h.hull([[CX - 4, -18, Z1 + 12], [CX + 1, -23, Z1 + 17], [CX + 1, -13, Z1 + 17], [CX - 8, -23, Z1 + 20], [CX - 8, -13, Z1 + 20], [CX - 3.5, -18, Z1 + 23]], STEEL);
  h.limb([CX - 3.5, -18, Z1 + 16.5], [CX + 3, -18, Z1 + 21], 0.5, IRON);
  h.limb([CX - 2, 21, Z1 + 6], [CX - 2, 21, Z1 + 34], 0.8, IRON);
  h.box(CX - 2, 21, 2.2, 2.2, Z1 + 34, 2.2, RED);
  // cameras on the front corners, lamps in the team colour on the wall
  for (const s of [-1, 1]) { h.box(R - 1, s * (R - 1), 1, 1, F + 16, 5, IRON); h.box(R + 1, s * (R - 2), 4.4, 2.6, F + 20, 2.6, IRON); h.box(R + 3.4, s * (R - 2), 0.8, 1.6, F + 20.5, 1.6, RED); }
  for (const s of [-1, 1]) for (const x of [-22, 0, 22]) { h.box(x, s * R, 1.6, 1.6, F + 8.5, 2.6, IRON); h.ball(x, s * R, F + 12.2, 1.3, 1.3, 1.3, team); }
  // two palms in big pots by the gate
  for (const s of [-1, 1]) {
    const px = 33, py = s * 35;
    h.rod([px, py, F], [px, py, F + 7], 3.6, 5, CAP, 9);
    h.rod([px, py, F + 7], [px + 0.8, py - s * 1.2, F + 18], 1.7, 1.4, TRUNK, 7);
    h.rod([px + 0.8, py - s * 1.2, F + 18], [px + 2.4, py - s * 2.6, F + 28], 1.4, 1.1, TRUNK, 7);
    const tx = px + 2.4, ty = py - s * 2.6, tz = F + 28;
    for (let k = 0; k < 7; k++) {
      const a = (k * Math.PI * 2) / 7 + s * 0.4, c = Math.cos(a), sn = Math.sin(a), col = k % 2 ? PALM : PALM_L;
      h.hull([[tx, ty, tz], [tx + c * 7 - sn * 2.6, ty + sn * 7 + c * 2.6, tz + 3], [tx + c * 7 + sn * 2.6, ty + sn * 7 - c * 2.6, tz + 3], [tx + c * 14, ty + sn * 14, tz - 3.5], [tx + c * 7, ty + sn * 7, tz + 4]], col);
    }
    h.ball(tx, ty, tz + 0.6, 1.8, 1.8, 1.8, TRUNK);
  }
  // the takings: two pallets of bundled notes, a stack of gold bars, two bags
  for (const [x, y, n] of [[0, 31, 3], [11, 33, 2]]) {
    h.box(x, y, 9.6, 10.6, F, 1.4, WOOD);
    for (let k = 0; k < n; k++) for (const dx of [-2.3, 2.3]) { h.box(x + dx, y, 4.2, 9.4, F + 1.4 + k * 2.7, 2.5, CASH); h.box(x + dx, y, 4.4, 2.2, F + 1.5 + k * 2.7, 2.5, BAND); }
  }
  for (const [dx, dz] of [[0, 0], [3.4, 0], [6.8, 0], [1.7, 1.8], [5.1, 1.8], [3.4, 3.6]]) h.box(-3 + dx, 40, 3, 6, F + dz, 1.7, GOLD);
  h.ball(19, 36, F + 2.6, 5, 3, 2.8, '#3d4432');
  h.ball(21, 29, F + 2.3, 3, 4.6, 2.5, '#2f2a25');
  // a short row of sandbags as cover by the gate: he is still expecting visitors
  for (let k = 0; k < 3; k++) h.box(36, 17 + k * 6.4, 5, 6, F, 3.2, k % 2 ? BAG : BAG_D);
  for (let k = 0; k < 2; k++) h.box(36, 20.2 + k * 6.4, 5, 6, F + 3.2, 3.2, k % 2 ? BAG_D : BAG);
  if (pool) { // the pool upgrade (Bene 20.12.2026, house-up.js): "A pool. Only for the flex." Stone rim, blue water, ladder, two sun loungers, a gold parasol
    h.box(14, -24, 32, 28, F, 2.6, TRIM);
    h.box(14, -24, 27, 23, F + 2.6, 0.6, '#27b4d8');
    h.box(9, -29, 8, 1.2, F + 3.25, 0.2, '#9be7f2');
    for (const s of [-1, 1]) h.box(28.5, -24 + s * 3, 1, 1, F + 2, 6.5, STEEL);
    h.box(28.5, -24, 1, 7, F + 8.4, 1, STEEL);
    for (const y of [0, 10]) { h.box(12, y, 14, 6, F, 2.4, TRIM); h.box(5.4, y, 4, 6, F + 2.4, 3, TRIM); h.box(14, y, 7, 4.6, F + 2.4, 0.5, team); }
    h.box(22, 5, 1, 1, F, 19, STEEL);
    h.hull([[15, -2, F + 19], [29, -2, F + 19], [15, 12, F + 19], [29, 12, F + 19], [22, 5, F + 23]], GOLD);
  } else { // without it: a table with two chairs on a rug
    h.box(16, -22, 28, 24, F, 0.4, '#7c2d3a');
    h.box(16, -22, 22, 18, F + 0.4, 0.3, GOLD);
    h.box(16, -22, 20, 16, F + 0.7, 0.3, '#7c2d3a');
    h.rod([16, -22, F], [16, -22, F + 6], 1, 1, IRON, 6);
    h.rod([16, -22, F + 6], [16, -22, F + 7], 6.4, 6.4, TRIM, 14);
    h.rod([18, -20, F + 7], [18, -20, F + 11], 1, 0.6, '#2f5b36', 7);
    h.box(13.6, -23.4, 2, 2, F + 7, 1.8, GOLD);
    for (const s of [-1, 1]) { h.box(16, -22 + s * 10.5, 6, 6, F, 4, WOOD); h.box(16, -22 + s * 13.2, 6, 1.2, F + 4, 6, WOOD); }
  }
  // the banner: a black flag with a gold crown on a gold pole, at the back corner
  const bx = -R + 1, by = R - 1;
  h.limb([bx, by, F], [bx, by, F + 58], 1.3, GOLD);
  h.ball(bx, by, F + 59.6, 1.8, 1.8, 1.8, GOLD);
  h.box(bx, by - 13.5, 1.4, 25, F + 39, 17, BLACK);
  h.box(bx, by - 13.5, 1.8, 25, F + 39, 1.6, team);
  h.box(bx, by - 13.5, 2.2, 13, F + 43.4, 2.6, GOLD);
  for (const [dy, tall] of [[-5.2, 6], [0, 7.6], [5.2, 6]]) {
    h.hull([[bx - 1.1, by - 13.5 + dy - 2, F + 46], [bx + 1.1, by - 13.5 + dy - 2, F + 46], [bx - 1.1, by - 13.5 + dy + 2, F + 46], [bx + 1.1, by - 13.5 + dy + 2, F + 46], [bx - 1.1, by - 13.5 + dy, F + 46 + tall], [bx + 1.1, by - 13.5 + dy, F + 46 + tall]], GOLD);
  }
  h.flush(g, mat);
  return {};
}
