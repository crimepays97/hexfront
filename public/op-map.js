// op-map.js - the map of the mode "Operation" (docs/features/operation.md): a town on both banks of a river, the citadel on an island in the middle, open farmland between each base and its town. Pure data in the format of the map editor (map-data.js):
// it can be opened and changed there. Only the west bank is written down, the east bank is the same turned by 180 degrees round the citadel, so both sides have the same ways and distances.
import { ASSETS, footOf } from './map-assets.js';
import { CELL, newMap, keyOf, cellOf, paint, fits, snapped } from './map-data.js';
import { COST } from './op-path.js';

export const OP_W = 18000, OP_H = 9000;
const COLS = OP_W / CELL, ROWS = OP_H / CELL, MID = (COLS - 1) / 2, HALF = (ROWS - 1) / 2;
/** The buildings that help in the next round (what they give: op.js GIFTS). a: asset, c/q: its corner in cells on the west bank, deg: turn, secs: how long a side has to be alone there.
 *  twin: stands on both banks. The two others stand only once: far from every goal and slow to take (Bene 25.12.2026: the map may be uneven). */
export const KEYS = [
  { id: 'hospital', a: 'hospital', c: 39, q: 27, deg: 0, twin: true, secs: 3 }, { id: 'market', a: 'supermarket', c: 39, q: 48, deg: 180, twin: true, secs: 3 }, { id: 'depot', a: 'logistics', c: 54, q: 36, deg: 270, twin: true, secs: 3 },
  { id: 'police', a: 'police', c: 40, q: 15, deg: 0, twin: true, secs: 3 }, { id: 'factory', a: 'factory', c: 39, q: 71, deg: 180, twin: true, secs: 3 },
  { id: 'foundry', a: 'foundry', c: 24, q: 84, deg: 180, secs: 20 }, { id: 'inn', a: 'caravanserai', c: 152, q: 2, deg: 0, secs: 20 },
];
/** The favourite of a faction (Bene 25.12.2026): anybody can take it, only this faction gets the full gift, so the other side can guess where it will go. The west side has its own in the far north of its bank, the east side in the far south.
 *  yard: what lies round it [asset, dx, dy]. */
export const FAVOUR = {
  krasny: { id: 'fuel', a: 'fuelStation', yard: [['oilDrums', -210, -60], ['jerrycans', -200, 0], ['barrelRow', -230, 70], ['oilDrums', 200, 60], ['barrels', 220, -10], ['billboard', 230, 110]] },
  aegis: { id: 'relay', a: 'clockTower', yard: [['powerPole', -110, -70], ['powerPole', 110, -70], ['floodlight', -110, 70], ['floodlight', 110, 70], ['ammoBoxes', -90, 0], ['cargo', 150, 10]] },
  cartel: { id: 'cityhall', a: 'townhall', yard: [['flowers', -230, -60], ['flowers', 230, -60], ['cypress', -230, 40], ['cypress', 230, 40], ['bench', -60, 130], ['bench', 60, 130]] },
  freedom: { id: 'scrapyard', a: 'tinStore', yard: [['carWreck', -170, -50], ['carWreck', -170, 40], ['carWreck', 170, 20], ['tyrePile', 150, -60], ['debris', -20, 160], ['palletStack', 130, 90]] },
};
const SPOT = { c: 24, q: 2, secs: 8 };
/** Every key building of a map for these two factions: { id, key, a, x, y, deg, secs, fac: whose favourite it is }. Always the same order, the same building has the same id. */
export function keySpots(facs) {
  const out = [], at = (k, side, more) => { const [hw, hh] = footOf(ASSETS[k.a], k.deg), x = k.c * CELL + hw, y = k.q * CELL + hh; out.push({ id: k.id + side, key: k.id, a: k.a, x: side ? OP_W - x : x, y: side ? OP_H - y : y, deg: (k.deg + side * 180) % 360, secs: k.secs, ...more }); };
  for (const k of KEYS) { at(k, 0); if (k.twin) at(k, 1); }
  facs.forEach((fac, side) => { const f = FAVOUR[fac]; if (f) at({ ...f, ...SPOT, deg: 0 }, side, { fac }); });
  return out;
}
/** What is fought for, one after the other; the last one is the primary objective. */
export const GOALS = [
  { id: 'market', de: 'Basarinsel', en: 'Bazaar island', x: OP_W / 2, y: 2350, r: 450 },
  { id: 'yard', de: 'Werftinsel', en: 'Shipyard island', x: OP_W / 2, y: 6650, r: 450 },
  { id: 'north', de: 'Nordbrücke', en: 'North bridge', x: OP_W / 2, y: 1100, r: 350 },
  { id: 'south', de: 'Südbrücke', en: 'South bridge', x: OP_W / 2, y: 7900, r: 350 },
  { id: 'citadel', de: 'Zitadelle', en: 'Citadel', x: OP_W / 2, y: OP_H / 2, r: 1100, last: true },
];
/** Where the three squads of a side gather in front of their base. */
export const startOf = (team, squad) => { const y = [3100, 4500, 5900][squad]; return team ? { x: OP_W - 1900, y: OP_H - y } : { x: 1900, y }; };

/** The price of every path cell of a map (the layers of map-data.js): roads and bridges are the streets; a dirt track is narrow, so it counts no more than paving. */
export function groundCost(map) {
  const C = 20, L = map.layers, n = CELL / C, cols = Math.ceil(map.w / C), rows = Math.ceil(map.h / C), cost = new Uint8Array(cols * rows), key = (i, j) => keyOf(Math.floor(i / n), Math.floor(j / n)), street = (i, j) => { const k = key(i, j); return i >= 0 && j >= 0 && ((k in L.road && L.road[k] !== 'dirt') || k in L.bridge); };
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const k = key(i, j), p = L.plaza[k];
    cost[i * rows + j] = street(i, j) ? (street(i - 1, j) && street(i + 1, j) && street(i, j - 1) && street(i, j + 1) ? COST.road : COST.kerb) : k in L.road || p === 'mosaic' || p === 'checker' ? COST.paved : COST.land;
  }
  return cost;
}
const roll = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const bump = (d, w) => (Math.abs(d) >= w ? 0 : 0.5 + 0.5 * Math.cos((Math.PI * d) / w)); // 1 in the middle, 0 from w on

/** facs: the factions of the two bases. */
export function operationMap(facs = ['aegis', 'krasny']) {
  const map = newMap(OP_W, OP_H), r = roll(20261225); map.name = 'Stadt am Fluss'; map.sides = facs.map((fac) => ({ fac, res: {} }));
  // ---- ground: everything is painted on both banks at once (the east bank is the west bank turned round) ----
  const cell = (layer, kind, c, q) => { if (c < 0 || q < 0 || c >= COLS || q >= ROWS) return; paint(map, layer, kind, keyOf(c, q)); paint(map, layer, kind, keyOf(COLS - 1 - c, ROWS - 1 - q)); };
  const area = (layer, kind, c0, q0, c1, q1) => { for (let c = c0; c <= c1; c++) for (let q = q0; q <= q1; q++) cell(layer, kind, c, q); };
  const isle = (c, q, q0, rx, ry) => ((c - MID) / rx) ** 2 + ((q - q0) / ry) ** 2 < 1;
  const parade = (c, q) => ((c - MID) / 20) ** 4 + ((q - HALF) / 11.5) ** 4 < 1; // the island of the citadel: 4.000 x 2.300, nearly a rectangle
  const onLand = (c, q) => parade(c, q) || isle(c, q, 23, 10, 6) || isle(c, q, ROWS - 1 - 23, 10, 6);
  for (let q = 0; q < ROWS; q++) {
    const d = q - HALF, mid = MID + 2.5 * Math.sin((d / HALF) * Math.PI), half = 9 + 16 * bump(Math.max(0, Math.abs(d) - 17), 15);
    for (let c = 0; c < COLS; c++) if (Math.abs(c - mid) < half && !onLand(c, q)) cell('water', 'water', c, q);
  }
  const span = (kind, q0, q1) => { const rows = Array.from({ length: q1 - q0 + 1 }, (_, i) => q0 + i); for (let c = 55; c < COLS - 55; c++) if (rows.some((q) => keyOf(c, q) in map.layers.water)) for (const q of rows) { cell('water', 'water', c, q); cell('bridge', kind, c, q); } }; // as long as its longest row, so that its ends are straight
  span('steel', 9, 12); span('wood', 22, 24); span('stone', 43, 46); // the east half and the south come from the turn
  const road = (c0, q0, c1, q1, kind = 'aegis') => { for (let c = c0; c <= c1; c++) for (let q = q0; q <= q1; q++) if (!(keyOf(c, q) in map.layers.water)) cell('road', kind, c, q); };
  // the camp, the fields in front of the town (no two alike), the squares and parks of the town
  area('plaza', 'sand', 0, 20, 11, 76); area('plaza', 'sand', 4, 15, 9, 19); area('plaza', 'sand', 5, 77, 10, 79);
  for (const [c0, q0, c1, q1] of [[18, 15, 24, 23], [19, 24, 26, 26], [28, 14, 33, 24], [16, 30, 24, 39], [25, 33, 30, 38], [23, 49, 30, 58], [31, 52, 32, 60], [17, 64, 26, 72], [19, 73, 24, 75], [28, 67, 31, 75], [17, 1, 21, 6], [29, 1, 40, 5], [30, 85, 42, 88], [44, 1, 54, 6], [48, 83, 58, 88]]) area('plaza', 'lawn', c0, q0, c1, q1);
  area('plaza', 'cobble', 48, 13, 59, 21); area('plaza', 'lawn', 51, 47, 61, 57); area('plaza', 'sand', 39, 14, 45, 20); area('plaza', 'brick', 39, 37, 47, 41); area('plaza', 'cobble', 39, 48, 45, 53); area('plaza', 'sand', 39, 69, 45, 75); area('plaza', 'sand', 50, 68, 60, 76);
  const wet = (c, q) => keyOf(c, q) in map.layers.water, shore = (c, q) => c < MID && [1, 2, 3].some((n) => wet(c + n, q) || wet(c, q + n) || wet(c, q - n));
  for (let c = 63; c < 89; c++) for (let q = 13; q <= 76; q++) if (!wet(c, q) && !onLand(c, q)) cell('plaza', shore(c, q) ? 'cobble' : 'lawn', c, q); // the quay, and gardens behind it where the river is narrow
  for (let c = 66; c < COLS - 66; c++) for (let q = 30; q < 60; q++) if (parade(c, q)) { const u = Math.abs(c - MID), v = Math.abs(q - HALF); cell('plaza', v < 2 || (u < 8 && v < 7) || (u < 1 && v < 12) ? 'mosaic' : !parade(c + 1, q) || !parade(c - 1, q) || !parade(c, q + 1) || !parade(c, q - 1) ? 'brick' : (u >= 8 && u < 9 && v < 8) || (v >= 7 && v < 8 && u < 9) ? 'checker' : 'sand', c, q); } // the parade ground: avenues of mosaic, a rim of brick
  for (let c = 79; c <= 100; c++) for (let q = 17; q <= 29; q++) if (isle(c, q, 23, 10, 6)) cell('plaza', 'cobble', c, q);
  // the streets: three cells at least, so a column of vehicles gets through; the three roads to the bridges four. They bend and end as grown streets do, no chessboard.
  // A bend sits on a cross street: two pieces of one road never lie side by side (that would give a broader road with a stump)
  road(12, 9, 12, 12); road(16, 7, 34, 10); road(38, 9, 89, 12); // the north road
  road(12, 43, 12, 46); road(16, 41, 32, 44); road(36, 43, 68, 46); // the avenue to the citadel
  road(12, 77, 12, 80); road(16, 79, 34, 82); road(38, 77, 89, 80); // the south road
  road(13, 7, 15, 82); // along the camp
  road(35, 7, 37, 31); road(33, 32, 35, 62); road(35, 63, 37, 82); // the edge of the town
  road(38, 22, 74, 24); road(36, 33, 48, 35); road(52, 30, 59, 32); road(46, 13, 48, 21); road(49, 25, 51, 42); // the north of the town
  road(36, 55, 52, 57); road(56, 58, 61, 60); road(38, 65, 74, 67); road(47, 47, 49, 54); road(53, 47, 55, 64); road(46, 68, 48, 76); // the south
  road(60, 13, 62, 42); road(62, 47, 64, 76); road(68, 13, 70, 21); road(66, 68, 68, 76); // along the river
  for (const [c0, q0, c1, q1] of [[16, 27, 24, 28], [23, 28, 24, 31], [23, 31, 32, 32], [26, 12, 27, 27], [16, 61, 25, 62], [24, 58, 25, 61], [24, 62, 25, 63], [25, 62, 34, 63], [21, 63, 22, 76], [16, 3, 23, 4], [28, 82, 29, 89]]) road(c0, q0, c1, q1, 'dirt'); // farm tracks

  // ---- things ----
  const put = (a, x, y, deg = 0, o = {}) => {
    const A = ASSETS[a], [px, py] = A.snap ? snapped(A, deg, x, y) : [Math.round(x), Math.round(y)], i = { a, x: px, y: py, r: ((deg % 360) + 360) % 360, s: Math.floor(r() * 1e6), ...(A.floors ? { fl: o.fl ?? A.fl ?? A.floors } : {}), ...(A.fac ? { fac: facs[0], team: 0 } : {}) };
    const j = { ...i, x: OP_W - px, y: OP_H - py, r: (i.r + 180) % 360, ...(A.fac ? { fac: facs[1], team: 1 } : {}) };
    const wetAt = (q) => { if (A.col === 'house' || A.col === 'block' || A.col === 'low' || A.col === 'wall') return false; return keyOf(Math.floor(q.x / CELL), Math.floor(q.y / CELL)) in map.layers.water; };
    if (wetAt(i) || !fits(map, i)) return false;
    map.items.push(i); if (!o.once && fits(map, j)) map.items.push(j); else if (!o.once && !(j.x === i.x && j.y === i.y)) { map.items.pop(); return false; }
    return true;
  };
  const place = (a, c, q, deg = 0, o) => { const [hw, hh] = footOf(ASSETS[a], deg); if (!put(a, c * CELL + hw, q * CELL + hh, deg, o)) throw new Error(`operation map: ${a} does not fit at ${c}, ${q}`); }; // by its corner, in cells
  // the base at the edge of the field, spread out
  place('hq', 2, 42, 270); place('front', 8, 41, 0); place('fact', 2, 53, 270); place('lab', 3, 33, 270); place('oil', 3, 63, 270); place('chip', 3, 24, 270); place('sat', 3, 72, 270);
  // the buildings that count
  for (const k of keySpots(facs)) {
    if (!put(k.a, k.x, k.y, k.deg, { once: true })) throw new Error(`operation map: ${k.id} does not fit`);
    if (k.fac) for (const [a, dx, dy] of FAVOUR[k.fac].yard) put(a, k.x + (k.deg ? -dx : dx), k.y + (k.deg ? -dy : dy), k.deg, { once: true });
  }
  // the citadel on its parade ground: a gate of sabres at each end of the avenue, statues of armed (invented) rulers on both sides of it, all looking south to the camera
  const mx = OP_W / 2, my = OP_H / 2, mark = (a, x, y, deg = 0) => { for (const [px, py] of [[x, y], [OP_W - x, OP_H - y]]) if (!put(a, px, py, deg, { once: true })) throw new Error(`operation map: ${a} at ${px}, ${py}`); };
  place('citadel', 84, 40, 0, { once: true }); mark('sabreGate', mx - 1600, my, 90); mark('statueMarshal', mx - 1200, my - 450); mark('statueRebel', mx - 1200, my + 450); mark('statueEmir', mx - 800, my - 450); mark('statueLeader', mx - 800, my + 450); mark('statueRider', mx - 950, my - 900); mark('statueRider', mx - 950, my + 900);
  // the two islands of the first rounds
  place('bazaar', 87, 22, 0, { once: true }); place('sawHall', 88, 65, 0, { once: true });
  // quarters: [corner in cells, size in cells, what may stand there]. Houses stand in rows along the streets with their backs to a yard; a cell stays free towards every street
  const taken = (x, y, hw, hh, gap) => map.items.some((o) => { const O = ASSETS[o.a]; if (!['house', 'block', 'low', 'wall'].includes(O.col) && !O.snap) return false; const [ow, oh] = footOf(O, o.r); return Math.abs(o.x - x) < ow + hw + gap && Math.abs(o.y - y) < oh + hh + gap; });
  const at = (a, c, q, deg, fl, gap = CELL - 1) => { const [hw, hh] = footOf(ASSETS[a], deg), x = c * CELL + hw, y = q * CELL + hh; if (taken(x, y, hw, hh, gap)) return false; return put(a, x, y, deg, { fl }); };
  const size = (a, deg) => footOf(ASSETS[a], deg).map((v) => Math.round((2 * v) / CELL));
  const rows = (c0, q0, c1, q1, list) => {
    const W = c1 - c0 + 1, H = q1 - q0 + 1;
    for (const [side, len, depth, deg] of [['s', W, H, 0], ['n', W, H, 180], ['w', H, W, 90], ['e', H, W, 270]]) {
      let t = 0, tries = 0;
      while (t < len && tries++ < 40) {
        const [a, fl] = list[Math.floor(r() * list.length)], [w, h] = size(a, deg), along = side === 's' || side === 'n' ? w : h, deep = side === 's' || side === 'n' ? h : w;
        if (deep > Math.max(2, Math.ceil(depth / 2)) || t + along > len) continue;
        const c = side === 'w' ? c0 : side === 'e' ? c1 - w + 1 : c0 + t, q = side === 'n' ? q0 : side === 's' ? q1 - h + 1 : q0 + t;
        if (at(a, c, q, deg, fl, 0)) t += along + (r() < 0.55 ? 1 : 0); else t += 1;
      }
    }
    for (let n = 0; n < (W * H) / 9; n++) put(['leafTree', 'leafTree', 'shrub', 'clothesLine', 'bench', 'potPlants', 'bin', 'crate', 'bikes'][Math.floor(r() * 9)], (c0 + r() * W) * CELL, (q0 + r() * H) * CELL, Math.floor(r() * 360)); // the yards
  };
  const fill = (c0, q0, c1, q1, list, tries = 60) => { for (let n = 0; n < tries; n++) { const [a, fl] = list[Math.floor(r() * list.length)], deg = Math.floor(r() * 4) * 90, [w, h] = size(a, deg), c = c0 + Math.floor(r() * (c1 - c0 + 2 - w)), q = q0 + Math.floor(r() * (q1 - q0 + 2 - h)); if (c >= c0 && q >= q0 && c + w - 1 <= c1 && q + h - 1 <= q1) at(a, c, q, deg, fl); } };
  const homes = [['cottage', 2], ['cottage', 3], ['semi', 2], ['bungalow', 1], ['gardenHome', 2], ['rowHomes', 2]], old = [['house11', 2], ['house21', 3], ['house22', 2], ['riad', 2], ['clayTower', 5], ['rowClay', 3], ['house32', 3], ['terraces', 3]], town = [['modern22', 3], ['modern21', 3], ['modern32', 3], ['modern11', 3], ['tower', 6], ['slab', 4], ['courtBlock', 4]], works = [['store', 4], ['tinStore', 1], ['sawHall', 2], ['store', 3], ['tinStore', 1]], farm = [['cottage', 2], ['bungalow', 1], ['tinStore', 1], ['waterTower', 4], ['store', 2]];
  // the north: old town with the police, the hospital among the homes, towers on the avenue
  rows(39, 14, 44, 20, old); rows(39, 26, 47, 31, homes); rows(39, 37, 47, 41, town); rows(53, 26, 58, 28, homes); rows(53, 34, 58, 41, old); rows(38, 1, 47, 5, homes); rows(55, 14, 58, 20, old);
  // the south: the supermarket, dense homes, the works by the factory
  rows(39, 48, 45, 53, town); rows(39, 59, 51, 63, homes); rows(39, 69, 44, 75, works); rows(50, 69, 59, 75, works); rows(57, 62, 61, 63, [['modern11', 3]]); rows(38, 83, 46, 87, works); rows(51, 83, 66, 87, homes);
  // the quarters on the water, where the river is narrow
  rows(64, 14, 66, 20, old); rows(72, 14, 77, 20, old); rows(70, 69, 76, 75, homes); rows(55, 1, 66, 6, homes);
  for (const [c, q] of [[29, 28], [17, 47], [29, 47], [17, 74], [29, 13], [19, 11], [7, 3], [8, 84]]) fill(c, q, c + 5, q + 3, farm, 16); // lonely farms
  // the market square in the north, the park in the south
  for (const [a, c, q] of [['bazaar', 50, 14], ['bigFountain', 52, 17], ['market', 49, 18]]) at(a, c, q, 0, undefined, 0);
  for (const [a, c, q] of [['pool', 55, 51], ['pergola', 52, 49], ['obelisk', 58, 52]]) at(a, c, q, 0, undefined, 0);
  // squares and small things
  const some = (list, n, x0, y0, x1, y1, deg) => { for (let i = 0; i < n; i++) put(list[Math.floor(r() * list.length)], x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), deg ?? Math.floor(r() * 360)); };
  const clear = (x, y) => [[0, 0], [70, 0], [-70, 0], [0, 70], [0, -70]].every(([dx, dy]) => { const k = keyOf(Math.floor((x + dx) / CELL), Math.floor((y + dy) / CELL)); return !(k in map.layers.road) && !(k in map.layers.water) && !(k in map.layers.bridge); });
  const soft = (list, n, x0, y0, x1, y1) => { for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0); if (clear(x, y)) put(list[Math.floor(r() * list.length)], x, y, Math.floor(r() * 360)); } };
  const line = (a, x0, y0, x1, y1, step, deg = 0, keep = 1) => { const n = Math.floor(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) / step); for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / Math.max(1, n), y = y0 + ((y1 - y0) * i) / Math.max(1, n); if (r() < keep && clear(x, y)) put(a, x, y, deg); } };
  soft(['stall', 'stall', 'cart', 'baskets', 'jars', 'rugStand', 'sacks', 'cafe'], 60, 4900, 1350, 5900, 2150);
  soft(['bigTree', 'leafTree', 'leafTree', 'shrub', 'flowers', 'bench', 'playground', 'palm'], 90, 5150, 4750, 6150, 5750);
  // the parade ground: palms, lamps, fountains
  for (const y of [my - 250, my + 250]) for (const x of [mx - 1350, mx - 1000, mx - 700]) put('palmBed', x, y); for (const y of [my - 750, my + 750]) for (const x of [mx - 1500, mx - 1250]) put('palmBed', x, y);
  for (let x = mx - 1450; x < mx - 600; x += 240) for (const y of [my - 210, my + 210]) put('lampCartel', x, y, y < my ? 90 : 270); for (let x = mx - 1500; x < mx + 200; x += 340) for (const y of [my - 1040, my + 1040]) put('lampCartel', x, y, y < my ? 90 : 270); put('bigFountain', mx - 300, my - 850); put('bigFountain', mx - 300, my + 850);
  // avenues of trees across the open country, lamps in the town
  for (const q of [9, 43, 77]) { line('leafTree', 1700, q * CELL - 110, 3350, q * CELL - 110, 290); line('leafTree', 1700, (q + 4) * CELL + 110, 3350, (q + 4) * CELL + 110, 290); line('lampModern', 3900, q * CELL - 60, 6900, q * CELL - 60, 420, 180); line('lampModern', 3900, (q + 4) * CELL + 60, 6900, (q + 4) * CELL + 60, 420); }
  for (const q of [22, 33, 55, 65]) { line('lampKrasny', 3900, q * CELL - 60, 6100, q * CELL - 60, 480, 180); line('lampKrasny', 3900, (q + 3) * CELL + 60, 6100, (q + 3) * CELL + 60, 480); }
  for (const x of [5940, 6540]) line('cypress', x, 1500, x, 7600, 320, 0, 0.7);
  line('powerPole', 1240, 1400, 1240, 7700, 520);
  // hedges and tree rows between the fields: cover here and there, long views in between
  for (const [x0, y0, x1, y1] of [[1750, 1450, 2550, 1450], [2900, 1650, 2900, 2500], [1750, 2950, 2450, 2950], [2850, 4050, 3300, 4050], [2300, 4850, 3300, 4850], [1750, 6300, 1750, 7500], [2850, 6450, 3300, 6450], [1750, 7600, 2650, 7600]]) { line('bushes', x0, y0, x1, y1, 150, 0, 0.6); line('leafTree', x0 + 40, y0 + 40, x1 + 40, y1 + 40, 330, 0, 0.5); }
  soft(['roundBale', 'hayStack', 'roundBale', 'rocks', 'shrub', 'flowers', 'dryShrub'], 120, 1700, 1400, 3400, 4200); soft(['roundBale', 'hayStack', 'boulders', 'shrub', 'flowers', 'dryShrub'], 120, 1700, 4800, 3400, 7600);
  soft(['grove', 'leafTree', 'fir', 'boulders', 'shrub'], 40, 1700, 1400, 3400, 7600); soft(['sandbags', 'bagWall', 'woodFence', 'trough', 'cart', 'carWreck'], 36, 1700, 1400, 3400, 7600);
  // woods along the edges of the field
  soft(['woods', 'woods', 'leafTree', 'fir', 'fir', 'shrub', 'boulders', 'roundBale'], 260, 100, 40, 7800, 760); soft(['woods', 'woods', 'leafTree', 'fir', 'shrub', 'boulders', 'powerPole'], 260, 100, 8240, 7800, 8960);
  // the streets and squares of the town
  soft(['cafe', 'planter', 'bench', 'potPlants', 'kiosk', 'bikes', 'bin', 'flowerBox'], 90, 3800, 1350, 6000, 4200); soft(['planter', 'bin', 'trash', 'bench', 'bikes', 'cafe', 'leafTree'], 90, 3800, 4700, 6200, 7600);
  soft(['container', 'palletStack', 'oilDrums', 'crateStack', 'barrelRow', 'cargo', 'crateRow', 'tyrePile'], 60, 3900, 6850, 6000, 7600);
  soft(['cafe', 'bench', 'lampCartel', 'planter', 'datePalm', 'palm', 'flowers'], 90, 6350, 3500, 7400, 5500); // the quay
  soft(['leafTree', 'leafTree', 'palm', 'flowers', 'bench', 'shrub', 'planter'], 60, 6350, 1350, 7600, 3150); soft(['leafTree', 'palm', 'flowers', 'bench', 'shrub', 'cafe', 'planter'], 60, 6350, 5850, 7600, 7600);
  for (const [x, y] of [[4550, 5000], [5550, 3950]]) if (put('parking', x, y)) for (const [dx, dy] of [[-70, -80], [70, -80], [-70, 80]]) put('car', x + dx, y + dy, 90); // and cars only on the car parks
  soft(['sandbags', 'bagWall', 'ammoBoxes', 'jerrycans', 'floodlight', 'bagNest', 'campTable', 'cargo'], 70, 800, 2100, 1150, 7500);
  soft(['palm', 'stall', 'jars', 'baskets', 'rugStand', 'crateStack', 'barrels'], 70, 8150, 1850, 9850, 2850); // the islands (the turn gives the shipyard the same)
  some(['bagWall', 'hedgehog', 'bagNest', 'ammoBoxes', 'debris'], 14, 6200, 3700, 6450, 5300); soft(['datePalm', 'potPlants', 'ammoBoxes', 'planter'], 30, mx - 1800, my - 1100, mx + 100, my + 1100);
  for (let q = 0; q < ROWS; q++) for (let c = 55; c < 90; c++) if (!(keyOf(c, q) in map.layers.water) && keyOf(c + 1, q) in map.layers.water && !(keyOf(c + 1, q) in map.layers.bridge)) { const x = (c + 0.55 + r() * 0.3) * CELL, y = (q + r()) * CELL; if (!(keyOf(c, q) in map.layers.road) && !(keyOf(c, q) in map.layers.bridge)) put(['boulders', 'grass', 'rocks', 'shrub', 'palm'][Math.floor(r() * 5)], x, y, Math.floor(r() * 360)); } // the edge of the river
  return map;
}
export { cellOf };
