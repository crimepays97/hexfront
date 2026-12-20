// model-technical.js - the "Technical": a battered civilian pickup turned into a fighting vehicle, with a spiked ram bar in front
// and a light machine gun on a pintle mount on the bed, worked by a gunner standing behind it.
// Units are field units like models3d.js: x forward, y sideways, z height.
import * as THREE from 'three';
import { collector, pivotGroup } from './model-tank.js';
import { sand } from './model-parts.js';
import { buildSoldier, poseSoldier } from './model-soldier.js';

const TAN = '#c2a25a', TAN_D = '#8f753c', CREAM = sand('#ddd3ae', 0.3), BED = '#9b928a', RIB = '#776e67', DARK = '#2b2b2c', BLACK = '#141414';
const STEEL = '#565c60', GLASS = '#232c33', CHROME = '#aeb2b0', LAMP = '#efe8c4', RED = '#8e2a20', RUST = '#7a4a28';
const MOUNT = -11; // the pintle stands this far behind the middle of the truck
const WHEEL = 4.4;

/** Builds the technical into group g. Returns the moving parts { tec: { tg, gun }, wheels, steer }. */
export function buildTechnical({ g, mat, S, sh }) {
  const wheels = [], steer = [];
  const h = collector(S);
  // chassis and the bed with its walls, ribbed floor and tailgate
  h.box(-1, 0, 40, 13, 3.4, 2, DARK);
  h.box(-12, 0, 17, 17, 5.4, 1.6, TAN);
  h.box(-12, 0, 16, 15, 7, 0.4, BED);
  for (let i = 0; i < 7; i++) h.box(-12, -6 + i * 2, 15.6, 0.6, 7.4, 0.2, RIB);
  for (const s of [-1, 1]) { h.box(-12, s * 8, 17, 1.2, 7, 3.8, TAN); h.box(-12, s * 8, 17.4, 1.6, 10.8, 0.6, CREAM); h.box(-12, s * 8.65, 15, 0.2, 8.2, 0.5, TAN_D); }
  h.box(-20.3, 0, 1.2, 17, 7, 3.6, TAN); h.box(-20.3, 0, 1.6, 17.4, 10.6, 0.6, CREAM);
  h.box(-21, 0, 1.4, 17, 4, 1.8, CHROME); // rear bumper
  for (const s of [-1, 1]) h.box(-21, s * 6.8, 0.4, 2, 7.6, 2, RED); // tail lights
  // cab: doors, cream waistline, windows all round and the roof in the team colour
  h.box(1, 0, 9.6, 17.4, 5.4, 6.2, TAN);
  h.box(1, 0, 9.8, 17.6, 11, 0.7, CREAM);
  h.prism([[-3.6, 11.6], [-3.2, 16.4], [2.8, 16.4], [6, 11.6]], -8, 8, GLASS);
  for (const s of [-1, 1]) {
    h.box(-3.4, s * 8, 1.1, 0.8, 11.6, 4.9, CREAM); h.box(1.2, s * 8.1, 0.9, 0.6, 11.6, 4.9, CREAM); // pillars
    h.limb([6, s * 8, 11.6], [2.8, s * 8, 16.4], 0.9, CREAM);
    h.box(0.2, s * 8.75, 1.8, 0.4, 9.4, 0.7, DARK); // door handle
    h.box(5.6, s * 9.4, 1, 1.8, 11.4, 2.2, DARK); // mirror
  }
  h.box(-3.4, 0, 0.9, 16, 16, 0.7, CREAM);
  h.box(-0.4, 0, 7.6, 16.6, 16.4, 1.1, sh.C); h.box(-0.4, 0, 5.6, 13, 17.5, 0.35, sh.T);
  // bonnet with louvres, the scuffed nose, grille and lamps
  h.prism([[5.8, 5.4], [5.8, 11.4], [17.8, 10.2], [18.6, 9], [18.6, 5.4]], -8, 8, TAN);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) h.box(7.6 + i * 1.7, s * 5.6, 0.9, 2.6, 11.2 - i * 0.17, 0.35, BLACK);
  h.box(13, 0, 7, 6, 10.55, 0.3, sh.C); // a stripe of the team colour on the bonnet
  h.box(10.5, -5, 2.6, 3, 10.95, 0.15, RUST); h.box(-16, 8.7, 4, 0.2, 7.6, 1.4, RUST); // rust patches
  h.box(18.7, 0, 0.6, 10, 6.4, 2.8, BLACK);
  for (let i = 0; i < 4; i++) h.box(19.05, 0, 0.2, 9.6, 6.7 + i * 0.7, 0.25, CHROME);
  for (const s of [-1, 1]) h.box(18.9, s * 6.6, 0.5, 2.2, 7, 1.8, LAMP);
  // the improvised ram bar: welded tubes with spikes
  h.box(20.4, 0, 1.2, 18.6, 4.2, 1.2, DARK); h.box(20.4, 0, 1, 17, 8.4, 0.9, DARK);
  for (const y of [-8.4, -3.4, 3.4, 8.4]) { h.box(20.6, y, 1, 1, 3, 7.6, DARK); h.limb([20.6, y, 9.8], [24.4, y * 1.1, 11.4], 0.7, DARK); h.limb([20.8, y, 4.6], [24.6, y * 1.1, 3.4], 0.7, DARK); }
  for (const s of [-1, 1]) h.limb([20.4, s * 9, 6.4], [16.6, s * 8.6, 5.6], 0.9, DARK);
  // wheel arches and side steps
  for (const s of [-1, 1]) {
    for (const x of [-12, 12]) { h.box(x, s * 9, 11.4, 1.8, 9, 0.8, CREAM); h.limb([x - 5.6, s * 9, 9.4], [x - 7, s * 9, 5], 0.9, CREAM); h.limb([x + 5.6, s * 9, 9.4], [x + 7, s * 9, 5], 0.9, CREAM); }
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
  for (const s of [-1, 1]) { h.box(19.2, s * 6.6, 0.2, 1.4, 7.3, 1.2, '#fff3c4'); h.box(18.9, s * 3.9, 0.4, 1, 5.5, 0.7, '#e08a2a'); } // lamp lenses and indicators
  h.box(19.3, 0, 0.2, 3.4, 5.3, 1.1, CREAM); // number plate
  h.flush(g, mat);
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
  const d = buildSoldier({ g: man, mat, S, sh, armed: false, grip: [[2.6, 1.3, 10.6], [2.6, -1.3, 10.6]] });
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
