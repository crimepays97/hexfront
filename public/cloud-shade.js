// Shadows of drifting clouds, high-quality mode only (Ben 18.12.2026: clouds that cast light shade and move, so the light is more alive).
// One see-through sheet just above the roofs multiplies the picture under it: large soft patches of shade wander slowly over the field,
// a little cooler than the sunlight. Seen from the game's camera the sheet lies so close over ground and roofs that the patches fit both.
// Only looks; nothing here is read by the rules. The values are chosen by the AI (CLAUDE.md).
import * as THREE from 'three';
import { HQ, PERF } from './perf.js';

const DARK = 0.22; // the deepest shade takes this share of the light
const SIZE = 0.3; // patches per world unit (smaller = larger clouds)
const DRIFT = [0.11, 0.045]; // world units per second
const COVER = 0.5; // share of the sky that is cloud (0..1)

const _w = new THREE.Vector3(), _d = new THREE.Vector3();
/** The sheet lies only a little over the ground. A camera that comes down to it (zoomed in) looks at it so steeply from above that the part of the sheet in front of the near plane is cut away:
 *  the shade then ends in a hard horizontal edge across the picture. Below the height where the steepest ray of the view meets the sheet beyond the near plane the shade is off, above twice that it is whole. */
function heightFade(cam, mesh) {
  if (!cam) return 1;
  mesh.getWorldPosition(_w); cam.getWorldDirection(_d);
  const steep = Math.asin(Math.min(1, Math.max(-1, -_d.y))) + (cam.fov * Math.PI) / 360, need = cam.near / Math.max(0.1, Math.sin(Math.min(1.5, steep)));
  return Math.min(1, Math.max(0, (cam.position.y - _w.y) / need - 1));
}

/** parent: the group of the field; y: height of the sheet; a, b: two opposite corners of the field in world units. */
export function cloudShade(parent, y, a, b) {
  const sx = Math.abs(b.x - a.x), sz = Math.abs(b.z - a.z), cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2;
  const mat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uK: { value: 1 } },
    transparent: true, depthWrite: false, blending: THREE.MultiplyBlending, premultipliedAlpha: true, fog: false, toneMapped: false,
    vertexShader: 'varying vec2 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT, uK; varying vec2 vW;
      float h(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
      void main() {
        vec2 p = vW * ${SIZE.toFixed(3)} + vec2(${DRIFT[0].toFixed(3)}, ${DRIFT[1].toFixed(3)}) * uT * ${SIZE.toFixed(3)};
        float c = n(p) * 0.55 + n(p * 2.1 + vec2(uT * 0.011, 7.3)) * 0.28 + n(p * 4.3 - vec2(3.1, uT * 0.017)) * 0.17; // the clouds change their shape slowly as they go
        float k = smoothstep(${(1 - COVER - 0.02).toFixed(3)}, ${(1 - COVER + 0.24).toFixed(3)}, c) * ${DARK.toFixed(2)} * uK;
        gl_FragColor = vec4(mix(vec3(1.0), vec3(0.80, 0.86, 1.0), k / ${DARK.toFixed(2)}) * (1.0 - k), 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(sx * 1.6, sz * 2.2).rotateX(-Math.PI / 2), mat);
  mesh.position.set(cx, y, cz); mesh.renderOrder = 3; mesh.frustumCulled = false; mesh.visible = false; mesh.castShadow = mesh.receiveShadow = false;
  mesh.userData.scenic = true; parent.add(mesh);
  let k = 0, last = 0;
  return {
    mesh,
    /** sec: running time in seconds; on: false hides the shade (analysis view, another skin). Fades in and out over about a second. */
    draw(sec, on = true, cam = null) {
      const want = on && HQ.on && !PERF.on ? heightFade(cam, mesh) : 0, dt = Math.min(0.1, Math.max(0, sec - last)); last = sec;
      k += Math.sign(want - k) * Math.min(Math.abs(want - k), dt * 1.2);
      mesh.visible = k > 0.001; mat.uniforms.uK.value = k; mat.uniforms.uT.value = sec;
    },
  };
}
