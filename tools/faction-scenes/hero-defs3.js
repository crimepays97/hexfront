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

/* ---- Atombombe (Bene 27.12.2026, the old one of soft blots looked cheap): the real mushroom cloud of the game (nuke-look.js) towers over the end of the street, the men run from it.
   The horizon lies on the lower golden section, so the cloud has the upper two thirds. tacNuke: the tactic choice, upright; wideNuke: the wiki and the unit bar (show-new.mjs). ---- */
const toned = (o) => { o.mesh.material.fragmentShader = o.mesh.material.fragmentShader.replace(/\}\s*$/, '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'); return o; };
const nukeScene = (wide) => {
  const { mushroom, ring: vapour } = window.__site, scene = A.base([[0, '#0e0a14'], [0.2, '#2a1420'], [0.38, '#7a2c1e'], [0.5, '#e07030'], [0.56, '#ffc070'], [1, '#2a1a12']], '#b45a2c', 40, 640, '#ffa050', V(-6, 40, -120), ['#d88a68', '#3a241a', 1.0]);
  town(scene, { at: 2500 }); sunI(scene, 3.6, '#ffa050'); const B = V(0, 0, -300), Rn = wide ? 73 : 72, T = 5.2;
  for (const o of [toned(mushroom(Rn, 3.1)), toned(vapour(Rn, 2.2))]) { o.set(T); o.mesh.position.add(B); scene.add(o.mesh); }
  glow(scene, V(0, 60, -345), 330, '#ff7024', 0.55); glow(scene, V(0, 10, -330), 230, '#ffb860', 0.6);
  light(scene, V(0, 14, -26), '#ff9a48', 90, 70); light(scene, V(0, 5, 27), '#ff9a60', 5, 14);
  const men = wide ? [[-2.5, 19, 1.35], [2.3, 17, 1.75], [-4.6, 11, 1.5], [4.8, 9, 1.6], [0.4, 8, 1.55]] : [[-1.7, 21, 1.4], [1.6, 18, 1.75], [-3.4, 12, 1.5], [3.6, 9, 1.6], [0.2, 6, 1.55]];
  men.forEach(([x, z, a], i) => { const m = soldier(scene, x, z, a, 'ak', { ex: { tg: 0, rc: 0 }, mv: 95 + i * 13 }); m.group.rotation.x += 0.1; });
  put(scene, 'hmr', { x: wide ? 6.4 : 3.1, z: wide ? 13 : 13.5, ang: 1.45, mv: 80 });
  for (let i = 0; i < 90; i++) A.sprite(scene, A.glowTex, V(R(-12, 12), R(0.3, 13), R(-24, 24)), R(0.05, 0.2), '#ffb050', 0.9); // sparks in the air
  for (let i = 0; i < 26; i++) puff(scene, V(R(-9, 9), R(0, 1.6), R(-70, -30)), R(5, 10), i % 2 ? '#d07a40' : '#8a4a2a', 0.4); // dust runs down the street
  const fov = wide ? 50 : 52, pos = V(0.2, 1.5, 30); return { scene, cam: A.camera(pos, V(0, pos.y + 330 * 0.236 * Math.tan(fov * Math.PI / 360), -300), fov), grade: { tint: '#ff8038', tintA: 0.16, bloom: 0.4 } };
};
SC.tacNuke = () => nukeScene(false);
SC.wideNuke = () => nukeScene(true);
