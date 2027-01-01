// model-daria.js - "DARIA" (Tier III, Terra Magnum), a launcher for Tomahawk cruise missiles after the American Gryphon and Typhon launchers: an
// eight-wheeled armoured carrier with a low cab over the first axle, a power and launch-control module behind it and four square canisters in a tilting
// frame. Driving, the canisters lie flat over the deck; to fire, four jacks go down, two rams push the frame up to 45 degrees (u.er 0..1) and the lid
// of the next canister swings open. u.ms = missiles still in the tubes (0..4, missing = 4): empty tubes stay open and black.
// Units: field units as in model-volga.js, x forward, y sideways, z height.
import * as THREE from 'three';
import { parts, wheelSet, PAL } from './model-parts.js';
import { PERF } from './perf.js';

const HULL = '#b89f78', HULL_L = '#c7b08a', HULL_D = '#9c8562', PANEL = '#ab926c', PATCH = '#a58f72', DUST = '#8f7a58', DARK = '#3a352c', BLACK = '#17181a', RUB = '#252527';
const CAN = '#8d8a68', CAN_L = '#9d9a78', CAN_D = '#747154', SOOT = '#4a4236', STENCIL = '#2a2c26'; // the canisters: faded olive against the sand of the carrier
const GLASS = '#2f4a52', LAMP = '#ffe7b0', AMBER = '#d9822a', RED = '#7c2a22', WARN = '#c9a53a', SKIN = '#c3c4bd', SKIN_D = '#8e918c';
const both = [-1, 1];
export const RISE = Math.PI / 4; // the launch angle
const PX = -30, PZ = 15.4, XB = -38, XF = 11; // hinge of the frame, rear and front end of the canisters
const W = 8, H = 7.4, CY = 4.35, ROWS = [17.2, 25.2]; // one canister: width, height, distance of its middle from the middle of the frame, lower edges of the two rows
const CLAMPS = [-36.4, -23.6, 1.8, 9.4]; // where the frame holds the canisters; the long gap in the middle shows her name
/** The four tubes in the order they fire: upper left, upper right, lower left, lower right; [side, row]. */
const TUBES = [[-1, 1], [1, 1], [-1, 0], [1, 0]];

const FONT = { D: [[[0, 0], [0, 4], [1.5, 4], [2.4, 3.6], [2.9, 2.8], [3, 2], [2.9, 1.2], [2.4, 0.4], [1.5, 0], [0, 0]]], A: [[[0, 0], [1.5, 4], [3, 0]], [[0.55, 1.35], [2.45, 1.35]]], R: [[[0, 0], [0, 4], [1.8, 4], [2.6, 3.7], [2.95, 3], [2.6, 2.3], [1.8, 2], [0, 2]], [[1.6, 2], [3, 0]]], I: [[[0, 0], [0, 4]]], ' ': [[[0, 0], [1.2, 0]]].slice(1), T: [[[0, 4], [3, 4]], [[1.5, 4], [1.5, 0]]], F: [[[0, 0], [0, 4], [2.9, 4]], [[0, 2.1], [2.1, 2.1]]], M: [[[0, 0], [0, 4], [1.8, 1.3], [3.6, 4], [3.6, 0]]], 0: [[[1.5, 0], [0.7, 0.3], [0.15, 1.1], [0, 2], [0.15, 2.9], [0.7, 3.7], [1.5, 4], [2.3, 3.7], [2.85, 2.9], [3, 2], [2.85, 1.1], [2.3, 0.3], [1.5, 0]]], 7: [[[0, 4], [3, 4], [1.1, 0]]], 2: [[[0.05, 3], [0.5, 3.7], [1.5, 4], [2.5, 3.7], [2.95, 3], [2.6, 2.2], [0, 0], [3, 0]]], '-': [[[0.3, 2], [2.1, 2]]] };
/** Stencilled letters on a side wall: starts at x0 for somebody who stands on that side s and looks at it, u = size of one dot. */
function stencil(p, text, x0, s, y, z, u, col) {
  let k = 0; const hw = 0.3 * u; // half the width of a stroke
  for (const ch of text) {
    const lines = FONT[ch]; let w = ch === ' ' ? 1.2 : 0;
    for (const line of lines) for (let i = 0; i < line.length; i++) {
      const [ax, az] = line[i]; w = Math.max(w, ax);
      if (!i) continue;
      const [bx, bz] = line[i - 1], dx = ax - bx, dz = az - bz, l = Math.hypot(dx, dz) || 1, ex = (dx / l) * hw, ez = (dz / l) * hw; // the stroke runs half its width past both ends, so the corners close
      const at = (gx, gz, ox, oz) => [x0 + s * ((k + gx) * u + ox), z + gz * u + oz];
      const q = [at(bx, bz, -ex - ez, -ez + ex), at(bx, bz, -ex + ez, -ez - ex), at(ax, az, ex - ez, ez + ex), at(ax, az, ex + ez, ez - ex)];
      p.hull(q.flatMap(([X, Z]) => [[X, s * y - 0.06, Z], [X, s * y + 0.06, Z]]), col);
    }
    k += w + 1.4;
  }
}
/** A long square tube with cut edges, from x0 to x1; (y, z) = middle of its lower edge. */
const square = (p, x0, x1, y, z, w, h, b, col) => p.hull([x0, x1].flatMap((x) => [[w / 2 - b, 0], [w / 2, b], [w / 2, h - b], [w / 2 - b, h]].flatMap(([dy, dz]) => [[x, y + dy, z + dz], [x, y - dy, z + dz]])), col);

/** The missile itself, its middle at the origin, nose along +x, about 46 long. wings = spread out for cruising, booster = still on. */
export function buildTomahawk({ g, mat, S, sh, wings = true, booster = true }) {
  const p = parts(S), r = 1.95;
  p.tube([-20, 0, 0], [14.5, 0, 0], r, r, SKIN, 14);
  p.tube([14.5, 0, 0], [18.6, 0, 0], r, 1.62, SKIN, 14); p.tube([18.6, 0, 0], [21.4, 0, 0], 1.62, 0.98, SKIN_D, 14); p.tube([21.4, 0, 0], [22.8, 0, 0], 0.98, 0.25, SKIN_D, 14); // the blunt round nose
  p.tube([-23, 0, 0], [-20, 0, 0], 1.45, r, SKIN_D, 14); // the tail cone
  for (const x of [-13.6, -6.2, 5.2, 11.4]) p.tube([x, 0, 0], [x + 0.28, 0, 0], r + 0.05, r + 0.05, DARK, 14); // joints of the sections
  p.tube([7.4, 0, 0], [9.2, 0, 0], r + 0.06, r + 0.06, sh.C, 14); // band in the colour of the side
  p.tube([12.6, 0, 0], [13.1, 0, 0], r + 0.06, r + 0.06, WARN, 14); // live warhead
  p.hull([[-12.4, -1.1, -1.4], [-12.4, 1.1, -1.4], [-6.6, -1.1, -1.4], [-6.6, 1.1, -1.4], [-12.4, -0.7, -2.2], [-12.4, 0.7, -2.2], [-7, -1, -3.1], [-7, 1, -3.1]], SKIN_D); p.box(-6.5, 0, 0.12, 1.7, -2.9, 1.2, BLACK); // the air scoop under the belly
  p.box(1.4, 0, 6, 1.4, r - 0.12, 0.3, SKIN_D); p.box(15, 0, 1.6, 1.4, -r - 0.02, 0.3, GLASS); p.box(3.4, 0, 3, 1.1, -r - 0.04, 0.3, SKIN_D); // cable duct on the back, camera window and hatch below
  for (const s of both) {
    p.box(0.4, s * (r - 0.04), 7.4, 0.2, -0.3, 0.6, DARK); // the slot of the wing
    if (wings) { p.hull([[-1.6, s * 1.6, -0.18], [2.6, s * 1.6, -0.18], [-1.6, s * 1.6, 0.18], [2.4, s * 1.6, 0.18], [-1.2, s * 12.6, -0.06], [1.2, s * 12.6, -0.06], [-1.2, s * 12.6, 0.06], [1.1, s * 12.6, 0.06]], SKIN); p.hull([[-1.25, s * 11.4, -0.1], [1.4, s * 11.4, -0.1], [-1.25, s * 11.4, 0.1], [1.4, s * 11.4, 0.1], [-1.2, s * 12.7, -0.1], [1.2, s * 12.7, -0.1], [-1.2, s * 12.7, 0.1], [1.2, s * 12.7, 0.1]], sh.C); p.box(-1.1, s * 7, 0.5, 7.6, -0.22, 0.44, SKIN_D); } // straight wings, tips in the colour of the side, flaps
  }
  for (const a of [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4]) { const c = Math.cos(a), n = Math.sin(a), q = (x, d, t) => [x, c * d - n * t, n * d + c * t]; p.hull([q(-21.6, 1.4, 0.16), q(-21.6, 1.4, -0.16), q(-18, 1.7, 0.16), q(-18, 1.7, -0.16), q(-21.8, 5.4, 0.07), q(-21.8, 5.4, -0.07), q(-19.8, 5.4, 0.07), q(-19.8, 5.4, -0.07)], SKIN_D); } // four fins, set as an X
  if (booster) { p.tube([-23.4, 0, 0], [-22.8, 0, 0], r + 0.05, r + 0.05, DARK, 14); p.tube([-28, 0, 0], [-23.4, 0, 0], r, r, HULL_L, 14); p.tube([-25.8, 0, 0], [-25.2, 0, 0], r + 0.06, r + 0.06, RED, 14); p.tube([-29.6, 0, 0], [-28, 0, 0], 1.5, 0.9, BLACK, 12); }
  p.flush(g, mat);
  return g;
}

export function buildDaria({ g, mat, S, sh }) {
  const h = parts(S);
  // ---- frame, deck ----
  for (const s of both) h.box(-2, s * 5.2, 74, 2.2, 7.4, 3.8, DARK);
  for (const x of [-34, -19, -4, 6, 21]) h.box(x, 0, 1.4, 11, 8.2, 2.4, DARK); // cross members
  h.bev(-12.4, 0, 48, 22, 12, 1.5, HULL_D, 0.3); // the deck under the canisters
  for (let x = -33; x <= 9; x += 6) h.box(x, 0, 0.6, 20.6, 13.5, 0.22, DARK);
  h.box(-10, 0, 40, 5, 13.5, 0.3, SOOT);

  // ---- the cab: low and wide, over the first axle, sloped armoured windscreen ----
  const NX = 0.887, NZ = 0.461, face = (t, y, o = 0) => [39.5 - 3.9 * t + o * NX, y * (1 - 0.12 * t), 19.6 + 7.5 * t + o * NZ]; // a point of the sloped front: t = share of the height
  h.hull([[20, -13.2, 13.8], [20, 13.2, 13.8], [39.8, -13.2, 13.8], [39.8, 13.2, 13.8], [20, -13.4, 19.6], [20, 13.4, 19.6], [39.5, -13.4, 19.6], [39.5, 13.4, 19.6]], HULL);
  h.hull([[20, -13.4, 19.6], [20, 13.4, 19.6], [39.5, -13.4, 19.6], [39.5, 13.4, 19.6], [20.4, -11.8, 27.1], [20.4, 11.8, 27.1], [35.6, -11.8, 27.1], [35.6, 11.8, 27.1]], HULL);
  h.bev(28, 0, 14.6, 22.4, 26.9, 1, HULL_L, 0.35); // armoured roof plate
  h.hull([[34.4, -13.2, 14], [34.4, 13.2, 14], [40.2, -13.2, 14], [40.2, 13.2, 14], [35.4, -13, 7.4], [35.4, 13, 7.4], [39.4, -12.4, 6.6], [39.4, 12.4, 6.6], [40.9, -12.8, 9.6], [40.9, 12.8, 9.6]], HULL_D); // the deep nose before the wheels
  for (const y of [-6.2, 6.2]) { // two thick panes in their frames
    h.hull([[0.06, -5.9], [0.06, 5.9], [0.94, -5.9], [0.94, 5.9]].flatMap(([t, d]) => [face(t, y + d, 0.05), face(t, y + d, 0.45)]), HULL_D);
    h.hull([[0.17, -5], [0.17, 5], [0.84, -5], [0.84, 5]].flatMap(([t, d]) => [face(t, y + d, 0.2), face(t, y + d, 0.62)]), GLASS);
    for (const d of [-5.4, -1.8, 1.8, 5.4]) for (const t of [0.11, 0.89]) { const q = face(t, y + d, 0.5); h.box(q[0], q[1], 0.5, 0.5, q[2] - 0.25, 0.5, DARK); }
    h.tube(face(0.12, y + 3.4, 0.8), face(0.62, y - 1.4, 0.8), 0.2, 0.2, BLACK, 4); h.tube(face(0.42, y - 1.9, 0.85), face(0.78, y - 0.9, 0.85), 0.24, 0.24, BLACK, 4); // wiper
  }
  h.hull([[36.2, -12.2, 27], [36.2, 12.2, 27], [38.4, -11.8, 26.2], [38.4, 11.8, 26.2], [35.2, -12.2, 27.8], [35.2, 12.2, 27.8], [38.3, -11.8, 26.7], [38.3, 11.8, 26.7]], HULL_D); // visor over the windscreen
  for (const y of [-9, -4.5, 0, 4.5, 9]) h.bev(34.4, y, 0.9, 1.5, 27.9, 0.7, AMBER, 0.15); // the five roof lamps of a heavy vehicle
  h.box(40.35, 0, 0.5, 13, 14.7, 3.8, BLACK); for (let y = -5.6; y <= 5.6; y += 1.6) h.box(40.6, y, 0.4, 0.6, 14.6, 4, HULL_D); h.box(40.5, 0, 0.6, 14.2, 18.3, 0.6, HULL_L); h.box(40.5, 0, 0.6, 14.2, 14.1, 0.6, HULL_L); // grille
  h.bev(41.2, 0, 2, 27.4, 9.6, 3, HULL_D, 0.45); h.box(42.3, 0, 0.3, 7, 10.3, 1.6, DARK); // bumper, the slot of the winch
  h.hull([[41.2, -8, 9.4], [41.2, 8, 9.4], [39.9, -7.4, 6.5], [39.9, 7.4, 6.5], [41.5, -8, 9.3], [41.5, 8, 9.3], [40.2, -7.4, 6.4], [40.2, 7.4, 6.4]], PANEL); for (let y = -6; y <= 6; y += 3) h.hull([[41.3, y - 0.25, 9], [41.3, y + 0.25, 9], [40.1, y - 0.25, 6.8], [40.1, y + 0.25, 6.8], [41.75, y - 0.25, 9], [41.75, y + 0.25, 9], [40.45, y - 0.25, 6.8], [40.45, y + 0.25, 6.8]], HULL_D); // ribbed skid plate
  for (let y = -12; y <= 12; y += 2.4) { h.box(42.3, y, 0.25, 0.45, 12, 0.45, DARK); h.box(39.75, y, 0.4, 0.45, 18.9, 0.45, DARK); } h.box(40.05, 0, 0.3, 26, 13.7, 0.3, DARK);
  h.tube([42, -2.6, 11.1], [42, 2.6, 11.1], 0.8, 0.8, PAL.STEEL, 8); h.tube([42.6, 0, 11], [43.2, 0, 9.4], 0.35, 0.35, PAL.GUN, 5);
  for (const s of both) {
    // front lights behind bars, tow hooks, marker plates
    h.bev(40.6, s * 10.6, 1, 4.6, 14.8, 3.8, HULL_D, 0.3); h.tube([41, s * 11.5, 16.7], [41.4, s * 11.5, 16.7], 1.15, 1.15, LAMP, 10); h.tube([41, s * 9.4, 16.7], [41.35, s * 9.4, 16.7], 0.75, 0.75, AMBER, 8);
    for (const z of [15.6, 17.4]) h.box(41.7, s * 10.6, 0.25, 4.8, z, 0.35, DARK);
    h.box(42.4, s * 8.6, 1.6, 0.8, 8.4, 2, PAL.STEEL); h.box(42.35, s * 11.4, 0.2, 2.4, 10.3, 1.5, '#d9d6c8');
    for (let z = 8; z < 13.5; z += 1.7) h.box(39.9, s * 12.95, 1.6, 0.4, z, 0.4, DARK); // rungs at the corner of the nose
    // the door: plate, seams, bolts, hinges, window in its armoured frame, steps
    const side = (z) => 13.4 - ((z - 19.6) * 1.6) / 7.5;
    h.box(28.2, s * 13.45, 10.6, 0.5, 14.4, 5.2, HULL_L);
    const pane = (x0, x1, z0, z1, o, o2, col) => h.hull([[x0, z0], [x1, z0], [x0, z1], [x1, z1]].flatMap(([x, z]) => [[x, s * (side(z) + o), z], [x, s * (side(z) + o2), z]]), col);
    pane(23, 33.4, 20, 26.5, 0, 0.35, HULL_D); pane(24.4, 32, 21.1, 25.5, 0.2, 0.5, GLASS); pane(27.8, 28.5, 21, 25.6, 0.3, 0.7, HULL_D); pane(34.2, 36.4, 20.6, 24.4, 0, 0.3, GLASS);
    for (const x of [23.4, 33]) for (let z = 14.9; z < 19.6; z += 1.5) h.box(x, s * 13.75, 0.45, 0.3, z, 0.45, DARK);
    for (let x = 24.6; x < 32; x += 1.8) h.box(x, s * 13.75, 0.45, 0.3, 14.7, 0.45, DARK);
    h.box(22.75, s * 13.45, 0.3, 0.3, 14.2, 6, DARK); h.box(33.7, s * 13.45, 0.3, 0.3, 14.2, 6, DARK);
    for (const z of [15.4, 18]) h.box(33.8, s * 13.7, 1.1, 0.7, z, 1.1, HULL_D);
    h.box(24.8, s * 13.95, 2, 0.45, 18.4, 0.5, BLACK); h.box(28.4, s * 13.76, 6.4, 0.16, 15.9, 1.6, sh.C); // handle; the colour of the side
    h.box(36.4, s * 13.5, 3.2, 1.2, 9.2, 0.45, DARK); h.box(36.4, s * 13.7, 3.2, 1.4, 11.6, 0.45, DARK); for (const x of [35, 37.8]) h.box(x, s * 13.4, 0.35, 0.4, 9, 5, DARK); // steps
    h.tube([21.6, s * 13.8, 15.4], [21.6, s * 12.6, 25.6], 0.24, 0.24, BLACK, 5); // grab rail
    h.tube([35.6, s * 12.4, 26.4], [37.4, s * 15.8, 25.6], 0.32, 0.32, BLACK, 5); h.tube([37.6, s * 13.4, 20.4], [37.4, s * 15.8, 20.8], 0.28, 0.28, BLACK, 5); h.bev(37.5, s * 16, 0.9, 2.1, 20.2, 5.4, BLACK, 0.3); h.box(37, s * 16, 0.2, 1.6, 20.7, 4.4, PAL.STEEL); // tall mirror
    // arches over the first two axles
    for (const [x0, x1] of [[19.4, 34.6], [7.4, 19.4]]) h.box((x0 + x1) / 2, s * 12.4, x1 - x0, 4.4, 13.9, 0.8, x0 > 15 ? HULL_D : HULL);
    h.hull([[7.4, s * 10.2, 13.9], [7.4, s * 14.6, 13.9], [5.6, s * 10.2, 9], [5.6, s * 14.6, 9], [6.4, s * 10.2, 14.7], [6.4, s * 14.6, 14.7], [5, s * 10.2, 9], [5, s * 14.6, 9]], HULL);
    h.box(6, s * 12.6, 0.5, 4.6, 4.2, 5.4, RUB);
    // ---- power and launch-control module between the cab and the canisters ----
    h.box(15.9, s * 12.55, 5.2, 0.4, 16.2, 9.4, HULL_L); for (let z = 17; z < 21.2; z += 0.95) h.box(15.9, s * 12.8, 4, 0.3, z, 0.42, BLACK); // vents
    h.box(15.9, s * 12.8, 3.6, 0.2, 22.2, 2.6, DARK); h.box(15.2, s * 12.95, 1, 0.15, 23.4, 0.9, s > 0 ? '#5f8f5a' : AMBER); for (let k = 0; k < 3; k++) h.box(17, s * 12.95, 0.4, 0.15, 22.6 + k * 0.7, 0.35, HULL_L); // panel with its lamps and switches
    for (const z of [16.6, 24.8]) for (const x of [13.7, 18.1]) h.box(x, s * 12.8, 0.45, 0.25, z, 0.45, DARK);
    // ---- arches and boxes over the rear axles ----
    h.box(-19, s * 12.6, 27, 4.2, 13.9, 0.8, HULL_D); h.hull([[-32.4, s * 10.4, 14.7], [-32.4, s * 14.7, 14.7], [-32.4, s * 10.4, 13.9], [-32.4, s * 14.7, 13.9], [-34.4, s * 10.4, 9.8], [-34.4, s * 14.7, 9.8], [-33.8, s * 10.4, 9.6], [-33.8, s * 14.7, 9.6]], HULL_D);
    h.hull([[-5.6, s * 10.4, 14.7], [-5.6, s * 14.7, 14.7], [-5.6, s * 10.4, 13.9], [-5.6, s * 14.7, 13.9], [-4, s * 10.4, 9.8], [-4, s * 14.7, 9.8], [-4.6, s * 10.4, 9.6], [-4.6, s * 14.7, 9.6]], HULL_D);
    for (let x = -31; x <= -8; x += 4.6) h.box(x, s * 14.75, 0.5, 0.25, 14, 0.6, DARK);
    h.box(-34.2, s * 12.7, 0.5, 4.4, 3.6, 6.2, RUB); h.box(-34, s * 12.7, 0.5, 4.5, 9.6, 0.6, PAL.STEEL);
    h.box(-38.6, s * 10.2, 0.6, 3.4, 10.6, 1.9, RED); h.box(-38.95, s * 11.2, 0.2, 1, 10.8, 1.5, AMBER); // tail lights
    h.box(-39.2, s * 6, 1.4, 1, 8, 1.8, PAL.STEEL);
    h.box(-14, s * 10.9, 34, 0.45, 13.55, 0.45, PAL.STEEL); h.box(-14, s * 10.2, 34, 0.35, 13.55, 0.35, DARK); // hydraulic lines along the deck
    for (const x of [27, 15, -13, -25]) { h.tube([x - 4.6, s * 9, 5.6], [x + 4.6, s * 9, 5.6], 0.55, 0.55, PAL.STEEL, 5); h.tube([x + 1.6, s * 9.2, 6.4], [x + 3.4, s * 8.6, 12.4], 0.55, 0.55, PAL.GUN, 6); } // springs and dampers
    h.hull([[22.6, s * 13.72, 14.2], [33, s * 13.72, 14.2], [31, s * 13.72, 15.3], [25, s * 13.72, 15.8]], DUST); h.hull([[-31, s * 14.72, 13.92], [-20, s * 14.72, 13.92], [-24, s * 14.72, 14.6]], DUST);
    h.hull([[-33.6, s * 5.6, 14.6], [-26.4, s * 5.6, 14.6], [-33.6, s * 8.6, 14.6], [-26.4, s * 8.6, 14.6], [-33.6, s * 5.6, 12.6], [-26.4, s * 5.6, 12.6], [-32, s * 5.9, 18], [-28.2, s * 5.9, 18], [-32, s * 8.4, 18], [-28.2, s * 8.4, 18]], HULL_D); // the bearing of the frame
    h.tube([PX, s * 5.4, PZ], [PX, s * 9.4, PZ], 1.7, 1.7, PAL.STEEL, 10); h.tube([PX, s * 9.4, PZ], [PX, s * 9.9, PZ], 1.1, 1.1, DARK, 6);
    h.box(-14, s * 10, 3.6, 2.2, 13.4, 1.6, DARK); // foot of the ram
    for (const x of [2.6, -36.4]) { h.bev(x, s * 12.6, 3.2, 3.2, 8, 7.4, HULL_D, 0.3); h.box(x, s * 14.25, 2, 0.2, 10, 3.2, WARN); for (const z of [10.6, 11.8]) h.box(x, s * 14.3, 2, 0.2, z, 0.5, BLACK); h.tube([x, s * 12.6, 15.4], [x, s * 12.6, 16.2], 1, 1, DARK, 8); } // housings of the four jacks, warning stripes
  }
  // between the axles: a fuel tank on one side, lockers and air bottles on the other
  h.tube([-3.4, 12.2, 8.4], [0.6, 12.2, 8.4], 3, 3, PAL.OLIVE, 12); for (const x of [-2.8, -0.4]) h.tube([x, 12.2, 8.4], [x + 0.6, 12.2, 8.4], 3.15, 3.15, DARK, 12); h.tube([-1.4, 13.6, 11], [-1.4, 14, 11.8], 0.7, 0.7, PAL.STEEL, 8);
  h.bev(-1.4, -12.2, 4.4, 4.6, 5.8, 6.8, HULL, 0.3); h.box(-1.4, -14.55, 3.6, 0.2, 6.6, 5.2, HULL_L); h.box(-1.4, -14.75, 1.2, 0.3, 10.4, 0.5, BLACK); for (const z of [7.2, 9.4]) h.box(0.3, -14.7, 0.5, 0.3, z, 0.8, DARK);
  // the module itself
  h.bev(15.9, 0, 6.6, 25, 14.6, 12.6, HULL, 0.45); h.bev(15.9, 0, 7, 25.4, 26.2, 0.9, HULL_D, 0.3);
  h.disc(15.9, -5.6, 27, 0.7, 2.7, DARK, 14); for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3; h.at(15.9, -5.6, a, 27.7, () => h.box(1.1, 0, 2, 0.5, 0, 0.2, HULL_L)); } h.disc(15.9, -5.6, 27.7, 0.4, 0.6, HULL_L, 8); // the fan
  h.tube([15.4, 6.2, 27], [15.4, 6.2, 31.4], 0.85, 0.85, PAL.RUST, 8); h.tube([15.4, 6.2, 31.2], [14.2, 6.2, 32.6], 0.95, 0.95, BLACK, 8); h.tube([15.4, 6.2, 27.8], [15.4, 6.2, 30.4], 1.25, 1.25, DARK, 8); // exhaust with its heat shield
  h.bev(15.9, 10, 4.4, 3.2, 27, 1.8, HULL_L, 0.3); for (let y = 9; y <= 11; y += 1) h.box(15.9, y, 3.6, 0.3, 28.7, 0.25, DARK);
  for (const y of [-2.4, -1.2, 0]) h.tube([12.6, y, 24], [9.6, y - 0.6, 15], 0.32, 0.32, BLACK, 5); // cables to the frame
  h.box(12.4, -1.2, 0.5, 4.6, 23, 2, DARK);
  h.box(12.45, 6.6, 0.3, 7.4, 15.4, 10, HULL_L); for (const z of [17, 22.6]) h.box(12.35, 3.2, 0.5, 0.9, z, 1.4, DARK); h.box(12.2, 9.4, 0.5, 0.5, 19.4, 2, BLACK); h.box(12.25, 6.6, 0.2, 3, 21.6, 1.6, WARN); // service door with hinges, handle and warning plate
  for (const y of [-11.4, -8.4]) h.tube([12, y, 14.8], [12, y, 27.4], 0.25, 0.25, DARK, 5); for (let z = 16; z < 27; z += 2) h.tube([12, -11.4, z], [12, -8.4, z], 0.2, 0.2, DARK, 5); // ladder to the roof
  for (const y of [-12.2, 12.2]) for (let z = 16; z < 26; z += 2.4) h.box(12.4, y, 0.3, 0.45, z, 0.45, DARK);
  h.tube([11.6, -5.8, 15], [11.6, -5.8, 18.6], 0.85, 0.85, RED, 8); h.tube([11.6, -5.8, 18.6], [11.6, -5.8, 19.4], 0.35, 0.35, BLACK, 6); // extinguisher
  // ---- the roof of the cab: hatch, satellite dome, sight mast, antennas, rolled net ----
  for (const x of [22.2, 28.6, 33.8]) h.box(x, 0, 0.35, 21.4, 27.85, 0.18, HULL_D); for (const y of [-10.4, 10.4]) for (let x = 22; x <= 34; x += 1.9) h.box(x, y, 0.45, 0.45, 27.85, 0.3, DARK); // seams and bolts of the roof plate
  h.disc(25.4, 5.4, 27.8, 0.7, 3.1, HULL_D, 14); h.disc(25.4, 5.4, 28.5, 0.5, 2.6, HULL, 14); h.box(27.2, 5.4, 0.5, 2, 28.9, 0.5, BLACK); h.box(22.7, 5.4, 1, 1.6, 28, 1, DARK); for (const a of [0.5, 1.6, 2.7, 4.7, 5.8]) h.box(25.4 + Math.cos(a) * 3.4, 5.4 + Math.sin(a) * 3.4, 0.8, 0.8, 27.8, 0.9, GLASS);
  h.disc(24.6, -6.2, 27.8, 0.9, 2.5, DARK, 12); h.disc(24.6, -6.2, 28.7, 1.5, 2.3, '#cfc9b6', 14, 2.2); h.disc(24.6, -6.2, 30.2, 1, 2.2, '#cfc9b6', 14, 1.2); h.disc(24.6, -6.2, 31.2, 0.3, 1.2, '#cfc9b6', 14, 0.3); // the dome that listens to the satellites
  h.tube([31.4, 0, 27.8], [31.4, 0, 30], 0.5, 0.5, DARK, 8); h.bev(31.5, 0, 2.2, 2.8, 29.8, 2.2, HULL_D, 0.3); h.tube([32.6, -0.6, 30.9], [32.9, -0.6, 30.9], 0.7, 0.7, GLASS, 10); h.box(32.7, 0.8, 0.3, 0.7, 30.4, 1, GLASS); // sight
  h.tube([31, -8.4, 28.6], [31, -3.4, 28.6], 0.9, 0.9, PAL.CANVAS, 8); for (const y of [-7.4, -4.4]) h.tube([31, y, 28.6], [31, y + 0.4, 28.6], 1, 1, DARK, 8);
  h.box(29.6, 7.8, 4.4, 3.4, 27.86, 0.25, sh.D); // recognition panel
  h.disc(21.4, -10.4, 27.6, 1.2, 0.8, DARK, 6); h.tube([21.4, -10.4, 28.8], [20.4, -10.4, 50], 0.22, 0.1, BLACK, 4); h.disc(21.4, 10.4, 27.6, 1.2, 0.8, DARK, 6); h.tube([21.4, 10.4, 28.8], [20.8, 10.4, 43], 0.22, 0.1, BLACK, 4);
  h.disc(13.6, -10.8, 27, 1.4, 0.9, DARK, 6); h.disc(13.6, -10.8, 28.4, 0.6, 1.3, '#cfc9b6', 10);
  // ---- stern: blast plate, spare wheel, shovel and pick ----
  h.hull([[-38.4, -9, 13.4], [-38.4, 9, 13.4], [-42.4, -9.6, 7.8], [-42.4, 9.6, 7.8], [-37.6, -9, 12.6], [-37.6, 9, 12.6], [-41.6, -9.6, 7.2], [-41.6, 9.6, 7.2]], SOOT); for (const y of [-6, 0, 6]) h.hull([[-38, y - 0.4, 12.6], [-38, y + 0.4, 12.6], [-41.4, y - 0.4, 7.6], [-41.4, y + 0.4, 7.6], [-37.4, y, 7.8]], DARK); // turns the flame of the booster away from the wheels
  h.box(-38, 0, 1.2, 25, 9.4, 1.4, HULL_D);
  h.tube([-14, 15, 14.9], [-26, 15, 14.9], 0.35, 0.35, PAL.WOOD, 6); h.slab([-29.4, -26, 14.2, 15.8, 14.7], [-29.4, -26, 14.4, 15.6, 15.1], PAL.STEEL); for (const x of [-16, -23]) h.box(x, 14.8, 0.7, 1, 14.6, 0.8, DARK);
  h.bev(-10.6, -13, 4.4, 2.6, 14.7, 3.8, PAL.OLIVE, 0.4); h.bev(-15.4, -13, 4.4, 2.6, 14.7, 3.8, PAL.OLIVE_D, 0.4); h.box(-13, -14.35, 9.4, 0.2, 16.4, 0.6, PAL.CANVAS); // two jerrycans in their strap
  h.crate(-22.6, -12.9, 14.7, 0, 7, 3, 2.8, PAL.OLIVE_D, DARK);
  h.hull([[24, 11.95, 25.2], [31, 11.95, 25.6], [25, 11.3, 27.2], [30, 11.4, 27.2]], PATCH);
  for (const x of [27, 15, -13, -25]) { h.tube([x, -11, 6.4], [x, 11, 6.4], 1.2, 1.2, PAL.GUN, 6); h.disc(x, 0, 5, 3.6, 2.4, DARK, 8); }
  h.tube([-25, 0, 7], [27, 0, 7], 0.8, 0.8, PAL.STEEL, 6);
  h.flush(g, mat);

  const wheels = wheelSet(g, mat, S, both.flatMap((s) => [27, 15, -13, -25].map((x) => ({ x, y: s * 12.4, z: 6.4, r: 6.4 }))), (p) => {
    p.tube([0, -2.3, 0], [0, 2.3, 0], 6.25, 6.25, RUB, 18); p.tube([0, -2.6, 0], [0, 2.6, 0], 5.3, 5.3, RUB, 16);
    for (let k = 0; k < 40; k++) { const a = (k * Math.PI) / 20, y = k % 2 ? 1.05 : -1.05; p.tube([Math.cos(a) * 6.2, y - 1.3, Math.sin(a) * 6.2], [Math.cos(a + 0.07) * 6.2, y + 1.3, Math.sin(a + 0.07) * 6.2], 0.2, 0.2, BLACK, 4); } // fine slanted tread blocks, left and right in turn (Bene 01.01.2027: "filigraner")
    p.tube([0, -2.7, 0], [0, 2.7, 0], 4, 4, DARK, 12); p.tube([0, -2.85, 0], [0, 2.85, 0], 3.4, 3.4, HULL_D, 12); p.tube([0, -3.3, 0], [0, 3.3, 0], 1.5, 1.5, DARK, 8);
    for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; for (const y of [-2.95, 2.95]) p.box(Math.cos(a) * 2.5, y, 0.55, 0.35, Math.sin(a) * 2.5 - 0.27, 0.55, BLACK); }
  });

  // ---- the four jacks: one piece, goes down before the frame rises ----
  const jacks = new THREE.Group(), j = parts(S);
  for (const s of both) for (const x of [2.6, -36.4]) { j.tube([x, s * 12.6, 6.2], [x, s * 12.6, 14], 0.95, 0.95, PAL.STEEL, 8); j.disc(x, s * 12.6, 5.2, 1, 1.4, DARK, 8); j.bev(x, s * 12.6, 4.4, 4, 4.4, 0.9, DARK, 0.25); }
  j.flush(jacks, mat); g.add(jacks);

  // ---- the tilting frame with its four canisters, everything turns about the hinge at the stern ----
  const boom = new THREE.Group(); boom.position.set(PX * S, PZ * S, 0); g.add(boom);
  const inner = new THREE.Group(); inner.position.set(-PX * S, -PZ * S, 0); boom.add(inner); // the pieces are written in vehicle coordinates
  const a = parts(S);
  for (const s of both) {
    a.box(-12.6, s * 6.4, 47, 1.5, PZ - 0.6, 2.2, DARK); a.box(-12.6, s * 6.4, 47, 2, PZ + 1.2, 0.4, HULL_D); // the two beams
    a.box(-4, s * 8.6, 3.2, 2.4, PZ + 0.1, 1.9, HULL_D); a.tube([-4, s * 8.6, PZ + 1], [-4, s * 11, PZ + 1], 0.8, 0.8, PAL.STEEL, 8); // where the ram takes hold
    a.box(-14, s * 8.75, 42, 0.5, 16.2, 0.6, DARK); a.box(-14, s * 9.05, 42, 0.35, 16.9, 0.35, BLACK); // cable duct
    for (const x of CLAMPS) a.box(x, s * 8.75, 1.2, 0.7, 16.4, 16.3, HULL_D); // uprights of the clamps
    for (const x of CLAMPS) { for (const z of [18.6, 23.4, 26.6, 31.2]) a.box(x, s * 9.15, 0.5, 0.3, z, 0.5, DARK); a.hull([[x - 0.6, s * 9.1, 31.6], [x + 0.6, s * 9.1, 31.6], [x - 0.6, s * 7.2, 33.1], [x + 0.6, s * 7.2, 33.1], [x - 0.6, s * 8.4, 31.6], [x + 0.6, s * 8.4, 31.6], [x - 0.6, s * 7.2, 32.5], [x + 0.6, s * 7.2, 32.5]], HULL_D); } // bolts, and the strap follows the cut edge
  }
  for (const x of CLAMPS) { a.box(x, 0, 1.2, 14.6, 32.5, 0.6, HULL_D); a.box(x, 0, 1.6, 17.6, PZ + 0.4, 1.2, DARK); a.box(x, 0, 1.6, 1.6, 32.6, 1, DARK); } // straps over the top with their turnbuckle
  a.tube([PX, -5.2, PZ], [PX, 5.2, PZ], 1.4, 1.4, PAL.STEEL, 10);
  for (const [s, k] of TUBES) {
    const y = s * CY, z = ROWS[k], top = z + H, X = XF - 5;
    square(a, XB, X, y, z, W, H, 0.9, CAN); // the body of the canister
    for (const x of [-33, -29, -20.6, -16.2, -7.4, -3.2, 4.6]) square(a, x, x + 0.7, y, z - 0.14, W + 0.28, H + 0.28, 0.95, CAN_D); // ribs
    for (const [y0, w, z0, hh] of [[y, W, z, 0.75], [y, W, top - 0.75, 0.75], [y - W / 2 + 0.38, 0.75, z, H], [y + W / 2 - 0.38, 0.75, z, H]]) a.box((X + XF) / 2, y0, XF - X, w, z0, hh, CAN_L); // the open mouth: four walls round the tube
    a.tube([X - 0.1, y, z + H / 2], [X + 0.2, y, z + H / 2], 3.1, 3.1, BLACK, 16); // the dark inside
    a.box(X + 0.05, y, 0.3, W - 1.2, z + 0.6, H - 1.2, SOOT);
    square(a, XB - 1, XB, y, z + 0.3, W - 0.6, H - 0.6, 1.2, HULL_D); a.tube([XB - 1.9, y, z + H / 2], [XB - 1, y, z + H / 2], 2.8, 3, SOOT, 16); a.tube([XB - 2.05, y, z + H / 2], [XB - 1.9, y, z + H / 2], 2.35, 2.35, CAN_D, 16); a.box(XB - 2.1, y, 0.15, 4.4, z + H / 2 - 0.2, 0.4, SOOT); a.box(XB - 2.1, y, 0.15, 0.4, z + H / 2 - 2.2, 4.4, SOOT); a.tube([XB - 2.25, y, z + H / 2], [XB - 2.1, y, z + H / 2], 0.7, 0.7, RED, 10); // the rear lid that the booster blows out
    for (const [dy, dz] of [[3, 0.8], [-3, 0.8], [3, H - 1.4], [-3, H - 1.4]]) a.box(XB - 1.2, y + dy, 0.5, 0.6, z + dz, 0.6, DARK);
    a.box(XB + 1.8, s * (CY + W / 2 + 0.2), 2, 0.5, z + 2.4, 2, DARK); a.tube([XB + 1.8, s * (CY + W / 2 + 0.5), z + 3.4], [XB + 1.8, s * (CY + W / 2 + 0.9), z + 3.4], 0.6, 0.6, WARN, 8); // plug of the launch cable
    if (k) for (const x of [-31, -5.4]) { a.tube([x, y - 1.2, top + 0.1], [x, y - 1.2, top + 1.1], 0.3, 0.3, DARK, 5); a.tube([x, y + 1.2, top + 0.1], [x, y + 1.2, top + 1.1], 0.3, 0.3, DARK, 5); a.box(x, y, 0.6, 3, top + 0.9, 0.5, DARK); } // eyes for the crane
    const wall = CY + W / 2 + 0.06; // the outer wall of this canister
    a.box(6.2, s * wall, 2.2, 0.14, z + 0.9, H - 1.8, sh.C); // band in the colour of the side
    a.box(-35, s * wall, 1.1, 0.14, z + 0.9, H - 1.8, WARN);
    if (k) stencil(a, 'DARIA', s > 0 ? -16.9 : -4.1, s, wall + 0.12, z + 2.05, 0.72, STENCIL); // her name, readable from both sides
    else { stencil(a, 'TM-07', s > 0 ? -21.2 : -11.6, s, wall + 0.12, z + 2.5, 0.46, STENCIL); a.box(-27, s * wall, 2.6, 0.12, z + 1.6, 1.7, '#d9d6c8'); for (const q of [2.1, 2.7]) a.box(-27, s * (wall + 0.05), 2, 0.12, z + q, 0.2, STENCIL); } // number and data plate
  }
  a.hull([[-20, 1.4, 32.62], [-13, 1.2, 32.62], [-19, 5.6, 32.62], [-14, 6.2, 32.62], [-17, 3, 32.68]], PATCH);
  a.hull([[3, 8.42, 18.2], [5, 8.42, 18.2], [3.2, 8.42, 19.6], [4.4, 8.42, 19.4], [4, 8.5, 18.8]], PAL.RUST); a.hull([[-34, -8.36, 18.4], [-30.6, -8.36, 18.4], [-33.4, -8.36, 19.8], [-31, -8.36, 19.4], [-32, -8.42, 19]], PAL.RUST);
  a.flush(inner, mat);

  // the missiles as far as one sees them in the open mouths, and the four lids
  const noses = [], lids = [];
  for (const [s, k] of TUBES) {
    const y = s * CY, z = ROWS[k], zc = z + H / 2, n = new THREE.Group(), np = parts(S);
    np.tube([XF - 5.4, y, zc], [XF - 4, y, zc], 2, 2, SKIN, 14); np.tube([XF - 4, y, zc], [XF - 2.2, y, zc], 2, 1.4, SKIN_D, 14); np.tube([XF - 2.2, y, zc], [XF - 1.2, y, zc], 1.4, 0.4, SKIN_D, 14); np.tube([XF - 4.8, y, zc], [XF - 4.5, y, zc], 2.06, 2.06, WARN, 14);
    np.flush(n, mat); inner.add(n); noses.push(n);
    // the upper lids swing up over the roof, the lower ones out to their side
    const lid = new THREE.Group(), lp = parts(S), hy = k ? 0 : s * (CY + W / 2), hz = k ? z + H : zc; // the point of the hinge
    lid.position.set(XF * S, hz * S, hy * S);
    const c = (x0, x1, w, hh, b, col) => square(lp, x0, x1, y - hy, zc - hz - hh / 2, w, hh, b, col);
    c(0, 0.9, W, H, 0.9, CAN_L); c(0.9, 1.3, W - 1.6, H - 1.6, 1.2, CAN_D); lp.tube([1.3, y - hy, zc - hz], [1.55, y - hy, zc - hz], 1.7, 1.7, RED, 12); lp.tube([1.55, y - hy, zc - hz], [1.7, y - hy, zc - hz], 1.1, 1.1, HULL_L, 12); // cover with its red plug
    for (const [dy, dz] of [[3.2, 2.9], [-3.2, 2.9], [3.2, -2.9], [-3.2, -2.9]]) lp.box(0.95, y - hy + dy, 0.4, 0.6, zc - hz + dz - 0.3, 0.6, DARK);
    if (k) for (const d of [-2.4, 2.4]) lp.tube([0, y - hy + d - 0.7, 0], [0, y - hy + d + 0.7, 0], 0.55, 0.55, PAL.STEEL, 8);
    else for (const d of [-2.2, 2.2]) lp.tube([0, 0, d - 0.7], [0, 0, d + 0.7], 0.55, 0.55, PAL.STEEL, 8);
    lp.flush(lid, mat); inner.add(lid); lids.push({ o: lid, k, s, v: 0 });
  }

  // ---- the two rams: a thick cylinder and the rod that comes out of it ----
  const ram = new THREE.Group(), rod = new THREE.Group(), c1 = parts(S), c2 = parts(S);
  for (const s of both) { c1.tube([0, s * 10, 0], [9, s * 10, 0], 1.15, 1.15, DARK, 10); c1.tube([8.4, s * 10, 0], [9.2, s * 10, 0], 1.4, 1.4, PAL.STEEL, 10); c1.tube([0, s * 9.2, 0], [0, s * 10.8, 0], 1.4, 1.4, PAL.STEEL, 10); c2.tube([0, s * 10, 0], [1, s * 10, 0], 0.72, 0.72, '#b9bec0', 10); }
  c1.flush(ram, mat); c2.flush(rod, mat); g.add(ram, rod);

  const foot = new THREE.Vector3(-14 * S, 14.4 * S, 0), head = new THREE.Vector3(), axis = new THREE.Vector3(1, 0, 0), hx = -4 - PX, hz = 1;
  /** Per frame: the wheels turn with the distance; jacks, frame and lids follow u.er. The next tube to fire is open; tubes that are empty stay open. */
  const pose = (u = {}, time, m = {}) => {
    const er = Math.max(0, Math.min(1, u.er ?? 0)), ease = (k) => k * k * (3 - 2 * k), part = (a0, a1) => ease(Math.max(0, Math.min(1, (er - a0) / (a1 - a0))));
    const left = u.ms ?? 4, ang = part(0.12, 0.88) * RISE - (u.rc || 0) * 0.012;
    jacks.position.y = -4.4 * S * part(0, 0.18);
    boom.rotation.z = ang;
    TUBES.forEach((_, i) => {
      const gone = i < 4 - left, l = lids[i], v = gone ? 1 : i === 4 - left ? part(0.82, 1) : 0;
      noses[i].visible = !gone && v > 0.02;
      if (l.k) l.o.rotation.z = v * 2.25; else l.o.rotation.y = -l.s * v * 2.1;
    });
    const co = Math.cos(ang), si = Math.sin(ang);
    head.set((PX + hx * co - hz * si) * S, (PZ + hx * si + hz * co) * S, 0).sub(foot);
    const len = head.length();
    ram.position.copy(foot); rod.position.copy(foot); rod.scale.set(len / S, 1, 1); ram.quaternion.setFromUnitVectors(axis, head.normalize()); rod.quaternion.copy(ram.quaternion);
    if (!PERF.on) wheels.roll(m.dist || 0);
  };
  pose();
  /** Where the mouth of tube i is, in units of the model at the height of the raised frame: [x, y, z]. */
  const mouth = (i, ang = RISE) => { const [s, k] = TUBES[i], dx = XF - PX, dz = ROWS[k] + H / 2 - PZ; return [PX + dx * Math.cos(ang) - dz * Math.sin(ang), s * CY, PZ + dx * Math.sin(ang) + dz * Math.cos(ang)]; };
  noses.forEach((n) => n.traverse((o) => { o.userData.noFar = true; })); // tubes and lids change: never drawn from the baked far copy (far-batch.js)
  // for the shot (rocket-fx.js): the missile that leaves tube i is the same Tomahawk, built once per vehicle when it first fires
  let proto = null;
  const missile = () => {
    proto ??= [true, false].map((boost) => buildTomahawk({ g: new THREE.Group(), mat, S, sh, wings: !boost, booster: boost }));
    return proto.map((p) => p.clone()); // [with booster and wings folded, wings out]: the clones share their geometry
  };
  /** Tube i in the units of `inner` (the raised frame turns it): where the middle of the missile lies before the shot, the open mouth, the rear lid. */
  const tube = (i) => {
    const [s, k] = TUBES[i], at = (x) => new THREE.Vector3(x * S, (ROWS[k] + H / 2) * S, s * CY * S);
    return { start: at(XF - 22.8), mouth: at(XF + 0.5), rear: at(XB - 4) };
  };
  return { bg: new THREE.Group(), ec: 1, es: 0, pose, daria: { boom, inner, lids, noses, jacks, ram, rod, mouth, tube, missile } };
}

/** The wreck: the frame has fallen askew off its hinge, one lid is torn open, the jacks hang down (called by buildWreck after charring). */
export function crashDaria(dyn, s, seed) {
  const d = dyn.daria;
  dyn.pose({ er: 0.3 + 0.14 * seed, ms: 3 });
  d.boom.rotation.x = 0.16 * s; d.boom.position.y -= 0.004;
  d.lids[1].o.rotation.z = 1.2; d.lids[2].o.rotation.y = 0.7 + seed;
  d.jacks.visible = false; d.rod.visible = false;
}
