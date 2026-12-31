// take-area.js - the area in which a building is taken, when the map says it itself (Bene 31.12.2026; docs/features/map-editor.md "Einnahmebereich"). Pure geometry, no DOM, no rules:
// houses.js and outpost.js ask it, map-town.js makes the areas of a map, the editor shapes them.
//   On an item of a map:  zone: { r }                 a circle round the middle of the item
//                         zone: { p: [[x, y], …] }    a shape; its knots from the middle of the item, as the item stands unturned (they turn with it)
//   In a match (b.city[i].area, b.posts[i].area):  { x, y, r }  or  { p: [[x, y], …] } on the field.
// Without `zone` a building keeps the area it always had (HOUSE.zone round its walls, POST.towerR round the tower).

export const AREA = {
  r: [60, 1500], // the smallest and the largest circle
  far: 1500, // a knot lies this far from the middle of its building at the most
  knots: [3, 24], // how many knots a shape has
  min: 3600, // the smallest surface of a shape (60 x 60): a man has to find room in it
  grid: 40, // the places a unit stands at lie on this grid
  deep: 20, // and this far inside the rim, where the area is wide enough
};
const fin = Number.isFinite;

/** Twice the surface of a shape, with its sign (the way its knots run). */
const twice = (p) => { let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += (p[j][0] - p[i][0]) * (p[j][1] + p[i][1]); return s; };
/** The surface of a shape. */
export const surface = (p) => Math.abs(twice(p)) / 2;
/** Do the lines a-b and c-d cross (touching ends do not count)? */
const cross = (a, b, c, d) => { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]), d1 = o(c, d, a), d2 = o(c, d, b), d3 = o(a, b, c), d4 = o(a, b, d); return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0)); };
/** Does the outline of a shape cross itself? */
export function tangled(p) {
  for (let i = 0; i < p.length; i++) for (let j = i + 2; j < p.length; j++) { if (i === 0 && j === p.length - 1) continue; if (cross(p[i], p[(i + 1) % p.length], p[j], p[(j + 1) % p.length])) return true; }
  return false;
}
/** What a map may say for the area of an item, or null (then the building keeps its usual area). */
export function cleanZone(z) {
  if (!z || typeof z !== 'object') return null;
  if (fin(z.r)) return { r: Math.round(Math.max(AREA.r[0], Math.min(AREA.r[1], z.r))) };
  if (!Array.isArray(z.p)) return null;
  const p = [], lim = (v) => Math.round(Math.max(-AREA.far, Math.min(AREA.far, v)));
  for (const q of z.p) { if (p.length >= AREA.knots[1] || !fin(q?.[0]) || !fin(q?.[1])) continue; const x = lim(q[0]), y = lim(q[1]); if (!p.some((o) => o[0] === x && o[1] === y)) p.push([x, y]); }
  return p.length >= AREA.knots[0] && surface(p) >= AREA.min && !tangled(p) ? { p } : null;
}
/** The square of the distance from a point to the line a-b. */
const lineGap2 = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l2)) : 0, ex = x - a[0] - t * dx, ey = y - a[1] - t * dy; return ex * ex + ey * ey; };
/** Is a point of the field in the area? deep: at least this far inside its rim. */
export function areaIn(s, x, y, deep = 0) {
  if (s.r !== undefined) { const r = s.r - deep, dx = x - s.x, dy = y - s.y; return r >= 0 && dx * dx + dy * dy <= r * r; }
  const p = s.p; let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const yi = p[i][1], yj = p[j][1]; if (yi > y !== yj > y && x < ((p[j][0] - p[i][0]) * (y - yi)) / (yj - yi) + p[i][0]) inside = !inside; }
  if (!inside || deep <= 0) return inside;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (lineGap2(x, y, p[j], p[i]) < deep * deep) return false;
  return true;
}
/** How far a point outside the area is from it (0 inside). */
export function areaGap(s, x, y) {
  if (s.r !== undefined) return Math.max(0, Math.sqrt((x - s.x) * (x - s.x) + (y - s.y) * (y - s.y)) - s.r);
  if (areaIn(s, x, y)) return 0;
  let d = Infinity; for (let i = 0, j = s.p.length - 1; i < s.p.length; j = i++) d = Math.min(d, lineGap2(x, y, s.p[j], s.p[i]));
  return Math.sqrt(d);
}
/** The box round an area: [x0, x1, y0, y1]. */
export function areaBox(s) {
  if (s.r !== undefined) return [s.x - s.r, s.x + s.r, s.y - s.r, s.y + s.r];
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for (const [x, y] of s.p) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return [x0, x1, y0, y1];
}
/** The middle of an area. */
export const areaMid = (s) => { if (s.r !== undefined) return [s.x, s.y]; const [x0, x1, y0, y1] = areaBox(s); return [(x0 + x1) / 2, (y0 + y1) / 2]; };
/** Points along the rim of an area, about `step` apart (a circle: at least 24), for the picture. */
export function areaRim(s, step = 30) {
  const out = [];
  if (s.r !== undefined) { const n = Math.max(24, Math.min(96, Math.round((2 * Math.PI * s.r) / step))); for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI; out.push([s.x + Math.cos(a) * s.r, s.y + Math.sin(a) * s.r]); } return out; }
  for (let i = 0; i < s.p.length; i++) { const a = s.p[i], b = s.p[(i + 1) % s.p.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = 0; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); }
  return out;
}

// The places a unit can stand at in an area: found once for an area (the walls of a match do not move), kept beside it and never on the state of the match.
const SPOTS = new WeakMap();
/** { list: [[x, y], …], hold: how deep inside the rim a unit counts as arrived }. free(x, y): can a man stand there (no wall, no water)? Narrow areas get a finer grid nearer the rim. */
export function areaSpots(s, free) {
  let q = SPOTS.get(s); if (q) return q;
  const [x0, x1, y0, y1] = areaBox(s);
  for (const [deep, step, hold] of [[AREA.deep, AREA.grid, 12], [8, 20, 4], [0, 20, 0]]) {
    const list = [];
    for (let y = y0 + step / 2; y < y1; y += step) for (let x = x0 + step / 2; x < x1; x += step) if (areaIn(s, x, y, deep) && free(x, y)) list.push([x, y]);
    if (list.length) { q = { list, hold }; break; }
  }
  SPOTS.set(s, (q ??= { list: [], hold: 0 }));
  return q;
}
/** The place of an area a unit at (x, y) walks to: the nearest one; n (its number) only breaks ties, so that a group does not pile up on one place. null: no room in the area. */
export function areaSpot(s, free, x, y, n = 0) {
  const { list } = areaSpots(s, free); let best = null, bc = Infinity;
  for (let i = 0; i < list.length; i++) { const dx = list[i][0] - x, dy = list[i][1] - y, c = Math.sqrt(dx * dx + dy * dy) + ((n * 31 + i * 17) % 97) * 0.3; if (c < bc) { bc = c; best = list[i]; } }
  return best;
}

// ---- the editor ----
/** The shape a building starts with when its area is first given knots: eight of them round a box of half sizes hw, hh, `out` away from it. */
export const boxKnots = (hw, hh, out) => { const a = hw + out, b = hh + out, c = Math.min(out, a, b) * 0.6; return [[-a + c, -b], [a - c, -b], [a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c]].map(([x, y]) => [Math.round(x), Math.round(y)]); };
/** A circle as a shape of n knots. */
export const ringKnots = (r, n = 8) => Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * 2 * Math.PI; return [Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r)]; });
/** The side of a shape a point is nearest to: [number of the knot it begins at, distance]. */
export function nearSide(p, x, y) { let best = -1, bd = Infinity; for (let i = 0; i < p.length; i++) { const d = lineGap2(x, y, p[i], p[(i + 1) % p.length]); if (d < bd) { bd = d; best = i; } } return [best, Math.sqrt(bd)]; }
