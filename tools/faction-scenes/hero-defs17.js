// hero-defs17.js - "No Man's Table" on Citadel, reel one: Terra Magnum (aegis26-33) and La Familia (cartel31-38). Kit and rules: hero-defs16.js. Ideas, places, camera and light by the AI.
const A = window.__api, { THREE, V, R } = A, H = window.__hero, SC = window.SCENES;
const { light, arm, hand, bend, lay, cloth, signTex, shot, column, burst, blaze, muzzle, bullets, dust2: dust, haze, embers, sunburst, rocketTrail, streak, spr, flameTex, smokeTex, pick } = H;
const { TERRA, NUNCA, KRASNY, FAMILIA, rod, noGun, cube, mesh, crate, money } = H;
const { clear, film, own, IDLE, AIM, F, grade, fires, tilt, kneelish, GOLD, EVE, NIGHT, MIAMI, flagOn, salute, bills, PINK, GREEN } = H.K16;

/* ================= Terra Magnum: order, technology, every arm at once ================= */
// 26: the motorcade: the state limousine on the boulevard of the new town, the escort around it, the street lined
SC.aegis26 = async () => { own(TERRA); const Z = await shot({ mood: { ...GOLD, hemi: ['#ffeadc', '#8a6446', 1.3] }, from: [14000, 8700, 1.9], to: [14000, 7300, 3], fov: 32, sun: [1.62, 0.95], sunI: 4.4, box: 70, at: 26 }), { scene } = Z; for (const d of [8, 16, 26, 40]) light(scene, Z.g(0.5, d, 7), '#ffe0b8', 70, 60);
  Z.car('bsv', 0.52, 17, 1.42, { s: 15, mv: 60, w: '@aegis' }); Z.car('hmr', 0.36, 30, 1.5, { s: 14, mv: 60 }); Z.car('hmr', 0.66, 34, 1.55, { s: 14, mv: 60 }); Z.car('kol', 0.5, 56, 1.57, { s: 15, mv: 60 });
  for (let i = 0; i < 7; i++) { salute(noGun(Z.man('ak', 0.24 - i * 0.012 + i * i * 0.004, 11 + i * 5, 0.1, { ...IDLE, n: i + 1 }))); salute(noGun(Z.man('ak', 0.8 - i * 0.03, 10 + i * 5, 3.0, { ...IDLE, n: i + 9 }))); }
  for (const [u, d] of [[0.75, 19], [0.71, 42]]) flagOn(scene, Z.g(u, d), 5, 2.6, 'aegis', GREEN, V(0, 1, 0), -Z.rel + 0.2, '#c8c8c8');
  tilt(Z.fly('dro', 0.3, 0.2, 44, 1.45, { s: 15 }), -0.1, -0.12); tilt(Z.fly('dro', 0.74, 0.16, 60, 1.6, { s: 15 }), -0.1, 0.12); dust(scene, Z.g(0.52, 20), 2.6, 12, '#e8c8a0', 0.2); haze(scene, Z.g(0, 40, 0), Z.g(1, 80, 8), 16, 22, '#ffd8a4', 0.09);
  return film(Z, { bloom: 0.26, lift: 'contrast(1.06) saturate(1.04)' }, { gain: 0.8 }); };
// 27: air assault on the harbour: the Cobras come in over the water, the infantry clears the quay between the containers
SC.aegis27 = async () => { own(TERRA, FAMILIA); const Z = await shot({ mood: EVE, from: [11760, 9560, 2.2], to: [10700, 8700, 5], fov: 46, sun: [-0.9, 0.3], sunI: 4.2, box: 90, at: 30 }), { scene, S } = Z;
  tilt(Z.fly('dro', 0.3, 0.3, 26, 0.5, { s: 16 }), -0.16, 0.2); tilt(Z.fly('dro', 0.12, 0.2, 48, 0.4, { s: 15 }), -0.14, 0.14); tilt(Z.fly('dro', 0.55, 0.14, 70, 0.6, { s: 15 }), -0.12, 0.1);
  { const a = Z.pt(0.34, 0.33, 25), b = S.P(10900, 8700, 3), d = b.clone().sub(a).normalize(); muzzle(scene, a, d, 1.6); bullets(scene, a, d, 7, { far: 30, from: 2 }); }
  [['ak', 0.62, 9, -2.4], ['ak', 0.74, 12, -2.2], ['gl', 0.86, 10, -2.5], ['ak', 0.55, 16, -2.3], ['jav', 0.93, 15, -2.3], ['ak', 0.68, 21, -2.4]].forEach(([w, u, d, a], i) => { const m = Z.man(w, u, d, a, { mv: i % 2 ? 60 : 0, t: i * 0.4, ...AIM }); if (i % 2 === 0) fires(scene, m, a + Z.rel, { s: 0.8 }); });
  for (const [x, y, r] of [[10960, 8700, 5], [11200, 8560, 4], [10700, 8900, 4]]) { burst(scene, S.P(x, y, 3), r, { light: 0.6 }); } column(scene, S.P(10400, 8200, 4), 70, 8, { glow: '#ff7a2a' }); column(scene, S.P(11400, 8300, 4), 60, 7); column(scene, S.P(9640, 8180, 6), 80, 9, { glow: '#ff7a2a', lx: 0.4 });
  sunburst(scene, Z.pt(0.2, 0.3, 320), 34, '#ffc078', 0.8); embers(scene, Z.pt(0.2, 0.9, 6), Z.pt(1, 0.1, 30), 70); haze(scene, S.P(10200, 9300, 0), S.P(11700, 8400, 8), 18, 22, '#ffb070', 0.1);
  return film(Z, { bloom: 0.32, tint: '#ffb884', lift: 'brightness(1.1) contrast(1.06)' }); };
// 28: overwatch: the sniper and his spotter on the hill of the radio mast, the whole valley and the citadel below the scope
SC.aegis28 = async () => { own(TERRA); const Z = await shot({ mood: GOLD, from: [9960, 5870, 2.1], keep: clear(9960, 5870, 160), to: [10000, 900, 12], fov: 30, sun: [0.5, 0.36], sunI: 4, box: 40, at: 8 }), { scene, S } = Z;
  const s = Z.man('snp', 0.34, 9.6, -1.2, { ...AIM, s: 14 }); kneelish(s); const sp = noGun(Z.man('ak', 0.52, 10.4, -1.7, { ...IDLE, s: 14 })); kneelish(sp); arm(sp, 0, [0.8, -0.1, 0.35], [0.25, 0.95, -0.5]); arm(sp, 1, [0.8, -0.1, -0.35], [0.25, 0.95, 0.5]);
  { const p = hand(sp, 0).lerp(hand(sp, 1), 0.5), b = cube(scene, 0.32, 0.14, 0.3, '#1e2226', p.x, p.y + 0.05, p.z); b.rotation.y = -(-1.7 + Z.rel); } crate(scene, ...Z.g(0.66, 9.4).toArray(), 0.8, 0.5);
  for (const [x, y, h, r] of [[9700, 2600, 6, 50], [8400, 3900, 5, 44], [11600, 3300, 5, 40], [10300, 1500, 7, 60]]) column(scene, S.P(x, y, 4), r, h, { glow: '#ff7a2a', op: 0.42 });
  tilt(Z.fly('dro', 0.5, 0.3, 60, -1.3, { s: 15 }), -0.12, -0.1); tilt(Z.fly('dro', 0.64, 0.27, 90, -1.4, { s: 15 }), -0.12, 0.1); haze(scene, S.P(8600, 4600, 0), S.P(11600, 2600, 12), 24, 30, '#ffd8a4', 0.1);
  return film(Z, { bloom: 0.26, lift: 'contrast(1.05)' }); };
// 29: DARIA-2: the cruise missile leaves its canister in the oasis, the crew turns away from the fire
SC.aegis29 = async () => { own(TERRA); const Z = await shot({ mood: { ...NIGHT, hemi: ['#d0a890', '#4a342c', 1.1] }, from: [2330, 8600, 1.4], to: [2800, 7900, 15], fov: 50, sun: [-2.3, 0.4], box: 60, at: 20 }), { scene } = Z;
  const d = Z.car('dar', 0.56, 19, 0.35, { s: 15 }), p = d.group.position.clone().add(V(0, 3.2, 0)), e = Z.pt(0.84, 0.1, 70); rocketTrail(scene, p, e, { r: 1.1, n: 110, bend: 0.1, col: '#ffe0b8', op: 0.85 }); { const q = p.clone().lerp(e, 0.93), m = mesh(scene, new THREE.CapsuleGeometry(0.34, 3.4, 4, 10), '#d8d8d0', q); m.quaternion.setFromUnitVectors(V(0, 1, 0), e.clone().sub(p).normalize()); for (let i = 0; i < 6; i++) spr(scene, pick(flameTex), p.clone().lerp(e, 0.9 - i * 0.02), 3.2 - i * 0.3, i < 2 ? '#fff0c8' : '#ff9a3c', 0.95); light(scene, q, '#ffc080', 200, 80); }
  for (let i = 0; i < 7; i++) spr(scene, pick(flameTex), p.clone().lerp(e, 0.02 + i * 0.012), 5.5 - i * 0.5, i < 3 ? '#fff0c8' : '#ff9a3c', 0.9); light(scene, p.clone().add(V(0, 3, 2)), '#ffb060', 320, 90); light(scene, p.clone().add(V(-4, 1, 6)), '#ff8a40', 120, 50);
  dust(scene, p.clone().add(V(0, -2.6, 0)), 5, 18, '#f0b080', 0.2); 
  const c1 = noGun(Z.man('ak', 0.26, 7, 2.6, { ...IDLE, s: 14 })); arm(c1, 0, [0.5, 0.8, 0.2], [-0.3, 0.9, -0.4]); arm(c1, 1, [0.2, -0.9, -0.3], [0.5, -0.8, 0]); bend(c1, { lean: -0.12, nod: 0.3 });
  const c2 = noGun(Z.man('gl', 0.4, 9.5, 0.2, { ...IDLE })); kneelish(c2); arm(c2, 0, [0.3, 0.6, 0.7], [-0.3, 0.8, -0.5]); arm(c2, 1, [0.3, 0.6, -0.7], [-0.3, 0.8, 0.5]); Z.man('ak', 0.86, 10, -2.6, { ...IDLE }); Z.car('hmr', 0.9, 24, -2.8, { s: 14 });
  embers(scene, Z.pt(0.2, 0.8, 8), Z.pt(0.9, 0.2, 26), 120);
  return film(Z, { bloom: 0.42, tint: '#ffa868', lift: 'brightness(1.14) contrast(1.08)' }); };
// 30: tank hunters in the old town: the Javelin is out of the tube, the Zar at the end of the lane has seconds left
SC.aegis30 = async () => { own(TERRA, KRASNY); const Z = await shot({ mood: { ...GOLD, hemi: ['#ffe6cc', '#8a6446', 1.4] }, from: [4060, 3866, 1.45], to: [5200, 3450, 6], fov: 42, sun: [2.7, 0.5], box: 60, at: 16 }), { scene } = Z;
  const j = Z.man('jav', 0.4, 5.2, -1.2, { ...AIM, s: 14 }); kneelish(j); const a = j.group.position.clone().add(V(0, 2.2, 0)).addScaledVector(F(-1.2 + Z.rel), 1.4), t = Z.car('zar', 0.6, 30, 1.9, { s: 15, team: 1, ex: { ta: 0.5 } }), b = t.group.position.clone().add(V(0, 2.4, 0));
  const mid = a.clone().lerp(b, 0.55).add(V(0, 8, 0)); rocketTrail(scene, a, mid, { r: 0.5, n: 80, bend: 0.12, col: '#fff0dc', op: 0.9 }); spr(scene, pick(flameTex), mid, 1.6, '#ffe0a0', 1); spr(scene, H.starTex, mid, 3.4, '#fff4d8', 0.9);
  dust(scene, j.group.position.clone().addScaledVector(F(-1.2 + Z.rel), -1.6).add(V(0, 1.2, 0)), 0.9, 6, '#f0d8b8', 0.3); light(scene, a, '#ffd090', 40, 16);
  const c = Z.man('ak', 0.68, 7.4, -1.1, { ...AIM }); fires(scene, c, -1.1 + Z.rel, { s: 0.8 }); Z.man('gl', 0.84, 10, -1.3, { mv: 60, t: 0.5, ...AIM }); Z.man('ak', 0.22, 11, -1.0, { mv: 60, t: 1.1, ...AIM });
  { const p = b.clone().addScaledVector(F(1.9 + 0.5 + Z.rel), 4); muzzle(scene, p, F(1.9 + 0.5 + Z.rel), 2.2); dust(scene, p, 3, 14, '#e8c8a0', 0.3); } Z.man('rek0', 0.5, 27, 1.7, { team: 1, mv: 60 }); Z.man('rek1', 0.7, 28, 1.7, { team: 1, mv: 60, t: 0.6 });
  burst(scene, Z.g(0.9, 22, 1), 3.4); column(scene, Z.g(0.3, 90), 60, 7, { glow: '#ff7a2a' }); for (let i = 0; i < 40; i++) { const q = Z.g(R(0.2, 0.9), R(4, 12), R(0.05, 0.5)), m = new THREE.Mesh(new THREE.DodecahedronGeometry(R(0.02, 0.07), 0), A.lam('#8a7658')); m.position.copy(q); scene.add(m); }
  return film(Z, { bloom: 0.26, lift: 'contrast(1.06)' }); };
// 31: the President: he leaves the hospital he has just visited, his guard stands to attention, the limousine waits
SC.aegis31 = async () => { own(TERRA); const Z = await shot({ mood: { ...GOLD, hemi: ['#ffeadc', '#8a6446', 1.5] }, from: [10000, 4075, 1.5], keep: (i) => !(Math.abs(i.x - 10000) < 420 && i.y > 3650 && i.y < 4400 && !/hospital|obelisk/i.test(i.a ?? i.k ?? '')), to: [10000, 3300, 5.5], fov: 56, sun: [2.2, 0.55], box: 50, at: 14 }), { scene } = Z;
  const p = noGun(Z.man('prs', 0.5, 5.2, 1.57, { ...IDLE, s: 15, mv: 50, t: 0.4 })); arm(p, 0, [0.3, 0.7, 0.5], [0.1, 1, -0.2]);
  for (const [u, d] of [[0.4, 7.6], [0.6, 7.6]]) Z.man('ak', u, d, 1.57, { ...IDLE, mv: 50, t: u * 3, s: 14 });
  for (let i = 0; i < 5; i++) { salute(noGun(Z.man('ak', 0.24 - i * 0.02, 5 + i * 2.2, 0.15, { ...IDLE, n: i + 2 }))); salute(noGun(Z.man(i === 1 ? 'snp' : 'ak', 0.76 + i * 0.02, 5 + i * 2.2, 2.95, { ...IDLE, n: i + 8 }))); }
  Z.car('bsv', 0.9, 9, 2.6, { s: 15, w: '@aegis' }); for (const [u, d] of [[0.3, 12], [0.7, 12]]) flagOn(scene, Z.g(u, d), 8, 3, 'aegis', GREEN, V(0, 1, 0), -Z.rel + 0.2, '#c8c8c8');
  { const d = Z.dir(1.57), ry = Math.atan2(d.x, d.z); for (let i = 0; i < 12; i++) { const q = Z.g(0.5, 2.6 + i * 1.5), m = cube(scene, 2.4, 0.03, 1.56, '#8a1f24', q.x, q.y + 0.03, q.z); m.rotation.y = ry; m.castShadow = false; } }
  haze(scene, Z.g(0, 24, 0), Z.g(1, 40, 6), 10, 16, '#ffe0b0', 0.07);
  return film(Z, { bloom: 0.24, lift: 'contrast(1.05) saturate(1.04)' }); };
// 32: the patrol at the spring lake: for a moment the war is far away
SC.aegis32 = async () => { own(TERRA); const Z = await shot({ mood: { ...GOLD, hemi: ['#ffeadc', '#86704e', 1.3] }, from: [12440, 2180, 1.5], to: [12620, 300, 26], fov: 42, sun: [-1.2, 0.34], sunI: 4, box: 60, at: 16 }), { scene, S } = Z;
  [['ak', 0.14, 10.5, 0.2, 0.2], ['gl', 0.23, 12.5, 0.15, 0.8], ['ak', 0.33, 14.5, 0.1, 1.4], ['snp', 0.08, 15.5, 0.25, 0.5]].forEach(([w, u, d, a, t]) => Z.man(w, u, d, a, { mv: 50, t, ...IDLE }));
  const k = noGun(Z.man('ak', 0.43, 11.4, 0.5, { ...IDLE })); kneelish(k); arm(k, 0, [0.7, -0.7, 0.2], [0.8, -0.6, 0]); arm(k, 1, [0.1, -0.9, -0.3], [0.5, -0.6, 0.2]); bend(k, { nod: 0.4 });
  Z.car('hmr', 0.86, 15, 2.7, { s: 14 }); Z.man('ak', 0.75, 12.5, 2.4, { ...IDLE }); tilt(Z.fly('dro', 0.6, 0.23, 60, 1.2, { s: 15 }), -0.1, 0.14); tilt(Z.fly('dro', 0.74, 0.19, 84, 1.3, { s: 15 }), -0.1, 0.1);
  sunburst(scene, Z.pt(0.72, 0.2, 320), 30, '#ffd8a0', 0.7); haze(scene, S.P(12400, 300, 0), S.P(12760, 120, 14), 22, 18, '#fff0d8', 0.16); haze(scene, S.P(12000, 1300, 0), S.P(13200, 700, 6), 12, 20, '#ffe0b0', 0.07);
  return film(Z, { bloom: 0.3, lift: 'brightness(1.05) contrast(1.05) saturate(1.06)' }); };
// 33: Nordstar: the radio man has called them in, now the bomb carpet walks over the road
SC.aegis33 = async () => { own(TERRA, KRASNY); const Z = await shot({ mood: EVE, from: [9500, 5010, 1.3], to: [9900, 4750, 9], fov: 50, sun: [-1.0, 0.3], sunI: 4.2, box: 50, at: 12 }), { scene } = Z;
  const r = noGun(Z.man('ak', 0.62, 5.4, -1.3, { ...IDLE, s: 14 })); kneelish(r); arm(r, 0, [0.2, 0.7, 0.5], [-0.2, 0.9, -0.6]); arm(r, 1, [0.5, -0.7, -0.2], [0.8, -0.2, 0.2]); { const p = hand(r, 0); cube(scene, 0.1, 0.34, 0.12, '#1e2226', p.x, p.y + 0.1, p.z); rod(scene, p.clone().add(V(0, 0.2, 0)), p.clone().add(V(0.1, 1.5, 0)), 0.012, '#1e2226'); }
  const o = noGun(Z.man('snp', 0.78, 6.2, -1.5, { ...IDLE, s: 14 })); arm(o, 0, [1, 0.35, 0.1], [1, 0.3, 0]); Z.man('gl', 0.9, 8, -1.4, { ...AIM }); kneelish(Z.man('ak', 0.7, 9.6, -1.4, { ...AIM }));
  for (let i = 0; i < 3; i++) { const b = Z.fly('bmb', 0.3 + i * 0.22, 0.24 - i * 0.05, 80 + i * 30, 2.9, { s: 15 }); tilt(b, 0, 0.04); const p = b.group.position; for (let k = 0; k < 7; k++) { const q = p.clone().addScaledVector(F(2.9 + Z.rel), -3 + k * 4.5).add(V(0, -3 - k * k * 0.75, 0)), m = mesh(scene, new THREE.CapsuleGeometry(0.22, 0.9, 4, 8), '#2a2c2a', q); m.rotation.z = 1.57 - 0.25 - k * 0.16; m.rotation.y = -(2.9 + Z.rel); } }
  for (let i = 0; i < 9; i++) { const p = Z.g(0.95 - i * 0.1, 44 + i * 5, 1); burst(scene, p, 4.5 + (i % 3), { light: i < 4 ? 0.8 : 0 }); if (i % 2) column(scene, p, 36 + i * 3, 5, { glow: '#ff7a2a' }); }
  Z.car('zar', 0.5, 40, 2.9, { s: 15, team: 1 }); blaze(scene, Z.g(0.5, 39.5, 2), 2.4); embers(scene, Z.pt(0.3, 0.8, 8), Z.pt(1, 0.2, 40), 90); haze(scene, Z.g(0.2, 40, 0), Z.g(1, 70, 10), 18, 24, '#ffb070', 0.1);
  return film(Z, { bloom: 0.34, tint: '#ffb884', lift: 'brightness(1.1) contrast(1.06)' }); };

/* ================= La Familia: money, nerve and a good suit ================= */
// 31: the boss arrives: the black SUV at the filling station, the Sicarios already look everywhere at once
SC.cartel31 = async () => { own(FAMILIA); const Z = await shot({ mood: MIAMI, from: [11480, 8270, 1.45], to: [11780, 7990, 4], fov: 50, sun: [-0.8, 0.3], sunI: 3.8, box: 50, at: 14 }), { scene } = Z;
  Z.car('bsv', 0.36, 11.5, 0.5, { s: 15 }); const b = noGun(Z.man('bos', 0.55, 6.2, 1.35, { ...IDLE, s: 15, mv: 40, t: 0.3 })); arm(b, 0, [0.4, 0.5, 0.5], [0.1, 0.95, -0.5]); arm(b, 1, [0.1, -1, -0.15], [0.3, -0.9, 0]);
  [['sic', 0.72, 6.6, 0.5], ['sic', 0.82, 9.5, -0.3], ['sic', 0.2, 8.2, 2.6], ['sic', 0.64, 10.5, 1.9], ['sic', 0.46, 13.5, -2.4]].forEach(([w, u, d, a], i) => Z.man(w, u, d, a, { ...(i % 2 ? AIM : IDLE), n: i + 2 }));
  Z.man('uzi3', 0.93, 14, 2.8, IDLE); Z.man('uzi0', 0.08, 16, 0.2, IDLE); flagOn(scene, Z.g(0.9, 16), 7, 2.8, 'cartel', PINK, V(0, 1, 0), -Z.rel + 0.3);
  sunburst(scene, Z.pt(0.18, 0.3, 300), 30, '#ffc0a0', 0.7); light(scene, b.group.position.clone().add(V(0, 3, 0)).add(Z.dir(1.57).multiplyScalar(3)), '#ffd0b0', 18, 14); haze(scene, Z.g(0, 30, 0), Z.g(1, 50, 6), 12, 18, '#ffb8a8', 0.08);
  return film(Z, { bloom: 0.3, tint: '#ffb0a0', lift: 'contrast(1.06) saturate(1.1)' }); };
// 32: the smuggler: along the quay with the bag, the bills fly, the bullets are late
SC.cartel32 = async () => { own(FAMILIA, TERRA); const Z = await shot({ mood: MIAMI, from: [10420, 9335, 1.1], to: [11900, 9300, 3.6], fov: 42, sun: [-1.3, 0.28], sunI: 4, box: 50, at: 14, roll: 0.06 }), { scene } = Z;
  const s = Z.man('smu', 0.6, 7.4, 1.45, { s: 15, mv: 175, t: 0.5, ...IDLE }), p = s.group.position.clone(); bills(scene, p.clone().add(V(0, 2.0, 0)).addScaledVector(Z.dir(0), 0.8), p.clone().add(V(0, 3.6, 0)).addScaledVector(Z.dir(-1.57), 7).addScaledVector(Z.dir(0), 3.4), 60, 1.2); bills(scene, p.clone().add(V(0, 1.6, 0)).addScaledVector(Z.dir(0), -0.8), p.clone().add(V(0, 2.8, 0)).addScaledVector(Z.dir(-1.57), 5).addScaledVector(Z.dir(0), -2.6), 40, 1.2);
  Z.man('smu', 0.74, 13, 1.5, { mv: 175, t: 1.1, ...IDLE }); Z.man('smu', 0.44, 19, 1.5, { mv: 175, t: 0.2, ...IDLE });
  [[0.5, 34, 1.5], [0.6, 37, 1.55], [0.42, 40, 1.5]].forEach(([u, d, a], i) => { const m = Z.man('ak', u, d, a, { team: 1, ...AIM, mv: i ? 60 : 0 }); fires(scene, m, a + Z.rel, { s: 0.9, n: 4, far: 30 }); }); Z.car('hmr', 0.52, 48, 1.5, { s: 14, team: 1, mv: 80 });
  for (const [u, d] of [[0.62, 8], [0.48, 11], [0.68, 15], [0.58, 20]]) { const q = Z.g(u, d, 0.05); dust(scene, q, 0.5, 5, '#e8d8c8', 0.5); spr(scene, H.starTex, q.clone().add(V(0, 0.2, 0)), 0.9, '#ffe8c0', 0.9); }
  sunburst(scene, Z.pt(0.6, 0.33, 300), 34, '#ffc8a0', 0.8); haze(scene, Z.g(0.3, 30, 0), Z.g(1, 60, 6), 12, 18, '#ffb8a8', 0.09);
  return film(Z, { bloom: 0.32, tint: '#ffb0a0', lift: 'brightness(1.06) contrast(1.06) saturate(1.1)' }); };
// 33: collection day: the lane of the old town pays, the table is full
SC.cartel33 = async () => { own(FAMILIA); const Z = await shot({ mood: { ...GOLD, hemi: ['#ffe6cc', '#8a6446', 1.5] }, from: [5612, 2880, 1.35], to: [5560, 1800, 5], fov: 42, sun: [2.5, 0.5], box: 40, at: 10 }), { scene } = Z, c = Z.g(0.56, 6.6);
  cube(scene, 2.6, 0.1, 1.3, '#6a4a2e', c.x, c.y + 1.0, c.z).rotation.y = -Z.rel; for (const [x, z] of [[-1.1, -0.5], [1.1, -0.5], [-1.1, 0.5], [1.1, 0.5]]) { const q = c.clone().addScaledVector(Z.dir(0), x).addScaledVector(Z.dir(1.57), z); cube(scene, 0.1, 1.0, 0.1, '#54402c', q.x, q.y + 0.5, q.z); }
  money(scene, c.x, c.z, 0.9, 0.5, 120, c.y + 1.05); bills(scene, c.clone().add(V(-0.6, 1.3, 0)), c.clone().add(V(0.8, 2.4, 0.4)), 14);
  const e1 = noGun(Z.man('erp', c.clone().addScaledVector(Z.dir(-1.57), 1.3), 0, 1.5, { ...IDLE, s: 14 })); arm(e1, 0, [0.8, -0.5, 0.2], [0.9, -0.1, -0.2]); arm(e1, 1, [0.8, -0.5, -0.2], [0.9, -0.1, 0.2]); bend(e1, { lean: 0.2, nod: 0.3 });
  const e2 = noGun(Z.man('erp', c.clone().addScaledVector(Z.dir(0), 2.3).addScaledVector(Z.dir(1.57), 0.3), 0, 2.9, { ...IDLE, s: 14, n: 4 })); arm(e2, 0, [0.5, 0.3, 0.3], [0.2, 0.95, -0.2]); { const h = hand(e2, 0); bills(scene, h.clone().add(V(0, 0.1, 0)), h.clone().add(V(0, 0.5, 0)), 8, 0.9); }
  Z.man('erp', 0.3, 9.5, 0.3, { ...IDLE, mv: 50, t: 0.6 }); const g = Z.man('sic', 0.8, 8.5, 1.2, AIM); Z.man('uzi4', 0.2, 14, 1.0, IDLE); Z.man('uzi7', 0.66, 15, 2.2, IDLE);
  crate(scene, ...Z.g(0.72, 6).toArray(), 0.9, 0.4); crate(scene, ...Z.g(0.78, 7.2).toArray(), 0.9, 1.2); flagOn(scene, Z.g(0.9, 11), 6, 2.4, 'cartel', PINK, V(0, 1, 0), -Z.rel + 0.2); haze(scene, Z.g(0, 20, 0), Z.g(1, 40, 6), 10, 14, '#ffd8a4', 0.07);
  return film(Z, { bloom: 0.24, lift: 'contrast(1.05) saturate(1.06)' }); };
// 34: the machete riders come down the avenue
SC.cartel34 = async () => { own(FAMILIA, TERRA); const Z = await shot({ mood: MIAMI, from: [15025, 9235, 0.8], to: [15050, 8200, 5], fov: 40, sun: [-1.9, 0.32], sunI: 4, box: 50, at: 14, roll: -0.07 }), { scene } = Z;
  tilt(Z.car('bik', 0.5, 7.6, 1.5, { s: 15, mv: 130 }), 0.34, 0.06); tilt(Z.car('bik', 0.27, 11, 1.4, { s: 14.5, mv: 130, n: 3 }), 0.05, -0.22); tilt(Z.car('bik', 0.76, 10.5, 1.65, { s: 14.5, mv: 130, n: 6 }), 0.04, 0.24);
  [[0.4, 17, 1.5], [0.62, 19, 1.55], [0.18, 21, 1.45], [0.84, 23, 1.6], [0.5, 27, 1.5]].forEach(([u, d, a], i) => tilt(Z.car('bik', u, d, a, { s: 14, mv: 130, n: i + 8 }), i === 1 ? 0.25 : 0, (i % 2 ? 1 : -1) * 0.1));
  for (const [u, d] of [[0.5, 11], [0.3, 15], [0.74, 14], [0.5, 22], [0.3, 26], [0.7, 27]]) dust(scene, Z.g(u, d, 0.2), 1.8, 10, '#e8c8b0', 0.3);
  Z.car('nar', 0.5, 40, 1.5, { s: 14, mv: 110 }); sunburst(scene, Z.pt(0.5, 0.2, 300), 30, '#ffc8a8', 0.7); haze(scene, Z.g(0, 30, 0), Z.g(1, 60, 8), 14, 18, '#ffb8a8', 0.1);
  for (let i = 0; i < 50; i++) { const q = Z.g(R(0.2, 0.8), R(5, 12), R(0.05, 0.9)), m = new THREE.Mesh(new THREE.DodecahedronGeometry(R(0.02, 0.06), 0), A.lam('#5a5048')); m.position.copy(q); scene.add(m); }
  light(scene, Z.g(0.5, 6, 3), '#ffd0b8', 60, 30); return film(Z, { bloom: 0.3, tint: '#ffb0a0', lift: 'contrast(1.07) saturate(1.1)' }, { gain: 1.25 }); };
// 35: the night shift in the container yard: the boss counts himself
SC.cartel35 = async () => { own(FAMILIA); const Z = await shot({ mood: { ...NIGHT, hemi: ['#b89aa8', '#3a2a30', 1.0] }, from: [10850, 8655, 1.4], to: [11800, 8655, 3], fov: 46, sun: [-1.57, 0.4], box: 40, at: 12 }), { scene } = Z, c = Z.g(0.5, 8.4);
  for (const [x, z, r] of [[-1.2, 0, 0.3], [0.5, 0.4, -0.2], [-0.3, -0.9, 1.3]]) { const q = c.clone().addScaledVector(Z.dir(0), x).addScaledVector(Z.dir(1.57), z); crate(scene, q.x, q.y, q.z, 1, r - Z.rel); money(scene, q.x, q.z, 0.55, 0.35, 50, q.y + 1.1); }
  const b = noGun(Z.man('bos', c.clone().addScaledVector(Z.dir(-1.57), 1.7).addScaledVector(Z.dir(0), 0.2), 0, 1.5, { ...IDLE, s: 15 })); arm(b, 0, [0.7, -0.55, 0.2], [0.9, -0.3, -0.1]); arm(b, 1, [0.1, -1, -0.15], [0.3, -0.9, 0]); bend(b, { nod: 0.35 });
  const h1 = noGun(Z.man('uzi2', c.clone().addScaledVector(Z.dir(0), 2.4), 0, 3.0, { ...IDLE })); arm(h1, 0, [0.8, -0.4, 0.3], [0.9, 0, -0.2]); arm(h1, 1, [0.8, -0.4, -0.3], [0.9, 0, 0.2]); { const p = hand(h1, 0).lerp(hand(h1, 1), 0.5); cube(scene, 0.7, 0.45, 0.5, '#2a2c30', p.x, p.y, p.z); }
  Z.man('sic', 0.24, 7, 2.2, AIM); Z.man('sic', 0.8, 9.5, 0.9, AIM); Z.man('erp', 0.36, 12.5, 0.4, IDLE); Z.man('uzi6', 0.64, 14, 1.9, IDLE);
  const v = Z.car('bsv', 0.5, 26, 1.57, { s: 15 }), vp = v.group.position; for (const s of [-1, 1]) { const q = vp.clone().addScaledVector(Z.dir(0), s * 0.95).addScaledVector(Z.dir(1.57), 2.9).add(V(0, 1.15, 0)); spr(scene, A.glowTex, q, 5, '#fff0d0', 0.9); spr(scene, A.glowTex, q, 1.2, '#ffffff', 1); } light(scene, vp.clone().addScaledVector(Z.dir(1.57), 8).add(V(0, 2, 0)), '#ffe8c8', 160, 50);
  light(scene, c.clone().add(V(0, 6, 0)), '#ffd8b0', 70, 22); spr(scene, A.glowTex, c.clone().add(V(0, 7.5, 0)).addScaledVector(Z.dir(-1.57), 6), 3, '#ffe8c0', 0.8); tilt(Z.fly('hal', 0.7, 0.16, 50, 1.2, { s: 15 }), -0.1, 0.1); haze(scene, Z.g(0.2, 14, 0), Z.g(0.8, 26, 4), 12, 9, '#ffd8b0', 0.09);
  return film(Z, { bloom: 0.42, tint: '#ffb098', lift: 'brightness(1.1) contrast(1.08)' }, { gain: 1.15 }); };
// 36: bought and paid for: the Matador and the Bufalo roll down the river, the new owners ride along
SC.cartel36 = async () => { own(FAMILIA); const Z = await shot({ mood: MIAMI, from: [8330, 7040, 1.3], to: [7960, 7700, 5], fov: 44, sun: [-1.2, 0.3], sunI: 4.2, box: 60, at: 16 }), { scene } = Z;
  const m = Z.car('shm', 0.4, 11, 1.1, { s: 15, mv: 60, ex: { ta: -0.35 } }), mp = m.group.position; Z.car('apc', 0.2, 24, 1.2, { s: 15, mv: 60 }); Z.car('shm', 0.1, 40, 1.3, { s: 15, mv: 60 });
  const top = flagOn(scene, mp.clone().add(V(0, 2.6, 0)).addScaledVector(Z.dir(1.1), -1.6), 3.4, 2.2, 'cartel', PINK, V(0.1, 1, 0), -Z.rel - 0.4);
  [['uzi0', 0.16, 7.5, 1.2], ['uzi5', 0.27, 9, 1.0], ['sic', 0.6, 8, 1.3], ['uzi8', 0.09, 12, 1.2], ['fco', 0.66, 12, 1.2]].forEach(([w, u, d, a], i) => Z.man(w, u, d, a, { mv: 60, t: i * 0.5, ...IDLE }));
  tilt(Z.fly('hal', 0.72, 0.24, 34, 1.0, { s: 15 }), -0.12, 0.16); sunburst(scene, Z.pt(0.66, 0.36, 300), 36, '#ffc0a0', 0.85); dust(scene, Z.g(0.38, 15), 3, 16, '#f0c0a8', 0.28); dust(scene, Z.g(0.2, 28), 3, 14, '#f0c0a8', 0.26);
  haze(scene, Z.g(0.3, 30, 0), Z.g(1, 70, 8), 16, 22, '#ffb0a0', 0.1);
  return film(Z, { bloom: 0.34, tint: '#ffaa98', lift: 'brightness(1.08) contrast(1.06) saturate(1.1)' }); };
// 37: the Francotirador in the palm belt: one breath, one shot over the river
SC.cartel37 = async () => { own(FAMILIA, TERRA); const Z = await shot({ mood: { ...GOLD, hemi: ['#ffeadc', '#86704e', 1.4] }, from: [11930, 3690, 1.5], to: [12900, 3480, 2.5], fov: 36, sun: [0.4, 0.34], sunI: 4, box: 40, at: 8 }), { scene } = Z;
  const f = Z.man('fco', 0.6, 7.6, -1.35, { ...AIM, s: 15 }); kneelish(f); const p = fires(scene, f, -1.35 + Z.rel, { s: 1.3, n: 0 }), d = F(-1.35 + Z.rel); streak(scene, p.clone().addScaledVector(d, 2), p.clone().addScaledVector(d, 60), '#fff0c8', 0.05, 0.9); dust(scene, p, 1.2, 8, '#f0e0c8', 0.3);
  const sp = noGun(Z.man('uzi1', 0.8, 8.6, -1.5, { ...IDLE, s: 14 })); kneelish(sp); arm(sp, 0, [0.8, -0.1, 0.35], [0.25, 0.95, -0.5]); arm(sp, 1, [0.8, -0.1, -0.35], [0.25, 0.95, 0.5]);
  for (let i = 0; i < 5; i++) { const q = p.clone().add(V(R(-0.4, 0.4), R(-0.3, 0.2), R(-0.4, 0.4))), m = cube(scene, 0.05, 0.05, 0.16, '#c9a040', q.x - 0.6, q.y - 0.2 - i * 0.12, q.z + 0.5); m.rotation.set(R(0, 3), R(0, 3), 0); }
  [[0.36, 44, 2.9], [0.42, 46, 2.9], [0.3, 47, 2.9]].forEach(([u, dd, a], i) => Z.man('ak', u, dd, a, { team: 1, mv: i ? 60 : 0, ...IDLE })); Z.car('hmr', 0.48, 50, 2.9, { s: 14, team: 1 });
  haze(scene, Z.g(0, 24, 0), Z.g(1, 50, 6), 12, 16, '#ffe0b0', 0.08);
  return film(Z, { bloom: 0.26, lift: 'contrast(1.05) saturate(1.05)' }); };
// 38: the hideout: above the dunes the boss has his roof villa, and the city on the horizon is his
SC.cartel38 = async () => { own(FAMILIA); const Z = await shot({ mood: MIAMI, from: [16960, 7960, 1.6], to: [17800, 8450, 8], fov: 46, sun: [-1.0, 0.26], sunI: 4, box: 50, at: 16 }), { scene } = Z;
  Z.car('bun', 0.76, 21, 2.2, { s: 15 }); Z.car('bsv', 0.26, 17, 0.4, { s: 15 }); const b = noGun(Z.man('bos', 0.44, 9.5, 1.2, { ...IDLE, s: 15 })); arm(b, 0, [0.4, 0.5, 0.5], [0.1, 0.95, -0.5]); arm(b, 1, [0.6, -0.6, -0.3], [0.9, 0.1, 0.1]);
  [['sic', 0.3, 12, 2.4], ['sic', 0.57, 12.5, 0.5], ['sic', 0.8, 11, 1.0], ['sic', 0.16, 14.5, 2.9]].forEach(([w, u, d, a], i) => Z.man(w, u, d, a, { ...IDLE, n: i + 3 }));
  tilt(Z.fly('hal', 0.8, 0.2, 40, 2.6, { s: 15 }), -0.1, -0.12); sunburst(scene, Z.pt(0.74, 0.34, 300), 36, '#ffc0a0', 0.85); haze(scene, Z.g(0, 30, 0), Z.g(1, 60, 6), 12, 20, '#ffb0a0', 0.09);
  return film(Z, { bloom: 0.32, tint: '#ffaa98', lift: 'brightness(1.06) contrast(1.06) saturate(1.1)' }); };
