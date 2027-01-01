// hero-defs19.js - "No Man's Table" on Citadel, reel three: Nunca Voltar (freedom21-28). Kit and rules: hero-defs16.js. Ideas, places, camera and light by the AI.
const A = window.__api, { THREE, V, R } = A, H = window.__hero, SC = window.SCENES;
const { light, arm, hand, bend, lay, cloth, signTex, shot, column, burst, blaze, muzzle, bullets, dust2: dust, haze, embers, sunburst, rocketTrail, streak, spr, flameTex, smokeTex, pick } = H;
const { TERRA, NUNCA, KRASNY, FAMILIA, rod, noGun, cube, mesh, crate, money } = H;
const { clear, film, own, IDLE, AIM, F, grade, fires, tilt, kneelish, GOLD, EVE, NIGHT, MIAMI, flagOn, salute, bills, RED, PINK, GREEN } = H.K16;
const flagMan = (scene, Z, m, w = 2.6, h = 4.4) => flagOn(scene, m.group.position.clone().add(V(0.3, 1.2, 0)), h, w, 'freedom', RED, V(0.12, 1, 0.05), -Z.rel - 0.3);
const fist = (m) => { arm(m, 0, [0.15, 1, 0.1], [0, 1, 0]); return m; };

/* ================= Nunca Voltar: nothing to lose, everything to take ================= */
// 21: the Comandante speaks: on the bonnet of the old Swede, the camp listens
SC.freedom21 = async () => { own(NUNCA); const Z = await shot({ mood: { ...GOLD, hemi: ['#ffe6cc', '#8a6446', 1.5] }, from: [2690, 4400, 3.1], to: [2300, 4000, 2.6], fov: 46, sun: [2.2, 0.5], box: 50, at: 14 }), { scene } = Z;
  const car = Z.car('bsv', 0.7, 8.5, 0.25, { s: 16, w: '@freedom' }), cp = car.group.position, c = noGun(Z.man('com', cp.clone().add(V(0, 1.75, 0)).addScaledVector(Z.dir(0.25), 1.7), 0, -1.2, { ...IDLE, s: 16.5 })); fist(c); arm(c, 1, [0.5, -0.6, -0.4], [0.9, 0.2, 0.1]);
  for (let i = 0; i < 34; i++) { const d = 11.5 + (i % 6) * 1.8 + R(0, 0.6), u = 0.2 + ((i * 0.381) % 1) * 0.72, w = pick(['gue', 'gue', 'mol', 'rkt', 'rsn', 'gue', 'grb']), m = Z.man(w, u, d, 1.57 + (u - 0.7) * 0.5, { ...IDLE, s: 14, n: i + 2 }); if (i % 2) fist(noGun(m)); if (i % 8 === 2) flagMan(scene, Z, m); }
  flagOn(scene, cp.clone().addScaledVector(Z.dir(0.25), -2.2).add(V(0, 1.4, 0)), 6, 3.4, 'freedom', RED, V(0.05, 1, 0), -Z.rel + 0.2); Z.man('gur', 0.93, 24, 1.8, { ...IDLE, s: 13.5 }); Z.man('gur', 0.3, 26, 1.3, { ...IDLE, s: 13.5, n: 5 });
  haze(scene, Z.g(0, 24, 0), Z.g(1, 44, 6), 10, 16, '#ffd8a4', 0.07);
  return film(Z, { bloom: 0.26, lift: 'contrast(1.06)' }); };
// 22: scrap: what the others lose is what we fight with tomorrow
SC.freedom22 = async () => { own(NUNCA, KRASNY); const Z = await shot({ mood: EVE, from: [16720, 8640, 1.2], to: [16300, 9050, 4], fov: 46, sun: [-0.8, 0.28], sunI: 4, box: 50, at: 12 }), { scene } = Z, p = Z.g(0.54, 11);
  A.wreckOf(scene, 'zar', { x: p.x, y: p.y, z: p.z, ang: 0.5 + Z.rel, s: 15 }); blaze(scene, p.clone().add(V(1.5, 2.4, 0)), 1.6); column(scene, p.clone().add(V(0, 2, 0)), 40, 4, { glow: '#ff6a20', op: 0.4 });
  const w1 = noGun(Z.man('gue', 0.34, 8.2, 0.2, { ...IDLE, s: 14 })); arm(w1, 0, [0.9, 0.1, 0.2], [1, 0.1, -0.1]); arm(w1, 1, [0.9, 0.1, -0.2], [1, 0.1, 0.1]); bend(w1, { lean: 0.3 }); { const q = hand(w1, 0).lerp(hand(w1, 1), 0.5); H.sparks(scene, q.clone().addScaledVector(Z.dir(0.2), 0.5), 40, 0.6); light(scene, q, '#ffd080', 30, 10); }
  const w2 = noGun(Z.man('mol', 0.72, 7, 2.2, { ...IDLE, s: 14, mv: 50, t: 0.5 })); arm(w2, 0, [0.7, -0.5, 0.3], [0.9, -0.1, -0.2]); arm(w2, 1, [0.7, -0.5, -0.3], [0.9, -0.1, 0.2]); { const q = hand(w2, 0).lerp(hand(w2, 1), 0.5), m = cube(scene, 1.5, 0.08, 0.9, '#5c5a58', q.x, q.y, q.z); m.rotation.set(0.2, R(0, 3), 0.1); }
  const w3 = noGun(Z.man('gue', 0.5, 8.6, -1.2, { ...IDLE, n: 4 })); kneelish(w3); arm(w3, 0, [0.8, -0.3, 0.2], [0.9, -0.2, 0]); Z.man('rsn', 0.88, 10, 0.4, AIM); Z.car('tec', 0.14, 15, 0.5, { s: 14 });
  for (let i = 0; i < 40; i++) { const q = Z.g(R(0.25, 0.9), R(6, 13), 0), m = cube(scene, R(0.2, 1), R(0.03, 0.1), R(0.15, 0.6), pick(['#5c5a58', '#4a4642', '#6a5a4a', '#3a3836']), q.x, q.y + 0.05, q.z); m.rotation.set(R(-0.2, 0.2), R(0, 3), R(-0.2, 0.2)); }
  sunburst(scene, Z.pt(0.3, 0.3, 300), 34, '#ffc078', 0.8); embers(scene, Z.pt(0.3, 0.8, 6), Z.pt(0.9, 0.2, 18), 90);
  return film(Z, { bloom: 0.34, tint: '#ffb080', lift: 'brightness(1.06) contrast(1.06)' }); };
// 23: the lane burns: the bottle is already in the air
SC.freedom23 = async () => { own(NUNCA, KRASNY); const Z = await shot({ mood: { ...NIGHT, hemi: ['#b89888', '#3a2a26', 1.0] }, from: [5612, 2880, 1.2], to: [5560, 1800, 6], fov: 42, sun: [-2.2, 0.4], box: 40, at: 12 }), { scene } = Z;
  const m = noGun(Z.man('mol', 0.42, 5.6, -1.4, { ...IDLE, s: 15 })); arm(m, 0, [0.7, 0.75, 0.2], [0.9, 0.5, 0]); arm(m, 1, [0.4, -0.4, -0.7], [0.5, -0.8, -0.2]); bend(m, { lean: 0.2, twist: 0.3 });
  light(scene, m.group.position.clone().add(V(0, 3, 0)).addScaledVector(Z.dir(1.57), 3), '#ffb070', 26, 12); const a = hand(m, 0), t = Z.car('btr', 0.58, 30, 1.45, { s: 15, team: 1, mv: 40 }), tp = t.group.position.clone().add(V(0, 2.4, 0)); for (let i = 1; i < 14; i++) { const k = i / 26, q = a.clone().lerp(tp, k).add(V(0, Math.sin(k * 3.14) * 6, 0)); spr(scene, pick(flameTex), q, 0.5 + (i === 13 ? 0.9 : 0), '#ffb050', 0.25 + i * 0.05); if (i === 13) { const b = mesh(scene, new THREE.CylinderGeometry(0.09, 0.11, 0.42, 8), '#3a5a3a', q); b.rotation.z = 1.1; light(scene, q, '#ffa040', 40, 14); } }
  blaze(scene, tp.clone().add(V(-1, 0, 2)), 3); light(scene, tp.clone().add(V(0, 2, 5)), '#ff8a38', 200, 50); for (const [u, d] of [[0.3, 18], [0.8, 22], [0.5, 40]]) { const p = Z.g(u, d, 0.8); blaze(scene, p, 2.4); light(scene, p.clone().add(V(0, 3, 0)), '#ff8a38', 90, 30); }
  const g1 = Z.man('gue', 0.7, 7.5, -1.5, AIM); fires(scene, g1, -1.5 + Z.rel, { s: 0.8 }); const r = Z.man('rkt', 0.2, 8.5, -1.3, AIM); kneelish(r); Z.man('mol', 0.84, 11, -1.6, { ...IDLE, mv: 60 }); Z.man('rek0', 0.5, 34, 1.5, { team: 1 });
  embers(scene, Z.pt(0.1, 0.9, 5), Z.pt(1, 0.1, 30), 200);
  return film(Z, { bloom: 0.44, tint: '#ff9858', lift: 'brightness(1.12) contrast(1.08)' }, { gain: 1.1 }); };
// 24: over the dune: the Technicals fly, the flags stand straight in the wind
SC.freedom24 = async () => { own(NUNCA); const Z = await shot({ mood: GOLD, from: [2520, 6170, 0.9], keep: clear(2520, 6170, 300), to: [3200, 7300, 4.5], fov: 44, sun: [-1.0, 0.3], sunI: 4.2, box: 60, at: 16, roll: 0.06 }), { scene } = Z;
  const t1 = tilt(Z.car('tec', 0.5, 11, 1.25, { s: 15, mv: 110, h: 0.7 }), 0.16, -0.1); flagOn(scene, t1.group.position.clone().add(V(0, 2.2, 0)).addScaledVector(Z.dir(1.25), -1.8), 3.4, 2.6, 'freedom', RED, V(0.1, 1, 0), -Z.rel - 0.5);
  tilt(Z.car('tec', 0.22, 17, 1.4, { s: 14.5, mv: 110, h: 0.1 }), 0.04, 0.1); tilt(Z.car('tec', 0.8, 19, 1.1, { s: 14.5, mv: 110, h: 0.3 }), 0.08, -0.14); Z.car('pkr', 0.4, 34, 1.3, { s: 15, mv: 60 }); Z.car('tec', 0.66, 36, 1.3, { s: 14, mv: 110 });
  [[0.12, 24, 1.3], [0.9, 28, 1.3], [0.55, 42, 1.4]].forEach(([u, d, a], i) => Z.man('gur', u, d, a, { s: 13.5, mv: 200, step: i * 40, n: i + 3 }));
  for (const [u, d, r] of [[0.5, 15, 3.4], [0.24, 21, 3], [0.8, 23, 3], [0.4, 38, 4], [0.66, 40, 4]]) dust(scene, Z.g(u, d, 0.3), r, 18, '#ecc898', 0.32);
  for (let i = 0; i < 60; i++) { const q = Z.g(R(0.3, 0.7), R(8, 14), R(0.05, 1.2)), m = new THREE.Mesh(new THREE.DodecahedronGeometry(R(0.02, 0.08), 0), A.lam('#c8a478')); m.position.copy(q); scene.add(m); }
  sunburst(scene, Z.pt(0.68, 0.24, 300), 34, '#ffd8a0', 0.8); tilt(Z.fly('dhe', 0.14, 0.2, 50, 1.3, { s: 15 }), -0.12, -0.1);
  return film(Z, { bloom: 0.3, lift: 'contrast(1.06) saturate(1.04)' }); };
// 25: out of the field: the Panzerfaust waited until the tank was close enough to hear the crew
SC.freedom25 = async () => { own(NUNCA, TERRA); const Z = await shot({ mood: { ...GOLD, hemi: ['#ffeadc', '#86704e', 1.4] }, from: [13560, 3650, 1.0], to: [13221, 3927, 3], fov: 44, sun: [2.6, 0.45], box: 40, at: 12 }), { scene } = Z;
  const r = Z.man('rkt', 0.34, 5.4, -0.7, { ...AIM, s: 15 }); kneelish(r); const a = fires(scene, r, -0.7 + Z.rel, { n: 0, s: 1.4 }), t = Z.car('kol', 0.66, 19, 2.6, { s: 15.5, team: 1, mv: 60, ex: { ta: 0.6 } }), b = t.group.position.clone().add(V(0, 2.2, 0));
  rocketTrail(scene, a, a.clone().lerp(b, 0.72).add(V(0, 0.5, 0)), { r: 0.34, n: 60, bend: 0.02, col: '#fff0dc', op: 0.9 }); spr(scene, pick(flameTex), a.clone().lerp(b, 0.72).add(V(0, 0.5, 0)), 1.5, '#ffe0a0', 1); dust(scene, r.group.position.clone().addScaledVector(F(-0.7 + Z.rel), -2.4).add(V(0, 1.6, 0)), 2.6, 18, '#f0d8b8', 0.36);
  const g = Z.man('gue', 0.14, 7.5, -0.6, AIM); kneelish(g); fires(scene, g, -0.6 + Z.rel, { s: 0.8 }); Z.man('rsn', 0.5, 8, -0.5, AIM); Z.man('ak', 0.8, 23, 2.6, { team: 1, mv: 60 }); Z.man('ak', 0.9, 21, 2.7, { team: 1, mv: 60, t: 0.5 }); Z.car('hmr', 0.92, 34, 2.7, { s: 14, team: 1 });
  haze(scene, Z.g(0, 24, 0), Z.g(1, 44, 6), 10, 16, '#ffe0b0', 0.07);
  return film(Z, { bloom: 0.26, lift: 'contrast(1.06)' }); };
// 26: the Planierpanzer does not knock: through the cars, through the street, the Panzerkarre behind it
SC.freedom26 = async () => { own(NUNCA, TERRA); const Z = await shot({ mood: EVE, from: [12860, 6245, 1.3], keep: clear(12860, 6245, 200), to: [13850, 6200, 6], fov: 44, sun: [2.3, 0.4], sunI: 4.2, box: 50, at: 14, roll: -0.05 }), { scene } = Z;
  const p = Z.car('plz', 0.52, 12, 1.45, { s: 16, mv: 60, ex: { ta: 0.2 } }), pp = p.group.position; Z.car('pkr', 0.26, 26, 1.5, { s: 15, mv: 60 }); Z.car('tec', 0.78, 30, 1.6, { s: 14, mv: 110 });
  for (const [dx, a, k] of [[-3.4, 0.6, 'hmr'], [3.6, 2.4, 'hmr']]) { const q = pp.clone().addScaledVector(Z.dir(0), dx).addScaledVector(Z.dir(1.57), 3.4), w = A.wreckOf(scene, k, { x: q.x, y: q.y + 0.5, z: q.z, ang: a + Z.rel, s: 14 }); if (w?.rotation) w.rotation.z = dx < 0 ? 0.5 : -0.4; H.sparks(scene, q.clone().add(V(-dx * 0.4, 1.2, 0)), 50, 1); }
  [['gue', 0.14, 8, 1.4], ['mol', 0.86, 9, 1.6], ['gue', 0.93, 13, 1.6], ['rkt', 0.08, 14, 1.5]].forEach(([w, u, d, a], i) => { const m = Z.man(w, u, d, a, { mv: 110, t: i * 0.5, ...AIM }); if (i % 2 === 0) fires(scene, m, a + Z.rel, { s: 0.8 }); });
  flagOn(scene, pp.clone().add(V(0, 3, 0)).addScaledVector(Z.dir(1.45), -2), 3.6, 2.8, 'freedom', RED, V(0.1, 1, 0), -Z.rel - 0.4); dust(scene, Z.g(0.5, 16, 0.4), 4, 24, '#e8b890', 0.3); for (let i = 0; i < 60; i++) { const q = pp.clone().add(V(R(-5, 5), R(0.1, 2.6), R(-1, 5))), m = new THREE.Mesh(new THREE.DodecahedronGeometry(R(0.03, 0.14), 0), A.lam(pick(['#4a4642', '#6a5a4a', '#8a7658']))); m.position.copy(q); scene.add(m); }
  light(scene, Z.g(0.5, 6, 4), '#ffd0a0', 260, 40); light(scene, Z.g(0.3, 10, 6), '#ffc090', 160, 40); column(scene, Z.g(0.2, 60), 50, 6, { glow: '#ff7a2a' }); embers(scene, Z.pt(0.1, 0.9, 5), Z.pt(1, 0.1, 24), 90);
  return film(Z, { bloom: 0.34, tint: '#ffb080', lift: 'brightness(1.06) contrast(1.07)' }, { gain: 1.25 }); };
// 27: built in a barn, flown to the citadel: the home-made helicopters under the great rock
SC.freedom27 = async () => { own(NUNCA); const Z = await shot({ mood: EVE, from: [10040, 2230, 1.5], keep: clear(10040, 2230, 260), to: [10000, 900, 34], fov: 56, sun: [-1.57, 0.3], sunI: 4.2, box: 50, at: 12 }), { scene } = Z;
  tilt(Z.fly('dhe', 0.46, 0.4, 17, 0.9, { s: 16 }), -0.12, 0.16); tilt(Z.fly('dhe', 0.78, 0.26, 36, 1.1, { s: 15 }), -0.1, 0.1); tilt(Z.fly('dhe', 0.2, 0.22, 52, 1.0, { s: 15 }), -0.1, -0.08);
  const w = noGun(Z.man('gue', 0.66, 22, -1.3, { ...IDLE, s: 15, h: 0 })); fist(w); const f = Z.man('gue', 0.8, 25, -1.5, { ...IDLE }); flagMan(scene, Z, f, 3, 5); Z.man('rsn', 0.56, 27, -1.4, IDLE); fist(noGun(Z.man('mol', 0.9, 28, -1.6, IDLE)));
  sunburst(scene, Z.pt(0.5, 0.14, 300), 40, '#ffc078', 0.8); haze(scene, Z.g(0, 40, 6), Z.g(1, 80, 30), 16, 24, '#ffb070', 0.1);
  return film(Z, { bloom: 0.34, tint: '#ffb080', lift: 'brightness(1.08) contrast(1.06)' }); };
// 28: the camp at night: tomorrow the city, tonight the fire
SC.freedom28 = async () => { own(NUNCA); const Z = await shot({ mood: { ...NIGHT, hemi: ['#a89080', '#2c2220', 0.9] }, from: [17330, 5640, 1.2], to: [17720, 6020, 3], fov: 46, sun: [-2.4, 0.5], box: 40, at: 10 }), { scene } = Z, c = Z.g(0.52, 8);
  blaze(scene, c.clone().add(V(0, 0.3, 0)), 1.3); light(scene, c.clone().add(V(0, 1.6, 0)), '#ff9a48', 120, 30); for (let i = 0; i < 7; i++) { const a = i * 0.9, m = cube(scene, 1.2, 0.16, 0.16, '#3a2a20', c.x + Math.cos(a) * 0.3, c.y + 0.15, c.z + Math.sin(a) * 0.3); m.rotation.set(0, a, 0.3); }
  [[-2.6, 0.6, 'gue'], [-1.6, -2, 'mol'], [2.4, 0.9, 'gue'], [1.7, -1.9, 'rsn'], [0.2, -2.8, 'rkt']].forEach(([x, z, w], i) => { const q = c.clone().addScaledVector(Z.dir(0), x).addScaledVector(Z.dir(1.57), z), m = noGun(Z.man(w, q, 0, 0, { ...IDLE, s: 14, n: i + 2 })); m.group.rotation.y = -(Math.atan2(c.z - q.z, c.x - q.x)); m.group.updateMatrixWorld(true); kneelish(m); if (i === 2) { arm(m, 0, [0.8, 0.2, 0.2], [0.6, 0.7, -0.3]); } });
  const co = noGun(Z.man('com', c.clone().addScaledVector(Z.dir(0), 3.9).addScaledVector(Z.dir(1.57), -1.6), 0, 2.7, { ...IDLE, s: 15 })); arm(co, 0, [0.6, -0.6, 0.2], [0.9, 0.2, -0.2]); { const q = co.group.position.clone().addScaledVector(Z.dir(2.7), 1.5); crate(scene, q.x, q.y, q.z, 1, 0.4); const m = cube(scene, 1.2, 0.02, 0.9, '#d8c8a0', q.x, q.y + 1.12, q.z); m.rotation.y = 0.4; light(scene, q.clone().add(V(0, 2, 0)), '#ffd090', 16, 8); }
  Z.car('bsv', 0.14, 14, 0.5, { s: 15, w: '@freedom' }); Z.man('gur', 0.9, 14, 2.4, { ...IDLE, s: 13.5 }); flagOn(scene, Z.g(0.3, 12), 7, 3.2, 'freedom', RED, V(0.03, 1, 0), -Z.rel + 0.2); embers(scene, c.clone().add(V(-1, 0.5, -1)), c.clone().add(V(1.5, 9, 1)), 80);
  return film(Z, { bloom: 0.44, tint: '#ff9858', lift: 'brightness(1.16) contrast(1.08)' }, { gain: 1.15 }); };

/* ================= all four: the group picture (Bene 02.01.2027) ================= */
// aegis34: the cast photo: every faction and its VIP in front of the great stairs of the citadel. Order, poses and light by the AI.
SC.aegis34 = async () => { const Z = await shot({ mood: { ...GOLD, hemi: ['#ffe8d0', '#8a6a4c', 1.6] }, from: [10000, 2215, 2.7], keep: clear(10000, 2215, 280), to: [10000, 900, 9], fov: 60, sun: [2.0, 0.5], sunI: 3.6, box: 60, at: 12 }), { scene } = Z;
  const G = [
    { c: TERRA, u: 0.32, vip: 'prs', men: ['ak', 'gl', 'snp', 'jav', 'ak', 'ak'], car: 'kol', air: 'dro', fl: ['aegis', GREEN, '#c8c8c8'], w: '@aegis' },
    { c: FAMILIA, u: 0.48, vip: 'bos', men: ['sic', 'uzi0', 'smu', 'erp', 'fco', 'uzi3'], car: 'shm', air: 'hal', fl: ['cartel', PINK, '#3a2c20'], w: '' },
    { c: KRASNY, u: 0.64, vip: 'oba', men: ['eli', 'rek0', 'flame', 'rpg', 'snk', 'rek2'], car: 'zar', air: 'vos', fl: ['krasny', '#a3201a', '#c9a040'], w: '@krasny' },
    { c: NUNCA, u: 0.8, vip: 'com', men: ['gue', 'mol', 'rkt', 'rsn', 'gue', 'grb'], car: 'pkr', air: 'dhe', fl: ['freedom', RED, '#3a2c20'], w: '@freedom' }];
  G.forEach((g, k) => { own(g.c);
    const v = noGun(Z.man(g.vip, g.u, 9.2, 1.57, { ...IDLE, s: 15.5 })); if (k === 0) { arm(v, 0, [0.5, 0.8, 0.3], [0.1, 1, -0.2]); } else if (k === 3) fist(v); else if (k === 1) { arm(v, 0, [0.6, -0.5, 0.5], [0.2, 0.3, -0.9]); arm(v, 1, [0.6, -0.5, -0.5], [0.2, 0.3, 0.9]); } else arm(v, 1, [0.3, -0.8, -0.5], [0.1, -0.4, 0.9]);
    g.men.forEach((w, i) => { const row = i < 2 ? 0 : 1, n = row ? 4 : 2, j = row ? i - 2 : i, du = row ? (j - 1.5) * 0.036 : (j ? 0.05 : -0.05), m = Z.man(w, g.u + du, row ? 12.6 : 10.6, 1.57 + (0.5 - g.u - du) * 0.3, { ...IDLE, s: 14.5, n: k * 7 + i + 2 }); if (row === 0 && j === 0 && k === 0) salute(noGun(m)); if (k === 3 && i === 4) fist(noGun(m)); });
    flagOn(scene, Z.g(g.u - 0.03, 14.5), 8, 3.6, g.fl[0], g.fl[1], V(0, 1, 0), -Z.rel + 0.25, g.fl[2]);
    Z.car('bsv', g.u + (k < 2 ? -0.02 : 0.02), 19, k < 2 ? 1.1 : 2.0, { s: 15, ...(g.w ? { w: g.w } : {}) });
    tilt(Z.fly(g.air, 0.2 + k * 0.2, 0.2 + (k % 2) * 0.07, 46 + k * 6, k < 2 ? 0.8 : 2.3, { s: 15 }), -0.08, k < 2 ? 0.08 : -0.08); });
  { const ROW = [[TERRA, ['ak', 'gl', 'snp', 'jav', 'ak', 'gl', 'ak']], [FAMILIA, ['uzi0', 'uzi4', 'sic', 'smu', 'erp', 'uzi7', 'fco']], [KRASNY, ['rek0', 'flame', 'rpg', 'rek1', 'snk', 'eli', 'rek3']], [NUNCA, ['gue', 'mol', 'rkt', 'rsn', 'grb', 'gue', 'mol']]], TOP = window.__top ?? 1708; let n = 0;
    for (const [c, ws] of ROW) { own(c); for (const w of ws) { const x = 9545 + n * 33.7 + R(-5, 5), p = Z.S.P(x, TOP + R(-4, 4), 0), m = noGun(Z.man(w, p, 0, 1.57 + R(-0.15, 0.15), { ...IDLE, s: 27, n: n + 40 })); bend(m, { hips: [1.95, 1.8], knees: [2.1, 1.9], out: 0.22, sink: 1.7 }); m.group.updateMatrixWorld(true);
      const k = n % 3; if (k !== 1) arm(m, 0, [0.5 + R(-0.15, 0.15), 0.8, 0.3], [0.1 + R(-0.3, 0.3), 1, -0.2]); if (k !== 0) arm(m, 1, [0.5 + R(-0.15, 0.15), 0.8, -0.3], [0.1 + R(-0.3, 0.3), 1, 0.2]); m.group.updateMatrixWorld(true); n++; } } }
  own(NUNCA); Z.car('pkr', 0.96, 14, 2.2, { s: 15 });
  haze(scene, Z.g(0, 40, 4), Z.g(1, 80, 26), 14, 24, '#ffd8a4', 0.08); sunburst(scene, Z.pt(0.5, 0.1, 300), 34, '#ffd8a0', 0.5);
  return film(Z, { bloom: 0.26, lift: 'contrast(1.06)' }, { gain: 1.1 }); };
