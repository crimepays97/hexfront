// radar-fx.js - the picture of the radar truck of AURORA (docs/packages/spezialeinheiten-krasny-aegis-aurora.md): a disc of the size of its range on the ground, a
// line turning like in the films with a fading tail, and pings where it has caught an enemy. Drawing only; what is caught comes from radar.js.
import * as THREE from 'three';
import { current } from './colors.js';

const MAXR = 4, MAXP = 72;
const GREEN = new THREE.Vector3(0.06, 0.62, 0.26); // deep radar green (not the cyan of the hologram); drawn with normal blending, because light added on the pale fog would not show

export function createRadarFx({ dyn, f2w, WS }) {
  const geo = new THREE.CircleGeometry(1, 96), common = { transparent: true, depthWrite: false, blending: THREE.NormalBlending, vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }' };
  const discMat = () => new THREE.ShaderMaterial({
    ...common,
    uniforms: { uA: { value: 0 }, uC: { value: GREEN.clone() }, uTrail: { value: 1.1 } },
    fragmentShader: `uniform float uA; uniform vec3 uC; uniform float uTrail; varying vec2 vP;
      void main(){
        float d = length(vP); if (d > 1.0) discard;
        float ang = atan(vP.y, vP.x);
        float behind = mod(ang - uA + 12.5663706, 6.2831853); // how far behind the beam this point is, 0 .. 2π (the disc is seen from the field's other side: the beam runs towards falling angles)
        float tail = behind < uTrail ? pow(1.0 - behind / uTrail, 2.2) : 0.0;
        float beam = smoothstep(0.035, 0.0, behind) + smoothstep(0.012, 0.0, 6.2831853 - behind); // the bright line itself
        float rings = 0.5 + 0.5 * cos(d * 6.2831853 * 4.0); rings = smoothstep(0.93, 1.0, rings) * 0.35; // range marks every quarter
        float edge = smoothstep(0.965, 0.995, d) * smoothstep(1.0, 0.995, d);
        float cross = max(smoothstep(0.004, 0.0, abs(vP.x)), smoothstep(0.004, 0.0, abs(vP.y))) * 0.18;
        float s = 0.07 + 0.42 * tail + 0.80 * beam * (0.5 + 0.5 * d) + rings * 0.55 + 0.6 * edge + cross;
        s *= smoothstep(1.0, 0.99, d);
        gl_FragColor = vec4(mix(uC, vec3(0.75, 1.0, 0.7), clamp(beam, 0.0, 1.0) * 0.8), clamp(s * 0.55, 0.0, 0.5)); // weaker than before (Ben 17.12.2026)
      }`,
  });
  const pingMat = () => new THREE.ShaderMaterial({
    ...common,
    uniforms: { uK: { value: 0 }, uC: { value: GREEN.clone() } },
    fragmentShader: `uniform float uK; uniform vec3 uC; varying vec2 vP;
      void main(){
        float d = length(vP); if (d > 1.0) discard;
        float dot_ = smoothstep(0.3, 0.24, d); // the dot: solid, so that it shows on the pale fog too
        float rim = smoothstep(0.3, 0.24, d) * smoothstep(0.17, 0.23, d); // dark edge round it
        float r = 0.45 + 0.55 * uK; // the ring spreads and fades
        float ring = smoothstep(0.1, 0.03, abs(d - r)) * (1.0 - uK);
        float s = clamp(dot_ * (1.0 - uK * uK * 0.8) + ring * 0.9, 0.0, 1.0);
        vec3 col = mix(uC, vec3(0.8, 1.0, 0.55), dot_ * 0.55 * (1.0 - rim)); // light core, deep green edge and ring
        gl_FragColor = vec4(col, s * 0.95);
      }`,
  });
  const discs = Array.from({ length: MAXR }, () => { const m = new THREE.Mesh(geo, discMat()); m.rotation.x = -Math.PI / 2; m.visible = false; m.renderOrder = 6; m.frustumCulled = false; dyn.add(m); return m; });
  const pings = Array.from({ length: MAXP }, () => { const m = new THREE.Mesh(geo, pingMat()); m.rotation.x = -Math.PI / 2; m.visible = false; m.renderOrder = 7; m.frustumCulled = false; dyn.add(m); return m; });
  // the pings stand in the colour of the enemy: the dot on the ground and a small cone with its tip down above it
  const coneGeo = new THREE.ConeGeometry(1, 2.2, 10); coneGeo.rotateX(Math.PI);
  const cones = Array.from({ length: MAXP }, () => { const m = new THREE.Mesh(coneGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false })); m.visible = false; m.renderOrder = 8; m.frustumCulled = false; dyn.add(m); return m; });
  const foe = new THREE.Color();
  return {
    /** trucks: [{x, y, r, beam, trail}] own radar trucks; list: [{x, y, k}] pings with k = 0 (new) .. 1 (gone). */
    update(trucks, list, now) {
      discs.forEach((m, i) => {
        const t = trucks[i]; m.visible = !!t;
        if (!t) return;
        m.position.copy(f2w(t.x, t.y, 1.9)); m.scale.setScalar(t.r * WS);
        // the field's angle (counted from x towards y) becomes the angle in the disc's own plane: the disc lies flat, its +y points to the field's -y after the rotation
        m.material.uniforms.uA.value = -t.beam; m.material.uniforms.uTrail.value = t.trail;
      });
      foe.set(current.enemy);
      pings.forEach((m, i) => {
        const p = list[i], c = cones[i]; m.visible = !!p; c.visible = !!p;
        if (!p) return;
        m.position.copy(f2w(p.x, p.y, 2.1)); m.scale.setScalar(165 * WS * (0.55 + 0.7 * p.k)); m.material.uniforms.uK.value = p.k; m.material.uniforms.uC.value.set(foe.r, foe.g, foe.b);
        c.position.copy(f2w(p.x, p.y, 2.1)); c.position.y += (62 + 6 * Math.sin(now / 260 + i)) * WS;
        c.scale.set(15 * WS, 15 * WS, 15 * WS); c.material.color.copy(foe); c.material.opacity = 0.9 * (1 - p.k * p.k);
      });
    },
  };
}
