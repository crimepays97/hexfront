// flame-kit.js - ONE flame look for the whole game (docs/packages/aaa-grafik/feuer.md).
// Every fire (burning wreck, burning vehicle, Molotov, flame jet, ground fire, fireball, camp fire, oven) is made of many soft, overlapping,
// rising and flickering particles that run from a bright yellow core over orange and dark red into smoke. One instanced quad mesh = ONE draw call
// for all fire of the picture; the particles live in a fixed pool (typed arrays, nothing is allocated per frame).
// Looks only: nothing in here is read by the simulation; Math.random is only used for the picture.
//
//   attachFlames(parent, { hq })                  builds the mesh into `parent` (the `dyn` group of render3d.js); detachFlames() frees it again
//   flamesBegin(dt, t, camPos)                    once per frame: moves the pool, collects the anchors, starts the instance list
//   flamesEnd()                                   once per frame, after every flamePuff: hands the list to the GPU
//   flameFire(x, y, z, size, power, dt, o)        a fire at (x, y, z) in world units for this frame: `size` = radius of the foot, `power` 0..1.5 (rate)
//   flamePuff(x, y, z, size, age, seed, kind, a)  ONE particle for this frame only (the caller moves it): age 0 (hot) .. 1 (out), kind 0 tongue, 1 ball
//   flameFireW(x, y, z, size, power, dt)          the same for a point in world coordinates
//   flameAnchor(obj3d, size, power, rate)         a fire that stands at an Object3D (it is removed by itself when the object leaves the scene)
//   flamesSetHq(on)                               the high-quality mode may carry more particles
// All functions do nothing while nothing is attached (the performance mode never attaches anything: PERF.on is checked by the callers too).
import * as THREE from 'three';

const POOL = 1800, INST = 2800; // pool of moving particles, instances per frame (pool + single puffs)
let S = null;

const VERT = [
  'attribute vec4 iA; attribute vec4 iB;', // iA: centre and size (world units); iB: age 0..1, seed, kind (0 tongue, 1 ball), alpha
  'varying vec2 vUv; varying vec4 vB; varying float vH;',
  'void main(){',
  '  vec4 mv = modelViewMatrix * vec4(iA.xyz, 1.0); vec2 q = position.xy; float sc = length(modelMatrix[0].xyz);', // positions and sizes are in the units of the parent group (field scale)
  '  vec2 e = iB.z < 0.5 ? vec2(0.74, 1.25) : vec2(1.0, 1.0);', // a tongue is taller than wide
  '  mv.xy += q * e * iA.w * sc;',
  // height of this corner above the ground in units of the particle size (a camera facing quad, so the corner offset is rotated back into the world); a big ball that stands near the ground fades out towards it instead of being cut along a straight line
  '  vH = ((modelMatrix * vec4(iA.xyz, 1.0)).y - modelMatrix[3].y + (transpose(mat3(viewMatrix)) * vec3(q * e * iA.w * sc, 0.0)).y) / max(iA.w * sc, 1e-5);',
  '  mv.z += iA.w * sc * 0.9; vUv = q; vB = iB; gl_Position = projectionMatrix * mv;',
  '}'].join('\n');

const FRAG = [
  'uniform float uT; varying vec2 vUv; varying vec4 vB; varying float vH;',
  'float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
  'float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }',
  // heat 1 = white yellow, .75 yellow, .5 orange, .3 dark red, .12 almost black, 0 smoke grey
  'vec3 ramp(float h){',
  '  vec3 c = mix(vec3(0.09, 0.08, 0.075), vec3(0.2, 0.03, 0.01), smoothstep(0.0, 0.14, h));',
  '  c = mix(c, vec3(0.78, 0.1, 0.015), smoothstep(0.14, 0.32, h));',
  '  c = mix(c, vec3(1.0, 0.42, 0.04), smoothstep(0.32, 0.55, h));',
  '  c = mix(c, vec3(1.0, 0.8, 0.22), smoothstep(0.55, 0.8, h));',
  '  return mix(c, vec3(1.0, 0.96, 0.72), smoothstep(0.8, 1.0, h));',
  '}',
  'void main(){',
  '  float age = vB.x, seed = vB.y, A = vB.w; vec2 p = vUv; float body, core;',
  '  if (vB.z < 0.5) {', // ---- tongue: a teardrop that leans and licks, torn at its rim by moving noise
  '    float t = p.y * 0.5 + 0.5;',
  '    float lean = (vn(vec2(t * 2.4 - uT * 3.1, seed * 13.0)) - 0.5) * 0.8 * t;',
  '    float hw = 0.9 * pow(max(sin(3.14159 * pow(t, 0.6)), 0.0), 0.65);',
  '    float d = abs(p.x - lean) / max(hw, 0.03);',
  '    d += (vn(p * vec2(3.0, 2.4) + vec2(seed * 9.0, -uT * 3.6)) - 0.5) * (0.35 + 0.5 * t);',
  '    body = 1.0 - smoothstep(0.5, 1.0, d); body *= smoothstep(0.0, 0.1, t) * (1.0 - smoothstep(0.82, 1.0, t));',
  '    core = (1.0 - clamp(d, 0.0, 1.0)) * (1.15 - 0.5 * t);',
  '  } else {', // ---- ball: a torn round cloud of fire (fireballs, burst of a jet)
  '    float rr = length(p) * (0.7 + 0.6 * vn(p * 2.0 + vec2(seed * 17.0, -uT * 1.6)));',
  '    body = 1.0 - smoothstep(0.3, 1.0, rr); core = 1.0 - clamp(rr, 0.0, 1.0);',
  '  }',
  '  body *= 1.0 - smoothstep(0.7, 1.0, max(abs(p.x), abs(p.y)));', // the soft fire must never reach the straight edge of its quad (no square block)
  '  if (body <= 0.003) discard;',
  '  float heat = pow(1.0 - age, 0.85) * (0.5 + 0.62 * core);',
  '  float fade = smoothstep(0.0, 0.1, age) * (1.0 - smoothstep(0.72, 1.0, age));',
  '  fade *= smoothstep(0.1, 0.42, heat);', // the cooled tail of a flame (dark red, black soot) is gone: the smoke above a fire comes only from the lit puffs of real-fx.js (no second, older smoke layer on top of it)
  '  float ground = vB.z < 0.5 ? 1.0 : smoothstep(0.0, 0.45, vH);',
  '  float a = clamp(A * body * fade * ground, 0.0, 1.0);',
  '  vec3 col = ramp(heat) * (0.95 + 1.5 * smoothstep(0.45, 1.0, heat));', // the hot part glows (more than 1: the bloom of the high-quality mode picks it up)
  '  float occ = mix(0.92, 0.12, smoothstep(0.3, 0.75, heat));', // cool parts cover the floor (dark rim, soot), hot parts only add light
  '  gl_FragColor = vec4(col * a, a * occ);',
  '}'].join('\n');

/** Builds the flame mesh into `parent`. */
export function attachFlames(parent, { hq = false, skip = null } = {}) {
  if (S) return;
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const iA = new THREE.InstancedBufferAttribute(new Float32Array(INST * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const iB = new THREE.InstancedBufferAttribute(new Float32Array(INST * 4), 4).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('iA', iA); g.setAttribute('iB', iB); g.instanceCount = 0;
  const mat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 } }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, depthTest: true,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.name = 'flame-kit'; parent.add(mesh);
  const f = () => new Float32Array(POOL);
  S = { g, mat, mesh, parent, skip, iA, iB, n: 0, t: 0, hq, cam: new THREE.Vector3(), anchors: new Set(), px: f(), py: f(), pz: f(), vx: f(), vy: f(), vz: f(), age: f(), life: f(), size: f(), seed: f(), kind: f(), pow: f(), np: 0, k: 1, tmp: new THREE.Vector3(), tmp2: new THREE.Vector3(), tmp3: new THREE.Vector3() };
}

export function detachFlames() {
  if (!S) return;
  S.parent.remove(S.mesh); S.g.dispose(); S.mat.dispose(); S.anchors.clear(); S = null;
}
export const flamesLive = () => !!S;
export function flamesSetHq(on) { if (S) S.hq = !!on; }
export const flamesStats = () => S && { pool: S.np, instances: S.n, anchors: S.anchors.size, max: POOL };

// ---- emitters
const R = Math.random;
function spawn(x, y, z, vx, vy, vz, life, size, kind, pow = 1) {
  const s = S; if (s.np >= (s.hq ? POOL : 1100)) return;
  const i = s.np++;
  s.px[i] = x; s.py[i] = y; s.pz[i] = z; s.vx[i] = vx; s.vy[i] = vy; s.vz[i] = vz; s.age[i] = 0; s.life[i] = life; s.size[i] = size; s.seed[i] = R() * 50; s.kind[i] = kind; s.pow[i] = pow;
}

/** A fire for this frame at (x, y, z), group units: size = radius of its foot (o.radius: a wider disc it burns on, o.rate: particles per second for all of it), power = how strong (1 = a wreck), dt = time of the frame. */
export function flameFire(x, y, z, size, power, dt, o) {
  if (!S || power <= 0.01) return;
  const rate = o && o.rate ? o.rate * power : (S.hq ? 70 : 46) * power * Math.min(2, 0.55 + size * 22); // particles per second (o.rate: for the whole fire)
  let n = rate * Math.min(dt, 0.05); n = Math.floor(n + R());
  const spread = (o && o.spread) || 1, wind = (o && o.wind) || 0;
  for (let k = 0; k < n; k++) {
    const a = R() * 6.2832, r = Math.sqrt(R()) * (o && o.radius ? o.radius : size * 0.75 * spread), life = 0.6 + R() * 0.55, rise = size * (2.6 + R() * 2.4);
    spawn(x + Math.cos(a) * r, y + size * 0.4, z + Math.sin(a) * r, (R() - 0.5) * size * 0.8 + wind, rise, (R() - 0.5) * size * 0.8, life, size * (0.85 + R() * 0.5), (o && o.kind) || 0, power);
  }
}

/** The same with a point in world coordinates (the scene's, not the group's; size in world units): hq-fx effects and anchors know only those. */
export function flameFireW(x, y, z, size, power, dt, o) {
  if (!S) return;
  S.tmp2.set(x, y, z); S.parent.worldToLocal(S.tmp2); flameFire(S.tmp2.x, S.tmp2.y, S.tmp2.z, size / S.k, power, dt, o); // size in world units too
}

/** One particle for this frame only; the caller moves it. age 0 hot .. 1 out; kind 0 tongue, 1 ball. */
export function flamePuff(x, y, z, size, age, seed, kind, a) {
  if (!S || S.n >= INST) return;
  const o = S.n++ * 4, A = S.iA.array, B = S.iB.array;
  A[o] = x; A[o + 1] = y; A[o + 2] = z; A[o + 3] = size; B[o] = age; B[o + 1] = seed; B[o + 2] = kind; B[o + 3] = a;
}

/** A fire at an Object3D (camp fire of a base): kept until the object has left the scene. */
export function flameAnchor(obj, size, power = 1, rate = 0) { if (S && obj) S.anchors.add({ obj, size, power, rate }); } // size in the units of the object (times its world scale); rate: particles per second, 0 = by size

// ---- per frame
export function flamesBegin(dt, t, cam) {
  const s = S; if (!s) return;
  if (s.skip && s.skip()) { s.np = 0; s.n = 0; return; } // the performance mode: no fire at all
  dt = Math.min(dt, 0.05); s.t = t; s.parent.getWorldScale(s.tmp).x > 0 && (s.k = s.tmp.x); s.mat.uniforms.uT.value = t; if (cam) s.cam.copy(cam);
  // anchors: a fire that stands at an object; gone with the object. Only objects of the scene the flames are drawn in count: a head quarters built for a card picture
  // stands in a preview scene of its own, and its fires would burn over the match in the preview's coordinates (two huge flames floating over the field)
  let home = s.parent; while (home.parent) home = home.parent;
  for (const a of s.anchors) {
    let top = a.obj, vis = true; while (top.parent) { if (!top.visible) vis = false; top = top.parent; }
    if (!top.isScene || top !== home) { s.anchors.delete(a); continue; }
    if (!vis) continue;
    a.obj.getWorldPosition(s.tmp);
    if (s.tmp.distanceToSquared(s.cam) < 40 * 40) { a.obj.getWorldScale(s.tmp3); flameFireW(s.tmp.x, s.tmp.y, s.tmp.z, a.size * s.tmp3.x, a.power, dt, a.rate ? { rate: a.rate } : undefined); }
  }
  // the pool: rise, sway, shrink at the end
  const A = s.iA.array, B = s.iB.array; let n = 0;
  for (let i = 0; i < s.np;) {
    const age = s.age[i] + dt;
    if (age >= s.life[i]) { const l = --s.np; if (i !== l) for (const k of ['px', 'py', 'pz', 'vx', 'vy', 'vz', 'age', 'life', 'size', 'seed', 'kind', 'pow']) s[k][i] = s[k][l]; continue; }
    s.age[i] = age;
    const u = age / s.life[i], sd = s.seed[i], sz = s.size[i];
    s.vx[i] += Math.sin(t * 4.3 + sd * 7) * sz * 5 * dt; s.vz[i] += Math.cos(t * 3.7 + sd * 5) * sz * 5 * dt; // flicker sideways
    const drag = Math.pow(0.55, dt); s.vx[i] *= drag; s.vz[i] *= drag; s.vy[i] += sz * 3.2 * dt; // hot air keeps lifting
    s.px[i] += s.vx[i] * dt; s.py[i] += s.vy[i] * dt; s.pz[i] += s.vz[i] * dt;
    const o = n++ * 4, grow = Math.min(1, 0.45 + u * 3) * (1 - 0.62 * u * u); // swells at the foot, narrows towards the tip
    A[o] = s.px[i]; A[o + 1] = s.py[i]; A[o + 2] = s.pz[i]; A[o + 3] = sz * grow; B[o] = u; B[o + 1] = sd; B[o + 2] = s.kind[i]; B[o + 3] = Math.min(1, 0.55 + 0.45 * s.pow[i]);
    i++;
  }
  s.n = n;
}

export function flamesEnd() {
  const s = S; if (!s) return;
  s.g.instanceCount = s.n; s.iA.needsUpdate = s.iB.needsUpdate = true; s.mesh.visible = s.n > 0;
}
