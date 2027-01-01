// model-tigr.js - the "Tigr" (Tier II, Krasny Vektor), after Bene's picture of a GAZ Tigr: a tall armoured four-wheel jeep in grey-green camouflage
// with a sloped bonnet, a tube bull bar, two windscreens, a snorkel, smoke tubes on the roof corners and a gunner with a heavy machine gun in the
// roof hatch. The hatch ring, gunner and gun turn to the target (tg), the gun kicks (bg).
// Units: field units as in model-btr.js, x forward, y sideways, z height, drawn at SIZE.
import * as THREE from 'three';
import { parts, wheelSet, PAL } from './model-parts.js';
import { commander } from './model-tank.js';
import { PERF } from './perf.js';
import * as K from './model-kit.js';
import { heavyMG, belt } from './model-weapons.js';

const HULL = '#2b3035', HULL_L = '#373d44', HULL_D = '#1f2327', CAMO = '#252a30' /* anthracite (Bene 23.12.2026) */, DARK = '#22262a', BLACK = '#151617', RUB = '#242426';
const GLASS = '#31434a', LAMP = '#ffe7b0', AMBER = '#d98a2a', TAN = '#b9a67e', SKIN = '#c99a78', BOX = '#3f464e';
const SIZE = 0.52, both = [-1, 1], OX = -4;
const ROOF_Y = 12.2, wy = (z) => 17 - ((z - 30) / 13) * (17 - ROOF_Y); // half the width of the roof, and of the cab at height z above the waist (its sides lean in)

export function buildTigr({ g, mat, S, sh }) {
  S *= SIZE;
  const h = parts(S);
  // ---- chassis and body: low sloped bonnet, tall cab with a slightly drawn-in roof ----
  for (const s of both) h.box(0, s * 8, 62, 4, 12, 4, DARK);
  h.hull([[10, -15, 14], [10, 15, 14], [33, -13, 14], [33, 13, 14], [10, -14, 29], [10, 14, 29], [31, -11, 23.6], [31, 11, 23.6], [34, -12, 21], [34, 12, 21]], HULL); // bonnet
  h.bev(21, 0, 13, 12, 26, 2.2, HULL_L, 0.9); // air scoop on the bonnet
  // cab (Bene 01.01.2027: "nicht so boxy"): the windscreen leans back, the sides draw in strongly above the waist, the stern leans forward and tucks under
  h.hull(both.flatMap((s) => [[-32.5, s * 16.2, 13], [-34, s * 17, 17], [-34, s * 17, 30], [-30.5, s * ROOF_Y, 43], [12, s * 16.2, 13], [12, s * 17, 17], [12, s * 17, 30], [3.5, s * ROOF_Y, 43]]), HULL);
  h.box(-13.5, 0, 33, 21, 42.6, 0.8, HULL_D); // roof plate
  for (const s of both) { // camouflage patches, side windows, door seam, mirrors
    h.hull([[-28, s * 17.15, 15], [-19, s * 17.15, 17], [-22, s * 17.15, 27], [-30, s * 17.15, 25]], CAMO);
    h.hull([[-6, s * 17.15, 14], [6, s * 17.15, 14], [3, s * 17.15, 24], [-1, s * 17.15, 30], [-9, s * 17.15, 21]], CAMO);
    h.hull([[14, s * 14.6, 17], [26, s * 13.9, 18], [21, s * 14.2, 24], [13, s * 14.7, 23]], CAMO);
    for (const [x, w] of [[0.5, 9], [-12, 8], [-25, 8]]) { // side windows: frame and pane lie in the leaning wall
      const pane = (e, z0, z1, out, inn, col) => h.hull([x - w / 2 - e, x + w / 2 + e].flatMap((X) => [[X, s * (wy(z0) + out), z0], [X, s * (wy(z0) + inn), z0], [X, s * (wy(z1) + out), z1], [X, s * (wy(z1) + inn), z1]]), col);
      pane(0.7, 31.6, 39, 0.25, -0.3, HULL_D); pane(0, 32.4, 38.2, 0.45, 0.05, GLASS);
    }
    for (const [x0, x1] of [[-3.9, 11.4], [-17.1, -4.9], [-33.2, -18.1]]) h.box((x0 + x1) / 2, s * 17.02, x1 - x0, 0.2, 14.2, 15.2, HULL_L); // the door plates a shade lighter, so that the flank is not one black wall
    h.box(-4.4, s * 17.1, 0.5, 0.3, 15, 15, DARK);
    h.box(-18, s * 17.3, 9, 0.3, 24, 3, sh.C); // the colour of the side
    h.tube([9.6, s * 15.4, 34], [13, s * 20.6, 34], 0.5, 0.5, BLACK, 4); h.box(13.2, s * 21, 1.6, 2.6, 29, 9, BLACK);
    h.bev(21, s * 17, 18, 5, 21, 2.4, HULL_D, 0.6); h.bev(-21, s * 17.6, 19, 4.4, 21, 2.4, HULL_D, 0.6); // wheel arches
    h.box(-1, s * 18, 20, 3.4, 9.6, 1.4, DARK); // step
    h.tube([33, s * 9, 19], [35, s * 9, 19], 2.1, 2.1, BLACK, 8); h.tube([35, s * 9, 19], [35.4, s * 9, 19], 1.5, 1.5, LAMP, 8);
    h.tube([34, s * 12, 19.6], [34.9, s * 12, 19.6], 0.9, 0.9, AMBER, 6);
    for (const x of [-27, -1]) for (const d of [0, 2.6]) h.tube([x + d, s * 10.4, 42.6], [x + d + (x > -10 ? 3 : -3), s * 11.9, 47], 1.2, 1.2, DARK, 8); // smoke tubes
    h.box(-13.5, s * 10.9, 27, 0.6, 44.6, 0.6, BLACK); // roof rail
    h.tube([35, s * 8, 12], [38.6, s * 8, 14], 0.9, 0.9, DARK, 6); h.tube([38.6, s * 8, 14], [38.6, s * 8, 23], 0.9, 0.9, DARK, 6); h.tube([38.6, s * 8, 23], [34, s * 13.6, 23], 0.9, 0.9, DARK, 6); // bull bar
  }
  for (const y of [-6.4, 6.4]) { // the two windscreens
    h.hull([[12.15, y - 6, 30.4], [12.15, y + 6, 30.4], [5.35, y - 5.2, 40.8], [5.35, y + 5.2, 40.8], [11.15, y - 6, 30.4], [11.15, y + 6, 30.4], [4.35, y - 5.2, 40.8], [4.35, y + 5.2, 40.8]], GLASS);
  }
  h.box(34.2, 0, 1.4, 14, 16, 6, BLACK); // grille
  for (const z of [17.4, 19, 20.6]) h.box(35, 0, 0.3, 13, z, 0.5, HULL_D);
  for (const z of [14, 23]) h.tube([38.6, -8, z], [38.6, 8, z], 0.9, 0.9, DARK, 6);
  h.box(34, 0, 3, 30, 10, 3.6, DARK); // bumper
  h.tube([11.8, 16.6, 27], [5.4, 14, 44.4], 1.1, 1.1, HULL_D, 8); h.bev(6, 14, 4, 3.4, 44.4, 2, HULL, 0.5); // snorkel, up the pillar
  h.tube([0, -8, 42.6], [0, -8, 45], 0.8, 0.8, DARK, 6); h.tube([-0.8, -8, 46.4], [1.4, -8, 46.4], 2, 2, DARK, 8); h.tube([1.4, -8, 46.4], [1.8, -8, 46.4], 1.6, 1.6, LAMP, 8); // search light
  h.box(-35, 0, 1, 22, 17, 12, HULL_D); // rear door
  // ---- detail at the level of the BTR-97 (docs/packages/modell-ueberarbeitung.md): handles, hinges, bolts, stowage, running gear, wear ----
  for (const s of both) {
    for (const x of [5.4, -8.6, -21.6]) { h.box(x, s * 17.35, 2.6, 0.5, 26.6, 0.7, BLACK); for (const z of [17, 28]) h.box(x - 6.2, s * 17.3, 1.1, 0.5, z, 1.6, DARK); } // door handles and hinges
    h.box(-17.6, s * 17.1, 0.5, 0.3, 15, 15, DARK); // the second door seam
    for (let x = -28; x <= 2; x += 3.8) h.box(x, s * (ROOF_Y - 0.7), 0.7, 0.7, 43.3, 0.35, HULL_L); // bolt row along the roof edge
    for (const x of [0.5, -12, -25]) for (const dx of [-1, 1]) for (const z of [31.9, 38.4]) h.box(x + dx * 4.4, s * (wy(z) + 0.3), 0.6, 0.4, z, 0.6, DARK); // bolts of the armoured window frames
    h.box(-35.4, s * 13.6, 0.8, 2.4, 22, 4.2, '#7c2a22'); h.box(-35.4, s * 13.6, 0.9, 2.4, 20, 1.6, AMBER); // tail lights
    h.box(36.2, s * 10.4, 2.4, 1.2, 10.6, 1.4, PAL.STEEL); // tow shackles
    h.box(11.6, s * 17.2, 0.6, 6.4, 5.6, 8.4, RUB); h.box(-31.4, s * 17.2, 0.6, 6.4, 5.6, 8.4, RUB); // mud flaps behind the wheels
    h.box(16, s * 13.6, 1.4, 0.5, 27.2, 1, BLACK); // bonnet latch
    for (const x of [21, -21]) { h.box(x, s * 11, 9, 2, 11.4, 1.2, PAL.STEEL); h.tube([x + 3, s * 12.6, 10], [x + 2, s * 12.6, 19], 0.8, 0.8, PAL.GUN, 6); } // leaf spring and damper
    h.tube([11.9, s * 9.4, 31], [9.6, s * 3.6, 34.5], 0.3, 0.3, BLACK, 4); // wiper
    h.hull([[-33, s * 17.2, 13.2], [-24, s * 17.2, 13.2], [-27, s * 17.2, 17], [-32, s * 17.2, 16]], '#98a2ad'); h.hull([[12, s * 17.2, 13.2], [3, s * 17.2, 13.2], [6, s * 17.2, 16.4]], '#98a2ad'); // dust thrown up behind the wheels
    h.box(-30.5, s * (wy(36.5) + 0.1), 2.2, 0.2, 36.5, 1.4, PAL.RUST); h.box(9.5, s * 17.2, 1.6, 0.2, 18, 2.2, PAL.RUST); // rust at the seams
  }
  for (const x of [21, -21]) { h.tube([x, -16.4, 10], [x, 16.4, 10], 1.5, 1.5, PAL.GUN, 6); h.disc(x, 0, 8, 4, 2.8, DARK, 8); } // axles with their differentials
  h.tube([-21, 0, 10], [21, 0, 10], 0.9, 0.9, PAL.STEEL, 6); // drive shaft
  h.tube([-8, -14.6, 9.2], [-35.5, -14.6, 9.2], 1.1, 1.1, PAL.RUST, 6); h.tube([-35.5, -14.6, 9.2], [-37, -14.6, 9.2], 1.3, 1.3, BLACK, 6); // exhaust
  h.tube([-36, 0, 24], [-39, 0, 24], 8.6, 8.6, RUB, 12); h.tube([-39, 0, 24], [-39.5, 0, 24], 4.6, 4.6, HULL_D, 10); for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3; h.box(-39.7, Math.cos(a) * 3, 0.4, 0.8, 23.6 + Math.sin(a) * 3, 0.8, DARK); } // spare wheel on the rear door
  for (const y of [-9.4, 9.4]) { h.bev(-37.4, y * 1.42, 3.4, 5.4, 13.6, 8.2, BOX, 0.6); h.box(-37.4, y * 1.42, 1.6, 1.4, 21.8, 1, DARK); h.box(-37.4, y * 1.42, 3.6, 0.5, 17, 0.8, PAL.CANVAS); } // jerrycans at the stern, strapped
  h.tube([37.4, -4.4, 11.6], [37.4, 4.4, 11.6], 1.7, 1.7, PAL.STEEL, 8); h.box(37.4, 0, 2.4, 10.4, 9.4, 1, DARK); h.tube([38.8, 0, 11.6], [40, 0, 10.2], 0.5, 0.5, PAL.GUN, 5); // winch with its hook
  h.bev(-25, 5.6, 11, 8.4, 43.4, 3.4, PAL.CANVAS, 0.9); for (const x of [-28, -22]) h.box(x, 5.6, 0.8, 8.8, 43.4, 3.6, DARK); // rolled tarpaulin on the roof, two straps
  h.bev(-24, -6.4, 8.4, 7.6, 43.4, 1, HULL_L, 0.3); h.box(-24, -6.4, 3, 0.6, 44.4, 0.6, BLACK); for (const dx of [-1, 1]) h.box(-24 + dx * 3.4, -9.9, 1.2, 0.8, 43.6, 0.9, DARK); // rear roof hatch with handle and hinges
  h.disc(-28.5, -10.4, 43.4, 1.6, 1, DARK, 6); h.tube([-28.5, -10.4, 45], [-28.5, -10.4, 64], 0.24, 0.12, BLACK, 4); // antenna on its base
  h.tube([-30, 17.5, 19.4], [-14, 17.5, 19.4], 0.5, 0.5, PAL.WOOD, 6); h.hull([[-14, 17.3, 18], [-14, 17.7, 18], [-14, 17.3, 20.8], [-14, 17.7, 20.8], [-9.6, 17.3, 18.4], [-9.6, 17.7, 18.4], [-9.6, 17.3, 20.4], [-9.6, 17.7, 20.4]], PAL.STEEL); for (const x of [-26, -17]) h.box(x, 17.5, 1, 1.2, 18.6, 1.6, DARK); // shovel in its clamps
  h.tube([-28, -17.5, 21.4], [-12, -17.5, 21.4], 0.7, 0.7, PAL.GUN, 6); for (const x of [-25, -15]) h.box(x, -17.5, 1, 1.3, 20.4, 2, DARK); // tow bar on the other side
  for (const x of [17, 21, 25]) for (const y of [-4, 4]) h.box(x, y, 2.6, 5, 28.2, 0.3, DARK); // louvres on the air scoop
  h.flush(g, mat);

  const wheels = wheelSet(g, mat, S, both.flatMap((s) => [21, -21].map((x) => ({ x, y: s * 17, z: 10, r: 10 }))), (p) => {
    if (!PERF.on) return K.tyre(p, 10, 6.8, '#4a5058', { blocks: 32 }); // a real tyre on a grey steel rim: the plain discs read as toy wheels (Bene 01.01.2027)
    p.tube([0, -3.4, 0], [0, 3.4, 0], 10, 10, RUB, 14); p.tube([0, -3.6, 0], [0, 3.6, 0], 5.4, 5.4, HULL_D, 10); p.tube([0, -4.2, 0], [0, 4.2, 0], 1.8, 1.8, DARK, 6);
    for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6; p.tube([Math.cos(a) * 9.7, -3.1, Math.sin(a) * 9.7], [Math.cos(a) * 9.7, 3.1, Math.sin(a) * 9.7], 0.9, 0.9, BLACK, 4); }
    for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3; for (const y of [-3.9, 3.9]) p.box(Math.cos(a) * 3.6, y, 0.9, 0.5, Math.sin(a) * 3.6 - 0.45, 0.9, BLACK); } // wheel bolts
    p.tube([0, -3.5, 0], [0, 3.5, 0], 6.6, 6.6, DARK, 10); // the rim's lip between tyre and hub
  });

  // ---- the hatch: ring, gunner and machine gun turn together ----
  const tg = new THREE.Group();
  tg.position.set(OX * S, 0, 0);
  g.add(tg);
  const t = parts(S, OX);
  t.disc(OX, 0, 43.4, 1.6, 7.6, HULL_D, 12);
  for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; t.box(OX + Math.cos(a) * 6.9, Math.sin(a) * 6.9, 0.8, 0.8, 45, 0.4, DARK); } // bolts of the hatch ring
  t.hull([[OX - 9, -5.4, 45], [OX - 9, 5.4, 45], [OX - 8, -5.4, 45], [OX - 8, 5.4, 45], [OX - 11.6, -5, 51.6], [OX - 11.6, 5, 51.6], [OX - 10.8, -5, 51.6], [OX - 10.8, 5, 51.6]], HULL_D); // the hatch lid, folded back
  for (const s of both) t.hull([[OX + 5.4, s * 2, 45], [OX + 6.2, s * 2, 45], [OX + 4.2, s * 7.4, 45], [OX + 5, s * 7.4, 45], [OX + 5.4, s * 2, 52.4], [OX + 6.2, s * 2, 52.4], [OX + 4.2, s * 7.4, 51], [OX + 5, s * 7.4, 51]], HULL); // gun shield, one plate each side of the gun
  t.tube([OX + 5, 0, 44.6], [OX + 5, 0, 50], 1, 1, DARK, 6); // pintle
  t.flush(tg, mat);
  // the gunner: the same faceted figure as the tank commander (model-tank.js), in the team shades, both hands on the spade grips
  const man = commander(tg, mat, S / SIZE, sh, OX * SIZE, (OX - 3.4) * SIZE, 0, 44.4 * SIZE, [2.3, 2.7]);
  man.userData.crew = true; // a wreck has no crew (buildWreck)
  const bg = new THREE.Group();
  tg.add(bg);
  const b = parts(S, OX);
  heavyMG(b, OX + 1.4, OX + 29.6, 0, 50.8, { style: 'kord' }); // a Kord in real proportions (Bene 01.01.2027)
  b.bev(OX + 7.5, 0, 5, 3.4, 47.2, 2.2, DARK, 0.3); for (const s of both) b.box(OX + 8.5, s * 1.5, 2.2, 0.4, 48.6, 2.6, DARK); // cradle with its cheeks
  b.box(OX + 5, -3.4, 5, 3.6, 47.6, 4.4, BOX); // ammunition box
  belt(b, [OX + 8.6, -3, 51.6], [OX + 8.6, -1.4, 51.4], 0.5, 1.7, 5);
  b.flush(bg, mat);

  const pose = (u, time, m) => { if (!PERF.on) wheels.roll((m && m.dist) || 0); };
  return { tg, bg, ec: 1, es: 0, pose };
}
