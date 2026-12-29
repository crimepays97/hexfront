// tyre-tracks.js - what a technical leaves behind: two tyre tracks in the ground that fade after a few seconds, and dust off its wheels.
import { PERF } from './perf.js';
import * as THREE from 'three';
import { f2w, WS } from './models3d.js';

const MAX = 1600, LIFE = 6000, STEP = 12;
const BACK = 40, SIDE = 31, WIDTH = 11; // where the rear wheels run, in field units

export function tyreTracks(parent) {
  const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0x3a2b18, transparent: true, opacity: 0.34, depthWrite: false }), MAX);
  mesh.count = 0; mesh.frustumCulled = false; mesh.renderOrder = 1;
  mesh.userData.scenic = true; parent.add(mesh);
  const marks = [], o = new THREE.Object3D();
  return {
    clear() { marks.length = 0; },
    /** e = the drawn unit (keeps where its wheels were), u = the game unit, PT = the particle list of the field. */
    drive(e, u, t, PT) {
      if (PERF.on) { e.tyres = null; return; }
      const h = (u.ang || 0) + (u.yaw || 0), cx = Math.cos(h), cy = Math.sin(h);
      const now = [-1, 1].map((s) => [u.x - cx * BACK - cy * s * SIDE, u.y - cy * BACK + cx * s * SIDE]);
      const old = e.tyres;
      if (!old) { e.tyres = now; return; }
      const far = Math.max(...now.map((p, i) => Math.hypot(p[0] - old[i][0], p[1] - old[i][1])));
      if (far < STEP) return;
      e.tyres = now;
      if (far > 200) return; // it jumped (new match, replay seek)
      now.forEach((p, i) => {
        const q = old[i];
        marks.push({ x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2, a: Math.atan2(p[1] - q[1], p[0] - q[0]), l: Math.hypot(p[0] - q[0], p[1] - q[1]) + 2, t });
        const skid = !!u.sk && u.v > 0; // braking: a big cloud
        for (let k = 0; k < (skid ? 3 : 1); k++) {
          if (!skid && Math.random() > 0.55) continue;
          const l = 0.9 + Math.random() * (skid ? 1.2 : 0.7);
          PT.push({ x: p[0] + (Math.random() - 0.5) * 14, y: p[1] + (Math.random() - 0.5) * 14, vx: -cx * (15 + Math.random() * 30) + (Math.random() - 0.5) * 30, vy: -cy * (15 + Math.random() * 30) + (Math.random() - 0.5) * 30, h: 3, vh: 15 + Math.random() * 40, l, m: l, s: (skid ? 30 : 18) + Math.random() * 14, k: 0, c: Math.random() < 0.5 ? '236,218,180' : '250,238,208' });
          PT.push({ x: p[0] - cx * 18, y: p[1] - cy * 18, vx: -cx * 20, vy: -cy * 20, h: 6, vh: 18, l: l * 1.2, m: l * 1.2, s: (skid ? 26 : 16), k: 0, c: '222,202,162' });
        }
      });
      while (marks.length > MAX) marks.shift();
    },
    draw(t) {
      if (PERF.on) marks.length = 0;
      while (marks.length && t - marks[0].t > LIFE) marks.shift();
      marks.forEach((m, i) => {
        const k = Math.min(1, (LIFE - (t - m.t)) / 2000); // the last two seconds the track narrows away
        o.position.copy(f2w(m.x, m.y, 0.8)); o.rotation.set(0, -m.a, 0); o.scale.set(m.l * WS, 1, WIDTH * k * WS);
        o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
      });
      mesh.count = marks.length;
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
