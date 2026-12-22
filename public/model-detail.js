// model-detail.js - what the finer vehicle models share (DARIA-2, Mastodon, battle tank, Mosquito, bomber, ambulance): a frame on a sloped plate, so that bolts, seams,
// bricks and letters can be placed on it like on a sheet of paper, stencilled letters, and a small seeded dice. Works on top of parts() of model-parts.js.
// Units are field units like everywhere: x forward, y sideways, z height.

export const both = [-1, 1];
/** A small dice that always throws the same numbers for the same seed (a vehicle looks the same every time it is built). */
export const dice = (seed) => { let s = seed >>> 0; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; };

const FONT = {
  A: ['0110', '1001', '1111', '1001', '1001'], D: ['1110', '1001', '1001', '1001', '1110'], E: ['111', '100', '110', '100', '111'], F: ['111', '100', '110', '100', '100'], I: ['1', '1', '1', '1', '1'],
  M: ['10001', '11011', '10101', '10001', '10001'], N: ['1001', '1101', '1011', '1001', '1001'], O: ['0110', '1001', '1001', '1001', '0110'], R: ['1110', '1001', '1110', '1010', '1001'],
  S: ['0111', '1000', '0110', '0001', '1110'], T: ['111', '010', '010', '010', '010'], W: ['10001', '10001', '10101', '11011', '10001'], ' ': ['00', '00', '00', '00', '00'], '-': ['00', '00', '11', '00', '00'],
  0: ['111', '101', '101', '101', '111'], 1: ['01', '11', '01', '01', '01'], 2: ['1110', '0001', '0110', '1000', '1111'], 3: ['111', '001', '011', '001', '111'], 4: ['101', '101', '111', '001', '001'], 7: ['111', '001', '010', '010', '010'], 8: ['111', '101', '111', '101', '111'],
};
/** The strokes of a word: fn(from, to, row) in dots, row 0 = the lowest. */
export function strokes(text, fn) {
  let k = 0;
  for (const ch of text) { const rows = FONT[ch], w = rows[0].length; rows.forEach((r, i) => { for (const m of r.matchAll(/1+/g)) fn(k + m.index, k + m.index + m[0].length, 4 - i); }); k += w + 1; }
}
/** Length of a word in dots. */
export const wordLen = (text) => [...text].reduce((a, ch) => a + FONT[ch][0].length + 1, -1);
/** Stencilled letters on an upright side wall: starts at x0 for somebody who stands on that side s and looks at it, u = size of one dot. */
export function stencil(p, text, x0, s, y, z, u, col) { strokes(text, (a, b, row) => p.box(x0 + (s * (a + b) * u) / 2, s * y, (b - a) * u, 0.12, z + row * u, u * 1.02, col)); }

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** A frame on a plate: A = its corner, B = the end of its lower edge, C = the upper corner over A, inside = any point behind the plate.
 *  Everything is given as (a, b, c): a along the lower edge, b up the plate, c outward from it. w, h = size of the plate. */
export function face(p, A, B, C, inside = [0, 0, 12]) {
  const u = unit(sub(B, A)), e = sub(C, A); let n = unit(cross(u, e)); if (dot(n, sub(A, inside)) < 0) n = n.map((v) => -v);
  let v = cross(n, u); if (dot(v, e) < 0) v = v.map((q) => -q);
  const at = (a, b, c = 0) => [0, 1, 2].map((i) => A[i] + u[i] * a + v[i] * b + n[i] * c);
  const F = {
    at, w: Math.hypot(...sub(B, A)), h: dot(e, v),
    /** a plate from (a0, b0) to (a1, b1), its foot at c0, its outer side at c1 and smaller by cut all round */
    plate(a0, a1, b0, b1, c0, c1, col, cut = 0) { p.hull([[a0, b0, 1, 1], [a1, b0, -1, 1], [a0, b1, 1, -1], [a1, b1, -1, -1]].flatMap(([a, b, i, j]) => [at(a, b, c0), at(a + i * cut, b + j * cut, c1)]), col); },
    /** any convex outline [[a, b], ...] */
    poly(pts, c0, c1, col) { p.hull(pts.flatMap(([a, b]) => [at(a, b, c0), at(a, b, c1)]), col); },
    /** n small heads in a row from (a0, b0) to (a1, b1) */
    bolts(a0, b0, a1, b1, n, col, s = 0.5, c = 0, h = 0.25) { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0, a = a0 + (a1 - a0) * t, b = b0 + (b1 - b0) * t; F.plate(a - s / 2, a + s / 2, b - s / 2, b + s / 2, c, c + h, col); } },
    rod(a0, b0, c0, a1, b1, c1, r, col, n = 6, r1 = r) { p.tube(at(a0, b0, c0), at(a1, b1, c1), r, r1, col, n); },
    /** letters, d dots high 5; dir = 1 reads along a, -1 against it */
    text(text, a, b, d, col, dir = 1, c = 0, h = 0.1) { strokes(text, (i, j, row) => { const x0 = a + dir * i * d, x1 = a + dir * j * d; F.plate(Math.min(x0, x1), Math.max(x0, x1), b + row * d, b + (row + 1.02) * d, c, c + h, col); }); },
    /** worn paint: n flat patches with crooked outlines inside the rectangle */
    wear(rnd, cols, a0, a1, b0, b1, n, c = 0, size = 2.4) {
      for (let i = 0; i < n; i++) {
        const r = size * (0.5 + rnd() * 0.8), ca = a0 + r + rnd() * Math.max(0, a1 - a0 - 2 * r), cb = b0 + r * 0.6 + rnd() * Math.max(0, b1 - b0 - 1.2 * r), q = rnd() * 6, k = 5 + Math.floor(rnd() * 2);
        F.poly(Array.from({ length: k }, (_, j) => { const w = q + (j * 6.283) / k, f = 0.7 + rnd() * 0.3; return [Math.max(a0, Math.min(a1, ca + Math.cos(w) * r * f)), Math.max(b0, Math.min(b1, cb + Math.sin(w) * r * 0.6 * f))]; }), c, c + 0.06 + (i % 4) * 0.015, cols[Math.floor(rnd() * cols.length)]);
      }
    },
  };
  return F;
}
/** An off-road tyre round the origin, axle along y: r = rolling radius, w = half its width, k = scale of the lugs; the rim is drawn by the vehicle. */
export function tyre(p, r, w, rub, lug, n = 18) {
  const c = r - 0.25; p.tube([0, -w, 0], [0, w, 0], c, c, rub, 18);
  for (const s of both) p.tube([0, s * (w - 0.05), 0], [0, s * (w + 0.25), 0], c - 0.35, c - 0.75, rub, 18);
  for (let k = 0; k < n; k++) {
    const a = (k * 2 * Math.PI) / n, y = (k % 2 ? 0.48 : -0.48) * w, C = Math.cos(a), Q = Math.sin(a), i = r - 0.4;
    p.hull([[i, 0.32, 0.55], [r, 0.2, 0.48]].flatMap(([q, e, d]) => both.flatMap((u) => both.map((v) => [C * q + Q * e * u, y + v * d * w, Q * q - C * e * u]))), lug); // lugs, left and right in turn
  }
}
/** A chain hanging between or along points: links turned against each other. */
export function chain(p, pts, r, col) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], d = sub(pts[i + 1], a), L = Math.hypot(...d), n = Math.max(1, Math.round(L / (r * 3.2)));
    for (let k = 0; k < n; k++) { const q = (t) => a.map((v, j) => v + (d[j] * (k + t)) / n), m = q(0.5), f = k % 2; p.hull([q(-0.08), q(1.08)].flatMap((e) => [[e[0], e[1] + (f ? r : r * 0.35), e[2] + (f ? 0 : r)], [e[0], e[1] - (f ? r : r * 0.35), e[2] - (f ? 0 : r)]]).concat([[m[0] + r * 0.4, m[1], m[2]], [m[0] - r * 0.4, m[1], m[2]]]), col); }
  }
}
