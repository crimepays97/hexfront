// ground-ring.js - range circles on a map with hills (V817): the light and the line of a range were flat and sank into the first slope. On such a map they follow the ground,
// on a flat one everything stays as it was (null is returned). Picture only.
import * as THREE from 'three';
import { terrainH, getRelief } from './terrain.js';

const RINGS = 28, SPOKES = 72, LINE = 144;
/** Heights of a circle round (x, y), above the ground in its middle. ring(k): its radius (0..1). Between two rings no crest may look through: the highest of three places counts. */
function heights(x, y, r, n, spokes, at) {
  const z0 = terrainH(x, y), half = r / n / 2;
  for (let k = 0, i = 0; k <= n; k++) for (let s = 0; s <= spokes; s++, i++) {
    const a = (s / spokes) * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), q = (k / n) * r, h = (v) => terrainH(x + c * v, y - d * v); // the disc lies on its back: its y runs against that of the field
    at(i, (Math.max(h(q), h(Math.max(0, q - half)), h(Math.min(r, q + half))) - z0) / r);
  }
}
/** The disc of a range for the mesh m (scaled by r, turned onto its back): its own shape laid over the hills, or null on flat ground. */
export function hugDisc(m, x, y, r) {
  const f = getRelief(); if (!f || !(r > 0)) return null;
  const u = (m.userData.hug ??= { key: '', f: null, g: null });
  if (!u.g) {
    const p = [], ix = []; for (let k = 0; k <= RINGS; k++) for (let s = 0; s <= SPOKES; s++) { const a = (s / SPOKES) * Math.PI * 2; p.push((Math.cos(a) * k) / RINGS, (Math.sin(a) * k) / RINGS, 0); }
    for (let k = 0; k < RINGS; k++) for (let s = 0; s < SPOKES; s++) { const a = k * (SPOKES + 1) + s, b = a + SPOKES + 1; ix.push(a, b, b + 1, a, b + 1, a + 1); }
    u.g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); u.g.setIndex(ix); u.g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3);
  }
  const key = Math.round(x) + ',' + Math.round(y) + ',' + r;
  if (u.key !== key || u.f !== f) { u.key = key; u.f = f; const a = u.g.attributes.position; heights(x, y, r, RINGS, SPOKES, (i, h) => { a.array[i * 3 + 2] = h; }); a.needsUpdate = true; }
  return u.g;
}
/** The line round a range for the line m (in world size, unit: one field unit), or null on flat ground. */
export function hugLine(m, x, y, r, unit) {
  const f = getRelief(); if (!f || !(r > 0)) return null;
  const u = (m.userData.hug ??= { key: '', f: null, g: null }); u.g ??= new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(LINE * 3), 3)).setAttribute('lineDistance', new THREE.Float32BufferAttribute(new Float32Array(LINE), 1));
  const key = Math.round(x) + ',' + Math.round(y) + ',' + r;
  if (u.key !== key || u.f !== f) {
    u.key = key; u.f = f; const p = u.g.attributes.position, d = u.g.attributes.lineDistance, z0 = terrainH(x, y); let way = 0;
    for (let i = 0; i < LINE; i++) {
      const a = (i / LINE) * Math.PI * 2, c = Math.cos(a) * r, s = Math.sin(a) * r; p.setXYZ(i, c * unit, (terrainH(x + c, y + s) - z0) * unit, s * unit);
      if (i) way += Math.hypot(p.getX(i) - p.getX(i - 1), p.getY(i) - p.getY(i - 1), p.getZ(i) - p.getZ(i - 1)); d.setX(i, way);
    }
    p.needsUpdate = d.needsUpdate = true; u.g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3 * r * unit);
  }
  return u.g;
}
