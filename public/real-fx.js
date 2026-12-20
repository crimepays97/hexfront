// real-fx.js - EXPERIMENT (Ben 20.12.2026, switch ?real, see real.js): realistic explosions, smoke, muzzle blasts and dust. Looks only.
// Own particle pool and two own instanced meshes (solid + additive) with their own atlas of 256 px cells that are painted here pixel by pixel:
// billowing smoke, dust, turbulent fire, clods, flash, ground rings, soot. The smoke is LIT in the shader: the atlas keeps a height field
// (red), the fragment shader looks towards the sun in the atlas and so gets a bright top, a dark underside and self-shadowing, whatever the
// sprite's rotation. Quads are sorted by depth (far to near) in onBeforeRender, so overlapping puffs build up volume instead of flickering.
// Hooks (marked "real") sit in shot-fx.js (burst, muzzle of cannons), bomb-fx.js and rocket-fx.js; without ?real nothing here is created.
// Remove it again: delete this file and the lines marked "real" (see real.js).
import * as THREE from 'three';
import { REAL } from './real.js';
import { PERF } from './perf.js';
import { WS } from './models3d.js';

const N = 256, GX = 4, GY = 5;
export const RC = { smokeA: 0, smokeB: 1, smokeC: 2, smokeD: 3, dustA: 4, dustB: 5, fireA: 6, fireB: 7, flash: 8, glow: 9, wave: 10, scorch: 11, chunk: 12, streak: 13, shock: 14, star: 15, lick: 16, spark: 17 };

// ---------- painting ----------
function ihash(x, y, s) { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function vnoise(x, y, s) {
  const i = Math.floor(x), j = Math.floor(y), fu = x - i, fv = y - j, a = fu * fu * fu * (fu * (fu * 6 - 15) + 10), b = fv * fv * fv * (fv * (fv * 6 - 15) + 10);
  return (ihash(i, j, s) * (1 - a) + ihash(i + 1, j, s) * a) * (1 - b) + (ihash(i, j + 1, s) * (1 - a) + ihash(i + 1, j + 1, s) * a) * b;
}
function fbm(x, y, s, o = 4) { let a = 0.5, f = 1, sum = 0, n = 0; for (let k = 0; k < o; k++) { sum += a * vnoise(x * f, y * f, s + k * 17); n += a; a *= 0.5; f *= 2.03; } return sum / n; }
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// a cell returns [height, albedo, unused, alpha]; the shader lights smoke by the height, fire and light use albedo only
function smokeCell(seed, nb, spread, rmin, rmax, crisp) {
  const rng = mulberry(seed), B = [];
  for (let i = 0; i < nb; i++) { const an = rng() * 6.283, rr = Math.sqrt(rng()) * spread; B.push([Math.cos(an) * rr, Math.sin(an) * rr, rmin + rng() * (rmax - rmin)]); }
  return (u, v) => {
    const wx = fbm(u * 1.7 + seed, v * 1.7, seed, 3), wy = fbm(u * 1.7 + 3.1, v * 1.7 + seed, seed + 9, 3), uu = u + (wx - 0.5) * 0.5, vv = v + (wy - 0.5) * 0.5;
    let q = 1; for (const [bx, by, br] of B) { const d = Math.hypot(uu - bx, vv - by) / br; if (d < 1) { const t = 1 - d; q *= 1 - t * t * (3 - 2 * t) * 0.94; } }
    let h = 1 - q; const det = fbm(u * 5.5 + seed * 2, v * 5.5, seed + 3, 4), fine = fbm(u * 15, v * 15, seed + 8, 2);
    h *= (0.62 + 0.7 * det) * (0.9 + 0.2 * fine) * sm(1.0, 0.62, Math.hypot(u, v));
    return [Math.min(1, h * 1.15), 0.62 + 0.5 * fbm(u * 9 + 4, v * 9, seed + 21, 3) - 0.2 * (1 - det), 0, sm(0.0, crisp, h)];
  };
}
function fireCell(seed) {
  return (u, v) => {
    const wx = fbm(u * 2.2 + seed, v * 2.2, seed, 4), wy = fbm(u * 2.2 + 5, v * 2.2 + seed, seed + 4, 4), uu = u + (wx - 0.5) * 0.9, vv = v + (wy - 0.5) * 0.9;
    const d = Math.hypot(uu * 0.9, vv), core = Math.max(0, 1 - d / 0.95), t1 = fbm(u * 6 + seed, v * 6, seed + 7, 4);
    const h = Math.pow(core, 0.85) * (0.55 + 0.9 * t1) * sm(1.0, 0.7, Math.hypot(u, v)), br = 0.1 + 1.1 * Math.pow(Math.min(1, core * 1.15), 1.1) * (0.3 + 1.0 * fbm(u * 7, v * 7, seed + 11, 4));
    return [br, br, br, sm(0.03, 0.34, h)];
  };
}
const CELLS = {
  [RC.smokeA]: smokeCell(11, 10, 0.5, 0.2, 0.42, 0.75), [RC.smokeB]: smokeCell(23, 8, 0.55, 0.24, 0.46, 0.75), [RC.smokeC]: smokeCell(37, 12, 0.5, 0.16, 0.36, 0.7),
  [RC.smokeD]: smokeCell(51, 5, 0.45, 0.3, 0.55, 0.6), // wispy, long drifting smoke
  [RC.dustA]: smokeCell(63, 6, 0.55, 0.28, 0.55, 0.6), [RC.dustB]: smokeCell(77, 7, 0.6, 0.25, 0.5, 0.6),
  [RC.fireA]: fireCell(5), [RC.fireB]: fireCell(19),
  [RC.flash]: (u, v) => { const d = Math.hypot(u, v), a = Math.pow(Math.max(0, 1 - d), 2.2); return [1, 1, 1, Math.min(1, a * 1.6)]; },
  [RC.glow]: (u, v) => { const d = Math.hypot(u, v), a = Math.exp(-d * d * 4.5) * sm(1, 0.8, d); return [1, 1, 1, a]; },
  [RC.wave]: (u, v) => { // a ring of dust seen from above, lumpy
    const d = Math.hypot(u, v), an = Math.atan2(v, u), w = 0.7 + 0.06 * fbm(an * 2, 3, 2, 3) * 4 - 0.12, n = fbm(u * 4 + 9, v * 4, 31, 4), ring = Math.max(0, 1 - Math.abs(d - w) / (0.26 + 0.1 * n)), h = ring * (0.5 + 0.8 * n) * sm(1, 0.9, d);
    return [Math.min(1, h * 1.2), 0.75 + 0.3 * n, 0, sm(0.04, 0.4, h)];
  },
  [RC.scorch]: (u, v) => { const n = fbm(u * 3 + 2, v * 3, 8, 4), an = Math.atan2(v, u), d = Math.hypot(u, v) * (1 + 0.28 * (fbm(an * 1.5, 1, 4, 3) - 0.5)) + (n - 0.5) * 0.45, a = Math.pow(Math.max(0, 1 - d), 1.1) * 1.25 * (0.75 + 0.4 * n); const g = 0.12 + 0.3 * (1 - Math.min(1, d)) * fbm(u * 10, v * 10, 6, 3); return [0, g, 0, Math.min(1, a)]; },
  [RC.chunk]: (u, v) => { const an = Math.atan2(v, u), r = 0.62 + 0.07 * Math.sin(an * 3 + 1) + 0.045 * Math.sin(an * 5 + 2), d = Math.hypot(u, v), n = fbm(u * 6, v * 6, 4, 3); const h = Math.sqrt(Math.max(0, 1 - (d / r) ** 2)) * (0.8 + 0.4 * n); return [h, 0.55 + 0.5 * n, 0, sm(r + 0.04, r - 0.04, d)]; },
  [RC.streak]: (u, v) => { const t = (u + 1) / 2, wd = 0.1 + 0.62 * t * t, body = Math.max(0, 1 - Math.abs(v) / wd) * Math.pow(t, 1.3), head = Math.max(0, 1 - Math.hypot((u - 0.72) / 0.26, v / 0.8)); return [1, 1, 1, Math.min(1, body * 0.9 + head * 1.2) * sm(1, 0.9, u)]; },
  [RC.shock]: (u, v) => { const d = Math.hypot(u, v), n = fbm(u * 6, v * 6, 9, 3); return [1, 1, 1, Math.max(0, 1 - Math.abs(d - 0.82) / (0.07 + 0.05 * n)) * (0.55 + 0.6 * n)]; },
  [RC.star]: (u, v) => { // a muzzle flash seen from the side: a hot core and uneven tongues
    const d = Math.hypot(u, v), an = Math.atan2(v, u); let s = 0;
    for (const [a0, len, wd] of [[0, 0.98, 0.14], [1.15, 0.62, 0.17], [-1.2, 0.7, 0.17], [2.5, 0.46, 0.22], [-2.55, 0.44, 0.22], [0.55, 0.5, 0.12], [-0.5, 0.56, 0.12], [3.1, 0.36, 0.2]]) { let da = an - a0; da = Math.atan2(Math.sin(da), Math.cos(da)); s = Math.max(s, Math.max(0, 1 - Math.abs(da) / wd) * Math.max(0, 1 - d / len)); }
    const n = fbm(u * 5, v * 5, 13, 3);
    return [1, 1, 1, Math.min(1, Math.max(Math.pow(Math.max(0, 1 - d / 0.4), 1.3), Math.pow(s, 0.8)) * (0.8 + 0.4 * n))];
  },
  [RC.lick]: (u, v) => { const t = (u + 1) / 2, n = fbm(u * 6, v * 5, 6, 4), wd = (0.2 + 0.5 * Math.sin(Math.min(1, t * 1.6) * Math.PI * 0.75)) * (1 - 0.75 * t * t) * (0.7 + 0.6 * n); const a = Math.max(0, 1 - Math.abs(v) / Math.max(0.02, wd)) * (1 - t * t) * (0.75 + 0.5 * n) * sm(-1, -0.86, u); return [1, 0.5 + a, 1, Math.min(1, a)]; },
  [RC.spark]: (u, v) => { const d = Math.hypot(u, v); return [1, 1, 1, Math.max(Math.max(0, 1 - d / 0.3), 0.35 * Math.max(0, 1 - d))]; },
};
function atlas() {
  const c = document.createElement('canvas'); c.width = N * GX; c.height = N * GY; const g = c.getContext('2d');
  for (const [cell, fn] of Object.entries(CELLS)) {
    const img = g.createImageData(N, N), D = img.data;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const [r, gr, b, a] = fn((x + 0.5) / N * 2 - 1, (y + 0.5) / N * 2 - 1), p = (y * N + x) * 4, e = Math.min(1, Math.min(x, y, N - 1 - x, N - 1 - y) / 5);
      D[p] = 255 * Math.max(0, Math.min(1, r)); D[p + 1] = 255 * Math.max(0, Math.min(1, gr)); D[p + 2] = 255 * Math.max(0, Math.min(1, b)); D[p + 3] = 255 * Math.max(0, Math.min(1, a)) * e;
    }
    g.putImageData(img, (cell % GX) * N, Math.floor(cell / GX) * N);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.premultiplyAlpha = false;
  return t;
}

/** A seamless tile of lit smoke billows for the fog of war (Ben 21.12.2026: the fog should look like the smoke of the other effects). The puffs are the smoke cells of the atlas,
 *  lit like in FS above (bright side towards the sun, dark underside) but baked once on the CPU, so the fog shader only has to read one texture. Returns a texture (RGBA, repeat). */
export function fogTile(size = 1024, puffs = 80, seed = 7) {
  const SP = 128, sun = [0.5, 0.86], len = Math.hypot(sun[0], sun[1]), L = [sun[0] / len, sun[1] / len];
  let rs = seed; const rnd = () => { rs = (rs * 1664525 + 1013904223) >>> 0; return rs / 4294967296; };
  const sprites = [RC.smokeA, RC.smokeB, RC.smokeC, RC.smokeD].map((cell) => {
    const fn = CELLS[cell], H = new Float32Array(SP * SP), G = new Float32Array(SP * SP), A = new Float32Array(SP * SP);
    for (let y = 0; y < SP; y++) for (let x = 0; x < SP; x++) { const v = fn((x + 0.5) / SP * 2 - 1, (y + 0.5) / SP * 2 - 1), i = y * SP + x, e = Math.min(1, Math.min(x, y, SP - 1 - x, SP - 1 - y) / 3); H[i] = v[0]; G[i] = v[1]; A[i] = v[3] * e; }
    const at = (x, y) => H[Math.max(0, Math.min(SP - 1, Math.round(y))) * SP + Math.max(0, Math.min(SP - 1, Math.round(x)))];
    const c = document.createElement('canvas'); c.width = c.height = SP; const g = c.getContext('2d'), img = g.createImageData(SP, SP), D = img.data;
    for (let y = 0; y < SP; y++) for (let x = 0; x < SP; x++) {
      const i = y * SP + x, h0 = H[i], dx = L[0] * SP, dy = -L[1] * SP; // towards the sun on the picture: right and up
      const lit = Math.max(0, Math.min(1, 0.5 + (h0 - at(x + dx * 0.006, y + dy * 0.006)) * 9 + (h0 - at(x + dx * 0.022, y + dy * 0.022)) * 2.6 + (h0 - at(x + dx * 0.05, y + dy * 0.05)) * 1.2));
      const k = Math.min(1, Math.max(0, (h0 - 0.15) / 0.85)), dark = 1 - 0.22 * k * k * (3 - 2 * k), gg = G[i];
      const lt = [1.28, 1.14, 0.96], st = [0.5, 0.52, 0.6], base = [0.8, 0.87, 0.93];
      for (let ch = 0; ch < 3; ch++) D[i * 4 + ch] = 255 * Math.min(1, base[ch] * gg * (st[ch] + (lt[ch] - st[ch]) * lit) * dark);
      D[i * 4 + 3] = 255 * Math.max(0, Math.min(1, A[i]));
    }
    g.putImageData(img, 0, 0); return c;
  });
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const g = cv.getContext('2d');
  for (let n = 0; n < puffs; n++) {
    const sp = sprites[Math.floor(rnd() * 4)], sz = size * (0.2 + 0.26 * rnd()), x = rnd() * size, y = rnd() * size, flip = rnd() < 0.5 ? -1 : 1;
    g.globalAlpha = 0.5 + 0.45 * rnd();
    for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) {
      if (x + ox + sz / 2 < 0 || x + ox - sz / 2 > size || y + oy + sz / 2 < 0 || y + oy - sz / 2 > size) continue;
      g.save(); g.translate(x + ox, y + oy); g.scale(flip, 1); g.drawImage(sp, -sz / 2, -sz / 2, sz, sz); g.restore();
    }
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.generateMipmaps = true;
  return t;
}

// ---------- shaders: like shot-fx.js, plus lighting of the sprite by the height field of its own atlas cell ----------
const VS = `attribute vec3 iPos; attribute vec4 iAxis; attribute vec4 iSR; attribute vec4 iCol; uniform vec2 grid; varying vec2 vUv; varying vec4 vCol; varying float vRot; varying float vSh;
void main(){
  vec2 q = position.xy; float sc = length(modelViewMatrix[0].xyz); vec4 mv;
  float cs = cos(iSR.y), sn = sin(iSR.y);
  if (iAxis.w < 0.5) { mv = modelViewMatrix * vec4(iPos, 1.0); mv.xy += vec2(q.x * cs - q.y * sn, q.x * sn + q.y * cs) * iSR.x * sc; }
  else if (iAxis.w < 1.5) {
    vec4 a = modelViewMatrix * vec4(iPos - iAxis.xyz * 0.5, 1.0), b = modelViewMatrix * vec4(iPos + iAxis.xyz * 0.5, 1.0);
    vec3 side = cross(b.xyz - a.xyz, (a.xyz + b.xyz) * 0.5); side = normalize(side + vec3(1e-7, 0.0, 0.0));
    mv = mix(a, b, q.x + 0.5); mv.xyz += side * q.y * iSR.x * sc;
  } else { vec2 r = vec2(q.x * cs - q.y * sn, q.x * sn + q.y * cs) * iSR.x; mv = modelViewMatrix * vec4(iPos + vec3(r.x, 0.0, r.y), 1.0); }
  float cell = iSR.z; vec2 c = vec2(mod(cell, grid.x), floor(cell / grid.x)), u2 = uv * 0.96 + 0.02;
  vUv = vec2((c.x + u2.x) / grid.x, 1.0 - (c.y + 1.0 - u2.y) / grid.y); vCol = iCol; vRot = iAxis.w < 0.5 ? iSR.y : 0.0; vSh = iSR.w;
  gl_Position = projectionMatrix * mv;
}`;
const FS = `uniform sampler2D map; uniform vec2 sun; uniform vec3 litTint; uniform vec3 shadeTint; varying vec2 vUv; varying vec4 vCol; varying float vRot; varying float vSh;
void main(){
  vec4 t = texture2D(map, vUv); float a = vCol.a * t.a; if (a < 0.003) discard;
  vec3 col = vCol.rgb * t.g;
  if (vSh > 0.01) {
    float cr = cos(vRot), sr = sin(vRot); vec2 L = vec2(cr * sun.x + sr * sun.y, -sr * sun.x + cr * sun.y);
    float h0 = t.r, h1 = texture2D(map, vUv + L * 0.006).r, h2 = texture2D(map, vUv + L * 0.022).r, h3 = texture2D(map, vUv + L * 0.05).r;
    float lit = clamp(0.5 + (h0 - h1) * 9.0 + (h0 - h2) * 2.6 + (h0 - h3) * 1.2, 0.0, 1.0);
    vec3 sh = mix(shadeTint, litTint, lit) * mix(1.0, 0.78, smoothstep(0.15, 1.0, h0));
    col *= mix(vec3(1.0), sh, vSh);
  }
  gl_FragColor = vec4(col, a);
}`;

function quads(max, tex, additive, uniforms) {
  const geo = new THREE.InstancedBufferGeometry(), base = new THREE.PlaneGeometry(1, 1);
  geo.index = base.index; geo.setAttribute('position', base.attributes.position); geo.setAttribute('uv', base.attributes.uv);
  const arr = { pos: new Float32Array(max * 3), axis: new Float32Array(max * 4), sr: new Float32Array(max * 4), col: new Float32Array(max * 4) }, att = {};
  for (const [name, key, n] of [['iPos', 'pos', 3], ['iAxis', 'axis', 4], ['iSR', 'sr', 4], ['iCol', 'col', 4]]) { att[key] = new THREE.InstancedBufferAttribute(arr[key], n); att[key].setUsage(THREE.DynamicDrawUsage); geo.setAttribute(name, att[key]); }
  const mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { ...uniforms, map: { value: tex } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; geo.instanceCount = 0;
  let n = 0;
  return {
    mesh, get n() { return n; }, begin() { n = 0; },
    put(cell, x, y, z, size, rot, r, g, b, a, sh, mode = 0, ax = 0, ay = 0, az = 0) {
      if (n >= max || a <= 0.004) return;
      const i3 = n * 3, i4 = n * 4;
      arr.pos[i3] = x; arr.pos[i3 + 1] = y; arr.pos[i3 + 2] = z; arr.axis[i4] = ax; arr.axis[i4 + 1] = ay; arr.axis[i4 + 2] = az; arr.axis[i4 + 3] = mode;
      arr.sr[i4] = size; arr.sr[i4 + 1] = rot; arr.sr[i4 + 2] = cell; arr.sr[i4 + 3] = sh; arr.col[i4] = r; arr.col[i4 + 1] = g; arr.col[i4 + 2] = b; arr.col[i4 + 3] = a; n++;
    },
    end() { geo.instanceCount = n; for (const k in att) { att[k].clearUpdateRanges?.(); att[k].addUpdateRange?.(0, n * att[k].itemSize); att[k].needsUpdate = true; } },
  };
}

// ---------- the effect pool ----------
const WIND = { x: 16, z: 5 }; // field units per second: smoke leans and drifts (the wind of the whole picture, looks only)
const rnd = Math.random, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
let maxSol = 1400, ready = false, SOL = null, ADD = null, pool = [], living = 0, cap = 2600, clock = 0, cursor = 0;
const vis = [], camP = new THREE.Matrix4(), _m = new THREE.Matrix4();
const DUSTC = [0.8, 0.7, 0.54], DUSTC1 = [0.66, 0.6, 0.5];

/** One particle. Positions in drawing coordinates, speeds and sizes in field units (like shot-fx.js emit). Own: c0/c1/c2 heat gradient (ck = where c1 sits),
 * g < 0 lifts (buoyancy), wf = wind factor, tb = turbulence, sh = how much the smoke is lit (0 = plain), fl = stays that share of its size above the ground,
 * delay = seconds until it starts, trail = seconds between puffs of smoke it leaves, fire = solid body plus glow, add = light only. */
function E(p) {
  if (!ready) return null;
  if (living >= cap && !p.keep) return null;
  for (let i = 0; i < pool.length; i++) {
    const o = pool[(cursor + i) % pool.length];
    if (o.on) continue;
    cursor = (cursor + i + 1) % pool.length; living++;
    o.on = true; o.t = -(p.delay || 0); o.x = p.x; o.y = p.y; o.z = p.z; o.vx = (p.vx || 0) * WS; o.vy = (p.vy || 0) * WS; o.vz = (p.vz || 0) * WS;
    o.g = (p.g || 0) * WS; o.dr = p.dr ?? 0; o.life = p.life; o.s0 = (p.s0 ?? 6) * WS; o.s1 = (p.s1 ?? p.s0 ?? 6) * WS; o.rot = p.rot ?? rnd() * 6.283; o.vr = p.vr || 0;
    o.c0 = p.c; o.c1 = p.c1 || p.c; o.c2 = p.c2 || p.c1 || p.c; o.ck = p.ck ?? 0.3; o.a = p.a ?? 1; o.in = p.in || 0; o.pw = p.pw || 1.5; o.sp = p.sp || 2;
    o.cell = p.cell; o.add = !!p.add; o.fire = !!p.fire; o.mode = p.mode || 0; o.len = p.len || 0; o.ax = p.ax || 0; o.ay = p.ay || 0; o.az = p.az || 0;
    o.sh = p.sh ?? 0; o.wf = p.wf || 0; o.tb = (p.tb || 0) * WS; o.fl = p.fl || 0; o.bounce = p.bounce || 0; o.trail = p.trail || 0; o.tr = rnd() * (p.trail || 0); o.ph = rnd() * 6.283;
    o.flat = p.mode === 2; o.decal = !!p.decal; o.floor = (p.floor ?? 0) * WS; o.key = p.key || null;
    return o;
  }
  return null;
}
const budget = () => clamp(1.5 - 1.3 * living / cap, 0.2, 1); // many blasts at once: fewer particles each

function step(dt) {
  clock += dt; vis.length = 0;
  const gust = 1 + 0.3 * Math.sin(clock * 0.55), wx = WIND.x * gust * WS, wz = WIND.z * gust * WS; let n = 0;
  for (const o of pool) {
    if (!o.on) continue;
    o.t += dt;
    if (o.t < 0) { n++; continue; }
    if (o.t >= o.life) { o.on = false; continue; }
    n++;
    if (o.dr) { const k = Math.exp(-o.dr * dt); o.vx *= k; o.vy *= k; o.vz *= k; }
    if (o.tb) { const w = o.t * 2.1 + o.ph; o.vx += Math.sin(w * 1.3 + o.y * 3) * o.tb * dt; o.vz += Math.cos(w * 1.1 + o.x * 3) * o.tb * dt; o.vy += Math.sin(w * 0.9 + o.z * 3) * o.tb * 0.4 * dt; }
    o.vy -= o.g * dt; const ww = o.wf * Math.min(1, o.t * 0.8);
    o.x += (o.vx + wx * ww) * dt; o.y += o.vy * dt; o.z += (o.vz + wz * ww) * dt; o.rot += o.vr * dt;
    if (o.bounce && o.y < o.floor) { o.y = o.floor; if (Math.abs(o.vy) < 25 * WS) { o.vy = 0; o.vx = o.vz = 0; o.vr = 0; o.g = 0; o.bounce = 0; } else { o.vy = -o.vy * o.bounce; o.vx *= 0.55; o.vz *= 0.55; o.vr *= 0.5; } }
    const k = o.t / o.life, s = o.s0 + (o.s1 - o.s0) * (1 - Math.pow(1 - k, o.sp));
    if (o.fl && !o.flat) { const m = o.fl * s; if (o.y < m) { o.y = m; if (o.vy < 0) o.vy *= -0.1; } }
    if (o.trail && o.t > 0.04 && k < 0.7) { o.tr -= dt; if (o.tr <= 0) { o.tr = o.trail; E({ x: o.x, y: o.y, z: o.z, vx: 0, vy: 6, vz: 0, dr: 1.5, life: 0.9 + rnd() * 0.7, s0: 7, s1: 20 + rnd() * 8, c: [0.55, 0.5, 0.45], c1: [0.5, 0.48, 0.45], a: 0.2, in: 0.06, pw: 2, cell: RC.smokeD, sh: 1, wf: 1, vr: (rnd() - 0.5) }); } }
    let r, g, b;
    if (k < o.ck) { const f = k / o.ck; r = o.c0[0] + (o.c1[0] - o.c0[0]) * f; g = o.c0[1] + (o.c1[1] - o.c0[1]) * f; b = o.c0[2] + (o.c1[2] - o.c0[2]) * f; }
    else { const f = (k - o.ck) / (1 - o.ck); r = o.c1[0] + (o.c2[0] - o.c1[0]) * f; g = o.c1[1] + (o.c2[1] - o.c1[1]) * f; b = o.c1[2] + (o.c2[2] - o.c1[2]) * f; }
    o.dA = o.a * (o.in ? Math.min(1, o.t / o.in) : 1) * (1 - Math.pow(k, o.pw)); o.dS = s; o.dR = r; o.dG = g; o.dB = b;
    if (o.fire) o.dA *= 0.88 + 0.12 * Math.sin(clock * 38 + o.ph * 5);
    vis.push(o);
  }
  living = n;
}
/** Called by three right before the solid quads are drawn: sort far to near, fill both meshes. */
function build(camera) {
  camP.multiplyMatrices(camera.matrixWorldInverse, SOL.mesh.matrixWorld); const e = camP.elements;
  for (const o of vis) o.dz = o.flat ? -1e9 + o.y : e[2] * o.x + e[6] * o.y + e[10] * o.z + e[14]; // flat things on the ground first
  vis.sort((a, b) => a.dz - b.dz);
  SOL.begin(); ADD.begin();
  for (let i = Math.max(0, vis.length - Math.floor(maxSol * 0.92)); i < vis.length; i++) { const o = vis[i]; // over the limit the farthest quads are dropped, never the near ones
    if (o.mode === 1) {
      const ax = o.len ? o.vx * o.len : o.ax, ay = o.len ? o.vy * o.len : o.ay, az = o.len ? o.vz * o.len : o.az;
      if (o.add) ADD.put(o.cell, o.x, o.y, o.z, o.dS, 0, o.dR, o.dG, o.dB, o.dA, 0, 1, ax, ay, az); else { if (o.fire) ADD.put(o.cell, o.x, o.y, o.z, o.dS, 0, o.dR, o.dG * 0.9, o.dB * 0.8, o.dA * 0.6, 0, 1, ax, ay, az); SOL.put(o.cell, o.x, o.y, o.z, o.dS, 0, o.dR, o.dG, o.dB, o.dA, 0, 1, ax, ay, az); }
    } else if (o.add) ADD.put(o.cell, o.x, o.y, o.z, o.dS, o.rot, o.dR, o.dG, o.dB, o.dA, 0, o.mode);
    else if (o.fire) { SOL.put(o.cell, o.x, o.y, o.z, o.dS, o.rot, o.dR, o.dG, o.dB, o.dA, 0, 0); ADD.put(o.cell, o.x, o.y, o.z, o.dS * 1.05, o.rot, o.dR, o.dG * 0.9, o.dB * 0.8, o.dA * 0.3, 0, 0); }
    else SOL.put(o.cell, o.x, o.y, o.z, o.dS, o.rot, o.dR, o.dG, o.dB, o.dA, o.sh, o.mode);
  }
  SOL.end(); ADD.end();
}

// ---------- the effects ----------
let decals = [];
/** A blast at p (drawing coordinates), R = radius of the fireball in field units (tank shell 34, rocket 30-50, bomb about 85). */
function blast(p, R, opt = {}) {
  if (!ready || PERF.on) return;
  p = { x: p.x, y: Math.max(p.y, R * 0.35 * WS), z: p.z };
  const bud = budget(), S = R / 34, cnt = (n, pw = 0.8) => Math.max(1, Math.round(n * Math.pow(S, pw) * bud)), air = clamp(p.y / WS / 80, 0, 1), gk = 1 - 0.85 * air, TAU = 6.283;
  const g = { x: p.x, y: 1.2 * WS, z: p.z }, up = (h) => p.y + h * WS;
  // 1. the flash: white, then a warm glow over the whole place, light on the ground, a ring of pressure
  E({ x: p.x, y: up(R * 0.3), z: p.z, life: 0.1, s0: R * 2.0, s1: R * 4.6, c: [1, 0.95, 0.78], a: 0.95, pw: 1.2, add: true, cell: RC.flash, keep: 1 });
  E({ x: p.x, y: up(R * 0.3), z: p.z, life: 0.4, s0: R * 4.5, s1: R * 9, c: [1, 0.62, 0.25], c1: [0.9, 0.3, 0.08], a: 0.6, pw: 1.4, add: true, cell: RC.glow, keep: 1 });
  E({ x: p.x, y: up(R * 0.3), z: p.z, life: 0.1, s0: R * 2.5, s1: R * 4.6, c: [1, 0.9, 0.6], a: 0.9, add: true, cell: RC.star, keep: 1 });
  if (gk > 0.2) {
    E({ x: g.x, y: g.y, z: g.z, life: 0.9, s0: R * 5.5, s1: R * 8.5, c: [1, 0.56, 0.22], a: 0.55, pw: 1.4, add: true, cell: RC.glow, mode: 2, keep: 1 });
    E({ x: g.x, y: g.y, z: g.z, life: 3.4, s0: R * 3.4, s1: R * 3.8, c: [1, 0.4, 0.12], c1: [0.55, 0.12, 0.03], c2: [0.15, 0.03, 0.01], ck: 0.3, a: 0.4, pw: 1.8, add: true, cell: RC.glow, mode: 2 }); // the ground glows on
    E({ x: g.x, y: g.y, z: g.z, life: 0.42, s0: R * 1.2, s1: R * 11, c: [1, 0.94, 0.82], a: 0.6, pw: 1.3, add: true, cell: RC.shock, mode: 2, keep: 1 });
    E({ x: g.x, y: g.y - 0.2 * WS, z: g.z, life: 0.9, s0: R * 1.0, s1: R * 9.5, c: DUSTC, c1: DUSTC1, a: 0.75, pw: 1.7, cell: RC.wave, mode: 2, sh: 0.6, keep: 1 }); // the ring of dust running out over the ground
    // soot spot that stays (a few at most)
    const d = E({ x: g.x, y: 0.9 * WS, z: g.z, life: 45, s0: R * 0.8, s1: R * 1.9, c: [0.1, 0.09, 0.08], a: 0.65, in: 0.4, pw: 9, cell: RC.scorch, mode: 2, sp: 4, decal: true, keep: 1 });
    if (d) { decals.push(d); if (decals.length > 16) { const o = decals.shift(); if (o.decal) o.on = false; } }
  }
  // 2. the fireball: it climbs, turns from white to orange to a dark red that is already smoke
  for (let j = 0, n = cnt(22, 0.7); j < n; j++) {
    const a = rnd() * TAU, rr = Math.sqrt(rnd()) * R * 0.5, h = rnd();
    E({ x: p.x + Math.cos(a) * rr * WS, y: up(h * R * 0.75), z: p.z + Math.sin(a) * rr * WS, vx: Math.cos(a) * (14 + 38 * rnd()), vy: 30 + 110 * rnd() + 60 * h, vz: Math.sin(a) * (14 + 38 * rnd()), g: -50, dr: 1.5, life: 0.6 + 0.75 * rnd() + 0.25 * h, s0: R * (0.95 + 0.5 * rnd()), s1: R * (1.8 + 1.0 * rnd()), c: [1, 0.74, 0.3], c1: [0.9, 0.3, 0.05], c2: [0.16, 0.05, 0.03], ck: 0.26, a: 0.9, in: 0.025, pw: 2, fire: true, cell: j % 2 ? RC.fireA : RC.fireB, vr: (rnd() - 0.5) * 1.1, delay: rnd() * 0.1, sp: 1.6 });
  }
  for (let j = 0, n = cnt(7); j < n; j++) { const a = rnd() * TAU, rr = rnd() * R * 0.35; E({ x: p.x + Math.cos(a) * rr * WS, y: up(R * 0.5), z: p.z + Math.sin(a) * rr * WS, vx: Math.cos(a) * 20, vy: 160 + 190 * rnd(), vz: Math.sin(a) * 20, dr: 1.9, life: 0.4 + 0.3 * rnd(), s0: R * 0.55, s1: R * 1.0, c: [1, 0.85, 0.5], c1: [1, 0.38, 0.08], c2: [0.25, 0.08, 0.04], ck: 0.4, a: 0.9, in: 0.02, pw: 1.8, fire: true, cell: j % 2 ? RC.fireB : RC.fireA, vr: (rnd() - 0.5), delay: 0.04 + 0.1 * rnd() }); } // tongues shooting up
  // 3. smoke: a dark stem and a boiling head; first brown from the fire, then charcoal, at last grey and thin
  for (let j = 0, n = cnt(40, 0.75); j < n; j++) {
    const h = j / Math.max(1, n - 1), a = rnd() * TAU, rr = Math.sqrt(rnd()) * R * 0.45, vy = 55 + 235 * Math.pow(rnd(), 0.75), out = 8 + 46 * Math.pow(rnd(), 0.8) * (0.4 + vy / 290);
    E({ x: p.x + Math.cos(a) * rr * WS, y: up(rnd() * R * 0.5), z: p.z + Math.sin(a) * rr * WS, vx: Math.cos(a) * out, vy, vz: Math.sin(a) * out, g: -7, dr: 0.95 + 0.4 * rnd(), life: 4.2 + 3.4 * rnd(), s0: R * (1.0 + 0.5 * rnd()), s1: R * (2.5 + 1.8 * rnd()), c: [0.56, 0.32, 0.15], c1: [0.3, 0.26, 0.22], c2: [0.62, 0.6, 0.57], ck: 0.2 + 0.1 * rnd(), a: 0.85, in: 0.16, pw: 2.6, cell: j % 4, sh: 1, vr: (rnd() - 0.5) * 0.7, wf: 1, tb: 10, fl: 0.45, delay: h * 0.45 + 0.05 * rnd(), sp: 1.8 });
  }
  for (let j = 0, n = cnt(10); j < n; j++) { const a = rnd() * TAU, rr = rnd() * R * 0.3; E({ x: p.x + Math.cos(a) * rr * WS, y: up(rnd() * R * 0.4), z: p.z + Math.sin(a) * rr * WS, vx: Math.cos(a) * 30, vy: 90 + 150 * rnd(), vz: Math.sin(a) * 30, dr: 1.2, life: 2.6 + 2 * rnd(), s0: R * 0.7, s1: R * (1.5 + rnd()), c: [0.14, 0.12, 0.11], c1: [0.24, 0.22, 0.2], c2: [0.5, 0.48, 0.45], ck: 0.4, a: 0.8, in: 0.08, pw: 2.4, fl: 0.45, cell: RC.smokeC, sh: 1, vr: (rnd() - 0.5) * 0.6, wf: 1, tb: 8, delay: 0.05 + 0.3 * rnd() }); } // black soot core
  // 4. dust: a wall rolling out over the ground and earth thrown up under the fireball
  for (let j = 0, n = Math.round(cnt(28) * gk); j < n; j++) {
    const a = (j / n) * TAU + rnd() * 0.5, v = 110 + 190 * rnd(), rr = R * 0.35;
    E({ x: g.x + Math.cos(a) * rr * WS, y: 3 * WS, z: g.z + Math.sin(a) * rr * WS, vx: Math.cos(a) * v, vy: 10 + 36 * rnd(), vz: Math.sin(a) * v, g: -3, dr: 2.3, life: 1.8 + 1.7 * rnd(), s0: R * 0.5, s1: R * (1.7 + 1.0 * rnd()), c: DUSTC, c1: DUSTC1, a: 0.68, in: 0.07, pw: 2, cell: j % 2 ? RC.dustA : RC.dustB, sh: 1, vr: (rnd() - 0.5) * 0.8, wf: 1, fl: 0.55, tb: 6, delay: rnd() * 0.07 });
  }
  for (let j = 0, n = Math.round(cnt(15) * gk); j < n; j++) { const a = rnd() * TAU, v = 15 + 70 * rnd(), rr = rnd() * R * 0.5; E({ x: g.x + Math.cos(a) * rr * WS, y: 3 * WS, z: g.z + Math.sin(a) * rr * WS, vx: Math.cos(a) * v, vy: 110 + 210 * rnd(), vz: Math.sin(a) * v, g: 120, dr: 1.1, life: 2 + 1.6 * rnd(), s0: R * 0.6, s1: R * (1.4 + 0.9 * rnd()), c: [0.3, 0.22, 0.15], c1: [0.42, 0.36, 0.29], c2: [0.62, 0.56, 0.47], ck: 0.45, a: 0.85, in: 0.05, pw: 2.2, cell: j % 2 ? RC.smokeB : RC.dustB, sh: 1, vr: (rnd() - 0.5), wf: 1, fl: 0.5, tb: 6, delay: rnd() * 0.12 }); }
  // 5. clods and splinters in arcs, a few leaving a thin trail of smoke
  for (let j = 0, n = cnt(18, 0.7); j < n; j++) { const a = rnd() * TAU, v = 90 + 280 * rnd(), big = rnd() < 0.3; E({ x: g.x, y: g.y + 3 * WS, z: g.z, vx: Math.cos(a) * v * gk, vy: 190 + 300 * rnd(), vz: Math.sin(a) * v * gk, g: 700, life: 1.8 + 1.5 * rnd(), s0: R * (big ? 0.22 : 0.1) * (0.7 + rnd() * 0.6), c: [0.34, 0.26, 0.18], c1: [0.2, 0.17, 0.13], ck: 0.1, a: 1, pw: 7, cell: RC.chunk, sh: 0.9, vr: (rnd() - 0.5) * 16, bounce: 0.3, floor: R * 0.06, trail: big ? 0.04 : 0, sp: 1 }); }
  // 6. sparks and embers
  for (let j = 0, n = cnt(40, 0.8); j < n; j++) { const a = rnd() * TAU, v = 140 + 420 * rnd(); E({ x: p.x, y: up(R * 0.15), z: p.z, vx: Math.cos(a) * v, vy: 150 + 460 * rnd(), vz: Math.sin(a) * v, g: 560, dr: 0.9, life: 0.5 + 1.0 * rnd(), s0: R * 0.1, s1: R * 0.035, c: [1, 0.92, 0.6], c1: [1, 0.45, 0.1], c2: [0.4, 0.08, 0.02], ck: 0.35, a: 1, pw: 2, add: true, mode: 1, len: 0.045, cell: RC.streak, bounce: 0.3, floor: 1.2 }); }
  for (let j = 0, n = cnt(16); j < n; j++) { const a = rnd() * TAU, rr = rnd() * R * 0.6; E({ x: p.x + Math.cos(a) * rr * WS, y: up(rnd() * R * 0.8), z: p.z + Math.sin(a) * rr * WS, vx: Math.cos(a) * 20, vy: 25 + 60 * rnd(), vz: Math.sin(a) * 20, g: -20, dr: 0.7, life: 1.6 + 1.8 * rnd(), s0: R * 0.09, s1: R * 0.05, c: [1, 0.62, 0.22], c1: [0.7, 0.2, 0.04], c2: [0.15, 0.03, 0], a: 0.9, pw: 1.5, add: true, cell: RC.spark, wf: 1.2, tb: 14, delay: 0.1 * rnd() }); }
  // 7. what stays: thin, low smoke that drifts away
  for (let j = 0, n = cnt(5, 0.6); j < n; j++) { const a = rnd() * TAU, rr = Math.sqrt(rnd()) * R * 0.9; E({ x: p.x + Math.cos(a) * rr * WS, y: up(R * (0.1 + 0.7 * rnd())), z: p.z + Math.sin(a) * rr * WS, vx: Math.cos(a) * 8, vy: 8 + 16 * rnd(), vz: Math.sin(a) * 8, dr: 0.6, life: 7 + 4 * rnd(), s0: R * 1.6, s1: R * (3.6 + 1.6 * rnd()), c: [0.26, 0.24, 0.22], c1: [0.38, 0.36, 0.34], c2: [0.55, 0.53, 0.5], ck: 0.4, a: 0.38, in: 0.5, pw: 2.6, cell: RC.smokeD, sh: 1, fl: 0.4, vr: (rnd() - 0.5) * 0.2, wf: 1.5, tb: 8, delay: 0.3 + 0.6 * rnd() }); }
}
/** The muzzle of a cannon: a fireball in front of the barrel, smoke that stays behind and rolls on, and the dust that the blast whips up. d = unit direction, F = size. */
function muzzle(p, d, F, k = 1) {
  if (!ready || PERF.on) return;
  const bud = budget(), cnt = (n) => Math.max(1, Math.round(n * Math.pow(k, 0.7) * bud)), TAU = 6.283, sx = -d.z, sz = d.x;
  const at = (t) => ({ x: p.x + d.x * t * WS, y: p.y + d.y * t * WS, z: p.z + d.z * t * WS });
  const f = at(F * 0.22);
  E({ x: f.x, y: f.y, z: f.z, life: 0.08, s0: F * 0.7, s1: F * 1.7, c: [1, 0.97, 0.85], a: 1, add: true, cell: RC.flash, keep: 1 });
  E({ x: f.x, y: f.y, z: f.z, life: 0.12, s0: F * 1.9, s1: F * 2.9, c: [1, 0.78, 0.4], a: 0.85, add: true, cell: RC.star, rot: rnd() * 6, keep: 1 });
  E({ x: f.x, y: f.y, z: f.z, life: 0.28, s0: F * 3.2, s1: F * 5, c: [1, 0.6, 0.25], a: 0.4, pw: 1.4, add: true, cell: RC.glow, keep: 1 });
  const L = F * 3.4, m = at(L * 0.5);
  E({ x: m.x, y: m.y, z: m.z, life: 0.12, s0: F * 0.85, s1: F * 0.65, c: [1, 0.82, 0.45], a: 0.95, fire: true, mode: 1, ax: d.x * L * WS, ay: d.y * L * WS, az: d.z * L * WS, cell: RC.lick, keep: 1 });
  for (const s of [-1, 1]) for (let j = 0; j < 3; j++) E({ x: p.x, y: p.y, z: p.z, vx: sx * s * (130 + 70 * j) + d.x * 50, vy: 5 * j, vz: sz * s * (130 + 70 * j) + d.z * 50, dr: 5, life: 0.2 + 0.05 * j, s0: F * 0.28, s1: F * 0.75, c: [1, 0.9, 0.6], c1: [1, 0.45, 0.1], c2: [0.3, 0.08, 0.03], ck: 0.4, a: 0.9, fire: true, cell: j % 2 ? RC.fireA : RC.fireB }); // jets out of the muzzle brake
  for (let j = 0, n = cnt(9); j < n; j++) { const q = rnd(), c = at(q * F * 0.6); E({ x: c.x, y: c.y, z: c.z, vx: d.x * (40 + 200 * q) + (rnd() - 0.5) * 36, vy: d.y * (40 + 200 * q) + 8 + rnd() * 22, vz: d.z * (40 + 200 * q) + (rnd() - 0.5) * 36, dr: 2.4, life: 1.6 + 1.4 * rnd(), s0: F * 0.3, s1: F * (1.0 + 0.9 * rnd()), c: [0.7, 0.6, 0.5], c1: [0.62, 0.6, 0.57], c2: [0.55, 0.54, 0.52], ck: 0.12, a: 0.68, in: 0.05, pw: 2.2, cell: j % 4, sh: 1, vr: (rnd() - 0.5), wf: 1, tb: 10, delay: 0.015 * j }); }
  E({ x: p.x + d.x * F * 0.3 * WS, y: p.y + d.y * F * 0.3 * WS, z: p.z + d.z * F * 0.3 * WS, vx: d.x * 190, vy: d.y * 190, vz: d.z * 190, dr: 3, life: 1.0, s0: F * 0.3, s1: F * 1.6, c: [0.9, 0.88, 0.84], a: 0.55, pw: 1.6, add: false, cell: RC.shock, sh: 0 }); // the smoke ring that runs ahead
  const gp = { x: p.x + d.x * F * 0.3 * WS, y: 1.2 * WS, z: p.z + d.z * F * 0.3 * WS };
  E({ x: gp.x, y: gp.y - 0.2 * WS, z: gp.z, life: 0.8, s0: F * 0.5, s1: F * 3.4, c: DUSTC, c1: DUSTC1, a: 0.65, pw: 1.7, cell: RC.wave, mode: 2, sh: 0.6, keep: 1 });
  for (let j = 0, n = cnt(14); j < n; j++) { const a = rnd() * TAU, v = 60 + 150 * rnd(); E({ x: gp.x, y: 3 * WS, z: gp.z, vx: Math.cos(a) * v + d.x * 70, vy: 8 + 30 * rnd(), vz: Math.sin(a) * v + d.z * 70, g: -3, dr: 2.2, life: 1.2 + 1.3 * rnd(), s0: F * 0.3, s1: F * (1.0 + 0.8 * rnd()), c: DUSTC, c1: DUSTC1, a: 0.58, in: 0.06, pw: 2, cell: j % 2 ? RC.dustA : RC.dustB, sh: 1, vr: (rnd() - 0.5) * 0.8, wf: 1, fl: 0.55, tb: 5 }); }
  for (let j = 0, n = cnt(10); j < n; j++) { const a = rnd() * 0.5, v = 160 + 360 * rnd(); E({ x: f.x, y: f.y, z: f.z, vx: (d.x + (rnd() - 0.5) * 0.5) * v, vy: (d.y + (rnd() - 0.3) * 0.5) * v, vz: (d.z + (rnd() - 0.5) * 0.5) * v, g: 520, dr: 1, life: 0.3 + 0.5 * rnd(), s0: F * 0.06, s1: F * 0.02, c: [1, 0.92, 0.6], c1: [1, 0.45, 0.1], a: 1, pw: 2, add: true, mode: 1, len: 0.045, cell: RC.streak }); }
}
/** A puff of smoke (rocket trail, launch): p drawing coordinates, size in field units. */
function puff(p, size, opt = {}) {
  if (!ready || PERF.on) return;
  E({ x: p.x, y: p.y, z: p.z, vx: opt.vx || 0, vy: opt.vy ?? 8, vz: opt.vz || 0, dr: opt.dr ?? 1.2, life: opt.life ?? 2.4, s0: size * 0.5, s1: size * (opt.grow ?? 2), c: opt.c || [0.78, 0.76, 0.72], c1: opt.c1 || [0.66, 0.64, 0.62], c2: opt.c2 || [0.55, 0.54, 0.52], ck: 0.3, a: opt.a ?? 0.5, in: 0.06, pw: 2.2, cell: opt.cell ?? (rnd() < 0.5 ? RC.smokeA : RC.smokeC), sh: 1, vr: (rnd() - 0.5) * 0.8, wf: 1, tb: 6, fl: 0.4 });
}
/** A burning vehicle or wreck: a tall, thin column of dark smoke that curls up and leans with the wind, brown at its foot where the fire lights it, charcoal in the middle,
 *  grey and thin at the top (reference pictures of Ben, 21.12.2026); a few sparks. Called once per frame and fire: p = the foot of the flames (drawing coordinates), size = radius of the foot
 *  in field units (wreck 14), power 0..1.5 (wreck 0.7, a vehicle on fire 1), dt = seconds. It keeps its own clock per place, so the puffs are even whatever the frame rate. */
const burnAcc = new Map();
function burn(p, size, power, dt) {
  if (!ready || PERF.on) return;
  const key = Math.round(p.x / (6 * WS)) * 7919 + Math.round(p.z / (6 * WS));
  let acc = (burnAcc.get(key) || 0) + dt * (9 + 6 * power) * budget();
  if (burnAcc.size > 48) burnAcc.clear();
  for (; acc >= 1; acc -= 1) {
    const j = Math.floor(rnd() * 4), a = rnd() * 6.283, rr = rnd() * size * 0.4;
    E({ x: p.x + Math.cos(a) * rr * WS, y: p.y + size * 0.5 * WS, z: p.z + Math.sin(a) * rr * WS, vx: (rnd() - 0.5) * 8, vy: 34 + 26 * rnd() + 12 * power, vz: (rnd() - 0.5) * 8, dr: 0.15, wf: 1, tb: 10,
      life: 7 + 3.5 * rnd(), s0: size * (0.8 + 0.3 * rnd()), s1: size * (3.0 + 1.4 * rnd()), sp: 1.4, c: [0.34, 0.26, 0.19], c1: [0.2, 0.19, 0.18], c2: [0.5, 0.5, 0.5], ck: 0.22,
      a: 0.92 * Math.min(1, 0.5 + power), in: 0.45, pw: 2.0, cell: RC.smokeA + j, sh: 1, vr: (rnd() - 0.5) * 0.3 });
  }
  burnAcc.set(key, acc);
  if (rnd() < dt * 3 * power) { const a = rnd() * 6.283; E({ x: p.x, y: p.y + size * 0.4 * WS, z: p.z, vx: Math.cos(a) * 14, vy: 40 + 60 * rnd(), vz: Math.sin(a) * 14, g: 40, dr: 0.5, wf: 1, life: 0.9 + 0.9 * rnd(), s0: size * 0.07, s1: size * 0.03, c: [1, 0.85, 0.45], c1: [1, 0.4, 0.08], c2: [0.3, 0.05, 0.02], ck: 0.4, a: 1, add: true, cell: RC.star }); }
}
/** The flash of a small arm (rifle, machine gun, minigun): a narrow white-yellow core, a short ragged cone, a few sparks and a wisp of blue-grey smoke. p = muzzle, d = unit direction, F = flash size (field units). */
function smallMuzzle(p, d, F) {
  if (!ready || PERF.on) return;
  const sx = -d.z, sz = d.x, at = (t) => ({ x: p.x + d.x * t * WS, y: p.y + d.y * t * WS, z: p.z + d.z * t * WS });
  const f = at(F * 0.25);
  E({ x: f.x, y: f.y, z: f.z, life: 0.05, s0: F * 0.55, s1: F * 1.1, c: [1, 0.98, 0.9], a: 1, add: true, cell: RC.flash, keep: 1 });
  E({ x: f.x, y: f.y, z: f.z, life: 0.07, s0: F * 1.0, s1: F * 1.7, c: [1, 0.8, 0.42], a: 0.8, add: true, cell: RC.star, rot: rnd() * 6, keep: 1 });
  E({ x: f.x, y: f.y, z: f.z, life: 0.14, s0: F * 2.2, s1: F * 3.2, c: [1, 0.6, 0.25], a: 0.22, pw: 1.4, add: true, cell: RC.glow, keep: 1 });
  for (let j = 0, n = 2 + Math.floor(rnd() * 2); j < n; j++) { const v = 220 + 380 * rnd(); E({ x: f.x, y: f.y, z: f.z, vx: (d.x + (rnd() - 0.5) * 0.5) * v + sx * (rnd() - 0.5) * 60, vy: (d.y + (rnd() - 0.3) * 0.45) * v, vz: (d.z + (rnd() - 0.5) * 0.5) * v + sz * (rnd() - 0.5) * 60, g: 420, dr: 1, life: 0.14 + 0.2 * rnd(), s0: F * 0.05, s1: F * 0.018, c: [1, 0.92, 0.6], c1: [1, 0.45, 0.1], c2: [0.3, 0.08, 0.02], ck: 0.4, a: 1, add: true, cell: RC.star }); }
  if (rnd() < 0.55) E({ x: f.x, y: f.y, z: f.z, vx: d.x * 26 + (rnd() - 0.5) * 6, vy: d.y * 26 + 7 + 6 * rnd(), vz: d.z * 26 + (rnd() - 0.5) * 6, dr: 1.6, wf: 1, tb: 6, life: 1.1 + 0.8 * rnd(), s0: F * 0.3, s1: F * (1.0 + 0.5 * rnd()), c: [0.74, 0.76, 0.8], c1: [0.62, 0.63, 0.66], c2: [0.55, 0.55, 0.55], ck: 0.3, a: 0.3, in: 0.05, pw: 2, cell: RC.smokeD, sh: 1, vr: (rnd() - 0.5) * 0.8 });
}
/** The mushroom cloud of the atom bomb, drawn with the same lit puffs as every other smoke (Ben 21.12.2026): a stem that climbs, a cap that rolls out at the top, a wall of dust over the ground,
 *  the ball of fire inside. Called every frame while it lasts. p = ground point (drawing coordinates), age = seconds since the blast, Rf = radius of the blast (field units), dt = seconds. */
const nukeAcc = new Map();
function nukeCloud(p, age, Rf, dt, id = 0) {
  if (!ready || PERF.on || age < 0) return;
  const sm = (v) => { const k = clamp(v, 0, 1); return k * k * (3 - 2 * k); }, bud = budget(), TAU = 6.283;
  const rise = sm(age / 3.2), top = 200 + 1150 * rise; // field units
  const A = nukeAcc.get(id) || { st: 0, cp: 0, ba: 0, fb: 0 };
  A.st += dt * 34 * bud; A.cp += dt * 50 * bud; A.ba += dt * 26 * bud; A.fb += dt * 40 * bud;
  if (nukeAcc.size > 8) nukeAcc.clear();
  nukeAcc.set(id, A);
  for (; A.fb >= 1; A.fb--) if (age < 1.6) { const a = rnd() * TAU, rr = Math.sqrt(rnd()) * Rf * 0.3, h = (120 + 620 * sm(age / 3)) * (0.7 + 0.5 * rnd()); // the ball of fire
    E({ x: p.x + Math.cos(a) * rr * WS, y: p.y + h * WS, z: p.z + Math.sin(a) * rr * WS, vx: Math.cos(a) * 30, vy: 60 + 90 * rnd(), vz: Math.sin(a) * 30, dr: 1.2, life: 0.9 + 0.9 * rnd(), s0: Rf * 0.16, s1: Rf * (0.34 + 0.2 * rnd()), sp: 1.5,
      c: [1, 0.95, 0.7], c1: [1, 0.5, 0.12], c2: [0.3, 0.07, 0.03], ck: 0.35, a: 0.95, pw: 1.4, cell: RC.fireA + Math.floor(rnd() * 2), add: true, fire: true, keep: 1 }); }
  for (; A.st >= 1; A.st--) if (age < 7) { const a = rnd() * TAU, w = Rf * (0.05 + 0.1 * Math.sqrt(rnd())); // the stem
    E({ x: p.x + Math.cos(a) * w * WS, y: p.y + 20 * WS, z: p.z + Math.sin(a) * w * WS, vx: Math.cos(a) * 6, vy: 300 + 260 * rnd(), vz: Math.sin(a) * 6, dr: 0.32 + 0.1 * rnd(), wf: 0.5, tb: 8, life: 6 + 3 * rnd(), s0: Rf * (0.1 + 0.05 * rnd()), s1: Rf * (0.32 + 0.14 * rnd()), sp: 1.4,
      c: [0.85, 0.45, 0.16], c1: [0.2, 0.17, 0.15], c2: [0.46, 0.44, 0.41], ck: 0.22, a: 0.9, in: 0.3, pw: 1.8, cell: RC.smokeA + Math.floor(rnd() * 4), sh: 1, vr: (rnd() - 0.5) * 0.3, keep: 1 }); }
  for (; A.cp >= 1; A.cp--) if (age > 0.8 && age < 8) { const a = rnd() * TAU, r0 = Rf * (0.1 + 0.4 * rise) * Math.sqrt(rnd()), ph = rnd() * TAU; // the cap: puffs on a rolling torus
    E({ x: p.x + Math.cos(a) * r0 * WS, y: p.y + (top + Math.sin(ph) * Rf * 0.13) * WS, z: p.z + Math.sin(a) * r0 * WS, vx: Math.cos(a) * (Rf * 0.12 + 40 * rnd()), vy: 30 + 40 * Math.sin(ph) + 20 * rnd(), vz: Math.sin(a) * (Rf * 0.12 + 40 * rnd()), dr: 0.55, wf: 0.5, tb: 10,
      life: 5.5 + 3 * rnd(), s0: Rf * (0.14 + 0.06 * rnd()), s1: Rf * (0.4 + 0.18 * rnd()), sp: 1.4, c: [1, 0.62, 0.25], c1: [0.28, 0.24, 0.21], c2: p_grey(rnd), ck: 0.2, a: 0.88, in: 0.25, pw: 1.8, cell: RC.smokeA + Math.floor(rnd() * 4), sh: 1, vr: (rnd() - 0.5) * 0.4, keep: 1 }); }
  for (; A.ba >= 1; A.ba--) if (age < 3.2) { const a = rnd() * TAU, r0 = Rf * 0.12; // the wall of dust over the ground
    E({ x: p.x + Math.cos(a) * r0 * WS, y: p.y + 6 * WS, z: p.z + Math.sin(a) * r0 * WS, vx: Math.cos(a) * Rf * (0.35 + 0.3 * rnd()), vy: 8 + 24 * rnd(), vz: Math.sin(a) * Rf * (0.35 + 0.3 * rnd()), dr: 0.7, life: 4 + 2 * rnd(), s0: Rf * 0.1, s1: Rf * (0.3 + 0.12 * rnd()), c: DUSTC, c1: DUSTC1, c2: DUSTC1, a: 0.7, in: 0.1, pw: 1.7, cell: RC.dustA + Math.floor(rnd() * 2), sh: 0.8, keep: 1 }); }
}
const p_grey = (r) => { const v = 0.36 + 0.14 * r(); return [v, v, v]; };
/** The old sprite particles of shot-fx.js (smoke, dust, ground rings) drawn the real way: the same place, speed, size and life, but as lit, billowing puffs (Ben 21.12.2026: all smoke,
 *  dust and fog like the reference pictures). kind: 's' smoke / puff, 'd' dust, 'w' ground ring. Returns false when it is not ready (the caller then draws the old sprite). */
function legacy(p, kind) {
  if (!ready || PERF.on) return false;
  const c = p.c || [0.5, 0.5, 0.5], k = kind === 's' ? 1.25 : 1.1, sc = (v) => [Math.min(1, v[0] * k), Math.min(1, v[1] * k), Math.min(1, v[2] * k)], lift = (v) => (kind === 's' ? v.map((x) => 0.2 + 0.6 * x) : v), c0 = lift(sc(c)), c1 = lift(sc(p.c1 || c)); // Ben 21.12.2026: old black smoke gets the same lit grey as all other smoke (no flat black)
  E({ x: p.x, y: p.y, z: p.z, vx: p.vx, vy: p.vy, vz: p.vz, g: p.g, dr: p.dr, life: p.life, s0: p.s0, s1: p.s1 ?? p.s0, rot: p.rot, vr: p.vr, c: c0, c1, c2: c1, ck: 0.4, a: Math.min(1, (p.a ?? 1) * 1.15), in: p.in || 0.06, pw: p.pw || 1.6,
    cell: kind === 'w' ? RC.wave : kind === 'd' ? (rnd() < 0.5 ? RC.dustA : RC.dustB) : RC.smokeA + Math.floor(rnd() * 4), mode: kind === 'w' ? 2 : 0, sh: kind === 'w' ? 0.6 : 1, wf: kind === 'w' ? 0 : 0.55, keep: !!p.keep });
  return true;
}
/** Dust and earth where a round strikes the ground or a body. */
function impact(p, size, dir) {
  if (!ready || PERF.on) return;
  const bud = budget();
  for (let j = 0, n = Math.max(1, Math.round(4 * bud)); j < n; j++) { const a = rnd() * 6.283, v = 20 + 60 * rnd(); E({ x: p.x, y: Math.max(p.y, 3 * WS), z: p.z, vx: Math.cos(a) * v + (dir ? dir.x * 30 : 0), vy: 14 + 36 * rnd(), vz: Math.sin(a) * v + (dir ? dir.z * 30 : 0), dr: 2.2, life: 0.9 + 0.8 * rnd(), s0: size * 0.5, s1: size * (1.3 + rnd()), c: DUSTC, c1: DUSTC1, a: 0.55, in: 0.05, pw: 2, cell: j % 2 ? RC.dustA : RC.dustB, sh: 1, vr: rnd() - 0.5, wf: 1, fl: 0.55 }); }
}

export const realFx = {
  get ready() { return ready; },
  attach({ dyn, limits }) {
    if (!REAL || ready || typeof document === 'undefined') return;
    cap = limits.pool; maxSol = limits.solid; pool = Array.from({ length: cap }, () => ({ on: false }));
    const tex = atlas(), uni = { grid: { value: new THREE.Vector2(GX, GY) }, sun: { value: new THREE.Vector2(0.5, 0.86).normalize() }, litTint: { value: new THREE.Vector3(1.28, 1.14, 0.96) }, shadeTint: { value: new THREE.Vector3(0.5, 0.52, 0.6) } };
    SOL = quads(limits.solid, tex, false, uni); ADD = quads(limits.add, tex, true, uni);
    SOL.mesh.renderOrder = 7.5; ADD.mesh.renderOrder = 8.5;
    SOL.mesh.onBeforeRender = (renderer, scene, camera) => build(camera);
    dyn.add(SOL.mesh, ADD.mesh); ready = true;
  },
  /** Once per frame (shot-fx.js frame): one step of every particle. */
  frame(dt) { if (ready) step(dt); },
  clear() { for (const o of pool) o.on = false; decals = []; vis.length = 0; living = 0; },
  blast, muzzle, smallMuzzle, burn, legacy, nukeCloud, puff, impact, RC,
  stats() { return { living, drawn: vis.length, solid: SOL?.n || 0, add: ADD?.n || 0 }; },
};
