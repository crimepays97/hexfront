// model-artillery.js - the artillery emplacement (unit 'mor'): a heavy howitzer on a turntable, laid at a steep angle (ART_EL),
// in a dug-in pit behind a sandbag wall, with its rounds, crates and two of its crew: the layer at the elevating wheel, the
// loader sitting on a crate with the next round. Same interface as the old block model: { tg, bg, ec, es } (turntable, recoiling
// barrel and the direction it slides in), plus pose(u, t) for the crew and the round. Looks only.
// Units are field units: x forward, y sideways, z height.
import * as THREE from 'three';
import { ART_EL, UNITS } from './sim.js';
import { parts, PAL, styleOf, noShadow } from './model-parts.js';
import { buildSoldier, poseSoldier } from './model-soldier.js';
import { flinchAt } from './tank-recoil.js';
import { addFortLevel } from './model-fortlv.js';
import { howitzerUp, shellScale } from './model-fort-howitzer.js';

const PIV = [1.5, 8.6]; // the trunnion: x and height
export const LV_SCALE = [1, 1, 1.18, 1.36]; // size of the ground emplacement by research level (1..3)

export function buildArtillery({ g, mat, S, sh, style = styleOf(), compact = false, lv = 1, crew = '' }) { // compact: the roof version, no pit, no bags, no stores (house-up.js)
  const ec = Math.cos(ART_EL), es = Math.sin(ART_EL), team = style === 'team', camo = style === 'camo';
  const BODY = team ? sh.T : PAL.OLIVE, BODY_D = team ? sh.D : PAL.OLIVE_D, BODY_L = team ? sh.C : PAL.OLIVE_L;

  // ---- the pit: trodden earth, the wall of bags (open to the rear), rounds, crates, the pennant in the team colour ----
  const b = parts(S), SB = [PAL.BAG, PAL.BAG_D, PAL.BAG_L];
  if (compact) { b.bev(0, 0, 24, 22, 0, 0.5, PAL.GUN, 0.4); b.box(-9, 8, 4, 3, 0.55, 0.3, sh.C); for (let i = 0; i < 3; i++) b.shell([-12 + i * 2.5, 12, 0.5], [0, 0, 1]); }
  else {
  b.disc(0, 0, 0, 0.5, 26, PAL.EARTH, 14, 24.5);
  b.disc(0, 0, 0.5, 0.12, 15.5, PAL.EARTH_D, 12);
  for (let row = 0; row < 3; row++) {
    const R = 21 - row * 0.45, n = row === 2 ? 5 : 11 - row, span = row === 2 ? 0.85 : 2.2 - row * 0.1;
    for (let i = 0; i < n; i++) {
      const an = -span + (2 * span * i) / (n - 1);
      b.bag(Math.cos(an) * R, Math.sin(an) * R, 0.5 + row * 2.55, an + Math.PI / 2 + ((i * 5 + row * 3) % 4 - 1.5) * 0.06, SB[(i + row * 2) % 3]);
    }
  }
  for (let i = 0; i < 5; i++) b.shell([-15.5 + i * 2.5, 14.6 - i * 0.5, 0.5], [0, 0, 1]); // rounds standing ready
  b.crate(-16, -12.5, 0.5, 0.25, 9, 5.4, 3.5); b.crate(-15.4, -12.2, 4, 0.1, 8, 5, 3.1); b.crate(-7.5, -17, 0.5, -0.5, 7.5, 5, 3.3);
  b.at(-20, 6, 0.9, 0.5, (q) => { q.bev(0, 0, 9, 5.4, 0, 2.6, PAL.WOOD, 0.18); for (let i = 0; i < 3; i++) q.shell([-3.6, -1.6 + i * 1.6, 3.2], [1, 0, 0], PAL.OLIVE_D, PAL.BRASS, 0.8, 7.2); }); // an open crate with rounds lying in it
  b.tube([-19.5, -18, 0.5], [-19.5, -18, 19], 0.32, 0.26, PAL.WOOD_D, 6); // the pennant on its pole
  b.hull([[-19.5, -18, 18.4], [-19.5, -18, 14.2], [-19.5, -10.4, 16.2], [-19.2, -18, 18.4], [-19.2, -18, 14.2], [-19.2, -10.4, 16.2]], sh.C);
  for (const an of [-0.55, 0.55]) b.box(Math.cos(an) * 21.8, Math.sin(an) * 21.8, 1.2, 3.4, 8.3, 0.25, sh.C); // a cloth marker on the wall, so the side shows from above
  }
  b.flush(g, mat);

  // ---- the turntable: base plate, split trail with spades, the two cheeks that carry the trunnion, elevating wheel, sight ----
  const tg = new THREE.Group();
  tg.position.set(-S, 0, 0);
  g.add(tg);
  const t = parts(S, -1), A = (s, o = 0) => [PIV[0] + s * ec - o * es, 0, PIV[1] + s * es + o * ec]; // a point s along the barrel, o above it
  t.disc(0, 0, 0.6, 0.9, 9.6, BODY_D, 8);
  t.disc(0, 0, 1.5, 0.7, 6.4, PAL.STEEL, 10);
  t.disc(-0.2, 0, 2.2, 0.06, 2.55, PAL.BLACK, 10); // the well the breech drops into when it recoils at this steep angle
  for (const s of [-1, 1]) {
    t.tube([-2, s * 3.2, 2.7], [-15.6, s * 7.2, 1.3], 1.05, 0.85, BODY, 6);
    t.slab([-17.4, -15.2, s * 7.2 - 2.3, s * 7.2 + 2.3, 0.5], [-16.3, -15.5, s * 7.2 - 1.9, s * 7.2 + 1.9, 3.6], PAL.STEEL);
    const y0 = s * 2.6, y1 = s * 3.6, side = [[-4.6, 2.2], [6.2, 2.2], [4.4, 9.8], [2.2, 11], [0.2, 10.8], [-3.6, 7]];
    t.hull(side.flatMap(([x, z]) => [[x, y0, z], [x, y1, z]]), camo ? sh.D : BODY);
    t.hull([[-3, 3], [4.6, 3], [3.4, 8.2], [-2.4, 6]].flatMap(([x, z]) => [[x, y1, z], [x, s * 3.85, z]]), camo ? sh.T : BODY_L); // the raised inner field of the cheek
    for (const [x, z] of [[-3.6, 3], [5.2, 3], [3.6, 9.2], [-2.6, 6.6]]) t.tube([x, y1, z], [x, s * 4, z], 0.32, 0.32, PAL.GUN, 6); // rivets
    t.tube([5.6, s * 3.1, 3.4], A(8.5, -2.2).map((v, i) => (i === 1 ? s * 3.1 : v)), 0.6, 0.45, PAL.STEEL, 6); // equilibrator
    if (!team) t.box(0.8, s * 3.9, 5.4, 0.2, 2.4, 0.9, sh.C); // a stripe of the team colour low on each cheek
  }
  t.tube([PIV[0], -4.3, PIV[1]], [PIV[0], 4.3, PIV[1]], 1, 1, PAL.STEEL, 8); // trunnion
  t.tube([-1.5, 3.6, 9.4], [-1.5, 5, 9.4], 0.42, 0.42, PAL.STEEL, 6); t.tube([-1.5, 5, 9.4], [-1.5, 5.45, 9.4], 1.7, 1.7, PAL.BLACK, 8); // elevating wheel
  t.box(2.6, 4.4, 1.1, 0.9, 11, 2.4, PAL.BLACK); t.tube([2.6, 4.4, 13.4], [4.4, 4.4, 14], 0.5, 0.6, PAL.GUN, 6); // the sight
  // cradle: the sleeve the barrel slides in, the recoil brake below and the recuperator above it (they stay, the barrel moves)
  t.tube(A(0.4), A(2.4), 1.75, 1.75, BODY, 10); t.tube(A(9.2), A(10.4), 1.5, 1.5, BODY, 10);
  t.tube(A(-1, -1.9), A(11.5, -1.9), 0.8, 0.8, BODY_D, 8); t.tube(A(11.5, -1.9), A(12.3, -1.9), 0.55, 0.55, PAL.STEEL, 8);
  t.tube(A(1, 1.75), A(9.5, 1.75), 0.6, 0.6, BODY_D, 8);
  t.crate(-10, -6.5, 0.6, 0.3, 4.6, 5, 2.6); // the loader's seat
  t.flush(tg, mat);

  // ---- the barrel: breech block, a thick and a thin length, the band in the team colour, a double-baffle muzzle brake ----
  const bg = new THREE.Group();
  tg.add(bg);
  const r = parts(S, -1), up = parts(S, -1);
  if (lv > 1) howitzerUp('aegis', lv, { r, t: up, sh, A, BODY, BODY_D, BODY_L }); // level 2 and 3: a longer, heavier gun (model-fort-howitzer.js)
  else {
    r.tube(A(-4.8), A(-0.2), 1.58, 1.58, PAL.GUN, 6); r.tube(A(-5.6), A(-4.8), 0.93, 1.05, PAL.STEEL, 8);
    r.tube(A(-0.2), A(12), 1.18, 1.05, camo ? sh.T : BODY, 8); r.tube(A(12), A(27), 0.9, 0.78, BODY, 8);
    r.tube(A(14), A(15.8), 0.97, 0.94, sh.C, 8);
    r.tube(A(27), A(31), 1.21, 1.21, PAL.GUN, 8);
    for (const s0 of [27.7, 29.4]) r.tube(A(s0), A(s0 + 0.7), 1.46, 1.46, PAL.BLACK, 8);
    r.tube(A(31), A(31.12), 0.65, 0.65, PAL.BLACK, 8);
  }
  r.flush(bg, mat); up.flush(tg, mat);

  // ---- the crew (they turn with the gun) ----
  const man = (x, y, ang, z, grip) => {
    const G = new THREE.Group(), lean = new THREE.Group();
    G.position.set((x + 1) * S, z * S, y * S); G.rotation.y = -ang; G.add(lean); tg.add(G);
    const d = buildSoldier({ g: lean, mat, S, sh, armed: false, weapon: crew, grip });
    noShadow(lean); lean.userData.crew = true; // a wreck has no crew (buildWreck)
    poseSoldier(d, 0, 0, 0, 0, 0.3, 0.5, false);
    return { d, lean };
  };
  const layer = man(-6.2, 7.4, -0.35, 0.6, [[4.6, 0.5, 9.6], [4.6, -0.9, 8.6]]); // stands at the elevating wheel
  const drop = 4.4, loader = man(-10, -6.5, 0.3, 0.6 - drop, [[3.6, 1, 8.6 + drop], [3.6, -1, 8.6 + drop]]); // sits on the crate, the next round across his knees
  for (const l of loader.d.legs) { l.hip.rotation.z = 1.4; l.knee.rotation.z = -0.55; l.foot.rotation.z = -0.85; l.hip.rotation.y = -0.28 * l.side; }
  const round = new THREE.Group(), rc = parts(S);
  rc.shell([-3.4, 0, 0], [1, 0, 0], PAL.OLIVE_D, sh.C, 0.9, 7.4);
  rc.flush(round, mat);
  round.scale.setScalar(shellScale(lv));
  round.position.set(3.4 * S, (8.4 + drop) * S, 0); round.rotation.y = Math.PI / 2;
  loader.lean.add(round);

  const CD = UNITS.mor.cd;
  /** The crew at work: both flinch from the shot, the loader has the next round on his knees from a second after it. */
  const pose = (u, t, m = {}) => {
    const k = flinchAt(m.shot ?? -1), since = m.shot >= 0 ? m.shot : u.cd > 0 ? CD - u.cd : 99;
    layer.lean.rotation.z = 0.2 * k; layer.lean.rotation.x = -0.12 * k; // leans back and away from the blast
    loader.lean.rotation.z = -0.22 * k;
    round.visible = !(since < 1.1); // empty hands right after the shot: the round he held is in the breech
  };
  if (lv > 1) addFortLevel({ lv, kind: 'mor', compact, base: g, tg, mat, S, sh });
  if (lv > 1 && !compact) { // a higher level stands bigger (Bene 19.12.2026): the whole emplacement, pit, gun and crew, in one scaled group (the roof version keeps its size)
    const w = new THREE.Group(), f = LV_SCALE[Math.min(lv, 3)];
    for (const c of [...g.children]) w.add(c);
    w.scale.setScalar(f); g.add(w);
  }
  return { tg, bg, ec, es, piv: [(PIV[0] + 1) * S, PIV[1] * S], pose, crew: [layer.d, loader.d], variant: lv > 1 ? 'tf' + lv : undefined };
}
