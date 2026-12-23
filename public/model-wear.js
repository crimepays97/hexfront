// model-wear.js - headgear and kit that soldiers of several factions wear (Bene 23.12.2026), built with the pieces of model-tf.js.
// Body coordinates: x forward, y sideways (+ = right), z up. The bare head (face in model-tf.js) reaches from z 15 to 17.76.
import { BLACK, DARK, BRASS } from './model-tf.js';

const ringAt = (b, n) => (z, sx, sy, dx = 0) => { const m = b.lite ? Math.ceil(n / 2) : n; return Array.from({ length: m }, (_, i) => { const a = ((i + 0.5) / m) * 6.283185; return [0.3 + dx + Math.cos(a) * sx, Math.sin(a) * sy, typeof z === 'function' ? z(a) : z]; }); };

// ---------------------------------------------------------------- head ----
/** A knitted mask over head and neck; open = only the eyes and the bridge of the nose stay free, otherwise it ends under the eyes. */
export function balaclava(b, c, open = true) {
  b.body(0.3, 0, [[14.45, 1.85, 1.9, 0.05], [15.05, 1.45, 1.6, 0.3], [15.25, 1.6, 1.82, 0.22], [15.55, 1.92, 2.2, 0.1], [16.03, 2.12, 2.44, 0.01]], c, 0.9, 16);
  b.hull([[1.42, -0.34, 15.7], [1.42, 0.34, 15.7], [1.42, -0.24, 16.08], [1.42, 0.24, 16.08], [1.8, -0.2, 15.94], [1.8, 0.2, 15.94], [1.72, 0, 16.14]], c, 40); // over the nose
  if (!open) return;
  b.body(0.3, 0, [[16.5, 2.14, 2.48], [17.15, 2.02, 2.38, -0.04], [17.58, 1.62, 1.94, -0.08], [17.86, 0.8, 1.0, -0.08]], c, 0.9, 16);
  b.body(-0.35, 0, [[15.95, 2.1, 1.72], [16.55, 2.14, 1.74]], c, 0.85, 14); // round the back of the eye slit, over the ears
}
/** A knitted cap with a turned up rim; mark = a small patch in that colour at the front left. */
export function beanie(b, c, mark) {
  b.body(0.22, 0, [[16.62, 2.24, 2.62], [17.08, 2.22, 2.58, -0.02]], c, 0.95, 16);
  b.body(0.18, 0, [[17.05, 2.14, 2.48], [17.62, 1.98, 2.28, -0.08], [18.08, 1.34, 1.62, -0.18], [18.28, 0.55, 0.7, -0.22]], c, 0.95, 16);
  if (mark) b.hull([[1.5, -0.95, 16.72], [1.54, -0.35, 16.72], [1.5, -0.95, 17.05], [1.54, -0.35, 17.05], [1.3, -0.95, 16.72], [1.3, -0.35, 16.72], [1.3, -0.95, 17.05], [1.3, -0.35, 17.05]], mark, 20);
}
/** A boonie or panama hat with a soft brim all round; band = the colour of the ribbon round the crown, roll = the sides of the brim turned up. */
export function boonie(b, c, band, roll = false) {
  const ring = ringAt(b, 20), edge = (dz) => (a) => dz + (roll ? 0.55 * Math.sin(a) ** 6 : -0.12 * Math.sin(a) ** 2);
  b.rings([ring(17.08, 1.2, 1.06, -0.06), ring(edge(16.82), 2.5, 2.3), ring(edge(16.96), 2.48, 2.28), ring(17.24, 1.22, 1.08, -0.06)], c, 40);
  b.body(0.22, 0, [[17.05, 2.18, 2.5], [17.8, 2.0, 2.26, -0.06], [18.12, 1.35, 1.6, -0.1], [18.2, 0.6, 0.7, -0.1]], c, 0.9, 16);
  if (band) b.body(0.22, 0, [[17.2, 2.22, 2.54], [17.55, 2.16, 2.46, -0.02]], band, 0.9, 16);
}
/** A soft field cap with a peak; band = the colour of its ribbon. */
export function fieldCap(b, c, band) {
  b.body(0.22, 0, [[16.98, 2.22, 2.6], [17.55, 2.18, 2.52, -0.04], [17.92, 1.92, 2.3, 0.02], [18.08, 1.2, 1.5, -0.06]], c, 0.82, 16);
  b.hull([[1.4, -0.92, 16.98], [1.4, 0.92, 16.98], [2.45, -0.6, 16.9], [2.45, 0.6, 16.9], [1.4, -0.92, 17.14], [1.4, 0.92, 17.14], [2.45, -0.6, 17.02], [2.45, 0.6, 17.02]], c, 30);
  if (band) b.body(0.22, 0, [[17.12, 2.27, 2.65], [17.42, 2.25, 2.62, -0.02]], band, 0.82, 16);
}
/** A beret pulled to the right, with a plain metal badge over the left eye. */
export function beret(b, c, band) {
  const ring = ringAt(b, 18);
  const shift = (r, dy) => r.map(([x, y, z]) => [x, y + dy, z + 0.16 * y]);
  b.rings([ring(17.02, 1.2, 1.1, -0.05), shift(ring(17.5, 1.55, 1.5, -0.1), 0.25), shift(ring(17.98, 1.5, 1.48, -0.14), 0.45), shift(ring(18.2, 0.8, 0.8, -0.18), 0.45)], c, 70);
  b.body(0.24, 0, [[16.94, 2.2, 2.56], [17.2, 2.2, 2.55]], band || BLACK, 0.92, 16); // the leather edge
  b.hull([[1.55, -0.72, 17.25], [1.55, -0.4, 17.25], [1.52, -0.56, 17.78], [1.4, -0.72, 17.25], [1.4, -0.4, 17.25], [1.38, -0.56, 17.78]], '#b9bcb4', 20);
}
/** A cloth tied round the head, the knot at the back. */
export function bandana(b, c) {
  b.body(0.24, 0, [[16.72, 2.16, 2.54], [17.2, 2.14, 2.5, -0.02], [17.7, 1.64, 1.96, -0.08], [17.92, 0.7, 0.9, -0.1]], c, 0.92, 16);
  b.hull([[-1.0, -0.3, 16.9], [-1.0, 0.3, 16.9], [-1.45, -0.2, 17.05], [-1.45, 0.2, 17.05], [-1.3, 0, 16.6]], c, 25);
  b.strap([[-1.2, 0.15, 16.85], [-1.65, 0.45, 16.0], [-1.7, 0.5, 15.45]], 0.34, 0.08, c, [0, 1, 0]);
}
/** The rounded steel helmet of the old Soviet army: a deep dome, a rim that flares, a chin strap; mark = the patch on its side. */
export function steelDome(b, c, mark) {
  const ring = ringAt(b, 20), rim = (dz) => (a) => dz + 0.28 * Math.max(0, Math.cos(a)) - 0.1 * Math.sin(a) ** 2;
  b.rings([ring(rim(16.45), 2.02, 1.82, -0.1), ring(rim(16.68), 1.88, 1.7, -0.1), ring(17.45, 1.82, 1.63, -0.12), ring(18.05, 1.5, 1.35, -0.14), ring(18.42, 0.95, 0.86, -0.16), ring(18.54, 0.35, 0.32, -0.16)], c, 60);
  if (mark) for (const s of [-1, 1]) b.hull([[-0.45, s * 1.6, 17.15], [0.35, s * 1.62, 17.15], [-0.45, s * 1.53, 17.65], [0.35, s * 1.55, 17.65], [-0.45, s * 1.74, 17.15], [0.35, s * 1.76, 17.15], [-0.45, s * 1.65, 17.65], [0.35, s * 1.67, 17.65]], mark, 20);
  b.fine(() => {
    for (const s of [-1, 1]) b.strap([[0.7, s * 1.3, 16.55], [0.95, s * 0.95, 15.6], [1.32, s * 0.4, 15.0]], 0.2, 0.08, DARK, [1, 0, 0]);
    b.box(1.42, 0, 14.9, 0.3, 0.62, 0.16, DARK, 0.04);
  });
}
/** Glasses with coloured lenses. */
export function glasses(b, lens) {
  for (const s of [-1, 1]) b.box(1.56, s * 0.46, 16.1, 0.12, 0.8, 0.46, lens, 0.14);
  b.box(1.6, 0, 16.4, 0.08, 0.24, 0.1, BLACK, 0.02);
  for (const s of [-1, 1]) b.strap([[1.55, s * 0.88, 16.44], [0.7, s * 1.14, 16.48], [0.1, s * 1.18, 16.42]], 0.12, 0.08, BLACK, [0, 0, 1]);
}

// ---------------------------------------------------------------- body ----
/** The front of a field jacket or shirt: seam, buttons, two breast pockets with flaps, collar points, belt. fat as in torsoBase. */
export function jacket(b, R, fat = 1, seam = DARK, belt = BLACK) {
  const x = (z) => (z < 10.9 ? 1.15 : z < 12.1 ? 1.3 : 1.45) * fat;
  b.strap([[x(10.0), 0, 10.0], [x(11.4) + 0.05, 0, 11.4], [x(12.6), 0, 12.6], [1.5 * fat, 0, 13.6], [1.2 * fat, 0, 14.4]], 0.24, 0.1, R.cloth, [0, 1, 0]);
  b.body(0, 0, [[10.0, 3.62 * fat, 2.46 * fat], [10.55, 3.66 * fat, 2.48 * fat]], belt, 0.75); // belt
  b.box(1.28 * fat, 0, 10.06, 0.14, 0.62, 0.42, '#8a8676'); // buckle
  for (const s of [-1, 1]) {
    b.box(1.45 * fat, s * 1.15, 12.15, 0.22, 1.2, 1.0, R.cloth, 0.08); // pocket
    b.box(1.47 * fat, s * 1.15, 13.1, 0.28, 1.28, 0.34, R.cloth, 0.06); // its flap
    b.hull([[0.95 * fat, s * 0.25, 14.85], [1.45 * fat, s * 0.55, 13.9], [1.25 * fat, s * 1.3, 14.45], [0.6 * fat, s * 1.0, 14.95]], R.cloth, 15); // collar point
  }
  b.fine(() => { for (const z of [11.0, 11.9, 12.8, 13.55]) b.box(x(z) + 0.14, 0, z, 0.08, 0.2, 0.2, seam, 0.02); for (const s of [-1, 1]) b.box(1.63 * fat, s * 1.15, 13.18, 0.08, 0.18, 0.18, seam, 0.02); });
}
/** A canvas chest rig: a band, pouches with flaps and toggles, two straps over the shoulders that cross behind. */
export function chestRig(b, c, c2, n = 4) {
  b.body(0.05, 0, [[11.0, 3.9, 2.75], [12.0, 4.35, 3.0]], c2, 0.72);
  const w = 3.6 / n;
  for (let i = 0; i < n; i++) {
    const y = -1.8 + w * (i + 0.5);
    b.box(1.78, y, 10.75, 0.55, w - 0.1, 1.55, c, 0.14);
    b.box(1.8, y, 12.05, 0.68, w - 0.06, 0.4, c, 0.1);
    b.fine(() => b.box(2.14, y, 11.8, 0.12, 0.14, 0.34, '#c9b98c', 0.03)); // wooden toggle
  }
  for (const s of [-1, 1]) b.strap([[1.55, s * 1.25, 12.0], [1.35, s * 1.35, 14.3], [0.2, s * 1.4, 14.85], [-1.15, s * 0.9, 14.3], [-1.55, -s * 1.2, 11.6]], 0.42, 0.14, c2);
}
/** A broad strap from the left shoulder to the right hip with cartridges or pouches on it. */
export function bandolier(b, c, c2, rounds = false) {
  b.strap([[1.55, -1.7, 14.2], [1.82, -0.6, 12.9], [1.85, 0.6, 11.7], [1.5, 1.8, 10.5], [-0.2, 2.1, 10.2], [-1.7, 1.0, 11.5], [-1.7, -0.8, 13.6], [-0.8, -1.6, 14.7], [0.4, -1.65, 14.85]], 0.8, 0.2, c, [0, 0.66, 0.75]);
  for (let i = 0; i < 6; i++) {
    const f = i / 5, y = -1.3 + 2.7 * f, z = 13.55 - 2.5 * f;
    if (rounds) b.tube([[2.05, y - 0.22, z - 0.26, 0.17], [2.05, y + 0.14, z + 0.14, 0.17], [2.05, y + 0.3, z + 0.32, 0.05]], BRASS, 7);
    else if (i % 2 === 0) b.box(2.02, y, z - 0.45, 0.42, 0.75, 0.95, c2, 0.12);
  }
}
/** A soft sack on the back, tied at the top, on two straps. */
export function sack(b, c, c2, big = 1) {
  b.body(-2.35 * (0.6 + 0.4 * big), 0, [[10.4, 2.0 * big, 0.8 * big], [10.9, 3.0 * big, 1.5 * big, -0.2], [12.4, 2.8 * big, 1.4 * big, -0.15], [13.4, 1.8 * big, 0.95 * big], [13.8, 0.7, 0.45, 0.1], [14.15, 0.95, 0.6, 0.05]], c, 0.85, 14);
  b.fine(() => { b.tube([[-2.0 * big, -0.5, 13.8, 0.09], [-2.55 * big, 0, 13.85, 0.09], [-2.0 * big, 0.5, 13.8, 0.09]], c2, 6); for (const s of [-1, 1]) b.strap([[-1.9, s * 0.8, 13.7], [-0.9, s * 1.25, 14.9], [0.4, s * 1.4, 14.85], [1.4, s * 1.45, 13.9]], 0.36, 0.12, c2); });
}
