// rocket-fx.js - the rockets as they are seen: a rocket with a glowing tail on a high arc, a smoke trail behind it, a flash and smoke where it
// leaves, and at the end a fireball and a puff of dirty smoke. The rockets of the Babushka and the missile of the
// K2-Volga are the very ones that lie on the vehicle: copies of its model, starting at their place on it.
// Looks only: sim.js decides where each rocket lands and whom it hurts. Math.random is fine here. Everything is pooled.
// API: const fx = createRocketFx(scene, f2w, flash);  fx.launch(ev)  fx.hit(ev)  fx.update(now, slow)  fx.clear()
//   ev of 'rkt' = { x0, y0, x1, y1, z0, T };  ev of 'rkthit' = { x, y, r };  from = { model: the pose model of the firing vehicle, u } or nothing
import * as THREE from 'three';
import { WS } from './models3d.js';
import { PERF } from './perf.js';
import { salvoRocket, ballisticMissile } from './model-ordnance.js';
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
  const salvo = salvoRocket().scale(WS, WS, WS), scud = ballisticMissile().scale(WS, WS, WS);
  const paint = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x181816 });
  const rockets = Array.from({ length: ROCKETS }, () => { // drawn a little larger than on the rails, so that the salvo reads from far away
    const g = new THREE.Group(), fire = sprite(true); g.scale.setScalar(1.6); g.add(new THREE.Mesh(salvo, paint)); g.visible = false; scene.add(g);
    fire.material.color.set(0xffa040); fire.scale.setScalar(56 * WS);
    return { g, fire, on: false, t0: 0, T: 1, ev: null, next: 0 };
  });
  const missiles = Array.from({ length: 8 }, () => { // the ballistic missile of the K2-Volga, the same pieces, much larger
    const g = new THREE.Group(), fire = sprite(true); g.scale.set(5, 3.8, 3.8); g.add(new THREE.Mesh(scud, paint)); g.visible = false; scene.add(g);
    fire.material.color.set(0xffb050); fire.scale.setScalar(280 * WS);
    return { g, fire, on: false, t0: 0, T: 1, ev: null, next: 0 };
  });
  let mi = 0, mute = false; // real: mute = the old smoke of a hit is not drawn, real-fx.js draws the blast
  const puffs = Array.from({ length: PUFFS }, () => ({ s: sprite(false), on: false, t0: 0, L: 1, sz: 1, grow: 1, up: 0, x: 0, y: 0, z: 0 }));
  const hits = Array.from({ length: HITS }, () => {
    return { ball: sprite(true), on: false, t0: 0, r: 100, x: 0, y: 0 };
  });
  const puff = (x, y, z, sz, L, col, up = 30, grow = 2.2, top = false) => { // top: drawn over everything, also over the fog (the blast of the K2-Volga is seen where it lands)
    if (PERF.on) return;
    if (REAL && realFx.ready) { if (!mute) realFx.puff(f2w(x, y, z), sz * 0.8, { life: L * 1.5, a: 0.5, grow: grow * 0.7, vy: up / L * 0.6, c: [(col >> 16 & 255) / 255 * 0.9, (col >> 8 & 255) / 255 * 0.9, (col & 255) / 255 * 0.9] }); return; } // real
    const p = puffs[pi++ % PUFFS];
    Object.assign(p, { on: true, t0: clk, L, sz, grow, up, x, y, z }); p.s.material.color.set(col); p.s.material.depthTest = !top;
  };
  const _p = new THREE.Vector3(), _d = new THREE.Vector3(), _ax = new THREE.Vector3(1, 0, 0);
  const own = [], _m = new THREE.Matrix4(), _n = new THREE.Matrix4(), _s = new THREE.Vector3(), _q = new THREE.Quaternion();
  const drop = (r) => { scene.remove(r.g); scene.remove(r.fire); r.fire.material.dispose(); };
  /** The rocket of the vehicle itself, lifted off its place: { g, child, c0 (where it lies), q0, axis0 (its nose), tail, fire } or null. */
  function lift(ev, from) {
    const m = from?.model;
    if (!m) return null;
    const big = !!ev.big;
    if (ev.cruise && m.daria) return liftCruise(m.daria, from.u);
    if (big ? !m.missile : ev.pod || ev.cruise || !m.rocketSrc) return null;
    const node = big ? m.missile : m.rockets;
    scene.updateWorldMatrix(true, false); node.updateWorldMatrix(true, false);
    _m.copy(scene.matrixWorld).invert().multiply(node.matrixWorld);
    let child, at, axis, tail;
    if (big) {
      child = node.clone(true); child.position.set(0, 0, 0); child.quaternion.identity(); child.scale.set(1, 1, 1); child.visible = true;
      at = m.missileAt; axis = _ax; tail = m.missileTail;
    } else {
      const k = from.u?.sal ? node.instanceMatrix.count - from.u.sal.n : 0; // the one that has just left its rail (the last of a salvo is number 0)
      node.getMatrixAt(Math.max(0, Math.min(node.instanceMatrix.count - 1, k)), _n); _m.multiply(_n);
      child = new THREE.Mesh(m.rocketSrc.geometry, m.rocketSrc.material);
      at = new THREE.Vector3(); axis = m.rocketAxis; tail = m.rocketTail;
    }
    const g = new THREE.Group(), pos = new THREE.Vector3(), q0 = new THREE.Quaternion();
    _m.decompose(pos, q0, _s);
    child.position.copy(at).negate(); g.add(child); g.scale.copy(_s); g.quaternion.copy(q0);
    const c0 = at.clone().multiply(_s).applyQuaternion(q0).add(pos);
    g.position.copy(c0); scene.add(g);
    const fire = sprite(true); fire.material.color.set(big ? 0xffb050 : 0xffa040); fire.scale.setScalar((big ? 150 : 46) * WS);
    return { g, fire, c0, q0, axis0: axis.clone().applyQuaternion(q0).normalize(), tail: tail * _s.x, run: big ? 0 : (m.rocketRun || 0) * _s.x, big };
  }
  /** DARIA-2: the Tomahawk lies in the tube that fires now (u.ms = what is left after this shot) and slides out of its mouth. */
  function liftCruise(d, u) {
    const i = Math.max(0, Math.min(3, 3 - (u?.ms ?? 3))), t = d.tube(i);
    scene.updateWorldMatrix(true, false); d.inner.updateWorldMatrix(true, false);
    _m.copy(scene.matrixWorld).invert().multiply(d.inner.matrixWorld);
    const g = new THREE.Group(), pos = new THREE.Vector3(), q0 = new THREE.Quaternion();
    _m.decompose(pos, q0, _s);
    const [boost, glide] = d.missile(); glide.visible = false; g.add(boost, glide); g.scale.copy(_s); g.quaternion.copy(q0);
    const c0 = t.start.clone().applyMatrix4(_m);
    g.position.copy(c0); scene.add(g);
    const fire = sprite(true); fire.material.color.set(0xffb050); fire.scale.setScalar(70 * WS);
    return { g, fire, c0, q0, axis0: _ax.clone().applyQuaternion(q0).normalize(), tail: (t.mouth.x - t.start.x) * _s.x * 1.1, big: false, cruise: [boost, glide], mouth: t.mouth.clone().applyMatrix4(_m), rear: t.rear.clone().applyMatrix4(_m) };
  }
  /** Where a lifted rocket is after the share k of its flight (scene coordinates) into _p, which way it points into _d. */
  function fly(r, k) {
    const e = r.ev, c = r.c0, smooth = (x) => x * x * (3 - 2 * x);
    if (r.cruise) { // out of the tube along its axis, then over in an arc and down onto the target: a curve through four points
      const t = f2w(e.x1, e.y1, e.z1 ?? 6), flat = _s.set(t.x - c.x, 0, t.z - c.z), far = flat.length();
      flat.normalize();
      const u = 0.35 * k + 0.65 * k * k, v = 1 - u, l = Math.min(far * 0.45, 420 * WS); // slow out of the tube, then fast
      const p1x = c.x + r.axis0.x * l, p1y = c.y + r.axis0.y * l, p1z = c.z + r.axis0.z * l, back = Math.min(far * 0.3, 260 * WS);
      const p2x = t.x - flat.x * back, p2y = t.y + 260 * WS, p2z = t.z - flat.z * back;
      const b0 = v * v * v, b1 = 3 * v * v * u, b2 = 3 * v * u * u, b3 = u * u * u;
      _p.set(b0 * c.x + b1 * p1x + b2 * p2x + b3 * t.x, b0 * c.y + b1 * p1y + b2 * p2y + b3 * t.y, b0 * c.z + b1 * p1z + b2 * p2z + b3 * t.z);
      const d0 = 3 * v * v, d1 = 6 * v * u, d2 = 3 * u * u;
      _d.set(d0 * (p1x - c.x) + d1 * (p2x - p1x) + d2 * (t.x - p2x), d0 * (p1y - c.y) + d1 * (p2y - p1y) + d2 * (t.y - p2y), d0 * (p1z - c.z) + d1 * (p2z - p1z) + d2 * (t.z - p2z)).normalize();
      return;
    }
    if (r.big) { // straight up out of the vehicle, over in a high arc, straight down onto the target: a curve through four points
      const t = f2w(e.x1, e.y1, 6), far = Math.hypot(e.x1 - e.x0, e.y1 - e.y0), h0 = c.y + 1400 * WS, h1 = t.y + (1500 + far * 0.3) * WS;
      const u = 1.5 * k * k - 0.5 * k * k * k, v = 1 - u; // it starts from rest and gains speed
      const along = u * u * (3 - 2 * u);
      _p.set(c.x + (t.x - c.x) * along, v * v * v * c.y + 3 * v * v * u * h0 + 3 * v * u * u * h1 + u * u * u * t.y, c.z + (t.z - c.z) * along);
      _d.set((t.x - c.x) * 6 * u * v, 3 * v * v * (h0 - c.y) + 6 * v * u * (h1 - h0) + 3 * u * u * (t.y - h1), (t.z - c.z) * 6 * u * v).normalize();
      return;
    }
    if (r.run) { // the Babushka: first it slides up its own rail, faster and faster, then it flies on from the rail's end in one arc onto the target
      const RAIL = 0.16; // share of the flight on the rail
      if (k < RAIL) { const s = k / RAIL; _p.copy(c).addScaledVector(r.axis0, r.run * s * s); _d.copy(r.axis0); return; }
      const t = f2w(e.x1, e.y1, e.z1 ?? 6), ex = c.x + r.axis0.x * r.run, ey = c.y + r.axis0.y * r.run, ez = c.z + r.axis0.z * r.run;
      const flat = _s.set(t.x - ex, 0, t.z - ez), far = flat.length(); flat.normalize();
      const l = Math.max(r.run, Math.min(far * 0.38, 380 * WS)), back = Math.min(far * 0.4, 560 * WS), up = (340 + (far / WS) * 0.28) * WS;
      const w = (k - RAIL) / (1 - RAIL), lead = Math.min(1, Math.max(0.05, (2 * r.run * (1 - RAIL)) / (RAIL * 3 * l))), u = lead * w + (1 - lead) * w * w, v = 1 - u; // it leaves the rail at the speed it gained there
      const p1x = ex + r.axis0.x * l, p1y = ey + r.axis0.y * l, p1z = ez + r.axis0.z * l; // along the rail first: no kink at its end
      const p2x = t.x - flat.x * back, p2y = t.y + up, p2z = t.z - flat.z * back;
      const b0 = v * v * v, b1 = 3 * v * v * u, b2 = 3 * v * u * u, b3 = u * u * u;
      _p.set(b0 * ex + b1 * p1x + b2 * p2x + b3 * t.x, b0 * ey + b1 * p1y + b2 * p2y + b3 * t.y, b0 * ez + b1 * p1z + b2 * p2z + b3 * t.z);
      const d0 = 3 * v * v, d1 = 6 * v * u, d2 = 3 * u * u;
      _d.set(d0 * (p1x - ex) + d1 * (p2x - p1x) + d2 * (t.x - p2x), d0 * (p1y - ey) + d1 * (p2y - p1y) + d2 * (t.y - p2y), d0 * (p1z - ez) + d1 * (p2z - p1z) + d2 * (t.z - p2z)).normalize();
      return;
    }
    const [x, y, z] = at(e, k), [x2, y2, z2] = at(e, Math.min(1, k + 0.02)), [x0, y0, z0] = at(e, 0);
    _p.copy(f2w(x, y, z)); _d.copy(f2w(x2, y2, z2)).sub(_p).normalize();
    const off = Math.max(0, 1 - k / 0.35) ** 2; // it leaves its own rail and swings into the arc
    _p.addScaledVector(_s.copy(c).sub(f2w(x0, y0, z0)), off);
    _d.lerp(r.axis0, 1 - smooth(Math.min(1, k / 0.2))).normalize();
  }
  /** Field coordinates of a point of the scene (for the smoke). */
  const field = (p) => { const o = f2w(0, 0, 0), x = (p.x - o.x) / WS, y = (p.z - o.z) / WS; return [x, y, p.y / WS - f2w(x, y, 0).y / WS]; };
  /** where the rocket is after the share k of its flight: straight over the ground, on a parabola in height */
  const at = (e, k) => {
    const g = e.big ? k * k * (3 - 2 * k) : k; // the missile leaves almost straight up and comes down almost straight
    if (e.cruise) return [e.x0 + (e.x1 - e.x0) * k, e.y0 + (e.y1 - e.y0) * k, e.z0 * (1 - k) + (e.z1 ?? 6) * k + 150 * Math.min(1, k * 4, (1 - k) * 4)]; // a cruise missile: climbs, flies level, dives
    if (e.flat) return [e.x0 + (e.x1 - e.x0) * k, e.y0 + (e.y1 - e.y0) * k, e.z0 * (1 - k) + (e.z1 ?? 6) * k]; // the pods of the Vostok-7: a nearly straight shot to the target's height
    return [e.x0 + (e.x1 - e.x0) * g, e.y0 + (e.y1 - e.y0) * g, e.z0 * (1 - k) + 4 * k * (1 - k) * (e.big ? 1150 + Math.hypot(e.x1 - e.x0, e.y1 - e.y0) * 0.35 : 170 + Math.hypot(e.x1 - e.x0, e.y1 - e.y0) * 0.14)];
  };

  return {
    launch(ev, from) {
      const real = lift(ev, from);
      if (real) own.push(Object.assign(real, { t0: clk, T: ev.T, ev, next: 0 }));
      else { // only when there is no model to take it from (hidden in the fog, pods of the Vostok-7): a painted one. Never both.
        const r = ev.big ? missiles[mi++ % missiles.length] : rockets[ri++ % ROCKETS];
        Object.assign(r, { on: true, t0: clk, T: ev.T, ev, next: 0 });
      }
      if (real?.cruise) { // out of the canister: flame and smoke at its mouth, the back blast behind the frame
        const [mx, my, mz] = field(real.mouth), [bx, by, bz] = field(real.rear);
        for (let i = 0; i < 6; i++) puff(mx + (Math.random() - 0.5) * 14, my + (Math.random() - 0.5) * 14, mz + (Math.random() - 0.5) * 10, 16 + Math.random() * 16, 1 + Math.random(), 0xe6dccb, 18);
        for (let i = 0; i < 12; i++) puff(bx + (Math.random() - 0.5) * 40, by + (Math.random() - 0.5) * 40, Math.max(3, bz - 18 + Math.random() * 20), 26 + Math.random() * 30, 1.8 + Math.random() * 1.2, i % 4 ? 0xd8cdb4 : 0xffc27a, 14, 2.4);
        flash?.(mx, my, mz, '#ffb050', 2.5, 0.12);
        return;
      }
      if (real?.run) { // off its rail: the back blast behind the nozzle, not somewhere beside the truck
        const [bx, by, bz] = field(_p.copy(real.c0).addScaledVector(real.axis0, -real.tail));
        for (let i = 0; i < 6; i++) puff(bx + (Math.random() - 0.5) * 14, by + (Math.random() - 0.5) * 14, Math.max(3, bz - 6 + Math.random() * 10), 18 + Math.random() * 18, 1.3 + Math.random(), i % 3 ? 0xd8cdb4 : 0xffc27a, 14, 2.2);
        flash?.(bx, by, bz, '#ffb050', 9, 0.1);
        return;
      }
      for (let i = 0; i < 5; i++) puff(ev.x0 + (Math.random() - 0.5) * 26, ev.y0 + (Math.random() - 0.5) * 26, ev.z0 - 6 + Math.random() * 10, 22 + Math.random() * 20, 1.4 + Math.random(), 0xd8cdb4, 16);
      if (ev.big) for (let i = 0; i < 22; i++) puff(ev.x0 + (Math.random() - 0.5) * 150, ev.y0 + (Math.random() - 0.5) * 150, 4 + Math.random() * 30, 60 + Math.random() * 70, 2.8 + Math.random() * 1.6, i % 4 ? 0xd8cdb4 : 0xffc27a, 40, 2.2, true);
      flash?.(ev.x0, ev.y0, ev.z0, '#ffb050', ev.big ? 40 : 9, ev.big ? 0.45 : 0.1);
    },
    hit(ev) {
      const h = hits[hi++ % HITS];
      mute = REAL && realFx.ready; if (mute) { const w = f2w(ev.x, ev.y, 0); realFx.blast({ x: w.x, y: w.y + 12 * WS, z: w.z }, ev.big ? 90 : Math.max(24, (ev.r || 60) * 0.42)); } // real
      Object.assign(h, { on: true, t0: clk, r: ev.r, x: ev.x, y: ev.y, L: ev.big ? 1.5 : 0.55, big: !!ev.big }); h.ball.material.depthTest = !ev.big;
      if (ev.big) for (let i = 0; i < 26; i++) puff(ev.x + (Math.random() - 0.5) * ev.r * 1.2, ev.y + (Math.random() - 0.5) * ev.r * 1.2, 10 + Math.random() * 120, 80 + Math.random() * 90, 2.6 + Math.random() * 2, i % 3 ? 0x54483a : 0xb59a6a, 90);
      for (let i = 0; i < 6; i++) puff(ev.x + (Math.random() - 0.5) * ev.r, ev.y + (Math.random() - 0.5) * ev.r, 6 + Math.random() * 20, 36 + Math.random() * 34, 1.8 + Math.random() * 1.4, i % 2 ? 0x4a4038 : 0x9a8660, 40);
      if (ev.big) {
        for (let i = 0; i < 30; i++) puff(ev.x + (Math.random() - 0.5) * 130, ev.y + (Math.random() - 0.5) * 130, 20 + i * 14, 90 + i * 4 + Math.random() * 60, 3 + Math.random() * 2, i % 3 ? 0x3e352c : 0x8a5a2a, 130, 1.6, true); // the column
        for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.283, d = ev.r * (0.55 + Math.random() * 0.4); puff(ev.x + Math.cos(a) * d, ev.y + Math.sin(a) * d, 8, 70 + Math.random() * 60, 2.2 + Math.random(), 0xb59a6c, 30, 2.2, true); } // the dust thrown to the rim
        const second = hits[hi++ % HITS]; Object.assign(second, { on: true, t0: clk + 0.18, r: ev.r * 1.35, x: ev.x, y: ev.y, L: 1.4, big: true }); second.ball.material.depthTest = false;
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
      for (let i = own.length - 1; i >= 0; i--) {
        const r = own[i], k = (clk - r.t0) / r.T;
        if (k >= 1) { drop(r); own.splice(i, 1); continue; }
        fly(r, k);
        r.g.position.copy(_p); r.g.quaternion.setFromUnitVectors(r.axis0, _d).multiply(r.q0);
        r.fire.position.copy(_p).addScaledVector(_d, -r.tail - (r.big ? 26 : 8) * WS); r.fire.visible = true;
        if (r.cruise) { const out = k > 0.4; r.cruise[0].visible = !out; r.cruise[1].visible = out; } // the booster falls away, the wings open
        if (k >= r.next) { r.next = k + (r.big ? 0.012 : r.cruise ? 0.022 : 0.055); const [x, y, z] = field(r.fire.position); puff(x, y, z, r.big ? 46 + Math.random() * 30 : 17 + Math.random() * 9, r.big ? 3.2 : 1.4, 0xcfc8bc, 6, 3); }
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
        if (a < 0) { h.ball.visible = false; continue; }
        if (a >= 1) { h.on = h.ball.visible = false; continue; }
        h.ball.position.copy(f2w(h.x, h.y, 14 + (h.big ? 220 : 20) * a)); h.ball.scale.setScalar(h.r * (0.7 + 1.1 * a) * WS); h.ball.material.opacity = 1 - a * a;
        h.ball.material.color.setRGB(1, 0.85 - 0.6 * a, 0.5 - 0.45 * a);
        h.ball.visible = true; if (REAL && realFx.ready) h.ball.visible = false; // real
      }
    },
    clear() {
      for (const r of [...rockets, ...missiles]) r.on = r.g.visible = r.fire.visible = false;
      own.forEach(drop); own.length = 0;
      for (const p of puffs) p.on = p.s.visible = false;
      for (const h of hits) h.on = h.ball.visible = false;
    },
  };
}
