// ost/fx.js - what happens in the style probe "Ost": mist lying in the yards, a wreck still burning, an explosion (flash, a ball of fire inside rolling smoke,
// earth thrown out, sparks, a burnt and churned patch that stays in the ground), a smoke grenade, and a vehicle with a few men whose wheels and boots leave
// their marks in mud, grass and on the road. The clouds are volumes (volume.js); nothing here is a flat ring on the ground.
import * as THREE from 'three';
import { Kit, rng } from './kit.js';
import { car } from './props.js';
import { addMist, addPlume, addBurst, WRECK_FIRE } from './volume.js';

export function createFx({ scene, ground, post, mats }) {
  const vol = post?.volumes, wind = post?.shared.uWind.value ?? new THREE.Vector3(1, 0, 0), r = rng(99), T = ground.tracks;
  // ---- standing air ----
  if (vol) {
    addMist(vol, r);
    addPlume(vol, wind, ...WRECK_FIRE);
  }
  const fire = new THREE.PointLight('#ff8a3a', 0, 40, 1.6); fire.position.set(-209, 1.6, 127.6); scene.add(fire);
  // ---- pools: flash lights, sparks, clods ----
  const flashes = [0, 1].map(() => { const l = new THREE.PointLight('#ffc27a', 0, 160, 1.4); scene.add(l); return { l, t: 9 }; });
  const SN = 360, sp = { p: new Float32Array(SN * 3), v: new Float32Array(SN * 3), a: new Float32Array(SN).fill(9), life: new Float32Array(SN).fill(1) }, sgeo = new THREE.BufferGeometry(); sgeo.setAttribute('position', new THREE.BufferAttribute(sp.p, 3)); sgeo.setAttribute('age', new THREE.BufferAttribute(new Float32Array(SN), 1));
  const sparks = new THREE.Points(sgeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute float age; varying float vA; void main(){ vA = age; vec4 mv = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = (1. - age) * 260. / -mv.z; }', fragmentShader: 'varying float vA; void main(){ if (vA >= 1.) discard; float d = length(gl_PointCoord - .5); if (d > .5) discard; gl_FragColor = vec4(mix(vec3(6., 3.6, 1.4), vec3(3., .5, .05), vA) * (1. - d * 2.), 1.); }' })); sparks.frustumCulled = false; scene.add(sparks);
  const CN = 220, clods = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.16, 0), new THREE.MeshStandardMaterial({ color: '#241f1a', roughness: 1 }), CN), cl = Array.from({ length: CN }, () => ({ on: 0 })), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), P = new THREE.Vector3(); clods.castShadow = true; clods.frustumCulled = false; scene.add(clods);
  for (let i = 0; i < CN; i++) clods.setMatrixAt(i, M.makeScale(0, 0, 0));
  let si = 0, ci = 0;
  function explode(x, z, s = 1) {
    if (vol) addBurst(vol, wind, x, z, s, { seed: r() * 9 });
    const f = flashes[0].t > flashes[1].t ? flashes[0] : flashes[1]; f.t = 0; f.s = s; f.l.position.set(x, 3 * s, z);
    for (let i = 0; i < 70; i++) { const k = si++ % SN, a = r() * 6.283, e = 0.25 + r() * 1.2, v = (9 + r() * 26) * s; sp.p.set([x, 0.5, z], k * 3); sp.v.set([Math.cos(a) * Math.cos(e) * v, Math.sin(e) * v, Math.sin(a) * Math.cos(e) * v], k * 3); sp.a[k] = 0; sp.life[k] = 0.5 + r() * 1.1; }
    for (let i = 0; i < 60; i++) { const c = cl[ci++ % CN], a = r() * 6.283, e = 0.5 + r() * 0.95, v = (6 + r() * 15) * s; Object.assign(c, { on: 1, x, y: 0.3, z, vx: Math.cos(a) * Math.cos(e) * v, vy: Math.sin(e) * v, vz: Math.sin(a) * Math.cos(e) * v, s: 0.35 + r() * r() * 1.5, rx: r() * 9, ry: r() * 9, t: 0 }); }
    T.stamp('blast', x, z, r() * 6.28, 17 * s, 17 * s, [0.25, 0.85, 0.55]); T.stamp('soft', x, z, 0, 8.5 * s, 8.5 * s, [0.75, 1, 0.3]); T.stamp('soft', x, z, 0, 3.2 * s, 3.2 * s, [1, 0.3, 0]);
    for (let i = 0; i < 14; i++) { const a = r() * 6.283, d = (4 + r() * 9) * s, w = (0.8 + r() * 2.2) * s; T.stamp('soft', x + Math.cos(a) * d, z + Math.sin(a) * d, 0, w, w, [0, 0.15, 0.9]); }
    if (post) post.U.uFlash.value = Math.max(post.U.uFlash.value, 0.35);
  }
  function grenade(x, z) {
    if (!vol) return; const L = 36, ax = [wind.x * L, 5, wind.z * L], r1 = 8.5;
    const v = vol.add(0, [Math.min(x, x + wind.x * L * 1.6) - r1, 0, Math.min(z, z + wind.z * L * 1.6) - r1], [Math.max(x, x + wind.x * L * 1.6) + r1, 16, Math.max(z, z + wind.z * L * 1.6) + r1], { src: [x, 0.4, z], axis: ax, p: [1.1, r1, 1, 2.6], col: '#cfd0cc', col2: '#b9bab7', dens: 0.9, life: 48 }); v.fade = 10;
    for (let i = 0; i < 12; i++) { const k = si++ % SN; sp.p.set([x, 0.3, z], k * 3); sp.v.set([(r() - 0.5) * 5, 2 + r() * 4, (r() - 0.5) * 5], k * 3); sp.a[k] = 0; sp.life[k] = 0.4 + r() * 0.5; }
  }
  // ---- what moves and marks the ground ----
  const spline = (pts, closed) => { const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), closed, 'centripetal'); c.arcLengthDivisions = 600; return { c, len: c.getLength() }; };
  const road = spline([[179, 126.6], [70, 126.4], [-40, 126.2], [-54, 122], [-59, 108], [-59, 60], [-54, 44], [-40, 40.5], [20, 40], [42, 41], [51, 50], [51.4, 68], [60, 78], [110, 79], [180, 80], [206, 84], [218, 100], [217, 118], [203, 127]], true);
  const patrol = spline([[-227, 80], [-209, 61], [-177, 47], [-153, 39], [-141, 34], [-80, 41], [-64, 30], [-60, -20], [-64, -58]], false);
  const mover = { group: new THREE.Group(), u: 0, last: null, m: null, speed: 6.5, half: 0.92 }, men = [];
  { const K = new Kit(); car(K, 0, 0, 0, { type: 'truck', col: [0.33, 0.36, 0.28], seed: 5 }); mover.group.add(K.build(mats)); scene.add(mover.group); }
  for (let i = 0; i < 6; i++) { const g = new THREE.Group(), body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 1.25, 3, 8), new THREE.MeshStandardMaterial({ color: '#3d4034', roughness: 1 })); body.position.y = 0.88; body.castShadow = true; g.add(body); scene.add(g); men.push({ group: g, d: 22 - i * 3.2 + (i % 2) * 0.8, off: (i % 2 ? 1 : -1) * 0.9, step: 0, foot: 1, m: null, dir: 1 }); }
  // the game's own models, where they load: a BTR-97 and riflemen, scaled so that a man is 1.8 m
  (async () => { try {
    const g3 = await import('../models3d.js'), probe = g3.buildUnit('sol', false, false, true, 'ak'), box = new THREE.Box3().setFromObject(probe.group), k = 1.8 / (box.max.y - box.min.y);
    const v = g3.buildUnit('btr', false, false, true); v.group.scale.setScalar(k); v.group.traverse((o) => { if (o.isMesh) o.castShadow = true; }); mover.group.clear(); mover.group.add(v.group); mover.m = v; mover.pose = g3.poseUnit; mover.half = 1.15;
    for (const s of men) { const e = g3.buildUnit('sol', false, false, true, 'ak'); e.group.scale.setScalar(k); e.group.traverse((o) => { if (o.isMesh) o.castShadow = true; }); s.group.clear(); s.group.add(e.group); s.m = e; s.pose = g3.poseUnit; s.k = k; }
  } catch (e) { console.warn('ost: the game models did not load, stand-ins stay', e.message); } })();
  const tan = new THREE.Vector3(), pos = new THREE.Vector3();
  function moveAll(dt, t) {
    mover.u = (mover.u + (mover.speed * dt) / road.len) % 1; road.c.getPointAt(mover.u, pos); road.c.getTangentAt(mover.u, tan); const ang = Math.atan2(tan.z, tan.x); mover.group.position.copy(pos); mover.group.rotation.y = -ang;
    if (mover.m) { mover.m.mv = 60; mover.m.gait = (mover.m.gait || 0) + 60 * dt; mover.m.dist = mover.m.gait; try { mover.pose(mover.m, { t: 'btr', ang: 0, ta: 0, rc: 0, hp: 1, mh: 1 }, t * 1000); } catch { mover.m = null; } }
    if (!mover.last || mover.last.distanceTo(pos) > 0.36) { for (const s of [-mover.half, mover.half]) T.stamp('tyre', pos.x - tan.z * s, pos.z + tan.x * s, -ang + Math.PI / 2, 0.42, 0.42, [0.62, 0, 0.05]); mover.last = pos.clone(); }
    for (const s of men) {
      s.d += 1.35 * dt * s.dir; if (s.d > patrol.len - 1) s.dir = -1; if (s.d < 1) s.dir = 1; const u = Math.min(1, Math.max(0, s.d / patrol.len)); patrol.c.getPointAt(u, pos); patrol.c.getTangentAt(u, tan); if (s.dir < 0) tan.negate();
      const a = Math.atan2(tan.z, tan.x), px = pos.x - tan.z * s.off, pz = pos.z + tan.x * s.off; s.group.position.set(px, 0, pz); s.group.rotation.y = -a;
      if (s.m) { s.m.mv = 65; s.m.gait = (s.m.gait || 0) + 65 * dt * 1.0; s.m.dist = s.m.gait; try { s.pose(s.m, { t: 'sol', w: 'ak', ang: 0, ta: 0, rc: 0, hp: 1, mh: 1 }, t * 1000); } catch { s.m = null; } }
      s.step += 1.35 * dt; if (s.step > 0.72) { s.step = 0; s.foot = -s.foot; T.stamp('foot', px - tan.z * 0.13 * s.foot, pz + tan.x * 0.13 * s.foot, -a + Math.PI / 2, 0.2, 0.36, [0.55, 0, 0.25]); }
    }
  }
  function update(dt, t) {
    vol?.update(dt); if (vol) for (const v of vol.list) if (v.fade && v.life - v.U.uAge.value < v.fade) v.U.uDens.value = 0.9 * Math.max(0, (v.life - v.U.uAge.value) / v.fade);
    fire.intensity = 55 + 30 * Math.sin(t * 17) * Math.sin(t * 7.3) + 20 * Math.sin(t * 31);
    for (const f of flashes) { f.t += dt; f.l.intensity = f.t < 0.5 ? 9000 * (f.s || 1) * Math.exp(-f.t * 11) : 0; }
    if (post) post.U.uFlash.value *= Math.exp(-dt * 9);
    const age = sgeo.attributes.age.array; for (let k = 0; k < SN; k++) { if (sp.a[k] >= 1) { age[k] = 1; continue; } sp.a[k] += dt / sp.life[k]; const i = k * 3; sp.v[i + 1] -= 14 * dt; for (let j = 0; j < 3; j++) { sp.v[i + j] *= 1 - 1.2 * dt; sp.p[i + j] += sp.v[i + j] * dt; } if (sp.p[i + 1] < 0.05) { sp.p[i + 1] = 0.05; sp.v[i + 1] *= -0.3; } age[k] = Math.min(1, sp.a[k]); }
    sgeo.attributes.position.needsUpdate = true; sgeo.attributes.age.needsUpdate = true;
    cl.forEach((c, i) => { if (!c.on) return; c.t += dt; if (c.y > 0.08 || c.vy > 0) { c.vy -= 16 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.rx += dt * 7; c.ry += dt * 5; if (c.y <= 0.08) { c.y = 0.08; c.vy = 0; if (Math.random() < 0.5) T.stamp('soft', c.x, c.z, 0, c.s * 0.5, c.s * 0.5, [0, 0.1, 0.8]); } } const k = c.t > 9 ? Math.max(0, 1 - (c.t - 9) / 2) : 1; if (k <= 0) c.on = 0; clods.setMatrixAt(i, M.compose(P.set(c.x, c.y, c.z), Q.setFromEuler(E.set(c.rx, c.ry, 0)), S.setScalar(c.s * k))); }); clods.instanceMatrix.needsUpdate = true;
    moveAll(dt, t);
  }
  return { explode, grenade, update, mover, men };
}
