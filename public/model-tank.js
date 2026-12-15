// model-tank.js - the battle tank, modelled on the German KF51 Panther: low angular hull with side skirts, six road wheels a side,
// wedge turret with cheek armour, long smoothbore gun with bore evacuator, remote weapon station, commander's sight, smoke
// dischargers, two antenna masts and a digital camouflage in the team colours.
// Units are field units, like models3d.js: x forward, y sideways, z height. All parts are merged per colour (a few draw calls).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';

const GREY = '#9aa1a6', LIGHT = '#cfd4d3', DARK = '#2a2e30', BLACK = '#17191a', ROLL = '#3b4144', HUB = '#6d767b', GOLD = '#d9b13a', LAMP = '#e8e1c0';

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

/** Builds the tank into group g. Returns the moving parts { tg, bg, ec, es } (turret group, barrel group). */
export function buildTank({ g, mat, S, sh }) {
  const pal = [sh.C, sh.T, sh.D];
  const hull = collector(S);

  // ---- hull ----
  hull.prism([[-21, 3], [-21, 9.2], [12, 9.2], [21.5, 5.2], [21.5, 3]], -10, 10, GREY); // body with the sloped glacis
  hull.prism([[12, 9.2], [21.5, 5.2], [21.5, 4.6], [12.6, 8.6]], -10, 10, LIGHT); // glacis edge line
  hull.box(-14.5, 0, 12, 15, 9.2, 0.35, DARK); // engine deck grille
  for (let i = 0; i < 6; i++) hull.box(-19 + i * 2.2, 0, 0.5, 14, 9.55, 0.25, BLACK);
  hull.box(-21.6, 0, 1.2, 15, 4, 4.4, DARK); // rear plate
  for (const s of [-1, 1]) { hull.box(18.2, s * 7.8, 1.4, 2.2, 5.1, 1.2, LAMP); hull.box(15, s * 3.4, 2.2, 1.8, 7.3, 0.7, BLACK); } // lights and driver periscopes
  hull.box(15, 0, 2.6, 3.2, 7.4, 0.8, DARK);
  camo(hull, 11, pal, 'top', -21, 12, -10, 10, 9.55);

  // ---- tracks, wheels, skirts (both sides) ----
  for (const s of [-1, 1]) {
    const a = s < 0 ? -13.6 : 9.6, b = s < 0 ? -9.6 : 13.6;
    hull.prism([[-22.5, 0.3], [-22.5, 6.2], [-20, 7.7], [20, 7.7], [24, 4.8], [24, 1.4], [21, 0.3]], a, b, ROLL); // track housing
    for (let i = 0; i < 6; i++) {
      const x = -15.5 + i * 6.2;
      hull.wheel(x, 3.4, 3.0, s < 0 ? -15.1 : 13.5, s < 0 ? -13.5 : 15.1, DARK);
      hull.wheel(x, 3.4, 1.2, s < 0 ? -15.5 : 15.1, s < 0 ? -15.1 : 15.5, HUB);
    }
    hull.wheel(-20.5, 3.6, 3.4, s * 13.6 - 0.8, s * 13.6 + 0.8, ROLL); // drive sprocket
    hull.wheel(21.5, 3.2, 3.0, s * 13.6 - 0.8, s * 13.6 + 0.8, ROLL); // idler
    for (let i = 0; i < 4; i++) hull.wheel(-12 + i * 8, 7.4, 1.0, s * 13.6 - 0.7, s * 13.6 + 0.7, HUB); // return rollers
    // skirt plates, four segments
    for (let i = 0; i < 4; i++) {
      const x0 = -17 + i * 8.2;
      hull.box(x0 + 3.9, s * 15.45, 7.8, 0.9, 4.9, 3.5, GREY);
      camo(hull, 31 + i * 7 + (s > 0 ? 40 : 0), pal, 'side', x0, x0 + 7.8, 4.9, 8.4, 0, s * 15.95);
    }
    hull.box(18.5, s * 12.6, 6, 3.2, 6.6, 0.5, LIGHT); // front mudguard
  }
  hull.flush(g, mat);

  // ---- turret (turns with the target) ----
  const tg = new THREE.Group();
  tg.position.set(-1.5 * S, 0, 0);
  g.add(tg);
  const tu = collector(S, -1.5);
  tu.prism([[-14, 9.2], [-14, 14.4], [-5, 16.2], [6, 16.2], [11.5, 14.4], [11.5, 9.2]], -7.2, 7.2, GREY); // main body
  for (const s of [-1, 1]) {
    tu.prism([[2, 9.2], [2, 15], [13, 13.4], [13, 9.2]], s < 0 ? -10.2 : 6.6, s < 0 ? -6.6 : 10.2, GREY); // cheek armour wedges
    tu.prism([[2, 15], [13, 13.4], [13, 12.6], [2.6, 14.3]], s < 0 ? -10.2 : 6.6, s < 0 ? -6.6 : 10.2, LIGHT);
    for (let i = 0; i < 4; i++) tu.box(5.2 + i * 1.9, s * 8.4, 1.2, 1.0, 14.6, 1.5, DARK); // smoke dischargers
  }
  tu.box(-15.2, 0, 2.4, 11, 9.6, 5.2, DARK); // rear bustle (ammunition)
  tu.box(13.6, 0, 3, 6.4, 10.4, 4.8, ROLL); // gun mantlet
  tu.box(1, 3.6, 3, 3, 16.2, 3.2, DARK); tu.box(1, 3.6, 3.4, 3.8, 19.4, 2.4, ROLL); // commander's sight
  tu.box(2.8, 3.6, 0.5, 2.2, 19.8, 1.4, GOLD); tu.box(2.8, 3.6, 0.5, 1, 19.8, 0.5, BLACK);
  tu.box(-8, -4.4, 3.4, 3.4, 16.2, 1.4, DARK); tu.box(-8, -4.4, 5.6, 3.2, 17.6, 2.2, ROLL); tu.box(-3.8, -4.4, 4.4, 0.9, 18.2, 0.9, BLACK); // remote weapon station
  tu.box(-6, 3.6, 3.2, 3.4, 16.2, 0.5, LIGHT); tu.box(-10.5, 0, 2.2, 6, 16.0, 0.8, DARK); // hatch, rear sensor
  tu.box(-3, 1.2, 0.5, 0.5, 16.2, 15, BLACK); // antenna masts
  tu.box(-11.8, 5.6, 0.45, 0.45, 16.2, 17.5, BLACK);
  camo(tu, 77, pal, 'top', -13.5, 11, -6.8, 6.8, 16.25);
  for (const s of [-1, 1]) camo(tu, 91 + (s > 0 ? 9 : 0), pal, 'side', -13.5, 2, 9.4, 14.3, 0, s * 7.35);
  tu.flush(tg, mat);

  // ---- gun (slides back when it fires) ----
  const bg = new THREE.Group();
  tg.add(bg);
  const gn = collector(S, -1.5);
  gn.tube(15, 38, 0, 12.8, 0.95, DARK);
  gn.tube(24, 28.5, 0, 12.8, 1.4, ROLL); // bore evacuator
  gn.tube(15, 17.5, 0, 12.8, 1.5, ROLL); // thermal sleeve start
  gn.tube(37, 39.5, 0, 12.8, 1.15, BLACK); // muzzle
  gn.flush(bg, mat);
  return { tg, bg, ec: 1, es: 0 };
}

/** The MiG tank (card 'mini', formerly rapid-fire tank), modelled on the French AMX-10 RC: wheeled hull (three big wheels a side), sloped nose, low turret with a long gun. */
export function buildAmx({ g, mat, S, sh }) {
  const pal = [sh.C, sh.T, sh.D];
  const wheels = [];
  const h = collector(S);
  h.prism([[-17, 4.6], [-17, 10], [5, 10.6], [13.5, 8.8], [17.8, 6.4], [17.8, 4.6]], -9.6, 9.6, GREY); // hull body with the sloped nose
  h.prism([[13.5, 8.8], [17.8, 6.4], [17.8, 5.6], [14.2, 7.8]], -9.6, 9.6, LIGHT);
  h.box(-16.6, 0, 1.2, 14, 4.6, 5, DARK); // rear plate
  h.box(-10, 0, 9, 12, 10.6, 0.3, DARK); // engine deck
  for (let i = 0; i < 4; i++) h.box(-13.5 + i * 2, 0, 0.5, 10, 10.85, 0.25, BLACK);
  h.box(17.9, 0, 1, 18, 3.2, 3.6, ROLL); // nose plate / bumper
  for (const s of [-1, 1]) { h.box(17.3, s * 7, 1.2, 2.4, 5.8, 1.2, LAMP); h.box(10, s * 4, 2.2, 1.6, 9.4, 0.7, BLACK); }
  camo(h, 21, pal, 'top', -17, 12, -9.6, 9.6, 10.65);
  for (const s of [-1, 1]) {
    camo(h, 61 + (s > 0 ? 17 : 0), pal, 'side', -17, 13, 5, 10, 0, s * 9.7);
    h.box(0, s * 10.6, 30, 2.4, 3.2, 1.0, ROLL); // side sill carrying the wheels
    for (const x of [-11, 0, 11]) {
      const w = pivotGroup(g, [x, 0, 4.2], [x, 0, 4.2], S), wc = collector(S); // each wheel turns on its axle
      wc.wheel(x, 4.2, 4.2, s < 0 ? -13.2 : 9.8, s < 0 ? -9.8 : 13.2, BLACK); // tyre
      wc.wheel(x, 4.2, 2.9, s < 0 ? -13.5 : 13.2, s < 0 ? -13.2 : 13.5, DARK); // tread ring
      wc.wheel(x, 4.2, 1.4, s < 0 ? -13.8 : 13.5, s < 0 ? -13.5 : 13.8, HUB); // hub
      wc.box(x, s * 13.9, 5.4, 0.35, 4.0, 0.5, GREY); wc.box(x, s * 13.9, 0.5, 0.35, 1.5, 5.4, GREY); // spokes (they show the turning)
      wc.flush(w.I, mat); wheels.push(w.G);
      h.box(x, s * 11.4, 8.6, 3.4, 8.55, 0.5, GREY); // mudguard over the wheel
    }
  }
  h.flush(g, mat);

  const tg = new THREE.Group();
  tg.position.set(-1 * S, 0, 0);
  g.add(tg);
  const t = collector(S, -1);
  t.prism([[-9.5, 10.6], [-9.5, 14.2], [-3, 15.4], [4, 15.4], [8.4, 13.4], [8.4, 10.6]], -6.2, 6.2, GREY); // turret body
  t.prism([[4, 15.4], [8.4, 13.4], [8.4, 12.8], [4.4, 14.7]], -6.2, 6.2, LIGHT);
  t.box(-11.4, 0, 4, 9.6, 10.8, 3.8, DARK); // rear stowage bustle
  t.box(-11.4, 0, 3.4, 8.6, 14.6, 0.6, ROLL);
  t.box(9.6, 0, 2.6, 5, 11.2, 3.8, ROLL); // mantlet
  t.box(-2, 3.4, 3.6, 3.6, 15.4, 1.0, DARK); t.box(-2, 3.4, 2.6, 2.6, 16.4, 1.5, GREY); t.box(-0.6, 3.4, 0.5, 1.6, 16.6, 0.9, BLACK); // commander cupola with a vision slit
  t.box(-5.4, -3.2, 2.4, 2.8, 15.4, 0.6, LIGHT); t.box(-5.4, -3.2, 3, 0.6, 16, 1.2, BLACK); // loader hatch with a machine gun
  t.box(-0.5, 4.8, 1.4, 0.5, 16.4, 1.4, BLACK);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) t.box(3.4 + i * 1.5, s * 6.6, 1.0, 0.9, 12.8, 1.4, DARK); // smoke dischargers
  t.box(-4, 5.2, 0.4, 0.4, 15.4, 9, BLACK); // antenna
  camo(t, 5, pal, 'top', -9.2, 7.8, -6, 6, 15.45);
  for (const s of [-1, 1]) camo(t, 19 + (s > 0 ? 6 : 0), pal, 'side', -9.2, 3, 10.7, 14.8, 0, s * 6.25);
  t.flush(tg, mat);

  const bg = new THREE.Group();
  tg.add(bg);
  // a six-barrel minigun on a trunnion at the mantlet: `gun` tips up at aircraft, `spin` turns the barrels while it fires
  const at = [11, 0, 12.8], gun = pivotGroup(bg, at, at, S), spin = pivotGroup(gun.I, at, at, S);
  const gn = collector(S, -1);
  gn.box(11, 0, 4, 5, 10.2, 5.2, DARK); // gun housing
  gn.box(9, -3.6, 4.6, 2.6, 10.6, 3.8, ROLL); // ammunition drum
  gn.flush(gun.I, mat);
  const br = collector(S, -1);
  for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; br.tube(12, 27, Math.cos(a) * 1.7, 12.8 + Math.sin(a) * 1.7, 0.45, BLACK); }
  for (const x of [15.5, 25]) br.tube(x, x + 1.1, 0, 12.8, 2.5, ROLL); // the clamps that hold the barrels
  br.flush(spin.I, mat);
  return { tg, bg, ec: 1, es: 0, wheels, gun: gun.G, spin: spin.G };
}
