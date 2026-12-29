// racket-way.js - the shortest way on foot round a few houses, for the picture only (racket-fx.js). Pure numbers.
const PAD = 12, CORNER = 26;
const inside = (p, c, m) => Math.abs(p[0] - c.x) < c.hw + m && Math.abs(p[1] - c.y) < c.hh + m;
/** Does the line a-b stay `m` off the house c? */
export function clear(a, b, c, m = PAD) {
  let t0 = 0, t1 = 1;
  for (const [p, d, lo, hi] of [[a[0], b[0] - a[0], c.x - c.hw - m, c.x + c.hw + m], [a[1], b[1] - a[1], c.y - c.hh - m, c.y + c.hh + m]]) {
    if (Math.abs(d) < 1e-9) { if (p <= lo || p >= hi) return true; continue; }
    const u = (lo - p) / d, v = (hi - p) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v));
  }
  return t0 >= t1;
}
/** { pts, len } from a to b past the houses, or null: the corners are the places to turn at, the shortest chain of free lines wins. */
export function route(a, b, houses) {
  if (houses.some((c) => inside(a, c, PAD) || inside(b, c, PAD))) return null;
  const N = [a, b]; for (const c of houses) for (const i of [-1, 1]) for (const j of [-1, 1]) { const p = [c.x + i * (c.hw + CORNER), c.y + j * (c.hh + CORNER)]; if (Math.hypot(p[0] - a[0], p[1] - a[1]) < 700 && !houses.some((o) => inside(p, o, PAD))) N.push(p); }
  const D = N.map(() => Infinity), from = [], done = new Set(); D[0] = 0;
  for (;;) {
    let i = -1; N.forEach((_, k) => { if (!done.has(k) && D[k] < Infinity && (i < 0 || D[k] < D[i])) i = k; }); if (i < 0) return null; if (i === 1) break; done.add(i);
    for (let k = 1; k < N.length; k++) { if (done.has(k)) continue; const l = D[i] + Math.hypot(N[k][0] - N[i][0], N[k][1] - N[i][1]); if (l < D[k] && houses.every((c) => clear(N[i], N[k], c))) { D[k] = l; from[k] = i; } }
  }
  const pts = []; for (let i = 1; i !== undefined; i = from[i]) pts.unshift(N[i]); return { pts, len: D[1] };
}
