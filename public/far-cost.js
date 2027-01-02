// far-cost.js - what the picture saves on things that are far away (V725). Looks only. The time of a picture is mostly the number of its
// drawings, not of its triangles: in the overview every house was one, and one more for its shadow, and so was every bolt of the bases.
//  townBlocks: the far shapes of the houses of a neighbourhood as ONE drawing, as long as none of them is close enough for its fine shape
//  trimFar:    what is only a few pixels high throws no shadow, nor does what lies well outside the picture (the shadow map covers the whole field); what is smaller than two pixels is not drawn
import * as THREE from 'three';

const GRID = [5, 3], GONE = 0;

/** items: { c: the house, hb: its LOD (0 fine, 1 simple) }. frame() after the houses were updated; off() shows every house by itself again (analysis view, taking the town down). */
export function townBlocks(items, root) {
  const all = items.filter((it) => it.hb.isLOD && it.hb.levels.length === 2), blocks = [];
  if (all.length) {
    const xs = all.map((it) => it.hb.position.x), zs = all.map((it) => it.hb.position.z), x0 = Math.min(...xs), z0 = Math.min(...zs), w = Math.max(...xs) - x0 + 1e-6, d = Math.max(...zs) - z0 + 1e-6, by = new Map();
    for (const it of all) { const key = Math.floor(((it.hb.position.x - x0) / w) * GRID[0]) + ':' + Math.floor(((it.hb.position.z - z0) / d) * GRID[1]) + ':' + it.hb.levels[1].object.material.uuid; (by.get(key) ?? by.set(key, []).get(key)).push(it); }
    for (const list of by.values()) blocks.push({ list, m: null, at: [], stands: [] });
  }
  const far = (it) => it.hb.levels[1].object, near = (it) => it.hb.levels[0].object;
  /** The places of the corners of house i of a block; gone: all in one point, so nothing of it is drawn. */
  function place(b, i, on) {
    const p = far(b.list[i]).geometry.attributes.position, out = b.m.geometry.attributes.position, o = b.list[i].hb.position, at = b.at[i] * 3;
    if (on) for (let v = 0, a = p.array; v < a.length; v += 3) { out.array[at + v] = a[v] + o.x; out.array[at + v + 1] = a[v + 1] + o.y; out.array[at + v + 2] = a[v + 2] + o.z; } else out.array.fill(0, at, at + p.array.length);
    b.stands[i] = on; out.addUpdateRange(at, p.array.length); out.needsUpdate = true;
  }
  function build(b) {
    let n = 0; const gs = b.list.map((it) => far(it).geometry); b.at = gs.map((g) => { const at = n; n += g.attributes.position.count; return at; });
    const g = new THREE.BufferGeometry(), windy = gs.some((q) => q.attributes.aWind), N = new Int8Array(n * 4), C = new Float32Array(n * 3), MT = new Uint8Array(n), LY = new Uint8Array(n), W = windy ? new Float32Array(n * 2) : null;
    gs.forEach((q, i) => { const a = q.attributes, at = b.at[i]; N.set(a.normal.data.array, at * 4); C.set(a.color.array, at * 3); MT.set(a.aMat.array, at); LY.set(a.aLay.array, at); if (a.aWind) W.set(a.aWind.array, at * 2); });
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(N, 4), 3, 0, true));
    g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aMat', new THREE.BufferAttribute(MT, 1)); g.setAttribute('aLay', new THREE.BufferAttribute(LY, 1)); if (W) g.setAttribute('aWind', new THREE.BufferAttribute(W, 2));
    const drop = function () { this.array = null; }; for (const k in g.attributes) if (k !== 'position') (g.attributes[k].data ?? g.attributes[k]).onUpload(drop); // on the graphics card they are enough (a lost card loads the page anew)
    b.m = new THREE.Mesh(g, far(b.list[0]).material); b.m.castShadow = b.m.receiveShadow = true; b.m.visible = false; b.m.userData.sim = b.m.userData.block = true; // block: flat-view.js draws it in white; sim-view.js: no lines, no other material; it draws the houses themselves
    b.list.forEach((_, i) => place(b, i, true)); g.computeBoundingSphere(); g.computeBoundingBox(); root.add(b.m);
  }
  const alone = (b) => { if (b.m) b.m.visible = false; for (const it of b.list) far(it).layers.mask = 1; };
  return {
    frame() {
      let built = false;
      for (const b of blocks) {
        let on = b.list.every((it) => it.c.dead || !near(it).visible); // the stage three chose for the last picture
        if (on && !b.m) { if (built) on = false; else { build(b); built = true; } } // one a picture: no hitch
        if (!on) { if (!b.m || b.m.visible) alone(b); continue; }
        b.list.forEach((it, i) => { const stands = !it.c.dead; if (stands !== b.stands[i]) place(b, i, stands); far(it).layers.mask = stands ? GONE : 1; });
        b.m.visible = true;
      }
    },
    off() { for (const b of blocks) alone(b); },
    dispose() { for (const b of blocks) { alone(b); if (b.m) { root.remove(b.m); b.m.geometry.dispose(); b.m = null; } } },
  };
}

/** Everything under `group` that never moves as one drawing per material (V817: the roads and junctions of Citadel were 300 drawings, of 15 materials). Takes the group's children out;
 *  `free(mesh)`: does its shape belong to this mesh alone? The new shapes are the meshes' own (userData.own). */
export function joinStill(group, free) {
  group.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(group.matrixWorld).invert(), by = new Map(), at = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3();
  group.traverse((o) => {
    if (!o.isMesh) return; const a = o.geometry.attributes, key = [o.material.uuid, o.receiveShadow, o.castShadow, o.renderOrder, ...Object.keys(a).sort().map((k) => k + a[k].itemSize)].join();
    (by.get(key) ?? by.set(key, []).get(key)).push(o);
  });
  const made = [];
  for (const list of by.values()) {
    const gs = list.map((o) => (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry)), g = new THREE.BufferGeometry(), n = gs.reduce((s, q) => s + q.attributes.position.count, 0);
    for (const [name, a0] of Object.entries(gs[0].attributes)) {
      const size = a0.itemSize, same = gs.every((q) => q.attributes[name].array.constructor === a0.array.constructor && q.attributes[name].normalized === a0.normalized && !q.attributes[name].isInterleavedBufferAttribute), out = new THREE.BufferAttribute(new (same ? a0.array.constructor : Float32Array)(n * size), size, same && a0.normalized); let i = 0;
      gs.forEach((q, k) => {
        const a = q.attributes[name]; if (same) out.array.set(a.array.subarray(0, a.count * size), i * size); else for (let c = 0; c < a.count; c++) for (let e = 0; e < size; e++) out.setComponent(i + c, e, a.getComponent(c, e));
        if (name === 'position' || name === 'normal') { at.multiplyMatrices(inv, list[k].matrixWorld); nm.getNormalMatrix(at); for (let c = 0; c < a.count; c++) { v.fromBufferAttribute(out, i + c); if (name === 'position') v.applyMatrix4(at); else v.applyNormalMatrix(nm); out.setXYZ(i + c, v.x, v.y, v.z); } }
        i += a.count;
      });
      g.setAttribute(name, out);
    }
    g.computeBoundingBox(); g.computeBoundingSphere();
    const o = new THREE.Mesh(g, list[0].material); o.receiveShadow = list[0].receiveShadow; o.castShadow = list[0].castShadow; o.renderOrder = list[0].renderOrder; o.userData.own = true; made.push(o);
    gs.forEach((q, k) => { if (q !== list[k].geometry) q.dispose(); if (free(list[k])) list[k].geometry.dispose(); });
  }
  group.clear(); if (made.length) group.add(...made);
}

const _c = new THREE.Vector3(), _w = new THREE.Vector3(), _s = new THREE.Sphere(), _f = new THREE.Frustum(), _m = new THREE.Matrix4(), SHADE = 9, SEEN = 1.6;
const ROUND = 1.6; // world units (a house is about 0.3 high) round the picture that keep their shadows: long evening shadows reach in, and the camera moves on before the next look
/** Before a round of trimFar: what the camera sees now. */
export function lookFrom(camera) { _f.setFromProjectionMatrix(_m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); }
const inPicture = (centre, r) => { _s.center.copy(centre); _s.radius = r + ROUND; return _f.intersectsSphere(_s); };
/** Was this mesh in the picture at the last lookFrom, with r world units to spare? (for work that only shows there: the flags of the bases, base-anim.js) */
export function inSight(mesh, r = 0) { const e = mesh.matrixWorld.elements; return inPicture(_w.set(e[12], e[13], e[14]), r); }
/** Every few pictures over a part of the scene that stands still. px1: how many pixels (CSS) a thing of one unit is high at distance 1. Of the houses (LOD) only whether they are in the picture.
 *  hide: true (the bases) what is smaller than two pixels is not drawn; 'kinds' (a drawn map) a whole kind of scenery of which no piece is that large (V817). */
export function trimFar(o, camera, px1, hide = false) {
  const kinds = hide === 'kinds';
  if (!o.visible) return;
  if (o.isLOD) { const on = inPicture(_w.setFromMatrixPosition(o.matrixWorld), 0.5); for (const l of o.levels) l.object.castShadow = on; return; }
  if (o.isMesh && o.userData.shade === undefined) o.userData.shade = o.castShadow;
  if (o.isMesh && (o.userData.shade || (hide && kinds === !!o.isInstancedMesh))) {
    const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
    const r = g.boundingSphere.radius, s = o.matrixWorld.getMaxScaleOnAxis(); let px = 0, seen = !o.isInstancedMesh;
    if (o.isInstancedMesh) {
      const a = o.instanceMatrix.array; _c.copy(camera.position); o.worldToLocal(_c);
      for (let i = 0, e = o.count * 16; i < e; i += 16) { const k = Math.sqrt(Math.max(a[i] * a[i] + a[i + 1] * a[i + 1] + a[i + 2] * a[i + 2], a[i + 4] * a[i + 4] + a[i + 5] * a[i + 5] + a[i + 6] * a[i + 6], a[i + 8] * a[i + 8] + a[i + 9] * a[i + 9] + a[i + 10] * a[i + 10])), ex = a[i + 12] - _c.x, ey = a[i + 13] - _c.y, ez = a[i + 14] - _c.z; px = Math.max(px, (2 * r * k * px1) / Math.max(0.01, Math.sqrt(ex * ex + ey * ey + ez * ez) - r * k)); if (!seen) seen = inPicture(_w.set(a[i + 12], a[i + 13], a[i + 14]).applyMatrix4(o.matrixWorld), r * k * s); }
    } else { _w.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld); px = (2 * r * s * px1) / Math.max(0.01, _w.distanceTo(camera.position) - r * s); seen = inPicture(_w, r * s); }
    const lim = o.userData.parked ? 26 : SHADE; // the units standing about in the bases are the finest bodies of the picture
    if (o.userData.shade) o.castShadow = seen && px > (o.castShadow ? lim : lim * 1.15);
    const low = o.userData.low; if (low) { const near = px > (o.layers.mask ? 64 : 72); o.layers.mask = near ? 1 : GONE; low.layers.mask = near ? GONE : 1; low.castShadow = o.castShadow; } // the men standing about in a base: from afar their plain bodies (base-units.js), as render3d.js does with the units (TF_NEAR)
    if (kinds && o.isInstancedMesh) o.layers.mask = px > (o.layers.mask ? SEEN : SEEN * 1.15) ? 1 : GONE;
    if (hide && !kinds && !o.isInstancedMesh && !o.children.length && !o.userData.bone) o.layers.mask = px > SEEN ? 1 : GONE; // (a bone of a skinned figure stays out: its body is drawn, models3d.js skinify. Until V789 every walking man of a base was drawn twice.)
  }
  for (const k of o.children) trimFar(k, camera, px1, hide);
}

/** A big drawing that never moves, cut into squares of `size` (the mesh's own units): one drawing a square, so the squares the camera does not see are left out (V846: the joined roads
 *  and the painted ground of Citadel were each one drawing over the whole map, 1.8 million triangles in every picture however near the camera stood). Only the direct children of `group`
 *  that are plain meshes of at least `min` triangles without an index; a triangle goes to the square of its middle. The first square stays the mesh itself, the others hang under it
 *  (so whoever removes or frees the mesh takes them along). Every square has its own numbers: nothing is shared. */
export function tileStill(group, size, min = 100000) {
  for (const o of [...group.children]) {
    const g = o.geometry, p = g?.attributes.position;
    if (!o.isMesh || o.isInstancedMesh || o.userData.tiled || Array.isArray(o.material) || !p || g.index || g.userData.runs || p.count < min * 3 || Object.keys(g.morphAttributes).length) continue;
    const names = Object.keys(g.attributes); if (names.some((k) => g.attributes[k].isInterleavedBufferAttribute || g.attributes[k].count !== p.count)) continue;
    const n = p.count / 3, by = new Map(), a = p.array;
    for (let t = 0; t < n; t++) { const i = t * 9, k = Math.floor((a[i] + a[i + 3] + a[i + 6]) / 3 / size) + ',' + Math.floor((a[i + 2] + a[i + 5] + a[i + 8]) / 3 / size); (by.get(k) ?? by.set(k, []).get(k)).push(t); }
    if (by.size < 2) continue;
    const made = [...by.values()].map((list) => {
      const q = new THREE.BufferGeometry();
      for (const k of names) { const src = g.attributes[k], w = src.itemSize * 3, out = new src.array.constructor(list.length * w); list.forEach((t, j) => out.set(src.array.subarray(t * w, t * w + w), j * w)); q.setAttribute(k, new THREE.BufferAttribute(out, src.itemSize, src.normalized)); }
      q.computeBoundingBox(); q.computeBoundingSphere(); return q;
    });
    const first = made[0], rest = made.slice(1);
    if (o.userData.own) g.dispose(); o.geometry = first; o.userData.own = o.userData.tiled = true;
    for (const q of rest) { const m = new THREE.Mesh(q, o.material); m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; m.renderOrder = o.renderOrder; m.customDepthMaterial = o.customDepthMaterial; m.userData.own = m.userData.tiled = true; o.add(m); }
  }
}
