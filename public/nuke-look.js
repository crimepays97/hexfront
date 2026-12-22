// nuke-look.js - the materials of the atom bomb (Bene 22.12.2026: no comic, no green, a frightening mushroom cloud, the ground burns out).
//   mushroom()  one billowing body, turned round its axis: skirt, stem, rolling cap. It glows by temperature: white, yellow, blood red, soot.
//   ring()      the flat cloud of vapour round the cap, lit red from below
//   wave()      the front of the blast: a wall of dust that runs out over the table (its place comes from sim.js, nukeFront)
//   scorch()    the ground: white hot, then embers and glowing cracks that die down (also under the warhead of the K2-Volga, fallout-fx.js)
// Everything is a function of the age in seconds; sizes, times and colours are chosen by the AI. Looks only.
import * as THREE from 'three';
import { WS } from './models3d.js';
import { PERF } from './perf.js';
import { DAY_AIR } from './day-cycle.js';

const NOISE = `
float hh(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float vn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hh(i), hh(i + vec3(1,0,0)), f.x), mix(hh(i + vec3(0,1,0)), hh(i + vec3(1,1,0)), f.x), f.y), mix(mix(hh(i + vec3(0,0,1)), hh(i + vec3(1,0,1)), f.x), mix(hh(i + vec3(0,1,1)), hh(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fb(vec3 p) { return vn(p) * 0.53 + vn(p * 2.03 + 7.1) * 0.27 + vn(p * 4.1 + 3.7) * 0.2; }
float lump(vec3 p) { vec3 i = floor(p), f = fract(p); float d = 1.0; // round heads side by side, like a cauliflower: 1 on a head, 0 in the fold between them
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 g = vec3(float(x), float(y), float(z)), c = i + g, o = vec3(hh(c), hh(c + 19.7), hh(c + 41.3)); vec3 r = g + o - f; d = min(d, dot(r, r)); }
  return 1.0 - min(1.0, d * 1.25); }
vec3 heat(float t) { // the colour of glowing matter, linear light; above 1 it blooms
  vec3 c = mix(vec3(0.0), vec3(0.22, 0.012, 0.004), smoothstep(0.0, 0.25, t)); c = mix(c, vec3(0.95, 0.10, 0.012), smoothstep(0.22, 0.5, t)); c = mix(c, vec3(1.5, 0.50, 0.07), smoothstep(0.48, 0.75, t));
  c = mix(c, vec3(2.0, 1.35, 0.55), smoothstep(0.72, 1.0, t)); return mix(c, vec3(2.6, 2.3, 1.7), smoothstep(1.0, 1.35, t)); }
`;

/** R: radius of the blast in world units. */
export function mushroom(R, seed) {
  const NU = PERF.on ? 90 : 190, NA = PERF.on ? 64 : 150, n = (NU + 1) * (NA + 1), pos = new Float32Array(n * 3), idx = [];
  for (let i = 0, k = 0; i <= NU; i++) for (let j = 0; j <= NA; j++, k++) { pos[3 * k] = i / NU; pos[3 * k + 1] = (j / NA) * Math.PI * 2; }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + NA + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uR: { value: R }, uSeed: { value: seed }, uAir: DAY_AIR }, transparent: true, side: THREE.DoubleSide,
    vertexShader: NOISE + `
uniform float uT, uR, uSeed; varying vec3 vQ, vN, vP; varying float vU, vL;
// the outline in shares of R: x = distance from the axis, y = height, z = way along the outline
vec3 prof(float u) {
  float e = 1.0 - exp(-uT / 1.7), late = uT * 0.012, H = 0.30 + 1.25 * e + late, Rc = 0.16 + 0.26 * (1.0 - exp(-uT / 0.35)) + 0.36 * e + late * 1.5, Hc = Rc * mix(0.95, 0.66, e), rs = Rc * mix(0.75, 0.27, smoothstep(0.3, 2.6, uT)), y1 = H - Hc * 0.55;
  if (u < 0.45) { float k = u / 0.45, f = pow(1.0 - k, 3.5); return vec3(rs * (1.0 + 0.12 * k) + (0.13 + 0.17 * e) * f, y1 * k, k * 1.5); }
  float k = (u - 0.45) / 0.55, th = -1.5708 + 3.14159 * pow(k, 0.85), c = pow(max(0.0, cos(th)), 0.72), s = sin(th);
  return vec3(s < 0.0 ? max(rs * 1.12, Rc * c) : Rc * c, H + Hc * (s < 0.0 ? 0.55 * s : s), 1.5 + k * 1.9);
}
vec3 at(float u, float a, out vec3 q, out float l) {
  vec3 p = prof(u), dir = vec3(cos(a), 0.0, sin(a)), p2 = prof(min(1.0, u + 0.004)), p0 = prof(max(0.0, u - 0.004)); vec2 t = p2.xy - p0.xy; vec2 nn = normalize(vec2(t.y, -t.x) + 1e-6);
  q = vec3(dir.x * (p.x + 0.12), p.z - uT * 0.16 * exp(-uT * 0.06), dir.z * (p.x + 0.12)) * 5.2 + uSeed; // the pattern climbs the stem and rolls over the cap
  l = lump(q) * 0.68 + lump(q * 2.3 + 5.0) * 0.32; float cap = smoothstep(0.42, 0.6, u), am = (0.05 + 0.13 * cap + 0.05 * (1.0 - smoothstep(0.0, 0.2, u))) * smoothstep(0.0, 0.8, uT + 0.25) * mix(1.0, smoothstep(0.0, 0.1, p.x), step(0.9, u));
  float big = (fb(q * 0.3 + 11.0) - 0.5) * 0.24 * cap;
  p.xy += nn * ((l - 0.45) * am + big); return vec3(dir.x * p.x, max(0.0, p.y), dir.z * p.x) * uR;
}
void main() { float u = position.x, a = position.y, l, l2; vec3 q, q2; vec3 p = at(u, a, q, l), pu = at(min(1.0, u + 0.006), a, q2, l2), pa = at(u, a + 0.045, q2, l2);
  if (u > 0.99) pu = p + (p - at(u - 0.006, a, q2, l2)); vN = normalize(cross(pu - p, pa - p) + 1e-9); vQ = q; vL = l; vU = u; vP = p; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: NOISE + `
uniform float uT, uR; uniform vec3 uAir; varying vec3 vQ, vN, vP; varying float vU, vL;
void main() {
  float f = lump(vQ * 4.6 + 2.0), g = fb(vQ * 3.1), l = vL * 0.62 + f * 0.26 + (g - 0.5) * 0.4, cap = smoothstep(0.44, 0.58, vU), under = cap * (1.0 - smoothstep(0.62, 0.78, vU));
  float patch_ = fb(vQ * 0.55 + 31.0), t0 = 1.55 * exp(-uT / 5.2); // how hot the whole cloud still is
  float t = t0 * (0.42 + 0.95 * l) + (patch_ - 0.52) * 1.25 * smoothstep(0.4, 2.5, uT) * exp(-uT / 9.0) + under * 0.28 * exp(-uT / 6.0) + (1.0 - cap) * 0.12 * exp(-uT / 5.0); // hot heads, dark folds; the roll below the cap burns longest
  float seam = (1.0 - smoothstep(0.12, 0.42, l)) * smoothstep(3.0, 7.0, uT) * exp(-max(0.0, uT - 7.0) / 4.0); t += seam * 0.42; // when the crust has gone dark the fire still shows in the folds
  vec3 e = heat(clamp(t, 0.0, 1.5)), n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0); float lit = 0.35 + 0.65 * max(0.0, dot(normalize(abs(vN.y) > 0.0 ? vec3(vN.x, abs(vN.y) * sign(n.y + 0.4), vN.z) : n), normalize(vec3(-0.6, 0.6, -0.3))));
  vec3 soot = mix(vec3(0.028, 0.017, 0.014), vec3(0.16, 0.115, 0.095), l) * lit * (0.35 + 0.65 * smoothstep(2.0, 9.0, uT)) * uAir * uAir;
  soot += vec3(0.30, 0.03, 0.008) * (1.0 - smoothstep(0.0, 1.5, vP.y / uR)) * exp(-uT / 4.5) * l; // the burning ground lights it from below
  float gone = smoothstep(9.5, 15.5, uT), al = smoothstep(gone * 1.25 - 0.25, gone * 1.25 + 0.02, l * 0.6 + g * 0.4) * (1.0 - smoothstep(14.5, 16.0, uT)); al *= smoothstep(0.0, 0.07, vP.y / uR + 0.02);
  if (al < 0.01) discard;
  gl_FragColor = vec4(soot + e, al); }`,
  });
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = 8.2;
  return { mesh: m, end: 16, set(t) { m.visible = t >= 0 && t < 16; mat.uniforms.uT.value = Math.max(0, t); mat.depthWrite = t < 10; } };
}

const sheet = (R, k, frag, order, uniforms) => {
  const mat = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uK: { value: 1 }, uSeed: { value: 0 }, uAir: DAY_AIR, ...uniforms }, transparent: true, depthWrite: false, premultipliedAlpha: true, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `varying vec2 vC; void main() { vC = position.xz / ${R.toFixed(5)}; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`, fragmentShader: NOISE + 'uniform float uT, uK, uSeed; uniform vec3 uAir; varying vec2 vC;\n' + frag });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * R * k, 2 * R * k).rotateX(-Math.PI / 2), mat); m.renderOrder = order; m.frustumCulled = false; return { mesh: m, u: mat.uniforms };
};

/** The vapour: a thin torn disc that spreads round the cap. */
export function ring(R, seed) {
  const s = sheet(R, 2.4, `void main() { float d = length(vC), o = 0.7 + 1.45 * (1.0 - exp(-max(0.0, uT - 1.2) / 2.2)); vec3 p = vec3(vC * 2.2, uSeed + uT * 0.05); float n = fb(p), m = fb(vec3(vC * 6.0, uSeed + 4.0));
    float a = smoothstep(o, o * 0.72, d + (n - 0.5) * 0.5) * smoothstep(o * 0.28, o * 0.75, d) * smoothstep(0.25, 0.7, n * 0.7 + m * 0.4) * smoothstep(1.2, 2.6, uT) * (1.0 - smoothstep(6.0, 11.0, uT)) * 0.62;
    vec3 c = mix(vec3(0.85, 0.16, 0.025), vec3(0.12, 0.03, 0.02), smoothstep(3.0, 9.0, uT)) * (0.5 + m) * mix(1.5, 0.6, smoothstep(0.4, o, d)); gl_FragColor = vec4(c * a, a); }`, 8.6);
  s.u.uSeed.value = seed;
  return { mesh: s.mesh, set(t) { s.mesh.visible = !PERF.on && t > 1.2 && t < 11; s.u.uT.value = t; s.mesh.position.y = R * (0.62 + 1.25 * (1 - Math.exp(-t / 1.7))); } };
}

/** The ground. secs: how long it stays dangerous (the glow in the cracks lasts as long); hot: 1 = the bomb. set(age). */
export function scorch(R, seed, secs, hot = 1) {
  const s = sheet(R, 2.5, `uniform float uSecs, uHot;
void main() { float d = length(vC); if (d > 2.5) discard; vec3 p = vec3(vC * 3.0, uSeed); float n = fb(p), m = fb(p * 3.3 + 9.0), x = fb(p * 9.0 + 2.0);
  float rag = d + (n - 0.5) * 0.30 + (m - 0.5) * 0.14, in_ = 1.0 - smoothstep(0.80, 1.06, rag), k = uT / uSecs; // a torn edge, no circle
  vec2 w = vec2(fb(p * 2.0 + 21.0), fb(p * 2.0 + 47.0)) - 0.5; float c1 = abs(vn(vec3(vC * 7.0 + w * 2.6, uSeed + 3.0)) - 0.5), c2 = abs(vn(vec3(vC * 17.0 + w * 3.4, uSeed + 8.0)) - 0.5), cr = max(1.0 - smoothstep(0.0, 0.055, c1), (1.0 - smoothstep(0.0, 0.07, c2)) * 0.7); // cracks
  float cool = uT / mix(5.5, 1.6, smoothstep(0.1, 1.0, d)), t = 1.5 * uHot * exp(-cool) * (0.75 + 0.5 * m); // the rim goes dark first, the middle last
  float ember = smoothstep(0.52, 0.78, m * 0.6 + x * 0.5) * 0.62 * exp(-k * 2.2) * (0.8 + 0.2 * sin(uT * 3.0 + n * 40.0)), glow = cr * mix(1.05, 0.34, smoothstep(0.0, 0.95, k)) * (0.85 + 0.15 * sin(uT * 2.1 + m * 30.0)) * mix(1.0, 0.55, smoothstep(0.2, 1.0, d));
  t = max(t, max(ember, glow * uHot)); vec3 e = heat(clamp(t, 0.0, 1.4)) * in_ * smoothstep(0.0, 0.12, uT);
  float a = in_ * (0.80 + 0.17 * (1.0 - d)) * smoothstep(0.0, 0.25, uT); a = max(a, 0.42 * (1.0 - smoothstep(0.85, 1.5, rag)) * smoothstep(0.1, 1.2, uT)); // soot blown out over the sand
  vec3 col = mix(vec3(0.012, 0.009, 0.008), vec3(0.055, 0.043, 0.036), m * x * 2.2) * uAir;
  e += vec3(0.75, 0.10, 0.015) * exp(-d * d * 1.3) * exp(-uT / 4.0) * uHot * smoothstep(0.0, 0.2, uT); // firelight on the sand round about
  gl_FragColor = vec4((col * a + e) * uK, a * uK); }`, 8, { uSecs: { value: secs }, uHot: { value: hot } });
  s.u.uSeed.value = seed; s.mesh.position.y = 3 * WS;
  return { mesh: s.mesh, set(t) { s.mesh.visible = t >= 0; s.u.uT.value = Math.max(0, t); s.u.uK.value = Math.max(0, Math.min(1, (secs - t) / 2)); } };
}

/** Sparks that rise from the hot ground. */
export function embers(R, seed, N, high) {
  let s = Math.floor(seed * 977) + 11; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647), geo = new THREE.BufferGeometry(), S = Array.from({ length: N }, () => ({ a: rnd() * 6.283, r: Math.sqrt(rnd()), h: rnd(), v: 0.10 + rnd() * 0.22, w: rnd() * 6.283 }));
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  const m = new THREE.Points(geo, new THREE.PointsMaterial({ vertexColors: true, size: 2.4, sizeAttenuation: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.frustumCulled = false; m.renderOrder = 8.4;
  return { mesh: m, set(t, k) {
    m.visible = k > 0.01; if (!m.visible) return; m.material.opacity = k; const p = geo.attributes.position, c = geo.attributes.color;
    S.forEach((e, i) => { const h = (e.h + t * e.v) % 1, r = e.r * R * 0.92, l = Math.sin(h * Math.PI) * (0.6 + 0.4 * Math.sin(t * 9 + e.w)); p.setXYZ(i, Math.cos(e.a) * r + Math.sin(t * 0.7 + e.w) * h * R * 0.05, h * high, Math.sin(e.a) * r + Math.cos(t * 0.6 + e.w) * h * R * 0.05); c.setXYZ(i, 1.6 * l, 0.52 * l * (1 - 0.6 * h), 0.08 * l * (1 - h)); });
    p.needsUpdate = c.needsUpdate = true; } };
}

/** The wall of dust of the blast wave. set(front, k): radius in world units, k = 1 → 0 while it dies away. */
export function wave(R, seed) {
  const NU = PERF.on ? 14 : 30, NA = PERF.on ? 140 : 360, n = (NU + 1) * (NA + 1), pos = new Float32Array(n * 3), idx = [];
  for (let i = 0, k = 0; i <= NU; i++) for (let j = 0; j <= NA; j++, k++) { pos[3 * k] = i / NU; pos[3 * k + 1] = (j / NA) * Math.PI * 2; }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + NA + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
  const mat = new THREE.ShaderMaterial({ uniforms: { uF: { value: R }, uK: { value: 1 }, uR: { value: R }, uSeed: { value: seed }, uAir: DAY_AIR }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: NOISE + `uniform float uF, uR, uSeed; varying vec3 vQ; varying float vU, vH;
void main() { float u = position.x, a = position.y, far = uF / uR; vec2 dir = vec2(cos(a), sin(a)); vec3 q = vec3(dir * far * 2.4, u * 3.0 + uSeed); float n = fb(q * 1.7), l = lump(q * 1.3);
  float w = uR * (0.9 + 0.2 * far), h = uR * 0.46 * smoothstep(0.0, 0.14, u) * pow(max(1.0 - u, 0.0), 1.6) * (0.55 + 0.75 * n + 0.45 * l); // steep in front, thinning out behind
  float r = uF - w * u + uR * 0.10 * (l - 0.5) * smoothstep(0.0, 0.1, u); vQ = q; vU = u; vH = l; gl_Position = projectionMatrix * modelViewMatrix * vec4(dir.x * r, h + 0.01, dir.y * r, 1.0); }`,
    fragmentShader: NOISE + `uniform float uF, uR, uK; uniform vec3 uAir; varying vec3 vQ; varying float vU, vH;
void main() { float far = uF / uR, m = fb(vQ * 4.0), f = fb(vQ * 11.0), hot = exp(-(far - 1.0) * 0.75);
  vec3 dust = mix(vec3(0.20, 0.13, 0.085), vec3(0.62, 0.47, 0.32), vH * 0.5 + m * 0.6) * uAir * uAir;
  vec3 c = dust + heat(clamp(hot * (0.55 + 0.6 * m) * (1.0 - vU * 0.6), 0.0, 1.2)) * 0.7;
  float a = uK * smoothstep(0.0, 0.08, vU) * pow(max(1.0 - vU, 0.0), 0.8) * (0.35 + 0.65 * smoothstep(0.2, 0.55, m * 0.65 + f * 0.25 + vH * 0.25)); if (a < 0.01) discard; gl_FragColor = vec4(c, a); }` });
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = 8.1;
  return { mesh: m, set(front, k) { m.visible = k > 0.01; mat.uniforms.uF.value = front; mat.uniforms.uK.value = k; } };
}
