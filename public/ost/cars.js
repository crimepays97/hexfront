// ost/cars.js - the vehicles of the style probe "Ost" (docs/packages/welt-ost.md): bodies as smooth skins over cross-sections, a cabin of posts and panes with a dark
// interior you look into, wheels with rims, lamps, bumpers and plates. A boxy saloon and its estate, a small two-door with round lamps in pods, a long hatchback,
// a forward-control van and a bonneted lorry with a wooden bed. No badges and no real names. Front is +x, +z is the right hand side, metres. Not part of the game yet.
import * as THREE from 'three';
import { rng, pick } from './kit.js';

const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** y of the polyline pts [[x, y], ...] (x rising) at x. */
const at = (pts, x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const a = pts[i - 1], b = pts[i]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0] || 1)); } return pts[pts.length - 1][1]; };
/** Where a point of the body reads the paint picture: mud at the foot of the sides, dust on top. */
const PUV = (p, n) => (n[1] > 0.6 ? [p[0] * 0.4 + p[2] * 0.17, 0.74 + p[2] * 0.1] : [p[0] * 0.4 + p[2] * 0.1, p[1] / 1.6]);
const FUV = (P) => P.flatMap((p) => [p[0] * 0.4 + p[2] * 0.1, p[1] / 1.6]);
const lin = (c) => c.map((v) => v ** 1.8); // the colours below are written as they look, the mesh wants them linear
const BURNT = [0.2, 0.15, 0.12], LAMP = lin([0.62, 0.65, 0.66]), AMBER = lin([0.8, 0.42, 0.1]), RED = lin([0.5, 0.08, 0.07]), BLACK = lin([0.1, 0.1, 0.105]), STEEL = lin([0.66, 0.67, 0.66]), SEAM = [0.004, 0.004, 0.004];
const PAINT = {
  sedan: [[0.74, 0.72, 0.66], [0.63, 0.52, 0.3], [0.45, 0.16, 0.13], [0.3, 0.4, 0.5], [0.24, 0.36, 0.3], [0.62, 0.62, 0.6], [0.72, 0.45, 0.2], [0.5, 0.55, 0.6]],
  mini: [[0.78, 0.76, 0.68], [0.5, 0.62, 0.7], [0.55, 0.65, 0.52], [0.66, 0.66, 0.64], [0.75, 0.55, 0.3]],
  hatch: [[0.55, 0.62, 0.7], [0.4, 0.12, 0.12], [0.2, 0.25, 0.33], [0.6, 0.6, 0.58], [0.16, 0.2, 0.17]],
  van: [[0.4, 0.46, 0.36], [0.55, 0.56, 0.5], [0.72, 0.72, 0.68], [0.35, 0.42, 0.5]],
  truck: [[0.36, 0.4, 0.3], [0.35, 0.48, 0.6], [0.6, 0.42, 0.2], [0.45, 0.45, 0.4]],
};
for (const k in PAINT) PAINT[k] = PAINT[k].map(lin);
PAINT.wagon = PAINT.sedan;

// deck: the top line of the lower body from tail to nose, under: its lower edge, wid: share of the full width (plan view), crn: how much the middle rises above the edges.
// cab: d - c the rear screen (foot, top), b - a the windscreen (top, foot); bays: side panes; fill: closed side panels; posts: upright pillars.
const SPEC = {
  sedan: { L: 4.13, W: 1.62, R: 0.29, tw: 0.17, axles: [-1.045, 1.375], arch: 0.37, track: 0.68, waist: 0.6, tumble: 0.035, crown: 0.02, rim: 'steel',
    deck: [[-2.065, 0.76], [-2.045, 0.84], [-1.98, 0.885], [-1.2, 0.9], [0.74, 0.9], [1.9, 0.855], [2.03, 0.835], [2.058, 0.8], [2.065, 0.76]],
    under: [[-2.065, 0.36], [-1.75, 0.26], [-1.5, 0.21], [1.8, 0.21], [2.0, 0.27], [2.065, 0.34]],
    wid: [[-2.065, 0.9], [-2.0, 0.975], [-1.7, 1], [1.7, 1], [2.0, 0.975], [2.065, 0.9]],
    cab: { belt: 0.9, roof: 1.4, d: -1.24, c: -0.9, b: 0.2, a: 0.74, tum: 0.13, bays: [[-0.86, -0.25], [-0.17, 0.62]], posts: [{ x: -0.21, w: 0.08 }], fill: [[-1.24, -0.86]], pc: 0.14 } },
  mini: { L: 3.55, W: 1.5, R: 0.28, tw: 0.15, axles: [-0.905, 1.115], arch: 0.35, track: 0.62, waist: 0.6, tumble: 0.03, rim: 'plain',
    deck: [[-1.775, 0.7], [-1.755, 0.8], [-1.7, 0.84], [-1.02, 0.88], [0.6, 0.88], [1.5, 0.83], [1.72, 0.8], [1.765, 0.76], [1.775, 0.7]],
    crn: [[-1.775, -0.045], [-1.1, -0.03], [-1.0, 0.012], [0.6, 0.012], [0.72, -0.028], [1.775, -0.04]],
    under: [[-1.775, 0.38], [-1.5, 0.26], [-1.3, 0.22], [1.45, 0.22], [1.65, 0.3], [1.775, 0.4]],
    wid: [[-1.775, 0.88], [-1.7, 0.97], [-1.4, 1], [1.4, 1], [1.7, 0.96], [1.775, 0.86]],
    cab: { belt: 0.88, roof: 1.43, d: -1.04, c: -0.76, b: 0.34, a: 0.66, tum: 0.11, bays: [[-0.7, -0.33], [-0.25, 0.52]], posts: [{ x: -0.29, w: 0.07 }], fill: [[-1.02, -0.7]], pc: 0.12, crown: 0.04 } },
  hatch: { L: 4.68, W: 1.69, R: 0.31, tw: 0.19, axles: [-1.13, 1.39], arch: 0.385, track: 0.71, waist: 0.6, tumble: 0.04, crown: 0.025, rim: 'alloy',
    deck: [[-2.34, 0.8], [-2.32, 0.95], [-2.25, 1.0], [-1.95, 1.02], [-1.5, 0.95], [-1.2, 0.93], [0.82, 0.95], [1.5, 0.875], [2.1, 0.79], [2.3, 0.765], [2.33, 0.74], [2.34, 0.7]],
    under: [[-2.34, 0.4], [-1.9, 0.27], [-1.6, 0.22], [1.85, 0.22], [2.15, 0.27], [2.34, 0.36]],
    wid: [[-2.34, 0.86], [-2.25, 0.95], [-1.8, 1], [1.7, 1], [2.2, 0.96], [2.34, 0.84]],
    cab: { belt: 0.93, roof: 1.41, d: -2.0, dy: 1.02, c: -0.82, b: 0.4, a: 0.82, tum: 0.14, bays: [[-1.9, -0.42], [-0.32, 0.72]], posts: [{ x: -0.37, w: 0.09, col: BLACK }], pc: 0.1, rear: { t0: 0.12, t1: 0.93, fs: 0.1 }, front: { bow: 0.09 }, crown: 0.04 } },
  van: { L: 4.36, W: 1.94, R: 0.39, tw: 0.22, axles: [-0.95, 1.35], arch: 0.47, track: 0.8, waist: 1.02, tumble: 0.02, crown: 0, rim: 'plain',
    deck: [[-2.18, 1.22], [-2.15, 1.32], [2.08, 1.32], [2.16, 1.27], [2.18, 1.18]],
    under: [[-2.18, 0.62], [-1.9, 0.52], [1.95, 0.52], [2.18, 0.6]],
    wid: [[-2.18, 0.93], [-2.08, 0.99], [-1.8, 1], [1.75, 1], [2.05, 0.97], [2.18, 0.86]],
    cab: { belt: 1.32, roof: 2.02, d: -2.15, c: -2.07, b: 1.86, a: 2.1, tum: 0.09, bays: [[1.2, 1.95], [0.15, 0.95]], posts: [{ x: 1.08, w: 0.1 }], fill: [[-2.1, 0.1], [0.98, 1.2]], pc: 0.08, pa: 0.08, rear: { t0: 0.2, t1: 0.82, fs: 0.3 }, front: { bow: 0.03 }, crown: 0.07, bench: false } },
};
SPEC.wagon = { ...SPEC.sedan, cab: { ...SPEC.sedan.cab, d: -1.99, c: -1.87, bays: [[-1.8, -0.98], [-0.86, -0.25], [-0.17, 0.62]], posts: [{ x: -0.21, w: 0.08 }, { x: -0.92, w: 0.09 }], fill: [], pc: 0.1, rear: { t0: 0.12, t1: 0.9, fs: 0.08 } } };

export function materials(mats) {
  const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const n = 256, a = cv(n), b = cv(n), g = a.getContext('2d'), h = b.getContext('2d'), r = rng(77);
  const blob = (x, y, rad, colA, colB) => { for (const [c, col] of [[g, colA], [h, colB]]) for (const dx of [0, n, -n]) { c.fillStyle = col; c.beginPath(); c.arc(x + dx, y, rad, 0, 7); c.fill(); } };
  g.fillStyle = '#efeeea'; g.fillRect(0, 0, n, n); h.fillStyle = '#929292'; h.fillRect(0, 0, n, n);
  for (let i = 0; i < 300; i++) blob(r() * n, r() * n, 4 + r() * 22, `rgba(128,120,104,${0.02 + r() * 0.05})`, `rgba(255,255,255,${0.03 + r() * 0.06})`);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(70,64,56,${0.05 + r() * 0.08})`; g.fillRect(r() * n, n * (0.2 + r() * 0.5), 1 + r() * 2, 14 + r() * 50); }
  for (const [c, rgb, top] of [[g, '84,72,58', 0.78], [h, '255,255,255', 0.7]]) { const gr = c.createLinearGradient(0, n * 0.62, 0, n); gr.addColorStop(0, `rgba(${rgb},0)`); gr.addColorStop(1, `rgba(${rgb},${top})`); c.fillStyle = gr; c.fillRect(0, n * 0.62, n, n * 0.38); }
  for (let i = 0; i < 520; i++) blob(r() * n, n * (1 - r() * r() * 0.4), 0.5 + r() * 1.6, `rgba(112,98,80,${0.25 + r() * 0.35})`, 'rgba(255,255,255,.6)');
  for (let i = 0; i < 11; i++) { const x = r() * n, y = n * (0.55 + r() * 0.42); for (let j = 0; j < 6; j++) blob(x + (r() - 0.5) * 9, y + (r() - 0.5) * 5, 0.8 + r() * 2.6, `rgba(${(150 + r() * 40) | 0},${(92 + r() * 26) | 0},54,${0.3 + r() * 0.35})`, 'rgba(255,255,255,.7)'); }
  const map = new THREE.CanvasTexture(a), rough = new THREE.CanvasTexture(b); map.colorSpace = THREE.SRGBColorSpace; for (const t of [map, rough]) { t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; }
  mats.carpaint = new THREE.MeshStandardMaterial({ map, roughnessMap: rough, vertexColors: true, roughness: 1, metalness: 0.05, envMapIntensity: 0.9 });
  mats.carglass = new THREE.MeshStandardMaterial({ map, color: '#7f8b88', vertexColors: true, transparent: true, opacity: 0.87, roughness: 0.14, metalness: 0.9, envMapIntensity: 2.2, side: THREE.DoubleSide, depthWrite: false });
  mats.chrome = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.9, envMapIntensity: 1.4 });
  mats.trim = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 });
  mats.lens = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18, metalness: 0.25, envMapIntensity: 2 });
  const gc = cv(64), q = gc.getContext('2d'); q.fillStyle = '#5a5a5a'; q.fillRect(0, 0, 64, 64); q.fillStyle = 'rgba(255,255,255,.9)'; for (let y = 2; y < 64; y += 8) q.fillRect(0, y, 64, 3); q.fillStyle = 'rgba(0,0,0,.35)'; for (let x = 0; x < 64; x += 16) q.fillRect(x, 0, 2, 64);
  const gt = new THREE.CanvasTexture(gc); gt.colorSpace = THREE.SRGBColorSpace; gt.wrapS = gt.wrapT = THREE.RepeatWrapping; mats.grille = new THREE.MeshStandardMaterial({ map: gt, vertexColors: true, roughness: 0.7, metalness: 0.2 });
  const pc = cv(128, 32), p = pc.getContext('2d'); p.fillStyle = '#d6d5cb'; p.fillRect(0, 0, 128, 32); p.strokeStyle = '#151515'; p.lineWidth = 2; p.strokeRect(2, 2, 124, 28); p.fillStyle = '#151515'; p.font = 'bold 21px Arial, sans-serif'; p.textBaseline = 'middle'; p.textAlign = 'center'; p.fillText('\u0412 31-74 \u041e\u041a', 64, 17);
  for (let i = 0; i < 60; i++) { p.fillStyle = `rgba(90,78,60,${0.08 + r() * 0.2})`; p.fillRect(r() * 128, 14 + r() * 18, 2 + r() * 10, 1 + r() * 5); }
  const pt = new THREE.CanvasTexture(pc); pt.colorSpace = THREE.SRGBColorSpace; mats.plate = new THREE.MeshStandardMaterial({ map: pt, roughness: 0.7 });
}

// ---- parts ----
/** A bar from p to q with a flat rectangular section (wa along the car or upright for a lying bar, wz across), seen from every side. */
function beam(K, mat, p, q, wa, wz, col) {
  const lying = Math.abs(q[0] - p[0]) > Math.abs(q[1] - p[1]) * 1.5, o = lying ? [[0, -wa / 2, -wz / 2], [0, wa / 2, -wz / 2], [0, wa / 2, wz / 2], [0, -wa / 2, wz / 2]] : [[-wa / 2, 0, -wz / 2], [wa / 2, 0, -wz / 2], [wa / 2, 0, wz / 2], [-wa / 2, 0, wz / 2]];
  const ad = (u, v) => [u[0] + v[0], u[1] + v[1], u[2] + v[2]];
  for (let i = 0; i < 4; i++) { const c0 = o[i], c1 = o[(i + 1) % 4], P = [ad(p, c1), ad(p, c0), ad(q, c0), ad(q, c1)], Q = [P[1], P[0], P[3], P[2]]; K.quad(mat, ...P, FUV(P), col); K.quad(mat, ...Q, FUV(Q), col); }
}
/** A smooth can along x from x0 to x1 around (y, z); with the paint picture. */
function can(K, mat, x0, x1, y, z, r0, r1, col, seg = 14, lid = null) {
  const ring = (x, r) => Array.from({ length: seg + 1 }, (_, k) => { const t = (k / seg) * Math.PI * 2; return [x, y + r * Math.cos(t), z + r * Math.sin(t)]; });
  K.skin(mat, [ring(x0, r0), ring(x1, r1)], { col, uv: PUV });
  if (lid) { const R = ring(x1, r1), c = [x1, y, z], nn = [1, 0, 0]; for (let k = 0; k < seg; k++) K.quadN(lid.mat ?? mat, [c, R[k], R[k + 1], R[k + 1]], [nn, nn, nn, nn], [0.5, 0.8, 0.5, 0.8, 0.5, 0.8, 0.5, 0.8], lid.col ?? col); }
}
/** The lower body: a skin over the sections of S between S.x0 and S.x1, closed at both ends. */
function body(K, S, mat, col) {
  const hw = S.W / 2, set = new Set(), add = (x) => { if (x >= S.x0 - 1e-6 && x <= S.x1 + 1e-6) set.add(Math.round(x * 500) / 500); };
  for (const l of [S.deck, S.wid, S.under, S.crn ?? []]) for (const p of l) add(p[0]);
  for (const ax of S.axles ?? []) for (let i = 0; i <= 10; i++) add(ax - S.arch * Math.cos((i / 10) * Math.PI));
  for (let x = S.x0; x <= S.x1; x += 0.3) add(x);
  const X = [...set].sort((u, v) => u - v), tum = S.tumble ?? 0.03;
  const rows = X.map((x) => {
    const w = hw * at(S.wid, x), yt = at(S.deck, x), cr = S.crn ? at(S.crn, x) : S.crown ?? 0.02; let yb = at(S.under, x);
    for (const ax of S.axles ?? []) { const dx = Math.abs(x - ax); if (dx < S.arch) yb = Math.max(yb, S.R + Math.sqrt(S.arch * S.arch - dx * dx)); }
    yb = Math.min(yb, yt - 0.2); const yw = Math.max(Math.min(S.waist, yt - 0.13), yb + 0.03);
    const half = [[w - 0.05, yb], [w, Math.min(yb + 0.07, yw - 0.01)], [w, yw], [w - 0.012, yw + 0.025], [w - tum, yt - 0.05], [w - tum - 0.04, yt], [(w - tum) * 0.5, yt + cr * 0.75], [0, yt + cr]];
    return [...half.map(([z, y]) => [x, y, -z]), ...half.slice(0, -1).reverse().map(([z, y]) => [x, y, z])];
  });
  K.skin(mat, rows, { col, uv: PUV });
  for (const [row, sg] of [[rows[0], -1], [rows[rows.length - 1], 1]]) {
    const c = [row[0][0], (row[0][1] + row[7][1]) / 2, 0], nn = [sg, 0, 0], m = row.length;
    for (let k = 0; k < m; k++) { const p = row[k], q = row[(k + 1) % m], P = sg > 0 ? [c, p, q, q] : [c, q, p, p]; K.quadN(mat, P, [nn, nn, nn, nn], P.flatMap((v) => [v[2] * 0.4, v[1] / 1.6]), col); }
  }
}
/** One wheel: z is the middle of the tyre, the rim looks away from the car. o: { rim: steel | plain | alloy | truck, bare (burnt out), col, hub } */
function wheel(K, x, z, R, w, o = {}) {
  const s = Math.sign(z) || 1, y = R, zi = z - (s * w) / 2, zo = z + (s * w) / 2, seg = 16, rimR = R * 0.6, m = o.m ?? ((nm) => nm);
  if (o.bare) { K.tube('rust', [x, y, zi + s * w * 0.15], [x, y, zo - s * w * 0.1], rimR, rimR, 12, { caps: true, col: [0.16, 0.12, 0.1] }); K.tube('rust', [x, y, zo - s * w * 0.1], [x, y, zo], rimR * 1.05, rimR * 1.05, 12, { caps: true, col: [0.2, 0.15, 0.12] }); return; }
  K.tube('tyre', [x, y, zi], [x, y, zi + s * w * 0.16], R - 0.03, R, seg, { caps: true }); K.tube('tyre', [x, y, zi + s * w * 0.16], [x, y, zo - s * w * 0.16], R, R, seg); K.tube('tyre', [x, y, zo - s * w * 0.16], [x, y, zo], R, R - 0.03, seg, { caps: true });
  const rc = o.col ?? (o.rim === 'alloy' ? [0.42, 0.43, 0.44] : o.rim === 'plain' ? [0.2, 0.2, 0.19] : [0.24, 0.24, 0.23]), dk = rc.map((v) => v * 0.5), mat = o.rim === 'truck' || o.rim === 'plain' ? 'trim' : 'chrome';
  K.tube(m(mat), [x, y, zo], [x, y, zo + s * 0.006], rimR, rimR * 0.95, 14, { caps: true, col: rc });
  K.tube(m(mat), [x, y, zo + s * 0.006], [x, y, zo + s * 0.009], rimR * 0.78, rimR * 0.76, 14, { caps: true, col: o.rim === 'alloy' ? rc.map((v) => v * 0.8) : dk });
  if (o.rim === 'truck') { K.tube('trim', [x, y, zo + s * 0.009], [x, y, zo + s * (o.hub ?? 0.1)], R * 0.3, R * 0.22, 10, { caps: true, col: rc.map((v) => v * 0.8) }); for (let i = 0; i < 8; i++) { const t = (i / 8) * 6.283; K.box('trim', x + Math.cos(t) * R * 0.4, y + Math.sin(t) * R * 0.4 - 0.015, zo + s * 0.016, 0.03, 0.03, 0.02, { col: [0.2, 0.2, 0.2], no: '' }); } }
  else K.tube(m('chrome'), [x, y, zo + s * 0.009], [x, y, zo + s * 0.03], R * (o.rim === 'steel' ? 0.3 : 0.2), R * (o.rim === 'steel' ? 0.24 : 0.16), 10, { caps: true, col: o.rim === 'plain' ? [0.07, 0.07, 0.07] : [0.5, 0.5, 0.5] });
}
/** A bumper: a band round the nose (sg 1) or the tail (sg -1), out metres proud, wrap metres back along the sides. */
function bumper(c, mat, sg, y0, y1, out, wrap, col, r = 0.08) {
  const { K, hw } = c, x = sg > 0 ? c.x1 : c.x0, xo = x + sg * out, zs = hw + 0.015, half = [[x - sg * wrap, zs], [xo - sg * r, zs], [xo - sg * r * 0.3, zs - r * 0.3], [xo, zs - r]];
  const path = [...half.map(([u, v]) => [u, -v]), ...half.slice().reverse()], m = c.m(mat), cl = c.cc(col), inn = (p) => [sg > 0 ? Math.min(p[0], x - 0.03) : Math.max(p[0], x + 0.03), p[1] * 0.9];
  for (let i = 0; i < path.length - 1; i++) {
    const p = path[i], q = path[i + 1], a0 = [p[0], y0, p[1]], b0 = [q[0], y0, q[1]], a1 = [p[0], y1, p[1]], b1 = [q[0], y1, q[1]];
    if (sg > 0) K.quad(m, b0, a0, a1, b1, [0, 0, 1, 1], cl); else K.quad(m, a0, b0, b1, a1, [0, 0, 1, 1], cl);
    const ia = inn(p), ib = inn(q), T = [a1, b1, [ib[0], y1, ib[1]], [ia[0], y1, ia[1]]]; K.quad(m, ...T, [0, 0, 1, 1], cl); K.quad(m, T[3], T[2], T[1], T[0], [0, 0, 1, 1], cl);
    const U = [a0, b0, [ib[0], y0, ib[1]], [ia[0], y0, ia[1]]]; K.quad(m, ...U, [0, 0, 1, 1], cl); K.quad(m, U[3], U[2], U[1], U[0], [0, 0, 1, 1], cl);
  }
}
/** The cabin above the belt: roof, posts, panes, closed panels and what you see through the glass. */
function cabin(c) {
  const { K, S, col, burnt, m, cc, r } = c, C = S.cab, hw = S.W / 2, belt = C.belt, roof = C.roof, paint = m('carpaint'), tr = m('trim');
  const dy = C.dy ?? belt, T = [[C.d, dy], [C.c, roof], [C.b, roof], [C.a, belt]], zb = (x) => hw * at(S.wid, x) - (S.tumble ?? 0.03) - 0.04, sz = (x, y) => zb(x) - C.tum * clamp((y - belt) / (roof - belt), 0, 1), cr = C.crown ?? 0.035;
  const rx = [C.c - 0.04]; for (let i = 0; i <= 6; i++) rx.push(lerp(C.c, C.b, i / 6)); rx.push(C.b + 0.04);
  const rows = rx.map((x, i) => {
    const e = i === 0 || i === rx.length - 1 ? 0.045 : 0, xc = clamp(x, C.c, C.b), yr = roof - e + Math.sin(((xc - C.c) / (C.b - C.c)) * Math.PI) * 0.018, zr = sz(xc, roof) - e * 0.6;
    const half = [[zr + 0.014, yr - 0.09], [zr + 0.008, yr - 0.03], [zr - 0.05, yr], [zr * 0.5, yr + cr * 0.8], [0, yr + cr]];
    return [...half.map(([z, y]) => [x, y, -z]), ...half.slice(0, -1).reverse().map(([z, y]) => [x, y, z])];
  });
  K.skin(paint, rows, { col, uv: PUV });
  const zc = sz(C.c, roof), zf = zb((C.a + C.d) / 2) - 0.02, dark = cc([0.012, 0.012, 0.013]);
  K.quad(tr, [C.c, roof - 0.085, -zc], [C.b, roof - 0.085, -zc], [C.b, roof - 0.085, zc], [C.c, roof - 0.085, zc], [0, 0, 1, 1], dark);
  const G = (P, u0, u1) => K.quad('carglass', ...P, [u0, 0.5, u1, 0.92], [1, 1, 1]);
  const slices = (x0, x1, fn) => { const n = Math.max(1, Math.ceil((x1 - x0) / 0.16)); for (let i = 0; i < n; i++) fn(lerp(x0, x1, i / n), lerp(x0, x1, (i + 1) / n)); };
  const bot = belt + 0.015;
  for (const s of [-1, 1]) {
    beam(K, paint, [C.a, belt, s * sz(C.a, belt)], [C.b, roof - 0.05, s * sz(C.b, roof)], C.pa ?? 0.07, 0.055, col);
    beam(K, paint, [C.d, dy, s * sz(C.d, dy)], [C.c, roof - 0.05, s * sz(C.c, roof)], C.pc ?? 0.09, 0.055, col);
    for (const p of C.posts ?? []) beam(K, p.col ? tr : paint, [p.x, belt, s * sz(p.x, belt)], [p.x, roof - 0.07, s * sz(p.x, roof)], p.w, 0.05, p.col ? cc(p.col) : col);
    if (!burnt) for (const [a, b] of C.bays) slices(a, b, (xa, xb) => {
      const ya = Math.min(at(T, xa), roof) - 0.085, yb = Math.min(at(T, xb), roof) - 0.085; if (ya <= bot + 0.02 && yb <= bot + 0.02) return;
      const A = Math.max(ya, bot), B = Math.max(yb, bot); G([[xa, bot, s * (sz(xa, bot) - 0.012)], [xb, bot, s * (sz(xb, bot) - 0.012)], [xb, B, s * (sz(xb, B) - 0.012)], [xa, A, s * (sz(xa, A) - 0.012)]], xa * 0.4, xb * 0.4);
    });
    for (const [a, b] of C.fill ?? []) slices(a, b, (xa, xb) => {
      const ya = Math.min(at(T, xa), roof - 0.06), yb = Math.min(at(T, xb), roof - 0.06); if (ya <= belt + 0.01 && yb <= belt + 0.01) return;
      const P = [[xa, belt, s * sz(xa, belt)], [xb, belt, s * sz(xb, belt)], [xb, yb, s * sz(xb, yb)], [xa, ya, s * sz(xa, ya)]], O = s > 0 ? P : [P[1], P[0], P[3], P[2]], I = [O[1], O[0], O[3], O[2]].map((v) => [v[0], v[1], v[2] - s * 0.012]);
      K.quad(paint, ...O, FUV(O), col); K.quad(tr, ...I, [0, 0, 1, 1], dark);
    });
  }
  const scr = (xb, xt, front, q = {}) => {
    const t0 = q.t0 ?? 0.03, t1 = q.t1 ?? 0.97, fs = q.fs ?? 0.05, bow = q.bow ?? 0.05, n = 4, yt = roof - 0.04;
    const Pt = (t, sn) => { const x = lerp(xb, xt, t), y = lerp((front ? belt : dy) + 0.01, yt, t); return [x + (front ? 1 : -1) * bow * (1 - sn * sn) * (1 - t * 0.6), y, sn * (sz(x, y) - 0.02)]; };
    const strip = (mat, ta, tb, sa, sb, cl) => { for (let i = 0; i < n; i++) { const s0 = lerp(sa, sb, i / n), s1 = lerp(sa, sb, (i + 1) / n), P = [Pt(ta, s0), Pt(ta, s1), Pt(tb, s1), Pt(tb, s0)], Q = front ? [P[0], P[3], P[2], P[1]] : P; K.quad(mat, ...Q, mat === 'carglass' ? [i / n, 0.5, (i + 1) / n, 0.92] : FUV(Q), cl); } };
    if (!burnt) strip('carglass', t0, t1, -(1 - fs), 1 - fs, [1, 1, 1]);
    if (t0 > 0.05) strip(paint, 0, t0, -1, 1, col); if (t1 < 0.95) strip(paint, t1, 1, -1, 1, col);
    if (fs > 0.08) { strip(paint, t0, t1, -1, -(1 - fs), col); strip(paint, t0, t1, 1 - fs, 1, col); }
    return Pt;
  };
  const W = scr(C.a, C.b, true, C.front); scr(C.d, C.c, false, C.rear);
  if (!burnt) for (const z0 of [-0.78, -0.12]) { const p = W(0.02, z0), q = W(0.1, z0 + 0.62); K.tube('trim', [p[0] + 0.012, p[1] + 0.012, p[2]], [q[0] + 0.012, q[1] + 0.012, q[2]], 0.009, 0.009, 4, { col: BLACK }); }
  // what you see through the glass
  const seat = cc(lin(pick(r, [[0.22, 0.17, 0.13], [0.16, 0.16, 0.17], [0.26, 0.22, 0.17], [0.14, 0.13, 0.12]]))), xs = C.b - 0.62;
  K.box(tr, (C.d + C.a) / 2, belt - 0.07, 0, C.a - C.d - 0.04, 0.06, zf * 2, { col: dark }); K.box(tr, C.a - 0.2, belt - 0.02, 0, 0.3, 0.07, zf * 2 - 0.06, { col: dark });
  for (const s of [-1, 1]) { K.box(tr, xs - 0.02, belt - 0.03, s * zf * 0.5, 0.1, 0.2, zf * 0.66, { col: seat }); K.box(tr, xs + 0.03, belt + 0.17, s * zf * 0.5, 0.08, 0.05, zf * 0.56, { col: seat }); if (!burnt) K.box(tr, xs + 0.03, belt + 0.25, s * zf * 0.5, 0.07, 0.12, 0.2, { col: seat }); }
  if (C.bench !== false) K.box(tr, Math.max(C.c + 0.12, xs - 0.85), belt - 0.03, 0, 0.12, 0.2, zf * 1.8, { col: seat });
  K.tube(tr, [C.a - 0.43, belt + 0.07, -zf * 0.5], [C.a - 0.455, belt + 0.076, -zf * 0.5], 0.17, 0.17, 12, { col: dark });
}

// ---- what makes each car its own ----
function plate(c, sg, y, w = 0.5) { if (c.burnt || c.r() < 0.2) return; const x = (sg > 0 ? c.x1 : c.x0) + sg * 0.012, z = (sg * w) / 2; c.K.quad('plate', [x, y, z], [x, y, -z], [x, y + 0.11, -z], [x, y + 0.11, z], [0, 0, 1, 1], [1, 1, 1]); }
function mirror(c, x, y, s, big) { const { B, hw } = c, w = big ? 0.17 : 0.11; B('trim', x, y, s * (hw - 0.02), 0.04, 0.03, 0.1, BLACK); B('trim', x - 0.01, y - 0.02, s * (hw + 0.03 + w / 2), big ? 0.07 : 0.04, big ? 0.11 : 0.08, w, BLACK); }
function rack(c) { const { K, S, m, cc, r } = c, C = S.cab, y = C.roof + (C.crown ?? 0.035) + 0.07, x0 = C.c + 0.12, x1 = C.b - 0.1, z = S.W / 2 - C.tum - 0.14, mt = m('trim'), cl = cc([0.2, 0.2, 0.2]);
  for (const s of [-1, 1]) { K.tube(mt, [x0, y, s * z], [x1, y, s * z], 0.012, 0.012, 5, { col: cl }); for (const x of [x0 + 0.08, (x0 + x1) / 2, x1 - 0.08]) K.tube(mt, [x, y - 0.1, s * (z + 0.03)], [x, y, s * z], 0.01, 0.01, 4, { col: cl }); }
  for (let i = 0; i <= 4; i++) { const x = lerp(x0, x1, i / 4); K.tube(mt, [x, y, -z], [x, y, z], 0.01, 0.01, 4, { col: cl }); }
  if (!c.burnt && r() < 0.7) { K.box('wood', lerp(x0, x1, 0.45), y + 0.012, 0.05, (x1 - x0) * 0.7, 0.05, z * 1.1, { s: 1.5, col: [0.62, 0.6, 0.55], no: '' }); if (r() < 0.6) K.box(m('trim'), lerp(x0, x1, 0.3), y + 0.062, -0.1, 0.5, 0.2, 0.42, { col: pick(r, [[0.3, 0.25, 0.18], [0.24, 0.28, 0.34], [0.36, 0.34, 0.3]]), no: '' }); } }
const DETAIL = {
  sedan(c) {
    const { B, x0, x1, hw, type } = c;
    B('grille', x1 + 0.002, 0.59, 0, 0.02, 0.17, 0.74, [0.16, 0.16, 0.16]); B('chrome', x1 + 0.004, 0.578, 0, 0.022, 0.012, 0.78, STEEL); B('chrome', x1 + 0.004, 0.76, 0, 0.022, 0.012, 0.78, STEEL);
    for (const s of [-1, 1]) {
      B('chrome', x1 - 0.002, 0.575, s * 0.565, 0.02, 0.2, 0.37, STEEL); B('lens', x1 + 0.006, 0.59, s * 0.55, 0.022, 0.17, 0.3, c.r() < 0.12 ? [0.1, 0.1, 0.1] : LAMP); B('lens', x1 - 0.03, 0.6, s * 0.745, 0.08, 0.15, 0.06, AMBER);
      if (type === 'wagon') { B('lens', x0 - 0.006, 0.6, s * 0.7, 0.022, 0.26, 0.12, RED); B('lens', x0 - 0.006, 0.86, s * 0.7, 0.022, 0.06, 0.12, AMBER); }
      else { B('chrome', x0 + 0.002, 0.615, s * 0.555, 0.02, 0.15, 0.42, STEEL); B('lens', x0 - 0.006, 0.625, s * 0.5, 0.022, 0.13, 0.2, RED); B('lens', x0 - 0.006, 0.625, s * 0.68, 0.022, 0.13, 0.13, AMBER); B('lens', x0 - 0.006, 0.625, s * 0.385, 0.022, 0.13, 0.04, LAMP); }
      B('trim', 0.165, 0.555, s * (hw + 0.004), 1.66, 0.03, 0.014, BLACK); for (const x of [-0.08, -0.82]) B('chrome', x, 0.79, s * (hw - 0.02), 0.11, 0.025, 0.02, STEEL);
      B('trim', x1 + 0.02, 0.405, s * (hw - 0.02), 0.17, 0.11, 0.075, BLACK); B('trim', x0 - 0.02, 0.405, s * (hw - 0.02), 0.17, 0.11, 0.075, BLACK);
    }
    bumper(c, 'chrome', 1, 0.415, 0.505, 0.08, 0.02, STEEL, 0.04); bumper(c, 'chrome', -1, 0.415, 0.505, 0.08, 0.02, STEEL, 0.04); B('trim', x1 + 0.092, 0.445, 0, 0.012, 0.03, 1.3, BLACK); B('trim', x0 - 0.092, 0.445, 0, 0.012, 0.03, 1.3, BLACK);
    for (const x of [0.68, -0.2, -0.94]) c.seam(x); mirror(c, 0.63, 0.9, -1); plate(c, 1, 0.28); plate(c, -1, type === 'wagon' ? 0.55 : 0.62, 0.46);
    if (c.r() < (type === 'wagon' ? 0.45 : 0.22)) rack(c);
  },
  mini(c) {
    const { K, B, x0, x1, hw, m, cc, col } = c;
    for (const s of [-1, 1]) {
      can(K, m('carpaint'), x1 - 0.32, x1 + 0.012, 0.725, s * 0.535, 0.1, 0.116, col); can(K, m('chrome'), x1 + 0.012, x1 + 0.03, 0.725, s * 0.535, 0.112, 0.1, cc(STEEL), 14, { mat: m('lens'), col: cc(c.r() < 0.12 ? [0.1, 0.1, 0.1] : LAMP) });
      B('lens', x1 - 0.004, 0.45, s * 0.56, 0.03, 0.06, 0.12, AMBER); B('lens', x0 - 0.004, 0.58, s * 0.6, 0.022, 0.16, 0.1, RED); B('lens', x0 - 0.004, 0.74, s * 0.6, 0.022, 0.06, 0.1, AMBER);
      B('chrome', -0.2, 0.78, s * (hw - 0.02), 0.1, 0.025, 0.02, STEEL); B('trim', x1 + 0.02, 0.37, s * (hw - 0.05), 0.16, 0.09, 0.08, BLACK); B('trim', x0 - 0.02, 0.37, s * (hw - 0.05), 0.16, 0.09, 0.08, BLACK);
    }
    B('grille', x1 + 0.003, 0.5, 0, 0.02, 0.19, 0.74, [0.8, 0.8, 0.76]); B('chrome', x1 + 0.005, 0.49, 0, 0.022, 0.012, 0.78, STEEL); B('chrome', x1 + 0.005, 0.688, 0, 0.022, 0.012, 0.78, STEEL);
    bumper(c, 'chrome', 1, 0.375, 0.445, 0.07, 0.06, [0.5, 0.5, 0.5], 0.05); bumper(c, 'chrome', -1, 0.375, 0.445, 0.07, 0.06, [0.5, 0.5, 0.5], 0.05);
    for (const x of [0.6, -0.31]) c.seam(x); mirror(c, 0.52, 0.89, -1); plate(c, 1, 0.26, 0.46); plate(c, -1, 0.5, 0.46);
  },
  hatch(c) {
    const { B, x0, x1, hw } = c;
    bumper(c, 'trim', 1, 0.35, 0.57, 0.11, 0.6, BLACK, 0.12); bumper(c, 'trim', -1, 0.37, 0.58, 0.11, 0.7, BLACK, 0.12);
    B('grille', x1 + 0.003, 0.59, 0, 0.02, 0.13, 0.6, [0.12, 0.12, 0.12]); B('chrome', x1 + 0.006, 0.59, 0, 0.02, 0.13, 0.045, STEEL);
    for (const s of [-1, 1]) {
      B('lens', x1 + 0.004, 0.59, s * 0.49, 0.022, 0.13, 0.34, c.r() < 0.1 ? [0.1, 0.1, 0.1] : LAMP); B('lens', x1 - 0.06, 0.59, s * 0.7, 0.14, 0.13, 0.07, AMBER);
      B('lens', x0 - 0.004, 0.6, s * 0.52, 0.022, 0.14, 0.34, RED); B('lens', x0 + 0.03, 0.6, s * 0.71, 0.09, 0.14, 0.05, AMBER);
      B('trim', 0.13, 0.5, s * (hw + 0.005), 1.72, 0.07, 0.02, BLACK); B('trim', 0.13, 0.22, s * (hw - 0.035), 1.72, 0.08, 0.03, BLACK); B('trim', -0.25, 0.82, s * (hw - 0.025), 0.12, 0.03, 0.02, BLACK);
      mirror(c, 0.8, 0.94, s, true);
    }
    for (const x of [0.8, -0.36]) c.seam(x); plate(c, 1, 0.41); plate(c, -1, 0.6, 0.48);
  },
  van(c) {
    const { K, B, x0, x1, hw, m, cc, S } = c;
    for (const s of [-1, 1]) {
      can(K, m('chrome'), x1 - 0.02, x1 + 0.022, 0.98, s * 0.6, 0.115, 0.1, cc(STEEL), 14, { mat: m('lens'), col: cc(LAMP) });
      B('lens', x1 - 0.03, 1.165, s * 0.62, 0.03, 0.05, 0.1, AMBER); B('lens', x0 - 0.004, 0.95, s * 0.8, 0.02, 0.1, 0.08, RED); B('lens', x0 - 0.004, 1.06, s * 0.8, 0.02, 0.05, 0.08, AMBER);
      B('chrome', 1.3, 1.2, s * (hw - 0.012), 0.1, 0.025, 0.02, STEEL); for (const x of [1.98, 1.12]) c.seam(x);
      K.tube(m('trim'), [2.0, 1.4, s * (hw - 0.04)], [2.05, 1.5, s * (hw + 0.18)], 0.012, 0.012, 4, { col: cc(BLACK) }); B('trim', 2.05, 1.42, s * (hw + 0.2), 0.03, 0.2, 0.12, BLACK);
    }
    c.seam(0.1); c.seam(0.98); B('grille', x1 + 0.003, 0.88, 0, 0.02, 0.18, 0.5, [0.14, 0.14, 0.14]); B('trim', x0 - 0.002, 0.7, 0, 0.012, 1.2, 0.012, SEAM);
    bumper(c, 'trim', 1, 0.6, 0.7, 0.09, 0.05, [0.6, 0.6, 0.58], 0.06); bumper(c, 'trim', -1, 0.6, 0.7, 0.07, 0.05, [0.6, 0.6, 0.58], 0.06);
    if (c.col[0] > 0.45 && !c.burnt) for (const s of [-1, 1]) B('trim', 0, S.waist + 0.06, s * (hw + 0.002), 4.0, 0.09, 0.008, [0.5, 0.1, 0.08]);
    plate(c, 1, 0.74); plate(c, -1, 0.74);
  },
};
DETAIL.wagon = DETAIL.sedan;

/** A car. o: { type: sedan | wagon | mini | hatch | van | truck, col, state: ok | flat | blocks | burnt, seed } Front is +x of the local frame. */
export function car(K, x, z, turn, o = {}) {
  const r = rng((o.seed ?? 1) * 7 + 3), type = SPEC[o.type] || o.type === 'truck' ? o.type : 'sedan', state = o.state ?? 'ok', burnt = state === 'burnt';
  if (type === 'truck') return lorry(K, x, z, turn, o, r);
  const S = { ...SPEC[type] }; S.x0 = -S.L / 2; S.x1 = S.L / 2;
  if (type === 'van' && r() < 0.5) S.cab = { ...S.cab, bays: [S.cab.bays[0]], fill: [[-2.1, 1.2]] };
  const dirt = 0.72 + r() * 0.28, col = burnt ? BURNT : (o.col ?? pick(r, PAINT[type])).map((v) => v * dirt), lift = state === 'blocks' ? 0.1 : burnt ? -S.R * 0.33 : state === 'flat' ? -0.07 : 0;
  const m = (n) => (burnt ? 'rust' : n), cc = (cl) => (burnt ? BURNT.map((v) => v * (0.6 + r() * 0.7)) : cl), hw = S.W / 2;
  K.push(x, lift, z, turn);
  const c = { K, S, r, col, burnt, hw, x0: S.x0, x1: S.x1, m, cc, type, B: (n, bx, by, bz, w, h, d, cl = [1, 1, 1]) => K.box(m(n), bx, by, bz, w, h, d, { col: cc(cl), no: '', s: n === 'grille' ? 0.3 : 2 }) };
  c.seam = (sx) => { const yb = at(S.under, sx) + 0.06, yw = S.waist, yt = at(S.deck, sx) - 0.05, w = hw * at(S.wid, sx), tum = S.tumble ?? 0.03;
    for (const s of [-1, 1]) { K.box(m('trim'), sx, yb, s * (w + 0.002), 0.012, yw - yb, 0.006, { col: cc(SEAM), no: '' }); const P = [[sx - 0.006, yw, s * (w + 0.004)], [sx + 0.006, yw, s * (w + 0.004)], [sx + 0.006, yt, s * (w - tum + 0.004)], [sx - 0.006, yt, s * (w - tum + 0.004)]]; K.quad(m('trim'), ...P, [0, 0, 1, 1], cc(SEAM)); K.quad(m('trim'), P[1], P[0], P[3], P[2], [0, 0, 1, 1], cc(SEAM)); } };
  body(K, S, m('carpaint'), col);
  const tubW = (S.track - S.tw / 2 - 0.03) * 2, tubTop = Math.min(S.R + S.arch + 0.05, at(S.deck, 0) - 0.06); K.box(m('trim'), 0, at(S.under, 0) + 0.01, 0, S.L - 0.36, tubTop - at(S.under, 0), tubW, { col: cc([0.04, 0.04, 0.045]), no: '' });
  cabin(c);
  for (const ax of S.axles) for (const s of [-1, 1]) {
    if (state === 'blocks') { K.box('brickRed', ax + (r() - 0.5) * 0.1, -lift, s * (S.track - 0.14), 0.3, at(S.under, 0) + lift, 0.24, { s: 1 }); K.tube('rust', [ax, S.R, s * (S.track - 0.05)], [ax, S.R, s * (S.track + 0.04)], 0.12, 0.12, 10, { caps: true, col: [0.3, 0.24, 0.2] }); }
    else wheel(K, ax, s * S.track, S.R, S.tw, { rim: S.rim, bare: burnt, m });
  }
  DETAIL[type](c);
  K.pop();
}

/** The lorry of the depots: a bonnet between wide wings, a rounded cab, a wooden bed with a hoop behind the cab. */
function lorry(K, x, z, turn, o, r) {
  const state = o.state ?? 'ok', burnt = state === 'burnt', dirt = 0.72 + r() * 0.28, col = burnt ? BURNT : (o.col ?? pick(r, PAINT.truck)).map((v) => v * dirt), R = 0.5, tw = 0.26;
  const m = (n) => (burnt ? 'rust' : n), cc = (cl) => (burnt ? BURNT.map((v) => v * (0.6 + r() * 0.7)) : cl), paint = m('carpaint'), lift = burnt ? -R * 0.33 : state === 'flat' ? -0.09 : 0;
  const B = (n, bx, by, bz, w, h, d, cl = [1, 1, 1]) => K.box(m(n), bx, by, bz, w, h, d, { col: cc(cl), no: '', s: n === 'grille' ? 0.36 : 2 });
  K.push(x, lift, z, turn);
  const S = { W: 2.3, x0: 0.5, x1: 1.8, waist: 1.3, tumble: 0.02, crown: 0, deck: [[0.5, 1.72], [0.54, 1.8], [1.8, 1.8]], under: [[0.5, 0.95], [1.8, 0.95]], wid: [[0.5, 0.96], [0.6, 1], [1.8, 1]],
    cab: { belt: 1.8, roof: 2.4, d: 0.52, c: 0.62, b: 1.48, a: 1.8, tum: 0.1, bays: [[0.74, 1.62]], posts: [], pa: 0.08, pc: 0.1, rear: { t0: 0.3, t1: 0.8, fs: 0.5 }, front: { bow: 0.12 }, crown: 0.09, bench: false } };
  const c = { K, S, r, col, burnt, hw: S.W / 2, x0: S.x0, x1: S.x1, m, cc, type: 'truck', B };
  body(K, S, paint, col); cabin(c);
  // bonnet and wings
  const FA = 2.32, RA = -1.6, arch = 0.6, xs = [1.72, 1.9, 2.1, 2.5, 2.9, 3.1, 3.2, 3.26]; for (let i = 0; i <= 8; i++) xs.push(FA - arch * Math.cos((i / 8) * Math.PI)); xs.sort((u, v) => u - v);
  const rows = xs.map((sx) => {
    const u = clamp((sx - 1.72) / 1.5, 0, 1), nose = clamp((sx - 3.1) / 0.16, 0, 1), fw = 1.2 * (1 - 0.05 * u * u * u) - nose * 0.05, dx = Math.abs(sx - FA), fb = Math.max(0.95, dx < arch ? R + Math.sqrt(arch * arch - dx * dx) : 0);
    const fy = Math.max(1.38 - 0.07 * u - nose * 0.06, fb + 0.2), bw = lerp(0.74, 0.6, u), by = lerp(1.84, 1.68, u) - nose * nose * 0.1;
    const half = [[fw - 0.04, fb], [fw, fb + 0.06], [fw, fy - 0.1], [fw - 0.05, fy - 0.02], [fw - 0.14, fy], [bw + 0.1, fy - 0.01], [bw + 0.02, fy + 0.06], [bw, by - 0.12], [bw - 0.08, by - 0.02], [bw * 0.5, by + 0.02], [0, by + 0.03]];
    return [...half.map(([pz, py]) => [sx, py, -pz]), ...half.slice(0, -1).reverse().map(([pz, py]) => [sx, py, pz])];
  });
  K.skin(paint, rows, { col, uv: PUV });
  { const row = rows[rows.length - 1], cp = [row[0][0], 1.3, 0], nn = [1, 0, 0]; for (let k = 0; k < row.length; k++) { const P = [cp, row[k], row[(k + 1) % row.length], row[(k + 1) % row.length]]; K.quadN(paint, P, [nn, nn, nn, nn], P.flatMap((v) => [v[2] * 0.4, v[1] / 1.6]), col); } }
  const white = col[2] > col[0] * 1.15 ? [0.8, 0.8, 0.76] : col.map((v) => v * 1.12);
  B('grille', 3.265, 1.02, 0, 0.02, 0.44, 1.36, white.map((v) => v * 0.8)); for (const zz of [-0.7, -0.35, 0, 0.35, 0.7]) B('carpaint', 3.27, 1.0, zz, 0.024, 0.48, 0.05, white); for (const yy of [0.99, 1.22, 1.46]) B('carpaint', 3.27, yy, 0, 0.024, 0.035, 1.45, white);
  for (const s of [-1, 1]) {
    can(K, m('chrome'), 3.24, 3.29, 1.14, s * 0.94, 0.125, 0.11, cc(STEEL), 14, { mat: m('lens'), col: cc(r() < 0.15 ? [0.1, 0.1, 0.1] : LAMP) }); can(K, m('lens'), 3.24, 3.285, 1.36, s * 0.94, 0.05, 0.045, cc(AMBER), 10, { col: cc(AMBER) });
    B('carpaint', 1.15, 0.86, s * 1.07, 1.3, 0.07, 0.3, col.map((v) => v * 0.8)); K.tube(m('trim'), [1.76, 1.9, s * 1.12], [1.8, 2.1, s * 1.42], 0.014, 0.014, 4, { col: cc(BLACK) }); B('trim', 1.8, 1.98, s * 1.45, 0.03, 0.3, 0.16, BLACK);
    B('trim', 0.62, 1.0, s * 1.152, 0.012, 0.78, 0.006, SEAM); B('trim', 1.7, 1.0, s * 1.152, 0.012, 0.78, 0.006, SEAM); B('chrome', 0.76, 1.66, s * 1.15, 0.1, 0.03, 0.02, STEEL);
    B('trim', 0, 0.72, s * 0.42, 6.3, 0.2, 0.09, [0.1, 0.1, 0.1]);
    if (!burnt) B('trim', -2.3, 0.42, s * 0.92, 0.03, 0.62, 0.62, [0.06, 0.06, 0.06]);
    B('lens', -3.3, 0.95, s * 0.95, 0.04, 0.1, 0.2, RED);
    wheel(K, FA, s * 0.98, R, tw, { rim: 'truck', bare: burnt, col: col.map((v) => v * 0.7), hub: 0.13 }); wheel(K, RA, s * 1.06, R, tw, { rim: 'truck', bare: burnt, col: col.map((v) => v * 0.6), hub: 0.03 }); wheel(K, RA, s * 0.77, R, tw, { rim: 'truck', bare: burnt, col: col.map((v) => v * 0.5), hub: 0.02 });
  }
  if (!burnt) for (const zz of [-0.3, 0, 0.3]) B('lens', 1.4, 2.46 - Math.abs(zz) * 0.05, zz, 0.07, 0.05, 0.05, AMBER);
  B('trim', 3.36, 0.72, 0, 0.1, 0.2, 2.44, [0.14, 0.14, 0.14]); for (const s of [-1, 1]) K.tube(m('trim'), [3.4, 0.86, s * 0.5], [3.5, 0.92, s * 0.5], 0.03, 0.02, 5, { col: cc([0.12, 0.12, 0.12]) });
  B('trim', 0.3, 0.6, 0, 1.0, 0.5, 0.7, [0.07, 0.07, 0.07]); B('trim', 2.3, 0.62, 0, 0.9, 0.5, 0.7, [0.07, 0.07, 0.07]);
  if (!burnt && r() < 0.8) K.quad('plate', [3.415, 0.74, 0.26], [3.415, 0.74, -0.26], [3.415, 0.85, -0.26], [3.415, 0.85, 0.26], [0, 0, 1, 1], [1, 1, 1]);
  // tank, box, spare wheel
  can(K, paint, -0.75, 0.3, 0.72, -0.95, 0.27, 0.27, col.map((v) => v * 0.75), 12, { col: col.map((v) => v * 0.7) }); B('trim', -0.5, 0.56, 0.95, 0.7, 0.4, 0.4, [0.12, 0.12, 0.12]);
  if (!burnt) { K.tube('tyre', [0.25, 0.88, 0.62], [0.25, 1.14, 0.62], R, R, 14, { caps: true }); }
  // the bed
  const wood = burnt ? 'rust' : 'wood', green = burnt ? BURNT : col.map((v, i) => (v * 0.5 + [0.5, 0.52, 0.46][i] * 0.5) * 2.4), bx = -1.45, bl = 3.7;
  K.box(wood, bx, 1.17, 0, bl, 0.08, 2.36, { col: cc([0.62, 0.6, 0.55]), no: '', s: 1.5 }); for (let i = 0; i < 6; i++) B('trim', bx - bl / 2 + 0.2 + i * 0.66, 1.07, 0, 0.08, 0.1, 2.3, [0.12, 0.12, 0.12]); for (const s of [-1, 1]) K.box(wood, bx, 0.93, s * 0.42, bl, 0.14, 0.1, { col: cc([0.4, 0.38, 0.33]), no: '', s: 1.5 });
  const board = (px, pz, len, along, h0, n) => { for (let i = 0; i < n; i++) { const tone = green.map((v) => v * (0.82 + r() * 0.3)), miss = !burnt && r() < 0.04; if (!miss) K.box(wood, px, h0 + i * 0.2, pz, along ? len : 0.05, 0.19, along ? 0.05 : len, { col: tone, no: '', s: 1.2 }); } };
  for (const s of [-1, 1]) { board(bx, s * 1.18, bl, true, 1.25, 3); for (let i = 0; i < 5; i++) B('trim', bx - bl / 2 + 0.25 + i * 0.8, 1.2, s * 1.212, 0.06, 0.68, 0.012, [0.13, 0.14, 0.12]); }
  board(bx - bl / 2 + 0.025, 0, 2.36, false, 1.25, 3); board(bx + bl / 2 - 0.025, 0, 2.36, false, 1.25, 4);
  for (const s of [-1, 1]) { K.tube('rust', [0.42, 1.25, s * 1.12], [0.42, 2.62, s * 1.12], 0.028, 0.028, 5); K.tube('rust', [0.42, 2.62, s * 1.12], [0.42, 2.78, s * 0.92], 0.028, 0.028, 5); } K.tube('rust', [0.42, 2.78, -0.92], [0.42, 2.78, 0.92], 0.028, 0.028, 5);
  K.pop();
}
