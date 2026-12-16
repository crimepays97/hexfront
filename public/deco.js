// deco.js - the decoration of the field as the simulation sees it (palms, barrels, tents ...). Pure data, no three.js, so sim.js may use it.
// A list of { kind, x, y, r, solid } in field units; the number in the list is the id of the piece (the picture and the simulation count
// the same way: city3d.js makes the list). Solid pieces (palms, trees, groves, wells, boulders, wrecks, tank traps) stand and are driven
// round by every vehicle; the rest is driven over and flattened by every vehicle except the motorbike (docs/packages/deko-kollision.md).

/** kind: [solid (1) or soft (0), radius of the piece in field units] */
export const KINDS = {
  palm: [1, 11], datePalm: [1, 11], grove: [1, 48], tree: [1, 16], yardPalm: [1, 11], well: [1, 24], stones: [1, 24], carWreck: [1, 30], hedgehog: [1, 20],
  bush: [0, 12], sandbags: [0, 18], crate: [0, 10], barrel: [0, 9], jar: [0, 9], cart: [0, 20], lantern: [0, 5], mudWall: [0, 40], camp: [0, 38],
  sacks: [0, 10], baskets: [0, 10], clothesLine: [0, 25], signPost: [0, 6], coop: [0, 18], hayStack: [0, 22], clayOven: [0, 18], trough: [0, 14],
  rugStand: [0, 14], firePit: [0, 12], plant: [0, 12], tyrePile: [0, 14], tarpShelter: [0, 35], brokenWall: [0, 24],
};
export const SOFT_CRUSH = 0.1; // a flattened piece keeps this share of its height (the picture)

const CELL = 240;
const key = (cx, cy) => cx * 4096 + cy;

/** A search grid over the list: solid pieces and soft pieces apart. Built once per town. */
export function makeDecoIndex(list) {
  const solid = new Map(), soft = new Map();
  list.forEach((d, id) => {
    const m = d.solid ? solid : soft, cx = Math.floor(d.x / CELL), cy = Math.floor(d.y / CELL);
    const kk = key(cx, cy); let a = m.get(kk); if (!a) m.set(kk, a = []); a.push(id);
  });
  return { list, solid, soft };
}

/** Calls fn(id, piece) for every piece of the given grid (idx.solid or idx.soft) that may lie within `rad` of (x, y). */
export function decoNear(idx, grid, x, y, rad, fn) {
  const x0 = Math.floor((x - rad - 60) / CELL), x1 = Math.floor((x + rad + 60) / CELL), y0 = Math.floor((y - rad - 60) / CELL), y1 = Math.floor((y + rad + 60) / CELL);
  for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) { const a = grid.get(key(cx, cy)); if (a) for (const id of a) fn(id, idx.list[id]); }
}
