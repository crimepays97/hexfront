// hero-defs10.js - the pictures of buildings with a bonus (Bene 25.12.2026: what a building brings is to be seen, not read): op<Building>, 960 x 600,
// rendered by show-new.mjs to public/img/op/<key>.webp. The house is the one that stands on the map; in front of it happens what holding it brings.
// Dev only. Arrangement, figures and colours chosen by the AI.
const A = window.__api, { THREE, V, R } = A, H = window.__hero;
const { fire, light } = H, SC = window.SCENES;
// the action is what has to be read on a picture of thumb size: houses a bit smaller, men and vehicles larger than on the map
const HOUSE = 0.66, MEN = 1.4;
const put = (scene, k, o = {}) => H.put(scene, k, { ...o, s: (o.s ?? 10) * (k === 'bmb' ? 1 : MEN) });
const soldier = (scene, x, z, ang, w, o = {}) => H.soldier(scene, x, z, ang, w, { ...o, s: (o.s ?? 10) * MEN });
const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
const cube = (scene, w, h, d, col, x, y, z, o = {}) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lam(col, o)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
const team = () => { A.current.own = '#4d7fc4'; A.current.enemy = '#9a5046'; };
const IDLE = { ex: { tg: 0, rc: 0 } }, AIM = { ex: { tg: 1, rc: 0.25 } };

const MOODS = {
  day: { sky: [[0, '#2f6f9e'], [0.12, '#8fc0d8'], [0.2, '#f3dcab'], [0.26, '#f8e6bd'], [1, '#b39a6c']], fog: '#e8d3a4', sun: '#fff0cc', at: V(-34, 46, 38), hemi: ['#d8ecff', '#a8885a', 1.0] },
  dusk: { sky: [[0, '#2a2352'], [0.1, '#8a4a68'], [0.19, '#f0955a'], [0.27, '#f8c27a'], [1, '#6a4a34']], fog: '#b47a5a', sun: '#ffc488', at: V(-44, 24, 30), hemi: ['#d8b8c8', '#5a3e2e', 0.95] },
};
function set(mood) {
  team(); const m = MOODS[mood], scene = A.base(m.sky, m.fog, 130, 460, m.sun, m.at, m.hemi);
  A.ground(scene, mood === 'night' ? { base: '#5e503c', dark: '#413526' } : { base: '#b8975c', dark: '#8a6d3e' });
  return scene;
}
/** The piece of the map editor at field units x 0.1 per model unit (the same as the units with s 10). Returns its box. */
function house(scene, a, { x = 0, z = 0, deg = 0, s = 7, k = 1 } = {}) {
  const g = window.__site.wholeItem({ a, x: 0, y: 0, r: deg, s, fl: undefined }, true);
  g.scale.setScalar(10 * k * HOUSE); g.position.set(x, 0, z); g.traverse((q) => { if (q.isMesh || q.isInstancedMesh) q.castShadow = q.receiveShadow = true; }); scene.add(g); g.updateMatrixWorld(true);
  const b = new THREE.Box3(); g.traverseVisible((q) => { if (q.isMesh && !q.isInstancedMesh) b.expandByObject(q); }); return b;
}
/** The camera in front of a house: the house fills the upper part, the action stands before it. */
function look(b, { side = 0.32, high = 0.55, far = 1, lift = 0.3, fov = 36 } = {}) {
  const w = b.max.x - b.min.x, h = b.max.y - b.min.y, cx = (b.min.x + b.max.x) / 2, d = Math.max(w * 1.05, h * 2, 23) * far;
  return A.camera(V(cx + d * side, h * high + d * 0.2, b.max.z + d), V(cx, h * lift, b.max.z - 3), fov);
}
const done = (scene, cam, tint = '#ffd8a0', tintA = 0.14, bloom = 0.3) => ({ scene, cam, grade: { tint, tintA, bloom, vig: 0.36 } });
const crate = (scene, x, z, s = 1.4, col = '#8a6a3e', y = 0) => { cube(scene, s, s * 0.8, s, col, x, y + s * 0.4, z); cube(scene, s * 1.04, s * 0.14, s * 1.04, '#5c4528', x, y + s * 0.4, z); };
const money = (scene, x, z, r, h, n) => { for (let i = 0; i < n; i++) { const a = R(0, 6.28), d = Math.sqrt(R(0, 1)) * r, y = R(0, Math.max(0.1, h * (1 - d / r))); const b = cube(scene, 1.1, 0.3, 0.55, i % 3 ? '#79b86a' : '#a4d090', x + Math.cos(a) * d, y + 0.16, z + Math.sin(a) * d * 0.7, { emissive: '#12300c' }); b.rotation.set(R(-0.3, 0.3), R(0, 3.1), R(-0.3, 0.3)); const band = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.31, 0.57), lam('#f4ead0')); b.add(band); } };
const ring = (scene, pts, step) => pts.forEach(([x, z, a, w], i) => soldier(scene, x, z, a, w, { s: 12, mv: step ? 60 : 0, ...(step ? IDLE : AIM), t: 1000 + i * 300 }));

SC.opHospital = () => { const scene = set('day'), b = house(scene, 'hospital'), f = b.max.z;
  put(scene, 'med', { s: 11, x: -6, z: f + 5, ang: 0.45 });
  for (const [x, z, a] of [[3.5, f + 7, 2.7], [7.6, f + 6, 3.4]]) soldier(scene, x, z, a, 'ak', { s: 13, ...IDLE, mv: 30 });
  // the sign of help, large on the roof
  for (const [w, h] of [[5.2, 1.6], [1.6, 5.2]]) cube(scene, w, h, 0.4, '#3fc25a', (b.min.x + b.max.x) / 2, b.max.y + 3, (b.min.z + b.max.z) / 2, { emissive: '#1f7a32' });
  return done(scene, look(b, { high: 0.62, lift: 0.5, far: 1.06 }), '#c8ffd8', 0.1); };

SC.opMarket = () => { const scene = set('day'), b = house(scene, 'supermarket', { k: 0.8 }), f = b.max.z;
  money(scene, 1.5, f + 6.5, 4.6, 3.4, 190); money(scene, -5.5, f + 8, 1.8, 1, 26);
  for (const [x, z, s] of [[-7, f + 4, 2], [-5.2, f + 3.4, 1.6], [8, f + 4.5, 2], [8.4, f + 6.4, 1.4]]) crate(scene, x, z, s); crate(scene, -6.4, f + 3.6, 1.4, '#7a5a34', 1.6);
  soldier(scene, -3.8, f + 7, 0.3, 'ak', { s: 13, ...IDLE }); soldier(scene, 6.4, f + 8, 2.9, 'ak', { s: 13, ...IDLE });
  light(scene, V(1.5, 6, f + 8), '#fff2b0', 26, 30);
  return done(scene, look(b, { far: 0.86, high: 0.75, lift: 0.2 })); };

SC.opDepot = () => { const scene = set('dusk'), b = house(scene, 'logistics', { k: 0.85 }), f = b.max.z;
  put(scene, 'med', { s: 11, x: 7, z: f + 3, ang: 1.9, mv: 90 });
  put(scene, 'hmr', { s: 11, x: -8, z: f + 6, ang: 1.15, mv: 120 }); A.smoke(scene, V(-10, 0.5, f + 2), { n: 9, r: 1.6, h: 3, color: '#caa878', op: 0.45, drift: -1 });
  ring(scene, [[-1.6, f + 8, 1.5, 'ak'], [1.4, f + 6, 1.6, 'gl'], [3.6, f + 9, 1.4, 'jav'], [-3.6, f + 4.6, 1.7, 'ak'], [0.4, f + 11, 1.55, 'snp']], true);
  for (const [x, z] of [[-12, f + 2], [-11, f + 3.6], [11.5, f + 5]]) crate(scene, x, z, 1.8);
  return done(scene, look(b, { far: 0.9, high: 0.7, lift: 0.22 }), '#ffc890', 0.18); };

SC.opInn = () => { const scene = set('dusk'), b = house(scene, 'caravanserai', { k: 0.85 }), f = b.max.z;
  fire(scene, V(0.4, 0.1, f + 8), 1.2); light(scene, V(0.4, 3, f + 8), '#ff9a30', 34, 26);
  ring(scene, [[-3.4, f + 8, 0.1, 'ak'], [4.2, f + 8.6, 3.0, 'gl'], [-6.6, f + 6, 0.6, 'jav'], [7.4, f + 6.4, 2.6, 'ak'], [1.6, f + 5.2, 4.4, 'snp'], [-2, f + 4.6, 5.0, 'ak']], false);
  for (const [x, z] of [[-10, f + 4], [10.4, f + 3.4], [9.2, f + 4.6]]) crate(scene, x, z, 1.7);
  return done(scene, look(b, { far: 0.96, high: 0.8, lift: 0.04 }), '#ffc080', 0.18, 0.42); };
