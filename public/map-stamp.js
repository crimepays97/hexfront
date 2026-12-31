// map-stamp.js - groups of things a player keeps as an asset of their own (map editor, tab "Eigene", Bene 31.12.2026; docs/features/map-editor.md):
// what lies in a rectangle of a map is cut out (buildings and scenery, water, bridges, roads, paving, curved roads, painted ground), kept under a name
// and set down again anywhere, turned in quarters. No DOM: the editor keeps the groups in the browser (wf_stamps) and draws their little pictures with stampDraw.
//   A group: { v: 1, w, h, items: [{ a, x, y, r, s, … }], layers: { water: { key: kind }, … }, roads?: [{ k, n, p, c?, h? }], g?: [i, j, m1, m2, s1, s2, …] }
//   x, y from its top left corner; key = column * 1000 + row of a cell in it; g: the painted points (one every GP), column and row in the group, two materials and their shares.
// Units and heights are not part of a group (a building levels the ground under it when it is set down).
import { ASSETS, LAYERS } from './map-assets.js';
import { CELL, LIM, keyOf, cellOf, fits, paint } from './map-data.js';
import { GP, BLOCK, SPAN, FULL, GROUNDS, unpack, pack } from './map-ground.js';

export const STAMP = { v: 1, max: 4000, many: 60, name: 30 }; // the longest side of a group, how many a browser keeps, the length of a name
const N = BLOCK * BLOCK, fin = Number.isFinite, ORDER = ['water', 'bridge', 'road', 'plaza'];
const inBox = (x, y, w, h) => x >= 0 && y >= 0 && x <= w && y <= h;

/** The rectangle between two points on the lines of the cells, inside the map and not larger than a group may be: [x0, y0, x1, y1]. */
export function stampRect(map, a, b) {
  const lo = (v, max) => Math.max(0, Math.min(max, Math.floor(v / CELL) * CELL)), hi = (v, max) => Math.max(0, Math.min(max, Math.ceil(v / CELL) * CELL));
  const x0 = lo(Math.min(a[0], b[0]), map.w), y0 = lo(Math.min(a[1], b[1]), map.h);
  return [x0, y0, Math.min(hi(Math.max(a[0], b[0]), map.w), x0 + STAMP.max), Math.min(hi(Math.max(a[1], b[1]), map.h), y0 + STAMP.max)];
}
/** What lies in the rectangle, as a group, or null when there is nothing. An item belongs to it with its middle, a curved road when all of it lies inside. */
export function cutStamp(map, [x0, y0, x1, y1]) {
  const w = x1 - x0, h = y1 - y0; if (!(w >= CELL && h >= CELL)) return null;
  const out = { v: STAMP.v, w, h, items: [], layers: {} };
  for (const i of map.items) if (i.x >= x0 && i.y >= y0 && i.x < x1 && i.y < y1) out.items.push({ ...structuredClone(i), x: i.x - x0, y: i.y - y0 });
  const c0 = x0 / CELL, r0 = y0 / CELL, cols = w / CELL, rows = h / CELL; let cells = 0;
  for (const layer of ORDER) { const from = map.layers[layer] ?? {}, to = {}; for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) { const k = from[keyOf(c0 + c, r0 + r)]; if (k !== undefined) { to[keyOf(c, r)] = k; cells++; } } if (Object.keys(to).length) out.layers[layer] = to; }
  const move = (p) => p.map(([x, y]) => [x - x0, y - y0]), inside = (p) => p.every(([x, y]) => x >= x0 && y >= y0 && x <= x1 && y <= y1);
  const roads = (map.roads ?? []).filter((q) => inside(q.p) && (!q.c || inside(q.c))).map((q) => ({ ...structuredClone(q), p: move(q.p), ...(q.c ? { c: move(q.c) } : {}) }));
  if (roads.length) out.roads = roads;
  const g = [], blocks = new Map(), at = (key) => { if (!blocks.has(key)) blocks.set(key, unpack(map.ground?.[key])); return blocks.get(key); };
  if (map.ground) for (let j = 0; j < h / GP; j++) for (let i = 0; i < w / GP; i++) {
    const gi = x0 / GP + i, gj = y0 / GP + j, a = at(Math.floor(gi / BLOCK) * 1000 + Math.floor(gj / BLOCK)); if (!a) continue;
    const n = (gj % BLOCK) * BLOCK + (gi % BLOCK); if (a[n] || a[N + n]) g.push(i, j, a[n], a[N + n], a[2 * N + n], a[3 * N + n]);
  }
  if (g.length) out.g = g;
  return out.items.length || cells || roads.length || g.length ? out : null;
}
/** A group as it may be kept and set down, or null: unknown pieces fall away, a broken one is none. */
export function cleanStamp(s) {
  if (!s || typeof s !== 'object' || !fin(s.w) || !fin(s.h) || s.w < CELL || s.h < CELL || s.w > STAMP.max || s.h > STAMP.max || s.w % CELL || s.h % CELL) return null;
  const out = { v: STAMP.v, w: s.w, h: s.h, items: [], layers: {} };
  for (const i of Array.isArray(s.items) ? s.items : []) if (i && ASSETS[i.a] && fin(i.x) && fin(i.y) && inBox(i.x, i.y, s.w, s.h) && out.items.length < LIM.items) out.items.push({ ...i, r: fin(i.r) ? ((Math.round(i.r) % 360) + 360) % 360 : 0, s: fin(i.s) ? i.s : 1 });
  for (const layer of ORDER) { const to = {}; for (const [key, kind] of Object.entries(s.layers?.[layer] ?? {})) { const [c, r] = cellOf(+key); if (LAYERS[layer][kind] && c >= 0 && r >= 0 && c < s.w / CELL && r < s.h / CELL) to[keyOf(c, r)] = kind; } if (Object.keys(to).length) out.layers[layer] = to; }
  const pts = (p) => Array.isArray(p) && p.length >= 2 && p.every((q) => Array.isArray(q) && fin(q[0]) && fin(q[1]) && inBox(q[0], q[1], s.w, s.h));
  const roads = (Array.isArray(s.roads) ? s.roads : []).filter((q) => q && LAYERS.road[q.k] && fin(q.n) && pts(q.p) && (q.c === undefined || (pts(q.c) && Array.isArray(q.h)))).slice(0, LIM.roads);
  if (roads.length) out.roads = roads.map((q) => ({ k: q.k, n: q.n, p: q.p.map(([x, y]) => [x, y]), ...(q.c ? { c: q.c.map(([x, y]) => [x, y]), h: q.h.filter((v) => Number.isInteger(v)) } : {}) }));
  if (Array.isArray(s.g) && s.g.length % 6 === 0) {
    const g = [], ok = (m, sh) => Number.isInteger(m) && m >= 0 && m <= GROUNDS.length && Number.isInteger(sh) && sh >= 0 && sh <= FULL;
    for (let n = 0; n < s.g.length; n += 6) { const [i, j, m1, m2, s1, s2] = s.g.slice(n, n + 6); if (Number.isInteger(i) && Number.isInteger(j) && i >= 0 && j >= 0 && i < s.w / GP && j < s.h / GP && ok(m1, s1) && ok(m2, s2) && s1 + s2 <= FULL) g.push(i, j, m1, m2, s1, s2); }
    if (g.length) out.g = g;
  }
  return out.items.length || Object.keys(out.layers).length || out.roads || out.g ? out : null;
}
/** The group turned a quarter to the right (as the items of a map turn: r + 90). */
export function turnStamp(s) {
  const h = s.h, P = ([x, y]) => [h - y, x], out = { v: s.v, w: s.h, h: s.w, items: s.items.map((i) => { const [x, y] = P([i.x, i.y]); return { ...structuredClone(i), x, y, r: (i.r + 90) % 360 }; }), layers: {} };
  for (const [layer, cells] of Object.entries(s.layers)) { const to = {}; for (const [key, kind] of Object.entries(cells)) { const [c, r] = cellOf(+key); to[keyOf(h / CELL - 1 - r, c)] = kind; } out.layers[layer] = to; }
  if (s.roads) out.roads = s.roads.map((q) => ({ ...structuredClone(q), p: q.p.map(P), ...(q.c ? { c: q.c.map(P) } : {}) }));
  if (s.g) { out.g = []; for (let n = 0; n < s.g.length; n += 6) out.g.push(h / GP - 1 - s.g[n + 1], s.g[n], s.g[n + 2], s.g[n + 3], s.g[n + 4], s.g[n + 5]); }
  return out;
}
/** Where the top left corner of a group lands for the pointer at (x, y): its middle under the pointer, on the lines of the cells. */
export const stampAt = (s, x, y) => [Math.round((x - s.w / 2) / CELL) * CELL, Math.round((y - s.h / 2) / CELL) * CELL];
/** The map with the group set down at (x0, y0), or null when it has no room there: all of it has to lie on the map, and every item has to fit (all or nothing).
 *  The map itself is not touched. Water of the group does not go under a building that stands there already, the rest of the ground is painted over. */
export function pasteStamp(map, s, x0, y0) {
  if (x0 % CELL || y0 % CELL || x0 < 0 || y0 < 0 || x0 + s.w > map.w || y0 + s.h > map.h) return null;
  if (map.items.length + s.items.length > LIM.items || (map.roads?.length ?? 0) + (s.roads?.length ?? 0) > LIM.roads) return null;
  const m = structuredClone(map), c0 = x0 / CELL, r0 = y0 / CELL;
  for (const layer of ORDER) for (const [key, kind] of Object.entries(s.layers[layer] ?? {})) { const [c, r] = cellOf(+key); paint(m, layer, kind, keyOf(c0 + c, r0 + r)); } // the ground first: a building of the group stands on its paving, not in its water
  for (const i of s.items) { const q = { ...structuredClone(i), x: i.x + x0, y: i.y + y0 }; if (!fits(m, q)) return null; m.items.push(q); }
  if (s.roads) { m.roads ??= []; for (const q of s.roads) m.roads.push({ ...structuredClone(q), p: q.p.map(([x, y]) => [x + x0, y + y0]), ...(q.c ? { c: q.c.map(([x, y]) => [x + x0, y + y0]) } : {}) }); }
  if (s.g) {
    const blocks = new Map(), at = (key) => { if (!blocks.has(key)) blocks.set(key, unpack(m.ground?.[key]) ?? new Uint8Array(4 * N)); return blocks.get(key); };
    for (let n = 0; n < s.g.length; n += 6) { const gi = x0 / GP + s.g[n], gj = y0 / GP + s.g[n + 1], a = at(Math.floor(gi / BLOCK) * 1000 + Math.floor(gj / BLOCK)), k = (gj % BLOCK) * BLOCK + (gi % BLOCK); a[k] = s.g[n + 2]; a[N + k] = s.g[n + 3]; a[2 * N + k] = s.g[n + 4]; a[3 * N + k] = s.g[n + 5]; }
    m.ground ??= {}; for (const [key, a] of blocks) m.ground[key] = pack(a);
  }
  return m;
}
/** The boxes of a group for the ghost under the pointer: [x, y, half width, half height] of its frame and of its solid items (at most `most`). */
export function stampBoxes(s, x0, y0, most = 120) {
  const out = [[x0 + s.w / 2, y0 + s.h / 2, s.w / 2, s.h / 2]];
  for (const i of s.items) { if (out.length > most) break; const a = ASSETS[i.a], q = Math.round(i.r / 90) % 2, hw = (q ? a.h : a.w) / 2, hh = (q ? a.w : a.h) / 2; if (hw >= 20 && hh >= 20) out.push([x0 + i.x, y0 + i.y, hw, hh]); }
  return out;
}

const TONE = { water: '#2c6670', bridge: '#8a7a64', road: '#4b4b4d', plaza: '#b7a487' }, ITEM = { house: '#d9c9a8', block: '#c8b48c', low: '#9c8f7a', wall: '#8d8577' };
/** The little picture of a group, seen from above, on a 2D canvas context of `size` pixels (the editor makes the canvas). */
export function stampDraw(g, s, size) {
  const k = (size - 8) / Math.max(s.w, s.h), ox = (size - s.w * k) / 2, oy = (size - s.h * k) / 2, X = (x) => ox + x * k, Y = (y) => oy + y * k;
  g.clearRect(0, 0, size, size); g.fillStyle = '#c2a878'; g.fillRect(ox, oy, s.w * k, s.h * k);
  if (s.g) for (let n = 0; n < s.g.length; n += 6) { const m = s.g[n + 4] >= s.g[n + 5] ? s.g[n + 2] : s.g[n + 3], t = GROUNDS[m - 1]; if (!t) continue; g.globalAlpha = Math.min(1, (s.g[n + 4] + s.g[n + 5]) / FULL); g.fillStyle = t.tone; g.fillRect(X(s.g[n] * GP), Y(s.g[n + 1] * GP), GP * k + 0.6, GP * k + 0.6); }
  g.globalAlpha = 1;
  for (const layer of ['plaza', 'water', 'road', 'bridge']) { g.fillStyle = TONE[layer]; for (const key of Object.keys(s.layers[layer] ?? {})) { const [c, r] = cellOf(+key); g.fillRect(X(c * CELL), Y(r * CELL), CELL * k + 0.6, CELL * k + 0.6); } }
  g.strokeStyle = TONE.road; g.lineCap = g.lineJoin = 'round';
  for (const q of s.roads ?? []) { g.lineWidth = Math.max(1.5, (82 + (q.n - 1) * CELL) * k); g.beginPath(); q.p.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.stroke(); }
  for (const i of s.items) {
    const a = ASSETS[i.a], solid = ITEM[a.col]; g.save(); g.translate(X(i.x), Y(i.y)); g.rotate((i.r * Math.PI) / 180);
    if (solid) { g.fillStyle = solid; g.strokeStyle = '#3b3226'; g.lineWidth = 1; g.fillRect((-a.w / 2) * k, (-a.h / 2) * k, a.w * k, a.h * k); g.strokeRect((-a.w / 2) * k, (-a.h / 2) * k, a.w * k, a.h * k); }
    else { g.fillStyle = '#5f7a45'; g.beginPath(); g.arc(0, 0, Math.max(1.5, (Math.min(a.w, a.h) / 2) * k), 0, 6.2832); g.fill(); }
    g.restore();
  }
}
