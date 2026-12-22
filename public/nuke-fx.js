// nuke-fx.js - the atom bomb as it is seen: it falls, a ball of fire climbs into a glowing mushroom cloud, the front of the blast runs over the
// table, and for 20 s the ground burns out (Bene 22.12.2026; materials in nuke-look.js). Looks only: sim.js decides when it goes off and whom it hurts.
import * as THREE from 'three';
import { DT, NUKE, nukeFront } from './sim.js';
import { DUO, sitePos, YARD_SCALE } from './rt.js';
import { drawMissile, SHAFT } from './base-silo.js';
import { parts } from './model-parts.js';
import { f2w, KIT, WS } from './models3d.js';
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

/** Seconds after the order when the missile leaves the silo (from then on the silo is shown empty, game.js); it is out of sight after UP seconds. Chosen by the AI. */
export const NUKE_LIFT = 0.5;
const UP = 3.2, PUFFS = 16, climb = (t) => 420 * t * t + 90 * t; // field units above the shaft, t seconds after lifting off
const PUFF = new THREE.IcosahedronGeometry(1, 1);
/** The missile that rises out of the silo of the side that gave the order (Bene 22.12.2026, V585): fire, a column of smoke. All a function of the time since the order. */
function launch(n, facs, kit) {
  const g = new THREE.Group(), body = new THREE.Group(), P = parts(kit), duo = n.own !== undefined, at = sitePos(n.own ?? n.team, 'silo', duo), dir = n.team ? -1 : 1, size = YARD_SCALE * (duo ? DUO.size : 1), k = size * kit / WS;
  drawMissile(P, 0, 0, 0, 116, facs?.[n.own ?? n.team] ?? 'aegis'); P.flush(body, () => new THREE.MeshLambertMaterial({ vertexColors: true })); body.scale.setScalar(size);
  const cone = (r, h, c, o) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r * k * WS, h * k * WS, 12, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending })); m.rotation.x = Math.PI; m.userData.h = h * k * WS; return m; };
  const fire = [cone(9, 74, '#ff8a2a', 0.85), cone(5, 44, '#fff0b0', 1)], smoke = PERF.on ? [] : Array.from({ length: PUFFS }, () => new THREE.Mesh(PUFF, new THREE.MeshLambertMaterial({ color: 0xcfc6b6, transparent: true, depthWrite: false })));
  g.position.copy(f2w(at.x + dir * SHAFT.x * k, at.y, 0)); g.add(body, ...fire, ...smoke);
  return { g, set(age) { // age: seconds since the order
    const t = age - NUKE_LIFT; g.visible = t > 0 && t < UP + 3; if (!g.visible) return;
    const z = (6 * k + climb(t)) * WS; body.visible = t < UP; body.position.y = z;
    fire.forEach((m, i) => { m.visible = t < UP; const s = 0.85 + 0.2 * Math.sin(t * 60 + i * 2) + 0.1 * Math.sin(t * 97); m.scale.set(1, s, 1); m.position.y = z - (m.userData.h * s) / 2; });
    smoke.forEach((m, i) => { const born = (i / PUFFS) * 1.5, a = t - born; m.visible = a > 0; if (!m.visible) return; const low = i < 6, w = i * 2.4; // the first ones roll out over the ground, the others stay on the path
      m.scale.setScalar((low ? 26 + a * 60 : 20 + a * 34) * WS); m.position.set(Math.cos(w) * (low ? 40 + 70 * a : 8 + 14 * a) * WS, (low ? 60 + 22 * a : climb(born) + 40) * WS, Math.sin(w) * (low ? 40 + 70 * a : 8 + 14 * a) * WS); m.material.opacity = 0.75 * smooth(a / 0.2) * (1 - smooth((a - 1) / 2.6)); });
  } };
}

/** Returns update(nukes, tick, facs): nukes = [{ id, x, y, tick }] of the match, or null. It gives back how much the fire outshines the daylight, 0..1 (render3d.js). */
export function createNukeFx(scene, warmUp) {
  const live = new Map(), R = NUKE.r * WS;
  function build(n, facs) {
    const g = new THREE.Group(), s = (n.id * 7.31) % 50; g.position.copy(f2w(n.x, n.y, 0));
    const rise = n.team === undefined ? null : launch(n, facs, KIT); if (rise) { scene.add(rise.g); warmUp?.(rise.g); }
    const e = { rise, g, bomb: buildBomb(), ground: scorch(R, s, NUKE.secs), cloud: mushroom(R, s), ring: ring(R, s), wave: wave(R, s), sparks: embers(R, s + 1, PERF.on ? 60 : 420, 420 * WS) };
    g.add(e.bomb, e.ground.mesh, e.cloud.mesh, e.ring.mesh, e.wave.mesh, e.sparks.mesh); scene.add(g); warmUp?.(g);
    return e;
  }
  const drop = (e) => { for (const g of [e.g, e.rise?.g]) if (g) { scene.remove(g); g.traverse((o) => { if (o.isMesh || o.isPoints) { if (o.geometry !== PUFF) o.geometry.dispose(); o.material.dispose(); } }); } };
  return function update(nukes, tick, facs) {
    const list = (nukes ?? []).filter((n) => (tick - n.tick) * DT < NUKE.delay + NUKE.secs), ids = new Set(list.map((n) => n.id));
    let glare = 0;
    for (const [id, e] of live) if (!ids.has(id)) { drop(e); live.delete(id); }
    for (const n of list) {
      let e = live.get(n.id);
      if (!e) live.set(n.id, (e = build(n, facs)));
      const age = (tick - n.tick) * DT - NUKE.delay; // seconds since the blast, negative while it falls
      e.rise?.set(age + NUKE.delay); e.bomb.visible = age < 0 && age > UP + NUKE_LIFT - NUKE.delay; // what went up in the yard comes down here
      if (e.bomb.visible) { const k = 1 + age / (NUKE.delay - UP - NUKE_LIFT); e.bomb.position.y = 2600 * (1 - k * k) * WS + 60 * WS; e.bomb.rotation.y = k * 3; e.bomb.scale.setScalar(1.6); }
      e.ground.set(age); e.cloud.set(age); e.ring.set(age); { const f = nukeFront(Math.max(0, age)), over = Math.max(0, f - NUKE.wave.r) / NUKE.wave.speed; e.wave.set(Math.min(f, NUKE.wave.r + over * 300) * WS, age < 0 ? 0 : smooth(age / 0.12) * (1 - smooth(over / 1.1))); } /* the wave of sim.js, to the tick; at its end it slows down and settles */ e.sparks.set(Math.max(0, age), Math.min(smooth(age / 0.8), smooth((NUKE.secs - age) / 3)));
      if (age < 0) continue;
      glare = Math.max(glare, smooth(age / 0.15) * (1 - smooth((age - 2.5) / 9)));
      if (REAL && !PERF.on && realFx.ready) {
        const p = { x: e.g.position.x, y: 0, z: e.g.position.z }, dt = e.last === undefined ? 0 : Math.max(0, Math.min(0.1, age - e.last)); e.last = age;
        realFx.nukeCloud(p, age, NUKE.r, dt, n.id);
      }
    }
    return glare;
  };
}
