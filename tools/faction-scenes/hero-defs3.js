// hero-defs3.js - the four tactic strikes (Luftschlag, EMP, Gunship, Atombombe) as action scenes for the cards of the tactic choice (dev tool, not shipped).
// Same town, same look as the menu show (hero-defs2.js). Portrait frames: render with w=720 h=1080.
import { buildPlane } from '/gunship-fx.js';
const A = window.__api, { THREE, V, R } = A, H = window.__hero;
const { put, soldier, fire, flag, light, sunI } = H;
const SC = window.SCENES;
const SAND = { base: '#cbb184', dark: '#a68c60', rough: 0.35, size: 1600 }, SAND_DARK = { base: '#6a5d46', dark: '#3e362a', rough: 0.35, size: 1600 };
const town = (scene, o = {}) => { A.ground(scene, o.dark ? SAND_DARK : SAND); return A.desertCity(scene, o); };
const NIGHT = [[0, '#04060e'], [0.4, '#0d1630'], [0.58, '#27304e'], [0.64, '#4a3a4a'], [1, '#14141a']];
const DUSK = [[0, '#1a1840'], [0.3, '#5a3a68'], [0.46, '#d0607a'], [0.55, '#ff9a5a'], [0.6, '#ffd488'], [1, '#6a5238']];
const DAWN = [[0, '#2a4a86'], [0.32, '#8aa6c8'], [0.5, '#f0c8a0'], [0.58, '#ffe0b0'], [1, '#a89468']];
const SMOKE = '#1d1a18';
const BURN = (scene, x, z, s = 1.4) => { fire(scene, V(x, 0.3, z), s); light(scene, V(x, 3 * s, z), '#ff8a30', 6 * s, 40); };
const glow = (scene, p, s, c, o = 1) => A.sprite(scene, A.glowTex, p, s, c, o);
const puff = (scene, p, s, c, o = 0.7, add = false) => A.sprite(scene, A.puffTex, p, s, c, o, add);
const ring = (scene, x, z, r, th, col, op = 0.8, y = 0.15) => { const m = new THREE.Mesh(new THREE.RingGeometry(r - th, r, 96), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); scene.add(m); return m; };
const bolt = (scene, a, b, col = '#bfe8ff', n = 9, jit = 0.5, th = 0.05) => { let p = a.clone(); for (let i = 1; i <= n; i++) { const t = i / n, q = a.clone().lerp(b, t).add(i < n ? V(R(-jit, jit), R(-jit, jit) * 0.6, R(-jit, jit)) : V(0, 0, 0)); A.tracer(scene, p, q, col, th); p = q; } };
const plane = (scene, color, span, pos, yaw, bank = 0) => { const g = buildPlane(color), bx = new THREE.Box3().setFromObject(g), sz = bx.getSize(V(0, 0, 0)); g.scale.multiplyScalar(span / Math.max(sz.x, sz.z)); g.position.copy(pos); g.rotation.set(0, yaw, bank); g.traverse((m) => { if (m.isMesh) m.castShadow = true; }); scene.add(g); return g; };
const dome = (scene, p, r, col, op) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.position.copy(p); scene.add(m); return m; };

/* ---- Luftschlag: a bomber line walks its strikes down the street at golden hour ---- */
/** The camera with the horizon on the golden section, 38.2 % from the top (Bene 23.12.2026, V664): it looks only at the direction of `look`, the pitch follows from the lens. */
const gold = (pos, look, fov) => A.camera(pos, V(look.x, pos.y - Math.hypot(look.x - pos.x, look.z - pos.z) * 0.236 * Math.tan(fov * Math.PI / 360), look.z), fov);
SC.tacStrike = () => {
  const scene = A.base(DAWN, '#e8c9a0', 70, 480, '#ffd8a0', V(-50, 40, 30), ['#dfe8ff', '#b8996a', 1.0]); town(scene, { at: 2450 }); sunI(scene, 2.6, '#ffd8a0');
  [[-14, 23, -40], [2, 30, -64], [16, 21, -34]].forEach(([x, y, z]) => { put(scene, 'bmb', { x, y, z, ang: -1.57, mv: 100 }); A.trail(scene, V(x, y + 1, z + 260), V(x, y + 1, z + 4), { n: 50, r: 1.6, op: 0.3, head: '#ffffff' }); });
  [[0, -8], [-3, -22], [3.5, -38], [-1.5, -58]].forEach(([x, z], i) => { A.boom(scene, V(x, 0.4, z), 3.2 - i * 0.4); light(scene, V(x, 5, z), '#ff9a40', 10, 80); });
  [[3, 4, 0.6], [-2, -3, 0.8]].forEach(([x, z, s]) => BURN(scene, x, z, s));
  for (const [x, y, z] of [[-1.5, 12, -2], [2.5, 16, -14], [0.5, 9, -30]]) { A.sprite(scene, A.glowTex, V(x, y, z), 1.6, '#ffdf9a', 0.9); A.trail(scene, V(x, y + 14, z - 1), V(x, y, z), { n: 12, r: 0.25, head: '#ffcf80' }); } // bombs on the way down
  [[-3.6, 18, 1.5], [3.8, 14, 1.7], [-5, 8, 1.4]].forEach(([x, z, a]) => soldier(scene, x, z, a, 'ak', { ex: { tg: 0, rc: 0 }, mv: 40 }));
  put(scene, 'kol', { x: 1, z: 20, ang: 1.57, mv: 50 });
  return { scene, cam: gold(V(0.4, 1.5, 34), V(0, 6, -40), 58), grade: { tint: '#ffb060', tintA: 0.3, bloom: 0.5 } };
};

/* ---- EMP: a blue-white dome swallows the street, engines and lights die ---- */
SC.tacEmp = () => {
  const scene = A.base(NIGHT, '#0b1428', 30, 300, '#7aa8ff', V(-30, 50, 30), ['#4a6aa0', '#161c28', 1.3]); town(scene, { at: 2300, dark: true }); sunI(scene, 0.8, '#8aa8ff');
  const c = V(0, 0, -16);
  dome(scene, c, 22, '#7fd0ff', 0.09); dome(scene, c, 15, '#d8f4ff', 0.06); glow(scene, V(0, 1.2, -16), 9, '#a8e0ff', 0.45);
  ring(scene, 0, -16, 22, 0.5, '#bfeaff', 0.9); ring(scene, 0, -16, 16, 0.3, '#8fd8ff', 0.7); ring(scene, 0, -16, 28, 0.25, '#6fc0ff', 0.45);
  put(scene, 'mas', { x: 2.4, z: -6, ang: 1.55, mv: 0, ex: { rc: 0 } }); put(scene, 'kol', { x: -4, z: -22, ang: 1.5 }); put(scene, 'tgr', { x: 4.4, z: -24, ang: 1.7 }); put(scene, 'dro', { x: -3, y: 6, z: -12, ang: 1.9 });
  for (let i = 0; i < 9; i++) { const a = R(0, 6.28), d = R(3, 20), p = V(Math.cos(a) * d * 0.5, R(0.3, 9), -16 + Math.sin(a) * d); bolt(scene, p, p.clone().add(V(R(-4, 4), R(-3, 4), R(-4, 4))), '#bfe8ff', 6, 1.1, 0.045); }
  for (const [x, y, z] of [[2.4, 3.6, -6], [-4, 3, -22], [4.4, 2.2, -24]]) { bolt(scene, V(x, y, z), V(x + R(-2, 2), 0.2, z + R(-2, 2)), '#e8fbff', 6, 0.7, 0.05); glow(scene, V(x, y, z), 1.6, '#ffffff', 0.8); }
  [[-3.6, 6, 1.6], [3.4, 2, -1.5]].forEach(([x, z, a]) => soldier(scene, x, z, a, 'ak', { ex: { tg: 0, rc: 0 } }));
  light(scene, V(0, 6, -14), '#8fd8ff', 14, 90);
  return { scene, cam: gold(V(0.6, 1.3, 14), V(0, 4, -30), 64), grade: { tint: '#6aa8ff', tintA: 0.3, bloom: 0.4 } };
};

/* ---- Gunship: an orbiting heavy plane rakes the street with a stream of tracers at night ---- */
SC.tacGunship = () => {
  const scene = A.base(NIGHT, '#141a2c', 30, 300, '#7a96e0', V(-30, 50, 30), ['#5a6c9a', '#1c1814', 1.2]); town(scene, { at: 2400, dark: true }); sunI(scene, 0.6, '#8aa4ff');
  const pl = plane(scene, '#7b8490', 34, V(-14, 31, -62), 0.5, 0.2), muz = V(-7, 28, -60);
  glow(scene, muz, 3.5, '#ffcf80', 1); light(scene, muz, '#ffb060', 16, 70);
  for (let k = 0; k < 3; k++) for (let i = 0; i < 26; i++) { const t = i / 26, a = muz.clone().add(V(k * 1.6 - 1.6, 0, k * 0.6)), b = V(R(-4, 5), 0.3, -16 - t * 26 + R(-2, 2)); A.tracer(scene, a.clone().lerp(b, t * 0.9), a.clone().lerp(b, Math.min(1, t * 0.9 + 0.07)), i % 4 ? '#ffb36a' : '#ff7a44', 0.07); }
  for (let i = 0; i < 9; i++) { const x = R(-5, 5), z = R(-20, -44); A.boom(scene, V(x, 0.3, z), R(0.7, 1.4)); light(scene, V(x, 3, z), '#ff9a40', 5, 40); }
  BURN(scene, -3, -30, 1.8); BURN(scene, 4, -48, 1.6);
  [[-3.2, 10, -1.5], [3, 5, -1.7], [-1, 16, -1.4]].forEach(([x, z, a]) => soldier(scene, x, z, a, 'ak', { ex: { tg: 1, rc: 0.3 }, mv: 50 }));
  put(scene, 'tgr', { x: 3.6, z: 14, ang: 1.45, mv: 60 }); A.smoke(scene, V(0, 1, -34), { n: 12, r: 3, h: 16, color: SMOKE, op: 0.7, drift: 5 });
  return { scene, cam: gold(V(1, 1.6, 30), V(-4, 18, -40), 72), grade: { tint: '#4a70d8', tintA: 0.3, bloom: 0.6 } };
};

/* ---- Atombombe: the white flash, the shock front and the cloud over the town at dusk ---- */
SC.tacNuke = () => {
  const scene = A.base(DUSK, '#e8a070', 50, 560, '#ffcf90', V(-30, 30, -90), ['#f0c8a8', '#5a4030', 1.1]); town(scene, { at: 2500 }); sunI(scene, 1.6, '#ffb070');
  const c = V(0, 0, -260), K = 0.72; // the whole cloud fits under the upper edge, the horizon being on the golden section (V664)
  glow(scene, V(0, 30 * K, -260), 70 * K, '#ffffff', 0.9); glow(scene, V(0, 30 * K, -260), 150 * K, '#ff9a3a', 0.5); glow(scene, V(0, 10, -260), 260 * K, '#ff7a20', 0.28);
  for (let i = 0; i < 14; i++) puff(scene, V(R(-5, 5) * K, i * 6.5 * K, -260 + R(-4, 4)), (R(26, 38) - i * 0.6) * K, i < 4 ? '#ff9a3a' : '#7a4a34', 0.85); // the stem, glowing at its foot
  for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.28, r = R(38, 62); puff(scene, V(Math.cos(a) * r * K, (95 + Math.sin(a * 2) * 6 + R(-6, 6)) * K, -260 + Math.sin(a) * r * 0.55), R(38, 58) * K, i % 3 ? '#8a4a2c' : '#d88a50', 0.9); } // the cap
  for (let i = 0; i < 10; i++) puff(scene, V(R(-30, 30) * K, R(98, 125) * K, -260 + R(-12, 12)), R(34, 52) * K, '#4a2a20', 0.85);
  ring(scene, 0, -260, 150, 5, '#ffe0b0', 0.55); ring(scene, 0, -260, 110, 3, '#ffffff', 0.5);
  for (let i = 0; i < 22; i++) A.smoke(scene, V(R(-60, 60), 0.5, -260 + R(-30, 30)), { n: 6, r: 6, h: 10, color: '#3a2a22', op: 0.7, drift: 6 });
  light(scene, V(0, 30, -60), '#ffb060', 60, 400);
  [[-3.4, 20, 0.2], [3.6, 16, -0.3], [-5, 10, 0.4], [1.5, 26, 0]].forEach(([x, z, a]) => soldier(scene, x, z, a - 1.57, 'ak', { ex: { tg: 0, rc: 0 }, mv: 0 }));
  put(scene, 'kol', { x: 0.6, z: 6, ang: 1.57 }); flag(scene, -4.4, 2, 8, '#6f747c', 1);
  return { scene, cam: gold(V(0.3, 1.5, 36), V(0, 52, -260), 66), grade: { tint: '#ff9050', tintA: 0.3, bloom: 0.4 } };
};
