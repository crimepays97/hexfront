// base-scene.js - what fills the open ground of a base between its buildings and roads (Bene 23.12.2026): every faction lives its own way.
//   aegis    motor pool behind HESCO walls, tent city, sports ground, mess with a grill, signal site, supply depot
//   krasny   parade ground, banya and birches, fuel dump with loudspeakers, field kitchen, radar in a fir grove, motor pool
//   cartel   pool party, counting house under a pavilion, the "Frutas del Sol" yard, horses and SUVs, a shaded lounge, a helicopter pad
//   freedom  camp fires under tarps, hammocks and washing lines, a corral, the radio and map table, garden and kitchen, a welding yard
// Looks only: no obstacle, no hit box. Each place is a function in the kit frame of its spot: x towards the field, y across, z up
// (kit units, a soldier is 35 tall). Real unit models: unit(k, key, x, y, angle).
import { post, fence, palm, flagPole, lamp, barrel, crate, tyre, dishOn, lattice, bags, bench, car, AE, KR, CA, krStar, caRoof, caBush } from './base-front.js';
import { unit, man, tree, fir, birch, table, umbrella, chair, string } from './base-front-more.js';
import { PERF } from './perf.js';
import { Q } from './sim.js';

const hsh = (a, b) => { const s = Math.sin(a * 91.7 + b * 217.3) * 43758.5453; return s - Math.floor(s); };
const rect = (k, L, W, col, z = 0, h = 0.7) => k.box(0, 0, L, W, z, h, col);
const rim = (k, L, W, col, t = 3, z = 0.7, h = 0.6) => { for (const s of [-1, 1]) { k.box(s * (L / 2 - t / 2), 0, t, W, z, h, col); k.box(0, s * (W / 2 - t / 2), L, t, z, h, col); } };
const hesco = (k, x, y, along, n, col = '#a8966c') => { for (let i = 0; i < n; i++) { const bx = along === 'x' ? x + i * 21 : x, by = along === 'y' ? y + i * 21 : y; k.box(bx, by, 20, 20, 0, 24, col); k.box(bx, by, 17, 17, 24, 3, '#c2b088'); for (const s of [-1, 1]) { k.box(bx + s * 10.2, by, 0.6, 20, 8, 0.8, '#6f6450'); k.box(bx + s * 10.2, by, 0.6, 20, 17, 0.8, '#6f6450'); } } };
const tent = (k, x, y, L, W, col, ridge, door = '#2c2e24') => { // a ridge tent, the entry towards the field
  k.box(x, y, L, W, 0.7, 14, col); k.prism(x, y, L + 3, W + 4, 14.7, W * 0.32, ridge); k.box(x + L / 2 + 0.6, y, 1, W * 0.36, 0.7, 12, door);
  for (const s of [-1, 1]) for (const t of [-1, 1]) { post(k, x + s * (L / 2 + 6), y + t * (W / 2 + 7), 0.7, 5, '#5a4630', 0.7); k.box(x + s * (L / 2 + 2), y + t * (W / 2 + 3), 9, 0.5, 8, 0.5, '#c8c0a8'); }
};
const container = (k, x, y, L, W, col, z = 0.7) => { k.box(x, y, L, W, z, 40, col); for (let i = 0; i < Math.floor(W / 9) - 1; i++) { const by = y - W / 2 + 9 + i * 9; k.box(x + L / 2 + 0.4, by, 1, 2.2, z + 3, 34, '#3a3f42'); } k.box(x, y, L + 1.4, W + 1.4, z + 40, 2, '#c8ccce'); };
const tank = (k, x, y, r, len, col, ringCol) => { k.box(x, y, r * 2.4, len * 0.9, 0.7, 6, '#4a4a44'); for (let i = 0; i < 5; i++) { const t = i / 4 - 0.5; k.cyl(x, y + t * (len - r), r, 6, r * 1.7, col); } k.box(x, y, r * 1.3, len, 6 + r * 0.55, r * 1.1, col); k.box(x + r + 0.4, y, 1, len * 0.4, 14, 6, ringCol); };
const fire = (k, fx, x, y, ph) => { k.cyl(x, y, 15, 0.7, 1.6, '#3c352a'); for (let i = 0; i < 8; i++) k.cyl(x + Math.cos(i * 0.785) * 11, y + Math.sin(i * 0.785) * 11, 3.6, 1, 4.4, '#857f72'); for (let i = 0; i < 3; i++) k.box(x, y, 16, 3, 3 + i, 3, '#4a321e', i * 1.05); k.pyr(x, y, 11, 11, 5, 15, '#e8762a'); k.pyr(x + 1, y - 1, 6, 6, 8, 16, '#ffd060'); fx.steam(x, y, 30, ph); fx.pulse(x, y, 14, 4, 5, '#ff9b3d', ph); };
const seats = (k, x, y, r, n, w, col = '#6b4a2a', turn = 0) => { for (let i = 0; i < n; i++) { const a = turn + (i / n) * 6.283, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; k.box(px, py, 7, 20, 0.7, 8, col, a); man(k, w[i % w.length], px, py, a + Math.PI); } };
const squad = (k, x, y, nx, ny, dx, dy, w, ang = 0) => { for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) man(k, w, x + i * dx, y + j * dy, ang); };
const stack = (k, x, y, col, n = 3, s = 17) => { k.box(x, y, s + 6, s + 8, 0.7, 2.6, '#8a6a3c'); for (let i = 0; i < n; i++) crate(k, x + (hsh(x, i) - 0.5) * 2, y, s - i * 1.5, 3.3 + i * (s - i * 1.5 - 0.5), col); };
const table4 = (k, x, y, w, i = 0) => { table(k, x, y, 24, 40); for (const s of [-1, 1]) { bench(k, x + s * 20, y); man(k, w, x + s * 22, y - 9 * s, s > 0 ? Math.PI : 0); if (i % 2 === 0) man(k, w, x + s * 22, y + 12 * s, s > 0 ? Math.PI : 0); } for (let j = 0; j < 4; j++) k.cyl(x + (j % 2 ? 5 : -5), y - 14 + j * 9, 2.2, 15.6, 4, j % 2 ? '#c9ccd0' : '#8a2a22'); };

// ---------------------------------------------------------------- the spots, per faction
const AEGIS = {
  A(k, fx, c) { // the motor pool: a HESCO wall, painted bays, the vehicles of the unit, a maintenance tent, a fuel point
    rect(k, 470, 820, '#98948a'); rim(k, 470, 820, c.A, 3);
    hesco(k, -224, -398, 'y', 39); hesco(k, -203, -398, 'x', 20); hesco(k, -203, 400, 'x', 20);
    for (let i = 0; i < 7; i++) k.box(70, -300 + i * 92, 190, 2.4, 0.7, 0.4, '#e6dfb8');
    const fleet = ['hmr', 'med', 'hmr', 'kol', 'hmr', 'mini'];
    fleet.forEach((key, i) => unit(k, key, 66, -254 + i * 92, 0));
    tent(k, -130, -280, 96, 150, '#6f7452', '#5d6244'); unit(k, 'hmr', -60, -288, 0.1); man(k, 'tf', -44, -238, -1.9); man(k, 'tf', -92, -340, 0.6);
    tank(k, -130, 250, 17, 150, '#7d8467', '#c9a52c'); for (let i = 0; i < 6; i++) barrel(k, -76, 200 + i * 15, i % 2 ? '#4d6a8a' : '#7a7752', 0.7); man(k, 'tf', -96, 320, -2.4);
    for (const s of [-1, 1]) { post(k, 206, s * 378, 0.7, 120, AE.STL, 2); k.box(206, s * 378, 6, 26, 120, 4, AE.DRK); k.box(209.4, s * 378, 1, 22, 116, 6, '#fff4c8'); }
    k.box(206, 0, 10, 3, 0.7, 26, '#c9a52c'); k.box(206, -30, 2.4, 60, 22, 4, '#f0ead8'); for (let i = 0; i < 4; i++) k.box(206.6, -52 + i * 15, 1.6, 7, 22, 4, '#c0392b');
    man(k, 'tf', 196, 16, 0.2); man(k, 'tf', 30, 4, 2.6); man(k, 'tf', 26, 34, -2.8);
  },
  B(k, fx, c) { // the tent city: sleeping tents in two rows with a gravel path, washing stand, flags
    rect(k, 470, 470, '#a89c7c'); k.box(0, 0, 40, 470, 0.7, 0.4, '#8f8d80');
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) tent(k, s * 118, -165 + i * 110, 92, 70, i % 2 ? '#b8a77c' : '#8f9268', i % 2 ? '#a8956a' : '#75794f');
    for (let i = 0; i < 3; i++) { k.box(-206, -150 + i * 34, 16, 20, 0.7, 12, '#b3b8ba'); k.box(-206, -150 + i * 34, 12, 16, 12.7, 1.4, '#4f7fa6'); }
    flagPole(k, { fx }, 214, -206, 150, 0.6, 44, 28); man(k, 'tf', 16, -96, 1.4); man(k, 'tf', -12, 14, -1.3); man(k, 'tf', 14, 36, -1.8); man(k, 'tf', -190, -110, 3.0);
    for (let i = 0; i < 3; i++) crate(k, 208, 120 + i * 22, 18, 0.7, '#6f7452'); lamp(k, 24, -200, 70); lamp(k, -24, 190, 70);
  },
  C(k, fx, c) { // the sports ground: a football pitch with goals and a running track round it
    rect(k, 440, 500, '#a9573c'); k.box(0, 0, 340, 400, 0.7, 0.4, AE.LAWN);
    for (let i = 0; i < 5; i++) k.box(0, -160 + i * 80, 340, 40, 1.1, 0.15, AE.LAWN2);
    rim(k, 320, 376, AE.WHT, 2.4, 1.3, 0.3); k.box(0, 0, 320, 2.4, 1.3, 0.3, AE.WHT); k.cyl(0, 0, 34, 1.3, 0.3, AE.WHT); k.cyl(0, 0, 31.6, 1.6, 0.2, AE.LAWN);
    for (const s of [-1, 1]) { for (const t of [-1, 1]) post(k, t * 36, s * 190, 1, 30, AE.WHT, 1.6); k.box(0, s * 190, 75, 2.4, 30, 2.4, AE.WHT); for (let i = -3; i <= 3; i++) { k.box(i * 10, s * 201, 0.6, 0.6, 1, 24, '#d8d6cc'); k.box(i * 10, s * 196, 0.6, 12, 25, 0.6, '#d8d6cc'); } }
    for (const [x, y, a] of [[-40, -90, 1.1], [30, -30, -2.4], [-10, 60, 0.4], [70, 100, 3.3], [-90, 30, -0.7]]) man(k, 'tf', x, y, a);
    k.cyl(8, -8, 3.6, 1.6, 6.6, AE.WHT); bench(k, 205, -60); bench(k, 205, 60); man(k, 'tf', 204, -30, 3.14);
  },
  D(k, fx, c) { // the mess: tables under umbrellas, a grill, a cold drinks trailer and a ball toss
    rect(k, 390, 560, '#8f8d80'); rim(k, 390, 560, c.A, 2.4);
    for (let i = 0; i < 4; i++) { const y = -200 + i * 100; table4(k, -40, y, 'tf', i); umbrella(k, -40, y, i % 2 ? AE.TAN : AE.OLV, 1); }
    k.box(110, -170, 34, 76, 9, 13, AE.DRK); k.box(110, -170, 26, 68, 22, 1.4, '#55595b'); for (const s of [-1, 1]) for (const t of [-1, 1]) post(k, 110 + s * 13, -170 + t * 32, 0.7, 9, AE.STL, 1.4); for (let i = 0; i < 6; i++) k.box(108, -196 + i * 11, 12, 5, 23.4, 3, '#8a3a26');
    fx.steam(110, -170, 34, 0.4); man(k, 'tf', 80, -170, 0); string(k, -40, -250, 250, 76, ['#ffd070', '#fff2c8']);
    k.box(112, 160, 60, 100, 8, 34, AE.WHT); k.box(112, 160, 64, 104, 42, 3, AE.CON2); k.box(142.6, 160, 1, 60, 20, 18, '#2f373d'); for (const s of [-1, 1]) tyre(k, 90, 160 + s * 56, 0.7); man(k, 'tf', 158, 146, 3.14); man(k, 'tf', 162, 178, 3.3);
    man(k, 'tf', 120, 20, 1.57); man(k, 'tf', 120, 90, -1.57); k.cyl(120, 55, 3.6, 34, 6, '#d9702a');
  },
  E(k, fx, c) { // the signal site: lattice mast, dishes, shelters, generators, a cable run
    rect(k, 390, 440, '#9a9a8c'); fence(k, 190, -210, 210, 0.7, 26); fence(k, -190, -210, 210, 0.7, 26);
    lattice(k, -90, -120, 230, 26, AE.STL); fx.blink(-90, -120, 262, '#ff4a2a', 0); for (const s of [-1, 1]) k.box(-90, -120 + s * 12, 4, 8, 150, 30, AE.WHT); fx.rotor(-90, -120, 200, 54, 0.9, 'arm');
    container(k, -100, 80, 62, 110, AE.OLV); container(k, -20, 90, 62, 100, AE.TAN); dishOn(k, -100, 100, 42.7, 24); dishOn(k, 70, -130, 0.7, 34); dishOn(k, 90, 20, 0.7, 22);
    for (let i = 0; i < 2; i++) { const y = 70 + i * 66; k.box(80, y, 34, 46, 0.7, 24, '#6f7452'); k.box(80, y, 36, 48, 24.7, 2, AE.DRK); k.cyl(70, y - 10, 2.4, 26, 14, AE.STL); fx.steam(70, y - 10, 44, i + 1); }
    k.box(20, -10, 3, 200, 0.7, 1.4, '#22241c'); k.box(-30, -110, 110, 3, 0.7, 1.4, '#22241c');
    man(k, 'tf', 40, -120, 2.9); man(k, 'tf', -55, 150, -1.2); table(k, 140, -40, 22, 36); man(k, 'tf', 164, -40, 3.14); k.box(140, -46, 10, 14, 15.6, 6, AE.DRK); k.box(145.4, -46, 1, 12, 17, 9, '#4f7fa6');
  },
  F(k, fx, c) { // the supply depot: pallets, a netted stack, a forklift, soldiers carrying
    rect(k, 390, 330, '#8f8d80'); rim(k, 390, 330, '#e6dfb8', 2.4);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) stack(k, -140 + i * 40, -110 + j * 44, (i + j) % 3 ? '#7a7752' : '#9a7440', 1 + ((i * 2 + j) % 3));
    container(k, 90, -90, 66, 130, '#5f6b52'); container(k, 90, 70, 66, 120, AE.TAN); container(k, 90, 70, 66, 120, '#55595b', 42.7);
    k.box(-40, 100, 40, 26, 8, 14, '#d8a520'); k.box(-48, 100, 22, 24, 22, 24, '#3a3834'); for (const s of [-1, 1]) { tyre(k, -28, 100 + s * 15, 0.7); tyre(k, -56, 100 + s * 15, 0.7); post(k, -16, 100 + s * 9, 0.7, 46, AE.DRK, 1.6); k.box(-8, 100 + s * 9, 16, 3, 16, 2, AE.DRK); } crate(k, -4, 100, 18, 18, '#9a7440');
    man(k, 'tf', 20, 30, -0.6); man(k, 'tf', 30, -20, 2.2); man(k, 'tf', -100, 30, 1.2);
  },
};

const KRASNY = {
  A(k, fx, c) { // the parade ground: the company drawn up before the officer and the flags, vehicles along the edge
    rect(k, 470, 820, '#85857a'); rim(k, 470, 820, '#e0dccc', 3);
    for (let i = -3; i <= 3; i++) k.box(0, i * 56, 300, 1.6, 0.7, 0.3, '#c9c5b4'); for (let i = -2; i <= 2; i++) k.box(i * 60, 0, 1.6, 360, 0.7, 0.3, '#c9c5b4');
    squad(k, -90, -150, 3, 7, 52, 48, 'ama', 0); man(k, 'eli', 110, 0, Math.PI); man(k, 'eli', 110, -46, Math.PI);
    for (let i = 0; i < 4; i++) flagPole(k, { fx }, 196, -90 + i * 60, 170, i * 0.9, 46, 30);
    k.box(-190, 0, 46, 190, 0.7, 14, KR.PAN2); k.box(-206, 0, 16, 190, 14.7, 12, KR.PAN); k.box(-182, 0, 4, 186, 14.7, 2, KR.RED); krStar(k, -167, 0, 2, 11); man(k, 'eli', -186, -20, 0);
    for (let i = 0; i < 3; i++) unit(k, i === 1 ? 'btr' : 'tgr', -60 + i * 104, -340, Math.PI / 2);
    unit(k, 'zar', 30, 334, -Math.PI / 2); unit(k, 'btr', -110, 336, -Math.PI / 2);
    for (const s of [-1, 1]) { k.box(196, s * 260, 24, 24, 0.7, 30, KR.PAN); k.box(196, s * 260, 28, 28, 30.7, 4, KR.RED); man(k, 'ama', 214, s * 260, 0); }
  },
  B(k, fx, c) { // the banya in a birch grove, its plunge tub and the wood pile
    rect(k, 470, 470, '#8c8c76');
    for (let i = 0; i < 10; i++) k.box(-90, -60, 116 + (i % 2) * 8, 150 + (1 - (i % 2)) * 8, 0.7 + i * 5.6, 5.2, i % 2 ? '#8a6038' : '#7c5530');
    k.prism(-90, -60, 140, 174, 57, 44, '#4a5250'); k.box(-30, -30, 1.6, 26, 0.7, 38, '#3a2a1c'); for (const y of [-106, -74]) k.box(-30.6, y, 1, 16, 18, 16, '#e8c060');
    k.box(-124, -96, 18, 18, 62, 52, '#8a4a34'); fx.steam(-124, -96, 122, 0.2); fx.steam(-110, -84, 118, 1.6);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 12 - j; i++) k.cyl(-130 + (i + j * 0.5) * 8.6, 70, 4.2, 0.7 + j * 7.2, 7.6, i % 2 ? '#a57a4a' : '#8a6038');
    k.cyl(60, -40, 30, 0.7, 20, '#6b4a2a'); k.cyl(60, -40, 27, 20.7, 0.8, '#5f9ab0'); for (const z of [6, 15]) k.cyl(60, -40, 30.6, z, 1.6, '#3a3a34');
    bench(k, 30, 40); bench(k, 110, -30); man(k, 'ama', 30, 40, 0.4); man(k, 'ama', 104, -40, 3.4); man(k, 'ama', -16, -34, 0.1);
    for (const [x, y, h] of [[150, -190, 130], [190, -120, 108], [-190, -190, 140], [-180, 170, 124], [20, 190, 116], [120, 160, 136], [180, 90, 100], [-80, 190, 98], [80, -200, 104]]) birch(k, x, y, h);
  },
  C(k, fx, c) { // the fuel dump: rows of drums under netting, a tank wagon, loudspeakers on their mast
    rect(k, 440, 500, '#7f7f74'); rim(k, 440, 500, KR.YEL, 3);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) barrel(k, -150 + i * 17, -180 + j * 18, (i * j) % 5 === 1 ? KR.RED : KR.OLV, 0.7);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) barrel(k, -150 + i * 17, -40 + 26 * 3 + j * 18, KR.BLU, 0.7);
    k.box(-108, -126, 124, 140, 40, 1.4, '#55603f'); for (const s of [-1, 1]) for (const t of [-1, 1]) post(k, -108 + s * 60, -126 + t * 68, 0.7, 40, '#4a4a44', 1.6);
    tank(k, 70, -110, 24, 180, '#6b7378', KR.RED); tank(k, 70, 120, 24, 140, KR.OLV, KR.YEL);
    post(k, 180, 190, 0.7, 120, KR.STL, 2.4); for (const a of [0, 1.57, 3.14, 4.71]) { k.box(180 + Math.cos(a) * 10, 190 + Math.sin(a) * 10, 16, 10, 112, 11, KR.PAN3, a); } fx.blink(180, 190, 132, '#ff4a2a', 1);
    bags(k, 196, -40, 14, 130); man(k, 'ama', 180, -40, 0); man(k, 'ama', -20, -10, 1.6); man(k, 'ama', -16, 24, -1.7); unit(k, 'tgr', 150, 60, Math.PI);
  },
  D(k, fx, c) { // the field kitchen: two cauldron trailers, long tables and the queue
    rect(k, 390, 560, '#8c8c80');
    for (const s of [-1, 1]) { const y = s * 70 - 170; k.cyl(-110, y, 19, 16, 30, KR.OLV); k.cyl(-110, y, 21, 46, 3, KR.STL); k.cyl(-124, y, 4, 49, 34, KR.DRK); fx.steam(-124, y, 90, s + 2); fx.steam(-108, y, 58, s + 4); for (const t of [-1, 1]) tyre(k, -110, y + t * 23, 0.7); k.box(-82, y, 30, 4, 20, 3, KR.STL); man(k, 'ama', -78, y + 8, Math.PI); }
    for (let i = 0; i < 4; i++) man(k, 'ama', -40 + i * 34, -180 + i * 4, Math.PI);
    for (let i = 0; i < 3; i++) table4(k, 20, 30 + i * 90, 'ama', i);
    k.box(120, -160, 70, 90, 0.7, 2, '#6c6c60'); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) stack(k, 100 + i * 30, -180 + j * 40, '#55603f', 1 + j, 15);
    seats(k, -90, 180, 34, 5, ['ama', 'eli', 'ama', 'rpg', 'ama'], '#6b4a2a'); fire(k, fx, -90, 180, 2); birch(k, -170, 250, 110); birch(k, 170, 250, 96); birch(k, -170, -260, 100);
  },
  E(k, fx, c) { // air defence in a fir grove: a turning radar, a command truck, guards
    rect(k, 390, 440, '#7f7f6a');
    k.box(-30, -20, 110, 110, 0.7, 8, KR.PAN2); k.box(-30, -20, 70, 70, 8.7, 22, KR.OLV); post(k, -30, -20, 30, 64, KR.STL, 5); k.box(-30, -20, 14, 110, 92, 44, '#55603f'); for (let i = -4; i <= 4; i++) k.box(-22.4, -20 + i * 12, 1.4, 6, 94, 40, KR.PAN3); fx.rotor(-30, -20, 142, 90, 0.7, 'arm'); fx.blink(-30, -20, 150, '#ff4a2a', 0);
    k.box(90, 90, 60, 130, 14, 46, KR.OLV); k.box(90, 30, 56, 30, 14, 36, '#4a5434'); k.box(120.6, 30, 1, 22, 36, 12, KR.GLS); for (const y of [40, 100, 146]) for (const s of [-1, 1]) tyre(k, 90 + s * 32, y, 0.7); dishOn(k, 90, 130, 60.7, 24);
    for (const [x, y, h] of [[-160, -180, 130], [-120, -190, 100], [-170, -110, 112], [-170, 150, 120], [-100, 180, 96], [140, -180, 124], [170, -110, 90], [180, 190, 116], [-20, 190, 86]]) fir(k, x, y, h);
    bags(k, 60, -150, 16, 70); man(k, 'ama', 44, -150, 0.3); man(k, 'ama', 130, 20, -2.6); man(k, 'eli', 40, 60, 0);
  },
  F(k, fx, c) { // the motor pool: two machines under maintenance, tracks and tyres, the mechanics
    rect(k, 390, 330, '#6c6c60'); rim(k, 390, 330, KR.YEL, 2.4);
    unit(k, 'btr', -50, -80, 0.04); unit(k, 'tgr', -46, 60, -0.06);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) tyre(k, 100, -120 + i * 19, 0.7 + j * 5.2);
    container(k, -150, 40, 60, 150, '#55603f'); krStar(k, -119, 40, 14, 14);
    for (let i = 0; i < 8; i++) k.box(90, 40 + i * 9, 46, 6, 0.7, 3, '#3a3a34'); for (let i = 0; i < 4; i++) barrel(k, 130, -60 + i * 17, i % 2 ? KR.RED : KR.BLU, 0.7);
    man(k, 'ama', 20, -60, 2.9); man(k, 'ama', 30, 90, -2.5); man(k, 'ama', -10, -10, 1.5);
  },
};

const CARTEL = {
  A(k, fx, c) { // the pool party: a kidney of turquoise water, a bar under tiles, the DJ, dancers, loungers, the cars
    rect(k, 470, 820, '#d9ccb0'); rim(k, 470, 820, CA.TILE, 6);
    k.box(10, -60, 200, 260, 0.7, 4, CA.STU); k.cyl(10, -190, 100, 0.7, 4, CA.STU); k.cyl(30, 70, 112, 0.7, 4, CA.STU);
    k.box(10, -60, 180, 240, 4.7, 0.5, CA.TURQ); k.cyl(10, -180, 90, 4.7, 0.6, CA.TURQ); k.cyl(30, 60, 100, 4.7, 0.6, CA.TURQ);
    for (const [x, y] of [[-30, -120], [50, -30], [10, 90], [60, 40]]) { k.cyl(x, y, 3.4, 5.2, 8, '#c79b78'); k.box(x, y, 7, 16, 5.2, 4, '#8a5a3a'); }
    k.cyl(-20, 30, 15, 5.2, 4, CA.PINK); k.cyl(-20, 30, 7, 9.2, 0.6, CA.TURQ); k.box(-8, 30, 5, 4, 9, 9, CA.PINK);
    // the bar
    k.box(-180, -240, 50, 190, 0.7, 30, CA.WOOD); for (let i = 0; i < 12; i++) post(k, -154.4, -325 + i * 15.6, 0.7, 29, CA.WOOD2, 2.4); for (const s of [-1, 1]) for (const t of [-1, 1]) post(k, -180 + s * 34, -240 + t * 100, 0.7, 68, CA.WOOD2, 2.4); caRoof(k, -180, -240, 92, 220, 68, 26);
    for (let i = 0; i < 10; i++) k.cyl(-176, -310 + i * 15, 2.4, 30.7, 11, ['#3a8a4a', '#d8902a', '#c0392b', '#e8e4d8'][i % 4]); for (let i = 0; i < 4; i++) { k.cyl(-132, -300 + i * 40, 7, 0.7, 17, CA.WOOD2); man(k, i % 2 ? 'sic' : 'uzi', -124, -300 + i * 40, Math.PI); } man(k, 'smu', -196, -240, 0);
    // the DJ and the dance floor
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) k.box(-150 + i * 30, 228 + j * 30, 28, 28, 0.7, 1, (i + j) % 2 ? '#3a2440' : CA.PINK);
    k.box(-190, 272, 26, 86, 0.7, 30, '#1d1814'); k.box(-190, 272, 20, 74, 30.7, 3, '#55595b'); for (const s of [-1, 1]) { k.box(-190, 272 + s * 66, 30, 34, 0.7, 60, '#17191a'); k.cyl(-174.4, 272 + s * 66, 11, 20, 1.4, '#55595b'); k.cyl(-174.4, 272 + s * 66, 8, 44, 1.4, '#55595b'); }
    man(k, 'smu', -210, 272, 0); for (const [x, y, a, w] of [[-130, 240, 0.4, 'uzi'], [-90, 262, 3.6, 'sic'], [-60, 236, 1.7, 'smu'], [-100, 310, -1.2, 'uzi'], [-52, 296, 4.4, 'sic']]) man(k, w, x, y, a);
    for (let i = -2; i <= 2; i++) fx.blink(-176, 272 + i * 24, 40, i % 2 ? '#4ae0ff' : '#ff4ab0', i + 3);
    // loungers, umbrellas, the boss at his table
    for (let i = 0; i < 4; i++) { const y = -250 + i * 120; k.box(170, y, 44, 24, 3, 5, CA.WHT); k.box(152, y, 10, 24, 8, 12, CA.WHT); umbrella(k, 150, y + 30, i % 2 ? CA.TURQ : CA.PINK, 1); }
    table(k, 130, 250, 28, 28, CA.WOOD); for (const s of [-1, 1]) chair(k, 130 + s * 24, 250, CA.WHT); man(k, 'bos', 104, 250, 0); man(k, 'sic', 92, 282, -0.4); man(k, 'sic', 96, 214, 0.4);
    string(k, -110, -130, 390, 86, ['#ffd070', '#ff7ab0', '#7ae0ff', '#a0ff8a']); string(k, 130, -390, 390, 92, ['#ffd070', '#fff2c8']);
    for (const s of [-1, 1]) for (const x of [-200, 200]) palm(k, x, s * 384, 110 + (x > 0 ? 14 : 0));
  },
  B(k, fx, c) { // the counting house: money on long tables under a pavilion, safes, the guards
    rect(k, 470, 470, '#c4b79b');
    for (const s of [-1, 1]) for (const t of [-1, 1]) { post(k, s * 120, t * 130, 0.7, 70, CA.STU, 4); post(k, s * 120, t * 130, 0.7, 10, CA.STU2, 6); }
    caRoof(k, 0, 0, 280, 300, 70, 62); k.box(0, 0, 250, 270, 0.7, 2, CA.TILE);
    for (const y of [-70, 40]) { table(k, -10, y, 50, 76, '#2e6a3a'); for (let i = 0; i < 16; i++) { const h = 2 + Math.floor(hsh(i, y) * 4) * 2.4; k.box(-26 + (i % 4) * 11, y - 26 + Math.floor(i / 4) * 16, 8, 12, 15.6, h, i % 3 ? '#7fae6a' : '#c8d8a0'); k.box(-26 + (i % 4) * 11, y - 26 + Math.floor(i / 4) * 16, 3, 12.4, 15.6 + h, 0.5, '#e8e4d8'); } man(k, 'smu', -48, y, 0); man(k, 'smu', 30, y + 12, Math.PI); }
    for (let i = 0; i < 4; i++) { k.box(-104, -84 + i * 42, 30, 34, 2.7, 46, '#4a5258'); k.box(-88.4, -84 + i * 42, 1, 26, 8, 36, '#3a4046'); k.cyl(-87.6, -84 + i * 42, 4.4, 24, 1.6, CA.GOLD); }
    for (let i = 0; i < 5; i++) stack(k, 70, 30 + i * 20, '#4a4a44', 1, 14);
    man(k, 'sic', 140, -90, 0); man(k, 'sic', 140, 90, 0); man(k, 'uzi', -140, 150, 0.5); man(k, 'bos', 80, -90, 3.4);
    for (const s of [-1, 1]) { palm(k, 190, s * 190, 116); caBush(k, 160, s * 200, CA.PINK); caBush(k, -170, s * 190, CA.YEL); } car(k, -180, -60, CA.BLK, { v: true, L: 60, W: 28, hh: 16 });
  },
  C(k, fx, c) { // the yard of "Frutas del Sol": pallets of oranges, limes and melons, the truck being loaded
    rect(k, 440, 500, '#b3a688'); rim(k, 440, 500, CA.TILE, 4);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { const x = -150 + i * 44, y = -190 + j * 46, fruit = ['#e8902a', '#d8c03a', '#7aa03a'][(i + j) % 3]; k.box(x, y, 36, 36, 0.7, 2.4, CA.WOOD); crate(k, x, y, 28, 3.1, '#b08a4a'); for (let n = 0; n < 9; n++) k.cyl(x - 9 + (n % 3) * 9, y - 9 + Math.floor(n / 3) * 9, 4.6, 31, 5.4, fruit); }
    unit(k, 'nar', 90, -80, Math.PI); unit(k, 'nar', 92, 60, 3.0); unit(k, 'apc', -90, 160, -0.3);
    k.box(150, 160, 70, 90, 0.7, 52, '#d9702a'); caRoof(k, 150, 160, 82, 100, 52.7, 24); k.box(114.6, 160, 1, 26, 0.7, 36, '#3a2a1c'); k.cyl(114, 190, 9, 34, 1.4, CA.YEL);
    man(k, 'uzi', 50, -30, 2.4); man(k, 'smu', 40, -100, -0.4); man(k, 'smu', 30, 40, 0.2); man(k, 'uzi', 170, -160, 0.2);
    for (const s of [-1, 1]) palm(k, 196, s * 220, 104);
  },
  D(k, fx, c) { // the paddock: horses with their riders, hay, a trough, the SUVs on the gravel
    rect(k, 390, 560, '#b39a6a'); k.box(0, 130, 390, 290, 0.7, 0.3, '#a98c60');
    for (const x of [-180, -90, 0, 90, 180]) { post(k, x, -10, 0.7, 24, CA.WOOD2, 2); post(k, x, 270, 0.7, 24, CA.WOOD2, 2); }
    for (const z of [11, 20]) { k.box(0, -10, 364, 2, z, 2.4, CA.WOOD2); k.box(0, 270, 364, 2, z, 2.4, CA.WOOD2); for (const s of [-1, 1]) k.box(s * 180, 130, 2, 280, z, 2.4, CA.WOOD2); }
    unit(k, 'man:gur', -40, 110, 1.1); unit(k, 'gur', 60, 180, -2.2); unit(k, 'gur', -110, 190, 0.3); man(k, 'uzi', 30, 60, 1.8);
    for (let i = 0; i < 5; i++) k.box(-140, 40 + i * 20, 22, 18, 0.7, 13, '#d9b850'); for (let i = 0; i < 3; i++) k.box(-140, 50 + i * 20, 22, 18, 13.7, 13, '#c9a840');
    k.box(120, 230, 56, 18, 0.7, 13, CA.WOOD); k.box(120, 230, 50, 13, 13.7, 0.8, '#5f9ab0');
    for (let i = 0; i < 3; i++) unit(k, 'bsv', 40, -240 + i * 74, 0.05 * (i - 1)); man(k, 'sic', 116, -200, 0); man(k, 'sic', 110, -110, -0.3); man(k, 'uzi', -80, -170, 0.4);
    for (const s of [-1, 1]) palm(k, -170, s * 250, 98);
  },
  E(k, fx, c) { // the lounge under the palms: fountain, hammocks, a cigar table
    rect(k, 390, 440, '#6c8a4c'); k.box(0, 0, 390, 60, 0.7, 0.4, CA.STU2); k.box(0, 0, 60, 440, 0.7, 0.4, CA.STU2);
    k.cyl(0, 0, 56, 0.7, 14, CA.STU); k.cyl(0, 0, 50, 14.7, 1, CA.TURQ); k.cyl(0, 0, 12, 14.7, 28, CA.STU2); k.cyl(0, 0, 28, 42.7, 5, CA.STU); k.cyl(0, 0, 25, 47.7, 0.8, CA.TURQ); k.cyl(0, 0, 6, 47.7, 22, CA.STU2); k.cyl(0, 0, 13, 69.7, 4, CA.STU); fx.steam(0, 0, 90, 1);
    for (const [x, y, a] of [[-110, -130, 0], [110, 130, 3.14], [-110, 130, 0]]) { palm(k, x - 26, y - 44, 108); palm(k, x - 26, y + 44, 96); for (let i = 0; i <= 8; i++) { const t = i / 8; k.box(x - 26, y - 44 + 88 * t, 20, 11.6, 28 - 14 * Math.sin(t * Math.PI), 1.6, i % 2 ? CA.TURQ : CA.WHT); } man(k, 'uzi', x + 20, y + 10, a); }
    table(k, 110, -110, 30, 30, CA.WOOD); for (const [dx, dy] of [[-28, 0], [28, 0], [0, 28]]) chair(k, 110 + dx, -110 + dy, CA.WOOD2); man(k, 'bos', 82, -110, 0); man(k, 'sic', 138, -110, Math.PI); umbrella(k, 110, -110, CA.YEL, 1);
    for (let i = 0; i < 26; i++) caBush(k, -170 + hsh(i, 1) * 340, (i % 2 ? 1 : -1) * (170 + hsh(i, 2) * 40), [CA.PINK, CA.YEL, '#e0502a'][i % 3]);
    for (const s of [-1, 1]) for (const t of [-1, 1]) lamp(k, s * 36, t * 120, 56, CA.BLK);
  },
  F(k, fx, c) { // the family's helicopter on its pad
    rect(k, 390, 330, '#c4b79b'); k.cyl(0, 0, 150, 0.7, 1, '#55595b'); k.cyl(0, 0, 138, 1.7, 0.3, CA.YEL); k.cyl(0, 0, 130, 2, 0.3, '#62666a');
    for (const s of [-1, 1]) k.box(0, s * 28, 96, 12, 2.3, 0.3, CA.WHT); k.box(0, 0, 12, 48, 2.3, 0.3, CA.WHT);
    unit(k, 'hal', 0, 0, -0.5); man(k, 'sic', 120, -90, 0.6); man(k, 'sic', -120, 90, 3.8); man(k, 'bos', 90, 110, -2.3); man(k, 'uzi', 120, 130, -2.4);
    for (let i = 0; i < 6; i++) fx.blink(Math.cos(i * 1.047) * 146, Math.sin(i * 1.047) * 146, 5, '#ffd75a', i); for (let i = 0; i < 4; i++) stack(k, -150, -120 + i * 22, '#9a7440', 1, 15);
  },
};

const earth = (k, L, W) => { rect(k, L, W, '#96784e'); for (let i = 0; i < 40; i++) k.box((hsh(i, L) - 0.5) * (L - 30), (hsh(i, W) - 0.5) * (W - 30), 18 + 26 * hsh(i, 3), 14 + 22 * hsh(i, 4), 0.7, 0.15 + 0.15 * hsh(i, 5), i % 2 ? '#8a6d45' : '#a2845a', hsh(i, 6) * 3); };
const tarp = (k, x, y, L, W, col, h = 56) => { for (const s of [-1, 1]) for (const t of [-1, 1]) post(k, x + s * L / 2, y + t * W / 2, 0.7, h - (s > 0 ? 10 : 0), '#5a4128', 1.6); for (let i = 0; i < 4; i++) k.box(x - L / 2 + (i + 0.5) * (L / 4), y, L / 4 + 1.5, W + 8, h - i * 3, 1.4, i % 2 ? col : '#6b6a4a'); };
const horseman = (k, x, y, a) => unit(k, 'gur', x, y, a);
const FREEDOM = {
  A(k, fx, c) { // the camp: fires under the open sky, tarps to sleep under, the fighters round them
    earth(k, 470, 820);
    for (const [x, y, ph] of [[20, -230, 0], [40, 40, 2], [-30, 280, 4]]) { fire(k, fx, x, y, ph); seats(k, x, y, 44, 5, ['gue', 'rsn', 'gue', 'gue', 'mol'], '#5a4128', ph * 0.4); }
    for (let i = 0; i < 4; i++) { const y = -300 + i * 200; tarp(k, -150, y, 100, 130, ['#8a7a52', '#7d4a30', '#55603f', '#8a7a52'][i]); for (let j = 0; j < 3; j++) { k.box(-160, y - 40 + j * 40, 46, 22, 0.7, 5, j % 2 ? '#55603f' : '#7d4a30'); k.box(-180, y - 40 + j * 40, 10, 22, 5.7, 4, '#b8a77c'); } }
    unit(k, 'tec', 160, -130, 0.2); unit(k, 'tec', 164, 150, -0.15); unit(k, 'pkr', 170, -330, 0.1);
    for (let i = 0; i < 6; i++) barrel(k, 110, 340 - i * 14, i % 2 ? '#8a5a28' : '#55603f', 0.7); for (let i = 0; i < 3; i++) stack(k, 110, -380 + i * 26, '#8a6a3c', 2);
    man(k, 'gue', 120, 20, 0.2); man(k, 'gue', 116, -30, -0.3); string(k, -90, -360, 360, 70, ['#ffd070']);
  },
  B(k, fx, c) { // hammocks between posts and the washing on the line
    earth(k, 470, 470);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) { const x = -150 + i * 120, y = -130 + j * 110; for (const s of [-1, 1]) post(k, x, y + s * 46, 0.7, 34, '#5a4128', 2.4); for (let n = 0; n <= 8; n++) { const t = n / 8; k.box(x, y - 46 + 92 * t, 22, 12, 28 - 15 * Math.sin(t * Math.PI), 1.6, (i + j) % 2 ? '#7d4a30' : '#8a7a52'); } if ((i + j) % 2 === 0) { k.box(x, y, 12, 40, 14, 6, '#55603f'); k.cyl(x, y + 24, 4, 16, 6, '#b98a66'); } }
    for (const y of [-180, 10, 180]) post(k, 130, y, 0.7, 56, '#5a4128', 2); k.box(130, 0, 0.8, 360, 54, 0.8, '#2a2620');
    for (let i = 0; i < 13; i++) { const y = -165 + i * 27 + (i % 3) * 3; if (Math.abs(y - 10) < 12) continue; k.box(130, y, 1.2, 14 + (i % 3) * 4, 54 - 20 - (i % 2) * 8, 20 + (i % 2) * 8, ['#c8c0a8', '#7d4a30', '#4a6a8a', '#55603f', '#b02a2a'][i % 5]); }
    k.cyl(190, -40, 14, 0.7, 14, '#6b4a2a'); k.cyl(190, -40, 12, 14.7, 0.6, '#5f9ab0'); man(k, 'gue', 168, -40, 0); man(k, 'gue', 150, 100, 2.9); man(k, 'rsn', -30, 190, -1.5);
    tree(k, -190, -200, 96, '#5f7a3a'); tree(k, -190, 200, 82, '#5f7a3a'); tree(k, 190, 200, 74, '#6b8a42');
  },
  C(k, fx, c) { // the corral: riders and their horses behind a crooked fence
    earth(k, 440, 500);
    const n = 14; for (let i = 0; i <= n; i++) { const t = i / n; for (const [x, y] of [[-190, -220 + 440 * t], [170, -220 + 440 * t], [-190 + 360 * t, -220], [-190 + 360 * t, 220]]) post(k, x + (hsh(i, x) - 0.5) * 6, y + (hsh(i, y) - 0.5) * 6, 0.7, 26 + hsh(i, 7) * 6, '#5a4128', 2.2); }
    for (const z of [12, 22]) { for (const x of [-190, 170]) k.box(x, 0, 2.4, 440, z, 2.4, '#6b4a2a'); for (const y of [-220, 220]) k.box(-10, y, 360, 2.4, z, 2.4, '#6b4a2a'); }
    horseman(k, -100, -120, 0.8); horseman(k, -40, 40, -2.3); horseman(k, 70, -60, 2.2); horseman(k, 30, 140, -0.4); man(k, 'gue', -110, 90, -0.9); man(k, 'gue', 120, 70, 3.0);
    for (let i = 0; i < 6; i++) k.box(-150, 120 + (i % 3) * 24, 24, 20, 0.7 + Math.floor(i / 3) * 13, 13, '#c9a840'); k.box(110, -170, 60, 20, 0.7, 13, '#6b4a2a'); k.box(110, -170, 52, 14, 13.7, 0.8, '#5f9ab0');
  },
  D(k, fx, c) { // the command corner: the radio under a tarp, the map table and the men planning round it
    earth(k, 390, 560);
    tarp(k, -70, -140, 150, 180, '#55603f', 66); table(k, -70, -140, 56, 90, '#6b4a2a'); k.box(-70, -140, 46, 76, 15.6, 0.6, '#d8cfa8'); for (let i = 0; i < 9; i++) k.box(-84 + hsh(i, 2) * 30, -172 + hsh(i, 3) * 64, 5, 5, 16.2, 3, i % 3 ? '#b02a2a' : '#4a6a8a');
    for (const [dx, dy, a] of [[-42, -20, 0], [-42, 30, -0.3], [44, -10, 3.14], [6, 66, -1.57], [2, -66, 1.57]]) man(k, dx < -20 ? 'gue' : 'rsn', -70 + dx, -140 + dy, a);
    table(k, -100, 90, 30, 60, '#6b4a2a'); k.box(-108, 80, 14, 26, 15.6, 16, '#4a5434'); k.box(-100.4, 80, 1, 20, 22, 6, '#e8c060'); k.box(-106, 112, 12, 16, 15.6, 9, '#3a3834'); man(k, 'gue', -68, 92, Math.PI);
    post(k, -160, 130, 0.7, 170, '#5a4128', 2.4); for (let i = 0; i < 3; i++) k.box(-160, 130, 1, 40 - i * 10, 130 + i * 14, 1.4, '#3a3834'); fx.blink(-160, 130, 174, '#ff4a2a', 0); fx.flag(-160, 130, 150, 46, 28, -Math.PI / 2, 0.8);
    fire(k, fx, 100, 90, 3); seats(k, 100, 90, 42, 6, ['gue', 'gue', 'rsn', 'mol', 'gue', 'gue'], '#5a4128', 0.5); unit(k, 'tec', 110, -130, Math.PI - 0.2);
  },
  E(k, fx, c) { // the garden and the kitchen: furrows, plants, a clay oven, goats' shed
    earth(k, 390, 440);
    for (let i = 0; i < 7; i++) { k.box(-90, -150 + i * 34, 170, 18, 0.7, 2.4, '#6a5034'); for (let j = 0; j < 12; j++) k.cyl(-168 + j * 14, -150 + i * 34, 3.2 + hsh(i, j) * 2, 3, 6 + hsh(j, i) * 8, i % 2 ? '#5b8548' : '#7aa03a'); }
    k.cyl(100, -110, 30, 0.7, 20, '#a9693f'); k.cyl(100, -110, 23, 20.7, 12, '#b4774a'); k.cyl(100, -110, 12, 32.7, 10, '#b4774a'); k.box(126, -110, 8, 20, 4, 18, '#2a1c10'); fx.steam(96, -110, 56, 1);
    table(k, 90, -20, 30, 70, '#6b4a2a'); for (let i = 0; i < 6; i++) k.cyl(84 + (i % 2) * 12, -46 + i * 11, 4.4, 15.6, 4 + (i % 3) * 2, i % 2 ? '#8a5a28' : '#c0392b'); man(k, 'gue', 62, -30, 0); man(k, 'gue', 122, 0, Math.PI);
    k.box(100, 130, 80, 100, 0.7, 30, '#7d5d38'); k.box(100, 130, 94, 114, 30.7, 3, '#8a8f8e'); for (let i = 0; i < 8; i++) k.box(141, 86 + i * 12.6, 1.4, 1.6, 0.7, 30, '#5a4128'); man(k, 'rsn', 160, 70, 2.4);
    tree(k, -180, 190, 100, '#5f7a3a'); tree(k, 20, 196, 84, '#6b8a42'); tree(k, 180, -190, 92, '#5f7a3a');
  },
  F(k, fx, c) { // the welding yard: a war wagon being built from plates, scrap, sparks
    earth(k, 390, 330);
    unit(k, 'plz', -30, -30, 0.05); unit(k, 'tec', -50, 100, 0.3);
    for (let i = 0; i < 9; i++) k.box(-140 + hsh(i, 8) * 40, -110 + i * 26, 30 + hsh(i, 9) * 26, 22 + hsh(i, 10) * 18, 0.7 + (i % 3) * 3, 3, ['#6b4a3a', '#55595b', '#7a5a34'][i % 3], hsh(i, 11) * 3);
    for (let i = 0; i < 4; i++) tyre(k, 130, -120 + i * 19, 0.7); for (let i = 0; i < 3; i++) k.cyl(120, 70 + i * 18, 6, 0.7, 38, ['#2a6fb5', '#b02a2a', '#55603f'][i]);
    fx.blink(24, -58, 16, '#bfe8ff', 0.3); fx.blink(20, -52, 12, '#fff2b0', 0.9); man(k, 'gue', 40, -66, 2.5); man(k, 'gue', -70, -90, 1.0); man(k, 'gue', 60, 80, -2.6);
  },
};
const SCENES = { aegis: AEGIS, krasny: KRASNY, cartel: CARTEL, freedom: FREEDOM };
/** The spots in the frame of a team: depth behind the own end line and v across, field units. */
export const SPOTS = { A: [1180, -1950], B: [1180, 2130], C: [1960, 2110], D: [590, -2100], E: [590, 2140], F: [595, -1050] };

/** ctx: { add, lane, duo, A, fxOf } - see buildBasesInner in models3d.js. Games without a faction get no scenery. */
export function sceneryOf(fac, { add, lane, duo, A, fxOf }) {
  const set = SCENES[fac];
  if (!set) return;
  for (const [name, [u, v]] of Object.entries(SPOTS)) {
    if (duo && name !== 'F') continue; // two against two: the halves are narrow, only the spot beside the head quarters stays
    add(-u / Q, lane(v) / Q, (k, g) => {
      const fx = fxOf(g), kk = { ...k, unit: PERF.on || !fx.unit ? undefined : (key, x, y, ang) => fx.unit(key, x, y, ang, 0.7) };
      set[name](kk, fx, { A, fx });
    });
  }
}
