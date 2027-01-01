// model-suv.js - the Cartel boss's black SUV (a big full-size luxury SUV in the manner of an Escalade, Bene 18.12.2026): long, square-shouldered, glossy black,
// a tall chrome grille, vertical LED lamps, black-tinted glass all round, chrome roof rails and running boards. It carries the boss and his five guards;
// when they get out at the house (u.empty), its four doors swing open and stay open while it stands parked.
// Bene 23.12.2026: as fine as the other vehicles - the body is lofted from cross-sections, the doors follow its curve, chrome spoked wheels.
// Units: field units as in model-technical.js: x forward, y sideways, z height.
import * as THREE from 'three';
import { collector, pivotGroup } from './model-tank.js';
import { solid } from './model-parts.js';
import * as K from './model-kit.js';
import { PERF } from './perf.js';
import { buildVipCar, hasCar, poseVipCar } from './model-vip-cars.js';

const PAINT = '#0d0f14', PAINT_L = '#262c39', CHROME = '#c9ced4', CHROME_D = '#8c939b', GLASS = '#11171d', TRIM = '#060607', INSIDE = '#2a2522';
const LED = '#f2f0e4', RED = '#9c1f18', RUB = '#141415', LEATHER = '#4a3529', PLATE = '#d9d6c8';
const R = 5.6, WX = [17.6, -16.4], WY = 10;
const both = [-1, 1];

const lerp = (a, b, k) => a + (b - a) * k;
const along = (tab, z) => { let i = 1; while (i < tab.length - 1 && tab[i][0] < z) i++; const [z0, y0] = tab[i - 1], [z1, y1] = tab[i]; return lerp(y0, y1, Math.max(0, Math.min(1, (z - z0) / (z1 - z0)))); };
const SIDE = [[5.2, 8.9], [6.6, 9.55], [10.2, 9.8], [13, 9.65], [14.3, 9.2]]; // half width of the flanks by height
const GH = [[14, 9.15], [23.2, 8.35]]; // the glasshouse leans in
const ring = (x, half) => half.flatMap(([y, z]) => [[x, y, z], [x, -y, z]]);
const loft = (p, list, col) => { for (let i = 0; i + 1 < list.length; i++) p.hull([...list[i], ...list[i + 1]], col); };
/** A cross-section of the flanks at x, narrowed by k. */
const flank = (x, k = 0, z0 = 5.2) => ring(x, SIDE.map(([z, y]) => [y - k, Math.max(z0, z)]));
/** The nose at x: half width, height of the shoulder and of the flat bonnet. */
const nose = (x, w, zs, zc, z0 = 5.2) => ring(x, [[w * 0.91, z0], [w, z0 + 1.4], [w * 1.005, zs - 1], [w * 0.95, zs + 0.2], [w * 0.76, zc - 0.2], [w * 0.4, zc]]);
/** A thin plate lying on the flank between x0 and x1, z0 and z1. */
const onSide = (p, s, x0, x1, z0, z1, col, lift = 0.08) => p.hull([[x0, z0], [x1, z0], [x1, z1], [x0, z1]].flatMap(([x, z]) => [-0.1, lift].map((d) => [x, s * (along(SIDE, z) + d), z])), col);
/** A pane between two heights that leans with the glasshouse; the x of its corners at the bottom and at the top. */
const pane = (p, s, xb0, xb1, xt0, xt1, z0, z1, col = GLASS) => p.hull([[xb0, z0], [xb1, z0], [xt1, z1], [xt0, z1]].flatMap(([x, z]) => [-0.25, 0.12].map((d) => [x, s * (along(GH, z) + d), z])), col);
/** A wheel arch: the lip over the tyre and the dark well behind it. */
function arch(p, x, s) {
  p.hull([0, 1, 2, 3, 4, 5, 6, 7, 8].flatMap((i) => { const a = (i / 8) * Math.PI; return [9.6, 9.82].map((y) => [x + Math.cos(a) * 6.3, s * y, Math.max(5.2, R + Math.sin(a) * 6.3)]); }).concat([9.6, 9.82].flatMap((y) => [[x - 6.3, s * y, 5.2], [x + 6.3, s * y, 5.2]])), TRIM);
  const at = (a, r, y) => [x + Math.cos(a) * r, s * y, R + Math.sin(a) * r];
  const cut = (a) => [at(a, 6.1, 9.4), at(a, 6.6, 9.4), at(a, 7.1, 9.9), at(a, 6.8, 10.55), at(a, 6.1, 10.55)];
  const n = 12, a0 = 0.02 * Math.PI, a1 = 0.98 * Math.PI;
  for (let i = 0; i < n; i++) p.hull([...cut(a0 + ((a1 - a0) * i) / n), ...cut(a0 + ((a1 - a0) * (i + 1)) / n)], PAINT_L);
}

function drawBody(p, sh) {
  p.bev(0, 0, 52, 14.6, 3.4, 2.4, TRIM, 0.7); // chassis
  loft(p, [nose(13, 9.75, 13.2, 14.75), nose(20, 9.8, 13.05, 14.6), nose(24.8, 9.6, 12.8, 14.2), nose(27, 9.25, 12.4, 13.7), nose(27.9, 8.7, 11.9, 13.1, 5.6)], PAINT); // front: wings and nose
  loft(p, [flank(-27.4, 0.75), flank(-26.4, 0.1), flank(-18, 0), flank(-9.2, 0)], PAINT); // rear quarter
  p.hull([[14, 3.9, 14.95], [14, -3.9, 14.95], [22, 3.4, 14.75], [22, -3.4, 14.75], [25.6, 2.8, 14.15], [25.6, -2.8, 14.15], [14, 5, 14.4], [14, -5, 14.4], [25.6, 3.8, 13.8], [25.6, -3.8, 13.8]], PAINT_L); // the gloss on the bonnet
  // behind the doors: the inside (seen when they open), its floor, leather seats, a console with a bottle in ice and a case of money
  p.bev(1.8, 0, 22, 17.2, 5.2, 1.4, '#1b1715', 0.3); p.box(1.8, 0, 21, 15.6, 6.6, 0.15, '#2d221d');
  for (const y of [-4.6, 4.6]) {
    p.bev(5.6, y, 4.6, 5.2, 6.8, 3.8, LEATHER, 1); p.hull([[3, y - 2.5, 10.4], [3, y + 2.5, 10.4], [4.6, y - 2.5, 10.4], [4.6, y + 2.5, 10.4], [2.2, y - 2.1, 18.4], [2.2, y + 2.1, 18.4], [3.4, y - 2.1, 18.4], [3.4, y + 2.1, 18.4]], LEATHER); p.bev(2.5, y, 1.4, 2.8, 19, 1.9, LEATHER, 0.5);
    for (const o of [-1.2, 1.2]) p.tube([4.5, y + o, 11], [3.4, y + o, 17.8], 0.12, 0.12, '#6b4e3c', 5); // stitching
  }
  p.bev(-4.6, 0, 4.6, 15, 6.8, 3.8, LEATHER, 1); p.bev(-6.8, 0, 1.6, 15.4, 10.4, 8.2, LEATHER, 0.6);
  p.bev(1.4, 0, 9, 2.6, 6.8, 4.2, '#1d1a18', 0.6); p.tube([3, 0, 11], [3, 0, 13], 1.0, 1.15, CHROME, 10); p.tube([3, 0, 12], [3.5, 0.2, 15.6], 0.55, 0.5, '#2f5436', 8); p.tube([3.5, 0.2, 15.6], [3.7, 0.3, 16.8], 0.28, 0.25, '#c9a54a', 7);
  p.bev(-1, 0, 3.6, 2.4, 11, 1.1, '#3b2a1c', 0.25); p.box(-1, 0, 0.6, 2.5, 12.1, 0.12, '#c9a54a');
  // ---- greenhouse: curved windscreen, roof, the square rear ----
  p.hull([[13.3, 9.0, 14.1], [13.3, -9.0, 14.1], [14, 0, 14.15], [12.4, 9.0, 14.1], [12.4, -9.0, 14.1], [10.2, 8.2, 23.2], [10.2, -8.2, 23.2], [10.75, 0, 23.25], [9.3, 8.2, 23.2], [9.3, -8.2, 23.2]], GLASS); // windscreen
  const roof = (z, x0, x1, y) => [...ring(x0, [[y * 0.92, z]]), ...ring(x1, [[y * 0.92, z]]), ...ring((x0 + x1) / 2, [[y, z]]), ...ring(x0 + 0.8, [[y * 0.99, z]]), ...ring(x1 - 0.8, [[y * 0.99, z]])];
  loft(p, [roof(22.9, -26.6, 10.5, 8.6), roof(23.6, -26.5, 10.2, 8.45), roof(24.25, -26, 9.4, 7.7), roof(24.55, -25.2, 8.2, 6)], PAINT); // roof
  loft(p, [ring(-27, [[8.45, 14], [7.95, 23]]), ring(-25.8, [[9.15, 14], [8.35, 23.1]]), ring(-10.4, [[9.15, 14], [8.35, 23.1]]), ring(-9.2, [[9.1, 14], [8.3, 23.1]])], PAINT); // the rear body up to the roof
  p.hull([[-26.9, 7.6, 15.4], [-26.9, -7.6, 15.4], [-27.25, 7.6, 15.4], [-27.25, -7.6, 15.4], [-26.6, 7.1, 22.2], [-26.6, -7.1, 22.2], [-26.95, 7.1, 22.2], [-26.95, -7.1, 22.2]], GLASS); // rear window
  p.box(-27.45, 0, 0.3, 8, 23.0, 0.75, RED); p.tube([-27.35, -5.4, 16], [-27.45, 1.4, 16.3], 0.2, 0.2, TRIM, 5); // high brake light, rear wiper
  p.tube([-27.3, -6.6, 22.7], [-28, -6.6, 23], 0.3, 0.3, PAINT, 6); p.hull([[-26.6, 6.5, 22.9], [-26.6, -6.5, 22.9], [-28.3, 6, 23.2], [-28.3, -6, 23.2], [-26.6, 6.5, 23.5], [-26.6, -6.5, 23.5]], PAINT); // rear spoiler
  for (const s of both) {
    pane(p, s, -24.6, -11, -24.2, -11, 15.4, 21.8); // the third side window
    for (const [x0, x1, z0, z1] of [[-24.6, -11, 15.4, 15.4], [-24.2, -11, 21.8, 21.8], [-24.6, -24.2, 15.4, 21.8], [-11, -11, 15.4, 21.8]]) p.tube([x0, s * (along(GH, z0) + 0.2), z0], [x1, s * (along(GH, z1) + 0.2), z1], 0.18, 0.18, CHROME, 5);
    p.tube([13.2, s * 9.15, 14.1], [10.2, s * 8.4, 23.2], 0.55, 0.5, TRIM, 8); // A pillar
    p.tube([-9.2, s * 9.2, 14.1], [-9.2, s * 8.42, 23.2], 0.7, 0.62, TRIM, 6); // C pillar
    p.tube([10.2, s * 8.45, 23.2], [-26.4, s * 8.45, 23.2], 0.28, 0.28, CHROME, 6); // gutter
    for (const x of WX) arch(p, x, s);
    // flanks: the character line, chrome along the sills, the vent on the wing
    for (const [x0, x1] of [[-27, -9.4], [13.4, 27]]) { p.tube([x0, s * (along(SIDE, 12.4) + 0.05), 12.4], [x1, s * (along(SIDE, 12.4) - 0.1), 12.4], 0.2, 0.2, CHROME, 6); p.tube([x0, s * 9.72, 8.2], [x1, s * 9.66, 8.2], 0.12, 0.12, PAINT_L, 5); }
    onSide(p, s, 21.6, 22.9, 9.4, 12, CHROME_D, 0.12); for (let i = 0; i < 4; i++) onSide(p, s, 21.7, 22.8, 9.7 + i * 0.55, 10 + i * 0.55, TRIM, 0.2);
    onSide(p, s, -24.6, -22, 9, 11.8, TRIM, 0.04); p.tube([-23.3, s * 9.78, 10.4], [-23.3, s * 9.9, 10.4], 1.05, 0.95, PAINT, 12); // fuel flap
    // running board on tube arms, chrome edge, rubber treads
    p.bev(1.2, s * 10.9, 24.6, 2.3, 4.0, 0.7, TRIM, 0.2); p.tube([-11.1, s * 12, 4.35], [13.5, s * 12, 4.35], 0.42, 0.42, CHROME, 8);
    for (const x of [-7.4, -2.4, 2.6, 7.6]) p.box(x, s * 10.9, 3.6, 1.5, 4.7, 0.12, '#1c1d20');
    for (const x of [-8, 1.2, 10]) p.tube([x, s * 10.9, 4.2], [x, s * 7, 4.6], 0.35, 0.35, TRIM, 6);
    // roof rails with feet
    p.tube([-24.5, s * 7.3, 25.3], [8.6, s * 7.3, 25.3], 0.36, 0.36, CHROME, 8); p.tube([8.6, s * 7.3, 25.3], [10, s * 7.3, 24.2], 0.36, 0.3, CHROME, 8); p.tube([-24.5, s * 7.3, 25.3], [-25.8, s * 7.3, 24.2], 0.36, 0.3, CHROME, 8);
    for (const x of [-18, -8, 2]) p.bev(x, s * 7.3, 1.4, 0.8, 24.2, 1.0, CHROME_D, 0.2);
    // tall vertical lamps in front, tall tail lamps in three parts
    p.hull([[27.3, s * 7.4, 6.8], [27.3, s * 9.3, 6.8], [26.4, s * 7.6, 13.4], [26.4, s * 9.35, 13.2], [28.1, s * 7.5, 7], [28.1, s * 8.9, 7], [27.5, s * 7.6, 13.2], [27.5, s * 9, 13]], TRIM);
    p.tube([28.15, s * 8.65, 7.3], [27.65, s * 8.75, 12.8], 0.3, 0.3, LED, 7);
    for (const z of [8.2, 9.8]) { p.tube([27.9, s * 7.95, z], [28.3, s * 7.95, z], 0.62, 0.55, CHROME, 10); p.tube([28.25, s * 7.95, z], [28.4, s * 7.95, z], 0.42, 0.34, '#fffbe4', 8); }
    p.tube([27.8, s * 8.1, 12.4], [28.05, s * 8.1, 12.4], 0.45, 0.35, '#d98a2a', 8); // indicator
    for (const [z0, z1] of [[9.4, 14], [14.3, 18.6], [18.9, 22.8]]) p.hull([[-27.2, s * 7.9, z0], [-27.2, s * (along(SIDE, Math.min(14, z0)) - 0.75), z0], [-27.65, s * 8, z0], [-27.65, s * 8.6, z0], [-27.0, s * 7.5, z1], [-27.0, s * 8.45, z1], [-27.45, s * 7.6, z1], [-27.45, s * 8.3, z1]], RED);
    p.tube([-27.72, s * 8.2, 10], [-27.52, s * 8.0, 22], 0.14, 0.14, '#ff5a48', 5);
    // bumper corners, fog lamps, parking sensors
    p.tube([28.1, s * 0.1, 5.6], [28.1, s * 7.6, 5.6], 1.45, 1.45, PAINT, 10); p.tube([28.1, s * 7.6, 5.6], [26.4, s * 9.5, 5.8], 1.45, 1.2, PAINT, 10);
    p.tube([-27.7, s * 0.1, 5.5], [-27.7, s * 7.8, 5.5], 1.35, 1.35, PAINT, 10); p.tube([-27.7, s * 7.8, 5.5], [-26.2, s * 9.4, 5.6], 1.35, 1.15, PAINT, 10);
    p.tube([29.3, s * 6.6, 5.4], [29.62, s * 6.6, 5.4], 0.75, 0.66, CHROME, 10); p.tube([29.55, s * 6.6, 5.4], [29.7, s * 6.6, 5.4], 0.52, 0.44, LED, 8);
    for (const y of [2.6, 5.2]) { p.tube([29.45, s * y, 6.3], [29.62, s * y, 6.3], 0.22, 0.2, CHROME_D, 7); p.tube([-29, s * y, 6.3], [-29.17, s * y, 6.3], 0.22, 0.2, CHROME_D, 7); }
    // twin exhaust tips
    p.tube([-25, s * 5.6, 3.8], [-29, s * 5.6, 3.8], 0.75, 0.75, CHROME_D, 9); p.tube([-29, s * 5.6, 3.8], [-29.6, s * 5.6, 3.8], 0.95, 0.95, CHROME, 12); p.tube([-29.55, s * 5.6, 3.8], [-29.7, s * 5.6, 3.8], 0.7, 0.7, TRIM, 10);
    // wipers, crease lines of the bonnet
    p.tube([13.3, s * 7.4, 14.6], [11.9, s * 2, 17], 0.18, 0.18, TRIM, 5);
    p.tube([13.6, s * 6.2, 14.85], [26, s * 5.2, 14.05], 0.14, 0.14, PAINT_L, 5);
  }
  // ---- the tall chrome grille: a shield with bars over a dark mesh ----
  p.hull([[27.4, 6.9, 7.3], [27.4, -6.9, 7.3], [27.4, 6.4, 13.2], [27.4, -6.4, 13.2], [28.2, 6.4, 7.6], [28.2, -6.4, 7.6], [28.2, 5.9, 12.9], [28.2, -5.9, 12.9]], TRIM);
  for (const [a, b] of [[[28.35, -6.5, 7.6], [28.35, 6.5, 7.6]], [[28.35, -6, 12.9], [28.35, 6, 12.9]], [[28.35, -6.5, 7.6], [28.35, -6, 12.9]], [[28.35, 6.5, 7.6], [28.35, 6, 12.9]]]) p.tube(a, b, 0.42, 0.42, CHROME, 8);
  for (let i = 1; i < 5; i++) p.tube([28.3, -6.1, 7.6 + i * 1.05], [28.3, 6.1, 7.6 + i * 1.05], 0.2, 0.2, CHROME_D, 6);
  for (let i = -5; i <= 5; i++) p.tube([28.22, i * 1.05, 7.8], [28.22, i * 1.0, 12.7], 0.08, 0.08, CHROME_D, 4);
  p.tube([28.4, 0, 10.3], [28.85, 0, 10.3], 1.35, 1.2, CHROME, 14); p.tube([28.83, 0, 10.3], [28.95, 0, 10.3], 0.75, 0.65, '#a8861f', 10); // badge
  p.box(29.5, 0, 0.2, 12.4, 5.9, 0.5, CHROME); p.hull([[29.2, 5.6, 4.3], [29.2, -5.6, 4.3], [29.2, 5.2, 5.4], [29.2, -5.2, 5.4], [29.55, 5.2, 4.4], [29.55, -5.2, 4.4], [29.55, 4.9, 5.3], [29.55, -4.9, 5.3]], TRIM); // chrome strip, lower intake
  for (let i = 0; i < 2; i++) p.tube([29.62, -5, 4.55 + i * 0.45], [29.62, 5, 4.55 + i * 0.45], 0.08, 0.08, CHROME_D, 4);
  p.box(29.68, 0, 0.16, 5.2, 3.0, 1.35, PLATE); p.box(-29.15, 0, 0.16, 5.4, 8.4, 1.5, PLATE);
  p.tube([-28.4, -3.6, 11.6], [-28.4, 3.6, 11.6], 0.32, 0.32, CHROME, 7); p.box(-28.1, 0, 0.3, 12, 7.2, 0.3, CHROME); // tailgate handle and strip
  p.tube([-27.6, 0, 3.4], [-30, 0, 3.4], 0.55, 0.55, CHROME_D, 8); p.tube([-30, 0, 3.4], [-30, 0, 4.3], 0.6, 0.5, CHROME, 8); // tow hitch
  // ---- roof: the team colour, the tinted sunroof, the antenna ----
  p.box(-12, 0, 8, 6.4, 24.45, 0.22, sh.C);
  p.bev(-0.6, 0, 9.6, 10.4, 24.45, 0.18, TRIM, 0.08); p.box(-0.6, 0, 8.8, 9.6, 24.6, 0.08, GLASS);
  p.tube([-6.6, -6, 24.55], [8, -6, 24.55], 0.1, 0.1, PAINT_L, 4); p.tube([-6.6, 6, 24.55], [8, 6, 24.55], 0.1, 0.1, PAINT_L, 4);
  p.hull([[-23, -0.5, 24.4], [-23, 0.5, 24.4], [-20, -0.4, 24.4], [-20, 0.4, 24.4], [-23.4, -0.12, 26.3], [-23.4, 0.12, 26.3], [-22.6, -0.1, 26.2], [-22.6, 0.1, 26.2]], TRIM);
  for (const x of WX) p.tube([x, -9, R], [x, 9, R], 0.8, 0.8, '#3a3d41', 6); // axles
  p.tube([-16.4, 0, R], [17.6, 0, R], 0.6, 0.6, '#3a3d41', 6); p.bev(-16.4, 0, 3.6, 3.4, R - 1.6, 3.2, '#3a3d41', 1); // drive shaft and differential
}

/** One door, hinged at x0: the skin follows the flank, the glass leans with the glasshouse; the front pair carries the mirrors. */
function drawDoor(p, s, x0, x1) {
  const a = x1 + 0.12, b = x0 - 0.12, m = (x0 + x1) / 2;
  p.hull(SIDE.flatMap(([z, y]) => [a, b].flatMap((x) => [0, -0.55].map((d) => [x, s * (y + 0.06 + d), Math.max(5.6, Math.min(14.2, z))]))), PAINT);
  for (const x of [a, b]) for (let i = 0; i + 1 < SIDE.length; i++) p.tube([x, s * (SIDE[i][1] + 0.08), Math.max(5.6, SIDE[i][0])], [x, s * (SIDE[i + 1][1] + 0.08), Math.min(14.2, SIDE[i + 1][0])], 0.11, 0.11, PAINT_L, 4); // shut lines
  pane(p, s, x1 + 0.6, x0 - 0.5, x1 + 0.6, x0 - 2.4, 14.6, 22.5);
  for (const [xa, za, xb, zb] of [[x1 + 0.4, 14.5, x0 - 0.4, 14.5], [x1 + 0.4, 22.7, x0 - 2.4, 22.7], [x1 + 0.4, 14.5, x1 + 0.4, 22.7], [x0 - 0.4, 14.5, x0 - 2.4, 22.7]]) { p.tube([xa, s * (along(GH, za) + 0.15), za], [xb, s * (along(GH, zb) + 0.15), zb], 0.3, 0.3, TRIM, 5); p.tube([xa, s * (along(GH, za) + 0.4), za], [xb, s * (along(GH, zb) + 0.4), zb], 0.12, 0.12, CHROME, 5); }
  p.tube([a, s * 9.86, 12.4], [b, s * 9.86, 12.4], 0.2, 0.2, CHROME, 6);
  p.bev(x1 + 2.3, s * 9.95, 2.1, 0.65, 11.0, 0.8, CHROME, 0.2); onSide(p, s, x1 + 1.1, x1 + 3.5, 10.6, 12.1, TRIM, 0.04); // handle in its hollow
  p.bev(m, s * 8.95, x0 - x1 - 1.4, 0.35, 6.2, 7.6, LEATHER, 0.12); p.bev(m - 0.6, s * 8.6, 3.6, 0.6, 9.6, 0.7, '#2d221d', 0.2); p.tube([m + 2, s * 8.7, 11.6], [m + 3.2, s * 8.7, 11.6], 0.25, 0.25, CHROME, 6); // door card, armrest, inside handle
  if (x0 > 5) {
    p.tube([x0 - 1.6, s * 9.3, 15.2], [x0 - 1.8, s * 10.9, 15.8], 0.4, 0.35, TRIM, 6);
    p.hull([[x0 - 0.8, s * 10.7, 15], [x0 - 2.6, s * 10.5, 15], [x0 - 0.6, s * 12.3, 15.2], [x0 - 2.4, s * 12.3, 15.2], [x0 - 1, s * 10.7, 17.4], [x0 - 2.6, s * 10.5, 17.3], [x0 - 0.8, s * 12.2, 17.2], [x0 - 2.4, s * 12.2, 17.1]], PAINT);
    p.box(x0 - 2.72, s * 11.4, 0.15, 1.5, 15.4, 1.6, '#9db4bd'); p.tube([x0 - 1.7, s * 10.6, 17.55], [x0 - 1.6, s * 12.3, 17.35], 0.22, 0.22, CHROME, 6); p.box(x0 - 0.55, s * 11.7, 0.12, 0.9, 16, 0.4, '#e0a040');
  }
}

/** A road wheel of the SUV around the origin: smooth tyre, chrome ring and ten paired spokes, red caliper behind them. */
function drawWheel(p, s) {
  const n = 22;
  p.tube([0, -2.25, 0], [0, -1.4, 0], R * 0.86, R * 0.99, RUB, n); p.tube([0, -1.4, 0], [0, 1.4, 0], R, R, RUB, n); p.tube([0, 1.4, 0], [0, 2.25, 0], R * 0.99, R * 0.86, RUB, n);
  for (const o of [-0.8, 0, 0.8]) p.tube([0, o - 0.08, 0], [0, o + 0.08, 0], R + 0.03, R + 0.03, '#08080a', n); // tread grooves
  p.tube([0, s * 2.25, 0], [0, s * 2.38, 0], R * 0.76, R * 0.74, '#202023', n);
  p.tube([0, s * 2.3, 0], [0, s * 2.5, 0], 4.05, 4.0, CHROME, 24); p.tube([0, s * 2.42, 0], [0, s * 2.56, 0], 3.5, 3.45, '#101113', 24);
  for (let i = 0; i < 5; i++) for (const d of [-0.16, 0.16]) { const a = (i / 5) * Math.PI * 2; p.tube([Math.cos(a) * 0.9, s * 2.82, Math.sin(a) * 0.9], [Math.cos(a + d) * 3.7, s * 2.62, Math.sin(a + d) * 3.7], 0.34, 0.26, CHROME, 6); }
  p.tube([0, s * 2.5, 0], [0, s * 3.0, 0], 1.15, 0.9, CHROME, 14); p.tube([0, s * 3.0, 0], [0, s * 3.15, 0], 0.5, 0.35, '#a8861f', 10);
  K.boltRing(p, 0, s * 2.95, 0, 0.82, 5, s, CHROME_D, 0.16);
}

export function buildSuv({ g, mat, S, sh, look }) {
  if (hasCar(look)) return buildVipCar({ g, mat, S, sh, look }); // the other factions' VIPs have cars of their own
  S *= 0.95; // smaller (Bene 18.12.2026; was 1.1)
  solid(g, mat, S, 0, 'bsv-body', sh, (p) => drawBody(p, sh));
  K.detail(g, mat, S, 0, 'bsv-detail', sh, (p) => {
    for (const s of both) {
      for (const x of WX) p.bev(x, s * 9.3, 4.6, 0.5, R - 2.2, 4.4, '#8e2a20', 0.2); // brake calipers behind the rims
      K.chips(p, (u, v, d) => [u, s * (along(SIDE, v) + 0.06 + d), v], -26, -10, 5.6, 7.4, 0, 8, ['#6b5a3c', '#8d7a56'], 6 + s, 1.1); // dust on the sills
      K.chips(p, (u, v, d) => [u, s * (along(SIDE, v) + 0.06 + d), v], 13.6, 26, 5.6, 7.4, 0, 7, ['#6b5a3c', '#8d7a56'], 2 + s, 1.1);
    }
    K.antenna(p, -25.4, -6.6, 24.3, 7, -0.3);
  });
  // ---- four doors, hinged at the front edge: they swing out when the six get out ----
  const doors = [];
  for (const s of both) for (const [x0, x1] of [[13, 1.8], [1.4, -9]]) {
    const d = pivotGroup(g, [x0, s * 9.5, 0], [x0, s * 9.5, 0], S);
    solid(d.I, mat, S, 0, `bsv-door|${x0}|${s}`, sh, (p) => drawDoor(p, s, x0, x1));
    doors.push({ G: d.G, s, rear: x0 < 5 });
  }
  // ---- wheels: chrome spoked rims ----
  const wheels = [];
  for (const s of both) for (const x of WX) {
    const w = pivotGroup(g, [x, s * WY, R], [x, s * WY, R], S), y = s * WY;
    if (!PERF.on) solid(w.I, mat, S, 0, `bsv-wheel|${x}|${s}`, null, (p) => p.at(x, y, 0, R, () => drawWheel(p, s)));
    else { const c = collector(S); c.wheel(x, R, R, y - 2.2, y + 2.2, RUB); c.wheel(x, R, 3.9, y + s * 2.2 - 0.15, y + s * 2.2 + 0.15, CHROME); c.box(x, y + s * 2.4, 6.6, 0.2, R - 0.3, 0.6, TRIM); c.flush(w.I, mat); }
    wheels.push(w.G);
  }
  return { suv: { doors, o: 0, lt: 0 }, wheels };
}

/** The doors swing open once the car is empty (they got out) and stay open. */
export function poseSuv(d, u, t, m) {
  const n = d.suv; if (n.riders) poseVipCar(n, u, t, m?.mv);
  const dt = n.lt ? Math.min(0.1, (t - n.lt) / 1000) : 0;
  n.lt = t;
  n.o += ((u.empty ? 1 : 0) - n.o) * (1 - Math.exp(-dt * 4));
  for (const dr of n.doors) dr.G.rotation.y = dr.s * (dr.rear ? 1.05 : 1.2) * n.o;
}
