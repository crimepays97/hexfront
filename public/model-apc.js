// model-apc.js - the "Búfalo" (Tier III, Drogenkartell), after Ben's picture of an M113A2: a slab-sided tracked armoured carrier, sloped bow plate with the
// trim vane, flat roof with the commander's cupola and a heavy machine gun, a drop ramp at the stern, five road wheels a side behind a low skirt. Painted in
// bribed-army olive. The cupola and gun turn to the target (tg), the gun kicks (bg). Same interface as model-zar.js: { tg, bg, ec, es, pose }.
// Units: x forward, y sideways, z height.
import * as THREE from 'three';
import { parts, wheelSet, trackSet, sand } from './model-parts.js';
import { PERF } from './perf.js';

const HULL = sand('#5d6444', 0.62), HULL_L = sand('#6f7752', 0.62), HULL_D = sand('#454b32', 0.62), DARK = '#25271f', BLACK = '#141513', RUB = '#232325', TRACK = '#3a342c', STEEL = '#5b6064', LAMP = '#ffe2a0', GLASS = '#34464c';
const both = [-1, 1], ZW = 3.0, TY = 9.6;
const RUST = '#59402a', MUD = '#6a5a3d', CAN = '#6a6f4c', TARP = '#6c694d', BOLT = '#3f4430';

export function buildApc({ g, mat, S, sh }) {
  const h = parts(S);
  // ---- the hull: a slab-sided box with a sloped bow, a flat roof, the engine deck forward of the cupola ----
  h.hull([[-20, -9, 3.6], [-20, 9, 3.6], [14, -9, 3.6], [14, 9, 3.6], [-20, -9, 14.2], [-20, 9, 14.2], [10, -9, 14.2], [10, 9, 14.2], [20, -8, 6.6], [20, 8, 6.6], [17, -8.6, 11.8], [17, 8.6, 11.8]], HULL);
  h.hull([[14, -8.4, 11.2], [14, 8.4, 11.2], [20.4, -7.6, 6.6], [20.4, 7.6, 6.6], [12, -8.4, 14.6], [12, 8.4, 14.6], [16, -7.6, 12.4], [16, 7.6, 12.4]], HULL_L); // sloped bow plate
  h.hull([[19, -6, 11.6], [19, 6, 11.6], [20.6, -6, 9.6], [20.6, 6, 9.6], [19, -6, 12.4], [19, 6, 12.4]], HULL_D); // the trim vane
  h.bev(8.5, 0, 9, 11, 14.2, 1.2, HULL_D, 0.4); // engine hatch
  for (let x = 5; x <= 11.6; x += 2.2) h.box(x, 0, 0.5, 9, 15.45, 0.15, BLACK); // grilles
  h.bev(-9, 0, 20, 14, 14.2, 0.9, HULL_L, 0.4); // the roof plate
  h.bev(-15, 3.8, 3.6, 4, 15.0, 1.2, HULL_D, 0.5); h.bev(-15, -3.8, 3.6, 4, 15.0, 1.2, HULL_D, 0.5); // two hatches
  h.hull([[-20.4, -7.6, 4.4], [-20.4, 7.6, 4.4], [-20.4, -7.6, 13.4], [-20.4, 7.6, 13.4], [-19.4, -7.8, 4.2], [-19.4, 7.8, 4.2]], HULL_D); // the ramp at the stern
  h.box(-20.7, 0, 0.5, 13, 8.4, 0.5, STEEL);
  for (const s of both) {
    h.box(-3, s * 9.2, 38, 0.8, 4.6, 8.6, HULL_D); // the side panels
    h.box(-3, s * 9.2, 38, 0.8, 4.2, 0.6, STEEL);
    h.bev(-3, s * 11.0, 36, 3.4, 4.2, 2.6, HULL, 0.5); // skirt over the track
    h.box(8, s * 9.5, 5, 0.4, 7.6, 4.8, HULL_L); // the colour of the side lives on a panel
    h.box(8, s * 9.75, 4.6, 0.3, 8.2, 2.4, sh.C);
    h.tube([18.6, s * 6.4, 8.2], [19.9, s * 6.4, 8.2], 1.0, 1.1, DARK, 8); h.tube([19.9, s * 6.4, 8.2], [20.2, s * 6.4, 8.2], 0.8, 0.8, LAMP, 8); // lamps
    h.box(-4, s * 9.2, 2.4, 0.4, 12.4, 2.2, DARK); // stowage rail
    h.tube([2, s * 10.2, 9.8], [8, s * 10.2, 9.8], 0.4, 0.4, STEEL, 5); // a tow cable along the side
  }
  // ---- details: rows of bolts on every plate, grab handles, periscopes, driver's hatch, ramp hinges and door, stowage, mud ----
  for (let i = 0; i < 9; i++) { const x = -18 + i * 3.9; for (const s of both) h.tube([x, s * 9.05, 12.6], [x, s * 9.3, 12.6], 0.22, 0.22, BOLT, 4); } // bolts along the top edge of each side
  for (let i = 0; i < 6; i++) for (const s of both) h.tube([14.4 + i * 1.0, s * 7.4, 8.6 + i * 0.52 - 0.8], [14.7 + i * 1.0, s * 7.4, 8.6 + i * 0.52 - 0.8], 0.2, 0.2, BOLT, 4);
  for (const s of both) {
    for (const x of [-17.4, -10, -2.4]) { h.tube([x, s * 9.3, 8.4], [x, s * 9.9, 8.4], 0.2, 0.2, STEEL, 4); h.tube([x + 3.2, s * 9.3, 8.4], [x + 3.2, s * 9.9, 8.4], 0.2, 0.2, STEEL, 4); h.tube([x, s * 9.9, 8.4], [x + 3.2, s * 9.9, 8.4], 0.2, 0.2, STEEL, 4); } // grab handles
    h.bev(12.6, s * 4.6, 3.0, 2.6, 14.3, 1.3, HULL_D, 0.4); h.box(13.4, s * 4.6, 0.9, 1.8, 15.1, 0.5, GLASS); // the two periscopes round the driver
    h.tube([14.6, s * 6.4, 14.3], [14.6, s * 6.4, 15.0], 0.4, 0.4, STEEL, 5);
    h.bev(-5.6, s * 9.6, 3.0, 1.0, 6.4, 3.0, HULL_D, 0.3); h.bev(5.6, s * 9.6, 3.0, 1.0, 6.4, 3.0, MUD, 0.3); // fuel cell panel and mud
    h.bev(-9.6, s * 9.7, 6.0, 0.8, 11.0, 1.4, RUST, 0.3); // a worn, rusty seam
    h.bev(-14, s * 8.4, 4.4, 3.6, 14.2, 1.2, HULL_L, 0.4); h.box(-14, s * 8.4, 1.6, 1.6, 15.4, 0.3, DARK); // rear roof hatches with their handles
    h.bev(18.4, s * 7.2, 2.4, 2.4, 8.6, 2.4, HULL_D, 0.4); // headlight housing
    h.hull([[20.6, s * 6, 6.6], [20.6, s * 8.6, 6.6], [21.6, s * 6, 8.6], [21.6, s * 8.6, 8.6]], STEEL); // headlight guard
  }
  h.box(-20.9, 0, 0.5, 3.4, 8.6, 3.4, HULL_D); // the ramp's small personnel door
  for (const s of both) { h.tube([-20.6, s * 7.3, 5], [-20.6, s * 7.3, 12.6], 0.45, 0.45, STEEL, 6); h.tube([-21.0, s * 6.2, 4.6], [-21.0, s * 6.2, 13.0], 0.28, 0.28, STEEL, 5); } // ramp hinges and latches
  h.bev(-17, 0, 7.0, 6.0, 15.1, 2.2, TARP, 0.8); h.tube([-17, -3.2, 17.0], [-17, 3.2, 17.0], 0.2, 0.2, DARK, 4); // a tarpaulin roll on the roof
  h.bev(-8.4, 5.2, 2.6, 2.6, 15.1, 2.0, CAN, 0.4); h.bev(-5.4, 5.2, 2.6, 2.6, 15.1, 2.0, CAN, 0.4); // jerry cans
  h.tube([-20, -6.4, 14.9], [-14, -6.4, 14.9], 0.25, 0.25, STEEL, 5); h.hull([[-14, -6.8, 14.9], [-12, -6.8, 14.9], [-12, -6.0, 14.9], [-14, -6.0, 14.9], [-12.5, -6.4, 15.3]], DARK); // a shovel
  h.tube([-9, 7, 14.9], [-9.4, 7, 21], 0.15, 0.1, BLACK, 4); // antenna
  h.tube([20, -7.4, 6], [20.2, -7.4, 8.6], 0.5, 0.5, BLACK, 6); h.box(20.2, -7.4, 0.8, 1.6, 8.4, 0.5, HULL_D); // the bow-mounted tow pintle
  h.flush(g, mat);

  // ---- running gear: five road wheels, idler at the rear, sprocket in front ----
  const path = [[-16, ZW + 3.4], [16, ZW + 3.4]];
  for (const a of [60, 30, 0, -30, -60, -90]) path.push([17.2 + 3.1 * Math.cos((a * Math.PI) / 180), ZW + 0.2 + 3.1 * Math.sin((a * Math.PI) / 180)]);
  for (const a of [-90, -120, -150, -180, -210, -240]) path.push([-17.2 + 3.1 * Math.cos((a * Math.PI) / 180), ZW + 0.2 + 3.1 * Math.sin((a * Math.PI) / 180)]);
  const tracks = trackSet(g, mat, S, path, [-TY, TY], 2.2, (p) => p.slab([-0.8, 0.8, -2.2, 2.2, -0.3], [-0.5, 0.5, -1.9, 1.9, 0.45], TRACK));
  const road = both.flatMap((s) => [...Array(5).keys()].map((i) => ({ x: -11.6 + i * 6.0, y: s * TY, z: ZW, r: 2.9 })).concat([{ x: -17.2, y: s * TY, z: ZW + 0.2, r: 2.7 }]));
  const roadSet = wheelSet(g, mat, S, road, (p) => {
    p.tube([0, -1.7, 0], [0, 1.7, 0], 2.9, 2.9, RUB, 12); p.tube([0, -2.0, 0], [0, 2.0, 0], 2.0, 2.0, HULL_D, 10);
    p.tube([0, -2.2, 0], [0, 2.2, 0], 0.7, 0.7, BLACK, 6);
    for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3; p.tube([Math.cos(a) * 1.4, -1.9, Math.sin(a) * 1.4], [Math.cos(a) * 1.4, -2.25, Math.sin(a) * 1.4], 0.16, 0.16, STEEL, 4); }
  });
  const sprSet = wheelSet(g, mat, S, both.map((s) => ({ x: 17.2, y: s * TY, z: ZW + 0.2, r: 3 })), (p) => {
    p.tube([0, -1.4, 0], [0, 1.4, 0], 1.7, 1.7, HULL_D, 8);
    for (let k = 0; k < 10; k++) { const a = (k * 2 * Math.PI) / 10; p.tube([Math.cos(a) * 1.6, 0, Math.sin(a) * 1.6], [Math.cos(a) * 3.0, 0, Math.sin(a) * 3.0], 0.5, 0.4, STEEL, 4); }
  });

  // ---- cupola with the heavy machine gun, turns to the target ----
  const OX = -4, tg = new THREE.Group();
  tg.position.set(OX * S, 0, 0);
  g.add(tg);
  const t = parts(S, OX);
  t.disc(OX, 0, 15.1, 1.2, 4.6, HULL_D, 12);
  t.hull([[OX - 3.4, -3.4, 16.3], [OX - 3.4, 3.4, 16.3], [OX + 3.4, -3.4, 16.3], [OX + 3.4, 3.4, 16.3], [OX - 2.6, -2.6, 19.6], [OX - 2.6, 2.6, 19.6], [OX + 2.6, -2.6, 19.6], [OX + 2.6, 2.6, 19.6]], HULL); // the cupola
  for (const s of both) t.box(OX + 0.2, s * 3.5, 3.4, 0.4, 17.6, 1.5, GLASS); // vision blocks
  t.box(OX + 3.5, 0, 0.5, 5.4, 19.5, 0.8, HULL_D);
  t.box(OX - 6.3, 0, 3.4, 5.0, 16.3, 3.0, HULL_D); t.box(OX - 6.3, 0, 3.6, 5.2, 19.3, 0.5, STEEL); // the gun shield behind the barrel
  t.box(OX + 5.6, -2.8, 4, 2.4, 16.4, 2.6, DARK); // ammunition box
  for (const s of both) { t.tube([OX - 1.6, s * 3.35, 16.8], [OX - 1.6, s * 3.7, 19.0], 0.2, 0.2, STEEL, 4); t.box(OX + 2.4, s * 3.55, 1.6, 0.4, 18.0, 1.1, GLASS); t.box(OX - 0.8, s * 3.55, 1.6, 0.4, 18.0, 1.1, GLASS); } // vision slits all round
  t.tube([OX - 2.4, 0, 19.6], [OX - 2.4, 0, 21.2], 0.2, 0.2, STEEL, 4); t.tube([OX - 2.4, 0, 21.2], [OX + 1.6, 0, 21.2], 0.2, 0.2, STEEL, 4); // the ring sight bar
  t.bev(OX + 0.4, 0, 2.4, 2.4, 19.6, 0.9, HULL_D, 0.3); // the hatch lid
  t.tube([OX - 7.6, -1.6, 17.2], [OX - 7.6, 1.6, 17.2], 0.25, 0.25, STEEL, 4); // the shield mount
  t.flush(tg, mat);
  const bg = new THREE.Group();
  tg.add(bg);
  const b = parts(S, OX);
  b.box(OX + 4, 0, 6, 2.6, 19.0, 2.4, DARK);
  b.tube([OX + 7, 0, 20.0], [OX + 19, 0, 20.0], 0.55, 0.5, BLACK, 8); b.tube([OX + 19, 0, 20.0], [OX + 20.8, 0, 20.0], 0.85, 0.85, DARK, 8);
  b.tube([OX + 7, 0, 18.9], [OX + 14, 0, 18.9], 0.3, 0.3, BLACK, 6);
  b.tube([OX + 7.2, 0, 20.0], [OX + 15, 0, 20.0], 0.85, 0.85, STEEL, 10); // the perforated cooling jacket
  for (let x = OX + 8; x < OX + 15; x += 1.4) b.tube([x, -0.9, 20.0], [x, 0.9, 20.0], 0.22, 0.22, BLACK, 4);
  b.box(OX + 5, 1.7, 2.6, 0.9, 19.7, 1.0, STEEL); // the ammunition feed
  b.tube([OX + 4.4, 1.9, 19.8], [OX + 4.4, 2.8, 18.0], 0.25, 0.25, BLACK, 4);
  b.flush(bg, mat);

  const pose = (u = {}, tt = 0, m = {}) => { if (PERF.on) return; const dist = m.dist || 0; tracks.run(dist); roadSet.roll(dist); sprSet.roll(dist); };
  return { tg, bg, ec: 1, es: 0, pose };
}
