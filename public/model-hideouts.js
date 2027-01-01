// model-hideouts.js - the hideouts of the other VIPs (unit 'bun' with a look, vip.js, Bene 01.01.2027): the same deck, size and rules as the Cartel boss's roof villa (model-shelter.js),
// another house on it. Terra Magnum: the bunker of the President. Krasny Vektor: the gilded penthouse of the Oil baron. Nunca Voltar: the camp of the Comandante.
// Field units, x forward, y sideways, z height; the pool (house-up.js) always lies at x 14, y -24, so that corner stays free. All designs by the AI.
import { collector } from './model-tank.js';

const R = 46, F = 1.6; // half the deck, the top of its floor
const IRON = '#23272b', STEEL = '#a9b0b2', GOLD = '#d9a93a', GOLD_D = '#a67c22', BLACK = '#15171a', WOOD = '#6a4a2c', WOOD_D = '#4c3520', GLOW = '#ffd58a', RED = '#c2271c';
const BAG = '#a39373', BAG_D = '#8c7f61';
const both = [-1, 1];
const pole = (h, x, y, z, top, r, c) => h.rod([x, y, z], [x, y, top], r, r * 0.8, c, 7);
/** A row of sandbags along x or y, n layers high. */
function bags(h, x0, y0, x1, y1, layers = 2) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(d / 7)), alongX = Math.abs(x1 - x0) > Math.abs(y1 - y0);
  for (let l = 0; l < layers; l++) for (let i = 0; i < n - (l % 2); i++) { const f = (i + 0.5 + (l % 2) * 0.5) / n, x = x0 + (x1 - x0) * f, y = y0 + (y1 - y0) * f; h.box(x, y, alongX ? 6.6 : 5, alongX ? 5 : 6.6, F + l * 3.1, 3, (i + l) % 2 ? BAG : BAG_D); }
}
/** A flag on a pole: cloth, two stripes of other colours over it. */
function flag(h, x, y, cloth, edge, mark, poleC = IRON) {
  pole(h, x, y, F, F + 58, 1.1, poleC); h.ball(x, y, F + 59, 1.7, 1.7, 1.7, poleC);
  const s = y > 0 ? -1 : 1; h.box(x, y + s * 13.5, 1.2, 25, F + 39, 17, cloth); h.box(x, y + s * 13.5, 1.6, 25, F + 39, 2, edge); h.box(x, y + s * 13.5, 1.8, 25, F + 46, 3.4, mark);
}
const crate = (h, x, y, z, L, W, H, c, b) => { h.box(x, y, L, W, z, H, c); for (const s of both) h.box(x + s * (L / 2 - 1), y, 1, W + 0.5, z, H + 0.3, b); };

// ---------------------------------------------------------------- the command post ----
function command(h, team, pool) {
  const PAD = '#8f8b78', PAD_D = '#7d796a', WALL = '#a89a72', WALL_D = '#85794f', TENT = '#9a8c62', NET = '#6f6d45', NET_L = '#8b8657', SCREEN = '#7fd0d8', DISH = '#d8d4c2';
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) h.box(-34.5 + i * 23, -34.5 + j * 23, 22.4, 22.4, 0, F, (i + j) % 2 ? PAD : PAD_D);
  // barriers of filled wire baskets round the deck, open in the middle of the front
  const basket = (x, y, L, W) => { h.box(x, y, L, W, F, 9, WALL_D); h.box(x, y, L + 0.8, W + 0.8, F + 2.6, 0.5, IRON); h.box(x, y, L + 0.8, W + 0.8, F + 6.2, 0.5, IRON); h.box(x, y, L - 1, W - 1, F + 9, 0.8, '#b9a878'); };
  for (let i = 0; i < 6; i++) { const t = -38.5 + i * 15.4; basket(-R + 2, t, 6, 14.6); for (const s of both) basket(t, s * (R - 2), 14.6, 6); if (Math.abs(t) > 10) basket(R - 2, t, 6, 14.6); }
  for (const s of both) { h.box(R + 1.6, s * 30.8, 0.7, 12, F + 2, 5.6, team); h.box(R - 2, s * 11.5, 3, 3, F, 15, IRON); h.ball(R - 2, s * 11.5, F + 16.4, 1.8, 1.8, 1.8, team); }
  // the container: the staff works inside; windows with the light of the screens, a door, air conditioning
  h.box(-26, 10, 24, 48, F, 20, WALL); for (let k = 0; k < 9; k++) h.box(-13.7, -11.5 + k * 5.4, 0.8, 1.2, F + 1, 18, WALL_D);
  h.box(-26, 10, 25, 49, F + 20, 1.4, WALL_D); h.box(-13.4, -6, 1, 8, F, 14, '#5d573c'); h.box(-12.7, -3.4, 0.5, 1, F + 6.6, 1, STEEL);
  for (const y of [8, 22]) { h.box(-13.3, y, 1, 10, F + 8, 7, IRON); h.box(-12.7, y, 0.6, 8.4, F + 8.9, 5.2, SCREEN); }
  h.box(-32, 20, 8, 10, F + 21.4, 5, STEEL); h.box(-27.8, 20, 0.5, 7.6, F + 22.2, 3.4, IRON);
  // the big dish and the radio mast with guy wires
  pole(h, -24, 2, F + 21, F + 31, 1.6, IRON);
  for (let k = 0; k < 10; k++) { const a = (k * Math.PI) / 5, b = ((k + 1) * Math.PI) / 5, p = (t, r, d) => [-22 + d, 2 + Math.cos(t) * r, F + 38 + Math.sin(t) * r + d * 0.6]; h.hull([p(a, 2, -1), p(b, 2, -1), p(a, 11, 4), p(b, 11, 4), p(a, 11, 3.2), p(b, 11, 3.2), p(a, 2, -2.2), p(b, 2, -2.2)], DISH); }
  h.limb([-23, 2, F + 38], [-13, 2, F + 44], 0.7, IRON); h.ball(-13, 2, F + 44, 1.3, 1.3, 1.3, RED);
  for (const [dx, dy] of [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]]) h.limb([-38 + dx, -36 + dy, F], [-38 + dx * 0.4, -36 + dy * 0.4, F + 62], 0.8, STEEL);
  for (let z = 6; z < 60; z += 7) { const k = 2.4 * (1 - 0.6 * z / 62); for (const s of both) { h.limb([-38 - k, -36 + s * k, F + z], [-38 + k, -36 + s * k, F + z + 5], 0.5, STEEL); h.limb([-38 + s * k, -36 - k, F + z], [-38 + s * k, -36 + k, F + z + 5], 0.5, STEEL); } }
  h.ball(-38, -36, F + 63, 1.6, 1.6, 1.6, RED); for (const z of [44, 52]) h.box(-35, -36, 1.4, 6, F + z, 8, DISH);
  h.limb([-38, -36, F + 50], [-14, -42, F + 10], 0.3, IRON); h.limb([-38, -36, F + 50], [-43, -6, F + 10], 0.3, IRON);
  // the map table under the camouflage net
  for (const [x, y] of [[2, 8], [30, 8], [2, 38], [30, 38]]) pole(h, x, y, F, F + 19, 0.9, IRON);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const X = (k) => 0 + k * 8, Y = (k) => 6 + k * 8.5, Z = (a, c) => F + 19 + (a % 4 && c % 4 ? 4 - ((a + c) % 2) * 1.6 : 0); h.hull([[X(i), Y(j), Z(i, j)], [X(i + 1), Y(j), Z(i + 1, j)], [X(i), Y(j + 1), Z(i, j + 1)], [X(i + 1), Y(j + 1), Z(i + 1, j + 1)], [X(i) + 4, Y(j) + 4, Z(i, j) + 1]], (i * 3 + j) % 3 ? NET : NET_L); }
  h.box(16, 23, 15, 21, F + 6, 1.2, WOOD); for (const s of both) for (const q of both) h.box(16 + s * 6, 23 + q * 9, 1.2, 1.2, F, 6, WOOD_D);
  h.box(16, 23, 13, 19, F + 7.2, 0.3, '#d9d2b0'); h.box(13, 19, 4, 5, F + 7.5, 0.3, '#7d9a62'); h.box(18, 27, 3, 6, F + 7.5, 0.3, '#6f9ab0'); for (const [x, y, c] of [[12, 27, team], [19, 20, RED], [15, 30, team]]) h.rod([x, y, F + 7.5], [x, y, F + 10], 0.7, 0.2, c, 6);
  crate(h, 34, 38, F, 9, 7, 5, '#5b5f3c', WOOD_D); crate(h, 35, 36, F + 5, 8, 6, 4, '#6a6d45', WOOD_D);
  h.rod([-4, 38, F], [-4, 38, F + 8], 2.8, 2.8, '#5b5f3c', 12); h.rod([-4, 32, F], [-4, 32, F + 8], 2.8, 2.8, TENT, 12);
  if (!pool) { bags(h, 2, -14, 26, -14); bags(h, 2, -36, 26, -36); for (const s of both) { h.box(14, -25 + s * 5, 7, 6, F, 0.5, '#6a6a4a'); h.box(14, -25 + s * 5, 5, 4.6, F + 3.6, 0.8, TENT); h.box(11.2, -25 + s * 5, 0.8, 4.6, F + 4, 5, TENT); for (const q of both) h.limb([14 - 2, -25 + s * 5 + q * 2, F], [14 + 2, -25 + s * 5 + q * 2, F + 3.8], 0.5, IRON); } }
  flag(h, -R + 2, R - 3, WALL, team, '#3a3d2b', STEEL);
}

// ---------------------------------------------------------------- the penthouse ----
function penthouse(h, team, pool) {
  const MARBLE = '#e6e0d4', MARBLE_D = '#3a3436', WALL = '#6b1a22', WALL_L = '#8a2630', CREAM = '#efe4c8', GLASS = '#f2c878', CARPET = '#8a1620';
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) h.box(-38.5 + i * 15.4, -38.5 + j * 15.4, 15.2, 15.2, 0, F, (i + j) % 2 ? MARBLE : MARBLE_D);
  // the balustrade with gold balls, a red carpet through the gate
  const rail = (x, y, L, W) => { h.box(x, y, L, W, F, 1.4, MARBLE); h.box(x, y, L, W, F + 7, 1.6, MARBLE); const n = Math.round(Math.max(L, W) / 5); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n - 0.5; h.rod([x + (L > W ? t * L : 0), y + (W > L ? t * W : 0), F + 1.4], [x + (L > W ? t * L : 0), y + (W > L ? t * W : 0), F + 7], 1, 0.8, CREAM, 6); } };
  rail(-R, 0, 3, R * 2); rail(0, -R, R * 2, 3); rail(0, R, R * 2, 3); for (const s of both) rail(R, s * 29, 3, 34);
  for (const [x, y] of [[-R, -R], [-R, R], [R, -R], [R, R], [R, -11], [R, 11]]) { h.box(x, y, 6, 6, F, 11, MARBLE); h.box(x, y, 7, 7, F + 11, 1.2, GOLD); h.ball(x, y, F + 14.6, 2.6, 2.6, 2.6, GOLD); }
  h.box(18, 0, 56, 11, F, 0.4, CARPET); for (const s of both) { h.box(18, s * 5.8, 56, 0.8, F, 0.5, GOLD); h.box(R + 2, s * 29, 0.7, 14, F + 1, 6, team); }
  // the house: dark red walls, white corners, tall golden windows, a portico
  h.box(-27, 0, 26, 62, F, 22, WALL); h.box(-27, 0, 27.4, 63.4, F, 2.4, MARBLE); h.box(-27, 0, 28, 64, F + 20.6, 2.6, CREAM); h.box(-27, 0, 29, 65, F + 23.2, 0.9, GOLD);
  for (const y of [-31, -12, 12, 31]) { h.box(-13.8, y, 1.4, 3, F + 2, 19, CREAM); h.box(-13.4, y, 1.4, 3.8, F + 19, 1.4, GOLD); }
  for (const y of [-25.5, -18, 18, 25.5]) { h.box(-13.8, y, 0.8, 6, F + 4.4, 14, GOLD_D); h.box(-13.3, y, 0.6, 4.6, F + 5, 12.6, GLASS); h.box(-12.9, y, 0.5, 0.5, F + 5, 12.6, GOLD_D); h.box(-12.9, y, 0.5, 4.6, F + 11.6, 0.5, GOLD_D); }
  h.box(-13.6, 0, 0.8, 9, F, 15, WOOD_D); for (const s of both) { h.box(-13, s * 2.2, 0.6, 3.6, F + 1, 13, WALL_L); h.ball(-12.4, s * 0.7, F + 7, 0.6, 0.6, 0.6, GOLD); pole(h, -5, s * 8, F, F + 17, 1.5, MARBLE); h.box(-5, s * 8, 4, 4, F + 17, 1.4, GOLD); }
  h.hull([[-14, -11, F + 18.4], [-14, 11, F + 18.4], [-3, -11, F + 18.4], [-3, 11, F + 18.4], [-14, 0, F + 25], [-3, 0, F + 25]], CREAM); h.hull([[-2.9, -7, F + 19.4], [-2.9, 7, F + 19.4], [-2.4, -6.4, F + 19.4], [-2.4, 6.4, F + 19.4], [-2.9, 0, F + 23.4], [-2.4, 0, F + 23.2]], team);
  // three gilded onion domes
  const dome = (x, y, z, r, c) => { h.rod([x, y, z], [x, y, z + r * 0.9], r * 0.72, r * 0.72, CREAM, 12); h.rod([x, y, z + r * 0.9], [x, y, z + r * 1.1], r * 0.84, r * 0.84, GOLD, 12); let q = z + r * 1.1; for (const [a, b, d] of [[0.66, 1, 0.45], [1, 0.98, 0.4], [0.98, 0.62, 0.5], [0.62, 0.22, 0.5], [0.22, 0.07, 0.5]]) { h.rod([x, y, q], [x, y, q + r * d], r * a, r * b, c, 14); q += r * d; } h.ball(x, y, q + r * 0.12, r * 0.17, r * 0.17, r * 0.17, GOLD); };
  dome(-27, 0, F + 24, 12, GOLD); for (const s of both) dome(-27, s * 23, F + 24, 7, '#2f6b5a');
  // a small golden oil derrick, barrels, a samovar on its table
  for (const [dx, dy] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) h.limb([20 + dx, 33 + dy, F], [20 + dx * 0.2, 33 + dy * 0.2, F + 32], 1, GOLD);
  for (const z of [7, 14, 21]) { const k = 5 * (1 - 0.8 * z / 32); for (const s of both) { h.limb([20 - k, 33 + s * k, F + z], [20 + k, 33 + s * k, F + z], 0.7, GOLD_D); h.limb([20 + s * k, 33 - k, F + z], [20 + s * k, 33 + k, F + z], 0.7, GOLD_D); h.limb([20 - k, 33 + s * k, F + z], [20 + k * 0.8, 33 + s * k * 0.8, F + z + 7], 0.5, GOLD_D); } }
  h.box(20, 33, 4, 4, F + 32, 2, GOLD); h.rod([20, 33, F], [20, 33, F + 31], 0.6, 0.6, BLACK, 6); h.box(20, 33, 15, 15, F, 1, MARBLE_D);
  for (const [x, y, z, c] of [[35, 38, 0, BLACK], [35, 31, 0, '#7a1f26'], [29, 41, 0, BLACK], [35, 34.5, 8.6, GOLD]]) { h.rod([x, y, F + z], [x, y, F + z + 8.4], 3, 3, c, 12); for (const q of [2.6, 5.6]) h.rod([x, y, F + z + q], [x, y, F + z + q + 0.5], 3.25, 3.25, c, 12); }
  h.rod([2, 30, F], [2, 30, F + 6.4], 1.2, 1.2, WOOD_D, 8); h.rod([2, 30, F + 6.4], [2, 30, F + 7.2], 6, 6, MARBLE, 14); h.rod([2, 30, F + 7.2], [2, 30, F + 11.6], 1.6, 2.2, GOLD, 10); h.rod([2, 30, F + 11.6], [2, 30, F + 14.6], 1.4, 0.7, GOLD, 10); h.limb([4, 30, F + 9], [6, 30, F + 8.6], 0.5, GOLD_D);
  for (const s of both) { h.box(2, 30 + s * 10, 7, 6, F + 2, 2, CARPET); h.box(2, 30 + s * 13, 7, 1.4, F + 2, 9, CARPET); h.box(2, 30 + s * 13, 7.6, 1.8, F + 11, 1, GOLD); for (const q of both) h.box(2 + q * 2.8, 30 + s * 10, 0.9, 5.4, F, 2, GOLD); }
  if (!pool) { h.box(14, -24, 30, 26, F, 0.4, CARPET); h.box(14, -24, 26, 22, F + 0.4, 0.3, GOLD); h.box(14, -24, 24, 20, F + 0.7, 0.3, CARPET); h.hull([[9, -29, F + 1], [19, -31, F + 1], [20, -19, F + 1], [8, -20, F + 1], [13, -25, F + 3.4]], '#5a4330'); h.ball(21, -25, F + 3.4, 3, 2.6, 2.4, '#5a4330'); for (const s of both) h.ball(22, -25 + s * 2, F + 5.8, 0.9, 0.9, 0.9, '#3f2e20'); } // the bearskin on the rug
  flag(h, -R + 2, R - 2, '#7d1119', team, GOLD, GOLD);
}

// ---------------------------------------------------------------- the rebels' camp ----
function camp(h, team, pool) {
  const EARTH = '#8a7350', EARTH_D = '#776244', TARP = '#5c6340', TARP_L = '#727a50', BLUE = '#4d6f86', TIN = '#8d7a66', TIN_R = '#8a5033', GREEN = '#4f5a35', FIRE = '#ffb03a', LEAF = '#5b7a3a';
  for (let i = 0; i < 9; i++) h.box(-41 + i * 10.25, 0, 10, 92, 0, F, i % 2 ? WOOD : '#73522f'); h.box(-8, 6, 50, 60, F, 0.3, EARTH); h.box(10, 12, 24, 30, F + 0.1, 0.4, EARTH_D);
  // the barricade: bags, tin, doors, tyres; open at the front
  bags(h, -R + 2, -44, -R + 2, 44, 3); for (const s of both) { bags(h, -42, s * (R - 2), 42, s * (R - 2), 2); bags(h, R - 2, s * 12, R - 2, s * 44, 3); }
  for (let i = 0; i < 5; i++) h.hull([[-38 + i * 15, R + 0.6, F], [-26 + i * 15, R + 0.6, F], [-38 + i * 15, R + 1.8, F + 11 + (i % 2) * 3], [-26 + i * 15, R + 1.8, F + 12], [-38 + i * 15, R + 1.4, F], [-26 + i * 15, R + 1.4, F]], i % 2 ? TIN : TIN_R);
  for (const s of both) { for (let k = 0; k < 4; k++) { h.rod([R + 3, s * 15, F + k * 2.8], [R + 3, s * 15, F + k * 2.8 + 2.6], 4.6, 4.6, k === 3 ? '#8a3a24' : BLACK, 12); } h.hull([[R + 1.6, s * 22, F], [R + 1.6, s * 38, F], [R + 2.6, s * 23, F + 9], [R + 2.6, s * 36, F + 8], [R + 2.2, s * 22, F], [R + 2.2, s * 38, F]], team); }
  // the big tarpaulin over the quarters, patched, on crooked poles
  const px = [-40, -12], py = [-34, 0, 34]; for (const x of px) for (const y of py) pole(h, x, y, F, F + (x < -20 ? 19 : 15) + (y ? 0 : 5), 1, WOOD_D);
  for (let j = 0; j < 2; j++) { const y0 = py[j], y1 = py[j + 1], z = (x, y) => F + (x < -20 ? 19 : 15) + (y ? 0 : 5); h.hull([[-44, y0 - (j ? 0 : 3), z(-40, y0)], [-44, y1 + (j ? 3 : 0), z(-40, y1)], [-8, y0 - (j ? 0 : 3), z(-12, y0) - 1], [-8, y1 + (j ? 3 : 0), z(-12, y1) - 1], [-26, (y0 + y1) / 2, F + 17.6]], j ? TARP : TARP_L); }
  h.hull([[-24, 8, F + 21], [-12, 9, F + 19.4], [-23, 20, F + 19.6], [-13, 20, F + 17.8], [-18, 14, F + 20.6]], BLUE);
  for (const y of py) h.limb([-10, y, F + 15], [-3, y + (y ? Math.sign(y) * 3 : 0), F], 0.4, '#b9a67c');
  h.box(-38, 0, 3, 60, F, 12, TIN); for (let k = 0; k < 12; k++) h.box(-36.2, -27.5 + k * 5, 0.8, 1.4, F, 12, TIN_R); h.box(-35.6, 17, 0.5, 20, F + 2, 9, '#d8cfae'); h.box(-35.2, 15, 0.4, 7, F + 4, 4, '#8fae78'); h.box(-35.2, 22, 0.4, 5, F + 6, 3, '#7ea3b5'); for (const [y, z] of [[11, 8], [18, 4], [24, 5]]) h.box(-34.9, y, 0.5, 1, F + z, 1, RED); // the map on the wall
  // the radio: a table with the set, its aerial; hammock, crates, rifles
  h.box(-24, -18, 9, 15, F + 6, 1, WOOD); for (const s of both) for (const q of both) h.box(-24 + s * 3.6, -18 + q * 6, 1, 1, F, 6, WOOD_D);
  h.box(-25, -20, 5, 7, F + 7, 5, GREEN); h.box(-22.3, -20, 0.5, 5.6, F + 8, 3, GLOW); h.box(-24, -13.6, 3, 3, F + 7, 3.4, BLACK); h.limb([-26, -22.5, F + 12], [-28, -24, F + 44], 0.5, IRON);
  for (let k = 0; k < 6; k++) { const a = k / 6, b = (k + 1) / 6, p = (t) => [-14, 3 + t * 30, F + 12 - Math.sin(t * Math.PI) * 7]; h.hull([[p(a)[0] - 3 * Math.sin(a * 3.14) - 0.3, p(a)[1], p(a)[2] + 1], [p(a)[0] + 3 * Math.sin(a * 3.14) + 0.3, p(a)[1], p(a)[2] + 1], [p(b)[0] - 3 * Math.sin(b * 3.14) - 0.3, p(b)[1], p(b)[2] + 1], [p(b)[0] + 3 * Math.sin(b * 3.14) + 0.3, p(b)[1], p(b)[2] + 1], [p((a + b) / 2)[0], p((a + b) / 2)[1], p((a + b) / 2)[2] - 0.6]], k % 2 ? '#c9b78a' : RED); }
  crate(h, 30, 38, F, 12, 7, 5, GREEN, WOOD_D); crate(h, 29, 37, F + 5, 11, 6, 4.4, '#6a6d45', WOOD_D); crate(h, 18, 39, F, 8, 7, 6, WOOD, WOOD_D);
  for (let k = 0; k < 4; k++) { h.limb([4 + k * 2.4, 40, F], [4.6 + k * 2.4, 36.4, F + 13], 0.8, BLACK); h.limb([4 + k * 2.4, 40, F], [4.3 + k * 2.4, 38.6, F + 5], 1.3, WOOD); } h.box(8, 36.6, 12, 1, F + 9, 1, WOOD_D);
  // the fire with its pot, logs to sit on
  for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; h.ball(12 + Math.cos(a) * 5, 14 + Math.sin(a) * 5, F + 1, 1.5, 1.5, 1.2, k % 2 ? '#8d887c' : '#6f6b62'); }
  for (const [x, y, t] of [[12, 14, 7], [10.6, 15, 5], [13.4, 13, 5]]) h.rod([x, y, F], [x, y, F + t], 1.6, 0.1, FIRE, 6); for (let k = 0; k < 3; k++) { const a = k * 2.1; h.limb([12 + Math.cos(a) * 7, 14 + Math.sin(a) * 7, F], [12, 14, F + 15], 0.7, WOOD_D); } h.ball(12, 14, F + 9.4, 2.4, 2.4, 2, BLACK);
  h.rod([2, 8, F + 1.8], [2, 20, F + 1.8], 1.8, 1.8, WOOD, 8); h.rod([22, 9, F + 1.8], [22, 20, F + 1.8], 1.8, 1.8, WOOD_D, 8);
  // a line of little flags from the mast to the front, a bush or two
  for (let k = 0; k < 9; k++) { const t = (k + 0.5) / 9, x = -40 + 82 * t, y = -40 + 4 * t, z = F + 34 - 20 * t - Math.sin(t * Math.PI) * 5; h.hull([[x - 2, y, z], [x + 2, y, z], [x, y, z - 5], [x, y + 0.3, z - 2]], [team, '#e0c04a', RED, '#e8e0c8'][k % 4]); } pole(h, -40, -40, F, F + 35, 0.9, WOOD_D); pole(h, 42, -36, F, F + 15, 0.9, WOOD_D);
  for (const [x, y, r] of [[40, 38, 5], [-41, 40, 4], [40, -42, 4]]) { h.rod([x, y, F], [x, y, F + 5], 3, 3.6, TIN_R, 9); h.ball(x, y, F + 8, r, r, r * 0.9, LEAF); }
  if (!pool) { h.box(14, -24, 24, 20, F, 0.5, '#7a4a30'); h.box(14, -24, 20, 16, F + 0.5, 0.2, '#b8954f'); h.rod([14, -24, F + 0.6], [14, -24, F + 6], 4.6, 4.6, '#3f5266', 12); h.rod([14, -24, F + 6], [14, -24, F + 6.8], 5.4, 5.4, WOOD, 12); h.box(13, -25, 3, 2, F + 6.8, 0.4, '#e8e0c8'); h.rod([16, -22, F + 6.8], [16, -22, F + 10.6], 0.9, 0.5, '#3f6a4a', 7); for (const s of both) crate(h, 14, -24 + s * 9, F, 5, 5, 4.4, WOOD, WOOD_D); } // an oil drum for a table
  flag(h, -R + 2, R - 3, '#2c3a22', team, '#e0c04a', WOOD_D);
}

const LOOKS = { aegis: command, krasny: penthouse, freedom: camp };
/** The pool of these hideouts (house-up.js), in the place of the rug or the seats. */
function drawPool(h, team, TRIM = '#fbf3e2') {
  h.box(14, -24, 32, 28, F, 2.6, TRIM); h.box(14, -24, 27, 23, F + 2.6, 0.6, '#27b4d8'); h.box(9, -29, 8, 1.2, F + 3.25, 0.2, '#9be7f2');
  for (const s of both) h.box(28.5, -24 + s * 3, 1, 1, F + 2, 6.5, STEEL); h.box(28.5, -24, 1, 7, F + 8.4, 1, STEEL);
  h.box(12, -4, 14, 6, F, 2.4, TRIM); h.box(5.4, -4, 4, 6, F + 2.4, 3, TRIM); h.box(14, -4, 7, 4.6, F + 2.4, 0.5, team);
}
/** Draws the hideout of this faction, or returns false when it has none of its own (the Cartel's villa). */
export function buildHideout(look, { g, mat, S, sh, pool }) {
  const draw = LOOKS[look]; if (!draw) return false;
  const h = collector(S), team = sh?.C ?? GOLD;
  draw(h, team, pool); if (pool) drawPool(h, team);
  h.flush(g, mat);
  return true;
}
