// Fog of war on the town: what own units really see. Houses block the view, so the clearings are cut by walls.
// One low-resolution grid (1 = fogged, 0 = clear) over the town and its surroundings: the screen (render3d.js), the
// visibility of enemy units (game.js) and the rules (sim.js `hideInFog`, which asks the same walls) agree on it.

export const FOG_CELL = 80;
/** What has been explored stays clear for FOG_HOLD seconds after the last unit saw it, then the fog closes again over FOG_FADE seconds. */
export const FOG_HOLD = 2.5, FOG_FADE = 5;
const sstep = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

/** Does the line from (ax,ay) to (bx,by) cross one of these houses (boxes {x,y,hw,hh})? */
function crosses(list, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  for (const c of list) {
    const x0 = c.x - c.hw, x1 = c.x + c.hw, y0 = c.y - c.hh, y1 = c.y + c.hh;
    if ((ax < x0 && bx < x0) || (ax > x1 && bx > x1) || (ay < y0 && by < y0) || (ay > y1 && by > y1)) continue;
    let t0 = 0, t1 = 1, hit = true;
    for (const [p, d, lo, hi] of [[ax, dx, x0, x1], [ay, dy, y0, y1]]) {
      if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) { hit = false; break; } continue; }
      let a = (lo - p) / d, e = (hi - p) / d;
      if (a > e) { const t = a; a = e; e = t; }
      t0 = Math.max(t0, a); t1 = Math.min(t1, e);
      if (t0 > t1) { hit = false; break; }
    }
    if (hit) return true;
  }
  return false;
}

/** holes: [[x, y, r]] of own units; mem: { m: Float32Array | null } keeps what was explored between calls (dt seconds since the last).
 *  Returns { x0, y0, x1, y1, cell, cols, rows, data } over the whole field (data: 255 fog .. 0 clear). */
export function buildFogGrid(city, holes, w, h, mem = null, dt = 0) {
  const x0 = 0, cols = Math.ceil(w / FOG_CELL), x1 = cols * FOG_CELL, rows = Math.ceil(h / FOG_CELL), data = new Uint8Array(cols * rows).fill(255);
  const standing = (city || []).filter((c) => !c.dead && !c.low);
  for (const [hx, hy, r] of [...holes].sort((a, b) => b[2] - a[2])) {
    if (r < 2) continue;
    const near = standing.filter((c) => c.x + c.hw > hx - r && c.x - c.hw < hx + r && c.y + c.hh > hy - r && c.y - c.hh < hy + r);
    const i0 = Math.max(0, Math.floor((hx - r - x0) / FOG_CELL)), i1 = Math.min(cols - 1, Math.floor((hx + r - x0) / FOG_CELL));
    const j0 = Math.max(0, Math.floor((hy - r) / FOG_CELL)), j1 = Math.min(rows - 1, Math.floor((hy + r) / FOG_CELL));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const cx = x0 + (i + 0.5) * FOG_CELL, cy = (j + 0.5) * FOG_CELL, d = Math.hypot(cx - hx, cy - hy);
      if (d >= r) continue;
      const v = Math.round(sstep(r * 0.5, r, d) * 255), k = j * cols + i;
      if (v >= data[k]) continue; // an earlier unit already clears it better
      if (near.length && crosses(near, hx, hy, cx, cy)) continue; // a wall stands between
      data[k] = v;
    }
  }
  if (mem) { // explored ground stays clear a while (m: 0..1+hold, counts down while nobody sees the cell)
    const up = 1 + FOG_HOLD / FOG_FADE, down = dt / FOG_FADE;
    if (!mem.m || mem.m.length !== data.length) mem.m = new Float32Array(data.length);
    const m = mem.m;
    for (let k = 0; k < data.length; k++) { m[k] = Math.max((1 - data[k] / 255) * up, m[k] - down); data[k] = Math.round((1 - Math.min(1, m[k])) * 255); }
  }
  return { x0, y0: 0, x1, y1: rows * FOG_CELL, cell: FOG_CELL, cols, rows, data };
}

/** Fog (0 = clear .. 1 = full) at a point of the grid, bilinear; null outside of it. */
export function fogGridAt(g, x, y) {
  if (!g || x < g.x0 || x > g.x1 || y < 0 || y > g.y1) return null;
  const fx = Math.min(g.cols - 1, Math.max(0, (x - g.x0) / g.cell - 0.5)), fy = Math.min(g.rows - 1, Math.max(0, y / g.cell - 0.5));
  const i = Math.floor(fx), j = Math.floor(fy), i2 = Math.min(g.cols - 1, i + 1), j2 = Math.min(g.rows - 1, j + 1), a = fx - i, b = fy - j, d = g.data, c = g.cols;
  return ((d[j * c + i] * (1 - a) + d[j * c + i2] * a) * (1 - b) + (d[j2 * c + i] * (1 - a) + d[j2 * c + i2] * a) * b) / 255;
}
