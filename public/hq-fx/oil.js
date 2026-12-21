// hq-fx/oil.js - point 7 oil under wrecks (docs/packages/aaa-grafik.md). Ben: "Nur Oel unter Wracks (keine Pfuetzen, keine anderen Spuren)".
// Under every destroyed ground vehicle a dark, glossy oil patch spreads over a few seconds, stays as long as the wreck lies and fades with it.
// One instanced quad per wreck, one draw call for all; the shape is made in the fragment shader (polar harmonics + noise, seeded by the unit id,
// so both players see the same patch). The gloss: sky reflected with a Fresnel term (seen flat: bright sky, seen steeply: nearly black), the sun's
// glint; the rim is a soft, ragged fade without colour (a rainbow film read as an edge artefact). It lies flat just above the ground (small lift + polygon offset, like the decals of render3d.js) and
// is drawn under the wreck body by the depth test. Looks only: reads st.WR (the wrecks of the game), writes nothing of the game.
import { register } from './index.js';
import { DT } from '../sim.js';

const MAX = 64; // wrecks that carry a patch at once (the oldest shown ones are dropped first)
const LIFT = 0.35; // field units above the ground (the decals sit at 0.1 .. 0.22, the tyre tracks at 0.8)
const SPREAD = 4.5; // seconds until the patch has its full size
const FADE_IN = 0.6, FADE_OUT = 1.6; // seconds
const NORM = 0.5; // nominal radius of the shape in quad units (the quad has half width 1: lobes and satellites stay inside)
const AIR = new Set(['vos', 'hal', 'dro', 'dhe', 'bmb']); // aircraft wrecks: a patch only once the hull lies on the ground (wreck-fall.js: 0.95 s fall + 0.3 s bounce)
const LANDED = 1.3;
// patch radius in field units by wreck kind: about 5.4 x the half hull length of debris-fx.js KINDS (the hull is drawn 2.88 x the model, a tank is some 160 field units long), so the patch looks out from under the hull; chosen by the AI, tuned in the picture
const RADIUS = { mas: 157, lob: 151, zar: 129, shm: 129, kol: 129, plz: 129, vol: 196, bab: 106, btr: 106, pkr: 106, apc: 91, tgr: 91, hmr: 91, mini: 91, bsv: 106, nar: 98, tec: 84, med: 91, rad: 91, bik: 59, vos: 91, hal: 91, dro: 76, dhe: 76, bmb: 182 };

const frac = (v) => v - Math.floor(v);
const hash = (id, k) => frac(Math.sin(id * 12.9898 + k * 78.233) * 43758.5453);

const VERT = /* glsl */ `
attribute vec4 aOil; // x seed, y spread 0..1, z alpha, w unused
varying vec2 vP; varying vec3 vW; varying vec4 vO;
void main(){
  vP = position.xz; vO = aOil;
  vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vW = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const FRAG = /* glsl */ `
uniform vec3 uSun; // unit vector towards the sun
varying vec2 vP; varying vec3 vW; varying vec4 vO;
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p){ return vn(p) * 0.55 + vn(p * 2.1 + 7.3) * 0.3 + vn(p * 4.3 + 1.7) * 0.15; }
// signed inside distance of the patch in quad units: lobes by polar harmonics, a ragged edge, one small satellite; prog grows it
float blob(vec2 p, float seed, float prog){
  float s1 = fract(seed * 7.13), s2 = fract(seed * 13.7 + 0.3), s3 = fract(seed * 31.9 + 0.6), s4 = fract(seed * 5.31 + 0.8);
  vec2 q = p; q.x *= mix(0.82, 1.2, s1); q.y *= mix(1.2, 0.82, s1);
  float a = atan(q.y, q.x), r = length(q);
  float b = 0.09 * sin(2.0 * a + s1 * 6.283) + 0.075 * sin(3.0 * a + s2 * 6.283) + 0.05 * sin(5.0 * a + s3 * 6.283) + 0.03 * sin(8.0 * a + s4 * 6.283);
  float g = 0.2 + 0.8 * prog;
  float R = (${NORM.toFixed(2)} + b) * g + (fbm(p * 3.2 + seed * 10.0) - 0.5) * 0.2 * prog + (fbm(p * 8.0 + seed * 4.0) - 0.5) * 0.06 * prog;
  float d1 = R - r;
  vec2 c = vec2(cos(s2 * 6.283), sin(s2 * 6.283)) * 0.36 * g;
  float d2 = (0.17 + 0.06 * s3) * g * smoothstep(0.35, 0.8, prog) - length(p - c) + (fbm(p * 5.0 + seed * 3.0) - 0.5) * 0.05;
  return max(d1, d2);
}
void main(){
  float d = blob(vP, vO.x, vO.y);
  float mask = smoothstep(0.0, 0.085, d);                       // a soft, wide edge: the film thins out instead of stopping
  if (mask < 0.004) discard;
  float rim = 1.0 - smoothstep(0.0, 0.11, d);                 // the thin edge of the film (only darkens / thins, no colour)
  vec2 g = vec2(fbm(vP * 5.0 + vO.x * 9.0), fbm(vP * 5.0 + 17.0 + vO.x * 9.0)) - 0.5;
  vec3 n = normalize(vec3(g.x * 0.12, 1.0, g.y * 0.12));       // the surface is nearly still: a slight swell
  vec3 V = normalize(cameraPosition - vW);
  float c = clamp(dot(n, V), 0.0, 1.0);
  float F = 0.035 + 0.965 * pow(1.0 - c, 4.0);                 // Fresnel: steep = dark, flat = mirror
  vec3 R = reflect(-V, n);
  float ry = max(R.y, 0.0);
  vec3 sky = mix(vec3(1.25, 1.08, 0.88), vec3(0.5, 0.58, 0.72), pow(ry, 0.5));  // warm dusty horizon to blue zenith (linear, may exceed 1)
  float sunLobe = pow(max(dot(R, uSun), 0.0), 260.0) * 9.0 + pow(max(dot(R, uSun), 0.0), 18.0) * 0.9;
  vec3 col = vec3(0.006, 0.005, 0.0045);                       // the oil itself: nearly black, brown
  col += sky * (0.12 + F) * (0.5 + 0.9 * g.x) * 0.7 * vec3(0.9, 0.95, 1.0); // a restrained sky glint, no flat blue-grey sheet
  col += vec3(1.0, 0.88, 0.66) * min(sunLobe, 14.0) * (0.35 + 0.65 * F);
  col *= 1.0 - 0.3 * rim;                                       // no rainbow at the rim (read as an edge artefact): the film just gets thinner and darker
  col = min(max(col, vec3(0.0)), vec3(24.0));
  float alpha = mask * vO.z * mix(0.55, 0.92, smoothstep(0.0, 0.16, d));
  gl_FragColor = vec4(col, alpha);
}`;

register('oil', {
  skins: ['desert'],
  cost: 0.1, // ms, test/hq-ground.mjs cost: median difference of 12 wrecks on and off, 3 rounds (0, 0, 0.1), under load of 7 agents
  init(ctx) {
    const T = ctx.THREE;
    const geo = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    const attr = new T.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); attr.setUsage(T.DynamicDrawUsage);
    geo.setAttribute('aOil', attr);
    const mat = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uSun: { value: new T.Vector3(0.4, 0.8, 0.3) } },
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const mesh = new T.InstancedMesh(geo, mat, MAX);
    mesh.count = 0; mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.name = 'hq-oil'; mesh.castShadow = false; mesh.receiveShadow = false;
    ctx.dyn.add(mesh);
    return { ctx, mesh, mat, attr, geo, items: new Map(), o: new T.Object3D(), sun: new T.Vector3(), tgt: new T.Vector3() };
  },
  update(s, f) {
    const { st, now, dt } = f, ctx = s.ctx, WR = st.WR || [], tick = st.tick ?? st.ctick ?? 0, step = Math.min(dt || 0.016, 0.1);
    for (const it of s.items.values()) it.want = 0;
    for (const w of WR) {
      const R = RADIUS[w.kind]; if (!R) continue; // soldiers, emplacements: no patch
      const age = Math.max(0, (tick - (w.t ?? tick)) * DT); // seconds since it was destroyed (the same for both players)
      if (AIR.has(w.kind) && age < LANDED) continue; // a helicopter still falling
      if (w.nuke && w.t0 !== undefined && performance.now() - w.t0 < 1900) continue; // flung by the atom bomb: still flying
      const key = w.id ?? Math.round(w.x * 31 + w.y * 17);
      let it = s.items.get(key);
      if (!it) { it = { key, born: now - age * 1000, a: 0, want: 1, seed: hash(typeof key === 'number' ? key : 1, 1) + 0.013 }; s.items.set(key, it); }
      it.w = w; it.R = R; it.want = 1;
    }
    for (const [k, it] of s.items) {
      it.a += it.want ? step / FADE_IN : -step / FADE_OUT; it.a = Math.min(1, Math.max(0, it.a));
      if (!it.want && it.a <= 0) s.items.delete(k);
    }
    ctx.sun.getWorldPosition(s.sun); ctx.sun.target.getWorldPosition(s.tgt); s.mat.uniforms.uSun.value.copy(s.sun).sub(s.tgt).normalize();
    const list = [...s.items.values()].sort((p, q) => q.born - p.born).slice(0, MAX), A = s.attr.array;
    let n = 0;
    for (const it of list) {
      const w = it.w, k = Math.min(1, Math.max(0, (now - it.born) / 1000 / SPREAD)), prog = 1 - Math.pow(1 - k, 3); // fast at first, then slowing down
      const sc = (it.R / NORM) * 0.01, id = typeof it.key === 'number' ? it.key : 1;
      s.o.position.copy(ctx.f2w(w.x, w.y, LIFT)); s.o.rotation.set(0, -(w.a || 0) + (hash(id, 2) - 0.5) * 0.9, 0); s.o.scale.set(sc, 1, sc);
      s.o.updateMatrix(); s.mesh.setMatrixAt(n, s.o.matrix);
      A[n * 4] = it.seed; A[n * 4 + 1] = prog; A[n * 4 + 2] = it.a; A[n * 4 + 3] = 0; n++;
    }
    s.mesh.count = n; s.mesh.instanceMatrix.needsUpdate = true; s.attr.needsUpdate = true;
  },
  dispose(s, ctx) { ctx.dyn.remove(s.mesh); s.mesh.dispose(); s.geo.dispose(); s.mat.dispose(); s.items.clear(); },
});
