// yard-crew.js - the workers in the yard behind the barracks. Looks only: the rules know just how many there are (b.workers).
// Every worker is the jointed body of the soldiers (model-soldier.js) in work clothes, with a tool and a job at a small work site
// between the buildings: breaking rock, shovelling, carrying crates, pushing a wheelbarrow, welding, hammering, and a foreman.
// Who does what, in which clothes and in which beat follows from his number alone; what he is doing right now from the time.
// So both browsers show the same yard without any random number. The former block figures stay with ?old=workers.
import * as THREE from 'three';
import { mat, WS, f2w } from './models3d.js';
import { collector } from './model-tank.js';
import { buildSoldier, poseSoldier } from './model-soldier.js';
import { Q } from './sim.js';
import { FH, FW } from './field-view.js';
import { RT } from './rt.js';
import { current } from './colors.js';
import { ACCENT, workerFac } from './model-worker.js';
import { inYard, toHalf, yardY } from './yard-half.js';

const S = Q * WS;
const HIPZ = 8.4, HIPY = 1.08, KNEEZ = 4.5, ANK = 1.0, L1 = HIPZ - KNEEZ, L2 = KNEEZ - ANK, SHY = 2.45, SHZ = 14.2, LA = 3.4, LF = 3.3; // the measures of the soldier's body (model-soldier.js)
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), frac = (x) => x - Math.floor(x), mix = (a, b, k) => a + (b - a) * k;
const ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const hsh = (a, b) => frac(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
const DOWN = new THREE.Vector3(0, -1, 0), XA = new THREE.Vector3(1, 0, 0), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), vE = new THREE.Vector3(), q1 = new THREE.Quaternion();

/** Shoulder and elbow of one arm from the point of its hand (chest coordinates: forward, up, sideways); the elbow bends towards the hint. */
function armIK(a, H, hx, hy, hz) {
  v1.subVectors(H, a.sho); const d = Math.max(0.6, Math.min(v1.length(), LA + LF - 0.05)); v1.normalize();
  const al = (LA * LA - LF * LF + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, LA * LA - al * al));
  v2.set(hx, hy, hz); v2.addScaledVector(v1, -v2.dot(v1)).normalize();
  vE.copy(a.sho).addScaledVector(v1, al).addScaledVector(v2, hh);
  v3.copy(a.sho).addScaledVector(v1, d);
  v1.subVectors(vE, a.sho).normalize(); a.s.quaternion.setFromUnitVectors(DOWN, v1);
  v2.subVectors(v3, vE).normalize().applyQuaternion(q1.copy(a.s.quaternion).invert()); a.e.quaternion.setFromUnitVectors(DOWN, v2);
}
/** Hip, knee and ankle of one leg so that its ankle is at (tx, ty, tz); pitch = the boot against the ground. */
function legIK(l, tx, ty, tz, pitch) {
  const off = ty - l.side * HIPY, dv = HIPZ - tz, ax = Math.atan2(off, dv), D = Math.hypot(dv, off);
  const len = clamp(Math.hypot(tx, D), 2.2, L1 + L2 - 0.02);
  const hip = Math.atan2(tx, D) + Math.acos(clamp((L1 * L1 + len * len - L2 * L2) / (2 * L1 * len), -1, 1));
  const knee = Math.acos(clamp((L1 * L1 + L2 * L2 - len * len) / (2 * L1 * L2), -1, 1)) - Math.PI;
  l.hip.rotation.set(-ax, 0, hip); l.knee.rotation.z = knee; l.foot.rotation.z = pitch - hip - knee;
}

const H3 = new THREE.Vector3(), H4 = new THREE.Vector3(), dir = new THREE.Vector3();
/** Both hands on a tool: rear hand at R, the other `gap` further along the handle direction (hx, hy, hz); the tool lies in them. */
function grip2(w, rx, ry, rz, hx, hy, hz, gap) {
  const d = w.d; dir.set(hx, hy, hz).normalize();
  H3.set(rx, ry, rz); H4.copy(H3).addScaledVector(dir, gap);
  d.ag.rotation.set(0, 0, 0); if (d.la) d.la.rotation.set(0, 0, 0);
  armIK(d.arms[0], H3, -0.2, -0.6, 1); armIK(d.arms[1], H4, -0.2, -0.6, -1);
  w.tool.visible = true; w.tool.position.set(rx * S, ry * S, rz * S); w.tool.quaternion.setFromUnitVectors(XA, dir);
}
/** Stands with bent knees: the pelvis comes down by `drop`, both feet stay where they are. */
function stance(w, drop, lean, yaw = 0, wide = 0.5, roll = 0) {
  const d = w.d; d.pel.position.y = (HIPZ - drop) * S; d.pel.rotation.set(0, 0, 0);
  for (const l of d.legs) legIK(l, 0.2 + drop * 0.25, l.side * (HIPY + wide), ANK + drop, 0);
  d.up.rotation.set(roll, yaw, -lean);
}
/** One stroke of the pickaxe, p = 0..1: raised over his head, the blow lands at 0.62, back to the start. */
function swing(w, p) {
  const up = p < 0.5 ? ease(p / 0.5) : p < 0.62 ? 1 - ease((p - 0.5) / 0.12) : 0, rec = p > 0.62 ? ease((p - 0.62) / 0.38) : 0; // up: raised, then the blow; rec: back to the start
  const k = p < 0.62 ? up : 0, low = p < 0.5 ? 0 : p < 0.62 ? 1 - up : 1 - rec; // low = how deep in the blow
  stance(w, 0.5 + 1.5 * low, -0.16 * k + 0.5 * low, 0, 0.8);
  grip2(w, mix(mix(3.4, 0.4, k), 4.6, low), mix(mix(9.4, 15.6, k), 8.6, low), 0.5, mix(mix(0.75, -0.35, k), 0.92, low), mix(mix(0.6, 1, k), -0.42, low), -0.25, 3.2);
  w.d.hd.rotation.z = -0.25 * low + 0.2 * k;
}

// ----- height and build of the men (five kinds); what they wear comes from their faction (model-worker.js), the foreman's accent is the colour of his side -----
export const LOOKS = [
  { h: 1.0, w: 1.0 },
  { h: 1.05, w: 0.96 },
  { h: 0.95, w: 1.1 },
  { h: 1.02, w: 1.06 },
  { h: 0.98, w: 0.98 },
];
export const JOBS = ['pick', 'shovel', 'carry', 'barrow', 'weld', 'hammer', 'boss'];
const WOOD = '#7a5632', IRON = '#4b4f55', STEEL = '#8d949a', ROCK = ['#8b8780', '#76726c', '#9a958d'], EARTH = '#6e5a3c', CRATE = '#9a7440', CRATE2 = '#7d5c30', RUST = '#8a4a2a';

// ----- the tools, built along +x from the rear hand -----
const TOOLS = {
  pick(c) { c.limb([-1.2, 0, 0], [9.2, 0, 0], 0.55, WOOD); c.hull([[8.6, 0, -3.6], [8.2, 0.35, -0.2], [8.2, -0.35, -0.2], [9.3, 0.35, 0], [9.3, -0.35, 0], [8.2, 0.35, 0.2], [8.2, -0.35, 0.2], [8.6, 0, 3.6]], IRON); },
  shovel(c) { c.limb([-1.4, 0, 0], [8.4, 0, 0], 0.5, WOOD); c.box(-1.6, 0, 0.5, 1.5, -0.25, 0.5, WOOD); c.hull([[8.2, -1.1, 0.25], [8.2, 1.1, 0.25], [8.2, -1.1, -0.1], [8.2, 1.1, -0.1], [11.4, -0.9, -0.55], [11.4, 0.9, -0.55], [11.9, 0, -0.6], [11.4, -0.9, -0.3], [11.4, 0.9, -0.3]], STEEL); },
  hammer(c) { c.limb([-0.8, 0, 0], [3.6, 0, 0], 0.45, WOOD); c.box(3.6, 0, 1.1, 1.1, -1.3, 2.6, IRON); },
  torch(c) { c.limb([-0.6, 0, 0], [2.6, 0, 0], 0.5, '#2a2822'); c.limb([2.6, 0, 0], [3.8, 0, -0.9], 0.3, STEEL); },
  board(c) { c.box(0.6, 0, 3.4, 2.6, -0.1, 0.2, '#6b4a2a'); c.box(0.7, 0, 2.9, 2.2, 0.1, 0.06, '#efeee6'); c.box(-0.8, 0, 0.3, 1.2, 0.1, 0.14, STEEL); },
  crate(c) { c.box(1.6, 0, 3.6, 4.6, -1.6, 3.2, CRATE); for (const x of [0.2, 3]) c.box(x, 0, 0.5, 4.8, -1.7, 3.4, CRATE2); c.box(1.6, 0, 3.8, 0.5, 1.5, 0.2, CRATE2); },
};
/** The wheelbarrow, in the coordinates of the man who pushes it (he stands at 0, it runs ahead). */
function barrow(g, m) {
  const c = collector(S), l = collector(S), w = new THREE.Group(), load = new THREE.Group(), tip = new THREE.Group();
  for (const s of [-1, 1]) { c.limb([2.0, s * 2.6, 7.4], [8.2, s * 1.5, 3.4], 0.45, WOOD); c.limb([8.2, s * 1.5, 3.4], [11.4, s * 0.6, 1.9], 0.45, WOOD); c.limb([5.4, s * 1.9, 5.1], [5.0, s * 2.0, 0.2], 0.4, IRON); }
  c.hull([[5.2, -2.3, 6.9], [5.2, 2.3, 6.9], [10.6, -1.9, 6.6], [10.6, 1.9, 6.6], [6.4, -1.5, 3.9], [6.4, 1.5, 3.9], [9.6, -1.3, 3.7], [9.6, 1.3, 3.7]], '#5f6f4a'); // the tray
  for (const [x, y, z, r, k] of [[6.6, -0.8, 6.6, 1.3, 0], [8.2, 0.7, 6.8, 1.5, 1], [9.4, -0.6, 6.5, 1.2, 2], [7.4, 0.9, 6.4, 1.1, 1]]) l.hull([[x - r, y, z], [x + r, y, z], [x, y - r, z], [x, y + r, z], [x - r * 0.5, y - r * 0.5, z + r], [x + r * 0.4, y + r * 0.5, z + r * 0.9]], ROCK[k]);
  const wc = collector(S); wc.wheel(0, 0, 1.9, -0.45, 0.45, '#1d1d1d'); wc.wheel(0, 0, 0.9, -0.55, 0.55, STEEL);
  w.position.set(11.4 * S, 1.9 * S, 0); wc.flush(w, m);
  c.flush(tip, m); l.flush(load, m); tip.add(load, w); g.add(tip);
  return { tip, wheel: w, load };
}

/** The work site of one team: what stands there depends on how many workers there are. u = how far behind the own end, v = across (model: field units). */
// From the barracks outwards: crate stacks and carriers (u 425-465), work benches (500), welding plates (550), earth heaps (600),
// the way of the wheelbarrows (640-705) and the rock face at the back (745). Across: v -175..175, the free ground between the buildings.
// CREW_V: where its middle lies across the field, on the plot of the drug lab (only the Cartel builds one, and it has no workers).
const CREW_V = 240;
const ROCKS = (j) => [745, -175 + (j % 8) * 50], PILE = (j) => [600, -150 + ((j >> 1) % 4) * 100], LANE = [-150, -50, 50, 150, -100, 0, 100], BENCH = (j) => -150 + (j % 7) * 50;
export const CREW_SCALE = 0.72; // against a soldier on the field: the yard is built smaller than the battlefield figures
function buildProps(n, m, team) {
  const g = new THREE.Group(), c0 = collector(WS), per = (job) => Math.ceil(Math.max(0, n - JOBS.indexOf(job)) / JOBS.length);
  const tu = (u) => (team ? u : -u), tv = (v) => (team ? -1 : 1) * (v + CREW_V); // u: behind the own end, v: across - as the field sees it for this team
  const c = { box: (u, v, L, Wd, z, h, col) => c0.box(tu(u), tv(v), L, Wd, z, h, col), hull: (pts, col) => c0.hull(pts.map((p) => [tu(p[0]), tv(p[1]), p[2]]), col), flush: (a, b) => c0.flush(a, b) };
  const blob = (u, v, r, h, col, seed, k = 7) => { const pts = []; for (let i = 0; i < k; i++) { const a = (i / k) * 6.283 + hsh(seed, i) * 0.7, rr = r * (0.6 + 0.5 * hsh(seed, i + 9)); pts.push([u + Math.cos(a) * rr, v + Math.sin(a) * rr, 0], [u + Math.cos(a) * rr * 0.55, v + Math.sin(a) * rr * 0.55, h * (0.6 + 0.5 * hsh(seed, i + 20))]); } c.hull(pts, col); };
  for (let j = 0; j < per('pick'); j++) { const [u, v] = ROCKS(j); blob(u + 4, v, 19, 22, ROCK[j % 3], j + 1); blob(u + 12, v + 10, 12, 13, ROCK[(j + 1) % 3], j + 31, 6); blob(u - 9, v - 11, 6, 5, ROCK[(j + 2) % 3], j + 61, 5); blob(u - 12, v + 9, 4, 3, ROCK[j % 3], j + 71, 5); }
  for (let j = 0; j < Math.ceil(per('shovel') / 2); j++) { const [u, v] = PILE(j * 2); blob(u, v, 17, 11, EARTH, j + 101, 8); blob(u + 26, v + 3, 12, 6, '#7c6846', j + 131, 7); }
  if (per('carry')) for (const [v, k] of [[-158, 3], [158, 1]]) for (let i = 0; i < k + Math.min(3, per('carry')); i++) { const u = 430 + (i % 3) * 17, z = Math.floor(i / 3) * 10.5; c.box(u, v, 14, 15, z, 10, i % 2 ? CRATE : CRATE2); c.box(u, v, 15, 2, z + 4, 2, '#5c4322'); }
  for (let j = 4; j < Math.min(7, per('barrow')); j++) blob(618, LANE[j], 13, 7, ROCK[(j + 1) % 3], j + 201, 8); // what the barrows between the heaps have tipped out
  for (let j = 0; j < per('weld'); j++) { const u = 548, v = BENCH(j); c.box(u + 9, v, 3, 22, 0, 13, RUST); c.box(u + 9, v, 3.4, 3, 13, 2.2, IRON); for (const s of [-1, 1]) c.box(u + 9, v + s * 9.5, 9, 2.5, 0, 2, IRON); c.box(u + 13, v - 4, 5, 8, 0, 5, '#3c5a70'); } // a steel plate on feet, a gas bottle behind it
  for (let j = 0; j < per('hammer'); j++) { const u = 500, v = BENCH(j) + 25; c.box(u + 11, v, 9, 20, 0, 1.6, WOOD); for (const [a, b] of [[-3, -8], [3, -8], [-3, 8], [3, 8]]) c.box(u + 11 + a, v + b, 1.6, 1.6, 0, 16.5, WOOD); c.box(u + 11, v, 10, 21, 16.5, 1.4, '#8a6a42'); c.box(u + 11, v - 4, 4.5, 7, 17.9, 3.2, IRON); c.box(u + 12, v + 5.5, 3, 6, 17.9, 1.2, STEEL); } // work bench with an anvil block
  c.flush(g, m);
  return g;
}

/**
 * The crews of both teams. parent = the group the workers stand in (field coordinates like the units), usc = size of a unit model,
 * picks = list the pick hits are written to (game.js plays them), fx = createShotFx() for dust and sparks (may be missing).
 */
export function createYardCrew({ parent, usc: unitScale, picks, fx }) {
  const usc = unitScale * CREW_SCALE;
  const W = FW, H = FH, m = (col) => mat(col, false);
  const teams = [0, 1, 2, 3].map(() => ({ g: new THREE.Group(), men: [], props: null, n: -1, key: '' }));
  for (const T of teams) parent.add(T.g);
  let seat = 0; // which team the viewer plays: his own colour is current.own
  const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), sphere = new THREE.Sphere(), _p = new THREE.Vector3();
  const glare = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(190,225,255,0.85)'); gr.addColorStop(1, 'rgba(120,180,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const lightMat = new THREE.SpriteMaterial({ map: glare, transparent: true, depthWrite: false });

  function make(team, i, fac) {
    const pl = team; team &= 1; const job = JOBS[i % JOBS.length], j = Math.floor(i / JOBS.length), look = LOOKS[(job === 'boss' ? j * 2 + 1 : i * 3 + j) % LOOKS.length], tones = ACCENT[fac], accent = job === 'boss' ? (team === seat ? current.own : current.enemy) : tones[(i + j) % tones.length];
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const d = buildSoldier({ g: body, mat: m, S, sh: { T: accent, C: accent, D: accent }, armed: false, weapon: 'wrk-' + fac });
    const hgt = look.h * (0.97 + 0.06 * hsh(i, 3)), wid = look.w * (0.97 + 0.06 * hsh(i, 4));
    g.scale.set(usc * wid, usc * hgt, usc * wid);
    const chest = d.up.children[0], tool = new THREE.Group(); chest.add(tool);
    const kind = { pick: 'pick', shovel: 'shovel', carry: 'crate', weld: 'torch', hammer: 'hammer', boss: 'board' }[job];
    if (kind) { const c = collector(S); TOOLS[kind](c); c.flush(tool, m); }
    const w = { team, pl, i, j, job, g, d, tool, s1: hsh(i, 1), s2: hsh(i, 2), hits: -1, spark: 0 };
    if (job === 'barrow') w.barrow = barrow(g, m);
    if (job === 'weld') { w.light = new THREE.Sprite(lightMat); w.light.scale.setScalar(5 * S); tool.add(w.light); w.light.position.set(4 * S, -1 * S, 0); }
    return w;
  }
  // where a point of the yard (u behind the end, v across) is on the field, and which way "away from the field" points for this team
  const fx_ = (team, u) => (team ? W + u : -u), fy_ = (team, v) => H / 2 + (team ? -1 : 1) * (v + CREW_V);
  const put = (w, u, v, du, dv, z = 0) => { w.g.position.copy(f2w(fx_(w.team, u), fy_(w.team, v), z)); const hx = w.team ? du : -du, hy = w.team ? -dv : dv; w.g.rotation.y = -Math.atan2(hy, hx); w.u = u; w.v = v; };
  function hand(w, side, x, y, z, ex = -0.3, ey = -0.6, ez = side) { const d = w.d, a = d.arms[side > 0 ? 0 : 1]; (side > 0 ? d.ag : d.la || d.ag).rotation.set(0, 0, 0); armIK(a, H3.set(x, y, z), ex, ey, ez); }
  const toolAt = (w, x, y, z, hx, hy, hz) => { w.tool.visible = true; w.tool.position.set(x * S, y * S, z * S); w.tool.quaternion.setFromUnitVectors(XA, dir.set(hx, hy, hz).normalize()); };
  // Small on the screen (the whole field in view) a worker is one baked mesh like the soldiers far away (farPose in model-soldier.js): he keeps
  // his place and his way, the single joints are not drawn. That is 1 draw call per man instead of about 15.
  let farNow = false;
  const pose = (w, mv, a, b, t, s1, s2, aim, gv) => { w.d.lod = farNow; if (farNow) poseSoldier(w.d, mv, 0, 0, t, s1, s2, false, gv || 0); else poseSoldier(w.d, mv, a, b, t, s1, s2, aim, gv, 0, undefined, -1); };
  const dustAt = (w, x, y, n, size) => { if (fx) fx.kit.puffs(inYard(teams[w.pl].g, f2w(x, y, 4)), n, size, 14, 16, 0.7, [0.62, 0.55, 0.45], 0.5, fx.CELL.dust); };

  // ----- the jobs: tt = seconds, each returns nothing and poses the man -----
  const ACT = {
    pick(w, tt) { // swings the pickaxe over his head and drives it into the rock
      const [u, v] = ROCKS(w.j), T = 1.7 + 0.5 * w.s1, ph = tt / T + w.s2, p = frac(ph), hits = Math.floor(ph - 0.62);
      put(w, u - 21, v, 1, 0);
      pose(w, 0, 0, 0, tt * 1000, w.s1, w.s2, false, 0, 0, undefined, -1);
      swing(w, p);
      if (w.hits < 0) w.hits = hits;
      if (hits > w.hits) { w.hits = hits; const x = fx_(w.team, u - 8), y = fy_(w.team, v); if (picks.length < 60) picks.push({ x, y: yardY(teams[w.pl].g, y, H) }); dustAt(w, x, y, 2, 9); if (fx) fx.kit.debris(inYard(teams[w.pl].g, f2w(x, y, 9)), 2, 70, 110, [0.5, 0.48, 0.45], 1.8); }
    },
    shovel(w, tt) { // digs into the heap, lifts, throws it over his shoulder side
      const [u, v] = PILE(w.j), sd = w.j & 1 ? 1 : -1, T = 2.5 + 0.7 * w.s1, p = frac(tt / T + w.s2);
      put(w, u - 4, v + sd * 21, 0.25, -sd);
      pose(w, 0, 0, 0, tt * 1000, w.s1, w.s2, false, 0, 0, undefined, -1);
      const dig = p < 0.3 ? ease(p / 0.3) : p < 0.5 ? 1 - ease((p - 0.3) / 0.2) : 0, thr = p > 0.5 && p < 0.8 ? Math.sin(((p - 0.5) / 0.3) * Math.PI) : 0;
      stance(w, 0.4 + 1.6 * dig, 0.55 * dig - 0.05 * thr, -0.95 * thr * sd, 0.9);
      grip2(w, mix(1.8, 1.2, dig) - 0.8 * thr, mix(10.2, 9.2, dig) + 2.2 * thr, 2.0, mix(0.86, 0.72, dig), mix(-0.25, -0.66, dig) + 0.75 * thr, -0.35, 4.2);
      w.d.hd.rotation.z = -0.3 * dig;
      const n = Math.floor(tt / T + w.s2 - 0.66); if (w.hits < 0) w.hits = n;
      if (n > w.hits) { w.hits = n; dustAt(w, fx_(w.team, u + 22), fy_(w.team, v + sd * 30), 2, 8); }
    },
    carry(w, tt) { // carries crates from one stack to the other and walks back with empty hands
      const u = 428 + (w.j % 4) * 12, V = 136, sp = 52, tw = (2 * V) / sp, pa = 1.3, P = 2 * (tw + pa), t = frac(tt / P + w.s1) * P;
      const leg = t < tw ? 0 : t < tw + pa ? 1 : t < 2 * tw + pa ? 2 : 3, k = leg === 0 ? t / tw : leg === 2 ? (t - tw - pa) / tw : (leg === 1 ? t - tw : t - 2 * tw - pa) / pa;
      const v = leg === 0 ? -V + 2 * V * k : leg === 1 ? V : leg === 2 ? V - 2 * V * k : -V, walking = leg === 0 || leg === 2;
      const turn = walking ? 0 : ease(k), a = (leg === 0 ? 0 : leg === 1 ? turn : leg === 2 ? 1 : 1 + turn) * Math.PI; // faces along +v, turns round at each stack
      put(w, u, v, -Math.sin(a), Math.cos(a));
      pose(w, walking ? sp : 0, 0, 0, tt * 1000, w.s1, w.s2, false, w.i % 5, 0, undefined, -1);
      const bend = walking ? 0 : Math.sin(k * Math.PI), has = leg === 0 || (leg === 3 && k > 0.5) || (leg === 1 && k < 0.5);
      if (!walking) stance(w, 2.2 * bend, 0.6 * bend, 0, 0.6);
      if (has) { grip2(w, 3.3, 10.4 - 3.2 * bend, 2.3, 0, 0, -1, 4.6); w.tool.position.set(3.1 * S, (10.6 - 3.2 * bend) * S, 0); w.tool.quaternion.identity(); w.d.up.rotation.z += 0.1; } // leaning back a little under the load
      else w.tool.visible = false;
    },
    barrow(w, tt) { // pushes the wheelbarrow from the rock to the heap, tips it out and comes back empty
      const v = LANE[w.j % 7], U0 = 705, U1 = 642, sp = 34, tw = (U0 - U1) / sp, pa = 1.6, P = 2 * (tw + pa), t = frac(tt / P + w.s1) * P;
      const leg = t < tw ? 0 : t < tw + pa ? 1 : t < 2 * tw + pa ? 2 : 3, k = leg === 0 ? t / tw : leg === 2 ? (t - tw - pa) / tw : (leg === 1 ? t - tw : t - 2 * tw - pa) / pa;
      const u = leg === 0 ? U0 - (U0 - U1) * k : leg === 1 ? U1 : leg === 2 ? U1 + (U0 - U1) * k : U0, walking = leg === 0 || leg === 2;
      const a = (leg === 0 ? 0 : leg === 1 ? (k > 0.6 ? ease((k - 0.6) / 0.4) : 0) : leg === 2 ? 1 : 1 + ease(k)) * Math.PI; // towards the field first (-u)
      put(w, u, v, -Math.cos(a), -Math.sin(a));
      pose(w, walking ? sp : 0, 0, 0, tt * 1000, w.s1, w.s2, false, w.i % 5, 0, undefined, -1);
      const tipK = leg === 1 && k < 0.6 ? Math.sin((k / 0.6) * Math.PI) : 0, B = w.barrow;
      B.tip.rotation.z = -0.75 * tipK; B.tip.position.y = 0; B.load.visible = leg === 0 || (leg === 1 && k < 0.3) || (leg === 3 && k > 0.5);
      B.wheel.rotation.z = -((leg === 0 ? k : leg === 2 ? 1 - k : 0) * (U0 - U1)) / (1.9 * Q * usc);
      hand(w, 1, 2.0, 7.6 + 4.5 * tipK, 2.6, -0.6, -0.4, 1); hand(w, -1, 2.0, 7.6 + 4.5 * tipK, -2.6, -0.6, -0.4, -1);
      w.d.up.rotation.z = -0.16 - 0.12 * tipK;
      if (leg === 1 && k > 0.25 && w.spark !== Math.floor(tt / P + w.s1)) { w.spark = Math.floor(tt / P + w.s1); dustAt(w, fx_(w.team, 612), fy_(w.team, v), 4, 12); }
    },
    weld(w, tt) { // kneels at the steel plate and welds: light, sparks, then lifts his head and looks at the seam
      const u = 548, v = BENCH(w.j), T = 4.2 + w.s1, p = frac(tt / T + w.s2), on = p < 0.68;
      put(w, u - 5, v, 1, 0);
      pose(w, 0, 0, 0, tt * 1000, w.s1, w.s2, false, 0, 0, undefined, -1);
      const d = w.d; d.pel.position.y = (HIPZ - 3.7) * S; d.pel.rotation.set(0, 0, 0);
      legIK(d.legs[0], 3.0, -HIPY - 0.4, ANK + 3.7, 0); legIK(d.legs[1], -2.6, HIPY + 0.3, ANK + 3.9, -1.1); // one foot forward, the other knee on the ground
      d.up.rotation.set(0, 0.1, -(on ? 0.42 : 0.2));
      const sh = on ? 0.25 * Math.sin(tt * 9 + w.i) : 0;
      hand(w, 1, 5.4, 9.0 + (on ? 0 : 1.2), 1.0 + sh, -0.4, -0.5, 1); toolAt(w, 5.4, 9.0 + (on ? 0 : 1.2), 1.0 + sh, 0.9, -0.4, 0);
      hand(w, -1, 3.4, 8.2, -2.2, -0.4, -0.5, -1);
      d.hd.rotation.z = on ? -0.3 : 0.12;
      const fl = on ? 0.55 + 0.45 * hsh(Math.floor(tt * 28), w.i) : 0; w.light.visible = on; w.light.scale.setScalar((4 + 7 * fl) * S); // the glare of the arc flickers
      if (on && fx && Math.floor(tt * 14) !== w.spark) { w.spark = Math.floor(tt * 14); fx.kit.sparks(inYard(teams[w.pl].g, f2w(fx_(w.team, u + 7), fy_(w.team, v), 15)), 2, 130, 90, 0.35); }
    },
    hammer(w, tt) { // holds a piece on the bench and hammers it: four blows, then he turns it over
      const u = 500, v = BENCH(w.j) + 25, T = 3.6 + 0.8 * w.s1, p = frac(tt / T + w.s2), blows = p < 0.72;
      put(w, u - 2, v + 2, 1, 0);
      pose(w, 0, 0, 0, tt * 1000, w.s1, w.s2, false, 0, 0, undefined, -1);
      const b = blows ? frac((p / 0.72) * 4) : 0, upK = blows ? (b < 0.6 ? ease(b / 0.6) : 1 - ease((b - 0.6) / 0.4)) : 0.25;
      stance(w, 0.5, 0.24 - 0.08 * upK, 0.08, 0.6);
      hand(w, 1, mix(5.2, 3.2, upK), mix(9.6, 14.6, upK), 2.0, -0.6, -0.2, 1); toolAt(w, mix(5.2, 3.2, upK), mix(9.6, 14.6, upK), 2.0, mix(0.95, 0.25, upK), mix(-0.3, 0.97, upK), 0);
      hand(w, -1, 5.0, 9.0, -1.6 + (blows ? 0 : 0.8 * Math.sin((p - 0.72) / 0.28 * Math.PI)), -0.5, -0.5, -1);
      w.d.hd.rotation.z = -0.28;
      const n = Math.floor((tt / T + w.s2) * 4); if (blows && n !== w.spark && b > 0.9) { w.spark = n; if (fx) fx.kit.sparks(inYard(teams[w.pl].g, f2w(fx_(w.team, u + 11), fy_(w.team, v - 4), 22)), 1, 90, 60, 0.2); }
    },
    boss(w, tt) { // the foreman: clipboard in his left hand, looks round, writes, now and then points at something
      const u = 475 + (w.j % 7) * 38, side = w.j & 1 ? 1 : -1, v = side * 200, T = 9 + 3 * w.s1, p = frac(tt / T + w.s2), yaw = 0.7 * Math.sin(tt * 0.31 + w.i);
      put(w, u, v, Math.sin(yaw) * 0.6, -side * Math.cos(yaw));
      pose(w, 0, 0, 0, tt * 1000, w.s1, w.s2, false, 0, 0, undefined, -1);
      const point = p > 0.7 ? Math.sin(((p - 0.7) / 0.3) * Math.PI) : 0, write = p < 0.45 ? 1 : 0;
      stance(w, 0.15, 0.05 - 0.05 * point, 0.25 * point, 0.5);
      hand(w, -1, 3.6, 11.2, -0.9, -0.5, -0.6, -1); toolAt(w, 3.4, 11.3, -0.6, 0.55, 0.6, 0.55);
      if (point > 0.02) hand(w, 1, mix(3.4, 6.4, point), mix(11.4, 13.6, point), mix(0.6, 2.2, point), -0.3, -0.7, 1);
      else hand(w, 1, 3.9 + 0.3 * Math.sin(tt * 11) * write, 11.7, 0.3 + 0.35 * Math.sin(tt * 7) * write, -0.4, -0.6, 1);
      w.d.hd.rotation.set(0, point > 0.02 ? 0.3 * point : write ? 0 : 0.8 * Math.sin(tt * 0.9 + w.i), write ? -0.32 : 0);
    },
  };
  /** A short break in between (not while walking): he straightens up and wipes his forehead, the tool hangs in the other hand. */
  function rest(w, tt) {
    const T = 26 + 22 * hsh(w.i, 7), p = frac(tt / T + hsh(w.i, 8)) * T; if (p > 3.4 || w.job === 'carry' || w.job === 'barrow' || w.job === 'boss') return false;
    const k = Math.sin((p / 3.4) * Math.PI);
    if (k < 0.3) return false;
    pose(w, 0, 0, 0, tt * 1000, w.s1, w.s2, false, 0, 0, undefined, -1);
    stance(w, 0.1, -0.08, 0, 0.6);
    hand(w, 1, 1.9, 17.0 + 0.3 * Math.sin(tt * 6), 0.9 + 0.8 * Math.sin(tt * 5), 0.4, -0.2, 1);
    hand(w, -1, 0.9, 7.4, -3.0, -0.4, -0.2, -1); toolAt(w, 0.9, 7.4, -3.0, 0.2, -1, 0);
    w.d.hd.rotation.set(0, 0, 0.16); if (w.light) w.light.visible = false;
    return true;
  }

  /**
   * Called every frame per team: n workers, t = time in ms, camera = the scene camera (workers out of sight are not posed).
   */
  function sync(pl, n, t, camera, me = 0, duo = false, faction = null) { // pl: the player, team: his side
    const team = pl & 1, T = teams[pl]; toHalf(T.g, pl, duo); const fac = workerFac(faction), key = current.own + current.enemy + me + fac; seat = me;
    if (T.key !== key) { for (const w of T.men) T.g.remove(w.g); T.men.length = 0; T.key = key; }
    while (T.men.length > n) T.g.remove(T.men.pop().g);
    while (T.men.length < n) { const w = make(pl, T.men.length, fac); T.men.push(w); T.g.add(w.g); }
    if (T.n !== n) { if (T.props) { T.g.remove(T.props); T.props.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); } T.props = null; T.n = n; if (n) { T.props = buildProps(n, m, team); T.props.position.copy(f2w(team ? W : 0, H / 2, 0)); T.g.add(T.props); } }
    if (!n) return;
    let seen = true;
    if (camera) { pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); fr.setFromProjectionMatrix(pm); T.g.updateWorldMatrix(true, false); sphere.center.copy(f2w(fx_(team, 580), H / 2, 0)).applyMatrix4(T.g.matrixWorld); sphere.radius = 260 * WS * T.g.getWorldScale(_p).x; seen = fr.intersectsSphere(sphere); }
    T.g.visible = seen;
    if (camera && seen) { const px = (18 * S * usc * T.g.getWorldScale(_p).x * innerHeight * camera.projectionMatrix.elements[5]) / (2 * camera.position.distanceTo(sphere.center)); farNow = farNow ? px < 22 : px < 17; if (T.barrowsOn !== !farNow) { T.barrowsOn = !farNow; for (const w of T.men) if (w.barrow) w.barrow.tip.visible = !farNow; } } else farNow = false;
    if (!seen) { for (const w of T.men) w.hits = -1; return; } // nothing to pose, and no burst of pick hits when the camera comes back
    const tt = t / 1000;
    for (const w of T.men) if (w.u === undefined /* new: he needs his place first */ || !rest(w, tt)) ACT[w.job](w, tt);
  }
  return { sync, teams, JOBS, LOOKS };
}

/** One worker by himself, the same jointed body and work clothes as the men in the yard, with the pickaxe in both hands. */
function loneWorker(faction) {
  const m = (col) => mat(col, false), fac = workerFac(faction), accent = ACCENT[fac][0];
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const d = buildSoldier({ g: body, mat: m, S, sh: { T: accent, C: accent, D: accent }, armed: false, weapon: 'wrk-' + fac });
  d.lod = false;
  const tool = new THREE.Group(); d.up.children[0].add(tool);
  const c = collector(S); TOOLS.pick(c); c.flush(tool, m);
  return { g, d, tool };
}
/** The picture of the worker card (card-model.js): he stands ready (Ben 19.12.2026, was the old block figure). */
export function buildCardWorker(faction) {
  const w = loneWorker(faction);
  poseSoldier(w.d, 0, 0, 0, 0, 0, 0, false, 0, 0, undefined, -1);
  swing(w, 0);
  w.g.updateMatrixWorld(true);
  return w.g;
}
/** The worker at work, for the unit window and the show room of the wiki (Bene 27.12.2026): he breaks a rock, with the same stroke as in the yard.
 *  pose(ms) returns true when the pickaxe has just hit; the rock lies at `hit` (model units ahead of him). */
export function buildWorkerShow(faction) {
  const w = loneWorker(faction), group = new THREE.Group(), T = 1.9, c = collector(S); group.add(w.g);
  const blob = (x, y, r, h, col, seed, k) => { const pts = []; for (let i = 0; i < k; i++) { const a = (i / k) * 6.283 + hsh(seed, i) * 0.7, rr = r * (0.7 + 0.4 * hsh(seed, i + 9)); pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr, 0], [x + Math.cos(a) * rr * 0.6, y + Math.sin(a) * rr * 0.6, h * (0.7 + 0.35 * hsh(seed, i + 20))]); } c.hull(pts, col); };
  blob(16.2, 0, 5.2, 5, ROCK[0], 1, 8); blob(19, 4, 3.4, 3.4, ROCK[1], 31, 6); blob(12, -4.6, 1.5, 1.2, ROCK[2], 61, 5); blob(11.4, 4.4, 1, 0.8, ROCK[0], 71, 5);
  c.flush(group, (col) => mat(col, false));
  let hits = -1;
  const pose = (ms) => {
    const ph = ms / 1000 / T, n = Math.floor(ph - 0.62), hit = hits >= 0 && n > hits; hits = n;
    poseSoldier(w.d, 0, 0, 0, ms, 0.4, 0.6, false, 0, 0, undefined, -1);
    swing(w, frac(ph));
    return hit;
  };
  // the picture is measured once by its box: an unseen body as large as the whole stroke, so that the raised pickaxe stays inside and the size does not depend on the moment
  const box = new THREE.Box3(), b2 = new THREE.Box3();
  for (const p of [0, 0.25, 0.5, 0.62]) { pose(p * T * 1000); group.updateMatrixWorld(true); box.union(b2.setFromObject(group)); }
  const size = box.getSize(new THREE.Vector3()), frame = new THREE.Mesh(new THREE.BoxGeometry(size.x, size.y, size.z)); box.getCenter(frame.position); frame.visible = false;
  group.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  group.add(frame); hits = -1;
  return { group, men: [], pose, hit: 12.5 * S };
}
