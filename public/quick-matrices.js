// quick-matrices.js - the places of all parts of the scene, worked out only where something changed (Bene 24.12.2026).
// Problem: three.js composes and multiplies the matrix of every object in every frame, hidden or resting ones too. With 400 units that are 10.000
// objects and was the largest single cost of a frame (about 30 %). `matrixWorldAutoUpdate = false` does not help: three r170 still walks and computes the children.
// Idea: quickMatrices(scene) gives the scene a walk of its own that
//   - does not go below a hidden object (a hidden group is worked out itself, the rest is caught up in the frame in which it shows again),
//   - does not go below a hidden subtree that rests (matrixWorldAutoUpdate false, far-batch.js),
//   - composes a matrix only when position, turn or size differ from the ones it was made of, and multiplies only when it or a parent changed.
// The matrices of everything that is drawn are the very same numbers as before. Looks and rules do not change.
// Rule for new code: of a HIDDEN part, and below a hidden group, `matrix` and `matrixWorld` may be old. Read places with getWorldPosition/localToWorld or call updateWorldMatrix(true, false) first.
// ?slowmat=1 goes back to the walk of three.js (to compare).
import * as THREE from 'three';

const P = THREE.Object3D.prototype, slow = P.updateMatrixWorld, skinned = THREE.SkinnedMesh.prototype.updateMatrixWorld;

/** The position, turn and size `matrix` was last made of; kept by updateMatrix itself, so that every other caller of it keeps them right too. */
class Made { constructor() { this.x = this.y = this.z = this.a = this.b = this.c = this.d = this.u = this.v = this.w = NaN; this.parent = undefined; this.late = false; } }

P.updateMatrix = function () {
  const p = this.position, q = this.quaternion, s = this.scale, m = this._made ??= new Made();
  m.x = p.x; m.y = p.y; m.z = p.z; m.a = q._x; m.b = q._y; m.c = q._z; m.d = q._w; m.u = s.x; m.v = s.y; m.w = s.z;
  this.matrix.compose(p, q, s); this.matrixWorldNeedsUpdate = true;
};

/** world = a x b for matrices whose last row is 0 0 0 1 (all that are made of position, turn and size): the same numbers as multiplyMatrices, fewer steps. */
function times(a, b, t) {
  const a0 = a[0], a1 = a[1], a2 = a[2], a4 = a[4], a5 = a[5], a6 = a[6], a8 = a[8], a9 = a[9], a10 = a[10];
  let x = b[0], y = b[1], z = b[2]; t[0] = a0 * x + a4 * y + a8 * z; t[1] = a1 * x + a5 * y + a9 * z; t[2] = a2 * x + a6 * y + a10 * z; t[3] = 0;
  x = b[4]; y = b[5]; z = b[6]; t[4] = a0 * x + a4 * y + a8 * z; t[5] = a1 * x + a5 * y + a9 * z; t[6] = a2 * x + a6 * y + a10 * z; t[7] = 0;
  x = b[8]; y = b[9]; z = b[10]; t[8] = a0 * x + a4 * y + a8 * z; t[9] = a1 * x + a5 * y + a9 * z; t[10] = a2 * x + a6 * y + a10 * z; t[11] = 0;
  x = b[12]; y = b[13]; z = b[14]; t[12] = a0 * x + a4 * y + a8 * z + a[12]; t[13] = a1 * x + a5 * y + a9 * z + a[13]; t[14] = a2 * x + a6 * y + a10 * z + a[14]; t[15] = 1;
}

function walk(o, force, keep, root) {
  const own = root ? slow : o.updateMatrixWorld, kids = o.children;
  if (own !== slow && own !== skinned) { o.updateMatrixWorld(force); return; } // an object with a walk of its own (camera, light helper)
  let m = o._made;
  if (!o.visible && !keep && !kids.length) { if (force) (m ??= o._made = new Made()).late = true; return; } // a hidden single part: nothing at all until it shows again
  if (m && m.late && !kids.length) { m.late = false; force = true; }
  if (o.matrixAutoUpdate) {
    const p = o.position, q = o.quaternion, s = o.scale;
    if (!m || m.x !== p.x || m.y !== p.y || m.z !== p.z || m.a !== q._x || m.b !== q._y || m.c !== q._z || m.d !== q._w || m.u !== s.x || m.v !== s.y || m.w !== s.z) { o.updateMatrix(); m = o._made; }
  }
  m ??= o._made = new Made();
  if (m.parent !== o.parent) { m.parent = o.parent; force = true; }
  if (force || o.matrixWorldNeedsUpdate) {
    if (o.matrixWorldAutoUpdate) {
      if (o.parent === null) o.matrixWorld.copy(o.matrix); else if (o.matrixAutoUpdate) times(o.parent.matrixWorld.elements, o.matrix.elements, o.matrixWorld.elements); else o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix);
      if (own === skinned && o.bindMode === THREE.AttachedBindMode) o.bindMatrixInverse.copy(o.matrixWorld).invert();
    }
    o.matrixWorldNeedsUpdate = false; force = true;
  }
  if (own === skinned && o.bindMode === THREE.DetachedBindMode) o.bindMatrixInverse.copy(o.bindMatrix).invert();
  if (!kids.length) return;
  if (!o.visible && !keep) { if (force) m.late = true; return; } // hidden: its children catch up when it shows again
  if (m.late) { m.late = false; force = true; }
  const lod = o.isLOD === true; // three picks the stage of a LOD while drawing, after this walk: all its stages must be right
  for (let i = 0; i < kids.length; i++) walk(kids[i], force, lod);
}

/** Gives the scene the quick walk. A forced call (updateMatrixWorld(true)) still works out everything, as in three.js. */
export function quickMatrices(scene) {
  if (typeof location !== 'undefined' && /[?&]slowmat=1/.test(location.search)) return;
  scene.updateMatrixWorld = function (force) { if (force === true) slow.call(this, true); else walk(this, false, true, true); };
}
