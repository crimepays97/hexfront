// Holo-Prototyp: Hexfront als Hologramm-Tisch wie im Star-Wars-Schach. Das Schlachtfeld ist eine kleine
// schwebende Holo-Insel über einem festen Tisch mit Projektor. Einheiten und Basis-Gebäude sind die
// Nachbauten aus holo-models.js. Nur Darstellung und Demo-Schleife, keine Verbindung zu Server oder Regeln.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { UNITS } from "/sim.js";
import { makeKit, UNIT_BUILDERS, buildBase } from "./holo-models.js";

const ISL_Y = 2.7; // Höhe der Insel über dem Tisch
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x03060a);
scene.fog = new THREE.Fog(0x03060a, 16, 34);
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.minDistance = 4;
controls.maxDistance = 20;
controls.maxPolarAngle = 1.58;
scene.add(new THREE.AmbientLight(0x4a6078, 1.6));
const key = new THREE.DirectionalLight(0x9fd8ff, 1.2);
key.position.set(4, 8, 6);
scene.add(key);
const glow = new THREE.PointLight(0x35c9ff, 12, 9);
glow.position.set(0, 1.2, 0);
scene.add(glow);

// ---------- Holo-Material ----------
const VERT = `
varying vec3 vN; varying vec3 vV; varying float vY; varying vec2 vUv;
void main(){
  vec4 w = modelMatrix * vec4(position,1.0);
  vN = normalize(mat3(modelMatrix) * normal);
  vV = normalize(cameraPosition - w.xyz);
  vY = w.y; vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FRAG = `
uniform float uTime; uniform vec3 uColor; uniform float uFlash; uniform float uAlpha; uniform float uPhase;
varying vec3 vN; varying vec3 vV; varying float vY; varying vec2 vUv;
void main(){
  float fres = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0);
  float scan = 0.62 + 0.38 * sin(vY * 70.0 - uTime * 4.0);
  float flick = 0.88 + 0.12 * sin(uTime * 41.0 + uPhase) * sin(uTime * 13.0 + uPhase * 2.0);
  float a = (0.14 + fres * 0.7) * scan * flick * uAlpha;
  vec3 col = uColor * (0.45 + fres * 0.9) + vec3(uFlash * 0.5);
  gl_FragColor = vec4(col, clamp(a + uFlash * 0.25, 0.0, 1.0));
}`;
const TOP_FRAG = `
uniform float uTime; uniform sampler2D uMap;
varying vec3 vN; varying vec3 vV; varying float vY; varying vec2 vUv;
void main(){
  vec4 t = texture2D(uMap, vUv);
  float scan = 0.7 + 0.3 * sin(vUv.y * 420.0 - uTime * 3.0);
  float flick = 0.94 + 0.06 * sin(uTime * 29.0);
  float lum = dot(t.rgb, vec3(0.33));
  gl_FragColor = vec4(t.rgb * 1.0, (0.14 + lum * 0.9) * scan * flick);
}`;
const holoMat = (color, alpha = 1) => new THREE.ShaderMaterial({
  vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  blending: THREE.AdditiveBlending,
  uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(color) }, uFlash: { value: 0 }, uAlpha: { value: alpha }, uPhase: { value: Math.random() * 6 } },
});
const SOLID_FRAG = `
uniform float uTime; uniform vec3 uColor; uniform float uFlash; uniform float uAlpha; uniform float uPhase;
varying vec3 vN; varying vec3 vV; varying float vY; varying vec2 vUv;
void main(){
  vec3 n = normalize(vN);
  float diff = 0.32 + 0.68 * max(dot(n, normalize(vec3(0.45, 0.85, 0.35))), 0.0);
  float fres = pow(1.0 - abs(dot(n, normalize(vV))), 2.5);
  float scan = 0.93 + 0.07 * sin(vY * 90.0 - uTime * 3.0);
  float flick = 0.97 + 0.03 * sin(uTime * 37.0 + uPhase);
  vec3 col = (uColor * diff * 0.8 + uColor * fres * 0.7) * scan * flick + vec3(uFlash * 0.6);
  gl_FragColor = vec4(col, uAlpha);
}`;
// Massiver Körper mit Holo-Anleihen (Randleuchten, Scanlinien): undurchsichtig, damit man nichts durchsieht.
const solidMat = (color, alpha = 1) => new THREE.ShaderMaterial({
  vertexShader: VERT, fragmentShader: SOLID_FRAG, transparent: true, depthWrite: true, side: THREE.FrontSide,
  polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
  uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(color) }, uFlash: { value: 0 }, uAlpha: { value: alpha }, uPhase: { value: Math.random() * 6 } },
});
const lineMat = (color, op = 0.75) => new THREE.LineBasicMaterial({ color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false });
const allHolo = []; // alle Materialien, die die Zeit brauchen
const track = (m) => { allHolo.push(m); return m; };

// ---------- Tisch (fest, kein Hologramm) ----------
const table = new THREE.Group();
scene.add(table);
const metal = (c, r = 0.5) => new THREE.MeshStandardMaterial({ color: c, metalness: 0.7, roughness: r });
{
  const a = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.5, 0.55, 8), metal(0x1b2229));
  a.position.y = 0.0; a.rotation.y = Math.PI / 8; table.add(a);
  const b = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 0.22, 8), metal(0x2a333b, 0.4));
  b.position.y = 0.38; b.rotation.y = Math.PI / 8; table.add(b);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.12, 40), metal(0x11171c, 0.35));
  plate.position.y = 0.55; table.add(plate);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.06, 10, 64), new THREE.MeshBasicMaterial({ color: 0x57dcff }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.63; table.add(ring);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.1, 48), new THREE.MeshBasicMaterial({ color: 0x6fe6ff }));
  disc.rotation.x = -Math.PI / 2; disc.position.y = 0.64; table.add(disc);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.62, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x9aefff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending }));
  dome.position.y = 0.64; table.add(dome);
  const BTN = [0x4fd8ff, 0xffd34a, 0xff5a4a, 0x62ffa8];
  for (let i = 0; i < 8; i++) { // acht Bedienblöcke rund um den Projektor
    const an = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const g = new THREE.Group();
    g.position.set(Math.cos(an) * 2.75, 0.62, Math.sin(an) * 2.75);
    g.rotation.y = -an + Math.PI / 2;
    const blk = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.3, 0.8), metal(0x242c34, 0.45));
    blk.position.y = 0.15; g.add(blk);
    for (let j = 0; j < 4; j++) {
      const bt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.1), new THREE.MeshBasicMaterial({ color: BTN[(i + j) % 4] }));
      bt.position.set(-0.4 + j * 0.27, 0.32, 0.12); g.add(bt);
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.12), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x2c9fd0 : 0x62ffa8 }));
    bar.position.set(0, 0.32, -0.2); g.add(bar);
    table.add(g);
  }
  // Lichtkegel vom Projektor bis unter die Insel
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 1.15, ISL_Y - 1.6 - 0.7, 56, 1, true), track(holoMat(0x35c9ff, 0.35)));
  cone.position.y = 0.7 + (ISL_Y - 1.6 - 0.7) / 2;
  scene.add(cone);
}

// ---------- Insel ----------
function islandTexture() {
  const S = 1024, c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d"), m = S / 2, sectors = 12, rings = [0.22, 0.46, 0.72, 1];
  g.fillStyle = "#04080c"; g.fillRect(0, 0, S, S);
  for (let r = rings.length - 1; r >= 0; r--) for (let s = 0; s < sectors; s++) {
    g.beginPath(); g.moveTo(m, m);
    g.arc(m, m, rings[r] * m, (s / sectors) * Math.PI * 2, ((s + 1) / sectors) * Math.PI * 2);
    g.closePath(); g.fillStyle = (s + r) % 2 ? "#0a1a26" : "#12303f"; g.fill();
  }
  g.strokeStyle = "#5fe0ff"; g.lineWidth = 3; g.shadowColor = "#35c9ff"; g.shadowBlur = 14;
  for (const r of rings) { g.beginPath(); g.arc(m, m, r * m - 2, 0, 7); g.stroke(); }
  for (let s = 0; s < sectors; s++) {
    const a = (s / sectors) * Math.PI * 2;
    g.beginPath(); g.moveTo(m + Math.cos(a) * rings[0] * m, m + Math.sin(a) * rings[0] * m);
    g.lineTo(m + Math.cos(a) * m, m + Math.sin(a) * m); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const island = new THREE.Group();
island.position.y = ISL_Y;
scene.add(island);
const topMat = new THREE.ShaderMaterial({
  vertexShader: VERT, fragmentShader: TOP_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  blending: THREE.AdditiveBlending, uniforms: { uTime: { value: 0 }, uMap: { value: islandTexture() } },
});
allHolo.push(topMat);
const top = new THREE.Mesh(new THREE.CircleGeometry(5, 72), topMat);
top.rotation.x = -Math.PI / 2; top.position.y = 0.005;
island.add(top);
{ // Unterseite: zackiger Fels aus einem verformten Kegel
  const geo = new THREE.CylinderGeometry(5, 0.7, 1.7, 30, 4, true);
  const p = geo.attributes.position;
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    if (y > 0.84) continue; // Oberkante bleibt rund
    const k = 1 + (rnd() - 0.5) * 0.42;
    p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); p.setY(i, y + (rnd() - 0.5) * 0.28);
  }
  geo.computeVertexNormals();
  const rock = new THREE.Mesh(geo, track(holoMat(0x2fb8e8, 0.85)));
  rock.position.y = -0.85;
  rock.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 12), lineMat(0x6fe6ff, 0.55)));
  island.add(rock);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(5.02, 0.045, 10, 96), new THREE.MeshBasicMaterial({ color: 0x57dcff }));
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.02;
  island.add(rim);
}

// ---------- Einheiten und Basen ----------
const TEAM = [0x3ad0ff, 0xffb23c];
const TEAM_HI = [0x9be9ff, 0xffe1a3];
const NAMES = { sol: "Infanterie", kol: "Kampfpanzer", mor: "Artillerie-Stellung", dro: "Hubschrauber", flak: "Flugabwehr" };
const HP = { sol: 3, kol: 6, mor: 4, dro: 3, flak: 4 }, DMG = { sol: 1, kol: 2, mor: 2, dro: 1, flak: 1 };
const US = 0.05; // Welteinheiten pro Spielmaß bei Einheiten
let content = new THREE.Group();
island.add(content);
const units = [], projectiles = [], spins = [];
const projMat = new THREE.MeshBasicMaterial({ color: 0xffffff, blending: THREE.AdditiveBlending, transparent: true });

function makeUnit(kind, team, x, z, yaw, scale = 1) {
  const g = new THREE.Group();
  const mat = track(solidMat(TEAM[team])), lm = lineMat(TEAM_HI[team], 0.55);
  const info = UNIT_BUILDERS[kind](makeKit(g, mat, lm, US));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(UNITS[kind].rad * US * 1.5, 0.025, 8, 36), mat);
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.03;
  g.add(ring);
  g.scale.setScalar(scale);
  g.position.set(x, 0.02, z);
  g.rotation.y = yaw;
  content.add(g);
  for (const s of info.spin) spins.push(s);
  const u = { g, mat, lm, kind, team, hp: HP[kind], max: HP[kind], cd: 0.8 + Math.random() * 1.8, home: new THREE.Vector3(x, 0.02, z), t0: Math.random() * 6, info };
  units.push(u);
  return u;
}
function clearContent() {
  island.remove(content);
  content = new THREE.Group();
  island.add(content);
  units.length = 0; projectiles.length = 0; spins.length = 0;
  labels.innerHTML = "";
}
function addBase(team, x, yaw, fx, fy, fz, compact, offsetZ = 0, parent = content) {
  const g = new THREE.Group();
  g.position.set(x, 0.02, offsetZ);
  g.rotation.y = yaw;
  parent.add(g);
  const main = track(solidMat(TEAM[team])), acc = track(solidMat(TEAM_HI[team]));
  const r = buildBase(g, main, lineMat(TEAM_HI[team], 0.5), acc, lineMat(0xffffff, 0.6), fx, fy, fz, compact);
  for (const s of r.spin) spins.push(s);
  return g;
}

// ---------- Modus Kampf ----------
const SLOTS = [["sol", -0.7, -1.9], ["sol", -0.7, 1.9], ["kol", -1.3, 0.2], ["flak", -1.7, -2.3], ["mor", -2.2, 1.7], ["dro", -1.0, -0.9]];
function modeKampf() {
  clearContent();
  addBase(0, -3.85, Math.PI / 2, 0.0105, 0.0072, 0.0105, true);
  addBase(1, 3.85, -Math.PI / 2, 0.0105, 0.0072, 0.0105, true);
  for (const [k, x, z] of SLOTS) {
    makeUnit(k, 0, x, z, Math.PI / 2, 0.46);
    makeUnit(k, 1, -x, -z, -Math.PI / 2, 0.46);
  }
  status();
}
let nextCheck = 0, resetAt = null;
const alive = (t) => units.filter((u) => u.team === t && u.hp > 0);
function targetsFor(u) {
  const foes = alive(1 - u.team);
  const d = UNITS[u.kind];
  return foes.filter((f) => (d.aa ? !!UNITS[f.kind].air : d.noAir ? !UNITS[f.kind].air : true));
}
function shoot(a, b) {
  const from = a.g.position.clone().add(new THREE.Vector3(0, a.kind === "dro" ? 1.1 : 0.45, 0));
  const to = b.g.position.clone().add(new THREE.Vector3(0, b.kind === "dro" ? 1.0 : 0.35, 0));
  const m = new THREE.Mesh(new THREE.SphereGeometry(a.kind === "mor" ? 0.1 : 0.05, 8, 8), projMat);
  content.add(m);
  projectiles.push({ m, from, to, t: 0, dur: a.kind === "mor" ? 0.9 : 0.35, arc: a.kind === "mor" ? 2.6 : 0, atk: a, tgt: b });
}
function updateCombat(dt) {
  for (const u of units) {
    u.mat.uniforms.uFlash.value = Math.max(0, u.mat.uniforms.uFlash.value - dt * 3);
    u.lm.opacity = 0.55 * u.mat.uniforms.uAlpha.value;
    if (u.hp <= 0) {
      u.mat.uniforms.uAlpha.value = Math.max(0, u.mat.uniforms.uAlpha.value - dt * 1.3);
      u.g.position.y += dt * 0.5;
      continue;
    }
    const bob = Math.sin(clock * 1.8 + u.t0) * (u.info.hover ? 0.05 : 0.012);
    u.g.position.y = 0.02 + bob;
    u.cd -= dt;
    if (u.cd <= 0) {
      const tg = targetsFor(u);
      u.cd = 1.4 + Math.random() * 1.6;
      if (tg.length) { const t = tg[(Math.random() * tg.length) | 0]; shoot(u, t); u.g.rotation.y = Math.atan2(t.g.position.x - u.g.position.x, t.g.position.z - u.g.position.z); }
    }
  }
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.t += dt;
    const k = Math.min(1, p.t / p.dur);
    p.m.position.lerpVectors(p.from, p.to, k);
    p.m.position.y += Math.sin(k * Math.PI) * p.arc;
    if (k >= 1) {
      content.remove(p.m); projectiles.splice(i, 1);
      if (p.tgt.hp > 0) { p.tgt.hp -= DMG[p.atk.kind]; p.tgt.mat.uniforms.uFlash.value = 1; status(); }
    }
  }
  if (resetAt === null && (!alive(0).length || !alive(1).length)) resetAt = clock + 3.5;
  if (resetAt !== null && clock > resetAt) { resetAt = null; modeKampf(); }
}
function status() {
  document.getElementById("st").textContent = mode === "kampf" ? `Blau ${alive(0).length} · Bernstein ${alive(1).length}` : "";
}

// ---------- Modus Katalog ----------
const labels = document.getElementById("labels");
function modeKatalog() {
  clearContent();
  const kinds = ["sol", "kol", "mor", "dro", "flak"];
  kinds.forEach((k, i) => {
    const x = (i - 2) * 1.85;
    const u = makeUnit(k, 0, x, 0, 0, 0.95);
    u.cd = 1e9;
    u.catalog = true;
    const d = UNITS[k], el = document.createElement("div");
    el.className = "lab";
    el.innerHTML = `<b>${NAMES[k]}</b>${d.bld ? "Gebäude<br>" : ""}Kosten ${d.c} · HP ${d.hp}<br>Schaden ${d.d}<br>Reichweite ${d.r}`;
    labels.appendChild(el);
    u.label = el;
  });
}
const _v = new THREE.Vector3();
function updateCatalog(dt) {
  for (const u of units) {
    if (!u.catalog) continue;
    u.g.rotation.y += dt * 0.6;
    u.mat.uniforms.uFlash.value = 0;
    u.g.position.y = 0.02 + Math.sin(clock * 1.8 + u.t0) * 0.02;
    _v.copy(u.home); _v.y += 0; island.localToWorld(_v); _v.y -= 0.3;
    _v.project(camera);
    u.label.style.left = `${(_v.x * 0.5 + 0.5) * innerWidth}px`;
    u.label.style.top = `${(-_v.y * 0.5 + 0.5) * innerHeight + 6}px`;
  }
}

// ---------- Modus Basis ----------
function modeBasis() {
  clearContent();
  addBase(0, 0, 0, 0.02, 0.014, 0.02, false, 0.9);
}

// ---------- Umschalten ----------
let mode = "kampf";
const CAMS = { kampf: [0, 8.2, 11.2, 0, 2.2, 0], katalog: [0, 5.6, 13.2, 0, 3.1, 0], basis: [0, 6.8, 9.2, 0, 2.6, 0] };
function setMode(m) {
  mode = m;
  const c = CAMS[m];
  camera.position.set(c[0], c[1], c[2]);
  controls.target.set(c[3], c[4], c[5]);
  controls.autoRotate = m === "basis";
  controls.autoRotateSpeed = 0.8;
  (m === "kampf" ? modeKampf : m === "katalog" ? modeKatalog : modeBasis)();
  for (const b of document.querySelectorAll("#modes button")) b.classList.toggle("on", b.dataset.m === m);
  status();
}
for (const b of document.querySelectorAll("#modes button")) b.onclick = () => setMode(b.dataset.m);
addEventListener("keydown", (e) => {
  if (e.code === "Digit1") setMode("kampf");
  else if (e.code === "Digit2") setMode("katalog");
  else if (e.code === "Digit3") setMode("basis");
  else if (e.code === "Space") { e.preventDefault(); setMode(mode); }
});

// ---------- Nachbearbeitung und Schleife ----------
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.38, 0.5, 0.4);
composer.addPass(bloom);
composer.addPass(new OutputPass());
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h); composer.setSize(w, h); bloom.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
addEventListener("resize", resize);
resize();
setMode("kampf");

let clock = 0, last = performance.now();
renderer.setAnimationLoop(() => {
  const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000);
  last = now; clock += dt;
  for (const m of allHolo) if (m.uniforms.uTime) m.uniforms.uTime.value = clock;
  island.position.y = ISL_Y + Math.sin(clock * 0.8) * 0.06;
  for (const s of spins) s.obj.rotation.y += dt * s.speed;
  if (mode === "kampf") updateCombat(dt); else if (mode === "katalog") updateCatalog(dt);
  controls.update();
  composer.render();
});
window.holo = { camera, controls, units, setMode, get mode() { return mode; } };
