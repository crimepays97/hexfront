// Holo-Prototyp: Dejarik-Look mit three.js. Nur Darstellung und eine Demo-Schleife,
// keine Verbindung zu Server, Regeln oder sim.js. Alle Figuren sind aus Grundformen gebaut.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x03060a);
scene.fog = new THREE.Fog(0x03060a, 14, 30);
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
camera.position.set(0, 5.2, 13.5);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0.7, 0);
controls.enableDamping = true;
controls.minDistance = 4;
controls.maxDistance = 18;
controls.maxPolarAngle = 1.52;

scene.add(new THREE.AmbientLight(0x223344, 1.2));
const lamp = new THREE.PointLight(0x4cc8ff, 8, 20);
lamp.position.set(0, 5, 0);
scene.add(lamp);

// ---------- Brett ----------
function boardTexture() {
  const S = 1024, c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d"), m = S / 2;
  const sectors = 12, rings = [0.22, 0.46, 0.72, 1];
  for (let r = rings.length - 1; r >= 0; r--) {
    for (let s = 0; s < sectors; s++) {
      g.beginPath();
      g.moveTo(m, m);
      g.arc(m, m, rings[r] * m, (s / sectors) * Math.PI * 2, ((s + 1) / sectors) * Math.PI * 2);
      g.closePath();
      g.fillStyle = (s + r) % 2 ? "#0c1620" : "#13222f";
      g.fill();
    }
  }
  g.strokeStyle = "#35c9ff";
  g.lineWidth = 3;
  g.shadowColor = "#35c9ff";
  g.shadowBlur = 14;
  for (const r of rings) { g.beginPath(); g.arc(m, m, r * m - 2, 0, 7); g.stroke(); }
  for (let s = 0; s < sectors; s++) {
    const a = (s / sectors) * Math.PI * 2;
    g.beginPath(); g.moveTo(m + Math.cos(a) * rings[0] * m, m + Math.sin(a) * rings[0] * m);
    g.lineTo(m + Math.cos(a) * m, m + Math.sin(a) * m); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const board = new THREE.Group();
scene.add(board);
const base = new THREE.Mesh(
  new THREE.CylinderGeometry(5.5, 6.1, 0.7, 72),
  new THREE.MeshStandardMaterial({ color: 0x10161d, metalness: 0.85, roughness: 0.45 }),
);
base.position.y = -0.35;
board.add(base);
const top = new THREE.Mesh(new THREE.CircleGeometry(5, 72), new THREE.MeshBasicMaterial({ map: boardTexture() }));
top.rotation.x = -Math.PI / 2;
top.position.y = 0.005;
board.add(top);
const rim = new THREE.Mesh(new THREE.TorusGeometry(5.05, 0.05, 12, 96), new THREE.MeshBasicMaterial({ color: 0x4fd8ff }));
rim.rotation.x = Math.PI / 2;
rim.position.y = 0.03;
board.add(rim);
for (let i = 0; i < 14; i++) {
  const a = (i / 14) * Math.PI * 2;
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x3aa8ff : 0x86e8ff }));
  led.position.set(Math.cos(a) * 5.85, -0.2, Math.sin(a) * 5.85);
  board.add(led);
}

// ---------- Holo-Material ----------
const VERT = `
varying vec3 vN; varying vec3 vV; varying float vY;
void main(){
  vec4 w = modelMatrix * vec4(position,1.0);
  vN = normalize(mat3(modelMatrix) * normal);
  vV = normalize(cameraPosition - w.xyz);
  vY = w.y;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FRAG = `
uniform float uTime; uniform vec3 uColor; uniform float uFlash; uniform float uAlpha; uniform float uPhase;
varying vec3 vN; varying vec3 vV; varying float vY;
void main(){
  float fres = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0);
  float scan = 0.62 + 0.38 * sin(vY * 70.0 - uTime * 4.0);
  float flick = 0.88 + 0.12 * sin(uTime * 41.0 + uPhase) * sin(uTime * 13.0 + uPhase * 2.0);
  float a = (0.14 + fres * 0.7) * scan * flick * uAlpha;
  vec3 col = uColor * (0.45 + fres * 0.9) + vec3(uFlash * 0.5);
  gl_FragColor = vec4(col, clamp(a + uFlash * 0.25, 0.0, 1.0));
}`;
function holoMat(color) {
  return new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false,
    side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(color) }, uFlash: { value: 0 }, uAlpha: { value: 1 }, uPhase: { value: Math.random() * 6 } },
  });
}

// ---------- Figuren aus Grundformen ----------
const part = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  return m;
};
const SPH = new THREE.SphereGeometry(0.5, 20, 16), CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 12), CONE = new THREE.ConeGeometry(0.5, 1, 12);
const BUILDERS = {
  brute(g, m) { // schwerer Kämpfer mit Hörnern
    g.add(part(SPH, m, 0, 0.75, 0, 0.95, 0.9, 0.8), part(SPH, m, 0, 1.4, 0.2, 0.45, 0.4, 0.45));
    for (const s of [-1, 1]) {
      g.add(part(CYL, m, s * 0.6, 0.7, 0.1, 0.22, 0.8, 0.22), part(SPH, m, s * 0.6, 0.3, 0.15, 0.32, 0.3, 0.32));
      g.add(part(CONE, m, s * 0.22, 1.7, 0.2, 0.14, 0.5, 0.14), part(CYL, m, s * 0.28, 0.22, 0, 0.26, 0.45, 0.26));
    }
  },
  spider(g, m) { // flacher Körper, sechs Beine
    g.add(part(SPH, m, 0, 0.55, 0, 0.85, 0.5, 0.7), part(SPH, m, 0, 0.6, 0.5, 0.4, 0.35, 0.4));
    for (let i = 0; i < 6; i++) {
      const s = i % 2 ? 1 : -1, z = -0.25 + Math.floor(i / 2) * 0.3;
      const leg = part(CYL, m, s * 0.65, 0.32, z, 0.07, 0.8, 0.07);
      leg.rotation.z = s * 0.9;
      g.add(leg);
    }
    g.add(part(SPH, m, -0.12, 0.72, 0.74, 0.1, 0.1, 0.1), part(SPH, m, 0.12, 0.72, 0.74, 0.1, 0.1, 0.1));
  },
  tall(g, m) { // lang gezogene Kreatur mit großem Kopf und Stacheln
    g.add(part(CYL, m, 0, 0.7, 0, 0.4, 1.4, 0.4), part(SPH, m, 0, 1.55, 0.1, 0.7, 0.55, 0.6), part(SPH, m, 0, 0.2, 0, 0.7, 0.3, 0.7));
    for (let i = -2; i <= 2; i++) g.add(part(CONE, m, i * 0.18, 1.95, 0, 0.1, 0.4, 0.1));
    for (const s of [-1, 1]) g.add(part(CYL, m, s * 0.42, 0.95, 0.15, 0.1, 0.7, 0.1));
  },
  blob(g, m) { // Kugel mit Fühlern
    g.add(part(SPH, m, 0, 0.7, 0, 1.15, 1.0, 1.0));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2, t = part(CYL, m, Math.cos(a) * 0.5, 0.2, Math.sin(a) * 0.5, 0.1, 0.6, 0.1);
      t.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6);
      g.add(t);
    }
    g.add(part(SPH, m, -0.18, 0.95, 0.42, 0.18, 0.18, 0.18), part(SPH, m, 0.18, 0.95, 0.42, 0.18, 0.18, 0.18));
  },
};
const TEAM = [0x3ad0ff, 0xffb23c];
const fighters = [];
function spawn(kind, team, ang, rad) {
  const mat = holoMat(TEAM[team]), g = new THREE.Group();
  BUILDERS[kind](g, mat);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.03, 8, 40), mat);
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.04;
  g.add(ring);
  const home = new THREE.Vector3(Math.cos(ang) * rad, 0.02, Math.sin(ang) * rad);
  g.position.copy(home);
  scene.add(g);
  const f = { g, mat, kind, team, home, hp: 3, t0: Math.random() * 6, act: null };
  fighters.push(f);
  return f;
}
function populate() {
  for (const f of fighters) scene.remove(f.g);
  fighters.length = 0;
  const kinds = ["brute", "spider", "tall", "blob"];
  kinds.forEach((k, i) => {
    spawn(k, 0, Math.PI + (i - 1.5) * 0.52, 3.3 - (i % 2) * 1.2);
    spawn(kinds[(i + 2) % 4], 1, (i - 1.5) * 0.52, 3.3 - (i % 2) * 1.2);
  });
  for (const f of fighters) f.g.rotation.y = Math.atan2(-f.home.x, -f.home.z);
}
populate();

// ---------- Demo-Kampf ----------
let clock = 0, nextHit = 1.2, resetAt = null;
const alive = (t) => fighters.filter((f) => f.team === t && f.hp > 0);
function startHit() {
  const A = alive(0), B = alive(1);
  if (!A.length || !B.length) return;
  const atk = Math.random() < 0.5 ? A[(Math.random() * A.length) | 0] : B[(Math.random() * B.length) | 0];
  const foes = alive(1 - atk.team), tgt = foes[(Math.random() * foes.length) | 0];
  atk.act = { tgt, t: 0, hit: false };
}
function updateFighters(dt) {
  for (const f of fighters) {
    f.mat.uniforms.uTime.value = clock;
    f.mat.uniforms.uFlash.value = Math.max(0, f.mat.uniforms.uFlash.value - dt * 3);
    if (f.hp <= 0) { f.mat.uniforms.uAlpha.value = Math.max(0, f.mat.uniforms.uAlpha.value - dt * 1.4); f.g.position.y += dt * 0.6; continue; }
    const bob = Math.sin(clock * 1.8 + f.t0) * 0.04;
    if (f.act) {
      const a = f.act; a.t += dt;
      const k = Math.min(1, a.t / 0.9), out = Math.sin(k * Math.PI);
      const dir = a.tgt.home.clone().sub(f.home).multiplyScalar(0.62);
      f.g.position.copy(f.home).addScaledVector(dir, out * (k < 0.5 ? 1 : 0.9)).setY(0.02 + bob + out * 0.25);
      f.g.rotation.y = Math.atan2(a.tgt.home.x - f.home.x, a.tgt.home.z - f.home.z);
      if (!a.hit && k > 0.45) {
        a.hit = true; a.tgt.hp--; a.tgt.mat.uniforms.uFlash.value = 0.9;
        a.tgt.g.position.addScaledVector(a.tgt.home.clone().sub(f.home).normalize(), 0.25);
      }
      if (k >= 1) { f.act = null; f.g.rotation.y = Math.atan2(-f.home.x, -f.home.z); }
    } else {
      f.g.position.lerp(f.home, Math.min(1, dt * 6)).y = 0.02 + bob;
    }
  }
}
function status() {
  document.getElementById("st").textContent = `Blau ${alive(0).length} · Bernstein ${alive(1).length}`;
}

// ---------- Nachbearbeitung und Schleife ----------
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.5, 0.55, 0.32);
composer.addPass(bloom);
composer.addPass(new OutputPass());
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h); composer.setSize(w, h); bloom.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
addEventListener("resize", resize);
resize();
addEventListener("keydown", (e) => { if (e.code === "Space") { e.preventDefault(); populate(); resetAt = null; nextHit = clock + 1; } });

let last = performance.now();
renderer.setAnimationLoop(() => {
  const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000);
  last = now; clock += dt;
  if (clock > nextHit && !fighters.some((f) => f.act) && resetAt === null) { startHit(); nextHit = clock + 1.4; }
  if (resetAt === null && (!alive(0).length || !alive(1).length)) resetAt = clock + 3.5;
  if (resetAt !== null && clock > resetAt) { populate(); resetAt = null; nextHit = clock + 1; }
  updateFighters(dt); status();
  controls.update();
  composer.render();
});
window.holo = { camera, controls, fighters };
