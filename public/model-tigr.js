// model-tigr.js - the "Tigr" (Tier II, Krasny Vektor), after Bene's picture of a GAZ Tigr: a tall armoured four-wheel jeep in grey-green camouflage
// with a sloped bonnet, a tube bull bar, two windscreens, a snorkel, smoke tubes on the roof corners and a gunner with a heavy machine gun in the
// roof hatch. The hatch ring, gunner and gun turn to the target (tg), the gun kicks (bg).
// Units: field units as in model-btr.js, x forward, y sideways, z height, drawn at SIZE.
import * as THREE from 'three';
import { parts, wheelSet } from './model-parts.js';
import { PERF } from './perf.js';

const HULL = '#8b9180', HULL_L = '#9da28f', HULL_D = '#6a705f', CAMO = '#4b5045', DARK = '#2b2d28', BLACK = '#151617', RUB = '#242426';
const GLASS = '#31434a', LAMP = '#ffe7b0', AMBER = '#d98a2a', TAN = '#b9a67e', SKIN = '#c99a78', BOX = '#4d5436';
const SIZE = 0.52, both = [-1, 1], OX = -4;

export function buildTigr({ g, mat, S, sh }) {
  S *= SIZE;
  const h = parts(S);
  // ---- chassis and body: low sloped bonnet, tall cab with a slightly drawn-in roof ----
  for (const s of both) h.box(0, s * 8, 62, 4, 12, 4, DARK);
  h.hull([[10, -15, 14], [10, 15, 14], [33, -13, 14], [33, 13, 14], [10, -14, 29], [10, 14, 29], [31, -11, 23.6], [31, 11, 23.6], [34, -12, 21], [34, 12, 21]], HULL); // bonnet
  h.bev(21, 0, 13, 12, 26, 2.2, HULL_L, 0.9); // air scoop on the bonnet
  h.hull([-34, 12].flatMap((x, k) => both.flatMap((s) => [[x, s * 17, 13], [x, s * 17, 30], [k ? x - 5 : x + 1, s * 13.6, 43]])), HULL); // cab
  h.box(-13, 0, 40, 22, 42.6, 0.8, HULL_D); // roof plate
  for (const s of both) { // camouflage patches, side windows, door seam, mirrors
    h.hull([[-28, s * 17.15, 15], [-19, s * 17.15, 17], [-22, s * 17.15, 27], [-30, s * 17.15, 25]], CAMO);
    h.hull([[-6, s * 17.15, 14], [6, s * 17.15, 14], [3, s * 17.15, 24], [-1, s * 17.15, 30], [-9, s * 17.15, 21]], CAMO);
    h.hull([[14, s * 14.6, 17], [26, s * 13.9, 18], [21, s * 14.2, 24], [13, s * 14.7, 23]], CAMO);
    for (const [x, w] of [[2, 9], [-12, 8], [-25, 8]]) { h.box(x, s * 16.1, w + 1.4, 0.5, 31.6, 7.4, HULL_D); h.box(x, s * 16.4, w, 0.4, 32.4, 5.8, GLASS); }
    h.box(-4.4, s * 17.1, 0.5, 0.3, 15, 15, DARK);
    h.box(-18, s * 17.3, 9, 0.3, 24, 3, sh.C); // the colour of the side
    h.tube([12, s * 16, 34], [14.5, s * 21, 34], 0.5, 0.5, BLACK, 4); h.box(14.5, s * 21.4, 1.6, 2.6, 29, 9, BLACK);
    h.bev(21, s * 17, 18, 5, 21, 2.4, HULL_D, 0.6); h.bev(-21, s * 17.6, 19, 4.4, 21, 2.4, HULL_D, 0.6); // wheel arches
    h.box(-1, s * 18, 20, 3.4, 9.6, 1.4, DARK); // step
    h.tube([33, s * 9, 19], [35, s * 9, 19], 2.1, 2.1, BLACK, 8); h.tube([35, s * 9, 19], [35.4, s * 9, 19], 1.5, 1.5, LAMP, 8);
    h.tube([34, s * 12, 19.6], [34.9, s * 12, 19.6], 0.9, 0.9, AMBER, 6);
    for (const x of [-27, 7]) for (const d of [0, 2.6]) h.tube([x + d, s * 12, 42.6], [x + d + (x > 0 ? 3 : -3), s * 13.5, 47], 1.2, 1.2, DARK, 8); // smoke tubes
    h.box(-13, s * 13.4, 30, 0.6, 44.6, 0.6, BLACK); // roof rail
    h.tube([35, s * 8, 12], [38.6, s * 8, 14], 0.9, 0.9, DARK, 6); h.tube([38.6, s * 8, 14], [38.6, s * 8, 23], 0.9, 0.9, DARK, 6); h.tube([38.6, s * 8, 23], [34, s * 13.6, 23], 0.9, 0.9, DARK, 6); // bull bar
  }
  for (const y of [-6.4, 6.4]) { // the two windscreens
    h.hull([[12.4, y - 6, 30.4], [12.4, y + 6, 30.4], [8, y - 5.6, 40.8], [8, y + 5.6, 40.8], [11.4, y - 6, 30.4], [11.4, y + 6, 30.4], [7, y - 5.6, 40.8], [7, y + 5.6, 40.8]], GLASS);
  }
  h.box(34.2, 0, 1.4, 14, 16, 6, BLACK); // grille
  for (const z of [17.4, 19, 20.6]) h.box(35, 0, 0.3, 13, z, 0.5, HULL_D);
  for (const z of [14, 23]) h.tube([38.6, -8, z], [38.6, 8, z], 0.9, 0.9, DARK, 6);
  h.box(34, 0, 3, 30, 10, 3.6, DARK); // bumper
  h.tube([11, 15.6, 27], [8, 15.4, 46], 1.3, 1.3, HULL_D, 8); h.bev(8.6, 15.4, 4, 3.4, 46, 2, HULL, 0.5); // snorkel
  h.tube([9, -9, 42.6], [9, -9, 45], 0.8, 0.8, DARK, 6); h.tube([8.2, -9, 46.4], [10.4, -9, 46.4], 2, 2, DARK, 8); h.tube([10.4, -9, 46.4], [10.8, -9, 46.4], 1.6, 1.6, LAMP, 8); // search light
  h.box(-35, 0, 1, 22, 17, 12, HULL_D); // rear door
  h.flush(g, mat);

  const wheels = wheelSet(g, mat, S, both.flatMap((s) => [21, -21].map((x) => ({ x, y: s * 17, z: 10, r: 10 }))), (p) => {
    p.tube([0, -3.4, 0], [0, 3.4, 0], 10, 10, RUB, 14); p.tube([0, -3.6, 0], [0, 3.6, 0], 5.4, 5.4, HULL_D, 10); p.tube([0, -4.2, 0], [0, 4.2, 0], 1.8, 1.8, DARK, 6);
    for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6; p.tube([Math.cos(a) * 9.7, -3.1, Math.sin(a) * 9.7], [Math.cos(a) * 9.7, 3.1, Math.sin(a) * 9.7], 0.9, 0.9, BLACK, 4); }
  });

  // ---- the hatch: ring, gunner and machine gun turn together ----
  const tg = new THREE.Group();
  tg.position.set(OX * S, 0, 0);
  g.add(tg);
  const t = parts(S, OX);
  t.disc(OX, 0, 43.4, 1.6, 7.6, HULL_D, 12);
  t.bev(OX - 3.4, 0, 5, 8.4, 45, 7, TAN, 1.4); // torso
  t.box(OX - 1.2, 0, 1.4, 6.4, 46, 4.4, BOX); // vest
  t.bev(OX - 3.2, 0, 4, 4.4, 52, 3.8, SKIN, 0.8); t.bev(OX - 3.4, 0, 5.2, 5.6, 54.6, 2.8, TAN, 1.4); t.box(OX - 1.1, 0, 0.3, 4, 53.4, 1.1, BLACK); // head, helmet, goggles
  for (const s of both) t.tube([OX - 2.6, s * 4, 50], [OX + 3.6, s * 1.4, 49.4], 1.2, 1, TAN, 6); // arms
  t.tube([OX + 5, 0, 44.6], [OX + 5, 0, 50], 1, 1, DARK, 6); // pintle
  t.flush(tg, mat);
  const bg = new THREE.Group();
  tg.add(bg);
  const b = parts(S, OX);
  b.box(OX + 6, 0, 10, 2.6, 49, 3.2, DARK);
  b.tube([OX + 11, 0, 50.8], [OX + 27, 0, 50.8], 0.8, 0.7, BLACK, 8); b.tube([OX + 27, 0, 50.8], [OX + 29.6, 0, 50.8], 1.2, 1.2, DARK, 8);
  b.tube([OX + 11, 0, 49.4], [OX + 20, 0, 49.4], 0.45, 0.45, BLACK, 6);
  b.box(OX + 5, -3.4, 5, 3.6, 47.6, 4.4, BOX); // ammunition box
  b.flush(bg, mat);

  const pose = (u, time, m) => { if (!PERF.on) wheels.roll((m && m.dist) || 0); };
  return { tg, bg, ec: 1, es: 0, pose };
}
