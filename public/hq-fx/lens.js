// hq-fx/lens.js - point 17: camera and lens effects in a fight (docs/packages/aaa-grafik.md).
// One pass at the slot 'lens' (after bloom and tilt-shift, before the grading; linear light). It never moves the camera: the shake itself
// (shake / quake / boom in render3d.js) stays exactly what it is. What it adds, all of it only while something is going on:
//   aftershock   an explosion makes the sharpness of the whole picture ring for about a second: a blur of at most ~2 pixels that
//                swings in and out and dies away, as if the lens had been knocked
//   force        while the table shakes, the rim of the picture blurs and the colours part slightly towards the corners
//                (chromatic aberration); the middle, where the fight is read, stays sharp
//   dirt         grains of sand and a few drops on the lens: in the follow camera (the camera sits in a unit, ctx.following()), and for
//                some seconds after an explosion close to the camera. Sand darkens a little and lights up where the scene behind is
//                bright; drops bend the picture behind them. The picture of the dirt is made here in code (no file).
// Where it reads from: frame.st.shk (the shake of the table as game.js sums it: SHK + JSHK, 0..~64, decays by itself), frame.st.boom
// (0..1 under an atom bomb) and the five flash lights of render3d.js (ctx.flashLights: place, strength and start of the last muzzle
// flashes and explosions) for how close an explosion was. No hook in a foreign file is needed.
// While nothing shakes and no dirt shows the pass is disabled and costs nothing.
import { register } from './index.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

/** Values chosen by the AI against the pictures in docs/packages/aaa-grafik/lens/ (Ben has not confirmed them). */
export const LENS = {
  kickFrom: 3, //        a rise of the shake by this much within one frame counts as a hit ...
  kickFull: 16, //       ... and by this much as a full one
  kickFade: 2.6, //      per second: the aftershock is at 7 % after one second
  ring: 30, //           how fast the sharpness swings (radians per second)
  softPx: 1.1, //        aftershock: largest blur radius in pixels at 900 pixels of height
  edgePx: 2.5, //          force: largest blur radius in the corners
  chroma: 0.0018, //     force: how far red and blue part in the outermost corner (share of the picture)
  shakeFull: 22, //      the shake at which the force is full (SHAKE_MAX of render3d.js)
  flashMin: 20, //       flash lights weaker than this are muzzle flashes, not explosions
  nearBase: 5, //        an explosion reaches the lens within this distance (world units; the field is 114 wide) ...
  nearPerInt: 0.1, //    ... plus this per unit of its strength (a wreck 26 -> 7.6, an atom bomb 220 -> 27)
  followSand: 0.55, followDrops: 0.75, // how much dirt the lens of the follow camera always carries (0..1)
  dropHit: 1, //        drops a close explosion throws onto the lens (scales with how close it was; was 0.5: drops were hardly seen at a hit)
  squash: 0.5, //       a hit presses the bright parts down (highlights above 1.0 are divided by 1 + squash * kick * excess): a blast near the lens must not turn the picture white
  sandFade: 0.16, dropFade: 0.3, //    per second: dirt from an explosion is gone after about 20 s (sand) and 10 s (drops)
};

const W = 1024, H = 576;
/** The dirt on the lens: R = sand (grains and a few soft specks), G and B = the slope of the drops (0.5 = flat glass). Made once, from a fixed seed. */
function makeDirt(T) {
  let seed = 0x9e3779b9; const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const sand = new Float32Array(W * H), nx = new Float32Array(W * H), ny = new Float32Array(W * H);
  const rim = (x, y) => { const dx = (x / W - 0.5) * 2, dy = (y / H - 0.5) * 2; return Math.min(1, Math.hypot(dx * 0.9, dy)); }; // 0 middle .. 1 edge
  const place = (bias) => { for (;;) { const x = rnd() * W, y = rnd() * H; if (rnd() < bias + (1 - bias) * rim(x, y) ** 2) return [x, y]; } }; // the middle of a lens gets wiped, the rim collects
  const blob = (cx, cy, r, a, pw, ring) => {
    const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(W - 1, Math.ceil(cx + r)), y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(H - 1, Math.ceil(cy + r));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const d = Math.hypot(x - cx, y - cy) / r; if (d >= 1) continue; const v = a * ((1 - d) ** pw + ring * Math.max(0, 1 - Math.abs(d - 0.82) / 0.18) * 0.6); const i = y * W + x; sand[i] = Math.min(1, sand[i] + v); }
  };
  for (let i = 0; i < 1500; i++) { const [x, y] = place(0.12); blob(x, y, 1.1 + rnd() * rnd() * 4.6, 0.4 + rnd() * 0.6, 1.3, 0); } // grains
  for (let i = 0; i < 46; i++) { const [x, y] = place(0.05); blob(x, y, 7 + rnd() * 20, 0.05 + rnd() * 0.1, 0.5, 1); } // specks out of focus: a soft disc with a slightly brighter ring
  for (let i = 0; i < 26; i++) { // clusters: a gust of sand that stuck
    const [cx, cy] = place(0.05), n = 20 + Math.floor(rnd() * 40), sp = 14 + rnd() * 30;
    for (let k = 0; k < n; k++) { const a = rnd() * 6.283, d = rnd() * rnd() * sp; blob(cx + Math.cos(a) * d * 1.6, cy + Math.sin(a) * d, 0.8 + rnd() * 1.8, 0.3 + rnd() * 0.5, 1.3, 0); }
  }
  for (let i = 0; i < 22; i++) { // drops: a little taller than wide, the slope grows towards the rim like on a small lens
    const [cx, cy] = place(0.08), r = 9 + rnd() * rnd() * 40, ex = 0.85 + rnd() * 0.2, ey = 1 + rnd() * 0.25;
    const x0 = Math.max(0, Math.floor(cx - r * ex)), x1 = Math.min(W - 1, Math.ceil(cx + r * ex)), y0 = Math.max(0, Math.floor(cy - r * ey)), y1 = Math.min(H - 1, Math.ceil(cy + r * ey));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const dx = (x - cx) / (r * ex), dy = (y - cy) / (r * ey), d = Math.hypot(dx, dy); if (d >= 1 || d < 1e-4) continue;
      const m = d * d * Math.min(1, (1 - d) / 0.12), i = y * W + x; // slope: 0 in the middle, strongest near the rim, eased out at the very edge
      if (m > Math.hypot(nx[i], ny[i])) { nx[i] = (dx / d) * m; ny[i] = (dy / d) * m; }
    }
  }
  const px = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H; i++) { px[i * 4] = Math.round(sand[i] * 255); px[i * 4 + 1] = Math.round(127.5 + nx[i] * 127.5); px[i * 4 + 2] = Math.round(127.5 + ny[i] * 127.5); px[i * 4 + 3] = 255; }
  const tex = new T.DataTexture(px, W, H, T.RGBAFormat, T.UnsignedByteType);
  tex.minFilter = tex.magFilter = T.LinearFilter; tex.wrapS = tex.wrapT = T.ClampToEdgeWrapping; tex.generateMipmaps = false; tex.needsUpdate = true;
  return tex;
}

const FRAG = /* glsl */`
uniform sampler2D tDiffuse; uniform sampler2D tDirt; uniform vec4 uFx; uniform vec3 uDirt; uniform float uSquash; uniform vec2 uPx; uniform float uAspect;
varying vec2 vUv;
const vec3 LUM = vec3(0.2126, 0.7152, 0.0722);
vec3 tap(vec2 uv, vec2 ca) { // one sample of the scene, red and blue parted along ca
  if (dot(ca, ca) < 1e-10) return texture2D(tDiffuse, uv).rgb;
  return vec3(texture2D(tDiffuse, uv - ca).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv + ca).b);
}
void main() {
  vec2 p = vUv - 0.5;
  vec2 pa = vec2(p.x * uAspect, p.y);
  float r2 = dot(pa, pa) / (0.25 * (uAspect * uAspect + 1.0)); // 0 in the middle, 1 in the corner
  float edge = smoothstep(0.45, 1.0, r2);
  vec3 dirt = texture2D(tDirt, vUv).rgb;
  vec2 dn = (dirt.gb - 0.4980) * 2.0; float dm = min(length(dn), 1.0); if (dm < 0.02) { dn = vec2(0.0); dm = 0.0; }
  float wet = uDirt.y;
  vec2 uv = clamp(vUv - dn * 0.035 * wet, 0.0, 1.0); // a drop is a small lens: it shows what lies towards its far side
  float rad = uFx.x + edge * uFx.y + dm * wet * 2.5 * uFx.w; // blur radius in pixels
  vec2 ca = p * edge * uFx.z;
  vec3 c = tap(uv, ca);
  if (rad > 0.08) {
    float n = 1.0;
    for (int i = 0; i < 8; i++) { // a ring and a half ring inside it
      float a = float(i) * 0.7854 + 0.3;
      vec2 o = vec2(cos(a), sin(a)) * rad * uPx;
      c += tap(uv + o, ca); c += texture2D(tDiffuse, uv - o * 0.5).rgb; n += 2.0;
    }
    c /= n;
  }
  c = clamp(c, 0.0, 24.0);
  c /= 1.0 + uSquash * max(dot(c, LUM) - 1.0, 0.0); // hit: press the highlights down
  float sand = dirt.r * uDirt.x;
  if (sand > 0.004 || dm * wet > 0.004) {
    // light that falls on the lens from the scene around: four wide taps
    vec3 g = texture2D(tDiffuse, clamp(vUv + vec2(0.11, 0.07), 0.0, 1.0)).rgb + texture2D(tDiffuse, clamp(vUv + vec2(-0.09, 0.1), 0.0, 1.0)).rgb
           + texture2D(tDiffuse, clamp(vUv + vec2(0.08, -0.11), 0.0, 1.0)).rgb + texture2D(tDiffuse, clamp(vUv + vec2(-0.1, -0.08), 0.0, 1.0)).rgb;
    float glow = min(dot(clamp(g, 0.0, 24.0), LUM) * 0.25, 0.9) + uDirt.z; // capped: a blast near the lens must not burn the picture out
    c = c * (1.0 - 0.45 * sand) + sand * 0.5 * glow * vec3(0.36, 0.31, 0.24); // a grain shadows the picture and scatters warm light
    float rimLight = smoothstep(0.55, 0.95, dm) * max(-dn.y * 0.7 - dn.x * 0.4, 0.0); // the upper left rim of a drop catches the sky
    c += rimLight * wet * (glow + 0.06) * vec3(0.55);
    c *= 1.0 - 0.22 * wet * smoothstep(0.0, 0.3, dm) * (1.0 - dm); // and its body is a touch darker
  }
  gl_FragColor = vec4(clamp(c, 0.0, 24.0), 1.0);
}`;

register('lens', {
  skins: ['desert'],
  cost: 0, // ms per frame at 1600 x 900 while nothing happens (pass disabled); while it works see docs/packages/aaa-grafik/lens/ and the report
  init(ctx) {
    const T = ctx.THREE, dirt = makeDirt(T);
    const pass = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, tDirt: { value: dirt }, uFx: { value: new T.Vector4(0, 0, 0, 1) }, uDirt: { value: new T.Vector3(0, 0, 0) }, uSquash: { value: 0 }, uPx: { value: new T.Vector2(1 / 1600, 1 / 900) }, uAspect: { value: 16 / 9 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: FRAG,
    });
    const s = { pass, dirt, ctx, kick: 0, age: 9, force: 0, sand: 0, drops: 0, sandX: 0, dropsX: 0, shk0: 0, seen: new Map(), v: new T.Vector3(), scale: 1 };
    pass.setSize = (w, h) => { pass.uniforms.uPx.value.set(1 / w, 1 / h); pass.uniforms.uAspect.value = w / h; s.scale = h / 900; };
    pass.enabled = false;
    ctx.post.add('lens', pass);
    for (const f of ctx.flashLights || []) s.seen.set(f, f.t0); // flashes from before the mode went on are not news
    return s;
  },
  update(s, frame) {
    const { ctx, pass } = s, st = frame.st || {}, dt = Math.min(Math.max(frame.dt || 0.016, 0), 0.1), U = pass.uniforms;
    const shk = st.shk || 0, boom = st.boom || 0, rise = shk - s.shk0; s.shk0 = shk;
    let hit = rise > LENS.kickFrom ? Math.min(1, (rise - LENS.kickFrom) / (LENS.kickFull - LENS.kickFrom) + 0.25) : 0;
    for (const f of ctx.flashLights || []) { // a new flash strong enough to be an explosion: how close to the lens was it?
      if (s.seen.get(f) === f.t0) continue; s.seen.set(f, f.t0);
      if (f.i < LENS.flashMin) continue;
      const d = f.l.getWorldPosition(s.v).distanceTo(ctx.camera.position), reach = LENS.nearBase + f.i * LENS.nearPerInt, near = Math.max(0, 1 - d / reach);
      if (near <= 0) continue;
      const k = near * near * Math.min(1, f.i / 50);
      s.sandX = Math.min(0.6, s.sandX + k * 0.5); s.dropsX = Math.min(0.9, s.dropsX + k * LENS.dropHit); hit = Math.max(hit, near);
    }
    if (hit > s.kick) { s.kick = hit; s.age = 0; }
    s.age += dt; s.kick *= Math.exp(-dt * LENS.kickFade);
    const want = Math.min(1, shk / LENS.shakeFull + boom);
    s.force += (want - s.force) * (1 - Math.exp(-dt * (want > s.force ? 18 : 3.5))); // up at once, down softly
    s.sandX *= Math.exp(-dt * LENS.sandFade); s.dropsX *= Math.exp(-dt * LENS.dropFade);
    const fol = ctx.following && ctx.following() ? 1 : 0, ease = 1 - Math.exp(-dt * 2.5);
    s.sand += (Math.min(1, fol * LENS.followSand + s.sandX) - s.sand) * ease; s.drops += (Math.min(1, fol * LENS.followDrops + s.dropsX) - s.drops) * ease;
    const ring = s.kick * (0.55 + 0.45 * Math.cos(s.age * LENS.ring)); // the sharpness swings in and out while it dies away
    U.uFx.value.set(ring * LENS.softPx * s.scale, s.force * LENS.edgePx * s.scale, Math.min(1, s.force + s.kick * 0.7) * LENS.chroma, s.scale);
    U.uDirt.value.set(s.sand, s.drops, s.kick * 0.15); U.uSquash.value = LENS.squash * s.kick * 2;
    pass.enabled = s.kick > 0.01 || s.force > 0.01 || s.sand > 0.01 || s.drops > 0.01;
  },
  dispose(s, ctx) { ctx.post.remove(s.pass); s.dirt.dispose(); },
});
