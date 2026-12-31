// waterfall.js - a waterfall down a slope of a map with heights (Bene 01.01.2027: Citadel, from the cliff into the spring lake). Picture only: the rules never read it.
// The item says where the spring rises (x, y) and which way it runs (r: 0 = towards larger y). The way down is worked out from the ground: the water runs over a ledge until the ground lies
// far enough below, falls, runs on, falls again, and ends in the first water it meets.
import * as THREE from 'three';
import { WS } from './models3d.js';
import { WIND } from './world-plants.js';
import { DAY_AIR } from './day-cycle.js';
import { heightAt } from './map-height.js';
import { fallLine } from './waterfall-line.js';
import { PERF } from './perf.js';

const HALF = [58, 100]; // half width at the top and at the foot, field units

const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; };
const geo = (P, I, more) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); for (const [n, a, k] of more) g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); g.setIndex(I); g.computeVertexNormals(); return g; };
const net = (rows, cols) => { const I = []; for (let r = 0; r + 1 < rows; r++) for (let c = 0; c + 1 < cols; c++) { const a = r * cols + c, b = a + cols; I.push(a, a + 1, b, b, a + 1, b + 1); } return I; };

const NOISE = `float fh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float fn(vec2 p) { vec2 i = floor(p), u = fract(p); u = u * u * (3.0 - 2.0 * u); return mix(mix(fh(i), fh(i + vec2(1.0, 0.0)), u.x), mix(fh(i + vec2(0.0, 1.0)), fh(i + vec2(1.0, 1.0)), u.x), u.y); }\n`;
/** Running water: pale green where it runs flat, white threads where it falls. vA: across (-1..1), way (field units), steepness, 1 at both ends. */
function runMaterial() {
  const m = new THREE.MeshPhongMaterial({ color: 0xffffff, specular: 0x4a463c, shininess: 60, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uWT = WIND.t; sh.vertexShader = 'attribute vec4 aRun; varying vec4 vA;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vA = aRun;');
    sh.fragmentShader = 'uniform float uWT; varying vec4 vA;\n' + NOISE + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float t = uWT, st = vA.z, far = smoothstep(0.02, 0.12, fwidth(vA.x)), along = vA.y / 46.0 - t * 3.1; // the way counts longer where it is steep, so one speed looks right on both
        float thread = fn(vec2(vA.x * 13.0 + 0.7 * fn(vec2(vA.x * 3.0, along * 0.5)), along * 0.55)), fine = fn(vec2(vA.x * 34.0, along * 1.3)), puff = fn(vec2(vA.x * 4.5 + 7.0, along * 1.7));
        float white = mix(0.22 * smoothstep(0.5, 0.85, puff) + 0.12 * fine, 0.42 + 0.5 * smoothstep(0.25, 0.75, mix(thread, fine, 0.35 * (1.0 - far))), st);
        white = max(white, 0.75 * vA.w * smoothstep(0.25, 0.7, puff)); // it boils where it lands
        diffuseColor.rgb = mix(vec3(0.16, 0.30, 0.29), vec3(0.90, 0.95, 0.95), clamp(white, 0.0, 1.0));
        float side = abs(vA.x) + 0.22 * (fn(vec2(vA.x * 2.0 + 3.0, along * 0.8)) - 0.5); diffuseColor.a = (1.0 - smoothstep(0.78, 1.0, side)) * mix(0.86, 0.72 + 0.28 * thread, st); }`);
  };
  m.customProgramCacheKey = () => 'map-waterfall-1'; return m;
}
/** The foam on the lake round the place where the water lands. */
function foamMaterial() {
  const m = new THREE.MeshLambertMaterial({ color: 0xf2f7f5, transparent: true, depthWrite: false });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uWT = WIND.t; sh.vertexShader = 'varying vec2 vF;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vF = uv * 2.0 - 1.0;').replace('#include <uv_vertex>', '#include <uv_vertex>\n');
    sh.fragmentShader = 'uniform float uWT; varying vec2 vF;\n' + NOISE + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float r = length(vF), a = atan(vF.y, vF.x), n = fn(vec2(a * 3.0 + 9.0, r * 7.0 - uWT * 0.9)) * 0.6 + fn(vF * 9.0 + vec2(uWT * 0.3, -uWT * 0.5)) * 0.5; // it drifts outwards and thins out
        diffuseColor.a = smoothstep(0.32 + 0.75 * r, 0.62 + 0.75 * r, n + 0.32) * (1.0 - smoothstep(0.55, 1.0, r)) * 0.85; }`);
  };
  m.customProgramCacheKey = () => 'map-fall-foam-1'; return m;
}
/** The mist over the foot: soft puffs that rise and fade, all worked out in the shader from the time. */
function mistMaterial() {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uWT: WIND.t, uAir: DAY_AIR, uPx: { value: 1 } },
    vertexShader: `attribute vec3 aP; uniform float uWT, uPx; varying float vL; varying float vR; varying float vN;
      void main() { float l = fract(uWT * aP.x + aP.y); vL = l; vR = aP.y; vec3 p = position + vec3(0.3 * l * (aP.z - 0.5), l * (0.22 + 0.3 * aP.z), 0.35 * l); vec4 q = modelViewMatrix * vec4(p, 1.0), d = projectionMatrix * (q + vec4(0.0, 0.0, 0.9, 0.0)); gl_Position = projectionMatrix * q; gl_Position.z = d.z / d.w * gl_Position.w; // a little nearer, so that the water does not cut the puffs off
        gl_PointSize = min(220.0, (0.35 + 0.65 * l) * uPx * projectionMatrix[1][1] / gl_Position.w); vN = 0.08 + 0.92 * smoothstep(14.0, 60.0, gl_PointSize); } // from far away the puffs lie on top of each other`,
    fragmentShader: `uniform vec3 uAir; varying float vL; varying float vR; varying float vN;\n${NOISE}
      void main() { vec2 p = gl_PointCoord * 2.0 - 1.0; float r = length(p), n = fn(p * 2.2 + vR * 40.0); float a = smoothstep(1.0, 0.15, r + 0.35 * (n - 0.5)) * smoothstep(0.0, 0.18, vL) * (1.0 - vL) * 0.13 * vN; if (a < 0.004) discard; gl_FragColor = vec4(vec3(0.86, 0.89, 0.90) * pow(uAir, vec3(2.6)), a);\n#include <colorspace_fragment>\n }` });
}

let mats = null, photo = null;
const all = () => { if (!mats) { photo = new THREE.TextureLoader().load('/textures/ground/rock.webp'); photo.wrapS = photo.wrapT = THREE.RepeatWrapping; photo.colorSpace = THREE.SRGBColorSpace; photo.anisotropy = 4; mats = { rock: new THREE.MeshLambertMaterial({ map: photo, vertexColors: true }), run: runMaterial(), foam: foamMaterial(), mist: mistMaterial() }; } return mats; }; // shared by all maps, kept

/** The waterfall of an item as a group, in world units round the corner (0, 0) of the map. level: the height of the water there (field units). */
export function waterfall(map, f, item, level) {
  const L = f && fallLine(map, f, item, level); if (!L) return null;
  const M = all(), g = new THREE.Group(), a = (item.r * Math.PI) / 180, ax = Math.cos(a), ay = Math.sin(a), total = L[L.length - 1].s, seed = item.s % 97;
  const half = (q) => { const k = q.s / total; return (HALF[0] + (HALF[1] - HALF[0]) * k) * (0.74 + 0.5 * noise(q.s / 52, seed)); };
  const lands = (i) => { let w = 0; for (let k = Math.max(0, i - 14); k <= i; k++) if (L[k].f > 0.5) w = Math.max(w, 1 - (L[i].s - L[k].s) / 60); return L[i].f > 0.6 && L[Math.min(L.length - 1, i + 5)].f > 0.6 ? 0 : w; };
  { // the water
    const P = [], R = [], N = 13; let way = 0;
    L.forEach((q, i) => { const h = half(q); if (i) way += (q.s - L[i - 1].s) * (1 - 0.45 * q.f); const land = lands(i); for (let c = 0; c < N; c++) { const u = (c / (N - 1)) * 2 - 1, w = u * h, bulge = (1 - u * u) * 5 * (0.4 + q.f), tuck = q.z - 5 * Math.abs(u) ** 6; P.push((q.x + ax * w - ay * bulge) * WS, Math.max(level + 1, tuck) * WS, (q.y + ay * w + ax * bulge) * WS); R.push(u, way, q.f, land); } });
    const o = new THREE.Mesh(geo(P, net(L.length, N), [['aRun', R, 4]]), M.run); o.renderOrder = 4; o.receiveShadow = true; g.add(o);
  }
  const P = [], C = [], T = [], I = [], tone = (x, y, z, wet, pale = 0) => { const b = 0.5 + 0.5 * Math.sin(z / 17 + 2.2 * noise(x / 90, y / 90)), k = (0.82 + 0.36 * noise(x / 23, y / 23 + z / 19)) * (1 - 0.42 * wet); C.push((0.92 - 0.16 * b) * k, (0.70 - 0.22 * b + 0.2 * pale) * k, (0.52 - 0.22 * b + 0.34 * pale) * k); };
  { // the rock it runs over: a bed, two banks, and flanks that go down into the slope
    const U = [-2.9, -2.35, -1.9, -1.55, -1.28, -1.08, -0.92, -0.5, 0, 0.5, 0.92, 1.08, 1.28, 1.55, 1.9, 2.35, 2.9], rows = L.filter((q, i) => i % 2 === 0 || q.f > 0.3 || i === L.length - 1);
    for (const q of rows) { const h = half(q); for (const u of U) {
      const k = Math.abs(u), jag = noise(q.s / 26 + seed, u * 3.1) - 0.5, jag2 = noise(q.s / 11, u * 7 + seed) - 0.5, w = u * h * (1 + 0.12 * jag), out = k < 1 ? -9 * q.f : (10 + 34 * jag + 12 * jag2) * q.f; // out: the banks stand forward of the falling water
      const x = q.x + ax * w - ay * out, y = q.y + ay * w + ax * out, floor = heightAt(f, x, y) - 16, bank = q.z + 9 + 30 * (jag + 0.3) + 10 * jag2, fall = Math.min(1, Math.max(0, (k - 1.28) / 1.62));
      const z = k < 1 ? q.z - 8 : Math.max(floor, bank + (floor - bank) * fall ** 0.8); P.push(x * WS, z * WS, y * WS); T.push((w + 3000) / 260, q.s / 260); tone(x, y, z, k < 1.3 ? 1 : k < 1.6 ? 0.5 : 0); } }
    I.push(...net(rows.length, U.length));
  }
  const ball = new THREE.IcosahedronGeometry(1, 1), B = ball.attributes.position, stone = (x, y, r, wet) => { // loose rocks along the banks and at the foot
    const z = heightAt(f, x, y), base = P.length / 3, sx = 0.8 + 0.5 * hash(x, 3), sy = 0.8 + 0.5 * hash(y, 5), sz = 0.6 + 0.35 * hash(x, y), low = Math.max(z, level - 6);
    for (let i = 0; i < B.count; i++) { const n = 0.6 + 0.75 * noise(B.getX(i) * 1.9 + x, B.getY(i) * 1.9 + B.getZ(i) * 1.6 + y), px = x + B.getX(i) * r * sx * n, py = y + B.getZ(i) * r * sy * n, pz = low + (B.getY(i) * sz + 0.2) * r * n; P.push(px * WS, pz * WS, py * WS); T.push((px + pz) / 260, (py + pz) / 260); tone(px, py, pz, wet, 1); I.push(base + i); }
  };
  L.forEach((q, i) => { if (i % 5) return; for (const m of [-1, 1]) { const r = hash(i + seed, m); if (r < 0.45) { const w = m * half(q) * (1.35 + 0.9 * hash(i, m + 9)); stone(q.x + ax * w, q.y + ay * w, 9 + 34 * hash(i * 3, m + 2) ** 2, 0.3); } } });
  const foot = L.findIndex((q, i) => q.z <= level + 6 && i > 4), F = L[foot < 0 ? L.length - 1 : foot];
  for (let i = 0; i < 15; i++) { const t = -1.25 + (2.5 * i) / 14, r = HALF[1] * (1.25 + 0.4 * hash(i, seed)); if (Math.abs(t) < 0.55 && hash(i, 4) < 0.7) continue; const w = Math.sin(t) * r * 1.15, v = Math.cos(t) * r * 0.75 - 40; stone(F.x + ax * w - ay * v, F.y + ay * w + ax * v, 14 + 24 * hash(i, 8), 0.7); }
  const rock = new THREE.Mesh(geo(P, I, [['color', C, 3], ['uv', T, 2]]), M.rock); rock.castShadow = rock.receiveShadow = true; g.add(rock); ball.dispose();
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.7).rotateX(-Math.PI / 2), M.foam); foam.position.set((F.x - ay * 55) * WS, (level + 0.8) * WS, (F.y + ax * 55) * WS); foam.rotation.y = -a; foam.renderOrder = 3; g.add(foam);
  { // mist where it lands: most of it at the foot, a little on the ledge
    const Q = [], A = [], mid = L.find((q, i) => i > 3 && q.f < 0.3 && L[i - 1].f >= 0.3) ?? F;
    for (let i = 0; i < 34; i++) { const q = i < 25 ? F : mid, w = (hash(i, 21) * 2 - 1) * half(q) * 1.05, v = 14 + 60 * hash(i, 22); Q.push((q.x + ax * w - ay * v) * WS, (q.z + 4) * WS, (q.y + ay * w + ax * v) * WS); A.push(0.16 + 0.16 * hash(i, 23), hash(i, 24), hash(i, 25)); }
    const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); e.setAttribute('aP', new THREE.Float32BufferAttribute(A, 3)); const o = new THREE.Points(e, M.mist); o.frustumCulled = false; o.renderOrder = 6;
    const size = new THREE.Vector2(); o.onBeforeRender = (r) => { M.mist.uniforms.uPx.value = (r.getRenderTarget()?.height ?? r.getDrawingBufferSize(size).y) / 2; o.material.visible = !PERF.on; }; g.add(o);
  }
  return g;
}
