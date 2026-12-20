// model-shelter.js - the Cartel boss's hideout (unit 'bun', Bene 19.12.2026): the house he moves into becomes a fortified command post. Sandbag parapets and steel plates
// round the roof, a black-roofed hut with a gold stripe, an antenna mast with a dish, a black banner with a gold crown and a ring of lamps in the team colour.
// The unit stands on the roof (`u.rz` = the height of the house top). Units: field units, x forward, y sideways, z height.
import { collector } from './model-tank.js';

const BAG = '#a39373', BAG_D = '#8c7f61', STEEL = '#4a5257', STEEL_D = '#2e3438', BLACK = '#15171a', GOLD = '#d3a93e', CONC = '#b7b8b4', RED = '#9c1f18';

export function buildShelter({ g, mat, S, sh, pool = false }) {
  const h = collector(S);
  const R = 46;
  h.box(0, 0, R * 2 + 6, R * 2 + 6, 0, 1.4, CONC); // the roof deck it stands on
  // sandbag parapets on all four sides, two layers, with a gap at the front for the way in
  for (const side of [0, 1, 2, 3]) {
    const a = (side * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a);
    for (let layer = 0; layer < 2; layer++) {
      const n = side === 0 ? 3 : 7; // the front (side 0) has the opening
      for (let i = 0; i < n; i++) {
        const t = side === 0 ? (i < 2 ? -R + 4 + i * 11 : R - 15) : -R + 4 + i * 13.5, off = layer * 6.6;
        const lx = R - 4 - (layer ? 1.5 : 0), ly = t + (layer ? 5 : 0);
        h.box(c * lx - s * ly, s * lx + c * ly, side % 2 ? 6.4 : 11, side % 2 ? 11 : 6.4, 1.4 + layer * 4.2, 4.2, (i + layer) % 2 ? BAG : BAG_D);
        void off;
      }
    }
  }
  // steel plates leaning at the two rear corners
  for (const [x, y, r] of [[-R + 6, -R + 6, 0.8], [-R + 6, R - 6, -0.8]]) {
    h.limb([x, y, 1.4], [x + 12 * Math.cos(r), y + 12 * Math.sin(r), 17], 2.2, STEEL);
    h.limb([x, y, 1.4], [x - 12 * Math.cos(r), y - 12 * Math.sin(r), 17], 2.2, STEEL_D);
  }
  // the hut: black walls, a flat roof with a gold stripe and a small door
  h.box(-8, 0, 46, 38, 1.4, 17, BLACK);
  h.box(-8, 0, 50, 42, 18.4, 2.2, STEEL_D);
  h.box(-8, 0, 50, 6, 20.6, 0.8, GOLD);
  h.box(15.2, 0, 1.4, 11, 1.4, 12, STEEL);
  for (const y of [-12, 12]) h.box(14.9, y, 1, 7, 8, 5, '#2a3a46'); // slit windows
  // antenna mast with a dish and a red warning lamp
  h.limb([-24, -22, 20], [-24, -22, 74], 1.2, STEEL);
  h.box(-24, -22, 8, 0.8, 52, 20, STEEL_D);
  h.hull([[-24, -22, 60], [-20, -18, 66], [-20, -26, 66], [-28, -18, 66], [-28, -26, 66], [-24, -22, 70]], '#d9dcdc');
  h.box(-24, -22, 2.4, 2.4, 74, 2.4, RED);
  if (pool) { // the pool upgrade (Bene 20.12.2026, house-up.js): "A pool. Only for the flex." In the free front part of the deck: stone rim, blue water, ladder, two sun loungers, a gold parasol
    h.box(28, -20, 30, 26, 1.4, 2.6, '#e6dfcb');
    h.box(28, -20, 26, 22, 4, 0.6, '#27b4d8');
    for (const s of [-1, 1]) h.box(41.5, -20 + s * 3, 1, 1, 4, 7, '#cfd5d8'); // the ladder
    h.box(41.5, -20, 1, 7, 11, 1, '#cfd5d8');
    for (const y of [10, 19]) { h.box(28, y, 14, 6, 1.4, 2.4, '#f4f1e8'); h.box(21, y, 4, 6, 3.8, 3, '#f4f1e8'); } // the loungers with their backrests
    h.box(37, 15, 1, 1, 1.4, 22, '#9aa0a3'); // the parasol: pole and a gold square on top
    h.box(37, 15, 11, 11, 23.4, 1.4, GOLD);
  }
  // the banner: a black flag on a gold pole with a gold crown
  h.limb([8, 24, 20], [8, 24, 68], 1.1, GOLD);
  h.box(8, 36, 2, 24, 48, 18, BLACK);
  h.box(8, 36.2, 2.2, 14, 53, 2.2, GOLD);
  for (const y of [30, 36, 42]) h.box(8, y + 0.2, 2.2, 3.2, 55, 5, GOLD); // the crown's points
  h.flush(g, mat);
  return {};
}
