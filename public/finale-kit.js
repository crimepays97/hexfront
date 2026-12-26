// finale-kit.js - what the closing scenes with aliens and baby share (Bene 26.12.2026): the material that is uncovered by the growing ring, limbs that follow a hand, small helpers.
import * as THREE from 'three';
export const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
export const lerp = (a, b, k) => a + (b - a) * k;
export const span = (t, a, b) => ease((t - a) / (b - a));
export const bump = (t, a, b, r = 0.3) => ease((t - a) / r) * (1 - ease((t - b + r) / r));

/** A factory of materials that are cut away outside the ring. U: { uR radius, uA on/off, uW size of the ragged edge }; ball: distance in 3D instead of over the ground. */
export function matFactory(U, ball, sx) {
  const patch = (m) => {
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform float uR; uniform float uA; uniform float uW; varying vec3 vWP;
float hsh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float nz(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hsh(i), hsh(i+vec2(1,0)), f.x), mix(hsh(i+vec2(0,1)), hsh(i+vec2(1,1)), f.x), f.y); }
float dis(){ float d = ${ball ? 'length(vWP)' : `length(vec2(vWP.x * ${sx.toFixed(4)}, vWP.z))`}; vec2 n = vWP.xz + vWP.y * 0.7; return d + ((nz(n * 1.7 / uW) - 0.5) * 1.6 + (hsh(floor(n * 9.0 / uW)) - 0.5) * 0.4) * uW; }`)
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (uA > 0.5 && dis() > uR) discard;')
        .replace('#include <dithering_fragment>', '#include <dithering_fragment>\nif (uA > 0.5) { float e = smoothstep(0.7 * uW, 0.0, uR - dis()); gl_FragColor.rgb += vec3(0.25, 0.85, 1.0) * e * 0.9; }');
    };
    m.customProgramCacheKey = () => 'finkit' + (ball ? 'b' : 'f');
    return m;
  };
  const std = (o) => patch(new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0.02, ...o }));
  const flat = (o) => std({ flatShading: true, ...o });
  const glow = (o) => patch(new THREE.MeshBasicMaterial({ toneMapped: false, ...o }));
  return { std, flat, glow };
}
export const mesh = (geo, m, x = 0, y = 0, z = 0, parent) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent?.add(o); return o; };
export const ball = (r, d = 3) => new THREE.IcosahedronGeometry(r, d);
export const cyl = (a, b, h, n = 16, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open);
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
/** A tapered rod between two points: call it again with new points to move it. */
const Y = new THREE.Vector3(0, 1, 0), dv = new THREE.Vector3();
export function rod(r0, r1, m, parent, n = 10) { const o = new THREE.Mesh(cyl(r1, r0, 1, n), m); parent.add(o); return (a, b) => { dv.subVectors(b, a); const l = dv.length() || 1e-4; o.position.addVectors(a, b).multiplyScalar(0.5); o.scale.set(1, l, 1); o.quaternion.setFromUnitVectors(Y, dv.divideScalar(l)); }; }
/** The elbow of an arm from a to b with the bone lengths l1, l2, bent towards `pole`. Too far: the arm stretches. */
export function elbow(a, b, l1, l2, pole, out) {
  const d = new THREE.Vector3().subVectors(b, a), L = Math.max(0.01, d.length()), u = d.divideScalar(L), x = Math.min(L, l1 + l2) * (l1 / (l1 + l2)) + 0;
  const k = L >= l1 + l2 ? 0 : (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = L >= l1 + l2 ? 0 : Math.sqrt(Math.max(0, l1 * l1 - k * k));
  const p = pole.clone().addScaledVector(u, -pole.dot(u)).normalize();
  return out.copy(a).addScaledVector(u, L >= l1 + l2 ? L * (l1 / (l1 + l2)) : k).addScaledVector(p, h);
}
/** The clock behind the statistics: from the end of the scene on (t = total, finale.js holds it there) the wall clock goes on. -> { c: seconds that never jump, q: seconds of the scene, going round from
 *  `a` to `b` in the loop, edge: 0 where the loop closes } */
export function tailClock(total, a, b) { let t0 = null; return { reset() { t0 = null; }, at(t) { if (t < total - 1e-3) return { c: t, q: t, edge: 1 }; t0 ??= performance.now(); const e = (performance.now() - t0) / 1000, L = b - a, u = e % L; return { c: total + e, q: a + u, edge: ease(u / 0.4) * ease((L - u) / 0.4), tail: true }; } }; }
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
/** Everything of the scene stays out of the model view's swap of materials (userData.real, sim-view.js) and casts shadows. */
export function finish(root) { root.traverse((o) => { o.userData.parts = true; o.userData.real = true; if (o.isMesh && !o.material.transparent && !o.material.isMeshBasicMaterial) { o.castShadow = !o.userData.noCast; o.receiveShadow = true; } o.frustumCulled = false; }); }
export function canvasTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; }
export const rnd = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
