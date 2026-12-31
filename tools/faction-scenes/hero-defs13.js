// hero-defs13.js - the film set "Citadel" (Bene 31.12.2026): the real map (public/maps/citadel.json) with its heights, river, citadel and radio tower as the
// stage of menu pictures and of its loading picture, and fire, smoke and light that look like a film still. Dev only, rendered by show-new.mjs in the high-quality mode.
// The scenes themselves: hero-defs14.js. Camera, light and arrangement chosen by the AI.
const A = window.__api, { THREE, V, R } = A, H = window.__hero, { createMapScene, f2w } = window.__site;
const { whenEast } = await import('./east-assets.js'), { terrainH, setRelief } = await import('./terrain.js');
const K = 6.4, MAN = 13, CAR = 12; // the town against the men, as on the pictures of the real map in hero-defs11.js
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const canvasTex = (n, draw) => { const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

/* ---------- fire and smoke ---------- */
const flameTex = [0, 1, 2, 3].map(() => canvasTex(256, (g, n) => { for (let i = 0; i < 46; i++) { const a = R(0, 6.28), d = Math.sqrt(R(0, 1)) * n * 0.29, x = n / 2 + Math.cos(a) * d, y = n / 2 + Math.sin(a) * d, r = R(0.05, 0.17) * n, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.5)'); q.addColorStop(0.6, 'rgba(255,255,255,.16)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, n, n); } }));
/** Smoke with a lit side: each puff is many small balls, light above, dark below. */
const smokeTex = [0, 1, 2, 3].map(() => canvasTex(256, (g, n) => { for (let i = 0; i < 90; i++) { const a = R(0, 6.28), d = Math.sqrt(R(0, 1)) * n * 0.3, x = n / 2 + Math.cos(a) * d, y = n / 2 + Math.sin(a) * d, r = R(0.05, 0.16) * n, l = Math.round(150 + 95 * (1 - y / n) + R(-20, 20)), q = g.createRadialGradient(x - r * 0.2, y - r * 0.3, 0, x, y, r); q.addColorStop(0, `rgba(${l},${l},${l},.42)`); q.addColorStop(0.55, `rgba(${l - 40},${l - 40},${l - 40},.2)`); q.addColorStop(1, 'rgba(90,90,90,0)'); g.fillStyle = q; g.fillRect(0, 0, n, n); } }));
const starTex = canvasTex(256, (g, n) => { g.translate(n / 2, n / 2); for (let i = 0; i < 9; i++) { g.rotate(0.7 + i * 0.31); const L = n * (0.24 + 0.24 * ((i * 0.37) % 1)), q = g.createLinearGradient(0, 0, L, 0); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(0, -n * 0.022); g.lineTo(L, 0); g.lineTo(0, n * 0.022); g.fill(); } });
const pick = (l) => l[Math.floor(R(0, l.length - 0.001))];
const spr = (scene, map, p, size, col, op, add = true, o = {}) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: col, transparent: true, fog: !add && o.fog !== false, opacity: op, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, rotation: o.rot ?? R(0, 6.28) })); s.position.copy(p); s.scale.set(size * (o.w ?? 1), size, 1); scene.add(s); return s; };
const streak = (scene, a, b, col, th, op = 0.9) => { const d = b.clone().sub(a), m = new THREE.Mesh(new THREE.CylinderGeometry(th, th * 0.25, d.length(), 5), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); scene.add(m); return m; };
/** Rolling smoke: a column h high from p that leans by (lx, lz); r its width at the foot. */
const column = (scene, p, h, r, { lx = 0.35, lz = 0, col = '#3a322c', top = '#7a6a5c', op = 0.62, n = Math.round(h / r * 5) + 14, glow = null } = {}) => {
  for (let i = 0; i < n; i++) { const t = i / (n - 1), w = r * (0.8 + t * 2.4), q = p.clone().add(V(lx * h * t * t + R(-1, 1) * w * 0.42, h * t, lz * h * t * t + R(-1, 1) * w * 0.42)), c = new THREE.Color(col).lerp(new THREE.Color(top), Math.min(1, t * 1.1 + R(-0.1, 0.1))); if (glow && t < 0.22) c.lerp(new THREE.Color(glow), 0.75 * (1 - t / 0.22)); spr(scene, pick(smokeTex), q, w * R(1.7, 2.6), c, op * (1 - t * 0.62), false, { rot: R(-0.6, 0.6) }); } };
/** An explosion caught in its first half second: a torn ball of fire, dark smoke that already rolls over it, sparks and clods in the air. */
const burst = (scene, p, r = 2, { smoke = 1, light = 1, dirt = 1, up = 0.55, hot = 1 } = {}) => {
  if (smoke) for (let i = 0; i < 26; i++) { const a = R(0, 6.28), e = R(0.1, 1.5), d = R(0.5, 1.35) * r, q = p.clone().add(V(Math.cos(a) * Math.cos(e) * d, Math.sin(e) * d * (1 + up), Math.sin(a) * Math.cos(e) * d - r * 0.3)); spr(scene, pick(smokeTex), q, r * R(0.9, 1.6), pick(['#2b2420', '#3b302a', '#544438']), 0.8 * smoke, false, { rot: R(-0.7, 0.7) }); }
  for (let i = 0; i < 34; i++) { const a = R(0, 6.28), e = R(-0.1, 1.5), d = Math.pow(R(0, 1), 0.7) * r, t = d / r, q = p.clone().add(V(Math.cos(a) * Math.cos(e) * d, Math.sin(e) * d * (1 + up), Math.sin(a) * Math.cos(e) * d)); spr(scene, pick(flameTex), q, r * R(0.55, 1.05) * (1.25 - t * 0.5), t < 0.35 ? '#ffd888' : t < 0.7 ? '#ffb648' : '#f2641c', (t < 0.35 ? 0.7 : 0.6) * hot); }
  spr(scene, A.glowTex, p.clone().add(V(0, r * 0.4, 0)), r * 5.5, '#ff7a24', 0.34); spr(scene, A.glowTex, p.clone().add(V(0, r * 0.35, 0)), r * 1.3, '#ffdf9c', 0.55 * hot);
  for (let i = 0; i < 44; i++) { const a = R(0, 6.28), e = R(0.05, 1.45), d = V(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)), s = R(0.9, 2.8) * r; streak(scene, p.clone().addScaledVector(d, s), p.clone().addScaledVector(d, s + R(0.15, 0.7) * r).add(V(0, -0.05 * r, 0)), i % 3 ? '#ffb050' : '#ffeab8', 0.012 * r + 0.008); }
  for (let i = 0; i < 26 * dirt; i++) { const a = R(0, 6.28), e = R(0.2, 1.4), s = R(0.7, 2.6) * r, m = new THREE.Mesh(new THREE.DodecahedronGeometry(R(0.03, 0.12) * r, 0), A.lam(pick(['#3a2c20', '#54402c', '#2a211a']))); m.position.copy(p).add(V(Math.cos(a) * Math.cos(e) * s, Math.sin(e) * s * 1.1, Math.sin(a) * Math.cos(e) * s)); m.rotation.set(R(0, 6), R(0, 6), 0); m.castShadow = true; scene.add(m); }
  if (light) H.light(scene, p.clone().add(V(0, r * 0.8, r * 0.6)), '#ff9a40', 26 * r * light, 14 * r); };
/** Open fire, s = height of the flames. */
const blaze = (scene, p, s = 1, power = 1) => { for (let i = 0; i < 26; i++) { const t = R(0, 1), q = p.clone().add(V(R(-0.55, 0.55) * s * (1 - t * 0.6), t * 1.3 * s, R(-0.4, 0.4) * s)); spr(scene, pick(flameTex), q, s * R(0.45, 0.85) * (1.15 - t * 0.6), t < 0.25 ? '#ffe6a8' : t < 0.6 ? '#ff9a30' : '#e4501a', 0.6, true, { rot: R(-0.5, 0.5) }); } spr(scene, A.glowTex, p.clone().add(V(0, 0.5 * s, 0)), 4 * s, '#ff6a1a', 0.3); if (power) H.light(scene, p.clone().add(V(0, 1.1 * s, 0.6 * s)), '#ff8a34', 14 * s * power, 13 * s); };
/** The flash of a gun at p in direction d. */
const muzzle = (scene, p, d, s = 1, light = true) => { const n = d.clone().normalize(); for (let i = 0; i < 5; i++) spr(scene, pick(flameTex), p.clone().addScaledVector(n, (0.12 + i * 0.24) * s), (0.62 - i * 0.07) * s, i < 2 ? '#fff0c8' : '#ffa23c', 0.85 - i * 0.12); spr(scene, starTex, p.clone().addScaledVector(n, 0.15 * s), 1.5 * s, '#ffb860', 0.9); spr(scene, A.glowTex, p, 0.6 * s, '#ffe2a8', 0.95); spr(scene, A.glowTex, p, 2.6 * s, '#ff9a40', 0.3); if (light) H.light(scene, p.clone().addScaledVector(n, 0.4 * s), '#ffb45c', 6 * s, 8 * s); };
const bullets = (scene, p, d, n = 3, { from = 2, far = 22, spread = 0.02, col = '#ffe7a4', th = 0.02 } = {}) => { for (let i = 0; i < n; i++) { const q = d.clone().normalize().add(V(R(-1, 1), R(-0.6, 0.6), R(-1, 1)).multiplyScalar(spread)).normalize(), s = from + R(0, far); streak(scene, p.clone().addScaledVector(q, s), p.clone().addScaledVector(q, s + R(1.2, 3)), col, th, 0.85); } };
/** Dust close to the ground round p. */
const dust = (scene, p, r = 1.5, n = 14, col = '#cdb08a', op = 0.3) => { for (let i = 0; i < n; i++) spr(scene, pick(smokeTex), p.clone().add(V(R(-1.4, 1.4) * r, R(0.05, 0.8) * r, R(-1, 1) * r)), r * R(0.9, 2), col, op * R(0.6, 1.2), false, { rot: R(-0.6, 0.6) }); };
/** A bank of haze: soft air between the depths of the picture. */
const haze = (scene, from, to, n, size, col, op = 0.12) => { for (let i = 0; i < n; i++) { const p = V(R(from.x, to.x), R(from.y, to.y), R(from.z, to.z)); spr(scene, A.glowTex, p, size * R(0.7, 1.4), col, op * R(0.5, 1.3), false, { fog: false, w: 2.2, rot: 0 }); } };
const embers = (scene, from, to, n, col = '#ffb45c', s = 0.05) => { for (let i = 0; i < n; i++) spr(scene, A.glowTex, V(R(from.x, to.x), R(from.y, to.y), R(from.z, to.z)), s * R(0.5, 1.8), col, R(0.5, 1)); };
/** Shafts of light from the sun at `sun` towards the camera, laid over the depth of the picture. */
const sunburst = (scene, p, s, col = '#ffd9a0', core = 1) => { spr(scene, A.glowTex, p, s * 7, col, 0.34); spr(scene, A.glowTex, p, s * 3.2, col, 0.5); spr(scene, A.glowTex, p, s * 1.15, '#fff8e8', core); };
const rocketTrail = (scene, a, b, { r = 0.35, n = 60, col = '#efe4d6', bend = 0, op = 0.5 } = {}) => { const L = a.distanceTo(b); for (let i = 0; i < n; i++) { const t = i / (n - 1), p = a.clone().lerp(b, t).add(V(0, Math.sin(t * 3.14159) * bend * L, 0)), w = r * (0.7 + (1 - t) * 3.2); spr(scene, pick(smokeTex), p.add(V(R(-1, 1), R(-1, 1), R(-1, 1)).multiplyScalar(w * 0.22)), w * R(1.4, 2.1), col, op * (0.35 + 0.65 * t), false, { rot: R(-1, 1) }); } spr(scene, pick(flameTex), b, r * 4.5, '#ffb050', 0.9); spr(scene, starTex, b, r * 7, '#ffe0a8', 0.9); spr(scene, A.glowTex, b, r * 9, '#ff8a30', 0.35); H.light(scene, b, '#ffb060', 10 * r * 3, 40 * r); };

/* ---------- the town ---------- */
let CANYON = null;
/** The town round the field point (cx, cy), which comes to lie in the origin; its ground, water, trees and heights are the map's own. reach: how far it is built (field units).
 *  Returns { P(x, y, h) = the world place of a field point h above its ground, man(…), car(…), scene parts }. */
async function canyon(scene, cx, cy, { reach = 3200, keep = null } = {}) {
  CANYON ??= await (await fetch('/maps/citadel.json')).json(); await new Promise((r) => whenEast(r));
  const m = structuredClone(CANYON), near = (x, y) => Math.abs(x - cx) < reach && Math.abs(y - cy) < reach; m.items = m.items.filter((i) => near(i.x, i.y) && (!keep || keep(i)));
  const cam0 = new THREE.PerspectiveCamera(), g = new THREE.Group(), wrap = new THREE.Group(), stub = { scene: { fog: null, background: null, add() {}, remove() {} }, camera: cam0, dist: () => 30, ZG: g };
  const ms = createMapScene(() => m, {}); ms.attach(stub); ms.grid?.(false); ms.frame({}, 0); await wait(3500); for (let i = 1; i < 40; i++) ms.frame({}, i * 16);
  g.position.copy(f2w(cx, cy)).negate(); wrap.add(g); wrap.scale.setScalar(K); scene.add(wrap);
  wrap.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; if (o.isLine) o.visible = false; }); wrap.updateMatrixWorld(true);
  const base = f2w(cx, cy), P = (x, y, h = 0) => f2w(x, y).sub(base).multiplyScalar(K).add(V(0, h, 0));
  const at = (k, x, y, ang, o = {}) => { const p = P(x, y, o.h ?? 0); return H.put(scene, k, { x: p.x, y: p.y, z: p.z, ang, s: CAR, ...o }); };
  const man = (w, x, y, ang, o = {}) => { const p = P(x, y, o.h ?? 0); return H.soldier(scene, p.x, p.z, ang, w, { y: p.y, s: MAN, ...o }); };
  return { wrap, ms, P, at, man, h: (x, y) => terrainH(x, y) };
}
/** Light and air of a picture. o: sky (stops), fog [colour, near, far], sun [colour, strength, direction], hemi [sky, ground, strength], box: half the width of the shadow, at: what it is cast round. */
function air(o) {
  const at = o.at ?? V(0, 0, 0), dir = o.sun[2].clone().normalize(), scene = A.base(o.sky, o.fog[0], o.fog[1], o.fog[2], o.sun[0], at.clone().addScaledVector(dir, 260), o.hemi), sun = H.sunI(scene, o.sun[1]);
  sun.target.position.copy(at); scene.add(sun.target); const b = o.box ?? 90; Object.assign(sun.shadow.camera, { left: -b, right: b, top: b, bottom: -b, near: 1, far: 640 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias = 0.05; if (b > 120) sun.shadow.mapSize.set(8192, 8192);
  return scene;
}
const lens = (pos, look, fov = 40, roll = 0) => { const c = A.camera(pos, look, fov); c.far = 2600; c.near = 0.15; if (roll) c.rotateZ(roll); c.updateProjectionMatrix(); c.updateMatrixWorld(true); return c; };
/** One picture on the map: the camera stands at the field point from = [x, y, h] and looks at to; everything else is placed by where it stands IN THE PICTURE: u = 0 (left) .. 1 (right), d = distance
 *  from the lens; angles as seen by the camera: 0 = to the right, 1.57 = towards us, -1.57 = away. sun = [angle, height]: 1.57 = from behind us, -1.57 = into the lens.
 *  gold: the horizon 38.2 % from the top. */
const bodyBox = (g) => { const b = new THREE.Box3(), v = V(0, 0, 0); g.traverseVisible((q) => { const a = q.isMesh && !q.isInstancedMesh && q.geometry.attributes.position; if (!a || a.count > 4e5) return; for (let i = 0; i < a.count; i += 7) { if (q.isSkinnedMesh) q.getVertexPosition(i, v); else v.fromBufferAttribute(a, i); b.expandByPoint(v.applyMatrix4(q.matrixWorld)); } }); return b; };
async function shot({ mood, from, to, fov = 42, sun = [2.4, 0.6], sunI, box = 90, at = 30, reach = 7000, roll = 0, gold = false, flat = false, keep = null, step = 1.6 }) {
  const c = Math.atan2(to[1] - from[1], to[0] - from[0]), rel = c + Math.PI / 2, dir = (a, up = 0) => V(Math.cos(a + rel) * Math.cos(up), Math.sin(up), Math.sin(a + rel) * Math.cos(up)), ahead = dir(-Math.PI / 2);
  const scene = air({ ...mood, sun: [mood.sun[0], sunI ?? mood.sun[1], dir(sun[0], sun[1])], box, at: ahead.clone().multiplyScalar(at) }), S = flat ? { P: (x, y, h = 0) => V((x - from[0]) * 0.064, h, (y - from[1]) * 0.064) } : await canyon(scene, from[0], from[1], { reach, keep });
  const ray = new THREE.Raycaster(); ray.layers.enableAll(); const gy = flat ? () => 0 : (x, z) => { const y = S.P(from[0] + x / 0.064, from[1] + z / 0.064).y; ray.set(V(x, y + step, z), V(0, -1, 0)); ray.far = step + 1.5; const h = ray.intersectObject(S.wrap, true).find((q) => q.object.visible && q.face && Math.abs(q.face.normal.y) > 0.2); return h ? Math.max(y, h.point.y) : y; }, // stairs and bridges lie on the ground of the map
    a = S.P(...from), b = S.P(...to); if (gold) b.y = a.y - Math.hypot(b.x - a.x, b.z - a.z) * 0.236 * Math.tan(fov * Math.PI / 360);
  const cam = lens(a, b, fov, roll), tan = Math.tan(fov * Math.PI / 360) * 16 / 9;
  const g = (u, d, h = 0) => { const p = a.clone().addScaledVector(ahead, d).addScaledVector(dir(0), (u * 2 - 1) * tan * d); p.y = gy(p.x, p.z) + h; return p; };
  const pt = (u, v, d) => { cam.updateMatrixWorld(true); const f = cam.getWorldDirection(V(0, 0, 0)), r = V(u * 2 - 1, 1 - v * 2, 0.5).unproject(cam).sub(cam.position); return cam.position.clone().addScaledVector(r, d / r.dot(f)); };
  const put = (k, p, ang, o = {}) => H.put(scene, k, { x: p.x, y: p.y, z: p.z, ang: ang + rel, s: CAR, ...o });
  const man = (w, u, d, ang, o = {}) => { const p = u.isVector3 ? u : g(u, d, o.h ?? 0); return H.soldier(scene, p.x, p.z, ang + rel, w, { y: p.y, s: MAN, ...o }); };
  return { scene, cam, S, g, pt, put, man, car: (k, u, d, ang, o = {}) => put(k, g(u, d, o.h ?? 0), ang, o), fly: (k, u, v, d, ang, o = {}) => { const p = pt(u, v, d), m = put(k, p, ang, o); m.group.updateMatrixWorld(true); m.group.position.add(p).sub(bodyBox(m.group).getCenter(V(0, 0, 0))); return m; }, dir, rel, gy, a };
}
Object.assign(H, { shot, canyon, air, lens, column, burst, blaze, muzzle, bullets, dust2: dust, haze, embers, sunburst, rocketTrail, streak, spr, flameTex, smokeTex, starTex, pick, K13: K, MAN13: MAN, CAR13: CAR, flatGround: () => setRelief(null) });
