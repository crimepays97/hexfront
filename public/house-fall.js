// house-fall.js - how a house of the town comes down (looks only; the simulation has removed it at once).
// A house is ONE mesh, so the storeys are told apart by the height of each corner: the top storey gives way first and
// drops onto the one below, then that one, down to the ground (pancake collapse). Every storey slides a little sideways
// and bulges as it is crushed; before it goes, the whole house jolts. The rubble heap of city3d.js grows underneath and
// takes over at the end. Everything is a function of (age, house id): both browsers show the same fall.
//   fallHouse(it, age, c, storey)  it = { hb, rb } of city3d.js, age = seconds since the fall began, c = the house (c.id),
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

function begin(it, storey) {
  const mesh = meshOf(it.hb), g0 = mesh.geometry;
  g0.computeBoundingBox();
  const base = g0.boundingBox.min.y, top = g0.boundingBox.max.y, n = Math.max(1, Math.min(6, Math.round((top - base) / storey)));
  const g = g0.clone(); // only this house's own copy is bent
  return (it.fall = { mesh, g0, g, src: g0.attributes.position.array, n, base, h: (top - base) / n, lod: it.hb.isLOD ? it.hb.autoUpdate : null });
}

export const fallSecs = (it) => JOLT + ((it.fall ? it.fall.n : 2) - 1) * STEP + DROP + SETTLE;

export function standHouse(it) {
  const f = it.fall;
  if (!f) return;
  f.mesh.geometry = f.g0; f.g.dispose(); it.fall = null;
  if (it.hb.isLOD) it.hb.autoUpdate = f.lod;
  it.hb.position.y = it.y0 ?? it.hb.position.y;
}

export function fallHouse(it, age, c, storey) {
  const f = it.fall || begin(it, storey), total = fallSecs(it);
  if (age >= total) return false;
  if (f.mesh.geometry !== f.g) { f.mesh.geometry = f.g; if (it.hb.isLOD) { it.hb.autoUpdate = false; for (const l of it.hb.levels) l.object.visible = l.object === f.mesh || l === it.hb.levels[0]; } } // the near shape falls, whatever the distance
  const { n, h, base, src } = f, out = f.g.attributes.position.array, id = c.id || 0;
  // how far each storey has been crushed (0 standing .. 1 flat): the top one starts after the jolt, each lower one STEP later
  const k = [], lift = [0];
  for (let s = 0; s < n; s++) k[s] = ease((age - JOLT - (n - 1 - s) * STEP) / DROP);
  for (let s = 0; s < n; s++) lift[s + 1] = lift[s] + h * (1 - (1 - FLAT) * k[s]); // where storey s + 1 begins now
  const jolt = Math.max(0, 1 - age / (JOLT + 0.5)) * 0.012, jx = Math.sin(age * 61 + id) * jolt, jz = Math.cos(age * 53 + id * 1.3) * jolt;
  for (let i = 0; i < src.length; i += 3) {
    const y = src[i + 1] - base, s = Math.min(n - 1, Math.max(0, Math.floor(y / h - 1e-4))), ks = k[s];
    // everything above a crushed storey rides down with it; inside the storey the height shrinks towards FLAT
    const yy = lift[s] + (y - s * h) * (1 - (1 - FLAT) * ks);
    // the storey slides off its footing and its walls bulge outwards; a little noise per corner breaks the straight edges
    const a = id * 1.7 + s * 2.3, slide = ks * h * 0.22, bulge = 1 + 0.09 * ks, nz = Math.sin(i * 12.9898 + id) * ks * h * 0.05;
    out[i] = src[i] * bulge + Math.cos(a) * slide + jx + nz;
    out[i + 1] = base + yy + (ks > 0 && ks < 1 ? Math.sin(i * 4.1 + age * 30) * h * 0.012 : 0);
    out[i + 2] = src[i + 2] * bulge + Math.sin(a) * slide + jz - nz;
  }
  f.g.attributes.position.needsUpdate = true;
  // the rubble heap rises while the ground floor goes; at the very end the crushed shell sinks into it
  const last = ease((age - (total - SETTLE)) / SETTLE);
  if (it.y0 === undefined) it.y0 = it.hb.position.y;
  it.hb.position.y = it.y0 - last * h * FLAT * 1.2;
  if (it.rb) { const r = ease((age - JOLT - (n - 1) * STEP * 0.6) / (DROP + SETTLE)); it.rb.visible = r > 0.02; it.rb.scale.set(1, Math.max(0.02, r), 1); }
  return true;
}

/** How hard the fall of a house throws up dust right now (0..1): strongest whenever a storey hits the one below. */
export function fallDust(it, age) {
  const f = it.fall; if (!f) return 0;
  let d = 0;
  for (let s = 0; s < f.n; s++) { const q = (age - JOLT - (f.n - 1 - s) * STEP) / DROP; if (q > 0.35 && q < 1.5) d = Math.max(d, 1 - Math.abs(q - 0.9) / 0.6); }
  return Math.max(0, d);
}
