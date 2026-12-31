// wreck-bake.js - a wreck lies still, so it is drawn as a few merged meshes instead of one mesh per part (Ben 22.12.2026, Paket performance-grafik).
// Problem: buildWreck() returns the whole vehicle model (about 21 meshes, each its own draw call, twice in the shadow pass, each with its own matrix walk), 60 s long, up to 100 at a time.
// Idea: merge all parts of a wreck that share a material into ONE geometry (the pose is baked in), so a wreck costs 3-5 draw calls. Looks the same.
// The structure render3d.js / wreck-fall.js rely on stays: wreck.children[0] = the burnt body, wreck.children[1] = the torn plates (wreck-fall.js shows them only after the hit).
// Own geometries (the merged ones) are listed in wreck.userData.own; freeOwned() releases them when the wreck is removed. Shared geometries and materials are never disposed.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const _inv = new THREE.Matrix4(), _rel = new THREE.Matrix4(), _m = new THREE.Matrix4();

// Merges every mesh below `roots` (matrices taken relative to `frame`) into one mesh per material; returns { group, own } or null when nothing can be merged.
function bakeParts(frame, roots) {
  const by = new Map(), left = [];
  const take = (o) => {
    if (o.visible === false) return;
    if (o.isMesh) {
      const m = o.material;
      const loose = Array.isArray(m) || !m || o.isSkinnedMesh || m.map || m.vertexColors || (o.isInstancedMesh && o.instanceColor) || !o.geometry.attributes.position;
      if (loose) { left.push(o); return; }
      const key = m.uuid + '|' + o.castShadow + '|' + o.receiveShadow;
      let s = by.get(key); if (!s) by.set(key, (s = { material: m, cast: o.castShadow, recv: o.receiveShadow, list: [] }));
      _rel.multiplyMatrices(_inv, o.matrixWorld);
      if (o.isInstancedMesh) for (let k = 0; k < o.count; k++) { o.getMatrixAt(k, _m); s.list.push([o.geometry, new THREE.Matrix4().multiplyMatrices(_rel, _m)]); }
      else s.list.push([o.geometry, _rel.clone()]);
      return;
    }
    if (o.isLight) return;
    for (const c of o.children) take(c);
  };
  for (const r of roots) take(r);
  if (!by.size && !left.length) return null;
  const group = new THREE.Group(), own = [];
  for (const s of by.values()) {
    const geos = s.list.map(([geo, mx]) => {
      let g = new THREE.BufferGeometry().copy(geo);
      if (g.index) g = g.toNonIndexed();
      for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n); // flat Lambert colours: positions and normals are all that is drawn
      if (!g.attributes.normal) g.computeVertexNormals();
      g.applyMatrix4(mx);
      if (mx.determinant() < 0) { // a mirrored part: three.js flips the winding per object, a merged mesh cannot, so flip it here
        for (const a of [g.attributes.position, g.attributes.normal]) { const arr = a.array, n = a.itemSize * 3; for (let i = 0; i + n <= arr.length; i += n) for (let k = 0; k < a.itemSize; k++) { const t = arr[i + a.itemSize + k]; arr[i + a.itemSize + k] = arr[i + 2 * a.itemSize + k]; arr[i + 2 * a.itemSize + k] = t; } }
      }
      return g;
    });
    const merged = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
    if (!merged) { for (const g of geos) g.dispose(); return null; }
    const mesh = new THREE.Mesh(merged, s.material);
    mesh.castShadow = s.cast; mesh.receiveShadow = s.recv;
    mesh.matrixAutoUpdate = false; // never moves relative to its wreck
    group.add(mesh); own.push(merged);
  }
  for (const o of left) { // anything that cannot be merged keeps its own mesh, at the place it had
    const c = o.clone(false); c.matrixAutoUpdate = true;
    _rel.multiplyMatrices(_inv, o.matrixWorld); _rel.decompose(c.position, c.quaternion, c.scale);
    group.add(c);
  }
  return { group, own };
}

/** Bakes a freshly built wreck (identity transform, not yet in the scene). Returns the same group; on any problem the wreck stays as it was.
 *  split: true for a wreck that falls from the air (wreck-fall.js hides its plates until the hit): body and plates stay two groups. Otherwise everything becomes one group. */
export function bakeWreck(wreck, split = false) {
  try {
    if (wreck.userData.baked || wreck.children.length < 1) return wreck;
    wreck.updateMatrixWorld(true); _inv.copy(wreck.matrixWorld).invert();
    const parts = split ? [wreck.children[0]] : wreck.children.slice(), plates = split ? wreck.children.slice(1) : [];
    const a = bakeParts(wreck, parts), b = plates.length ? bakeParts(wreck, plates) : null;
    if (!a || (plates.length && !b)) { if (a) for (const g of a.own) g.dispose(); if (b) for (const g of b.own) g.dispose(); return wreck; }
    const old = wreck.children.slice(); for (const o of old) { wreck.remove(o); o.traverse(release); } // a wreck that was drawn in parts (death-fx.js) gives them back
    wreck.add(a.group); if (b) wreck.add(b.group);
    wreck.userData.baked = true; wreck.userData.own = [...a.own, ...(b ? b.own : [])];
    wreck.updateMatrixWorld(true);
    return wreck;
  } catch (e) { return wreck; }
}

// What a part holds on the graphics card. A geometry that a living figure shares is simply sent there again with its next picture.
const release = (o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); };

/** Releases what a wreck (or a scar) holds: its merged geometries and whatever was never merged. Safe to call twice. */
export function freeOwned(group) {
  group.traverse((o) => { release(o); const own = o.userData && o.userData.own; if (own) { for (const g of own) g.dispose(); o.userData.own = null; } });
}
