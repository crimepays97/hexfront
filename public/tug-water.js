// tug-water.js - the wave of the dam break: the baked film of tools/bake-flood.mjs played back on the card (water, spray, wet ground, drifting wood).
// Looks only. createWater() makes what both sides share; side(cx, dir) the layers of one dam (cx: its place on the lane, dir: where the wave runs).
import * as THREE from 'three';
import { WS, f2w } from './models3d.js';
import { DAY_AIR } from './day-cycle.js';
import { PERF } from './perf.js';
import { seeded } from './tug-look.js';
import { FLOOD, WOOD } from './tug-flood-data.js';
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
      vec3 s = state(vCell); float d = s.x; if (d < 0.8) discard;
      float e = 1.1, hx = state(vCell + vec2(e, 0.0)).x - state(vCell - vec2(e, 0.0)).x, hy = state(vCell + vec2(0.0, e)).x - state(vCell - vec2(0.0, e)).x;
      // ripples ride on the current: two layers of noise that run away from the gate
      vec2 q = vCell * vec2(0.9, 1.5) - vec2(time * 7.0, time * 1.3), r = vCell * vec2(2.3, 3.1) - vec2(time * 11.0, -time * 4.0);
      float a = noise(q), b = noise(r), churn = 0.35 + 0.9 * s.y;
      vec2 rip = vec2(noise(q + vec2(0.35, 0.0)) - a + noise(r + vec2(0.35, 0.0)) - b, noise(q + vec2(0.0, 0.35)) - a + noise(r + vec2(0.0, 0.35)) - b) * churn;
      vec3 n = normalize(vec3(-(hx * 1.35) / (2.0 * e * ${FLOOD.dx}.0) * dir - rip.x * dir * 1.3, 1.0, -(hy * 1.35) / (2.0 * e * ${FLOOD.dx}.0) - rip.y * 1.3));
      vec3 v = normalize(cameraPosition - vWorld);
      // silt in the shallows, green-blue where it stands deep
      vec3 col = mix(vec3(0.26, 0.17, 0.08), vec3(0.028, 0.165, 0.17), smoothstep(3.0, 30.0, d));
      col = mix(col, vec3(0.004, 0.06, 0.095), smoothstep(30.0, 120.0, d));
      float lit = 0.45 + 0.75 * max(dot(n, sun), 0.0), fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
      col = col * lit + vec3(0.78, 0.56, 0.30) * fres * 0.6; // the warm sky mirrored
      col += vec3(1.0, 0.86, 0.6) * pow(max(dot(reflect(-sun, n), v), 0.0), 70.0) * 1.6;
      // foam: where the simulation broke the water, and as a lace along the rim
      float lace = noise(vCell * 2.2 - vec2(time * 6.0, 0.0)) * 0.6 + noise(vCell * 5.5 - vec2(time * 9.0, time * 2.0)) * 0.4;
      float froth = smoothstep(0.34, 0.9, s.y * 1.25 + (lace - 0.5) * 0.9 + smoothstep(7.0, 1.0, d) * 0.45);
      col = mix(col, vec3(0.86, 0.87, 0.82) * (0.75 + 0.35 * lace) * lit, froth);
      float alpha = max(mix(0.62, 0.93, smoothstep(1.0, 40.0, d)), froth * 0.96) * smoothstep(0.8, 2.4, d) * fade * smoothstep(GRID.y - 0.5, GRID.y - 4.0, vCell.y);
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
    void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; gl_FragColor = vec4(vec3(0.95, 0.96, 0.9) * air, (1.0 - r * r) * vA * 0.6);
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
    void main() { float w = state(vCell).z; if (w < 0.05) discard; gl_FragColor = vec4(0.045, 0.025, 0.01, w * dry * (0.42 + 0.18 * noise(vCell * 0.8)));
      #include <colorspace_fragment>
    }`,
});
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

export function createWater() {
  const geos = [], mats = [], texs = [];
  const keep = (list, x) => { list.push(x); return x; };
  const woodMat = keep(mats, new THREE.MeshLambertMaterial({ color: '#6d4e2e' })), plankGeo = keep(geos, new THREE.BoxGeometry(70 * WS, 9 * WS, 17 * WS));
  let film = null;
  const loadFilm = () => film ??= keep(texs, Object.assign(new THREE.TextureLoader().load(new URL('./tug-flood.png', import.meta.url).href), { flipY: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }));
  const fine = keep(geos, sheetGeo(PERF.on ? 1 : 0.5)), coarse = keep(geos, sheetGeo(3)), drops = !PERF.on && keep(geos, dropGeo());
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), S = new THREE.Vector3(), P = new THREE.Vector3();
  function side(cx, dir) {
    const group = new THREE.Group(), mat = keep(mats, water()), u = mat.uniforms;
    u.dir.value = dir;
    const shared = { film: u.film, f0: u.f0, f1: u.f1, blend: u.blend, time: u.time, dir: u.dir, air: u.air };
    const origin = f2w(cx, 0, 0);
    const add = (o, order) => { o.position.copy(origin); o.frustumCulled = false; o.renderOrder = order; group.add(o); return o; };
    const wet = keep(mats, soaked(shared)); add(new THREE.Mesh(coarse, wet), 3);
    const wave = add(new THREE.Mesh(fine, mat), 5);
    const mist = drops ? add(new THREE.Points(drops, keep(mats, spray(shared))), 8) : null;
    const wood = keep(geos, new THREE.InstancedMesh(plankGeo, woodMat, WOOD.length)); wood.frustumCulled = false; wood.castShadow = !PERF.on; group.add(wood);
    group.visible = false;
    /** The drifting wood at frame fr. */
    function drift(fr) {
      const i = Math.min(FLOOD.frames - 1, Math.floor(fr)), k = Math.min(1, fr - i);
      WOOD.forEach((path, n) => {
        const a = path[i], b = path[Math.min(FLOOD.frames - 1, i + 1)] || a;
        if (!a) { wood.setMatrixAt(n, M.makeScale(0, 0, 0)); return; }
        const at = a[0] + (b[0] - a[0]) * k, v = a[1] + (b[1] - a[1]) * k, h = a[2] + (b[2] - a[2]) * k, turn = a[3] + (b[3] - a[3]) * k;
        wood.setMatrixAt(n, M.compose(P.copy(f2w(cx + dir * at, v, 5 + h * 1.35)), Q.setFromAxisAngle(UP, turn * dir), S.set(1, 1, 1)));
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
        wave.visible = phase === 'flood';
        if (mist) { mist.visible = phase === 'flood'; mist.material.uniforms.px.value = (globalThis.innerHeight ?? 900) * (globalThis.devicePixelRatio ?? 1) * 0.5; }
        wet.uniforms.dry.value = Math.max(0, 1 - Math.max(0, t - LONG) / 14);
        drift(Math.min(fr, FLOOD.frames - 1));
      },
    };
  }
  return { side, preload: loadFilm, dispose() { for (const x of [...geos, ...mats, ...texs]) x.dispose(); } };
}
