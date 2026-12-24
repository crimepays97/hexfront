// arch-kit.js - the parts the large houses and public buildings are put together from (big-houses.js, public-houses.js, plaza-models.js): wings with their storeys, windows, arches, arcades,
// domes, awnings, gates. Drawn into a world kit (world-kit.js) in kit units (Q field units each), x to the right, the front of a building towards +y. A storey is 58 high, a man 35.
import { M } from './world-mats.js';
import { mt, shade, vary, pick, mixc } from './world-kit.js';
import { mkFace, fp, fq, fb, tank, antenna, acUnit, dish, solar, vent, hatch } from './world-house.js';

export const FL = 58, topOf = (fl) => 2 + fl * FL;
export const RIGHT = 0, LEFT = 1, FRONT = 2, BACK = 3, ROUND = [RIGHT, LEFT, FRONT, BACK];
export const CLAY = ['#c79a68', '#b98654', '#d3ad7c', '#bd9064', '#cfa377'], LIGHT = ['#e8dcc2', '#ded0b2', '#efe6d2', '#d9c8a6'], STONE = ['#cdb58c', '#c2a87c', '#d6c19a'];
export const TILE = ['#2e8a9a', '#2f6f9a', '#3a8f7c'], CLOTHS = [['#b5452f', '#ece0c4'], ['#3f6a7a', '#ece0c4'], ['#7a8a3a', '#ece0c4'], ['#c8a24a', '#f0e6cc'], ['#8a4a6a', '#e6dcc0'], ['#b5702c', '#ece0c4']];
const DARK = '#232a30', WOOD = '#6b4a2e', TRIM = '#e2d3b0', GLASS = [['#1f2c38', '#1f2c38', '#3a5666', '#314856'], ['#2a2c2c', '#2a2c2c', '#4a5a5e', '#3f4c50']];

export const face = (x, y, w, d, fi) => mkFace(x, y, w, d, fi, 0, 0);
/** The outline of an arch on a wall: w wide, h high, pointed (the eastern kind) or round. */
export const archPts = (f, u, z, w, h, out, round = false) => {
  const H = w / 2, rise = Math.min(h * 0.55, round ? H : H * 1.15), s = z + h - rise, pts = [fp(f, u - H, z, out), fp(f, u + H, z, out)], n = 4;
  const at = (q) => (round ? [Math.cos(q * 1.5708), Math.sin(q * 1.5708)] : [1 - q * q * 0.62 - q * 0.38, Math.sin(q * 1.5708) * 0.86 + q * 0.14]);
  for (let i = 0; i <= n; i++) { const [a, b] = at(i / n); pts.push(fp(f, u + H * a, s + rise * b, out)); }
  for (let i = n - 1; i >= 0; i--) { const [a, b] = at(i / n); pts.push(fp(f, u - H * a, s + rise * b, out)); }
  return pts;
};
export const arch = (k, f, u, z, w, h, out, col, round) => { const p = archPts(f, u, z, w, h, out, round); k.fan(p, col, [f.cx, f.cy, z + h / 2]); };

/** One window. o: arch, round, frame, shut (colour of the shutters), sill, glass 0/1, bars. */
export function win(k, f, u, z, w, h, r, o = {}) {
  const frame = o.frame ?? TRIM, g = r() < 0.06 ? ['#e8b860', '#e8b860', '#ffdc9a', '#ffdc9a'] : GLASS[o.glass ?? 0];
  mt(o.fm ?? M.woodPaint); if (o.arch) { arch(k, f, u, z - 2, w + 5, h + 5, 0.5, frame, o.round); mt(M.glass); arch(k, f, u, z, w, h, 0.9, g[2], o.round); fq(k, f, u - w / 2, z, u + w / 2, z + h * 0.45, 1.1, null, g); }
  else { fq(k, f, u - w / 2 - 2, z - 2, u + w / 2 + 2, z + h + 2, 0.5, frame); mt(M.glass); fq(k, f, u - w / 2, z, u + w / 2, z + h, 0.9, null, g); }
  mt(M.woodPaint); if (o.cross !== false) { fq(k, f, u - 0.6, z, u + 0.6, z + h * (o.arch ? 0.92 : 1), 1.3, frame); fq(k, f, u - w / 2, z + h * 0.5, u + w / 2, z + h * 0.5 + 1.1, 1.3, frame); }
  if (o.sill !== false) { mt(M.sandstone); fb(k, f, u, z - 3.6, w + 7, 2.2, 3.4, shade(frame, 0.94)); }
  if (o.shut) { mt(M.woodPaint); for (const s of [-1, 1]) { const a = r() < 0.8; if (a) fb(k, f, u + s * (w / 2 + 5), z - 1, 7.4, h + 2, 1.2, o.shut); } }
}
/** Rows of windows on a side of a wing: storeys s0 .. s1 - 1. skip(u, s): leave this one out. */
export function windows(k, f, s0, s1, r, o = {}) {
  const pitch = o.pitch ?? 36, n = Math.max(1, Math.floor((f.len - 14) / pitch)), bay = (f.len - 14) / n;
  for (let s = s0; s < s1; s++) for (let i = 0; i < n; i++) { const u = (i + 0.5) * bay - (f.len - 14) / 2; if (o.skip?.(u, s) || r() < (o.gap ?? 0.08)) continue; win(k, f, u, 2 + s * FL + (o.z ?? 17), o.w ?? 15, o.h ?? 25, r, o); }
}
/** A part of a building: a plinth, the body, a cornice at every storey (o.bands) and a flat roof with its parapet. o.merlon: battlements. */
export function wing(k, x, y, w, d, fl, wall, o = {}) {
  const z = o.z ?? 0, h = topOf(fl) - z, m = o.mat ?? M.plaster; mt(m);
  if (!z) k.box(x, y, w + 2.4, d + 2.4, 0, 8, shade(wall, 0.72)); k.box(x, y, w, d, z, h, wall, 0, shade(wall, 0.88));
  if (o.bands) { mt(M.sandstone); for (let s = 1; s < fl + (o.bands === 2 ? 1 : 0); s++) if (topOf(s) > z) k.box(x, y, w + 2.6, d + 2.6, topOf(s) - 1.4, 2.8, o.band ?? shade(wall, 1.12)); }
  roof(k, x, y, w, d, topOf(fl), wall, o);
}
export function roof(k, x, y, w, d, z, wall, o = {}) {
  const ph = o.para ?? 9, th = 3.4, c = o.cap ?? shade(wall, 1.1); mt(M.roofFlat); k.box(x, y, w - 1, d - 1, z, 1.5, o.roof ?? shade(wall, 0.84));
  mt(o.mat ?? M.plaster); for (const s of [-1, 1]) { k.box(x, y + s * (d / 2 - th / 2), w, th, z, ph, shade(wall, 0.97)); k.box(x + s * (w / 2 - th / 2), y, th, d - 2 * th, z, ph, shade(wall, 0.97)); k.box(x, y + s * (d / 2 - th / 2), w + 1.6, th + 1.6, z + ph, 1.6, c); k.box(x + s * (w / 2 - th / 2), y, th + 1.6, d - 2 * th, z + ph, 1.6, c); }
  if (o.merlon) for (const [L, along] of [[w, 1], [d, 0]]) { const n = Math.max(2, Math.round(L / 17)); for (const s of [-1, 1]) for (let i = 0; i <= n; i++) { const u = (i / n - 0.5) * (L - 5); if (!along && (i === 0 || i === n)) continue; const mx = along ? x + u : x + s * (w / 2 - th / 2), my = along ? y + s * (d / 2 - th / 2) : y + u; k.box(mx, my, along ? 7 : th, along ? th : 7, z + ph + 1.6, 6, c); k.box(mx, my, along ? 3.6 : th, along ? th : 3.6, z + ph + 7.6, 3, c); } }
}
/** Things on a flat roof, at random places inside the rectangle; free: a spot that stays empty (the flag). */
export function roofLife(k, x, y, w, d, z, r, n, o = {}) {
  const P = { steel: '#6f7478', walls: CLAY, trim: TRIM, wood: WOOD, cloth: ['#b5452f', '#e6dcc0'] }, done = [];
  for (let i = 0; i < n; i++) for (let t = 0; t < 8; t++) {
    const [fn, rad] = pick(r, o.modern ? [[acUnit, 11], [solar, 13], [vent, 5], [acUnit, 11], [hatch, 8]] : [[tank, 13], [dish, 10], [vent, 5], [solar, 13], [acUnit, 11], [antenna, 11]]), px = x + (r() - 0.5) * (w - 2 * rad - 10), py = y + (r() - 0.5) * (d - 2 * rad - 10);
    if (w < 2 * rad + 10 || d < 2 * rad + 10 || done.some((q) => Math.hypot(q[0] - px, q[1] - py) < q[2] + rad + 3)) continue;
    done.push([px, py, rad]); fn(k, px, py, z + 1.5, r, P); break;
  }
}
/** A half dome (or onion: tall) of rings with a finial. */
export function dome(k, x, y, z, R, h, col, o = {}) {
  const n = o.seg ?? 16, N = 6, at = (t) => (o.onion ? R * (Math.cos(t * 1.5708) * 0.86 + Math.sin(t * Math.PI) * 0.24) : R * Math.cos(t * 1.5708)); mt(o.mat ?? M.plaster);
  if (o.drum) { k.frustum(x, y, z, R * 1.02, R * 1.02, o.drum, o.drumCol ?? shade(col, 0.95), n, { cap: false }); mt(M.glass); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832; k.box(x + Math.cos(a) * R * 1.01, y + Math.sin(a) * R * 1.01, 1.4, R * 0.26, z + o.drum * 0.22, o.drum * 0.56, '#2a3c46', a); } mt(M.sandstone); k.frustum(x, y, z + o.drum, R * 1.08, R * 1.08, 2, TRIM, n); mt(o.mat ?? M.plaster); z += o.drum + 1; }
  for (let i = 0; i < N; i++) { const a = at(i / N), b = i === N - 1 ? 0.6 : at((i + 1) / N), z0 = z + h * Math.sin((i / N) * 1.5708), z1 = z + h * Math.sin(((i + 1) / N) * 1.5708); k.frustum(x, y, z0, a, b, z1 - z0, shade(o.ring && i % 2 ? o.ring : col, 0.9 + 0.04 * i), n, { cap: false }); }
  if (o.tip !== 0) { mt(M.metalPaint); const g = '#c9a24a', t = o.tip ?? R * 0.35; k.frustum(x, y, z + h - 0.5, 1.4, 1.1, t, g, 6); k.blob(x, y, z + h + t * 0.45, 2.2, 2.2, 2.2, g, null, 0, true); }
  if (o.stars) { mt(M.glass); for (let j = 1; j < 3; j++) for (let i = 0; i < 6; i++) { const t = j * 0.27, a = (i / 6) * 6.2832 + j * 0.5, q = at(t) * 1.012; k.blob(x + Math.cos(a) * q, y + Math.sin(a) * q, z + h * Math.sin(t * 1.5708), 1.9, 1.9, 1.9, '#7ec8c8', null, 0, true); } }
}
/** An open row of arches from (x0, y0) to (x1, y1), t thick: round columns, the wall over the arches, and a cornice. */
export function arcade(k, x0, y0, x1, y1, n, h, t, col, o = {}) {
  const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L, B = L / n, z0 = o.z ?? 0, cw = o.col ?? 7, P = (u, v, z) => [x0 + ux * u - uy * v, y0 + uy * u + ux * v, z0 + z], a = Math.atan2(uy, ux), rise = Math.min(h * 0.42, B * 0.55), spring = h - rise - 7, N = 6, H = (B - cw) / 2, cc = o.columns ?? shade(col, 1.12);
  for (let i = 0; i <= n; i++) { const p = P(i * B, 0, 0); mt(M.sandstone); if (o.square) k.box(p[0], p[1], cw, t, z0, spring + 1, cc, a); else { k.box(p[0], p[1], cw + 2, Math.min(t, cw + 2), z0, 3, shade(cc, 0.85), a); k.frustum(p[0], p[1], z0 + 3, cw * 0.42, cw * 0.36, spring - 6, cc, 10, { cap: false }); k.box(p[0], p[1], cw + 1.5, t, z0 + spring - 3, 4, cc, a); } }
  mt(o.mat ?? M.plaster);
  for (let i = 0; i < n; i++) for (let j = 0; j < N; j++) {
    const m = (i + 0.5) * B, c = (q) => { const s = Math.abs(q * 2 - 1), e = 1 - s; return [m - H + 2 * H * q, spring + rise * Math.min(1, Math.sin(e * 1.5708) * 0.86 + e * 0.14)]; }, [u0, a0] = c(j / N), [u1, a1] = c((j + 1) / N);
    for (const s of [-1, 1]) k.quad(P(u0, (s * t) / 2, a0), P(u1, (s * t) / 2, a1), P(u1, (s * t) / 2, h), P(u0, (s * t) / 2, h), col, P((u0 + u1) / 2, 0, (a0 + h) / 2));
    k.quad(P(u0, -t / 2, a0), P(u1, -t / 2, a1), P(u1, t / 2, a1), P(u0, t / 2, a0), shade(col, 0.72), P(m, 0, h * 2));
  }
  for (let i = 0; i <= n; i++) { const p = P(i * B, 0, 0); k.box(p[0], p[1], cw, t, z0 + spring + 0.8, h - spring - 0.8, col, a); }
  mt(M.sandstone); const c = P(L / 2, 0, 0); k.box(c[0], c[1], L + cw + 2, t + 2.4, z0 + h, 2.6, o.cap ?? shade(col, 1.12), a);
}
/** A striped awning over a wall: from z down to z - drop, dep out. */
export function awning(k, f, u, z, w, dep, cols, drop = 9) {
  mt(M.cloth); const n = Math.max(3, Math.round(w / 9)); for (let i = 0; i < n; i++) { const a = u - w / 2 + (w * i) / n, b = a + w / n, c = cols[i % 2], low = [f.cx, f.cy, z - 40]; k.quad(fp(f, a, z, 0.6), fp(f, b, z, 0.6), fp(f, b, z - drop, dep), fp(f, a, z - drop, dep), c, low); k.quad(fp(f, a, z - drop, dep), fp(f, b, z - drop, dep), fp(f, b, z - drop - 4, dep), fp(f, a, z - drop - 4, dep), shade(c, 0.88), [f.cx, f.cy, z]); }
  mt(M.woodOld); for (const s of [-1, 1]) { const p = fp(f, u + s * (w / 2 - 1), 0, dep - 1); k.box(p[0], p[1], 1.6, 1.6, 0, z - drop, '#6b4a2e'); }
}
/** A shop at the foot of a wall: an open dark room, a counter with goods, an awning. */
export function shop(k, f, u, w, r, cols = pick(r, CLOTHS)) {
  mt(M.none); arch(k, f, u, 2, w, 42, 0.8, '#1d1712', true); mt(M.woodPlank); fb(k, f, u, 0, w - 4, 13, 9, '#80603c', 1);
  mt(M.none); for (let i = 0, n = Math.floor(w / 7); i < n; i++) { const p = fp(f, u - w / 2 + 6 + i * 7, 14, 6); k.blob(p[0], p[1], p[2], 3, 3, 2.3, pick(r, ['#c8502c', '#d89a30', '#7f9a3a', '#a8432f', '#e0c060', '#8a4a6a']), r, 0.25, true); }
  awning(k, f, u, 50, w + 6, 22, cols);
}
/** A wooden bay with lattice (the box window of old eastern towns). */
export function bay(k, f, u, z, w, h, col = '#6b4a2e') {
  mt(M.woodOld); fb(k, f, u, z, w, h, 9, col); fb(k, f, u, z - 2.4, w + 3, 2.4, 11, shade(col, 0.8)); fb(k, f, u, z + h, w + 4, 2.4, 12, shade(col, 1.15)); mt(M.none);
  const n = Math.max(2, Math.round(w / 9)); for (let i = 0; i < n; i++) { const a = u - w / 2 + (w * (i + 0.5)) / n; fq(k, f, a - w / n / 2 + 1, z + h * 0.34, a + w / n / 2 - 1, z + h - 3, 9.3, '#2a1f16'); mt(M.woodOld); for (let j = 1; j < 4; j++) fq(k, f, a - w / n / 2 + 1, z + h * (0.34 + 0.15 * j), a + w / n / 2 - 1, z + h * (0.34 + 0.15 * j) + 1.2, 9.6, shade(col, 1.2)); fq(k, f, a - 0.6, z + h * 0.34, a + 0.6, z + h - 3, 9.6, shade(col, 1.2)); mt(M.none); }
}
export function balcony(k, f, u, z, w, col, o = {}) {
  mt(M.concreteFloor); fb(k, f, u, z, w, 2.6, 12, shade(col, 1.05)); if (o.solid) { mt(M.plaster); fb(k, f, u, z + 2.6, w, 9, 1.6, o.rail ?? col, 10.4); for (const s of [-1, 1]) fb(k, f, u + s * (w / 2 - 0.8), z + 2.6, 1.6, 9, 11, o.rail ?? col); return; }
  mt(M.steel); fb(k, f, u, z + 13, w, 1.2, 1.2, '#3a3a38', 10.8); for (let i = 0, n = Math.round(w / 4); i <= n; i++) fb(k, f, u - w / 2 + 0.5 + ((w - 1) * i) / n, z + 2.6, 0.7, 10.6, 0.7, '#3a3a38', 11); for (const s of [-1, 1]) fb(k, f, u + s * (w / 2 - 0.5), z + 13, 1, 1.2, 11.6, '#3a3a38');
}
/** A great pointed gate in a tall frame (iwan): of tiles or plain. */
export function portal(k, x, y, w, h, wall, o = {}) {
  const dep = o.dep ?? 14, f = face(x, y, w, dep, FRONT), aw = w * 0.56, ah = h * 0.74; mt(M.sandstone); k.box(x, y, w, dep, 0, h, wall, 0, shade(wall, 0.9)); k.box(x, y, w + 3, dep + 3, h, 3, shade(wall, 1.15));
  if (o.tile) { mt(M.metalPaint); fq(k, f, -w / 2 + 3, 10, w / 2 - 3, h - 3, 0.4, o.tile); const n = Math.round((h - 16) / 11); for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const z = 13 + (i * (h - 22)) / n, u = s * (w / 2 - 7); diamond(k, f, u, z + 4, 3.6, i % 2 ? '#f0e6cc' : '#c9a24a', 0.8); } mt(M.sandstone); }
  arch(k, f, 0, 2, aw + 8, ah + 7, 0.9, shade(wall, 1.12)); mt(M.none); arch(k, f, 0, 2, aw, ah, 1.3, '#2a2018'); mt(M.woodOld); arch(k, f, 0, 2, aw * 0.72, ah * 0.66, 1.7, '#6b4526'); mt(M.none); fq(k, f, -0.5, 2, 0.5, ah * 0.62, 2, '#2a1a10'); mt(M.metalPaint); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) diamond(k, f, s * aw * 0.17, 9 + i * ah * 0.13, 1.6, '#c9a24a', 2.1);
}
export const diamond = (k, f, u, z, s, col, out = 0.6) => k.quad(fp(f, u - s, z, out), fp(f, u, z - s, out), fp(f, u + s, z, out), fp(f, u, z + s, out), col, [f.cx, f.cy, z]);
/** Wide steps in front of a wall. */
export function steps(k, f, u, w, n, h, col, tread = 7) { mt(M.sandstone); for (let i = 0; i < n; i++) fb(k, f, u, 0, w, h * (n - i), tread * (i + 1), shade(col, 0.92 + 0.04 * i)); }
export const column = (k, x, y, z, h, R, col) => { mt(M.sandstone); k.box(x, y, R * 2.7, R * 2.7, z, 3, shade(col, 0.88)); k.frustum(x, y, z + 3, R, R * 0.86, h - 8, col, 12, { cap: false }); k.frustum(x, y, z + h - 5, R * 0.9, R * 1.35, 2.5, shade(col, 1.05), 12); k.box(x, y, R * 2.8, R * 2.8, z + h - 2.5, 2.5, shade(col, 1.08)); };
/** A clock on a wall. */
export function clock(k, f, u, z, R) { const disc = (q, c, out) => { const p = []; for (let i = 0; i < 16; i++) p.push(fp(f, u + Math.cos(i * 0.3927) * q, z + Math.sin(i * 0.3927) * q, out)); k.fan(p, c, [f.cx, f.cy, z]); }; mt(M.metalPaint); disc(R * 1.14, '#5a4630', 0.6); disc(R, '#f2ead6', 1); for (let i = 0; i < 12; i++) { const a = i * 0.5236; diamond(k, f, u + Math.cos(a) * R * 0.8, z + Math.sin(a) * R * 0.8, R * 0.07, '#2a2622', 1.3); } for (const [a, L, b] of [[0.9, 0.52, 0.07], [2.5, 0.74, 0.05]]) { const c = Math.cos(a), s = Math.sin(a); k.quad(fp(f, u - s * R * b, z + c * R * b, 1.5), fp(f, u + s * R * b, z - c * R * b, 1.5), fp(f, u + c * R * L + s * R * b, z + s * R * L - c * R * b, 1.5), fp(f, u + c * R * L - s * R * b, z + s * R * L + c * R * b, 1.5), '#2a2622', [f.cx, f.cy, z]); } }
/** A sign without words: a coloured board with blocks for letters. */
export function board(k, f, u, z, w, h, col, r, out = 0) { mt(M.metalPaint); fb(k, f, u, z, w, h, 2, col, out); mt(M.none); for (let x = -w / 2 + 5; x < w / 2 - 7; x += 9) if (r() > 0.15) fq(k, f, u + x, z + h * 0.25, u + x + 4 + r() * 3, z + h * 0.75, 2.2 + out, '#f4efe2'); }
export { M, mt, shade, vary, pick, mixc, mkFace, fp, fq, fb, tank, antenna, acUnit, dish, solar, vent, hatch, DARK, WOOD, TRIM };
