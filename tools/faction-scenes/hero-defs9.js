// hero-defs9.js - the pictures of the mode Classic (docs/features/probe-abwurf-akte.md): sit<Card> = one of the twelve situation cards, sitDrop = the supply crate.
// Dev only, rendered by show-new.mjs (names sit*) to public/img/sit, 720 x 480. The name stands on the dark lower edge: the action lies in the upper two thirds.
const A = window.__api, { THREE, V, R } = A, H = window.__hero;
const { put, soldier, fire, light, sunI, arm, hand, shoot, flag, sandbags, sunDisc, bld } = H, SC = window.SCENES;
const team = (c, e = '#6f747c') => { A.current.own = c; A.current.enemy = e; };
const TERRA = '#4c7d4a', NUNCA = '#d8382f', KRASNY = '#e2ae1c', FAMILIA = '#3c3c48';
const IDLE = { ex: { tg: 0, rc: 0 } }, AIM = { ex: { tg: 1, rc: 0.25 } };
const mat = (col, o = {}) => new THREE.MeshLambertMaterial({ color: col, ...o });
const mesh = (scene, geo, col, p, o = {}) => { const m = new THREE.Mesh(geo, mat(col, o)); m.position.copy(p); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
const cube = (scene, w, h, d, col, x, y, z, o = {}) => mesh(scene, new THREE.BoxGeometry(w, h, d), col, V(x, y, z), o);
const rod = (scene, a, b, r, col) => { const d = b.clone().sub(a), m = mesh(scene, new THREE.CylinderGeometry(r, r, d.length(), 10), col, a.clone().add(b).multiplyScalar(0.5)); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m; };
const noGun = (m) => { m.dyn.wg?.scale.setScalar(0.0001); return m; };
const kneel = (m, lean = 0.2) => { const d = m.dyn; for (const l of d.legs) { const i = l.side > 0 ? 0 : 1; l.hip.rotation.set(0, 0, [1.5, 0.1][i], 'YXZ'); l.knee.rotation.set(0, 0, -[1.5, 1.62][i]); l.foot.rotation.set(0, 0, 0); }
  d.pel.rotation.set(0, 0, 0); d.pel.position.set(0, 4.4 * d.S, 0); d.up.rotation.set(0, 0, -lean); m.group.updateMatrixWorld(true); return m; };
/** The eye looks slightly down past the men, so that the action stands above the name. */
const cam = (eye = 2, dist = 12, down = 0.12, fov = 34, x = 0) => A.camera(V(x, eye, dist), V(x, eye - dist * down, 0), fov);
const out = (scene, c, tint = '#ffc890', tintA = 0.14, bloom = 0.35) => ({ scene, cam: c, grade: { tint, tintA, bloom, vig: 0.38 } });
const day = (fog = [46, 260]) => { const s = A.base([[0, '#5b8fb8'], [0.25, '#a8c4cc'], [0.42, '#ecd9ae'], [0.5, '#f6e4bc'], [1, '#8a7a58']], '#dcc9a0', fog[0], fog[1], '#fff0d0', V(-24, 30, 28), ['#dfeaf4', '#8a7650', 1.15]); sunI(s, 3.0, '#fff0d0'); A.ground(s, { base: '#b8975c', dark: '#8a6d3e', rough: 0.25, size: 700 }); return s; };
const dusk = (fog = [40, 240]) => { const s = A.base([[0, '#2c3450'], [0.25, '#8a5a5c'], [0.42, '#ee9a58'], [0.5, '#ffc87c'], [1, '#5a4632']], '#c08a60', fog[0], fog[1], '#ffc890', V(-28, 18, 24), ['#c8c8e4', '#6a4c34', 1.0]); sunI(s, 2.9, '#ffc890'); A.ground(s, { base: '#8f6f48', dark: '#54402a', rough: 0.3, size: 700 }); return s; };
const night = (fog = [26, 170]) => { const s = A.base([[0, '#0c1424'], [0.3, '#1c2c46'], [0.5, '#3a4c66'], [1, '#1c1e22']], '#1e2c42', fog[0], fog[1], '#9ab8f0', V(-20, 32, 20), ['#6a86b8', '#20222a', 1.0]); sunI(s, 1.6, '#a8c0f0'); A.ground(s, { base: '#5c5848', dark: '#33322c', rough: 0.3, size: 700 }); return s; };
/** The real desert town of the game as the backdrop: its near edge at z, x = shifts another part of it before the lens. */
const street = (scene, z = -16, { x = 0, y = 0 } = {}) => { const { wrap } = A.desertCity(scene, { at: 2500 }); wrap.rotation.y = Math.PI / 2; wrap.position.set(0, 0, 0); wrap.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(wrap); wrap.position.set(x - (b.min.x + b.max.x) / 2, y, z - b.max.z); wrap.updateMatrixWorld(true); return wrap; };
const dust = (scene, x, z, n, col = '#c8a878', r = 1) => { for (let i = 0; i < n; i++) A.sprite(scene, A.puffTex, V(x + R(-1.8, 1.8) * r, R(0.1, 0.8) * r, z + R(-0.7, 0.7) * r), R(0.8, 2) * r, col, 0.42, false); };
const sparks = (scene, p, n = 34, r = 0.7) => { A.sprite(scene, A.glowTex, p, r * 1.7, '#ffd080', 0.95); A.sprite(scene, A.glowTex, p, r * 0.5, '#ffffff', 1); for (let i = 0; i < n; i++) A.sprite(scene, A.glowTex, p.clone().add(V(R(-r, r), R(-r * 0.6, r), R(-r, r))), R(0.05, 0.14), i % 3 ? '#ffb040' : '#fff0c0', 1); };
const rubble = (scene, n, col = '#7a6448', z0 = 1, z1 = 8) => { for (let i = 0; i < n; i++) A.rock(scene, R(-7, 7), R(z0, z1), R(0.05, 0.16), col); };
const crate = (scene, x, y, z, s = 1, ry = 0, col = '#8a6b42') => { const g = new THREE.Group(), add = (w, h, d, c, px, py, pz) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(px, py, pz); m.castShadow = m.receiveShadow = true; g.add(m); };
  add(1.5, 1, 1.1, col, 0, 0.55, 0); for (const h of [0.2, 0.55, 0.9]) add(1.54, 0.07, 1.14, '#5f4a2c', 0, h, 0); for (const k of [-0.72, 0.72]) for (const q of [-0.52, 0.52]) add(0.14, 1.04, 0.14, '#5f4a2c', k, 0.55, q); add(0.12, 1.08, 1.16, '#4c5a3a', -0.38, 0.56, 0); add(0.12, 1.08, 1.16, '#4c5a3a', 0.38, 0.56, 0);
  g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(s); scene.add(g); return g; };
const money = (scene, x, z, r, h, n, y0 = 0) => { for (let i = 0; i < n; i++) { const a = R(0, 6.28), d = Math.sqrt(R(0, 1)) * r, y = y0 + R(0, Math.max(0.06, h * (1 - d / r))); const b = cube(scene, 0.5, 0.13, 0.25, i % 3 ? '#79a86a' : '#9cc28a', x + Math.cos(a) * d, y + 0.07, z + Math.sin(a) * d * 0.7); b.rotation.set(R(-0.3, 0.3), R(0, 3.1), R(-0.3, 0.3)); b.add(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.26), mat('#f2e8d0'))); } };

Object.assign(H, { team, TERRA, NUNCA, KRASNY, FAMILIA, IDLE, AIM, mat, mesh, cube, rod, noGun, kneel, cam, out, day, dusk, night, street, dust, sparks, rubble, crate, money }); // for hero-defs12.js
/* ---------- Umrüsten: the tank is stripped, the next weapon hangs on the crane ---------- */
SC.sitRearm = () => { team(TERRA); const scene = dusk();
  for (const x of [-7.2, 7.2]) cube(scene, 0.5, 7, 0.5, '#4a4e50', x, 3.5, -4); cube(scene, 15.4, 0.6, 0.7, '#5a5f62', 0, 7, -4); cube(scene, 15, 7, 0.3, '#565246', 0, 3.5, -8);
  for (let x = -6; x <= 6; x += 3) cube(scene, 1.7, 0.7, 0.1, '#ffe2a0', x, 5.6, -7.8, { emissive: '#c08a30' });
  put(scene, 'kol', { s: 10, x: -2.2, z: -1.4, ang: 2.3 });
  rod(scene, V(2.7, 7, -4), V(2.7, 4.4, -1.4), 0.05, '#20242a'); rod(scene, V(1.2, 4.0, -1.2), V(5.2, 4.3, -1.8), 0.19, '#4b5248'); rod(scene, V(4.7, 4.26, -1.72), V(5.5, 4.32, -1.84), 0.27, '#3a4038'); cube(scene, 1.3, 0.75, 0.9, '#4b5248', 1.3, 4.05, -1.2);
  { const m = noGun(soldier(scene, 0.8, 1.2, 2.6, 'ak', { s: 13, ...IDLE })); arm(m, 0, [0.6, -0.2, 0.2], [0.95, 0.1, 0]); arm(m, 1, [0.6, -0.2, -0.2], [0.95, 0.1, 0]); rod(scene, V(0.05, 1.62, 0.55), V(-0.3, 1.5, 0.38), 0.045, '#2c3034'); rod(scene, V(0.4, 1.5, 0.75), V(0.05, 1.62, 0.55), 0.075, '#b8862c'); sparks(scene, V(-0.35, 1.5, 0.35), 46, 0.75); light(scene, V(0, 2, 1.4), '#ffb050', 9, 9); }
  { const m = noGun(soldier(scene, 3.4, 0.9, 1.3, 'gl', { s: 13, ...IDLE })); arm(m, 0, [0.2, 1, 0.3], [0.05, 1, 0]); arm(m, 1, [0.2, 1, -0.3], [0.05, 1, 0]); }
  crate(scene, 5.2, 0, 0.2, 0.9, 0.3); crate(scene, -5.6, 0, 1.0, 0.8, -0.4); light(scene, V(0, 5, 3), '#ffd8a0', 11, 22);
  return out(scene, cam(2.2, 12.5, 0.0, 36)); };

/* ---------- Doppelte Welle: the same column twice, one behind the other ---------- */
SC.sitTwice = () => { team(TERRA); const scene = day(); street(scene, -40);
  for (const [z, s] of [[0, 1], [-13, 1]]) { put(scene, 'kol', { s: 10 * s, x: 0, z: z - 1, ang: 1.57, mv: 70 }); dust(scene, -1.6, z - 2, 14); dust(scene, 1.6, z - 2, 14);
    for (const x of [-4.4, -2.7, 2.7, 4.4]) soldier(scene, x, z + R(-0.4, 0.4), 1.57, 'ak', { s: 13, mv: 65, ...IDLE }); }
  put(scene, 'dro', { s: 9, x: -4.6, y: 6.2, z: -7, ang: 1.4, mv: 100 }); put(scene, 'dro', { s: 9, x: 5.2, y: 7.2, z: -15, ang: 1.5, mv: 100 });
  return out(scene, A.camera(V(-5.5, 6.2, 13), V(0.5, 0.4, -5), 36), '#ffe0b0', 0.1, 0.25); };

/* ---------- Vorposten: tent, sandbags, mast and flag before the town ---------- */
SC.sitPost = () => { team(NUNCA); const scene = dusk(); street(scene, -2);
  const tent = new THREE.BufferGeometry(), w = 2.7, h = 2.7, d = 2.3; tent.setAttribute('position', new THREE.Float32BufferAttribute([-w, 0, d, w, 0, d, 0, h, d, -w, 0, -d, 0, h, -d, w, 0, -d, -w, 0, d, 0, h, d, 0, h, -d, -w, 0, d, 0, h, -d, -w, 0, -d, w, 0, d, w, 0, -d, 0, h, -d, w, 0, d, 0, h, -d, 0, h, d], 3)); tent.computeVertexNormals();
  const t = mesh(scene, tent, '#6f7048', V(-2.9, 0, -3), { side: THREE.DoubleSide }); t.rotation.y = 0.35; light(scene, V(-2.4, 1.2, 0.2), '#ffb060', 8, 8);
  { const m = mesh(scene, new THREE.PlaneGeometry(1.5, 1.9), '#2a2014', V(-2.05, 0.95, -0.72), { emissive: '#7a4410' }); m.rotation.y = 0.35; }
  flag(scene, 0.9, -2.6, 5.2, '#d8382f', 0.75); rod(scene, V(4.6, 0, -4), V(4.6, 7, -4), 0.07, '#30343a'); for (const y of [4.8, 5.6, 6.4]) rod(scene, V(4, y, -4), V(5.2, y, -4), 0.04, '#30343a'); A.sprite(scene, A.glowTex, V(4.6, 7.1, -4), 0.9, '#ff4030', 1);
  sandbags(scene, -5.6, 1.9, 3, 0.1); sandbags(scene, 1.6, 1.9, 4, -0.08); put(scene, 'tec', { s: 10, x: 4.2, z: -1.3, ang: 0.55 });
  soldier(scene, 0.4, 0.4, 0.9, 'gue', { s: 13, ...IDLE }); kneel(soldier(scene, 2.2, 0.9, 0.5, 'gue', { s: 13, ...AIM }), 0.05); { const m = soldier(scene, -1.0, 0.6, 1.4, 'rsn', { s: 13, ...IDLE }); arm(m, 0, [0.35, 0.95, 0.4], [0.1, 1, 0]); }
  crate(scene, -4.9, 0, 0.3, 0.85, 0.4); light(scene, V(1, 4, 4), '#ffd0a0', 9, 18);
  return out(scene, cam(2.2, 12.5, 0.02)); };

/* ---------- Zwangsräumung: the squad breaks into a house ---------- */
SC.sitGrab = () => { team(KRASNY); const scene = dusk([30, 200]);
  bld(scene, 2.5, -6.5, 17, 10, 8, { wall: '#c4ad84', tank: false }); street(scene, -13, { x: -14 });
  cube(scene, 2.9, 3.7, 0.3, '#c88a48', 1.2, 1.85, -2.5, { emissive: '#7a3c0c' }); for (const x of [-0.45, 2.85]) cube(scene, 0.35, 4, 0.5, '#5a4632', x, 2, -2.3); cube(scene, 3.7, 0.4, 0.5, '#5a4632', 1.2, 4, -2.3);
  { const g = cube(scene, 1.35, 3.3, 0.14, '#4a3626', 2.9, 1.3, -0.9); g.rotation.set(-0.5, -0.5, -0.45); } for (let i = 0; i < 22; i++) { const c = cube(scene, R(0.1, 0.5), 0.07, 0.12, '#6a4c30', R(-0.6, 3.4), R(0.2, 3.4), R(-1.8, 0.4)); c.rotation.set(R(0, 3), R(0, 3), R(0, 3)); }
  light(scene, V(1.2, 2.2, -1.2), '#ffb050', 13, 10); light(scene, V(-2, 4, 6), '#ffe0b8', 16, 18); A.sprite(scene, A.glowTex, V(1.2, 2, -2), 5, '#ffb050', 0.3);
  soldier(scene, 1.0, -0.6, -1.5, 'eli', { s: 13, mv: 80, ...AIM }); soldier(scene, -1.2, 0.5, -1.1, 'eli', { s: 13, mv: 80, ...AIM }); soldier(scene, -3.5, 0.9, -0.8, 'eli', { s: 13, mv: 80, ...AIM }); kneel(soldier(scene, 4.0, 0.9, -2.2, 'eli', { s: 13, ...AIM }), 0.05);
  flag(scene, 5.3, -2.0, 4.9, KRASNY, 0.7); dust(scene, 1.4, -1.2, 16, '#d8b080', 0.9); rubble(scene, 24);
  return out(scene, cam(2.0, 12, 0.02, 33), '#ffb870', 0.16, 0.45); };

/* ---------- Alles auf Rot: two tanks nose to nose under a red sky ---------- */
SC.sitRed = () => { team('#d8382f'); const scene = A.base([[0, '#2a0808'], [0.25, '#7a1410'], [0.42, '#e03a1c'], [0.5, '#ff8040'], [1, '#2a100c']], '#8a2418', 34, 200, '#ffb090', V(-10, 22, 26), ['#f0a090', '#3a1410', 1.0]); sunI(scene, 2.6, '#ffc0a0'); A.ground(scene, { base: '#6a3626', dark: '#2e1410', rough: 0.3, size: 700 });
  sunDisc(scene, V(0, 10, -80), 15, '#ff5028'); street(scene, -44);
  const a = put(scene, 'zar', { s: 11, x: -4.3, z: -1, ang: 0.16 }), b = put(scene, 'kol', { s: 11, x: 4.5, z: -1.4, ang: 3.0 });
  A.flash(scene, V(-0.9, 1.95, -0.5), V(1, 0, 0), 1.1, '#ffc070'); A.flash(scene, V(1.1, 2.0, -0.9), V(-1, 0, 0), 1.1, '#ffc070'); A.sprite(scene, A.glowTex, V(0.1, 2, -0.7), 5, '#ff7030', 0.7); for (let i = 0; i < 60; i++) A.sprite(scene, A.glowTex, V(R(-1.8, 2), R(0.6, 4.2), R(-1.5, 0.6)), R(0.06, 0.2), i % 3 ? '#ff9040' : '#ffe0a0', 1);
  dust(scene, -6, -1, 16, '#a04a30'); dust(scene, 6.4, -1.4, 16, '#a04a30'); light(scene, V(0, 2.4, 1.4), '#ff9050', 24, 14); light(scene, V(0, 5, 7), '#ffc0a0', 9, 20); rubble(scene, 30, '#4a2418');
  return out(scene, cam(1.9, 12.5, 0.0, 41), '#ff5030', 0.2, 0.5); };

/* ---------- Kopfgeld: the anti-tank man over a burning tank, money at his feet ---------- */
SC.sitBounty = () => { team(NUNCA); const scene = dusk(); street(scene, -34);
  A.wreckOf(scene, 'kol', { x: 2.4, z: -3.6, ang: 2.4, s: 12, seed: 0.4 }); A.fire(scene, V(2.0, 1.35, -3.6), 1.1); A.sprite(scene, A.glowTex, V(2.0, 2.0, -3.4), 3.2, '#ff8a30', 0.6); A.smoke(scene, V(2.3, 3.3, -5.4), { n: 18, r: 1.5, h: 16, op: 0.6, drift: 4 }); fire(scene, V(3.6, 1.1, -3.0), 0.7, false); light(scene, V(2, 2.4, -1.6), '#ff9040', 20, 14);
  { const m = soldier(scene, -2.2, 0.8, 0.25, 'rkt', { s: 15, ...IDLE }); }
  { const m = soldier(scene, -0.2, 0.2, 1.3, 'gue', { s: 13, ...IDLE }); arm(m, 0, [0.3, 0.95, 0.4], [0.1, 1, 0]); }
  money(scene, -1.7, 1.9, 0.75, 0.32, 26); money(scene, 0.7, 1.7, 0.5, 0.2, 14); rubble(scene, 26);
  light(scene, V(-2, 4, 5), '#ffd0a0', 10, 16);
  return out(scene, cam(2.0, 11.5, 0.0)); };

/* ---------- Schwarzmarkt: suitcases full of money in the headlights at night ---------- */
SC.sitMarket = () => { team(FAMILIA); const scene = night(); street(scene, -12, { x: 20 });
  put(scene, 'nar', { s: 11, x: -4.6, z: -3.4, ang: 0.75, ex: { rc: 0 } }); put(scene, 'bsv', { s: 10, x: 5.0, z: -3.6, ang: 2.4 });
  for (const [x, z] of [[-2.6, -1.7], [3.2, -2.0]]) { A.sprite(scene, A.glowTex, V(x, 1.2, z), 2.8, '#ffe8b0', 0.8); light(scene, V(x, 1.4, z + 0.6), '#ffe0a0', 9, 11); }
  { const c = cube(scene, 2.3, 0.75, 1.3, '#6a5232', 0.2, 0.38, 0.1); void c; } for (const [x, r] of [[-0.45, 0.15], [0.85, -0.12]]) { const a = cube(scene, 1.0, 0.16, 0.7, '#1e1c20', x, 0.86, 0.2); a.rotation.y = r; const l = cube(scene, 1.0, 0.7, 0.07, '#1e1c20', x, 1.24, -0.2); l.rotation.set(-0.25, r, 0); money(scene, x, 0.2, 0.36, 0.16, 16, 0.92); }
  { const m = noGun(soldier(scene, -1.9, 0.0, 0.1, 'bos', { s: 14, ...IDLE })); arm(m, 0, [0.6, -0.5, 0.1], [1, 0.1, 0]); } { const m = noGun(soldier(scene, 2.3, 0.0, 3.05, 'smu', { s: 14, ...IDLE })); arm(m, 1, [0.6, -0.5, 0], [1, 0.1, 0]); }
  soldier(scene, -3.5, 0.6, 0.6, 'uzi3', { s: 13, ...IDLE }); soldier(scene, 3.9, 0.5, 2.4, 'sic', { s: 13, ...IDLE }); light(scene, V(0.2, 3.2, 1.6), '#ffd890', 14, 10); crate(scene, 5.6, 0, 1.0, 0.8, 0.2);
  return out(scene, cam(2.2, 11.5, 0.03, 36), '#a8c0ff', 0.1, 0.45); };

/* ---------- Dritter Schlag: three jets, the bombs on their way, the town goes up ---------- */
SC.sitThird = () => { team(TERRA); const scene = dusk([60, 380]); street(scene, 12, { x: -8 });
  for (const [x, y, z, s] of [[-8.5, 11.5, -22, 10], [0.5, 9.6, -8, 12], [9.5, 12.6, -26, 10]]) { put(scene, 'bmb', { s, x, y, z, ang: 1.2, mv: 100 }); }
  for (const [x, y, z] of [[-1.0, 7.4, -9], [0.4, 6.0, -10], [1.6, 4.6, -11]]) { const g = mesh(scene, new THREE.CapsuleGeometry(0.22, 0.8, 6, 12), '#3a4034', V(x, y, z)); g.rotation.z = 0.35; }
  for (const [x, z, r] of [[-8, -26, 2.6], [1.5, -22, 3.2], [10.5, -27, 2.4]]) { A.boom(scene, V(x, 0.6, z), r); light(scene, V(x, 4, z + 3), '#ff9a40', 22, 40);
    for (let i = 0; i < 60; i++) { const q = R(-1, 1), d = R(0.9, 2.8) * (1.25 - Math.abs(q) * 0.6), m = A.sprite(scene, A.puffTex, V(x + q * r * 2.1, d * 0.12 + R(0, 0.5), z + r * 0.9 + R(0, 3)), d, i % 3 ? '#9c6c3e' : '#d89a58', 0.5, false); if (m?.material) { m.material.depthTest = false; m.renderOrder = 5; } } } // dust hides the line where the fire meets the ground
  rubble(scene, 30); return out(scene, A.camera(V(0, 2.2, 14), V(0, 5.0, -10), 46), '#ffb070', 0.18, 0.5); };

/* ---------- Letzter Mann: one man and the flag, wrecks all around ---------- */
SC.sitLast = () => { team(NUNCA); const scene = dusk([34, 210]); sunDisc(scene, V(5, 8, -90), 13, '#ffa050');
  A.wreckOf(scene, 'kol', { x: -6.2, z: -4.6, ang: 0.5, s: 11, seed: 0.62 }); A.wreckOf(scene, 'hmr', { x: 6.0, z: -4, ang: 2.4, s: 11, seed: 0.2 }); A.wreckOf(scene, 'zar', { x: 3.4, z: -13, ang: 1.2, s: 11, seed: 0.8 });
  A.smoke(scene, V(-6, 2, -5), { n: 14, r: 1.2, h: 9, op: 0.55, drift: 2.4 }); A.smoke(scene, V(6.2, 1.6, -4.4), { n: 12, r: 1, h: 8, op: 0.5, drift: 2 }); fire(scene, V(-5.4, 1.1, -4), 0.6, false);
  for (let i = 0; i < 90; i++) { const a = R(0, 6.28), d = Math.sqrt(R(0, 1)) * 2.6; A.rock(scene, Math.cos(a) * d, Math.sin(a) * d * 0.6, R(0.16, 0.42) * (1.25 - d / 3.4), ['#6a5238', '#7c6244', '#54432e'][i % 3]).position.y += Math.max(0, 0.75 - d * 0.32); }
  flag(scene, 0.55, -0.35, 5.4, '#d8382f', 0.85); { const m = soldier(scene, -0.35, 0, 1.15, 'gue', { s: 15, y: 0.75, ...IDLE }); arm(m, 0, [0.35, 0.3, 0.5], [0.3, 0.95, 0.1]); }
  light(scene, V(-2, 4, 5), '#ffd0a0', 9, 14); return out(scene, cam(1.8, 11, -0.03), '#ff9a58', 0.2, 0.45); };

/* ---------- Dachkommando: the machine gun fires from the roof over the town ---------- */
SC.sitRoof = () => { team(TERRA); const scene = day([60, 320]); scene.children.filter((o) => o.isMesh).forEach((o) => { o.position.y = -8; }); street(scene, -16, { y: -8, x: 6 });
  cube(scene, 15, 8, 9, '#c8b48c', -1, -4, -1); cube(scene, 15, 0.7, 0.4, '#d8c69c', -1, 0.35, -5.4); cube(scene, 0.4, 0.7, 9, '#d8c69c', -8.4, 0.35, -1); // the roof lies at height 0
  const g = put(scene, 'mg', { s: 11.5, x: 0.4, z: -1.8, ang: -0.75, ex: { rc: 0.2 } }); shoot(scene, g, { f: 2.0, up: 1.5, to: V(12, 0, -16), s: 1.1, n: 4 }); light(scene, V(2, 2, -3.4), '#ffc070', 12, 9);
  kneel(soldier(scene, -3.0, -1.6, -0.9, 'ak', { s: 13, ...AIM }), 0.05); { const m = soldier(scene, 3.6, -0.2, -0.6, 'gl', { s: 13, ...IDLE }); arm(m, 0, [0.95, 0.2, 0], [1, 0.1, 0]); }
  sandbags(scene, -5.6, -3.4, 3, 0.05); crate(scene, -5.4, 0, -0.6, 0.8, 0.3); rod(scene, V(4.9, 0, -4), V(4.9, 4.6, -4), 0.05, '#30343a'); for (let i = 0; i < 26; i++) cube(scene, 0.05, 0.03, 0.12, '#d8b25a', R(-0.8, 2.6), 0.03, R(-0.4, 1.2), { emissive: '#3a2800' }).rotation.y = R(0, 3);
  A.smoke(scene, V(14, 1, -24), { n: 12, r: 1.6, h: 10, op: 0.4, drift: 3 }); return out(scene, cam(3.2, 10.5, 0.12, 36), '#ffe0b0', 0.1, 0.3); };

/* ---------- Funkstille: men slip through the dark below a dead mast ---------- */
SC.sitHush = () => { team(KRASNY); const scene = night([12, 60]); 
  { const top = V(5.4, 6.0, -6.5), foot = V(1.0, 0, -8); for (const [a, b] of [[-0.45, -0.45], [0.45, -0.45], [0, 0.5]]) rod(scene, foot.clone().add(V(a, 0, b)), top.clone().add(V(a * 0.4, 0, b * 0.4)), 0.07, '#4a5464'); for (let i = 1; i < 9; i++) { const c = foot.clone().lerp(top, i / 9), k = 0.45 * (1 - i / 15); rod(scene, c.clone().add(V(-k, 0, -k)), c.clone().add(V(k, 0.4, -k)), 0.045, '#4a5464'); rod(scene, c.clone().add(V(k, 0, -k)), c.clone().add(V(0, 0.4, k)), 0.045, '#4a5464'); }
    const dish = mesh(scene, new THREE.SphereGeometry(1.25, 20, 10, 0, 6.29, 0, 1.0), '#8a98ac', top.clone().add(V(-0.9, 0.2, 0.3)), { side: THREE.DoubleSide }); dish.rotation.set(-1.15, 0, 0.55); rod(scene, top.clone().add(V(-0.75, 0, -0.1)), top.clone().add(V(-0.5, -0.45, 1.3)), 0.05, '#c0ccdc'); sparks(scene, top.clone().add(V(-0.3, 0, 0.3)), 26, 0.6); light(scene, top.clone().add(V(0, 0, 1)), '#a0d0ff', 12, 9); }
  soldier(scene, -3.9, 0.2, 0.25, 'eli', { s: 14, mv: 45, ...AIM }).dyn.up.rotation.z = -0.45; soldier(scene, -1.6, 0.6, 0.2, 'eli', { s: 14, mv: 45, ...AIM }).dyn.up.rotation.z = -0.45; kneel(soldier(scene, 1.2, 0.9, 0.15, 'snk', { s: 14, ...AIM }), 0.05);
  for (let i = 0; i < 46; i++) A.sprite(scene, A.puffTex, V(R(-11, 11), R(0, 1.3), R(-9, 3)), R(2.4, 5), '#5a7294', 0.2, false);
  light(scene, V(-6, 4.5, 3), '#8ab0ff', 14, 16); light(scene, V(4, 3.6, 4), '#7a9ce0', 8, 14); return out(scene, cam(1.9, 11.5, -0.02, 36), '#80a8ff', 0.16, 0.4); };

/* ---------- Bergung: a wreck hangs on the crane ---------- */
SC.sitSalvage = () => { team(NUNCA); const scene = day(); street(scene, -40);
  rod(scene, V(6.0, 0, -4.4), V(6.0, 3.2, -4.4), 0.42, '#c89a28'); rod(scene, V(6.0, 3.0, -4.4), V(0.4, 8.2, -3.2), 0.24, '#d8a82c'); rod(scene, V(6.0, 1.6, -4.4), V(3.6, 5.0, -3.9), 0.14, '#5a5f62'); cube(scene, 3.6, 1.1, 2.6, '#8a7430', 6.6, 0.75, -4.6); for (const z of [-3.2, -6]) cube(scene, 4.4, 0.8, 0.7, '#2a2826', 6.6, 0.4, z);
  rod(scene, V(0.4, 8.2, -3.2), V(0.4, 4.9, -3.0), 0.05, '#20242a');   const w = A.wreckOf(scene, 'kol', { x: 0.3, y: 2.0, z: -3.0, ang: 0.25, s: 11, seed: 0.4 }); w.rotation.z = -0.08; w.updateMatrixWorld(true); { const b = new THREE.Box3().setFromObject(w), up = 3.9 - b.max.y; w.position.y += up; w.updateMatrixWorld(true); for (const kx of [0.4, 0.6]) for (const kz of [0.3, 0.7]) rod(scene, V(0.4, 4.9, -3.0), V(b.min.x + (b.max.x - b.min.x) * kx, 2.75, b.min.z + (b.max.z - b.min.z) * kz), 0.04, '#20242a'); } dust(scene, 0.3, -2.6, 14); A.wreckOf(scene, 'hmr', { x: -6.6, z: -5, ang: 0.8, s: 11, seed: 0.7 });
  { const m = noGun(soldier(scene, -2.7, 0.9, 0.5, 'gue', { s: 14, ...IDLE })); arm(m, 0, [0.25, 0.95, 0.4], [0.1, 1, 0]); arm(m, 1, [0.25, 0.95, -0.4], [0.1, 1, 0]); } { const m = noGun(soldier(scene, 2.9, 0.8, 2.7, 'grb', { s: 13, ...IDLE })); arm(m, 0, [0.6, 0.3, 0.2], [0.95, 0.3, 0]); }
  for (let i = 0; i < 16; i++) { const p = cube(scene, R(0.4, 1.0), 0.07, R(0.3, 0.7), ['#8a5a3c', '#6f7468', '#a0704a'][i % 3], R(-1.2, 1.4), R(0.05, 0.3), R(0.8, 2.2)); p.rotation.set(R(-0.2, 0.2), R(0, 3), R(-0.2, 0.2)); }
  return out(scene, cam(2.4, 13, -0.02, 37), '#ffe0b0', 0.1, 0.25); };

/* ---------- the supply crate: it comes down on its parachute, men of both sides run ---------- */
SC.sitDrop = () => { team(TERRA, '#d8382f'); const scene = dusk(); street(scene, 0);
  crate(scene, 0, 3.4, -3, 1.9, 0.5); const c = mesh(scene, new THREE.SphereGeometry(3.4, 28, 12, 0, 6.29, 0, 1.3), '#c2b48a', V(0, 6.6, -3), { side: THREE.DoubleSide }); c.scale.y = 0.8;
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; rod(scene, V(0, 5.3, -3), V(Math.cos(a) * 3.25, 7.35, -3 + Math.sin(a) * 3.25), 0.018, '#3a3428'); }
  for (const [x, z, a] of [[-5.0, 0, 0.35], [-3.3, 0.9, 0.3], [-6.4, -1.4, 0.2]]) soldier(scene, x, z, a, 'ak', { s: 13, mv: 95, ...IDLE });
  for (const [x, z, a] of [[5.0, 0, 2.8], [3.4, 0.9, 2.85], [6.5, -1.3, 2.95]]) soldier(scene, x, z, a, 'gue', { s: 13, mv: 95, ...IDLE });
  light(scene, V(0, 3, 1.5), '#ffd0a0', 12, 14);
  return out(scene, cam(2.4, 13, -0.09, 40)); };

/* ---------- nine of them hang in the main menu too (Bene 24.12.2026), 16:9: node tools/faction-scenes/show-new.mjs <url> public/img/show aegis15,... ---------- */
Object.assign(SC, { aegis15: SC.sitRearm, aegis16: SC.sitThird, aegis17: SC.sitRoof, aegis18: SC.sitDrop, krasny13: SC.sitGrab, krasny14: SC.sitRed, cartel23: SC.sitMarket, freedom14: SC.sitBounty, freedom15: SC.sitSalvage });
