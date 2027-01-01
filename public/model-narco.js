// model-narco.js - the "Narco-Pickup" (Tier II, Drug Cartel), after Bene's picture of a Ford Ranger, in white and sporty (Bene 18.12.2026): raked windscreen, black roof,
// wide black flares over chunky all-terrain tyres, LED light bar, C-shaped lamps, big black grille, side steps, a sports bar over the bed.
// Three Hoodlums ride in it. The two in the bed stand at the sports bar and turn to their side and to the rear (u.na = the angle each fires at, u.ns = shots fired:
// each kicks with his own shot); they sway with the truck (braking, accelerating, turning) and look round when there is nothing to shoot.
// The passenger sits in the front seat; a target on his side (or ahead, or behind): he leans out of the open window and fires; a target on the driver's side:
// he climbs up and sits in the window frame, firing across the roof.
// Units: field units as in model-technical.js: x forward, y sideways, z height.
import * as THREE from 'three';
import { collector, pivotGroup } from './model-tank.js';
import { solid } from './model-parts.js';
import * as K from './model-kit.js';
import { PERF } from './perf.js';
import { buildSoldier, poseSoldier } from './model-soldier.js';

const BODY = '#eceeeb', BODY_L = '#f7f8f6', BODY_D = '#c9cdca', ROOF = '#1b1c1e', GLASS = '#1d2a33', DARK = '#262729', BLACK = '#121213', BED = '#2f3134', STEEL = '#6b7076';
const LED = '#f5f2dc', LAMP = '#2a2d31', MUD = '#7a6646', CREAM = '#dcd6bd', RED = '#a3271c', SEAT = '#252628', CHROME = '#b9bec3', SKIN = '#b07d58';
const R = 5.6, WX = [16.5, -15.5], WY = 9.9;
const HIP = 8.4; // the soldier's hip height (model-soldier.js HIPZ)
const TWIST = 1.75, SEAT_HIP = 10.6, SILL_HIP = 17.2, WIN_Y = 8.9; // the passenger: hips on the seat, or on the window frame of his door
const norm = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, l) => Math.max(-l, Math.min(l, v));

// ---- the bodywork is lofted: cross-sections joined to each other, so that nothing is a plain box (as on the Technical) ----
const lerp = (a, b, k) => a + (b - a) * k;
const along = (tab, z) => { let i = 1; while (i < tab.length - 1 && tab[i][0] < z) i++; const [z0, y0] = tab[i - 1], [z1, y1] = tab[i]; return lerp(y0, y1, Math.max(0, Math.min(1, (z - z0) / (z1 - z0)))); };
const SIDE = [[5, 8.55], [6.4, 9.2], [9.4, 9.45], [12.2, 9.25], [13.6, 8.8]]; // half width of the flanks by height
const GH = [[13.4, 8.75], [21.4, 8.05]]; // half width of the glasshouse: it leans in a little
const ring = (x, half) => half.flatMap(([y, z]) => [[x, y, z], [x, -y, z]]);
const loft = (p, list, col) => { for (let i = 0; i + 1 < list.length; i++) p.hull([...list[i], ...list[i + 1]], col); };
/** A cross-section of the lower body at x, narrowed by k; top = its height. */
const flank = (x, k = 0, top = 13.6, z0 = 5) => ring(x, SIDE.map(([z, y]) => [y - k, Math.max(z0, Math.min(top, z))]));
/** The nose at x: half width, height of the shoulder and of the crown. */
const nose = (x, w, zs, zc, z0 = 5) => ring(x, [[w * 0.9, z0], [w, z0 + 1.4], [w * 1.01, zs - 1], [w * 0.92, zs + 0.2], [w * 0.68, zc - 0.2], [w * 0.34, zc]]);
/** An arched flare over the wheel at x on side s. */
function arch(p, x, s, col) {
  const at = (a, r, y) => [x + Math.cos(a) * r, s * y, R + Math.sin(a) * r];
  const cut = (a) => [at(a, 5.95, 8.9), at(a, 6.35, 9.0), at(a, 6.7, 10.0), at(a, 6.5, 10.6), at(a, 6.15, 10.7), at(a, 5.95, 10.4)]; // a slim lip, not a thick bar (Bene 01.01.2027: less toy-like)
  const n = 10, a0 = 0.02 * Math.PI, a1 = 0.98 * Math.PI;
  for (let i = 0; i < n; i++) p.hull([...cut(a0 + ((a1 - a0) * i) / n), ...cut(a0 + ((a1 - a0) * (i + 1)) / n)], col);
}
/** The dark opening behind a wheel. */
const well = (p, x, s) => p.hull([0, 1, 2, 3, 4, 5, 6, 7, 8].flatMap((i) => { const a = (i / 8) * Math.PI; return [9.3, 9.52].map((y) => [x + Math.cos(a) * 6.2, s * y, Math.max(5, R + Math.sin(a) * 6.2)]); }).concat([9.3, 9.52].flatMap((y) => [[x - 6.2, s * y, 5], [x + 6.2, s * y, 5]])), BLACK);

function drawBody(p, sh) {
  const both = [-1, 1];
  // ---- chassis, flanks, nose ----
  p.bev(0, 0, 50, 14, 3.2, 2.2, DARK, 0.6);
  loft(p, [flank(-8.8), flank(1.5), flank(12.6, 0.02)], BODY); // the four doors up to the waistline, bulging
  loft(p, [nose(12.4, 9.3, 12.3, 13.85), nose(18, 9.35, 12.15, 13.65), nose(23.6, 9.1, 11.75, 13.05), nose(26.4, 8.7, 11.2, 12.3), nose(27.5, 7.9, 10.5, 11.5, 5.6)], BODY);
  p.hull([[13, 3.4, 13.95], [13, -3.4, 13.95], [13.6, 3.6, 14.55], [13.6, -3.6, 14.55], [22.4, 3.1, 13.75], [22.4, -3.1, 13.75], [23.6, 2.7, 13.1], [23.6, -2.7, 13.1], [13, 4.4, 13.4], [13, -4.4, 13.4], [23.6, 3.6, 12.7], [23.6, -3.6, 12.7]], BODY_L); // the power bulge
  for (const y of [-2.2, 0, 2.2]) p.slab([17.6, 20.8, y - 0.55, y + 0.55, 13.9], [17.9, 20.5, y - 0.4, y + 0.4, 14.35], BLACK); // its vents
  p.hull([[5.9, 3.0, 22.62], [5.9, -3.0, 22.62], [-4.6, 3.0, 22.62], [-4.6, -3.0, 22.62], [5.4, 2.6, 22.95], [5.4, -2.6, 22.95], [-4.2, 2.6, 22.95], [-4.2, -2.6, 22.95]], sh.C); // the team colour on the roof
  // ---- cab: raked windscreen, domed black roof, the floor and seats inside ----
  p.hull([[12.4, 8.5, 13.4], [12.4, -8.5, 13.4], [11.6, 8.5, 13.4], [11.6, -8.5, 13.4], [12.9, 0, 13.45], [9.0, 7.9, 21.5], [9.0, -7.9, 21.5], [8.2, 7.9, 21.5], [8.2, -7.9, 21.5], [9.45, 0, 21.55]], GLASS); // windscreen, slightly curved
  const roof = (z, x0, x1, y) => [...ring(x0, [[y * 0.88, z]]), ...ring(x1, [[y * 0.88, z]]), ...ring((x0 + x1) / 2, [[y, z]]), ...ring(x0 + 0.7, [[y * 0.98, z]]), ...ring(x1 - 0.7, [[y * 0.98, z]])];
  loft(p, [roof(21.3, -6.7, 9.3, 8.45), roof(21.95, -6.4, 9.0, 8.2), roof(22.45, -5.6, 8.2, 7.1), roof(22.65, -4.8, 7.2, 5)], ROOF);
  p.hull([[-8.6, 8.1, 13.4], [-8.6, -8.1, 13.4], [-9.3, 8.1, 13.4], [-9.3, -8.1, 13.4], [-6.5, 7.8, 21.4], [-6.5, -7.8, 21.4], [-7.2, 7.8, 21.4], [-7.2, -7.8, 21.4]], GLASS); // rear window
  p.box(1.5, 0, 18, 16, 6.4, 0.4, SEAT); p.bev(10.8, 0, 2.6, 16, 12.2, 2.1, '#1c1d1f', 0.7); // floor, dashboard
  p.box(10, 1.2, 0.5, 2.6, 13.8, 1.5, '#2e4b63'); // the screen in the dashboard
  for (const y of [-4.4, 4.4]) { // front seats with headrests
    p.bev(-0.6, y, 4.6, 4.8, 6.8, 3.6, SEAT, 0.9);
    p.hull([[-1.7, y - 2.3, 10.4], [-1.7, y + 2.3, 10.4], [-0.2, y - 2.3, 10.4], [-0.2, y + 2.3, 10.4], [-2.9, y - 2, 18.4], [-2.9, y + 2, 18.4], [-1.6, y - 2, 18.4], [-1.6, y + 2, 18.4]], SEAT);
    p.bev(-2.6, y, 1.3, 2.6, 18.9, 1.8, SEAT, 0.4);
  }
  p.bev(-6.4, 0, 3.6, 15, 6.8, 3.6, SEAT, 0.9); p.bev(-7.4, 0, 1.6, 15, 10.4, 7, SEAT, 0.5); // rear bench
  // the driver: jacket, head, cap, both arms to the wheel
  p.hull([[-1.2, 2.6, 10.4], [-1.2, 6.2, 10.4], [1.0, 2.8, 10.4], [1.0, 6.0, 10.4], [-1.6, 2.2, 15.4], [-1.6, 6.6, 15.4], [0.4, 2.6, 15.6], [0.4, 6.2, 15.6]], '#31343a');
  p.tube([-0.5, 4.4, 15.4], [-0.3, 4.4, 17.0], 0.75, 0.7, SKIN, 7);
  p.hull([[-1.4, 3.3, 17], [-1.4, 5.5, 17], [0.7, 3.4, 16.8], [0.7, 5.4, 16.8], [-1.5, 3.2, 18.6], [-1.5, 5.6, 18.6], [0.8, 3.4, 18.4], [0.8, 5.4, 18.4], [1.1, 4.4, 17.6]], SKIN);
  p.tube([-0.35, 4.4, 18.45], [-0.35, 4.4, 19.45], 1.35, 1.0, BLACK, 9); p.box(1.1, 4.4, 1.2, 1.8, 18.55, 0.25, BLACK); // cap with its peak
  p.box(0.85, 4.4, 0.2, 1.9, 17.7, 0.45, BLACK); // dark glasses
  for (const d of [-2, 2]) { p.tube([-0.4, 4.4 + d, 15], [3.4, 4.4 + d * 1.05, 13.2], 0.75, 0.62, '#31343a', 7); p.tube([3.4, 4.4 + d * 1.05, 13.2], [7.9, 4.4 + d * 0.65, 14.9], 0.6, 0.45, '#31343a', 7); p.bev(8.2, 4.4 + d * 0.65, 0.9, 0.8, 14.5, 0.8, SKIN, 0.2); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, c = (i + 1) / 12 * Math.PI * 2; p.tube([8.4 + Math.sin(a) * 0.9, 4.4 + Math.cos(a) * 2, 15 + Math.sin(a) * 1.7], [8.4 + Math.sin(c) * 0.9, 4.4 + Math.cos(c) * 2, 15 + Math.sin(c) * 1.7], 0.28, 0.28, BLACK, 5); } // steering wheel
  p.tube([8.4, 4.4, 15], [10.2, 4.4, 14.2], 0.35, 0.35, BLACK, 5);
  for (const s of both) {
    const full = s > 0; // the driver's side has all its glass; the passenger's front window is wound down
    const gl = (xb0, xb1, xt1, xt0) => p.hull([[xb0, 13.5], [xb1, 13.5], [xt1, 21.35], [xt0, 21.35]].flatMap(([x, z]) => [-0.2, 0.2].map((d) => [x, s * (along(GH, z) - 0.1 + d), z])), GLASS);
    if (full) { gl(1.4, 11.9, 8.7, 1.4); gl(-8.3, 1.0, 1.0, -6.3); }
    else { gl(-8.3, 1.0, 1.0, -6.3); p.box(6.4, s * 8.8, 10.6, 0.4, 13.2, 0.4, BLACK); } // the top edge of the wound-down glass in the door
    p.tube([12.3, s * 8.75, 13.4], [8.9, s * 8.0, 21.6], 0.5, 0.45, BLACK, 7); // A pillar
    p.tube([1.2, s * 8.75, 13.4], [1.2, s * 8.05, 21.5], 0.62, 0.55, BLACK, 6); // B pillar
    p.tube([-8.6, s * 8.7, 13.4], [-6.6, s * 8.0, 21.6], 0.65, 0.55, BLACK, 7); // C pillar
    p.tube([8.9, s * 8.05, 21.5], [-6.5, s * 8.05, 21.5], 0.32, 0.32, BLACK, 6); // gutter
    p.tube([-8.6, s * 8.85, 13.55], [12.4, s * 8.85, 13.55], 0.28, 0.28, BLACK, 6); // window sill
    // ---- flanks: the sporty stripe in the team colour, shut lines, handles ----
    const onSide = (x0, x1, z0, z1, col, lift = 0.06) => p.hull([[x0, z0], [x1, z0], [x1, z1], [x0, z1]].flatMap(([x, z]) => [-0.1, lift].map((d) => [x, s * (along(SIDE, z) + d), z])), col);
    onSide(-8.8, 12.6, 9.3, 10.4, sh.C, 0.14); onSide(-8.8, 12.6, 8.55, 8.95, BLACK, 0.12);
    for (const x of [-8.1, 1.2, 12.2]) { onSide(x - 0.14, x + 0.14, 5.7, 9.4, BODY_D, 0.1); onSide(x - 0.14, x + 0.14, 10.5, 13.3, BODY_D, 0.1); }
    for (const x of [-5.6, 6]) { p.bev(x, s * 9.3, 2.2, 0.7, 11.4, 0.75, BLACK, 0.2); p.box(x - 0.5, s * 9.68, 0.9, 0.12, 11.6, 0.35, CHROME); } // door handles
    p.tube([-8.6, s * 9.36, 12.5], [12.5, s * 9.36, 12.5], 0.12, 0.12, BODY_L, 5); // the waist crease
    // mirrors on stalks, with glass
    p.tube([11.2, s * 8.8, 14.6], [10.9, s * 10.4, 15.2], 0.35, 0.35, BLACK, 6); p.bev(10.9, s * 11.1, 1.7, 1.9, 14.5, 2.2, BODY, 0.55); p.box(10.0, s * 11.1, 0.15, 1.5, 14.8, 1.5, '#9db4bd'); p.box(11.75, s * 11.4, 0.2, 0.9, 15.3, 0.4, '#e08a2a');
    for (const x of WX) { well(p, x, s); arch(p, x, s, BLACK); p.box(x - 7.4, s * 9.7, 0.4, 2.4, 2.4, 4.2, BLACK); p.box(x - 7.6, s * 9.9, 0.1, 1.6, 3, 1.4, BODY_D); } // wheel wells, flares, mud flaps
    // tube side steps
    p.tube([-8.4, s * 10.7, 4.6], [9.4, s * 10.7, 4.6], 0.75, 0.75, BLACK, 10); for (const x of [-6, 0.5, 7]) p.tube([x, s * 10.7, 4.6], [x, s * 7, 4.6], 0.4, 0.4, DARK, 6);
    for (const x of [-4, 3]) p.box(x, s * 10.7, 4.4, 1.1, 5.25, 0.18, STEEL);
    // lamps: C-shaped LEDs, fog lamps, red tow hooks, tail lamps in two parts
    p.hull([[27.1, s * 5.2, 9.7], [27.1, s * 8.6, 9.7], [27.1, s * 5.2, 12.1], [27.1, s * 8.2, 12.1], [27.75, s * 5.4, 9.85], [27.75, s * 8.3, 9.85], [27.75, s * 5.4, 11.9], [27.75, s * 8.0, 11.9]], LAMP);
    p.box(27.85, s * 6.9, 0.18, 2.9, 11.5, 0.34, LED); p.box(27.85, s * 6.9, 0.18, 2.9, 10.05, 0.34, LED); p.box(27.85, s * 5.6, 0.18, 0.34, 10.05, 1.8, LED);
    p.tube([27.7, s * 7.4, 10.95], [28.05, s * 7.4, 10.95], 0.55, 0.42, '#fffbe4', 10);
    p.tube([28.3, s * 6.8, 6.1], [28.95, s * 6.8, 6.1], 0.85, 0.75, BLACK, 10); p.tube([28.9, s * 6.8, 6.1], [29.05, s * 6.8, 6.1], 0.55, 0.45, '#fff3c4', 10);
    p.bev(28.9, s * 3.4, 1.1, 0.7, 4.6, 1.2, RED, 0.2);
    p.bev(-27.45, s * 8.0, 0.6, 1.7, 8.2, 5, RED, 0.2); p.box(-27.8, s * 8.0, 0.12, 1.3, 9.6, 0.9, LED); p.box(-27.8, s * 8.0, 0.12, 1.3, 11.7, 0.6, '#ff6a55');
    // bumpers bent round the corners
    p.tube([28.2, s * 0.1, 5.5], [28.2, s * 7.2, 5.5], 1.25, 1.25, BLACK, 10); p.tube([28.2, s * 7.2, 5.5], [26.2, s * 9.3, 5.7], 1.25, 1.0, BLACK, 10);
    p.tube([-27.9, s * 0.1, 5.3], [-27.9, s * 7.6, 5.3], 1.0, 1.0, BLACK, 10); p.tube([-27.9, s * 7.6, 5.3], [-26.4, s * 9.2, 5.3], 1.0, 0.85, BLACK, 10);
    // the bed walls, rounded outside, with a rail on top
    const wall = (x, k) => [...SIDE.map(([z, y]) => [x, s * (y - k), Math.min(13.2, z + 0.4)]), [x, s * 7.9, 5.4], [x, s * 7.9, 13.2]];
    loft(p, [wall(-27, 0.6), wall(-26, 0.05), wall(-9.4, 0)], BODY);
    p.tube([-27, s * 8.45, 13.45], [-9, s * 8.55, 13.45], 0.55, 0.55, BLACK, 8);
    onSide(-26, -9.6, 9.3, 10.4, sh.C, 0.14); onSide(-26, -9.6, 8.55, 8.95, BLACK, 0.12);
    onSide(-20.6, -18.2, 11, 12.9, BODY_D, 0.1); // fuel flap
  }
  // ---- nose: hexagonal grille with mesh and bar, skid plate, number plates ----
  p.hull([[27.2, 4.4, 7.1], [27.2, -4.4, 7.1], [27.2, 5.0, 9.6], [27.2, -5.0, 9.6], [27.2, 4.2, 11.7], [27.2, -4.2, 11.7], [27.85, 4.1, 7.35], [27.85, -4.1, 7.35], [27.85, 4.6, 9.6], [27.85, -4.6, 9.6], [27.85, 3.9, 11.45], [27.85, -3.9, 11.45]], BLACK);
  for (let i = 0; i < 5; i++) p.tube([27.95, -4.2, 7.75 + i * 0.82], [27.95, 4.2, 7.75 + i * 0.82], 0.13, 0.13, '#43464b', 5);
  for (let i = -3; i <= 3; i++) p.tube([27.93, i * 1.2, 7.5], [27.93, i * 1.2, 11.3], 0.09, 0.09, '#43464b', 4);
  p.tube([28.15, -4.4, 9.95], [28.15, 4.4, 9.95], 0.28, 0.28, CHROME, 7); p.tube([28.1, -1.6, 9.95], [28.55, -1.6, 9.95], 0.4, 0.3, CHROME, 8); p.tube([28.1, 1.6, 9.95], [28.55, 1.6, 9.95], 0.4, 0.3, CHROME, 8);
  p.hull([[28.6, 4.4, 4.4], [28.6, -4.4, 4.4], [29.2, 4.2, 4.4], [29.2, -4.2, 4.4], [27.2, 3.6, 2.6], [27.2, -3.6, 2.6], [26.2, 3.6, 2.8], [26.2, -3.6, 2.8]], STEEL); // skid plate
  p.box(29.45, 0, 0.18, 4.6, 5.1, 1.3, CREAM);
  // ---- roof: light bar with six lamps, rails, shark fin; the snorkel up the driver's A pillar ----
  p.bev(7.4, 0, 1.5, 13.4, 22.75, 1.3, BLACK, 0.35);
  for (let i = 0; i < 6; i++) { const y = -5.25 + i * 2.1; p.tube([8.0, y, 23.4], [8.35, y, 23.4], 0.72, 0.62, LED, 10); p.tube([8.3, y, 23.4], [8.45, y, 23.4], 0.26, 0.2, '#fffbe4', 8); }
  for (const s of both) { p.tube([6.4, s * 6.9, 22.2], [7.3, s * 6.6, 23.0], 0.3, 0.3, BLACK, 5); p.tube([5, s * 7.1, 23.0], [-5, s * 7.1, 23.0], 0.3, 0.3, BLACK, 7); for (const x of [-5, -0.2, 4.8]) p.tube([x, s * 7.1, 21.9], [x, s * 7.1, 23.0], 0.32, 0.32, BLACK, 6); }
  p.hull([[-4.6, -0.35, 22.5], [-4.6, 0.35, 22.5], [-2.2, -0.3, 22.6], [-2.2, 0.3, 22.6], [-4.8, -0.12, 24.2], [-4.8, 0.12, 24.2], [-4.1, -0.1, 24.1], [-4.1, 0.1, 24.1]], BLACK);
  p.tube([14.6, 9.5, 11.4], [12.6, 9.7, 13.6], 0.75, 0.75, DARK, 9); p.tube([12.6, 9.7, 13.6], [9.9, 9.0, 21.6], 0.62, 0.62, DARK, 9); p.tube([9.9, 9.0, 21.6], [9.9, 9.0, 23.2], 0.62, 0.62, DARK, 9);
  p.bev(10.4, 9.0, 2.0, 1.6, 22.6, 1.6, BLACK, 0.45); p.box(11.45, 9.0, 0.15, 1.2, 22.85, 1.1, '#43464b');
  for (const y of [-3.6, 3.2]) p.tube([12.7, y, 14.1], [10.9, y - 2.6, 17.6], 0.14, 0.14, BLACK, 5); // wipers
  // ---- the bed: ribbed floor, bulkhead, tailgate, the sports bar ----
  p.box(-17.9, 0, 18.4, 16.6, 5.6, 0.6, BED);
  for (let i = 0; i < 7; i++) p.box(-17.9, -6 + i * 2, 17.6, 0.5, 6.2, 0.2, '#43464a');
  p.bev(-8.9, 0, 0.8, 16.6, 5.6, 8, BODY_D, 0.25);
  loft(p, [ring(-27.5, [[7.4, 5.8], [7.9, 9], [7.7, 13]]), ring(-26.9, [[8.2, 5.4], [8.7, 9], [8.2, 13.4]]), ring(-26, [[8.2, 5.4], [8.5, 9], [8.1, 13.3]])], BODY); // tailgate
  p.tube([-27.1, -7.8, 13.5], [-27.1, 7.8, 13.5], 0.5, 0.5, BLACK, 8); p.bev(-27.65, 0, 0.3, 3.2, 11.2, 1, DARK, 0.1); p.box(-27.7, 0, 0.15, 12, 8.3, 0.25, BODY_D);
  p.box(-28.95, 0, 0.18, 4.6, 6.4, 1.4, CREAM);
  for (const s of both) {
    p.tube([-10.6, s * 8.4, 12.8], [-10.8, s * 7.6, 25], 0.7, 0.62, BLACK, 8); p.tube([-12.6, s * 8.4, 12.8], [-12.4, s * 7.6, 24.6], 0.55, 0.5, BLACK, 8);
    p.tube([-12.4, s * 7.8, 22], [-18.4, s * 8.4, 13.4], 0.5, 0.5, BLACK, 8); // braces down to the bed walls
    for (const z of [16, 20]) p.tube([-10.7, s * (8.4 - (z - 12.8) * 0.066), z], [-12.5, s * (8.4 - (z - 12.8) * 0.066), z], 0.3, 0.3, BLACK, 6);
  }
  p.tube([-10.8, -7.6, 25], [-10.8, 7.6, 25], 0.7, 0.7, BLACK, 8); p.tube([-12.4, -7.6, 24.6], [-12.4, 7.6, 24.6], 0.55, 0.55, BLACK, 8);
  p.bev(-11.2, 0, 1.2, 4.6, 25.4, 0.7, RED, 0.2); // brake light on the bar
  for (const y of [-5.4, -3.4, 3.4, 5.4]) { p.tube([-11.6, y, 26], [-10.4, y, 26], 0.55, 0.85, DARK, 10); p.tube([-10.4, y, 26], [-10.2, y, 26], 0.7, 0.6, LED, 10); }
  // exhaust
  p.tube([-18, -6.6, 3.4], [-28.2, -6.6, 3.4], 0.5, 0.5, STEEL, 8); p.tube([-28.2, -6.6, 3.4], [-29.4, -6.6, 3.4], 0.75, 0.75, CHROME, 10); p.tube([-29.35, -6.6, 3.4], [-29.5, -6.6, 3.4], 0.55, 0.55, BLACK, 10);
}

/** What lies in the bed and on the body besides: cargo in the corners (the gunners stand in the middle), antenna, wear, rivets. */
function drawDetail(p) {
  for (const [x, y, a, col] of [[-11.4, 5.9, 1.2, '#2b2f2c'], [-24.4, -5.4, 0.3, '#57503c']]) p.at(x, y, a, 6.2, () => { // duffel bags, one gapes: bundles of notes
    p.tube([-2.2, 0, 1.3], [2.2, 0, 1.3], 1.45, 1.45, col, 10); p.tube([-2.8, 0, 1.2], [-2.2, 0, 1.3], 0.7, 1.45, col, 10); p.tube([2.2, 0, 1.3], [2.8, 0, 1.2], 1.45, 0.7, col, 10);
    for (const o of [-1, 1]) p.tube([o, -1.5, 1.3], [o, 0, 2.9], 0.18, 0.18, BLACK, 5), p.tube([o, 0, 2.9], [o, 1.5, 1.3], 0.18, 0.18, BLACK, 5);
    for (let i = 0; i < 3; i++) { p.bev(-0.9 + i * 0.9, 0.15 * (i - 1), 0.75, 1.5, 2.55, 0.55, '#6f8f5a', 0.1); p.box(-0.9 + i * 0.9, 0.15 * (i - 1), 0.8, 0.3, 3.1, 0.06, CREAM); }
  });
  K.jerrycan(p, -24.4, 5.6, 6.2, Math.PI / 2, '#8a2f22'); K.jerrycan(p, -24.4, 3.6, 6.2, Math.PI / 2, '#4d5530');
  K.ammoCan(p, -11.4, -5.8, 6.2, 0.2); K.ammoCan(p, -11.2, -5.6, 8.75, -0.2, '#5b6146');
  K.tarp(p, [-10.4, -3.2, 7.2], [-10.4, 3, 7.2], 1.05, '#8c8663');
  K.antenna(p, -8.6, -7.8, 13.6, 17, -0.14);
  for (const s of [-1, 1]) {
    K.chips(p, (u, v, d) => [u, s * (along(SIDE, v) + 0.08 + d), v], -7.8, 11.8, 5.4, 7.6, 0, 16, [MUD, '#8d7a56', '#6b5a3c'], 4 + s, 1.3); // dust and mud low on the flanks
    K.chips(p, (u, v, d) => [u, s * (along(SIDE, v) + 0.08 + d), v], -25.5, -10, 5.8, 7.8, 0, 9, [MUD, '#8d7a56'], 8 + s, 1.2);
    for (let i = 1; i < 10; i += 2) for (const x of WX) { const a = (i / 10) * Math.PI, c = [x + Math.cos(a) * 6.4, s * 10.6, R + Math.sin(a) * 6.4]; K.rivets(p, c, c, 1, [0, s, 0], STEEL, 0.1); }
    for (const x of [-25, -18, -11]) p.tube([x, s * 8.2, 12.4], [x, s * 7.7, 11.8], 0.2, 0.2, STEEL, 6); // tie-down hooks
  }
  K.chain(p, [-28.3, -6, 8], [-28.3, -1.5, 8], 1.4, 8);
}

/** Builds the pickup into group g. */
export function buildNarco({ g, mat, S, sh, rank = '' }) {
  S *= 0.95; // smaller (Bene 18.12.2026; was 1.1)
  const both = [-1, 1];
  solid(g, mat, S, 0, 'nar-body', sh, (p) => drawBody(p, sh));
  K.detail(g, mat, S, 0, 'nar-detail', sh, drawDetail);
  // ---- improvised armour (research 'kuh', Kuhfänger & Platten): a bull bar, welded steel sheets on doors and bed, a plate with a slit on the windscreen; u.rf > 1 shows it ----
  const armor = new THREE.Group(); g.add(armor);
  const PLATE = '#575b55', PLATE2 = '#6a5742', WELD = '#232323', BOLT = '#9a9ea2', RUSTY = '#7a4a2c';
  solid(armor, mat, S, 0, 'nar-armor', sh, (a) => {
    for (const y of [-8.4, -4.2, 0, 4.2, 8.4]) a.tube([29.8, y, 3.2], [29.8, y, 10.8], 0.6, 0.6, PLATE, 8); // bull bar: uprights
    for (const [z, col, r] of [[3.6, PLATE, 0.65], [6.6, RUSTY, 0.45], [9.9, PLATE, 0.65]]) { a.tube([29.9, -9.2, z], [29.9, 9.2, z], r, r, col, 8); for (const s of both) a.tube([29.9, s * 9.2, z], [27.6, s * 9.8, z], r, r, col, 8); }
    for (const s of both) { a.tube([27.4, s * 8.6, 4.8], [29.8, s * 8.4, 4.8], 0.45, 0.45, PLATE, 6); a.tube([27.4, s * 8.6, 9.6], [29.8, s * 8.4, 9.6], 0.45, 0.45, PLATE, 6); }
    for (const s of both) {
      a.bev(2.4, s * 9.75, 17, 0.65, 5.1, 7.9, PLATE, 0.18); a.bev(2.4, s * 10.15, 8, 0.35, 5.9, 4.4, PLATE2, 0.1); // a sheet over both doors, a patch on it
      for (const x of [-5.7, 10.5]) K.weld(a, [x, s * 10.1, 5.4], [x, s * 10.1, 12.7], WELD, 0.28);
      K.weld(a, [-1.4, s * 10.4, 5.9], [-1.4, s * 10.4, 10.3], WELD, 0.2); K.weld(a, [6.2, s * 10.4, 5.9], [6.2, s * 10.4, 10.3], WELD, 0.2);
      K.rivets(a, [-5, s * 10.05, 6], [9.8, s * 10.05, 6], 7, [0, s, 0], BOLT, 0.36); K.rivets(a, [-5, s * 10.05, 12.2], [9.8, s * 10.05, 12.2], 7, [0, s, 0], BOLT, 0.36);
      a.bev(-17.9, s * 9.75, 17.4, 0.65, 6.3, 7, PLATE2, 0.18); a.bev(-17.9, s * 10.15, 6, 0.3, 8.2, 3, PLATE, 0.08); K.weld(a, [-26.4, s * 10.1, 6.6], [-9.4, s * 10.1, 6.6], WELD, 0.25);
      K.rivets(a, [-25.6, s * 10.05, 12.4], [-10.2, s * 10.05, 12.4], 8, [0, s, 0], BOLT, 0.36);
      K.chips(a, 'side', -5, 10, 6, 12, s * 10.1, 12, [RUSTY, '#8a5a36'], 3 + s, 1);
    }
    a.hull([[13.3, -8.4, 13.4], [13.3, 8.4, 13.4], [11.7, -8.1, 17.6], [11.7, 8.1, 17.6], [10.9, -8.1, 17.6], [10.9, 8.1, 17.6], [12.5, -8.4, 13.4], [12.5, 8.4, 13.4]], PLATE); // plate over the lower windscreen
    a.box(11.95, 0, 0.5, 13.6, 15.7, 0.55, GLASS); // the vision slit
    K.rivets(a, [12.9, -7.6, 14.4], [12.9, 7.6, 14.4], 9, [1, 0, 0], BOLT, 0.32);
  });
  armor.visible = false;
  // ---- wheels: chunky all-terrain tyres on gunmetal alloys ----
  const wheels = [];
  for (const s of both) for (const x of WX) {
    const w = pivotGroup(g, [x, s * WY, R], [x, s * WY, R], S), c = collector(S), y = s * WY;
    if (!PERF.on) K.detail(w.I, mat, S, 0, 'nar-wheel|' + x + '|' + s, null, (p) => p.at(x, y, 0, R, () => {
      K.tyre(p, R, 4.6, '#585d63', { blocks: 30 });
      for (const d of [-1, 1]) for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.52; p.tube([Math.cos(a) * 0.9, d * 2.82, Math.sin(a) * 0.9], [Math.cos(a) * 3.1, d * 2.64, Math.sin(a) * 3.1], 0.5, 0.36, '#585d63', 6); } // six spokes, they show the rolling
    }));
    else { c.wheel(x, R, R, y - 2.3, y + 2.3, BLACK); c.wheel(x, R, 3, y + s * 2.3 - 0.15, y + s * 2.3 + 0.15, '#585d63'); c.box(x, y + s * 2.5, 5, 0.2, R - 0.35, 0.7, DARK); c.flush(w.I, mat); }
    if (w.I.children[0]) w.I.children[0].castShadow = true;
    wheels.push(w.G);
  }
  // ---- the three Hoodlums: each in a lean group about his hips (sway, leaning out), inside it the body that turns to the target ----
  const man = (x, y, hip, rest, i) => {
    const L = new THREE.Group();
    L.position.set(x * S, hip * S, y * S);
    L.userData.crew = true;
    g.add(L);
    const gr = new THREE.Group();
    gr.position.set(0, -HIP * S, 0);
    L.add(gr);
    const d = buildSoldier({ g: gr, mat, S, sh, armed: true, weapon: 'uzi' + rank });
    d.lod = false;
    poseSoldier(d, 0, 0, 0, 0, 0.3 + i, 0.5 + i, false);
    gr.rotation.y = -rest;
    const gr2 = new THREE.Group(); // the same seat with a Sicario (research 'killer', u.sk): one of the two shows
    gr2.position.set(0, -HIP * S, 0); gr2.visible = false;
    L.add(gr2);
    const d2 = buildSoldier({ g: gr2, mat, S, sh, armed: true, weapon: 'sic' + rank });
    d2.lod = false;
    poseSoldier(d2, 0, 0, 0, 0, 0.3 + i, 0.5 + i, false);
    gr2.rotation.y = -rest;
    return { L, gr, d, gr2, d2, x, y, hip, rest, rel: rest, kick: 0, ns: 0, sw: [0, 0] };
  };
  const crew = [man(-18.6, 4.4, 6.2 + HIP, Math.PI / 2, 0), man(-18.6, -4.4, 6.2 + HIP, -Math.PI / 2, 1), man(3.6, -4.4, SEAT_HIP, 0, 2)];
  sit(crew[2].d); sit(crew[2].d2);
  return { nar: { crew, lt: 0, side: 0, sill: 0, S, armor }, wheels };
}
/** Seated: thighs forward, shins down (after poseSoldier). On the window frame the knees bend more, the shins hang into the cab. */
function sit(d, deep = 0) { for (const l of d.legs) { l.hip.rotation.z = 1.45; l.knee.rotation.z = -0.55 - 0.5 * deep; l.foot.rotation.z = -0.85; l.hip.rotation.y = -0.22 * l.side; } }

/** m: the drawn unit (acc, yr, mv) for the sway. */
export function poseNarco(d, u, t, m = {}) {
  const n = d.nar, head = (u.ang || 0) + (u.yaw || 0), dt = n.lt ? Math.min(0.1, (t - n.lt) / 1000) : 0, k = 1 - Math.exp(-dt * 9), S = n.S;
  n.lt = t;
  n.armor.visible = (u.rf ?? 1) > 1; // Kuhfänger & Platten researched: the improvised armour
  const acc = m.acc || 0, yr = m.yr || 0, mv = m.mv || 0, rough = Math.min(1, mv / 60);
  n.crew.forEach((c, i) => {
    const gun = i < 2, sk = !!u.sk, dd = sk ? c.d2 : c.d; // Hoodlum or Sicario
    c.gr.visible = !sk; c.gr2.visible = sk;
    const busy = gun ? !!(u.na && u.na[i] !== undefined) : u.ga !== undefined;
    const want = gun ? (busy ? norm(u.na[i] - head) : c.rest + 0.5 * Math.sin(t / 1900 + i * 2.1)) : busy ? norm(u.ga - head) : 0;
    c.rel += norm(want - c.rel) * (busy ? k * 1.4 : k * 0.5); // swing to the target quickly, wander slowly when idle
    // his own shot: the bed gunners count theirs, the passenger takes the truck's recoil
    if (gun) { const ns = u.ns ? u.ns[i] : 0; if (ns !== c.ns) { c.ns = ns; c.kick = 1; } else c.kick = Math.max(0, c.kick - dt * 9); }
    else c.kick = u.rc || 0;
    // sway: the body lags behind the truck (leans back when it speeds up, forward when it brakes, out of a turn), plus the bumps of the ground
    c.sw[0] += (clamp(acc * 0.0007, 0.16) - c.sw[0]) * k; c.sw[1] += (clamp(-yr * 0.09, 0.14) - c.sw[1]) * k;
    const bump = rough * 0.05 * Math.sin(t / 95 + i * 1.7) * Math.sin(t / 233 + i);
    if (gun) {
      c.gr.rotation.y = c.gr2.rotation.y = -c.rel;
      c.L.rotation.set(c.sw[1] + bump, 0, c.sw[0]);
      c.L.position.set(c.x * S, (c.hip + bump * 4) * S, c.y * S);
      poseSoldier(dd, 0, 0, c.kick, t, 0.3 + i, 0.5 + i, busy, 0, busy ? 0 : 0.35 * Math.sin(t / 1300 + i));
      return;
    }
    // the passenger: on his side (and ahead, behind) he leans out of the window; for the driver's side he sits up in the window frame
    const onSill = busy && c.rel > 0.45 && c.rel < Math.PI - 0.45, outW = busy && !onSill ? 1 : 0, sillW = onSill ? 1 : 0;
    n.side += (outW - n.side) * k; n.sill += (sillW - n.sill) * k;
    // in the seat he keeps facing forward and turns at the waist (up to TWIST); only what is beyond that turns the hips, a little. On the window frame he faces the target.
    const sideA = Math.abs(Math.sin(c.rel)), seatYaw = Math.sign(c.rel) * Math.min(0.55, Math.max(0, Math.abs(c.rel) - TWIST) * 0.8);
    const bodyYaw = seatYaw + (c.rel - seatYaw) * n.sill, twist = c.rel - bodyYaw;
    const y = c.y - 1.3 * n.side * sideA + (-WIN_Y - c.y) * n.sill, hip = SEAT_HIP + 0.5 * n.side + (SILL_HIP - SEAT_HIP) * n.sill;
    c.L.position.set((c.x - 1.2 * n.sill) * S, hip * S, y * S);
    c.L.rotation.set(-0.3 * n.side * sideA + 0.1 * n.sill + c.sw[1] * 0.5, 0, c.sw[0] * 0.6); // hips tip towards the window (-y); on the frame a little over the roof
    c.gr.rotation.y = c.gr2.rotation.y = -bodyYaw;
    poseSoldier(dd, 0, 0, c.kick, t, 2.3, 2.5, busy);
    sit(dd, n.sill);
    if (dd.up) { dd.up.rotation.y -= twist; dd.up.rotation.z -= 0.34 * n.side * (0.3 + 0.7 * sideA); } // the chest turns out to the target and leans through the window
  });
}
