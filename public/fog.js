// Fog of war on the town: what own units really see. Houses block the view, so the clearings are cut by walls.
// One low-resolution grid (1 = fogged, 0 = clear) over the town and its surroundings: the screen (render3d.js), the
// visibility of enemy units (game.js) and the rules (sim.js `hideInFog`, which asks the same walls) agree on it.

import { cityBlockedHigh } from './city.js';
import { toHouse } from './tilt.js';
import { EYE, HIGH, heightAt, highSight, ridge } from './map-height.js';

export const FOG_CELL = 80;
/** What has been explored stays clear for FOG_HOLD seconds after the last unit saw it, then the fog closes again over FOG_FADE seconds. */
export const FOG_HOLD = 2.5, FOG_FADE = 5;
const RAYS = [[0, 0], [-30, -30], [30, -30], [-30, 30], [30, 30]];
const sstep = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };


// Speed (V789, the same numbers as before): the houses near an eye as plain numbers, and what a standing ground eye clears is kept from one
// grid to the next (a battle line that stands was reckoned anew seven times a second: about 10 ms each time with a hundred units).
let NB = new Float64Array(256), CB = new Int32Array(64); // NB: x0, x1, y0, y1 of the houses near the eye at work; CB: those of them that can lie between the eye and the cell at work
const TURNED = []; // beside NB: the house itself when it is turned (tilt.js), else null
const REACH = 30; // how far the rays of a cell end from its middle (RAYS)
/** The same slab test for a turned house: the line seen from the house. */
function crossesTurned(c, ax, ay, bx, by) {
  const [px, py] = toHouse(c, ax, ay), [ex, ey] = toHouse(c, bx, by), dx = ex - px, dy = ey - py;
  let t0 = 0, t1 = 1;
  if (Math.abs(dx) < 1e-9) { if (Math.abs(px) > c.ow) return false; }
  else { let a = (-c.ow - px) / dx, e = (c.ow - px) / dx; if (a > e) { const t = a; a = e; e = t; } if (a > t0) t0 = a; if (e < t1) t1 = e; if (t0 > t1) return false; }
  if (Math.abs(dy) < 1e-9) { if (Math.abs(py) > c.oh) return false; }
  else { let a = (-c.oh - py) / dy, e = (c.oh - py) / dy; if (a > e) { const t = a; a = e; e = t; } if (a > t0) t0 = a; if (e < t1) t1 = e; if (t0 > t1) return false; }
  return true;
}
/** Fills CB with the houses that can lie on a line from the eye to this cell (the others every one of its five rays would pass by); returns how many. */
function between(n, ax, ay, cx, cy) {
  const lx = Math.min(ax, cx - REACH), hx = Math.max(ax, cx + REACH), ly = Math.min(ay, cy - REACH), hy = Math.max(ay, cy + REACH); let m = 0;
  for (let q = 0, e = n * 4; q < e; q += 4) if (!(hx < NB[q] || lx > NB[q + 1] || hy < NB[q + 2] || ly > NB[q + 3])) CB[m++] = q;
  return m;
}
function crossesN(m, ax, ay, bx, by) { // does the line from (ax,ay) to (bx,by) cross one of the first m houses noted in CB? (the slab test of the old crosses(), which test/fog-ref.mjs keeps)
  const dx = bx - ax, dy = by - ay, sx = Math.abs(dx) < 1e-9, sy = Math.abs(dy) < 1e-9;
  for (let p = 0; p < m; p++) {
    const q = CB[p], x0 = NB[q], x1 = NB[q + 1], y0 = NB[q + 2], y1 = NB[q + 3];
    if ((ax < x0 && bx < x0) || (ax > x1 && bx > x1) || (ay < y0 && by < y0) || (ay > y1 && by > y1)) continue;
    const turned = TURNED[q >> 2];
    if (turned) { if (crossesTurned(turned, ax, ay, bx, by)) return true; continue; }
    let t0 = 0, t1 = 1;
    if (sx) { if (ax < x0 || ax > x1) continue; }
    else { let a = (x0 - ax) / dx, e2 = (x1 - ax) / dx; if (a > e2) { const t = a; a = e2; e2 = t; } if (a > t0) t0 = a; if (e2 < t1) t1 = e2; if (t0 > t1) continue; }
    if (sy) { if (ay < y0 || ay > y1) continue; }
    else { let a = (y0 - ay) / dy, e2 = (y1 - ay) / dy; if (a > e2) { const t = a; a = e2; e2 = t; } if (a > t0) t0 = a; if (e2 < t1) t1 = e2; if (t0 > t1) continue; }
    return true;
  }
  return false;
}
// Hills for an eye that sees far (tanks and snipers of the new Classic, V814): the horizon grows ring by ring outwards, one look at the ground per cell, instead of walking the whole line to every cell
// (15 snipers on the march: 150 ms a grid before). HZ: the steepest look up to and with this cell, HV: 1 = no hill in between. Near eyes keep the exact line (ridge).
const FAR_EYE = 1600; let HZ = new Float64Array(4096), HV = new Uint8Array(4096);
function horizon(f, hx, hy, az, i0, i1, j0, j1) {
  const W = i1 - i0 + 1, need = W * (j1 - j0 + 1); if (HZ.length < need) { HZ = new Float64Array(need * 2); HV = new Uint8Array(need * 2); }
  const ie = Math.floor(hx / FOG_CELL), je = Math.floor(hy / FOG_CELL), last = Math.max(ie - i0, i1 - ie, je - j0, j1 - je);
  const cell = (i, j, k) => {
    const x = (i + 0.5) * FOG_CELL, y = (j + 0.5) * FOG_CELL, dx = x - hx, dy = y - hy, d = Math.sqrt(dx * dx + dy * dy) || 1, h = heightAt(f, x, y) - az, q = (j - j0) * W + i - i0; let m = -Infinity;
    if (k > 1) { // what the line has passed: between two cells of the ring before
      const flat = Math.abs(i - ie) === k, s = flat ? dx : dy, back = FOG_CELL / Math.abs(s), g = (flat ? y - dy * back : x - dx * back) / FOG_CELL - 0.5, mid = flat ? je : ie, lo = Math.max(mid - k + 1, flat ? j0 : i0), hi = Math.min(mid + k - 1, flat ? j1 : i1);
      const p = Math.max(lo, Math.min(hi, Math.floor(g))), n = Math.max(lo, Math.min(hi, p + 1)), t = Math.max(0, Math.min(1, g - p)), w = flat ? i - Math.sign(i - ie) - i0 : j - Math.sign(j - je) - j0;
      const a = flat ? HZ[(p - j0) * W + w] : HZ[w * W + p - i0], b = flat ? HZ[(n - j0) * W + w] : HZ[w * W + n - i0]; m = a === b ? a : a * (1 - t) + b * t;
    }
    HV[q] = m <= (h + EYE) / d + 1e-6 ? 1 : 0; HZ[q] = k ? Math.max(m, h / d) : -1e9;
  };
  if (ie >= i0 && ie <= i1 && je >= j0 && je <= j1) cell(ie, je, 0);
  for (let k = 1; k <= last; k++) {
    const a = Math.max(i0, ie - k), b = Math.min(i1, ie + k), c = Math.max(j0, je - k + 1), e = Math.min(j1, je + k - 1);
    if (je - k >= j0) for (let i = a; i <= b; i++) cell(i, je - k, k);
    if (je + k <= j1) for (let i = a; i <= b; i++) cell(i, je + k, k);
    if (ie - k >= i0) for (let j = c; j <= e; j++) cell(ie - k, j, k);
    if (ie + k <= i1) for (let j = c; j <= e; j++) cell(ie + k, j, k);
  }
  return W;
}
const STILL = new Map(); // "x|y|r" of a ground eye -> { seen, k: Int32Array | null, v: Uint8Array | null }: the cells it clears and how far
let stillCity = null, stillN = -1, stillCols = 0, stillRows = 0, stamp = 0, TK = new Int32Array(1024), TV = new Uint8Array(1024);

/** holes: [[x, y, r]] of own units; mem: { m: Float32Array | null } keeps what was explored between calls (dt seconds since the last).
 *  Returns { x0, y0, x1, y1, cell, cols, rows, data } over the whole field (data: 255 fog .. 0 clear). */
export function buildFogGrid(...a) { const job = fogJob(...a); for (;;) { const s = job.next(); if (s.done) return s.value; } }
/** The same in steps, one eye each: the picture of the new Classic spreads a grid over several frames (game.js). One job at a time. */
export function* fogJob(city, holes, w, h, mem = null, dt = 0, free = null) { // free: [from x, to x] of the ground that never has fog for this side: not reckoned (game.js fogAt never asks there)
  const x0 = 0, cols = Math.ceil(w / FOG_CELL), x1 = cols * FOG_CELL, rows = Math.ceil(h / FOG_CELL), data = new Uint8Array(cols * rows).fill(255);
  const standing = (city || []).filter((c) => !c.dead && !c.low && !c.open); // open: a lattice (the radio towers)
  const F = city?.$relief?.f ?? null; // a map with heights (map-height.js): an eye sees lower ground farther and a hill hides what lies behind it, as in the rules (sim.js eyeSeesHigh)
  if (city !== stillCity || standing.length !== stillN || cols !== stillCols || rows !== stillRows) { STILL.clear(); stillCity = city; stillN = standing.length; stillCols = cols; stillRows = rows; } // a house fell: every eye looks anew
  stamp++;
  const kept = [];
  for (const hole of [...holes].sort((a, b) => b[2] - a[2])) {
    const [hx, hy, r0, hz, own] = hole, hill = F && !(hz >= 1e6) && !hole[5] ? F : null, r = hill ? r0 * (1 + HIGH.sightMax) : r0, ez = hill ? heightAt(hill, hx, hy) + (hz || 0) : 0; // r: as far as it can see at the most (onto low ground); hole[5]: an aircraft // hz: eye height of a unit on a roof (it looks over low houses, never through high ones, nor through its own)
    if (r < 2 || kept.some((q) => q[2] >= r0 * 0.92 && (q[3] || 0) >= (hz || 0) /* a lower eye does not stand for a higher one */ && Math.hypot(q[0] - hx, q[1] - hy) < 90)) continue; // a crowd of units on one spot clears it once
    kept.push(hole);
    const key = hz ? null : hx + '|' + hy + '|' + r; let st = key === null ? null : STILL.get(key); // (an eye on a roof looks by the heights of the houses, which change as they are shot down: never kept)
    if (st) st.seen = stamp;
    if (st && st.k) { const K = st.k, V = st.v; for (let q = 0; q < K.length; q++) if (V[q] < data[K[q]]) data[K[q]] = V[q]; continue; } // it stands where it stood: the same cells, the same numbers
    const all = !!st; // seen at this very place the last time: this time every cell it clears is reckoned and kept (not only those no other eye clears better)
    if (key !== null && !st) STILL.set(key, { seen: stamp, k: null, v: null });
    const near = hz >= 1e6 ? [] : standing.filter((c) => c.x + c.hw > hx - r && c.x - c.hw < hx + r && c.y + c.hh > hy - r && c.y - c.hh < hy + r), nn = near.length;
    if (!hz && nn) { if (NB.length < nn * 4) { NB = new Float64Array(nn * 8); CB = new Int32Array(nn * 2); } for (let q = 0; q < nn; q++) { const c = near[q]; NB[q * 4] = c.x - c.hw; NB[q * 4 + 1] = c.x + c.hw; NB[q * 4 + 2] = c.y - c.hh; NB[q * 4 + 3] = c.y + c.hh; TURNED[q] = c.cs === undefined ? null : c; } }
    const i0 = Math.max(0, Math.floor((hx - r - x0) / FOG_CELL)), i1 = Math.min(cols - 1, Math.floor((hx + r - x0) / FOG_CELL));
    const o0 = free ? Math.ceil(free[0] / FOG_CELL) : 0, o1 = free ? Math.floor(free[1] / FOG_CELL) - 1 : -1; // the columns that lie in it whole
    const j0 = Math.max(0, Math.floor((hy - r) / FOG_CELL)), j1 = Math.min(rows - 1, Math.floor((hy + r) / FOG_CELL));
    let tn = 0; if (all) { const need = (i1 - i0 + 1) * (j1 - j0 + 1); if (need > 0 && TK.length < need) { TK = new Int32Array(need * 2); TV = new Uint8Array(need * 2); } }
    const wide = hill && r0 > FAR_EYE && hx >= 0 && hy >= 0 && hx < x1 && hy < rows * FOG_CELL ? horizon(hill, hx, hy, ez + EYE, i0, i1, j0, j1) : 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      if (i >= o0 && i <= o1) { i = o1; continue; }
      const cx = x0 + (i + 0.5) * FOG_CELL, cy = (j + 0.5) * FOG_CELL, d = Math.hypot(cx - hx, cy - hy);
      let rr = r0;
      let cz = 0;
      if (hill) { if (d >= r) continue; cz = heightAt(hill, cx, cy); rr = r0 * highSight(ez - cz); }
      if (d >= rr) continue;
      const v = Math.round(sstep(rr * 0.5, rr, d) * 255), k = j * cols + i;
      if (!all && v >= data[k]) continue; // an earlier unit already clears it better
      if (hill && (wide ? !HV[(j - j0) * wide + i - i0] : ridge(hill, hx, hy, ez + EYE, cx, cy, cz + EYE))) continue; // (the dear question comes last)
      let f = 1; // how much of the cell the unit sees: five rays (middle and four corners) so a wall edge fades instead of cutting a step
      if (nn) { let seen = 0; const m = hz ? 0 : between(nn, hx, hy, cx, cy); const rays = wide && d > FAR_EYE ? 1 : RAYS.length; /* far off on a map with hills: the middle of the cell will do, blur() softens it */ for (let q = 0; q < rays; q++) { const ox = RAYS[q][0], oy = RAYS[q][1]; if (hz ? !cityBlockedHigh(near, hx, hy, hz, cx + ox, cy + oy, 0, own) : !crossesN(m, hx, hy, cx + ox, cy + oy)) seen++; } f = seen / rays; if (!f) continue; }
      const val = Math.round(255 - (255 - v) * f);
      if (all) { TK[tn] = k; TV[tn++] = val; }
      if (val < data[k]) data[k] = val;
    }
    if (all) { st.k = TK.slice(0, tn); st.v = TV.slice(0, tn); }
    yield;
  }
  for (const [key, st] of STILL) if (st.seen !== stamp) STILL.delete(key); // it has moved on or is gone
  if (mem) { // explored ground stays clear a while (m: 0..1+hold, counts down while nobody sees the cell)
    const up = 1 + FOG_HOLD / FOG_FADE, down = dt / FOG_FADE;
    if (!mem.m || mem.m.length !== data.length) mem.m = new Float32Array(data.length);
    const m = mem.m;
    for (let k = 0; k < data.length; k++) { m[k] = Math.max((1 - data[k] / 255) * up, m[k] - down); data[k] = Math.round((1 - Math.min(1, m[k])) * 255); }
  }
  return { x0, y0: 0, x1, y1: rows * FOG_CELL, cell: FOG_CELL, cols, rows, data: blur(data, cols, rows) };
}

/** One soft pass (1 2 1 both ways): clearings get round edges instead of staircases. */
function blur(d, cols, rows) {
  const a = new Uint8Array(d.length), o = new Uint8Array(d.length);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const k = j * cols + i; a[k] = (d[k - (i > 0 ? 1 : 0)] + 2 * d[k] + d[k + (i < cols - 1 ? 1 : 0)] + 2) >> 2; }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const k = j * cols + i; o[k] = (a[k - (j > 0 ? cols : 0)] + 2 * a[k] + a[k + (j < rows - 1 ? cols : 0)] + 2) >> 2; }
  return o;
}

/** Fog (0 = clear .. 1 = full) at a point of the grid, bilinear; null outside of it. */
export function fogGridAt(g, x, y) {
  if (!g || x < g.x0 || x > g.x1 || y < 0 || y > g.y1) return null;
  const fx = Math.min(g.cols - 1, Math.max(0, (x - g.x0) / g.cell - 0.5)), fy = Math.min(g.rows - 1, Math.max(0, y / g.cell - 0.5));
  const i = Math.floor(fx), j = Math.floor(fy), i2 = Math.min(g.cols - 1, i + 1), j2 = Math.min(g.rows - 1, j + 1), a = fx - i, b = fy - j, d = g.data, c = g.cols;
  return ((d[j * c + i] * (1 - a) + d[j * c + i2] * a) * (1 - b) + (d[j2 * c + i] * (1 - a) + d[j2 * c + i2] * a) * b) / 255;
}
