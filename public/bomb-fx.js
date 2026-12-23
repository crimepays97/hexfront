// bomb-fx.js - the bomber's bomb as it is seen: it falls on a parabola (nose following the flight path, whistling), and where it lands a
// proper explosion goes off: a white flash, a fireball, a column of black smoke, a pressure ring that runs out to the edge of the damage
// area (bright at the core radius r1, faint at the outer radius r2), sparks, flying chunks and a skirt of dust.
// Looks only: sim.js decides when and where the bomb falls and whom it hurts. Math.random is fine here (not part of the simulation).
// API: const fx = createBombFx(scene, f2w, flash);  fx.drop(ev, teamHex)  fx.hit(ev)  fx.update(now, slow)  fx.step(dt)  fx.clear()
//   ev of 'bmbdrop' = { x, y, x1, y1, z0, T, team };  ev of 'bmbhit' = { x, y, r1, r2, team };  flash(x, y, z, colour, intensity, seconds) is optional.
// Everything is pooled: geometries, materials, sprites and point buffers are made once; nothing is created per frame.
import * as THREE from 'three';
import { WS } from './models3d.js';
import { PERF } from './perf.js';
import { REAL } from './real.js';
import { realFx } from './real-fx.js'; // the burst is the realistic blast of real-fx.js (Ben 21.12.2026: no old and new effects on top of each other)
import { ironBomb } from './model-ordnance.js';
import { flameFire, flamePuff } from './flame-kit.js'; // the fireball is made of flame-kit.js particles (not in the performance mode)

const smooth = (v) => { const k = v < 0 ? 0 : v > 1 ? 1 : v; return k * k * (3 - 2 * k); };
const BOMBS = 10, HITS = 5, SPARKS = 72, CHUNKS = 26, FIRE = 16, SMOKE = 34, DUST = 22, LIFE = 6.2;
const GRAV = 1000; // field units per s^2 for sparks and chunks

function seeded(seed) { let s = seed; return () => ((s = (s * 48271) % 2147483647) / 2147483647); }
function fireTexture() { // a soft ball: white core, long falloff
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 128;
  const q = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.25, 'rgba(255,255,255,.75)'); q.addColorStop(0.6, 'rgba(255,255,255,.25)'); q.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = q; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
function smokeTexture() { // a lumpy cloud: many overlapping soft blobs
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 128; const rnd = seeded(5);
  for (let i = 0; i < 44; i++) { const x = 64 + (rnd() - 0.5) * 60, y = 64 + (rnd() - 0.5) * 60, r = 14 + rnd() * 24, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.5)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }
  return new THREE.CanvasTexture(c);
}

export function createBombFx(scene, f2w, flash) {
  const fireMap = fireTexture(), smokeMap = smokeTexture();
  let clk = 0, last = 0, fdt = 0;

  // ---- the falling bomb: a fat olive body with a fuse and ringed tail fins, two bands in the colour of the team ----
  const LEN = 58, RAD = 11;
  const bodyGeo = ironBomb().scale((LEN / 37.8) * WS, (RAD / 4.8) * WS, (RAD / 4.8) * WS); // nose towards +X
  const bandGeo = new THREE.CylinderGeometry(RAD * 1.03 * WS, RAD * 1.03 * WS, 4 * WS, 24, 1, true); bandGeo.rotateZ(Math.PI / 2); bandGeo.translate(-0.04 * LEN * WS, 0, 0);
  const tailGeo = new THREE.CylinderGeometry(RAD * 1.09 * WS, RAD * 1.09 * WS, 3 * WS, 24, 1, true); tailGeo.rotateZ(Math.PI / 2); tailGeo.translate(-0.43 * LEN * WS, 0, 0);
  const steel = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x0b0b0a });
  const bombs = [];
  for (let i = 0; i < BOMBS; i++) {
    const g = new THREE.Group(), spin = new THREE.Group(), mat = new THREE.MeshLambertMaterial({ color: 0xff3b3b, emissive: 0x401010 });
    mat.side = THREE.DoubleSide;
    spin.add(new THREE.Mesh(bodyGeo, steel), new THREE.Mesh(bandGeo, mat), new THREE.Mesh(tailGeo, mat));
    g.add(spin); g.visible = false; scene.add(g);
    bombs.push({ g, spin, mat, on: false, t0: 0, x: 0, y: 0, x1: 0, y1: 0, z0: 70, T: 0.9 });
  }
  const _d = new THREE.Vector3(), _ax = new THREE.Vector3(1, 0, 0);
  function placeBomb(b) {
    const k = (clk - b.t0) / b.T;
    if (k >= 1.02 || k < 0) { b.on = false; b.g.visible = false; return; }
    const kk = Math.min(1, k), dx = b.x1 - b.x, dy = b.y1 - b.y;
    b.g.position.copy(f2w(b.x + dx * kk, b.y + dy * kk, b.z0 * (1 - kk * kk)));
    _d.set(dx * WS, -2 * b.z0 * kk * WS, dy * WS); // per unit of k: horizontal as flown, vertical falling faster and faster
    if (_d.lengthSq() < 1e-9) _d.set(1, -1, 0);
    b.g.quaternion.setFromUnitVectors(_ax, _d.normalize()); b.spin.rotation.x = kk * 9; b.g.visible = true;
  }

  // ---- the explosions ----
  const C = { white: new THREE.Color(0xfff2c8), yel: new THREE.Color(0xffc65a), org: new THREE.Color(0xff7a1c), red: new THREE.Color(0x7a1e08), ember: new THREE.Color(0x7a3a14), dark: new THREE.Color(0x232120), grey: new THREE.Color(0x6a6663), tan: new THREE.Color(0xb59a6e), dust2: new THREE.Color(0x8a7a5e) };
  const flatGeo = new THREE.PlaneGeometry(2, 2), ringGeoThin = new THREE.RingGeometry(0.93, 1, 72), ringGeoWide = new THREE.RingGeometry(0.84, 1, 72);
  function sprite(g, map, additive) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }));
    s.renderOrder = 31; s.visible = false; g.add(s); return s;
  }
  function flatMesh(g, geo, color, h) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = h * WS; m.renderOrder = 9; m.visible = false; g.add(m); return m;
  }
  function pointsOf(g, n, vertexColors, additive, size, color) {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    if (vertexColors) geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ size, sizeAttenuation: false, vertexColors, color, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false }));
    p.frustumCulled = false; p.visible = false; g.add(p); return p;
  }
  const hits = [];
  for (let i = 0; i < HITS; i++) {
    const g = new THREE.Group(); g.visible = false; scene.add(g);
    const h = {
      g, on: false, t0: 0, r1: 100, r2: 150, x: 0, y: 0, tR1: 0, tR2: 0,
      flash: sprite(g, fireMap, true), core: [sprite(g, fireMap, true), sprite(g, fireMap, true), sprite(g, fireMap, true)],
      glow: flatMesh(g, flatGeo, 0xff8a30, 5), wave: flatMesh(g, ringGeoWide, 0xffe9c0, 7), ring1: flatMesh(g, ringGeoThin, 0xffd890, 8), ring2: flatMesh(g, ringGeoThin, 0xff9c50, 8),
      fire: [], smoke: [], dust: [],
      sparks: pointsOf(g, SPARKS, true, true, 3.2, 0xffffff), chunks: pointsOf(g, CHUNKS, false, false, 5, 0x30261c),
      sv: new Float32Array(SPARKS * 3), sl: new Float32Array(SPARKS), cv: new Float32Array(CHUNKS * 3), cl: new Float32Array(CHUNKS), cs: new Float32Array(CHUNKS),
    };
    h.glow.material.map = fireMap; h.glow.material.needsUpdate = true;
    for (let k = 0; k < FIRE; k++) h.fire.push({ s: sprite(g, fireMap, true), a: 0, v: 0, up: 0, L: 1, sz: 1 });
    for (let k = 0; k < SMOKE; k++) h.smoke.push({ s: sprite(g, smokeMap, false), a: 0, d: 0, H: 0, r: 0, sz: 1, sw: 1 });
    for (let k = 0; k < DUST; k++) h.dust.push({ s: sprite(g, smokeMap, false), a: 0, sz: 1, ph: 0, rr: 1 });
    hits.push(h);
  }
  function startHit(h, ev) {
    const R = Math.random, r1 = ev.r1 || 100, r2 = ev.r2 || 150;
    if (REAL && !PERF.on && realFx.ready) { const q = f2w(ev.x, ev.y, 0); realFx.blast({ x: q.x, y: 0, z: q.z }, Math.min(90, r1 * 0.42)); if (flash) flash(ev.x, ev.y, 60, '#ffb060', 44, 0.85); h.on = false; h.g.visible = false; return; }
    h.on = true; h.t0 = clk; h.r1 = r1; h.r2 = r2; h.x = ev.x; h.y = ev.y;
    h.g.position.copy(f2w(ev.x, ev.y, 0)); h.g.visible = true;
    h.tR1 = 0.55 * (1 - Math.sqrt(Math.max(0, 1 - r1 / r2))); h.tR2 = 0.55; // when the pressure wave passes r1 and r2
    for (const f of h.fire) { f.a = R() * 6.283; f.v = 150 + R() * 300; f.up = 40 + R() * 200; f.L = 0.5 + R() * 0.65; f.sz = 0.55 + R() * 0.6; }
    for (const s of h.smoke) { s.a = R() * 6.283; s.d = R() * 0.75; s.H = 90 + R() * R() * 380 + R() * 40; s.r = Math.sqrt(R()); s.sz = 0.8 + R() * 0.45; s.sw = (R() < 0.5 ? -1 : 1) * (0.3 + R() * 0.4); }
    for (const d of h.dust) { d.a = R() * 6.283; d.sz = 0.7 + R() * 0.6; d.ph = R(); d.rr = 0.75 + R() * 0.4; }
    for (let i = 0; i < SPARKS; i++) { const a = R() * 6.283, v = 90 + R() * 430; h.sv[i * 3] = Math.cos(a) * v; h.sv[i * 3 + 1] = 160 + R() * 460; h.sv[i * 3 + 2] = Math.sin(a) * v; h.sl[i] = 0.45 + R() * 1.0; }
    for (let i = 0; i < CHUNKS; i++) { const a = R() * 6.283, v = 70 + R() * 260; h.cv[i * 3] = Math.cos(a) * v; h.cv[i * 3 + 1] = 200 + R() * 380; h.cv[i * 3 + 2] = Math.sin(a) * v; h.cl[i] = 0.6 + R() * 0.7; h.cs[i] = 0.7 + R() * 0.6; }
    h.sparks.visible = h.chunks.visible = h.glow.visible = h.wave.visible = h.ring1.visible = h.ring2.visible = true;
    if (flash) flash(ev.x, ev.y, 60, '#ffb060', 44, 0.85);
  }
  function stepHit(h) {
    const age = clk - h.t0;
    if (age >= LIFE) { h.on = false; h.g.visible = false; return; }
    const R1 = h.r1 * WS, R2 = h.r2 * WS;
    // flash: a white burst, gone in a fifth of a second
    const fl = h.flash; fl.visible = age < 0.24;
    if (fl.visible) { const k = age / 0.24, sz = R1 * (2.6 + 3.4 * k); fl.scale.set(sz, sz, 1); fl.position.y = 55 * WS; fl.material.color.copy(C.white); fl.material.opacity = (1 - k) * (1 - k); }
    // fireball: white-yellow core inside an orange and a red skin, climbing a little and going out
    const rise = smooth(age / 1.3), gone = smooth((age - 0.4) / 1.0), grow = smooth(age / 0.32);
    const kit = !PERF.on;
    if (kit && age < 1.6) { // flame-kit.js: a hot ball in the middle, tongues rising from the whole area, then the tongues alone while the smoke takes over
      const gp = h.g.position, pw = Math.min(1, smooth(age / 0.12)) * (1 - smooth((age - 0.7) / 0.9));
      flameFire(gp.x, gp.y + 6 * WS, gp.z, R1 * 0.28, pw, fdt, { radius: R1 * 0.85, rate: 190 });
      if (age < 0.9) flamePuff(gp.x, gp.y + (45 + 95 * rise) * WS, gp.z, R1 * 1.5 * grow * (1 - 0.5 * gone), age / 0.9, h.x * 0.01, 1, 0.95 * (1 - gone));
    }
    for (let i = 0; i < 3; i++) {
      const s = h.core[i]; s.visible = gone < 1 && (!kit || i === 0);
      if (!s.visible) continue;
      const sz = R1 * [1.5, 2.3, 3.2][i] * grow * (1 - 0.45 * gone);
      s.scale.set(sz, sz, 1); s.position.y = (45 + 95 * rise + i * 8) * WS; s.material.color.copy([C.white, C.yel, C.org][i]); s.material.opacity = (1 - gone) * [1, 0.9, 0.6][i];
    }
    // fire puffs thrown outward
    for (const f of h.fire) {
      const s = f.s, lt = age / f.L; s.visible = lt < 1 && !kit;
      if (!s.visible) continue;
      const dist = (f.v * f.L * (1 - Math.exp(-3 * lt))) / 3, yy = 50 + f.up * age - 220 * age * age * 0.5, sz = R1 * f.sz * (0.7 + 1.0 * lt);
      s.position.set(Math.cos(f.a) * dist * WS, Math.max(14, yy) * WS, Math.sin(f.a) * dist * WS); s.scale.set(sz, sz, 1);
      s.material.color.copy(C.yel).lerp(C.org, smooth(lt * 1.6)).lerp(C.red, smooth((lt - 0.55) * 2.2));
      s.material.opacity = Math.pow(1 - lt, 1.3) * smooth(age / 0.04) * 0.95;
    }
    // smoke: black at the root, greying while it climbs and spreads, then thinning out
    const thin = 1 - smooth((age - 3.4) / 2.6);
    for (const p of h.smoke) {
      const s = p.s, l = age - p.d; s.visible = l > 0 && thin > 0;
      if (!s.visible) continue;
      const up = 1 - Math.exp(-l * 1.25), w = (12 + 78 * smooth(l / 2.6)) * p.r * (0.55 + 0.9 * p.H / 480), sz = R1 * (0.55 + 0.95 * smooth(l / 2.4)) * p.sz, ang = p.a + l * p.sw;
      s.position.set(Math.cos(ang) * w * WS, (30 + p.H * up) * WS, Math.sin(ang) * w * WS); s.scale.set(sz, sz, 1);
      s.material.color.copy(C.ember).lerp(C.dark, smooth(l / 0.7)).lerp(C.grey, smooth((l - 0.9) / 3.2));
      s.material.opacity = smooth(l / 0.3) * 0.9 * thin;
    }
    // dust skirt on the ground, running out with the pressure wave
    const dd = smooth(age / 0.12) * (1 - smooth((age - 1.0) / 1.7));
    for (const d of h.dust) {
      const s = d.s; s.visible = dd > 0;
      if (!s.visible) continue;
      const dist = R1 * (0.2 + 1.4 * Math.sqrt(Math.min(1, age / 1.3))) * d.rr, sz = R1 * 0.62 * d.sz * (0.8 + 0.5 * Math.min(1, age / 1.3));
      s.position.set(Math.cos(d.a) * dist, (9 + 20 * d.ph * Math.min(1, age)) * WS, Math.sin(d.a) * dist); s.scale.set(sz, sz, 1);
      s.material.color.copy(C.tan).lerp(C.dust2, smooth(age / 2)); s.material.opacity = 0.55 * dd;
    }
    // ground: a scorch glow over the whole core area and the pressure rings
    const gl = h.glow; gl.visible = age < 1.3;
    if (gl.visible) { const sz = R1 * 1.45; gl.scale.set(sz, sz, 1); gl.material.opacity = 0.85 * (1 - smooth(age / 1.3)); }
    const wv = h.wave, wk = Math.min(1, age / 0.55); wv.visible = age < 0.6;
    if (wv.visible) { const r = R2 * (1 - (1 - wk) * (1 - wk)); wv.scale.set(r, r, 1); wv.material.opacity = 0.9 * (1 - wk) * smooth(age / 0.03); }
    const r1 = h.ring1, t1 = age - h.tR1; r1.visible = t1 >= 0 && t1 < 1.6;
    if (r1.visible) { r1.scale.set(R1, R1, 1); r1.material.opacity = 0.95 * (1 - smooth(t1 / 1.6)); }
    const r2 = h.ring2, t2 = age - h.tR2; r2.visible = t2 >= 0 && t2 < 1.2;
    if (r2.visible) { r2.scale.set(R2, R2, 1); r2.material.opacity = 0.42 * (1 - smooth(t2 / 1.2)); }
    // sparks (additive, fade by colour) and chunks (dark, fade by opacity)
    const sp = h.sparks.geometry.attributes.position, sc = h.sparks.geometry.attributes.color;
    for (let i = 0; i < SPARKS; i++) {
      const L = h.sl[i], k = Math.min(1, age / L), y = Math.max(0, h.sv[i * 3 + 1] * age - 0.5 * GRAV * age * age) + 20;
      sp.setXYZ(i, h.sv[i * 3] * Math.min(age, L) * WS, (age < L ? y : 0) * WS, h.sv[i * 3 + 2] * Math.min(age, L) * WS);
      const b = age < L ? (1 - k) : 0; sc.setXYZ(i, b, b * (0.35 + 0.5 * (1 - k)), b * 0.12 * (1 - k));
    }
    sp.needsUpdate = sc.needsUpdate = true;
    const cp = h.chunks.geometry.attributes.position;
    for (let i = 0; i < CHUNKS; i++) {
      const L = h.cl[i], a = Math.min(age, L), y = Math.max(0, h.cv[i * 3 + 1] * a - 0.5 * GRAV * a * a) + 8;
      cp.setXYZ(i, h.cv[i * 3] * a * WS, y * WS, h.cv[i * 3 + 2] * a * WS);
    }
    cp.needsUpdate = true; h.chunks.material.opacity = 1 - smooth((age - 2.2) / 1.6); h.chunks.visible = h.chunks.material.opacity > 0.01;
  }

  function step(dt) {
    clk += dt; fdt = dt;
    for (const b of bombs) if (b.on) placeBomb(b);
    for (const h of hits) if (h.on) stepHit(h);
  }
  return {
    drop(ev, hex) {
      let b = bombs.find((o) => !o.on) || bombs.reduce((a, o) => (o.t0 < a.t0 ? o : a));
      b.on = true; b.t0 = clk; b.x = ev.x; b.y = ev.y; b.x1 = ev.x1; b.y1 = ev.y1; b.z0 = ev.z0 || 70; b.T = ev.T || 0.9;
      b.mat.color.set(hex || '#ff3b3b'); b.mat.emissive.copy(b.mat.color).multiplyScalar(0.25);
      placeBomb(b);
    },
    hit(ev) {
      const bm = bombs.find((o) => o.on && Math.hypot(o.x1 - ev.x, o.y1 - ev.y) < 8); if (bm) { bm.on = false; bm.g.visible = false; } // its bomb is spent
      const h = hits.find((o) => !o.on) || hits.reduce((a, o) => (o.t0 < a.t0 ? o : a));
      startHit(h, ev); stepHit(h);
    },
    step,
    update(now, slow = 1) { const dt = last ? Math.min(0.1, (now - last) / 1000) * slow : 0; last = now; step(dt); },
    clear() { for (const b of bombs) { b.on = false; b.g.visible = false; } for (const h of hits) { h.on = false; h.g.visible = false; } },
  };
}
