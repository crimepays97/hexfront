// house-fall.js - how a house of the town comes down (looks only; the simulation has removed it at once).
// A house is ONE mesh, so the storeys are told apart by the height of each corner: the top storey gives way first and
// drops onto the one below, then that one, down to the ground (pancake collapse). Every storey slides a little sideways
// and bulges as it is crushed; before it goes, the whole house jolts. The rubble heap of city3d.js grows underneath and
// takes over at the end. Everything is a function of (age, house id): both browsers show the same fall.
//   fallHouse(it, age, c, storey)  it = { hb, heap } of city3d.js, age = seconds since the fall began, c = the house (c.id),
//                                  storey = height of one storey in world units; returns false when the fall is over
//   standHouse(it)                 gives a house its untouched shape back (a battle that is replayed from the start)
//   fallSecs(it)                   how long the fall of this house takes
const JOLT = 0.3, STEP = 0.3, DROP = 0.6, SETTLE = 0.35, FLAT = 0.1; // seconds; FLAT: what is left of a storey's height

const meshOf = (hb) => { // the near shape of a house (it may sit in a THREE.LOD or a group)
  if (hb.isLOD) return meshOf(hb.levels[0].object);
  if (hb.isMesh) return hb;
  let m = null; hb.traverse((o) => { if (!m && o.isMesh) m = o; }); return m;
};
const ease = (q) => { q = Math.min(1, Math.max(0, q)); return q * q * (3 - 2 * q); };

/** A house drawn as several meshes, one per material, in a frame of its own (the world Ost, ost-world.js: hb.userData.fallAll = the storey
 *  height in the units of those meshes): all of them fall as one, storey by storey, about the middle of their common box. */
function beginAll(it, storey) {
  const ms = []; it.hb.traverse((o) => { if (o.isMesh) ms.push(o); });
  if (!ms.length) return null; // not drawn yet: nothing to bend
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, base = Infinity, top = -Infinity;
  for (const m of ms) { m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; x0 = Math.min(x0, b.min.x); x1 = Math.max(x1, b.max.x); z0 = Math.min(z0, b.min.z); z1 = Math.max(z1, b.max.z); base = Math.min(base, b.min.y); top = Math.max(top, b.max.y); }
  const n = Math.max(1, Math.min(6, Math.round((top - base) / storey))), parts = ms.map((mesh) => ({ mesh, g0: mesh.geometry, g: mesh.geometry.clone(), src: mesh.geometry.attributes.position.array }));
  return (it.fall = { ...parts[0], parts, n, base, rad: Math.max(0.01, Math.max(x1 - x0, z1 - z0) / 2), h: (top - base) / n, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, lod: null });
}
function begin(it, storey) {
  if (it.hb.userData.fallAll) return beginAll(it, it.hb.userData.fallAll);
  const mesh = meshOf(it.hb); if (!mesh) return null; // a wing is drawn with its house, a town may still be loading: nothing to bend, and an error here would stop the whole picture (V817)
  const g0 = mesh.geometry;
  g0.computeBoundingBox();
  const base = g0.boundingBox.min.y, top = g0.boundingBox.max.y, n = Math.max(1, Math.min(6, Math.round((top - base) / storey)));
  const g = g0.clone(); // only this house's own copy is bent
  const bb = g0.boundingBox, rad = Math.max(0.01, Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2); // half the width: how far a corner is from the middle
  return (it.fall = { mesh, g0, g, src: g0.attributes.position.array, n, base, rad, h: (top - base) / n, lod: it.hb.isLOD ? it.hb.autoUpdate : null });
}

export const fallSecs = (it) => JOLT + ((it.fall ? it.fall.n : 2) - 1) * STEP + DROP + SETTLE;

export function standHouse(it) {
  const f = it.fall;
  if (!f) return;
  for (const p of f.parts || [f]) { p.mesh.geometry = p.g0; p.g.dispose(); }
  it.fall = null;
  if (it.hb.isLOD) it.hb.autoUpdate = f.lod;
  it.hb.position.y = it.y0 ?? it.hb.position.y;
}

export function fallHouse(it, age, c, storey) {
  const f = it.fall || begin(it, storey), total = fallSecs(it);
  if (age >= total) return false;
  if (!f) { it.heap = ease((age - JOLT) / (DROP + SETTLE)); return true; } // a wing: only its heap rises while the house it is drawn with comes down
  if (f.parts) for (const p of f.parts) if (p.mesh.geometry !== p.g) p.mesh.geometry = p.g; // a house of several meshes: each takes its own copy
  if (f.mesh.geometry !== f.g) { f.mesh.geometry = f.g; if (it.hb.isLOD) { it.hb.autoUpdate = false; for (const l of it.hb.levels) l.object.visible = l.object === f.mesh || l === it.hb.levels[0]; } } // the near shape falls, whatever the distance
  const { n, h, base, rad } = f, id = c.id || 0, cx = f.cx || 0, cz = f.cz || 0;
  // how far each storey has been crushed (0 standing .. 1 flat): the top one starts after the jolt, each lower one STEP later
  const k = [], lift = [0];
  for (let s = 0; s < n; s++) k[s] = ease((age - JOLT - (n - 1 - s) * STEP) / DROP);
  for (let s = 0; s < n; s++) lift[s + 1] = lift[s] + h * (1 - (1 - FLAT) * k[s]); // where storey s + 1 begins now
  // phases of a real collapse (docs/packages/modell-ueberarbeitung.md, W4): before anything drops the top storey sags and cracks open (crack),
  // and a storey does not go down level: one side gives way first, so it tips while it is crushed and everything above tips with it (tip)
  const crack = ease(age / JOLT) * (1 - k[n - 1]), tip = [], tx = [], tz = [];
  for (let s = 0; s < n; s++) { const a = id * 1.7 + s * 2.3; tip[s] = Math.sin(Math.PI * k[s]) * h * 0.3 + (s > 0 ? tip[s - 1] * 0.6 : 0); tx[s] = Math.cos(a); tz[s] = Math.sin(a); }
  const jolt = Math.max(0, 1 - age / (JOLT + 0.5)) * 0.012, jx = Math.sin(age * 61 + id) * jolt, jz = Math.cos(age * 53 + id * 1.3) * jolt;
  for (const p of f.parts || [f]) { const src = p.src, out = p.g.attributes.position.array;
  for (let i = 0; i < src.length; i += 3) {
    const y = src[i + 1] - base, sx = src[i] - cx, sz = src[i + 2] - cz, s = Math.min(n - 1, Math.max(0, Math.floor(y / h - 1e-4))), ks = k[s];
    // everything above a crushed storey rides down with it; inside the storey the height shrinks towards FLAT
    let yy = lift[s] + (y - s * h) * (1 - (1 - FLAT) * ks);
    const side = (sx * tx[s] + sz * tz[s]) / rad; // -1 .. 1 across the house, in the direction this storey gives way
    yy -= Math.max(0, side) * tip[s] * (0.3 + 0.7 * (y - s * h) / h); // the failing side is lower, most at the top of the storey
    if (s === n - 1) yy -= crack * h * (0.03 + 0.05 * Math.max(0, Math.sin(i * 7.31 + id))) * ((y - s * h) / h); // the roof edge sags unevenly before the fall: cracks
    if (yy < 0) yy = 0;
    // the storey slides off its footing and its walls bulge outwards; a little noise per corner breaks the straight edges
    const a = id * 1.7 + s * 2.3, slide = ks * h * 0.22, bulge = 1 + 0.09 * ks, nz = Math.sin(i * 12.9898 + id) * ks * h * 0.05;
    out[i] = cx + sx * bulge + Math.cos(a) * slide + jx + nz;
    out[i + 1] = base + yy + (ks > 0 && ks < 1 ? Math.sin(i * 4.1 + age * 30) * h * 0.012 : 0);
    out[i + 2] = cz + sz * bulge + Math.sin(a) * slide + jz - nz;
  }
  p.g.attributes.position.needsUpdate = true; }
  // the rubble heap rises while the ground floor goes; at the very end the crushed shell sinks into it
  const last = ease((age - (total - SETTLE)) / SETTLE);
  if (it.y0 === undefined) it.y0 = it.hb.position.y;
  it.hb.position.y = it.y0 - last * h * FLAT * 1.2;
  const r = ease((age - JOLT - (n - 1) * STEP * 0.6) / (DROP + SETTLE)); it.heap = r > 0.02 ? r : 0; // the height of the heap, drawn by house-bake.js
  return true;
}

/** How hard the fall of a house throws up dust right now (0..1): strongest whenever a storey hits the one below. */
export function fallDust(it, age) {
  const f = it.fall; if (!f) return 0;
  let d = 0;
  for (let s = 0; s < f.n; s++) { const q = (age - JOLT - (f.n - 1 - s) * STEP) / DROP; if (q > 0.35 && q < 1.5) d = Math.max(d, 1 - Math.abs(q - 0.9) / 0.6); }
  return Math.max(0, d);
}
