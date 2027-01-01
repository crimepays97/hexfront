// model-lobster.js - the heavy breakthrough tank "Lobster" (Tier IV), after Bene's concept sheet: a long, very broad hull of bolted
// armour blocks, four claw prongs as a ram at the bow, skirt blocks with a hooked spur, eight road wheels a side, a faceted turret far
// back with Krasny Vektor's emblem on its flanks and a long sleeved gun. In the game the Aegis flame tank `lob`: the jet comes out of the muzzle of that gun.
// Look at it: /gallery.html?k=lob,mas&true=1
// Units are field units: x forward, y sideways, z height. Same interface as buildTank: { tg, bg, ec, es, pose }.
import * as THREE from 'three';
import { parts, wheelSet, trackSet, sand } from './model-parts.js';
import { PERF } from './perf.js';
import * as KIT from './model-kit.js';

const HULL = '#343a42', BLOCK = '#48505a', BARE = '#98a2ad', DARK = '#24282d', BLACK = '#121315', TRACK = '#2c3035', CLEAT = '#4b525a'; // anthracite metallic (Bene 23.12.2026)
const RUB = '#1c1c1d', RUST = '#565c63', LAMP = '#ffd98a', GLASS = '#c9932e', WHITE = '#e6e1d6';
const SIZE = 0.648;

const both = [-1, 1];
/** a block between the sides ya and yb (mirrored by s), side profile [[x, z], ...] */
const side = (p, s, pts, ya, yb, col) => p.profile(pts, s * ya, s * yb, col);

/** One prong of the ram: a long wedge from the bow to a down-turned point, armour plates on its back, teeth underneath. */
function prong(p, s, yc, w, tip, high, col, plate) {
  const q = (x, z, half) => [[x, s * (yc - half), z], [x, s * (yc + half), z]], h = w / 2;
  p.hull([...q(27, 5, h), ...q(27, high, h), ...q(43, high - 1.5, h), ...q(43, 6, h)], col); // the root
  p.hull([...q(43, 7, h * 0.95), ...q(43, high - 1.5, h * 0.95), ...q(tip - 9, 7.5, h * 0.6), ...q(tip - 9, 3, h * 0.6)], col); // the jaw
  p.hull([...q(tip - 9, 3, h * 0.6), ...q(tip - 9, 7.5, h * 0.6), ...q(tip, 1.6, 0.45), ...q(tip - 1.5, 1.2, 0.45)], BLOCK); // the point
  p.hull([...q(29, high, h * 0.55), ...q(29, high + 1.3, h * 0.4), ...q(42, high - 1.4, h * 0.55), ...q(42, high - 0.1, h * 0.4)], plate); // back plates
  p.hull([...q(44, high - 1.4, h * 0.4), ...q(44, high - 0.2, h * 0.28), ...q(tip - 10, 7.6, h * 0.34), ...q(tip - 10, 8.6, h * 0.22)], plate);
  for (const x of [29, 34, 39]) for (const k of both) p.box(x, s * (yc + k * (h + 0.15)), 1, 0.4, high - 4, 1, BARE); // bolts
  for (let i = 0; i < 3; i++) { const x = 45 + i * 4.4, z = 6.4 - i * 1.25; p.hull([...q(x - 1.3, z, h * 0.35), ...q(x + 1.3, z - 0.3, h * 0.35), [x + 0.9, s * yc, z - 2.6]], BARE); } // teeth
}

/** The emblem of Krasny Vektor on a turret flank, after its logo (factions.js, 64 x 64): the shield, the star and the arrow under it.
 *  face(u, v, lift) gives the 3D point of the flank at u along x, v up; s mirrors it so it reads the same way on both sides. */
function emblem(p, face, s) {
  const K = 0.175, at = ([x, y]) => [s * (x - 32) * K, 2.2 + (32 - y) * K]; // above the twin barrels of the side pods
  const poly = (pts) => p.hull([...pts.map(([u, v]) => face(u, v, 0.1)), ...pts.map(([u, v]) => face(u, v, 0.55))], WHITE);
  const bar = (a, b) => { const [u0, v0] = at(a), [u1, v1] = at(b), dx = u1 - u0, dy = v1 - v0, L = Math.hypot(dx, dy), nx = (-dy / L) * 0.36, ny = (dx / L) * 0.36; poly([[u0 + nx, v0 + ny], [u0 - nx, v0 - ny], [u1 - nx, v1 - ny], [u1 + nx, v1 + ny]]); };
  const shield = [[32, 3], [56, 17], [56, 47], [32, 61], [8, 47], [8, 17]];
  shield.forEach((q, i) => bar(q, shield[(i + 1) % 6]));
  const star = [[32, 14], [36.4, 23.2], [46.5, 24.5], [39.1, 31.5], [41, 41.5], [32, 36.5], [23, 41.5], [24.9, 31.5], [17.5, 24.5], [27.6, 23.2]];
  poly([1, 3, 5, 7, 9].map((i) => at(star[i]))); // the heart of the star, then its five points
  for (let i = 0; i < 10; i += 2) poly([star[i], star[(i + 9) % 10], star[(i + 1) % 10]].map(at));
  bar([15, 52], [49, 52]); bar([44, 47], [50, 52]); bar([50, 52], [44, 57]); // the arrow
}

const ax = (s, a, b) => [[0, s * a, 0], [0, s * b, 0]];
function roadDraw(p) {
  if (!PERF.on) { for (const s of both) p.at(0, s * 25.4, 0, 0, () => KIT.roadWheel(p, 4.4, 8.2, BLOCK)); return; }
  for (const s of both) {
    p.tube(...ax(s, 21, 29.4), 4.4, 4.4, RUB, 12); p.tube(...ax(s, 29.4, 29.9), 3.4, 3.4, BARE, 12); p.tube(...ax(s, 29.9, 30.8), 1.5, 1.5, DARK, 8);
    for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; p.tube([Math.cos(a) * 2.4, s * 29.9, Math.sin(a) * 2.4], [Math.cos(a) * 2.4, s * 30.3, Math.sin(a) * 2.4], 0.4, 0.4, BARE, 4); }
  }
}
function cogDraw(p) {
  if (!PERF.on) { for (const s of both) p.at(0, s * 25.6, 0, 0, () => KIT.sprocket(p, 5.3, 6.4, BLOCK, 11)); return; }
  for (const s of both) {
    p.tube(...ax(s, 22, 29), 4.6, 4.6, DARK, 12); p.tube(...ax(s, 29, 30.6), 1.8, 1.8, BARE, 8);
    for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5; p.tube([0, s * 28, 0], [Math.cos(a) * 5.6, s * 28, Math.sin(a) * 5.6], 0.7, 0.4, BLOCK, 4); }
  }
}
function linkDraw(p) {
  if (!PERF.on) return KIT.trackLink(p, 10, TRACK, CLEAT, 1.25);
  p.box(0, 0, 2.3, 10, -0.1, 0.7, CLEAT);
  for (const s of both) p.box(0, s * 4.6, 1.8, 1, -1.3, 1.6, TRACK);
}

export function buildLobster({ g, mat, S, sh }) {
  S *= SIZE;
  const h = parts(S);
  // ---- hull: belly, deck and the sloped bow between the prongs ----
  h.slab([-46, 26, -18, 18, 2.8], [-50, 32, -18, 18, 9], DARK);
  h.slab([-50, 32, -18, 18, 9], [-48, 26, -18, 18, 20], HULL);
  h.slab([24, 34, -4, 4, 6], [22, 28, -4, 4, 18], DARK); // the recess between the inner claws
  for (const z of [8, 11, 14]) h.box(32.5 - (z - 6) * 0.45, 0, 1, 7, z, 1.1, BARE);

  // ---- the ram: two long outer claws, two shorter inner ones with the headlights ----
  for (const s of both) {
    prong(h, s, 24, 11, 68, 17, HULL, sh.C);
    prong(h, s, 10.5, 9, 60, 19, BLOCK, BARE);
    h.box(42.4, s * 10.5, 1.6, 6.4, 13.4, 3.4, DARK); // lamp housing
    for (const k of both) h.box(43.3, s * 10.5 + k * 1.6, 0.6, 2.1, 14.2, 1.7, LAMP);
    h.box(36, s * 10.5, 5, 3, 20, 1.2, sh.D);
  }

  // ---- fenders and the skirt of armour blocks, the hooked spur ahead of the wheels ----
  for (const s of both) {
    side(h, s, [[-50, 17], [-50, 19], [28, 19], [32, 17]], 17.5, 29, HULL);
    const blocks = [[14, 27, 7, 19.5, sh.C], [1, 13, 13, 21.5, BLOCK], [-12, 0, 14, 20.5, HULL], [-24, -13, 14, 22, sh.C], [-37, -25, 14, 21, BLOCK], [-50, -38, 13, 23.5, HULL]];
    blocks.forEach(([x0, x1, z0, z1, col], i) => {
      side(h, s, [[x0, z0 + 1.2], [x0 + 1.2, z0], [x1 - 1.2, z0], [x1, z0 + 1.2], [x1, z1 - 1], [x1 - 1, z1], [x0 + 1, z1], [x0, z1 - 1]], 27, 31, col);
      h.box((x0 + x1) / 2, s * 31.2, (x1 - x0) * 0.62, 0.6, z0 + 2.4, (z1 - z0) * 0.45, i % 2 ? BARE : BLOCK); // the plate bolted on top
      for (const x of [x0 + 1.6, x1 - 1.6]) for (const z of [z0 + 1.6, z1 - 2.4]) h.box(x, s * 31.3, 0.9, 0.5, z, 0.9, DARK);
      h.box((x0 + x1) / 2, s * 24, x1 - x0 - 1.5, 7, 19, 1.4 + (i % 3) * 0.5, i % 2 ? HULL : BLOCK); // deck lids
    });
    side(h, s, [[16, 14], [27, 15], [29, 9], [22, 9]], 31, 33, sh.D); // the spur: root ...
    side(h, s, [[22, 9], [29, 9], [36, 3], [33, 3]], 31.2, 32.6, BARE); // ... and hook
    h.box(27.5, s * 27.5, 3, 4, 19.4, 2, DARK); h.box(29.1, s * 27.5, 0.4, 2.6, 20, 0.9, LAMP);
    h.box(-10, s * 17, 6, 3, 20, 2, sh.C); h.box(-7, s * 17, 0.4, 2, 20.6, 0.8, LAMP);
    h.tube([-49, s * 10, 16], [-55, s * 10, 18], 2, 2.3, RUST, 8); h.tube([-55, s * 10, 18], [-55.6, s * 10, 18.2], 1.5, 1.5, BLACK, 8); // exhausts
  }
  // ---- engine deck and the raised armour at the stern ----
  for (let x = -46; x < -33; x += 2.4) h.box(x, 0, 1.2, 22, 20, 1.4, DARK);
  for (const s of both) { h.bev(-42, s * 17, 12, 9, 20, 6, BLOCK, 1); h.box(-42, s * 17, 8, 6, 26, 0.8, sh.D); h.box(-31, s * 15, 7, 6, 20, 2.6, HULL); }
  h.box(-50, 0, 1.6, 30, 9, 9, DARK);
  // the deck in overlapping armour segments
  for (const s of both) for (const [x, y, L, W, t, col] of [[18, 9, 11, 15, 1.6, BLOCK], [6, 10, 11, 14, 2.6, sh.D], [19, 0, 9, 3, 2.6, BARE], [-33, 7, 8, 10, 2.2, BLOCK]]) {
    h.bev(x, s * y, L, W, 20, t, col, 0.7);
    for (const k of both) h.box(x + k * (L / 2 - 1.2), s * y, 0.8, 0.8, 20 + t, 0.4, DARK);
  }
  // scratches down to bare steel and rust, on the deck lids and the skirt
  let seed = 4711; const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 150; i++) {
    const x = -48 + rnd() * 72, s = rnd() < 0.5 ? -1 : 1, col = rnd() < 0.55 ? BARE : RUST, L = 0.6 + rnd() * 2.2;
    if (i % 2) h.box(x, s * 31.05, L, 0.25, 14.5 + rnd() * 4.5, 0.4 + rnd() * 0.8, col);
    else h.box(x, s * (3 + rnd() * 14), L, 0.5 + rnd(), 20, 0.12 + rnd() * 0.1, col);
  }
  h.flush(g, mat);
  KIT.detail(g, mat, S, 0, 'lob-detail', sh, (p) => {
    for (const s of both) {
      for (const [x0, x1, z1] of [[14, 27, 19.5], [1, 13, 21.5], [-12, 0, 20.5], [-24, -13, 22], [-37, -25, 21], [-50, -38, 23.5]]) {
        KIT.rivets(p, [x0 + 2, s * 31.05, z1 - 0.8], [x1 - 2, s * 31.05, z1 - 0.8], 7, [0, s, 0], BARE, 0.4);
        KIT.weld(p, [x0 + 1, s * 27.2, z1 + 0.05], [x1 - 1, s * 27.2, z1 + 0.05], '#59616b', 0.5);
      }
      KIT.chips(p, 'side', -48, 25, 14.6, 17, s * 31.1, 40, [BARE, '#6d757e', '#1b1e22'], 95 + s, 1.3);
      KIT.tools(p, -36, -16, s * 16.6, 22.4, s);
      KIT.cable(p, [[31, s * 16.6, 18.6], [16, s * 19, 21.4], [-8, s * 18.6, 21.4], [-30, s * 16, 21.2]], '#4a4640', 0.7);
      KIT.chain(p, [46, s * 15, 17], [46, s * 19, 16], 4, 12); KIT.chain(p, [31, s * 6, 18], [42, s * 10.5, 17], 3, 12);
      for (const k of both) KIT.headlight(p, 43.8, s * 10.5 + k * 1.6, 15.1, 1.25, DARK, false);
      p.tube([43.6, s * 7.6, 17.6], [45.4, s * 13.4, 17.6], 0.45, 0.45, BLACK, 6); for (const y of [7.6, 10.5, 13.4]) p.tube([45, s * y, 17.6], [44.6, s * y, 12.6], 0.35, 0.35, BLACK, 6); // lamp guard
      KIT.tailLight(p, -51, s * 13.4, 12);
      KIT.jerrycan(p, -52.4, s * 6, 10, Math.PI / 2, s > 0 ? '#3f464e' : '#7c2a22', 1.6);
      p.tube([-55.6, s * 10, 18.2], [-56.4, s * 10, 18.5], 2.6, 2.4, '#565c63', 12);
    }
    KIT.spareLinks(p, 8, 17.6, 20, 3, 3.6, 1);
    KIT.grille(p, -40, 0, 21.6, 13, 18, 10);
    KIT.hatch(p, 12, -4.4, 20, 3.4, HULL); KIT.hatch(p, 12, 4.4, 20, 3.4, HULL);
    for (const y of [-6, -2.4, 2.4, 6]) KIT.periscope(p, 17.4, y, 20, 0, BLOCK);
    KIT.chips(p, 'top', -30, 24, -15, 15, 20.05, 44, [BARE, '#6d757e', '#1b1e22'], 97, 1.3);
  });

  // ---- running gear: track loops, eight road wheels, sprocket in front, idler behind ----
  const arc = (cx, cz, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + r * Math.cos(a), cz + r * Math.sin(a)]; });
  const SX = 25, IX = -44, CZ = 7.4;
  const loop = [[-38, 0.4], [19, 0.4], ...arc(SX, CZ, 6.6, -2.1, Math.PI / 2, 8), ...arc(IX, CZ, 6.6, Math.PI / 2, 4.19, 8)];
  const xs = [-37, -28.5, -20, -11.5, -3, 5.5, 14];
  const inner = parts(S);
  for (const s of both) { inner.box(-10, s * 17.6, 66, 2, 4, 9, BLACK); for (const x of xs) inner.tube([x + 4, s * 18, 8], [x, s * 18.6, 5.6], 1.3, 1.3, DARK, 6); }
  inner.flush(g, mat);
  const tracks = trackSet(g, mat, S, loop.slice().reverse(), [-26, 26], 3.1, linkDraw);
  const road = wheelSet(g, mat, S, xs.map((x) => ({ x, y: 0, z: 5.6, r: 4.3 })), roadDraw);
  const cogs = wheelSet(g, mat, S, [{ x: SX, y: 0, z: CZ, r: 5.6 }, { x: IX, y: 0, z: CZ, r: 5.6 }], cogDraw);

  // ---- the turret: faceted, far back, Krasny Vektor's emblem on both flanks ----
  const OX = -12, tg = new THREE.Group();
  tg.position.set(OX * S, 0, 0);
  g.add(tg);
  const t = parts(S, OX);
  const ring = []; for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5; ring.push([OX + Math.cos(a) * 15, Math.sin(a) * 15]); }
  t.hull(ring.flatMap(([x, y]) => [[x, y, 20], [x, y, 22.6]]), DARK);
  const ya = 18.5, yb = 13.5, z0 = 22.4, z1 = 36, yAt = (z) => ya - ((z - z0) * (ya - yb)) / (z1 - z0);
  t.hull([-1, 1].flatMap((s) => [[-27, s * 13, z0], [-22, s * ya, z0], [-3, s * ya, z0], [8, s * 8, z0], [-26, s * 10, z1], [-21, s * yb, z1], [-5, s * yb, z1], [2, s * 6, z1 - 1.5]]), HULL);
  for (const s of both) {
    const face = (u, v, l) => [-12.5 + u, s * (yAt(29 + v) + l), 29 + v];
    const panel = (pts, col, l) => t.hull([...pts.map(([x, z]) => [x, s * yAt(z), z]), ...pts.map(([x, z]) => [x, s * (yAt(z) + l), z])], col);
    panel([[-20.5, 23], [-4, 23], [-5, 35.4], [-19.5, 35.4]], sh.C, 0.1); // the coloured flank
    panel([[-22, 23], [-20.8, 23], [-20, 35.4], [-21, 35.4]], BARE, 0.35);
    panel([[-3.6, 23], [-2.4, 23], [-3.6, 35.4], [-4.6, 35.4]], BARE, 0.35);
    emblem(t, face, s);
    t.hull([[-2, s * 17.5, 23.5], [7.5, s * 9, 23.5], [2, s * 7, 35], [-4, s * 13.8, 35], [1, s * 14.6, 28]], sh.D); // cheek armour
    t.bev(-27.5, s * 12.5, 9, 7, 24, 7, BLOCK, 0.8); // side pods with their twin barrels
    for (const dz of [23.4, 25.2]) { t.tube([-24, s * 16.6, dz], [-15.5 + 22, s * 16.6, dz], 0.7, 0.7, DARK, 6); t.tube([5.5, s * 16.6, dz], [8, s * 16.6, dz], 1, 1, BLACK, 6); }
    t.box(-22, s * 16.4, 6, 3, 22.4, 4, DARK);
    t.tube([-25, s * 9, 36], [-25.5, s * 9, 52], 0.3, 0.22, BLACK, 4); // antennas
  }
  t.bev(-24, 0, 10, 17, 36, 2.6, BLOCK, 0.8); t.box(-25, 0, 5, 9, 38.6, 0.8, sh.D);
  t.bev(-13, -7, 8, 8, 36, 1.8, BLOCK, 0.5); t.disc(-13, -7, 37.8, 0.9, 3, DARK); // hatch
  t.box(-12, 7.5, 3, 3, 36, 3.4, DARK); t.bev(-11, 7.5, 7, 9, 39.2, 3.6, DARK, 0.5); // sight head
  for (const k of both) { t.tube([-8, 7.5 + k * 2.3, 41], [-6.8, 7.5 + k * 2.3, 41], 1.2, 1.2, BLACK, 8); t.tube([-6.8, 7.5 + k * 2.3, 41], [-6.6, 7.5 + k * 2.3, 41], 0.8, 0.8, GLASS, 8); }
  for (const x of [-5, -1.5]) t.box(x, -4, 2, 4, 35.2, 1.4, DARK);
  t.flush(tg, mat);
  KIT.detail(tg, mat, S, OX, 'lob-turret-detail', sh, (p) => {
    for (const s of both) {
      KIT.smokePots(p, -4, s * 8.6, 36.8, s, 4, DARK);
      KIT.rivets(p, [-21, s * 13.6, 35.4], [-5, s * 13.6, 35.4], 12, [0, s * 0.94, 0.33], BARE, 0.4);
      KIT.rail(p, [-20, s * 12, 36], [-15, s * 12, 36], [0, s * 0.6, 1.6], BARE, 0.4);
      KIT.weld(p, [-26, s * 10, 36.05], [-21, s * 13.6, 36.05], '#59616b', 0.5);
      KIT.rivets(p, [-31.4, s * 16.1, 29.6], [-23.6, s * 16.1, 29.6], 6, [0, s, 0], BARE, 0.4);
    }
    for (let i = 0; i < 6; i++) { const a = -2.6 + i * 1.04; KIT.periscope(p, -13 + Math.cos(a) * 4.2, -7 + Math.sin(a) * 4.2, 37.6, a, DARK); }
    KIT.hatch(p, -13, -7, 37.8, 2.6, BLOCK);
    KIT.tarp(p, [-31, -9, 32.6], [-31, 9, 32.6], 2.4, '#4a5058');
    KIT.ammoCan(p, -19, 5, 36, 0.4); KIT.ammoCan(p, -18, -1, 36, -0.2);
    KIT.antenna(p, -20, -12, 36, 22, -0.25);
    KIT.chips(p, 'top', -22, -3, -10, 10, 36.05, 18, [BARE, '#6d757e'], 99, 1.1);
  });

  // ---- the gun: mantlet, sleeves, long barrel with a collar at the muzzle ----
  const bg = new THREE.Group();
  tg.add(bg);
  const b = parts(S, OX);
  b.bev(7, 0, 9, 11, 25, 9, BLOCK, 1.4); b.box(9.5, 0, 3, 8, 34, 1.2, sh.D);
  const GK = 0.62, tube = (x0, x1, r, col, n = 10) => b.tube([x0, 0, 29.5], [x1, 0, 29.5], r * GK, r * GK, col, Math.max(n, 14)); // GK: a flame projector is a slim pipe, not a siege gun (Bene 01.01.2027)
  tube(11, 27, 3.6, HULL, 8); tube(27, 28.6, 4.1, sh.C, 8); tube(28.6, 44, 3.1, BLOCK, 8); tube(44, 45.4, 3.6, DARK);
  tube(45.4, 58, 2.4, HULL); tube(52, 55, 2.75, WHITE); tube(55, 56.4, 2.85, sh.C);
  tube(58, 68, 2.1, DARK); tube(68, 76, 3.3, HULL, 8); tube(69.5, 70.6, 3.6, BARE, 8); tube(76, 76.3, 2.1, BLACK);
  for (let x = 15; x < 26; x += 3.4) b.box(x, 0, 1.4, 1.6, 29.5 + 3.5 * GK, 0.6, DARK);
  b.flush(bg, mat);
  KIT.detail(bg, mat, S, OX, 'lob-gun-detail', sh, (p) => {
    for (const x of [31, 36, 41, 48, 61, 65]) { const r = (x < 45 ? 3.25 : x < 57 ? 2.55 : 2.25) * GK; p.tube([x, 0, 29.5], [x + 0.7, 0, 29.5], r, r, BARE, 18); p.box(x + 0.35, 0, 0.7, 1, 29.3 + r, 0.9, DARK); }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; for (const x of [69.9, 74.5]) p.tube([x, Math.cos(a) * 3.3 * GK, 29.5 + Math.sin(a) * 3.3 * GK], [x, Math.cos(a) * 3.85 * GK, 29.5 + Math.sin(a) * 3.85 * GK], 0.3, 0.2, DARK, 5); }
    p.tube([76.3, 0, 29.5], [76.5, 0, 29.5], 1.5 * GK, 1.5 * GK, '#050505', 14);
    KIT.boltRing(p, 7, -5.6, 29.5, 3, 8, -1, BARE, 0.6); KIT.boltRing(p, 7, 5.6, 29.5, 3, 8, 1, BARE, 0.6);
    p.tube([2, -4, 26], [20, -3, 27.4], 0.7, 0.7, KIT.STEEL, 8); p.tube([20, -3, 27.4], [44, -1.6, 27.9], 0.4, 0.4, KIT.BLACK, 8); // fuel line of the burner
  });

  /** Called every frame after poseUnit: wheels and links run with the distance travelled. */
  const pose = (u, time, m) => {
    if (PERF.on) return;
    const dist = (m && m.dist) || 0;
    tracks.run(dist); road.roll(dist); cogs.roll(dist);
  };
  return { tg, bg, ec: 1, es: 0, pose };
}
