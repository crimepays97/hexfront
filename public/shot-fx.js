// shot-fx.js - how shots look: where they leave the weapon (muzzle anchors on every model), muzzle flashes, tracers, casings,
// smoke and what a round does where it arrives. Looks only: the simulation (sim.js) decides who is hit and when; this file only
// moves the PICTURE of a round from the muzzle of the model to the body of its target and never tells the rules anything.
// Everything is drawn with two instanced meshes (one adding light, one solid), so a thousand sparks cost two draw calls.
// Development: ?fxold=1 switches all of it off (the former beams), ?fxmark=1 shows a dot at every anchor.
import { PERF } from './perf.js';
import * as THREE from 'three';
import { WS, f2w } from './models3d.js';
import { Q, UNITS, JAV } from './sim.js';
import { planeZ, planeNear } from './plane-height.js';
import { cityBlocked, houseTop } from './city.js';
import { MAP } from './map-theme.js';
import { REAL } from './real.js'; import { realFx } from './real-fx.js'; // real

const S = Q * WS; // one model unit (as in models3d.js)
const QS = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams('');
export const FX_LIMITS = { add: 1800, solid: 1400, pool: 2600, flashes: 96, casings: 220 }; // most quads per frame (light, solid), most living particles, flashes, casings

// ---------- the atlas: 4 x 4 cells, white shapes with their own alpha ----------
const CELL = { soft: 0, smoke: 1, star: 2, streak: 3, ring: 4, chunk: 5, casing: 6, lick: 7, dust: 8, spark: 9, shard: 10, scorch: 11, wave: 12, blast: 13, rocket: 14, puff: 15 };
function atlas() {
  const N = 128, c = document.createElement('canvas'); c.width = c.height = N * 4;
  const g = c.getContext('2d');
  const hash = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  const noise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j, s) * (1 - a) + hash(i + 1, j, s) * a) * (1 - b) + (hash(i, j + 1, s) * (1 - a) + hash(i + 1, j + 1, s) * a) * b; };
  const fbm = (x, y, s) => 0.55 * noise(x, y, s) + 0.3 * noise(x * 2, y * 2, s + 3) + 0.15 * noise(x * 4, y * 4, s + 7);
  // every cell is painted pixel by pixel: fn(u, v) with u, v in -1..1 returns [grey 0..1, alpha 0..1]
  const paint = (cell, fn) => {
    const img = g.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const [l, a] = fn((x + 0.5) / N * 2 - 1, (y + 0.5) / N * 2 - 1, x, y), p = (y * N + x) * 4, e = Math.min(1, Math.min(x, y, N - 1 - x, N - 1 - y) / 3); // nothing touches the edge of its cell
      img.data[p] = img.data[p + 1] = img.data[p + 2] = 255 * Math.max(0, Math.min(1, l)); img.data[p + 3] = 255 * Math.max(0, Math.min(1, a)) * e;
    }
    g.putImageData(img, (cell % 4) * N, Math.floor(cell / 4) * N);
  };
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  paint(CELL.soft, (u, v) => { const d = Math.hypot(u, v); return [1, Math.pow(Math.max(0, 1 - d), 1.6)]; });
  const cloud = (seed, grain) => (u, v, x, y) => { const n = fbm(x / 26, y / 26, seed), d = Math.hypot(u, v) + (n - 0.5) * 0.75, k = Math.max(0, 1 - d); return [0.62 + 0.38 * fbm(x / 14 + 9, y / 14, seed + 1) + grain * (hash(x, y, seed) - 0.5), k * k * (3 - 2 * k) * (0.55 + n)]; };
  paint(CELL.smoke, cloud(1, 0)); paint(CELL.puff, cloud(5, 0)); paint(CELL.dust, cloud(9, 0.22));
  paint(CELL.star, (u, v) => { // a muzzle flash seen from the side: a hot core and five uneven tongues
    const d = Math.hypot(u, v), an = Math.atan2(v, u); let s = 0;
    for (const [a0, len, wd] of [[0, 0.98, 0.16], [1.15, 0.62, 0.2], [-1.2, 0.68, 0.2], [2.5, 0.46, 0.26], [-2.55, 0.42, 0.26], [0.55, 0.5, 0.14], [-0.5, 0.54, 0.14]]) {
      let da = an - a0; da = Math.atan2(Math.sin(da), Math.cos(da)); s = Math.max(s, Math.max(0, 1 - Math.abs(da) / wd) * Math.max(0, 1 - d / len));
    }
    return [1, Math.max(Math.pow(Math.max(0, 1 - d / 0.42), 1.4), Math.pow(s, 0.8))];
  });
  paint(CELL.streak, (u, v) => { // a tracer: round bright head on the right, a tail thinning out to the left
    const t = (u + 1) / 2, wd = 0.1 + 0.62 * t * t, body = Math.max(0, 1 - Math.abs(v) / wd) * Math.pow(t, 1.3), head = Math.max(0, 1 - Math.hypot((u - 0.72) / 0.26, v / 0.8));
    return [1, Math.min(1, body * 0.9 + head * 1.2) * sm(1, 0.9, u)];
  });
  paint(CELL.ring, (u, v) => { const d = Math.hypot(u, v); return [1, Math.max(0, 1 - Math.abs(d - 0.8) / 0.1) * 0.95]; });
  paint(CELL.wave, (u, v, x, y) => { const d = Math.hypot(u, v), n = fbm(x / 18, y / 18, 3); return [0.8 + 0.2 * n, Math.max(0, 1 - Math.abs(d - 0.72) / 0.24) * (0.5 + 0.6 * n) * sm(0.98, 0.9, d)]; });
  paint(CELL.chunk, (u, v, x, y) => { const an = Math.atan2(v, u), r = 0.5 + 0.22 * Math.sin(an * 3 + 1) + 0.12 * Math.sin(an * 7); return [0.45 + 0.5 * fbm(x / 9, y / 9, 4) - 0.25 * v, Math.hypot(u, v) < r ? 1 : 0]; });
  paint(CELL.shard, (u, v) => [0.55 - 0.35 * v, Math.abs(v) < 0.2 * (1 - Math.abs(u) / 0.9) && Math.abs(u) < 0.9 ? 1 : 0]);
  paint(CELL.casing, (u, v) => { const inside = Math.abs(u) < 0.62 && Math.abs(v) < 0.2, neck = u > 0.4 ? 0.8 : 1; return [(0.55 + 0.45 * (1 - Math.abs(v + 0.06) / 0.2)) * neck, inside ? 1 : 0]; });
  paint(CELL.lick, (u, v, x, y) => { // a tongue of fire along the barrel: broad and white at its root (left), torn towards the tip
    const t = (u + 1) / 2, n = fbm(x / 16, y / 12, 6), wd = (0.2 + 0.5 * Math.sin(Math.min(1, t * 1.6) * Math.PI * 0.75)) * (1 - 0.75 * t * t) * (0.7 + 0.6 * n);
    return [1, Math.max(0, 1 - Math.abs(v) / Math.max(0.02, wd)) * (1 - t * t) * (0.75 + 0.5 * n) * sm(-1, -0.86, u)];
  });
  paint(CELL.spark, (u, v) => { const d = Math.hypot(u, v); return [1, Math.max(Math.max(0, 1 - d / 0.3), 0.35 * Math.max(0, 1 - d))]; });
  paint(CELL.scorch, (u, v, x, y) => { const n = fbm(x / 20, y / 20, 8), d = Math.hypot(u, v) + (n - 0.5) * 0.5; return [0.5 + 0.5 * n, Math.pow(Math.max(0, 1 - d), 1.3) * 1.3]; });
  paint(CELL.blast, (u, v, x, y) => { // a blast seen head on: a white ball with ragged rays
    const d = Math.hypot(u, v), an = Math.atan2(v, u), ray = 0.55 + 0.45 * fbm(an * 2.4 + 9, 0.5, 2) * (0.6 + 0.4 * Math.sin(an * 9)), n = fbm(x / 20, y / 20, 12);
    return [1, Math.max(Math.pow(Math.max(0, 1 - d / 0.5), 1.2), Math.max(0, 1 - d / ray) * 0.75) * (0.8 + 0.4 * n)];
  });
  paint(CELL.rocket, (u, v) => { // a missile body from the side: nose to the right, fins at the tail; grey = paint, shaded from above
    const nose = u > 0.5 ? Math.sqrt(Math.max(0, 1 - ((u - 0.5) / 0.45) ** 2)) : 1, body = Math.abs(v) < 0.17 * nose && u > -0.86 && u < 0.95, fin = u < -0.5 && u > -0.9 && Math.abs(v) < 0.17 + (-(u + 0.5) / 0.4) * 0.34, mid = u > -0.05 && u < 0.12 && Math.abs(v) < 0.3;
    return [(u > 0.6 ? 0.35 : fin && !body ? 0.5 : 0.9) * (0.8 - 0.5 * v), body || fin || mid ? 1 : 0];
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; t.generateMipmaps = true;
  return t;
}

const VS = `attribute vec3 iPos; attribute vec4 iAxis; attribute vec4 iSR; attribute vec4 iCol; varying vec2 vUv; varying vec4 vCol;
void main(){
  vec2 q = position.xy; float sc = length(modelViewMatrix[0].xyz); vec4 mv;
  float cs = cos(iSR.y), sn = sin(iSR.y);
  if (iAxis.w < 0.5) { mv = modelViewMatrix * vec4(iPos, 1.0); mv.xy += vec2(q.x * cs - q.y * sn, q.x * sn + q.y * cs) * iSR.x * sc; } // faces the camera
  else if (iAxis.w < 1.5) { // a ribbon along its axis, turned to the camera
    vec4 a = modelViewMatrix * vec4(iPos - iAxis.xyz * 0.5, 1.0), b = modelViewMatrix * vec4(iPos + iAxis.xyz * 0.5, 1.0);
    vec3 side = cross(b.xyz - a.xyz, (a.xyz + b.xyz) * 0.5); side = normalize(side + vec3(1e-7, 0.0, 0.0));
    mv = mix(a, b, q.x + 0.5); mv.xyz += side * q.y * iSR.x * sc;
  } else { vec2 r = vec2(q.x * cs - q.y * sn, q.x * sn + q.y * cs) * iSR.x; mv = modelViewMatrix * vec4(iPos + vec3(r.x, 0.0, r.y), 1.0); } // lies on the ground
  float cell = iSR.z; vec2 c = vec2(mod(cell, 4.0), floor(cell / 4.0)), u2 = uv * 0.96 + 0.02;
  vUv = vec2((c.x + u2.x) / 4.0, 1.0 - (c.y + 1.0 - u2.y) / 4.0); vCol = iCol;
  gl_Position = projectionMatrix * mv;
}`;
const FS = `uniform sampler2D map; varying vec2 vUv; varying vec4 vCol;
void main(){ vec4 t = texture2D(map, vUv); float a = vCol.a * t.a; if (a < 0.004) discard; gl_FragColor = vec4(vCol.rgb * t.rgb, a); }`;

function quadMesh(max, tex, additive) {
  const geo = new THREE.InstancedBufferGeometry(), base = new THREE.PlaneGeometry(1, 1);
  geo.index = base.index; geo.setAttribute('position', base.attributes.position); geo.setAttribute('uv', base.attributes.uv);
  const arr = { pos: new Float32Array(max * 3), axis: new Float32Array(max * 4), sr: new Float32Array(max * 4), col: new Float32Array(max * 4) };
  const att = {};
  for (const [name, key, n] of [['iPos', 'pos', 3], ['iAxis', 'axis', 4], ['iSR', 'sr', 4], ['iCol', 'col', 4]]) { att[key] = new THREE.InstancedBufferAttribute(arr[key], n); att[key].setUsage(THREE.DynamicDrawUsage); geo.setAttribute(name, att[key]); }
  const mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { map: { value: tex } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = additive ? 8 : 7; geo.instanceCount = 0;
  let n = 0;
  return {
    mesh, get n() { return n; },
    begin() { n = 0; },
    // mode 0: faces the camera, 1: ribbon along (ax, ay, az), 2: flat on the ground
    put(cell, x, y, z, size, rot, r, g, b, a, mode = 0, ax = 0, ay = 0, az = 0) {
      if (n >= max || a <= 0.004 || (PERF.on && cell === CELL.streak)) return; // performance mode: no tracers
      const i3 = n * 3, i4 = n * 4;
      arr.pos[i3] = x; arr.pos[i3 + 1] = y; arr.pos[i3 + 2] = z;
      arr.axis[i4] = ax; arr.axis[i4 + 1] = ay; arr.axis[i4 + 2] = az; arr.axis[i4 + 3] = mode;
      arr.sr[i4] = size; arr.sr[i4 + 1] = rot; arr.sr[i4 + 2] = cell;
      arr.col[i4] = r; arr.col[i4 + 1] = g; arr.col[i4 + 2] = b; arr.col[i4 + 3] = a; n++;
    },
    end() { geo.instanceCount = n; for (const k in att) { att[k].clearUpdateRanges?.(); att[k].addUpdateRange?.(0, n * att[k].itemSize); att[k].needsUpdate = true; } },
  };
}

// ---------- where a model's weapon ends: found from its own geometry, so a reshaped barrel keeps its muzzle ----------
const _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _inv = new THREE.Matrix4();
/** The middle of the end face of everything under `group`, seen along `dir` (in the group's own frame); `pick` narrows it to one side. */
function tipOf(group, dir, pick) {
  group.updateWorldMatrix(true, true); _inv.copy(group.matrixWorld).invert();
  let best = -1e9; const pts = [];
  group.traverse((o) => {
    if (!o.isMesh || !o.geometry?.attributes?.position) return;
    const p = o.geometry.attributes.position; _m.multiplyMatrices(_inv, o.matrixWorld);
    for (let i = 0; i < p.count; i++) { _v.fromBufferAttribute(p, i).applyMatrix4(_m); if (pick && !pick(_v)) continue; const d = _v.dot(dir); pts.push(_v.x, _v.y, _v.z, d); if (d > best) best = d; }
  });
  if (!pts.length) return null;
  const out = new THREE.Vector3(); let n = 0;
  for (let i = 0; i < pts.length; i += 4) if (pts[i + 3] > best - 0.6 * S) { out.x += pts[i]; out.y += pts[i + 1]; out.z += pts[i + 2]; n++; }
  return out.multiplyScalar(1 / n);
}
const X1 = new THREE.Vector3(1, 0, 0), XN = new THREE.Vector3(-1, 0, 0);
// what each kind of weapon does when it fires (sizes in field units)
const GUNS = {
  tgr: { fl: 20, lick: 30, smoke: 1.4, case: 1, sp: 2109 }, hmr: { fl: 20, lick: 30, smoke: 1.4, case: 1, sp: 2109 }, apc: { fl: 20, lick: 30, smoke: 1.4, case: 1, sp: 2109 },
  btr: { fl: 20, lick: 30, smoke: 1.4, case: 1, sp: 2109 }, pkr: { fl: 20, lick: 30, smoke: 1.4, case: 1, sp: 2109 }, plz: { fl: 80, lick: 135, smoke: 16, big: 1 }, fco: { fl: 28, lick: 50, smoke: 3.4, case: 1, ring: 1, sp: 3164 }, rsn: { fl: 17, lick: 28, smoke: 1.2, case: 1, sp: 3164 },
  ak: { fl: 13, lick: 20, smoke: 1, case: 1, sp: 2109 }, grb: { fl: 9, lick: 12, smoke: 0.6, case: 1, sp: 2109 }, gue: { fl: 11, lick: 16, smoke: 0.8, case: 1, sp: 2109 }, bos: { fl: 8, lick: 10, smoke: 0.5, case: 1, sp: 2109 }, nar: { fl: 8, lick: 10, smoke: 0.5, case: 1, sp: 2109 }, erp: { fl: 8, lick: 10, smoke: 0.5, case: 1, sp: 2109 }, smu: { fl: 8, lick: 10, smoke: 0.5, case: 1, sp: 2109 }, eli: { fl: 11, lick: 16, smoke: 0.8, case: 1, sp: 2109 }, sic: { fl: 11, lick: 16, smoke: 0.8, case: 1, sp: 2109 }, gur: { fl: 11, lick: 16, smoke: 0.8, case: 1, sp: 2109 }, uzi: { fl: 9, lick: 12, smoke: 0.6, case: 1, sp: 2109 }, snp: { fl: 22, lick: 40, smoke: 2.4, case: 1, ring: 1, sp: 3164 }, snk: { fl: 22, lick: 40, smoke: 2.4, case: 1, ring: 1, sp: 3164 },
  gl: { fl: 12, lick: 12, smoke: 5, thump: 1 }, rkt: { tube: 1, back: 1.2 }, rpg: { tube: 1, back: 1.2 }, mol: { fl: 0, lick: 0, smoke: 1, thump: 1 }, flame: {}, jav: { tube: 1, back: 1.3 }, pzf: { tube: 1, back: 1 },
  mg: { fl: 17, lick: 26, smoke: 1, case: 1 }, mgx: { fl: 17, lick: 26, smoke: 1, case: 1 }, tec: { fl: 18, lick: 28, smoke: 1, case: 1 }, dro: { fl: 15, lick: 22, smoke: 0.6, case: 1 }, vos: { fl: 17, lick: 26, smoke: 0.7, case: 1 }, hal: { fl: 17, lick: 26, smoke: 0.7, case: 1 }, dhe: { fl: 20, lick: 34, smoke: 0.8, case: 0.5, spin: 1 },
  mini: { fl: 20, lick: 34, smoke: 0.8, case: 0.5, spin: 1 }, kol: { fl: 70, lick: 120, smoke: 14, big: 1 }, zar: { fl: 80, lick: 135, smoke: 16, big: 1 }, shm: { fl: 80, lick: 135, smoke: 16, big: 1 }, mas: { fl: 100, lick: 170, smoke: 22, big: 1.5 },
  pak: { fl: 26, lick: 30, smoke: 6, tube: 1, back: 1 }, flak: { fl: 22, lick: 34, smoke: 3 }, mor: { fl: 60, lick: 90, smoke: 16, big: 1.2, up: 1 },
};
for (const k of ['prs', 'oba', 'com']) GUNS[k] = GUNS.bos; // the pistols of the other VIPs (vip.js)
const gunKey = (t, w) => (t === 'sol' ? Object.keys(GUNS).find((k) => (w || '').startsWith(k)) || 'ak' : t);

export function createShotFx({ dyn, unitMap, flash, shake }) {
  const OFF = QS.get('fxold') === '1', MARK = QS.get('fxmark') === '1';
  const tex = atlas(), ADD = quadMesh(FX_LIMITS.add, tex, true), SOL = quadMesh(FX_LIMITS.solid, tex, false);
  dyn.add(SOL.mesh, ADD.mesh);
  if (REAL) realFx.attach({ dyn, limits: FX_LIMITS }); // real
  const api = { slow: 1, old: OFF, limits: FX_LIMITS, stats: { add: 0, solid: 0, parts: 0 } };
  api.legacy = (p, kind) => !!(REAL && realFx.ready && realFx.legacy(p, kind)); // real: take over a smoke/dust particle of the field list
  api.burn = (p, size, power, dt) => { if (REAL && realFx.ready && !(api.veil && api.veil(p.x, p.z))) realFx.burn(p, size, power, dt); }; // real: the column of smoke of a fire (real-fx.js burn)
  let clock = 0; // seconds of effect time (runs slower with api.slow, for the freeze pictures)

  // ----- anchors -----
  const tips = new Map(); // model key -> anchor places, found once per kind of model
  const anchor = (parent, p, name) => { const o = new THREE.Object3D(); o.position.copy(p); o.name = name; parent.add(o); if (MARK) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.55 * S, 8, 6), new THREE.MeshBasicMaterial({ color: name === 'back' ? 0x00e5ff : 0xff00d0, depthTest: false })); m.renderOrder = 20; o.add(m); } return o; };
  /** Gives a freshly built unit model its muzzle anchors: e.mz (one per barrel), e.mzBack (rear end of a launch tube), e.mzDir (barrel direction in the anchor's parent). */
  function rig(e, t, w) {
    if (!e || !e.dyn || e.mz) return;
    const d = e.dyn, key = gunKey(t, w) + (t === 'sol' ? '' : ':' + t) + (d.variant ? '@' + d.variant : ''); // an emplacement looks different per faction
    let par = null, dir = X1, two = false;
    if (t === 'sol') par = d.wg;
    else if (t === 'kol' || (t === 'zar' || t === 'shm') || t === 'mas' || t === 'lob' || t === 'btr' || t === 'pkr' || t === 'plz' || (t === 'tgr' || t === 'hmr' || t === 'apc') || t === 'mor') { par = d.bg; dir = new THREE.Vector3(d.ec ?? 1, d.es ?? 0, 0); }
    else if (t === 'mini') par = d.gun;
    else if (t === 'tec') par = d.tec?.gun;
    else if (t === 'nar') par = d.nar?.crew?.[2]?.d.wg; // the passenger's Uzi
    else if (t === 'mg') par = d.nest?.gun;
    else if (t === 'pak') { par = d.nest?.gun; two = !d.nest?.one; }
    else if (t === 'flak') par = d.nest?.gun;
    else if (t === 'dro' || t === 'dhe' || (t === 'vos' || t === 'hal')) par = d.gun;
    else if (t === 'mgx') par = e.group;
    if (!par) return;
    let tp = tips.get(key);
    if (!tp) {
      tp = { front: [], back: [] };
      if ((t === 'mg' || t === 'pak' || t === 'flak') && d.nest.muzzles) { tp.front = d.nest.muzzles; tp.back = d.nest.backs || []; } // the upgraded weapons name their barrels themselves
      else if (t === 'mgx') tp.front.push(new THREE.Vector3(26.4 * S, 10.7 * S, 0)); // the heavy MG at the front wall (model-mgx.js); the nest never turns
      else if (two) { for (const s of [-1, 1]) { const side = (v) => v.z * s > 0.4 * S && v.y > 0; const a = tipOf(par, dir, side), b = tipOf(par, XN, side); if (a) tp.front.push(a); if (b) tp.back.push(b); } }
      else { const a = tipOf(par, dir); if (a) tp.front.push(a); if (GUNS[gunKey(t, w)]?.tube) { const b = tipOf(par, XN); if (b) tp.back.push(b); } }
      tips.set(key, tp);
    }
    // the second gunners of a vehicle: the two men in the pickup's bed (Hoodlum or Sicario), the two side slits of the BTR and the Panzerkarre
    if (t === 'nar' && d.nar) e.side = d.nar.crew.slice(0, 2).map((c) => [c.d, c.d2].map((man) => { const p = man?.wg && tipOf(man.wg, X1); if (!p) return null; const o = anchor(man.wg, p, 'muzzle'); o.userData.dir = X1; return o; }));
    if (d.ports) e.side = d.ports.map((o) => [o]);
    e.mz = tp.front.map((p) => anchor(par, p, 'muzzle')); e.mzBack = tp.back.map((p) => anchor(par, p, 'back')); if (t === 'sol') for (const o of [...e.mz, ...e.mzBack]) o.userData.e = e; e.mzDir = dir; e.mzKey = gunKey(t, w); e.mzN = 0;
  }
  const _w = new THREE.Vector3(), _w2 = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
  /** Where an anchor is right now, in the coordinates the effects are drawn in. */
  // A soldier who is small on the screen is one baked mesh (farPose in model-soldier.js): his jointed body, and with it the anchor, is out of
  // the scene then. For him the muzzle is taken from where he stands and which way he faces - at that size it is a pixel or two.
  const inScene = (o) => { for (let q = o.parent; q; q = q.parent) if (q === dyn) return true; return false; };
  const farAt = (o, out) => { const g = o.userData.e.group, sc = g.scale.y, ry = g.rotation.y; return out.set(g.position.x + Math.cos(ry) * 9 * S * sc, g.position.y + 13 * S * sc, g.position.z - Math.sin(ry) * 9 * S * sc); };
  const where = (o, out) => {
    if (o.userData.e && !inScene(o)) return farAt(o, out);
    let rest = null; for (let q = o.parent; q; q = q.parent) if (q.matrixWorldAutoUpdate === false) { rest = q; break; } // a far vehicle rests (far-batch.js): wake its matrices for this one look
    if (rest) rest.matrixWorldAutoUpdate = true;
    o.updateWorldMatrix(true, false);
    if (rest) rest.matrixWorldAutoUpdate = false;
    return dyn.worldToLocal(o.getWorldPosition(out));
  };
  /** Which way an anchor's barrel points right now (unit vector in drawing coordinates). */
  const pointing = (o, dirLocal, out) => { if (o.userData.e && !inScene(o)) { const ry = o.userData.e.group.rotation.y; return out.set(Math.cos(ry), 0, -Math.sin(ry)); } where(o, _w2); out.copy(dirLocal).multiplyScalar(0.05).add(o.position); o.parent.localToWorld(out); dyn.worldToLocal(out); return out.sub(_w2).normalize(); };
  const byId = new Map(); let byIdAt = -1, frameNo = 0;
  const entry = (id) => { if (byIdAt !== frameNo) { byId.clear(); for (const [u, e] of unitMap) byId.set(u.id, { u, e }); byIdAt = frameNo; } return byId.get(id); };

  // ----- particles -----
  const pool = Array.from({ length: FX_LIMITS.pool }, () => ({ on: false })); let cursor = 0, living = 0;
  const rnd = Math.random; // looks only: nothing here is compared between the two browsers
  /** One particle; positions in drawing coordinates, speeds and sizes in field units (per second). */
  /** Smoke and dust in the fog of war stay unseen (Bene 01.01.2027): render3d.js sets veil(x, z) in drawing coordinates, true where the fog hides. Fire and flashes (add) stay. */
  const veiled = (p) => !!api.veil && api.veil(p.x, p.z);
  const STUB = {}; // what emit() returns for a particle that real-fx.js took over
  function emit(p) {
    if (!p.add && veiled(p)) return null;
    // performance mode: no smoke and no dust (blood and fire stay)
    if (PERF.on && !p.add && (p.c === DUST || ((p.cell === CELL.smoke || p.cell === CELL.dust || p.cell === CELL.puff) && p.c[1] > 0.2))) return null;
    if (REAL && realFx.ready && !p.add && (p.cell === CELL.smoke || p.cell === CELL.puff || p.cell === CELL.dust || (p.cell === CELL.wave && p.mode === 2)) && realFx.legacy(p, p.cell === CELL.dust ? 'd' : p.cell === CELL.wave ? 'w' : 's')) return STUB; // real: smoke, dust and ground rings as lit puffs (real-fx.js legacy)
    if (living >= FX_LIMITS.pool) { if (!p.keep) return null; }
    for (let i = 0; i < pool.length; i++) {
      const o = pool[(cursor + i) % pool.length];
      if (o.on) continue;
      cursor = (cursor + i + 1) % pool.length; living++;
      o.on = true; o.t = 0; o.x = p.x; o.y = p.y; o.z = p.z; o.vx = (p.vx || 0) * WS; o.vy = (p.vy || 0) * WS; o.vz = (p.vz || 0) * WS;
      o.g = (p.g || 0) * WS; o.dr = p.dr ?? 0; o.life = p.life; o.s0 = (p.s0 ?? 6) * WS; o.s1 = (p.s1 ?? p.s0 ?? 6) * WS; o.rot = p.rot ?? rnd() * 6.283; o.vr = p.vr || 0;
      o.r = p.c[0]; o.gr = p.c[1]; o.b = p.c[2]; o.c1 = p.c1 || null; o.a = p.a ?? 1; o.in = p.in || 0; o.pw = p.pw || 1; o.cell = p.cell ?? CELL.soft; o.add = !!p.add; o.fire = p.add === true && p.cell !== CELL.soft;
      o.mode = p.mode || 0; o.len = p.len || 0; o.bounce = p.bounce || 0; o.floor = p.floor ?? 0; o.lit = p.lit || 0;
      return o;
    }
    return null;
  }
  function stepParticles(dt) {
    let n = 0;
    for (const o of pool) {
      if (!o.on) continue;
      o.t += dt;
      if (o.t >= o.life) { o.on = false; continue; }
      n++;
      if (o.dr) { const k = Math.exp(-o.dr * dt); o.vx *= k; o.vy *= k; o.vz *= k; }
      o.vy -= o.g * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.rot += o.vr * dt;
      if (o.bounce && o.y < o.floor) { o.y = o.floor; if (Math.abs(o.vy) < 0.25 * WS * 100) { o.vy = 0; o.vx = o.vz = 0; o.vr = 0; o.g = 0; o.bounce = 0; o.rot = Math.round(o.rot / Math.PI) * Math.PI; } else { o.vy = -o.vy * o.bounce; o.vx *= 0.55; o.vz *= 0.55; o.vr *= 0.5; } }
      const k = o.t / o.life, a = o.a * (o.in ? Math.min(1, o.t / o.in) : 1) * (1 - Math.pow(k, o.pw)), s = o.s0 + (o.s1 - o.s0) * (1 - (1 - k) * (1 - k));
      let r = o.r, g = o.gr, b = o.b; if (o.c1) { r += (o.c1[0] - r) * k; g += (o.c1[1] - g) * k; b += (o.c1[2] - b) * k; }
      for (const M of o.fire ? [SOL, ADD] : [o.add ? ADD : SOL]) { // fire: solid, so it shows over bright sand, and as light on top
        const aa = o.fire && M === ADD ? a * 0.6 : a;
        if (o.mode === 1) M.put(o.cell, o.x, o.y, o.z, s, 0, r, g, b, aa, 1, o.vx * o.len, o.vy * o.len, o.vz * o.len); // a streak along its own flight
        else M.put(o.cell, o.x, o.y, o.z, s, o.rot, r, g, b, aa, o.mode);
      }
    }
    living = n;
  }

  // ----- building blocks -----
  const WARM = [1, 0.78, 0.36], HOT = [1, 0.93, 0.7], SMOKE = [0.46, 0.44, 0.41], DUST = [0.8, 0.7, 0.53], BRASS = [0.95, 0.72, 0.28];
  const sparks = (p, n, v, up, life = 0.35, col = WARM, cone, dir) => {
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.283, el = rnd(), sp = v * (0.35 + 0.65 * rnd());
      let vx = Math.cos(a) * sp * (1 - 0.5 * el), vz = Math.sin(a) * sp * (1 - 0.5 * el), vy = up * (0.3 + el);
      if (dir) { vx = vx * cone + dir.x * sp * 1.4; vz = vz * cone + dir.z * sp * 1.4; vy += dir.y * sp; }
      emit({ x: p.x, y: p.y, z: p.z, vx, vy, vz, g: 520, dr: 1.4, life: life * (0.6 + 0.8 * rnd()), s0: 2.6 + rnd() * 2, s1: 0.8, c: [1, 0.85, 0.45], c1: [1, 0.4, 0.08], a: 1, add: true, mode: 1, len: 0.05, cell: CELL.streak, bounce: 0.3 });
    }
  };
  const puffs = (p, n, size, spread, rise, life, col = SMOKE, a = 0.5, cell = CELL.smoke, drift) => {
    for (let i = 0; i < n; i++) {
      const an = rnd() * 6.283, sp = spread * rnd();
      emit({ x: p.x, y: p.y, z: p.z, vx: Math.cos(an) * sp + (drift ? drift.x : 0), vy: rise * (0.5 + rnd()) + (drift ? drift.y : 0), vz: Math.sin(an) * sp + (drift ? drift.z : 0), dr: 1.8, life: life * (0.7 + 0.6 * rnd()), s0: size * (0.45 + 0.3 * rnd()), s1: size * (1.5 + rnd()), vr: (rnd() - 0.5) * 1.2, c: col, a: a * (0.7 + 0.3 * rnd()), in: 0.05, pw: 1.4, cell });
    }
  };
  const debris = (p, n, v, up, col = [0.3, 0.26, 0.2], size = 3) => {
    for (let i = 0; i < n; i++) { const a = rnd() * 6.283, sp = v * (0.3 + 0.7 * rnd()); emit({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * sp, vy: up * (0.5 + rnd()), vz: Math.sin(a) * sp, g: 620, life: 1.2 + rnd() * 0.9, s0: size * (0.6 + rnd()), vr: (rnd() - 0.5) * 16, c: col, a: 1, pw: 6, cell: rnd() < 0.5 ? CELL.chunk : CELL.shard, bounce: 0.28 }); }
  };
  const groundRing = (p, r0, r1, life, col = DUST, a = 0.5, cell = CELL.wave) => emit({ x: p.x, y: 1.2 * WS, z: p.z, life, s0: r0 * 2, s1: r1 * 2, c: col, a, pw: 1.6, cell, mode: 2, rot: rnd() * 6.283 });
  const casing = (p, dir, big) => { // thrown out to the right of the weapon, turning; it bounces once and lies for a moment
    if (casings > FX_LIMITS.casings) return;
    const sx = -dir.z, sz = dir.x, v = 70 + rnd() * 50;
    const o = emit({ x: p.x - dir.x * 6 * WS, y: p.y, z: p.z - dir.z * 6 * WS, vx: sx * v - dir.x * 20, vy: 80 + rnd() * 50, vz: sz * v - dir.z * 20, g: 600, life: 2.2 + rnd(), s0: big ? 3.4 : 2.3, vr: 20 + rnd() * 16, c: BRASS, a: 1, pw: 8, cell: CELL.casing, bounce: 0.35 });
    if (o) casings++;
  };
  let casings = 0;

  // ----- muzzle flashes: they sit on the anchor and follow the weapon while they live -----
  const flashes = [];
  /** A unit fired: remembered until the models are posed, then the flash is put on its muzzle (frame()). */
  const pending = [];
  function fired(u, extra) { if (!OFF && !PERF.on && pending.length < 200) pending.push({ u, ...extra }); } // performance mode (Bene 18.12.2026): no muzzle flash, no smoke and casings at the barrel
  function ignite(f) {
    const hit = entry(f.u.id), e = hit?.e;
    if (!e || !e.mz || !e.mz.length || e.group.visible === false) return;
    let spec = GUNS[e.mzKey] || GUNS.ak, key = e.mzKey, dir = e.mzDir, o, back;
    if (f.side !== undefined) { // one of the second gunners: at his own barrel; none if he is not drawn (a far vehicle without its men)
      const pair = e.side?.[f.side]; o = pair && (pair[hit.u.sk && pair[1] ? 1 : 0] || pair[0]);
      if (!o || !inScene(o)) return;
      spec = GUNS.nar; key = 'nar'; dir = o.userData.dir;
    } else { const i = e.mz.length > 1 ? e.mzN++ % e.mz.length : 0; o = e.mz[i]; back = e.mzBack[i] || e.mzBack[0]; }
    if (flashes.length >= FX_LIMITS.flashes) flashes.shift();
    const fl = { o, back, dir, spec, t: 0, life: spec.big ? 0.18 : spec.tube ? 0.22 : 0.085, seed: rnd() * 6.283, key, e };
    flashes.push(fl);
    const p = where(o, new THREE.Vector3()), d = pointing(o, dir, new THREE.Vector3());
    if (f.side === undefined) e.lastMz = { p: p.clone(), d: d.clone(), at: clock };
    if (spec.smoke) puffs(p, Math.min(8, Math.ceil(spec.smoke)), 5 + spec.smoke * 2.2, 6 + spec.smoke * 2, 8, 0.7 + spec.smoke * 0.08, [0.72, 0.7, 0.66], 0.34, CELL.puff, { x: d.x * (20 + spec.smoke * 6), y: d.y * 20 + 4, z: d.z * (20 + spec.smoke * 6) });
    if (spec.case && (spec.case >= 1 || rnd() < spec.case)) { _w.copy(p).addScaledVector(d, -(key === 'mini' || key === 'dhe' ? 16 : 13) * WS * (hit.u.t === 'sol' ? 2.2 : 1.5)); casing(_w, d, hit.u.t !== 'sol'); }
    if (spec.ring) groundRing(p, 6, 34, 0.5, DUST, 0.35);
    if (spec.thump) emit({ x: p.x, y: p.y, z: p.z, vx: d.x * 40, vy: d.y * 40, vz: d.z * 40, life: 0.6, s0: 8, s1: 30, c: [0.93, 0.93, 0.9], a: 0.8, cell: CELL.ring, dr: 3 });
    if (spec.big && REAL && realFx.ready) realFx.muzzle(p, d, spec.fl * 0.6, spec.big); // real: fireball, smoke and dust of a cannon (real-fx.js)
    else if (!spec.big && !spec.tube && spec.fl && REAL && realFx.ready) realFx.smallMuzzle(p, d, spec.fl * 0.55); // real: core, sparks and a wisp of smoke of a small arm
    else if (spec.big) { // a cannon: jets out of both sides of the muzzle brake, a smoke ring that runs ahead, the dust under the barrel jumps
      const k = spec.big, sx = -d.z, sz = d.x;
      if (!spec.up) for (const s of [-1, 1]) for (let j = 0; j < 5; j++) emit({ x: p.x, y: p.y, z: p.z, vx: (sx * s * (150 + 60 * j) + d.x * 40) * k, vy: 10 * j, vz: (sz * s * (150 + 60 * j) + d.z * 40) * k, dr: 5, life: 0.16 + 0.05 * j, s0: 12 * k, s1: 30 * k, c: HOT, c1: [1, 0.45, 0.1], a: 0.9, add: true, cell: CELL.puff });
      emit({ x: p.x + d.x * 10 * WS, y: p.y + d.y * 10 * WS, z: p.z + d.z * 10 * WS, vx: d.x * 150 * k, vy: d.y * 150 * k, vz: d.z * 150 * k, dr: 3.2, life: 1.1, s0: 12 * k, s1: 46 * k, c: [0.82, 0.8, 0.76], a: 0.5, cell: CELL.ring, pw: 1.5 }); // the smoke ring
      for (let j = 0; j < 9 * k; j++) { const q = rnd(); emit({ x: p.x + d.x * q * 40 * WS, y: p.y + d.y * q * 40 * WS, z: p.z + d.z * q * 40 * WS, vx: d.x * (60 + 200 * q) + (rnd() - 0.5) * 50, vy: d.y * (60 + 200 * q) + 6 + rnd() * 16, vz: d.z * (60 + 200 * q) + (rnd() - 0.5) * 50, dr: 2.6, life: 1.3 + rnd() * 1.2, s0: 10 * k, s1: (30 + 26 * rnd()) * k, vr: (rnd() - 0.5), c: [0.6, 0.57, 0.53], a: 0.42, in: 0.06, pw: 1.3, cell: CELL.smoke }); }
      const gp = { x: p.x + d.x * 14 * WS, y: 0, z: p.z + d.z * 14 * WS };
      if (!spec.up || true) { groundRing(gp, 12 * k, 95 * k, 0.75, DUST, 0.42); for (let j = 0; j < 10 * k; j++) { const an = rnd() * 6.283, v = 50 + rnd() * 90; emit({ x: gp.x, y: 2 * WS, z: gp.z, vx: Math.cos(an) * v, vy: 12 + rnd() * 22, vz: Math.sin(an) * v, dr: 2.4, life: 1 + rnd(), s0: 8, s1: 30 + 20 * rnd(), c: DUST, a: 0.34, in: 0.05, pw: 1.3, cell: CELL.dust }); } }
      sparks(p, Math.round(8 * k), 260, 40, 0.28, HOT, 0.25, d);
    }
    if (spec.back && fl.back) backblast(fl.back, e, spec.back);
  }
  /** The blast out of the rear end of a launch tube: fire for a moment, then dust rolling away behind the shooter. */
  function backblast(o, e, k) {
    const p = where(o, new THREE.Vector3()), d = pointing(o, e.mzDir, new THREE.Vector3()).multiplyScalar(-1);
    for (let j = 0; j < 6; j++) emit({ x: p.x, y: p.y, z: p.z, vx: d.x * (120 + 90 * j), vy: d.y * 60 + 6, vz: d.z * (120 + 90 * j), dr: 5, life: 0.14 + 0.04 * j, s0: 7 * k, s1: 22 * k, c: HOT, c1: [1, 0.5, 0.12], a: 0.85, add: true, cell: CELL.puff });
    for (let j = 0; j < 12; j++) { const q = rnd(); emit({ x: p.x + d.x * q * 30 * WS, y: Math.max(2 * WS, p.y * (1 - q)), z: p.z + d.z * q * 30 * WS, vx: d.x * (70 + 160 * q) + (rnd() - 0.5) * 70, vy: 8 + rnd() * 26, vz: d.z * (70 + 160 * q) + (rnd() - 0.5) * 70, dr: 2.2, life: 1.2 + rnd() * 1.3, s0: 9 * k, s1: (30 + 24 * rnd()) * k, vr: rnd() - 0.5, c: j % 3 ? DUST : [0.66, 0.64, 0.6], a: 0.4, in: 0.05, pw: 1.3, cell: j % 2 ? CELL.dust : CELL.smoke }); }
    groundRing({ x: p.x + d.x * 26 * WS, z: p.z + d.z * 26 * WS }, 8, 60 * k, 0.7, DUST, 0.36);
  }
  function drawFlashes(dt) {
    for (let i = flashes.length - 1; i >= 0; i--) {
      const f = flashes[i]; f.t += dt;
      if (f.t >= f.life || !f.o.parent || !f.e.group.parent) { flashes.splice(i, 1); continue; }
      const k = f.t / f.life, a = 1 - k * k, sp = f.spec, p = where(f.o, _w), d = pointing(f.o, f.dir, _d), wob = 0.85 + 0.3 * Math.sin(f.seed * 7 + f.t * 90);
      if (sp.tube) { // a launch tube: a short tongue at the mouth, the real blast goes out of the back
        SOL.put(CELL.puff, p.x + d.x * 8 * WS, p.y + d.y * 8 * WS, p.z + d.z * 8 * WS, 18 * WS * (0.6 + k), f.seed, 1, 0.78, 0.4, 0.8 * a); ADD.put(CELL.puff, p.x + d.x * 8 * WS, p.y + d.y * 8 * WS, p.z + d.z * 8 * WS, 18 * WS * (0.6 + k), f.seed, 1, 0.8, 0.5, 0.6 * a);
        continue;
      }
      if (!sp.fl) continue;
      const L = sp.lick * WS * (0.55 + 0.6 * k) * wob, F = sp.fl * WS * wob;
      SOL.put(CELL.lick, p.x + d.x * L * 0.5, p.y + d.y * L * 0.5, p.z + d.z * L * 0.5, F * 0.62, 0, 1, 0.74, 0.3, a, 1, d.x * L, d.y * L, d.z * L); // the tongue of fire along the barrel (solid: shows over bright sand)
      SOL.put(sp.big ? CELL.blast : CELL.star, p.x + d.x * F * 0.12, p.y + d.y * F * 0.12, p.z + d.z * F * 0.12, F * (sp.big ? 1.1 : 0.9), f.seed, 1, 0.86, 0.5, a);
      ADD.put(CELL.lick, p.x + d.x * L * 0.5, p.y + d.y * L * 0.5, p.z + d.z * L * 0.5, F * 0.62, 0, 1, 0.8, 0.42, a, 1, d.x * L, d.y * L, d.z * L);
      ADD.put(CELL.lick, p.x + d.x * L * 0.3, p.y + d.y * L * 0.3, p.z + d.z * L * 0.3, F * 0.3, 0, 1, 1, 0.9, a, 1, d.x * L * 0.6, d.y * L * 0.6, d.z * L * 0.6); // its white core
      ADD.put(sp.big ? CELL.blast : CELL.star, p.x + d.x * F * 0.12, p.y + d.y * F * 0.12, p.z + d.z * F * 0.12, F * (sp.big ? 1.25 : 1), f.seed, 1, 0.86, 0.55, a * 0.95); // the star at the muzzle
      ADD.put(CELL.soft, p.x, p.y, p.z, F * 2.2, 0, 1, 0.6, 0.25, 0.3 * a); // glow on the air around it
      if (sp.big) ADD.put(CELL.soft, p.x + d.x * 20 * WS, 1.5 * WS, p.z + d.z * 20 * WS, F * 3.2, 0, 1, 0.62, 0.3, 0.34 * a, 2); // light on the ground under the muzzle
    }
  }

  // ----- rounds in flight: drawn from the muzzle of the model to the body of the target -----
  const rounds = new Map();
  const bodyHigh = (u) => (UNITS[u.t].air ? 26 * Q : u.t === 'sol' ? 10 : u.t === 'mas' || u.t === 'lob' ? 16 : 11) * 2.2; // where a round strikes: about the middle of the drawn body (field units over the ground)
  const hash3 = (a, b) => { const h = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return h - Math.floor(h); };
  const _p = new THREE.Vector3(), _t = new THREE.Vector3(), _o = new THREE.Vector3(), _dir = new THREE.Vector3(), _tail = new THREE.Vector3();
  /** Draws all rounds; false when the former beams shall be drawn instead (?fxold=1). */
  function bullets(list, dt) {
    if (OFF) return false;
    const seen = new Set();
    for (const b of list) {
      seen.add(b);
      let st = rounds.get(b);
      const tgt = b.tg !== undefined ? entry(b.tg) : null, sim = f2w(b.x, b.y, b.z);
      if (!st) {
        st = { off: new THREE.Vector3(), end: new THREE.Vector3(), d0: 1, age: 0, kind: null, last: sim.clone(), smoke: 0, jit: hash3(b.src, b.x + b.y), jit2: hash3(b.y, b.src + b.x) };
        const src = entry(b.src), e = src?.e;
        if (tgt) { st.kind = tgt.u.t; const hb = Math.min(18, (UNITS[tgt.u.t].rad || 8) * 0.9); const high = planeZ(tgt.u.id); st.end.set(0, (high === undefined ? bodyHigh(tgt.u) * (0.55 + 0.6 * st.jit) - b.z : high + (st.jit - 0.5) * 30 - b.z) * WS, 0); st.side = (st.jit2 - 0.5) * hb * WS; st.d0 = Math.max(1, Math.hypot(tgt.u.x - b.x, tgt.u.y - b.y)); }
        if (e && e.lastMz && clock - e.lastMz.at < 0.25 && e.lastMz.p.distanceTo(sim) < Math.max(160 * WS, st.d0 * WS * 0.6)) st.off.copy(e.lastMz.p).sub(sim); // the picture of this round starts in the muzzle
        st.bow = (st.jit - 0.5) * (b.mini ? 14 : b.big || b.rk ? 0 : 5) * WS; // rounds of a burst fan out a little on the way (looks only)
        rounds.set(b, st);
      }
      st.age += dt;
      let k = 1;
      if (tgt) { const left = Math.hypot(tgt.u.x - b.x, tgt.u.y - b.y); k = Math.max(0, Math.min(1, 1 - left / st.d0)); }
      const sp = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / sp, uy = b.vy / sp;
      _p.copy(sim).addScaledVector(st.off, 1 - k).addScaledVector(st.end, k);
      const lat = (st.side || 0) * k + st.bow * Math.sin(Math.PI * k); _p.x += -uy * lat; _p.z += ux * lat;
      _dir.copy(_p).sub(st.last); const moved = _dir.length();
      if (moved > 1e-6 && st.age > dt) st.dir = (st.dir || new THREE.Vector3()).copy(_dir).normalize();
      if (st.dir) _dir.copy(st.dir); else _dir.set(ux, (b.vz || 0) / sp, uy).normalize(); // standing still (frozen picture) it keeps the way it flew
      st.last.copy(_p); st.gone = (st.gone || 0) + moved / WS;
      const tl = Math.min(sp * (b.big ? 0.045 : b.rk ? 0.02 : 0.05), st.gone + 6) * WS; // as long as its speed, never longer than the way it has come
      _tail.copy(_p).addScaledVector(_dir, -tl * 0.5);
      if (PERF.on) { /* performance mode (Bene 18.12.2026): no round in flight, only what it does on arrival */ } else if (b.big) { // a tank shell: a glowing base, a short white streak, gas and smoke behind it
        const m = b.mas ? 1.5 : 1, BL = 16 * m * WS;
        SOL.put(CELL.streak, _tail.x, _tail.y, _tail.z, 6 * m * WS, 0, 1, 0.7, 0.3, 0.85, 1, _dir.x * tl, _dir.y * tl, _dir.z * tl); // the glowing wake, solid over bright ground
        SOL.put(CELL.rocket, _p.x, _p.y, _p.z, 6.5 * m * WS, 0, 0.42, 0.36, 0.26, 1, 1, _dir.x * BL, _dir.y * BL, _dir.z * BL); // the shell itself
        ADD.put(CELL.streak, _tail.x, _tail.y, _tail.z, 9 * m * WS, 0, 1, 0.74, 0.32, 0.9, 1, _dir.x * tl, _dir.y * tl, _dir.z * tl);
        ADD.put(CELL.streak, _p.x - _dir.x * tl * 0.2, _p.y - _dir.y * tl * 0.2, _p.z - _dir.z * tl * 0.2, 2.6 * m * WS, 0, 1, 1, 0.92, 1, 1, _dir.x * tl * 0.4, _dir.y * tl * 0.4, _dir.z * tl * 0.4);
        ADD.put(CELL.soft, _p.x, _p.y, _p.z, 26 * m * WS, 0, 1, 0.7, 0.3, 0.6); ADD.put(CELL.star, _p.x, _p.y, _p.z, 9 * m * WS, st.jit * 6, 1, 0.95, 0.8, 1);
        st.smoke += moved / WS;
        while (st.smoke > 26) { st.smoke -= 26; const q = rnd(); emit({ x: _p.x - _dir.x * moved * q, y: _p.y - _dir.y * moved * q, z: _p.z - _dir.z * moved * q, vx: (rnd() - 0.5) * 10, vy: 4 + rnd() * 8, vz: (rnd() - 0.5) * 10, life: 0.5 + rnd() * 0.5, s0: 3.5 * m, s1: 13 * m, c: [0.86, 0.84, 0.8], a: 0.3, in: 0.03, pw: 1.2, cell: CELL.puff }); }
      } else if (b.rk) { // an anti-tank rocket: body, flame, smoke trail
        const L = 22 * WS;
        SOL.put(CELL.rocket, _p.x - _dir.x * L * 0.5, _p.y - _dir.y * L * 0.5, _p.z - _dir.z * L * 0.5, 9 * WS, 0, 0.6, 0.62, 0.55, 1, 1, _dir.x * L, _dir.y * L, _dir.z * L);
        const FLm = (20 + 8 * Math.sin(clock * 70 + st.jit * 9)) * WS;
        ADD.put(CELL.lick, _p.x - _dir.x * (L + FLm * 0.5), _p.y - _dir.y * (L + FLm * 0.5), _p.z - _dir.z * (L + FLm * 0.5), 8 * WS, 0, 1, 0.75, 0.35, 1, 1, -_dir.x * FLm, -_dir.y * FLm, -_dir.z * FLm);
        ADD.put(CELL.soft, _p.x - _dir.x * L, _p.y - _dir.y * L, _p.z - _dir.z * L, 20 * WS, 0, 1, 0.6, 0.25, 0.5);
        st.smoke += moved / WS;
        while (st.smoke > 12) { st.smoke -= 12; const q = rnd(); emit({ x: _p.x - _dir.x * (L + moved * q), y: _p.y - _dir.y * (L + moved * q), z: _p.z - _dir.z * (L + moved * q), vx: (rnd() - 0.5) * 14, vy: 3 + rnd() * 10, vz: (rnd() - 0.5) * 14, life: 1 + rnd() * 0.8, s0: 4, s1: 15 + rnd() * 8, vr: rnd() - 0.5, c: [0.83, 0.82, 0.8], a: 0.42, in: 0.04, pw: 1.3, cell: CELL.smoke }); }
      } else { // rifles and machine guns: a warm streak with a white-hot head
        const wd = b.mini ? 6.4 : 5.6;
        ADD.put(CELL.streak, _tail.x, _tail.y, _tail.z, wd * 2.2 * WS, 0, 1, 0.55, 0.16, 0.75, 1, _dir.x * tl, _dir.y * tl, _dir.z * tl); // the glow around it
        SOL.put(CELL.streak, _p.x - _dir.x * tl * 0.36, _p.y - _dir.y * tl * 0.36, _p.z - _dir.z * tl * 0.36, wd * 0.9 * WS, 0, 1, 0.9, 0.5, 0.95, 1, _dir.x * tl * 0.72, _dir.y * tl * 0.72, _dir.z * tl * 0.72); // solid, so it also shows over bright sand
        ADD.put(CELL.streak, _p.x - _dir.x * tl * 0.2, _p.y - _dir.y * tl * 0.2, _p.z - _dir.z * tl * 0.2, wd * 0.7 * WS, 0, 1, 1, 0.9, 1, 1, _dir.x * tl * 0.4, _dir.y * tl * 0.4, _dir.z * tl * 0.4); // white-hot head
        if (b.mini) { // the minigun: more tracers than rounds, fanned out behind each one (drawn only)
          const gone = st.age * sp;
          for (const [side, back, up] of [[15, 25, 3], [-13, 55, -2], [6, 85, 4], [-19, 110, 0], [21, 135, -3], [-5, 20, 2], [11, 65, -1]]) {
            if (gone < back + 30) continue;
            const wide = Math.min(1, (gone - back) / 150) * (1 - k), bx = -ux * back * WS - uy * side * wide * WS, bz = -uy * back * WS + ux * side * wide * WS, L = 34 * WS;
            ADD.put(CELL.streak, _p.x + bx - _dir.x * L * 0.5, _p.y + up * wide * WS, _p.z + bz - _dir.z * L * 0.5, 6 * WS, 0, 1, 0.56, 0.16, 0.7, 1, _dir.x * L, _dir.y * L, _dir.z * L);
            SOL.put(CELL.streak, _p.x + bx - _dir.x * L * 0.4, _p.y + up * wide * WS, _p.z + bz - _dir.z * L * 0.4, 3 * WS, 0, 1, 0.82, 0.38, 0.9, 1, _dir.x * L * 0.8, _dir.y * L * 0.8, _dir.z * L * 0.8); // solid, so the fan also shows over bright sand
          }
        }
      }
    }
    for (const [b, st] of rounds) if (!seen.has(b)) { rounds.delete(b); if (st.kind && b.l < 0) arrive(b, st); }
    return true;
  }
  /** A round reached its target: what flies off depends on what it struck. */
  function arrive(b, st) {
    if (b.big || b.rk) return; // shells and rockets burst: game.js and blast() draw that
    const tgt = entry(b.tg); if (!tgt) return;
    const sp = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / sp, uy = b.vy / sp, p = f2w(b.x, b.y, b.z).add(st.end); p.x += -uy * (st.side || 0); p.z += ux * (st.side || 0);
    const back = { x: -ux, y: 0.5, z: -uy }, t = st.kind;
    const hv = b.dmg > 100 || b.l === undefined ? 1 : 1, big = UNITS[t].air ? 1.2 : 1;
    emit({ x: p.x, y: p.y, z: p.z, life: 0.08, s0: 16, s1: 30, c: HOT, a: 1, add: true, cell: CELL.spark });
    if (t === 'sol') { puffs(p, 2, 14, 10, 8, 0.45, [0.45, 0.08, 0.07], 0.55, CELL.puff, { x: ux * 30, y: 4, z: uy * 30 }); puffs({ x: p.x + ux * 18 * WS, y: 1.5 * WS, z: p.z + uy * 18 * WS }, 2, 16, 10, 14, 0.8, [0.93, 0.9, 0.82], 0.7, CELL.dust); } // a faint dark mist carried on, dust behind him
    else if (t === 'mg' || t === 'mgx' || t === 'mor' || t === 'pak') { puffs(p, 4, 24, 30, 34, 0.95, [0.93, 0.9, 0.82], 0.8, CELL.dust, { x: -ux * 22, y: 6, z: -uy * 22 }); sparks(p, 3, 170, 80, 0.28, WARM, 0.5, back); debris(p, 3 + (rnd() < 0.5 ? 1 : 0), 90, 130, [0.36, 0.3, 0.2], 3.4); } // sand bursts out of the bags
    else { sparks(p, b.mini ? 4 : 7, 260 * big, 100, 0.36, WARM, 0.6, back); puffs(p, 2, 15, 12, 16, 0.6, [0.3, 0.3, 0.3], 0.6, CELL.puff); emit({ x: p.x, y: p.y, z: p.z, life: 0.12, s0: 26, s1: 44, c: HOT, a: 0.95, add: true, cell: CELL.star }); } // armour: sparks and a flash where it struck
  }

  // ----- lobbed rounds: the grenade of the grenadier and the Javelin's missile -----
  const lob = new Map(), ORIGIN = f2w(0, 0, 0);
  const startOff = (o, sim, far) => { const e = entry(o.src)?.e; return e && e.lastMz && clock - e.lastMz.at < 0.3 && e.lastMz.p.distanceTo(sim) < far * WS ? e.lastMz.p.clone().sub(sim) : new THREE.Vector3(); };
  // The muzzle of the man who has just fired a missile, taken from his model the first time the missile is seen (the flash of the shot is set off
  // later in the frame, too late to start from): where the tube ends and which way it points, or null.
  const muzzleOf = (o) => {
    const hit = entry(o.src);
    if (!hit?.e?.dyn || !hit.e.group.visible) return null;
    rig(hit.e, hit.u.t, hit.u.w);
    const m = hit.e.mz?.[0];
    return m ? { p: where(m, new THREE.Vector3()), d: pointing(m, hit.e.mzDir, new THREE.Vector3()) } : null;
  };
  // The Javelin's flight as it is seen: straight out of the tube along the barrel, up in a high arc, and down onto the target. The simulation's
  // missile (up, then a straight dive) only sets the pace: the picture reaches the target when that one does.
  const JA = new THREE.Vector3(), JB = new THREE.Vector3(), JC = new THREE.Vector3(), JD = new THREE.Vector3();
  function javPath(o, st, out) {
    const foe = entry(o.tg)?.u;
    if (foe) { st.tx = foe.x; st.ty = foe.y; }
    const tx = st.tx ?? o.x, ty = st.ty ?? o.y, climbing = o.t < JAV.climb, z = climbing ? JAV.up : o.z;
    const left = (climbing ? JAV.climb - o.t : 0) + Math.hypot(tx - o.x, ty - o.y, z - 8) / JAV.speed;
    const u = Math.max(st.u || 0, Math.min(1, o.t / Math.max(1e-3, o.t + left))), v = 1 - u; st.u = u;
    JA.copy(st.mz.p).addScaledVector(st.mz.d, -20 * WS); // the tail still in the tube
    JB.copy(st.mz.p).addScaledVector(st.mz.d, 330 * WS);
    JD.copy(f2w(tx, ty, planeZ(o.tg) ?? (st.air ? 75 : 8)));
    JC.copy(JD).lerp(JA, 0.18); JC.y = Math.max(JD.y, JA.y) + 1400 * WS;
    return out.set(0, 0, 0).addScaledVector(JA, v * v * v).addScaledVector(JB, 3 * v * v * u).addScaledVector(JC, 3 * v * u * u).addScaledVector(JD, u * u * u);
  }
  /** The Grenadier's grenade (Bene 26.12.2026): out of the muzzle and flat to the target, only a little drop. The simulation lets it fly over
   *  houses, so with a house in between the launcher aims just as high as it takes to clear the roof. */
  const NA = new THREE.Vector3(), ND = new THREE.Vector3(), FLAT = 0.1; // FLAT: how steep it leaves the barrel (rise per way)
  function nadePath(o, st, k, out) {
    const v = 1 - k;
    ND.copy(f2w(o.x1, o.y1, 0));
    if (st.by === undefined) {
      st.by = st.mz.y + (FLAT / 2) * Math.hypot(ND.x - st.mz.x, ND.z - st.mz.z);
      for (const c of cityBlocked(api.city || [], o.x0, o.y0, o.x1, o.y1) ? api.city : []) {
        if (c.dead || c.low || c.open) continue;
        for (let q = 0.06; q < 0.95; q += 0.04) {
          if (Math.abs(o.x0 + (o.x1 - o.x0) * q - c.x) > c.hw || Math.abs(o.y0 + (o.y1 - o.y0) * q - c.y) > c.hh) continue;
          st.by = Math.max(st.by, Math.min(500 * WS, (f2w(c.x, c.y, houseTop(c) * MAP.lift + 12).y - (1 - q) ** 2 * st.mz.y - q * q * ND.y) / (2 * q * (1 - q))));
        }
      }
    }
    return out.set(st.mz.x * v + ND.x * k, v * v * st.mz.y + 2 * v * k * st.by + k * k * ND.y, st.mz.z * v + ND.z * k);
  }
  /** Draws grenades and Javelin missiles (not the Stinger's, which keeps its own picture); false with ?fxold=1. */
  function lobbed(nades, missiles, dt) {
    if (OFF) return false;
    if (PERF.on) { lob.clear(); return true; } // performance mode (Bene 18.12.2026): no grenades and missiles in flight
    const seen = new Set();
    for (const o of nades) { // a grenade: a small dark body with a thin grey thread behind it; the Molotov bottle and the C4 are thrown by hand and keep the high lob
      seen.add(o);
      const k = Math.min(1, o.t / o.T), h = 14 + 0.22 * Math.hypot(o.x1 - o.x0, o.y1 - o.y0) * 4 * k * (1 - k) - 14 * k;
      const sim = f2w(o.x0 + (o.x1 - o.x0) * k, o.y0 + (o.y1 - o.y0) * k, h);
      let st = lob.get(o); if (!st) { const mz = !o.fire && o.c4 === undefined && k < 0.5 ? muzzleOf(o) : null; st = { mz: mz && mz.p.distanceTo(sim) < 90 * WS ? mz.p : null, off: startOff(o, sim, 80), last: null, smoke: 0, spin: rnd() * 6 }; lob.set(o, st); }
      if (st.mz) nadePath(o, st, k, _p); else _p.copy(sim).addScaledVector(st.off, (1 - k) * (1 - k));
      const moved = st.last ? _p.distanceTo(st.last) / WS : 0; (st.last ||= new THREE.Vector3()).copy(_p);
      SOL.put(CELL.chunk, _p.x, _p.y, _p.z, 12 * WS, st.spin + o.t * 14, 0.16, 0.2, 0.1, 1);
      SOL.put(CELL.soft, _p.x, _p.y + 1.8 * WS, _p.z, 3.2 * WS, 0, 0.75, 0.78, 0.6, 0.7); // a glint on top
      st.smoke += moved; while (st.smoke > 10) { st.smoke -= 10; emit({ x: _p.x, y: _p.y, z: _p.z, vy: 3, life: 0.8, s0: 5, s1: 14, c: [0.96, 0.96, 0.94], a: 0.62, pw: 1.2, cell: CELL.puff }); }
      SOL.put(CELL.soft, sim.x, 0.6 * WS, sim.z, (4 + 5 * (1 - 4 * k * (1 - k))) * WS, 0, 0, 0, 0, 0.16 + 0.2 * (1 - 4 * k * (1 - k)), 2); // its shadow runs along the ground
    }
    for (const o of missiles) {
      if (o.sting) continue;
      seen.add(o);
      const sim = f2w(o.x, o.y, o.z);
      let st = lob.get(o);
      if (!st) {
        const mz = muzzleOf(o), arcs = !o.flat && !!mz; // the Javelin; the Panzerfaust and the RPG fly their almost straight line from the muzzle
        st = { mz: arcs ? mz : null, off: !arcs && mz && o.t < 0.3 ? mz.p.clone().sub(sim) : new THREE.Vector3(), air: !!UNITS[entry(o.tg)?.u.t]?.air, last: null, dir: mz ? mz.d.clone() : new THREE.Vector3(0, 1, 0), smoke: 0, lit: false, roll: rnd() * 6 };
        lob.set(o, st);
      }
      const COLD = 0.2, lit = o.t > COLD; // thrown out of the tube by a small charge, the motor lights a moment later
      if (st.mz) javPath(o, st, _p); else _p.copy(sim).addScaledVector(st.off, Math.max(0, 1 - o.t / 0.45));
      const moved = st.last ? _p.distanceTo(st.last) : 0;
      if (st.last && moved > 1e-6) st.dir.lerp(_dir.copy(_p).sub(st.last).normalize(), 0.5).normalize();
      (st.last ||= new THREE.Vector3()).copy(_p);
      const d = st.dir, L = 58 * WS, dive = o.t > 0.9 ? 1 : 0;
      SOL.put(CELL.rocket, _p.x, _p.y, _p.z, 23 * WS, 0, 0.5, 0.56, 0.42, 1, 1, d.x * L, d.y * L, d.z * L); // olive body, dark nose, fins at the tail
      if (lit && !st.lit) { st.lit = true; for (let j = 0; j < 7; j++) emit({ x: _p.x - d.x * L * 0.5, y: _p.y - d.y * L * 0.5, z: _p.z - d.z * L * 0.5, vx: (rnd() - 0.5) * 70, vy: -30 - rnd() * 60, vz: (rnd() - 0.5) * 70, dr: 3, life: 0.5 + rnd() * 0.5, s0: 6, s1: 22 + rnd() * 12, c: [0.9, 0.88, 0.84], a: 0.5, in: 0.03, pw: 1.3, cell: CELL.smoke }); emit({ x: _p.x - d.x * L * 0.6, y: _p.y - d.y * L * 0.6, z: _p.z - d.z * L * 0.6, life: 0.12, s0: 20, s1: 44, c: HOT, a: 1, add: true, cell: CELL.blast }); if (flash) flash((_p.x - ORIGIN.x) / WS, (_p.z - ORIGIN.z) / WS, _p.y / WS, '#ffd9a0', 7, 0.12); }
      if (lit) {
        const F = (56 + 24 * dive + 12 * Math.sin(clock * 80 + st.roll)) * WS, bx = _p.x - d.x * L * 0.5, by = _p.y - d.y * L * 0.5, bz = _p.z - d.z * L * 0.5;
        SOL.put(CELL.lick, bx - d.x * F * 0.5, by - d.y * F * 0.5, bz - d.z * F * 0.5, 17 * WS, 0, 1, 0.7, 0.25, 1, 1, -d.x * F, -d.y * F, -d.z * F); ADD.put(CELL.lick, bx - d.x * F * 0.5, by - d.y * F * 0.5, bz - d.z * F * 0.5, 19 * WS, 0, 1, 0.72, 0.3, 1, 1, -d.x * F, -d.y * F, -d.z * F);
        SOL.put(CELL.lick, bx - d.x * F * 0.3, by - d.y * F * 0.3, bz - d.z * F * 0.3, 6 * WS, 0, 1, 1, 0.9, 1, 1, -d.x * F * 0.6, -d.y * F * 0.6, -d.z * F * 0.6);
        ADD.put(CELL.soft, bx, by, bz, 40 * WS, 0, 1, 0.62, 0.26, 0.55);
        st.smoke += moved / WS;
        while (st.smoke > 11) { st.smoke -= 11; const q = rnd(); emit({ x: bx - d.x * moved * q, y: by - d.y * moved * q, z: bz - d.z * moved * q, vx: (rnd() - 0.5) * 16 + 5, vy: (rnd() - 0.5) * 12, vz: (rnd() - 0.5) * 16, dr: 0.8, life: 1.9 + rnd() * 1.3, s0: 8, s1: 34 + rnd() * 16, vr: rnd() - 0.5, c: [0.97, 0.96, 0.94], c1: [0.7, 0.69, 0.68], a: 0.62, in: 0.04, pw: 1.4, cell: CELL.smoke }); } // the white trail that stays in the air and drifts
      } else if (rnd() < 0.5) emit({ x: _p.x - d.x * L * 0.5, y: _p.y - d.y * L * 0.5, z: _p.z - d.z * L * 0.5, vy: -20, life: 0.3, s0: 3, s1: 9, c: [0.85, 0.85, 0.82], a: 0.3, cell: CELL.puff });
    }
    for (const o of lob.keys()) if (!seen.has(o)) lob.delete(o);
    return true;
  }
  api.lobbed = lobbed;
  // artillery: the picture of the shell begins in the muzzle of the gun that fired it (the path itself stays the one render3d.js draws)
  const shellSt = new WeakMap(), ZERO = new THREE.Vector3(), _so = new THREE.Vector3();
  /** How far the picture of an artillery shell is moved at part k of its way (0..1); zero once it is up. */
  api.shellOff = (s, k, base, FA = 0.1) => {
    if (OFF || k >= FA) return ZERO;
    let off = shellSt.get(s);
    if (off === undefined) { const e = entry(s.src)?.e; off = e && e.lastMz && clock - e.lastMz.at < 0.4 ? e.lastMz.p.clone().sub(base) : null; shellSt.set(s, off); }
    return off ? _so.copy(off).multiplyScalar((1 - k / FA) ** 2) : ZERO;
  };
  /** Where the nozzle of a flame trooper is right now (field units: x, y, height), or null. */
  api.nozzle = (id) => { if (OFF) return null; const e = entry(id)?.e; if (!e || !e.mz || !e.mz[0]) return null; const p = where(e.mz[0], _w); return { x: (p.x - ORIGIN.x) / WS, y: (p.z - ORIGIN.z) / WS, h: p.y / WS }; };

  /** A shell bursts: white-hot core, sparks, splinters thrown out, earth and dust, smoke that stays and drifts. */
  function burst(x, y, z, k) {
    if (PERF.on) return; // performance mode (Bene 18.12.2026): no explosions
    const p = f2w(x, y, Math.max(4, z)), g = { x: p.x, y: 2 * WS, z: p.z };
    if (REAL && realFx.ready) { realFx.blast(p, 25 * k); return; } // real: the realistic blast replaces the sprite blast below
    emit({ x: p.x, y: p.y, z: p.z, life: 0.12, s0: 30 * k, s1: 70 * k, c: [1, 0.97, 0.85], a: 1, add: true, cell: CELL.blast });
    emit({ x: p.x, y: p.y, z: p.z, life: 0.3, s0: 20 * k, s1: 60 * k, c: [1, 0.7, 0.3], c1: [0.8, 0.2, 0.05], a: 0.8, add: true, cell: CELL.puff });
    sparks(p, Math.round(16 * k), 420 * k, 220, 0.5);
    debris(g, Math.round(7 * k), 170 * k, 240, [0.28, 0.24, 0.19], 3.2);
    for (let j = 0; j < 8 * k; j++) { const a = rnd() * 6.283, v = 40 + rnd() * 120; emit({ x: g.x, y: g.y, z: g.z, vx: Math.cos(a) * v, vy: 30 + rnd() * 110, vz: Math.sin(a) * v, g: 160, dr: 1.6, life: 0.9 + rnd() * 0.8, s0: 10 * k, s1: (34 + 22 * rnd()) * k, vr: rnd() - 0.5, c: DUST, a: 0.5, in: 0.04, pw: 1.4, cell: CELL.dust }); } // earth thrown up
    for (let j = 0; j < 5 * k; j++) emit({ x: p.x + (rnd() - 0.5) * 16 * WS, y: p.y + rnd() * 10 * WS, z: p.z + (rnd() - 0.5) * 16 * WS, vx: (rnd() - 0.5) * 16 + 9, vy: 22 + rnd() * 26, vz: (rnd() - 0.5) * 16, dr: 0.6, life: 1.8 + rnd() * 1.6, s0: 14 * k, s1: (44 + 24 * rnd()) * k, vr: (rnd() - 0.5) * 0.6, c: [0.25, 0.23, 0.21], c1: [0.5, 0.48, 0.45], a: 0.55, in: 0.12, pw: 1.5, cell: CELL.smoke }); // the dark smoke that stays
    emit({ x: g.x, y: 1.3 * WS, z: g.z, life: 0.5, s0: 90 * k, s1: 120 * k, c: [1, 0.6, 0.25], a: 0.4, add: true, cell: CELL.soft, mode: 2 }); // light on the ground
    // second stage (Ben 16.12.: explosions could look better): a fireball that climbs and cools into dark smoke, a smoke column, slag in arcs
    for (let j = 0, n = Math.round(6 * k); j < n; j++) { const a = rnd() * 6.283, r = rnd() * 9 * k, h = j / Math.max(1, n - 1); emit({ x: p.x + Math.cos(a) * r * WS, y: p.y + (1 + h * 7) * WS * k, z: p.z + Math.sin(a) * r * WS, vx: Math.cos(a) * 12, vy: 45 + 70 * h * k + rnd() * 30, vz: Math.sin(a) * 12, dr: 1.2, life: 0.5 + rnd() * 0.5 + 0.2 * h, s0: (14 + 6 * h) * k, s1: (40 + 28 * rnd()) * k, c: [1, 0.8, 0.4], c1: [0.5, 0.1, 0.03], a: 0.85, add: true, cell: CELL.puff, in: 0.03 }); }
    for (let j = 0, n = Math.round(7 * k); j < n; j++) { const a = rnd() * 6.283, r = rnd() * 6 * k; emit({ x: p.x + Math.cos(a) * r * WS, y: p.y + (2 + rnd() * 8) * WS * k, z: p.z + Math.sin(a) * r * WS, vx: Math.cos(a) * (6 + 10 * rnd()), vy: 38 + rnd() * 60, vz: Math.sin(a) * (6 + 10 * rnd()), dr: 0.55, life: 2.4 + rnd() * 1.8, s0: 12 * k, s1: (38 + 30 * rnd()) * k, vr: (rnd() - 0.5) * 0.8, c: [0.2, 0.19, 0.18], a: 0.5, in: 0.15, cell: CELL.smoke }); }
    sparks(p, Math.round(10 * k), 250 * k, 380, 1.2);
  }
  api.burst = burst; api.real = realFx; // real
  /** Events of the simulation that have a new picture here. True: game.js need not draw its former one. */
  let lastShooter = null;
  api.ev = (e) => {
    if (OFF) return false;
    if (e.k === 'fire') { lastShooter = e.u; if (!(e.u.w || '').startsWith('gl') && !(e.u.w || '').startsWith('rkt') && !(e.u.w || '').startsWith('rpg') && !(e.u.w || '').startsWith('jav') && e.u.t !== 'mor') { fired(e.u); return true; } if ((e.u.w || '').startsWith('gl') || (e.u.w || '').startsWith('rkt') || (e.u.w || '').startsWith('rpg')) fired(e.u); return false; }
    if (e.k === 'muzzle') { if (e.side && e.src !== undefined) { fired({ id: e.src }, { side: e.i }); return true; } return !!lastShooter; }
    if (e.k === 'mortar') { fired(e.u); return false; }
    if (e.k === 'javfire') { if (lastShooter) fired(lastShooter); return false; }
    if (e.k === 'nade') { burst(e.x, e.y, 3, REAL ? 0.7 : 1); return false; }
    if (e.k === 'javhit') { burst(e.x, e.y, e.z || 8, 1.5); return false; }
    if (REAL && realFx.ready) { // real: every other explosion of game.js gets the same realistic blast (the old sprite balls of game.js are dropped in render3d.js)
      if (e.k === 'impact') { burst(e.x, e.y, 0, e.air ? 0.8 : 1.2); return false; }
      if (e.k === 'airhit') { burst(e.x, e.y, planeNear(e.x, e.y) ?? 75, 0.7); return false; }
      if (e.k === 'ground') { burst(e.x, e.y, 0, 0.5); return false; }
      if (e.k === 'rkthit' && !e.nuke) { burst(e.x, e.y, 0, 1.3); return false; }
      if (e.k === 'gunhit' && e.gun) { burst(e.x, e.y, 0, 0.6); burst(e.x + 40, e.y - 30, 0, 0.6); burst(e.x - 35, e.y + 25, 0, 0.6); return false; }
      if (e.k === 'death' && e.u && e.u.t !== 'sol') { burst(e.u.x, e.u.y, 22, 1.25); return false; }
    }
    if (e.k === 'hit') { if (e.big || e.tank || e.mas) { burst(e.x, e.y, e.z || 0, e.mas ? 1.6 : 1); return false; } return true; }
    return false;
  };
  api.rig = (e, t, w) => { if (!OFF) rig(e, t, w); };
  api.bullets = bullets;
  /** Everything in the air is gone at once (another scene, e.g. the next unit of unit-stage.js). */
  api.clear = () => { for (const o of pool) o.on = false; living = 0; flashes.length = 0; pending.length = 0; rounds.clear(); lob.clear(); realFx.clear(); };
  api.emit = emit; api.CELL = CELL; api.where = where; api.pointing = pointing; api.entry = entry;
  api.kit = { sparks, puffs, debris, groundRing, backblast, ADD, SOL };
  /** Once per frame, after the units are posed: new flashes onto their muzzles, everything a step on. */
  api.frame = (dt0) => {
    frameNo++;
    const dt = Math.min(0.05, dt0) * api.slow; clock += dt;
    ADD.begin(); SOL.begin();
    if (OFF) { ADD.end(); SOL.end(); return; }
    for (const f of pending) ignite(f);
    pending.length = 0;
    casings = 0; for (const o of pool) if (o.on && o.cell === CELL.casing) casings++;
    stepParticles(dt); drawFlashes(dt);
    if (REAL) realFx.frame(dt); // real
  };
  /** After everything of the frame was put in: hands the quads to the GPU. */
  api.flush = () => { ADD.end(); SOL.end(); api.stats.add = ADD.n; api.stats.solid = SOL.n; api.stats.parts = living; };
  api.clock = () => clock;
  /** The anchor table of the models built so far: kind, place in its parent in model units [forward, sideways, up]. */
  api.table = () => [...tips].map(([key, tp]) => ({ key, front: tp.front.map((p) => [p.x / S, p.z / S, p.y / S].map((n) => Math.round(n * 10) / 10)), back: tp.back.map((p) => [p.x / S, p.z / S, p.y / S].map((n) => Math.round(n * 10) / 10)) }));
  return api;
}
