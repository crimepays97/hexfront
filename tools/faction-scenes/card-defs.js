// card-defs.js - one action scene per unit card of the unit bar (Bene 22.12.2026): the unit fills the picture, its weapon in action. Rendered by cards.mjs, dev only.
// A new unit needs a line in U: a = heading (0 = to the right, + = towards the camera), do = what it does, from = the lowest part shown (0 = whole body, 0.35 = from the thigh up),
// up = the muzzle is searched above this part of the height (roof guns), m = the muzzle by hand [forward, up, side],
// to = the highest part measured (0.8 = antennas may stick out of the frame), room = [left, right], top = the space the unit fills.
const A = window.__api, { THREE, V, R } = A;
// The horizon of every action picture sits on the golden section, 38.2 % from the top (Bene 23.12.2026, V664): a camera with vertical angle  looking down by
// this much per unit of depth does that. All cards use it, whatever they show.
const GOLD = (fov) => 0.236 * Math.tan(fov * Math.PI / 360);
const WIDE = 3000; // the ground reaches so far that its visible edge is the horizon
const FAC = { // sky, ground, light: the moods of the faction scenes
  aegis: { own: '#4c7d4a', sky: [[0, '#1c6a74'], [0.5, '#6fc0b0'], [0.72, '#f0d7a0'], [1, '#8a8a6c']], fog: '#cfd8b8', sun: '#fff1d0', g: ['#a9a27c', '#7e7a58'], tint: '#7fffe0' },
  cartel: { own: '#3c3c48', sky: [[0, '#8fd0e2'], [0.22, '#d9d6e6'], [0.42, '#ffbfd0'], [0.75, '#ffd8cc'], [1, '#ffd9c8']], fog: '#ffdcd8', sun: '#fff0dc', g: ['#dea48b', '#d89c83'], tint: '#ffc4d0', villa: 1 } /* La Familia: by day, Miami pastel, never the desert (Bene 22.12.2026), at a calm shore (23.12.2026) */,
  krasny: { own: '#e2ae1c', sky: [[0, '#3b130c'], [0.45, '#9a3414'], [0.7, '#e8741e'], [0.85, '#f6a640'], [1, '#2a1a12']], fog: '#a4502a', sun: '#ffd0a0', g: ['#6a5040', '#2d211a'], tint: '#ff9a50' },
  freedom: { own: '#c0392b', sky: [[0, '#26445e'], [0.45, '#7f9a94'], [0.7, '#f1c878'], [0.85, '#f7dca0'], [1, '#6a5a3a']], fog: '#d8bc8a', sun: '#ffe6b8', g: ['#a58b58', '#6f5a34'], tint: '#ffe08a' },
  aurora: { own: '#3558b0', sky: [[0, '#101c3a'], [0.5, '#3f6a9a'], [0.8, '#a8cbe0'], [1, '#4a5a6a']], fog: '#8fb0c8', sun: '#e8f2ff', g: ['#8a8f8c', '#5c6260'], tint: '#a0d0ff' },
};
const PASTEL = { tint: '#ffc4d0', tintA: 0.14, bloom: 0.1, vig: 0.1, lift: 'brightness(1.06) contrast(1.04) saturate(1.08)' };
/** Behind the unit of La Familia: a calm Miami shore (Bene 23.12.2026: the hacienda was too busy): the plain terrace, a low white kerb, the sea up to the sky and one
 *  palm at each edge of the picture. Sized after the distance D of the camera. */
function shore(scene, mid, D, back = 0) {
  const edge = mid.z - D * (0.75 + back), add = (geo, col, x, y, z) => { const m = new THREE.Mesh(geo, A.lam(col)); m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); return m; };
  add(new THREE.PlaneGeometry(D * 60, D * 30), '#5fc4cf', mid.x, -0.38, edge - D * 15).rotation.x = -Math.PI / 2;
  add(new THREE.BoxGeometry(D * 8, D * 0.016, D * 0.02), '#fff1ea', mid.x, -0.4 + D * 0.008, edge);
  for (const side of [-1, 1]) {
    const x = mid.x + side * D * 0.37, z = edge + D * 0.04, h = D * (side < 0 ? 0.3 : 0.24), top = V(x - side * h * 0.1, -0.4 + h, z);
    const trunk = add(new THREE.CylinderGeometry(h * 0.018, h * 0.032, h, 7), '#c9a184', x - side * h * 0.05, -0.4 + h / 2, z); trunk.rotation.z = side * 0.1;
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28, leaf = add(new THREE.ConeGeometry(h * 0.055, h * 0.42, 4), i % 2 ? '#4fae8f' : '#3f9d84', top.x + Math.cos(a) * h * 0.17, top.y - h * 0.035, top.z + Math.sin(a) * h * 0.17); leaf.rotation.set(Math.sin(a) * 1.85, 0, -Math.cos(a) * 1.85); leaf.scale.z = 0.3; }
  }
}
/** A burning oil derrick at the horizon (Krasny Vektor): a tapered lattice tower, h high. */
function tower(scene, x, z, h) {
  const mat = A.lam('#1c120e'), at = (i, t) => V(x + (i & 1 ? 1 : -1) * h * (0.15 - 0.115 * t), h * t, z + (i & 2 ? 1 : -1) * h * (0.15 - 0.115 * t));
  const bar = (a, b, w) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(w, w, a.distanceTo(b), 5), mat); m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); scene.add(m); };
  for (let i = 0; i < 4; i++) bar(at(i, 0), at(i, 1), h * 0.011);
  for (let k = 0; k < 6; k++) for (const [i, j] of [[0, 1], [1, 3], [3, 2], [2, 0]]) { const a = k / 6, b = (k + 1) / 6; bar(at(i, b), at(j, b), h * 0.006); bar(at(i, a), at(j, b), h * 0.005); bar(at(j, a), at(i, b), h * 0.005); }
}
const man = (o = {}) => ({ from: 0.42, a: 0.55, do: 'burst', ...o }), car = (o = {}) => ({ a: 0.55, do: 'burst', dust: 1, mv: 100, ...o }), tank = (o = {}) => ({ a: 0.8, do: 'cannon', dust: 1, ...o }), heli = (o = {}) => ({ a: 0.55, do: 'burst', air: 1, mv: 60, ...o });
const U = {
  'worker-aegis': { f: 'aegis', a: 0.7, do: 'none', from: 0 }, 'worker-krasny': { f: 'krasny', a: 0.7, do: 'none', from: 0 }, 'worker-freedom': { f: 'freedom', a: 0.7, do: 'none', from: 0 },
  uzi: man({ f: 'cartel', w: 'uzi0' }), smu: man({ f: 'cartel', do: 'run', mv: 175, n: 47, from: 0, a: 0.5, ex: { tg: 0, rc: 0 } }) /* runs, bills fly out of his bag */, erp: man({ f: 'cartel', do: 'money' }), sic: man({ f: 'cartel' }), fco: man({ f: 'cartel', do: 'snipe', a: 0.35 }), bos: man({ f: 'cartel', do: 'shot' }),
  nar: car({ f: 'cartel', up: 0.8, a: 0.4 }), bik: car({ f: 'cartel', do: 'none', a: 0.35, mv: 200 }), apc: car({ f: 'cartel', up: 0.8, wiki: { up: 0.6 } }), shm: tank({ f: 'cartel' }), hal: heli({ f: 'cartel' }),
  ak: man({ f: 'aegis' }), gl: man({ f: 'aegis', do: 'lob' }), snp: man({ f: 'aegis', do: 'snipe', a: 0.35 }), jav: man({ f: 'aegis', do: 'rocket', rise: 1 }), hmr: car({ f: 'aegis', up: 0.75 }), med: car({ f: 'aegis', do: 'heal', to: 0.74 }),
  mini: tank({ f: 'aegis', do: 'burst' }), kol: tank({ f: 'aegis' }), dro: heli({ f: 'aegis' }), mas: tank({ f: 'aegis', a: 1.1, to: 0.8, room: [0.02, 0.97] }), dar: { f: 'aegis', a: 0.55, do: 'cruise', add: 'cruise', dust: 1, to: 2.2, top: 0.07, ex: { er: 1, ms: 3 } }, bmb: { f: 'aegis', a: 0.75, do: 'bombs', air: 1, mv: 100 },
  flame: man({ f: 'krasny', do: 'flame', a: 0.4 }), rpg: man({ f: 'krasny', do: 'rocket' }), snk: man({ f: 'krasny', do: 'snipe', a: 0.35 }), eli: man({ f: 'krasny' }), rek: man({ f: 'krasny', w: 'rek0', two: 'rek1' }),
  tgr: car({ f: 'krasny', up: 0.75 }), btr: car({ f: 'krasny', up: 0.7 }), zar: tank({ f: 'krasny' }), bab: { f: 'krasny', a: 0.6, do: 'salvo', dust: 1 }, vos: heli({ f: 'krasny' }), lob: tank({ f: 'krasny', do: 'flame', big: 1, a: 0.7 }), vol: { f: 'krasny', a: 0.45, do: 'launch', dust: 1, wiki: { a: 1.3 }, ex: { er: 1 } },
  gue: man({ f: 'freedom' }), rsn: man({ f: 'freedom', do: 'snipe', a: 0.35 }), grb: man({ f: 'freedom', do: 'dirt', from: 0 }), mol: man({ f: 'freedom', do: 'bottle', from: 0.2 }), rkt: man({ f: 'freedom', do: 'rocket' }), gur: man({ f: 'freedom', a: 0.55, from: 0.02, up: 0.76, dust: 1 }),
  tec: car({ f: 'freedom', up: 0.7 }), pkr: car({ f: 'freedom', up: 0.7 }), plz: tank({ f: 'freedom' }), dhe: heli({ f: 'freedom' }),
  rad: car({ f: 'aurora', do: 'radar' }), spw: { f: 'aegis', a: 0.62, do: 'none', ex: { dep: 1, tg: 0 }, room: [0.03, 0.97] },
  'spw-krasny': { f: 'krasny', k: 'spw', a: 0.62, do: 'none', ex: { dep: 1, tg: 0 }, room: [0.03, 0.97], oil: 1, add: 'recruits' }, // Krasny Vektor's own (Bene 27.12.2026): recruits come off the truck in front of a burning oil field
  wire: { f: 'aegis', a: 0.95, do: 'none', add: 'assault' }, bag: { f: 'aegis', a: 0.95, do: 'none', add: 'assault' }, hes: { f: 'aegis', a: 0.95, do: 'none', add: 'assault' }, tun: { f: 'freedom', a: 0.75, do: 'none', add: 'digger' }, tex: { f: 'freedom', a: 0.7, do: 'none', add: 'truck' },
};
const FACS = ['aegis', 'cartel', 'krasny', 'freedom'];
for (const f of FACS) { // the emplacements with a crew: the men of the faction
  U['mor-' + f] = { f, k: 'mor', w: '@' + f, a: 0.6, do: 'mortar' }; U['mg-' + f] = { f, k: 'mg', w: '@' + f, a: 0.6, do: 'burst', up: 0.5 }; U['camp-' + f] = { f, k: 'camp', a: 0.75, do: 'none', add: 'squad' }; U['pak-' + f] = { f, k: 'pak', w: '@' + f, a: 0.6, do: 'rocket', up: 0.6 };
}
window.CARD_KEYS = Object.keys(U);
// level II and III of the units, for the wiki (Bene 26.12.2026): <key>-2, <key>-3, the same scene with the look of the level (model-level.js, model-level-veh.js)
if (window.__wiki) for (const [key, c] of Object.entries(U)) if (!c.k && !key.startsWith('worker') && !['bos', 'med', 'rad', 'spw', 'wire', 'bag', 'hes', 'tun', 'tex'].includes(key)) for (const lv of [2, 3]) { const sol = c.from !== undefined; U[`${key}-${lv}`] = { ...c, base: key, w: (sol ? c.w || key : '') + '~' + lv, ...(c.two ? { two: c.two + '~' + lv } : {}) }; window.CARD_KEYS.push(`${key}-${lv}`); }
const verts = (o, fn) => { const v = V(0, 0, 0); o.group.updateMatrixWorld(true); o.group.traverseVisible((m) => { if (!m.isMesh || m.isSkinnedMesh /* drawn, but its parts (layer 31) are what can be measured */ || m.material?.transparent || !m.geometry?.attributes?.position) return; const p = m.geometry.attributes.position, ix = m.geometry.index, dr = m.geometry.drawRange, n = ix ? ix.count : p.count; for (let j = dr.start, i; j < Math.min(n, dr.start + dr.count); j++) (i = ix ? ix.getX(j) : j), fn(v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld)); }); };
const jet = (scene, a, dir, L, k) => { for (let i = 0; i < 16; i++) { const t = i / 15, p = a.clone().addScaledVector(dir, t * L), r = (0.12 + t * 0.75) * k; A.sprite(scene, A.puffTex, p.clone().add(V(R(-r, r) * 0.25, R(-r, r) * 0.25, 0)), r * 2.6, t < 0.35 ? '#fff0b0' : t < 0.7 ? '#ffa030' : '#ff5a14', 0.95); } A.sprite(scene, A.glowTex, a.clone().addScaledVector(dir, L * 0.6), L * 1.5, '#ff6a14', 0.6); };

// The wiki's unit cards (window.__wiki, cards.mjs with WIKI=1) are upright: vehicles turn towards the camera so that they stay big in a narrow picture, and the unit
// stands in the upper part, above the name and the values that lie over the lower half.
const upright = (key, c) => (window.__wiki ? { ...c, ...(c.from === undefined && c.do !== 'cruise' ? { a: Math.max(c.a, c.air ? 1.1 : 1.15) } : {}), ...(c.wiki || {}) } : c);
// The wiki cards of fortifications and buildings (Bene 23.12.2026): every level of an emplacement, the boss's hideout and his SUV.
for (const f of FACS) for (const k of ['mor', 'mg', 'pak']) for (const lv of [2, 3]) U[k + '-' + f + '-' + lv] = { ...U[k + '-' + f], w: '@' + f + ' L' + lv };
U.bun = { f: 'cartel', k: 'bun', a: 0.75, do: 'none' }; U.bsv = { f: 'cartel', k: 'bsv', a: 0.8, do: 'none' };
for (const [key, c0] of Object.entries(U)) SCENES[key] = () => {
  const c = upright(key, c0);
  const F = FAC[c.f], W = A.W, H = A.H; A.current.own = F.own;
  const scene = A.base(F.sky, F.fog, 90, 1300, F.sun, V(14, 24, 24), ['#ffffff', '#6a5a48', 1.7]);
  A.ground(scene, { base: F.g[0], dark: F.g[1], rough: 0, size: WIDE }).position.y = F.villa ? -0.4 : 0;
  const sol = c.from !== undefined && !key.startsWith('worker'), y = c.air ? 30 : 0, ex = { tg: 1, ...c.ex };
  let o;
  if (key.startsWith('worker')) { const g = window.__worker(c.f); g.scale.multiplyScalar(10); g.rotation.y = -c.a; scene.add(g); g.traverse((m) => { if (m.isMesh) m.castShadow = true; }); o = { group: g }; }
  else o = A.place(scene, sol ? 'sol' : c.k || c.base || key, { s: 10, y, ang: c.a, w: sol ? c.w || key : c.w || '', mv: c.mv || 0, n: c.n, ex });
  if (c.do === 'run') { o.dyn.wg?.scale.setScalar(0.0001); o.group.rotation.z = -0.1; o.group.updateMatrixWorld(true); }
  const fwd = V(Math.cos(c.a), 0, Math.sin(c.a)), all = []; verts(o, (v) => all.push(v.clone()));
  const lo = Math.min(...sample(all).map((v) => v.y)), hi = Math.max(...sample(all).map((v) => v.y)), h = hi - lo, base = o.group.position;
  if (c.add) for (const m of ADD[c.add](scene, F, fwd, h, o)) verts(m, (v) => all.push(v.clone()));
  if (c.two) { const m = A.place(scene, 'sol', { s: 10, ang: c.a, w: c.two, ex }); m.group.position.addScaledVector(V(-fwd.z, 0, fwd.x), -h * 0.42).addScaledVector(fwd, -h * 0.28); m.group.updateMatrixWorld(true); verts(m, (v) => all.push(v.clone())); }
  // the muzzle: the foremost point of the unit (above `up` of its height)
  let mz = all[0], best = -1e9; const own = c.two ? all.filter((v) => v.distanceTo(base) < h * 1.6) : all;
  for (const v of own) if (v.y > lo + h * (c.up ?? (sol ? 0.45 : 0))) { const q = v.clone().sub(base).dot(fwd); if (q > best) { best = q; mz = v; } }
  mz = mz.clone();
  // frame: the camera closes in until the unit fills the picture
  const cut = all.filter((v) => v.y >= lo + h * (c.from || 0) && v.y <= lo + h * (c.to || 1)), cam = new THREE.PerspectiveCamera(26, W / H, 0.1, 4000), mid = new THREE.Box3().setFromPoints(cut).getCenter(V(0, 0, 0)), dir = V(0, GOLD(26), 1).normalize();
  let room = c.room ? c.room : c.do === 'run' ? [0.4, 0.93] : c.do === 'none' || c.do === 'heal' || c.do === 'radar' ? [0.05, 0.95] : c.do === 'flame' ? [0.02, 0.68] : c.do === 'cannon' ? [0.03, 0.93] : sol ? [0.03, 0.8] : [0.04, 0.9], top = c.top ?? { launch: 0.1, salvo: 0.3, bottle: 0.2, bombs: 0.08, heal: 0.24, radar: 0.16 }[c.do] ?? (sol ? 0.12 : 0.1), bot = sol && c.from ? 1.02 : 0.80; let D = h * 3;
  if (window.__wiki) { room = sol ? [0.05, c.do === 'flame' ? 0.74 : 0.86] : [0.0, 1.0]; top = c.wtop ?? (c.do === 'salvo' || c.do === 'launch' ? 0.2 : c.do === 'bombs' ? 0.1 : c.air ? 0.14 : 0.08); bot = c.wbot ?? (sol && c.from ? 0.74 : 0.7); }
  for (let i = 0; i < 40; i++) {
    cam.position.copy(mid).addScaledVector(dir, D); cam.lookAt(mid); cam.updateMatrixWorld(true); cam.updateProjectionMatrix();
    const b = [9, 9, -9, -9]; for (const p of cut) { const q = p.clone().project(cam), x = (q.x + 1) / 2, yy = (1 - q.y) / 2; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], yy); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], yy); }
    const s = Math.max((b[2] - b[0]) / (room[1] - room[0]), (b[3] - b[1]) / (bot - top)), vh = 2 * Math.tan(13 * Math.PI / 180) * D, vw = vh * W / H;
    mid.x += ((b[0] + b[2]) / 2 - (room[0] + room[1]) / 2) * vw * 0.8; mid.y -= ((b[1] + b[3]) / 2 - (sol && c.from ? top + (b[3] - b[1]) / 2 : (top + bot) / 2)) * vh * 0.8; D *= 1 + (s - 1) * 0.7;
  }
  const u = D * 0.03, far = (x, yy, z) => mid.clone().add(V(x * D * 0.5, 0, 0)).setY(yy).add(V(0, 0, -z)); // u: a length that looks the same on every card
  A.sprite(scene, A.glowTex, V(mid.x - D * 0.6, mid.y + D * 0.35, -D * 1.2), D * 1.7, F.sun, 0.55);
  if (F.villa) shore(scene, mid, D);
  else if (!c.air) { A.ridge(scene, -120, 10 + D * 0.12, F.sky[1][1], 200); A.smoke(scene, V(mid.x - D * 0.42, 0, mid.z - D * 1.1), { n: 12, r: u * 2.4, h: D * 0.7, op: 0.5, drift: u * 0.5 }); A.boom(scene, V(mid.x + D * 0.38, u, mid.z - D * 1.2), u * 1.3); }
  if (c.oil) for (const [x, z, hh] of [[-0.52, 1.5, 0.52], [-0.2, 2.6, 0.62], [0.34, 2.9, 0.66], [0.66, 1.7, 0.56]]) { const X = mid.x + x * D, Z = mid.z - z * D, H = hh * D; tower(scene, X, Z, H); A.fire(scene, V(X, H * 1.05, Z), u * 1.6); A.smoke(scene, V(X, H * 1.1, Z), { n: 10, r: u * 1.6, h: D * 0.5, op: 0.45, drift: u * 0.7 }); A.sprite(scene, A.glowTex, V(X, H * 1.05, Z), u * 11, '#ff8a2a', 0.6); }
  if (c.dust && !c.air) for (let i = 0; i < 7; i++) A.sprite(scene, A.puffTex, base.clone().addScaledVector(fwd, -best * (0.6 + i * 0.16)).add(V(0, u * (0.6 + i * 0.12), -u)), u * (2.2 + i * 0.6), F.g[0], 0.4, false);
  const flash = (p, d, s) => { A.flash(scene, p, d, s); }, trace = (n, sp = 0.12) => { for (let i = 0; i < n; i++) { const d = fwd.clone().add(V(0, R(-sp, sp) * 0.5, R(-sp, sp))).normalize(), a = mz.clone().addScaledVector(d, u * (2 + i * 3)); A.tracer(scene, a, a.clone().addScaledVector(d, u * 3.5), '#fff1a8', u * 0.06); } };
  switch (c.do) {
    case 'run': for (let i = 0; i < 22; i++) { const t = (i + R(0, 1)) / 22, s = u * R(1.5, 2.2), p = new THREE.PlaneGeometry(s, s * 0.46, 6, 1), q = p.attributes.position, m = new THREE.Mesh(p, new THREE.MeshLambertMaterial({ color: i % 3 ? '#4fb863' : '#94dc9a', emissive: '#123a1c', side: THREE.DoubleSide })); for (let j = 0; j < q.count; j++) q.setZ(j, Math.sin(q.getX(j) / s * 5) * s * 0.12); p.computeVertexNormals(); m.position.set(base.x, lo + h * (0.66 + R(-0.12, 0.12) * (0.4 + t) + t * 0.12), base.z).addScaledVector(fwd, -h * (0.2 + t * 1.0)).add(V(0, R(-0.42, 0.34) * h * t, R(-1.5, 2.5) * u)); m.rotation.set(R(-0.9, 0.9), R(-0.9, 0.9), R(0, 3)); m.castShadow = true; scene.add(m); } break;
    case 'burst': flash(mz, fwd, u * 1.5); trace(3); break;
    case 'shot': flash(mz, fwd, u * 1.3); trace(1, 0); break;
    case 'snipe': flash(mz, fwd, u * 1.5); A.tracer(scene, mz.clone().addScaledVector(fwd, u), mz.clone().addScaledVector(fwd, u * 14), '#ffffff', u * 0.07); break;
    case 'money': flash(mz, fwd, u * 1.2); for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(u * 1.5, u * 0.7), new THREE.MeshBasicMaterial({ color: i % 2 ? '#6ec47a' : '#a6e0a0', side: THREE.DoubleSide })); m.position.copy(mid).add(V(R(-0.24, 0.24) * D, R(-0.16, 0.2) * D, R(-2, -0.5) * u)); m.rotation.set(R(-0.8, 0.8), R(-0.8, 0.8), R(0, 3)); scene.add(m); } break;
    case 'cannon': flash(mz, fwd, u * 2.2); A.sprite(scene, A.glowTex, mz, u * 7, '#ff9a3a', 0.55); for (let i = 0; i < 9; i++) A.sprite(scene, A.puffTex, mz.clone().addScaledVector(fwd, u * (0.8 + i * 0.35)).add(V(0, R(-0.6, 1) * u, R(-1, 1) * u)), u * R(1.4, 2.6), i % 2 ? '#d8c4a4' : '#ffb060', 0.5, false); break;
    case 'mortar': { const d = fwd.clone().add(V(0, 0.9, 0)).normalize(); let p = all[0], q = -1e9; for (const v of all) { const s = v.clone().sub(base).dot(d); if (s > q) { q = s; p = v; } } flash(p, d, u * 2.2); A.sprite(scene, A.glowTex, p, u * 7, '#ff9a3a', 0.55); for (let i = 0; i < 9; i++) A.sprite(scene, A.puffTex, p.clone().addScaledVector(d, u * (0.8 + i * 0.4)).add(V(R(-0.7, 0.7) * u, 0, R(-1, 1) * u)), u * R(1.5, 2.8), i % 2 ? '#d8c4a4' : '#ffb060', 0.5, false); break; }
    case 'flame': jet(scene, mz, fwd.clone().add(V(0, c.big ? -0.06 : 0.02, 0)).normalize(), u * (c.big ? 13 : 12), u * 1.9); break;
    case 'lob': flash(mz, fwd.clone().add(V(0, 0.3, 0)), u * 1.7); A.trail(scene, mz.clone(), mz.clone().addScaledVector(fwd, u * 5).add(V(0, u * 1.6, 0)), { n: 14, r: u * 0.3, head: '#ffcf70' }); break;
    case 'rocket': { const e = mz.clone().addScaledVector(fwd, u * 4.4).add(V(0, u * (c.rise ? 2.2 : 0.5), 0)); A.trail(scene, mz.clone(), e, { n: 22, r: u * 0.55, head: '#ffb84a' }); A.sprite(scene, A.glowTex, mz, u * 6, '#ff9a3a', 0.7); for (let i = 0; i < 7; i++) A.sprite(scene, A.puffTex, base.clone().setY(mz.y).addScaledVector(fwd, -best * (0.7 + i * 0.22)).add(V(0, 0, -u)), u * (1.6 + i * 0.4), '#e6dcc8', 0.55, false); break; }
    case 'cruise': { const d = o.dyn.daria, t = d.tube(0); o.group.updateMatrixWorld(true); const a = d.inner.localToWorld(t.mouth.clone()), e = o.shot.localToWorld(V(-o.shot.position.x * 0, 0, 0)), tail = a.clone().lerp(e, 0.45), back = d.inner.localToWorld(t.rear.clone()); A.trail(scene, a, tail, { n: 16, r: u * 0.55, head: '#ffb84a' }); A.sprite(scene, A.glowTex, tail, u * 7, '#ff9a3a', 0.8); for (let i = 0; i < 12; i++) A.sprite(scene, A.puffTex, back.clone().add(V(R(-2.2, 1) * u, R(-2.5, 0.8) * u, R(-1.5, 1.5) * u)), u * R(2, 3.6), '#efe0c8', 0.6, false); break; }
    case 'salvo': for (let i = 0; i < 4; i++) { const a = V(mid.x, lo + h * 0.85, mid.z).addScaledVector(fwd, u * (i * 1.4 - 1)), d = fwd.clone().add(V(0, 0.75, 0)).normalize(), e = a.clone().addScaledVector(d, u * (3 + i * 3)).add(V(0, 0, (i % 2 ? 1 : -1) * u)); A.trail(scene, a, e, { n: 24, r: u * 0.45, head: '#ffb84a' }); } break;
    case 'launch': A.sprite(scene, A.glowTex, V(base.x, u * 1.5, base.z).addScaledVector(fwd, -best * 0.8), u * 12, '#ff8a2a', 0.9); for (let i = 0; i < 14; i++) A.sprite(scene, A.puffTex, V(base.x + R(-1, 1) * best * 0.6, u * R(0.4, 2), base.z).addScaledVector(fwd, -best * R(0.4, 1.3)), u * R(2.5, 4.5), '#efe0c8', 0.5, false); break;
    case 'bombs': for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(u * 0.42, u * 1.2, 4, 10), A.lam('#2c3228')); m.position.copy(mid).add(V(-u * (i * 1.3 - 1), -u * (3 + i * 1.7), h)); if (window.__wiki) m.scale.setScalar(0.5); m.rotation.z = Math.PI / 2 - 0.5 - i * 0.12; scene.add(m); } break;
    case 'heal': { const cr = (x, yy, s, op) => { for (const [w, hh] of [[1, 0.32], [0.32, 1]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w * s, hh * s), new THREE.MeshBasicMaterial({ color: '#58f08a', transparent: true, opacity: op })); m.position.copy(mid).add(V(x * D, yy * D, 0)); m.material.depthTest = false; m.renderOrder = 20; scene.add(m); } }; cr(-0.17, 0.15, u * 2.4, 0.95); cr(0.16, 0.17, u * 1.8, 0.85); cr(0.02, 0.2, u * 1.3, 0.7); break; }
    case 'radar': for (let i = 1; i < 5; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(u * 1.7 * i, u * 0.16, 6, 60, 1.6), A.bas('#7fe0ff', 0.8 - i * 0.13, true)); m.position.set(mid.x, lo + h * 0.85, mid.z); m.rotation.z = 0.8; m.material.depthTest = false; scene.add(m); } break;
    case 'bottle': { let hand = all[0]; for (const v of all) if (v.y > hand.y) hand = v; const p = window.__bottle?.(o) ?? hand.clone(); A.sprite(scene, A.glowTex, p, u * 5, '#ff8a2a', 0.95); A.sprite(scene, A.puffTex, p.clone().add(V(-u * 0.3, u * 0.7, 0)), u * 2, '#ffc050', 0.95); A.sprite(scene, A.puffTex, p.clone().add(V(-u * 0.6, u * 1.5, 0)), u * 1.5, '#ff6a14', 0.9); break; }
    case 'dirt': for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(u * R(0.1, 0.32), 0), A.lam(i % 2 ? '#6a4c2c' : '#8a6a40')); m.position.copy(base).addScaledVector(fwd, best * R(0.7, 1.5)).add(V(0, h * R(0.05, 0.75), R(-1, 1) * u)); scene.add(m); } break;
  }
  if (c.air) { A.sprite(scene, A.puffTex, mid.clone().add(V(-D * 0.3, -D * 0.12, -D)), D * 0.7, '#ffffff', 0.35, false); A.sprite(scene, A.puffTex, mid.clone().add(V(D * 0.45, D * 0.18, -D * 1.4)), D * 0.8, '#ffffff', 0.3, false); }
  scene.traverse((m) => { if (m.isSprite && m.material.blending === THREE.AdditiveBlending && m.position.distanceTo(mz) < u * 8) m.material.depthTest = false; }); // no hard edge where a glow meets the ground
  return { scene, cam, grade: F.villa ? PASTEL : { tint: F.tint, tintA: 0.12, bloom: 0.2, vig: 0.3, lift: 'brightness(1.12) contrast(1.1) saturate(1.1)' } };
};
function sample(a) { const n = Math.max(1, Math.floor(a.length / 20000)); return n === 1 && a.length < 60000 ? a : a.filter((_, i) => i % n === 0); }

/* what else stands in the picture of a fortification */
const ADD = {
  squad: (s, F, fwd, h) => [[1.0, 0.75], [1.25, -0.35], [0.55, 1.35]].map(([x, z], i) => man3(s, { [FAC.cartel.own]: 'uzi', [FAC.krasny.own]: 'eli', [FAC.freedom.own]: 'gue' }[F.own] || 'ak', V(x * h * 0.55, 0, z * h * 0.55), 0.5 + i * 0.15, 60, 1)),
  assault: (s, F, fwd, h) => { const own = A.current.own; A.current.own = '#b03a30'; const m = [[-0.9, -1.5], [0.7, -2.1]].map(([x, z], i) => man3(s, 'ak', V(x * h * 1.6, 0, z * h * 1.2), 1.4 - i * 0.2, 0, 1)); A.current.own = own; return m; },
  cruise: (s, F, fwd, h, o) => { const d = o.dyn.daria, t = d.tube(0), m = d.missile()[0]; m.position.copy(t.start); m.position.x += (t.mouth.x - t.start.x) * 1.45; d.inner.add(m); o.shot = m; return [{ group: m }]; }, // the first Tomahawk on its way out of its tube
  digger: (s, F, fwd, h) => [man3(s, 'grb', V(h * 1.1, 0, h * 0.8), 0.6, 0, 1), man3(s, 'gue', V(-h * 0.2, 0, h * 1.5), 0.6, 90, 1)],
  truck: (s, F, fwd, h) => [A.place(s, 'tec', { s: 10, x: fwd.x * h * 0.9, z: fwd.z * h * 0.9, ang: 0.7, mv: 110, ex: { tg: 1 } })],
};
ADD.recruits = (s, F, fwd, h) => [[-0.78, 0.5], [-0.3, 0.8]].map(([x, z], i) => man3(s, i % 2 ? 'rek1' : 'rek0', V(x * h, 0, z * h), 0.35 + i * 0.12, 60, 1));
const man3 = (s, w, p, ang, mv, tg, tac) => A.place(s, 'sol', { s: 10, x: p.x, y: p.y, z: p.z, ang, w, mv, ex: { tg, ...(tac && { tac }) } });

/* ---------- the buildings of the base: each faction has its own (one picture per faction) ---------- */
const { siteModel, fineJet, buildPlane } = window.__site;
const FULL = { oil: 1, sat: 1 };
const site = (key, f) => () => {
  const F = FAC[f], W = A.W, H = A.H; A.current.own = F.own; A.renderer.localClippingEnabled = true;
  const scene = A.base(F.sky, F.fog, 90, F.villa ? 1600 : 1300, F.sun, V(-14, 26, 24), ['#ffffff', '#6a5a48', 1.35]), S = 10, turn = { hq: 0.35, fact: 0.4, air: 0.55 }[key] ?? 0.75;
  const { root, at, half } = siteModel(key, f), g = new THREE.Group(), in1 = new THREE.Group(); in1.add(root); root.position.sub(at); g.add(in1); g.scale.setScalar(S); g.rotation.y = turn - Math.PI / 2; scene.add(g); g.updateMatrixWorld(true);
  const planes = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, z]) => new THREE.Plane(V(x, 0, z), half).applyMatrix4(g.matrixWorld)), pts = [], v = V(0, 0, 0), inv = g.matrixWorld.clone().invert(), l = V(0, 0, 0);
  g.traverse((m) => { if (!m.isMesh) return; if (m.geometry.type === 'SphereGeometry' && m.material.transparent) { m.visible = false; return; } /* the steam of the yard, only right once it is animated */ m.castShadow = m.receiveShadow = true; m.material = (Array.isArray(m.material) ? m.material : [m.material]).map((x) => { const c = x.clone(); c.onBeforeCompile = x.onBeforeCompile; c.customProgramCacheKey = x.customProgramCacheKey; c.clippingPlanes = planes; c.clipShadows = true; return c; }); if (m.material.length === 1) m.material = m.material[0];
    const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i += 2) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); l.copy(v).applyMatrix4(inv); if (Math.abs(l.x) < half && Math.abs(l.z) < half && l.y > half * 0.05) pts.push(v.clone()); } });
  A.ground(scene, { base: F.g[0], dark: F.g[1], rough: 0, size: WIDE }).position.y = -0.05;
  const cam = new THREE.PerspectiveCamera(26, W / H, 0.1, 4000), box = new THREE.Box3().setFromPoints(pts), mid = box.getCenter(V(0, 0, 0)), dir = V(0, GOLD(26), 1).normalize(); let D = half * S * 5;
  const xs = [], ys = [];
  for (let i = 0; i < 40; i++) {
    cam.position.copy(mid).addScaledVector(dir, D); cam.lookAt(mid); cam.updateMatrixWorld(true); cam.updateProjectionMatrix(); xs.length = ys.length = 0;
    for (const p of pts) { const q = p.clone().project(cam); xs.push((q.x + 1) / 2); ys.push((1 - q.y) / 2); } xs.sort((a, b) => a - b); ys.sort((a, b) => a - b);
    const n = pts.length, b = [xs[n * 0.02 | 0], ys[0], xs[n * 0.98 | 0], ys[n * 0.98 | 0]], s = Math.max((b[2] - b[0]) / 0.98, (b[3] - b[1]) / 0.74), vh = 2 * Math.tan(13 * Math.PI / 180) * D;
    mid.x += ((b[0] + b[2]) / 2 - 0.5) * vh * W / H * 0.8; mid.y -= ((b[1] + b[3]) / 2 - 0.45) * vh * 0.8; D *= 1 + (s - 1) * 0.7;
  }
  if (scene.fog && scene.fog.near < D * 1.15) { const span = scene.fog.far - scene.fog.near; scene.fog.near = D * 1.15; scene.fog.far = scene.fog.near + span; } // a tall headquarters must not vanish in the haze
  const u = D * 0.03, top = box.max.y, hiP = pts.reduce((a, b) => (b.y > a.y ? b : a)).clone();
  A.sprite(scene, A.glowTex, V(mid.x - D * 0.6, mid.y + D * 0.35, -D * 1.2), D * 1.5, F.sun, F.villa ? 0 : 0.3); if (F.villa) { if (key !== 'hq') shore(scene, mid, D, 0.16); } else { A.ridge(scene, -160, 10 + D * 0.1, F.sky[1][1], 260);
  A.smoke(scene, V(mid.x - D * 0.45, 0, mid.z - D * 1.1), { n: 12, r: u * 2.4, h: D * 0.7, op: 0.45, drift: u * 0.5 }); }
  const at2 = (x, y, z) => { const p = V(x * 2 - 1, 1 - y * 2, 0.5).unproject(cam).sub(cam.position).normalize(); return cam.position.clone().addScaledVector(p, D * z); }; // a point at a place of the picture, z = share of the camera distance
  SITE_FX[key]?.({ scene, at2, F, f, u, D, mid, top, hiP, half: half * S, box });
  return { scene, cam, grade: F.villa ? PASTEL : { tint: F.tint, tintA: 0.12, bloom: 0.22, vig: 0.3, lift: 'brightness(1.15) contrast(1.1) saturate(1.12)' } };
};
const front = (o) => { const p = V(o.mid.x, 0, o.box.max.z); return p; };
const SITE_FX = {
  oil: ({ scene, u, hiP }) => { A.sprite(scene, A.glowTex, hiP, u * 9, '#ff7a1a', 0.8); jet(scene, hiP, V(0.35, 1, 0).normalize(), u * 4, u * 0.9); A.smoke(scene, hiP.clone().add(V(u, u * 3, 0)), { n: 10, r: u * 1.2, h: u * 5, op: 0.6, drift: u }); },
  chip: ({ scene, u, at2 }) => { for (const [i, p] of [[0.12, 0.3], [0.3, 0.14], [0.52, 0.2], [0.72, 0.12], [0.88, 0.3]].entries()) { const g = new THREE.Group(), s = u * (i % 2 ? 1.5 : 1.9), b = new THREE.Mesh(new THREE.BoxGeometry(s, s, s * 0.16), A.lam('#12342c')), c = new THREE.Mesh(new THREE.BoxGeometry(s * 0.55, s * 0.55, s * 0.2), A.bas('#7fffd8')); g.add(b, c); for (let k = 0; k < 16; k++) { const e = new THREE.Mesh(new THREE.BoxGeometry(s * 0.07, s * 0.16, s * 0.06), A.bas('#ffd870')), a = Math.floor(k / 4) * Math.PI / 2, t = (k % 4 - 1.5) * s * 0.22; e.position.set(Math.cos(a) * s * 0.56 - Math.sin(a) * t, Math.sin(a) * s * 0.56 + Math.cos(a) * t, 0); e.rotation.z = a + Math.PI / 2; g.add(e); } g.position.copy(at2(p[0], p[1], 0.75)); g.rotation.set(R(-0.4, 0.4), R(-0.6, 0.6), R(-0.5, 0.5)); scene.add(g); A.sprite(scene, A.glowTex, g.position, s * 2.2, '#4dffd0', 0.22); } },
  sat: ({ scene, u, hiP }) => { for (let i = 1; i < 5; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(u * 1.5 * i, u * 0.15, 6, 60, 1.4), A.bas('#7fe0ff', 0.9 - i * 0.14, true)); m.position.copy(hiP).add(V(-u, -u, 0)); m.rotation.z = 0.15; m.material.depthTest = false; scene.add(m); } A.sprite(scene, A.glowTex, hiP, u * 4, '#7fe0ff', 0.7); },
  meth: ({ scene, u, hiP, mid }) => { for (let i = 0; i < 16; i++) A.sprite(scene, A.puffTex, hiP.clone().add(V(i * u * 0.28 + R(-0.3, 0.3) * u, i * u * 0.3, 0)), u * (1.2 + i * 0.22), i % 2 ? '#b8e03a' : '#8fc020', 0.6, false); for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(u * 1.3, u * 0.6), new THREE.MeshBasicMaterial({ color: i % 2 ? '#6ec47a' : '#a6e0a0', side: THREE.DoubleSide })); m.position.copy(mid).add(V(R(-7, 7) * u, R(-2, 6) * u, u * 5)); m.rotation.set(R(-0.8, 0.8), R(-0.8, 0.8), R(0, 3)); scene.add(m); } },
  fact: (o) => { const k = { aegis: 'kol', cartel: 'shm', krasny: 'zar', freedom: 'plz' }[o.f], p = front(o); const t = A.place(o.scene, k, { s: 10, ang: 0.8, mv: 60 }); fitTo(t, o.D * 0.2); t.group.position.set(o.mid.x + o.u * 2, 0, p.z - o.u); for (let i = 0; i < 14; i++) { const a = V(o.mid.x - o.u * 4, o.top * 0.5, p.z), d = V(R(-1, 1), R(-0.4, 1), R(0, 1)).normalize(); A.tracer(o.scene, a, a.clone().addScaledVector(d, o.u * R(0.8, 2.6)), '#ffb040', o.u * 0.02); } A.sprite(o.scene, A.glowTex, V(o.mid.x - o.u * 4, o.top * 0.5, p.z), o.u * 2.2, '#bfe0ff', 0.6); },
  air: (o) => { const k = { aegis: 'dro', cartel: 'hal', krasny: 'vos', freedom: 'dhe' }[o.f], t = A.place(o.scene, k, { s: 10, ang: 0.6, mv: 80 }); fitTo(t, o.D * 0.2); t.group.position.copy(o.at2(0.5, 0.36, 0.7)); { const c = new THREE.Box3().setFromObject(t.group).getCenter(V(0, 0, 0)); t.group.position.add(o.at2(0.5, 0.36, 0.7).sub(c)); } for (let i = 0; i < 8; i++) A.sprite(o.scene, A.puffTex, V(o.mid.x + R(-5, 5) * o.u, o.u * 0.6, o.mid.z + R(1, 4) * o.u), o.u * R(2, 4), o.F.g[0], 0.35, false); },
  hq: (o) => { const ws = { aegis: ['ak', 'ak'], cartel: ['uzi', 'uzi'], krasny: ['eli', 'eli'], freedom: ['gue', 'gue'] }[o.f], p = front(o); ws.forEach((w, i) => { const t = man3(o.scene, w, V(0, 0, 0), i ? 2.2 : 0.9, 0, 0); fitTo(t, o.D * 0.1, 'y'); t.group.position.copy(o.at2(i ? 0.86 : 0.14, 0.82, 0.8)); }); },
};
const fitTo = (o, size, ax) => { const b = new THREE.Box3().setFromObject(o.group).getSize(V(0, 0, 0)); o.group.scale.multiplyScalar(size / (ax ? b[ax] : Math.max(b.x, b.z))); };
const SITES = { aegis: ['hq', 'oil', 'chip', 'sat', 'fact', 'air'], cartel: ['hq', 'oil', 'sat', 'meth', 'fact', 'air'], krasny: ['hq', 'oil', 'sat', 'fact', 'air'], freedom: ['hq', 'oil', 'sat', 'fact', 'air'] };
for (const f of FACS) for (const k of SITES[f]) SCENES[k + '-' + f] = site(k, f);

/* ---------- the tactic strikes ---------- */
const NIGHT = [[0, '#060a18'], [0.5, '#1c2c54'], [0.75, '#5a5a78'], [1, '#1a1a24']], DAY = [[0, '#2a5a96'], [0.5, '#8ab4d4'], [0.75, '#ffd9a0'], [1, '#a88a5c']], DUSK2 = [[0, '#3a1430'], [0.45, '#b0402c'], [0.7, '#ff9a48'], [1, '#4a2a1c']];
const ship = (scene, m, size, p, yaw, bank, pitch = 0) => { const g = new THREE.Group(); g.add(m); const b = new THREE.Box3().setFromObject(m), s = b.getSize(V(0, 0, 0)); m.position.sub(b.getCenter(V(0, 0, 0))); g.scale.setScalar(size / Math.max(s.x, s.z)); g.rotation.set(bank, yaw, pitch, 'YZX'); g.position.copy(p); g.traverse((x) => { if (x.isMesh) x.castShadow = true; }); scene.add(g); return g; };
const tac = (sky, fog, sun, hemi, fn, tint) => () => { const scene = A.base(sky, fog, 90, 1300, sun, V(-14, 24, 24), hemi), cam = A.camera(V(0, 4, 30), V(0, 4 - 30 * GOLD(26), 0), 26); A.ground(scene, { base: '#a58b58', dark: '#6f5a34', rough: 0, size: WIDE }); A.ridge(scene, -120, 12, sky[1][1], 200); fn(scene); return { scene, cam, grade: { tint, tintA: 0.14, bloom: 0.25, vig: 0.3, lift: 'brightness(1.12) contrast(1.1) saturate(1.12)' } }; };
const block = (scene, x, z, s) => { for (let i = 0; i < 4; i++) A.box(scene, s * R(0.7, 1.2), s * R(0.7, 1.7), s, i % 2 ? '#c8a878' : '#a88860', x + (i - 1.5) * s * 1.1, 0, z + R(-1, 1)); };
SCENES.strike = tac(DAY, '#d8c8a0', '#fff0d0', ['#ffffff', '#8a7450', 1.9], (s) => {
  block(s, 2, -14, 3); const p = V(-1, 6.1, 6); ship(s, fineJet('#5d7f9e'), 9.6, p, -0.5, 0.45, -0.32);
  for (const [x, y, z] of [[1.6, 3.4, 7], [3.2, 2.4, 6], [2.6, 4.2, 3]]) A.trail(s, p.clone().add(V(0.6, -0.4, 0.6)), V(x, y, z), { n: 18, r: 0.16, head: '#ffb84a' });
  A.boom(s, V(3.6, 0.6, -2), 1.5); A.boom(s, V(-1.4, 0.5, -6), 1.2); A.boom(s, V(6, 0.6, -9), 1.6);
}, '#ffd9a0');
SCENES.gunship = tac(NIGHT, '#1a2238', '#b8ccff', ['#a8bcf0', '#3a3444', 2.2], (s) => {
  block(s, 1, -14, 3); const p = V(-0.8, 6.7, 4); ship(s, buildPlane('#8d98a6'), 12, p, 0.35, 0.35); const m = p.clone().add(V(0.2, -0.9, 1.4));
  A.sprite(s, A.glowTex, m, 3, '#ffcf80', 1); for (let k = 0; k < 3; k++) for (let i = 0; i < 9; i++) { const e = V(1.6 + k * 1.3, 0.4, -1 - k), t = (i + k * 0.3) / 9; A.tracer(s, m.clone().lerp(e, t), m.clone().lerp(e, Math.min(1, t + 0.07)), i % 3 ? '#ffc070' : '#ff7a44', 0.05); }
  for (let k = 0; k < 3; k++) A.boom(s, V(1.6 + k * 1.3, 0.4, -1 - k), 0.75 + k * 0.15);
}, '#6a8aff');
SCENES.nuke = tac(DUSK2, '#c06838', '#ffcf90', ['#ffd8b0', '#5a3828', 1.6], (s) => {
  const z = -20, K = 0.66 /* the whole cloud fits under the upper edge, the horizon being on the golden section */, P = (x, y, r, c, o = 0.9) => A.sprite(s, A.puffTex, V(x * K, y * K, z + R(-1, 1)), r * K, c, o, false); A.sprite(s, A.glowTex, V(0, 8 * K, z - 3), 34 * K, '#ff8a30', 0.8);
  for (let i = 0; i < 16; i++) P(R(-0.5, 0.5), 0.5 + i * 0.72, 4.4 - Math.sin(i / 15 * 3.1) * 1.3, i < 5 ? '#ffb050' : '#9a5230'); for (let i = 0; i < 22; i++) P(R(-9, 9), R(0, 1.2), R(3, 5), i % 2 ? '#c87a48' : '#8a4c30', 0.8);
  for (let i = 0; i < 34; i++) { const a = i / 34 * 6.28; P(Math.cos(a) * 4.8, 13 + Math.sin(a) * 1.9, R(4.4, 6), Math.sin(a) < -0.2 ? '#ffa648' : '#a05430'); } for (let i = 0; i < 12; i++) P(R(-3.4, 3.4), R(13.4, 16.2), R(4, 5.6), '#7a3c28'); A.sprite(s, A.glowTex, V(0, 11.2 * K, z + 2), 9 * K, '#ffe0a0', 0.8); A.sprite(s, A.glowTex, V(0, 1.5 * K, z + 2), 14 * K, '#ffd080', 0.9);
  for (const x of [-7, -4.6, 4.4, 7]) A.box(s, 1.8, R(1.4, 2.8), 1.8, '#2c1a14', x, 0, z + 9);
}, '#ff9a50');
SCENES.emp = tac(NIGHT, '#101a34', '#9ab8ff', ['#90b0ff', '#28304a', 2.2], (s) => {
  A.current.own = '#4c6a9a'; const t = A.place(s, 'kol', { s: 10, ang: 0.6 }); fitTo(t, 9); t.group.position.set(0, 0, 4); const c = V(0, 0, 3);
  for (const [r, o] of [[6.4, 0.16], [4.8, 0.07]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 20, 0, 6.29, 0, 1.571), A.bas('#7fd0ff', o, true)); m.position.copy(c); m.material.side = THREE.DoubleSide; s.add(m); }
  const bolt = (a, b, n = 8, j = 0.45, th = 0.05) => { let p = a; for (let i = 1; i <= n; i++) { const q = a.clone().lerp(b, i / n); if (i < n) q.add(V(R(-j, j), R(-j, j), R(-j, j))); A.tracer(s, p, q, '#c8f0ff', th); p = q; } };
  const topP = V(0, 11, 3); A.sprite(s, A.glowTex, topP, 4, '#9fe0ff', 0.7); for (const [x, z] of [[-4, 6], [-1.5, 5], [1, 5], [4.4, 6]]) bolt(topP, V(x, R(0.4, 2.4), z), 9, 0.6, 0.03); for (let i = 0; i < 8; i++) { const x = R(-4, 4); bolt(V(x, R(0.5, 3), 7), V(x + R(-2, 2), R(0.2, 3.4), 7.4), 5, 0.3, 0.014); }
  A.sprite(s, A.glowTex, V(0, 1.6, 6), 6, '#8fd8ff', 0.2);
}, '#6aa8ff');
window.CARD_KEYS = Object.keys(SCENES);

/* ---------- the strategies (Bene 26.12.2026): <mode>-<faction>, upright, for the unit window (cards.mjs with STRAT=1). 0 neutral: a squad fights its way through the streets,
   1 town control: a line stands in front of the houses, 2 attack: a charge with a tank, 3 man defences: soldiers fire from behind sandbags, 4 hold: a squad stands still behind a white line, weapons ready, nobody fires, 5 take the centre: a squad around a monument on a paved square, 6 defensive stance: a line of kneeling soldiers takes aim, 7 retreat: a squad runs towards the viewer, explosions behind it. ---------- */
if (window.__strat) {
  const SOL = { aegis: ['ak', 'ak', 'gl'], cartel: ['uzi0', 'sic', 'uzi1'], krasny: ['eli', 'rek0', 'eli'], freedom: ['gue', 'gue', 'rsn'] }, TANK = { aegis: 'kol', cartel: 'shm', krasny: 'zar', freedom: 'plz' };
  const house = (s, x, z, w, hh, col, trim) => { A.box(s, w, hh, w * 0.8, col, x, -0.4, z); A.box(s, w * 1.06, hh * 0.05, w * 0.86, trim, x, hh - 0.4, z); for (const fx of [-0.28, 0.02, 0.3]) for (const fy of [0.2, 0.62]) A.box(s, w * 0.13, hh * 0.2, 0.1, '#4c6a78', x + fx * w, hh * fy, z + w * 0.4); };
  const strat = (mode, f) => () => {
    const F = FAC[f]; A.current.own = F.own;
    const s = A.base(F.sky, F.fog, 90, 1300, F.sun, V(-14, 24, 24), ['#ffffff', '#6a5a48', 1.7]), floor = F.villa ? -0.4 : 0; A.ground(s, { base: F.g[0], dark: F.g[1], rough: 0, size: WIDE }).position.y = floor;
    const at = (w, x, z, a, o = {}) => { const m = man3(s, w, V(0, 0, 0), a, o.mv || 0, o.tg ?? 1, o.tac); m.group.position.set(x * h, 0, z * h); m.group.updateMatrixWorld(true); return m; };
    const probe = man3(s, SOL[f][0], V(0, 0, 0), 0, 0, 1), bx = []; verts(probe, (v) => bx.push(v.clone())); const ys = sample(bx).map((v) => v.y), h = Math.max(...ys) - Math.min(...ys); s.remove(probe.group);
    const D = h * [4.7, 5.2, 5.6, 4.5, 4.4, 6.4, 3.9, 5.0][mode], cy = h * [1.0, 1.05, 1.15, 1.0, 0.95, 1.4, 0.72, 1.0][mode], cam = A.camera(V(0, cy, D), V(0, cy - D * GOLD(26), 0), 26), u = h * 0.12;
    const shoot = (m, a, big = 1, n = 3) => { const d = V(Math.cos(a), 0, Math.sin(a)), c = m.group.position; let p = null, q = -1e9; verts(m, (v) => { if (v.y > h * 0.45) { const k = v.clone().sub(c).dot(d); if (k > q) { q = k; p = v.clone(); } } }); A.flash(s, p, d, u * 1.3 * big); for (let i = 0; i < n; i++) { const t = p.clone().addScaledVector(d, u * (2 + i * 3.4)); A.tracer(s, t, t.clone().addScaledVector(d, u * 3), '#fff1a8', u * 0.07); } };
    A.sprite(s, A.glowTex, V(-D * 0.5, h * 2.4, -D * 1.2), D * 1.5, F.sun, F.villa ? 0.25 : 0.5);
    const town = (z, gap) => { if (F.villa) { const P = ['#ffd3dc', '#fff0d8', '#bfe8e0', '#ffe0c4']; [[-gap, z, 2.1, 2.3], [gap, z - 0.5, 2.2, 1.9], [-gap * 1.05, z - 3, 2.3, 2.8], [gap * 1.1, z - 3.6, 2.3, 2.6]].forEach(([x, zz, w, hh], i) => house(s, x * h, zz * h, w * h, hh * h, P[i], i % 2 ? '#ff9fb4' : '#ffffff')); }
      else { const P = [F.g[0], '#c8a878', '#b89468', '#d2b48a']; const { wrap } = A.desertCity(s, { at: 1500 }); wrap.position.z += z * h; } };
    if (F.villa) shore(s, V(0, 0, 0), D * 1.6, 0.4); else A.ridge(s, -140, 22, F.sky[1][1], 220);
    const [w0, w1, w2] = SOL[f];
    if (mode === 0) { town(-3.2, 1.75); shoot(at(w0, -0.2, 0, 0.75), 0.75); shoot(at(w1, 0.34, -1.3, 0.5, { mv: 60 }), 0.5, 0.8, 2); at(w2, -0.62, -1.9, 0.9, { mv: 90 }); A.smoke(s, V(h * 1.2, 0, -h * 7), { n: 14, r: h * 0.6, h: h * 4, op: 0.5, drift: h * 0.1 }); if (!F.villa) A.boom(s, V(h * 0.9, h * 0.3, -h * 6), h * 0.35); }
    if (mode === 1) { town(-2.4, 1.35); shoot(at(w0, 0.02, 0.1, 1.05), 1.05); at(w1, -0.62, -0.55, 1.35); at(w2, 0.62, -0.6, 0.7); const pole = A.box(s, h * 0.03, h * 2.1, h * 0.03, '#5a5a5a', -h * 0.3, 0, -h * 1.5), fl = new THREE.Mesh(new THREE.PlaneGeometry(h * 0.75, h * 0.42, 12, 1), new THREE.MeshLambertMaterial({ color: F.own, side: THREE.DoubleSide })); const q = fl.geometry.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, Math.sin(q.getX(i) / h * 9) * h * 0.05); fl.geometry.computeVertexNormals(); fl.position.set(pole.position.x + h * 0.39, h * 1.86, -h * 1.5); fl.castShadow = true; s.add(fl); }
    if (mode === 2) { const t = A.place(s, TANK[f], { s: 10, ang: 1.05, mv: 110, ex: { tg: 1 } }); t.group.position.set(h * 0.25, 0, -h * 2.6); t.group.updateMatrixWorld(true); shoot(t, 1.05, 3.2, 0);
      shoot(at(w0, -0.18, 0.15, 0.95, { mv: 175 }), 0.95); at(w1, 0.5, -0.5, 1.0, { mv: 175 }); at(w2, -0.72, -0.95, 0.9, { mv: 175 }); for (let i = 0; i < 9; i++) A.sprite(s, A.puffTex, V(R(-1.1, 1.1) * h, h * R(0.05, 0.3), -h * R(0.6, 3)), h * R(0.7, 1.3), F.g[0], 0.4, false); A.boom(s, V(-h * 1.15, h * 0.2, -h * 4.4), h * 0.42); A.boom(s, V(h * 1.5, h * 0.2, -h * 5.5), h * 0.4); }
    if (mode === 3) { const b = A.place(s, 'bag', { s: 10, ang: Math.PI / 2 }); b.group.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(b.group), c = bb.getCenter(V(0, 0, 0)), bh = bb.max.y - bb.min.y; b.group.position.x -= c.x; b.group.position.z -= c.z; b.group.position.z += h * 0.35; b.group.updateMatrixWorld(true); window.__bag = [bh / h, (bb.max.x - bb.min.x) / h, (bb.max.z - bb.min.z) / h];
      shoot(at(w0, -0.24, -0.15, 1.05), 1.05); shoot(at(w1, 0.36, -0.3, 0.85), 0.85, 0.8, 2); at(w2, -0.7, -1.6, 0.8, { mv: 90 }); A.smoke(s, V(-h * 1.1, 0, -h * 6), { n: 14, r: h * 0.6, h: h * 4, op: 0.5, drift: h * 0.1 }); if (!F.villa) A.boom(s, V(h * 1.0, h * 0.2, -h * 5), h * 0.35); }
    if (mode === 4) { town(-3.4, 1.8); at(w0, 0.02, 0.1, 1.2); at(w1, 0.46, -1.1, 1.0); at(w2, -0.44, -0.95, 1.45); for (let i = -5; i <= 5; i++) A.box(s, h * 0.34, h * 0.012, h * 0.12, i % 2 ? '#f4f1e6' : '#c8402c', i * h * 0.36, 0.01, h * 0.62); }
    if (mode === 6) { town(-3.6, 1.9); shoot(at(w0, -0.1, 0.25, 0.8, { tac: 6 }), 0.8, 0.9, 2); at(w1, 0.52, -0.7, 0.75, { tac: 6 }); at(w2, -0.75, -0.95, 0.9, { tac: 6 }); }
    if (mode === 7) { town(-4.6, 2.1); at(w0, -0.1, 0.3, 1.35, { mv: 175, tg: 0 }); at(w1, 0.6, -0.6, 1.5, { mv: 175, tg: 0 }); at(w2, -0.72, -1.0, 1.25, { mv: 175, tg: 0 }); for (let i = 0; i < 8; i++) A.sprite(s, A.puffTex, V(R(-1.1, 1.1) * h, h * R(0.05, 0.3), -h * R(0.8, 3)), h * R(0.7, 1.2), F.g[0], 0.4, false); if (!F.villa) { A.boom(s, V(-h * 0.9, h * 0.2, -h * 4.2), h * 0.45); A.boom(s, V(h * 1.2, h * 0.2, -h * 5), h * 0.4); } }
    if (mode === 5) { town(-5.2, 2.4); const z = -h * 2.3, st = (r, y, hh, col) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.03, hh, 40), new THREE.MeshLambertMaterial({ color: col })); c.position.set(0, floor + y + hh / 2, z); c.castShadow = c.receiveShadow = true; s.add(c); };
      for (let i = -4; i <= 4; i++) for (let j = -5; j <= 1; j++) A.box(s, h * 0.68, h * 0.02, h * 0.68, (i + j) % 2 ? '#b9ab94' : '#a4967f', i * h * 0.7, floor + h * 0.005, z + (j + 1.6) * h * 0.7);
      st(h * 1.25, 0, h * 0.14, '#d8cbb2'); st(h * 0.95, h * 0.14, h * 0.14, '#cbbda2'); A.box(s, h * 0.62, h * 0.7, h * 0.62, '#d8cbb2', 0, floor + h * 0.28, z); const ob = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.13, h * 0.3, h * 2.0, 4, 1), new THREE.MeshLambertMaterial({ color: '#e4d8c0' })); ob.rotation.y = Math.PI / 4; ob.position.set(0, floor + h * 1.98, z); ob.castShadow = true; s.add(ob);
      const pole = A.box(s, h * 0.035, h * 2.9, h * 0.035, '#5a5a5a', h * 0.34, floor, z + h * 0.75), fl = new THREE.Mesh(new THREE.PlaneGeometry(h * 0.7, h * 0.42, 12, 1), new THREE.MeshLambertMaterial({ color: F.own, side: THREE.DoubleSide })), q = fl.geometry.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, Math.sin(q.getX(i) / h * 8) * h * 0.06); fl.geometry.computeVertexNormals(); fl.position.set(h * 0.71, floor + h * 2.62, z + h * 0.75); fl.castShadow = true; s.add(fl);
      shoot(at(w0, 0.2, 0.3, 0.8), 0.8); at(w1, -0.42, -0.35, 1.7); at(w2, 0.62, -0.95, 1.1); }
    return { scene: s, cam, grade: F.villa ? PASTEL : { tint: F.tint, tintA: 0.12, bloom: 0.2, vig: 0.3, lift: 'brightness(1.12) contrast(1.1) saturate(1.1)' } };
  };
  window.CARD_KEYS = []; for (const f of FACS) for (const m of [0, 1, 2, 3, 4, 5, 6, 7]) { SCENES[m + '-' + f] = strat(m, f); window.CARD_KEYS.push(m + '-' + f); }
}
