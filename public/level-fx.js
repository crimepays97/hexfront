// level-fx.js - the moment a unit rises to level II or III in the new "Classic" (Bene 26.12.2026: a new level has to feel like a reward): a golden wave runs out
// over the ground, a column of light stands round the unit while its new model appears, and sparks rise. Level III is larger, longer and has a second wave.
// Drawing only: render3d.js calls rise() when the level of a unit it already shows has grown. The look was chosen by the AI.
import * as THREE from 'three';

const MAX = 40, // a whole type rises at once
  SPARKS = 26;
export const LEVEL_FX_SECS = { 2: 1.3, 3: 2.0 };
/** How much larger the unit is drawn t seconds after the rise: a short swell, then its own size again. */
export const levelPop = (t) => (t >= 0 && t < 0.45 ? 1 + 0.22 * Math.sin((t / 0.45) * Math.PI) * (1 - t / 0.9) : 1);

export function createLevelFx(parent) {
  const base = { transparent: true, depthWrite: false, side: THREE.DoubleSide }, list = [];
  const disc = new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2), tube = new THREE.CylinderGeometry(1, 1, 1, 40, 1, true).translate(0, 0.5, 0);
  const seeds = new Float32Array(SPARKS * 3); for (let i = 0; i < SPARKS; i++) { seeds[i * 3] = (i * 0.618) % 1; seeds[i * 3 + 1] = (i * 0.381 + 0.17) % 1; seeds[i * 3 + 2] = (i * 0.733 + 0.4) % 1; }
  const make = () => {
    const g = new THREE.Group(), u = { uK: { value: 0 }, uTwo: { value: 0 } };
    const ring = new THREE.Mesh(disc, new THREE.ShaderMaterial({ ...base, uniforms: u, vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 vP; uniform float uK, uTwo;
        float wave(float d, float k) { float r = 0.12 + 0.86 * (1.0 - pow(1.0 - k, 2.6)); return (smoothstep(0.09, 0.0, abs(d - r)) + 0.35 * smoothstep(0.35, 0.0, r - d) * step(d, r)) * pow(1.0 - k, 1.4); }
        void main(){ float d = length(vP); if (d > 1.0) discard;
          float a = wave(d, uK) + uTwo * step(0.22, uK) * wave(d, clamp((uK - 0.22) / 0.78, 0.0, 1.0));
          a += 0.55 * smoothstep(0.42, 0.0, d) * pow(1.0 - uK, 1.6); gl_FragColor = vec4(mix(vec3(1.0, 0.66, 0.12), vec3(1.0, 0.95, 0.72), clamp(a * a, 0.0, 1.0)), clamp(a, 0.0, 0.95)); }` }));
    const beam = new THREE.Mesh(tube, new THREE.ShaderMaterial({ ...base, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: 'varying float vH; varying float vA; void main(){ vH = position.y; vA = atan(position.z, position.x); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying float vH; varying float vA; uniform float uK;
        void main(){ float s = 0.65 + 0.35 * sin(vA * 14.0 + uK * 9.0) * sin(vA * 5.0 - uK * 6.0); float a = pow(1.0 - vH, 1.7) * s * smoothstep(0.0, 0.08, uK) * pow(1.0 - uK, 1.3); gl_FragColor = vec4(vec3(1.0, 0.74, 0.26) * a, a); }` }));
    const pts = new THREE.BufferGeometry(); pts.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
    const sparks = new THREE.Points(pts, new THREE.ShaderMaterial({ ...base, blending: THREE.AdditiveBlending, uniforms: { ...u, uPx: { value: 6 } }, vertexShader: `uniform float uK, uPx; varying float vL;
        void main(){ float a = position.x * 6.2832 + uK * (0.6 + position.z), r = 0.5 + 0.75 * position.y, h = uK * (0.7 + 0.9 * position.z); vL = pow(1.0 - uK, 0.8) * smoothstep(0.0, 0.1, uK);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(cos(a) * r, h, sin(a) * r, 1.0); gl_PointSize = uPx * (0.6 + position.y); }`,
      fragmentShader: 'varying float vL; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = smoothstep(1.0, 0.1, d) * vL; gl_FragColor = vec4(vec3(1.0, 0.86, 0.45) * a, a); }' }));
    for (const m of [ring, beam, sparks]) { m.frustumCulled = false; m.renderOrder = 6; m.userData.fx = true; g.add(m); }
    g.visible = false; parent.add(g); const o = { g, ring, beam, sparks, u, t0: 0, dur: 1, e: null }; list.push(o); return o;
  };
  return {
    /** e = the drawn unit (its group), size = its radius and height in world units. */
    rise(e, lv, size, now) {
      const o = list.find((q) => !q.e) ?? (list.length < MAX ? make() : list.reduce((a, b) => (a.t0 < b.t0 ? a : b)));
      const big = lv > 2 ? 1.3 : 1; Object.assign(o, { e, t0: now, dur: LEVEL_FX_SECS[lv > 2 ? 3 : 2] * 1000 }); o.u.uTwo.value = lv > 2 ? 1 : 0; e.lvT = now;
      o.ring.scale.setScalar(size.r * 3.2 * big); o.beam.scale.set(size.r * 1.15, size.h * 2.4 * big, size.r * 1.15); o.sparks.scale.set(size.r * 1.2, size.h * 2.0 * big, size.r * 1.2);
    },
    update(now, px = 1) {
      for (const o of list) {
        if (!o.e) continue; const k = (now - o.t0) / o.dur;
        if (k >= 1 || k < 0 || !o.e.group.parent) { o.e = null; o.g.visible = false; continue; } // over, or the unit is gone
        o.g.visible = true; o.u.uK.value = k; o.sparks.material.uniforms.uPx.value = 7 * px; o.g.position.copy(o.e.group.position); o.g.position.y += 0.02;
      }
    },
    active: () => list.filter((o) => o.e).length,
  };
}
