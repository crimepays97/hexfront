// hq-fx/smoke.js - point 9 volumetric smoke and fire (docs/packages/aaa-grafik.md).
// Burning wrecks, vehicles under 40 % health, houses with little health and fires on the ground smoke in soft, lit puffs instead of flat
// grey discs; the burning ones have a core, tongues and a flight of sparks. ONE draw call: one instanced quad mesh (at most MAXP particles),
// drawn as a pass of the composer right behind the picture of the scene so that it can read the shared depth (ctx.depth):
//   - soft edges where a puff meets geometry (it fades over the distance in depth) and a puff behind a wall is hidden
//   - every puff is shaded like a ball: the side towards the sun is bright, the side away from it dark, a burning source lights it from below
//   - a column rises with a fast start, widens and thins towards the top and drifts with the one wind of the picture (WIND of world-plants.js, read only)
//   smokeAt(x, y, z, strength, fire)   one more source for THIS frame, world units of the scene (strength 0.3 thin .. 1.2 burning wreck; fire 0/1);
//                                      window.__hqfx.smokeAt is the same function (does nothing while the effect is off).
// Where the old sprite smoke came from (render3d.js wrecks, game.js damaged()) a one-line hook asks window.__hqSmoke and leaves it to this effect
// while it is alive; switched off, everything is as before. Looks only: no Math.random (a hash of slot and particle gives every value), the
// simulation never reads anything of it. Everything written to the picture is clamped (no NaN or infinity into the half-float buffers).
import { register } from './index.js';
import { UNITS } from '../sim.js';
import { WIND } from '../world-plants.js';
import { Pass } from 'three/addons/postprocessing/Pass.js';

// Chosen by the AI (Ben has not confirmed them):
const MAXS = 12, NS = 44, NF = 22, NK = 6, PER = NS + NF + NK, MAXP = MAXS * PER; // slots, particles per slot (smoke, fire, sparks): 864 in all (before 792)
const FADE_IN = 1.4, FADE_OUT = 0.45; // per second: how fast a source's smoke comes and goes
const WIND_PUSH = 24; // field units a puff drifts per second ^ 1.25 at wind strength 1

const smoothstep = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const pending = []; // sources of the next frame (from smokeAt): x, y, z, strength, fire
let active = false;
export function smokeAt(x, y, z, strength = 0.6, fire = 0) { if (active && pending.length < 80 && strength > 0) pending.push(x, y, z, strength, fire); }

const VERT = [
  'attribute vec4 iA; attribute vec4 iB; attribute vec4 iC;',
  'varying vec2 vUv; varying vec4 vB; varying vec4 vC; varying float vZ; varying float vSize;',
  'void main(){',
  '  vec4 mv = viewMatrix * vec4(iA.xyz, 1.0); vZ = -mv.z; vSize = iA.w;',
  '  vec2 q = position.xy; float c = cos(iC.y), s = sin(iC.y);',
  '  vec2 r = iB.w < 0.5 ? vec2(c * q.x - s * q.y, s * q.x + c * q.y) : vec2(q.x, q.y * iC.z);', // smoke turns, fire and sparks stand (stretched along the picture's up)
  '  mv.xy += r * iA.w; if (iB.w > 0.5 && iB.w < 1.5) mv.y += (iC.z - 1.0) * iA.w;', // a tongue grows up from its foot
  '  vUv = q; vB = iB; vC = iC; gl_Position = projectionMatrix * mv;',
  '}'].join('\n');

const FRAG = [
  'uniform sampler2D tDepth; uniform vec2 uRes; uniform vec3 uSun; uniform vec3 uSunCol; uniform vec3 uSky; uniform float uT;',
  'varying vec2 vUv; varying vec4 vB; varying vec4 vC; varying float vZ; varying float vSize;',
  'float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
  'float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }',
  'void main(){',
  '  float kind = vB.w, age = vB.y, seed = vB.z, A = vB.x; float r2 = dot(vUv, vUv);',
  '  vec2 suv = gl_FragCoord.xy / uRes; float zs = texture2D(tDepth, suv).r;',
  '  vec4 o;',
  '  if (kind < 0.5) {', // ---- smoke
  '    float n = vn(vUv * 1.7 + seed * 37.0), n2 = vn(vUv * 4.3 - seed * 19.0 + age * 0.6);',
  '    float rr = sqrt(r2) * (0.74 + 0.5 * n + 0.14 * n2);',
  '    float shape = 1.0 - smoothstep(0.28, 1.0, rr); if (shape <= 0.002) discard;',
  '    vec3 N = normalize(vec3(vUv + (vec2(n, n2) - 0.5) * 0.55, sqrt(max(1.0 - min(r2, 0.95), 0.05))));',
  '    vec3 L = normalize(mat3(viewMatrix) * uSun); float ndl = dot(N, L); float wrap = clamp(ndl * 0.5 + 0.5, 0.0, 1.0);',
  '    float tone = vC.w; vec3 alb = mix(vec3(0.075, 0.068, 0.062), vec3(0.5, 0.46, 0.4), tone);',
  '    vec3 lit = uSunCol * (0.15 + 1.25 * pow(wrap, 1.7)) + uSky * (0.55 - 0.2 * N.y);',
  '    vec3 col = alb * lit * (0.82 + 0.36 * n2);',
  '    float under = smoothstep(-0.3, 1.0, -N.y + 0.25 * (1.0 - r2));', // a fire below lights the underside and the heart of the puff
  '    col += vec3(1.0, 0.42, 0.1) * vC.x * (0.25 + 1.5 * under) * (1.0 - r2 * 0.6);',
  '    float zf = vZ - sqrt(max(1.0 - r2, 0.0)) * vSize; float soft = clamp((zs - zf) / (vSize * 0.9 + 0.001), 0.0, 1.0);',
  '    float a = clamp(A * shape * (0.7 + 0.5 * n) * soft, 0.0, 0.95);',
  '    o = vec4(col * a, a);',
  "  } else if (kind < 1.5) {", // ---- flame: a soft round sprite that flows upwards; many of them overlap, added to the picture
  "    float rr = sqrt(r2); if (rr >= 1.0) discard;",
  "    float n = vn(vUv * 2.1 + vec2(seed * 29.0, -uT * 2.6 + seed * 7.0)), n2 = vn(vUv * 4.6 + vec2(-seed * 13.0, -uT * 4.1));",
  "    float body = 1.0 - smoothstep(0.05, 1.0, rr * (0.72 + 0.55 * n + 0.2 * n2)); body *= body;",
  "    if (body <= 0.002) discard;",
  "    vec3 yel = vec3(1.0, 0.86, 0.36), ora = vec3(1.0, 0.42, 0.07), red = vec3(0.42, 0.05, 0.015);",
  "    vec3 col = age < 0.4 ? mix(yel, ora, age / 0.4) : mix(ora, red, clamp((age - 0.4) / 0.6, 0.0, 1.0));", // yellow -> orange -> dark red over the life
  "    col *= (1.2 + 1.6 * (1.0 - age)) * (0.75 + 0.5 * n2);",
  "    float zf = vZ - 0.4 * vSize; float soft = clamp((zs - zf) / (vSize * 0.6 + 0.001), 0.0, 1.0);",
  "    float a = clamp(A * body * soft, 0.0, 1.0); o = vec4(col * a, 0.0);", // alpha 0: pure additive
  '  } else if (kind < 2.5) {', // ---- glowing core
  '    float g = exp(-r2 * 3.2); float zf = vZ - 0.3 * vSize; float soft = clamp((zs - zf) / (vSize * 0.6 + 0.001), 0.0, 1.0);',
  '    float a = clamp(A * g * soft, 0.0, 1.0); vec3 col = mix(vec3(1.0, 0.3, 0.05), vec3(1.0, 0.8, 0.4), g * g) * 2.4; o = vec4(col * a, a * 0.2);',
  '  } else {', // ---- spark
  '    float g = 1.0 - smoothstep(0.0, 1.0, sqrt(r2)); float zf = vZ; float soft = step(zf, zs + 0.05);',
  '    o = vec4(vec3(3.0, 1.6, 0.5) * g * g * A * soft, 0.0);',
  '  }',
  '  gl_FragColor = vec4(clamp(o.rgb, 0.0, 16.0), clamp(o.a, 0.0, 1.0));',
  '}'].join('\n');

register('smoke', {
  init(ctx) {
    const T = ctx.THREE, depth = ctx.depth.acquire();
    const g = new T.InstancedBufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const mk = () => new T.InstancedBufferAttribute(new Float32Array(MAXP * 4), 4).setUsage(T.DynamicDrawUsage);
    const iA = mk(), iB = mk(), iC = mk();
    g.setAttribute('iA', iA); g.setAttribute('iB', iB); g.setAttribute('iC', iC); g.instanceCount = 0;
    const mat = new T.ShaderMaterial({
      uniforms: { tDepth: { value: null }, uRes: { value: new T.Vector2(1600, 900) }, uSun: { value: new T.Vector3(0.5, 0.7, 0.3) }, uSunCol: { value: new T.Vector3(1.4, 1.15, 0.85) }, uSky: { value: new T.Vector3(0.4, 0.45, 0.55) }, uT: { value: 0 } },
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthTest: false, depthWrite: false,
      blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor,
    });
    const mesh = new T.Mesh(g, mat); mesh.frustumCulled = false;
    const scene = new T.Scene(); scene.add(mesh);
    const s = {
      ctx, depth, g, mat, mesh, scene, iA, iB, iC, count: 0, wasOn: false, tPrev: 0, ready: 0,
      slots: Array.from({ length: MAXS }, (_, i) => ({ i, key: null, a: 0, tgt: 0, pos: new T.Vector3(), last: new T.Vector3(), vel: new T.Vector3(), str: 0, fire: 0, fireA: 0, tone: 0, sc: 1, t0: hash(i + 1) * 100 })),
      list: [], keys: new Float32Array(MAXP), order: new Int32Array(MAXP), p: new T.Vector3(), q: new T.Vector3(), dir: new T.Vector3(), sun: new T.Vector3(),
      buf: { A: new Float32Array(MAXP * 4), B: new Float32Array(MAXP * 4), C: new Float32Array(MAXP * 4) },
    };
    const pass = new Pass(); pass.needsSwap = false; pass.enabled = false;
    pass.render = (renderer, writeBuffer, readBuffer) => {
      if (!s.count) return;
      mat.uniforms.tDepth.value = depth.texture; mat.uniforms.uRes.value.set(readBuffer.width, readBuffer.height);
      const ac = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(readBuffer); renderer.render(scene, ctx.camera); renderer.autoClear = ac;
    };
    pass.dispose = () => {};
    s.pass = pass; ctx.post.add('ao', pass); // after the occlusion, before the haze: the heat shimmer bends the smoke too
    active = true; window.__hqSmoke = true; window.__hqfx.smokeAt = smokeAt;
    return s;
  },

  update(s, frame) {
    const { ctx, slots, list } = s, st = frame.st || {}, S = st.S || {}, cam = ctx.camera, t = (frame.now || 0) / 1000;
    const dt = Math.min(0.1, Math.max(0.001, t - s.tPrev || frame.dt || 0.016)); s.tPrev = t;
    const ks = ctx.ZG.matrixWorld.getMaxScaleOnAxis(), fu = 0.05 * ks; // one particle unit in world units (a field unit is 0.01 * ks; the units are drawn about 3 times as large as their field boxes, and the effect is 1.7 times as large again: chosen by looking at it)
    const f2 = (x, y, z) => ctx.f2w(x, y, z).applyMatrix4(ctx.ZG.matrixWorld);
    const vis = (x, y) => (st.fogAt ? 1 - Math.min(1, Math.max(0, (st.fogAt(x, y) - 0.15) / 0.6)) : 1); // the fog hides what it hides: the same fade as the units
    // ---- sources of the picture state (field coordinates), then those other effects reported through smokeAt (world units)
    const add = (key, p, str, fire, tone, sc) => { if (str > 0.02) list.push({ key, x: p.x, y: p.y, z: p.z, str, fire, tone, sc }); };
    if (S.ph === 'bat') {
      for (const w of st.WR || []) { const v = vis(w.x, w.y); add('w' + w.id, f2(w.x, w.y, 14), (w.fire ? 1.2 : 0.35) * v, w.fire ? 1 : 0, w.fire ? 0.0 : 0.55, 1); }
      for (const f of st.fires || []) { if (st.ctick !== undefined && f.until !== undefined && f.until < st.ctick) continue; add('f' + Math.round(f.x) + ',' + Math.round(f.y), f2(f.x, f.y, 6), 0.5 * vis(f.x, f.y), 0, 0.25, 0.8); }
      for (const [u] of ctx.units()) {
        if (u.dead || u.home || !(u.mh > 0) || (UNITS[u.t] && UNITS[u.t].inf) || u.t === 'sol' || u.hp >= u.mh * 0.4) continue;
        const r = Math.max(0, u.hp) / u.mh, v = vis(u.x, u.y), air = UNITS[u.t] && UNITS[u.t].air;
        add('u' + u.id, f2(u.x, u.y, air ? 62 : 16), (0.45 + (0.4 - r) * 1.5) * v, r < 0.2 ? 1 : 0, 0.05, 1);
      }
      for (const c of st.city || []) {
        if (c.dead || c.stall || !(c.mh > 0) || c.hp >= c.mh * 0.5) continue;
        const r = c.hp / c.mh, v = vis(c.x, c.y);
        add('h' + c.x + ',' + c.y, f2(c.x, c.y, (c.fl || 1) * 75 + 20), (0.5 + (0.5 - r)) * v, r < 0.25 ? 1 : 0, 0.25, 1.5);
      }
    }
    for (let i = 0; i < pending.length; i += 5) { const k = 'x' + Math.round(pending[i] * 20) + ',' + Math.round(pending[i + 2] * 20); list.push({ key: k, x: pending[i], y: pending[i + 1], z: pending[i + 2], str: pending[i + 3], fire: pending[i + 4], tone: 0.1, sc: 1, world: true }); }
    pending.length = 0;
    // ---- to the slots: the strongest ones near the picture, a source keeps its slot
    cam.getWorldDirection(s.dir);
    for (const c of list) {
      s.p.set(c.x, c.y, c.z); const dist = s.q.copy(s.p).sub(cam.position).dot(s.dir);
      s.q.copy(s.p).project(cam);
      c.score = dist < 0.05 || Math.abs(s.q.x) > 1.6 || s.q.y < -1.4 || s.q.y > 2.6 ? -1 : c.str / (1 + dist * 0.15);
    }
    list.sort((a, b) => b.score - a.score);
    for (const sl of slots) sl.tgt = 0;
    const n = Math.min(MAXS, list.length);
    for (let k = 0; k < n; k++) {
      const c = list[k]; if (c.score < 0) break;
      let sl = slots.find((x) => x.key === c.key);
      if (!sl) { // a free slot, else the weakest one that is already fading
        sl = slots.find((x) => x.key === null) || slots.filter((x) => x.tgt === 0).sort((a, b) => a.a - b.a)[0];
        if (!sl) continue;
        sl.key = c.key; sl.a = Math.min(sl.a, 0.0); sl.pos.set(c.x, c.y, c.z); sl.last.copy(sl.pos); sl.vel.set(0, 0, 0); sl.t0 = hash(c.x * 0.37 + c.z * 0.91 + sl.i) * 100;
      }
      sl.tgt = 1; sl.pos.lerp(s.p.set(c.x, c.y, c.z), 0.5); sl.str = c.str; sl.fire = c.fire; sl.tone = c.tone; sl.sc = c.sc;
    }
    list.length = 0;
    // ---- particles
    const g = Math.max(0.1, WIND.gust.value) * 0.55 + 0.25, wx = WIND.dir.value.x * g, wz = WIND.dir.value.y * g;
    const sunV = s.sun.copy(ctx.sun.position).sub(ctx.sun.target.position).normalize();
    s.mat.uniforms.uSun.value.copy(sunV); s.mat.uniforms.uT.value = t % 1000;
    const sc3 = ctx.sun.color; s.mat.uniforms.uSunCol.value.set(sc3.r * 1.5, sc3.g * 1.5, sc3.b * 1.5);
    s.mat.uniforms.uSky.value.set(ctx.hemi.color.r * 0.55, ctx.hemi.color.g * 0.55, ctx.hemi.color.b * 0.55);
    const A = s.buf.A, B = s.buf.B, C = s.buf.C, keys = s.keys; let m = 0;
    const put = (x, y, z, size, alpha, age, seed, kind, glow, rot, stretch, tone) => {
      if (!(alpha > 0.002) || m >= MAXP) return;
      const o = m * 4; A[o] = x; A[o + 1] = y; A[o + 2] = z; A[o + 3] = size; B[o] = alpha; B[o + 1] = age; B[o + 2] = seed; B[o + 3] = kind; C[o] = glow; C[o + 1] = rot; C[o + 2] = stretch; C[o + 3] = tone;
      keys[m] = (x - cam.position.x) * s.dir.x + (y - cam.position.y) * s.dir.y + (z - cam.position.z) * s.dir.z; m++;
    };
    for (const sl of slots) {
      if (sl.key === null) continue;
      sl.a += (sl.tgt - sl.a) * Math.min(1, dt * (sl.tgt > sl.a ? FADE_IN : FADE_OUT));
      if (sl.tgt === 0 && sl.a < 0.01) { sl.key = null; sl.a = 0; continue; }
      sl.fireA += ((sl.fire && sl.tgt ? 1 : 0) - sl.fireA) * Math.min(1, dt * 2); if (sl.fireA < 0.01) sl.fireA = 0;
      sl.vel.lerp(s.q.copy(sl.pos).sub(sl.last).multiplyScalar(1 / dt), Math.min(1, dt * 3)); sl.last.copy(sl.pos);
      const vel = sl.vel; if (vel.lengthSq() > 400) vel.multiplyScalar(0); // a jump of the source (new place), not a drive
      const sa = sl.a, str = Math.min(1.6, sl.str), sc = sl.sc, base = sl.pos, tn = sl.tone, h0 = sl.i * 131 + 7;
      const glow = sl.fireA * 0.9;
      // smoke: rises fast, then slowly, widens, thins, drifts with the wind
      const hmax = (150 + 110 * str) * sc * fu, show = Math.min(1, 0.3 + str);
      for (let i = 0; i < NS; i++) {
        const h = hash(h0 + i * 1.7), h2 = hash(h0 + i * 3.1 + 5), h3 = hash(h0 + i * 5.3 + 9);
        if (h2 > show) continue;
        const T = 7.5 + 4 * h3, a = ((t + sl.t0) / T + h) % 1, ts = a * T;
        const up = hmax * (1 - Math.pow(1 - a, 1.45)), spread = (6 + 22 * a) * sc * fu, ang = h * 6.2832 + a * 1.3, dr = Math.pow(ts, 1.25) * WIND_PUSH * fu;
        const rad = (13 + 64 * Math.sqrt(a) + 40 * a * a) * sc * fu * (0.8 + 0.4 * h3); // wider at the top, so the end dissolves instead of stopping
        const al = Math.min(1, a / 0.07) * Math.pow(1 - a, 1.35) * (1 - 0.45 * a) * (1 - smoothstep(0.5, 1.0, a)) * (0.6 + 0.42 * str) * sa; // the top thins out softly
        put(base.x + Math.cos(ang) * spread + wx * dr - vel.x * ts, base.y + 4 * sc * fu + up - vel.y * ts, base.z + Math.sin(ang) * spread + wz * dr - vel.z * ts, rad, al, a, h, 0, glow * Math.max(0, 1 - a * 5) * 0.45, h2 * 6.2832 + a * (h3 - 0.5) * 1.5, 1, tn);
      }
      if (sl.fireA <= 0) continue;
      // fire: a glowing core and many soft, overlapping flame sprites that flicker, sway and run from yellow to dark red; then sparks
      const fa = sl.fireA, fl = 0.8 + 0.2 * Math.sin(t * 17 + sl.i * 3);
      for (let i = 0; i < NF; i++) {
        const h = hash(h0 + 400 + i * 2.3), h2 = hash(h0 + 400 + i * 4.1 + 3), core = i < 4;
        const T = core ? 1.4 : 0.7 + 0.7 * h2, a = ((t + sl.t0) / T + h) % 1, ang = h * 6.2832, sp = (core ? 6 : 13) * sc * fu * (0.4 + h2);
        const sway = Math.sin(t * 5.3 + h * 40) * 4 * sc * fu * a;
        const x = base.x + Math.cos(ang) * sp * (1 - 0.5 * a) + wx * a * 6 * fu + sway, z = base.z + Math.sin(ang) * sp * (1 - 0.5 * a) + wz * a * 6 * fu;
        const flick = 0.75 + 0.25 * Math.sin(t * (11 + 9 * h2) + h * 30);
        if (core) put(x, base.y + (6 + 22 * a) * sc * fu, z, (20 + 8 * Math.sin(t * 9 + i)) * sc * fu, 0.9 * fa * fl * (1 - a * 0.6), a, h, 2, 0, 0, 1, 0);
        else put(x, base.y + (4 + a * (30 + 45 * h2)) * sc * fu, z, (12 + 9 * Math.sin(a * 3.1416)) * sc * fu, 0.8 * Math.min(1, a * 5) * (1 - a * a) * fa * flick, a, h, 1, 0, 0, 1.15, 0);
      }
      for (let i = 0; i < NK; i++) {
        const h = hash(h0 + 800 + i * 2.9), h2 = hash(h0 + 800 + i * 6.1 + 1), T = 1.0 + 0.9 * h2, c = (t + sl.t0) / T + h, a = c % 1;
        if (hash(h0 + Math.floor(c) * 13.7 + i) > 0.65 || a > 0.95) continue; // not every turn sends a spark
        const ang = h * 6.2832 + Math.floor(c), vh = (45 + 60 * h2) * fu, vv = (150 + 130 * h) * fu, ts = a * T, grav = 230 * fu;
        put(base.x + Math.cos(ang) * vh * ts + wx * 24 * fu * ts, base.y + Math.max(0, vv * ts - 0.5 * grav * ts * ts) * sc, base.z + Math.sin(ang) * vh * ts + wz * 24 * fu * ts, 1.2 * sc * fu, fa * (1 - a) * (0.6 + 0.4 * Math.sin(t * 40 + i * 5)), a, h, 3, 0, 0, 1, 0);
      }
    }
    // ---- far to near (normal blending needs the order), then to the GPU
    s.count = m;
    for (let i = 0; i < m; i++) s.order[i] = i;
    const ord = s.order.subarray(0, m); ord.sort((a, b) => keys[b] - keys[a]);
    const wa = s.iA.array, wb = s.iB.array, wc = s.iC.array;
    for (let i = 0; i < m; i++) { const o = ord[i] * 4, d = i * 4; wa[d] = A[o]; wa[d + 1] = A[o + 1]; wa[d + 2] = A[o + 2]; wa[d + 3] = A[o + 3]; wb[d] = B[o]; wb[d + 1] = B[o + 1]; wb[d + 2] = B[o + 2]; wb[d + 3] = B[o + 3]; wc[d] = C[o]; wc[d + 1] = C[o + 1]; wc[d + 2] = C[o + 2]; wc[d + 3] = C[o + 3]; }
    s.iA.needsUpdate = s.iB.needsUpdate = s.iC.needsUpdate = true; s.g.instanceCount = m;
    s.pass.enabled = m > 0 && ctx.skin() === 'desert';
  },

  dispose(s, ctx) {
    active = false; window.__hqSmoke = false; pending.length = 0; if (window.__hqfx) delete window.__hqfx.smokeAt;
    ctx.post.remove(s.pass); s.g.dispose(); s.mat.dispose(); s.scene.remove(s.mesh); s.depth.release();
  },
  cost: 0.1, // ms: the CPU part of one frame measured (0.07, node test/hq-smoke.mjs cost, under load of six agents); the frame time difference with 800 puffs lies inside the noise of that load (±2 ms), the GPU part is not measured apart
  skins: ['desert'],
});
