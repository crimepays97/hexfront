// relief-drape.js - lays flat things (roads, paving, crossings) onto the heights of a map (map-height.js): their triangles are cut small enough
// and every corner is lifted to the ground under it. Picture only.
import * as THREE from 'three';

/** A copy of the shape with no triangle longer than `step` in the plane of the ground (x, z), every corner lifted by lift(x, y, z) in the shape's own units.
 *  All numbers of a corner lie side by side in one list, a triangle is three places in it (as in map-models.js `sliced`). */
export function draped(src, step, lift) {
  const g = src.index ? src.toNonIndexed() : src, names = Object.keys(g.attributes), list = names.map((k) => g.attributes[k]), count = g.attributes.position.count;
  const W = list.reduce((s, a) => s + a.itemSize, 0), X = list.slice(0, names.indexOf('position')).reduce((s, a) => s + a.itemSize, 0);
  let pool = new Float32Array(Math.max(1, count) * W * 4), used = 0;
  const room = () => { if ((used + 1) * W > pool.length) { const more = new Float32Array(pool.length * 2); more.set(pool); pool = more; } return used++; };
  for (let i = 0; i < count; i++) { let o = room() * W; for (const a of list) for (let c = 0; c < a.itemSize; c++) pool[o++] = a.getComponent(i, c); }
  const mid = (p, q) => { const v = room(); for (let k = 0; k < W; k++) pool[v * W + k] = (pool[p * W + k] + pool[q * W + k]) / 2; return v; };
  const far = (p, q) => Math.hypot(pool[p * W + X] - pool[q * W + X], pool[p * W + X + 2] - pool[q * W + X + 2]);
  const done = [];
  const cut = (a, b, c, deep) => {
    const ab = far(a, b), bc = far(b, c), ca = far(c, a), m = Math.max(ab, bc, ca);
    if (m <= step || deep > 12) { done.push(a, b, c); return; }
    if (m === ab) { const d = mid(a, b); cut(a, d, c, deep + 1); cut(d, b, c, deep + 1); } else if (m === bc) { const d = mid(b, c); cut(a, b, d, deep + 1); cut(a, d, c, deep + 1); } else { const d = mid(c, a); cut(a, b, d, deep + 1); cut(d, b, c, deep + 1); }
  };
  for (let i = 0; i + 2 < count; i += 3) cut(i, i + 1, i + 2, 0);
  for (let v = 0; v < used; v++) { const o = v * W + X; pool[o + 1] += lift(pool[o], pool[o + 1], pool[o + 2]); }
  const made = new THREE.BufferGeometry(); let from = 0;
  names.forEach((k, n) => {
    const size = list[n].itemSize, out = new list[n].array.constructor(done.length * size), whole = !(out instanceof Float32Array); // marks of the material stay whole numbers
    for (let i = 0; i < done.length; i++) for (let c = 0; c < size; c++) { const v = pool[done[i] * W + from + c]; out[i * size + c] = whole ? Math.round(v) : v; }
    made.setAttribute(k, new THREE.BufferAttribute(out, size, list[n].normalized)); from += size;
  });
  if (g !== src) g.dispose();
  made.computeBoundingBox(); made.computeBoundingSphere();
  return made;
}

const V = new THREE.Vector3(), REL = new THREE.Matrix4(), INV = new THREE.Matrix4(), BOX = new THREE.Box3();
const WARN = new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 });
/** Lays every mesh under `obj` onto the ground. root: the group the map hangs in; toField(x, z) -> [field x, field y] of a place in `root`; h(x, y): height of the ground in field units;
 *  unit: one field unit in `root`; step: longest triangle in field units. The meshes must have been built for flat ground (height 0) and stand upright (turned round the vertical only).
 *  Meshes over ground of height 0 stay as they are. The new shapes are the mesh's own (userData.own).
 *  bad(x, y): is this place of the field to be marked (the editor: too steep for vehicles)? Those triangles get a red skin (a child of the mesh, userData.mark). */
export function drapeAll(obj, root, toField, h, unit, step, bad = null) {
  root.updateWorldMatrix(true, false); INV.copy(root.matrixWorld).invert();
  const todo = []; obj.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !o.userData.mark && o.geometry?.attributes.position?.count) todo.push(o); }); // a shape without corners has an endless box
  for (const o of todo) {
    o.updateWorldMatrix(true, false); const rel = REL.copy(INV).multiply(o.matrixWorld).clone();
    const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); BOX.copy(g.boundingBox).applyMatrix4(rel);
    const [x0, y0] = toField(BOX.min.x, BOX.min.z), [x1, y1] = toField(BOX.max.x, BOX.max.z); let even = true;
    for (let y = Math.min(y0, y1); y <= Math.max(y0, y1) + step && even; y += step) for (let x = Math.min(x0, x1); x <= Math.max(x0, x1) + step; x += step) if (h(x, y) !== 0) { even = false; break; }
    if (even) continue;
    const made = draped(g, step * unit, (x, y, z) => { V.set(x, y, z).applyMatrix4(rel); const [fx, fy] = toField(V.x, V.z); return h(fx, fy) * unit; });
    if (o.userData.own) g.dispose(); o.geometry = made; o.userData.own = true; if (made.attributes.normal) made.computeVertexNormals();
    if (!bad) continue;
    const p = made.attributes.position, red = [], is = (i) => { V.fromBufferAttribute(p, i).applyMatrix4(rel); const [fx, fy] = toField(V.x, V.z); return bad(fx, fy); };
    for (let i = 0; i + 2 < p.count; i += 3) if (is(i) || is(i + 1) || is(i + 2)) for (let k = 0; k < 3; k++) { V.fromBufferAttribute(p, i + k); red.push(V.x, V.y, V.z); }
    if (red.length) { const m = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(red, 3)), WARN); m.userData.mark = m.userData.own = true; m.renderOrder = 4; o.add(m); }
  }
}
