// road-line.js - the line of a curved road of the map editor: one and the same for the picture (map-data.js) and the rules (tank-road.js).
/** The points of a curved road -> the line it runs along, a point about every `step`: a Catmull-Rom curve through all of them (centripetal: no loops at uneven distances); two points give a straight road. */
export function roadPath(p, step = 25) {
  if (p.length < 2) return p.map((q) => [...q]);
  const out = [[p[0][0], p[0][1]]];
  for (let i = 0; i + 1 < p.length; i++) {
    const b = p[i], c = p[i + 1], a = p[i - 1] ?? [2 * b[0] - c[0], 2 * b[1] - c[1]], d = p[i + 2] ?? [2 * c[0] - b[0], 2 * c[1] - b[1]];
    const knot = (u, v) => Math.max(1e-3, Math.sqrt(Math.hypot(v[0] - u[0], v[1] - u[1]))), t1 = knot(a, b), t2 = t1 + knot(b, c), t3 = t2 + knot(c, d), n = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    const mix = (u, v, t0, t9, t) => [u[0] + ((v[0] - u[0]) * (t - t0)) / (t9 - t0), u[1] + ((v[1] - u[1]) * (t - t0)) / (t9 - t0)];
    for (let j = 1; j <= n; j++) {
      const t = t1 + ((t2 - t1) * j) / n, a1 = mix(a, b, 0, t1, t), a2 = mix(b, c, t1, t2, t), a3 = mix(c, d, t2, t3, t), b1 = mix(a1, a2, 0, t2, t), b2 = mix(a2, a3, t1, t3, t);
      out.push(j === n ? [c[0], c[1]] : mix(b1, b2, t1, t2, t));
    }
  }
  return out;
}
