// Small SVG chart library for the papers (no dependencies). Every function returns an SVG string.
export const C = { ink: "#14222e", soft: "#5b6b78", grid: "#dfe6eb", axis: "#8a99a5", a: "#0b7a99", b: "#d9822b", c: "#6a4c93", d: "#2e9e6b", e: "#c0392b", f: "#7f8c8d", bg: "#f6f9fb" };
export const PAL = [C.a, C.b, C.c, C.d, C.e, C.f, "#1f5fbf", "#b8860b", "#8e44ad"];
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const f1 = (v) => (Math.abs(v) >= 100 ? Math.round(v) : Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(2)).toString();
const font = `font-family="Segoe UI, Helvetica, Arial, sans-serif"`;
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" ${font} font-size="11" fill="${C.ink}">${body}</svg>`;

/** Colour for a value 0..1 on a diverging scale (0 = orange, 0.5 = white, 1 = blue). */
export function diverge(v) {
  const t = Math.max(0, Math.min(1, v)), lo = [217, 130, 43], mid = [250, 250, 250], hi = [11, 122, 153];
  const [p, q, k] = t < 0.5 ? [lo, mid, t / 0.5] : [mid, hi, (t - 0.5) / 0.5];
  return `rgb(${p.map((x, i) => Math.round(x + (q[i] - x) * k)).join(",")})`;
}
export function sequential(v) {
  const t = Math.max(0, Math.min(1, v)), a = [244, 249, 252], b = [11, 94, 125];
  return `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * t)).join(",")})`;
}

/** Heat map. rows/cols: labels; vals[r][c] in 0..1 (null = no cell); text(r, c) -> label of a cell. */
export function heatmap({ rows, cols, vals, text, w = 560, cell = 40, scale = diverge, rowTitle = "", colTitle = "", legend = ["0 %", "50 %", "100 %"], textColor, left: leftM = 74 }) {
  const left = leftM, top = 40, h = top + rows.length * cell + 52, W = left + cols.length * cell + 20;
  let s = "";
  cols.forEach((c, i) => { s += `<text x="${left + i * cell + cell / 2}" y="${top - 8}" text-anchor="middle" fill="${C.soft}">${esc(c)}</text>`; });
  rows.forEach((r, j) => {
    s += `<text x="${left - 8}" y="${top + j * cell + cell / 2 + 4}" text-anchor="end" fill="${C.soft}">${esc(r)}</text>`;
    cols.forEach((c, i) => {
      const v = vals[j][i];
      if (v === null || v === undefined) { s += `<rect x="${left + i * cell}" y="${top + j * cell}" width="${cell}" height="${cell}" fill="#eef2f5" stroke="#fff"/>`; return; }
      const col = scale(v), dark = textColor ? textColor(v) : v < 0.2 || v > 0.8 ? "#fff" : C.ink;
      s += `<rect x="${left + i * cell}" y="${top + j * cell}" width="${cell}" height="${cell}" fill="${col}" stroke="#fff" stroke-width="1.5"/>`;
      if (text) s += `<text x="${left + i * cell + cell / 2}" y="${top + j * cell + cell / 2 + 4}" text-anchor="middle" fill="${dark}" font-size="10.5">${esc(text(j, i))}</text>`;
    });
  });
  if (rowTitle) s += `<text x="12" y="${top - 22}" fill="${C.soft}" font-size="10">${esc(rowTitle)}</text>`;
  if (colTitle) s += `<text x="${left}" y="${top - 24}" fill="${C.soft}" font-size="10">${esc(colTitle)}</text>`;
  const ly = top + rows.length * cell + 18, lw = Math.min(220, cols.length * cell);
  for (let i = 0; i < 40; i++) s += `<rect x="${left + (lw / 40) * i}" y="${ly}" width="${lw / 40 + 0.5}" height="10" fill="${scale(i / 39)}"/>`;
  legend.forEach((t, i) => { s += `<text x="${left + (lw * i) / (legend.length - 1)}" y="${ly + 24}" text-anchor="${i === 0 ? "start" : i === legend.length - 1 ? "end" : "middle"}" fill="${C.soft}" font-size="10">${esc(t)}</text>`; });
  return svg(W, h, s);
}

/** Line chart. series: [{ name, pts: [[x, y], ...], color?, band?: [[x, lo, hi], ...], dash? }] */
export function lineChart({ series, w = 560, h = 300, xTitle = "", yTitle = "", xmin, xmax, ymin, ymax, yFmt = f1, xFmt = (v) => v, refY = [] }) {
  const L = 52, R = 130, T = 14, B = 44, pw = w - L - R, ph = h - T - B;
  const xs = series.flatMap((s) => s.pts.map((p) => p[0])), ys = series.flatMap((s) => [...s.pts.map((p) => p[1]), ...(s.band || []).flatMap((p) => [p[1], p[2]])]);
  const x0 = xmin ?? Math.min(...xs), x1 = xmax ?? Math.max(...xs), y0 = ymin ?? Math.min(...ys), y1 = ymax ?? Math.max(...ys);
  const X = (v) => L + ((v - x0) / (x1 - x0 || 1)) * pw, Y = (v) => T + ph - ((v - y0) / (y1 - y0 || 1)) * ph;
  let s = "";
  for (let i = 0; i <= 5; i++) {
    const v = y0 + ((y1 - y0) * i) / 5;
    s += `<line x1="${L}" x2="${L + pw}" y1="${Y(v)}" y2="${Y(v)}" stroke="${C.grid}"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end" fill="${C.soft}">${yFmt(v)}</text>`;
  }
  const nx = Math.min(8, Math.max(1, Math.round(x1 - x0)));
  for (let i = 0; i <= nx; i++) { const v = x0 + ((x1 - x0) * i) / nx; s += `<text x="${X(v)}" y="${T + ph + 16}" text-anchor="middle" fill="${C.soft}">${xFmt(Math.round(v * 100) / 100)}</text>`; }
  s += `<line x1="${L}" x2="${L + pw}" y1="${T + ph}" y2="${T + ph}" stroke="${C.axis}"/><line x1="${L}" x2="${L}" y1="${T}" y2="${T + ph}" stroke="${C.axis}"/>`;
  for (const r of refY) s += `<line x1="${L}" x2="${L + pw}" y1="${Y(r.y)}" y2="${Y(r.y)}" stroke="${C.axis}" stroke-dasharray="4 3"/><text x="${L + pw + 6}" y="${Y(r.y) + 4}" fill="${C.soft}" font-size="10">${esc(r.label)}</text>`;
  series.forEach((sr, i) => {
    const col = sr.color || PAL[i % PAL.length];
    if (sr.band) s += `<path d="M${sr.band.map((p) => `${X(p[0])},${Y(p[2])}`).join(" L")} L${[...sr.band].reverse().map((p) => `${X(p[0])},${Y(p[1])}`).join(" L")} Z" fill="${col}" opacity="0.13"/>`;
    s += `<polyline fill="none" stroke="${col}" stroke-width="2" ${sr.dash ? `stroke-dasharray="${sr.dash}"` : ""} points="${sr.pts.map((p) => `${X(p[0])},${Y(p[1])}`).join(" ")}"/>`;
    if (sr.dots !== false && sr.pts.length <= 40) for (const p of sr.pts) s += `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="2.4" fill="${col}"/>`;
    s += `<rect x="${L + pw + 12}" y="${T + 6 + i * 17}" width="11" height="3" fill="${col}"/><text x="${L + pw + 28}" y="${T + 11 + i * 17}" fill="${C.ink}" font-size="10.5">${esc(sr.name)}</text>`;
  });
  s += `<text x="${L + pw / 2}" y="${h - 6}" text-anchor="middle" fill="${C.soft}">${esc(xTitle)}</text>`;
  s += `<text transform="translate(13 ${T + ph / 2}) rotate(-90)" text-anchor="middle" fill="${C.soft}">${esc(yTitle)}</text>`;
  return svg(w, h, s);
}

/** Horizontal bars with optional error bars: items [{ label, v, lo?, hi?, color? }]. */
export function barChart({ items, w = 560, xmin = 0, xmax = 1, xFmt = (v) => Math.round(v * 100) + " %", rowH = 26, ref, xTitle = "", left = 130 }) {
  const L = left, R = 40, T = 10, B = 36, h = T + items.length * rowH + B, pw = w - L - R;
  const X = (v) => L + ((v - xmin) / (xmax - xmin)) * pw;
  let s = "";
  for (let i = 0; i <= 4; i++) { const v = xmin + ((xmax - xmin) * i) / 4; s += `<line x1="${X(v)}" x2="${X(v)}" y1="${T}" y2="${T + items.length * rowH}" stroke="${C.grid}"/><text x="${X(v)}" y="${T + items.length * rowH + 14}" text-anchor="middle" fill="${C.soft}">${xFmt(v)}</text>`; }
  if (ref !== undefined) s += `<line x1="${X(ref)}" x2="${X(ref)}" y1="${T}" y2="${T + items.length * rowH}" stroke="${C.axis}" stroke-dasharray="4 3"/>`;
  items.forEach((it, i) => {
    const y = T + i * rowH + 4, col = it.color || C.a;
    s += `<text x="${L - 8}" y="${y + 12}" text-anchor="end" fill="${C.ink}">${esc(it.label)}</text>`;
    s += `<rect x="${X(Math.min(xmin, ref ?? xmin))}" y="${y}" width="${Math.max(0, X(it.v) - X(Math.min(xmin, ref ?? xmin)))}" height="${rowH - 10}" fill="${col}" rx="2"/>`;
    if (it.lo !== undefined) s += `<line x1="${X(it.lo)}" x2="${X(it.hi)}" y1="${y + (rowH - 10) / 2}" y2="${y + (rowH - 10) / 2}" stroke="${C.ink}" stroke-width="1.4"/><line x1="${X(it.lo)}" x2="${X(it.lo)}" y1="${y + 3}" y2="${y + rowH - 13}" stroke="${C.ink}"/><line x1="${X(it.hi)}" x2="${X(it.hi)}" y1="${y + 3}" y2="${y + rowH - 13}" stroke="${C.ink}"/>`;
    s += `<text x="${X(it.hi ?? it.v) + 6}" y="${y + 12}" fill="${C.soft}" font-size="10">${it.note ?? xFmt(it.v)}</text>`;
  });
  if (xTitle) s += `<text x="${L + pw / 2}" y="${h - 4}" text-anchor="middle" fill="${C.soft}">${esc(xTitle)}</text>`;
  return svg(w, h, s);
}

/** Scatter: points [{ x, y, label, color? }]. */
export function scatter({ pts, w = 560, h = 320, xTitle, yTitle, xmin, xmax, ymin, ymax, xFmt = f1, yFmt = f1, logX = false, fit }) {
  const L = 54, R = 20, T = 14, B = 42, pw = w - L - R, ph = h - T - B;
  const tx = (v) => (logX ? Math.log10(v) : v);
  const x0 = tx(xmin ?? Math.min(...pts.map((p) => p.x))), x1 = tx(xmax ?? Math.max(...pts.map((p) => p.x))), y0 = ymin ?? Math.min(...pts.map((p) => p.y)), y1 = ymax ?? Math.max(...pts.map((p) => p.y));
  const X = (v) => L + ((tx(v) - x0) / (x1 - x0)) * pw, Y = (v) => T + ph - ((v - y0) / (y1 - y0)) * ph;
  let s = "";
  for (let i = 0; i <= 5; i++) { const v = y0 + ((y1 - y0) * i) / 5; s += `<line x1="${L}" x2="${L + pw}" y1="${Y(v)}" y2="${Y(v)}" stroke="${C.grid}"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end" fill="${C.soft}">${yFmt(v)}</text>`; }
  for (let i = 0; i <= 5; i++) { const t = x0 + ((x1 - x0) * i) / 5, v = logX ? 10 ** t : t; s += `<text x="${X(v)}" y="${T + ph + 16}" text-anchor="middle" fill="${C.soft}">${xFmt(v)}</text>`; }
  s += `<line x1="${L}" x2="${L + pw}" y1="${T + ph}" y2="${T + ph}" stroke="${C.axis}"/><line x1="${L}" x2="${L}" y1="${T}" y2="${T + ph}" stroke="${C.axis}"/>`;
  if (fit) s += `<line x1="${X(fit.x0)}" y1="${Y(fit.y0)}" x2="${X(fit.x1)}" y2="${Y(fit.y1)}" stroke="${C.axis}" stroke-dasharray="5 4"/>`;
  for (const p of pts) s += `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="5" fill="${p.color || C.a}" opacity="0.85"/><text x="${X(p.x) + 8}" y="${Y(p.y) + 4}" fill="${C.ink}" font-size="10">${esc(p.label)}</text>`;
  s += `<text x="${L + pw / 2}" y="${h - 6}" text-anchor="middle" fill="${C.soft}">${esc(xTitle)}</text><text transform="translate(13 ${T + ph / 2}) rotate(-90)" text-anchor="middle" fill="${C.soft}">${esc(yTitle)}</text>`;
  return svg(w, h, s);
}

/** Boxes and arrows: nodes [{ id, x, y, w, h, text: [lines], color? }], edges [[from, to, label?]]. */
export function flow({ nodes, edges, w = 600, h = 260 }) {
  const by = Object.fromEntries(nodes.map((n) => [n.id, n]));
  let s = `<defs><marker id="ar" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="${C.axis}"/></marker></defs>`;
  for (const [a, b, lab] of edges) {
    const A = by[a], B = by[b], ax = A.x + A.w / 2, ay = A.y + A.h / 2, bx = B.x + B.w / 2, by_ = B.y + B.h / 2;
    const clip = (n, tx, ty) => { const dx = tx - (n.x + n.w / 2), dy = ty - (n.y + n.h / 2), k = Math.min(Math.abs(n.w / 2 / (dx || 1e-9)), Math.abs(n.h / 2 / (dy || 1e-9))); return [n.x + n.w / 2 + dx * k, n.y + n.h / 2 + dy * k]; };
    const [x1, y1] = clip(A, bx, by_), [x2, y2] = clip(B, ax, ay);
    s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${C.axis}" stroke-width="1.4" marker-end="url(#ar)"/>`;
    if (lab) s += `<text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 5}" text-anchor="middle" fill="${C.soft}" font-size="10">${esc(lab)}</text>`;
  }
  for (const n of nodes) {
    s += `<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="6" fill="${n.color || "#fff"}" stroke="${C.a}" stroke-width="1.4"/>`;
    n.text.forEach((t, i) => { s += `<text x="${n.x + n.w / 2}" y="${n.y + n.h / 2 + (i - (n.text.length - 1) / 2) * 14 + 4}" text-anchor="middle" font-size="${i === 0 ? 11.5 : 10}" font-weight="${i === 0 ? 600 : 400}" fill="${i === 0 ? C.ink : C.soft}">${esc(t)}</text>`; });
  }
  return svg(w, h, s);
}

/** Wilson score interval for k successes of n at 95 %. */
export function wilson(k, n, z = 1.96) {
  if (!n) return [0, 1, 0.5];
  const p = k / n, d = 1 + (z * z) / n, c = (p + (z * z) / (2 * n)) / d, m = (z / d) * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  return [Math.max(0, c - m), Math.min(1, c + m), p];
}
