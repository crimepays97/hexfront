// wire.js - the barbed-wire barricade (docs/packages/stacheldraht.md): a wooden barricade 300 long that stops infantry, is rolled flat by heavy vehicles and is never shot at.
// Pure geometry, shared by the rules (sim.js, rt.js) and the picture. The angle is one of four turns of 45 degrees (key R while placing).
const Q2 = 0.7071067811865476;
export const WIRE = {
  len: 200, // length of one barricade
  gap: 100, // at least this much room between two barricades (nobody can wall the field in)
  thick: 12, // half the thickness of the thing that stops a body
  dirs: [[1, 0], [Q2, Q2], [0, 1], [-Q2, Q2]], // the four turns, as a direction along the barricade
};
/** The two ends of a barricade of centre (x, y) and turn r (0..3). */
export function wireEnds(x, y, r) {
  const d = WIRE.dirs[r & 3], h = WIRE.len / 2;
  return [[x - d[0] * h, y - d[1] * h], [x + d[0] * h, y + d[1] * h]];
}
/** The point of the segment a-b nearest to p. */
export function nearestOnSeg(ax, ay, bx, by, px, py) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
  return [ax + dx * t, ay + dy * t];
}
const ccw = (ax, ay, bx, by, cx, cy) => (cy - ay) * (bx - ax) > (by - ay) * (cx - ax);
const cross = (a, b, c, d) => ccw(a[0], a[1], c[0], c[1], d[0], d[1]) !== ccw(b[0], b[1], c[0], c[1], d[0], d[1]) && ccw(a[0], a[1], b[0], b[1], c[0], c[1]) !== ccw(a[0], a[1], b[0], b[1], d[0], d[1]);
/** Distance between two segments (0 when they cross). */
export function segDist(a, b, c, d) {
  if (cross(a, b, c, d)) return 0;
  const f = (p, s, e) => { const q = nearestOnSeg(s[0], s[1], e[0], e[1], p[0], p[1]); return Math.hypot(p[0] - q[0], p[1] - q[1]); };
  return Math.min(f(a, c, d), f(b, c, d), f(c, a, b), f(d, a, b));
}
/** Posts along a barricade (as obstacles for the steering of the others): one every 50. */
export function wirePosts(x, y, r) {
  const d = WIRE.dirs[r & 3], out = [];
  for (let s = -100; s <= 100; s += 50) out.push({ x: x + d[0] * s, y: y + d[1] * s });
  return out;
}
