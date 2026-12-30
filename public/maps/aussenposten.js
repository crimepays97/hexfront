// aussenposten.js - the map "Außenposten" of the Classic (docs/packages/karte-aussenposten-gross.md): a river with an island, four bridges, industry at the top and bottom of the middle, inner town,
// suburb, the bases at the ends. Pure data and rules, no DOM, no three, the same for every match. Only the west half is written down; the east half is the same turned by 180 degrees
// about the middle of the field, so both sides have exactly the same ground. All lengths come from UPM (a figure is 2 m).
import { CELL, keyOf, waterRects, plazaRect } from '../map-town.js';

/** Field units per metre. */
export const UPM = 34;
const m = (metres) => Math.round((metres * UPM) / CELL) * CELL; // metres -> field units on the grid of the map

export const W = 23000, H = 9000; // the field with its bulges; the ends are narrower (HALF_END)
const CX = W / 2, CY = H / 2;
const HALF_END = 3600, HALF_MID = 4500, BULGE_IN = 1800, BULGE_OUT = 5500; // half width of the field: at the ends, in the middle; the bulge lies between these distances from the middle

const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)); // no Math.cos: it may differ between engines
/** Half width of the field at this place along it. */
export const halfAt = (x) => HALF_END + (HALF_MID - HALF_END) * ease((BULGE_OUT - Math.abs(x - CX)) / (BULGE_OUT - BULGE_IN));

// ---- river: comes in at the top as one, two arms round the island, one again, leaves at the bottom ----
export const RIVER = { stem: m(20) / 2, arm: m(18) / 2, off: 1800, split: 1600, full: 3200 }; // half widths, how far an arm runs from the middle, where the river splits and where the arms are fully apart (mirrored at the bottom)
/** Distance of the arms from the middle at this height (0: one river). */
const armOff = (y) => RIVER.off * ease((Math.min(y, H - y) - RIVER.split) / (RIVER.full - RIVER.split));
const riverHalf = (y) => RIVER.stem + (RIVER.arm - RIVER.stem) * ease(armOff(y) / RIVER.arm);
const inRiver = (x, y) => Math.abs(Math.abs(x - CX) - armOff(y)) < riverHalf(y);
/** The course of the river for the picture: [{ y, x: [middle of every arm], half }] from top to bottom. */
export const riverCourse = (step = 200) => Array.from({ length: Math.floor(H / step) + 1 }, (_, i) => { const y = i * step, a = armOff(y); return { y, x: a ? [CX - a, CX + a] : [CX], half: Math.round(riverHalf(y)) }; });

/** The four bridges: middle, width along the river (d, 14 m and more), and the rows of cells they cover. `arm`: which water they cross. */
export const BRIDGES = [
  { id: 'north', arm: 'stem', y0: 800, y1: 1300 },
  { id: 'west', arm: 'west', y0: 3300, y1: 3800 },
  { id: 'east', arm: 'east', y0: H - 3800, y1: H - 3300 },
  { id: 'south', arm: 'stem', y0: H - 1300, y1: H - 800 },
].map((q) => ({ ...q, x: CX + (q.arm === 'stem' ? 0 : q.arm === 'west' ? -RIVER.off : RIVER.off), y: (q.y0 + q.y1) / 2, d: q.y1 - q.y0 }));

/** The big square on the island (the middle bonus of the Classic). */
export const SQUARE = { x0: CX - 1000, x1: CX + 1000, y0: CY - 1000, y1: CY + 1000 };

const both = (list) => list.flatMap((z) => [z, { ...z, x0: W - z.x1, x1: W - z.x0, y0: H - z.y1, y1: H - z.y0 }]);
/** The zones for the picture: rectangles (west and east); industry reaches out to the edge of the field (halfAt). */
export const ZONES = both([
  { type: 'spawn', x0: 0, x1: 4600, y0: CY - HALF_END, y1: CY + HALF_END },
  { type: 'suburb', x0: 4600, x1: 6500, y0: 900, y1: H - 900 },
  { type: 'city', x0: 6500, x1: CX - 2200, y0: 1900, y1: H - 1900 },
  { type: 'city', x0: CX - 1500, x1: CX, y0: 2300, y1: H - 2300 }, // the island
  { type: 'industry', x0: 6500, x1: CX - 500, y0: 0, y1: 1900 },
  { type: 'industry', x0: 6500, x1: CX - 500, y0: H - 1900, y1: H },
]);

/** The four special buildings: two diagonal pairs. `model` is what the bonus rules read (plaza.js). Half sizes. */
const SPECIAL_WEST = [{ model: 'hospital', x: CX - 2000, y: 2100 }, { model: 'bazaar', x: CX - 2000, y: H - 2100 }];
const SPECIAL_SIZE = { hospital: [450, 300], bazaar: [500, 300] };
export const SPECIALS = [...SPECIAL_WEST, ...SPECIAL_WEST.map((q) => ({ model: q.model, x: W - q.x, y: H - q.y }))].map((q) => ({ ...q, hw: SPECIAL_SIZE[q.model][0], hh: SPECIAL_SIZE[q.model][1] }));

/** The streets along the field, one to every bridge (middle and half width). West half; the east half is the same turned round. */
export const STREETS = [1050, 3550, H - 3550, H - 1050].map((y) => ({ y, half: 200 }));
const CROSS = [4500, 6500]; // streets across the field at the borders of the suburb

/** The start nests of a side stand this far from its own end. */
export const NEST_X = 4000;

/** The outline of the field as a polygon [x, y] (clockwise), for the picture. */
export const outline = () => {
  const xs = []; for (let x = 0; x <= W; x += 250) xs.push(x);
  return [...xs.map((x) => [x, Math.round(CY - halfAt(x))]), ...[...xs].reverse().map((x) => [x, Math.round(CY + halfAt(x))])];
};

/** The layers of the map in the format of the map editor (water, bridge, road, plaza). Items stay empty: the houses come from the town below. */
export function outpostLayers() {
  const cols = W / CELL, rows = H / CELL, layers = { water: {}, bridge: {}, road: {}, plaza: {} };
  const both2 = (c, r, fn) => { fn(keyOf(c, r)); fn(keyOf(cols - 1 - c, rows - 1 - r)); };
  for (let c = 0; c < cols / 2; c++) for (let r = 0; r < rows; r++) {
    const x = (c + 0.5) * CELL, y = (r + 0.5) * CELL;
    if (inRiver(x, y)) both2(c, r, (k) => { layers.water[k] = 'water'; });
  }
  for (const q of BRIDGES) for (let r = q.y0 / CELL; r < q.y1 / CELL; r++) {
    let c0 = cols, c1 = -1; // the bridge is as long as the widest row of its water, so that its ends are straight
    for (let rr = q.y0 / CELL; rr < q.y1 / CELL; rr++) for (let c = 0; c < cols; c++) {
      const side = (c + 0.5) * CELL - CX;
      if (keyOf(c, rr) in layers.water && (q.arm === 'stem' || (q.arm === 'west' ? side < 0 : side > 0))) { c0 = Math.min(c0, c); c1 = Math.max(c1, c); }
    }
    for (let c = c0; c <= c1; c++) { const k = keyOf(c, r); layers.water[k] = 'water'; layers.bridge[k] = q.arm === 'stem' ? 'steel' : 'stone'; }
  }
  for (let r = SQUARE.y0 / CELL; r < SQUARE.y1 / CELL; r++) for (let c = SQUARE.x0 / CELL; c < SQUARE.x1 / CELL; c++) { const k = keyOf(c, r); if (!(k in layers.water)) layers.plaza[k] = 'mosaic'; }
  const pave = (x0, x1, y0, y1) => { for (let c = x0 / CELL; c < x1 / CELL; c++) for (let r = Math.floor(y0 / CELL); r < Math.ceil(y1 / CELL); r++) both2(c, r, (k) => { if (!(k in layers.water) && !(k in layers.plaza)) layers.road[k] = 'aegis'; }); };
  for (const s of STREETS) pave(3000, CX, s.y - 150, s.y + 150);
  for (const x of CROSS) pave(x - 100, x + 100, 900, H - 900);
  return layers;
}

// ---- the houses ----
const lcg = (seed) => { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };
// half sizes [min, max] across and along in field units (from metres), storeys, the free strip round a house
const KINDS = {
  suburb: { hw: [135, 205], hh: [135, 205], fl: [1, 2], gap: 170, tries: 2500 },
  city: { hw: [255, 400], hh: [255, 400], fl: [5, 8], gap: 210, tries: 4000 },
  industry: { hw: [510, 1020], hh: [255, 410], fl: [2, 2], gap: 250, tries: 2500 },
};
const hpOf = (fl, hw, hh) => Math.round((500 + fl * 300) * Math.max(1, Math.min(3, (4 * hw * hh) / 60000))); // as a large house of the map editor (map-town.js houseOf)
const touches = (a, x0, x1, y0, y1, gap = 0) => a.x + a.hw + gap > x0 && a.x - a.hw - gap < x1 && a.y + a.hh + gap > y0 && a.y - a.hh - gap < y1;

function westHouses(water) {
  const r = lcg(20261230), out = [];
  const span = ([lo, hi]) => Math.round(lo + r() * (hi - lo));
  const wetNear = (q, gap) => water.some((w) => touches(q, w.x - w.hw, w.x + w.hw, w.y - w.hh, w.y + w.hh, gap));
  const free = (q, gap) => Math.abs(q.y - CY) + q.hh <= Math.min(halfAt(q.x - q.hw), halfAt(q.x + q.hw)) - 100
    && !wetNear(q, 150)
    && !STREETS.some((s) => touches(q, 3000, CX, s.y - s.half, s.y + s.half))
    && !CROSS.some((x) => touches(q, x - 140, x + 140, 900, H - 900))
    && !BRIDGES.some((b) => touches(q, b.x - RIVER.stem - 400, b.x + RIVER.stem + 400, b.y0, b.y1))
    && !touches(q, SQUARE.x0, SQUARE.x1, SQUARE.y0, SQUARE.y1, 150)
    && !SPECIALS.some((s) => touches(q, s.x - s.hw, s.x + s.hw, s.y - s.hh, s.y + s.hh, gap))
    && !out.some((o) => touches(q, o.x - o.hw, o.x + o.hw, o.y - o.hh, o.y + o.hh, gap));
  for (const zone of ['industry', 'city', 'suburb']) {
    const kind = KINDS[zone];
    for (const z of ZONES.filter((v) => v.type === zone && v.x0 < CX)) for (let n = 0; n < kind.tries; n++) {
      const hw = span(kind.hw), hh = span(kind.hh), fl = span(kind.fl);
      const x = Math.round((z.x0 + hw + r() * (z.x1 - z.x0 - 2 * hw)) / 10) * 10, y = Math.round((z.y0 + hh + r() * (z.y1 - z.y0 - 2 * hh)) / 10) * 10;
      const q = { x, y, hw, hh, fl, zone };
      if (z.x1 - z.x0 >= 2 * hw && x + hw <= CX && free(q, kind.gap)) out.push(q);
    }
  }
  return out;
}

/** The town of the map for a match: houses, the four special buildings, the river and the ground beyond the edge of the field, as the rules read b.city.
 *  A house has no `item`: the picture draws it from x, y, hw, hh, fl, seed (and `zone`, `model`). `water` entries block walking, not shots; those with `edge` are the ground outside the field. */
export function outpostCity() {
  const layers = outpostLayers(), map = { name: 'Außenposten', w: W, h: H, layers, items: [], units: [], sides: [] };
  const rects = waterRects(map), west = [...SPECIALS.filter((s) => s.x < CX).map((s) => ({ ...s, fl: s.model === 'hospital' ? 5 : 2, zone: 'special' })), ...westHouses(rects)];
  const r = lcg(3012), city = [], fix = { fl: 0, roof: 0, seed: 0, comp: -1, stall: 1, low: 1, water: 1, mh: Infinity, hp: Infinity, dead: false, dieTick: -1 };
  const house = (q, comp, mirror) => { const mh = hpOf(q.fl, q.hw, q.hh); return { x: mirror ? W - q.x : q.x, y: mirror ? H - q.y : q.y, hw: q.hw, hh: q.hh, fl: q.fl, roof: Math.floor(r() * 5), seed: Math.floor(r() * 1e6), comp, mirror, zone: q.zone, ...(q.model ? { model: q.model } : {}), mh, hp: mh, dead: false, dieTick: -1 }; };
  west.forEach((q, i) => city.push(house(q, i, false)));
  west.forEach((q, i) => city.push(house(q, west.length + i, true)));
  const built = [...city];
  for (const q of rects) city.push({ ...fix, ...q });
  // beyond the edge: strips from the border of the rectangle to the outline, both long sides
  const edge = (x0, x1) => { const d = Math.round(CY - Math.max(halfAt(x0), halfAt(x1))); if (d > 0) for (const y of [d / 2, H - d / 2]) city.push({ ...fix, x: (x0 + x1) / 2, y, hw: (x1 - x0) / 2, hh: d / 2, edge: 1 }); };
  edge(0, CX - BULGE_OUT);
  for (let x = CX - BULGE_OUT; x < CX - BULGE_IN; x += 100) edge(x, x + 100);
  for (let x = CX + BULGE_IN; x < CX + BULGE_OUT; x += 100) edge(x, x + 100);
  edge(CX + BULGE_OUT, W);
  city.forEach((c, i) => { c.id = i; });
  city.h = H;
  city.deco = [];
  city.$map = map; city.$plaza = plazaRect(map);
  city.$town = { x0: Math.min(...built.map((c) => c.x - c.hw)), x1: Math.max(...built.map((c) => c.x + c.hw)) };
  city.$cell = 20; // path cells twice as wide as usual: the town is large and the paths are searched again whenever a house falls
  city.$nav = { x0: 4400, x1: W - 4400 }; // the paths are searched between the suburbs; in front of them the ground is open
  return city;
}

/** The map as the list of maps and createRt (opts.map) take it: the format of the map editor (without items: the houses come from `town`), with its own town and its own nests. `style`: the scenery style it is always drawn in (map-theme.js). */
export const MAP = { v: 1, id: 'aussenposten', name: 'Außenposten', style: 'outpost', w: W, h: H, nestX: NEST_X, layers: outpostLayers(), items: [], units: [], sides: [], town: outpostCity };
