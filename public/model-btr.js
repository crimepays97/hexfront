// model-btr.js - the armoured personnel carrier "BTR-97" (Tier III, Krasny Vektor), after Bene's picture: a long boat-shaped hull with a sharp nose, sloped sides
// with firing slits, eight big wheels, a small conical turret with a heavy machine gun well forward, smoke tubes behind it, grilles on the stern.
// Units are field units: x forward, y sideways, z height. Same interface as buildTank: { tg, bg, ec, es, pose }.
import * as THREE from 'three';
import { parts, wheelSet, sand } from './model-parts.js';
import { PERF } from './perf.js';

const HULL = sand('#56603f', 0.62), HULL_L = sand('#667049', 0.62), HULL_D = sand('#414a30', 0.62), DARK = '#272a22', BLACK = '#131413', RUB = '#232325', TREAD = '#37373a';
const RUST = '#6f4527', STEEL = '#60666a', LAMP = '#ffe2a0', WHITE = '#e8e6da', WOOD = '#b08a42';
const SIZE = 0.57, both = [-1, 1];
/** where the two side guns stick out (kit units; y is mirrored) */
export const BTR_PORT = { x: -4, y: 19, z: 20 };

export function buildBtr({ g, mat, S, sh }) {
  S *= SIZE;
  const h = parts(S);
  // ---- the hull: lower boat (narrow, between the wheels), sloped upper part with the deck ----
  h.hull([[-52, -13, 9], [-52, 13, 9], [34, -13, 7], [34, 13, 7], [54, -15, 17], [54, 15, 17], [-55, -15, 17], [-55, 15, 17]], HULL_D);
  h.hull([[54, -15, 17], [54, 15, 17], [42, -22, 17.5], [42, 22, 17.5], [-55, -15, 17], [-55, 15, 17], [-50, -22, 17.5], [-50, 22, 17.5],
    [32, -16, 29], [32, 16, 29], [-50, -16, 29], [-50, 16, 29]], HULL);
  h.box(-8, 0, 90, 45, 17, 1, RUST); // the seam round the hull
  // bow: trim vane ribs, two windscreen hatches, lamps on stalks
  for (let y = -10; y <= 10; y += 4) h.hull([[52, y, 18.6], [52, y + 1.6, 18.6], [43, y, 22.4], [43, y + 1.6, 22.4], [48, y, 19.4], [48, y + 1.6, 19.4]], HULL_L);
  for (const s of both) {
    h.hull([[41, s * 3, 23], [41, s * 13, 23], [34, s * 3, 28.4], [34, s * 12, 28.4], [36, s * 8, 28.6]], HULL_L);
    h.box(36.6, s * 8, 2.4, 8, 27.4, 1, DARK); // the glass under its flap
    h.tube([44, s * 17, 19], [47.5, s * 17, 19], 2.7, 3, HULL_D, 8); h.tube([47.5, s * 17, 19], [48, s * 17, 19], 2.2, 2.2, LAMP, 8);
    for (const y of [6, 11]) h.box(54.4, s * y, 0.6, 3.6, 13, 3, DARK);
  }
  h.tube([33, 0, 29], [33, 0, 34], 1, 1, DARK, 6); h.tube([31.5, 0, 35.5], [35, 0, 35.5], 2.6, 2.8, HULL_D, 10); h.tube([35, 0, 35.5], [35.4, 0, 35.5], 2.2, 2.2, LAMP, 10); // searchlight
  // ---- the sides: fender edge, firing slits, the side door, tools and the number ----
  for (const s of both) {
    const yAt = (z) => 22 - ((z - 17.5) * 6) / 11.5;
    const plate = (x0, x1, z0, z1, col, l = 0.5) => h.hull([x0, x1].flatMap((x) => [z0, z1].flatMap((z) => [[x, s * yAt(z), z], [x, s * (yAt(z) + l), z]])), col);
    h.box(-6, s * 22.2, 92, 1.6, 16.6, 1.6, RUST);
    for (const x of [-26, -15, -4, 7, 18]) { plate(x - 3, x + 3, 21.4, 24.6, HULL_D, 0.6); plate(x - 1.8, x + 1.8, 22.4, 23.6, BLACK, 0.9); } // the slits
    plate(-42, -31, 18, 27.6, HULL_L, 0.8); plate(-33.4, -32.4, 22, 23.4, DARK, 1.4); // door
    plate(23.6, 25, 21, 26, WHITE, 0.8); plate(26.4, 27.8, 21, 26, WHITE, 0.8); plate(29.2, 30.2, 21, 26, WHITE, 0.8); // the number
    plate(-52, -42, 20, 26, sh.C, 0.7); // the colour of the side
    h.tube([-49, s * (yAt(27) + 1), 27], [-37, s * (yAt(27) + 1), 27], 0.6, 0.6, WOOD, 6); h.box(-36, s * (yAt(26) + 0.8), 3.4, 1, 25.4, 3, STEEL); // shovel
    h.tube([-30, s * 15.6, 29.8], [30, s * 15.6, 29.8], 0.5, 0.5, HULL_D, 5); // hand rail
    for (const x of [-30, -6, 18, 30]) h.box(x, s * 15.6, 0.8, 0.8, 29, 0.9, HULL_D);
    h.tube([-52, s * 9, 24], [-58, s * 9, 24], 2.2, 2.5, RUST, 8); h.tube([-58, s * 9, 24], [-58.5, s * 9, 24], 1.6, 1.6, BLACK, 8); // exhausts
  }
  // ---- engine deck: covers and grilles ----
  for (const s of both) { h.bev(-38, s * 8, 20, 12, 29, 2.4, HULL_L, 0.6); h.bev(-20, s * 9, 11, 9, 29, 1.6, HULL_D, 0.5); h.bev(-50, s * 14, 8, 6, 26, 5, RUST, 1); }
  for (let x = -46; x <= -30; x += 3.2) h.box(x, 0, 1.4, 24, 31.4, 0.6, DARK);
  h.disc(6, -9, 29, 1.4, 5.5, HULL_D, 10); h.disc(6, 9, 29, 1.4, 5.5, HULL_D, 10); // hatches
  h.tube([-24, -13, 29], [-25, -13, 54], 0.25, 0.15, BLACK, 4); // antenna
  h.flush(g, mat);

  // ---- eight wheels ----
  const xs = [-38, -19, 6, 25], under = parts(S);
  for (const s of both) for (const x of xs) under.tube([x, s * 12, 9.6], [x, s * 20, 9.6], 1.6, 1.6, DARK, 6);
  under.flush(g, mat);
  const wheels = wheelSet(g, mat, S, both.flatMap((s) => xs.map((x) => ({ x, y: s * 23, z: 9.6, r: 9.6 }))), (p) => {
    p.tube([0, -4.4, 0], [0, -2.8, 0], 8.4, 9.6, RUB, 14); p.tube([0, -2.8, 0], [0, 2.8, 0], 9.6, 9.6, RUB, 14); p.tube([0, 2.8, 0], [0, 4.4, 0], 9.6, 8.4, RUB, 14);
    for (let i = 0; i < 14; i++) { const a = (i * Math.PI) / 7; p.tube([Math.cos(a) * 9.5, -3.6, Math.sin(a) * 9.5], [Math.cos(a) * 9.5, 3.6, Math.sin(a) * 9.5], 0.9, 0.9, TREAD, 4); }
    for (const k of both) { p.tube([0, k * 4.2, 0], [0, k * 4.9, 0], 4.8, 4.4, HULL_D, 10); p.tube([0, k * 4.9, 0], [0, k * 5.8, 0], 2.4, 1.6, HULL_L, 8); }
    p.box(0, 0, 1.2, 10, 3, 0.8, STEEL); // a mark that shows the wheel turning
  });

  // ---- the turret: a cone well forward, with the heavy machine gun; turns all the way round ----
  const OX = 14, tg = new THREE.Group();
  tg.position.set(OX * S, 0, 0);
  g.add(tg);
  const t = parts(S, OX);
  t.disc(OX, 0, 29, 1.6, 13, DARK, 12);
  t.disc(OX, 0, 30.6, 9.4, 12, HULL, 10, 7.4);
  t.disc(OX, 0, 40, 1, 6.4, HULL_L, 10);
  t.bev(OX - 2, 3, 6, 5, 40.6, 2.2, HULL_D, 0.5); // sight
  for (let i = 0; i < 6; i++) { const y = -7.5 + i * 3; t.tube([OX - 8, y, 37], [OX - 12.5, y * 1.15, 42.5], 1.4, 1.4, STEEL, 6); } // smoke tubes
  t.box(OX - 9, 0, 3, 19, 34.4, 2.4, HULL_D);
  t.box(OX + 8, 9.6, 6, 0.6, 33, 4, sh.C); t.box(OX + 8, -9.6, 6, 0.6, 33, 4, sh.C);
  t.flush(tg, mat);
  const bg = new THREE.Group();
  tg.add(bg);
  const b = parts(S, OX);
  b.bev(OX + 10, 0, 7, 7, 32.4, 5.4, HULL_D, 1);
  b.tube([OX + 12, 0, 35], [OX + 24, 0, 35], 1.7, 1.7, DARK, 8); b.tube([OX + 24, 0, 35], [OX + 37, 0, 35], 1.1, 1.1, BLACK, 8);
  b.tube([OX + 35, 0, 35], [OX + 38.5, 0, 35], 1.7, 1.7, DARK, 8); b.tube([OX + 11, 3, 33.4], [OX + 22, 3, 33.4], 0.6, 0.6, BLACK, 6);
  b.flush(bg, mat);
  // the barrels of the men inside, out of one slit on each side
  const side = parts(S);
  for (const s of both) { side.tube([BTR_PORT.x, s * 17, 23], [BTR_PORT.x, s * 27, 23], 0.8, 0.7, BLACK, 6); side.tube([BTR_PORT.x, s * 25, 23], [BTR_PORT.x, s * 27.4, 23], 1.1, 1.1, DARK, 6); }
  side.flush(g, mat);

  const pose = (u, time, m) => { if (!PERF.on) wheels.roll((m && m.dist) || 0); };
  return { tg, bg, ec: 1, es: 0, pose };
}
