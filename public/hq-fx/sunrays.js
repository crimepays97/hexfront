// hq-fx/sunrays.js - point 4 light shafts and lens flare (docs/packages/aaa-grafik.md).
// Screen-space god rays from the direction of the sun (the DirectionalLight of render3d.js, read as sun.position - sun.target.position):
// 1) half resolution: every pixel gathers the sky along the line to the sun (36 taps, decaying), "sky" = depth at the far plane (shared depth
//    texture, ctx.depth), so the light only streams through what the sky shows between houses, palms and units; the gather is weighted by how
//    close the tap lies to the sun; 2) full resolution: the gathered light is added in the colour of the sun (less on sky pixels, which are
//    bright already) and, when the sun is in view, a lens flare (glare, halo ring, ghosts on the line through the middle of the picture) that
//    fades out when something covers the sun (nine depth taps at its position).
// Strength follows where the camera looks: the whole pass is off (no cost at all) while the sun is more than about 80 degrees off the view
// direction; rays fade in from there, the flare only from about 40 degrees, both are smooth functions of the angle.
// Nothing is random: the start of every ray is shifted by a fixed hash of the pixel. All results are clamped (half float buffer).
import { register } from './index.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

// Chosen by the AI (Ben has not confirmed them):
const TAPS = 48, DENSITY = 0.95, DECAY = 0.965; // length of the ray (share of the way to the sun), fall-off per tap
const RAY_GAIN = 0.55, RAY_ON_SKY = 0.25; // brightness of the shafts, how much of it shows on sky pixels
const FACE = [0.17, 0.75]; // cosine of the angle between view direction and sun: rays fade in between these values
const FLARE_FACE = [0.72, 0.93], FLARE_GAIN = 0.75;

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const HASH = 'float hash(vec2 p){ return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453); }\n';

register('sunrays', {
  init(ctx) {
    const T = ctx.THREE, depth = ctx.depth.acquire();
    const half = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false });
    const shared = { tDepth: { value: null }, uSun: { value: new T.Vector2(0.5, 1.5) }, uFarD: { value: 100 }, uPx: { value: new T.Vector2(1, 1) }, uAspect: { value: 1.78 } };
    const mat = (uniforms, fragmentShader) => new T.ShaderMaterial({ uniforms: { ...shared, ...uniforms }, vertexShader: VERT, fragmentShader, depthTest: false, depthWrite: false });
    // 1) the gather, half resolution. Mask of a tap: sky, brighter near the sun
    const mGather = mat({}, HASH + 'uniform sampler2D tDepth; uniform vec2 uSun; uniform float uFarD; uniform float uAspect; varying vec2 vUv;\n' +
      'void main(){ vec2 d = (uSun - vUv) * ' + (DENSITY / TAPS).toFixed(6) + '; vec2 p = vUv + d * hash(gl_FragCoord.xy * 0.5); float w = 1.0, acc = 0.0;\n' +
      '  for (int i = 0; i < ' + TAPS + '; i++) { p += d; float z = texture2D(tDepth, clamp(p, 0.001, 0.999)).r; float sky = z >= uFarD * 0.985 ? 1.0 : 0.0;\n' +
      '    vec2 q = (p - uSun) * vec2(uAspect, 1.0); float glow = 0.35 + 0.65 * exp(-dot(q, q) * 1.6); acc += sky * glow * w; w *= ' + DECAY.toFixed(4) + '; }\n' +
      '  gl_FragColor = vec4(clamp(vec3(acc / ' + (TAPS * 0.5).toFixed(1) + '), 0.0, 4.0), 1.0); }');
    // 2) composite (flare: glare around the sun, a ring, and four ghosts on the line through the middle of the picture)
    const mJoin = mat({ tDiffuse: { value: null }, tRays: { value: null }, uColor: { value: new T.Color(1, 0.9, 0.7) }, uRay: { value: 0 }, uFlare: { value: 0 } },
      'uniform sampler2D tDiffuse; uniform sampler2D tRays; uniform sampler2D tDepth; uniform vec3 uColor; uniform float uRay; uniform float uFlare; uniform vec2 uSun; uniform vec2 uPx; uniform float uAspect; uniform float uFarD; varying vec2 vUv;\n' +
      'float blob(vec2 uv, vec2 c, float r){ vec2 q = (uv - c) * vec2(uAspect, 1.0); return clamp(1.0 - length(q) / r, 0.0, 1.0); }\n' +
      'void main(){ vec4 c = texture2D(tDiffuse, vUv); float z = texture2D(tDepth, vUv).r; float sky = z >= uFarD * 0.985 ? 1.0 : 0.0;\n' +
      '  vec3 rr = vec3(0.0); for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) rr += texture2D(tRays, vUv + vec2(float(i), float(j)) * uPx * 3.0).rgb * (3.0 - 0.5 * float(abs(i) + abs(j)));\n' +
      '  vec3 add = rr / 45.0 * uColor * uRay * mix(1.0, ' + RAY_ON_SKY.toFixed(2) + ', sky) * mix(0.3, 1.0, smoothstep(0.8, 9.0, z));\n' +
      '  if (uFlare > 0.001) {\n' +
      '    float vis = 0.0; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 s = uSun + vec2(float(i), float(j)) * 0.012; vis += (s.x < 0.0 || s.x > 1.0 || s.y < 0.0 || s.y > 1.0) ? 1.0 : (texture2D(tDepth, s).r >= uFarD * 0.985 ? 1.0 : 0.0); } vis /= 9.0;\n' +
      '    float edge = 1.0 - smoothstep(1.0, 1.7, max(abs(uSun.x - 0.5) * 2.0, abs(uSun.y - 0.5) * 2.0));\n' + // the flare dies as the sun leaves the picture
      '    float k = uFlare * vis * edge; vec2 ax = vec2(0.5) - uSun; vec3 f = vec3(0.0);\n' +
      '    vec2 q = (vUv - uSun) * vec2(uAspect, 1.0); float r = length(q);\n' +
      '    f += uColor * (pow(blob(vUv, uSun, 0.22), 3.0) * 0.55 + pow(blob(vUv, uSun, 0.05), 2.0) * 1.2);\n' + // glare and the hot core
      '    float ang = atan(q.y, q.x); f += uColor * pow(blob(vUv, uSun, 0.35), 4.0) * 0.12 * (0.6 + 0.4 * cos(ang * 6.0));\n' + // faint star
      '    float ring = abs(length((vUv - (uSun + ax * 1.0)) * vec2(uAspect, 1.0)) - 0.17); f += vec3(0.55, 0.75, 1.0) * smoothstep(0.012, 0.0, ring) * 0.10;\n' + // halo ring around the mirrored point
      '    f += vec3(1.0, 0.55, 0.3) * pow(blob(vUv, uSun + ax * 0.45, 0.07), 2.0) * 0.26;\n' +
      '    f += vec3(0.4, 1.0, 0.6) * pow(blob(vUv, uSun + ax * 0.85, 0.05), 2.0) * 0.22;\n' +
      '    f += vec3(0.5, 0.6, 1.0) * pow(blob(vUv, uSun + ax * 1.35, 0.10), 2.0) * 0.20;\n' +
      '    f += vec3(1.0, 0.8, 0.5) * pow(blob(vUv, uSun + ax * 1.9, 0.14), 2.0) * 0.14;\n' +
      '    add += f * k; }\n' +
      '  gl_FragColor = vec4(clamp(c.rgb + max(add, 0.0), 0.0, 24.0), c.a); }');
    const quad = new FullScreenQuad(mGather);
    const pass = new Pass(); pass.needsSwap = true; pass.enabled = false;
    let W = 0, H = 0;
    pass.setSize = (w, h) => { W = w; H = h; half.setSize(Math.max(1, Math.ceil(w / 2)), Math.max(1, Math.ceil(h / 2))); shared.uPx.value.set(1 / w, 1 / h); shared.uAspect.value = w / h; };
    pass.render = (renderer, writeBuffer, readBuffer) => {
      if (readBuffer.width !== W || readBuffer.height !== H) pass.setSize(readBuffer.width, readBuffer.height);
      shared.tDepth.value = depth.texture; shared.uFarD.value = depth.far;
      quad.material = mGather; renderer.setRenderTarget(half); quad.render(renderer);
      mJoin.uniforms.tDiffuse.value = readBuffer.texture; mJoin.uniforms.tRays.value = half.texture;
      quad.material = mJoin; renderer.setRenderTarget(pass.renderToScreen ? null : writeBuffer); quad.render(renderer);
    };
    pass.dispose = () => { half.dispose(); mGather.dispose(); mJoin.dispose(); quad.dispose(); };
    ctx.post.add('rays', pass);
    return { ctx, pass, depth, shared, mJoin, dir: new T.Vector3(), sd: new T.Vector3(), v: new T.Vector3() };
  },
  update(s, frame) {
    const { ctx, shared, mJoin } = s, cam = ctx.camera, sun = ctx.sun, sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    s.sd.copy(sun.position).sub(sun.target.position).normalize(); // towards the sun
    if (window.__hqfx && window.__hqfx.sunDir) s.sd.set(...window.__hqfx.sunDir).normalize(); // test hook: a lower sun for pictures of the flare (test/hq-post2.mjs)
    cam.getWorldDirection(s.dir);
    const facing = s.dir.dot(s.sd), rays = sm(FACE[0], FACE[1], facing) * Math.min(1.3, sun.intensity / 3);
    s.pass.enabled = rays > 0.004 && ctx.skin() === 'desert';
    if (!s.pass.enabled) return;
    // where the sun stands in the picture (a point at infinity: camera position + direction)
    s.v.copy(cam.position).addScaledVector(s.sd, cam.far * 0.5).project(cam);
    shared.uSun.value.set(s.v.x * 0.5 + 0.5, s.v.y * 0.5 + 0.5);
    mJoin.uniforms.uRay.value = RAY_GAIN * rays;
    mJoin.uniforms.uFlare.value = FLARE_GAIN * sm(FLARE_FACE[0], FLARE_FACE[1], facing);
    mJoin.uniforms.uColor.value.copy(sun.color);
  },
  dispose(s, ctx) { ctx.post.remove(s.pass); s.depth.release(); },
  cost: 0.25, // ms in a view facing the sun, 0 while it looks away (node test/hq-post2.mjs cost sunrays), under load
  skins: ['desert'],
});
