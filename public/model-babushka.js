// model-babushka.js - the rocket launcher "Babushka" (Tier III, Krasny Vektor), after Bene's picture of a Katyusha on a Studebaker: a six-wheeled truck with
// an armoured cab and a slotted radiator, eight drilled launch rails slanting up over the cab on a tube frame, sixteen grey rockets (above and below each rail).
// Units are field units: x forward, y sideways (+y is the right side), z height. pose() shows how many rockets are still on the rails.
import * as THREE from 'three';
import { parts, wheelSet } from './model-parts.js';
import { forKind } from './kind-mat.js';
import { PERF } from './perf.js';
import * as K from './model-kit.js';

const HULL = '#57573f', HULL_L = '#66664b', HULL_D = '#434330' /* army green, muted olive: apart from the sand of Terra Firma and the fir green of La Familia (Bene 23.12.2026) */, DARK = '#23261e', BLACK = '#141516', RUB = '#232325', TREAD = '#38383b';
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
  K.detail(g, mat, S, 0, 'bab-detail', sh, (p) => {
    for (const s of [-1, 1]) {
      // hood louvres and latches, cab rivets, hinges, wipers
      for (let x = 31; x <= 46; x += 2.2) p.tube([x, s * 12.6, 22], [x - 0.5, s * 11.9, 28.4], 0.3, 0.3, DARK, 5);
      K.rivets(p, [8.6, s * 17.1, 34], [27.6, s * 17.1, 34], 14, [0, s, 0], DARK, 0.4); K.rivets(p, [8.6, s * 17.1, 18], [27.6, s * 17.1, 18], 14, [0, s, 0], DARK, 0.4);
      for (const z of [20, 31]) p.box(9.6, s * 17.6, 1.6, 0.8, z, 2.4, BLACK);
      p.box(26, s * 17.5, 2.2, 0.8, 27, 0.7, BLACK);
      K.rail(p, [11, s * 17.1, 37], [24, s * 16.4, 37], [0, s * 1.6, 0], '#2c2f33', 0.45);
      p.tube([28.4, s * 4, 40], [28.4, s * 10, 42.6], 0.3, 0.3, BLACK, 5);
      p.tube([27, s * 17, 38], [29, s * 21.4, 39], 0.5, 0.5, BLACK, 6); p.bev(29.2, s * 22, 1.4, 3, 36.6, 5.4, HULL_D, 0.4); p.box(28.42, s * 22, 0.14, 2.4, 37.1, 4.4, '#9db4bd'); // mirrors
      K.headlight(p, 50.4, s * 17, 25.4, 2.8, HULL_D, true);
      K.tailLight(p, -56, s * 13, 14);
      K.chips(p, 'side', 9, 27, 18, 33, s * 17.12, 18, [K.RUST, '#8f8a72', '#343a28'], 71 + s, 1.3);
      K.chips(p, 'side', -52, -10, 22.8, 24.6, s * 26.05, 22, [K.RUST, '#8f8a72', '#343a28'], 77 + s, 1.1);
      K.tools(p, -30, -12, s * 27, 21.6, s);
      K.jerrycan(p, 3, s * 22, 18, 0, HULL_D, 2); K.jerrycan(p, -47, s * 21, 24.8, 0, HULL, 2);
      K.cable(p, [[52, s * 20, 14], [46, s * 23, 15], [34, s * 23, 15.6]], '#4a4640', 0.8);
      for (const x of [-42, -20, 38]) for (let i = 0; i < 9; i++) { const a = Math.PI * (0.08 + i * 0.105), b = a + Math.PI * 0.105, pt = (q) => [x + Math.cos(q) * 12, s * 25, 10 + Math.sin(q) * 12]; p.tube(pt(a), pt(b), 0.8, 0.8, HULL_D, 6); }
      // firing cable along the frame, elevation screw and its handwheel
      p.tube([10, s * 10, 46], [-8, s * 12.6, railZ(-8) - 4], 0.45, 0.45, BLACK, 6); p.tube([-8, s * 12.6, railZ(-8) - 4], [-36, s * 12.6, railZ(-36) - 4], 0.45, 0.45, BLACK, 6);
    }
    p.tube([-24, 0, 18], [-24, 0, railZ(-24) - 3], 2, 2, DARK, 12); for (let z = 20; z < railZ(-24) - 5; z += 2) p.tube([-24, 0, z], [-24, 0, z + 0.7], 2.5, 2.5, '#6a7175', 12);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, b = ((i + 1) / 12) * Math.PI * 2, pt = (q) => [-24 + Math.cos(q) * 4.4, -15, 24 + Math.sin(q) * 4.4]; p.tube(pt(a), pt(b), 0.55, 0.55, '#8a2f22', 8); }
    for (const x of [-28, -18, 12, 22]) for (let r = 0; r < 7; r++) p.tube([x, 14 - r * 4, railZ(x) - 0.6], [x, 10 - r * 4, railZ(x) - 0.6], 0.35, 0.35, '#3a3e42', 5); // braces between the rails
    for (let r = 0; r < 8; r++) { const y = 14 - r * 4; p.tube([34, y, railZ(34)], [36.4, y, railZ(36.4)], 1.5, 1.5, '#565b5e', 8); p.tube([-46, y, railZ(-46)], [-48, y, railZ(-48) - 0.2], 1.6, 1.6, '#565b5e', 8); }
    K.tarp(p, [6, -14, 47.4], [6, 14, 47.4], 2.2, '#8c8663');
    K.hatch(p, 18, -6, 45, 4.4, HULL); K.periscope(p, 22, 6, 45, 0, HULL_D);
    K.grille(p, 36, 0, 32.6, 12, 14, 8);
    K.antenna(p, 9, 14, 45, 34, -0.2);
    K.chain(p, [54.4, -16, 16], [54.4, 16, 16], 5, 16);
  });

  // ---- six wheels ----
  const xs = [-42, -20, 38], under = parts(S);
  for (const s of both) for (const x of xs) under.tube([x, s * 10, 10], [x, s * 19, 10], 1.7, 1.7, DARK, 6);
  under.flush(g, mat);
  const wheels = wheelSet(g, mat, S, both.flatMap((s) => xs.map((x) => ({ x, y: s * 22, z: 10, r: 10 }))), (p) => {
    if (!PERF.on) return K.tyre(p, 10, 8, HULL, { blocks: 20 });
    p.tube([0, -4.2, 0], [0, -2.6, 0], 8.8, 10, RUB, 14); p.tube([0, -2.6, 0], [0, 2.6, 0], 10, 10, RUB, 14); p.tube([0, 2.6, 0], [0, 4.2, 0], 10, 8.8, RUB, 14);
    for (let i = 0; i < 14; i++) { const a = (i * Math.PI) / 7; p.tube([Math.cos(a) * 9.9, -2.8, Math.sin(a) * 9.9], [Math.cos(a) * 9.9, 2.8, Math.sin(a) * 9.9], 0.8, 0.8, TREAD, 4); }
    for (const k of both) { p.tube([0, k * 4, 0], [0, k * 4.8, 0], 5.4, 5, HULL, 10); p.tube([0, k * 4.8, 0], [0, k * 5.8, 0], 2.2, 1.6, HULL_D, 8); }
    p.box(0, 0, 1.2, 10, 3.4, 1, DARK);
  });

  // ---- the rockets: one instanced mesh, instance k is the one fired as number 15 - k (right to left, the upper one first) ----
  const tmp = new THREE.Group(), r = parts(S);
  r.tube([-12, 0, -12 * SLOPE], [6, 0, 6 * SLOPE], 1.5, 1.5, GREY, 16); r.tube([6, 0, 6 * SLOPE], [10, 0, 10 * SLOPE], 1.5, 1.15, GREY, 16); r.tube([10, 0, 10 * SLOPE], [13, 0, 13 * SLOPE], 1.15, 0.3, GREY, 16);
  r.tube([13, 0, 13 * SLOPE], [14.4, 0, 14.4 * SLOPE], 0.4, 0.15, GREY_D, 8); // the fuse
  for (const x of [-10, -2, 4.6]) r.tube([x, 0, x * SLOPE], [x + 0.6, 0, (x + 0.6) * SLOPE], 1.62, 1.62, x === 4.6 ? RED : GREY_D, 16);
  r.tube([-13.2, 0, -13.2 * SLOPE], [-12, 0, -12 * SLOPE], 1.15, 0.8, BLACK, 12); // nozzle
  for (const d of [-1.9, 1.9]) r.hull([-12, -8].flatMap((x) => [[x, -0.16, x * SLOPE + d * 0.5], [x, 0.16, x * SLOPE + d * 0.5], [x - (x === -8 ? 1.4 : 0), -0.12, x * SLOPE + d * 1.4], [x - (x === -8 ? 1.4 : 0), 0.12, x * SLOPE + d * 1.4]]), GREY_D); // upper and lower fin
  r.tube([-12, -2.6, -12 * SLOPE], [-8, -2.6, -8 * SLOPE], 0.35, 0.35, GREY_D, 4); r.tube([-12, 2.6, -12 * SLOPE], [-8, 2.6, -8 * SLOPE], 0.35, 0.35, GREY_D, 4);
  r.flush(tmp, mat);
  const src = tmp.children[0], rockets = forKind(new THREE.InstancedMesh(src.geometry, src.material, BAB_ROCKETS), 'inst'), m4 = new THREE.Matrix4();
  for (let k = 0; k < BAB_ROCKETS; k++) {
    const f = BAB_ROCKETS - 1 - k, y = 14 - Math.floor(f / 2) * 4, x = -34;
    rockets.setMatrixAt(k, m4.makeTranslation(x * S, (railZ(x) + (f % 2 ? -2.8 : 2.8)) * S, y * S));
  }
  rockets.castShadow = false; rockets.frustumCulled = false;
  rockets.userData.noFar = true; // how many lie on the rails changes: never drawn from the baked far copy (far-batch.js)
  g.add(rockets);

  const pose = (u, time, m) => { rockets.count = loadedRockets(u); if (!PERF.on) wheels.roll((m && m.dist) || 0); };
  // the rocket that flies is a copy of one of these (rocket-fx.js): its shape, the way its nose points and how far the nozzle is behind its middle
  return { bg: new THREE.Group(), rockets, rocketSrc: src, rocketAxis: new THREE.Vector3(1, SLOPE, 0).normalize(), rocketTail: 13.2 * S, rocketRun: (34 - -34 + 13.2) * Math.hypot(1, SLOPE) * S, ec: 1, es: 0, pose };
}
