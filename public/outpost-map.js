// outpost-map.js - what the picture reads from the map "Außenposten" (maps/aussenposten.js holds the numbers): the zones, the course of the river, the bridges and the outline
// of the field. Set on the town of a match the first time it is drawn; the rules never read it.
import { W, H, RIVER, BRIDGES, STREETS, PLAZAS, riverCourse, outline, topAt, botAt, zoneAt } from './maps/aussenposten.js';
import { CELL, keyOf } from './map-town.js';

function river() {
  const rows = riverCourse(200), split = rows.map((r) => r.x.length === 2), first = split.indexOf(true), last = split.lastIndexOf(true), mid = (r) => [r.x[0], r.y], end = (a, b, y) => [2 * a.x[0] - b.x[0], y]; // the river goes on over the edge of the field
  const arm = (i) => [mid(rows[first - 1]), ...rows.slice(first, last + 1).map((r) => [r.x[i], r.y]), mid(rows[last + 1])];
  return [
    { pts: [end(rows[0], rows[3], -600), ...rows.slice(0, first).map(mid)], w: 2 * RIVER.stem },
    { pts: arm(0), w: 2 * RIVER.arm },
    { pts: arm(1), w: 2 * RIVER.arm },
    { pts: [...rows.slice(last + 1).map(mid), end(rows.at(-1), rows.at(-4), H + 600)], w: 2 * RIVER.stem },
  ];
}

function bridges() {
  return BRIDGES.map((b) => {
    let x0 = Infinity, x1 = -Infinity, half = 0;
    for (const r of riverCourse(100)) {
      if (r.y < b.y0 || r.y > b.y1) continue;
      const x = b.arm === 'east' ? r.x[r.x.length - 1] : r.x[0];
      x0 = Math.min(x0, x - r.half); x1 = Math.max(x1, x + r.half); half = Math.max(half, r.half);
    }
    return { x: (x0 + x1) / 2, y: b.y, len: x1 - x0 + 200, w: b.d, a: 0 };
  });
}

/** The trees of the map, for the picture only (the rules know no decoration here): along the river, between the houses of the suburb, a few in the town. Never on water, street,
 *  square or house. The west half is chosen, the east half is the same turned round. */
function trees(city) {
  let s = 4711; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const { water, road, plaza } = city.$map.layers, houses = city.filter((c) => !c.water), out = [], west = [];
  const street = STREETS.flatMap((s) => s.pts.map(([x, y]) => [x, y, s.half + 90]));
  const bare = (x, y) => { const k = keyOf(Math.floor(x / CELL), Math.floor(y / CELL)); return !(k in water) && !(k in road) && !(k in plaza); };
  const add = (x, y, kind) => {
    if (x >= W / 2 || y < H / 2 - topAt(x) + 250 || y > H / 2 + botAt(x) - 250 || street.some(([sx, sy, d]) => Math.hypot(sx - x, sy - y) < d)) return false;
    if (![[0, 0], [130, 0], [-130, 0], [0, 130], [0, -130]].every(([a, b]) => bare(x + a, y + b))) return false;
    if (houses.some((c) => Math.abs(x - c.x) < c.hw + 140 && Math.abs(y - c.y) < c.hh + 140) || west.some((t) => Math.hypot(t.x - x, t.y - y) < 260)) return false;
    west.push({ kind, x: Math.round(x), y: Math.round(y), r: 30, solid: false }); return true;
  };
  for (const row of riverCourse(380)) for (const x of row.x) for (const side of [-1, 1]) add(x + side * (row.half + 210 + r() * 60), row.y + (r() - 0.5) * 120, 'tree');
  // date palms in two rows of four round every square: the special building stands open between them
  for (const p of PLAZAS) for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [-0.36, -1], [0.36, -1], [-0.36, 1], [0.36, 1]]) add(p.x + u * (p.hw - 235), p.y + v * (p.hh - 235), 'yardPalm');
  for (const [type, count, kinds] of [['suburb', 90, ['tree', 'yardPalm', 'yardPalm', 'grove', 'stones']], ['city', 24, ['yardPalm']], ['industry', 14, ['stones']]]) {
    for (let tries = 0, n = 0; n < count && tries < 3000; tries++) {
      const x = 2400 + r() * (W / 2 - 2400), y = r() * H;
      if (zoneAt(x, y) === type && add(x, y, kinds[Math.floor(r() * kinds.length)])) n++;
    }
  }
  for (const t of west) out.push(t, { ...t, x: W - t.x, y: H - t.y });
  return out;
}

/** Is this the town of the map "Außenposten"? Then it carries what the picture needs ($zones, $streets, $river, $bridges, $outline). */
export function dressOutpost(city) {
  if (city?.$map?.name !== 'Außenposten') return false;
  if (!city.$river) { city.$zones = true; city.$plazas = PLAZAS; city.$streets = STREETS; city.$river = river(); city.$bridges = bridges(); city.$outline = outline(); city.$deco = trees(city); }
  return true;
}
