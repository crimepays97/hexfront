// hero-defs11.js - main menu scenes at the landmarks of the new "Classic" map (Bene 26.12.2026): hospital (aegis19, krasny15), bazaar (cartel24, freedom16),
// the battle on the square with the rider (aegis20, krasny16). The town is the real map (maps/alt-standard.js), drawn by map-view3d.js.
// Dev only, rendered by show-new.mjs in the high-quality mode. Arrangement, camera and light chosen by the AI.
const A = window.__api, { THREE, V, R } = A, H = window.__hero, { createMapScene, ALT_STD, f2w } = window.__site;
const { put, light, sunI, shoot } = H, SC = window.SCENES;
const TERRA = '#4c7d4a', NUNCA = '#d8382f', KRASNY = '#e2ae1c', FAMILIA = '#3c3c48', MAN = 13, CAR = 12;
const as = (col) => { A.current.own = col; A.current.enemy = '#6f747c'; };
const man = (scene, x, z, ang, w, o = {}) => H.soldier(scene, x, z, ang, w, { s: MAN, ...o });
const IDLE = { ex: { tg: 0, rc: 0 } };

/** The part of the map round the field point (cx, cy), which comes to lie in the origin; turn: rotation, so that a front looks at the lens (+z).
 *  Nothing of the map is left out (Bene: like the original map): the lens stands in its streets and alleys. */
function map(scene, cx, cy, { k = 6.4, turn = 0, reach = 2600 } = {}) {
  const near = (x, y) => Math.abs(x - cx) < reach && Math.abs(y - cy) < reach, m = structuredClone(ALT_STD);
  m.items = m.items.filter((i) => near(i.x, i.y));
  for (const l of Object.values(m.layers)) for (const key of Object.keys(l)) if (!near(Math.floor(key / 1000) * 100 + 50, (key % 1000) * 100 + 50)) delete l[key];
  const ms = createMapScene(() => m, { bare: true }), wrap = new THREE.Group(), g = new THREE.Group(); ms.join({ ZG: g }); ms.match({}, 0);
  g.position.copy(f2w(cx, cy)).negate(); wrap.add(g); wrap.scale.setScalar(k); wrap.rotation.y = turn; wrap.position.y = 0.03; scene.add(wrap);
  wrap.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } if (o.isLine) o.visible = false; }); wrap.updateMatrixWorld(true);
  return wrap;
}
const MOOD = {
  day: { sky: [[0, '#3f7fae'], [0.28, '#8fbad0'], [0.44, '#e6dcb8'], [0.52, '#f4e4bc'], [1, '#8a7a58']], fog: ['#dccba4', 70, 420], sun: ['#fff0d0', 3.1], at: V(-40, 52, 44), hemi: ['#dfeaf4', '#8a7650', 1.15], ground: ['#cbb690', '#a58c62'] },
  dusk: { sky: [[0, '#2a2f52'], [0.24, '#8a5262'], [0.4, '#ee9050'], [0.5, '#ffc87c'], [1, '#5a4632']], fog: ['#c08a60', 50, 330], sun: ['#ffbe80', 3.0], at: V(-52, 24, 30), hemi: ['#c8c8e4', '#6a4c34', 1.0], ground: ['#a07c50', '#614a30'] },
  night: { sky: [[0, '#0a1020'], [0.3, '#182640'], [0.5, '#3a4a66'], [1, '#1c1e22']], fog: ['#1e2c44', 40, 260], sun: ['#a8c0f0', 1.5], at: V(-30, 44, 34), hemi: ['#6a86b8', '#20222a', 1.05], ground: ['#5c5848', '#33322c'] },
};
function set(mood) {
  const m = MOOD[mood], scene = A.base(m.sky, m.fog[0], m.fog[1], m.fog[2], m.sun[0], m.at, m.hemi); sunI(scene, m.sun[1], m.sun[0]);
  A.ground(scene, { base: m.ground[0], dark: m.ground[1], rough: 0, size: 900 }); return scene;
}
const out = (scene, cam, o = {}) => ({ scene, cam, grade: { tint: '#ffd0a0', tintA: 0.16, bloom: 0.32, vig: 0.4, ...o } });
const dust = (scene, x, z, n = 14, r = 1, col = '#c8a878') => { for (let i = 0; i < n; i++) A.sprite(scene, A.puffTex, V(x + R(-2.4, 2.4) * r, R(0.2, 1.4) * r, z + R(-1.2, 1.2) * r), R(1, 2.6) * r, col, 0.36, false); };
/** A man or a vehicle fires at a point. */
const shot = (scene, u, to, o = {}) => shoot(scene, u, { f: 1.75, up: 1.95, s: 0.75, n: 2, to, ...o });
const gun = (scene, u, to, o = {}) => shoot(scene, u, { f: 6.2, up: 2.6, s: 3, n: 1, to, ...o });
const squad = (scene, list, to, base = {}) => list.map(([x, z, a, w, o = {}]) => { const { fires, ...q } = o, m = man(scene, x, z, a, w, { ...base, ...q }); if (fires !== 0 && to) shot(scene, m, to.clone().add(V(R(-2, 2), R(0, 1.6), R(-2, 2)))); return m; });
const HOSPITAL = [11650, 5500], BAZAAR = [11200, 750], SQUARE = [11400, 3050];

/* Terra Magnum holds the hospital: over the roofs towards the town, the ambulance at the door, a ring of men */
SC.aegis19 = () => { as(TERRA); const scene = set('day'); map(scene, ...HOSPITAL, { turn: Math.PI / 2, reach: 3600 });
  put(scene, 'med', { s: CAR, x: -5, z: 14.4, ang: 0.35 }); put(scene, 'hmr', { s: CAR, x: -16, z: 17, ang: 3.2, mv: 60 }); dust(scene, -11, 17, 10);
  const to = V(-42, 1.6, 20); squad(scene, [[-9.6, 21.4, 3.2, 'ak'], [-4.6, 20.6, 3.15, 'gl', { fires: 0 }], [-6.4, 23.8, 3.25, 'ak'], [0.6, 22.4, 3.2, 'ak']], to);
  squad(scene, [[1.2, 12.4, 1.2, 'ak'], [3.4, 14.6, 2.9, 'ak'], [6.6, 18.2, 3.0, 'jav'], [7.6, 14.2, 3.0, 'ak']], null, { mv: 45, ...IDLE });
  put(scene, 'dro', { s: 12, x: -30, y: 14.5, z: 19, ang: 0.3, mv: 100 }); for (const [x, z] of [[-70, -30], [-90, 10]]) A.smoke(scene, V(x, 2, z), { n: 18, r: 5, h: 40, op: 0.5, drift: 5 });
  return out(scene, A.camera(V(18.6, 8.6, 26.4), V(-7, 4.6, 9), 54), { tintA: 0.12 }); };

/* Krasny Vektor storms the hospital by night: up the street between the houses */
SC.krasny15 = () => { as(KRASNY); const scene = set('night'); map(scene, ...HOSPITAL, { turn: Math.PI / 2, reach: 3600 });
  const zar = put(scene, 'zar', { s: CAR, x: 6.8, z: 18.6, ang: 3.4, mv: 40 }); gun(scene, zar, V(-9, 9, 9.6), { s: 2.4 }); A.boom(scene, V(-8.5, 10.4, 10.2), 1.6); light(scene, V(-8, 10, 15), '#ff9a40', 70, 34);
  put(scene, 'btr', { s: CAR, x: -14, z: 21.6, ang: 3.75, mv: 60 });
  const to = V(-7, 2, 12); squad(scene, [[12.6, 13.6, 3.2, 'eli'], [8.6, 12.4, 3.2, 'eli'], [4.8, 14.2, 3.25, 'rek'], [14.4, 16.4, 3.3, 'rpg', { fires: 0 }], [1.0, 15.0, 3.4, 'rek']], to, { mv: 40 });
  as(TERRA); squad(scene, [[-3.6, 11.2, 0.1, 'ak'], [-6.4, 12.6, 0.1, 'ak'], [-9.4, 11.4, 0.05, 'ak']], V(13, 1.8, 15));
  light(scene, V(24, 9, 21), '#9ab8ff', 90, 44); light(scene, V(-30, 14, 26), '#8aa8e8', 120, 70); for (const [x, z] of [[-5.8, 20.5], [9, 11.6], [-20, 11.6], [8.8, 20.5]]) light(scene, V(x, 5, z), '#ffc070', 30, 20);
  A.smoke(scene, V(-60, 2, 0), { n: 18, r: 5, h: 40, op: 0.5, drift: 5 });
  return out(scene, A.camera(V(22.6, 5.0, 19.4), V(-6, 6.0, 12), 54), { tint: '#80a0ff', tintA: 0.14, bloom: 0.42 }); };

/* La Familia owns the bazaar: pickup, tank and men before the arches in the last light, seen out of the alley across the street */
SC.cartel24 = () => { as(FAMILIA); const scene = set('dusk'); map(scene, ...BAZAAR, { turn: -Math.PI / 2 });
  put(scene, 'nar', { s: CAR, x: 6.6, z: 11.6, ang: 2.7 }); put(scene, 'shm', { s: CAR, x: 17.4, z: 13.4, ang: 2.5 });
  squad(scene, [[-6.4, 15.6, 2.95, 'uzi'], [-2.0, 13.2, 3.0, 'sic'], [-0.6, 17.4, 2.95, 'uzi'], [6.6, 16.6, 2.95, 'uzi'], [-3.6, 11.0, 2.9, 'erp', { fires: 0 }], [4.6, 19.4, 2.95, 'sic']], V(-40, 1.8, 22)); A.boom(scene, V(-16.5, 0.6, 12), 1.5); light(scene, V(-15, 4, 16), '#ffa050', 50, 28);
  light(scene, V(-8, 4.5, 9.4), '#ffb060', 40, 24); light(scene, V(8, 4.5, 9.4), '#ffb060', 40, 24); light(scene, V(10.9, 5, 17.2), '#ffc070', 30, 20);
  return out(scene, A.camera(V(8.0, 3.4, 30), V(-1.4, 5.0, 6), 52), { tint: '#ff9ac0', tintA: 0.16, bloom: 0.42 }); };

/* Nunca Voltar takes the bazaar in the heat of the day: over the roofs of the old town */
SC.freedom16 = () => { as(NUNCA); const scene = set('day'); map(scene, ...BAZAAR, { turn: -Math.PI / 2 });
  const tec = put(scene, 'tec', { s: CAR, x: 4.2, z: 14.4, ang: 3.2, mv: 90 }); shoot(scene, tec, { f: 3, up: 4, s: 1.2, n: 3, to: V(-14, 2, 13) }); dust(scene, 9, 14.4, 16, 1.2);
  const to = V(-14, 1.8, 13); squad(scene, [[1.6, 18.4, 3.25, 'gue'], [-2.4, 16.4, 3.2, 'gue'], [4.6, 20.2, 3.3, 'rkt', { fires: 0 }], [-1.2, 11.4, 3.05, 'gue'], [-2.2, 20.4, 3.35, 'gue'], [7.6, 18.2, 3.2, 'mol', { fires: 0 }]], to, { mv: 50 });
  as(KRASNY); squad(scene, [[-13.6, 12.6, 0.1, 'rek'], [-16.4, 15.6, 0, 'rek'], [-11.8, 16.8, -0.05, 'eli'], [-15.4, 10, 0.1, 'rek']], V(2, 1.8, 15)); put(scene, 'tgr', { s: CAR, x: -23, z: 13.4, ang: 0.05 });
  A.boom(scene, V(-7.5, 0.8, 12), 1.5); light(scene, V(-7, 4, 15), '#ffa050', 40, 26);
  return out(scene, A.camera(V(20, 15, 36), V(-4.4, 2.8, 9.5), 42), { tintA: 0.12 }); };

/* The battle for the square: Terra Magnum from the left, Krasny Vektor from the right, the rider between them */
SC.aegis20 = () => { as(TERRA); const scene = set('dusk'); map(scene, ...SQUARE, { reach: 3400 });
  for (const [x, z, a, k] of [[-19, 19, -0.12, 'kol'], [-29, 3, -0.02, 'kol'], [-25, -15, 0.05, 'mas'], [-38, 14, -0.05, 'kol']]) { const t = put(scene, k, { s: CAR, x, z, ang: a, mv: 50 }); if (x > -35) gun(scene, t, V(26, 3, z - 4), { s: 2.4 }); dust(scene, x - 5, z + 1, 12, 1.3); }
  put(scene, 'hmr', { s: CAR, x: -14, z: 33, ang: -0.35, mv: 80 }); dust(scene, -18, 34, 10, 1.1);
  const right = V(24, 1.8, 14); squad(scene, [[-9, 27, -0.35, 'ak'], [-6.4, 23.4, -0.3, 'ak'], [-11.6, 23, -0.25, 'gl', { fires: 0 }], [-3.8, 30.4, -0.45, 'ak'], [-8.6, 13, -0.05, 'ak'], [-11.4, 9.6, 0, 'jav', { fires: 0 }], [-14, 2, 0, 'ak'], [-12, -7, 0.05, 'ak'], [-6.6, 36, -0.5, 'ak'], [-22, 27, -0.3, 'ak'], [-17, 9, -0.1, 'ak']], right, { mv: 45 });
  as(KRASNY); for (const [x, z, a, k] of [[21, 15, 3.3, 'zar'], [30, 0, 3.2, 'zar'], [27, -17, 3.05, 'btr'], [39, 12, 3.2, 'zar']]) { const t = put(scene, k, { s: CAR, x, z, ang: a, mv: 50 }); if (k === 'zar' && x < 35) gun(scene, t, V(-24, 3, z + 3), { s: 2.4 }); dust(scene, x + 5, z + 1, 12, 1.3); }
  const left = V(-20, 1.8, 20); squad(scene, [[11, 25, 3.4, 'rek'], [13.6, 21.6, 3.35, 'eli'], [8.2, 30, 3.5, 'rek'], [17, 27, 3.45, 'rpg', { fires: 0 }], [11, 11, 3.2, 'rek'], [14.6, 6, 3.15, 'rek'], [12.4, -6, 3.1, 'eli'], [14, 33, 3.55, 'eli'], [24, 25, 3.3, 'rek'], [18, 9, 3.2, 'rek']], left, { mv: 45 });
  for (const [x, z, r] of [[3.6, 19, 1.5], [-31, -28, 3], [35, -32, 3.2], [-9, -18, 2]]) { A.boom(scene, V(x, 0.8, z), r); light(scene, V(x, 5, z + 4), '#ff9040', 60, 32); }
  as(TERRA); put(scene, 'dro', { s: 12, x: -19, y: 23, z: -8, ang: 0.05, mv: 100 }); as(KRASNY); put(scene, 'vos', { s: 12, x: 21, y: 26, z: -12, ang: 3.2, mv: 100 });
  for (const [x, z] of [[-46, -56], [40, -62], [12, -72]]) A.smoke(scene, V(x, 4, z), { n: 18, r: 6, h: 46, op: 0.6, drift: 6 });
  return out(scene, A.camera(V(-3, 7.2, 58), V(0, 10, 0), 46), { tint: '#ffb070', tintA: 0.2, bloom: 0.38 }); };

/* Under the hooves of the rider: Krasny Vektor drives Nunca Voltar off the square */
SC.krasny16 = () => { as(KRASNY); const scene = set('day'); map(scene, ...SQUARE, { reach: 3400 });
  const t = put(scene, 'zar', { s: CAR, x: -12, z: 14, ang: -0.2, mv: 60 }); gun(scene, t, V(26, 3, 6), { s: 2.4 }); dust(scene, -17, 15, 16, 1.4); put(scene, 'lob', { s: CAR, x: -27, z: 3, ang: -0.1, mv: 50 }); dust(scene, -33, 4, 12, 1.4);
  const to = V(24, 1.8, 10); squad(scene, [[-3, 23, -0.35, 'eli'], [-8.6, 24.6, -0.35, 'rek'], [0.8, 26.4, -0.45, 'rek'], [-15.6, 24, -0.3, 'rek'], [3.6, 21, -0.3, 'eli'], [-20, 27, -0.4, 'rpg', { fires: 0 }]], to, { mv: 55 });
  as(NUNCA); const pk = put(scene, 'pkr', { s: CAR, x: 26, z: 4, ang: 3.0 }); gun(scene, pk, V(-10, 2.5, 16), { s: 2 }); squad(scene, [[15.4, 17.6, 2.9, 'gue'], [18.2, 14.4, 2.95, 'gue'], [21.4, 20, 2.85, 'gue'], [13.8, 11.6, 2.9, 'rkt', { fires: 0 }], [25, 15, 2.9, 'gue']], V(-8, 1.8, 22));
  for (const [x, z, r] of [[12, 3, 1.7], [36, -20, 3]]) { A.boom(scene, V(x, 0.8, z), r); light(scene, V(x, 5, z + 4), '#ffa050', 50, 30); }
  for (const [x, z] of [[-40, -58], [46, -50]]) A.smoke(scene, V(x, 4, z), { n: 18, r: 6, h: 44, op: 0.55, drift: 6 });
  return out(scene, A.camera(V(-10, 3.4, 43), V(1, 11.6, 0), 52), { tintA: 0.14, tint: '#ffd090' }); };
