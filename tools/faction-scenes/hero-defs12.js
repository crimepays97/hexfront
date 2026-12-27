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
