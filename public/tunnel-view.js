// tunnel-view.js - the Rebels' tunnel as the player sees it (looks only; the rules are in sim.js / tunnel.js, docs/packages/tunnel.md).
// Own side only (game.js hands over nothing for the enemy and for spectators):
//  - the men who are underground (b.tun) are drawn as X-ray outlines: the ordinary soldier model, posed by poseSoldier, without depth test, edges plus a very faint fill,
//    a little under the ground and fading towards the feet. A walking man runs bent over (cw), a digger kneels and works the spade (dg) and throws earth up at the entrance.
//  - a thin glowing line on the ground from the entrance to the exit: under construction the dug part grows in solid amber, the rest is pale and dashed; finished = one continuous line.
//    Where the fog of war lies on it, the line fades with fogAt, like the other effects.
import * as THREE from 'three';
import { PERF } from './perf.js';
import { statsOf } from './sim.js';
import { current } from './colors.js';
import { f2w, buildUnit, poseUnit } from './models3d.js';

const SINK = 5, BIG = globalThis.__xbig ?? 2.6; // BIG: the outlines are drawn larger than the men on the surface so that they read at a glance // field units: the figures stand this far below the ground
const POOL_MAX = 12; // kept for later: building a soldier with its outlines costs a few milliseconds
const WHITE = new THREE.Color(1, 1, 1);
const smooth = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

/** A see-through material that ignores depth and fades towards the feet of its figure (uFoot: world height of the feet, uH: height of the man). */
function xray(Cls, props, foot, H, minA) {
  const m = new Cls({ transparent: true, depthTest: false, depthWrite: false, ...props });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uFoot = foot; sh.uniforms.uH = H; sh.uniforms.uMin = { value: minA };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vWY;').replace('#include <project_vertex>', '#include <project_vertex>\nvWY = (modelMatrix * vec4(transformed, 1.0)).y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vWY; uniform float uFoot; uniform float uH; uniform float uMin;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= mix(uMin, 1.0, clamp((vWY - uFoot) / uH, 0.0, 1.0));');
  };
  m.customProgramCacheKey = () => 'hf-tunnel-xray';
  return m;
}

const LINE_VS = 'attribute float aU; attribute float aSide; attribute float aVis; varying float vU; varying float vSide; varying float vVis; void main() { vU = aU; vSide = aSide; vVis = aVis; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const LINE_FS = `uniform float uDug; uniform float uT; uniform float uDone; uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uC3; varying float vU; varying float vSide; varying float vVis;
void main() {
  float edge = 1.0 - smoothstep(0.35, 1.0, abs(vSide));
  float dash = step(0.5, fract(vU / 40.0 - uT * 0.12));
  float dugM = 1.0 - smoothstep(uDug - 5.0, uDug + 5.0, vU);
  vec3 col; float a;
  if (uDone > 0.5) { col = uC3; a = 0.62 + 0.28 * sin(vU * 0.045 - uT * 3.0); }
  else { col = mix(uC2, uC1, dugM); a = mix(0.42 * dash, 0.95, dugM) + 0.9 * exp(-abs(vU - uDug) / 9.0) * step(0.5, uDug); }
  gl_FragColor = vec4(col * (0.8 + 0.5 * a), clamp(a, 0.0, 1.0) * edge * vVis);
}`;

export function createTunnelView({ dyn, USC }) {
  const figs = new Map(), pool = new Map(), lines = new Map();
  let poolN = 0, ownKey = '';
  const lineCol = new THREE.Color(), fillCol = new THREE.Color(), tmp = new THREE.Color();
  const group = new THREE.Group(); dyn.add(group);

  function recolor() {
    ownKey = current.own;
    lineCol.set(0xb8fbff).lerp(tmp.set(current.own), 0.15); fillCol.set(0x35d0ff).lerp(tmp, 0.25) // bright cyan, tinted by the team colour: reads well on sand;
    for (const f of figs.values()) tint(f);
    for (const q of pool.values()) for (const f of q) tint(f);
  }
  const tint = (f) => { f.fill.color.copy(fillCol); f.line.color.copy(lineCol); };

  function makeFig(w) {
    const e = buildUnit('sol', false, true, true, w); // ghost = true: the plain parts (no skinned body), posed by poseSoldier as always
    const foot = { value: 0 }, H = { value: 18 * e.dyn.S * USC * BIG };
    const fill = xray(THREE.MeshBasicMaterial, { color: fillCol, opacity: 0.3, side: THREE.DoubleSide }, foot, H, 0.3);
    const line = xray(THREE.LineBasicMaterial, { color: lineCol, opacity: 1 }, foot, H, 0.45);
    const edges = [];
    e.group.traverse((o) => { if (o.isMesh) { o.material = fill; o.castShadow = o.receiveShadow = false; o.renderOrder = 998; edges.push(o); } });
    const geos = [];
    if (!PERF.on) for (const o of edges) { const g = new THREE.EdgesGeometry(o.geometry, 50), ls = new THREE.LineSegments(g, line); ls.renderOrder = 999; ls.frustumCulled = false; o.add(ls); geos.push(g); }
    for (const o of edges) o.frustumCulled = false;
    const f = { e, w, fill, line, foot, H, geos, perf: PERF.on, lx: undefined, ly: undefined, mv: 0, gait: 0, ph: -1 };
    tint(f);
    return f;
  }
  function dispose(f) {
    f.e.group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); o.skeleton?.dispose(); });
    for (const g of f.geos) g.dispose();
    f.fill.dispose(); f.line.dispose();
  }
  function acquire(w) {
    const q = pool.get(w);
    let f = q && q.pop();
    if (f) poolN--; else f = makeFig(w);
    f.lx = undefined; f.mv = 0; f.gait = 0; f.ph = -1; f.e.cwk = 0;
    group.add(f.e.group);
    return f;
  }
  function release(f) {
    group.remove(f.e.group);
    if (poolN < POOL_MAX && f.perf === PERF.on) { (pool.get(f.w) || pool.set(f.w, []).get(f.w)).push(f); poolN++; } else dispose(f);
  }

  function line(l, fogAt, now, frameNo) {
    let q = lines.get(l.id);
    if (q && (q.key !== l.x + ',' + l.y + ',' + l.ex + ',' + l.ey)) { group.remove(q.mesh); q.mesh.geometry.dispose(); q.mesh.material.dispose(); q = null; lines.delete(l.id); }
    if (!q) {
      const len = Math.hypot(l.ex - l.x, l.ey - l.y) || 1, n = Math.max(2, Math.ceil(len / 28)), dx = (l.ex - l.x) / len, dy = (l.ey - l.y) / len, nx = -dy * 4.6, ny = dx * 4.6;
      const pos = new Float32Array((n + 1) * 6), aU = new Float32Array((n + 1) * 2), aS = new Float32Array((n + 1) * 2), aV = new Float32Array((n + 1) * 2).fill(1), idx = [], mid = [];
      for (let i = 0; i <= n; i++) {
        const x = l.x + (l.ex - l.x) * i / n, y = l.y + (l.ey - l.y) * i / n;
        for (const s of [-1, 1]) { const p = f2w(x + nx * s, y + ny * s, 2.2); pos.set([p.x, p.y, p.z], (i * 2 + (s > 0 ? 1 : 0)) * 3); aS[i * 2 + (s > 0 ? 1 : 0)] = s; aU[i * 2 + (s > 0 ? 1 : 0)] = len * i / n; }
        mid.push([x, y]);
        if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aU', new THREE.BufferAttribute(aU, 1)); g.setAttribute('aSide', new THREE.BufferAttribute(aS, 1)); g.setAttribute('aVis', new THREE.BufferAttribute(aV, 1)); g.setIndex(idx);
      const m = new THREE.ShaderMaterial({ vertexShader: LINE_VS, fragmentShader: LINE_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        uniforms: { uDug: { value: 0 }, uT: { value: 0 }, uDone: { value: 0 }, uC1: { value: new THREE.Color(1.0, 0.7, 0.2) }, uC2: { value: new THREE.Color(0.55, 0.62, 0.66) }, uC3: { value: new THREE.Color(0.45, 0.95, 1.0) } } });
      const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 5; group.add(mesh);
      q = { mesh, mid, key: l.x + ',' + l.y + ',' + l.ex + ',' + l.ey, len };
      lines.set(l.id, q);
    }
    const u = q.mesh.material.uniforms, done = l.dug >= l.len && !(l.cons > 0);
    u.uDug.value = done ? q.len : Math.min(q.len, l.dug || 0) * (q.len / (l.len || q.len)); u.uDone.value = done ? 1 : 0; u.uT.value = PERF.on ? 0 : now / 1000;
    if (fogAt && frameNo % 6 === 0) { // the fog lies on the line only as far as it lies on the ground
      const a = q.mesh.geometry.attributes.aVis;
      for (let i = 0; i < q.mid.length; i++) { const v = 1 - smooth(0.15, 0.75, fogAt(q.mid[i][0], q.mid[i][1])); a.array[i * 2] = a.array[i * 2 + 1] = v; }
      a.needsUpdate = true;
    }
    q.seen = true;
  }

  let frameNo = 0;
  /** tun: {lines: [{id, x, y, ex, ey, len, dug, cons}], under: [{u, mode: 'dig'|'go', x, y, ang}]} for the own side, or null. */
  function frame(tun, { PT, dt, now, speed = 1, fogAt }) {
    frameNo++;
    if (current.own !== ownKey) recolor();
    for (const q of lines.values()) q.seen = false;
    for (const l of tun ? tun.lines : []) line(l, fogAt, now, frameNo);
    for (const [id, q] of lines) if (!q.seen) { group.remove(q.mesh); q.mesh.geometry.dispose(); q.mesh.material.dispose(); lines.delete(id); }

    const seen = new Set();
    for (const it of tun ? tun.under : []) {
      const id = it.u.id;
      seen.add(id);
      let f = figs.get(id);
      if (f && (f.w !== (it.u.w || '') || f.perf !== PERF.on)) { figs.delete(id); release(f); f = null; }
      if (!f) { f = acquire(it.u.w || ''); figs.set(id, f); }
      const e = f.e, g = e.group, digging = it.mode === 'dig';
      g.position.copy(f2w(it.x, it.y, -SINK)); g.scale.setScalar(USC * BIG); g.rotation.set(0, -it.ang, 0);
      f.foot.value = g.position.y; g.visible = true;
      // how fast and how far he really advances (smoothed), exactly as render3d does for the men on the surface: this drives the legs
      if (f.lx === undefined) { f.lx = it.x; f.ly = it.y; f.mv = 0; }
      { const ddx = it.x - f.lx, ddy = it.y - f.ly; f.lx = it.x; f.ly = it.y; let v = f.mv;
        if (dt > 0 && Math.hypot(ddx, ddy) < 80) { const a = Math.min(1, dt * 5); f.vx = (f.vx || 0) + (ddx / dt - (f.vx || 0)) * a; f.vy = (f.vy || 0) + (ddy / dt - (f.vy || 0)) * a; }
        v = Math.hypot(f.vx || 0, f.vy || 0); f.mv = v < 4 || digging ? 0 : v; }
      f.gait += Math.min(f.mv, statsOf('sol', it.u.w).s * 1.2 * speed) * dt;
      if (e.s1 === undefined) { const h1 = Math.sin(it.u.id * 12.9898) * 43758.5453, h2 = Math.sin(it.u.id * 78.233 + 1.7) * 12345.678; e.s1 = h1 - Math.floor(h1); e.s2 = h2 - Math.floor(h2); e.gv = it.u.id % 5; }
      e.mv = f.mv; e.dist = f.gait; e.gait = f.gait; e.vr = -1; // vr -1: no idle fidgeting, a steady crouching run
      e.cw = digging ? 1.25 : 1; // bent over; the digger kneels deeper
      const ph = digging ? ((now / 1000) / 1.15 + e.s1) % 1 : -1;
      e.dg = ph;
      poseUnit(e, { t: 'sol', rc: 0 }, now);
      if (digging && !PERF.on && PT) { // earth: a puff when the blade goes in, clods at the entrance when he throws
        const pv = f.ph; f.ph = ph;
        const cross = (a) => pv >= 0 && ((pv < a && ph >= a) || (pv > ph && (pv < a || ph >= a)));
        if (PT.length < 480) {
          if (cross(0.25)) for (let i = 0; i < 3; i++) PT.push({ x: it.x + Math.cos(it.ang) * 12 + (Math.random() - 0.5) * 10, y: it.y + Math.sin(it.ang) * 12 + (Math.random() - 0.5) * 10, vx: (Math.random() - 0.5) * 16, vy: (Math.random() - 0.5) * 16, h: 3, vh: 12 + Math.random() * 10, l: 0.8, m: 0.8, s: 11, c: '170,146,104' });
          if (cross(0.72)) for (let i = 0; i < 5; i++) PT.push({ x: it.x + Math.cos(it.ang) * 8, y: it.y + Math.sin(it.ang) * 8 + 6, vx: (Math.random() - 0.3) * 36, vy: 22 + Math.random() * 34, h: 6, vh: 40 + Math.random() * 50, l: 0.9, m: 0.9, s: 6, c: '122,96,62' });
        }
      } else f.ph = -1;
    }
    for (const [id, f] of figs) if (!seen.has(id)) { figs.delete(id); release(f); }
  }
  return { frame, count: () => figs.size };
}
