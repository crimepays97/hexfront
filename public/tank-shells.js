// tank-shells.js - the empty cases the tanks throw out after a shot (when and how fast: tank-recoil.js). Looks only.
import * as THREE from 'three';
import { RECOIL } from './tank-recoil.js';

const MAX = 48, LIFE = 6, G = 120; // cases lying about at most, seconds, model units per s²
/** The empty cases: one instanced mesh, thrown out of the back of the turret, tumbling, bouncing, then lying for a while. */
export function createTankShells({ dyn, S, scale }) {
  const U = S * scale; // one model unit as the units are drawn
  const geo = new THREE.LatheGeometry([[0, -0.5], [1.12, -0.5], [1.12, -0.46], [1, -0.45], [1, 0.3], [0.8, 0.38], [0.8, 0.5], [0.66, 0.5], [0.66, 0.1], [0, 0.1]].map(([r, y]) => new THREE.Vector2(r, y)), 10);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: '#b98c3e', emissive: '#2c1d08', side: THREE.DoubleSide }), MAX);
  mesh.count = 0; mesh.visible = false; mesh.castShadow = true; mesh.frustumCulled = false; mesh.name = 'tank-shells';
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  dyn.add(mesh);
  const list = [], p = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), sc = new THREE.Vector3(), mx = new THREE.Matrix4();
  return {
    mesh, get n() { return list.length; },
    /** Unit u with model e throws out its case. d.ej = [x, height] at the back of the turret (d.ejHull: of the hull, for a casemate). */
    eject(e, u) {
      const R = RECOIL[u.t], d = e.dyn;
      if (!R || !d.ej) return;
      const par = d.ejHull ? e.group : d.tg;
      par.updateWorldMatrix(true, false);
      dyn.worldToLocal(par.localToWorld(p.set(d.ej[0], d.ej[1], 0)));
      dyn.worldToLocal(par.localToWorld(b.set(d.ej[0] - S, d.ej[1], 0))).sub(p); b.y = 0; b.normalize(); // straight back
      if (list.length >= MAX) list.shift();
      const r = Math.random, side = (r() - 0.5) * 9, v = R.out[0] * (0.9 + 0.25 * r());
      list.push({ x: p.x, y: p.y, z: p.z, vx: (b.x * v - b.z * side) * U, vy: R.out[1] * (0.9 + 0.25 * r()) * U, vz: (b.z * v + b.x * side) * U,
        yaw: Math.atan2(-b.z, b.x), tip: Math.PI / 2, vt: -(5 + 4 * r()), vyaw: (r() - 0.5) * 3, len: R.shell[0] * U, rad: R.shell[1] * U, t: 0, rest: false });
    },
    step(dt) {
      for (let i = list.length - 1; i >= 0; i--) {
        const o = list[i]; o.t += dt;
        if (o.t > LIFE) { list.splice(i, 1); continue; }
        if (o.rest) continue;
        o.vy -= G * U * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.tip += o.vt * dt; o.yaw += o.vyaw * dt;
        const low = Math.abs(Math.cos(o.tip)) * o.len / 2 + o.rad; // tip = PI/2: lies flat
        if (o.y < low) {
          o.y = low;
          if (o.vy < 0) {
            if (o.vy > -14 * U) { // too slow to bounce: it falls flat
              o.vy = 0; o.vx *= 0.8; o.vz *= 0.8; o.vyaw *= 0.8;
              const flat = Math.round((o.tip - Math.PI / 2) / Math.PI) * Math.PI + Math.PI / 2;
              o.tip += (flat - o.tip) * Math.min(1, dt * 14); o.vt = 0;
              if (Math.abs(flat - o.tip) < 0.02 && Math.hypot(o.vx, o.vz) < 0.5 * U) { o.tip = flat; o.y = o.rad; o.rest = true; }
            } else { o.vy *= -0.38; o.vx *= 0.6; o.vz *= 0.6; o.vt *= -0.55; o.vyaw += (Math.random() - 0.5) * 5; }
          }
        }
      }
      list.forEach((o, i) => {
        const sink = Math.max(0, (o.t - LIFE + 0.7) / 0.7) * o.rad * 2.4; // at the end it sinks into the sand
        q.setFromEuler(e3.set(0, o.yaw, -o.tip, 'YXZ'));
        mesh.setMatrixAt(i, mx.compose(p.set(o.x, o.y - sink, o.z), q, sc.set(o.rad, o.len, o.rad)));
      });
      mesh.count = list.length; mesh.visible = list.length > 0; if (list.length) mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
