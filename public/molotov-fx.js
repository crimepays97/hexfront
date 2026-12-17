// molotov-fx.js - the fire a thrown bottle leaves on the ground, drawn from sim.js's b.fires every frame (so a rebuild or a late join draws it right):
// a charred disc with glowing cracks and a ragged rim, a carpet of flickering flame tongues over the whole circle (additive: yellow core to red tip),
// a pulsing glow that also lights the air above it, sparks, rising dark smoke (not in performance mode), a bright flash at the impact and a shrink
// in the last second. Looks only: sim.js decides where the fire is, how long it burns and whom it hurts. Math.random is not used (fixed seeds per fire).
// API: const fx = createMolotovFx(scene, f2w); fx.update(fires, tick, now, fogAt)  (fires = b.fires or null, tick = b.tick, now = ms, fogAt(x, y) = 0..1 fog density or null)
//      fx.clear()
// Pooled: textures and the plane geometry are shared; one group per fire is taken from a pool and handed back when the fire leaves the list.
import * as THREE from 'three';
import { WS } from './models3d.js';
import { PERF } from './perf.js';

const TICKS = 60, TOTAL = 5, FADE = 1, FLAMES = 44, FLAMES_PERF = 22, SMOKES = 7, SPARKS = 14;
const smooth = (v) => { const k = v < 0 ? 0 : v > 1 ? 1 : v; return k * k * (3 - 2 * k); };
const seeded = (seed) => { let s = seed % 2147483647 || 1; return () => ((s = (s * 48271) % 2147483647) / 2147483647); };
const canvas = (n, h = n) => { const c = document.createElement('canvas'); c.width = n; c.height = h; return c; };
const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

function tongueTexture(v) { // a flame tongue standing on its foot: wide and soft at the root, a flickering tip, white-hot core
  const c = canvas(64, 128), g = c.getContext('2d'), rnd = seeded(11 + v * 7);
  for (let i = 0; i < 26; i++) {
    const t = i / 25, y = 118 - t * 104, w = 26 * Math.pow(1 - t, 0.7) + 3, sway = Math.sin(t * 5 + v * 2) * 5 * t;
    g.save(); g.translate(32 + sway + (rnd() - 0.5) * 3, y); g.scale(w / 24, 1);
    const q = g.createRadialGradient(0, 0, 0, 0, 0, 24); q.addColorStop(0, 'rgba(255,255,255,.34)'); q.addColorStop(0.4, 'rgba(255,255,255,.16)'); q.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = q; g.beginPath(); g.arc(0, 0, 24, 0, 6.283); g.fill(); g.restore();
  }
  return tex(c);
}
function softTexture() { const c = canvas(64), g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.35, 'rgba(255,255,255,.5)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return tex(c); }
function smokeTexture() { const c = canvas(96), g = c.getContext('2d'), rnd = seeded(5); for (let i = 0; i < 26; i++) { const x = 48 + (rnd() - 0.5) * 40, y = 48 + (rnd() - 0.5) * 40, r = 10 + rnd() * 18, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.5)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 96, 96); } return tex(c); }
function charTexture() { // the burnt ground: dark scorched disc, a ragged rim, glowing cracks and embers
  const N = 256, m = N / 2, c = canvas(N), g = c.getContext('2d'), rnd = seeded(23);
  const ph = [rnd() * 6, rnd() * 6, rnd() * 6, rnd() * 6];
  const edge = (a) => 0.8 + 0.1 * Math.sin(a * 5 + ph[0]) + 0.06 * Math.sin(a * 11 + ph[1]) + 0.04 * Math.sin(a * 23 + ph[2]) + (rnd() - 0.5) * 0.03;
  g.beginPath(); for (let i = 0; i <= 120; i++) { const a = (i / 120) * 6.283, r = m * edge(a); i ? g.lineTo(m + Math.cos(a) * r, m + Math.sin(a) * r) : g.moveTo(m + Math.cos(a) * r, m + Math.sin(a) * r); } g.closePath();
  g.save(); g.clip();
  const base = g.createRadialGradient(m, m, 0, m, m, m); base.addColorStop(0, 'rgba(14,8,5,.96)'); base.addColorStop(0.7, 'rgba(24,12,6,.92)'); base.addColorStop(1, 'rgba(46,22,8,.55)'); g.fillStyle = base; g.fillRect(0, 0, N, N);
  for (let i = 0; i < 90; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * m * 0.85, x = m + Math.cos(a) * d, y = m + Math.sin(a) * d, r = 4 + rnd() * 16, q = g.createRadialGradient(x, y, 0, x, y, r); const hot = rnd() < 0.55; q.addColorStop(0, hot ? 'rgba(255,120,20,.55)' : 'rgba(0,0,0,.5)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  g.lineWidth = 2.4; g.lineCap = 'round';
  for (let i = 0; i < 16; i++) { let a = rnd() * 6.283, x = m + Math.cos(a) * m * 0.08, y = m + Math.sin(a) * m * 0.08; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 8; k++) { a += (rnd() - 0.5) * 1.1; x += Math.cos(a) * m * 0.1; y += Math.sin(a) * m * 0.1; g.lineTo(x, y); } g.strokeStyle = `rgba(255,${100 + (rnd() * 90) | 0},20,${0.5 + rnd() * 0.4})`; g.stroke(); }
  g.restore(); return tex(c);
}
function glowTexture() { // orange glow with a faintly raised ragged rim (additive)
  const N = 128, m = N / 2, c = canvas(N), g = c.getContext('2d'), q = g.createRadialGradient(m, m, 0, m, m, m);
  q.addColorStop(0, 'rgba(255,190,70,1)'); q.addColorStop(0.35, 'rgba(255,110,20,.8)'); q.addColorStop(0.75, 'rgba(230,60,10,.45)'); q.addColorStop(1, 'rgba(200,40,0,0)'); g.fillStyle = q; g.fillRect(0, 0, N, N); return tex(c);
}

export function createMolotovFx(scene, f2w) {
  const T = { tongue: [0, 1, 2].map(tongueTexture), soft: softTexture(), smoke: smokeTexture(), char: charTexture(), glow: glowTexture() };
  const FLAT = new THREE.PlaneGeometry(2, 2); // 1 field unit of radius = 1 after scaling by r
  const root = new THREE.Group(); scene.add(root);
  const live = new Map(), free = [];

  const spr = (map, blend, parent) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: blend })); parent.add(s); return s; };
  function make() {
    const g = new THREE.Group(), e = { g, flames: [], smoke: [], sparks: [] };
    e.char = new THREE.Mesh(FLAT, new THREE.MeshBasicMaterial({ map: T.char, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); e.char.rotation.x = -Math.PI / 2; g.add(e.char);
    e.glow = new THREE.Mesh(FLAT, new THREE.MeshBasicMaterial({ map: T.glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3 })); e.glow.rotation.x = -Math.PI / 2; g.add(e.glow);
    e.halo = spr(T.soft, THREE.AdditiveBlending, g); e.flash = spr(T.soft, THREE.AdditiveBlending, g);
    for (let i = 0; i < FLAMES; i++) { const s = spr(T.tongue[i % 3], THREE.AdditiveBlending, g); s.center.set(0.5, 0.06); e.flames.push(s); }
    for (let i = 0; i < SMOKES; i++) e.smoke.push(spr(T.smoke, THREE.NormalBlending, g));
    for (let i = 0; i < SPARKS; i++) e.sparks.push(spr(T.soft, THREE.AdditiveBlending, g));
    g.visible = false; root.add(g); return e;
  }
  function dispose(e) { root.remove(e.g); e.g.traverse((o) => { o.material?.dispose?.(); }); }
  function seedFlames(e, key) { // fixed layout per fire: flame feet over the whole circle (denser in the middle, fewer at the rim)
    const rnd = seeded([...key].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 2147483647, 7));
    e.fl = e.flames.map((s, i) => { const a = rnd() * 6.283, u = Math.sqrt((i + rnd()) / FLAMES); return { a, d: u * 0.93, ph: rnd(), sp: 0.9 + rnd() * 0.9, sz: 0.7 + rnd() * 0.6, lean: (rnd() - 0.5) * 0.5, cool: rnd() }; });
    e.sm = e.smoke.map(() => ({ a: rnd() * 6.283, d: rnd() * 0.5, ph: rnd(), sp: 0.3 + rnd() * 0.2 }));
    e.sp = e.sparks.map(() => ({ a: rnd() * 6.283, d: rnd() * 0.8, ph: rnd(), sp: 0.7 + rnd() * 0.8, dx: rnd() - 0.5, dy: rnd() - 0.5 }));
    e.rot = rnd() * 6.283;
  }
  const hide = (list, from = 0) => { for (let i = from; i < list.length; i++) list[i].visible = false; };

  function place(e, f, now, tick, vis) {
    const rem = Math.max(0, (f.until - tick) / TICKS), age = (now - e.base) / 1000, perf = PERF.on;
    const fade = smooth(rem / FADE), grow = smooth(age / 0.3), life = fade * grow * vis; // shrink in the last second, swell at the start
    const R = f.r, burst = 1 + 0.7 * Math.max(0, 1 - age / 0.7), t = now / 1000, flick = 0.82 + 0.18 * Math.sin(t * 17 + e.rot) * Math.sin(t * 9.3 + 1);
    if (life < 0.01) { e.g.visible = false; return; }
    e.g.visible = true; e.g.position.copy(f2w(f.x, f.y, 0));
    const lift = (z) => z * WS;
    // the ground: charred disc (slowly turning for a restless rim) and a pulsing orange glow on top
    e.char.position.y = lift(2.5); e.char.scale.setScalar(R * WS * 1.05 * (0.85 + 0.15 * grow) * (0.9 + 0.1 * fade)); e.char.rotation.z = e.rot; e.char.material.opacity = Math.min(1, 1.6 * fade) * vis;
    const pulse = 0.85 + 0.15 * Math.sin(t * 5.2 + e.rot) + 0.1 * Math.sin(t * 13);
    e.glow.position.y = lift(3.5); e.glow.scale.setScalar(R * WS * 1.05 * (0.8 + 0.2 * grow) * (0.9 + 0.1 * fade)); e.glow.material.opacity = pulse * life;
    // the glow also reaches up: a big soft sprite above the circle
    e.halo.position.y = lift(45); e.halo.scale.setScalar(R * 4.4 * WS * (0.85 + 0.15 * flick)); e.halo.material.color.setRGB(1, 0.42, 0.1); e.halo.material.opacity = 0.5 * flick * life;
    // the flash on the impact
    const fl = Math.max(0, 1 - age / 0.35);
    if (fl > 0.01) { e.flash.visible = true; e.flash.position.y = lift(35); e.flash.scale.setScalar(R * (2.2 + 1.6 * (1 - fl)) * WS); e.flash.material.color.setRGB(1, 0.9, 0.55); e.flash.material.opacity = fl * fl * 0.95 * vis; } else e.flash.visible = false;
    // flame tongues: each one rises, narrows and starts over; colour runs from yellow at the foot to red at the tip
    const n = perf ? FLAMES_PERF : FLAMES;
    for (let i = 0; i < FLAMES; i++) {
      const s = e.flames[i];
      if (i >= n) { s.visible = false; continue; }
      const q = e.fl[i], c = (t * 0.55 * q.sp + q.ph) % 1, rise = c * 34, wob = Math.sin(t * 7 * q.sp + q.ph * 20) * 0.04;
      const d = q.d * (1 + wob), x = f.x + Math.cos(q.a) * R * d * fade * (0.5 + 0.5 * grow), y = f.y + Math.sin(q.a) * R * d * fade * (0.5 + 0.5 * grow);
      const edge = 1 - 0.45 * smooth((q.d - 0.7) / 0.3); // fewer, smaller tongues at the rim
      const h = (90 + 70 * q.sz) * burst * (1 - 0.55 * c) * edge * (perf ? 1.25 : 1) * (0.75 + 0.25 * flick) * (0.35 + 0.65 * fade), w = h * 0.5;
      const p = f2w(x, y, rise).sub(e.g.position); s.visible = true; s.position.copy(p);
      s.scale.set(w * WS, h * WS, 1); s.material.rotation = q.lean + Math.sin(t * 11 * q.sp + q.ph * 9) * 0.14 * (0.4 + c);
      const col = Math.min(1, c * 1.15 + q.cool * 0.25); s.material.color.setRGB(1, 0.92 - 0.72 * col, 0.34 - 0.3 * col);
      s.material.opacity = Math.sin(Math.PI * Math.min(1, c * 0.85 + 0.12)) * 0.95 * life;
    }
    // sparks flying up and drifting off
    for (let i = 0; i < SPARKS; i++) {
      const s = e.sparks[i], q = e.sp[i];
      if (perf && i >= 5) { s.visible = false; continue; }
      const c = (t * 0.7 * q.sp + q.ph) % 1, x = f.x + Math.cos(q.a) * R * q.d + q.dx * 90 * c, y = f.y + Math.sin(q.a) * R * q.d + q.dy * 90 * c;
      s.visible = true; s.position.copy(f2w(x, y, 12 + 190 * c - 60 * c * c).sub(e.g.position)); s.scale.setScalar((7 - 4 * c) * WS);
      s.material.color.setRGB(1, 0.78 - 0.4 * c, 0.25); s.material.opacity = (1 - c) * 0.95 * life;
    }
    // dark smoke rising above the fire (not in performance mode)
    for (let i = 0; i < SMOKES; i++) {
      const s = e.smoke[i], q = e.sm[i];
      if (perf) { s.visible = false; continue; }
      const c = (t * q.sp + q.ph) % 1, x = f.x + Math.cos(q.a) * R * q.d + c * 35, y = f.y + Math.sin(q.a) * R * q.d - c * 20;
      s.visible = true; s.position.copy(f2w(x, y, 70 + c * 230).sub(e.g.position)); s.scale.setScalar((80 + 130 * c) * WS); s.material.rotation = q.a + c;
      s.material.color.setRGB(0.1, 0.09, 0.08); s.material.opacity = 0.42 * Math.sin(Math.PI * c) * smooth(rem / 2) * grow * vis;
    }
  }

  return {
    update(fires, tick, now, fogAt) {
      const seen = new Set();
      for (const f of fires || []) {
        if (f.until <= tick) continue;
        const key = `${f.x}|${f.y}|${f.until}`; seen.add(key);
        let e = live.get(key);
        if (!e) { e = free.pop() || make(); e.key = key; e.base = now - Math.max(0, (TOTAL * TICKS - (f.until - tick)) / TICKS) * 1000; seedFlames(e, key); live.set(key, e); }
        const vis = fogAt ? 1 - smooth((fogAt(f.x, f.y) - 0.1) / 0.65) : 1; // the same fog as units and flames: hidden under the veil, fading in at its edge
        place(e, f, now, tick, vis);
      }
      for (const [key, e] of live) if (!seen.has(key)) { live.delete(key); e.g.visible = false; if (free.length < 6) free.push(e); else dispose(e); }
    },
    clear() { for (const [, e] of live) { e.g.visible = false; free.push(e); } live.clear(); },
  };
}
