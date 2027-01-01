// relief-drape.js - lays flat things (roads, paving, crossings) onto the heights of a map (map-height.js): their triangles are cut small enough
// and every corner is lifted to the ground under it. Picture only.
import * as THREE from 'three';

/** A copy of the shape with no triangle longer than `step` in the plane of the ground (x, z), every corner lifted by lift(x, y, z) in the shape's own units.
 *  Where the ground is one plane a triangle stays whole (V817: even ground and straight slopes were cut into bits of 25 units all the same). room: how far the
 *  plane of a whole triangle may lie below and above the true heights, in the shape's units.
 *  All numbers of a corner lie side by side in one list, a triangle is three places in it (as in map-models.js `sliced`). */
export function draped(src, step, lift, room = [0, 0]) {
  const g = src.index ? src.toNonIndexed() : src, names = Object.keys(g.attributes), list = names.map((k) => g.attributes[k]), count = g.attributes.position.count;
  const W = list.reduce((s, a) => s + a.itemSize, 0), X = list.slice(0, names.indexOf('position')).reduce((s, a) => s + a.itemSize, 0);
  let pool = new Float32Array(Math.max(1, count) * W * 4), used = 0;
  const next = () => { if ((used + 1) * W > pool.length) { const more = new Float32Array(pool.length * 2); more.set(pool); pool = more; } return used++; };
  for (let i = 0; i < count; i++) { let o = next() * W; for (const a of list) for (let c = 0; c < a.itemSize; c++) pool[o++] = a.getComponent(i, c); }
  const mid = (p, q) => { const v = next(); for (let k = 0; k < W; k++) pool[v * W + k] = (pool[p * W + k] + pool[q * W + k]) / 2; return v; };
  const far = (p, q) => Math.hypot(pool[p * W + X] - pool[q * W + X], pool[p * W + X + 2] - pool[q * W + X + 2]);
  const done = [], up = []; // up: the lift of a corner, asked once
  const liftOf = (v) => up[v] ?? (up[v] = lift(pool[v * W + X], pool[v * W + X + 1], pool[v * W + X + 2]));
  /** Is the ground under this triangle a plane? Looked at as closely as it would be cut. */
  const even = (a, b, c, m) => {
    const n = Math.ceil(m / step), la = liftOf(a), lb = liftOf(b), lc = liftOf(c), A = a * W + X, B = b * W + X, C = c * W + X;
    for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) {
      const p = i / n, q = j / n, r = 1 - p - q, d = la * p + lb * q + lc * r - lift(pool[A] * p + pool[B] * q + pool[C] * r, pool[A + 1] * p + pool[B + 1] * q + pool[C + 1] * r, pool[A + 2] * p + pool[B + 2] * q + pool[C + 2] * r);
      if (d < -room[0] - 1e-7 || d > room[1] + 1e-7) return false;
    }
    return true;
  };
  const cut = (a, b, c, deep) => {
    const ab = far(a, b), bc = far(b, c), ca = far(c, a), m = Math.max(ab, bc, ca);
    if (m <= step || deep > 12 || even(a, b, c, m)) { done.push(a, b, c); return; }
    if (m === ab) { const d = mid(a, b); cut(a, d, c, deep + 1); cut(d, b, c, deep + 1); } else if (m === bc) { const d = mid(b, c); cut(a, b, d, deep + 1); cut(a, d, c, deep + 1); } else { const d = mid(c, a); cut(a, b, d, deep + 1); cut(d, b, c, deep + 1); }
  };
  for (let i = 0; i + 2 < count; i += 3) cut(i, i + 1, i + 2, 0);
  for (let v = 0; v < used; v++) { const o = v * W + X; pool[o + 1] += liftOf(v); }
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
/** What drapeAll() made last time: shape -> place -> { the made shape, its red skin }. turn(f) before each pass, f: the heights (map-height.js heightField): other heights, and nothing
 *  of it holds any more; what one pass did not use is gone after the next. */
export const drapeMemo = () => ({ old: new Map(), now: new Map(), z: null, cols: 0,
  turn(f) { const z = f?.z, same = !!z && this.cols === f.cols && this.z?.length === z.length && z.every((v, i) => v === this.z[i]); this.old = same ? this.now : new Map(); this.now = new Map(); if (!same) { this.z = z ? z.slice() : null; this.cols = f?.cols ?? 0; } } });
/** Lays every mesh under `obj` onto the ground. root: the group the map hangs in; toField(x, z) -> [field x, field y] of a place in `root`; h(x, y): height of the ground in field units;
 *  unit: one field unit in `root`; step: longest triangle in field units. The meshes must have been built for flat ground (height 0) and stand upright (turned round the vertical only).
 *  Meshes over ground of height 0 stay as they are. The new shapes are the mesh's own (userData.own).
 *  room: how far a triangle that is left whole may lie off the ground (field units); the lines of a road lie only 0.12 above its tar, so next to nothing there.
 *  memo: a drapeMemo(): a shape laid at the same place over the same heights as last time is taken again (the editor lays all roads anew after each stroke).
 *  bad(x, y): is this place of the field to be marked (the editor: too steep for vehicles)? Those triangles get a red skin (a child of the mesh, userData.mark). */
export function drapeAll(obj, root, toField, h, unit, step, bad = null, room = 0.02, memo = null) {
  root.updateWorldMatrix(true, false); INV.copy(root.matrixWorld).invert();
  const todo = []; obj.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !o.userData.mark && o.geometry?.attributes.position?.count) todo.push(o); }); // a shape without corners has an endless box
  for (const o of todo) {
    o.updateWorldMatrix(true, false); const rel = REL.copy(INV).multiply(o.matrixWorld).clone();
    const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); BOX.copy(g.boundingBox).applyMatrix4(rel);
    const [x0, y0] = toField(BOX.min.x, BOX.min.z), [x1, y1] = toField(BOX.max.x, BOX.max.z);     const skin = (pts) => { if (!pts) return; const m = new THREE.Mesh(pts, WARN); m.userData.mark = m.userData.own = true; m.renderOrder = 4; o.add(m); };
    const at = memo && !o.userData.own ? rel.elements.map((v) => Math.round(v * 1e5)).join() : ''; // (a mesh with a shape of its own is built anew each time)
    const had = at && (memo.now.get(g)?.get(at) ?? memo.old.get(g)?.get(at)), note = (e) => { if (at) (memo.now.get(g) ?? memo.now.set(g, new Map()).get(g)).set(at, e); };
    if (had) { note(had); if (had.made) { o.geometry = had.made; o.userData.own = true; skin(had.red); } continue; }
    let even = true;
    for (let y = Math.min(y0, y1); y <= Math.max(y0, y1) + step && even; y += step) for (let x = Math.min(x0, x1); x <= Math.max(x0, x1) + step; x += step) if (h(x, y) !== 0) { even = false; break; }
    if (even) { note({ made: null }); continue; }
    const made = draped(g, step * unit, (x, y, z) => { V.set(x, y, z).applyMatrix4(rel); const [fx, fy] = toField(V.x, V.z); return h(fx, fy) * unit; }, [Math.min(room, 0.05) * unit, room * unit]);
    if (o.userData.own) g.dispose(); o.geometry = made; o.userData.own = true; if (made.attributes.normal) made.computeVertexNormals();
    if (!bad) { note({ made, red: null }); continue; }
    const p = made.attributes.position, red = [], is = (i) => { V.fromBufferAttribute(p, i).applyMatrix4(rel); const [fx, fy] = toField(V.x, V.z); return bad(fx, fy); };
    for (let i = 0; i + 2 < p.count; i += 3) if (is(i) || is(i + 1) || is(i + 2)) for (let k = 0; k < 3; k++) { V.fromBufferAttribute(p, i + k); red.push(V.x, V.y, V.z); }
    const pts = red.length ? new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(red, 3)) : null; note({ made, red: pts }); skin(pts);
  }
}
