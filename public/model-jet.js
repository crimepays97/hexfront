// model-jet.js - the strike aircraft of the air strike: a twin-engine fighter-bomber in the faceted style of the units
// (docs/packages/welt-stilsprache.md). One mesh for the airframe plus two small glowing nozzles.
// buildJet({ g, mat, S, sh }) adds the model to g (nose towards +x, about 100 units long like the former block model)
// and returns { glow: [mesh, mesh] } so that the caller can let the afterburners flicker.
import * as THREE from 'three';
import { parts, PAL } from './model-parts.js';

const GLASS = '#16242c', NOSE = '#3a4046', UNDER = '#8f989e';
const JET = '#6c767e', JET_D = '#56606a'; // flat grey, the team colour only as marks

export function buildJet({ g: root, mat, S, sh }) {
  const g = new THREE.Group(); g.position.y = 9.5 * S; root.add(g); // the origin lies under the ventral fin, so the model can stand on the ground in the gallery
  const P = parts(S);
  // a cross-section of the fuselage at x: half width hw, belly zb, shoulder zs, spine zt (eight points, flat flanks)
  const sec = (x, hw, zb, zs, zt) => [[0.3, 0], [0.55, 0.03], [0.86, 0.17], [1, 0.36], [1.02, 0.5], [1, 0.66], [0.86, 0.82], [0.6, 0.94], [0.3, 1]].flatMap(([w, h]) => { const z = h < 0.5 ? zb + (zs - zb) * h * 2 * 0.75 : h < 0.66 ? zs * 0.9 : zs + (zt - zs) * (h - 0.66) / 0.34; return [[x, -hw * w, z], [x, hw * w, z]]; });
  const body = [sec(46, 2.6, -2.6, 1.2, 3.2), sec(30, 4.6, -4.2, 2.4, 5.2), sec(8, 6.2, -5.0, 3.0, 6.2), sec(-18, 7.4, -4.8, 3.0, 5.4), sec(-38, 6.6, -3.8, 2.6, 4.2)];
  for (let i = 0; i + 1 < body.length; i++) P.hull([...body[i], ...body[i + 1]], JET);
  P.hull([...sec(46, 2.6, -2.6, 1.2, 3.2), [62, 0, -0.4], [62, 0, 0.5]], NOSE); // radome
  P.tube([62, 0, 0], [68, 0, 0], 0.35, 0.2, PAL.STEEL, 4); // pitot
  P.hull([...sec(8, 5.4, -5.6, -4.6, -4.6), ...sec(-30, 6.4, -5.4, -4.4, -4.4)], UNDER); // light belly panel
  // canopy: a framed bubble of flat panes, the pilot's helmet inside
  P.hull([[36, -1.6, 4.6], [36, 1.6, 4.6], [30, -2.6, 8.2], [30, 2.6, 8.2], [20, -2.8, 9.4], [20, 2.8, 9.4], [10, -2.4, 6.6], [10, 2.4, 6.6], [10, -2.9, 5.6], [10, 2.9, 5.6], [34, -2.6, 4.9], [34, 2.6, 4.9]], GLASS);
  P.box(23, 0, 0.9, 6.0, 5.4, 4.3, JET_D); // canopy bow
  P.hull([[10, -2.6, 6.0], [10, 2.6, 6.0], [2, -2.2, 6.4], [2, 2.2, 6.4], [-14, -1.2, 5.6], [-14, 1.2, 5.6], [10, -2.6, 7.0], [10, 2.6, 7.0]], JET); // spine fairing behind the canopy
  for (const s of [-1, 1]) {
    // intake beside the cockpit: a raked box with a dark mouth and a splitter plate
    P.hull([[24, s * 5.2, -3.6], [24, s * 9.6, -3.2], [24, s * 5.2, 2.4], [24, s * 9.6, 1.8], [0, s * 6.0, -4.4], [0, s * 10.4, -4.0], [0, s * 6.0, 3.0], [0, s * 10.4, 2.6]], JET);
    P.hull([[25.2, s * 5.6, -3.0], [25.2, s * 9.2, -2.7], [25.2, s * 5.6, 1.8], [25.2, s * 9.2, 1.4], [24, s * 5.4, -3.3], [24, s * 9.4, -3.0], [24, s * 5.4, 2.1], [24, s * 9.4, 1.6]], PAL.BLACK);
    // swept wing with a kinked leading edge, thicker at the root; the tip and a stripe in the accent colour
    P.hull([[10, s * 9.6, 0.2], [10, s * 9.6, 1.8], [-26, s * 9.6, -0.2], [-26, s * 9.6, 1.6], [-12, s * 26, 0.5], [-12, s * 26, 1.3], [-26, s * 26, 0.5], [-26, s * 26, 1.2]], JET);
    P.hull([[-12, s * 26, 0.5], [-12, s * 26, 1.3], [-26, s * 26, 0.5], [-26, s * 26, 1.2], [-20, s * 34, 0.7], [-20, s * 34, 1.1], [-27, s * 34, 0.7], [-27, s * 34, 1.1]], sh.C);
    P.hull([[20, s * 9.4, 0.6], [20, s * 9.4, 1.5], [10, s * 9.6, 0.3], [10, s * 9.6, 1.7], [4, s * 12.4, 0.6], [4, s * 12.4, 1.6]], JET_D); // leading-edge extension
    P.box(-27.5, s * 17, 3, 14, 0.5, 0.7, JET_D); // flap
    // tailplane and canted fin with an accent cap
    P.hull([[-28, s * 6.6, 0.6], [-28, s * 6.6, 1.6], [-42, s * 6.6, 0.6], [-42, s * 6.6, 1.5], [-38, s * 17, 0.9], [-38, s * 17, 1.3], [-45, s * 17, 0.9], [-45, s * 17, 1.3]], JET);
    P.hull([[-18, s * 5.0, 4.6], [-18, s * 6.0, 4.6], [-38, s * 5.0, 4.0], [-38, s * 6.0, 4.0], [-32, s * 8.2, 17], [-32, s * 8.8, 17], [-41, s * 8.2, 17], [-41, s * 8.8, 17]], JET);
    P.hull([[-32, s * 8.2, 17], [-32, s * 8.8, 17], [-41, s * 8.2, 17], [-41, s * 8.8, 17], [-34, s * 8.9, 21], [-34, s * 9.4, 21], [-42, s * 8.9, 21], [-42, s * 9.4, 21]], sh.C);
    // engine nozzle: petals as a tapering eight-sided ring, dark inside
    P.tube([-38, s * 3.3, 0.4], [-45, s * 3.3, 0.4], 3.3, 2.5, PAL.GUN, 8);
    P.tube([-45, s * 3.3, 0.4], [-45.4, s * 3.3, 0.4], 2.1, 2.1, PAL.BLACK, 8);
    // stores: a rocket pod on the inner pylon, a missile on the outer one, a rail at the tip
    P.box(-10, s * 15, 9, 0.8, -1.9, 2.2, JET_D);
    P.tube([-18, s * 15, -3.6], [-1, s * 15, -3.6], 1.9, 1.9, PAL.OLIVE_D, 6);
    P.tube([-1, s * 15, -3.6], [1.5, s * 15, -3.6], 1.9, 1.2, PAL.BLACK, 6);
    P.box(-15, s * 22, 7, 0.7, -1.3, 1.9, JET_D);
    P.tube([-24, s * 22, -2.4], [-6, s * 22, -2.4], 0.9, 0.9, PAL.STEEL, 6);
    P.tube([-6, s * 22, -2.4], [-2.5, s * 22, -2.4], 0.9, 0.15, PAL.RUST, 6);
    P.box(-22, s * 22, 3, 3.4, -2.6, 0.4, PAL.STEEL); // missile fins
    P.box(-22, s * 22, 3, 0.4, -4.1, 3.4, PAL.STEEL);
  }
  P.hull([[-30, -1.2, -5.2], [-30, 1.2, -5.2], [-40, -0.4, -5.0], [-40, 0.4, -5.0], [-36, -0.3, -9], [-36, 0.3, -9], [-41, -0.3, -9], [-41, 0.3, -9]], JET_D); // ventral fin
  P.box(-2, 0, 14, 0.9, 6.3, 0.5, sh.C); // stripe along the spine
  // panel lines, lips, petals, antennas, wicks, lights and the gun port
  for (const x of [30, 8, -18]) { const hw = x === 30 ? 4.7 : x === 8 ? 6.35 : 7.5, zt = x === 30 ? 5.3 : x === 8 ? 6.3 : 5.5; P.box(x, 0, 0.3, hw * 0.9, zt - 0.1, 0.2, NOSE); for (const s of [-1, 1]) P.box(x, s * hw, 0.3, 0.2, -2, 4.4, NOSE); }
  for (const s of [-1, 1]) {
    P.tube([25.2, s * 7.4, -0.6], [25.9, s * 7.4, -0.6], 2.5, 2.3, PAL.STEEL, 12); // intake ring
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; P.tube([-42, s * 3.3 + Math.cos(a) * 3.1, 0.4 + Math.sin(a) * 3.1], [-46.4, s * 3.3 + Math.cos(a) * 2.35, 0.4 + Math.sin(a) * 2.35], 0.55, 0.4, i % 2 ? PAL.GUN : PAL.STEEL, 5); }
    for (const [x, y] of [[-27, 20], [-27, 27], [-27.4, 33], [-45.4, 13]]) P.tube([x, s * y, 0.9], [x - 3.4, s * y, 0.9], 0.14, 0.08, NOSE, 4); // static wicks
    P.box(-20, s * 34.3, 3, 0.8, 0.4, 0.9, s > 0 ? '#2a9a4a' : '#c33a2a'); // navigation lights
    for (const x of [-2, -14]) P.box(x, s * 9.95, 5, 0.25, -1.6, 2.2, JET_D); // access hatches
    P.box(4, s * 17, 1, 9, 1.45, 0.25, NOSE); P.box(-14, s * 22, 16, 0.35, 1.3, 0.2, NOSE); // wing panel lines
    // an iron bomb on the middle pylon, fuse and yellow band
    P.box(-12, s * 10.8, 7, 0.7, -5.6, 1.6, JET_D);
    P.tube([-18, s * 10.8, -7.2], [-13, s * 10.8, -7.2], 0.6, 1.8, PAL.OLIVE, 12); P.tube([-13, s * 10.8, -7.2], [-5, s * 10.8, -7.2], 1.8, 1.8, PAL.OLIVE, 12); P.tube([-5, s * 10.8, -7.2], [-1.6, s * 10.8, -7.2], 1.8, 0.5, PAL.OLIVE, 12);
    P.tube([-6.4, s * 10.8, -7.2], [-5.6, s * 10.8, -7.2], 1.86, 1.86, '#d7b32e', 12); P.tube([-1.6, s * 10.8, -7.2], [-0.4, s * 10.8, -7.2], 0.45, 0.25, PAL.STEEL, 8);
    for (const [dy, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) P.hull([[-18, s * 10.8 + dy * 0.6, -7.2 + dz * 0.6], [-16, s * 10.8 + dy * 0.9, -7.2 + dz * 0.9], [-19, s * 10.8 + dy * 2.6, -7.2 + dz * 2.6], [-20, s * 10.8 + dy * 2.6, -7.2 + dz * 2.6], [-17.5, s * 10.8 + dy * 0.6 + 0.15, -7.2 + dz * 0.6 + 0.15]], PAL.OLIVE_D);
    // rockets looking out of the pod
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; P.tube([1.4, s * 15 + Math.cos(a) * 0.85, -3.6 + Math.sin(a) * 0.85], [1.9, s * 15 + Math.cos(a) * 0.85, -3.6 + Math.sin(a) * 0.85], 0.32, 0.32, PAL.STEEL, 6); }
  }
  P.tube([48, -2.9, -0.6], [50.5, -2.9, -0.6], 0.6, 0.6, PAL.BLACK, 8); // gun port
  P.tube([26, 4.6, 3], [44, 5.4, 3.4], 0.4, 0.4, JET_D, 8); P.tube([44, 5.4, 3.4], [49, 5.4, 3.4], 0.55, 0.2, PAL.STEEL, 8); // refuelling probe
  for (const [x, z, h] of [[4, 6.6, 3], [-12, 5.8, 2.4]]) P.hull([[x + 1.2, 0, z], [x - 1.4, 0, z], [x - 1, 0, z + h], [x - 1.9, 0, z + h], [x, 0.25, z], [x, -0.25, z]], NOSE);
  for (const x of [31, 24, 16]) P.box(x, 0, 0.45, x === 16 ? 5.6 : 5.2, x === 24 ? 9.1 : x === 31 ? 7.6 : 8.4, 0.35, JET_D); // canopy frames
  P.flush(g, mat);
  // the afterburners: small bright cones the caller scales to make them flicker
  const hot = new THREE.MeshBasicMaterial({ color: 0xffc070 }), glow = [];
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(2.2 * S, 9 * S, 6), hot);
    m.rotation.z = Math.PI / 2; // the tip points backwards
    m.position.set(-49.5 * S, 0.4 * S, s * 3.3 * S);
    g.add(m); glow.push(m);
  }
  return { glow };
}
