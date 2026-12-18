// hq-fx/contact.js - point 2 soft contact shadows and a cool shadow colour (docs/packages/aaa-grafik.md).
// A screen-space pass: every pixel sends a short ray towards the sun through the shared depth of the scene (ctx.depth, distance from the camera);
// where the ray dips behind something that stands closer to the camera (but not far in front of it: a thickness limit stops halos around tall
// things) the pixel lies in the contact shadow of that thing. The nearer the hit along the ray, the darker (so the shadow is sharp at the foot
// and fades out with distance = soft penumbra); that is what makes units, vehicles, crates, barrels and house feet stand on the ground.
// The shadow is not grey: the lost light is the warm sun, what remains is the sky, so the pixel is multiplied by a cool blue tint. grade.js tints
// the dark end of the whole picture cool as well; this pass only tints its own shadow (small, no second global tint).
// Sits in the slot of the corner shadows (right after 'ao'), strength kept small so both do not darken the same corner twice.
// Nothing is random (fixed screen hash for the start of the ray), the result is clamped, the sky and rays leaving the picture cast nothing.
import { register } from './index.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

// Chosen by the AI (Ben has not confirmed them):
const STEPS = 20, LEN = 0.11, THICK = 0.06; // taps along the ray, length of the ray in world units (a house is about 0.3 high), thickness limit
const STRENGTH = 1.0, TINT = [0.52, 0.65, 0.95]; // darkest share of the effect (the corner shadows come on top), colour multiplier in full shadow

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const FRAG = 'uniform sampler2D tDiffuse; uniform sampler2D tDepth; uniform vec2 uP; uniform vec3 uL; uniform vec3 uUp; uniform float uFarD; uniform float uK; uniform vec3 uTint; varying vec2 vUv;\n' +
  'float ign(vec2 p){ return fract(52.9829189 * fract(dot(floor(p), vec2(0.06711056, 0.00583715)))); }\n' +
  'void main(){ vec4 c = texture2D(tDiffuse, vUv); float z = textureLod(tDepth, vUv, 0.0).r;\n' +
  '  if (z >= uFarD * 0.985) { gl_FragColor = c; return; }\n' + // sky
  '  vec3 P = vec3((vUv * 2.0 - 1.0) * z / uP, -z); float j = ign(gl_FragCoord.xy); float occ = 0.0;\n' +
  '  vec3 n = normalize(cross(dFdx(P), dFdy(P))); float up = smoothstep(0.55, 0.85, abs(dot(n, uUp)));\n' + // only ground and roofs: a wall facing away from the sun is dark already (the sun shadow)
  '  if (up < 0.01) { gl_FragColor = c; return; }\n' +
  '  for (int i = 0; i < ' + STEPS + '; i++) { float t = (float(i) + 0.5 + j) / ' + STEPS.toFixed(1) + ';\n' +
  '    vec3 s = P + uL * (t * ' + LEN.toFixed(4) + '); float rz = -s.z; if (rz < 0.05) continue;\n' +
  '    vec2 uv = (vec2(uP.x * s.x, uP.y * s.y) / rz) * 0.5 + 0.5; if (uv.x < 0.002 || uv.x > 0.998 || uv.y < 0.002 || uv.y > 0.998) continue;\n' + // nothing is known outside the picture: no shadow
  '    float d = textureLod(tDepth, uv, 0.0).r; float diff = rz - d;\n' +
  '    if (diff > 0.004 * z + 0.002 && diff < ' + THICK.toFixed(4) + ') { float w = 1.0 - t; occ += w * smoothstep(0.0, ' + (THICK * 0.35).toFixed(4) + ', diff); } }\n' +
  '  occ = clamp(occ * ' + (10.0 / STEPS).toFixed(4) + ', 0.0, 1.0); occ = occ * occ * (3.0 - 2.0 * occ) * uK * up; gl_FragColor = vec4(clamp(c.rgb * mix(vec3(1.0), uTint, occ), 0.0, 64.0), c.a); }';

register('contact', {
  init(ctx) {
    const T = ctx.THREE, depth = ctx.depth.acquire();
    const mat = new T.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, uP: { value: new T.Vector2(1, 1) }, uL: { value: new T.Vector3(0, 1, 0) }, uUp: { value: new T.Vector3(0, 1, 0) }, uFarD: { value: 100 }, uK: { value: STRENGTH }, uTint: { value: new T.Vector3(...TINT) } },
      vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false });
    const quad = new FullScreenQuad(mat), pass = new Pass(); pass.needsSwap = true;
    const L = new T.Vector3();
    pass.render = (renderer, writeBuffer, readBuffer) => {
      const cam = ctx.camera, sun = ctx.sun;
      L.copy(sun.position).sub(sun.target.position).normalize().transformDirection(cam.matrixWorldInverse); // towards the sun, in view space
      mat.uniforms.uL.value.copy(L); mat.uniforms.uUp.value.set(0, 1, 0).transformDirection(cam.matrixWorldInverse); mat.uniforms.uP.value.set(cam.projectionMatrix.elements[0], cam.projectionMatrix.elements[5]);
      mat.uniforms.tDiffuse.value = readBuffer.texture; mat.uniforms.tDepth.value = depth.texture; mat.uniforms.uFarD.value = depth.far;
      renderer.setRenderTarget(pass.renderToScreen ? null : writeBuffer); quad.render(renderer);
    };
    pass.dispose = () => { mat.dispose(); quad.dispose(); };
    ctx.post.add('ao', pass); if (window.__hqfx) window.__hqfx.contactUniforms = mat.uniforms; // test hook (test/hq-contact.mjs)
    return { pass, depth, mat };
  },
  update(s) { s.pass.enabled = true; },
  dispose(s, ctx) { ctx.post.remove(s.pass); s.depth.release(); },
  cost: 1.7, // ms per frame at 1600x900 in a view with units (node test/hq-contact.mjs cost, 6 alternations, measured under load of six agents: indication only)
  skins: ['desert'],
});
