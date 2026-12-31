// aussenposten.js - the map "Außenposten" of the Classic (docs/packages/karte-aussenposten-gross.md): a winding river with an island, four bridges, a net of curved streets
// and a town that grew along it: loose suburb towards the bases, a dense inner town towards the middle, industry out in the two bulges, a paved square round every
// special building. Pure data and rules, no DOM, no three, the same for every match and every engine (no Math.sin). The map is the same for both sides turned by 180
// degrees about the middle of the field, so the two bulges are not mirror images of each other.
// All lengths come from UPM (a figure is 2 m); buildings, streets, river and bridges are in real size.
import { CELL, keyOf, waterRects, plazaRect } from '../map-town.js';

/** Field units per metre. */
export const UPM = 34;

export const W = 20000, H = 11000; // the field with its bulges (about 590 m by 320 m); the ends are narrower
const CX = W / 2, CY = H / 2;
/** The ends of the field are this much narrower than the middle on each side: nothing spawns there. */
export const SPAWN_PAD = CY - 3600; // the ends are as wide as the box (BOX.half)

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
export const BOX = { half: 3600, corner: 800 }, ROUND = { r: CY }; // half height of the box, radius of the corners of the table; the circle sits in the middle of the field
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
const SPLIT = 2900;
export const RIVER = { stem: (20 * UPM) / 2, arm: (18 * UPM) / 2 }; // half widths
const stemTop = curve([[-700, -80], [300, -220], [1650, -650], [SPLIT, 150]]); // away from the middle line of the field
const westArm = curve([[SPLIT, 150], [3550, -1100], [4350, -1800], [5400, -1400], [6350, -1950], [7400, -1200], [H - SPLIT, -150]]);
/** Middle of every arm at this height. */
const riverAt = (y) => (y <= SPLIT ? [CX + stemTop(y)] : y >= H - SPLIT ? [CX - stemTop(H - y)] : [CX + westArm(y), CX - westArm(H - y)]);
const halfOf = (y) => { const d = Math.min(Math.abs(y - SPLIT), Math.abs(y - (H - SPLIT))); return y > SPLIT && y < H - SPLIT && d > 900 ? RIVER.arm : RIVER.stem; };
/** The course of the river for the picture: [{ y, x: [middle of every arm], half }] from top to bottom. */
export const riverCourse = (step = 200) => Array.from({ length: Math.floor(H / step) + 1 }, (_, i) => { const y = i * step; return { y, x: riverAt(y), half: halfOf(y) }; });
const riverDist = (x, y) => Math.min(...riverAt(y).map((m) => Math.abs(x - m) - halfOf(y)));

/** The four bridges: middle, width along the river (d, 14 m and more), and the rows of cells they cover. `arm`: which water they cross. Where they stand the river runs straight down. */
export const BRIDGES = [
  { id: 'north', arm: 'stem', y0: 1400, y1: 1900 },
  { id: 'west', arm: 'west', y0: 4100, y1: 4600 },
  { id: 'east', arm: 'east', y0: H - 4600, y1: H - 4100 },
  { id: 'south', arm: 'stem', y0: H - 1900, y1: H - 1400 },
].map((q) => { const y = (q.y0 + q.y1) / 2, arms = riverAt(y); return { ...q, x: Math.round(q.arm === 'east' ? arms[1] : arms[0]), y, d: q.y1 - q.y0 }; });

/** The big square on the island (the middle bonus of the Classic). */
export const SQUARE = { x0: CX - 800, x1: CX + 800, y0: CY - 800, y1: CY + 800 };

// ---- the streets: one net of curves. Every street begins and ends at a base, a bridge, a square or another street; the picture paints them, the houses line up along them ----
/** A curve through the points in any direction (Catmull-Rom), sampled about every `step` units. */
function spline(pts, step = 150) {
  const out = [], n = pts.length;
  for (let i = 0; i < n - 1; i++) {
    const a = pts[i > 0 ? i - 1 : 0], b = pts[i], c = pts[i + 1], d = pts[i + 2 < n ? i + 2 : n - 1], m = Math.max(1, Math.ceil(Math.sqrt((c[0] - b[0]) ** 2 + (c[1] - b[1]) ** 2) / step));
    for (let k = 0; k < m; k++) {
      const u = k / m, u2 = u * u, u3 = u2 * u;
      out.push([0, 1].map((j) => Math.round(0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u3))));
    }
  }
  out.push(pts[n - 1]);
  return out;
}
/** A closed road round a square: straight sides, round corners of radius R. */
function ring({ x, y, hw, hh }, R = 320) {
  const x0 = x - hw, x1 = x + hw, y0 = y - hh, y1 = y + hh, out = [];
  const corner = (p, q, r) => { for (let k = 0; k <= 6; k++) { const u = k / 6, v = 1 - u; out.push([Math.round(v * v * p[0] + 2 * v * u * q[0] + u * u * r[0]), Math.round(v * v * p[1] + 2 * v * u * q[1] + u * u * r[1])]); } };
  corner([x1 - R, y0], [x1, y0], [x1, y0 + R]); corner([x1, y1 - R], [x1, y1], [x1 - R, y1]);
  corner([x0 + R, y1], [x0, y1], [x0, y1 - R]); corner([x0, y0 + R], [x0, y0], [x0 + R, y0]);
  out.push(out[0]);
  return out;
}

/** The squares round the special buildings (west half) and the one in the middle of the island. */
const WEST_PLAZAS = [{ model: 'hospital', x: 6900, y: 2900, hw: 900, hh: 750 }, { model: 'bazaar', x: 6700, y: 8050, hw: 900, hh: 750 }];
export const PLAZAS = [...WEST_PLAZAS, ...WEST_PLAZAS.map((q) => ({ ...q, x: W - q.x, y: H - q.y }))];
const MIDDLE_RING = { x: CX, y: CY, hw: 900, hh: 900 };

const WEST_STREETS = [
  // from the three gates of a base to the bridges
  { half: 170, pts: spline([[0, 3200], [1900, 3150], [3900, 2900], [5200, 2800], [6050, 2900]]) }, // north road to the hospital square
  { half: 170, pts: spline([[7750, 2750], [8500, 2000], [BRIDGES[0].x, BRIDGES[0].y]]) }, // and on to the north bridge
  { half: 170, pts: spline([[0, 5500], [1800, 5500], [3600, 5300], [5000, 5450], [6300, 4900], [7300, 4350], [BRIDGES[1].x, BRIDGES[1].y], [8800, 4400], [9300, 4600]]) }, // over the west bridge to the square
  { half: 170, pts: spline([[0, 7800], [2000, 7850], [3900, 8150], [5100, 8250], [5850, 8100]]) }, // south road to the market square
  { half: 170, pts: spline([[7550, 8150], [8500, 8800], [9500, 9400], [BRIDGES[3].x, BRIDGES[3].y]]) }, // and on to the south bridge
  // the cross streets, tying the three roads together
  { half: 125, pts: spline([[3900, 2900], [3450, 4100], [3600, 5300], [4100, 6750], [3900, 8150]]) }, // through the outer suburb
  { half: 125, pts: spline([[5200, 2800], [5700, 3900], [6300, 4900], [5900, 6300], [6050, 6850], [6500, 7350]]) }, // through the inner suburb
  { half: 125, pts: spline([[6900, 3600], [7300, 4350], [7500, 5500], [7300, 6500], [7100, 7350]]) }, // along the river
  // the loops of the two industry quarters
  { half: 125, pts: spline([[5200, 2800], [5950, 2150], [6850, 1350], [7600, 1000], [8450, 1150], [8500, 2000]]) },
  { half: 125, pts: spline([[6500, 8750], [6950, 9800], [8000, 10200], [8900, 9950], [9500, 9400]]) },
];
export const STREETS = [...WEST_STREETS, ...WEST_PLAZAS.map((q) => ({ half: 130, pts: ring(q), ring: true }))]
  .flatMap((s) => [s, { ...s, pts: s.pts.map(([x, y]) => [W - x, H - y]) }]).concat({ half: 130, pts: ring(MIDDLE_RING), ring: true });

/** The start nests of a side stand this far from its own end. */
export const NEST_X = 2600;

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

/** What is built at this place (west half; the east half is the same turned round): 'industry' out in the bulges, 'city' towards the middle and by the water,
 *  'suburb' towards the base. */
export function zoneAt(x, y) {
  if (x > W / 2) return zoneAt(W - x, H - y);
  const n = noise(x, y) - 0.5;
  if (x > 5200 + n * 600 && Math.abs(y - CY) > 2750 + n * 500) return 'industry';
  if (x > 5300 + n * 1100) return 'city';
  return 'suburb';
}

/** The four special buildings, each in the middle of its own square: two diagonal pairs. `model` is what the bonus rules read (plaza.js). Half sizes. */
const SPECIAL_SIZE = { hospital: [440, 320], bazaar: [470, 320] };
export const SPECIALS = PLAZAS.map((q) => ({ model: q.model, x: q.x, y: q.y, hw: SPECIAL_SIZE[q.model][0], hh: SPECIAL_SIZE[q.model][1] }));

// half sizes [min, max] across and along in field units (8 to 40 m a side), storeys, the free strip round a house, how many a side may have
const KINDS = {
  industry: { hw: [350, 540], hh: [240, 340], fl: [2, 2], gap: 130, max: 5 },
  city: { hw: [190, 300], hh: [190, 300], fl: [4, 6], gap: 80, max: 36 },
  suburb: { hw: [135, 200], hh: [135, 200], fl: [1, 2], gap: 90, max: 42 },
};
/** The suburb thins out towards the base: more room between its houses there. */
const gapAt = (zone, x) => KINDS[zone].gap + (zone === 'suburb' ? Math.round(Math.max(0, 5000 - x) * 0.05) : 0);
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
  const r = lcg(20261231), out = [], street = streetCells(), count = { industry: 0, city: 0, suburb: 0 };
  const span = ([lo, hi]) => Math.round(lo + r() * (hi - lo));
  const clear = (q, pad) => { // no water, square or street under the house (water with a bank of its own)
    for (let c = Math.floor((q.x - q.hw - pad) / CELL); c <= Math.floor((q.x + q.hw + pad) / CELL); c++) for (let rr = Math.floor((q.y - q.hh - pad) / CELL); rr <= Math.floor((q.y + q.hh + pad) / CELL); rr++) {
      const k = keyOf(c, rr);
      if (k in layers.water || k in layers.plaza) return false;
      if (street.has(k) && Math.abs((c + 0.5) * CELL - q.x) < q.hw + CELL / 2 && Math.abs((rr + 0.5) * CELL - q.y) < q.hh + CELL / 2) return false;
    }
    return true;
  };
  const inRect = (q, p, pad) => touches(q, p.x - p.hw - pad, p.x + p.hw + pad, p.y - p.hh - pad, p.y + p.hh + pad);
  const free = (q, gap) => q.x - q.hw > 2800 && q.x + q.hw <= CX
    && inside(q.x - q.hw, q.y - q.hh, 120) && inside(q.x + q.hw, q.y - q.hh, 120) && inside(q.x - q.hw, q.y + q.hh, 120) && inside(q.x + q.hw, q.y + q.hh, 120)
    && clear(q, 80)
    && !BRIDGES.some((b) => touches(q, b.x - 700, b.x + 700, b.y0 - 100, b.y1 + 100))
    && !inRect(q, MIDDLE_RING, 200)
    && !PLAZAS.some((p) => inRect(q, p, 180))
    && !out.some((o) => touches(q, o.x - o.hw, o.x + o.hw, o.y - o.hh, o.y + o.hh, gap));
  const house = (x, y, zone, size) => {
    const kind = KINDS[zone];
    if (count[zone] >= kind.max) return false;
    const q = { x: Math.round(x / 10) * 10, y: Math.round(y / 10) * 10, hw: size.hw, hh: size.hh, fl: span(kind.fl), zone };
    if (zone === 'city' && (CX - q.x) * (CX - q.x) + (CY - q.y) * (CY - q.y) < 3200 * 3200) q.fl += 2; // the town grows up towards the middle
    if (PLAZAS.some((p) => inRect(q, p, 800))) q.fl = Math.min(q.fl, zone === 'city' ? 3 : 2); // low round the squares, so that the special buildings stand out
    if (!free(q, gapAt(zone, q.x))) return false;
    out.push(q); count[zone]++; return true;
  };
  const sizeOf = (zone) => ({ hw: span(KINDS[zone].hw), hh: span(KINDS[zone].hh) });
  // every place beside a street, both sides of it, in a shuffled order so that no street takes them all
  const spots = [];
  for (const s of STREETS) for (let i = 1; i < s.pts.length; i++) for (const side of [-1, 1]) spots.push([s, i, side]);
  for (let i = spots.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]]; }
  // the industry halls first: they are the largest
  for (let n = 0; n < 6000 && count.industry < KINDS.industry.max; n++) { const x = 5600 + r() * (CX - 5600), y = r() * H; if (zoneAt(x, y) === 'industry') house(x, y, 'industry', sizeOf('industry')); }
  for (const [s, i, side] of spots) {
    const [x0, y0] = s.pts[i - 1], [x1, y1] = s.pts[i], len = Math.sqrt((x1 - x0) ** 2 + (y1 - y0) ** 2) || 1;
    const nx = (-(y1 - y0) / len) * side, ny = ((x1 - x0) / len) * side;
    if (x1 > CX || x1 < 2800) continue;
    const zone = zoneAt(x1 + nx * 500, y1 + ny * 500);
    if (zone === 'industry') continue;
    const size = sizeOf(zone), off = s.half + 90 + Math.abs(nx) * size.hw + Math.abs(ny) * size.hh + r() * 100;
    house(x1 + nx * off, y1 + ny * off, zone, size);
  }
  // then what fills the quarters behind the rows
  for (const zone of ['city', 'suburb']) for (let n = 0; n < 9000 && count[zone] < KINDS[zone].max; n++) {
    const x = 2800 + r() * (CX - 2800), y = r() * H;
    if (zoneAt(x, y) === zone) house(x, y, zone, sizeOf(zone));
  }
  // last the gaps: smaller houses between the larger ones, so that the quarters read as grown and dense
  for (const zone of ['industry', 'city', 'suburb']) for (let n = 0; n < 9000 && count[zone] < KINDS[zone].max; n++) {
    const x = 2800 + r() * (CX - 2800), y = r() * H, s = sizeOf(zone), f = zone === 'suburb' ? 0.82 : 0.72;
    if (zoneAt(x, y) === zone) house(x, y, zone, { hw: Math.round(s.hw * f), hh: Math.round(s.hh * f) });
  }
  return out;
}

/** The town of the map for a match: houses, the four special buildings, the river and the ground beyond the edge of the field, as the rules read b.city.
 *  A house has no `item`: the picture draws it from x, y, hw, hh, fl, seed (and `zone`, `model`). `water` entries block walking, not shots; those with `edge` are the ground outside the field. */
export function outpostCity() {
  const layers = outpostLayers(), map = { name: 'Außenposten', w: W, h: H, layers, items: [], units: [], sides: [] };
  const rects = waterRects(map), west = [...SPECIALS.filter((s) => s.x < CX).map((s) => ({ ...s, fl: s.model === 'hospital' ? 6 : 3, zone: 'special' })), ...westHouses(layers)];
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
  city.$map = map; city.$plaza = plazaRect(map); city.$streets = STREETS;
  city.$town = { x0: Math.min(...built.map((c) => c.x - c.hw)), x1: Math.max(...built.map((c) => c.x + c.hw)) };
  city.$cell = 30; // coarse path cells: the field is large and the paths are searched again whenever a house falls
  city.$nav = { x0: 2800, x1: W - 2800 }; // the paths are searched between the suburbs; in front of them the ground is open
  return city;
}

/** The map as the list of maps and createRt (opts.map) take it: the format of the map editor (without items: the houses come from `town`), with its own town and its own nests. `style`: the scenery style it is always drawn in (map-theme.js). */
export const MAP = { v: 1, id: 'aussenposten', name: 'Außenposten', style: 'outpost', w: W, h: H, nestX: NEST_X, spawnPad: SPAWN_PAD, shape: { end: BOX.half, r: ROUND.r, corner: BOX.corner }, edge: edgeRows(), layers: outpostLayers(), items: [], units: [], sides: [], town: outpostCity };
