// props-modern.js - what stands in the green town where the desert town has its pieces (deco.js): the same kinds in the same places with the
// same size on the ground, so what a vehicle drives round or flattens is the same in both themes. Only the look differs. Kit units (a soldier
// is 35 tall); r() is the piece's own random stream. drawPiece returns nothing; the finer parts of a tree are drawn through
// `fine(draw)`, so that the performance mode can leave exactly those triangles out.
import { shade, vary, pick, mt } from './world-kit.js';
import { M } from './world-mats.js';
import { broadTree } from './broad-tree.js';
import { diceAt, spray, tuft } from './leafage.js';
import * as PR from './world-props.js';

const LEAVES = ['#4f7a38', '#5d8a3e', '#3f6a32', '#6c9440', '#47742f', '#7a9a48'], TRUNK = ['#5a4632', '#66503a', '#4a3a2a'];
const ALL = (draw) => draw();
const CARS = ['#b8432f', '#2f5f8a', '#e4e4e0', '#2f3338', '#c8902e', '#4f7a4a', '#8a9096'], FLOWERS = ['#e8e4da', '#d9a53a', '#c4522f', '#9a5a9a', '#e07a8a'];

/** A broadleaf tree (broad-tree.js). s = size (1: about 145 tall). */
export function leafTree(k, x, y, r, s = 1, fine = ALL) {
  broadTree(k, x, y, r, (132 + r() * 26) * s, (58 + r() * 8) * s, { fine });
}
/** A slim poplar or a young fir for variety in the wild. */
export function fir(k, x, y, r, s = 1) {
  k.phase = r() * 6.283;
  const col = pick(r, ['#2f5a34', '#3a6438', '#27503a']), w = 0.3 * s * k.S;
  mt(M.bark); k.frustum(x, y, 0, 2.6 * s, 2 * s, 14 * s, '#5a4632', 5, { cap: false });
  mt(M.leaf); const d = diceAt(x, y, s);
  for (let i = 0; i < 3; i++) { // a dark cone, its boughs hang over it
    const z = (12 + i * 20) * s, R = (22 - i * 5) * s, h = (34 - i * 3) * s, c = vary(col, r, 0.2); k.frustum(x, y, z, R * 0.7, 0, h * 0.95, shade(c, 0.45), 7, { w1: w * (i + 1) * 0.4, cap: false });
    for (let j = 0; j < 16; j++) { const t = (j + 0.5) / 16, q = R * (1 - t) * 0.82, a = j * 2.39996 + i, ca = Math.cos(a), sa = Math.sin(a); spray(k, [x + ca * q, y + sa * q, z + h * t * 0.9], [ca, sa, 0.75], [ca * 0.8, sa * 0.8, 0.6], R * (0.5 - t * 0.22), shade(c, 0.8 + t * 0.35 + d() * 0.3), w * (i + 1) * 0.4, d, true); }
  }
}
export function shrub(k, x, y, r, s = 1) {
  k.phase = r() * 6.283;
  const col = pick(r, LEAVES);
  mt(M.leaf); for (let i = 0; i < 3; i++) { const rr = (6 + r() * 5) * s; k.blob(x + (i ? (r() - 0.5) * 15 * s : 0), y + (i ? (r() - 0.5) * 15 * s : 0), rr * 0.55, rr, rr, rr * 0.8, vary(col, r, 0.25), r, 0.45, i > 0, 0.25, 0.2 * s * k.S); }
}
export function flowers(k, x, y, r, R = 14, n = 14) {
  k.phase = r() * 6.283;
  const c = pick(r, FLOWERS);
  mt(M.leaf);
  for (let i = 0; i < n; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * R, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d, h = 3 + r() * 4;
    k.tri([px - 1.6, py, 0], [px + 1.6, py, 0], [px + (r() - 0.5) * 3, py + (r() - 0.5) * 3, h, 0.4 * k.S], '#5d8a3e');
    k.tri([px - 1.4, py - 1, h], [px + 1.4, py - 1, h], [px, py + 1.6, h + 0.6, 0.4 * k.S], vary(c, r, 0.2)); }
}
export function grass(k, x, y, r, n = 6, hgt = 7) {
  k.phase = r() * 6.283;
  mt(M.leaf);
  for (let i = 0; i < n; i++) { const a = r() * 6.283, d = r() * 4, bx = x + Math.cos(a) * d, by = y + Math.sin(a) * d, h = hgt * (0.6 + r() * 0.8), c = pick(r, ['#5d8a3e', '#73994a', '#4f7a38', '#8aa452']), wa = a + 1.57;
    k.tri([bx + Math.cos(wa) * 0.8, by + Math.sin(wa) * 0.8, 0], [bx - Math.cos(wa) * 0.8, by - Math.sin(wa) * 0.8, 0], [bx + Math.cos(a) * h * 0.3, by + Math.sin(a) * h * 0.3, h, 0.7 * k.S], null, null, [shade(c, 0.7), shade(c, 0.75), shade(c, 1.15)]); }
}
export function boulders(k, x, y, r, big, n = 4) {
  for (let i = 0; i < n; i++) { const a = r() * 6.283, d = i ? big * (0.6 + r() * 0.6) : 0, s = i ? big * (0.3 + r() * 0.35) : big * 0.75, px = x + Math.cos(a) * d * 0.6, py = y + Math.sin(a) * d * 0.6;
    mt(M.rock); k.blob(px, py, s * 0.25, s, s * (0.7 + r() * 0.4), s * (0.55 + r() * 0.3), vary(pick(r, ['#8c8e88', '#7a7c78', '#a0a29a']), r, 0.2), r, 0.45, s < 6, 0.28);
    if (r() < 0.5) { mt(M.leaf); k.blob(px, py, s * 0.7, s * 0.6, s * 0.5, s * 0.14, '#5f7a3a', r, 0.4, true, 0.2); } } // moss
}
export function car(k, x, y, a, r, L = 56) {
  const col = pick(r, CARS), co = Math.cos(a), si = Math.sin(a), at = (u, v) => [x + co * u - si * v, y + si * u + co * v], W = L * 0.46;
  mt(M.rubber); for (const u of [-L * 0.32, L * 0.32]) for (const v of [-W / 2, W / 2]) { const p = at(u, v); k.box(p[0], p[1], L * 0.19, 4, 0.5, L * 0.17, '#22221f', a); }
  mt(M.metalPaint); k.box(x, y, L, W, 4.5, 9.5, col, a, shade(col, 0.75));
  const c = at(-L * 0.06, 0); mt(M.glass); k.box(c[0], c[1], L * 0.54, W - 2.4, 14, 8, '#35505f', a); mt(M.metalPaint); k.box(c[0], c[1], L * 0.44, W - 2, 21.6, 1.8, col, a);
  mt(M.none); for (const v of [-W * 0.3, W * 0.3]) { const h = at(L / 2, v), t = at(-L / 2, v); k.box(h[0], h[1], 0.8, 5, 10, 3, '#f4f1d8', a); k.box(t[0], t[1], 0.8, 5, 10, 3, '#b02c24', a); }
}
function lamp(k, x, y, ux, uy) { // a modern street lamp, the head reaches over the way (ux,uy)
  mt(M.concrete); k.cyl(x, y, 2.8, 0, 3, '#77797a');
  mt(M.metalPaint); k.frustum(x, y, 3, 1.5, 1, 68, '#3b4046', 6, { cap: false });
  k.box(x + ux * 7, y + uy * 7, ux ? 15 : 1.8, uy ? 15 : 1.8, 70, 1.6, '#3b4046'); k.box(x + ux * 13, y + uy * 13, ux ? 9 : 5, uy ? 9 : 5, 68.6, 2.6, '#2b2f33');
  mt(M.none); k.box(x + ux * 13, y + uy * 13, ux ? 7 : 3.6, uy ? 7 : 3.6, 68, 0.7, '#fff0c4');
}
function bench(k, x, y, a) {
  const co = Math.cos(a), si = Math.sin(a), at = (u, v) => [x + co * u - si * v, y + si * u + co * v];
  mt(M.steel); for (const u of [-11, 11]) { const p = at(u, 0); k.box(p[0], p[1], 2, 9, 0, 8, '#3b4046', a); }
  mt(M.woodPlank); for (const v of [-2.6, 1.2]) { const p = at(0, v); k.box(p[0], p[1], 28, 3.4, 8, 1.4, '#a8784c', a); }
  const b = at(0, 5); k.box(b[0], b[1], 28, 1.4, 11, 7, '#a8784c', a);
}
const bin = (k, x, y, col) => { mt(M.metalPaint); k.box(x, y, 10, 10, 0, 17, col, 0, shade(col, 0.7)); k.box(x, y, 11.4, 11.4, 17, 2, shade(col, 0.8)); };

/** Draws the piece of kind `kind` at (x,y) (kit units). R: its radius on the ground in kit units (deco.js), a: a direction. */
export function drawPiece(kind, k, x, y, R, a, r, fine = ALL) {
  switch (kind) {
    case 'palm': case 'datePalm': case 'yardPalm': leafTree(k, x, y, r, 0.92 + r() * 0.2, fine); break;
    case 'tree': leafTree(k, x, y, r, 1.15, fine); break;
    case 'grove': { // a clump of trees as wide as the palm grove
      const n = 4 + Math.floor(r() * 2);
      leafTree(k, x, y, r, 1.25, fine);
      for (let i = 1; i < n; i++) { const b = i * 2.39996, d = 28 + r() * 24; if (r() < 0.35) fir(k, x + Math.cos(b) * d, y + Math.sin(b) * d, r, 0.9); else leafTree(k, x + Math.cos(b) * d, y + Math.sin(b) * d, r, 0.75 + r() * 0.2, fine); }
      fine(() => { for (let i = 0; i < 4; i++) shrub(k, x + (r() - 0.5) * 80, y + (r() - 0.5) * 80, r, 0.9); });
      break;
    }
    case 'bush': shrub(k, x, y, r, 1.25); break;
    case 'plant': flowers(k, x, y, r, R * 1.2, 18); break;
    case 'stones': boulders(k, x, y, r, Math.max(8, R * 0.85), 5); break;
    case 'carWreck': car(k, x, y, a, r, R * 2.1); break;
    case 'hedgehog': PR.hedgehog(k, x, y, r); break;
    case 'well': { // a round fountain
      mt(M.concrete); k.frustum(x, y, 0, R, R, 7, '#c4c6c0', 14, { cap: false }); k.frustum(x, y, 7, R * 1.07, R * 1.07, 2, '#d8d9d4', 14, { cap: false });
      mt(M.glass); k.disc(x, y, 6.4, R * 0.96, '#4f8fb0', 14);
      mt(M.concrete); k.frustum(x, y, 0, 3.4, 2.4, 20, '#b4b6b0', 8); k.frustum(x, y, 20, 7, 8, 2.4, '#c4c6c0', 10);
      mt(M.glass); k.frustum(x, y, 22.4, 1.8, 0.4, 12, '#bfe4f2', 6);
      break;
    }
    case 'lantern': lamp(k, x, y, Math.round(Math.cos(a)), Math.round(Math.sin(a))); break;
    case 'barrel': { bin(k, x, y, pick(r, ['#3f6a44', '#2f5f8a', '#4a4e52', '#c8902e'])); if (r() < 0.35) bin(k, x + 13, y + 2, pick(r, ['#3f6a44', '#2f5f8a', '#4a4e52'])); break; }
    case 'jar': { mt(M.concrete); k.frustum(x, y, 0, 6, 8.4, 11, '#9a9c9a', 8); mt(M.leaf); k.blob(x, y, 17, 8, 8, 8, vary(pick(r, LEAVES), r, 0.3), r, 0.4, true, 0.2, 0.2 * k.S); break; }
    case 'crate': PR.crate(k, x, y, r); break;
    case 'cart': { // a bicycle rack with two bikes
      mt(M.steel); k.box(x, y, 34, 1.6, 9, 1.4, '#8a9096'); for (const u of [-15, 15]) k.box(x + u, y, 1.6, 1.6, 0, 10, '#8a9096');
      for (const u of [-8, 8]) { const col = pick(r, CARS); mt(M.rubber); for (const v of [-9, 9]) k.box(x + u, y + v, 1.6, 11, 0.4, 11, '#22221f'); mt(M.metalPaint); k.box(x + u, y, 1.4, 17, 8, 1.6, col); k.box(x + u, y - 4, 1.4, 1.4, 8, 8, col); k.box(x + u, y + 7, 1.4, 1.4, 8, 10, col); k.box(x + u, y + 7, 8, 1.4, 17.5, 1.2, '#2b2f33'); }
      break;
    }
    case 'mudWall': { // a clipped hedge behind a low garden wall
      const co = Math.cos(a), si = Math.sin(a), L = R * 1.7;
      for (let i = -2; i <= 2; i++) { const u = (i * L) / 5, px = x + co * u, py = y + si * u; mt(M.concrete); k.box(px, py, L / 5 - 1.5, 7, 0, 8 + r() * 2, '#b4b6b0', a); if (r() < 0.8) { mt(M.leaf); const hh = 9 + r() * 4, hc = vary('#4f8034', r, 0.25); for (const e of [-0.27, 0.27]) tuft(k, px + co * e * L / 5, py + si * e * L / 5, 9 + hh * 0.45, L / 5 * 0.36, 6, hh * 0.62, hc, { n: 9 }); } }
      break;
    }
    case 'brokenWall': { const co = Math.cos(a), si = Math.sin(a); mt(M.concrete); k.box(x, y, R * 1.3, 6, 0, 9 + r() * 10, '#b4b6b0', a); if (r() < 0.7) k.box(x + co * R, y + si * R, R * 0.5, 6, 0, 3 + r() * 5, '#a4a6a0', a + 0.3); mt(M.rust); k.box(x + co * R * 0.6, y + si * R * 0.6, 0.8, 0.8, 0, 22, '#5a4634'); break; }
    case 'camp': { // a small playground: a slide, a swing, a sandpit
      mt(M.woodPlank); k.box(x, y, 52, 52, 0, 1.4, '#d8c890');
      mt(M.metalPaint); for (const u of [-20, -2]) for (const v of [-3, 3]) k.box(x + u, y + 14 + v, 1.8, 1.8, 0, 30, '#c84a34');
      mt(M.steel); k.obox([x + 9, y + 14, 16], [18, 0, -14], [0, 4.5, 0], [0.5, 0, 0.7], '#c8ccd0'); k.box(x - 11, y + 14, 18, 10, 29, 1.6, '#3f7a9a');
      mt(M.metalPaint); for (const u of [-18, 14]) for (const v of [-1, 1]) k.obox([x + u, y - 14 + v * 6, 17], [0.9, 0, 0], [0, 0.9, 0], [0, -v * 6, 17], '#3f7a44');
      k.box(x - 2, y - 14, 34, 1.8, 33, 1.8, '#3f7a44'); mt(M.rubber); for (const u of [-9, 5]) { k.box(x + u, y - 14, 0.6, 0.6, 9, 24, '#4a4a48'); k.box(x + u, y - 14, 8, 4, 8, 1.2, '#22221f'); }
      break;
    }
    case 'sacks': { mt(M.rubber); for (let i = 0; i < 4; i++) k.blob(x + (r() - 0.5) * 14, y + (r() - 0.5) * 14, 4, 6, 5.5, 5.5, pick(r, ['#2f3236', '#3f444a', '#4a5a4a']), r, 0.35, true, 0.2); break; }
    case 'baskets': { mt(M.woodPlank); k.box(x, y, 22, 10, 0, 7, '#8a6a48'); flowers(k, x, y, r, 8, 10); break; }
    case 'signPost': { mt(M.steel); k.cyl(x, y, 1.1, 0, 46, '#8a9096'); mt(M.metalPaint); const c = pick(r, ['#2f5f8a', '#c8902e', '#e4e4e0', '#b8432f']); k.box(x, y, 16, 1.4, 38, 11, c, a); k.box(x, y, 10, 1.8, 42, 2, c === '#e4e4e0' ? '#2b2f33' : '#f4f1e8', a); break; }
    case 'hayStack': { // a round bale
      const co = Math.cos(a), si = Math.sin(a);
      mt(M.straw); PR.tube(k, [x - co * 11, y - si * 11, 11], [x + co * 11, y + si * 11, 11], 11.5, 11.5, '#c8a84a', r, { seg: 10, cap: '#d8c06a', bot: '#b89a42' });
      break;
    }
    case 'clayOven': { mt(M.metalPaint); k.box(x, y, 18, 12, 12, 7, '#2b2f33'); for (const u of [-7, 7]) k.box(x + u, y, 1.4, 10, 0, 12, '#3b4046'); mt(M.none); k.box(x, y, 14, 9, 19, 0.8, '#8a3a24'); break; }
    case 'trough': case 'rugStand': bench(k, x, y, a); break;
    case 'firePit': PR.firePit(k, x, y, r); break;
    case 'tyrePile': PR.tyrePile(k, x, y, r); break;
    case 'clothesLine': PR.clothesLine(k, x, y, a, r); break;
    case 'coop': PR.coop(k, x, y, a, r); break;
    case 'tarpShelter': { // a garden pavilion
      mt(M.steel); for (const u of [-18, 18]) for (const v of [-13, 13]) k.box(x + u, y + v, 1.6, 1.6, 0, 34, '#c8ccd0');
      mt(M.canvas); const c = pick(r, ['#e4e4e0', '#3f6f8a', '#b86a4a']); k.box(x, y, 42, 32, 34, 2.4, c); k.frustum(x, y, 36.4, 26, 2, 11, shade(c, 0.92), 4, { rot: 0.785, sy: 0.76 });
      bench(k, x, y, 0);
      break;
    }
    case 'sandbags': default: { // concrete road barriers
      const co = Math.cos(a), si = Math.sin(a);
      mt(M.concrete); for (const u of [-13, 13]) { const px = x + co * u, py = y + si * u; k.box(px, py, 23, 11, 0, 5, '#b8bab4', a); k.box(px, py, 23, 6, 5, 9, '#c8c9c4', a); mt(M.none); k.box(px, py, 8, 6.4, 9, 3, '#c8902e', a); mt(M.concrete); }
    }
  }
}
