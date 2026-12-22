// model-medic.js - the field ambulance of Terra Firma (card 'med'), after the Humvee ambulance M997 (rebuilt 22.12.2026 for Bene from a photograph): the
// flat, wide front with its slotted grille and round lamps, a sloped bonnet with cross slots and lifting rings, a split upright windscreen with wipers
// from above, doors with the pressed X, a tall box body whose nose reaches over the cab, red crosses on white panels on all sides and on the roof, air
// intake stack, winch plate with shackles, two-leaf rear doors. Dusty olive green, the team shows as small marks only. No weapon, nobody on board to see.
// Same size as before (BODY.med in sim.js). Units are field units like models3d.js: x forward, y sideways, z height.
// Interface: { wheels, steer, crew, pose }: steer = the two front wheels, turned by poseUnit; the wheels roll in pose().
import { PERF } from './perf.js';
import { pivotGroup } from './model-tank.js';
import { solid, wheelSet, sand, PAL } from './model-parts.js';
import { both, dice, face, tyre, wordLen } from './model-detail.js';

const BODY = sand('#58653f', 0.24), BODY_L = sand('#66734b', 0.32), BODY_D = sand('#48543a', 0.18), PANEL = sand('#5f6b45', 0.3), SEAM = '#3f4633', BOLT = '#4a5239', DUST = '#a99a72';
const WHITE = '#dcd6c4', WHITE_D = '#c6bfa9', RED = '#a5302a', DARK = '#292a26', BLACK = '#141516', STEEL = '#555a5b', IRON = '#6a6a62', RUB = '#1e1f20', RUB_L = '#333230', GLASS = '#223740', GLASS_L = '#5d7f88', LAMP = '#ece4c4', AMBER = '#cf7a22', RUST = '#6b4a32', TAIL = '#8a2c22';
const WR = 4.4, WY = 8.2, XR = -13.2, XF = 16.8; // wheel radius, half track, axles

/** A red cross on a white panel, on the plate F round (a, b): w x h = the panel, r = half length of an arm, t = its half width */
function cross(F, a, b, w, h, r, t, c = 0) {
  F.plate(a - w / 2, a + w / 2, b - h / 2, b + h / 2, c, c + 0.1, WHITE_D); F.plate(a - w / 2 + 0.14, a + w / 2 - 0.14, b - h / 2 + 0.14, b + h / 2 - 0.14, c, c + 0.14, WHITE);
  F.plate(a - r, a + r, b - t, b + t, c, c + 0.2, RED); F.plate(a - t, a + t, b - r, b + r, c, c + 0.2, RED);
}

function drawBody(h, sh) {
  const rnd = dice(97);
  // ---- chassis: rails, sump, differentials, half shafts, springs, exhaust ----
  for (const s of both) h.box(-1, s * 3.4, 44, 1.6, 4.4, 1.6, DARK); h.bev(8, 0, 10, 6, 3.6, 2.6, DARK, 0.4); h.tube([XR, 0, 5], [8, 0, 5], 0.55, 0.55, STEEL, 6);
  for (const x of [XR, XF]) { h.bev(x, 0, 3.4, 3.4, 3.7, 2.6, IRON, 0.5); h.tube([x, -WY, WR], [x, WY, WR], 0.55, 0.55, STEEL, 6); for (const s of both) { h.hull([[x - 1.8, s * 2.4, 4.6], [x + 1.8, s * 2.4, 4.6], [x - 1.8, s * 2.4, 4.1], [x + 1.8, s * 2.4, 4.1], [x, s * 6.6, 4], [x, s * 6.6, 3.5]], IRON); h.tube([x + 1.6, s * 5.4, 4.2], [x + 1.2, s * 4.8, 9], 0.6, 0.6, PAL.GUN, 7); h.tube([x + 1.45, s * 5.2, 5.6], [x + 1.25, s * 4.9, 8], 0.95, 0.95, STEEL, 8); } }
  h.tube([4, -4.8, 4.2], [-19, -4.8, 4.2], 0.55, 0.55, RUST, 7); h.tube([-19, -4.8, 4.2], [-24, -6, 4.6], 0.6, 0.6, BLACK, 7);
  h.box(-10.5, 0, 26, 13.2, 6, 5, DARK); // the tub between the rear wheels
  // ---- winch plate below the grille, shackles, tie-down rings ----
  h.bev(22.2, 0, 1.2, 10.8, 4.3, 2.7, STEEL, 0.2); h.box(22.82, 0, 0.12, 2, 4.9, 1.5, BLACK); h.box(22.86, 0, 0.1, 2.5, 6.45, 0.18, IRON); for (let k = 0; k < 6; k++) h.box(22.84, -4.8 + k * 1.92, 0.14, 0.34, 6.5, 0.34, DARK);
  for (const s of both) { h.box(23, s * 3.4, 0.7, 1.5, 5, 0.9, IRON); h.tube([23.2, s * 2.7, 5.5], [23.2, s * 4.1, 5.5], 0.24, 0.24, DARK, 6); h.hull([[23.1, s * 2.8, 5.4], [23.1, s * 3.1, 5.4], [23.5, s * 2.8, 4.3], [23.5, s * 3.1, 4.3], [23.7, s * 2.9, 5.2]], IRON); h.hull([[23.1, s * 3.7, 5.4], [23.1, s * 4, 5.4], [23.5, s * 3.7, 4.3], [23.5, s * 4, 4.3], [23.7, s * 3.9, 5.2]], IRON); h.tube([23.45, s * 2.8, 4.35], [23.45, s * 4, 4.35], 0.24, 0.24, IRON, 6); h.box(21.4, s * 4.2, 1.6, 1, 4.6, 2.4, DARK); }
  // ---- front: one plate with seven slots, round lamps in their wells, lettering on the frame ----
  h.hull(both.flatMap((s) => [[21, s * 8.4, 6.9], [21.4, s * 8.3, 7.2], [21.2, s * 8.2, 10.5], [20.6, s * 8.4, 10.9], [18, s * 6.2, 6.9], [18, s * 6.2, 10.9]]), BODY);
  const G = face(h, [21.45, -8.3, 7], [21.45, 8.3, 7], [21.2, -8.3, 10.6], [0, 0, 8]);
  G.plate(4.05, 12.55, 0.45, 3.25, -0.05, 0.16, BODY_L, 0.08); G.plate(3.7, 4.05, 0.2, 3.4, 0, 0.2, BODY_D); G.plate(12.55, 12.9, 0.2, 3.4, 0, 0.2, BODY_D); for (let k = 0; k < 7; k++) { const a = 5 + k * 1.1; G.poly([[a - 0.33, 0.95], [a - 0.18, 0.72], [a + 0.18, 0.72], [a + 0.33, 0.95], [a + 0.33, 2.75], [a + 0.18, 2.98], [a - 0.18, 2.98], [a - 0.33, 2.75]], 0.05, 0.22, BLACK); for (const b of [1.25, 1.85, 2.45]) G.plate(a - 0.3, a + 0.3, b - 0.05, b + 0.05, 0.2, 0.26, IRON); }
  { const w = wordLen('TIE-DOWN') * 0.075; for (const a of [1.6, 15]) { G.plate(a - 1.5, a + 1.5, -0.55, 0.12, -0.3, 0.1, BODY_L, 0.05); G.text('TIE-DOWN', a + w / 2, -0.4, 0.075, BLACK, -1, 0.1, 0.14); } }
  for (const s of both) {
    const c = 8.3 + s * 6.15; G.rod(c, 1.85, -0.1, c, 1.85, 0.22, 1.5, BODY_D, 16); G.rod(c, 1.85, 0.1, c, 1.85, 0.3, 1.28, IRON, 16); G.rod(c, 1.85, 0.2, c, 1.85, 0.36, 1.08, LAMP, 14, 0.95); G.rod(c - 0.4, 2.2, 0.3, c + 0.3, 2.35, 0.4, 0.16, '#fbf7e6', 5); for (const [i, j] of [[-1.35, -1.25], [1.35, -1.25], [-1.35, 1.25], [1.35, 1.25]]) G.plate(c + i - 0.14, c + i + 0.14, 1.85 + j - 0.14, 1.85 + j + 0.14, 0, 0.18, BOLT);
  }
  // ---- bonnet: sloped flanks, raised louvre panel with slots across, lifting rings, rubber latches ----
  h.hull(both.flatMap((s) => [[7.2, s * 8.3, 11.4], [7.2, s * 7.6, 13], [7.2, s * 5.2, 13.7], [20.4, s * 7, 10.8], [20.4, s * 5.2, 11.35], [21.1, s * 6.6, 10.4], [21.1, s * 7.4, 9.6], [7.2, s * 8.3, 9]]), BODY);
  const F = face(h, [20.4, -5.2, 11.35], [20.4, 5.2, 11.35], [7.2, -5.2, 13.7], [12, 0, 4]);
  F.plate(1.3, 9.1, 5.2, 11.2, 0, 0.4, BODY_L, 0.25); for (let k = 0; k < 8; k++) { F.plate(1.9, 8.5, 5.7 + k * 0.66, 6.02 + k * 0.66, 0.36, 0.46, BLACK); F.poly([[1.8, 6.02 + k * 0.66], [8.6, 6.02 + k * 0.66], [8.6, 6.24 + k * 0.66], [1.8, 6.24 + k * 0.66]], 0.36, 0.58, BODY_D); } F.bolts(1.6, 5.4, 1.6, 11, 6, BOLT, 0.24, 0.38, 0.12); F.bolts(8.8, 5.4, 8.8, 11, 6, BOLT, 0.24, 0.38, 0.12);
  F.plate(0.1, 10.3, 2.5, 2.62, 0, 0.06, SEAM); F.plate(5.14, 5.26, 2.6, 5.2, 0, 0.06, SEAM); F.plate(4.2, 6.2, 0.5, 0.9, 0, 0.35, DARK); F.plate(7.2, 9.4, 3, 4.6, 0, 0.08, sh.C); F.wear(rnd, [PANEL, DUST, BODY_D], 0.4, 10, 0.4, 5, 5, 0, 1.2); F.wear(rnd, [PANEL, BODY_D], 0.2, 10.2, 11.4, 13.2, 3, 0, 0.8);
  for (const a of [1.7, 8.7]) for (let k = 0; k < 6; k++) { const q = (k * Math.PI) / 6, w = ((k + 1) * Math.PI) / 6, P = (v) => [a + Math.cos(v) * 0.7, 12.3, 0.1 + Math.sin(v) * 0.95]; F.rod(...P(q), ...P(w), 0.2, IRON, 5); }
  for (const s of both) {
    const y = s * 9.7;
    // ---- fender: flat shelf over the wheel, lip, slope down to the door, indicator on its foot, side marker ----
    h.hull([[7.4, s * 6.4, 11.7], [7.4, y, 11.4], [20.4, s * 6.4, 10.9], [20.2, y, 10.3], [7.4, s * 6.4, 10.5], [7.4, y, 10.5], [20.6, s * 6.4, 9.9], [20.4, y, 9.75]], PANEL); h.hull([[20.2, s * 8, 10.4], [20.2, y, 10.3], [21.3, s * 8, 9.3], [21.3, s * 9, 9.1], [21.3, s * 8, 7.6], [21.3, s * 8.7, 7.7], [20.3, s * 8, 9.6], [20.3, y, 9.6]], BODY);
    h.hull([[12.4, s * 9.4, 10.6], [12.4, y + s * 0.12, 10.6], [20.4, s * 9.4, 9.9], [20.4, y + s * 0.12, 9.9], [12.4, s * 9.4, 10], [12.4, y + s * 0.12, 10], [20.4, s * 9.4, 9.35], [20.4, y + s * 0.12, 9.35]], BODY_D);
    h.hull([[6.9, s * 6.6, 5.6], [6.9, y, 5.6], [9.2, s * 6.6, 5.6], [9.2, y, 5.6], [12.4, s * 6.6, 10.6], [12.4, y, 10.6], [6.9, s * 6.6, 11.4], [6.9, y, 11.4]], BODY); { const Q = face(h, [6.9, y, 5.6], [9.2, y, 5.6], [6.9, y, 11.4], [0, 0, 8]); Q.bolts(0.5, 0.6, 0.5, 5.2, 5, BOLT, 0.26, 0, 0.12); Q.plate(0.9, 3, 3.3, 4.7, 0, 0.14, BODY_D); for (let k = 0; k < 3; k++) Q.plate(1.1, 2.8, 3.5 + k * 0.4, 3.68 + k * 0.4, 0.12, 0.18, BLACK); Q.wear(rnd, [DUST], 0.2, 2.4, 0.1, 1.2, 2, 0, 0.8); }
    h.disc(18.6, s * 7.9, 10.85, 0.35, 1, DARK, 10); h.tube([18.1, s * 7.9, 11.5], [19.1, s * 7.9, 11.5], 0.8, 0.85, BODY_D, 10); h.tube([19.1, s * 7.9, 11.5], [19.45, s * 7.9, 11.5], 0.68, 0.45, AMBER, 10); h.hull([[17.4, s * 7.2, 11], [17.4, s * 8.6, 11], [18.2, s * 7.2, 12.3], [18.2, s * 8.6, 12.3], [17.8, s * 7.2, 11], [17.8, s * 8.6, 11]], BODY_D);
    h.tube([18.6, y - s * 0.1, 9.9], [18.6, y + s * 0.35, 9.9], 0.42, 0.36, AMBER, 8); h.tube([15.2, s * 7.6, 11], [15.2, s * 7.6, 11.9], 0.5, 0.4, DARK, 7);
    h.box(11, s * 8.8, 0.5, 0.5, 10.9, 1.4, RUB); h.box(11, s * 8.6, 0.9, 0.9, 12, 0.35, IRON); h.box(11, s * 7.9, 0.5, 1.6, 12.1, 0.2, RUB); // rubber latch of the bonnet
    h.box(12, s * 8.1, 0.25, 3.2, 3.4, 2.8, RUB); h.box(XR - 5.9, s * 8.1, 0.25, 3.2, 2.6, 3.8, RUB); // mud flaps
  }
  // ---- cab: door section, windscreen, intake stack on the right ----
  h.hull(both.flatMap((s) => [[-2, s * 9.5, 5.6], [7.1, s * 9.5, 5.6], [-2, s * 9.6, 12.8], [7.1, s * 9.6, 12.8]]), BODY); h.hull(both.flatMap((s) => [[-2, s * 9.5, 12.8], [7.6, s * 9.4, 12.8], [-2, s * 8.6, 17.3], [6.1, s * 8.5, 17.3]]), BODY_D);
  { const W = face(h, [7.6, -9.1, 12.9], [7.6, 9.1, 12.9], [6.12, -9.1, 17.25], [0, 0, 14]);
    W.plate(0.3, 17.9, 0, 4.55, 0, 0.22, BODY, 0.1); for (const a of [1, 9.5]) { W.plate(a - 0.15, a + 7.85, 0.65, 4.05, 0.2, 0.28, RUB, 0.05); W.plate(a, a + 7.7, 0.8, 3.9, 0.26, 0.34, GLASS); W.poly([[a + 1, 0.9], [a + 2.1, 0.9], [a + 4, 3.8], [a + 3.1, 3.8]], 0.33, 0.37, GLASS_L); W.poly([[a + 2.6, 0.9], [a + 3, 0.9], [a + 4.9, 3.8], [a + 4.6, 3.8]], 0.33, 0.37, GLASS_L); W.rod(a + 5.2, 4.3, 0.5, a + 2.5, 1.7, 0.45, 0.1, BLACK, 4); W.rod(a + 3.6, 2.9, 0.44, a + 1.4, 0.8, 0.42, 0.13, BLACK, 4); W.rod(a + 5.2, 4.3, 0.1, a + 5.2, 4.3, 0.6, 0.28, IRON, 6); }
    W.bolts(0.8, 0.28, 17.4, 0.28, 12, BOLT, 0.26, 0.2, 0.12); W.bolts(9.1, 0.8, 9.1, 3.9, 5, BOLT, 0.26, 0.2, 0.12); }
  h.tube([8.6, 7.4, 12.6], [8.6, 7.4, 19], 0.8, 0.8, BODY_D, 12); h.disc(8.6, 7.4, 13.2, 0.35, 0.95, IRON, 12); h.disc(8.6, 7.4, 17.4, 0.35, 0.95, IRON, 12); h.disc(8.6, 7.4, 18.7, 0.7, 1.35, BODY, 12, 1.5); h.disc(8.6, 7.4, 19.4, 0.5, 1.5, BODY_L, 12, 1); h.box(7.5, 7.6, 1.6, 0.3, 15.3, 0.35, IRON);
  // ---- box body: straight walls, chamfered roof, its nose over the cab ----
  h.hull(both.flatMap((s) => [[-23.5, s * 9.6, 10.4], [-1.9, s * 9.6, 10.4], [-23.5, s * 9.6, 22.4], [-1.9, s * 9.6, 22.4], [-23.5, s * 8.8, 23.4], [-1.9, s * 8.8, 23.4]]), BODY);
  h.hull(both.flatMap((s) => [[5.7, s * 8.5, 17.4], [-2, s * 8.9, 17.4], [5.2, s * 8.4, 21.2], [2.6, s * 7.9, 23.3], [-2, s * 8.4, 23.3], [-2, s * 8.9, 21.8]]), PANEL); h.box(1.6, 0, 8.4, 17.6, 17.15, 0.3, DARK); // seal between cab and box
  { const N = face(h, [5.7, -8.5, 17.4], [5.7, 8.5, 17.4], [5.2, -8.4, 21.2], [0, 0, 20]); cross(N, 8.5, 1.9, 3.7, 3.3, 1.2, 0.42); N.plate(0.2, 16.8, 3.4, 3.55, 0, 0.12, BODY_D); N.bolts(0.7, 0.35, 5.6, 0.35, 6, BOLT, 0.26, 0, 0.12); N.bolts(11.4, 0.35, 16.3, 0.35, 6, BOLT, 0.26, 0, 0.12); N.wear(rnd, [BODY, BODY_D, DUST], 0.6, 6, 0.5, 3.2, 3, 0, 0.9); N.wear(rnd, [BODY, BODY_D, DUST], 11, 16.4, 0.5, 3.2, 3, 0, 0.9);
    const C = face(h, [5.2, -8.2, 21.2], [5.2, 8.2, 21.2], [2.6, -7.9, 23.3], [0, 0, 18]); C.bolts(0.6, 0.4, 15.8, 0.4, 14, BOLT, 0.26, 0, 0.12); C.plate(5.4, 11, 0.9, 2.7, 0, 0.14, BODY_D, 0.05); for (const a of [3, 13.4]) C.rod(a, 1.6, 0, a, 1.6, 0.45, 0.45, AMBER, 7); } // clearance lights
  for (const s of both) {
    const y = s * 9.6, L = (a) => a; // side wall: a runs from the stern (-23.5) to the front
    const B = face(h, [-23.5, y, 10.4], [-1.9, y, 10.4], [-23.5, y, 22.4], [-12, 0, 16]);
    B.plate(0, 21.6, -0.1, 0.5, 0, 0.35, BODY_D); B.plate(0, 21.6, 11.4, 11.8, 0, 0.22, BODY_D); for (const a of [5.2, 15.6]) B.plate(a - 0.08, a + 0.08, 0.5, 11.4, 0, 0.07, SEAM); B.bolts(0.6, 0.95, 21, 0.95, 18, BOLT, 0.28, 0, 0.13); B.bolts(0.6, 11.1, 21, 11.1, 18, BOLT, 0.28, 0, 0.13); for (const a of [4.8, 5.6, 15.2, 16]) B.bolts(a, 2, a, 10, 7, BOLT, 0.26, 0, 0.12);
    B.wear(rnd, [PANEL, BODY_D, BODY_L], 0.3, 5, 1.2, 10.8, 5, 0, 1.4); B.wear(rnd, [PANEL, BODY_D, BODY_L], 15.9, 21.3, 1.2, 6.2, 3, 0, 1.3); B.wear(rnd, [DUST], 0.3, 21, 0.5, 1.6, 6, 0, 1); cross(B, 10.4, 6.2, 7, 8.4, 2.75, 0.92);
    if (s > 0) { B.plate(16.6, 21, 6.6, 10.4, 0, 0.5, BODY_L, 0.15); for (let k = 0; k < 6; k++) B.plate(17, 20.6, 7 + k * 0.52, 7.24 + k * 0.52, 0.48, 0.56, BLACK); } // air conditioning
    else { B.plate(16.9, 20.7, 7, 10.2, 0, 0.12, RUB, 0.05); B.plate(17.1, 20.5, 7.2, 10, 0.1, 0.2, GLASS); B.poly([[17.6, 7.3], [18.2, 7.3], [19.4, 9.9], [18.8, 9.9]], 0.19, 0.23, GLASS_L); } // window
    B.plate(17.2, 18.8, 3.6, 5.2, 0, 0.08, sh.C); B.plate(1, 1.9, 8.8, 9.7, 0, 0.16, AMBER); for (const a of [2.2, 13, 19.4]) { B.rod(a - 0.7, 11.95, 0.5, a + 0.7, 11.95, 0.5, 0.14, IRON, 4); B.rod(a - 0.7, 11.95, 0, a - 0.7, 11.95, 0.5, 0.14, IRON, 4); B.rod(a + 0.7, 11.95, 0, a + 0.7, 11.95, 0.5, 0.14, IRON, 4); } // lashing eyes
    // lower body with the wheel opening, sill, locker, step
    h.hull([[-7.4, s * 6.6, 5.6], [-7.4, y, 5.6], [-1.9, s * 6.6, 5.6], [-1.9, y, 5.6], [-9, s * 6.6, 10.5], [-9, y, 10.5], [-1.9, s * 6.6, 10.5], [-1.9, y, 10.5]], PANEL); h.hull([[-18.8, s * 6.6, 6.6], [-18.8, y, 6.6], [-23.4, s * 6.6, 7], [-23.4, y, 7], [-17.4, s * 6.6, 10.5], [-17.4, y, 10.5], [-23.4, s * 6.6, 10.5], [-23.4, y, 10.5]], PANEL);
    h.hull([[-17.6, s * 9.3, 10.6], [-17.6, y + s * 0.3, 10.6], [-8.8, s * 9.3, 10.6], [-8.8, y + s * 0.3, 10.6], [-17.6, s * 9.3, 9.9], [-17.6, y + s * 0.3, 9.9], [-8.8, s * 9.3, 9.9], [-8.8, y + s * 0.3, 9.9]], BODY_D);
    { const K = face(h, [-7.2, y, 5.6], [-1.9, y, 5.6], [-7.2, y, 10.4], [-4, 0, 8]); K.plate(0.9, 4.9, 0.8, 4.2, 0, 0.18, BODY, 0.08); K.plate(2.5, 3.3, 2.3, 2.7, 0.16, 0.34, DARK); K.bolts(1.2, 1, 4.6, 1, 4, BOLT, 0.24, 0.17, 0.1); K.wear(rnd, [DUST], 0.1, 5.2, 0, 1.2, 3, 0, 0.9); const R = face(h, [-23.4, y, 7], [-18.8, y, 6.6], [-23.4, y, 10.4], [-20, 0, 8]); R.plate(1.2, 3.8, 0.9, 2.7, 0, 0.16, BODY_D, 0.05); R.rod(2.5, 1.8, 0.1, 2.5, 1.8, 0.3, 0.55, IRON, 8); R.wear(rnd, [DUST], 0.1, 4.4, 0.2, 1.2, 2, 0, 0.8); }
    h.tube([-7, s * 9.9, 4.9], [6.6, s * 9.9, 4.9], 0.4, 0.4, DARK, 6); for (const x of [-6, -0.4, 5.6]) h.box(x, s * 9.2, 0.7, 1.4, 4.7, 1, DARK);
    // ---- door with the pressed X, window in its rubber, handle, hinges, big mirror ----
    const D = face(h, [-1.7, s * 9.55, 5.8], [6.9, s * 9.55, 5.8], [-1.7, s * 9.6, 12.7], [2, 0, 9]);
    D.plate(0, 8.6, 0, 6.9, 0, 0.14, BODY_L, 0.06); D.plate(0.5, 8.1, 0.4, 6.4, 0.12, 0.2, BODY); for (const [b0, b1] of [[0.6, 6.2], [6.2, 0.6]]) D.poly([[0.7, b0 - 0.3], [1.1, b0 - 0.3], [7.9, b1 - 0.3], [7.9, b1 + 0.3], [7.5, b1 + 0.3], [0.7, b0 + 0.3]], 0.18, 0.36, BODY_L);
    D.plate(0.7, 2.1, 5.2, 5.7, 0.18, 0.4, DARK); D.rod(1.2, 4.6, 0.18, 1.2, 4.6, 0.36, 0.24, IRON, 6); for (const b of [1, 5.2]) D.plate(8.3, 9, b, b + 0.9, 0.1, 0.42, IRON); D.plate(3.5, 5.1, 0.7, 2.3, 0.34, 0.42, sh.C); D.wear(rnd, [DUST], 0.6, 8, 0.1, 1, 4, 0.19, 0.9); D.plate(-0.16, 0, 0, 6.9, 0, 0.12, SEAM);
    const V = face(h, [-1.7, s * 9.5, 12.8], [6.9, s * 9.42, 12.8], [-1.7, s * 8.6, 17.2], [2, 0, 14]); V.poly([[0.2, 0.2], [8.5, 0.2], [7.2, 4.3], [0.2, 4.3]], 0, 0.16, BODY); V.poly([[0.8, 0.7], [7.7, 0.7], [6.7, 3.8], [0.8, 3.8]], 0.14, 0.22, RUB); V.poly([[1, 0.9], [7.4, 0.9], [6.5, 3.6], [1, 3.6]], 0.2, 0.27, GLASS); V.plate(4.5, 4.75, 0.8, 3.7, 0.25, 0.33, RUB); V.poly([[1.6, 1], [2.3, 1], [3.6, 3.5], [3, 3.5]], 0.26, 0.31, GLASS_L);
    h.tube([6.6, s * 9.5, 13.2], [7.3, s * 11.1, 13.6], 0.17, 0.17, BLACK, 5); h.tube([6.4, s * 9.2, 16.4], [7.3, s * 11.1, 16.4], 0.17, 0.17, BLACK, 5); h.bev(7.4, s * 11.2, 0.8, 1.7, 12.9, 3.8, DARK, 0.25); h.box(6.96, s * 11.2, 0.1, 1.35, 13.2, 3.2, GLASS_L);
  }
  // ---- roof: white panel with the cross for everybody above, vents, rolled stretchers, camouflage net, antennas ----
  const T = face(h, [-23.3, -8.7, 23.4], [2.2, -8.7, 23.3], [-23.3, 8.7, 23.4], [-10, 0, 10]);
  T.wear(rnd, [PANEL, BODY_L, BODY_D, DUST], 0.4, 25, 0.4, 17, 12, 0, 1.7); for (const a of [4.9, 15.7, 21.4]) T.plate(a - 0.08, a + 0.08, 0.1, 17.3, 0, 0.1, SEAM); T.bolts(0.6, 0.5, 24.6, 0.5, 18, BOLT, 0.28, 0, 0.14); T.bolts(0.6, 16.9, 24.6, 16.9, 18, BOLT, 0.28, 0, 0.14); cross(T, 10.3, 8.7, 9, 9, 3.6, 1.2, 0.05);
  T.plate(17, 18.8, 11.4, 13.2, 0, 0.09, sh.C); T.plate(1.5, 4.1, 3.2, 5.8, 0, 0.5, BODY_L, 0.2); T.rod(2.8, 4.5, 0.4, 2.8, 4.5, 0.9, 0.9, BODY_D, 10, 0.7); T.rod(18.4, 5, 0, 18.4, 5, 0.6, 1.1, DARK, 12); T.rod(18.4, 5, 0.6, 18.4, 5, 0.85, 1.35, BODY_L, 12, 1);
  for (const [b, c] of [[14.9, 0.55], [16.1, 0.55]]) { T.rod(5.4, b, c, 15.2, b, c, 0.5, b > 15.5 ? PAL.CANVAS : sand('#7d7a5c', 0.2), 8); T.rod(4.7, b, c + 0.35, 15.9, b, c + 0.35, 0.16, PAL.WOOD, 5); } for (const a of [6.6, 10.3, 14]) T.plate(a, a + 0.35, 14.2, 16.8, 0, 1.15, DARK, 0.15); // stretchers, strapped down
  T.rod(20.2, 2.2, 0.75, 20.2, 14.6, 0.75, 0.8, sand('#5b6146', 0.2), 9); for (const b of [4, 8.4, 12.6]) T.rod(20.2, b, 0.75, 20.2, b + 0.35, 0.75, 0.9, DARK, 9);
  for (const [b, z] of [[0.9, 34], [16.5, 31]]) { T.rod(0.9, b, 0, 0.9, b, 0.7, 0.5, DARK, 7); h.tube([-22.4, b - 8.7, 24], [-22.8, b - 8.7, z], 0.13, 0.06, BLACK, 4); }
  // ---- stern: two doors with windows and crosses, bar locks, lamps, step, jerrycans, tow hook ----
  const R = face(h, [-23.5, -9.6, 10.4], [-23.5, 9.6, 10.4], [-23.5, -9.6, 22.4], [0, 0, 16]);
  R.plate(0.2, 19, 0.2, 11.8, 0, 0.1, BODY_D); for (const s of both) {
    const m = 9.6 + s * 4.4, P = (u, v, b0, b1, c0, c1, col, cut) => R.plate(Math.min(m + s * u, m + s * v), Math.max(m + s * u, m + s * v), b0, b1, c0, c1, col, cut);
    P(-4.2, 4, 0.6, 11.3, 0.08, 0.3, s > 0 ? BODY : PANEL, 0.1); cross(R, m, 3.9, 4, 4, 1.45, 0.48, 0.28); P(-2.2, 2.2, 7.2, 10.4, 0.28, 0.36, RUB, 0.05); P(-2, 2, 7.4, 10.2, 0.34, 0.42, GLASS); for (const b of [1.2, 5.6, 10]) P(3.6, 4.6, b, b + 0.8, 0.2, 0.55, IRON); R.rod(m - s * 3.7, 1, 0.5, m - s * 3.7, 10.8, 0.5, 0.15, IRON, 5); for (const b of [2, 9.6]) P(-4.1, -3.3, b, b + 0.4, 0.28, 0.62, DARK); P(-3.6, -1.9, 6, 6.35, 0.4, 0.66, DARK);
    h.box(-23.6, s * 8.4, 0.5, 1.4, 7.2, 2.6, BODY_D); h.tube([-23.7, s * 8.4, 9.1], [-24, s * 8.4, 9.1], 0.5, 0.5, TAIL, 8); h.tube([-23.7, s * 8.4, 7.9], [-24, s * 8.4, 7.9], 0.5, 0.5, AMBER, 8); h.box(-23.5, s * 5.2, 1, 1, 5.2, 1.3, STEEL); h.tube([-24, s * 4.7, 5.6], [-24, s * 5.7, 5.6], 0.24, 0.24, IRON, 5);
  }
  h.box(-23, 0, 1.4, 14.2, 6.2, 1.6, STEEL); for (const y of [-5.6, -2.8, 0, 2.8, 5.6]) h.box(-23.76, y, 0.12, 1.6, 6.7, 0.5, DARK); h.tube([-23.4, 0, 5.4], [-24.4, 0, 5.4], 0.5, 0.5, IRON, 7); // step plate, coupling
  h.box(-23.85, 0, 0.7, 7.6, 8.2, 0.3, IRON); for (const y of [-3.6, 3.6]) h.box(-23.85, y, 0.6, 0.3, 7.6, 2.4, IRON); h.box(-23.9, 0, 0.3, 7.4, 9.4, 0.3, IRON); // folded ladder
  for (const y of [-6.2]) { h.bev(-24, y, 1.3, 2.5, 7.8, 3.2, PAL.OLIVE_D, 0.25); h.box(-24, y, 1.45, 0.35, 7.7, 3.4, DARK); h.box(-24, y, 0.5, 1.1, 11, 0.3, DARK); }
}

const drawWheel = (p) => {
  const ax = (a, b, r, col, n = 14, r1 = r) => p.tube([0, a, 0], [0, b, 0], r, r1, col, n);
  tyre(p, WR, 1.4, RUB, RUB_L, 20);
  for (const s of both) {
    ax(s * 1.3, s * 1.7, 2.75, BODY_D, 16); ax(s * 1.68, s * 1.76, 2.35, BLACK); ax(s * 1.6, s * 1.86, 2, BODY, 14, 1.8); ax(s * 1.8, s * 2.3, 1, IRON, 8, 0.8); ax(s * 2.25, s * 2.4, 0.4, DARK, 6);
    for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; p.tube([Math.cos(a) * 2.5, s * 1.65, Math.sin(a) * 2.5], [Math.cos(a) * 2.5, s * 1.84, Math.sin(a) * 2.5], 0.16, 0.16, IRON, 5); p.tube([Math.cos(a + 0.39) * 1.4, s * 1.8, Math.sin(a + 0.39) * 1.4], [Math.cos(a + 0.39) * 1.4, s * 2, Math.sin(a + 0.39) * 1.4], 0.17, 0.17, STEEL, 5); }
  }
};

/** Builds the ambulance into group g. */
export function buildMedic({ g, mat, S, sh }) {
  solid(g, mat, S, 0, 'med-body', sh, (h) => drawBody(h, sh));
  const rear = wheelSet(g, mat, S, both.map((s) => ({ x: XR, y: s * WY, z: WR, r: WR })), drawWheel, 0, 'med-wheel');
  const front = both.map((s) => { const at = [XF, s * WY, WR], pv = pivotGroup(g, at, at, S); return { G: pv.G, set: wheelSet(pv.I, mat, S, [{ x: XF, y: s * WY, z: WR, r: WR }], drawWheel, 0, 'med-wheel') }; });
  /** Per frame (after poseUnit): the wheels follow the distance travelled and bounce a little. */
  const pose = (u = {}, t = 0, m = {}) => {
    if (PERF.on) return;
    const dist = m.dist || 0, mv = Math.min(1, (m.mv || 0) / 8), lift = (i) => mv * 0.22 * (0.5 + 0.5 * Math.sin(dist * 0.11 + i * 2.3));
    rear.roll(dist, lift); front.forEach((f, i) => f.set.roll(dist, () => lift(i + 2)));
  };
  return { wheels: [], steer: front.map((f) => f.G), crew: [], pose };
}
