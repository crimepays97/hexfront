// ost/plan.js - the quarter of the style probe "Ost" as plain data: which building stands where (metres, x east, z south, turn about the vertical axis).
// The style probe (district.js) builds its picture from this list and the map Vostokgorod (maps/vostokgorod.js) its houses, so both are the same town.
// No three.js and no DOM in here: the rules read it too.
const Q = Math.PI / 2;
/** The square of ground that is painted, metres each way (ost/ground.js), and with it the length of the roads. */
export const TOWN = 860;

// ---- the river (Bene 30.12.2026): it runs from north to south through the middle of the town, three bridges cross it ----
/** Half widths in metres from the middle of the river: `water` where the banks go under, `bank` the edge the ground ends at; `y`: how low the water lies. */
export const RIVER = { water: 32, bank: 40, y: -4.2 };
/** The bend: [z, x] of the middle of the river, eased from one to the next. */
export const BEND = [[-430, -12], [-150, 7], [40, -5], [130, 0], [430, 20]];
export function riverX(z) {
  if (z <= BEND[0][0]) return BEND[0][1];
  for (let i = 1; i < BEND.length; i++) if (z < BEND[i][0]) { const [z0, x0] = BEND[i - 1], [z1, x1] = BEND[i], t = (z - z0) / (z1 - z0); return x0 + (x1 - x0) * t * t * (3 - 2 * t); }
  return BEND[BEND.length - 1][1];
}
/** The bridges, west to east: z of the middle, half width of the deck. The back road, the steel bridge in the middle of the town, the avenue. */
export const BRIDGES = [{ z: -150, hw: 6.5, kind: 'beam' }, { z: 40, hw: 6, kind: 'steel' }, { z: 130, hw: 13.4, kind: 'stone' }];
/** Is a place in the river (or less than m metres from the edge of its bank)? The bridges count as land unless `all`. */
export const inRiver = (x, z, m = 0, all = false) => Math.abs(x - riverX(z)) < RIVER.bank + m && (all || !BRIDGES.some((b) => Math.abs(z - b.z) < b.hw));

/** [kind, x, z, turn, options] - `far`: stood in the haze of the style probe, drawn there without its small parts. */
export const PLAN = [
  // ---- west bank ---- along the avenue, balconies to the street
  ['k5', -201, 100, 0, { seed: 11, sections: 4, look: 'panel' }],
  ['k5', -125, 100, 0, { seed: 12, sections: 4, look: 'brick', mural: true }],
  // second row and the houses across
  ['k5', -193, 24, 0, { seed: 15, sections: 3, look: 'brick', roof: 'pitch' }],
  ['k5', -117, 20, 0, { seed: 16, sections: 4, look: 'panel' }],
  ['k5', -229, -62, Q, { seed: 17, sections: 4, look: 'plaster' }],
  ['k5', -111, -52, 0, { seed: 18, sections: 3, look: 'panel' }],
  ['tower', -193, -74, 0, { seed: 19 }],
  ['tower', -121, -124, Q, { seed: 20 }],
  // behind the garages
  ['k5', -140, -252, 2 * Q, { seed: 40, sections: 4, look: 'plaster' }],
  ['k5', -212, -252, 2 * Q, { seed: 41, sections: 4, look: 'panel' }],
  // ---- east bank ---- along the avenue
  ['p9', 107, 98, 0, { seed: 13, sections: 5 }],
  ['old', 181, 102, 0, { seed: 14, len: 28 }],
  ['p9', 195, -66, -Q, { seed: 21, sections: 4 }],
  // far side of the avenue
  ['old', 125, 162, 2 * Q, { seed: 22, len: 35 }],
  ['old', 179, 162, 2 * Q, { seed: 23, len: 24.5 }],
  ['k5', 149, 208, 2 * Q, { seed: 24, sections: 4, look: 'brick', roof: 'pitch' }],
  ['k5', 118, 254, 0, { seed: 38, sections: 4, look: 'panel' }],
  ['k5', 186, 254, 0, { seed: 39, sections: 3, look: 'plaster' }],
  // ---- the edge of the quarter ----
  ['p9', -331, 60, Q, { seed: 31, sections: 5, far: 1 }],
  ['p9', -309, 266, 0, { seed: 32, sections: 6, far: 1 }],
  ['p9', -317, -170, 0, { seed: 35, sections: 4, far: 1 }],
  ['k5', -333, 190, 0, { seed: 36, sections: 4, look: 'plaster', far: 1 }],
  ['tower', 291, 70, 0, { seed: 33, far: 1 }],
  ['k5', 287, -40, Q, { seed: 34, sections: 4, far: 1 }],
  ['tower', 279, 230, 0, { seed: 37, far: 1 }],
  ['p9', 296, -178, Q, { seed: 42, sections: 4, far: 1 }],
  // ---- hospital, factory, school, shop, heat, garages, power ----
  ['hospital', -128, 280, 2 * Q, { seed: 91 }],
  ['factory', 118, -284, 0, { seed: 95 }],
  ['school', 113, -56, 0, { seed: 41 }],
  ['shop', -159, 190, 2 * Q, { seed: 51 }],
  ['boiler', 125, -196, 0, { seed: 61 }],
  ['garage', -151, -172, 0, { seed: 71, n: 16 }],
  ['garage', -151, -196, 2 * Q, { seed: 72, n: 16 }],
  ['garage', -151, -205, 0, { seed: 73, n: 14 }],
  ['garage', -76, -184, Q, { seed: 74, n: 9 }],
  ['sub', -80, 54, 0, { seed: 81 }],
  ['sub', 151, -128, Q, { seed: 82 }],
].map(([kind, x, z, turn, o]) => ({ kind, x, z, turn, o }));

/** Storeys of a kind, for the rules (height of the roof, strength of the walls). */
/** How high the roof of each kind lies, in metres (plinth, storeys and parapet as build.js draws them; the pitched roof of the old houses to its ridge): the flag of the holder stands there. */
export const ROOF = { k5: 15.8, p9: 27.8, tower: 48, old: 10, school: 12.2, shop: 6.5, boiler: 10.3, garage: 3.1, sub: 5.4, hospital: 19, factory: 13.4 };
export const STOREYS = { k5: 5, p9: 9, tower: 16, old: 2, school: 3, shop: 1, boiler: 2, garage: 1, sub: 1, hospital: 5, factory: 2 };
/** Length and depth of a building in metres, before its turn (the same numbers build.js draws). */
export function sizeOf(p) {
  const o = p.o;
  return { k5: [(o.sections ?? 4) * 15.6, 12], p9: [(o.sections ?? 5) * 16.2, 12.5], tower: [24, 20], old: [o.len ?? 28, 11], shop: [44, 26], school: [56, 13], boiler: [24, 14], garage: [(o.n ?? 12) * 3.6, 6.2], sub: [7, 5.5], hospital: [78, 15], factory: [72, 34] }[p.kind];
}
/** The parts of a building that stand on the ground, each [x, z, w, d] in metres from its middle and before its turn. */
export const PARTS = { school: [[0, 0, 56, 13], [-21.5, -21.5, 13, 30], [21.5, -21.5, 13, 30], [44, -8, 18, 30], [31.5, -3, 7, 6]],
  hospital: [[0, 0, 78, 15], [0, -19, 16, 23], [-27, 15.5, 24, 16]], // the ward block, the wing with the operating theatres behind it, the reception with the ambulance ramp before it
  factory: [[0, 0, 72, 34], [43, 7, 14, 20]] }; // the hall, the offices // (the last: the passage to the gym, so the school is one building to take)
/** The ground plan of a building in the world: rectangles [x, z, w, d] in metres (turns are quarter turns, so they stay upright). */
export function footOf(p) {
  const [L, D] = sizeOf(p), c = Math.round(Math.cos(p.turn)), s = Math.round(Math.sin(p.turn));
  return (PARTS[p.kind] ?? [[0, 0, L, D]]).map(([lx, lz, w, d]) => [p.x + lx * c + lz * s, p.z - lx * s + lz * c, s ? d : w, s ? w : d]);
}

/** The radio masts to be taken (Bene 31.12.2026), [x, z] in metres, one before each end of the town by the avenue, mirrored (west, east). */
export const MASTS = [[-350, 114], [350, 114]];
