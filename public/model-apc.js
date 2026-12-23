// model-apc.js - the "Búfalo" (Tier III, Drogenkartell), after Ben's picture of an M113A2: a slab-sided tracked armoured carrier, sloped bow plate with the
// trim vane, flat roof with the commander's cupola and a heavy machine gun behind a shield, a drop ramp at the stern, five road wheels a side under a low
// track guard. Painted in bribed-army olive. The cupola and gun turn to the target (tg), the gun kicks (bg). Same interface as model-zar.js: { tg, bg, ec, es, pose }.
// Bene 23.12.2026: as fine as the other vehicles - real track links and road wheels, hatches, welds and rivets, sandbags, stowage and wear.
// Units: x forward, y sideways, z height.
import * as THREE from 'three';
import { solid, wheelSet, trackSet } from './model-parts.js';
import * as K from './model-kit.js';
import { PERF } from './perf.js';
import { commander, poseCommander } from './model-tank.js';

const HULL = '#2a4a33', HULL_L = '#355a3f', HULL_D = '#1f3727', // dark fir green (Bene 23.12.2026)
   DARK = '#25271f', BLACK = '#141513', RUB = '#232325', TRACK = '#3a342c', STEEL = '#5b6064', GLASS = '#34464c';
const RUST = '#59402a', MUD = '#6a5a3d', CAN = '#46583a', TARP = '#6c694d', BOLT = '#1a2e20', WELD = '#2b452f', BAG = '#a8946a', BAG_D = '#8f7d58', WOOD = '#7a5c36', PAINT = '#d8d2b4';
const both = [-1, 1], ZW = 3.0, TY = 9.6;
const OX = -4; // the middle of the cupola

function drawHull(p, sh) {
  // ---- the hull: a slab-sided box with a sloped bow, a flat roof, chamfered along every edge ----
  p.hull([[-20, -8.6, 3.6], [-20, 8.6, 3.6], [14, -8.6, 3.6], [14, 8.6, 3.6], [-20, -9.2, 4.4], [-20, 9.2, 4.4], [15, -9.2, 4.4], [15, 9.2, 4.4],
    [-20, -9.2, 13.4], [-20, 9.2, 13.4], [-19.4, -8.4, 14.2], [-19.4, 8.4, 14.2], [10, -9.2, 13.4], [10, 9.2, 13.4], [9.6, -8.4, 14.2], [9.6, 8.4, 14.2], [20, -8, 6.6], [20, 8, 6.6], [17, -9, 11.6], [17, 9, 11.6]], HULL);
  p.hull([[10, -8.2, 13.6], [10, 8.2, 13.6], [10, -8.2, 14.5], [10, 8.2, 14.5], [17, -8.4, 11.7], [17, 8.4, 11.7], [16.6, -8, 12.5], [16.6, 8, 12.5], [20.3, -7.6, 6.8], [20.3, 7.6, 6.8], [20.8, -7.2, 7.4], [20.8, 7.2, 7.4]], HULL_L); // sloped bow plates
  p.hull([[17.6, -6.4, 11.4], [17.6, 6.4, 11.4], [20.9, -6.6, 8], [20.9, 6.6, 8], [18.3, -6.4, 11.9], [18.3, 6.4, 11.9], [21.5, -6.6, 8.5], [21.5, 6.6, 8.5]], HULL_D); // the trim vane, folded on the bow
  p.bev(-9, 0, 20, 14, 14.2, 0.55, HULL_L, 0.2); // the roof plate
  // the ramp at the stern with its small door
  p.hull([[-20.4, -7.6, 4.4], [-20.4, 7.6, 4.4], [-20.4, -7.6, 13.4], [-20.4, 7.6, 13.4], [-19.6, -8, 4.2], [-19.6, 8, 4.2], [-19.6, -8, 13.6], [-19.6, 8, 13.6]], HULL_D);
  p.bev(-20.6, 1.6, 0.5, 6.4, 5.6, 6.8, HULL, 0.2);
  for (const s of both) {
    // track guards with their sloped ends, a rubber skirt in pieces below
    p.hull([[-21, s * 9, 6], [15, s * 9, 6], [-21, s * 12.6, 6], [15, s * 12.6, 6], [-20.4, s * 9, 7.3], [14.4, s * 9, 7.3], [-20.4, s * 12.2, 7.3], [14.4, s * 12.2, 7.3]], HULL);
    p.hull([[15, s * 9, 6], [15, s * 12.6, 6], [14.4, s * 9, 7.3], [14.4, s * 12.2, 7.3], [20.6, s * 9, 4.6], [20.6, s * 12.4, 4.6], [20.4, s * 9, 5.4], [20.4, s * 12.2, 5.4]], HULL_D);
    for (let i = 0; i < 7; i++) p.hull([[-20.4 + i * 5, s * 12.2, 6.1], [-15.8 + i * 5, s * 12.2, 6.1], [-20.4 + i * 5, s * 12.55, 6.1], [-15.8 + i * 5, s * 12.55, 6.1], [-20.2 + i * 5, s * 12.25, 4.2], [-16 + i * 5, s * 12.25, 4.2], [-20.2 + i * 5, s * 12.55, 4.2], [-16 + i * 5, s * 12.55, 4.2]], '#2b2a24');
    p.box(8, s * 9.35, 5.4, 0.35, 8, 3.6, HULL_L); p.box(8, s * 9.55, 4.8, 0.25, 8.6, 2.4, sh.C); // the colour of the side on a panel
    for (let i = 0; i < 5; i++) p.box(1.6 - i * 0.8, s * 9.24, 0.25, 0.2, 8.6, 1.7, PAINT); // tally marks painted on by the crew
    p.tube([-2.2, s * 9.34, 8.8], [2, s * 9.34, 10.2], 0.1, 0.1, PAINT, 4);
  }
}

function drawDetail(p) {
  // ---- roof: engine hatch with its grille, the cargo hatch, two rear hatches, driver's hatch ----
  p.bev(8, -3.4, 8, 7.4, 14.2, 0.7, HULL_D, 0.25); K.grille(p, 8, -3.4, 14.9, 6.6, 6.2, 7);
  K.hatch(p, 8.4, 4.8, 14.2, 2.2, HULL_L); for (const a of [-0.7, 0, 0.7]) K.periscope(p, 8.4 + 3 * Math.cos(a), 4.8 + 3 * Math.sin(a), 14.2, a, HULL_D); // the driver's place
  p.bev(-12.2, 0, 7.6, 8.6, 14.7, 0.55, HULL_D, 0.2); for (const s of both) p.tube([-16, s * 2.4, 15.35], [-14.6, s * 2.4, 15.35], 0.28, 0.28, STEEL, 6); K.weld(p, [-12.2, -4.2, 15.3], [-12.2, 4.2, 15.3], WELD, 0.16);
  K.hatch(p, -17, 5.2, 14.7, 1.7, HULL_L); K.hatch(p, -17, -5.2, 14.7, 1.7, HULL_L);
  // sandbags stacked round the roof, as crews add them
  for (let i = 0; i < 4; i++) for (const s of both) p.bag(-13.6 + i * 4.1, s * 7.9, 14.6, 0.05 * (i % 2 ? 1 : -1), i % 2 ? BAG : BAG_D, 4.2, 2.6, 1.6);
  for (let i = 0; i < 2; i++) for (const s of both) p.bag(-11.5 + i * 4.1, s * 7.9, 16.1, -0.06 * s, BAG, 4.2, 2.4, 1.4);
  // welds and rivet rows on every plate
  for (const s of both) {
    K.weld(p, [-19.4, s * 8.9, 13.95], [9.6, s * 8.9, 13.95], WELD, 0.22);
    K.weld(p, [10, s * 8.55, 14.2], [17, s * 8.75, 11.8], WELD, 0.22); K.weld(p, [17, s * 9.05, 11.4], [20.1, s * 8.1, 6.8], WELD, 0.22);
    K.weld(p, [-13, s * 9.25, 7.6], [-13, s * 9.25, 13.2], WELD, 0.2);
    K.rivets(p, [-18.6, s * 9.22, 12.6], [13, s * 9.22, 12.6], 12, [0, s, 0], BOLT, 0.28);
    K.rivets(p, [-18.6, s * 9.22, 8], [-4, s * 9.22, 8], 6, [0, s, 0], BOLT, 0.28);
    for (const x of [-17.4, -10]) K.rail(p, [x, s * 9.2, 10.6], [x + 3.2, s * 9.2, 10.6], [0, s * 0.7, 0], STEEL, 0.2);
    // headlights with guards on the bow, tow shackles, tail lights, mud flaps
    p.bev(18.6, s * 7.4, 1.6, 2.6, 10.2, 1.5, HULL_D, 0.3); K.headlight(p, 20, s * 7.4, 11, 0.95, HULL_D, true);
    p.bev(21, s * 5.6, 1.4, 1, 5.6, 1.7, STEEL, 0.25); p.tube([21.6, s * 5.6 - 0.7, 5.8], [22.4, s * 5.6, 5.6], 0.25, 0.25, DARK, 6); p.tube([22.4, s * 5.6, 5.6], [21.6, s * 5.6 + 0.7, 5.8], 0.25, 0.25, DARK, 6);
    K.tailLight(p, -20.9, s * 7.2, 11.6);
    p.box(-21.2, s * 10.8, 0.35, 3, 1.8, 4.4, '#222118');
    // ramp hinges and latches
    p.tube([-20.6, s * 6, 4.2], [-20.6, s * 2.6, 4.2], 0.6, 0.6, STEEL, 8); p.tube([-20.9, s * 7, 5], [-20.9, s * 7, 12.8], 0.28, 0.28, STEEL, 6); p.bev(-21, s * 6.4, 0.5, 1.6, 12, 0.7, DARK, 0.1);
    K.chips(p, 'side', -18, 12, 7.8, 12, s * 9.2, 18, [RUST, '#5d4a34', '#a89f86'], 5 + s);
    K.chips(p, 'side', -19, 13, 6.2, 7, s * 12.55, 10, [MUD, '#8d7a56'], 9 + s, 1.3);
    for (const x of [-15, -4, 6]) p.bev(x, s * 12.3, 3.6 + s, 0.35, 4.4, 1.2, MUD, 0.12);
  }
  p.tube([-20.95, 0.2, 8.6], [-20.95, 0.2, 10.4], 0.22, 0.22, BLACK, 6); p.tube([-20.9, 4.6, 5.8], [-20.9, 4.6, 12.2], 0.18, 0.18, STEEL, 6); // door handle and hinge
  // bow: splash board, exhaust grille on the right side, tow cable
  p.tube([20.5, -7.4, 7.6], [20.5, 7.4, 7.6], 0.25, 0.25, STEEL, 6);
  p.bev(11, 9.3, 5, 0.7, 10, 3, DARK, 0.2); for (let i = 0; i < 6; i++) p.box(9 + i * 0.8, 9.75, 0.35, 0.25, 10.3, 2.4, STEEL);
  p.tube([13.6, 9.6, 11.5], [15, 9.9, 11.3], 0.9, 0.9, RUST, 9); p.tube([15, 9.9, 11.3], [15.3, 9.95, 11.25], 0.65, 0.65, BLACK, 9);
  K.cable(p, [[21.4, -5.4, 6], [22.2, -1.8, 4.4], [22.2, 2, 4.6], [21.4, 5.4, 6]], '#4a4640', 0.3);
  K.cable(p, [[-18, -9.7, 9.4], [-9, -9.75, 8], [-1, -9.75, 8.4], [3, -9.7, 9.6]], '#4a4640', 0.3);
  K.tools(p, -10, -1, -9.75, 12.4, -1);
  K.chain(p, [-21.4, -6.6, 13], [-21.4, 6.6, 13], 2.2, 13);
  // stowage: cans, ammunition, tarpaulin on the roof edge, duffel bags on the stern, a log
  K.jerrycan(p, -18.6, 1.6, 14.7, Math.PI / 2, CAN, 0.75); K.jerrycan(p, -18.6, -1.4, 14.7, Math.PI / 2, '#8a2f22', 0.75);
  K.tarp(p, [-7.4, -7.4, 16], [-7.4, -2.4, 16], 1.2, TARP);
  K.ammoCan(p, 2, 6.6, 14.2, 0.1); K.ammoCan(p, 2.2, -6.6, 14.2, -0.15, '#3c4d35'); K.ammoCan(p, 2, -6.6, 16.7, 0.25);
  p.tube([-21.6, -7.6, 8.4], [-21.6, -0.4, 8.4], 0.95, 0.95, WOOD, 10); for (const y of [-6.4, -1.8]) p.tube([-21.6, y, 8.4], [-21.6, y + 0.5, 8.4], 1.04, 1.04, BLACK, 10);
  p.tube([-21.7, 5, 6.4], [-21.7, 7.6, 6.4], 1.3, 1.3, '#57503c', 10); p.tube([-21.7, 5.6, 6.4], [-21.7, 6, 6.4], 1.38, 1.38, BLACK, 10); // a duffel strapped to the ramp
  K.antenna(p, -18.6, -7.6, 14.6, 16, -0.12); K.antenna(p, -18.6, 7.6, 14.6, 11, -0.16);
  K.net(p, 2.4, 7, -8, -1, 15, 3);
}

export function buildApc({ g, mat, S, sh }) {
  solid(g, mat, S, 0, 'apc-hull', sh, (p) => drawHull(p, sh));
  K.detail(g, mat, S, 0, 'apc-detail', sh, drawDetail);

  // ---- running gear: five road wheels, idler at the rear, sprocket in front ----
  const path = [[-16, ZW + 3.4], [16, ZW + 3.4]];
  for (const a of [60, 30, 0, -30, -60, -90]) path.push([17.2 + 3.1 * Math.cos((a * Math.PI) / 180), ZW + 0.2 + 3.1 * Math.sin((a * Math.PI) / 180)]);
  for (const a of [-90, -120, -150, -180, -210, -240]) path.push([-17.2 + 3.1 * Math.cos((a * Math.PI) / 180), ZW + 0.2 + 3.1 * Math.sin((a * Math.PI) / 180)]);
  const lo = PERF.on ? '-lo' : '';
  const tracks = trackSet(g, mat, S, path, [-TY, TY], 2.2, PERF.on ? (p) => p.slab([-0.8, 0.8, -2.2, 2.2, -0.3], [-0.5, 0.5, -1.9, 1.9, 0.45], TRACK) : (p) => K.trackLink(p, 4.4, TRACK, RUST, 1.05), 0, 'apc-link' + lo);
  const road = both.flatMap((s) => [...Array(5).keys()].map((i) => ({ x: -11.6 + i * 6.0, y: s * TY, z: ZW, r: 2.9 })).concat([{ x: -17.2, y: s * TY, z: ZW + 0.2, r: 2.7 }]));
  const roadSet = wheelSet(g, mat, S, road, PERF.on ? (p) => p.tube([0, -1.7, 0], [0, 1.7, 0], 2.9, 2.9, RUB, 10) : (p) => K.roadWheel(p, 2.85, 3.3, HULL_D), 0, 'apc-road' + lo);
  const sprSet = wheelSet(g, mat, S, both.map((s) => ({ x: 17.2, y: s * TY, z: ZW + 0.2, r: 3 })), PERF.on ? (p) => p.tube([0, -1.4, 0], [0, 1.4, 0], 2.4, 2.4, HULL_D, 8) : (p) => K.sprocket(p, 2.9, 3, HULL_D, 11), 0, 'apc-spr' + lo);

  // ---- cupola with the heavy machine gun behind its shield, turns to the target ----
  const tg = new THREE.Group();
  tg.position.set(OX * S, 0, 0);
  g.add(tg);
  solid(tg, mat, S, OX, 'apc-cupola', sh, (p) => {
    p.disc(OX, 0, 14.4, 1.7, 5.2, HULL_D, 20, 4.9); p.disc(OX, 0, 16.1, 3.2, 4.3, HULL, 14, 3.6); p.disc(OX, 0, 19.3, 0.35, 3.9, HULL_L, 14, 3.7);
    p.disc(OX - 0.6, 0, 19.65, 0.08, 2.5, BLACK, 16); // the open hatch
  });
  K.detail(tg, mat, S, OX, 'apc-cupola-detail', sh, (p) => {
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.39; p.at(OX + Math.cos(a) * 3.95, Math.sin(a) * 3.95, a, 17, () => { p.box(0, 0, 0.45, 1.8, 0, 1.5, HULL_D); p.box(0.25, 0, 0.1, 1.35, 0.4, 0.7, GLASS); }); }
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; p.disc(OX + Math.cos(a) * 4.7, Math.sin(a) * 4.7, 16.05, 0.3, 0.26, STEEL, 6); }
    // the shield: two angled plates either side of the gun, a slit in each
    for (const s of both) {
      p.hull([[OX + 3.6, s * 1.6, 18.2], [OX + 2, s * 5.2, 18.2], [OX + 4.1, s * 1.6, 18.2], [OX + 2.5, s * 5.3, 18.2], [OX + 2.9, s * 1.6, 23], [OX + 1.5, s * 4.6, 22.6], [OX + 3.4, s * 1.6, 23], [OX + 2, s * 4.7, 22.6]], HULL_D);
      p.hull([[OX + 3.45, s * 2.3, 21.4], [OX + 2.75, s * 3.9, 21.4], [OX + 3.6, s * 2.3, 21.4], [OX + 2.9, s * 3.9, 21.4], [OX + 3.35, s * 2.3, 21.9], [OX + 2.65, s * 3.9, 21.9], [OX + 3.5, s * 2.3, 21.9], [OX + 2.8, s * 3.9, 21.9]], BLACK);
      K.rivets(p, [OX + 3.75, s * 2.2, 19], [OX + 2.75, s * 4.6, 19], 3, [1, 0, 0], STEEL, 0.28);
      p.tube([OX + 2.6, s * 3, 18.2], [OX + 0.4, s * 2.6, 19.3], 0.25, 0.25, STEEL, 5);
    }
    p.tube([OX + 1.5, 0, 19.3], [OX + 4.2, 0, 19.3], 0.6, 0.6, DARK, 8); // pintle cradle
    K.ammoCan(p, OX + 3.4, -2.6, 17.6, 0, CAN); for (let i = 0; i < 5; i++) p.box(OX + 4.2, -1.9 + i * 0.26, 0.9, 0.24, 20 + i * 0.1, 0.24, '#d0a548'); // box and belt
    p.hull([[OX - 3.9, -2.2, 19.7], [OX - 3.9, 2.2, 19.7], [OX - 4.4, -2.2, 19.75], [OX - 4.4, 2.2, 19.75], [OX - 5.2, -1.9, 22.8], [OX - 5.2, 1.9, 22.8], [OX - 5.7, -1.9, 22.7], [OX - 5.7, 1.9, 22.7]], HULL_D); // the lid standing open behind him
    p.tube([OX - 5.7, -0.8, 21.6], [OX - 5.7, 0.8, 21.6], 0.18, 0.18, STEEL, 6);
  });
  const cmd = commander(tg, mat, S, sh, OX, OX - 1.6, 0, 17.3, [4.3, 3.3]);
  cmd.scale.setScalar(0.82); cmd.userData.crew = true; // a wreck has no crew (buildWreck)
  const bg = new THREE.Group();
  tg.add(bg);
  solid(bg, mat, S, OX, 'apc-gun', sh, (b) => {
    b.bev(OX + 4, 0, 6, 1.9, 19.1, 1.9, DARK, 0.25); b.box(OX + 4, 0, 5, 1.6, 21, 0.35, STEEL); b.box(OX + 2.2, 0, 0.5, 0.7, 21.3, 0.9, BLACK); // receiver, top cover, rear sight
    b.tube([OX + 7, 0, 20.0], [OX + 19, 0, 20.0], 0.5, 0.45, BLACK, 9); b.tube([OX + 19, 0, 20.0], [OX + 20.8, 0, 20.0], 0.8, 0.8, DARK, 9);
    b.tube([OX + 20.75, 0, 20.0], [OX + 20.95, 0, 20.0], 0.35, 0.35, BLACK, 7);
    b.tube([OX + 7.2, 0, 20.0], [OX + 14.6, 0, 20.0], 0.82, 0.82, STEEL, 12); // the perforated cooling jacket
    for (let x = OX + 8; x < OX + 14.5; x += 1.15) { b.tube([x, -0.9, 20.0], [x, 0.9, 20.0], 0.2, 0.2, BLACK, 5); b.tube([x + 0.5, 0, 19.1], [x + 0.5, 0, 20.9], 0.2, 0.2, BLACK, 5); }
    b.box(OX + 17.6, 0, 0.35, 0.35, 20.4, 0.9, BLACK); // front sight
    for (const s of both) { b.tube([OX + 1.1, s * 0.6, 20], [OX + 0.1, s * 1, 19.7], 0.2, 0.2, BLACK, 6); b.tube([OX + 0.1, s * 1, 19.2], [OX + 0.1, s * 1, 20.3], 0.3, 0.3, BLACK, 6); } // spade grips
    b.box(OX + 5.6, -1.3, 1.8, 0.8, 19.7, 0.9, STEEL); // the feed
  });

  const pose = (u = {}, tt = 0, m = {}) => { poseCommander(cmd, S, u, tt, 2.6); cmd.rotation.y = 0; if (PERF.on) return; const dist = m.dist || 0; tracks.run(dist); roadSet.roll(dist); sprSet.roll(dist); };
  return { tg, bg, ec: 1, es: 0, pose };
}
