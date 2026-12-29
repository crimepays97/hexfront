// far-batch.js - vehicles that are small on the screen are drawn in batches (Ben 21.12.2026: "Instanzierung").
// Problem: every vehicle was its own handful of draw calls and its own scene-graph walk (draw-call overhead was about 40 % of the frame with 400 vehicles).
// Idea: all vehicles of one kind and one team look the same from afar (the parts stand still in the far stage). The first one of a kind is baked into a
// template: all its parts with the same material are merged into ONE geometry (wheels and track links of an InstancedMesh included). Every far vehicle of that kind
// is then one instance per material, drawn by one InstancedMesh per material. The vehicle's own group is hidden and its subtree no longer updates its matrices
// (matrixWorldAutoUpdate false) until it is near again.
// Looks only. A vehicle that fades (unitFade), is selected, has a part with several materials or a skinned part is left to the normal path.
// API: const fb = createFarBatch(scene);  fb.run(list)  (list = unitMap entries that are far this frame; every other one goes back to its own meshes)
//      fb.stats() = { batches, instances };  userData.noFar = true on a mesh keeps its vehicle out of the batches.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const _m = new THREE.Matrix4(), _w = new THREE.Matrix4(), _inv = new THREE.Matrix4(), _r = new THREE.Matrix4();

export function createFarBatch(scene) {
  const root = new THREE.Group(); root.name = 'far-batches';
  scene.add(root);
  const templates = new Map(); // kind + team -> [{ mesh: InstancedMesh, cap, w }] | null (cannot be batched)
  let on = new Set(); // entries whose own meshes are hidden at the moment

  /** Bakes the vehicle into one geometry per material (relative to its group). Returns null when something cannot be batched. */
  function bake(e) {
    const g = e.group; g.updateMatrixWorld(true); _inv.copy(g.matrixWorld).invert();
    const by = new Map(); let ok = true;
    g.traverse((o) => {
      if (!ok || o === g) return;
      if (o.isSkinnedMesh || o.isLight) { ok = false; return; }
      if (!o.isMesh) return;
      if (Array.isArray(o.material) || !o.material || (o.userData && o.userData.noFar)) { ok = false; return; }
      for (let p = o; p && p !== g; p = p.parent) if (!p.visible) return;
      const key = o.material.uuid + '|' + o.castShadow + '|' + o.receiveShadow + '|' + o.renderOrder + '|' + (o.isInstancedMesh ? 'i' : '');
      let s = by.get(key); if (!s) by.set(key, (s = { material: o.material, cast: o.isInstancedMesh ? false : o.castShadow, recv: o.receiveShadow, ro: o.renderOrder, list: [] }));
      const rel = new THREE.Matrix4().multiplyMatrices(_inv, o.matrixWorld);
      if (o.isInstancedMesh) { for (let k = 0; k < o.count; k++) { o.getMatrixAt(k, _m); s.list.push([o.geometry, new THREE.Matrix4().multiplyMatrices(rel, _m)]); } }
      else s.list.push([o.geometry, rel]);
    });
    if (!ok || !by.size) return null;
    const parts = [];
    for (const s of by.values()) {
      const nonIdx = s.list.some(([geo]) => !geo.index), geos = s.list.map(([geo, mx]) => { let c = geo.clone(); if (nonIdx && c.index) c = c.toNonIndexed(); c.applyMatrix4(mx); return c; });
      const merged = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
      if (!merged) return null;
      const mesh = new THREE.InstancedMesh(merged, s.material, 16);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.castShadow = s.cast; mesh.receiveShadow = s.recv; mesh.renderOrder = s.ro;
      mesh.count = 0; mesh.matrixAutoUpdate = false; mesh.visible = false;
      root.add(mesh);
      mesh.userData.team = g.userData.team; parts.push({ mesh, cap: 16, w: 0 });
    }
    return parts;
  }
  function grow(p, need) {
    if (need <= p.cap) return;
    const cap = Math.ceil(need * 1.5 / 16) * 16, old = p.mesh, m = new THREE.InstancedMesh(old.geometry, old.material, cap);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = old.castShadow; m.receiveShadow = old.receiveShadow; m.renderOrder = old.renderOrder;
    m.count = 0; m.matrixAutoUpdate = false; m.visible = false; m.userData.team = old.userData.team;
    root.remove(old); old.dispose(); root.add(m); p.mesh = m; p.cap = cap;
  }

  function run(list) {
    const now = new Set(), take = [], counts = new Map();
    for (const e of list) {
      if (e.fm || e.farBad) continue;
      const key = e.k + (e.en ? 'e' : 'm');
      let t = templates.get(key);
      if (t === undefined) { t = bake(e); templates.set(key, t); }
      if (!t) { e.farBad = true; continue; }
      e.farT = t; take.push(e); counts.set(t, (counts.get(t) || 0) + 1);
    }
    for (const [t, n] of counts) for (const p of t) { grow(p, n); p.w = 0; }
    for (const t of templates.values()) if (t && !counts.has(t)) for (const p of t) { p.w = 0; }
    for (const e of take) {
      const g = e.group; g.updateMatrix();
      _w.multiplyMatrices(g.parent.matrixWorld, g.matrix);
      for (const p of e.farT) _w.toArray(p.mesh.instanceMatrix.array, (p.w++) * 16);
      if (!e.farOn) { e.farOn = true; g.visible = false; g.matrixWorldAutoUpdate = false; } // its subtree rests: no matrices, no draw
      now.add(e);
    }
    for (const t of templates.values()) if (t) for (const p of t) { p.mesh.count = p.w; p.mesh.visible = p.w > 0; if (p.w > 0) p.mesh.instanceMatrix.needsUpdate = true; }
    for (const e of on) if (!now.has(e) && e.farOn) { e.farOn = false; e.group.visible = true; e.group.matrixWorldAutoUpdate = true; e.group.updateMatrixWorld(true); }
    on = now;
  }
  // Soldiers in the far stage: each one shows ONE baked mesh (fmesh, model-soldier.js farPose) whose geometry changes with his step. Men that show the same baked
  // pose with the same material are drawn as instances of that geometry: one draw call for all of them.
  const sol = new Map(); // geometry + material + shadow -> { mesh, cap, w }
  let solOn = new Set();
  function runSoldiers(list) {
    const now = new Set(), counts = new Map();
    for (const e of list) { const f = e.dyn.fmesh; if (!f || e.fm) continue; const k = f.geometry.uuid + f.material.uuid + (f.castShadow ? 's' : ''); counts.set(k, (counts.get(k) || 0) + 1); }
    for (const [k, n] of counts) {
      let b = sol.get(k);
      if (!b) { const e0 = list.find((e) => e.dyn.fmesh && e.dyn.fmesh.geometry.uuid + e.dyn.fmesh.material.uuid + (e.dyn.fmesh.castShadow ? 's' : '') === k), f = e0.dyn.fmesh; b = { cap: 0, w: 0, mesh: null, f, team: e0.group.userData.team }; sol.set(k, b); }
      if (n > b.cap) {
        const cap = Math.ceil(n * 1.5 / 8) * 8, f = b.f, m = new THREE.InstancedMesh(f.geometry, f.material, cap);
        m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = f.castShadow; m.receiveShadow = f.receiveShadow; m.matrixAutoUpdate = false; m.userData.team = b.team;
        if (b.mesh) { root.remove(b.mesh); b.mesh.dispose(); } root.add(m); b.mesh = m; b.cap = cap;
      }
    }
    for (const b of sol.values()) b.w = 0;
    for (const e of list) {
      const f = e.dyn.fmesh; if (!f || e.fm) continue;
      const b = sol.get(f.geometry.uuid + f.material.uuid + (f.castShadow ? 's' : '')), g = e.group;
      g.updateMatrix(); f.updateMatrix(); _w.multiplyMatrices(g.parent.matrixWorld, g.matrix); _w.multiply(f.matrix); // (his host is the unit group itself)
      _w.toArray(b.mesh.instanceMatrix.array, (b.w++) * 16);
      if (!e.solOn) { e.solOn = true; f.visible = false; } else if (f.visible) f.visible = false; // fmesh can be rebuilt by the model: keep it hidden
      now.add(e);
    }
    for (const b of sol.values()) if (b.mesh) { b.mesh.count = b.w; b.mesh.visible = b.w > 0; if (b.w > 0) b.mesh.instanceMatrix.needsUpdate = true; }
    for (const e of solOn) if (!now.has(e) && e.solOn) { e.solOn = false; if (e.dyn.fmesh) e.dyn.fmesh.visible = true; }
    solOn = now;
  }
  return { run, runSoldiers, stats: () => { let batches = 0, instances = 0; for (const t of templates.values()) if (t) for (const p of t) { batches++; instances += p.w; } return { batches, instances }; }, root };
}
