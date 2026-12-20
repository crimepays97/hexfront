// far-batch.js - vehicles that are small on the screen are drawn in batches (Ben 21.12.2026: "Instanzierung").
// Problem: every vehicle was its own handful of draw calls (about 40 % of the frame with 400 vehicles was draw-call overhead: programs, uniforms, buffers).
// Idea: all vehicles of one kind and one team share the same parts (geometry and material per part). In the far stage the parts stand still relative to the
// vehicle, so one InstancedMesh per part draws every such vehicle with a single call. The vehicle's own meshes are hidden while it is in a batch.
// Looks only. A vehicle that fades (unitFade), is selected, has a part with several materials or a skinned part is left to the normal path.
// API: const fb = createFarBatch(scene);  fb.run(list)  (list = entries of unitMap that are far this frame; all others go back to their own meshes)
//      fb.stats() = { batches, instances }
import * as THREE from 'three';

const _m = new THREE.Matrix4(), _w = new THREE.Matrix4(), _inv = new THREE.Matrix4();

export function createFarBatch(scene) {
  const root = new THREE.Group(); root.name = 'far-batches';
  scene.add(root);
  const batches = new Map(); // key (kind + part index) -> { mesh: InstancedMesh, n }
  let on = new Set(); // entries whose own meshes are hidden at the moment

  /** The parts of one vehicle: every plain mesh with its matrix relative to the vehicle's group; null when the vehicle cannot be batched. */
  function partsOf(e) {
    if (e.farParts !== undefined) return e.farParts;
    const g = e.group; g.updateMatrixWorld(true); _inv.copy(g.matrixWorld).invert();
    const parts = []; let ok = true;
    g.traverse((o) => {
      if (!ok || o === g) return;
      if (o.isSkinnedMesh || o.isSprite || o.isLine || o.isPoints || o.isLight) { if (o.isSkinnedMesh || o.isLight) ok = false; return; }
      if (!o.isMesh) return;
      if (Array.isArray(o.material) || !o.material) { ok = false; return; }
      if (o.userData && o.userData.noFar) { ok = false; return; }
      let vis = true; for (let p = o; p && p !== g; p = p.parent) if (!p.visible) vis = false;
      if (!vis) return;
      parts.push({ mesh: o, rel: new THREE.Matrix4().multiplyMatrices(_inv, o.matrixWorld), inst: o.isInstancedMesh ? o.instanceMatrix.array.slice(0, o.count * 16) : null, n: o.isInstancedMesh ? o.count : 1 });
    });
    e.farParts = ok && parts.length ? parts : null;
    return e.farParts;
  }

  function batchFor(key, part) {
    let b = batches.get(key);
    if (!b) {
      const src = part.mesh;
      b = { cap: 0, n: 0, src, mesh: null };
      batches.set(key, b);
    }
    return b;
  }
  function grow(b, need) {
    if (b.mesh && need <= b.cap) return;
    const cap = Math.max(16, Math.ceil(need * 1.5 / 16) * 16), src = b.src;
    const m = new THREE.InstancedMesh(src.geometry, src.material, cap);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false; m.castShadow = src.isInstancedMesh ? false : src.castShadow; m.receiveShadow = src.receiveShadow; m.renderOrder = src.renderOrder;
    m.count = 0; m.matrixAutoUpdate = false;
    if (b.mesh) { root.remove(b.mesh); b.mesh.dispose(); }
    root.add(m); b.mesh = m; b.cap = cap;
  }

  function run(list) {
    const now = new Set();
    // 1. count the instances of every batch
    for (const b of batches.values()) b.n = 0;
    const take = [];
    for (const e of list) {
      if (e.fm || e.farBad) continue;
      const parts = partsOf(e); if (!parts) { e.farBad = true; continue; }
      take.push(e);
      for (let i = 0; i < parts.length; i++) { const p = parts[i], b = batchFor(e.k + (e.en ? 'e' : 'm') + '#' + i, p); b.n += p.n; }
    }
    for (const b of batches.values()) { if (b.n > 0) grow(b, b.n); }
    // 2. write the matrices
    for (const b of batches.values()) b.w = 0;
    for (const e of take) {
      const g = e.group; g.updateMatrix();
      _w.multiplyMatrices(g.parent.matrixWorld, g.matrix);
      const parts = e.farParts;
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i], b = batches.get(e.k + (e.en ? 'e' : 'm') + '#' + i), arr = b.mesh.instanceMatrix.array;
        if (p.inst) { _inv.multiplyMatrices(_w, p.rel); for (let k = 0; k < p.n; k++) { _m.fromArray(p.inst, k * 16).premultiply(_inv); _m.toArray(arr, (b.w++) * 16); } }
        else { _m.multiplyMatrices(_w, p.rel); _m.toArray(arr, (b.w++) * 16); }
      }
      if (!e.farOn) { e.farOn = true; g.visible = false; }
      now.add(e);
    }
    for (const b of batches.values()) if (b.mesh) { b.mesh.count = b.w; b.mesh.visible = b.w > 0; b.mesh.instanceMatrix.needsUpdate = b.w > 0; }
    // 3. whoever was in a batch before and is not now draws with its own meshes again
    for (const e of on) if (!now.has(e) && e.farOn) { e.farOn = false; e.group.visible = true; }
    on = now;
  }
  return { run, stats: () => ({ batches: batches.size, instances: [...batches.values()].reduce((s, b) => s + b.w, 0) }), root };
}
