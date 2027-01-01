// model-pak.js - the anti-tank emplacement (unit 'pak'): a twin-tube guided-missile launcher on a tripod, behind a half ring of
// sandbags that is open to the rear, with a gunner sitting behind the sight, spare missiles in crates and a scorched patch where
// the back blast hits the ground. Same interface as the MG nest: { nest: { base, tg, gun }, crew, pose }.
//   base = everything that stands still (the game counter-turns it), tg = what turns to the target (launcher, shield, gunner),
//   gun = what kicks back on the shot (tubes, sight). Looks only. Units are field units: x forward, y sideways, z height.
import * as THREE from 'three';
import { UNITS } from './sim.js';
import { parts, PAL, styleOf, noShadow } from './model-parts.js';
import { heavyGun } from './model-fort-heavy.js';
import { buildSoldier, poseSoldier } from './model-soldier.js';
import { addFortLevel } from './model-fortlv.js';

const GZ = 0.5;      // the ground surface
const TY = 2.5;      // the tubes sit this far left and right of the axis
const TZ = 9.6;      // height of the tube axes
const TX0 = -4.2, TX1 = 13; // the tubes run from the rear nozzle to the mouth

export function buildPak({ g, mat, S, sh, style = styleOf(), compact = false, lv = 1, crew = '' }) { // compact: the roof version, no pit, no bags, no stores (house-up.js)
  const team = style === 'team', camo = style === 'camo';
  const BODY = team ? sh.T : PAL.OLIVE, BODY_D = team ? sh.D : PAL.OLIVE_D, BODY_L = team ? sh.C : PAL.OLIVE_L;
  const base = new THREE.Group(), tg = new THREE.Group(), gun = new THREE.Group();
  g.add(base, tg);
  tg.add(gun);

  // ---- base: trodden ground, scorch patch, the half ring of bags, tripod feet, missiles and crates, the marker cloth ----
  const b = parts(S), SB = [PAL.BAG, PAL.BAG_D, PAL.BAG_L];
  if (compact) b.bev(0, 0, 17, 15, 0, GZ, PAL.GUN, 0.3); // a steel plate under the tripod instead of the pit
  if (!compact) {
  b.disc(0, 0, 0, GZ, 15, PAL.EARTH, 14, 14);
  b.disc(0, 0, GZ, 0.1, 11.2, PAL.EARTH_D, 12);
  b.disc(-7.2, 0, GZ, 0.12, 5.4, PAL.RUST, 10); // scorched ground behind the tubes: the back blast
  b.disc(-7.6, 0, GZ + 0.12, 0.1, 3.4, PAL.GUN, 8);
  // three rows of smaller bags in a bond, ends of the rows stepped, open to the rear
  const span = 2.05, nb = 8;
  for (let row = 0; row < 3; row++) {
    const R = 12.2 - row * 0.45, z = GZ + row * 2.1;
    const idx = row === 1 ? [...Array(nb).keys()].map((i) => (i + 0.5) / nb) : row === 0 ? [...Array(nb + 1).keys()].map((i) => i / nb) : [...Array(nb - 1).keys()].map((i) => (i + 1) / nb);
    idx.forEach((f, i) => {
      const an = -span + 2 * span * f;
      b.bag(Math.cos(an) * R, Math.sin(an) * R, z, an + Math.PI / 2 + ((i * 5 + row * 3) % 4 - 1.5) * 0.06, SB[(i + row * 2) % 3], 6, 3.6, 2.3);
    });
  }
  }
  // tripod: two legs to the front, one to the rear, with foot plates; they stay while the head turns
  for (const [fx, fy] of [[7, 6.2], [7, -6.2], [-7.6, 0]]) {
    b.tube([0, 0, 6], [fx, fy, GZ + 0.4], 0.8, 0.65, PAL.STEEL, 6);
    b.bev(fx, fy, 3.4, 3.4, GZ, 0.5, PAL.GUN, 0.18);
  }
  b.disc(0, 0, GZ, 0.5, 3, PAL.GUN, 8);
  if (compact) b.box(-6, 5.6, 4, 3, GZ + 0.05, 0.3, sh.C); // cloth marker on the plate
  else {
  // spare missiles: an open crate with three lying in it, two closed crates, one stacked
  b.at(-12, 9.6, 0.25, GZ, (q) => {
    q.bev(0, 0, 9, 5.6, 0, 2.6, PAL.WOOD, 0.18);
    for (let i = 0; i < 3; i++) q.shell([-3.8, -1.7 + i * 1.7, 3], [1, 0, 0], PAL.OLIVE_D, sh.C, 0.8, 7.6);
  });
  b.crate(-12.4, -9.6, GZ, -0.2, 8, 5, 3.2); b.crate(-12.8, -9.8, GZ + 3.2, 0.15, 7, 4.4, 2.8);
  b.tube([-4.4, -12.8, GZ], [-4.4, -12.8, 18], 0.3, 0.25, PAL.WOOD_D, 6); // the pole of the marker
  b.hull([[-4.4, -12.8, 17.6], [-4.4, -12.8, 14.2], [-4.4, -8.6, 15.8], [-4.1, -12.8, 17.6], [-4.1, -12.8, 14.2], [-4.1, -8.6, 15.8]], sh.C);
  for (const an of [-0.9, 0.9]) b.at(Math.cos(an) * 11.3, Math.sin(an) * 11.3, an, GZ + 6.5, (q) => q.box(0, 0, 3, 5.2, 0, 0.35, sh.C)); // cloth marker on the wall: shows the side from above
  }
  b.flush(base, mat);

  // ---- the head that turns: turntable, yoke, the shield with its stripe, the seat ----
  const t = parts(S);
  t.disc(0, 0, 5.8, 0.9, 3.4, BODY_D, 8);
  t.disc(0, 0, 4, 1.8, 1.4, PAL.STEEL, 6);
  t.bev(0, 0, 6.8, 11, 6.7, 1.1, BODY, 0.3); // the yoke across the tubes
  t.bev(0, 0, 4, 5.4, 6.1, 0.6, BODY_D, 0.2);
  for (const s of [-1, 1]) {
    t.slab([-2.4, 2.6, s * (TY - 1.1), s * (TY + 1.1), 7.8], [-1.6, 1.8, s * (TY - 0.9), s * (TY + 0.9), 8.6], PAL.STEEL); // cradle blocks
    t.tube([-4.8, s * 2.6, 9.4], [-4.8, s * 3.9, 9.4], 0.38, 0.38, PAL.STEEL, 6); // handle posts at the rear
  }
  t.tube([-5.6, -3.9, 9.4], [-5.6, 3.9, 9.4], 0.42, 0.42, PAL.GUN, 6); // the grip bar
  t.bev(-5.2, 0, 1.2, 9.4, 8.8, 0.5, PAL.BLACK, 0.12);
  // the low shield: sloped plate, side wings, a stripe on top that shows from above
  t.slab([4.6, 6.2, -5.6, 5.6, 3.4], [3.6, 4.6, -5.6, 5.6, 8.2], camo ? sh.D : BODY);
  for (const s of [-1, 1]) {
    t.slab([2.4, 5.4, s * 5.6, s * 6.1, 3.4], [1.6, 3.8, s * 5.6, s * 6.1, 7.6], BODY_D);
  }
  t.slab([3.3, 4.7, -5.8, 5.8, 8.2], [3.2, 4.4, -5.8, 5.8, 8.7], sh.C); // team stripe on top
  t.box(4.9, 0, 0.5, 12.4, 5.6, 0.7, team ? sh.C : PAL.STEEL); // a band on the plate (lower stripe)
  for (const [y, z] of [[-5.2, 4], [5.2, 4], [-5.2, 7.2], [5.2, 7.2]]) t.tube([4.5, y, z], [4.1, y, z], 0.35, 0.35, PAL.STEEL, 6); // rivets
  t.bev(-10.4, 0, 4.8, 5.4, GZ, 2.2, PAL.WOOD, 0.18); // the gunner's seat: a small chest
  t.box(-10.4, 0, 5.2, 5.8, GZ + 2.2, 0.4, PAL.WOOD_D);
  t.flush(tg, mat);

  // ---- the tubes and sight (they kick back as one) ----
  const heavy = lv > 1 ? heavyGun('pak', 'aegis', { S, mat, sh, gun, z: TZ }) : null; // from level 2 on another weapon (model-fort-heavy.js)
  if (!heavy) {
    const r = parts(S);
    for (const s of [-1, 1]) {
      const y = s * TY;
      r.tube([TX0, y, TZ], [TX1, y, TZ], 1.45, 1.4, BODY, 8); // launch tube
      r.tube([TX0 - 1.2, y, TZ], [TX0, y, TZ], 1.95, 1.55, PAL.STEEL, 8); // flared rear nozzle
      r.tube([TX0 - 1.25, y, TZ], [TX0 - 1.2, y, TZ], 1.05, 1.05, PAL.BLACK, 8); // its dark throat
      r.tube([TX1 - 1.6, y, TZ], [TX1 + 0.1, y, TZ], 1.62, 1.62, PAL.STEEL, 8); // front collar
      r.tube([TX1 + 0.1, y, TZ], [TX1 + 0.16, y, TZ], 1.15, 1.15, PAL.BLACK, 8); // the dark mouth, seen when the tube is empty
      r.tube([5.2, y, TZ], [5.7, y, TZ], 1.47, 1.47, camo ? sh.T : sh.C, 8); // one narrow band in the team colour
      for (const x of [-2.6, 10.2]) r.tube([x, y, TZ], [x + 0.25, y, TZ], 1.5, 1.5, PAL.STEEL, 8); // the clamps of the tube
      r.tube([-1.6, y, TZ + 1.4], [3.6, y, TZ + 1.4], 0.35, 0.35, PAL.GUN, 6); // a rail on top
    }
    // the optical sight between the tubes: body, objective lens, eyepiece with a rubber cup
    r.bev(0.6, 0, 6.4, 2.2, TZ + 0.6, 2.4, PAL.BLACK, 0.3);
    r.tube([3.8, 0, TZ + 1.9], [6.4, 0, TZ + 1.9], 0.95, 0.85, PAL.GUN, 8);
    r.tube([6.4, 0, TZ + 1.9], [6.5, 0, TZ + 1.9], 0.6, 0.6, PAL.BRASS, 8);
    r.tube([-2.6, 0, TZ + 1.9], [-4.9, 0, TZ + 1.9], 0.6, 0.85, PAL.GUN, 8);
    r.tube([-4.9, 0, TZ + 1.9], [-5.4, 0, TZ + 1.9], 0.95, 0.95, PAL.BLACK, 8);
    r.box(0.6, 0, 1.2, 1.2, TZ + 3, 0.6, PAL.STEEL); // the top knob of the sight
    r.flush(gun, mat);
  }

  // ---- the missile tips: one per tube, shown while it is loaded ----
  const tips = heavy ? heavy.tips : [-1, 1].map((s) => {
    const G = new THREE.Group(), p = parts(S), y = s * TY;
    p.tube([TX1 - 2.2, y, TZ], [TX1 + 1.4, y, TZ], 1.02, 0.95, PAL.OLIVE_D, 8);
    p.tube([TX1 + 0.3, y, TZ], [TX1 + 0.9, y, TZ], 1.06, 1.02, sh.C, 8);
    p.tube([TX1 + 1.4, y, TZ], [TX1 + 1.9, y, TZ], 0.95, 0.5, PAL.OLIVE_L, 8); p.tube([TX1 + 1.9, y, TZ], [TX1 + 3.3, y, TZ], 0.13, 0.13, PAL.STEEL, 5); // blunt nose with its stand-off probe, no cartoon cone
    p.flush(G, mat);
    gun.add(G);
    return G;
  });

  // ---- the gunner: sits on the chest behind the sight, both hands on the grip bar ----
  const man = new THREE.Group(), lean = new THREE.Group(), drop = 6.8, mz = GZ + 2.6 - drop; // his hips (9.3 above his origin) rest on the chest
  man.position.set(-10.4 * S, mz * S, 0);
  man.add(lean); tg.add(man);
  const gz = 9.4 - mz; // the grip bar relative to his origin
  const d = buildSoldier({ g: lean, mat, S, sh, armed: false, weapon: crew, grip: [[4.8, 2.6, gz], [4.8, -2.6, gz]] });
  noShadow(lean); man.userData.crew = true; // a wreck has no crew (buildWreck)
  poseSoldier(d, 0, 0, 0, 0, 0.3, 0.5, false);
  for (const l of d.legs) { l.hip.rotation.z = 1.4; l.knee.rotation.z = -0.55; l.foot.rotation.z = -0.85; l.hip.rotation.y = -0.28 * l.side; }

  const CD = UNITS.pak ? UNITS.pak.cd : 2.4;
  let fired = -1, lastCd = 0, nextTube = 0; // which tube fired last; remembered only to alternate the tubes, never to move anything
  /** Every frame: the gunner flinches with the shot, the fired tube is empty until the next missile is in (about 1 s before the shot). */
  const pose = (u = {}) => {
    const k = u.rc || 0, cd = u.cd || 0;
    if (cd > lastCd + 0.5) { fired = nextTube; nextTube = (nextTube + 1) % tips.length; } // cd jumped up: a shot has just left
    lastCd = cd;
    lean.rotation.z = 0.14 * k; lean.rotation.x = -0.05 * k;
    const empty = fired >= 0 && cd > Math.min(1, CD * 0.4);
    tips.forEach((G, i) => { G.visible = !(empty && i === fired); });
  };
  if (lv > 1) addFortLevel({ lv, kind: 'pak', compact, base, tg, mat, S, sh });
  return { nest: { base, tg, gun, ...(heavy && { one: !!heavy.one, muzzles: heavy.muzzles, backs: heavy.backs }) }, crew: [d], pose, variant: heavy ? 'tf2' : undefined };
}
