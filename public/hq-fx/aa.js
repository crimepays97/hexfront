// hq-fx/aa.js - point 10: edge smoothing and a restrained sharpening (docs/packages/aaa-grafik.md).
// Two passes at the slot 'final', behind the output pass. Why there and not at 'aa' in front of it: both need the picture as the screen
// shows it (0..1, sRGB). SMAA finds edges by the difference in brightness; in linear light above 1 a sunlit roof against the sky is a
// huge step and a dark alley none at all, the thresholds would fit neither. And the 4-fold multisampling of the composer target is
// resolved in linear light BEFORE the bright values are cut to 1: an edge between a light above 1 and a dark wall comes out of that as a
// hard stair (four samples of 3.0, 3.0, 3.0, 0.1 average to more than 1 = white). SMAA on the finished picture catches exactly those
// stairs, plus everything multisampling never sees: edges inside textures, cut-out (alpha tested) leaves and fences, bloom rims.
//   1. SMAAPass (three/addons): edges -> blend weights -> blend. It only touches pixels on a detected stair; flat areas and fine
//      texture detail pass through unchanged, so it does not soften the picture.
//   2. Sharpening after the pattern of contrast adaptive sharpening (CAS): the amount is taken back where the neighbourhood already has
//      high contrast, and the result can never leave the range of the neighbours - no halo, no ringing at hard edges.
import { register } from './index.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';

/** Values chosen by the AI against the magnified crops in docs/packages/aaa-grafik/aa/ (Ben has not confirmed them). */
export const AA = {
  threshold: 0.06, //  SMAA: smallest step in brightness (display values) that counts as an edge; the three.js default is 0.1
  searchSteps: 16, //  SMAA: how far along an edge the pattern search goes (three.js default 8): long, flat stairs of roof lines
  sharpen: 0.45, //    0 = mild .. 1 = strongest the method allows
};

const SHARP = /* glsl */`
uniform sampler2D tDiffuse; uniform vec2 uPx; uniform float uAmt; varying vec2 vUv;
void main() {
  vec4 src = texture2D(tDiffuse, vUv);
  vec3 c = src.rgb;
  vec3 a = texture2D(tDiffuse, vUv + vec2(0.0, -uPx.y)).rgb, b = texture2D(tDiffuse, vUv + vec2(-uPx.x, 0.0)).rgb;
  vec3 d = texture2D(tDiffuse, vUv + vec2(uPx.x, 0.0)).rgb, e = texture2D(tDiffuse, vUv + vec2(0.0, uPx.y)).rgb;
  vec3 mn = min(c, min(min(a, b), min(d, e))), mx = max(c, max(max(a, b), max(d, e)));
  // how much room there is to the nearer end of the range, relative to the brightest neighbour: little room = little sharpening
  vec3 amp = sqrt(clamp(min(mn, 1.0 - mx) / max(mx, 1e-4), 0.0, 1.0));
  vec3 w = amp * (-1.0 / mix(8.0, 5.0, uAmt));
  vec3 o = (c + (a + b + d + e) * w) / (1.0 + 4.0 * w);
  gl_FragColor = vec4(clamp(o, mn, mx), src.a); // never brighter or darker than the neighbourhood: no halo
}`;

register('aa', {
  skins: ['desert'],
  cost: 0.5, // ms per frame at 1600 x 900, measured: BASE_URL=http://127.0.0.1:8902 node test/hq-fx.mjs cost grade,aa,lens
  init(ctx) {
    const T = ctx.THREE, size = ctx.renderer.getDrawingBufferSize(new T.Vector2());
    const smaa = new SMAAPass(size.x, size.y);
    smaa.materialEdges.defines.SMAA_THRESHOLD = AA.threshold.toFixed(3);
    smaa.materialWeights.defines.SMAA_MAX_SEARCH_STEPS = String(AA.searchSteps);
    const sharp = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, uPx: { value: new T.Vector2(1 / size.x, 1 / size.y) }, uAmt: { value: AA.sharpen } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: SHARP,
    });
    sharp.setSize = (w, h) => { sharp.uniforms.uPx.value.set(1 / w, 1 / h); };
    ctx.post.add('final', smaa); ctx.post.add('final', sharp);
    return { smaa, sharp };
  },
  dispose(s, ctx) { ctx.post.remove(s.sharp); ctx.post.remove(s.smaa); },
});
