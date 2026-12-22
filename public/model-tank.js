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

/** Collects geometry per colour; flush() merges it into one mesh per colour. */
export function collector(S, ox = 0) {
  const by = new Map();
  const add = (geo, col) => (by.get(col) || by.set(col, []).get(col)).push(geo.index ? geo.toNonIndexed() : geo);
  const place = (geo, x, y, z) => { geo.translate((x - ox) * S, z * S, y * S); return geo; };
  return {
    // box: centre (x, y), length L (forward), width W (sideways), from z up to z + h
    box(x, y, L, W, z, h, col) { add(place(new THREE.BoxGeometry(L * S, h * S, W * S).translate(0, (h * S) / 2, 0), x, y, z), col); },
    // a side profile [[x, z], ...] pulled out sideways from y0 to y1
    prism(profile, y0, y1, col) {
      const sh = new THREE.Shape(profile.map(([x, z]) => new THREE.Vector2((x - ox) * S, z * S)));
      const g = new THREE.ExtrudeGeometry(sh, { depth: (y1 - y0) * S, bevelEnabled: false });
      g.translate(0, 0, y0 * S);
      add(g, col);
    },
    // wheel with its axle sideways: centre (x, z), radius r, from y0 to y1
    wheel(x, z, r, y0, y1, col) {
      const g = new THREE.CylinderGeometry(r * S, r * S, (y1 - y0) * S, 14);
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
      const g = new THREE.CylinderGeometry(r * S, r * S, h * S, 14);
      g.translate((x - ox) * S, (z + h / 2) * S, y * S);
      add(g, col);
    },
    // tube along x: from x0 to x1, centre (y, z), radius r
    tube(x0, x1, y, z, r, col) {
      const g = new THREE.CylinderGeometry(r * S, r * S, (x1 - x0) * S, 12);
      g.rotateZ(Math.PI / 2);
      g.translate(((x0 + x1) / 2 - ox) * S, z * S, y * S);
      add(g, col);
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
