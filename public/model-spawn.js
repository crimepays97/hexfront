// model-spawn.js - the "Spawn-LKW" (card spw): a bonneted six-wheel army lorry with a canvas body. Set up as a spawn point it lowers four jacks and its tail ramp,
// lifts both canvas sides into awnings and runs up a mast with the flag and a beacon in the team's colour (poseSpawnTruck). No crew, no weapon.
// Units are field units like models3d.js: x forward, y sideways, z height, tyres at z = 0.
import * as THREE from 'three';
import { collector, pivotGroup } from './model-tank.js';
import { sand } from './model-parts.js';

const BODY = sand('#59603f', 0.35), BODY_D = sand('#434a30', 0.35), CANVAS = sand('#8a7f5c', 0.4), CANVAS_D = sand('#766c4c', 0.4), INSIDE = '#2a2820';
const WOOD = sand('#7a6240', 0.3), GLASS = '#232c33', BLACK = '#161614', STEEL = '#5c6162', LAMP = '#f2e8c0', RED = '#8e2a20', CRATE = '#6b5a35';
const WHEEL = 4.8, AXLES = [14.5, -9.5, -17.5], WY = 7.4;
const X0 = -23.5, X1 = 4.5, FLOOR = 9.6, TOP = 21.6; // the body: rear end, front end, floor, height of the sides
const RAMP = 12.6, MAST = 15; // length of the tail ramp; how far the mast runs up

/** Builds the truck into group g. Returns { wheels, steer, spawn: { ramp, sides, jacks, mast, flag } } */
export function buildSpawnTruck({ g, mat, S, sh }) {
  const wheels = [], steer = [], h = collector(S);
  // ---- frame, tanks, bumpers ----
  h.box(-1, 0, 46, 7, 5.4, 2.4, BLACK);
  h.box((X0 + X1) / 2, 0, X1 - X0, 16.8, FLOOR - 1.2, 1.2, BODY_D);
  h.tube(-3.5, 3.5, -6.4, 6.4, 1.8, STEEL); h.box(0, 6.6, 6, 2.6, 5, 2.8, BODY_D);
  h.box(23.4, 0, 1.6, 17, 5.2, 2.2, STEEL); h.box(-23.8, 0, 1, 15.6, 5.6, 1.6, STEEL);
  for (const s of [-1, 1]) {
    h.limb([24.2, s * 4.4, 6.2], [25.2, s * 4.4, 5.2], 0.7, BLACK); // tow hooks
    h.box(-24.4, s * 6.7, 0.3, 1.8, 6, 1, RED);
    h.box(-13.5, s * 7.9, 17.4, 3, 9.6, 0.5, BLACK); // rear mudguards
    h.prism([[8.6, 8.4], [9.8, 10.4], [19, 10.4], [20.6, 8.4], [20, 8.2], [18.6, 9.8], [10.2, 9.8], [9.2, 8.2]], s * 5.4 - (s < 0 ? 3.4 : 0), s * 5.4 + (s > 0 ? 3.4 : 0), BODY_D); // front wings
    h.box(7.4, s * 7.6, 3, 1.4, 6.2, 0.4, STEEL); // step
  }
  // ---- bonnet, grille, lamps ----
  h.prism([[11, 8.2], [11, 14.6], [21.2, 13.4], [22.4, 12.6], [22.4, 8.2]], -5, 5, BODY);
  h.box(22.6, 0, 0.4, 7.6, 8.8, 3.4, BLACK); for (let i = -3; i <= 3; i++) h.box(22.9, i * 1.05, 0.3, 0.35, 8.8, 3.4, BODY);
  h.box(16.4, 0, 8.4, 2.4, 14, 0.25, sh.C); // the team's stripe on the bonnet
  for (const s of [-1, 1]) {
    h.tube(21.4, 22.9, s * 6.7, 11.6, 1.25, BODY_D); h.tube(22.9, 23.1, s * 6.7, 11.6, 1, LAMP);
    for (let i = 0; i < 4; i++) h.box(13.4 + i * 1.5, s * 5.05, 0.6, 0.2, 10.4, 2.2, BLACK); // louvres
  }
  // ---- cab ----
  h.prism([[5, 8.4], [5, 19.6], [10.2, 19.6], [11.8, 14.6], [11.8, 8.4]], -7.4, 7.4, BODY);
  h.prism([[11.75, 15], [10.45, 19], [10.8, 19.1], [12.1, 15]], -6.5, -0.4, GLASS); h.prism([[11.75, 15], [10.45, 19], [10.8, 19.1], [12.1, 15]], 0.4, 6.5, GLASS);
  h.box(7.6, 0, 5.6, 14.4, 19.6, 0.5, BODY_D); h.box(7.6, 0, 4.4, 5, 20.1, 0.2, sh.C); // roof with the team's mark
  h.box(7.6, 5, 2, 1.4, 20.1, 0.7, BLACK);
  for (const s of [-1, 1]) {
    h.box(7.9, s * 7.45, 3.8, 0.25, 14.6, 3.7, GLASS); h.box(7.9, s * 7.5, 5, 0.25, 9.4, 4.4, BODY_D); h.box(7.9, s * 7.6, 3.2, 0.25, 10.6, 1.9, sh.C);
    h.box(6.4, s * 7.8, 1.1, 0.3, 13.2, 0.4, BLACK);
    h.limb([11.2, s * 7.4, 16], [12.4, s * 9.2, 16.6], 0.35, BLACK); h.box(12.4, s * 9.3, 0.4, 1.4, 15, 3, BLACK); // mirrors
  }
  h.post(4.9, -6.6, 0.55, 10, 12, STEEL); // exhaust
  // ---- the body: board sides, hoops, canvas roof; dark inside with benches and crates ----
  const mid = (X0 + X1) / 2, len = X1 - X0;
  h.box(mid, 0, len - 0.4, 15.6, FLOOR, 0.3, WOOD);
  h.box(X1 - 0.3, 0, 0.5, 16, FLOOR, TOP - FLOOR + 1, CANVAS_D);
  for (const s of [-1, 1]) {
    h.box(mid, s * 8.2, len, 0.5, FLOOR - 0.6, 3.6, BODY); for (let i = 0; i < 6; i++) h.box(X0 + 1.2 + i * (len - 2.4) / 5, s * 8.5, 0.6, 0.4, FLOOR - 0.8, 4.2, BODY_D); // drop sides with their posts
    h.box(mid, s * 8.5, len * 0.62, 0.2, FLOOR + 0.6, 1.3, sh.C);
    h.box(mid, s * 5.9, len - 3, 2.6, FLOOR + 2.4, 0.5, WOOD); // benches
    for (let i = 0; i < 5; i++) h.limb([X0 + 0.6 + i * (len - 1.2) / 4, s * 8, FLOOR + 2.6], [X0 + 0.6 + i * (len - 1.2) / 4, s * 8, TOP], 0.45, STEEL); // hoops
  }
  h.box(X1 - 4, 0, 4.4, 6, FLOOR + 0.3, 4.4, CRATE); h.box(X1 - 4, 0, 4.6, 1, FLOOR + 0.3, 4.6, INSIDE); h.box(X1 - 8.6, -1.6, 3.4, 3.8, FLOOR + 0.3, 3, CRATE);
  h.prism([[X0, TOP - 0.4], [X0, TOP], [X1, TOP], [X1, TOP - 0.4]], -8.3, 8.3, CANVAS);
  const N = 6; for (let i = 0; i < N; i++) { // the rounded canvas roof, sagging a little between the hoops
    const a0 = Math.PI * i / N, a1 = Math.PI * (i + 1) / N, p = (a, x, o = 0) => [x, -Math.cos(a) * 8.3, TOP + Math.sin(a) * (3.1 - o)];
    for (let k = 0; k < 4; k++) { const x0 = X0 + k * len / 4, x1 = x0 + len / 4; h.hull([p(a0, x0), p(a1, x0), p(a0, x1), p(a1, x1), [x0, 0, TOP - 0.2], [x1, 0, TOP - 0.2]], (i + k) % 2 ? CANVAS : CANVAS_D); }
  }
  h.box(mid, 0, 9, 9, TOP + 3, 0.25, sh.C); for (const x of [-2.6, 1]) for (const s of [-1, 1]) h.hull([[x, 3 * s], [x + 1.6, 3 * s], [x + 2.4, 0], [x + 0.8, 0]].flatMap(([a, b]) => [[mid + a - 0.6, b, TOP + 3.1], [mid + a - 0.6, b, TOP + 3.45]]), '#f1ead6'); // the team's square with two chevrons pointing ahead, seen from above
  h.box(4.9, 2.6, 1.6, 1.6, 8, 13.6, BODY_D); // foot of the mast
  h.flush(g, mat);

  // ---- wheels ----
  for (const s of [-1, 1]) for (const x of AXLES) {
    const y = s * WY, axle = pivotGroup(g, [x, y, WHEEL], [x, y, WHEEL], S), w = pivotGroup(axle.I, [x, y, WHEEL], [x, y, WHEEL], S), c = collector(S), out = (d) => y + s * d;
    c.wheel(x, WHEEL, WHEEL, y - 1.8, y + 1.8, BLACK); c.wheel(x, WHEEL, 2.7, out(1.8) - 0.15, out(1.8) + 0.15, BODY_D); c.wheel(x, WHEEL, 1, out(2.1) - 0.2, out(2.1) + 0.2, STEEL);
    c.box(x, out(2.05), 4.6, 0.25, WHEEL - 0.3, 0.6, STEEL); c.box(x, out(2.05), 0.6, 0.25, WHEEL - 2.3, 4.6, STEEL);
    for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; c.limb([x + Math.cos(a) * (WHEEL - 0.2), y - 1.85, WHEEL + Math.sin(a) * (WHEEL - 0.2)], [x + Math.cos(a + 0.2) * (WHEEL - 0.2), y + 1.85, WHEEL + Math.sin(a + 0.2) * (WHEEL - 0.2)], 0.5, BLACK); }
    c.flush(w.I, mat); wheels.push(w.G); if (x > 0) steer.push(axle.G);
  }

  // ---- what moves when it is set up; everything is built in its driving position ----
  const part = (at, draw) => { const P = pivotGroup(g, at, at, S), c = collector(S); draw(c); c.flush(P.I, mat); return P.G; };
  const ramp = part([X0 - 0.4, 0, FLOOR - 0.4], (c) => {
    c.box(X0 - 0.4, 0, 0.6, 14.4, FLOOR - 0.4, RAMP, BODY); for (let i = 0; i < 6; i++) c.box(X0 - 0.05, 0, 0.35, 13, FLOOR + 0.8 + i * 2, 0.5, WOOD); // treads on the inside
    for (const s of [-1, 1]) c.box(X0 - 0.4, s * 6.9, 0.9, 0.6, FLOOR - 0.4, RAMP, BODY_D); c.box(X0 - 0.85, 0, 0.2, 7, FLOOR + 3, 4, sh.C);
  });
  const sides = [-1, 1].map((s) => part([mid, s * 8.35, TOP], (c) => { for (let k = 0; k < 4; k++) c.box(X0 + (k + 0.5) * len / 4, s * 8.35, len / 4, 0.35, FLOOR + 2.8, TOP - FLOOR - 2.8, k % 2 ? CANVAS : CANVAS_D); c.box(mid, s * 8.4, len, 0.5, FLOOR + 2.6, 0.5, STEEL); }));
  const jacks = [[2.4, -1], [2.4, 1], [-22, -1], [-22, 1]].map(([x, s]) => part([x, s * 9, 6], (c) => { c.post(x, s * 9, 0.6, 3.6, 5, STEEL); c.box(x, s * 9, 2.6, 2.4, 3.2, 0.5, BLACK); }));
  for (const j of jacks) j.userData.y = j.position.y;
  const mast = part([4.9, 2.6, 20], (c) => { c.post(4.9, 2.6, 0.5, 8.6, 14.6, STEEL); c.post(4.9, 2.6, 0.9, 22.8, 0.5, BLACK); c.post(4.9, 2.6, 0.75, 23.3, 1.3, sh.C); });
  mast.userData.y = mast.position.y;
  const flag = pivotGroup(mast, [0, 0, 2.6], [0, 0, 0], S), fc = collector(S); // hangs on the mast, blows backwards
  for (let i = 0; i < 4; i++) fc.box(-1.3 - i * 2.2, 0, 2.2, 0.25, -4.6, 4.8, i % 2 ? sh.C : sh.T);
  fc.flush(flag.I, mat);
  return { wheels, steer, spawn: { ramp, sides, jacks, mast, flag: flag.G, S } };
}

const ease = (k) => k * k * (3 - 2 * k), part = (k, a, b) => ease(Math.max(0, Math.min(1, (k - a) / (b - a))));
/** u.dep: how far it is set up, 0..1 (truckShape in spawn-truck.js): jacks first, then the ramp, the canvas sides, last the mast with the flag. t in ms. */
export function poseSpawnTruck(d, u, t) {
  const q = d.spawn, k = u.dep || 0, S = q.S;
  const j = part(k, 0, 0.25), r = part(k, 0.15, 0.5), c = part(k, 0.4, 0.75), m = part(k, 0.6, 1);
  for (const o of q.jacks) o.position.y = o.userData.y - 3.2 * j * S;
  q.ramp.rotation.z = r * 2.36;
  q.sides[0].rotation.x = 1.75 * c; q.sides[1].rotation.x = -1.75 * c;
  q.mast.position.y = q.mast.userData.y + MAST * m * S;
  q.flag.visible = m > 0.05; q.flag.scale.setScalar(Math.max(0.01, m)); q.flag.rotation.y = 0.35 * Math.sin(t / 420 + (u.id || 0)) * m;
}
