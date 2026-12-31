// tilt.js - a building that stands at an angle which is no quarter turn (map editor, docs/features/map-editor.md). Pure, no imports.
// For everybody who only needs to know roughly where it is, a city entry stays a box along the axes: x, y, hw, hh is the box round the turned house.
// A turned one carries as well: rot (degrees), cs, sn (cosine and sine of rot) and ow, oh, its own half sizes. Whoever needs the wall itself asks here.
// An entry without `cs` is a box along the axes, and every function then works with exactly the numbers the game has always used.

/** (x, y) seen from the middle of the house, its turn taken back. */
export function toHouse(c, x, y) { const dx = x - c.x, dy = y - c.y; return c.cs === undefined ? [dx, dy] : [dx * c.cs + dy * c.sn, dy * c.cs - dx * c.sn]; }
/** The other way: a place given from the middle of the house -> the field. */
export function toField(c, dx, dy) { return c.cs === undefined ? [c.x + dx, c.y + dy] : [c.x + dx * c.cs - dy * c.sn, c.y + dx * c.sn + dy * c.cs]; }
const halfW = (c) => (c.cs === undefined ? c.hw : c.ow), halfH = (c) => (c.cs === undefined ? c.hh : c.oh);

/** Is the point inside the house grown by pad? */
export function inside(c, x, y, pad = 0) {
  if (c.cs === undefined) return Math.abs(x - c.x) < c.hw + pad && Math.abs(y - c.y) < c.hh + pad;
  const [dx, dy] = toHouse(c, x, y);
  return Math.abs(dx) < c.ow + pad && Math.abs(dy) < c.oh + pad;
}
/** How far the point is from the walls, along the two sides of the house: [0, 0] inside. */
export function gaps(c, x, y) { const [dx, dy] = toHouse(c, x, y); return [Math.max(Math.abs(dx) - halfW(c), 0), Math.max(Math.abs(dy) - halfH(c), 0)]; }
/** The point of the house nearest to (x, y). */
export function nearest(c, x, y) {
  if (c.cs === undefined) return [Math.max(c.x - c.hw, Math.min(c.x + c.hw, x)), Math.max(c.y - c.hh, Math.min(c.y + c.hh, y))];
  const [dx, dy] = toHouse(c, x, y);
  return toField(c, Math.max(-c.ow, Math.min(c.ow, dx)), Math.max(-c.oh, Math.min(c.oh, dy)));
}
/** The four corners, pushed out by pad along both sides, clockwise from the upper left. */
export function corners(c, pad = 0) {
  const w = halfW(c) + pad, h = halfH(c) + pad;
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => toField(c, i * w, j * h));
}
/** The house as if it stood straight: same middle, its own half sizes (for drawing it, the turn is laid on afterwards). */
export const upright = (c) => (c.cs === undefined ? c : { ...c, hw: c.ow, hh: c.oh, rot: 0, cs: undefined, sn: undefined, ow: undefined, oh: undefined });
/** Turns the box { x, y, hw, hh, … } by `deg` round its own middle. cs, sn: cosine and sine of deg (from the caller, the same in every browser). */
export function tilted(c, deg, cs, sn) {
  if (!deg) return c;
  const w = c.hw, h = c.hh, a = Math.abs(cs), b = Math.abs(sn);
  return { ...c, rot: deg, cs, sn, ow: w, oh: h, hw: w * a + h * b, hh: w * b + h * a };
}
/** Distance between two houses, 0 when they touch (for turned ones: from the corners of each to the other). */
export function houseDist(a, b) {
  if (a.cs === undefined && b.cs === undefined) { const dx = Math.max(0, Math.abs(a.x - b.x) - a.hw - b.hw), dy = Math.max(0, Math.abs(a.y - b.y) - a.hh - b.hh); return Math.sqrt(dx * dx + dy * dy); }
  if (overlap(a, b)) return 0;
  let d = Infinity;
  for (const [p, q] of [[a, b], [b, a]]) for (const [x, y] of corners(p)) { const [gx, gy] = gaps(q, x, y); d = Math.min(d, Math.sqrt(gx * gx + gy * gy)); }
  return d;
}
/** Do two boxes, turned or not, lie on each other by more than `slack`? (their four side directions are tried as separating axes) */
export function overlap(a, b, slack = 0) {
  const A = corners(a), B = corners(b);
  for (const c of [a, b]) {
    const cs = c.cs ?? 1, sn = c.sn ?? 0;
    for (const [ax, ay] of [[cs, sn], [-sn, cs]]) {
      let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
      for (const [x, y] of A) { const v = x * ax + y * ay; a0 = Math.min(a0, v); a1 = Math.max(a1, v); }
      for (const [x, y] of B) { const v = x * ax + y * ay; b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
      if (Math.min(a1, b1) - Math.max(a0, b0) <= slack) return false;
    }
  }
  return true;
}
