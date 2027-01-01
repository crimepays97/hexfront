// model-frame.js - how far a camera has to stand from a model that turns before it, so that nothing of it is ever cut off (Bene 01.01.2027). Pure numbers and the points of a model; only looks.

/** Every visible point of a model in the pose it has now, as [distance from the upright axis through (cx, cz), height], added to `out`. */
export function ringsOf(root, cx, cz, out = []) {
  const v = root.position.clone(), one = root.matrixWorld.clone(); // (a vector and a matrix of three.js, without loading it: the tests have none)
  const walk = (o) => {
    if (!o.visible) return;
    const p = o.geometry?.attributes?.position;
    if (p && (o.isMesh || o.isLine || o.isPoints) && !(o.material && !Array.isArray(o.material) && (o.material.visible === false || o.material.opacity === 0))) {
      const range = o.geometry.drawRange, ix = o.geometry.index, all = (ix ?? p).count, from = range.start, to = Math.min(all, range.start + range.count);
      for (let c = 0; c < (o.isInstancedMesh ? o.count : 1); c++) {
        if (o.isInstancedMesh) o.getMatrixAt(c, one);
        for (let n = from; n < to; n++) {
          const i = ix ? ix.getX(n) : n;
          if (o.isSkinnedMesh) o.getVertexPosition(i, v); else v.fromBufferAttribute(p, i);
          if (o.isInstancedMesh) v.applyMatrix4(one);
          v.applyMatrix4(o.matrixWorld);
          out.push(Math.hypot(v.x - cx, v.z - cz), v.y);
        }
      }
    }
    for (const k of o.children) walk(k);
  };
  walk(root);
  return out;
}

/** Far fewer points that say the same: in each of `n` layers of height only the widest distance, at the lowest and at the highest point of the layer (never too small). */
export function slim(rings, n = 96) {
  let lo = Infinity, hi = -Infinity; for (let i = 1; i < rings.length; i += 2) { lo = Math.min(lo, rings[i]); hi = Math.max(hi, rings[i]); }
  const q = new Float64Array(n).fill(-1), a = new Float64Array(n).fill(Infinity), b = new Float64Array(n).fill(-Infinity), out = [];
  for (let i = 0; i < rings.length; i += 2) { const h = rings[i + 1], k = Math.min(n - 1, Math.floor(((h - lo) / (hi - lo || 1)) * n)); q[k] = Math.max(q[k], rings[i]); a[k] = Math.min(a[k], h); b[k] = Math.max(b[k], h); }
  for (let k = 0; k < n; k++) if (q[k] >= 0) out.push(q[k], a[k], q[k], b[k]);
  return out;
}

/** The camera looks down by `tilt` (radians) at the height y on the axis and goes round it. rings: from ringsOf; ty, tx: tangent of half the picture, upright and across; room: the part of the picture the
 *  model may fill. -> { dist, y }: the smallest distance at which every point stays in the picture at every angle, and the height to look at so that as much air is over the model as under it. */
export function frameOf(rings, tilt, ty, tx, room = 0.92) {
  const c = Math.cos(tilt), s = Math.sin(tilt), y1 = 1 / (ty * room), x1 = Math.hypot(1 / (tx * room), c);
  let lo = Infinity, hi = -Infinity; for (let i = 1; i < rings.length; i += 2) { if (rings[i] < lo) lo = rings[i]; if (rings[i] > hi) hi = rings[i]; }
  if (!(hi >= lo)) return { dist: 1, y: 0 };
  // a point at the distance r goes round: toward the camera r cos(a) c + h s, up h c - r cos(a) s, across r sin(a)
  const need = (at) => { let top = 0, low = 0, side = 0; for (let i = 0; i < rings.length; i += 2) { const q = rings[i], h = rings[i + 1] - at, base = h * s; top = Math.max(top, base + h * c * y1 + q * Math.abs(c - s * y1)); low = Math.max(low, base - h * c * y1 + q * (c + s * y1)); side = Math.max(side, base + q * x1); } return [top, low, side]; };
  let a = lo, b = hi; for (let n = 0; n < 14; n++) { const m = (a + b) / 2, [top, low] = need(m); if (top > low) a = m; else b = m; }
  const y = (a + b) / 2;
  return { dist: Math.max(...need(y)), y };
}
