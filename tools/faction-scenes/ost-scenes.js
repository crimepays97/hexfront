// ost-scenes.js - the action pictures on Vostokgorod, two for each faction (Bene 31.12.2026: gripping, believable scenes that catch the gloom of the deserted town).
// Places in metres of the quarter (ost/plan.js): the avenue runs along z = 128, the river through x = 0, bridges at z = -150, 40 (steel) and 130 (stone).
// Angles: 0 looks east (+x), a quarter turn south (+z). Arrangement, cameras, light and figures chosen by the AI. Dev only.
const S = window.__shot, { V, tip, unit, man, walk, shoot, wreck, flash, tracers, cannon, line, plume, blaze, puff, burst, rocket, flame, beams, camera, mood, at, dirOf, yAt, R } = S, Q = Math.PI / 2, P = Math.PI, SC = (window.__scenes = {});
const TANK = 1.3, HELI = 2.3, CAR = 1.15;

// ================= Terra Magnum =================
/** The bridgehead: a main battle tank takes the stone bridge against the low sun, riflemen in its lee, a Cobra over the river. */
SC.aegis1 = () => {
  mood({ sun: [0.86, 0.2, 0.3], sunCol: '#ffc590', sunI: 3.6, hemiI: 0.6, fog: [0.0046, 0.05, 0.0006], fogCol: '#a8a297', exp: 0.84 });
  camera([-11.6, 0.5, 132.6], [3, 3.7, 128.2], 36, 0.035);
  const k = unit('kol', 2, 128.6, P, { s: TANK, ta: P + 0.22, ex: { rc: 1 } }), mz = tip(k, null, { minY: 1.4 }); cannon(mz.p, mz.ang, 1, { len: 16 });
  puff(6.5, 126.2, { H: 2.6, r1: 3, dens: 0.3 }); puff(7, 131.2, { H: 2.6, r1: 3, dens: 0.3 });
  for (const [x, z, st] of [[7.4, 123.9, 0], [8.2, 133, 9], [12.5, 124.6, 4], [14.6, 131.6, 13], [19, 124.2, 7], [22, 130.6, 2], [27, 126, 11]]) walk('ak', x, z, P + R(-0.08, 0.08), { step: st });
  shoot('ak', -3.4, 123.4, P - 0.1, { ex: { cs: 1 }, h: 1.02, far: 14 }); walk('jav', 3.6, 134.2, P + 0.05, { step: 5 });
  const h = unit('dro', 27, 124.4, P + 0.12, { s: HELI, y: 8, pitch: 0.17, roll: -0.1 }), hz = tip(h, P + 0.12, {}); flash(hz.p, P + 0.12, 0.7, { up: -0.2 }); tracers(hz.p, P + 0.12, { n: 4, up: -0.24, far: 12, from: 1, th: 0.02, len: 0.8 });
  wreck('btr', 62, 131.5, 0.5, { s: 1.2 }); plume(62, 131.5, 70, { r1: 13 }); plume(128, 120, 90, { r1: 20, fire: 0 }); plume(96, 150, 50, { r1: 10, fire: 1.4 });
  return 1500;
};
/** Overwatch: a sniper and a Javelin on the roof of the nine-storey block, the avenue and the bridge deep below them in the haze. */
SC.aegis2 = () => {
  mood({ sun: [0.45, 0.3, 0.6], sunCol: '#ffc48e', sunI: 3.0, hemiI: 0.78, fog: [0.0042, 0.035, 0.0007], fogCol: '#aaa59b', exp: 0.84 });
  const y = 26.8; camera([70.6, y + 2.6, 101.2], [-11, 6, 129], 36); // the roof of the nine-storey block: floor 26.8, west edge x 66.6, parapet 0.7 (measured)
  man('snp', 67.72, 103.0, 2.82, { y, ex: { cs: 1, tg: 1, rc: 0.1 } });
  const j = man('jav', 67.25, 101.5, 2.84, { y, ex: { cs: 1, tg: 1, rc: 0.8 } }), jz = tip(j, 2.84, { minY: 0.8 });
  rocket(jz.p, V(44, y + 2.9, 109), { r: 0.3, n: 44, op: 1.5 });
  // below: the column they called the strike on
  unit('zar', 6, 128, 0.1, { foe: 1, s: TANK }); unit('btr', -12, 130, 0, { foe: 1, s: 1.2 }); wreck('tgr', 24, 126, 0.4, { s: CAR }); plume(24, 126, 46, { r1: 9, fire: 1.2 });
  burst(-11, 129, 0.9, 0.42); for (const [x, z] of [[-24, 126], [-28, 131], [-32, 127.5], [-36, 132], [-17, 133.5], [-41, 128.6]]) walk('eli', x, z, 0, { foe: 1 });
  unit('tgr', -52, 127, 0, { foe: 1, s: CAR }); unit('zar', -70, 130, 0, { foe: 1, s: TANK });
  plume(-150, 60, 110, { r1: 26, fire: 0 }); plume(-230, 150, 80, { r1: 18, fire: 0 }); plume(-60, 210, 60, { r1: 14, fire: 0 });
  return 1500;
};

// ================= Krasny Vektor =================
/** The fire roller: flamethrower men clear a five-storey block at dusk, the Lobster behind them. Their fire is the only light. */
SC.krasny1 = () => {
  mood({ sun: [-0.7, 0.12, 0.6], sunCol: '#c98a6a', sunI: 0.45, hemiI: 0.22, fog: [0.0052, 0.045, 0.0009], fogCol: '#3a302d', exp: 0.9, env: 0.12, volSun: 0.25, volAmb: 0.22 });
  camera([-96.5, 1.2, 50.5], [-112, 4.2, 31], 30, -0.03);
  for (const [x, z, a, len] of [[-100.6, 46.6, -Q - 0.04, 17], [-102.6, 41, -Q + 0.05, 12.5], [-109.6, 40.6, -Q - 0.05, 12]]) { const m = man('flame', x, z, a, { ex: { tg: 1, rc: 0.4, lit: 1 } }), t = tip(m, a, { minY: 0.8 }); flame(t.p, a, len, { up: 0.1, n: 200 }); }
  const lb = unit('lob', -117, 37.8, -Q + 0.06, { s: 1.15, ta: -Q + 0.1 }), lz = tip(lb, -Q + 0.1, { minY: 2.2 }); flame(lz.p, -Q + 0.1, 7.5, { w: 1.5, n: 220, up: 0.09, ball: 0.3 });
  walk('rek0', -98.4, 44.2, -Q - 0.2, { step: 3 }); walk('rek0', -113.5, 44.5, -Q + 0.1, { step: 9 }); shoot('eli', -106.4, 44.8, -Q - 0.25, { far: 10, up: 0.25 });
  blaze(-110, 8.4, 26.7, 1.5, { far: 26, power: 9 }); blaze(-103, 5.6, 26.7, 1.2, { power: 9 }); blaze(-118, 2.6, 26.8, 1.6, { power: 9 }); blaze(-96.5, 2.6, 26.8, 1.2, { power: 8 }); blaze(-124.5, 11.2, 26.7, 1.1, { power: 8 }); blaze(-131, 5.6, 26.7, 1.2, { power: 8 });
  plume(-110, 26.4, 60, { y: 10, r1: 14, fire: 0 }); plume(-99, 26.6, 40, { y: 7, r1: 9, fire: 0 }); plume(-121, 26.6, 46, { y: 12, r1: 10, fire: 0 });
  return 1800;
};
/** The column in the fog: Zar, BTR-97 and Tigr come out of the mist of the avenue, recruits on foot beside them, a Vostok-7 above; far behind a Babushka fires. */
SC.krasny2 = () => {
  mood({ sun: [0.93, 0.13, -0.08], sunCol: '#e8d6c0', sunI: 1.5, hemiI: 0.82, fog: [0.011, 0.03, 0.0015], fogCol: '#989b97', exp: 0.78 });
  camera([31, 0.6, 131.4], [70, 3.4, 127.2], 17.5);
  unit('zar', 58, 127.6, P, { s: TANK, ta: P - 0.12 }); beams(58, 127.6, P, { out: 4.3, hw: 1.3, h: 1.45 });
  unit('btr', 79, 124.9, P, { s: 1.2 }); beams(79, 124.9, P, { out: 3.9, hw: 1.2, h: 1.6 });
  unit('tgr', 97, 130, P, { s: CAR }); beams(97, 130, P, { out: 2.4, hw: 0.9, h: 1.2 }); unit('zar', 118, 126.4, P, { s: TANK }); beams(118, 126.4, P, { out: 4.3, hw: 1.3, h: 1.45 });
  for (const [x, z, st, w] of [[51, 132.6, 0, 'rek0'], [55.5, 122.4, 8, 'eli'], [61, 133.4, 5, 'rek0'], [66, 121.6, 12, 'rek0'], [70.5, 133, 3, 'eli'], [76, 131.6, 9, 'rek0'], [84, 121.2, 6, 'rek0'], [90, 133.2, 1, 'rek0']]) walk(w, x, z, P + R(-0.06, 0.06), { step: st });
  walk('rpg', 46.5, 123.9, P, { step: 4 }); walk('eli', 44.6, 131, P + 0.05, { step: 10 }); walk('flame', 49.4, 129.9, P, { step: 15 });
  unit('vos', 86, 131, P, { s: HELI, y: 1, pitch: 0.14, roll: 0.05 });
  return 1500;
};

// ================= La Familia =================
/** Drive-by: a Narco pickup tears down the avenue past the mural block, the men on its bed firing, a machete biker beside it. */
SC.cartel1 = () => {
  mood({ sun: [-0.9, 0.2, 0.32], sunCol: '#ffbe84', sunI: 3.4, hemiI: 0.7, fog: [0.0032, 0.05, 0.0005], fogCol: '#aaa59b', exp: 0.84 });
  camera([-134.2, 0.72, 134.6], [-147.2, 1.75, 128.2], 36, 0.11);
  const fire = (m, x, z, ang, list, far) => { for (const [f, sd, a] of list) { const t = tip(m, a, { near: at(x, yAt(x, z) + 2.1, z, ang, f, sd), r: 1.5, minY: 1.5 }); flash(t.p, a, 0.4, { up: -0.06 }); tracers(t.p, a, { n: 4, far, from: 1.5, up: -0.07, th: 0.02, len: 1.1 }); } };
  const n1 = unit('nar', -147, 128, 0.06, { s: CAR, ex: { ga: -1.9, na: [-1.97, -1.85], ns: 3 }, mv: 160 }); fire(n1, -147, 128, 0.06, [[-1.7, -0.5, -1.97], [-2.0, 0.45, -1.85], [0.75, -1.0, -1.9]], 9);
  puff(-151.5, 127, { H: 2.4, r1: 3, dens: 0.4 }); puff(-156, 128.6, { H: 3, r1: 4, dens: 0.32 });
  unit('bik', -150.6, 132.6, 0.04, { s: 1.1, mv: 160, roll: 0.14 }); puff(-154.5, 132.6, { H: 1.8, r1: 2.4, dens: 0.3 });
  const n2 = unit('nar', -169, 125.4, 0.05, { s: CAR, ex: { ga: -1.0, na: [-1.05, -1.2], ns: 2 }, mv: 160 }); fire(n2, -169, 125.4, 0.05, [[-1.7, -0.5, -1.05], [-2.0, 0.45, -1.2]], 12);
  puff(-174, 125.2, { H: 2.6, r1: 3.6, dens: 0.35 });
  // the men they are shooting at, behind a burning jeep on the lawn of the block
  wreck('tgr', -152, 116, 0.7, { s: CAR }); plume(-152, 116, 38, { r1: 8, fire: 1.1 });
  shoot('rek0', -155.2, 117.6, 0.95, { foe: 1, ex: { cs: 1 }, h: 1.02, far: 8 }); shoot('eli', -148.6, 114.4, 1.25, { foe: 1, far: 8 }); man('rek0', -157.6, 114.6, 0.8, { foe: 1, ex: { tg: 0, cs: 1 } });
  for (let i = 0; i < 7; i++) S.sprite(V(-147 + R(-1.6, 1.6), R(0.8, 1.9), 126.9), R(0.05, 0.12), '#ffd9a0', 1); // sparks where the answer strikes the truck's side
  return 1500;
};
/** El Jefe: the boss walks the steel bridge with his sicarios and does not look back at what burns behind him. */
SC.cartel2 = () => {
  mood({ sun: [0.9, 0.1, 0.02], sunCol: '#ff9a5a', sunI: 1.3, hemiI: 0.38, fog: [0.006, 0.04, 0.0009], fogCol: '#6a4c3a', exp: 0.95, env: 0.2, volSun: 0.5, volAmb: 0.4 });
  camera([-33, 0.78, 40], [0, 2.5, 40], 17);
  walk('bos', -20, 40, P, { mv: 22 });
  for (const [x, z, st, a] of [[-16.4, 37.4, 5, 0.04], [-16.2, 42.7, 11, -0.05], [-11.8, 36, 2, 0.1], [-11.6, 44, 8, -0.1]]) walk('sic', x, z, P + a, { mv: 22, step: st });
  walk('fco', -6.6, 38.3, P, { mv: 22, step: 6 }); walk('uzi3', -6, 42.1, P, { mv: 22, step: 14 });
  unit('bsv', 3, 40, P, { s: CAR, ex: { empty: 1 } }); beams(3, 40, P, { out: 2.75, hw: 0.85, h: 1.05, size: 0.34, haze: 0.05, power: 10 });
  unit('shm', 27, 43.2, P - 0.06, { s: TANK }); unit('hal', 62, 37, P + 0.15, { s: HELI, y: 3, pitch: 0.12, roll: 0.1 });
  burst(66, 40, 1.5, 0.5); burst(86, 52, 1.1, 2.4, { seed: 5.1 }); plume(104, 30, 100, { r1: 22, fire: 2.2 }); plume(58, 70, 60, { r1: 12, fire: 1.6 }); wreck('kol', 52, 37, 0.4, { s: TANK }); blaze(52, 1, 37, 1.7);
  return 1800;
};

// ================= Nunca Voltar =================
/** The ambush between the garages: a Panzerfaust from behind a wreck into the front of a Zar, a Molotov in the air, rifles on the roofs. */
SC.freedom1 = () => {
  mood({ sun: [-0.5, 0.3, -0.8], sunCol: '#e6d2ba', sunI: 1.2, hemiI: 0.62, fog: [0.0095, 0.04, 0.0013], fogCol: '#8d8f8a', exp: 0.78 });
  camera([-175, 1.3, -186.4], [-150, 2, -188.6], 33, 0.03);
  const rm = man('rkt', -170.6, -188.1, -0.02, { ex: { cs: 1, tg: 1, rc: 1 } }), rz = tip(rm, -0.02, { minY: 0.8 }); rocket(rz.p, V(-159.5, 1.75, -188.35), { r: 0.24, n: 60, arc: 0.12, op: 1.7 }); puff(-172.6, -188.3, { H: 1.6, r1: 2, dens: 0.3 });
  unit('zar', -148, -188.2, P, { foe: 1, s: TANK, ta: P - 0.06 }); beams(-148, -188.2, P, { out: 4.3, hw: 1.3, h: 1.45 });
  for (const [x, z, st] of [[-141.5, -185.2, 0], [-138, -189.2, 7], [-134, -186, 3]]) walk('eli', x, z, P, { foe: 1, step: st });
  // from the roof of the garages: a bottle already in the air
  man('mol', -158.6, -192.9, 0.5, { y: 3.1, ex: { tg: 1, rc: 0.7 } }); for (let i = 0; i < 6; i++) { const t = i / 5, p = V(-157.8 + t * 6.6, 4.9 + Math.sin(t * 2.4) * 1.5 - t * 2.2, -192.5 + t * 3); S.sprite(p, 0.34 - t * 0.04, i === 5 ? '#ffd27a' : '#ff8a2a', 0.2 + t * 0.75, i === 5 ? S.glow : S.fireT); } S.lamp(V(-151.2, 4, -189.5), '#ff8a30', 3, 9);
  shoot('gue', -163.5, -177.4, 0.72, { y: 3.1, ex: { cs: 1 }, h: 1.02, far: 12, up: -0.12 }); shoot('gue', -155.4, -177.3, 1.0, { y: 3.1, far: 8, up: -0.2 }); shoot('gue', -166.2, -192.6, 0.2, { y: 3.1, ex: { cs: 1 }, h: 1.02, far: 12, up: -0.1 });
  man('rsn', -149, -177.2, 1.4, { y: 3.1, ex: { cs: 1 } });
  wreck('tgr', -128, -186.5, 2.6, { s: CAR }); plume(-128, -186.5, 34, { r1: 8, fire: 1 }); plume(-120, -160, 70, { r1: 15, fire: 0 });
  return 1500;
};
const sprite0 = (p) => { S.sprite(p, 2.2, '#ffb060', 0.9, S.star); S.sprite(p, 1, '#fff2d0', 1); S.lamp(p, '#ffb060', 9, 12); };
/** The charge: mounted guerilleros gallop for the stone bridge through leaves and dust, a Technical firing past them, the scrap armour behind. */
SC.freedom2 = () => {
  mood({ sun: [-0.92, 0.15, 0.06], sunCol: '#ffba7c', sunI: 3.7, hemiI: 0.82, fog: [0.0048, 0.05, 0.0007], fogCol: '#aba59a', exp: 0.82 });
  camera([-35.6, 0.62, 134.2], [-56, 2.35, 129.6], 25, -0.06);
  for (const [x, z, st, a] of [[-46.5, 131.6, 0, 0.04], [-56.6, 126.6, 17, -0.03], [-63.5, 133.6, 9, 0.02], [-72, 129, 25, 0]]) { man('gur', x, z, a, { mv: 200, step: st, ex: { tg: 1, rc: 0.2 } }); puff(x - 3.2, z, { H: 2, r1: 2.6, dens: 0.3 }); }
  unit('tec', -80, 124.2, 0, { s: CAR, mv: 120, ta: -0.12, ex: { rc: 1 } }); flash(at(-80, 2.75, 124.2, -0.12, 1.9, 0), -0.12, 0.6); tracers(at(-80, 2.75, 124.2, -0.12, 2.4, 0), -0.12, { n: 4, far: 26, from: 3, th: 0.016, len: 1.2 }); puff(-85, 124.2, { H: 3, r1: 4, dens: 0.3 });
  unit('pkr', -96, 129.6, 0, { s: 1.2, mv: 80 }); puff(-102, 129.6, { H: 3.4, r1: 4.6, dens: 0.3 }); unit('plz', -116, 125.4, 0.03, { s: TANK, mv: 60 }); puff(-123, 125.4, { H: 3.6, r1: 5, dens: 0.3 });
  unit('dhe', -100, 130.5, 0, { s: HELI * 0.8, y: 9, pitch: 0.14, roll: 0.06 });
  burst(-62.4, 120.7, 0.6, 0.28); burst(-88, 139.5, 0.5, 1.6, { seed: 6.2 });
  plume(-200, 127, 90, { r1: 20, fire: 0 });
  return 1500;
};
const top = (x, z, w, y = 0.3, st = 10) => () => { S.camera([x, y + w * 2.4, z + 0.01], [x, y, z], 24); S.grid(Math.round((x - w * 0.9) / st) * st, Math.round((z - w * 0.5) / st) * st, x + w * 0.9, z + w * 0.5, st, y + 0.3); return 600; };
SC.topRoof = top(107, 98, 60, 27.8); SC.topGar = top(-150, -186, 50); SC.topSteel = top(0, 40, 60); SC.topYard = top(-112, 42, 50); SC.topAve = top(-100, 128, 80); SC.topBr = top(10, 128, 60);
