const A = window.__api, { THREE, V, R } = A;
const S = 10; // natural models are about a tenth of a world unit per metre
const put = (scene, k, o = {}) => A.place(scene, k, { s: S, ...o });
const fwd = (a) => V(Math.cos(a), 0, Math.sin(a));
const at = (o, f, up, side = 0) => { const p = o.group.position.clone(), a = -o.group.rotation.y, d = fwd(a); return p.addScaledVector(d, f).add(V(0, up, 0)).addScaledVector(V(-d.z, 0, d.x), side); };
const shoot = (scene, o, { f = 1.4, up = 1.5, side = 0, to, col = '#ffd070', s = 1, tr = '#fff1a8', n = 2 } = {}) => { const m = at(o, f, up, side), d = to.clone().sub(m).normalize(); A.flash(scene, m, d, s, col); for (let i = 0; i < n; i++) { const e = m.clone().addScaledVector(d, R(3, 8)).add(V(R(-.4, .4), R(-.2, .5), R(-.4, .4))); A.tracer(scene, m.clone().addScaledVector(d, R(0.8, 1.6)), e, tr, 0.025); } };
const soldier = (scene, x, z, ang, w, o = {}) => put(scene, 'sol', { x, z, ang, w, ex: { tg: 1, rc: 0.3, ...(o.ex || {}) }, ...o });
const fire = (scene, p, s = 1, smoke = true) => { A.fire(scene, p, s); if (smoke) A.smoke(scene, p.clone().add(V(0, 1.2 * s, 0)), { n: 12, r: 2.2 * s, h: 20 * s, op: 0.7, drift: 4 }); };

/* ---------- the city ---------- */
const texCache = {};
function winTex(wall, glass, lit, seed) {
  const key = wall + glass + lit + seed; if (texCache[key]) return texCache[key];
  const mk = (emis) => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d');
    g.fillStyle = emis ? '#000' : wall; g.fillRect(0, 0, 128, 256);
    if (!emis) { for (let i = 0; i < 500; i++) { g.fillStyle = Math.random() < 0.5 ? '#00000012' : '#ffffff10'; g.fillRect(Math.random() * 128, Math.random() * 256, 1 + Math.random() * 18, 1 + Math.random() * 6); } }
    let s = seed * 9301 + 49297;
    for (let r = 0; r < 8; r++) for (let q = 0; q < 4; q++) {
      s = (s * 9301 + 49297) % 233280; const on = s / 233280 < lit;
      const x = q * 32 + 6, y = r * 32 + 8;
      if (emis) { if (on) { g.fillStyle = s % 3 ? '#ffd58a' : '#bfe4ff'; g.fillRect(x, y, 20, 17); } } else { g.fillStyle = glass; g.fillRect(x, y, 20, 17); g.fillStyle = '#00000044'; g.fillRect(x - 2, y + 17, 24, 3); g.fillStyle = '#ffffff22'; g.fillRect(x, y, 20, 2); }
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  };
  return (texCache[key] = { map: mk(false), em: lit > 0 ? mk(true) : null });
}
let bseed = 1;
function bld(scene, x, z, w, h, d, { wall = '#b8a98a', glass = '#1d2c38', lit = 0, roof = '#6a6258', ry = 0, tank = true, broken = false } = {}) {
  const T = winTex(wall, glass, lit, (bseed++ % 6) + 1), nf = Math.max(2, Math.round(h / 3.3));
  const side = (len) => { const m = T.map.clone(); m.needsUpdate = true; m.repeat.set(Math.max(1, Math.round(len / 3.6)) / 4, nf / 8); const e = T.em ? T.em.clone() : null; if (e) { e.needsUpdate = true; e.repeat.copy(m.repeat); } return new THREE.MeshLambertMaterial({ map: m, ...(e ? { emissiveMap: e, emissive: '#ffffff', emissiveIntensity: 1.25 } : {}) }); };
  const mw = side(w), md = side(d), mr = new THREE.MeshLambertMaterial({ color: roof });
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [md, md, mr, mr, mw, mw]);
  m.position.set(x, h / 2, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; scene.add(m);
  if (h > 26 && !broken && R(0, 1) < 0.7) { const h2 = h * R(0.18, 0.3), m2 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, h2, d * 0.62), [md, md, mr, mr, mw, mw]); m2.position.set(x, h + h2 / 2, z); m2.rotation.y = ry; m2.castShadow = true; scene.add(m2); }
  if (broken) { const c = new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, h * 0.18, d * 1.02), new THREE.MeshLambertMaterial({ color: '#17120f' })); c.position.set(x + w * 0.2, h * 0.93, z); c.rotation.set(R(-.15, .15), ry, R(-.2, .2)); scene.add(c); }
  else if (tank && R(0, 1) < 0.55) { const t = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 1.8, 10), lam('#7d7468')); t.position.set(x + R(-w, w) * 0.25, h + 0.9, z + R(-d, d) * 0.25); scene.add(t); }
  if (R(0, 1) < 0.35) { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4, 4), lam('#2a2a2a')); a.position.set(x + R(-w, w) * 0.3, h + 2, z + R(-d, d) * 0.3); scene.add(a); }
  return m;
}
const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
/** a grid of streets and blocks; mids: tall in the middle */
function town(scene, { x0, x1, z0, z1, bw = 14, gap = 8, hMin = 9, hMax = 30, tallX = 0, lit = 0, wall = ['#b8a98a', '#a79877', '#c4b697', '#9d9078', '#b6a58a'], glass = '#1d2c38', roof = '#6a6258', keep = null, rough = 0.15 } = {}) {
  for (let z = z0; z < z1; z += bw + gap) for (let x = x0; x < x1; x += bw + gap) {
    if (keep && !keep(x, z)) continue;
    const near = 1 - Math.min(1, Math.abs(x - tallX) / ((x1 - x0) * 0.5)), h = hMin + (hMax - hMin) * Math.pow(R(0.15, 1), 1.4) * (0.35 + 0.65 * near);
    const w = bw * R(0.7, 1.05), d = bw * R(0.7, 1.05);
    bld(scene, x + R(-1.5, 1.5), z + R(-1.5, 1.5), w, h, d, { wall: wall[(Math.random() * wall.length) | 0], glass, lit, roof, broken: R(0, 1) < rough });
  }
}
const pole = (scene, x, z, h = 7, glow = null) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, h, 5), lam('#25272b')); p.position.set(x, h / 2, z); scene.add(p); if (glow) { A.sprite(scene, A.glowTex, V(x, h + 0.2, z), 9, glow, 0.95); A.sprite(scene, A.glowTex, V(x, h + 0.2, z), 2.2, '#ffffff', 1); } };
const flag = (scene, x, z, h, col, big = 1) => { const pl = A.box(scene, 0.12 * big, h, 0.12 * big, '#2a211a', x, 0, z); const f = new THREE.Mesh(new THREE.PlaneGeometry(3.2 * big, 1.9 * big, 10, 3), new THREE.MeshLambertMaterial({ color: col, side: THREE.DoubleSide })); const p = f.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 2.2) * 0.35 * big); f.geometry.computeVertexNormals(); f.position.set(x + 1.7 * big, h - 1.1 * big, z); f.castShadow = true; scene.add(f); };
const sandbags = (scene, x, z, n = 6, ang = 0, col = '#a39063') => { for (let r = 0; r < 2; r++) for (let i = 0; i < n - r; i++) { const m = A.box(scene, 1.5, 0.55, 0.8, col, 0, 0, 0, 0); m.position.set(x + Math.cos(ang) * (i * 1.55 + r * 0.78), 0.28 + r * 0.55, z + Math.sin(ang) * (i * 1.55 + r * 0.78)); m.rotation.y = -ang + R(-0.1, 0.1); } };
const road = (scene, x, z, w, l, col = '#4a4742', ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), new THREE.MeshLambertMaterial({ color: col })); m.rotation.set(-Math.PI / 2, 0, ry); m.position.set(x, 0.04, z); m.receiveShadow = true; scene.add(m); return m; };
const wreck = (scene, x, z, ry = 0, col = '#3a3633') => { const b = A.box(scene, 4.2, 1.1, 1.9, col, x, 0.25, z, ry); A.box(scene, 2.2, 0.8, 1.7, col, x - Math.cos(ry) * 0.3, 1.2, z + Math.sin(ry) * 0.3, ry); return b; };
const sunDisc = (scene, p, s, col = '#fff0c0') => { A.sprite(scene, A.glowTex, p, s * 4.2, col, 0.6); A.sprite(scene, A.glowTex, p, s, '#ffffff', 1); };
const SCENES = window.SCENES;
const cam = (p, l, fov = 46) => A.camera(p, l, fov);
Object.assign(window.__hero = {}, { put, fwd, at, shoot, soldier, fire, bld, town, pole, flag, sandbags, road, wreck, sunDisc, lam });

/* ================= TERRA FIRMA ================= */
SCENES.aegis1 = () => { // dawn over the city: the column rolls down the avenue
  A.current.own = '#3fa34d'; A.current.enemy = '#7a7f86';
  const scene = A.base([[0, '#1c4258'], [0.3, '#4d9796'], [0.46, '#f0bb88'], [0.55, '#ffd89a'], [0.6, '#fbe9c4'], [1, '#6e6a58']], '#f2d9a8', 70, 420, '#ffd9a0', V(-8, 15, -70), ['#cfeaff', '#8a7a5a', 1.35]);
  A.ground(scene, { base: '#8c8467', dark: '#625c44', rough: 0.2, size: 1200 });
  sunDisc(scene, V(0, 26, -400), 90, '#fff3d0');
  A.ridge(scene, -520, 50, '#8fa89a', 600);
  for (let i = 0; i < 14; i++) A.turbine(scene, -170 + i * 26 + R(-5, 5), -360 - (i % 3) * 25, 42 + (i % 3) * 6, '#f4f7f6', R(0, 6));
  const keep = (x, z) => Math.abs(x) > 16;
  town(scene, { x0: -150, x1: 150, z0: -300, z1: -22, bw: 15, gap: 9, hMin: 14, hMax: 70, tallX: 0, lit: 0.18, wall: ['#dde3df', '#c8d3d2', '#e9e5d9', '#bccbc8', '#d4d9cf'], glass: '#335a70', roof: '#8a948f', rough: 0.04, keep });
  road(scene, 0, -120, 24, 420, '#5a5753'); for (let z = 20; z > -300; z -= 12) road(scene, 0, z, 0.35, 5, '#c9c2a8');
  for (let i = 0; i < 10; i++) { const p = A.box(scene, 9, 0.3, 4.5, '#1d3552', -60 - (i % 5) * 12, 0, -30 - Math.floor(i / 5) * 90, 0); p.position.y = 0.7; p.rotation.z = -0.3; }
  put(scene, 'kol', { x: -3.6, z: 12, ang: 1.6, mv: 60, ex: { rc: 0 } }); put(scene, 'kol', { x: 5.5, z: -8, ang: 1.54, mv: 60 }); put(scene, 'mas', { x: -5.5, z: -34, ang: 1.56, mv: 50 });
  put(scene, 'kol', { x: 5, z: -62, ang: 1.56, mv: 60 }); put(scene, 'med', { x: -4, z: -86, ang: 1.56, mv: 60 }); put(scene, 'kol', { x: -6, z: -112, ang: 1.57, mv: 60 });
  for (const [x, z] of [[2.4, 15], [-9.4, 7], [8.6, 4], [-10.2, -6]]) soldier(scene, x, z, 1.57, 'ak', { ex: { tg: 0, rc: 0 }, mv: 40 });
  put(scene, 'dro', { x: 10, y: 22, z: -50, ang: -1.55, mv: 100 }); put(scene, 'dro', { x: -14, y: 30, z: -90, ang: -1.55, mv: 100 }); put(scene, 'bmb', { x: 6, y: 72, z: -160, ang: -1.55, mv: 100 });
  A.trail(scene, V(6, 73, -420), V(6, 72, -166), { n: 24, r: 1.3, op: 0.3, head: '#ffffff' });
  fire(scene, V(26, 0, -150), 2.4); fire(scene, V(-34, 0, -190), 2.8);
  return { scene, cam: cam(V(1, 2.1, 27), V(0.5, 9.5, -90), 40), grade: { tint: '#ffcf90', tintA: 0.25, bloom: 0.3 } };
};

/* ---------- more helpers ---------- */
const light = (scene, p, col = '#ffb060', i = 2, dist = 60) => { const l = new THREE.PointLight(col, i, dist, 1.6); l.position.copy(p); scene.add(l); return l; };
const sunI = (scene, v, col) => { const s = scene.children.find((c) => c.isDirectionalLight); s.intensity = v; if (col) s.color.set(col); return s; };
const neon = (scene, x, y, z, w, h, col, ry = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.3), new THREE.MeshBasicMaterial({ color: col })); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); A.sprite(scene, A.glowTex, V(x, y, z + 0.3), Math.max(w, h) * 3.2, col, 0.7); light(scene, V(x, y, z + 3), col, 1.6, 40); return m; };
const bill = (scene, p) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.42), new THREE.MeshBasicMaterial({ color: R(0, 1) < 0.5 ? '#6ec47a' : '#9edc9a', side: THREE.DoubleSide })); m.position.copy(p); m.rotation.set(R(0, 3), R(0, 3), R(0, 3)); scene.add(m); };
const diamond = (scene, p, s = 0.5) => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(s, 0), new THREE.MeshBasicMaterial({ color: '#eaf8ff' })); m.position.copy(p); m.scale.y = 1.3; m.rotation.y = R(0, 3); scene.add(m); A.sprite(scene, A.glowTex, p, s * 6, '#bfe8ff', 0.8); };
const jetFire = (scene, a, b, r = 0.5, n = 7) => { const d = b.clone().sub(a), L = d.length(), dn = d.clone().normalize(); for (let i = 0; i < n; i++) { const tt = i / (n - 1), p = a.clone().addScaledVector(d, tt * 0.92), rad = 0.22 + tt * 0.9, len = L / n * 2.4; const c = new THREE.Mesh(new THREE.ConeGeometry(rad, len, 10, 1, true), A.bas(i % 2 ? '#ff7d1e' : '#ffc23c', 0.5, true)); c.position.copy(p).addScaledVector(dn, len * 0.2); c.quaternion.setFromUnitVectors(V(0, 1, 0), dn.clone().negate()); scene.add(c); A.sprite(scene, A.glowTex, p, rad * 5.5, tt < 0.4 ? '#ffd27a' : '#ff6a14', 0.75); } A.sprite(scene, A.glowTex, b, 5, '#ff5a10', 0.7); A.smoke(scene, b.clone().add(V(0, 1.6, 0)), { n: 8, r: r * 3.5, h: r * 10, color: '#1b1512', op: 0.6, drift: 1 }); };
const dome = (scene, x, z, w, h, col = '#d9cdb0') => { bld(scene, x, z, w, h, w, { wall: col, lit: 0.1, tank: false }); const d = new THREE.Mesh(new THREE.SphereGeometry(w * 0.34, 16, 10, 0, 6.28, 0, 1.57), lam('#c9a44a')); d.position.set(x, h, z); d.castShadow = true; scene.add(d); for (const s of [-1, 1]) { bld(scene, x + s * (w * 0.7), z, w * 0.22, h * 1.5, w * 0.22, { wall: col, lit: 0, tank: false }); const c = new THREE.Mesh(new THREE.ConeGeometry(w * 0.15, h * 0.3, 8), lam('#c9a44a')); c.position.set(x + s * w * 0.7, h * 1.5 + h * 0.15, z); scene.add(c); } };
const refineryTank = (scene, x, z, r = 5, h = 6, col = '#9a9a96') => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20), lam(col)); c.position.set(x, h / 2, z); c.castShadow = true; scene.add(c); const l = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.02, r * 1.02, 0.4, 20), lam('#555')); l.position.set(x, h * 0.6, z); scene.add(l); return c; };
const chimney = (scene, x, z, h = 40, col = '#5a4a42') => { const c = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.04, h * 0.07, h, 12), lam(col)); c.position.set(x, h / 2, z); scene.add(c); const st = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.075, h * 0.075, h * 0.05, 12), lam('#a82a22')); st.position.set(x, h * 0.9, z); scene.add(st); A.smoke(scene, V(x, h, z), { n: 12, r: h * 0.1, h: h * 0.9, color: '#3a312c', op: 0.7, drift: 6 }); };
Object.assign(window.__hero, { light, sunI, neon, bill, diamond, jetFire, dome, refineryTank, chimney });
window.contact = async (names, w = 960, h = 540) => { const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const g = c.getContext('2d'); for (let i = 0; i < names.length; i++) { const u = window.renderScene(names[i], w, h, 0.9); const im = new Image(); im.src = u; await im.decode(); g.drawImage(im, (i % 2) * w, Math.floor(i / 2) * h); } return c.toDataURL('image/jpeg', 0.85); };

SCENES.aegis2 = () => { // close-up: the overwatch on the roof, blue hour over the burning city
  A.current.own = '#3fa34d'; A.current.enemy = '#7a7f86';
  const scene = A.base([[0, '#0b1830'], [0.3, '#1f3f66'], [0.48, '#b8708a'], [0.56, '#ff9a5c'], [0.62, '#ffcf8a'], [1, '#2a2a30']], '#6f6f8c', 40, 520, '#9ab4ff', V(30, 30, 20), ['#7a9ad0', '#2a2430', 1.0]);
  sunI(scene, 1.2); A.ground(scene, { base: '#403a36', dark: '#26221f', rough: 0, size: 1400 });
  sunDisc(scene, V(0, 12, -420), 80, '#ffd9a0');
  town(scene, { x0: -260, x1: 260, z0: -330, z1: -30, bw: 16, gap: 10, hMin: 12, hMax: 62, tallX: 0, lit: 0.55, wall: ['#7f8896', '#6f7a88', '#8b8f98', '#6a7380'], glass: '#27384a', roof: '#4a4f58', rough: 0.2 });
  for (const [x, z, s] of [[40, -120, 2.6], [-70, -180, 3.4], [110, -240, 3]]) fire(scene, V(x, 0, z), s);
  A.box(scene, 60, 28, 16, '#5b5f66', -8, 0, 2); A.box(scene, 60, 1.2, 1.2, '#44484e', -8, 28, -5.6); // the roof and its parapet
  for (const [x, z] of [[-12, 6], [-3, 11]]) A.box(scene, 2.6, 1.6, 2.6, '#4b4f55', x, 28, z);
  const me = put(scene, 'sol', { x: -1, y: 28, z: -3.2, ang: -1.5, w: 'snp', ex: { tg: 1, rc: 0 }, s: 10 });
  soldier(scene, 6.5, -4.4, -1.45, 'ak', { y: 28, ex: { tg: 0, rc: 0 } }); 
  put(scene, 'dro', { x: 30, y: 52, z: -90, ang: -1.7, mv: 100 }); put(scene, 'dro', { x: -60, y: 40, z: -140, ang: -1.5, mv: 100 }); put(scene, 'bmb', { x: -20, y: 90, z: -260, ang: -1.5, mv: 100 });
  A.trail(scene, V(-20, 91, -520), V(-20, 90, -266), { n: 24, r: 1.5, op: 0.3, head: '#ffffff' });
  for (let i = 0; i < 40; i++) A.sprite(scene, A.glowTex, V(R(-90, 90), R(2, 50), R(-60, -200)), R(0.5, 1.4), '#ffb050', 0.9); // embers
  return { scene, cam: cam(V(2.4, 29.1, 4.4), V(-2.5, 32.6, -40), 44), grade: { tint: '#ff9a6a', tintA: 0.22, bloom: 0.4 } };
};

SCENES.aegis3 = () => { // night: the Mastodon lights the avenue with its muzzle flash
  A.current.own = '#3fa34d'; A.current.enemy = '#7a7f86';
  const scene = A.base([[0, '#04070f'], [0.4, '#0b1426'], [0.6, '#27304a'], [1, '#14151c']], '#1c2236', 30, 300, '#6a88d8', V(-30, 40, 30), ['#6a7aa0', '#24252c', 1.3]);
  sunI(scene, 0.9, '#9ab4ff'); light(scene, V(2, 8, 12), '#8aa8ff', 8, 60); A.ground(scene, { base: '#55555c', dark: '#1a1a1c', rough: 0, size: 900 });
  town(scene, { x0: -140, x1: 140, z0: -260, z1: -14, bw: 15, gap: 10, hMin: 14, hMax: 64, tallX: 0, lit: 0.42, wall: ['#59616e', '#4c5663', '#666b74'], glass: '#1c2b3b', roof: '#3a3f48', rough: 0.15, keep: (x, z) => Math.abs(x) > 17 });
  road(scene, 0, -100, 26, 340, '#2f2f33');
  const mas = put(scene, 'mas', { x: 3.2, z: 3, ang: -1.6, ex: { rc: 0.9, ta: -1.6 } }); const mz = at(mas, 6.4, 3.1);
  A.flash(scene, mz, V(0, 0.05, -1), 3.2, '#ffd890'); light(scene, mz.clone().add(V(0, 1, -3)), '#ffb866', 9, 130); A.smoke(scene, mz.clone().add(V(0, 0, 0)), { n: 10, r: 2.2, h: 5, color: '#8a8478', op: 0.55, drift: 0 });
  A.tracer(scene, mz, V(-6, 4, -140), '#fff4c8', 0.09);
  boomAt(scene, V(-8, 6, -150), 5);
  put(scene, 'kol', { x: -9, z: -22, ang: -1.58, mv: 40 }); put(scene, 'med', { x: 11, z: -30, ang: -1.55 }); light(scene, V(11, 5, -28), '#ff4a3a', 3, 22);
  for (const [x, z] of [[-14.6, 4], [-14, -4], [15, -10], [14.6, -16]]) soldier(scene, x, z, -1.6, 'ak', { y: 0, ex: { tg: 1, rc: 0.4 } });
  put(scene, 'dro', { x: -6, y: 20, z: -70, ang: -1.55, mv: 100 }); A.sprite(scene, A.glowTex, V(-6, 14, -66), 6, '#d8f0ff', 0.8);
  wreck(scene, -16, 12, 0.3, '#262626'); wreck(scene, 17, 4, 2.9, '#202020'); fire(scene, V(-16, 1, 12), 0.8);
  for (let i = 0; i < 20; i++) A.sprite(scene, A.glowTex, V(R(-12, 12), R(1, 12), R(-130, 0)), R(0.3, 0.8), '#ffb050', 0.8);
  return { scene, cam: cam(V(-4.6, 2.5, 15.5), V(1.5, 5.4, -40), 46), grade: { tint: '#6a8cff', tintA: 0.2, bloom: 0.55 } };
};
function boomAt(scene, p, r) { A.boom(scene, p, r); light(scene, p, '#ff8a30', 7, 140); }

SCENES.aegis4 = () => { // low angle: the bomber formation heads for the city, the column watches from the ground
  A.current.own = '#3fa34d'; A.current.enemy = '#7a7f86';
  const scene = A.base([[0, '#0d2a52'], [0.22, '#3b6aa0'], [0.4, '#e5946a'], [0.5, '#ffbf7a'], [0.56, '#ffe3a8'], [1, '#5a4a3a']], '#f0c488', 120, 900, '#ffd08a', V(-60, 16, -90), ['#a8c4e8', '#6a5238', 0.9]);
  A.ground(scene, { base: '#8a7552', dark: '#5c4a30', rough: 0.4, size: 1600 });
  sunDisc(scene, V(-120, 32, -700), 150, '#fff0c8');
  A.ridge(scene, -820, 70, '#7b6f78', 900);
  town(scene, { x0: -180, x1: 180, z0: -420, z1: -250, bw: 17, gap: 11, hMin: 12, hMax: 66, tallX: 20, lit: 0.1, wall: ['#d6c6a6', '#c2b08e', '#dccfb4'], glass: '#43586a', roof: '#8b7f6e', rough: 0.3 });
  for (const [x, z, s] of [[-40, -300, 3.2], [60, -330, 4], [10, -380, 3.6], [-100, -340, 2.8]]) { A.boom(scene, V(x, 8, z), s * 2); A.smoke(scene, V(x, 4, z), { n: 14, r: s * 3, h: s * 34, color: '#26201c', op: 0.75, drift: 9 }); }
  const fm = [[0, 34, -10], [-22, 31, 12], [22, 32, 14], [-44, 29, 34], [46, 28, 36]];
  fm.forEach(([x, y, z], i) => { put(scene, 'bmb', { x, y, z, ang: -1.55, mv: 100 }); A.trail(scene, V(x, y + 1, z + 700), V(x, y + 1, z + 6), { n: 50, r: 2.4, op: 0.4, head: '#ffffff' }); });
  for (let i = 0; i < 4; i++) put(scene, 'dro', { x: -34 + i * 24, y: 18 + (i % 2) * 5, z: -100 - i * 8, ang: -1.55, mv: 100 });
  // foreground: tank hull and the men who watch
  put(scene, 'kol', { x: 16, z: 32, ang: -0.55, ex: { ta: -1.2 } }); put(scene, 'kol', { x: -22, z: 22, ang: -1.9 });
  for (const [x, z, a] of [[2.5, 34, -1.5], [-1.5, 36.5, -1.4], [-5, 33, -1.6], [6, 37, -1.45]]) soldier(scene, x, z, a, 'ak', { ex: { tg: 0, rc: 0 } });
  flag(scene, -9, 36, 9, '#3fa34d', 1.3); for (let i = 0; i < 9; i++) rockAt(scene, R(-30, 30), R(24, 40), R(0.6, 1.8));
  return { scene, cam: cam(V(-4.5, 1.6, 46), V(-4, 26, -120), 52), grade: { tint: '#ffb070', tintA: 0.28, bloom: 0.35 } };
};
function rockAt(scene, x, z, s) { return A.rock(scene, x, z, s, '#6a5a46'); }

SCENES.aegis5 = () => { // close-up: the Javelin soldier, the missile dives on an enemy tank in the ruined street
  A.current.own = '#3fa34d'; A.current.enemy = '#6f747c';
  const scene = A.base([[0, '#2a5c86'], [0.3, '#6aa0c0'], [0.5, '#c8d8d8'], [0.6, '#e9dcc0'], [1, '#6a6048']], '#d8d6c4', 60, 460, '#fff1d0', V(30, 40, 25), ['#d8ecff', '#7a6a4a', 1.2]);
  A.ground(scene, { base: '#8a826a', dark: '#5e5842', rough: 0.35, size: 900 });
  town(scene, { x0: -120, x1: 120, z0: -240, z1: -10, bw: 15, gap: 11, hMin: 10, hMax: 40, tallX: 0, lit: 0.05, wall: ['#b0a287', '#9d9078', '#c0b498', '#a6a08e'], glass: '#3a4856', roof: '#6a6258', rough: 0.55, keep: (x, z) => Math.abs(x) > 19 });
  road(scene, 0, -100, 26, 300, '#4a4844');
  const jv = soldier(scene, -3, 6, -1.38, 'jav', { ex: { tg: 1, rc: 0.55 } });
  A.smoke(scene, at(jv, -3.4, 0.9), { n: 8, r: 0.9, h: 1.6, color: '#efe8da', op: 0.3, drift: -2 });
  A.trail(scene, at(jv, 1, 2.4), V(5, 22, -22), { n: 34, r: 0.45, op: 0.6, head: '#ffb84a' });
  A.trail(scene, V(5, 22, -22), V(4, 6, -70), { n: 36, r: 0.4, op: 0.55, head: '#ffb84a' });
  const tk = put(scene, 'zar', { x: 2, z: -78, ang: 1.5 }); boomAt(scene, V(4, 4, -72), 4); fire(scene, V(2, 2, -78), 1.5);
  soldier(scene, 4.2, 3.4, -1.5, 'ak', { ex: { tg: 1, rc: 0.4 } }); soldier(scene, 7.5, -4, -1.55, 'snp', { ex: { tg: 1, rc: 0 } });
  put(scene, 'dro', { x: -10, y: 18, z: -50, ang: -1.5, mv: 100 }); wreck(scene, -12, -14, 0.2); wreck(scene, 12, -34, 1.2); fire(scene, V(-12, 1, -14), 1);
  for (let i = 0; i < 12; i++) rockAt(scene, R(-14, 14), R(-6, 14), R(0.2, 0.7));
  return { scene, cam: cam(V(-5.4, 2.4, 12.6), V(-0.2, 5.2, -40), 40), grade: { tint: '#ffe0b0', tintA: 0.2, bloom: 0.25 } };
};

/* ================= KARTELL ================= */
SCENES.cartel1 = () => { // the boss and his guard in front of the hacienda, the city lies below
  A.current.own = '#3b3b44'; A.current.enemy = '#6f747c';
  const scene = A.base([[0, '#1a0b30'], [0.26, '#5a1f5e'], [0.44, '#d2506a'], [0.54, '#ff9242'], [0.6, '#ffd070'], [1, '#2a1a12']], '#d4885a', 80, 600, '#ffc080', V(-30, 18, -60), ['#ffd2b0', '#3a2418', 1.0]);
  sunI(scene, 2.4); A.ground(scene, { base: '#9a7a4e', dark: '#5e4228', rough: 0.2, size: 1200 });
  sunDisc(scene, V(-40, 14, -500), 110, '#fff0c0');
  A.ridge(scene, -560, 55, '#4a1c30', 800); town(scene, { x0: -200, x1: 200, z0: -360, z1: -160, bw: 15, gap: 9, hMin: 10, hMax: 48, tallX: -20, lit: 0.5, wall: ['#d8c0a0', '#c9a98a', '#b89878'], glass: '#4a3a30', roof: '#8a4a3a', rough: 0.12 });
  // hacienda
  bld(scene, 0, -34, 60, 9, 16, { wall: '#ecdcbc', tank: false, lit: 0.4, roof: '#9a3a22' }); bld(scene, -26, -34, 14, 14, 14, { wall: '#ecdcbc', tank: false, lit: 0.4, roof: '#9a3a22' }); bld(scene, 26, -34, 14, 12, 14, { wall: '#ecdcbc', tank: false, lit: 0.4, roof: '#9a3a22' });
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(22, 8), new THREE.MeshBasicMaterial({ color: '#58d8e8' })); pool.rotation.x = -1.5708; pool.position.set(0, 0.08, -18); scene.add(pool); light(scene, V(0, 2, -18), '#58d8e8', 3, 40);
  for (let i = 0; i < 11; i++) A.palm(scene, -50 + i * 10 + R(-2, 2), -22 - R(0, 6), 11 + (i % 3) * 2, R(-0.2, 0.2));
  road(scene, 0, 6, 30, 40, '#7a6a58');
  put(scene, 'bsv', { x: -7.5, z: -2, ang: 0.4 });
  const boss = soldier(scene, 1.5, 6.5, 1.35, 'bos', { ex: { tg: 0, rc: 0 } }); 
  [[-3, 5, 1.1], [6, 4.5, 1.6], [-6, 9, 1.0], [8.5, 9.5, 1.7], [-1.4, 11.5, 1.45]].forEach(([x, z, a]) => soldier(scene, x, z, a, 'uzi', { ex: { tg: 0, rc: 0 } }));
  put(scene, 'hal', { x: 18, y: 15, z: -40, ang: 3.0, mv: 100 }); put(scene, 'apc', { x: 22, z: -4, ang: 2.5 });
  for (let i = 0; i < 70; i++) bill(scene, V(R(-9, 9), R(0.5, 14), R(-6, 12))); for (let i = 0; i < 8; i++) diamond(scene, V(R(-3, 4), R(0.6, 4), R(8, 14)), R(0.08, 0.16));
  flag(scene, -12, 8, 11, '#1a1a1e', 1.3);
  return { scene, cam: cam(V(2.4, 1.15, 17.5), V(1.5, 2.9, 0), 36), grade: { tint: '#ff8a50', tintA: 0.25, bloom: 0.45 } };
};

SCENES.cartel2 = () => { // neon night: the Narco pickup drifts through the street, tracers and money
  A.current.own = '#3b3b44'; A.current.enemy = '#6f747c';
  const scene = A.base([[0, '#06030f'], [0.4, '#1a0f32'], [0.58, '#3a1c50'], [1, '#150a1c']], '#26123a', 30, 240, '#8a6ad8', V(-20, 40, 20), ['#7a5aa0', '#2a1a28', 1.3]);
  sunI(scene, 0.8, '#b08aff'); A.ground(scene, { base: '#4a4450', dark: '#2c2830', rough: 0, size: 800 });
  town(scene, { x0: -130, x1: 130, z0: -200, z1: -16, bw: 14, gap: 10, hMin: 14, hMax: 50, tallX: 0, lit: 0.5, wall: ['#6a5a6a', '#5a4a5a', '#756a76'], glass: '#2a2030', roof: '#3a2f3a', rough: 0.1, keep: (x, z) => Math.abs(x) > 17 });
  road(scene, 0, -80, 26, 300, '#26242a');
  neon(scene, -17.5, 9, -18, 7, 2, '#ff2fa0', 1.5708); neon(scene, 17.5, 11, -34, 8, 2.2, '#22e6ff', -1.5708); neon(scene, -17.5, 14, -52, 6, 2.4, '#ffd23a', 1.5708); neon(scene, 17.5, 8, -8, 6, 1.8, '#ff2fa0', -1.5708); neon(scene, 0, 24, -120, 14, 3, '#22e6ff');
  const nr = put(scene, 'nar', { x: 1.5, z: 8, ang: 2.45, mv: 100, ex: { rc: 0.3 } });
  A.smoke(scene, V(-3, 0.8, 4), { n: 14, r: 3, h: 3.5, color: '#b08cc0', op: 0.65, drift: -5 }); A.smoke(scene, V(5, 0.8, -2), { n: 12, r: 2.6, h: 3, color: '#8cc0d0', op: 0.5, drift: 5 });
  light(scene, V(2, 4, 12), '#ff2fa0', 10, 36); light(scene, V(0, 1.5, 17), '#ff2fa0', 9, 30); light(scene, V(-4, 4, 4), '#22e6ff', 8, 36); light(scene, V(4, 6, 16), '#ffd9a0', 6, 36);
  A.tracer(scene, at(nr, 1, 2.8, 0.5), V(-30, 4, -40), '#fff1a8', 0.05); A.tracer(scene, at(nr, 0.4, 2.9, -0.6), V(-34, 2, -24), '#fff1a8', 0.05);
  put(scene, 'bik', { x: 6, z: -14, ang: -1.9, mv: 120 }); put(scene, 'bik', { x: -3, z: -22, ang: -1.55, mv: 120 }); put(scene, 'bsv', { x: -9, z: -40, ang: -1.6, mv: 80 });
  A.sprite(scene, A.glowTex, V(-9, 1.6, -48), 5, '#ffe9b0', 0.9); A.sprite(scene, A.glowTex, V(-7, 1.6, -48), 5, '#ffe9b0', 0.9);
  for (let i = 0; i < 110; i++) bill(scene, V(R(-14, 14), R(0.5, 12), R(-40, 14)));
  for (const [x, z] of [[-13, -6], [13, -26], [-13, -40]]) pole(scene, x, z, 9, '#ffb060');
  return { scene, cam: cam(V(-4, 1.4, 22), V(0.5, 3.6, -4), 42), grade: { tint: '#c06aff', tintA: 0.25, bloom: 0.6 } };
};

SCENES.cartel3 = () => { // the bought army rolls through the plaza under the cartel flags
  A.current.own = '#3b3b44'; A.current.enemy = '#6f747c';
  const scene = A.base([[0, '#2a3c70'], [0.3, '#6a86b8'], [0.46, '#f0b484'], [0.56, '#ffd6a0'], [1, '#7a6048']], '#f2cfa0', 90, 620, '#ffd8a0', V(-40, 20, -60), ['#cfe0ff', '#8a6a48', 1.2]);
  A.ground(scene, { base: '#b09a74', dark: '#7a6648', rough: 0.15, size: 1200 });
  sunDisc(scene, V(-30, 22, -480), 100, '#fff0c8');
  town(scene, { x0: -230, x1: 230, z0: -300, z1: -90, bw: 16, gap: 10, hMin: 10, hMax: 44, tallX: 0, lit: 0.12, wall: ['#e2c9a2', '#d4b88e', '#e8d8b8', '#c9a880'], glass: '#4a3a30', roof: '#9a4a32', rough: 0.1, keep: (x, z) => !(Math.abs(x) < 26 && z > -160) });
  dome(scene, 0, -86, 30, 18);
  road(scene, 0, -20, 90, 160, '#b8a47e');
  for (const [x, z] of [[-30, -40], [30, -50], [-36, -70], [36, -80]]) { flag(scene, x, z, 14, '#1a1a1e', 1.6); }
  const sh = put(scene, 'shm', { x: -3.2, z: 10, ang: 1.62, mv: 40, ex: { rc: 0 } }); put(scene, 'apc', { x: 9, z: -8, ang: 1.55, mv: 50 }); put(scene, 'shm', { x: -10, z: -20, ang: 1.56, mv: 40 }); put(scene, 'apc', { x: 5, z: -42, ang: 1.56, mv: 50 });
  put(scene, 'hal', { x: -16, y: 26, z: -50, ang: 1.45, mv: 100 }); put(scene, 'hal', { x: 20, y: 32, z: -80, ang: 1.5, mv: 100 });
  A.smoke(scene, V(0, 0.5, 6), { n: 8, r: 2.6, h: 2.6, color: '#e2cfa8', op: 0.4, drift: 2 });
  [[7.6, 15, 1.6], [-8.4, 7.5, 1.5], [10.4, 6, 1.6]].forEach(([x, z, a]) => soldier(scene, x, z, a, 'uzi', { ex: { tg: 0, rc: 0 }, mv: 30 }));
  for (let i = 0; i < 40; i++) bill(scene, V(R(-14, 14), R(1, 16), R(-4, 18)));
  return { scene, cam: cam(V(1.5, 1.7, 31), V(0.5, 6.5, -60), 38), grade: { tint: '#ffcc90', tintA: 0.24, bloom: 0.35 } };
};

SCENES.cartel4 = () => { // close-up charge: the machete bikers out of the dust, backlit
  A.current.own = '#3b3b44'; A.current.enemy = '#6f747c';
  const scene = A.base([[0, '#2a1840'], [0.3, '#8a3a5a'], [0.46, '#ff8a42'], [0.56, '#ffc870'], [1, '#6a4a30']], '#f0a060', 40, 360, '#ff9a50', V(-14, 8, -80), ['#ffcfa0', '#5a3a22', 0.9]);
  sunI(scene, 2.8); A.ground(scene, { base: '#a07a4a', dark: '#6a4a28', rough: 0.4, size: 900 });
  sunDisc(scene, V(-10, 6, -260), 90, '#fff2c0');
  town(scene, { x0: -140, x1: 140, z0: -260, z1: -170, bw: 15, gap: 9, hMin: 8, hMax: 34, tallX: -10, lit: 0.1, wall: ['#caa27a', '#b88c68'], glass: '#3a2a22', roof: '#7a4a32', rough: 0.4 });
  for (const [x, z, s] of [[-4, 0, 4], [8, -18, 5], [-18, -22, 5], [20, -4, 3.5]]) A.smoke(scene, V(x, 0.5, z), { n: 12, r: s, h: s * 1.6, color: '#d7ad78', op: 0.55, drift: 3 });
  const bk = [[-2.4, 8, 1.52], [3.4, 2, 1.6], [-8.6, -2, 1.45], [9, -6, 1.7], [0, -12, 1.55], [-14, -16, 1.5], [14, -20, 1.6]];
  bk.forEach(([x, z, a]) => put(scene, 'bik', { x, z, ang: a, mv: 120, ex: { rc: 0 } }));
  for (let i = 0; i < 40; i++) A.sprite(scene, A.puffTex, V(R(-16, 16), R(0.2, 4), R(-22, 12)), R(1, 3), '#e8c890', 0.35, false);
  A.sprite(scene, A.glowTex, V(0, 3, -60), 60, '#ffb060', 0.35);
  for (const [x, z] of [[-20, 6], [18, 8], [-12, -30]]) palm(scene, x, z);
  return { scene, cam: cam(V(1, 1.0, 22), V(0.5, 1.8, 0), 32), grade: { tint: '#ff9a50', tintA: 0.28, bloom: 0.5 } };
};
function palm(scene, x, z) { return A.palm(scene, x, z, 10 + R(0, 3), R(-0.2, 0.2)); }

SCENES.cartel5 = () => { // the shakedown: the extortioner at the door, the boss's SUV pulls up, the city glows behind
  A.current.own = '#3b3b44'; A.current.enemy = '#6f747c';
  const scene = A.base([[0, '#0c0620'], [0.4, '#2c1448'], [0.55, '#b0405a'], [0.6, '#ff8a4a'], [1, '#1a1018']], '#4a2438', 30, 360, '#a87ae8', V(-30, 30, 20), ['#5a3a7a', '#241418', 0.8]);
  sunI(scene, 0.55); A.ground(scene, { base: '#3a3028', dark: '#241c16', rough: 0.1, size: 900 });
  town(scene, { x0: -200, x1: 200, z0: -320, z1: -60, bw: 15, gap: 10, hMin: 12, hMax: 56, tallX: 0, lit: 0.6, wall: ['#6a5a60', '#5a4a54', '#74646a'], glass: '#2a1c2a', roof: '#3a2c34', rough: 0.1 });
  const h = bld(scene, 14, -8, 16, 11, 12, { wall: '#c8a888', lit: 0.5, tank: false, roof: '#6a4a3a' }); flag(scene, 8, -10, 14, '#1a1a1e', 1.3); light(scene, V(8, 4, 0), '#ffb060', 6, 40);
  A.box(scene, 1.6, 2.8, 0.3, '#ffb060', 7.2, 0, -1.7, 0); A.sprite(scene, A.glowTex, V(7.2, 1.5, -1.2), 8, '#ffb060', 0.8);
  road(scene, -4, 0, 34, 80, '#2a2724');
  put(scene, 'bsv', { x: -9, z: 6, ang: -0.35, mv: 20 }); light(scene, V(-6, 2, 3), '#fff2c0', 4, 24);
  const ex = soldier(scene, 4.8, 3.5, 3.2, 'erp', { ex: { tg: 0, rc: 0 } }); soldier(scene, 2.4, 5.8, 3.4, 'uzi', { ex: { tg: 0, rc: 0 } }); soldier(scene, 7.4, 6.2, 3.0, 'uzi', { ex: { tg: 0, rc: 0 } });
  const sm = soldier(scene, -1.5, 14, 1.6, 'smu', { ex: { tg: 0, rc: 0 }, mv: 100 });
  for (let i = 0; i < 40; i++) bill(scene, V(R(-8, 12), R(0.4, 7), R(0, 14))); for (let i = 0; i < 10; i++) diamond(scene, V(R(0, 9), R(0.5, 3.5), R(3, 9)), R(0.08, 0.15));
  wreck(scene, 20, 14, 0.5, '#2a2a2a'); pole(scene, -16, 12, 9, '#ffb060'); pole(scene, 17, -2, 9, '#ffb060');
  return { scene, cam: cam(V(-3.6, 1.3, 15), V(5, 2.2, -2), 36), grade: { tint: '#ff7a8a', tintA: 0.22, bloom: 0.5 } };
};

/* ================= KRASNY VEKTOR ================= */
SCENES.krasny1 = () => { // oil city at sunset: the armoured column leaves the derrick field, panel blocks behind
  A.current.own = '#e2ae1c'; A.current.enemy = '#6f747c';
  const scene = A.base([[0, '#160806'], [0.3, '#4a1a10'], [0.46, '#b2441a'], [0.56, '#f08a2a'], [0.62, '#ffc060'], [1, '#2a1a12']], '#c46a30', 70, 560, '#ffa860', V(-40, 14, -60), ['#ffc8a0', '#3a2218', 1.05]);
  sunI(scene, 2.2); A.ground(scene, { base: '#6a5444', dark: '#32241a', rough: 0.3, size: 1400 }); light(scene, V(0, 8, 30), '#ffb070', 9, 80);
  sunDisc(scene, V(-60, 12, -520), 120, '#fff0b8');
  town(scene, { x0: -230, x1: 230, z0: -330, z1: -190, bw: 16, gap: 9, hMin: 12, hMax: 36, tallX: 0, lit: 0.35, wall: ['#8a8680', '#7a766e', '#948e84', '#6f6a62'], glass: '#2a2824', roof: '#4a4440', rough: 0.2 });
  for (let i = 0; i < 9; i++) { const x = -160 + i * 40 + R(-8, 8), z = -150 - (i % 3) * 22, h = 34 + (i % 3) * 8; A.derrick(scene, x, z, h); const fl = V(x + h * 0.5, h * 1.15, z); A.fire(scene, fl, 3); A.smoke(scene, fl.clone().add(V(0, 4, 0)), { n: 12, r: 5, h: 70, op: 0.75, drift: 12 }); }
  for (let i = 0; i < 7; i++) refineryTank(scene, -150 + i * 46, -120 - (i % 2) * 14, 7, 9);
  chimney(scene, -60, -230, 60); chimney(scene, 80, -245, 70); chimney(scene, 150, -215, 54);
  road(scene, 0, -50, 28, 260, '#3a2e26');
  put(scene, 'zar', { x: -3.8, z: 14, ang: 1.6, mv: 60, ex: { rc: 0 } }); put(scene, 'btr', { x: 5.4, z: -4, ang: 1.54, mv: 60 }); put(scene, 'zar', { x: -5.5, z: -22, ang: 1.56, mv: 60 }); put(scene, 'tgr', { x: 5, z: -40, ang: 1.56, mv: 70 }); put(scene, 'bab', { x: -4, z: -62, ang: 1.56, mv: 60 }); put(scene, 'btr', { x: 5, z: -86, ang: 1.56, mv: 60 });
  A.smoke(scene, V(-3.8, 0.6, 22), { n: 8, r: 2.4, h: 3, color: '#6a4c34', op: 0.4, drift: 3 });
  [[3.2, 20, 1.55], [-10.2, 10, 1.5], [9.4, 6, 1.58]].forEach(([x, z, a]) => soldier(scene, x, z, a, 'rek0', { ex: { tg: 0, rc: 0 }, mv: 40 }));
  put(scene, 'vos', { x: 14, y: 28, z: -60, ang: 1.45, mv: 100 }); put(scene, 'vos', { x: -26, y: 36, z: -110, ang: 1.5, mv: 100 });
  flag(scene, 14, 18, 16, '#c8342c', 1.8);
  return { scene, cam: cam(V(1, 2.2, 34), V(0.5, 14, -90), 42), grade: { tint: '#ff8a40', tintA: 0.3, bloom: 0.45 } };
};

SCENES.krasny2 = () => { // the Scud climbs: the Volga launch seen from low in front of the launcher
  A.current.own = '#e2ae1c'; A.current.enemy = '#6f747c';
  const scene = A.base([[0, '#2a1a40'], [0.25, '#7a3a5a'], [0.42, '#f08a4a'], [0.52, '#ffc678'], [0.58, '#ffe4b0'], [1, '#4a3a30']], '#f0b078', 60, 560, '#ffc890', V(40, 12, -60), ['#ffd8b8', '#4a3a2a', 1.1]);
  sunI(scene, 2.0); A.ground(scene, { base: '#8a7258', dark: '#4e3c2a', rough: 0.4, size: 1200 });
  sunDisc(scene, V(70, 14, -420), 100, '#fff0c8');
  town(scene, { x0: -220, x1: 220, z0: -330, z1: -180, bw: 16, gap: 9, hMin: 12, hMax: 38, tallX: 0, lit: 0.2, wall: ['#a49a88', '#928878', '#b0a690'], glass: '#3a3630', roof: '#5a5248', rough: 0.2 });
  chimney(scene, -90, -240, 70); chimney(scene, 120, -260, 60);
  const vo = put(scene, 'vol', { x: 2, z: 2, ang: -1.5, ex: { er: 1, rc: 0 } });
  A.smoke(scene, V(2, 0.8, 8), { n: 10, r: 3, h: 5, color: '#a89880', op: 0.28, drift: 0, grow: 1.6 }); A.smoke(scene, V(-6, 0.8, 6), { n: 6, r: 3, h: 3, color: '#a09078', op: 0.25, drift: -6 }); A.smoke(scene, V(10, 0.8, 6), { n: 6, r: 3, h: 3, color: '#a09078', op: 0.25, drift: 6 });
  A.sprite(scene, A.glowTex, V(2, 2.4, 6), 5, '#ffb040', 0.7); light(scene, V(2, 3, 7), '#ffa040', 4, 40);
  A.trail(scene, V(2, 8, 3), V(2.4, 70, -34), { n: 70, r: 1.5, op: 0.7, color: '#f4eadc', head: '#ffd070' });
  A.trail(scene, V(2.4, 70, -34), V(5, 190, -90), { n: 40, r: 1.6, op: 0.5, color: '#f4eadc', head: '#ffd070' });
  for (const [x, z, a] of [[-12, 12, 0.2], [-15.5, 8, 0.1], [14, 11, 3.0], [16.5, 7, 2.9]]) soldier(scene, x, z, a, 'rek0', { ex: { tg: 0, rc: 0 } });
  put(scene, 'tgr', { x: -22, z: -6, ang: 0.3, ex: { rc: 0 } }); put(scene, 'btr', { x: 26, z: -2, ang: 2.9 }); put(scene, 'vos', { x: -30, y: 48, z: -70, ang: -1.0, mv: 100 });
  return { scene, cam: cam(V(5, 1.1, 24), V(2.4, 15, -20), 62), grade: { tint: '#ffa860', tintA: 0.25, bloom: 0.25 } };
};

SCENES.krasny3 = () => { // night: the Babushka salvo tears the sky open above the soldier on the hill
  A.current.own = '#e2ae1c'; A.current.enemy = '#6f747c';
  const scene = A.base([[0, '#04030a'], [0.35, '#160a18'], [0.55, '#4a1a1a'], [0.62, '#b0381a'], [1, '#140c0c']], '#3a1a14', 40, 520, '#a06a50', V(-30, 30, 30), ['#5a3a50', '#1c1210', 0.8]);
  sunI(scene, 0.6, '#9a7ac0'); A.ground(scene, { base: '#5a4638', dark: '#2c2018', rough: 0.6, size: 1200 }); light(scene, V(2, 4, 8), '#ff9a50', 8, 40);
  town(scene, { x0: -230, x1: 230, z0: -360, z1: -200, bw: 16, gap: 9, hMin: 12, hMax: 42, tallX: 0, lit: 0.3, wall: ['#5a5654', '#4a4644', '#666260'], glass: '#241f20', roof: '#3a3432', rough: 0.4 });
  for (let i = 0; i < 12; i++) { const x = R(-160, 160), z = R(-340, -210); A.boom(scene, V(x, R(2, 10), z), R(5, 10)); light(scene, V(x, 8, z + 20), '#ff7a30', 5, 160); }
  A.sprite(scene, A.glowTex, V(0, 8, -300), 340, '#ff5a20', 0.5);
  const bb = put(scene, 'bab', { x: -16, z: 6, ang: -1.1, ex: { rc: 0.8 } });
  for (let i = 0; i < 16; i++) { const o = at(bb, 0.4, 3.6, (i % 8 - 3.5) * 0.35); A.trail(scene, o, V(-6 + (i % 8) * 6 + R(-4, 4), 55 + (i % 4) * 6, -160 - i * 5), { n: 46, r: 0.9, op: 0.65, color: '#e8d8c8', head: '#ffd070' }); }
  A.sprite(scene, A.glowTex, at(bb, 1.5, 3.4), 30, '#ffa850', 0.9); light(scene, at(bb, 3, 5), '#ffa850', 9, 100); A.smoke(scene, at(bb, 0, 1.5), { n: 14, r: 4, h: 6, color: '#bfae98', op: 0.7, drift: 3 });
  const hero = soldier(scene, 2.4, 1.5, -1.8, 'eli', { ex: { tg: 0, rc: 0 } }); soldier(scene, 6.4, -1, -1.9, 'rek0', { ex: { tg: 0, rc: 0 } });
  put(scene, 'zar', { x: 26, z: -8, ang: -1.0 }); put(scene, 'btr', { x: -34, z: -12, ang: -1.3 }); flag(scene, 17, 6, 12, '#c8342c', 1.5);
  for (let i = 0; i < 50; i++) A.sprite(scene, A.glowTex, V(R(-60, 60), R(1, 40), R(-120, 20)), R(0.3, 0.8), '#ffb050', 0.9);
  return { scene, cam: cam(V(3.8, 1.4, 11.5), V(-4, 11, -60), 56), grade: { tint: '#ff6a3a', tintA: 0.25, bloom: 0.6 } };
};

SCENES.krasny4 = () => { // the Scorcher and the Lobster burn the street clear
  A.current.own = '#e2ae1c'; A.current.enemy = '#6f747c';
  const scene = A.base([[0, '#0c0605'], [0.3, '#2a100a'], [0.5, '#6a2410'], [0.6, '#c0501a'], [1, '#1a100c']], '#5a2a18', 30, 380, '#ff9a60', V(-20, 30, 20), ['#8a5a48', '#2a1810', 0.9]);
  sunI(scene, 0.7, '#ff9a60'); A.ground(scene, { base: '#5a4a3c', dark: '#2c2218', rough: 0.1, size: 900 }); light(scene, V(0, 7, 16), '#ff9a60', 9, 60);
  town(scene, { x0: -140, x1: 140, z0: -240, z1: -12, bw: 15, gap: 10, hMin: 12, hMax: 44, tallX: 0, lit: 0.12, wall: ['#6a5a50', '#5a4c44', '#74655a'], glass: '#241c18', roof: '#3a3028', rough: 0.5, keep: (x, z) => Math.abs(x) > 17 });
  road(scene, 0, -90, 26, 300, '#2c2622');
  const lo = put(scene, 'lob', { x: 3.5, z: 0, ang: -1.58, ex: { rc: 0.4 } }); jetFire(scene, at(lo, 5.4, 2.4), V(3.5, 1.6, -34), 0.8, 9); light(scene, V(3.5, 3, -14), '#ff8a30', 14, 90);
  const sc = soldier(scene, -5.6, 7, -1.6, 'flame', { ex: { tg: 1, rc: 0.3 } }); jetFire(scene, at(sc, 1.6, 1.4), V(-6, 1.2, -16), 0.5, 7);
  soldier(scene, -9, 12, -1.55, 'rek0', { ex: { tg: 1, rc: 0.5 } }); soldier(scene, 9, 10, -1.65, 'rek0', { ex: { tg: 1, rc: 0.5 } }); soldier(scene, 12.5, 15, -1.6, 'eli', { ex: { tg: 1, rc: 0.5 } });
  for (const [x, z, s] of [[-20, -20, 2], [22, -32, 2.6], [-24, -52, 2.8], [20, -70, 3.2], [0, -110, 4]]) { fire(scene, V(x, 0, z), s); light(scene, V(x, 6, z), '#ff7a30', 5, 70); }
  wreck(scene, -10, -34, 0.3, '#1a1a1a'); wreck(scene, 12, -50, 2.2, '#1a1a1a'); put(scene, 'kol', { x: -6, z: -56, ang: 1.3 }); fire(scene, V(-6, 2, -56), 1.4);
  for (let i = 0; i < 40; i++) A.sprite(scene, A.glowTex, V(R(-14, 14), R(1, 14), R(-60, 10)), R(0.2, 0.6), '#ffb050', 0.9);
  return { scene, cam: cam(V(-1, 1.5, 19), V(0.5, 4.2, -26), 46), grade: { tint: '#ff7a40', tintA: 0.28, bloom: 0.65 } };
};

SCENES.krasny5 = () => { // up close: the elite soldier, the Vostok gunships over the burning derricks
  A.current.own = '#e2ae1c'; A.current.enemy = '#6f747c';
  const scene = A.base([[0, '#1a1030'], [0.28, '#6a2a50'], [0.45, '#e86a3a'], [0.55, '#ffb058'], [0.6, '#ffe0a0'], [1, '#3a2a22']], '#ee9a60', 60, 600, '#ffb070', V(40, 14, -70), ['#ffd0b0', '#4a3224', 1.1]);
  sunI(scene, 2.2); A.ground(scene, { base: '#6a5440', dark: '#3a2c20', rough: 0.4, size: 1400 });
  sunDisc(scene, V(30, 14, -480), 110, '#fff0b8');
  for (let i = 0; i < 12; i++) { const x = -190 + i * 34 + R(-8, 8), z = -170 - (i % 4) * 24, h = 40 + (i % 3) * 8; A.derrick(scene, x, z, h); const fl = V(x + h * 0.5, h * 1.15, z); A.fire(scene, fl, 3.2); A.smoke(scene, fl.clone().add(V(0, 4, 0)), { n: 12, r: 5, h: 80, op: 0.75, drift: 14 }); }
  for (let i = 0; i < 5; i++) refineryTank(scene, -110 + i * 55, -140, 8, 10); chimney(scene, 100, -260, 80);
  put(scene, 'vos', { x: -6, y: 17, z: -46, ang: -0.9, mv: 100 }); put(scene, 'vos', { x: 26, y: 24, z: -80, ang: -1.2, mv: 100 }); put(scene, 'vos', { x: -40, y: 32, z: -120, ang: -0.7, mv: 100 });
  A.trail(scene, V(-2, 16, -44), V(-30, 10, -110), { n: 20, r: 0.4 }); A.trail(scene, V(24, 23, -78), V(48, 10, -150), { n: 20, r: 0.4 });
  light(scene, V(1, 3, 15), '#ffb070', 9, 40); const el = soldier(scene, 2.2, 7, -1.9, 'eli', { ex: { tg: 1, rc: 0.4 } }); shoot(scene, el, { f: 1.4, up: 1.5, to: V(-20, 6, -80), s: 1.2, n: 3 });
  soldier(scene, -3.2, 3, -1.7, 'rek0', { ex: { tg: 1, rc: 0.3 } }); flag(scene, 3.2, -1, 10, '#c8342c', 1.6); put(scene, 'btr', { x: -22, z: -8, ang: -0.8 });
  for (let i = 0; i < 8; i++) rockAt(scene, R(-14, 14), R(-2, 12), R(0.3, 1.1));
  return { scene, cam: cam(V(4.4, 1.7, 12), V(-1, 6, -40), 38), grade: { tint: '#ff9a50', tintA: 0.28, bloom: 0.45 } };
};

/* ================= REBELLEN ================= */
SCENES.freedom1 = () => { // sunrise over the home village: behind the sandbags, the flag, the burning enemy tank
  A.current.own = '#d8382f'; A.current.enemy = '#6f747c';
  const scene = A.base([[0, '#222a48'], [0.28, '#6a6490'], [0.46, '#e49a82'], [0.56, '#ffd098'], [0.62, '#ffeccc'], [1, '#6a5a44']], '#f4d8b0', 70, 540, '#ffe0b0', V(40, 14, -70), ['#ffe8d0', '#6a5a3c', 1.2]);
  sunI(scene, 2.3); A.ground(scene, { base: '#a59068', dark: '#6e5a3a', rough: 0.6, size: 1400 });
  sunDisc(scene, V(60, 16, -440), 100, '#fffbe8');
  A.ridge(scene, -520, 70, '#8a7a86', 800); A.ridge(scene, -400, 36, '#8c7466', 800, 40);
  town(scene, { x0: -170, x1: 170, z0: -290, z1: -140, bw: 14, gap: 8, hMin: 6, hMax: 20, tallX: 0, lit: 0.3, wall: ['#c8b08a', '#b8a07a', '#d2bc98', '#a89070'], glass: '#3a2e24', roof: '#8a5a3a', rough: 0.45 });
  for (let i = 0; i < 10; i++) { const x = R(-120, 120), z = R(-280, -150); A.smoke(scene, V(x, 14, z), { n: 8, r: 3, h: 22, color: '#d8d0c8', op: 0.35, drift: 5 }); }
  flag(scene, -12, -30, 16, '#d8382f', 2); flag(scene, 30, -90, 18, '#d8382f', 2.2);
  A.boom(scene, V(38, 1.5, -64), 4); put(scene, 'kol', { x: 26, z: -50, ang: 2.9 }); fire(scene, V(26, 2.4, -50), 2.2);
  sandbags(scene, -8.5, 6, 7, -0.06, '#8a7650'); sandbags(scene, 3.5, 3, 5, 0.1, '#8a7650'); A.box(scene, 3.4, 1.6, 3.4, '#6a5a3a', -13, 0, 4);
  const g1 = soldier(scene, -5.6, 5.2, 0.0, 'gue', { y: 0.5, ex: { tg: 1, rc: 0.45 } }), g2 = soldier(scene, -1.6, 5.0, -0.1, 'gue', { y: 0.5, ex: { tg: 1, rc: 0.3 } }); soldier(scene, 6, 2.4, -0.15, 'gue', { y: 0.45, ex: { tg: 1, rc: 0.3 } });
  shoot(scene, g1, { f: 1.4, up: 1.5, to: V(40, 2, -70), s: 1.1, n: 3 }); shoot(scene, g2, { f: 1.4, up: 1.5, to: V(40, 2, -70), s: 1, n: 2 });
  put(scene, 'pkr', { x: 16, z: -10, ang: 0.1 }); put(scene, 'tec', { x: -26, z: -14, ang: 0.15 });
  put(scene, 'sol', { x: -9.5, z: 9, ang: 0.2, w: 'rkt', ex: { tg: 1, rc: 0.5 } });
  for (let i = 0; i < 9; i++) rockAt(scene, R(-16, 16), R(8, 16), R(0.3, 0.9));
  return { scene, cam: cam(V(-12, 1.5, 16), V(6, 3, -40), 44), grade: { tint: '#ffc890', tintA: 0.22, bloom: 0.4 } };
};

SCENES.freedom2 = () => { // the Technicals charge out of the dust at dawn, low and backlit
  A.current.own = '#d8382f'; A.current.enemy = '#6f747c';
  const scene = A.base([[0, '#2a3258'], [0.3, '#7a6e96'], [0.46, '#f0b08a'], [0.56, '#ffd8a0'], [1, '#7a6a4c']], '#f4d4a8', 50, 400, '#ffd8a0', V(-16, 8, -80), ['#ffe4c8', '#6a5638', 1.0]);
  sunI(scene, 2.8); A.ground(scene, { base: '#b09a6e', dark: '#7a6444', rough: 0.5, size: 900 });
  sunDisc(scene, V(-12, 7, -300), 100, '#fffbe8');
  A.ridge(scene, -330, 40, '#8a7a7c', 700); town(scene, { x0: -120, x1: 120, z0: -260, z1: -200, bw: 12, gap: 8, hMin: 6, hMax: 20, tallX: 0, lit: 0.2, wall: ['#c8b08a', '#b8a07a'], glass: '#3a2e24', roof: '#8a5a3a', rough: 0.4 });
  for (const [x, z, s] of [[-6, 6, 4], [8, -6, 5], [-16, -12, 5], [18, 4, 4]]) A.smoke(scene, V(x, 0.5, z), { n: 12, r: s, h: s * 1.4, color: '#e0c898', op: 0.5, drift: 3 });
  [[-2.8, 9, 1.52], [5.2, 1, 1.6], [-9.4, -6, 1.46]].forEach(([x, z, a], i) => { const o = put(scene, 'tec', { x, z, ang: a, mv: 110, ex: { rc: 0.1 } }); A.flash(scene, at(o, 1.6, 3.4), fwd(a), 0.8, '#ffd890'); });
  put(scene, 'pkr', { x: 13, z: -12, ang: 1.5, mv: 70 }); put(scene, 'plz', { x: -18, z: -22, ang: 1.55, mv: 60 }); put(scene, 'dhe', { x: -4, y: 12, z: -26, ang: 1.45, mv: 100 });
  flag(scene, 22, 4, 8, '#d8382f', 1.4);
  for (let i = 0; i < 45; i++) A.sprite(scene, A.puffTex, V(R(-18, 18), R(0.2, 4), R(-24, 14)), R(1, 3), '#ecd29a', 0.3, false);
  A.sprite(scene, A.glowTex, V(-8, 3, -80), 70, '#ffc080', 0.4);
  for (let i = 0; i < 12; i++) rockAt(scene, R(-22, 22), R(-4, 18), R(0.3, 0.8));
  return { scene, cam: cam(V(1.2, 0.9, 25), V(0.5, 1.9, 0), 32), grade: { tint: '#ffb070', tintA: 0.26, bloom: 0.5 } };
};

SCENES.freedom3 = () => { // the tunnel exit: the rebels pour out behind the enemy tank, dusk
  A.current.own = '#d8382f'; A.current.enemy = '#6f747c';
  const scene = A.base([[0, '#1a1c3a'], [0.3, '#4a3a6a'], [0.46, '#c26a6a'], [0.56, '#ff9a5a'], [0.62, '#ffd088'], [1, '#4a3a2c']], '#c8805a', 50, 440, '#ff9a60', V(-30, 10, -70), ['#ffc8a8', '#4a3a28', 0.95]);
  sunI(scene, 2.0); A.ground(scene, { base: '#8a7552', dark: '#52422a', rough: 0.6, size: 1000 });
  sunDisc(scene, V(-40, 9, -340), 90, '#ffe8b0');
  A.ridge(scene, -380, 50, '#6a4e5c', 800); town(scene, { x0: -140, x1: 140, z0: -280, z1: -150, bw: 13, gap: 9, hMin: 6, hMax: 26, tallX: 0, lit: 0.35, wall: ['#b8a07a', '#a89070'], glass: '#2e241c', roof: '#6a4a32', rough: 0.55 });
  // the exit ramp
  const ramp = A.box(scene, 14, 0.8, 22, '#3a2e22', 0, 0, -4, 0); ramp.rotation.x = 0.0; A.box(scene, 14, 5, 3, '#0a0806', 0, 0, -16, 0); A.box(scene, 1.4, 5.4, 24, '#6a5036', -7.6, 0, -4, 0); A.box(scene, 1.4, 5.4, 24, '#6a5036', 7.6, 0, -4, 0);
  sandbags(scene, -9.5, 6, 3, 1.57, '#8a7650'); sandbags(scene, 8, 6, 3, 1.57, '#8a7650'); light(scene, V(0, 2, -14), '#ff9a50', 7, 40); A.sprite(scene, A.glowTex, V(0, 2, -15), 12, '#ff7a30', 0.5);
  [[-2.5, -2, 1.5, 'gue'], [2.2, 2, 1.6, 'gue'], [-1, 6.5, 1.55, 'rkt'], [3.4, 9.5, 1.5, 'gue'], [-4.2, 10, 1.6, 'mol'], [0.4, 13.5, 1.55, 'gue']].forEach(([x, z, a, w], i) => soldier(scene, x, z, a, w, { ex: { tg: 1, rc: 0.4 }, mv: 70 }));
  const en = put(scene, 'kol', { x: -15, z: 12, ang: 0.7, mv: 0, ex: { rc: 0.6, ta: 2.2 } }); boomAt(scene, at(en, 2, 2.8), 3.4); fire(scene, at(en, -2, 3), 1.5);
  put(scene, 'tec', { x: 15, z: 14, ang: 1.9, mv: 100 }); for (let i = 0; i < 7; i++) rockAt(scene, R(-12, 12), R(18, 24), R(0.3, 0.8)); put(scene, 'dhe', { x: 12, y: 15, z: -10, ang: 1.6, mv: 100 });
  flag(scene, -16, -2, 12, '#d8382f', 1.8); for (let i = 0; i < 40; i++) A.sprite(scene, A.glowTex, V(R(-14, 14), R(1, 12), R(-20, 30)), R(0.2, 0.6), '#ffb050', 0.9);
  return { scene, cam: cam(V(-3.4, 1.7, 27), V(0.4, 3.2, -16), 42), grade: { tint: '#ff8a50', tintA: 0.28, bloom: 0.5 } };
};

SCENES.freedom4 = () => { // night street: the Molotov arcs toward the tank at the end of the street
  A.current.own = '#d8382f'; A.current.enemy = '#6f747c';
  const scene = A.base([[0, '#050810'], [0.4, '#10162a'], [0.58, '#3a2038'], [0.64, '#7a3a30'], [1, '#14100e']], '#2a1a20', 30, 300, '#8a9ad8', V(-20, 40, 20), ['#4a5a7a', '#1a1412', 0.8]);
  sunI(scene, 0.6, '#9aaaff'); A.ground(scene, { base: '#5a5048', dark: '#2a221c', rough: 0.1, size: 800 });
  town(scene, { x0: -120, x1: 120, z0: -220, z1: -10, bw: 13, gap: 9, hMin: 8, hMax: 34, tallX: 0, lit: 0.25, wall: ['#7a6a58', '#6a5a4a', '#857460'], glass: '#241c16', roof: '#3a2c24', rough: 0.6, keep: (x, z) => Math.abs(x) > 15 });
  road(scene, 0, -80, 22, 300, '#3c3630');
  const th = soldier(scene, 1.6, 6, -1.65, 'mol', { ex: { tg: 1, rc: 0.5 } });
  A.trail(scene, at(th, 1.2, 2.5), V(3, 9, -30), { n: 30, r: 0.3, op: 0.5, head: '#ff7a1a' }); A.sprite(scene, A.glowTex, at(th, 1.0, 2.6), 5, '#ff7a1a', 0.9);
  A.trail(scene, V(3, 9, -30), V(2.4, 3.2, -52), { n: 24, r: 0.3, op: 0.5, head: '#ff7a1a' });
  const tk = put(scene, 'kol', { x: 2, z: -60, ang: 1.6 }); boomAt(scene, V(2.4, 3.2, -54), 4); fire(scene, V(2, 2.6, -60), 1.8); light(scene, V(2, 6, -50), '#ff7a30', 12, 120);
  for (const [x, z, a] of [[-10, -6, 0.4], [10, -14, 2.4], [-9, -30, -0.2], [9.5, -40, 3.0]]) { wreck(scene, x, z, a, '#1c1c1c'); fire(scene, V(x, 1.4, z), 1); light(scene, V(x, 3, z), '#ff7a30', 5, 40); }
  soldier(scene, -3.2, 9.5, -1.7, 'gue', { ex: { tg: 1, rc: 0.4 } }); soldier(scene, 6, 12, -1.6, 'gue', { ex: { tg: 1, rc: 0.4 } });
  for (let i = 0; i < 40; i++) A.sprite(scene, A.glowTex, V(R(-10, 10), R(1, 14), R(-50, 10)), R(0.2, 0.6), '#ffb050', 0.9);
  sandbags(scene, 6.5, 2, 4, 0.0, '#8a7650'); flag(scene, 12, 4, 10, '#d8382f', 1.3);
  return { scene, cam: cam(V(-1.8, 1.7, 14), V(1.6, 3.4, -26), 44), grade: { tint: '#ff7a50', tintA: 0.22, bloom: 0.6 } };
};

SCENES.freedom5 = () => { // golden hour: the riders gallop across the field, the DIY helicopter above, the city on the horizon
  A.current.own = '#d8382f'; A.current.enemy = '#6f747c';
  const scene = A.base([[0, '#34447a'], [0.28, '#8a8aa8'], [0.46, '#f4c08a'], [0.56, '#ffdcaa'], [1, '#8a7650']], '#f4d4a0', 80, 560, '#ffd8a0', V(-40, 14, -70), ['#ffe8c8', '#7a6642', 1.2]);
  sunI(scene, 2.4); A.ground(scene, { base: '#a89a64', dark: '#6e6238', rough: 0.9, size: 1400 });
  sunDisc(scene, V(-60, 16, -460), 110, '#fffbe8');
  A.ridge(scene, -540, 40, '#9a8a86', 800); town(scene, { x0: -170, x1: 170, z0: -380, z1: -260, bw: 16, gap: 10, hMin: 12, hMax: 58, tallX: 0, lit: 0.1, wall: ['#d6c6a6', '#c2b08e'], glass: '#4a5a6a', roof: '#8b7f6e', rough: 0.3 });
  A.smoke(scene, V(-30, 0, -300), { n: 14, r: 5, h: 80, op: 0.6, drift: 14 });
  [[-2.6, 6, 1.55], [4.8, 0, 1.62], [-9.4, -6, 1.5], [10.4, -9, 1.58], [0.4, -14, 1.55]].forEach(([x, z, a]) => { const o = soldier(scene, x, z, a, 'gur', { mv: 160, ex: { tg: 0, rc: 0 } }); });
  put(scene, 'dhe', { x: 3, y: 15, z: -22, ang: 1.45, mv: 100 }); put(scene, 'tec', { x: 17, z: -18, ang: 1.5, mv: 100 });
  for (let i = 0; i < 30; i++) A.sprite(scene, A.puffTex, V(R(-16, 16), R(0.2, 2.2), R(-18, 10)), R(1, 2.6), '#ecd29a', 0.35, false);
  soldier(scene, -14.5, 14, 1.2, 'rkt', { ex: { tg: 1, rc: 0.4 } }); flag(scene, 18, 12, 9, '#d8382f', 1.5);
  for (let i = 0; i < 14; i++) palm(scene, (i % 2 ? 1 : -1) * R(24, 70), R(-100, -30));
  return { scene, cam: cam(V(1, 0.95, 24), V(0.5, 2.4, 0), 34), grade: { tint: '#ffc880', tintA: 0.26, bloom: 0.42 } };
};
