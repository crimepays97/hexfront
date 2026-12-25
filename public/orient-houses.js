// orient-houses.js - shops, offices and public buildings of an eastern town for the map editor (Bene 25.12.2026), drawn like public-houses.js: (kit, { w, d, fl, r }),
// kit units, front towards +y. Mud colours first, a few modern ones that go with them. No words and no real signs.
// The flag of the holder stands on the roof behind the middle (map-assets.js `top`), so that spot stays empty.
import { topOf, ROUND, FRONT, LEFT, RIGHT, CLAY, LIGHT, STONE, TILE, CLOTHS, face, win, windows, wing, roofLife, dome, arcade, awning, shop, bay, balcony, portal, diamond, steps, column, clock, arch, board, M, mt, shade, pick, fq, fb, dish, antenna, acUnit, solar, tank } from './arch-kit.js';
import * as PL from './world-plants.js';
import * as PR from './world-props.js';

const WOOD = '#6b4a2e', GOLD = '#c9a24a', DARK = '#1d1712', PANE = ['#22303a', '#22303a', '#5a7886', '#4a6876'];
/** Roof clutter left and right of the flag. */
const clutter = (k, w, d, fl, r, y = 0, o) => { for (const s of [-1, 1]) roofLife(k, s * w * 0.3, y, w * 0.34, d * 0.7, topOf(fl), r, 2, o); };
const windowsBack = (k, x, y, w, d, fl, r, o = {}) => { for (const fi of ROUND) if (fi !== FRONT) windows(k, face(x, y, w, d, fi), 0, fl, r, { arch: true, shut: o.shut, pitch: 44, ...o }); };
/** The plain house under most of them: a body that leaves `t` of the place free in front. -> { d, y, f: its front } */
function body(k, w, d, fl, r, wall, t = 0, o = {}) {
  const hd = d - t, y = -t / 2; wing(k, 0, y, w, hd, fl, wall, { mat: M.mudbrick, bands: 1, ...o }); windowsBack(k, 0, y, w, hd, fl, r, o.win);
  return { d: hd, y, f: face(0, y, w, hd, FRONT) };
}
const upper = (k, f, fl, r, o = {}) => windows(k, f, 1, fl, r, { arch: true, gap: 0, pitch: 40, ...o });
const door = (k, f, u, w = 24, h = 38, col = WOOD) => { mt(M.sandstone); arch(k, f, u, 2, w + 8, h + 6, 0.5, '#e2d3b0'); mt(M.woodOld); arch(k, f, u, 2, w, h, 1, col); };
const glazing = (k, f, u, w, h = 40) => { mt(M.glass); fq(k, f, u - w / 2, 3, u + w / 2, h, 0.9, null, PANE); mt(M.steel); for (let i = 0, n = Math.max(2, Math.round(w / 22)); i <= n; i++) fb(k, f, u - w / 2 + (w * i) / n, 2, 1.4, h, 1.6, '#5a5f62'); fb(k, f, u, h, w + 4, 2.2, 2, '#5a5f62'); };
/** A water pipe: glass foot, brass shaft, a bowl of coals, a hose. */
function hookah(k, x, y, r) {
  const g = pick(r, ['#3f7f8a', '#8a4a6a', '#4a6a9a', '#5a8a4a']); mt(M.metalPaint); k.frustum(x, y, 0, 3.6, 2, 6, g, 8); k.frustum(x, y, 6, 1, 0.8, 10, GOLD, 6); k.frustum(x, y, 16, 1.4, 2.6, 2.4, '#8a6a3a', 8); mt(M.none); k.blob(x, y, 19, 1.6, 1.6, 0.9, '#e0662a', null, 0, true); k.box(x + 4, y, 8, 0.8, 7, 0.8, '#4a2f2a');
}
function seat(k, x, y, col, a = 0) { mt(M.cloth); k.box(x, y, 13, 13, 0, 6, col, a); k.box(x - Math.cos(a) * 5, y - Math.sin(a) * 5, 3.4, 13, 6, 8, shade(col, 0.85), a); }
function table(k, x, y, col = '#7a5434') { mt(M.woodPlank); k.frustum(x, y, 0, 1.4, 1.4, 9, shade(col, 0.8), 6); k.frustum(x, y, 9, 7, 7, 1.6, col, 10); }
function parasol(k, x, y, col) { mt(M.woodOld); k.box(x, y, 1.6, 1.6, 0, 34, WOOD); mt(M.cloth); k.frustum(x, y, 30, 18, 1.5, 8, col, 8); }
/** A plain cloth on a pole (no country's). */
function pennant(k, x, y, z, col) { mt(M.steel); k.box(x, y, 1.4, 1.4, z, 34, '#cfd0cc'); mt(M.cloth); k.box(x + 8, y, 15, 0.8, z + 24, 9, col); }
function cross(k, f, u, z, s, col) { mt(M.metalPaint); fb(k, f, u, z, s * 1.5, s * 1.5, 2, '#f2ead6'); mt(M.none); fq(k, f, u - s * 0.18, z + s * 0.2, u + s * 0.18, z + s * 1.3, 2.4, col); fq(k, f, u - s * 0.55, z + s * 0.57, u + s * 0.55, z + s * 0.93, 2.4, col); }
function minaretAt(k, x, y, h, R, wall, tile) {
  mt(M.sandstone); k.box(x, y, R * 2.5, R * 2.5, 0, 14, shade(wall, 0.85)); k.frustum(x, y, 14, R, R * 0.8, h - 14, wall, 12, { cap: false }); for (const z of [h * 0.45, h * 0.78]) { k.frustum(x, y, z, R * 0.9, R * 1.5, 4, shade(wall, 1.12), 12); mt(M.woodOld); k.frustum(x, y, z + 4, R * 1.5, R * 1.5, 6, shade(wall, 0.8), 12, { cap: false }); mt(M.sandstone); }
  k.frustum(x, y, h, R * 0.62, R * 0.62, 24, wall, 10); dome(k, x, y, h + 24, R * 0.9, R * 1.6, tile, { onion: true, seg: 12, mat: M.metalPaint });
}

export const ORIENT = {
  /** A mosque: one great dome at the back, a pointed gate, two minarets. */
  mosque(k, { w, d, fl, r }) {
    const wall = pick(r, LIGHT), tile = pick(r, TILE), bw = w - 56, { d: hd, y, f } = body(k, bw, d - 8, fl, r, wall, 0, { bands: 2, merlon: true });
    dome(k, -bw * 0.22, -hd * 0.2, topOf(fl) + 1, Math.min(bw, hd) * 0.23, Math.min(bw, hd) * 0.25, tile, { drum: 18, onion: true, seg: 22, mat: M.metalPaint, stars: true });
    portal(k, 0, hd / 2 - 8, 82, topOf(fl) + 34, wall, { tile, dep: 20 }); for (const u of [-1, 1]) { win(k, f, u * bw * 0.34, 16, 20, 40, r, { arch: true }); minaretAt(k, u * (w / 2 - 15), d / 2 - 24, topOf(fl + 2), 11, wall, tile); }
    steps(k, face(0, 0, w, d - 4, FRONT), 0, 90, 2, 3, wall);
  },
  /** A minaret on its own. */
  minaret(k, { w, fl, r }) { minaretAt(k, 0, 0, topOf(fl), w * 0.3, pick(r, STONE), pick(r, TILE)); },
  /** A court of law: columns, a gable with a disc, wide steps. */
  courthouse(k, { w, d, fl, r }) {
    const wall = pick(r, STONE), st = shade(wall, 1.1), P = 34, { d: hd, y, f } = body(k, w - 8, d - 8, fl, r, wall, P, { bands: 2, mat: M.sandstone });
    upper(k, f, fl, r, { pitch: 50 }); door(k, f, 0, 30, 46); for (const u of [-w * 0.34, w * 0.34]) win(k, f, u, 16, 18, 32, r, { arch: true });
    const fy = y + hd / 2 + P - 12, n = 6, cw = w * 0.56; for (let i = 0; i < n; i++) column(k, -cw / 2 + (cw * i) / (n - 1), fy, 8, topOf(fl) - 22, 5.4, st);
    mt(M.sandstone); k.box(0, fy - 12, cw + 22, 36, 0, 8, shade(st, 0.9)); k.box(0, fy - 12, cw + 22, 36, topOf(fl) - 14, 13, st); const g = topOf(fl) - 1; k.tri([-cw / 2 - 11, fy + 6, g], [cw / 2 + 11, fy + 6, g], [0, fy + 6, g + 28], st, [0, fy - 40, g]);
    for (const s of [-1, 1]) k.quad([s * (cw / 2 + 11), fy - 30, g], [s * (cw / 2 + 11), fy + 6, g], [0, fy + 6, g + 28], [0, fy - 30, g + 28], shade(wall, 0.82), [0, fy - 12, g - 30]); diamond(k, face(0, fy + 6, cw, 1, FRONT), 0, g + 11, 8, GOLD, 1);
    steps(k, face(0, fy + 4, cw, 4, FRONT), 0, cw * 0.9, 2, 3, st); clutter(k, w, hd, fl, r, y - 8);
  },
  /** A post office: a long counter hall, red-brown shutters, sacks of mail and a box. */
  postOffice(k, { w, d, fl, r }) {
    const wall = pick(r, CLAY), acc = '#a8502f', { d: hd, y, f } = body(k, w - 8, d - 8, fl, r, wall, 26, { cap: acc });
    upper(k, f, fl, r, { shut: acc }); door(k, f, 0, 28, 38, acc); for (const u of [-w * 0.3, w * 0.3]) glazing(k, f, u, w * 0.22, 34); board(k, f, 0, 46, 64, 12, '#c8902e', r);
    const fy = y + hd / 2 + 12; mt(M.metalPaint); k.box(w * 0.4, fy, 11, 9, 8, 17, '#b5452f'); k.box(w * 0.4, fy, 12, 10, 25, 2, '#7a2a20'); mt(M.steel); k.box(w * 0.4, fy, 3, 3, 0, 8, '#4a4a48'); PR.sacks(k, -w * 0.38, fy, r); PR.cart(k, -w * 0.18, fy + 4, 0.2, r); clutter(k, w, hd, fl, r, y);
  },
  /** A bank: pale stone, barred windows, a heavy door between two columns. */
  bank(k, { w, d, fl, r }) {
    const wall = '#e3d8bd', { d: hd, y, f } = body(k, w - 8, d - 8, fl, r, wall, 16, { bands: 2, mat: M.sandstone });
    upper(k, f, fl, r, { arch: false, w: 14, h: 30, pitch: 34 }); mt(M.sandstone); fb(k, f, 0, 0, 62, 56, 7, shade(wall, 0.92)); door(k, face(0, y + 7, w - 8, hd, FRONT), 0, 30, 44, '#5a4630');
    for (const s of [-1, 1]) { column(k, s * 24, y + hd / 2 + 12, 0, 56, 4.6, '#efe8d8'); for (const u of [w * 0.24, w * 0.39]) { win(k, f, s * u, 14, 14, 28, r, { arch: false }); mt(M.steel); for (let i = -2; i <= 2; i++) fb(k, f, s * u + i * 3.2, 14, 0.8, 28, 1.8, '#2e3234'); } }
    mt(M.sandstone); k.box(0, y + hd / 2 + 8, 66, 18, 56, 6, shade(wall, 1.08)); diamond(k, face(0, y + hd / 2 + 17, 66, 1, FRONT), 0, 59, 5, GOLD, 0.8); clutter(k, w, hd, fl, r, y, { modern: true });
  },
  /** An embassy: a white house behind its wall, a guard hut and a gate. */
  embassy(k, { w, d, fl, r }) {
    const wall = '#efe6d2', T = 56, hd = d - T - 8, y = -T / 2; wing(k, 0, y, w - 60, hd, fl, wall, { bands: 2, mat: M.plaster }); for (const fi of ROUND) windows(k, face(0, y, w - 60, hd, fi), 0, fl, r, { pitch: 38, gap: 0, skip: (u, s) => fi === FRONT && s === 0 && Math.abs(u) < 24 });
    const f = face(0, y, w - 60, hd, FRONT); door(k, f, 0, 26, 40); balcony(k, f, 0, topOf(1), 70, wall);
    mt(M.mudbrick); const c = '#c79a68'; for (const s of [-1, 1]) { k.box(s * (w / 2 - 4), 0, 6, d - 8, 0, 30, c); k.box(s * (w / 4 + 14), d / 2 - 6, w / 2 - 34, 6, 0, 30, c); k.box(s * 20, d / 2 - 6, 11, 11, 0, 40, shade(c, 1.1)); }
    k.box(0, -d / 2 + 6, w - 8, 6, 0, 30, c); mt(M.steel); for (let u = -12; u <= 12; u += 4) k.box(u, d / 2 - 6, 1, 1, 0, 30, '#2e3234'); mt(M.corrugated); k.box(-w * 0.34, d / 2 - 24, 24, 22, 0, 36, '#d8d4c8'); mt(M.roofFlat); k.box(-w * 0.34, d / 2 - 24, 28, 26, 36, 3, '#6a6f68');
    for (const s of [-1, 1]) PL.palm(k, s * w * 0.4, d * 0.18, r); pennant(k, w * 0.2, y + hd / 2 - 8, topOf(fl), '#3f6a7a'); clutter(k, w - 60, hd, fl, r, y, { modern: true });
  },
  /** An office of the authorities: a concrete block with a clay ground floor, a queue rail, air conditioners. */
  ministry(k, { w, d, fl, r }) {
    const wall = '#d8d0bc', { d: hd, y, f } = body(k, w - 8, d - 8, fl, r, wall, 34, { mat: M.concrete, bands: 2, win: { arch: false, w: 18, h: 22, pitch: 36 } });
    mt(M.mudbrick); k.box(0, y, w - 6, hd + 2, 0, topOf(1) - 6, '#bd9064'); windows(k, f, 1, fl, r, { w: 18, h: 24, pitch: 34, gap: 0, frame: '#8a9298' }); glazing(k, f, 0, 52, 40); for (const s of [-1, 1]) for (const u of [0.24, 0.39]) win(k, f, s * w * u, 14, 18, 26, r, {});
    mt(M.concreteFloor); k.box(0, y + hd / 2 + 10, 76, 20, 46, 4, '#8a8f88'); for (const s of [-1, 1]) k.box(s * 34, y + hd / 2 + 17, 3, 3, 0, 46, '#8a8f88'); board(k, f, 0, topOf(1) - 4, 80, 12, '#3f6a4a', r);
    mt(M.steel); const fy = y + hd / 2 + 24; for (let x = -w * 0.34; x <= -30; x += 20) { k.box(x, fy, 2, 2, 0, 14, '#8a8f92'); k.box(x + 10, fy, 20, 1, 12, 1.4, '#8a8f92'); }
    for (const u of [-0.32, -0.12, 0.3]) acUnit(k, w * u, y + hd / 2 - 16, topOf(fl) + 1.5, r, { steel: '#8a8f92' }); pennant(k, w * 0.42, y + hd / 2 - 10, topOf(fl), '#a8432f'); antenna(k, -w * 0.4, y - hd * 0.3, topOf(fl) + 1.5, r);
  },
  /** A customs post: a small office, a red and white bar, stacked goods. */
  customs(k, { w, d, fl, r }) {
    const wall = pick(r, CLAY), W = w * 0.62, hd = d - 16, x = -w / 2 + W / 2 + 4; wing(k, x, 0, W, hd, fl, wall, { mat: M.mudbrick, bands: 1 }); for (const fi of ROUND) windows(k, face(x, 0, W, hd, fi), 0, fl, r, { pitch: 40, skip: (u, s) => fi === FRONT && s === 0 && Math.abs(u) < 26 });
    door(k, face(x, 0, W, hd, FRONT), 0); awning(k, face(x, 0, W, hd, FRONT), 0, 50, W * 0.7, 22, ['#3f6a7a', '#ece0c4']);
    const bx = x + W / 2 + 12; mt(M.concrete); k.box(bx, d * 0.24, 9, 9, 0, 22, '#8a8f88'); mt(M.metalPaint); const len = w / 2 - bx - 6; for (let i = 0; i < 7; i++) k.box(bx + 4 + (len * (i + 0.5)) / 7, d * 0.24, len / 7, 3, 17, 3.4, i % 2 ? '#f2ead6' : '#b5452f');
    for (let i = 0; i < 4; i++) PR.crate(k, w * 0.24 + (i % 2) * 22, -d * 0.32 + Math.floor(i / 2) * 22, r); PR.sacks(k, w * 0.38, -d * 0.02, r); clutter(k, W, hd, fl, r, 0);
  },
  /** A clinic: low, pale, a green cross, benches in the shade. */
  clinic(k, { w, d, fl, r }) {
    const wall = '#e8e2d2', { d: hd, y, f } = body(k, w - 8, d - 8, fl, r, wall, 34, { mat: M.plaster, cap: '#5a9a7a', win: { arch: false, w: 18, h: 20, pitch: 40 } });
    upper(k, f, fl, r, { arch: false, w: 18, h: 22 }); glazing(k, f, 0, 44, 38); for (const s of [-1, 1]) win(k, f, s * w * 0.34, 14, 20, 24, r, {}); cross(k, f, -w * 0.18, 36, 13, '#2e8a5a');
    awning(k, f, w * 0.2, 50, w * 0.26, 28, ['#5a9a7a', '#f0ece0']); const fy = y + hd / 2 + 14; mt(M.woodPlank); for (const x of [w * 0.14, w * 0.27]) k.box(x, fy, 22, 8, 7, 2.4, WOOD); PL.bush(k, -w * 0.42, fy, r); clutter(k, w, hd, fl, r, y, { modern: true });
  },
  /** A museum of old things: a tiled gate, jars and stone heads in front. */
  museum(k, { w, d, fl, r }) {
    const wall = pick(r, STONE), tile = pick(r, TILE), { d: hd, y, f } = body(k, w - 8, d - 8, fl, r, wall, 40, { mat: M.sandstone, bands: 2, merlon: true });
    portal(k, 0, y + hd / 2 - 6, 88, topOf(fl) + 20, wall, { tile, dep: 18 }); arcade(k, -w / 2 + 8, y + hd / 2 + 14, -54, y + hd / 2 + 14, 3, 48, 8, wall); arcade(k, 54, y + hd / 2 + 14, w / 2 - 8, y + hd / 2 + 14, 3, 48, 8, wall);
    mt(M.sandstone); for (const s of [-1, 1]) { k.box(s * w * 0.22, d / 2 - 12, 14, 14, 0, 16, shade(wall, 1.1)); mt(M.clay); k.frustum(s * w * 0.22, d / 2 - 12, 16, 5, 8, 10, '#b0643c', 10); k.frustum(s * w * 0.22, d / 2 - 12, 26, 8, 3, 8, '#b0643c', 10); mt(M.sandstone); }
    dome(k, -w * 0.3, y - hd * 0.15, topOf(fl) + 1, 26, 22, '#e6d8b6', { drum: 9, seg: 14 }); clutter(k, w * 0.6, hd, fl, r, y - 10);
  },
  /** A broadcasting house: concrete, dishes and a red and white mast. */
  radioStation(k, { w, d, fl, r }) {
    const wall = '#d6ccb4', { d: hd, y, f } = body(k, w - 8, d - 8, fl, r, wall, 14, { mat: M.concrete, win: { arch: false, w: 22, h: 20, pitch: 36 } });
    windows(k, f, 1, fl, r, { w: 28, h: 22, pitch: 36, gap: 0, frame: '#6a7478' }); glazing(k, f, 0, 54, 38); for (const s of [-1, 1]) win(k, f, s * w * 0.34, 14, 22, 22, r, {}); board(k, f, 0, 44, 70, 11, '#27507a', r);
    const z = topOf(fl) + 1.5, mx = -w * 0.3, my = y - hd * 0.18; mt(M.steel); for (let i = 0; i < 9; i++) { const s = 13 - i; k.box(mx, my, s, s, z + i * 14, 14, i % 2 ? '#e8e4da' : '#b5452f'); } k.box(mx, my, 1.4, 1.4, z + 126, 26, '#3a3f42');
    for (const [x, q] of [[0.22, -0.2], [0.36, 0.12]]) dish(k, w * x, y + hd * q, z, r, { steel: '#cfd0cc' }); solar(k, w * 0.14, y + hd * 0.28, z, r, {});
  },
  /** A tea house: a shaded terrace with low tables. */
  teaHouse(k, { w, d, fl, r }) {
    const wall = pick(r, CLAY), { d: hd, y, f } = body(k, w - 8, d - 8, fl, r, wall, d * 0.42);
    upper(k, f, fl, r, { shut: '#3f7f8a' }); door(k, f, -w * 0.28); for (const u of [0, w * 0.26]) win(k, f, u, 14, 24, 28, r, { arch: true });
    awning(k, f, 0, 52, w - 24, d * 0.36, ['#7a8a3a', '#ece0c4']); const fy = y + hd / 2 + d * 0.21; for (const s of [-1, 0, 1]) { table(k, s * w * 0.3, fy); for (const q of [-1, 1]) seat(k, s * w * 0.3 + q * 14, fy, pick(r, ['#b5452f', '#3f6a7a', '#c8a24a']), q > 0 ? Math.PI : 0); mt(M.metalPaint); k.frustum(s * w * 0.3, fy, 11, 2.6, 1.6, 6, GOLD, 8); }
    clutter(k, w, hd, fl, r, y);
  },
  /** A shisha bar: dim glazing, a coloured light strip, pipes and cushions under a cloth roof. */
  shishaBar(k, { w, d, fl, r }) {
    const wall = pick(r, ['#9a5a4a', '#6a4a6a', '#3f5a6a', '#8a6a48']), T = d * 0.44, { d: hd, y, f } = body(k, w - 8, d - 8, fl, r, wall, T, { mat: M.plaster });
    upper(k, f, fl, r, { glass: 1, shut: '#3a2a2a' }); door(k, f, -w * 0.32, 22, 38, '#2a1f1a'); for (const u of [-w * 0.04, w * 0.26]) { mt(M.none); arch(k, f, u, 4, 40, 42, 0.8, DARK); mt(M.glass); arch(k, f, u, 8, 30, 32, 1.2, '#7a3a5a'); }
    const neon = pick(r, ['#e05a9a', '#4ad0c0', '#e8a840']); mt(M.none); fb(k, f, 0, topOf(1) - 7, w - 30, 2.4, 2, neon); board(k, f, -w * 0.3, 44, 34, 11, '#2a1f2a', r);
    const fy = y + hd / 2 + T * 0.5; mt(M.woodOld); for (const s of [-1, 1]) for (const q of [y + hd / 2 + 3, d / 2 - 8]) k.box(s * (w / 2 - 10), q, 2.4, 2.4, 0, 46, WOOD); const roofCol = pick(r, ['#8a3a4a', '#4a3a6a']); mt(M.cloth); for (const q of [-1, 1]) k.box(0, fy + q * (T / 2 - 7), w - 14, 9, 46, 2, roofCol); mt(M.woodOld); for (let x = -w / 2 + 12; x <= w / 2 - 10; x += 26) k.box(x, fy, 2, T - 6, 44, 2, WOOD); // open above: the pipes are what tells what it is
    for (const s of [-1, 0, 1]) { const x = s * w * 0.29; mt(M.cloth); k.box(x, fy, 34, 30, 0, 1.4, '#a8432f'); hookah(k, x, fy, r); for (const q of [-1, 1]) seat(k, x + q * 15, fy - 4, pick(r, ['#c8a24a', '#5a3a6a', '#2e6a7a']), q > 0 ? Math.PI : 0); }
    for (const s of [-1, 1]) PR.lantern(k, s * (w / 2 - 14), d / 2 - 6, -s, 0, r); clutter(k, w, hd, fl, r, y);
  },
  /** A bakery: the glow of the oven, a fat chimney, flat bread on the counter. */
  bakery(k, { w, d, fl, r }) {
    const wall = pick(r, CLAY), { d: hd, y, f } = body(k, w - 8, d - 8, fl, r, wall, 28);
    upper(k, f, fl, r); door(k, f, w * 0.32); mt(M.none); arch(k, f, -w * 0.18, 8, 54, 42, 0.8, DARK, true); arch(k, f, -w * 0.18, 10, 26, 22, 1.2, '#e8782a', true); awning(k, f, -w * 0.18, 56, 66, 24, ['#b5702c', '#ece0c4']);
    const fy = y + hd / 2 + 10; mt(M.woodPlank); k.box(-w * 0.18, fy, 58, 12, 0, 12, WOOD); mt(M.clay); for (let i = 0; i < 6; i++) k.frustum(-w * 0.18 - 22 + i * 9, fy, 12, 4.6, 4, 2 + (i % 3), '#d8a85a', 8);
    mt(M.mudbrick); k.frustum(-w * 0.34, y - hd * 0.2, topOf(fl), 12, 8, 40, '#a87850', 10, { c1: '#5a4030' }); PR.sacks(k, w * 0.2, fy, r); roofLife(k, w * 0.3, y, w * 0.3, hd * 0.7, topOf(fl), r, 2);
  },
  /** A spice shop: open sacks and coloured cones in front. */
  spiceShop(k, { w, d, fl, r }) {
    const wall = pick(r, CLAY), { d: hd, y, f } = body(k, w - 8, d - 8, fl, r, wall, 36);
    upper(k, f, fl, r, { shut: '#5a7a4a' }); shop(k, f, -w * 0.2, w * 0.36, r, ['#b5452f', '#ece0c4']); shop(k, f, w * 0.22, w * 0.36, r, ['#c8a24a', '#f0e6cc']);
    const fy = y + hd / 2 + 27; for (let i = 0; i < 8; i++) { const x = -w * 0.4 + (w * 0.8 * i) / 7; mt(M.cloth); k.frustum(x, fy, 0, 7.6, 8, 9, '#b89a68', 10); mt(M.none); k.frustum(x, fy, 9, 6.8, 0.6, 9, ['#c83a24', '#e0a020', '#7a8a2a', '#a8582a', '#e0c850', '#6a2a3a'][i % 6], 10); }
    clutter(k, w, hd, fl, r, y);
  },
  /** A carpet dealer: rugs hung from the upper floor and rolled by the door. */
  carpetShop(k, { w, d, fl, r }) {
    const wall = pick(r, STONE), { d: hd, y, f } = body(k, w - 8, d - 8, fl, r, wall, 28), RUG = ['#8a2f2a', '#2f4a6a', '#a8602c', '#5a3a5a'];
    door(k, f, 0, 30, 42); for (const s of [-1, 1]) win(k, f, s * w * 0.3, 14, 24, 30, r, { arch: true });
    for (let i = 0; i < 4; i++) { const u = -w * 0.34 + (w * 0.68 * i) / 3, col = RUG[(i + (r() * 4 | 0)) % 4]; mt(M.cloth); fb(k, f, u, topOf(1) - 6, 30, 46, 1.4, col, 1); fq(k, f, u - 11, topOf(1), u + 11, topOf(1) + 34, 2.6, '#d8c090'); fq(k, f, u - 8, topOf(1) + 3, u + 8, topOf(1) + 31, 2.9, col); diamond(k, f, u, topOf(1) + 17, 6, GOLD, 3.2); }
    mt(M.woodOld); fb(k, f, 0, topOf(1) + 40, w * 0.82, 2, 3, WOOD); const fy = y + hd / 2 + 14; mt(M.cloth); for (const [x, c] of [[-0.4, 0], [-0.33, 1], [0.34, 2], [0.41, 3]]) k.frustum(w * x, fy, 0, 5, 4.6, 34, RUG[c], 10, { c1: '#d8c090' }); PR.rugStand(k, w * 0.16, fy + 4, 0, r); clutter(k, w, hd, fl, r, y);
  },
  /** A pharmacy: white front, glass, a green cross that sticks out. */
  pharmacy(k, { w, d, fl, r }) {
    const wall = pick(r, LIGHT), { d: hd, y, f } = body(k, w - 8, d - 8, fl, r, wall, 14, { mat: M.plaster, cap: '#3a7a5a' });
    upper(k, f, fl, r, { shut: '#3a7a5a' }); glazing(k, f, -w * 0.16, w * 0.44, 40); door(k, f, w * 0.28, 22, 38, '#3a7a5a'); board(k, f, -w * 0.16, 45, w * 0.44, 11, '#3a7a5a', r); cross(k, f, w * 0.42, 52, 14, '#2e9a5a'); steps(k, f, w * 0.28, 30, 2, 2, wall); clutter(k, w, hd, fl, r, y);
  },
  /** A barber: a striped pole and two chairs seen through the glass. */
  barber(k, { w, d, fl, r }) {
    const wall = pick(r, CLAY), { d: hd, y, f } = body(k, w - 8, d - 8, fl, r, wall, 22);
    upper(k, f, fl, r, { shut: '#4a6a9a' }); glazing(k, f, -w * 0.1, w * 0.5, 38); door(k, f, w * 0.32, 22, 36, '#2f4a6a'); awning(k, f, -w * 0.1, 50, w * 0.56, 18, ['#2f4a6a', '#ece0c4']);
    const fy = y + hd / 2 + 6; mt(M.metalPaint); for (let i = 0; i < 8; i++) k.frustum(w * 0.21, fy, 12 + i * 4, 2.8, 2.8, 4, ['#b5452f', '#f2ead6', '#2f4a9a', '#f2ead6'][i % 4], 8); k.blob(w * 0.21, fy, 47, 3.4, 3.4, 3.4, GOLD, null, 0, true); seat(k, -w * 0.34, y + hd / 2 + 12, '#8a2f2a', Math.PI / 2); PL.bush(k, w * 0.43, fy + 6, r); clutter(k, w, hd, fl, r, y);
  },
  /** A grill restaurant: smoke hood, a spit by the door, tables under parasols. */
  grillHouse(k, { w, d, fl, r }) {
    const wall = pick(r, ['#c8784a', '#d3ad7c', '#b86a4a']), T = d * 0.4, { d: hd, y, f } = body(k, w - 8, d - 8, fl, r, wall, T);
    upper(k, f, fl, r, { shut: '#7a3a2a' }); shop(k, f, -w * 0.24, w * 0.34, r, ['#b5452f', '#ece0c4']); glazing(k, f, w * 0.1, w * 0.24, 36); door(k, f, w * 0.36, 22, 38); board(k, f, w * 0.1, 44, w * 0.3, 12, '#a8432f', r);
    const fy = y + hd / 2 + 16; mt(M.steel); k.box(-w * 0.42, fy, 14, 14, 0, 9, '#3a3a38'); k.box(-w * 0.42, fy, 1.4, 1.4, 9, 34, '#9a9a98'); mt(M.clay); k.frustum(-w * 0.42, fy, 14, 3.4, 6.4, 24, '#8a4a28', 10);
    for (const s of [0, 1]) { const x = w * (0.04 + s * 0.3), ty = d / 2 - 22; table(k, x, ty); seat(k, x - 14, ty, '#7a5434'); seat(k, x + 14, ty, '#7a5434', Math.PI); parasol(k, x, ty, pick(r, ['#b5452f', '#c8a24a', '#3f6a7a'])); }
    mt(M.corrugated); k.box(-w * 0.32, y - hd * 0.2, 28, 22, topOf(fl), 14, '#8a8f88'); roofLife(k, w * 0.3, y, w * 0.3, hd * 0.7, topOf(fl), r, 2, { modern: true });
  },
  /** A phone shop: a modern glass front in an old clay house. */
  phoneShop(k, { w, d, fl, r }) {
    const wall = pick(r, CLAY), { d: hd, y, f } = body(k, w - 8, d - 8, fl, r, wall, 16);
    upper(k, f, fl, r); mt(M.concrete); fb(k, f, 0, 0, w - 26, 50, 3, '#e8e8e4'); const g = face(0, y + 3, w - 8, hd, FRONT); glazing(k, g, -w * 0.12, w * 0.46, 38); glazing(k, g, w * 0.27, w * 0.18, 38); const col = pick(r, ['#2f6fb0', '#c8402c', '#7a3aa0']); board(k, g, 0, 40, w - 32, 13, col, r, 1);
    for (const s of [-1, 1]) acUnit(k, s * w * 0.3, y, topOf(fl) + 1.5, r, { steel: '#8a8f92' }); dish(k, w * 0.14, y - hd * 0.28, topOf(fl) + 1.5, r, { steel: '#cfd0cc' });
    mt(M.metalPaint); fb(k, f, w * 0.44, topOf(1) + 6, 12, 26, 2, col, 3);
  },
  /** A goldsmith: barred windows full of gold, a wooden bay above. */
  goldsmith(k, { w, d, fl, r }) {
    const wall = pick(r, STONE), { d: hd, y, f } = body(k, w - 8, d - 8, fl, r, wall, 18, { bands: 2, mat: M.sandstone });
    bay(k, f, 0, topOf(1) + 8, w * 0.4, 34); for (const s of [-1, 1]) win(k, f, s * w * 0.36, topOf(1) + 12, 14, 28, r, { arch: true }); door(k, f, 0, 24, 40, '#4a3420');
    for (const s of [-1, 1]) { const u = s * w * 0.27; mt(M.none); arch(k, f, u, 8, w * 0.26, 38, 0.8, DARK); mt(M.metalPaint); for (let i = -2; i <= 2; i++) for (const z of [15, 27]) diamond(k, f, u + i * w * 0.042, z, 3, i % 2 ? '#e8c860' : GOLD, 1.2); mt(M.steel); for (let i = -3; i <= 3; i++) fb(k, f, u + i * w * 0.036, 9, 0.8, 32, 2, '#2e3234'); }
    awning(k, f, 0, 56, w * 0.78, 16, [GOLD, '#7a2a2a']); clutter(k, w, hd, fl, r, y);
  },
  /** A car workshop: two open gates, tyres, a car on the yard. */
  garage(k, { w, d, fl, r }) {
    const wall = pick(r, CLAY), T = d * 0.36, { d: hd, y, f } = body(k, w - 8, d - 8, fl, r, wall, T);
    for (const u of [-w * 0.24, w * 0.14]) { mt(M.none); fq(k, f, u - w * 0.16, 2, u + w * 0.16, 44, 0.8, DARK); mt(M.corrugated); fb(k, f, u, 36, w * 0.34, 9, 2, '#8a9298'); }
    door(k, f, w * 0.41, 18, 34); board(k, f, -w * 0.05, 50, w * 0.6, 12, '#27507a', r); if (fl > 1) upper(k, f, fl, r);
    const fy = y + hd / 2 + T * 0.55; PR.tyrePile(k, -w * 0.42, fy, r); PR.barrel(k, w * 0.4, fy - 8, r); PR.barrel(k, w * 0.33, fy + 2, r); PR.carWreck(k, -w * 0.18, fy + 4, 0.15, r); PR.crate(k, w * 0.16, fy, r); tank(k, -w * 0.32, y - hd * 0.2, topOf(fl) + 1.5, r, { steel: '#6f7478' });
  },
  /** A hotel: a tall pale house with balconies over a clay arcade. */
  hotel(k, { w, d, fl, r }) {
    const wall = pick(r, LIGHT), acc = pick(r, ['#b5653c', '#3f7f8a']), { d: hd, y, f } = body(k, w - 8, d - 8, fl, r, wall, 30, { mat: M.plaster, cap: acc, win: { arch: false, w: 16, h: 24, pitch: 38 } });
    for (let s = 1; s < fl; s++) for (const u of [-0.34, -0.12, 0.12, 0.34]) { win(k, f, u * w, topOf(s) + 6, 16, 32, r, { arch: true }); balcony(k, f, u * w, topOf(s), 34, wall, { solid: s % 2 === 0, rail: acc }); }
    arcade(k, -w / 2 + 8, y + hd / 2 + 24, w / 2 - 8, y + hd / 2 + 24, Math.max(3, Math.round(w / 60)), 50, 8, '#c79a68'); mt(M.concreteFloor); k.box(0, y + hd / 2 + 12, w - 10, 26, 50, 3, '#c79a68'); door(k, f, 0, 30, 42); board(k, f, 0, topOf(fl) - 16, w * 0.3, 14, acc, r);
    for (const s of [-1, 1]) PL.palm(k, s * w * 0.44, d / 2 - 8, r); clutter(k, w, hd, fl, r, y, { modern: true });
  },
  /** A row of small shops under one arcade. */
  shopRow(k, { w, d, fl, r }) {
    const wall = pick(r, CLAY), { d: hd, y, f } = body(k, w - 8, d - 8, fl, r, wall, 30, { merlon: true });
    upper(k, f, fl, r, { shut: pick(r, ['#3f7f8a', '#5a7a4a', '#a8502f']) }); const n = Math.round(w / 76), B = (w - 20) / n; for (let i = 0; i < n; i++) shop(k, f, -(w - 20) / 2 + B * (i + 0.5), B * 0.7, r, CLOTHS[(i + (r() * 6 | 0)) % CLOTHS.length]);
    const fy = y + hd / 2 + 24; for (let i = 0; i < n; i++) (i % 2 ? PR.baskets : PR.jars)(k, -(w - 20) / 2 + B * (i + 0.5) + 14, fy, r); clutter(k, w, hd, fl, r, y);
  },
};
