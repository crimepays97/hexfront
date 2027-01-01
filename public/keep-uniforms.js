// keep-uniforms.js - for a material whose own shader step is switched on and off (the surfaces of hq-tex.js, hq-ground.js, hq-fx/glass.js).
// three.js keeps every finished program of a material, but the uniforms only of the one it translated last (WebGLRenderer getProgram, r170). Back at an earlier program it asks
// onBeforeCompile nothing: a picture that only the earlier step had named is missing then, its sampler stays on unit 0 beside another kind of picture, the graphics card refuses the
// drawing, and everything in that material is gone until the page is loaded anew (V817: performance mode -> normal, or a new light while the pictures were still loading: no
// house, no sand, no tree). So: whatever a material was ever given stays with it. Call it last in onBeforeCompile, also where the step is off.
const HAD = new WeakMap(); // material -> all its uniforms so far
export function keepUniforms(m, sh) {
  const had = HAD.get(m); if (had) for (const k in had) if (!(k in sh.uniforms)) sh.uniforms[k] = had[k];
  HAD.set(m, { ...sh.uniforms });
}
