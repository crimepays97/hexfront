// map-data.js - the maps of the map editor: format, limits, water and bridges, and a fight on such a map (docs/features/map-editor.md). Pure rules, no DOM and no three.
// A map: { v, name, w, h, layers: { water: { key: kind }, bridge, road }, items: [{ a, x, y, r, s, fl?, fac?, team? }], units: [{ k, team, x, y }], sides: [{ fac, res }, …] }
// key of a cell of 100 x 100: column * 1000 + row, so that a map keeps its cells when its size changes.
import { ASSETS, LAYERS, LAYER_NOT, FACS, footOf } from './map-assets.js';
import { KINDS } from './deco.js';
import { createRt, rtApply, spawnOf } from './rt.js';
import { REK, WIKI_CARDS } from './rt-cards.js';
import { makeHouses } from './houses.js';
import { simUnit, UNITS } from './sim.js';
import { duelCards, duelNodes, toggleResearch, priceOf } from './duel-sim.js';

export const MAP_V = 1, CELL = 100;
/** Smallest, largest and starting size, and how much one map may hold (chosen by the AI: the paths are searched in cells of 10, 2 million of them take about a tenth of a second). */
export const LIM = { w: [1000, 24000, 6000], h: [1000, 10000, 4000], items: 4000, units: 300 };
const BANK = 6; // the water begins this far inside its cell: a bridge one cell wide then lets every vehicle through (PADS in city.js)
const HOUSE_GAP = 4; // the same for houses: a lane of one cell stays passable

export const keyOf = (col, row) => col * 1000 + row;
export const cellOf = (key) => [Math.floor(key / 1000), key % 1000];
export const cellAt = (x, y) => keyOf(Math.floor(x / CELL), Math.floor(y / CELL));
const num = (v, lo, hi, d) => (Number.isFinite(+v) && v !== null && v !== '' ? Math.max(lo, Math.min(hi, +v)) : d);
export const sizeOf = (v, [lo, hi, d]) => Math.round(num(v, lo, hi, d) / CELL) * CELL;
export const newMap = (w = LIM.w[2], h = LIM.h[2]) => ({ v: MAP_V, name: '', w, h, layers: Object.fromEntries(Object.keys(LAYERS).map((l) => [l, {}])), items: [], units: [], sides: [{ fac: 'aegis', res: {} }, { fac: 'krasny', res: {} }] });
/** Older versions of the format become the present one here, one step per version (empty so far). */
const STEPS = {};
/** Anything (old storage, a file) -> a map the editor and the rules can use. Unknown assets, cells outside and too many things fall away. */
export function cleanMap(m) {
  const d = newMap();
  if (!m || typeof m !== 'object') return d;
  for (let v = +m.v || 1; v < MAP_V && STEPS[v]; v++) m = STEPS[v](m);
  const w = sizeOf(m.w, LIM.w), h = sizeOf(m.h, LIM.h), out = { ...d, name: String(m.name ?? '').slice(0, 40), w, h };
  for (const l of Object.keys(LAYERS)) for (const [key, kind] of Object.entries(m.layers?.[l] ?? {})) { const [c, r] = cellOf(+key); if (LAYERS[l][kind] && Number.isInteger(+key) && c >= 0 && r >= 0 && c < w / CELL && r < h / CELL) out.layers[l][+key] = kind; }
  for (const k of Object.keys(out.layers.bridge)) if (!(k in out.layers.water)) delete out.layers.bridge[k]; // a bridge stands in water
  for (const i of Array.isArray(m.items) ? m.items : []) {
    const a = ASSETS[i?.a]; if (!a || !Number.isFinite(i.x) || !Number.isFinite(i.y) || i.x < 0 || i.y < 0 || i.x > w || i.y > h || out.items.length >= LIM.items) continue;
    const o = { a: a.id, x: Math.round(i.x), y: Math.round(i.y), r: ((Math.round(num(i.r, -1e6, 1e6, 0)) % 360) + 360) % 360, s: Math.floor(num(i.s, 0, 1e9, 0)) };
    if (a.floors) o.fl = Math.round(num(i.fl, a.minFl ?? 1, a.floors, a.fl ?? 1));
    if (a.fac) { o.fac = FACS.includes(i.fac) ? i.fac : 'aegis'; o.team = i.team === 1 ? 1 : 0; }
    out.items.push(o);
  }
  for (const u of Array.isArray(m.units) ? m.units : []) if (UNIT_KEYS.has(u?.k) && Number.isFinite(u.x) && Number.isFinite(u.y) && u.x >= 0 && u.y >= 0 && u.x <= w && u.y <= h && out.units.length < LIM.units) out.units.push({ k: u.k, team: u.team === 1 ? 1 : 0, x: Math.round(u.x), y: Math.round(u.y) });
  out.sides = [0, 1].map((t) => { const s = m.sides?.[t] ?? {}, fac = s.fac === null || FACS.includes(s.fac) ? s.fac : d.sides[t].fac; let res = {}; for (const n of duelNodes(fac)) if (s.res?.[n.k] && !res[n.k]) res = toggleResearch(res, n.k, fac); return { fac, res }; });
  return out;
}
/** Every unit and emplacement that can be placed (the cards of the duel simulator, plus barbed wire). */
export const unitKeys = (fac = null) => [...duelCards(fac), 'wire'];
const UNIT_KEYS = new Set(unitKeys());

/** A cell units on the ground cannot enter: water without a bridge over it. */
export const wet = (map, key) => key in map.layers.water && !(key in map.layers.bridge);
/** The water as few large rectangles: runs along the field, equal runs of neighbouring rows joined. */
export function waterRects(map) {
  const open = new Set(Object.keys(map.layers.water).map(Number).filter((k) => wet(map, k))), done = new Set(), out = [];
  for (const k of [...open].sort((a, b) => a - b)) {
    if (done.has(k)) continue;
    const [c0, r0] = cellOf(k); let r1 = r0, c1 = c0;
    while (open.has(keyOf(c0, r1 + 1)) && !done.has(keyOf(c0, r1 + 1))) r1++;
    const full = (c) => { for (let r = r0; r <= r1; r++) if (!open.has(keyOf(c, r)) || done.has(keyOf(c, r))) return false; return true; };
    while (full(c1 + 1)) c1++;
    for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) done.add(keyOf(c, r));
    const side = (list, edge) => (edge || list.some((q) => open.has(q)) ? 0 : BANK); // a side that touches more water or the edge of the map keeps its full length
    const rows = Array.from({ length: r1 - r0 + 1 }, (_, i) => r0 + i), cols = Array.from({ length: c1 - c0 + 1 }, (_, i) => c0 + i);
    const x0 = c0 * CELL + side(rows.map((r) => keyOf(c0 - 1, r)), c0 === 0), x1 = (c1 + 1) * CELL - side(rows.map((r) => keyOf(c1 + 1, r)), (c1 + 1) * CELL >= map.w);
    const y0 = r0 * CELL + side(cols.map((c) => keyOf(c, r0 - 1)), r0 === 0), y1 = (r1 + 1) * CELL - side(cols.map((c) => keyOf(c, r1 + 1)), (r1 + 1) * CELL >= map.h);
    out.push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, hw: (x1 - x0) / 2, hh: (y1 - y0) / 2 });
  }
  return out;
}
/** [x, y, half w, half h] of a part of an item -> where it lies after the turn of the item (quarters). */
export function turnBox([x, y, w, h], deg) { const q = ((Math.round(deg / 90) % 4) + 4) % 4; return q === 0 ? [x, y, w, h] : q === 1 ? [-y, x, h, w] : q === 2 ? [-x, -y, w, h] : [y, -x, h, w]; }
const chance = (seed, n) => { const s = Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453; return s - Math.floor(s); };
/** The scenery that comes with an item (`with` in map-assets.js), where it lies on the field: [{ a, x, y, r, s, part }]. part: its number, the same in the rules and in the picture. */
export function partsOf(i) {
  const list = ASSETS[i.a].with; if (!list) return [];
  return list.map(([a, x, y, deg, share = 1], part) => { const [px, py] = turnBox([x, y, 0, 0], i.r); return { a, x: i.x + px, y: i.y + py, r: (deg + i.r) % 360, s: Math.floor(chance(i.s, part + 100) * 1000), part, on: share >= 1 || chance(i.s, part) < share }; }).filter((p) => p.on);
}
/** The part of an item that is house: [x, y, w, h] round its middle, unturned. */
const bodyOf = (a) => a.body ?? [0, 0, a.w, a.h];
/** The house of an item as the rules see it (city.js makeCity makes the same). */
export function houseOf(i) {
  const a = ASSETS[i.a], [bx, by, bw, bh] = bodyOf(a), [ox, oy, hw, hh] = turnBox([bx, by, bw / 2, bh / 2], i.r), fl = i.fl ?? a.fl, mh = Math.round((500 + fl * 300) * Math.max(1, Math.min(3, (bw * bh) / 60000))); // a house of up to 6 cells as in the town of a match, a larger one up to three times as much
  return { x: i.x + ox, y: i.y + oy, hw: hw - HOUSE_GAP, hh: hh - HOUSE_GAP, fl, roof: i.s % 5, seed: i.s, style: a.style, mirror: false, mh, hp: mh, dead: false, dieTick: -1, ...(a.model ? { model: a.model, turn: i.r, w0: bw, h0: bh, top: turnBox(a.top, i.r) } : {}) };
}
/** What stands on the map, for the rules: the list b.city (houses, buildings, low walls, water), with .deco (deco.js) and .$town / .$nav (city.js). `item`: number of the item it came from; `part`: number of the scenery that came with it. */
export function mapCity(map) {
  const city = [], fix = { fl: 0, roof: 0, seed: 0, comp: -1, stall: 1, dead: false, dieTick: -1 };
  city.deco = [];
  map.items.forEach((i, item) => {
    const a = ASSETS[i.a];
    for (const p of partsOf(i)) { const kind = ASSETS[p.a].col; if (kind) city.deco.push({ kind, x: p.x, y: p.y, r: ASSETS[p.a].rad ?? KINDS[kind][1], solid: !!KINDS[kind][0], item, part: p.part }); }
    if (!a.col) return;
    if (a.col === 'house') city.push({ ...houseOf(i), comp: item, item });
    else if (a.col === 'block') { const [hw, hh] = footOf(a, i.r); city.push({ ...fix, x: i.x, y: i.y, hw: hw - 10, hh: hh - 10, mh: Infinity, hp: Infinity, item }); }
    else if (a.col === 'low' || a.col === 'wall') for (const b of a.boxes ?? [[0, 0, a.w, a.h]]) { const [x, y, hw, hh] = turnBox([b[0], b[1], b[2] / 2, b[3] / 2], i.r); city.push({ ...fix, ...(a.col === 'low' ? { low: 1, mh: a.hp, hp: a.hp } : { mh: Infinity, hp: Infinity }), x: i.x + x, y: i.y + y, hw, hh, item }); }
    else city.deco.push({ kind: a.col, x: i.x, y: i.y, r: a.rad ?? KINDS[a.col][1], solid: !!KINDS[a.col][0], item });
  });
  const built = city.filter((c) => !c.stall), box = (l) => ({ x0: Math.min(...l.map((c) => c.x - c.hw)), x1: Math.max(...l.map((c) => c.x + c.hw)) });
  for (const r of waterRects(map)) city.push({ ...fix, ...r, low: 1, water: 1, mh: Infinity, hp: Infinity });
  city.forEach((c, i) => { c.id = i; });
  city.h = map.h;
  city.$town = built.length ? box(built) : { x0: map.w / 2 + 90, x1: map.w / 2 - 90 }; // no houses, no town: a band turned inside out, which nothing lies in; the line of defence (tactics.js) then is the one of a field without a town
  if (city.length) city.$nav = box(city);
  return city;
}

/** A fight on the map, the same object as setUp of duel-sim.js makes: duelStep, tally and the stage (unit-stage.js) work with it. */
export function mapFight(map, seed = 1) {
  const b = createRt(seed, { factions: map.sides.map((s) => s.fac), city: false, houses: false });
  b.units = []; b.gnss = [true, true]; b.oilLv = [3, 3]; b.airLv = [5, 5]; b.chip = [false, false];
  b.sand = true; // a fight of the editor: no end strips, no time limit, targets are reached round water and walls (city.js cityTo)
  b.w = map.w; b.ch = map.h; b.airLine = 60; b.city = mapCity(map); b.hz = makeHouses(b.city, 2);
  b.research = map.sides.map((s) => ({ ...s.res }));
  const men = [];
  map.units.forEach((q, from) => {
    const side = map.sides[q.team], offs = q.k === 'rek' ? (side.res.wehr ? REK.offWehr : REK.off) : [[0, 0]], cost = priceOf(q.k, side) / offs.length, fwd = q.team ? -1 : 1;
    for (const [ox, oy] of offs) {
      const u = simUnit(b, { id: b.nid++, ...(WIKI_CARDS.includes(q.k) ? spawnOf(q.k) : { t: q.k }), team: q.team, x: q.x + fwd * ox, y: q.y + oy }, b.rng() * 0.5);
      u.card = q.k; u.from = from; b.units.push(u); men.push({ u, side: q.team, k: q.k, cost, s: null });
    }
  });
  return { b, men, swap: false, over: null, t: 0, sand: true, tac: [{ left: {}, used: {} }, { left: {}, used: {} }], seen: new Map(), cost: new Map(men.map((m) => [m.u.id, m.cost])) };
}
/** Can a unit of this card stand here? Aircraft everywhere, the others not in water and not in a building. */
export function canStand(map, city, k, x, y) {
  if (x < 28 || y < 5 || x > map.w - 28 || y > map.h - 5) return false;
  const t = WIKI_CARDS.includes(k) ? spawnOf(k).t : k, pad = UNITS[t].air ? 0 : t === 'sol' ? 12 : 30;
  return !!UNITS[t].air || !city.some((c) => Math.abs(c.x - x) < c.hw + pad && Math.abs(c.y - y) < c.hh + pad);
}
/** A tactical strike at once, without price or cooldown (a map is there to try things out). Returns null, or why not. */
export function mapStrike(f, team, key, x, y) {
  const b = f.b;
  for (const k of ['strikeAt', 'gunAt', 'nukeAt', 'empAt']) b[k] = b[k].map((v, i) => (i === team ? -1e9 : v));
  b.money[team] = 9e9;
  return rtApply(b, team, key === 'gunship' ? { type: key } : { type: key, x: Math.round(x), y: Math.round(y) });
}

// ---- what the editor asks before it changes something ----
/** Where an item comes to lie: big things on the grid of 100, small ones on its lines and middles, `free`: anywhere. */
export function snapped(a, deg, x, y, free) {
  if (a.snap) { const [hw, hh] = footOf(a, deg); return [Math.round((x - hw) / CELL) * CELL + hw, Math.round((y - hh) / CELL) * CELL + hh]; }
  return free ? [Math.round(x), Math.round(y)] : [Math.round(x / 50) * 50, Math.round(y / 50) * 50];
}
/** Ctrl held: the thing is attached to the piece by the pointer, on the side the pointer is on, edge against edge. Along that side it lies flush left (top), in the
 *  middle or flush right (bottom), whichever is nearest. Without a piece nearby it lies flush against the lines of the grid. skip: the item that is being moved. */
export function flushed(map, a, deg, x, y, skip = -1) {
  const [hw, hh] = footOf(a, deg);
  let best = null, bd = CELL, bc = 0;
  map.items.forEach((o, n) => {
    if (n === skip) return; const [w, h] = footOf(ASSETS[o.a], o.r), d = Math.hypot(Math.max(0, Math.abs(x - o.x) - w), Math.max(0, Math.abs(y - o.y) - h)), c = Math.hypot(x - o.x, y - o.y);
    if (d < bd || (d === bd && best && c < bc)) { best = { x: o.x, y: o.y, w, h }; bd = d; bc = c; }
  });
  if (!best) { const line = (v, half) => [-half, half].map((s) => Math.round((v + s) / CELL) * CELL - s).sort((p, q) => Math.abs(p - v) - Math.abs(q - v))[0]; return [line(x, hw), line(y, hh)]; }
  const nearest = (v, list) => list.reduce((m, c) => (Math.abs(c - v) < Math.abs(m - v) ? c : m));
  const along = (c, half, mine, v) => nearest(v, [c - half + mine, c, c + half - mine]);
  if (Math.abs(x - best.x) / best.w >= Math.abs(y - best.y) / best.h) return [best.x + (x < best.x ? -1 : 1) * (best.w + hw), along(best.y, best.h, hh, y)];
  return [along(best.x, best.w, hw, x), best.y + (y < best.y ? -1 : 1) * (best.h + hh)];
}
const SOLID = new Set(['house', 'block', 'low', 'wall']);
/** Can this item lie here? Solid things neither on each other nor in water, scenery not inside a house. skip: number of the item that is being moved. */
export function fits(map, i, skip = -1) {
  const a = ASSETS[i.a], [hw, hh] = footOf(a, i.r), solid = SOLID.has(a.col);
  if (solid ? i.x - hw < 0 || i.y - hh < 0 || i.x + hw > map.w || i.y + hh > map.h : i.x < 0 || i.y < 0 || i.x > map.w || i.y > map.h) return false;
  if (solid) for (let c = Math.floor((i.x - hw + 1) / CELL); c <= Math.floor((i.x + hw - 1) / CELL); c++) for (let r = Math.floor((i.y - hh + 1) / CELL); r <= Math.floor((i.y + hh - 1) / CELL); r++) if (keyOf(c, r) in map.layers.water) return false;
  return !map.items.some((o, n) => { if (n === skip || !SOLID.has(ASSETS[o.a].col)) return false; const b = ASSETS[o.a].boxes ?? (ASSETS[o.a].body && [ASSETS[o.a].body]); if (b && !solid) return b.some((q) => { const [x, y, w, h] = turnBox(q, o.r); return Math.abs(o.x + x - i.x) < w / 2 - 1 && Math.abs(o.y + y - i.y) < h / 2 - 1; }); /* small things may stand in the lanes of a market and in the yard of a house */ const [ow, oh] = footOf(ASSETS[o.a], o.r), px = solid ? hw : 0, py = solid ? hh : 0; return Math.abs(o.x - i.x) < ow + px - 1 && Math.abs(o.y - i.y) < oh + py - 1; });
}
/** The cells a brush of this width covers round a point. */
export function brush(map, x, y, size) {
  const c0 = Math.round(x / CELL - size / 2), r0 = Math.round(y / CELL - size / 2), out = [];
  for (let c = c0; c < c0 + size; c++) for (let r = r0; r < r0 + size; r++) if (c >= 0 && r >= 0 && c < map.w / CELL && r < map.h / CELL) out.push(keyOf(c, r));
  return out;
}
/** May this cell be painted? Water not under a solid thing, a bridge only over water. */
export function paintable(map, layer, key) {
  if (layer === 'bridge') return key in map.layers.water;
  if (layer !== 'water' && key in map.layers.water) return false; // water has to be taken away first
  if (layer === 'plaza' || layer === 'road') return true; // paving may lie under anything
  const [c, r] = cellOf(key), x = (c + 0.5) * CELL, y = (r + 0.5) * CELL;
  return !map.items.some((o) => { if (!SOLID.has(ASSETS[o.a].col)) return false; const [hw, hh] = footOf(ASSETS[o.a], o.r); return Math.abs(o.x - x) < hw + 49 && Math.abs(o.y - y) < hh + 49; });
}
/** Paints a cell; what cannot share it goes (LAYER_NOT). Returns whether anything changed. */
export function paint(map, layer, kind, key) {
  if (map.layers[layer][key] === kind || !paintable(map, layer, key)) return false;
  map.layers[layer][key] = kind; for (const l of LAYER_NOT[layer]) delete map.layers[l][key];
  return true;
}
/** How wide the surface of a road of n cells is, in field units. */
export const roadWidth = (n) => 82 + (n - 1) * CELL;
/** The dirt track of one lane: every dirt cell that is in no block of 2x2. It is drawn cell by cell, so it turns corners and runs into other tracks.
 *  -> [{ c, r, arms: the sides it leads out of (0 = +x, 1 = +y, 2 = -x, 3 = -y), to: what lies behind each arm: 'track', 'wide' (a dirt road of several lanes) or 'other' }] */
export function dirtTracks(map) {
  const { road, water, bridge } = map.layers, dirt = (c, r) => c >= 0 && r >= 0 && road[keyOf(c, r)] === 'dirt' && !(keyOf(c, r) in water);
  const wide = (c, r) => [[0, 0], [-1, 0], [0, -1], [-1, -1]].some(([x, y]) => dirt(c + x, r + y) && dirt(c + x + 1, r + y) && dirt(c + x, r + y + 1) && dirt(c + x + 1, r + y + 1));
  const out = [];
  for (const key of Object.keys(road).map(Number)) {
    const [c, r] = cellOf(key); if (!dirt(c, r) || wide(c, r)) continue;
    const arms = [], to = [];
    [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(([x, y], d) => { const a = c + x, b = r + y; if (a < 0 || b < 0) return; const k = keyOf(a, b); if (dirt(a, b)) { arms.push(d); to.push(wide(a, b) ? 'wide' : 'track'); } else if (k in bridge || (road[k] && !(k in water))) { arms.push(d); to.push('other'); } });
    out.push({ c, r, arms, to });
  }
  return out;
}
/** Roads: straight pieces. Cells of one kind side by side are one road, as many as there are (Bene, 25.12.2026: every further cell is one more lane); every piece runs along its longer side and reaches half a cell into a road or bridge it meets.
 *  -> [{ kind, v: 1 along y, n: cells across, len, x, y }] */
export function roadRuns(map, skip) { // skip: cell keys that are drawn another way (dirtTracks)
  const { road, water, bridge } = map.layers, has = (c, r, k) => c >= 0 && r >= 0 && road[keyOf(c, r)] === k && !(keyOf(c, r) in water), run = (c, r, k, dc, dr) => { let n = 1; for (const s of [-1, 1]) for (let i = 1; has(c + s * i * dc, r + s * i * dr, k); i++) n++; return n; }, along = new Map(), out = [];
  const cells = Object.keys(road).map(Number).filter((k) => !(k in water) && !skip?.has(k)).sort((a, b) => a - b);
  for (const key of cells) { const [c, r] = cellOf(key), k = road[key]; along.set(key, run(c, r, k, 0, 1) > run(c, r, k, 1, 0) ? 1 : 0); }
  // p: the way along the road, q: across it
  for (const v of [0, 1]) for (const k of new Set(cells.map((c) => road[c]))) {
    const key = (p, q) => (v ? keyOf(q, p) : keyOf(p, q)), mine = (p, q) => p >= 0 && q >= 0 && along.get(key(p, q)) === v && road[key(p, q)] === k, rows = new Map();
    for (const c of cells) if (along.get(c) === v && road[c] === k) { const [a, b] = cellOf(c), p = v ? b : a, q = v ? a : b; (rows.get(p) ?? rows.set(p, []).get(p)).push(q); }
    let open = new Map(); // across-range "q0,n" -> the piece that is still growing
    const ends = (o) => { const meet = (p) => { let hit = 0; for (let q = o.q; q < o.q + o.n; q++) { const at = p < 0 ? -1 : key(p, q); if (at in bridge || (road[at] && !(at in water))) hit++; } return hit * 2 >= o.n ? 0.5 : 0; }, flush = (p) => ([o.q - 1, o.q + o.n].some((q) => q >= 0 && road[key(p, q)] === k && !(key(p, q) in water)) ? (roadWidth(1) / CELL - 1) / 2 : 0), a = meet(o.p - 1) || flush(o.p), b = meet(o.p + o.l) || flush(o.p + o.l - 1), /* flush: a piece that ends in a crossing road stops at the edge of its surface, which is a little narrower than its cells */ mid = o.p + (o.l + b - a) / 2, side = o.q + o.n / 2; out.push({ kind: k, v, n: o.n, p: o.p, q: o.q, l: o.l, len: (o.l + a + b) * CELL, x: (v ? side : mid) * CELL, y: (v ? mid : side) * CELL }); };
    for (const p of [...rows.keys()].sort((a, b) => a - b)) {
      const next = new Map(), qs = rows.get(p).sort((a, b) => a - b);
      for (let i = 0; i < qs.length;) { let n = 1; while (mine(p, qs[i] + n)) n++; const id = qs[i] + ',' + n, o = open.get(id); if (o && o.p + o.l === p) { o.l++; next.set(id, o); open.delete(id); } else next.set(id, { p, q: qs[i], n, l: 1 }); i += n; }
      for (const o of open.values()) ends(o); open = next;
    }
    for (const o of open.values()) ends(o);
  }
  return out;
}
/** Junctions and kerb stones. Where a road ends at another one of its kind the surface stays open: { rects: [{ kind, x, y, w, h }] }; stones: along the free sides of concrete roads. */
export function roadExtras(map) {
  const runs = roadRuns(map), own = new Map(), rects = [], stones = [], at = (o, p, q) => (p < 0 || q < 0 ? -1 : o.v ? keyOf(q, p) : keyOf(p, q));
  for (const o of runs) for (let p = o.p; p < o.p + o.l; p++) for (let q = o.q; q < o.q + o.n; q++) own.set(at(o, p, q), o);
  for (const o of runs) {
    for (const s of [-1, 1]) {
      const first = s < 0 ? o.p - 1 : o.p + o.l, b = own.get(at(o, first, o.q + (o.n >> 1))); if (!b || b.kind !== o.kind || b.v === o.v) continue;
      const w = roadWidth(b.n) / 2, mid = (b.q + b.n / 2) * CELL, on = own.get(at(o, s < 0 ? b.q - 1 : b.q + b.n, o.q + (o.n >> 1))), far = on && on.kind === o.kind ? w + 4 : w - 3, near = w + 4, a = s < 0 ? mid - far : mid - near, e = s < 0 ? mid + near : mid + far, side = (o.q + o.n / 2) * CELL, W = roadWidth(o.n);
      rects.push(o.v ? { kind: o.kind, x: side, y: (a + e) / 2, w: W, h: e - a } : { kind: o.kind, x: (a + e) / 2, y: side, w: e - a, h: W });
    }
    if (o.kind === 'krasny') for (const s of [-1, 1]) for (let p = o.p; p < o.p + o.l; p++) { const n = at(o, p, s < 0 ? o.q - 1 : o.q + o.n); if (own.has(n) || n in map.layers.bridge) continue; const side = (o.q + o.n / 2) * CELL + s * (roadWidth(o.n) / 2 + 3.5); for (const i of [0, 1]) { const u = (p + 0.25 + i * 0.5) * CELL; stones.push(o.v ? { x: side, y: u, v: 1, red: i } : { x: u, y: side, v: 0, red: i }); } }
  }
  return { rects, stones };
}
