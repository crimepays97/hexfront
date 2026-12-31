// debris-fx.js - flying solid debris for destroyed vehicles and emplacements (docs/packages/welt-stilsprache.md, sections 5 and 6).
// Plates, wheels, track pieces, a turret lid, rotor blades and (for a helicopter) a burning fuselage chunk are thrown out, tumble,
// bounce once or twice, come to rest scorched and sink into the ground 20 s later.
//   const debris = makeDebris(scene, { cap: 160 });
//   debris.burst({ kind, x, y, a, team, id, h })   kind = unit key, x/y field position, a heading, id unit id, h height in field units
//   debris.update(dt, now)                          call every frame; returns the shared `landed` list
//   debris.landed                                   [{ x, y, big }] field positions of first ground impacts; the caller sets .length = 0
// Everything random comes from a generator seeded with the unit id (never Math.random), and the physics runs in fixed 1/60 s steps,
// so two browsers show the same debris. One InstancedMesh per shape, fixed pools, no allocation per frame, no lights.
import * as THREE from 'three';
import { WS, f2w, mat } from './models3d.js';
import { forKind } from './kind-mat.js';
import { Q } from './sim.js';
import { parts, PAL } from './model-parts.js';

const USC = 2.88; // scale of the unit bodies in render3d.js
const M = Q * WS * USC; // world units per model unit: shapes are built in model units like the unit models
const G = 7; // gravity in world units per s^2 (a tank is about 1.4 units long, so this is a lively, a little exaggerated fall)
const STEP = 1 / 60; // fixed physics step
const REST_LIFE = 20, SINK_TIME = 2; // seconds at rest, seconds of sinking

// ---------- shapes (built once, in model units, centred; facets and hard edges like the unit models) ----------
const SOOT = '#1b1a18', STEEL_D = '#3a4146', ORANGE = '#c9702a', EMBER = '#e8a444', GLASS = '#232d33', WHITE = '#cfcfcf';

/** Builds one geometry from what draw(p) puts into parts(). cyl = { r, h } makes the ground contact a cylinder along local y. */
function shape(name, draw, cyl) {
  const tmp = new THREE.Group(), p = parts(M);
  draw(p); p.flush(tmp, mat);
  const geo = tmp.children[0].geometry;
  geo.center(); geo.computeBoundingBox();
  const b = geo.boundingBox;
  return { name, geo, hx: (b.max.x - b.min.x) / 2, hy: (b.max.y - b.min.y) / 2, hz: (b.max.z - b.min.z) / 2, cyl: cyl ? { r: cyl.r * M, h: cyl.h * M } : null, tris: geo.attributes.position.count / 3 };
}

// local frame while building: x forward, y sideways, z up (turned into three.js axes by parts())
const PLATE = 0, BENT = 1, WHEEL = 2, TRACK = 3, LID = 4, BLADE = 5, CHUNK = 6, FUSE = 7;
function buildShapes() {
  const S = [];
  // flat armour plate with a raised rib and a burnt edge
  S[PLATE] = shape('plate', (p) => {
    p.bev(0, 0, 9, 6.2, 0, 1.0, PAL.OLIVE, 0.35);
    p.box(0.4, 0, 6, 2.6, 1.0, 0.3, PAL.OLIVE_D);
    p.box(-4.2, 0, 1.2, 6.0, 0.15, 0.9, SOOT);
  });
  // plate torn and bent up at one end
  S[BENT] = shape('bent plate', (p) => {
    p.hull([[-5, -3, 0], [-5, 3, 0], [-5, -3, 0.9], [-5, 3, 0.9], [0, -3, 0], [0, 3, 0], [0, -3, 0.9], [0, 3, 0.9]], PAL.OLIVE);
    p.hull([[0, -3, 0], [0, 3, 0], [0, -3, 0.9], [0, 3, 0.9], [4.6, -3, 3.4], [4.6, 3, 3.4], [4.6, -3, 4.3], [4.6, 3, 4.3]], PAL.OLIVE_L);
    p.box(5.1, 0, 0.9, 6.0, 3.4, 0.9, SOOT);
  });
  // road wheel: rubber tyre, steel hub, raised ring; axle along local y
  S[WHEEL] = shape('wheel', (p) => {
    p.tube([0, -1.5, 0], [0, 1.5, 0], 3.8, 3.8, PAL.BLACK, 10);
    p.tube([0, -1.8, 0], [0, 1.8, 0], 2.2, 2.2, PAL.STEEL, 10);
    p.tube([0, -2.0, 0], [0, 2.0, 0], 0.8, 0.8, PAL.GUN, 6);
  }, { r: 3.8, h: 1.8 });
  // three track links held by pins
  S[TRACK] = shape('track piece', (p) => {
    for (const [x, z] of [[-3.3, 0.35], [0, 0], [3.3, -0.3]]) p.bev(x, 0, 2.9, 6, z, 1.0, PAL.GUN, 0.28);
    for (const x of [-1.65, 1.65]) p.tube([x, -3.4, 0.5], [x, 3.4, 0.5], 0.35, 0.35, PAL.STEEL, 6);
  });
  // turret lid / hatch: round plate with a smaller cap and a handle
  S[LID] = shape('lid', (p) => {
    p.disc(0, 0, 0, 1.2, 4.8, PAL.OLIVE, 8);
    p.disc(0, 0, 1.2, 0.7, 3.2, PAL.OLIVE_L, 8);
    p.box(0, 0, 2.8, 0.8, 1.9, 0.7, PAL.STEEL);
    p.disc(0, 0, -0.1, 0.3, 4.9, STEEL_D, 8);
  });
  // rotor blade: long, thin, tapered, with a light tip
  S[BLADE] = shape('rotor blade', (p) => {
    p.hull([[0, -1.1, 0], [0, 1.1, 0], [0, -1.1, 0.4], [0, 1.1, 0.4], [10, -0.8, 0.05], [10, 0.8, 0.05], [10, -0.8, 0.4], [10, 0.8, 0.4]], PAL.GUN);
    p.hull([[10, -0.8, 0], [10, 0.8, 0], [10, -0.8, 0.4], [10, 0.8, 0.4], [15, -0.6, -0.9], [15, 0.6, -0.9], [15, -0.6, -0.5], [15, 0.6, -0.5]], PAL.STEEL);
    p.box(14.6, 0, 1.4, 1.4, -0.9, 0.4, EMBER);
  });
  // generic chunk: lumpy hull in a neutral light grey (the instance colour makes it steel, olive or sandbag)
  S[CHUNK] = shape('chunk', (p) => {
    let s = 17; const r = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
    const pts = [];
    for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [0, 1]) pts.push([a * (2.1 + r() * 1.2), b * (1.6 + r() * 1.1), c * (2.4 + r() * 0.8)]);
    pts.push([r() - 0.5, 0, 3.6 + r()]);
    p.hull(pts, WHITE);
  });
  // helicopter fuselage chunk: cabin, canopy glass, engine pod, one stub wing, torn glowing rear face
  S[FUSE] = shape('fuselage chunk', (p) => {
    p.bev(0, 0, 16, 8, -4, 8, PAL.OLIVE, 1.8);
    p.slab([4, 9, -3.6, 3.6, 3.6], [4, 7.4, -2.2, 2.2, 6.4], GLASS);
    p.slab([4.2, 8, -3.9, 3.9, -1.5], [4.2, 8.4, -3.9, 3.9, 3.4], PAL.OLIVE_D);
    p.disc(-2, 0, 4, 2.8, 2.9, PAL.STEEL, 8, 2.2);
    p.box(0.5, 5.6, 5, 5.2, -1.4, 0.9, PAL.OLIVE_D);
    p.box(0, 8.2, 3.6, 0.5, -2, 1.2, PAL.GUN);
    p.bev(-8.6, 0, 2.6, 6.6, -3.2, 6.4, SOOT, 0.6);
    p.box(-10, 0, 0.5, 4.4, -2.4, 4.2, ORANGE);
    p.box(-10.3, 0.4, 0.4, 2.4, -1.4, 2.4, EMBER);
  });
  return S;
}

// ---------- small helpers ----------
function mulberry32(a) { return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hashStr = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

// what each kind throws: counts per shape [min, max]; len/side/top = body half length, half width and height in model units;
// kw = scale of the wheels (real wheel radius against the 3.8 of the shape), ks = scale of everything else
const KINDS = {
  zar: { len: 17, side: 11, top: 11, kw: 0.8, ks: 1, plan: { lid: [1, 1], wheel: [2, 3], track: [2, 2], plate: [2, 3], bent: [1, 2], chunk: [2, 3] } }, shm: { len: 17, side: 11, top: 11, kw: 0.8, ks: 1, plan: { lid: [1, 1], wheel: [2, 3], track: [2, 2], plate: [2, 3], bent: [1, 2], chunk: [2, 3] } },
  kol: { len: 17, side: 11, top: 11, kw: 0.8, ks: 1, plan: { lid: [1, 1], wheel: [2, 3], track: [2, 2], plate: [2, 3], bent: [1, 2], chunk: [2, 3] } },
  lob: { len: 20, side: 14, top: 12, kw: 1, ks: 1.3, plan: { lid: [1, 1], wheel: [3, 4], track: [3, 3], plate: [4, 5], bent: [2, 3], chunk: [3, 4] } },
  vol: { len: 26, side: 13, top: 12, kw: 1, ks: 1.2, plan: { lid: [1, 1], wheel: [4, 7], track: [0, 0], plate: [3, 4], bent: [3, 5], chunk: [3, 4] } },
  dar: { len: 20, side: 10, top: 10, kw: 0.95, ks: 1.1, plan: { lid: [1, 1], wheel: [4, 6], track: [0, 0], plate: [3, 4], bent: [3, 4], chunk: [3, 4] } },
  bab: { len: 14, side: 9, top: 9, kw: 0.85, ks: 1.05, plan: { lid: [1, 1], wheel: [3, 5], track: [0, 0], plate: [2, 3], bent: [3, 4], chunk: [2, 3] } },
  hmr: { len: 12, side: 8, top: 9, kw: 0.8, ks: 0.9, plan: { lid: [1, 1], wheel: [2, 4], track: [0, 0], plate: [2, 3], bent: [2, 2], chunk: [1, 2] } },
  tgr: { len: 12, side: 8, top: 9, kw: 0.8, ks: 0.9, plan: { lid: [1, 1], wheel: [2, 4], track: [0, 0], plate: [2, 3], bent: [2, 2], chunk: [1, 2] } }, apc: { len: 12, side: 8, top: 9, kw: 0.8, ks: 0.9, plan: { lid: [1, 1], wheel: [2, 4], track: [0, 0], plate: [2, 3], bent: [2, 2], chunk: [1, 2] } },
  pkr: { len: 14, side: 9, top: 9, kw: 0.85, ks: 1.05, plan: { lid: [1, 1], wheel: [4, 6], track: [0, 0], plate: [4, 5], bent: [3, 3], chunk: [2, 3] } },
  plz: { len: 17, side: 11, top: 11, kw: 0.8, ks: 1, plan: { lid: [1, 1], wheel: [2, 3], track: [2, 2], plate: [3, 4], bent: [2, 2], chunk: [2, 3] } },
  btr: { len: 14, side: 9, top: 9, kw: 0.85, ks: 1.05, plan: { lid: [1, 1], wheel: [4, 6], track: [0, 0], plate: [3, 4], bent: [2, 2], chunk: [2, 3] } },
  mas: { len: 21, side: 13, top: 13, kw: 0.95, ks: 1.25, plan: { lid: [1, 1], wheel: [3, 4], track: [3, 3], plate: [4, 5], bent: [2, 3], chunk: [3, 4] } },
  mini: { len: 12, side: 9, top: 9, kw: 1.0, ks: 0.9, plan: { wheel: [4, 4], plate: [2, 3], bent: [1, 2], chunk: [2, 3] } },
  bik: { len: 8, side: 4, top: 6, kw: 1.0, ks: 0.7, plan: { wheel: [2, 2], plate: [1, 2], bent: [1, 2], chunk: [1, 2] } },
  med: { len: 12, side: 6, top: 8, kw: 1.15, ks: 0.8, plan: { wheel: [2, 2], plate: [2, 3], bent: [1, 2], chunk: [2, 3] } },
  spw: { len: 13, side: 6, top: 9, kw: 1.15, ks: 0.8, plan: { wheel: [2, 3], plate: [2, 3], bent: [1, 2], chunk: [2, 3] } },
  rad: { len: 12, side: 6, top: 9, kw: 1.15, ks: 0.8, plan: { wheel: [2, 2], plate: [2, 3], bent: [1, 2], chunk: [2, 3] } },
  bsv: { len: 14, side: 8, top: 10, kw: 1.1, ks: 0.8, plan: { wheel: [2, 4], plate: [2, 3], bent: [1, 2], chunk: [2, 3] } },
  nar: { len: 13, side: 7, top: 9, kw: 1.1, ks: 0.8, plan: { wheel: [2, 4], plate: [2, 3], bent: [1, 2], chunk: [2, 3] } },
  tec: { len: 11, side: 6, top: 8, kw: 1.15, ks: 0.8, plan: { wheel: [2, 2], plate: [2, 2], bent: [1, 2], chunk: [2, 3] } },
  emp: { len: 8, side: 8, top: 4, kw: 1, ks: 0.8, plan: { plate: [2, 2], bent: [1, 1], chunk: [1, 2], sand: [2, 3] } },
  vos: { len: 12, side: 6, top: 9, kw: 1, ks: 0.9, plan: { plate: [2, 3], bent: [1, 2], chunk: [3, 4], blade: [2, 3], fuse: [1, 1] } }, hal: { len: 12, side: 6, top: 9, kw: 1, ks: 0.9, plan: { plate: [2, 3], bent: [1, 2], chunk: [3, 4], blade: [2, 3], fuse: [1, 1] } },
  dro: { len: 10, side: 5, top: 8, kw: 1, ks: 0.85, plan: { plate: [2, 2], bent: [1, 2], chunk: [3, 4], blade: [2, 3], fuse: [1, 1] } },
  dhe: { len: 8, side: 5, top: 8, kw: 1, ks: 0.7, plan: { plate: [1, 2], bent: [2, 3], chunk: [3, 4], blade: [2, 2], fuse: [1, 1] } }, // the DIY helicopter: an open frame, more bent tubes than plates
};
const KIND_OF = { bku: 'bik', mor: 'emp', mg: 'emp', pak: 'emp', flak: 'emp', mgx: 'emp', camp: 'emp', tex: 'emp' };
const SHAPE_OF = { lid: LID, wheel: WHEEL, track: TRACK, plate: PLATE, bent: BENT, chunk: CHUNK, sand: CHUNK, blade: BLADE, fuse: FUSE };
// pool sizes at cap = 160 (scaled with cap)
const POOL = [40, 28, 32, 20, 10, 20, 56, 6];

/** Returns { burst, update, clear, count, landed, shapes, meshes }. */
export function makeDebris(scene, { cap = 160 } = {}) {
  const SH = buildShapes();
  const OX = f2w(0, 0).x, OZ = f2w(0, 0).z; // world position of field (0, 0): to turn world back into field coordinates
  const pools = [], meshes = [];
  const root = new THREE.Group(); root.name = 'debris'; scene.add(root);
  const col0 = new THREE.Color(1, 1, 1);
  SH.forEach((s, si) => {
    const n = Math.max(2, Math.ceil((POOL[si] * cap) / 160));
    const mesh = forKind(new THREE.InstancedMesh(s.geo, mat('vc'), n), 'inst');
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.setColorAt(0, col0); mesh.instanceColor.setUsage(THREE.DynamicDrawUsage); // the colour buffer exists from the first frame on
    mesh.castShadow = true; mesh.receiveShadow = false; mesh.frustumCulled = false; mesh.count = 0; mesh.visible = false;
    root.add(mesh); meshes.push(mesh);
    const pool = [];
    for (let i = 0; i < n; i++) pool.push({ si, state: -1, seq: 0, age: 0, st: 0, rest: 0, sink: 0, e: 0, px: 0, py: 0, pz: 0, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, q: new THREE.Quaternion(), tq: new THREE.Quaternion(), s: 1, tint: new THREE.Color(), heatMax: 0.5, restit: 0.4, gs: 1, impacts: 0, maxImp: 2, touched: false, big: false, rs: 1 });
    pools.push(pool);
  });

  const landed = [], LCAP = 48, LPOOL = Array.from({ length: LCAP }, () => ({ x: 0, y: 0, big: false }));
  let nAct = 0, seq = 0, acc = 0, dirty = false;
  const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _dq = new THREE.Quaternion(), _qa = new THREE.Quaternion(), _a = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _c = new THREE.Color();
  const _Y = new THREE.Vector3(0, 1, 0), _Z = new THREE.Vector3(0, 0, 1), _X = new THREE.Vector3(1, 0, 0);

  // lowest point of the piece below its centre (box or cylinder contact), for the current orientation
  function ext(p) {
    const q = p.q, x = q.x, y = q.y, z = q.z, w = q.w, r10 = 2 * (x * y + w * z), r11 = 1 - 2 * (x * x + z * z), r12 = 2 * (y * z - w * x), sh = SH[p.si];
    if (sh.cyl) return p.s * (sh.cyl.h * Math.abs(r11) + sh.cyl.r * Math.sqrt(Math.max(0, 1 - r11 * r11)));
    return p.s * (sh.hx * Math.abs(r10) + sh.hy * Math.abs(r11) + sh.hz * Math.abs(r12));
  }
  const rnd = (p) => ((p.rs = (Math.imul(p.rs, 1664525) + 1013904223) >>> 0) / 4294967296); // per piece, for bounce kicks

  function release(p) { if (p.state >= 0) { p.state = -1; nAct--; dirty = true; } }
  /** the oldest piece, resting ones first; si = limit to one shape pool */
  function oldest(si) {
    let best = null, bs = 1e12;
    for (const pool of si === undefined ? pools : [pools[si]]) for (const p of pool) {
      if (p.state < 0) continue;
      const k = p.seq - (p.state >= 2 ? 1e9 : 0);
      if (k < bs) { bs = k; best = p; }
    }
    return best;
  }
  function acquire(si) {
    if (nAct >= cap) release(oldest());
    let p = null;
    for (const c of pools[si]) if (c.state < 0) { p = c; break; }
    if (!p) { p = oldest(si); release(p); }
    p.state = 0; p.seq = ++seq; nAct++; dirty = true;
    p.age = 0; p.st = 0; p.rest = 0; p.sink = 0; p.impacts = 0; p.touched = false; p.big = false; p.gs = 1; p.restit = 0.4; p.heatMax = 0.5;
    return p;
  }

  function addLanded(p) {
    if (landed.length >= LCAP) return;
    const o = LPOOL[landed.length]; o.x = (p.px - OX) / WS; o.y = (p.pz - OZ) / WS; o.big = p.big; landed.push(o);
  }

  // when a piece has bounced enough: find the face that ends up down and the orientation that lays it flat on that face
  function settle(p) {
    p.state = 1; p.st = 0; p.vy = 0;
    _m.makeRotationFromQuaternion(p.q); const te = _m.elements;
    let j = 1;
    if (!SH[p.si].cyl) { const a0 = Math.abs(te[1]), a1 = Math.abs(te[5]), a2 = Math.abs(te[9]); j = a0 >= a1 && a0 >= a2 ? 0 : a1 >= a2 ? 1 : 2; }
    const sg = te[4 * j + 1] >= 0 ? 1 : -1; // the local axis j (times sign) that points most upwards...
    _a.set(te[4 * j], te[4 * j + 1], te[4 * j + 2]).multiplyScalar(sg);
    _qa.setFromUnitVectors(_a, _up); // ...is turned exactly up
    p.tq.copy(_qa).multiply(p.q);
    p.wx = p.wz = 0; // only the turning about the vertical stays (and dies down)
  }

  function yawSpin(p, h) {
    if (Math.abs(p.wy) < 1e-4) return;
    _dq.setFromAxisAngle(_Y, p.wy * h);
    p.q.premultiply(_dq); if (p.state === 1) p.tq.premultiply(_dq);
  }

  function step(h) {
    for (const pool of pools) for (const p of pool) {
      if (p.state < 0) continue;
      p.age += h;
      if (p.state === 0) {
        p.vy -= G * p.gs * h; p.px += p.vx * h; p.py += p.vy * h; p.pz += p.vz * h;
        const w = Math.hypot(p.wx, p.wy, p.wz);
        if (w > 1e-4) { _a.set(p.wx / w, p.wy / w, p.wz / w); _dq.setFromAxisAngle(_a, w * h); p.q.premultiply(_dq).normalize(); }
        const e = ext(p);
        if (p.py < e) {
          p.py = e;
          if (p.vy < 0) {
            const iv = -p.vy;
            if (!p.touched) { p.touched = true; addLanded(p); }
            p.impacts++;
            if (p.impacts >= p.maxImp || iv < 1) settle(p);
            else {
              p.vy = iv * p.restit; p.vx *= 0.72; p.vz *= 0.72;
              p.wx = p.wx * 0.55 + (rnd(p) - 0.5) * iv * 1.4; p.wz = p.wz * 0.55 + (rnd(p) - 0.5) * iv * 1.4; p.wy *= 0.7;
            }
          }
        }
      } else if (p.state === 1) { // sliding to a stop and turning flat
        const f = Math.exp(-6.5 * h); p.vx *= f; p.vz *= f; p.wy *= Math.exp(-3 * h);
        p.px += p.vx * h; p.pz += p.vz * h; yawSpin(p, h);
        p.q.slerp(p.tq, 1 - Math.exp(-12 * h)); p.py = ext(p); p.st += h;
        if (p.st > 0.45 && Math.hypot(p.vx, p.vz) < 0.05) { p.q.copy(p.tq); p.py = p.e = ext(p); p.state = 2; p.rest = 0; p.vx = p.vz = p.wy = 0; }
      } else if (p.state === 2) {
        p.rest += h;
        if (p.rest > REST_LIFE) { p.state = 3; p.sink = 0; }
      } else {
        p.sink += h; p.py = p.e * (1 - (2 * p.sink) / SINK_TIME);
        if (p.sink >= SINK_TIME) release(p);
      }
    }
  }

  function write() {
    for (let si = 0; si < pools.length; si++) {
      const mesh = meshes[si]; let k = 0;
      for (const p of pools[si]) {
        if (p.state < 0) continue;
        const heat = Math.min(1, 0.15 + (0.85 * p.age) / 2.5), f = 1 - p.heatMax * heat;
        _p.set(p.px, p.py, p.pz); _s.setScalar(p.s);
        mesh.setMatrixAt(k, _m.compose(_p, p.q, _s));
        mesh.setColorAt(k, _c.copy(p.tint).multiplyScalar(f));
        k++;
      }
      mesh.count = k; mesh.visible = k > 0;
      mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  const TINT = { steel: '#8e9290', olive: '#7d8164', sand: '#e6d6a6', white: '#ffffff', dark: '#5f6162' };
  // orientation helpers (burst only; allocation here is fine)
  const yawQ = (a) => new THREE.Quaternion().setFromAxisAngle(_Y, -a);
  const randQ = (r) => { const u1 = r(), u2 = r() * 6.2832, u3 = r() * 6.2832, a = Math.sqrt(1 - u1), b = Math.sqrt(u1); return new THREE.Quaternion(a * Math.sin(u2), a * Math.cos(u2), b * Math.sin(u3), b * Math.cos(u3)); };

  function burst({ kind = 'kol', x = 0, y = 0, a = 0, id = 0, h = 0, plan } = {}) { // plan: what flies, instead of the usual list of the kind (death-fx.js)
    const K = KINDS[KIND_OF[kind] || kind] || KINDS.kol, r = mulberry32((Math.imul((id | 0) ^ 0x9e3779b9, 2654435761) ^ hashStr(kind)) >>> 0);
    const rr = (lo, hi) => lo + (hi - lo) * r();
    const base = f2w(x, y, h), fx = Math.cos(a), fz = Math.sin(a), sx = -fz, sz = fx; // heading and sideways in the ground plane
    // 1. list what flies
    const list = [];
    for (const [type, [lo, hi]] of Object.entries(plan ?? K.plan)) { const n = lo + Math.floor(r() * (hi - lo + 1)); for (let i = 0; i < n; i++) list.push(type); }
    // 2. throw it: directions spread evenly round the circle (wheels and tracks keep to their side)
    const a0 = r() * 6.2832, nOut = list.filter((t) => t !== 'lid' && t !== 'fuse' && t !== 'wheel' && t !== 'track').length;
    let io = 0, side = r() < 0.5 ? 1 : -1;
    for (const type of list) {
      const si = SHAPE_OF[type], p = acquire(si);
      let sc = K.ks * rr(0.85, 1.15), lx = rr(-K.len, K.len) * 0.6, ly = rr(-K.side, K.side) * 0.6, lz = K.top * rr(0.4, 1), hs = [2, 4.6], vs = [3, 5.2], spin = [5, 13], dir = 0, q = null;
      p.tint.set(TINT.white); p.maxImp = 2 + Math.floor(r() * 2); // one or two bounces
      p.wx = p.wy = p.wz = 0;
      if (type === 'wheel' || type === 'track') { // from the flanks, outward
        side = -side; ly = side * K.side * rr(0.85, 1.1); lx = rr(-K.len, K.len) * 0.9; lz = type === 'wheel' ? 3.5 : 4;
        dir = a + side * 1.5708 + rr(-0.6, 0.6);
        if (type === 'wheel') { sc = K.kw * rr(0.95, 1.05); hs = [1.8, 3.6]; vs = [2.2, 4.2]; q = yawQ(a); } else { sc = K.ks * 0.95; hs = [1.6, 3.2]; vs = [2, 4]; spin = [4, 9]; }
      } else if (type === 'lid') { lx = rr(-3, 3); ly = 0; lz = K.top + 1; hs = [0.8, 1.8]; vs = [5.2 / Math.sqrt(K.ks), 6.2 / Math.sqrt(K.ks)]; spin = [4, 8]; q = yawQ(a); dir = r() * 6.2832; }
      else if (type === 'blade') { lz = K.top + 3; lx = ly = 0; hs = [3.5, 5.5]; vs = [1.2, 3]; q = new THREE.Quaternion().setFromAxisAngle(_Y, r() * 6.2832); sc = 1; dir = a0 + ((io++ + r() * 0.7) * 6.2832) / Math.max(1, nOut); }
      else if (type === 'fuse') { lx = ly = 0; lz = 2; sc = 1; hs = [0.5, 1.1]; vs = [0.2, 0.8]; dir = r() * 6.2832; q = yawQ(a).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(rr(0.1, 0.4), 0, -rr(0.25, 0.45)))); }
      else { // plates, bent plates, chunks: all round
        dir = a0 + ((io++ + r() * 0.7) * 6.2832) / Math.max(1, nOut);
        if (type === 'bent') { hs = [1.8, 4.2]; vs = [2.6, 5]; }
        if (type === 'chunk') { hs = [1.2, 4.8]; vs = [2, 5.8]; spin = [6, 16]; sc = K.ks * rr(0.7, 1.3); p.tint.set(r() < 0.45 ? TINT.steel : r() < 0.6 ? TINT.olive : TINT.dark); }
        if (type === 'sand') { hs = [0.8, 2.8]; vs = [1.5, 3.8]; spin = [4, 10]; sc = K.ks * rr(1, 1.5); p.tint.set(TINT.sand); p.heatMax = 0.5; }
        if (K === KINDS.dro || K === KINDS.dhe || (K === KINDS.vos || K === KINDS.hal)) { vs = [type === 'chunk' ? -0.5 : 0, 2.5]; hs = [1.5, 4]; lz = rr(0, 8); }
      }
      if (!q) q = randQ(r);
      const sp = rr(hs[0], hs[1]) * 0.36;
      p.s = sc; p.q.copy(q);
      p.px = base.x + (fx * lx + sx * ly) * M; p.pz = base.z + (fz * lx + sz * ly) * M; p.py = base.y + lz * M;
      p.vx = Math.cos(dir) * sp; p.vz = Math.sin(dir) * sp; p.vy = rr(vs[0], vs[1]);
      p.rs = (r() * 4294967296) >>> 0 || 1;
      // spin: random axis (wheels about their axle, blades and the fuselage about the vertical)
      const sw = rr(spin[0], spin[1]), ax = r() * 6.2832, ay = rr(-1, 1), an = Math.sqrt(1 - ay * ay);
      if (type === 'wheel') { const k = side * rr(10, 18); p.wx = sx * k + rr(-2, 2); p.wz = sz * k + rr(-2, 2); p.wy = rr(-2, 2); }
      else if (type === 'blade') { p.wy = (r() < 0.5 ? -1 : 1) * rr(14, 22); p.wx = rr(-0.6, 0.6); p.wz = rr(-0.6, 0.6); }
      else if (type === 'fuse') { p.wy = (r() < 0.5 ? -1 : 1) * rr(3.5, 5.5); p.wx = rr(-0.5, 0.5); p.wz = rr(-0.5, 0.5); p.gs = 0.75; p.restit = 0.3; p.maxImp = 2; p.heatMax = 0.35; p.big = true; }
      else { p.wx = Math.cos(ax) * an * sw; p.wy = ay * sw; p.wz = Math.sin(ax) * an * sw; }
      if (type === 'lid') p.big = true;
      if (type === 'wheel') p.restit = 0.5; else if (type === 'plate' || type === 'bent') p.restit = 0.35;
      if (type === 'lid') p.restit = 0.3;
      p.py = Math.max(p.py, ext(p) + 0.01);
    }
  }

  function update(dt) {
    if (nAct === 0 && !dirty) return landed;
    acc += Math.min(dt, 0.1);
    while (acc >= STEP) { acc -= STEP; step(STEP); }
    write(); dirty = nAct > 0;
    return landed;
  }
  function clear() { for (const pool of pools) for (const p of pool) if (p.state >= 0) { p.state = -1; } nAct = 0; dirty = true; landed.length = 0; update(0); }
  const count = () => nAct;
  debrisLanded = landed;
  return { burst, update, clear, count, landed, shapes: SH, meshes, pools: () => pools.map((p) => p.length) };
}

/** The list of the first ground impacts of the last makeDebris(): same array as makeDebris().landed. Clear it with .length = 0. */
export let debrisLanded = [];
