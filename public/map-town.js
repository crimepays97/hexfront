// map-town.js - a map as the town of a match: houses, walls, water, scenery and the big square. Pure rules, no DOM and no three.
// Apart from map-data.js so that rt.js can use it (map-data.js imports rt.js).
import { ASSETS, footOf, quarterOf } from './map-assets.js';
import { tilted } from './tilt.js';
import { dsin, dcos } from './sim.js';
import { KINDS } from './deco.js';
import { heightField, squareRects, squareKind, STEP } from './map-height.js';
import { cleanZone } from './take-area.js';

export const CELL = 100;
const BANK = 6; // the water begins this far inside its cell: a bridge one cell wide then lets every vehicle through (PADS in city.js)
const HOUSE_GAP = 4; // the same for houses: a lane of one cell stays passable
/** A large town: coarser path cells (city.js), they are searched again whenever a house falls. */
export function coarse(city, h) { if (city.$nav && (city.$nav.x1 - city.$nav.x0) * h > 8e7) city.$cell ??= 20; return city; }
export const keyOf = (col, row) => col * 1000 + row;
export const cellOf = (key) => [Math.floor(key / 1000), key % 1000];

/** The big square: the largest paved piece of a map as { x0, x1, y0, y1 }, or null (under PLAZA_MIN cells it is only paving). */
const PLAZA_MIN = 50;
export function plazaRect(map) {
  const all = new Set(Object.keys(map.layers.plaza ?? {}).map(Number)); let best = [];
  for (const start of [...all].sort((a, b) => a - b)) {
    if (!all.delete(start)) continue;
    const group = [start];
    for (let n = 0; n < group.length; n++) for (const d of [1, -1, 1000, -1000]) if (all.delete(group[n] + d)) group.push(group[n] + d);
    if (group.length > best.length) best = group;
  }
  if (best.length < PLAZA_MIN) return null;
  const c = best.map((k) => cellOf(k)[0]), r = best.map((k) => cellOf(k)[1]);
  return { x0: Math.min(...c) * CELL, x1: (Math.max(...c) + 1) * CELL, y0: Math.min(...r) * CELL, y1: (Math.max(...r) + 1) * CELL };
}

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
/** [x, y] turned by any angle round (0, 0): the quarters exactly, the rest with the sine of sim.js (the same in every browser). */
export function turnPoint(x, y, deg) {
  const [q, rest] = quarterOf(deg), [px, py] = turnBox([x, y, 0, 0], q);
  if (!rest) return [px, py];
  const a = (rest * Math.PI) / 180, c = dcos(a), s = dsin(a);
  return [px * c - py * s, px * s + py * c];
}
/** A box along the axes turned round its own middle by the part of `deg` that is no quarter (tilt.js). */
const tiltBy = (box, deg) => { const rest = quarterOf(deg)[1]; if (!rest) return box; const a = (rest * Math.PI) / 180; return tilted(box, rest, dcos(a), dsin(a)); };
/** A part [x, y, w, h] of an item -> its box on the field, without id and kind. */
const partBox = (i, [bx, by, w, h]) => { const [q] = quarterOf(i.r), [, , hw, hh] = turnBox([0, 0, w / 2, h / 2], q), [ox, oy] = turnPoint(bx, by, i.r); return { x: i.x + ox, y: i.y + oy, hw, hh }; };
const chance = (seed, n) => { const s = Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453; return s - Math.floor(s); };
/** The scenery that comes with an item (`with` in map-assets.js), where it lies on the field: [{ a, x, y, r, s, part }]. part: its number, the same in the rules and in the picture. */
export function partsOf(i) {
  const list = ASSETS[i.a].with; if (!list) return [];
  return list.map(([a, x, y, deg, share = 1], part) => { const [px, py] = turnPoint(x, y, i.r); return { a, x: i.x + px, y: i.y + py, r: (deg + i.r) % 360, s: Math.floor(chance(i.s, part + 100) * 1000), part, on: share >= 1 || chance(i.s, part) < share }; }).filter((p) => p.on);
}
/** The part of an item that is house: [x, y, w, h] round its middle, unturned. */
const bodyOf = (a) => a.body ?? [0, 0, a.w, a.h];
/** The house of an item as the rules see it (city.js makeCity makes the same). */
export function houseOf(i) {
  const a = ASSETS[i.a]; if (a.east) return eastBox(i, a, 0);
  const [bx, by, bw, bh] = bodyOf(a), [q] = quarterOf(i.r), [, , hw, hh] = turnBox([0, 0, bw / 2, bh / 2], q), [ox, oy] = turnPoint(bx, by, i.r), fl = i.fl ?? a.fl, mh = Math.round((500 + fl * 300) * Math.max(1, Math.min(3, (bw * bh) / 60000))); // a house of up to 6 cells as in the town of a match, a larger one up to three times as much
  return tiltBy({ x: i.x + ox, y: i.y + oy, hw: hw - HOUSE_GAP, hh: hh - HOUSE_GAP, fl, roof: i.s % 5, seed: i.s, style: a.style, mirror: false, mh, hp: mh, dead: false, dieTick: -1, ...(a.model ? { model: a.model, turn: q, w0: bw, h0: bh, top: turnBox(a.top, q) } : {}), ...(a.boon ? { boon: a.boon } : {}) }, i.r);
}
/** A building of the town of Vostokgorod (map-assets.js `east`): the rectangle `n` it stands on, in its real size. The first one is the house the picture draws (east-assets.js: `east`
 *  its asset, `turn` its quarter); roofZ: its real roof, zone and boon: what it is worth and gives (houses.js, boons.js). All its parts have the health of the largest: they stand and fall as one (city.js hurt). */
function eastBox(i, a, n) {
  const [bx, by, bw, bh] = a.east.parts[n], room = Math.max(...a.east.parts.map((p) => p[2] * p[3])), [q] = quarterOf(i.r), [, , hw, hh] = turnBox([0, 0, bw / 2, bh / 2], q), [ox, oy] = turnPoint(bx, by, i.r), fl = a.fl, mh = Math.round((500 + fl * 300) * Math.max(1, Math.min(3, room / 60000)));
  return tiltBy({ x: i.x + ox, y: i.y + oy, hw, hh, fl, roof: i.s % 5, seed: i.s, style: a.style, mirror: false, mh, hp: mh, dead: false, dieTick: -1, east: a.id, turn: q, roofZ: a.roofZ, ...(n ? { part: n } : {}), ...(a.zone ? { zone: a.zone } : {}), ...(a.boon ? { boon: a.boon } : {}) }, i.r);
}
/** The other rectangles such a building stands on (a wing, a hall beside the offices): boxes of the same house, taken and counted with it. */
export const wingsOf = (i) => { const a = ASSETS[i.a]; return a.east ? a.east.parts.slice(1).map((p, n) => eastBox(i, a, n + 1)) : []; };
/** May a map shape the area in which this building is taken (take-area.js)? Every building that is taken, but no home (the group 'house'). */
export const shapes = (a) => !!a && ((a.col === 'house' && a.g !== 'house' && !a.home) || !!a.tower);
/** May a map choose the bonus of this building (boons.js PICKS, Bene 01.01.2027)? Every building that is taken, but no home; the great radio tower keeps its sight. */
export const pickable = (a) => shapes(a) && !a.tower;
/** The area of an item on the field as its map shapes it ({ x, y, r } or { p }), or null: it keeps its usual one. The knots of a shape turn with the item. */
export function areaAt(i) {
  const z = shapes(ASSETS[i.a]) ? cleanZone(i.zone) : null; if (!z) return null;
  return z.r !== undefined ? { x: i.x, y: i.y, r: z.r } : { p: z.p.map(([x, y]) => { const [px, py] = turnPoint(x, y, i.r ?? 0); return [i.x + px, i.y + py]; }) };
}
/** The heights of a map as the rules know them (map-height.js): { f, steps } or null on a flat map. steps: the stairs and ladders, each the box of its item with its pace. */
export function reliefOf(map) {
  const f = heightField(map); if (!f) return null;
  const steps = map.items.filter((i) => ASSETS[i.a].step).map((i) => { const [hw, hh] = footOf(ASSETS[i.a], quarterOf(i.r)[0]); return { ...tiltBy({ x: i.x, y: i.y, hw, hh }, i.r), pace: STEP[ASSETS[i.a].step] }; });
  return { f, steps };
}
/** What stands on the map, for the rules: the list b.city (houses, buildings, low walls, water), with .deco (deco.js) and .$town / .$nav (city.js). `item`: number of the item it came from; `part`: number of the scenery that came with it. */
export function mapCity(map, { relief = true } = {}) { // relief: false: the rules take the map for flat (the switch RT.relief)
  const city = [], fix = { fl: 0, roof: 0, seed: 0, comp: -1, stall: 1, dead: false, dieTick: -1 };
  city.deco = [];
  map.items.forEach((i, item) => {
    const a = ASSETS[i.a];
    for (const p of partsOf(i)) { const kind = ASSETS[p.a].col; if (kind) city.deco.push({ kind, x: p.x, y: p.y, r: ASSETS[p.a].rad ?? KINDS[kind][1], solid: !!KINDS[kind][0], item, part: p.part }); }
    if (!a.col) return;
    if (a.col === 'house') { const area = areaAt(i), boon = pickable(a) && i.boon; for (const c of [houseOf(i), ...wingsOf(i)]) city.push({ ...c, comp: item, item, ...(area ? { area } : {}), ...(boon ? { boon } : {}) }); } // area: the map shapes where it is taken (houses.js); boon: the bonus the map chose for it
    else if (a.col === 'block') { const [hw, hh] = footOf(a, quarterOf(i.r)[0]); city.push(tiltBy({ ...fix, x: i.x, y: i.y, hw: hw - 10, hh: hh - 10, mh: Infinity, hp: Infinity, item }, i.r)); }
    else if (a.col === 'low' || a.col === 'wall') for (const b of a.boxes ?? [[0, 0, a.w, a.h]]) city.push(tiltBy({ ...fix, ...(a.col === 'low' ? { low: 1, mh: a.hp, hp: a.hp } : { mh: Infinity, hp: Infinity }), ...(a.open ? { open: 1 } : {}), ...partBox(i, b), item }, i.r));
    else city.deco.push({ kind: a.col, x: i.x, y: i.y, r: a.rad ?? KINDS[a.col][1], solid: !!KINDS[a.col][0], item });
  });
  const built = city.filter((c) => !c.stall), box = (l) => ({ x0: Math.min(...l.map((c) => c.x - c.hw)), x1: Math.max(...l.map((c) => c.x + c.hw)) });
  for (const r of waterRects(map)) city.push({ ...fix, ...r, low: 1, water: 1, mh: Infinity, hp: Infinity });
  const rel = relief ? reliefOf(map) : null;
  if (rel) { // slopes: a cliff stops everybody on the ground like water does, a steep slope only vehicles (`steep`, city.js cityAsk); shots and aircraft pass over both
    const kind = new Uint8Array((rel.f.cols - 1) * (rel.f.rows - 1)); for (let j = 0; j < rel.f.rows - 1; j++) for (let i = 0; i < rel.f.cols - 1; i++) kind[j * (rel.f.cols - 1) + i] = squareKind(rel, i, j);
    const of = (i, j) => kind[j * (rel.f.cols - 1) + i];
    for (const r of squareRects(rel.f, of, 2)) city.push({ ...fix, ...r, low: 1, water: 1, cliff: 1, mh: Infinity, hp: Infinity });
    for (const r of squareRects(rel.f, of, 1)) city.push({ ...fix, ...r, low: 1, water: 1, steep: 1, mh: Infinity, hp: Infinity });
  }
  city.forEach((c, i) => { c.id = i; });
  city.h = map.h;
  city.$relief = rel; city.$map = map; city.$plaza = plazaRect(map); // map: what the picture is drawn from (map-view3d.js)
  city.$town = built.length ? box(built) : { x0: map.w / 2 + 90, x1: map.w / 2 - 90 }; // no houses, no town: a band turned inside out, which nothing lies in; the line of defence (tactics.js) then is the one of a field without a town
  if (city.length) city.$nav = box(city);
  return city;
}

