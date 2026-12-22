// fallout-fx.js - the ground a nuclear warhead of the K2-Volga has contaminated (b.fallout, sim.js falloutStep): it burns out like the ground
// under the atom bomb (nuke-look.js), only for the radius of the missile and for FALLOUT.secs. Only a picture.
import * as THREE from 'three';
import { DT, FALLOUT } from './sim.js';
import { f2w, WS } from './models3d.js';
import { PERF } from './perf.js';
import { embers, scorch } from './nuke-look.js';

const smooth = (v) => { const k = Math.max(0, Math.min(1, v)); return k * k * (3 - 2 * k); };
export function createFalloutFx(scene) {
  const live = new Map();
  const build = (n) => {
    const R = n.r * WS, g = new THREE.Group(), s = (n.id * 5.17) % 50; g.position.copy(f2w(n.x, n.y, 0));
    const e = { g, ground: scorch(R, s, FALLOUT.secs, 0.9), sparks: embers(R, s + 1, PERF.on ? 40 : 180, 260 * WS) };
    g.add(e.ground.mesh, e.sparks.mesh); scene.add(g); return e;
  };
  const drop = (e) => { scene.remove(e.g); for (const o of e.g.children) { o.geometry.dispose(); o.material.dispose(); } };
  return function update(list, tick) {
    const on = (list ?? []).filter((n) => (tick - n.tick) * DT < FALLOUT.secs), ids = new Set(on.map((n) => n.id));
    for (const [id, e] of live) if (!ids.has(id)) { drop(e); live.delete(id); }
    for (const n of on) {
      let e = live.get(n.id);
      if (!e) live.set(n.id, (e = build(n)));
      const age = (tick - n.tick) * DT; e.ground.set(age); e.sparks.set(age, Math.min(smooth(age / 0.5), smooth((FALLOUT.secs - age) / 2)));
    }
  };
}
