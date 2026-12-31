// ost/trees.js - late autumn in the style probe "Ost": bare poplars along the avenue, birches and lindens in the yards, saplings where nobody mows any more,
// dry weeds along every wall. A tree is a few tapering tubes and many cards of fine twigs at the ends; the last leaves hang on the birches.
import * as THREE from 'three';
import { rng, pick } from './kit.js';
import { RIVER, BRIDGES, riverX, inRiver, MASTS } from './plan.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
function card(draw, n = 512) { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); draw(x, n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const twigs = (leaves, seed, tone = [150, 40, 118, 30, 44, 20], size = 1) => card((c, n) => {
  const r = rng(seed); c.lineCap = 'round';
  const grow = (x, y, a, len, w, d) => { const x1 = x + Math.cos(a) * len, y1 = y + Math.sin(a) * len; c.strokeStyle = `rgb(${92 + r() * 26},${78 + r() * 18},${66 + r() * 14})`; c.lineWidth = Math.max(1.05, w); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + x1) / 2 + (r() - 0.5) * len * 0.45, (y + y1) / 2 + (r() - 0.5) * len * 0.3, x1, y1); c.stroke();
    if (leaves && d < 3 && r() < leaves) { c.fillStyle = `rgb(${tone[0] + r() * tone[1]},${tone[2] + r() * tone[3]},${tone[4] + r() * tone[5]})`; c.beginPath(); c.ellipse(x1 + (r() - 0.5) * 20, y1 + (r() - 0.5) * 20, 4.5 * size, 3 * size, r() * 3, 0, 7); c.fill(); }
    if (d > 0) { const k = d > 1 ? 2 + (r() < 0.6 ? 1 : 0) : 3 + Math.floor(r() * 2); for (let i = 0; i < k; i++) grow(x + (x1 - x) * (0.25 + r() * 0.75), y + (y1 - y) * (0.25 + r() * 0.75), Math.min(-0.35, Math.max(-Math.PI + 0.35, a + (r() - 0.5) * 1.1 + (a < -Math.PI / 2 ? -0.12 : 0.12))), len * (d > 1 ? 0.5 + r() * 0.22 : 0.34 + r() * 0.2), w * 0.62, d - 1); } };
  grow(n / 2, n - 2, -Math.PI / 2, n * 0.36, 4.2, 5); grow(n / 2, n - 2, -Math.PI / 2 - 0.55, n * 0.3, 3.2, 5); grow(n / 2, n - 2, -Math.PI / 2 + 0.55, n * 0.3, 3.2, 5);
});
// The wind (Bene 30.12.2026: trees, twigs and leaves move a little): one clock for all of them. A trunk leans with the square of its height and swings in gusts that travel over the quarter,
// twigs and the last leaves flutter on top. Only the picture: the vertices are in metres with the ground at 0, so the height of a point is its y.
const WIND = { value: 0 };
export const windTick = (t) => { WIND.value = t; };
function sway(mat, flutter) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uWindT = WIND;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWindT;').replace('#include <begin_vertex>', `#include <begin_vertex>
{ float wy = max(position.y, 0.), gust = sin(uWindT * .9 + position.x * .045 + position.z * .03) * .6 + sin(uWindT * 1.7 + position.x * .11 - position.z * .08) * .4;
  transformed.xz += vec2(.9, -.42) * wy * wy * .00055 * (.3 + gust);
  float fl = ${flutter.toFixed(3)} * smoothstep(1.5, 6., wy); transformed.xz += fl * vec2(sin(uWindT * 4.3 + position.x * 2.1 + position.y * 1.3), sin(uWindT * 3.7 + position.z * 1.9 + position.y * 1.7)); transformed.y += fl * .5 * sin(uWindT * 5.1 + position.x * 1.7 + position.z * 2.3); }`);
  };
  mat.customProgramCacheKey = () => 'ostwind' + flutter;
}
export function materials(mats) {
  const bark = card((c, n) => { const r = rng(2); c.fillStyle = '#4a4138'; c.fillRect(0, 0, n, n); for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '20,17,14' : '110,100,86'},${0.15 + r() * 0.3})`; c.fillRect(r() * n, r() * n, 2 + r() * 5, 10 + r() * 50); } }), birch = card((c, n) => { const r = rng(3); c.fillStyle = '#c9c6ba'; c.fillRect(0, 0, n, n); for (let i = 0; i < 130; i++) { c.fillStyle = `rgba(22,20,18,${0.5 + r() * 0.5})`; const w = 6 + r() * 40; c.beginPath(); c.ellipse(r() * n, r() * n, w, 1.5 + r() * 4, 0, 0, 7); c.fill(); } for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(120,116,100,${0.1 + r() * 0.2})`; c.fillRect(r() * n, r() * n, 20 + r() * 60, 3 + r() * 14); } });
  for (const t of [bark, birch]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  mats.bark = new THREE.MeshStandardMaterial({ map: bark, vertexColors: true, roughness: 1 }); mats.birch = new THREE.MeshStandardMaterial({ map: birch, vertexColors: true, roughness: 0.9 });
  const cardMat = (map) => new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 1, alphaTest: 0.1, side: THREE.DoubleSide, alphaToCoverage: true });
  mats.twig = cardMat(twigs(0, 11)); mats.twigLeaf = cardMat(twigs(0.12, 12)); mats.twigGold = cardMat(twigs(0.5, 13, [214, 34, 158, 34, 26, 30], 1.5)); mats.twigRust = cardMat(twigs(0.4, 14, [178, 40, 84, 40, 26, 22], 1.4)); // Bene 30.12.2026, autumn colour: the birches keep their last gold, some lindens their rust
  for (const k of ['twig', 'twigLeaf', 'twigGold', 'twigRust']) mats[k].userData.noShadow = true;
  sway(mats.bark, 0); sway(mats.birch, 0); sway(mats.twig, 0.035); sway(mats.twigLeaf, 0.05); sway(mats.twigGold, 0.05); sway(mats.twigRust, 0.05);
  mats.tuft = cardMat(card((c, n) => { const r = rng(8); c.lineCap = 'round'; for (let i = 0; i < 70; i++) { const x = n * (0.1 + r() * 0.8), h = n * (0.3 + r() * 0.65), lean = (r() - 0.5) * n * 0.5; c.strokeStyle = `rgb(${120 + r() * 70},${100 + r() * 55},${52 + r() * 30})`; c.lineWidth = 2.2 + r() * 2; c.beginPath(); c.moveTo(x, n); c.quadraticCurveTo(x, n - h * 0.6, x + lean, n - h); c.stroke(); if (r() < 0.25) { c.fillStyle = 'rgb(96,74,48)'; c.beginPath(); c.ellipse(x + lean, n - h, 3, 7, 0, 0, 7); c.fill(); } } }));
}
function twigCard(K, mat, p, dir, size, r, col) {
  const d = dir.clone().normalize(), ref = Math.abs(d.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0), a = V(0, 0, 0).crossVectors(d, ref).normalize(), b = V(0, 0, 0).crossVectors(d, a), rot = r() * Math.PI;
  for (const k of [0]) { const s = a.clone().multiplyScalar(Math.cos(rot + k * 1.57)).addScaledVector(b, Math.sin(rot + k * 1.57)).multiplyScalar(size * 0.5), q = p.clone().addScaledVector(d, size); K.quad(mat, [p.x - s.x, p.y - s.y, p.z - s.z], [p.x + s.x, p.y + s.y, p.z + s.z], [q.x + s.x, q.y + s.y, q.z + s.z], [q.x - s.x, q.y - s.y, q.z - s.z], [0, 1, 1, 1, 1, 0, 0, 0], col); }
}
const KIND = {
  poplar: { h: [17, 25], r: 0.3, bark: 'bark', up: 0.9, spread: 0.3, droop: 0, len: 0.2, twig: 'twig', size: [3, 4.6], first: 0.16 },
  birch: { h: [12, 18], r: 0.17, bark: 'birch', up: 0.4, spread: 0.85, droop: 0.5, len: 0.34, twig: 'twigGold', size: [3.2, 5], first: 0.36 },
  linden: { h: [9, 14], r: 0.3, bark: 'bark', up: 0.42, spread: 1.0, droop: 0.05, len: 0.5, twig: 'twig', size: [3.2, 5], first: 0.26 },
  sapling: { h: [3, 6], r: 0.05, bark: 'bark', up: 0.6, spread: 0.6, droop: 0, len: 0.4, twig: 'twigLeaf', size: [1.2, 2.2], first: 0.3 },
};
/** One tree. kind: poplar | birch | linden | sapling | dead. */
export function tree(K, x, z, kind, seed) {
  const r = rng(seed), dead = kind === 'dead', k0 = KIND[dead ? 'linden' : kind], k = kind === 'linden' && seed % 3 === 0 ? { ...k0, twig: 'twigRust' } : kind === 'birch' && seed % 4 === 0 ? { ...k0, twig: 'twigLeaf' } : k0, h = k.h[0] + r() * (k.h[1] - k.h[0]), tone = 0.75 + r() * 0.4, col = [tone, tone, tone], tcol = kind === 'birch' ? [0.9 + r() * 0.25, 0.85 + r() * 0.2, 0.75] : [0.8 + r() * 0.3, 0.78 + r() * 0.25, 0.74 + r() * 0.2];
  const perp = (d) => { const p = V(r() - 0.5, r() - 0.5, r() - 0.5); return p.addScaledVector(d, -p.dot(d)).normalize(); };
  // a branch and all that grows from it stay on their side of the trunk: nothing turns back inwards
  const keep = (v, out, min) => { if (!out) return v; const t = v.x * out.x + v.z * out.z; if (t < min) { v.x += out.x * (min - t); v.z += out.z * (min - t); v.normalize(); } return v; };
  const limb = (p, d, len, rad, depth, out) => {
    const segs = depth === 0 ? 6 : depth === 1 ? 3 : 2; let q = p.clone(), dir = d.clone(), rr = rad;
    for (let i = 0; i < segs; i++) {
      const n = q.clone().addScaledVector(dir, len / segs), r1 = rad * (1 - ((i + 1) / segs) * (depth === 0 ? 0.8 : 0.7));
      K.tube(depth === 0 || rr > 0.07 ? k.bark : 'bark', [q.x, q.y, q.z], [n.x, n.y, n.z], rr, r1, depth === 0 ? 7 : depth === 1 ? 4 : 3, { s: 1.6, col: depth === 0 ? col : col.map((v) => v * 0.8) });
      const t = (i + 1) / segs;
      if (depth < 2 && (depth > 0 || t > k.first)) { const kids = depth === 0 ? (kind === 'poplar' ? 3 : 2) + (r() < 0.5 ? 1 : 0) : 2; for (let j = 0; j < kids; j++) { if (dead && r() < 0.5) continue; const nd = dir.clone().multiplyScalar(k.up).addScaledVector(perp(dir), k.spread).add(V(0, depth ? -k.droop : 0.1, 0)).normalize(), side = out ?? (Math.hypot(nd.x, nd.z) > 0.05 ? V(nd.x, 0, nd.z).normalize() : V(1, 0, 0)); keep(nd, out, 0.3); limb(q.clone().lerp(n, r()), nd, len * k.len * (depth ? 0.8 : 1.15 - t * 0.5) * (0.7 + r() * 0.6), Math.max(0.025, r1 * 0.5), depth + 1, side); } }
      if (!dead && depth === 2 && i === 0 && r() < 0.5) { const nd = keep(dir.clone().addScaledVector(perp(dir), 0.7).add(V(0, -k.droop * 1.4, 0)).normalize(), out, 0.35); twigCard(K, k.twig, q.clone().lerp(n, r()), nd, k.size[0] + r() * (k.size[1] - k.size[0]), r, tcol); }
      q = n; rr = r1; dir.addScaledVector(perp(dir), depth === 0 ? 0.05 : 0.22).add(V(0, depth ? -k.droop * 0.25 : 0, 0)).normalize(); keep(dir, out, 0.15);
    }
    if (!dead && depth > 0) twigCard(K, k.twig, q, dir, k.size[1], r, tcol);
  };
  limb(V(x, 0, z), V((r() - 0.5) * 0.08, 1, (r() - 0.5) * 0.08).normalize(), dead ? h * 0.6 : h, k.r * (0.8 + r() * 0.5), 0);
}
export function bush(K, x, z, seed, s = 1) { const r = rng(seed), n = 5 + Math.floor(r() * 5); for (let i = 0; i < n; i++) twigCard(K, r() < 0.5 ? 'twig' : 'twigLeaf', V(x + (r() - 0.5) * 1.6 * s, 0, z + (r() - 0.5) * 1.6 * s), V((r() - 0.5) * 0.9, 1, (r() - 0.5) * 0.9), (1.4 + r() * 1.8) * s, r, [0.85 + r() * 0.3, 0.8 + r() * 0.2, 0.7]); }
const tuft = (K, x, z, r, s) => { const a = r() * 3.14, w = (0.5 + r() * 0.7) * s, h = (0.35 + r() * 0.7) * s, t = 0.6 + r() * 0.5, col = [t, t * (0.9 + r() * 0.1), t * 0.8]; for (const k of [0, 1.57]) { const dx = Math.cos(a + k) * w, dz = Math.sin(a + k) * w; K.quad('tuft', [x - dx, 0, z - dz], [x + dx, 0, z + dz], [x + dx, h * 2, z + dz], [x - dx, h * 2, z - dz], [0, 1, 1, 1, 1, 0, 0, 0], col); } };

/** Reeds and rushes at the foot of an earth bank. */
const reed = (K, x, y, z, r) => { const a = r() * 3.14, w = 0.5 + r() * 0.6, h = 1.1 + r() * 1.1, t = 0.6 + r() * 0.4, col = [t, t * 0.92, t * 0.68]; for (const k of [0, 1.57]) { const dx = Math.cos(a + k) * w, dz = Math.sin(a + k) * w; K.quad('tuft', [x - dx, y, z - dz], [x + dx, y, z + dz], [x + dx, y + h, z + dz], [x - dx, y + h, z - dz], [0, 1, 1, 1, 1, 0, 0, 0], col); } };

export const plant = (o) => { const it = plantSteps(o); while (!it.next().done); };
/** The same as steps (district.js districtSteps). The trees themselves are set at the end, a few a step: they are most of the work. */
export function* plantSteps({ G, K, B, r }) {
  const jobs = [], at = yield* G.readerSteps(), inHouse = (x, z, m) => B.some((b) => { const c = Math.cos(b.turn), s = Math.sin(b.turn), rects = b.parts ? b.parts.map(([px, pz, pw, pd]) => [b.x + px * c + pz * s, b.z - px * s + pz * c, pw, pd]) : [[b.x, b.z, b.w, b.d]]; return rects.some(([bx, bz, bw, bd]) => { const dx = x - bx, dz = z - bz, lx = dx * c - dz * s, lz = dx * s + dz * c; return Math.abs(lx) < bw / 2 + m && Math.abs(lz) < bd / 2 + m; }); });
  const free = (x, z, m = 3.5) => { if (inRiver(x, z, 1.5, true) || MASTS.some(([u, v]) => Math.hypot(x - u, z - v) < 12)) return false; const g = at(x, z); return g[0] < 0.25 && g[1] < 0.35 && g[3] < 0.5 && !inHouse(x, z, m); }, low = G.heightAt;
  /** Everything of fn stands as low as the ground sags there. */
  const on = (x, z, fn) => { const y = low(x, z); if (y > -0.02) return fn(); K.push(0, y, 0, 0); fn(); K.pop(); };
  let n = 0; const put = (x, z, kind) => { const id = 1000 + n++; jobs.push(() => on(x, z, () => tree(K, x, z, kind, id))); G.blob('leaves', x, z, kind === 'poplar' ? 4.5 : 7, 0.95); };
  // the avenue's poplars, a few gone; lindens along the promenades and the drive of the hospital
  yield; for (let x = -420; x < 424; x += 11.5) { if (Math.abs(x) < 52 || MASTS.some(([u]) => Math.abs(x - u) < 16)) { r(); continue; } /* open round the radio masts */ if (r() > 0.2) put(x + (r() - 0.5), 121.4, r() < 0.06 ? 'dead' : 'poplar'); if (r() > 0.3 && Math.abs(x + 89) > 9) put(x + 5 + (r() - 0.5), 138.7, 'poplar'); }
  yield; for (const sx of [-251, 219]) for (let z = -330; z < 330; z += 13) if (r() > 0.35 && free(sx + 6.5, z)) put(sx + 6.5, z, r() < 0.7 ? 'linden' : 'poplar');
  yield; for (const s of [-1, 1]) for (let z = -226; z < 316; z += 15) { const x = riverX(z) + s * (RIVER.bank + 6.6); if (r() > 0.25 && free(x, z, 3)) put(x, z, r() < 0.8 ? 'linden' : 'birch'); }
  yield; for (let z = 150; z < 226; z += 10) for (const x of [-99.6, -86.2]) if (r() > 0.15 && free(x, z, 2)) put(x, z, 'linden');
  yield; for (let i = 0; i < 26; i++) { const x = -84 + r() * 38, z = 152 + r() * 72; if (free(x, z, 3)) put(x, z, pick(r, ['birch', 'linden', 'birch'])); }
  // yards: birches in groups, lindens alone
  yield; for (let i = 0; i < 105; i++) { const x = -246 + r() * 458, z = -145 + r() * 255; if (!free(x, z, 5)) continue; if (r() < 0.5) { const k = 2 + Math.floor(r() * 4); for (let j = 0; j < k; j++) { const bx = x + (r() - 0.5) * 12, bz = z + (r() - 0.5) * 12; if (free(bx, bz, 4)) put(bx, bz, 'birch'); } } else put(x, z, r() < 0.12 ? 'dead' : 'linden'); }
  yield; for (let i = 0; i < 125; i++) { const x = -418 + r() * 836, z = -400 + r() * 800; if (x > -251 && x < 219 && z > -150 && z < 112) continue; if (free(x, z, 5)) put(x, z, pick(r, ['birch', 'linden', 'poplar', 'birch'])); }
  // what grew since: saplings and scrub on gravel, at walls, along fences
  yield; for (let i = 0; i < 420; i++) { const x = -330 + r() * 640, z = -312 + r() * 636, g = at(x, z); if (inRiver(x, z, 1, true) || g[0] > 0.3 || g[1] > 0.5 || inHouse(x, z, 0.6)) continue; const near = inHouse(x, z, 3.5); if (near || g[3] > 0.4 || r() < 0.3) on(x, z, () => { if (r() < 0.35) tree(K, x, z, 'sapling', 3000 + i); else bush(K, x, z, 4000 + i, 0.7 + r() * 0.8); }); }
  yield; for (let i = 0; i < 9000; i++) { const x = -345 + r() * 665, z = -318 + r() * 648, g = at(x, z); if (inRiver(x, z, 0.8, true) || g[0] > 0.7 || g[1] > 0.75 || inHouse(x, z, 0.2)) continue; const edge = (g[0] > 0.1 && g[0] < 0.7) || (g[1] > 0.1 && g[1] < 0.75) || inHouse(x, z, 1.6); if (edge || r() < 0.3) on(x, z, () => tuft(K, x, z, r, edge ? 1.1 : 0.8)); }
  // the earth banks beyond the town: reeds in the water's edge, willows over it
  yield; for (const [a, b] of [[-420, -238], [324, 420]]) for (let i = 0, k = Math.round((b - a) * 1.7); i < k; i++) { const z = a + r() * (b - a), s = r() < 0.5 ? -1 : 1, d = RIVER.water - 2 + r() * 3.6; reed(K, riverX(z) + s * d, RIVER.y - 0.15 + Math.max(0, d - RIVER.water) * 0.6, z, r); if (r() < 0.045 && free(riverX(z) + s * (RIVER.bank + 4), z, 3)) put(riverX(z) + s * (RIVER.bank + 4), z, 'linden'); }
  yield; for (let i = 0; i < 90; i++) { const z = -230 + r() * 545, s = r() < 0.5 ? -1 : 1, d = RIVER.water + 1.6 + r() * 5; if (!BRIDGES.some((b) => Math.abs(z - b.z) < b.hw + 2)) { const y = RIVER.y - 0.35 + ((d - RIVER.water - 1.2) / 5.7) * 4.25; K.push(0, y, 0, 0); tuft(K, riverX(z) + s * d, z, r, 0.8); K.pop(); } } // weeds in the joints of the slabs
  for (const [i, j] of jobs.entries()) { j(); if (i % 3 === 2) yield; }
}
