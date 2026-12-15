// sim-view.js - the "uncovered simulation" for the briefing at the end of a match: the same scene, drawn again without textures.
// Everything becomes a grey model with drawn edges on a dark measuring table, the units in their team's colour; particles, fog,
// dust and sky are gone. A wipe from the left uncovers it (reveal 0..1). Only the materials are swapped, for the duration of one draw.
import * as THREE from 'three';
import { RT } from './rt.js';

const BG = new THREE.Color(0x070b0f);
const clay = (color, extra) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra }); // flat: needs no normals of its own
const lines = (color, opacity) => new THREE.LineBasicMaterial({ color, transparent: true, opacity });

/** kit: { renderer, scene, camera, parent (field group), f2w(x, y, z) -> Vector3, units() -> [{ group, en }] } */
export function createSimView(kit) {
  const { renderer, scene, camera } = kit;
  const solid = clay(0x59646d, { emissive: 0x141b22 }), ground = clay(0x141b21), edge = lines(0x9fb6c6, 0.28);
  const team = [clay(0x4f96e8, { emissive: 0x0c2440 }), clay(0xe86152, { emissive: 0x3a100c })]; // [own, enemy]
  const teamEdge = [lines(0xd6ebff, 0.35), lines(0xffd9d4, 0.35)];
  const edgeGeo = new WeakMap();
  let grid = null;
  const recs = new Map(); // object -> how it is drawn

  function makeGrid() {
    const pts = [], seg = (x0, y0, x1, y1) => { const a = kit.f2w(x0, y0, 3), b = kit.f2w(x1, y1, 3); pts.push(a.x, a.y, a.z, b.x, b.y, b.z); };
    for (let x = 0; x <= RT.w; x += RT.w / 24) seg(x, 0, x, RT.h);
    for (let y = 0; y <= RT.h; y += RT.h / 10) seg(0, y, RT.w, y);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const m = new THREE.LineSegments(g, lines(0x3d6b80, 0.45)); m.visible = false; m.userData.sim = true; kit.parent.add(m);
    return m;
  }
  const hasEdges = (g) => g?.attributes?.position && g.attributes.position.count < 250000; // beyond that the edges cost too long to compute
  /** What is drawn how, looked up every time: units come and go while a moment is replayed. */
  function collect() {
    const unitOf = new Map();
    for (const u of kit.units()) u.group.traverse((o) => unitOf.set(o, u.en ? 1 : 0));
    const out = [];
    scene.traverse((o) => {
      if (o.userData.sim) return;
      if (o.isSprite || o.isPoints || o.isLine) { out.push({ o, hide: true }); return; }
      if (o.isSkinnedMesh && o.userData.parts) { out.push({ o, hide: true }); return; } // the model view draws the parts themselves (layer 31)
      const known = recs.get(o);
      if (known && known.src === o.material) { out.push(known); return; }
      if (known?.line) o.remove(known.line);
      if (!o.isMesh) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (!m || m.isShaderMaterial || (m.transparent && m.opacity < 0.95) || m.blending === THREE.AdditiveBlending || m.side === THREE.BackSide) { out.push({ o, hide: true }); return; }
      const t = unitOf.get(o);
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      const b = o.geometry.boundingBox, dx = b.max.x - b.min.x, dy = b.max.y - b.min.y, dz = b.max.z - b.min.z;
      const flat = t === undefined && Math.min(dx, dy, dz) < 0.02 * Math.max(dx, dy, dz) && Math.max(dx, dy, dz) > 3;
      const rec = { o, src: o.material, mat: t !== undefined ? team[t] : flat ? ground : solid };
      recs.set(o, rec);
      if (!flat && !o.isInstancedMesh && !o.isSkinnedMesh && hasEdges(o.geometry)) {
        let g = edgeGeo.get(o.geometry);
        if (!g) edgeGeo.set(o.geometry, (g = new THREE.EdgesGeometry(o.geometry, 32)));
        rec.line = new THREE.LineSegments(g, t !== undefined ? teamEdge[t] : edge);
        rec.line.userData.sim = true; rec.line.visible = false; o.add(rec.line);
      }
      out.push(rec);
    });
    return out;
  }

  return {
    /** Draws the model view over the left part (reveal 0..1) of the picture already on the screen. */
    draw(reveal, vw, vh) {
      grid ??= makeGrid(); const list = collect();
      const bg = scene.background, fog = scene.fog;
      scene.background = BG; scene.fog = null; grid.visible = true;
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
      scene.background = bg; scene.fog = fog; grid.visible = false;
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
