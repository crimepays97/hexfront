// model-tug-new.js - three new figures for the Tug of War: the demolition runner (spr), the biker with an Uzi (bku) and the ninja (nin).
// Each builder takes what buildUnit (models3d.js) hands to every model and returns the moving parts:
//   Object.assign(dyn, TUG_FIGURES.nin.build({ g, mat: (col) => mat(col, ghost), S, sh, rank }));   // rank '', '~2' or '~3'
// The two men stand on the joints of the soldiers (model-soldier.js walks and aims them); only what hangs on the joints is drawn here.
// The biker rides the machete biker's motorcycle (model-biker.js). Units are field units: x forward, y sideways (right +), z height.
import * as THREE from 'three';
import { PERF } from './perf.js';
import { DAY_AIR } from './day-cycle.js';
import { collector } from './model-tank.js';
import { buildSoldier, poseSoldier } from './model-soldier.js';
import { buildBiker } from './model-biker.js';

const SKIN = '#c99470', BLACK = '#141414', STEEL = '#c9d2d8';
const SHOULDER = 14.2, ELBOW = 10.8, PALM = 7.6, SIDE = 2.45, HIP = 8.4, KNEE = 4.5, ANKLE = 1.0; // the joints of model-soldier.js

const inner = (g) => g.children[0]; // a joint group holds its drawing group first (pivotGroup in model-tank.js)
function draw(group, mat, S, fn) { const c = collector(S); fn(c); c.flush(group, mat); }
const ringPts = (x, z, rx, ry, n = 10) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [x + Math.cos(a) * rx, Math.sin(a) * ry, z]; });
/** A smooth body through level cross sections [x, z, rx, ry]. */
const body = (c, secs, col) => { for (let i = 0; i < secs.length - 1; i++) c.hull([...ringPts(...secs[i]), ...ringPts(...secs[i + 1])], col); };

/** Level II: a steel plate on each shoulder; level III: two gold ones. */
function levelMark(c, y, side, rank) {
  const lv = +(rank || '').slice(1) || 1;
  if (lv < 2) return;
  const col = lv > 2 ? '#f0b429' : '#d5dde2';
  c.ball(0, y + side * 0.3, SHOULDER + 0.85, 1.35, 1.3, 0.55, col);
  if (lv > 2) c.ball(0, y + side * 1.0, SHOULDER + 0.05, 1.15, 0.75, 0.45, col);
}

/** Takes a soldier's own clothes and weapon off the joints and draws these instead. */
function dress(d, mat, S, look, key, sh, rank) {
  const old = []; d.rig.traverse((o) => { if (o.isMesh) old.push(o); });
  for (const m of old) m.removeFromParent();
  draw(inner(d.pel), mat, S, look.pelvis);
  for (const l of d.legs) {
    const y = l.side * 1.08;
    draw(inner(l.hip), mat, S, (c) => look.thigh(c, y)); draw(inner(l.knee), mat, S, (c) => look.shin(c, y)); draw(inner(l.foot), mat, S, (c) => look.foot(c, y));
  }
  draw(inner(d.up), mat, S, look.chest);
  draw(inner(d.hd), mat, S, look.head);
  for (const a of d.arms) {
    const y = a.side * SIDE;
    draw(inner(a.s), mat, S, (c) => { look.upper(c, y, a.side); levelMark(c, y, a.side, rank); }); draw(inner(a.e), mat, S, (c) => look.fore(c, y, a.side));
  }
  if (d.wg && look.held) { draw(inner(d.wg), mat, S, look.held); inner(d.wg).traverse((o) => { if (o.isMesh) o.userData.solo = true; }); } // solo: what is thrown can be hidden
  let first = null; d.rig.traverse((o) => { if (!first && o.isMesh) first = o; });
  d.fmat = first.material; d.fshadow = first.castShadow; d.fkey = `tug-${key}|${rank}|${S}|${sh.C}|${first.material.uuid}`; // its own far mesh, never another soldier's
  poseSoldier(d, 0, 0, 0, 0, 0.3, 0.5, false);
}

/** Trousers, boots and sleeves: the same cut for both men, in their own colours. */
const limbs = ({ cloth, shade, boot, hand, wrap }) => ({
  pelvis: (c) => body(c, [[0, 7.4, 1.0, 1.7], [0, HIP, 1.45, 2.15], [0, 10.2, 1.25, 1.85]], shade),
  thigh: (c, y) => { c.rod([0, y, HIP], [0, y, KNEE], 1.15, 0.85, cloth, 9); c.ball(0, y, KNEE, 0.9, 0.9, 0.9, cloth); },
  shin: (c, y) => { c.rod([0, y, KNEE], [0, y, ANKLE], 0.85, 0.65, cloth, 9); if (wrap) for (const z of [1.7, 2.35, 3.0]) c.rod([0, y, z], [0, y, z + 0.35], 0.82, 0.86, wrap, 9); },
  foot: (c, y) => { c.box(0.55, y, 2.6, 1.45, 0, 0.8, boot); c.ball(1.6, y, 0.55, 0.75, 0.72, 0.55, boot); c.rod([0, y, 0.7], [0, y, 1.3], 0.8, 0.7, boot, 9); },
  upper: (c, y) => { c.ball(0, y, SHOULDER, 1.15, 1.15, 1.15, cloth); c.rod([0, y, SHOULDER], [0, y, ELBOW], 1.0, 0.75, cloth, 9); c.ball(0, y, ELBOW, 0.78, 0.78, 0.78, cloth); },
  fore: (c, y) => { c.rod([0, y, ELBOW], [0, y, PALM + 0.3], 0.78, 0.6, cloth, 9); if (wrap) for (const z of [8.3, 8.9]) c.rod([0, y, z], [0, y, z + 0.35], 0.72, 0.74, wrap, 9); c.ball(0, y, PALM, 0.72, 0.68, 0.8, hand); },
});

/** The ninja: all in dark cloth, hooded, a sash and a headband in the team colour, a short sword in his fist, the empty scabbard on his back.
 *  He reads u.cam (cloaked), u.cd (the wind-up is short, the pause after a blow long). Cloaked he leans into his run and casts no shadow; he
 *  shows and hides in a puff of smoke; the blow is a swing from over his head with a bright arc. render3d.js does the see-through. */
export function buildNinja({ g, mat, S, sh, rank = '' }) {
  const CLOTH = '#2a2d38', SHADE = '#191b23', WRAP = '#4a4f60', TEAM = sh.C;
  const d = buildSoldier({ g, mat, S, sh, armed: false, weapon: '' });
  const base = limbs({ cloth: CLOTH, shade: SHADE, boot: BLACK, hand: BLACK, wrap: WRAP });
  const look = {
    ...base,
    fore: (c, y, side) => {
      base.fore(c, y, side);
      if (side < 0) return;
      const z = PALM;
      c.rod([-1.5, y, z], [0.9, y, z], 0.3, 0.3, WRAP, 6); c.ball(-1.65, y, z, 0.38, 0.38, 0.38, TEAM); c.box(1.1, y, 0.4, 1.3, z - 0.65, 1.3, BLACK); // grip, pommel, guard
      c.prism([[1.25, z - 0.42], [7.8, z - 0.2], [9.8, z + 1.1], [7.6, z + 0.62], [1.25, z + 0.46]], y - 0.16, y + 0.16, STEEL); // the blade, its tip swept up
    },
    chest: (c) => {
      body(c, [[0, 9.8, 1.2, 1.75], [0, 12.2, 1.45, 2.05], [0, 14.3, 1.5, 2.45], [0, 15.1, 0.8, 1.2]], CLOTH);
      c.rod([1.5, -1.9, 14.2], [1.45, 1.6, 10.6], 0.34, 0.34, SHADE, 6); c.rod([1.55, 1.9, 14.2], [1.5, -1.6, 10.6], 0.3, 0.3, SHADE, 6); // the crossed lapels
      body(c, [[0, 9.7, 1.45, 2.05], [0, 10.9, 1.5, 2.1]], TEAM); // the sash
      for (const [y, z] of [[-1.5, 7.2], [-0.7, 6.4]]) c.limb([-1.4, -1.3, 10.1], [-1.9, y, z], 0.55, TEAM); // its two ends
      c.rod([-1.9, -2.0, 9.2], [-1.9, 1.7, 15.4], 0.42, 0.42, BLACK, 7); // the scabbard across the back
      c.ball(-1.9, 1.75, 15.5, 0.55, 0.55, 0.4, TEAM); // its empty mouth
    },
    head: (c) => {
      c.rod([0.2, 0, 14.6], [0.25, 0, 15.6], 0.9, 1.0, SHADE, 8); // the cloth round the neck
      body(c, [[0.3, 14.9, 1.3, 1.35], [0.3, 15.7, 1.9, 1.95], [0.3, 16.9, 2.05, 2.1], [0.2, 17.9, 1.55, 1.6], [0.1, 18.4, 0.7, 0.75]], CLOTH); // the hood
      c.box(1.98, 0, 0.55, 2.75, 15.95, 0.85, SKIN); // the slit for the eyes
      for (const s of [-1, 1]) c.box(2.28, s * 0.6, 0.12, 0.5, 16.2, 0.34, BLACK);
      body(c, [[0.25, 16.95, 2.18, 2.22], [0.22, 17.65, 1.95, 1.98]], TEAM); // the headband
      for (const [y, z] of [[-1.5, 15.9], [0.9, 15.2]]) { c.limb([-1.8, 0, 17.2], [-3.7, y * 0.6, z + 0.8], 0.5, TEAM); c.limb([-3.7, y * 0.6, z + 0.8], [-5.2, y, z], 0.42, TEAM); } // its two ends fly behind him
    },
  };
  dress(d, mat, S, look, 'nin', sh, rank);
  d.fkey = null; // no far mesh: render3d.js fades the meshes he has when the cloak starts, one swapped in later would be solid
  d.pose = ninjaMoves(d, g, S);
  return d;
}

/** A mesh of his effects: its own (never merged into the body), lit by itself, so it takes the colour of the hour from DAY_AIR. */
function glow(parent, geo, col, opacity) {
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide }));
  m.userData.solo = true; m.userData.col = new THREE.Color(col); m.visible = false; m.castShadow = false; parent.add(m);
  return m;
}
const lit = (m) => m.material.color.setRGB(m.userData.col.r * DAY_AIR.value.x, m.userData.col.g * DAY_AIR.value.y, m.userData.col.b * DAY_AIR.value.z);

/** What the ninja does on top of the soldier's walk: called each frame after it. */
function ninjaMoves(d, g, S) {
  const arc = glow(g, new THREE.RingGeometry(6.5 * S, 11 * S, 20, 1, -1.35, 2.7).rotateX(-Math.PI / 2 + 0.45), '#eef6ff', 0.6);
  arc.position.set(1.5 * S, 11.5 * S, 0);
  const ball = new THREE.IcosahedronGeometry(2.2 * S, 1);
  const puff = Array.from({ length: 6 }, (_, i) => glow(g, ball, i % 2 ? '#5a5f6b' : '#787d88', 0.45));
  const arm = d.arms[0].s, elbow = d.arms[0].e;
  const st = {};
  return (u, t, m) => {
    const cam = u.cam ? 1 : 0;
    if (st.cam !== cam) {
      if (st.cam !== undefined && t) st.puffAt = t;
      st.cam = cam;
      g.traverse((o) => { if (o.isMesh) { if (o.userData.shadow === undefined) o.userData.shadow = o.castShadow; o.castShadow = !cam && o.userData.shadow; } }); // a shadow would give him away
    }
    if (st.cd !== undefined && (u.cd || 0) - st.cd > 1) st.hitAt = t; // the pause after a blow has just begun
    st.cd = u.cd || 0;
    if (cam && (m?.mv || 0) > 30) { d.up.rotation.z -= 0.38; d.hd.rotation.z += 0.26; } // low and forward, the eyes up
    const hit = t && st.hitAt !== undefined ? (t - st.hitAt) / 1000 : 9;
    if (!cam && st.cd > 0 && st.cd <= 0.35 && hit > 1) { arm.rotation.set(-0.35, -0.3, 2.7); elbow.rotation.set(0, 0, 0.5); } // the blade over his head
    else if (hit < 0.3) { const k = Math.min(1, hit / 0.18); arm.rotation.set(-0.35 + 0.5 * k, -0.3 + 1.2 * k, 2.6 - 2.0 * k); elbow.rotation.set(0, 0, 0.5 - 0.35 * k); d.up.rotation.z -= 0.25 * k; } // the cut
    arc.visible = hit < 0.22;
    if (arc.visible) { arc.scale.setScalar(0.8 + hit * 1.6); arc.rotation.y = -0.5 + hit * 6; lit(arc); }
    const p = t && st.puffAt !== undefined && !PERF.on ? (t - st.puffAt) / 420 : 1;
    for (let i = 0; i < puff.length; i++) {
      const q = puff[i];
      q.visible = p < 1;
      if (!q.visible) continue;
      const a = i * 1.05, r = (2 + 5 * p) * S;
      q.position.set(Math.cos(a) * r, (4 + (i % 3) * 4.5 + 3 * p) * S, Math.sin(a) * r); q.scale.setScalar(1.25 - p); lit(q);
    }
  };
}

/** The demolition runner: light overalls, a vest and a pack full of red charges, a detonator in his fist, a red lamp that blinks. */
export function buildBlastRunner({ g, mat, S, sh, rank = '' }) {
  const CLOTH = '#a8946a', SHADE = '#7d6c4a', RED = '#c22d20', CAP = '#e8d8a0', TEAM = sh.C;
  const d = buildSoldier({ g, mat, S, sh, armed: false, weapon: '' });
  const stick = (c, x, y, z0, z1, r = 0.55) => { c.rod([x, y, z0], [x, y, z1], r, r, RED, 8); c.rod([x, y, z1], [x, y, z1 + 0.35], r * 0.75, r * 0.6, CAP, 8); };
  const look = {
    ...limbs({ cloth: CLOTH, shade: SHADE, boot: '#3b2f22', hand: SKIN, wrap: null }),
    upper: (c, y) => { c.ball(0, y, SHOULDER, 1.15, 1.15, 1.15, CLOTH); c.rod([0, y, SHOULDER], [0, y, ELBOW], 1.0, 0.75, CLOTH, 9); c.ball(0, y, ELBOW, 0.78, 0.78, 0.78, CLOTH); c.rod([0, y, 12.0], [0, y, 13.0], 1.06, 1.12, TEAM, 9); }, // the armband
    fore: (c, y, side) => {
      c.rod([0, y, ELBOW], [0, y, PALM + 0.3], 0.78, 0.6, CLOTH, 9); c.ball(0, y, PALM, 0.72, 0.68, 0.8, SKIN);
      if (side > 0) { c.rod([0.2, y, PALM - 0.9], [0.2, y, PALM + 1.1], 0.42, 0.42, BLACK, 7); c.ball(0.2, y, PALM + 1.35, 0.5, 0.5, 0.42, '#ff3b24'); } // the detonator, its button under the thumb
    },
    chest: (c) => {
      body(c, [[0, 9.8, 1.2, 1.75], [0, 12.2, 1.4, 2.0], [0, 14.3, 1.45, 2.4], [0, 15.1, 0.8, 1.2]], CLOTH);
      body(c, [[0, 10.4, 1.55, 2.15], [0, 11.1, 1.6, 2.2]], BLACK); // the belt that holds it all
      for (let i = -2; i <= 2; i++) stick(c, 2.05, i * 0.85, 10.6, 13.5); // the sticks on his chest
      c.box(2.1, 0, 1.0, 4.4, 11.5, 0.55, BLACK); // tape round them
      body(c, [[-2.6, 9.9, 1.2, 2.1], [-2.6, 14.9, 1.2, 2.1]], '#4a4a3a'); // the pack
      for (let i = -1; i <= 1; i++) stick(c, -3.55, i * 1.35, 10.0, 16.2, 0.75);
      for (const s of [-1, 1]) c.rod([-1.6, s * 1.7, 14.6], [1.6, s * 1.5, 13.9], 0.28, 0.28, BLACK, 5); // straps over the shoulders
      c.rod([-2.9, 0, 16.6], [-0.5, 2.3, 13.0], 0.14, 0.14, BLACK, 4); c.rod([-0.5, 2.3, 13.0], [0.6, 2.5, 9.0], 0.14, 0.14, BLACK, 4); // the wire to his hand
    },
    head: (c) => {
      c.rod([0.2, 0, 14.6], [0.25, 0, 15.6], 0.8, 0.9, SKIN, 8);
      body(c, [[0.3, 15.0, 1.25, 1.4], [0.3, 15.8, 1.85, 2.0], [0.3, 17.0, 1.9, 2.05], [0.2, 17.7, 1.6, 1.7]], SKIN);
      body(c, [[0.15, 17.1, 2.35, 2.45], [0.1, 18.3, 2.0, 2.1], [0.05, 19.1, 1.0, 1.05]], TEAM); // the helmet
      c.box(2.0, 0, 0.5, 3.1, 16.45, 0.85, BLACK); for (const s of [-1, 1]) c.box(2.3, s * 0.72, 0.12, 1.0, 16.6, 0.55, '#8fd0e8'); // goggles
      c.box(1.9, 0, 0.3, 1.3, 15.45, 0.3, BLACK); // the mouth, shouting
    },
  };
  dress(d, mat, S, look, 'spr', sh, rank);
  const lamp = new THREE.Group(); inner(d.up).add(lamp);
  draw(lamp, mat, S, (c) => { c.ball(-2.6, 0, 17.2, 0.85, 0.85, 0.85, '#ff2a1a'); c.rod([-2.6, 0, 14.9], [-2.6, 0, 16.6], 0.3, 0.3, BLACK, 5); });
  lamp.traverse((o) => { if (o.isMesh) o.userData.solo = true; });
  d.pose = (u, t) => { lamp.visible = !t || Math.floor(t / 160) % 3 !== 0; };
  return d;
}

// ---- the biker with the Uzi ----
/** A large Uzi, the hand at the origin: box body, short barrel, the long magazine out of the grip, a folding stock. */
function uziShape(c) {
  c.box(1.6, 0, 6.6, 1.3, 0.5, 1.8, BLACK); c.box(1.6, 0, 6.0, 0.9, 2.3, 0.35, '#2b2b2c'); c.box(1.4, 0, 0.6, 0.6, 2.65, 0.5, STEEL); // body, rail, cocking knob
  c.rod([4.8, 0, 1.45], [6.4, 0, 1.45], 0.6, 0.6, '#2b2b2c', 8); c.rod([6.4, 0, 1.45], [8.2, 0, 1.45], 0.34, 0.34, BLACK, 7); // barrel nut and barrel
  c.box(0, 0, 1.2, 1.0, -1.1, 1.8, BLACK); c.box(0, 0, 0.8, 0.6, -3.8, 2.8, '#565c60'); // grip, magazine
  c.rod([-1.6, 0, 1.6], [-3.6, 0, 1.6], 0.16, 0.16, STEEL, 5); c.rod([-3.6, 0, 1.9], [-3.6, 0, -0.2], 0.18, 0.18, STEEL, 5); // the stock
}

/** The machete biker's motorcycle, his rider in a helmet of the team colour with an Uzi in the right hand instead of the blade. */
export function buildUziBiker({ g, mat, S, sh, rank = '' }) {
  const b = buildBiker({ g, mat, S, sh, rank }), k = b.bk;
  k.B.clear(); // the machete goes
  const gun = new THREE.Group(); gun.scale.setScalar(0.8); k.B.add(gun); draw(gun, mat, S, uziShape);
  draw(inner(k.d.hd), mat, S, (c) => { // an open helmet over his own head, and goggles
    body(c, [[0.15, 16.95, 2.4, 2.7], [0.05, 18.1, 2.1, 2.3], [0, 18.95, 1.05, 1.15]], sh.C);
    c.box(2.2, 0, 0.45, 3.3, 16.9, 0.7, BLACK); for (const s of [-1, 1]) c.box(2.45, s * 0.75, 0.12, 1.05, 17.0, 0.5, '#e8b54a');
  });
  for (const a of k.d.arms) draw(inner(a.s), mat, S, (c) => levelMark(c, a.side * SIDE, a.side, rank));
  draw(g, mat, S, (c) => { // a pennant on a whip at the back and two panniers in the team colour: it is not the machete biker
    c.rod([-9.6, 0, 8.0], [-11.2, 0, 21.0], 0.18, 0.1, BLACK, 5);
    c.hull([[-11.2, 0.1, 21.0], [-11.2, -0.1, 21.0], [-10.8, 0.1, 17.8], [-10.8, -0.1, 17.8], [-16.0, 0.05, 19.0], [-16.0, -0.05, 19.0]], sh.C);
    for (const s of [-1, 1]) c.box(-7.3, s * 4.75, 3.6, 0.7, 4.6, 2.4, sh.C);
  });
  return { pose: poseUziBiker, bk: k };
}

/** Riding: the gun held up beside him. With a target: arm stretched out towards it (u.ga = its angle from straight ahead, radians), it jumps with each shot. */
function poseUziBiker(u, t, m) {
  const k = m.dyn.bk, S = k.S, dt = k.lt ? Math.min(0.1, (t - k.lt) / 1000) : 0;
  k.lt = t;
  if (!PERF.on) for (const w of k.wheels) w.rotation.z = -(m.dist || 0) / 3.4;
  const yr = m.yr || 0, mv = Math.min(1, (m.mv || 0) / 12);
  k.st += (Math.max(-0.35, Math.min(0.35, -yr * 0.12)) - k.st) * Math.min(1, dt * 10);
  k.fk.G.rotation.y = k.st;
  k.lean += (Math.max(-0.5, Math.min(0.5, yr * 0.16)) - k.lean) * Math.min(1, dt * 6);
  m.group.rotation.x = k.lean; m.group.rotation.z += 0.04 * mv;
  const want = u.tg || (u.rc || 0) > 0.05 ? 1 : 0;
  k.aim = dt ? (k.aim || 0) + (want - (k.aim || 0)) * Math.min(1, dt * 8) : want;
  const a = k.aim, yaw = Math.max(-1.6, Math.min(1.6, u.ga || 0)) * a, kick = (u.rc || 0) * 0.5;
  const mix = (p, q) => p + (q - p) * a;
  const fwd = mix(1.6, 5.0 - kick), side = mix(5.6, 2.4), h = [fwd * Math.cos(yaw) - Math.sin(yaw) * 0.5, side + fwd * Math.sin(yaw), mix(11.4, 13.4)]; // the hand, in the rider's own coordinates
  const c = Math.cos(k.st), s = Math.sin(k.st), hx = k.gripL[0] - 5.6, hy = k.gripL[1];
  k.d.grip[1] = [5.6 + hx * c - hy * s + 1.6, hx * s + hy * c, k.gripL[2] - 0.45]; // the left hand stays on the bars (rider coordinates: the seat is at x -1.6, z 0.45)
  k.d.grip[0] = h;
  k.d.lean = Math.max(k.d.lean || 0, 0.5);
  poseSoldier(k.d, 0, 0, 0, t, m.s1 || 0, m.s2 || 0, false);
  k.d.legs.forEach((l) => { l.hip.rotation.z = 1.05; l.knee.rotation.z = -1.25; l.foot.rotation.z = 0.2; l.hip.rotation.y = -0.2 * l.side; }); // the seat again
  k.B.position.set(h[0] * S, h[2] * S, h[1] * S);
  k.B.rotation.set(0, -yaw, mix(0.65, 0.04) + kick * 0.3); // muzzle up and forward while he rides, level when he shoots
}

/** By the unit keys of the order: the demolition runner, the Uzi biker, the ninja. */
export const TUG_FIGURES = { spr: { build: buildBlastRunner }, bku: { build: buildUziBiker }, nin: { build: buildNinja } };
