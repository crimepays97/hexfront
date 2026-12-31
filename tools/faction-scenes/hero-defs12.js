// hero-defs12.js - pictures for sixteen ideas of new situation cards (Bene 27.12.2026), names sit*: node tools/faction-scenes/show-new.mjs <url> <out dir> sitChef,...
// Drafts, not in the game yet. The name stands on the dark lower edge: the action lies in the upper two thirds. Helpers from hero-defs9.js.
const A = window.__api, { THREE, V, R } = A, H = window.__hero;
const { put, soldier, fire, light, sunI, arm, shoot, flag, sandbags, sunDisc, bld, team, TERRA, NUNCA, KRASNY, FAMILIA, IDLE, AIM, mesh, cube, rod, noGun, kneel, cam, out, day, dusk, night, street, dust, sparks, rubble, crate, money } = H, SC = window.SCENES;
const { buildCardWorker } = await import('/yard-crew.js');
const worker = (scene, fac, x, z, ang, h = 2.3) => { const g = buildCardWorker(fac), w = new THREE.Group(); w.add(g); w.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(w), k = h / (b.max.y - b.min.y); w.scale.setScalar(k); w.position.set(x, -b.min.y * k, z); w.rotation.y = -ang; w.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); scene.add(w); w.updateMatrixWorld(true); return w; };
const UP = [0.3, 0.95, 0.35], UPF = [0.1, 1, 0];
const barrel = (scene, x, z, col = '#3a5a78', y = 0, r = 0.36) => { mesh(scene, new THREE.CylinderGeometry(r, r, 1.1, 18), col, V(x, y + 0.55, z)); for (const h of [0.2, 0.55, 0.9]) mesh(scene, new THREE.CylinderGeometry(r * 1.05, r * 1.05, 0.05, 18), '#20242a', V(x, y + h, z)); };

/* 1 Chefsache: the general himself leads the men */
SC.sitChef = () => { team(TERRA); const scene = dusk(); street(scene, -30); sunDisc(scene, V(0, 9, -90), 12, '#ffb060');
  put(scene, 'kol', { s: 11, x: 0, z: -4.6, ang: 1.57 }); { const m = soldier(scene, 0, 1.6, 1.45, 'gl', { s: 16, ...IDLE }); arm(m, 0, [0.95, 0.35, 0.1], [1, 0.4, 0]); }
  for (const [x, z] of [[-3.4, -0.2], [3.4, -0.2], [-5.6, -1.6], [5.6, -1.6]]) soldier(scene, x, z, 1.57, 'ak', { s: 12.5, mv: 75, ...IDLE });
  flag(scene, 2.0, -5.6, 7, TERRA, 0.9); dust(scene, -3, -3, 14); dust(scene, 3, -3, 14); light(scene, V(0, 3.6, 5), '#ffe0b0', 14, 13); rubble(scene, 20); return out(scene, cam(1.7, 11, -0.04, 38)); };

/* 2 Gefangenenaustausch: two groups pass each other at dawn between the lines */
SC.sitTausch = () => { team(TERRA, KRASNY); const scene = day([18, 95]); H.road(scene, 0, -4, 5, 60, '#5c5648'); street(scene, -46);
  for (const x of [-8.4, 5.2]) sandbags(scene, x, -1.4, 3, 0); put(scene, 'hmr', { s: 10, x: -7.6, z: -4, ang: 0.35 }); put(scene, 'btr', { s: 10, x: 7.8, z: -4.4, ang: 2.75 });
  for (const [x, z] of [[-2.6, 0.7], [-1.2, 1.3], [-3.9, 0.2]]) { const m = noGun(soldier(scene, x, z, 0.1, 'ak', { s: 13, mv: 40, ...IDLE })); arm(m, 0, UP, UPF); arm(m, 1, [0.3, 0.95, -0.35], UPF); }
  A.current.own = KRASNY; for (const [x, z] of [[2.3, -0.7], [3.7, -0.2], [1.1, -1.3]]) { const m = noGun(soldier(scene, x, z, 3.04, 'rek', { s: 13, mv: 40, ...IDLE })); arm(m, 0, UP, UPF); arm(m, 1, [0.3, 0.95, -0.35], UPF); } A.current.own = TERRA;
  for (let i = 0; i < 26; i++) A.sprite(scene, A.puffTex, V(R(-12, 12), R(0, 1), R(-14, -4)), R(2.5, 5), '#e8dcc0', 0.22, false); light(scene, V(0, 4, 5), '#fff0d0', 10, 16); return out(scene, cam(2.3, 13, 0.02, 38), '#ffe8c0', 0.12, 0.3); };

/* 3 Leuchtraketen: flares over the town, enemies stand in the light */
SC.sitLeucht = () => { team(TERRA, NUNCA); const scene = night([40, 220]); street(scene, -9, { x: 8 });
  for (const [x, y, z, r] of [[-3.8, 8.2, -7, 1], [3.6, 9.4, -9, 1.25], [0.2, 7.0, -13, 0.7]]) { A.sprite(scene, A.glowTex, V(x, y, z), 6.5 * r, '#ffd8a0', 0.7); A.sprite(scene, A.glowTex, V(x, y, z), 1.7 * r, '#ffffff', 1); A.trail(scene, V(x - 2.4, 0.5, z + 3), V(x, y, z), { n: 26, r: 0.16, color: '#c8c0b8', op: 0.4, head: '#fff0d0' }); light(scene, V(x, y - 1, z + 3), '#ffe0b0', 46, 26); }
  A.current.own = NUNCA; for (const [x, z, a] of [[-2.2, -2.6, 2.4], [0.2, -3.2, 1.2], [2.6, -2.4, 0.6]]) { const m = soldier(scene, x, z, a, 'gue', { s: 12.5, mv: 60, ...IDLE }); arm(m, 0, [0.5, 0.85, 0.3], [0.2, 1, 0]); } A.current.own = TERRA;
  soldier(scene, -5.4, 1.4, 0.45, 'snp', { s: 13.5, ...AIM }); kneel(soldier(scene, 5.2, 1.6, 2.7, 'ak', { s: 13.5, ...AIM }), 0.05); light(scene, V(0, 5, 3), '#ffd8a0', 12, 14); return out(scene, cam(2.0, 12, -0.1, 42), '#ffdca0', 0.1, 0.55); };

/* 4 Sprengfalle: the house goes up as the men rush in */
SC.sitFalle = () => { team(KRASNY); const scene = dusk(); street(scene, -16, { x: -10 }); bld(scene, 0.6, -7.5, 9, 7, 6, { wall: '#c4ad84', tank: false, broken: true });
  A.boom(scene, V(0.6, 2.2, -4.2), 3); A.sprite(scene, A.glowTex, V(0.6, 3, -3.8), 9, '#ff9030', 0.7); A.smoke(scene, V(1.4, 7, -7), { n: 20, r: 2, h: 13, op: 0.6, drift: 3 }); light(scene, V(0.6, 3, -1.5), '#ff9a40', 40, 18);
  for (let i = 0; i < 46; i++) { const a = R(0, 6.28), d = R(1.5, 6), c = cube(scene, R(0.15, 0.7), R(0.12, 0.45), R(0.15, 0.5), ['#b89c70', '#8a7250', '#5a4632'][i % 3], 0.6 + Math.cos(a) * d, Math.max(0.1, 2.8 + Math.sin(a) * d * 0.7), R(-4, 0)); c.rotation.set(R(0, 3), R(0, 3), R(0, 3)); }
  for (const [x, z, a, l] of [[-3.8, 0.6, 2.9, 0.5], [4.6, 0.7, 0.25, 0.55], [-5.6, -0.6, 3.0, 0.3]]) { const m = soldier(scene, x, z, a, 'gue', { s: 13, mv: 100, ...IDLE }); m.dyn.up.rotation.z = -l; }
  rubble(scene, 40); return out(scene, cam(2.1, 12.5, -0.05, 40), '#ffa860', 0.18, 0.5); };

/* 5 Einberufung: workers take rifles out of the crate */
SC.sitEinzug = () => { team(TERRA); const scene = day(); street(scene, -30); put(scene, 'spw', { s: 10, x: 5.6, z: -4.4, ang: 2.7 });
  crate(scene, 0.9, 0, 0.5, 1.15, 0.1); for (let i = 0; i < 6; i++) { rod(scene, V(0.35 + i * 0.22, 1.1, 0.35), V(0.15 + i * 0.27, 2.25, 0.1), 0.045, '#2a2d30'); rod(scene, V(0.35 + i * 0.22, 1.1, 0.35), V(0.3 + i * 0.23, 1.45, 0.28), 0.075, '#7a5530'); }
  { const m = soldier(scene, 3.0, 0.5, 2.9, 'gl', { s: 14, ...IDLE }); arm(m, 0, [0.9, 0.25, 0.1], [1, 0.2, 0]); }
  worker(scene, 'aegis', -1.5, 0.9, 0.25, 2.55); worker(scene, 'aegis', -3.6, 0.3, 0.2, 2.5); worker(scene, 'aegis', -5.5, -0.3, 0.2, 2.45); worker(scene, 'aegis', -7.2, -0.9, 0.2, 2.4);
  light(scene, V(-1, 4, 5), '#fff0d0', 10, 16); rubble(scene, 20); return out(scene, cam(2.2, 12, 0.02, 37), '#ffe0b0', 0.1, 0.25); };

/* 6 Panzerkeil: a wedge of tanks */
SC.sitKeil = () => { team(KRASNY); const scene = dusk([50, 260]); street(scene, -60); sunDisc(scene, V(-14, 10, -110), 12, '#ffa858');
  for (const [x, z] of [[0, 1], [-5.4, -4.4], [5.4, -4.4], [-10.8, -9.8], [10.8, -9.8]]) { put(scene, 'zar', { s: 11, x, z, ang: 1.57, mv: 70 }); dust(scene, x - 1.4, z - 3, 12); dust(scene, x + 1.4, z - 3, 12); }
  light(scene, V(0, 4, 8), '#ffd8a8', 14, 18); return out(scene, A.camera(V(0, 5.6, 14.5), V(0, 0.6, -4), 40), '#ffb878', 0.14, 0.35); };

/* 7 Wette: two players at a table on the calm beach, a pile of money between them */
SC.sitWette = () => { team(FAMILIA); const scene = A.base([[0, '#58b4cc'], [0.3, '#a8dce0'], [0.45, '#ffd8d0'], [0.5, '#ffe8dc'], [1, '#e8d4b0']], '#d8e8e4', 60, 320, '#fff4e4', V(-20, 30, 26), ['#eef8ff', '#c8b08a', 1.2]); sunI(scene, 2.7, '#fff2e0'); A.ground(scene, { base: '#ecdcb4', dark: '#d8c498', rough: 0.15, size: 700 });
  { const sea = mesh(scene, new THREE.PlaneGeometry(400, 90), '#4cb8c4', V(0, 0.06, -62)); sea.rotation.x = -Math.PI / 2; const foam = mesh(scene, new THREE.PlaneGeometry(400, 1.4), '#ffffff', V(0, 0.08, -16.8)); foam.rotation.x = -Math.PI / 2; }
  mesh(scene, new THREE.CylinderGeometry(1.5, 1.5, 0.14, 32), '#2c6a4c', V(0.1, 1.05, 0.2)); mesh(scene, new THREE.CylinderGeometry(1.58, 1.58, 0.1, 32), '#6a4628', V(0.1, 0.98, 0.2)); mesh(scene, new THREE.CylinderGeometry(0.16, 0.4, 1, 16), '#6a4628', V(0.1, 0.5, 0.2)); money(scene, 0.1, 0.1, 0.8, 0.6, 46, 1.12);
  for (const [x, r] of [[-0.95, 0.2], [-0.75, -0.1], [1.0, 0.1], [1.2, -0.25]]) { const c = cube(scene, 0.24, 0.02, 0.36, '#ffffff', x, 1.14, 0.85); c.rotation.y = r; }
  { const m = noGun(soldier(scene, -2.5, 0.1, 0.05, 'bos', { s: 14.5, ...IDLE })); arm(m, 0, [0.7, -0.25, 0.1], [1, 0.1, 0]); } { const m = noGun(soldier(scene, 2.7, 0.1, 3.1, 'sic', { s: 14, ...IDLE })); arm(m, 1, [0.75, 0.0, -0.1], [1, 0.25, 0]); }
  light(scene, V(0, 4, 5), '#fff0e0', 8, 14); return out(scene, cam(2.2, 10, 0.02, 36), '#ffe0e0', 0.08, 0.2); };

/* 8 Stadtsteuer: money from every door */
SC.sitSteuer = () => { team(KRASNY); const scene = day(); bld(scene, -7, -8, 7, 7, 6, { wall: '#c8b088', tank: false }); bld(scene, 0.4, -9, 6, 6, 6, { wall: '#b89c74', tank: false }); bld(scene, 7.4, -8, 7, 8, 6, { wall: '#d0bc94', tank: false }); street(scene, -24);
  for (const [x, z] of [[-5.6, -4.8], [0.4, -5.8], [6.2, -4.8]]) { cube(scene, 1.5, 2.6, 0.2, '#4a3422', x, 1.3, z); flag(scene, x + 1.3, z, 4.2, KRASNY, 0.42); } crate(scene, 0.3, 0, 0.7, 1.35, 0.05, '#4c5a3a'); money(scene, 0.3, 0.7, 0.95, 0.8, 60, 1.35);
  { const m = noGun(soldier(scene, -2.0, 0.7, 0.1, 'rek', { s: 13.5, ...IDLE })); arm(m, 0, [0.8, 0.1, 0.1], [1, 0.2, 0]); } { const m = noGun(soldier(scene, 2.6, 0.7, 3.0, 'rek', { s: 13.5, ...IDLE })); arm(m, 1, [0.8, 0.1, -0.1], [1, 0.2, 0]); }
  soldier(scene, -4.6, -0.6, 1.3, 'snk', { s: 13.5, ...IDLE }); soldier(scene, 5.0, -0.6, 1.8, 'eli', { s: 13.5, ...IDLE }); money(scene, -0.9, 2.0, 0.5, 0.12, 10); light(scene, V(0, 4, 4), '#fff0d0', 12, 14); return out(scene, cam(2.4, 12, 0.03, 38), '#ffe4b0', 0.1, 0.25); };

/* 9 Pipeline anzapfen: oil shoots out of the pipe into the barrels */
SC.sitPipe = () => { team(NUNCA); const scene = dusk(); street(scene, -40, { x: 10 }); for (const x of [-9, 8.5]) A.derrick(scene, x, -20, 13);
  for (const [a, b] of [[-14, 0.1], [0.9, 14]]) rod(scene, V(a, 1.7, -2.2), V(b, 1.7, -2.2), 0.55, '#8a9094'); for (const x of [-9, -5, -0.4, 1.4, 5, 9]) { rod(scene, V(x - 0.12, 1.7, -2.2), V(x + 0.12, 1.7, -2.2), 0.68, '#5a6064'); cube(scene, 0.35, 1.3, 0.9, '#4a4e50', x + 0.5, 0.6, -2.2); }
  for (let i = 0; i < 220; i++) { const t = R(0, 1), a = (i % 2 ? 1 : -1) * R(0.1, 1), x = 0.5 + a * t * 3.4, y = 1.8 + t * 5.6 - t * t * 5.2; const m = mesh(scene, new THREE.SphereGeometry(R(0.05, 0.19), 8, 6), '#0c0a0c', V(x, Math.max(0.05, y), -2.0 + R(-0.4, 1.4) * t)); m.castShadow = false; } for (const [x, z, r] of [[0.5, -0.7, 2.3], [1.9, -0.1, 1.1]]) { const p = mesh(scene, new THREE.CircleGeometry(r, 30), '#0a090b', V(x, 0.05, z)); p.rotation.x = -Math.PI / 2; p.scale.y = 0.5; }
  for (const [x, z, c] of [[-3.6, 0.2, '#a83a2c'], [-4.5, -0.3, '#3a5a78'], [-4.1, 0.9, '#c8962c'], [4.0, 0.1, '#a83a2c'], [4.9, 0.6, '#3a5a78']]) barrel(scene, x, z, c); barrel(scene, -4.1, 0.0, '#a83a2c', 1.1);
  { const m = noGun(soldier(scene, -2.0, 0.9, 0.3, 'grb', { s: 13.5, ...IDLE })); arm(m, 0, UP, UPF); arm(m, 1, [0.3, 0.95, -0.35], UPF); } soldier(scene, 2.9, 1.1, 2.4, 'gue', { s: 13.5, ...IDLE }); light(scene, V(0, 4, 4), '#ffd0a0', 14, 15); return out(scene, cam(2.2, 12, -0.02, 38)); };

/* 10 Panzerknacker: point-blank shot into the side of a tank */
SC.sitKnacker = () => { team(TERRA, KRASNY); const scene = dusk(); street(scene, -18, { x: 4 }); put(scene, 'zar', { s: 11.5, x: 3.4, z: -2.8, ang: 2.75 }); A.boom(scene, V(1.5, 1.5, -1.0), 1.0); sparks(scene, V(1.3, 1.6, -0.8), 60, 1.2); light(scene, V(1.2, 2, 0.6), '#ffa040', 26, 11);
  { const m = soldier(scene, -4.6, 0.7, -0.15, 'jav', { s: 15, ...AIM }); A.trail(scene, V(-3.0, 2.2, 0.4), V(0.9, 1.7, -0.7), { n: 34, r: 0.2, color: '#e0d8cc', op: 0.55, head: '#ffc060' }); void m; } kneel(soldier(scene, -2.6, 1.7, -0.3, 'ak', { s: 13, ...AIM }), 0.05);
  A.smoke(scene, V(4.2, 2.6, -3.6), { n: 14, r: 1, h: 9, op: 0.5, drift: 2 }); rubble(scene, 34); light(scene, V(-4, 4, 5), '#ffd0a0', 12, 14); return out(scene, cam(1.9, 11.5, -0.02, 38), '#ffb870', 0.16, 0.45); };

/* 11 Adlerauge: the sniper high above the town */
SC.sitAdler = () => { team(TERRA); const scene = dusk([60, 330]); scene.children.filter((o) => o.isMesh).forEach((o) => { o.position.y = -11; }); street(scene, -18, { y: -11, x: 4 }); sunDisc(scene, V(26, 9, -100), 11, '#ffb060');
  cube(scene, 13, 11, 8, '#bca67c', -4.6, -5.5, 0); cube(scene, 13, 0.6, 0.4, '#d0ba90', -4.6, 0.3, -3.8); cube(scene, 0.4, 0.6, 8, '#d0ba90', 1.7, 0.3, 0);
  { const m = kneel(soldier(scene, -0.9, -0.2, -0.22, 'snp', { s: 17, ...AIM }), 0.05); A.sprite(scene, A.glowTex, V(1.7, 2.35, -0.75), 0.9, '#fff0c0', 1); void m; } { const m = soldier(scene, -4.6, -0.8, -0.3, 'ak', { s: 14.5, ...IDLE }); arm(m, 0, [0.95, 0.2, 0], [1, 0.1, 0]); } rod(scene, V(-7.6, 0, -2.4), V(-7.6, 4.6, -2.4), 0.05, '#30343a'); crate(scene, -7.4, 0, 0.6, 0.85, 0.3);
  light(scene, V(-2, 4, 5), '#ffd8a8', 12, 14); return out(scene, cam(2.8, 10.5, 0.08, 38), '#ffb878', 0.14, 0.35); };

/* 12 Katakomben: men climb out of a hatch behind the enemy */
SC.sitTunnel = () => { team(NUNCA); const scene = night([24, 130]); street(scene, -11, { x: -6 }); { const h = mesh(scene, new THREE.CircleGeometry(1.35, 32), '#050505', V(0, 0.06, 0.4)); h.rotation.x = -Math.PI / 2; const r = mesh(scene, new THREE.TorusGeometry(1.45, 0.17, 10, 40), '#6a6458', V(0, 0.1, 0.4)); r.rotation.x = -Math.PI / 2; const l = mesh(scene, new THREE.CylinderGeometry(1.35, 1.35, 0.14, 32), '#4a4e50', V(-2.35, 0.75, -0.3)); l.rotation.set(0.2, 0, 1.0); }
  A.sprite(scene, A.glowTex, V(0, 0.7, 0.3), 5, '#ffa040', 0.6); light(scene, V(0, 0.9, 0.9), '#ffa850', 26, 9); soldier(scene, 0.05, 0.3, 1.2, 'gue', { s: 13.5, y: -1.05, ...IDLE }); { const m = soldier(scene, 2.6, 0.1, -0.35, 'gue', { s: 13.5, mv: 50, ...AIM }); m.dyn.up.rotation.z = -0.35; } kneel(soldier(scene, -3.9, 0.9, 2.6, 'rsn', { s: 13.5, ...AIM }), 0.05); { const m = soldier(scene, 4.9, -0.8, -0.3, 'rkt', { s: 13.5, mv: 50, ...IDLE }); m.dyn.up.rotation.z = -0.3; }
  for (let i = 0; i < 20; i++) A.sprite(scene, A.puffTex, V(R(-9, 9), R(0, 0.8), R(-7, -1)), R(2, 4), '#5a6c88', 0.16, false); rubble(scene, 26, '#4a463c'); light(scene, V(-5, 4.5, 4), '#8ab0ff', 12, 15); light(scene, V(5, 4, 4), '#8ab0ff', 10, 14); return out(scene, cam(2.7, 11, 0.1, 36), '#90b0ff', 0.1, 0.45); };

/* 13 Leihgabe: a super-heavy vehicle rolls out of the hangar into the light */
SC.sitLeih = () => { team(KRASNY); const scene = night([40, 200]); cube(scene, 22, 11, 0.5, '#33383e', 0, 5.5, -8); cube(scene, 11, 7.6, 0.3, '#ffe0a0', 0, 3.8, -7.6, { emissive: '#c88830' }); for (const x of [-5.9, 5.9]) cube(scene, 0.8, 8.4, 1, '#c8962c', x, 4.2, -7.2); cube(scene, 12.6, 0.9, 1, '#c8962c', 0, 8.1, -7.2);
  put(scene, 'vol', { s: 12.5, x: 0, z: -2.6, ang: 1.25, mv: 30 }); for (const x of [-1, 1]) A.sprite(scene, A.glowTex, V(x * 1.5 + 0.4, 1.6, 0.9), 1.8, '#fff0c0', 0.8); dust(scene, 0, -4.4, 24, '#c8a070', 1.6); { const m = noGun(soldier(scene, 5.0, 0.8, 2.5, 'rek', { s: 13.5, ...IDLE })); arm(m, 0, UP, UPF); arm(m, 1, [0.3, 0.95, -0.35], UPF); } soldier(scene, -5.2, 0.6, 0.5, 'eli', { s: 13.5, ...IDLE });
  light(scene, V(0, 5, -4.5), '#ffc870', 34, 18); light(scene, V(-3, 5, 6), '#c0d0ff', 22, 16); light(scene, V(-5.4, 3, 4), '#d8e4ff', 26, 10); light(scene, V(4, 5, 6), '#ffe0b0', 16, 16); return out(scene, cam(2.0, 13, -0.08, 40), '#ffc880', 0.12, 0.5); };

/* 14 Trommelfeuer: shells fall all over the town */
SC.sitTrommel = () => { team('#d8382f'); const scene = dusk([70, 380]); street(scene, -12, { x: 0 }); for (const [x, z, r] of [[-9, -15, 2.4], [-3.4, -21, 2.8], [2.8, -14, 2.2], [9.4, -20, 3]]) { A.boom(scene, V(x, 2.2, z), r); light(scene, V(x, 5, z + 4), '#ff9a40', 34, 24); A.smoke(scene, V(x + 0.6, 4.5, z - 1), { n: 14, r: 1.6, h: 11, op: 0.55, drift: 3 }); }
  for (const [x, y, z] of [[-6, 9.6, -12], [0.4, 11, -14], [5.8, 8.6, -12], [11.5, 11.4, -15]]) A.trail(scene, V(x + 3.6, y + 6, z), V(x, y, z), { n: 26, r: 0.16, color: '#e8dccc', op: 0.55, head: '#ffc060' });
  for (const [x, z, a] of [[-3.4, 0.6, 2.8], [3.2, 0.9, 0.3]]) { const m = kneel(soldier(scene, x, z, a, 'ak', { s: 13, ...IDLE }), 0.7); arm(m, 0, [0.35, 0.85, 0.2], [-0.3, 0.6, -0.2]); } sandbags(scene, -1.8, 0.2, 3, 0); rubble(scene, 30); light(scene, V(0, 4, 5), '#ffc890', 12, 15); return out(scene, A.camera(V(0, 2.4, 13), V(0, 4.1, -10), 46), '#ffa060', 0.18, 0.5); };

/* 15 König des Platzes: the flag on the square, tanks round it */
SC.sitPlatz = () => { team(TERRA); const scene = day(); street(scene, -17); mesh(scene, new THREE.CylinderGeometry(9, 9, 0.1, 48), '#d8c8a0', V(0, 0.02, -2)); for (const [r, h, y] of [[2.6, 0.45, 0.22], [1.9, 0.45, 0.67], [1.2, 0.5, 1.14]]) mesh(scene, new THREE.CylinderGeometry(r, r, h, 40), '#e4d8b8', V(0, y, -2)); flag(scene, 0.45, -2.2, 7.4, TERRA, 1.1);
  { const m = soldier(scene, -0.3, -1.7, 1.3, 'ak', { s: 14, y: 1.4, ...IDLE }); arm(m, 0, [0.35, 0.9, 0.4], [0.1, 1, 0]); } put(scene, 'kol', { s: 10.5, x: -5.6, z: -2.4, ang: 2.0 }); put(scene, 'kol', { s: 10.5, x: 5.8, z: -2.6, ang: 1.15 }); kneel(soldier(scene, -2.7, 1.2, 2.2, 'gl', { s: 13, ...AIM }), 0.05); kneel(soldier(scene, 2.9, 1.2, 0.9, 'ak', { s: 13, ...AIM }), 0.05);
  light(scene, V(0, 6, 5), '#fff0d0', 14, 16); return out(scene, cam(2.6, 13, -0.06, 38), '#ffe8b8', 0.1, 0.3); };

/* 16 Blutrache: helmet on a rifle, a comrade kneels */
SC.sitRache = () => { team(NUNCA); const scene = dusk([30, 190]); sunDisc(scene, V(4, 6, -90), 15, '#ff8a48'); street(scene, -44, { x: -10 });
  for (let i = 0; i < 80; i++) { const a = R(0, 6.28), d = Math.sqrt(R(0, 1)) * 1.6; A.rock(scene, 0.9 + Math.cos(a) * d, Math.sin(a) * d * 0.6, R(0.12, 0.3), ['#6a5238', '#7c6244', '#54432e'][i % 3]).position.y += Math.max(0, 0.4 - d * 0.25); }
  rod(scene, V(0.9, 0.2, 0), V(0.9, 1.6, 0), 0.06, '#24272a'); rod(scene, V(0.9, 1.5, 0), V(0.9, 2.35, 0), 0.11, '#7a5030'); cube(scene, 0.3, 0.36, 0.14, '#24272a', 0.98, 1.35, 0); { const h = mesh(scene, new THREE.SphereGeometry(0.46, 24, 14, 0, 6.29, 0, 1.7), '#4c5a34', V(0.9, 2.3, 0), { side: THREE.DoubleSide }); h.scale.set(1, 0.85, 1.15); mesh(scene, new THREE.TorusGeometry(0.46, 0.04, 8, 30), '#d8382f', V(0.9, 2.26, 0)).rotation.x = Math.PI / 2; }
  { const m = noGun(kneel(soldier(scene, -1.7, 0.4, 0.05, 'gue', { s: 15.5, ...IDLE }), 0.4)); arm(m, 0, [0.6, 0.1, 0.1], [0.9, 0.2, 0]); } soldier(scene, 3.9, -0.7, 2.6, 'rkt', { s: 14, ...IDLE }); soldier(scene, 5.6, -1.4, 2.7, 'gue', { s: 14, ...IDLE });
  A.wreckOf(scene, 'tec', { x: -6.8, z: -6, ang: 0.6, s: 11, seed: 0.5 }); A.smoke(scene, V(-6.6, 2, -6), { n: 14, r: 1, h: 9, op: 0.5, drift: 2 }); light(scene, V(-2, 4, 5), '#ffc8a0', 12, 14); return out(scene, cam(1.8, 10.5, -0.03, 36), '#ff8a50', 0.2, 0.45); };

// aegis21: the speech of the President (menu picture). Needs hero-defs.js.
{
const A = window.__api, H = window.__hero, { THREE, V, R } = A;
const { buildSoldier, poseSoldier } = await import('./model-soldier.js');
const { teamShades } = await import('./colors.js');
const { put, soldier, town, sunDisc, flag, sandbags } = H;
// (Bene 31.12.2026: the speech of the President of Terra Magnum, the seal and the poster are invented)
const GREEN = '#3fa34d', NAVY = '#1c2a44';
const cache = new Map();
const mat = (c) => cache.get(c) || cache.set(c, new THREE.MeshLambertMaterial(c === 'vc' ? { vertexColors: true } : { color: c })).get(c);
const lam = (c, e) => new THREE.MeshLambertMaterial({ color: c, ...(e ? { emissive: e } : {}) });
const cube = (g, w, h, d, c, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof c === 'string' ? lam(c) : c); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
const ball = (g, r, c, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), new THREE.MeshLambertMaterial({ color: c, flatShading: true })); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; g.add(m); return m; };

/** The President: the soldier figure of the game in a navy suit, silver hair, white shirt, green tie. He looks along +x of G. */
function president(arms) {
  const G = new THREE.Group(), man = new THREE.Group(); G.add(man);
  const general = { gen: true, hat: 'bandana', hatCol: '#c9c7c2', jacket: NAVY, shirt: '#f2efe6', trousers: '#18233a', band: GREEN, flair: true };
  const d = buildSoldier({ g: man, mat, S: 0.1, sh: teamShades(GREEN), armed: false, general, grip: [[3.2, 1.6, 10.6], [3.2, -1.6, 10.6]] });
  poseSoldier(d, 0, 0, 0, 0);
  // model units / 10, x = forward, y = up, z = side
  const g = new THREE.Group(); G.add(g);
  cube(g, 0.05, 0.3, 0.2, '#f4f1ea', 0.195, 1.29, 0); // shirt front
  for (const s of [-1, 1]) cube(g, 0.045, 0.36, 0.085, '#111a2e', 0.222, 1.27, s * 0.12, s * 0.33, 0, 0); // lapels
  cube(g, 0.03, 0.05, 0.065, '#1e6b33', 0.235, 1.405, 0); cube(g, 0.03, 0.27, 0.055, '#2c8a43', 0.235, 1.24, 0); // tie
  cube(g, 0.02, 0.035, 0.05, '#d8b13a', 0.25, 1.33, 0.13); // pin
  // silver hair swept back
  ball(g, 0.2, '#d4d1ca', -0.05, 1.745, 0, 1.05, 0.62, 1.12);
  ball(g, 0.12, '#e2dfd8', 0.07, 1.8, 0.02, 1.15, 0.6, 1.25);
  ball(g, 0.14, '#bdbab4', -0.14, 1.66, 0, 0.8, 1.0, 1.25);
  arms?.(d);
  return { G, d };
}
const lift = (d, i, dir, fore) => { const a = d.arms[i], dn = V(0, -1, 0), u = V(...dir).normalize(); a.s.quaternion.setFromUnitVectors(dn, u); a.e.quaternion.setFromUnitVectors(dn, V(...fore).normalize().applyQuaternion(a.s.quaternion.clone().invert())); };

/* ---------- the poster: his own face, printed in four tones ---------- */
function bust() {
  const W = 900, Hh = 900, r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(W, Hh, false);
  const s = new THREE.Scene(); s.add(new THREE.HemisphereLight('#ffffff', '#404040', 1.1)); const l = new THREE.DirectionalLight('#ffffff', 2.6); l.position.set(3, 3, -1.6); s.add(l);
  const p = president((d) => { lift(d, 0, [0.15, -1, 0.25], [0.5, -0.8, 0]); lift(d, 1, [0.15, -1, -0.25], [0.5, -0.8, 0]); }); s.add(p.G);
  p.G.rotation.y = -0.55;
  const c = new THREE.PerspectiveCamera(30, 1, 0.1, 30); c.position.set(2.0, 1.32, 0.35); c.lookAt(0, 1.58, 0); r.render(s, c);
  const k = document.createElement('canvas'); k.width = W; k.height = Hh; const g = k.getContext('2d'); g.drawImage(r.domElement, 0, 0);
  const id = g.getImageData(0, 0, W, Hh), px = id.data, T = [[20, 42, 30], [34, 98, 58], [118, 160, 92], [240, 222, 170]];
  for (let i = 0; i < px.length; i += 4) { if (px[i + 3] < 40) continue; const lum = (px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11) / 255; const t = T[lum < 0.2 ? 0 : lum < 0.36 ? 1 : lum < 0.58 ? 2 : 3]; px[i] = t[0]; px[i + 1] = t[1]; px[i + 2] = t[2]; px[i + 3] = 255; }
  g.putImageData(id, 0, 0); r.dispose(); return k;
}
function poster() {
  const W = 1200, Hh = 1500, c = document.createElement('canvas'); c.width = W; c.height = Hh; const g = c.getContext('2d');
  g.fillStyle = '#efe0b4'; g.fillRect(0, 0, W, Hh);
  g.save(); g.translate(W / 2, 560); g.fillStyle = '#e2a63a'; for (let i = 0; i < 18; i++) { g.rotate(Math.PI / 9); g.beginPath(); g.moveTo(0, 0); g.lineTo(1400, -110); g.lineTo(1400, 110); g.fill(); } g.restore();
  g.drawImage(bust(), 40, -20, 1120, 1120);
  g.fillStyle = '#14291e'; g.fillRect(0, 985, W, Hh - 985); g.fillStyle = '#e2a63a'; g.fillRect(0, 985, W, 16);
  const line = (txt, y, size, col) => { g.font = `900 ${size}px "Arial Black", Impact, sans-serif`; const w = g.measureText(txt).width, k = Math.min(1, 1090 / w); g.save(); g.translate(W / 2, y); g.scale(k, 1); g.fillStyle = col; g.textAlign = 'center'; g.fillText(txt, 0, 0); g.restore(); };
  line("IT'S A BIG WORLD...", 1092, 82, '#efe0b4');
  line("IT'S A SMALL WORLD...", 1186, 82, '#efe0b4');
  line("IT'S KIND OF A", 1280, 82, '#efe0b4');
  line('MEDIUM-SIZED WORLD', 1396, 118, '#f2b640');
  line('T E R R A   M A G N U M', 1462, 42, '#8fc08a');
  g.strokeStyle = '#14291e'; g.lineWidth = 34; g.strokeRect(17, 17, W - 34, Hh - 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t;
}

window.SCENES.aegis21 = () => {
  A.current.own = GREEN; A.current.enemy = '#7a7f86';
  const scene = A.base([[0, '#3a2a3a'], [0.28, '#8a5a50'], [0.5, '#f0a060'], [0.6, '#ffd090'], [1, '#6a5a44']], '#d99a68', 30, 260, '#ffc080', V(-24, 20, -16), ['#ffd8b0', '#5a4a38', 1.05]);
  const fill = new THREE.DirectionalLight('#ffe6c8', 1.25); fill.position.set(5, 5, 9); scene.add(fill);
  A.ground(scene, { base: '#b4925f', dark: '#7d6240', rough: 0, size: 600 });
  sunDisc(scene, V(-42, 17, -150), 14, '#ffe0a8');
  town(scene, { x0: -120, x1: 120, z0: -150, z1: -48, bw: 12, gap: 8, hMin: 5, hMax: 22, lit: 0.25, wall: ['#c8ac80', '#b89a70', '#d6bc90', '#a88c68'], glass: '#3a3028', roof: '#7a6248', rough: 0 });
  for (const [x, z, h, s] of [[-34, -70, 26, 0.3], [-15, -96, 30, 1.2], [27, -90, 28, 2.0], [46, -72, 24, 0.8]]) A.turbine(scene, x, z, h, '#f0e4cc', s);
  // the stage with its steps and a skirt in the colours of the state
  const st = new THREE.Group(); scene.add(st);
  cube(st, 9.6, 1.2, 3.6, '#6b5436', 0, 0.6, -0.4); cube(st, 9.7, 0.1, 3.7, '#8a6e47', 0, 1.22, -0.4);
  for (let i = 0; i < 16; i++) cube(st, 0.6, 0.95, 0.05, i % 2 ? '#2c8a43' : '#efe0b4', -4.5 + i * 0.6, 0.62, 1.43);
  cube(st, 9.6, 0.1, 0.07, '#d8b13a', 0, 1.13, 1.45);
  // the President, one fist up, the other hand on the lectern
  const p = president((d) => { lift(d, 0, [0.15, 0.72, 0.68], [0.3, 1, -0.05]); lift(d, 1, [0.15, -0.85, -0.55], [0.9, -0.35, -0.15]); });
  p.G.position.set(-1.3, 1.27, 0.35); p.G.scale.setScalar(1.32); p.G.rotation.y = -Math.PI / 2 + 0.36; scene.add(p.G);
  // lectern with seal and microphones
  const L = new THREE.Group(); L.position.set(-1.07, 1.27, 0.98); L.rotation.y = 0.18; L.scale.set(1.15, 1.06, 1.1); scene.add(L);
  cube(L, 0.7, 0.86, 0.34, '#4a3520', 0, 0.43, 0); cube(L, 0.84, 0.08, 0.46, '#8a6a40', 0, 0.9, 0, 0.16);
  const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 24), lam('#d8b13a')); seal.rotation.x = Math.PI / 2; seal.position.set(0, 0.52, 0.19); L.add(seal);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.05, 24), lam('#2c8a43')); inner.rotation.x = Math.PI / 2; inner.position.set(0, 0.52, 0.2); L.add(inner);
  { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const q = i * Math.PI / 5 + Math.PI / 2, rr = i % 2 ? 0.05 : 0.12; sh[i ? 'lineTo' : 'moveTo'](rr * Math.cos(q), rr * Math.sin(q)); } const star = new THREE.Mesh(new THREE.ShapeGeometry(sh), lam('#f2d060', '#3a2c08')); star.position.set(0, 0.52, 0.232); L.add(star); }
  for (const [x, tilt] of [[-0.28, 0.42], [-0.12, 0.22], [0.27, -0.45]]) { cube(L, 0.018, 0.34, 0.018, '#202020', x, 1.07, 0.02, -0.35, 0, tilt); ball(L, 0.045, '#1a1a1a', x - tilt * 0.17, 1.25, -0.045, 1, 1.3, 1); }
  { const sp = new THREE.SpotLight('#ffe9c0', 34, 14, 0.3, 0.6, 1.4); sp.position.set(0.6, 6.2, 4.2); sp.target.position.set(-1.3, 3.0, 0.35); scene.add(sp, sp.target);
    const rim = new THREE.PointLight('#ffb060', 9, 5, 1.6); rim.position.set(-2.3, 3.6, -0.7); scene.add(rim); A.sprite(scene, A.glowTex, V(-1.3, 3.2, -0.9), 3.6, '#ffc478', 0.5); }
  // the poster on its scaffold
  const P = new THREE.Group(); P.position.set(1.62, 0.2, -1.9); P.rotation.y = -0.16; scene.add(P);
  const tex = poster();
  cube(P, 3.66, 4.5, 0.12, '#2a2018', 0, 3.62, -0.08);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 4.375), new THREE.MeshBasicMaterial({ map: tex, fog: false, color: '#f2e8da' })); face.position.set(0, 3.62, 0); P.add(face);
  for (const s of [-1.9, 1.9]) { cube(P, 0.14, 6.1, 0.14, '#3a3a38', s, 3.05, -0.1); for (let i = 0; i < 5; i++) cube(P, 0.06, 1.45, 0.06, '#3a3a38', s, 0.8 + i * 1.15, -0.28, 0.5); }
  for (const x of [-1.2, 0, 1.2]) { cube(P, 0.3, 0.14, 0.2, '#202020', x, 1.27, 0.35); A.sprite(scene, A.glowTex, V(1.62 + x, 1.62, -1.45), 1.0, '#ffe2a0', 0.55); }
  // banners of the state
  const bc = document.createElement('canvas'); bc.width = 256; bc.height = 768; { const g = bc.getContext('2d'); g.fillStyle = '#23703a'; g.beginPath(); g.moveTo(0, 0); g.lineTo(256, 0); g.lineTo(256, 768); g.lineTo(128, 690); g.lineTo(0, 768); g.fill(); g.fillStyle = '#d8b13a'; g.fillRect(14, 0, 12, 700); g.fillRect(230, 0, 12, 700);
    g.strokeStyle = '#efe0b4'; g.lineWidth = 14; g.beginPath(); for (let i = 0; i < 6; i++) { const q = i * Math.PI / 3 - Math.PI / 2; g[i ? 'lineTo' : 'moveTo'](128 + 92 * Math.cos(q), 250 + 92 * Math.sin(q)); } g.closePath(); g.stroke(); g.fillStyle = '#efe0b4'; g.beginPath(); for (let i = 0; i < 10; i++) { const q = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? 26 : 62; g[i ? 'lineTo' : 'moveTo'](128 + rr * Math.cos(q), 250 + rr * Math.sin(q)); } g.fill(); g.font = '900 170px "Arial Black"'; g.textAlign = 'center'; g.fillText('TM', 128, 520); }
  const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace;
  for (const [x, z, y] of [[-4.55, -1.9, 3.6], [-2.95, -2.7, 3.9], [4.55, -2.2, 3.55]]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 3.15, 6, 18), new THREE.MeshLambertMaterial({ map: bt, side: THREE.DoubleSide, transparent: true, alphaTest: 0.5 }));
    const a = b.geometry.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin(a.getX(i) * 5 + a.getY(i) * 1.6 + x) * 0.07); b.geometry.computeVertexNormals(); b.position.set(x, y, z); scene.add(b); cube(scene, 1.25, 0.07, 0.07, '#d8b13a', x, y + 1.6, z); cube(scene, 0.08, y + 1.6, 0.08, '#2a2018', x, (y + 1.6) / 2, z - 0.1); }
  // the militia: honour guard at attention on the ground and on the stage
  const guard = (x, y, z, ang, s = 10) => soldier(scene, x, z, ang, 'ak', { y, s, ex: { tg: 0, rc: 0 } });
  for (const [x, z, a] of [[-4.3, 1.9, 1.35], [-3.4, 2.2, 1.55], [3.0, 1.9, 1.75], [4.0, 1.6, 1.9]]) guard(x, 0, z, a, 9.6);
  for (const [x, z, a] of [[-3.55, -0.7, 1.4], [-2.65, -1.1, 1.5]]) guard(x, 1.27, z, a);
  // a tank of the militia and a technical behind the stage, gunships and bombers in the sky
  put(scene, 'kol', { x: -8.6, z: -7, ang: 1.15, s: 9 });
  put(scene, 'kol', { x: 9.6, z: -9, ang: 2.0, s: 9 });
  for (const [x, y, z, s] of [[-5.6, 7.3, -13, 10], [8.6, 8.2, -17, 10], [-12.5, 9.6, -24, 10]]) put(scene, 'dro', { x, y, z, ang: 1.25, s, mv: 100 });
  // the crowd in front: backs of the men, rifles and fists up
  const crowd = [[-2.7, 3.5, 1], [-1.9, 3.9, 1], [-0.8, 3.65, 0], [0.2, 4.05, 0], [1.05, 3.8, 0], [1.9, 4.0, 0], [2.8, 3.4, 1]];
  crowd.forEach(([x, z, up], i) => { const o = soldier(scene, x, z, -1.57 + R(-0.2, 0.2), 'ak', { y: (up && x < 0 ? -0.2 : -0.52) - (i % 3) * 0.05, ex: { tg: 0, rc: 0 } }); if (up) { const side = x < 0 ? 1 : 0; A.raise(o, side, [0.45, 1, side ? -0.5 : 0.5], [0.15, 1, side ? -0.1 : 0.1]); } });
  for (const [x, z, lean] of [[-9, -20, 0.38], [-3, -30, -0.2], [7, -26, 0.16], [13, -18, -0.4]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 0.12, 30, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#ffdca0', transparent: true, opacity: 0.055, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })); c.position.set(x - Math.sin(lean) * 15, Math.cos(lean) * 15, z); c.rotation.z = lean; scene.add(c); }
  // confetti
  for (let i = 0; i < 260; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.035), new THREE.MeshBasicMaterial({ color: ['#2c8a43', '#efe0b4', '#f2b640', '#ffffff'][i % 4], side: THREE.DoubleSide })); m.position.set(R(-5.5, 5.5), R(1.4, 6), R(-1.6, 3)); if (Math.abs(m.position.x + 1.2) < 0.5 && m.position.y < 3.2) m.position.y += 1.6; if (m.position.x > -0.2 && m.position.x < 3.4 && m.position.z > -1.8 && m.position.y < 2.7) m.position.x -= 3.9; m.rotation.set(R(0, 3), R(0, 3), R(0, 3)); scene.add(m); }
  for (let i = 0; i < 70; i++) A.sprite(scene, A.glowTex, V(R(-9, 9), R(0.4, 7), R(-12, -3)), R(0.05, 0.14), '#ffd890', 0.8);
  return { scene, cam: A.camera(V(-0.1, 1.55, 6.7), V(0.08, 3.06, 0), 40), grade: { tint: '#ff9a5a', tintA: 0.2, bloom: 0.26, vig: 0.5 } };
};
}
