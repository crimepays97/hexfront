// model-technical.js - the "Technical": a battered civilian pickup turned into a fighting vehicle, with a spiked ram bar in front
// and a light machine gun on a pintle mount on the bed, worked by a gunner standing behind it.
// Units are field units like models3d.js: x forward, y sideways, z height.
import * as THREE from 'three';
import { collector, pivotGroup } from './model-tank.js';
import { sand, parts } from './model-parts.js';
import * as K from './model-kit.js';
import { PERF } from './perf.js';
import { buildSoldier, poseSoldier } from './model-soldier.js';

const TAN = '#c2a25a', TAN_D = '#8f753c', CREAM = sand('#ddd3ae', 0.3), BED = '#9b928a', RIB = '#776e67', DARK = '#2b2b2c', BLACK = '#141414';
const STEEL = '#565c60', GLASS = '#232c33', CHROME = '#aeb2b0', LAMP = '#efe8c4', RED = '#8e2a20', RUST = '#7a4a28';
const MOUNT = -11; // the pintle stands this far behind the middle of the truck
const WHEEL = 4.4;

// ---- the bodywork is lofted: cross-sections joined to each other, so that nothing is a plain box ----
const lerp = (a, b, t) => a + (b - a) * t;
const along = (tab, z) => { let i = 1; while (i < tab.length - 1 && tab[i][0] < z) i++; const [z0, y0] = tab[i - 1], [z1, y1] = tab[i]; return lerp(y0, y1, Math.max(0, Math.min(1, (z - z0) / (z1 - z0)))); };
const CAB = [[5.2, 7.7], [6.2, 8.35], [8.4, 8.75], [10.2, 8.5], [11.3, 8.05]]; // half width of the cab by height
const WALL = [[6.6, 8.2], [7.2, 8.65], [8.8, 9.05], [10.2, 8.8], [10.9, 8.35]]; // the outside of a bed wall by height
/** A cross-section at x from a half profile [[y, z], ...] (outer points), mirrored to both sides. */
const ring = (x, half) => half.flatMap(([y, z]) => [[x, y, z], [x, -y, z]]);
const loft = (h, list, col) => { for (let i = 0; i + 1 < list.length; i++) h.hull([...list[i], ...list[i + 1]], col); };
/** The bonnet at x: half width, height of the shoulder and of the crown. */
const bonnet = (x, w, zs, zc, z0 = 5.3) => ring(x, [[w * 0.86, z0], [w, z0 + 1.3], [w * 1.01, zs - 0.9], [w * 0.9, zs + 0.25], [w * 0.66, zc - 0.22], [w * 0.34, zc]]);
/** A rounded wing over the wheel at x on side s: an arched strip, fuller in the middle. */
function wing(h, x, s, col) {
  const at = (a, r, y) => [x + Math.cos(a) * r, s * y, WHEEL + Math.sin(a) * r * 0.97];
  const cut = (a) => [at(a, 5.15, 7.7), at(a, 5.95, 7.9), at(a, 6.45, 9.3), at(a, 6.05, 10.9), at(a, 5.5, 11.15), at(a, 5.15, 10.9)];
  const n = 10, a0 = 0.06 * Math.PI, a1 = 0.94 * Math.PI;
  for (let i = 0; i < n; i++) h.hull([...cut(a0 + ((a1 - a0) * i) / n), ...cut(a0 + ((a1 - a0) * (i + 1)) / n)], col);
}

/** Builds the technical into group g. Returns the moving parts { tec: { tg, gun }, wheels, steer }. */
export function buildTechnical({ g, mat, S, sh, rank = '' }) {
  const wheels = [], steer = [];
  const h = collector(S);
  // chassis and the bed with its walls, ribbed floor and tailgate
  h.box(-1, 0, 40, 13, 3.4, 2, DARK);
  h.box(-12, 0, 17, 17, 5.4, 1.6, TAN);
  h.box(-12, 0, 16, 15, 7, 0.4, BED);
  for (let i = 0; i < 7; i++) h.box(-12, -6 + i * 2, 15.6, 0.6, 7.4, 0.2, RIB);
  const P = parts(S);
  for (const s of [-1, 1]) {
    const sec = (x, k) => WALL.flatMap(([z, y]) => [[x, s * (y - k), z]]).concat([[x, s * 7.35, 6.6], [x, s * 7.35, 10.9]]);
    loft(h, [sec(-21.1, 0.9), sec(-20.2, 0.15), sec(-17.5, 0), sec(-7, 0), sec(-4.2, 0.2)], TAN);
    P.tube([-20.6, s * 7.9, 11], [-4.3, s * 8.1, 11], 0.55, 0.55, CREAM, 10);
    P.tube([-20.6, s * 7.9, 11], [-21.2, s * 6.6, 11], 0.55, 0.55, CREAM, 10);
    P.tube([-20.8, s * 8.2, 8.4], [-4.4, s * 9.1, 8.6], 0.16, 0.16, TAN_D, 6); // a pressed swage line
    P.tube([-21.45, s * 6.8, 7.5], [-21.45, s * 6.8, 10], 0.75, 0.75, RED, 10); // tail lights
  }
  loft(h, [ring(-21.6, [[6.2, 7], [6.9, 8.6], [6.4, 10.6]]), ring(-20.9, [[7.2, 6.6], [8, 8.8], [7.4, 11]]), ring(-19.9, [[7.3, 6.6], [7.6, 8.8], [7.3, 10.9]])], TAN); // tailgate
  P.tube([-21.2, -6.6, 11], [-21.2, 6.6, 11], 0.55, 0.55, CREAM, 10);
  P.tube([-21.6, -7.6, 4.9], [-21.6, 7.6, 4.9], 0.95, 0.95, CHROME, 14); for (const s of [-1, 1]) P.tube([-21.6, s * 7.6, 4.9], [-20.2, s * 9, 4.9], 0.95, 0.8, CHROME, 14); // rear bumper bent round the corners
  // cab: bulging doors, a raked windscreen under thin pillars and a domed roof in the team colour
  const door = (x, k = 0) => CAB.flatMap(([z, y]) => [[x, y - k, z], [x, -(y - k), z]]);
  loft(h, [door(-4.1, 0.55), door(-3.4, 0.05), door(3.6, 0), door(5.9, 0.25)], TAN);
  const base = (y) => [[5.9, y, 11.3], [-3.8, y, 11.3]], top = (y) => [[2.5, y, 16.1], [-3.0, y, 16.3]];
  h.hull([...base(7.75), ...base(-7.75), ...top(6.75), ...top(-6.75), [6.25, 0, 11.3], [2.95, 0, 16.1]], GLASS);
  for (const s of [-1, 1]) {
    P.tube([5.95, s * 7.8, 11.3], [2.55, s * 6.85, 16.2], 0.5, 0.42, CREAM, 8); // A pillar
    P.tube([0.9, s * 7.95, 11.3], [0.5, s * 6.95, 16.3], 0.36, 0.32, CREAM, 8); // B pillar
    P.tube([-3.8, s * 7.8, 11.3], [-3.05, s * 6.85, 16.35], 0.55, 0.45, CREAM, 8); // C pillar
    P.tube([-3.8, s * 8.0, 11.3], [5.9, s * 8.0, 11.3], 0.34, 0.34, CREAM, 8); // waistline
    P.tube([2.55, s * 6.85, 16.2], [-3.05, s * 6.85, 16.35], 0.34, 0.34, CREAM, 8); // gutter
    h.box(0.2, s * 8.85, 1.8, 0.4, 9.4, 0.7, DARK); // door handle
    P.tube([5.3, s * 8.2, 11.6], [5.7, s * 9.3, 12], 0.2, 0.2, DARK, 6);
  }
  P.tube([2.55, -6.8, 16.2], [2.95, 0, 16.2], 0.3, 0.3, CREAM, 8); P.tube([2.95, 0, 16.2], [2.55, 6.8, 16.2], 0.3, 0.3, CREAM, 8);
  const roof = (z, x0, x1, y) => [...ring(x0, [[y * 0.86, z]]), ...ring(x1, [[y * 0.86, z]]), ...ring((x0 + x1) / 2, [[y, z]]), ...ring(x0 + 0.6, [[y * 0.97, z]]), ...ring(x1 - 0.6, [[y * 0.97, z]])];
  loft(h, [roof(16.15, -3.5, 3.1, 7.2), roof(16.8, -3.35, 2.8, 6.9), roof(17.25, -2.9, 2.2, 5.8), roof(17.5, -2.1, 1.3, 3.6)], sh.C);
  // bonnet: a rounded back that falls to the nose, raised wings beside it
  loft(h, [bonnet(5.8, 8.3, 10, 11.45), bonnet(9, 8.15, 9.85, 11.3), bonnet(13.5, 7.95, 9.5, 10.9), bonnet(16.6, 7.6, 9, 10.3), bonnet(18.2, 7.1, 8.5, 9.6, 5.4), bonnet(19, 6, 7.9, 8.8, 5.9)], TAN);
  h.hull([[6, 2.6, 11.5], [6, -2.6, 11.5], [9, 2.6, 11.36], [9, -2.6, 11.36], [13.5, 2.5, 10.97], [13.5, -2.5, 10.97], [16.6, 2.3, 10.37], [16.6, -2.3, 10.37], [6, 2.6, 11.3], [16.6, 2.3, 10.2], [6, -2.6, 11.3], [16.6, -2.3, 10.2]], sh.C); // a stripe of the team colour
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) h.box(7.6 + i * 1.7, s * 4.9, 0.9, 2.4, 10.95 - i * 0.14, 0.3, BLACK); // louvres
  h.box(10.5, -5.4, 2.6, 2.4, 10.7, 0.2, RUST); h.box(-16, 9.05, 4, 0.2, 7.6, 1.4, RUST); // rust patches
  h.hull([[18.6, 4.6, 5.9], [18.6, -4.6, 5.9], [18.6, 4.9, 8.6], [18.6, -4.9, 8.6], [19.35, 3.9, 6.3], [19.35, -3.9, 6.3], [19.35, 4.1, 8.2], [19.35, -4.1, 8.2]], BLACK); // grille in its rounded surround
  for (let i = 0; i < 4; i++) P.tube([19.45, -4, 6.6 + i * 0.52], [19.45, 4, 6.6 + i * 0.52], 0.12, 0.12, CHROME, 6);
  for (const s of [-1, 1]) { P.tube([18.3, s * 5.9, 7.7], [19.25, s * 5.9, 7.7], 1.25, 1.25, CHROME, 14); P.tube([19.25, s * 5.9, 7.7], [19.45, s * 5.9, 7.7], 0.95, 0.8, LAMP, 14); P.tube([19.0, s * 4.9, 5.7], [19.4, s * 4.9, 5.7], 0.55, 0.55, '#e08a2a', 10); }
  // the improvised ram bar: welded tubes with spikes
  h.box(20.4, 0, 1.2, 18.6, 4.2, 1.2, DARK); h.box(20.4, 0, 1, 17, 8.4, 0.9, DARK);
  for (const y of [-8.4, -3.4, 3.4, 8.4]) { h.box(20.6, y, 1, 1, 3, 7.6, DARK); h.limb([20.6, y, 9.8], [24.4, y * 1.1, 11.4], 0.7, DARK); h.limb([20.8, y, 4.6], [24.6, y * 1.1, 3.4], 0.7, DARK); }
  for (const s of [-1, 1]) h.limb([20.4, s * 9, 6.4], [16.6, s * 8.6, 5.6], 0.9, DARK);
  // wheel arches and side steps
  for (const s of [-1, 1]) {
    for (const x of [-12, 12]) wing(h, x, s, x > 0 ? TAN : TAN_D);
    h.box(0.6, s * 9.2, 10, 1.6, 4.2, 0.8, DARK);
  }
  // ---- finer detail (same shapes underneath): load on the bed, sand ladder, exhaust, mud flaps, wipers, antenna ----
  const OD = '#4d5530', CANVAS = '#8c8663';
  for (const x of [-5.6, -7.6]) { h.box(x, 5.4, 1.5, 3.2, 7.4, 4, OD); h.box(x, 5.4, 1.1, 1.6, 11.4, 0.5, OD); h.box(x, 4.4, 0.5, 0.5, 11.4, 0.8, DARK); } // two jerrycans behind the cab
  h.box(-17, -4.6, 4.4, 3.2, 7.4, 2.4, OD); h.box(-17, -4.6, 4.6, 3.4, 9.3, 0.3, DARK); for (const o of [-1.4, 1.4]) h.box(-17 + o, -4.6, 0.4, 3.5, 7.4, 2.5, STEEL); // ammunition crate
  h.limb([-5.4, -6.4, 8.5], [-5.4, 2.4, 8.5], 1.15, CANVAS); for (const y of [-4.6, 0.6]) h.limb([-5.4, y, 8.5], [-5.4, y + 0.5, 8.5], 1.25, DARK); // rolled tarpaulin with two straps
  h.wheel(-16.2, 7.4 + WHEEL * 0.82, WHEEL * 0.82, 5.3, 7.3, BLACK); h.wheel(-16.2, 7.4 + WHEEL * 0.82, WHEEL * 0.45, 5.15, 5.35, CREAM); // spare wheel against the bed wall
  h.box(-12, -8.95, 13, 0.25, 8.3, 0.3, STEEL); h.box(-12, -8.95, 13, 0.25, 10, 0.3, STEEL); for (let i = 0; i < 7; i++) h.box(-17.4 + i * 1.8, -8.95, 0.35, 0.25, 8.3, 2, STEEL); // sand ladder strapped outside
  h.limb([-13, -6.4, 3.3], [-22, -6.4, 3.3], 0.45, STEEL); h.limb([-22, -6.4, 3.3], [-22.6, -6.4, 3.3], 0.6, BLACK); // exhaust
  for (const s of [-1, 1]) for (const x of [-12, 12]) h.box(x - 7.3, s * 9.2, 0.3, 2.6, 1.6, 3.6, BLACK); // mud flaps
  for (const y of [-3.4, 3.4]) h.limb([5.7, y, 11.9], [4.3, y - 2.2, 14.2], 0.16, BLACK); // wipers
  h.limb([-3.2, 7.2, 16.8], [-4.6, 7.2, 27], 0.17, DARK); h.box(-3.2, 7.2, 0.8, 0.8, 16.7, 0.6, DARK); // whip antenna
  h.box(19.45, 0, 0.2, 3.4, 4.6, 1.1, CREAM); // number plate
  h.flush(g, mat);
  P.flush(g, mat);
  K.detail(g, mat, S, 0, 'tec-detail', sh, (p) => {
    for (const s of [-1, 1]) {
      // panel gaps, rivets on the bed walls, dents and rust on the old paint
      for (const x of [-18.5, -12, -5.4]) for (const [z0, z1] of [[7.2, 8.8], [8.8, 10.4]]) p.tube([x, s * (along(WALL, z0) + 0.02), z0], [x, s * (along(WALL, z1) + 0.02), z1], 0.1, 0.1, TAN_D, 5);
      for (const x of [-18, -11.5, -4.9]) for (const z of [7.6, 8.7, 9.8]) K.rivets(p, [x, s * along(WALL, z), z], [x, s * along(WALL, z), z], 1, [0, s, 0], STEEL, 0.22);
      K.chips(p, (u, v, d) => [u, s * (along(WALL, v) + d), v], -20, -4, 6.8, 10.4, 0, 16, [RUST, '#5d4a34', '#b9ad8e'], 5 + s);
      K.chips(p, (u, v, d) => [u, s * (along(CAB, v) + d), v], -3.2, 4.8, 5.8, 10.4, 0, 14, [RUST, '#5d4a34', '#b9ad8e'], 9 + s);
      for (const x of [-3.2, 3.4]) for (let i = 0; i + 1 < CAB.length; i++) p.tube([x, s * (CAB[i][1] + 0.02), CAB[i][0]], [x, s * (CAB[i + 1][1] + 0.02), CAB[i + 1][0]], 0.1, 0.1, DARK, 5); // door gaps
      for (const z of [6.4, 9.6]) p.box(-3.35, s * (along(CAB, z) + 0.1), 0.5, 0.35, z, 0.8, DARK); // hinges
      p.tube([5.2, s * 8.6, 11.4], [6.2, s * 10.6, 12.4], 0.18, 0.18, DARK, 6); p.bev(6.3, s * 10.9, 0.7, 1.6, 12, 2.4, DARK, 0.25); p.box(5.92, s * 10.9, 0.1, 1.2, 12.3, 1.8, '#9db4bd'); // mirrors
      // bolts round the wings
      for (const x of [-12, 12]) for (let i = 0; i < 7; i++) { const a = Math.PI * (0.14 + i * 0.12), c = [x + Math.cos(a) * 5.75, s * 11.1, WHEEL + Math.sin(a) * 5.6]; K.rivets(p, c, c, 1, [0, s, 0], STEEL, 0.25); }
      // rock slider under the doors, grab rail on the cab
      p.tube([-5, s * 9.6, 3.6], [6, s * 9.6, 3.6], 0.55, 0.55, DARK, 10); for (const x of [-4, 1, 5]) p.tube([x, s * 9.6, 3.6], [x, s * 6, 4.4], 0.35, 0.35, DARK, 6);
      K.rail(p, [-2.2, s * 6.6, 17.4], [2.2, s * 6.6, 17.4], [0, 0, 1], CHROME);
      K.headlight(p, 19.1, s * 6.6, 8, 1.15, DARK, true);
      K.tailLight(p, -21.5, s * 7.2, 5);
      // tie-down hooks along the bed
      for (const x of [-18, -12, -6]) p.tube([x, s * 8.7, 10.6], [x, s * 9.2, 10.2], 0.22, 0.22, STEEL, 6);
    }
    K.jerrycan(p, -18.4, 5.6, 7.4, Math.PI / 2, '#8a2f22');
    K.ammoCan(p, -13.6, -5.8, 7.4, 0.2); K.ammoCan(p, -13.4, -5.6, 10, -0.15, '#5b6146');
    K.tools(p, -19, -5, -9.55, 10.4, -1);
    K.cable(p, [[20.8, -6, 3.2], [22, -2, 1.6], [22, 2.5, 1.8], [20.8, 6, 3.2]], '#4a4640', 0.3);
    K.chain(p, [-21.6, -8, 9], [-21.6, 8, 9], 2.6, 16);
    K.antenna(p, -20, -7.6, 10.8, 22, -0.16);
    for (const y of [-4.6, -1.5, 1.5, 4.6]) { p.tube([0.2, y, 17.3], [0.2, y, 18.5], 0.9, 0.9, DARK, 12); p.tube([0.9, y, 18], [1.25, y, 18], 0.8, 0.7, '#f4ecc8', 12); } // light bar on the roof
    p.tube([0.2, -5.4, 17.7], [0.2, 5.4, 17.7], 0.25, 0.25, DARK, 6);
    K.net(p, -20, -14, -7, 7, 7.45, 4);
  });
  // wheels: each rolls on its axle, the front pair also steers
  for (const s of [-1, 1]) for (const x of [-12, 12]) {
    const axle = pivotGroup(g, [x, s * 9.4, WHEEL], [x, s * 9.4, WHEEL], S);
    const w = pivotGroup(axle.I, [x, s * 9.4, WHEEL], [x, s * 9.4, WHEEL], S), c = collector(S);
    const y = s * 9.4, out = (d) => y + s * d;
    c.wheel(x, WHEEL, WHEEL, y - 1.7, y + 1.7, BLACK);
    c.wheel(x, WHEEL, 2.7, out(1.7) - 0.15, out(1.7) + 0.15, CREAM);
    c.wheel(x, WHEEL, 1, out(2) - 0.15, out(2) + 0.15, STEEL);
    c.box(x, out(2), 4.6, 0.25, WHEEL - 0.3, 0.6, STEEL); c.box(x, out(2), 0.6, 0.25, WHEEL - 2.3, 4.6, STEEL); // spokes (they show the turning)
    for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5; c.limb([x + Math.cos(a) * (WHEEL - 0.25), y - 1.75, WHEEL + Math.sin(a) * (WHEEL - 0.25)], [x + Math.cos(a + 0.22) * (WHEEL - 0.25), y + 1.75, WHEEL + Math.sin(a + 0.22) * (WHEEL - 0.25)], 0.42, DARK); } // tread lugs, slanted: they show the rolling
    c.flush(w.I, mat);
    if (!PERF.on) { w.I.clear(); K.detail(w.I, mat, S, 0, `tec-wheel|${x}|${s}`, null, (p) => p.at(x, y, 0, WHEEL, () => K.tyre(p, WHEEL, 3.4, CREAM))); w.I.children[0].castShadow = true; }
    wheels.push(w.G);
    if (x > 0) steer.push(axle.G);
  }
  // ---- the machine gun on its pintle: everything in `tg` swings round with the aim ----
  const fixed = collector(S);
  fixed.post(MOUNT, 0, 2.6, 7, 0.9, TAN_D); // foot plate
  fixed.post(MOUNT, 0, 0.8, 7.8, 9.4, DARK);
  fixed.flush(g, mat);
  const tg = new THREE.Group();
  tg.position.set(MOUNT * S, 0, 0);
  g.add(tg);
  const gun = new THREE.Group();
  tg.add(gun);
  const m = collector(S, MOUNT);
  m.box(MOUNT + 0.4, 0, 6.6, 2.2, 17.4, 2.4, BLACK); // receiver
  m.tube(MOUNT + 3.6, MOUNT + 8.4, 0, 18.7, 0.9, DARK); // perforated sleeve
  for (let i = 0; i < 4; i++) m.tube(MOUNT + 4.2 + i * 1.1, MOUNT + 4.6 + i * 1.1, 0, 18.7, 1.05, STEEL);
  m.tube(MOUNT + 8.4, MOUNT + 12.6, 0, 18.7, 0.45, BLACK); // barrel
  m.tube(MOUNT + 12.2, MOUNT + 13.4, 0, 18.7, 0.75, STEEL); // muzzle
  m.box(MOUNT + 0.8, 2.3, 3, 2, 15.6, 2.4, '#4d5530'); // ammunition box
  for (const s of [-1, 1]) m.limb([MOUNT - 2.9, s * 0.8, 18.4], [MOUNT - 4.2, s * 1.4, 17.6], 0.6, DARK); // grips
  // finer: cradle, top cover with sights, charging handle, the belt from the box into the feed
  m.box(MOUNT + 0.6, 0, 3.4, 3, 16.5, 0.9, DARK); for (const s of [-1, 1]) m.box(MOUNT + 0.6, s * 1.4, 2.2, 0.4, 16.5, 2.2, DARK);
  m.box(MOUNT + 0.2, 0, 4.6, 1.5, 19.8, 0.4, STEEL); m.box(MOUNT - 2.2, 0, 0.4, 0.5, 20.1, 0.9, BLACK); m.box(MOUNT + 11.6, 0, 0.3, 0.3, 19.3, 0.8, BLACK);
  m.limb([MOUNT + 1.6, -1.1, 18.6], [MOUNT + 1.6, -2.2, 18.6], 0.25, STEEL);
  for (let i = 0; i < 5; i++) m.box(MOUNT + 0.9, 2.3 - i * 0.28, 1.5, 0.3, 18 + i * 0.13, 0.3, '#d0a548');
  m.flush(gun, mat);
  // the gunner stands on the bed behind the gun, both hands on the grips
  const man = new THREE.Group();
  man.position.set(-6.4 * S, 7.4 * S, 0);
  tg.add(man); man.userData.crew = true; // a wreck has no crew (buildWreck)
  const d = buildSoldier({ g: man, mat, S, sh, armed: false, weapon: 'gue' + rank, grip: [[2.6, 1.3, 10.6], [2.6, -1.3, 10.6]] });
  poseSoldier(d, 0, 0, 0, 0, 0.3, 0.5, false);
  return { tec: { tg, gun, aim: null, lt: 0 }, wheels, steer, crew: [d] };
}

/** Turns the gun smoothly to what is aimed at, whichever way the truck is heading (u.ga, else straight ahead); front wheels counter-steer in a drift. */
export function poseTechnical(d, u, t) {
  const n = d.tec, head = (u.ang || 0) + (u.yaw || 0), want = u.ga ?? head, dt = n.lt ? Math.min(0.1, (t - n.lt) / 1000) : 0;
  n.lt = t;
  n.aim ??= want;
  n.aim += Math.atan2(Math.sin(want - n.aim), Math.cos(want - n.aim)) * (1 - Math.exp(-dt * 10));
  n.tg.rotation.y = head - n.aim;
  n.gun.position.x = -(u.rc || 0) * 0.008; // only the gun kicks back
  for (const w of d.steer) w.rotation.y = Math.max(-0.55, Math.min(0.55, (u.yaw || 0) * 0.55));
}
