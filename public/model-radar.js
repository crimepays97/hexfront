// model-radar.js - the "Radar": a signals-intelligence truck (1970s-90s style cab-over lorry) with a closed equipment shelter
// and a big satellite dish turning on a pedestal on its roof. No crew, no weapon.
// Units are field units like models3d.js: x forward, y sideways, z height, tyres at z = 0.
import * as THREE from 'three';
import { collector, pivotGroup } from './model-tank.js';
import { sand } from './model-parts.js';

const BODY = sand('#3a403c', 0.35), BODY_D = sand('#2c312e', 0.35), PANEL = sand('#454c47', 0.35), DISH = '#d9dcd8', DISH_D = '#c9cdc8';
const GLASS = '#232c33', BLACK = '#141414', STEEL = '#565c60', CHROME = '#aeb2b0', LAMP = '#efe8c4', RED = '#8e2a20';
const WHEEL = 4.6;
const AXLES = [14.5, -11, -18];  // the first one steers
const WY = 7.3;                  // wheel centre sideways
const PX = -10, TURN_Z = 21.2;   // pedestal x, and the height of the turntable the dish turns on
const TILT = (35 * Math.PI) / 180;
const DISH_R = 8.5, CZ = 25.3;   // dish radius (17 across) and the height of the centre of its rim plane

/** Builds the radar truck into group g. Returns { wheels, steer, dish }: dish is the group the game turns about the vertical axis (rotation.y). */
export function buildRadar({ g, mat, S, sh }) {
  const wheels = [], steer = [];
  const h = collector(S);

  // ---- chassis, sub-frame, deck, tanks, bumpers ----
  h.box(-1, 0, 44, 9, 5, 2.2, BLACK);
  h.box(-8, 0, 30, 10, 7.2, 2.4, BODY_D);
  h.box(-9.2, 0, 27.4, 17.6, 9.2, 0.5, BODY_D);
  h.tube(-4, 6, 6.2, 6.4, 1.9, STEEL); h.tube(-4, 6, 6.2, 6.4, 1.95, STEEL); // fuel tank between the axles
  h.box(1.5, -6.2, 3.2, 2.6, 5.2, 2, BLACK);                                // battery box
  h.box(22, 0, 1.6, 17, 5.4, 1.8, STEEL);                                   // front bumper
  h.box(22.1, 0, 0.5, 6, 5.5, 0.6, sh.T);
  h.box(-23.2, 0, 1.4, 16.4, 5.4, 1.6, STEEL);                              // rear bumper
  for (const s of [-1, 1]) {
    h.box(-23.3, s * 7.4, 0.4, 2, 5.8, 1.2, RED);                           // tail lights
    h.box(14.5, s * WY, 9.6, 4, 9.3, 0.4, BLACK);                           // front mudguards
    h.box(9.2, s * WY, 0.3, 3.2, 3.2, 3, BLACK);                            // flaps
    h.box(-23.1, s * WY, 0.3, 3.2, 2.8, 3, BLACK);
    for (const x of [-11, -18]) h.box(x, s * 7.9, 5.6, 2.6, 9.25, 0.5, BLACK);
  }

  // ---- cab: low cab-over, the upper part full width over the front wheels, a slanted windscreen ----
  h.prism([[8, 9.4], [8, 17.6], [15.5, 17.6], [19.5, 12.5], [19.5, 9.4]], -7.5, 7.5, BODY);
  h.prism([[8, 6], [8, 9.4], [19.5, 9.4], [19.5, 6]], -5, 5, BODY_D);
  {
    // windscreen: a thin slab lying just proud of the sloped front, from t0 to t1 along it
    const A = [15.5, 17.6], B = [19.5, 12.5], d = [B[0] - A[0], B[1] - A[1]], L = Math.hypot(d[0], d[1]);
    const nx = d[1] / L, nz = -d[0] / L; // outward normal of the slope (up and forward)
    const p = (t, o) => [A[0] + d[0] * t + nx * o, A[1] + d[1] * t + nz * o];
    h.prism([p(0.1, 0.02), p(0.9, 0.02), p(0.9, 0.3), p(0.1, 0.3)], -6.6, 6.6, GLASS);
    h.box(p(0.5, 0.2)[0], 0, 0.5, 0.6, 12.8, 4.6, BODY_D); // centre post (cheap: a short bar across the glass)
    h.prism([p(0.04, 0.02), p(0.1, 0.02), p(0.1, 0.4), p(0.04, 0.4)], -6.8, 6.8, BLACK);
  }
  h.box(19.8, 0, 0.5, 8.6, 6.4, 3, BLACK);                                  // radiator grille
  for (let i = 0; i < 4; i++) h.box(20.1, 0, 0.2, 8.2, 6.7 + i * 0.7, 0.25, CHROME);
  for (const s of [-1, 1]) {
    h.box(19.7, s * 5.7, 0.5, 1.8, 7.2, 1.8, LAMP);                         // headlights
    h.box(19.6, s * 3.2, 0.4, 0.8, 8.2, 0.7, '#e08a2a');                    // indicators
    h.box(11.8, s * 7.55, 6.6, 0.3, 12.1, 4.3, GLASS);                      // side windows
    h.box(8.6, s * 7.55, 0.5, 0.3, 9.7, 7.6, BODY_D);                       // door seams
    h.box(15.4, s * 7.55, 0.5, 0.3, 9.7, 6.5, BODY_D);
    h.box(14.6, s * 7.65, 1.4, 0.3, 11.2, 0.4, BLACK);                      // handle
    h.box(13.7, s * 7.6, 11.6, 0.3, 11.2, 0.5, sh.T);                       // side stripe
    h.limb([16.6, s * 7.5, 14.2], [16.9, s * 8.5, 14.6], 0.4, BLACK);       // mirror arm
    h.box(16.9, s * 8.7, 0.5, 0.7, 13.2, 2.8, BLACK);                       // mirror
    h.box(8.3, s * 6, 0.2, 2.4, 12.6, 3.4, GLASS);                          // rear window
  }
  h.box(11.8, 0, 7.4, 3.2, 17.6, 0.2, sh.C);                                // team stripe on the cab roof
  h.box(11.8, -2.1, 7.4, 0.6, 17.6, 0.2, sh.T); h.box(11.8, 2.1, 7.4, 0.6, 17.6, 0.2, sh.T);
  h.box(18.3, 0, 0.5, 3.2, 12.9, 0.2, sh.C);                                // ...and on the nose
  h.box(19.0, 0, 3, 1.5, 17.1, 0.5, BLACK);                                 // roof vent

  // ---- equipment shelter: closed box with vents, cable ducts and doors ----
  h.box(-8.5, 0, 28, 16.4, 9.6, 9.4, BODY);
  h.box(-8.5, 0, 28.4, 17, 9.4, 0.8, BODY_D);                               // skirt
  h.box(-8.5, 0, 27.2, 15.6, 19, 0.35, BODY_D);                             // roof plate
  h.box(5.7, 0, 0.3, 14.4, 11.4, 5, BODY_D);                                // front wall panel
  h.box(5.7, 0, 0.3, 14, 13.8, 1.5, sh.C);                                  // team stripe on the front wall
  h.box(-4.5, -6, 3, 0.2, 14.7, 0.3, BLACK);
  for (const s of [-1, 1]) {
    h.box(-8.5, s * 8.25, 24, 0.2, 13.8, 1.6, sh.C);                        // team stripe along the shelter, with thin edges
    h.box(-8.5, s * 8.25, 24, 0.2, 13.2, 0.45, sh.T);
    h.box(-8.5, s * 8.25, 24, 0.2, 15.4, 0.4, sh.T);
    h.box(-16.5, s * 8.25, 5, 0.3, 11.2, 4.4, BLACK);                       // vent grille
    for (let i = 0; i < 5; i++) h.box(-16.5, s * 8.45, 5.2, 0.15, 11.5 + i * 0.8, 0.3, STEEL);
  }
  h.box(-1.2, 8.3, 5, 0.3, 9.9, 6.6, BODY_D);                               // side door, right
  h.box(-1.2, 8.45, 4.4, 0.2, 10.2, 6.1, PANEL);
  h.box(-2.9, 8.6, 0.6, 0.3, 12.9, 1.2, CHROME);
  h.box(-1.2, 8.45, 3, 0.8, 9.5, 0.4, STEEL);                               // step
  h.box(-1.2, -8.3, 3, 0.3, 11.2, 4.2, BODY_D);                             // small hatch, left
  h.box(-1.2, -8.45, 2.5, 0.2, 11.5, 3.6, PANEL);
  h.box(-22.6, 0, 0.3, 7.4, 10, 7.2, BODY_D);                               // rear door
  h.box(-22.8, 0, 0.2, 6.8, 10.3, 6.6, PANEL);
  h.box(-22.9, 2.4, 0.3, 0.6, 13, 1.4, CHROME);
  h.box(-23.6, 0, 1.4, 6, 7.1, 0.4, STEEL);                                 // rear step
  h.box(-8.5, 8.5, 25, 0.6, 17.6, 0.9, BODY_D);                             // cable duct along the right wall
  h.box(5.9, -6.2, 1.2, 1.4, 9.8, 8.4, BODY_D);                             // cable duct up the front wall
  h.box(5.9, 6.2, 1.2, 1.4, 9.8, 8.4, BODY_D);
  h.tube(-21, 5, -6.8, 19.6, 0.5, BLACK);                                   // cable run over the roof
  h.box(-18.5, 4.4, 6, 5, 19, 1.6, '#4b524e'); h.post(-18.5, 4.4, 1.8, 20.6, 0.15, BLACK); // air conditioner
  h.box(-3.5, -4.4, 3.6, 3.2, 19, 0.5, BLACK);                              // roof hatch
  for (const s of [-1, 1]) { h.box(-20, s * 6.6, 1, 1, 19, 0.5, STEEL); }

  // ---- two thin antenna masts on the shelter roof, front corners ----
  for (const [y, top] of [[-7, 28.4], [7, 26]]) {
    h.box(3.6, y, 1.6, 1.6, 19, 0.7, BLACK);
    h.rod([3.6, y, 19.5], [3.6, y, top], 0.3, 0.18, BLACK, 6);
    h.rod([3.6, y, top], [3.6, y, top + 1.8], 0.18, 0.04, CHROME, 6); // the tip
    h.limb([3.6, y, 24], [3.6 + (y < 0 ? 1.4 : 1.2), y + (y < 0 ? 1.2 : -1.2), 24], 0.22, BLACK); // short crossbar
  }

  // ---- fixed pedestal: base plate, column, braces ----
  h.box(PX, 0, 10, 10, 19, 0.6, BODY_D);
  h.post(PX, 0, 2.2, 19.6, 1.8, BODY);
  h.post(PX, 0, 2.6, 20.6, 0.45, sh.C);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) h.limb([PX + sx * 4.4, sy * 4.4, 19.6], [PX + sx * 1.6, sy * 1.6, 21], 0.9, STEEL);
  h.flush(g, mat);

  // ---- wheels: each rolls on its axle, the front pair also steers ----
  for (const s of [-1, 1]) for (const x of AXLES) {
    const axle = pivotGroup(g, [x, s * WY, WHEEL], [x, s * WY, WHEEL], S);
    const w = pivotGroup(axle.I, [x, s * WY, WHEEL], [x, s * WY, WHEEL], S), c = collector(S);
    const y = s * WY, out = (d) => y + s * d;
    c.wheel(x, WHEEL, WHEEL, y - 1.7, y + 1.7, BLACK);
    c.wheel(x, WHEEL, 2.8, out(1.7) - 0.15, out(1.7) + 0.15, STEEL);
    c.wheel(x, WHEEL, 1, out(2) - 0.15, out(2) + 0.15, BODY_D);
    c.box(x, out(2), 4.8, 0.25, WHEEL - 0.3, 0.6, STEEL); c.box(x, out(2), 0.6, 0.25, WHEEL - 2.3, 4.8, STEEL); // spokes (they show the turning)
    for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5; c.limb([x + Math.cos(a) * (WHEEL - 0.25), y - 1.75, WHEEL + Math.sin(a) * (WHEEL - 0.25)], [x + Math.cos(a + 0.22) * (WHEEL - 0.25), y + 1.75, WHEEL + Math.sin(a + 0.22) * (WHEEL - 0.25)], 0.42, BODY_D); } // tread lugs
    c.flush(w.I, mat);
    wheels.push(w.G);
    if (x > 0) steer.push(axle.G);
  }

  // ---- the dish: the turntable, yoke, tilted dish and feed arm sit in `dish`, which the game turns about the vertical axis ----
  const D = pivotGroup(g, [PX, 0, TURN_Z], [PX, 0, TURN_Z], S);
  const t = collector(S);
  const sT = Math.sin(TILT), cT = Math.cos(TILT);
  const P = (u, v, w) => [PX + u * cT + w * sT, v, CZ - u * sT + w * cT]; // dish frame: u tilts down-forward in the plane, v sideways, w along the dish axis (up and forward)
  const pol = (r, a, w) => P(r * Math.cos(a), r * Math.sin(a), w);
  const depth = (r) => 2.2 * (r / DISH_R) ** 2 - 2.2;                       // shallow parabola: hub at -2.2, rim at 0
  // turntable and yoke
  t.post(PX, 0, 3.8, TURN_Z, 0.8, BODY);
  t.post(PX, 0, 3.9, TURN_Z + 0.5, 0.3, sh.C);
  for (const s of [-1, 1]) t.limb([PX, s * 3.2, TURN_Z + 0.8], P(0, s * 2.6, -2.7), 1.3, BODY_D);
  t.limb([PX, 0, TURN_Z + 0.8], P(0, 0, -2.9), 1.8, BODY);
  t.box(PX, 0, 4.4, 7.6, TURN_Z + 0.8, 0.8, BODY_D);
  // the dish: rings of faceted panels (frustum slices), rim ring in the team colour
  const RINGS = [1.2, 3.6, 6, 7.9, DISH_R], N = 14, TH = 0.5;
  for (let i = 0; i < RINGS.length - 1; i++) {
    const r0 = RINGS[i], r1 = RINGS[i + 1], rim = i === RINGS.length - 2;
    for (let j = 0; j < N; j++) {
      const a0 = (j / N) * Math.PI * 2, a1 = ((j + 1) / N) * Math.PI * 2, lift = rim ? 0.5 : 0;
      const top = [[r0, a0, 0], [r0, a1, 0], [r1, a0, lift], [r1, a1, lift]].map(([r, a, l]) => pol(r, a, depth(r) + l));
      const bot = [[r0, a0], [r0, a1], [r1, a0], [r1, a1]].map(([r, a]) => pol(r, a, depth(r) - TH));
      t.hull([...top, ...bot], rim ? (j % 2 ? sh.C : sh.T) : (j % 2 ? DISH : DISH_D));
    }
  }
  t.rod(P(0, 0, -2.7), P(0, 0, -1.5), 1.5, 1.5, STEEL, 8);                  // hub
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + 0.3; t.limb(P(0, 0, -2.9), pol(DISH_R - 0.5, a, -0.9), 0.5, STEEL); } // ribs under the dish
  // the boom: three struts from the rim to the feed horn in the middle
  const head = P(0, 0, 5.6);
  for (const a of [Math.PI / 2, Math.PI * (7 / 6), Math.PI * (11 / 6)]) t.limb(pol(DISH_R - 0.2, a, 0.6), P(0, 0, 5.2), 0.5, BODY_D);
  t.rod(P(0, 0, 4.4), head, 1.1, 1, BODY_D, 8);                              // feed head
  t.rod(P(0, 0, 4.4), P(0, 0, 3), 0.5, 0.9, BLACK, 8);                       // the horn looking at the dish
  t.box(head[0], 0, 1.4, 1.4, head[2] - 0.2, 0.9, sh.D);                    // small team box on the head
  t.flush(D.I, mat);
  return { wheels, steer, dish: D.G };
}

/** Slow constant turn of the dish (t in ms). */
/** The dish turns with the radar beam of the sim (u.beam = its angle in the field, set by the renderer each frame), so that what the player sees is what scans. */
export function poseRadar(d, u, t) {
  if (!d.dish) return;
  d.dish.rotation.y = u.beam !== undefined ? -(u.beam - (u.ang || 0) - (u.yaw || 0)) : t / 2400;
}
