// rocket-fx.js - the rockets of the Babushka as they are seen: a grey rocket with a glowing tail on a high arc, a smoke trail behind it, a flash and
// smoke at the rail when it leaves, and at the end a fireball, a ring out to the edge of the splash and a puff of dirty smoke.
// Looks only: sim.js decides where each rocket lands and whom it hurts. Math.random is fine here. Everything is pooled.
// API: const fx = createRocketFx(scene, f2w, flash);  fx.launch(ev)  fx.hit(ev)  fx.update(now, slow)  fx.clear()
//   ev of 'rkt' = { x0, y0, x1, y1, z0, T };  ev of 'rkthit' = { x, y, r };
import * as THREE from 'three';
import { WS } from './models3d.js';
import { PERF } from './perf.js';
import { REAL } from './real.js'; import { realFx } from './real-fx.js'; // real

const ROCKETS = 64, PUFFS = 700, HITS = 40;

function softTexture() {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 64;
  const q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.45, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = q; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function createRocketFx(scene, f2w, flash) {
  const map = softTexture();
  let clk = 0, last = 0, ri = 0, pi = 0, hi = 0;
  const sprite = (additive) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }));
    s.renderOrder = 31; s.visible = false; scene.add(s); return s;
  };
  const body = new THREE.CylinderGeometry(3.2 * WS, 3.2 * WS, 26 * WS, 8); body.rotateZ(-Math.PI / 2);
  const nose = new THREE.ConeGeometry(3.2 * WS, 9 * WS, 8); nose.rotateZ(-Math.PI / 2); nose.translate(17.5 * WS, 0, 0);
  const grey = new THREE.MeshLambertMaterial({ color: 0xc3c7c4, emissive: 0x2a2a28 });
  const dark = new THREE.MeshLambertMaterial({ color: 0x46523a, emissive: 0x161a10 });
  const rockets = Array.from({ length: ROCKETS }, () => { // drawn a little larger than on the rails, so that the salvo reads from far away
    const g = new THREE.Group(), fire = sprite(true); g.scale.setScalar(1.6); g.add(new THREE.Mesh(body, grey), new THREE.Mesh(nose, grey)); g.visible = false; scene.add(g);
    fire.material.color.set(0xffa040); fire.scale.setScalar(56 * WS);
    return { g, fire, on: false, t0: 0, T: 1, ev: null, next: 0 };
  });
  const missiles = Array.from({ length: 8 }, () => { // the ballistic missile of the K2-Volga, the same pieces, much larger
    const g = new THREE.Group(), fire = sprite(true); g.scale.set(5, 3.8, 3.8); g.add(new THREE.Mesh(body, dark), new THREE.Mesh(nose, dark)); g.visible = false; scene.add(g);
    fire.material.color.set(0xffb050); fire.scale.setScalar(280 * WS);
    return { g, fire, on: false, t0: 0, T: 1, ev: null, next: 0 };
  });
  let mi = 0, mute = false; // real: mute = the old smoke of a hit is not drawn, real-fx.js draws the blast
  const puffs = Array.from({ length: PUFFS }, () => ({ s: sprite(false), on: false, t0: 0, L: 1, sz: 1, grow: 1, up: 0, x: 0, y: 0, z: 0 }));
  const flatRing = new THREE.RingGeometry(0.86, 1, 40);
  const hits = Array.from({ length: HITS }, () => {
    const ring = new THREE.Mesh(flatRing, new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
    ring.rotation.x = -Math.PI / 2; ring.visible = false; scene.add(ring);
    return { ball: sprite(true), ring, on: false, t0: 0, r: 100, x: 0, y: 0 };
  });
  const puff = (x, y, z, sz, L, col, up = 30, grow = 2.2, top = false) => { // top: drawn over everything, also over the fog (the blast of the K2-Volga is seen where it lands)
    if (PERF.on) return;
    if (REAL && realFx.ready) { if (!mute) realFx.puff(f2w(x, y, z), sz * 0.8, { life: L * 1.5, a: 0.5, grow: grow * 0.7, vy: up / L * 0.6, c: [(col >> 16 & 255) / 255 * 0.9, (col >> 8 & 255) / 255 * 0.9, (col & 255) / 255 * 0.9] }); return; } // real
    const p = puffs[pi++ % PUFFS];
    Object.assign(p, { on: true, t0: clk, L, sz, grow, up, x, y, z }); p.s.material.color.set(col); p.s.material.depthTest = !top;
  };
  const _p = new THREE.Vector3(), _d = new THREE.Vector3(), _ax = new THREE.Vector3(1, 0, 0);
  /** where the rocket is after the share k of its flight: straight over the ground, on a parabola in height */
  const at = (e, k) => {
    const g = e.big ? k * k * (3 - 2 * k) : k; // the missile leaves almost straight up and comes down almost straight
    if (e.cruise) return [e.x0 + (e.x1 - e.x0) * k, e.y0 + (e.y1 - e.y0) * k, e.z0 * (1 - k) + (e.z1 ?? 6) * k + 150 * Math.min(1, k * 4, (1 - k) * 4)]; // a cruise missile: climbs, flies level, dives
    if (e.flat) return [e.x0 + (e.x1 - e.x0) * k, e.y0 + (e.y1 - e.y0) * k, e.z0 * (1 - k) + (e.z1 ?? 6) * k]; // the pods of the Vostok-7: a nearly straight shot to the target's height
    return [e.x0 + (e.x1 - e.x0) * g, e.y0 + (e.y1 - e.y0) * g, e.z0 * (1 - k) + 4 * k * (1 - k) * (e.big ? 1150 + Math.hypot(e.x1 - e.x0, e.y1 - e.y0) * 0.35 : 170 + Math.hypot(e.x1 - e.x0, e.y1 - e.y0) * 0.14)];
  };

  return {
    launch(ev) {
      const r = ev.big ? missiles[mi++ % missiles.length] : rockets[ri++ % ROCKETS];
      Object.assign(r, { on: true, t0: clk, T: ev.T, ev, next: 0 });
      for (let i = 0; i < 5; i++) puff(ev.x0 + (Math.random() - 0.5) * 26, ev.y0 + (Math.random() - 0.5) * 26, ev.z0 - 6 + Math.random() * 10, 22 + Math.random() * 20, 1.4 + Math.random(), 0xd8cdb4, 16);
      if (ev.big) for (let i = 0; i < 22; i++) puff(ev.x0 + (Math.random() - 0.5) * 150, ev.y0 + (Math.random() - 0.5) * 150, 4 + Math.random() * 30, 60 + Math.random() * 70, 2.8 + Math.random() * 1.6, i % 4 ? 0xd8cdb4 : 0xffc27a, 40, 2.2, true);
      flash?.(ev.x0, ev.y0, ev.z0, '#ffb050', ev.big ? 40 : 9, ev.big ? 0.45 : 0.1);
    },
    hit(ev) {
      const h = hits[hi++ % HITS];
      mute = REAL && realFx.ready; if (mute) { const w = f2w(ev.x, ev.y, 0); realFx.blast({ x: w.x, y: w.y + 12 * WS, z: w.z }, ev.big ? 90 : Math.max(24, (ev.r || 60) * 0.42)); } // real
      Object.assign(h, { on: true, t0: clk, r: ev.r, x: ev.x, y: ev.y, L: ev.big ? 1.5 : 0.55, big: !!ev.big }); h.ball.material.depthTest = h.ring.material.depthTest = !ev.big;
      if (ev.big) for (let i = 0; i < 26; i++) puff(ev.x + (Math.random() - 0.5) * ev.r * 1.2, ev.y + (Math.random() - 0.5) * ev.r * 1.2, 10 + Math.random() * 120, 80 + Math.random() * 90, 2.6 + Math.random() * 2, i % 3 ? 0x54483a : 0xb59a6a, 90);
      for (let i = 0; i < 6; i++) puff(ev.x + (Math.random() - 0.5) * ev.r, ev.y + (Math.random() - 0.5) * ev.r, 6 + Math.random() * 20, 36 + Math.random() * 34, 1.8 + Math.random() * 1.4, i % 2 ? 0x4a4038 : 0x9a8660, 40);
      if (ev.big) {
        for (let i = 0; i < 30; i++) puff(ev.x + (Math.random() - 0.5) * 130, ev.y + (Math.random() - 0.5) * 130, 20 + i * 14, 90 + i * 4 + Math.random() * 60, 3 + Math.random() * 2, i % 3 ? 0x3e352c : 0x8a5a2a, 130, 1.6, true); // the column
        for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.283, d = ev.r * (0.55 + Math.random() * 0.4); puff(ev.x + Math.cos(a) * d, ev.y + Math.sin(a) * d, 8, 70 + Math.random() * 60, 2.2 + Math.random(), 0xb59a6c, 30, 2.2, true); } // the dust thrown to the rim
        const second = hits[hi++ % HITS]; Object.assign(second, { on: true, t0: clk + 0.18, r: ev.r * 1.35, x: ev.x, y: ev.y, L: 1.4, big: true }); second.ball.material.depthTest = second.ring.material.depthTest = false;
      }
      mute = false; // real
      flash?.(ev.x, ev.y, ev.big ? 90 : 20, ev.big ? '#ffd9a0' : '#ff9a40', ev.big ? 90 : 14, ev.big ? 0.8 : 0.18);
    },
    update(now, slow = 1) {
      const dt = last ? Math.min(0.1, (now - last) / 1000) * slow : 0; last = now; clk += dt;
      for (const r of [...rockets, ...missiles]) {
        if (!r.on) continue;
        const k = (clk - r.t0) / r.T;
        if (k >= 1) { r.on = r.g.visible = r.fire.visible = false; continue; }
        const [x, y, z] = at(r.ev, k), [ax, ay, az] = at(r.ev, Math.min(1, k + 0.02));
        _p.copy(f2w(x, y, z)); r.g.position.copy(_p); _d.copy(f2w(ax, ay, az)).sub(_p);
        if (_d.lengthSq() > 1e-12) r.g.quaternion.setFromUnitVectors(_ax, _d.normalize());
        r.fire.position.copy(_p).addScaledVector(_d, -18 * WS); r.g.visible = r.fire.visible = true;
        if (k >= r.next) { const big = r.ev.big; r.next = k + (big ? 0.018 : 0.055); puff(x, y, z, big ? 55 + Math.random() * 30 : 17 + Math.random() * 9, big ? 3.2 : 1.4, 0xcfc8bc, 6, 3); }
      }
      for (const p of puffs) {
        if (!p.on) continue;
        const a = (clk - p.t0) / p.L;
        if (a >= 1) { p.on = p.s.visible = false; continue; }
        p.s.position.copy(f2w(p.x, p.y, p.z + p.up * a)); p.s.scale.setScalar(p.sz * (1 + p.grow * a) * WS); p.s.material.opacity = 0.6 * (1 - a); p.s.visible = true;
      }
      for (const h of hits) {
        if (!h.on) continue;
        const a = (clk - h.t0) / h.L;
        if (a < 0) { h.ball.visible = h.ring.visible = false; continue; }
        if (a >= 1) { h.on = h.ball.visible = h.ring.visible = false; continue; }
        h.ball.position.copy(f2w(h.x, h.y, 14 + (h.big ? 220 : 20) * a)); h.ball.scale.setScalar(h.r * (0.7 + 1.1 * a) * WS); h.ball.material.opacity = 1 - a * a;
        h.ball.material.color.setRGB(1, 0.85 - 0.6 * a, 0.5 - 0.45 * a);
        h.ring.position.copy(f2w(h.x, h.y, 6)); h.ring.scale.setScalar(h.r * (0.25 + 0.75 * Math.sqrt(a)) * WS); h.ring.material.opacity = 0.8 * (1 - a);
        h.ball.visible = h.ring.visible = true; if (REAL && realFx.ready) h.ball.visible = false; // real
      }
    },
    clear() {
      for (const r of [...rockets, ...missiles]) r.on = r.g.visible = r.fire.visible = false;
      for (const p of puffs) p.on = p.s.visible = false;
      for (const h of hits) h.on = h.ball.visible = h.ring.visible = false;
    },
  };
}
