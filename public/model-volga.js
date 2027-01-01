// model-volga.js - the "K2-Volga" (Tier IV, Krasny Vektor), after Bene's picture of a Scud launcher on a MAZ-543: an eight-wheeled carrier with two
// cabs at the front, a long equipment body, and at the stern the erector arm with the big missile. Driving, the missile lies along the back, nose
// forward; to fire it is stood upright behind the stern (u.er 0..1, sim.js scudStep). After the shot the cradle is empty until it is reloaded.
// Units: x forward, y sideways, z height (model units, like buildTank).
import * as THREE from 'three';
import { parts, wheelSet } from './model-parts.js';
import { PERF } from './perf.js';
import * as K from './model-kit.js';

const HULL = '#57573f', HULL_L = '#66664b', HULL_D = '#434330' /* army green, muted olive: apart from the sand of Terra Firma and the fir green of La Familia (Bene 23.12.2026) */, DARK = '#23271e', BLACK = '#141516', RUB = '#222224', STEEL = '#8d949a';
const GLASS = '#86a9b4', LAMP = '#ffe2a0', TIP = '#d9b72f';
const both = [-1, 1], PX = -27, PZ = 16; // the hinge of the erector arm, as the pieces are written
/** The carrier is longer than its missile (Bene 01.01.2027: "der LKW ist zu kurz in Relation zur Rakete"; a MAZ-543 is about a fifth longer than
 *  a Scud). The body is written at its old length and drawn out behind the cabs: LONG = how far the stern, the hinge and the missile move back,
 *  KNOT = where a point of the old body lies now (between the knots in proportion), WX = the four axles. */
const FINE = 0.15; // radius of a rivet: fine, so that the truck reads as big (Bene 01.01.2027: "weniger spielzeughaft und filigraner")
const LONG = 12, KNOT = [[19, 19], [13, 12], [-9, -17], [-21, -31], [-24.4, -24.4 - LONG]], WX = [25, 12, -17, -31];
const longer = (x) => { if (x >= KNOT[0][0]) return x; for (let i = 1; i < KNOT.length; i++) if (x >= KNOT[i][0]) { const [a0, b0] = KNOT[i - 1], [a1, b1] = KNOT[i]; return b0 + ((x - a0) / (a1 - a0)) * (b1 - b0); } return x - LONG; };
/** Draws the finished geometry out, once (kept shapes are shared between the trucks). */
function drawOut(geo, S) { if (!geo || geo.userData.long) return; geo.userData.long = true; const P = geo.attributes.position; for (let i = 0; i < P.count; i++) P.setX(i, longer(P.getX(i) / S) * S); P.needsUpdate = true; geo.computeBoundingBox(); geo.computeBoundingSphere(); }

/** Is the missile on its cradle? Gone from the shot until the loading is through (2 s before the next one can go). */
export const hasMissile = (u) => !(u.cd > 2);

export function buildVolga({ g, mat, S, sh }) {
  const h = parts(S), first = g.children.length;
  // ---- chassis and the two cabs side by side at the front ----
  for (const s of both) h.box(0, s * 5.4, 66, 2.4, 6, 3.6, DARK);
  h.box(-3, 0, 58, 15, 9, 1.6, HULL_D);
  for (const s of both) {
    h.hull([[20, s * 4, 9], [34, s * 4, 9], [34, s * 14, 9], [20, s * 14, 9], [20, s * 4, 22], [30, s * 4, 22], [30, s * 14, 22], [20, s * 14, 22], [34, s * 4, 16], [34, s * 14, 16]], HULL);
    h.hull([[30.4, s * 5, 21.2], [30.4, s * 13, 21.2], [33.6, s * 5, 16.8], [33.6, s * 13, 16.8], [30.8, s * 5, 21.4], [30.8, s * 13, 21.4], [34, s * 5, 17], [34, s * 13, 17]], GLASS); // windscreen
    h.box(25, s * 14.1, 6, 0.3, 17, 3.4, GLASS); // side window
    h.tube([34, s * 11, 11], [34.8, s * 11, 11], 1.3, 1.3, LAMP, 8);
    h.box(27, s * 14.4, 7, 0.3, 11.4, 2.6, sh.C); // the colour of the side
  }
  h.box(28, 0, 9, 7, 9, 8, DARK); // the gap between the cabs: engine grille
  for (let z = 10.5; z <= 16; z += 1.8) h.box(32.6, 0, 0.3, 6.4, z, 0.7, BLACK);
  h.box(35.4, 0, 2.4, 29, 6.2, 3, HULL_D); // bumper
  h.tube([26, -9, 23], [26, -9, 36], 0.25, 0.15, BLACK, 4); // antenna
  h.tube([29, 9, 22], [29, 9, 25], 0.9, 0.9, DARK, 6); // beacon
  // ---- equipment body behind the cabs, side boxes, rear deck with the jacks ----
  h.bev(11.5, 0, 15, 27, 10.6, 7.4, HULL, 0.8);
  for (let x = 6; x <= 17; x += 5.5) for (const s of both) h.box(x, s * 13.7, 4.2, 0.3, 12, 4.6, HULL_L);
  for (const s of both) {
    h.bev(-9, s * 11, 22, 5.6, 9.6, 3.6, HULL_D, 0.4);
    h.box(-22, s * 11.5, 10, 6, 11.4, 1.6, HULL);
    h.tube([-31, s * 12.6, 11], [-31, s * 12.6, 1], 1, 1, STEEL, 6); h.box(-31, s * 12.6, 4, 4, 0.4, 1, DARK); // levelling jacks
    h.box(-9, s * 14, 9, 0.3, 10.4, 2, sh.C);
  }
  h.box(PX, 0, 5, 18, 13, 3.6, DARK); // the hinge block
  // ---- detail at the level of the reference vehicles (docs/packages/modell-ueberarbeitung.md) ----
  for (const s of both) {
    h.box(22.6, s * 14.2, 0.4, 0.3, 9.6, 12, HULL_D); h.box(29.4, s * 14.2, 0.4, 0.3, 9.6, 7, HULL_D); // door seams
    h.box(28.4, s * 14.4, 1.8, 0.5, 15, 0.6, BLACK); for (const z of [10.6, 19]) h.box(22.6, s * 14.3, 0.9, 0.5, z, 1.4, DARK); // door handle and hinges
    h.box(27, s * 14.9, 6, 2, 7.4, 0.5, DARK); h.box(27, s * 14.9, 6, 2, 4.6, 0.5, DARK); // cab steps
    h.tube([31.4, s * 14, 19], [33.4, s * 17.4, 19.6], 0.3, 0.3, BLACK, 4); h.box(33.4, s * 17.6, 0.6, 1.8, 17.6, 4, BLACK); // mirror on its arm
    h.bev(25, s * 9, 5, 5, 22, 1, HULL_D, 0.3); h.box(25, s * 9, 2, 0.5, 23, 0.5, BLACK); // roof hatch with its handle
    for (const x of [21.4, 28.6]) for (const y of [5, 13]) h.box(x, s * y, 0.5, 0.5, 22, 0.3, HULL_L); // bolts on the cab roof
    h.tube([34.6, s * 7.6, 10.4], [35.2, s * 7.6, 10.4], 0.8, 0.8, '#d98a2a', 6); // indicator
    h.box(36.7, s * 9, 0.3, 3, 7, 1.6, '#d9d6c8'); // marker plates on the bumper
    h.tube([36.6, s * 12, 7.6], [39, s * 12, 7.6], 0.5, 0.5, STEEL, 5); // tow pins
    for (let x = 6; x <= 17; x += 5.5) { h.box(x, s * 13.9, 0.8, 0.3, 14, 0.5, BLACK); for (const z of [12.4, 16.2]) h.box(x - 1.8, s * 13.9, 0.5, 0.3, z, 0.6, DARK); } // locker handles and hinges
    for (let x = -18; x <= 0; x += 4.5) h.box(x, s * 13.9, 0.4, 0.3, 9.8, 3.2, DARK); // ribs of the side boxes
    h.tube([-1.6, s * 12.4, 5.2], [5.4, s * 12.4, 5.2], 2, 2, STEEL, 8); for (const x of [-0.4, 3.6]) h.tube([x, s * 12.4, 5.2], [x + 0.6, s * 12.4, 5.2], 2.2, 2.2, DARK, 8); // fuel tank with straps
    h.tube([-31, s * 12.6, 11], [-31, s * 12.6, 12.6], 1.5, 1.5, DARK, 6); h.tube([-31, s * 12.6, 6], [-31, s * 12.6, 6.6], 1.3, 1.3, DARK, 6); // jack housings
    h.box(-35.6, s * 12, 0.6, 2.6, 9, 2.2, '#7c2a22'); h.box(-34, s * 14, 0.5, 4.6, 2, 6, BLACK); // tail lights, mud flaps
    h.box(-16, s * 8.6, 26, 0.5, 10.6, 0.5, STEEL); // hydraulic lines along the deck
    for (const x of [25, 13, -9, -21]) { h.tube([x - 4.4, s * 10, 5.6], [x + 4.4, s * 10, 5.6], 0.5, 0.5, STEEL, 5); } // leaf springs
    h.hull([[-28, s * 14.1, 9.7], [-20, s * 14.1, 9.7], [-23, s * 14.1, 12.4]], '#8f8a72'); h.hull([[18, s * 14.15, 9.2], [22, s * 14.15, 9.2], [20.4, s * 14.15, 12.6]], '#8f8a72'); // dust behind the wheels
  }
  for (const x of [25, 13, -9, -21]) h.tube([x, -12, 6.4], [x, 12, 6.4], 1.1, 1.1, DARK, 6); // the four axles
  h.tube([-21, 0, 6.4], [25, 0, 6.4], 0.7, 0.7, STEEL, 6); // drive shaft
  h.tube([20, -3.2, 17], [20, -3.2, 26], 1, 1, DARK, 6); h.tube([20, -3.2, 26], [20, -3.2, 27], 1.3, 1.3, BLACK, 6); // exhaust stack between the cabs
  h.bev(11.5, 0, 9, 12, 18, 1.2, HULL_D, 0.3); for (const y of [-3.6, 0, 3.6]) h.box(11.5, y, 7.6, 1.6, 19.2, 0.25, BLACK); // ventilator grille on the equipment body
  h.crate(11.5, -9.6, 18, 0, 6, 3.4, 2.6, HULL_D, DARK); // tool box on the roof of the body
  h.bev(11.5, 9.4, 12, 3.4, 18, 2, '#8c8663', 0.8); for (const x of [7.5, 15.5]) h.box(x, 9.4, 0.7, 3.8, 18, 2.2, BLACK); // rolled camouflage net, strapped
  h.tube([36.6, -3, 8.6], [36.6, 3, 8.6], 1.4, 1.4, STEEL, 8); h.box(36.2, 0, 1.8, 8, 9.9, 0.5, DARK); // winch on the bumper
  for (const x of [-26, -14, -2]) h.box(x, 0, 1, 14.6, 10.6, 0.5, HULL_L); // cross members of the deck
  h.flush(g, mat);
  K.detail(g, mat, S, 0, 'volga-detail', sh, (p) => {
    for (const s of [-1, 1]) {
      // cabs: rivets round the panels, wipers, grab rails, lamp guards
      K.rivets(p, [20.8, s * 14.1, 10], [33.2, s * 14.1, 10], 14, [0, s, 0], DARK, FINE); K.rivets(p, [20.8, s * 14.1, 21], [29, s * 14.1, 21], 11, [0, s, 0], DARK, FINE);
      for (const y of [7, 11]) { p.tube([33.9, s * y, 16.9], [32.2, s * (y + 2), 19.6], 0.16, 0.16, BLACK, 5); }
      p.box(32.2, s * 9, 0.3, 0.4, 16.8, 4.8, HULL_D);
      K.rail(p, [22, s * 14.1, 13], [22, s * 14.1, 19], [0, s * 0.9, 0], STEEL);
      K.headlight(p, 36.9, s * 11.6, 9.8, 1.5, HULL_D, true);
      K.tailLight(p, -36, s * 8.5, 8);
      // equipment body and side boxes: louvres, hinges, stowage
      for (let z = 12.4; z <= 16.2; z += 0.75) p.box(17, s * 13.95, 3.4, 0.25, z, 0.3, DARK);
      for (let x = -19; x <= 1; x += 1.4) p.box(x, s * 13.95, 0.5, 0.18, 10.4, 0.4, BLACK);
      K.rivets(p, [-19.5, s * 13.85, 12.6], [1.5, s * 13.85, 12.6], 26, [0, s, 0], DARK, FINE);
      K.tools(p, -18, -2, s * 14.6, 14.4, s);
      K.cable(p, [[36, s * 13, 8], [30, s * 15.4, 8.6], [22, s * 15.2, 9], [16, s * 14.4, 9.4]], '#4a4640', 0.3);
      K.chips(p, 'side', 20, 34, 9.4, 21, s * 14.06, 14, [K.RUST, '#8f8a72', '#3a3f2c'], 61 + s, 0.8);
      K.chips(p, 'side', -20, 17, 9.8, 13, s * 13.86, 26, [K.RUST, '#8f8a72', '#3a3f2c'], 67 + s, 0.8);
      K.jerrycan(p, -26, s * 11.6, 13, 0, HULL_L); K.jerrycan(p, -22.4, s * 11.6, 13, 0, HULL_D);
      p.tube([3, s * 12.8, 13.2], [3, s * 12.8, 16.8], 0.7, 0.7, '#74302a', 12); p.tube([3, s * 12.8, 16.8], [3, s * 12.8, 17.3], 0.32, 0.26, BLACK, 8); // extinguisher
    }
    K.net(p, 5, 18, -8, 8, 19.4, 12);
    K.antenna(p, 20, 11, 22, 17, -0.2);
    K.chain(p, [36.9, -5, 8], [36.9, 5, 8], 2, 12);
  });

  for (const o of g.children.slice(first)) drawOut(o.geometry, S); // everything up to here is the body: drawn out to its real length
  K.detail(g, mat, S, 0, 'volga-fender', sh, (p) => { // fenders over the wheels, bolted: round, so they are built where the wheels are now
    for (const s of both) for (const x of WX) for (let i = 0; i < 8; i++) { const a = Math.PI * (0.1 + i * 0.1), b = a + Math.PI * 0.1, pt = (q, d = 0) => [x + Math.cos(q) * 7.5, s * (13.6 + d), 6.4 + Math.sin(q) * 7.5]; p.hull([pt(a, -2.6), pt(b, -2.6), pt(a, 1.6), pt(b, 1.6), pt(a, -2.6).map((v, j) => v + (j === 2 ? 0.22 : 0)), pt(b, 1.6).map((v, j) => v + (j === 2 ? 0.22 : 0))], HULL_D); } // a thin sheet over the tyre, not a bar
  });
  // ---- four axles, two ahead and two behind ----
  const wheels = wheelSet(g, mat, S, both.flatMap((s) => WX.map((x) => ({ x, y: s * 12.6, z: 6.4, r: 6.4 }))), (p) => {
    if (!PERF.on) return K.tyre(p, 6.4, 4.8, HULL_D, { blocks: 34 });
    p.tube([0, -2.4, 0], [0, 2.4, 0], 6.4, 6.4, RUB, 14); p.tube([0, -2.6, 0], [0, 2.6, 0], 3.2, 3.2, HULL_D, 10); p.tube([0, -3, 0], [0, 3, 0], 1.1, 1.1, DARK, 6);
    for (let k = 0; k < 10; k++) { const a = (k * Math.PI) / 5; p.tube([Math.cos(a) * 6.3, -2.2, Math.sin(a) * 6.3], [Math.cos(a) * 6.3, 2.2, Math.sin(a) * 6.3], 0.55, 0.55, BLACK, 4); }
  });

  // ---- erector arm and missile: both in one group turning about the hinge at the stern ----
  const hinge = (child) => { child.position.set(-PX * S, -PZ * S, 0); }; // the pieces are written in vehicle coordinates
  const bg = new THREE.Group();
  bg.position.set((PX - LONG) * S, PZ * S, 0); // arm and missile are written round the old hinge and sit LONG further back
  g.add(bg);
  const arm = new THREE.Group(), rocket = new THREE.Group();
  hinge(arm); hinge(rocket); bg.add(arm, rocket);
  const a = parts(S);
  for (const s of both) {
    a.box(3, s * 5.6, 60, 1.6, PZ, 2, HULL_D); // the two beams of the cradle
    a.tube([PX, s * 6.6, PZ + 1], [PX, s * 3, PZ + 1], 1.6, 1.6, STEEL, 8);
  }
  for (const x of [-16, 2, 20]) { a.box(x, 0, 1, 12.8, PZ, 1.2, HULL_D); for (const s of both) a.box(x, s * 5.3, 0.8, 0.7, PZ + 1.2, 4.6, HULL); } // cross bars and clamps
  a.flush(arm, mat);
  K.detail(arm, mat, S, 0, 'volga-arm', sh, (p) => {
    for (const s of [-1, 1]) {
      K.rivets(p, [-25, s * 6.4, PZ + 1], [31, s * 6.4, PZ + 1], 40, [0, s, 0], DARK, FINE);
      p.tube([-24, s * 4.4, PZ + 2.3], [28, s * 4.4, PZ + 2.3], 0.28, 0.28, BLACK, 6); // hydraulic line
      for (const x of [-16, 2, 20]) { p.tube([x, s * 5.2, PZ + 6], [x, s * 3.6, PZ + 9.4], 0.45, 0.45, HULL_D, 8); K.boltRing(p, x, s * 6.45, PZ + 3.8, 0.9, 6, s, STEEL, FINE); }
      K.boltRing(p, PX, s * 6.7, PZ + 1, 2.4, 10, s, STEEL, 0.22);
    }
    for (let x = -22; x <= 26; x += 6) p.tube([x, -5.6, PZ + 0.7], [x + 3, 5.6, PZ + 0.7], 0.3, 0.3, HULL_D, 5);
  });
  const r = parts(S), Z = PZ + 7.6, R = 4.4;
  r.tube([-29, 0, Z], [22, 0, Z], R, R, HULL, 28);
  for (const x of [-18, 2, 21]) r.tube([x, 0, Z], [x + 0.4, 0, Z], R + 0.08, R + 0.08, DARK, 28); // joints of the sections: a fine seam
  r.tube([-31, 0, Z], [-29, 0, Z], 2.6, 3.6, BLACK, 20); // nozzle
  for (const [dy, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) r.hull([0, 1].flatMap((k) => { const t = k ? 0.35 : -0.35, ex = dz ? t : 0, ez = dy ? t : 0; return [[-29, dy * R + ex, Z + dz * R + ez], [-20, dy * R + ex, Z + dz * R + ez], [-29, dy * (R + 4.4) + ex, Z + dz * (R + 4.4) + ez], [-26, dy * (R + 4.4) + ex, Z + dz * (R + 4.4) + ez]]; }), HULL_D); // fins
  r.tube([-8, 0, Z], [-6.8, 0, Z], R + 0.06, R + 0.06, sh.C, 28); // a band in the colour of the side
  r.flush(rocket, mat);
  K.detail(rocket, mat, S, 0, 'volga-missile', sh, (p) => {
    for (const x of [-28, -23, -13, -2.6, 9, 16, 21.6]) for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a); p.tube([x, c * R, Z + sn * R], [x, c * (R + 0.1), Z + sn * (R + 0.1)], 0.1, 0.08, HULL_D, 5); } // flush rivets in the colour of the skin, not steel balls
    p.box(-4, 0, 34, 0.9, Z + R - 0.1, 0.55, HULL_D); for (let x = -19; x <= 12; x += 3.4) p.box(x, 0, 0.6, 1.5, Z + R - 0.1, 0.7, DARK); // cable raceway
    for (const s of [-1, 1]) {
      p.box(11, s * (R - 0.06), 4.4, 0.18, Z - 1.3, 2.6, HULL_L); K.boltRing(p, 11, s * (R + 0.02), Z, 1.5, 8, s, DARK, 0.18); // access hatch
      p.box(-14, s * (R + 0.02), 6, 0.1, Z + 0.6, 0.55, '#d9d6c8'); for (let i = 0; i < 4; i++) p.box(-16.4 + i * 1.6, s * (R + 0.04), 0.7, 0.1, Z - 0.7, 0.9, '#d9d6c8'); // stencilled markings
    }
    for (const [dy, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { p.tube([-28, dy * R, Z + dz * R], [-22, dy * (R + 2.6), Z + dz * (R + 2.6)], 0.25, 0.25, DARK, 6); }
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.79; p.tube([-31.4, Math.cos(a) * 1.9, Z + Math.sin(a) * 1.9], [-32.4, Math.cos(a) * 2.2, Z + Math.sin(a) * 2.2], 0.55, 0.4, '#3a3d40', 8); } // vernier nozzles
  });
  const headA = new THREE.Group(), headB = new THREE.Group(), hp = parts(S), hn = parts(S); // conventional head / nuclear head (u.nk, research 'warhead'), one of them shows
  rocket.add(headA, headB); // the rocket group is already moved to the hinge: its heads must not be moved again (they lay on the ground ahead of the truck)
  hp.tube([22, 0, Z], [27, 0, Z], R, R * 0.9, HULL_L, 28); hp.tube([27, 0, Z], [32, 0, Z], R * 0.9, R * 0.62, HULL_L, 28); hp.tube([32, 0, Z], [36, 0, Z], R * 0.62, 1.2, HULL_L, 28); hp.tube([36, 0, Z], [39, 0, Z], 1.2, 0.1, TIP, 16); hp.tube([23.4, 0, Z], [24.2, 0, Z], R + 0.1, R + 0.05, DARK, 28); // the pointed head with its yellow tip
  hp.flush(headA, mat);
  hn.tube([22, 0, Z], [26, 0, Z], R, R + 2.2, DARK, 16); hn.tube([26, 0, Z], [35, 0, Z], R + 2.2, R + 2.2, STEEL, 16); // the fat warhead
  hn.tube([29, 0, Z], [31, 0, Z], R + 2.4, R + 2.4, TIP, 16); hn.tube([33, 0, Z], [34, 0, Z], R + 2.4, R + 2.4, BLACK, 16); // hazard bands
  hn.tube([35, 0, Z], [40, 0, Z], R + 2.2, 0.2, '#b02a20', 16); // red tip
  hn.flush(headB, mat);
  // the hydraulic ram that pushes the arm up
  const ram = new THREE.Group();
  g.add(ram);
  const rm = parts(S);
  rm.tube([0, 0, 0], [1, 0, 0], 1.3, 1.3, STEEL, 8);
  rm.flush(ram, mat);

  const foot = new THREE.Vector3((-15 - LONG) * S, 11 * S, 0), head = new THREE.Vector3(), axis = new THREE.Vector3(1, 0, 0);
  /** Per frame: the wheels turn with the distance, the arm stands as far up as the simulation says. */
  const pose = (u = {}, time, m = {}) => {
    const k = Math.max(0, Math.min(1, u.er ?? 0)), e = k * k * (3 - 2 * k), ang = (e * Math.PI) / 2;
    bg.rotation.z = ang;
    rocket.visible = hasMissile(u);
    headA.visible = !u.nk; headB.visible = !!u.nk;
    head.set((PX - LONG) * S + 14 * S * Math.cos(ang), PZ * S + 14 * S * Math.sin(ang), 0).sub(foot);
    const len = head.length();
    ram.position.copy(foot); ram.scale.set(len / S, 1, 1); ram.quaternion.setFromUnitVectors(axis, head.normalize());
    ram.visible = e > 0.02;
    if (!PERF.on) wheels.roll(m.dist || 0);
  };
  pose();
  rocket.traverse((o) => { if (o.isMesh) o.userData.noFar = true; }); // missile and arm change: never drawn from the baked far copy (far-batch.js)
  // the missile that flies is a copy of this one (rocket-fx.js): the group, its middle and how far the nozzle is behind it, in its own units
  return { bg: new THREE.Group(), ec: 1, es: 0, pose, missile: rocket, missileAt: new THREE.Vector3(3 * S, Z * S, 0), missileTail: 35 * S };
}
