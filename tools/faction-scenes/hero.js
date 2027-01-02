// _scene.js - renders the action scenes behind the faction cards of the faction choice (dev tool, not shipped; copy kept in tools/faction-scenes).
import * as THREE from 'three';
import { buildUnit, poseUnit } from './models3d.js';
import { SKIN_ROLL } from './model-soldier.js';
import { current } from './colors.js';
import { makeCity } from './city.js';
import { buildCity } from './city3d.js';
import { RT } from './rt.js';
import { f2w, buildWreck } from './models3d.js';
import { HQ } from './perf.js';
import { hqSet } from './hq-tex.js';
import { hqGround } from './hq-ground.js';
import { hqBases } from './hq-base.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
// The scenes are rendered in the high-quality mode of the game only (Bene 22.12.2026). Of its effects (hq-fx) these four change the surfaces; the others need a running match.
const SURFACES = ['sky-env', 'pbr', 'glass', 'facade-depth'];
localStorage.setItem('wf_hqfx_off', JSON.stringify(['contact', 'dyn-light', 'lamps', 'house-damage', 'town-life', 'dust', 'oil', 'smoke', 'blast', 'unit-life', 'heat', 'sunrays', 'dof', 'lens', 'grade', 'aa']));
const { hqFxAttach, hqFxSet, hqFxFrame, hqFxCosts } = await import('./hq-fx/index.js');

const q = new URLSearchParams(location.search);
let [W, H] = window.__size || [+q.get('w') || 1920, +q.get('h') || 1080]; // __size: the small cards of the unit bar (cards.mjs)
const rnd = (() => { let s = 12345; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); })();
const R = (a, b) => a + (b - a) * rnd();

/* ---------- helpers ---------- */
const glowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
})();
const puffTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  for (let i = 0; i < 26; i++) { const x = 64 + R(-26, 26), y = 64 + R(-26, 26), r = R(18, 38), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
  return new THREE.CanvasTexture(c);
})();
const lam = (c, e) => new THREE.MeshLambertMaterial({ color: c, ...(e ? { emissive: e } : {}) });
const bas = (c, o = 1, add = false) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1 || add, opacity: o, depthWrite: !add && o >= 1, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function sprite(scene, tex, pos, size, color, op = 1, add = true) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, transparent: true, fog: false, opacity: op, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }));
  s.position.copy(pos); s.scale.set(size, size, 1); scene.add(s); return s;
}
const smoke = (scene, pos, { n = 12, r = 0.8, h = 6, color = '#2a2623', op = 0.55, drift = 1.2, grow = 1.6 } = {}) => {
  for (let i = 0; i < n; i++) {
    const t = i / n, p = pos.clone().add(V(R(-0.3, 0.3) + drift * t * t * 3, t * h, R(-0.3, 0.3)));
    sprite(scene, puffTex, p, r * (1 + t * grow) * R(0.8, 1.3), color, op * (1 - t * 0.55), false);
  }
};
const fire = (scene, pos, s = 1) => {
  sprite(scene, glowTex, pos.clone().add(V(0, 0.5 * s, 0)), 3.4 * s, '#ff7a1a', 0.9);
  sprite(scene, glowTex, pos.clone().add(V(0, 0.4 * s, 0)), 1.7 * s, '#ffd27a', 0.95);
  for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.28 * s * R(0.7, 1.2), 1.4 * s * R(0.7, 1.4), 7), bas(i % 2 ? '#ff8a24' : '#ffc23c', 0.9, true)); c.position.copy(pos).add(V(R(-0.35, 0.35) * s, 0.65 * s, R(-0.35, 0.35) * s)); c.rotation.z = R(-0.25, 0.25); scene.add(c); }
};
const boom = (scene, pos, r = 1.6) => {
  sprite(scene, glowTex, pos, r * 5.5, '#ff6a10', 0.85);
  sprite(scene, glowTex, pos, r * 3, '#ffc860', 0.95);
  sprite(scene, glowTex, pos, r * 1.4, '#ffffff', 1);
  for (let i = 0; i < 9; i++) { const a = R(0, 6.28), d = R(0.3, 1.0) * r; sprite(scene, puffTex, pos.clone().add(V(Math.cos(a) * d, R(0, 1) * r * 1.2, Math.sin(a) * d * 0.6)), r * R(1.3, 2.2), '#ff9a3a', 0.7); }
  smoke(scene, pos.clone().add(V(0, r * 0.6, 0)), { n: 10, r: r * 1.6, h: r * 5, color: '#1d1a18', op: 0.75, drift: 0.5, grow: 1.8 });
  for (let i = 0; i < 14; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), lam('#3a2e22')); const a = R(0, 6.28), d = R(0.8, 2.6) * r; b.position.copy(pos).add(V(Math.cos(a) * d, R(0.4, 3.2) * r, Math.sin(a) * d * 0.7)); b.rotation.set(R(0, 3), R(0, 3), R(0, 3)); scene.add(b); }
};
const flash = (scene, pos, dir, s = 1, col = '#ffd070') => {
  sprite(scene, glowTex, pos, 1.5 * s, col, 1); sprite(scene, glowTex, pos, 0.7 * s, '#ffffff', 1);
  const c = new THREE.Mesh(new THREE.ConeGeometry(0.22 * s, 1.5 * s, 8), bas(col, 0.45, true));
  c.position.copy(pos).addScaledVector(dir.clone().normalize(), 0.75 * s); c.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize().negate().negate()); scene.add(c);
};
const tracer = (scene, a, b, col = '#fff1a8', th = 0.035) => {
  const d = b.clone().sub(a), m = new THREE.Mesh(new THREE.CylinderGeometry(th, th, d.length(), 5), bas(col, 1, true));
  m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); scene.add(m);
  sprite(scene, glowTex, b, th * 40, col, 0.7);
};
const trail = (scene, a, b, { n = 30, r = 0.35, color = '#d8d2c8', op = 0.55, head = '#ffb84a' } = {}) => {
  for (let i = 0; i < n; i++) { const t = i / (n - 1); sprite(scene, puffTex, a.clone().lerp(b, t).add(V(R(-0.05, 0.05), R(-0.05, 0.05), 0)), r * (1.2 + (1 - t) * 2.2), color, op * (0.3 + 0.5 * (1 - t)), false); }
  sprite(scene, glowTex, b, r * 7, head, 1); sprite(scene, glowTex, b, r * 3, '#ffffff', 1);
};

/* ---------- unit placing ---------- */
const UNITS = new Map(), WRECKS = { children: [] }, GROUNDS = [], BASES = []; // what the high-quality mode dresses, emptied for every scene
/** A burnt-out wreck of the game. */
function wreckOf(scene, k, { x = 0, y = 0, z = 0, ang = 0, s = 1, seed = 0.3 } = {}) { const g = buildWreck(k, seed); g.position.set(x, y, z); g.rotation.y = -ang; g.scale.multiplyScalar(s); g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); scene.add(g); WRECKS.children.push(g); g.updateMatrixWorld(true); return g; }
let men = 0;
function place(scene, k, { x = 0, y = 0, z = 0, ang = 0, w = '', s = 1, ex = {}, mv = 0, lk = 0, st = 0, t = 1000, n = 40 } = {}) {
  SKIN_ROLL.seed = ++men; SKIN_ROLL.n = 0; // about every fifth Terra Firma soldier of a picture has dark skin, the same one each time
  const o = buildUnit(k, false, false, true, w), u = { t: k, ang, ta: ang, rc: 0, lk, st, ...ex };
  if (mv) { o.mv = mv; o.dist = 30; o.acc = 0; }
  for (let i = 0; i < n; i++) poseUnit(o, u, t + i * 40);
  o.group.rotation.y = -ang; o.group.position.set(x, y, z); o.group.scale.multiplyScalar(s);
  o.group.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  scene.add(o.group); o.group.updateMatrixWorld(true);
  o.box = new THREE.Box3().setFromObject(o.group); UNITS.set(u, o);
  return o;
}

/** Takes triangles out of a finished model: `out(top, middle)` gets the highest point and the middle of each in the world. */
function prune(root, out) {
  root.updateMatrixWorld(true); const v = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)], c = V(0, 0, 0);
  root.traverse((m) => { if (!m.isMesh || m.isInstancedMesh) return; const g = m.geometry.clone(), p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count, keep = []; for (let i = 0; i < n; i += 3) { const id = [0, 1, 2].map((k) => (ix ? ix.getX(i + k) : i + k)); id.forEach((j, k) => v[k].fromBufferAttribute(p, j).applyMatrix4(m.matrixWorld)); c.copy(v[0]).add(v[1]).add(v[2]).divideScalar(3); if (!out(Math.max(v[0].y, v[1].y, v[2].y), c)) keep.push(...id); } g.setIndex(keep); g.clearGroups(); m.geometry = g; });
}
/* ---------- environment pieces ---------- */
/** No blue sky in any action picture (Bene 30.12.2026): a blue of the sky, the haze or the light becomes a warm tone of the same brightness, sand by day, umber by night. Everything else stays. */
function warm(col) {
  if (window.__blue) return col; // the one exception, set and reset by its scene: aegis12 takes the blue of the colour photograph Bene sent (01.01.2027)
  const c = new THREE.Color(col), h = c.getHSL({}, THREE.SRGBColorSpace), deg = h.h * 360; if (deg < 160 || deg > 268 || h.s < 0.06) return col;
  const dark = h.l < 0.3; return '#' + new THREE.Color().setHSL((dark ? 14 : 24 + 14 * Math.min(1, (h.l - 0.3) / 0.4)) / 360, Math.min(dark ? 0.42 : 0.6, h.s), h.l, THREE.SRGBColorSpace).getHexString();
}
function skyTex(stops) {
  const c = document.createElement('canvas'); c.width = 16; c.height = 512; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512);
  stops.forEach(([p, col]) => gr.addColorStop(p, warm(col))); g.fillStyle = gr; g.fillRect(0, 0, 16, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function ground(scene, { base = '#b8975c', dark = '#8a6d3e', size = 400, rough = 0.5 } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) { g.fillStyle = Math.random() < 0.5 ? dark : base; g.globalAlpha = 0.05 + Math.random() * 0.12; g.beginPath(); g.arc(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 14, 0, 6.28); g.fill(); }
  g.globalAlpha = 1; const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(size / 14, size / 14); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size, 80, 80), new THREE.MeshLambertMaterial({ map: t })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true;
  const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, (Math.sin(x * 0.11) * Math.cos(y * 0.09) * 0.5 + Math.sin(x * 0.31 + y * 0.2) * 0.18) * rough * Math.min(1, Math.hypot(x, y - 100) / 25)); }
  m.geometry.computeVertexNormals(); scene.add(m);
  m.material.onBeforeCompile = (sh) => { sh.vertexShader = 'varying vec3 vDW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vDW = (modelMatrix * vec4(position, 1.0)).xyz / 5.25;'); sh.fragmentShader = 'varying vec3 vDW;\n' + sh.fragmentShader; }; // 5.25: the scale of the town in the scenes
  GROUNDS.push(hqGround(m.material)); return m;
}
const rock = (scene, x, z, s = 1, col = '#7a6a54') => { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), lam(col)); m.position.set(x, s * 0.45, z); m.scale.set(1.3, 0.8, 1); m.rotation.y = R(0, 6); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
const ridge = (scene, z, h, col, w = 120, x = 0) => { const sh = new THREE.Shape(); sh.moveTo(-w, 0); for (let i = 0; i <= 24; i++) { const px = -w + (i / 24) * 2 * w; sh.lineTo(px, h * (0.55 + 0.45 * Math.sin(i * 1.7 + z) * Math.cos(i * 0.6)) * (0.5 + 0.5 * Math.sin(i * 0.37 + 1))); } sh.lineTo(w, 0); const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: col, fog: true })); m.position.set(x, 0, z); scene.add(m); return m; };
function turbine(scene, x, z, h = 12, col = '#e8eef0', spin = 0) {
  const g = new THREE.Group(), tw = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.014, h * 0.03, h, 10), lam(col)); tw.position.y = h / 2; g.add(tw);
  const hub = new THREE.Mesh(new THREE.SphereGeometry(h * 0.04, 10, 8), lam(col)); hub.position.set(h * 0.04, h, 0); g.add(hub);
  for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(h * 0.012, h * 0.52, h * 0.045), lam(col)); const a = spin + (i * Math.PI * 2) / 3; b.position.set(h * 0.05, h + Math.cos(a) * h * 0.26, Math.sin(a) * h * 0.26); b.rotation.x = a; g.add(b); }
  g.position.set(x, 0, z); g.traverse((m) => { if (m.isMesh) m.castShadow = true; }); scene.add(g); return g;
}
function derrick(scene, x, z, h = 12, col = '#1a1614') {
  const g = new THREE.Group(), m = bas(col);
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.012, h * 0.03, h * 1.04, 5), m); l.position.set(sx * h * 0.17, h / 2, sz * h * 0.17); l.rotation.set(sz * 0.17 * 0.55, 0, -sx * 0.17 * 0.55); g.add(l); }
  for (let i = 1; i < 7; i++) { const y = (i / 7) * h, w = h * (0.34 - i * 0.04), b = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.012, w), m); b.position.y = y; g.add(b); const d = new THREE.Mesh(new THREE.BoxGeometry(w * 1.3, h * 0.01, h * 0.01), m); d.position.y = y + h * 0.06; d.rotation.z = 0.7; g.add(d); }
  const cap = new THREE.Mesh(new THREE.BoxGeometry(h * 0.14, h * 0.07, h * 0.14), m); cap.position.y = h * 1.04; g.add(cap);
  g.position.set(x, 0, z); scene.add(g); return g;
}
const palm = (scene, x, z, h = 6, lean = 0.2) => {
  const g = new THREE.Group(), tr = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.025, h * 0.045, h, 6), bas('#1b1410')); tr.position.y = h / 2; tr.rotation.z = lean; g.add(tr);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28, f = new THREE.Mesh(new THREE.ConeGeometry(h * 0.05, h * 0.6, 4), bas('#14110e')); f.position.set(Math.sin(lean) * -h * 0.5 + Math.cos(a) * h * 0.22, h * 0.98, Math.sin(a) * h * 0.22); f.rotation.set(Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25); g.add(f); }
  g.position.set(x, 0, z); scene.add(g); return g;
};
const box = (scene, w, h, d, col, x, y, z, ry = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lam(col)); m.position.set(x, y + h / 2, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; scene.add(m); return m; };

/* ---------- renderer ---------- */
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;

function base(skyStops, fogCol, fogNear, fogFar, sunCol, sunPos, hemi) {
  const scene = new THREE.Scene(); scene.background = skyTex(skyStops); scene.fog = new THREE.Fog(warm(fogCol), fogNear, fogFar);
  scene.add(new THREE.HemisphereLight(warm(hemi[0]), hemi[1], hemi[2]));
  const sun = new THREE.DirectionalLight(warm(sunCol), 3.1); sun.position.copy(sunPos); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 260 }); sun.shadow.bias = -0.0006; scene.add(sun);
  return scene;
}
function camera(pos, look, fov = 46) { const c = new THREE.PerspectiveCamera(fov, W / H, 0.1, 900); c.position.copy(pos); c.lookAt(look); return c; }

/* ---------- only for the pictures of the faction choice (render.mjs) ---------- */
const LENS = { f: 965, hz: 0.225 };
/** Level camera at height h (z 26) with a shifted lens: the horizon sits at hz of the picture height, f = focal length in pixels. Call it before pic(). */
function stage(h = 2.7, hz = 0.225, f = 965) { LENS.f = f; LENS.hz = hz; const full = 2 * (1 - hz) * H, c = new THREE.PerspectiveCamera(2 * Math.atan(full / 2 / f) * 180 / Math.PI, W / full, 0.1, 600); c.setViewOffset(W, full, 0, full - H, W, H); c.position.set(0, h, 26); c.lookAt(0, h, 0); c.updateProjectionMatrix(); c.updateMatrixWorld(true); return c; }
/** Raises an arm of a soldier (0 = right, 1 = left) after he was posed: dir and fore = upper arm and forearm in his own directions (forward, up, right). */
function raise(o, i, dir = [0.1, 1, 0], fore = dir) { const a = (o.dyn || o).arms[i], dn = V(0, -1, 0), d = V(...dir).normalize(); a.s.quaternion.setFromUnitVectors(dn, d); a.e.quaternion.setFromUnitVectors(dn, V(...fore).normalize().applyQuaternion(a.s.quaternion.clone().invert())); o.group.updateMatrixWorld(true); }
/** Puts a unit at a place in the picture: fx = 0..1 across, d = distance from the camera. */
const SEEN = [];
function pic(scene, k, fx, d, o = {}) { const u = place(scene, k, { s: 10, x: (fx - 0.5) * W * d / LENS.f, z: 26 - d, ...o }); SEEN.push([k, u]); return u; }
/** Where every unit lands in the picture (fractions of width and height): nothing may be cut off. */
const report = (cam) => SEEN.splice(0).map(([k, u]) => { const b = [9, 9, -9, -9], v = V(0, 0, 0); u.group.traverseVisible((m) => { if (!m.isMesh || m.material?.transparent || !m.geometry?.attributes?.position) return; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).project(cam); const x = (v.x + 1) / 2, y = (1 - v.y) / 2; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } }); return k + ' x ' + b[0].toFixed(2) + '-' + b[2].toFixed(2) + ' y ' + b[1].toFixed(2) + '-' + b[3].toFixed(2); });

/* ---------- the high-quality mode of the game ---------- */
const PIC = document.createElement('canvas'), AO = { radius: 0.08 * 5.25, strength: 0.85, clear: 0.92 }; // the values of render3d.js, the radius in the scale of the town
const HQC = { THREE, renderer, scene: null, camera: null, sun: null, composer: { passes: [{}] }, dyn: WRECKS, units: () => UNITS, following: () => null, skin: () => 'desert', lightParent: new THREE.Group(), anchors: {}, flashLights: [], f2w };
let hqOn = false;
async function hqStart(scene) {
  HQC.scene = scene; HQC.sun = scene.children.find((c) => c.isDirectionalLight);
  if (hqOn) return;
  HQ.on = true; if (!await hqSet(true, { anisotropy: renderer.capabilities.getMaxAnisotropy() })) throw new Error('the pictures of the high-quality mode did not load');
  hqFxAttach(HQC); hqFxSet(true);
  for (let i = 0; i < 200 && !SURFACES.every((n) => hqFxCosts()[n]?.live); i++) await new Promise((r) => setTimeout(r, 50));
  const dead = SURFACES.filter((n) => !hqFxCosts()[n]?.live); if (dead.length) throw new Error('high-quality effects missing: ' + dead); hqOn = true;
}
/** The picture as the game draws it since 01.01.2027 (Bene: every still of the film "with SMAA, shadows and the dusk grading"): linear light without tone mapping into a
 *  half float target with fourfold multisampling, the grade "dusk" of hq-fx/grade.js, the output pass, then SMAA and the sharpening of hq-fx/aa.js. film.exposure: brightness before the curve. */
let FILM = null;
async function filmRender(scene, cam, film) {
  if (!FILM) { const [{ EffectComposer }, { RenderPass }, { OutputPass }, { SMAAPass }, G, S, AAm] = await Promise.all([import('three/addons/postprocessing/EffectComposer.js'), import('three/addons/postprocessing/RenderPass.js'), import('three/addons/postprocessing/OutputPass.js'), import('three/addons/postprocessing/SMAAPass.js'), import('./hq-fx/grade.js'), import('./sharpen.js'), import('./hq-fx/aa.js')]); FILM = { EffectComposer, RenderPass, OutputPass, SMAAPass, G, S, AA: AAm.AA }; }
  const { EffectComposer, RenderPass, OutputPass, SMAAPass, G, S, AA } = FILM, tm = renderer.toneMapping, L = { ...G.LOOKS.desert, ...G.GRADES.dusk, ...(film === true ? {} : film) };
  const comp = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 })); comp.setPixelRatio(1); comp.setSize(W, H);
  const gr = G.makeGrade(THREE), u = gr.pass.uniforms; gr.pass.enabled = true; u.uShadows.value.set(...L.shadows); u.uLights.value.set(...L.lights); u.uCurve.value.set(L.exposure * (L.gain ?? 0.85), L.contrast, L.pivot, Math.pow(L.shoulder, 2.2)); u.uMix.value.set(L.balance, L.tint, L.saturation, L.keepHue); u.uVig.value.set(L.vignette, L.vignetteStart, L.grain); u.uRes.value.set(W, H);
  const smaa = new SMAAPass(W, H); smaa.materialEdges.defines.SMAA_THRESHOLD = AA.threshold.toFixed(3); smaa.materialWeights.defines.SMAA_MAX_SEARCH_STEPS = String(AA.searchSteps);
  comp.addPass(new RenderPass(scene, cam)); comp.addPass(gr.pass); comp.addPass(new OutputPass()); comp.addPass(smaa); comp.addPass(S.sharpenPass(THREE, AA.sharpen, W, H));
  renderer.toneMapping = THREE.NoToneMapping; scene.traverse((o) => { const m = o.material; if (m) for (const q of Array.isArray(m) ? m : [m]) q.needsUpdate = true; });
  for (let i = 0; i < 40 && !(smaa.materialWeights?.uniforms?.tArea?.value?.image && smaa.materialWeights.uniforms.tSearch.value.image); i++) await new Promise((r) => setTimeout(r, 50)); // the two lookup pictures of SMAA load on their own
  comp.render(0.016); renderer.toneMapping = tm; scene.traverse((o) => { const m = o.material; if (m) for (const q of Array.isArray(m) ? m : [m]) q.needsUpdate = true; }); comp.dispose(); renderer.setRenderTarget(null);
}
/** Draws a scene in the high-quality mode into PIC. */
async function draw(scene, cam, film) {
  await hqStart(scene); HQC.camera = cam;
  for (const b of BASES) hqBases(b, true); for (const t of GROUNDS) t();
  scene.traverse((o) => { if (o.isLOD) for (const l of o.levels) if (l.distance > 0) l.distance = 1e9; }); // every house with all its small parts
  scene.updateMatrixWorld(true); for (let i = 0; i < 120; i++) hqFxFrame({}, i * 16, 0.016, i * 0.016); // the effects dress what is new; the depth of the facades is worked out over some frames
  PIC.width = W; PIC.height = H; const g = PIC.getContext('2d'); renderer.setRenderTarget(null); if (film) await filmRender(scene, cam, film); else renderer.render(scene, cam); g.drawImage(renderer.domElement, 0, 0);
  // soft shade where things meet, laid over the picture as in the game (GTAOPass, only solid lit bodies)
  const ao = new GTAOPass(scene, cam, W, H, undefined, { radius: AO.radius, distanceExponent: 1, thickness: 0.6, distanceFallOff: 1, scale: 1, samples: 16, screenSpaceRadius: false }); ao.output = GTAOPass.OUTPUT.Denoise; ao.renderToScreen = true;
  ao.copyMaterial.fragmentShader = 'uniform sampler2D tDiffuse; varying vec2 vUv; void main() { float a = clamp(texture2D(tDiffuse, vUv).r / ' + AO.clear.toFixed(2) + ', 0.0, 1.0); gl_FragColor = vec4(vec3(pow(mix(1.0, a * a, ' + AO.strength.toFixed(2) + '), 0.4545)), 1.0); }';
  const hide = ao.overrideVisibility.bind(ao), show = ao.restoreVisibility.bind(ao), sky = scene.background, body = (m) => m && (m.isMeshLambertMaterial || m.isMeshStandardMaterial) && !m.transparent && m.depthWrite && m.visible;
  ao.overrideVisibility = () => { hide(); scene.background = null; scene.traverse((o) => { if (o.visible && (o.isSprite || (o.isMesh && (o.isInstancedMesh || !o.geometry.attributes.normal || !body(o.material))))) o.visible = false; }); }; ao.restoreVisibility = () => { show(); scene.background = sky; };
  ao.normalMaterial.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('gl_FragColor = vec4( packNormalToRGB( normal )', 'if (!(dot(vNormal, vNormal) > 1e-8) || !(dot(normal, normal) > 0.5)) normal = vec3(0.0, 0.0, 1.0);\n gl_FragColor = vec4( packNormalToRGB( normal )'); };
  ao.render(renderer, null, null); g.globalCompositeOperation = 'multiply'; g.drawImage(renderer.domElement, 0, 0); g.globalCompositeOperation = 'source-over'; ao.dispose();
}

/* ---------- finishing on a 2D canvas: bloom-ish glow, grading, vignette, grain ---------- */
function finish(grade) {
  const out = document.getElementById('out'); out.width = W; out.height = H; const g = out.getContext('2d');
  if (grade.lift) g.filter = grade.lift; g.drawImage(PIC, 0, 0); g.filter = 'none';
  g.save(); g.globalCompositeOperation = 'screen'; g.filter = `blur(${window.__size ? 14 : Math.round(W / 1920 * 22)}px) brightness(1.15) contrast(1.4)`; g.globalAlpha = grade.bloom ?? 0.35; g.drawImage(PIC, 0, 0); g.restore();
  g.save(); g.globalCompositeOperation = 'soft-light'; g.fillStyle = warm(grade.tint); g.globalAlpha = grade.tintA ?? 0.4; g.fillRect(0, 0, W, H); g.restore();
  const v = g.createRadialGradient(W / 2, H * 0.45, H * 0.25, W / 2, H * 0.5, H * 0.75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${grade.vig ?? 0.55})`); g.fillStyle = v; g.fillRect(0, 0, W, H);
  const id = g.getImageData(0, 0, W, H), d = id.data; for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * 14; d[i] += n; d[i + 1] += n; d[i + 2] += n; } g.putImageData(id, 0, 0);
}

/* ---------- the scenes ---------- */
const SCENES = {};
const CITY = makeCity(RT.w, RT.h, RT.nestX);
/** The real desert town of the game: the cross street (x = field middle) runs from the camera (+z) away (-z). k = scale against the field (5.25 = hero scale). at = where on the street (field y) the origin lies. */
function desertCity(scene, { at = 2500, k = 5.25, dir = 1 } = {}) {
  const cg = buildCity(CITY), wrap = new THREE.Group();
  const p = f2w(RT.w / 2, at);
  cg.root.position.set(-p.x, -p.y, -p.z); wrap.add(cg.root);
  wrap.scale.setScalar(k); wrap.rotation.y = dir > 0 ? Math.PI : 0; scene.add(wrap);
  wrap.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  return { wrap, cg };
}
window.SCENES = SCENES; window.__api = { stage, pic, raise, prune, UNITS, BASES, wreckOf, desertCity, THREE, place, smoke, fire, boom, flash, tracer, trail, sprite, glowTex, puffTex, ground, rock, ridge, turbine, derrick, palm, box, base, camera, finish, renderer, V, R, current, lam, bas, get W() { return W; }, get H() { return H; } };
await import('./_hero-defs.js?'+Date.now());
await import('./_hero-defs2.js?'+Date.now());
await import('./_hero-defs3.js?'+Date.now()); await import('./_hero-defs4.js?'+Date.now()); await import('./_hero-defs5.js?'+Date.now()); await import('./_hero-defs6.js?'+Date.now()); await import('./_hero-defs7.js?'+Date.now()); await import('./_hero-defs8.js?'+Date.now()); await import('./_hero-defs9.js?'+Date.now()); await import('./_hero-defs10.js?'+Date.now()); await import('./_hero-defs11.js?'+Date.now()); await import('./_hero-defs12.js?'+Date.now()); await import('./_hero-defs13.js?'+Date.now()); await import('./_hero-defs14.js?'+Date.now()); await import('./_hero-defs15.js?'+Date.now()); await import('./_hero-defs16.js?'+Date.now()); await import('./_hero-defs17.js?'+Date.now()); await import('./_hero-defs18.js?'+Date.now()); await import('./_hero-defs19.js?'+Date.now()); await import('./_hero-defs20.js?'+Date.now()); await import('./_hero-defs21.js?'+Date.now());

window.renderScene = async (n, w, h, qual = 0.88) => {
  men = 0;
  if (w) { W = w; H = h; renderer.setSize(W, H, false); } UNITS.clear(); WRECKS.children.length = GROUNDS.length = BASES.length = 0;
  const { scene, cam, grade, film } = await SCENES[n](); window.__report = report(cam); await draw(scene, cam, film); finish(grade); return document.getElementById('out').toDataURL('image/jpeg', qual);
};
const name = q.get('s'); if (name && SCENES[name]) { await window.renderScene(name); window.__done = name; }
