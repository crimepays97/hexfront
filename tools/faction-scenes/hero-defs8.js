// hero-defs8.js - the pictures of the other three research trees (Bene 24.12.2026, V672: every tree looks like the one of Nunca Voltar):
// res<Faction><Branch> = behind a column (720 x 750), fork<Research> = one of the two big cards of the decision (960 x 720).
// Dev only, rendered by show-new.mjs to public/textures/research. Faction colours and moods as on the cards of the bar.
const A = window.__api, { THREE, V, R } = A, H = window.__hero;
const { put, soldier, fire, light, sunI, arm, hand, shoot, flag, sandbags, sunDisc } = H, SC = window.SCENES;
const { mushroom, ring } = window.__site;
const team = (c, e = '#6f747c') => { A.current.own = c; A.current.enemy = e; };
const IDLE = { ex: { tg: 0, rc: 0 } }, AIM = { ex: { tg: 1, rc: 0.25 } };
const mat = (col, o = {}) => new THREE.MeshLambertMaterial({ color: col, ...o });
const mesh = (scene, geo, col, p, o = {}) => { const m = new THREE.Mesh(geo, mat(col, o)); m.position.copy(p); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
const cube = (scene, w, h, d, col, x, y, z, o = {}) => mesh(scene, new THREE.BoxGeometry(w, h, d), col, V(x, y, z), o);
const rod = (scene, a, b, r, col) => { const d = b.clone().sub(a), m = mesh(scene, new THREE.CylinderGeometry(r, r, d.length(), 10), col, a.clone().add(b).multiplyScalar(0.5)); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m; };
const GOLD40 = 0.236 * Math.tan(20 * Math.PI / 180); // horizon 38.2 % from the top with a lens of 40 degrees (Bene 23.12.2026)
const view = (eye = 0.9, dist = 13) => A.camera(V(0, eye, dist), V(0, eye - dist * GOLD40, 0), 40);
const noGun = (m) => { m.dyn.wg?.scale.setScalar(0.0001); return m; };
const kneel = (m, lean = 0.25) => { // the joints as in hero-defs7
  const d = m.dyn; for (const l of d.legs) { const i = l.side > 0 ? 0 : 1; l.hip.rotation.set(0, 0, [1.5, 0.1][i], 'YXZ'); l.knee.rotation.set(0, 0, -[1.5, 1.62][i]); l.foot.rotation.set(0, 0, 0); }
  d.pel.rotation.set(0, 0, 0); d.pel.position.set(0, 4.4 * d.S, 0); d.up.rotation.set(0, 0, -lean); m.group.updateMatrixWorld(true); return m; };

/* ---------- the three moods ---------- */
const green = (fog = [40, 240]) => { const s = A.base([[0, '#1c6a74'], [0.08, '#5cae9e'], [0.14, '#f0d7a0'], [0.2, '#fbe9c4'], [1, '#8a8a6c']], '#cfd8b8', fog[0], fog[1], '#fff1d0', V(-24, 30, 28), ['#d0f0ff', '#7e7a58', 1.15]); sunI(s, 3.0, '#fff1d0'); A.ground(s, { base: '#a9a27c', dark: '#7e7a58', rough: 0.25, size: 700 }); return s; };
const miami = (fog = [46, 260]) => { const s = A.base([[0, '#8fd0e2'], [0.09, '#d9d6e6'], [0.16, '#ffbfd0'], [0.22, '#ffd8cc'], [1, '#e8b0a0']], '#ffdcd8', fog[0], fog[1], '#fff0dc', V(-22, 34, 28), ['#ffffff', '#d89c83', 1.3]); sunI(s, 2.6, '#fff0dc'); A.ground(s, { base: '#dea48b', dark: '#c98f78', rough: 0.05, size: 700 }); return s; };
const ember = (fog = [38, 220]) => { const s = A.base([[0, '#3b130c'], [0.08, '#9a3414'], [0.16, '#e8741e'], [0.22, '#f6a640'], [1, '#2a1a12']], '#a4502a', fog[0], fog[1], '#ffd0a0', V(-24, 26, 26), ['#f0c0a0', '#2d211a', 1.0]); sunI(s, 2.8, '#ffd0a0'); A.ground(s, { base: '#6a5040', dark: '#2d211a', rough: 0.3, size: 700 }); return s; };
const out = (scene, cam, tint, tintA = 0.14, bloom = 0.35) => ({ scene, cam, grade: { tint, tintA, bloom, vig: 0.4 } });

/* ---------- props ---------- */
const hall = (scene, x, z, w, h, d, wall = '#c8cbc0', roof = '#6c7068', glass = '#3fd0d8') => {
  cube(scene, w, h, d, wall, x, h / 2, z); cube(scene, w + 0.4, 0.35, d + 0.4, roof, x, h + 0.17, z);
  for (let i = -w / 2 + 0.8; i < w / 2 - 0.5; i += 1.3) cube(scene, 0.8, 0.5, 0.05, glass, x + i, h * 0.66, z + d / 2 + 0.03, { emissive: '#105058' });
};
/** A microchip as big as a table: dark body, gold legs, glowing traces. */
const chip = (scene, p, s = 1, o = {}) => {
  const g = new THREE.Group(), add = (w, h, d, col, x, y, z, m = {}) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w * s, h * s, d * s), mat(col, m)); b.position.set(x * s, y * s, z * s); b.castShadow = true; g.add(b); };
  add(2, 2, 0.3, '#1b2430', 0, 0, 0); add(1.1, 1.1, 0.06, '#2c3e52', 0, 0, 0.18);
  for (let i = -0.8; i <= 0.81; i += 0.32) { for (const k of [-1, 1]) { add(0.34, 0.13, 0.1, '#e8c25a', k * 1.16, i, 0, { emissive: '#4a3600' }); add(0.13, 0.34, 0.1, '#e8c25a', i, k * 1.16, 0, { emissive: '#4a3600' }); } }
  for (const [x, y, w, h] of [[0, 0.75, 1.3, 0.05], [0, -0.75, 1.3, 0.05], [0.75, 0, 0.05, 1.3], [-0.75, 0, 0.05, 1.3], [0, 0, 0.5, 0.05], [0, 0, 0.05, 0.5]]) add(w, h, 0.04, '#6ff4ff', x, y, 0.19, { emissive: '#2ad8e8' });
  g.position.copy(p); g.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); scene.add(g); return g;
};
const palm = (scene, x, z, h = 6, lean = 0.15) => {
  const top = V(x + lean * h, h, z); rod(scene, V(x, 0, z), top, h * 0.028, '#9a7458');
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, leaf = new THREE.PlaneGeometry(h * 0.13, h * 0.44, 1, 6), q = leaf.attributes.position;
    for (let k = 0; k < q.count; k++) { const t = q.getY(k) / (h * 0.44) + 0.5; q.setXYZ(k, q.getX(k) * Math.sin(Math.PI * Math.min(0.95, t * 0.85 + 0.1)), t * h * 0.44, -t * t * h * 0.2); }
    leaf.computeVertexNormals(); const m = mesh(scene, leaf, i % 2 ? '#3f9a6a' : '#2f7f5c', top.clone(), { side: THREE.DoubleSide });
    m.quaternion.setFromUnitVectors(V(0, 1, 0), V(Math.cos(a), 0.5, Math.sin(a)).normalize()); }
};
const house = (scene, x, z, w, h, col, awning) => {
  cube(scene, w, h, 2.4, col, x, h / 2, z); cube(scene, w + 0.25, 0.25, 2.65, '#fff4ec', x, h + 0.1, z);
  cube(scene, 0.9, 1.7, 0.08, '#4a3a44', x - w * 0.18, 0.85, z + 1.24); cube(scene, w * 0.32, 0.8, 0.08, '#8fd0e2', x + w * 0.24, 1.35, z + 1.24, { emissive: '#20424c' });
  const a = cube(scene, w * 0.9, 0.1, 0.9, awning, x, 2.15, z + 1.55); a.rotation.x = 0.35;
  for (let i = -w / 2 + 0.7; i < w / 2 - 0.3; i += 1.1) cube(scene, 0.55, 0.75, 0.06, '#5a7a90', x + i, h - 0.75, z + 1.23);
};
/** A heap of bundles of banknotes, seeded by the Math.random of the picture. */
const money = (scene, x, z, r, h, n, y0 = 0) => {
  for (let i = 0; i < n; i++) { const a = R(0, 6.28), d = Math.sqrt(R(0, 1)) * r, y = y0 + R(0, Math.max(0.08, h * (1 - d / r)));
    const b = cube(scene, 0.5, 0.13, 0.25, i % 3 ? '#79a86a' : '#9cc28a', x + Math.cos(a) * d, y + 0.07, z + Math.sin(a) * d * 0.7); b.rotation.set(R(-0.3, 0.3), R(0, 3.1), R(-0.3, 0.3));
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.26), mat('#f2e8d0')); b.add(band); }
};
const gold = (scene, x, z, n = 6) => { for (let r = 0, k = n; k > 0; r++, k -= 2) for (let i = 0; i < k; i++) cube(scene, 0.55, 0.2, 0.28, '#ffcc3a', x + (i - (k - 1) / 2) * 0.6, 0.1 + r * 0.21, z, { emissive: '#4a3200' }); };
const shards = (scene, p, n = 10, r = 0.5) => { for (let i = 0; i < n; i++) { const q = p.clone().add(V(R(-r, r), R(0, r), R(-r, r))); const m = mesh(scene, new THREE.OctahedronGeometry(R(0.09, 0.2)), '#bdf4ff', q, { emissive: '#2a90b0' }); m.rotation.set(R(0, 3), R(0, 3), 0); } A.sprite(scene, A.glowTex, p.clone().add(V(0, r * 0.5, 0)), r * 3.4, '#8ae8ff', 0.5); };
const barrel = (scene, x, z, col = '#8a2a20') => { mesh(scene, new THREE.CylinderGeometry(0.36, 0.36, 0.95, 14), col, V(x, 0.48, z)); for (const y of [0.24, 0.72]) mesh(scene, new THREE.CylinderGeometry(0.385, 0.385, 0.06, 14), '#2a2422', V(x, y, z)); };
const dust = (scene, x, z, n, col = '#e8c0a8') => { for (let i = 0; i < n; i++) A.sprite(scene, A.puffTex, V(x + R(-1.6, 1.6), R(0.1, 0.7), z + R(-0.6, 0.6)), R(0.8, 1.9), col, 0.45, false); };
const rubble = (scene, n, col, z0 = 2, z1 = 9) => { for (let i = 0; i < n; i++) A.rock(scene, R(-7, 7), R(z0, z1), R(0.05, 0.16), col); };

/* ================= TERRA MAGNUM: the columns ================= */
SC.resAegisTech = () => { team('#4c7d4a');
  const scene = green();
  hall(scene, -6.4, -9, 8, 3.6, 4); hall(scene, 6.6, -10, 8, 4.4, 4); hall(scene, 0.4, -16, 12, 5.2, 4, '#b8bcb0');
  // the chip on its stand, held up by the arm of the production line
  cube(scene, 2.4, 0.5, 1.4, '#5a6068', 0, 0.25, -1.6); cube(scene, 1.6, 0.25, 1, '#9aa2a8', 0, 0.62, -1.6);
  chip(scene, V(0, 2.25, -1.5), 0.95, { ry: -0.18, rz: 0.08 });
  rod(scene, V(-3.6, 0, -2.6), V(-3.6, 2.6, -2.6), 0.28, '#e8a020'); rod(scene, V(-3.6, 2.6, -2.6), V(-2.1, 4.1, -2.0), 0.2, '#e8a020'); rod(scene, V(-2.1, 4.1, -2.0), V(-1.0, 3.2, -1.6), 0.15, '#e8a020');
  for (const p of [V(-3.6, 2.6, -2.6), V(-2.1, 4.1, -2.0)]) mesh(scene, new THREE.SphereGeometry(0.33, 16, 12), '#3a3e44', p);
  for (const [x, y] of [[-6, 0], [-4.6, 0], [4.4, 0], [5.8, 0], [4.4, 1], [5.8, 1]]) cube(scene, 1.2, 0.9, 1.1, '#8a8f70', x, 0.45 + y * 0.92, -4.2);
  put(scene, 'hmr', { s: 10, x: 4.6, z: -1.8, ang: 2.3 });
  { const m = noGun(soldier(scene, -2.3, 0.6, 0.7, 'ak', { s: 13, ...IDLE })); arm(m, 0, [0.6, -0.4, 0.2], [0.9, 0.2, -0.2]); arm(m, 1, [0.55, -0.45, -0.2], [0.9, 0.25, 0.2]); const c = hand(m, 0).lerp(hand(m, 1), 0.5); const t = cube(scene, 0.55, 0.05, 0.4, '#20262c', c.x, c.y + 0.05, c.z, { emissive: '#1a5a68' }); t.rotation.set(0.5, 0.7, 0); }
  soldier(scene, 2.4, 0.7, 2.4, 'jav', { s: 13, ...IDLE });
  light(scene, V(0, 2.4, 0.6), '#7ff0ff', 8, 8); light(scene, V(-2, 5, 4), '#fff1d0', 9, 20);
  return out(scene, view(1.2, 13), '#7fffe0', 0.12, 0.45); };

SC.resAegisMed = () => { team('#4c7d4a');
  const scene = green();
  put(scene, 'med', { s: 11, x: 1.9, z: -3.2, ang: 2.55 });
  put(scene, 'med', { s: 11, x: -5.6, z: -10, ang: 0.6 });
  // the wounded man on the stretcher, two look after him
  cube(scene, 2.5, 0.14, 0.95, '#6a7048', -0.7, 0.42, 0.7); for (const x of [-2.1, 0.7]) rod(scene, V(x, 0.42, 0.2), V(x, 0.42, 1.2), 0.05, '#3a3e30');
  { const m = noGun(soldier(scene, 0, 0, 0, 'ak', { s: 13, ...IDLE })); m.group.rotation.set(0, 0, 1.5708); const b = new THREE.Box3().setFromObject(m.group); m.group.position.add(V(-0.7 - (b.min.x + b.max.x) / 2, 0.52 - b.min.y, 0.7 - (b.min.z + b.max.z) / 2)); m.group.updateMatrixWorld(true); }
  { const m = kneel(noGun(soldier(scene, -1.3, -0.35, -1.57, 'ak', { s: 13, ...IDLE })), 0.45); arm(m, 0, [0.75, -0.6, 0.15], [0.85, -0.5, -0.1]); arm(m, 1, [0.75, -0.6, -0.15], [0.85, -0.5, 0.1]); }
  { const m = noGun(soldier(scene, 1.25, 0.8, 3.0, 'gl', { s: 13, ...IDLE })); arm(m, 0, [0.5, -0.5, 0.2], [0.9, 0.1, -0.2]); }
  // the flag of the field hospital
  rod(scene, V(-3.5, 0, -1.4), V(-3.5, 4.2, -1.4), 0.06, '#3a3e30'); cube(scene, 1.7, 1.2, 0.05, '#f4f2ea', -2.62, 3.55, -1.4);
  cube(scene, 0.85, 0.28, 0.07, '#d22a20', -2.62, 3.55, -1.37); cube(scene, 0.28, 0.85, 0.07, '#d22a20', -2.62, 3.55, -1.37);
  A.box(scene, 0.9, 0.55, 0.6, '#e8e4d8', 2.5, 0, 1.4, -0.3); cube(scene, 0.35, 0.11, 0.02, '#d22a20', 2.6, 0.3, 1.72); cube(scene, 0.11, 0.35, 0.02, '#d22a20', 2.6, 0.3, 1.72);
  sandbags(scene, 3.6, -0.9, 4, -0.5, '#8a8658'); A.smoke(scene, V(-9, 1, -18), { n: 12, r: 1.8, h: 11, op: 0.4, drift: 3 });
  A.ridge(scene, -110, 6, '#6c8a78', 300, 30); rubble(scene, 30, '#8a8660');
  light(scene, V(-1, 3.5, 3), '#fff1d0', 8, 14);
  return out(scene, view(1.3, 12), '#9fffd8', 0.1); };

SC.resAegisInf = () => { team('#4c7d4a');
  const scene = green([30, 200]);
  A.smoke(scene, V(-9, 1, -15), { n: 16, r: 2, h: 12, op: 0.55, drift: 3 }); A.smoke(scene, V(8, 1, -19), { n: 16, r: 2.2, h: 13, op: 0.45, drift: 3 });
  hall(scene, -9, -20, 6, 4, 4, '#b4b0a0', '#5a5a50', '#20282c'); hall(scene, 8, -22, 7, 5.4, 4, '#a8a898', '#5a5a50', '#20282c');
  const to = V(14, 1.4, -5);
  shoot(scene, kneel(soldier(scene, -1.5, 0.9, 0.3, 'ak', { s: 13, ...AIM })), { to, f: 1.1, up: 0.95 });
  shoot(scene, soldier(scene, -3.0, -0.9, 0.25, 'ak', { s: 13, ...AIM }), { to, f: 1.1, up: 1.45 });
  soldier(scene, 0.9, -1.1, 0.35, 'gl', { s: 13, ...AIM });
  { const m = kneel(soldier(scene, 2.7, 0.3, 0.45, 'jav', { s: 13, ...AIM }), 0.05); A.trail(scene, hand(m, 0).add(V(0.9, 0.55, -0.2)), V(12, 6.2, -9), { n: 40, r: 0.4 }); }
  soldier(scene, -0.3, -3.6, 0.3, 'snp', { s: 13, ...AIM });
  sandbags(scene, -0.6, 2.1, 5, 0.12, '#8a8658'); sandbags(scene, 3.0, 1.6, 3, -0.5, '#8a8658');
  A.boom(scene, V(10.5, 1, -14), 1.5); rubble(scene, 60, '#7e7a58', 2.4);
  light(scene, V(-2, 4, 4), '#fff1d0', 8, 18);
  return out(scene, view(1.3, 12.5), '#c8ffc0', 0.1, 0.5); };

/* ================= LA FAMILIA: the columns (by day on the Miami shore side, never the desert) ================= */
SC.resCartelStreet = () => { team('#3c3c48');
  const scene = miami();
  house(scene, -5.6, -5.5, 4.2, 4.2, '#8fd6c8', '#ff6fa8'); house(scene, -0.9, -6.2, 4.6, 5.0, '#ffb0c4', '#f2e2a0'); house(scene, 4.3, -5.4, 4.4, 3.8, '#ffe1a0', '#5cc8c0'); house(scene, 9.2, -6.5, 4, 4.6, '#c8b4f0', '#ff6fa8');
  palm(scene, -3.3, -3.6, 6.4, -0.08); palm(scene, 2.0, -3.4, 7.0, 0.1); palm(scene, 7.0, -2.6, 5.6, 0.14);
  put(scene, 'bsv', { s: 10, x: 4.3, z: -1.2, ang: 2.85 });
  { const m = soldier(scene, -0.5, 0.7, 1.75, 'erp', { s: 13, ...IDLE }); arm(m, 0, [0.35, 0.55, 0.45], [0.05, 1, 0.05]); }
  soldier(scene, -2.6, 0.2, 1.2, 'uzi0', { s: 13, ...IDLE });
  soldier(scene, 1.6, -0.6, 2.2, 'uzi4', { s: 13, ...IDLE });
  money(scene, -0.9, 1.6, 0.9, 0.35, 34);
  for (let i = 0; i < 30; i++) { const b = cube(scene, 0.36, 0.012, 0.18, '#8cc47c', R(-2.6, 1.8), R(0.3, 3.8), R(-0.6, 1.6), { side: THREE.DoubleSide }); b.rotation.set(R(-1.2, 1.2), R(0, 3), R(-1.2, 1.2)); }
  return out(scene, view(1.4, 13), '#ffc4d0', 0.14, 0.2); };

SC.resCartelHoard = () => { team('#3c3c48');
  const scene = miami();
  palm(scene, -5.4, -5, 7.4, -0.06); palm(scene, 5.2, -6, 8.2, 0.1); palm(scene, -8.5, -11, 7, 0.08); palm(scene, 9, -12, 7.6, -0.08);
  house(scene, -9.5, -15, 6, 5, '#ffb0c4', '#f2e2a0'); house(scene, 9.5, -16, 6, 6, '#8fd6c8', '#ff6fa8');
  money(scene, 0, -1.4, 3.1, 2.1, 520);
  { const m = soldier(scene, 0, -1.35, 1.57, 'bos', { s: 14, y: 1.85, ...IDLE }); arm(m, 0, [0.15, 0.9, 0.55], [0.05, 1, 0.1]); }
  soldier(scene, -2.9, 0.9, 1.2, 'sic', { s: 13, ex: { tg: 1, rc: 0 } }); soldier(scene, 2.9, 0.8, 1.95, 'sic', { s: 13, ex: { tg: 1, rc: 0 } });
  gold(scene, -1.6, 1.8, 5); gold(scene, 2.0, 2.1, 4);
  A.box(scene, 1.1, 0.7, 0.8, '#8a5a3a', -4.1, 0, 1.6, 0.3); shards(scene, V(-4.1, 0.75, 1.6), 14, 0.42);
  { const m = soldier(scene, 4.4, -0.4, 2.5, 'smu', { s: 13, mv: 60, ...IDLE }); shards(scene, hand(m, 0).add(V(0, -0.2, 0)), 6, 0.2); }
  light(scene, V(0, 4.5, 3), '#ffe8c0', 8, 16);
  return out(scene, view(1.6, 13), '#ffd0c0', 0.14, 0.3); };

SC.resCartelFight = () => { team('#3c3c48');
  const scene = miami([34, 220]);
  house(scene, -7.5, -10, 5.4, 4.4, '#8fd6c8', '#ff6fa8'); house(scene, 7.8, -11, 5.4, 5.2, '#ffb0c4', '#f2e2a0');
  palm(scene, -4.4, -6, 7, -0.1); palm(scene, 4.2, -7, 7.6, 0.12);
  const to = V(-14, 1.5, -2);
  shoot(scene, soldier(scene, 0.3, 0.8, 2.95, 'uzi0', { s: 13, ...AIM }), { to, f: 1.0, up: 1.45 });
  shoot(scene, kneel(soldier(scene, 1.9, -0.3, 3.0, 'uzi3', { s: 13, ...AIM })), { to, f: 1.0, up: 0.95 });
  shoot(scene, soldier(scene, 3.4, -1.4, 3.0, 'uzi6', { s: 13, ...AIM }), { to, f: 1.0, up: 1.45 });
  put(scene, 'bik', { s: 12, x: -2.4, z: -1.5, ang: 3.0, mv: 200 }); dust(scene, -0.6, -1.7, 18);
  sandbags(scene, 2.4, 1.8, 4, -0.15, '#c89c84'); A.smoke(scene, V(-9, 1, -9), { n: 10, r: 1.4, h: 8, op: 0.35, drift: 2 });
  for (let i = 0; i < 46; i++) cube(scene, 0.05, 0.02, 0.11, '#d8b25a', R(-1.5, 4), 0.02, R(1.2, 3.6), { emissive: '#3a2800' }).rotation.y = R(0, 3);
  return out(scene, view(1.4, 12.5), '#ffc4d0', 0.14, 0.4); };

SC.resCartelVeh = () => { team('#3c3c48');
  const scene = miami([36, 240]);
  cube(scene, 40, 0.04, 6.4, '#b98a80', 0, 0.02, -1.5); for (let x = -18; x < 18; x += 2.6) cube(scene, 1.3, 0.05, 0.14, '#fff0e4', x, 0.035, -1.5);
  for (let x = -13; x <= 14; x += 5.4) palm(scene, x + R(-1, 1), -8 - R(0, 2), R(6, 7.6), R(-0.12, 0.12));
  house(scene, -10, -17, 6, 5, '#ffe1a0', '#5cc8c0'); house(scene, 9, -18, 7, 6, '#c8b4f0', '#ff6fa8');
  put(scene, 'nar', { s: 11.5, x: -0.6, z: 0.2, ang: 2.55, mv: 160, ex: { tg: 1, rc: 0.3, ga: -0.9 } });
  put(scene, 'nar', { s: 10.5, x: 5.2, z: -3.6, ang: 2.8, mv: 160, ex: { tg: 1, rc: 0.3 } });
  dust(scene, 2.2, -0.9, 30); dust(scene, 7.6, -4.3, 20);
  A.flash(scene, V(-2.9, 2.0, 1.4), V(-1, 0.05, 0.3).normalize(), 0.8); A.tracer(scene, V(-3.2, 2.0, 1.5), V(-10, 2.3, 3.4));
  light(scene, V(-2, 4, 5), '#fff0dc', 8, 18);
  return out(scene, view(1.5, 12.5), '#ffc4d0', 0.14, 0.3); };

/* ================= KRASNY VEKTOR: the columns ================= */
SC.resKrasnyOil = () => { team('#e2ae1c');
  const scene = ember([40, 260]);
  sunDisc(scene, V(4, 5, -70), 8, '#ffb040');
  for (const [x, z, h] of [[-6.5, -12, 9], [-1.2, -17, 11.5], [5.8, -14, 10], [12, -22, 12], [-13, -22, 12]]) { A.derrick(scene, x, z, h); fire(scene, V(x, h * 1.1, z), 0.8, false); A.smoke(scene, V(x, h * 1.14, z), { n: 10, r: 1.1, h: 8, op: 0.55, drift: 4 }); }
  for (const z of [-5.5, -4.6]) rod(scene, V(-12, 0.45, z), V(12, 0.45, z), 0.24, '#2e2420');
  put(scene, 'tgr', { s: 10.5, x: 3.7, z: -2.0, ang: 2.35 });
  for (const [x, z] of [[-3.9, 0.2], [-3.1, -0.3], [-3.5, 0.9], [-2.5, 0.5]]) barrel(scene, x, z);
  { const m = soldier(scene, -0.9, 0.4, 1.2, 'eli', { s: 13, ...IDLE }); }
  { const m = noGun(soldier(scene, 0.9, 0.9, 1.9, 'rek0', { s: 13, mv: 40, ...IDLE })); arm(m, 0, [0.6, -0.4, 0.2], [0.95, 0.2, -0.1]); arm(m, 1, [0.6, -0.4, -0.2], [0.95, 0.2, 0.1]); const c = hand(m, 0).lerp(hand(m, 1), 0.5); barrel(scene, c.x, c.z + 0.1, '#1c1a1a'); scene.children.slice(-3).forEach((o) => { o.position.y += c.y - 0.55; }); }
  rubble(scene, 36, '#3a2c22'); light(scene, V(-1, 4, 4), '#ffc080', 9, 18);
  return out(scene, view(1.4, 13), '#ff9a50', 0.18, 0.5); };

SC.resKrasnyFire = () => { team('#e2ae1c');
  const scene = ember([30, 190]);
  for (const [x, z] of [[-9, -12], [-13, -18], [-4, -20], [11, -19]]) { fire(scene, V(x, 0.6, z), 1.6); }
  put(scene, 'lob', { s: 9.5, x: 2.4, z: -2.6, ang: 2.75 });
  const jet = (from, to, n, r) => { for (let i = 0; i < n; i++) { const t = i / n, p = from.clone().lerp(to, t).add(V(R(-0.1, 0.1) * (1 + t * 4), R(-0.1, 0.2) * (1 + t * 4) + Math.sin(t * 3.14) * 0.2, R(-0.1, 0.1) * (1 + t * 3))); A.sprite(scene, A.puffTex, p, r * (0.35 + t * 1.8), t < 0.3 ? '#ffe08a' : t < 0.7 ? '#ff9a2a' : '#e0481a', 0.85); if (i % 3 === 0) A.sprite(scene, A.glowTex, p, r * (0.6 + t * 2.4), '#ff8a20', 0.5); } };
  jet(V(-0.3, 1.9, -1.6), V(-8.5, 1.0, -0.8), 46, 1.0); light(scene, V(-4, 2.4, -0.5), '#ff8a20', 14, 14);
  { const m = soldier(scene, -0.2, 1.2, 2.95, 'flame', { s: 13, ...AIM }); jet(m.group.position.clone().add(V(-1.3, 1.25, 0.15)), V(-8, 0.8, 2.2), 34, 0.6); }
  soldier(scene, 2.3, 1.0, 2.85, 'flame', { s: 13, mv: 40, ...AIM });
  fire(scene, V(-7.4, 0.3, -0.6), 1.1); rubble(scene, 46, '#2a201a', 2); light(scene, V(2, 4, 4), '#ffd0a0', 6, 16);
  return out(scene, view(1.4, 13), '#ff9a50', 0.18, 0.6); };

SC.resKrasnyInf = () => { team('#e2ae1c');
  const scene = ember([36, 220]);
  A.derrick(scene, -12, -22, 12); A.derrick(scene, 13, -24, 13); sunDisc(scene, V(0, 4.5, -70), 7, '#ffb040');
  for (let row = 3; row >= 0; row--) for (let i = -3; i <= 3; i++) { const x = i * 1.55 + (row % 2) * 0.5 + R(-0.1, 0.1), z = -3 - row * 2.1; soldier(scene, x, z, 1.57, (i + row) % 2 ? 'rek0' : 'rek1', { s: 12.5, mv: 50, t: 1000 + (i + 3) * 120 + row * 37, ...IDLE }); }
  soldier(scene, -2.2, 0.6, 1.3, 'eli', { s: 13.5, ...AIM }); soldier(scene, 2.3, 0.5, 1.85, 'snk', { s: 13.5, ...IDLE });
  flag(scene, -5.2, -5, 5.4, '#c8302a', 0.8); flag(scene, 5.0, -7, 6.0, '#c8302a', 0.85);
  rubble(scene, 30, '#3a2c22'); light(scene, V(-2, 4, 4), '#ffc890', 9, 18); light(scene, V(3, 3, 2), '#ffb060', 6, 12);
  return out(scene, view(1.7, 12.5), '#ff9a50', 0.16, 0.45); };

/* ================= the two big cards of each decision: name over the top fifth, words under the picture ================= */
const big = (eye = 2.2, dist = 15, x = 0) => A.camera(V(x, eye, dist), V(x, eye - dist * GOLD40, 0), 40);

SC.forkStahl = () => { team('#4c7d4a');
  const scene = green([44, 260]);
  hall(scene, -13, -18, 9, 6, 5, '#a8aca0'); hall(scene, 13, -20, 10, 7, 5, '#b8bcb0');
  put(scene, 'mas', { s: 9.6, x: 0.3, z: -1.2, ang: 1.95, mv: 30 });
  put(scene, 'kol', { s: 9, x: -7.4, z: -6.5, ang: 1.2 }); put(scene, 'kol', { s: 9, x: 7.8, z: -7.5, ang: 2.0 });
  soldier(scene, -5.0, 1.0, 1.3, 'ak', { s: 13, ex: { tg: 1, rc: 0 } }); soldier(scene, 5.2, 0.6, 1.9, 'jav', { s: 13, ex: { tg: 1, rc: 0 } });
  dust(scene, -2.6, -2.8, 16, '#c8c4a8'); dust(scene, 3.4, -2.8, 14, '#c8c4a8');
  light(scene, V(-4, 6, 5), '#fff1d0', 10, 26); A.ridge(scene, -120, 8, '#6c8a78', 320);
  return out(scene, big(2.3), '#9fffd8', 0.1, 0.3); };

SC.forkLuftkampf = () => { team('#4c7d4a');
  const scene = green([60, 300]);
  put(scene, 'dro', { s: 10, x: -3.6, y: 2.4, z: -2.0, ang: 0.35, mv: 80, ex: { tg: 1, rc: 0.3 } });
  put(scene, 'dro', { s: 8, x: -8.4, y: 4.2, z: -11, ang: 0.3, mv: 80 });
  put(scene, 'mini', { s: 10, x: -1.8, z: -1.2, ang: 0.5, ex: { tg: 1, rc: 0.3, el: 0.6 } });
  put(scene, 'vos', { s: 8, x: 6.0, y: 3.1, z: -5.0, ang: 2.6 });
  A.boom(scene, V(6.2, 3.9, -4.4), 1.3); A.smoke(scene, V(7.6, 4.6, -5.6), { n: 12, r: 1.1, h: 4, op: 0.65, drift: 3 });
  A.tracer(scene, V(-1.4, 3.6, -1.4), V(5.4, 3.9, -4.6)); A.tracer(scene, V(-0.4, 2.2, -0.7), V(5.6, 3.6, -4.8)); A.flash(scene, V(-0.6, 2.2, -0.6), V(1, 0.4, -0.4).normalize(), 0.9);
  A.trail(scene, V(-2.0, 3.8, -1.6), V(5.6, 4.1, -4.4), { n: 36, r: 0.22 });
  hall(scene, -12, -22, 9, 4, 5, '#a8aca0'); hall(scene, 12, -24, 9, 5, 5, '#b8bcb0'); A.ridge(scene, -120, 8, '#6c8a78', 320);
  light(scene, V(5, 4, -3), '#ff9a40', 14, 12);
  return out(scene, big(2.5), '#9fffd8', 0.1, 0.45); };

SC.forkPax = () => { team('#3c3c48');
  const scene = miami([50, 280]);
  house(scene, -8, -9, 5, 5.2, '#ffb0c4', '#f2e2a0'); house(scene, 0, -11, 9, 6.0, '#fff0e0', '#ff6fa8'); house(scene, 8, -9, 5, 5.2, '#8fd6c8', '#f2e2a0');
  palm(scene, -5.0, -5.5, 7.2, -0.08); palm(scene, 5.0, -5.5, 7.6, 0.1); palm(scene, -11, -5, 6.4, 0.1); palm(scene, 11.5, -5.5, 6.8, -0.1);
  // the don on his dais, the family in a line beside him, all in vests
  cube(scene, 3.2, 0.5, 1.8, '#e8d8d0', 0, 0.25, -1.2);
  { const m = soldier(scene, 0, -1.2, 1.57, 'bos', { s: 15, y: 0.5, ...IDLE }); arm(m, 0, [0.6, -0.2, 0.5], [0.7, 0.6, 0.1]); }
  ['sic', 'sic', 'uzi0', 'erp', 'uzi4', 'smu'].forEach((w, i) => { const side = i % 2 ? 1 : -1, k = Math.floor(i / 2); soldier(scene, side * (2.2 + k * 1.65), -0.7 + k * 0.55, 1.57 - side * 0.12, w, { s: 13, ex: { tg: w === 'sic' ? 1 : 0, rc: 0 } }); });
  money(scene, -2.0, 1.2, 0.8, 0.45, 60); money(scene, 2.1, 1.3, 0.8, 0.45, 60); gold(scene, 0, 1.0, 6);
  sunDisc(scene, V(0, 7.5, -70), 6, '#fff0c0'); light(scene, V(0, 4, 4), '#ffe8c8', 9, 18);
  return out(scene, big(2.2, 14), '#ffd0c0', 0.14, 0.3); };

SC.forkJunta = () => { team('#3c3c48');
  const scene = miami([50, 280]);
  put(scene, 'shm', { s: 10.5, x: -4.6, z: -2.6, ang: 1.0 });
  put(scene, 'apc', { s: 10.5, x: 4.9, z: -3.0, ang: 2.15 });
  put(scene, 'hal', { s: 9.5, x: 0.6, y: 3.6, z: -6.5, ang: 1.9, mv: 80 });
  put(scene, 'shm', { s: 9, x: -11, z: -10, ang: 1.3 }); put(scene, 'apc', { s: 9, x: 11.5, z: -11, ang: 1.9 });
  // the bag changes hands
  { const a = noGun(soldier(scene, -1.05, 0.9, 0.1, 'bos', { s: 14, ...IDLE })), b = noGun(soldier(scene, 1.05, 0.9, 3.04, 'sic', { s: 14, ...IDLE }));
    arm(a, 0, [0.75, -0.45, 0.1], [0.95, 0.05, -0.1]); arm(b, 0, [0.75, -0.45, -0.1], [0.95, 0.05, 0.1]);
    const c = hand(a, 0).lerp(hand(b, 0), 0.5); cube(scene, 0.62, 0.42, 0.36, '#3a3028', c.x, c.y - 0.18, c.z); money(scene, c.x, c.z, 0.28, 0.12, 14, c.y + 0.02); }
  soldier(scene, -3.0, 0.4, 1.0, 'uzi2', { s: 13, ex: { tg: 1, rc: 0 } }); soldier(scene, 3.0, 0.4, 2.2, 'uzi5', { s: 13, ex: { tg: 1, rc: 0 } });
  palm(scene, -8, -6, 7.2, -0.08); palm(scene, 8.5, -6.5, 7.8, 0.1); house(scene, -14, -18, 8, 6, '#ffb0c4', '#f2e2a0'); house(scene, 14, -19, 8, 7, '#8fd6c8', '#ff6fa8');
  light(scene, V(-2, 5, 5), '#fff0dc', 9, 22);
  return out(scene, big(2.3, 14), '#ffc4d0', 0.14, 0.3); };

const toned = (o) => { o.mesh.material.fragmentShader = o.mesh.material.fragmentShader.replace(/\}\s*$/, '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'); return o; };
SC.forkWarhead = () => { team('#e2ae1c');
  const scene = ember([90, 700]);
  const B = V(20, 0, -300), Rn = 52; for (const o of [toned(mushroom(Rn, 3.1)), toned(ring(Rn, 2.2))]) { o.set(4.6); o.mesh.position.add(B); scene.add(o.mesh); }
  A.sprite(scene, A.glowTex, V(B.x, 26, B.z), 190, '#ff9a30', 0.5);
  put(scene, 'vol', { s: 10, x: -3.4, z: -2.2, ang: 0.55, ex: { er: 1, nk: 1 } });
  soldier(scene, 2.6, 0.9, 4.45, 'eli', { s: 14, ...IDLE }); soldier(scene, 4.2, 0.4, 4.25, 'rek0', { s: 14, ...IDLE });
  A.ridge(scene, -240, 9, '#3a1a10', 500); A.ridge(scene, -130, 4, '#2a140c', 300, 30); rubble(scene, 40, '#2a201a');
  light(scene, V(-3, 5, 5), '#ffc080', 9, 20); light(scene, V(6, 4, -4), '#ff8a30', 10, 20);
  return out(scene, big(2.4), '#ffa860', 0.18, 0.55); };

SC.forkWalze = () => { team('#e2ae1c');
  const scene = ember([44, 260]);
  for (const [x, z, h] of [[-12, -20, 12], [-4, -30, 14], [9, -24, 13], [17, -30, 14]]) { A.derrick(scene, x, z, h); fire(scene, V(x, h * 1.1, z), 1.2); }
  put(scene, 'zar', { s: 10.5, x: 0, z: -0.8, ang: 1.6, mv: 70 });
  put(scene, 'zar', { s: 10, x: -6.2, z: -5.5, ang: 1.45, mv: 70 }); put(scene, 'zar', { s: 10, x: 6.4, z: -6.0, ang: 1.75, mv: 70 });
  put(scene, 'zar', { s: 9.5, x: -2.6, z: -13, ang: 1.6, mv: 70 }); put(scene, 'zar', { s: 9.5, x: 10.5, z: -15, ang: 1.7, mv: 70 }); put(scene, 'zar', { s: 9.5, x: -11, z: -15, ang: 1.5, mv: 70 });
  dust(scene, -2.8, -1.8, 22, '#b06a40'); dust(scene, 3.0, -2.0, 22, '#b06a40'); dust(scene, -7, -7, 16, '#a05a34'); dust(scene, 7.2, -7.5, 16, '#a05a34');
  flag(scene, -3.4, -3, 4.6, '#c8302a', 0.7); sunDisc(scene, V(0, 6, -70), 8, '#ffb040');
  light(scene, V(-4, 5, 5), '#ffc080', 10, 22); A.ridge(scene, -130, 6, '#3a1a10', 320);
  return out(scene, big(2.3, 14), '#ff9a50', 0.18, 0.5); };

/* ================= the four strikes of 01.01.2027 (tac-new.js): tac<Name> = the card of the choice (720 x 1080), wide<Name> = wiki and unit bar ================= */
const { buildChute, buildMine } = await import('/tac-new-fx.js'), { buildPlane } = await import('/gunship-fx.js');
const LIFT = 9; // a man of size 10 is this much bigger than in the game: the canopy grows with him
const planeAt = (scene, col, span, p, yaw, roll = 0) => { const g = buildPlane(col), b = new THREE.Box3().setFromObject(g).getSize(V(0, 0, 0)); g.scale.multiplyScalar(span / Math.max(b.x, b.z)); g.position.copy(p); g.rotation.set(0, yaw, roll); scene.add(g); return g; };
const jumper = (scene, x, y, z, s, w, ang, tilt) => {
  const m = soldier(scene, 0, 0, ang, w, { s, ...IDLE }), c = buildChute('#3f7fd0'), g = new THREE.Group(); scene.remove(m.group); g.add(m.group, c); c.scale.setScalar(s / 2.88); c.position.y = 0.42 * s / 2.88;
  const d = m.dyn; if (d?.legs) for (const l of d.legs) { l.hip.rotation.set(0, 0, l.side > 0 ? 0.35 : 0.12, 'YXZ'); l.knee.rotation.set(0, 0, -0.5); }
  g.position.set(x, y, z); g.rotation.z = tilt; g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(g); return g;
};
const low = (eye, dist) => A.camera(V(0, eye, dist), V(0, eye + dist * GOLD40, 0), 40); // the horizon on the lower golden section, as with the atom bomb: the picture is in the sky
const paraScene = (wide) => { team('#4d7fc4');
  const scene = ember([60, 420]), k = wide ? 1.5 : 1;
  planeAt(scene, '#4d7fc4', 15, V(-8.5 * k, 27, -62), 0.5, 0.1);
  jumper(scene, 2.2 * k, 1.5, -13, LIFT, 'ak', 1.9, 0.07); jumper(scene, -5.2 * k, 5.2, -30, LIFT, 'snp', 1.3, -0.08); jumper(scene, 7.6 * k, 9.5, -38, LIFT, 'ak', 1.7, 0.1); jumper(scene, -9 * k, 15, -58, LIFT, 'ak', 1.5, 0.05); jumper(scene, 3.4 * k, 17, -66, LIFT, 'ak', 1.5, -0.07);
  A.desertCity(scene, { at: 2450, dark: true });
  for (const [x, z] of [[-7, -34], [6, -40], [13, -44]]) { fire(scene, V(x, 0.3, z), 1.2); light(scene, V(x, 3, z), '#ff8a30', 8, 40); }
  for (let i = 0; i < 9; i++) { const a = V(R(-9, 9) * k, 0.6, -34), b = a.clone().add(V(R(-4, 4), R(6, 15), R(-3, 6))); A.tracer(scene, a.clone().lerp(b, 0.5), b, '#ffd070', 0.05); }
  soldier(scene, -2.9 * k, 1.5, 1.1, 'ak', { s: LIFT, ...AIM });
  return out(scene, low(1.3, 13), '#ff9a50', 0.2, 0.45); };
SC.tacPara = () => paraScene(false); SC.widePara = () => paraScene(true);

const reconScene = (wide) => { team('#4d7fc4', '#c0392b');
  const scene = ember([50, 330]), k = wide ? 1.5 : 1, c = V(0, 0, -16);
  A.desertCity(scene, { at: 2450, dark: true });
  put(scene, 'rad', { x: 0.6, z: 1.5, ang: 2.5, s: 9 });
  const green2 = (geo, op, y) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#4dff9a', transparent: true, opacity: op, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.rotation.x = -Math.PI / 2; m.position.set(c.x, y, c.z); scene.add(m); return m; };
  for (let i = 0; i < 16; i++) green2(new THREE.CircleGeometry(17, 12, 1.0 + i * 0.07, 0.07), 0.03 + i * 0.022, 0.16); for (const r of [5.6, 11.3, 17]) green2(new THREE.RingGeometry(r - 0.07, r, 96), 0.6, 0.18);
  for (const [x, z, t] of [[-3.4, -9, 'kol'], [4.2, -11, 'tgr']]) { const m = put(scene, t, { x: x * k, z, ang: 1.3, s: 9 }); m.group.traverse((o) => { if (o.isMesh) o.material = new THREE.MeshBasicMaterial({ color: '#59ffa4', transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false }); }); light(scene, V(x * k, 2, z), '#4dff9a', 2, 9); A.sprite(scene, A.glowTex, V(x * k, 1.6, z), 5, '#4dff9a', 0.12); }
  for (let i = 0; i < 4; i++) { const m = soldier(scene, (-5 + i * 3.1) * k, -14 - (i % 2) * 2, 1.4, 'ak', { s: 9, ...AIM }); m.group.traverse((o) => { if (o.isMesh) o.material = new THREE.MeshBasicMaterial({ color: '#59ffa4', transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false }); }); }
  return out(scene, A.camera(V(0, 4.2, 15), V(0, 4.2 - 15 * GOLD40, 0), 40), '#7affb0', 0.14, 0.5); };
SC.tacRecon = () => reconScene(false); SC.wideRecon = () => reconScene(true);

const driveScene = (wide) => { team('#3c3c48', '#6f747c');
  const scene = miami([60, 330]), k = wide ? 1.5 : 1;
  for (const [x, z, h, col] of [[-9, -24, 6, '#8fd6c8'], [-2.4, -27, 7.5, '#ffb0c4'], [5, -25, 6, '#ffe1a0'], [12, -28, 8, '#c8b4f0']]) { cube(scene, 6.4, h, 5, col, x, h / 2, z); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) cube(scene, 1, 1.1, 0.1, '#4a5a68', x - 2 + i * 2, 1.9 + j * 2.3, z + 2.55); }
  palm(scene, -6.5 * k, -13, 8, -0.06); palm(scene, 6.4 * k, -15, 8.6, 0.08); palm(scene, 1.5, -21, 7.5, 0.1);
  [[0.7, 4.6, 1.35, -0.9], [-2.9, 0.6, 1.62, 0.8], [3.7, -1.4, 1.5, -0.7], [-0.6, -5.6, 1.6, 0.9], [-5.6, -8, 1.5, 0.7], [5.6, -9, 1.6, -0.8]].forEach(([x, z, ang, aim]) => {
    x *= wide ? 1 : 0.72; const m = put(scene, 'bku', { x: x * k, z, ang, mv: 200, s: 9, ex: { tg: 1, rc: 0.5, ga: aim } }), at = V(x * k - Math.sign(aim) * 1.25, 2.5, z + 0.5), to = at.clone().add(V(-Math.sign(aim) * 7, -0.9, 3)), dir = to.clone().sub(at).normalize();
    A.flash(scene, at, dir, 0.9, '#ffb040'); for (let i = 0; i < 3; i++) A.tracer(scene, at.clone().addScaledVector(dir, 0.8 + i * 1.7), at.clone().addScaledVector(dir, 1.6 + i * 1.7), '#fff1a8', 0.035);
    for (let i = 0; i < 5; i++) A.sprite(scene, A.puffTex, V(x * k + R(-0.8, 0.8), R(0.2, 1), z - 1.4 - i * 0.7), 0.9 + i * 0.4, '#e8b8a0', 0.4, false); void m; });
  for (let i = 0; i < 20; i++) A.sprite(scene, A.puffTex, V(R(-5, 5) * k, 0.15, R(1, 8)), R(0.3, 0.7), '#e8c0a8', 0.5, false);
  return out(scene, view(1.7, 13), '#ffb8a0', 0.16, 0.35); };
SC.tacDrive = () => driveScene(false); SC.wideDrive = () => driveScene(true);

const minesScene = (wide) => { team('#c0392b', '#6f747c');
  const scene = ember([46, 300]), k = wide ? 1.5 : 1, mine = (x, z, s = 2.3, rx = 0) => { const g = buildMine(); g.scale.setScalar(0.01 * s); g.position.set(x, 0, z); g.rotation.x = rx; scene.add(g); const b = new THREE.Box3().setFromObject(g).getSize(V(0, 0, 0)); return b; };
  for (const [x, z] of [[-1.5, 6.2], [1.5, 4.2], [-2.7, 1.8], [0.5, 0.3], [3.3, -1.6], [-1.2, -3.2], [2, -6], [-4.2, -5.4]]) { mine(x * k, z); A.sprite(scene, A.glowTex, V(x * k + 0.3, 0.34, z), 0.5, '#ff3a26', 0.9); }
  kneel(soldier(scene, 1.9 * k, 2.3, 2.7, 'gue', { s: 9, ...IDLE }), 0.5);
  const t = put(scene, 'tec', { x: -1.2 * k, y: 1.3, z: -13, ang: 1.2, s: 9 }); t.group.rotation.z = 0.3; t.group.rotation.x = -0.16;
  A.boom(scene, V(-1.4 * k, 0.3, -12), 2.4); light(scene, V(-1.4 * k, 2.5, -10), '#ff9a40', 14, 46); A.smoke(scene, V(-1.4 * k, 3, -15), { n: 14, r: 2.4, h: 16, color: '#1d1a18', op: 0.7, drift: 4 });
  for (let i = 0; i < 26; i++) { const a = R(0, 6.28), q = R(1.5, 5.5); const b = cube(scene, R(0.1, 0.35), R(0.1, 0.3), R(0.1, 0.3), '#3a2a1e', -1.4 * k + Math.cos(a) * q, R(0.8, 6), -12 + Math.sin(a) * 2); b.rotation.set(R(0, 3), R(0, 3), 0); }
  return out(scene, view(1.7, 13), '#ff9a50', 0.2, 0.45); };
SC.tacMines = () => minesScene(false); SC.wideMines = () => minesScene(true);
