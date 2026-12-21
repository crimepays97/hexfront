// model-tank.js - the battle tank, modelled on the German KF51 Panther: low angular hull with side skirts, six road wheels a side,
// wedge turret with cheek armour, long smoothbore gun with bore evacuator, remote weapon station, commander's sight, smoke
// dischargers, two antenna masts and a digital camouflage in the team colours.
// Units are field units, like models3d.js: x forward, y sideways, z height. All parts are merged per colour (a few draw calls).
import { PERF } from './perf.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';

const GREY = sand('#9aa1a6', 0.6), LIGHT = sand('#cfd4d3', 0.5), DARK = '#2a2e30', BLACK = '#17191a', ROLL = sand('#3b4144', 0.35), HUB = sand('#6d767b', 0.5), GOLD = '#d9b13a', LAMP = '#e8e1c0';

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

/** Digital camouflage: pixel patches on flat faces. face = 'top' (x0..x1, y0..y1 at height z) or 'side' (x0..x1, z0..z1 at y). */
export function camo(c, seed, pal, face, a0, a1, b0, b1, level, y = 0) {
  let s = seed >>> 0;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const cell = 2.2;
  for (let u = a0; u < a1 - 0.1; u += cell) {
    for (let v = b0; v < b1 - 0.1; v += cell) {
      const r = rnd();
      if (r < 0.34) continue; // the grey base stays visible
      const col = r < 0.62 ? pal[0] : r < 0.82 ? pal[1] : r < 0.93 ? pal[2] : LIGHT;
      const du = Math.min(cell * (1 + Math.floor(rnd() * 2) * 0.5), a1 - u), dv = Math.min(cell * (1 + Math.floor(rnd() * 2) * 0.5), b1 - v);
      if (face === 'top') c.box(u + du / 2, v + dv / 2, du, dv, level, 0.14, col);
      else c.box(u + du / 2, y, du, 0.14, v, dv, col);
    }
  }
}


// ---------- the two armoured vehicles, built from faceted parts (docs/packages/welt-stilsprache.md) with running gear that moves ----------
// (the helpers of model-parts.js import collector() from this file: a circular import that is fine, nothing of it runs at module level)
import { parts, PAL, wheelSet, trackSet, sand } from './model-parts.js';

const SKIN = '#c9a07e', GLASS = '#1d3a46';
const KO = Math.cos(Math.PI / 8);
/** Octagon ring around (cx, cy, cz): w wide (sideways), d deep (forward). */
const oct = (cx, cy, cz, w, d) => Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) * Math.PI) / 4; return [cx + (Math.cos(a) * d) / 2 / KO, cy + (Math.sin(a) * w) / 2 / KO, cz]; });
/** A stack of octagon rings = one faceted solid: rows [z, w, d, dx]. */
const loft = (P, cx, cy, rows, col) => P.hull(rows.flatMap(([z, w, d, dx = 0]) => oct(cx + dx, cy, z, w, d)), col);
/** Hull of cross sections, mirrored about y = 0: secs = [[x, [[half width, z], ...]], ...]. */
const sections = (P, secs, col) => P.hull(secs.flatMap(([x, rows]) => rows.flatMap(([hw, z]) => [[x, -hw, z], [x, hw, z]])), col);
const clamp = (v, lim) => Math.max(-lim, Math.min(lim, v));

/** A hatch: coaming drum, dark opening, three periscopes in front, optionally the lid standing open behind. z = roof height. */
function cupola(P, x, y, z, rad, open) {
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
function poseCommander(G, S, u, t, phase) {
  const k = Math.min(1, (u.rc || 0) * 1.8), calm = u.tg ? 0.2 : 1;
  G.position.y = (G.userData.z0 - 3.6 * k) * S;
  G.rotation.y = (Math.sin(t / 1700 + phase) * 0.5 + Math.sin(t / 650 + phase * 2) * 0.12) * calm;
}

/** Builds the tank into group g. Returns { tg, bg, ec, es, wheels, pose }: turret group, barrel group, and pose(u, t, m) for the running gear and the crew. */
export function buildTank({ g, mat, S, sh }) {
  // desert look (Ben 21.12.2026, reference: sand-coloured main battle tank in a desert town): sand body, soft patches, the team shows as small marks only
  const GREY = '#b39a6b', LIGHT = '#d6c496', DARK = '#3a3226', ROLL = '#4d4435', HUB = '#8a7f66';
  const pal = ['#a38b5c', '#c2ab7c', '#94804f'], ST = PAL.STEEL, RW = 3.0, ZW = 3.6, TY = 12.2, SKY = 15.35;
  const h = parts(S), hc = h.c;

  // ---- hull: faceted tub with a sloped glacis, engine deck, rear plate, skirts on brackets, mudguards ----
  sections(h, [[-21, [[9, 3.2], [9.8, 7.4], [8.8, 9.4]]], [12, [[9, 3.2], [9.8, 7.4], [8.8, 9.4]]], [21.5, [[9, 3.2], [9.4, 5.0], [8.4, 5.6]]]], GREY);
  h.bev(12.9, 0, 1.0, 15.2, 9.3, 0.9, LIGHT, 0.25); // splash plate on the glacis edge
  h.bev(-12.5, 0, 14, 9.6, 9.3, 0.55, DARK, 0.3); // engine deck grille
  for (let i = 0; i < 6; i++) h.box(-18.2 + i * 2.2, 0, 0.55, 8.4, 9.85, 0.25, BLACK);
  h.disc(-12.5, 0, 9.85, 0.3, 1.9, ST, 8); // fan cover
  h.bev(-8.5, -6.6, 3.8, 2.6, 9.3, 1.5, GREY, 0.25); // tool box
  h.bev(-21.5, 0, 0.8, 16.4, 3.6, 5.0, DARK, 0.3); // rear plate
  h.bev(-22.1, 0, 0.8, 10, 4.2, 3.2, DARK, 0.25); // exhaust grille
  for (let i = -2; i <= 2; i++) h.box(-22.5, i * 1.8, 0.25, 0.7, 4.7, 2.2, BLACK);
  for (const s of [-1, 1]) {
    h.bev(18.5, s * 7.2, 2.4, 2.4, 6.0, 1.8, DARK, 0.3); h.box(19.8, s * 7.2, 0.3, 1.6, 6.5, 0.9, LAMP); // lights
    h.bev(21.9, s * 5.2, 1.2, 1.4, 3.6, 1.6, ST, 0.25); // front tow eyes
    h.bev(-22.9, s * 6.6, 1.0, 1.4, 3.8, 1.6, ST, 0.25); // rear tow eyes
    h.tube([-19.5, s * 7.8, 9.95], [-4.5, s * 7.8, 9.95], 0.45, 0.45, PAL.GUN, 6); // tow cable
    for (let i = 0; i < 2; i++) h.box(-14 + i * 7, s * 7.8, 0.5, 1.2, 9.5, 0.95, BLACK); // clamps
    h.bev(-19.8, s * 7.8, 1.0, 1.5, 9.6, 0.8, ST, 0.15); h.bev(-4.2, s * 7.8, 1.0, 1.5, 9.6, 0.8, ST, 0.15);
    h.bev(0, s * 10.2, 42, 0.9, 3.2, 4.2, ROLL, 0.25); // the plate the running gear hangs on
    for (const x of [-12.4, -6.2, 6.2, 12.4]) h.bev(x, s * 11.2, 1.4, 1.8, 5.2, 1.4, ST, 0.2); // return roller brackets
    // mudguards over idler and sprocket
    for (const [x0, x1] of [[16.6, 25.4], [-16.6, -24.2]]) h.hull([s * 10.2, s * 14.8].flatMap((y) => [[x0, y, 8.4], [x0, y, 8.9], [x1, y, 7.6], [x1, y, 8.1]]), GREY);
    // skirt: five plates on brackets, each with its own camouflage and bolts
    for (let i = 0; i < 5; i++) {
      const x0 = -19 + i * 7.2;
      h.box(x0 + 3.3, s * SKY, 6.6, 0.8, 5.0, 4.0, GREY);
      for (const dx of [1.2, 5.4]) h.box(x0 + dx, s * 12.6, 0.9, 5.2, 8.45, 0.5, DARK);
      camo(hc, 31 + i * 7 + (s > 0 ? 40 : 0), pal, 'side', x0 + 0.3, x0 + 6.3, 5.3, 7.7, 0, s * (SKY + 0.43));
      h.box(x0 + 3.3, s * (SKY + 0.45), 6.0, 0.14, 8.0, 0.8, sh.C); // team stripe on the skirt
      h.box(x0 + 3.3, s * (SKY + 0.44), 6.5, 0.12, 5.0, 1.3, '#8a7550'); // dust at the foot of the skirt
    }
  }
  // stowage (reference: bundles and cans on the hull): tarpaulin roll, jerrycans, ammunition crate on the engine deck
  h.tube([-18.6, -4.2, 10.6], [-18.6, 4.2, 10.6], 1.1, 1.1, PAL.CANVAS, 8);
  for (const y of [-6.4, -4.6]) h.bev(-15.2, y, 1.8, 1.4, 9.3, 2.4, PAL.OLIVE, 0.2);
  h.bev(-15.4, 5.0, 3.6, 3.0, 9.3, 1.7, '#6b6a4d', 0.25);
  h.disc(9.8, 0, 9.3, 0.7, 2.2, GREY, 8); h.disc(9.8, 0, 10.0, 0.3, 1.9, LIGHT, 8); h.box(9.8, 0, 1.4, 0.5, 10.3, 0.25, DARK); // driver's hatch
  for (const y of [-2.2, 0, 2.2]) h.bev(11.9, y, 0.8, 1.4, 9.5, 0.8, GLASS, 0.12); // driver's periscopes
  camo(hc, 11, pal, 'top', -3, 12, -8.6, 8.6, 9.3);
  for (const s of [-1, 1]) camo(hc, 12 + (s > 0 ? 5 : 0), pal, 'top', -20.5, -3, s > 0 ? 4.9 : -8.6, s > 0 ? 8.6 : -4.9, 9.3); // the engine deck keeps its grille in the middle
  h.flush(g, mat);

  // ---- running gear: tracks, wheels, sprockets, return rollers (all instanced, one draw call each) ----
  const path = [[-17.5, 7.6], [18.5, 7.6]];
  for (const a of [60, 30, 0, -30, -60, -90]) path.push([21.5 + 3.3 * Math.cos((a * Math.PI) / 180), ZW + 3.3 * Math.sin((a * Math.PI) / 180)]);
  for (const a of [-90, -120, -150, -180, -210, -240]) path.push([-20.5 + 3.3 * Math.cos((a * Math.PI) / 180), ZW + 3.3 * Math.sin((a * Math.PI) / 180)]);
  const tracks = trackSet(g, mat, S, path, [-TY, TY], 2.6, (p) => p.slab([-0.95, 0.95, -1.95, 1.95, -0.3], [-0.7, 0.7, -1.6, 1.6, 0.42], DARK));
  const road = [], spr = [], rol = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) road.push({ x: -15.5 + i * 6.2, y: s * TY, z: ZW, r: RW });
    road.push({ x: 21.5, y: s * TY, z: ZW, r: RW }); // the idler
    spr.push({ x: -20.5, y: s * TY, z: ZW, r: RW });
    for (const x of [-12.4, -6.2, 6.2, 12.4]) rol.push({ x, y: s * TY, z: 6.3, r: 1.0 });
  }
  const roadSet = wheelSet(g, mat, S, road, (p) => {
    p.tube([0, -1.6, 0], [0, 1.6, 0], RW, RW, BLACK, 10); // rubber rim
    p.tube([0, -1.8, 0], [0, 1.8, 0], 2.1, 2.1, HUB, 10); // steel wheel body
    for (let k = 0; k < 3; k++) { const a = (k * 2 * Math.PI) / 3; p.tube([Math.cos(a) * 1.3, -2.0, Math.sin(a) * 1.3], [Math.cos(a) * 1.3, 2.0, Math.sin(a) * 1.3], 0.28, 0.28, BLACK, 4); } // bolts (they show the turning)
  });
  const sprSet = wheelSet(g, mat, S, spr, (p) => {
    for (const s of [-1, 1]) p.tube([0, s * 0.6, 0], [0, s * 1.6, 0], 2.5, 2.5, ST, 10);
    p.tube([0, -1.2, 0], [0, 1.2, 0], 1.0, 1.0, HUB, 6);
    for (let k = 0; k < 8; k++) { const a = (k * 2 * Math.PI) / 8; p.tube([Math.cos(a) * 2.0, 0, Math.sin(a) * 2.0], [Math.cos(a) * 3.15, 0, Math.sin(a) * 3.15], 0.55, 0.4, HUB, 4); } // teeth
  });
  const rolSet = wheelSet(g, mat, S, rol, (p) => p.tube([0, -0.9, 0], [0, 0.9, 0], 1.0, 1.0, BLACK, 6));

  // ---- turret (turns with the target): wedge body, cheek armour, mantlet, hatches, remote weapon station, basket, masts ----
  const tg = new THREE.Group();
  tg.position.set(-1.5 * S, 0, 0);
  g.add(tg);
  const t = parts(S, -1.5), tc = t.c;
  t.disc(-1.5, 0, 9.3, 0.6, 7.0, DARK, 12); // turret ring
  sections(t, [[-14, [[6.6, 9.8], [7.4, 13.0], [5.6, 15.7]]], [-12, [[7.4, 9.8], [7.4, 13.4], [5.8, 16.2]]], [6, [[7.4, 9.8], [7.4, 13.6], [5.8, 16.2]]], [12, [[6.0, 9.8], [6.4, 13.0], [4.8, 14.6]]]], GREY);
  for (const s of [-1, 1]) {
    t.hull([2.0, 13.2].flatMap((x, k) => [[x, s * 7.0, 9.8], [x, s * 7.0, k ? 13.6 : 14.6], [x, s * 9.2, k ? 12.8 : 13.6], [x, s * 10.0, 11.0], [x, s * 10.0, 9.8]]), GREY); // cheek armour wedge
    for (let i = 0; i < 4; i++) { const x = 4.8 + i * 1.9; t.tube([x, s * 8.4, 13.2], [x, s * 8.9, 14.8], 0.5, 0.5, DARK, 6); } // smoke dischargers
    camo(tc, 91 + (s > 0 ? 9 : 0), pal, 'side', -11.5, 5.5, 10.2, 13.2, 0, s * 7.45);
  }
  t.bev(14, 0, 3.4, 7.2, 10.2, 5.2, ROLL, 0.5); // gun mantlet
  t.tube([15.6, 0, 12.8], [15.95, 0, 12.8], 1.9, 1.9, BLACK, 8);
  cupola(t, 1, 3.0, 16.2, 2.5, true); // commander's hatch with the lid up
  t.disc(-8.5, 3.4, 16.2, 0.5, 2.2, GREY, 8); t.disc(-8.5, 3.4, 16.7, 0.3, 1.9, LIGHT, 8); t.box(-8.5, 3.4, 1.4, 0.5, 17.0, 0.25, DARK); // loader's hatch, shut
  for (const y of [2.0, 4.8]) t.bev(-6.5, y, 0.8, 1.2, 16.4, 0.7, GLASS, 0.12);
  t.bev(3, -3.2, 2.8, 2.4, 16.2, 1.4, DARK, 0.3); t.bev(3.2, -3.2, 2.2, 1.8, 17.6, 1.6, ROLL, 0.3); t.box(4.4, -3.2, 0.3, 1.2, 18.0, 0.6, GOLD); // panoramic sight
  t.disc(-6.5, -3.6, 16.2, 0.8, 1.7, DARK, 8); t.bev(-6.5, -3.6, 3.2, 2.2, 17.0, 1.6, ROLL, 0.3); t.tube([-5, -3.6, 18.0], [-0.4, -3.6, 18.0], 0.3, 0.3, BLACK, 6); t.box(-6.4, -2.1, 1.6, 0.8, 17.2, 1.0, DARK); t.box(-5.2, -3.6, 0.3, 0.9, 18.2, 0.7, GOLD); // remote weapon station
  // stowage basket on the rear: frame bars, a roll, a crate
  t.box(-16.3, 0, 4.2, 11, 10.2, 0.4, ST);
  for (const y of [-5.4, -1.8, 1.8, 5.4]) t.box(-18.3, y, 0.4, 0.4, 10.4, 4.0, ST);
  for (const z of [12.2, 14.2]) { t.box(-18.3, 0, 0.4, 11.2, z, 0.35, ST); for (const s of [-1, 1]) t.box(-16.3, s * 5.6, 4.2, 0.4, z, 0.35, ST); }
  t.tube([-16.4, -4.6, 11.4], [-16.4, 0.4, 11.4], 1.3, 1.3, PAL.CANVAS, 8); t.crate(-16.3, 3.2, 10.6, 0.1, 3.0, 3.6, 2.6); t.tube([-16.4, -5.0, 13.8], [-16.4, 5.0, 13.8], 0.7, 0.7, PAL.CANVAS, 6);
  for (const [x, y, hh] of [[-11.6, 5.0, 33], [-2.4, -5.0, 31]]) { t.tube([x, y, 16.2], [x, y, 17.4], 0.9, 0.9, BLACK, 6); t.tube([x, y, 17.4], [x, y, hh], 0.22, 0.14, BLACK, 4); } // masts
  camo(tc, 77, pal, 'top', -10, 6, -5.6, 5.6, 16.1);
  t.box(-8.2, 0, 4.6, 4.6, 16.2, 0.2, sh.C); t.box(7.8, 0, 3.0, 3.0, 14.6, 0.2, sh.C); // team marks on the turret roof
  t.flush(tg, mat);
  const cmd = commander(tg, mat, S, sh, -1.5, 1, 3.0, 17.0);
  cmd.userData.crew = true; // a wreck has no crew (buildWreck)

  // ---- gun (slides back when it fires): faceted barrel, dust boot, thermal sleeve with bands, bore evacuator, muzzle brake ----
  const bg = new THREE.Group();
  tg.add(bg);
  const gn = parts(S, -1.5);
  gn.tube([15, 0, 12.8], [38.4, 0, 12.8], 0.8, 0.8, DARK, 8);
  gn.tube([15.6, 0, 12.8], [19.0, 0, 12.8], 1.5, 1.25, BLACK, 8); // dust boot
  gn.tube([19.0, 0, 12.8], [33.5, 0, 12.8], 1.0, 1.0, ROLL, 8); // thermal sleeve
  for (const x of [20.5, 25, 32.4]) gn.tube([x, 0, 12.8], [x + 0.5, 0, 12.8], 1.15, 1.15, BLACK, 8);
  gn.tube([27.2, 0, 12.8], [27.9, 0, 12.8], 1.0, 1.3, ROLL, 8); gn.tube([27.9, 0, 12.8], [30.9, 0, 12.8], 1.3, 1.3, HUB, 8); gn.tube([30.9, 0, 12.8], [31.6, 0, 12.8], 1.3, 1.0, ROLL, 8); // bore evacuator
  gn.tube([36.6, 0, 12.8], [39.5, 0, 12.8], 1.0, 1.0, BLACK, 8); gn.tube([37.6, 0, 12.8], [37.9, 0, 12.8], 1.15, 1.15, ROLL, 8); gn.tube([38.6, 0, 12.8], [38.9, 0, 12.8], 1.15, 1.15, ROLL, 8); // muzzle brake
  const bgi = new THREE.Group(); // inner group for the height offset: the game resets bg.position every frame (recoil), so the offset must not live there
  bg.add(bgi);
  gn.flush(bgi, mat);

  /** Per frame (after poseUnit): wheels, sprockets and rollers turn with the distance, the links run round the loop, the road wheels bounce a little. */
  const pose = (u = {}, tt = 0, m = {}) => {
    const dist = m.dist || 0, mv = Math.min(1, (m.mv || 0) / 8);
    if (!PERF.on) { tracks.run(dist); sprSet.roll(dist); rolSet.roll(dist); }
    if (!PERF.on) roadSet.roll(dist, (i) => (i % 7 === 6 ? 0 : -mv * 0.22 * (0.5 + 0.5 * Math.sin(dist * 0.12 + i * 2.1))));
    poseCommander(cmd, S, u, tt, 0.7);
  };
  // flatter turret (Ben 21.12.2026, reference: low wedge turret): the turret group is pressed down to K of its height above the ring; gun and crew keep their own shape
  const K = 0.8, ring = 9.3, off = ring * (1 - K) * S;
  tg.scale.y = K; tg.position.y = off;
  bgi.scale.y = 1 / K; bgi.position.y = ((12.1 - 12.8) * S - off) / K; // the barrel follows the lowered mantlet
  cmd.scale.y = 1 / K; cmd.position.y = ((15.5 - 17.0) * S - off) / K;
  return { tg, bg, ec: 1, es: 0, pose, piv: [15.5 * S, 12.8 * S], ej: [-16.5 * S, 13.6 * S] };
}

/** The MiG tank (card 'mini', formerly rapid-fire tank), modelled on the French AMX-10 RC: wheeled hull (three big wheels a side), sloped nose, low turret with a minigun. */
export function buildAmx({ g, mat, S, sh }) {
  const pal = [sh.C, sh.T, sh.D], ST = PAL.STEEL, WR = 4.2, WY = 11.5, XS = [-11, 0, 11];
  const h = parts(S), hc = h.c;

  // ---- hull ----
  sections(h, [[-17, [[9.2, 4.6], [9.6, 8.0], [8.6, 10.4]]], [5, [[9.2, 4.6], [9.6, 8.4], [8.8, 10.4]]], [13.5, [[9.0, 4.6], [9.4, 7.4], [8.0, 8.8]]], [17.8, [[8.6, 4.6], [8.8, 5.8], [7.6, 6.4]]]], GREY);
  h.bev(17.9, 0, 1.2, 17, 3.4, 2.8, ROLL, 0.3); // bumper
  h.bev(-10, 0, 9, 11.6, 10.4, 0.5, DARK, 0.3); // engine deck
  for (let i = 0; i < 4; i++) h.box(-13.5 + i * 2.2, 0, 0.55, 10, 10.85, 0.25, BLACK);
  h.disc(-6.5, 0, 10.85, 0.3, 1.6, ST, 8);
  h.bev(-17.4, 0, 1.0, 14, 4.2, 5.6, DARK, 0.3); // rear plate
  h.disc(8.2, 0, 9.6, 0.7, 1.9, GREY, 8); h.disc(8.2, 0, 10.3, 0.3, 1.6, LIGHT, 8); // driver's hatch
  h.bev(11.4, 0, 1.0, 5.6, 8.8, 0.9, GLASS, 0.15); // driver's periscopes
  for (const s of [-1, 1]) {
    h.bev(16.0, s * 7.2, 2.2, 2.4, 6.4, 1.5, DARK, 0.25); h.box(17.2, s * 7.2, 0.3, 1.5, 6.5, 0.8, LAMP); // lights
    h.bev(18.5, s * 5, 1.4, 1.2, 2.6, 1.4, ST, 0.2); // tow hooks
    h.tube([-17.2, s * 5, 5.0], [-18.4, s * 5, 5.0], 0.8, 0.8, BLACK, 6); // exhaust stubs
    h.tube([-16.5, s * 7.7, 10.5], [-6, s * 7.7, 10.5], 0.4, 0.4, PAL.GUN, 6); h.bev(-16.8, s * 7.7, 1.0, 1.4, 10.35, 0.7, ST, 0.15); h.bev(-5.8, s * 7.7, 1.0, 1.4, 10.35, 0.7, ST, 0.15); // tow cable
    h.bev(0, s * 9.9, 30, 1.2, 3.4, 1.0, DARK, 0.25); // sill
    for (const x of XS) h.hull([s * 9.4, s * 13.9].flatMap((y) => [[x - 4.9, y, 8.45], [x + 4.9, y, 8.45], [x - 3.7, y, 9.15], [x + 3.7, y, 9.15]]), GREY); // mudguard over the wheel
    for (const x of [-14.6, -12.4]) h.bev(x, s * 11.8, 1.8, 3.6, 9.15, 2.4, PAL.OLIVE, 0.2); // jerrycans
    h.bev(0, s * 11.8, 4.4, 3.2, 9.15, 1.6, GREY, 0.25); // tool box
    h.bev(-16.4, s * WY, 0.5, 3.8, 2.6, 3.6, BLACK, 0.12); // mud flap
  }
  camo(hc, 21, pal, 'top', -17, 12.5, -8.6, 8.6, 10.3);
  h.disc(-1, 0, 10.3, 0.6, 5.8, DARK, 12); // turret ring
  h.flush(g, mat);

  // ---- six wheels that turn; the front pair steers a little ----
  const drawWheel = (p) => {
    p.tube([0, -1.7, 0], [0, 1.7, 0], 3.9, 3.9, BLACK, 12); // tyre
    for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6, y = k % 2 ? 0.85 : -0.85; p.tube([Math.cos(a) * 3.75, y, Math.sin(a) * 3.75], [Math.cos(a) * 4.3, y, Math.sin(a) * 4.3], 0.5, 0.5, DARK, 4); } // tread blocks, staggered
    p.tube([0, -1.9, 0], [0, 1.9, 0], 2.4, 2.4, HUB, 10); // hub
    for (let k = 0; k < 5; k++) { const a = (k * 2 * Math.PI) / 5; p.tube([Math.cos(a) * 1.55, -2.05, Math.sin(a) * 1.55], [Math.cos(a) * 1.55, 2.05, Math.sin(a) * 1.55], 0.3, 0.3, BLACK, 4); } // wheel nuts
  };
  const rear = [], front = [];
  for (const s of [-1, 1]) {
    for (const x of [-11, 0]) rear.push({ x, y: s * WY, z: WR, r: WR });
    front.push({ x: 11, y: s * WY, z: WR, r: WR });
  }
  const restSet = wheelSet(g, mat, S, rear, drawWheel);
  const steer = front.map((w) => { const pv = pivotGroup(g, [w.x, w.y, w.z], [w.x, w.y, w.z], S); return { G: pv.G, set: wheelSet(pv.I, mat, S, [w], drawWheel) }; });

  // ---- turret ----
  const tg = new THREE.Group();
  tg.position.set(-1 * S, 0, 0);
  g.add(tg);
  const t = parts(S, -1), tc = t.c;
  sections(t, [[-9.5, [[5.6, 10.8], [6.2, 13.6], [4.8, 14.9]]], [-3, [[6.2, 10.8], [6.2, 13.8], [5.0, 15.4]]], [4, [[6.2, 10.8], [6.2, 13.8], [5.0, 15.4]]], [8.4, [[4.8, 10.8], [5.4, 12.8], [4.2, 13.6]]]], GREY);
  t.bev(9.6, 0, 2.8, 5.6, 10.8, 4.2, ROLL, 0.4); // mantlet
  t.bev(-11.4, 0, 3.4, 10, 10.8, 3.8, DARK, 0.4); // rear stowage bustle
  for (const y of [-4.6, -1.5, 1.5, 4.6]) t.box(-13.2, y, 0.4, 0.4, 10.9, 3.6, ST);
  t.tube([-11.8, -4.4, 15.6], [-11.8, 4.4, 15.6], 1.2, 1.2, PAL.CANVAS, 8); // rolled tarpaulin
  cupola(t, -2, 2.8, 15.4, 2.1, true); // commander's hatch
  t.disc(-5.4, -3.0, 15.4, 0.5, 1.9, GREY, 8); t.disc(-5.4, -3.0, 15.9, 0.3, 1.6, LIGHT, 8); // loader's hatch
  t.bev(-5.2, -3.0, 1.8, 0.9, 16.2, 1.0, BLACK, 0.15); t.tube([-4.2, -3.0, 16.7], [-0.6, -3.0, 16.7], 0.28, 0.28, BLACK, 6); t.bev(-6.4, -2.1, 1.0, 0.8, 16.2, 0.9, DARK, 0.15); // pintle machine gun
  t.bev(1.4, -3.4, 2.2, 1.6, 15.4, 1.5, DARK, 0.25); t.box(2.6, -3.4, 0.3, 1.0, 15.8, 0.6, GOLD); // sight
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) { const x = 3.4 + i * 1.5; t.tube([x, s * 6.4, 12.6], [x, s * 7.0, 14.0], 0.5, 0.5, DARK, 6); } // smoke dischargers
    camo(tc, 19 + (s > 0 ? 6 : 0), pal, 'side', -8.5, 3.5, 11, 13.8, 0, s * 6.27);
  }
  t.tube([-4, 4.2, 15.4], [-4, 4.2, 16.2], 0.8, 0.8, BLACK, 6); t.tube([-4, 4.2, 16.2], [-4, 4.2, 25], 0.22, 0.14, BLACK, 4); // antenna
  camo(tc, 5, pal, 'top', -8.5, 4, -5, 5, 15.3);
  t.flush(tg, mat);
  const cmd = commander(tg, mat, S, sh, -1, -2, 2.8, 16.2);
  cmd.userData.crew = true;

  const bg = new THREE.Group();
  tg.add(bg);
  // a six-barrel minigun on a trunnion at the mantlet: `gun` tips up at aircraft, `spin` turns the barrels while it fires
  const pv = [12, 0, 12.8], gun = pivotGroup(bg, pv, pv, S), spin = pivotGroup(gun.I, pv, pv, S);
  const gn = parts(S, -1);
  gn.bev(11, 0, 4.2, 5, 10.2, 5.2, DARK, 0.5); // gun housing
  gn.tube([8.8, -3.9, 12.4], [12.6, -3.9, 12.4], 1.8, 1.8, ROLL, 8); gn.tube([12.6, -3.9, 12.4], [12.9, -3.9, 12.4], 1.5, 1.5, BLACK, 8); // ammunition drum
  gn.tube([11.5, -2.6, 12.6], [11.0, -1.0, 13.0], 0.7, 0.7, ST, 6); // feed chute
  gn.flush(gun.I, mat);
  const br = parts(S, -1);
  for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; br.tube([12, Math.cos(a) * 1.7, 12.8 + Math.sin(a) * 1.7], [27, Math.cos(a) * 1.7, 12.8 + Math.sin(a) * 1.7], 0.45, 0.45, i % 2 ? BLACK : PAL.GUN, 6); }
  br.tube([12, 0, 12.8], [26.5, 0, 12.8], 0.7, 0.7, DARK, 6); // the shaft
  for (const x of [15.5, 20.5, 25]) br.tube([x, 0, 12.8], [x + 1.1, 0, 12.8], 2.4, 2.4, ST, 8); // the clamps that hold the barrels
  br.flush(spin.I, mat);

  const pose = (u = {}, tt = 0, m = {}) => {
    const dist = m.dist || 0, mv = Math.min(1, (m.mv || 0) / 8), lift = (i) => mv * 0.3 * (0.5 + 0.5 * Math.sin(dist * 0.1 + i * 2.3)), st = -clamp((m.yr || 0) * 0.3, 0.35);
    restSet.roll(dist, lift);
    steer.forEach((s, i) => { s.set.roll(dist, () => lift(i + 4)); s.G.rotation.y = st; });
    poseCommander(cmd, S, u, tt, 2.1);
  };
  return { tg, bg, ec: 1, es: 0, wheels: [], gun: gun.G, spin: spin.G, fixed: true, pose }; // fixed: the turret swings against the hull by u.go (sim.js MINIG)
}
