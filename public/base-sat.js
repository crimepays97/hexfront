// base-sat.js - finer detail around the satellite station (the radio telescope itself stays as it is, models3d.js site('sat')):
// the control hut gets a door, windows, an air conditioner and aerials; a generator with fuel drums, a cable duct to the
// pedestal, junction boxes at the feet, transport cases, two light masts, bollards and a small second dish.
// detailSat({ P, A }) - units of the old kit: the pad is 250 x 250, its top lies at z = 3.6; the hut stands at (70, 70).
import { PAL } from './model-parts.js';

const Z0 = 3.6;
const C = { WALL_D: '#ab9a70', CONC: '#a29b88', CONC_D: '#857f6e', GLASS: '#2f4b58', DARK: '#2b2e30', WHITE: '#e6e9ea', HAZ: '#c9a640', GEN: '#5d6a4a' };

export function detailSat({ P, A }) {
  const bx = P.box, bv = P.bev, tb = P.tube;
  // ---- control hut (56 x 66, walls z 4..34, roof slab to 38): door, windows with sills, air conditioner, roof kit
  const HX = 70, HY = 70, fx = HX - 28.4, fy = HY - 33.4; // the faces towards the telescope
  bv(fx, HY - 12, 1.2, 13, Z0 + 0.4, 23, C.DARK, 0.3); bx(fx - 0.5, HY - 12, 0.6, 15, Z0 + 23.4, 1.6, C.WALL_D); bx(fx - 0.8, HY - 7.6, 0.8, 1.2, Z0 + 11, 2.4, PAL.STEEL); // door, lintel, handle
  bx(fx - 3, HY - 12, 7, 17, Z0, 1.2, C.CONC); // door step
  for (const y of [HY + 8, HY + 22]) { bx(fx, y, 1, 9, Z0 + 13, 9, C.GLASS); bx(fx - 0.5, y, 1.4, 10.4, Z0 + 11.8, 1.2, C.WALL_D); bx(fx - 0.3, y, 1.2, 0.6, Z0 + 13, 9, C.WALL_D); }
  for (const x of [HX - 12, HX + 10]) { bx(x, fy, 11, 1, Z0 + 13, 9, C.GLASS); bx(x, fy - 0.5, 12.4, 1.4, Z0 + 11.8, 1.2, C.WALL_D); }
  bv(HX - 2, fy - 3.4, 10, 6, Z0 + 2, 8, C.WHITE, 0.5); bx(HX - 2, fy - 6.6, 7, 0.5, Z0 + 3.4, 5.2, C.DARK); tb([HX - 2, fy - 2, Z0 + 10], [HX - 2, fy, Z0 + 14], 0.7, 0.7, PAL.STEEL, 6); // air conditioner with its pipe
  bv(HX + 12, HY + 14, 16, 12, 38, 6, C.WHITE, 0.6); for (let i = 0; i < 4; i++) bx(HX + 6.5 + i * 3.6, HY + 14, 1.6, 12.4, 39.4, 3.4, C.DARK); // roof fan unit with louvres
  tb([HX - 18, HY - 22, 38], [HX - 18, HY - 22, 72], 0.8, 0.5, PAL.STEEL, 6); for (const z of [52, 60, 68]) tb([HX - 24, HY - 22, z], [HX - 12, HY - 22, z], 0.4, 0.4, PAL.STEEL, 5); // roof aerial with three cross bars
  tb([HX - 18, HY + 18, 38], [HX - 18, HY + 18, 48], 0.9, 0.9, PAL.STEEL, 6); // the small second dish on the roof: a shallow faceted bowl turned to the sky
  P.at(HX - 18, HY + 18, 0.7, 48, () => { tb([0, 0, 0], [3, 0, 3.4], 1.2, 9.5, C.WHITE, 10); tb([3, 0, 3.4], [3.5, 0, 4], 9.5, 9.5, A, 10); tb([0, 0, 0], [7.5, 0, 8.6], 0.35, 0.35, PAL.STEEL, 5); bx(7.6, 0, 1.8, 1.8, 8, 1.8, C.DARK); });
  // ---- cable duct from the hut to the pedestal: concrete covers with a hazard edge, junction box at the column
  for (let i = 0; i < 7; i++) { const t = i / 6, x = 6 + (fx - 8) * t, y = 6 + (HY - 16) * t; P.at(x, y, Math.atan2(HY - 22, fx - 14), Z0, () => { bv(0, 0, 9.6, 8, 0, 1.1, i % 2 ? C.CONC : C.CONC_D, 0.3); bx(0, 3.6, 9.6, 0.8, 1.1, 0.15, C.HAZ); }); }
  bv(2, 16, 8, 6, Z0 + 4, 12, PAL.STEEL, 0.5); bx(2, 19.2, 5, 0.4, Z0 + 8, 6, C.DARK); tb([2, 16, Z0 + 16], [2, 12, Z0 + 30], 0.7, 0.7, C.DARK, 6);
  for (const [x, y] of [[-40, -40], [40, -40], [40, 40], [-40, 40]]) { bv(x + Math.sign(x) * 11, y, 5, 7, Z0 + 2.4, 6, PAL.STEEL, 0.4); for (const d of [-5.5, 5.5]) tb([x + d, y + d, Z0 + 6.4], [x + d, y + d, Z0 + 8.2], 1.3, 1.1, PAL.GUN, 6); } // junction box and anchor bolts at each foot
  // ---- generator on a skid with exhaust, fuel drums and a cable to the hut
  const GX = -72, GY = 78;
  bx(GX, GY, 34, 18, Z0, 1.6, C.CONC_D); bv(GX, GY, 28, 14, Z0 + 1.6, 15, C.GEN, 0.9); bx(GX, GY, 29, 14.6, Z0 + 16.6, 0.9, PAL.OLIVE_D);
  for (let i = 0; i < 5; i++) bx(GX - 8 + i * 2.6, GY - 7.2, 1.4, 0.5, Z0 + 5, 8, C.DARK); // cooling louvres
  bx(GX + 9, GY - 7.2, 6, 0.5, Z0 + 6, 6, C.DARK); bx(GX + 9, GY - 7.5, 1, 0.4, Z0 + 8, 1, C.HAZ); // control panel
  tb([GX + 10, GY + 3, Z0 + 17], [GX + 10, GY + 3, Z0 + 27], 1, 1, PAL.STEEL, 6); tb([GX + 10, GY + 3, Z0 + 27], [GX + 13, GY + 3, Z0 + 29.5], 1, 1.3, C.DARK, 6);
  for (const [x, y, col] of [[GX - 24, GY + 4, PAL.RUST], [GX - 24, GY - 5, PAL.OLIVE], [GX - 31, GY, PAL.OLIVE_D]]) { P.disc(x, y, Z0, 10, 3.6, col, 8); P.disc(x, y, Z0 + 3.2, 0.6, 3.8, C.DARK, 8); P.disc(x, y, Z0 + 6.6, 0.6, 3.8, C.DARK, 8); }
  for (let i = 0; i < 8; i++) { const t = i / 8, t1 = (i + 1) / 8, pt = (u) => [GX + 15 + (fx - 4 - GX - 15) * u, GY - 4 + Math.sin(u * 9) * 4, Z0 + 0.5]; tb(pt(t), pt(t1), 0.6, 0.6, C.DARK, 5); } // the cable lies in loose curves
  // ---- transport cases and a spare feed horn on the far side
  bv(78, -62, 22, 12, Z0, 9, PAL.OLIVE, 0.7); bx(78, -62, 22.6, 12.6, Z0 + 6.4, 0.8, C.DARK); for (const d of [-7, 7]) bx(78 + d, -68.2, 2.4, 0.4, Z0 + 5.4, 2.6, PAL.STEEL);
  P.at(74, -46, 0.35, Z0, () => { bv(0, 0, 14, 10, 0, 7, PAL.OLIVE_L, 0.6); bx(0, 0, 14.6, 10.6, 5, 0.7, C.DARK); bv(1, 0, 10, 8, 7, 6, PAL.OLIVE_D, 0.6); });
  tb([94, -44, Z0], [94, -44, Z0 + 9], 4.4, 2, C.WHITE, 8); tb([94, -44, Z0 + 9], [94, -44, Z0 + 11], 2, 2, PAL.STEEL, 8);
  // ---- two light masts at the corners towards the field, bollards at the way in
  for (const y of [-104, 104]) { bx(-104, y, 6, 6, Z0, 2, C.CONC); tb([-104, y, Z0 + 2], [-104, y, Z0 + 62], 1.3, 0.8, PAL.STEEL, 6); P.at(-104, y, y > 0 ? -0.6 : 0.6, Z0 + 60, () => { bx(3, 0, 8, 1, 0, 1, PAL.STEEL); for (const d of [-3.4, 3.4]) { bv(5, d, 3, 5.6, -1.6, 4.4, C.DARK, 0.5); bx(6.6, d, 0.3, 4.4, -0.9, 3, '#fff3c4'); } }); }
  for (const y of [-22, 22]) { P.disc(112, y, Z0, 8, 1.6, C.HAZ, 6); P.disc(112, y, Z0 + 5.5, 1.2, 1.7, C.DARK, 6); }
}
