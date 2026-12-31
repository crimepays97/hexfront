// hq-fx/dust.js - point 5b dust of vehicles and impacts (docs/packages/aaa-grafik.md).
// Soft sand plumes behind fast vehicles (tracked ones: heavy, low, short; wheeled ones: light, long, rising) and a ground shock plus a rising cloud
// at every shell, grenade, bomb and rocket that lands. One instanced draw call for all particles, a fixed pool (MAXP) that overwrites the oldest first.
// Each particle is a camera-facing quad whose shape is made in the shader (soft noisy puff, eroding with age), lit by the sun (warm lit side,
// golden glow when the sun stands behind it) and faded against the depth of the scene (ctx.depth), so it never cuts a hard line where it meets the
// ground, a wall or a vehicle. The global wind (WIND of world-plants.js) carries it. Looks only: reads st.L, the unit entries of render3d.js and
// st.S.fx, writes nothing of the game. The dust of the normal mode (PT particles, tyre-tracks.js, debris-fx.js) stays as it is and is drawn as well;
// this effect adds the volume: those are flat sprites of 4 sizes, these are dozens of overlapping, sun-lit, depth-faded puffs.
import { register } from './index.js';
import { MAP } from '../map-theme.js';
import { WIND } from '../world-plants.js';

const MAXP = 960; // the fixed ceiling of particles alive at once (one instanced draw call)
const MAXE = 32; // fixed pool of plume emitters of the impacts (a plume is a rising, leaning column of puffs, not one disc)
const TRACKED = new Set(['kol', 'zar', 'shm', 'mas', 'lob', 'plz', 'apc']);
const WHEELED = new Set(['tec', 'nar', 'bsv', 'btr', 'pkr', 'bab', 'vol', 'bik', 'bku', 'med', 'rad', 'mini', 'tgr', 'hmr']);
const SIZEK = { mas: 1.3, lob: 1.2, bik: 0.55, tec: 0.9, med: 0.9, rad: 0.9, nar: 0.95 };
// per class: rate (particles / s at full speed), back (where the wheels / tracks run, field units behind the middle), side, s0/s1 (start and end radius, field units),
// life (s), up (initial rise, field units / s), alpha
const CLASS = {
  tracked: { rate: 30, back: 30, side: 14, s0: 9, s1: 34, life: 2.1, up: 7, alpha: 0.21 },
  wheeled: { rate: 34, back: 34, side: 10, s0: 7, s1: 30, life: 3.2, up: 12, alpha: 0.17 },
};
const WIND_SPEED = 20; // field units / s at gust 1
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const VERT = /* glsl */ `
attribute vec3 aPos; attribute vec4 aD; // world position; x size (diameter, world), y age 0..1, z seed, w opacity
varying vec2 vUv; varying vec4 vD; varying float vZ;
void main(){
  vUv = uv; vD = aD;
  vec4 mv = viewMatrix * modelMatrix * vec4(aPos, 1.0);
  vZ = -mv.z;
  mv.xy += position.xy * aD.x;
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */ `
uniform sampler2D tDepth; uniform vec2 uRes; uniform vec3 uSunV; uniform float uHaveDepth; uniform vec3 uDust;
varying vec2 vUv; varying vec4 vD; varying float vZ;
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
void main(){
  vec2 p = vUv * 2.0 - 1.0; float rr = dot(p, p);
  if (rr >= 1.0) discard;
  float age = vD.y, seed = vD.z;
  float ca = cos(seed * 6.283), sa = sin(seed * 6.283);
  vec2 q = mat2(ca, -sa, sa, ca) * p;
  q.x *= 0.7 + 0.8 * fract(seed * 7.31);                           // every puff a different oval, not one round disc
  float n = vn(q * 2.4 + seed * 31.0 + age * 0.8) * 0.65 + vn(q * 5.1 + seed * 7.0 - age * 0.5) * 0.35;
  float dens = smoothstep(1.0, 0.12, sqrt(rr) + (n - 0.5) * 0.85);  // soft body, its outline broken up by the noise (no round disc)
  float n2 = vn(q * 7.0 + seed * 17.0 + age * 1.3);                // a second, finer noise: lumpy clumps and holes inside the puff
  float a = smoothstep(0.2, 0.75, dens * (0.05 + 1.35 * n * (0.45 + 0.9 * n2)) - 0.3 * age) * 0.95; // ragged, translucent, eroding with age
  vec3 nrm = normalize(vec3(p + (n - 0.5) * 0.5, sqrt(max(1.0 - rr, 0.04))));
  float lam = dot(nrm, uSunV) * 0.5 + 0.5;
  float fwd = pow(max(-uSunV.z, 0.0), 3.0);                         // the sun behind the puff: it glows
  vec3 albedo = uDust;                                              // the colour of the ground in linear light: dry sand, or the earth under a meadow
  vec3 col = albedo * (vec3(1.0, 0.9, 0.72) * (0.35 + 1.3 * lam) + vec3(0.5, 0.58, 0.72) * 0.35);
  col *= mix(1.0, 0.7, dens * (1.0 - age) * 0.6);                    // a thick core is darker inside
  col += vec3(1.0, 0.82, 0.58) * fwd * (1.0 - dens * 0.55) * 0.5;
  float soft = 1.0;
  if (uHaveDepth > 0.5) {                                           // soft against the scene: fade where the puff meets ground, walls, vehicles
    float sd = texture2D(tDepth, gl_FragCoord.xy / uRes).r;
    float front = vZ - vD.x * 0.5 * sqrt(max(1.0 - rr, 0.0));
    soft = sd < 0.05 ? 1.0 : clamp((sd - front) / (vD.x * 0.45 + 0.02), 0.0, 1.0);
  }
  col = min(max(col, vec3(0.0)), vec3(8.0));
  gl_FragColor = vec4(col, a * vD.w * soft);
}`;

register('dust', {
  skins: ['desert'],
  cost: 0.3, // ms, test/hq-ground.mjs cost: 8 driving vehicles, 3 rounds (0, 0, 0; CPU update 0.16 ms), rounded up, under load of 7 agents
  init(ctx) {
    const T = ctx.THREE;
    const base = new T.PlaneGeometry(1, 1), geo = new T.InstancedBufferGeometry();
    geo.index = base.index; geo.setAttribute('position', base.attributes.position); geo.setAttribute('uv', base.attributes.uv);
    const aPos = new T.InstancedBufferAttribute(new Float32Array(MAXP * 3), 3), aD = new T.InstancedBufferAttribute(new Float32Array(MAXP * 4), 4);
    aPos.setUsage(T.DynamicDrawUsage); aD.setUsage(T.DynamicDrawUsage); geo.setAttribute('aPos', aPos); geo.setAttribute('aD', aD); geo.instanceCount = 0;
    const depth = ctx.depth.acquire();
    const mat = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, depthTest: true,
      uniforms: { tDepth: { value: depth.texture }, uRes: { value: new T.Vector2(1, 1) }, uSunV: { value: new T.Vector3(0, 1, 0) }, uHaveDepth: { value: 0 }, uDust: { value: new T.Vector3() } } });
    const mesh = new T.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.name = 'hq-dust'; mesh.castShadow = false; mesh.receiveShadow = false;
    ctx.dyn.add(mesh);
    const P = { x: new Float32Array(MAXP), y: new Float32Array(MAXP), z: new Float32Array(MAXP), vx: new Float32Array(MAXP), vy: new Float32Array(MAXP), vz: new Float32Array(MAXP),
      age: new Float32Array(MAXP).fill(1e9), life: new Float32Array(MAXP).fill(1), s0: new Float32Array(MAXP), s1: new Float32Array(MAXP), seed: new Float32Array(MAXP), a0: new Float32Array(MAXP) };
    return { ctx, mesh, mat, geo, depth, aPos, aD, P, head: 0, acc: new Map(), seen: new Set(), fx: new WeakSet(), order: new Uint16Array(MAXP), key: new Float32Array(MAXP),
      sun: new T.Vector3(), tgt: new T.Vector3(), cp: new T.Vector3(), rnd: 12345,
      E: { x: new Float32Array(MAXE), y: new Float32Array(MAXE), z: new Float32Array(MAXE), vx: new Float32Array(MAXE), vy: new Float32Array(MAXE), vz: new Float32Array(MAXE), age: new Float32Array(MAXE).fill(1e9), dur: new Float32Array(MAXE),
        rate: new Float32Array(MAXE), acc: new Float32Array(MAXE), s0: new Float32Array(MAXE), s1: new Float32Array(MAXE), life: new Float32Array(MAXE), a0: new Float32Array(MAXE), spread: new Float32Array(MAXE) }, ehead: 0 };
  },
  update(s, f) {
    const { ctx, P } = s, { st, dt } = f, step = Math.min(dt || 0.016, 0.1);
    const rand = () => { s.rnd = (s.rnd * 16807) % 2147483647; return s.rnd / 2147483647; }; // looks only: both players need not see the same puffs
    const spawn = (x, y, z, vx, vy, vz, s0, s1, life, a0) => {
      const i = s.head; s.head = (s.head + 1) % MAXP; // the oldest one is overwritten first
      P.x[i] = x; P.y[i] = y; P.z[i] = z; P.vx[i] = vx; P.vy[i] = vy; P.vz[i] = vz; P.age[i] = 0; P.life[i] = life; P.s0[i] = s0; P.s1[i] = s1; P.seed[i] = rand(); P.a0[i] = a0;
    };
    const gust = WIND.gust.value, wx = WIND.dir.value.x * WIND_SPEED * gust, wy = WIND.dir.value.y * WIND_SPEED * gust;
    // --- vehicles ---
    const units = ctx.units(); s.seen.clear();
    for (const u of st.L || []) {
      const cls = TRACKED.has(u.t) ? CLASS.tracked : WHEELED.has(u.t) ? CLASS.wheeled : null;
      if (!cls || u.dead || u.yard || u.home || u.hp <= 0 || u.rz || u.cons > 0 || (st.fogAt && st.fogAt(u.x, u.y) > 0.3)) continue;
      const e = units.get(u); if (!e || !(e.mv > 0)) continue;
      const k = smooth(30, 140, e.mv); if (k <= 0) continue; // no dust standing, little when creeping
      s.seen.add(u);
      const h = (u.ang || 0) + (u.yaw || 0), cx = Math.cos(h), cy = Math.sin(h), zk = SIZEK[u.t] || 1;
      // wisps instead of one smear: the rate swells and ebbs per vehicle, so the plume comes in separate puffs with gaps between them
      const ph = (u.id || 0) * 1.7, swell = 0.15 + 1.7 * Math.pow(Math.max(0, Math.sin(f.now * 0.0021 + ph)), 2) * (0.6 + 0.4 * Math.sin(f.now * 0.0053 + ph * 2.3));
      let acc = (s.acc.get(u) || 0) + cls.rate * k * swell * step;
      while (acc >= 1) {
        acc -= 1;
        const side = rand() < 0.5 ? -1 : 1, back = cls.back + rand() * 6;
        const px = u.x - cx * back - cy * side * cls.side * (0.6 + rand() * 0.6), py = u.y - cy * back + cx * side * cls.side * (0.6 + rand() * 0.6);
        const sp = 10 + 14 * k;
        spawn(px, py, 2 + rand() * 3, -cx * e.mv * 0.1 + (rand() - 0.5) * sp, -cy * e.mv * 0.1 + (rand() - 0.5) * sp, cls.up * (0.6 + rand() * 0.8) * (0.7 + 0.5 * k),
          cls.s0 * zk * (0.8 + rand() * 0.4), cls.s1 * zk * (0.8 + rand() * 0.4) * (0.75 + 0.35 * k), cls.life * (0.8 + rand() * 0.4), cls.alpha * (0.55 + 0.45 * k) * (0.5 + 1.0 * rand() * rand() * 1.6));
      }
      s.acc.set(u, acc);
    }
    for (const u of s.acc.keys()) if (!s.seen.has(u)) s.acc.delete(u);
    // --- impacts: every new shell / grenade / bomb / rocket explosion entry of the field effects ---
    for (const fx of (st.S && st.S.fx) || []) {
      if (!fx.sp || s.fx.has(fx)) continue; s.fx.add(fx); if (st.fogAt && st.fogAt(fx.x, fx.y) > 0.3) continue; // nothing rises out of the fog of war
      const k = Math.min(240, Math.max(30, fx.sp)) / 100; // 0.3 (grenade) .. 2.4 (bomb)
      const nr = Math.round(6 + 4 * k);
      for (let i = 0; i < nr; i++) { // the shock: a low ring racing out along the ground
        const an = (i / nr) * 6.283 + rand() * 0.5, v = (50 + 70 * rand()) * (0.6 + 0.5 * k);
        spawn(fx.x + Math.cos(an) * 5, fx.y + Math.sin(an) * 5, 2 + rand() * 3, Math.cos(an) * v, Math.sin(an) * v, 5 + rand() * 12, (3.5 + 2 * k) * (0.7 + rand() * 0.6), (9 + 6 * k) * (0.7 + rand() * 0.6), 1.4 + rand() * 0.9, 0.2 * (0.5 + 1.0 * rand()));
      }
      const E = s.E, np = Math.round(4 + 3 * k); // the clouds: several plumes, each its own height, lean and timing; they rise out of the crater, billow and drift off with the wind
      for (let i = 0; i < np; i++) {
        const e = s.ehead; s.ehead = (s.ehead + 1) % MAXE; const an = rand() * 6.283, rr = (0.5 + rand() * 0.9) * 55 * k, v = 12 + 34 * rand();
        E.x[e] = fx.x + Math.cos(an) * rr; E.y[e] = fx.y + Math.sin(an) * rr; E.z[e] = 3 + rand() * 4; E.vx[e] = Math.cos(an) * v; E.vy[e] = Math.sin(an) * v; E.vz[e] = (90 + 140 * rand()) * (0.6 + 0.4 * k);
        E.age[e] = -rand() * 0.35; E.dur[e] = 0.9 + rand() * 1.2; E.rate[e] = 7 + 4 * rand(); E.acc[e] = 0; E.s0[e] = (4 + 2.5 * k) * (0.7 + rand() * 0.6); E.s1[e] = (11 + 7 * k) * (0.7 + rand() * 0.7);
        E.life[e] = 2.2 + rand() * 1.8; E.a0[e] = 0.85 * (0.6 + 0.8 * rand()); E.spread[e] = 1.5 + 2.5 * rand() * k;
      }
      for (let i = 0; i < Math.round(8 + 8 * k); i++) { // the throw: small, fast clods of sand fly out and up, spray out of the crater and fall back
        const an = rand() * 6.283, v = (60 + 110 * rand()) * (0.6 + 0.5 * k);
        spawn(fx.x, fx.y, 3, Math.cos(an) * v, Math.sin(an) * v, (70 + 120 * rand()) * (0.6 + 0.4 * k), 5 + rand() * 4, 14 + rand() * 9, 1.1 + rand() * 0.9, 0.6);
      }
    }
    // --- the plume emitters: rise (slowing), lean with the wind, drop puffs along the way ---
    { const E = s.E, er = Math.exp(-step * 0.7), ew = 1 - Math.exp(-step * 0.7);
      for (let e = 0; e < MAXE; e++) {
        if (E.age[e] >= E.dur[e]) continue; E.age[e] += step; if (E.age[e] < 0) continue;
        E.vx[e] += (wx - E.vx[e]) * ew; E.vy[e] += (wy - E.vy[e]) * ew; E.vz[e] *= er;
        E.x[e] += E.vx[e] * step; E.y[e] += E.vy[e] * step; E.z[e] += E.vz[e] * step;
        const fade = 1 - E.age[e] / E.dur[e]; E.acc[e] += E.rate[e] * step;
        while (E.acc[e] >= 1) { E.acc[e] -= 1; const sp = E.spread[e];
          spawn(E.x[e] + (rand() - 0.5) * sp * 2, E.y[e] + (rand() - 0.5) * sp * 2, E.z[e] + (rand() - 0.5) * sp, (rand() - 0.5) * 6, (rand() - 0.5) * 6, E.vz[e] * 0.25,
            E.s0[e] * (0.7 + rand() * 0.6) * (0.5 + 0.5 * fade), E.s1[e] * (0.75 + rand() * 0.5) * (0.6 + 0.4 * fade), E.life[e] * (0.8 + rand() * 0.4), E.a0[e] * (0.5 + 0.5 * fade)); } } }
    // --- move, age, write the instances (back to front) ---
    const relax = 1 - Math.exp(-step * 0.9), drag = Math.exp(-step * 1.6), rise = Math.exp(-step * 1.3);
    let n = 0; const cam = ctx.camera.position;
    for (let i = 0; i < MAXP; i++) {
      if (P.age[i] >= P.life[i]) continue;
      P.age[i] += step;
      P.vx[i] += (wx - P.vx[i]) * relax; P.vy[i] += (wy - P.vy[i]) * relax; P.vz[i] *= rise; // the wind takes over from the throw
      P.x[i] += P.vx[i] * step; P.y[i] += P.vy[i] * step; P.z[i] += P.vz[i] * step * drag;
      if (P.age[i] >= P.life[i]) continue;
      s.order[n++] = i;
    }
    for (let j = 0; j < n; j++) { const i = s.order[j]; s.cp.copy(ctx.f2w(P.x[i], P.y[i], P.z[i])); s.key[i] = s.cp.distanceToSquared(cam); }
    const ord = s.order.subarray(0, n); ord.sort((a, b) => s.key[b] - s.key[a]); // far first
    const A = s.aPos.array, D = s.aD.array;
    for (let j = 0; j < n; j++) {
      const i = ord[j], q = P.age[i] / P.life[i], e = 1 - (1 - q) * (1 - q); // fast growth, then slowing
      s.cp.copy(ctx.f2w(P.x[i], P.y[i], P.z[i]));
      A[j * 3] = s.cp.x; A[j * 3 + 1] = s.cp.y; A[j * 3 + 2] = s.cp.z;
      D[j * 4] = (P.s0[i] + (P.s1[i] - P.s0[i]) * e) * 2 * 0.01; D[j * 4 + 1] = q; D[j * 4 + 2] = P.seed[i];
      D[j * 4 + 3] = P.a0[i] * smooth(0, 0.08, q) * Math.pow(1 - q, 1.4); // in quickly, out softly
    }
    s.geo.instanceCount = n; s.aPos.needsUpdate = true; s.aD.needsUpdate = true;
    // --- uniforms ---
    ctx.sun.getWorldPosition(s.sun); ctx.sun.target.getWorldPosition(s.tgt);
    if (MAP.id === 'terra') s.mat.uniforms.uDust.value.set(0.24, 0.22, 0.15); else s.mat.uniforms.uDust.value.set(0.50, 0.41, 0.30);
    s.mat.uniforms.uSunV.value.copy(s.sun).sub(s.tgt).normalize().transformDirection(ctx.camera.matrixWorldInverse);
    const d = s.depth;
    if (d.texture && d.target) { s.mat.uniforms.tDepth.value = d.texture; s.mat.uniforms.uRes.value.set(d.target.width, d.target.height); s.mat.uniforms.uHaveDepth.value = 1; }
  },
  dispose(s, ctx) { ctx.dyn.remove(s.mesh); s.mesh.geometry.dispose(); s.mat.dispose(); s.depth.release(); },
});
