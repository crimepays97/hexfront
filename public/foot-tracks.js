// foot-tracks.js - what infantry leaves behind: footprints in the sand, left and right in turn, that fade away after a while
// like the tyre tracks of the vehicles (tyre-tracks.js), and a ground that slowly gets darker over the match where many units pass
// (a trodden path). Looks only. Ben 18.12.2026.
// A print is written once into a ring of instances; its fading is done by the shader from the time it was made, so a frame costs
// one distance check per unit and nothing per print. The trodden ground is one small picture over the field that only gains.
import { PERF } from './perf.js';
import * as THREE from 'three';
import { WS } from './models3d.js';

const MAX = 14000, LIFE = 30, FADE = 10; // prints at once, seconds a print lasts, seconds it takes to fade at the end
const STEP = 17, SIDE = 4.6, LEN = 11.5, WID = 5.2; // field units: a print every STEP of way, SIDE off the middle, its size
// the trodden ground: WN x HN cells over the field; one step adds WEAR (a vehicle WEAR_VEH per STEP of way) to the cells around it,
// a full cell is drawn WEAR_DARK dark. About 60 soldiers along one lane make it half as dark as it gets, about 200 make it full.
const WN = 512, HN = 256, WEAR = 0.0015, WEAR_VEH = 0.004, WEAR_DARK = 0.5, WEAR_SEND = 0.5; // WEAR_SEND: seconds between two uploads of the picture

/** a, b = two opposite corners of the field in the world (x, z): the trodden ground lies between them. */
export function footTracks(parent, lift, a, b) {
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
  mat.customProgramCacheKey = () => 'foottracks2';
  const mesh = new THREE.InstancedMesh(geo, mat, MAX);
  mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.count = 0; mesh.userData.scenic = true;
  parent.add(mesh);
  const o = new THREE.Object3D(); let next = 0, used = 0, dirty = false, from = 0, n = 0;
  o.scale.set(0, 0, 0); o.updateMatrix(); for (let i = 0; i < MAX; i++) mesh.setMatrixAt(i, o.matrix);

  // ----- the trodden ground -----
  const x0 = Math.min(a.x, b.x), z0 = Math.min(a.z, b.z), sx = Math.abs(b.x - a.x) || 1, sz = Math.abs(b.z - a.z) || 1;
  const wear = new Float32Array(WN * HN), pix = new Uint8Array(WN * HN);
  const tex = new THREE.DataTexture(pix, WN, HN, THREE.RedFormat); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
  const path = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: { uT: { value: tex } }, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    // a few taps around the cell soften the picture; the darkening grows fast at first and then levels off
    fragmentShader: `uniform sampler2D uT; varying vec2 vU; void main() { vec2 e = vec2(${(0.8 / WN).toFixed(6)}, ${(0.8 / HN).toFixed(6)});
      float w = texture2D(uT, vU).r * 0.4 + (texture2D(uT, vU + e).r + texture2D(uT, vU - e).r + texture2D(uT, vU + vec2(e.x, -e.y)).r + texture2D(uT, vU + vec2(-e.x, e.y)).r) * 0.15;
      float k = 1.0 - (1.0 - w) * (1.0 - w); if (k < 0.004) discard; gl_FragColor = vec4(0.16, 0.115, 0.07, k * ${WEAR_DARK.toFixed(2)}); }`,
  }));
  path.position.set(x0 + sx / 2, lift, z0 + sz / 2); // at the height of the prints
  path.frustumCulled = false; path.renderOrder = 1; path.visible = false; path.userData.scenic = true;
  parent.add(path);
  let worn = false, sent = -1e6, lastTick = 0;
  const KR = 2, KERN = []; // a step wears a soft spot of five by five cells (about 110 field units across), strongest in the middle
  for (let dz = -KR; dz <= KR; dz++) for (let dx = -KR; dx <= KR; dx++) KERN.push(Math.exp(-(dx * dx + dz * dz) / 2.2));
  const tread = (x, z, amt) => {
    const ix = Math.round(((x - x0) / sx) * WN - 0.5), iz = Math.round((1 - (z - z0) / sz) * HN - 0.5); // the plane's v runs against z
    if (ix < KR || iz < KR || ix >= WN - KR || iz >= HN - KR) return;
    let k = 0;
    for (let dz = -KR; dz <= KR; dz++) for (let dx = -KR; dx <= KR; dx++) { const i = (iz + dz) * WN + ix + dx; wear[i] = Math.min(1, wear[i] + amt * KERN[k++]); }
    worn = true;
  };

  return {
    /** e = the drawn unit (e.group stands where it is drawn), u = the game unit, sec = the time of the picture in seconds.
     *  A soldier leaves prints and treads the ground; any other ground unit (veh) only treads the ground. */
    walk(e, u, sec, veh) {
      if (PERF.on) { e.foot = null; return; }
      const p = e.group.position, f = e.foot;
      if (!f) { e.foot = { x: p.x, z: p.z, s: u.id & 1 ? 1 : -1 }; return; }
      const dx = p.x - f.x, dz = p.z - f.z, d = Math.hypot(dx, dz);
      if (d < STEP * WS) return;
      f.x = p.x; f.z = p.z; f.s = -f.s;
      if (d > STEP * WS * 6) return; // it jumped (new match, replay seek, out of a tunnel)
      tread(p.x, p.z, veh ? WEAR_VEH : WEAR);
      if (veh) return;
      o.position.set(p.x, lift, p.z); o.rotation.set(0, Math.atan2(-dz, dx), 0); o.scale.set(LEN * WS, 1, WID * WS); o.translateZ(f.s * SIDE * WS);
      o.updateMatrix(); mesh.setMatrixAt(next, o.matrix); born.array[next] = sec;
      if (!n) from = next; n++; next = (next + 1) % MAX; used = Math.min(MAX, used + 1);
    },
    /** Fresh ground at once. */
    clear() { wear.fill(0); pix.fill(0); tex.needsUpdate = true; worn = false; path.visible = false; born.array.fill(-1e6); used = 0; next = 0; n = 0; dirty = true; },
    /** tick = the tick of the match: when it starts anew, the ground is fresh again. */
    draw(sec, tick = 0) {
      if ((tick < 120 && lastTick > 600) || (PERF.on && path.visible)) { wear.fill(0); pix.fill(0); tex.needsUpdate = true; worn = false; path.visible = false; }
      lastTick = tick;
      if (PERF.on && used) { born.array.fill(-1e6); used = 0; next = 0; n = 0; dirty = true; }
      uNow.value = sec; mesh.count = used;
      if (n && !dirty && from + n <= MAX) { mesh.instanceMatrix.addUpdateRange(from * 16, n * 16); born.addUpdateRange(from, n); } // only the new prints go to the graphics card
      if (n || dirty) { n = 0; dirty = false; mesh.instanceMatrix.needsUpdate = true; born.needsUpdate = true; }
      if (worn && sec - sent > WEAR_SEND) { worn = false; sent = sec; for (let i = 0; i < wear.length; i++) pix[i] = wear[i] * 255; tex.needsUpdate = true; path.visible = true; }
    },
    /** for tests: the darkest cell and how many cells are trodden at all */
    stats() { let m = 0, c = 0; for (const v of wear) { if (v > m) m = v; if (v > 0) c++; } return { max: m, cells: c, prints: used }; },
  };
}
