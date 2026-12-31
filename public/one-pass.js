// one-pass.js - see-through parts that are drawn from both sides in ONE go (looks only, performance).
// three.js draws a see-through, double-sided part twice (back faces, then front faces) and checks its shader program anew before each of the
// two, in every picture: a helicopter's rotor blur alone was three such parts. For a part of one colour that writes no depth the two ways
// give exactly the same picture (the same colour over itself, in either order), and a flat shape has no "behind" at all.
import * as THREE from 'three';

const FLAT = new Set(['PlaneGeometry', 'CircleGeometry', 'RingGeometry']);
/** Under root: every material for which one pass shows the same picture as two gets it. Call once after a model is built. */
export function onePass(root) {
  root?.traverse?.((o) => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m || !m.transparent || m.side !== THREE.DoubleSide || m.forceSinglePass) continue;
      if (FLAT.has(o.geometry?.type) || (!m.depthWrite && !m.map && !m.alphaMap && !m.vertexColors && !o.instanceColor)) m.forceSinglePass = true;
    }
  });
}
