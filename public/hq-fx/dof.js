// hq-fx/dof.js - point 8 depth of field (docs/packages/aaa-grafik.md).
// A thin-lens blur from the depth of the scene: the circle of confusion of a pixel is SCALE * (1 / focus - 1 / distance), so it grows by itself
// as the camera comes closer (a model photographed from near has a shallow depth of field, from far it has none). Far out the picture is
// untouched and the tilt-shift of render3d.js gives the table-model look as before; while zooming in the tilt-shift is faded out and this
// pass takes over, both as smooth functions of the zoom. In the follow view the focus lies on the target of the unit or, without one, on
// what the middle of the picture shows, a little above the horizon line so that the ground in front of the lens does not pull the focus down, sky and far things count as 40 (an autofocus that settles softly).
// How it is drawn (after Jimenez 2014 / the usual half-resolution gather): 1) half resolution: colour and signed circle of confusion, the
// four pixels weighted so that sharp foreground does not leak into the blurred background; 2) a gather over a disc of 101 fixed taps that
// behaves like a scatter: a tap only counts where its own circle reaches the pixel, near and far field are summed apart, the near field
// with an area-true coverage; 3) a small tent filter; 4) full resolution: blend by the far circle of the pixel and the near coverage.
// No noise, no jitter: every tap position is fixed. All results are clamped (half float buffer).
import { register } from './index.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

// Chosen by the AI (Ben has not confirmed them):
const SCALE = 34; // circle radius in pixels at 900 px height per (1 / world unit) of focus difference, at the field of view of the orbit camera
const ZOOM_IN = [1.5, 5]; // orbit camera: below zoom 1.5 the pass is off, from zoom 5 on it has its full strength
const TILT_OUT = [2.5, 8]; // the tilt-shift of render3d.js fades out between these zooms
const MAX_FAR = 14, MAX_NEAR = 14, MAX_NEAR_FOLLOW = 3; // largest circle radius in pixels at 900 px height (the own weapon in the follow view stays readable)
const FOLLOW_GAIN = 0.7; // the follow view has a wide lens (72 degrees), which alone would blur very little
const FOCUS_RANGE = [0.35, 40]; // the autofocus of the follow view stays between these distances (world units)
const AUTO_MIN = 1.4, AUTO_MAX = 14; // follow view: nearest distance the autofocus looks at and farthest (sky and far streets count as this); world units, the own gun is nearer
const RINGS = 5;

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const COC = 'uniform sampler2D tDepth; uniform sampler2D tFocus; uniform float uScale; uniform float uNear; uniform float uFar;\n' +
  'float focusNow(){ return max(texture2D(tFocus, vec2(0.5)).r, 0.01); }\n' +
  'float cocOf(vec2 uv, float f){ float d = max(texture2D(tDepth, uv).r, 0.01); return clamp(uScale * (1.0 / f - 1.0 / d), -uNear, uFar); }\n';

function kernel() { // the centre and RINGS rings of 8, 14, 20 ... taps on the unit disc, every second ring turned by half a step
  const p = [[0, 0]];
  for (let r = 1; r <= RINGS; r++) { const n = 6 * r + 2; for (let i = 0; i < n; i++) { const a = ((i + (r % 2) * 0.5) / n) * Math.PI * 2; p.push([(Math.cos(a) * r) / RINGS, (Math.sin(a) * r) / RINGS]); } }
  return p;
}

register('dof', {
  init(ctx) {
    const T = ctx.THREE, depth = ctx.depth.acquire();
    const rt = (w, h, type, format) => new T.WebGLRenderTarget(w, h, { type, format: format ?? T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false });
    const A = rt(1, 1, T.HalfFloatType), B = rt(1, 1, T.HalfFloatType);
    const F = [0, 1].map(() => { const t = rt(1, 1, T.FloatType, T.RedFormat); t.texture.minFilter = t.texture.magFilter = T.NearestFilter; return t; });
    const shared = { tDepth: { value: null }, tFocus: { value: null }, uScale: { value: 0 }, uNear: { value: 1 }, uFar: { value: 1 }, uPx: { value: new T.Vector2(1, 1) } };
    const mat = (uniforms, fragmentShader) => new T.ShaderMaterial({ uniforms: { ...shared, ...uniforms }, vertexShader: VERT, fragmentShader, depthTest: false, depthWrite: false });
    // the focus distance, kept in one pixel: the wanted value comes from the camera (uCpu) or from the depth around the middle of the picture, and is followed softly
    const mFocus = mat({ tPrev: { value: null }, uCpu: { value: 5 }, uUseCpu: { value: 1 }, uK: { value: 1 }, uRange: { value: new T.Vector2(FOCUS_RANGE[0], FOCUS_RANGE[1]) } },
      'uniform sampler2D tDepth; uniform sampler2D tPrev; uniform float uCpu; uniform float uUseCpu; uniform float uK; uniform vec2 uRange;\n' +
      'void main(){ float s = 0.0, w = 0.0; for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) { float k = 1.0 / (1.0 + float(i * i + j * j)); s += k / clamp(texture2D(tDepth, vec2(0.5, 0.56) + vec2(float(i) * 0.018, float(j) * 0.028)).r, uRange.x, uRange.y); w += k; }\n' +
      '  float want = mix(clamp(w / max(s, 1e-6), uRange.x, uRange.y), uCpu, uUseCpu); float prev = texture2D(tPrev, vec2(0.5)).r;\n' +
      '  float o = prev > 0.0 ? 1.0 / mix(1.0 / prev, 1.0 / want, uK) : want; gl_FragColor = vec4(clamp(o, 0.01, 2000.0), 0.0, 0.0, 1.0); }');
    // 1) half resolution: colour and circle. Of the four pixels the one that decides is the farthest from the focus (the near field wins a tie);
    //    the others count by how close their circle is to it, and bright single pixels count less (no fireflies in the discs)
    const mPre = mat({ tDiffuse: { value: null } }, COC + 'uniform sampler2D tDiffuse; uniform vec2 uPx; varying vec2 vUv;\n' +
      'void main(){ float f = focusNow(); vec2 o = uPx * 0.5;\n' +
      '  vec2 u0 = vUv + vec2(-o.x, -o.y), u1 = vUv + vec2(o.x, -o.y), u2 = vUv + vec2(-o.x, o.y), u3 = vUv + vec2(o.x, o.y);\n' +
      '  vec3 c0 = texture2D(tDiffuse, u0).rgb, c1 = texture2D(tDiffuse, u1).rgb, c2 = texture2D(tDiffuse, u2).rgb, c3 = texture2D(tDiffuse, u3).rgb;\n' +
      '  float k0 = cocOf(u0, f), k1 = cocOf(u1, f), k2 = cocOf(u2, f), k3 = cocOf(u3, f);\n' +
      '  float lo = min(min(k0, k1), min(k2, k3)), hi = max(max(k0, k1), max(k2, k3)), k = -lo > hi ? lo : hi, n = 0.5 * abs(k) + 1.0;\n' +
      '  float w0 = clamp(1.0 - abs(k0 - k) / n, 0.0, 1.0) / (1.0 + max(c0.r, max(c0.g, c0.b))), w1 = clamp(1.0 - abs(k1 - k) / n, 0.0, 1.0) / (1.0 + max(c1.r, max(c1.g, c1.b)));\n' +
      '  float w2 = clamp(1.0 - abs(k2 - k) / n, 0.0, 1.0) / (1.0 + max(c2.r, max(c2.g, c2.b))), w3 = clamp(1.0 - abs(k3 - k) / n, 0.0, 1.0) / (1.0 + max(c3.r, max(c3.g, c3.b)));\n' +
      '  vec3 c = (c0 * w0 + c1 * w1 + c2 * w2 + c3 * w3) / max(w0 + w1 + w2 + w3, 1e-4);\n' +
      '  gl_FragColor = vec4(clamp(c, 0.0, 24.0), k); }');
    // 2) the gather. uR: radius of the disc in full-resolution pixels (the largest circle this frame can have)
    const K = kernel();
    const mBokeh = mat({ tPre: { value: null }, uR: { value: 8 } }, 'uniform sampler2D tPre; uniform vec2 uPx; uniform float uR; varying vec2 vUv;\n' +
      'vec4 c0; vec4 bg; vec4 fg; float m;\n' +
      'void tap(vec2 k){ vec2 d = k * uR; float dist = length(d); vec4 s = texture2D(tPre, vUv + d * uPx);\n' +
      '  float area = 1.0 / max(s.a * s.a, m * m);\n' + // a circle spreads its light over its area: small circles count more where they reach
      '  float bw = clamp((max(min(c0.a, s.a), 0.0) - dist + m) / m, 0.0, 1.0) * area;\n' + // far field: never blurrier than the pixel itself, so nothing sharp bleeds in
      '  float fw = clamp((-s.a - dist + m) / m, 0.0, 1.0) * smoothstep(0.5, 2.0, -s.a) * area;\n' + // near field: the tap spills over its neighbours
      '  bg += vec4(s.rgb, 1.0) * bw; fg += vec4(s.rgb, 1.0) * fw; }\n' +
      'void main(){ c0 = texture2D(tPre, vUv); m = max(2.0, uR / ' + RINGS + '.0); bg = vec4(c0.rgb, 1.0) * 1e-5; fg = vec4(0.0);\n' +
      K.map((p) => '  tap(vec2(' + p[0].toFixed(5) + ', ' + p[1].toFixed(5) + '));').join('\n') + '\n' +
      '  vec3 b = bg.rgb / bg.a; float a = clamp(fg.a * uR * uR / ' + K.length + '.0, 0.0, 1.0); vec3 n = fg.a > 0.0 ? fg.rgb / fg.a : b;\n' +
      '  gl_FragColor = vec4(clamp(mix(b, n, a), 0.0, 24.0), a); }');
    // 3) tent filter over the half-resolution result (takes the last trace of the tap pattern out)
    const mTent = mat({ tDof: { value: null } }, 'uniform sampler2D tDof; uniform vec2 uPx; varying vec2 vUv;\n' +
      'void main(){ vec2 o = uPx; vec4 c = texture2D(tDof, vUv) * 4.0;\n' +
      '  c += (texture2D(tDof, vUv + vec2(-2.0 * o.x, 0.0)) + texture2D(tDof, vUv + vec2(2.0 * o.x, 0.0)) + texture2D(tDof, vUv + vec2(0.0, -2.0 * o.y)) + texture2D(tDof, vUv + vec2(0.0, 2.0 * o.y))) * 2.0;\n' +
      '  c += texture2D(tDof, vUv + 2.0 * o * vec2(-1.0, -1.0)) + texture2D(tDof, vUv + 2.0 * o * vec2(1.0, -1.0)) + texture2D(tDof, vUv + 2.0 * o * vec2(-1.0, 1.0)) + texture2D(tDof, vUv + 2.0 * o * vec2(1.0, 1.0));\n' +
      '  gl_FragColor = c / 16.0; }');
    // 4) full resolution. The far circle is the smallest of the pixel and its four neighbours: the anti-aliased edge pixel of a sharp thing stays sharp
    const mJoin = mat({ tDiffuse: { value: null }, tDof: { value: null } }, COC + 'uniform sampler2D tDiffuse; uniform sampler2D tDof; uniform vec2 uPx; varying vec2 vUv;\n' +
      'void main(){ vec4 c = texture2D(tDiffuse, vUv); float f = focusNow(); float k = cocOf(vUv, f);\n' +
      '  k = min(min(k, cocOf(vUv + vec2(uPx.x, 0.0), f)), min(cocOf(vUv - vec2(uPx.x, 0.0), f), min(cocOf(vUv + vec2(0.0, uPx.y), f), cocOf(vUv - vec2(0.0, uPx.y), f))));\n' +
      '  vec4 d = texture2D(tDof, vUv); float far = smoothstep(0.75, 2.5, k), a = clamp(far + d.a - far * d.a, 0.0, 1.0);\n' +
      '  gl_FragColor = vec4(clamp(mix(c.rgb, d.rgb, a), 0.0, 24.0), c.a); }');
    const quad = new FullScreenQuad(mPre);
    const pass = new Pass(); pass.needsSwap = true; pass.enabled = false;
    let W = 0, H = 0, flip = 0;
    pass.setSize = (w, h) => { W = w; H = h; const hw = Math.max(1, Math.ceil(w / 2)), hh = Math.max(1, Math.ceil(h / 2)); A.setSize(hw, hh); B.setSize(hw, hh); shared.uPx.value.set(1 / w, 1 / h); };
    pass.render = (renderer, writeBuffer, readBuffer) => {
      if (readBuffer.width !== W || readBuffer.height !== H) pass.setSize(readBuffer.width, readBuffer.height);
      const draw = (m, target) => { quad.material = m; renderer.setRenderTarget(target); quad.render(renderer); };
      shared.tDepth.value = depth.texture;
      mFocus.uniforms.tPrev.value = F[flip].texture; flip = 1 - flip; draw(mFocus, F[flip]); shared.tFocus.value = F[flip].texture;
      mPre.uniforms.tDiffuse.value = readBuffer.texture; draw(mPre, A);
      mBokeh.uniforms.tPre.value = A.texture; draw(mBokeh, B);
      mTent.uniforms.tDof.value = B.texture; draw(mTent, A);
      mJoin.uniforms.tDiffuse.value = readBuffer.texture; mJoin.uniforms.tDof.value = A.texture; draw(mJoin, pass.renderToScreen ? null : writeBuffer);
    };
    pass.dispose = () => { for (const t of [A, B, ...F]) t.dispose(); for (const m of [mFocus, mPre, mBokeh, mTent, mJoin]) m.dispose(); quad.dispose(); };
    ctx.post.add('dof', pass);
    return { ctx, pass, depth, shared, mFocus, mBokeh, tiltBase: null, tiltSet: null, wasFollow: null, dir: new T.Vector3(), p: new T.Vector3(), height: () => H };
  },
  update(s, frame) {
    const { ctx, shared, mFocus } = s, cam = ctx.camera, FL = ctx.following(), follow = !!FL;
    const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const zoom = ctx.cam.zs, strength = follow ? FOLLOW_GAIN : sm(ZOOM_IN[0], ZOOM_IN[1], zoom);
    // the tilt-shift of render3d.js gives way while zooming in. Its strength is written by render3d.js on resize and in the follow view:
    // a value that is not the one written here last is a new base value
    const u = ctx.anchors.tilt.uniforms.uAmt;
    if (u.value !== s.tiltSet) s.tiltBase = u.value;
    s.tiltSet = u.value = s.tiltBase * (1 - sm(TILT_OUT[0], TILT_OUT[1], zoom));
    s.pass.enabled = strength > 0.001;
    if (!s.pass.enabled) { s.wasFollow = null; return; }
    const h = (s.height() || 900) / 900, lens = Math.tan((14 * Math.PI) / 180) / Math.tan((cam.fov * Math.PI) / 360); // a wider lens blurs less
    shared.uScale.value = SCALE * h * lens * strength;
    shared.uFar.value = MAX_FAR * h; shared.uNear.value = (follow ? MAX_NEAR_FOLLOW : MAX_NEAR) * h;
    cam.getWorldDirection(s.dir);
    let cpu = 0, use = 0;
    if (follow) { // the target of the unit, if it has one in front of the lens
      const tg = FL.u && FL.u.tg && !FL.u.tg.dead ? FL.u.tg : null;
      if (tg) { s.p.copy(ctx.f2w(tg.x, tg.y, 12)).applyMatrix4(ctx.ZG.matrixWorld).sub(cam.position); const d = s.p.dot(s.dir); if (d > FOCUS_RANGE[0]) { cpu = Math.min(FOCUS_RANGE[1], d); use = 1; } }
    } else if (s.dir.y < -0.02) { cpu = Math.max(0.05, -cam.position.y / s.dir.y); use = 1; } // orbit: the point of the field plane the camera looks at
    mFocus.uniforms.uRange.value.set(follow ? AUTO_MIN : FOCUS_RANGE[0], follow ? AUTO_MAX : FOCUS_RANGE[1]); // without a target the autofocus ignores what is closer than this: the own weapon and body in the lens
    mFocus.uniforms.uCpu.value = cpu || 5; mFocus.uniforms.uUseCpu.value = use;
    mFocus.uniforms.uK.value = !follow || s.wasFollow !== follow ? 1 : 1 - Math.exp(-Math.min(0.1, frame.dt || 0.016) * 5); // the orbit zoom is smooth already; in the follow view the focus settles
    s.wasFollow = follow;
    // the disc only needs to be as large as the largest circle this frame can have
    const f = use ? cpu : FOCUS_RANGE[0];
    s.mBokeh.uniforms.uR.value = Math.max(2, Math.min(Math.max(shared.uFar.value, shared.uNear.value), Math.max(Math.min(shared.uFar.value, shared.uScale.value / f), shared.uNear.value)));
  },
  dispose(s, ctx) {
    const u = ctx.anchors.tilt.uniforms.uAmt; if (s.tiltBase !== null && u.value === s.tiltSet) u.value = s.tiltBase;
    ctx.post.remove(s.pass); s.depth.release();
  },
  cost: 0.65, // ms, median of two runs, 7 agents on the GPU at once (node test/hq-post2.mjs cost dof)
  skins: ['desert'],
});
