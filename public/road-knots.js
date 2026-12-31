// road-knots.js - the curved road of the map editor as the player shapes it: two ends A and B and knots to drag between them (Bene 31.12.2026). No DOM.
// The line is a cubic spline through the ends and the knots that were dragged: it bends as little as it can, so it stays smooth and even. The other knots sit on it,
// evenly spread. A road keeps its knots (c) and which of them were dragged (h); the picture and the rules only read the dense points p made here (road-line.js).

const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const unit = (a, b) => { const l = len(a, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };

/** Second derivatives of one coordinate of the spline (Thomas algorithm). d0, d1: the slope asked for at an end, null: the end runs out straight. */
function bends(h, y, d0, d1) {
  const n = y.length, a = new Array(n).fill(0), b = new Array(n).fill(1), c = new Array(n).fill(0), r = new Array(n).fill(0);
  if (d0 !== null) { b[0] = 2 * h[0]; c[0] = h[0]; r[0] = 6 * ((y[1] - y[0]) / h[0] - d0); }
  if (d1 !== null) { a[n - 1] = h[n - 2]; b[n - 1] = 2 * h[n - 2]; r[n - 1] = 6 * (d1 - (y[n - 1] - y[n - 2]) / h[n - 2]); }
  for (let i = 1; i + 1 < n; i++) { a[i] = h[i - 1]; b[i] = 2 * (h[i - 1] + h[i]); c[i] = h[i]; r[i] = 6 * ((y[i + 1] - y[i]) / h[i] - (y[i] - y[i - 1]) / h[i - 1]); }
  for (let i = 1; i < n; i++) { const m = a[i] / b[i - 1]; b[i] -= m * c[i - 1]; r[i] -= m * r[i - 1]; }
  const out = new Array(n);
  out[n - 1] = r[n - 1] / b[n - 1];
  for (let i = n - 2; i >= 0; i--) out[i] = (r[i] - c[i] * out[i + 1]) / b[i];
  return out;
}

/** A direction asked for at an end only counts if the road does not have to turn back for it (up to about 80 degrees from where it goes). */
const usable = (dir, a, b) => !!dir && dir[0] * unit(a, b)[0] + dir[1] * unit(a, b)[1] > 0.17;

/** The smooth line through the points q: a fine list of [x, y] and, for every point of q, how far along the line it lies. t0, t1: unit direction of travel at the first and last point, or null. */
export function smoothLine(q, t0 = null, t1 = null) {
  const n = q.length;
  if (n < 2) return { line: q.map((p) => [...p]), at: q.map(() => 0) };
  const h = [];
  for (let i = 0; i + 1 < n; i++) h.push(Math.max(1, len(q[i], q[i + 1])));
  const s0 = usable(t0, q[0], q[1]) ? t0 : null, s1 = usable(t1, q[n - 2], q[n - 1]) ? t1 : null;
  const M = [0, 1].map((k) => bends(h, q.map((p) => p[k]), s0 && s0[k], s1 && s1[k]));
  const line = [[q[0][0], q[0][1]]], at = [0];
  let far = 0;
  for (let i = 0; i + 1 < n; i++) {
    const L = h[i], steps = Math.max(4, Math.ceil(L / 20));
    for (let j = 1; j <= steps; j++) {
      const u = (L * j) / steps, w = L - u;
      const p = j === steps ? [q[i + 1][0], q[i + 1][1]] : [0, 1].map((k) => (M[k][i] * w * w * w + M[k][i + 1] * u * u * u) / (6 * L) + (q[i][k] / L - (M[k][i] * L) / 6) * w + (q[i + 1][k] / L - (M[k][i + 1] * L) / 6) * u);
      far += len(line[line.length - 1], p);
      line.push(p);
    }
    at.push(far);
  }
  return { line, at };
}

/** The point this far along a fine line. */
function pointAt(line, s) {
  for (let i = 0; i + 1 < line.length; i++) {
    const l = len(line[i], line[i + 1]);
    if (s <= l || i + 2 === line.length) { const f = l ? Math.max(0, Math.min(1, s / l)) : 0; return [line[i][0] + (line[i + 1][0] - line[i][0]) * f, line[i][1] + (line[i + 1][1] - line[i][1]) * f]; }
    s -= l;
  }
  return [...line[0]];
}

/** How many knots lie between the ends of a new road of this length. */
export const knotsFor = (length) => Math.max(3, Math.min(7, Math.round(length / 700)));

/** A new road from a to b: its ends and the knots between them, none dragged yet. */
export function newKnots(a, b) {
  const n = knotsFor(len(a, b));
  return { c: Array.from({ length: n + 2 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / (n + 1), a[1] + ((b[1] - a[1]) * i) / (n + 1)]), h: [] };
}

/** Knots and dragged ones -> the road: c (the knots, the free ones spread evenly on the line), h, and p (the dense points of the line, at most `most`).
 *  t0, t1: directions to leave the first end and arrive at the last one, so that it runs on smoothly from the road it is attached to. box: [w, h] of the map. */
export function shapeRoad(c, h, t0 = null, t1 = null, box = null, most = 60) {
  const n = c.length, held = [...new Set([0, n - 1, ...h])].filter((i) => i >= 0 && i < n).sort((a, b) => a - b);
  const { line, at } = smoothLine(held.map((i) => c[i]), t0, t1), L = at[at.length - 1];
  const fit = (p) => { const x = Math.round(p[0]), y = Math.round(p[1]); return box ? [Math.max(0, Math.min(box[0], x)), Math.max(0, Math.min(box[1], y))] : [x, y]; };
  const knots = c.map((p, i) => {
    const k = held.indexOf(i);
    if (k >= 0) return fit(p);
    const next = held.findIndex((q) => q > i), a = held[next - 1], b = held[next];
    return fit(pointAt(line, at[next - 1] + ((at[next] - at[next - 1]) * (i - a)) / (b - a)));
  });
  // the points of the line: evenly spread, and two close to the ends so that the direction there is the true one
  const inner = L > 240 ? [40, L - 40] : [], step = Math.max(150, (L - 80) / Math.max(1, most - 4)), count = Math.max(1, Math.ceil((L - 80) / step));
  const marks = [0, ...inner, L];
  for (let j = 1; j < count; j++) marks.push(inner.length ? 40 + ((L - 80) * j) / count : (L * j) / count);
  if (!inner.length && count === 1 && L > 0) marks.push(L / 2);
  const p = [];
  for (const s of marks.sort((a, b) => a - b)) {
    const q = fit(s === 0 ? line[0] : s === L ? line[line.length - 1] : pointAt(line, s));
    if (!p.length || len(p[p.length - 1], q) > 8) p.push(q);
    else if (s === L) p[p.length - 1] = q;
  }
  return { c: knots, h: held.filter((i) => i > 0 && i < n - 1), p: p.slice(0, most) };
}
