// flag-design.js - the flag designer's data (Bene 18.12.2026): a design is a background colour and up to 20 layers of geometric shapes, each with its place, size,
// turn, slant, colour and opacity. This file has no DOM and no three.js, so the server can check a design with `cleanDesign` too (src/game-room.ts).
//   design = { b: '#rrggbb', l: [[shape, x, y, w, h, rot, slant, '#rrggbb', opacity], ...] }, the first layer is the lowest.
//   x, y: the centre as a part of the canvas (0..1, a little outside is allowed), w, h: size as a part of the canvas width and height, rot: degrees,
//   slant: degrees of shear along x, opacity 0.1..1.
// The canvas has the proportions of the flag on the houses (0.62 x 0.4 in the town's units): 620 x 400. The flags of the bases and the banners are cut from it.
export const FLAG_W = 620, FLAG_H = 400, MAX_LAYERS = 20, SLOTS = 5;

const poly = (pts) => (g) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
const reg = (n, rot = -Math.PI / 2) => poly(Array.from({ length: n }, (_, i) => [0.5 * Math.cos(rot + (i * 2 * Math.PI) / n), 0.5 * Math.sin(rot + (i * 2 * Math.PI) / n)]));
const star = (n, inner) => poly(Array.from({ length: n * 2 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / n, r = i % 2 ? 0.5 * inner : 0.5; return [r * Math.cos(a), r * Math.sin(a)]; }));

/** The shapes: id -> [name de, name en, path(g) in the unit square -0.5..0.5]. The order is the order of the palette. */
export const SHAPES = {
  rect: ['Rechteck', 'Rectangle', poly([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]])],
  circle: ['Kreis', 'Circle', (g) => { g.beginPath(); g.ellipse(0, 0, 0.5, 0.5, 0, 0, 6.2832); }],
  tri: ['Dreieck', 'Triangle', poly([[0, -0.5], [0.5, 0.5], [-0.5, 0.5]])],
  rtri: ['Rechtw. Dreieck', 'Right triangle', poly([[-0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]])],
  dia: ['Raute', 'Diamond', poly([[0, -0.5], [0.5, 0], [0, 0.5], [-0.5, 0]])],
  trap: ['Trapez', 'Trapezoid', poly([[-0.28, -0.5], [0.28, -0.5], [0.5, 0.5], [-0.5, 0.5]])],
  para: ['Parallelogramm', 'Parallelogram', poly([[-0.2, -0.5], [0.5, -0.5], [0.2, 0.5], [-0.5, 0.5]])],
  pent: ['Fünfeck', 'Pentagon', reg(5)],
  hex: ['Sechseck', 'Hexagon', reg(6, 0)],
  oct: ['Achteck', 'Octagon', reg(8, Math.PI / 8)],
  star4: ['Stern 4', 'Star 4', star(4, 0.38)],
  star5: ['Stern 5', 'Star 5', star(5, 0.4)],
  star6: ['Stern 6', 'Star 6', star(6, 0.55)],
  star8: ['Stern 8', 'Star 8', star(8, 0.7)],
  cross: ['Kreuz', 'Cross', poly([[-0.17, -0.5], [0.17, -0.5], [0.17, -0.17], [0.5, -0.17], [0.5, 0.17], [0.17, 0.17], [0.17, 0.5], [-0.17, 0.5], [-0.17, 0.17], [-0.5, 0.17], [-0.5, -0.17], [-0.17, -0.17]])],
  chev: ['Winkel', 'Chevron', poly([[-0.5, -0.5], [0, 0], [0.5, -0.5], [0.5, 0], [0, 0.5], [-0.5, 0]])],
  arrow: ['Pfeil', 'Arrow', poly([[-0.5, -0.18], [0.1, -0.18], [0.1, -0.5], [0.5, 0], [0.1, 0.5], [0.1, 0.18], [-0.5, 0.18]])],
  half: ['Halbkreis', 'Half circle', (g) => { g.beginPath(); g.ellipse(0, 0.25, 0.5, 0.5, 0, Math.PI, 0); g.closePath(); }],
  ring: ['Ring', 'Ring', (g) => { g.beginPath(); g.ellipse(0, 0, 0.5, 0.5, 0, 0, 6.2832); g.moveTo(0.32, 0); g.ellipse(0, 0, 0.32, 0.32, 0, 0, 6.2832, true); }],
  moon: ['Mondsichel', 'Crescent', (g) => { g.beginPath(); g.arc(0, 0, 0.5, 0.45 * Math.PI, 1.55 * Math.PI, true); g.arc(0.16, 0, 0.4, 1.4 * Math.PI, 0.6 * Math.PI, false); g.closePath(); }],
  bolt: ['Blitz', 'Bolt', poly([[0.1, -0.5], [-0.35, 0.08], [-0.02, 0.08], [-0.1, 0.5], [0.35, -0.1], [0.02, -0.1]])],
  heart: ['Herz', 'Heart', (g) => { g.beginPath(); g.moveTo(0, 0.5); g.bezierCurveTo(-0.7, 0.05, -0.4, -0.55, 0, -0.18); g.bezierCurveTo(0.4, -0.55, 0.7, 0.05, 0, 0.5); g.closePath(); }],
  drop: ['Tropfen', 'Drop', (g) => { g.beginPath(); g.moveTo(0, -0.5); g.bezierCurveTo(0.2, -0.2, 0.45, 0.02, 0.45, 0.2); g.arc(0, 0.2, 0.45, 0, Math.PI); g.bezierCurveTo(-0.45, 0.02, -0.2, -0.2, 0, -0.5); g.closePath(); }],
  shield: ['Schild', 'Shield', (g) => { g.beginPath(); g.moveTo(-0.5, -0.5); g.lineTo(0.5, -0.5); g.lineTo(0.5, 0); g.bezierCurveTo(0.5, 0.3, 0.2, 0.45, 0, 0.5); g.bezierCurveTo(-0.2, 0.45, -0.5, 0.3, -0.5, 0); g.closePath(); }],
  gear: ['Zahnrad', 'Gear', (g) => { g.beginPath(); const n = 10; for (let i = 0; i < n * 4; i++) { const a = (i * Math.PI) / (n * 2), r = [0.5, 0.5, 0.37, 0.37][i % 4] ; g.lineTo(r * Math.cos(a), r * Math.sin(a)); } g.closePath(); }],
};
export const SHAPE_IDS = Object.keys(SHAPES);

const hex = (c, d) => (typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c) ? c.toLowerCase() : d);
const num = (v, lo, hi, d) => (Number.isFinite(+v) && v !== null && v !== '' ? Math.min(hi, Math.max(lo, +v)) : d);
const r3 = (v) => Math.round(v * 1000) / 1000;

/** A layer as it is stored, made valid (unknown shape: null). */
export function cleanLayer(a) {
  if (!Array.isArray(a) || !SHAPES[a[0]]) return null;
  return [a[0], r3(num(a[1], -0.5, 1.5, 0.5)), r3(num(a[2], -0.5, 1.5, 0.5)), r3(num(a[3], 0.02, 3, 0.3)), r3(num(a[4], 0.02, 3, 0.3)), r3(num(a[5], -360, 360, 0)), r3(num(a[6], -60, 60, 0)), hex(a[7], '#ffffff'), r3(num(a[8], 0.1, 1, 1))];
}

/** A whole design made valid and bounded (at most MAX_LAYERS layers), or null when it is not a design at all. The server uses this on what a player sends. */
export function cleanDesign(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.l)) return null;
  const l = d.l.slice(0, MAX_LAYERS * 2).map(cleanLayer).filter(Boolean).slice(0, MAX_LAYERS);
  return { b: hex(d.b, '#2b2f36'), l };
}

export const newDesign = () => ({ b: '#2b2f36', l: [] });
/** A new layer of `shape` in the middle, with a size that fits the canvas. */
export const newLayer = (shape, color = '#e8c33a') => cleanLayer([shape, 0.5, 0.5, shape === 'rect' ? 0.5 : 0.3, shape === 'rect' ? 0.35 : 0.46, 0, 0, color, 1]);

/** Draws the design into a 2D context over a canvas of `W` x `H` pixels. */
export function drawDesign(g, d, W = FLAG_W, H = FLAG_H) {
  g.save();
  g.fillStyle = d.b; g.fillRect(0, 0, W, H);
  for (const l of d.l) {
    const [s, x, y, w, h, rot, k, c, o] = l;
    g.save();
    g.globalAlpha = o; g.translate(x * W, y * H); g.rotate((rot * Math.PI) / 180); g.transform(1, 0, Math.tan((k * Math.PI) / 180), 1, 0, 0); g.scale(w * W, h * H);
    SHAPES[s][2](g); g.fillStyle = c; g.fill('evenodd');
    g.restore();
  }
  g.restore();
}

// ---------- the saved designs of this browser: 5 places and the one that is used in matches ----------
const KEY = 'wf_flags';
/** { slots: [design|null x5], sel: index of the design used in matches, -1 for none } */
export function loadStore() {
  let s = { slots: Array(SLOTS).fill(null), sel: -1 };
  try {
    const j = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (j && Array.isArray(j.slots)) s = { slots: Array.from({ length: SLOTS }, (_, i) => cleanDesign(j.slots[i])), sel: Number.isInteger(j.sel) && j.sel >= 0 && j.sel < SLOTS ? j.sel : -1 };
  } catch { /* private mode or broken data: start empty */ }
  if (s.sel >= 0 && !s.slots[s.sel]) s.sel = -1;
  return s;
}
export function saveStore(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* full or private */ } }
/** The design that goes into matches, or null. */
export const selectedDesign = () => { const s = loadStore(); return s.sel >= 0 ? s.slots[s.sel] : null; };

/** The part of the atlas a cloth of the proportion `aspect` (width / height) shows for `team`: the design is cut from the middle so that nothing is squeezed. [u0, u1, v0, v1] */
export function flagRect(team, aspect) {
  const A = FLAG_W / FLAG_H, e = 0.003;
  let uw = 1, vh = 1;
  if (aspect > A) vh = A / aspect; else uw = aspect / A;
  const u0 = (1 - uw) / 2, v0 = (1 - vh) / 2;
  return [(team + u0) * 0.5 + e, (team + u0 + uw) * 0.5 - e, v0 + e, v0 + vh - e];
}
