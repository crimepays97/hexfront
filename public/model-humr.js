// model-humr.js - the "HUM-R" (Tier II, Terra Firma), after Bene's picture of an up-armoured Humvee: low, wide and sand-coloured, a sloped bonnet with
// louvres, four armoured doors with bolted seams and small framed windows, a fastback stern, big tyres, and on the roof an unmanned weapon station:
// a square armoured box, a sensor block and a long thin barrel with its feed. The station turns to the target (tg), the gun kicks (bg).
// Units: field units as in model-tigr.js, x forward, y sideways, z height, drawn at SIZE.
import * as THREE from 'three';
import { parts, wheelSet, PAL } from './model-parts.js';
import { PERF } from './perf.js';
import { heavyMG, sightHead } from './model-weapons.js';

const HULL = '#b89f78', HULL_L = '#c7b08a', HULL_D = '#9c8562', PANEL = '#ab926c', PATCH = '#a58f72', DUST = '#8f7a58', DARK = '#3a352c', BLACK = '#17181a', RUB = '#252527';
const GLASS = '#2f4a52', LAMP = '#ffe7b0', AMBER = '#d9822a', RED = '#7c2a22';
const SIZE = 0.54, both = [-1, 1], OX = -3;
// The cabin above the waist (Bene 01.01.2027: "nicht so boxy"): its sides lean in to the roof, the windscreen leans back.
const RY = 13.2, wy = (z) => 17.2 - ((z - 26) / 10) * (17.2 - RY), fx = (z) => 10.4 - (z - 26) * 0.56; // half the width at height z; where the front of the cabin is at height z

export function buildHumr({ g, mat, S, sh }) {
  S *= SIZE;
  const h = parts(S);
  // ---- body: narrow over the wheels, wide at the doors, low cabin, fastback ----
  for (const s of both) h.box(0, s * 7.5, 64, 4, 10.6, 3.4, DARK); // frame rails
  h.slab([-35, 33, -12.6, 12.6, 13.4], [-35, 32, -12.6, 12.6, 21], HULL_D); // the tub between the wheels
  h.hull([[10, -14, 20.6], [10, 14, 20.6], [33.4, -13, 19.6], [33.4, 13, 19.6], [10, -14, 27.4], [10, 14, 27.4], [30, -12, 24.2], [30, 12, 24.2], [33.4, -12.4, 22.4], [33.4, 12.4, 22.4]], HULL); // bonnet
  h.hull([[-16, -17.4, 12.4], [-16, 17.4, 12.4], [11, -17.4, 12.4], [11, 17.4, 12.4], [-16, -17.4, 26], [-16, 17.4, 26], [11, -17.4, 26], [11, 17.4, 26]], HULL); // door section
  h.hull([[-17, -17.2, 26], [-17, 17.2, 26], [10.4, -17.2, 26], [10.4, 17.2, 26], [-17, -RY, 36], [-17, RY, 36], [fx(36), -RY, 36], [fx(36), RY, 36]], HULL); // cabin
  h.hull([[-17, -RY, 36], [-17, RY, 36], [-17, -17.2, 26], [-17, 17.2, 26], [-17, -17, 20.8], [-17, 17, 20.8], [-35.4, -15.8, 20.8], [-35.4, 15.8, 20.8], [-35.4, -15.4, 25.4], [-35.4, 15.4, 25.4], [-33.4, -14, 27.6], [-33.4, 14, 27.6]], PANEL); // fastback
  h.bev(-6.3, 0, 21, 24.6, 35.8, 1.1, HULL_L, 0.4); // the armoured roof
  h.hull([[-18, -12, 36.05], [-18, 12, 36.05], [-32.4, -11.6, 28.45], [-32.4, 11.6, 28.45], [-18, -12, 35.4], [-18, 12, 35.4], [-32.4, -11.6, 27.8], [-32.4, 11.6, 27.8]], HULL_L); // the lid of the stern
  for (const x of [-22, -27]) h.box(x, 0, 0.8, 21, 36.2 - (-18 - x) * 0.528, 0.4, HULL_D); // its ribs
  h.box(-25, 0, 12, 3.4, 30.8, 0.4, HULL_D);
  // ---- windscreen: two upright panes in a heavy frame ----
  h.hull([[fx(26.4) + 0.9, -15.6, 26.4], [fx(26.4) + 0.9, 15.6, 26.4], [fx(35.6) + 0.9, -12.6, 35.6], [fx(35.6) + 0.9, 12.6, 35.6], [fx(26.4) - 0.4, -15.6, 26.4], [fx(26.4) - 0.4, 15.6, 26.4], [fx(35.6) - 0.4, -12.6, 35.6], [fx(35.6) - 0.4, 12.6, 35.6]], HULL_D);
  for (const y of [-7.1, 7.1]) {
    const w = 5.8, a = fx(27.6), b = fx(34.4); h.hull([[a + 1.1, y - w, 27.6], [a + 1.1, y + w, 27.6], [b + 1.1, y - w + 0.9, 34.4], [b + 1.1, y + w - 0.9, 34.4], [a + 0.2, y - w, 27.6], [a + 0.2, y + w, 27.6], [b + 0.2, y - w + 0.9, 34.4], [b + 0.2, y + w - 0.9, 34.4]], GLASS);
    for (const dy of [-5.2, 0, 5.2]) { h.box(fx(26.7) + 1, y + dy, 0.5, 0.6, 26.7, 0.6, DARK); h.box(fx(34.8) + 1, y + dy * 0.82, 0.5, 0.6, 34.8, 0.6, DARK); } // bolts of the frame
    h.tube([fx(27.4) + 1.3, y + 3.6, 27.4], [fx(31.2) + 1.3, y - 1.6, 31.2], 0.28, 0.28, BLACK, 4); // wiper
  }
  // ---- bonnet: raised middle with its louvres, vents, latches ----
  h.hull([[12, -7.4, 26.9], [12, 7.4, 26.9], [28.6, -6.6, 24.2], [28.6, 6.6, 24.2], [12.6, -6.6, 28.3], [12.6, 6.6, 28.3], [27.6, -5.8, 25.6], [27.6, 5.8, 25.6]], HULL_L);
  for (const y of [-3.8, -1.3, 1.3, 3.8]) h.hull([[14.4, y - 0.7, 28.35], [14.4, y + 0.7, 28.35], [24, y - 0.7, 26.65], [24, y + 0.7, 26.65], [14.4, y - 0.7, 27.6], [14.4, y + 0.7, 27.6], [24, y - 0.7, 25.9], [24, y + 0.7, 25.9]], BLACK); // long slots, as in the picture
  h.box(33.5, 0, 0.8, 20, 16, 6.2, BLACK); // grille
  for (const y of [-7.8, -5.2, -2.6, 0, 2.6, 5.2, 7.8]) h.box(33.9, y, 0.8, 1.2, 15.8, 6.6, HULL_D);
  h.box(33.8, 0, 1, 25.6, 22, 0.9, HULL); h.box(33.8, 0, 1, 25.6, 15, 1, HULL);
  h.bev(35, 0, 3.4, 29, 10.4, 3.8, HULL_D, 0.5); // bumper
  h.tube([37, -4, 12.4], [37, 4, 12.4], 1.6, 1.6, PAL.STEEL, 8); h.box(36.8, 0, 2, 9.6, 10.6, 0.9, DARK); h.tube([38.4, 0, 12.4], [39.4, 0, 11], 0.45, 0.45, PAL.GUN, 5); // winch and hook
  for (const s of both) {
    // ---- fenders and wheel arches ----
    h.hull([[12, s * 11.6, 20.8], [33.2, s * 11.6, 19.8], [12, s * 18.6, 20.8], [32.6, s * 17.6, 19.8], [12, s * 12, 27], [32, s * 12, 23.4], [12, s * 17, 25.4], [31.4, s * 16.4, 22.8]], HULL); // flared front fender
    h.hull([[11, s * 13, 12.6], [15.4, s * 13, 20.8], [11, s * 18.4, 12.6], [15.4, s * 18.6, 20.8], [11, s * 13, 21], [11, s * 18.6, 21]], HULL_D); // slope behind the front wheel
    h.hull([[-16.4, s * 13, 12.6], [-14, s * 13, 20.8], [-16.4, s * 18, 12.6], [-14, s * 18.2, 20.8], [-12, s * 13, 12.6], [-12, s * 17.6, 12.6]], HULL_D);
    h.box(-24, s * 17, 21, 3.2, 20.4, 1.3, HULL_D); // lip over the rear wheel
    h.box(-34.6, s * 13.8, 1.8, 6.4, 14, 7, HULL_D);
    // ---- front lights: round lamp in its ring, orange indicator on the fender ----
    h.tube([32.8, s * 14.4, 19.2], [34.4, s * 14.4, 19.2], 2.3, 2.3, HULL_D, 10); h.tube([34.4, s * 14.4, 19.2], [34.8, s * 14.4, 19.2], 1.7, 1.7, LAMP, 10);
    h.box(33.8, s * 14.4, 1.4, 0.4, 17.2, 4, DARK); // guard bar
    h.tube([30.4, s * 17, 21.8], [30.4, s * 17.8, 21.8], 1, 1, AMBER, 8); h.tube([32.6, s * 16.6, 16.4], [33.4, s * 16.6, 16.4], 1, 1, AMBER, 6);
    // ---- two armoured doors: seams, bolts, handle, hinges, window in its frame ----
    for (const [x0, x1] of [[-1.6, 9.8], [-15.4, -3]]) {
      const m = (x0 + x1) / 2, w = x1 - x0;
      h.box(m, s * 17.6, w, 0.6, 13.6, 12.6, x0 < -5 ? PANEL : HULL_L); // door plate
      const pane = (e, z0, z1, inn, out, col, xa = x0 + e, xb = x1 - e) => h.hull([[z0, inn], [z0, out], [z1, inn], [z1, out]].flatMap(([z, d]) => [[xa, s * (wy(z) + d), z], [Math.min(xb, fx(z) - e - 0.4), s * (wy(z) + d), z]]), col); // lies in the leaning wall; the front one is cut by the windscreen
      pane(0.6, 26.4, 34.6, 0, 0.8, HULL_D); pane(2, 27.8, 33.2, 0.75, 1.15, GLASS); // window frame, glass
      pane(0, 27.4, 33.4, 0.9, 1.5, HULL_D, m - 0.35 - (m > 0 ? 1.2 : 0), m + 0.35 - (m > 0 ? 1.2 : 0)); // the bar in the window
      for (const x of [x0 + 1, x1 - 1]) for (let z = 14.6; z < 25.6; z += 2.6) h.box(x, s * 18, 0.6, 0.4, z, 0.6, DARK); // rows of bolts
      for (let x = x0 + 3; x < x1 - 2; x += 2.6) h.box(x, s * 18, 0.6, 0.4, 14.4, 0.6, DARK);
      h.box(x0 + 2.8, s * 18.2, 2.8, 0.6, 22.8, 0.8, BLACK); h.tube([x0 + 3, s * 17.9, 20.4], [x0 + 3, s * 18.5, 20.4], 1, 1, HULL_D, 8); // handle and lock
      for (const z of [16.6, 23]) h.box(x1 + 0.2, s * 18, 1.4, 0.9, z, 1.8, HULL_D); // hinges
      h.box(x0 - 0.35, s * 17.5, 0.5, 0.3, 13, 13, DARK); // seam
    }
    h.box(-9.2, s * 18.05, 7.4, 0.3, 16.6, 3, sh.C); // the colour of the side
    h.box(4.6, s * 18.05, 4.6, 0.3, 16.6, 1.4, sh.T);
    h.box(-3, s * 17.8, 26, 2.2, 11.2, 1.6, DARK); // rock slider
    for (const x of [-13, -4, 5]) h.box(x, s * 18.6, 1.4, 0.7, 11, 2, HULL_D);
    h.tube([9.8, s * 17.4, 28], [11.6, s * 20.4, 28.6], 0.5, 0.5, BLACK, 5); h.tube([7.6, s * 15, 32], [11.6, s * 20.4, 31.6], 0.4, 0.4, BLACK, 5); h.bev(11.8, s * 20.8, 1.6, 3.8, 25.6, 7.4, BLACK, 0.4); h.box(10.9, s * 20.8, 0.3, 3, 26.4, 5.8, PAL.STEEL); // big mirror
    for (let x = -15; x <= 3; x += 3) h.box(x, s * 11.7, 0.7, 0.7, 36.8, 0.35, HULL_D); // bolts along the roof edge
    for (let k = 0; k < 5; k++) h.box(-19.6 - k * 3, s * 16.75, 0.6, 0.5, 25 - k * 0.1, 0.6, DARK);
    h.box(-24.6, s * 16.5, 7, 0.5, 21.9, 2.4, HULL_D); h.box(-24.6, s * 16.8, 5.8, 0.3, 22.4, 1.4, BLACK); // air vent over the rear wheel
    h.box(-35.8, s * 13.4, 0.8, 2.2, 21.4, 2.2, RED); h.box(-35.8, s * 13.4, 0.8, 2.2, 19.4, 1.4, AMBER); // tail lights
    h.box(-34.8, s * 16.8, 0.7, 6, 4.8, 9, RUB); h.box(-34.4, s * 16.8, 0.5, 6.2, 13.4, 0.8, PAL.STEEL); h.box(12.2, s * 16.6, 0.6, 5.6, 6, 6.6, RUB); // mud flaps
    h.box(37, s * 10.6, 1.8, 1.1, 11.4, 1.8, PAL.STEEL); h.box(-37.2, s * 9, 1.6, 1.1, 12, 1.8, PAL.STEEL); // shackles
    h.tube([24, s * 12.4, 10], [21.4, s * 11.4, 19], 0.9, 0.9, PAL.GUN, 6); h.tube([-22, s * 12.4, 10], [-24.6, s * 11.4, 19], 0.9, 0.9, PAL.GUN, 6); // dampers
    h.hull([[-14, s * 18.12, 13.6], [-2, s * 18.12, 13.6], [-11, s * 18.12, 16], [-14, s * 18.12, 16.6]], DUST); h.hull([[-0.6, s * 18.12, 13.6], [9, s * 18.12, 13.6], [9, s * 18.12, 16], [5, s * 18.12, 15]], DUST); // dust along the sills
    h.box(17.4, s * 17.7, 1.2, 0.5, 23, 2.6, BLACK); h.tube([12.6, s * 16.8, 26], [17.4, s * 17.6, 24], 0.35, 0.35, DARK, 4); // bonnet strap
    h.box(-15.6, s * 18.02, 1.4, 0.2, 21, 2, PAL.RUST); h.box(30, s * 16.9, 2, 0.6, 20.4, 0.6, PAL.RUST);
  }
  h.hull([[14, 16.9, 25], [22, 16.7, 24], [15, 15, 26], [21, 14.6, 25.2]], PATCH); h.hull([[-20, -16.9, 27], [-27, -15.6, 27], [-21, -15.9, 31], [-25, -15, 28.6]], PATCH); // repainted patches
  // ---- snorkel at the pillar, exhaust, stern with spare parts ----
  h.tube([12.6, 15.4, 24], [12.6, 15.4, 35], 2, 2, HULL_D, 10); h.disc(12.6, 15.4, 35, 1.6, 2.7, DARK, 10); h.disc(12.6, 15.4, 36.6, 0.6, 2, HULL_D, 10); h.box(12.6, 15.4, 4.6, 4.6, 28.6, 0.8, DARK);
  h.tube([-6, -13, 9.6], [-33, -13, 9.6], 1.1, 1.1, PAL.RUST, 6); h.tube([-33, -13, 9.6], [-37, -13, 9.6], 1.3, 1.3, BLACK, 6);
  h.bev(-36, 0, 2.6, 29, 11.4, 3, DARK, 0.4); // rear bumper
  h.box(-35.7, 0, 0.6, 21, 15, 9.4, HULL); for (const y of [-9, 0, 9]) h.box(-36.1, y, 0.5, 0.5, 15.4, 8.6, HULL_D); h.box(-36.3, 0, 0.6, 5, 22.6, 0.9, BLACK); // tailgate
  h.bev(-37.6, 6, 3.4, 5.4, 14.4, 8, PAL.OLIVE, 0.6); h.box(-37.6, 6, 1.6, 1.4, 22.3, 1, DARK); h.box(-37.6, 6, 3.6, 0.6, 17.6, 0.8, PAL.CANVAS); // jerrycan, strapped
  h.bev(-37.4, -5.6, 3, 9, 15, 5.4, PAL.CANVAS, 0.8); for (const y of [-8, -3.2]) h.box(-37.4, y, 3.2, 0.8, 14.9, 5.6, DARK); // rolled tarpaulin
  h.disc(-31.6, 12.6, 28, 1.6, 1, DARK, 6); h.tube([-31.6, 12.6, 29.6], [-32.6, 12.6, 54], 0.24, 0.12, BLACK, 4); h.disc(-31.6, -12.6, 28, 1.4, 1, DARK, 6); h.tube([-31.6, -12.6, 29.4], [-32.2, -12.6, 46], 0.22, 0.12, BLACK, 4); // two whip antennas
  h.tube([-15, -9.6, 37.5], [-4, -9.6, 37.5], 0.6, 0.6, PAL.WOOD, 6); h.box(-13, -9.6, 1, 1.6, 36.8, 1.4, DARK); h.box(-6, -9.6, 1, 1.6, 36.8, 1.4, DARK); h.slab([-4, 0.4, -11, -8.2, 37.1], [-4, 0.4, -10.8, -8.4, 37.7], PAL.STEEL); // shovel on the roof
  h.bev(-13, 7, 5.6, 7, 36.8, 2.6, PAL.OLIVE_D, 0.4); h.box(-13, 7, 5.8, 0.7, 36.8, 2.8, DARK); // stowage box
  h.box(-12, 0, 5, 5, 36.8, 0.35, sh.D); // recognition panel in the side's shade
  for (const x of [23, -23]) { h.tube([x, -16, 10], [x, 16, 10], 1.4, 1.4, PAL.GUN, 6); h.disc(x, 0, 7.8, 4.4, 2.8, DARK, 8); }
  h.tube([-23, 0, 10.4], [23, 0, 10.4], 0.9, 0.9, PAL.STEEL, 6); // drive shaft
  h.flush(g, mat);

  const wheels = wheelSet(g, mat, S, both.flatMap((s) => [23, -23].map((x) => ({ x, y: s * 16.4, z: 10, r: 10 }))), (p) => {
    p.tube([0, -3.3, 0], [0, 3.3, 0], 10, 10, RUB, 16); p.tube([0, -3.7, 0], [0, 3.7, 0], 8.4, 8.4, RUB, 14); // tread and shoulder
    for (let k = 0; k < 32; k++) { const a = (k * Math.PI) / 16, y = k % 2 ? 1.5 : -1.5; p.tube([Math.cos(a) * 9.85, y - 1.9, Math.sin(a) * 9.85], [Math.cos(a + 0.07) * 9.85, y + 1.9, Math.sin(a + 0.07) * 9.85], 0.42, 0.42, BLACK, 4); } // lugs, left and right in turn
    p.tube([0, -3.8, 0], [0, 3.8, 0], 6, 6, DARK, 12); p.tube([0, -3.95, 0], [0, 3.95, 0], 5, 5, HULL_D, 12); p.tube([0, -4.4, 0], [0, 4.4, 0], 2.2, 2.2, DARK, 8);
    for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; for (const y of [-4.1, 4.1]) p.box(Math.cos(a) * 3.7, y, 0.8, 0.5, Math.sin(a) * 3.7 - 0.4, 0.8, BLACK); } // wheel bolts
  });

  // ---- the weapon station: nobody on the roof, everything turns together ----
  const tg = new THREE.Group();
  tg.position.set(OX * S, 0, 0);
  g.add(tg);
  const t = parts(S, OX);
  t.disc(OX, 0, 36.8, 1.2, 6.6, HULL_D, 14); for (let k = 0; k < 10; k++) { const a = (k * Math.PI) / 5; t.box(OX + Math.cos(a) * 5.8, Math.sin(a) * 5.8, 0.7, 0.7, 38, 0.4, DARK); } // ring with its bolts
  t.disc(OX, 0, 38, 2.6, 4, HULL, 12, 3.2); t.bev(OX, 0.6, 7, 10, 40.4, 1.6, HULL_D, 0.4); // pedestal and cradle
  t.tube([OX - 3, -3, 38.6], [OX - 5.4, -4.6, 42], 0.5, 0.5, BLACK, 5); // cable
  t.bev(OX - 1.4, 4.6, 15, 7.6, 42, 9, HULL, 0.35); // the square armoured ammunition box
  t.box(OX - 1.4, 4.6, 15.5, 8.1, 50, 0.7, HULL_L); for (const x of [-7.4, 4.6]) t.box(OX + x, 8.6, 1, 0.5, 49, 1.8, DARK); // lid and its latches
  t.box(OX + 1.6, 8.5, 3.4, 0.2, 44.8, 3.8, BLACK); t.box(OX + 1.6, 8.62, 2, 0.1, 46, 1.4, HULL_L); // black plate, as in the picture without its lettering
  t.tube([OX - 4.4, 8.3, 46.8], [OX - 4.4, 8.6, 46.8], 1.9, 1.9, HULL_D, 12); t.tube([OX - 4.4, 8.6, 46.8], [OX - 4.4, 8.68, 46.8], 1.4, 1.4, HULL, 12); // round cover
  t.box(OX - 1.4, 8.55, 13, 0.25, 42.7, 0.9, sh.C); // the colour of the side on the station
  for (const x of [-8, 5.2]) for (const z of [43, 48.8]) t.box(OX + x, 8.5, 0.6, 0.4, z, 0.6, DARK);
  t.bev(OX - 1, -5.4, 9, 2.4, 42, 7, HULL_D, 0.3); t.box(OX - 1, -6.7, 6, 0.4, 43.4, 4, DARK); // arm on the other side
  t.bev(OX + 10, 4.8, 5.4, 5.8, 42.6, 6.4, HULL_D, 0.4); t.box(OX + 6.6, 4.8, 2, 3, 44, 2.6, DARK); // sensor block
  t.tube([OX + 12.6, 6.2, 46.8], [OX + 13.2, 6.2, 46.8], 1.3, 1.3, BLACK, 10); t.tube([OX + 13.2, 6.2, 46.8], [OX + 13.3, 6.2, 46.8], 1, 1, GLASS, 10); t.box(OX + 12.9, 3.5, 0.6, 1.8, 45.4, 2.4, GLASS); t.box(OX + 12.6, 4.8, 2, 6, 49, 0.4, DARK); t.box(OX + 12.8, 5.6, 0.5, 2.4, 43.2, 1.2, BLACK);
  t.flush(tg, mat);
  const bg = new THREE.Group();
  tg.add(bg);
  const b = parts(S, OX);
  heavyMG(b, OX + 3, OX + 36, -1.6, 51.2, { style: 'm2', grips: false }); // an M2 in real proportions in the remote station (Bene 01.01.2027)
  b.bev(OX + 9, -1.6, 6, 4.4, 47.4, 2.6, HULL_D, 0.3); for (const s of both) b.box(OX + 10, -1.6 + s * 1.9, 3, 0.5, 49.6, 2.8, HULL_D); // cradle with its cheeks
  const arc = [[2.6, 50.6], [1.6, 53.6], [-0.6, 55.6], [-1.8, 53.4]]; // the belt, over the rim of the box and down into the receiver
  for (const x of [-1.2, 1]) for (let k = 0; k < 3; k++) b.hull([0, 1].flatMap((i) => { const [y, z] = arc[k + i]; return [[OX + x - 0.9, y, z], [OX + x + 0.9, y, z], [OX + x - 0.9, y, z + 0.9], [OX + x + 0.9, y, z + 0.9], [OX + x, y + 0.5, z + 0.4]]; }), k === 1 ? PAL.BRASS : BLACK);
  b.flush(bg, mat);

  const pose = (u, time, m) => { if (!PERF.on) wheels.roll((m && m.dist) || 0); };
  return { tg, bg, ec: 1, es: 0, pose };
}
