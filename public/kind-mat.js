// kind-mat.js - per-kind copies of a material (see below).
// One copy of a material per kind of mesh that draws it (instanced / skinned). three.js sorts by material and then by depth, so a material shared by
// plain, instanced and skinned meshes is drawn in mixed order and the shader program has to be picked again at every change (measured 16.12.2026:
// getParameters 28 % of the CPU time of a frame with 150 units). Uniforms stay shared, so the look is the same.
import * as THREE from 'three';
import { skinCopy } from './unit-skin.js';
// The shadow pass of three.js (r170) draws every object with ONE depth material, so a change plain -> skinned -> instanced picks the shader program
// again (measured 16.12.2026: 211 changes and 10 % of the CPU time per frame). One depth material per kind of mesh avoids it.
const depthMats = {};
export function depthMat(kind) { return depthMats[kind] ??= new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); }
/** Gives a skinned or instanced mesh its own material and its own depth material. */
export function forKind(mesh, kind) { mesh.material = kindMat(mesh.material, kind); mesh.customDepthMaterial = depthMat(kind); return mesh; }
const kindMats = new Map();
export function kindMat(m, kind) {
  if (!m || Array.isArray(m)) return m;
  let k = kindMats.get(m); if (!k) kindMats.set(m, k = {});
  if (!k[kind]) { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; skinCopy(m, c); k[kind] = c; }
  return k[kind];
}
