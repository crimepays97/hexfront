// molotov-fx.js - the fire a thrown bottle leaves on the ground, drawn from sim.js's b.fires every frame (so a rebuild or a late join draws it right):
// many small, clearly separate flame tongues scattered over the circle (each with its own size, height, phase and flicker rate; they grow, flicker, die out
// and light up again somewhere else), with gaps between them. NO ground disc, glow, halo or decal: the floor under the fire stays untouched.
// Plus sparks, thin rising smoke (not in performance mode), a short flash at the impact and a one-by-one shrink in the last second.
// Looks only: sim.js decides where the fire is, how long it burns and whom it hurts. Math.random is not used (hashes of fire key, flame and cycle).
// API: const fx = createMolotovFx(scene, f2w); fx.update(fires, tick, now, fogAt)  (fires = b.fires or null, tick = b.tick, now = ms, fogAt(x, y) = 0..1 fog density or null)
//      fx.clear()
// Pooled: textures are shared; one group per fire is taken from a pool and handed back when the fire leaves the list.
import * as THREE from 'three';
import { WS } from './models3d.js';
import { PERF } from './perf.js';
import { flameFire } from './flame-kit.js';
import { WIND } from './world-plants.js';

const TICKS = 60, TOTAL = 5, FADE = 1, FLAMES = 38, FLAMES_PERF = 20, SMOKES = 5, SPARKS = 12;
const smooth = (v) => { const k = v < 0 ? 0 : v > 1 ? 1 : v; return k * k * (3 - 2 * k); };
const seeded = (seed) => { let s = seed % 2147483647 || 1; return () => ((s = (s * 48271) % 2147483647) / 2147483647); };
const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const canvas = (n, h = n) => { const c = document.createElement('canvas'); c.width = n; c.height = h; return c; };
const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

function flameTexture(v) { // one small sharp flame: teardrop with a curved tip, white-yellow core at the foot to red at the tip
  const W = 64, H = 128, c = canvas(W, H), g = c.getContext('2d'), bend = (v - 1) * 7;
  const shape = (k) => { // k 1 = outer, smaller = inner core
    g.beginPath(); g.moveTo(32, 124);
    g.bezierCurveTo(32 - 30 * k, 112, 32 - 22 * k, 70, 32 - 7 * k + bend * 0.4, 44);
    g.bezierCurveTo(32 - 2 * k + bend, 30, 32 + bend, 14, 32 + bend * 1.4, 3 + (1 - k) * 40);
    g.bezierCurveTo(32 + 4 * k + bend, 24, 32 + 20 * k + bend * 0.6, 52, 32 + 22 * k, 80);
    g.bezierCurveTo(32 + 30 * k, 108, 32 + 24 * k, 118, 32, 124); g.closePath();
  };
  let q = g.createLinearGradient(0, 124, 0, 0); q.addColorStop(0, 'rgba(255,200,60,1)'); q.addColorStop(0.45, 'rgba(255,120,20,1)'); q.addColorStop(1, 'rgba(210,30,0,.85)');
  shape(1); g.fillStyle = q; g.fill();
  q = g.createLinearGradient(0, 124, 0, 20); q.addColorStop(0, 'rgba(255,255,230,1)'); q.addColorStop(0.55, 'rgba(255,230,120,.9)'); q.addColorStop(1, 'rgba(255,190,60,0)');
  shape(0.5); g.fillStyle = q; g.fill();
  return tex(c);
}
function softTexture() { const c = canvas(64), g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.35, 'rgba(255,255,255,.5)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return tex(c); }
function smokeTexture() { const c = canvas(96), g = c.getContext('2d'), rnd = seeded(5); for (let i = 0; i < 26; i++) { const x = 48 + (rnd() - 0.5) * 40, y = 48 + (rnd() - 0.5) * 40, r = 10 + rnd() * 18, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.5)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 96, 96); } return tex(c); }

export function createMolotovFx(scene, f2w) {
  const T = { flame: [0, 1, 2].map(flameTexture), soft: softTexture(), smoke: smokeTexture() };
  const root = new THREE.Group(); scene.add(root);
  const live = new Map(), free = [];

  const spr = (map, blend, parent) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: blend })); parent.add(s); return s; };
  function make() {
    const g = new THREE.Group(), e = { g, flames: [], smoke: [], sparks: [] };
    e.flash = spr(T.soft, THREE.AdditiveBlending, g);
    for (let i = 0; i < FLAMES; i++) { const s = spr(T.flame[i % 3], THREE.AdditiveBlending, g); s.center.set(0.5, 0.03); e.flames.push(s); }
    for (let i = 0; i < SMOKES; i++) e.smoke.push(spr(T.smoke, THREE.NormalBlending, g));
    for (let i = 0; i < SPARKS; i++) e.sparks.push(spr(T.soft, THREE.AdditiveBlending, g));
    g.visible = false; root.add(g); return e;
  }
  function dispose(e) { root.remove(e.g); e.g.traverse((o) => { o.material?.dispose?.(); }); }
  function seedFire(e, key) { // per fire: seed, per-flame character (size, height, tempo, phase), order of shrinking, smoke and sparks
    const k = [...key].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 2147483647, 7); e.k = k;
    const rnd = seeded(k);
    e.fl = e.flames.map((s, i) => ({ per: 0.9 + rnd() * 1.6, ph: rnd(), sz: 0.55 + rnd() * 0.9, on: 0.72 + rnd() * 0.24, fr: 6 + rnd() * 9, lean: (rnd() - 0.5) * 0.35, rank: rnd(), w: 0.38 + rnd() * 0.14 }));
    e.sm = e.smoke.map(() => ({ a: rnd() * 6.283, d: rnd() * 0.6, ph: rnd(), sp: 0.28 + rnd() * 0.2 }));
    e.sp = e.sparks.map(() => ({ a: rnd() * 6.283, d: rnd() * 0.8, ph: rnd(), sp: 0.7 + rnd() * 0.8, dx: rnd() - 0.5, dy: rnd() - 0.5 }));
    e.rot = rnd() * 6.283;
  }

  let lastNow = 0, dt = 0;
  function place(e, f, now, tick, vis) {
    const rem = Math.max(0, (f.until - tick) / TICKS), age = (now - e.base) / 1000, perf = PERF.on;
    const R = f.r, t = now / 1000;
    if (vis < 0.01 || rem <= 0) { e.g.visible = false; return; }
    e.g.visible = true; e.g.position.copy(f2w(f.x, f.y, 0));
    const lift = (z) => z * WS;
    // the flash on the impact (short, leaves nothing behind)
    const fl = Math.max(0, 1 - age / 0.3);
    if (fl > 0.01) { e.flash.visible = true; e.flash.position.y = lift(30); e.flash.scale.setScalar(R * (1.4 + 1.2 * (1 - fl)) * WS); e.flash.material.color.setRGB(1, 0.85, 0.5); e.flash.material.opacity = fl * fl * 0.9 * vis; } else e.flash.visible = false;
    // the flames: each runs its own cycle (swell, flicker, die, dark pause), and lights up at a new spot in the circle every cycle
    if (!perf) { // flame-kit.js: soft, rising, flickering tongues over the whole circle (performance mode: the old sprites below stay)
      const p = f2w(f.x, f.y, 4), k = Math.min(36, Math.max(2, (R * R) / 784)), power = Math.min(smooth(rem / 1.2), smooth(age / 0.4)) * vis;
      flameFire(p.x, p.y, p.z, (15 + R * 0.05) * WS, power, dt, { radius: R * 0.9 * WS, rate: Math.min(520, k * 26) });
    }
    const n = perf ? FLAMES_PERF : FLAMES;
    for (let i = 0; i < FLAMES; i++) {
      if (!perf) { e.flames[i].visible = false; continue; }
      const s = e.flames[i];
      if (i >= n) { s.visible = false; continue; }
      const q = e.fl[i], cyc = t / q.per + q.ph, c = Math.floor(cyc), u = cyc - c;
      const env = smooth(u / 0.18) * (1 - smooth((u - q.on * 0.7) / (q.on * 0.3 + 0.01))) * (u < q.on ? 1 : 0);
      const start = smooth((age - q.ph * 0.6) / 0.25);
      const gone = smooth((rem - q.rank * 0.6) / 0.4); // in the last second they go out one after the other
      const life = env * start * gone * vis;
      if (life < 0.02) { s.visible = false; continue; }
      const a = hash(e.k + i, c * 2) * 6.283, d = Math.sqrt(0.04 + 0.96 * hash(e.k + i, c * 2 + 1)) * 0.94;
      const fk = 0.75 + 0.25 * Math.sin(t * q.fr + i) * Math.sin(t * q.fr * 0.63 + q.ph * 9) + 0.1 * Math.sin(t * q.fr * 2.1);
      const h = (48 + 72 * q.sz) * (0.35 + 0.65 * env) * fk * (0.5 + 0.5 * gone) * (perf ? 1.2 : 1), w = h * q.w;
      s.visible = true; s.position.copy(f2w(f.x + Math.cos(a) * R * d, f.y + Math.sin(a) * R * d, 0).sub(e.g.position));
      s.scale.set(w * WS, h * WS, 1); s.material.rotation = q.lean + Math.sin(t * q.fr * 0.8 + i) * 0.12;
      const hot = hash(e.k + i, c * 2 + 7); s.material.color.setRGB(1, 0.8 - 0.3 * hot, 0.55 - 0.45 * hot);
      s.material.opacity = Math.min(1, life * 1.1);
    }
    // sparks flying up and drifting off
    for (let i = 0; i < SPARKS; i++) {
      const s = e.sparks[i], q = e.sp[i];
      if (perf && i >= 4) { s.visible = false; continue; }
      const c = (t * 0.7 * q.sp + q.ph) % 1, x = f.x + Math.cos(q.a) * R * q.d + q.dx * 90 * c, y = f.y + Math.sin(q.a) * R * q.d + q.dy * 90 * c;
      s.visible = true; s.position.copy(f2w(x, y, 12 + 190 * c - 60 * c * c).sub(e.g.position)); s.scale.setScalar((6 - 3.5 * c) * WS);
      s.material.color.setRGB(1, 0.78 - 0.4 * c, 0.25); s.material.opacity = (1 - c) * 0.9 * smooth(rem / 0.5) * vis * smooth(age / 0.3);
    }
    // thin smoke rising above the fire (not in performance mode)
    for (let i = 0; i < SMOKES; i++) {
      const s = e.smoke[i], q = e.sm[i];
      if (perf) { s.visible = false; continue; }
      const c = (t * q.sp + q.ph) % 1, wk = (22 + 40 * Math.max(0.1, WIND.gust.value)) * 1.5, x = f.x + Math.cos(q.a) * R * q.d + c * wk * WIND.dir.value.x, y = f.y + Math.sin(q.a) * R * q.d - c * wk * WIND.dir.value.y; // the smoke drifts with the one wind
      s.visible = true; s.position.copy(f2w(x, y, 80 + c * 230).sub(e.g.position)); s.scale.setScalar((70 + 110 * c) * WS); s.material.rotation = q.a + c;
      s.material.color.setRGB(0.12, 0.11, 0.1); s.material.opacity = 0.2 * Math.sin(Math.PI * c) * smooth(rem / 1.5) * smooth(age / 0.5) * vis;
    }
  }

  return {
    update(fires, tick, now, fogAt) {
      dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000)); lastNow = now;
      const seen = new Set();
      for (const f of fires || []) {
        if (f.until <= tick) continue;
        const key = `${f.x}|${f.y}|${f.until}`; seen.add(key);
        let e = live.get(key);
        if (!e) { e = free.pop() || make(); e.key = key; e.base = now - Math.max(0, (TOTAL * TICKS - (f.until - tick)) / TICKS) * 1000; seedFire(e, key); live.set(key, e); }
        const vis = fogAt ? 1 - smooth((fogAt(f.x, f.y) - 0.1) / 0.65) : 1; // the same fog as units and flames: hidden under the veil, fading in at its edge
        place(e, f, now, tick, vis);
      }
      for (const [key, e] of live) if (!seen.has(key)) { live.delete(key); e.g.visible = false; if (free.length < 6) free.push(e); else dispose(e); }
    },
    clear() { for (const [, e] of live) { e.g.visible = false; free.push(e); } live.clear(); },
  };
}
