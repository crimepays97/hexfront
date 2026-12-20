// model-babushka.js - the rocket launcher "Babushka" (Tier III, Krasny Vektor), after Bene's picture of a Katyusha on a Studebaker: a six-wheeled truck with
// an armoured cab and a slotted radiator, eight drilled launch rails slanting up over the cab on a tube frame, sixteen grey rockets (above and below each rail).
// Units are field units: x forward, y sideways (+y is the right side), z height. pose() shows how many rockets are still on the rails.
import * as THREE from 'three';
import { parts, wheelSet, sand } from './model-parts.js';
import { forKind } from './kind-mat.js';
import { PERF } from './perf.js';

const HULL = sand('#59613f', 0.62), HULL_L = sand('#68714b', 0.62), HULL_D = sand('#434a31', 0.62), DARK = '#23261e', BLACK = '#141516', RUB = '#232325', TREAD = '#38383b';
const RAIL = '#1d1f21', GREY = '#c3c7c4', GREY_D = '#8c9294', RED = '#b8261d', GOLD = '#dba534', LAMP = '#ffe2a0';
const SIZE = 0.485, both = [-1, 1];
export const BAB_ROCKETS = 16;
const SLOPE = 0.32, railZ = (x) => 34 + (x + 46) * SLOPE; // the rails rise towards the front

/** Rockets still on the rails: while the salvo runs they go one by one, while it loads they come back one by one. */
export const loadedRockets = (u) => (u.sal ? BAB_ROCKETS - u.sal.n : u.load > 0 ? Math.floor(BAB_ROCKETS * (1 - u.load / (u.loadT || 10))) : BAB_ROCKETS);

export function buildBabushka({ g, mat, S, sh }) {
  S *= SIZE;
  const h = parts(S);
  // ---- chassis, fenders, bumper ----
  for (const s of both) h.box(-4, s * 9, 100, 4, 13, 5, DARK);
  h.box(52, 0, 4, 44, 12, 5, HULL_D);
  for (const s of both) {
    h.hull([[26, s * 16, 24], [26, s * 25, 24], [48, s * 16, 23], [48, s * 25, 23], [52, s * 16, 17], [52, s * 25, 17], [26, s * 16, 21.6], [26, s * 25, 21.6]], HULL);
    h.box(-31, s * 21, 42, 10, 22.4, 2.4, HULL);
    h.box(-9.6, s * 21, 1.6, 10, 16, 8, HULL); h.box(17, s * 21, 18, 6, 13, 1.4, DARK); // step
    h.tube([43, s * 19, 27], [47, s * 19, 27], 2.6, 2.9, HULL_D, 8); h.tube([47, s * 19, 27], [47.6, s * 19, 27], 2.2, 2.2, LAMP, 8);
  }
  // ---- hood with the slotted radiator ----
  h.hull([[28, -13, 18], [28, 13, 18], [50, -11, 18], [50, 11, 18], [28, -12, 33], [28, 12, 33], [49, -10, 30], [49, 10, 30]], HULL);
  for (let y = -8; y <= 8; y += 2.7) h.box(50.3, y, 0.8, 1.2, 19, 10, DARK);
  h.box(38, 0, 20, 1, 32.4, 0.6, HULL_D);
  // ---- armoured cab with vision slits and the guards badge ----
  h.box(18, 0, 20, 34, 17, 18, HULL);
  h.hull([8, 28].flatMap((x) => [[x, -17, 35], [x, 17, 35]]).concat([[10, -12, 45], [10, 12, 45], [23, -12, 45], [23, 12, 45]]), HULL_L);
  for (const y of [-7, 7]) h.box(26.2, y, 0.8, 7, 39, 1.2, BLACK);
  for (const s of both) {
    h.box(18, s * 17.2, 12, 0.6, 39, 1.2, BLACK);
    h.box(18, s * 17.3, 7, 0.5, 24, 7, '#ece8da'); h.box(18, s * 17.6, 5, 0.4, 29, 3.6, RED); h.box(18, s * 17.9, 2.2, 0.4, 25.4, 2.2, RED); h.box(18, s * 17.8, 7, 0.4, 23.2, 1.4, GOLD);
    h.box(8.6, s * 17.3, 0.8, 0.5, 19, 15, DARK); // door seam
    h.box(-2, s * 15, 9, 6, 17, 7, HULL_D); h.box(-2, s * 18.2, 8, 0.6, 19, 2.4, sh.C); // tool boxes in the colour of the side
  }
  h.box(16, 0, 9, 12, 45, 1, sh.C);
  // ---- the tube frame under the rails ----
  for (const s of both) {
    const y = s * 11;
    h.tube([-44, y, 18], [-36, y, railZ(-36) - 3], 1.3, 1.3, HULL_D, 6); h.tube([-16, y, 18], [-36, y, railZ(-36) - 3], 1.3, 1.3, HULL_D, 6);
    h.tube([-16, y, 18], [-8, y, railZ(-8) - 3], 1.6, 1.6, HULL_D, 6); h.tube([2, y, 18], [-8, y, railZ(-8) - 3], 1.3, 1.3, HULL_D, 6);
    h.tube([2, y, 18], [4, y, railZ(4) - 3], 1.1, 1.1, HULL_D, 6);
    h.tube([-36, y, railZ(-36) - 3], [4, y, railZ(4) - 3], 1.2, 1.2, HULL, 6);
  }
  for (const x of [-36, -8, 4]) h.tube([x, -15.5, railZ(x) - 3], [x, 15.5, railZ(x) - 3], 1.4, 1.4, HULL, 6);
  // ---- eight drilled rails ----
  for (let r = 0; r < 8; r++) {
    const y = 14 - r * 4;
    h.tube([-46, y, railZ(-46)], [34, y, railZ(34)], 1.15, 1.15, RAIL, 4);
    for (let x = -40; x <= 32; x += 8) h.tube([x, y, railZ(x) + 0.9], [x + 2.4, y, railZ(x + 2.4) + 0.9], 0.55, 0.55, '#5a5f62', 4); // the holes, seen as light marks
  }
  h.flush(g, mat);

  // ---- six wheels ----
  const xs = [-42, -20, 38], under = parts(S);
  for (const s of both) for (const x of xs) under.tube([x, s * 10, 10], [x, s * 19, 10], 1.7, 1.7, DARK, 6);
  under.flush(g, mat);
  const wheels = wheelSet(g, mat, S, both.flatMap((s) => xs.map((x) => ({ x, y: s * 22, z: 10, r: 10 }))), (p) => {
    p.tube([0, -4.2, 0], [0, -2.6, 0], 8.8, 10, RUB, 14); p.tube([0, -2.6, 0], [0, 2.6, 0], 10, 10, RUB, 14); p.tube([0, 2.6, 0], [0, 4.2, 0], 10, 8.8, RUB, 14);
    for (let i = 0; i < 14; i++) { const a = (i * Math.PI) / 7; p.tube([Math.cos(a) * 9.9, -2.8, Math.sin(a) * 9.9], [Math.cos(a) * 9.9, 2.8, Math.sin(a) * 9.9], 0.8, 0.8, TREAD, 4); }
    for (const k of both) { p.tube([0, k * 4, 0], [0, k * 4.8, 0], 5.4, 5, HULL, 10); p.tube([0, k * 4.8, 0], [0, k * 5.8, 0], 2.2, 1.6, HULL_D, 8); }
    p.box(0, 0, 1.2, 10, 3.4, 1, DARK);
  });

  // ---- the rockets: one instanced mesh, instance k is the one fired as number 15 - k (right to left, the upper one first) ----
  const tmp = new THREE.Group(), r = parts(S);
  r.tube([-12, 0, -12 * SLOPE], [6, 0, 6 * SLOPE], 1.5, 1.5, GREY, 8); r.tube([6, 0, 6 * SLOPE], [13, 0, 13 * SLOPE], 1.5, 0.3, GREY, 8);
  r.tube([-12, -2.6, -12 * SLOPE], [-8, -2.6, -8 * SLOPE], 0.35, 0.35, GREY_D, 4); r.tube([-12, 2.6, -12 * SLOPE], [-8, 2.6, -8 * SLOPE], 0.35, 0.35, GREY_D, 4);
  r.flush(tmp, mat);
  const src = tmp.children[0], rockets = forKind(new THREE.InstancedMesh(src.geometry, src.material, BAB_ROCKETS), 'inst'), m4 = new THREE.Matrix4();
  for (let k = 0; k < BAB_ROCKETS; k++) {
    const f = BAB_ROCKETS - 1 - k, y = 14 - Math.floor(f / 2) * 4, x = -34;
    rockets.setMatrixAt(k, m4.makeTranslation(x * S, (railZ(x) + (f % 2 ? -2.8 : 2.8)) * S, y * S));
  }
  rockets.castShadow = false; rockets.frustumCulled = false;
  g.add(rockets);

  const pose = (u, time, m) => { rockets.count = loadedRockets(u); if (!PERF.on) wheels.roll((m && m.dist) || 0); };
  return { bg: new THREE.Group(), rockets, ec: 1, es: 0, pose };
}
