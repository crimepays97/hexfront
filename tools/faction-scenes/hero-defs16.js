// hero-defs16.js - "No Man's Table", the film: what the four shot lists on the map "Citadel" share (Bene 01.01.2027: eight stills per faction for the slideshow of the main menu,
// each with the feeling of its faction, its units, its way to play and its VIP). The shots: hero-defs17.js (Terra Magnum, La Familia), hero-defs18.js (Krasny Vektor), hero-defs19.js (Nunca Voltar).
// Dev only, rendered by show-new.mjs in the high-quality mode. Rules kept: no blue sky, own flags, no real people, the lower left corner stays calm (the title of the menu stands there).
// Ideas, places, camera, light and arrangement by the AI.
const A = window.__api, { THREE, V, R } = A, H = window.__hero, SC = window.SCENES;
const { shot, cloth, signTex, rod, muzzle, bullets } = H;
const own = (c, e = '#6f747c') => { A.current.own = c; A.current.enemy = e; };
const IDLE = { ex: { tg: 0, rc: 0 } }, AIM = { ex: { tg: 1, rc: 0.25 } };
const F = (a, up = 0) => V(Math.cos(a) * Math.cos(up), Math.sin(up), Math.sin(a) * Math.cos(up));
const grade = (o = {}) => ({ tint: '#ffc890', tintA: 0.08, bloom: 0.24, vig: 0.12, ...o });
/** What every shot returns: drawn as the game draws (hero.js filmRender: shadows, SMAA, the grade "dusk"), the finish on top only adds the glow. */
const film = (Z, g = {}, f = true) => ({ scene: Z.scene, cam: Z.cam, grade: grade(g), film: f });
/** Where the weapon of a man ends: the point of his model that reaches furthest ahead at the height of his chest. */
const tip = (m, a, lo = 0.9, hi = 9) => { const g = m.group, c = g.position, d = F(a), v = V(0, 0, 0); let best = -1e9, p = c.clone(); g.updateMatrixWorld(true); g.traverseVisible((q) => { if (!q.isMesh || !q.geometry?.attributes?.position) return; const pos = q.geometry.attributes.position, sk = q.isSkinnedMesh; for (let i = 0; i < pos.count; i += 2) { if (sk) { q.getVertexPosition(i, v); v.applyMatrix4(q.matrixWorld); } else v.fromBufferAttribute(pos, i).applyMatrix4(q.matrixWorld); if (v.y < c.y + lo || v.y > c.y + hi) continue; const s = (v.x - c.x) * d.x + (v.z - c.z) * d.z; if (s > best) { best = s; p = v.clone(); } } }); return p; };
const fires = (scene, m, a, o = {}) => { const p = tip(m, a, o.lo ?? 0.9, o.hi ?? 9), d = F(a, o.up ?? 0); muzzle(scene, p, d, o.s ?? 0.8, o.light ?? true); if (o.n !== 0) bullets(scene, p, d, o.n ?? 2, { far: o.far ?? 26, from: 1.5, spread: 0.025 }); return p; };
/** Turns a unit in the air or on a slope: pitch nose up, roll to the right. */
const tilt = (o, pitch = 0, roll = 0) => { const y = o.group.rotation.y; o.group.rotation.set(roll, y, pitch, 'YXZ'); o.group.updateMatrixWorld(true); return o; };
const kneelish = (m) => { H.kneel(m); m.group.updateMatrixWorld(true); return m; };
const GOLD = { sky: [[0, '#6e5248'], [0.3, '#c98a5c'], [0.46, '#f6bd78'], [0.54, '#ffe0a8'], [1, '#a08058']], fog: ['#e9bd8c', 70, 900], sun: ['#ffd9a0', 3.6, V(-46, 30, 52)], hemi: ['#ffe6cc', '#8a6446', 1.05] };
const EVE = { sky: [[0, '#38262a'], [0.28, '#8c4636'], [0.44, '#e87f3e'], [0.53, '#ffc070'], [1, '#6a4632']], fog: ['#d88a58', 50, 620], sun: ['#ffb878', 3.4, V(-60, 17, -30)], hemi: ['#ffcfae', '#6a4434', 0.95] };
const NIGHT = { sky: [[0, '#140f12'], [0.32, '#2c1c1c'], [0.5, '#6a3a28'], [0.56, '#8a4a2c'], [1, '#1c1614']], fog: ['#4a2c22', 30, 420], sun: ['#d8c0b0', 1.0, V(-30, 50, 34)], hemi: ['#a08878', '#2c2220', 0.75] };
/** Pink and gold: the hour of La Familia. */
const MIAMI = { sky: [[0, '#4a2a44'], [0.28, '#a84a6a'], [0.44, '#f08a6a'], [0.53, '#ffd09a'], [1, '#7a4a4a']], fog: ['#e89a88', 60, 760], sun: ['#ffc09a', 3.4, V(-50, 20, 30)], hemi: ['#ffd6d0', '#7a4a4a', 1.2] };
/** A flag of a faction on a pole: foot, height, width. */
const flagOn = (scene, foot, h, w, key, col, lean = V(0, 1, 0), yaw = 0, pole = '#3a2c20') => { const top = foot.clone().addScaledVector(lean.clone().normalize(), h), fl = cloth(w, w * 0.62, signTex(key, col, 512, 318, 250), 0.34, 2.4 / w * 3, 0.16 * w); rod(scene, foot, top, 0.05, pole); fl.position.copy(top).add(V(0, -w * 0.33, 0)); fl.rotation.y = yaw; scene.add(fl); return top; };
/** The right hand at the temple. */
const salute = (m) => { H.arm(m, 0, [0.35, 0.5, 0.62], [0.22, 0.42, -0.95]); H.arm(m, 1, [0, -1, -0.12], [0.05, -1, 0]); return m; };
/** Bills in the air between two points. */
const bills = (scene, a, b, n, s = 1) => { for (let i = 0; i < n; i++) { const p = a.clone().lerp(b, R(0, 1)).add(V(R(-0.5, 0.5), R(-0.4, 0.6), R(-0.5, 0.5))), q = H.cube(scene, 0.34 * s, 0.01, 0.16 * s, i % 3 ? '#86b878' : '#a8cf98', p.x, p.y, p.z); q.rotation.set(R(0, 6), R(0, 6), R(0, 6)); q.castShadow = false; } };
/** The location scout: an empty frame, set from the page (window.__scout = { from, to, fov, sun }). */
SC.scout = async () => { const q = window.__scout, Z = await shot({ mood: GOLD, box: 140, at: 60, ...q }); return { scene: Z.scene, cam: Z.cam, grade: { tint: '#ffc890', tintA: 0.1, bloom: 0.15, vig: 0.2 } }; };
/** keep for shot(): nothing green or small within r of a field point (the camera must not stand in a bush). */
const clear = (x, y, r) => (i) => !(Math.hypot(i.x - x, i.y - y) < r && /tree|palm|cypress|shrub|bush|grass|agave|opuntia|acacia|hedge|flower|planter|pot|lamp|lantern|bench|bin|grove|boulder|rock|crate|barrel|sack|jar|basket/i.test(i.a ?? i.k ?? ''));
H.K16 = { clear, film, own, IDLE, AIM, F, grade, tip, fires, tilt, kneelish, GOLD, EVE, NIGHT, MIAMI, flagOn, salute, bills, RED: '#c4231c', PINK: '#d83a8a', GREEN: '#3f6a3e' };
