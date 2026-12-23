// hero-defs7.js - the pictures behind the three branches of Nunca Voltar's research tree (Bene 23.12.2026): resScrap (the men take scrap from wrecks),
// resTunnel (fighters before their tunnel), resGuer (a few guerrillas in the jungle). Dev only, rendered by show-new.mjs (names res*) to public/textures/research.
// The column of the tree is about 415 x 480 and the cards lie over its lower part: the action stands between 15 % and 45 % of the height and in the middle half.
const A = window.__api, { THREE, V, R } = A, H = window.__hero;
const { put, soldier, fire, light, sunI, arm, hand } = H, SC = window.SCENES;
const fac = () => { A.current.own = '#d8382f'; A.current.enemy = '#6f747c'; };
const IDLE = { ex: { tg: 0, rc: 0 } };
const mat = (col, o = {}) => new THREE.MeshLambertMaterial({ color: col, ...o });
const mesh = (scene, geo, col, p, o = {}) => { const m = new THREE.Mesh(geo, mat(col, o)); m.position.copy(p); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
/** The camera of all three: the horizon on the golden section (V664), the eye low, so that the men stand above it, in the upper part of the picture. */
const view = (eye = 0.9, dist = 13) => A.camera(V(0, eye, dist), V(0, eye - dist * GOLD40, 0), 40);
/** A man on one knee (hips and knees as in the other scenes). */
const kneel = (m, { lean = 0.32, nod = 0.25 } = {}) => {
  const d = m.dyn; for (const l of d.legs) { const i = l.side > 0 ? 0 : 1; l.hip.rotation.set(0, 0, [1.5, 0.1][i], 'YXZ'); l.knee.rotation.set(0, 0, -[1.5, 1.62][i]); l.foot.rotation.set(0, 0, 0); }
  d.pel.rotation.set(0, 0, 0); d.pel.position.set(0, 4.4 * d.S, 0); d.up.rotation.set(0, 0, -lean); d.hd.rotation.set(0, 0, -nod); m.group.updateMatrixWorld(true); return m; };
const noGun = (m) => { m.dyn.wg?.scale.setScalar(0.0001); return m; };
/** A torn steel plate. */
const plate = (scene, p, w, h, col, rx = 0, ry = 0, rz = 0) => { const m = mesh(scene, new THREE.BoxGeometry(w, h, 0.07), col, p); m.rotation.set(rx, ry, rz); return m; };
const sparks = (scene, p, n = 34, r = 0.7) => { A.sprite(scene, A.glowTex, p, r * 1.6, '#ffd080', 0.95); A.sprite(scene, A.glowTex, p, r * 0.5, '#ffffff', 1); for (let i = 0; i < n; i++) A.sprite(scene, A.glowTex, p.clone().add(V(R(-r, r), R(-r * 0.6, r), R(-r, r))), R(0.05, 0.14), i % 3 ? '#ffb040' : '#fff0c0', 1); };

/** A burnt wreck is nearly black: rust and grey steel come up, so that its shape reads in the small column. */
const rusty = (g) => { let n = 0; g.traverse((m) => { if (!m.isMesh || !m.material) return; const list = (Array.isArray(m.material) ? m.material : [m.material]).map((x) => { const c = x.clone(), t = new THREE.Color(['#a4603a', '#7a5a46', '#8a8478', '#b07448'][n++ % 4]); if (c.color) c.color.lerp(t, 0.55); if (c.emissive) c.emissive.set('#241208'); return c; }); m.material = Array.isArray(m.material) ? list : list[0]; }); return g; };

/* ---------- scrap and workshop: wrecks, a man who cuts, two who carry and gather ---------- */
SC.resScrap = () => { fac();
  const scene = A.base([[0, '#3a4a66'], [0.04, '#8a7a80'], [0.09, '#e0a070'], [0.13, '#ffd098'], [1, '#8a6a48']], '#d8a880', 50, 300, '#ffc890', V(-30, 26, 36), ['#d8dcf0', '#8a6a48', 1.05]);
  sunI(scene, 3.0, '#ffd8a0'); A.ground(scene, { base: '#a8885c', dark: '#6a5436', rough: 0.25, size: 700 });
  rusty(A.wreckOf(scene, 'kol', { x: -3.3, z: -3.2, ang: 0.45, s: 11, seed: 0.62 }));
  rusty(A.wreckOf(scene, 'hmr', { x: 3.5, z: -1.8, ang: 2.5, s: 11, seed: 0.21 }));
  rusty(A.wreckOf(scene, 'nar', { x: 1.0, z: -9, ang: 1.1, s: 11, seed: 0.8 })); rusty(A.wreckOf(scene, 'kol', { x: 10, z: -15, ang: 2.0, s: 11, seed: 0.33 })); rusty(A.wreckOf(scene, 'tgr', { x: -10, z: -13, ang: 1.3, s: 11, seed: 0.47 }));
  light(scene, V(-1, 5, 2), '#ffe0b8', 9, 22); light(scene, V(4, 4, 1), '#ffd0a0', 6, 16); A.smoke(scene, V(-3.6, 2.2, -3.4), { n: 14, r: 1.1, h: 7, op: 0.55, drift: 2 }); A.smoke(scene, V(9.6, 2.0, -15), { n: 12, r: 1.6, h: 10, op: 0.45, drift: 3 });
  // the man with the cutting torch at the hull of the left wreck
  { const m = kneel(noGun(soldier(scene, -1.2, -0.6, 2.55, 'grb', { s: 13, ...IDLE }))); arm(m, 0, [0.85, -0.25, 0.1], [0.95, -0.2, -0.2]); arm(m, 1, [0.75, -0.4, -0.25], [0.95, -0.15, 0.1]);
    const tip = hand(m, 0).lerp(hand(m, 1), 0.5).add(V(-0.45, -0.02, -0.3)); sparks(scene, tip, 46, 0.62); light(scene, tip.clone().add(V(0.3, 0.4, 0.4)), '#ffb050', 5, 7); }
  // one carries a plate away on both arms
  { const m = noGun(soldier(scene, 0.85, 0.3, 1.9, 'gue', { s: 13, mv: 55, ...IDLE })); arm(m, 0, [0.55, -0.55, 0.2], [0.95, 0.15, -0.15]); arm(m, 1, [0.55, -0.55, -0.2], [0.95, 0.15, 0.15]);
    const c = hand(m, 0).lerp(hand(m, 1), 0.5); plate(scene, c.clone().add(V(0, 0.14, 0)), 1.5, 0.95, '#8a5a3c', -1.25, 0.3, 0.12); plate(scene, c.clone().add(V(0.05, 0.25, 0.02)), 1.0, 0.7, '#6f7468', -1.2, -0.4, -0.2); }
  // one bends to pick up a gear at the right wreck
  { const m = noGun(soldier(scene, 2.35, 0.6, 0.75, 'mol', { s: 13, ...IDLE })); const d = m.dyn; d.up.rotation.set(0, 0, -0.95); d.hd.rotation.set(0, 0, 0.45); m.group.updateMatrixWorld(true);
    arm(m, 0, [0.45, -0.9, 0.15], [0.3, -0.95, 0]); arm(m, 1, [0.45, -0.9, -0.15], [0.3, -0.95, 0]);
    const g = hand(m, 0).add(V(0, -0.15, 0)), t = mesh(scene, new THREE.TorusGeometry(0.27, 0.09, 8, 14), '#7a6a5a', g); t.rotation.set(0.5, 0.7, 0); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; mesh(scene, new THREE.BoxGeometry(0.1, 0.1, 0.1), '#7a6a5a', g.clone().add(V(Math.cos(a) * 0.36 * Math.cos(0.7), Math.sin(a) * 0.36, -Math.cos(a) * 0.36 * Math.sin(0.7)))); } }
  // the haul: a pile of plates, pipes and wheels in front
  for (let i = 0; i < 26; i++) plate(scene, V(R(-1.4, 0.6), R(0.05, 0.4), R(1.4, 2.6)), R(0.3, 0.8), R(0.2, 0.55), ['#8a5a3c', '#6f7468', '#a0704a', '#54504a'][i % 4], R(-1.6, -1.2), R(-0.6, 0.6), R(0, 3));
  for (let i = 0; i < 34; i++) A.rock(scene, R(-5, 5), R(2.4, 9), R(0.05, 0.13), ['#6a4a36', '#706a60', '#8a5a3c'][i % 3]);
  for (let i = 0; i < 12; i++) { const m = mesh(scene, new THREE.CylinderGeometry(0.06, 0.06, R(0.6, 1.6), 8), ['#8a5a3c', '#77756c'][i % 2], V(R(-4.2, 4.2), 0.08, R(1.6, 6.5))); m.rotation.set(1.57, 0, R(0, 3.1)); }
  for (let i = 0; i < 7; i++) { const m = mesh(scene, new THREE.TorusGeometry(R(0.14, 0.24), 0.06, 8, 12), '#7a6a58', V(R(-3.8, 3.8), 0.07, R(1.8, 6))); m.rotation.x = -1.57; }
  for (const [x, z] of [[-2.6, 2.4], [3.2, 3.2], [-3.8, 5.6]]) { const t = mesh(scene, new THREE.TorusGeometry(0.4, 0.17, 10, 18), '#242220', V(x, 0.18, z)); t.rotation.x = -1.57; }
  return { scene, cam: view(), grade: { tint: '#ffb070', tintA: 0.2, bloom: 0.4 } }; };

/* ---------- tunnels and deception: fighters come out of the big exit at night, one with a lantern waves them on ---------- */
SC.resTunnel = () => { fac();
  const scene = A.base([[0, '#141e36'], [0.05, '#2c3a5c'], [0.11, '#8a6070'], [0.13, '#d88a68'], [1, '#4a3a2c']], '#6a5668', 40, 240, '#8aa0d8', V(-24, 30, 30), ['#8a98c8', '#4a3a2a', 1.0]);
  sunI(scene, 1.7, '#a8b8f0'); A.ground(scene, { base: '#8a7250', dark: '#4a3a26', rough: 0.3, size: 700 });
  A.place(scene, 'tex', { s: 15, x: 0, z: -5.2, ang: 1.57 });
  light(scene, V(0, 1.6, -5.4), '#ff9a40', 14, 12); light(scene, V(0, 2.8, -1.6), '#ffb060', 7, 14); A.sprite(scene, A.glowTex, V(0, 1.2, -5.8), 3.4, '#ff8a30', 0.55);
  light(scene, V(0, 4.2, 5), '#ffd8b0', 9, 18); light(scene, V(-4.5, 2.6, 2), '#b8c8ff', 4, 10);
  // the guard kneels on the left with his rifle up, the digger climbs out, one waves, one brings the molotov
  { const m = kneel(soldier(scene, -2.1, 0.4, 1.0, 'gue', { s: 13, ex: { tg: 1, rc: 0 } }), { lean: 0.1, nod: 0 }); }
  soldier(scene, 0.15, -2.0, 1.57, 'grb', { s: 13, mv: 60, ...IDLE });
  { const m = soldier(scene, 1.5, -0.2, 1.95, 'rsn', { s: 13, ...IDLE }); arm(m, 1, [0.25, 1, 0.1], [0.45, 0.85, -0.1]); }
  soldier(scene, 2.9, 1.0, 2.2, 'rkt', { s: 13, ex: { tg: 1, rc: 0 } });
  soldier(scene, -3.9, -1.4, 1.2, 'mol', { s: 13, mv: 70, ...IDLE });
  // the lantern at the mouth, sandbags and crates
  { const p = V(-1.35, 2.3, -2.4); mesh(scene, new THREE.CylinderGeometry(0.06, 0.06, 2.3, 6), '#3a2c1c', V(-1.35, 1.15, -2.4)); mesh(scene, new THREE.BoxGeometry(0.24, 0.34, 0.24), '#ffe0a0', p, { emissive: '#ffb040' }); A.sprite(scene, A.glowTex, p, 1.3, '#ffb050', 0.9); light(scene, p, '#ffa040', 6, 9); }
  H.sandbags(scene, -5.0, 1.7, 3, 0.35, '#8a7650'); H.sandbags(scene, 3.4, -1.9, 3, -0.3, '#8a7650');
  A.box(scene, 1.0, 0.7, 0.8, '#6a4e2c', 2.2, 0, 2.6, 0.4); A.box(scene, 0.8, 0.6, 0.7, '#7a5c34', 3.0, 0, 2.2, -0.3);
  for (let i = 0; i < 34; i++) A.rock(scene, R(-9, 9), R(1.6, 10), R(0.08, 0.26), '#6a5438');
  for (let i = 0; i < 30; i++) A.rock(scene, (i % 2 ? 1 : -1) * R(4.5, 14), R(-16, -6), R(0.4, 1.8), '#5a4834');
  A.ridge(scene, -150, 9, '#3c3048', 300); A.ridge(scene, -110, 5, '#2c2434', 260, 40);
  for (let i = 0; i < 70; i++) A.sprite(scene, A.glowTex, V(R(-60, 60), R(9, 26), -140), R(0.3, 0.8), '#dfe8ff', 0.9);
  return { scene, cam: view(), grade: { tint: '#7080c0', tintA: 0.16, bloom: 0.5 } }; };

/* ---------- guerrilla: a patrol pushes through the jungle ---------- */
/** One leaf blade from p towards `dir`, bent downwards at its end. */
const blade = (scene, p, dir, len, wide, col) => {
  const g = new THREE.PlaneGeometry(wide, len, 2, 6), q = g.attributes.position;
  for (let i = 0; i < q.count; i++) { const t = (q.getY(i) + len / 2) / len, x = q.getX(i); q.setXYZ(i, x * Math.sin(Math.PI * Math.min(0.96, t * 0.85 + 0.08)), t * len, -t * t * len * 0.42 + Math.abs(x) * 0.35); }
  g.computeVertexNormals(); const m = new THREE.Mesh(g, mat(col, { side: THREE.DoubleSide })); m.position.copy(p);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize()); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
const GREENS = ['#2c5a30', '#376b38', '#214a2a', '#467a3c', '#1b3c24'];
/** A fern or a broad-leaved bush. */
const bush = (scene, x, z, s = 1, n = 14, y = 0) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + R(-0.3, 0.3); blade(scene, V(x, y, z), V(Math.cos(a) * R(0.5, 1.1), R(0.7, 1.6), Math.sin(a) * R(0.5, 1.1)), R(0.9, 1.7) * s, R(0.3, 0.55) * s, GREENS[Math.abs(i + ((x * 7) | 0)) % 5]); } };
/** A tall tree of the rain forest: trunk, hanging vines and a crown of leaf blades. */
const tree = (scene, x, z, h, col = '#4a3826') => {
  mesh(scene, new THREE.CylinderGeometry(h * 0.022, h * 0.04, h, 8), col, V(x, h / 2, z));
  for (let i = 0; i < 4; i++) { const a = R(0, 6.28); blade(scene, V(x, 0.05, z), V(Math.cos(a), 0.55, Math.sin(a)), h * 0.12, h * 0.03, col); }
  for (let i = 0; i < 46; i++) { const a = R(0, 6.28); blade(scene, V(x + R(-0.8, 0.8), h * R(0.72, 1.0), z + R(-0.8, 0.8)), V(Math.cos(a), R(-0.1, 0.7), Math.sin(a)), R(1.6, 3.2), R(0.6, 1.2), GREENS[i % 5]); }
  for (let i = 0; i < 3; i++) { const vx = x + R(-1.6, 1.6), len = R(h * 0.25, h * 0.55); mesh(scene, new THREE.CylinderGeometry(0.022, 0.022, len, 4), '#3a5a2a', V(vx, h * 0.8 - len / 2, z + R(-0.5, 0.5))); } };
SC.resGuer = () => { fac();
  const scene = A.base([[0, '#123022'], [0.06, '#2c5a40'], [0.13, '#8ab880'], [0.18, '#5a8858'], [1, '#2a3a22']], '#6f9a6c', 14, 62, '#f0ffc8', V(-14, 30, 22), ['#c8e8c0', '#3a4a24', 1.1]);
  sunI(scene, 2.8, '#fff0c0'); A.ground(scene, { base: '#4e5c32', dark: '#2c3a1e', rough: 0.3, size: 500 });
  for (let i = 0; i < 46; i++) { const x = R(-26, 26), z = R(-42, -9); tree(scene, x, z, R(7, 13), i % 2 ? '#3a2e22' : '#4a3826'); }
  for (let i = 0; i < 90; i++) bush(scene, R(-18, 18), R(-24, -4), R(0.9, 2.1), 10);
  tree(scene, -5.4, -2.6, 9); tree(scene, 5.6, -3.4, 10); tree(scene, -3.2, -7, 11); tree(scene, 2.6, -8.5, 12);
  // the patrol
  { const m = soldier(scene, -1.9, 0.5, 1.1, 'gue', { s: 13, ex: { tg: 1, rc: 0 } }); }
  { const m = noGun(soldier(scene, 0.15, 0.9, 1.6, 'gue', { s: 13, mv: 45, ...IDLE }));
    arm(m, 0, [0.5, -0.45, 0.5], [0.6, 0.75, -0.3]); arm(m, 1, [0.35, -0.8, -0.3], [0.9, -0.2, 0.2]); // the machete raised to cut the way
    const h0 = hand(m, 0), up = V(-0.25, 1, 0.1).normalize(), b = mesh(scene, new THREE.BoxGeometry(0.13, 1.05, 0.035), '#d0d6dc', h0.clone().addScaledVector(up, 0.62), { emissive: '#303438' }); b.quaternion.setFromUnitVectors(V(0, 1, 0), up); mesh(scene, new THREE.BoxGeometry(0.11, 0.26, 0.11), '#3a2a1c', h0.clone()); }
  kneel(soldier(scene, 2.15, 0.2, 2.15, 'rsn', { s: 13, ex: { tg: 1, rc: 0 } }), { lean: 0.14, nod: 0 });
  soldier(scene, -0.95, -1.7, 1.4, 'mol', { s: 13, mv: 40, ...IDLE });
  soldier(scene, 3.5, -1.6, 1.9, 'rkt', { s: 13, mv: 40, ...IDLE });
  soldier(scene, -3.7, -1.2, 1.3, 'grb', { s: 13, ...IDLE });
  // ferns at their feet and in front, shafts of light between the trunks
  for (const [x, z, s] of [[-3.0, 1.2, 0.8], [1.25, 1.3, 0.55], [3.4, 1.4, 0.95], [-1.0, 1.9, 0.5], [-4.6, 0.4, 1.3], [4.7, -0.3, 1.4]]) bush(scene, x, z, s);
  for (let i = 0; i < 46; i++) bush(scene, R(-7, 7), R(2.8, 11), R(0.2, 0.55), 9);
  for (const [x, z] of [[-4.4, 4.2], [4.6, 3.4], [-3.4, 7.2], [3.6, 7.8]]) bush(scene, x, z, 0.9, 12);
  for (let k = 0; k < 6; k++) { const x0 = -10 + k * 4.2 + R(-1, 1); for (let i = 0; i < 26; i++) { const t = i / 25; A.sprite(scene, A.glowTex, V(x0 + t * 3.4, 10 - t * 9.4, -5 - k % 3), 0.9 + t * 0.8, '#f4ffc0', 0.07); } }
  for (let i = 0; i < 90; i++) A.sprite(scene, A.glowTex, V(R(-8, 8), R(0.3, 5), R(-6, 7)), R(0.03, 0.09), '#f0ffb0', 0.8);
  return { scene, cam: view(), grade: { tint: '#a0ffb0', tintA: 0.12, bloom: 0.35 } }; };

/** Pitch (rise per length) that puts the horizon on the golden section, 38.2 % from the top, with a lens of 40 degrees (Bene 23.12.2026). */
const GOLD40 = 0.236 * Math.tan(20 * Math.PI / 180);
/* ---------- the two tier III cards: the name lies over the top fifth and the words over the lower 45 %, the action stands in between ---------- */
/** A crown of gold for the scrap king. */
const crown = (scene, p, r = 0.3) => { const gold = { emissive: '#5a3c00' }; mesh(scene, new THREE.CylinderGeometry(r, r, r * 0.55, 12, 1, true), '#ffc830', p, { ...gold, side: THREE.DoubleSide });
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; mesh(scene, new THREE.ConeGeometry(r * 0.24, r * 0.75, 6), '#ffd94a', p.clone().add(V(Math.cos(a) * r, r * 0.6, Math.sin(a) * r)), gold); } };
/* Scrap kings: one of them stands crowned on a mountain of scrap, his two improved war machines at his sides. */
SC.forkKoenige = () => { fac();
  const scene = A.base([[0, '#3a2c48'], [0.08, '#a8584a'], [0.2, '#f09a50'], [0.3, '#ffd090'], [1, '#8a6040']], '#d89060', 46, 240, '#ffb060', V(-26, 24, 30), ['#e0c8e0', '#80603c', 1.05]);
  sunI(scene, 3.1, '#ffd090'); A.ground(scene, { base: '#9a7a52', dark: '#5a4028', rough: 0.3, size: 700 });
  H.sunDisc(scene, V(0, 6, -60), 7, '#ffb050');
  A.place(scene, 'pkr', { s: 10.5, x: -5.0, z: -2.2, ang: 0.95 }); A.place(scene, 'plz', { s: 10.5, x: 5.1, z: -2.4, ang: 2.2 });
  rusty(A.wreckOf(scene, 'hmr', { x: -9.5, z: -12, ang: 1.0, s: 11, seed: 0.3 })); rusty(A.wreckOf(scene, 'kol', { x: 10, z: -14, ang: 2.2, s: 11, seed: 0.7 }));
  // the mountain
  rusty(A.wreckOf(scene, 'kol', { x: 0, z: -1.6, ang: 0.15, s: 11, seed: 0.55 }));
  const rust = ['#8a5a3c', '#6f7468', '#a0704a', '#54504a', '#b07448'];
  for (let i = 0; i < 190; i++) { const a = R(0, 6.28), r = Math.sqrt(R(0, 1)) * 2.7, y = R(0, Math.max(0.15, 2.2 - r * 0.8)); plate(scene, V(Math.cos(a) * r, y, -0.6 + Math.sin(a) * r * 0.65), R(0.3, 0.9), R(0.2, 0.6), rust[i % 5], R(-1.7, 1.7), R(-1.7, 1.7), R(0, 3)); }
  for (let i = 0; i < 26; i++) { const a = R(0, 6.28), r = R(0.4, 2.8); const t = mesh(scene, new THREE.TorusGeometry(R(0.22, 0.38), R(0.08, 0.15), 8, 14), i % 3 ? '#242220' : '#7a6a58', V(Math.cos(a) * r, Math.max(0.12, 1.9 - r * 0.7) + R(-0.2, 0.2), -0.4 + Math.sin(a) * r * 0.6)); t.rotation.set(R(-1.6, 1.6), R(-1.6, 1.6), 0); }
  for (let i = 0; i < 18; i++) { const a = R(0, 6.28), r = R(0.5, 2.6); const m = mesh(scene, new THREE.CylinderGeometry(0.07, 0.07, R(0.8, 1.9), 8), ['#8a5a3c', '#77756c'][i % 2], V(Math.cos(a) * r, Math.max(0.1, 1.7 - r * 0.6), -0.3 + Math.sin(a) * r * 0.6)); m.rotation.set(R(-1.5, 1.5), 0, R(-1.5, 1.5)); }
  // the throne: a backrest of plates and two tyres, a flag to each side
  plate(scene, V(0, 3.0, -1.15), 1.7, 2.1, '#8a5a3c', 0, 0, 0.04); plate(scene, V(0, 3.9, -1.2), 1.1, 0.8, '#6f7468', 0, 0, -0.1);
  for (const x of [-0.95, 0.95]) { const t = mesh(scene, new THREE.TorusGeometry(0.42, 0.17, 10, 18), '#201e1c', V(x, 3.55, -1.05)); t.rotation.set(0, 0, 0); }
  H.flag(scene, -2.4, -2.4, 5.2, '#d8382f', 0.62); H.flag(scene, 2.5, -2.6, 5.6, '#d8382f', 0.62);
  // the king
  { const m = noGun(soldier(scene, 0, -0.35, 1.57, 'grb', { s: 15, y: 2.0, ...IDLE })); arm(m, 0, [0.15, 1, 0.55], [0.1, 1, 0.1]); arm(m, 1, [0.25, -0.8, -0.55], [0.7, -0.3, 0.3]);
    const h0 = hand(m, 0), w = mesh(scene, new THREE.BoxGeometry(0.14, 1.2, 0.1), '#c8ccd0', h0.clone().add(V(0, 0.45, 0)), { emissive: '#30343a' }); w.rotation.z = -0.15;
    const jaw = mesh(scene, new THREE.TorusGeometry(0.22, 0.09, 8, 14, 4.6), '#c8ccd0', h0.clone().add(V(0.14, 1.15, 0)), { emissive: '#30343a' }); jaw.rotation.z = 2.4;
    const head = new THREE.Vector3(); m.dyn.hd.getWorldPosition(head); crown(scene, head.add(V(0, 0.52, 0)), 0.31); }
  // two of his men at the foot of the mountain
  soldier(scene, -2.6, 1.3, 1.25, 'gue', { s: 13, ex: { tg: 1, rc: 0 } }); soldier(scene, 2.7, 1.2, 1.9, 'rkt', { s: 13, ex: { tg: 1, rc: 0 } });
  light(scene, V(-2, 6, 4), '#ffe0b8', 10, 22); light(scene, V(3, 4, 3), '#ffd0a0', 6, 16);
  for (const [x, z] of [[-3.6, 1.6], [3.7, 1.5]]) { mesh(scene, new THREE.CylinderGeometry(0.32, 0.32, 0.8, 12), '#5a3a28', V(x, 0.4, z)); A.fire(scene, V(x, 0.95, z), 0.55); light(scene, V(x, 1.4, z), '#ff9a40', 4, 6); }
  A.smoke(scene, V(-9.4, 2, -12), { n: 14, r: 1.6, h: 10, op: 0.5, drift: 2 }); A.smoke(scene, V(9.8, 2, -14), { n: 14, r: 1.7, h: 11, op: 0.45, drift: 3 });
  for (let i = 0; i < 60; i++) A.rock(scene, R(-8, 8), R(1.5, 9), R(0.05, 0.14), rust[i % 5]);
  return { scene, cam: A.camera(V(0, 3.6, 15), V(0, 3.6 - 15 * GOLD40, 0), 40), grade: { tint: '#ffa860', tintA: 0.18, bloom: 0.45 } }; };

/* The people's army: a sea of guerrillas with raised rifles and red flags up to the horizon. */
SC.forkVolk = () => { fac();
  const scene = A.base([[0, '#2a3450'], [0.07, '#8a6a70'], [0.15, '#f0b070'], [0.2, '#ffe0a8'], [1, '#6a5438']], '#d8a878', 34, 120, '#ffd098', V(-20, 30, 34), ['#e8d8e8', '#6a5030', 1.15]);
  sunI(scene, 3.0, '#ffe0b0'); A.ground(scene, { base: '#8a7048', dark: '#4a3a24', rough: 0.3, size: 700 });
  // twenty men as patterns (rifle held high, fist up, or as they stand); the crowd are instances of their parts, so that hundreds cost no more than twenty
  const WHO = ['gue', 'gue', 'gue', 'gue', 'gue', 'gue', 'mol', 'gue', 'gue', 'rsn', 'gue', 'gue', 'rkt', 'gue', 'gue', 'grb', 'gue', 'gue', 'gue', 'gue'];
  const patterns = WHO.map((w, i) => { const m = soldier(scene, 0, 0, 0, w, { s: 13, t: 1000 + i * 373, ex: { tg: 1, rc: 0 } });
    if (i % 3 === 0) { noGun(m); const k = i % 2; arm(m, k, [0.2, 1, k ? -0.3 : 0.3], [0.05, 1, 0]); const h = hand(m, k);
      const rifle = new THREE.Group(); const part = (geo, col, y, x = 0) => { const p = new THREE.Mesh(geo, mat(col)); p.position.set(x, y, 0); p.castShadow = true; rifle.add(p); };
      part(new THREE.BoxGeometry(0.07, 0.75, 0.07), '#22242a', 0.45); part(new THREE.BoxGeometry(0.11, 0.55, 0.09), '#6a4426', -0.12); part(new THREE.BoxGeometry(0.06, 0.3, 0.14), '#22242a', 0.1, 0.09);
      rifle.position.copy(h); rifle.rotation.z = (k ? -1 : 1) * R(0.05, 0.35); scene.add(rifle); m.group.attach(rifle); }
    else if (i % 3 === 1) { const k = (i >> 1) % 2; arm(m, k, [0.25, 0.95, k ? -0.45 : 0.45], [0.1, 1, 0]); }
    m.group.updateMatrixWorld(true); const parts = [];
    m.group.traverseVisible((o) => { if (o.isMesh && !o.isSkinnedMesh && !o.isSprite && !o.material?.transparent) parts.push({ geo: o.geometry, mat: o.material, at: o.matrixWorld.clone() }); });
    scene.remove(m.group); return { parts, spots: [] }; });
  let n = 0;
  const q = new THREE.Quaternion(), up = V(0, 1, 0);
  for (let z = 6, row = 0; z > -46; z -= 1.25 + row * 0.06, row++) {
    const half = (13 - z) * 0.55 + 1;
    for (let x = -half + R(0, 0.8); x < half; x += R(1.0, 1.55) + row * 0.015) {
      const k = R(0.93, 1.07); patterns[(n * 7 + row * 3 + Math.floor(R(0, 3))) % patterns.length].spots.push(new THREE.Matrix4().compose(V(x, R(-0.05, 0.1), z + R(-0.45, 0.45)), q.setFromAxisAngle(up, -(1.57 + R(-0.35, 0.35))), V(k, k, k))); n++; } }
  const tmp = new THREE.Matrix4();
  for (const p of patterns) for (const part of p.parts) { const im = new THREE.InstancedMesh(part.geo, part.mat, p.spots.length); p.spots.forEach((spot, i) => im.setMatrixAt(i, tmp.multiplyMatrices(spot, part.at))); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im); }
  for (const [x, z, h, big] of [[-4.4, -1, 5.0, 0.75], [4.1, -3.5, 5.6, 0.8], [-1.2, -10, 6.4, 1], [7.5, -14, 6.4, 1], [-9, -18, 6.8, 1.1], [2.4, -24, 7.4, 1.2], [-16, -34, 8, 1.4], [14, -36, 8, 1.4], [-3, -44, 8.6, 1.5]]) H.flag(scene, x, z, h, '#d8382f', big);
  light(scene, V(0, 7, 6), '#ffe8c8', 8, 24);
  for (let i = 0; i < 9; i++) A.sprite(scene, A.glowTex, V(R(-30, 30), R(1, 4), R(-55, -25)), R(10, 20), '#ffc890', 0.16);
  A.ridge(scene, -130, 8, '#5a4050', 320); A.ridge(scene, -100, 4, '#43303c', 280, 40);
  return { scene, cam: A.camera(V(0, 5.6, 13), V(0, 5.6 - 16 * GOLD40, -3), 40), grade: { tint: '#ffb070', tintA: 0.16, bloom: 0.4 } }; };

