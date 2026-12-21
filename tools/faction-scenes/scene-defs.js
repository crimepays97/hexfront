const A = window.__api, { THREE, V, R } = A;
const S = 10; // natural models are about a tenth of a world unit per metre
const put = (scene, k, o = {}) => A.place(scene, k, { s: S, ...o });
const fwd = (a) => V(Math.cos(a), 0, Math.sin(a));
const at = (o, f, up, side = 0) => { const p = o.group.position.clone(), a = -o.group.rotation.y, d = fwd(a); return p.addScaledVector(d, f).add(V(0, up, 0)).addScaledVector(V(-d.z, 0, d.x), side); };
const shoot = (scene, o, { f = 1.4, up = 1.5, side = 0, to, col = '#ffd070', s = 1, tr = '#fff1a8', n = 2 } = {}) => { const m = at(o, f, up, side), d = to.clone().sub(m).normalize(); A.flash(scene, m, d, s, col); for (let i = 0; i < n; i++) { const e = m.clone().addScaledVector(d, R(3, 8)).add(V(R(-.4, .4), R(-.2, .5), R(-.4, .4))); A.tracer(scene, m.clone().addScaledVector(d, R(0.8, 1.6)), e, tr, 0.025); } };

SCENES.aegis = () => {
  A.current.own = '#3fa34d'; A.current.enemy = '#7a7f86';
  const scene = A.base([[0, '#0a2c3a'], [0.30, '#1c6a74'], [0.52, '#59b3a6'], [0.66, '#f0d7a0'], [0.72, '#e9c68a'], [1, '#8a8a6c']], '#cfd8b8', 60, 230, '#fff1d0', V(-22, 26, 18), ['#cfeaff', '#6a6a4a', 1.15]);
  A.ground(scene, { base: '#a9a27c', dark: '#7e7a58', rough: 0.35 });
  A.sprite(scene, A.glowTex, V(-26, 10, -120), 60, '#fff0c0', 0.6); A.sprite(scene, A.glowTex, V(-26, 10, -120), 14, '#ffffff', 1);
  A.ridge(scene, -150, 14, '#4f7f78', 180); A.ridge(scene, -118, 9, '#5d8c80', 180, 20);
  for (let i = 0; i < 9; i++) A.turbine(scene, -70 + i * 16 + R(-3, 3), -95 - (i % 3) * 14, 17 + (i % 2) * 3, '#eef3f2', R(0, 6));
  for (let i = 0; i < 6; i++) { const p = A.box(scene, 6, 0.3, 3, '#1d3552', 30 + i * 7, 1.2, -60 - (i % 2) * 5, 0); p.rotation.z = -0.35; }
  // far: the enemy line burning
  A.boom(scene, V(30, 1.5, -46), 3.2); A.fire(scene, V(20, 0, -36), 1.6); A.smoke(scene, V(20, 1, -36), { n: 14, r: 2.6, h: 26, op: 0.7 }); A.smoke(scene, V(32, 1, -52), { n: 14, r: 3, h: 30, op: 0.7 });
  put(scene, 'zar', { x: 16, z: -24, ang: 2.7 }); A.fire(scene, V(16, 2.5, -24), 1.4); A.smoke(scene, V(16, 3, -24), { n: 10, r: 2, h: 14, op: 0.7 });
  // mid: the Mastodon fires
  const ma = 0.12, mas = put(scene, 'mas', { x: -1.5, z: 3, ang: ma, ex: { rc: 0.7, ta: ma } });
  const mz = at(mas, 6.3, 3.0); A.flash(scene, mz, fwd(ma).add(V(0, 0.08, 0)), 2.2, '#ffe2a0'); A.smoke(scene, mz.clone().add(V(0, 0.2, 0)), { n: 9, r: 1.5, h: 4, color: '#cfc8b8', op: 0.5, drift: 3 });
  A.tracer(scene, mz, V(42, 3.5, -12), '#fff4c8', 0.07);
  const kol = put(scene, 'kol', { x: 11, z: -8, ang: 0.0, ex: { rc: 0.5, ta: 0.0 } }); A.flash(scene, at(kol, 4.5, 2.4), fwd(0), 1.4, '#ffe2a0');
  put(scene, 'med', { x: -13, z: -12, ang: 0.2 });
  // foreground: the squad
  const sx = [[-1.5, 19.5, 0.3, 1.0], [1.9, 16, 0.1, 1.0], [-6.5, 10, 0.25, 1.0], [6, 8.5, 0.0, 1.0]];
  sx.forEach(([x, z, a], i) => { const o = put(scene, 'sol', { x, z, ang: a, w: 'ak', ex: { tg: 1, rc: 0.35 } }); shoot(scene, o, { f: 1.3, up: 1.5, to: V(30, 2, -22), s: 0.5, n: 2 }); });
  const jv = put(scene, 'sol', { x: 8.5, z: 13, ang: 0.15, w: 'jav', ex: { tg: 1, rc: 0.5 } });
  A.trail(scene, at(jv, 1, 1.8), V(26, 15, -26), { n: 24, r: 0.3, op: 0.6 }); A.smoke(scene, at(jv, -1.4, 1.5), { n: 7, r: 1.2, h: 1.5, color: '#e8e2d4', op: 0.5, drift: -3 });
  // air: the Cobra with rockets, the bomber high up
  put(scene, 'dro', { x: 3, y: 10, z: 2, ang: -0.1, mv: 100, ex: { rc: 0.2 } });
  A.trail(scene, V(7, 9.5, 1), V(26, 6, -16), { n: 18, r: 0.28 }); A.trail(scene, V(6, 9.5, 4), V(24, 5, -12), { n: 18, r: 0.28 });
  put(scene, 'bmb', { x: -6, y: 23, z: -22, ang: -0.3, mv: 100 });
  A.trail(scene, V(-36, 29, -14), V(-11, 28, -22), { n: 24, r: 0.6, op: 0.3, head: '#ffffff' });
  return { scene, cam: A.camera(V(0, 3.4, 26), V(0.5, 2.6, -12), 64), grade: { tint: '#7fffe0', tintA: 0.22, bloom: 0.2 } };
};

/* ---------- more helpers ---------- */
const jet = (scene, a, b, r = 0.5, n = 7) => { const d = b.clone().sub(a), L = d.length(), dn = d.clone().normalize(); for (let i = 0; i < n; i++) { const tt = i / (n - 1), p = a.clone().addScaledVector(d, tt * 0.92), rad = 0.22 + tt * 0.9, len = L / n * 2.4; const c = new THREE.Mesh(new THREE.ConeGeometry(rad, len, 10, 1, true), A.bas(i % 2 ? '#ff7d1e' : '#ffc23c', 0.5, true)); c.position.copy(p).addScaledVector(dn, len * 0.2); c.quaternion.setFromUnitVectors(V(0, 1, 0), dn.clone().negate()); scene.add(c); A.sprite(scene, A.glowTex, p, rad * 5.5, tt < 0.4 ? '#ffd27a' : '#ff6a14', 0.75); } A.sprite(scene, A.glowTex, b, 5, '#ff5a10', 0.7); A.smoke(scene, b.clone().add(V(0, 1.6, 0)), { n: 8, r: r * 3.5, h: r * 10, color: '#1b1512', op: 0.6, drift: 1 }); };
const sandbags = (scene, x, z, n = 6, ang = 0, col = '#a39063') => { for (let r = 0; r < 2; r++) for (let i = 0; i < n - r; i++) { const m = A.box(scene, 1.5, 0.55, 0.8, col, 0, 0, 0, 0); m.position.set(x + Math.cos(ang) * (i * 1.55 + r * 0.78), 0.28 + r * 0.55, z + Math.sin(ang) * (i * 1.55 + r * 0.78)); m.rotation.y = -ang + R(-0.1, 0.1); } };
const wall = (scene, x, z, w, h, col = '#8c7a5c', ry = 0) => { const m = A.box(scene, w, h, 0.9, col, x, 0, z, ry); for (let i = 0; i < 3; i++) { const b = A.box(scene, R(0.5, 1.2), R(0.3, 0.6), 0.9, col, x + R(-w / 2, w / 2), 0, z + R(1, 2.4)); b.rotation.y = R(0, 3); } return m; };
const bill = (scene, p) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.28), new THREE.MeshBasicMaterial({ color: R(0, 1) < 0.5 ? '#6ec47a' : '#9edc9a', side: THREE.DoubleSide })); m.position.copy(p); m.rotation.set(R(0, 3), R(0, 3), R(0, 3)); scene.add(m); };
const diamond = (scene, p, s = 0.5) => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(s, 0), new THREE.MeshBasicMaterial({ color: '#eaf8ff' })); m.position.copy(p); m.scale.y = 1.3; m.rotation.y = R(0, 3); scene.add(m); A.sprite(scene, A.glowTex, p, s * 6, '#bfe8ff', 0.8); };
const flag = (scene, x, z, h, col) => { const pole = A.box(scene, 0.12, h, 0.12, '#2a211a', x, 0, z); const f = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.9, 8, 3), new THREE.MeshLambertMaterial({ color: col, side: THREE.DoubleSide })); const p = f.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 2.2) * 0.35); f.geometry.computeVertexNormals(); f.position.set(x + 1.7, h - 1.1, z); scene.add(f); };

SCENES.krasny = () => {
  A.current.own = '#e2ae1c'; A.current.enemy = '#6f747c';
  const scene = A.base([[0, '#120807'], [0.28, '#3b130c'], [0.5, '#9a3414'], [0.62, '#e8741e'], [0.7, '#f6a640'], [1, '#2a1a12']], '#8a3a1a', 50, 190, '#ffb070', V(24, 22, 14), ['#ffcaa0', '#2a1a12', 1.0]);
  A.ground(scene, { base: '#44352b', dark: '#1d1511', rough: 0.3 });
  A.sprite(scene, A.glowTex, V(30, 8, -110), 120, '#ff8a30', 0.8); A.sprite(scene, A.glowTex, V(30, 8, -110), 26, '#fff0b0', 1);
  A.ridge(scene, -140, 12, '#2a120c', 180);
  for (let i = 0; i < 7; i++) { const x = -60 + i * 20 + R(-4, 4), z = -85 - (i % 3) * 12, d = A.derrick(scene, x, z, 20 + (i % 2) * 6); const fl = V(x + 7, 20 + (i % 2) * 6, z); A.fire(scene, fl, 3.2); A.smoke(scene, fl.clone().add(V(0, 3, 0)), { n: 12, r: 4, h: 40, op: 0.75, drift: 5 }); }
  for (let i = 0; i < 5; i++) { const b = A.box(scene, 6, 5, 6, '#2a2220', -50 + i * 26, 0, -70, 0); }
  // far: burning enemy
  A.boom(scene, V(32, 1.5, -40), 3.4); A.smoke(scene, V(32, 1, -40), { n: 14, r: 3, h: 30, op: 0.8 }); put(scene, 'kol', { x: 22, z: -28, ang: 2.8 }); A.fire(scene, V(22, 2.5, -28), 1.5);
  // the Volga launches a Scud
  const vol = put(scene, 'vol', { x: -15, z: -16, ang: 0.3 }); A.trail(scene, V(-12, 6, -16), V(-10, 34, -18), { n: 40, r: 0.7, op: 0.75, color: '#e6d6c4', head: '#ffb040' });
  // the Babushka salvo
  const bab = put(scene, 'bab', { x: 8.5, z: -8, ang: 0.2 }); for (let i = 0; i < 6; i++) A.trail(scene, at(bab, 1, 3.4, (i - 2.5) * 0.45), V(2 + i * 2.2, 16 + i * 2.2, -48 - i * 2.5), { n: 26, r: 0.2, op: 0.55 });
  // the main tank fires
  const zr = put(scene, 'zar', { x: -3.5, z: 6.5, ang: 0.18, ex: { rc: 0.8, ta: 0.18 } }); const zm = at(zr, 4.8, 2.5); A.flash(scene, zm, fwd(0.18), 1.5, '#ffc060'); A.smoke(scene, zm, { n: 9, r: 1.8, h: 4, color: '#2a2018', op: 0.6, drift: 3 }); A.tracer(scene, zm, V(34, 3, -30), '#ffd890', 0.08);
  put(scene, 'btr', { x: 14, z: 14, ang: 0.0, ex: { rc: 0.3 } });
  // foreground infantry: the Scorcher with a stream of fire
  const fl = put(scene, 'sol', { x: -1.2, z: 20, ang: 0.35, w: 'flame', ex: { tg: 1, rc: 0.3 } }); jet(scene, at(fl, 2.2, 1.5), V(12, 1.0, 11), 0.5, 7);
  [[3, 16, 0.2], [-6, 12, 0.3]].forEach(([x, z, a]) => { const o = put(scene, 'sol', { x, z, ang: a, w: 'rek0', ex: { tg: 1, rc: 0.35 } }); shoot(scene, o, { f: 1.3, up: 1.5, to: V(30, 2, -20), s: 0.5, n: 2, col: '#ffb860' }); });
  put(scene, 'vos', { x: 7, y: 12, z: 0, ang: 0.0, mv: 100, ex: { rc: 0.2 } }); A.trail(scene, V(11, 11.5, 1), V(32, 6, -20), { n: 16, r: 0.3 });
  return { scene, cam: A.camera(V(0, 3.4, 26), V(0.5, 2.8, -12), 64), grade: { tint: '#ff8a40', tintA: 0.3, bloom: 0.28 } };
};

SCENES.cartel = () => {
  A.current.own = '#3c3c48'; A.current.enemy = '#6f747c';
  const scene = A.base([[0, '#150a22'], [0.26, '#4a1a52'], [0.46, '#c0443c'], [0.6, '#f58a3a'], [0.68, '#ffc060'], [1, '#2a1a12']], '#c46a3a', 55, 210, '#ffc482', V(-18, 16, 14), ['#ffd2b0', '#3a2418', 1.05]);
  A.ground(scene, { base: '#a07a4e', dark: '#5e4228', rough: 0.35 });
  A.sprite(scene, A.glowTex, V(-30, 6, -120), 130, '#ff9a40', 0.8); A.sprite(scene, A.glowTex, V(-30, 6, -120), 28, '#fff2c0', 1);
  A.ridge(scene, -150, 16, '#4a1c30', 180); A.ridge(scene, -105, 9, '#321422', 180, 12);
  // hacienda
  A.box(scene, 28, 7, 10, '#e6d2b0', 28, 0, -70); A.box(scene, 30, 1.6, 12, '#8a2a1a', 28, 7, -70); A.box(scene, 8, 11, 8, '#e6d2b0', 12, 0, -72); A.box(scene, 9, 1.5, 9, '#8a2a1a', 12, 11, -72);
  for (let i = 0; i < 6; i++) A.box(scene, 2.2, 3.2, 0.4, '#2a1410', 18 + i * 4.2, 0, -64.6);
  for (let i = 0; i < 9; i++) A.palm(scene, -50 + i * 13 + R(-3, 3), -58 - (i % 3) * 9, 9 + (i % 4) * 2, R(-0.25, 0.25));
  A.palm(scene, -13, 8, 11, 0.2); A.palm(scene, 15, -2, 12, -0.2);
  // enemy burning
  A.boom(scene, V(30, 1.5, -40), 3.0); A.smoke(scene, V(30, 1, -40), { n: 14, r: 3, h: 28, op: 0.8 }); put(scene, 'kol', { x: 19, z: -26, ang: 2.8 }); A.fire(scene, V(19, 2.4, -26), 1.5);
  // the Matador and the Bufalo: bribed army
  const sh = put(scene, 'shm', { x: 9, z: -8, ang: 0.3, ex: { rc: 0.6, ta: 0.3 } }); A.flash(scene, at(sh, 4.4, 2.2), fwd(0.3), 1.8, '#ffd890'); A.smoke(scene, at(sh, 4.4, 2.2), { n: 7, r: 1.4, h: 3, color: '#d4c8b0', op: 0.5, drift: 2 });
  put(scene, 'apc', { x: -12, z: -9, ang: 0.0, ex: { rc: 0.3 } });
  // the Narco pickup drifts
  const nar = put(scene, 'nar', { x: 1.5, z: 4, ang: 0.6, mv: 100, ex: { rc: 0.2 } }); A.smoke(scene, V(-3, 0.6, 3), { n: 12, r: 2.4, h: 3, color: '#c9a574', op: 0.7, drift: -4 }); A.tracer(scene, at(nar, 1, 2.6, 0.4), V(30, 4, -10), '#ffe9a0', 0.04); A.tracer(scene, at(nar, 0.4, 2.7, -0.6), V(31, 3, -16), '#ffe9a0', 0.04);
  put(scene, 'bik', { x: 4.2, z: 13, ang: 0.5, mv: 120 }); A.smoke(scene, V(1.5, 0.6, 12), { n: 9, r: 1.8, h: 2.4, color: '#c9a574', op: 0.6, drift: -3 });
  // boss SUV and boss
  put(scene, 'bsv', { x: -13, z: 0, ang: 0.9 }); put(scene, 'sol', { x: -7.5, z: 2, ang: 0.5, w: 'bos', ex: { tg: 1, rc: 0.3 } });
  // hoodlums with Uzis
  [[-1.4, 19.5, 0.3], [2.0, 16.5, 0.1], [-6.2, 10.5, 0.25]].forEach(([x, z, a]) => { const o = put(scene, 'sol', { x, z, ang: a, w: 'uzi', ex: { tg: 1, rc: 0.4 } }); shoot(scene, o, { f: 1.3, up: 1.5, to: V(30, 2, -22), s: 0.5, n: 3, col: '#ffcc66' }); });
  put(scene, 'hal', { x: -4, y: 11, z: -2, ang: 0.5, mv: 100, ex: { rc: 0.2 } }); A.trail(scene, V(-1, 10.5, 0), V(24, 5, -18), { n: 16, r: 0.3 });
  for (let i = 0; i < 90; i++) bill(scene, V(R(-14, 14), R(1.2, 22), R(-14, 8)));
  for (let i = 0; i < 9; i++) diamond(scene, V(R(-3, 4), R(0.5, 4), R(8, 20)), R(0.1, 0.2));
  return { scene, cam: A.camera(V(0, 3.4, 26), V(0.5, 2.8, -12), 64), grade: { tint: '#ff7a50', tintA: 0.28, bloom: 0.3 } };
};

SCENES.freedom = () => {
  A.current.own = '#d8382f'; A.current.enemy = '#6f747c';
  const scene = A.base([[0, '#1d2740'], [0.28, '#5b5a86'], [0.48, '#d88a78'], [0.6, '#ffc58a'], [0.68, '#ffe3b0'], [1, '#6a5a44']], '#e0b890', 55, 200, '#ffe0b0', V(20, 14, 16), ['#ffe8d0', '#5a4632', 1.1]);
  A.ground(scene, { base: '#a59068', dark: '#6e5a3a', rough: 0.6 });
  A.sprite(scene, A.glowTex, V(34, 6, -115), 130, '#ffd090', 0.85); A.sprite(scene, A.glowTex, V(34, 6, -115), 24, '#ffffff', 1);
  A.ridge(scene, -150, 24, '#6a5a78', 200); A.ridge(scene, -112, 15, '#7e6a68', 200, 15); A.ridge(scene, -86, 8, '#8c7660', 200, -10);
  // ruined village behind, flags of the rebels
  wall(scene, -22, -48, 9, 5, '#6e5d46'); wall(scene, -9, -52, 7, 7, '#7a6850'); wall(scene, 18, -50, 10, 4.5, '#6e5d46'); A.box(scene, 8, 6, 7, '#7a6850', -34, 0, -60);
  for (const [x, z] of [[-22, -47.4], [-9, -51.4], [18, -49.4]]) A.box(scene, 1.4, 1.6, 0.3, '#1a130d', x, 1.6, z);
  flag(scene, -4, -34, 9, '#d8382f'); flag(scene, 26, -42, 7, '#d8382f');
  // enemy tank burning, hit by the bottle
  A.boom(scene, V(26, 1.5, -30), 3); put(scene, 'kol', { x: 12, z: -14, ang: 2.9 }); A.fire(scene, V(12, 2.4, -14), 1.8); A.smoke(scene, V(12, 2.6, -14), { n: 14, r: 2.6, h: 26, op: 0.8 });
  sandbags(scene, -5.5, 12.4, 5, -0.05, '#7d6c48'); sandbags(scene, 1.5, 9, 4, 0.05, '#7d6c48');
  const pk = put(scene, 'pkr', { x: -6.5, z: 0, ang: 0.15, ex: { rc: 0.5 } }); A.flash(scene, at(pk, 3.8, 2.4, 0.8), fwd(0.15), 1.4, '#ffd890');
  put(scene, 'plz', { x: -17, z: -9, ang: 0.0 });
  const tc = put(scene, 'tec', { x: 4.5, z: 3.5, ang: 0.35, mv: 100, ex: { rc: 0.2 } }); A.flash(scene, at(tc, 1.6, 3.2), fwd(0.25), 1.4, '#ffd890'); A.smoke(scene, V(0.5, 0.6, 4.5), { n: 9, r: 1.9, h: 2.4, color: '#c9ad80', op: 0.6, drift: -3 }); A.tracer(scene, at(tc, 1.6, 3.2), V(36, 3, -14), '#ffe9a0', 0.04);
  put(scene, 'dhe', { x: 2, y: 10, z: -2, ang: 0.0, mv: 100, ex: { rc: 0.2 } }); A.trail(scene, V(5, 9.5, -1), V(28, 5, -20), { n: 14, r: 0.25 });
  [[-3.8, 12.5, 0.2], [-1.0, 12.3, 0.25], [3.4, 9, 0.1]].forEach(([x, z, a]) => { const o = put(scene, 'sol', { x, z, ang: a, w: 'gue', y: 0.45, ex: { tg: 1, rc: 0.35 } }); shoot(scene, o, { f: 1.3, up: 1.5, to: V(30, 2, -20), s: 0.5, n: 2 }); });
  const ml = put(scene, 'sol', { x: -1.4, z: 19, ang: 0.3, w: 'mol', ex: { tg: 1, rc: 0.4 } }); A.trail(scene, at(ml, 1, 1.9), V(10, 2, -12), { n: 16, r: 0.18, op: 0.4, head: '#ff7a1a' }); A.fire(scene, V(10.5, 0, -12.5), 1.4); A.fire(scene, V(12, 0, -11), 0.9);
  const rk = put(scene, 'sol', { x: 3.6, z: 15, ang: 0.15, w: 'rkt', ex: { tg: 1, rc: 0.5 } }); A.trail(scene, at(rk, 1, 1.7), V(14, 4, -14), { n: 18, r: 0.26, op: 0.55 });
  put(scene, 'sol', { x: 7, z: 11, ang: 0.0, w: 'gur', ex: { tg: 1, rc: 0.3 } });
  return { scene, cam: A.camera(V(0, 3.4, 26), V(0.5, 2.8, -12), 64), grade: { tint: '#ffb070', tintA: 0.28, bloom: 0.24 } };
};

