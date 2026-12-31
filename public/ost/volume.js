// ost/volume.js - smoke, dust and mist with real volume for the style probe "Ost": every cloud is a box in the world, and each pixel of it walks a ray through
// a field of density (shapes below, broken up by a 3D noise that drifts with the wind). At every step the light of the day is followed towards the sun through
// the same field, so a cloud is bright where the light reaches it and dark in its own shadow, and what stands inside it is hidden bit by bit, not cut off.
// Kinds: 0 plume (a column or a low drifting bank along an axis), 1 burst (the ball of an explosion with its fire and the dust it throws), 2 mist (a slab on the ground).
import * as THREE from 'three';
import { rng } from './kit.js';
import { LOOK } from './look.js';

/** A tileable 3D noise, 64 cubed: red = soft billows, green = fine detail. */
export function noise3d(n = 64) {
  const r = rng(1234), lat = (p) => { const a = new Float32Array(p * p * p); for (let i = 0; i < a.length; i++) a[i] = r(); return a; }, L = [[4, lat(4)], [8, lat(8)], [16, lat(16)], [32, lat(32)]];
  const sm = (t) => t * t * (3 - 2 * t), val = (p, a, x, y, z) => { const x0 = Math.floor(x), y0 = Math.floor(y), z0 = Math.floor(z), fx = sm(x - x0), fy = sm(y - y0), fz = sm(z - z0), g = (i, j, k) => a[(((i % p) + p) % p) + p * ((((j % p) + p) % p) + p * (((k % p) + p) % p))];
    const c00 = g(x0, y0, z0) * (1 - fx) + g(x0 + 1, y0, z0) * fx, c10 = g(x0, y0 + 1, z0) * (1 - fx) + g(x0 + 1, y0 + 1, z0) * fx, c01 = g(x0, y0, z0 + 1) * (1 - fx) + g(x0 + 1, y0, z0 + 1) * fx, c11 = g(x0, y0 + 1, z0 + 1) * (1 - fx) + g(x0 + 1, y0 + 1, z0 + 1) * fx;
    return (c00 * (1 - fy) + c10 * fy) * (1 - fz) + (c01 * (1 - fy) + c11 * fy) * fz; };
  // cells for the cauliflower look: distance to the nearest of a few points per cell, wrapped
  const C = 5, pts = new Float32Array(C * C * C * 3); for (let i = 0; i < pts.length; i++) pts[i] = r();
  const worley = (x, y, z) => { const cx = Math.floor(x), cy = Math.floor(y), cz = Math.floor(z); let m = 9; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const ix = (((cx + i) % C) + C) % C, iy = (((cy + j) % C) + C) % C, iz = (((cz + k) % C) + C) % C, o = (ix + C * (iy + C * iz)) * 3, dx = cx + i + pts[o] - x, dy = cy + j + pts[o + 1] - y, dz = cz + k + pts[o + 2] - z, d = dx * dx + dy * dy + dz * dz; if (d < m) m = d; } return Math.min(1, Math.sqrt(m)); };
  const data = new Uint8Array(n * n * n * 2);
  for (let z = 0, o = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, o += 2) {
    const u = x / n, v = y / n, w = z / n, p = val(4, L[0][1], u * 4, v * 4, w * 4) * 0.55 + val(8, L[1][1], u * 8, v * 8, w * 8) * 0.3 + val(16, L[2][1], u * 16, v * 16, w * 16) * 0.15, wl = 1 - worley(u * C, v * C, w * C);
    data[o] = Math.max(0, Math.min(255, (p * 0.55 + wl * 0.6 - 0.12) * 255)); data[o + 1] = Math.max(0, Math.min(255, (val(16, L[2][1], u * 16 + 3.3, v * 16, w * 16) * 0.6 + val(32, L[3][1], u * 32, v * 32, w * 32) * 0.4) * 255));
  }
  const t = new THREE.Data3DTexture(data, n, n, n); t.format = THREE.RGFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}

const VERT = 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
const FRAG = `
precision highp float; precision highp sampler3D;
varying vec3 vW;
uniform sampler3D tNoise; uniform sampler2D tDepth; uniform mat4 uProjInv; uniform vec2 uRes; uniform float uTime, uFrame;
uniform vec3 uSun, uSunCol, uAmb, uWind, uFogCol, uOrg; uniform vec4 uFog; uniform float uUnit; // uOrg, uUnit: where the metres of the clouds begin in the world that is drawn, and how long one of them is there (the game draws it smaller)
uniform vec3 uMin, uMax, uSrc, uAxis, uCol, uCol2; uniform int uKind; uniform float uAge, uSeed, uDens; uniform vec4 uP; uniform int uSteps, uLit; // uSteps, uLit: how many places along the look and towards the light are asked for: fewer for thin mist and for what is small in the picture (update)
float hash(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
vec2 nz(vec3 p){ return textureLod(tNoise, p, 0.).rg; }
float fbm(vec3 p, float f){ vec2 a = nz(p * f); return a.r * .72 + a.g * .28; }
// uP: plume (r0, r1, bend power, rise speed) | burst (radius, skirt radius, rise, fire seconds) | mist (height, scale, threshold, -)
float gDust;
float density(vec3 p, out float heat){
  heat = 0.; gDust = 0.;
  if (uKind == 0) {
    float L2 = dot(uAxis, uAxis); vec3 rel = p - uSrc; float t = clamp(dot(rel, uAxis) / L2, 0., 1.);
    t = clamp(dot(rel - uAxis * 0. , uAxis) / L2, 0., 1.);
    vec3 side = uWind * length(uAxis) * .55 * pow(t, uP.z); vec3 c = uSrc + uAxis * t + side; float grown = clamp(uAge * uP.w / sqrt(L2), 0., 1.);
    float rad = mix(uP.x, uP.y, pow(t, .75)); float d = length(p - c) / rad;
    vec3 q = p * (.9 / (rad + 6.)) - normalize(uAxis + side) * uTime * uP.w * .02 + uSeed; float n = fbm(q, 1.), n2 = nz(q * 3.1 + .3).g;
    float base = smoothstep(1., .15, d) * 1.75 - (1. - n) * 1.25 - (1. - n2) * .22 * (1. + t);
    float tail = smoothstep(grown, grown - .18, t) * smoothstep(0., .03, t + .02) * mix(1., .28, t);
    return clamp(base, 0., 1.) * tail;
  }
  if (uKind == 1) {
    float a = uAge, R = uP.x * (1. - exp(-a * 3.2)) * (1. + a * .05), up = uP.z * (2.4 * (1. - exp(-a * .45)) + a * .22); vec3 c = uSrc + vec3(0., R * .55 + up, 0.) + uWind * a * 1.0;
    vec3 rel = p - c; rel.y *= 1.15; float d = length(rel) / R;
    vec3 q = (p - uSrc - vec3(0., up, 0.) - uWind * a * 1.0) * (.55 / (uP.x + 2.)) + uSeed + vec3(0., -a * .03, 0.); float n = fbm(q, 1.), n2 = nz(q * 3.3).g;
    float ball = smoothstep(1., .5, d + (.55 - n) * 1.25 + (.5 - n2) * .32); float thin = exp(-a * .1) * smoothstep(0., .05, a);
    float sr = length(p.xz - c.xz) / (R * (.38 + .25 * n)), stem = smoothstep(1., .3, sr + (.5 - n2) * .5) * step(p.y, c.y) * smoothstep(0., 1.2, a) * (.55 + .45 * n); ball = max(ball, stem * .8);
    float core = smoothstep(.85, .1, d + (.5 - n) * .8); heat = core * pow(max(0., 1. - a / uP.w), 1.4) * (.5 + 1.1 * n2);
    // the earth it throws: a low wall of dust racing outwards, torn by the noise, never a clean ring
    float rr = length(p.xz - uSrc.xz), Rs = uP.y * (1. - exp(-a * 2.4)), h = max(p.y - uSrc.y, 0.);
    vec3 qs = p * (.5 / (uP.x + 2.)) + uSeed * 1.7; float ns = fbm(qs, 1.);
    float skirt = smoothstep(Rs + uP.x * .25, Rs * .35, rr) * smoothstep(uP.x * (.35 + .5 * ns), 0., h) * smoothstep(.42, .78, ns + (1. - rr / max(Rs, .01)) * .25) * exp(-a * .55) * smoothstep(0., .08, a);
    gDust = skirt * .7 / max(ball * thin * 1.25 + skirt * .7, .001); return clamp(ball * thin * 1.25 + skirt * .7, 0., 1.);
  }
  vec3 e = (p - uMin) / (uMax - uMin); float h = e.y; vec3 q = vec3(p.x, p.y * 2.5, p.z) * uP.y + uWind * uTime * .004 + uSeed;
  float n = fbm(q, 1.) * .8 + nz(q * 2.7).g * .2; float edge = smoothstep(0., .14, e.x) * smoothstep(1., .86, e.x) * smoothstep(0., .14, e.z) * smoothstep(1., .86, e.z);
  return smoothstep(uP.z, uP.z + .3, n) * exp(-h * 3.2) * smoothstep(1., .7, h) * edge;
}
vec3 fire(float h){ return mix(mix(vec3(.9, .12, .01), vec3(1.6, .55, .08), smoothstep(.05, .4, h)), vec3(2.6, 1.9, 1.0), smoothstep(.4, 1., h)) * smoothstep(0., .08, h); }
void main(){
  vec3 ro = (cameraPosition - uOrg) / uUnit, rd = normalize(vW - cameraPosition), inv = 1. / rd, a = (uMin - ro) * inv, b = (uMax - ro) * inv, lo = min(a, b), hi = max(a, b);
  float t0 = max(max(lo.x, lo.y), max(lo.z, 0.)), t1 = min(hi.x, min(hi.y, hi.z));
  vec2 uv = gl_FragCoord.xy / uRes; float dz = textureLod(tDepth, uv, 0.).r; vec4 vp = uProjInv * vec4(uv * 2. - 1., dz * 2. - 1., 1.); t1 = min(t1, length(vp.xyz / vp.w) / uUnit);
  if (t1 <= t0) discard;
  float dt = (t1 - t0) / float(uSteps), jit = hash(gl_FragCoord.xy + uFrame * 7.3), T = 1., ext = uDens; vec3 acc = vec3(0.); vec3 size = uMax - uMin; float ls = min(size.x, min(size.y, size.z)) * .11;
  for (int i = 0; i < 34; i++) { if (i >= uSteps) break;
    vec3 p = ro + rd * (t0 + (float(i) + jit) * dt); float heat, rho = density(p, heat), dust = gDust;
    if (rho > .004) {
      float od = 0., hh; for (int j = 1; j <= 3; j++) { if (j > uLit) break; od += density(p + uSun * ls * float(j) * (.6 + .4 * float(j)), hh) * ls * (.6 + .4 * float(j)); } if (uLit == 1) od *= 3.5;
      float st = max(exp(-od * ext), .55 * exp(-od * ext * .22)); // light that found its way in, and what bounced further
      float skyv = .55 + .45 * smoothstep(-.2, 1., (p.y - uMin.y) / size.y);
      vec3 alb = mix(uCol, uCol2, uKind == 0 ? clamp(dot(p - uSrc, uAxis) / dot(uAxis, uAxis) * 1.6, 0., 1.) : clamp(uAge * .07, 0., 1.)); alb = mix(alb, vec3(.125, .105, .08), dust);
      vec3 lit = alb * (uSunCol * st * (.75 + .5 * pow(max(dot(rd, uSun), 0.), 3.)) + uAmb * skyv * (.35 + .65 * st)) + fire(heat) * 5.;
      if (heat > 0.) lit += alb * vec3(1.2, .5, .15) * heat * 1.5;
      float aStep = 1. - exp(-rho * ext * dt * (1. - .6 * clamp(heat * 2., 0., 1.))); acc += T * aStep * lit; T *= 1. - aStep; if (T < .012) break;
    }
  }
  float A = 1. - T; if (A < .003) discard;
  // the air between the eye and the cloud, as post.js lays it over the world: thick near the ground, thin above (both heights at or above the ground)
  float y0 = max(ro.y, 0.), y1 = max(ro.y + rd.y * t0, 0.), k = uFog.y, tau = uFog.z * t0 + uFog.x * (abs(rd.y) > 1e-4 ? (exp(-k * y0) - exp(-k * y1)) / (k * rd.y) : t0 * exp(-k * y0));
  float fo = 1. - exp(-max(tau, 0.)); acc = mix(acc, uFogCol * A, fo);
  gl_FragColor = vec4(acc, A);
}`;
const BOX = new THREE.BoxGeometry(1, 1, 1);
/** The set of clouds: one scene of boxes, drawn by post.js into its own picture. shared: uniforms every cloud reads (noise, depth, light, wind). */
export function createVolumes(shared) {
  const scene = new THREE.Scene(), list = [], root = new THREE.Group(); scene.add(root); // root: the frame of the metres, set by post.js
  shared.uOrg ??= { value: new THREE.Vector3() }; shared.uUnit ??= { value: 1 };
  function add(kind, min, max, o = {}) {
    const U = { ...shared, uMin: { value: new THREE.Vector3(...min) }, uMax: { value: new THREE.Vector3(...max) }, uSrc: { value: new THREE.Vector3(...(o.src ?? [0, 0, 0])) }, uAxis: { value: new THREE.Vector3(...(o.axis ?? [0, 1, 0])) },
      uCol: { value: new THREE.Color(o.col ?? '#8b8a86') }, uCol2: { value: new THREE.Color(o.col2 ?? o.col ?? '#8b8a86') }, uKind: { value: kind }, uAge: { value: o.age ?? 0 }, uSeed: { value: o.seed ?? Math.random() * 7 }, uDens: { value: o.dens ?? 0.5 }, uP: { value: new THREE.Vector4(...(o.p ?? [1, 1, 1, 1])) }, uSteps: { value: kind === 2 ? 14 : 34 }, uLit: { value: kind === 2 ? 1 : 3 } };
    const m = new THREE.Mesh(BOX, new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }));
    m.position.set((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2); m.scale.set(max[0] - min[0], max[1] - min[1], max[2] - min[2]); m.frustumCulled = true; root.add(m);
    const v = { mesh: m, U, kind, life: o.life ?? Infinity, rate: o.rate ?? 1, remove() { root.remove(m); m.material.dispose(); const i = list.indexOf(v); if (i >= 0) list.splice(i, 1); } }; list.push(v); return v;
  }
  const eye = new THREE.Vector3(), mid = new THREE.Vector3(), half = new THREE.Vector3();
  /** What is asked of each cloud for this picture, and how much work all of them are together: the sum of (share of the picture) x (steps). Clouds that fill the picture cost by far the most. */
  function plan(cam) {
    eye.copy(cam.position).sub(shared.uOrg.value).divideScalar(shared.uUnit.value); const tan = Math.tan((cam.fov * Math.PI) / 360); let load = 0;
    for (const v of list) {
      mid.addVectors(v.U.uMin.value, v.U.uMax.value).multiplyScalar(0.5); half.subVectors(v.U.uMax.value, mid); const r = half.length() * 0.7, d = eye.distanceTo(mid), big = d < r * 1.3 ? 1 : Math.min(1, r / (d * tan)); // big: its height as a share of half the picture
      if (v.kind !== 2) { v.U.uSteps.value = Math.round(14 + 20 * Math.min(1, big * 1.6)); v.U.uLit.value = big > 0.35 ? 3 : big > 0.12 ? 2 : 1; }
      load += Math.min(1, (big * big * 0.8) / cam.aspect * (v.kind === 2 ? 0.5 : 1)) * v.U.uSteps.value * (1 + v.U.uLit.value * 0.6);
    }
    return load;
  }
  return { scene, root, list, add, plan, update(dt) { for (const v of [...list]) { v.U.uAge.value += dt * v.rate; if (v.U.uAge.value > v.life) v.remove(); } } };
}

// ---- the clouds of the world Ost, shared by the style probe (fx.js) and the game (ost-world.js); x, z in metres of the quarter ----
/** The mist lying in the yards and over the fields: [x, z, width, depth, height, threshold]. */
export const MIST = [[-151, 52, 170, 60, 9, 0.5], [99, 20, 130, 90, 8, 0.52], [-171, -60, 170, 110, 10, 0.5], [-151, 175, 190, 90, 7, 0.55], [125, -190, 200, 90, 12, 0.46], [0, -20, 92, 560, 6, 0.44], [0, -372, 800, 110, 16, 0.4], [262, 120, 150, 260, 11, 0.48], [-331, 40, 140, 300, 11, 0.48]];
export function addMist(vol, r) { for (const [x, z, w, d, h, th] of MIST) vol.add(2, [x - w / 2, 0, z - d / 2], [x + w / 2, h, z + d / 2], { p: [h, 0.011, th + 0.06, 0], col: '#b9bcbb', dens: 0.035 * LOOK.mist, seed: r() * 5 }); }
/** A column of smoke H metres high that leans with the wind. o: { r0, r1, rise, col, col2, dens, age, life }. */
export function addPlume(vol, wind, x, y, z, H, o) {
  const ax = [wind.x * H * 0.35, H, wind.z * H * 0.35], ex = Math.abs(wind.x) * H * 0.95 + o.r1, ez = Math.abs(wind.z) * H * 0.95 + o.r1;
  return vol.add(0, [x - o.r1 - (wind.x < 0 ? ex : 0), y, z - o.r1 - (wind.z < 0 ? ez : 0)], [x + o.r1 + (wind.x > 0 ? ex : 0), y + H + o.r1, z + o.r1 + (wind.z > 0 ? ez : 0)], { src: [x, y, z], axis: ax, p: [o.r0, o.r1, 1.6, o.rise], col: o.col, col2: o.col2, dens: o.dens, age: o.age ?? 400, life: o.life });
}
/** The cloud of an explosion of size s (1: a heavy shell): a ball of fire inside rolling smoke and the earth it throws. o: { fire (seconds of fire), col, col2, dens, life, seed, rise }. */
export function addBurst(vol, wind, x, z, s, o = {}) {
  return vol.add(1, [x - 22 * s - Math.max(0, -wind.x) * 30, 0, z - 22 * s - Math.max(0, -wind.z) * 30], [x + 22 * s + Math.max(0, wind.x) * 30, 44 * s, z + 22 * s + Math.max(0, wind.z) * 30], { src: [x, 0, z], p: [6.5 * s, 15 * s, o.rise ?? 3.2, o.fire ?? 0.9], col: o.col ?? '#262320', col2: o.col2 ?? '#5d5852', dens: o.dens ?? 1.5, life: o.life ?? 30, seed: o.seed });
}
/** The wreck that still burns in the yard: the arguments of addPlume after the wind. */
export const WRECK_FIRE = [-209, 1, 127.6, 70, { r0: 1.3, r1: 15, rise: 5.5, col: '#141312', col2: '#5a5753', dens: 0.85 }];
