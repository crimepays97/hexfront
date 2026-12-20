// flag-check.js - finds forbidden symbols (unconstitutional / banned signs, §§ 86, 86a StGB) in a flag design (Ben 20.12.2026). No DOM, no canvas: the server runs it too (src/game-room.ts).
// How: the design is drawn with its own small scanline rasteriser (same layer maths as drawDesign), every colour of the picture is cut into its connected pieces, and each piece (and each
// pair of neighbouring pieces, for the double rune) is scaled to 32 x 32 and compared with templates of the signs: turned in 5 degree steps, mirrored, thin and thick, slanted.
// It is a net, not a wall: it finds the sign when it is drawn recognisably and as ONE colour, it cannot know every variant. The list of signs is at the bottom (SIGNS).
import { SHAPES, FLAG_W, FLAG_H } from './flag-design.js';

const GW = 155, GH = 100;      // the grid a design is drawn on (4 x 4 pixels of the 620 x 400 canvas per cell)
const N = 32;                  // the size a piece is compared at
const MIN_CELLS = 36;          // smaller pieces are dust

// ---------- the path of a shape as polygons (the shapes are written for a canvas 2D context) ----------
function recorder() {
  const subs = []; let cur = null;
  const begin = () => { cur = []; subs.push(cur); };
  const g = {
    beginPath() { subs.length = 0; cur = null; },
    moveTo(x, y) { begin(); cur.push([x, y]); },
    lineTo(x, y) { if (!cur) begin(); cur.push([x, y]); },
    closePath() { cur = null; },
    bezierCurveTo(x1, y1, x2, y2, x3, y3) {
      if (!cur) begin();
      const [x0, y0] = cur[cur.length - 1] ?? [x1, y1];
      for (let i = 1; i <= 12; i++) { const t = i / 12, u = 1 - t; cur.push([u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3]); }
    },
    arc(cx, cy, r, a0, a1, ccw) { this.ellipse(cx, cy, r, r, 0, a0, a1, ccw); },
    ellipse(cx, cy, rx, ry, _rot, a0, a1, ccw) {
      let d = a1 - a0;
      if (!ccw) { if (d >= 2 * Math.PI) d = 2 * Math.PI; else while (d < 0) d += 2 * Math.PI; }
      else { if (d <= -2 * Math.PI) d = -2 * Math.PI; else while (d > 0) d -= 2 * Math.PI; }
      const n = Math.max(4, Math.ceil((Math.abs(d) / (2 * Math.PI)) * 40));
      if (!cur) begin();
      for (let i = 0; i <= n; i++) { const a = a0 + (d * i) / n; cur.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); }
    },
  };
  return { g, subs };
}
const unitPaths = {};
function unitPath(id) { if (!unitPaths[id]) { const { g, subs } = recorder(); SHAPES[id][2](g); unitPaths[id] = subs.map((s) => s.slice()); } return unitPaths[id]; }

/** Calls put(x, y) for every grid cell whose centre lies inside the polygons (even-odd over all of them together). */
function scan(polys, put) {
  let y0 = Infinity, y1 = -Infinity;
  for (const p of polys) for (const [, y] of p) { if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const ra = Math.max(0, Math.floor(y0 - 0.5)), rb = Math.min(GH - 1, Math.ceil(y1 - 0.5));
  for (let r = ra; r <= rb; r++) {
    const yc = r + 0.5, xs = [];
    for (const p of polys) for (let i = 0; i < p.length; i++) {
      const [ax, ay] = p[i], [bx, by] = p[(i + 1) % p.length];
      if ((ay <= yc && by > yc) || (by <= yc && ay > yc)) xs.push(ax + ((yc - ay) * (bx - ax)) / (by - ay));
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) for (let c = Math.max(0, Math.ceil(xs[k] - 0.5)); c < GW && c + 0.5 < xs[k + 1]; c++) put(c, r);
  }
}

// ---------- the design as a picture ----------
function rasterise(d) {
  const px = new Float32Array(GW * GH * 3);
  const bg = parse(d.b);
  for (let i = 0; i < GW * GH; i++) { px[i * 3] = bg[0]; px[i * 3 + 1] = bg[1]; px[i * 3 + 2] = bg[2]; }
  for (const l of d.l) {
    const [s, x, y, w, h, rot, k, col, o] = l;
    if (!SHAPES[s]) continue;
    const cr = Math.cos((rot * Math.PI) / 180), sr = Math.sin((rot * Math.PI) / 180), tk = Math.tan((k * Math.PI) / 180), sx = (w * FLAG_W * GW) / FLAG_W, sy = (h * FLAG_H * GH) / FLAG_H;
    const polys = unitPath(s).map((p) => p.map(([ux, uy]) => { const a = ux * sx, b = uy * sy, c = a + tk * b; return [c * cr - b * sr + x * GW, c * sr + b * cr + y * GH]; }));
    const c = parse(col);
    scan(polys, (cx, cy) => { const i = (cy * GW + cx) * 3; px[i] += (c[0] - px[i]) * o; px[i + 1] += (c[1] - px[i + 1]) * o; px[i + 2] += (c[2] - px[i + 2]) * o; });
  }
  return px;
}
function parse(c) { return /^#[0-9a-f]{6}$/i.test(c) ? [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)] : [255, 255, 255]; }

// ---------- pieces ----------
const close = (m) => { // dilate then erode with 3 x 3: a hairline gap between two bars does not hide a sign
  const dl = new Uint8Array(m.length), er = new Uint8Array(m.length);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    let v = 0; for (let j = -1; j <= 1 && !v; j++) for (let i = -1; i <= 1; i++) { const a = x + i, b = y + j; if (a >= 0 && b >= 0 && a < GW && b < GH && m[b * GW + a]) { v = 1; break; } }
    dl[y * GW + x] = v;
  }
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    let v = 1; for (let j = -1; j <= 1 && v; j++) for (let i = -1; i <= 1; i++) { const a = x + i, b = y + j; if (a < 0 || b < 0 || a >= GW || b >= GH || !dl[b * GW + a]) { v = 0; break; } }
    er[y * GW + x] = v;
  }
  return er;
};
function pieces(mask) {
  const seen = new Uint8Array(mask.length), out = [];
  for (let s = 0; s < mask.length; s++) {
    if (!mask[s] || seen[s]) continue;
    const st = [s], cells = []; seen[s] = 1; let x0 = GW, y0 = GH, x1 = 0, y1 = 0;
    while (st.length) {
      const c = st.pop(), x = c % GW, y = (c / GW) | 0; cells.push(c);
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (x > 0 && mask[c - 1] && !seen[c - 1]) { seen[c - 1] = 1; st.push(c - 1); }
      if (x < GW - 1 && mask[c + 1] && !seen[c + 1]) { seen[c + 1] = 1; st.push(c + 1); }
      if (y > 0 && mask[c - GW] && !seen[c - GW]) { seen[c - GW] = 1; st.push(c - GW); }
      if (y < GH - 1 && mask[c + GW] && !seen[c + GW]) { seen[c + GW] = 1; st.push(c + GW); }
    }
    if (cells.length >= MIN_CELLS && x1 - x0 >= 6 && y1 - y0 >= 6) out.push({ cells, x0, y0, x1, y1, area: cells.length });
  }
  return out.sort((a, b) => b.area - a.area).slice(0, 12);
}
/** The cells of one or more pieces as a 32 x 32 picture of their common bounding box (stretched to a square: size and proportions do not matter). */
function normal(ps) {
  const x0 = Math.min(...ps.map((p) => p.x0)), y0 = Math.min(...ps.map((p) => p.y0)), x1 = Math.max(...ps.map((p) => p.x1)) + 1, y1 = Math.max(...ps.map((p) => p.y1)) + 1;
  const w = x1 - x0, h = y1 - y0, on = new Uint8Array(w * h);
  for (const p of ps) for (const c of p.cells) on[((c / GW) | 0) * w - y0 * w + (c % GW) - x0] = 1;
  const o = new Uint8Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    let n = 0;
    for (const [a, b] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) n += on[Math.min(h - 1, Math.floor(((j + b) / N) * h)) * w + Math.min(w - 1, Math.floor(((i + a) / N) * w))];
    o[j * N + i] = n >= 2 ? 1 : 0;
  }
  return o;
}
const cnt = (m) => { let n = 0; for (const v of m) n += v; return n; };
/** How much of the picture fills its convex hull (a blob is near 1, a cross or a hooked cross is well below). */
function solidity(m) {
  const pts = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (m[y * N + x]) pts.push([x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]);
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), h = [];
  for (const p of pts) { while (h.length >= 2 && cr(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); }
  const lo = h.length + 1;
  for (let i = pts.length - 2; i >= 0; i--) { const p = pts[i]; while (h.length >= lo && cr(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); }
  let a = 0; for (let i = 0; i + 1 < h.length; i++) a += h[i][0] * h[i + 1][1] - h[i + 1][0] * h[i][1];
  return a ? cnt(m) / (Math.abs(a) / 2) : 1;
}
const pic = (m) => ({ m, n: cnt(m), sol: solidity(m) });
const iou = (a, b) => { let i = 0, u = 0; for (let k = 0; k < a.length; k++) { if (a[k] && b[k]) i++; if (a[k] || b[k]) u++; } return u ? i / u : 0; };

// ---------- the templates: drawn from rectangles and thick strokes, turned and mirrored ----------
const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const stroke = (pts, t) => { const o = []; for (let i = 0; i + 1 < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1], dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, nx = (-dy / L) * (t / 2), ny = (dx / L) * (t / 2), ex = (dx / L) * (t / 2), ey = (dy / L) * (t / 2); o.push([[ax - ex + nx, ay - ey + ny], [bx + ex + nx, by + ey + ny], [bx + ex - nx, by + ey - ny], [ax - ex - nx, ay - ey - ny]]); } return o; };
function templatePolys(parts, deg, mirror, shear) { // parts: polygons in -1..1; the result is in grid cells (a 120-cell frame in the middle)
  const c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180), tk = Math.tan((shear * Math.PI) / 180), S = 34;
  return parts.map((p) => p.map(([x, y]) => { const a = (mirror ? -x : x) + tk * y; return [a * c * S - y * s * S + GW / 2, a * s * S + y * c * S * 1 + GH / 2]; }));
}
function draw(parts, deg, mirror, shear) {
  const m = new Uint8Array(GW * GH);
  for (const p of templatePolys(parts, deg, mirror, shear)) scan([p], (x, y) => { m[y * GW + x] = 1; });
  const ps = pieces(close(m));
  return ps.length ? normal(ps) : null;
}

/** a: how far the four arms reach (top, right, bottom, left), 1 = full; hand drawn crosses have arms of different length */
/** A palette shape (as the designer draws it), turned: the harmless things a hooked cross could be mistaken for. */
function drawShape(id, deg) {
  const c = Math.cos((deg * Math.PI) / 180), sn = Math.sin((deg * Math.PI) / 180), S = 68, m = new Uint8Array(GW * GH);
  scan(unitPath(id).map((p) => p.map(([x, y]) => [(x * c - y * sn) * S + GW / 2, (x * sn + y * c) * S + GH / 2])), (x, y) => { m[y * GW + x] = 1; });
  const ps = pieces(close(m));
  return ps.length ? normal(ps) : null;
}
const swastika = (t, h, a = [1, 1, 1, 1]) => [R(-a[3], -t / 2, a[1], t / 2), R(-t / 2, -a[0], t / 2, a[2]), R(-t / 2, -a[0], h, -a[0] + t), R(a[1] - t, -t / 2, a[1], h), R(-h, a[2] - t, t / 2, a[2]), R(-a[3], -h, -a[3] + t, t / 2)];
const sigRune = (ox, t, a) => stroke([[ox + 0.55 * a, -1], [ox - 0.05 * a, -0.33], [ox + 0.55 * a, 0.33], [ox - 0.05 * a, 1]], t);
const ssRunes = (t, gap, a) => [...sigRune(-0.5 - gap / 2, t, a), ...sigRune(0.5 + gap / 2, t, a)];
const wolfsangelZ = (t) => [...stroke([[-0.6, -1], [0.6, -1], [-0.6, 1], [0.6, 1]], t), ...stroke([[0, -1], [0, 1]], t)];
const wolfsangelHook = (t) => [...stroke([[0, -1], [0, 1]], t), ...stroke([[0, -1], [0.7, -0.45]], t), ...stroke([[0, 1], [-0.7, 0.45]], t)];

/** Where a piece counts as a sign: half of the template covered (Ben 20.12.2026: better a little too much blocked than a little too little). The harmless look-alikes below keep the false alarms down. */
const MIN = 0.5;
/** The signs the check knows. min = how much of the template the piece must be (overlap of both pictures, 0..1). */
export const SIGNS = [
  { id: 'hooked-cross', de: 'Hakenkreuz', en: 'Hooked cross', min: MIN, decoy: () => { const o = []; for (const t of [0.14, 0.22, 0.3, 0.4, 0.5]) for (let d = 0; d < 90; d += 5) o.push(draw([R(-1, -t / 2, 1, t / 2), R(-t / 2, -1, t / 2, 1)], d, false, 0)); return o; }, make: () => { const o = []; for (const t of [0.16, 0.26, 0.38]) for (const h of [0.3, 0.45, 0.8]) for (const m of [false, true]) for (let d = 0; d < 90; d += 5) for (const sh of d === 0 || d === 45 ? [0, -25, 25] : [0]) o.push(draw(swastika(t, h), d, m, sh)); for (let bits = 1; bits < 15; bits++) for (const t of [0.22, 0.34]) for (const m of [false, true]) for (let d = 0; d < 90; d += 15) o.push(draw(swastika(t, 0.55, [0, 1, 2, 3].map((i) => (bits >> i) & 1 ? 0.7 : 1)), d, m, 0)); return o; } },
  { id: 'ss-runes', de: 'SS-Runen', en: 'SS runes', pair: true, min: MIN, make: () => { const o = []; for (const t of [0.16, 0.26, 0.36]) for (const g of [0.2, 0.5]) for (const a of [0.7, 1, 1.3]) for (let d = -20; d <= 20; d += 5) o.push(draw(ssRunes(t, g, a), d, false, 0)); return o; } },
  { id: 'wolfsangel', de: 'Wolfsangel', en: 'Wolf\'s hook', min: MIN, make: () => { const o = []; for (const t of [0.2, 0.34]) for (let d = -20; d <= 20; d += 5) for (const f of [wolfsangelZ, wolfsangelHook]) for (const m of [false, true]) o.push(draw(f(t), d, m, 0)); return o; } },
];
let palette = null;
// harmless look-alikes: every palette shape, and crosses off the middle that run to the edge (Nordic cross flags)
const nordic = (x, t) => [R(-1, -t / 2, 1, t / 2), R(x - t / 2, -1, x + t / 2, 1)];
const paletteDecoys = () => (palette ??= [...Object.keys(SHAPES).flatMap((id) => Array.from({ length: 6 }, (_, i) => drawShape(id, i * 15))), ...[-0.6, -0.4, -0.2, 0].flatMap((x) => [0.14, 0.22, 0.3].map((t) => draw(nordic(x, t), 0, false, 0)))]);
let templates = null;
const tpl = () => (templates ??= SIGNS.map((s) => ({ t: s.make().filter(Boolean).map(pic), decoy: [...(s.decoy?.() ?? []), ...paletteDecoys()].filter(Boolean).map(pic) })));

/** The first forbidden sign in the design as a SIGNS entry, or null. */
export function forbiddenIn(d, report) { // report: optional array, gets [sign id, best overlap] for every piece (for tuning)
  if (!d || !Array.isArray(d.l) || !d.l.length) return null;
  const px = rasterise(d), keys = new Map();
  for (let i = 0; i < GW * GH; i++) { const k = (px[i * 3] >> 5) * 64 + (px[i * 3 + 1] >> 5) * 8 + (px[i * 3 + 2] >> 5); (keys.get(k) ?? keys.set(k, []).get(k)).push(i); }
  const T = tpl(), top = [...keys].sort((a, b) => b[1].length - a[1].length).slice(0, 10), groups = top.map(([, c]) => c);
  // besides every colour alone: everything that differs from one of the three big colours (a sign drawn see-through has several shades), and the dark and the light parts
  for (const [k] of top.slice(0, 3)) { const base = [(k >> 6) * 32 + 16, ((k >> 3) & 7) * 32 + 16, (k & 7) * 32 + 16], c = []; for (let i = 0; i < GW * GH; i++) if (Math.hypot(px[i * 3] - base[0], px[i * 3 + 1] - base[1], px[i * 3 + 2] - base[2]) > 70) c.push(i); groups.push(c); }
  for (const [lo, hi] of [[0, 90], [165, 256]]) { const c = []; for (let i = 0; i < GW * GH; i++) { const v = 0.3 * px[i * 3] + 0.59 * px[i * 3 + 1] + 0.11 * px[i * 3 + 2]; if (v >= lo && v < hi) c.push(i); } groups.push(c); }
  let budget = 120;
  for (const cells of groups) {
    if (cells.length < MIN_CELLS) continue;
    const m = new Uint8Array(GW * GH); for (const c of cells) m[c] = 1;
    const ps = pieces(close(m));
    const cands = ps.map((p) => [p]);
    for (let a = 0; a < ps.length; a++) for (let b = a + 1; b < ps.length; b++) { const A = ps[a], B = ps[b], wa = A.x1 - A.x0 + 1, ha = A.y1 - A.y0 + 1, hb = B.y1 - B.y0 + 1, gap = Math.max(A.x0, B.x0) - Math.min(A.x1, B.x1) - 1; if (ha / hb > 0.6 && ha / hb < 1.7 && gap < wa * 1.2 && Math.abs((A.y0 + A.y1) / 2 - (B.y0 + B.y1) / 2) < ha * 0.6) cands.push([A, B]); }
    for (const c of cands) {
      if (budget-- <= 0) return null;
      const n = pic(normal(c));
      if (n.n > N * N * 0.8 || n.n < N * N * 0.1 || n.sol > 0.8) continue; // a whole field, a speck or a plain blob is not a sign (hooked cross, runes and hooks are all full of gaps)
      // the overlap only counts when the piece is about as hollow as the template (a star or a gear overlaps a cross a lot but is much more solid)
      for (let s = 0; s < SIGNS.length; s++) {
        if (!!SIGNS[s].pair !== (c.length === 2)) continue;
        let best = 0; for (const t of T[s].t) { const v = iou(n.m, t.m); if (v > best && Math.abs(n.sol - t.sol) <= 0.1) best = v; }
        let dec = 0; if (best >= SIGNS[s].min) for (const t of T[s].decoy) dec = Math.max(dec, iou(n.m, t.m)); // a plain plus sign looks like a hooked cross with short hooks: it is the plus sign when that fits better
        if (report) report.push([SIGNS[s].id, +best.toFixed(3), +dec.toFixed(3)]);
        if (best >= SIGNS[s].min && best + 0.03 >= dec) return SIGNS[s];
      }
    }
  }
  return null;
}
