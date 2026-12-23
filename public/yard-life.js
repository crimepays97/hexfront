// yard-life.js - traffic in the yard behind the barracks, tied to what is built and how it runs. Looks only.
//  - oil rig built: a tank lorry drives its round between the rig and the barracks (two from level 4); out of oil it stands still
//  - chip factory built: a fork lift carries crates from the factory to the barracks
//  - research centre built: people in white coats walk between the centre and the satellite station
//  - a signal mast at every building: green = runs, red flashing = stands still (no oil / no licence), amber flashing = being built
// Everything follows from the state of the match and the time, so both browsers show the same yard. The buildings themselves are
// not touched (models3d.js, base-*.js); this file only adds what moves between them.
import * as THREE from 'three';
import { mat, WS, f2w } from './models3d.js';
import { collector } from './model-tank.js';
import { buildSoldier, poseSoldier } from './model-soldier.js';
import { Q } from './sim.js';
import { FH } from './field-view.js';
import { RT, YARD } from './rt.js';
import { current } from './colors.js';
import { inYard, toHalf } from './yard-half.js';

const S = Q * WS, frac = (x) => x - Math.floor(x), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const hsh = (a, b) => frac(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
const GLASS = '#5f7f8f', TYRE = '#1b1b1b', STEEL = '#9aa1a6', DARK = '#2a2e30';

/** A round like a running track: two straights (from v0 to v1 at u0 and back at u1) joined by half circles. s = way along it. Returns [u, v, du, dv]. */
function track(u0, u1, v0, v1, s) {
  const r = Math.abs(u1 - u0) / 2, L = Math.abs(v1 - v0), sg = Math.sign(v1 - v0), su = Math.sign(u1 - u0), P = 2 * L + 2 * Math.PI * r, um = (u0 + u1) / 2;
  s = ((s % P) + P) % P;
  if (s < L) return [u0, v0 + sg * s, 0, sg];
  s -= L;
  if (s < Math.PI * r) { const a = s / r; return [um - su * r * Math.cos(a), v1 + sg * r * Math.sin(a), su * Math.sin(a), sg * Math.cos(a)]; }
  s -= Math.PI * r;
  if (s < L) return [u1, v1 - sg * s, 0, -sg];
  s -= L; const a = s / r;
  return [um + su * r * Math.cos(a), v0 - sg * r * Math.sin(a), -su * Math.sin(a), -sg * Math.cos(a)];
}
const trackLen = (u0, u1, v0, v1) => 2 * Math.abs(v1 - v0) + Math.PI * Math.abs(u1 - u0);
/** Way along a round that stops for `hold` seconds at every `at` (list of ways): eased in and out. T = seconds, v = speed. */
function withStops(T, v, len, at, hold) {
  const run = len / v, P = run + at.length * hold; let t = ((T % P) + P) % P, s0 = 0, stopped = -1, k = 0;
  const stops = [...at].sort((a, b) => a - b);
  for (let i = 0; i < stops.length; i++) {
    const tt = (stops[i] - s0) / v;
    if (t < tt) return { s: s0 + t * v, stopped, k };
    t -= tt;
    if (t < hold) return { s: stops[i], stopped: i, k: t / hold };
    t -= hold; s0 = stops[i];
  }
  return { s: s0 + t * v, stopped, k };
}

function lorry(team, own) { // tank lorry: cab, tank with bands and a stripe in the colour of the side, three axles
  const g = new THREE.Group(), c = collector(S), col = own ? current.own : current.enemy;
  c.box(0, 0, 31, 6.4, 2.4, 1.3, DARK);
  c.box(11.5, 0, 6.6, 7.6, 3.4, 6.8, '#c9b07a'); c.box(14.4, 0, 1.6, 7.6, 3.4, 3.2, '#b59c68'); // cab and bonnet
  c.box(14.95, 0, 0.3, 6.6, 6.6, 2.8, GLASS); for (const s of [-1, 1]) c.box(12.4, s * 3.85, 2.6, 0.2, 6.6, 2.6, GLASS);
  c.box(15.6, 0, 0.7, 7.8, 2.2, 1.3, DARK); for (const s of [-1, 1]) c.box(15.9, s * 2.9, 0.3, 1.1, 3.9, 0.9, '#f1e6b0');
  c.tube(-14, 7.2, 0, 7.6, 3.7, '#c5c9cc'); c.tube(-14.5, -14, 0, 7.6, 3.3, STEEL); c.tube(7.2, 7.7, 0, 7.6, 3.3, STEEL);
  for (const x of [-9.5, -3.4, 2.7]) c.tube(x, x + 0.6, 0, 7.6, 3.85, STEEL);
  c.tube(-7.6, -1.2, 0, 7.6, 3.78, col); // the stripe of the side
  c.box(-3.4, 0, 2.2, 2.2, 11.2, 0.7, DARK); c.box(-14.9, 1.6, 0.3, 0.3, 3.6, 7.4, STEEL); c.box(-14.9, -1.6, 0.3, 0.3, 3.6, 7.4, STEEL);
  for (const z of [4.6, 6.2, 7.8, 9.4]) c.box(-14.9, 0, 0.3, 3.2, z, 0.3, STEEL); // ladder
  for (const x of [11, -6.5, -11]) for (const s of [-1, 1]) { c.wheel(x, 2.0, 2.0, s * 2.4, s * 4.0, TYRE); c.wheel(x, 2.0, 0.9, s * 3.9, s * 4.1, STEEL); }
  c.flush(g, (k) => mat(k, false));
  return g;
}
function forklift() { // yellow fork lift: counterweight, driver's cage, mast; the forks with a crate run up and down
  const g = new THREE.Group(), c = collector(S), f = new THREE.Group(), fc = collector(S), m = (k) => mat(k, false);
  c.box(-1, 0, 9.6, 5.6, 1.6, 3.6, '#d8a520'); c.box(-4.6, 0, 2.6, 5.6, 1.6, 5.2, '#3a3a36'); // body, counterweight
  for (const [x, y] of [[-3.2, -2.5], [-3.2, 2.5], [2.6, -2.5], [2.6, 2.5]]) c.box(x, y, 0.5, 0.5, 5.2, 6.4, DARK);
  c.box(-0.3, 0, 6.6, 5.8, 11.6, 0.4, DARK); c.box(-1, 0, 2.2, 3, 5.2, 0.9, '#4a3a2a'); c.box(-2.2, 0, 0.7, 3, 5.6, 3.2, '#4a3a2a'); // roof, seat
  for (const s of [-1, 1]) { c.box(4.4, s * 1.7, 0.6, 0.6, 0.8, 13.4, DARK); c.wheel(2.6, 1.7, 1.7, s * 2.4, s * 3.4, TYRE); c.wheel(-3.4, 1.3, 1.3, s * 2.2, s * 3.1, TYRE); }
  c.box(4.4, 0, 0.5, 3.6, 13.6, 0.5, DARK);
  for (const s of [-1, 1]) fc.box(7.6, s * 1.3, 5.6, 0.7, 0, 0.35, STEEL);
  fc.box(4.9, 0, 0.4, 4.2, 0, 3.6, DARK);
  fc.box(7.8, 0, 4.6, 4.8, 0.4, 3.6, '#9a7440'); for (const x of [6.2, 9.4]) fc.box(x, 0, 0.5, 5, 0.3, 3.8, '#7d5c30');
  c.flush(g, m); fc.flush(f, m); g.add(f);
  return { g, forks: f, crate: f.children[f.children.length - 1] };
}
function mast(m) { // signal mast: a pole with a lamp housing; the lamp itself is a small sphere whose colour is set every frame
  const g = new THREE.Group(), c = collector(WS);
  c.box(0, 0, 5, 5, 0, 2, '#6b6d6a'); c.box(0, 0, 1.4, 1.4, 2, 34, '#3a3d3f'); c.box(0, 0, 4, 4, 36, 1.2, '#3a3d3f'); c.box(0, 0, 3, 3, 43.5, 1, '#3a3d3f');
  c.flush(g, m);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(3.1 * WS, 10, 8), new THREE.MeshBasicMaterial({ color: 0x35d46a }));
  lamp.position.y = 40.3 * WS; g.add(lamp);
  return { g, lamp };
}
const COAT = { T: '#e9e9e4', C: '#f6f6f1', D: '#e9e6dc' }, TECH = { T: '#3d4650', C: '#5d6b78', D: '#e8762a' };

/** parent = group in field coordinates (like the units), usc = size of a unit model, fx = createShotFx() for dust (may be missing). */
export function createYardLife({ parent, usc, fx }) {
  const W = RT.w, H = FH, m = (col) => mat(col, false);
  const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), sphere = new THREE.Sphere(), _p = new THREE.Vector3();
  const teams = [0, 1, 2, 3].map(() => ({ g: new THREE.Group(), key: '', lorries: [], lift: null, walkers: [], masts: {} }));
  for (const T of teams) parent.add(T.g);
  const X = (team, u) => (team ? W + u : -u), Y = (team, v) => H / 2 + (team ? -v : v);
  const place = (team, o, u, v, du, dv) => { o.position.copy(f2w(X(team, u), Y(team, v), 0)); o.rotation.y = -Math.atan2(team ? -dv : dv, team ? du : -du); };
  const man = (look) => { const g = new THREE.Group(), body = new THREE.Group(); g.add(body); g.scale.setScalar(usc); return { g, d: buildSoldier({ g: body, mat: m, S, sh: look, armed: false, weapon: '' }) }; };
  const LAMP = { run: new THREE.Color(0x35d46a), stop: new THREE.Color(0xe8372c), build: new THREE.Color(0xf2a51f), off: new THREE.Color(0x30302c) };

  /**
   * Once per frame and team. st = { oil: level, chip, lab, sat, gnss, dry, works: { key: ticks left } } as this browser may see it
   * (the hidden enemy yard arrives empty), t = time in ms, me = the viewer's team.
   */
  function sync(pl, st, t, camera, me = 0, duo = false) { // pl: the player, team: his side
    const team = pl & 1, T = teams[pl]; toHalf(T.g, pl, duo); const key = [current.own, current.enemy, me].join();
    if (T.key !== key) { T.g.clear(); T.lorries = []; T.lift = null; T.walkers = []; T.masts = {}; T.key = key; }
    const any = st.oil > 0 || st.chip || st.lab || st.sat || st.silo || st.meth || Object.keys(st.works || {}).length > 0;
    T.g.visible = any;
    if (!any) return;
    if (camera) { pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); fr.setFromProjectionMatrix(pm); T.g.updateWorldMatrix(true, false); sphere.center.copy(f2w(X(team, 450), H / 2, 0)).applyMatrix4(T.g.matrixWorld); sphere.radius = 950 * WS * T.g.getWorldScale(_p).x; if (!fr.intersectsSphere(sphere)) { T.g.visible = false; return; } }
    const tt = t / 1000;
    // signal masts
    for (const k of ['oil', 'chip', 'lab', 'sat', 'silo', 'meth']) {
      const built = k === 'oil' ? st.oil > 0 : !!st[k], building = !!(st.works && st.works[k] > 0);
      let M = T.masts[k];
      if (!built && !building) { if (M) M.g.visible = false; continue; }
      if (!M) { M = T.masts[k] = mast(m); T.g.add(M.g); M.g.position.copy(f2w(X(team, YARD[k].back - 228), Y(team, YARD[k].side + (YARD[k].side < 0 ? 190 : -190)), 0)); }
      M.g.visible = true;
      const mode = building ? 'build' : (k === 'oil' && st.dry) || (k === 'sat' && !st.gnss) ? 'stop' : 'run', blink = mode === 'run' ? 1 : frac(tt * (mode === 'stop' ? 1.6 : 1.1)) < 0.5 ? 1 : 0;
      M.lamp.material.color.copy(blink ? LAMP[mode] : LAMP.off); M.lamp.scale.setScalar(blink && mode !== 'run' ? 1.25 : 1);
    }
    // drug lab: yellow-green smoke from the chimney of the camper (the same time in both browsers)
    if (st.meth && fx) {
      const n = Math.floor(tt * 5);
      if (n !== T.methPuff) { T.methPuff = n; fx.kit.puffs(inYard(T.g, f2w(X(team, YARD.meth.back + 24), Y(team, YARD.meth.side + 34), 205)), 2, 26, 8, 30, 2.6, [0.66, 0.78, 0.16], 0.6, fx.CELL.smoke); }
    }
    // tank lorries: rig (v = -1150) <-> the lane in front of the barracks; they stand while there is no oil left
    const nL = st.oil > 0 ? (st.oil >= 4 ? 2 : 1) : 0;
    while (T.lorries.length > nL) T.g.remove(T.lorries.pop().g);
    while (T.lorries.length < nL) { const g = lorry(team, team === me); g.scale.setScalar(usc * 0.8); T.g.add(g); T.lorries.push({ g, T0: null, held: 0 }); }
    T.lorries.forEach((L, i) => {
      const u0 = 310, u1 = 345, v0 = -250, v1 = -1400, len = trackLen(u0, u1, v0, v1), fill = Math.abs(v1 - v0) + Math.PI * 17.5 + 40; // the front street between chip factory and oil field; it fills up by the rig
      if (st.dry) L.held += tt - (L.last ?? tt); L.last = tt; // the time it stood does not count: it goes on where it stopped
      const q = withStops(tt - L.held + i * 17, 74, len, [fill, 120], 3.2), [u, v, du, dv] = track(u0, u1, v0, v1, q.s);
      place(team, L.g, u, v, du, dv);
      L.g.position.y = q.stopped < 0 && !st.dry ? 0.25 * WS * Math.sin(tt * 23 + i) : 0; // it shakes a little while it drives
      if (fx && q.stopped < 0 && !st.dry && Math.floor(tt * 7 + i) !== L.puff) { L.puff = Math.floor(tt * 7 + i); fx.kit.puffs(inYard(T.g, f2w(X(team, u - du * 40), Y(team, v - dv * 40), 3)), 1, 13, 8, 10, 0.9, [0.66, 0.57, 0.42], 0.4, fx.CELL.dust); }
    });
    // fork lift: chip factory (v = -330) -> stack at the barracks, the crate goes up at one end and down at the other
    if (!st.chip && T.lift) { T.g.remove(T.lift.g); T.lift = null; }
    if (st.chip && !T.lift) { T.lift = forklift(); T.lift.g.scale.setScalar(usc * 0.85); T.g.add(T.lift.g); }
    if (T.lift) {
      const u0 = 372, u1 = 352, v0 = -330, v1 = -100, len = trackLen(u0, u1, v0, v1), drop = Math.abs(v1 - v0) - 8;
      const q = withStops(tt + 3, 38, len, [6, drop], 2.6), [u, v, du, dv] = track(u0, u1, v0, v1, q.s);
      place(team, T.lift.g, u, v, du, dv);
      const loaded = (q.s >= 6 && q.s < drop) || (q.stopped === 0 && q.k > 0.5) || (q.stopped === 1 && q.k < 0.5), up = q.stopped >= 0 ? Math.sin(q.k * Math.PI) : 0;
      T.lift.forks.position.y = (0.9 + (loaded ? 1.6 : 0) + 4.6 * up) * S; T.lift.crate.visible = loaded;
    }
    // people in white coats between the research centre (v = 820) and the satellite station (v = 1420); a technician at the dish while the licence runs
    const nW = (st.lab ? 2 : 0) + (st.sat && st.gnss ? 1 : 0);
    while (T.walkers.length > nW) T.g.remove(T.walkers.pop().g);
    while (T.walkers.length < nW) { const i = T.walkers.length, w = man(i < 2 && st.lab ? COAT : TECH); T.g.add(w.g); T.walkers.push(w); }
    T.walkers.forEach((w, i) => {
      const u0 = 340 + i * 6, u1 = 358 + i * 6, v0 = i === 2 ? 1250 : 860, v1 = i === 2 ? 1500 : 1380, len = trackLen(u0, u1, v0, v1);
      const q = withStops(tt + i * 11, 34 + 5 * i, len, [Math.abs(v1 - v0) * 0.5, Math.abs(v1 - v0) + 30], 3.5), [u, v, du, dv] = track(u0, u1, v0, v1, q.s), stop = q.stopped >= 0;
      place(team, w.g, u, v, du, dv);
      poseSoldier(w.d, stop ? 0 : 34 + 5 * i, 0, 0, t, hsh(i, 1), hsh(i, 2), false, i % 5, stop ? 0.9 * Math.sin(q.k * Math.PI * 2) : 0, undefined, -1); // standing he looks round
    });
  }
  return { sync, teams };
}
