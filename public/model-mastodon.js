// model-mastodon.js - the heavy tank "Mastodon" (Tier IV, Terra Firma), rebuilt 22.12.2026 for Bene: a casemate tank without a turret. Two forged tusks in front
// of a pike nose, thick bricks of extra armour on sloped walls, heavy skirts over broad tracks, a gun with recoil cylinders and a three-chamber muzzle
// brake, two upright exhausts, a log and chains at the stern. The gun swings only a little (MAS in sim.js), beyond that the hull turns.
// Same size as before (112 x 65 on the field, BODY in sim.js). Units are field units times SIZE: x forward, y sideways, z height.
// Interface as in model-kampfpanzer.js: { tg, bg, ec, es, pose, piv, ej }.
import { PERF } from './perf.js';
import { heavyMG } from './model-weapons.js';
import * as THREE from 'three';
import { solid, wheelSet, trackSet, ROLL, sand, PAL } from './model-parts.js';
import { both, dice, face, chain } from './model-detail.js';
import * as K from './model-kit.js';
import { commander, poseCommander } from './model-tank.js';

const SIZE = 0.72; // of the field units the model is drawn in
const D = 17; // height of the deck and the fenders
const ARM = '#c6ba98', ARM_L = '#d5caaa', ARM_D = '#a99e7e', // light cream (Bene 01.01.2027), no sand() mixed in: the only cream vehicle of Terra Magnum
   TUB = '#26241f', BRICK = '#d0c5a4', BRICK_D = '#b9ae8c', BRICK_N = '#c4b48e';
const DARK = '#2a2b28', BLACK = '#141516', SOOT = '#1c1a18', BOLT = sand('#33342a', 0.2), TRACK = '#383029', CLEAT = '#5a4d3f', EDGE = '#8b8570', IRON = '#5d5a52', TIP = '#a9a698', RUST = '#64452f', RUST_D = '#4a3324', RUB = '#1c1d1e';
const SLATE = '#3b4745', UMBER = '#2d3330'; // her own paint (Bene 01.01.2027): hard-edged bands of stone, slate and charcoal (a brown reads as wood in the skin shader) that run slanting over skirts, wall and bow, no other Terra Magnum vehicle wears them
const CAM = [BRICK, BRICK_D, BRICK, SLATE], cam = (n) => CAM[((Math.round(n) % 4) + 4) % 4];
const GLASS = '#1d3a46', LAMP = '#f3e6b4', BONE = '#cfc7ab', RED = '#8a2a22', AMBER = '#c9772b';

export function buildMastodon({ g, mat, S, sh }) {
  const S0 = S; S *= SIZE;
  const ZR = 29.4, CX = -2.6, CY = -8.4; // height of the roof, place of the cupola
  const SX = 36.5, IX = -39, CZ = 9.4, WX = [-27.5, -18.5, -9.5, -0.5, 8.5, 17.5, 26.5]; // sprocket, idler, their height, road wheels
  solid(g, mat, S, 0, 'mas-hull', sh, (h) => {
  const rnd = dice(5150), wearA = [ARM_L, ARM_D, '#b2a27c'];

  // ---- lower hull and the pike nose: two plates that meet in a ridge ----
  h.hull([[-41, -14.6, 3], [-41, 14.6, 3], [33, -14.6, 2.6], [33, 14.6, 2.6], [-44.6, -14.6, 9.6], [-44.6, 14.6, 9.6], [39, -14.6, 9.6], [39, 14.6, 9.6]], TUB);
  h.box(-5, 0, 77, 31, 9.4, D - 9.4, ARM_D);
  h.hull([[30, -15.6, 3.4], [30, 15.6, 3.4], [30, -15.6, D], [30, 15.6, D], [36.4, -15.6, D], [36.4, 15.6, D], [39.6, -15.6, 10.4], [39.6, 15.6, 10.4], [37, -15.6, 5], [37, 15.6, 5], [45.4, 0, 9.8], [44.6, 0, 11.4], [38.4, 0, 18.2], [41, 0, 3.6]], ARM);
  for (const s of both) {
    const F = face(h, [45, s * 0.6, 10.9], [39.6, s * 15.6, 10.4], [38.4, s * 0.6, 18.1], [20, 0, 10]); // the upper glacis, one half
    for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) { // bricks, one replaced, one lost
      const a = 0.5 + i * 3.75, b = 0.5 + k * 4.05, lost = s > 0 && i === 3 && k === 1;
      if (lost) { F.plate(a + 0.3, a + 3.2, b + 0.3, b + 3.4, 0, 0.12, SOOT); for (const q of [0.6, 2.9]) F.bolts(a + q, b + 0.7, a + q, b + 3, 2, IRON, 0.5, 0.1, 0.5); continue; }
      F.plate(a, a + 3.5, b, b + 3.8, 0.1, 1.7, cam(i + k + 1), 0.35); F.bolts(a + 0.8, b + 0.8, a + 2.7, b + 3, 2, BOLT, 0.45, 1.68, 0.22);
    }
    const L = face(h, [45, s * 0.6, 9.6], [39.4, s * 15.4, 9.6], [41, s * 0.6, 4], [20, 0, 10]); // the lower one: thick plate, spare links bolted to it
    L.plate(0.4, 15, 0.4, 5.6, 0, 0.7, ARM_L, 0.4); L.bolts(1.2, 1.1, 14, 1.1, 7, BOLT, 0.55, 0.68); L.bolts(1.2, 4.9, 14, 4.9, 7, BOLT, 0.55, 0.68);
    // the mine plough (Bene 01.01.2027, instead of the tusks): a slanted mouldboard before each track that throws the earth outwards, raked tines under it, push arm and lift cylinder from the welded foot
    h.hull([[36, s * 7.2, 3.4], [36, s * 13, 3.4], [41.4, s * 8, 4], [41.4, s * 12.4, 4], [36.6, s * 7.4, 8.8], [36.6, s * 12.8, 8.8], [41.8, s * 8.2, 7.8], [41.8, s * 12.2, 7.8]], IRON);
    { const E = [[48.6, 15.2], [45, 27.4]], on = (t) => [E[0][0] + (E[1][0] - E[0][0]) * t, s * (E[0][1] + (E[1][1] - E[0][1]) * t)];
      h.hull(E.flatMap(([x, y]) => [[x, s * y, 1.5], [x + 1.0, s * y, 4.3], [x + 0.5, s * y, 7.8], [x - 0.9, s * y, 1.7], [x - 0.7, s * y, 7.5]]), ARM_D);
      h.hull(E.flatMap(([x, y]) => [[x + 0.5, s * y, 7.6], [x + 1.5, s * y, 8.3], [x - 0.7, s * y, 7.9]]), IRON); // the lip that turns the earth over
      for (let i = 0; i < 6; i++) { const [x, y] = on(0.06 + i * 0.176); h.hull([[x - 0.5, y - 0.42, 2.3], [x - 0.5, y + 0.42, 2.3], [x + 0.9, y - 0.42, 2.3], [x + 0.9, y + 0.42, 2.3], [x + 2.1, y, 0.2], [x + 0.2, y - 0.28, 0.5], [x + 0.2, y + 0.28, 0.5]], i % 2 ? EDGE : IRON); } // tines, worn bright
      for (const t of [0.25, 0.75]) { const [x, y] = on(t); h.hull([[x - 0.8, y - 0.35, 1.8], [x - 0.8, y + 0.35, 1.8], [x - 0.8, y - 0.35, 7.3], [x - 0.8, y + 0.35, 7.3], [x - 1.7, y - 0.35, 3], [x - 1.7, y + 0.35, 3], [x - 1.7, y - 0.35, 6], [x - 1.7, y + 0.35, 6]], IRON); } // ribs at the back
      const [mx, my] = on(0.3);
      h.tube([41, s * 11.4, 5.2], [mx - 1.4, my, 4.2], 0.95, 0.85, IRON, 6); h.tube([40.6, s * 11.4, 5.2], [41.6, s * 11.4, 5.2], 1.3, 1.3, DARK, 8); // push arm on its pin
      h.tube([40.4, s * 10.6, 8.4], [43.6, s * 14.6, 7.4], 0.72, 0.72, ARM_D, 8); h.tube([43.6, s * 14.6, 7.4], [mx - 1.3, my, 6.5], 0.4, 0.4, TIP, 6); // lift cylinder, its rod polished
      const [ox, oy] = on(0.93); h.hull([[ox - 1, oy - 0.8, 0.15], [ox - 1, oy + 0.8, 0.15], [ox - 6.5, oy - 0.8, 0.15], [ox - 6.5, oy + 0.8, 0.15], [ox - 1.4, oy - 0.8, 1], [ox - 1.4, oy + 0.8, 1], [ox - 5.6, oy - 0.8, 1], [ox - 5.6, oy + 0.8, 1]], IRON); h.tube([ox - 3.6, oy, 1], [ox - 1.2, oy, 5], 0.4, 0.4, IRON, 5); } // the skid that keeps the depth
    // tow shackle, lamp behind bars, horn
    h.tube([42.4, s * 4.6, 5.6], [44, s * 4.6, 5.6], 0.9, 0.9, IRON, 8); h.tube([43.8, s * 4, 6.6], [43.8, s * 5.2, 6.6], 0.45, 0.45, IRON, 6); h.tube([43.8, s * 4, 4.6], [43.8, s * 5.2, 4.6], 0.45, 0.45, IRON, 6);
    h.bev(35.6, s * 12.6, 3.6, 5.2, D + 0.2, 3.2, ARM_D, 0.5); for (const y of [11.4, 13.9]) { h.tube([37.2, s * y, D + 1.9], [37.8, s * y, D + 1.9], 1.05, 1.05, DARK, 10); h.tube([37.8, s * y, D + 1.9], [37.95, s * y, D + 1.9], 0.85, 0.85, y < 12 ? LAMP : AMBER, 10); } for (const y of [10.2, 12.6, 15]) h.tube([37.2, s * y, D + 0.4], [38.6, s * y, D + 1.9], 0.2, 0.2, DARK, 4); h.tube([38.6, s * 10.2, D + 1.9], [38.6, s * 15, D + 1.9], 0.2, 0.2, DARK, 4);
  }
  h.hull([[45.9, -0.6, 9.8], [45.9, 0.6, 9.8], [45, -0.6, 11.5], [45, 0.6, 11.5], [38.6, -0.6, 18.3], [38.6, 0.6, 18.3], [38, 0, 17]], EDGE); // the ridge, worn
  chain(h, [[48.2, -15, 3.4], [48.9, -8, 1.7], [49, -2.2, 1.2], [49, 2.2, 1.2], [48.9, 8, 1.7], [48.2, 15, 3.4]], 0.4, IRON); h.tube([49, -2.2, 1.2], [49, 2.2, 1.2], 0.75, 0.75, RUST, 8); for (const y of [-2.2, 2.2]) h.tube([49, y - 0.3, 1.2], [49, y + 0.3, 1.2], 1.05, 1.05, IRON, 8); // the chain between the ploughs drags a roller: it sets off tilt-rod mines
  h.box(33.6, 0, 6.2, 30.6, D, 0.5, ARM_D); h.bev(34.4, 0, 1.6, 9, D + 0.4, 1.9, IRON, 0.3); for (const s of both) h.hull([[33.6, s * 2.2, D + 0.4], [35.2, s * 2.2, D + 0.4], [34, s * 1, D + 2.6], [34.8, s * 1, D + 2.6], [33.6, s * 3.2, D + 0.4], [35.2, s * 3.2, D + 0.4]], IRON); // the rest the gun lies on when the tank is carried

  // ---- fenders and the heavy skirts ----
  for (const s of both) {
    h.box(-3, s * 21, 79, 12, D - 0.7, 0.7, ARM);
    h.hull([[36.4, s * 15.4, D], [36.4, s * 27.2, D], [36.4, s * 15.4, D - 0.8], [36.4, s * 27.2, D - 0.8], [43.6, s * 15.4, 14], [43.6, s * 27.2, 14], [43.4, s * 15.4, 13.2], [43.4, s * 27.2, 13.2]], ARM_L);
    h.hull([[43.6, s * 15.6, 14], [43.6, s * 27, 14], [43.2, s * 15.6, 13.4], [43.2, s * 27, 13.4], [44.6, s * 16, 10.4], [44.6, s * 26.6, 10.4], [44.2, s * 16, 10.4], [44.2, s * 26.6, 10.4]], RUB); // rubber flap
    for (const y of [17.4, 20.4, 23.4, 26]) h.hull([[36.8, s * y, D + 0.35], [36.8, s * (y + 0.5), D + 0.35], [43.4, s * y, 14.5], [43.4, s * (y + 0.5), 14.5], [36.8, s * y, D - 0.2], [43.4, s * y, 14]], ARM_D);
    h.hull([[-42.4, s * 15.4, D], [-42.4, s * 27.2, D], [-42.4, s * 15.4, D - 0.8], [-42.4, s * 27.2, D - 0.8], [-46, s * 15.4, 13.4], [-46, s * 27.2, 13.4], [-45.4, s * 15.4, 13.2], [-45.4, s * 27.2, 13.2]], ARM_L); h.box(-46, s * 21, 0.6, 11, 9.4, 4.2, RUB);
    // six plates, the first with a cut corner; the fifth on the right is lost, one has been hit
    for (let i = 0; i < 6; i++) {
      const w = 12.3, x1 = 37.6 - i * 12.9, x0 = x1 - w, zb = i === 0 ? 7.4 : i === 5 ? 9.2 : 8, lost = s > 0 && i === 4;
      if (lost) { for (const x of [x0 + 2, x1 - 2]) { h.box(x, s * 26.4, 1.2, 1.4, 12.4, 4.6, IRON); h.tube([x, s * 26.8, 13.6], [x, s * 27.4, 13.6], 0.5, 0.5, DARK, 6); } continue; }
      const F = face(h, [x0, s * 26.1, zb], [x1, s * 26.1, zb], [x0, s * 26.1, D], [x0, 0, 10]), H = F.h, cut = i === 0 ? 3.4 : 0, col = i % 2 ? ARM : ARM_L, tone = cam(i);
      F.poly([[0, 0], [w - cut, 0], [w, cut], [w, H - 0.2], [0, H - 0.2]], 0, 0.8, col);
      F.poly([[0.7, 1.4], [w - cut - 0.4, 1.4], [w - 0.7, cut + 1.1], [w - 0.7, H - 2.5], [0.7, H - 2.5]], 0.7, 1.35, tone); // the thick plate on it
      F.plate(0.2, w - cut - 0.2, 0, 0.5, 0.75, 0.95, EDGE); // bare lower edge
      F.bolts(1.5, 2.2, w - cut - 1.4, 2.2, 5, BOLT, 0.6, 1.3, 0.3); F.bolts(1.5, H - 3.2, w - 1.5, H - 3.2, 5, BOLT, 0.6, 1.3, 0.3);
      F.plate(0.6, w - 0.6, H - 1.7, H - 0.9, 0.75, 1.0, sh.C); // the colour of the side runs along the top
      for (const a of [2.4, w - 3.4]) { F.plate(a, a + 1.1, H - 1.2, H + 0.4, 0.8, 1.2, IRON); } // hangers
      if (s < 0 && i === 1) { F.poly([[4.2, 3.4], [6.4, 2.8], [7.9, 4], [7.2, 5.8], [5, 5.9]], 1.3, 1.45, SOOT); F.poly([[5, 3.8], [6.5, 3.6], [7, 4.6], [6.2, 5.2], [5.1, 5]], 1.4, 1.5, BLACK); for (const [a, b, c, d] of [[4.4, 3.2, 3.4, 2.4], [7.6, 5.4, 8.8, 6], [7.7, 3.6, 8.7, 2.7]]) F.rod(a, b, 1.4, c, d, 1.4, 0.18, EDGE, 4); } // a hit that did not go through
      if (s > 0 && i === 2) { F.plate(3.2, 8.4, 2.9, 6.1, 1.3, 1.55, RUST); F.bolts(3.8, 3.4, 7.8, 3.4, 4, BOLT, 0.4, 1.5); F.bolts(3.8, 5.6, 7.8, 5.6, 4, BOLT, 0.4, 1.5); } // riveted patch
      F.wear(rnd, [ARM_L, ARM_D, RUST_D], 0.8, w - cut - 0.8, 2.6, H - 3.6, 3, 1.34, 1.7);
    }
    for (let x = -36; x <= 30; x += 11) h.box(x, s * 25.4, 1.6, 2, D, 0.5, DARK);
  }

  // ---- running gear that stands still: the belt, the swing arms ----
  for (const s of both) for (const x of WX) { h.tube([x + 4.6, s * 14.6, 9.4], [x, s * 15.8, 5.8], 1.1, 0.9, IRON, 6); h.tube([x + 4.6, s * 14, 9.4], [x + 4.6, s * 15.8, 9.4], 1.7, 1.7, DARK, 8); h.box(x - 1.6, s * 15, 1.8, 1.6, 9.6, 2.4, DARK); }

  // ---- the casemate ----
  h.hull([[-13, -23.8, D], [-13, 23.8, D], [-10.6, -18.9, ZR], [-10.6, 18.9, ZR], [21.6, -23.8, D], [21.6, 23.8, D], [17.6, -18.9, ZR], [17.6, 18.9, ZR], [31.8, -12.6, D], [31.8, 12.6, D], [24.4, -11, ZR], [24.4, 11, ZR]], ARM);
  for (const s of both) {
    const F = face(h, [-13, s * 23.8, D], [21.6, s * 23.8, D], [-10.6, s * 18.9, ZR], [0, 0, 20]);
    F.plate(1.6, 33.6, 0.5, 6.1, 0, 1.3, ARM_L, 0.3); F.bolts(2.6, 1.1, 32.6, 1.1, 14, BOLT, 0.5, 1.28); F.bolts(2.6, 5.5, 32.6, 5.5, 14, BOLT, 0.5, 1.28); // long plate with her name
    F.script('MASTODON', s > 0 ? 5.1 : 29.9, 1.85, 0.75, UMBER, s, 1.28, 0.07); // dark on the cream
    for (let i = 0; i < 7; i++) { // a row of bricks over it
      const a = 2.1 + i * 4.42, lost = s < 0 && i === 5;
      if (lost) { F.plate(a + 0.2, a + 4, 6.9, 11.9, 0, 0.1, SOOT); F.bolts(a + 0.8, 7.6, a + 0.8, 11.2, 2, IRON, 0.6, 0.08, 0.7); F.bolts(a + 3.4, 7.6, a + 3.4, 11.2, 2, IRON, 0.6, 0.08, 0.7); continue; }
      F.plate(a, a + 4.2, 6.7, 12, 0.1, 2, cam(i + 1), 0.4); F.bolts(a + 0.9, 7.6, a + 0.9, 11.1, 2, BOLT, 0.5, 1.98); F.bolts(a + 3.3, 7.6, a + 3.3, 11.1, 2, BOLT, 0.5, 1.98);
      if (i === 1) F.plate(a + 0.6, a + 3.6, 8.6, 10.2, 1.98, 2.06, sh.C);
      if (i === 3) for (let k = 0; k < 5; k++) F.plate(a + 0.9 + k * 0.5, a + 1.15 + k * 0.5, 8.4, 10.4, 1.98, 2.06, BONE); // five kills
    }
    F.wear(rnd, wearA, 1.8, 33.4, 0.7, 5.9, 7, 1.27, 2);
    // the chamfer: thick plate, four smoke dischargers on a bar
    const C = face(h, [21.6, s * 23.8, D], [31.8, s * 12.6, D], [17.6, s * 18.9, ZR], [0, 0, 20]);
    C.poly([[0.9, 0.6], [14.2, 0.6], [11.4, 7.2], [1.6, 7.2]], 0, 1.7, SLATE); C.bolts(1.9, 1.4, 13, 1.4, 6, BOLT, 0.55, 1.68); C.bolts(2.3, 6.4, 11, 6.4, 5, BOLT, 0.55, 1.68); C.wear(rnd, [BRICK_D, ARM_L, RUST], 2, 12, 1.8, 6, 4, 1.68, 2);
    C.rod(2, 9.4, 1, 10.4, 9.4, 1, 0.35, DARK, 5); for (let i = 0; i < 4; i++) { C.rod(3 + i * 2.2, 9, 0.6, 3 + i * 2.2, 11.4, 3, 0.85, DARK, 8); C.rod(3 + i * 2.2, 11.3, 2.9, 3 + i * 2.2, 11.6, 3.2, 0.95, i === 2 ? BLACK : ARM_L, 8); }
    // the front beside the gun
    const G = face(h, [31.8, s * 12.6, D], [31.8, s * 7, D], [24.4, s * 11, ZR], [0, 0, 20]);
    G.plate(0.6, 5.2, 0.7, 6.2, 0, 1.8, UMBER, 0.35); G.bolts(1.3, 1.5, 4.5, 1.5, 3, BOLT, 0.5, 1.78); G.bolts(1.3, 5.4, 4.5, 5.4, 3, BOLT, 0.5, 1.78);
    G.plate(0.9, 5.4, 7.2, 11.2, 0, 1.6, ARM_D, 0.3); G.plate(1.5, 4.8, 8.4, 10, 1.5, 1.75, GLASS); G.plate(1.1, 5.2, 10.2, 10.9, 1.5, 2.6, ARM_L); // vision block under its brow
    // spare links along the rear edge of the wall, cable on the fender, digging tools
    h.tube([-37, s * 24.6, D + 0.7], [-15, s * 24.6, D + 0.7], 0.55, 0.55, IRON, 6); for (const x of [-34, -26, -18]) h.box(x, s * 24.6, 0.8, 1.8, D, 1.5, DARK);
    h.box(27.4, s * 23.2, 10, 5, D, 3, ARM_L); h.box(27.4, s * 23.2, 10.4, 5.4, D + 3, 0.5, ARM_D); for (const x of [24.4, 30.4]) h.box(x, s * 25.8, 0.8, 0.4, D + 1.6, 1.5, IRON); // locker
  }
  h.tube([-8, -25.3, D + 0.8], [10, -25.3, D + 0.8], 0.42, 0.42, PAL.WOOD, 6); h.hull([[10, -24.2, D + 0.4], [10, -26.4, D + 0.4], [14.4, -24, D + 0.4], [14.4, -26.6, D + 0.4], [10.6, -25.3, D + 1.4], [14, -25.3, D + 1]], IRON); // shovel
  h.tube([-8, 25.2, D + 0.8], [13, 25.2, D + 0.8], 0.5, 0.5, IRON, 6); h.box(13.4, 25.2, 2.2, 3, D + 0.1, 1.7, IRON); // sledge

  // ---- what the crew has lashed on (Bene 01.01.2027: the hull looked stiff): nothing of it is straight or twice the same ----
  { const Y = 18.6, Z = ZR + 0.9, roll = [[-8.6, Z + 0.1, 1.25], [-4, Z - 0.15, 1.45], [1.5, Z + 0.05, 1.3], [6.4, Z - 0.2, 1.5], [10.6, Z, 1.2]]; // a rolled camouflage net along the left edge of the roof, sagging between its straps
    for (let i = 0; i + 1 < roll.length; i++) h.tube([roll[i][0], Y + (i % 2) * 0.3, roll[i][1]], [roll[i + 1][0], Y + ((i + 1) % 2) * 0.3, roll[i + 1][1]], roll[i][2], roll[i + 1][2], i % 2 ? '#6c6a45' : '#7a7650', 9);
    for (const x of [-6.4, 4]) h.tube([x, Y + 0.1, Z - 0.1], [x + 0.5, Y + 0.1, Z - 0.1], 1.62, 1.62, DARK, 9);
    for (const [x, d, l] of [[-7.4, 0.5, 3.2], [-1, 0.9, 4.4], [3, 0.4, 2.6], [8.2, 0.8, 3.8]]) h.hull([[x, Y + 1, Z], [x + 1.6, Y + 1.1, Z], [x + 0.2, Y + 1.9 + d, Z - l], [x + 1.3, Y + 2 + d, Z - l + 0.5], [x + 0.8, Y + 1.5, Z - 0.4]], '#5c6040'); // ends of the net hang down the wall
    K.tarp(h, [40.8, -12.5, 15.9], [41.4, -2.5, 16.5], 1.25, '#8a7f5e'); for (const y of [-10.5, -4.5]) h.tube([41, y, 16], [41.05, y + 0.45, 16.05], 1.42, 1.42, DARK, 8); // a tarpaulin on the glacis, not quite square to it
    K.cable(h, [[36, 21.5, D + 0.3], [30, 23.6, D + 0.45], [23, 22.4, D + 0.3], [16, 24.6, D + 0.5], [9, 23.2, D + 0.3], [3, 24.8, D + 0.45]], '#4a4640', 0.36); h.tube([36, 21.5, D + 0.3], [38.4, 20.6, D + 0.5], 0.7, 0.5, IRON, 7); // tow cable thrown on the fender in loose bends
    K.antenna(h, -8.6, 15.4, ZR + 0.9, 24, -0.2); K.antenna(h, -9, -15, ZR + 0.9, 17, -0.09);
    h.tube([-16.4, 19.4, D + 2.6], [-16.4, 19.4, D + 0.1], 1.5, 1.2, '#6d7076', 9); h.tube([-17.6, 19.4, D + 2.9], [-15.2, 19.4, D + 2.9], 0.12, 0.12, DARK, 4); // a dented bucket
    for (const [x, y, a] of [[24.5, -21.6, 0.5], [21.6, -22.4, -0.3]]) { h.tube([x, y, D], [x, y, D + 1.25], 1.55, 1.25, '#4c5234', 9); h.tube([x, y, D + 1.25], [x + Math.cos(a) * 0.2, y + Math.sin(a) * 0.2, D + 1.75], 1.25, 0.5, '#4c5234', 9); } } // two helmets left on the fender
  // ---- the roof ----
  h.hull([[-10.2, -18.4], [-10.2, 18.4], [17.3, -18.4], [17.3, 18.4], [23.9, -10.7], [23.9, 10.7]].flatMap(([x, y]) => [[x, y, ZR - 0.1], [x, y, ZR + 0.5]]), ARM_D);
  for (const [x, y, L, W] of [[-6.4, 8.8, 6.6, 17], [1.4, 11, 8, 13], [10.4, -10.6, 9, 14], [10.4, 0, 9, 5.4], [19, 0, 6.6, 18], [-6.4, -15.6, 6.6, 4.6]]) h.bev(x, y, L, W, ZR + 0.4, 0.55, x > 15 ? ARM_L : ARM, 0.2);
  for (const [x0, x1, y] of [[-9.6, 16.6, 17.6], [-9.6, 16.6, -17.6]]) for (let x = x0; x <= x1; x += 2.6) h.box(x, y, 0.6, 0.6, ZR + 0.5, 0.35, DARK);
  { const T = face(h, [-9.6, 0, ZR + 0.95], [17, 0, ZR + 0.95], [-9.6, 17, ZR + 0.95], [0, 0, 0]); T.wear(rnd, wearA, 0.6, 7, 1, 16.4, 4, 0, 2.6); T.wear(rnd, wearA, 7.6, 15, 5, 16.4, 4, 0, 2.6); }
  h.box(-6.4, 9.4, 4.6, 8, ZR + 0.95, 0.16, sh.C); // recognition panel for the pilots above
  // cupola: vision blocks all round, the ring of the heavy machine gun, its lid behind the commander
  h.disc(CX, CY, ZR + 0.4, 1.5, 6.2, ARM_L, 14, 5.8); h.disc(CX, CY, ZR + 1.9, 1.9, 5.2, ARM, 14, 4.9); h.disc(CX, CY, ZR + 3.8, 0.5, 5.4, DARK, 14); h.disc(CX, CY, ZR + 4.3, 0.06, 4, BLACK, 12);
  for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5; h.at(CX, CY, a, ZR + 2.1, () => { h.bev(5.1, 0, 0.9, 2, 0, 1.4, GLASS, 0.2); h.box(5.1, 0, 1.2, 2.3, 1.35, 0.3, ARM_D); }); }
  h.hull([[-7.4, CY - 4, ZR + 4], [-7.4, CY + 4, ZR + 4], [-8, CY - 4, ZR + 4], [-8, CY + 4, ZR + 4], [-10.6, CY - 3, ZR + 9.4], [-10.6, CY + 3, ZR + 9.4], [-11.2, CY - 3, ZR + 9.2], [-11.2, CY + 3, ZR + 9.2]], ARM_L); h.box(-8.9, CY, 0.8, 2.6, ZR + 6.2, 0.6, DARK);
  { const z = ZR + 7.4, x = CX + 5.4; // heavy machine gun with a shield in two halves
    h.tube([x - 0.6, CY, ZR + 4.4], [x, CY, z - 0.4], 0.75, 0.55, IRON, 7); heavyMG(h, x - 2.4, x + 15.2, CY, z + 0.4, { style: 'm2' }); // an M2 in real proportions (Bene 01.01.2027)
    h.bev(x + 0.6, CY - 2.2, 3, 2.4, z - 1.6, 2.4, PAL.OLIVE, 0.2); h.hull([[x, CY - 1.2, z + 0.4], [x + 1.2, CY - 1.2, z + 0.4], [x, CY - 0.6, z + 1.2], [x + 1.2, CY - 0.6, z + 1.2], [x, CY - 1.4, z - 0.2]], PAL.BRASS);
    for (const s of both) { h.hull([[x + 2.6, CY + s * 0.95, z - 2.4], [x + 1.6, CY + s * 5, z - 2.4], [x + 2.3, CY + s * 0.95, z + 3], [x + 1.4, CY + s * 4, z + 3], [x + 3, CY + s * 0.95, z - 2.4], [x + 2, CY + s * 5, z - 2.4], [x + 2.7, CY + s * 0.95, z + 3], [x + 1.8, CY + s * 4, z + 3]], ARM_L); h.box(x + 2.7, CY + s * 2.4, 0.4, 0.5, z + 1.6, 0.5, DARK); h.box(x + 2.8, CY + s * 3.4, 0.4, 0.5, z - 1.4, 0.5, DARK); } }
  // loader's hatch, periscopes, a second machine gun on its mount, ventilators, sights
  h.disc(1.4, 11, ZR + 0.9, 0.8, 4.2, ARM_D, 12); h.disc(1.4, 11, ZR + 1.7, 0.45, 3.7, ARM_L, 12); h.box(3, 11, 0.8, 3.4, ZR + 2.1, 0.5, DARK); h.box(-2.2, 11, 1.6, 4, ZR + 1, 1.1, DARK); for (const y of [8.4, 13.6]) h.bev(7, y, 1.2, 2.2, ZR + 0.9, 1.5, GLASS, 0.2);
  h.tube([10, 12.6, ZR + 0.9], [10, 12.6, ZR + 4.6], 0.7, 0.5, IRON, 7); heavyMG(h, 7.6, 19.4, 12.6, ZR + 5.2, { style: 'pk' }); h.bev(10, 14.2, 2.2, 1.8, ZR + 3.8, 2, PAL.OLIVE_D, 0.2);
  for (const s of both) h.hull([[12.6, 12.6 + s * 0.8, ZR + 2.6], [12, 12.6 + s * 4, ZR + 2.6], [12.6, 12.6 + s * 0.8, ZR + 7.4], [12, 12.6 + s * 3.4, ZR + 7.4], [13, 12.6 + s * 0.8, ZR + 2.6], [12.4, 12.6 + s * 4, ZR + 2.6], [13, 12.6 + s * 0.8, ZR + 7.4], [12.4, 12.6 + s * 3.4, ZR + 7.4]], ARM);
  for (const [x, y] of [[8.6, -1], [-7, 1.2]]) { h.disc(x, y, ZR + 0.9, 1.1, 2.1, DARK, 10); h.disc(x, y, ZR + 2, 0.6, 2.6, ARM_L, 10, 1.6); }
  h.bev(18.4, -6.4, 4.4, 4.4, ZR + 0.9, 3.2, ARM_D, 0.5); h.box(20.7, -6.4, 0.3, 3, ZR + 1.7, 1.6, GLASS); h.hull([[20.4, -8.6, ZR + 4], [20.4, -4.2, ZR + 4], [22, -8.4, ZR + 3.8], [22, -4.4, ZR + 3.8], [20.4, -8.6, ZR + 4.4], [20.4, -4.2, ZR + 4.4]], ARM_L); // the gunner's sight
  h.tube([17.6, 6.6, ZR + 0.9], [17.6, 6.6, ZR + 2.4], 0.7, 0.7, IRON, 8); h.tube([15.6, 6.6, ZR + 4.2], [19.6, 6.6, ZR + 4.2], 2, 2.5, ARM_D, 12); h.tube([19.6, 6.6, ZR + 4.2], [19.8, 6.6, ZR + 4.2], 2.15, 2.15, LAMP, 12); for (const y of [5.4, 6.6, 7.8]) h.box(20, y, 0.25, 0.3, ZR + 2, 4.4, DARK); // searchlight behind bars
  for (const s of both) { for (const x of [-9.4, 15.4]) { h.tube([x, s * 17.2, ZR + 0.4], [x, s * 17.2, ZR + 1.9], 0.35, 0.35, IRON, 5); h.tube([x + 1.6, s * 17.2, ZR + 0.4], [x + 1.6, s * 17.2, ZR + 1.9], 0.35, 0.35, IRON, 5); h.box(x + 0.8, s * 17.2, 2.2, 0.7, ZR + 1.7, 0.6, IRON); } } // eyes for the crane
  h.disc(-9, 17, ZR + 0.4, 1.6, 1, BLACK, 7); h.tube([-9, 17, ZR + 2], [-9.8, 17, 48], 0.26, 0.12, BLACK, 4); h.disc(-9, -17, ZR + 0.4, 1.6, 1, BLACK, 7); h.tube([-9, -17, ZR + 2], [-9.4, -17, 44], 0.26, 0.12, BLACK, 4);

  // ---- rear wall of the casemate: rack with rolls, crate and cans, over it a curtain of chains with weights ----
  for (const y of [-15, -5, 5, 15]) h.box(-15, y, 5, 0.5, D + 6, 0.5, IRON); for (const z of [D + 6.4, D + 9]) h.box(-17.4, 0, 0.4, 32, z, 0.45, IRON); for (const y of [-15.8, -8, 0, 8, 15.8]) h.box(-17.4, y, 0.4, 0.45, D + 6, 3.6, IRON);
  h.tube([-14.4, -14.6, D + 8], [-14.4, -3, D + 8], 1.9, 1.9, PAL.CANVAS, 9); for (const y of [-12, -6]) h.tube([-14.4, y, D + 8], [-14.4, y + 0.6, D + 8], 2.05, 2.05, DARK, 9); h.tube([-14.6, -13, D + 11], [-14.6, -4, D + 11], 1.3, 1.3, sand('#6b6f58', 0.3), 8);
  h.crate(-14.6, 2.4, D + 6.5, 0, 4, 7, 3.6, PAL.OLIVE, PAL.OLIVE_D); for (const y of [8.4, 11, 13.6]) { h.bev(-14.6, y, 3.4, 2.2, D + 6.5, 4.4, y > 12 ? PAL.OLIVE_D : PAL.OLIVE, 0.4); h.box(-14.6, y, 1.6, 1.4, D + 10.9, 0.5, DARK); }
  for (let y = -14.4; y <= 14.5; y += 2.4) { chain(h, [[-17.2, y, D + 6], [-17.2, y, D + 3.4]], 0.24, IRON); h.bev(-17.2, y, 1, 1, D + 2.5, 1, DARK, 0.3); }

  // ---- engine deck: two fans, louvres, hatches, two upright exhausts, cans ----
  h.box(-30.6, 0, 26.6, 30.6, D, 0.5, ARM);
  for (const s of both) {
    h.disc(-24.4, s * 7.2, D + 0.4, 1, 5.4, ARM_D, 14); h.disc(-24.4, s * 7.2, D + 1.2, 0.25, 4.7, BLACK, 14); for (let k = 0; k < 6; k++) h.at(-24.4, s * 7.2, (k * Math.PI) / 3 + 0.3, D + 1.4, () => h.hull([[0.8, -0.5, 0], [4.5, -1.1, 0], [0.8, 0.5, 0.15], [4.5, 0.6, 0.35], [2.6, 0, 0.35]], IRON)); h.disc(-24.4, s * 7.2, D + 1.4, 0.6, 1.1, ARM_L, 8); for (const d of [-3, 0, 3]) h.box(-24.4 + d, s * 7.2, 0.35, 9.8, D + 1.9, 0.3, DARK);
    for (let x = -41; x < -31; x += 1.5) h.hull([[x, s * 1.4, D + 0.4], [x + 1, s * 1.4, D + 0.4], [x + 0.3, s * 1.4, D + 1.5], [x, s * 7.4, D + 0.4], [x + 1, s * 7.4, D + 0.4], [x + 0.3, s * 7.4, D + 1.5]], x > -34 ? ARM_L : DARK);
    // exhaust: elbow out of the deck, pipe, heat shield with slots, cut-off mouth blackened by soot
    h.disc(-37.4, s * 11.6, D + 0.4, 1.4, 2.9, ARM_D, 12); h.tube([-37.4, s * 11.6, D + 1], [-37.4, s * 11.6, D + 5], 2, 2, RUST_D, 10); h.tube([-37.4, s * 11.6, D + 5], [-38.4, s * 11.6, D + 14], 1.75, 1.75, RUST, 10); h.tube([-38.4, s * 11.6, D + 13.6], [-39.8, s * 11.6, D + 16.2], 1.9, 1.7, SOOT, 10); h.tube([-39.78, s * 11.6, D + 16.18], [-39.9, s * 11.6, D + 16.35], 1.3, 1.3, BLACK, 10);
    for (const q of [6, 12]) h.tube([-37.4 - (q - 5) * 0.11, s * 11.6, D + q], [-37.45 - (q - 5) * 0.11, s * 11.6, D + q + 0.7], 2.35, 2.35, IRON, 10);
    h.hull([[-35, s * 9.9, D + 6.6], [-35, s * 13.3, D + 6.6], [-35.7, s * 9.9, D + 12], [-35.7, s * 13.3, D + 12], [-35.4, s * 9.9, D + 6.6], [-35.4, s * 13.3, D + 6.6], [-36.1, s * 9.9, D + 12], [-36.1, s * 13.3, D + 12]], ARM_L); for (const q of [7.6, 9.2, 10.8]) h.box(-35 - (q - 6.6) * 0.13, s * 11.6, 0.5, 2.4, D + q, 0.6, BLACK);
    for (const x of [-40.6, -37.4]) { h.bev(x + 11.4, s * 21.4, 2.8, 5.6, D, 5.8, PAL.OLIVE, 0.5); h.box(x + 11.4, s * 21.4, 1, 3, D + 5.8, 0.6, DARK); for (const d of [-1.6, 1.6]) h.box(x + 12.85, s * 21.4 + d, 0.2, 0.4, D + 0.8, 4, PAL.OLIVE_D); } h.box(-27.6, s * 21.4, 6.6, 6.2, D + 3.4, 0.4, DARK);
    h.box(-21.6, s * 21, 5.4, 6, D, 4.2, ARM_L); h.box(-21.6, s * 21, 5.8, 6.4, D + 4.2, 0.5, ARM_D); h.box(-21.6, s * 24.2, 1.2, 0.3, D + 2.6, 1.4, IRON);
    for (const q of [0, 2]) { h.disc(-39.4, s * 21.4, D + q, 1.7, 4.2, RUB, 14); h.disc(-39.4, s * 21.4, D + q + 1.7, 0.2, 3.2, ARM_L, 12); } h.disc(-39.4, s * 21.4, D, 4.7, 1.2, IRON, 8); // two spare road wheels
  }
  { const T = face(h, [-43, -9, D + 0.5], [-18, -9, D + 0.5], [-43, 9, D + 0.5], [0, 0, 0]); T.wear(rnd, wearA, 2, 24, 0, 1.2, 3, 0, 1.4); T.wear(rnd, wearA, 2, 24, 16.8, 18, 3, 0, 1.4); }
  h.box(-31, 0, 1.6, 2.4, D + 0.5, 0.2, sh.C);
  // ---- stern: armoured plate, the log that helps her out of the mud, coupling, lamps ----
  h.hull([[-43.6, -15.4, D], [-43.6, 15.4, D], [-45, -15.4, 9], [-45, 15.4, 9], [-42, -15.4, D], [-42, 15.4, D], [-42, -15.4, 4], [-42, 15.4, 4], [-43.4, -15.4, 4.4], [-43.4, 15.4, 4.4]], ARM); for (let y = -13.6; y <= 13.7; y += 3.4) h.box(-45, y, 0.5, 0.7, 9.4, 0.7, DARK);
  h.tube([-46.2, -21, 14.4], [-46.2, 21, 14.4], 1.65, 1.5, PAL.WOOD_D, 9); for (const s of both) { h.tube([-46.2, s * 21, 14.4], [-46.2, s * 21.15, 14.4], 1.2, 1.2, PAL.WOOD, 9); chain(h, [[-44.2, s * 9, 16.8], [-47.6, s * 9, 15.8], [-47.6, s * 9, 13], [-44.6, s * 9, 12]], 0.4, IRON); h.box(-44.8, s * 13, 0.7, 2.4, 11, 1.5, RED); h.box(-44.9, s * 10.6, 0.6, 1.2, 11, 1.5, AMBER); h.tube([-44.4, s * 6, 6.8], [-46.6, s * 6, 6.6], 0.8, 0.8, IRON, 7); h.box(-46.6, s * 6, 0.8, 2.4, 5.6, 2, IRON); }
  h.bev(-45, 0, 2, 5, 6, 3.6, IRON, 0.4); h.tube([-45.6, 0, 7.8], [-47, 0, 7.8], 1, 1, DARK, 8);
  });

  const cmd = commander(g, mat, S0, sh, 0, CX * SIZE, CY * SIZE, (ZR + 4.3) * SIZE, [3.4 * SIZE / 0.84, 2.6]);
  cmd.scale.setScalar(0.84); cmd.userData.crew = true;

  // ---- moving running gear (instanced, one draw call each) ----
  const arc = (cx, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + r * Math.cos(a), CZ + r * Math.sin(a)]; });
  const outer = [[-31, 0], [30, 0], ...arc(SX, 6.4, -2.1, Math.PI / 2, 10), ...arc(IX, 6.4, Math.PI / 2, 4.19, 10)];
  const link = (p) => { p.box(0, 0, 1.5, 9.2, -0.15, 0.5, TRACK); p.hull([[-0.55, -4.4, 0.3], [-0.55, 4.4, 0.3], [0.55, -4.4, 0.3], [0.55, 4.4, 0.3], [-0.15, -4.2, 0.85], [-0.15, 4.2, 0.85], [0.35, -4.2, 0.85], [0.35, 4.2, 0.85]], CLEAT); for (const s of both) p.box(0, s * 4.75, 1.7, 0.5, -0.7, 1, CLEAT); p.hull([[-0.5, -0.5, -0.1], [0.5, -0.5, -0.1], [-0.5, 0.5, -0.1], [0.5, 0.5, -0.1], [0, -0.2, -1.7], [0, 0.2, -1.7]], TRACK); };
  const ax = (s, a, b, r, col, p, n = 14, r1 = r) => p.tube([0, s * a, 0], [0, s * b, 0], r, r1, col, n);
  const spokes = (p, r, n, teeth) => { for (const s of both) { ax(s, 15.8, 24, r - 0.7, ARM_D, p); ax(s, 23.6, 24.3, r - 1.1, ARM, p); ax(s, 24.2, 24.35, r - 1.7, SOOT, p); for (let i = 0; i < n; i++) { const a = (i * 2 * Math.PI) / n; p.tube([Math.cos(a) * 1.2, s * 24.4, Math.sin(a) * 1.2], [Math.cos(a) * (r - 1.3), s * 24.4, Math.sin(a) * (r - 1.3)], 0.6, 0.45, ARM_L, 5); } ax(s, 24, 25.5, 1.9, IRON, p, 10, 1.4); if (teeth) for (const y of [16.6, 23.2]) for (let i = 0; i < teeth; i++) { const a = (i * 2 * Math.PI) / teeth; p.tube([Math.cos(a) * (r - 1.2), s * y, Math.sin(a) * (r - 1.2)], [Math.cos(a) * (r + 0.5), s * y, Math.sin(a) * (r + 0.5)], 0.65, 0.3, IRON, 4); } } };
  const tracks = trackSet(g, mat, S, outer.slice().reverse(), [-20.1, 20.1], 2.55, link, 0, 'mas-link');
  const road = wheelSet(g, mat, S, WX.map((x) => ({ x, y: 0, z: 5.6, r: 4.6 })), (p) => { for (const s of both) {
    for (const [a, b] of [[15.9, 18.8], [20.9, 24]]) { ax(s, a, b, 4.6, RUB, p, 16); ax(s, a - 0.08, b + 0.12, 3.6, ARM, p, 14); }
    ax(s, 24, 24.3, 3.1, ARM_D, p, 14); ax(s, 23.9, 25.3, 1.7, IRON, p, 10, 1.3); ax(s, 25.2, 25.5, 0.8, DARK, p, 6);
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; p.tube([Math.cos(a) * 2.4, s * 24.2, Math.sin(a) * 2.4], [Math.cos(a) * 2.4, s * 24.6, Math.sin(a) * 2.4], 0.36, 0.36, EDGE, 5); }
  } }, 0, 'mas-road');
  const rollers = wheelSet(g, mat, S, [-24, -8, 8, 24].map((x) => ({ x, y: 0, z: 12.6, r: 1.8 })), (p) => { for (const s of both) { ax(s, 16, 23.4, 1.8, RUB, p, 10); ax(s, 15.4, 23.8, 0.9, IRON, p, 6); } }, 0, 'mas-roller');
  const sprocket = wheelSet(g, mat, S, [{ x: SX, y: 0, z: CZ, r: 6 }], (p) => spokes(p, 5.9, 9, 14), 0, 'mas-sprocket'), idler = wheelSet(g, mat, S, [{ x: IX, y: 0, z: CZ, r: 6 }], (p) => spokes(p, 5.7, 6, 0), 0, 'mas-idler');

  // ---- the gun: the mantlet swings with it, two recoil cylinders above and two below, the barrel slides in its sleeve ----
  const GZ = 21.5, tg = new THREE.Group(); tg.position.set(23 * S, 0, 0); g.add(tg);
  const ring = (p, x0, x1, r0, r1, col, n = 14) => p.tube([x0, 0, GZ], [x1, 0, GZ], r0, r1, col, n);
  solid(tg, mat, S, 23, 'mas-mantlet', sh, (m) => {
  m.hull([[24, -7, 16.4], [24, 7, 16.4], [24, -7, 27.6], [24, 7, 27.6], [31.8, -7.2, 17], [31.8, 7.2, 17], [30, -6.4, 27.2], [30, 6.4, 27.2], [35.2, -5.6, 18], [35.2, 5.6, 18], [34.6, -5, 25.6], [34.6, 5, 25.6]], ARM_D); // the "pig's head"
  m.hull([[34.4, -5.2, 18.4], [34.4, 5.2, 18.4], [34.4, -4.6, 25], [34.4, 4.6, 25], [37.6, -3.4, 19.2], [37.6, 3.4, 19.2], [37.6, -3.2, 23.8], [37.6, 3.2, 23.8]], ARM);
  for (const s of both) { const F = face(m, [31.8, s * 7.2, 17], [35.2, s * 5.6, 18], [30, s * 6.4, 27.2], [26, 0, 21]); F.plate(0.2, 3.2, 1.2, 8.6, 0, 1, BRICK, 0.25); F.bolts(0.8, 2, 0.8, 7.8, 4, BOLT, 0.5, 0.98); F.bolts(2.6, 2, 2.6, 7.8, 4, BOLT, 0.5, 0.98);
    for (const z of [GZ - 3.7, GZ + 3.7]) { m.tube([33, s * 2.5, z], [44.4, s * 2.5, z], 1.05, 1.05, IRON, 10); m.tube([44.4, s * 2.5, z], [45.4, s * 2.5, z], 0.75, 0.75, TIP, 8); m.tube([43, s * 2.5, z], [44, s * 2.5, z], 1.3, 1.3, DARK, 10); } }
  ring(m, 36.8, 44.6, 3.5, 3.4, ARM); for (const x of [37.6, 40.4, 43.2]) ring(m, x, x + 0.9, 3.85, 3.85, ARM_D); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5; m.tube([44.5, Math.cos(a) * 2.9, GZ + Math.sin(a) * 2.9], [44.9, Math.cos(a) * 2.9, GZ + Math.sin(a) * 2.9], 0.32, 0.32, DARK, 5); }
  m.tube([34, -5.4, 26.6], [38.6, -5.4, 26.6], 0.32, 0.28, BLACK, 7); m.tube([38.4, -5.4, 26.6], [39, -5.4, 26.6], 0.4, 0.44, BLACK, 7); // machine gun beside the gun
  });
  const bg = new THREE.Group(); tg.add(bg);
  solid(bg, mat, S, 23, 'mas-gun', sh, (b) => {
  ring(b, 26, 47, 2.5, 2.5, IRON); ring(b, 47, 54, 2.45, 2.38, UMBER); ring(b, 54, 60, 2.38, 2.3, ARM); ring(b, 60, 77.6, 2.15, 1.9, ARM_L);
  for (const x of [49, 53, 57]) ring(b, x, x + 0.5, 2.62, 2.62, DARK); ring(b, 50.2, 52.4, 2.56, 2.56, sh.C);
  ring(b, 59.4, 61, 2.7, 2.7, ARM_D); ring(b, 61, 67, 3, 3, SLATE); ring(b, 67, 68.4, 2.9, 2.2, ARM_D); for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; b.tube([60.9, Math.cos(a) * 2.6, GZ + Math.sin(a) * 2.6], [61.2, Math.cos(a) * 2.6, GZ + Math.sin(a) * 2.6], 0.3, 0.3, DARK, 5); } // fume extractor
  for (let i = 0; i < 6; i++) ring(b, 70 + i * 0.95, 70.4 + i * 0.95, 2.14, 2.12, BONE); // a ring for every big one
  // muzzle brake: three chambers, plates blackened by the blast
  ring(b, 77.2, 79, 2.6, 2.6, DARK); ring(b, 78, 88.6, 1.75, 1.75, SOOT);
  for (const [x, w] of [[79.6, 4.3], [83, 4.1], [86.4, 3.8]]) { b.hull([[x, -w, GZ - 2], [x, w, GZ - 2], [x, -w, GZ + 2], [x, w, GZ + 2], [x, -w * 0.62, GZ - 3], [x, w * 0.62, GZ - 3], [x, -w * 0.62, GZ + 3], [x, w * 0.62, GZ + 3]].flatMap(([a, y, z]) => [[a, y, z], [a + 1.3, y * 0.95, GZ + (z - GZ) * 0.95]]), ARM_D); for (const s of both) b.hull([[x + 1.3, s * w * 0.95, GZ - 1.8], [x + 1.3, s * w * 0.95, GZ + 1.8], [x + 1.45, s * w * 0.55, GZ - 1.6], [x + 1.45, s * w * 0.55, GZ + 1.6]], SOOT); }
  for (const z of [GZ + 2.2, GZ - 3]) b.box(83.6, 0, 8.6, 3.4, z, 0.8, ARM); ring(b, 87.4, 88.7, 2.3, 2, DARK); ring(b, 88.68, 88.9, 1.3, 1.3, BLACK);
  });

  /** Called every frame after poseUnit: everything is set from m.dist (field units travelled), m.mv (speed) and t, nothing adds up. */
  const pose = (u = {}, t = 0, m = {}) => {
    poseCommander(cmd, S0, u, t, 1.3);
    if (PERF.on) return;
    const dist = m.dist || 0, k = Math.min(1, (m.mv || 0) / 8), d = dist / ROLL;
    tracks.run(dist); road.roll(dist, (i) => 0.3 * k * (0.5 + 0.5 * Math.sin(d * 0.35 + i * 1.9))); // wheels only rise, so they never cut through the belt
    rollers.roll(dist); sprocket.roll(dist); idler.roll(dist);
  };
  return { tg, bg, ec: 1, es: 0, fixed: true, pose, piv: [(28 - 23) * S, GZ * S], ej: [-11 * S, 25.5 * S], ejHull: true };
}
