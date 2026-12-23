// hero-defs4.js - three more scenes behind the main menu (Bene 22.12.2026, V587), built from the models of the game: cartel11 the boss's pool party at the hacienda,
// freedom11 the rebels gather in front of their tunnel, cartel12 the smuggler runs through the desert town, one hand in his bag. Rendered by show-new.mjs, dev only.
const A = window.__api, { THREE, V, R } = A, H = window.__hero;
const { put, soldier, at, fire, flag, light, sunI } = H, SC = window.SCENES;
const fac = (own) => { A.current.own = own; A.current.enemy = '#6f747c'; };
/** Points an arm (0 = right, 1 = left) along `dir` in the man's own frame: x ahead, y up, z to his right; `fore` the forearm. */
function arm(o, i, dir, fore = dir) {
  const a = o.dyn.arms[i], dn = V(0, -1, 0), d = V(...dir).normalize();
  a.s.quaternion.setFromUnitVectors(dn, d); a.e.quaternion.setFromUnitVectors(dn, V(...fore).normalize().applyQuaternion(a.s.quaternion.clone().invert())); o.group.updateMatrixWorld(true);
}
/** Where the hand of an arm is in the world. */
const hand = (o, i) => { const v = V(0, 0, 0); let n = 0; o.dyn.arms[i].e.traverse((m) => { if (!m.isMesh || !m.geometry?.attributes?.position) return; const p = m.geometry.attributes.position; let lo = 1e9; for (let j = 0; j < p.count; j++) lo = Math.min(lo, p.getY(j)); for (let j = 0; j < p.count; j++) if (p.getY(j) < lo + 0.004) { v.add(V(p.getX(j), p.getY(j), p.getZ(j)).applyMatrix4(m.matrixWorld)); n++; } }); return v.divideScalar(n || 1); };
Object.assign(H, { arm, hand }); // also for hero-defs5.js
const mesh = (scene, g, col, p, o = {}) => { const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: col, ...o })); m.position.copy(p); m.castShadow = true; m.receiveShadow = true; scene.add(m); return m; };
const bottle = (scene, p, col = '#2f6b3a') => { mesh(scene, new THREE.CylinderGeometry(0.07, 0.07, 0.34, 8), col, p.clone().add(V(0, 0.12, 0))); mesh(scene, new THREE.CylinderGeometry(0.028, 0.04, 0.2, 8), col, p.clone().add(V(0, 0.38, 0))); };
const bill = (scene, p, s = 1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.34 * s, 0.15 * s), new THREE.MeshLambertMaterial({ color: R(0, 1) < 0.5 ? '#5fae6a' : '#8cc98c', emissive: '#1c3a20', side: THREE.DoubleSide })); m.position.copy(p); m.rotation.set(R(0, 3), R(0, 3), R(0, 3)); scene.add(m); };

/* the pool party: the hacienda of the game, string lights, the boss in the middle with a bottle raised */
SC.cartel11 = () => { fac('#3b3b44');
  const scene = A.base([[0, '#160b30'], [0.28, '#4a1f60'], [0.44, '#c04a72'], [0.54, '#ff9050'], [0.62, '#ffcf7a'], [1, '#2a1a12']], '#a8606a', 70, 420, '#ffb070', V(40, 34, 60), ['#ffc8c0', '#4a2c20', 1.0]);
  sunI(scene, 1.7, '#ffb888'); A.ground(scene, { base: '#a3825a', dark: '#6a4c30', rough: 0, size: 900 }); A.ridge(scene, -330, 46, '#4a1c3a', 700);
  const K = 0.068, KIT = 0.0115, w = new THREE.Group(), nop = new Proxy({}, { get: () => () => {} }), mats = new Map(); // K: world units per unit of the building kit; KIT: its size in the game (the grain of the high-quality mode needs it)
  const { buildHq, parts } = window.__site; buildHq('cartel', { P: parts(KIT), g: w, A: '#c9a24a', tm: 0, S: KIT, mat: (c) => mats.get(c) ?? mats.set(c, new THREE.MeshLambertMaterial(c === 'vc' ? { vertexColors: true } : { color: c })).get(c), fx: nop, machine: () => {} });
  w.scale.setScalar(K / KIT); w.rotation.y = -Math.PI / 2; w.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); scene.add(w); A.BASES.push(w); // the house at the back, the pool towards the camera
  { // the great gate of the headquarters stands right before this camera: take its towers and arch out of the picture (estate frame x > 96, |y| < 75, above the ground)
    w.updateMatrixWorld(true); const v = V(0, 0, 0), c = V(0, 0, 0);
    w.traverse((m) => { if (!m.isMesh) return; const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(), p = g.attributes.position;
      for (let i = 0; i + 2 < p.count; i += 3) { c.set(0, 0, 0); for (let j = 0; j < 3; j++) c.add(v.fromBufferAttribute(p, i + j).applyMatrix4(m.matrixWorld)); c.divideScalar(3); if (c.z / K > 96 && Math.abs(c.x / K) < 75 && c.y / K > 3) for (let j = 0; j < 3; j++) p.setXYZ(i + j, 0, 0, 0); }
      m.geometry = g; }); }
  const P = (x, y, z = 0) => V(-y * K, z * K, x * K); // the estate's own frame (x to the gate, y along the house) -> world
  const guest = (x, y, a, wp, arms = [], o = {}) => { const p = P(x, y, 2.4), m = soldier(scene, p.x, p.z, a, wp, { y: p.y, ex: { tg: 0, rc: 0 }, ...o }); arms.forEach((q, i) => q && arm(m, i, ...q)); return m; };
  const UP = [[0.15, 1, 0.25]], UPL = [[0.15, 1, -0.25]], TOAST = [[0.7, 0.35, 0.1], [0.5, 1, 0]], HIP = [[-0.25, -1, -0.5], [0.3, -0.6, 0.7]];
  const boss = guest(74, 24, 1.62, 'bos', [null, [[0.25, 0.95, -0.35]]]); bottle(scene, hand(boss, 1), '#d8b23c');
  const crowd = [[60, 48, 1.9, 'sic', [null, TOAST]], [58, -30, 1.2, 'sic', [null, UPL]], [50, -64, 0.8, 'uzi', [null, UPL]], [42, 68, 2.2, 'uzi', [null, UPL]], [76, 76, 2.3, 'uzi', [null, TOAST]], [66, -84, 0.7, 'sic', [null, TOAST]], [78, -58, 0.9, 'uzi', [null, UPL]],
    [20, -56, 0.6, 'uzi', [null, UPL]], [10, 56, 2.7, 'uzi', [null, UPL]], [-40, -58, 1.2, 'sic', [null, TOAST]], [-46, 40, 1.9, 'uzi', [null, UPL]], [-66, -14, 1.5, 'uzi', [null, TOAST]], [-70, 18, 1.6, 'sic', [null, UPL]]];
  crowd.forEach(([x, y, a, wp, ar], i) => { const m = guest(x, y, a, wp, ar, i % 3 === 0 ? { mv: 30 } : {}); m.group.rotation.z = (i % 2 ? 1 : -1) * 0.05; m.group.updateMatrixWorld(true); bottle(scene, hand(m, 1), ['#2f6b3a', '#7a3a1c', '#c8dfe6'][i % 3]); });
  // men in the water: only head, shoulders and raised arms show
  for (const [x, y, a] of [[-10, -18, 1.3], [8, 14, 1.9], [-30, 12, 1.5]]) { const p = P(x, y, -14), m = soldier(scene, p.x, p.z, a, 'uzi', { y: p.y, ex: { tg: 0, rc: 0 } }); arm(m, 1, [0.1, 1, -0.5]); }
  light(scene, P(-15, 0, 14), '#4fe0f0', 4, 14); light(scene, P(-70, -60, 40), '#ff5ab0', 5, 14); light(scene, P(-70, 60, 40), '#ffb050', 6, 14); light(scene, P(70, -60, 44), '#ffb050', 4, 14); light(scene, P(100, 30, 44), '#ffd8a0', 5, 14);
  for (const [x0, y0, x1, y1] of [[-60, -150, -60, 150], [28, -150, -60, 0], [28, 150, -60, 0]]) for (let i = 0; i <= 22; i++) { const t = i / 22, p = P(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 78 - Math.sin(t * Math.PI) * 18); A.sprite(scene, A.glowTex, p, 0.5, ['#ffd070', '#ff6ab0', '#6ae0ff', '#ffe8b0'][i % 4], 0.95); A.sprite(scene, A.glowTex, p, 0.13, '#ffffff', 1); }
  for (let i = 0; i < 90; i++) bill(scene, P(R(-60, 96), R(-110, 110), R(8, 100)));
  for (const [x, y, z] of [[-240, -130, 210], [-260, 60, 250], [-230, 190, 190]]) { const c = P(x, y, z), col = ['#ff5a9a', '#ffc850', '#6ae0ff'][Math.abs(y) % 3]; for (let i = 0; i < 46; i++) { const a = R(0, 6.28), e = Math.acos(R(-1, 1)), r = R(2.4, 5), q = c.clone().add(V(Math.cos(a) * Math.sin(e) * r, Math.cos(e) * r, Math.sin(a) * Math.sin(e) * r)); A.sprite(scene, A.glowTex, q, 0.7, col, 0.95); } A.sprite(scene, A.glowTex, c, 12, col, 0.35); }
  return { scene, cam: A.camera(P(168, -34, 78), P(0, -4, 34), 42), grade: { tint: '#ff8a70', tintA: 0.22, bloom: 0.28 } }; };

/* the gathering: the big tunnel exit of the game, the fighters stand before it with raised fists and flags at sunrise */
SC.freedom11 = () => { fac('#d8382f');
  const scene = A.base([[0, '#28406a'], [0.3, '#8a7a9a'], [0.46, '#f0a070'], [0.55, '#ffd08a'], [0.62, '#fff0c8'], [1, '#8a7450']], '#e8b888', 60, 420, '#ffc890', V(-36, 26, 50), ['#d8e0ff', '#8a6a44', 1.0]);
  A.ground(scene, { base: '#b0925e', dark: '#7a5f38', rough: 0.35, size: 1100 }); H.sunDisc(scene, V(46, 24, -400), 70, '#fff0c8'); A.ridge(scene, -360, 60, '#a87a6a', 800); A.ridge(scene, -260, 30, '#8a6450', 700, 60);
  A.place(scene, 'tex', { s: 24, x: 0, z: -9, ang: 1.57 }); light(scene, V(0, 4, -8), '#ff9a50', 10, 26);
  A.box(scene, 1.9, 0.8, 1.5, '#7a5c34', 0.3, 0, 0.6, 0.12); A.box(scene, 1.3, 0.7, 1.1, '#8a6a3c', 0.25, 0.8, 0.5, -0.1); // the speaker's crates
  const lead = soldier(scene, 0.25, 0.5, 1.72, 'gue', { y: 1.5, ex: { tg: 0, rc: 0 } }); arm(lead, 1, [0.1, 1, -0.12]);
  const men = [[-2.9, 2.6, 'gue', 1], [-4.9, 1.0, 'rsn'], [-5.0, 4.4, 'rkt'], [-7.0, 2.8, 'gue', 1], [-7.2, 6.2, 'mol', 1], [-3.4, 6.0, 'gue', 1], [-9.2, 4.6, 'gue'], [3.4, 2.4, 'mol', 1], [5.4, 0.8, 'gue'], [5.0, 4.2, 'gue', 1], [7.4, 2.6, 'rkt'], [7.0, 6.0, 'rsn'], [3.0, 6.2, 'gue', 1], [9.6, 4.4, 'gue', 1], [-2.4, -2.4, 'grb'], [2.8, -2.6, 'gue', 1], [-0.6, -6.4, 'gue'], [1.4, -7.6, 'gue']];
  men.forEach(([x, z, w, f], i) => { const to = Math.atan2(0.5 - z, 0.25 - x), a = z < -2 ? 1.57 : 1.57 + Math.atan2(Math.sin(to - 1.57), Math.cos(to - 1.57)) * (z > 5 ? 0.62 : 0.5) , m = soldier(scene, x, z, a, w, { ex: { tg: 0, rc: 0 }, ...(z < -6 ? { mv: 50 } : {}) }); if (f) arm(m, 1, [0.12, 1, -0.12 - (i % 3) * 0.08]); });
  put(scene, 'gur', { x: -13.2, z: 5.6, ang: 0.85 }); put(scene, 'gur', { x: 13.6, z: 5.2, ang: 2.3 }); put(scene, 'tec', { x: 17, z: -6, ang: 2.2 }); put(scene, 'pkr', { x: -18, z: -8, ang: 0.95 });
  flag(scene, -9.4, -4, 9.0, '#c23028', 1.1); flag(scene, 9.4, -4, 9.4, '#c23028', 1.1); flag(scene, -3.6, 1.4, 6.6, '#c23028', 0.7); flag(scene, 6.2, 1.6, 6.4, '#c23028', 0.7);
  H.sandbags(scene, -13.5, 9.6, 4, 0.3, '#a08a5c'); H.sandbags(scene, 9.6, 10.6, 4, -0.3, '#a08a5c'); fire(scene, V(-9.6, 0, 8.2), 0.5, false); light(scene, V(-9.6, 2, 8.6), '#ff8a30', 6, 16);
  for (let i = 0; i < 16; i++) A.rock(scene, R(-26, 26), R(-24, -14), R(0.6, 2.2), '#8a7250'); for (let i = 0; i < 40; i++) A.sprite(scene, A.glowTex, V(R(-13, 13), R(0.6, 9), R(-6, 11)), R(0.12, 0.35), '#ffb050', 0.85);
  return { scene, cam: A.camera(V(-3.2, 3.6, 17.2), V(0.2, 3.0, -5), 42), grade: { tint: '#ffa860', tintA: 0.28, bloom: 0.42 } }; };

/* the runner (on the right: the buttons of the menu cover the middle): the smuggler sprints down the street of the desert town towards us, one hand in the bag at his side, money flies out behind him */
SC.cartel12 = () => { fac('#3b3b44');
  const scene = A.base([[0, '#27406e'], [0.3, '#7a82a8'], [0.46, '#f0b284'], [0.55, '#ffd69a'], [0.6, '#fff0cc'], [1, '#9a8660']], '#f0cfa0', 60, 420, '#ffd49a', V(-40, 34, 46), ['#d8e4ff', '#9a8058', 1.0]);
  A.ground(scene, { base: '#cbb184', dark: '#a68c60', rough: 0.35, size: 1600 }); A.desertCity(scene, { at: 2500 });
  const a = 1.2, s = soldier(scene, 2.75, 18, a, 'smu', { ex: { tg: 0, rc: 0 }, mv: 175, n: 47 });
  s.dyn.wg.scale.setScalar(0.0001); // no gun: his hands are busy
  arm(s, 1, [-0.25, -0.62, -0.72], [0.5, -0.85, 0.1]); arm(s, 0, [0.6, -0.7, 0.35], [0.95, 0.3, -0.05]);
  const hnd = hand(s, 1), F = V(Math.cos(a), 0, Math.sin(a)), bag = new THREE.Group(); // the open shoulder bag his hand is in
  const bx = (w, h, d, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: c })); m.position.set(x, y, z); m.castShadow = true; bag.add(m); return m; };
  bx(1.25, 0.72, 0.5, '#5d6a4c', 0, -0.42, 0); bx(1.3, 0.1, 0.56, '#414b36', 0, -0.05, 0); bx(1.1, 0.06, 0.38, '#1c1f18', 0, 0.005, 0); bx(0.4, 0.3, 0.06, '#414b36', 0, -0.45, 0.28);
  bx(1.25, 0.05, 0.42, '#5d6a4c', 0, 0.16, -0.42).rotation.x = -0.9; bx(0.1, 0.74, 0.52, '#414b36', 0.4, -0.42, 0); bx(0.1, 0.74, 0.52, '#414b36', -0.4, -0.42, 0); // the open lid, two bands
  for (let i = 0; i < 7; i++) { const m = bx(0.32, 0.02, 0.15, i % 2 ? '#6ec47a' : '#9edc9a', R(-0.42, 0.42), R(0.02, 0.16), R(-0.12, 0.12)); m.rotation.set(R(-0.5, 0.5), R(0, 3), R(-0.9, 0.9)); }
  bag.scale.setScalar(0.62); bag.position.copy(hnd).add(V(0, 0.1, 0)); bag.rotation.set(0.0, -a, 0.12); scene.add(bag);
  const sh = s.box.getCenter(V(0, 0, 0)).setY(s.box.max.y * 0.8), strap = (p, q) => { const d = q.clone().sub(p), m = mesh(scene, new THREE.CylinderGeometry(0.035, 0.035, d.length(), 5), '#3a3226', p.clone().addScaledVector(d, 0.5)); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); };
  strap(bag.position.clone().addScaledVector(F, 0.34), sh.clone().addScaledVector(F, 0.12)); strap(bag.position.clone().addScaledVector(F, -0.34), sh.clone().addScaledVector(F, -0.2));
  for (let i = 0; i < 46; i++) { const t = Math.pow(R(0, 1), 1.3); bill(scene, bag.position.clone().addScaledVector(F, -0.7 - t * 13).add(V(R(-1, 1) * (0.5 + t * 3), R(-0.5, 1.6) + t * 2.4, 0))); }
  A.smoke(scene, V(2.3, 0.25, 15.6), { n: 9, r: 0.8, h: 1, color: '#e2cba0', op: 0.4, drift: 0 }); A.smoke(scene, V(1.6, 0.3, 11), { n: 9, r: 1.6, h: 1.6, color: '#e2cba0', op: 0.35, drift: 0 });
  light(scene, V(1.6, 3.2, 21.5), '#ffd9a0', 14, 14);
  const t1 = put(scene, 'tgr', { x: -2.4, z: -20, ang: 1.5, mv: 90 }); A.current.own = '#e2ae1c'; // the pursuers far behind
  for (const [x, z] of [[1.2, -8], [-4.6, -11], [3.0, -16]]) { const m = soldier(scene, x, z, 1.55, 'eli', { ex: { tg: 1, rc: 0.4 }, mv: 80 }); if (x > 0) A.flash(scene, at(m, 1.5, 1.6), V(0, 0, 1), 0.8); }
  A.tracer(scene, V(1.2, 1.9, -4), V(1.5, 2.3, 8), '#fff1a8', 0.03); A.tracer(scene, V(3.0, 1.9, -10), V(-1.2, 2.5, 6), '#fff1a8', 0.03); A.smoke(scene, V(-2.4, 0.5, -24), { n: 10, r: 3, h: 3, color: '#e2cba0', op: 0.45, drift: 0 });
  return { scene, cam: A.camera(V(1.5, 1.2, 24.6), V(-0.1, 1.95, 12), 30), grade: { tint: '#ffb060', tintA: 0.26, bloom: 0.4 } }; };
