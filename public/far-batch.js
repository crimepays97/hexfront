// far-batch.js - vehicles that are small on the screen are drawn in batches (Ben 21.12.2026: "Instanzierung").
// Problem: every vehicle was its own handful of draw calls and its own scene-graph walk (draw-call overhead was about 40 % of the frame with 400 vehicles).
// Idea: all vehicles of one kind and one team look the same from afar (the parts stand still in the far stage). The first one of a kind is baked into a
// template: all its parts with the same material are merged into ONE geometry (wheels and track links of an InstancedMesh included). Every far vehicle of that kind
// is then one instance per material, drawn by one InstancedMesh per material. The vehicle's own group is hidden and its subtree no longer updates its matrices
// (matrixWorldAutoUpdate false) until it is near again.
// Looks only. A vehicle that fades (unitFade), is selected, has a part with several materials or a skinned part is left to the normal path.
// Triangles (Bene 02.01.2027): a batch starts with every triangle of the near model; meanwhile far-worker.js makes simpler shapes of it, one for each size on the screen (far-simple.js),
// and the batch goes over to them. No worker in this browser, or an error in it: everything stays as it was. ?nosimple switches it off (to compare).
// API: const fb = createFarBatch(scene, { len, high });  fb.run(list)  (list = unitMap entries that are far this frame; every other one goes back to its own meshes)
//      fb.stats() = { batches, instances };  userData.noFar = true on a mesh keeps its vehicle out of the batches.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { stageOf, STAGES, MEN, CELL } from './far-simple.js';

const PLAIN = typeof location !== 'undefined' && /[?&]nosimple\b/.test(location.search), asked = new Map(); let worker = null, broken = PLAIN, nextId = 1;
const drop = function () { this.array = null; }; // on the graphics card they are enough (a lost card loads the page anew)
/** Asks for simpler shapes of `geo`; then(list of geometries, one for each of `cells`, or null when it stays as it is). */
function slimmer(geo, cells, both, then) {
  const a = geo.attributes; if (broken || Object.values(a).some((q) => q.isInterleavedBufferAttribute || !q.array)) { then(null); return; }
  if (!worker) {
    try { worker = new Worker(new URL('./far-worker.js', import.meta.url), { type: 'module' }); } catch { broken = true; then(null); return; }
    worker.onmessage = ({ data: { id, sets } }) => { const q = asked.get(id); asked.delete(id); q?.(sets); };
    worker.onerror = (e) => { e.preventDefault?.(); console.warn('far shapes: ' + (e.message || 'worker')); broken = true; worker = null; for (const q of asked.values()) q(null); asked.clear(); };
  }
  const id = nextId++, norm = Object.fromEntries(Object.entries(a).map(([k, q]) => [k, q.normalized]));
  asked.set(id, (sets) => then(sets && sets.map((r) => { const g = new THREE.BufferGeometry(); for (const k in r.attrs) g.setAttribute(k, new THREE.BufferAttribute(r.attrs[k].array, r.attrs[k].size, norm[k])); g.setIndex(new THREE.BufferAttribute(r.index, 1)); g.computeBoundingBox(); g.computeBoundingSphere(); /* three.js asks for them when it draws: after drop() it is too late */ for (const k in g.attributes) g.attributes[k].onUpload(drop); g.index.onUpload(drop); return g; })));
  worker.postMessage({ id, attrs: Object.fromEntries(Object.entries(a).map(([k, q]) => [k, { array: q.array, size: q.itemSize }])), index: geo.index?.array ?? null, cells, both });
}

const _m = new THREE.Matrix4(), _w = new THREE.Matrix4(), _inv = new THREE.Matrix4(), _r = new THREE.Matrix4();

export function createFarBatch(scene, { len = 0, high = 0 } = {}) { // in the units of its group: how long the vehicle is that e.px was measured for, how high the man
  const root = new THREE.Group(); root.name = 'far-batches';
  scene.add(root);
  const templates = new Map(); // kind + team -> sets of [{ mesh: InstancedMesh, cap, w }], one set a stage (a single one until the simpler shapes are there) | null (cannot be batched)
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
    const parts = [], t = [parts];
    for (const s of by.values()) {
      const nonIdx = s.list.some(([geo]) => !geo.index), geos = s.list.map(([geo, mx]) => { let c = geo.clone(); if (nonIdx && c.index) c = c.toNonIndexed(); c.applyMatrix4(mx); return c; });
      const merged = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
      if (!merged) return null;
      s.list = null; parts.push(part(merged, s, g.userData.team)); // (the single parts belong to the unit, not to the batch)
    }
    if (len) { // (the copies for the worker are made here, by the browser)
      const done = new Array(parts.length); let left = parts.length;
      parts.forEach((p, i) => slimmer(p.mesh.geometry, STAGES.map((px) => (len / px) * CELL), p.s.material.side !== THREE.FrontSide || p.s.material.transparent, (gs) => { done[i] = gs; if (!--left && done.some(Boolean)) t.next = done; }));
    }
    return t;
  }
  function part(geo, s, team) {
    const mesh = new THREE.InstancedMesh(geo, s.material, 16);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.castShadow = s.cast; mesh.receiveShadow = s.recv; mesh.renderOrder = s.ro;
    mesh.count = 0; mesh.matrixAutoUpdate = false; mesh.visible = false; mesh.userData.team = team;
    root.add(mesh); return { mesh, cap: 16, w: 0, s };
  }
  /** The simpler shapes of a kind have come: one set of drawings a stage takes the place of the first one. */
  function swap(t) {
    const old = t[0], next = t.next; t.next = null;
    t.splice(0, 1, ...STAGES.map((_, k) => old.map((p, i) => part(next[i]?.[k] ?? p.mesh.geometry, p.s, p.mesh.userData.team))));
    old.forEach((p, i) => { root.remove(p.mesh); p.mesh.dispose(); if (next[i]) p.mesh.geometry.dispose(); });
  }
  function grow(p, need) {
    if (need <= p.cap) return;
    const cap = Math.ceil(need * 1.5 / 16) * 16, old = p.mesh, m = new THREE.InstancedMesh(old.geometry, old.material, cap);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = old.castShadow; m.receiveShadow = old.receiveShadow; m.renderOrder = old.renderOrder;
    m.count = 0; m.matrixAutoUpdate = false; m.visible = false; m.userData.team = old.userData.team;
    root.remove(old); old.dispose(); root.add(m); p.mesh = m; p.cap = cap;
  }

  function run(list) {
    const now = new Set(), take = [], counts = new Map(); let baked = false;
    for (const t of templates.values()) if (t?.next) { swap(t); break; }
    for (const e of list) {
      if (e.fm || e.farBad) continue;
      const key = e.k + (e.en ? 'e' : 'm');
      let t = templates.get(key);
      if (t === undefined) { if (baked) continue; /* one new kind a picture, the others show their own parts until then: no hitch */ baked = true; t = bake(e); templates.set(key, t); }
      if (!t) { e.farBad = true; continue; }
      e.farS = t.length > 1 ? stageOf(e.px ?? 1e9, e.farS) : 0; const set = t[e.farS];
      e.farT = set; take.push(e); counts.set(set, (counts.get(set) || 0) + 1);
    }
    for (const [t, n] of counts) for (const p of t) { grow(p, n); p.w = 0; }
    for (const t of templates.values()) if (t) for (const set of t) if (!counts.has(set)) for (const p of set) p.w = 0;
    for (const e of take) {
      const g = e.group; g.updateMatrix();
      _w.multiplyMatrices(g.parent.matrixWorld, g.matrix);
      for (const p of e.farT) _w.toArray(p.mesh.instanceMatrix.array, (p.w++) * 16);
      if (!e.farOn) { e.farOn = true; g.visible = false; g.matrixWorldAutoUpdate = false; } // its subtree rests: no matrices, no draw
      now.add(e);
    }
    for (const t of templates.values()) if (t) for (const set of t) for (const p of set) { p.mesh.count = p.w; p.mesh.visible = p.w > 0; if (p.w > 0) p.mesh.instanceMatrix.needsUpdate = true; }
    for (const e of on) if (!now.has(e) && e.farOn) { e.farOn = false; e.group.visible = true; e.group.matrixWorldAutoUpdate = true; e.group.updateMatrixWorld(true); }
    on = now;
  }
  // Soldiers in the far stage: each one shows ONE baked mesh (fmesh, model-soldier.js farPose) whose geometry changes with his step. Men that show the same baked
  // pose with the same material are drawn as instances of that geometry: one draw call for all of them.
  const slimMen = new WeakMap(); // baked pose -> its simpler shapes, one a stage | 0 (asked for, or it stays as it is)
  /** The shape of a man for his size on the screen. The pose is baked once for all men of his kind and stays the property of model-soldier.js. */
  function manShape(e, geo) {
    let l = slimMen.get(geo); if (l === undefined) { slimMen.set(geo, (l = 0)); if (high) slimmer(geo, MEN.map((px) => (high / px) * CELL), false, (gs) => { if (gs) { slimMen.set(geo, gs); geo.dispose(); } }); } // (off the graphics card; should it be drawn by itself again, it goes back there)
    e.farS = stageOf(e.px ?? 1e9, e.farS, MEN); return l ? l[e.farS] : geo;
  }
  const sol = new Map(); // geometry + material + shadow -> { mesh, cap, w }
  let solOn = new Set();
  function runSoldiers(list) {
    const now = new Set(), counts = new Map();
    for (const e of list) { const f = e.dyn.fmesh; if (!f || e.fm) continue; const g = (e.manG = manShape(e, f.geometry)), k = (e.manK = g.uuid + f.material.uuid + (f.castShadow ? 's' : '')), c = counts.get(k); if (c) c.n++; else counts.set(k, { n: 1, e }); }
    for (const [k, { n, e: e0 }] of counts) {
      let b = sol.get(k);
      if (!b) { const f = e0.dyn.fmesh; b = { cap: 0, w: 0, mesh: null, f: { geometry: e0.manG, material: f.material, castShadow: f.castShadow, receiveShadow: f.receiveShadow }, team: e0.group.userData.team }; sol.set(k, b); }
      if (n > b.cap) {
        const cap = Math.ceil(n * 1.5 / 8) * 8, f = b.f, m = new THREE.InstancedMesh(f.geometry, f.material, cap);
        m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = f.castShadow; m.receiveShadow = f.receiveShadow; m.matrixAutoUpdate = false; m.userData.team = b.team;
        if (b.mesh) { root.remove(b.mesh); b.mesh.dispose(); } root.add(m); b.mesh = m; b.cap = cap;
      }
    }
    for (const b of sol.values()) b.w = 0;
    for (const e of list) {
      const f = e.dyn.fmesh; if (!f || e.fm) continue;
      const b = sol.get(e.manK), g = e.group;
      g.updateMatrix(); f.updateMatrix(); _w.multiplyMatrices(g.parent.matrixWorld, g.matrix); _w.multiply(f.matrix); // (his host is the unit group itself)
      _w.toArray(b.mesh.instanceMatrix.array, (b.w++) * 16);
      if (!e.solOn) { e.solOn = true; f.visible = false; } else if (f.visible) f.visible = false; // fmesh can be rebuilt by the model: keep it hidden
      now.add(e);
    }
    for (const b of sol.values()) if (b.mesh) { b.mesh.count = b.w; b.mesh.visible = b.w > 0; if (b.w > 0) b.mesh.instanceMatrix.needsUpdate = true; }
    for (const e of solOn) if (!now.has(e) && e.solOn) { e.solOn = false; if (e.dyn.fmesh) e.dyn.fmesh.visible = true; }
    solOn = now;
  }
  return { run, runSoldiers, stats: () => { let batches = 0, instances = 0; for (const t of templates.values()) if (t) for (const set of t) for (const p of set) { if (p.w) batches++; instances += p.w; } return { batches, instances }; }, root };
}
