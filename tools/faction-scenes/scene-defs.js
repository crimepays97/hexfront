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
  // the Mastodon as the hero: infantry on all sides, Cobras and bombers above it in formation (technology, order, air power)
  const cam = A.stage(1.9, 0.29, 1000);
  A.smoke(scene, V(26, 1, -50), { n: 14, r: 2.6, h: 22, op: 0.6 }); A.boom(scene, V(24, 1.5, -56), 2.2);
  A.pic(scene, 'mas', 0.5, 16.5, { ang: 1.22, ex: { rc: 0, ta: 1.22 } });
  for (const [x, z, a, w] of [[0.16, 8.6, 1.0, 'ak'], [0.84, 8.6, 1.9, 'ak'], [0.27, 12, 1.1, 'jav'], [0.76, 12, 1.8, 'snp'], [0.12, 15, 1.1, 'gl'], [0.89, 15, 1.7, 'ak'], [0.22, 21, 1.2, 'ak'], [0.80, 21, 1.6, 'ak']]) A.pic(scene, 'sol', x, z, { ang: a, w, mv: 60, ex: { tg: w === 'ak' ? 1 : 0, rc: 0 } });
  A.pic(scene, 'dro', 0.22, 24, { y: 6.3, ang: 1.0, mv: 100 }); A.pic(scene, 'dro', 0.79, 24, { y: 6.3, ang: 2.1, mv: 100 });
  A.pic(scene, 'bmb', 0.5, 52, { y: 17, ang: 1.5, mv: 100 }); A.pic(scene, 'bmb', 0.36, 66, { y: 17.5, ang: 1.5, mv: 100 }); A.pic(scene, 'bmb', 0.64, 66, { y: 17.5, ang: 1.5, mv: 100 });
  for (const x of [-5, 5]) A.smoke(scene, V(x, 0.3, 8), { n: 6, r: 1.5, h: 1.2, color: '#cfc4a0', op: 0.4, drift: x > 0 ? 2 : -2 });
  return { scene, cam, grade: { tint: '#7fffe0', tintA: 0.22, bloom: 0.2 } };
};

/* ---------- more helpers ---------- */
const jet = (scene, a, b, r = 0.5, n = 7, k = 1) => { const d = b.clone().sub(a), L = d.length(), dn = d.clone().normalize(); for (let i = 0; i < n; i++) { const tt = i / (n - 1), p = a.clone().addScaledVector(d, tt * 0.92), rad = (0.22 + tt * 0.9) * k, len = L / n * 2.4; const c = new THREE.Mesh(new THREE.ConeGeometry(rad, len, 10, 1, true), A.bas(i % 2 ? '#ff7d1e' : '#ffc23c', 0.5, true)); c.position.copy(p).addScaledVector(dn, len * 0.2); c.quaternion.setFromUnitVectors(V(0, 1, 0), dn.clone().negate()); scene.add(c); A.sprite(scene, A.glowTex, p, rad * 5.5, tt < 0.4 ? '#ffd27a' : '#ff6a14', 0.75); } A.sprite(scene, A.glowTex, b, 5 * k, '#ff5a10', 0.7); A.smoke(scene, b.clone().add(V(0, 1.6, 0)), { n: 8, r: r * 3.5, h: r * 10, color: '#1b1512', op: 0.6, drift: 1 }); };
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
  for (const i of [0, 1, 4, 5, 6]) { const x = -56 + i * 20 + R(-4, 4), z = -85 - (i % 3) * 12, d = A.derrick(scene, x, z, 20 + (i % 2) * 6); const fl = V(x + 7, 20 + (i % 2) * 6, z); A.fire(scene, fl, 3.2); A.smoke(scene, fl.clone().add(V(0, 3, 0)), { n: 12, r: 4, h: 40, op: 0.75, drift: 5 }); }
  for (let i = 0; i < 5; i++) { const b = A.box(scene, 6, 5, 6, '#2a2220', -50 + i * 26, 0, -70, 0); }
  // the Lobster burns the way clear, behind it the K2-Volga has raised its rocket (oil, fire, brute force)
  const cam = A.stage(4.8, 0.19, 1000);
  A.sprite(scene, A.glowTex, V(6, 9, -100), 90, '#ff7a28', 0.7);
  A.pic(scene, 'vol', 0.66, 29, { ang: 0.3, ex: { er: 1 } });
  const lob = A.pic(scene, 'lob', 0.35, 18, { ang: 0.68, ex: { ta: 0.68 } });
  jet(scene, at(lob, 5.9, 2.2), at(lob, 12, 1.1), 0.2, 9, 0.7);
  A.pic(scene, 'vos', 0.27, 27, { y: 6.6, ang: 0.8, mv: 100 });
  for (const x of [-9, -4.5, 6]) A.smoke(scene, V(x, 0.4, 6), { n: 6, r: 1.8, h: 1.6, color: '#6a3a20', op: 0.4, drift: 1 });
  return { scene, cam, grade: { tint: '#ff8a40', tintA: 0.3, bloom: 0.28 } };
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
 
  // close-up: the boss and his Sicarios in front of the black car, money in the air (power, arrogance, menace)
  const cam = A.stage(1.45, 0.205, 1250);
  A.sprite(scene, A.glowTex, V(3, 7, -60), 60, '#ff9a60', 0.6);
  A.pic(scene, 'bsv', 0.60, 14.2, { ang: 0.72 }); A.pic(scene, 'sol', 0.46, 4.7, { ang: 1.45, w: 'bos', ex: { tg: 0, rc: 0 } });
  for (const [x, z, a] of [[0.19, 5.9, 1.2], [0.87, 6.0, 1.95], [0.10, 9.0, 1.0]]) A.pic(scene, 'sol', x, z, { ang: a, w: 'sic', ex: { tg: 0, rc: 0 } });
  A.pic(scene, 'hal', 0.26, 34, { y: 4.1, ang: 0.6, mv: 100 }); A.pic(scene, 'nar', 0.31, 25, { ang: 0.9 });
  for (let i = 0; i < 46; i++) bill(scene, V(R(-5, 5), R(1.6, 6), R(4, 16))); for (let i = 0; i < 30; i++) bill(scene, V(R(-9, 9), R(2, 9), R(-14, 4)));
  return { scene, cam, grade: { tint: '#ff7a50', tintA: 0.28, bloom: 0.3 } };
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
  // the uprising: the rider lifts his fist against the sun, behind him his people and what they built themselves (pride, defiance)
  const cam = A.stage(1.0, 0.37, 1080), HILL = (x, z) => Math.max(0, 2.3 * Math.cos(Math.min(1.57, Math.abs(z - 2) / 8.5)) * (0.75 + 0.25 * Math.cos(x * 0.25)));
  { const g = new THREE.PlaneGeometry(90, 28, 60, 28); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, HILL(p.getX(i), p.getZ(i) + 2) - 0.05); g.computeVertexNormals(); const m = new THREE.Mesh(g, A.lam('#94794e')); m.position.z = 2; m.receiveShadow = true; scene.add(m); }
  A.sprite(scene, A.glowTex, V(-4, 34, -110), 95, '#ffce80', 0.9); A.sprite(scene, A.glowTex, V(-4, 34, -110), 34, '#fff4d0', 1);
  const on = (k, fx, dist, o) => A.pic(scene, k, fx, dist, { y: HILL((fx - 0.5) * 900 * dist / 1080, 26 - dist), ...o });
  const ri = A.pic(scene, 'sol', 0.40, 7.0, { ang: 2.3, w: 'gur', ex: { tg: 0, rc: 0 } }); A.raise(ri, 1, [0.08, 1, -0.12], [0.02, 1, 0.05]);
  for (const [x, z, a, w, up] of [[0.11, 15, 1.2, 'gue', 1], [0.20, 17, 1.3, 'mol', 0], [0.28, 16, 1.5, 'gue', 1], [0.64, 17, 1.7, 'gue', 1], [0.92, 17, 2.0, 'rkt', 0]]) { const o = on('sol', x, z, { ang: a, w, ex: { tg: 0, rc: 0 } }); if (up) A.raise(o, 1, [0.1, 1, -0.1]); }
  on('tec', 0.17, 23, { ang: 1.0 }); on('pkr', 0.79, 25, { ang: 2.2 });
  A.pic(scene, 'dhe', 0.80, 28, { y: 7.6, ang: 2.5, mv: 100 });
  // the tunnel: one of them climbs out of the ground right beside the rider
  A.pic(scene, 'tun', 0.80, 9.6, { ang: 1.75 }); { const m = A.pic(scene, 'sol', 0.80, 9.4, { y: -0.55, ang: 1.75, w: 'gue', ex: { tg: 0, rc: 0 } }); A.raise(m, 1, [0.3, 1, -0.4], [0.2, 1, 0]); }
  flag(scene, -6.4, 5, 7.2, '#d8382f'); flag(scene, 4.6, 4, 7.8, '#d8382f');
  return { scene, cam, grade: { tint: '#ffb070', tintA: 0.28, bloom: 0.24 } };
};

