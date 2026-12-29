// big-houses.js - residential buildings over several cells of the map editor. Each: (kit, { w, d, fl, r }) draws round (0, 0), w x d kit units, front towards +y, `fl` storeys: the roof with the
// flag (row `top` in map-assets.js) lies at topOf(fl). Looks only; size, storeys and health come from map-assets.js / map-data.js.
import { noteDoor } from './house-door.js';
import { FL, topOf, FRONT, BACK, LEFT, RIGHT, ROUND, CLAY, LIGHT, TILE, CLOTHS, face, win, windows, wing, roofLife, arcade, shop, bay, balcony, arch, diamond, awning, M, mt, shade, pick, fq, fb, solar, antenna, vent } from './arch-kit.js';
import * as PL from './world-plants.js';
import * as PR from './world-props.js';

const SHUT = ['#3f6a7a', '#7a4a2e', '#4f6a48', '#2f5a6a', '#8a5a34'];
const doorAt = (k, f, u, col = '#6b4526', w = 20, h = 40) => { noteDoor(k, f, u, w / 2, 2, h * 0.72, 1.6, col); mt(M.sandstone); arch(k, f, u, 0, w + 8, h + 7, 0.7, '#e2d3b0'); mt(M.woodOld); arch(k, f, u, 2, w, h, 1.2, col); mt(M.none); fq(k, f, u - 0.5, 2, u + 0.5, h * 0.8, 1.5, '#2a1a10'); mt(M.sandstone); fb(k, f, u, 0, w + 10, 2.4, 7, '#c9b48c'); };

export const BIG = {
  /** A house round a court: quiet walls outside, arcades, a pool and trees within. */
  riad(k, { w, d, fl, r }) {
    const t = 58, wall = pick(r, LIGHT), sh = pick(r, SHUT), tile = pick(r, TILE), o = { bands: 1, para: 8 };
    for (const [x, y, a, b] of [[0, d / 2 - t / 2, w, t], [0, -d / 2 + t / 2, w, t], [w / 2 - t / 2, 0, t, d - 2 * t], [-w / 2 + t / 2, 0, t, d - 2 * t]]) wing(k, x, y, a, b, fl, wall, o);
    const F = ROUND.map((fi) => face(0, 0, w, d, fi)); for (const fi of ROUND) windows(k, F[fi], fi === FRONT ? 1 : 0, fl, r, { arch: true, shut: r() < 0.6 ? sh : null, w: 13, h: 25, pitch: 40, gap: 0.2, skip: (u, s) => s === 0 && r() < 0.5 });
    doorAt(k, F[FRONT], 0, pick(r, ['#2f5a6a', '#6b4526']), 26, 46); for (const s of [-1, 1]) bay(k, F[FRONT], s * w * 0.27, 6, 30, 38);
    const iw = w - 2 * t, id = d - 2 * t; mt(M.paving); k.box(0, 0, iw, id, 0, 1.2, '#d8c6a0'); // the court
    for (let s = 0; s < fl; s++) for (const [x0, y0, x1, y1] of [[-iw / 2 + 5, id / 2 - 9, iw / 2 - 5, id / 2 - 9], [-iw / 2 + 5, -id / 2 + 9, iw / 2 - 5, -id / 2 + 9], [iw / 2 - 9, -id / 2 + 9, iw / 2 - 9, id / 2 - 9], [-iw / 2 + 9, -id / 2 + 9, -iw / 2 + 9, id / 2 - 9]]) arcade(k, x0, y0, x1, y1, 4, FL - 4, 5, wall, { z: s ? topOf(s) : 0, col: 5 });
    for (let s = 1; s <= fl; s++) { mt(M.concreteFloor); for (const q of [-1, 1]) { k.box(0, q * (id / 2 - 6), iw, 12, topOf(s) - 3, 3, shade(wall, 0.9)); k.box(q * (iw / 2 - 6), 0, 12, id - 24, topOf(s) - 3, 3, shade(wall, 0.9)); } }
    mt(M.metalPaint); k.box(0, 0, 44, 30, 1.2, 4, tile); mt(M.glass); k.box(0, 0, 38, 24, 4.6, 0.8, '#4fa0a8'); mt(M.sandstone); k.frustum(0, 0, 1, 3, 2.4, 10, '#e2d3b0', 10); k.frustum(0, 0, 11, 7, 8, 2.4, '#e2d3b0', 12);
    for (const [x, y] of [[-1, -1], [1, 1]]) PL.tree(k, x * iw * 0.3, y * id * 0.28, r, 0.8); for (const [x, y] of [[1, -1], [-1, 1]]) PR.jars(k, x * iw * 0.3, y * id * 0.28, r);
    roofLife(k, 0, -d / 2 + t / 2, w, t, topOf(fl), r, 4); roofLife(k, w / 2 - t / 2, 0, t, d - 2 * t, topOf(fl), r, 1);
  },
  /** A row of clay houses that share their walls: every one with its own height and colour. */
  rowClay(k, { w, d, fl, r }) {
    const n = 4, W = w / n, tall = 1; for (let i = 0; i < n; i++) {
      const f = i === tall ? fl : Math.max(1, fl - 1 - (r() < 0.35 && fl > 2 ? 1 : 0)), wall = pick(r, CLAY), x = -w / 2 + W * (i + 0.5), dd = d - (r() < 0.5 && i !== tall ? 14 : 0), sh = pick(r, SHUT); wing(k, x, 0, W - 0.6, dd, f, wall, { mat: r() < 0.5 ? M.plaster : M.plasterOld, para: 9, merlon: r() < 0.3 });
      for (const fi of [FRONT, BACK]) { const F = face(x, 0, W, dd, fi); windows(k, F, fi === FRONT ? 1 : 0, f, r, { arch: r() < 0.5, shut: r() < 0.6 ? sh : null, w: 13, h: 23, pitch: 40 }); if (fi === FRONT) { if (i % 2) { doorAt(k, F, -W * 0.24); win(k, F, W * 0.24, 17, 14, 22, r, { shut: sh }); } else shop(k, F, 0, W * 0.6, r); if (f > 1 && r() < 0.7) bay(k, F, W * 0.2, topOf(1) + 6, 30, 38); } mt(M.woodOld); for (let u = -W / 2 + 9; u < W / 2 - 5; u += 13) fb(k, F, u, topOf(f) - 9, 3, 3, 5, '#5a3f28'); }
      if (i === 0) windows(k, face(x, 0, W, dd, LEFT), 0, f, r, { w: 13, h: 23, pitch: 44 }); if (i === n - 1) windows(k, face(x, 0, W, dd, RIGHT), 0, f, r, { w: 13, h: 23, pitch: 44 });
      roofLife(k, x, i === tall ? -dd * 0.2 : 0, W, i === tall ? dd * 0.6 : dd, topOf(f), r, 2);
    }
  },
  /** Storeys that step back, each with a planted terrace. */
  terraces(k, { w, d, fl, r }) {
    const wall = pick(r, LIGHT), sh = pick(r, SHUT), step = (d * 0.62) / fl; for (let s = 0; s < fl; s++) {
      const dd = d - step * s, ww = w - 26 * s, y = -(step * s) / 2, F = ROUND.map((fi) => face(0, y, ww, dd, fi)); wing(k, 0, y, ww, dd, s + 1, wall, { z: s ? topOf(s) : 0, para: 8 });
      for (const fi of ROUND) windows(k, F[fi], s, s + 1, r, { arch: fi === FRONT, round: true, w: fi === FRONT ? 20 : 14, h: fi === FRONT ? 34 : 24, z: fi === FRONT ? 6 : 17, pitch: fi === FRONT ? 34 : 42, sill: fi !== FRONT, skip: (u) => s === 0 && fi === FRONT && Math.abs(u) < 26 });
      if (s < fl - 1) { const py = y + dd / 2 - 9, z = topOf(s + 1); for (let x = -ww / 2 + 24; x < ww / 2 - 14; x += 34) { mt(M.clay); k.box(x, py, 24, 8, z + 1.5, 6, '#a5643c'); mt(M.leaf); for (let j = -1; j <= 1; j++) k.blob(x + j * 7, py, z + 10, 5, 5, 4.6, pick(r, ['#5d7a38', '#6f8a40', '#4f6e34']), r, 0.4, true, 0.2, 0.004); } if (r() < 0.8) { mt(M.woodOld); const px = (r() - 0.5) * ww * 0.5, L = 58, W2 = step * 0.6, qy = py - W2 / 2 - 6; for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(px + (a * L) / 2, qy + (b * W2) / 2, 2.2, 2.2, z, 30, '#6b4a2e'); for (let i = 0; i <= 8; i++) k.box(px - L / 2 + (L * i) / 8, qy, 2, W2 + 8, z + 30, 2, '#7a5a38'); } }
    }
    doorAt(k, face(0, 0, w, d, FRONT), 0, '#6b4526', 26, 44); for (const s of [-1, 1]) if (r() < 0.7) shop(k, face(0, 0, w, d, FRONT), s * w * 0.34, 44, r); void sh;
    roofLife(k, 0, -d * 0.36, w - 26 * fl, d * 0.24, topOf(fl), r, 3);
  },
  /** A fortified clan house with four corner towers. */
  kasbah(k, { w, d, fl, r }) {
    const wall = pick(r, CLAY), T = 62, low = fl - 1, inn = 34; wing(k, 0, 0, w - inn, d - inn, low, wall, { mat: M.plasterOld, merlon: true });
    wing(k, 0, 0, w * 0.46, d * 0.46, fl, shade(wall, 1.05), { z: topOf(low), mat: M.plasterOld, merlon: true });
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const x = sx * (w / 2 - T / 2), y = sy * (d / 2 - T / 2), z = topOf(low) + 22; mt(M.plasterOld); k.frustum(x, y, 0, T * 0.707, T * 0.6, z, wall, 4, { rot: 0.7854, c1: shade(wall, 1.05) }); const S = T * 0.85; for (const fi of ROUND) { const f = face(x, y, S, S, fi); mt(M.none); for (let i = -1; i <= 1; i++) { arch(k, f, i * 13, z - 30, 6, 15, 0.6, '#2a2018'); mt(M.plaster); diamond(k, f, i * 13, z - 38, 4, '#e8d8b4', 0.9); mt(M.none); } mt(M.none); fq(k, f, -2, z - 74, 2, z - 60, 2.4, '#2a2018'); } mt(M.plasterOld); for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) if (a || b) { k.box(x + a * (S / 2 - 3), y + b * (S / 2 - 3), 9, 9, z, 7, shade(wall, 1.08)); k.box(x + a * (S / 2 - 3), y + b * (S / 2 - 3), 5, 5, z + 7, 5, shade(wall, 1.08)); } }
    for (const fi of ROUND) { const f = face(0, 0, w - inn, d - inn, fi); windows(k, f, 1, low, r, { arch: true, w: 11, h: 22, pitch: 38, skip: (u) => Math.abs(u) > f.len / 2 - T + 14 }); mt(M.plaster); for (let u = -f.len / 2 + T; u < f.len / 2 - T + 6; u += 14) diamond(k, f, u, topOf(low) - 12, 5, '#e8d8b4'); windows(k, face(0, 0, w * 0.46, d * 0.46, fi), fl - 1, fl, r, { arch: true, w: 13, h: 24, pitch: 40 }); }
    mt(M.sandstone); const f = face(0, 0, w - inn, d - inn, FRONT); fb(k, f, 0, 0, 62, 76, 9, shade(wall, 1.1)); const g = face(0, 0, w - inn, d - inn + 18, FRONT); doorAt(k, g, 0, '#5a3a20', 34, 56);
  },
  /** A long block of flats: a balcony to every flat, shops at its foot. */
  slab(k, { w, d, fl, r }) {
    const wall = pick(r, ['#dfd3ba', '#d2c2a2', '#e6ddca', '#c9b592']), acc = pick(r, ['#b5653c', '#3f7080', '#8a9a5a', '#c08a3a']), F = ROUND.map((fi) => face(0, 0, w, d, fi)); wing(k, 0, 0, w, d, fl, wall, { mat: M.concrete, bands: 1, roof: '#a3957c' });
    const n = Math.round(w / 62), B = w / n; for (const fi of [FRONT, BACK]) for (let i = 0; i < n; i++) {
      const u = -w / 2 + B * (i + 0.5), stair = i % 3 === 1; for (let s = 0; s < fl; s++) {
        const z = topOf(s); if (s === 0) { if (fi === FRONT) { if (stair) { mt(M.none); fq(k, F[fi], u - 12, 2, u + 12, 42, 0.7, '#262c30'); mt(M.glass); fq(k, F[fi], u - 10, 2, u + 10, 39, 1, '#4a6470'); mt(M.concreteFloor); fb(k, F[fi], u, 44, 34, 3, 16, acc); } else shop(k, F[fi], u, B * 0.7, r); } else windows(k, face(u, 0, B, d, fi), 0, 1, r, { w: 15, h: 22, frame: '#efe8d8' }); continue; }
        if (stair) { mt(M.glass); fq(k, F[fi], u - 7, z + 6, u + 7, z + FL - 6, 0.8, '#3f5866'); continue; }
        const at = u + (i % 2 ? 1 : -1) * B * 0.2; win(k, F[fi], at, z + 4, 22, 36, r, { frame: '#efe8d8', sill: false }); balcony(k, F[fi], at, z - 1, 34, wall, { solid: (i + s) % 3 !== 0, rail: (i + s) % 2 ? acc : '#efe8d8' }); win(k, F[fi], u - (i % 2 ? 1 : -1) * B * 0.24, z + 17, 15, 23, r, { frame: '#efe8d8' });
        if (r() < 0.25) awning(k, F[fi], at, z + 46, 34, 12, pick(r, CLOTHS), 7); if (r() < 0.3) { mt(M.metalPaint); fb(k, F[fi], u - (i % 2 ? 1 : -1) * B * 0.24, z + 4, 11, 8, 5, '#cfcabd'); }
      }
    }
    for (const fi of [LEFT, RIGHT]) { windows(k, F[fi], 0, fl, r, { pitch: 52, frame: '#efe8d8' }); mt(M.metalPaint); fq(k, F[fi], -d * 0.08, topOf(1), d * 0.08, topOf(fl) - 2, 0.5, acc); }
    for (let i = 1; i < n; i += 3) { const x = -w / 2 + B * (i + 0.5); mt(M.concrete); k.box(x, -d * 0.2, 34, 30, topOf(fl), 26, wall); mt(M.concreteFloor); k.box(x, -d * 0.2, 37, 33, topOf(fl) + 26, 2.6, '#efe8d8'); } roofLife(k, 0, d * 0.2, w * 0.96, d * 0.5, topOf(fl), r, Math.round(w / 70), { modern: r() < 0.5 });
  },
  /** Flats on all four sides of a green court, with a gateway. */
  courtBlock(k, { w, d, fl, r }) {
    const t = 72, wall = pick(r, ['#d9c5a0', '#e4d8c0', '#cdb089']), foot = shade(wall, 0.8), acc = pick(r, SHUT), at = [[0, d / 2 - t / 2, w, t], [0, -d / 2 + t / 2, w, t], [w / 2 - t / 2, 0, t, d - 2 * t], [-w / 2 + t / 2, 0, t, d - 2 * t]]; at.forEach(([x, y, a, b], i) => wing(k, x, y, a, b, i === 0 ? fl : fl - (i > 1 ? 1 : 0), wall, { bands: 2 }));
    for (const fi of ROUND) { const f = face(0, 0, w, d, fi), top = fi === LEFT || fi === RIGHT ? fl - 1 : fl; mt(M.sandstone); fb(k, f, 0, 0, f.len, FL - 4, 1.6, foot); const g = face(0, 0, w + 3.2, d + 3.2, fi); if (fi === FRONT) { for (const s of [-1, 1]) for (const q of [0.2, 0.38]) shop(k, g, s * w * q, w * 0.13, r); mt(M.none); arch(k, g, 0, 0, 46, 54, 0.6, '#241c16', true); } else windows(k, g, 0, 1, r, { arch: true, round: true, w: 20, h: 32, z: 6, pitch: 44 }); windows(k, f, 1, top, r, { shut: acc, w: 15, h: 28, z: 13, pitch: 42 }); for (let s = 1; s < top; s++) for (const u of [-0.32, 0.32]) if (r() < 0.8) (r() < 0.5 ? bay(k, f, u * f.len, topOf(s) + 6, 32, 38) : balcony(k, f, u * f.len, topOf(s) + 5, 40, wall)); }
    const iw = w - 2 * t, id = d - 2 * t; mt(M.sand); k.box(0, 0, iw, id, 0, 1, '#a99a62'); mt(M.paving); k.box(0, 0, 16, id, 1, 0.6, '#d8c6a0'); k.box(0, 0, iw, 16, 1, 0.5, '#d8c6a0'); for (const [x, y, A, B, fi] of [[0, -d / 2 + t / 2, w, t, FRONT], [0, d / 2 - t / 2, w, t, BACK], [-w / 2 + t / 2, 0, t, d, RIGHT], [w / 2 - t / 2, 0, t, d, LEFT]]) { const lim = (fi === FRONT || fi === BACK ? iw : id) / 2 - 12; windows(k, face(x, y, A, B, fi), 0, fi === RIGHT || fi === LEFT ? fl - 1 : fl, r, { w: 14, h: 26, pitch: 38, skip: (u) => Math.abs(u) > lim }); }
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) PL.tree(k, sx * iw * 0.27, sy * id * 0.27, r, 0.9); roofLife(k, 0, -d / 2 + t / 2, w, t, topOf(fl), r, 5); for (const s of [-1, 1]) roofLife(k, s * (w / 2 - t / 2), 0, t, d - 2 * t, topOf(fl - 1), r, 2);
  },
  /** A tower of flats. */
  tower(k, { w, d, fl, r }) {
    const wall = pick(r, ['#e2d8c4', '#cfc0a2', '#d8cdb8']), acc = pick(r, ['#3f7080', '#b5653c', '#6f7d4a']); wing(k, 0, 0, w, d, 1, shade(wall, 0.85), { mat: M.concrete }); wing(k, 0, 0, w - 22, d - 22, fl, wall, { z: topOf(1), mat: M.concrete, bands: 1, para: 12 });
    for (const fi of ROUND) { const f = face(0, 0, w - 22, d - 22, fi), g = face(0, 0, w, d, fi); if (fi === FRONT) { mt(M.glass); fq(k, g, -w * 0.32, 4, w * 0.32, 44, 0.8, null, ['#22303a', '#22303a', '#4a6876', '#40586a']); mt(M.steel); for (let i = -3; i <= 3; i++) fb(k, g, i * w * 0.1, 4, 1.6, 40, 1.6, '#4a5054'); mt(M.concreteFloor); fb(k, g, 0, 46, w * 0.5, 4, 22, acc); } else windows(k, g, 0, 1, r, { w: 18, h: 24 }); mt(M.metalPaint); for (const s of [-1, 1]) fb(k, f, s * 6, topOf(1), 5, topOf(fl) - topOf(1), 3, acc); for (let s = 1; s < fl; s++) for (const q of [-1, 1]) { win(k, f, q * f.len * 0.3, topOf(s) + 4, 26, 38, r, { frame: '#efe8d8', sill: false }); balcony(k, f, q * f.len * 0.3, topOf(s) - 1, f.len * 0.34, wall, { solid: s % 2 === 0, rail: '#efe8d8' }); } }
    const z = topOf(fl); mt(M.concrete); k.box(-w * 0.18, -d * 0.18, 44, 40, z, 30, wall); mt(M.concreteFloor); k.box(-w * 0.18, -d * 0.18, 48, 44, z + 30, 3, '#efe8d8'); antenna(k, -w * 0.18, -d * 0.18, z + 33, r); solar(k, w * 0.2, -d * 0.24, z + 1.5, r); vent(k, -w * 0.26, d * 0.24, z + 1.5, r);
  },
  /** A tall house of clay with white bands, as in the old towns of the south. */
  clayTower(k, { w, d, fl, r }) {
    const wall = pick(r, ['#a87448', '#b27f50', '#9c6a42']), white = '#efe4cc', step = 5; for (let s = 0; s < fl; s++) {
      const W = w - step * s, D = d - step * s, z = s ? topOf(s) : 0; mt(s ? M.plasterOld : M.mudbrick); if (!s) k.box(0, 0, w + 3, d + 3, 0, 10, shade(wall, 0.7)); k.box(0, 0, W, D, z, topOf(s + 1) - z, wall, 0, shade(wall, 0.9));
      mt(M.plaster); k.box(0, 0, W + 1.4, D + 1.4, topOf(s + 1) - 6, 3.4, white); for (const fi of ROUND) { const f = face(0, 0, W, D, fi); for (let u = -W / 2 + 6; u < W / 2 - 2; u += 9) diamond(k, f, u, topOf(s + 1) - 11, 3, white, 0.5); if (s) { const n = 3; for (let i = 0; i < n; i++) { const u = (i - 1) * f.len * 0.3; win(k, f, u, z + 9, 12, 21, r, { frame: white, cross: true, sill: false }); mt(M.plaster); arch(k, f, u, z + 33, 14, 9, 0.5, white, true); mt(M.glass); arch(k, f, u, z + 34, 10, 6.5, 0.9, pick(r, ['#c8502c', '#3f8a9a', '#d8a030', '#5a8a4a']), true); } } else if (fi !== FRONT) { mt(M.none); for (const u of [-0.25, 0.25]) fq(k, f, u * f.len - 3, 32, u * f.len + 3, 42, 0.6, '#241a12'); } }
    }
    doorAt(k, face(0, 0, w, d, FRONT), 0, '#5a3a20', 26, 44); const z = topOf(fl), W = w - step * fl; mt(M.plaster); k.box(0, 0, W - 1, W - 1, z, 1.5, white); for (const s of [-1, 1]) { k.box(0, s * (W / 2 - 1.5), W, 3, z, 8, white); k.box(s * (W / 2 - 1.5), 0, 3, W, z, 8, white); } for (const a of [-1, 1]) for (const b of [-1, 1]) { k.box(a * (W / 2 - 4), b * (W / 2 - 4), 8, 8, z + 8, 6, white); k.frustum(a * (W / 2 - 4), b * (W / 2 - 4), z + 14, 4, 0.5, 9, white, 4, { rot: 0.7854 }); }
    mt(M.plasterOld); k.box(-W * 0.2, -W * 0.2, W * 0.36, W * 0.36, z, 28, wall); mt(M.plaster); k.box(-W * 0.2, -W * 0.2, W * 0.38, W * 0.38, z + 28, 4, white);
  },
};
