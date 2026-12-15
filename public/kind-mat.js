// kind-mat.js - per-kind copies of a material (see below).
// One copy of a material per kind of mesh that draws it (instanced / skinned). three.js sorts by material and then by depth, so a material shared by
// plain, instanced and skinned meshes is drawn in mixed order and the shader program has to be picked again at every change (measured 16.12.2026:
// getParameters 28 % of the CPU time of a frame with 150 units). Uniforms stay shared, so the look is the same.
const kindMats = new Map();
export function kindMat(m, kind) {
  if (!m || Array.isArray(m)) return m;
  let k = kindMats.get(m); if (!k) kindMats.set(m, k = {});
  if (!k[kind]) { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; k[kind] = c; }
  return k[kind];
}
