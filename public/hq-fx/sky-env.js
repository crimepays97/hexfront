// hq-fx/sky-env.js - points 1 + 11: the desert sky as an environment map, shared by pbr.js and glass.js (docs/packages/aaa-grafik.md).
// The sky of the scene is a picture on a dome (world-desert.js buildSky) and a screen gradient behind it (desert3d.js skyTexture): neither can be
// asked "what lies in this direction". So the same sky is written here once more as a function of the direction (SKY_GLSL: the colour stops of
// buildSky, the glow round the sun, thin clouds, the lit sand below the horizon) and used twice:
//   skyEnv()    the prefiltered map (PMREM, cube-UV layout) made from it once when the mode goes on: material.envMap of the unit materials
//   SKY_GLSL    the function itself, `vec3 hqSkyColor(vec3 dir)` (world space, y up, linear light): sharp mirror pictures on window panes
// Nothing sets scene.environment: that would light every standard material of the scene (finale3d.js) a second time. Every user takes the map itself.
// The map is freed when the mode goes off. Light values: the sky has about the radiance the hemisphere light of render3d.js stands for
// (1.55 * sky colour / PI = 0.4 .. 0.5), so mirror pictures and the lit paint next to them belong to the same day.
import * as THREE from 'three';
import { register } from './index.js';

/** Where the sun stands (world-desert.js buildSky, the same numbers: the glow in the mirror picture sits where the glow in the sky is). */
export const SKY_SUN = new THREE.Vector3(-13, 11, -6).normalize();
// elevation in degrees -> colour (sRGB, as in buildSky); below the horizon the haze runs into the sunlit sand
const STOPS = [[-90, '#b99f74'], [-14, '#c4aa7e'], [-3, '#d6c19a'], [0, '#e2d2b2'], [0.6, '#e6dcc2'], [2.2, '#cfdcd6'], [5, '#a6c8de'], [12, '#7fadd6'], [40, '#5f93c9'], [90, '#4a7fbd']];
const _c = new THREE.Color();
const v3 = (hex) => { _c.set(hex); return `vec3(${_c.r.toFixed(4)}, ${_c.g.toFixed(4)}, ${_c.b.toFixed(4)})`; }; // linear
const fl = (v) => v.toFixed(4);

/** `vec3 hqSkyColor(vec3 d)`: the sky (and the ground under it) in the direction d, linear light, never negative, at most about 1.6. */
export const SKY_GLSL = `
float hqSkyHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float hqSkyNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hqSkyHash(i), hqSkyHash(i + vec2(1.0, 0.0)), f.x), mix(hqSkyHash(i + vec2(0.0, 1.0)), hqSkyHash(i + vec2(1.0, 1.0)), f.x), f.y); }
vec3 hqSkyColor(vec3 d) {
  d = normalize(d + vec3(0.0, 1e-5, 0.0));
  float el = degrees(asin(clamp(d.y, -1.0, 1.0)));
  vec3 c = ${v3(STOPS[0][1])};
${STOPS.slice(1).map(([e, hex], i) => `  c = mix(c, ${v3(hex)}, smoothstep(${fl(STOPS[i][0])}, ${fl(e)}, el));`).join('\n')}
  if (el > 2.0) { // thin high clouds: long streaks along the horizon, fading towards it and towards the zenith
    float az = atan(d.z, d.x);
    float n = hqSkyNoise(vec2(az * 5.0, el * 0.42)) * 0.6 + hqSkyNoise(vec2(az * 11.0 + 3.1, el * 0.9)) * 0.4;
    c = mix(c, vec3(1.0, 0.985, 0.95), smoothstep(0.52, 0.86, n) * 0.34 * smoothstep(2.0, 9.0, el) * (1.0 - smoothstep(48.0, 75.0, el)));
  }
  float sa = degrees(acos(clamp(dot(d, vec3(${fl(SKY_SUN.x)}, ${fl(SKY_SUN.y)}, ${fl(SKY_SUN.z)})), -1.0, 1.0))); // the glow round the sun (the disc itself is the sun light of the scene)
  float glow = 0.16 * max(0.0, 1.0 - sa / 45.0) + 0.22 * max(0.0, 1.0 - sa / 22.0) + 0.5 * max(0.0, 1.0 - sa / 8.0);
  c = mix(c, vec3(1.0, 0.905, 0.672) * 1.6, clamp(glow, 0.0, 1.0) * smoothstep(-4.0, 1.0, el));
  return max(c, vec3(0.0));
}
`;

let cur = null; // the render target of the map while the effect is alive
/** The prefiltered sky (a cube-UV texture for material.envMap), or null while the effect is off. */
export const skyEnv = () => (cur ? cur.texture : null);

register('sky-env', {
  skins: ['desert'],
  cost: 0, // nothing per frame: the map is made once when the mode goes on
  init(ctx) {
    const t0 = performance.now();
    const scene = new THREE.Scene();
    const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, toneMapped: false,
      vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: SKY_GLSL + 'varying vec3 vDir; void main(){ gl_FragColor = vec4(min(hqSkyColor(vDir), vec3(4.0)), 1.0); }' });
    const ball = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), mat);
    scene.add(ball);
    const gen = new THREE.PMREMGenerator(ctx.renderer);
    cur = gen.fromScene(scene, 0, 0.1, 50);
    gen.dispose(); mat.dispose(); ball.geometry.dispose();
    return { ms: performance.now() - t0 };
  },
  dispose() { if (cur) { cur.dispose(); cur = null; } },
});
