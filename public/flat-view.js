// flat-view.js - the scenery style "Flat White" (Bene 29.12.2026): the look of the analysis view (sim-view.js) in white, for the whole match. The houses, the bases and the land are the
// models of the style Standard, without any picture or colour: white, shaped only by light, shadow and the soft shade in the corners (the pass ao of render3d.js), without drawn edges, on a measuring grid. Bene chose exactly this look on 29.12.2026 ("so war es perfekt"): do not make it brighter or add lines. Units wear nothing but the colour of their side.
// What carries news stays: flags (who holds a house), fog, rings and zones, shots, blasts and smoke. Looks only.
// As in sim-view.js only the materials are swapped, for the duration of one picture: wear() before the composer draws, strip() after it. So shadows, anti-aliasing and the
// corner shadows of the composer work as always, and the way back to another style is just not calling wear().
// Marks in userData: team 0 own / 1 enemy / 2 wreck (on the group of a unit, models3d.js buildUnit; on the batches of far-batch.js), flag (keeps its colour), scenic (its see-through parts are not drawn).
import * as THREE from 'three';
import { FH, FW, FEND, FSHAPE, halfAt } from './field-view.js';
import { current } from './colors.js';
import { FX_MONO } from './real-fx.js';

const BG = new THREE.Color(0xf3f5f7);
/** Light and air of the style, for LOOKS in render3d.js: neutral, so white stays white; a strong sun and little light from the sky, so the sides of a house differ clearly. */
export const FLAT_LOOK = { fog: 0xf3f5f7, veil: 0x5d6873, veilA: 0.72, mist: 0x74808c, mistLit: 0xd9e0e6, fogOfWar: 0xaab3bd, track: 0xe4e7ea, sky: 0xf4f8ff, ground: 0xb9c0c9, sun: 0xffffff, hemi: 1.15, sunInt: 2.35 };
const WHITE = 0xeceef0, GROUND = 0xe9ebed;

/** kit: { scene, camera, parent (field group), f2w } */
export function createFlatView(kit) {
  const { scene, camera } = kit;
  const clay = (color) => new THREE.MeshLambertMaterial({ color, flatShading: true }), line = (color, opacity) => new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  const BASE = { solid: clay(WHITE), ground: clay(GROUND), 0: clay(0x4f96e8), 1: clay(0xe86152), 2: clay(0x9aa2ab) };
  // a unit has one colour only: its sides get a little lighter or darker by the direction they face, so its shape can be read
  const facing = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight *= 1.0 + 0.2 * dot(inverseTransformDirection(normal, viewMatrix), vec3(-0.75, 0.0, 0.66));\n#include <opaque_fragment>'); };
  const shape = (m, name) => { if (name !== 'solid' && name !== 'ground') { m.onBeforeCompile = facing; m.customProgramCacheKey = () => 'flat-unit'; } return m; };
  // one copy per kind of mesh: see sim-view.js (a material shared by several kinds is worked out again for every object of every picture)
  const copies = new Map();
  function copy(name, o, src) {
    const key = name + (o.isInstancedMesh ? 'i' : o.isSkinnedMesh ? 's' : '') + (o.receiveShadow ? 'r' : '') + (src.side === THREE.DoubleSide ? 'd' : '');
    let m = copies.get(key);
    if (!m) { m = shape(BASE[name].clone(), name); m.side = src.side === THREE.DoubleSide ? THREE.DoubleSide : THREE.FrontSide; m.userData.of = name; copies.set(key, m); }
    return m;
  }
  let painted = '';
  function paint() { // the colours the players have chosen (colors.js)
    const k = current.own + current.enemy; if (k === painted) return; painted = k;
    [current.own, current.enemy].forEach((hex, i) => { BASE[i].color.set(hex); BASE[i].emissive.copy(BASE[i].color).multiplyScalar(0.1); });
    for (const m of copies.values()) { m.color.copy(BASE[m.userData.of].color); m.emissive.copy(BASE[m.userData.of].emissive); }
  }

  let recs = new WeakMap(), grid = null;
  const list = [], hidden = [], glow = [], dust = [];
  function makeGrid() {
    const pts = [], seg = (x0, y0, x1, y1) => { const a = kit.f2w(x0, y0, 3), b = kit.f2w(x1, y1, 3); pts.push(a.x, a.y, a.z, b.x, b.y, b.z); };
    for (let x = 0; x <= FW; x += FW / 24) seg(x, FH / 2 - halfAt(x), x, FH / 2 + halfAt(x));
    for (let y = 0; y <= FH; y += FH / 10) { const dy = Math.abs(y - FH / 2), dx = dy <= FEND ? FW / 2 : Math.sqrt(Math.max(0, FSHAPE.r * FSHAPE.r - dy * dy)); seg(FW / 2 - dx, y, FW / 2 + dx, y); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const m = new THREE.LineSegments(g, line(0x7f8d9b, 0.4)); m.visible = false; m.userData.sim = true; kit.parent.add(m); return m;
  }
  /** What an object is, worked out once: whose it is, and whether it belongs to the scenery. */
  function look(o) {
    let team, scenic = false;
    for (let p = o; p; p = p.parent) { if (team === undefined && p.userData.team !== undefined) team = p.userData.team; if (p.userData.scenic) scenic = true; }
    let flat = false;
    if (o.isMesh && team === undefined) { const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox, dx = b.max.x - b.min.x, dy = b.max.y - b.min.y, dz = b.max.z - b.min.z, top = Math.max(dx, dy, dz); flat = top > 3 && Math.min(dx, dy, dz) < 0.02 * top; }
    return { team, scenic, flat, geo: o.geometry, fade: null, mat: null, src: null };
  }
  function visit(o) {
    // three picks the near or far stage of a house while it draws, after this walk: it has to be picked now, or a stage that has just changed is drawn in its real colours for one picture (flicker while the camera moves, Bene 29.12.2026)
    if (o.isLOD && o.autoUpdate) { o.updateWorldMatrix(true, false); o.update(camera); }
    const d = o.userData; if ((d.sim && !d.block) || d.real || d.flag || !o.layers.test(camera.layers)) return;
    if (!o.isMesh && !o.isSprite && !o.isPoints && !o.isLine) return;
    let r = recs.get(o); if (!r || r.geo !== o.geometry && !o.isSkinnedMesh) recs.set(o, (r = look(o)));
    const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!m) return;
    const clear = !o.isMesh || m.isShaderMaterial || m.transparent || m.blending === THREE.AdditiveBlending || m.side === THREE.BackSide;
    if (clear && r.scenic) { o.visible = false; hidden.push(o); return; }
    let mat; const who = held?.get(o);
    if (clear) {
      if (o.isSprite && m.blending === THREE.NormalBlending) { const c = m.color, hi = Math.max(c.r, c.g, c.b), lo = Math.min(c.r, c.g, c.b); if (hi > lo && hi - lo < 0.7 * hi) { dust.push(m, c.getHex()); c.setRGB(hi, hi, hi); } return; } // dust and smoke without colour
      if (r.team === undefined || !o.isMesh || m.isShaderMaterial || m.blending !== THREE.NormalBlending || m.side === THREE.BackSide) { // light on white cannot be seen: what shines is painted instead of added
        if (m.blending === THREE.AdditiveBlending) { m.blending = THREE.NormalBlending; glow.push(m); }
        return;
      }
      const base = copy(r.team, o, m); // a unit that fades out of the fog, a camouflaged one, the preview while placing
      if (!r.fade) { r.fade = shape(base.clone(), r.team); r.fade.transparent = true; } r.fade.color.copy(base.color); r.fade.emissive.copy(base.emissive); r.fade.opacity = m.opacity; r.fade.depthWrite = m.depthWrite; mat = r.fade;
    } else if (who !== undefined) mat = copy(who, o, m);
    else { if (r.src !== o.material) { r.src = o.material; r.mat = copy(r.team ?? (r.flat ? 'ground' : 'solid'), o, m); } mat = r.mat; }
    list.push(o, o.material, o.isInstancedMesh ? o.instanceColor : null); o.material = mat; if (o.isInstancedMesh) o.instanceColor = null;
  }
  let bg = null, on = false, held = null; // held: object -> whose it is now (the houses of a taken complex, at the end of a match)
  return {
    get on() { return on; }, materials: BASE,
    /** Another seat or colour of the sides: everything is looked up anew. */
    reset() { recs = new WeakMap(); painted = ''; },
    /** houses: [[object, 0 own | 1 enemy]] drawn in the colour of who holds them, else none. */
    wear(houses) {
      if (on) return; on = true; held = null; if (houses?.length) { held = new Map(); for (const [h, t] of houses) h.traverse((o) => held.set(o, t)); } FX_MONO.value = 1; paint(); grid ??= makeGrid(); grid.visible = true;
      camera.updateWorldMatrix(true, false); // it has just been moved
      scene.traverseVisible(visit);
      bg = scene.background; scene.background = BG;
    },
    strip() {
      if (!on) return; on = false; FX_MONO.value = 0; grid.visible = false; scene.background = bg;
      for (let i = 0; i < list.length; i += 3) { const o = list[i]; o.material = list[i + 1]; if (o.isInstancedMesh) o.instanceColor = list[i + 2]; }
      for (const o of hidden) o.visible = true; for (const m of glow) m.blending = THREE.AdditiveBlending;
      for (let i = 0; i < dust.length; i += 2) dust[i].color.setHex(dust[i + 1]);
      list.length = hidden.length = glow.length = dust.length = 0;
    },
    dispose() { this.reset(); if (grid) { kit.parent.remove(grid); grid.geometry.dispose(); grid = null; } for (const m of copies.values()) m.dispose(); copies.clear(); },
  };
}
