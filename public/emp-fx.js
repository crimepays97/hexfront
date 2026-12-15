// emp-fx.js - the EMP in the 3D scene (game.js draws the interference on the screen, this is what happens on the ground).
// Looks only; everything is a pure function of the strike and the time since the order, so both browsers show the same.
//   before the hit (EMP.delay): a marker ring that closes in on the target and a beam coming down
//   the hit: a flash dome that expands and fades, a shock ring running out over the ground
//   while it works (EMP.secs): the rim of the zone glows faintly and arcs crawl over the ground, jumping every 0.1 s
// createEmpFx(group) -> update(emps, tick): emps = b.emps [{ id, x, y, tick }], tick = b.tick; null clears everything.
import * as THREE from 'three';
import { DT, EMP } from './sim.js';
import { f2w, WS } from './models3d.js';

const ARCS = 16, SEG = 7, COL = 0x8fd8ff;
const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }; // fixed pseudo-random number of an index
const add = (o) => { o.blending = THREE.AdditiveBlending; o.transparent = true; o.depthWrite = false; o.fog = false; return o; };

function ringGeo(inner, n = 48) { // a flat ring in the ground plane, outer radius 1
  const g = new THREE.RingGeometry(inner, 1, n, 1); g.rotateX(-Math.PI / 2); return g;
}

export function createEmpFx(group) {
  const live = new Map(); // strike id -> its objects
  const gDisc = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), gRing = ringGeo(0.93), gThin = ringGeo(0.985), gDome = new THREE.IcosahedronGeometry(1, 2), gBeam = new THREE.CylinderGeometry(0.35, 1, 1, 6, 1, true);
  gBeam.translate(0, 0.5, 0);
  const make = (s) => {
    const g = new THREE.Group();
    g.position.copy(f2w(s.x, s.y, 3));
    const mk = (geo, m) => { const o = new THREE.Mesh(geo, add(m)); o.frustumCulled = false; g.add(o); return o; };
    const e = {
      g,
      mark: mk(gThin, new THREE.MeshBasicMaterial({ color: COL, side: THREE.DoubleSide })),
      beam: mk(gBeam, new THREE.MeshBasicMaterial({ color: COL, side: THREE.DoubleSide })),
      dome: mk(gDome, new THREE.MeshBasicMaterial({ color: COL, wireframe: true })),
      glow: mk(gDome, new THREE.MeshBasicMaterial({ color: COL, side: THREE.DoubleSide })), // the body of the flash inside the wire dome
      floor: mk(gDisc, new THREE.MeshBasicMaterial({ color: COL, side: THREE.DoubleSide })), // a faint sheet over the zone while it works
      shock: mk(gRing, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })),
      rim: mk(gThin, new THREE.MeshBasicMaterial({ color: COL, side: THREE.DoubleSide })),
      arcs: new THREE.LineSegments(new THREE.BufferGeometry(), add(new THREE.LineBasicMaterial({ color: 0xcfeeff }))),
    };
    e.arcs.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ARCS * SEG * 6), 3));
    e.arcs.frustumCulled = false; g.add(e.arcs);
    group.add(g);
    return e;
  };
  const drop = (e) => { group.remove(e.g); for (const k of ['mark', 'beam', 'dome', 'glow', 'floor', 'shock', 'rim']) e[k].material.dispose(); e.arcs.geometry.dispose(); e.arcs.material.dispose(); };
  return function update(emps, tick) {
    const list = emps ?? [], ids = new Set(list.map((s) => s.id));
    for (const [id, e] of live) if (!ids.has(id)) { drop(e); live.delete(id); }
    const R = EMP.r * WS;
    for (const s of list) {
      const t = (tick - s.tick) * DT, age = t - EMP.delay; // age: seconds since the hit
      if (age >= EMP.secs) { const e = live.get(s.id); if (e) { drop(e); live.delete(s.id); } continue; }
      let e = live.get(s.id);
      if (!e) live.set(s.id, (e = make(s)));
      const coming = age < 0, q = coming ? t / EMP.delay : 0;
      // before the hit: the ring closes from twice the radius to the radius, the beam grows down from the sky
      e.mark.visible = e.beam.visible = coming;
      if (coming) {
        e.mark.scale.setScalar(R * (2 - q)); e.mark.material.opacity = 0.25 + 0.5 * q;
        const w = (4 + 10 * q) * WS; e.beam.scale.set(w, 900 * WS, w); e.beam.material.opacity = 0.1 + 0.5 * q * q;
      }
      // the hit: dome and shock ring within the first second
      const b1 = Math.min(1, Math.max(0, age / 0.55)), b2 = Math.min(1, Math.max(0, age / 0.9));
      e.dome.visible = !coming && b1 < 1;
      if (e.dome.visible) { const k = 1 - (1 - b1) ** 3; e.dome.scale.set(R * k, R * 0.55 * k, R * k); e.dome.material.opacity = 0.8 * (1 - b1); e.dome.rotation.y = age * 2; }
      e.glow.visible = e.dome.visible;
      if (e.glow.visible) { e.glow.scale.copy(e.dome.scale).multiplyScalar(0.98); e.glow.material.opacity = 0.42 * (1 - b1) ** 2; }
      e.shock.visible = !coming && b2 < 1;
      if (e.shock.visible) { e.shock.scale.setScalar(R * 1.6 * (1 - (1 - b2) ** 2)); e.shock.material.opacity = 0.9 * (1 - b2); }
      // while it works: a faint rim that breathes slowly (1/3 Hz, nothing flickers fast over a large area) and arcs on the ground
      const on = !coming, fade = on ? Math.min(1, age * 3, (EMP.secs - age) * 1.2) : 0;
      e.rim.visible = e.arcs.visible = e.floor.visible = on;
      if (on) { e.floor.scale.setScalar(R); e.floor.material.opacity = fade * (0.06 + 0.02 * Math.sin(age * 2.1)); }
      if (on) {
        e.rim.scale.setScalar(R); e.rim.material.opacity = fade * (0.32 + 0.1 * Math.sin(age * 2.1));
        const step = Math.floor(age / 0.1), p = e.arcs.geometry.attributes.position;
        let n = 0;
        for (let i = 0; i < ARCS; i++) {
          const seed = s.id * 31 + i * 17 + Math.floor((step + i * 3) / (2 + (i % 3))) * 101; // each arc holds for 0.2 to 0.4 s, then jumps
          const a0 = rnd(seed) * 6.2832, r0 = Math.sqrt(rnd(seed + 1)) * 0.92 * R, len = (0.2 + 0.3 * rnd(seed + 2)) * R, dir = rnd(seed + 3) * 6.2832;
          let x = Math.cos(a0) * r0, z = Math.sin(a0) * r0, y = 0;
          for (let j = 0; j < SEG; j++) {
            const jit = (rnd(seed + 10 + j + step * 7) - 0.5) * 1.5, nx = x + Math.cos(dir + jit) * (len / SEG), nz = z + Math.sin(dir + jit) * (len / SEG);
            const ny = (j === SEG - 1 ? 0 : rnd(seed + 40 + j + step * 3) * 14) * WS; // the arc lifts off the ground and comes back down
            p.setXYZ(n++, x, y, z); p.setXYZ(n++, nx, ny, nz);
            x = nx; z = nz; y = ny;
          }
        }
        p.needsUpdate = true;
        e.arcs.material.opacity = fade * 0.85;
      }
    }
  };
}
