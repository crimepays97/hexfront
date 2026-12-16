// The look of a vehicle that a pioneer of the Freedom Fighters has stood up again (docs/packages/freiheitskaempfer.md): welded and bolted together
// from whatever was lying around. Mismatched plates in primer, rust and olive, tyres hung on as armour, planks tied on top, a crooked pipe and aerial.
// Everything is added to the finished model of the vehicle, sized by its bounding box; the same unit always gets the same junk (seeded by its id).
import * as THREE from 'three';

const PAL = ['#6b4a2a', '#7a7f83', '#556b3a', '#8a3b2a', '#3f5f7a', '#9a8a5a', '#35302c', '#a06a2c'];
const mats = new Map();
const mat = (c) => { let m = mats.get(c); if (!m) { m = new THREE.MeshLambertMaterial({ color: c, flatShading: true }); mats.set(c, m); } return m; };
const rng = (s) => () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);

/** Adds the improvised parts to a vehicle group (built at scale 1, x forward, y up, z right). */
export function improvise(group, seed) {
  const bb = new THREE.Box3().setFromObject(group), sz = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3());
  if (!(sz.x > 0)) return;
  const r = rng((seed | 0) * 2654435761 + 7), add = (m, x, y, z, rx = 0, ry = 0, rz = 0) => { m.position.set(c.x + x, c.y + y, c.z + z); m.rotation.set(rx, ry, rz); m.castShadow = true; group.add(m); return m; };
  const box = (w, h, d, col) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(col));
  const pick = () => PAL[Math.floor(r() * PAL.length)];
  // welded-on plates, every one another colour and a little crooked
  const n = 6 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const side = Math.floor(r() * 4), w = sz.x * (0.2 + r() * 0.22), h = sz.y * (0.18 + r() * 0.22), t = sz.y * 0.05, col = pick(), k = r() - 0.5;
    if (side < 2) add(box(w, h, t, col), k * sz.x * 0.7, (r() - 0.35) * sz.y * 0.5, (side ? 1 : -1) * (sz.z / 2 + t * 0.4), 0, (r() - 0.5) * 0.12, (r() - 0.5) * 0.2); // on the flanks
    else if (side === 2) add(box(w, t, sz.z * (0.3 + r() * 0.3), col), k * sz.x * 0.6, sz.y / 2 + t * 0.4, (r() - 0.5) * sz.z * 0.4, (r() - 0.5) * 0.15, (r() - 0.5) * 0.3, (r() - 0.5) * 0.12); // on the roof
    else add(box(t, h, sz.z * (0.3 + r() * 0.3), col), (r() < 0.5 ? 1 : -1) * (sz.x / 2 + t * 0.4), (r() - 0.4) * sz.y * 0.4, (r() - 0.5) * sz.z * 0.4, (r() - 0.5) * 0.2, 0, (r() - 0.5) * 0.15); // front or rear
  }
  // tyres hung on the flanks as extra armour
  const tyre = new THREE.CylinderGeometry(sz.y * 0.16, sz.y * 0.16, sz.z * 0.07, 12);
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(tyre, mat('#1b1b1b')); add(m, (i % 2 ? 0.22 : -0.18) * sz.x + (r() - 0.5) * sz.x * 0.1, -sz.y * 0.05 + (i > 1 ? sz.y * 0.12 : 0), (i % 2 ? 1 : -1) * (sz.z / 2 + sz.z * 0.04), Math.PI / 2, 0, 0); }
  // planks tied across the roof
  for (let i = 0; i < 3; i++) add(box(sz.x * (0.5 + r() * 0.3), sz.y * 0.04, sz.y * 0.1, '#8a6a3a'), (r() - 0.5) * sz.x * 0.25, sz.y / 2 + sz.y * (0.05 + i * 0.04), (i - 1) * sz.z * 0.22, 0, (r() - 0.5) * 0.5, (r() - 0.5) * 0.1);
  // a crooked exhaust pipe and an aerial with a rag on it
  add(new THREE.Mesh(new THREE.CylinderGeometry(sz.y * 0.04, sz.y * 0.05, sz.y * 0.5, 6), mat('#4a4d50')), -sz.x * 0.38, sz.y * 0.55, sz.z * 0.3, 0, 0, 0.18);
  add(new THREE.Mesh(new THREE.CylinderGeometry(sz.y * 0.012, sz.y * 0.012, sz.y * 0.9, 4), mat('#222')), -sz.x * 0.3, sz.y * 0.7, -sz.z * 0.3, 0, 0, -0.12);
  add(box(sz.x * 0.08, sz.y * 0.01 + 0.01, sz.y * 0.16, '#b3402e'), -sz.x * 0.32, sz.y * 1.1, -sz.z * 0.3, 0, 0, -0.25);
}
