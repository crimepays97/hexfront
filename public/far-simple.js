// far-simple.js - simpler shapes for what is small on the screen (Bene 02.01.2027). Looks only. Pure: number lists in, number lists out, no three.js (test/far-simple.test.ts).
// Problem: the far stage of a vehicle (far-batch.js) saved drawings, not triangles: a tank 60 pixels long still had all its 50.000.
// Idea: space is cut into cubes about one pixel wide. All corners of about one colour in one cube become one corner at their common middle (by colour: a team's field lies a hair above the roof and must stay above it; a strong colour that faces up is lifted by half a cube for the same reason); a triangle whose corners fall together is smaller than
// a pixel and goes. Corners of one cube with another direction or shade keep their own light and colour but stand at the same place, so no gap opens between two faces.
// Thin and long (an aerial, a rail, a barrel: narrower than a cube, LONG cubes or more in length) keeps its true corners, else it would be gone.

const LONG = 6;
const mix = (h) => { h = Math.imul(h ^ (h >>> 15), 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917); return (h ^ (h >>> 16)) >>> 0; };
const strong = (hue) => { const r = Math.floor(hue / 36), g = Math.floor(hue / 6) % 6, b = hue % 6; return Math.max(r, g, b) - Math.min(r, g, b) >= 3; }; // the red and the blue of the teams, not the paint of a hull
const room = (n) => { let c = 64; while (c < n * 2) c *= 2; return c; };

/** attrs: { name: { array, size } } with at least position (3); index: list of corners or null (every three corners a triangle); cell: width of a cube in the units of the shape.
 *  Returns { attrs, index, tris } in the same form, always with an index; null when nothing is left. */
export function simplify(attrs, index, cell) {
  const P = attrs.position.array, N = attrs.normal?.array, C = attrs.color?.array, cs = attrs.color?.size ?? 3, n = index ? index.length : P.length / 3, cap = room(n), mask = cap - 1;
  const cubeAt = new Int32Array(cap).fill(-1), cubeOf = new Int32Array(n), qk = new Int32Array(n * 3); let cubes = 0;
  const cellAt = new Int32Array(cap).fill(-1), tone = new Int32Array(n), ck = new Int32Array(n * 3), sum = new Float64Array(n * 3), cnt = new Uint32Array(n); let cells = 0;
  const vertAt = new Int32Array(cap).fill(-1), vCell = new Int32Array(n), vLook = new Int32Array(n), vTurn = new Int32Array(n), vSrc = new Int32Array(n); let verts = 0;
  const cornerV = new Int32Array(n), top = C && !(C instanceof Float32Array) ? (C instanceof Uint8Array || C instanceof Uint8ClampedArray ? 255 : 65535) : 1;
  for (let i = 0; i < n; i++) {
    const v = index ? index[i] : i, p = v * 3, x = Math.round(P[p] / cell), y = Math.round(P[p + 1] / cell), z = Math.round(P[p + 2] / cell);
    const q = v * cs, shade = (e) => Math.round(Math.sqrt(Math.min(1, Math.max(0, C[q + e] / top))) * 5), hue = C ? shade(0) * 36 + shade(1) * 6 + shade(2) : 0, hx = mix(Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791));
    let h = hx & mask, c, u;
    while ((u = cubeAt[h]) >= 0 && (qk[u * 3] !== x || qk[u * 3 + 1] !== y || qk[u * 3 + 2] !== z)) h = (h + 1) & mask;
    if (u < 0) { u = cubeAt[h] = cubes++; qk[u * 3] = x; qk[u * 3 + 1] = y; qk[u * 3 + 2] = z; }
    h = mix(hx ^ Math.imul(hue + 1, 2654435761)) & mask;
    while ((c = cellAt[h]) >= 0 && (cubeOf[c] !== u || tone[c] !== hue)) h = (h + 1) & mask;
    if (c < 0) { c = cellAt[h] = cells++; cubeOf[c] = u; tone[c] = hue; ck[c * 3] = x; ck[c * 3 + 1] = y; ck[c * 3 + 2] = z; }
    sum[c * 3] += P[p]; sum[c * 3 + 1] += P[p + 1]; sum[c * 3 + 2] += P[p + 2]; cnt[c]++;
    const turn = N ? (Math.round(N[p] * 1.5) + 2) * 25 + (Math.round(N[p + 1] * 1.5) + 2) * 5 + Math.round(N[p + 2] * 1.5) + 2 : 0;
    const look = C ? (Math.round((C[q] / top) * 31) << 10) | (Math.round((C[q + 1] / top) * 31) << 5) | Math.round((C[q + 2] / top) * 31) : 0;
    h = mix(Math.imul(c, 73856093) ^ Math.imul(turn, 19349663) ^ Math.imul(look, 83492791)) & mask; let w;
    while ((w = vertAt[h]) >= 0 && (vCell[w] !== c || vTurn[w] !== turn || vLook[w] !== look)) h = (h + 1) & mask;
    if (w < 0) { w = vertAt[h] = verts++; vCell[w] = c; vTurn[w] = turn; vLook[w] = look; vSrc[w] = v; }
    cornerV[i] = w;
  }
  // the triangles that are left; of several over the same three cubes the last one stays (it is the one that is seen today: drawn last at the same depth)
  const triAt = new Int32Array(cap).fill(-1), keep = new Uint8Array(n / 3); let tris = 0, thin = 0;
  for (let t = n / 3 - 1; t >= 0; t--) {
    let a = vCell[cornerV[t * 3]], b = vCell[cornerV[t * 3 + 1]], c = vCell[cornerV[t * 3 + 2]];
    const qa = cubeOf[a], qb = cubeOf[b], qc = cubeOf[c];
    if (qa === qb || qb === qc || qc === qa) {
      if (qa === qb && qb === qc) continue; const o = qa === qb ? c : qb === qc ? a : b, d = qa === qb ? a : qb === qc ? b : a; // two cubes: the one with two corners and the other
      if (Math.hypot(ck[o * 3] - ck[d * 3], ck[o * 3 + 1] - ck[d * 3 + 1], ck[o * 3 + 2] - ck[d * 3 + 2]) >= LONG) { keep[t] = 2; tris++; thin++; }
      continue;
    }
    while (a > b || a > c) { const s = a; a = b; b = c; c = s; } // turned so that the smallest comes first: the side it faces stays the same
    let h = mix(Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791)) & mask, o, same = false;
    while ((o = triAt[h]) >= 0) { let d = vCell[cornerV[o * 3]], e = vCell[cornerV[o * 3 + 1]], f = vCell[cornerV[o * 3 + 2]]; while (d > e || d > f) { const s = d; d = e; e = f; f = s; } if (d === a && e === b && f === c) { same = true; break; } h = (h + 1) & mask; }
    if (same) continue; triAt[h] = t; keep[t] = 1; tris++;
  }
  if (!tris) return null;
  const at = new Int32Array(verts).fill(-1), from = new Int32Array(verts + thin * 3), idx = new Uint32Array(tris * 3); let used = 0, k = 0;
  for (let t = 0; t < n / 3; t++) if (keep[t]) for (let e = 0; e < 3; e++) { const w = cornerV[t * 3 + e]; if (keep[t] === 2) { from[used] = -1 - (index ? index[t * 3 + e] : t * 3 + e); idx[k++] = used++; continue; } if (at[w] < 0) { from[used] = w; at[w] = used++; } idx[k++] = at[w]; }
  const out = {};
  for (const name in attrs) {
    const { array, size } = attrs[name], a = new array.constructor(used * size);
    for (let i = 0; i < used; i++) { const s = (from[i] < 0 ? -1 - from[i] : vSrc[from[i]]) * size; for (let e = 0; e < size; e++) a[i * size + e] = array[s + e]; }
    if (name === 'position') for (let i = 0; i < used; i++) { if (from[i] < 0) continue; const c = vCell[from[i]]; for (let e = 0; e < 3; e++) a[i * 3 + e] = sum[c * 3 + e] / cnt[c]; if (N && N[vSrc[from[i]] * 3 + 1] > 0.7 && strong(tone[c])) a[i * 3 + 1] += cell * 0.5; }
    out[name] = { array: a, size };
  }
  return { attrs: out, index: used < 65536 ? new Uint16Array(idx) : idx, tris };
}

/** Where a shape is looked at from: 8 ways round at 20 and 50 degrees up, from straight above, and the same from below at 35 degrees (the sun's shadow is drawn from the faces turned away from it). */
const VIEWS = (() => { const l = [[0, 1, 0], [0, -1, 0]]; for (const up of [20, 50, -35]) for (let k = 0; k < 8; k++) { const a = (k + (up === 50 ? 0.5 : 0)) * Math.PI / 4, e = up * Math.PI / 180; l.push([Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)]); } return l; })();
/** Takes out what nobody can see: the triangles that are hidden behind others from every one of VIEWS (the inside of a hull, the back of a plate). r: what simplify() gave, cell: the same width.
 *  A triangle less than a cube behind the one in front of it stays, so nothing that can be seen is lost. both: the material shows both sides. */
export function outside(r, cell, both = false) {
  const P = r.attrs.position.array, I = r.index, n = r.tris, seen = new Uint8Array(n), nv = P.length / 3, X = new Float32Array(nv), Y = new Float32Array(nv), Z = new Float32Array(nv); let found = 0, D = new Float32Array(0);
  for (const [dx, dy, dz] of VIEWS) {
    const flat = Math.hypot(dx, dz), rx = flat > 0.01 ? -dz / flat : 1, rz = flat > 0.01 ? dx / flat : 0, ux = -rz * dy, uy = rz * dx - rx * dz, uz = rx * dy; // right (rx, 0, rz), up = d x right up to the sign: only a pair of axes across the view is needed
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let v = 0; v < nv; v++) { const a = P[v * 3], b = P[v * 3 + 1], c = P[v * 3 + 2], x = (X[v] = (a * rx + c * rz) / cell), y = (Y[v] = (a * ux + b * uy + c * uz) / cell); Z[v] = (a * dx + b * dy + c * dz) / cell; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const w = Math.min(512, Math.ceil(x1 - x0) + 2), h = Math.min(512, Math.ceil(y1 - y0) + 2); if (D.length < w * h) D = new Float32Array(w * h); D.fill(-1e9, 0, w * h);
    const faces = (t) => { const a = I[t * 3], b = I[t * 3 + 1], c = I[t * 3 + 2], ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2], ex = P[b * 3] - ax, ey = P[b * 3 + 1] - ay, ez = P[b * 3 + 2] - az, fx = P[c * 3] - ax, fy = P[c * 3 + 1] - ay, fz = P[c * 3 + 2] - az; return (ey * fz - ez * fy) * dx + (ez * fx - ex * fz) * dy + (ex * fy - ey * fx) * dz > 0; };
    for (let t = 0; t < n; t++) {
      if (!both && !faces(t)) continue;
      const a = I[t * 3], b = I[t * 3 + 1], c = I[t * 3 + 2], ax = X[a] - x0, ay = Y[a] - y0, bx = X[b] - x0, by = Y[b] - y0, cx = X[c] - x0, cy = Y[c] - y0, area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(area) < 1e-6) continue;
      const i0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), i1 = Math.min(w - 1, Math.floor(Math.max(ax, bx, cx) - 0.5)), j0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), j1 = Math.min(h - 1, Math.floor(Math.max(ay, by, cy) - 0.5));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const px = i + 0.5, py = j + 0.5, q = ((px - ax) * (cy - ay) - (cx - ax) * (py - ay)) / area, s = ((bx - ax) * (py - ay) - (px - ax) * (by - ay)) / area; if (q < 0 || s < 0 || q + s > 1) continue;
        const z = Z[a] + (Z[b] - Z[a]) * q + (Z[c] - Z[a]) * s, k = j * w + i; if (z > D[k]) D[k] = z;
      }
    }
    for (let t = 0; t < n; t++) {
      if (seen[t] || (!both && !faces(t))) continue;
      const a = I[t * 3], b = I[t * 3 + 1], c = I[t * 3 + 2];
      for (let e = 0; e < 4; e++) { // its middle, and a place towards each corner
        const wa = e === 1 ? 0.8 : e ? 0.1 : 1 / 3, wb = e === 2 ? 0.8 : e ? 0.1 : 1 / 3, wc = 1 - wa - wb, i = Math.floor(X[a] * wa + X[b] * wb + X[c] * wc - x0), j = Math.floor(Y[a] * wa + Y[b] * wb + Y[c] * wc - y0);
        if (i < 0 || j < 0 || i >= w || j >= h || Z[a] * wa + Z[b] * wb + Z[c] * wc >= D[j * w + i] - 0.75) { seen[t] = 1; found++; break; }
      }
    }
  }
  if (found === n || !found) return r;
  const at = new Int32Array(nv).fill(-1), from = [], idx = []; for (let t = 0; t < n; t++) if (seen[t]) for (let e = 0; e < 3; e++) { const v = I[t * 3 + e]; if (at[v] < 0) { at[v] = from.length; from.push(v); } idx.push(at[v]); }
  const out = {}; for (const name in r.attrs) { const { array, size } = r.attrs[name], a = new array.constructor(from.length * size); from.forEach((v, i) => { for (let e = 0; e < size; e++) a[i * size + e] = array[v * size + e]; }); out[name] = { array: a, size }; }
  return { attrs: out, index: from.length < 65536 ? new Uint16Array(idx) : new Uint32Array(idx), tris: found };
}

/** One shape a stage, each made from the one before; cells: the widths of the cubes, from fine to coarse. null when the first stage saves too little to be worth it. */
export function slim(attrs, index, cells, both = false) {
  const n = (index ? index.length : attrs.position.array.length / 3) / 3, out = []; let r = { attrs, index, tris: n };
  for (const cell of cells) { const s = simplify(r.attrs, r.index, cell); if (!s) break; r = outside(s, cell, both); out.push(r); }
  if (!out.length || out[0].tris > n * 0.85) return null;
  while (out.length < cells.length) out.push(out[out.length - 1]); // nothing left of it at this size: the last shape that had something
  return out;
}

/** The stages: up to how many pixels long a vehicle (or how many high a man) is when it is used. A cube is CELL of a pixel wide at the top of its stage, never more. */
export const CELL = 0.9;
export const STAGES = [68, 32, 15], MEN = [36, 17];
/** The stage for this size on the screen; was: the stage it has now (it changes back only when it is clearly bigger, so nothing flickers between two shapes). */
export function stageOf(px, was = -1, list = STAGES) { let s = 0; for (let i = 1; i < list.length; i++) if (px <= list[i] * (was >= i ? 1 : 0.88)) s = i; return s; }
