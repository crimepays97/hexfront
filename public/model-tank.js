// model-tank.js - what several vehicle models share: the collector that merges geometry per colour, groups that turn about a pivot, the open hatch
// (cupola) and the commander in it. (The battle tank and the Mosquito lived here until 22.12.2026: now model-kampfpanzer.js, model-mosquito.js.)
// Units are field units, like models3d.js: x forward, y sideways, z height. All parts are merged per colour (a few draw calls).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';

const GREY = sand('#9aa1a6', 0.6), LIGHT = sand('#cfd4d3', 0.5), DARK = '#2a2e30', BLACK = '#17191a';

/** A group that turns about a pivot: geometry is given in field coordinates and moves with it. rel = the pivot relative to the parent's pivot. */
export function pivotGroup(parent, pivot, rel, S) {
  const G = new THREE.Group(), I = new THREE.Group();
  G.position.set(rel[0] * S, rel[2] * S, rel[1] * S);
  I.position.set(-pivot[0] * S, -pivot[2] * S, -pivot[1] * S);
  G.add(I); parent.add(G);
  return { G, I };
}

/** How the shared shapes are cut (Bene 01.01.2027: "model quality is still a bit too Lego-like"). All chosen by the AI.
 *  min: a box thinner than this keeps its sharp edges (small parts: nobody sees a bevel there, and it would cost triangles for nothing). */
export const EDGE = { on: true, min: 2.4, part: 0.16, most: 0.9, wheel: 22, tube: 16, post: 18, round: 1.6, flat: 6, thick: 0.9, fine: 1.5, hullMost: 2.0, hullPart: 0.2, loft: 12 }; // loft: a hull of more points is a slice of a lofted body (Narco-Pickup, helicopters): rounding each slice would cut a groove between them // hullMost, hullPart: a body panel is rounded far more than a plate is bevelled // round: so many more sides for every round part of a machine; flat: up to this many sides a part is meant to be angular (a nut, a hexagonal hatch); thick: a thinner bar stays as it was (bolts, handles, cables: hundreds of them, and nobody sees their sides)
const SGN = [-1, 1];
/** A box with broken edges, centred on the origin: the six faces drawn in, a strip along every edge, a triangle on every corner.
 *  Every corner point carries the normal of the face it lies on, so the light runs round the edge as on rolled or cast steel.
 *  44 triangles instead of 12. Not indexed, with position, normal and uv like BoxGeometry. */
export function bevelBox(X, Y, Z, b) {
  const P = [], N = [], U = [], h = [X / 2, Y / 2, Z / 2];
  const pt = (s, ax) => s.map((v, i) => v * (i === ax ? h[i] : h[i] - b)); // the corner s, lying on the face of axis ax
  const tri = (a, b2, c) => { // wound so that it faces outwards
    const [p, q, r] = [a.p, b2.p, c.p], ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, out = nx * (p[0] + q[0] + r[0]) + ny * (p[1] + q[1] + r[1]) + nz * (p[2] + q[2] + r[2]);
    for (const v of out >= 0 ? [a, b2, c] : [a, c, b2]) { P.push(...v.p); N.push(...v.n); U.push(...v.u); }
  };
  const v = (s, ax) => { const o = [0, 1, 2].filter((i) => i !== ax), n = [0, 0, 0]; n[ax] = s[ax]; return { p: pt(s, ax), n, u: [(s[o[0]] + 1) / 2, (s[o[1]] + 1) / 2] }; };
  const quad = (a, b2, c, d) => { tri(a, b2, c); tri(a, c, d); };
  for (let ax = 0; ax < 3; ax++) {
    const [i, j] = [0, 1, 2].filter((k) => k !== ax), at = (sa, si, sj) => { const s = [0, 0, 0]; s[ax] = sa; s[i] = si; s[j] = sj; return s; };
    for (const sa of SGN) quad(v(at(sa, -1, -1), ax), v(at(sa, 1, -1), ax), v(at(sa, 1, 1), ax), v(at(sa, -1, 1), ax)); // the face
    for (const si of SGN) for (const sj of SGN) quad(v(at(-1, si, sj), i), v(at(1, si, sj), i), v(at(1, si, sj), j), v(at(-1, si, sj), j)); // the strip along the edge that runs in ax
  }
  for (const x of SGN) for (const y of SGN) for (const z of SGN) tri(v([x, y, z], 0), v([x, y, z], 1), v([x, y, z], 2));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  return g;
}
/** A convex body with every edge broken (Bene 01.01.2027: "nicht so boxy"): the general form of bevelBox. Every corner is drawn back into each
 *  of the faces that meet in it, the hull of those points has the old faces a little smaller, a strip along every edge and a facet on every corner;
 *  every point keeps the normal of the face it lies in, so the light runs round the edges and the body reads as pressed or cast, not as cut from a
 *  block. V = points (Vector3, already scaled), S = size of a model unit. Returns null where the body is too small or too finely cut for it. */
export function roundHull(V, S) {
  const g0 = new ConvexGeometry(V), P = g0.attributes.position, N = g0.attributes.normal, box = new THREE.Box3().setFromBufferAttribute(P), ext = box.getSize(new THREE.Vector3()), size = ext.length();
  if (Math.min(ext.x, ext.y, ext.z) < EDGE.min * S) return null;
  const faces = [], fk = new Map(), verts = new Map(), qn = 100, qd = 2000 / size, qp = 20000 / size, a = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Vector3(); let short = Infinity;
  for (let t = 0; t < P.count; t += 3) {
    n.fromBufferAttribute(N, t); a.fromBufferAttribute(P, t); const d = n.dot(a), key = Math.round(n.x * qn) + ',' + Math.round(n.y * qn) + ',' + Math.round(n.z * qn) + ',' + Math.round(d * qd);
    let fi = fk.get(key); if (fi === undefined) { fi = faces.length; faces.push({ n: n.clone(), d }); fk.set(key, fi); }
    for (let k = 0; k < 3; k++) {
      a.fromBufferAttribute(P, t + k); c.fromBufferAttribute(P, t + ((k + 1) % 3)); const l = a.distanceTo(c); if (l > 1e-9 && l < short) short = l;
      const vk = Math.round(a.x * qp) + ',' + Math.round(a.y * qp) + ',' + Math.round(a.z * qp); let v = verts.get(vk); if (!v) verts.set(vk, (v = { p: a.clone(), f: new Set() })); v.f.add(fi);
    }
  }
  if (short < EDGE.fine * S) return null; // finely cut already: its small faces would vanish
  const b = Math.min(EDGE.hullMost * S, Math.min(ext.x, ext.y, ext.z) * EDGE.hullPart, short * 0.34), pts = [], m = new THREE.Vector3(), tg = new THREE.Vector3();
  for (const v of verts.values()) {
    m.set(0, 0, 0); for (const fi of v.f) m.add(faces[fi].n); if (v.f.size < 3 || m.lengthSq() < 1e-8) { pts.push(v.p); continue; } m.normalize();
    for (const fi of v.f) { const fn = faces[fi].n; tg.copy(m).addScaledVector(fn, -m.dot(fn)); const l = tg.length(); pts.push(l < 1e-4 ? v.p.clone() : v.p.clone().addScaledVector(tg, -b / l)); }
  }
  let g; try { g = new ConvexGeometry(pts); } catch { return null; }
  const Q = g.attributes.position, M = g.attributes.normal;
  for (let i = 0; i < Q.count; i++) { a.fromBufferAttribute(Q, i); let best = 0, bd = Infinity; for (let f = 0; f < faces.length; f++) { const e = Math.abs(faces[f].n.dot(a) - faces[f].d); if (e < bd) { bd = e; best = f; } } const fn = faces[best].n; M.setXYZ(i, fn.x, fn.y, fn.z); }
  return g;
}
/** The box of a model: with broken edges where it is big enough. Sizes in model units. */
function boxOf(L, h, W, S) {
  const m = Math.min(L, h, W);
  if (!EDGE.on || !(m >= EDGE.min)) return new THREE.BoxGeometry(L * S, h * S, W * S);
  return bevelBox(L * S, h * S, W * S, Math.min(EDGE.most, m * EDGE.part) * S);
}
/** A wheel lying along y: a tyre with round shoulders instead of a plain disc. */
function tyre(r, w) {
  const s = Math.min(w * 0.24, r * 0.16), pts = [[0, -w / 2], [r - s, -w / 2], [r - s * 0.3, -w / 2 + s * 0.3], [r, -w / 2 + s], [r, w / 2 - s], [r - s * 0.3, w / 2 - s * 0.3], [r - s, w / 2], [0, w / 2]];
  return new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), EDGE.wheel);
}
/** Collects geometry per colour; flush() merges it into one mesh per colour. */
export function collector(S, ox = 0) {
  const by = new Map();
  const add = (geo, col) => (by.get(col) || by.set(col, []).get(col)).push(geo.index ? geo.toNonIndexed() : geo);
  const place = (geo, x, y, z) => { geo.translate((x - ox) * S, z * S, y * S); return geo; };
  return {
    // box: centre (x, y), length L (forward), width W (sideways), from z up to z + h
    box(x, y, L, W, z, h, col) { add(place(boxOf(L, h, W, S).translate(0, (h * S) / 2, 0), x, y, z), col); },
    // a side profile [[x, z], ...] pulled out sideways from y0 to y1
    prism(profile, y0, y1, col) {
      const sh = new THREE.Shape(profile.map(([x, z]) => new THREE.Vector2((x - ox) * S, z * S)));
      const g = new THREE.ExtrudeGeometry(sh, { depth: (y1 - y0) * S, bevelEnabled: false });
      g.translate(0, 0, y0 * S);
      add(g, col);
    },
    // wheel with its axle sideways: centre (x, z), radius r, from y0 to y1
    wheel(x, z, r, y0, y1, col) {
      const g = EDGE.on ? tyre(r * S, Math.abs(y1 - y0) * S) : new THREE.CylinderGeometry(r * S, r * S, (y1 - y0) * S, 14);
      g.rotateX(Math.PI / 2);
      g.translate((x - ox) * S, z * S, ((y0 + y1) / 2) * S);
      add(g, col);
    },
    // a square bar from point p0 to point p1 (x, y, z), thickness t: arms and legs
    limb(p0, p1, t, col) {
      const A = new THREE.Vector3((p0[0] - ox) * S, p0[2] * S, p0[1] * S), B = new THREE.Vector3((p1[0] - ox) * S, p1[2] * S, p1[1] * S);
      const d = B.clone().sub(A), len = d.length() || 1e-6;
      const g = new THREE.BoxGeometry(len, t * S, t * S);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.divideScalar(len)));
      g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
      add(g, col);
    },
    // convex hull of points [x, y, z]: faceted organic shapes (torso, head, boots, tapered limbs) with few polygons
    // the same with every edge broken where the body is big enough (roundHull): the bodies of machines
    hullR(pts, col) { const V = pts.map((p) => new THREE.Vector3((p[0] - ox) * S, p[2] * S, p[1] * S)), g = (EDGE.on && pts.length <= EDGE.loft && roundHull(V, S)) || new ConvexGeometry(V); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); add(g, col); },
    hull(pts, col) { const g = new ConvexGeometry(pts.map((p) => new THREE.Vector3((p[0] - ox) * S, p[2] * S, p[1] * S))); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); add(g, col); }, // (uv: the other parts have one, merging needs the same attributes)
    // round limb from p0 to p1, radius r0 at p0 growing/shrinking to r1 at p1 (a few sides: soft, but still low poly)
    rod(p0, p1, r0, r1, col, seg = 7) {
      const A = new THREE.Vector3((p0[0] - ox) * S, p0[2] * S, p0[1] * S), B = new THREE.Vector3((p1[0] - ox) * S, p1[2] * S, p1[1] * S);
      const d = B.clone().sub(A), len = d.length() || 1e-6;
      const g = new THREE.CylinderGeometry(r1 * S, r0 * S, len, seg, 1, false);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.divideScalar(len)));
      g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
      add(g, col);
    },
    // ellipsoid: centre (x, y, z), radii rx (forward), ry (sideways), rz (height): joints, hands, head, chest
    ball(x, y, z, rx, ry, rz, col, seg = 8) {
      const g = new THREE.SphereGeometry(1, seg, Math.max(5, seg - 3));
      g.scale(rx * S, rz * S, ry * S);
      add(place(g, x, y, z), col);
    },
    // upright cylinder: centre (x, y), radius r, from z up to z + h
    post(x, y, r, z, h, col) {
      const g = new THREE.CylinderGeometry(r * S, r * S, h * S, EDGE.on ? EDGE.post : 14);
      g.translate((x - ox) * S, (z + h / 2) * S, y * S);
      add(g, col);
    },
    // tube along x: from x0 to x1, centre (y, z), radius r
    tube(x0, x1, y, z, r, col) {
      const g = new THREE.CylinderGeometry(r * S, r * S, (x1 - x0) * S, EDGE.on ? EDGE.tube : 12);
      g.rotateZ(Math.PI / 2);
      g.translate(((x0 + x1) / 2 - ox) * S, z * S, y * S);
      add(g, col);
    },
    // a box with broken edges, turned by ang about the upright axis: centre (x, y), from z up by h, bevel b (model units)
    bbox(x, y, L, W, z, h, col, ang, b) {
      const g = bevelBox(L * S, h * S, W * S, b * S); if (ang) g.rotateY(-ang);
      add(place(g.translate(0, (h * S) / 2, 0), x, y, z), col);
    },
    // geometry already in model coordinates (scaled, x shifted by ox): for shapes the methods above cannot make
    raw(geo, col) { add(geo, col); },
    flush(parent, mat) {
      // one mesh for all colours: every vertex carries its colour (one draw call per rigid part instead of one per colour)
      const all = [], c = new THREE.Color();
      for (const [col, gs] of by) {
        c.set(col);
        for (const g of gs) {
          const n = g.attributes.position.count, a = new Float32Array(n * 3);
          for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
          g.setAttribute('color', new THREE.BufferAttribute(a, 3));
          all.push(g);
        }
      }
      if (all.length) {
        const m = new THREE.Mesh(mergeGeometries(all, false), mat('vc'));
        m.castShadow = m.receiveShadow = true;
        parent.add(m);
      }
      by.clear();
    },
  };
}

// ---------- hatch and commander, built from faceted parts (docs/packages/welt-stilsprache.md) ----------
// (the helpers of model-parts.js import collector() from this file: a circular import that is fine, nothing of it runs at module level)
import { parts, sand } from './model-parts.js';

const SKIN = '#c9a07e', GLASS = '#1d3a46';
const KO = Math.cos(Math.PI / 8);
/** Octagon ring around (cx, cy, cz): w wide (sideways), d deep (forward). */
const oct = (cx, cy, cz, w, d) => Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) * Math.PI) / 4; return [cx + (Math.cos(a) * d) / 2 / KO, cy + (Math.sin(a) * w) / 2 / KO, cz]; });
/** A stack of octagon rings = one faceted solid: rows [z, w, d, dx]. */
const loft = (P, cx, cy, rows, col) => P.hull(rows.flatMap(([z, w, d, dx = 0]) => oct(cx + dx, cy, z, w, d)), col);

/** A hatch: coaming drum, dark opening, three periscopes in front, optionally the lid standing open behind. z = roof height. */
export function cupola(P, x, y, z, rad, open) {
  P.disc(x, y, z, 0.8, rad, GREY, 8);
  P.disc(x, y, z + 0.8, 0.05, rad - 0.5, BLACK, 8); // the opening
  for (const a of [-0.8, 0, 0.8]) P.at(x + (rad + 0.4) * Math.cos(a), y + (rad + 0.4) * Math.sin(a), a, z + 0.15, (q) => q.bev(0, 0, 0.8, 1.5, 0, 0.9, GLASS, 0.15));
  if (open) { // the lid, hinged at the rear, standing up and leaning back
    const hx = x - rad * 0.95, hz = z + 0.8, w = rad - 0.2, len = rad * 2 - 0.5, d = [Math.cos(1.75), Math.sin(1.75)], n = [Math.sin(1.75), -Math.cos(1.75)], pts = [];
    for (const yy of [y - w, y + w]) for (const th of [0, 0.45]) for (const l of [0, len]) pts.push([hx + n[0] * th + d[0] * l, yy, hz + n[1] * th + d[1] * l]);
    P.hull(pts, LIGHT);
    P.box(hx - 0.8, y, 0.4, 1.6, hz + len * 0.45, 0.4, DARK); // the grip on the lid
  }
}

/** The commander: faceted torso, shoulders, head and helmet in the team shades, hands on the coaming. A group of its own at the hatch
 *  (x, y, z = height of the coaming top) so that he can look about and duck when the gun fires. Returns the group; z0 is kept in userData. */
export function commander(parent, mat, S, sh, ox, x, y, z, grip) { // grip = [forward, height]: both hands reach for a gun there (a hatch gunner) instead of resting on the coaming
  const G = new THREE.Group(), P = parts(S);
  G.position.set((x - ox) * S, z * S, y * S); G.userData.z0 = z; G.userData.ox = ox;
  parent.add(G);
  loft(P, 0, 0, [[-0.8, 3.2, 2.2], [1.0, 4.3, 2.6], [2.7, 4.6, 2.5], [3.1, 3.0, 1.9]], sh.T); // torso and shoulders
  loft(P, 0.1, 0, [[1.0, 4.45, 2.8], [2.5, 4.7, 2.7]], sh.D); // vest
  for (const s of [-1, 1]) {
    P.box(0, s * 2.2, 1.5, 1.3, 2.6, 0.4, sh.C); // shoulder patch: the team shows from above
    if (grip) { P.tube([0, s * 2.3, 2.4], [grip[0] * 0.55, s * 2.0, grip[1] - 0.5], 0.75, 0.65, sh.T, 6); P.tube([grip[0] * 0.55, s * 2.0, grip[1] - 0.5], [grip[0] - 0.3, s * 0.9, grip[1]], 0.62, 0.55, sh.T, 6); P.box(grip[0], s * 0.9, 0.9, 0.9, grip[1] - 0.4, 0.8, SKIN); } // upper arm, forearm, hand on the spade grip
    else { P.tube([0, s * 2.3, 2.4], [1.2, s * 2.2, 0.5], 0.75, 0.65, sh.T, 6); // arm resting on the coaming
    P.box(1.35, s * 2.1, 0.9, 0.9, 0.05, 0.6, SKIN); } // hand
    P.box(0.2, s * 1.65, 0.8, 0.5, 4.2, 1.0, DARK); // headset
  }
  P.tube([0, 0, 2.8], [0.3, 0, 3.6], 0.8, 0.8, SKIN, 6); // neck
  loft(P, 0.3, 0, [[3.4, 1.45, 1.6], [4.1, 1.95, 2.25], [5.0, 2.05, 2.4], [5.7, 1.8, 2.1], [6.05, 1.1, 1.3]], SKIN); // head
  loft(P, 0.2, 0, [[4.95, 2.75, 3.1], [5.65, 2.8, 3.2], [6.25, 2.3, 2.65], [6.55, 1.3, 1.5]], sh.T); // helmet shell
  P.box(1.6, 0, 0.5, 2.3, 5.25, 0.3, DARK); // helmet front edge
  P.box(1.5, 0, 0.4, 2.0, 4.55, 0.5, BLACK); // goggles
  P.flush(G, mat);
  return G;
}
/** The commander at work: looks about slowly, looks straight ahead while the unit has a target, ducks into the hatch at a shot. */
export function poseCommander(G, S, u, t, phase) {
  const k = Math.min(1, (u.rc || 0) * 1.8), calm = u.tg ? 0.2 : 1;
  G.position.y = (G.userData.z0 - 3.6 * k) * S;
  G.rotation.y = (Math.sin(t / 1700 + phase) * 0.5 + Math.sin(t / 650 + phase * 2) * 0.12) * calm;
}
