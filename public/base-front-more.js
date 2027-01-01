// base-front-more.js - more buildings and the small scenes between them for the front rows of base-front.js (Bene 23.12.2026: no building
// twice in a row). Per faction five further compounds and eleven small scenes, and the Cartel boss's gate. Looks only.
// Same frame as base-front.js: fn(k, c, y, L, r), c = { B back, w, h, A team colour, fx, f front line }; x to the field, y along the row, z up.
// k.unit(key, x, y, angle) places the real model of a unit or soldier ('man:tf') where the front row supports it (not in the performance mode).
import { post, fence, palm, win, rows, car, flagPole, lamp, barrel, crate, tyre, dishOn, lattice, bags, bench, AE, KR, CA, krStar, caArch, caRoof, caBush, pick } from './base-front.js';

export const unit = (k, key, x, y, ang = 0, toy = null) => { if (k.unit) k.unit(key, x, y, ang); else toy?.(); };
export const man = (k, w, x, y, ang = 0) => unit(k, 'man:' + w, x, y, ang, () => { k.box(x, y, 5, 8, 2, 13, '#2a2e30'); k.box(x, y, 7, 11, 15, 13, '#59604a'); k.cyl(x, y, 3.4, 28, 7, '#c79b78'); });
export const tree = (k, x, y, h, col = '#4f7340', trunk = '#6b5136') => { k.cyl(x, y, 2.4, 2, h * 0.45, trunk); for (let i = 0; i < 3; i++) k.cyl(x + (i - 1) * 2, y + (i % 2) * 3 - 1.5, h * (0.2 - i * 0.035), 2 + h * (0.38 + i * 0.2), h * 0.24, i % 2 ? '#5b8548' : col); };
export const fir = (k, x, y, h) => { k.cyl(x, y, 2, 2, h * 0.3, '#5a4330'); for (let i = 0; i < 4; i++) k.pyr(x, y, h * (0.46 - i * 0.085), h * (0.46 - i * 0.085), 2 + h * (0.2 + i * 0.19), h * 0.27, i % 2 ? '#2f4a34' : '#38573c'); };
export const birch = (k, x, y, h) => { k.cyl(x, y, 1.8, 2, h * 0.75, '#e4e2d8'); for (let i = 1; i < 4; i++) k.cyl(x, y, 1.9, 2 + h * 0.17 * i, 1.6, '#3a3a34'); for (let i = 0; i < 4; i++) k.cyl(x + Math.cos(i * 1.7) * 5, y + Math.sin(i * 1.7) * 5, 6.5, 2 + h * (0.6 + i * 0.09), h * 0.14, i % 2 ? '#7fa055' : '#6c8e46'); };
export const table = (k, x, y, L, W, col = '#8a6a3c') => { k.box(x, y, L, W, 14, 1.6, col); for (const s of [-1, 1]) for (const t of [-1, 1]) k.box(x + s * (L / 2 - 1.5), y + t * (W / 2 - 1.5), 1.6, 1.6, 2, 12, '#4a4a44'); };
export const umbrella = (k, x, y, col, z = 2) => { k.cyl(x, y, 0.8, z, 34, '#c9ccd0'); k.pyr(x, y, 34, 34, z + 32, 8, col); };
export const chair = (k, x, y, col = '#d8d6cc') => { k.box(x, y, 7, 7, 8, 1.4, col); k.box(x - 3, y, 1.4, 7, 9, 9, col); for (const s of [-1, 1]) k.box(x, y + s * 3, 6, 1, 2, 6, '#4a4a44'); };
export const string = (k, x, y0, y1, z, cols) => { const n = 12; for (let i = 0; i <= n; i++) { const t = i / n, y = y0 + (y1 - y0) * t, dz = -6 * Math.sin(t * Math.PI); k.box(x, y, 2.2, 2.2, z + dz - 1, 2.6, cols[i % cols.length]); } k.box(x, (y0 + y1) / 2, 0.5, Math.abs(y1 - y0), z - 2, 0.5, '#26241f'); for (const y of [y0, y1]) post(k, x, y, 2, z, '#4a4a44', 1); };

// =====================================================================================================================
// TERRA FIRMA
// =====================================================================================================================
const AEGIS = [
  function clinic(k, c, y, L) { // the field hospital: two white wings, a glazed entry, ambulances at the door, a roof pad
    const hx = c.B + 58, W = L * 0.86; k.box(hx, y - W * 0.22, 96, W * 0.52, 2, 92, AE.WHT); k.box(hx - 8, y + W * 0.27, 80, W * 0.42, 2, 62, AE.CON);
    k.box(hx, y - W * 0.22, 100, W * 0.52 + 4, 94, 4, AE.CON2); k.box(hx - 8, y + W * 0.27, 84, W * 0.42 + 4, 64, 4, AE.CON2);
    rows(k, hx + 48, y - W * 0.22, W * 0.46, 16, 2, 5, 12, 16, 42, AE.GLS, AE.WHT); rows(k, hx + 32, y + W * 0.27, W * 0.36, 30, 1, 4, 11, 14, 0, AE.GLS);
    k.box(hx + 48.8, y - W * 0.22, 0.8, W * 0.5, 82, 6, '#2f6fb5'); k.box(hx + 56, y - W * 0.22, 18, 44, 40, 2.4, AE.WHT); for (const s of [-1, 1]) post(k, hx + 63, y - W * 0.22 + s * 19, 2, 39, AE.STL, 1.2);
    k.cyl(hx - 4, y - W * 0.22, 26, 98, 1.2, AE.ASPH); k.box(hx - 4, y - W * 0.3, 26, 4, 99.2, 0.3, AE.WHT); k.box(hx - 4, y - W * 0.14, 26, 4, 99.2, 0.3, AE.WHT); k.box(hx - 4, y - W * 0.22, 4, 20, 99.2, 0.3, AE.WHT);
    for (let i = 0; i < 4; i++) c.fx.blink(hx - 4 + (i % 2 ? 26 : -26), y - W * 0.22 + (i > 1 ? 26 : -26), 100, '#ffd75a', i);
    unit(k, 'med', c.f - 30, y + W * 0.14, 1.571); unit(k, 'med', c.f - 30, y + W * 0.4, 1.571); man(k, 'tf', c.f - 42, y - W * 0.3, 0.4); man(k, 'tf', c.f - 34, y - W * 0.22, -2.4);
    bench(k, c.f - 12, y - W * 0.42); tree(k, c.B + 16, y + L * 0.44, 56); tree(k, c.f - 14, y - L * 0.45, 48);
  },
  function airOps(k, c, y, L) { // air operations: a slim control tower with its glass cab, a low ops building, a wind sock and a radar
    const tx = c.B + 70; k.box(tx, y - L * 0.2, 30, 30, 2, 150, AE.CON); for (let i = 1; i < 6; i++) win(k, tx + 15, y - L * 0.2, i * 24, 8, 10, AE.GLS);
    k.cyl(tx, y - L * 0.2, 26, 152, 5, AE.STL); k.box(tx, y - L * 0.2, 40, 40, 157, 26, AE.GLS2); for (let a = 0; a < 8; a++) k.box(tx + Math.cos(a * 0.785) * 21, y - L * 0.2 + Math.sin(a * 0.785) * 21, 1.6, 1.6, 157, 26, AE.DRK);
    k.box(tx, y - L * 0.2, 48, 48, 183, 4, AE.WHT); lattice(k, tx, y - L * 0.2, 36, 6, AE.STL); c.fx.blink(tx, y - L * 0.2, 242, '#ff4a2a', 0); c.fx.rotor(tx, y - L * 0.2, 200, 40, 1.1, 'arm');
    k.box(c.B + 50, y + L * 0.2, 88, L * 0.42, 2, 46, AE.WHT); k.box(c.B + 50, y + L * 0.2, 92, L * 0.42 + 4, 48, 3, AE.CON2); rows(k, c.B + 94, y + L * 0.2, L * 0.36, 16, 1, 5, 10, 18, 0, AE.GLS, AE.CON);
    k.box(c.B + 30, y + L * 0.28, 24, 30, 51, 9, AE.CON2); dishOn(k, c.B + 66, y + L * 0.1, 51, 12); dishOn(k, c.B + 30, y + L * 0.36, 60, 8);
    post(k, c.f - 14, y + L * 0.4, 2, 66, AE.STL, 1.2); for (let i = 0; i < 4; i++) k.cyl(c.f - 14, y + L * 0.4 + 6 + i * 6, 4.4 - i * 0.7, 62, 6, i % 2 ? '#f0ead8' : '#e8762a');
    unit(k, 'hmr', c.f - 36, y + L * 0.22, 1.571); man(k, 'tf', c.f - 20, y - L * 0.2, 0); fence(k, c.f - 6, y - L * 0.46, y + L * 0.34, 2, 18);
  },
  function sports(k, c, y, L) { // the sports ground: a basketball court with its hoops, a rig of pull-up bars and weights under a canopy
    const px = c.f - 74; k.box(px, y - L * 0.14, 100, L * 0.6, 2, 1.2, '#b06a3c'); k.box(px, y - L * 0.14, 90, L * 0.54, 3.2, 0.3, '#c47c4a');
    k.box(px, y - L * 0.14, 1.4, L * 0.54, 3.5, 0.2, AE.WHT); k.cyl(px, y - L * 0.14, 12, 3.5, 0.3, AE.WHT); k.cyl(px, y - L * 0.14, 10.6, 3.8, 0.2, '#c47c4a');
    for (const s of [-1, 1]) { const hy = y - L * 0.14 + s * L * 0.27; post(k, px, hy + s * 6, 2, 46, AE.STL, 1.4); k.box(px, hy + s * 2, 22, 1.6, 40, 14, AE.WHT); k.cyl(px, hy - s * 3, 5, 40, 0.8, '#e8762a'); }
    k.cyl(px + 16, y - L * 0.2, 3.2, 3, 6, '#d9702a'); man(k, 'tf', px - 14, y - L * 0.22, 1.2); man(k, 'tf', px + 6, y - L * 0.02, -1.9); man(k, 'tf', px + 20, y - L * 0.3, 1.9);
    const gy = y + L * 0.33; for (const s of [-1, 1]) for (const t of [-1, 1]) post(k, c.B + 46 + s * 26, gy + t * 30, 2, 40, AE.DRK, 1.6); k.box(c.B + 46, gy, 62, 70, 42, 3, AE.OLV);
    for (let i = 0; i < 3; i++) { k.box(c.B + 34 + i * 14, gy, 2, 44, 30, 1.6, AE.STL); tyre(k, c.B + 34 + i * 14, gy + 30); }
    for (let i = 0; i < 4; i++) { k.cyl(c.f - 14, gy - 18 + i * 12, 4.4, 2, 8, AE.DRK); k.box(c.f - 14, gy - 18 + i * 12, 2, 2, 10, 3, AE.STL); }
    bench(k, c.B + 14, y - L * 0.3); bench(k, c.B + 14, y - L * 0.08);
  },
  function messHall(k, c, y, L, r) { // the mess: a long hall with a curved roof, tables under umbrellas, a smoking grill and a cold store
    const hx = c.B + 40, W = L * 0.84; k.box(hx, y, 66, W, 2, 40, AE.CON); for (let i = 0; i < 6; i++) { const a = (i / 6) * 1.4; k.box(hx, y, 70 * Math.cos(a), W + 4, 42 + 20 * Math.sin(a), 20 * (Math.sin(a + 0.233) - Math.sin(a)) + 0.6, i % 2 ? AE.WHT : AE.CON2); }
    rows(k, hx + 33, y, W - 14, 14, 1, 7, 14, 18, 0, AE.GLS, AE.WHT); k.box(hx + 33.6, y, 1, 24, 2, 34, AE.DRK); k.cyl(hx - 14, y - W * 0.3, 3.6, 62, 24, AE.STL); c.fx.steam(hx - 14, y - W * 0.3, 90, 1);
    for (let i = 0; i < 3; i++) { const ty = y - L * 0.3 + i * L * 0.3, tx = c.f - 46; table(k, tx, ty, 16, 34); for (const s of [-1, 1]) bench(k, tx + s * 13, ty); umbrella(k, tx, ty, i % 2 ? AE.TAN : AE.OLV); man(k, 'tf', tx - 17, ty + 6, 0); if (i !== 1) man(k, 'tf', tx + 17, ty - 7, 3.14); }
    k.box(c.f - 14, y + L * 0.44, 14, 22, 12, 10, AE.DRK); post(k, c.f - 14, y + L * 0.44 - 8, 2, 10, AE.STL); post(k, c.f - 14, y + L * 0.44 + 8, 2, 10, AE.STL); c.fx.steam(c.f - 14, y + L * 0.44, 28, 2); man(k, 'tf', c.f - 30, y + L * 0.44, 0.2);
    k.box(c.B + 18, y + L * 0.46, 30, 18, 2, 30, AE.WHT); k.box(c.B + 34, y + L * 0.46, 1.4, 10, 2, 24, AE.STL);
  },
  function workshop(k, c, y, L, r) { // vehicle maintenance: an open steel hall, a HUM-R on the lift, tool walls, tyres, a gantry
    const hx = c.B + 60, W = L * 0.84; for (const s of [-1, 1]) for (const t of [-1, 0, 1]) post(k, hx + s * 46, y + t * (W / 2 - 4), 2, 62, AE.STL, 2);
    k.prism(hx, y, 104, W + 6, 64, 16, AE.CON2); k.box(hx + 46, y, 3, W, 60, 4, A_(c)); k.box(hx - 46, y, 3, W, 2, 56, AE.CON);
    for (let j = 0; j < 9; j++) { const yy = y - W * 0.44 + j * W * 0.11; k.box(hx - 43, yy, 2, 6, 24 + (j % 3) * 6, 14, j % 2 ? '#b02a2a' : AE.DRK); }
    k.box(hx - 34, y, 10, W * 0.7, 2, 14, AE.DRK); k.box(hx - 34, y, 12, W * 0.72, 16, 1.6, AE.STL);
    for (const s of [-1, 1]) post(k, hx + 6 + s * 20, y - W * 0.22 - 24, 2, 34, '#c9a52c', 2.2);
    unit(k, 'hmr', hx + 8, y - W * 0.22, 0); unit(k, 'hmr', hx + 10, y + W * 0.24, 0.12);
    man(k, 'tf', hx - 18, y - W * 0.02, -1.2); man(k, 'tf', hx + 38, y + W * 0.4, -2.2);
    for (let i = 0; i < 3; i++) for (let j = 0; j <= i % 2 + 1; j++) tyre(k, c.f - 14, y - L * 0.42 + i * 17, 2 + j * 5.2);
    for (let i = 0; i < 3; i++) barrel(k, c.f - 12, y + L * 0.3 + i * 12, i % 2 ? '#4d6a8a' : '#7a7752'); crate(k, c.f - 30, y + L * 0.44, 14, 2, '#9a7440');
  },
];
function A_(c) { return c.A; }

const AEGIS_IN = [
  (k, c, y, L) => { const x = c.f - 60; k.box(x, y, 60, L * 0.7, 2, 1, AE.CON2); k.box(x - 8, y, 14, 34, 3, 26, '#6f7175'); k.box(x - 0.6, y, 0.8, 26, 12, 14, '#b08d4f'); for (const s of [-1, 1]) { flagPole(k, c, x - 8, y + s * 28, 92, s + 1.7); tree(k, c.B + 24, y + s * L * 0.3, 52); } bench(k, x + 24, y); man(k, 'tf', x + 14, y - 12, 3.14); },
  (k, c, y, L) => { const x = c.f - 20; k.box(x, y - 26, 22, 22, 2, 34, AE.TAN); k.box(x, y - 26, 26, 26, 36, 3, AE.DRK); win(k, x + 11, y - 26, 20, 14, 10, AE.GLS); post(k, x, y - 12, 2, 18, AE.STL, 2); for (let i = 0; i < 6; i++) k.box(x, y - 8 + i * 9, 2.6, 9, 17, 2.6, i % 2 ? AE.WHT : '#c0392b'); bags(k, x + 2, y + L * 0.36, 12, 36); man(k, 'tf', x - 10, y + 4, 0); lamp(k, c.B + 30, y, 56); },
  (k, c, y) => { for (const s of [-1, 1]) { const gy = y + s * 26; k.box(c.B + 50, gy, 54, 30, 4, 26, AE.OLV); for (let i = 0; i < 6; i++) k.box(c.B + 78, gy - 10 + i * 4, 0.8, 2, 10, 14, AE.DRK); k.cyl(c.B + 36, gy, 3, 30, 14, AE.STL); tyre(k, c.B + 82, gy); k.box(c.B + 96, gy + s * 4, 36, 1.4, 2, 1.4, '#1a1a18'); } c.fx.steam(c.B + 36, y - 26, 46, 0.7); barrel(k, c.f - 24, y - 8, '#b02a2a'); barrel(k, c.f - 24, y + 6, '#b02a2a'); },
  (k, c, y) => { for (let i = 0; i < 3; i++) { const by = y - 30 + i * 30; k.box(c.B + 44, by, 24, 22, 2, 40, i % 2 ? '#3f7f8f' : '#4a8a9a'); k.box(c.B + 44, by, 26, 24, 42, 3, AE.WHT); k.box(c.B + 56.4, by, 0.8, 12, 2, 32, AE.CON2); k.box(c.B + 57, by - 3, 0.6, 1.4, 18, 3, AE.DRK); } k.box(c.f - 46, y, 20, 70, 2, 14, AE.CON2); for (let i = 0; i < 4; i++) { k.cyl(c.f - 46, y - 24 + i * 16, 2, 16, 4, AE.STL); } man(k, 'tf', c.f - 28, y + 10, 3.14); },
  (k, c, y) => { const x = c.B + 60; for (const s of [-1, 1]) for (const t of [-1, 1]) post(k, x + s * 16, y + t * 16, 2, 74, AE.STL, 1.8); for (const z of [26, 50]) { k.box(x, y, 34, 1.4, z, 1.4, AE.STL); k.box(x, y, 1.4, 34, z, 1.4, AE.STL); } k.cyl(x, y, 26, 76, 40, AE.WHT); k.cyl(x, y, 27, 90, 4, A_(c)); k.pyr(x, y, 42, 42, 116, 10, AE.CON2); k.cyl(x + 20, y, 1.6, 2, 76, '#4d6a8a'); for (let i = 0; i < 3; i++) crate(k, c.f - 30, y - 20 + i * 18, 13, 2, '#7a7752'); },
  (k, c, y, L) => { const x = c.f - 22; bags(k, x, y, 14, 52); for (const s of [-1, 1]) bags(k, x - 16, y + s * 28, 30, 12); k.box(x - 16, y, 34, 58, 22, 3, '#7a7752'); for (const s of [-1, 1]) post(k, x - 30, y + s * 26, 2, 22, '#4a4a44', 1.4); k.box(x - 4, y, 16, 3, 19, 2.4, AE.DRK); man(k, 'tf', x - 16, y, 0); c.fx.blink(x - 30, y + 26, 28, '#ffd070', 3); tree(k, c.B + 24, y - L * 0.3, 46); tree(k, c.B + 40, y + L * 0.26, 60); },
  (k, c, y, L) => { k.box(c.f - 56, y, 96, L * 0.8, 2, 0.8, AE.ASPH); for (const s of [-1, 0, 1]) k.box(c.f - 56, y + s * L * 0.26, 84, 1.2, 2.8, 0.2, '#d6d6a8'); unit(k, 'hmr', c.f - 52, y - L * 0.13, 0); unit(k, 'mini', c.f - 56, y + L * 0.14, 0, () => car(k, c.f - 56, y + L * 0.14, AE.OLV)); for (let i = 0; i < 4; i++) k.box(c.f - 110, y - 14 + i * 9, 6, 7, 2, 11, '#6f7452'); lamp(k, c.B + 18, y - L * 0.38, 56); },
  (k, c, y, L) => { k.box(c.f - 60, y, 90, L * 0.84, 2, 1, AE.LAWN); k.box(c.f - 60, y, 90, 12, 3, 0.4, AE.CON); tree(k, c.f - 78, y - L * 0.28, 58); tree(k, c.f - 34, y + L * 0.3, 50); tree(k, c.B + 30, y, 66, '#46663a'); bench(k, c.f - 48, y - 14); bench(k, c.f - 70, y + 16); man(k, 'tf', c.f - 40, y - 16, 2.8); man(k, 'tf', c.f - 34, y + 2, -2.6); },
  (k, c, y, L) => { lattice(k, c.B + 56, y, 150, 18, AE.STL); c.fx.blink(c.B + 56, y, 174, '#ff4a2a', 1); for (const [z, s] of [[96, 1], [120, -1]]) { k.box(c.B + 56, y + s * 9, 3, 6, z, 18, AE.WHT); } dishOn(k, c.B + 88, y - L * 0.24, 2, 16); dishOn(k, c.B + 90, y + L * 0.22, 2, 12); k.box(c.f - 36, y, 34, 56, 2, 26, AE.WHT); k.box(c.f - 36, y, 36, 58, 28, 3, AE.CON2); win(k, c.f - 19, y - 14, 10, 14, 10, AE.GLS); k.box(c.f - 18.6, y + 12, 0.8, 12, 2, 22, AE.DRK); fence(k, c.f - 8, y - L * 0.4, y + L * 0.4, 2, 16); },
  (k, c, y) => { for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - (i % 2); j++) { const px = c.B + 36 + i * 34, pz = 2 + j * 18; k.box(px, y - 24 + (i % 2) * 8, 24, 24, pz, 2.4, '#8a6a3c'); crate(k, px, y - 24 + (i % 2) * 8, 19, pz + 2.4, i % 2 ? '#7a7752' : '#9a7440'); } k.box(c.f - 40, y + 28, 30, 18, 6, 12, '#d8a520'); for (const s of [-1, 1]) { tyre(k, c.f - 30, y + 28 + s * 10); tyre(k, c.f - 50, y + 28 + s * 10); post(k, c.f - 24, y + 28 + s * 6, 2, 34, AE.DRK, 1.2); } k.box(c.f - 44, y + 28, 18, 18, 30, 2, AE.DRK); man(k, 'tf', c.f - 24, y - 6, 0.5); },
  (k, c, y, L) => { for (const s of [-1, 1]) { const ly = y + s * L * 0.28; post(k, c.B + 50, ly, 2, 118, AE.STL, 2); k.box(c.B + 50, ly, 5, 30, 118, 3, AE.DRK); for (let i = -1; i <= 1; i++) { k.box(c.B + 53, ly + i * 9, 4, 7, 114, 7, AE.DRK); k.box(c.B + 55.4, ly + i * 9, 0.8, 5.6, 115, 5, '#fff4c8'); } } bags(k, c.f - 14, y, 12, L * 0.5); for (let i = 0; i < 3; i++) k.prism(c.f - 40, y - 24 + i * 24, 14, 16, 2, 11, AE.CON2); man(k, 'tf', c.f - 26, y + 6, 0.1); },
];

// =====================================================================================================================
// KRASNY VEKTOR
// =====================================================================================================================
const KRASNY = [
  function banya(k, c, y, L) { // the bath house: a log house with a steaming chimney, a plunge tub, stacked firewood, birches
    const hx = c.B + 54, W = L * 0.52; for (let i = 0; i < 9; i++) k.box(hx, y - L * 0.12, 78 + (i % 2) * 6, W + (1 - (i % 2)) * 6, 2 + i * 5.4, 5, i % 2 ? '#8a6038' : '#7c5530');
    k.prism(hx, y - L * 0.12, 98, W + 16, 50, 30, '#4a5250'); k.box(hx + 40, y - L * 0.12 + W * 0.2, 1.6, 20, 2, 34, '#3a2a1c'); win(k, hx + 40, y - L * 0.12 - W * 0.22, 18, 16, 14, '#e8c060'); k.box(hx + 41.6, y - L * 0.12 - W * 0.22, 0.6, 1.4, 18, 14, '#5a4028');
    k.box(hx - 16, y - L * 0.22, 14, 14, 54, 38, '#8a4a34'); c.fx.steam(hx - 16, y - L * 0.22, 98, 0.3);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 9 - j; i++) k.cyl(c.B + 30 + (i + j * 0.5) * 8.4, y + L * 0.34, 4, 2 + j * 7, 7.4, i % 2 ? '#a57a4a' : '#8a6038');
    k.cyl(c.f - 40, y + L * 0.1, 17, 2, 14, '#6b4a2a'); k.cyl(c.f - 40, y + L * 0.1, 14.5, 16, 0.6, '#5f9ab0'); for (const z of [5, 12]) k.cyl(c.f - 40, y + L * 0.1, 17.4, z, 1.2, '#3a3a34');
    bench(k, c.f - 14, y - L * 0.2); man(k, 'ama', c.f - 26, y - L * 0.24, 1.4); birch(k, c.f - 16, y + L * 0.4, 92); birch(k, c.f - 30, y - L * 0.42, 80); birch(k, c.B + 14, y - L * 0.44, 96);
  },
  function canteen(k, c, y, L, r) { // the soldiers' kitchen: a brick canteen with tall windows, two field kitchens and long tables
    const hx = c.B + 44, W = L * 0.84; k.box(hx, y, 74, W, 2, 70, '#9a5a42'); for (let i = 1; i < 9; i++) k.box(hx + 37.3, y, 0.6, W, 2 + i * 8, 0.6, '#7c4532'); k.box(hx, y, 80, W + 6, 72, 5, KR.PAN2);
    for (let j = 0; j < 6; j++) { const yy = y - W / 2 + (W / 6) * (j + 0.5); if (j === 2) { k.box(hx + 37.8, yy, 1, 20, 2, 40, KR.DRK); continue; } win(k, hx + 37.4, yy, 16, 14, 34, KR.GLS); k.box(hx + 38.8, yy, 0.6, 1.2, 16, 34, KR.PAN3); k.box(hx + 38.4, yy, 1.4, 18, 50.5, 4, KR.PAN3); }
    krStar(k, hx + 38, y - W * 0.08, 56, 14); for (const s of [-1, 1]) { k.box(hx - 18, y + s * W * 0.28, 16, 16, 77, 30, '#8a4a34'); c.fx.steam(hx - 18, y + s * W * 0.28, 112, s + 1); }
    for (const s of [-1, 1]) { const ky = y + s * L * 0.28, kx = c.f - 36; k.cyl(kx, ky, 11, 14, 18, KR.OLV); k.cyl(kx, ky, 12, 32, 2.4, KR.STL); k.cyl(kx - 8, ky, 2.4, 34, 20, KR.DRK); c.fx.steam(kx, ky, 40, s + 3); for (const t of [-1, 1]) tyre(k, kx, ky + t * 13); k.box(kx + 16, ky, 16, 2, 12, 2, KR.STL); }
    table(k, c.f - 24, y, 16, 52); for (const s of [-1, 1]) bench(k, c.f - 24 + s * 13, y); man(k, 'ama', c.f - 40, y - 8, 0); man(k, 'ama', c.f - 8, y + 12, 3.14); man(k, 'ama', c.f - 30, y + L * 0.14, 1.8);
  },
  function assault(k, c, y, L, r) { // the training ground: a climbing wall, a tyre run, rope frame, crawl wire and a range with targets
    k.box((c.B + c.f) / 2, y, c.f - c.B - 16, L * 0.9, 2, 0.6, '#8a7a5c');
    k.box(c.B + 40, y - L * 0.28, 6, 56, 2, 46, '#6b512c'); for (let i = 0; i < 4; i++) k.box(c.B + 43.4, y - L * 0.28, 1, 56, 6 + i * 11, 1.6, '#8a6a3c');
    for (const s of [-1, 1]) post(k, c.B + 46, y + L * 0.14 + s * 34, 2, 66, '#6b512c', 2.6); k.box(c.B + 46, y + L * 0.14, 4, 72, 68, 4, '#6b512c'); for (let i = -2; i <= 2; i++) k.cyl(c.B + 46, y + L * 0.14 + i * 13, 0.8, 18, 50, '#c2a676');
    for (let i = 0; i < 10; i++) tyre(k, c.B + 74 + (i % 2) * 15, y - L * 0.34 + i * 10);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) post(k, c.f - 40 + s * 18, y + L * 0.02 + i * 12, 2, 10, '#4a4a44', 0.8); for (const s of [-1, 1]) k.box(c.f - 40 + s * 18, y + L * 0.02 + 24, 0.5, 52, 11.6, 0.5, '#3a3a34'); for (let i = 0; i < 5; i++) k.box(c.f - 40, y + L * 0.02 + i * 12, 38, 0.5, 11.6, 0.5, '#3a3a34');
    for (let i = 0; i < 3; i++) { const ty = y + L * 0.3 + i * 17; post(k, c.f - 12, ty, 2, 26, '#6b512c', 1.2); k.box(c.f - 12, ty, 2, 13, 20, 18, '#d8d2c0'); k.box(c.f - 10.8, ty, 0.5, 6, 26, 6, KR.RED); }
    man(k, 'ama', c.B + 56, y - L * 0.22, 3.14); man(k, 'ama', c.f - 66, y + L * 0.36, 0.1); man(k, 'eli', c.f - 62, y + L * 0.16, -0.6);
  },
  function bunker(k, c, y, L) { // the command bunker: thick sloped concrete, a slit, antennas, sandbags and the banner of the company
    const bx = c.B + 70; k.box(bx, y, 100, L * 0.74, 2, 20, KR.PAN2); k.box(bx - 4, y, 86, L * 0.64, 22, 18, KR.PAN); k.box(bx - 8, y, 66, L * 0.5, 40, 14, KR.PAN2);
    k.box(bx + 39.4, y, 1.4, L * 0.44, 28, 6, '#101214'); for (let i = -3; i <= 3; i++) k.box(bx + 40, y + i * L * 0.06, 1.6, 2, 27, 8, KR.PAN3);
    k.box(bx + 51, y + L * 0.22, 2, 24, 2, 17, KR.DRK); bags(k, bx + 62, y + L * 0.02, 12, L * 0.3); bags(k, bx + 58, y - L * 0.34, 30, 12);
    for (let i = 0; i < 3; i++) { post(k, bx - 24 + i * 10, y - L * 0.16 + i * 14, 54, 40 + i * 14, KR.STL, 0.7); } c.fx.blink(bx - 4, y - L * 0.16 + 28, 124, '#ff4a2a', 2); dishOn(k, bx - 18, y + L * 0.18, 54, 13);
    k.box(bx + 4, y - L * 0.14, 20, 24, 54, 8, KR.OLV); k.cyl(bx + 8, y - L * 0.14, 3, 62, 5, KR.DRK);
    for (const s of [-1, 1]) { flagPole(k, c, c.f - 14, y + s * L * 0.4, 96, s + 2, 34, 22); } krStar(k, bx + 25.6, y, 44, 10);
    man(k, 'eli', c.f - 26, y + L * 0.14, 0); man(k, 'ama', c.f - 24, y + L * 0.3, -0.5);
  },
  function boiler(k, c, y, L, r) { // the heating plant: a brick boiler house, two banded chimneys, a coal heap and pipes on stilts
    const hx = c.B + 46; k.box(hx, y - L * 0.14, 76, L * 0.46, 2, 80, '#8a4a34'); k.prism(hx, y - L * 0.14, 80, L * 0.46 + 6, 82, 18, KR.DRK); rows(k, hx + 38, y - L * 0.14, L * 0.4, 20, 2, 4, 10, 16, 28, '#e8b860', '#5a3022');
    for (const s of [0, 1]) { const cx = c.B + 26, cy = y + L * 0.2 + s * 40, hh = 220 - s * 40; k.cyl(cx, cy, 11, 2, hh, '#a9a59a'); for (let z = hh * 0.6; z < hh; z += 24) k.cyl(cx, cy, 11.4, z, 12, KR.RED); k.cyl(cx, cy, 12.4, hh, 5, KR.DRK); c.fx.steam(cx, cy, hh + 8, s * 2); c.fx.blink(cx + 12, cy, hh - 6, '#ff4a2a', s); }
    for (let i = 0; i < 5; i++) k.pyr(c.f - 44 + (i % 2) * 14, y + L * 0.14 + i * 11, 44 - i * 3, 34, 2, 20 - i * 2, i % 2 ? '#1f2022' : '#2a2b2e');
    for (let i = 0; i < 4; i++) post(k, c.f - 14, y - L * 0.42 + i * L * 0.22, 2, 30, KR.STL, 1.8); k.box(c.f - 14, y - L * 0.09, 7, L * 0.72, 30, 7, KR.PIPE); for (let i = 0; i < 6; i++) k.box(c.f - 14, y - L * 0.4 + i * L * 0.12, 8, 3, 29.5, 8, KR.YEL);
    man(k, 'ama', c.f - 34, y - L * 0.26, -0.4); barrel(k, c.f - 40, y - L * 0.02, KR.BLU);
  },
];
const KRASNY_IN = [
  (k, c, y, L) => { for (const [dx, dy, h] of [[24, -0.3, 96], [56, 0.14, 108], [96, -0.14, 82], [128, 0.3, 90], [70, -0.36, 74]]) birch(k, c.B + dx, y + L * dy, h); bench(k, c.f - 24, y); man(k, 'ama', c.f - 40, y + 8, 0.6); },
  (k, c, y, L) => { const x = c.f - 56; post(k, x, y, 2, 96, KR.STL, 1.6); for (const a of [0, 2.1, 4.2]) { k.box(x + Math.cos(a) * 7, y + Math.sin(a) * 7, 12, 8, 92, 9, KR.PAN3, a); } k.cyl(x, y, 3, 101, 3, KR.DRK); bench(k, x + 22, y - 18); bench(k, x + 22, y + 18); fir(k, c.B + 26, y - L * 0.28, 90); fir(k, c.B + 40, y + L * 0.3, 74); },
  (k, c, y, L) => { const x = c.f - 18; k.box(x, y - 26, 18, 18, 2, 38, KR.PAN); k.pyr(x, y - 26, 24, 24, 40, 12, KR.RED); win(k, x + 9, y - 26, 20, 12, 12, KR.GLS); post(k, x, y - 12, 2, 18, KR.STL, 2); for (let i = 0; i < 6; i++) k.box(x, y - 8 + i * 9, 2.6, 9, 17, 2.6, i % 2 ? '#ffffff' : KR.RED); man(k, 'ama', x - 14, y + 16, 0); man(k, 'ama', x - 20, y - 8, 0.4); krWireLow(k, c.B + 8, y - L * 0.4, y + L * 0.4); },
  (k, c, y) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) barrel(k, c.B + 38 + i * 13, y - 16 + j * 13, (i + j) % 3 ? KR.OLV : KR.RED); for (let i = 0; i < 3; i++) barrel(k, c.B + 44 + i * 13, y - 3, KR.BLU, 19); k.box(c.B + 58, y, 64, 56, 40, 1.2, '#55603f'); for (const s of [-1, 1]) for (const t of [-1, 1]) post(k, c.B + 58 + s * 31, y + t * 27, 2, 40, '#4a4a44', 1.2); unit(k, 'btr', c.f - 46, y + 4, 1.571, () => car(k, c.f - 46, y + 4, KR.OLV, { v: true, L: 60, W: 30, hh: 16 })); },
  (k, c, y, L) => { k.box(c.f - 56, y, 100, L * 0.82, 2, 0.8, '#7f7f74'); unit(k, 'tgr', c.f - 52, y - L * 0.18, 0, () => car(k, c.f - 52, y - L * 0.18, KR.OLV)); unit(k, 'tgr', c.f - 58, y + L * 0.18, -0.1, () => car(k, c.f - 58, y + L * 0.18, KR.OLV)); man(k, 'ama', c.f - 16, y, 0); man(k, 'snk', c.f - 92, y + 10, 2.6); lamp(k, c.B + 16, y - L * 0.36, 58); },
  (k, c, y, L) => { const x = c.f - 56; k.cyl(x, y, 26, 2, 3, '#4a4438'); for (let i = 0; i < 8; i++) k.cyl(x + Math.cos(i * 0.785) * 11, y + Math.sin(i * 0.785) * 11, 3.4, 4, 4, '#8a867a'); k.pyr(x, y, 14, 14, 4, 16, '#e8762a'); k.pyr(x, y, 8, 8, 8, 18, '#ffd060'); c.fx.steam(x, y, 34, 4); for (const [dx, dy, a] of [[26, 0, 3.14], [-26, 6, 0], [0, 28, -1.57]]) { k.box(x + dx, y + dy, Math.abs(dy) > 9 ? 24 : 7, Math.abs(dy) > 9 ? 7 : 24, 2, 8, '#6b4a2a'); man(k, 'ama', x + dx, y + dy, a); } fir(k, c.B + 24, y - L * 0.34, 84); fir(k, c.B + 20, y + L * 0.32, 100); },
  (k, c, y) => { const x = c.B + 70; k.box(x, y, 54, 54, 2, 8, KR.PAN2); k.box(x, y, 38, 38, 10, 8, KR.PAN); k.box(x, y, 24, 24, 18, 34, '#6d4f3a'); k.box(x + 12.4, y, 0.8, 14, 26, 18, '#b08d4f'); for (const s of [-1, 1]) k.box(x, y + s * 4, 6, 5, 52, 16, '#7a5a34'); k.box(x, y, 8, 14, 68, 16, '#7a5a34'); k.cyl(x, y, 4, 84, 7, '#7a5a34'); k.box(x + 6, y + 10, 3, 3, 70, 30, '#5a4028'); c.fx.pulse(x + 34, y, 6, 6, 12, '#ff9b3d', 1); k.box(x + 34, y, 14, 14, 2, 4, KR.DRK); for (const s of [-1, 1]) { fir(k, c.f - 30, y + s * 40, 70); man(k, 'ama', c.f - 40, y + s * 18, 3.14); } },
  (k, c, y, L) => { for (const [dx, dy, h] of [[30, -0.32, 104], [52, 0.02, 126], [26, 0.34, 92], [92, -0.18, 82], [104, 0.24, 72]]) fir(k, c.B + dx, y + L * dy, h); k.box(c.f - 30, y, 24, 44, 2, 22, '#55603f'); k.prism(c.f - 30, y, 28, 48, 24, 12, KR.OLV); k.box(c.f - 17.8, y, 0.8, 16, 2, 18, KR.DRK); },
  (k, c, y) => { for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) k.box(c.B + 46, y - 26 + (j % 2) * 3, 60, 40, 2 + j * 6.4, 5.4, i % 2 ? KR.PAN2 : KR.PAN3); for (let i = 0; i < 5; i++) k.cyl(c.B + 24 + i * 10, y + 30, 4.4, 2, 44, KR.PIPE); const x = c.f - 40; k.box(x, y + 10, 26, 40, 8, 12, '#d8a520'); k.box(x - 6, y + 2, 14, 16, 20, 16, '#c9a52c'); win(k, x + 1, y + 2, 24, 12, 10, KR.GLS); k.box(x + 4, y + 24, 6, 6, 20, 26, '#8a6a20'); k.box(x + 12, y + 30, 26, 4, 40, 5, '#d8a520'); for (const s of [-1, 1]) k.box(x, y + 10 + s * 22, 34, 6, 2, 9, KR.DRK); man(k, 'ama', x + 18, y - 18, -0.6); },
  (k, c, y, L) => { k.box(c.f - 54, y, 68, L * 0.74, 2, 0.8, '#6c6c60'); unit(k, 'btr', c.f - 54, y - 4, 0.14, () => car(k, c.f - 54, y - 4, KR.OLV, { L: 64, W: 32, hh: 18 })); bags(k, c.f - 10, y + L * 0.3, 12, 34); man(k, 'rpg', c.f - 20, y - L * 0.34, 0); man(k, 'ama', c.f - 90, y + L * 0.28, -0.8); for (let i = 0; i < 4; i++) crate(k, c.B + 30, y - 30 + i * 17, 14, 2, KR.OLV); },
  (k, c, y, L) => { for (const s of [-1, 1]) { k.box(c.f - 34, y + s * 32, 4, 4, 2, 60, KR.STL); } k.box(c.f - 34, y, 3, 72, 34, 28, KR.RED); k.box(c.f - 32.4, y, 0.6, 66, 36, 2, '#e8d27a'); k.box(c.f - 32.4, y, 0.6, 66, 58, 2, '#e8d27a'); krStar(k, c.f - 32, y, 40, 16); k.box(c.B + 56, y, 80, L * 0.6, 2, 0.8, '#9a9e98'); for (let i = 0; i < 6; i++) man(k, 'ama', c.B + 40 + (i % 2) * 28, y - 30 + Math.floor(i / 2) * 28, 0); man(k, 'eli', c.B + 104, y, 3.14); },
];
const krWireLow = (k, x, y0, y1) => { for (let i = 0; i <= 6; i++) post(k, x, y0 + ((y1 - y0) * i) / 6, 2, 14, '#3a3a34', 0.8); for (let i = 0; i < 3; i++) k.box(x, (y0 + y1) / 2, 0.5, Math.abs(y1 - y0), 8 + i * 3.6, 0.5, '#4a4a44'); };

// =====================================================================================================================
// LA FAMILIA
// =====================================================================================================================
const CARTEL = [
  function stables(k, c, y, L) { // the stables: whitewashed boxes under tiles, a paddock with rails, hay, a rider and his horse
    const hx = c.B + 34, W = L * 0.88; k.box(hx, y, 56, W, 2, 44, CA.STU); caRoof(k, hx, y, 66, W + 8, 46, 22);
    for (let j = 0; j < 5; j++) { const yy = y - W / 2 + (W / 5) * (j + 0.5); k.box(hx + 28.6, yy, 1.4, W / 5 - 12, 2, 20, CA.WOOD); k.box(hx + 28.8, yy, 1.2, W / 5 - 12, 22, 12, '#2a1c10'); k.box(hx + 30, yy, 5, 4, 24, 9, j % 2 ? '#6b4426' : '#3a2a1c'); k.box(hx + 33, yy, 5, 3, 29, 4, j % 2 ? '#6b4426' : '#3a2a1c'); }
    for (const s of [-1, 1]) { for (let i = 0; i <= 4; i++) post(k, c.f - 74 + i * 17, y + s * L * 0.36, 2, 17, CA.WOOD2, 1.4); for (const z of [9, 16]) k.box(c.f - 40, y + s * L * 0.36, 68, 1.4, z, 1.8, CA.WOOD2); }
    for (const z of [9, 16]) k.box(c.f - 6, y, 1.4, L * 0.72, z, 1.8, CA.WOOD2); for (let i = 0; i <= 8; i++) post(k, c.f - 6, y - L * 0.36 + i * L * 0.09, 2, 17, CA.WOOD2, 1.4);
    unit(k, 'man:gur', c.f - 36, y - L * 0.12, 1.2); unit(k, 'man:gur', c.f - 52, y + L * 0.18, -2.4); man(k, 'uzi', c.f - 16, y + L * 0.02, 3.14);
    for (let i = 0; i < 3; i++) k.cyl(c.B + 70, y + L * 0.3 + i * 13 - 13, 7, 2 + (i === 1 ? 10 : 0), 11, '#d9b850'); k.box(c.f - 66, y - L * 0.3, 26, 9, 2, 7, '#6b4a2a'); k.box(c.f - 66, y - L * 0.3, 22, 6, 9, 0.6, '#5f9ab0');
  },
  function warehouse(k, c, y, L) { // "Frutas del Sol": the fruit warehouse with a loading dock, pallets of crates and a truck
    const hx = c.B + 42, W = L * 0.84; k.box(hx, y, 70, W, 2, 58, '#d9702a'); k.prism(hx, y, 76, W + 6, 60, 18, '#8a3a26'); k.box(hx + 35.6, y - W * 0.18, 1.4, 44, 2, 38, '#3a2a1c'); for (let i = 1; i < 6; i++) k.box(hx + 36.6, y - W * 0.18, 0.6, 44, 2 + i * 6, 0.8, '#5a4028');
    k.box(hx + 36, y + W * 0.24, 1, 62, 30, 20, CA.WHT); k.cyl(hx + 37, y + W * 0.12, 6, 36, 1, CA.YEL); for (let i = 0; i < 4; i++) k.box(hx + 37, y + W * 0.2 + i * 9, 0.8, 6, 36, 8, i % 2 ? '#2e7a4a' : '#c0392b');
    k.box(hx + 46, y - W * 0.02, 20, W * 0.9, 2, 8, '#a99c7e');
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2 + (i % 2); j++) { const px = c.f - 40 + (j % 2) * 3, py = y - L * 0.38 + i * 22; crate(k, px, py, 16, 2 + j * 16, i % 2 ? '#9a7440' : '#b08a4a'); for (let n = 0; n < 4; n++) k.cyl(px - 4 + (n % 2) * 8, py - 4 + (n > 1 ? 8 : 0), 3.4, 18 + j * 16, 4, i % 3 === 0 ? '#e8902a' : i % 3 === 1 ? '#d8c03a' : '#7aa03a'); }
    unit(k, 'nar', c.f - 38, y + L * 0.24, 1.571, () => car(k, c.f - 38, y + L * 0.24, CA.WHT, { v: true, pickup: true, L: 56 })); man(k, 'uzi', c.f - 18, y - L * 0.06, 0.4); man(k, 'smu', hx + 52, y - W * 0.18, 0); man(k, 'smu', c.f - 56, y - L * 0.22, -1.6);
  },
  function partyVilla(k, c, y, L, r) { // the party house: a two-storey villa with a roof terrace, DJ, speakers, string lights and a hot tub
    const hx = c.B + 44, W = L * 0.74; k.box(hx, y, 74, W, 2, 56, '#f2c4b0'); k.box(hx, y, 78, W + 4, 58, 3, CA.STU); for (let j = 0; j < 4; j++) { const yy = y - W / 2 + (W / 4) * (j + 0.5); caArch(k, hx + 37.4, yy, 20, 38, 2, j === 1 ? CA.TURQ2 : CA.BLK); }
    k.box(hx - 14, y, 40, W * 0.7, 61, 40, '#f7e2b8'); caRoof(k, hx - 14, y, 48, W * 0.7 + 8, 101, 18); for (const s of [-1, 0, 1]) win(k, hx + 6, y + s * W * 0.2, 70, 14, 18, CA.TURQ2);
    for (let i = 0; i <= 14; i++) post(k, hx + 38, y - W / 2 + (W / 14) * i, 61, 10, CA.STU, 1); k.box(hx + 38, y, 2.4, W, 71, 1.8, CA.STU);
    for (const s of [-1, 1]) { umbrella(k, hx + 22, y + s * W * 0.3, s > 0 ? CA.PINK : CA.TURQ, 61); man(k, s > 0 ? 'uzi' : 'smu', hx + 28, y + s * W * 0.16, s); }
    const fx0 = c.f - 34; k.box(fx0, y, 16, 42, 2, 16, '#1d1814'); for (const s of [-1, 1]) { k.box(fx0, y + s * 34, 14, 16, 2, 38, '#17191a'); k.cyl(fx0 + 7.4, y + s * 34, 5, 12, 1, '#55595b'); k.cyl(fx0 + 7.4, y + s * 34, 4, 26, 1, '#55595b'); } for (let i = -1; i <= 1; i++) c.fx.blink(fx0 + 9, y + i * 14, 16, i ? '#ff4ab0' : '#4ae0ff', i + 2); man(k, 'smu', fx0 - 14, y, 0);
    string(k, c.f - 12, y - L * 0.46, y + L * 0.46, 50, ['#ffd070', '#ff7ab0', '#7ae0ff', '#a0ff8a']); man(k, 'uzi', c.f - 14, y - 16, 3.6); man(k, 'sic', c.f - 8, y + 20, 2.6); man(k, 'bos', c.f - 58, y + L * 0.36, 0.2);
    k.cyl(c.f - 56, y - L * 0.38, 18, 2, 12, CA.STU2); k.cyl(c.f - 56, y - L * 0.38, 15, 14, 0.6, '#6ad0e0'); c.fx.steam(c.f - 56, y - L * 0.38, 20, 5);
  },
  function club(k, c, y, L, r) { // the family's night club: a windowless front with neon arches, a red carpet, velvet ropes and a sports car
    const hx = c.B + 48, W = L * 0.8; k.box(hx, y, 80, W, 2, 76, '#3a2440'); k.box(hx, y, 84, W + 4, 78, 5, '#2a1a30'); k.box(hx + 41, y, 2, W * 0.34, 2, 48, '#17101c'); caArch(k, hx + 42.4, y, 30, 46, 2, '#8a2040');
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const yy = y + s * (W * 0.24 + i * W * 0.14); k.box(hx + 40.8, yy, 1, 3, 12, 46, i % 2 ? '#4ae0ff' : '#ff4ab0'); k.box(hx + 40.8, yy + 6, 1, 3, 18, 34, i % 2 ? '#ff4ab0' : '#4ae0ff'); }
    k.box(hx + 42, y, 3, W * 0.5, 56, 14, '#17101c'); for (let i = -4; i <= 4; i++) { k.box(hx + 43.8, y + i * 9, 0.8, 5.6, 58, 10, i % 2 ? '#ffd060' : '#ff4ab0'); } c.fx.pulse(hx + 45, y, 68, 8, 8, '#ff4ab0', 1); c.fx.blink(hx + 44, y - W * 0.3, 70, '#4ae0ff', 0); c.fx.blink(hx + 44, y + W * 0.3, 70, '#4ae0ff', 2);
    k.box(c.f - 24, y, 44, 24, 2, 0.8, '#a81c2c'); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { post(k, c.f - 40 + i * 16, y + s * 16, 2, 14, CA.GOLD, 1.2); if (i < 2) k.box(c.f - 32 + i * 16, y + s * 16, 14, 1.4, 12, 1.4, '#8a1028'); }
    man(k, 'sic', c.f - 46, y - 10, 0); man(k, 'sic', c.f - 46, y + 10, 0); man(k, 'uzi', c.f - 14, y + 26, 2.6);
    car(k, c.f - 26, y - L * 0.34, '#c0392b', { v: true, L: 52, W: 23, hh: 8 }); car(k, c.f - 26, y + L * 0.36, CA.GOLD, { v: true, L: 52, W: 23, hh: 8 }); palm(k, c.B + 10, y - L * 0.44, 84); palm(k, c.B + 10, y + L * 0.44, 76);
  },
  function menagerie(k, c, y, L) { // the private zoo: a flamingo pond, a giraffe behind its rail, a lion's cage
    const px = c.f - 58, py = y - L * 0.22; k.cyl(px, py, 40, 2, 2.4, CA.STU2); k.cyl(px, py, 35, 4.4, 0.6, CA.TURQ);
    for (const [dx, dy] of [[-12, -10], [8, 4], [-4, 16], [16, -14], [2, -22]]) { const x = px + dx, fy = py + dy; k.box(x, fy, 1, 1, 5, 14, '#c84a78'); k.box(x, fy, 10, 5, 18, 6, '#f07aa0'); k.box(x + 5, fy, 1.6, 1.6, 22, 11, '#f07aa0'); k.box(x + 7, fy, 5, 2.6, 31, 3, '#f07aa0'); k.box(x + 10, fy, 2.4, 1.6, 30, 2, '#2a2220'); }
    const gx = c.B + 46, gy = y + L * 0.14; for (const s of [-1, 1]) for (const t of [-1, 1]) k.box(gx + s * 12, gy + t * 7, 4, 4, 2, 38, '#d9a64a'); k.box(gx, gy, 34, 20, 38, 22, '#e0b055'); k.box(gx + 18, gy, 8, 8, 54, 58, '#e0b055', 0); k.box(gx + 23, gy, 18, 9, 108, 10, '#e0b055');
    for (const s of [-1, 1]) k.box(gx + 19, gy + s * 3, 1.6, 1.6, 118, 7, '#6b4426'); for (const [dx, dy, z] of [[-8, 10.4, 44], [6, -10.4, 50], [0, 10.4, 40], [10, -10.4, 42], [-12, -10.4, 46]]) k.box(gx + dx, gy + dy, 7, 0.8, z, 6, '#8a5a28'); k.box(gx + 22.4, gy, 0.8, 6, 62, 8, '#8a5a28'); k.box(gx + 22.4, gy, 0.8, 6, 82, 8, '#8a5a28');
    for (let i = 0; i <= 10; i++) post(k, c.B + 92, y - L * 0.02 + i * L * 0.046, 2, 24, CA.BLK, 0.9); k.box(c.B + 92, y + L * 0.21, 1.4, L * 0.47, 25, 1.6, CA.GOLD);
    const cx = c.f - 34, cy = y + L * 0.34; k.box(cx, cy, 34, 34, 2, 3, CA.STU2); for (let i = 0; i <= 5; i++) for (const [a, b] of [[i * 6.8 - 17, -17], [i * 6.8 - 17, 17], [-17, i * 6.8 - 17], [17, i * 6.8 - 17]]) post(k, cx + a, cy + b, 5, 28, CA.BLK, 0.7); k.box(cx, cy, 36, 36, 33, 3, CA.TILE);
    k.box(cx, cy, 20, 10, 9, 9, '#c89a50'); k.cyl(cx + 11, cy, 7, 13, 10, '#8a5a28'); k.cyl(cx + 13, cy, 4.4, 16, 6, '#d8aa60'); man(k, 'bos', c.f - 12, y + L * 0.04, 3.14); man(k, 'sic', c.f - 14, y + L * 0.12, 3.4); palm(k, c.B + 12, y - L * 0.34, 90);
  },
];
const CARTEL_IN = [
  (k, c, y, L) => { const x = c.f - 56; k.cyl(x, y, 34, 2, 9, CA.STU); k.cyl(x, y, 30, 11, 0.8, CA.TURQ); k.cyl(x, y, 8, 11, 18, CA.STU2); k.cyl(x, y, 17, 29, 4, CA.STU); k.cyl(x, y, 4, 33, 14, CA.STU2); k.cyl(x, y, 8, 47, 3, CA.STU); k.cyl(x, y, 3, 50, 10, '#b7e6ee'); c.fx.steam(x, y, 62, 2); for (const s of [-1, 1]) { caBush(k, c.f - 12, y + s * 34); palm(k, c.B + 20, y + s * L * 0.34, 80); bench(k, x - 46, y + s * 16); } },
  (k, c, y, L) => { for (const s of [-1, 1]) palm(k, c.B + 40, y + s * L * 0.3, 74 + s * 8); palm(k, c.f - 30, y + L * 0.34, 62); for (let i = 0; i <= 8; i++) { const t = i / 8; k.box(c.B + 40, y - L * 0.3 + L * 0.6 * t, 10, L * 0.082, 20 - 9 * Math.sin(t * Math.PI), 1.2, i % 2 ? CA.TURQ : CA.WHT); } man(k, 'uzi', c.f - 44, y - 6, 3.4); table(k, c.f - 60, y + 8, 12, 12, CA.WOOD); k.cyl(c.f - 60, y + 8, 1.6, 15.6, 6, '#3a8a4a'); chair(k, c.f - 72, y + 10, CA.WHT); caBush(k, c.f - 14, y - L * 0.3, CA.YEL); },
  (k, c, y) => { const x = c.B + 60; k.box(x, y, 40, 40, 2, 10, CA.STU2); k.box(x, y, 30, 30, 12, 16, CA.STU); k.box(x + 15.4, y, 0.8, 20, 16, 8, CA.GOLD); const G = '#d8ae3e'; for (const s of [-1, 1]) { k.box(x - 9, y + s * 5, 4, 4, 28, 22, G); k.box(x + 9, y + s * 5, 4, 4, 48, 12, G); k.box(x + 14, y + s * 5, 10, 4, 58, 4, G); } k.box(x, y, 26, 13, 48, 13, G); k.box(x + 13, y, 8, 8, 56, 22, G); k.box(x + 19, y, 16, 7, 74, 8, G); k.box(x - 16, y, 9, 3, 44, 16, G); for (const s of [-1, 1]) { lamp(k, c.f - 34, y + s * 30, 44); caBush(k, c.f - 14, y + s * 22); } },
  (k, c, y, L) => { umbrella(k, c.f - 56, y, CA.PINK); table(k, c.f - 56, y, 24, 40, '#2e6a3a'); for (let i = 0; i < 12; i++) k.box(c.f - 62 + (i % 3) * 7, y - 14 + Math.floor(i / 3) * 9, 5, 6.4, 15.6, 2 + (i % 4) * 1.6, i % 5 ? '#7fae6a' : '#c8d8a0'); chair(k, c.f - 74, y - 8, CA.WOOD2); man(k, 'bos', c.f - 76, y + 14, 0); man(k, 'sic', c.f - 30, y + 26, 3.6); man(k, 'uzi', c.f - 34, y - 24, 2.6); for (let i = 0; i < 2; i++) { k.box(c.B + 30, y - 16 + i * 32, 24, 22, 2, 30, '#4a5258'); k.cyl(c.B + 43, y - 16 + i * 32, 3.4, 16, 1.4, CA.GOLD); } palm(k, c.B + 14, y + L * 0.38, 70); },
  (k, c, y, L) => { k.box(c.f - 52, y, 92, L * 0.8, 2, 0.8, '#c4b79b'); car(k, c.f - 48, y - L * 0.2, CA.PINK, { L: 54, W: 24, hh: 8 }); unit(k, 'bsv', c.f - 56, y + L * 0.18, 0.1, () => car(k, c.f - 56, y + L * 0.18, CA.BLK, { L: 56, W: 26, hh: 16 })); man(k, 'sic', c.f - 14, y + 6, 0.2); caBush(k, c.B + 24, y - L * 0.3, CA.YEL); caBush(k, c.B + 24, y + L * 0.3); palm(k, c.B + 20, y, 88); },
  (k, c, y) => { for (let i = 0; i < 2; i++) { const dx = c.B + 44 + i * 36; k.box(dx, y - 22, 24, 22, 2, 18, CA.WOOD2); k.prism(dx, y - 22, 28, 26, 20, 11, CA.TILE); k.box(dx + 12.4, y - 22, 0.8, 10, 2, 13, '#1d1814'); } for (const [dx, dy] of [[30, 8], [58, 24], [20, 30]]) { const x = c.f - 70 + dx, yy = y + dy; k.box(x, yy, 14, 6, 7, 6, '#2a2220'); for (const s of [-1, 1]) for (const t of [-1, 1]) k.box(x + s * 5, yy + t * 2, 1.8, 1.8, 2, 5, '#2a2220'); k.box(x + 9, yy, 6, 5, 11, 5, '#2a2220'); k.box(x + 12.6, yy, 2.4, 3, 11.6, 2.4, '#8a5a3a'); } man(k, 'uzi', c.f - 16, y - 6, 2.4); fence(k, c.f - 4, y - 44, y + 44, 2, 18, CA.BLK); },
  (k, c, y, L) => { const x = c.f - 52; k.box(x, y, 22, 36, 10, 12, '#2a2a28'); for (let i = 0; i < 5; i++) k.box(x + 9.4, y - 14 + i * 7, 3.4, 4.4, 24, 3, i % 2 ? '#8a3a26' : '#6b2a1a'); c.fx.steam(x, y, 34, 3); for (const s of [-1, 1]) { post(k, x, y + s * 16, 2, 9, '#4a4a44', 1.2); k.box(x - 24, y + s * 30, 16, 18, 2, 14, s > 0 ? '#2a6fb5' : '#c0392b'); k.box(x - 24, y + s * 30, 17, 19, 16, 3, CA.WHT); } man(k, 'uzi', x + 20, y - 8, 3.14); man(k, 'smu', x - 20, y + 2, 0); man(k, 'sic', x + 14, y + 30, -2.2); palm(k, c.B + 24, y - L * 0.3, 72); string(k, c.B + 60, y - L * 0.4, y + L * 0.4, 56, ['#ffd070', '#ff7ab0']); },
  (k, c, y, L) => { const x = c.f - 58; k.box(x, y, 12, L * 0.62, 8, 2.4, '#4a4a44'); for (const s of [-1, 1]) tyre(k, x, y + s * L * 0.12); for (let i = 0; i < 7; i++) k.box(x, y - L * 0.3 + i * L * 0.085, 30 - (i > 4 ? (i - 4) * 9 : 0), L * 0.09, 12, 13, CA.WHT); k.box(x, y - L * 0.1, 22, L * 0.3, 25, 1.4, CA.TURQ2); k.box(x, y - L * 0.02, 20, 2, 25, 10, '#86aecb'); k.box(x, y - L * 0.33, 10, 8, 10, 20, '#17191a'); k.box(x + 15.4, y - L * 0.08, 0.8, L * 0.44, 18, 2.4, CA.PINK); man(k, 'smu', x + 28, y + 12, 3.14); man(k, 'uzi', x - 30, y - 10, 0.6); palm(k, c.B + 22, y + L * 0.3, 82); },
  (k, c, y, L) => { for (let i = 0; i < 3; i++) { const x = c.f - 54 + (i % 2) * 14, yy = y - L * 0.3 + i * L * 0.3, col = [CA.PINK, CA.TURQ, CA.YEL][i]; k.box(x, yy, 26, 9, 8, 7, col); k.box(x + 8, yy, 6, 7, 15, 9, col); k.box(x + 9, yy, 2, 14, 24, 2, CA.BLK); k.box(x - 6, yy, 12, 6, 15, 2.4, CA.BLK); for (const dx of [-11, 11]) tyre(k, x + dx, yy, 2); } man(k, 'uzi', c.f - 24, y, 3.14); fence(k, c.B + 14, y - L * 0.4, y + L * 0.4, 2, 22, CA.STU2); },
  (k, c, y, L) => { const x = c.B + 58; k.box(x, y, 26, 54, 2, 30, CA.WOOD); for (let i = 0; i < 12; i++) post(k, x + 13.6, y - 26 + i * 4.7, 2, 29, CA.WOOD2, 1.6); k.pyr(x, y, 52, 74, 46, 22, '#c2a04a'); for (const s of [-1, 1]) for (const t of [-1, 1]) post(k, x + s * 14, y + t * 28, 2, 46, CA.WOOD2, 1.4); for (let i = 0; i < 6; i++) k.cyl(x + 8, y - 20 + i * 8, 1.8, 32, 8, ['#3a8a4a', '#d8902a', '#c0392b'][i % 3]); for (let i = 0; i < 3; i++) { k.cyl(x + 26, y - 18 + i * 18, 4.4, 2, 11, CA.WOOD2); man(k, i === 1 ? 'sic' : 'uzi', x + 36, y - 18 + i * 18, 3.14); } man(k, 'smu', x - 2, y, 0); palm(k, c.f - 22, y - L * 0.36, 66); palm(k, c.f - 22, y + L * 0.36, 74); },
  (k, c, y, L) => { k.box(c.f - 60, y, 80, L * 0.8, 2, 1, '#6c8a4c'); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const x = c.f - 92 + j * 26, yy = y - L * 0.32 + i * L * 0.16; if ((i + j) % 2) caBush(k, x, yy, [CA.PINK, CA.YEL, '#e0502a'][(i + j) % 3]); } post(k, c.B + 40, y, 2, 30, CA.STU2, 3); k.cyl(c.B + 40, y, 9, 32, 9, CA.GOLD); tree(k, c.B + 22, y - L * 0.3, 60, '#3f6a34'); tree(k, c.B + 22, y + L * 0.3, 52, '#3f6a34'); man(k, 'bos', c.f - 40, y + 14, 3.6); },
];

export const MORE = { aegis: { list: AEGIS, inter: AEGIS_IN }, krasny: { list: KRASNY, inter: KRASNY_IN }, cartel: { list: CARTEL, inter: CARTEL_IN } };

const CHECK = { // the checkpoint of each faction: wall, trim, roof, guard (who he is), sign
  aegis: { wall: '#8b8d86', trim: '#5d605a', roof: '#6d6f52', guard: 'tf', boom: '#d9d6c8' },
  krasny: { wall: '#8a8378', trim: '#7a2a26', roof: '#4c4a46', guard: 'eli', boom: '#e0d8c8' },
  freedom: { wall: '#9c7b50', trim: '#6a4a2c', roof: '#8a5a3a', guard: 'gue', boom: '#c9b78e' },
};
/** Half the width of the opening in the front row through which a VIP of the other factions drives out (vip.js, estate.js roadOf). */
export const CHECK_HALF = 92;
/** A plain checkpoint at that opening: two blocks of wall, a guard hut, the barrier standing open. Looks by the AI. */
export function checkGate(k, c, y, fac) {
  const S = CHECK[fac], x = c.f - 16;
  for (const s of [-1, 1]) {
    k.box(x, y + s * 66, 24, 44, 2, 26, S.wall); k.box(x, y + s * 66, 27, 46, 28, 4, S.trim); k.box(x + 12.4, y + s * 66, 0.8, 30, 10, 9, c.A);
    k.box(x, y + s * 42, 12, 8, 2, 44, S.trim); k.box(x, y + s * 42, 14, 10, 46, 3, S.wall); k.cyl(x, y + s * 42, 2.4, 49, 5, '#ffd58a'); c.fx.blink(x, y + s * 42, 55, '#ffb050', s + 2);
    for (let i = 0; i < 3; i++) k.box(x + 34, y + s * (40 + i * 13), 9, 11, 2, 9 - i, i % 2 ? '#b8b2a2' : S.trim); // blocks beside the road
    c.fx.flag(x, y + s * 84, 92, 26, 16, -Math.PI / 2, s); post(k, x, y + s * 84, 2, 92, '#4a4f50', 1);
  }
  const hx = x - 34, hy = y + 62; // the hut behind the wall
  k.box(hx, hy, 30, 30, 2, 34, S.wall); k.box(hx, hy, 38, 38, 36, 4, S.roof); k.box(hx, hy - 15.2, 18, 0.8, 16, 13, '#2a3a42'); k.box(hx + 15.2, hy, 0.8, 18, 16, 13, '#2a3a42'); k.box(hx - 15.2, hy, 0.8, 12, 2, 26, S.trim);
  for (let i = 0; i < 7; i++) k.box(x - 12, y + 36, 3, 3.4, 12 + i * 11, 11, i % 2 ? '#b5322a' : S.boom); // the barrier, up
  k.box(x - 12, y + 36, 8, 8, 2, 12, '#3a3d3c');
  man(k, S.guard, x + 20, y + 50, 0.2); man(k, S.guard, x - 30, y - 52, -0.3);
}

/** The Cartel boss's gate in the front row, where his country road leaves the base (estate.js). `y` = the middle of the opening; the two
 *  wrought-iron leaves themselves move and are drawn by base-life.js. */
export function bossGate(k, c, y) {
  const x = c.f - 16;
  for (const s of [-1, 1]) {
    const gy = y + s * 66; k.box(x, gy, 34, 32, 2, 118, CA.STU); k.box(x, gy, 38, 36, 2, 14, CA.STU2); for (const z of [62, 96]) k.box(x, gy, 37, 35, z, 3, CA.STU2);
    k.box(x, gy, 40, 38, 120, 6, CA.STU2); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(x + a * 12, gy + b * 11, 6, 6, 126, 22, CA.STU); k.pyr(x, gy, 40, 38, 148, 24, CA.TILE); k.cyl(x, gy, 4, 172, 7, CA.GOLD); k.cyl(x, gy, 1, 179, 8, CA.GOLD);
    k.box(x + 17.4, gy, 0.8, 12, 70, 20, CA.BLK); k.box(x + 17.6, gy, 0.8, 2, 70, 20, CA.GOLD); k.box(x + 17.6, gy, 1.2, 22, 100, 14, CA.TURQ); k.box(x + 18.4, gy, 0.6, 10, 103, 8, CA.GOLD);
    k.cyl(x + 20, gy - s * 4, 2, 40, 8, CA.BLK); c.fx.blink(x + 20, gy - s * 4, 50, '#ffd070', s + 2);
    for (let i = 0; i < 3; i++) { const wy = y + s * (94 + i * 17); k.box(x, wy, 12, 17.4, 2, 56 - i * 7, CA.STU); k.box(x, wy, 15, 18, 58 - i * 7, 4, CA.TILE); }
    palm(k, x - 34, y + s * 100, 104); caBush(k, x + 24, y + s * 96, s > 0 ? CA.PINK : CA.YEL);
    man(k, 'sic', x + 26, y + s * 72, s * 0.35);
  }
  for (let i = 0; i <= 14; i++) { const t = i / 14, a = t * Math.PI, yy = y - Math.cos(a) * 50, z = 96 + Math.sin(a) * 30; k.box(x, yy, 14, 9, z, 8, i % 2 ? CA.STU : CA.STU2); k.box(x, yy, 16, 9.4, z + 8, 3, CA.TILE); } // the arch over the road
  k.cyl(x + 8, y, 9, 112, 2, CA.GOLD); k.box(x + 9, y, 1, 10, 108, 12, CA.GOLD, 0); k.box(x + 9.6, y, 0.6, 4, 111, 6, CA.BLK); // the crest of the family
  c.fx.gate?.(x, y); // the two leaves (base-life.js)
  c.fx.flag(x, y - 66, 196, 34, 20, -Math.PI / 2, 0.4); post(k, x, y - 66, 178, 20, CA.GOLD, 1); c.fx.flag(x, y + 66, 196, 34, 20, -Math.PI / 2, 1.9); post(k, x, y + 66, 178, 20, CA.GOLD, 1);
}
