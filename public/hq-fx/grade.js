// hq-fx/grade.js - point 3: filmic colour grading, vignette, film grain (docs/packages/aaa-grafik.md).
// One pass at the slot 'grade': after bloom, tilt-shift and lens, right before the output pass. It works on linear light that may exceed 1
// (half float buffer); the renderer has no tone mapping, so without this pass everything above 1 is simply cut off. The pass
//   1. tints the shadows cool and the lights warm (split toning, the brightness of a pixel stays what it was),
//   2. lifts the contrast softly around middle grey (a power curve on the brightness, colours keep their ratios),
//   3. rolls the highlights off under 1 instead of cutting them (shoulder: nothing burns out, bright sand keeps its texture),
//   4. darkens the corners a little (vignette) and
//   5. lays fine film grain over the picture. The grain is noise per screen pixel and frame: pure optics of one screen, nothing two
//      players have to see alike, so a hash of pixel and time is right here. It also dithers the sky (no banding in 8 bit).
// The HTML surface lies above the canvas and is not touched.
import { register } from './index.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

/** The look per skin. All values chosen by the AI against the pictures in docs/packages/aaa-grafik/grade/ (Ben has not confirmed them). */
export const LOOKS = {
  desert: {
    exposure: 1.0,//         overall brightness before the curve (the curve below keeps the middle where it was, the toning does not change brightness)
    contrast: 1.15, //       > 1: steeper around the pivot (1 = unchanged); was 1.12, which could not be told from "off" (acceptance 18.12.2026)
    pivot: 0.2,//            the linear brightness that stays where it is (a little above middle grey: the desert is a bright scene)
    shadows: [0.74, 0.97, 1.34], //   tint of the dark end: clearly cool, teal-blue
    lights: [1.09, 1.0, 0.89], //     tint of the bright end: warm, sun on sand
    balance: 0.2,//          the linear brightness where the tint is neutral
    tint: 0.8, //           strength of the split toning (0 = none)
    saturation: 1.1, //      more colour in the middle tones; team blue and red stay apart (measured in test/hq-post1.mjs team)
    shoulder: 0.76, //       from this display value on the lights are rolled off towards 1
    keepHue: 0.6, //         how much a light above the shoulder keeps its colour instead of turning white (0..1)
    vignette: 0.3,//       how much darker the outermost corner is (0 = none)
    vignetteStart: 0.38, //  distance from the middle (0..1, corner = 1) where the darkening begins
    grain: 0.022, //         strength of the grain in display values, strongest in the middle tones
  },
};

/** Concepts for other looks (Bene 01.01.2027: "come up with some concepts for color grading"). Each names only what differs from the desert look above.
 *  Nothing uses them until one is chosen: GRADE.name, or ?grade=<name> in the address to look at one. All chosen by the AI. */
export const GRADES = {
  standard: {},
  kodak: { contrast: 1.1, shadows: [1.1, 0.98, 0.84], lights: [1.07, 1.0, 0.88], tint: 0.75, saturation: 0.96, shoulder: 0.7, vignette: 0.36, grain: 0.036 }, //     warm film stock: brown shadows, golden lights, soft shoulder, visible grain
  bleach: { contrast: 1.36, pivot: 0.18, shadows: [0.9, 1.02, 1.02], lights: [1.0, 1.0, 0.97], tint: 0.6, saturation: 0.6, keepHue: 0.4, vignette: 0.42, grain: 0.04 }, // bleach bypass of the war films: hard, drained of colour, steel grey
  dusk: { contrast: 1.24, shadows: [0.58, 0.98, 1.42], lights: [1.2, 1.0, 0.76], tint: 1.0, saturation: 1.0, vignette: 0.38, grain: 0.026 }, //                          amber against teal, the border thriller at sundown
  sunbleached: { exposure: 1.1, contrast: 1.04, shadows: [1.06, 0.99, 0.9], lights: [1.08, 1.0, 0.85], tint: 0.9, saturation: 0.78, shoulder: 0.68, vignette: 0.22, grain: 0.02 }, // everything burnt out by the sun: pale, dusty, almost one colour
  steel: { contrast: 1.26, shadows: [0.8, 0.98, 1.22], lights: [0.96, 1.0, 1.07], tint: 0.85, saturation: 0.84, vignette: 0.34, grain: 0.03 }, //                         cold documentary: blue-grey, sober, modern
};
export const GRADE = { name: typeof location !== 'undefined' ? new URLSearchParams(location.search).get('grade') || 'dusk' : 'dusk' }; // dusk: chosen by Bene and Ben on 01.01.2027; ?grade=standard shows the old look
function put(pass, name) {
  const L = { ...LOOKS.desert, ...(GRADES[name] || {}) }, u = pass.uniforms;
  u.uShadows.value.set(...L.shadows); u.uLights.value.set(...L.lights); u.uCurve.value.set(L.exposure, L.contrast, L.pivot, Math.pow(L.shoulder, 2.2));
  u.uMix.value.set(L.balance, L.tint, L.saturation, L.keepHue); u.uVig.value.set(L.vignette, L.vignetteStart, L.grain);
}

const FRAG = /* glsl */`
uniform sampler2D tDiffuse; uniform vec3 uShadows; uniform vec3 uLights; uniform vec4 uCurve; uniform vec4 uMix; uniform vec3 uVig; uniform float uTime; uniform vec2 uRes;
varying vec2 vUv;
const vec3 LUM = vec3(0.2126, 0.7152, 0.0722);
float hash(vec2 p, float t) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973) + t); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  vec4 src = texture2D(tDiffuse, vUv);
  vec3 c = clamp(src.rgb, 0.0, 24.0) * uCurve.x; // exposure; never negative, never infinite
  float l = dot(c, LUM);
  // split toning: weight by brightness, then give the pixel its old brightness back
  float w = l / (l + uMix.x); // 0 dark .. 0.5 at the balance point .. 1 bright
  vec3 tint = mix(uShadows, uLights, smoothstep(0.0, 1.0, w));
  vec3 t = c * mix(vec3(1.0), tint, uMix.y);
  float lt = dot(t, LUM);
  c = t * (l / max(lt, 1e-5));
  // contrast: a power curve on the brightness around the pivot
  float l2 = uCurve.z * pow(max(l, 0.0) / uCurve.z, uCurve.y);
  c *= l2 / max(l, 1e-5);
  // saturation
  c = max(mix(vec3(l2), c, uMix.z), 0.0);
  // shoulder: per channel up to the knee unchanged, above it an exponential roll-off that reaches 1 only for very bright light
  float k = uCurve.w; // knee in linear light
  vec3 perCh = min(c, k) + (1.0 - k) * (1.0 - exp(-max(c - k, 0.0) / (1.0 - k))); // each channel for itself: very bright light turns white
  float m = max(c.r, max(c.g, c.b)), ms = min(m, k) + (1.0 - k) * (1.0 - exp(-max(m - k, 0.0) / (1.0 - k)));
  vec3 hue = c * (ms / max(m, 1e-5)); // the brightest channel alone: the colour of the light stays (a fire stays orange)
  c = mix(perCh, hue, uMix.w);
  // vignette: round in screen space, eased
  vec2 d = (vUv - 0.5) * 2.0; d.x *= mix(1.0, uRes.x / uRes.y, 0.35); // a little wider than high on a wide screen
  float r = length(d) / 1.4142;
  float v = smoothstep(uVig.y, 1.0, r);
  c *= 1.0 - uVig.x * v * v;
  // grain: one value per pixel and frame, added in display space (so it looks the same in light and dark), strongest in the middle tones
  vec3 dsp = pow(max(c, 0.0), vec3(1.0 / 2.2));
  float n = hash(gl_FragCoord.xy, uTime) + hash(gl_FragCoord.yx + 17.0, uTime + 0.37) - 1.0; // triangular, -1..1
  float ld = dot(dsp, LUM);
  dsp += n * uVig.z * (0.35 + 0.65 * (1.0 - abs(ld * 2.0 - 1.0)));
  c = pow(max(dsp, 0.0), vec3(2.2));
  gl_FragColor = vec4(clamp(c, 0.0, 24.0), src.a);
}`;

register('grade', {
  skins: ['desert'],
  cost: 0.1, // ms per frame at 1600 x 900, measured: BASE_URL=http://127.0.0.1:8902 node test/hq-fx.mjs cost grade,aa,lens
  init(ctx) {
    const T = ctx.THREE, L = LOOKS.desert;
    const pass = new ShaderPass({
      uniforms: {
        tDiffuse: { value: null },
        uShadows: { value: new T.Vector3(...L.shadows) }, uLights: { value: new T.Vector3(...L.lights) },
        uCurve: { value: new T.Vector4(L.exposure, L.contrast, L.pivot, Math.pow(L.shoulder, 2.2)) },
        uMix: { value: new T.Vector4(L.balance, L.tint, L.saturation, L.keepHue) },
        uVig: { value: new T.Vector3(L.vignette, L.vignetteStart, L.grain) },
        uTime: { value: 0 }, uRes: { value: new T.Vector2(1600, 900) },
      },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: FRAG,
    });
    pass.setSize = (w, h) => { pass.uniforms.uRes.value.set(w, h); };
    ctx.renderer.getDrawingBufferSize(pass.uniforms.uRes.value);
    ctx.post.add('grade', pass);
    return { pass, n: 0, look: 'standard' };
  },
  update(s) { if (s.look !== GRADE.name) put(s.pass, (s.look = GRADE.name)); s.n = (s.n + 1) % 4096; s.pass.uniforms.uTime.value = s.n * 0.618; }, // a new grain pattern every frame; small numbers keep the hash exact
  dispose(s, ctx) { ctx.post.remove(s.pass); },
});
