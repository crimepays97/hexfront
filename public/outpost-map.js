// outpost-map.js - what the picture reads from the map "Außenposten" (maps/aussenposten.js holds the numbers): the zones, the course of the river, the bridges and the outline
// of the field. Set on the town of a match the first time it is drawn; the rules never read it.
import { W, H, RIVER, BRIDGES, ZONES, riverCourse, outline, halfAt } from './maps/aussenposten.js';
import { CELL, keyOf } from './map-town.js';

function river() {
  const rows = riverCourse(200), split = rows.map((r) => r.x.length === 2), first = split.indexOf(true), last = split.lastIndexOf(true), mid = (r) => [W / 2, r.y];
  const arm = (i) => [mid(rows[first - 1]), ...rows.slice(first, last + 1).map((r) => [r.x[i], r.y]), mid(rows[last + 1])];
  return [
    { pts: [[W / 2, -600], ...rows.slice(0, first).map(mid)], w: 2 * RIVER.stem },
    { pts: arm(0), w: 2 * RIVER.arm },
    { pts: arm(1), w: 2 * RIVER.arm },
    { pts: [...rows.slice(last + 1).map(mid), [W / 2, H + 600]], w: 2 * RIVER.stem },
  ];
}

function bridges() {
  return BRIDGES.map((b) => {
    let x0 = Infinity, x1 = -Infinity, half = 0;
    for (const r of riverCourse(100)) {
      if (r.y < b.y0 || r.y > b.y1) continue;
      const x = r.x.length === 1 ? r.x[0] : b.arm === 'west' ? r.x[0] : b.arm === 'east' ? r.x[1] : W / 2;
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
  const bare = (x, y) => { const k = keyOf(Math.floor(x / CELL), Math.floor(y / CELL)); return !(k in water) && !(k in road) && !(k in plaza); };
  const add = (x, y, kind) => {
    if (x >= W / 2 || Math.abs(y - H / 2) > halfAt(x) - 250) return false;
    if (![[0, 0], [130, 0], [-130, 0], [0, 130], [0, -130]].every(([a, b]) => bare(x + a, y + b))) return false;
    if (houses.some((c) => Math.abs(x - c.x) < c.hw + 140 && Math.abs(y - c.y) < c.hh + 140) || west.some((t) => Math.hypot(t.x - x, t.y - y) < 260)) return false;
    west.push({ kind, x: Math.round(x), y: Math.round(y), r: 30, solid: false }); return true;
  };
  for (const row of riverCourse(380)) for (const x of row.x) for (const side of [-1, 1]) add(x + side * (row.half + 210 + r() * 60), row.y + (r() - 0.5) * 120, 'tree');
  for (const [type, count, kinds] of [['suburb', 34, ['tree', 'yardPalm', 'grove']], ['city', 14, ['tree', 'yardPalm']]]) {
    for (const z of ZONES.filter((v) => v.type === type && v.x0 < W / 2)) for (let tries = 0, n = 0; n < count && tries < 1500; tries++) {
      if (add(z.x0 + r() * (z.x1 - z.x0), z.y0 + r() * (z.y1 - z.y0), kinds[Math.floor(r() * kinds.length)])) n++;
    }
  }
  for (const t of west) out.push(t, { ...t, x: W - t.x, y: H - t.y });
  return out;
}

/** Is this the town of the map "Außenposten"? Then it carries what the picture needs ($zones, $river, $bridges, $outline). */
export function dressOutpost(city) {
  if (city?.$map?.name !== 'Außenposten') return false;
  if (!city.$river) { city.$zones = ZONES; city.$river = river(); city.$bridges = bridges(); city.$outline = outline(); city.$deco = trees(city); }
  return true;
}
