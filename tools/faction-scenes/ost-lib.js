// ost-lib.js - what the action pictures on Vostokgorod are put together from (ost-shots.mjs): the units of the game in the town of the style probe "Ost"
// (ost-lab.html), in metres, with light, air, fire and smoke set for each picture. Dev only. window.__shot is the API the scenes (ost-scenes.js) use.
const THREE = await import('three'), g3 = await import('/models3d.js'), { current } = await import('/colors.js'), { SKIN_ROLL } = await import('/model-soldier.js'), vol = await import('/ost/volume.js');
const O = window.__ost, { scene, fx, ground, post } = O, V = (x, y, z) => new THREE.Vector3(x, y, z), VOL = post.volumes, wind = post.shared.uWind.value;
let seed = 7; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296), R = (a, b) => a + (b - a) * rnd();
current.own = '#4d7fc4'; current.enemy = '#9a5046';
const probe = g3.buildUnit('sol', false, false, true, 'ak'), K = 1.8 / new THREE.Box3().setFromObject(probe.group).getSize(V(0, 0, 0)).y; // a man is 1.8 m
fx.mover.group.visible = false; for (const m of fx.men) m.group.visible = false; // the lab's own patrol is not part of a picture
const mine = new THREE.Group(), vols = []; scene.add(mine);
const yAt = (x, z) => ground.G?.heightAt?.(x, z) ?? 0;
const tex = (draw) => { const c = document.createElement('canvas'); c.width = c.height = 128; draw(c.getContext('2d')); return new THREE.CanvasTexture(c); };
const glow = tex((g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
const star = tex((g) => { g.translate(64, 64); for (let i = 0; i < 7; i++) { g.rotate(0.9 + i * 0.37); const gr = g.createLinearGradient(0, 0, 60, 0); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, -5 - (i % 3) * 3); g.lineTo(34 + (i * 13) % 28, 0); g.lineTo(0, 5 + (i % 3) * 3); g.fill(); } });
const fireT = tex((g) => { let q = 5; const r = () => ((q = (q * 1664525 + 1013904223) >>> 0) / 4294967296); for (let i = 0; i < 22; i++) { const x = 64 + (r() - 0.5) * 62, y = 64 + (r() - 0.5) * 62, rad = 9 + r() * 22, gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); } const m = g.createRadialGradient(64, 64, 30, 64, 64, 64); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = m; g.fillRect(0, 0, 128, 128); });
const sprite = (p, size, color, op = 1, map = glow) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, fog: false, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, rotation: map !== glow ? R(0, 6.28) : 0 })); s.position.copy(p); s.scale.set(size, size, 1); mine.add(s); return s; };
const lamp = (p, col, power, far) => { const l = new THREE.PointLight(col, power, far, 1.7); l.position.copy(p); mine.add(l); return l; };

// ---- light and air of a picture ----
const hemi = scene.children.find((c) => c.isHemisphereLight), sunL = O.sun, SH = post.shared;
const DEF = { sun: sunL.position.clone().normalize(), sunCol: sunL.color.clone(), sunI: sunL.intensity, hemiI: hemi.intensity, hemiSky: hemi.color.clone(), hemiGr: hemi.groundColor.clone(), fog: SH.uFog.value.clone(), fogCol: SH.uFogCol.value.clone(), vSun: SH.uSunCol.value.clone(), amb: SH.uAmb.value.clone(), env: scene.environmentIntensity };
/** o: { exp, sun [x,y,z] towards the sun, sunCol, sunI, hemiI, sky, earth, fog [near ground, fall with height, haze], fogCol, env }. Nothing given: the weather of the map. */
function mood(o = {}) {
  const d = (o.sun ? V(...o.sun) : DEF.sun.clone()).normalize(); sunL.position.copy(d).multiplyScalar(500); SH.uSun.value.copy(d);
  sunL.color.set(o.sunCol ?? DEF.sunCol); sunL.intensity = o.sunI ?? DEF.sunI; hemi.intensity = o.hemiI ?? DEF.hemiI; hemi.color.set(o.sky ?? DEF.hemiSky); hemi.groundColor.set(o.earth ?? DEF.hemiGr);
  SH.uFog.value.copy(DEF.fog); if (o.fog) SH.uFog.value.set(o.fog[0], o.fog[1], o.fog[2], 0); SH.uFogCol.value.set(o.fogCol ?? DEF.fogCol);
  SH.uSunCol.value.copy(DEF.vSun).multiplyScalar(o.volSun ?? (o.sunI ?? DEF.sunI) / DEF.sunI); SH.uAmb.value.copy(DEF.amb).multiplyScalar(o.volAmb ?? (o.hemiI ?? DEF.hemiI) / DEF.hemiI);
  scene.environmentIntensity = o.env ?? DEF.env; post.U.uExp.value = o.exp ?? 1;
}

// ---- units ----
let men = 0;
/** A unit of the game. ang: where it looks, 0 = east (+x), a quarter turn = south (+z). o: { w weapon, y, foe, ex, mv, t, s, ta turret, roll, pitch } */
function unit(k, x, z, ang = 0, o = {}) {
  SKIN_ROLL.seed = ++men; SKIN_ROLL.n = 0;
  const m = g3.buildUnit(k, !!o.foe, false, true, o.w ?? ''), u = { t: k, ang, ta: o.ta ?? ang, rc: 0, lk: 0, st: 0, hp: 1, mh: 1, ...(o.ex || {}) };
  if (o.mv) { m.mv = o.mv; m.dist = 30 + men * 7 + (o.step ?? 0); m.acc = 0; }
  for (let i = 0; i < 40; i++) g3.poseUnit(m, u, (o.t ?? 1000 + men * 370) + i * 40);
  const g = new THREE.Group(); g.add(m.group); m.group.rotation.set(0, 0, 0); g.rotation.order = 'YXZ'; g.rotation.set(o.roll ?? 0, -ang, o.pitch ?? 0); g.position.set(x, o.y ?? yAt(x, z), z); g.scale.setScalar(K * (o.s ?? 1));
  g.traverse((q) => { if (q.isMesh) { q.castShadow = true; q.receiveShadow = true; q.frustumCulled = false; } }); mine.add(g); m.root = g; return m;
}
const man = (w, x, z, ang, o = {}) => unit('sol', x, z, ang, { w, ...o, ex: { tg: 1, rc: 0.3, ...(o.ex || {}) } });
const walk = (w, x, z, ang, o = {}) => unit('sol', x, z, ang, { w, mv: 60, ...o, ex: { tg: 0, rc: 0, ...(o.ex || {}) } });
function wreck(k, x, z, ang = 0, o = {}) { const g = g3.buildWreck(k, o.seed ?? 0.3, o.w ?? ''); g.position.set(x, o.y ?? yAt(x, z), z); g.rotation.y = -ang; g.scale.multiplyScalar(K * (o.s ?? 1)); g.traverse((q) => { if (q.isMesh) q.castShadow = q.receiveShadow = true; }); mine.add(g); return g; }
const dirOf = (ang, up = 0) => V(Math.cos(ang) * Math.cos(up), Math.sin(up), Math.sin(ang) * Math.cos(up));
const at = (x, y, z, ang, fwd = 0, side = 0) => V(x, y, z).addScaledVector(dirOf(ang), fwd).addScaledVector(dirOf(ang + Math.PI / 2), side);
/** The point of a unit's model that reaches furthest: along `ang`, or with ang null the point furthest from its axis (the muzzle of a tank's gun). o: { minY, maxY above its feet, near + r: only what lies within r of that point }. Returns { p, ang }. */
function tip(m, ang, o = {}) {
  const root = m.root; root.updateWorldMatrix(true, true);
  const d = ang == null ? null : dirOf(ang), c = root.position, v = new THREE.Vector3(), best = { s: -1e9, p: V(c.x, c.y, c.z) }, im = new THREE.Matrix4(), minY = c.y + (o.minY ?? 0), maxY = c.y + (o.maxY ?? 1e9);
  root.traverse((q) => {
    if (!q.isMesh || !q.geometry?.attributes?.position) return;
    for (let a = q; a && a !== root.parent; a = a.parent) if (!a.visible) return;
    const pos = q.geometry.attributes.position, n = q.isInstancedMesh ? q.count : 1, st = Math.max(1, Math.floor(pos.count / 4000));
    for (let k = 0; k < n; k++) { if (q.isInstancedMesh) { q.getMatrixAt(k, im); im.premultiply(q.matrixWorld); } else im.copy(q.matrixWorld);
      for (let i = 0; i < pos.count; i += st) { v.fromBufferAttribute(pos, i).applyMatrix4(im); if (v.y < minY || v.y > maxY) continue; if (o.near && v.distanceTo(o.near) > (o.r ?? 1.5)) continue;
        const sc = d ? (v.x - c.x) * d.x + (v.z - c.z) * d.z : Math.hypot(v.x - c.x, v.z - c.z); if (sc > best.s) { best.s = sc; best.p = v.clone(); } } }
  });
  return { p: best.p, ang: ang ?? Math.atan2(best.p.z - c.z, best.p.x - c.x) };
}

// ---- fire ----
function line(a, b, col, th, op = 0.95) { const d = b.clone().sub(a), m = new THREE.Mesh(new THREE.CylinderGeometry(th * 0.35, th, d.length(), 5), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); mine.add(m); return m; }
/** Bullets in the air from p towards ang: n short bright streaks, the way a film frame catches them. */
function tracers(p, ang, o = {}) { const n = o.n ?? 2, d = dirOf(ang, o.up ?? 0); for (let i = 0; i < n; i++) { const dd = d.clone().add(V(R(-1, 1), R(-0.6, 0.6), R(-1, 1)).multiplyScalar(o.spread ?? 0.012)).normalize(), s = (o.from ?? 3) + R(0, 1) * (o.far ?? 30), l = R(1.2, 3.2) * (o.len ?? 1); line(p.clone().addScaledVector(dd, s), p.clone().addScaledVector(dd, s + l), o.col ?? '#ffe9a8', o.th ?? 0.008, 0.85); } }
/** Muzzle flash at p towards ang, about s metres. */
function flash(p, ang, s = 0.4, o = {}) { const d = dirOf(ang, o.up ?? 0), col = o.col ?? '#ffc56a'; sprite(p.clone().addScaledVector(d, 0.18 * s), 1.5 * s, col, 1, star); sprite(p, 0.9 * s, '#fff6dc', 1); sprite(p.clone().addScaledVector(d, 0.5 * s), 1.1 * s, col, 0.6); lamp(p.clone().addScaledVector(d, 0.3), col, 5 * s * s + 0.5, 5 + 12 * s); }
/** A man firing: the flash sits where his weapon ends. o: { h, out, side, fs, tr (tracers), up } */
const shoot = (w, x, z, ang, o = {}) => { const m = man(w, x, z, ang, { ...o, ex: { tg: 1, rc: 0.9, ...(o.ex || {}) } }), y = (o.y ?? yAt(x, z)) + (o.h ?? 1.36) * (o.s ?? 1), p = at(x, y, z, ang, (o.out ?? 1.0) * (o.s ?? 1), (o.side ?? 0.14) * (o.s ?? 1)); flash(p, ang, o.fs ?? 0.34, { up: o.up, col: o.col }); if (o.tr !== 0) tracers(p, ang, { n: o.tr ?? 2, up: o.up, far: o.far }); return m; };
/** The shot of a big gun: a tongue of fire ahead of the muzzle, the jets of the brake to both sides, the dust it lifts. */
function cannon(p, ang, s = 1, o = {}) {
  const d = dirOf(ang, o.up ?? 0), sd = dirOf(ang + Math.PI / 2);
  for (let i = 0; i < 12; i++) { const t = i / 11; sprite(p.clone().addScaledVector(d, (0.2 + t * 4.6) * s).add(V(R(-1, 1), R(-1, 1), R(-1, 1)).multiplyScalar(0.25 * t * s)), (1.9 - t * 0.9) * s * R(0.8, 1.2), t < 0.3 ? '#fff0c8' : t < 0.7 ? '#ffac48' : '#f0682a', 0.9 - t * 0.5, fireT); }
  sprite(p.clone().addScaledVector(d, 0.3 * s), 1.6 * s, '#fff8e6', 1); sprite(p.clone().addScaledVector(d, 0.5 * s), 2.2 * s, '#ffc064', 0.55, star);
  for (const k of [-1, 1]) for (let i = 0; i < 5; i++) sprite(p.clone().addScaledVector(sd, k * (0.3 + i * 0.42) * s).addScaledVector(d, -0.1 * i * s), (1 - i * 0.12) * s, i < 2 ? '#ffe2a0' : '#ff9a40', 0.8 - i * 0.12, fireT);
  lamp(p.clone().addScaledVector(d, 1.5), '#ffb060', 22 * s * s, 30 * s);
  for (const k of [-1, 0, 1]) puff(p.x + d.x * 2.5 * s + sd.x * k * 2.6 * s, p.z + d.z * 2.5 * s + sd.z * k * 2.6 * s, { y: 0.05, H: 1.5 * s, r0: 0.7 * s, r1: 2.2 * s, col: '#7d7669', col2: '#9c9485', dens: 0.3 });
  if (o.tr !== 0) line(p.clone().addScaledVector(d, 7 * s), p.clone().addScaledVector(d, 7 * s + (o.len ?? 22)), '#ffd9a0', 0.04, 0.8);
}
/** Standing smoke: a column H metres high that leans with the wind; fire: a glow at its foot (0: none). */
function plume(x, z, H = 40, o = {}) {
  vols.push(vol.addPlume(VOL, wind, x, o.y ?? 1, z, H, { r0: o.r0 ?? 1.2, r1: o.r1 ?? H * 0.2, rise: o.rise ?? 5.5, col: o.col ?? '#151413', col2: o.col2 ?? '#5a5753', dens: o.dens ?? 0.85 }));
  if (o.fire !== 0) blaze(x, o.y ?? 0, z, o.fire ?? 1);
}
/** Open fire s metres high: tongues of flame as layers of light, sparks above, and the light they throw. */
function blaze(x, y, z, s = 1, o = {}) { const p = V(x, y + 0.5 * s, z); sprite(p, 3 * s, '#ff5a14', 0.5); for (let i = 0; i < 16; i++) { const h = R(0, 1), q = p.clone().add(V(R(-0.8, 0.8) * s * (1 - h * 0.6), h * 2.4 * s, R(-0.8, 0.8) * s * (1 - h * 0.6))); sprite(q, R(0.7, 1.5) * s * (1 - h * 0.45), h < 0.3 ? '#ffe6a0' : h < 0.7 ? '#ff9a2c' : '#e8521c', 0.75, fireT); }
  for (let i = 0; i < 9; i++) sprite(p.clone().add(V(R(-1.2, 1.2) * s, R(1.5, 5.5) * s, R(-1.2, 1.2) * s)), R(0.04, 0.09), '#ffb050', 1); lamp(p.clone().add(V(0, 0.8 * s, 0)), o.col ?? '#ff7426', (o.power ?? 12) * s * s, (o.far ?? 30) * s); }
/** A small cloud near the ground: dust behind wheels and hooves, the smoke of a shot. */
function puff(x, z, o = {}) { const H = o.H ?? 2.6; vols.push(vol.addPlume(VOL, o.wind ?? wind, x, o.y ?? 0.1, z, H, { r0: o.r0 ?? 0.7, r1: o.r1 ?? 2.6, rise: 2, col: o.col ?? '#8a8272', col2: o.col2 ?? '#aaa291', dens: o.dens ?? 0.4, age: o.age ?? 400 })); }
/** An explosion that stands still at `age` seconds (0.15: the ball of fire, 1: fire inside rolling smoke, 4: the smoke alone). s 1 = a heavy shell. */
function burst(x, z, s = 1, age = 0.3, o = {}) {
  const v = VOL.add(1, [x - 22 * s - Math.max(0, -wind.x) * 30, o.y ?? 0, z - 22 * s - Math.max(0, -wind.z) * 30], [x + 22 * s + Math.max(0, wind.x) * 30, (o.y ?? 0) + 44 * s, z + 22 * s + Math.max(0, wind.z) * 30], { src: [x, o.y ?? 0, z], p: [6.5 * s, 15 * s, 3.2, o.fire ?? 0.9], col: o.col ?? '#262320', col2: o.col2 ?? '#5d5852', dens: o.dens ?? 1.5, age, rate: 0, seed: o.seed ?? 3.3 }); vols.push(v);
  const hot = Math.max(0, 1 - age / 1.4), p = V(x, (o.y ?? 0) + 2.4 * s, z); if (hot > 0) { lamp(p, '#ffad5a', 420 * s * s * hot, 90 * s); sprite(p, 16 * s * hot, '#ff8a30', 0.24 * hot); sprite(p, 6 * s * hot, '#ffe2a8', 0.3 * hot);
    for (let i = 0; i < 46 * Math.min(1.5, s + 0.4); i++) { const a = R(0, 6.283), e = R(0.15, 1.35), d = V(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)), r0 = (3 + R(0, 13) * (0.3 + age)) * s, l = R(0.5, 2.6) * s; line(p.clone().addScaledVector(d, r0), p.clone().addScaledVector(d, r0 + l).add(V(0, -l * 0.25, 0)), i % 3 ? '#ffb45a' : '#ffe9b0', 0.03 * s + 0.012, 0.9); } }
  if (o.mark !== 0) { const T = ground.tracks; T.stamp('blast', x, z, 1.3, 17 * s, 17 * s, [0.25, 0.85, 0.55]); T.stamp('soft', x, z, 0, 8.5 * s, 8.5 * s, [0.75, 1, 0.3]); }
  // what it throws: clods standing in the air
  for (let i = 0; i < 40 * s; i++) { const a = R(0, 6.283), e = R(0.3, 1.3), r = R(3, 12) * s * Math.min(1, 0.35 + age), c = new THREE.Mesh(new THREE.DodecahedronGeometry(R(0.03, 0.13) * Math.sqrt(s), 0), new THREE.MeshStandardMaterial({ color: '#241f1a', roughness: 1 })); c.position.set(x + Math.cos(a) * Math.cos(e) * r, (o.y ?? 0) + 0.5 + Math.sin(e) * r, z + Math.sin(a) * Math.cos(e) * r); c.rotation.set(R(0, 6), R(0, 6), 0); c.castShadow = true; mine.add(c); }
}
/** A rocket on its way from a to b: smoke behind it that widens and thins, fire at its tail. */
function rocket(a, b, o = {}) { const n = o.n ?? 34, r = o.r ?? 0.3, mat = (op) => new THREE.SpriteMaterial({ map: glow, color: o.col ?? '#e2ded6', transparent: true, opacity: op * (o.op ?? 1), depthWrite: false });
  for (let i = 0; i < n; i++) { const t = i / (n - 1), p = a.clone().lerp(b, t).add(V(R(-1, 1), R(-1, 1) + Math.sin(t * 3.14) * (o.arc ?? 0) / 0.12, R(-1, 1)).multiplyScalar(0.12 * (1 - t) + 0.02)); const s = new THREE.Sprite(mat(0.1 + 0.32 * t * t)); s.position.copy(p); s.scale.setScalar(r * (3.2 - 2.4 * t)); mine.add(s); }
  const d = b.clone().sub(a).normalize(); line(b.clone().addScaledVector(d, -2.2 * r * 3), b, '#ffb860', r * 0.28, 1); sprite(b.clone().addScaledVector(d, -0.3), r * 5, '#ff9a3a', 1); sprite(b, r * 2.2, '#fff4d8', 1, star); lamp(b, '#ffa050', 7, 16); }
/** A jet of fire from p towards ang, len metres: a white-hot narrow root, tongues that widen, sag and tear, soot at the end. */
function flame(p, ang, len = 14, o = {}) { const d = dirOf(ang, o.up ?? 0.03), w = o.w ?? 1, n = o.n ?? 170;
  line(p.clone(), p.clone().addScaledVector(d, len * 0.1), '#fff3cf', 0.05 * w, 0.8); // the liquid still in one stream
  for (let i = 0; i < n; i++) { const t = Math.pow(i / (n - 1), 0.8), wid = (0.03 + t * t * 1.15) * w, q = p.clone().addScaledVector(d, len * t).add(V(R(-1, 1) * wid, R(-0.6, 1) * wid - t * t * 0.7 + t * t * t * 1.9 * w, R(-1, 1) * wid));
    sprite(q, (0.16 + t * 1.45 * w) * R(0.6, 1.4), t < 0.12 ? '#fff6dc' : t < 0.38 ? '#ffc55a' : t < 0.75 ? '#ff7f1e' : '#c93a12', ((t < 0.12 ? 0.85 : 0.5) - t * 0.22) * (o.op ?? 1), t < 0.08 ? glow : fireT); }
  for (let i = 0; i < 18; i++) { const t = R(0.35, 1.05); sprite(p.clone().addScaledVector(d, len * t).add(V(R(-1.4, 1.4), R(0.3, 3.6), R(-1.4, 1.4)).multiplyScalar(w)), R(0.03, 0.07), '#ffb85a', 1); }
  for (const t of [0.3, 0.65, 1]) lamp(p.clone().addScaledVector(d, len * t).add(V(0, 0.8, 0)), '#ff8a30', (o.power ?? 14) * w, 28);
  const e = p.clone().addScaledVector(d, len); if (o.ball !== 0) burst(e.x, e.z, (o.ball ?? 0.2) * w, o.ballAge ?? 1.05, { y: Math.max(0, e.y - 1.2), mark: 0, seed: 1.7 + e.x * 0.37 });
  else puff(e.x, e.z, { H: 10, r0: 1.3, r1: 5, col: '#161412', col2: '#48433f', dens: 0.7 }); }
/** Headlights of a vehicle standing at x, z looking ang: two lamps hw apart at height h, out metres ahead of its middle, and their cones in the haze. */
function beams(x, z, ang, o = {}) { const col = o.col ?? '#ffeccc'; for (const sd of [-1, 1]) { const p = at(x, (o.y ?? yAt(x, z)) + (o.h ?? 1.1), z, ang, o.out ?? 2.6, sd * (o.hw ?? 0.8)), d = dirOf(ang, -0.05); sprite(p, o.size ?? 0.5, '#fffaf0', 1); sprite(p, (o.size ?? 0.5) * 2.6, col, 0.4, star);
    for (let i = 1; i <= 9; i++) sprite(p.clone().addScaledVector(d, i * 1.1), 0.5 + i * 0.36, col, (o.haze ?? 0.1) * (1 - i / 10));
    const l = new THREE.SpotLight(col, o.power ?? 18, 40, 0.4, 0.8, 1.5); l.position.copy(p); l.target.position.copy(p.clone().addScaledVector(dirOf(ang, -0.1), 20)); mine.add(l, l.target); } }

function clear() { for (const q of [...mine.children]) mine.remove(q); for (const v of vols.splice(0)) v.remove(); men = 0; seed = 7; mood(); window.__ostCam = null; }
/** The camera: where it stands, what it looks at, the lens (degrees), tilted by roll. */
function camera(pos, look, fov = 34, roll = 0) { window.__ostCam = (cam) => { cam.position.set(...pos); cam.up.set(0, 1, 0); cam.lookAt(...look); if (roll) cam.rotateZ(roll); if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); } }; }
const size = (k, w) => { const b = new THREE.Box3().setFromObject(g3.buildUnit(k, false, false, true, w ?? '').group).getSize(V(0, 0, 0)); return [b.x, b.y, b.z].map((v) => +(v * K).toFixed(1)).join('x'); };
/** Numbers on the ground, to find places while a picture is set up. */
function grid(x0, z0, x1, z1, st = 10, y = 0.3) { for (let x = x0; x <= x1; x += st) for (let z = z0; z <= z1; z += st) { const c = document.createElement('canvas'); c.width = 160; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#000a'; g.fillRect(0, 0, 160, 64); g.fillStyle = '#ff0'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.fillText(x + ',' + z, 80, 44); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, fog: false })); sp.position.set(x, y, z); sp.scale.set(st * 0.42, st * 0.17, 1); mine.add(sp); } }
window.__shot = { tip, grid, fireT, THREE, V, R, K, unit, man, walk, shoot, wreck, flash, tracers, cannon, line, plume, blaze, puff, burst, rocket, flame, beams, sprite, lamp, clear, camera, mood, yAt, at, dirOf, size, star, glow, explode: (x, z, s = 1) => fx.explode(x, z, s), grenade: (x, z) => fx.grenade(x, z), O };
