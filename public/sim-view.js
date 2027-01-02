// sim-view.js - the "uncovered simulation" for the briefing at the end of a match: the same scene, drawn again without textures.
// Everything becomes a grey model with drawn edges on a dark measuring table, the units in their team's colour; particles, fog,
// dust and sky are gone. A wipe from the left uncovers it (reveal 0..1). Only the materials are swapped, for the duration of one draw.
import * as THREE from 'three';
import { FH, FW, FEND, FSHAPE, halfAt } from './field-view.js';
import { RT } from './rt.js';
import { current } from './colors.js';

const BG = new THREE.Color(0x070b0f);
const clay = (color, extra) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra }); // flat: needs no normals of its own
const lines = (color, opacity) => new THREE.LineBasicMaterial({ color, transparent: true, opacity });

/** kit: { renderer, scene, camera, parent (field group), f2w(x, y, z) -> Vector3, units() -> [{ group, en }] } */
export function createSimView(kit) {
  const { renderer, scene, camera } = kit;
  const solid = clay(0x59646d, { emissive: 0x141b22 }), ground = clay(0x141b21), edge = lines(0x9fb6c6, 0.28);
  const team = [clay(0x4f96e8, { emissive: 0x0c2440 }), clay(0xe86152, { emissive: 0x3a100c }), clay(0xff8a1f, { emissive: 0x5a2600 }), clay(0xbfd0da, { emissive: 0x2c353b })]; // [own, enemy, own emplacement: always orange, a house that can be taken and is nobody's: a cool white, the evening light would turn sand into the orange of the emplacements]
  const teamEdge = [lines(0xd6ebff, 0.35), lines(0xffd9d4, 0.35), lines(0xffd7a8, 0.55), lines(0xffffff, 0.4)];
  const WHITE = new THREE.Color(0xffffff), tc = new THREE.Color();
  /** The team colours the player has chosen (colors.js), lightened a little so they stand out on the dark table. */
  function tint() {
    for (const [i, hex] of [current.own, current.enemy].entries()) {
      tc.set(hex).lerp(WHITE, 0.18); team[i].color.copy(tc); team[i].emissive.copy(tc).multiplyScalar(0.2);
      tc.lerp(WHITE, 0.6); teamEdge[i].color.copy(tc);
    }
    for (const [m, ...rest] of variants.values()) for (const v of rest) if (v) { v.color.copy(m.color); v.emissive.copy(m.emissive); } // the copies for instanced and skinned meshes follow
  }
  // One material per kind of mesh (plain, instanced, skinned): three compiles a program per combination of material and mesh features, and one
  // material shared by all kinds made it work out the program parameters again for every object in every frame (measured 17.12.2026: 954 ms of 8 s).
  const variants = new Map();
  const kindOf = (o) => (o.isInstancedMesh ? 1 : o.isSkinnedMesh ? 2 : 0);
  const variant = (m, o) => { const k = kindOf(o); if (!k) return m; let v = variants.get(m); if (!v) variants.set(m, (v = [m, null, null])); return (v[k] ??= m.clone()); };
  const edgeGeo = new WeakMap();
  // The edge geometry of a mesh lives and dies with the mesh's own geometry: the briefing uploads it to the GPU, and three keeps every uploaded geometry
  // (with its CPU arrays) until dispose() is called. Never disposed, each match left about 500 of them behind (measured 20.12.2026: +130 MB JS heap and
  // +470 geometries per match in a tab that plays on without reloading, e.g. a rematch).
  function edgesOf(src) {
    let g = edgeGeo.get(src);
    if (!g) { edgeGeo.set(src, (g = new THREE.EdgesGeometry(src, 32))); src.addEventListener('dispose', () => { edgeGeo.get(src)?.dispose(); edgeGeo.delete(src); }, { once: true }); }
    return g;
  }
  let grid = null;
  const recs = new Map(); // object -> how it is drawn

  function makeGrid() {
    const pts = [], seg = (x0, y0, x1, y1) => { const a = kit.f2w(x0, y0, 3), b = kit.f2w(x1, y1, 3); pts.push(a.x, a.y, a.z, b.x, b.y, b.z); };
    for (let x = 0; x <= FW; x += FW / 24) seg(x, FH / 2 - halfAt(x), x, FH / 2 + halfAt(x));
    for (let y = 0; y <= FH; y += FH / 10) { const dy = Math.abs(y - FH / 2), dx = dy <= FEND ? FW / 2 : Math.sqrt(Math.max(0, FSHAPE.r * FSHAPE.r - dy * dy)); seg(FW / 2 - dx, y, FW / 2 + dx, y); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const m = new THREE.LineSegments(g, lines(0x3d6b80, 0.45)); m.visible = false; m.userData.sim = true; kit.parent.add(m);
    return m;
  }
  // Edge lines cost 70 to 120 ms each for the big meshes (measured 16.12.2026: all of them together froze the picture for 1.5 s when the briefing began).
  // So: no lines for meshes above EDGE_TRIS triangles (foliage strips, where lines are only clutter), lines only for meshes that are drawn and in the
  // picture, and at most EDGE_BUDGET ms of computing per frame - the rest follows in the next frames, the model is drawn without its lines meanwhile.
  const EDGE_TRIS = 20000, EDGE_BUDGET = 2, frustum = new THREE.Frustum(), pv = new THREE.Matrix4();
  const hasEdges = (g) => g?.attributes?.position && (g.index ? g.index.count : g.attributes.position.count) / 3 < EDGE_TRIS;
  let built = false; // an edge geometry was worked out in this frame
  function addLine(rec, t0, t) {
    if (rec.line || performance.now() - t0 > EDGE_BUDGET || !frustum.intersectsObject(rec.o)) return;
    const o = rec.o;
    let g = edgeGeo.get(o.geometry);
    if (!g) { // working out the edges of one mesh can take 20 ms or more: one a frame, so a camera ride does not stutter
      if (built) return;
      built = true; g = edgesOf(o.geometry);
    }
    rec.line = new THREE.LineSegments(g, t !== undefined ? teamEdge[t] : edge);
    rec.line.userData.sim = true; rec.line.visible = false; o.add(rec.line);
  }
  /** What is drawn how, looked up every time: units come and go while a moment is replayed. */
  function collect() {
    const unitOf = new Map();
    for (const u of kit.units()) u.group.traverse((o) => unitOf.set(o, u.en ? 1 : u.fort ? 2 : 0));
    for (const [h, t] of kit.houses ? kit.houses() : []) h.traverse((o) => unitOf.set(o, t)); // the houses that can be taken: in the colour of whoever holds them, else light
    const out = [], t0 = performance.now(); built = false;
    pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(pv);
    scene.traverseVisible((o) => { // what is not drawn needs neither a swap of its material nor lines
      if (o.userData.sim || o.userData.real) return; // real: drawn as it is (the closing scene with the hologram, finale-alien.js)
      if (o.isSprite || o.isPoints || o.isLine) { out.push({ o, hide: true }); return; }
      if (o.userData.parts) { out.push({ o, hide: true }); return; } // merged meshes: the model view draws their parts (layer 31)
      const known = recs.get(o), tNow = unitOf.get(o);
      if (known && known.src === o.material && known.t === tNow) { if (known.wantLine) addLine(known, t0, known.t); out.push(known); return; }
      if (known?.line) o.remove(known.line);
      if (!o.isMesh) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (!m || m.isShaderMaterial || (m.transparent && m.opacity < 0.95) || m.blending === THREE.AdditiveBlending || m.side === THREE.BackSide) { out.push({ o, hide: true }); return; }
      const t = unitOf.get(o);
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      const b = o.geometry.boundingBox, dx = b.max.x - b.min.x, dy = b.max.y - b.min.y, dz = b.max.z - b.min.z;
      const flat = t === undefined && Math.min(dx, dy, dz) < 0.02 * Math.max(dx, dy, dz) && Math.max(dx, dy, dz) > 3;
      const rec = { o, src: o.material, mat: variant(t !== undefined ? team[t] : flat ? ground : solid, o), t };
      recs.set(o, rec);
      if (!flat && !o.isInstancedMesh && !o.isSkinnedMesh && hasEdges(o.geometry)) { rec.wantLine = true; addLine(rec, t0, t); }
      out.push(rec);
    });
    return out;
  }

  /** During the match, in the idle time between frames: works out the edges of the meshes that will get lines, one at a time, so the briefing finds them done. */
  let warming = false;
  function warmEdges() {
    if (warming) return; warming = true;
    const todo = [], seen = new Set();
    scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !o.userData.sim && !o.userData.parts && hasEdges(o.geometry) && !edgeGeo.has(o.geometry) && !seen.has(o.geometry)) { seen.add(o.geometry); todo.push(o.geometry); } });
    const idle = window.requestIdleCallback ?? ((f) => setTimeout(() => f({ timeRemaining: () => 8 }), 30));
    const step = (dl) => { do { const g = todo.pop(); if (!edgeGeo.has(g)) edgesOf(g); } while (todo.length && dl.timeRemaining() > 6); // at least one per call (up to 20 ms), more while the idle time lasts
      if (todo.length) idle(step, { timeout: 500 }); else warming = false; };
    if (!todo.length) { warming = false; return; }
    idle(step, { timeout: 2000 });
  }

  return {
    /** The materials of the model view, for the look of a hologram (finale-alien.js): copies(m) = m and its copies for instanced and skinned meshes. */
    mats: { solid, ground, edge, copies: (m) => variants.get(m) },
    warmEdges,
    /** Draws the model view over the left part (reveal 0..1) of the picture already on the screen. */
    draw(reveal, vw, vh) {
      grid ??= makeGrid(); tint(); const list = collect();
      const bg = scene.background, fog = scene.fog, mwa = scene.matrixWorldAutoUpdate;
      if (reveal < 1) scene.matrixWorldAutoUpdate = false; // the picture under the wipe was just drawn: the matrices are up to date
      scene.background = BG; scene.fog = null; grid.visible = true; grid.updateMatrixWorld(true); // hidden until now (quick-matrices.js)
      // the flash lights of shots and explosions (orange point lights, up to 220 strong) wash the matte grey model out to white for a moment at every shot of the replay: off while the model is drawn
      // (intensity 0, not `visible`: switching a light off would make three compile every shader again)
      const fl = kit.flashLights ? kit.flashLights() : [], fi = fl.map((l) => l.intensity); for (const l of fl) l.intensity = 0;
      for (const r of list) {
        if (r.hide) { r.was = r.o.visible; r.o.visible = false; continue; }
        r.old = r.o.material; r.o.material = r.mat;
        if (r.o.isInstancedMesh) { r.tint = r.o.instanceColor; r.o.instanceColor = null; }
        if (r.line) r.line.visible = true;
      }
      renderer.setRenderTarget(null);
      renderer.setScissorTest(true); renderer.setScissor(0, 0, Math.ceil(vw * Math.min(1, reveal)), vh);
      camera.layers.enable(31); renderer.render(scene, camera); camera.layers.disable(31);
      renderer.setScissorTest(false);
      for (const r of list) {
        if (r.hide) { r.o.visible = r.was; continue; }
        r.o.material = r.old;
        if (r.o.isInstancedMesh) r.o.instanceColor = r.tint;
        if (r.line) r.line.visible = false;
      }
      scene.background = bg; scene.fog = fog; scene.matrixWorldAutoUpdate = mwa; grid.visible = false;
      fl.forEach((l, i) => { l.intensity = fi[i]; });
    },
    /** Back to the game's look: the edge lines and the grid go. */
    dispose() {
      for (const r of recs.values()) if (r.line) r.o.remove(r.line);
      recs.clear();
      if (grid) { kit.parent.remove(grid); grid.geometry.dispose(); }
      grid = null;
    },
  };
}
