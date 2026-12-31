// hq-fx/unit-life.js - point 13 "lively units" of the high-quality mode (docs/packages/aaa-grafik.md). Looks only, nothing the rules read.
//   1. Vehicles: a spring body. Braking and speeding up (e.acc), turns (e.yr * e.mv), the kick of a shot (u.rc) and the unevenness of the ground
//      (a hash of the unit id over the distance driven) drive three damped springs: pitch, roll and heave. The result is a small extra rotation
//      of the model group (about its own axes) and a lift; render3d.js sets the group level again every frame, so with the effect off the
//      extra is exactly 0 (dispose takes it back at once as well). Nothing in the rules, nothing random: ids and distances only.
//   2. Soldiers: the pose that poseSoldier writes is passed through a slew limit per joint: a joint moves at a normal speed untouched, a jump
//      (taking aim, a change of stance, a stumble) is spread over a few frames. No new gait. A puff of dust at each footfall: a few small
//      sand particles, at most MAXP alive, drifting with the wind of the world (WIND, read only).
//   3. Cloth on units: the scarves, tarpaulins and pennants of the models are baked into the merged meshes of hull and body (no group of their
//      own), so there is nothing to flutter without changing the models. Left out on purpose.
// The unit that the follow camera rides in is skipped altogether, so the camera sits still in it (and the camera is placed before this runs).
import { register } from './index.js';
import { WIND } from '../world-plants.js';
import { Q } from '../sim.js';
import { WS } from '../models3d.js';

const MODEL = Q * WS; // one model unit in world units (S of models3d.js)
const VEH = new Set(['bsv', 'nar', 'tgr', 'hmr', 'apc', 'vol', 'bab', 'btr', 'pkr', 'plz', 'kol', 'zar', 'shm', 'mas', 'lob', 'mini', 'tec', 'bik', 'bku', 'med', 'rad']); // the ground vehicles that poseUnit already leans and dips
const HEAVY = new Set(['vol', 'bab', 'btr', 'pkr', 'plz', 'kol', 'zar', 'shm', 'mas', 'lob']); // heavy ones settle slower and less
const KICK = { tec: 0.15, kol: 0.3, zar: 0.3, shm: 0.3, plz: 0.3, mini: 0.45, mas: 0.3, /* the tanks rock by tank-recoil.js already */ bab: 0.3, vol: 0.2, btr: 0.3, pkr: 0.4 };
const MAXP = 140, SLEW = 22, MAX_EMIT = 8;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const hs = (n) => { const x = Math.sin(n * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); };

register('unit-life', {
  cost: 0.15, skins: ['desert'],
  init(ctx) {
    const T = ctx.THREE;
    const per = new WeakMap(); // entity -> state
    const geo = new T.BufferGeometry(), pos = new Float32Array(MAXP * 3), age = new Float32Array(MAXP), siz = new Float32Array(MAXP);
    geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('aAge', new T.BufferAttribute(age, 1)); geo.setAttribute('aSize', new T.BufferAttribute(siz, 1));
    geo.setDrawRange(0, 0);
    const mat = new T.ShaderMaterial({
      uniforms: { uScale: { value: 1 }, uCol: { value: new T.Color(0.62, 0.47, 0.30) } }, transparent: true, depthWrite: false,
      vertexShader: 'attribute float aAge; attribute float aSize; uniform float uScale; varying float vAge; void main(){ vAge = aAge; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = max(1.0, aSize * (1.0 + 1.6 * aAge) * uScale / max(0.01, -mv.z)); }',
      fragmentShader: 'uniform vec3 uCol; varying float vAge; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = smoothstep(1.0, 0.15, d) * pow(max(0.0, 1.0 - vAge), 1.6) * smoothstep(0.0, 0.08, vAge) * 0.42; if (a < 0.003) discard; gl_FragColor = vec4(uCol, a); }',
    });
    const pts = new T.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 8; pts.name = 'unit-life dust'; ctx.dyn.add(pts);
    const P = []; // particles: { x, y, z, vx, vy, vz, age, life, size }
    const qL = new T.Quaternion(), eL = new T.Euler(), v3 = new T.Vector3(), nd = new T.Vector3();
    const applied = []; // [group, quaternion applied, dy]: taken back by dispose
    return { ctx, T, per, geo, pos, age, siz, mat, pts, P, qL, eL, v3, nd, applied, last: 0, lastCount: 0, bones: 0 };
  },
  update(s, frame) {
    const ctx = s.ctx, dt = clamp(frame.dt || 0, 0, 0.05), now = frame.now / 1000;
    const FL = ctx.following(), cam = ctx.camera, W = ctx.renderer.domElement.height;
    s.applied.length = 0; let emit = 0, bones = 0;
    s.mat.uniforms.uScale.value = (W * cam.projectionMatrix.elements[5]) / 2;
    cam.updateMatrixWorld();
    for (const [u, e] of ctx.units()) {
      if (!e || !e.group || u.hp <= 0 || u.yard || u.ghost || u.cons > 0 || (FL && FL.u === u)) continue;
      let st = s.per.get(e);
      if (VEH.has(u.t)) { // ---- the spring body of a vehicle ----
        if (!st) { st = { p: 0, pv: 0, r: 0, rv: 0, h: 0, hv: 0, rc: u.rc || 0 }; s.per.set(e, st); }
        const gp = e.group, heavy = HEAVY.has(u.t), g = heavy ? 0.6 : 1, mk = clamp((e.mv || 0) / 8, 0, 1), id = u.id || 0;
        const pt = clamp((e.acc || 0) * 0.0004, -0.035, 0.035) * g, rt = clamp((e.yr || 0) * (e.mv || 0) * 0.00035, -0.035, 0.035) * g;
        const kv = KICK[u.t] || 0, rc = u.rc || 0;
        if (kv && rc > st.rc + 0.25) { st.pv += 0.28 * kv * g; st.hv -= 0.7 * kv; } // a shot: the hull rocks back and settles
        st.rc = rc;
        const d = e.dist || 0, f1 = 0.17 + 0.07 * hs(id), f2 = 0.43 + 0.13 * hs(id + 1), ph1 = hs(id + 2) * 6.28, ph2 = hs(id + 3) * 6.28;
        const bump = 0.6 * Math.sin(d * f1 + ph1) + 0.4 * Math.sin(d * f2 + ph2); // the ground under it, a function of the distance driven
        const bump2 = Math.sin(d * f2 * 0.8 + ph1 * 1.7);
        const w = heavy ? 7.5 : 9, z = heavy ? 0.45 : 0.33, steps = Math.max(1, Math.ceil(dt / 0.01)), h = dt / steps;
        for (let i = 0; i < steps; i++) {
          st.pv += (w * w * (pt - st.p) - 2 * z * w * st.pv + w * w * 0.012 * mk * bump2 * g) * h; st.p += st.pv * h;
          st.rv += (w * w * (rt - st.r) - 2 * z * w * st.rv + w * w * 0.010 * mk * bump * g) * h; st.r += st.rv * h;
          st.hv += (110 * (0 - st.h) - 2 * 0.3 * 10.5 * st.hv + 36 * mk * bump * g) * h; st.h += st.hv * h;
        }
        st.p = clamp(st.p, -0.09, 0.09); st.r = clamp(st.r, -0.09, 0.09); st.h = clamp(st.h, -0.5, 0.5);
        s.eL.set(st.r, 0, st.p, 'XYZ'); s.qL.setFromEuler(s.eL); gp.quaternion.multiply(s.qL);
        const dy = st.h * MODEL * gp.scale.x; gp.position.y += dy; s.applied.push(gp, s.qL.clone(), dy);
        continue;
      }
      const d = e.dyn;
      if (u.t !== 'sol' || !d || !d.legs) continue;
      if (e.lod || !d.rig) { if (st) s.per.delete(e); continue; } // far: the baked body is not posed
      if (!st) { st = { prev: null, nodes: null, t: now, step: -1 }; s.per.set(e, st); }
      // ---- slew limit on every joint of the pose that poseSoldier has just written ----
      if (!st.nodes) { st.nodes = []; d.rig.traverse((o) => { if (o !== d.rig && !o.isMesh && !o.isLight) st.nodes.push(o); }); st.prev = st.nodes.map((o) => o.quaternion.clone()); st.t = now; }
      const fresh = now - st.t > 0.25; st.t = now;
      const thr = SLEW * dt;
      for (let i = 0; i < st.nodes.length; i++) {
        const q = st.nodes[i].quaternion, pv = st.prev[i];
        if (fresh || thr <= 0) { pv.copy(q); continue; }
        const dot = Math.min(1, Math.abs(pv.x * q.x + pv.y * q.y + pv.z * q.z + pv.w * q.w)), ang = 2 * Math.acos(dot);
        if (ang <= thr) pv.copy(q); else { pv.slerp(q, (thr + (ang - thr) * 0.35) / ang); q.copy(pv); }
      }
      bones += st.nodes.length;
      // ---- dust at each footfall: the step counter is the walking phase of the model (one step every pi) ----
      const stepN = Math.floor((d.ph || 0) / Math.PI);
      if (st.step === -1) st.step = stepN;
      else if (stepN !== st.step) {
        st.step = stepN;
        if ((e.mv || 0) > 24 && emit < MAX_EMIT && s.P.length < MAXP - 1) {
          const gw = e.group.position, sc = e.group.scale.x, H = 18 * d.S * sc, hid = (u.id || 0) * 131 + stepN;
          e.group.getWorldPosition(s.v3); s.v3.y += H * 0.04; s.v3.project(cam);
          if (Math.abs(s.v3.x) < 1.15 && Math.abs(s.v3.y) < 1.15 && s.v3.z < 1) {
            const fa = u.ang || 0, fx = Math.cos(fa), fz = Math.sin(fa), side = (stepN & 1 ? 1 : -1) * H * 0.07;
            for (let k = 0; k < 2; k++) {
              const r1 = hs(hid + k * 7.3), r2 = hs(hid + k * 3.1 + 0.5), run = clamp((e.mv || 0) / 160, 0.4, 1.4);
              s.P.push({ x: gw.x - fx * H * 0.06 - fz * side, y: gw.y + H * 0.02, z: gw.z - fz * H * 0.06 + fx * side, vx: -fx * H * 0.12 * run + (r1 - 0.5) * H * 0.18, vy: H * (0.1 + 0.12 * r2) * run, vz: -fz * H * 0.12 * run + (r2 - 0.5) * H * 0.18, age: 0, life: 0.55 + 0.4 * r1, size: H * (0.09 + 0.05 * r2) });
            }
            emit++;
          }
        }
      }
    }
    s.bones = bones;
    // ---- move and draw the particles ----
    const P = s.P, wd = WIND.dir.value, wg = WIND.gust.value;
    let n = 0;
    for (let i = 0; i < P.length; i++) {
      const p = P[i]; p.age += dt;
      if (p.age >= p.life) continue;
      const k = Math.exp(-dt * 2.2); p.vx *= k; p.vz *= k; p.vy = p.vy * Math.exp(-dt * 1.6) + 0.02 * dt;
      p.x += (p.vx + wd.x * wg * p.size * 1.1) * dt; p.y += p.vy * dt; p.z += (p.vz + wd.y * wg * p.size * 1.1) * dt;
      P[n++] = p;
    }
    P.length = n;
    for (let i = 0; i < n; i++) { const p = P[i]; s.pos[3 * i] = p.x; s.pos[3 * i + 1] = p.y; s.pos[3 * i + 2] = p.z; s.age[i] = p.age / p.life; s.siz[i] = p.size; }
    s.geo.setDrawRange(0, n); s.geo.attributes.position.needsUpdate = true; s.geo.attributes.aAge.needsUpdate = true; s.geo.attributes.aSize.needsUpdate = true;
    s.lastCount = n;
    window.__unitLife = { particles: n, bones, applied: s.applied.length / 3 };
  },
  dispose(s, ctx) {
    for (let i = s.applied.length - 3; i >= 0; i -= 3) { const gp = s.applied[i]; gp.quaternion.multiply(s.applied[i + 1].clone().invert()); gp.position.y -= s.applied[i + 2]; } // take the extra back: exactly the level that render3d.js set
    s.applied.length = 0;
    ctx.dyn.remove(s.pts); s.geo.dispose(); s.mat.dispose(); s.P.length = 0; delete window.__unitLife;
  },
});
