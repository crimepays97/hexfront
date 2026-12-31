// tug-water.js - the wave of the dam break: the baked film of tools/bake-flood.mjs played back on the card (water, the breaker on its front, spray, wet ground with its foam rim, drifting wood).
// Looks only. createWater() makes what both sides share; side(cx, dir) the layers of one dam (cx: its place on the lane, dir: where the wave runs).
import * as THREE from 'three';
import { WS, f2w } from './models3d.js';
import { DAY_AIR } from './day-cycle.js';
import { PERF } from './perf.js';
import { seeded } from './tug-look.js';
import { FLOOD, LIP, WOOD } from './tug-flood-data.js';
import { LONG } from './tug-field-map.js';

// ----- the water -----
const WATER_HEAD = /* glsl */`
  uniform sampler2D film; uniform float f0, f1, blend, time, dir;
  const vec2 GRID = vec2(${FLOOD.nx}.0, ${FLOOD.ny}.0), ATLAS = vec2(${FLOOD.cols * FLOOD.nx}.0, ${Math.ceil(FLOOD.frames / FLOOD.cols) * FLOOD.ny}.0);
  vec3 take(float f, vec2 c) { vec2 tile = vec2(mod(f, ${FLOOD.cols}.0), floor(f / ${FLOOD.cols}.0)); return texture2D(film, (tile * GRID + clamp(c, vec2(0.5), GRID - 0.5)) / ATLAS).rgb; }
  float deep(float r) { float k = r * 255.0 / 254.0; return k * k * ${FLOOD.hMax}.0; }
  vec3 state(vec2 c) { vec3 a = take(f0, c), b = take(f1, c); return vec3(mix(deep(a.r), deep(b.r), blend), mix(a.g, b.g, blend), mix(a.b, b.b, blend)); }
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y); }
`;
const CELL_TO_WORLD = `vec3((${FLOOD.u0}.0 + cell.x * ${FLOOD.dx}.0) * dir * ${WS}, 0.0, (${FLOOD.v0}.0 + cell.y * ${FLOOD.dx}.0) * ${WS})`;
const water = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true,
  uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { film: { value: null }, f0: { value: 0 }, f1: { value: 0 }, blend: { value: 0 }, time: { value: 0 }, dir: { value: 1 }, air: { value: new THREE.Vector3(1, 1, 1) }, sun: { value: new THREE.Vector3(-0.72, 0.66, -0.3).normalize() }, fade: { value: 1 } }]),
  vertexShader: `${WATER_HEAD}
    attribute vec2 cell; varying vec2 vCell; varying vec3 vWorld;
    #include <fog_pars_vertex>
    void main() {
      vCell = cell; vec3 s = state(cell), p = ${CELL_TO_WORLD};
      p.y = (s.x < 0.8 ? -6.0 : 2.0 + s.x * 1.35 + 2.2 * s.y * noise(cell * 0.7 + time * 5.0) * min(s.x / 8.0, 1.0) * 6.0) * ${WS};
      vec4 world = modelMatrix * vec4(p, 1.0), mvPosition = viewMatrix * world; vWorld = world.xyz; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`,
  fragmentShader: `${WATER_HEAD}
    uniform vec3 air, sun; uniform float fade; varying vec2 vCell; varying vec3 vWorld;
    #include <fog_pars_fragment>
    void main() {
      vec3 s = state(vCell); // after the bore the sheet tears into puddles with a rim of foam
      float drained = smoothstep(3.1, 4.7, time), hole = 1.6 + drained * 34.0 * smoothstep(0.25, 0.8, noise(vCell * 0.17) * 0.7 + noise(vCell * 0.6) * 0.3);
      float d = s.x; if (d < hole) discard;
      float e = 1.1, hx = state(vCell + vec2(e, 0.0)).x - state(vCell - vec2(e, 0.0)).x, hy = state(vCell + vec2(0.0, e)).x - state(vCell - vec2(0.0, e)).x;
      // ripples ride on the current: two layers of noise that run away from the gate
      vec2 q = vCell * vec2(0.9, 1.5) - vec2(time * 7.0, time * 1.3), r = vCell * vec2(2.3, 3.1) - vec2(time * 11.0, -time * 4.0);
      float a = noise(q), b = noise(r), churn = 0.35 + 0.9 * s.y;
      vec2 rip = vec2(noise(q + vec2(0.35, 0.0)) - a + noise(r + vec2(0.35, 0.0)) - b, noise(q + vec2(0.0, 0.35)) - a + noise(r + vec2(0.0, 0.35)) - b) * churn;
      vec3 n = normalize(vec3(-(hx * 1.35) / (2.0 * e * ${FLOOD.dx}.0) * dir - rip.x * dir * 1.3, 1.0, -(hy * 1.35) / (2.0 * e * ${FLOOD.dx}.0) - rip.y * 1.3));
      vec3 v = normalize(cameraPosition - vWorld);
      // silt in the shallows, green-blue where it stands deep
      vec3 col = mix(vec3(0.27, 0.17, 0.075), vec3(0.055, 0.15, 0.135), smoothstep(5.0, 48.0, d));
      col = mix(col, vec3(0.008, 0.065, 0.085), smoothstep(40.0, 130.0, d));
      col = mix(col, vec3(0.3, 0.2, 0.09), smoothstep(0.55, 0.85, noise(vCell * vec2(0.11, 0.22) - vec2(time * 2.2, 0.0))) * 0.45); // silt the bore has torn up
      float lit = 0.45 + 0.75 * max(dot(n, sun), 0.0), fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
      col = col * lit + vec3(0.78, 0.56, 0.30) * fres * 0.6; // the warm sky mirrored
      col += vec3(1.0, 0.86, 0.6) * pow(max(dot(reflect(-sun, n), v), 0.0), 70.0) * 1.6;
      // foam: where the simulation broke the water, and as a lace along the rim
      float lace = noise(vCell * 2.2 - vec2(time * 6.0, 0.0)) * 0.6 + noise(vCell * 5.5 - vec2(time * 9.0, time * 2.0)) * 0.4;
      float streak = noise(vec2(vCell.x * 0.22 - time * 2.6, vCell.y * 1.7)) * 0.65 + noise(vec2(vCell.x * 0.6 - time * 6.0, vCell.y * 3.9)) * 0.35; // drawn out along the current
      float froth = smoothstep(0.34, 0.9, s.y * 1.25 + (lace - 0.5) * 0.7 + (streak - 0.55) * 1.3 * min(s.y * 4.0, 1.0) + smoothstep(9.0, 2.0, d) * 0.55 + smoothstep(hole + 5.0, hole, d) * drained * 0.6);
      col = mix(col, vec3(0.86, 0.87, 0.82) * (0.75 + 0.35 * lace) * lit, froth);
      float alpha = max(mix(0.82, 0.95, smoothstep(2.0, 40.0, d)), froth * 0.96) * smoothstep(1.6, 5.0, d) * (1.0 - 0.45 * drained) * fade * smoothstep(GRID.y - 0.5, GRID.y - 4.0, vCell.y);
      gl_FragColor = vec4(col * air, alpha);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`,
});
/** Drops thrown up where the water breaks: one point per cell, lifted and dropped on the card. */
const spray = (uniforms) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, fog: false, uniforms: { ...uniforms, px: { value: 500 } },
  vertexShader: `${WATER_HEAD}
    attribute vec2 cell; attribute vec3 rnd; uniform float px; varying float vA;
    void main() {
      vec2 c = cell + rnd.xy - 0.5; vec3 s = state(c), p = ${CELL_TO_WORLD.replaceAll('cell.', 'c.')};
      float k = fract(time * (1.1 + rnd.z) + rnd.x * 7.0), high = s.y * (10.0 + 55.0 * rnd.y * rnd.y);
      p.y = (2.0 + s.x * 1.35 + high * 4.0 * k * (1.0 - k)) * ${WS};
      p.x += dir * k * 26.0 * s.y * ${WS};
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_Position = s.x < 1.5 || s.y < 0.45 + 0.4 * rnd.x ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;
      gl_PointSize = (2.0 + 5.0 * rnd.z * rnd.z) * ${WS} * projectionMatrix[1][1] * px / -mv.z;
      vA = s.y * (1.0 - 0.7 * k);
    }`,
  fragmentShader: `uniform vec3 air; varying float vA;
    void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; gl_FragColor = vec4(vec3(0.95, 0.96, 0.9) * air, (1.0 - r * r) * vA * 0.42);
      #include <colorspace_fragment>
    }`,
});
/** The ground the water has touched stays dark for a while. */
const soaked = (uniforms) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide, uniforms: { ...uniforms, dry: { value: 1 } },
  vertexShader: `${WATER_HEAD}
    attribute vec2 cell; varying vec2 vCell;
    void main() { vCell = cell; gl_Position = projectionMatrix * modelViewMatrix * vec4(${CELL_TO_WORLD}, 1.0); }`,
  fragmentShader: `${WATER_HEAD}
    uniform float dry; varying vec2 vCell;
    uniform vec3 air;
    void main() {
      vec3 s = state(vCell + (vec2(noise(vCell * 0.6), noise(vCell * 0.6 + 17.0)) - 0.5) * 1.6); float w = s.z; if (w < 0.05) discard;
      float mud = noise(vCell * 0.45) * 0.6 + noise(vCell * 1.9) * 0.4, fine = noise(vCell * 4.3) * 0.55 + noise(vCell * 9.0) * 0.45;
      float rim = smoothstep(0.08, 0.35, w) * (1.0 - smoothstep(0.55, 0.92, w)), left = s.x < 3.0 ? s.y : 0.0;
      float foam = clamp(rim * smoothstep(0.3, 0.7, fine + 0.12) + smoothstep(0.12, 0.55, left) * smoothstep(0.52, 0.8, fine * 0.7 + mud * 0.3), 0.0, 1.0) * dry * dry * smoothstep(GRID.y - 0.5, GRID.y - 4.0, vCell.y);
      vec3 col = mix(vec3(0.07, 0.035, 0.012), vec3(0.025, 0.014, 0.006), smoothstep(0.35, 0.7, mud));
      float a = smoothstep(0.05, 0.6, w) * dry * (0.5 + 0.28 * mud);
      gl_FragColor = vec4(mix(col, vec3(0.72, 0.68, 0.55) * air, foam), max(a, foam * 0.85));
      #include <colorspace_fragment>
    }`,
});
// ----- the breaker: a rolling lip along the front of the bore, its place and height per row from the bake -----
const LIP_HEAD = /* glsl */`
  uniform vec3 lip[${LIP.n}]; uniform float time, dir;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y); }
  /** Front, height of the breaker and its strength at s (0..1) across the lane. */
  vec3 crest(float s) {
    float row = clamp(s, 0.0, 1.0) * ${LIP.n - 1}.0; int a = int(floor(row)), b = min(a + 1, ${LIP.n - 1});
    vec3 c = mix(lip[a], lip[b], fract(row)); float v = s * ${(LIP.n - 1) * LIP.dv}.0;
    float lumps = 0.72 + 0.45 * noise(vec2(v * 0.012, time * 2.2)) + 0.3 * noise(vec2(v * 0.047 + 7.0, time * 5.0));
    float h = (c.y * 1.55 + 16.0) * lumps * sqrt(c.z) * smoothstep(0.0, 0.035, s) * smoothstep(1.0, 0.95, s);
    return vec3(c.x + 32.0 * (noise(vec2(v * 0.009 + 3.0, time * 1.7)) - 0.5) + 20.0 * (noise(vec2(v * 0.035, time * 4.0)) - 0.5), h, c.z);
  }
`;
const breaker = (uniforms) => new THREE.ShaderMaterial({
  transparent: true, side: THREE.DoubleSide, fog: false, uniforms,
  vertexShader: `${LIP_HEAD}
    attribute vec2 cell; varying vec2 vAt; varying vec3 vWorld; varying float vK;
    void main() {
      vec3 c = crest(cell.x); float t = cell.y * 6.0; int i = int(min(floor(t), 5.0)); float f = t - float(i);
      vec2 P[7] = vec2[7](vec2(-2.5, 0.35), vec2(-1.3, 0.85), vec2(-0.55, 1.3), vec2(0.2, 1.42), vec2(0.72, 1.05), vec2(0.66, 0.5), vec2(0.98, -0.02));
      vec2 p0 = P[max(i - 1, 0)], p1 = P[i], p2 = P[i + 1], p3 = P[min(i + 2, 6)];
      vec2 q = 0.5 * (2.0 * p1 + (p2 - p0) * f + (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * f * f + (3.0 * p1 - p0 - 3.0 * p2 + p3) * f * f * f);
      float v = cell.x * ${(LIP.n - 1) * LIP.dv}.0, roll = (noise(vec2(v * 0.04, cell.y * 7.0 - time * 7.0)) - 0.5) * 0.45 * smoothstep(0.1, 0.45, cell.y);
      q += vec2(roll, roll * 0.8);
      vec4 world = modelMatrix * vec4((c.x + q.x * c.y) * dir * ${WS}, (2.0 + q.y * c.y) * ${WS}, v * ${WS}, 1.0);
      vWorld = world.xyz; vAt = vec2(v, cell.y); vK = c.z; gl_Position = projectionMatrix * viewMatrix * world;
    }`,
  fragmentShader: `${LIP_HEAD}
    uniform vec3 air, sun; varying vec2 vAt; varying vec3 vWorld; varying float vK;
    void main() {
      float p = vAt.y, v = vAt.x;
      float lace = noise(vec2(v * 0.06, p * 9.0 - time * 8.0)) * 0.6 + noise(vec2(v * 0.17, p * 24.0 - time * 17.0)) * 0.4;
      float claws = noise(vec2(v * 0.05, time * 4.0)) * 0.6 + noise(vec2(v * 0.13, time * 7.0)) * 0.4;
      float grain = noise(vec2(v * 0.42, p * 55.0 - time * 26.0)), rib = noise(vec2(v * 0.2 + 2.0 * noise(vec2(v * 0.03, time)), p * 2.5 - time * 3.0)); // beads of foam, and water pulled into ribs down the face
      if (vK < 0.04 || p < 0.04 * lace || (p > 0.5 && p < 0.86 && lace * 0.7 + grain * 0.3 + claws * 0.5 < 0.45)) discard; // ragged: holes and tongues
      vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld))); if (n.y < 0.0) n = -n;
      vec3 eye = normalize(cameraPosition - vWorld);
      float lit = 0.55 + 0.6 * max(dot(n, sun), 0.0), fres = pow(1.0 - abs(dot(n, eye)), 3.0);
      vec3 body = mix(vec3(0.075, 0.17, 0.14), vec3(0.16, 0.33, 0.24), smoothstep(0.25, 0.55, p)); // light shines through the thin crest
      body = mix(body, vec3(0.022, 0.07, 0.068), smoothstep(0.72, 0.84, p)); // the hollow under the lip
      body = mix(body, vec3(0.2, 0.14, 0.07), (1.0 - smoothstep(0.0, 0.3, p)) * 0.5);
      body *= 0.7 + 0.65 * rib;
      float cover = exp(-pow((p - 0.56) / 0.17, 2.0)) * 0.85 + smoothstep(0.88, 0.99, p) * 0.9 + 0.12;
      float froth = smoothstep(0.55, 1.0, cover + (lace - 0.5) * 1.4 + (claws - 0.5) * 0.6 + (grain - 0.5) * 1.1 + (rib - 0.55) * 0.9);
      vec3 col = mix(body * lit + vec3(0.6, 0.45, 0.25) * fres * 0.35, vec3(0.83, 0.84, 0.78) * (0.55 + 0.45 * lit) * (0.55 + 0.4 * lace + 0.35 * grain), froth);
      gl_FragColor = vec4(col * air, smoothstep(0.04, 0.3, vK) * smoothstep(0.0, 0.22, p) * mix(0.93, 0.97, froth));
      #include <colorspace_fragment>
    }`,
});
/** Spray torn off the crest and thrown ahead of it. */
const scud = (uniforms) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, fog: false, uniforms,
  vertexShader: `${LIP_HEAD}
    attribute vec3 rnd; uniform float px; varying float vA;
    void main() {
      vec3 c = crest(rnd.x); float k = fract(time * (1.3 + rnd.z) + rnd.y * 9.0), r = fract(rnd.y * 37.0), up = fract(rnd.z * 53.0);
      vec3 p = vec3((c.x + c.y * (0.1 + 2.1 * k * r)) * dir, c.y * (1.3 - 1.25 * k + 3.6 * up * up * k * (1.0 - k)), rnd.x * ${(LIP.n - 1) * LIP.dv}.0 + (r - 0.5) * 60.0 * k);
      vec4 mv = modelViewMatrix * vec4(p * ${WS}, 1.0);
      gl_Position = c.z < 0.15 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;
      gl_PointSize = (1.8 + 4.5 * rnd.z * rnd.z * rnd.z) * ${WS} * projectionMatrix[1][1] * px / -mv.z;
      vA = c.z * (1.0 - k);
    }`,
  fragmentShader: `uniform vec3 air; varying float vA;
    void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; gl_FragColor = vec4(vec3(0.9, 0.91, 0.84) * air, (1.0 - smoothstep(0.45, 1.0, r)) * min(vA * 0.95, 0.72));
      #include <colorspace_fragment>
    }`,
});
function lipGeo(across, around) {
  const cell = [], idx = [];
  for (let j = 0; j <= around; j++) for (let i = 0; i <= across; i++) cell.push(i / across, j / around);
  for (let j = 0; j < around; j++) for (let i = 0; i < across; i++) { const a = j * (across + 1) + i, b = a + across + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('cell', new THREE.Float32BufferAttribute(cell, 2)); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(cell.length * 1.5), 3)); g.setIndex(idx);
  return g;
}
function scudGeo(n) {
  const r = seeded(17), rnd = Array.from({ length: n * 3 }, () => r());
  const g = new THREE.BufferGeometry();
  g.setAttribute('rnd', new THREE.Float32BufferAttribute(rnd, 3)); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
  return g;
}
/** The grid of the film as a mesh, step: cells per square. */
function sheetGeo(step) {
  const nx = Math.round(FLOOD.nx / step), ny = Math.round(FLOOD.ny / step), cell = [], idx = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) cell.push(i * step, j * step);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('cell', new THREE.Float32BufferAttribute(cell, 2)); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(cell.length * 1.5), 3)); g.setIndex(idx);
  return g;
}
function dropGeo() {
  const r = seeded(91), cell = [], rnd = [];
  for (let j = 0; j < FLOOD.ny; j++) for (let i = 0; i < FLOOD.nx; i++) { cell.push(i + 0.5, j + 0.5); rnd.push(r(), r(), r()); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('cell', new THREE.Float32BufferAttribute(cell, 2)); g.setAttribute('rnd', new THREE.Float32BufferAttribute(rnd, 3)); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(rnd.length), 3));
  return g;
}

/** wide: how much wider the lane is than the one the film was baked for. */
export function createWater(wide = 1) {
  const geos = [], mats = [], texs = [];
  const keep = (list, x) => { list.push(x); return x; };
  const woodMat = keep(mats, new THREE.MeshLambertMaterial({ color: '#6d4e2e' })), plankGeo = keep(geos, new THREE.BoxGeometry(70 * WS, 9 * WS, 17 * WS));
  const curl = keep(geos, lipGeo(PERF.on ? 100 : 240, PERF.on ? 14 : 26)), torn = !PERF.on && keep(geos, scudGeo(4200));
  const size = WOOD.map((_, n) => new THREE.Vector3(0.55 + ((n * 37) % 11) / 10, 0.8 + ((n * 13) % 5) / 8, 0.6 + ((n * 23) % 7) / 8)), E = new THREE.Euler(0, 0, 0, 'YZX');
  let film = null;
  const loadFilm = () => film ??= keep(texs, Object.assign(new THREE.TextureLoader().load(new URL('./tug-flood.png', import.meta.url).href), { flipY: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }));
  const fine = keep(geos, sheetGeo(PERF.on ? 1 : 0.5)), coarse = keep(geos, sheetGeo(3)), drops = !PERF.on && keep(geos, dropGeo());
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3();
  function side(cx, dir) {
    const group = new THREE.Group(), mat = keep(mats, water()), u = mat.uniforms;
    u.dir.value = dir;
    const shared = { film: u.film, f0: u.f0, f1: u.f1, blend: u.blend, time: u.time, dir: u.dir, air: u.air };
    const origin = f2w(cx, 0, 0);
    const add = (o, order) => { o.position.copy(origin); o.scale.z = wide; o.frustumCulled = false; o.renderOrder = order; group.add(o); return o; };
    const wet = keep(mats, soaked(shared)); add(new THREE.Mesh(coarse, wet), 3);
    const wave = add(new THREE.Mesh(fine, mat), 5);
    const rows = Array.from({ length: LIP.n }, () => new THREE.Vector3());
    const own = { lip: { value: rows }, time: u.time, dir: u.dir, air: u.air, sun: u.sun, px: { value: 500 } };
    const roller = add(new THREE.Mesh(curl, keep(mats, breaker(own))), 6);
    const flung = torn ? add(new THREE.Points(torn, keep(mats, scud(own))), 9) : null;
    const mist = drops ? add(new THREE.Points(drops, keep(mats, spray(shared))), 8) : null;
    const wood = keep(geos, new THREE.InstancedMesh(plankGeo, woodMat, WOOD.length)); wood.frustumCulled = false; wood.castShadow = !PERF.on; group.add(wood);
    group.visible = false;
    /** The drifting wood at frame fr. */
    function drift(fr, shown) {
      const i = Math.min(FLOOD.frames - 1, Math.floor(fr)), k = Math.min(1, fr - i);
      WOOD.forEach((path, n) => {
        const a = path[i], b = path[Math.min(FLOOD.frames - 1, i + 1)] || a;
        if (!a) { wood.setMatrixAt(n, M.makeScale(0, 0, 0)); return; }
        const at = a[0] + (b[0] - a[0]) * k, v = a[1] + (b[1] - a[1]) * k, h = a[2] + (b[2] - a[2]) * k, turn = a[3] + (b[3] - a[3]) * k;
        // in wild water a piece rolls, pitches and dips; where it is left lying it lies flat
        const wild = Math.min(1, Math.max(0, (b[0] - a[0]) * FLOOD.fps) / 420) * Math.min(1, h / 18), w = shown * (6 + (n % 5)) + n * 2.1;
        E.set(Math.sin(w) * 1.3 * wild, turn * dir, Math.sin(w * 0.73 + n) * 0.8 * wild);
        wood.setMatrixAt(n, M.compose(P.copy(f2w(cx + dir * at, v * wide, 5 + h * 1.4 + (10 + 22 * Math.max(0, Math.sin(w * 0.6))) * wild)), Q.setFromEuler(E), size[n]));
      });
      wood.instanceMatrix.needsUpdate = true;
    }
    return {
      group,
      /** phase: of damPhase; t: the seconds of the match since the break; shown: the same, smoothed for the picture. */
      frame(phase, t, shown) {
        group.visible = phase !== 'shut';
        if (phase === 'shut') return;
        const fr = Math.max(0, shown * FLOOD.fps), i = Math.min(FLOOD.frames - 1, Math.floor(fr));
        u.film.value = loadFilm(); u.f0.value = i; u.f1.value = Math.min(FLOOD.frames - 1, i + 1); u.blend.value = Math.min(1, fr - i);
        u.time.value = shown; u.air.value.copy(DAY_AIR.value);
        wave.visible = roller.visible = phase === 'flood';
        const a = LIP.rows[i], b = LIP.rows[Math.min(FLOOD.frames - 1, i + 1)], k = u.blend.value;
        rows.forEach((row, r) => row.set(a[r][0] + (b[r][0] - a[r][0]) * k, a[r][1] + (b[r][1] - a[r][1]) * k, (a[r][2] + (b[r][2] - a[r][2]) * k) / 100));
        own.px.value = (globalThis.innerHeight ?? 900) * (globalThis.devicePixelRatio ?? 1) * 0.5;
        if (flung) flung.visible = phase === 'flood';
        if (mist) { mist.visible = phase === 'flood'; mist.material.uniforms.px.value = (globalThis.innerHeight ?? 900) * (globalThis.devicePixelRatio ?? 1) * 0.5; }
        wet.uniforms.dry.value = Math.max(0, 1 - Math.max(0, t - LONG) / 14);
        drift(Math.min(fr, FLOOD.frames - 1), shown);
      },
    };
  }
  return { side, preload: loadFilm, dispose() { for (const x of [...geos, ...mats, ...texs]) x.dispose(); } };
}
