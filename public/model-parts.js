// model-parts.js - the shared building blocks of the finer world models (docs/packages/welt-stilsprache.md): faceted shapes with
// bevelled edges like the soldiers (convex hulls, hard edges, no spheres), the desert palette, and small ready-made things
// (sandbag, crate, shell). Everything goes through collector() of model-tank.js: one mesh per rigid part.
// Units are field units like everywhere: x forward, y sideways, z height.
import * as THREE from 'three';
import { EDGE, collector } from './model-tank.js';
import { forKind } from './kind-mat.js';

/** Desert look (Ben 21.12.2026): a colour mixed with sand, k = how much sand (the faction hint stays: green stays greenish, rust stays rusty). */
export function sand(col, k = 0.62) {
  const c = new THREE.Color(col), s = new THREE.Color('#b39a6b');
  return '#' + c.lerp(s, k).getHexString();
}

/** The palette every model draws from. Team colours never stand here: they come from teamShades() (sh.C, sh.T, sh.D). */
export const PAL = {
  EARTH: '#a98c60', EARTH_D: '#927750', // trodden ground of an emplacement
  BAG: '#b8a47a', BAG_D: '#a08c64', BAG_L: '#c9b78e', // sandbags, three tones so a wall is never one flat colour
  OLIVE: '#5b6146', OLIVE_D: '#434934', OLIVE_L: '#737b58', // painted steel of guns and carriages
  STEEL: '#4a5257', GUN: '#2f3436', BLACK: '#17191a', // bare steel, gun metal, rubber and bores
  BRASS: '#d0a548', WOOD: '#8a6a3c', WOOD_D: '#6b512c', CANVAS: '#8c8663', RUST: '#7a4a28',
};

/** How much team colour a machine carries (development: ?style=accent|team|camo until Ben has chosen). */
export const styleOf = () => (typeof location !== 'undefined' && new URLSearchParams(location.search).get('style')) || 'accent';

/** collector() with faceted shapes. `at(x, y, angle, z, fn)` draws everything inside fn in a turned and moved frame. */
export function parts(S, ox = 0) {
  const c = collector(S, ox);
  let cx = 0, cy = 0, cz = 0, ca = 1, sa = 0;
  const M = ([x, y, z]) => [cx + x * ca - y * sa, cy + x * sa + y * ca, cz + z];
  const H = (pts, col) => c.hullR(pts.map(M), col);
  const P = {
    c, hull: H, flush: (parent, mat) => c.flush(parent, mat),
    at(x, y, ang, z, fn) {
      const o = [cx, cy, cz, ca, sa], n = Math.atan2(sa, ca) + ang;
      [cx, cy, cz] = M([x, y, z]); ca = Math.cos(n); sa = Math.sin(n);
      fn(P);
      [cx, cy, cz, ca, sa] = o;
    },
    /** plain box: centre (x, y), L long, W wide, from z up by h */
    box(x, y, L, W, z, h, col) {
      const m = Math.min(L, W, h);
      if (EDGE.on && m >= EDGE.min) { const [X, Y, Z] = M([x, y, z]); c.bbox(X, Y, L, W, Z, h, col, Math.atan2(sa, ca), Math.min(EDGE.most, m * EDGE.part)); return; } // broken edges that the light runs round (model-tank.js)
      const p = []; for (const a of [-1, 1]) for (const b of [-1, 1]) for (const k of [0, 1]) p.push([x + (a * L) / 2, y + (b * W) / 2, z + k * h]);
      H(p, col);
    },
    /** box with every edge bevelled by b: the standard body of anything bigger than a hand */
    bev(x, y, L, W, z, h, col, b = 0.3) {
      const l = L / 2, w = W / 2, p = [];
      b = Math.min(b, l * 0.45, w * 0.45, h * 0.45);
      if (EDGE.on && b > 0.02) { const [X, Y, Z] = M([x, y, z]); c.bbox(X, Y, L, W, Z, h, col, Math.atan2(sa, ca), Math.min(b, Math.min(L, W, h) * 0.3)); return; } // (a bevel near half the thickness would leave slivers of faces)
      for (const a of [-1, 1]) for (const d of [-1, 1]) {
        for (const zz of [z, z + h]) p.push([x + a * (l - b), y + d * (w - b), zz]);
        for (const zz of [z + b, z + h - b]) p.push([x + a * l, y + d * (w - b), zz], [x + a * (l - b), y + d * w, zz]);
      }
      H(p, col);
    },
    /** block from a bottom to a top rectangle, each [x0, x1, y0, y1, z]: sloped plates, wedges */
    slab(b, t, col) {
      const p = []; for (const r of [b, t]) for (const x of [r[0], r[1]]) for (const y of [r[2], r[3]]) p.push([x, y, r[4]]);
      H(p, col);
    },
    /** faceted round bar from p0 to p1 (flats at r0 and r1), n sides */
    tube(p0, p1, r0, r1, col, n = 8) {
      const ax = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], L = Math.hypot(...ax), a = ax.map((v) => v / (L || 1));
      if (L < 1e-6) return; // no length, no body (a hull of flat points would break the build)
      if (EDGE.on && n > EDGE.flat && Math.max(r0, r1) >= EDGE.thick) { c.rod(M(p0), M(p1), r0, r1, col, Math.round(n * EDGE.round)); return; } // a real round body with smooth sides instead of a faceted one
      const r = Math.abs(a[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], dp = r[0] * a[0] + r[1] * a[1] + r[2] * a[2];
      let f = [r[0] - a[0] * dp, r[1] - a[1] * dp, r[2] - a[2] * dp]; const fl = Math.hypot(...f) || 1; f = f.map((v) => v / fl);
      const s = [a[1] * f[2] - a[2] * f[1], a[2] * f[0] - a[0] * f[2], a[0] * f[1] - a[1] * f[0]], k = Math.cos(Math.PI / n), pts = [];
      for (const [p, rr] of [[p0, r0], [p1, r1]]) for (let i = 0; i < n; i++) {
        const an = ((i + 0.5) * 2 * Math.PI) / n, u = (Math.cos(an) * rr) / k, v = (Math.sin(an) * rr) / k;
        pts.push([p[0] + f[0] * u + s[0] * v, p[1] + f[1] * u + s[1] * v, p[2] + f[2] * u + s[2] * v]);
      }
      H(pts, col);
    },
    /** upright faceted disc or drum: centre (x, y), from z up by h, radius r at the bottom and r1 at the top */
    disc(x, y, z, h, r, col, n = 10, r1 = r) { P.tube([x, y, z], [x, y, z + h], r, r1, col, n); },
    /** a convex side profile [[x, z], ...] pulled out sideways from y0 to y1 */
    profile(pts, y0, y1, col) { H(pts.flatMap(([x, z]) => [[x, y0, z], [x, y1, z]]), col); },
    /** a sandbag lying at (x, y, z), its long side turned by ang: flat underneath, bulging in the middle */
    bag(x, y, z, ang, col, L = 8.6, W = 5, hh = 3.1) {
      const N = 12, K = Math.cos(Math.PI / N), p = [], sq = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e); // twelve sides, five levels, a squared-off outline: a filled bag, not a cut stone
      for (const [zz, fl, fw] of [[0, 0.8, 0.72], [hh * 0.14, 0.94, 0.9], [hh * 0.45, 1, 1], [hh * 0.8, 0.93, 0.88], [hh, 0.72, 0.62]]) for (let i = 0; i < N; i++) { const a = ((i + 0.5) * 2 * Math.PI) / N; p.push([(sq(Math.cos(a), 0.7) * L * fl) / 2 / K, (sq(Math.sin(a), 0.8) * W * fw) / 2 / K, zz]); }
      P.at(x, y, ang, z, () => H(p, col));
    },
    /** a wooden crate with a lid and two iron bands */
    crate(x, y, z, ang, l, w, h, col = PAL.WOOD, lid = PAL.WOOD_D) {
      P.at(x, y, ang, z, () => {
        P.bev(0, 0, l, w, 0, h, col, 0.18);
        P.box(0, 0, l + 0.35, w + 0.35, h - 0.85, 0.5, lid);
        for (const o of [-0.3, 0.3]) P.box(o * l, 0, 0.55, w + 0.5, 0.05, h + 0.05, PAL.STEEL);
      });
    },
    /** an artillery round: brass case, painted shell with a band, pointed fuze. from/to give its axis (standing or lying) */
    shell(p0, dir, col = PAL.OLIVE_D, band = PAL.BRASS, r = 0.95, len = 8) {
      const at = (s) => [p0[0] + dir[0] * s * len, p0[1] + dir[1] * s * len, p0[2] + dir[2] * s * len];
      P.tube(at(0), at(0.5), r, r, PAL.BRASS, 8); P.tube(at(0.5), at(0.56), r * 1.04, r * 1.04, band, 8);
      P.tube(at(0.56), at(0.8), r, r * 0.92, col, 8); P.tube(at(0.8), at(1), r * 0.92, r * 0.22, col, 8);
    },
  };
  return P;
}

// ---------- shapes that are computed once ----------
// A finely detailed machine takes 20 to 40 ms to build (hundreds of convex hulls), which would be a visible hitch every time one appears. Its shape is
// the same every time, so it is computed for the first one and then shared by all of the same colours, on the graphics card as well. Never change such
// a geometry afterwards (clone it first, as buildWorker in models3d.js does); a unit that leaves the field may call dispose(), which does nothing here.
const KEPT = new Map(), KEEP = 6; // name -> colours -> geometry, at most this many colour sets per name (the player tries out colours)
function kept(name, sh, make) {
  const all = KEPT.get(name) || KEPT.set(name, new Map()).get(name), key = sh ? `${sh.C}|${sh.T}|${sh.D}` : '';
  let geo = all.get(key);
  if (geo) { all.delete(key); all.set(key, geo); return geo; } // the one used last goes to the end
  if (all.size >= KEEP) { const [k0, g0] = all.entries().next().value; all.delete(k0); THREE.BufferGeometry.prototype.dispose.call(g0); } // still in use somewhere: three.js uploads it again
  geo = make(); geo.dispose = () => {};
  all.set(key, geo);
  return geo;
}
const shapeOf = (S, ox, mat, draw) => { const tmp = new THREE.Group(), p = parts(S, ox); draw(p); p.flush(tmp, mat); return tmp.children[0].geometry; };
/** One rigid part (one mesh) drawn by draw(p), p = parts(S, ox), computed once per name and team colours. */
export function solid(parent, mat, S, ox, name, sh, draw) {
  const m = new THREE.Mesh(kept(name, sh, () => shapeOf(S, ox, mat, draw)), mat('vc'));
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

// ---------- moving running gear, instanced: one draw call for all wheels, one for all track links of a vehicle ----------
/** Field units the vehicle travels per model unit (Q of sim.js times the unit scale USC of render3d.js): turns m.dist into model units. */
export const ROLL = 1.15 * 2.88;
/** The steering angle of the vehicle that is being posed (models3d.js sets it before the model's own pose): its front wheels turn into the bend.
 *  wheel: only wheels at least this big steer (not the rollers of a track). Looks only; chosen by the AI. */
export const STEER = { a: 0, wheel: 5.5, most: 0.42, gain: 0.55 };
const _q2 = new THREE.Quaternion(), _y = new THREE.Vector3(0, 1, 0);
const _m = new THREE.Matrix4(), _r = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _z = new THREE.Vector3(0, 0, 1);

/** One instanced mesh from what draw(p) builds around the origin with parts(). */
function instanced(parent, mat, S, n, draw, name) { // name: the shape is computed once (kept above)
  const mesh = forKind(new THREE.InstancedMesh(name ? kept(name, null, () => shapeOf(S, 0, mat, draw)) : shapeOf(S, 0, mat, draw), mat('vc'), n), 'inst');
  mesh.castShadow = false; mesh.receiveShadow = true; mesh.frustumCulled = false; // no shadow pass: wheels and links sit under the hull's shadow (measured: every extra shadow call costs frame time with 150 units)
  parent.add(mesh);
  return mesh;
}

/** Crew that sits inside an emplacement or a hull: no shadow pass of their own (14 rigid parts per man would double their cost). */
export const noShadow = (root) => root.traverse((o) => { if (o.isMesh) o.castShadow = false; });

/** Wheels that really turn. list = [{ x, y, z, r }] (axle sideways through (x, z) at y, rolling radius r), draw(p) builds ONE wheel
 *  around the origin, axle along y. Returns { mesh, roll(dist, lift) }: dist = m.dist of the unit (field units travelled),
 *  lift(i) = optional height offset of wheel i in model units (suspension). Set every frame, nothing adds up. */
export function wheelSet(parent, mat, S, list, draw, ox = 0, name) {
  const mesh = instanced(parent, mat, S, list.length, draw, name);
  // which wheels steer: road wheels (big, one on each side) of a vehicle with more than one axle; the front half of the axles turns, the foremost the most
  const xs = [...new Set(list.filter((w) => w.y !== 0 && w.r >= STEER.wheel).map((w) => w.x))].sort((a, b) => b - a), turn = new Map();
  if (xs.length > 1 && xs.length <= 4) xs.slice(0, Math.ceil(xs.length / 2 - 0.01) || 1).forEach((x, k) => turn.set(x, 1 - k * 0.45));
  let last = NaN, lastS = 0;
  const roll = (dist = 0, lift) => {
    const st = turn.size ? STEER.a : 0;
    if (dist === last && st === lastS) return; // standing still: nothing to recompute or upload
    last = dist; lastS = st;
    list.forEach((w, i) => {
      _q.setFromAxisAngle(_z, -(dist / ROLL) / w.r);
      const k = st && w.y !== 0 && w.r >= STEER.wheel ? turn.get(w.x) : 0; if (k) _q.premultiply(_q2.setFromAxisAngle(_y, -st * k));
      _p.set((w.x - ox) * S, (w.z + (lift ? lift(i) : 0)) * S, w.y * S);
      mesh.setMatrixAt(i, _m.compose(_p, _q, _s));
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  roll(0);
  return { mesh, roll };
}

/** Track links that run round their loop. path = closed side profile [[x, z], ...] given so that the TOP run goes forward (+x),
 *  ys = the y of each track (both sides), pitch = distance from link to link, draw(p) builds ONE link around the origin: lying
 *  along x, its outer face up (+z), as wide as the track along y. Returns { mesh, run(dist) }. */
export function trackSet(parent, mat, S, path, ys, pitch, draw, ox = 0, name) {
  const seg = [], n0 = path.length; let total = 0;
  for (let i = 0; i < n0; i++) { const a = path[i], b = path[(i + 1) % n0], len = Math.hypot(b[0] - a[0], b[1] - a[1]); seg.push({ a, b, len, at: total }); total += len; }
  const per = Math.max(1, Math.round(total / pitch)), step = total / per, mesh = instanced(parent, mat, S, per * ys.length, draw, name);
  let last = NaN;
  const run = (dist = 0) => {
    if (dist === last) return; // standing still: nothing to recompute or upload
    last = dist;
    const off = ((dist / ROLL) % step + step) % step;
    let k = 0, j = 0;
    for (let i = 0; i < per; i++) {
      const s = (i * step + off) % total;
      if (s < seg[j].at) j = 0;
      while (j < seg.length - 1 && s >= seg[j].at + seg[j].len) j++;
      const g = seg[j], f = (s - g.at) / (g.len || 1), x = g.a[0] + (g.b[0] - g.a[0]) * f, z = g.a[1] + (g.b[1] - g.a[1]) * f;
      _q.setFromAxisAngle(_z, Math.atan2(g.b[1] - g.a[1], g.b[0] - g.a[0]));
      for (const y of ys) { _p.set((x - ox) * S, z * S, y * S); mesh.setMatrixAt(k++, _m.compose(_p, _q, _s)); }
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  run(0);
  return { mesh, run };
}
