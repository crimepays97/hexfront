// smooth-kit.js - round, smoothly shaded shapes for the scenery style "2050" (houses-2050.js, props-2050.js), drawn into a world kit (world-kit.js) in kit units.
// The world kit alone only knows flat faces. Here every corner has its own normal and its own colour: soft edges, and shading that is painted in (darker towards the ground and in hollows).
//   rbox   a block with rounded corners and a bevelled top      lathe  a turned body (poles, pots, tanks)      ball  a smooth ball or bush
//   tube   a rod between two points      slab  a thin tilted plate      dome  a geodesic glass dome: rods into the kit, panes into its glass kit
// Everything goes through k.tn (three corners with normals), so moved() can place a whole drawing anywhere.
import * as THREE from 'three';
import { makeWorldKit, rgb, shade, mixc, leafy } from './world-kit.js'; import { tuft } from './leafage.js';

/** The kit that takes the see-through panes of a drawing; map-models.js draws it as a second mesh in the glass material. */
export const glassOf = (k) => (k.glass ??= makeWorldKit(k.S));
let pane = null;
/** The glass of the greenhouses: drawn as a second mesh over the drawing. */
export const paneMat = () => (pane ??= new THREE.MeshPhongMaterial({ vertexColors: true, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide, specular: 0xffffff, shininess: 90 }));
/** The panes of all houses of a town as ONE drawing (one see-through mesh per house was the dearest thing of the picture, V725). items: { hb } with hb.userData.panes; they leave their houses until dispose().
 *  show(i, on): the panes of house i. */
export function joinPanes(items, root) {
  const list = []; let n = 0;
  items.forEach(({ hb }, i) => { for (const p of hb.userData.panes ?? []) { const a = p.geometry.attributes; if (!a.position.count) continue; list.push({ i, p, home: p.parent, at: n, a, hb }); n += a.position.count; } });
  if (!n) return null;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), of = new Map();
  for (const { i, p, home, at, a, hb } of list) { N.set(a.normal.array, at * 3); C.set(a.color.array, at * 3); for (let v = 0; v < a.position.count; v++) { P[(at + v) * 3] = a.position.getX(v) + hb.position.x; P[(at + v) * 3 + 1] = a.position.getY(v) + hb.position.y; P[(at + v) * 3 + 2] = a.position.getZ(v) + hb.position.z; } (of.get(i) ?? of.set(i, []).get(i)).push([at * 3, a.position.count * 3]); home.remove(p); }
  const g = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(P, 3), all = P.slice(), off = new Set();
  g.setAttribute('position', pos); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, paneMat()); m.renderOrder = 1; root.add(m);
  return {
    show(i, on) { if (on !== off.has(i) || !of.has(i)) return; if (on) off.delete(i); else off.add(i); for (const [at, len] of of.get(i)) { if (on) P.set(all.subarray(at, at + len), at); else P.fill(0, at, at + len); } pos.needsUpdate = true; },
    dispose() { root.remove(m); g.dispose(); for (const { p, home } of list) home.add(p); },
  };
}
/** The same kit, moved to (x, y) and turned by a. */
export function moved(k, x, y, a = 0) {
  const c = Math.cos(a), s = Math.sin(a), p = (v) => [x + v[0] * c - v[1] * s, y + v[0] * s + v[1] * c, v[2], v[3] || 0], n = (v) => [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]];
  const wrap = (kit) => ({ S: kit.S, tn: (a1, b, d, na, nb, nd, ca, cb, cd) => kit.tn(p(a1), p(b), p(d), n(na), n(nb), n(nd), ca, cb, cd) });
  const o = wrap(k); Object.defineProperty(o, 'glass', { get: () => wrap(glassOf(k)) }); return o;
}

const UP = [0, 0, 1], DOWN = [0, 0, -1];
export const q4 = (k, A, B, C, D, na, nb, nc, nd, ca, cb = ca, cc = cb, cd = ca) => { k.tn(A, B, C, na, nb, nc, ca, cb, cc); k.tn(A, C, D, na, nc, nd, ca, cc, cd); };
/** A flat face with one normal. */
export const flat = (k, A, B, C, D, n, ca, cb, cc, cd) => q4(k, A, B, C, D, n, n, n, n, ca, cb, cc, cd);

/** Rings laid over a rounded rectangle, joined to a skin. ring: [z, inset, tilt of the normal (0 = outwards, 1 = up, -1 = down), colour]. cap: colour of the lid on the last ring. */
export function loft(k, x, y, L, W, r, seg, da, rings, cap, bottom) {
  const hx = L / 2, hy = W / 2; r = Math.max(0.01, Math.min(r, hx, hy)); const co = Math.cos(da), si = Math.sin(da), out = [];
  for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= seg; i++) { const a = (a0 + i / seg) * Math.PI / 2; out.push([sx * (hx - r), sy * (hy - r), Math.cos(a), Math.sin(a)]); }
  const n = out.length, R = rings.map(([z, inset, t, c]) => { const h = Math.sqrt(Math.max(0, 1 - t * t)), col = rgb(c); return out.map(([cx, cy, nx, ny]) => { const q = Math.max(0.01, r - inset), e = Math.max(0, inset - r), u = cx - Math.sign(cx || 0) * e + nx * q, v = cy - Math.sign(cy || 0) * e + ny * q; return { p: [x + u * co - v * si, y + u * si + v * co, z], n: [(nx * co - ny * si) * h, (nx * si + ny * co) * h, t], c: col }; }); });
  for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < n; i++) { const e = (i + 1) % n, A = R[j][i], B = R[j][e], C = R[j + 1][e], D = R[j + 1][i]; q4(k, A.p, B.p, C.p, D.p, A.n, B.n, C.n, D.n, A.c, B.c, C.c, D.c); }
  const lid = (ring, nn, c) => { const m = [x, y, ring[0].p[2]]; c = rgb(c); if (n <= 8) { for (let i = 1; i < n - 1; i++) k.tn(ring[0].p, ring[i].p, ring[i + 1].p, nn, nn, nn, c, c, c); } else for (let i = 0; i < n; i++) k.tn(m, ring[i].p, ring[(i + 1) % n].p, nn, nn, nn, c, c, c); };
  if (cap) lid(R[R.length - 1], UP, cap); if (bottom) lid(R[0], DOWN, bottom);
}
/** A block with rounded corners standing on z. o: r corner, b bevel of the top edge, seg pieces of a corner, c0 colour at the foot, top colour of the lid, da turn, open: draw the underside. */
export function rbox(k, x, y, z, L, W, h, c, o = {}) {
  const r = o.r ?? 2, b = Math.min(o.b ?? Math.min(1.2, r), h * 0.45, r), c0 = o.c0 ?? shade(c, 0.86), hi = shade(c, 1.05), rings = [[z, 0, 0, c0]];
  if (h > 24) rings.push([z + Math.min(26, h * 0.4), 0, 0, c]);
  rings.push([z + h - b, 0, 0, c]); if (b > 0.7) rings.push([z + h - b * 0.3, b * 0.3, 0.7, hi]); rings.push([z + h, b, 1, hi]);
  loft(k, x, y, L, W, r, o.seg ?? 2, o.da ?? 0, rings, o.top ?? c, o.open ? c0 : null);
}
/** A roof tray: the wall goes up into a rounded rim and down again on the inside to the deck. */
export function tray(k, x, y, z, L, W, rim, r, seg, c, deck) {
  const t = 3.4; loft(k, x, y, L, W, r, seg, 0, [[z, 0, 0, c], [z + rim - 1.2, 0, 0, c], [z + rim, 1.2, 1, shade(c, 1.05)], [z + rim, t - 0.8, 1, shade(c, 1.05)], [z + rim - 0.8, t, -0.2, shade(c, 0.9)], [z + 1.5, t, 0, shade(c, 0.66)]], deck);
}
/** A turned body: prof = [[radius, height, colour?], ...] from the foot up. Edges sharper than about 50 degrees stay sharp. */
export function lathe(k, x, y, z, prof, c, seg = 10, o = {}) {
  const N = []; for (let j = 0; j < prof.length - 1; j++) { const dr = prof[j + 1][0] - prof[j][0], dz = prof[j + 1][1] - prof[j][1], l = Math.hypot(dr, dz) || 1; N.push([dz / l, -dr / l]); }
  const at = (j, other) => { const a = N[j], b = N[other]; if (!b || a[0] * b[0] + a[1] * b[1] < 0.64) return a; const l = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; };
  const dx = o.dx || 0, dy = o.dy || 0, H = prof[prof.length - 1][1] || 1, w = o.w || 0;
  const P = (i, j) => { const a = (i / seg) * 6.28318 + (o.rot || 0), t = prof[j][1] / H; return [x + dx * t * t + Math.cos(a) * prof[j][0], y + dy * t * t + Math.sin(a) * prof[j][0], z + prof[j][1], w * t]; }, D = (i, n) => { const a = (i / seg) * 6.28318 + (o.rot || 0); return [Math.cos(a) * n[0], Math.sin(a) * n[0], n[1]]; };
  for (let j = 0; j < prof.length - 1; j++) {
    const n0 = at(j, j - 1), n1 = at(j, j + 1), c0 = rgb(prof[j][2] ?? c), c1 = rgb(prof[j + 1][2] ?? prof[j][2] ?? c);
    for (let i = 0; i < seg; i++) { const A = P(i, j), B = P(i + 1, j), C = P(i + 1, j + 1), E = P(i, j + 1), a0 = D(i, n0), b0 = D(i + 1, n0), a1 = D(i, n1), b1 = D(i + 1, n1); if (prof[j][0] > 0.01) k.tn(A, B, C, a0, b0, b1, c0, c0, c1); if (prof[j + 1][0] > 0.01) k.tn(A, C, E, a0, b1, a1, c0, c1, c1); }
  }
  const last = prof[prof.length - 1]; if (last[0] > 0.01 && o.cap !== false) { const cc = rgb(o.cap ?? last[2] ?? c), m = [x + dx, y + dy, z + last[1], w]; for (let i = 0; i < seg; i++) k.tn(m, P(i, prof.length - 1), P(i + 1, prof.length - 1), UP, UP, UP, cc, cc, cc); }
}
export const pole = (k, x, y, z, r, h, c, seg = 8, r1 = r) => lathe(k, x, y, z, [[r, 0], [r1, h]], c, seg);

const T = (1 + Math.sqrt(5)) / 2, IL = Math.hypot(1, T);
const V0 = [[-1, T, 0], [1, T, 0], [-1, -T, 0], [1, -T, 0], [0, -1, T], [0, 1, T], [0, -1, -T], [0, 1, -T], [T, 0, -1], [T, 0, 1], [-T, 0, -1], [-T, 0, 1]].map((v) => v.map((q) => q / IL));
const F0 = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]].map((f) => f.map((i) => V0[i]));
const mid = (a, b) => { const m = [a[0] + b[0], a[1] + b[1], a[2] + b[2]], l = Math.hypot(...m); return m.map((q) => q / l); };
const F1 = F0.flatMap(([a, b, c]) => { const d = mid(a, b), e = mid(b, c), f = mid(c, a); return [[a, d, f], [d, b, e], [f, e, c], [d, e, f]]; });
/** A smooth ball: half axes rx, ry, rz. fine: 80 faces instead of 20. dark: how much darker the underside is. w: how far the wind moves it. */
export function ball(k, x, y, z, rx, ry, rz, c, o = {}) {
  if (!o.plain && leafy()) return tuft(k, x, y, z, rx * 1.1, ry * 1.1, rz * 1.1, shade(c, 1), o); // leaves: leafage.js
  const lo = shade(c, 1 - (o.dark ?? 0.45)), hi = shade(c, 1.12), n = (v) => { const a = v[0] / rx, b = v[1] / ry, d = v[2] / rz, l = Math.hypot(a, b, d); return [a / l, b / l, d / l]; };
  const t = x * 1.7 + y * 2.3 + z * 0.9, c1 = Math.cos(t), s1 = Math.sin(t), c2 = Math.cos(t * 1.9), s2 = Math.sin(t * 1.9), turn = ([p, q, u]) => { const a = p * c1 - q * s1, b = p * s1 + q * c1; return [a, b * c2 - u * s2, b * s2 + u * c2]; }; // every ball lies differently: no row of equal crystals
  for (const f of o.fine ? F1 : F0) { const [a, b, d] = f.map(turn), P = (v) => [x + v[0] * rx, y + v[1] * ry, z + v[2] * rz, o.w || 0], C = (v) => mixc(lo, hi, Math.min(1, Math.max(0, v[2] * 0.55 + 0.55))); k.tn(P(a), P(b), P(d), n(a), n(b), n(d), C(a), C(b), C(d)); }
}
/** A rod from A to B. */
export function tube(k, A, B, r, c, seg = 5, r1 = r) {
  const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l = Math.hypot(...d) || 1, a = d.map((q) => q / l), h = Math.abs(a[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  let u = [a[1] * h[2] - a[2] * h[1], a[2] * h[0] - a[0] * h[2], a[0] * h[1] - a[1] * h[0]]; const ul = Math.hypot(...u); u = u.map((q) => q / ul); const v = [a[1] * u[2] - a[2] * u[1], a[2] * u[0] - a[0] * u[2], a[0] * u[1] - a[1] * u[0]]; c = rgb(c);
  const N = (i) => { const t = (i / seg) * 6.28318, s = Math.sin(t), e = Math.cos(t); return [u[0] * e + v[0] * s, u[1] * e + v[1] * s, u[2] * e + v[2] * s]; }, P = (Q, n, q) => [Q[0] + n[0] * q, Q[1] + n[1] * q, Q[2] + n[2] * q];
  for (let i = 0; i < seg; i++) { const n0 = N(i), n1 = N(i + 1); q4(k, P(A, n0, r), P(A, n1, r), P(B, n1, r1), P(B, n0, r1), n0, n1, n1, n0, c); }
}
/** A thin plate round m, half axes u and v (vectors), thickness t. c: its face, edge: its rim and underside. */
export function slab(k, m, u, v, t, c, edge = c) {
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) * (n[2] < 0 ? -1 : 1); n = n.map((q) => q / l); c = rgb(c); edge = rgb(edge);
  const P = (a, b, h) => [m[0] + u[0] * a + v[0] * b + n[0] * h, m[1] + u[1] * a + v[1] * b + n[1] * h, m[2] + u[2] * a + v[2] * b + n[2] * h], neg = (q) => q.map((e) => -e), un = (q) => { const e = Math.hypot(...q); return q.map((w) => w / e); };
  flat(k, P(-1, -1, 0), P(1, -1, 0), P(1, 1, 0), P(-1, 1, 0), n, c); if (!t) return;
  flat(k, P(-1, -1, -t), P(1, -1, -t), P(1, 1, -t), P(-1, 1, -t), neg(n), edge);
  for (const s of [-1, 1]) { flat(k, P(s, -1, -t), P(s, 1, -t), P(s, 1, 0), P(s, -1, 0), un(u.map((q) => q * s)), edge); flat(k, P(-1, s, -t), P(1, s, -t), P(1, s, 0), P(-1, s, 0), un(v.map((q) => q * s)), edge); }
}
/** A geodesic dome of glass: R half width, h height, n panes round, lv rows. */
export function dome(k, x, y, z, R, h, o = {}) {
  const n = o.n ?? 10, lv = o.lv ?? 3, c = o.c ?? '#dfe8e4', s = o.s ?? 0.9, g = glassOf(k), V = [];
  for (let j = 0; j < lv; j++) { const e = (j / lv) * Math.PI / 2; V.push(Array.from({ length: n }, (_, i) => { const a = ((i + (j % 2) / 2) / n) * 6.28318; return [x + Math.cos(a) * Math.cos(e) * R, y + Math.sin(a) * Math.cos(e) * R, z + Math.sin(e) * h]; })); }
  const top = [x, y, z + h], N = (p) => { const q = [(p[0] - x) / R, (p[1] - y) / R, (p[2] - z) / h * (R / h)], l = Math.hypot(...q) || 1; return q.map((e) => e / l); }, tint = (p) => mixc('#9fd6c8', '#f2fffb', Math.min(1, (p[2] - z) / h));
  const pane = (a, b, d) => g.tn(a, b, d, N(a), N(b), N(d), tint(a), tint(b), tint(d)), rod = (a, b, q = s) => tube(k, a, b, q, c, o.far ? 3 : 4);
  for (let j = 0; j < lv; j++) for (let i = 0; i < n; i++) {
    const a = V[j][i], b = V[j][(i + 1) % n]; if (!o.far || j === 0) rod(a, b, j ? s : s * 1.5);
    if (j === lv - 1) { rod(a, top); pane(a, b, top); continue; }
    const u = V[j + 1], p = j % 2 ? u[(i + 1) % n] : u[i], q = j % 2 ? u[i] : u[(i + n - 1) % n]; rod(a, p); if (!o.far) rod(a, q); pane(a, b, p); pane(a, p, q);
  }
}
