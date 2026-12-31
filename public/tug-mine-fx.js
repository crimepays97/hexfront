// tug-mine-fx.js - the blasts of the "Tauziehen" field (tug-field.js): flash, fireball, flying clods of earth, thin smoke; the dust of the breaking dam.
// Looks only, driven by dt. No rings on the ground (Bene 23.12.2026). Math.random is fine here (not part of the simulation).
import * as THREE from 'three';
import { WS, f2w } from './models3d.js';
import { DAY_AIR } from './day-cycle.js';
import { PERF } from './perf.js';
import { seeded } from './tug-look.js';

const GRAV = 900; // field units per s^2

function cloud(seed, stops, blobs, glow) { // a lumpy ball of soft blobs; stops: colours of one blob from its middle to its rim; glow: one colour run over the whole ball
  const c = document.createElement('canvas'), g = c.getContext('2d'), q = seeded(seed); c.width = c.height = 128;
  for (let i = 0; i < blobs; i++) {
    const a = q() * 6.283, d = Math.sqrt(q()) * 34, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, rad = 13 + q() * 16, gr = g.createRadialGradient(x, y, 0, x, y, rad);
    stops.forEach(([at, col]) => gr.addColorStop(at, col)); g.fillStyle = gr; g.fillRect(x - rad, y - rad, 2 * rad, 2 * rad);
  }
  if (glow) { const gr = g.createRadialGradient(64, 66, 0, 64, 66, 62); glow.forEach(([at, col]) => gr.addColorStop(at, col)); g.globalCompositeOperation = 'source-in'; g.fillStyle = gr; g.fillRect(0, 0, 128, 128); // and folds of soot and light in it, so that it is not a smooth ball
    g.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 22; i++) { const a = q() * 6.283, d = 8 + Math.sqrt(q()) * 40, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, rad = 10 + q() * 14, fold = g.createRadialGradient(x, y, 0, x, y, rad), rgb = i % 3 ? '96,22,4' : '255,226,140'; fold.addColorStop(0, `rgba(${rgb},.34)`); fold.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = fold; g.fillRect(x - rad, y - rad, 2 * rad, 2 * rad); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function createBlasts() {
  const group = new THREE.Group();
  const maps = {
    flash: cloud(3, [[0, 'rgba(255,255,235,.9)'], [0.4, 'rgba(255,225,140,.45)'], [1, 'rgba(255,160,40,0)']], 14),
    fire: cloud(9, [[0, 'rgba(255,255,255,.8)'], [0.55, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']], 30, [[0, '#fff6c8'], [0.3, '#ffc640'], [0.62, '#f2700f'], [1, '#8c2604']]),
    smoke: cloud(5, [[0, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']], 30),
  };
  const WHITE = new THREE.Color('#ffffff'), SOOT = new THREE.Color('#4a2a1c'), GREY = new THREE.Color('#6b5f50'), LIGHT = new THREE.Color('#a8987f'), DUST = new THREE.Color('#b89a6c');
  const live = [], free = [];
  function puff(kind, delay, life, x, y, z, vx, vy, vz, s0, s1) {
    let p = free.pop();
    if (!p) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, fog: false })); group.add(s); p = { s }; }
    const m = p.s.material;
    m.map = maps[kind === 'dust' ? 'smoke' : kind]; m.depthTest = kind === 'smoke' || kind === 'dust'; // the ground must not cut the ball of fire straight m.blending = kind === 'flash' ? THREE.AdditiveBlending : THREE.NormalBlending; m.rotation = Math.random() * 6.283;
    p.s.renderOrder = kind === 'smoke' || kind === 'dust' ? 30 : kind === 'fire' ? 31 : 32; p.s.visible = false;
    Object.assign(p, { kind, age: -delay, life, x, y, z, vx, vy, vz, s0, s1 });
    live.push(p);
  }

  // ---- the clods of earth ----
  const N = PERF.on ? 200 : 620;
  const clodGeo = new THREE.DodecahedronGeometry(WS, 0), clodMat = new THREE.MeshLambertMaterial();
  const clods = new THREE.InstancedMesh(clodGeo, clodMat, N); clods.frustumCulled = false; clods.castShadow = false; group.add(clods);
  const bits = Array.from({ length: N }, () => ({ on: false }));
  const d = new THREE.Object3D(), col = new THREE.Color();
  d.scale.setScalar(0); d.updateMatrix(); for (let i = 0; i < N; i++) { clods.setMatrixAt(i, d.matrix); clods.setColorAt(i, col.set('#4a3220')); }
  let next = 0, flying = 0;
  function throwClod(x, y, delay, speed, up, size, color) {
    const i = next; next = (next + 1) % N;
    const a = Math.random() * 6.283, v = speed * (0.35 + Math.random() * 0.65);
    if (!bits[i].on) flying++;
    Object.assign(bits[i], { on: true, age: -delay, life: 1.9 + Math.random() * 1.2, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: up * (0.55 + Math.random() * 0.6), size: size * (0.55 + Math.random() * 0.8), spin: (Math.random() - 0.5) * 16 });
    clods.setColorAt(i, col.set(color)); clods.instanceColor.needsUpdate = true;
  }
  const R = (n) => (Math.random() - 0.5) * n;

  return {
    group,
    /** one mine goes off at (x, y) after delay seconds */
    boom(x, y, delay) {
      puff('flash', delay, 0.17, x, y, 46, 0, 0, 0, 190, 330);
      const fire = PERF.on ? 3 : 6;
      for (let k = 0; k < fire; k++) puff('fire', delay + k * 0.012, 0.45 + Math.random() * 0.35, x + R(50), y + R(40), 30 + k * 9, R(90), R(70), 70 + Math.random() * 170, 60 + Math.random() * 30, 130 + Math.random() * 60);
      for (let k = 0; k < (PERF.on ? 1 : 2); k++) puff('smoke', delay + 0.28 + k * 0.16, 0.95 + Math.random() * 0.55, x + R(40), y + R(30), 50 + k * 14, 16 + R(30), R(24), 55 + Math.random() * 40, 70, 180);
      for (let k = 0; k < (PERF.on ? 5 : 13); k++) throwClod(x, y, delay, 190, 430, 8, k % 3 ? '#4a3220' : '#8a6a42');
    },
    /** stone dust and chips where the gate gives way */
    burstWall(x, y) {
      for (let k = 0; k < (PERF.on ? 6 : 18); k++) puff('dust', Math.random() * 0.45, 1.1 + Math.random() * 1.2, x + R(230), y + R(50), 30 + Math.random() * 90, R(120), 40 + Math.random() * 130, 20 + Math.random() * 50, 70, 190);
      for (let k = 0; k < (PERF.on ? 20 : 60); k++) throwClod(x + R(180), y, Math.random() * 0.3, 300, 380, 9, k % 2 ? '#a08c6c' : '#7d6a4e');
    },
    frame(dt) {
      const air = DAY_AIR.value;
      for (let i = live.length - 1; i >= 0; i--) {
        const p = live[i]; p.age += dt;
        if (p.age < 0) continue;
        const k = p.age / p.life;
        if (k >= 1) { p.s.visible = false; free.push(p); live.splice(i, 1); continue; }
        const m = p.s.material, grow = 1 - (1 - k) * (1 - k), size = (p.s0 + (p.s1 - p.s0) * grow) * WS, slow = (1 - Math.exp(-2.2 * p.age)) / 2.2;
        p.s.visible = true; p.s.scale.set(size, size, 1);
        p.s.position.copy(f2w(p.x + p.vx * slow, p.y + p.vy * slow, p.z + p.vz * (p.kind === 'smoke' ? p.age : slow)));
        let glows = 0; // fire keeps half of its own light at night, everything else follows the air
        if (p.kind === 'flash') { m.color.copy(WHITE); m.opacity = 1 - k; glows = 0.5; }
        else if (p.kind === 'fire') { m.color.copy(WHITE).lerp(SOOT, Math.max(0, (k - 0.25) / 0.6)); m.opacity = Math.min(1, (1 - k) * 2.2); glows = 0.5 * (1 - k); }
        else if (p.kind === 'smoke') { m.color.copy(GREY).lerp(LIGHT, k); m.opacity = 0.5 * Math.min(1, k * 5) * (1 - k); }
        else { m.color.copy(DUST); m.opacity = 0.85 * Math.min(1, k * 8) * (1 - k); }
        m.color.r *= air.x + (1 - air.x) * glows; m.color.g *= air.y + (1 - air.y) * glows; m.color.b *= air.z + (1 - air.z) * glows;
      }
      if (!flying) return;
      for (let i = 0; i < N; i++) {
        const b = bits[i]; if (!b.on) continue;
        b.age += dt;
        if (b.age < 0) continue;
        const land = (2 * b.vz) / GRAV, a = Math.min(b.age, land);
        if (b.age >= b.life) { b.on = false; flying--; d.scale.setScalar(0); }
        else d.scale.setScalar(b.size * Math.min(1, (b.life - b.age) * 2));
        d.position.copy(f2w(b.x + b.vx * a, b.y + b.vy * a, Math.max(4, b.vz * a - 0.5 * GRAV * a * a)));
        d.rotation.set(b.spin * a, b.spin * a * 0.7, 0); d.updateMatrix(); clods.setMatrixAt(i, d.matrix);
      }
      clods.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      for (const p of [...live, ...free]) p.s.material.dispose();
      for (const t of Object.values(maps)) t.dispose();
      clodGeo.dispose(); clodMat.dispose(); clods.dispose(); group.clear();
    },
  };
}
