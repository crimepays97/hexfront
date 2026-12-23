// hq-fx/heat.js - point 5 heat haze, the distortion pass only (docs/packages/aaa-grafik.md).
// The air over a hot thing wobbles: a column above every source bends the picture sideways in slow, rising waves.
//   heatAt(x, y, z, strength, radius)   one source for THIS frame, in world units of the scene (not field units); strength about 0.3 (embers)
//                                       to 1 (burning wreck) to 2 (explosion), radius in world units (default 0.14). Call it every frame;
//                                       window.__hqfx.heatAt is the same function (it does nothing while the effect is off).
// Until other effects (smoke, blast) feed it themselves, the effect finds its own sources in the picture state: burning wrecks (st.WR with
// fire), fires on the ground (st.fires), explosions in flight (st.S.fx with a size) and vehicles with less than 20 % health.
// The pass: for each of at most 8 sources the screen position, size and distance from the camera are worked out on the CPU; the shader
// moves every pixel inside the column of a source by a small wave and leaves everything nearer to the camera than the source alone (a house
// in front of a fire does not shimmer; the displaced look-up is checked against the depth again). Nothing is random; the waves depend on the
// time and on a fixed phase per source. With no source on screen the pass is off and costs nothing. All results are clamped.
import { register } from './index.js';
import { MAP } from '../map-theme.js';
import { UNITS } from '../sim.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

// Chosen by the AI (Ben has not confirmed them):
const MAX = 8;
const AMP = 0.0075; // largest shift of a pixel in the picture's height (about 3.8 px at 900 px) at strength 1
const COLUMN = 3.4; // height of the column in radii
const WAVE = [26, 2.4]; // waves per picture height inside the column, speed (rising)
const WRECK_R = 0.16, FIRE_R = 0.14, BLAST_R = 0.28, UNIT_R = 0.12;

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const pending = []; // sources of the next frame (from heatAt)
let active = false;
export function heatAt(x, y, z, strength = 1, radius = 0.14) { if (active && pending.length < 64 && strength > 0 && radius > 0) pending.push(x, y, z, strength, radius); }

register('heat', {
  init(ctx) {
    const T = ctx.THREE, depth = ctx.depth.acquire();
    const src = Array.from({ length: MAX }, () => new T.Vector4()), src2 = Array.from({ length: MAX }, () => new T.Vector4());
    const mat = new T.ShaderMaterial({
      uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, uSrc: { value: src }, uSrc2: { value: src2 }, uN: { value: 0 }, uT: { value: 0 }, uAspect: { value: 1.78 }, uFarD: { value: 100 } },
      vertexShader: VERT, depthTest: false, depthWrite: false,
      // uSrc: x, y = foot of the column in the picture (0..1), z = radius (picture height), w = strength. uSrc2: x = distance from the camera, y = phase
      fragmentShader: 'uniform sampler2D tDiffuse; uniform sampler2D tDepth; uniform vec4 uSrc[' + MAX + ']; uniform vec4 uSrc2[' + MAX + ']; uniform int uN; uniform float uT; uniform float uAspect; uniform float uFarD; varying vec2 vUv;\n' +
        'vec2 shift(vec2 uv, float zHere){ vec2 o = vec2(0.0);\n' +
        '  for (int i = 0; i < ' + MAX + '; i++) { if (i >= uN) break; vec4 a = uSrc[i], b = uSrc2[i];\n' +
        '    vec2 q = (uv - a.xy) * vec2(uAspect, 1.0); float r = max(a.z, 1e-4); q.y = q.y / r - ' + (COLUMN * 0.5).toFixed(2) + '; q.x /= r;\n' + // a column rising from the foot, narrowing towards the top
        '    float w = 1.0 - smoothstep(0.0, 1.0, length(vec2(q.x * (0.8 + 0.25 * (q.y + ' + (COLUMN * 0.5).toFixed(2) + ')), q.y / ' + (COLUMN * 0.5).toFixed(2) + ')));\n' +
        '    float behind = smoothstep(b.x - 0.2, b.x + 0.02, zHere);\n' + // only what is at the source or farther
        '    float ph = b.y + uT * ' + WAVE[1].toFixed(2) + '; float yy = uv.y * ' + WAVE[0].toFixed(1) + ' / max(r * 8.0, 0.3);\n' +
        '    vec2 wv = vec2(sin(yy - ph * 2.0 + sin(yy * 0.37 + ph)), cos(yy * 0.8 - ph * 1.6 + b.y)) * (0.6 + 0.4 * sin(ph * 0.7 + uv.x * 40.0));\n' +
        '    o += wv * w * behind * a.w * ' + AMP.toFixed(5) + ' * vec2(1.0 / uAspect, 1.0) * clamp(r * 14.0, 0.5, 2.0); }\n' +
        '  return o; }\n' +
        'void main(){ float z0 = texture2D(tDepth, vUv).r; vec2 o = shift(vUv, z0); vec2 uv2 = clamp(vUv + o, 0.001, 0.999);\n' +
        '  float z1 = texture2D(tDepth, uv2).r; if (z1 < z0 * 0.96 - 0.02) uv2 = vUv;\n' + // never pull in something that stands in front of the pixel
        '  vec4 c = texture2D(tDiffuse, uv2); gl_FragColor = vec4(clamp(c.rgb, 0.0, 24.0), c.a); }',
    });
    const quad = new FullScreenQuad(mat);
    const pass = new Pass(); pass.needsSwap = true; pass.enabled = false;
    pass.setSize = (w, h) => { mat.uniforms.uAspect.value = w / h; };
    pass.render = (renderer, writeBuffer, readBuffer) => {
      mat.uniforms.tDiffuse.value = readBuffer.texture; mat.uniforms.tDepth.value = depth.texture; mat.uniforms.uFarD.value = depth.far;
      renderer.setRenderTarget(pass.renderToScreen ? null : writeBuffer); quad.render(renderer);
    };
    pass.dispose = () => { mat.dispose(); quad.dispose(); };
    ctx.post.add('heat', pass);
    active = true; window.__hqfx.heatAt = heatAt;
    return { ctx, pass, depth, mat, src, src2, list: [], p: new T.Vector3(), q: new T.Vector3(), dir: new T.Vector3(), up: new T.Vector3() };
  },
  update(s, frame) {
    const { ctx, mat, list } = s, st = frame.st || {}, S = st.S || {}, cam = ctx.camera;
    const f2 = (x, y, z) => ctx.f2w(x, y, z).applyMatrix4(ctx.ZG.matrixWorld);
    // sources of the picture state (field coordinates), then the ones other effects reported by heatAt (world units)
    const add = (p, str, rad) => list.push({ x: p.x, y: p.y, z: p.z, str, rad });
    const bat = S.ph === 'bat';
    if (bat) {
      for (const w of st.WR || []) if (w.fire) add(f2(w.x, w.y, 14), 1, WRECK_R);
      for (const f of st.fires || []) { if (st.ctick !== undefined && f.until !== undefined && f.until < st.ctick) continue; add(f2(f.x, f.y, 6), 0.8, Math.max(FIRE_R, (f.r || 40) * 0.01 * 1.6)); }
      for (const f of S.fx || []) if ((f.sp || f.spl) && f.l > 0) { const a = Math.max(0, f.l / (f.m || f.l)); add(f2(f.x, f.y, 20), 2 * a, Math.min(0.5, BLAST_R * ((f.sp || f.spl || 100) / 150))); }
      for (const [u] of ctx.units()) if (u.mh > 300 && u.hp > 0 && u.hp < u.mh * 0.2 && !(UNITS[u.t] && UNITS[u.t].inf)) add(f2(u.x, u.y, 18), 0.7, UNIT_R);
    }
    for (let i = 0; i < pending.length; i += 5) list.push({ x: pending[i], y: pending[i + 1], z: pending[i + 2], str: pending[i + 3], rad: pending[i + 4] });
    pending.length = 0;
    // to the screen: foot of the column, radius in picture heights, distance from the camera
    cam.getWorldDirection(s.dir); const tanH = Math.tan((cam.fov * Math.PI) / 360), scored = [];
    for (const h of list) {
      s.p.set(h.x, h.y, h.z); const dist = s.q.copy(s.p).sub(cam.position).dot(s.dir);
      if (dist < 0.05) continue;
      s.q.copy(s.p).project(cam); if (Math.abs(s.q.x) > 1.5 || s.q.y < -1.3 || s.q.y > 2.2) continue; // the column rises, so a source below the picture can still reach into it
      const r = h.rad / (dist * tanH * 2); if (r < 0.002) continue;
      scored.push({ x: s.q.x * 0.5 + 0.5, y: s.q.y * 0.5 + 0.5, r, str: h.str, dist, ph: (h.x * 7.31 + h.z * 3.17) % 6.2832, score: h.str * r });
    }
    list.length = 0;
    scored.sort((a, b) => b.score - a.score);
    const n = Math.min(MAX, scored.length);
    for (let i = 0; i < n; i++) { const c = scored[i]; s.src[i].set(c.x, c.y, c.r, Math.min(2.5, c.str)); s.src2[i].set(c.dist, c.ph, 0, 0); }
    mat.uniforms.uN.value = n; mat.uniforms.uT.value = (frame.now || 0) / 1000;
    s.pass.enabled = n > 0 && ctx.skin() === 'desert' && MAP.id === 'desert'; // no heat shimmer over the meadows
  },
  dispose(s, ctx) { active = false; pending.length = 0; if (window.__hqfx) delete window.__hqfx.heatAt; ctx.post.remove(s.pass); s.depth.release(); },
  cost: 0.15, // ms with one source on screen, 0 without (node test/hq-post2.mjs cost heat), under load
  skins: ['desert'],
});
