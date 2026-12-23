// model-mg.js - the machine-gun nest (unit 'mg'): a heavy water-cooled machine gun on a tripod behind a horseshoe of faceted
// sandbags that is open to the rear, with a gunner sitting behind it, an ammunition belt that runs out of an open box, spent
// brass, spare boxes, a water can, a pennant and a cloth marker. Same interface as the pak and the howitzer:
// { nest: { base, tg, gun }, crew, pose }.
//   base = everything that stands still (the game counter-turns it), tg = what turns to the target (cradle, gunner),
//   gun = what kicks back on the shot (receiver, jacket, muzzle), belt = the ammunition belt (a child of tg, twitches per shot).
// Looks only. Units are field units: x forward, y sideways, z height.
import * as THREE from 'three';
import { parts, PAL, styleOf, noShadow } from './model-parts.js';
import { heavyGun } from './model-fort-heavy.js';
import { buildSoldier, poseSoldier } from './model-soldier.js';
import { addFortLevel } from './model-fortlv.js';

const GZ = 0.5;   // the ground surface
const AZ = 8.2;   // height of the bore axis
const MANX = -8.2; // where the gunner's origin stands

export function buildMg({ g, mat, S, sh, style = styleOf(), compact = false, lv = 1, crew = '' }) { // compact: the roof version, no pit, no bags, no stores (house-up.js)
  const team = style === 'team', camo = style === 'camo';
  const BODY = team ? sh.T : PAL.OLIVE, BODY_D = team ? sh.D : PAL.OLIVE_D;
  const base = new THREE.Group(), tg = new THREE.Group(), gun = new THREE.Group(), belt = new THREE.Group();
  g.add(base, tg);
  tg.add(gun, belt);

  // ---- base: ground, the horseshoe of bags, tripod legs with spades, boxes, brass, can, shovel, pennant, cloth ----
  const b = parts(S), SB = [PAL.BAG, PAL.BAG_D, PAL.BAG_L];
  if (compact) b.bev(0, 0, 15, 14, 0, GZ, PAL.GUN, 0.3); // a steel plate under the tripod instead of the pit
  if (!compact) {
  b.disc(0, 0, 0, GZ, 15, PAL.EARTH, 14, 14);
  b.disc(0, 0, GZ, 0.1, 11.2, PAL.EARTH_D, 12);
  b.disc(-1, 4, GZ + 0.1, 0.08, 3.4, PAL.EARTH, 8); // a worn patch where the brass lands
  // three rows of big bags in a bond, about 250 degrees round the front, open to the rear; the top row has a gap in front: the slot
  const span = 2.18, nb = 8;
  for (let row = 0; row < 3; row++) {
    const R = 11.8 - row * 0.4, z = GZ + row * 2.3;
    const idx = row === 1 ? [...Array(nb).keys()].map((i) => (i + 0.5) / nb) : row === 0 ? [...Array(nb + 1).keys()].map((i) => i / nb) : [...Array(nb - 1).keys()].map((i) => (i + 1) / nb);
    idx.forEach((f, i) => {
      if (row === 2 && Math.abs(f - 0.5) < 0.05) return; // the slot, just below the barrel line
      const an = -span + 2 * span * f;
      b.bag(Math.cos(an) * R, Math.sin(an) * R, z, an + Math.PI / 2 + ((i * 5 + row * 3) % 4 - 1.5) * 0.05, SB[(i + row * 2) % 3], 6.6, 4.0, 2.6);
    });
  }
  // the sill of the slot: a timber plank on the middle row, two short posts hold the bags beside it
  b.bev(11.2, 0, 1.8, 5.0, GZ + 4.9, 0.5, PAL.WOOD, 0.15);
  for (const s of [-1, 1]) b.bev(11.0, s * 3.5, 1.0, 1.0, GZ + 5.4, 2.0, PAL.WOOD_D, 0.15);
  }
  // tripod: two legs to the front, one to the rear; spade plates, a sandbag on each foot
  const feet = [[5.2, 5.8], [5.2, -5.8], [-4.4, 0]];
  for (const [fx, fy] of feet) {
    b.tube([1.0, 0, 5.4], [fx, fy, GZ + 0.5], 0.5, 0.42, BODY_D, 6);
    b.bev(fx, fy, 2.6, 2.2, GZ, 0.45, PAL.GUN, 0.12);
    b.slab([fx + 0.4, fx + 1.0, fy - 0.8, fy + 0.8, GZ + 0.1], [fx + 0.1, fx + 0.5, fy - 0.8, fy + 0.8, GZ + 1.0], PAL.STEEL); // the dug-in spade
    const out = Math.atan2(fy, fx - 1.0);
    if (!compact) b.bag(fx + Math.cos(out) * 2.3, fy + Math.sin(out) * 2.3, GZ, out + Math.PI / 2, SB[(fx > 0 ? 1 : 2)], 4.6, 2.8, 1.8);
    else if (fx > 0) b.bag(fx + 2.2, fy * 0.9, GZ, 0.2, SB[1], 4.6, 2.8, 1.8);
  }
  if (!compact) {
  // ammunition: a stack of closed boxes behind the right wall end, one more and a jerrycan on the left, and the open box with the belt
  b.crate(-11.6, 6.6, GZ, 0.4, 6.4, 4.0, 3.0, PAL.OLIVE_D, PAL.OLIVE); b.crate(-12.0, 6.8, GZ + 3.0, 0.6, 5.8, 3.8, 2.6, PAL.OLIVE_D, PAL.OLIVE);
  b.crate(-12.6, -6.4, GZ, -0.3, 6.0, 3.8, 2.8, PAL.WOOD, PAL.WOOD_D);
  b.at(-9.6, -6.0, 0.4, GZ, (q) => { // jerrycan
    q.bev(0, 0, 2.2, 3.0, 0, 3.6, PAL.OLIVE_L, 0.22); q.bev(0, 0, 2.4, 0.9, 3.6, 0.5, PAL.GUN, 0.12); q.box(0.8, 0, 0.5, 0.6, 3.3, 0.8, PAL.STEEL);
  });
  b.at(-12.4, -2.6, 0.5, GZ, (q) => { // shovel lying on the ground
    q.tube([-2.8, 0, 0.35], [1.2, 0, 0.35], 0.3, 0.3, PAL.WOOD_D, 6); q.slab([1.2, 1.2, -0.8, 0.8, 0.1], [3.2, 3.2, -0.6, 0.6, 0.35], PAL.STEEL);
  });
  }
  b.bev(1.0, -6.2, 5.0, 3.0, GZ, 2.8, PAL.OLIVE_D, 0.2); // the open ammo box beside the tripod
  b.box(1.0, -6.2, 4.2, 2.2, GZ + 2.4, 0.5, PAL.BRASS); // the belt lies coiled in it
  b.slab([-1.5, 3.5, -7.9, -7.6, GZ + 2.8], [-1.5, 3.5, -8.6, -8.3, GZ + 5.6], PAL.OLIVE); // its lid, open and tilted back
  b.disc(7.8, -3.0, GZ, 3.6, 1.5, PAL.OLIVE_L, 8); // the water can
  b.disc(7.8, -3.0, GZ + 3.6, 0.4, 1.6, PAL.STEEL, 8); b.tube([7.8, -3.0, GZ + 4.0], [7.8, -3.0, GZ + 4.4], 0.7, 0.7, BODY_D, 6);
  b.tube([6.5, -3.0, GZ + 2.8], [6.5, -3.0, GZ + 3.9], 0.3, 0.3, PAL.GUN, 6);
  // spent brass on the ejection side
  for (let i = 0; i < 10; i++) {
    const x = -2.0 + ((i * 37) % 11) * 0.26, y = 2.8 + ((i * 53) % 9) * 0.34, h = (i * 29) % 4 === 0 ? 0.35 : 0;
    const a = i * 1.9;
    b.tube([x, y, GZ + 0.35 + h], [x + Math.cos(a) * 0.9, y + Math.sin(a) * 0.9, GZ + 0.35 + h], 0.33, 0.33, PAL.BRASS, 6);
  }
  if (compact) b.box(-3, 5.4, 4, 3, GZ + 0.05, 0.3, sh.C); // cloth marker on the plate
  else {
  // pennant on a pole in the team colour, cloth marker on each wall shoulder (readable from above)
  b.tube([-7.0, -12.2, GZ], [-7.0, -12.2, 19], 0.3, 0.22, PAL.WOOD_D, 6);
  b.hull([[-7.0, -12.2, 18.8], [-7.0, -12.2, 15.0], [-7.0, -7.4, 16.8], [-6.7, -12.2, 18.8], [-6.7, -12.2, 15.0], [-6.7, -7.4, 16.8]], sh.C);
  for (const an of [-0.95, 0.95]) b.at(Math.cos(an) * 11.0, Math.sin(an) * 11.0, an, GZ + 7.3, (q) => q.box(0, 0, 3, 5.2, 0, 0.35, sh.C));
  }
  b.flush(base, mat);

  // ---- the cradle that turns: pedestal, traverse ring, elevation arc, cheeks, trunnion, the gunner's seat ----
  const t = parts(S);
  t.tube([1.0, 0, 5.0], [1.0, 0, 6.2], 1.0, 0.9, PAL.STEEL, 8); // the head of the tripod
  t.disc(1.0, 0, 6.2, 0.4, 2.1, BODY_D, 8); // the traverse ring
  t.disc(1.0, 0, 6.6, 0.2, 1.7, PAL.STEEL, 8);
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; t.box(1.0 + Math.cos(a) * 2.1, Math.sin(a) * 2.1, 0.35, 0.35, 6.3, 0.35, PAL.BLACK); } // scale marks on the ring
  for (const s of [-1, 1]) {
    t.bev(1.0, s * 1.55, 3.2, 0.5, 6.7, 2.4, BODY, 0.18); // cheek plates of the cradle
    t.slab([-3.0, -0.8, s * 0.4, s * 0.7, 6.4], [-3.3, -0.4, s * 0.4, s * 0.7, 7.1], PAL.STEEL); // the elevation arc, a toothed plate
  }
  t.tube([1.0, -2.0, AZ - 0.2], [1.0, 2.0, AZ - 0.2], 0.4, 0.4, PAL.GUN, 6); // trunnion pin
  t.tube([-1.7, 0, 6.2], [-1.7, 0, 7.1], 0.35, 0.35, PAL.STEEL, 6); // elevating screw
  t.tube([-1.7, -1.4, 6.4], [-1.7, -0.4, 6.4], 0.3, 0.3, PAL.BLACK, 6); // its hand wheel
  t.bev(MANX - 0.2, 0, 4.4, 5, GZ, 2.6, PAL.WOOD, 0.2); // the gunner's seat: a small chest
  t.box(MANX - 0.2, 0, 4.8, 5.4, GZ + 2.6, 0.4, PAL.WOOD_D);
  t.flush(tg, mat);

  // ---- the gun that kicks back (about 15 long, back plate to muzzle): receiver, jacket, caps, plug, barrel, booster, hider, hose, grips, sight ----
  const heavy = lv > 1 ? heavyGun('mg', 'aegis', { S, mat, sh, gun, z: AZ }) : null; // from level 2 on another weapon (model-fort-heavy.js)
  if (!heavy) {
    const r = parts(S);
    r.bev(0.0, 0, 6.0, 2.0, AZ - 1.1, 2.2, PAL.GUN, 0.3); // receiver
    r.slab([-2.6, 2.6, -0.8, 0.8, AZ + 1.1], [-2.2, 2.2, -0.6, 0.6, AZ + 1.4], PAL.STEEL); // its top cover
    r.bev(-3.2, 0, 0.8, 2.6, AZ - 0.9, 1.8, PAL.BLACK, 0.15); // back plate
    r.box(-2.4, 0, 1.0, 0.8, AZ - 1.5, 0.45, PAL.STEEL); // trigger housing
    for (const s of [-1, 1]) { // spade grips
      r.tube([-3.4, s * 0.7, AZ + 0.1], [-4.6, s * 1.4, AZ + 0.4], 0.32, 0.32, PAL.GUN, 6);
      r.tube([-4.6, s * 1.4, AZ - 0.1], [-4.6, s * 1.4, AZ + 0.9], 0.32, 0.32, PAL.BLACK, 6);
    }
    const JC = team ? sh.T : PAL.OLIVE_D;
    r.tube([2.4, 0, AZ], [8.4, 0, AZ], 1.25, 1.25, JC, 8); // the fat cooling jacket
    r.tube([4.6, 0, AZ], [5.8, 0, AZ], 1.33, 1.33, camo ? sh.T : sh.C, 8); // team band
    for (const [x0, x1] of [[2.2, 3.0], [7.9, 8.8]]) r.tube([x0, 0, AZ], [x1, 0, AZ], 1.45, 1.45, PAL.STEEL, 8); // end caps
    r.tube([6.7, 0, AZ + 1.1], [6.7, 0, AZ + 1.5], 0.5, 0.5, PAL.STEEL, 8); r.tube([6.7, 0, AZ + 1.5], [6.7, 0, AZ + 1.8], 0.35, 0.35, PAL.BRASS, 8); // filler plug
    r.tube([7.4, 0, AZ + 1.2], [7.4, 0, AZ + 2.0], 0.28, 0.28, PAL.GUN, 6); // front sight post
    r.tube([8.8, 0, AZ], [9.6, 0, AZ], 0.42, 0.42, PAL.GUN, 8); // bare barrel
    r.tube([9.6, 0, AZ], [10.8, 0, AZ], 0.75, 0.9, PAL.STEEL, 8); // muzzle booster
    r.tube([10.8, 0, AZ], [12.0, 0, AZ], 0.62, 0.5, PAL.GUN, 6); // flash hider
    r.tube([12.0, 0, AZ], [12.06, 0, AZ], 0.32, 0.32, PAL.BLACK, 6); // its dark mouth
    // the hose from the jacket down into the water can
    r.tube([7.8, -0.9, AZ - 1.1], [7.9, -2.2, AZ - 3.0], 0.3, 0.3, PAL.BLACK, 6);
    r.tube([7.9, -2.2, AZ - 3.0], [7.8, -3.0, GZ + 4.2], 0.3, 0.3, PAL.BLACK, 6);
    // tangent sight on the right rear of the receiver
    r.bev(-0.5, 0.5, 1.4, 0.9, AZ + 1.1, 0.5, PAL.STEEL, 0.12);
    r.tube([-0.4, 0.5, AZ + 1.6], [-0.6, 0.5, AZ + 3.0], 0.26, 0.26, PAL.GUN, 6); // the leaf
    r.box(-0.55, 0.5, 0.8, 0.6, AZ + 2.4, 0.4, PAL.BRASS); // the slider
    r.box(0.2, -1.2, 1.4, 0.4, AZ - 0.3, 0.7, PAL.STEEL); // the feed block cover on the belt side
    r.flush(gun, mat);
  }

  // ---- the belt: brass cartridges in steel links from the open box up into the feed block ----
  const path = [[1.0, -5.6, GZ + 3.2], [0.9, -4.9, 4.6], [0.6, -3.8, 6.0], [0.3, -2.5, 7.4], [0.1, -1.3, AZ + 0.1]];
  const n = 9, bp = parts(S);
  const at = (f) => { // a point along the polyline, f 0..1
    const s = f * (path.length - 1), i = Math.min(path.length - 2, Math.floor(s)), k = s - i, a = path[i], c = path[i + 1];
    return [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k, a[2] + (c[2] - a[2]) * k, i];
  };
  for (let i = 0; i < n; i++) {
    const [x, y, z] = at(i / (n - 1));
    bp.tube([x - 0.55, y, z], [x + 0.55, y, z], 0.32, 0.32, PAL.BRASS, 6); // the cartridge case
    bp.tube([x + 0.55, y, z], [x + 0.95, y, z], 0.32, 0.16, PAL.GUN, 6); // its bullet
    bp.box(x - 0.1, y, 0.4, 0.45, z - 0.5, 0.3, PAL.STEEL); // the link under it
  }
  bp.flush(belt, mat);
  belt.visible = !heavy; // the heavy guns feed from their own can, drum or pan

  // ---- the gunner: sits on the chest behind the gun, both hands on the spade grips ----
  const man = new THREE.Group(), lean = new THREE.Group(), drop = 6.8, mz = GZ + 2.6 - drop; // his hips (9.3 above his origin) rest on the chest
  man.position.set(MANX * S, mz * S, 0);
  man.userData.crew = true; // marks the gunner's group for wrecks
  man.add(lean); tg.add(man);
  const gz = AZ + 0.4 - mz, gx = -4.6 - MANX;
  const d = buildSoldier({ g: lean, mat, S, sh, armed: false, weapon: crew, grip: [[gx, 1.4, gz], [gx, -1.4, gz]] });
  noShadow(lean);
  poseSoldier(d, 0, 0, 0, 0, 0.3, 0.5, false);
  for (const l of d.legs) { l.hip.rotation.z = 1.4; l.knee.rotation.z = -0.55; l.foot.rotation.z = -0.85; l.hip.rotation.y = -0.28 * l.side; }

  /** Every frame: the gunner shakes with the shot, the belt jumps one link towards the feed with it. All from u.rc, nothing adds up. */
  const pose = (u = {}) => {
    const k = u.rc || 0;
    lean.rotation.z = 0.05 * k; lean.rotation.x = -0.03 * k;
    lean.position.y = 0.25 * k * S;
    belt.position.set(-0.9 * k * S, 0.35 * k * S, 0.45 * (1 - k) * S * 0.0); // follows the receiver back, hops towards the feed
    belt.rotation.z = 0.025 * k;
  };
  pose();
  if (lv > 1) addFortLevel({ lv, kind: 'mg', compact, base, tg, mat, S, sh });
  return { nest: { base, tg, gun, ...(heavy && { one: !!heavy.one, muzzles: heavy.muzzles, backs: heavy.backs }) }, crew: [d], pose, variant: heavy ? 'tf2' : undefined };
}
