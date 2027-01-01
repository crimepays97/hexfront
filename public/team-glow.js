// team-glow.js - the units shimmer very faintly in the colour of their side, as if lit from inside (Bene 30.12.2026, scenery style "Standard"). Looks only.
// Every lit, solid material of a unit gets one copy per side (kept, so units of a kind still share it and far units still go out in batches); the copy adds a
// little of the colour of the side: a breath over the whole body and a bit more where the body turns away from the eye. Strength 0 in all other styles.
import * as THREE from 'three';
import { DAY_AIR } from './day-cycle.js';
import { unitSkin, skinned, skinless, skinlessKey } from './unit-skin.js';

const K = { value: 0 }, SIDE = [0, 1].map(() => ({ value: new THREE.Vector3() })), made = [new WeakMap(), new WeakMap()], _c = new THREE.Color();
/** How strong: on the whole body, and on top of it where the surface turns away. */
export const GLOW = { body: 0.009, edge: 0.05 };
const lit = (m) => m && !Array.isArray(m) && (m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshStandardMaterial) && !m.transparent && !m.userData.glow;

/** The copy of material m for a side (0 own, 1 enemy). */
export function glowMat(m, side) {
  if (!lit(m)) return m;
  let c = made[side].get(m); if (c) return c;
  const dressed = skinned(m), before = dressed ? skinless(m) : m.onBeforeCompile, k0 = dressed ? skinlessKey(m) : m.customProgramCacheKey, key = k0 ? k0.call(m) : ''; // the surfaces of unit-skin.js go on top again below: they are switched per material
  c = m.clone(); c.userData = { ...m.userData, glow: true };
  c.onBeforeCompile = (sh, r) => {
    if (before) before.call(c, sh, r);
    sh.uniforms.uGlowK = K; sh.uniforms.uGlowC = SIDE[side]; sh.uniforms.uGlowAir = DAY_AIR;
    sh.fragmentShader = 'uniform float uGlowK; uniform vec3 uGlowC, uGlowAir;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `{ float gE = 1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0);
      outgoingLight += uGlowC * uGlowAir * mix(0.55, 1.0, uGlowAir.g) * uGlowK * (${GLOW.body.toFixed(3)} + ${GLOW.edge.toFixed(3)} * gE * gE); }
      #include <opaque_fragment>`);
  };
  c.customProgramCacheKey = () => 'glow' + key;
  c.clone = () => { const q = new c.constructor().copy(c); q.onBeforeCompile = c.onBeforeCompile; q.customProgramCacheKey = c.customProgramCacheKey; return q; }; // three.js leaves the patch behind when it copies
  if (dressed) { delete c.userData.usk; delete c.userData.hqOn; unitSkin(c, m.userData.usSoft); }
  made[side].set(m, c); return c;
}
/** A new unit: all its bodies, also one that is not hung in just now (the near or the far body of a soldier). */
export function glowUnit(e, side) {
  const walk = (g) => g.traverse((o) => { if (o.isMesh) o.material = glowMat(o.material, side); });
  walk(e.group); if (!e.dyn) return;
  for (const v of Object.values(e.dyn)) if (v && v.isObject3D && !v.parent) walk(v);
  if (e.dyn.fmat) e.dyn.fmat = glowMat(e.dyn.fmat, side);
}
/** Before each picture: strength (0 = off) and the colours of the two sides. */
export function glowSet(k, own, enemy) { K.value = k; if (k) [own, enemy].forEach((h, i) => { _c.set(h); SIDE[i].value.set(_c.r, _c.g, _c.b); }); }

/** The same light on the ground under a unit, only a hint of it (Bene 30.12.2026): one soft spot per unit, no edge and no ring. All of them are one instanced mesh. */
export const SPOT = { alpha: 0.14, max: 700 };
export function glowGround(parent) {
  const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
    uniforms: { uC0: SIDE[0], uC1: SIDE[1], uAir: DAY_AIR }, defines: { ALPHA: SPOT.alpha.toFixed(3) },
    vertexShader: 'attribute float side; varying vec2 vP; varying float vS; void main() { vP = uv * 2.0 - 1.0; vS = side; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uC0, uC1, uAir; varying vec2 vP; varying float vS;
      void main() { float a = max(0.0, 1.0 - dot(vP, vP)); gl_FragColor = vec4(mix(uC0, uC1, vS) * uAir * mix(0.55, 1.0, uAir.g), a * a * ALPHA * mix(0.55, 1.0, uAir.g)); 
      #include <colorspace_fragment>
      }` });
  const side = new THREE.InstancedBufferAttribute(new Float32Array(SPOT.max), 1); geo.setAttribute('side', side);
  const mesh = new THREE.InstancedMesh(geo, mat, SPOT.max), at = mesh.instanceMatrix.array; mesh.frustumCulled = false; mesh.count = 0; mesh.renderOrder = 1; mesh.userData.scenic = true; parent.add(mesh);
  let n = 0;
  return {
    /** Before the units are gone through. */
    begin() { n = 0; },
    /** p: where it stands (y of the ground), r: how far the light reaches, s: 0 own, 1 enemy. */
    add(p, y, r, s) { if (n >= SPOT.max) return; const o = n * 16; at.fill(0, o, o + 16); at[o] = at[o + 10] = 2 * r; at[o + 5] = at[o + 15] = 1; at[o + 12] = p.x; at[o + 13] = y; at[o + 14] = p.z; side.array[n++] = s; },
    end() { mesh.count = n; mesh.visible = n > 0; if (n) mesh.instanceMatrix.needsUpdate = side.needsUpdate = true; },
  };
}
