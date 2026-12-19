// hq-fx/blast.js - point 16 better explosions and hits (docs/packages/aaa-grafik.md).
// Extra layers ON TOP of what the normal mode draws (nothing is removed): a short bright core, a fireball that burns down into dark smoke,
// glowing splinters that fly in an arc and leave a short streak, a pressure wave (a short burst of air distortion through heatAt of heat.js);
// small arms leave sparks on metal (armoured targets) and a small puff of dust on walls, ground and soft bodies.
// Size follows the weapon: grenade small, tank shell medium, artillery / bomb / Javelin / rocket large (SIZE below).
// Source: the same events of the simulation that dyn-light.js listens to (ctx.events: nade, hit, javhit, rkthit, impact, bmbhit, airhit, gunhit).
// The ground shock ring and the rising sand cloud at an impact are made by dust.js already; they are NOT repeated here.
// A vehicle that is destroyed (event 'death' of the simulation, game.js effect(e) hands it on through R.shot.ev) gets its own, larger stage: a tongue of flame, a fireball,
// splinters and a rain of sparks, a small second bang after 0.2 to 0.5 s (a helicopter or plane: the fall, the second bang is the impact on the ground), a pressure wave.
// Size by class (DEATH below, from UNITS hp / light / huge / bomber / air): light vehicle < tank < tier IV vehicle / bomber. Soldiers get nothing. The wreck and its smoke are made by game.js and smoke.js.
// Many deaths in one tick (an atomic bomb): the 5 nearest to the camera get the full stage, the next 12 a short one, the rest nothing; the pools below stay fixed.
// Two instanced draw calls with fixed pools (puffs MAXP, streaks MAXS; the oldest is overwritten first), premultiplied blending (fire adds light,
// smoke covers), puffs fade softly against the depth of the scene (ctx.depth). Every output is clamped for the half-float buffers.
// Looks only: reads events and the unit entries, writes nothing of the game; the randomness is a small generator of its own (looks only).
import { register } from './index.js';
import { UNITS } from '../sim.js';
import { WIND } from '../world-plants.js';
import { flameFire } from '../flame-kit.js'; // the fireball is made of flame-kit.js particles (one flame look for every fire, docs/packages/aaa-grafik/feuer.md)

const MAXP = 520, MAXS = 120; // fixed ceilings (puffs incl. chunks and dust, streaks) alive at once; before: 360 + 260 = 620, now 640
const QUEUE = 24, HITS_PER_FRAME = 6;
// size factor by event; "s" scales radii, counts and lifetimes
const SIZE = { nade: 0.4, airhit: 0.3, hit_small_big: 0.5, hit_tank: 0.8, hit_mas: 1.05, javhit: 1.3, rkt_big: 1.3, rkt: 0.6, impact: 1.2, impact_air: 0.35, bmbhit: 1.55, gunhit: 0.9 };
const DEATH = { light: 1.4, tank: 1.8, air: 1.7, big: 2.4 }; // size factors of a destroyed vehicle (a tank shell is 0.8, a bomb 1.55)
const DEATH_FULL = 5, DEATH_LITE = 12, DEATH_QUEUE = 96, LATER_MAX = 48, WAVES_MAX = 24; // how many deaths of one frame are drawn, caps of the queues
// a stable number 0..1 from an id and a salt: the same vehicle looks the same for both players (looks only, no Math.random)
const hash01 = (n, salt) => { let h = Math.imul((n | 0) ^ salt, 0x9e3779b1); h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const G = 520; // gravity of the splinters, field units / s^2
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const PUFF_VERT = /* glsl */ `
attribute vec3 aPos; attribute vec4 aD; attribute vec4 aK; // world position; x size (diameter, world), y age 0..1, z seed, w opacity; x type (0 core, 1 smoke / fire, 2 chunk, 3 dust ring), y fire fraction of the life, z age in seconds (chunks), w sand (0 smoke .. 1 sand)
varying vec2 vUv; varying vec4 vD; varying vec4 vK; varying float vZ;
void main(){
  vUv = uv; vD = aD; vK = aK;
  vec4 mv = viewMatrix * modelMatrix * vec4(aPos, 1.0);
  vZ = -mv.z;
  mv.xy += position.xy * aD.x;
  if (aK.x > 0.5 && aK.x < 1.5) mv.z += aD.x * 0.45; // fireball / smoke puff: moved towards the camera by its radius (as flame-kit.js does) so the ground never cuts the round cloud along a straight line; the soft depth fade below still uses vZ
  gl_Position = projectionMatrix * mv;
}`;
const PUFF_FRAG = /* glsl */ `
uniform sampler2D tDepth; uniform vec2 uRes; uniform vec3 uSunV; uniform float uHaveDepth;
varying vec2 vUv; varying vec4 vD; varying vec4 vK; varying float vZ;
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
void main(){
  vec2 p = vUv * 2.0 - 1.0; float rr = dot(p, p);
  if (rr >= 1.0) discard;
  float q = vD.y, seed = vD.z, type = vK.x;
  float ca = cos(seed * 6.283), sa = sin(seed * 6.283);
  vec2 r = mat2(ca, -sa, sa, ca) * p;
  float n = vn(r * 2.6 + seed * 31.0 + q * 1.4) * 0.6 + vn(r * 5.3 + seed * 7.0 - q * 0.9) * 0.4;
  float dens = smoothstep(1.0, 0.05, sqrt(rr));
  float a = clamp(dens * (0.35 + 1.0 * n) - 0.18 * q, 0.0, 1.0);
  a = smoothstep(0.05, 0.9, a);
  vec3 col; float alpha;
  if (type < 0.5) { // the core: a hard white-yellow flash, a smooth disc
    float c = pow(1.0 - sqrt(rr), 1.6);
    col = mix(vec3(1.0, 0.55, 0.2), vec3(1.0, 0.95, 0.75), c) * (1.2 + 1.3 * c) * c; alpha = 0.0;
    gl_FragColor = vec4(min(max(col, vec3(0.0)), vec3(3.2)) * vD.w, 0.0); return;
  }
  float h = pow(clamp(1.0 - q / max(vK.y, 0.01), 0.0, 1.0), 1.4); // how much of it still burns
  vec3 nrm = normalize(vec3(p + (n - 0.5) * 0.5, sqrt(max(1.0 - rr, 0.04))));
  float lam = dot(nrm, uSunV) * 0.5 + 0.5;
  vec3 smoke = mix(vec3(0.13, 0.11, 0.095), vec3(0.62, 0.40, 0.20), vK.w) * (0.35 + 1.1 * lam) + vec3(0.04, 0.045, 0.055);
  float cc = 1.0 - sqrt(rr); // 1 in the middle of the puff, 0 at the edge
  vec3 fire = mix(vec3(0.42, 0.07, 0.025), vec3(1.0, 0.34, 0.06), smoothstep(0.0, 0.5, cc)); // dark red at the rim, orange inside
  fire = mix(fire, vec3(1.0, 0.88, 0.55), smoothstep(0.4, 0.95, cc) * (0.35 + 0.65 * h)); // a bright, pale core that darkens towards the outside
  fire *= (0.8 + 1.6 * h) * (0.6 + 0.8 * n);
  float soft = 1.0;
  if (uHaveDepth > 0.5) {
    float sd = texture2D(tDepth, gl_FragCoord.xy / uRes).r;
    float front = vZ - vD.x * 0.5 * sqrt(max(1.0 - rr, 0.0));
    soft = sd < 0.05 ? 1.0 : clamp((sd - front) / (vD.x * 0.45 + 0.02), 0.0, 1.0);
  }
  float A = a * vD.w * soft;
  if (type > 1.5 && type < 2.5) { // a dark, irregular chunk that turns; glowing only for its first fifth of a second
    float sd2 = fract(seed * 7.31);
    vec2 pc = vec2(p.x, p.y * (0.5 + 0.7 * sd2));
    float an = atan(pc.y, pc.x) + seed * 6.283 + (seed - 0.5) * 18.0 * vK.z;
    float rad = 0.62 + 0.2 * sin(an * 3.0 + seed * 17.0) + 0.11 * sin(an * 5.0 + seed * 41.0) + 0.06 * sin(an * 9.0 + seed * 5.0);
    float dd = length(pc) / max(rad, 0.2);
    if (dd > 1.0) discard;
    float lamc = clamp(dot(normalize(vec3(pc, 0.6)), uSunV) * 0.5 + 0.5, 0.0, 1.0);
    vec3 dark = vec3(0.12, 0.09, 0.07) * (0.35 + 1.1 * lamc) + vec3(0.02);
    float hot = pow(clamp(1.0 - vK.z / 0.22, 0.0, 1.0), 1.6);
    vec3 cc2 = dark + vec3(1.0, 0.42, 0.08) * hot * (1.6 - 0.9 * dd);
    float Ac = vD.w * soft * (1.0 - smoothstep(0.82, 1.0, dd));
    gl_FragColor = vec4(min(max(cc2 * Ac, vec3(0.0)), vec3(3.0)), clamp(Ac, 0.0, 1.0)); return;
  }
  col = smoke * A * (1.0 - h) + fire * A * h;   // premultiplied: smoke covers, fire adds
  alpha = A * (1.0 - h);
  gl_FragColor = vec4(min(max(col, vec3(0.0)), vec3(4.0)), clamp(alpha, 0.0, 1.0));
}`;

const STREAK_VERT = /* glsl */ `
attribute vec3 aA; attribute vec3 aB; attribute vec4 aC; // head and tail in world units; x width (world), y brightness, z heat 0..1
varying vec2 vUv; varying vec4 vC;
void main(){
  vUv = uv; vC = aC;
  vec4 va = viewMatrix * modelMatrix * vec4(aA, 1.0), vb = viewMatrix * modelMatrix * vec4(aB, 1.0);
  float u = position.x + 0.5;                    // 1 at the head, 0 at the tail
  vec4 mv = mix(vb, va, u);
  vec2 d = va.xy - vb.xy; float l = length(d); d = l > 1e-5 ? d / l : vec2(1.0, 0.0);
  mv.xy += vec2(-d.y, d.x) * position.y * aC.x + d * (u - 0.5) * aC.x * 0.5;
  gl_Position = projectionMatrix * mv;
}`;
const STREAK_FRAG = /* glsl */ `
varying vec2 vUv; varying vec4 vC;
void main(){
  float u = vUv.x, v = abs(vUv.y * 2.0 - 1.0);
  float body = pow(u, 1.7) * (1.0 - smoothstep(0.0, 1.0, v / (0.12 + 0.88 * u)));  // a thin spike: bright at the head, narrowing to a point at the tail (no box)
  vec3 col = mix(vec3(1.0, 0.32, 0.06), vec3(1.0, 0.86, 0.55), vC.z * smoothstep(0.4, 1.0, u)) * vC.y * body;
  gl_FragColor = vec4(min(max(col, vec3(0.0)), vec3(3.0)), 0.0);
}`;

register('blast', {
  skins: ['desert'],
  cost: 0.3, // ms per frame: node test/hq-blast.mjs cost, 1600x900, a salvo every 600 ms, under load of 6 parallel agents (medians 9.1 / 11.8 / 10.8 with against 10.2 / 11.4 / 11.3 without in the quiet runs, i.e. below the noise; CPU update 0.06 ms; 2 draw calls), rounded up; the main session re-measures
  init(ctx) {
    const T = ctx.THREE;
    const base = new T.PlaneGeometry(1, 1);
    const mk = (n) => { const g = new T.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv); g.instanceCount = 0; return g; };
    const attr = (g, name, n, size) => { const a = new T.InstancedBufferAttribute(new Float32Array(n * size), size); a.setUsage(T.DynamicDrawUsage); g.setAttribute(name, a); return a; };
    const gp = mk(), gs = mk();
    const aPos = attr(gp, 'aPos', MAXP, 3), aD = attr(gp, 'aD', MAXP, 4), aK = attr(gp, 'aK', MAXP, 4);
    const aA = attr(gs, 'aA', MAXS, 3), aB = attr(gs, 'aB', MAXS, 3), aC = attr(gs, 'aC', MAXS, 4);
    const depth = ctx.depth.acquire();
    const blend = { transparent: true, depthWrite: false, depthTest: true, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };
    const mp = new T.ShaderMaterial({ vertexShader: PUFF_VERT, fragmentShader: PUFF_FRAG, ...blend,
      uniforms: { tDepth: { value: depth.texture }, uRes: { value: new T.Vector2(1, 1) }, uSunV: { value: new T.Vector3(0, 1, 0) }, uHaveDepth: { value: 0 } } });
    const ms = new T.ShaderMaterial({ vertexShader: STREAK_VERT, fragmentShader: STREAK_FRAG, ...blend, side: T.DoubleSide });
    const meshP = new T.Mesh(gp, mp), meshS = new T.Mesh(gs, ms);
    for (const [m, nm, ro] of [[meshP, 'hq-blast-puffs', 3], [meshS, 'hq-blast-streaks', 4]]) { m.frustumCulled = false; m.renderOrder = ro; m.name = nm; m.castShadow = false; m.receiveShadow = false; ctx.dyn.add(m); }
    const F = (n) => new Float32Array(n);
    const P = { x: F(MAXP), y: F(MAXP), z: F(MAXP), vx: F(MAXP), vy: F(MAXP), vz: F(MAXP), age: F(MAXP).fill(1e9), life: F(MAXP).fill(1), s0: F(MAXP), s1: F(MAXP), seed: F(MAXP), a0: F(MAXP), type: F(MAXP), fire: F(MAXP), sand: F(MAXP), delay: F(MAXP) };
    const S = { x: F(MAXS), y: F(MAXS), z: F(MAXS), vx: F(MAXS), vy: F(MAXS), vz: F(MAXS), age: F(MAXS).fill(1e9), life: F(MAXS).fill(1), w: F(MAXS), b: F(MAXS), heat: F(MAXS), bounced: new Uint8Array(MAXS) };
    const st = { ctx, meshP, meshS, mp, ms, gp, gs, depth, aPos, aD, aK, aA, aB, aC, P, S, hp: 0, hs: 0, q: [], hitQ: [], tap: null, rnd: 98765, clock: 0, deathQ: [], later: [], recent: [], fires: [], deaths: 0, sun: new T.Vector3(), tgt: new T.Vector3(), cp: new T.Vector3(), cq: new T.Vector3(), order: new Uint16Array(MAXP), key: new Float32Array(MAXP), waves: [] };
    st.tap = (e) => {
      let s = 0;
      switch (e.k) {
        case 'nade': s = SIZE.nade; break;
        case 'airhit': s = SIZE.airhit; break;
        case 'javhit': s = SIZE.javhit; break;
        case 'rkthit': if (e.nuke) return; s = e.big ? SIZE.rkt_big : SIZE.rkt; break;
        case 'impact': s = e.air ? SIZE.impact_air : SIZE.impact; break;
        case 'bmbhit': s = SIZE.bmbhit; break;
        case 'gunhit': s = SIZE.gunhit; break;
        case 'hit':
          if (e.mas) s = SIZE.hit_mas; else if (e.tank) s = SIZE.hit_tank; else if (e.big) s = SIZE.hit_small_big;
          else { if (st.hitQ.length < 32) st.hitQ.push({ x: e.x, y: e.y, z: e.z || 12, sm: !!e.sm }); return; }
          break;
        case 'death': {
          const u = e.u, d = u && UNITS[u.t];
          if (!d || u.t === 'sol' || !(d.crew || d.air) || st.deathQ.length >= DEATH_QUEUE) return;
          const mh = u.mh || d.hp || 1000;
          const k = d.air && !d.bomber ? DEATH.air : (d.huge || d.bomber || mh >= 2500) ? DEATH.big : (d.light || mh < 700) ? DEATH.light : DEATH.tank;
          st.deathQ.push({ x: u.x, y: u.y, id: u.id | 0, k: u.abandoned ? k * 0.6 : k, air: !!d.air, armoured: !!d.armor, nuke: !!(u.blown && u.blown.nuke) });
          return;
        }
        default: return;
      }
      if (st.q.length < QUEUE) st.q.push({ x: e.x, y: e.y, z: e.z || (e.k === 'bmbhit' ? 4 : 10), s, sk: e.k });
    };
    ctx.events && ctx.events.on(st.tap);
    return st;
  },
  update(s, f) {
    const { ctx, P, S } = s, slow = (window.__hf3d && window.__hf3d.R.shot && window.__hf3d.R.shot.slow) ?? 1, step = Math.min(f.dt || 0.016, 0.1) * slow; // slow: the time scale of shot-fx.js (slow motion in the lab and in tests)
    const rand = () => { s.rnd = (s.rnd * 16807) % 2147483647; return s.rnd / 2147483647; };
    const puff = (x, y, z, vx, vy, vz, s0, s1, life, a0, type, fire, sand, delay = 0) => {
      const i = s.hp; s.hp = (s.hp + 1) % MAXP;
      P.x[i] = x; P.y[i] = y; P.z[i] = z; P.vx[i] = vx; P.vy[i] = vy; P.vz[i] = vz; P.age[i] = -delay; P.life[i] = life; P.s0[i] = s0; P.s1[i] = s1; P.seed[i] = rand(); P.a0[i] = a0; P.type[i] = type; P.fire[i] = fire; P.sand[i] = sand;
    };
    const streak = (x, y, z, vx, vy, vz, life, w, b, heat) => {
      const i = s.hs; s.hs = (s.hs + 1) % MAXS;
      S.x[i] = x; S.y[i] = y; S.z[i] = z; S.vx[i] = vx; S.vy[i] = vy; S.vz[i] = vz; S.age[i] = 0; S.life[i] = life; S.w[i] = w; S.b[i] = b; S.heat[i] = heat; S.bounced[i] = 0;
    };
    // armoured body near a point (the events do not say what was hit): the nearest unit within 45 field units
    const armoured = (x, y) => { let best = 45 * 45, hit = null; for (const [u] of ctx.units()) { const dx = u.x - x, dy = u.y - y, d = dx * dx + dy * dy; if (d < best) { best = d; hit = u; } } return hit ? !!(UNITS[hit.t] && UNITS[hit.t].armor) : false; };
    const wx = WIND.dir.value.x * 20 * WIND.gust.value, wy = WIND.dir.value.y * 20 * WIND.gust.value;
    // one explosion: core (a short flash), fireball, smoke, splinters, pressure wave. o.noCore: a core of the same blast is there already; o.lite: the short stage of a crowd of deaths
    const boom = (x, y, z, k, metal, o = {}) => {
      const kc = Math.min(k, o.kcMax ?? 1.7), lite = !!o.lite, sz = o.sz ?? 1;
      if (!o.noCore) puff(x, y, z + 6 * kc, 0, 0, 20 * kc, 20 * kc, 66 * kc, 0.18 + 0.12 * kc, o.core ?? 1, 0, 0.5, 0);
      if (s.fires.length < 48) s.fires.push({ x, y, z: z * 0.5 + 6, k, lite, t: 0, life: (0.5 + 0.3 * Math.min(k, 1.8)) * (lite ? 0.7 : 1), sz }); // flame-kit emitter of this blast
      const nf = Math.round((3 + 5 * k) * (lite ? 0.5 : 1));
      for (let i = 0; i < nf; i++) {
        const an = rand() * 6.283, rr = rand() * 9 * k;
        puff(x + Math.cos(an) * rr, y + Math.sin(an) * rr, z * 0.5 + 4 + rand() * 8 * k, Math.cos(an) * 20 * k * rand(), Math.sin(an) * 20 * k * rand(), (30 + 70 * rand()) * (0.5 + 0.5 * k),
          ((11 + 5 * rand()) * k + 6) * sz * 1.3, ((30 + 16 * rand()) * k + 12) * sz * 1.3, (1.3 + 1.1 * rand()) * (0.7 + 0.45 * k), 0.8, 1, 0.07 + 0.05 * rand(), 0, 0.02 * i); // body of the fireball (smoke with a short warm start): the flames are the flame-kit emitter below
      }
      // dark smoke on top of the fireball (low count: smoke.js owns the columns)
      const ns = Math.round((1 + 3 * k) * (lite ? 0.5 : 1));
      for (let i = 0; i < ns; i++) {
        const an = rand() * 6.283;
        puff(x + Math.cos(an) * 6 * k, y + Math.sin(an) * 6 * k, z * 0.5 + 8 + rand() * 10, Math.cos(an) * 12, Math.sin(an) * 12, (35 + 40 * rand()) * (0.6 + 0.4 * k), (12 + 5 * rand()) * k + 6, (26 + 14 * rand()) * k + 10, (2.2 + 1.2 * rand()) * (0.7 + 0.4 * k), 0.5, 1, 0.02, 0.05, 0.25);
      }
      // chunks: small dark, irregular pieces that turn, of different size and speed, thrown in a few jets (not evenly round); only a short glow
      const kk = Math.min(k, 1.6), nch = Math.round((5 + 9 * kk) * (metal ? 1.2 : 1) * (lite ? 0.4 : 1));
      const j0 = rand() * 6.283, j1 = j0 + 1.6 + rand() * 1.8, j2 = j1 + 1.4 + rand() * 1.8, jets = [j0, j1, j2];
      for (let i = 0; i < nch; i++) {
        const an = rand() < 0.68 ? jets[Math.floor(rand() * 3) % 3] + (rand() - 0.5) * 0.9 : rand() * 6.283, r2 = rand();
        const sp = (50 + 330 * r2 * r2) * (0.55 + 0.45 * kk), up = (80 + 300 * rand()) * (0.6 + 0.4 * kk), sz2 = (1.1 + 2.5 * rand() * rand()) * (0.7 + 0.3 * kk) * sz;
        puff(x, y, z + 4, Math.cos(an) * sp, Math.sin(an) * sp, up, sz2, sz2, 0.8 + 0.9 * rand(), 1, 2, 0, 0);
      }
      // a few short sparks (thin spikes)
      const nsp = Math.round((2 + 2 * kk) * (metal ? 1.5 : 1) * (lite ? 0 : 1));
      for (let i = 0; i < nsp; i++) { const an = rand() * 6.283, sp = 140 + 220 * rand(); streak(x, y, z + 4, Math.cos(an) * sp, Math.sin(an) * sp, 120 + 240 * rand(), 0.25 + 0.3 * rand(), 0.9, 1.4 + 1.0 * rand(), 1); }
      // dust ring: a soft ring of sand-coloured puffs that runs out along the ground and fades fast
      if (!lite && k > 0.3) {
        const nd = Math.round(4 + 5 * kk), ph = rand() * 6.283;
        for (let i = 0; i < nd; i++) {
          const an = ph + (i + rand() * 0.6) / nd * 6.283, sp = (90 + 70 * rand()) * (0.6 + 0.4 * kk);
          puff(x + Math.cos(an) * 6, y + Math.sin(an) * 6, 3 + rand() * 3, Math.cos(an) * sp, Math.sin(an) * sp, 0, (7 + 3 * rand()) * kk * sz + 3, (20 + 8 * rand()) * kk * sz + 8, 0.7 + 0.25 * rand(), 0.34, 3, 0, 1);
        }
      }
      // pressure wave: a short burst of air distortion (heat.js owns the pass)
      if (!lite && s.waves.length < WAVES_MAX) { const kw = Math.min(k, 1.6); s.waves.push({ x, y, z: z + 8, age: 0, str: 1.2 + 1.2 * kw, rad: 0.12 + 0.2 * kw, life: 0.3 + 0.2 * kw }); }
    };
    // --- explosions of this frame ---
    s.clock += step;
    for (const e of s.q) { boom(e.x, e.y, e.z, e.s, armoured(e.x, e.y)); s.recent.push({ x: e.x, y: e.y, t: s.clock, s: e.s }); }
    s.recent = s.recent.filter((r) => s.clock - r.t < 0.6).slice(-48);
    // --- destroyed vehicles of this frame: the nearest to the camera first, the crowd gets the short stage or nothing ---
    if (s.deathQ.length) {
      const cam0 = ctx.camera.position;
      for (const d of s.deathQ) d.dist = ctx.f2w(d.x, d.y, 0).distanceToSquared(cam0);
      s.deathQ.sort((a, b) => a.dist - b.dist);
      s.deathQ.forEach((d, n) => {
        if (n >= DEATH_FULL + DEATH_LITE) return;
        const lite = n >= DEATH_FULL || d.nuke, k = d.k * (d.nuke ? 0.6 : lite ? 0.75 : 1), zz = d.air ? 55 : 10;
        const keep = s.rnd; s.rnd = Math.floor(hash01(d.id, 0x51) * 2147483645) + 1; // the same numbers for the same vehicle
        // a bigger blast at the same place and moment (bomb, Javelin, big rocket, artillery) already shows the main fireball: then only the sparks and the second bang follow
        const cover = s.recent.some((r) => r.s >= 1.2 && (r.x - d.x) ** 2 + (r.y - d.y) ** 2 < 70 * 70);
        const core = s.recent.some((r) => (r.x - d.x) ** 2 + (r.y - d.y) ** 2 < 40 * 40);
        if (!cover) boom(d.x, d.y, zz, k, d.armoured, { lite, noCore: core, core: 0.5, kcMax: 1.0, sz: 0.75 });
        if (!lite) {
          // the tongue of flame: narrow, fast, rises out of the hull
          const nt = 4 + Math.round(2 * k);
          for (let i = 0; i < nt; i++) puff(d.x + (rand() - 0.5) * 8 * k, d.y + (rand() - 0.5) * 8 * k, zz * 0.4 + 4 + i * 3, (rand() - 0.5) * 14, (rand() - 0.5) * 14, (110 + 90 * rand()) * (0.6 + 0.3 * k),
            7 * k + 4, 15 * k + 8, 0.9 + 0.5 * rand(), 0.8, 1, 0.5, 0, 0.03 * i);
          // the rain of sparks: slow, thin, long-lived
          const nr = Math.round(8 + 8 * k);
          for (let i = 0; i < nr; i++) { const an = rand() * 6.283, sp = 50 + 150 * rand(); streak(d.x, d.y, zz + 6, Math.cos(an) * sp, Math.sin(an) * sp, 230 + 250 * rand(), 0.9 + 0.7 * rand(), 0.8, 1.2 + 1.0 * rand(), 1); }
          // the second, small bang (a helicopter or plane: the impact on the ground) after 0.2 to 0.5 s
          if (s.later.length < LATER_MAX) s.later.push({ t: 0.2 + 0.3 * hash01(d.id, 0x77), x: d.x + (hash01(d.id, 0x91) - 0.5) * 28, y: d.y + (hash01(d.id, 0xa3) - 0.5) * 28, z: d.air ? 6 : 14, k: Math.min(1.0, (d.air ? 0.55 : 0.4) * k), id: d.id, metal: d.armoured });
        }
        s.rnd = keep; s.deaths++;
      });
      s.deathQ.length = 0;
    }
    for (let i = s.later.length - 1; i >= 0; i--) {
      const l = s.later[i]; l.t -= step; if (l.t > 0) continue;
      const keep = s.rnd; s.rnd = Math.floor(hash01(l.id, 0x33) * 2147483645) + 1;
      boom(l.x, l.y, l.z, l.k, l.metal, { core: 0.5, kcMax: 0.9, sz: 0.8 }); s.rnd = keep; s.later.splice(i, 1);
    }
    s.q.length = 0;
    // --- hits of small arms: sparks on metal, a puff of dust elsewhere ---
    let n = 0;
    for (const h of s.hitQ) {
      if (n++ >= HITS_PER_FRAME) break;
      if (!h.sm && armoured(h.x, h.y)) {
        const ns = 2 + Math.floor(rand() * 3);
        for (let i = 0; i < ns; i++) { const an = rand() * 6.283, sp = 90 + 170 * rand(); streak(h.x, h.y, h.z, Math.cos(an) * sp, Math.sin(an) * sp, 60 + 160 * rand(), 0.25 + 0.3 * rand(), 0.9, 1.2 + 0.8 * rand(), 1); }
        puff(h.x, h.y, h.z, 0, 0, 0, 3, 9, 0.09, 0.9, 0, 0.5, 0);
      } else {
        puff(h.x, h.y, h.z, (rand() - 0.5) * 10, (rand() - 0.5) * 10, 12 + 10 * rand(), 3.5, 11 + 4 * rand(), 0.9 + 0.5 * rand(), h.sm ? 0.1 : 0.2, 1, 0.0, 1);
      }
    }
    s.hitQ.length = 0;
    // heat.js: the pressure waves of this frame
    const heatAt = window.__hqfx && window.__hqfx.heatAt;
    for (let i = s.waves.length - 1; i >= 0; i--) {
      const w = s.waves[i], age = (w.age += step);
      if (age > w.life) { s.waves.splice(i, 1); continue; }
      if (heatAt) { const p = ctx.f2w(w.x, w.y, w.z).applyMatrix4(ctx.ZG.matrixWorld); heatAt(p.x, p.y, p.z, w.str * Math.pow(1 - age / w.life, 1.5), w.rad * (1 + 1.6 * age / w.life)); }
    }
    // --- the flames of the fireballs: flame-kit.js particles (a ball body and tongues), only while the blast burns ---
    for (let i = s.fires.length - 1; i >= 0; i--) {
      const fe = s.fires[i]; fe.t += step; if (fe.t >= fe.life) { s.fires.splice(i, 1); continue; }
      const u = fe.t / fe.life, pw = (1.25 - 0.9 * u) * (fe.lite ? 0.7 : 1), kk = Math.min(fe.k, 1.8), w = ctx.f2w(fe.x, fe.y, fe.z + 8 * kk * (0.4 + u));
      const fsz = 0.01 * (8 + 9 * kk) * fe.sz, rad = 0.01 * (7 + 10 * kk) * fe.sz;
      flameFire(w.x, w.y, w.z, fsz, pw, step, { radius: rad, rate: 150 + 90 * kk, kind: 1, spread: 1 });
      flameFire(w.x, w.y, w.z, fsz * 0.8, pw, step, { radius: rad * 1.1, rate: 90 + 60 * kk, kind: 0 });
    }
    // --- move and write the puffs (back to front) ---
    const relax = 1 - Math.exp(-step * 0.8), rise = Math.exp(-step * 1.2);
    let np = 0; const cam = ctx.camera.position;
    for (let i = 0; i < MAXP; i++) {
      if (P.age[i] >= P.life[i]) continue;
      P.age[i] += step; if (P.age[i] < 0) continue;
      const ty = P.type[i], smoke = ty === 1 ? 1 : 0;
      if (ty === 2) { P.vz[i] -= G * step; if (P.z[i] <= 0 && P.vz[i] < 0) { P.vx[i] = P.vy[i] = P.vz[i] = 0; } } // chunk: ballistic, lies still on the ground
      else if (ty === 3) { const dr = Math.exp(-step * 3.2); P.vx[i] *= dr; P.vy[i] *= dr; } // dust ring: runs out fast
      else { P.vx[i] += (wx * (smoke ? 0.8 : 0.3) - P.vx[i]) * relax; P.vy[i] += (wy * (smoke ? 0.8 : 0.3) - P.vy[i]) * relax; P.vz[i] *= rise; }
      P.x[i] += P.vx[i] * step; P.y[i] += P.vy[i] * step; P.z[i] = Math.max(0, P.z[i] + P.vz[i] * step);
      if (P.age[i] >= P.life[i]) continue;
      s.order[np++] = i;
    }
    for (let j = 0; j < np; j++) { const i = s.order[j]; s.cp.copy(ctx.f2w(P.x[i], P.y[i], P.z[i])); s.key[i] = s.cp.distanceToSquared(cam); }
    const ord = s.order.subarray(0, np); ord.sort((a, b) => s.key[b] - s.key[a]);
    const A = s.aPos.array, D = s.aD.array, K = s.aK.array;
    for (let j = 0; j < np; j++) {
      const i = ord[j], q = P.age[i] / P.life[i], e = 1 - (1 - q) * (1 - q);
      s.cp.copy(ctx.f2w(P.x[i], P.y[i], P.z[i]));
      A[j * 3] = s.cp.x; A[j * 3 + 1] = s.cp.y; A[j * 3 + 2] = s.cp.z;
      D[j * 4] = (P.s0[i] + (P.s1[i] - P.s0[i]) * e) * 2 * 0.01; D[j * 4 + 1] = q; D[j * 4 + 2] = P.seed[i];
      const ty = P.type[i];
      D[j * 4 + 3] = ty === 0 ? P.a0[i] * Math.pow(1 - q, 2) : ty === 2 ? P.a0[i] * (1 - smooth(0.7, 1, q)) : ty === 3 ? P.a0[i] * smooth(0, 0.1, q) * Math.pow(1 - q, 2.4) : P.a0[i] * smooth(0, 0.06, q) * Math.pow(1 - q, 1.3);
      K[j * 4] = P.type[i]; K[j * 4 + 1] = P.fire[i]; K[j * 4 + 2] = P.age[i]; K[j * 4 + 3] = P.sand[i];
    }
    s.gp.instanceCount = np; s.aPos.needsUpdate = true; s.aD.needsUpdate = true; s.aK.needsUpdate = true;
    // --- move and write the streaks ---
    let ns = 0; const SA = s.aA.array, SB = s.aB.array, SC = s.aC.array;
    for (let i = 0; i < MAXS; i++) {
      if (S.age[i] >= S.life[i]) continue;
      S.age[i] += step; if (S.age[i] >= S.life[i]) continue;
      S.vz[i] -= G * step; S.x[i] += S.vx[i] * step; S.y[i] += S.vy[i] * step; S.z[i] += S.vz[i] * step;
      if (S.z[i] < 0) { if (S.bounced[i] || S.vz[i] > -30) { S.age[i] = S.life[i]; continue; } S.z[i] = 0; S.vz[i] *= -0.35; S.vx[i] *= 0.6; S.vy[i] *= 0.6; S.bounced[i] = 1; }
      const q = S.age[i] / S.life[i], tl = 0.09;
      s.cp.copy(ctx.f2w(S.x[i], S.y[i], S.z[i])); s.cq.copy(ctx.f2w(S.x[i] - S.vx[i] * tl, S.y[i] - S.vy[i] * tl, Math.max(0, S.z[i] - S.vz[i] * tl)));
      SA[ns * 3] = s.cp.x; SA[ns * 3 + 1] = s.cp.y; SA[ns * 3 + 2] = s.cp.z; SB[ns * 3] = s.cq.x; SB[ns * 3 + 1] = s.cq.y; SB[ns * 3 + 2] = s.cq.z;
      SC[ns * 4] = S.w[i] * 0.01; SC[ns * 4 + 1] = S.b[i] * Math.pow(1 - q, 1.2); SC[ns * 4 + 2] = Math.pow(1 - q, 2); SC[ns * 4 + 3] = 0;
      ns++;
    }
    s.gs.instanceCount = ns; s.aA.needsUpdate = true; s.aB.needsUpdate = true; s.aC.needsUpdate = true;
    // --- uniforms ---
    ctx.sun.getWorldPosition(s.sun); ctx.sun.target.getWorldPosition(s.tgt);
    s.mp.uniforms.uSunV.value.copy(s.sun).sub(s.tgt).normalize().transformDirection(ctx.camera.matrixWorldInverse);
    const d = s.depth;
    if (d.texture && d.target) { s.mp.uniforms.tDepth.value = d.texture; s.mp.uniforms.uRes.value.set(d.target.width, d.target.height); s.mp.uniforms.uHaveDepth.value = 1; }
    s.stats = { puffs: np, streaks: ns, deaths: s.deaths, later: s.later.length, waves: s.waves.length };
  },
  dispose(s, ctx) {
    ctx.events && ctx.events.off(s.tap); s.deathQ.length = 0; s.later.length = 0; s.fires.length = 0;
    ctx.dyn.remove(s.meshP); ctx.dyn.remove(s.meshS);
    s.gp.dispose(); s.gs.dispose(); s.mp.dispose(); s.ms.dispose(); s.depth.release();
  },
});
