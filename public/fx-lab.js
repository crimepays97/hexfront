// fx-lab.js - development view of the shot effects (shot-fx.js): one shooter, one target, the real unit models and the real effect code.
// Open /fx-lab.html?w=ak (w = ak|uzi|snp|gl|jav|kol|mini|mas|tec|dro|mg|mgx|pak, tg = mor|sol|kol|dro, d = distance, rate = 0..1, yaw, pitch, zoom, fxmark=1).
// Fire by button or space; the time slider slows everything down to a standstill, "." steps one picture on. Not part of the game.
// The rounds here fly by a few lines of their own (straight to the target, the Javelin up and then down); in the game they come from sim.js.
// Artillery shells and the flame jet are drawn by render3d.js and are not in this view: see test/fx-shots.mjs for pictures of those.
import * as THREE from 'three';
import { buildUnit, poseUnit, f2w, WS } from './models3d.js';
import { createShotFx } from './shot-fx.js';
import { UNITS, WEAPONS } from './sim.js';
import { RT } from './rt.js';
import { createBombFx } from './bomb-fx.js';
import { createRocketFx } from './rocket-fx.js';

const q = new URLSearchParams(location.search), num = (k, d) => (q.has(k) ? Number(q.get(k)) : d), $ = (id) => document.getElementById(id);
const GUNS = { ak: ['sol', 'ak'], uzi: ['sol', 'uzi'], snp: ['sol', 'snp'], gl: ['sol', 'gl'], jav: ['sol', 'jav'], kol: ['kol'], mini: ['mini'], mas: ['mas'], tec: ['tec'], dro: ['dro'], dhe: ['dhe'], mg: ['mg'], mgx: ['mgx'], pak: ['pak'] };
const NAME = { ak: 'Sturmsoldat', uzi: 'Hoodlum', snp: 'Scharfschütze', gl: 'Grenadier', jav: 'Javelin', kol: 'Kampfpanzer', mini: 'Mosquito', mas: 'Mastodon', tec: 'Technical', dro: 'Cobra', dhe: 'DIY-Helikopter', mg: 'MG-Nest', mgx: 'Befestigtes MG-Nest', pak: 'Panzerabwehr' };
for (const k of Object.keys(GUNS)) $('gun').add(new Option(NAME[k], k));
$('gun').value = GUNS[q.get('w')] ? q.get('w') : 'ak'; if (q.get('tg')) $('tgt').value = q.get('tg');
$('rate').value = num('rate', 1); $('auto').checked = num('auto', 1) > 0;

const USC = 2.88, X0 = RT.w / 2 - 150, Y0 = RT.h / 2;
const cv = $('cv'), r = new THREE.WebGLRenderer({ canvas: cv, antialias: true }); r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
const sc = new THREE.Scene(), dyn = new THREE.Group(); sc.add(dyn);
sc.add(new THREE.HemisphereLight('#fff4dd', '#8a7a58', 1.3)); const dl = new THREE.DirectionalLight('#ffffff', 2.2); dl.position.set(-3, 6, 4); sc.add(dl);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshLambertMaterial({ color: '#cdb98c' })); ground.rotation.x = -Math.PI / 2; sc.add(ground);
const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 400);
let yaw = num('yaw', 0.7), pitch = num('pitch', 0.35), zoom = num('zoom', 1), follow = null;
cv.addEventListener('pointermove', (e) => { if (e.buttons) { yaw -= e.movementX * 0.01; pitch = Math.max(0.02, Math.min(1.4, pitch + e.movementY * 0.008)); } });
cv.addEventListener('wheel', (e) => { zoom *= e.deltaY > 0 ? 0.9 : 1.1; });

const unitMap = new Map(), shot = createShotFx({ dyn, unitMap, flash() {} });
const bomb = createBombFx(dyn, f2w, () => {}), bombQ = []; // bomber bomb: 'bmbdrop' now, 'bmbhit' after T seconds (bomb-fx.js; in the game they come from sim.js)
const b = { bullets: [], nades: [], missiles: [] };
let me = null, foe = null, key = '', cd = 0, simT = 0, shots = 0;
function setup() {
  for (const [, e] of unitMap) dyn.remove(e.group); unitMap.clear(); b.bullets = []; b.nades = []; b.missiles = [];
  key = $('gun').value; const [t, w] = GUNS[key], tt = $('tgt').value, D = num('d', t === 'sol' ? 330 : 520);
  me = { id: 1, t, w, team: 0, x: X0, y: Y0, ang: 0, ta: 0, ga: 0, rc: 0, tg: {}, hp: 1, mh: 1 };
  foe = { id: 2, t: tt, w: tt === 'sol' ? 'ak' : undefined, team: 1, x: X0 + D, y: Y0, z: tt === 'dro' ? 120 : 0, ang: Math.PI, ta: Math.PI, rc: 0, hp: 1, mh: 1 };
  for (const u of [me, foe]) { const e = buildUnit(u.t, u.team === 1, false, true, u.w); e.group.scale.setScalar(USC); e.group.position.copy(f2w(u.x, u.y, u.z || 0)); e.group.rotation.y = -u.ang; dyn.add(e.group); unitMap.set(u, e); shot.rig(e, u.t, u.w); }
  cd = 0.3;
}
const stat = () => (me.t === 'sol' ? WEAPONS[me.w] : UNITS[me.t]) || {};
function fire() {
  const s = stat(), e = unitMap.get(me); me.rc = 1; me.cd = Math.max(s.cd || 1, (me.cd || 0) + 0.6); shots++;
  shot.ev({ k: 'fire', u: me });
  const z0 = me.t === 'sol' ? 14 : me.t === 'dro' ? 60 : 24, dx = foe.x - me.x, d = Math.abs(dx), sp = s.bs || 1406;
  if (me.w === 'gl') b.nades.push({ x0: me.x, y0: me.y, x1: foe.x, y1: foe.y, t: 0, T: 0.9, src: me.id });
  else if (me.w === 'jav') { shot.ev({ k: 'javfire', x: me.x, y: me.y }); b.missiles.push({ x: me.x, y: me.y, z: 14, t: 0, tg: foe.id, src: me.id }); }
  else b.bullets.push({ x: me.x + 20, y: me.y, z: z0, vx: sp, vy: 0, vz: (((foe.z || 0) + 10 - z0) / d) * sp, tl: d / sp, l: d / sp, src: me.id, tg: foe.id, big: me.t === 'kol' || me.t === 'mas' || me.t === 'pak', mas: me.t === 'mas', mini: me.t === 'mini' });
  if (e) follow = null;
}
function dropBomb() {
  const mx = (me.x + foe.x) / 2, ev = { k: 'bmbdrop', x: mx - 380, y: Y0 - 40, x1: mx, y1: Y0 + 20, z0: 70, T: 0.9, team: 0 };
  bomb.drop(ev, '#2f78ff'); bombQ.push({ t: ev.T, hit: { k: 'bmbhit', x: ev.x1, y: ev.y1, r1: 100, r2: 150, team: 0 } });
}
function stepSim(dt) {
  for (const o of bombQ) { o.t -= dt; if (o.t <= 0) { bomb.hit(o.hit); o.done = 1; } }
  for (let i = bombQ.length - 1; i >= 0; i--) if (bombQ[i].done) bombQ.splice(i, 1);
  bomb.step(dt);
  simT += dt; cd -= dt; me.rc = Math.max(0, me.rc - dt * 4); if (me.cd !== undefined) me.cd -= dt;
  if ($('auto').checked && cd <= 0) { fire(); cd = Math.max(0.12, Math.min(2.5, stat().cd || 1)); }
  for (const o of b.bullets) { if (o.l < 0) continue; o.l -= dt; o.x += o.vx * dt; o.z += o.vz * dt; if (o.l <= 0) { o.x = foe.x; o.z = (foe.z || 0) + 10; o.l = -1; o.gone = simT; shot.ev({ k: 'hit', x: o.x, y: o.y, z: o.z, big: o.big, tank: foe.t === 'kol', mas: o.mas, team: 0 }); } }
  b.bullets = b.bullets.filter((o) => o.l >= 0 || simT - o.gone < 0.02);
  for (const o of b.nades) { o.t += dt; if (o.t >= o.T && !o.done) { o.done = 1; shot.ev({ k: 'nade', x: o.x1, y: o.y1, r: 150 }); } }
  b.nades = b.nades.filter((o) => !o.done);
  for (const o of b.missiles) { o.t += dt; if (o.t < 0.9) o.z += 520 * dt; else { const dx = foe.x - o.x, dz = (foe.z || 0) + 8 - o.z, d = Math.hypot(dx, dz), st = 1200 * dt; if (d <= st) { o.done = 1; shot.ev({ k: 'javhit', x: foe.x, y: foe.y, z: (foe.z || 0) + 8 }); } else { o.x += (dx / d) * st; o.z += (dz / d) * st; } } }
  b.missiles = b.missiles.filter((o) => !o.done);
}
const rocket = createRocketFx(dyn, f2w, () => {}); let rocketT = 0; // rocket-fx.js: rkt=1 lets a Babushka rocket land (rkt=2 the big missile), for pictures
function advance(dt) {
  rocketT += dt * 1000; rocket.update(rocketT);
  stepSim(dt);
  for (const [u, e] of unitMap) poseUnit(e, u, simT * 1000);
  shot.frame(dt);
  shot.bullets(b.bullets.filter((o) => o.l >= 0 || true), dt); shot.lobbed(b.nades, b.missiles, dt);
  shot.flush();
}
let last = 0, stepOnce = false;
function frame(now) {
  const real = Math.min(0.05, (now - last) / 1000 || 0); last = now;
  const rate = Number($('rate').value), dt = stepOnce ? 1 / 60 : real * rate; stepOnce = false;
  $('rateV').textContent = rate.toFixed(2).replace('.', ',');
  const W = innerWidth, H = innerHeight; r.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix();
  advance(dt);
  const mid = f2w((me.x + foe.x) / 2, Y0, 20), dist = (Math.abs(foe.x - me.x) * WS * 1.5 + 1.2) / zoom;
  cam.position.set(mid.x + Math.sin(yaw) * Math.cos(pitch) * dist, mid.y + Math.sin(pitch) * dist, mid.z + Math.cos(yaw) * Math.cos(pitch) * dist); cam.lookAt(mid);
  $('info').textContent = `Schüsse ${shots} · Quads ${shot.stats.add + shot.stats.solid} · Partikel ${shot.stats.parts}` + (shot.real?.ready ? ` · real ${JSON.stringify(shot.real.stats())}` : '');
  r.render(sc, cam); requestAnimationFrame(frame);
}
$('gun').onchange = setup; $('tgt').onchange = setup; $('fire').onclick = fire; $('bomb').onclick = dropBomb;
$('freeze').onclick = () => { $('rate').value = Number($('rate').value) > 0 ? 0 : 1; };
$('step').onclick = () => { $('rate').value = 0; stepOnce = true; };
$('dark').onchange = () => { ground.material.color.set($('dark').checked ? '#2b2f33' : '#cdb98c'); document.body.style.background = $('dark').checked ? '#2b2f33' : '#cdb98c'; };
addEventListener('keydown', (e) => { if (e.code === 'Space') { e.preventDefault(); fire(); } else if (e.key === 'b') dropBomb(); else if (e.key === 'f') $('freeze').onclick(); else if (e.key === '.') $('step').onclick(); });
window.lab = { fire, dropBomb, bomb, setup, shot, b, get me() { return me; }, table: () => shot.table() };
setup();
// still=<seconds>: for pictures. Runs the effects that long in fixed steps (bomb=1 drops a bomb first, fire=1 fires once) and then freezes time.
if (q.has('still')) {
  for (let i = 0; i < num('bomb', 0); i++) dropBomb();
  if (q.has('fire')) { cd = 99; fire(); }
  if (q.has('rkt')) { rocket.update(0); rocket.hit({ x: (me.x + foe.x) / 2, y: Y0, r: 120, big: num('rkt', 1) > 1 }); }
  for (let t = 0; t < num('still', 1); t += 1 / 60) advance(1 / 60);
  $('rate').value = 0;
}
requestAnimationFrame(frame);
