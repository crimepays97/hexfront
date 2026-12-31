// plain-geo.js - the plain round the field with a hole where the field lies: a map may lower its ground below the plain, which would else lie over it (sand instead of the street).
// No three.js in here (test/ebene-loch.test.ts reads it); the callers make the geometry.
const DEEP = 3, STEP = 8; // how far the rim of the hole goes down (world units): deeper than the lowest ground of a map (HMIN in map-height.js); longest piece of the ring
/** outline: closed ring of [x, z] round the middle; r: radius of the disc. Lies like a CircleGeometry (x, y, face up +z) with the same texture mapping; a wall closes the hole down to DEEP. */
export function plainMesh(outline, r = 1100) {
  const ring = [], pos = [], idx = [], uv = [], nor = [];
  outline.forEach(([x, z], i) => { const [u, w] = outline[(i + 1) % outline.length], n = Math.max(1, Math.ceil(Math.hypot(u - x, w - z) / STEP)); for (let j = 0; j < n; j++) ring.push([x + ((u - x) * j) / n, -(z + ((w - z) * j) / n)]); });
  const n = ring.length, far = ring.map(([x, y]) => { const k = r / Math.hypot(x, y); return [x * k, y * k]; });
  for (const [list, z] of [[far, 0], [ring, 0], [ring, -DEEP]]) for (const [x, y] of list) { pos.push(x, y, z); uv.push(x / r / 2 + 0.5, y / r / 2 + 0.5); nor.push(0, 0, 1); }
  let turn = 0; ring.forEach(([x, y], i) => { const [u, w] = ring[(i + 1) % n]; turn += x * w - u * y; });
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, [a, b] = turn > 0 ? [i, j] : [j, i]; // counter-clockwise from above, whichever way the outline runs
    idx.push(a, b, n + b, a, n + b, n + a);
    for (const [p, q] of [[a, b], [b, a]]) idx.push(n + p, n + q, 2 * n + q, n + p, 2 * n + q, 2 * n + p); // the wall, both faces: seen from every side of the table
  }
  return { pos, uv, nor, idx };
}
/** The same as a geometry of three.js (handed in). */
export function plainGeometry(THREE, outline) {
  const m = plainMesh(outline), g = new THREE.BufferGeometry(), put = (k, l, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(l, s));
  put('position', m.pos, 3); put('uv', m.uv, 2); put('normal', m.nor, 3); g.setIndex(m.idx); g.type = 'CircleGeometry'; // (world-2050.js finds the plain by it)
  return g;
}
