// aussenposten.js - the map "Außenposten" of the Classic (docs/packages/karte-aussenposten-gross.md): a winding river with an island, four bridges, curved streets, a town that grew
// along them: dense inner town by the water, suburb towards the bases, industry out in the two bulges. Pure data and rules, no DOM, no three, the same for every match and every
// engine (no Math.sin). The map is the same for both sides turned by 180 degrees about the middle of the field, so the two bulges are not mirror images of each other.
// All lengths come from UPM (a figure is 2 m); buildings, streets, river and bridges are in real size.
import { CELL, keyOf, waterRects, plazaRect } from '../map-town.js';

/** Field units per metre. */
export const UPM = 34;

export const W = 32000, H = 16000; // the field with its bulges (about 941 m by 470 m); the ends are narrower
const CX = W / 2, CY = H / 2;
/** The ends of the field are this much narrower than the middle on each side: nothing spawns there. */
export const SPAWN_PAD = CY - 5200; // the ends are as wide as the box (BOX.half)

/** A smooth curve through [t, value] points (t rising); flat at its ends and at every high and low point, so that it never overshoots. */
function curve(pts) {
  const n = pts.length, m = pts.map(([t, v], i) => {
    if (i === 0 || i === n - 1) return 0;
    const [ta, va] = pts[i - 1], [tb, vb] = pts[i + 1];
    return (v - va) * (vb - v) <= 0 ? 0 : (vb - va) / (tb - ta);
  });
  return (t) => {
    if (t <= pts[0][0]) return pts[0][1];
    if (t >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0; while (t > pts[i + 1][0]) i++;
    const [t0, v0] = pts[i], [t1, v1] = pts[i + 1], h = t1 - t0, u = (t - t0) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * v0 + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * v1 + (u3 - u2) * h * m[i + 1];
  };
}

// ---- the outline: a plain box as wide as the two bases, and over its middle a circle that widens it up and down (Ben 30.12.2026).
// The corners are rounded only at the two ends of the table, behind the bases: the picture does that. ----
export const BOX = { half: 5200, corner: 1200 }, ROUND = { r: CY }; // half height of the box, radius of the corners of the table; the circle sits in the middle of the field
/** How far the field reaches from the middle line at x, upwards and downwards alike. */
export const topAt = (x) => { const dx = x - CX; return Math.max(BOX.half, Math.sqrt(Math.max(0, ROUND.r * ROUND.r - dx * dx))); };
export const botAt = topAt;
/** For the rules (no orders beyond the edge): the half width of every column of EDGE units, plain numbers. */
export const EDGE = 200;
const edgeRows = () => Array.from({ length: Math.ceil(W / EDGE) }, (_, i) => Math.round(Math.max(topAt(i * EDGE), topAt((i + 1) * EDGE))));
const inside = (x, y, margin = 0) => y >= CY - topAt(x) + margin && y <= CY + botAt(x) - margin;
/** The outline of the field as a polygon [x, y] (clockwise), for the picture. */
export const outline = () => {
  const xs = []; for (let x = 0; x <= W; x += 100) xs.push(x);
  return [...xs.map((x) => [x, Math.round(CY - topAt(x))]), ...[...xs].reverse().map((x) => [x, Math.round(CY + botAt(x))])];
};

// ---- the river: comes in at the top as one, two arms round the island, one again, leaves at the bottom ----
const SPLIT = 4200;
export const RIVER = { stem: (20 * UPM) / 2, arm: (18 * UPM) / 2 }; // half widths
const stemTop = curve([[-900, -100], [450, -300], [2400, -1000], [SPLIT, 200]]); // away from the middle line of the field
const westArm = curve([[SPLIT, 200], [5100, -1500], [6200, -2600], [7800, -2000], [9200, -2900], [10700, -1800], [H - SPLIT, -200]]);
/** Middle of every arm at this height. */
const riverAt = (y) => (y <= SPLIT ? [CX + stemTop(y)] : y >= H - SPLIT ? [CX - stemTop(H - y)] : [CX + westArm(y), CX - westArm(H - y)]);
const halfOf = (y) => { const d = Math.min(Math.abs(y - SPLIT), Math.abs(y - (H - SPLIT))); return y > SPLIT && y < H - SPLIT && d > 900 ? RIVER.arm : RIVER.stem; };
/** The course of the river for the picture: [{ y, x: [middle of every arm], half }] from top to bottom. */
export const riverCourse = (step = 200) => Array.from({ length: Math.floor(H / step) + 1 }, (_, i) => { const y = i * step; return { y, x: riverAt(y), half: halfOf(y) }; });
const riverDist = (x, y) => Math.min(...riverAt(y).map((m) => Math.abs(x - m) - halfOf(y)));

/** The four bridges: middle, width along the river (d, 14 m and more), and the rows of cells they cover. `arm`: which water they cross. Where they stand the river runs straight down. */
export const BRIDGES = [
  { id: 'north', arm: 'stem', y0: 2150, y1: 2650 },
  { id: 'west', arm: 'west', y0: 6000, y1: 6500 },
  { id: 'east', arm: 'east', y0: H - 6500, y1: H - 6000 },
  { id: 'south', arm: 'stem', y0: H - 2650, y1: H - 2150 },
].map((q) => { const y = (q.y0 + q.y1) / 2, arms = riverAt(y); return { ...q, x: Math.round(q.arm === 'east' ? arms[1] : arms[0]), y, d: q.y1 - q.y0 }; });

/** The big square on the island (the middle bonus of the Classic). */
export const SQUARE = { x0: CX - 1000, x1: CX + 1000, y0: CY - 1000, y1: CY + 1000 };

// ---- the streets: curves from the bases to every bridge and two roads across; the picture paints them, the houses line up along them ----
const along = (pts, step = 150) => { const f = curve(pts), out = [], a = pts[0][0], b = pts[pts.length - 1][0]; for (let t = a; t < b; t += step) out.push([t, Math.round(f(t))]); out.push([b, pts[pts.length - 1][1]]); return out; };
const across = (pts) => along(pts).map(([y, x]) => [x, y]);
/** The street points were drawn for a field of 24000: what is near a base stays there, what is near the river moves with the middle, the ground between is stretched. */
const sx = (x) => (x <= 3000 ? x : x >= 10400 ? x + CX - 12000 : Math.round(3000 + ((x - 3000) * (CX - 4600)) / 7400));
const WEST_STREETS = [
  { half: 200, pts: along([[sx(0), 5900], [sx(3000), 5900], [sx(5600), 4350], [sx(8200), 2800], [sx(9600), 2400], [BRIDGES[0].x, 2400]]) }, // to the north bridge
  { half: 200, pts: along([[sx(0), 11000], [sx(3000), 11000], [sx(5400), 12100], [sx(8000), 13650], [sx(10400), 13600], [BRIDGES[3].x, 13600]]) }, // to the south bridge
  { half: 200, pts: along([[sx(0), 7900], [sx(3000), 7900], [sx(5600), 7200], [sx(7600), 6300], [BRIDGES[1].x, 6250], [sx(10600), 6350], [sx(11300), 7300], [CX, 7750]]) }, // over the west bridge to the square
  { half: 170, pts: across([[sx(3000), 6100], [sx(5100), 5200], [sx(7800), 4800], [sx(10450), 5500], [sx(13100), 4900]]) }, // ring road of the suburb
  { half: 170, pts: across([[sx(1700), 8900], [sx(4000), 7900], [sx(5800), 7300], [sx(8450), 7500], [sx(10450), 8300], [sx(12700), 7600], [sx(14650), 8400]]) }, // boulevard of the inner town
];
export const STREETS = [...WEST_STREETS, ...WEST_STREETS.map((s) => ({ half: s.half, pts: s.pts.map(([x, y]) => [W - x, H - y]) }))];

/** The start nests of a side stand this far from its own end. */
export const NEST_X = 4000;

/** The layers of the map in the format of the map editor (water, bridge, road, plaza). Items stay empty: the houses come from the town below. The streets are not cells: the picture paints the curves (STREETS). */
export function outpostLayers() {
  const cols = W / CELL, rows = H / CELL, layers = { water: {}, bridge: {}, road: {}, plaza: {} };
  const both = (c, r, fn) => { fn(keyOf(c, r)); fn(keyOf(cols - 1 - c, rows - 1 - r)); };
  for (let r = 0; r < rows / 2; r++) {
    const y = (r + 0.5) * CELL, arms = riverAt(y), half = halfOf(y);
    for (const m of arms) for (let c = Math.floor((m - half) / CELL); c <= Math.ceil((m + half) / CELL); c++) if (Math.abs((c + 0.5) * CELL - m) < half) both(c, r, (k) => { layers.water[k] = 'water'; });
  }
  for (const q of BRIDGES) {
    let c0 = cols, c1 = -1; // the bridge is as long as the widest row of its water, so that its ends are straight
    for (let r = q.y0 / CELL; r < q.y1 / CELL; r++) for (let c = Math.floor((q.x - 1200) / CELL); c < (q.x + 1200) / CELL; c++) if (keyOf(c, r) in layers.water) { c0 = Math.min(c0, c); c1 = Math.max(c1, c); }
    for (let r = q.y0 / CELL; r < q.y1 / CELL; r++) for (let c = c0; c <= c1; c++) { const k = keyOf(c, r); layers.water[k] = 'water'; layers.bridge[k] = q.arm === 'stem' ? 'steel' : 'stone'; }
  }
  for (let r = SQUARE.y0 / CELL; r < SQUARE.y1 / CELL; r++) for (let c = SQUARE.x0 / CELL; c < SQUARE.x1 / CELL; c++) { const k = keyOf(c, r); if (!(k in layers.water)) layers.plaza[k] = 'mosaic'; }
  return layers;
}

// ---- the houses ----
const lcg = (seed) => { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };

/** Soft noise 0..1 over the field, so that the quarters have no straight borders. */
const noise = (() => {
  const S = 1500, cols = Math.ceil(W / S) + 2, /* whole, or every value becomes NaN and every house is inner town */ r = lcg(77), v = Array.from({ length: cols * (Math.ceil(H / S) + 2) }, r);
  return (x, y) => {
    const i = Math.floor(x / S), j = Math.floor(y / S), a = x / S - i, b = y / S - j, at = (p, q) => v[q * cols + p];
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
  };
})();

/** What is built at this place (west half; the east half is the same turned round): 'industry' out in the bulges, 'suburb' towards the base, 'city' by the water. */
export function zoneAt(x, y) {
  if (x > W / 2) return zoneAt(W - x, H - y);
  const n = noise(x, y) - 0.5;
  if (riverDist(x, y) < 1900 + n * 1600) return Math.abs(y - CY) > 5900 + n * 1500 && x < CX - 2200 ? 'industry' : 'city';
  if (Math.abs(y - CY) > 4550 + n * 1800 && x > 8200) return 'industry';
  return x < 9300 + n * 2200 ? 'suburb' : 'city';
}

/** The four special buildings: two diagonal pairs. `model` is what the bonus rules read (plaza.js). Half sizes. */
const SPECIAL_WEST = [{ model: 'hospital', x: 12100, y: 4550 }, { model: 'bazaar', x: 11800, y: 11550 }];
const SPECIAL_SIZE = { hospital: [450, 300], bazaar: [500, 300] };
export const SPECIALS = [...SPECIAL_WEST, ...SPECIAL_WEST.map((q) => ({ model: q.model, x: W - q.x, y: H - q.y }))].map((q) => ({ ...q, hw: SPECIAL_SIZE[q.model][0], hh: SPECIAL_SIZE[q.model][1] }));

// half sizes [min, max] across and along in field units (8 to 60 m a side), storeys, the free strip round a house
const KINDS = {
  suburb: { hw: [135, 205], hh: [135, 205], fl: [1, 2], gap: 100, tries: 16000 },
  city: { hw: [255, 390], hh: [255, 390], fl: [5, 8], gap: 120, tries: 19000 },
  industry: { hw: [510, 1020], hh: [255, 410], fl: [2, 2], gap: 180, tries: 12000 },
};
const hpOf = (fl, hw, hh) => Math.round((500 + fl * 300) * Math.max(1, Math.min(3, (4 * hw * hh) / 60000))); // as a large house of the map editor (map-town.js houseOf)
const touches = (a, x0, x1, y0, y1, gap = 0) => a.x + a.hw + gap > x0 && a.x - a.hw - gap < x1 && a.y + a.hh + gap > y0 && a.y - a.hh - gap < y1;

/** The cells that are street (with a strip for the kerb). */
function streetCells() {
  const out = new Set();
  for (const s of STREETS) for (const [px, py] of s.pts) {
    const rad = s.half + 40;
    for (let c = Math.floor((px - rad) / CELL); c <= Math.floor((px + rad) / CELL); c++) for (let r = Math.floor((py - rad) / CELL); r <= Math.floor((py + rad) / CELL); r++) {
      const dx = (c + 0.5) * CELL - px, dy = (r + 0.5) * CELL - py;
      if (dx * dx + dy * dy < rad * rad) out.add(keyOf(c, r));
    }
  }
  return out;
}

function westHouses(layers) {
  const r = lcg(20261230), out = [], street = streetCells();
  const span = ([lo, hi]) => Math.round(lo + r() * (hi - lo));
  const clear = (q, pad) => { // no water, square or street under the house (water with a bank of its own)
    for (let c = Math.floor((q.x - q.hw - pad) / CELL); c <= Math.floor((q.x + q.hw + pad) / CELL); c++) for (let rr = Math.floor((q.y - q.hh - pad) / CELL); rr <= Math.floor((q.y + q.hh + pad) / CELL); rr++) {
      const k = keyOf(c, rr);
      if (k in layers.water || k in layers.plaza) return false;
      if (street.has(k) && Math.abs((c + 0.5) * CELL - q.x) < q.hw + CELL / 2 && Math.abs((rr + 0.5) * CELL - q.y) < q.hh + CELL / 2) return false;
    }
    return true;
  };
  const free = (q, gap) => q.x - q.hw > 4600 && q.x + q.hw <= CX
    && inside(q.x - q.hw, q.y - q.hh, 120) && inside(q.x + q.hw, q.y - q.hh, 120) && inside(q.x - q.hw, q.y + q.hh, 120) && inside(q.x + q.hw, q.y + q.hh, 120)
    && clear(q, 150)
    && !BRIDGES.some((b) => touches(q, b.x - 800, b.x + 800, b.y0 - 100, b.y1 + 100))
    && !touches(q, SQUARE.x0, SQUARE.x1, SQUARE.y0, SQUARE.y1, 150)
    && !SPECIALS.some((s) => touches(q, s.x - s.hw, s.x + s.hw, s.y - s.hh, s.y + s.hh, gap))
    && !out.some((o) => touches(q, o.x - o.hw, o.x + o.hw, o.y - o.hh, o.y + o.hh, gap));
  const house = (x, y, zone, fixed) => {
    const kind = KINDS[zone], hw = fixed?.hw ?? span(kind.hw), hh = fixed?.hh ?? span(kind.hh);
    const q = { x: Math.round(x / 10) * 10, y: Math.round(y / 10) * 10, hw, hh, fl: span(kind.fl), zone };
    if (!free(q, kind.gap)) return false;
    out.push(q); return true;
  };
  // first the rows along the streets, both sides of them: that is what makes the town look grown
  for (const s of STREETS) {
    for (const side of [-1, 1]) {
      let next = 0;
      for (let i = 1; i < s.pts.length; i++) {
        const [x0, y0] = s.pts[i - 1], [x1, y1] = s.pts[i], len = Math.sqrt((x1 - x0) ** 2 + (y1 - y0) ** 2) || 1;
        next -= len; if (next > 0) continue;
        const nx = (-(y1 - y0) / len) * side, ny = ((x1 - x0) / len) * side, px = x1, py = y1;
        if (px > CX || px < 4600) continue;
        const zone = zoneAt(px + nx * 500, py + ny * 500), kind = KINDS[zone], hw = span(kind.hw), hh = span(kind.hh);
        const off = s.half + 90 + Math.abs(nx) * hw + Math.abs(ny) * hh + r() * 120;
        next = house(px + nx * off, py + ny * off, zone, { hw, hh }) ? 2 * Math.max(hw, hh) + kind.gap * (0.6 + r()) : 200;
      }
    }
  }
  // then what fills the quarters behind them, the large halls first
  for (const zone of ['industry', 'city', 'suburb']) {
    for (let n = 0; n < KINDS[zone].tries; n++) {
      const x = 4700 + r() * (CX - 4700), y = r() * H;
      if (zoneAt(x, y) === zone) house(x, y, zone);
    }
  }
  return out;
}

/** The town of the map for a match: houses, the four special buildings, the river and the ground beyond the edge of the field, as the rules read b.city.
 *  A house has no `item`: the picture draws it from x, y, hw, hh, fl, seed (and `zone`, `model`). `water` entries block walking, not shots; those with `edge` are the ground outside the field. */
export function outpostCity() {
  const layers = outpostLayers(), map = { name: 'Außenposten', w: W, h: H, layers, items: [], units: [], sides: [] };
  const rects = waterRects(map), west = [...SPECIALS.filter((s) => s.x < CX).map((s) => ({ ...s, fl: s.model === 'hospital' ? 5 : 2, zone: 'special' })), ...westHouses(layers)];
  const r = lcg(3012), city = [], fix = { fl: 0, roof: 0, seed: 0, comp: -1, stall: 1, low: 1, water: 1, mh: Infinity, hp: Infinity, dead: false, dieTick: -1 };
  const house = (q, comp, mirror) => { const mh = hpOf(q.fl, q.hw, q.hh); return { x: mirror ? W - q.x : q.x, y: mirror ? H - q.y : q.y, hw: q.hw, hh: q.hh, fl: q.fl, roof: Math.floor(r() * 5), seed: Math.floor(r() * 1e6), comp, mirror, zone: q.zone, ...(q.model ? { model: q.model } : {}), mh, hp: mh, dead: false, dieTick: -1 }; };
  west.forEach((q, i) => city.push(house(q, i, false)));
  west.forEach((q, i) => city.push(house(q, west.length + i, true)));
  const built = [...city];
  for (const q of rects) city.push({ ...fix, ...q });
  // beyond the edge: strips of the columns from the border of the rectangle to the outline, neighbours of the same height as one
  const strips = [];
  for (let x = 0; x < W; x += 200) {
    const d = Math.max(0, Math.floor((CY - Math.max(topAt(x), topAt(x + 200))) / 100) * 100), last = strips[strips.length - 1];
    if (last && last.d === d) last.x1 = x + 200; else strips.push({ x0: x, x1: x + 200, d });
  }
  for (const s of strips) if (s.d > 0) {
    const cx = (s.x0 + s.x1) / 2, hw = (s.x1 - s.x0) / 2;
    city.push({ ...fix, x: cx, y: s.d / 2, hw, hh: s.d / 2, edge: 1 }, { ...fix, x: W - cx, y: H - s.d / 2, hw, hh: s.d / 2, edge: 1 });
  }
  city.forEach((c, i) => { c.id = i; });
  city.h = H;
  city.deco = [];
  city.$map = map; city.$plaza = plazaRect(map);
  city.$town = { x0: Math.min(...built.map((c) => c.x - c.hw)), x1: Math.max(...built.map((c) => c.x + c.hw)) };
  city.$cell = 30; // coarse path cells: the field is large and the paths are searched again whenever a house falls
  city.$nav = { x0: 4400, x1: W - 4400 }; // the paths are searched between the suburbs; in front of them the ground is open
  return city;
}

/** The map as the list of maps and createRt (opts.map) take it: the format of the map editor (without items: the houses come from `town`), with its own town and its own nests. `style`: the scenery style it is always drawn in (map-theme.js). */
export const MAP = { v: 1, id: 'aussenposten', name: 'Außenposten', style: 'outpost', w: W, h: H, nestX: NEST_X, spawnPad: SPAWN_PAD, shape: { end: BOX.half, r: ROUND.r, corner: BOX.corner }, edge: edgeRows(), layers: outpostLayers(), items: [], units: [], sides: [], town: outpostCity };
