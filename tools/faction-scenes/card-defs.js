// card-defs.js - one action scene per unit card of the unit bar (Bene 22.12.2026): the unit fills the picture, its weapon in action. Rendered by cards.mjs, dev only.
// A new unit needs a line in U: a = heading (0 = to the right, + = towards the camera), do = what it does, from = the lowest part shown (0 = whole body, 0.35 = from the thigh up),
// up = the muzzle is searched above this part of the height (roof guns), m = the muzzle by hand [forward, up, side].
const A = window.__api, { THREE, V, R } = A;
const FAC = { // sky, ground, light: the moods of the faction scenes
  aegis: { own: '#4c7d4a', sky: [[0, '#1c6a74'], [0.5, '#6fc0b0'], [0.72, '#f0d7a0'], [1, '#8a8a6c']], fog: '#cfd8b8', sun: '#fff1d0', g: ['#a9a27c', '#7e7a58'], tint: '#7fffe0' },
  cartel: { own: '#3c3c48', sky: [[0, '#4a1a52'], [0.4, '#c0443c'], [0.65, '#f58a3a'], [0.8, '#ffc060'], [1, '#2a1a12']], fog: '#c46a3a', sun: '#ffd8a8', g: ['#a07a4e', '#5e4228'], tint: '#ffb070' },
  krasny: { own: '#e2ae1c', sky: [[0, '#3b130c'], [0.45, '#9a3414'], [0.7, '#e8741e'], [0.85, '#f6a640'], [1, '#2a1a12']], fog: '#a4502a', sun: '#ffd0a0', g: ['#6a5040', '#2d211a'], tint: '#ff9a50' },
  freedom: { own: '#c0392b', sky: [[0, '#26445e'], [0.45, '#7f9a94'], [0.7, '#f1c878'], [0.85, '#f7dca0'], [1, '#6a5a3a']], fog: '#d8bc8a', sun: '#ffe6b8', g: ['#a58b58', '#6f5a34'], tint: '#ffe08a' },
  aurora: { own: '#3558b0', sky: [[0, '#101c3a'], [0.5, '#3f6a9a'], [0.8, '#a8cbe0'], [1, '#4a5a6a']], fog: '#8fb0c8', sun: '#e8f2ff', g: ['#8a8f8c', '#5c6260'], tint: '#a0d0ff' },
};
const man = (o = {}) => ({ from: 0.42, a: 0.55, do: 'burst', ...o }), car = (o = {}) => ({ a: 0.55, do: 'burst', dust: 1, mv: 100, ...o }), tank = (o = {}) => ({ a: 0.8, do: 'cannon', dust: 1, ...o }), heli = (o = {}) => ({ a: 0.55, do: 'burst', air: 1, mv: 60, ...o });
const U = {
  worker: { f: 'aegis', a: 0.7, do: 'none', from: 0 },
  uzi: man({ f: 'cartel' }), smu: man({ f: 'cartel', do: 'shot', mv: 130, from: 0 }), erp: man({ f: 'cartel', do: 'money' }), sic: man({ f: 'cartel' }), bos: man({ f: 'cartel', do: 'shot' }),
  nar: car({ f: 'cartel', up: 0.8, a: 0.4 }), bik: car({ f: 'cartel', do: 'none', a: 0.35, mv: 200 }), apc: car({ f: 'cartel', up: 0.8 }), shm: tank({ f: 'cartel' }), hal: heli({ f: 'cartel' }),
  ak: man({ f: 'aegis' }), gl: man({ f: 'aegis', do: 'lob' }), snp: man({ f: 'aegis', do: 'snipe', a: 0.35 }), jav: man({ f: 'aegis', do: 'rocket', rise: 1 }), hmr: car({ f: 'aegis', up: 0.75 }), med: car({ f: 'aegis', do: 'heal' }),
  mini: tank({ f: 'aegis', do: 'burst' }), kol: tank({ f: 'aegis' }), dro: heli({ f: 'aegis' }), mas: tank({ f: 'aegis', a: 0.65 }), bmb: { f: 'aegis', a: 0.75, do: 'bombs', air: 1, mv: 100 },
  flame: man({ f: 'krasny', do: 'flame', a: 0.4 }), rpg: man({ f: 'krasny', do: 'rocket' }), snk: man({ f: 'krasny', do: 'snipe', a: 0.35 }), eli: man({ f: 'krasny' }), rek: man({ f: 'krasny', w: 'rek0', two: 'rek1' }),
  tgr: car({ f: 'krasny', up: 0.75 }), btr: car({ f: 'krasny', up: 0.7 }), zar: tank({ f: 'krasny' }), bab: { f: 'krasny', a: 0.6, do: 'salvo', dust: 1 }, vos: heli({ f: 'krasny' }), lob: tank({ f: 'krasny', do: 'flame', big: 1, a: 0.7 }), vol: { f: 'krasny', a: 0.45, do: 'launch', dust: 1, ex: { er: 1 } },
  gue: man({ f: 'freedom' }), rsn: man({ f: 'freedom', do: 'snipe', a: 0.35 }), grb: man({ f: 'freedom', do: 'dirt', from: 0 }), mol: man({ f: 'freedom', do: 'bottle', from: 0.2 }), rkt: man({ f: 'freedom', do: 'rocket' }), gur: man({ f: 'freedom', a: 0.55, from: 0.02, up: 0.76, dust: 1 }),
  tec: car({ f: 'freedom', up: 0.7 }), pkr: car({ f: 'freedom', up: 0.7 }), plz: tank({ f: 'freedom' }), dhe: heli({ f: 'freedom' }),
  rad: car({ f: 'aurora', do: 'radar' }),
};
window.CARD_KEYS = Object.keys(U);
const verts = (o, fn) => { const v = V(0, 0, 0); o.group.updateMatrixWorld(true); o.group.traverseVisible((m) => { if (!m.isMesh || m.isSkinnedMesh /* drawn, but its parts (layer 31) are what can be measured */ || m.material?.transparent || !m.geometry?.attributes?.position) return; const p = m.geometry.attributes.position, ix = m.geometry.index, dr = m.geometry.drawRange, n = ix ? ix.count : p.count; for (let j = dr.start, i; j < Math.min(n, dr.start + dr.count); j++) (i = ix ? ix.getX(j) : j), fn(v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld)); }); };
const jet = (scene, a, dir, L, k) => { for (let i = 0; i < 16; i++) { const t = i / 15, p = a.clone().addScaledVector(dir, t * L), r = (0.12 + t * 0.75) * k; A.sprite(scene, A.puffTex, p.clone().add(V(R(-r, r) * 0.25, R(-r, r) * 0.25, 0)), r * 2.6, t < 0.35 ? '#fff0b0' : t < 0.7 ? '#ffa030' : '#ff5a14', 0.95); } A.sprite(scene, A.glowTex, a.clone().addScaledVector(dir, L * 0.6), L * 1.5, '#ff6a14', 0.6); };

for (const [key, c] of Object.entries(U)) SCENES[key] = () => {
  const F = FAC[c.f], W = A.W, H = A.H; A.current.own = F.own;
  const scene = A.base(F.sky, F.fog, 60, 260, F.sun, V(14, 24, 24), ['#ffffff', '#6a5a48', 1.7]);
  A.ground(scene, { base: F.g[0], dark: F.g[1], rough: 0 });
  const sol = c.from !== undefined && key !== 'worker', y = c.air ? 30 : 0, ex = { tg: 1, ...c.ex };
  let o;
  if (key === 'worker') { const g = window.__worker(); g.scale.multiplyScalar(10); g.rotation.y = -c.a; scene.add(g); g.traverse((m) => { if (m.isMesh) m.castShadow = true; }); o = { group: g }; }
  else o = A.place(scene, sol ? 'sol' : key, { s: 10, y, ang: c.a, w: sol ? c.w || key : '', mv: c.mv || 0, ex });
  const fwd = V(Math.cos(c.a), 0, Math.sin(c.a)), all = []; verts(o, (v) => all.push(v.clone()));
  const lo = Math.min(...sample(all).map((v) => v.y)), hi = Math.max(...sample(all).map((v) => v.y)), h = hi - lo, base = o.group.position;
  if (c.two) { const m = A.place(scene, 'sol', { s: 10, ang: c.a, w: c.two, ex }); m.group.position.addScaledVector(V(-fwd.z, 0, fwd.x), -h * 0.42).addScaledVector(fwd, -h * 0.28); m.group.updateMatrixWorld(true); verts(m, (v) => all.push(v.clone())); }
  // the muzzle: the foremost point of the unit (above `up` of its height)
  let mz = all[0], best = -1e9; const own = c.two ? all.filter((v) => v.distanceTo(base) < h * 1.6) : all;
  for (const v of own) if (v.y > lo + h * (c.up ?? (sol ? 0.45 : 0))) { const q = v.clone().sub(base).dot(fwd); if (q > best) { best = q; mz = v; } }
  mz = mz.clone();
  // frame: the camera closes in until the unit fills the picture
  const cut = all.filter((v) => v.y >= lo + h * (c.from || 0)), cam = new THREE.PerspectiveCamera(26, W / H, 0.1, 900), mid = new THREE.Box3().setFromPoints(cut).getCenter(V(0, 0, 0)), dir = V(0, c.air ? -0.10 : sol ? 0.03 : 0.2, 1).normalize();
  const room = c.do === 'none' || c.do === 'heal' || c.do === 'radar' ? [0.05, 0.95] : c.do === 'flame' ? [0.02, 0.68] : c.do === 'cannon' ? [0.03, 0.93] : sol ? [0.03, 0.8] : [0.04, 0.9], top = { launch: 0.1, salvo: 0.3, bottle: 0.2, bombs: 0.08, heal: 0.24, radar: 0.16 }[c.do] ?? (sol ? 0.12 : 0.1), bot = sol && c.from ? 1.02 : 0.80; let D = h * 3;
  for (let i = 0; i < 40; i++) {
    cam.position.copy(mid).addScaledVector(dir, D); cam.lookAt(mid); cam.updateMatrixWorld(true); cam.updateProjectionMatrix();
    const b = [9, 9, -9, -9]; for (const p of cut) { const q = p.clone().project(cam), x = (q.x + 1) / 2, yy = (1 - q.y) / 2; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], yy); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], yy); }
    const s = Math.max((b[2] - b[0]) / (room[1] - room[0]), (b[3] - b[1]) / (bot - top)), vh = 2 * Math.tan(13 * Math.PI / 180) * D, vw = vh * W / H;
    mid.x += ((b[0] + b[2]) / 2 - (room[0] + room[1]) / 2) * vw * 0.8; mid.y -= ((b[1] + b[3]) / 2 - (sol && c.from ? top + (b[3] - b[1]) / 2 : (top + bot) / 2)) * vh * 0.8; D *= 1 + (s - 1) * 0.7;
  }
  const u = D * 0.03, far = (x, yy, z) => mid.clone().add(V(x * D * 0.5, 0, 0)).setY(yy).add(V(0, 0, -z)); // u: a length that looks the same on every card
  A.sprite(scene, A.glowTex, V(mid.x - D * 0.6, mid.y + D * 0.35, -D * 1.2), D * 1.7, F.sun, 0.55);
  if (!c.air) { A.ridge(scene, -120, 10 + D * 0.12, F.sky[1][1], 200); A.smoke(scene, V(mid.x - D * 0.42, 0, mid.z - D * 1.1), { n: 12, r: u * 2.4, h: D * 0.7, op: 0.5, drift: u * 0.5 }); A.boom(scene, V(mid.x + D * 0.38, u, mid.z - D * 1.2), u * 1.3); }
  if (c.dust && !c.air) for (let i = 0; i < 7; i++) A.sprite(scene, A.puffTex, base.clone().addScaledVector(fwd, -best * (0.6 + i * 0.16)).add(V(0, u * (0.6 + i * 0.12), -u)), u * (2.2 + i * 0.6), F.g[0], 0.4, false);
  const flash = (p, d, s) => { A.flash(scene, p, d, s); }, trace = (n, sp = 0.12) => { for (let i = 0; i < n; i++) { const d = fwd.clone().add(V(0, R(-sp, sp) * 0.5, R(-sp, sp))).normalize(), a = mz.clone().addScaledVector(d, u * (2 + i * 3)); A.tracer(scene, a, a.clone().addScaledVector(d, u * 3.5), '#fff1a8', u * 0.06); } };
  const up = V(0, 1, 0);
  switch (c.do) {
    case 'burst': flash(mz, fwd, u * 1.5); trace(3); break;
    case 'shot': flash(mz, fwd, u * 1.3); trace(1, 0); break;
    case 'snipe': flash(mz, fwd, u * 1.5); A.tracer(scene, mz.clone().addScaledVector(fwd, u), mz.clone().addScaledVector(fwd, u * 14), '#ffffff', u * 0.07); break;
    case 'money': flash(mz, fwd, u * 1.2); for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(u * 1.5, u * 0.7), new THREE.MeshBasicMaterial({ color: i % 2 ? '#6ec47a' : '#a6e0a0', side: THREE.DoubleSide })); m.position.copy(mid).add(V(R(-0.24, 0.24) * D, R(-0.16, 0.2) * D, R(-2, -0.5) * u)); m.rotation.set(R(-0.8, 0.8), R(-0.8, 0.8), R(0, 3)); scene.add(m); } break;
    case 'cannon': flash(mz, fwd, u * 2.2); A.sprite(scene, A.glowTex, mz, u * 7, '#ff9a3a', 0.55); for (let i = 0; i < 9; i++) A.sprite(scene, A.puffTex, mz.clone().addScaledVector(fwd, u * (0.8 + i * 0.35)).add(V(0, R(-0.6, 1) * u, R(-1, 1) * u)), u * R(1.4, 2.6), i % 2 ? '#d8c4a4' : '#ffb060', 0.5, false); break;
    case 'flame': jet(scene, mz, fwd.clone().add(V(0, c.big ? -0.06 : 0.02, 0)).normalize(), u * (c.big ? 13 : 12), u * 1.9); break;
    case 'lob': flash(mz, fwd.clone().add(V(0, 0.3, 0)), u * 1.7); A.trail(scene, mz.clone(), mz.clone().addScaledVector(fwd, u * 5).add(V(0, u * 1.6, 0)), { n: 14, r: u * 0.3, head: '#ffcf70' }); break;
    case 'rocket': { const e = mz.clone().addScaledVector(fwd, u * 4.4).add(V(0, u * (c.rise ? 2.2 : 0.5), 0)); A.trail(scene, mz.clone(), e, { n: 22, r: u * 0.55, head: '#ffb84a' }); A.sprite(scene, A.glowTex, mz, u * 6, '#ff9a3a', 0.7); for (let i = 0; i < 7; i++) A.sprite(scene, A.puffTex, base.clone().setY(mz.y).addScaledVector(fwd, -best * (0.7 + i * 0.22)).add(V(0, 0, -u)), u * (1.6 + i * 0.4), '#e6dcc8', 0.55, false); break; }
    case 'salvo': for (let i = 0; i < 4; i++) { const a = V(mid.x, lo + h * 0.85, mid.z).addScaledVector(fwd, u * (i * 1.4 - 1)), d = fwd.clone().add(V(0, 0.75, 0)).normalize(), e = a.clone().addScaledVector(d, u * (3 + i * 3)).add(V(0, 0, (i % 2 ? 1 : -1) * u)); A.trail(scene, a, e, { n: 24, r: u * 0.45, head: '#ffb84a' }); } break;
    case 'launch': A.sprite(scene, A.glowTex, V(base.x, u * 1.5, base.z).addScaledVector(fwd, -best * 0.8), u * 12, '#ff8a2a', 0.9); for (let i = 0; i < 14; i++) A.sprite(scene, A.puffTex, V(base.x + R(-1, 1) * best * 0.6, u * R(0.4, 2), base.z).addScaledVector(fwd, -best * R(0.4, 1.3)), u * R(2.5, 4.5), '#efe0c8', 0.5, false); break;
    case 'bombs': for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(u * 0.42, u * 1.2, 4, 10), A.lam('#2c3228')); m.position.copy(mid).add(V(-u * (i * 1.3 - 1), -u * (3 + i * 1.7), h)); m.rotation.z = Math.PI / 2 - 0.5 - i * 0.12; scene.add(m); } break;
    case 'heal': { const cr = (x, yy, s, op) => { for (const [w, hh] of [[1, 0.32], [0.32, 1]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w * s, hh * s), new THREE.MeshBasicMaterial({ color: '#58f08a', transparent: true, opacity: op })); m.position.copy(mid).add(V(x * D, yy * D, 0)); m.material.depthTest = false; m.renderOrder = 20; scene.add(m); } }; cr(-0.17, 0.15, u * 2.4, 0.95); cr(0.16, 0.17, u * 1.8, 0.85); cr(0.02, 0.2, u * 1.3, 0.7); break; }
    case 'radar': for (let i = 1; i < 5; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(u * 1.7 * i, u * 0.16, 6, 60, 1.6), A.bas('#7fe0ff', 0.8 - i * 0.13, true)); m.position.set(mid.x, lo + h * 0.85, mid.z); m.rotation.z = 0.8; m.material.depthTest = false; scene.add(m); } break;
    case 'bottle': { let hand = all[0]; for (const v of all) if (v.y > hand.y) hand = v; const p = window.__bottle?.(o) ?? hand.clone(); A.sprite(scene, A.glowTex, p, u * 5, '#ff8a2a', 0.95); A.sprite(scene, A.puffTex, p.clone().add(V(-u * 0.3, u * 0.7, 0)), u * 2, '#ffc050', 0.95); A.sprite(scene, A.puffTex, p.clone().add(V(-u * 0.6, u * 1.5, 0)), u * 1.5, '#ff6a14', 0.9); break; }
    case 'dirt': for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(u * R(0.1, 0.32), 0), A.lam(i % 2 ? '#6a4c2c' : '#8a6a40')); m.position.copy(base).addScaledVector(fwd, best * R(0.7, 1.5)).add(V(0, h * R(0.05, 0.75), R(-1, 1) * u)); scene.add(m); } break;
  }
  if (c.air) { A.sprite(scene, A.puffTex, mid.clone().add(V(-D * 0.3, -D * 0.12, -D)), D * 0.7, '#ffffff', 0.35, false); A.sprite(scene, A.puffTex, mid.clone().add(V(D * 0.45, D * 0.18, -D * 1.4)), D * 0.8, '#ffffff', 0.3, false); }
  scene.traverse((m) => { if (m.isSprite && m.material.blending === THREE.AdditiveBlending && m.position.distanceTo(mz) < u * 8) m.material.depthTest = false; }); // no hard edge where a glow meets the ground
  return { scene, cam, grade: { tint: F.tint, tintA: 0.12, bloom: 0.2, vig: 0.3, lift: 'brightness(1.12) contrast(1.1) saturate(1.1)' } };
};
function sample(a) { const n = Math.max(1, Math.floor(a.length / 20000)); return n === 1 && a.length < 60000 ? a : a.filter((_, i) => i % n === 0); }
