// foot-tracks.js - what infantry leaves behind: footprints in the sand, left and right in turn, that fade away after a few seconds
// like the tyre tracks of the vehicles (tyre-tracks.js). Looks only. Ben 18.12.2026.
// A print is written once into a ring of instances; its fading is done by the shader from the time it was made, so a frame costs
// one distance check per soldier and nothing per print.
import { PERF } from './perf.js';
import * as THREE from 'three';
import { WS } from './models3d.js';

const MAX = 9000, LIFE = 9, FADE = 3.5; // prints at once, seconds a print lasts, seconds it takes to fade at the end
const STEP = 17, SIDE = 4.6, LEN = 11.5, WID = 5.2; // field units: a print every STEP of way, SIDE off the middle, its size

export function footTracks(parent, lift) {
  const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const born = new THREE.InstancedBufferAttribute(new Float32Array(MAX).fill(-1e6), 1); geo.setAttribute('aBorn', born);
  const uNow = { value: 0 };
  const mat = new THREE.MeshBasicMaterial({ color: 0x35281a, transparent: true, opacity: 0.5, depthWrite: false });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uNow = uNow;
    sh.vertexShader = 'attribute float aBorn; uniform float uNow; varying float vAge; varying vec2 vFt;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vAge = uNow - aBorn; vFt = uv;');
    sh.fragmentShader = 'varying float vAge; varying vec2 vFt;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 q = (vFt - 0.5) * 2.0; // the sole: an oval, a little narrower at the heel, with the gap of the instep
        float d = length(vec2(q.x, q.y * (1.0 + 0.25 * step(q.x, 0.0)))), sole = (1.0 - smoothstep(0.72, 1.0, d)) * (1.0 - 0.55 * (1.0 - smoothstep(0.0, 0.16, abs(q.x + 0.22))));
        float life = (1.0 - smoothstep(${(LIFE - FADE).toFixed(1)}, ${LIFE.toFixed(1)}, vAge)) * step(0.0, vAge);
        diffuseColor.a *= sole * life; if (diffuseColor.a < 0.004) discard; }`);
  };
  mat.customProgramCacheKey = () => 'foottracks1';
  const mesh = new THREE.InstancedMesh(geo, mat, MAX);
  mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.count = 0;
  parent.add(mesh);
  const o = new THREE.Object3D(); let next = 0, used = 0, dirty = false, from = 0, n = 0;
  o.scale.set(0, 0, 0); o.updateMatrix(); for (let i = 0; i < MAX; i++) mesh.setMatrixAt(i, o.matrix);
  return {
    /** e = the drawn soldier (e.group stands where he is drawn), u = the game unit, sec = the time of the picture in seconds. */
    walk(e, u, sec) {
      if (PERF.on) { e.foot = null; return; }
      const p = e.group.position, f = e.foot;
      if (!f) { e.foot = { x: p.x, z: p.z, s: u.id & 1 ? 1 : -1 }; return; }
      const dx = p.x - f.x, dz = p.z - f.z, d = Math.hypot(dx, dz);
      if (d < STEP * WS) return;
      f.x = p.x; f.z = p.z; f.s = -f.s;
      if (d > STEP * WS * 6) return; // he jumped (new match, replay seek, out of a tunnel)
      o.position.set(p.x, lift, p.z); o.rotation.set(0, Math.atan2(-dz, dx), 0); o.scale.set(LEN * WS, 1, WID * WS); o.translateZ(f.s * SIDE * WS);
      o.updateMatrix(); mesh.setMatrixAt(next, o.matrix); born.array[next] = sec;
      if (!n) from = next; n++; next = (next + 1) % MAX; used = Math.min(MAX, used + 1);
    },
    draw(sec) {
      if (PERF.on && used) { born.array.fill(-1e6); used = 0; next = 0; n = 0; dirty = true; }
      uNow.value = sec; mesh.count = used;
      if (n && !dirty && from + n <= MAX) { mesh.instanceMatrix.addUpdateRange(from * 16, n * 16); born.addUpdateRange(from, n); } // only the new prints go to the graphics card
      if (n || dirty) { n = 0; dirty = false; mesh.instanceMatrix.needsUpdate = true; born.needsUpdate = true; }
    },
  };
}
