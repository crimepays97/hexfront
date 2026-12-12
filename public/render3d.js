// Hexfront three.js renderer: a round hologram island above a holo table. The rectangular battlefield
// (W x H field units, exactly as before) sits on the island. Game logic stays in game.js; this file only
// draws the state it is handed and answers questions about the camera (picking, projection).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { CSS3DRenderer, CSS3DObject } from 'three/addons/renderers/CSS3DRenderer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { UNITS as U, statsOf, W, H, Q, ART_FA } from './sim.js';
import { buildWorker, WS, f2w, buildUnit, poseUnit, buildBases, holoize, HOLO, BASE_DEPTH } from './models3d.js';

// The island has the shape of the field: a rounded rectangle, field plus a margin. Change W / H in sim.js and the island follows.
const PAD = 90, OX = -BASE_DEPTH, OY = -PAD, GW = W + 2 * BASE_DEPTH, GH = H + 2 * PAD; // room for the building modules behind both bases // margin around the field (field units), ground texture size
const HX = (GW / 2) * 0.01, HZ = (GH / 2) * 0.01; // island half sizes in world units (WS = 0.01)
const RC = Math.min(HX, HZ) * 0.14; // corner radius
function outline(sx = 1, n = 12) { // closed outline of the island as [x, z] points, counter-clockwise from above
  const o = [], x = HX * sx, z = HZ * sx, c = RC * sx;
  for (const [cx, cz, a0] of [[x - c, z - c, 0], [-x + c, z - c, 0.5], [-x + c, -z + c, 1], [x - c, -z + c, 1.5]])
    for (let i = 0; i <= n; i++) { const a = (a0 + (i / n) * 0.5) * Math.PI; o.push([cx + Math.cos(a) * c, cz + Math.sin(a) * c]); }
  return o;
}
function loft(pts, levels, jitter = 0, seed = 7) { // open band around the outline; levels = [{ y, s }] (s scales the outline); jitter roughens all but the first level
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pos = [], idx = [], N = pts.length;
  levels.forEach((lv, j) => pts.forEach(([x, z]) => { const k = j && jitter ? 1 + (rnd() - 0.5) * jitter : 1; pos.push(x * lv.s * k, lv.y + (j && jitter ? (rnd() - 0.5) * 0.55 : 0), z * lv.s * k); }));
  for (let j = 0; j < levels.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N, c = a + N, d = b + N; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const USC = 1; // scale of the unit bodies against the field (1 = real size; the field itself grew 1.5x in the rules, W and H in sim.js)
const ZMIN = 1, ZMAX = 3, FOV = 28, SEATYAW = 0, TILT = 0.55; // CT: height of the table top / console top // K: size of island and table relative to the tablet // no zoom: the player sits at one fixed place
// Fixed room: the table, the tablets and the camera never depend on the field. Only the hologram follows W / H and is scaled to fit the footprint.
const FX = 9.3, FZ = 5.5; // half sizes of the hologram footprint on the table (world units)
const K = Math.min(FX / HX, FZ / HZ), CT = -1.2; // hologram scale; height of the tablet bases (the hologram floats at the height of the tablets)
const TSC = 0.9, PZ = 9.6; // fixed scale of the tablet units, z of the near and far tablet
const CZ = PZ + 8.0; // z of the two seats
const HL = H / 2 / Q, BACK = (BASE_DEPTH - 30) / Q; // BACK: back line of a base


// ---------- ground texture: smooth plain light-grey floor ----------
function mkbg() {
  const B = document.createElement('canvas');
  B.width = GW; B.height = GH;
  const c = B.getContext('2d');
  c.fillStyle = '#d4d8dc'; c.fillRect(0, 0, GW, GH);
  c.strokeStyle = 'rgba(30,110,150,0.16)'; c.lineWidth = 2; c.beginPath(); // fine hologram grid, one cell per 100 field units
  for (let x = 0; x <= W; x += 100) { c.moveTo(x - OX, 0); c.lineTo(x - OX, GH); }
  for (let y = 0; y <= H; y += 100) { c.moveTo(0, y - OY); c.lineTo(GW, y - OY); }
  c.stroke();
  return { canvas: B };
}

function mkzone(col, x0, x1) {
  const z = document.createElement('canvas');
  z.width = W; z.height = H;
  const q = z.getContext('2d');
  q.fillStyle = col; q.fillRect(0, 0, W, H);
  q.globalCompositeOperation = 'destination-in';
  let g = q.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.25, '#000'); g.addColorStop(0.75, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
  q.fillStyle = g; q.fillRect(0, 0, W, H);
  g = q.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.3, '#000'); g.addColorStop(0.7, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
  q.fillStyle = g; q.fillRect(0, 0, W, H);
  return z;
}

// Draws the ground of the island: desert, zone tints, border, base pads. Own half is blue, enemy half red.
function paintGround(ctx, bg, ME) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(bg, 0, 0);
  ctx.translate(-OX, -OY);
  const blue = 'rgba(70,120,210,.16)', red = 'rgba(210,70,50,.16)';
  ctx.drawImage(mkzone(ME === 0 ? blue : red, 0, W / 2 + 10), 0, 0);
  ctx.drawImage(mkzone(ME === 0 ? red : blue, W / 2 - 10, W), 0, 0);
  ctx.fillStyle = 'rgba(20,50,75,.30)'; ctx.beginPath(); ctx.rect(-1600, -1600, W + 3200, H + 3200); ctx.rect(0, 0, W, H); ctx.fill('evenodd');
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(30,20,8,.10)'; ctx.lineWidth = 14; ctx.strokeRect(-4, -4, W + 8, H + 8);
  ctx.strokeStyle = 'rgba(30,20,8,.18)'; ctx.lineWidth = 6; ctx.strokeRect(-1, -1, W + 2, H + 2);
  ctx.strokeStyle = 'rgba(238,218,168,.42)'; ctx.lineWidth = 1.6; ctx.strokeRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(90,225,255,.55)'; ctx.lineWidth = 3; // centre line between the two halves
  ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke();
  ctx.strokeStyle = 'rgba(110,235,255,.85)'; ctx.lineWidth = 3; ctx.strokeRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(110,235,255,.25)'; ctx.lineWidth = 12; ctx.strokeRect(0, 0, W, H);
  for (const tm of [0, 1]) { // ground pads of the bases (groundBase)
    const ang = tm ? Math.PI : 0, ca = Math.cos(ang), sa = Math.sin(ang), ox = tm ? W : 0, oy = H / 2;
    const w = (lx, ly) => [ox + (lx * ca - ly * sa) * Q, oy + (lx * sa + ly * ca) * Q];
    const path = (pts) => { ctx.beginPath(); pts.forEach((p, i) => { const q = w(p[0], p[1]); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); ctx.closePath(); };
    const ln = (a, b) => { const p = w(a[0], a[1]), q = w(b[0], b[1]); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); };
    ctx.fillStyle = 'rgba(60,150,190,.22)'; path([[22, -HL], [22, HL], [-BACK, HL], [-BACK, -HL]]); ctx.fill();
    ctx.fillStyle = 'rgba(60,150,190,.16)'; path([[22, -14], [130, -14], [130, 14], [22, 14]]); ctx.fill();
    const pad = [[-47, 212], [-47, 258], [-93, 258], [-93, 212]];
    ctx.fillStyle = '#9fb2be'; path(pad); ctx.fill(); ctx.strokeStyle = '#3fb8e0'; ctx.lineWidth = 1.5; path(pad); ctx.stroke();
    ctx.strokeStyle = '#2a8fb8'; ctx.lineWidth = 2.2; ln([-60, 227], [-80, 227]); ln([-60, 243], [-80, 243]); ln([-70, 227], [-70, 243]);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

// ---------- small helpers ----------
const softTex = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();
const hardTex = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();
const rgb = (s) => new THREE.Color('rgb(' + s + ')');
const FLAT = new THREE.CircleGeometry(1, 40);
const BOX = new THREE.BoxGeometry(1, 1, 1);

const VERT = 'varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }';
const FRAG = 'uniform float uTime; uniform vec3 uColor; uniform float uAlpha; varying vec3 vN; varying vec3 vV; varying float vY; void main(){ float fres = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0); float scan = 0.62 + 0.38 * sin(vY * 9.0 - uTime * 3.0); float a = (0.12 + fres * 0.7) * scan * uAlpha; gl_FragColor = vec4(uColor * (0.5 + fres), a); }';
const holoMat = (color, alpha) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(color) }, uAlpha: { value: alpha } } });

// ---------- space around the platform: stars, a moon and the Earth far away ----------
function seeded(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function moonTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'), rnd = seeded(11);
  x.fillStyle = '#8c8e93'; x.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 26; i++) { x.fillStyle = 'rgba(70,72,80,' + (0.1 + rnd() * 0.16) + ')'; x.beginPath(); x.arc(rnd() * 512, 30 + rnd() * 196, 14 + rnd() * 42, 0, 7); x.fill(); } // dark maria
  for (let i = 0; i < 260; i++) { const px = rnd() * 512, py = rnd() * 256, rad = 1.5 + Math.pow(rnd(), 2.4) * 15;
    x.fillStyle = 'rgba(55,57,64,0.45)'; x.beginPath(); x.arc(px, py, rad, 0, 7); x.fill();
    x.strokeStyle = 'rgba(190,192,198,0.5)'; x.lineWidth = 1; x.beginPath(); x.arc(px - rad * 0.12, py - rad * 0.12, rad, 0, 7); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function earthTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'), rnd = seeded(5);
  x.fillStyle = '#1d4f8f'; x.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 16; i++) { const cx = rnd() * 512, cy = 40 + rnd() * 176, n = 7 + (rnd() * 6 | 0); x.fillStyle = rnd() < 0.3 ? '#7d6c42' : '#2c5f33'; x.beginPath();
    for (let k = 0; k < n; k++) { const a = (k / n) * 6.283, rad = 14 + rnd() * 34; k ? x.lineTo(cx + Math.cos(a) * rad * 1.6, cy + Math.sin(a) * rad) : x.moveTo(cx + Math.cos(a) * rad * 1.6, cy + Math.sin(a) * rad); } x.closePath(); x.fill(); }
  x.fillStyle = '#e8f0f6'; x.fillRect(0, 0, 512, 12); x.fillRect(0, 244, 512, 12);
  for (let i = 0; i < 70; i++) { x.fillStyle = 'rgba(255,255,255,' + (0.1 + rnd() * 0.22) + ')'; x.beginPath(); x.ellipse(rnd() * 512, 20 + rnd() * 216, 18 + rnd() * 46, 3 + rnd() * 7, rnd() * 0.5 - 0.25, 0, 7); x.fill(); } // clouds
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function softDot() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,0.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
function addSpace(scene) {
  const dot = softDot(), R = 700, rnd = seeded(2026);
  const layer = (n, size, bright, pick, tintFn) => { // a cloud of points on a huge sphere
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const [px, py, pz] = pick(); pos.set([px * R, py * R, pz * R], i * 3); const b = bright(), t = tintFn(); col.set([b * t[0], b * t[1], b * t[2]], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ size, map: dot, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
    p.renderOrder = -10; scene.add(p);
  };
  const any = () => { const u = rnd() * 2 - 1, a = rnd() * 6.283, s = Math.sqrt(1 - u * u); return [Math.cos(a) * s, u, Math.sin(a) * s]; };
  const band = () => { const a = rnd() * 6.283, off = (rnd() + rnd() + rnd() - 1.5) * 0.22, y = off, s = Math.sqrt(1 - y * y); return [Math.cos(a) * s * 0.94 + y * 0.34, y * 0.94 - Math.cos(a) * s * 0.34 * 0.3, Math.sin(a) * s]; }; // a faint milky band
  const tints = [[1, 1, 1], [0.8, 0.9, 1], [1, 0.93, 0.78]], tint = () => tints[rnd() < 0.6 ? 0 : rnd() < 0.6 ? 1 : 2];
  layer(6500, 1.6, () => 0.12 + Math.pow(rnd(), 3) * 0.5, any, tint); // many small stars
  layer(3200, 1.3, () => 0.05 + rnd() * 0.1, band, () => [0.7, 0.85, 1]); // dim band of dust
  layer(420, 9, () => 0.07 + rnd() * 0.12, any, tint); // soft glow around the brighter ones
  layer(420, 2.6, () => 0.5 + rnd() * 0.35, any, tint);
  const L = new THREE.Vector3(0.7, 0.35, 0.6).normalize();
  const planet = (tex, rad, dist, az, el, fade, atm) => { // far away and faded
    const grp = new THREE.Group(), d = new THREE.Vector3(Math.cos(el) * Math.sin(az), Math.sin(el), -Math.cos(el) * Math.cos(az)).multiplyScalar(dist);
    const mat = new THREE.ShaderMaterial({ uniforms: { map: { value: tex }, L: { value: L }, fade: { value: fade } }, fog: false,
      vertexShader: 'varying vec2 vUv; varying vec3 vN; void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform sampler2D map; uniform vec3 L; uniform float fade; varying vec2 vUv; varying vec3 vN; void main(){ float d = clamp(dot(normalize(vN), L), 0.0, 1.0); vec3 c = texture2D(map, vUv).rgb * (0.04 + 0.96 * smoothstep(0.0, 0.6, d)) * fade; gl_FragColor = vec4(c, 1.0); }' });
    grp.add(new THREE.Mesh(new THREE.SphereGeometry(rad, 64, 40), mat));
    if (atm) { const am = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide, fog: false, uniforms: { L: { value: L }, fade: { value: fade } },
      vertexShader: 'varying vec3 vN; void main(){ vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 L; uniform float fade; varying vec3 vN; void main(){ float k = (0.2 + 0.8 * clamp(dot(vN, L) + 0.4, 0.0, 1.0)) * 0.22 * fade; gl_FragColor = vec4(0.25 * k, 0.55 * k, 1.0 * k, k); }' });
      grp.add(new THREE.Mesh(new THREE.SphereGeometry(rad * 1.05, 48, 32), am)); }
    grp.position.copy(d); grp.renderOrder = -9; scene.add(grp); return grp;
  };
  planet(earthTexture(), 15, 950, 0.3, -0.385, 0.3, true); // the Earth, tiny and pale, front right
  planet(moonTexture(), 2.4, 700, 0.235, -0.37, 0.38, false); // the moon in front of it, even smaller
}

export function createRenderer(cv) {
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); }); // let the browser restore the context instead of leaving a dead canvas
  cv.addEventListener('webglcontextrestored', () => location.reload());
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x010204);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x010204, 70, 150);
  addSpace(scene);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 1500);
  const holo = []; // holo materials that need the clock
  const HG = new THREE.Group(); // everything that belongs to the hologram turns as one; table, room and light stay fixed
  scene.add(HG);
  const ZG = new THREE.Group(); // field content (ground, bases, units): zooms and shifts INSIDE the round island, clipped to it
  HG.add(ZG);
  renderer.localClippingEnabled = true;
  const CLIP = [];
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; CLIP.push(new THREE.Plane(new THREE.Vector3(-Math.cos(a), 0, -Math.sin(a)), 0)); }

  // light: warm sun with shadows, cool sky
  scene.add(new THREE.HemisphereLight(0xcfe6ff, 0x6b5a3c, 1.55));
  const sun = new THREE.DirectionalLight(0xfff0d6, 2.5);
  sun.position.set(-9, 16, -7); // shadows fall to the lower right, like the old blobs
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  const sc = sun.shadow.camera, ext = Math.hypot(HX, HZ) * 1.05;
  sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 60;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  scene.add(sun); scene.add(sun.target);

  // ----- island and table -----
  const Rw = Math.max(HX, HZ);
  const bgInfo = mkbg();
  const gcv = document.createElement('canvas');
  gcv.width = GW; gcv.height = GH;
  const gctx = gcv.getContext('2d');
  const gtex = new THREE.CanvasTexture(gcv);
  gtex.colorSpace = THREE.SRGBColorSpace; gtex.anisotropy = 8;
  const shape = new THREE.Shape(outline(1, 14).map(([x, z]) => new THREE.Vector2(x, z))), gg = new THREE.ShapeGeometry(shape), gu = gg.attributes.uv, gp = gg.attributes.position;
  for (let i = 0; i < gu.count; i++) gu.setXY(i, (gp.getX(i) + HX) / (2 * HX), (gp.getY(i) + HZ) / (2 * HZ));
  const ground = new THREE.Mesh(gg, holoize(new THREE.MeshLambertMaterial({ map: gtex }), 0.1, 0.35));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  ZG.add(ground);
  // hologram edge: hairlines and corner brackets instead of a glowing ring (colours stay below the bloom threshold)
  const lineC = new THREE.Color(0.2, 0.62, 0.8), brC = new THREE.Color(0.35, 0.82, 0.95);
  const rim = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(outline(1, 10).map(([x, z]) => new THREE.Vector3(x, 0, z)), true), 400, 0.016, 6, true), new THREE.MeshBasicMaterial({ color: lineC }));
  rim.position.y = 0.01;
  HG.add(rim);
  const skirt = new THREE.Mesh(loft(outline(1, 10), [{ y: -0.3, s: 1 }, { y: 0.3, s: 1 }]), holoMat(0x35c9ff, 0.1)); skirt.material.side = THREE.DoubleSide;
  skirt.position.y = 0.3; holo.push(skirt.material);
  HG.add(skirt);
  { // glow below the island: the field's outline narrows towards the module in the middle and fades out; it is part of HG, so it turns with the hologram
    const DG = (-(CT - 4.4 + 0.75)) / K, N = 6; // depth down to the emitter in hologram units
    for (let i = 0; i < N; i++) {
      const a = i / N, b = (i + 1) / N, sc = (u) => 1 - 0.88 * u, yy = (u) => -0.3 - (DG - 0.3) * u;
      const m = new THREE.Mesh(loft(outline(1, 10), [{ y: yy(a), s: sc(a) }, { y: yy(b), s: sc(b) }]), holoMat(0x35c9ff, 0.5 * Math.pow(1 - a, 1.4) + 0.05));
      holo.push(m.material); HG.add(m);
    }
    const em = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(outline(0.12, 10).map(([x, z]) => new THREE.Vector2(x, z)))), holoMat(0x7fe3ff, 0.3));
    em.rotation.x = -Math.PI / 2; em.position.y = -DG; holo.push(em.material); HG.add(em);
  }
  { // no table: a hologram module low in the middle, three arms carry the tablets, the hologram floats above at tablet height
    const T = new THREE.Group(); scene.add(T);
    const metalM = new THREE.MeshStandardMaterial({ color: 0x1b252d, metalness: 0.65, roughness: 0.42 }), darkM = new THREE.MeshStandardMaterial({ color: 0x0f161c, metalness: 0.6, roughness: 0.5 });
    const edgeC = new THREE.LineBasicMaterial({ color: new THREE.Color(0.16, 0.5, 0.66) });
    const FL = CT - 6.6, HY = CT - 4.4, HT = 1.5; // floor, height of the module head, its thickness
    const cyl = (r0, r1, h, y, m, seg = 8) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); o.rotation.y = Math.PI / 8; o.position.y = y; T.add(o); return o; };
    cyl(3.4, 3.8, 0.4, FL + 0.2, darkM); // foot
    cyl(0.9, 1.3, HY - HT / 2 - FL - 0.4, (HY - HT / 2 + FL + 0.4) / 2, darkM); // column
    const head = cyl(4.2, 3.7, HT, HY, metalM); // module head
    const hl = new THREE.LineSegments(new THREE.EdgesGeometry(head.geometry), edgeC); hl.rotation.y = head.rotation.y; hl.position.copy(head.position); T.add(hl);
    const topY = HY + HT / 2; // emitter on top: ring and a dark glass disc
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.04, 6, 64), new THREE.MeshBasicMaterial({ color: lineC })); ring.rotation.x = Math.PI / 2; ring.position.y = topY + 0.02; T.add(ring);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(2.55, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.01, 0.06, 0.09) })); disc.rotation.x = -Math.PI / 2; disc.position.y = topY + 0.015; T.add(disc);
    const arm = (a, b, w = 1.5, h = 0.7) => { // a bar from a to b
      const d = new THREE.Vector3().subVectors(b, a), o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d.length()), metalM);
      o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.clone().normalize()); T.add(o);
      const l = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry), edgeC); l.position.copy(o.position); l.quaternion.copy(o.quaternion); T.add(l);
    };
    const under = CT - 0.6;
    arm(new THREE.Vector3(0, HY, 3.2), new THREE.Vector3(0, under, PZ + 1.8)); // arm to my tablet
    arm(new THREE.Vector3(0, HY, -3.2), new THREE.Vector3(0, under, -(PZ + 1.8))); // arm to the opponent's tablet
    { // round landing platform floating in space (Republic landing-pad look): cream duracrete panels, blue ring, orange accents; wide enough to stand beside the controls
      const PR = 23, tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
      const groundTex = tex(1024, 1024, (x, w, h) => {
        const cx = w / 2, cy = h / 2, ur = w / 2, rnd = seeded(41), ring = (r0, r1, col) => { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, ur * r1, 0, 7); x.arc(cx, cy, ur * r0, 0, 7, true); x.fill(); };
        x.fillStyle = '#b4ae9c'; x.fillRect(0, 0, w, h);
        ring(0, 0.50, '#aaa592'); ring(0.50, 0.58, '#7c8794'); // inner plates, a grey band
        ring(0.58, 0.64, '#c4bea9'); ring(0.64, 0.80, '#b4ae9c'); // cream rings
        ring(0.80, 0.805, '#e0792f'); ring(0.805, 0.93, '#34496a'); ring(0.93, 0.935, '#e0792f'); // orange lines around a Republic-blue ring
        ring(0.935, 1.0, '#c9c3ae');
        x.strokeStyle = 'rgba(60,62,60,0.55)'; x.lineWidth = 2.5; // panel seams
        for (let k = 0; k < 16; k++) { const an = (k / 16) * 6.283; x.beginPath(); x.moveTo(cx + Math.cos(an) * ur * 0.58, cy + Math.sin(an) * ur * 0.58); x.lineTo(cx + Math.cos(an) * ur * 0.80, cy + Math.sin(an) * ur * 0.80); x.stroke(); }
        for (let k = 0; k < 8; k++) { const an = (k / 8) * 6.283; x.beginPath(); x.moveTo(cx + Math.cos(an) * ur * 0.2, cy + Math.sin(an) * ur * 0.2); x.lineTo(cx + Math.cos(an) * ur * 0.58, cy + Math.sin(an) * ur * 0.58); x.stroke(); }
        for (const rad of [0.2, 0.58]) { x.beginPath(); x.arc(cx, cy, ur * rad, 0, 7); x.stroke(); }
        x.fillStyle = 'rgba(235,240,245,0.9)'; // white chevrons on the blue ring
        for (let k = 0; k < 24; k++) { const an = (k / 24) * 6.283, rr = ur * 0.868; x.save(); x.translate(cx + Math.cos(an) * rr, cy + Math.sin(an) * rr); x.rotate(an); x.beginPath(); x.moveTo(-9, -14); x.lineTo(9, 0); x.lineTo(-9, 14); x.lineTo(-3, 0); x.closePath(); x.fill(); x.restore(); }
        for (let i = 0; i < 2600; i++) { x.fillStyle = 'rgba(70,64,50,' + (0.03 + rnd() * 0.05) + ')'; x.fillRect(rnd() * w, rnd() * h, 3 + rnd() * 9, 2 + rnd() * 5); } // a little wear
      });
      const sideTex = tex(1024, 96, (x, w, h) => { x.fillStyle = '#c9c3ae'; x.fillRect(0, 0, w, h); x.fillStyle = '#34496a'; x.fillRect(0, 30, w, 34); x.fillStyle = '#e0792f'; x.fillRect(0, 26, w, 4); x.fillRect(0, 64, w, 4); x.fillStyle = '#767a80'; x.fillRect(0, 78, w, 18); x.fillStyle = 'rgba(40,40,40,0.5)'; for (let k = 0; k < 32; k++) x.fillRect(k * 32, 0, 3, h); });
      const topM = new THREE.MeshStandardMaterial({ map: groundTex, color: 0x6c6c72, metalness: 0.05, roughness: 0.9 }), sideM = new THREE.MeshStandardMaterial({ map: sideTex, color: 0x6c6c72, metalness: 0.1, roughness: 0.8 }); // darkened to sit in the night setting
      const hullM = new THREE.MeshStandardMaterial({ color: 0x252d38, metalness: 0.5, roughness: 0.6 }), bluGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 0.7, 0.95) }), orGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 0.5, 0.2) });
      const slab = new THREE.Mesh(new THREE.CylinderGeometry(PR, PR, 1.5, 96), [sideM, topM, hullM]); slab.position.y = FL - 0.75; T.add(slab);
      let yy = FL - 1.5; // stepped hull with thrusters beneath
      for (const [r0, r1, hh] of [[PR * 0.92, PR * 0.7, 1.2], [PR * 0.7, PR * 0.5, 1.4], [PR * 0.5, PR * 0.3, 1.6]]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, hh, 64), hullM); st.position.y = yy - hh / 2; T.add(st); const gl = new THREE.Mesh(new THREE.TorusGeometry(r0, 0.07, 6, 120), bluGlow); gl.rotation.x = Math.PI / 2; gl.position.y = yy - 0.06; T.add(gl); yy -= hh; }
      for (let k = 0; k < 4; k++) { const an = (k / 4) * 6.283 + 0.785, nz = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 1.6, 20), hullM); nz.position.set(Math.cos(an) * PR * 0.62, FL - 1.5 - 0.2 - 0.8, Math.sin(an) * PR * 0.62); T.add(nz);
        const fl = new THREE.Mesh(new THREE.CircleGeometry(0.95, 24), bluGlow); fl.rotation.x = Math.PI / 2; fl.position.set(nz.position.x, nz.position.y - 0.81, nz.position.z); T.add(fl); }
      for (let k = 0; k < 8; k++) { const an = (k / 8) * 6.283 + 0.39, py = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 1.0), sideM); py.position.set(Math.cos(an) * (PR - 0.2), FL + 0.45, Math.sin(an) * (PR - 0.2)); py.rotation.y = -an; T.add(py);
        const lt = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.4), orGlow); lt.position.set(Math.cos(an) * (PR - 0.2), FL + 0.93, Math.sin(an) * (PR - 0.2)); lt.rotation.y = -an; T.add(lt); } // eight pylons with orange lights on the rim
    }
  }

  // ----- the two bases and ruins -----
  let basesG = null, baseSpins = [];
  let seat = 0;
  let factories = [0, 0];
  let ecos = [false, false];
  function setBuildings(levels, eco) {
    if (levels.join() === factories.join() && eco.join() === ecos.join()) return;
    factories = [...levels];
    ecos = [...eco];
    setSeat(seat);
  }
  function setSeat(me) {
    seat = me;
    if (basesG) ZG.remove(basesG);
    const b = buildBases(me, factories, ecos);
    basesG = b.root; baseSpins = b.spins;
    ZG.add(basesG);
    paintGround(gctx, bgInfo.canvas, me);
    gtex.needsUpdate = true;
  }
  setSeat(0);

  // ----- dynamic content -----
  const dyn = new THREE.Group();
  ZG.add(dyn);
  const unitMap = new Map();
  // workers of both teams: they stand in three lines behind the factory and hack at rocks
  const crews = [new THREE.Group(), new THREE.Group()];
  dyn.add(...crews);
  function syncWorkers(team, n, t) {
    const list = crews[team].children;
    while (list.length > n) crews[team].remove(list[list.length - 1]);
    while (list.length < n) crews[team].add(buildWorker());
    list.forEach((w, i) => {
      const dist = 404 + (i % 3) * 34, off = 100 + Math.floor(i / 3) * 32; // behind the factory
      w.scale.setScalar(USC * 2.6);
      w.position.copy(f2w(team ? W + dist : -dist, H / 2 + (team ? -off : off)));
      w.rotation.y = team ? 0 : -Math.PI; // facing away from the field
      w.userData.arm.rotation.z = 0.35 + 0.95 * Math.abs(Math.sin(t / 260 + i * 1.7));
    });
  }
  let ghostE = null, ghostKey = '';
  const ringCache = new Map();
  const mkRing = (col) => {
    const m = new THREE.LineLoop(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: col, dashSize: 8 * WS, gapSize: 6 * WS, transparent: true, opacity: 0.9 }));
    m.visible = false; m.renderOrder = 5;
    dyn.add(m);
    return m;
  };
  const ringInfo = mkRing(0xffffff), ringGhost = mkRing(0xfff0b4);
  const setRing = (m, x, y, r) => {
    let g = ringCache.get(r);
    if (!g) { const pts = []; for (let i = 0; i < 72; i++) { const a = (i * Math.PI) / 36; pts.push(new THREE.Vector3(Math.cos(a) * r * WS, 0, Math.sin(a) * r * WS)); } g = new THREE.BufferGeometry().setFromPoints(pts); const l = new THREE.Line(g); l.computeLineDistances(); g.setAttribute('lineDistance', l.geometry.getAttribute('lineDistance')); ringCache.set(r, g); }
    m.geometry = g; m.position.copy(f2w(x, y, 3)); m.visible = true;
  };

  // decals: craters, wrecks, blood pools
  const decals = new Map();
  const flatMat = (col, op) => new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mCr1 = flatMat(0x1e1208, 0.45), mCr2 = flatMat(0x0c0804, 0.5), mWr = flatMat(0x140f0a, 0.45);
  function flatDisc(m, x, y, r, lift) { const o = new THREE.Mesh(FLAT, m); o.rotation.x = -Math.PI / 2; o.scale.setScalar(r * WS); o.position.copy(f2w(x, y, lift)); return o; }
  function syncDecals(CR, WR) {
    const live = new Set([...CR, ...WR]);
    for (const [o, g] of decals) if (!live.has(o) && !o.cp) { dyn.remove(g); decals.delete(o); }
    for (const c of CR) if (!decals.has(c)) { const g = new THREE.Group(); g.add(flatDisc(mCr1, c.x, c.y, c.r, 0.15), flatDisc(mCr2, c.x, c.y, c.r * 0.55, 0.2)); dyn.add(g); decals.set(c, g); }
    for (const w of WR) if (!decals.has(w)) { const g = new THREE.Group(); g.add(flatDisc(mWr, w.x, w.y, 8, 0.18)); dyn.add(g); decals.set(w, g); }
  }

  // corpses: a soldier falls over, a blood pool grows
  const corpses = new Map();
  const mBlood1 = flatMat(0x5f0a0c, 0.82), mBlood2 = flatMat(0x3c0508, 0.75), mDrop = flatMat(0x6e0c0e, 0.8);
  function syncCorpses(CP, ME, now) {
    const live = new Set(CP);
    for (const [c, e] of corpses) if (!live.has(c)) { dyn.remove(e.g); corpses.delete(c); }
    for (const c of CP) {
      let e = corpses.get(c);
      if (!e) {
        const g = new THREE.Group(), pivot = new THREE.Group(), body = buildUnit('sol', c.team !== ME, false, true);
        pivot.add(body.group); g.add(pivot);
        const shape = new THREE.Shape(), br = c.br;
        for (let i = 0; i < 12; i++) { const an = (i * Math.PI) / 6; const p = [Math.cos(an) * br[i], Math.sin(an) * br[i]]; i ? shape.lineTo(p[0], p[1]) : shape.moveTo(p[0], p[1]); }
        const pool = new THREE.Mesh(new THREE.ShapeGeometry(shape), mBlood1);
        pool.rotation.x = -Math.PI / 2; pool.position.copy(f2w(c.x + Math.cos(c.fd) * 11, c.y + Math.sin(c.fd) * 11, 0.1)); pool.position.sub(f2w(c.x, c.y, 0));
        const pool2 = new THREE.Mesh(pool.geometry, mBlood2); pool2.rotation.x = -Math.PI / 2; pool2.scale.setScalar(0.55); pool2.position.copy(pool.position); pool2.position.y += 0.002;
        g.add(pool, pool2);
        g.position.copy(f2w(c.x, c.y, 0));
        dyn.add(g);
        e = { g, pivot, pool, pool2 };
        corpses.set(c, e);
      }
      const a = (now - c.t0) / 1000, k = Math.min(1, a / 0.55), th = (k * k * Math.PI) / 2, gr = Math.min(1, Math.max(0, (a - 0.35) / 2.2));
      const dir = new THREE.Vector3(Math.cos(c.fd), 0, Math.sin(c.fd)), axis = new THREE.Vector3(0, 1, 0).cross(dir).normalize();
      e.pivot.quaternion.setFromAxisAngle(axis, th * 0.97);
      const R = c.R * Math.pow(gr, 0.6) * WS;
      e.pool.visible = e.pool2.visible = gr > 0; e.pool.scale.setScalar(Math.max(R, 1e-4)); e.pool2.scale.setScalar(Math.max(R * 0.55, 1e-4));
    }
  }

  // ----- effects: tracers, flashes, particles, mortar shells -----
  const BEAMS = 500;
  const mkBeam = (mat) => { const m = new THREE.InstancedMesh(BOX, mat, BEAMS); m.count = 0; m.frustumCulled = false; dyn.add(m); return m; };
  const glowBeams = mkBeam(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
  const coreBeams = mkBeam(new THREE.MeshBasicMaterial({ color: 0xfff2c0 }));
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Color(), X = new THREE.Vector3(1, 0, 0);
  function beam(mesh, a, b, thick, col) {
    if (mesh.count >= BEAMS) return;
    _b.subVectors(b, a); const len = _b.length() || 1e-4; _b.divideScalar(len);
    _q.setFromUnitVectors(X, _b); _s.set(len, thick, thick);
    _a.addVectors(a, b).multiplyScalar(0.5);
    _m.compose(_a, _q, _s);
    mesh.setMatrixAt(mesh.count, _m);
    if (col) mesh.setColorAt(mesh.count, col);
    mesh.count++;
  }
  const NP = 420;
  const parts = [];
  for (let i = 0; i < NP; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, transparent: true, depthWrite: false })); s.visible = false; dyn.add(s); parts.push(s); }
  const fxMeshes = new Map(); // S.fx entries that draw something flat or glowing
  const gradTex = (stops) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach(([o, col]) => r.addColorStop(o, col)); g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const blastTex = gradTex([[0, 'rgba(255,200,90,1)'], [1, 'rgba(255,90,20,0)']]);
  const ringMat = () => new THREE.MeshBasicMaterial({ color: 0xffebbe, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const shells = new Map();
  const SHELL_N = 18;
  const shellBody = new THREE.SphereGeometry(1, 10, 8);

  function wpShell(s, k) {
    const FA = ART_FA, HZ = 1800, dX = s.x1 - s.x0, dY = s.y1 - s.y0;
    k = Math.max(0, Math.min(1, k));
    if (k < FA) { const q = k / FA, dl = Math.hypot(dX, dY) || 1, hd = (HZ / Math.tan((78 * Math.PI) / 180)) * q; return [s.x0 + (dX / dl) * hd, s.y0 + (dY / dl) * hd, (s.z0 || 6) + HZ * q]; }
    const q = (k - FA) / (1 - FA);
    return [s.x1 - dX * 0.1 * (1 - q), s.y1 - dY * 0.1 * (1 - q), HZ * (1 - q * q)];
  }
  const shellPos = (s, k) => { const w = wpShell(s, k); return f2w(w[0], w[1], w[2]); };

  function syncShells(list, bat) {
    const live = new Set(bat ? list : []);
    for (const [s, e] of shells) if (!live.has(s)) { dyn.remove(e.g); shells.delete(s); }
    for (const s of live) {
      let e = shells.get(s);
      if (!e) {
        const g = new THREE.Group();
        const body = new THREE.Mesh(shellBody, new THREE.MeshBasicMaterial({ color: 0x2b2822 }));
        const nose = new THREE.Mesh(shellBody, new THREE.MeshBasicMaterial({ color: 0x8d8166 }));
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color: 0xffbe5a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
        const trail = Array.from({ length: SHELL_N }, () => { const t = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color: rgb('205,198,182'), transparent: true, depthWrite: false })); g.add(t); return t; });
        const mk = (r, op, dashed) => { const pts = []; for (let i = 0; i < 48; i++) { const a = (i * Math.PI) / 24; pts.push(new THREE.Vector3(Math.cos(a) * r * WS, 0, Math.sin(a) * r * WS)); } const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), dashed ? new THREE.LineDashedMaterial({ color: 0xff8240, transparent: true, opacity: op, dashSize: 6 * WS, gapSize: 6 * WS }) : new THREE.LineBasicMaterial({ color: 0xff8240, transparent: true, opacity: op })); if (dashed) l.computeLineDistances(); l.position.copy(f2w(s.x1, s.y1, 1)); return l; };
        const r1 = mk(U.mor.sp, 0.35, false), r2 = mk(U.mor.spl, 0.18, true);
        const shadow = new THREE.Mesh(FLAT, new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.visible = false;
        g.add(body, nose, glow, r1, r2, shadow);
        dyn.add(g);
        e = { g, body, nose, glow, trail, shadow };
        shells.set(s, e);
      }
      const f = Math.min(1, s.t / s.T), FA = ART_FA;
      const h = shellPos(s, f), hb = shellPos(s, f - 0.006), dir = h.clone().sub(hb);
      if (dir.lengthSq() < 1e-12) dir.set(1, 0, 0);
      dir.normalize();
      e.body.position.copy(h); e.body.scale.set(7 * 1.6 * WS, 3.2 * 1.6 * WS, 3.2 * 1.6 * WS); e.body.quaternion.setFromUnitVectors(X, dir);
      e.nose.position.copy(h).addScaledVector(dir, 3.5 * 1.6 * WS); e.nose.scale.set(3 * 1.6 * WS, 2.2 * 1.6 * WS, 2.2 * 1.6 * WS); e.nose.quaternion.copy(e.body.quaternion);
      e.glow.position.copy(hb); e.glow.scale.setScalar(2 * 16 * WS);
      if (f >= FA) { const w0 = wpShell(s, f), lo = 1 - w0[2] / 1800; e.shadow.visible = true; e.shadow.position.copy(f2w(w0[0], w0[1], 0.3)); e.shadow.scale.set((2 + 6 * lo * lo) * 1.8 * WS, (2 + 6 * lo * lo) * 1.8 * WS, 1); e.shadow.material.opacity = 0.05 + 0.5 * lo * lo; }
      else e.shadow.visible = false;
      for (let i = 0; i < SHELL_N; i++) {
        const t = e.trail[i], kk = Math.max(0, f - (i + 1) * 0.011);
        if ((kk < FA) !== (f < FA)) { t.visible = false; continue; }
        const q = 1 - (i + 1) / SHELL_N;
        t.visible = true; t.position.copy(shellPos(s, kk)); t.scale.setScalar((1.5 + 4 * (1 - q)) * 2 * 1.4 * WS); t.material.opacity = 0.5 * q;
      }
    }
  }

  function syncFx(S, ME, PT, CR, WR, dt) {
    const live = new Set(S.fx);
    for (const [f, e] of fxMeshes) if (!live.has(f)) { dyn.remove(e.g); fxMeshes.delete(f); }
    for (const f of S.fx) {
      if (f.sp) {
        if (!f.p) {
          f.p = 1;
          const hv = f.sp >= U.mor.sp;
          for (let i = 0; i < (hv ? 18 : 8); i++) PT.push({ x: f.x, y: f.y, vx: (Math.random() - 0.5) * (hv ? 190 : 100), vy: (Math.random() - 0.5) * (hv ? 190 : 100), l: 0.9, m: 0.9, s: hv ? 9 : 6, k: 1 });
          for (let i = 0; i < (hv ? 10 : 4); i++) PT.push({ x: f.x + (Math.random() - 0.5) * (hv ? 30 : 0), y: f.y + (Math.random() - 0.5) * (hv ? 30 : 0), vx: (Math.random() - 0.5) * 30, vy: -10 - Math.random() * 20, l: hv ? 3 : 2, m: hv ? 3 : 2, s: hv ? 12 : 7, k: 0 });
        }
        let e = fxMeshes.get(f);
        if (!e) { const g = new THREE.Group(), d = new THREE.Mesh(FLAT, new THREE.MeshBasicMaterial({ map: blastTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); d.rotation.x = -Math.PI / 2; d.scale.setScalar(f.sp * 0.8 * WS); d.position.copy(f2w(f.x, f.y, 1)); g.add(d); dyn.add(g); e = { g, d }; fxMeshes.set(f, e); }
        e.d.material.opacity = Math.max(0, f.l / 0.3);
      } else if (f.spl) {
        const a = Math.max(0, f.l / f.m), ee = 1 - a * a, R0 = U.mor.sp, R = R0 + (f.spl - R0) * ee;
        if (!f.p) {
          f.p = 1;
          for (let i = 0; i < 28; i++) { const an = (i / 28) * 6.283 + Math.random() * 0.2, v = ((f.spl - R0) / 0.7) * (0.85 + Math.random() * 0.3); PT.push({ x: f.x + Math.cos(an) * R0, y: f.y + Math.sin(an) * R0, vx: Math.cos(an) * v, vy: Math.sin(an) * v, l: 0.7, m: 0.7, s: 7, k: 0, c: '205,170,115', flat: 1 }); }
        }
        let e = fxMeshes.get(f);
        if (!e) {
          const g = new THREE.Group(), fill = new THREE.Mesh(FLAT, new THREE.MeshBasicMaterial({ color: 0xff8c32, transparent: true, depthWrite: false })), ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 64), ringMat()), edge = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 64), new THREE.MeshBasicMaterial({ color: 0x3c1e0a, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
          const pts = []; for (let i = 0; i < 64; i++) { const an = (i * Math.PI) / 32; pts.push(new THREE.Vector3(Math.cos(an) * f.spl * WS, 0, Math.sin(an) * f.spl * WS)); }
          const dash = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: 0xff7828, dashSize: 10 * WS, gapSize: 8 * WS, transparent: true })); dash.computeLineDistances();
          for (const o of [fill, ring, edge]) { o.rotation.x = -Math.PI / 2; }
          g.add(fill, edge, ring, dash); g.position.copy(f2w(f.x, f.y, 1)); dyn.add(g); e = { g, fill, ring, edge, dash }; fxMeshes.set(f, e);
        }
        e.fill.scale.setScalar(R * WS); e.fill.material.opacity = 0.3 * a;
        e.ring.scale.setScalar(R * WS); e.ring.material.opacity = a; e.edge.scale.setScalar(R * WS * 1.05); e.edge.material.opacity = 0.5 * a; e.dash.material.opacity = 0.7 * a;
      } else if (f.x2 !== undefined) {
        const col = f.c !== ME ? rgb('255,120,80') : rgb('120,180,255');
        beam(glowBeams, f2w(f.x, f.y, 10), f2w(f.x2, f.y2, 10), 4 * WS * 1.6, col);
        let e = fxMeshes.get(f);
        if (!e) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color: rgb('255,220,140'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); sp.position.copy(f2w(f.x, f.y, 10)); dyn.add(sp); e = { g: sp }; fxMeshes.set(f, e); }
        e.g.scale.setScalar((1 + (5 * f.l) / 0.1) * 2.2 * WS * 1.6);
      }
    }
    if (S.ph === 'bat') for (const w of WR) if (w.fire && Math.random() < 0.4) PT.push({ x: w.x + (Math.random() - 0.5) * 20, y: w.y + (Math.random() - 0.5) * 14, vx: (Math.random() - 0.5) * 10, vy: -8 - Math.random() * 8, h: 12, vh: 50, l: 0.6, m: 0.6, s: 13, k: 1, burn: 1 });
    if (S.ph === 'bat') for (const w of WR) if (Math.random() < 0.12) PT.push({ x: w.x + (Math.random() - 0.5) * 6, y: w.y, vx: 6 + (Math.random() - 0.5) * 8, vy: -14 - Math.random() * 10, l: 2.2, m: 2.2, s: 4, k: 0 });
    // particles: smoke (dark, rises) and fire (additive); positions in field units, one per sprite
    const kd = Math.pow(0.93, dt * 60);
    for (const p of PT) {
      if (p.h === undefined) { p.h = p.k ? 6 : 5; p.vh = p.k ? 20 + Math.random() * 70 : 16 + Math.random() * 10; }
      p.l -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.h = Math.max(1, p.h + p.vh * dt);
      if (p.k) { p.vx *= kd; p.vy *= kd; p.vh -= 140 * dt; if (p.h <= 1) p.vh = 0; }
      else if (p.vh > 3) p.vh *= Math.pow(0.97, dt * 60);
    }
    for (let i = PT.length - 1; i >= 0; i--) if (PT[i].l <= 0) PT.splice(i, 1);
    if (PT.length > 400) PT.splice(0, PT.length - 400);
    for (let i = 0; i < NP; i++) {
      const s = parts[i], p = PT[i];
      if (!p) { s.visible = false; continue; }
      const t = p.l / p.m, m = s.material;
      s.visible = true; s.position.copy(f2w(p.x, p.y, p.h));
      s.scale.setScalar(Math.max(0, p.s * (p.k ? t : 1 + (1 - t) * 2.5)) * 2 * WS);
      if (p.burn) { m.blending = THREE.NormalBlending; m.color.setRGB(1, 0.12 + 0.38 * t, 0.01); m.opacity = 0.45 + 0.5 * t; } // flames must show on the light floor
      else if (p.k) { m.blending = THREE.AdditiveBlending; m.color.setRGB(1, 0.55, 0.16); m.opacity = t * 0.8; }
      else { m.blending = THREE.NormalBlending; if (p.c) { m.color.copy(rgb(p.c)); m.opacity = t * 0.45; } else { m.color.setRGB(0.06, 0.06, 0.06); m.opacity = t * 0.4; } }
    }
  }

  // ----- tablet: a real screen built onto the near edge of the table, facing the player -----
  // The tablet lives in the group TG (origin = table edge, level with the table top). The camera is fitted to the
  // hologram and table first; then TG is scaled so the tablet fills exactly the lower third of the picture.
  const TW = 9.1, TH = 5.25, TAL = (26 * Math.PI) / 180; // screen size at scale 1, incline from horizontal
  const SB = 3.6; // z of the screen's lower edge inside the tablet unit
  const tabTop = { y: 0.05 + TH * Math.sin(TAL), z: SB - TH * Math.cos(TAL) };
  const tabC = new THREE.Vector3(0, (0.05 + tabTop.y) / 2, (SB + tabTop.z) / 2);
  const tabN = new THREE.Vector3(0, Math.cos(TAL), Math.sin(TAL)); // screen normal, points at the player
  const tabRotX = -(Math.PI / 2 - TAL);
  const dark = new THREE.MeshStandardMaterial({ color: 0x151c22, metalness: 0.7, roughness: 0.45 }), grey = new THREE.MeshStandardMaterial({ color: 0x26323b, metalness: 0.6, roughness: 0.5 });
  function makeTablet(accent, body = dark) { // one control tablet with its console, built onto the table; the same body is used for both seats
    const g = new THREE.Group(), glow = new THREE.MeshBasicMaterial({ color: accent });
    const wing = new THREE.Mesh(new THREE.BoxGeometry(TW + 1.2, 1.0, 5.2), body); // console that grows out of the table
    wing.position.set(0, -0.5, 2.0); g.add(wing);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(TW + 1.2, 0.06, 0.1), glow); lip.position.set(0, 0.02, 4.55); g.add(lip);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(TW + 0.7, TH + 0.7, 0.35), body);
    slab.position.copy(tabC).addScaledVector(tabN, -0.24); slab.rotation.x = tabRotX; g.add(slab);
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(TW + 0.7, TH + 0.7, 0.35)), new THREE.LineBasicMaterial({ color: accent }));
    edge.position.copy(slab.position); edge.rotation.x = tabRotX; g.add(edge);
    for (const s of [-1, 1]) { // struts from the console to the back of the screen
      const sh = tabTop.y + 0.2, strut = new THREE.Mesh(new THREE.BoxGeometry(0.5, sh, 0.5), body);
      strut.position.set(s * (TW / 2 + 0.15), -0.1 + sh / 2, tabTop.z - 0.5); g.add(strut);
    }
    g.scale.setScalar(TSC);
    return g;
  }
  const TG = makeTablet(new THREE.Color(0.3, 0.85, 1.0)); // my seat (near)
  TG.position.set(0, CT, PZ);
  scene.add(TG);
  const TG2 = makeTablet(new THREE.Color(1.0, 0.35, 0.3), dark); // the opponent's seat (far): we look at the back of it
  TG2.rotation.y = Math.PI; TG2.position.set(0, CT, -PZ);
  scene.add(TG2);
  const css = new CSS3DRenderer();
  css.domElement.id = 'css3d';
  css.domElement.style.cssText = 'position:fixed;inset:0;overflow:hidden;pointer-events:none';
  cv.parentNode.insertBefore(css.domElement, cv.nextSibling);
  const tabletEl = document.getElementById('tablet');
  const tabletObj = new CSS3DObject(tabletEl);
  tabletObj.scale.setScalar(TW / 520); // the tablet is 520 css px wide by design (TG itself is scaled by TSC)
  tabletObj.position.copy(tabC).addScaledVector(tabN, 0.02); tabletObj.rotation.x = tabRotX;
  let mode = 'none';
  function setMode(m) {
    if (m === mode) return;
    mode = m;
    if (m === 'wide') { tabletEl.classList.remove('flat'); tabletEl.style.position = 'absolute'; TG.add(tabletObj); css.domElement.style.display = 'block'; TG.visible = TG2.visible = true; }
    else { TG.remove(tabletObj); tabletEl.classList.add('flat'); tabletEl.style.transform = ''; tabletEl.style.position = 'relative'; document.getElementById('bottom').appendChild(tabletEl); css.domElement.style.display = 'none'; TG.visible = TG2.visible = false; }
  }
  // ----- camera: fixed seat, no zoom; the camera is fitted once to the fixed room (footprint, table, both tablets, far seat) -----
  const cam = { yaw: 0, yawT: 0, tilt: TILT, tiltT: TILT, zoom: 1, zs: 1, px: 0, py: 0 }; // zoom = target of the lens, zs = its smoothed value
  const aim = { x: 0, y: 0, tx: 0, ty: 0 }; // lens aim in radians (right / down positive): the zoomed view is steered like binoculars
  const zoomOff = new THREE.Vector2(); // shift of the content inside the hologram (island-local world units)
  let clipped = false;
  function clampAim() { const l = (cam.zoom - 1) * 0.2; aim.tx = Math.max(-l, Math.min(l, aim.tx)); aim.ty = Math.max(-l, Math.min(l, aim.ty)); }
  function clampOff() { // keep the field covering the hologram: no empty space, no drifting away
    const lx = (cam.zoom - 1) * (W * WS / 2) * 0.9, lz = (cam.zoom - 1) * (H * WS / 2) * 0.9;
    zoomOff.set(Math.max(-lx, Math.min(lx, zoomOff.x)), Math.max(-lz, Math.min(lz, zoomOff.y)));
    if (cam.zoom <= 1.001) zoomOff.set(0, 0);
  }
  let vw = 1, vh = 1, shake = 0;
  const camPos = new THREE.Vector3(), camTgt = new THREE.Vector3(), _p = new THREE.Vector3();
  const rc = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), _v = new THREE.Vector3();
  const BAND_TOP = 0.92, BAND_BOTTOM = -0.96; // NDC heights the fixed room must fill
  function fitWide() { // depends only on constants of the room, never on the field size
    camera.fov = FOV; camera.updateProjectionMatrix(); // fit at rest; place() applies the lens and head look per frame
    TG.updateMatrixWorld(true); TG2.updateMatrixWorld(true);
    const pts = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) pts.push(new THREE.Vector3(sx * FX * 1.05, 0.4, sz * FZ * 1.05)); // hologram footprint
    for (const [x, y, z] of [[-TW / 2 - 0.6, -1, 4.7], [TW / 2 + 0.6, -1, 4.7], [-TW / 2, tabTop.y + 0.4, tabTop.z], [TW / 2, tabTop.y + 0.4, tabTop.z]]) pts.push(TG.localToWorld(new THREE.Vector3(x, y, z))); // near tablet
    pts.push(new THREE.Vector3(-3, CT + 2.4, -(CZ + 2.4)), new THREE.Vector3(3, CT + 2.4, -(CZ + 2.4)), new THREE.Vector3(0, CT - 5.5, 4.2)); // far seat, the module head
    const ce = Math.cos(TILT), se = Math.sin(TILT), tgt = new THREE.Vector3(0, -1.5, 2), cyT = (BAND_TOP + BAND_BOTTOM) / 2;
    let d = 60;
    for (let it = 0; it < 24; it++) {
      camera.position.set(tgt.x, tgt.y + d * se, tgt.z + d * ce); camera.lookAt(tgt); camera.updateMatrixWorld(true);
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const p of pts) { _p.copy(p).project(camera); x0 = Math.min(x0, _p.x); x1 = Math.max(x1, _p.x); y0 = Math.min(y0, _p.y); y1 = Math.max(y1, _p.y); }
      d *= Math.max((x1 - x0) / 1.94, (y1 - y0) / (BAND_TOP - BAND_BOTTOM));
      const halfH = d * Math.tan((FOV * Math.PI) / 360), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      tgt.x += cx * halfH * camera.aspect; tgt.y += (cy - cyT) * halfH * ce; tgt.z += -(cy - cyT) * halfH * se;
    }
    camTgt.copy(tgt); camPos.set(tgt.x, tgt.y + d * se, tgt.z + d * ce);
    camera.position.copy(camPos); camera.lookAt(camTgt); camera.updateMatrixWorld(true);
    const l = new THREE.Vector3(-260, 0, 0).applyMatrix4(tabletObj.matrixWorld).project(camera), rg = new THREE.Vector3(260, 0, 0).applyMatrix4(tabletObj.matrixWorld).project(camera);
    return ((rg.x - l.x) / 2) * vw; // tablet width on screen in px
  }
  function fitFlat() {
    const th = Math.tan((FOV * Math.PI) / 360), d = Math.max((2 * FX * 1.08) / (2 * th * camera.aspect), (2 * FZ * 1.08 * 1.1) / (2 * th)), t = Math.asin(0.5);
    camTgt.set(0, 0, 0); camPos.set(0, d * Math.sin(t), d * Math.cos(t));
  }
  // head look: the camera turns a few degrees towards the mouse (position stays, like a player turning the head)
  const look = { mx: 0, my: 0, x: 0, y: 0, w: 0, t: 0, on: !(typeof localStorage !== 'undefined' && localStorage.getItem('wf_look') === '0') };
  let lx = 0, ly = 0;
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    { // gliding weight: 1 on the tablet screen, falling to 0 over 220 px outside of it, so the view moves in gradually while the cursor approaches
      const tbl = document.getElementById('tablet'), live = tbl ? tbl.getBoundingClientRect() : null; let w = 0;
      if (live && live.width > 100) { // the resting rectangle is the live one with the hover zoom taken out again (nothing is stored, so it cannot go stale)
        const qe = 1 + 0.25 * look.t, mx = innerWidth / 2, my = innerHeight / 2, L = mx + (live.left - mx) / qe, R = mx + (live.right - mx) / qe, T = my + (live.top - my) / qe, B = my + (live.bottom - my) / qe;
        const ins = 24, dx = Math.max(L + ins - e.clientX, 0, e.clientX - (R - ins)), dy = Math.max(T + ins - e.clientY, 0, e.clientY - (B - ins)), t = Math.max(0, 1 - Math.hypot(dx, dy) / 220); w = t * t * (3 - 2 * t); }
      look.w = w; }
    const nx = (e.clientX / Math.max(1, innerWidth)) * 2 - 1, ny = (e.clientY / Math.max(1, innerHeight)) * 2 - 1;
    if (e.buttons & 3) { lx = nx; ly = ny; return; } // left or right button held (turning or moving the hologram): the view stays locked
    if (e.target.closest && e.target.closest('#tablet')) { // over the tablet the view is stiffer: only a quarter of the movement counts
      look.mx = Math.max(-1, Math.min(1, look.mx + (nx - lx) * 0.25)); look.my = Math.max(-1, Math.min(1, look.my + (ny - ly) * 0.25));
    } else { look.mx = nx; look.my = ny; }
    lx = nx; ly = ny;
  });
  document.documentElement.addEventListener('mouseleave', () => { look.w = 0; });
  function place() {
    HG.rotation.y = SEATYAW - cam.yaw; HG.scale.setScalar(K);
    HG.updateMatrixWorld(true);
    const Rc = Rw * K * 0.985; // clip circle in world space (the island radius)
    for (let i = 0; i < CLIP.length; i++) CLIP[i].constant = Rc;
    const want = false; // the hologram content no longer zooms; the camera lens does
    if (want || clipped) { ZG.traverse((o) => { if (o.material) for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (!m.isShaderMaterial) m.clippingPlanes = want ? CLIP : null; }); clipped = want; }
    camera.position.copy(camPos);
    camera.position.x += (Math.random() - 0.5) * shake * 0.6 * WS; camera.position.z += (Math.random() - 0.5) * shake * 0.6 * WS;
    camera.lookAt(camTgt);
    const on = look.on && mode === 'wide';
    cam.zs += (cam.zoom - cam.zs) * 0.1; if (Math.abs(cam.zoom - cam.zs) < 0.0005) cam.zs = cam.zoom; // soft zoom
    aim.x += (aim.tx - aim.x) * 0.1; aim.y += (aim.ty - aim.y) * 0.1;
    look.t += ((mode === 'wide' ? look.w : 0) - look.t) * 0.08; // soft move-in; the closer the cursor is to the tablet screen, the further it goes
    const zE = cam.zs * (1 + 0.25 * look.t), lk = 1 / zE; // 25 % more than the current zoom; the head look is calmer while zoomed in
    look.x += ((on ? look.mx : 0) - look.x) * 0.08; look.y += ((on ? look.my : 0) - look.y) * 0.08;
    { // turn the head: the pivot lies a little in front of the eyes (looking up lifts the head over the tablet, the tablet sinks); the tablet is much nearer than the big far table, so it moves against it
      const neck = camera.position.clone().sub(camTgt).multiplyScalar(0.88).add(camTgt), rt = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -look.x * 0.05 * lk - aim.x).multiply(new THREE.Quaternion().setFromAxisAngle(rt, -look.y * 0.05 * lk - aim.y)); // right/up = look right/up
      camera.position.sub(neck).applyQuaternion(q).add(neck); camera.quaternion.premultiply(q);
    }
    const fv = ((2 * Math.atan(Math.tan(((FOV * (1 - look.y * 0.14 * lk)) * Math.PI) / 360) / zE)) * 180) / Math.PI; // looking down: closer (tablet bigger), looking up: wider; the lens zoom narrows the field of view
    if (Math.abs(camera.fov - fv) > 0.01) { camera.fov = fv; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld(true);
  }
  function pick(cx, cy) { // client coordinates -> field x, y (or null when the ray misses the ground)
    const r = cv.getBoundingClientRect();
    rc.setFromCamera({ x: ((cx - r.left) / r.width) * 2 - 1, y: -(((cy - r.top) / r.height) * 2 - 1) }, camera);
    if (!rc.ray.intersectPlane(plane, _v)) return null;
    HG.worldToLocal(_v); // undo the hologram turn
    return [_v.x / WS + W / 2, _v.z / WS + H / 2];
  }
  function projC(x, y, z = 0) { // field point -> client pixel
    const r = cv.getBoundingClientRect(), v = f2w(x, y, z).applyMatrix4(ZG.matrixWorld).project(camera);
    return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height];
  }
  const R = {
    cam, unitScale: USC, ZMIN, ZMAX, pick, projC,
    setSeat,
    setBuildings,
    pxPerUnit(x, y, z = 0) { const a = projC(x, y, z), b = projC(x + 1, y, z); return Math.hypot(a[0] - b[0], a[1] - b[1]); },
    panPx(dx, dy) { // drag: the zoomed view turns (binoculars); no effect when not zoomed
      if (cam.zoom <= 1.001) return;
      const k = (2 * Math.tan((camera.fov * Math.PI) / 360)) / Math.max(1, cv.getBoundingClientRect().height);
      aim.tx -= dx * k; aim.ty -= dy * k; clampAim();
    },
    zoomAt(cx, cy, f) { // lens zoom: the camera stays, the picture is magnified towards the cursor
      const z0 = cam.zoom, z1 = Math.min(ZMAX, Math.max(ZMIN, z0 * f));
      if (z1 === z0) return;
      const r = cv.getBoundingClientRect(), th = Math.tan((camera.fov * Math.PI) / 360), s = 1 - z0 / z1;
      aim.tx += (((cx - r.left) / r.width) * 2 - 1) * th * camera.aspect * s * 0.8; aim.ty += (((cy - r.top) / r.height) * 2 - 1) * th * s * 0.8;
      cam.zoom = z1; clampAim();
    },
    zoomTo(z) { R.zoomAt(innerWidth / 2, innerHeight / 3, z / cam.zoom); },
    inHolo() { return true; },
    orbit(yaw) { cam.yawT = yaw; }, // only the hologram turns; the tilt of the view stays fixed
    reset(yaw) { cam.yawT = yaw; },
    snapYaw(y) { cam.yaw = cam.yawT = y; },
    resize() {
      vw = cv.clientWidth || 1050; vh = cv.clientHeight || 600;
      // keep the GPU buffers within a budget: big windows / browser zoom must not exhaust video memory (black patches)
      const pr = Math.max(0.5, Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(2400000 / (vw * vh))));
      renderer.setPixelRatio(pr); composer.setPixelRatio(pr);
      renderer.setSize(vw, vh, false); composer.setSize(vw, vh); bloom.setSize(vw, vh);
      camera.aspect = vw / vh; camera.updateProjectionMatrix();
      css.setSize(vw, vh);
      const tabPx = fitWide(); // a tablet narrower than this is too small to read
      if (vw >= 700 && tabPx >= 360) setMode('wide'); else { setMode('flat'); fitFlat(); }
      place();
    },
    frame(st) {
      const { S, ME, L, ghost, ring, CR, WR, CP, PT, dt, workers = [0, 0] } = st, now = performance.now(), t = now;
      shake = st.shk;
      cam.yaw += (cam.yawT - cam.yaw) * 0.2;
      place();
      HOLO.uTime.value = now / 1000;
      for (const m of holo) m.uniforms.uTime.value = now / 1000;
      for (const o of baseSpins) o.rotation.y = -now * o.userData.rate;
      syncWorkers(0, workers[0], t);
      syncWorkers(1, workers[1], t);
      // units
      const seen = new Set();
      for (const u of L) {
        const en = u.team !== ME;
        let e = unitMap.get(u);
        const kind = u.t + (u.w || '');
        if (!e || e.en !== en || e.k !== kind) { if (e) dyn.remove(e.group); e = buildUnit(u.t, en, false, u.t !== 'sol' || !!u.w); e.en = en; e.k = kind; dyn.add(e.group); e.group.scale.setScalar(USC); unitMap.set(u, e); }
        seen.add(u);
        u.ang = u.a !== undefined ? u.a : u.team === 1 ? Math.PI : 0;
        e.group.scale.setScalar(u.yard ? USC * (u.t === 'sol' ? 2.4 : 1.6) : USC); // the base is drawn larger, to see and click who is there
        e.group.position.copy(f2w(u.x, u.y)); e.group.rotation.y = -u.ang;
        poseUnit(e, u, t);
        // a helicopter comes down when its crew has to get out
        const down = u.burn ?? u.evac;
        if (down !== undefined && U[u.t].air) e.group.position.y = -Math.min(1, down / 1.5) * 24 * Q * WS;
      }
      for (const [u, e] of unitMap) if (!seen.has(u)) { dyn.remove(e.group); unitMap.delete(u); }
      // placement preview
      if (ghost) {
        const key = ghost.t + (ghost.w || '') + (ghost.team !== ME ? 'e' : 'm');
        if (key !== ghostKey) { if (ghostE) dyn.remove(ghostE.group); ghostE = buildUnit(ghost.t, ghost.team !== ME, true); ghostKey = key; dyn.add(ghostE.group); ghostE.group.scale.setScalar(USC); }
        const ang = ghost.team === 1 ? Math.PI : 0;
        ghostE.group.visible = true; ghostE.group.position.copy(f2w(ghost.x, ghost.y)); ghostE.group.rotation.y = -ang;
        poseUnit(ghostE, { ang }, t);
        setRing(ringGhost, ghost.x, ghost.y, statsOf(ghost.t, ghost.w).r);
      } else { if (ghostE) ghostE.group.visible = false; ringGhost.visible = false; }
      if (ring) setRing(ringInfo, ring.x, ring.y, ring.r); else ringInfo.visible = false;
      syncDecals(CR, WR); syncCorpses(CP, ME, now);
      glowBeams.count = coreBeams.count = 0;
      syncFx(S, ME, PT, CR, WR, dt);
      syncShells(S.sh || [], S.ph === 'bat');
      if (S.ph === 'bat' && S.bu) for (const b of S.bu) {
        const a = f2w(b.x - b.vx * b.tl, b.y - b.vy * b.tl, b.z - (b.vz || 0) * b.tl), c = f2w(b.x, b.y, b.z);
        beam(glowBeams, a, c, (b.big ? 6 : 3.2) * WS * 1.3, rgb('255,170,60')); beam(coreBeams, a, c, (b.big ? 2.6 : 1.5) * WS * 1.3);
      }
      for (const m of [glowBeams, coreBeams]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
      composer.render();
      if (mode === 'wide') css.render(scene, camera);
    },
  };

  // post: bloom only on really bright things (rim, projector, sparks)
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 2 }));
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.55, 0.5, 0.92);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  R.resize();
  return R;
}
