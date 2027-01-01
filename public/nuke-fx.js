// nuke-fx.js - the atom bomb as it is seen: it falls, a ball of fire climbs into a glowing mushroom cloud, the front of the blast runs over the
// table, and for 20 s the ground burns out (Bene 22.12.2026; materials in nuke-look.js). Looks only: sim.js decides when it goes off and whom it hurts.
import * as THREE from 'three';
import { DT, NUKE, nukeFront } from './sim.js';
import { f2w, WS } from './models3d.js';
import { PERF } from './perf.js';
import { REAL } from './real.js';
import { realFx } from './real-fx.js'; // the wall of dust and the glow in the air
import { embers, mushroom, ring, scorch, wave } from './nuke-look.js';

const smooth = (v) => { const k = Math.max(0, Math.min(1, v)); return k * k * (3 - 2 * k); };

/** The falling bomb (also the picture on its card). */
export function buildBomb() {
  const bomb = new THREE.Group(), steel = new THREE.MeshLambertMaterial({ color: 0x30352c });
  const part = (geo, y) => { const m = new THREE.Mesh(geo, steel); m.position.y = y * WS; bomb.add(m); return m; };
  part(new THREE.CylinderGeometry(34 * WS, 34 * WS, 110 * WS, 14), 0); part(new THREE.SphereGeometry(34 * WS, 14, 10), -55); part(new THREE.ConeGeometry(30 * WS, 70 * WS, 12), 80);
  for (const a of [0, Math.PI / 2]) part(new THREE.BoxGeometry(96 * WS, 44 * WS, 5 * WS), 112).rotation.y = a;
  return bomb;
}

/** Returns update(nukes, tick, facs): nukes = [{ id, x, y, tick }] of the match, or null. It gives back the seconds since the latest blast, -1 without one (render3d.js lights the map by it, nuke-light.js). */
export function createNukeFx(scene, warmUp) {
  const live = new Map(), R = NUKE.r * WS;
  function build(n) {
    const g = new THREE.Group(), s = (n.id * 7.31) % 50; g.position.copy(f2w(n.x, n.y, 0));
    const e = { g, bomb: buildBomb(), ground: scorch(R, s, NUKE.secs), cloud: mushroom(R, s), ring: ring(R, s), wave: wave(R, s), sparks: embers(R, s + 1, PERF.on ? 60 : 420, 420 * WS) };
    g.add(e.bomb, e.ground.mesh, e.cloud.mesh, e.ring.mesh, e.wave.mesh, e.sparks.mesh); scene.add(g); warmUp?.(g);
    return e;
  }
  const drop = (e) => { scene.remove(e.g); e.g.traverse((o) => { if (o.isMesh || o.isPoints) { o.geometry.dispose(); o.material.dispose(); } }); };
  return function update(nukes, tick) {
    const list = (nukes ?? []).filter((n) => (tick - n.tick) * DT < NUKE.delay + NUKE.secs), ids = new Set(list.map((n) => n.id));
    let blast = -1;
    for (const [id, e] of live) if (!ids.has(id)) { drop(e); live.delete(id); }
    for (const n of list) {
      let e = live.get(n.id);
      if (!e) live.set(n.id, (e = build(n)));
      const age = (tick - n.tick) * DT - NUKE.delay; // seconds since the blast, negative while it falls
      e.bomb.visible = age < 0;
      if (e.bomb.visible) { const k = 1 + age / NUKE.delay; e.bomb.position.y = 2600 * (1 - k * k) * WS + 60 * WS; e.bomb.rotation.y = k * 3; e.bomb.scale.setScalar(1.6); }
      e.ground.set(age); e.cloud.set(age); e.ring.set(age); { const f = nukeFront(Math.max(0, age)), over = Math.max(0, f - NUKE.wave.r) / NUKE.wave.speed; e.wave.set(Math.min(f, NUKE.wave.r + over * 300) * WS, age < 0 ? 0 : smooth(age / 0.12) * (1 - smooth(over / 1.1))); } /* the wave of sim.js, to the tick; at its end it slows down and settles */ e.sparks.set(Math.max(0, age), Math.min(smooth(age / 0.8), smooth((NUKE.secs - age) / 3)));
      if (age < 0) continue;
      if (blast < 0 || age < blast) blast = age;
      if (REAL && !PERF.on && realFx.ready) {
        const p = { x: e.g.position.x, y: 0, z: e.g.position.z }, dt = e.last === undefined ? 0 : Math.max(0, Math.min(0.1, age - e.last)); e.last = age;
        realFx.nukeCloud(p, age, NUKE.r, dt, n.id);
      }
    }
    return blast;
  };
}
