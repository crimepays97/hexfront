// model-depot.js - a house of La Familia turned into the smugglers' warehouse (Bene 23.12.2026): the wall towards the own base gets a roller
// door with a loading dock under a tin canopy, goods are stacked round it (crates of diamond shards, taped parcels, duffel bags, drums), and on
// the roof lies what has no room below. Drawn with the world kit like the house itself (kit units, a soldier is 35 tall); team colour only as
// the edge of the canopy and two lamps. Design by the AI.
import { mt, shade } from './world-kit.js';
import { M } from './world-mats.js';
import { topBox } from './house-up.js';
import { Q } from './sim.js';

const CRY = '#8fe3ff', CRY_D = '#3fa8d8'; // the diamond shards, as at the drug lab
const WOOD = '#8a6a3c', WOOD_D = '#5a4128', STEEL = '#6b7278', STEEL_D = '#2e3236', TIN = '#9aa0a2', RUST = '#9a5a34';
const PARCEL = '#ded6c2', TAPE = '#8a6b3e', BAG = '#3f4636', TARP = '#5c6448', DRUM = '#2f5f8a';

/** team: the side it belongs to (its gate looks towards that side's end); roof: false when an emplacement or the hideout stands up there. */
export function depot(k, c, team, col, storey = 58, roof = true) {
  const w = (2 * c.hw) / Q - 2, d = (2 * c.hh) / Q - 2, n = team ? 1 : -1, face = n * (w / 2);
  const len = Math.min(d - 6, 74), dw = Math.min(len * 0.62, 40);
  // p: a units out from the wall, t along it
  const box = (a, t, da, dt, z, h, c2, m) => { if (m !== undefined) mt(m); k.box(face + n * (a + da / 2), t, da, dt, z, h, c2); };
  const post = (a, t, r, z, h, c2, seg = 6) => k.cyl(face + n * a, t, r, z, h, c2, seg);

  // ---- the gate: frame, dark opening, the rolled-up door and a painted diamond over it
  box(0, 0, 1.8, dw, 7, 36, '#17120e', M.wood);
  for (const s of [-1, 1]) box(0, s * (dw / 2 + 1.5), 3, 3, 2, 44, STEEL_D, M.steel);
  box(0, 0, 4.5, dw + 8, 43, 7, STEEL, M.steel); // the drum of the roller door
  for (let i = 0; i < 5; i++) box(1.6, 0, 1, dw - 1, 42 - i * 3.2, 2.6, i % 2 ? TIN : shade(TIN, 0.82)); // the slats hanging down
  // ---- the dock: planks on beams, two steps down
  box(0, 0, 20, len, 0, 6, WOOD_D, M.wood);
  for (let t = -len / 2 + 3; t < len / 2; t += 6) box(0, t, 20.6, 5.2, 6, 1.2, t % 12 > 0 ? WOOD : shade(WOOD, 0.85));
  box(20, -len * 0.18, 6, dw, 0, 4, WOOD_D); box(26, -len * 0.18, 6, dw, 0, 2, WOOD_D);
  // ---- the tin canopy on two posts, its edge in the team's colour
  mt(M.steel);
  for (const s of [-1, 1]) post(27, s * (len / 2 - 2), 1.4, 0, 47, STEEL_D);
  const strips = Math.max(6, Math.round(len / 7));
  for (let i = 0; i < strips; i++) {
    const t = -len / 2 + (i + 0.5) * (len / strips), c2 = i % 3 === 1 ? RUST : i % 2 ? TIN : shade(TIN, 0.86), hw = len / strips / 2 - 0.1;
    for (let j = 0; j < 4; j++) box(j * 7.4, t, 7.8, hw * 2, 53 - j * 1.8, 1.4, c2);
  }
  box(29.4, 0, 1.4, len, 45, 3.2, col, M.cloth);
  // ---- the goods: crates, two of them open with the shards glowing in them
  const crate = (a, t, z, s, open) => {
    box(a, t, s, s, z, s * 0.8, WOOD, M.wood);
    for (const u of [-1, 1]) box(a - 0.3, t + u * (s / 2 - 0.8), s + 0.6, 1.4, z, s * 0.8, WOOD_D);
    if (!open) return box(a - 0.2, t, s + 0.4, s + 0.4, z + s * 0.8, 1, shade(WOOD, 1.12));
    mt(0);
    for (const [u, v, r, h] of [[0.28, -0.2, 1.7, 8], [0.62, 0.12, 2.2, 11], [0.46, 0.3, 1.4, 6], [0.72, -0.28, 1.5, 7], [0.3, 0.22, 1.2, 5]]) {
      k.frustum(face + n * (a + u * s), t + v * s, z + s * 0.8 - 2, r, r * 0.75, h * 0.62, CRY_D, 5);
      k.frustum(face + n * (a + u * s), t + v * s, z + s * 0.8 - 2 + h * 0.62, r * 0.75, 0, h * 0.45, CRY, 5);
    }
  };
  crate(4, len / 2 - 9, 7.2, 13); crate(5, len / 2 - 8, 17.6, 10); crate(4.5, len / 2 - 23, 7.2, 11, true);
  crate(32, -len / 2 + 2, 0, 13, true); crate(33, -len / 2 + 17, 0, 10);
  // taped parcels stacked on a pallet
  box(31, len / 2 - 8, 15, 19, 0, 2.4, WOOD_D, M.wood);
  for (let z = 0; z < 4; z++) for (let i = 0; i < 2 + (z < 2 ? 1 : 0); i++) for (let j = 0; j < (z < 3 ? 2 : 1); j++) {
    const t = len / 2 - 14 + i * 6.2 + (z % 2) * 1.5, a = 32 + j * 6.8;
    box(a, t, 6, 5.4, 2.4 + z * 3.6, 3.3, PARCEL, M.cloth); box(a - 0.1, t, 6.2, 1.2, 2.45 + z * 3.6, 3.35, TAPE);
  }
  // duffel bags and two drums
  mt(M.cloth);
  for (const [a, t, z] of [[6, -len / 2 + 7, 10], [13, -len / 2 + 9, 10], [9.5, -len / 2 + 8, 15], [25, 6, 2.6]]) { k.blob(face + n * a, t, z, 4.6, 6.6, 3.2, BAG, null, 0, false); box(a - 4.8, t, 9.6, 1.6, z + 2.4, 1, TAPE); }
  mt(M.steel);
  for (const t of [-len / 2 - 6, -len / 2 - 15]) if (Math.abs(t) < d / 2 + 6) { post(7, t, 4.6, 0, 15, DRUM, 9); post(7, t, 4.9, 4, 1, STEEL_D, 9); post(7, t, 4.9, 10.5, 1, STEEL_D, 9); }
  // a lamp on either side of the gate, in the team's colour
  mt(0);
  for (const s of [-1, 1]) { box(1, s * (dw / 2 + 5), 2.6, 2.6, 34, 4, col); box(0, s * (dw / 2 + 5), 4, 3.4, 38, 1.2, STEEL_D); }
  // ---- on the roof: a load under a tarpaulin, crates, a dish to hear who is coming
  if (!roof) return mt(0);
  const r = topBox(c), rx = (r.x - c.x) / Q, ry = (r.y - c.y) / Q, rz = 2 + c.fl * storey + 1.5, hw = r.hw / Q, hh = r.hh / Q;
  mt(M.cloth);
  k.blob(rx - n * hw * 0.35, ry - hh * 0.35, rz + 4, Math.min(16, hw * 0.45), Math.min(13, hh * 0.45), 9, TARP, null, 0, false);
  for (const u of [-0.55, 0.05]) k.box(rx - n * hw * 0.35 + u * 10, ry - hh * 0.35, 1.2, Math.min(27, hh * 0.92), rz + 6, 7.6, TAPE);
  mt(M.wood);
  for (const [u, v, s, z] of [[0.45, 0.45, 11, 0], [0.45, 0.45, 8, 8.8], [0.12, 0.5, 9, 0]]) { k.box(rx + n * hw * u, ry + hh * v, s, s, rz + z, s * 0.8, WOOD); k.box(rx + n * hw * u, ry + hh * v, s + 0.4, 1.2, rz + z, s * 0.8 + 0.2, WOOD_D); }
  mt(M.steel);
  const dx = rx + n * hw * 0.5, dy = ry - hh * 0.5;
  k.cyl(dx, dy, 1, rz, 11, STEEL_D); k.frustum(dx, dy, rz + 10, 2, 8, 4, TIN, 10, { dx: n * 2.5 }); k.cyl(dx + n * 2.5, dy, 0.6, rz + 13, 5, STEEL_D);
  mt(0);
}
