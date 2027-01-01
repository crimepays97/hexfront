// heal-fx.js - the healing beam of the ambulance (Bene 01.01.2027): two green strands that wind round each other, and waves that run from the truck to the unit it heals.
// Looks only: whom it heals stands in the rules (`u.hl`, healStep in sim.js). One flat band per beam, turned to the camera in the shader; the pool grows as needed.
import * as THREE from 'three';
import { DAY_AIR } from './day-cycle.js';

const SEG = 28, FADE = 6; // pieces along the band; how fast a beam comes and goes (per second)

export function createHealFx(parent, WS) {
  const pos = [], idx = [];
  for (let i = 0; i <= SEG; i++) pos.push(i / SEG, -1, 0, i / SEG, 1, 0);
  for (let i = 0; i < SEG; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
  const make = () => {
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      uniforms: { uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() }, uT: { value: 0 }, uL: { value: 1 }, uK: { value: 0 }, uW: { value: 0 }, uArc: { value: 0 }, uAir: DAY_AIR },
      transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,
      vertexShader: `uniform vec3 uA, uB; uniform float uW, uArc; varying vec2 vP;
void main() {
  float t = position.x; vec3 dir = uB - uA, p = mix(uA, uB, t); p.y += uArc * 4.0 * t * (1.0 - t);
  vec4 w = modelMatrix * vec4(p, 1.0); vec3 d = normalize((modelMatrix * vec4(dir, 0.0)).xyz), e = cameraPosition - w.xyz, s = normalize(cross(d, e));
  float wide = max(uW * length(modelMatrix[0].xyz), length(e) * 0.0085); // from far above it stays as wide as about a dozen pixels, or nobody would see it
  w.xyz += s * position.y * wide * (0.6 + 0.4 * sin(3.14159 * t)); vP = vec2(t, position.y); gl_Position = projectionMatrix * viewMatrix * w;
}`,
      fragmentShader: `uniform float uT, uL, uK; uniform vec3 uAir; varying vec2 vP;
void main() {
  float q = vP.x * uL, y = vP.y, a = 0.42 * sin(q * 2.6 - uT * 7.0), c = 0.42 * sin(q * 2.6 - uT * 7.0 + 3.14159);
  float s1 = exp(-pow((y - a) * 8.0, 2.0)), s2 = exp(-pow((y - c) * 8.0, 2.0)), glow = exp(-y * y * 4.5) * (1.0 - y * y);
  float f = fract(q * 0.55 - uT * 1.5), wave = smoothstep(0.55, 0.92, f) * (1.0 - smoothstep(0.92, 1.0, f)) * (1.0 - smoothstep(0.55, 0.95, abs(y))); // the waves
  float core = max(s1, s2), al = clamp(glow * 0.34 + core * 0.85 + wave * 0.6, 0.0, 1.0) * smoothstep(0.0, 0.05, vP.x) * smoothstep(0.0, 0.07, 1.0 - vP.x) * uK;
  vec3 col = mix(vec3(0.03, 0.62, 0.16), vec3(0.5, 1.0, 0.55), clamp(core * 0.75 + wave * 0.35, 0.0, 1.0)) * mix(vec3(1.0), uAir, 0.5); // it is light itself: the night takes only half of it
  gl_FragColor = vec4(col, al);
  #include <colorspace_fragment>
}` }));
    m.frustumCulled = false; m.renderOrder = 6; m.visible = false; parent.add(m);
    return m;
  };
  const free = [], live = new Map(); // "truck:unit" -> its beam
  /** units: what is drawn (fogged units are not in it); at(u, high): its place in the picture as a vector, or null */
  return (units, now, dt, at) => {
    const by = live.size || units.some((u) => u.hl) ? new Map(units.map((u) => [u.id, u])) : null;
    if (!by) return;
    for (const m of units) {
      if (!m.hl || m.dead || m.home || !(m.hp > 0)) continue;
      for (const id of m.hl) if (by.has(id) && !live.has(m.id + ':' + id)) { const mesh = free.pop() ?? make(); mesh.material.uniforms.uK.value = 0; live.set(m.id + ':' + id, { mesh, m: m.id, u: id }); }
    }
    for (const [key, l] of live) {
      const m = by.get(l.m), u = by.get(l.u), U = l.mesh.material.uniforms, on = !!(m && u && !m.dead && m.hp > 0 && !u.dead && m.hl?.includes(l.u));
      U.uK.value = Math.max(0, Math.min(1, U.uK.value + (on ? dt : -dt) * FADE));
      const a = m && at(m, 1), b = u && at(u, 0);
      if (a && b) { U.uA.value.copy(a); U.uB.value.copy(b); const d = a.distanceTo(b); U.uL.value = d / (40 * WS); U.uArc.value = d * 0.06; U.uW.value = 11 * WS; }
      U.uT.value = (now / 1000) % 1000;
      l.mesh.visible = !!(a && b) && U.uK.value > 0;
      if (!on && !l.mesh.visible) { live.delete(key); free.push(l.mesh); }
    }
  };
}
