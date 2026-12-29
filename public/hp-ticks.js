// hp-ticks.js - the health bar is divided by lines (Bene, 29.12.2026, after League of Legends): one for every 20 health, so that the bar shows how much a unit can take in all.
// A stronger one for every 100 and the strongest for every 500. Lines that would stand too close to be told apart fade out, the stronger ones stay. Looks only.
/** [health between two lines, height of the line as a share of the bar, thickness in pixels of the screen] */
export const TICKS = [[20, 0.6, 1], [100, 1, 1], [500, 1, 2]];
/** Closer than the first (pixels of the screen) a kind of line is not drawn, from the second on in full. */
export const GAP = [2.5, 4];

const seen = (step, mh, w) => { const gap = (w * step) / mh; return Math.max(0, Math.min(1, (gap - GAP[0]) / (GAP[1] - GAP[0]))); };
/** The lines of a bar of w pixels for a unit with mh health in all: [place in pixels, kind (index in TICKS), strength 0..1]. */
export function hpTicks(mh, w) {
  const out = [];
  TICKS.forEach(([step], k) => {
    const a = seen(step, mh, w); if (!a) return;
    for (let v = step; v < mh - 0.5; v += step) if (!TICKS[k + 1] || v % TICKS[k + 1][0]) out.push([(w * v) / mh, k, a]);
  });
  return out;
}
/** Draws them on the bar at (x, y), w wide and h high; f: how full it is, dark: a black team colour on white, alpha: of the whole bar, d: pixels of the screen per unit of the canvas. */
export function drawTicks(c, x, y, w, h, mh, f, dark, alpha, d) {
  for (const [at, k, a] of hpTicks(mh, w * d)) {
    const full = at <= w * d * f, [, tall, thick] = TICKS[k];
    c.globalAlpha = alpha * a * (full ? 0.85 : 0.35); c.fillStyle = full !== dark ? '#000' : '#fff';
    c.fillRect((Math.round(x * d + at) - (thick >> 1)) / d, y, thick / d, h * tall);
  }
  c.globalAlpha = alpha;
}
