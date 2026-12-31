// ost/build.js - the buildings of the style probe "Ost", in metres and in the sizes of the real series: five-storey rows of the sixties (panel and brick), nine-storey
// panel slabs, a sixteen-storey tower, two-storey plaster houses of the fifties, a supermarket, a school, a boiler house with its chimney, garages, a substation.
// Each one takes its facades from tex.js (the same column list) and adds what stands out of the wall: balconies, porches, roofs and what is on them.
// build*(C, x, z, turn, options) -> { x, z, w, d, turn, h, kind }: its place, for the ground and for what is put round it.
import * as THREE from 'three';
import { rng, pick } from './kit.js';
import { facade, paneTex, clothTex, plainTex } from './tex.js';
import { PARTS } from './plan.js';

export function makeCtx(K, mats) {
  let id = 0;
  if (!mats.pane) {
    const p = paneTex();
    mats.pane = new THREE.MeshStandardMaterial({ map: p.map, roughnessMap: p.orm, metalnessMap: p.orm, roughness: 1, metalness: 1, transparent: true, vertexColors: true, envMapIntensity: 3 });
    mats.cloth = new THREE.MeshStandardMaterial({ map: clothTex(), vertexColors: true, roughness: 1 });
    mats.room = new THREE.MeshBasicMaterial({ map: plainTex('concrete', '#ffffff', { strength: 0.5 }), vertexColors: true }); mats.room.userData.noShadow = true; // what is behind a window: dim, and no sun where the wall would shade it
  }
  return { K, mats, face(spec, seed) { const f = facade(spec, seed), name = 'f' + id++; mats[name] = new THREE.MeshStandardMaterial({ map: f.tex, vertexColors: true, roughness: 0.93 }); return { name, ...f }; } };
}
const fit = (cols, len) => { const sum = cols.reduce((a, c) => a + c[1], 0); return cols.map(([k, w]) => [k, (w * len) / sum]); };
const rep = (n, cols) => Array.from({ length: n }, () => cols).flat();
const FADE = [[0.42, 0.5, 0.56], [0.6, 0.52, 0.34], [0.4, 0.5, 0.43], [0.55, 0.36, 0.3], [0.62, 0.62, 0.58], [0.36, 0.4, 0.44], [0.7, 0.68, 0.6]];
const heightOf = (c) => c.plinth + c.storeys * c.sh + c.top;

// ---- openings built in depth: the wall is cut round them, the window sits back in its reveal, there is a room behind the glass ----
const FRAME = [[0.62, 0.6, 0.55], [0.56, 0.55, 0.5], [0.66, 0.63, 0.56], [0.33, 0.24, 0.17], [0.42, 0.5, 0.55], [0.84, 0.84, 0.82]];
const WALLP = [[0.75, 0.68, 0.5], [0.55, 0.66, 0.6], [0.7, 0.62, 0.58], [0.6, 0.64, 0.72], [0.74, 0.72, 0.66], [0.62, 0.52, 0.42]];
const CLOTH = [[0.82, 0.8, 0.74], [0.78, 0.74, 0.62], [0.6, 0.66, 0.6], [0.7, 0.5, 0.36], [0.5, 0.56, 0.66], [0.72, 0.7, 0.68]];
const mul = (c, f) => [c[0] * f, c[1] * f, c[2] * f];
/** A face looking outwards (+z) at depth z. */
const lerp = (a, b, t) => a + (b - a) * t;
const F = (K, mat, x0, y0, x1, y1, z, col, uv) => K.quad(mat, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], uv ?? [x0 / 2, y0 / 2, x1 / 2, y1 / 2], col);
/** The inner faces of a recess from zf back to zb: l, r, b(ottom), t(op), k (its back). With x0 > x1 or y0 > y1 they are the outer faces of a bar instead. */
function niche(K, mat, x0, y0, x1, y1, zf, zb, col, sides = 'lrbt', uv = {}) {
  const d = zf - zb, u = (k, a, b) => uv[k] ?? [0, 0, Math.abs(a) / 2, Math.abs(b) / 2];
  if (sides.includes('l')) K.quad(mat, [x0, y0, zf], [x0, y0, zb], [x0, y1, zb], [x0, y1, zf], u('l', d, y1 - y0), col);
  if (sides.includes('r')) K.quad(mat, [x1, y0, zb], [x1, y0, zf], [x1, y1, zf], [x1, y1, zb], u('r', d, y1 - y0), col);
  if (sides.includes('b')) K.quad(mat, [x0, y0, zf], [x1, y0, zf], [x1, y0, zb], [x0, y0, zb], u('b', x1 - x0, d), col);
  if (sides.includes('t')) K.quad(mat, [x0, y1, zb], [x1, y1, zb], [x1, y1, zf], [x0, y1, zf], u('t', x1 - x0, d), col);
  if (sides.includes('k')) F(K, mat, x0, y0, x1, y1, zb, col, uv.k);
}
/** Where on the facade the reveals of an opening take their wall from: a strip beside each edge. */
const revUv = (h, W, H) => { const c = (v) => Math.min(1, Math.max(0, v)), v0 = h.y / H, v1 = (h.y + h.h) / H, u0 = h.x / W, u1 = (h.x + h.w) / W; return { l: [c((h.x - 0.3) / W), v0, c((h.x - 0.16) / W), v1], r: [c((h.x + h.w + 0.16) / W), v0, c((h.x + h.w + 0.3) / W), v1], b: [u0, c((h.y - 0.3) / H), u1, c((h.y - 0.16) / H)], t: [u0, c((h.y + h.h + 0.16) / H), u1, c((h.y + h.h + 0.3) / H)] }; };
/** The wall W x H with the openings left out. */
function cutWall(K, mat, W, H, holes) {
  const xs = [...new Set([0, W, ...holes.flatMap((h) => [h.x, h.x + h.w])].map((v) => +Math.min(W, Math.max(0, v)).toFixed(4)))].sort((a, b) => a - b);
  const q = (x0, y0, x1, y1) => { if (x1 - x0 > 1e-4 && y1 - y0 > 1e-4) K.quad(mat, [x0 - W / 2, y0, 0], [x1 - W / 2, y0, 0], [x1 - W / 2, y1, 0], [x0 - W / 2, y1, 0], [x0 / W, y0 / H, x1 / W, y1 / H]); };
  for (let i = 0; i < xs.length - 1; i++) { const a = xs[i], b = xs[i + 1], m = (a + b) / 2; let y = 0; for (const h of holes.filter((h) => h.x < m && h.x + h.w > m).sort((p, n) => p.y - n.y)) { q(a, y, b, h.y); y = Math.max(y, h.y + h.h); } q(a, y, b, H); }
}
/** A window, a balcony door or a shop pane: reveal, sill, frame and bars, glass per casement, the room behind, what hangs in it. ext: how far the room may reach to the left and right. */
function windowUnit(C, h, W, H, f, com, r, ext) {
  const { K } = C, x0 = h.x - W / 2, x1 = x0 + h.w, y0 = h.y, y1 = y0 + h.h, shop = h.kind === 'shop', door = h.kind === 'door';
  const dep = shop ? 0.1 : com.reveal ?? 0.15, zf = -dep, zg = zf - 0.05, zi = -0.42, fw = shop ? 0.06 : 0.07, dirt = 0.78 + r() * 0.3;
  const fc = mul(shop ? [0.34, 0.36, 0.37] : r() < 0.8 ? com.fcol : pick(r, FRAME), dirt), fs = mul(fc, 0.78);
  niche(K, f.name, x0, y0, x1, y1, 0, zf, [0.8, 0.8, 0.8], door || shop ? 'lrbt' : 'lrt', revUv(h, W, H));
  if (!door && !shop) K.box('paint', (x0 + x1) / 2, y0 - 0.03, (0.06 + zf) / 2, h.w + 0.06, 0.045, 0.06 - zf, { no: 'bn', col: mul([0.5, 0.51, 0.5], dirt) }); // the sheet-metal sill
  if (h.state === 'board') { // nailed shut: planks or a rusting sheet over the frame
    F(K, 'room', x0, y0, x1, y1, zf - 0.04, [0.025, 0.025, 0.025]);
    if (r() < 0.28) F(K, 'rust', x0, y0, x1, y1, zf - 0.006, mul([0.85, 0.82, 0.8], 0.7 + r() * 0.4));
    else { const n = Math.max(3, Math.round(h.h / 0.3)), tone = pick(r, [[0.62, 0.52, 0.4], [0.5, 0.45, 0.38], [0.7, 0.62, 0.5], [0.42, 0.4, 0.37]]); for (let i = 0; i < n; i++) { if (r() < 0.08) continue; F(K, 'wood', x0, y0 + (h.h * i) / n + 0.012, x1, y0 + (h.h * (i + 1)) / n - 0.012, zf - 0.004 - r() * 0.02, mul(tone, 0.7 + r() * 0.45)); } }
    return;
  }
  // the frame and its bars
  const ix0 = x0 + fw, ix1 = x1 - fw, iy0 = y0 + fw, iy1 = y1 - fw, cells = [];
  F(K, 'paint', x0, y0, ix0, y1, zf, fc); F(K, 'paint', ix1, y0, x1, y1, zf, fc); F(K, 'paint', ix0, iy1, ix1, y1, zf, fc); F(K, 'paint', ix0, y0, ix1, iy0, zf, fc);
  niche(K, 'paint', ix0, iy0, ix1, iy1, zf, zg, fs);
  const post = (x, a, b) => { F(K, 'paint', x - 0.035, a, x + 0.035, b, zf, fc); niche(K, 'paint', x + 0.035, a, x - 0.035, b, zf, zg, fs, 'lr'); };
  const rail = (y, a, b) => { F(K, 'paint', a, y - 0.03, b, y + 0.03, zf, fc); niche(K, 'paint', a, y + 0.03, b, y - 0.03, zf, zg, fs, 'bt'); };
  if (door) { const py = iy0 + 0.72; F(K, 'paint', ix0, iy0, ix1, py, zf - 0.02, mul(fc, 0.93)); rail(py, ix0, ix1); cells.push([ix0, py + 0.03, ix1, iy1]); }
  else if (shop) { const n = Math.max(1, Math.round(h.w / 1.5)); for (let i = 0; i < n; i++) { const a = ix0 + ((ix1 - ix0) * i) / n, b = ix0 + ((ix1 - ix0) * (i + 1)) / n; if (i) post(a, iy0, iy1); cells.push([a + (i ? 0.035 : 0), iy0, b - (i < n - 1 ? 0.035 : 0), iy1]); } }
  else if (h.w <= 1.05) { if (h.h > 1.1) { const ty = iy0 + (iy1 - iy0) * 0.7; rail(ty, ix0, ix1); cells.push([ix0, iy0, ix1, ty - 0.03], [ix0, ty + 0.03, ix1, iy1]); } else cells.push([ix0, iy0, ix1, iy1]); }
  else {
    const mx = ix0 + (ix1 - ix0) * pick(r, [0.5, 0.5, 0.42, 0.58]); post(mx, iy0, iy1);
    if (h.h > 1.1) { const left = r() < 0.5, ty = iy0 + (iy1 - iy0) * 0.68, a = left ? ix0 : mx + 0.035, b = left ? mx - 0.035 : ix1; rail(ty, a, b); cells.push([a, iy0, b, ty - 0.03], [a, ty + 0.03, b, iy1], left ? [mx + 0.035, iy0, ix1, iy1] : [ix0, iy0, mx - 0.035, iy1]); }
    else cells.push([ix0, iy0, mx - 0.035, iy1], [mx + 0.035, iy0, ix1, iy1]);
  }
  // glass, casement by casement; a broken window has lost some and keeps shards in the putty
  const gone = cells.map(() => (h.state === 'broken' ? r() < 0.6 : r() < 0.012)); if (h.state === 'broken' && !gone.includes(true)) gone[Math.floor(r() * gone.length)] = true;
  cells.forEach(([a, b, c, d], i) => {
    const tu = Math.floor(r() * 2) * 0.5, tv = Math.floor(r() * 2) * 0.5, flip = r() < 0.5;
    if (!gone[i]) F(K, 'pane', a, b, c, d, zg, [1, 1, 1], flip ? [tu + 0.5, tv, tu, tv + 0.5] : [tu, tv, tu + 0.5, tv + 0.5]);
    else if (h.state === 'broken') for (let j = 0; j < 2; j++) if (r() < 0.6) { const sx = j ? c : a, dx = (j ? -1 : 1) * (c - a) * (0.15 + r() * 0.35), sh = (d - b) * (0.12 + r() * 0.4), p = [sx, b, zg], q = [sx + dx, b, zg], t = [sx, b + sh, zg], g = [tu + 0.2, tv + 0.2, tu + 0.3, tv + 0.2, tu + 0.2, tv + 0.3, tu + 0.2, tv + 0.3]; j ? K.quad('pane', q, p, t, t, g, [1, 1, 1]) : K.quad('pane', p, q, t, t, g, [1, 1, 1]); }
  });
  // the wall's inner half, then the room: wallpaper going dark toward the back, a floor
  const burnt = h.state === 'broken' && h.v < 0.45, L = h.state === 'lit' ? 3.2 : burnt ? 0.35 : 0.8 + r() * 0.4, wp = h.state === 'lit' ? [1, 0.72, 0.36] : burnt ? [0.4, 0.38, 0.36] : pick(r, WALLP);
  niche(K, 'paint', x0, y0, x1, y1, zg, zi, mul([0.5, 0.49, 0.45], Math.min(1, L) * 0.75));
  const rx0 = x0 - ext[0], rx1 = x1 + ext[1], ry0 = door || shop ? y0 : y0 - 0.85, ry1 = y1 + 0.18, zr = zi - (shop ? 6 : 2.4);
  niche(K, 'room', rx0, ry0, rx1, ry1, zi, zr, mul(wp, 0.17 * L), 'lr'); niche(K, 'room', rx0, ry0, rx1, ry1, zi, zr, mul([0.5, 0.38, 0.26], 0.13 * L), 'b');
  niche(K, 'room', rx0, ry0, rx1, ry1, zi, zr, mul([0.8, 0.8, 0.76], 0.1 * L), 't'); F(K, 'room', rx0, ry0, rx1, ry1, zr, mul(wp, 0.075 * L));
  if (h.state === 'curtain' || (h.state === 'glass' && !shop && r() < 0.14)) {
    const cc = mul(pick(r, CLOTH), 0.5 + r() * 0.35), zc = zg - 0.1 - r() * 0.16, m = r();
    if (m < 0.34) F(K, 'cloth', x0, y0 + h.h * r() * 0.45, x1, y1, zc, cc, [0, 0, h.w / 1.3, 1]); // the net curtain still across
    else if (m < 0.72) { const s = r() < 0.5, cw = h.w * (0.22 + r() * 0.3); F(K, 'cloth', s ? x0 : x1 - cw, y0, s ? x0 + cw : x1, y1, zc, cc, [0, 0, cw / 0.5, 1]); if (r() < 0.35) { const c2 = h.w * (0.15 + r() * 0.2); F(K, 'cloth', s ? x1 - c2 : x0, y0, s ? x1 : x0 + c2, y1, zc, cc, [0, 0, c2 / 0.5, 1]); } }
    else K.quad('cloth', [x0, y0 + h.h * (0.3 + r() * 0.4), zc], [x1, y0 + h.h * (0.05 + r() * 0.3), zc], [x1, y1 - h.h * r() * 0.3, zc], [x0, y1, zc], [0, 0, h.w / 1.1, 1], cc); // torn down on one side
  }
}
/** A window or door set flat into a wall that is itself deep in a recess (the back of a loggia). */
function flushUnit(K, x0, y0, x1, y1, z, door, fc) {
  F(K, 'glass', x0, y0, x1, y1, z + 0.012, [1, 1, 1]); const w = 0.06, zz = z + 0.03;
  F(K, 'paint', x0, y0, x0 + w, y1, zz, fc); F(K, 'paint', x1 - w, y0, x1, y1, zz, fc); F(K, 'paint', x0, y1 - w, x1, y1, zz, fc); F(K, 'paint', x0, y0, x1, y0 + w, zz, fc);
  if (door) F(K, 'paint', x0 + w, y0 + w, x1 - w, y0 + 0.75, zz - 0.008, mul(fc, 0.92)); else F(K, 'paint', (x0 + x1) / 2 - 0.03, y0, (x0 + x1) / 2 + 0.03, y1, zz, fc);
}
/** A loggia: the parapet stays part of the wall, behind it a real recess with its floor, its back wall, door and window; glazed by some tenants, a line left by others. */
function loggiaUnit(C, h, W, H, f, com, r) {
  const { K } = C, x0 = h.x - W / 2, x1 = x0 + h.w, y0 = h.y, y1 = y0 + h.h, yf = y0 - 1.05, zp = -0.12, zb = -1.3, wc = mul([0.74, 0.73, 0.69], 0.7 + r() * 0.22), fc = mul(r() < 0.6 ? com.fcol : pick(r, FRAME), 0.8 + r() * 0.25);
  niche(K, f.name, x0, y0, x1, y1, 0, zp, [0.8, 0.8, 0.8], 'lrt', revUv(h, W, H));
  K.quad('concrete', [x0, y0, 0], [x1, y0, 0], [x1, y0, zp], [x0, y0, zp], [0, 0, h.w / 2, 0.06], [0.7, 0.7, 0.68]); K.quad('concrete', [x1, yf, zp], [x0, yf, zp], [x0, y0, zp], [x1, y0, zp], [0, 0, h.w / 2, 0.5], mul(wc, 0.8));
  niche(K, 'concrete', x0, yf, x1, y1, zp, zb, mul(wc, 0.86), 'lr'); niche(K, 'concrete', x0, yf, x1, y1, zp, zb, mul(wc, 0.6), 'b'); niche(K, 'concrete', x0, yf, x1, y1, zp, zb, mul(wc, 0.7), 'tk');
  const dx = x0 + 0.28 + r() * 0.2; flushUnit(K, dx, yf + 0.06, dx + 0.8, yf + 2.2, zb, true, fc); if (h.w > 2.5) flushUnit(K, dx + 0.95, yf + 0.92, Math.min(x1 - 0.22, dx + 2.3), yf + 2.32, zb, false, fc);
  if (h.glazed) {
    const n = 3, gc = mul(pick(r, FRAME), 0.8 + r() * 0.25);
    for (let i = 0; i <= n; i++) { const px = x0 + (h.w * i) / n; F(K, 'paint', Math.max(x0, px - 0.03), y0, Math.min(x1, px + 0.03), y1, -0.02, gc); }
    F(K, 'paint', x0, y1 - 0.06, x1, y1, -0.02, gc); F(K, 'paint', x0, y0, x1, y0 + 0.05, -0.02, gc);
    for (let i = 0; i < n; i++) if (r() > 0.15) { const tu = Math.floor(r() * 2) * 0.5, tv = Math.floor(r() * 2) * 0.5; F(K, 'pane', x0 + (h.w * i) / n + 0.03, y0 + 0.05, x0 + (h.w * (i + 1)) / n - 0.03, y1 - 0.06, -0.05, [1, 1, 1], [tu, tv, tu + 0.5, tv + 0.5]); }
  } else if (h.line) { const ly = y1 - 0.45, lz = -0.55 - r() * 0.3; K.tube('rust', [x0, ly, lz], [x1, ly, lz], 0.006, 0.006, 3); if (r() < 0.7) { const rx = x0 + 0.3 + r() * (h.w - 1.1); F(K, 'cloth', rx, ly - 0.4 - r() * 0.3, rx + 0.35 + r() * 0.3, ly, lz, mul(pick(r, CLOTH), 0.55 + r() * 0.3), [0, 0, 1, 1]); } }
  if (r() < 0.35) K.box(pick(r, ['wood', 'rust', 'paint']), x0 + 0.35 + r() * (h.w - 0.7), yf, -0.85 - r() * 0.2, 0.4 + r() * 0.5, 0.3 + r() * 0.6, 0.4, { col: mul(pick(r, FADE), 0.8) }); // what was left out here
}
/** Factory glazing: a steel grid of small panes deep in the wall, many cracked, gone or painted over, tilting sashes left ajar, and the dark hall behind it. */
function industrialUnit(C, h, W, H, f, r) {
  const { K } = C, x0 = h.x - W / 2, x1 = x0 + h.w, y0 = h.y, y1 = y0 + h.h, zf = -0.2, zg = zf - 0.03, zh = zf - 3.6, dirt = 0.75 + r() * 0.4;
  niche(K, f.name, x0, y0, x1, y1, 0, zf, [0.75, 0.75, 0.75], 'lrt', revUv(h, W, H));
  K.box('concrete', (x0 + x1) / 2, y0 - 0.07, (0.07 + zf) / 2, h.w + 0.14, 0.07, 0.07 - zf, { no: 'bn', col: mul([0.7, 0.7, 0.68], dirt) });
  // the hall: floor, walls, a column or two, a crane beam, a tank
  niche(K, 'room', x0, y0, x1, y1, zg, zh, [0.016, 0.017, 0.018], 'lrt'); niche(K, 'room', x0, y0, x1, y1, zg, zh, [0.034, 0.033, 0.03], 'b'); F(K, 'room', x0, y0, x1, y1, zh, [0.01, 0.011, 0.012]);
  for (let i = 0, n = 1 + Math.floor(r() * 2); i < n; i++) { const cx = x0 + h.w * (0.2 + r() * 0.6), cz = zf - 1.2 - r() * 1.6; K.box('room', cx, y0, cz, 0.35, h.h, 0.35, { no: 'bt', col: [0.045, 0.044, 0.04] }); }
  K.box('room', (x0 + x1) / 2, y0 + h.h * (0.62 + r() * 0.15), zf - 2.2, h.w, 0.4, 0.3, { no: '', col: [0.05, 0.04, 0.03] });
  if (r() < 0.6) K.tube('room', [x0 + h.w * (0.25 + r() * 0.5), y0, zf - 2.6], [x0 + h.w * (0.25 + r() * 0.5), y0 + h.h * 0.5, zf - 2.6], 0.7, 0.7, 10, { caps: true, col: [0.04, 0.045, 0.05] });
  // the grid
  const nx = Math.max(2, Math.round(h.w / 0.62)), ny = Math.max(2, Math.round(h.h / 0.62)), cw = h.w / nx, ch = h.h / ny, fc = mul(pick(r, [[0.2, 0.22, 0.22], [0.26, 0.2, 0.16], [0.18, 0.2, 0.17], [0.3, 0.3, 0.28]]), dirt), fs = mul(fc, 0.7);
  for (let i = 0; i <= nx; i++) { const x = x0 + i * cw, b = i % 3 === 0 ? 0.04 : 0.02; F(K, 'paint', x - b, y0, x + b, y1, zf, fc); niche(K, 'paint', x + b, y0, x - b, y1, zf, zg, fs, 'lr'); }
  for (let j = 0; j <= ny; j++) { const y = y0 + j * ch, b = j % 4 === 0 ? 0.035 : 0.018; F(K, 'paint', x0, y - b, x1, y + b, zf + 0.001, fc); niche(K, 'paint', x0, y + b, x1, y - b, zf, zg, fs, 'bt'); }
  // sashes left ajar: two by two panes hung at the top, the foot pushed out
  const open = new Set();
  for (let k = 0, n = Math.floor(r() * 3); k < n && nx > 3 && ny > 4; k++) {
    const i = 1 + Math.floor(r() * (nx - 3)), j = 2 + Math.floor(r() * (ny - 4)), a = x0 + i * cw, b = a + 2 * cw, lo = y0 + j * ch, hi = lo + 2 * ch, out = 0.25 + r() * 0.3;
    if ([0, 1].some((u) => [0, 1].some((v) => open.has((i + u) + ',' + (j + v))))) continue; for (const u of [0, 1]) for (const v of [0, 1]) open.add((i + u) + ',' + (j + v));
    const P = (x, y) => [x, y, zg + (out * (hi - y)) / (hi - lo)], q = (m, xa, ya, xb, yb, col, uv) => { const Q = [P(xa, ya), P(xb, ya), P(xb, yb), P(xa, yb)]; K.quad(m, ...Q, uv ?? [0, 0, 1, 1], col); K.quad(m, Q[1], Q[0], Q[3], Q[2], uv ?? [0, 0, 1, 1], col); };
    q('paint', a, lo, b, lo + 0.04, fc); q('paint', a, hi - 0.04, b, hi, fc); q('paint', a, lo, a + 0.04, hi, fc); q('paint', b - 0.04, lo, b, hi, fc); q('paint', (a + b) / 2 - 0.015, lo, (a + b) / 2 + 0.015, hi, fc); q('paint', a, (lo + hi) / 2 - 0.015, b, (lo + hi) / 2 + 0.015, fc);
    for (const u of [0, 1]) for (const v of [0, 1]) if (r() > 0.25) { const tu = Math.floor(r() * 2) * 0.5, tv = Math.floor(r() * 2) * 0.5, Q = [P(a + u * cw + 0.03, lo + v * ch + 0.03), P(a + (u + 1) * cw - 0.03, lo + v * ch + 0.03), P(a + (u + 1) * cw - 0.03, lo + (v + 1) * ch - 0.03), P(a + u * cw + 0.03, lo + (v + 1) * ch - 0.03)]; K.quad('pane', ...Q, [tu + 0.06, tv + 0.06, tu + 0.44, tv + 0.44], [1, 1, 1]); }
  }
  // the panes
  const gone = h.gone ?? 0.14 + r() * 0.16;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    if (open.has(i + ',' + j)) continue;
    const a = x0 + i * cw + 0.02, b = a + cw - 0.04, lo = y0 + j * ch + 0.018, hi = lo + ch - 0.036, v = r(), z = zg + 0.008;
    if (v < gone) { if (r() < 0.45) { const n = 1 + Math.floor(r() * 3); for (let k = 0; k < n; k++) { const side = Math.floor(r() * 4), t = r(), len = 0.08 + r() * 0.22, tu = Math.floor(r() * 2) * 0.5, tv = Math.floor(r() * 2) * 0.5; const p = side === 0 ? [[lerp(a, b, t * 0.7), lo], [lerp(a, b, t * 0.7) + len, lo], [lerp(a, b, t * 0.7) + len * 0.4, lo + len * 1.3]] : side === 1 ? [[a, lerp(lo, hi, t * 0.7)], [a + len * 1.2, lerp(lo, hi, t * 0.7) + len * 0.5], [a, lerp(lo, hi, t * 0.7) + len]] : side === 2 ? [[b, lerp(lo, hi, t * 0.7) + len], [b - len * 1.2, lerp(lo, hi, t * 0.7) + len * 0.4], [b, lerp(lo, hi, t * 0.7)]] : [[lerp(a, b, t * 0.7) + len, hi], [lerp(a, b, t * 0.7), hi], [lerp(a, b, t * 0.7) + len * 0.5, hi - len * 1.2]]; K.quad('pane', [p[0][0], p[0][1], z], [p[1][0], p[1][1], z], [p[2][0], p[2][1], z], [p[2][0], p[2][1], z], [tu + 0.1, tv + 0.1, tu + 0.3, tv + 0.1, tu + 0.2, tv + 0.3, tu + 0.2, tv + 0.3], [1, 1, 1]); } } continue; }
    if (v < gone + 0.07) { F(K, r() < 0.5 ? 'rust' : 'paint', a, lo, b, hi, z, mul(pick(r, [[0.3, 0.32, 0.3], [0.42, 0.4, 0.36], [0.24, 0.27, 0.3], [0.5, 0.46, 0.4]]), 0.6 + r() * 0.5)); continue; }
    const tu = Math.floor(r() * 2) * 0.5, tv = Math.floor(r() * 2) * 0.5, d = 0.55 + r() * 0.45; F(K, 'pane', a, lo, b, hi, z, [d, d, d * (0.94 + r() * 0.06)], [tu + 0.06, tv + 0.06, tu + 0.44, tv + 0.44]);
  }
}
/** Everything a facade is cut open for. */
function openings(C, f, com, W, H, seed) {
  const { K } = C, r = rng(seed), hs = f.holes;
  cutWall(K, f.name, W, H, hs);
  for (const h of hs) {
    if (h.kind === 'panel') { const x0 = h.x - W / 2; niche(K, f.name, x0, h.y, x0 + h.w, h.y + h.h, 0, -h.dep, [0.72, 0.72, 0.72], 'lrbt', revUv(h, W, H)); F(K, f.name, x0, h.y, x0 + h.w, h.y + h.h, -h.dep, undefined, [h.x / W, h.y / H, (h.x + h.w) / W, (h.y + h.h) / H]); continue; }
    if (h.kind === 'ind') { industrialUnit(C, h, W, H, f, r); continue; }
    if (h.kind === 'log') { loggiaUnit(C, h, W, H, f, com, r); continue; }
    let l = Math.min(0.45, h.x - 0.12), rr = Math.min(0.45, W - h.x - h.w - 0.12);
    for (const o of hs) { if (o === h || o.y + o.h <= h.y - 0.9 || o.y >= h.y + h.h + 0.2) continue; if (o.x + o.w <= h.x + 1e-3) l = Math.min(l, (h.x - o.x - o.w) / 2 - 0.02); else if (o.x >= h.x + h.w - 1e-3) rr = Math.min(rr, (o.x - h.x - h.w) / 2 - 0.02); }
    windowUnit(C, h, W, H, f, com, r, [Math.max(0, l), Math.max(0, rr)]);
  }
}

/** What stands out of one wall. Local frame: the wall runs along x through 0, outwards is +z. */
function deco(C, cols, len, com, seed) {
  const { K } = C, r = rng(seed); let x = -len / 2;
  for (const [k, cw] of cols) {
    const cx = x + cw / 2; x += cw;
    if (k === 'b') for (let st = 1; st < com.storeys; st++) {
      const y = com.plinth + st * com.sh, w = Math.min(cw - 0.3, 3.1), tone = r() < 0.6 ? com.balc ?? FADE[0] : pick(r, FADE), dirt = 0.75 + r() * 0.3, col = tone.map((v) => v * dirt);
      K.box('concrete', cx, y - 0.14, 0.55, w, 0.14, 1.1, { no: '' });
      const glazed = r() < 0.3, ph = 1.02;
      K.box('paint', cx, y, 1.07, w, ph, 0.05, { col, no: 'b' }); K.box('paint', cx - w / 2 + 0.025, y, 0.55, 0.05, ph, 1.05, { col, no: 'b' }); K.box('paint', cx + w / 2 - 0.025, y, 0.55, 0.05, ph, 1.05, { col, no: 'b' });
      if (glazed) { const fc = pick(r, [[0.6, 0.58, 0.52], [0.4, 0.33, 0.25], [0.5, 0.54, 0.56]]); K.box('glass', cx, y + ph, 0.55, w - 0.06, com.sh - ph - 0.3, 1.02, { no: 'bn' }); K.box('paint', cx, y + com.sh - 0.3, 0.55, w, 0.07, 1.12, { col: fc, no: '' }); for (const dx of [-w / 2, -w / 6, w / 6, w / 2]) K.box('paint', cx + dx * 0.98, y + ph, 1.07, 0.06, com.sh - ph - 0.3, 0.06, { col: fc }); }
      else if (r() < 0.25) K.box('rust', cx + (r() - 0.5) * w * 0.5, y, 0.5, 0.5 + r() * 0.6, 0.5 + r() * 0.7, 0.5, { col: pick(r, FADE) }); // what was left on it
    }
    if (k === 's') { // the porch
      const y = com.plinth * 0.3; C.doors?.push({ p: new THREE.Vector3(cx, y, 0.05).applyMatrix4(K.M), n: new THREE.Vector3(0, 0, 1).transformDirection(K.M), w: 1.0, h: 2.1 }); // (where the door is, in metres of the quarter: the game opens it, ost-world.js)
      K.box('concrete', cx, 0, 0.9, cw * 0.9, y, 1.8, { no: 'bn' }); K.box('concrete', cx, 0, 2.0, cw * 0.9, y * 0.5, 0.5, { no: 'bn' });
      K.box('concrete', cx, y + 2.35, 0.95, cw + 0.5, 0.16, 1.9, { no: 'n' }); K.box(r() < 0.5 ? 'concrete' : 'brickRed', cx + (r() < 0.5 ? -1 : 1) * (cw * 0.45), y, 0.9, 0.14, 2.35, 1.7, { no: 'b' });
      if (r() < 0.6) { const bx = cx + (r() < 0.5 ? -1 : 1) * (cw * 0.5 + 1.6); K.box('wood', bx, 0.42, 1.2, 1.6, 0.06, 0.4, { no: '' }); K.box('concrete', bx - 0.6, 0, 1.2, 0.12, 0.42, 0.36); K.box('concrete', bx + 0.6, 0, 1.2, 0.12, 0.42, 0.36); }
    }
  }
}
/** Four walls round L x D with their facades; sides: { s, n, e, w: cols, so/no/eo/wo: what differs for that side }. Returns the height. */
function shell(C, L, D, com, sides, seed) {
  com.fcol ??= pick(rng(seed * 3 + 5), FRAME.slice(0, 3)); const { K } = C, H = heightOf(com), fr = [['s', 0, D / 2, 0, L], ['n', 0, -D / 2, Math.PI, L], ['e', L / 2, 0, Math.PI / 2, D], ['w', -L / 2, 0, -Math.PI / 2, D]];
  fr.forEach(([k, x, z, turn, len], i) => {
    const cols = fit(sides[k], len), f = C.face({ ...com, ...(sides[k + 'o'] || {}), cols, flat: C.flat }, seed * 7 + i);
    K.push(x, 0, z, turn); if (f.holes) openings(C, f, com, len, H, seed * 31 + i); else K.wall(f.name, -len / 2, 0, len / 2, 0, 0, H, [0, 0, 1, 1]); deco(C, cols, len, com, seed * 13 + i); K.pop();
  });
  return H;
}
function flatRoof(C, L, D, H, drop, r, { tar = 'roofTar' } = {}) {
  const { K } = C, y = H - drop;
  K.box(tar, 0, y - 0.1, 0, L - 0.2, 0.1, D - 0.2, { no: 'bnsew', s: 7 });
  K.box('concrete', 0, y, D / 2 - 0.14, L, drop + 0.06, 0.28, { no: 'bs' }); K.box('concrete', 0, y, -D / 2 + 0.14, L, drop + 0.06, 0.28, { no: 'bn' });
  K.box('concrete', L / 2 - 0.14, y, 0, 0.28, drop + 0.06, D - 0.56, { no: 'be' }); K.box('concrete', -L / 2 + 0.14, y, 0, 0.28, drop + 0.06, D - 0.56, { no: 'bw' });
  for (let i = 0; i < L / 9; i++) { const vx = -L / 2 + 3 + r() * (L - 6), vz = (r() - 0.5) * (D - 4); K.box('concrete', vx, y, vz, 0.7, 0.7 + r() * 0.5, 0.7); K.box('rust', vx, y + 1.2, vz, 0.95, 0.07, 0.95, { no: '' }); }
  for (let i = 0; i < L / 22; i++) { const ax = -L / 2 + 2 + r() * (L - 4), az = (r() - 0.5) * (D - 3), ah = 2.5 + r() * 3; K.tube('rust', [ax, y, az], [ax, y + ah, az], 0.035, 0.03, 4); K.tube('rust', [ax - 0.7, y + ah * 0.9, az], [ax + 0.7, y + ah * 0.9, az], 0.02, 0.02, 3); K.tube('rust', [ax - 0.5, y + ah * 0.75, az], [ax + 0.5, y + ah * 0.75, az], 0.02, 0.02, 3); }
  return y;
}
const place = (C, x, z, turn, fn) => { C.K.push(x, 0, z, turn); const out = fn(); C.K.pop(); return { x, z, turn, ...out }; };

/** Five storeys, no lift: the row house of the sixties. o: { sections, look: 'panel' | 'brick' | 'plaster', roof: 'flat' | 'pitch', seed } */
export function buildK5(C, x, z, turn, o = {}) {
  const r = rng(o.seed ?? 1), n = o.sections ?? 4, L = n * 15.6, D = 12, look = o.look ?? 'panel';
  const wall = look === 'brick' ? ['brick', pick(r, ['#a59f92', '#8f6250', '#9a9488']), 2.2] : look === 'plaster' ? ['concrete', pick(r, ['#b39a5e', '#a89f86', '#b08f6a']), 3.4] : ['concrete', pick(r, ['#a9a497', '#b1a68f', '#9c9e98', '#b5ad98']), 2.6];
  const com = { storeys: 5, sh: 2.8, plinth: 0.9, top: 0.5, wall, seams: look === 'panel', balc: pick(r, FADE), graffiti: 0.08, board: 0.12 };
  return place(C, x, z, turn, () => {
    const gable = r() < 0.4 ? [['x', 4], ['w', 4], ['x', 4]] : [['x', 4], ['x', 4], ['x', 4]];
    const H = shell(C, L, D, com, { n: rep(n, [['w', 3.2], ['w', 3.2], ['s', 2.8], ['w', 3.2], ['w', 3.2]]), s: rep(n, [['w', 2.6], ['b', 2.6], ['n', 2.6], ['n', 2.6], ['b', 2.6], ['w', 2.6]]), e: gable, w: gable, eo: o.mural ? { mural: [2.5, 3.5, 7, 9] } : {} }, o.seed ?? 1);
    if ((o.roof ?? (look === 'panel' ? 'flat' : 'pitch')) === 'flat') flatRoof(C, L, D, H, 0.35, r);
    else { C.K.roof('slate', wall[0] === 'brick' ? 'brickRed' : 'concrete', 0, H, 0, L + 0.9, D + 0.9, 2.3, { s: 3 }); for (let i = 0; i < n * 2; i++) { const cx = -L / 2 + (i + 0.5) * (L / (n * 2)) + (r() - 0.5), cz = (i % 2 ? 1 : -1) * 1.6; C.K.box('brickRed', cx, H + 1.2, cz, 0.9, 1.9, 0.6, { s: 2 }); C.K.box('concrete', cx, H + 3.1, cz, 1.05, 0.08, 0.75, { no: '' }); } }
    return { w: L, d: D, h: H, kind: 'k5' };
  });
}
/** Nine storeys of tiled panels with loggias and lifts. o: { sections, seed } */
export function buildP9(C, x, z, turn, o = {}) {
  const r = rng(o.seed ?? 2), n = o.sections ?? 5, L = n * 16.2, D = 12.5, accent = pick(r, ['#5f7f93', '#a88b4c', '#6f9079', '#86594b', '#868c90']);
  const com = { storeys: 9, sh: 2.8, plinth: 1.2, top: 1.0, wall: ['concrete', pick(r, ['#b2afa4', '#a7ab9d', '#b9b09b', '#a3a6a8']), 6], seams: true, tile: true, accent, graffiti: 0.1 };
  return place(C, x, z, turn, () => {
    const H = shell(C, L, D, com, { n: rep(n, [['w', 3.3], ['w', 3.3], ['s', 3], ['w', 3.3], ['w', 3.3]]), s: rep(n, [['w', 3.24], ['l', 3.24], ['w', 3.24], ['l', 3.24], ['w', 3.24]]), e: [['x', 4], ['x', 4.5], ['x', 4]], w: [['x', 4], ['w', 4.5], ['x', 4]] }, o.seed ?? 2);
    const y = flatRoof(C, L, D, H, 0.6, r);
    for (let i = 0; i < n; i++) { const cx = -L / 2 + (i + 0.5) * 16.2; C.K.box('concrete', cx, y, -1.5, 4.2, 2.9, 5.2, { s: 5 }); C.K.box('roofTar', cx, y + 2.9, -1.5, 4.5, 0.1, 5.5, { no: '' }); C.K.box('rust', cx + 1, y, 1.3, 0.9, 1.9, 0.05, {}); }
    return { w: L, d: D, h: H, kind: 'p9' };
  });
}
/** Sixteen storeys, one stair: the tower with its striped panels. */
export function buildTower(C, x, z, turn, o = {}) {
  const r = rng(o.seed ?? 3), L = 24, D = 20, accent = pick(r, ['#4f7699', '#5a8a84', '#8a6a4a']);
  const com = { storeys: 16, sh: 2.8, plinth: 1.2, top: 1.6, wall: ['concrete', '#c2c1b8', 6], seams: true, tile: true, accent, band: true, graffiti: 0.12, board: 0.08 };
  return place(C, x, z, turn, () => {
    const long = [['l', 3.5], ['w', 3.4], ['w', 3.4], ['n', 3.4], ['w', 3.4], ['w', 3.4], ['l', 3.5]], H = shell(C, L, D, com, { s: long, n: [['l', 3.5], ['w', 3.4], ['w', 3.4], ['s', 3.4], ['w', 3.4], ['w', 3.4], ['l', 3.5]], e: [['x', 3.3], ['l', 3.4], ['w', 3.3], ['w', 3.3], ['l', 3.4], ['x', 3.3]], w: [['x', 3.3], ['w', 3.4], ['l', 3.3], ['l', 3.3], ['w', 3.4], ['x', 3.3]] }, o.seed ?? 3);
    const y = flatRoof(C, L, D, H, 0.9, r); C.K.box('concrete', 0, y, -1, 11, 3.6, 8, { s: 5 }); C.K.box('roofTar', 0, y + 3.6, -1, 11.4, 0.12, 8.4, { no: '' });
    C.K.tube('rust', [3, y + 3.6, -2], [3, y + 12, -2], 0.09, 0.04, 5); for (const h of [6, 8.5, 10.5]) C.K.tube('rust', [1.8, y + h, -2], [4.2, y + h, -2], 0.03, 0.03, 3);
    return { w: L, d: D, h: H, kind: 'tower' };
  });
}
/** Two storeys of ochre plaster under a hipped roof: what stood here before the panels came. */
export function buildOld(C, x, z, turn, o = {}) {
  const r = rng(o.seed ?? 4), L = o.len ?? 28, D = 11, com = { storeys: 2, sh: 3.2, plinth: 0.8, top: 0.35, wall: ['concrete', pick(r, ['#b3975a', '#b08a62', '#a9a07e']), 8], seams: false, frame: '#cfc8b4', board: 0.25, broken: 0.2, graffiti: 0.12 };
  return place(C, x, z, turn, () => {
    const c = Math.round(L / 3.5), H = shell(C, L, D, com, { s: rep(c, [['w', 3.5]]), n: [...rep(Math.floor(c / 2), [['w', 3.5]]), ['s', 3.5], ...rep(c - Math.floor(c / 2) - 1, [['w', 3.5]])], e: [['w', 3.6], ['w', 3.6], ['w', 3.6]], w: [['x', 3.6], ['w', 3.6], ['x', 3.6]] }, o.seed ?? 4);
    C.K.roof('slate', 'concrete', 0, H, 0, L + 1.2, D + 1.2, 3.1, { hip: 5 }); for (let i = 0; i < 3; i++) { const cx = -L / 2 + 6 + i * ((L - 12) / 2); C.K.box('brickRed', cx, H + 1.4, 0.5, 0.8, 2.6, 0.8, { s: 2 }); }
    return { w: L, d: D, h: H, kind: 'old' };
  });
}
/** The supermarket: a low hall with a glass front, a porch roof along it and the ramp for the lorries behind. */
export function buildShop(C, x, z, turn, o = {}) {
  const r = rng(o.seed ?? 5), L = 44, D = 26, com = { storeys: 1, sh: 4.4, plinth: 0.4, top: 1.3, wall: ['concrete', '#aeb0a8', 6], seams: true, tile: true, board: 0.3, broken: 0.22, graffiti: 0.25 };
  return place(C, x, z, turn, () => {
    const { K } = C, H = shell(C, L, D, com, { s: [...rep(4, [['g', 4.4]]), ['e', 4.4], ['e', 4.4], ...rep(4, [['g', 4.4]])], so: { sign: [o.sign ?? 'УНИВЕРСАМ', 12, 20] }, n: [['x', 5], ['d', 4], ['x', 6], ['d', 4], ['x', 6], ['d', 4], ['x', 15]], e: [['x', 6], ['x', 7], ['d', 5], ['x', 8]], w: rep(4, [['x', 6.5]]) }, o.seed ?? 5);
    const y = flatRoof(C, L, D, H, 0.5, r);
    for (let i = 0; i < 5; i++) { const vx = -16 + i * 8 + r() * 2, vz = -4 + r() * 8; K.box('paint', vx, y, vz, 2.2, 1.1, 1.5, { col: [0.5, 0.52, 0.5] }); K.tube('rust', [vx, y + 1.1, vz], [vx, y + 1.7, vz], 0.35, 0.35, 8, { caps: true }); }
    K.box('concrete', 0, 3.3, D / 2 + 1.5, L * 0.72, 0.22, 3, { no: 'n' }); for (let i = 0; i < 6; i++) K.tube('rust', [-L * 0.33 + i * (L * 0.66 / 5), 0, D / 2 + 2.8], [-L * 0.33 + i * (L * 0.66 / 5), 3.3, D / 2 + 2.8], 0.07, 0.07, 5);
    K.box('concrete', 0, 0, D / 2 + 1.6, L * 0.72, 0.3, 3.2, { no: 'bn' });
    K.box('concrete', 10, 0, -D / 2 - 2.2, 22, 1.15, 4.4, { no: 'bs' }); K.box('slate', 10, 4.1, -D / 2 - 2.6, 23, 0.1, 5.4, { no: '' }); for (const px of [0, 10, 20]) K.tube('rust', [px, 1.15, -D / 2 - 4.2], [px, 4.1, -D / 2 - 4.2], 0.06, 0.06, 5);
    return { w: L, d: D, h: H, kind: 'shop' };
  });
}
/** The school: three storeys of wide classroom windows in a U, the hall for sports beside it. */
export function buildSchool(C, x, z, turn, o = {}) {
  const r = rng(o.seed ?? 6), com = { storeys: 3, sh: 3.4, plinth: 1, top: 0.6, wall: ['brick', '#a9a294', 2.4], seams: false, frame: '#c9c4b6', board: 0.2, broken: 0.16, graffiti: 0.2 };
  return place(C, x, z, turn, () => {
    const { K } = C, cls = (n) => rep(n, [['w', 1.9], ['w', 1.9], ['w', 1.9], ['x', 0.9]]);
    const H = shell(C, 56, 13, com, { s: [...cls(4), ['s', 4.5], ...cls(4)], so: { mural: [24.5, 4.6, 7, 5.2] }, n: cls(8), e: [['x', 13]], w: [['x', 13]] }, o.seed ?? 6); flatRoof(C, 56, 13, H, 0.4, r);
    K.box('concrete', 0, 0, 8.3, 9, 0.9, 3.6, { no: 'bn' }); K.box('concrete', 0, 0, 10.6, 11, 0.45, 1.4, { no: 'bn' }); K.box('concrete', 0, 4.3, 8.2, 10, 0.25, 4, { no: 'n' }); for (const px of [-4.2, 4.2]) K.box('concrete', px, 0.9, 9.6, 0.4, 3.4, 0.4);
    for (const sx of [-1, 1]) { K.push(sx * 21.5, 0, -21.5, 0); const h2 = shell(C, 13, 30, com, { s: [['x', 13]], n: [['x', 3], ['w', 2.2], ['w', 2.2], ['w', 2.2], ['x', 3]], e: sx > 0 ? cls(4) : cls(4), w: cls(4) }, (o.seed ?? 6) + 10 + sx); flatRoof(C, 13, 30, h2, 0.4, r); K.pop(); }
    K.push(44, 0, -8, 0); const gy = { ...com, storeys: 1, sh: 7.5, top: 0.8 }, h3 = shell(C, 18, 30, gy, { s: [['x', 18]], n: [['x', 6], ['d', 4], ['x', 8]], e: rep(5, [['i', 6]]), w: rep(5, [['i', 6]]) }, (o.seed ?? 6) + 30); flatRoof(C, 18, 30, h3, 0.4, r); K.pop();
    K.box('concrete', 31.5, 0, -3, 7, 3.6, 6, { s: 5 }); K.box('roofTar', 31.5, 3.6, -3, 7.3, 0.1, 6.3, { no: '' });
    return { w: 56, d: 13, h: H, kind: 'school', parts: [[0, 0, 56, 13], [-21.5, -21.5, 13, 30], [21.5, -21.5, 13, 30], [44, -8, 18, 30], [31.5, -3, 7, 6]] };
  });
}
/** The boiler house that heated the quarter: a brick hall, the banded chimney, coal in the yard. */
export function buildBoiler(C, x, z, turn, o = {}) {
  const r = rng(o.seed ?? 7), com = { storeys: 1, sh: 8.4, plinth: 0.8, top: 0.7, wall: ['brick', '#8a5e4d', 2.4], seams: false, board: 0, broken: 0.1, graffiti: 0.3 };
  return place(C, x, z, turn, () => {
    const { K } = C, H = shell(C, 24, 14, com, { s: [['i', 5], ['i', 5], ['d', 4], ['i', 5], ['i', 5]], n: rep(4, [['i', 6]]), e: [['x', 4], ['i', 6], ['x', 4]], w: [['x', 5], ['d', 4], ['x', 5]] }, o.seed ?? 7);
    K.roof('slate', 'brickRed', 0, H, 0, 24.8, 14.8, 2.2, { s: 3 }); K.box('rust', -6, H + 0.6, 0, 3, 2.3, 2.4, {}); K.box('rust', 5, H + 0.4, 0, 2, 2.6, 2, {});
    const cx = 17, cz = -3, bands = 12, ch = 46; K.box('concrete', cx, 0, cz, 5.2, 2.6, 5.2, { s: 4 });
    for (let i = 0; i < bands; i++) { const y0 = 2.6 + (i * (ch - 2.6)) / bands, y1 = 2.6 + ((i + 1) * (ch - 2.6)) / bands, r0 = 2.1 - (1.0 * i) / bands, r1 = 2.1 - (1.0 * (i + 1)) / bands, red = i >= bands - 4 && i % 2 === 0; K.tube(red ? 'brickRed' : 'brickSil', [cx, y0, cz], [cx, y1, cz], r0, r1, 14, { s: 3, col: red ? [1, 0.9, 0.88] : i >= bands - 4 ? [1.15, 1.13, 1.08] : [0.8 - i * 0.012, 0.74 - i * 0.012, 0.7 - i * 0.012] }); }
    K.tube('rust', [cx, ch, cz], [cx, ch + 0.4, cz], 1.14, 1.18, 14); for (let i = 0; i < 30; i++) K.box('rust', cx + 2.12 - i * 0.022, 4 + i * 1.3, cz, 0.05, 0.05, 0.5, {});
    K.tube('paint', [12, 4.5, -3], [cx - 2, 4.5, cz], 0.55, 0.55, 8, { col: [0.5, 0.5, 0.48] });
    return { w: 24, d: 14, h: H, kind: 'boiler', chimney: [cx, ch, cz], parts: [[0, 0, 24, 14], [cx, cz, 5.2, 5.2]] };
  });
}
/** A row of n garages under one tarred roof. */
export function buildGarages(C, x, z, turn, o = {}) {
  const r = rng(o.seed ?? 8), n = o.n ?? 12, L = n * 3.6, D = 6.2, com = { storeys: 1, sh: 2.5, plinth: 0.05, top: 0.3, wall: ['brick', pick(r, ['#9c968a', '#86604f']), 2.2], seams: false, graffiti: 0.35 };
  return place(C, x, z, turn, () => {
    const H = shell(C, L, D, com, { s: rep(n, [['G', 3.6]]), n: [['x', L]], e: [['x', D]], w: [['x', D]] }, o.seed ?? 8);
    C.K.box('roofTar', 0, H, -0.1, L + 0.4, 0.12, D + 0.8, { no: '', s: 6 }); for (let i = 0; i < n / 3; i++) C.K.tube('rust', [-L / 2 + 2 + r() * (L - 4), H, -1 - r() * 2], [-L / 2 + 2 + r() * (L - 4), H + 0.9, -1.5], 0.07, 0.07, 5);
    return { w: L, d: D, h: H, kind: 'garage' };
  });
}
/** The transformer house of the quarter. */
export function buildSubstation(C, x, z, turn, o = {}) {
  const com = { storeys: 1, sh: 4.2, plinth: 0.4, top: 0.4, wall: ['brick', '#a7a195', 2.2], seams: false, graffiti: 0.6 };
  return place(C, x, z, turn, () => { const H = shell(C, 7, 5.5, com, { s: [['d', 2.4], ['x', 1.2], ['d', 2.4]], n: [['x', 7]], e: [['d', 3], ['x', 2.5]], w: [['x', 5.5]] }, o.seed ?? 9); C.K.box('roofTar', 0, H, 0, 7.6, 0.14, 6.1, { no: '' }); return { w: 7, d: 5.5, h: H, kind: 'sub' }; });
}

/** The hospital (Bene 30.12.2026): five storeys of wards, the theatres in a wing behind, the reception before it with the roof the ambulances drove under. Its front is the side towards +z. */
export function buildHospital(C, x, z, turn, o = {}) {
  const r = rng(o.seed ?? 9), com = { storeys: 5, sh: 3.3, plinth: 1, top: 1.5, wall: ['concrete', '#b7b8ac', 6], seams: true, tile: true, accent: '#6f8f8c', frame: '#c9c7bc', board: 0.12, broken: 0.16, graffiti: 0.08 };
  return place(C, x, z, turn, () => {
    const { K } = C, ward = [['w', 3.1], ['w', 3.1], ['w', 3.1]], H = shell(C, 78, 15, com, { s: [...rep(4, ward), ['s', 3.6], ...rep(4, ward)], so: { sign: ['ГОРОДСКАЯ БОЛЬНИЦА', 40, 30] }, n: [...rep(2, ward), ['l', 3.6], ...rep(2, ward), ...rep(2, ward), ['l', 3.6], ...rep(2, ward)], e: [['w', 3], ['l', 4], ['w', 3]], w: [['w', 3], ['l', 4], ['w', 3]] }, o.seed ?? 9), y = flatRoof(C, 78, 15, H, 0.7, r);
    for (const lx of [0, -30, 30]) { K.box('concrete', lx, y, -1, 7, 3.2, 6, { s: 5 }); K.box('roofTar', lx, y + 3.2, -1, 7.4, 0.12, 6.4, { no: '' }); }
    for (let i = 0; i < 6; i++) { const vx = -26 + i * 10 + r() * 2; K.box('paint', vx, y, 3.4, 2.4, 1.3, 1.7, { col: [0.56, 0.58, 0.56] }); K.tube('rust', [vx, y + 1.3, 3.4], [vx, y + 2, 3.4], 0.4, 0.4, 8, { caps: true }); }
    // the way in: steps, a slab on four posts
    K.box('concrete', 0, 0, 10.2, 14, 0.5, 5.4, { no: 'bn' }); K.box('concrete', 0, 0, 13.4, 15, 0.25, 1.2, { no: 'bn' }); K.box('concrete', 0, 4.1, 10.4, 15, 0.35, 6, { no: '', s: 3 }); for (const px of [-6.6, -2.4, 2.4, 6.6]) K.tube('concrete', [px, 0.4, 12.6], [px, 4.1, 12.6], 0.24, 0.24, 8);
    // the wing with the theatres
    K.push(0, 0, -19, 0); const w = { ...com, storeys: 3, top: 0.8 }, h2 = shell(C, 16, 23, w, { s: [['x', 16]], n: [['w', 4], ['g', 4], ['g', 4], ['w', 4]], e: rep(6, [['w', 3.4]]), w: rep(6, [['w', 3.4]]) }, (o.seed ?? 9) + 11), y2 = flatRoof(C, 16, 23, h2, 0.5, r); for (let i = 0; i < 3; i++) { K.box('paint', -3 + i * 3.2, y2, 2, 2.2, 1.5, 3.4, { col: [0.5, 0.52, 0.5] }); K.tube('foil', [-3 + i * 3.2, y2 + 0.9, 3.7], [-3 + i * 3.2, y2 + 0.9, 8], 0.3, 0.3, 8); } K.pop();
    // the reception: glass, a ramp up from both sides, the roof over it
    K.push(-27, 0, 15.5, 0); const a = { ...com, storeys: 1, sh: 4.2, plinth: 0.35, top: 1.2 }, h3 = shell(C, 24, 16, a, { s: [['g', 4.4], ['g', 4.4], ['e', 3.2], ['e', 3.2], ['g', 4.4], ['g', 4.4]], so: { sign: ['ПРИЁМНЫЙ ПОКОЙ', 3, 18] }, n: [['x', 24]], e: [['g', 5], ['w', 3], ['g', 5]], w: [['w', 5], ['d', 4], ['w', 5]] }, (o.seed ?? 9) + 21); flatRoof(C, 24, 16, h3, 0.5, r);
    K.box('concrete', 0, 4.0, 12.2, 19, 0.45, 8.6, { no: '', s: 3 }); K.box('paint', 0, 4.02, 16.55, 19.1, 0.41, 0.06, { no: 'b', col: [0.62, 0.27, 0.2] }); for (const px of [-8.6, 8.6]) for (const pz of [10.2, 15.6]) K.box('concrete', px, 0, pz, 0.45, 4, 0.45); K.box('concrete', 0, 0, 9.1, 11, 0.32, 2.2, { no: 'bn' });
    for (const s of [-1, 1]) K.quad('concrete', ...((q) => (s > 0 ? q : [q[1], q[0], q[3], q[2]]))([[s * 5.5, 0.32, 10.2], [s * 9.6, 0.01, 10.2], [s * 9.6, 0.01, 8], [s * 5.5, 0.32, 8]]), [0, 0, 2, 1]); K.pop();
    return { w: 78, d: 15, h: H, kind: 'hospital', parts: PARTS.hospital };
  });
}
/** The engineering works by the river: a brick hall under a saw-tooth roof with its glass to one side, two gates for lorries, the offices at the end. */
export function buildFactory(C, x, z, turn, o = {}) {
  const r = rng(o.seed ?? 9), com = { storeys: 1, sh: 9, plinth: 0.5, top: 0.8, wall: ['brick', '#8c6350', 2.4], seams: false, board: 0, broken: 0.12, graffiti: 0.12 };
  return place(C, x, z, turn, () => {
    const { K } = C, bay = rep(3, [['i', 5.6]]), H = shell(C, 72, 34, com, { s: [...bay, ['x', 7.6], ...bay, ['x', 7.6], ...bay], so: { sign: ['МАШЗАВОД № 4', 23, 18] }, n: rep(12, [['i', 6]]), e: [['x', 3], ['i', 5.5], ['x', 17], ['i', 5.5], ['x', 3]], w: [['x', 2], ...rep(5, [['i', 6]]), ['x', 2]] }, o.seed ?? 9);
    K.box('roofTar', 0, H - 0.5, 0, 71.6, 0.1, 33.6, { no: 'b', s: 7 });
    for (let i = 0; i < 9; i++) { // the teeth: a slope of sheet, a wall of glass
      const x0 = -36 + i * 8, x1 = x0 + 8, y0 = H - 0.2, y1 = H + 3.1, t = 0.8 + r() * 0.3, z0 = -16.6, z1 = 16.6;
      K.quad('slate', [x0, y0, z1], [x1 - 0.5, y1, z1], [x1 - 0.5, y1, z0], [x0, y0, z0], [0, 0, 2.8, 0, 2.8, 11, 0, 11], [t, t, t]); K.tri('brickRed', [x0, y0, z1], [x1 - 0.5, y0, z1], [x1 - 0.5, y1, z1]); K.tri('brickRed', [x1 - 0.5, y0, z0], [x0, y0, z0], [x1 - 0.5, y1, z0]);
      for (let j = 0; j < 12; j++) { const a = z1 - 0.3 - j * 2.72, b = a - 2.56, v = r(); if (v < 0.1) { K.quad('room', [x1 - 0.5, y0 + 0.5, a], [x1 - 0.5, y0 + 0.5, b], [x1 - 0.5, y1 - 0.25, b], [x1 - 0.5, y1 - 0.25, a], [0, 0, 1, 1], [0.03, 0.03, 0.03]); continue; } const tu = Math.floor(r() * 2) * 0.5, tv = Math.floor(r() * 2) * 0.5, d = 0.6 + r() * 0.4; K.quad(v < 0.18 ? 'rust' : 'glass', [x1 - 0.5, y0 + 0.5, a], [x1 - 0.5, y0 + 0.5, b], [x1 - 0.5, y1 - 0.25, b], [x1 - 0.5, y1 - 0.25, a], [tu, tv, tu + 0.5, tv + 0.5], [d, d, d]); for (const h of [1.1, 1.9]) K.box('paint', x1 - 0.47, y0 + h, (a + b) / 2, 0.06, 0.05, 2.6, { col: [0.3, 0.31, 0.3], no: '' }); }
      K.box('paint', x1 - 0.5, y1 - 0.25, 0, 0.3, 0.27, 33.4, { no: '', col: [0.42, 0.42, 0.4] }); K.box('concrete', x1 - 0.55, y0 - 0.1, 0, 0.3, 0.6, 33.2, { no: '' });
    }
    // the two gates (at the blind bays), one of them left half open
    for (const [gx, up] of [[-11.3, 0], [11.3, 2.4]]) { K.box('concrete', gx, 0, 17.05, 6.2, 5.7, 0.35, { no: 'bn' }); F(K, 'room', gx - 2.6, 0.02, gx + 2.6, 5.2, 17.24, [0.02, 0.02, 0.02]); for (let i = 0; i < 9; i++) { const y0 = i * 0.58 + up; if (y0 > 4.9) break; const v = 0.75 + r() * 0.3; K.box('paint', gx, y0, 17.3, 5.2, 0.54, 0.1, { no: 'n', col: [0.3 * v, 0.38 * v, 0.36 * v] }); } K.quad('concrete', [gx - 3, 0.02, 20.6], [gx + 3, 0.02, 20.6], [gx + 3, 0.3, 17.2], [gx - 3, 0.3, 17.2], [0, 0, 2, 1]); }
    // stacks, dust collector and pipes on the roof and the back wall
    for (const sx of [-24, -20.5]) K.tube('rust', [sx, H, -9], [sx, H + 11, -9], 0.75, 0.68, 12, { s: 3 }); K.tube('foil', [22, H + 1, 12], [22, H + 6, 12], 1.4, 1.4, 12, { caps: true }); K.tube('foil', [22, H - 1, 12], [22, H + 1, 12], 0.3, 1.4, 12); K.tube('foil', [22, H + 5, 12], [32, H + 5, 12], 0.4, 0.4, 8);
    for (let i = 0; i < 5; i++) K.tube('rust', [-30 + i * 14, 0, -17.3], [-30 + i * 14, H - 0.6, -17.3], 0.16, 0.16, 6);
    // the offices
    K.push(43, 0, 7, 0); const of = { storeys: 3, sh: 3.4, plinth: 0.8, top: 0.7, wall: ['brick', '#a39c8c', 2.4], seams: false, board: 0.16, broken: 0.2, graffiti: 0.1 }, h2 = shell(C, 14, 20, of, { s: [['w', 3.2], ['s', 3.4], ['w', 3.2], ['w', 3.2]], n: rep(4, [['w', 3.4]]), e: rep(6, [['w', 3.3]]), w: [['x', 20]] }, (o.seed ?? 9) + 11); flatRoof(C, 14, 20, h2, 0.5, r); K.pop();
    return { w: 72, d: 34, h: H, kind: 'factory', parts: PARTS.factory };
  });
}
