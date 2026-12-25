// op-map.js - the map of the mode "Operation" (docs/features/operation.md): a town on both banks of a river, the citadel on an island in the middle. Pure data in the format of the map editor (map-data.js):
// it can be opened and changed there. Only the west bank is written down, the east bank is the same turned by 180 degrees round the citadel, so both sides have the same ways and distances.
import { ASSETS, footOf } from './map-assets.js';
import { CELL, newMap, keyOf, cellOf, paint, fits, snapped } from './map-data.js';

export const OP_W = 14000, OP_H = 6000;
const COLS = OP_W / CELL, ROWS = OP_H / CELL, MID = (COLS - 1) / 2, HALF = (ROWS - 1) / 2;
/** The buildings that help in the next round (what they give: op.js GIFTS). a: asset, c/q: its corner in cells on the west bank, deg: turn, secs: how long a side has to be alone there.
 *  twin: stands on both banks. The two others stand only once: far from every goal and slow to take (Bene 25.12.2026: the map may be uneven). */
export const KEYS = [
  { id: 'hospital', a: 'hospital', c: 26, q: 22, deg: 0, twin: true, secs: 3 }, { id: 'market', a: 'supermarket', c: 26, q: 32, deg: 180, twin: true, secs: 3 }, { id: 'depot', a: 'logistics', c: 37, q: 33, deg: 270, twin: true, secs: 3 },
  { id: 'police', a: 'police', c: 27, q: 9, deg: 0, twin: true, secs: 3 }, { id: 'factory', a: 'factory', c: 26, q: 46, deg: 180, twin: true, secs: 3 },
  { id: 'foundry', a: 'foundry', c: 37, q: 55, deg: 180, secs: 20 }, { id: 'inn', a: 'caravanserai', c: 99, q: 1, deg: 0, secs: 20 },
];
/** The favourite of a faction (Bene 25.12.2026): anybody can take it, only this faction gets the full gift, so the other side can guess where it will go. The west side has its own in the far north of its bank, the east side in the far south.
 *  yard: what lies round it [asset, dx, dy]. */
export const FAVOUR = {
  krasny: { id: 'fuel', a: 'fuelStation', yard: [['oilDrums', -210, -60], ['jerrycans', -200, 0], ['barrelRow', -230, 70], ['oilDrums', 200, 60], ['barrels', 220, -10], ['billboard', 230, 110]] },
  aegis: { id: 'relay', a: 'clockTower', yard: [['powerPole', -110, -70], ['powerPole', 110, -70], ['floodlight', -110, 70], ['floodlight', 110, 70], ['ammoBoxes', -90, 0], ['cargo', 150, 10]] },
  cartel: { id: 'cityhall', a: 'townhall', yard: [['flowers', -230, -60], ['flowers', 230, -60], ['cypress', -230, 40], ['cypress', 230, 40], ['bench', -60, 130], ['bench', 60, 130]] },
  freedom: { id: 'scrapyard', a: 'tinStore', yard: [['carWreck', -170, -50], ['carWreck', -170, 40], ['carWreck', 170, 20], ['tyrePile', 150, -60], ['debris', -20, 160], ['palletStack', 130, 90]] },
};
const SPOT = { c: 37, q: 2, secs: 8 };
/** Every key building of a map for these two factions: { id, key, a, x, y, deg, secs, fac: whose favourite it is }. Always the same order, the same building has the same id. */
export function keySpots(facs) {
  const out = [], at = (k, side, more) => { const [hw, hh] = footOf(ASSETS[k.a], k.deg), x = k.c * CELL + hw, y = k.q * CELL + hh; out.push({ id: k.id + side, key: k.id, a: k.a, x: side ? OP_W - x : x, y: side ? OP_H - y : y, deg: (k.deg + side * 180) % 360, secs: k.secs, ...more }); };
  for (const k of KEYS) { at(k, 0); if (k.twin) at(k, 1); }
  facs.forEach((fac, side) => { const f = FAVOUR[fac]; if (f) at({ ...f, ...SPOT, deg: 0 }, side, { fac }); });
  return out;
}
/** What is fought for, one after the other; the last one is the primary objective. */
export const GOALS = [
  { id: 'market', de: 'Basarinsel', en: 'Bazaar island', x: OP_W / 2, y: 1550, r: 380 },
  { id: 'yard', de: 'Werftinsel', en: 'Shipyard island', x: OP_W / 2, y: 4450, r: 380 },
  { id: 'north', de: 'Nordbrücke', en: 'North bridge', x: OP_W / 2, y: 700, r: 300 },
  { id: 'south', de: 'Südbrücke', en: 'South bridge', x: OP_W / 2, y: 5300, r: 300 },
  { id: 'citadel', de: 'Zitadelle', en: 'Citadel', x: OP_W / 2, y: 3000, r: 1000, last: true },
];
/** Where the three squads of a side gather in front of their base. */
export const startOf = (team, squad) => { const y = [1900, 3000, 4100][squad]; return team ? { x: OP_W - 1450, y: OP_H - y } : { x: 1450, y }; };

const roll = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const bump = (d, w) => (Math.abs(d) >= w ? 0 : 0.5 + 0.5 * Math.cos((Math.PI * d) / w)); // 1 in the middle, 0 from w on

/** facs: the factions of the two bases. */
export function operationMap(facs = ['aegis', 'krasny']) {
  const map = newMap(OP_W, OP_H), r = roll(20261225); map.name = 'Stadt am Fluss'; map.sides = facs.map((fac) => ({ fac, res: {} }));
  // ---- ground: everything is painted on both banks at once ----
  const cell = (layer, kind, c, q) => { if (c < 0 || q < 0 || c >= COLS || q >= ROWS) return; paint(map, layer, kind, keyOf(c, q)); paint(map, layer, kind, keyOf(COLS - 1 - c, ROWS - 1 - q)); };
  const area = (layer, kind, c0, q0, c1, q1) => { for (let c = c0; c <= c1; c++) for (let q = q0; q <= q1; q++) cell(layer, kind, c, q); };
  const isle = (c, q, q0, rx, ry) => ((c - MID) / rx) ** 2 + ((q - q0) / ry) ** 2 < 1;
  const parade = (c, q) => ((c - MID) / 17) ** 4 + ((q - HALF) / 9.9) ** 4 < 1; // the island of the citadel: 3.400 x 2.000, nearly a rectangle
  const onLand = (c, q) => parade(c, q) || isle(c, q, 15, 8.2, 3.4) || isle(c, q, ROWS - 1 - 15, 8.2, 3.4);
  for (let q = 0; q < ROWS; q++) {
    const d = q - HALF, mid = MID + 2.4 * Math.sin((d / HALF) * Math.PI), half = 5 + 17 * bump(Math.max(0, Math.abs(d) - 11), 11);
    for (let c = 0; c < COLS; c++) if (Math.abs(c - mid) < half && !onLand(c, q)) cell('water', 'water', c, q);
  }
  const span = (kind, q0, q1) => { const rows = Array.from({ length: q1 - q0 + 1 }, (_, i) => q0 + i); for (let c = 44; c < COLS - 44; c++) if (rows.some((q) => keyOf(c, q) in map.layers.water)) for (const q of rows) { cell('water', 'water', c, q); cell('bridge', kind, c, q); } }; // as long as its longest row, so that its ends are straight
  span('steel', 5, 8); span('wood', 14, 16); span('stone', 28, 31); // the east half and the south come from the turn
  const road = (c0, q0, c1, q1, kind = 'aegis') => { for (let c = c0; c <= c1; c++) for (let q = q0; q <= q1; q++) if (!(keyOf(c, q) in map.layers.water)) cell('road', kind, c, q); };
  // paving under the quarters, then the streets over it
  area('plaza', 'sand', 0, 9, 9, 50); area('plaza', 'lawn', 13, 8, 21, 13); area('plaza', 'lawn', 13, 16, 21, 27); area('plaza', 'lawn', 13, 32, 21, 43);
  area('plaza', 'cobble', 24, 8, 32, 13); area('plaza', 'lawn', 24, 16, 32, 27); area('plaza', 'cobble', 24, 32, 32, 43); area('plaza', 'brick', 35, 8, 43, 13); area('plaza', 'sand', 35, 16, 43, 27); area('plaza', 'brick', 35, 32, 43, 43);
  const wet = (c, q) => keyOf(c, q) in map.layers.water, shore = (c, q) => c < MID && [1, 2, 3].some((n) => wet(c + n, q) || wet(c, q + n) || wet(c, q - n));
  for (let c = 45; c <= 66; c++) for (let q = 8; q <= 51; q++) if (!wet(c, q) && !onLand(c, q)) cell('plaza', shore(c, q) || (q > 16 && q < 43) ? 'cobble' : 'lawn', c, q); // the quay, and gardens behind it where the river is narrow
  for (let c = 52; c < COLS - 52; c++) for (let q = 20; q < 40; q++) if (parade(c, q)) { const u = Math.abs(c - MID), v = Math.abs(q - HALF); cell('plaza', v < 2 || (u < 7 && v < 6) || (u < 1 && v < 10) ? 'mosaic' : !parade(c + 1, q) || !parade(c - 1, q) || !parade(c, q + 1) || !parade(c, q - 1) ? 'brick' : (u >= 7 && u < 8 && v < 7) || (v >= 6 && v < 7 && u < 8) ? 'checker' : 'sand', c, q); } // the parade ground: avenues of mosaic, a rim of brick
  for (let c = 60; c <= 79; c++) for (let q = 12; q <= 18; q++) if (isle(c, q, 15, 8.2, 3.4)) cell('plaza', 'cobble', c, q);
  road(10, 28, 51, 31); road(10, 6, 66, 7); road(10, 14, 59, 15); road(10, 44, 59, 45); road(10, 52, 66, 53); // from the base to the crossings
  road(11, 6, 12, 53); road(22, 6, 23, 53); road(33, 6, 34, 53); road(44, 6, 44, 53, 'krasny'); // across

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
  // the base at the edge of the field
  place('hq', 1, 27, 270); place('front', 6, 26, 0); place('fact', 1, 34, 270); place('lab', 1, 21, 270); place('oil', 1, 41, 270); place('chip', 1, 15, 270); place('sat', 1, 47, 270);
  // the buildings that count
  for (const k of keySpots(facs)) {
    if (!put(k.a, k.x, k.y, k.deg, { once: true })) throw new Error(`operation map: ${k.id} does not fit`);
    if (k.fac) for (const [a, dx, dy] of FAVOUR[k.fac].yard) put(a, k.x + (k.deg ? -dx : dx), k.y + (k.deg ? -dy : dy), k.deg, { once: true });
  }
  // the citadel on its parade ground: a gate of sabres at each end of the avenue, statues of armed (invented) rulers on both sides of it, all looking south to the camera
  const mark = (a, x, y, deg = 0) => { for (const [px, py] of [[x, y], [OP_W - x, OP_H - y]]) if (!put(a, px, py, deg, { once: true })) throw new Error(`operation map: ${a} at ${px}, ${py}`); };
  place('citadel', 64, 25, 0, { once: true }); mark('sabreGate', 5450, 3000, 90); mark('statueMarshal', 5800, 2600); mark('statueRebel', 5800, 3400); mark('statueEmir', 6200, 2600); mark('statueLeader', 6200, 3400); mark('statueRider', 6050, 2200); mark('statueRider', 6050, 3800);
  // the two islands of the first rounds
  place('bazaar', 67, 14, 0, { once: true }); place('sawHall', 68, 43, 0, { once: true });
  // quarters: [corner in cells, size in cells, what may stand there]
  const fill = (c0, q0, c1, q1, list, tries = 60) => { for (let n = 0; n < tries; n++) { const [a, fl] = list[Math.floor(r() * list.length)], A = ASSETS[a], deg = Math.floor(r() * 4) * 90, [hw, hh] = footOf(A, deg), w = (2 * hw) / CELL, h = (2 * hh) / CELL, c = c0 + Math.floor(r() * (c1 - c0 + 2 - w)), q = q0 + Math.floor(r() * (q1 - q0 + 2 - h)); if (c < c0 || q < q0 || c + w - 1 > c1 || q + h - 1 > q1) continue; const x = c * CELL + hw, y = q * CELL + hh; if (map.items.some((o) => { const O = ASSETS[o.a]; if (!['house', 'block', 'low', 'wall'].includes(O.col) && !O.snap) return false; const [ow, oh] = footOf(O, o.r); return Math.abs(o.x - x) < ow + hw + CELL - 1 && Math.abs(o.y - y) < oh + hh + CELL - 1; })) continue; put(a, x, y, deg, { fl }); } };
  const homes = [['cottage', 2], ['cottage', 3], ['semi', 2], ['bungalow', 1], ['gardenHome', 2], ['rowHomes', 2]], old = [['house11', 2], ['house21', 3], ['house22', 2], ['riad', 2], ['clayTower', 5], ['rowClay', 3], ['house32', 3], ['terraces', 3]], town = [['modern22', 3], ['modern21', 3], ['modern32', 3], ['tower', 6], ['slab', 4], ['courtBlock', 4]], works = [['store', 4], ['tinStore', 1], ['sawHall', 2], ['store', 3], ['tinStore', 1]];
  fill(14, 8, 20, 13, homes); fill(14, 17, 20, 26, homes, 110); fill(14, 33, 20, 42, homes, 110); fill(24, 17, 32, 20, [['modern22', 3], ['school', 2], ['modern21', 2]], 30); fill(24, 39, 32, 42, town, 50);
  fill(36, 8, 42, 13, town, 60); fill(36, 17, 42, 26, old, 130); fill(35, 39, 42, 43, works, 60); fill(35, 47, 42, 50, works, 60); fill(14, 47, 20, 50, works, 60); fill(24, 1, 32, 4, homes, 40); fill(42, 55, 43, 58, [['store', 3], ['tinStore', 1]], 20); fill(42, 1, 43, 4, homes, 30); fill(14, 55, 20, 58, [['store', 2], ['tinStore', 1]], 20); fill(24, 55, 35, 58, [['cottage', 2], ['bungalow', 1], ['waterTower', 4], ['tinStore', 1]], 50);
  fill(46, 9, 55, 12, homes, 60); fill(46, 47, 60, 50, [['cottage', 2], ['bungalow', 1], ['gardenHome', 2], ['modern22', 3], ['riad', 2]], 70); fill(47, 1, 58, 4, homes, 50); fill(46, 55, 60, 58, [['store', 3], ['tinStore', 1], ['cottage', 2]], 50);
  // squares and small things
  const some = (list, n, x0, y0, x1, y1, deg) => { for (let i = 0; i < n; i++) put(list[Math.floor(r() * list.length)], x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), deg ?? Math.floor(r() * 360)); };
  const clear = (x, y) => { const k = keyOf(Math.floor(x / CELL), Math.floor(y / CELL)); return !(k in map.layers.road) && !(k in map.layers.water) && !(k in map.layers.bridge); };
  const soft = (list, n, x0, y0, x1, y1) => { for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0); if (clear(x, y)) put(list[Math.floor(r() * list.length)], x, y, Math.floor(r() * 360)); } };
  for (const [a, x, y] of [['bigFountain', 3000, 2100], ['obelisk', 4650, 2550], ['obelisk', 4650, 3450], ['flowerBed', 4700, 2150], ['flowerBed', 4700, 3850]]) put(a, x, y);
  for (const y of [2750, 3250]) for (const x of [5650, 6000, 6300]) put('palmBed', x, y); for (const y of [2350, 3650]) for (const x of [5550, 5750]) put('palmBed', x, y); // the parade ground: palms, lamps, fountains
  for (let x = 5550; x < 6350; x += 200) for (const y of [2790, 3210]) put('lampCartel', x, y, y < 3000 ? 90 : 270); for (let x = 5500; x < 7000; x += 300) for (const y of [2065, 3935]) put('lampCartel', x, y, y < 3000 ? 90 : 270); put('bigFountain', 6700, 2200); put('bigFountain', 6700, 3800);
  for (let x = 1250; x < 5000; x += 250) { for (const y of [2770, 3230]) if (clear(x, y - 0)) put('lampAegis', x, y, y < 3000 ? 180 : 0); else if (clear(x, y + (y < 3000 ? -40 : 40))) put('lampAegis', x, y + (y < 3000 ? -40 : 40), y < 3000 ? 180 : 0); }
  for (let x = 1300; x < 5300; x += 330) for (const [y, a] of [[570, 'lampModern'], [830, 'lampModern'], [1370, 'lampModern'], [1630, 'lampModern'], [4370, 'lampKrasny'], [4630, 'lampKrasny'], [5170, 'lampKrasny'], [5430, 'lampKrasny']]) if (clear(x, y)) put(a, x, y, y % 1000 < 500 ? 180 : 0);
  for (let y = 900; y < 5200; y += 210) for (const x of [1075, 1330, 2175, 2430, 3275, 3530]) if (clear(x, y) && r() < 0.75) put(y > 3200 && x > 2000 ? 'leafTree' : y < 1700 || x < 1500 ? 'leafTree' : 'cypress', x, y); // rows of trees along the streets
  for (let x = 1350; x < 5000; x += 95) for (const y of [2835, 3165]) if (r() < 0.2) put('car', x, y, y < 3000 ? 180 : 0); // parked at the kerb of the boulevard
  for (let y = 900; y < 5200; y += 100) for (const x of [1128, 1272, 2228, 2372, 3328, 3472]) if (r() < 0.12) put('car', x, y, 90);
  soft(['leafTree', 'leafTree', 'shrub', 'flowers', 'hedge', 'bushes', 'bench', 'playground', 'grill', 'bikes', 'bin'], 210, 1320, 820, 2180, 4380); soft(['leafTree', 'fir', 'bench', 'flowers', 'shrub', 'bigTree'], 60, 2420, 1620, 3280, 2780);
  soft(['cafe', 'planter', 'bench', 'potPlants', 'kiosk', 'bikes', 'bin', 'flowerBox'], 70, 2420, 820, 4380, 1380); soft(['planter', 'bin', 'trash', 'bench', 'bikes', 'cafe'], 45, 2420, 3230, 3280, 4380);
  soft(['jars', 'sacks', 'baskets', 'rugStand', 'stall', 'cart', 'palm', 'datePalm', 'potPlants', 'clothesLine', 'lantern', 'clayOven'], 150, 3520, 1620, 4400, 2780); soft(['container', 'palletStack', 'oilDrums', 'crateStack', 'barrelRow', 'cargo', 'crateRow', 'tyrePile'], 90, 3520, 3230, 4400, 5150); soft(['container', 'palletStack', 'oilDrums', 'barrels', 'cargo', 'jerrycans'], 60, 1320, 4620, 3280, 5150);
  soft(['cafe', 'bench', 'lampCartel', 'planter', 'datePalm', 'palm'], 80, 4500, 1720, 5300, 4280); // the quay
  soft(['leafTree', 'leafTree', 'palm', 'flowers', 'bench', 'shrub', 'planter', 'lampModern'], 90, 4520, 820, 6300, 1380); soft(['leafTree', 'palm', 'flowers', 'bench', 'shrub', 'cafe', 'planter'], 90, 4520, 4620, 6500, 5180); // gardens by the water
  soft(['woods', 'leafTree', 'fir', 'fir', 'shrub', 'boulders', 'grass', 'roundBale', 'flowers'], 280, 1000, 40, 6500, 560); soft(['woods', 'leafTree', 'fir', 'shrub', 'boulders', 'grass', 'roundBale', 'powerPole'], 280, 1000, 5450, 6500, 5960);
  soft(['sandbags', 'bagWall', 'ammoBoxes', 'jerrycans', 'floodlight', 'bagNest', 'campTable', 'cargo'], 60, 620, 950, 1000, 5050);
  for (const [y0, y1] of [[1250, 1850]]) soft(['palm', 'stall', 'jars', 'baskets', 'rugStand', 'crateStack', 'barrels'], 44, 6150, y0, 7000, y1); // the islands (the turn gives the shipyard the same)
  some(['bagWall', 'hedgehog', 'bagNest', 'ammoBoxes', 'debris'], 12, 4900, 2400, 5150, 3600); soft(['datePalm', 'potPlants', 'ammoBoxes', 'planter'], 26, 5450, 2060, 6350, 3940);
  for (let q = 0; q < ROWS; q++) for (let c = 44; c < 68; c++) if (!(keyOf(c, q) in map.layers.water) && keyOf(c + 1, q) in map.layers.water && !(keyOf(c + 1, q) in map.layers.bridge)) { const x = (c + 0.55 + r() * 0.3) * CELL, y = (q + r()) * CELL; if (clear(x, y)) put(['boulders', 'grass', 'rocks', 'shrub', 'palm'][Math.floor(r() * 5)], x, y, Math.floor(r() * 360)); } // the edge of the river
  return map;
}
export { cellOf };
