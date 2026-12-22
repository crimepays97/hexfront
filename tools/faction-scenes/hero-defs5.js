// hero-defs5.js - six more scenes behind the main menu (Bene 22.12.2026, V587), rendered in the high-quality mode of the game (hero.js draw). Dev only, rendered by show-new.mjs.
// freedom12 the rebels see the atom bomb over the town, aegis11 the bomber drops its load, krasny11 the Babushka fires its salvo, cartel13 the boss peeps out of his hideout,
// cartel14 Hoodlums pose with a Narco pickup, cartel15 Sicarios pose with a destroyed K2-Volga. The buttons of the menu cover the middle: what matters stands in the margins.
const A = window.__api, { THREE, V, R } = A, H = window.__hero;
const { put, soldier, at, fire, flag, light, sunI } = H, SC = window.SCENES, { arm, hand } = H;
const fac = (own) => { A.current.own = own; A.current.enemy = '#6f747c'; };
const SAND = { base: '#cbb184', dark: '#a68c60', rough: 0.35, size: 1600 }, IDLE = { ex: { tg: 0, rc: 0 } };
const GOLD = [[0, '#27406e'], [0.3, '#7a82a8'], [0.46, '#f0b284'], [0.55, '#ffd69a'], [0.6, '#fff0cc'], [1, '#9a8660']];
const { buildHq, parts, hqMatFor, M, mushroom, ring, wave } = window.__site;
/** A surface of the high-quality mode for scenery of my own: its geometry has to be in units of the game (inside a group scaled by 10), or the grain has the wrong size. */
const surf = (col, id, o = {}) => hqMatFor(new THREE.MeshLambertMaterial({ color: col, ...o }), M[id]);
const slab = (g, w, h, d, col, id, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), surf(col, id)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
const UP = [0.12, 1, 0.12], UPL = [0.12, 1, -0.12];
/** The materials of the atom bomb give linear light above 1 (the game tone-maps the whole picture afterwards): here they do it themselves. */
const toned = (o) => { o.mesh.material.fragmentShader = o.mesh.material.fragmentShader.replace(/\}\s*$/, '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'); return o; };

/* the bomb: from the mound of their base the rebels look over the wall to the town, behind it the mushroom cloud */
SC.freedom12 = () => { fac('#d8382f');
  const scene = A.base([[0, '#1a1420'], [0.25, '#4a2430'], [0.42, '#a84a2c'], [0.52, '#f09048'], [0.58, '#ffd088'], [1, '#3a2418']], '#c8743c', 60, 620, '#ffb060', V(80, 46, -130), ['#f0b494', '#5a3a28', 1.7]);
  sunI(scene, 3.4, '#ffb468'); A.ground(scene, { base: '#a08256', dark: '#6a5034', rough: 0.2, size: 1600 }); A.ridge(scene, -520, 34, '#7a3a26', 900);
  const { wrap } = A.desertCity(scene, { at: 2532 }); wrap.rotation.y = Math.PI / 2; wrap.position.set(0, 0, -190);
  const B = V(176, 0, -330), Rn = 54; for (const o of [toned(mushroom(Rn, 3.1)), toned(ring(Rn, 2.2))]) { o.set(4.6); o.mesh.position.add(B); scene.add(o.mesh); } { const w = toned(wave(Rn, 5.5)); w.set(Rn * 1.35, 0.9); w.mesh.position.copy(B); scene.add(w.mesh); }
  A.sprite(scene, A.glowTex, V(B.x, 40, B.z - 40), 330, '#ff7a28', 0.5); A.sprite(scene, A.glowTex, V(B.x, 8, B.z - 20), 190, '#ffc070', 0.6);
  const G = 0.068, K = 0.0115, w = new THREE.Group(), nop = new Proxy({}, { get: () => () => {} }), mats = new Map();
  buildHq('freedom', { P: parts(K), g: w, A: '#c23028', tm: 0, S: K, mat: (c) => mats.get(c) ?? mats.set(c, new THREE.MeshLambertMaterial(c === 'vc' ? { vertexColors: true } : { color: c })).get(c), fx: nop, machine: () => {} });
  w.scale.setScalar(G / K); w.rotation.y = Math.PI / 2; w.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); scene.add(w); A.prune(w, (top) => top > 8); A.BASES.push(w); // without the mast: it stood in front of the cloud
  const P = (x, y, z = 0) => V(y * G, z * G, -x * G); // the base's own frame (x to the enemy, y to the right) -> world
  const men = [[-48, 2, 85, 'gue', 1], [-62, 14, 89, 'rsn'], [-40, 24, 84, 'gue', 0, 1], [96, -84, 2, 'gue', 1], [102, -60, 2, 'gue'], [96, -30, 2, 'rkt'], [100, 40, 2, 'gue'], [98, 64, 2, 'mol', 0, 1], [100, 92, 2, 'gue', 1], [98, 120, 2, 'rsn'], [66, 70, 2, 'gue'], [60, -76, 2, 'gue'], [124, 6, 2, 'gue', 0, 1]];
  men.forEach(([x, y, z, wp, pt, sh], i) => { const p = P(x, y, z), m = soldier(scene, p.x, p.z, -1.57 + 0.42 + (i % 3 - 1) * 0.14, wp, { y: p.y, ...IDLE }); if (pt) arm(m, 1, [1, 0.3, 0.1]); if (sh) arm(m, 1, [0.55, 0.75, -0.2], [0.1, 0.5, 1]); }); // some point, some shade their eyes
  for (let i = 0; i < 60; i++) A.sprite(scene, A.glowTex, V(R(-24, 30), R(1, 18), R(-40, 6)), R(0.1, 0.35), '#ff9a40', 0.8);
  return { scene, cam: A.camera(P(-122, 62, 136), P(120, 68, 104), 50), grade: { tint: '#ff8a40', tintA: 0.22, bloom: 0.34 } }; };

/* the drop: the bomber over the desert town, bay open, a string of bombs below it, the first ones go off in the streets */
const bombShape = new THREE.LatheGeometry([[0, -0.5], [0.16, -0.47], [0.36, -0.38], [0.48, -0.2], [0.5, 0], [0.5, 0.14], [0.43, 0.3], [0.26, 0.43], [0.08, 0.5], [0, 0.5]].map(([r, y]) => new THREE.Vector2(r * 0.38, y)), 16);
const bomb = (scene, p, dir, s) => { const g = new THREE.Group(), st = new THREE.MeshStandardMaterial({ color: '#3a4034', roughness: 0.5, metalness: 0.3 }), b = new THREE.Mesh(bombShape, st); g.add(b); const band = new THREE.Mesh(new THREE.CylinderGeometry(0.193, 0.193, 0.07, 16), new THREE.MeshLambertMaterial({ color: '#d8b13a' })); band.position.y = 0.06; g.add(band); for (const a of [0, Math.PI / 2]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.24, 0.02), st); f.position.y = -0.42; f.rotation.y = a + 0.5; g.add(f); } g.scale.setScalar(s); g.position.copy(p); g.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize()); g.traverse((m) => { if (m.isMesh) m.castShadow = true; }); scene.add(g); };
SC.aegis11 = () => { fac('#3fa34d');
  const scene = A.base([[0, '#2f6cae'], [0.35, '#7fb0dc'], [0.5, '#d8e2e2'], [0.57, '#f6e6c4'], [1, '#b49a6c']], '#e2d2b0', 120, 760, '#fff0d0', V(-50, 80, 60), ['#e8f0ff', '#b9a37a', 1.1]);
  A.ground(scene, SAND); A.ridge(scene, -640, 60, '#b8a07c', 1100); A.ridge(scene, -560, 28, '#c4ac84', 1000, 90); A.desertCity(scene, { at: 2500 });
  const p = V(15, 51.5, 4), an = 2.75, s = 30, F = V(Math.cos(an), 0, Math.sin(an)), b = put(scene, 'bmb', { x: p.x, y: p.y, z: p.z, ang: an, mv: 100, s, ex: { rc: 1 } }), c = b.box.getCenter(V(0, 0, 0));
  for (let i = 0; i < 9; i++) { const t = 0.5 + i * 0.62, q = c.clone().addScaledVector(F, -t * 2.6).add(V(0, -3.4 - t * t * 2.1, 0)); bomb(scene, q, F.clone().multiplyScalar(2.6).add(V(0, -t * 4.2, 0)), 3.4); }
  for (const [x, z, r] of [[30, -46, 5], [44, -70, 6], [12, -84, 5], [52, -40, 4.4], [-56, -78, 5], [-30, -120, 6]]) { A.boom(scene, V(x, 3, z), r); light(scene, V(x, 9, z), '#ff8a30', 30, 60); }
  put(scene, 'bmb', { x: -56, y: 56, z: -60, ang: an, mv: 100, s: 30, ex: { rc: 1 } }); for (let i = 0; i < 6; i++) { const t = 0.6 + i * 0.7; bomb(scene, V(-56, 63, -60).addScaledVector(F, -t * 2.6).add(V(0, -t * t * 2.1, 0)), F.clone().multiplyScalar(2.6).add(V(0, -t * 4.2, 0)), 3.4); }
  return { scene, cam: A.camera(V(-6, 58, 46), V(-1, 52, -10), 50), grade: { tint: '#ffd9a0', tintA: 0.18, bloom: 0.22 } }; };

/* the salvo: the Babushka in the street, half its rails are empty, rockets everywhere */
SC.krasny11 = () => { fac('#e2ae1c');
  const scene = A.base([[0, '#1a1840'], [0.3, '#5a3a68'], [0.46, '#d0607a'], [0.55, '#ff9a5a'], [0.6, '#ffd488'], [1, '#6a5238']], '#b06a58', 60, 420, '#ffa870', V(40, 30, 50), ['#e0b0c0', '#4a3624', 1.1]);
  sunI(scene, 2.4, '#ffb080'); A.ground(scene, SAND); A.desertCity(scene, { at: 2300 });
  const an = -2.42, F = V(Math.cos(an), 0, Math.sin(an)), bb = put(scene, 'bab', { x: 5.6, z: 9.5, ang: an, s: 13, ex: { rc: 0.8, tg: 1, sal: { n: 7 } } }), c = bb.box.getCenter(V(0, 0, 0)), top = bb.box.max.y, sd = V(-F.z, 0, F.x);
  const O = c.clone().setY(top * 0.93).addScaledVector(F, 1.6), D = F.clone().add(V(0, 0.62, 0)).normalize();
  for (let i = 0; i < 7; i++) { const o = O.clone().addScaledVector(sd, (3 - i) * 0.3), l = 4 + i * 0 + (6 - i) * 11, d = D.clone().add(V((i % 3 - 1) * 0.07, (i % 2 ? 0.1 : -0.04) + i * 0.015, (i % 4 - 1.5) * 0.06)).normalize(), e = o.clone().addScaledVector(d, l); A.trail(scene, o, e, { n: Math.round(16 + l * 0.9), r: 0.42, op: 0.5, color: '#efe2d2', head: '#ffc060' }); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.5, 8), new THREE.MeshLambertMaterial({ color: '#4d5a3a' })); m.position.copy(e).addScaledVector(d, 0.9); m.quaternion.setFromUnitVectors(V(0, 1, 0), d); scene.add(m); }
  const back = O.clone().addScaledVector(F, -4.4).setY(top * 0.6); A.sprite(scene, A.glowTex, O, 9, '#ffa040', 0.8); A.sprite(scene, A.glowTex, back, 7, '#ff8a30', 0.8); light(scene, O.clone().add(V(0, 1.5, 0)), '#ffb060', 30, 30); light(scene, back, '#ff9040', 30, 26);
  for (let i = 0; i < 26; i++) A.sprite(scene, A.puffTex, back.clone().addScaledVector(F, -R(0, 7)).add(V(R(-2, 2), R(-2, 2.4), R(-2, 2))), R(2, 4.6), i % 4 ? '#c8a88c' : '#e89a5a', 0.34, false); A.smoke(scene, c.clone().setY(0.4), { n: 12, r: 1.8, h: 1.2, color: '#d8b890', op: 0.35, drift: 0 });
  for (const [x, z, a, w] of [[-7.4, 14, -1.9, 'eli'], [-9.2, 10.4, -1.7, 'rek0'], [-6.2, 6.0, -1.8, 'rek1']]) soldier(scene, x, z, a, w, IDLE);
  const b2 = put(scene, 'bab', { x: -3.4, z: -22, ang: -2.0, s: 13, ex: { rc: 0.8, sal: { n: 4 } } }); for (let i = 0; i < 4; i++) { const o = b2.box.getCenter(V(0, 0, 0)).setY(b2.box.max.y); A.trail(scene, o, o.clone().add(V(-20 - i * 14 + R(-3, 3), 24 + i * 12, -60)), { n: 34, r: 0.5, op: 0.45, color: '#efe2d2', head: '#ffc060' }); }
  flag(scene, -11.6, 6, 10, '#c8342c', 1.1); for (let i = 0; i < 40; i++) A.sprite(scene, A.glowTex, V(R(-12, 14), R(0.5, 12), R(-12, 14)), R(0.1, 0.3), '#ffb050', 0.9);
  return { scene, cam: A.camera(V(-1.4, 1.7, 25), V(0.2, 4.6, -4), 44), grade: { tint: '#ff8a50', tintA: 0.22, bloom: 0.36 } }; };

/* the hideout: a fortified house front, one window; the boss draws the curtain aside and looks down the street, far away a patrol with searchlights */
SC.cartel13 = () => { fac('#3b3b44');
  const scene = A.base([[0, '#0a1024'], [0.35, '#1c2a50'], [0.52, '#5a4a6a'], [0.6, '#c07a5a'], [1, '#1a1614']], '#3a3650', 40, 300, '#9ab0f0', V(-34, 42, 40), ['#a8a8c8', '#5a4636', 1.7]);
  sunI(scene, 1.9, '#d8d0e8'); A.ground(scene, SAND); const { wrap } = A.desertCity(scene, { at: 2500 }); wrap.position.x = -9;
  const g = new THREE.Group(); g.scale.setScalar(10); g.position.set(0.7, 0, 10.2); g.rotation.y = -0.62; scene.add(g); // local: x along the wall, y up, z out to the street; a man is about 0.32 high
  const WALL = '#c8a878', x0 = 0.34, x1 = 0.76, y0 = 0.17, y1 = 0.6, T = 0.09; // the opening
  slab(g, 0.62, 1.7, T, WALL, 'plasterOld', x0 - 0.31, 0.85, -T / 2); slab(g, 1.4, 1.7, T, WALL, 'plasterOld', x1 + 0.7, 0.85, -T / 2); slab(g, x1 - x0, y0, T, WALL, 'plasterOld', (x0 + x1) / 2, y0 / 2, -T / 2); slab(g, x1 - x0, 1.7 - y1, T, WALL, 'plasterOld', (x0 + x1) / 2, y1 + (1.7 - y1) / 2, -T / 2);
  slab(g, 2.0, 0.13, 0.03, '#8a6a48', 'sandstone', 0.72, 0.065, 0.012); slab(g, x1 - x0 + 0.1, 0.03, 0.13, '#a89070', 'sandstone', (x0 + x1) / 2, y0 - 0.012, 0.01); slab(g, x1 - x0 + 0.12, 0.05, 0.05, '#6a4a2e', 'woodOld', (x0 + x1) / 2, y1 + 0.022, 0.012);
  for (const s of [0, 1]) { const x = s ? x1 : x0; slab(g, 0.022, y1 - y0, 0.05, '#5a4028', 'woodOld', x, (y0 + y1) / 2, -0.02); const sh = new THREE.Group(); sh.position.set(x, (y0 + y1) / 2, 0.012); sh.rotation.y = s ? -0.5 : 0.35; g.add(sh); const ww = 0.2, d = s ? 1 : -1; slab(sh, ww, y1 - y0, 0.014, '#2f5a50', 'woodPaint', d * ww / 2, 0, 0); for (const yy of [-0.15, 0, 0.15]) slab(sh, ww, 0.022, 0.024, '#274a42', 'woodPaint', d * ww / 2, yy, 0); }
  for (const [x, y, r] of [[1.2, 0.42, 0.06], [0.5, 1.0, -0.04]]) { const m = slab(g, 0.42, 0.56, 0.016, '#8a7a66', 'rust', x, y, 0.014); m.rotation.z = r; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const n = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.03, 8), surf('#2e3438', 'steel')); n.rotation.x = Math.PI / 2; n.position.set(x + a * 0.18, y + b * 0.25, 0.022); g.add(n); } }
  for (let l = 0; l < 2; l++) for (let i = 0; i < 9 - l; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), surf(i % 2 ? '#a39373' : '#948465', 'canvas')); m.scale.set(1, 0.42, 0.62); m.position.set(0.0 + i * 0.138 + l * 0.07, 0.03 + l * 0.055, 0.12); m.rotation.y = R(-0.15, 0.15); m.castShadow = m.receiveShadow = true; g.add(m); }
  slab(g, 1.3, 1.1, 0.02, '#4a2f22', 'plaster', 0.6, 0.5, -0.62); slab(g, 1.3, 0.02, 0.6, '#3a2a1e', 'woodOld', 0.6, 0.02, -0.36); // the room behind
  wrap.updateMatrixWorld(true); { const q = V(0, 0, 0); wrap.traverse((o) => { if (o.isLOD && o.getWorldPosition(q).x > -2 && q.z > -22) o.visible = false; }); }
  g.updateMatrixWorld(true); const L = (x, y, z) => g.localToWorld(V(x, y, z));
  const cur = (xa, xb, col) => { const geo = new THREE.PlaneGeometry(xb - xa, y1 - y0 + 0.02, 40, 1), p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 150) * 0.011); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, surf(col, 'cloth', { side: THREE.DoubleSide })); m.position.set((xa + xb) / 2, (y0 + y1) / 2, -0.075); m.castShadow = m.receiveShadow = true; g.add(m); };
  cur(x1 - 0.15, x1 + 0.01, '#8a2a24'); cur(x0 - 0.005, x0 + 0.055, '#8a2a24');
  const bp = L(0.575, 0.145, -0.19), boss = soldier(scene, bp.x, bp.z, 1.57 + 0.62 + 0.55, 'bos', { y: bp.y, s: 13.5, ...IDLE }); arm(boss, 0, [0.4, -0.6, 0.5], [0.45, 0.9, -0.1]); arm(boss, 1, [0.45, 0.3, -0.9], [0.5, 0.55, -0.7]);
  light(scene, L(0.75, 0.62, -0.4), '#ffb060', 14, 9); light(scene, L(0.52, 0.5, 0.1), '#ffe0b8', 60, 7); A.sprite(scene, A.glowTex, L(0.8, 0.66, -0.55), 2.2, '#ffb060', 0.5);
  A.current.own = '#3fa34d'; for (const [x, z, a] of [[-9.4, -26, 1.45], [-13.6, -40, 1.5]]) { const h = put(scene, 'hmr', { x, z, ang: a, mv: 60, s: 13 }), n = h.box.getCenter(V(0, 0, 0)); for (const s of [-0.8, 0.8]) { const q = V(n.x + s, 1.5, h.box.max.z + 0.1); A.sprite(scene, A.glowTex, q, 4, '#fff0c8', 0.9); A.sprite(scene, A.glowTex, q, 1, '#ffffff', 1); } light(scene, V(n.x, 2, h.box.max.z + 4), '#fff0c8', 40, 34); }
  for (const [x, z] of [[-12.6, -16], [-6.4, -18], [-14.8, -24]]) soldier(scene, x, z, 1.5, 'ak', { ex: { tg: 1, rc: 0 }, mv: 40 });
  { const c = new THREE.Mesh(new THREE.ConeGeometry(9, 60, 24, 1, true), A.bas('#cfe0ff', 0.07, true)); c.position.set(-20, 34, -52); c.rotation.z = 0.35; c.material.side = THREE.DoubleSide; scene.add(c); put(scene, 'dro', { x: -30, y: 60, z: -56, ang: 0.9, mv: 100 }); }
  return { scene, cam: A.camera(V(-1.2, 3.5, 22.4), V(0.9, 4.0, 8), 40), grade: { tint: '#7a90e0', tintA: 0.14, bloom: 0.3 } }; };

/** Fingers on the fist of an arm (made-up hand signs, not those of a real gang): the figures of the game only have a block for a hand. */
const SIGNS = { vee: [[-0.35, 0.3], [0.1, -0.25]], horns: [[-0.42, 0.22], [0.42, -0.22]], three: [[-0.4, 0.35], [0, 0], [0.4, -0.35]], shaka: [[-0.5, 1.15], [0.45, -0.7]] }; // [place across the fist, slant]
const sign = (scene, m, i, kind) => {
  const p = hand(m, i), e = m.dyn.arms[i].e.getWorldPosition(V(0, 0, 0)), up = p.clone().sub(e).normalize().add(V(0, 1.4, 0)).normalize(), out = V(0.2, 1.5, 25).sub(p).normalize(), side = up.clone().cross(out).normalize(), W = 0.2;
  for (const [x, t] of SIGNS[kind]) { const d = up.clone().multiplyScalar(Math.cos(t)).addScaledVector(side, -Math.sin(t)).normalize(), f = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.21, 0.075), new THREE.MeshLambertMaterial({ color: '#d2a27c' })); f.quaternion.setFromUnitVectors(V(0, 1, 0), d); f.position.copy(p).addScaledVector(side, x * W).addScaledVector(d, 0.15); f.castShadow = true; scene.add(f); }
};
/* the crew: Hoodlums on and in front of the white pickup */
SC.cartel14 = () => { fac('#3b3b44');
  const scene = A.base(GOLD, '#f0cfa0', 60, 420, '#ffd49a', V(-30, 34, 56), ['#d8e4ff', '#9a8058', 1.05]);
  A.ground(scene, SAND); A.desertCity(scene, { at: 2620 });
  const an = 2.2, s = 15, nr = put(scene, 'nar', { x: 5.0, z: 11.2, ang: an, s, ex: { rc: 0 } }), c = nr.box.getCenter(V(0, 0, 0)), F = V(Math.cos(an), 0, Math.sin(an)), sd = V(-F.z, 0, F.x), top = nr.box.max.y;
  const on = (f, r, y, a, arms = [], o = {}) => { const m = soldier(scene, c.x + F.x * f + sd.x * r, c.z + F.z * f + sd.z * r, a, 'uzi', { y, s: 13, ...IDLE, ...o }); arms.forEach((q, i) => q && arm(m, i, ...q)); return m; };
  const L1 = [0.3, -0.9, -0.4], F1 = [0.85, 0.5, 0.3], L0 = [0.3, -0.9, 0.4], F0 = [0.85, 0.5, -0.3], one = (k) => [null, [L1, F1], k], two = (k, j) => [[L0, F0], [L1, F1], k, j]; // forearms up in front of the chest
  const crew = (m, [r, l, k, j]) => { [r, l].forEach((q, i) => { if (q) { if (!i) m.dyn.wg?.scale.setScalar(0.0001); arm(m, i, ...q); sign(scene, m, i, i ? k : j ?? k); } }); };
  crew(on(2.6, 0.5, 2.05, 1.5), two('horns', 'vee')); crew(on(-0.2, -0.4, 3.25, 1.7), one('vee'));
  crew(on(6.2, -2.6, 0, 1.75), two('three')); crew(on(6.8, 0.6, 0, 1.55), two('vee', 'horns')); crew(on(4.6, 3.4, 0, 1.35), one('shaka')); crew(on(1.2, -4.2, 0, 1.9), one('horns'));
  crew(soldier(scene, -5.9, 12.6, 1.25, 'uzi', { s: 13, ...IDLE }), two('shaka', 'three')); crew(soldier(scene, -7.6, 10.6, 1.2, 'uzi', { s: 13, ...IDLE }), one('vee'));
  put(scene, 'nar', { x: -4.6, z: -14, ang: 1.75, s: 13, ex: { rc: 0 } }); put(scene, 'bik', { x: -1.2, z: -4, ang: 1.9, s: 12 });
  A.smoke(scene, V(5, 0.3, 4), { n: 10, r: 1.6, h: 1.4, color: '#e2cba0', op: 0.3, drift: 0 }); light(scene, V(2, 5, 22), '#ffd9a0', 16, 24);
  return { scene, cam: A.camera(V(0.4, 1.5, 25), V(0.2, 3.1, 6), 40), grade: { tint: '#ffb060', tintA: 0.22, bloom: 0.3 } }; };

/* the trophy: a burnt-out K2-Volga in the street, Sicarios in front of it and on it */
SC.cartel15 = () => { fac('#3b3b44');
  const scene = A.base([[0, '#2a1a40'], [0.28, '#6a3a5a'], [0.45, '#d8704a'], [0.54, '#ffb068'], [0.6, '#ffe0a8'], [1, '#6a5238']], '#c88a68', 60, 380, '#ffc088', V(-36, 34, 52), ['#ffd8cc', '#6a4c38', 1.6]);
  sunI(scene, 3.2, '#ffd0a0'); A.ground(scene, SAND); A.desertCity(scene, { at: 2400 });
  const w = A.wreckOf(scene, 'vol', { x: 6.2, z: 4.6, ang: 2.35, s: 15, seed: 0.3 }), b = new THREE.Box3().setFromObject(w), c = b.getCenter(V(0, 0, 0)); const soot = new Map(); w.traverse((m) => { if (m.isMesh) m.material = soot.get(m.material) ?? soot.set(m.material, surf('#' + m.material.color.clone().multiplyScalar(4.2).getHexString(), 'rust')).get(m.material); }); // burnt steel, light enough to read as a launcher
  fire(scene, V(c.x + 1, b.max.y * 0.55, c.z - 1), 1.1); fire(scene, V(c.x - 4.5, b.max.y * 0.5, c.z), 0.8); light(scene, V(c.x, b.max.y + 2, c.z), '#ff8a30', 30, 30); light(scene, V(1, 5, 20), '#ffd0a0', 14, 26);
  { const r = new THREE.Group(), G = (geo, c, x, id = 'metalPaint') => { const m = new THREE.Mesh(geo, surf(c, id)); m.rotation.z = -Math.PI / 2; m.position.x = x; m.castShadow = m.receiveShadow = true; r.add(m); }; const q = 0.056; G(new THREE.CylinderGeometry(q, q, 0.52, 20), '#5f6b46', 0); G(new THREE.CylinderGeometry(q * 1.02, q * 1.02, 0.03, 20), '#a3271c', 0.2); G(new THREE.CylinderGeometry(q * 1.02, q * 1.02, 0.015, 20), '#e6dcc0', 0.13); G(new THREE.CylinderGeometry(0.008, q, 0.2, 20), '#4a5438', 0.36); G(new THREE.CylinderGeometry(q * 0.8, q * 0.9, 0.05, 20), '#1d1a18', -0.28, 'rust');
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.09, 0.008), surf('#4a5438', 'metalPaint')), a = 0.78 + i * 1.571; m.position.set(-0.2, Math.cos(a) * 0.085, Math.sin(a) * 0.085); m.rotation.x = a; m.castShadow = true; r.add(m); } r.scale.setScalar(11); r.position.set(5.0, 0.62, 10.6); r.rotation.set(0.5, 0.22, 0.03); scene.add(r); } // its missile
  const men = [[9.6, 12.4, 1.75, [null, [UPL]]], [6.9, 13.4, 1.65, []], [8.8, 8.8, 1.8, [[UP], null]], [3.0, 8.8, 1.5, [null, [UPL]]], [-7.6, 12.8, 1.3, [null, [UPL]]], [-9.6, 10.6, 1.2, []], [-5.4, 9.4, 1.4, [[UP], null]]];
  for (const [x, z, a, ar] of men) { const m = soldier(scene, x, z, a, 'sic', { s: 13, ...IDLE }); ar.forEach((q, i) => q && arm(m, i, ...q)); }
  { const m = soldier(scene, c.x - 0.6, c.z + 0.6, 1.6, 'sic', { y: b.max.y * 0.74, s: 13, ...IDLE }); arm(m, 1, UPL); const q = hand(m, 1); A.box(scene, 0.09, 4.4, 0.09, '#3a2a1c', q.x, q.y - 1.6, q.z); const fl = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 1.7, 14, 4), new THREE.MeshLambertMaterial({ color: '#e2ae1c', side: THREE.DoubleSide })), p = fl.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 2.4) * 0.3); fl.geometry.computeVertexNormals(); fl.position.set(q.x + 1.5, q.y + 1.9, q.z); fl.castShadow = true; scene.add(fl); } // the captured colours of Krasny Vektor
  for (let i = 0; i < 50; i++) A.sprite(scene, A.glowTex, V(R(-10, 14), R(0.5, 14), R(-4, 12)), R(0.1, 0.32), '#ffa040', 0.9); for (let i = 0; i < 14; i++) A.rock(scene, R(-9, 12), R(4, 12), R(0.1, 0.3), '#1d1a18');
  put(scene, 'bsv', { x: -9.4, z: 1, ang: 1.1, s: 13 });
  return { scene, cam: A.camera(V(0.3, 1.6, 25), V(0.2, 3.7, 4), 42), grade: { tint: '#ff9a60', tintA: 0.24, bloom: 0.32 } }; };
