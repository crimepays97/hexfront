// fallout-fx.js - the ground a nuclear warhead of the K2-Volga has contaminated (b.fallout, sim.js falloutStep): a pulsing green stain with rising motes,
// like the one under the atom bomb (nuke-fx.js), but only for the radius of the missile and for FALLOUT.secs. Only a picture.
import * as THREE from 'three';
import { DT, FALLOUT } from './sim.js';
import { f2w, WS } from './models3d.js';

const smooth = (v) => { const k = Math.max(0, Math.min(1, v)); return k * k * (3 - 2 * k); };
function stain() {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 128;
  const q = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  q.addColorStop(0, 'rgba(150,235,60,0.55)'); q.addColorStop(0.7, 'rgba(110,200,40,0.5)'); q.addColorStop(0.92, 'rgba(190,255,90,0.75)'); q.addColorStop(1, 'rgba(120,200,40,0)');
  g.fillStyle = q; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function createFalloutFx(scene) {
  const live = new Map();
  let map = null;
  const build = (n) => {
    map ??= stain();
    const R = n.r * WS, g = new THREE.Group(); g.position.copy(f2w(n.x, n.y, 0));
    const disc = new THREE.Mesh(new THREE.PlaneGeometry(2 * R, 2 * R), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
    disc.rotation.x = -Math.PI / 2; disc.position.y = 3 * WS; disc.renderOrder = 8; g.add(disc);
    const N = 90, seeds = [];
    let seed = n.id * 977 + 5; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
    for (let i = 0; i < N; i++) seeds.push({ a: rnd() * 6.283, r: Math.sqrt(rnd()), h: rnd(), v: 0.12 + rnd() * 0.25 });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    const motes = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xbaff4a, size: 3.5, sizeAttenuation: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    motes.frustumCulled = false; g.add(motes);
    scene.add(g);
    return { g, disc, motes, seeds, R };
  };
  const drop = (e) => { scene.remove(e.g); e.disc.geometry.dispose(); e.disc.material.dispose(); e.motes.geometry.dispose(); e.motes.material.dispose(); };
  return function update(list, tick, now) {
    const on = (list ?? []).filter((n) => (tick - n.tick) * DT < FALLOUT.secs), ids = new Set(on.map((n) => n.id));
    for (const [id, e] of live) if (!ids.has(id)) { drop(e); live.delete(id); }
    for (const n of on) {
      let e = live.get(n.id);
      if (!e) live.set(n.id, (e = build(n)));
      const age = (tick - n.tick) * DT, k = Math.min(smooth(age / 0.5), smooth((FALLOUT.secs - age) / 2));
      e.disc.material.opacity = k * (0.8 + 0.2 * Math.sin(now / 260));
      e.motes.material.opacity = k;
      const pos = e.motes.geometry.attributes.position;
      e.seeds.forEach((s, i) => { const h = (s.h + (now / 1000) * s.v) % 1; pos.setXYZ(i, Math.cos(s.a + h) * s.r * e.R * 0.95, h * 150 * WS, Math.sin(s.a + h) * s.r * e.R * 0.95); });
      pos.needsUpdate = true;
    }
  };
}
