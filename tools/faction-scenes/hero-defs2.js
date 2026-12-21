const A = window.__api, { THREE, V, R } = A, H = window.__hero;
const { put, soldier, at, shoot, fire, flag, wreck, sunDisc, light, sunI, bill, diamond, jetFire, chimney, refineryTank } = H;
const SC = window.SCENES;
const rockAt = (scene, x, z, s) => A.rock(scene, x, z, s, '#8a7656');
// the real desert town of the game (city.js / city3d.js), seen from its cross street
const SAND = { base: '#cbb184', dark: '#a68c60', rough: 0.35, size: 1600 };
function town(scene, o = {}) { A.ground(scene, o.dark ? { base: '#7a6c52', dark: '#4a4030', rough: 0.35, size: 1600 } : SAND); return A.desertCity(scene, o); }
const BILL = (scene, n, x0, x1, y0, y1, z0, z1) => { for (let i = 0; i < n; i++) { const p = V(R(x0, x1), R(y0, y1), R(z0, z1)); H.bill(scene, p); } };
const DAY = (stops, fog, sun = '#fff0d0') => A.base(stops, fog, 80, 520, sun, V(-60, 70, 40), ['#e8f0ff', '#b9a37a', 1.0]);
const SKY_NOON = [[0, '#3f7fc0'], [0.35, '#86b8e0'], [0.52, '#d8e6ea'], [0.58, '#f4e8cc'], [1, '#a89468']];


const BURN = (scene, x, z, s = 1.2) => { fire(scene, V(x, 0.3, z), s); light(scene, V(x, 3 * s, z), '#ff8a30', 6 * s, 40); };
const DUST = (scene, x, z, r = 3, op = 0.45) => A.smoke(scene, V(x, 0.5, z), { n: 9, r, h: r * 0.8, color: '#e2cba0', op, drift: 3 });
const GOLD = [[0, '#27406e'], [0.3, '#7a82a8'], [0.46, '#f0b284'], [0.55, '#ffd69a'], [0.6, '#fff0cc'], [1, '#9a8660']];
const NIGHT = [[0, '#04060e'], [0.4, '#0d1630'], [0.58, '#27304e'], [0.64, '#4a3a4a'], [1, '#14141a']];
const DUSK = [[0, '#1a1840'], [0.3, '#5a3a68'], [0.46, '#d0607a'], [0.55, '#ff9a5a'], [0.6, '#ffd488'], [1, '#6a5238']];
const GOLDSCENE = (fog = '#f0cfa0') => A.base(GOLD, fog, 60, 420, '#ffcf90', V(-50, 22, -40), ['#d8e4ff', '#9a8058', 1.0]);
const NIGHTSCENE = () => { const s = A.base(NIGHT, '#141a2c', 30, 260, '#7a96e0', V(-30, 50, 30), ['#5a6c9a', '#1c1814', 1.2]); sunI(s, 0.7, '#8aa4ff'); return s; };
const DUSKSCENE = () => { const s = A.base(DUSK, '#a8605a', 40, 320, '#ff9a60', V(-40, 14, -60), ['#e0b0c0', '#4a3624', 1.0]); sunI(s, 2.0, '#ff9a60'); return s; };
const G = { aegis: '#3fa34d', cartel: '#3b3b44', krasny: '#e2ae1c', freedom: '#d8382f' };
const fac = (f) => { A.current.own = G[f]; A.current.enemy = '#6f747c'; };

/* ============ TERRA FIRMA ============ */
SC.aegis6 = () => { fac('aegis'); const scene = GOLDSCENE(); town(scene, { at: 2400 });
  put(scene, 'mas', { x: 1.2, z: 12, ang: 1.62, mv: 40, ex: { rc: 0 } }); put(scene, 'kol', { x: -3.2, z: -6, ang: 1.56, mv: 50 }); put(scene, 'kol', { x: 3, z: -22, ang: 1.57, mv: 50 });
  [[-3.4, 22, 1.5], [4.2, 20, 1.62], [-5, 12, 1.5], [5.6, 8, 1.65]].forEach(([x, z, a]) => soldier(scene, x, z, a, 'ak', { ex: { tg: 0, rc: 0 }, mv: 40 }));
  put(scene, 'dro', { x: -2, y: 15, z: -20, ang: 1.5, mv: 100 }); DUST(scene, 1, 14, 3); flag(scene, -4.2, 4, 9, '#3fa34d', 1.1);
  return { scene, cam: A.camera(V(0.2, 1.3, 33), V(0.4, 4.2, -30), 36), grade: { tint: '#ffb870', tintA: 0.26, bloom: 0.35 } }; };
SC.aegis7 = () => { fac('aegis'); const scene = A.base(SKY_NOON, '#e6dcc4', 80, 560, '#fff0d0', V(-60, 70, 40), ['#e8f0ff', '#b9a37a', 1.0]); town(scene, { at: 2500 });
  [[0, 26, -26], [-13, 24, -46], [13, 25, -44]].forEach(([x, y, z]) => { put(scene, 'bmb', { x, y, z, ang: -1.57, mv: 100 }); A.trail(scene, V(x, y + 1, z + 420), V(x, y + 1, z + 6), { n: 60, r: 1.8, op: 0.35, head: '#ffffff' }); });
  put(scene, 'dro', { x: 5, y: 12, z: -10, ang: 1.0, mv: 100 }); put(scene, 'dro', { x: -6, y: 17, z: -30, ang: 0.9, mv: 100 });
  [[-3.4, 24, 1.45], [3.8, 22, 1.7], [0.6, 28, 1.57]].forEach(([x, z, a]) => soldier(scene, x, z, a, 'ak', { ex: { tg: 1, rc: 0 } })); put(scene, 'med', { x: 4.4, z: 14, ang: 1.5 });
  return { scene, cam: A.camera(V(0, 1.4, 38), V(0, 20, -70), 56), grade: { tint: '#ffe0b0', tintA: 0.16, bloom: 0.3 } }; };
SC.aegis8 = () => { fac('aegis'); const scene = NIGHTSCENE(); town(scene, { at: 2300, dark: true });
  put(scene, 'dro', { x: -0.5, y: 5.6, z: 16, ang: 1.9, mv: 100 }); light(scene, V(0, 4, 20), '#cfe6ff', 12, 50);
  put(scene, 'mini', { x: 6, y: 14, z: -10, ang: 1.5, mv: 100 }); A.flash(scene, V(5, 13, -2), V(0, -0.3, -1), 2.4, '#ffd890');
  for (const [x, z] of [[-6, -14], [7, -30], [-6.5, -44]]) BURN(scene, x, z, 1.6);
  put(scene, 'kol', { x: 0, z: -4, ang: -1.57, mv: 40, ex: { rc: 0.5 } }); A.flash(scene, V(0, 3.4, -9), V(0, 0.05, -1), 3, '#ffd890'); light(scene, V(0, 3.5, -10), '#ffb866', 12, 90);
  [[-3.4, 4, -1.5], [3.2, 8, -1.6]].forEach(([x, z, a]) => soldier(scene, x, z, a, 'ak', { ex: { tg: 1, rc: 0.4 } }));
  return { scene, cam: A.camera(V(2.8, 2.0, 30), V(-0.4, 4.6, -20), 44), grade: { tint: '#6a8cff', tintA: 0.2, bloom: 0.55 } }; };
SC.aegis9 = () => { fac('aegis'); const scene = GOLDSCENE(); town(scene, { at: 2600 });
  const t = put(scene, 'kol', { x: 1.6, z: 3, ang: 1.9, ex: { ta: 1.7 } }); flag(scene, -2.6, 12, 11, '#3fa34d', 1.6);
  [[-1.2, 11.5, 1.2], [1.0, 13, 2.1], [3.4, 11, 1.8], [-3.4, 9.5, 1.0]].forEach(([x, z, a]) => soldier(scene, x, z, a, 'ak', { ex: { tg: 0, rc: 0 } }));
  put(scene, 'med', { x: 5.2, z: -6, ang: 1.9 }); put(scene, 'dro', { x: -4, y: 11, z: -16, ang: 2.2, mv: 100 }); DUST(scene, -1, -2, 2.6, 0.3);
  return { scene, cam: A.camera(V(-1.2, 1.2, 20.5), V(0.2, 3.2, 3), 34), grade: { tint: '#ffb060', tintA: 0.3, bloom: 0.4 } }; };
SC.aegis10 = () => { fac('aegis'); const scene = A.base(SKY_NOON, '#e8d8b8', 60, 480, '#fff0d0', V(-40, 60, 60), ['#e8f0ff', '#b9a37a', 1.0]); town(scene, { at: 2500 });
  const jv = soldier(scene, -1.4, 17, 1.42, 'jav', { ex: { tg: 1, rc: 0.6 } }); A.smoke(scene, at(jv, -2.6, 1.2), { n: 8, r: 1.1, h: 1.6, color: '#efe8da', op: 0.35, drift: -2 });
  A.trail(scene, at(jv, 1, 2.6), V(1, 16, -6), { n: 26, r: 0.4, op: 0.6, head: '#ffb84a' }); A.trail(scene, V(1, 16, -6), V(1.4, 3.5, -52), { n: 40, r: 0.4, op: 0.6, head: '#ffb84a' });
  put(scene, 'zar', { x: 1.2, z: -56, ang: 1.5 }); A.boom(scene, V(1.4, 3.6, -52), 4.4); BURN(scene, 1.2, -57, 1.8);
  soldier(scene, 2.2, 15, 1.6, 'ak', { ex: { tg: 1, rc: 0.4 } }); soldier(scene, 4.4, 19, 1.5, 'snp', { ex: { tg: 1, rc: 0 } }); sandbag4(scene, -3.5, 14);
  return { scene, cam: A.camera(V(-4.6, 2.2, 25.5), V(0.6, 4.4, -30), 38), grade: { tint: '#ffe0b0', tintA: 0.18, bloom: 0.3 } }; };
function sandbag4(scene, x, z) { H.sandbags(scene, x, z, 5, 0, '#a89868'); }

/* ============ KARTELL ============ */
SC.cartel6 = () => { fac('cartel'); const scene = GOLDSCENE('#f4d6a8'); town(scene, { at: 2500 });
  put(scene, 'bsv', { x: -4.2, z: -2, ang: 2.4 });
  soldier(scene, 0.4, 17, 1.52, 'bos', { ex: { tg: 0, rc: 0 } });
  [[-3.6, 15.2, 1.3], [3.6, 15, 1.8], [-5.8, 19, 1.2], [5.6, 19.4, 1.9], [0.2, 13.2, 1.57]].forEach(([x, z, a]) => soldier(scene, x, z, a, 'uzi', { ex: { tg: 0, rc: 0 } }));
  put(scene, 'apc', { x: 6, z: -8, ang: 2.2 }); put(scene, 'hal', { x: -3, y: 16, z: -24, ang: 1.0, mv: 100 });
  BILL(scene, 40, -8, 8, 0.4, 12, 6, 17); for (let i = 0; i < 9; i++) diamond(scene, V(R(-3, 4), R(0.5, 3.5), R(15, 24)), R(0.08, 0.16));
  flag(scene, -7.4, -4, 12, '#16161a', 1.3);
  return { scene, cam: A.camera(V(0.6, 1.05, 27.5), V(0.4, 2.6, 15), 30), grade: { tint: '#ff9a50', tintA: 0.28, bloom: 0.4 } }; };
SC.cartel7 = () => { fac('cartel'); const scene = GOLDSCENE('#f0d2a4'); town(scene, { at: 2500 });
  put(scene, 'shm', { x: -2.6, z: 14, ang: 1.62, mv: 40 }); put(scene, 'apc', { x: 3, z: 0, ang: 1.55, mv: 50 }); put(scene, 'shm', { x: -3, z: -16, ang: 1.57, mv: 40 }); put(scene, 'apc', { x: 3, z: -32, ang: 1.57, mv: 50 });
  put(scene, 'hal', { x: 0, y: 11, z: -4, ang: 1.5, mv: 100 }); put(scene, 'hal', { x: -6, y: 15, z: -26, ang: 1.55, mv: 100 });
  [[5.4, 18, 1.6], [5.9, 12, 1.5], [-5.6, 6, 1.6]].forEach(([x, z, a]) => soldier(scene, x, z, a, 'uzi', { ex: { tg: 0, rc: 0 }, mv: 30 }));
  for (const [x, z] of [[-4.5, 10], [4.6, -8], [-4.6, -26]]) flag(scene, x, z, 10, '#16161a', 1.2); BILL(scene, 16, -8, 8, 1, 12, -6, 10);
  return { scene, cam: A.camera(V(0.8, 1.5, 36), V(0, 4.4, -30), 36), grade: { tint: '#ffb870', tintA: 0.26, bloom: 0.35 } }; };
SC.cartel8 = () => { fac('cartel'); const scene = NIGHTSCENE(); town(scene, { at: 2400, dark: true });
  const n1 = put(scene, 'nar', { x: 1.2, z: 12, ang: 2.2, mv: 100, ex: { rc: 0.3 } }); put(scene, 'nar', { x: -2.8, z: -2, ang: 1.9, mv: 100 }); put(scene, 'bik', { x: 3.6, z: -12, ang: 1.5, mv: 120 });
  A.tracer(scene, at(n1, 1, 2.8, 0.5), V(-4, 4, -30), '#fff1a8', 0.05); A.tracer(scene, at(n1, 0.4, 2.9, -0.6), V(2, 2, -34), '#fff1a8', 0.05); A.flash(scene, at(n1, 1, 2.8, 0.5), V(0, 0, -1), 1.6, '#ffd890');
  light(scene, V(2, 5, 17), '#ff2fa0', 12, 40); light(scene, V(-3, 5, 6), '#22e6ff', 10, 40); A.smoke(scene, V(-3, 0.6, 14), { n: 12, r: 2.6, h: 3, color: '#a890c0', op: 0.4, drift: -4 });
  for (const [x, z] of [[-6, -20], [6.5, -34]]) BURN(scene, x, z, 1.4); BILL(scene, 36, -9, 9, 0.4, 9, -20, 12);
  return { scene, cam: A.camera(V(-1.6, 1.5, 26), V(0.4, 2.6, -2), 40), grade: { tint: '#c06aff', tintA: 0.22, bloom: 0.6 } }; };
SC.cartel9 = () => { fac('cartel'); const scene = GOLDSCENE('#f2cc98'); town(scene, { at: 2500 });
  [[-2.2, 14, 1.52], [2.4, 8, 1.6], [-6, 2, 1.45], [6, -4, 1.7], [0, -12, 1.55], [-3.5, -20, 1.5], [3.8, -26, 1.6]].forEach(([x, z, a]) => put(scene, 'bik', { x, z, ang: a, mv: 120 }));
  for (const [x, z, s] of [[-3, 6, 2.4], [3, 0, 2.8], [0, -6, 3.4], [-4, -18, 4]]) DUST(scene, x, z, s, 0.3);
  for (let i = 0; i < 8; i++) A.sprite(scene, A.puffTex, V(R(-6, 6), R(0.2, 2.4), R(-14, 6)), R(1, 2), '#e8c890', 0.22, false);
  return { scene, cam: A.camera(V(0.5, 0.95, 26), V(0.2, 1.7, 0), 30), grade: { tint: '#ff9a50', tintA: 0.3, bloom: 0.45 } }; };
SC.cartel10 = () => { fac('cartel'); const scene = NIGHTSCENE(); town(scene, { at: 2500, dark: true });
  const h = put(scene, 'hal', { x: 1, y: 6.4, z: 14, ang: 2.0, mv: 100 }); light(scene, V(1, 5, 15), '#cfe6ff', 14, 60); A.flash(scene, at(h, 2, -0.2, 1), V(0, -0.3, -1), 2, '#ffd890');
  A.trail(scene, at(h, 2, -0.2, 1), V(-3, 2, -40), { n: 26, r: 0.3, op: 0.55, head: '#ffb84a' }); A.boom(scene, V(-3, 3, -42), 4); light(scene, V(-3, 4, -40), '#ff8a30', 10, 100);
  put(scene, 'shm', { x: -2.8, z: -18, ang: 1.57, mv: 30 }); put(scene, 'bsv', { x: 3, z: -6, ang: 1.7, mv: 40 });
  [[-4.6, 4, 1.5], [5, 0, 1.6]].forEach(([x, z, a]) => soldier(scene, x, z, a, 'uzi', { ex: { tg: 1, rc: 0.4 } })); for (const [x, z] of [[-6, -10], [6.4, -26]]) BURN(scene, x, z, 1.6);
  BILL(scene, 16, -8, 8, 1, 9, -6, 8);
  return { scene, cam: A.camera(V(-3.4, 1.8, 28), V(0.6, 5.2, 4), 44), grade: { tint: '#7a8cff', tintA: 0.2, bloom: 0.6 } }; };

/* ============ KRASNY VEKTOR ============ */
SC.krasny6 = () => { fac('krasny'); const scene = DUSKSCENE(); town(scene, { at: 2400 });
  put(scene, 'vol', { x: 0.6, z: 10, ang: -1.57, ex: { er: 1, rc: 0 } }); A.smoke(scene, V(0.6, 0.6, 18), { n: 14, r: 2.4, h: 4, color: '#b8a890', op: 0.34, drift: 0, grow: 1.5 }); A.sprite(scene, A.glowTex, V(0.6, 2.2, 16), 4.5, '#ffb040', 0.7); light(scene, V(0.6, 3, 16), '#ffa040', 8, 50);
  A.trail(scene, V(0.6, 7, 6), V(1, 50, -20), { n: 54, r: 1, op: 0.6, color: '#f4eadc', head: '#ffd070' }); A.trail(scene, V(1, 50, -20), V(4, 150, -70), { n: 36, r: 1.2, op: 0.4, color: '#f4eadc', head: '#ffd070' });
  [[-4.2, 18, 0.3], [4.6, 16, 2.9], [-5.6, 12, 0.1]].forEach(([x, z, a]) => soldier(scene, x, z, a, 'rek0', { ex: { tg: 0, rc: 0 } }));
  put(scene, 'zar', { x: -3.4, z: -10, ang: 1.0 }); put(scene, 'tgr', { x: 4.4, z: -8, ang: 2.3 }); flag(scene, 5.2, -8, 11, '#c8342c', 1.3);
  return { scene, cam: A.camera(V(-1.6, 1.0, 26), V(0.8, 11, -10), 54), grade: { tint: '#ff8a50', tintA: 0.28, bloom: 0.38 } }; };
SC.krasny7 = () => { fac('krasny'); const scene = GOLDSCENE('#f0c898'); town(scene, { at: 2500 });
  put(scene, 'zar', { x: -2.8, z: 14, ang: 1.6, mv: 50 }); put(scene, 'btr', { x: 3, z: 0, ang: 1.55, mv: 60 }); put(scene, 'zar', { x: -3, z: -16, ang: 1.57, mv: 50 }); put(scene, 'bab', { x: 3, z: -34, ang: 1.57, mv: 50 });
  put(scene, 'vos', { x: 0, y: 12, z: -6, ang: 1.5, mv: 100 }); put(scene, 'tgr', { x: -5.6, z: 28, ang: 1.5, mv: 80 });
  [[5.5, 14, 1.55], [5.9, 8, 1.6], [-5.4, 3, 1.5], [1, 24, 1.57]].forEach(([x, z, a], i) => soldier(scene, x, z, a, i % 2 ? 'eli' : 'rek0', { ex: { tg: 0, rc: 0 }, mv: 40 }));
  flag(scene, -5.2, 4, 12, '#c8342c', 1.3); flag(scene, 5.2, -6, 12, '#c8342c', 1.8); chimney(scene, -26, -90, 50); DUST(scene, -2.8, 18, 2.6, 0.3);
  return { scene, cam: A.camera(V(0.6, 1.5, 38), V(0, 4.6, -30), 36), grade: { tint: '#ffa860', tintA: 0.28, bloom: 0.38 } }; };
SC.krasny8 = () => { fac('krasny'); const scene = NIGHTSCENE(); town(scene, { at: 2400, dark: true });
  const bb = put(scene, 'bab', { x: -1.2, z: 8, ang: -1.5, ex: { rc: 0.8 } });
  for (let i = 0; i < 16; i++) { const o = at(bb, 0.4, 3.6, (i % 8 - 3.5) * 0.4); A.trail(scene, o, V(-6 + (i % 8) * 2 + R(-2, 2), 40 + (i % 4) * 5, -120 - i * 4), { n: 44, r: 0.7, op: 0.65, color: '#e8d8c8', head: '#ffd070' }); }
  A.sprite(scene, A.glowTex, at(bb, 1.5, 3.4), 14, '#ffa850', 0.9); light(scene, at(bb, 3, 5), '#ffa850', 12, 90); A.smoke(scene, at(bb, 0, 1.5), { n: 10, r: 2.4, h: 3, color: '#bfae98', op: 0.5, drift: 2 });
  for (let i = 0; i < 6; i++) { const x = R(-60, 60), z = R(-260, -140); A.boom(scene, V(x, R(3, 9), z), R(5, 9)); light(scene, V(x, 8, z + 20), '#ff7a30', 5, 200); }
  soldier(scene, 4.2, 12, -1.6, 'eli', { ex: { tg: 0, rc: 0 } }); soldier(scene, -5.4, 4, -1.4, 'rek0', { ex: { tg: 0, rc: 0 } }); flag(scene, 5.6, 6, 10, '#c8342c', 1.3);
  return { scene, cam: A.camera(V(3.8, 1.5, 22), V(-1, 9, -50), 52), grade: { tint: '#ff6a3a', tintA: 0.24, bloom: 0.6 } }; };
SC.krasny9 = () => { fac('krasny'); const scene = DUSKSCENE(); town(scene, { at: 2500 });
  const lo = put(scene, 'lob', { x: 1.8, z: 4, ang: -1.5, mv: 20, ex: { rc: 0.4 } }); jetFire(scene, at(lo, 5.4, 2.4), V(1.8, 1.6, -30), 0.8, 8); light(scene, V(1.8, 3, -12), '#ff8a30', 14, 80);
  const sc = soldier(scene, -3.6, 10, -1.6, 'flame', { ex: { tg: 1, rc: 0.3 } }); jetFire(scene, at(sc, 1.6, 1.4), V(-4, 1.2, -14), 0.5, 6);
  soldier(scene, -6, 15, -1.55, 'rek0', { ex: { tg: 1, rc: 0.5 } }); soldier(scene, 5.4, 12, -1.65, 'eli', { ex: { tg: 1, rc: 0.5 } });
  for (const [x, z, s] of [[-6, -16, 1.8], [6.4, -26, 2.2], [-6, -40, 2.4]]) BURN(scene, x, z, s); put(scene, 'kol', { x: 2, z: -36, ang: 1.4 }); fire(scene, V(2, 2, -36), 1.4);
  return { scene, cam: A.camera(V(-1.2, 1.4, 20), V(0.4, 3.4, -24), 44), grade: { tint: '#ff7a40', tintA: 0.26, bloom: 0.65 } }; };
SC.krasny10 = () => { fac('krasny'); const scene = GOLDSCENE('#f2c690'); town(scene, { at: 2500 });
  put(scene, 'vos', { x: -1.4, y: 6.2, z: 8, ang: 2.0, mv: 100 }); put(scene, 'vos', { x: 7, y: 14, z: -12, ang: 1.5, mv: 100 }); put(scene, 'vos', { x: -8, y: 20, z: -30, ang: 1.4, mv: 100 });
  A.trail(scene, V(-1, 5.4, 8), V(-4, 1, -26), { n: 30, r: 0.35, op: 0.6, head: '#ffb84a' }); A.boom(scene, V(-4, 2, -28), 3.4); light(scene, V(-4, 4, -26), '#ff8a30', 8, 80);
  const e = soldier(scene, 3.0, 20, 1.9, 'eli', { ex: { tg: 1, rc: 0.4 } }); shoot(scene, e, { f: 1.4, up: 1.5, to: V(-5, 3, -30), s: 1.2, n: 3 }); soldier(scene, -3.4, 22, 1.7, 'rek0', { ex: { tg: 1, rc: 0.3 } });
  flag(scene, 5.4, 4, 11, '#c8342c', 1.2); put(scene, 'btr', { x: -3.6, z: -8, ang: 1.5 });
  return { scene, cam: A.camera(V(1.4, 1.5, 32), V(-0.4, 5.2, 2), 40), grade: { tint: '#ffa050', tintA: 0.28, bloom: 0.4 } }; };

/* ============ REBELLEN ============ */
SC.freedom6 = () => { fac('freedom'); const scene = GOLDSCENE('#f0d2a0'); town(scene, { at: 2500 });
  put(scene, 'pkr', { x: -1.4, z: 20, ang: 1.62, mv: 100 }); put(scene, 'tec', { x: 3, z: 8, ang: 1.5, mv: 110, ex: { rc: 0.2 } }); put(scene, 'tec', { x: -3.4, z: -6, ang: 1.6, mv: 110 }); put(scene, 'tec', { x: 3, z: -22, ang: 1.57, mv: 110 });
  for (const [x, z, s] of [[-3, 14, 3], [3, 2, 3.4], [-3, -12, 3.8], [3, -28, 4]]) DUST(scene, x, z, s, 0.45);
  [[5.2, 26, 1.5, 'gue'], [-5, 24, 1.6, 'rkt'], [5.6, 16, 1.55, 'gue']].forEach(([x, z, a, w]) => soldier(scene, x, z, a, w, { ex: { tg: 0, rc: 0 }, mv: 60 })); flag(scene, 5.4, 4, 9, '#d8382f', 1.1);
  return { scene, cam: A.camera(V(0.4, 1.2, 42), V(0.2, 2.9, -10), 30), grade: { tint: '#ffb060', tintA: 0.28, bloom: 0.45 } }; };
SC.freedom7 = () => { fac('freedom'); const scene = GOLDSCENE('#f0cc98'); town(scene, { at: 2500 });
  put(scene, 'plz', { x: 0.4, z: 10, ang: 1.6, mv: 50 }); DUST(scene, 0.4, 14, 3.4, 0.45); DUST(scene, -2, 16, 2.4, 0.4);
  H.sandbags(scene, -4, 4, 8, 0, '#a89868'); for (let i = 0; i < 12; i++) A.box(scene, R(0.4, 1.2), R(0.3, 0.9), R(0.4, 1.2), '#9a8a68', R(-4, 4), 0, R(15, 19), R(0, 3));
  [[-4.8, 26, 1.5, 'gue'], [-2.4, 28, 1.6, 'mol'], [3.4, 27, 1.55, 'gue'], [5.2, 22, 1.5, 'rkt']].forEach(([x, z, a, w]) => soldier(scene, x, z, a, w, { ex: { tg: 1, rc: 0.4 }, mv: 40 }));
  put(scene, 'kol', { x: 3.4, z: -18, ang: -1.0 }); fire(scene, V(3.4, 1.8, -18), 1.2); flag(scene, -5.4, 6, 10, '#d8382f', 1.2);
  return { scene, cam: A.camera(V(-1.6, 1.4, 38), V(0.4, 2.5, 8), 32), grade: { tint: '#ffb060', tintA: 0.28, bloom: 0.4 } }; };
SC.freedom8 = () => { fac('freedom'); const scene = NIGHTSCENE(); town(scene, { at: 2500, dark: true });
  H.sandbags(scene, -4.4, 8, 9, 0, '#8a7a58'); H.sandbags(scene, -4.4, 8.9, 9, 0, '#8a7a58');
  const th = soldier(scene, 0.6, 12, -1.65, 'mol', { y: 0, ex: { tg: 1, rc: 0.5 } }); A.trail(scene, at(th, 1.2, 2.5), V(1.6, 7, -14), { n: 20, r: 0.25, op: 0.5, head: '#ff7a1a' }); A.sprite(scene, A.glowTex, at(th, 1, 2.6), 4, '#ff7a1a', 0.9);
  put(scene, 'zar', { x: 1.2, z: -34, ang: 1.6, mv: 30 }); A.boom(scene, V(1.6, 3.4, -30), 3.8); light(scene, V(1.4, 4, -26), '#ff7a30', 12, 100); fire(scene, V(1.2, 2.6, -34), 1.4);
  [[-3, 11, -1.6], [-6, 11.6, -1.7], [4, 13, -1.6]].forEach(([x, z, a]) => soldier(scene, x, z, a, 'gue', { ex: { tg: 1, rc: 0.4 } })); BURN(scene, -6.4, -16, 1.5); BURN(scene, 6.6, -6, 1.3); flag(scene, 5.4, 12, 10, '#d8382f', 1.3);
  return { scene, cam: A.camera(V(-0.8, 1.7, 20), V(1.4, 3.4, -24), 42), grade: { tint: '#ff7a50', tintA: 0.22, bloom: 0.6 } }; };
SC.freedom9 = () => { fac('freedom'); const scene = GOLDSCENE('#f2d09a'); town(scene, { at: 2500 });
  put(scene, 'dhe', { x: 0.6, y: 7, z: 12, ang: 1.9, mv: 100 }); put(scene, 'dhe', { x: 7, y: 16, z: -14, ang: 1.5, mv: 100 });
  for (const [x, z, a] of [[-3.2, 20, 1.2], [3.4, 19, 2.0], [-5.4, 24, 1.3], [5.8, 23, 1.9], [0.4, 27, 1.57], [-1.8, 16, 1.1]]) soldier(scene, x, z, a, 'gue', { ex: { tg: 0, rc: 0 } });
  flag(scene, -1.4, 6, 11, '#d8382f', 1.5); put(scene, 'tec', { x: 4.6, z: 4, ang: 2.2 }); put(scene, 'pkr', { x: -4, z: -14, ang: 1.1 });
  return { scene, cam: A.camera(V(1.4, 1.3, 36), V(0.2, 5.4, 12), 40), grade: { tint: '#ffb060', tintA: 0.28, bloom: 0.4 } }; };
SC.freedom10 = () => { fac('freedom'); const scene = GOLDSCENE('#f0cd98'); town(scene, { at: 2500 });
  [[-2.4, 12, 1.52], [2.6, 6, 1.6], [-6, 2, 1.45], [6, -2, 1.7], [0.2, -10, 1.55], [-3.2, -18, 1.5], [4, -22, 1.6]].forEach(([x, z, a], i) => soldier(scene, x, z, a, i % 3 === 1 ? 'gur' : 'gur', { mv: 160, ex: { tg: 0, rc: 0 } }));
  for (const [x, z, s] of [[-3, 4, 2.4], [3, -2, 2.8], [0, -12, 3.6]]) DUST(scene, x, z, s, 0.28); put(scene, 'dhe', { x: 4, y: 13, z: -24, ang: 1.5, mv: 100 });
  soldier(scene, -5.6, 22, 1.5, 'rkt', { ex: { tg: 1, rc: 0.4 } });
  return { scene, cam: A.camera(V(0.4, 0.95, 24), V(0.2, 2.0, 0), 30), grade: { tint: '#ffb060', tintA: 0.28, bloom: 0.45 } }; };

/* ============ oil field props (replace the old lattice derricks): a pumpjack and a flare stack ============ */
const MT = (c) => new THREE.MeshLambertMaterial({ color: c });
const bx = (g, w, h, d, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), MT(c)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
A.flareStack = (scene, x, z, h) => {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.02, h * 0.03, h, 10), MT('#6a625a')); pipe.position.y = h / 2; pipe.castShadow = true; g.add(pipe);
  for (let i = 1; i < 6; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.036, h * 0.036, h * 0.012, 10), MT('#4a443e')); r.position.y = (i / 6) * h; g.add(r); }
  // stay cables
  for (let k = 0; k < 3; k++) { const a = k * 2.094, c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, h * 0.9, 4), MT('#2a2622')); c.position.set(Math.cos(a) * h * 0.2, h * 0.45, Math.sin(a) * h * 0.2); c.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); g.add(c); }
  bx(g, h * 0.12, h * 0.05, h * 0.12, '#2e2a26', 0, h, 0);
  // pumpjack next to it
  const p = new THREE.Group(); p.position.set(h * 0.5, 0, h * 0.1); p.rotation.y = R(-0.4, 0.4);
  bx(p, 3.4, 0.5, 1.6, '#3a3632', 0, 0.25, 0); bx(p, 0.35, 3.2, 0.35, '#8a2a1e', 0.4, 1.9, 0.5); bx(p, 0.35, 3.2, 0.35, '#8a2a1e', 0.4, 1.9, -0.5);
  const beam = new THREE.Group(); beam.position.set(0.4, 3.5, 0); beam.rotation.z = R(-0.2, 0.2); bx(beam, 4.8, 0.36, 0.5, '#a8321f', 0, 0, 0); bx(beam, 0.7, 0.9, 0.5, '#a8321f', 2.5, -0.1, 0); bx(beam, 1.0, 1.2, 0.9, '#2a2622', -2.4, -0.5, 0); p.add(beam);
  bx(p, 0.12, 2.6, 0.12, '#cfc8b8', 2.8, 1.6, 0); g.add(p); scene.add(g);
  return V(x, h + 1.6, z);
};
