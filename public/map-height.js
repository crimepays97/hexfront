import { inside } from './tilt.js';
// map-height.js - the heights of a map (map editor, Bene 31.12.2026, docs/features/gelaende-hoehen.md): hills, valleys, slopes and cliffs.
// How a map keeps them, how the tools of the editor shape them, how steep a place is and whether the ground hides one place from another. No DOM and no three.
//   map.height = { key: text }: blocks of 32 x 32 points, one point every 50 field units (HP) ON the lines of the grid (point (i, j) lies at x = i * HP, y = j * HP),
//   key = column * 1000 + row of the block. A map without heights has no `height`: everything is 0 and nothing here is asked.
//   The text of a block: 1024 values, each two characters of ABC (the height in steps of HSTEP over HMIN), followed by how often it repeats (none = once).
export const HP = 50, BLOCK = 32, SPAN = HP * BLOCK, HSTEP = 4, HMIN = -272, HMAX = 1360; // -8 m .. +40 m at 34 field units a metre, steps of 12 cm (chosen by the AI)
const N = BLOCK * BLOCK, ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#$%&()*+,-.', AT = new Map([...ABC].map((c, i) => [c, i])), ZERO = -HMIN / HSTEP, TOP = (HMAX - HMIN) / HSTEP;
/** How steep is what (rise over run between neighbouring points): up to `steep` everybody, up to `cliff` men on foot only and slower, above nobody (Bene 31.12.2026; the numbers chosen by the AI). */
export const SLOPE = { steep: 0.4, cliff: 1.0, pace: 0.7 };
/** Stairs and ladders (map-assets.js, `step`): how fast a man gets up them, as a part of his pace. They lead men over a cliff; no vehicle takes them. */
export const STEP = { stairs: 1, ladder: 0.35 };
/** The eye of a unit on the ground and the place it is hit, over the ground (field units; chosen by the AI). */
export const EYE = 60, BODY_Z = 30;
/** High ground (Bene 31.12.2026: sight and range, no damage, no malus uphill): per field unit the shooter stands higher. 1 % of range and 2 % of sight a metre, capped (chosen by the AI). */
export const HIGH = { range: 0.01 / 34, rangeMax: 0.15, sight: 0.02 / 34, sightMax: 0.3 };

const clampZ = (z) => Math.max(HMIN, Math.min(HMAX, Math.round(z / HSTEP) * HSTEP));
/** Text of a block -> its 1024 heights in field units, or null when it is none. */
export function unpackH(text) {
  if (typeof text !== 'string') return null; const out = new Int16Array(N); let n = 0;
  for (let i = 0; i < text.length;) {
    const a = AT.get(text[i++]), b = AT.get(text[i++]); if (a === undefined || b === undefined) return null; const v = a * 64 + b; if (v > TOP) return null;
    let r = 0; while (i < text.length && text[i] >= '0' && text[i] <= '9' && r <= N) r = r * 10 + +text[i++];
    r ||= 1; if (n + r > N) return null; out.fill(v * HSTEP + HMIN, n, n + r); n += r;
  }
  return n === N ? out : null;
}
export function packH(a) { let s = ''; for (let i = 0; i < N;) { let j = i + 1; while (j < N && a[j] === a[i]) j++; const v = (a[i] - HMIN) / HSTEP; s += ABC[v >> 6] + ABC[v & 63] + (j - i > 1 ? j - i : ''); i = j; } return s; }
/** The heights of a map as they may stand in a map of this size, or undefined: broken blocks, blocks outside and flat blocks fall away. */
export function cleanHeight(g, w, h) {
  if (!g || typeof g !== 'object') return undefined; const out = {};
  for (const [key, text] of Object.entries(g)) {
    const k = +key, c = Math.floor(k / 1000), r = k % 1000; if (!Number.isInteger(k) || k < 0 || c * SPAN > w || r * SPAN > h) continue;
    const a = unpackH(text); if (!a) continue;
    for (let j = 0; j < BLOCK; j++) for (let i = 0; i < BLOCK; i++) if ((c * BLOCK + i) * HP > w || (r * BLOCK + j) * HP > h) a[j * BLOCK + i] = 0; // nothing beyond the rim
    if (a.some((v) => v)) out[k] = packH(a);
  }
  return Object.keys(out).length ? out : undefined;
}

/** The heights of a map as one field: { cols, rows, z: Int16Array (field units), w, h }, or null for a flat map. Kept per map and brought up to date by the tools below;
 *  a map whose `height` was exchanged (undo, load) gets a new one. */
const FIELDS = new WeakMap();
export function heightField(map, make = false) {
  if (!map?.height && !make) return null;
  let e = FIELDS.get(map);
  if (!e || e.src !== map.height || e.f.w !== map.w || e.f.h !== map.h) {
    const cols = Math.round(map.w / HP) + 1, rows = Math.round(map.h / HP) + 1, z = new Int16Array(cols * rows);
    for (const [key, text] of Object.entries(map.height ?? {})) {
      const a = unpackH(text); if (!a) continue; const c0 = Math.floor(+key / 1000) * BLOCK, r0 = (+key % 1000) * BLOCK;
      for (let j = 0; j < BLOCK && r0 + j < rows; j++) for (let i = 0; i < BLOCK && c0 + i < cols; i++) z[(r0 + j) * cols + c0 + i] = a[j * BLOCK + i];
    }
    FIELDS.set(map, (e = { src: map.height, f: { cols, rows, z, w: map.w, h: map.h } }));
  }
  return e.f;
}
/** Writes the points [i0..i1] x [j0..j1] of the field back into the texts of the map. */
function store(map, f, i0, j0, i1, j1) {
  map.height ??= {};
  for (let c = Math.floor(i0 / BLOCK); c <= Math.floor(i1 / BLOCK); c++) for (let r = Math.floor(j0 / BLOCK); r <= Math.floor(j1 / BLOCK); r++) {
    const a = new Int16Array(N); let any = false;
    for (let j = 0; j < BLOCK; j++) for (let i = 0; i < BLOCK; i++) { const x = c * BLOCK + i, y = r * BLOCK + j; if (x < f.cols && y < f.rows) { const v = f.z[y * f.cols + x]; a[j * BLOCK + i] = v; any ||= v !== 0; } }
    if (any) map.height[c * 1000 + r] = packH(a); else delete map.height[c * 1000 + r];
  }
  if (!Object.keys(map.height).length) delete map.height;
  const e = FIELDS.get(map); if (e) e.src = map.height; // the field is still the truth of this map
}

/** Height of the ground at a place (field units), mixed between the four points round it. A flat map (f null): 0. */
export function heightAt(f, x, y) {
  if (!f) return 0;
  const gx = Math.max(0, Math.min(f.cols - 1, x / HP)), gy = Math.max(0, Math.min(f.rows - 1, y / HP)), i = Math.min(f.cols - 2, Math.floor(gx)), j = Math.min(f.rows - 2, Math.floor(gy)), u = gx - i, v = gy - j, o = j * f.cols + i, z = f.z;
  // every square of the grid is two flat triangles, cut from its right upper to its left lower corner: exactly the ground the picture draws (map-view3d.js)
  return u + v <= 1 ? z[o] + u * (z[o + 1] - z[o]) + v * (z[o + f.cols] - z[o]) : z[o + f.cols + 1] + (1 - u) * (z[o + f.cols] - z[o + f.cols + 1]) + (1 - v) * (z[o + 1] - z[o + f.cols + 1]);
}
/** How steep the square of the grid round a place is: the largest rise over run along its four sides and two diagonals. */
export function slopeAt(f, x, y) {
  if (!f) return 0;
  const i = Math.max(0, Math.min(f.cols - 2, Math.floor(x / HP))), j = Math.max(0, Math.min(f.rows - 2, Math.floor(y / HP))), o = j * f.cols + i, a = f.z[o], b = f.z[o + 1], c = f.z[o + f.cols], d = f.z[o + f.cols + 1];
  return Math.max(Math.abs(a - b), Math.abs(c - d), Math.abs(a - c), Math.abs(b - d), Math.abs(a - d) / Math.SQRT2, Math.abs(b - c) / Math.SQRT2) / HP;
}
/** Sets every point of the map to height(x, y) (field units, brought into the allowed steps): for tests and tools that shape a whole map at once. Returns the field. */
export function setHeights(map, height) {
  const f = heightField(map, true);
  for (let j = 0; j < f.rows; j++) for (let i = 0; i < f.cols; i++) f.z[j * f.cols + i] = clampZ(height(i * HP, j * HP));
  store(map, f, 0, 0, f.cols - 1, f.rows - 1);
  return f;
}
/** 0 gentle (everybody), 1 steep (on foot only), 2 cliff (nobody). */
export const slopeClass = (s) => (s > SLOPE.cliff ? 2 : s > SLOPE.steep ? 1 : 0);

/** The squares of the grid whose kind is `want` as few large rectangles { x, y, hw, hh } (like the water of a map: runs along a row, equal runs of neighbouring rows joined).
 *  kindOf(i, j): the kind of the square between the points (i, j) and (i + 1, j + 1). */
export function squareRects(f, kindOf, want) {
  const out = []; let open = new Map(); // "i0,i1" -> the rectangle that ended in the row above
  for (let j = 0; j < f.rows - 1; j++) {
    const now = new Map();
    for (let i = 0; i < f.cols - 1; i++) {
      if (kindOf(i, j) !== want) continue;
      let i1 = i; while (i1 + 1 < f.cols - 1 && kindOf(i1 + 1, j) === want) i1++;
      const key = i + ',' + i1, r = open.get(key);
      if (r) { r.j1 = j; now.set(key, r); } else { const q = { i0: i, i1, j0: j, j1: j }; out.push(q); now.set(key, q); }
      i = i1;
    }
    open = now;
  }
  return out.map((q) => ({ x: ((q.i0 + q.i1 + 1) / 2) * HP, y: ((q.j0 + q.j1 + 1) / 2) * HP, hw: ((q.i1 - q.i0 + 1) / 2) * HP, hh: ((q.j1 - q.j0 + 1) / 2) * HP }));
}
/** What the rules of a match know of the heights of a map: rel = { f: the heights, steps: [{ x, y, hw, hh, (turned: tilt.js), pace }] the stairs and ladders }.
 *  The kind of a square for the paths: 0 everybody, 1 steep (no vehicle), 2 cliff (nobody). Stairs and ladders make a cliff a place for men. */
export function squareKind(rel, i, j) {
  const k = slopeClass(slopeAt(rel.f, (i + 0.5) * HP, (j + 0.5) * HP));
  if (k && rel.steps.length) for (const s of rel.steps) if (inside(s, (i + 0.5) * HP, (j + 0.5) * HP, HP / 2)) return 1;
  return k;
}
/** A bump (Bene 01.01.2027: it must not matter to a man on foot): the ground round a steep square rises less than a man is tall within 100 units to each side. The numbers chosen by the AI. */
const BUMP = { z: 68, n: 2 };
function isBump(f, x, y) {
  const ci = Math.floor(x / HP), cj = Math.floor(y / HP); let lo = 1e9, hi = -1e9;
  for (let j = Math.max(0, cj - BUMP.n); j <= Math.min(f.rows - 1, cj + 1 + BUMP.n); j++) for (let i = Math.max(0, ci - BUMP.n); i <= Math.min(f.cols - 1, ci + 1 + BUMP.n); i++) { const z = f.z[j * f.cols + i]; if (z < lo) lo = z; if (z > hi) hi = z; }
  return hi - lo < BUMP.z;
}
/** The part of his pace a man on foot keeps at a place: on stairs all of it, on a ladder little, on a steep slope SLOPE.pace (not on a mere bump), else all. */
export function paceAt(rel, x, y) {
  for (const s of rel.steps) if (inside(s, x, y)) return s.pace;
  return slopeAt(rel.f, x, y) > SLOPE.steep && !isBump(rel.f, x, y) ? SLOPE.pace : 1;
}
/** Does the ground hide (bx, by, bz) from (ax, ay, az)? Heights are absolute (ground + eye). A point of the line under the ground between the two ends blocks;
 *  the two ends themselves never do (a unit is not hidden by the slope it stands on). */
export function ridge(f, ax, ay, az, bx, by, bz) {
  if (!f) return false;
  const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy), n = Math.ceil(l / HP); if (n < 2) return false;
  for (let k = 1; k < n; k++) { const t = k / n; if (heightAt(f, ax + dx * t, ay + dy * t) > az + (bz - az) * t + 1e-6) return true; }
  return false;
}
/** Factor on the range of a shooter that stands dz higher than his target (never under 1), and on how far an eye sees a place dz below it. */
export const highRange = (dz) => 1 + Math.max(0, Math.min(HIGH.rangeMax, dz * HIGH.range));
export const highSight = (dz) => 1 + Math.max(0, Math.min(HIGH.sightMax, dz * HIGH.sight));

/** How much of the brush arrives at distance d from its middle: 1 inside the hard part, then running out softly to the rim. */
export function falloffH(d, radius, hard) { const inner = Math.min(radius * hard, radius - HP * 0.5), outer = Math.max(radius, inner + HP); if (d <= inner) return 1; if (d >= outer) return 0; const t = 1 - (d - inner) / (outer - inner); return t * t * (3 - 2 * t); }

/** One stroke of a height tool, from pressing to letting go. mode: 'up', 'down' (by `amount` field units at full strength), 'smooth', 'level' (to the height under the first touch, or `level`).
 *  to(x, y) goes on in a straight line and returns the changed part [x0, y0, x1, y1] (field units) or null. A place takes the strongest touch of the stroke, not the sum:
 *  one stroke raises by `amount` at most, however long the brush rests. */
export function heightStroke(map, mode, { radius, hard = 0.5, strength = 1, amount = 136, level = null, clip = null }) {
  const f = heightField(map, true), was = Int16Array.from(f.z), mask = new Float32Array(f.z.length); let last = null, target = level;
  const mean = (i, j) => { let s = 0, n = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const x = i + a, y = j + b; if (x >= 0 && y >= 0 && x < f.cols && y < f.rows) { s += was[y * f.cols + x]; n++; } } return s / n; };
  return { to(x, y) {
    const [ax, ay] = last ?? [x, y], dx = x - ax, dy = y - ay, l2 = dx * dx + dy * dy, R = radius + HP; last = [x, y]; target ??= heightAt({ ...f, z: was }, x, y);
    const i0 = Math.max(0, Math.floor((Math.min(x, ax) - R) / HP)), i1 = Math.min(f.cols - 1, Math.ceil((Math.max(x, ax) + R) / HP)), j0 = Math.max(0, Math.floor((Math.min(y, ay) - R) / HP)), j1 = Math.min(f.rows - 1, Math.ceil((Math.max(y, ay) + R) / HP));
    let box = null;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const px = i * HP, py = j * HP; if (clip && (px < clip[0] || py < clip[1] || px > clip[2] || py > clip[3])) continue;
      const t = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0, m = falloffH(Math.hypot(px - ax - t * dx, py - ay - t * dy), radius, hard) * strength, n = j * f.cols + i;
      if (m <= mask[n]) continue; mask[n] = m;
      const o = was[n], v = clampZ(mode === 'up' ? o + amount * m : mode === 'down' ? o - amount * m : mode === 'smooth' ? o + (mean(i, j) - o) * m : o + (target - o) * m);
      if (v === f.z[n]) continue; f.z[n] = v; box = box ? [Math.min(box[0], i), Math.min(box[1], j), Math.max(box[2], i), Math.max(box[3], j)] : [i, j, i, j];
    }
    if (!box) return null; store(map, f, box[0], box[1], box[2], box[3]);
    return [box[0] * HP, box[1] * HP, box[2] * HP, box[3] * HP];
  } };
}
/** A ramp (Bene 31.12.2026): between two places the ground rises in a straight line from the height at the one to the height at the other, `width` wide, with a soft rim of `soft`
 *  on both sides. Returns the changed part [x0, y0, x1, y1] or null. */
export function ramp(map, ax, ay, bx, by, width, soft = 100) {
  const f = heightField(map, true), dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy; if (l2 < 1) return null;
  const za = heightAt(f, ax, ay), zb = heightAt(f, bx, by), R = width / 2 + soft + HP, was = Int16Array.from(f.z); let box = null;
  const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - R) / HP)), i1 = Math.min(f.cols - 1, Math.ceil((Math.max(ax, bx) + R) / HP)), j0 = Math.max(0, Math.floor((Math.min(ay, by) - R) / HP)), j1 = Math.min(f.rows - 1, Math.ceil((Math.max(ay, by) + R) / HP));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const px = i * HP, py = j * HP, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)), d = Math.hypot(px - ax - t * dx, py - ay - t * dy), m = d <= width / 2 ? 1 : d >= width / 2 + soft ? 0 : 1 - (d - width / 2) / soft; if (m <= 0) continue;
    const n = j * f.cols + i, k = m * m * (3 - 2 * m), v = clampZ(was[n] + (za + (zb - za) * t - was[n]) * k); if (v === f.z[n]) continue;
    f.z[n] = v; box = box ? [Math.min(box[0], i), Math.min(box[1], j), Math.max(box[2], i), Math.max(box[3], j)] : [i, j, i, j];
  }
  if (!box) return null; store(map, f, box[0], box[1], box[2], box[3]);
  return [box[0] * HP, box[1] * HP, box[2] * HP, box[3] * HP];
}
/** A building levels the ground under it (Bene 31.12.2026): inside the box { x, y, hw, hh } everything gets the height at its middle, outside it runs back to the old ground over `soft`.
 *  Only on a map that has heights. Returns the changed part or null. */
export function levelUnder(map, box, soft = 100, to = null) { // to: this height instead of the one at the middle (water: the level of the lake)
  const f = heightField(map); if (!f) return null;
  const z = clampZ(to ?? heightAt(f, box.x, box.y)), R = soft + HP, was = Int16Array.from(f.z); let out = null;
  const i0 = Math.max(0, Math.floor((box.x - box.hw - R) / HP)), i1 = Math.min(f.cols - 1, Math.ceil((box.x + box.hw + R) / HP)), j0 = Math.max(0, Math.floor((box.y - box.hh - R) / HP)), j1 = Math.min(f.rows - 1, Math.ceil((box.y + box.hh + R) / HP));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const d = Math.hypot(Math.max(0, Math.abs(i * HP - box.x) - box.hw), Math.max(0, Math.abs(j * HP - box.y) - box.hh)), m = d <= 0 ? 1 : d >= soft ? 0 : 1 - d / soft; if (m <= 0) continue;
    const n = j * f.cols + i, k = m * m * (3 - 2 * m), v = clampZ(was[n] + (z - was[n]) * k); if (v === f.z[n]) continue;
    f.z[n] = v; out = out ? [Math.min(out[0], i), Math.min(out[1], j), Math.max(out[2], i), Math.max(out[3], j)] : [i, j, i, j];
  }
  if (!out) return null; store(map, f, out[0], out[1], out[2], out[3]);
  return [out[0] * HP, out[1] * HP, out[2] * HP, out[3] * HP];
}
/** Is the straight way from a to b too steep somewhere: 0 no, 1 steep, 2 cliff (the editor marks roads with it). */
export function steepAlong(f, ax, ay, bx, by) {
  if (!f) return 0; const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (HP / 2))); let worst = 0;
  for (let k = 0; k <= n && worst < 2; k++) worst = Math.max(worst, slopeClass(slopeAt(f, ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n)));
  return worst;
}
