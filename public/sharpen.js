// sharpen.js - a restrained sharpening after the pattern of contrast adaptive sharpening (CAS), used by the normal mode (render3d.js) and by the
// high-quality mode (hq-fx/aa.js). The amount is taken back where the neighbourhood already has high contrast, and the result can never leave the
// range of the neighbours: no halo, no ringing at hard edges. It needs the picture as the screen shows it (behind the output pass).
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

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

/** The pass; uAmt 0 = mild .. 1 = strongest the method allows. composer.setSize tells it the size of a pixel. */
export function sharpenPass(THREE, amount, w = 1, h = 1) {
  const pass = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uPx: { value: new THREE.Vector2(1 / w, 1 / h) }, uAmt: { value: amount } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: SHARP,
  });
  pass.setSize = (x, y) => { pass.uniforms.uPx.value.set(1 / x, 1 / y); };
  return pass;
}
