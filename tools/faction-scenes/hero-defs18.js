// hero-defs18.js - "No Man's Table" on Citadel, reel two: Krasny Vektor (krasny21-28). Kit and rules: hero-defs16.js. Ideas, places, camera and light by the AI.
const A = window.__api, { THREE, V, R } = A, H = window.__hero, SC = window.SCENES;
const { light, arm, hand, bend, lay, cloth, signTex, shot, column, burst, blaze, muzzle, bullets, dust2: dust, haze, embers, sunburst, rocketTrail, streak, spr, flameTex, smokeTex, pick } = H;
const { TERRA, NUNCA, KRASNY, FAMILIA, rod, noGun, cube, mesh, crate, money } = H;
const { clear, film, own, IDLE, AIM, F, grade, fires, tilt, kneelish, GOLD, EVE, NIGHT, MIAMI, flagOn, salute, bills, RED, PINK, GREEN } = H.K16;
const KRED = '#a3201a';
/** Fire of a flame thrower from a point along a direction. */
const jet = (scene, p, d, len, s = 1) => { for (let i = 0; i < 26; i++) { const t = i / 26, q = p.clone().addScaledVector(d, t * len).add(V(R(-1, 1) * t * s, R(-0.2, 1.4) * t * s + t * t * 0.8, R(-1, 1) * t * s)); spr(scene, pick(flameTex), q, (0.8 + t * 3.6) * s, t < 0.3 ? '#fff0c0' : t < 0.7 ? '#ffaa3c' : '#ff6a20', 0.9 - t * 0.35); } light(scene, p.clone().addScaledVector(d, len * 0.5).add(V(0, 1.5, 0)), '#ff9a40', 90 * s, 34); light(scene, p.clone().addScaledVector(d, len).add(V(0, 1.5, 0)), '#ff7a30', 60 * s, 28); };

/* ================= Krasny Vektor: oil, steel and more of both ================= */
// 21: the oil baron: the armoured car has stopped, he looks at what is his, the tanks wait
SC.krasny21 = async () => { own(KRASNY); const Z = await shot({ mood: { ...GOLD, hemi: ['#ffe6cc', '#8a6446', 1.4] }, from: [14130, 2600, 1.6], keep: clear(14130, 2600, 260), to: [14100, 1200, 5], fov: 44, sun: [2.3, 0.5], box: 50, at: 14 }), { scene } = Z;
  Z.car('bsv', 0.3, 14.5, 0.3, { s: 15, w: '@krasny' }); const b = noGun(Z.man('oba', 0.53, 9.4, 1.3, { ...IDLE, s: 15 })); arm(b, 0, [0.4, 0.5, 0.5], [0.1, 0.95, -0.5]); arm(b, 1, [0.2, -0.9, -0.5], [0.1, -0.5, 0.8]);
  [['eli', 0.66, 10, 0.8], ['eli', 0.78, 12.5, 0.2], ['eli', 0.16, 11, 2.5], ['eli', 0.6, 14.5, 2.0], ['eli', 0.45, 17, -2.2]].forEach(([w, u, d, a], i) => Z.man(w, u, d, a, { ...IDLE, n: i + 2 }));
  Z.car('zar', 0.86, 22, 2.8, { s: 15 }); Z.car('zar', 0.98, 32, 2.8, { s: 15 }); Z.car('btr', 0.1, 24, 0.2, { s: 15 }); for (const [u, d] of [[0.44, 20], [0.7, 19]]) flagOn(scene, Z.g(u, d), 7, 3, 'krasny', KRED, V(0, 1, 0), -Z.rel + 0.2, '#c9a040');
  tilt(Z.fly('vos', 0.3, 0.16, 60, 0.3, { s: 15 }), -0.08, 0.1); haze(scene, Z.g(0, 24, 0), Z.g(1, 44, 6), 10, 16, '#ffd8a4', 0.07);
  return film(Z, { bloom: 0.24, lift: 'contrast(1.05)' }); };
// 22: K2-Volga: the night turns to day over the dunes
SC.krasny22 = async () => { own(KRASNY); const Z = await shot({ mood: { ...NIGHT, hemi: ['#c09a88', '#3a2a26', 1.0] }, from: [17080, 7700, 1.3], to: [17850, 8500, 22], fov: 50, sun: [-2.2, 0.4], box: 60, at: 20 }), { scene } = Z;
  const v = Z.car('vol', 0.6, 24, 2.8, { s: 15, ex: { er: 1 } }), p = v.group.position.clone().add(V(0, 5, 0)).addScaledVector(Z.dir(2.8), -3), e = Z.pt(0.5, -0.1, 40);
  rocketTrail(scene, p, e, { r: 1.5, n: 120, bend: 0.03, col: '#ffe0b8', op: 0.9 }); for (let i = 0; i < 9; i++) spr(scene, pick(flameTex), p.clone().lerp(e, 0.02 + i * 0.03), 7 - i * 0.5, i < 3 ? '#fff0c8' : '#ff9a3c', 0.95); light(scene, p.clone().add(V(0, 4, 3)), '#ffb060', 500, 120); light(scene, p.clone().add(V(-6, 2, 8)), '#ff8a40', 160, 60);
  for (let i = 0; i < 5; i++) dust(scene, p.clone().add(V(R(-7, 7), -4.4, R(-4, 4))), 5, 12, '#f0b080', 0.26); Z.car('vol', 0.18, 40, 2.8, { s: 15 }); Z.car('tgr', 0.9, 16, -2.6, { s: 14 });
  light(scene, Z.g(0.3, 5, 3), '#ffb070', 40, 16); const c1 = noGun(Z.man('eli', 0.3, 7, 0.5, { ...IDLE, s: 14 })); arm(c1, 0, [0.5, 0.8, 0.2], [-0.3, 0.9, -0.4]); bend(c1, { lean: -0.1 }); const c2 = noGun(Z.man('rek0', 0.42, 9.5, 0.4, { ...IDLE })); kneelish(c2); arm(c2, 0, [0.2, 0.55, 0.8], [-0.3, 0.8, -0.6]); arm(c2, 1, [0.2, 0.55, -0.8], [-0.3, 0.8, 0.6]); Z.man('rek1', 0.16, 10, 0.3, { ...IDLE });
  embers(scene, Z.pt(0.2, 0.8, 8), Z.pt(0.9, 0.1, 30), 140);
  return film(Z, { bloom: 0.44, tint: '#ffa868', lift: 'brightness(1.12) contrast(1.08)' }, { gain: 1.1 }); };
// 23: the Lobster clears the bazaar street, the Scorchers walk beside it
SC.krasny23 = async () => { own(KRASNY, NUNCA); const Z = await shot({ mood: EVE, from: [6000, 3330, 1.3], to: [6160, 2600, 5], fov: 50, sun: [-2.6, 0.34], sunI: 3.6, box: 50, at: 14 }), { scene } = Z;
  const l = Z.car('lob', 0.36, 12, 0.12, { s: 15, mv: 40, ex: { ta: 0.1 } }), p = l.group.position.clone().add(V(0, 2.5, 0)).addScaledVector(Z.dir(0.2), 4.2); jet(scene, p, F(0.2 + Z.rel, 0.04), 22, 1.5);
  const s1 = Z.man('flame', 0.3, 6.6, 0.25, { ...AIM, s: 14, mv: 40 }); jet(scene, fires(scene, s1, 0.25 + Z.rel, { n: 0, s: 0.6 }), F(0.25 + Z.rel, 0.05), 9, 0.7); const s2 = Z.man('flame', 0.16, 9.5, 0.1, { ...AIM, mv: 40, t: 0.6 }); Z.man('rpg', 0.07, 13, 0.2, { ...IDLE, mv: 40 });
  for (const [u, d] of [[0.8, 12], [0.93, 15], [0.7, 18]]) { blaze(scene, Z.g(u, d, 0.6), 2.2); } column(scene, Z.g(0.86, 20), 40, 6, { glow: '#ff6a20' }); Z.man('gue', 0.9, 21, 2.9, { team: 1, mv: 120, t: 0.3 }); Z.man('mol', 0.97, 24, 2.8, { team: 1, mv: 120, t: 0.8 });
  embers(scene, Z.pt(0.3, 0.8, 6), Z.pt(1, 0.1, 24), 160);
  return film(Z, { bloom: 0.4, tint: '#ff9c60', lift: 'brightness(1.08) contrast(1.07)' }); };
// 24: the column at the radio mast: BTR after BTR, the Vostoks above
SC.krasny24 = async () => { own(KRASNY); const Z = await shot({ mood: { ...GOLD, hemi: ['#ffe6cc', '#8a6446', 1.3] }, from: [9290, 5400, 4.2], keep: clear(9290, 5400, 200), to: [10150, 5650, 13], fov: 48, sun: [2.2, 0.5], sunI: 4, box: 60, at: 18 }), { scene } = Z;
  Z.car('btr', 0.56, 13, 1.2, { s: 15.5, mv: 60, ex: { ta: 0.5 } }); Z.car('tgr', 0.26, 17, 1.25, { s: 14.5, mv: 80 }); Z.car('btr', 0.74, 28, 1.35, { s: 15, mv: 60 }); Z.car('bab', 0.5, 42, 1.4, { s: 15, mv: 60 }); Z.car('btr', 0.88, 44, 1.4, { s: 15, mv: 60 });
  [['eli', 0.8, 8, 1.3], ['rek2', 0.9, 10.5, 1.4], ['rek3', 0.72, 12, 1.2], ['rpg', 0.36, 10, 1.2], ['rek0', 0.96, 14, 1.4]].forEach(([w, u, d, a], i) => Z.man(w, u, d, a, { mv: 60, t: i * 0.45, ...IDLE,  }));
  tilt(Z.fly('vos', 0.22, 0.2, 40, 1.1, { s: 15 }), -0.12, -0.14); tilt(Z.fly('vos', 0.72, 0.14, 62, 1.3, { s: 15 }), -0.1, 0.12); for (const [u, d] of [[0.56, 18], [0.27, 21], [0.74, 32]]) dust(scene, Z.g(u, d, 0.3), 3, 14, '#e8c8a0', 0.28);
  haze(scene, Z.g(0, 40, 0), Z.g(1, 70, 8), 14, 22, '#ffd8a4', 0.09);
  return film(Z, { bloom: 0.28, lift: 'contrast(1.06)' }, { gain: 1.15 }); };
// 25: scorched earth: the Scorchers walk through the palm grove at night
SC.krasny25 = async () => { own(KRASNY); const Z = await shot({ mood: { ...NIGHT, hemi: ['#b89080', '#3a2a26', 0.9] }, from: [17700, 1480, 1.3], to: [17250, 2060, 6], fov: 46, sun: [-1.9, 0.4], box: 50, at: 14 }), { scene } = Z;
  [[0.5, 7, 1.4, 1], [0.24, 10, 1.25, 0.8], [0.78, 10.5, 1.6, 0.8], [0.4, 15, 1.4, 0], [0.64, 17, 1.5, 0]].forEach(([u, d, a, f], i) => { const m = Z.man('flame', u, d, a, { ...AIM, s: 14.5, mv: 40, t: i * 0.5 }); if (f && i) jet(scene, fires(scene, m, a + Z.rel + (i === 1 ? 0.9 : -0.9), { n: 0, s: 0.5 }), F(a + Z.rel + (i === 1 ? 0.9 : -0.9), 0.1), 8, 0.7); });
  for (const [u, d, s] of [[0.12, 18, 3], [0.9, 19, 3.4], [0.3, 26, 4], [0.7, 28, 4], [0.5, 36, 5], [0.05, 30, 4], [0.96, 34, 4]]) { const p = Z.g(u, d, 1); blaze(scene, p, s); for (let k = 0; k < 4; k++) spr(scene, pick(flameTex), p.clone().add(V(R(-1, 1), 3 + k * 2.2, R(-1, 1))), 5 - k * 0.6, k < 2 ? '#ffc060' : '#ff7a28', 0.8); light(scene, p.clone().add(V(0, 4, 0)), '#ff8a38', 110, 40); column(scene, p, 44, 5, { glow: '#ff6a20', col: '#241a16', top: '#54403a', op: 0.4 }); }
  Z.car('lob', 0.5, 44, 1.5, { s: 15 }); embers(scene, Z.pt(0, 0.9, 5), Z.pt(1, 0.05, 30), 260);
  return film(Z, { bloom: 0.46, tint: '#ff9050', lift: 'brightness(1.1) contrast(1.08)' }, { gain: 1.05 }); };
// 26: the wave: nobody counted the recruits, nobody will
SC.krasny26 = async () => { own(KRASNY, TERRA); const Z = await shot({ mood: { ...EVE, hemi: ['#ffd8bc', '#8a5e48', 1.5] }, from: [3330, 5128, 0.95], to: [1800, 5000, 5], fov: 44, sun: [-1.3, 0.28], sunI: 4.2, box: 60, at: 18 }), { scene } = Z;
  for (let i = 0; i < 64; i++) { const d = 6.5 + Math.pow(i / 64, 1.3) * 46 + R(0, 2), u = 0.5 + (((i * 0.618) % 1) - 0.5) * (0.9 + d * 0.012), a = 1.57 + R(-0.12, 0.12), w = i % 9 === 4 ? 'rpg' : i % 13 === 6 ? 'eli' : 'rek' + (i % 4), m = Z.man(w, u, d, a, { s: 14, mv: 110, step: i * 7, t: R(0, 2), n: (i % 30) + 1, ex: { tg: i % 3 ? 0 : 1, rc: 0.2 },  }); if (i % 6 === 0 && d < 30) fires(scene, m, a + Z.rel, { s: 0.7, light: i < 12, n: 1 }); if (i % 16 === 3) { const q = m.group.position.clone(); flagOn(scene, q.clone().add(V(0.3, 1.2, 0)), 4.2, 2.6, 'krasny', KRED, V(0.12, 1, 0), -Z.rel - 0.3); } }
  Z.car('zar', 0.2, 34, 1.5, { s: 15, mv: 60 }); Z.car('zar', 0.8, 38, 1.6, { s: 15, mv: 60 }); Z.car('btr', 0.5, 50, 1.57, { s: 15, mv: 60 }); tilt(Z.fly('vos', 0.7, 0.18, 60, 1.5, { s: 15 }), -0.14, 0.1);
  for (let i = 0; i < 16; i++) dust(scene, Z.g(R(0.05, 0.95), R(10, 44), 0.2), 2, 6, '#e8b890', 0.26); burst(scene, Z.g(0.14, 16, 0.6), 3.4); burst(scene, Z.g(0.88, 22, 0.6), 4); burst(scene, Z.g(0.62, 30, 0.6), 3.4, { light: 0.5 });
  sunburst(scene, Z.pt(0.44, 0.27, 300), 36, '#ffc078', 0.85); embers(scene, Z.pt(0, 0.9, 5), Z.pt(1, 0.1, 30), 80);
  return film(Z, { bloom: 0.34, tint: '#ffb080', lift: 'brightness(1.06) contrast(1.06)' }); };
// 27: the hunter: the Ochotnik alone in front of the butte, the last light on the fur cap
SC.krasny27 = async () => { own(KRASNY); const Z = await shot({ mood: EVE, from: [17480, 3760, 1.7], keep: clear(17480, 3760, 260), to: [18050, 3350, 0.6], fov: 42, sun: [-1.3, 0.22], sunI: 4.4, box: 40, at: 8 }), { scene } = Z;
  const h = Z.man('snk', 0.6, 6.4, 2.75, { ...AIM, s: 15 }); kneelish(h); Z.man('snk', 0.84, 12, 2.8, { ...IDLE, mv: 40 }); Z.car('tgr', 0.95, 22, 2.7, { s: 14 });
  for (let i = 0; i < 26; i++) { const q = Z.g(R(0.4, 0.95), R(3.5, 9), 0), m = new THREE.Mesh(new THREE.DodecahedronGeometry(R(0.08, 0.5), 0), A.lam(pick(['#8a6a50', '#6a5040', '#a08060']))); m.position.copy(q).add(V(0, 0.1, 0)); m.castShadow = true; scene.add(m); }
  sunburst(scene, Z.pt(0.36, 0.36, 300), 40, '#ffb878', 0.9); haze(scene, Z.g(0, 30, 0), Z.g(1, 60, 6), 12, 22, '#ffb070', 0.1); tilt(Z.fly('vos', 0.2, 0.2, 80, 0.2, { s: 15 }), -0.08, 0.06);
  return film(Z, { bloom: 0.36, tint: '#ffb080', lift: 'brightness(1.06) contrast(1.06)' }); };
// 28: the harbour is ours: the flag on the boiler house, the Tigr on the quay, the oil rolls
SC.krasny28 = async () => { own(KRASNY); const Z = await shot({ mood: { ...GOLD, hemi: ['#ffe6cc', '#8a6446', 1.4] }, from: [9540, 9350, 1.7], keep: clear(9540, 9350, 330), to: [10060, 8880, 8], fov: 50, sun: [2.6, 0.45], sunI: 4, box: 50, at: 14 }), { scene, S } = Z;
  Z.car('tgr', 0.62, 12, 0.6, { s: 15 }); flagOn(scene, Z.g(0.3, 15), 7, 3, 'krasny', KRED, V(0, 1, 0), -Z.rel + 0.2, '#c9a040'); flagOn(scene, Z.g(0.88, 17), 7, 3, 'krasny', KRED, V(0, 1, 0), -Z.rel + 0.2, '#c9a040'); const o = noGun(Z.man('eli', 0.42, 6.4, 1.0, { ...IDLE, s: 15 })); arm(o, 0, [1, 0.45, 0.1], [1, 0.4, 0]); Z.man('eli', 0.28, 8, 2.4, AIM); Z.man('rek0', 0.8, 8, 0.5, { ...IDLE });
  for (let i = 0; i < 3; i++) { const w = noGun(Z.man('rek1', 0.5 + i * 0.12, 15 + i * 1.5, 0.1, { ...IDLE, mv: 40, t: i * 0.7 })); arm(w, 0, [0.9, -0.4, 0.2], [1, 0, 0]); arm(w, 1, [0.9, -0.4, -0.2], [1, 0, 0]); bend(w, { lean: 0.25 }); const q = w.group.position.clone().addScaledVector(Z.dir(0.1), 1.5).add(V(0, 0.75, 0)), b = mesh(scene, new THREE.CylinderGeometry(0.75, 0.75, 1.2, 18), i % 2 ? '#2a4a7a' : '#7a2a22', q); b.quaternion.setFromUnitVectors(V(0, 1, 0), Z.dir(1.67)); }
  { const f = cloth(9, 14, signTex('krasny', KRED, 512, 800, 380), 0.2, 1.2, 0), p = S.P(10060, 8880, 30); f.position.copy(p).addScaledVector(Z.dir(0), -4.5).addScaledVector(Z.dir(1.57), 4); f.rotation.y = -Z.rel; scene.add(f); }
  tilt(Z.fly('vos', 0.8, 0.2, 50, 2.6, { s: 15 }), -0.1, -0.1); tilt(Z.fly('vos', 0.94, 0.14, 74, 2.6, { s: 15 }), -0.1, -0.08); haze(scene, Z.g(0, 30, 0), Z.g(1, 60, 8), 12, 20, '#ffd8a4', 0.08);
  return film(Z, { bloom: 0.26, lift: 'contrast(1.05)' }); };
