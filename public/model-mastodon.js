// model-mastodon.js - the heavy tank "Mastodon", after the coming Leopard 3 concepts: long low hull with seven road wheels a side,
// flat unmanned turret with an arrow-shaped front and a long bustle, a very large smoothbore with a muzzle brake, and the urban
// kit of the Iraq war: slat cage at the back, add-on blocks on the flanks, a ram with two tusks, protection launchers.
// Same parts and the same interface as buildTank (model-tank.js). Units are field units: x forward, y sideways, z height.
import * as THREE from 'three';
import { collector, camo } from './model-tank.js';

const GREY = '#8f969b', LIGHT = '#c6cbca', PLATE = '#6f777c', DARK = '#282c2e', BLACK = '#141617', ROLL = '#3a4043', HUB = '#687277', LAMP = '#e8e1c0', GLASS = '#c8501e';

export function buildMastodon({ g, mat, S, sh }) {
  const pal = [sh.C, sh.T, sh.D];
  const h = collector(S);
  // ---- hull: deep V-nose, long glacis ----
  h.prism([[-35, 5], [-35, 15], [15, 15], [36, 9], [36, 6.5], [31, 4]], -15.5, 15.5, GREY);
  h.prism([[15, 15], [36, 9], [36, 8], [16, 13.8]], -15.5, 15.5, LIGHT);
  for (const s of [-1, 1]) h.prism([[17, 14.6], [30, 10.9], [30, 12.6], [18, 16.2]], s < 0 ? -13 : 2.5, s < 0 ? -2.5 : 13, PLATE); // two thick glacis plates
  h.box(-23, 0, 20, 24, 15, 0.5, DARK); // engine deck
  for (let i = 0; i < 8; i++) h.box(-31 + i * 2.3, 0, 0.8, 22, 15.5, 0.4, BLACK);
  for (const s of [-1, 1]) { h.tube(-39, -34, s * 9, 11, 2.2, BLACK); h.box(31.5, s * 12.5, 2, 3.4, 10.6, 1.8, LAMP); h.box(24, s * 6, 3, 2.4, 13.2, 1, BLACK); }
  // the ram under the nose with its two tusks
  h.prism([[34, 1.5], [40, 3], [40, 7.5], [35, 7.5]], -17, 17, ROLL);
  for (const s of [-1, 1]) { h.prism([[39, 2.2], [49, 3.2], [46, 4.4], [39, 6.4]], s < 0 ? -15 : 11.5, s < 0 ? -11.5 : 15, BLACK); h.box(36.5, s * 6, 2.5, 2, 7.5, 2.6, DARK); }
  camo(h, 111, pal, 'top', -35, 14, -15.5, 15.5, 15.55);

  // ---- tracks, wheels, skirts and add-on blocks ----
  for (const s of [-1, 1]) {
    const side = (a, b) => (s < 0 ? [-b, -a] : [a, b]);
    h.prism([[-37, 0.4], [-37, 10], [-33, 12.4], [33, 12.4], [39, 7.5], [39, 2.6], [34, 0.4]], ...side(15.5, 23), ROLL);
    for (let i = 0; i < 7; i++) { const x = -27 + i * 9.2; h.wheel(x, 5, 4.6, ...side(23, 25), DARK); h.wheel(x, 5, 1.9, ...side(25, 25.7), HUB); }
    h.wheel(-33.5, 6, 5.4, ...side(21.5, 25), BLACK); h.wheel(34.5, 5.2, 4.6, ...side(21.5, 25), BLACK);
    for (let i = 0; i < 6; i++) { // six heavy skirt modules with gaps, standing off the tracks
      const x0 = -31 + i * 10.6;
      h.box(x0 + 5, s * 26, 9.8, 2.2, 7.6, 6.6, GREY);
      h.box(x0 + 5, s * 27.4, 7.6, 1, 8.8, 4, PLATE);
      camo(h, 131 + i * 9 + (s > 0 ? 70 : 0), pal, 'side', x0 + 0.2, x0 + 9.8, 7.6, 14.2, 0, s * 28);
    }
    h.box(34, s * 21, 9, 9, 12.4, 1.2, LIGHT); h.box(-31, s * 21.5, 9, 7, 12.6, 4.2, DARK); // mudguard, stowage box
  }
  // slat cage round the back
  for (let z = 6; z <= 16; z += 2.4) { h.box(-42, 0, 0.9, 56, z, 0.7, BLACK); for (const s of [-1, 1]) h.box(-35, s * 28.2, 14, 0.9, z, 0.7, BLACK); }
  for (let y = -28; y <= 28; y += 7) h.box(-42, y, 1.2, 1.2, 5.5, 11.6, ROLL);
  h.flush(g, mat);

  // ---- turret ----
  const tg = new THREE.Group();
  tg.position.set(-4 * S, 0, 0);
  g.add(tg);
  const t = collector(S, -4);
  t.box(-4, 0, 26, 30, 15, 2, DARK); // turret ring
  t.prism([[-22, 17], [-22, 25], [-8, 27], [6, 26], [22, 20.5], [22, 17]], -12.5, 12.5, GREY);
  for (const s of [-1, 1]) {
    const side = (a, b) => (s < 0 ? [-b, -a] : [a, b]);
    t.prism([[-6, 17], [-6, 25.6], [8, 24.6], [27, 19], [27, 17]], ...side(12.5, 18), PLATE); // arrow-shaped cheeks
    t.prism([[8, 24.6], [27, 19], [27, 18.2], [8, 23.4]], ...side(12.5, 18), LIGHT);
    t.prism([[-6, 17], [-6, 24], [6, 23], [18, 17]], ...side(18, 21), GREY);
    camo(t, 151 + (s > 0 ? 5 : 0), pal, 'side', -6, 8, 17.4, 23, 0, s * 21.1);
    for (let i = 0; i < 5; i++) t.box(-19 + i * 2.6, s * 14, 1.8, 2.4, 23, 2.6, DARK); // smoke and interceptor tubes
    t.box(-13, s * 14.4, 16, 4, 17.5, 5.5, ROLL);
    t.box(3, s * 17.5, 5, 3.4, 24.4, 3.2, DARK); t.box(5.8, s * 17.5, 0.6, 2.6, 25, 1.8, BLACK); // protection sensors
  }
  t.box(-27, 0, 11, 24, 18, 7, GREY); t.box(-27, 0, 12, 25, 21, 1, BLACK); // ammunition bustle
  for (const y of [-8, 0, 8]) t.box(-32.8, y, 0.6, 5, 19, 5, DARK); // blow-off panels
  camo(t, 171, pal, 'top', -22, -8, -12, 12, 27.05);
  camo(t, 177, pal, 'top', -32, -22.5, -12, 12, 25.05);
  t.box(-2, 6, 4.6, 4.6, 26.4, 3.6, DARK); t.box(-2, 6, 5.4, 5.8, 30, 3, ROLL); t.box(0.8, 6, 0.6, 3.6, 30.6, 1.8, GLASS); // panoramic sight
  t.box(-10, -5.5, 5, 5, 27, 2, DARK); t.box(-10, -5.5, 8, 4.4, 29, 3, ROLL); t.tube(-6, 6, -5.5, 30.6, 0.8, BLACK); t.box(-10, -9, 5, 2.6, 29, 2.8, PLATE); // remote heavy machine gun
  t.box(8, -7, 4, 4, 25, 1.4, BLACK); // gunner's optics
  t.box(-20, 9, 0.6, 0.6, 27, 22, BLACK); t.box(-30, -10, 0.6, 0.6, 25, 27, BLACK); // antennas
  t.flush(tg, mat);

  // ---- the gun: long, thick, with a slotted muzzle brake (slides far back when it fires) ----
  const bg = new THREE.Group();
  tg.add(bg);
  const b = collector(S, -4);
  b.box(25, 0, 7, 11, 17.4, 7.6, ROLL); b.box(29, 0, 3, 8.4, 18.2, 6, DARK); // mantlet
  b.tube(30, 72, 0, 21.2, 1.9, DARK);
  b.tube(30, 40, 0, 21.2, 2.9, PLATE); // thermal sleeve
  b.tube(48, 56, 0, 21.2, 2.8, ROLL); // bore evacuator
  for (const x of [41, 46, 58, 63]) b.tube(x, x + 1.2, 0, 21.2, 2.3, BLACK);
  b.box(74.5, 0, 7, 6.4, 18.6, 5.2, BLACK); // muzzle brake
  for (const x of [73, 76]) for (const s of [-1, 1]) b.box(x, s * 3.3, 1.6, 0.5, 19.6, 3.2, HUB);
  b.tube(78, 79, 0, 21.2, 1.5, BLACK);
  b.flush(bg, mat);
  return { tg, bg, ec: 1, es: 0 };
}
