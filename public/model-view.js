// model-view.js - development view of the soldier models side by side: every weapon, big, walking or standing, with the head turned.
// Open /model-view.html?walk=1&look=0.8&yaw=0.6&zoom=1&aim=0 (w=ak shows one soldier only). Not part of the game.
// mv=65: his speed in field units/s (30 = walk, 65 = run, 180 = sprint); turn=1.57: every man turned on the spot (front), 3.14 (back);
// vr=-1: no changes over time and no values of his own (comparison pictures), vr=0..4: always this change (0 trot, 1 shifts his weapon, 2 glance, 3 stumble, 4 long strides);
// strip=8&step=0.25&t0=3: one soldier at 8 moments 0.25 s apart, frozen (a film strip); speed=4: time runs 4 times faster; seed=7: another man;
// window.measure() gives hip height, hip and shoulder twist and knee angles of every man (degrees).
// flail=12&step=0.08: one soldier at 12 moments of being flung by a tank shell (the limbs as in render3d.js flail(), the body turning over);
// window.slide(vr, mv): runs the first man for 14 s and returns how far a foot that stands on the ground slips (field units; 0 = it stays put);
// window.props() measures every variant: height, head, legs, shoulders, hips, weapon (field units and share of the height).
// cycle=8: one soldier in 8 phases of one stride, frozen; k=mg|mgx|tec shows that unit instead (its gunners use the same body); calls=1 logs draw calls.
import * as THREE from 'three';
import { buildUnit, poseUnit, buildWreck, WS } from './models3d.js';
import { UNITS, Q } from './sim.js';
import { createTankShells } from './tank-shells.js';

const q = new URLSearchParams(location.search), num = (k, d) => (q.has(k) ? Number(q.get(k)) : d);
const CYC = num('cycle', 0); // cycle=6: one soldier (w=) in 6 phases of one step, side by side, time frozen
const STRIP = num('strip', 0), STEP = num('step', 0.25), T0 = num('t0', 0), SPEED = num('speed', 1), SEED = num('seed', 0), VR = q.has('vr') ? num('vr', -1) : undefined;
const UNIT0 = q.get('k') || 'sol';
const FLAIL = num('flail', 0), CX = num('cx', 0), CY = num('cy', UNIT0 === 'bmb' ? 0.3 : 0.07); // cx, cy: the point the camera looks at (close-ups: cy=0.16 is the head)
const KEYS = FLAIL ? Array(FLAIL).fill((q.get('w') || 'ak').split(',')[0]) : STRIP ? Array(STRIP).fill((q.get('w') || 'ak').split(',')[0]) : CYC ? Array(CYC).fill((q.get('w') || 'ak').split(',')[0]) : q.get('w') ? q.get('w').split(',') : ['uzi', 'ak', 'snp', 'snk', 'gue', 'gur', 'rkt', 'grb', 'gl', 'flame', 'jav'];
const cv = document.getElementById('cv'), r = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.shadowMap.enabled = true;
const sc = new THREE.Scene(); sc.background = new THREE.Color('#d8c9a8');
sc.add(new THREE.HemisphereLight('#fff4dd', '#8a7a58', 1.3));
const dl = new THREE.DirectionalLight('#ffffff', 2.4); dl.position.set(-3, 6, 4); dl.castShadow = true; sc.add(dl);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(10, 4), new THREE.MeshLambertMaterial({ color: '#c9b78e' })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; sc.add(ground);
const cam = new THREE.PerspectiveCamera(30, 1, 0.01, 100);
const GAP = CYC || STRIP || FLAIL ? 0.3 : 0.2; // one soldier is about 0.18 tall (field units * S)
const gapOf = (w) => (w === 'gur' ? 0.46 : GAP); // the mounted Guerrillero (gur) is a horse long, side by side he needs more room
const UNIT = q.get('k') || 'sol', TURN = num('turn', 0), MV = num('mv', 30);
const WRECK = num('wreck', 0); // wreck=1: the burnt-out wreck of a vehicle (buildWreck), wreck=0.7 another seed; yr=0.8: turning rate for the bank of an aircraft
const LIST = UNIT === 'sol' ? KEYS : UNIT.split(',');
const men = LIST.map((w, i) => {
  const m = WRECK && UNIT !== 'sol' ? { group: buildWreck(w.split(':')[0], WRECK, w.split(':')[1] || ''), dyn: {} } : UNIT === 'sol' ? buildUnit('sol', q.get('team') === '1', false, w !== 'none', w === 'none' ? '' : w) : buildUnit(w.split(':')[0], q.get('team') === '1', false, true, w.split(':')[1] || q.get('s') || undefined); // k=mg:@krasny,mg:@cartel L2: each entry with its own weapon string
  m.group.rotation.y = TURN;
  m.group.position.x = UNIT === 'sol' ? LIST.slice(0, i).reduce((a, x) => a + gapOf(x), 0) + gapOf(w) / 2 - LIST.reduce((a, x) => a + gapOf(x), 0) / 2 : (i - (LIST.length - 1) / 2) * num('gap', 0.5); m.w = w; sc.add(m.group); return m;
});
const shells = createTankShells({ dyn: sc, S: Q * WS, scale: 1 }); // shoot=4: fires every 4 s; k=zar,zar&age=0.1,0.5: frozen so long after the shot (tanks)
let yaw = num('yaw', 0.5), pitch = num('pitch', 0.25), zoom = num('zoom', UNIT === 'bmb' ? 0.4 : 1);
cv.addEventListener('pointermove', (e) => { if (e.buttons) { yaw -= e.movementX * 0.01; pitch = Math.max(0, Math.min(1.3, pitch + e.movementY * 0.008)); } });
cv.addEventListener('wheel', (e) => { zoom *= e.deltaY > 0 ? 1.1 : 0.9; });
const walk = num('walk', 0), look = num('look', 0), aim = num('aim', 0);
const rnd = (i, k) => { const h = Math.sin((i + SEED * 7.31) * 12.9898 + k * 78.233) * 43758.5453; return h - Math.floor(h); };
// aim=1: a target swinging to both sides (the fortified nest turns to it)
const uOf = (now, i) => ({ t: UNIT === 'sol' ? UNIT : LIST[i].split(':')[0], ...(UNIT === 'sol' && q.has('shoot') ? { rc: Math.max(0, 1 - ((now / 1000) % num('shoot', 3)) * 4) } : {}), ...(aim && UNIT === 'sol' ? { tg: 1 } : {}), ...(q.has('shoot') || q.has('age') ? { fa: 1, cd: (UNITS[LIST[i]]?.cd || 1) - (q.has('age') ? +(q.get('age').split(',')[i] ?? 0) : (now / 1000) % num('shoot', 2)) } : {}), er: num('er', 0), ms: num('ms', 4), nk: num('nk', 0), sk: num('sk', 0), rf: num('rf', 1), ang: 0, ta: 0, rc: q.has('shoot') ? Math.max(0, 1 - 5 * ((now / 1000) % num('shoot', 2))) : num('rc', 0), bk: q.has('sw') ? { ph: 'swing', t: (num('sw', 0) + now / 1000) % num('loop', 1.2) } : undefined, x: 0, y: 0, tg: aim ? { x: 100 * Math.cos(1.1 * Math.sin(now / 1500)), y: 100 * Math.sin(1.1 * Math.sin(now / 1500)) } : undefined, lk: look ? look * Math.sin(now / 900 + i) : 0, ga: q.has('ga') ? num('ga', 0) + (q.has('sweep') ? 1.4 * Math.sin(now / 1800) : 0) : undefined, na: q.has('na') ? q.get('na').split(',').map((v) => (v === '' ? undefined : +v)) : undefined, ns: q.has('na') ? [Math.floor(now / 120), Math.floor(now / 130)] : undefined, empty: num('empty', 0) === 1 }); // ga: the Narco passenger's aim, na: its bed gunners' (empty = no target), empty=1: the boss's SUV with its doors open
const frame = (real) => {
  const now = real * SPEED;
  const W = innerWidth, H = innerHeight; r.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix();
  const span = Math.max(0.3, KEYS.reduce((a, x) => a + gapOf(x), 0)), dist = (span * 1.1 + 0.3) / zoom;
  cam.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, 0.07 + Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist); cam.position.x += CX; cam.position.y += CY - 0.07; cam.lookAt(CX, CY, 0);
  men.forEach((m, i) => {
    const t = now / 1000 + i * 0.37;
    m.yr = num('yr', 0); m.mv = walk ? MV : 0; m.dist = walk ? t * MV : 0; m.gph = CYC ? (i / CYC) * 6.2832 : undefined; m.vr = VR;
    m.s1 = CYC ? 0 : STRIP ? rnd(0, 1) : SEED ? rnd(i, 1) : (i * 0.37) % 1; m.s2 = CYC ? 0.5 : STRIP ? rnd(0, 2) : SEED ? rnd(i, 2) : (i * 0.61) % 1; m.gv = CYC ? 0 : STRIP ? SEED : i + SEED;
    if (FLAIL) { // flung by a tank shell: the same limb values as flail() in render3d.js (kept in step by hand), the body turns over twice and comes to rest on its back
      const HURL = 0.55, BOUNCE = 0.35, a = i * STEP, d = m.dyn, sd = [1, 2, 3, 4, 5, 6, 7, 8].map((k) => rnd(SEED, k));
      if (!m.done) { m.done = 1; poseUnit(m, uOf(0, 0), 1); }
      const air = Math.max(0, 1 - a / (HURL + BOUNCE)), wave = (j) => Math.sin(a * (17 + 7 * sd[j]) + sd[j + 1] * 6.283) * air;
      const rest = 0.18 + 0.82 * air; // at rest he lies flat: legs nearly straight, arms and weapon on his chest, nothing sticking into the ground or up into the air
      d.legs.forEach((l, j) => { l.hip.rotation.z = (j ? -0.55 : 0.75) * rest + 1.1 * wave(j); l.knee.rotation.z = -0.5 * rest - 0.8 * Math.abs(wave(j + 2)); l.foot.rotation.z = 0.4 * wave(j + 1) - 0.5 * (1 - air); l.foot.rotation.y = 0; });
      if (d.ag) { d.ag.rotation.z = 0.9 * air + 1.6 * wave(3); d.ag.rotation.x = 0.8 * wave(4); }
      if (d.la) { d.la.rotation.z = -1.2 * air - 0.1 + 1.6 * wave(5); d.la.rotation.x = -0.9 * wave(2); }
      d.up.rotation.z = 0.35 * air + 0.3 * wave(1); d.up.rotation.x = 0.25 * wave(4);
      const qq = Math.min(1, a / HURL), th = qq * ((4 * Math.PI) / 0.97 + Math.PI / 2) * 0.97, mid = 9 * d.S * (1 - qq);
      m.group.rotation.set(0, 0, -th); m.group.position.y = 0.05 * 4 * qq * (1 - qq) + mid - Math.cos(th) * mid; m.group.position.x = (i - (KEYS.length - 1) / 2) * GAP - Math.sin(th) * mid;
      return;
    }
    if (STRIP) { // a film strip: every man is run once up to his own moment and then stays as he is
      if (!m.done) { m.done = 1; for (let tt = 0, end = (T0 + i * STEP) * 1000; tt <= end; tt += 1000 / 60) poseUnit(m, uOf(tt, 0), tt + 1); }
      return;
    }
    if (UNIT !== 'sol') { m.x0 ??= m.group.position.x; m.group.position.set(m.x0, 0, 0); m.group.rotation.set(0, TURN, 0); } // poseUnit moves and turns the group (recoil)
    const u = uOf(now, i); poseUnit(m, u, now);
    if (m.eject) { m.eject = false; shells.eject(m, u); }
  });
  shells.step(Math.min(0.05, (now - (frame.last ?? now)) / 1000)); frame.last = now;
  r.render(sc, cam); if (q.has('calls')) document.title = 'calls ' + r.info.render.calls + ' tris ' + r.info.render.triangles; requestAnimationFrame(frame);
};
window.props = () => ['uzi', 'ak', 'snp', 'snk', 'gue', 'rkt', 'grb', 'gl', 'flame', 'jav', 'none'].map((w) => {
  const m = buildUnit('sol', false, false, w !== 'none', w === 'none' ? '' : w), d = m.dyn, S = d.S, r2 = (x) => Math.round(x * 100) / 100, pc = (x, h) => Math.round(x / h * 1000) / 10;
  m.group.updateMatrixWorld(true);
  let gun = 0;
  if (d.wg) { // the weapon's own length: its points in its own frame, times its scale
    const inv = d.wg.matrixWorld.clone().invert(), b = new THREE.Box3(), v = new THREE.Vector3();
    d.wg.traverse((o) => { if (o.isMesh) { const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) b.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv)); } });
    const e = b.getSize(new THREE.Vector3()); gun = Math.max(e.x, e.y, e.z) * d.wg.scale.x / S; d.wg.parent.remove(d.wg);
  }
  const own = (g) => { const b = new THREE.Box3(); for (const o of g.children[0].children) if (o.isMesh) b.expandByObject(o); return b; };
  const all = new THREE.Box3().setFromObject(m.group), head = new THREE.Box3().setFromObject(d.hd), hip = own(d.pel), wp = new THREE.Vector3();
  const H = (all.max.y - all.min.y) / S, hipZ = d.legs.reduce((a, l) => a + l.hip.getWorldPosition(wp).y, 0) / 2 / S;
  const sh = d.arms.map((a) => a.s.getWorldPosition(new THREE.Vector3())), shW = sh[0].distanceTo(sh[1]) / S + 2.15; // joint to joint plus one shoulder cap
  const hipW = (hip.max.z - hip.min.z) / S, hd = (head.max.y - head.min.y) / S;
  return { w, height: r2(H), head: r2(hd), headPct: pc(hd, H), legs: r2(hipZ), legsPct: pc(hipZ, H), shoulders: r2(shW), hips: r2(hipW), shoulderToHip: r2(shW / hipW), gun: r2(gun), gunPct: pc(gun, H) };
});
const deg = (x) => Math.round(x * 573) / 10;
window.slide = (vr, mv = 120) => { // a foot flat on the ground must move back exactly as fast as the man moves forward
  const m = men[0], d = m.dyn, S = d.S, v = mv / 2.88, P = new THREE.Vector3(), W = new THREE.Vector3(), W0 = new THREE.Vector3(), Q0 = new THREE.Quaternion(), last = [null, null], sum = [0, 0]; let worst = 0, steps = 0, jumpW = 0, jumpH = 0, jumpZ = 0, z0 = null; // jump*: the largest change within 1/120 s of the weapon (field units), the head (degrees) and the hip height
  m.mv = mv; m.vr = vr; m.gph = undefined; m.s1 = rnd(0, 1); m.s2 = rnd(0, 2); m.gv = SEED;
  for (let tt = 0; tt <= 14000; tt += 1000 / 120) {
    m.dist = (tt / 1000) * mv; poseUnit(m, uOf(tt, 0), tt + 1); m.group.updateMatrixWorld(true);
    if (d.wg) { d.wg.getWorldPosition(W); if (tt > 100) jumpW = Math.max(jumpW, W.distanceTo(W0) / S); W0.copy(W); }
    if (tt > 100) { jumpH = Math.max(jumpH, d.hd.quaternion.angleTo(Q0) * 57.3); jumpZ = Math.max(jumpZ, Math.abs(d.pel.position.y / S - z0)); } Q0.copy(d.hd.quaternion); z0 = d.pel.position.y / S;
    d.legs.forEach((l, i) => { l.foot.getWorldPosition(P); const x = (P.x - m.group.position.x) / S, z = P.y / S;
      if (z < 1.03) { if (last[i] !== null) sum[i] += x - last[i] + v / 120; last[i] = x; } else { if (last[i] !== null) { worst = Math.max(worst, Math.abs(sum[i])); steps++; } last[i] = null; sum[i] = 0; } });
  }
  const r3 = (x) => Math.round(x * 1000) / 1000;
  return { vr, mv, steps, worstSlip: r3(worst), weaponPerTick: r3(jumpW), headDegPerTick: r3(jumpH), hipPerTick: r3(jumpZ) };
};
window.measure = () => men.map((m) => { const d = m.dyn; return d && d.legs ? { hip: Math.round(d.pel.position.y / d.S * 100) / 100, pelvis: deg(d.pel.rotation.y), chest: deg(d.pel.rotation.y + d.up.rotation.y), head: deg(d.pel.rotation.y + d.up.rotation.y + d.hd.rotation.y), kneeL: deg(-d.legs[0].knee.rotation.z), kneeR: deg(-d.legs[1].knee.rotation.z) } : null; });
requestAnimationFrame(frame);
