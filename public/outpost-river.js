// outpost-river.js - the river and its bridges on the large map of the scenery style "Outpost". Picture only.
//   createOutpostRiver(parent) -> { sync(city, now), dispose() }
//   city.$river   = [{ pts: [[x, y], ...], w }]   arms of the river in field units, w = width (they may split round an island and join)
//   city.$bridges = [{ x, y, len, w, a }]         middle, length along the way over, width, angle in the field plane (0: along x)
// Without data nothing is drawn. Everything lies flat on the ground (units are drawn at ground height): banks and water are one mesh that is
// shaded like a slope, the deck of a bridge is a hair above the water and below the light spots of the units; height reads from rails and posts.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { f2w, WS } from './models3d.js';
import { DAY_AIR } from './day-cycle.js';

const BANK = 100, STEP = 40; // width of the slope beside the water; mesh cell (field units)
const Y_WATER = 0.4, Y_DECK = 0.85; // field units above the ground (craters 0.15 sink, the light spot of a unit at 1 stays visible)
const FAR = 1e9;

/** Smooth course through the points, sampled every ~80 field units. */
function course(pts) {
  if (pts.length < 2) return [];
  const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, 0, y)), false, 'centripetal');
  return c.getSpacedPoints(Math.max(2, Math.ceil(c.getLength() / 80))).map((p) => [p.x, p.z]);
}
const segments = (river) => river.flatMap((r) => { const p = course(r.pts || []); return p.slice(1).map((b, i) => ({ a: p[i], b, h: r.w / 2 })); });

/** Signed distance to the water (negative: in it) and the direction away from the nearest arm. */
function field(segs, x, y) {
  let d = FAR, gx = 0, gy = 1;
  for (const s of segs) {
    const ax = s.a[0], ay = s.a[1], dx = s.b[0] - ax, dy = s.b[1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    const ex = x - ax - dx * t, ey = y - ay - dy * t, l = Math.hypot(ex, ey), q = l - s.h;
    if (q < d) { d = q; gx = l ? ex / l : 0; gy = l ? ey / l : 1; }
  }
  return [d, gx, gy];
}

function waterGeometry(segs) {
  if (!segs.length) return null;
  const R = BANK + STEP * 2, box = [FAR, FAR, -FAR, -FAR];
  for (const s of segs) for (const p of [s.a, s.b]) { box[0] = Math.min(box[0], p[0] - s.h - R); box[1] = Math.min(box[1], p[1] - s.h - R); box[2] = Math.max(box[2], p[0] + s.h + R); box[3] = Math.max(box[3], p[1] + s.h + R); }
  const nx = Math.ceil((box[2] - box[0]) / STEP), ny = Math.ceil((box[3] - box[1]) / STEP), vert = new Int32Array((nx + 1) * (ny + 1)).fill(-1), cache = new Array(vert.length);
  const at = (i, j) => (cache[j * (nx + 1) + i] ??= field(segs, box[0] + i * STEP, box[1] + j * STEP));
  const pos = [], nor = [], D = [], G = [], idx = [];
  const use = (i, j) => {
    const n = j * (nx + 1) + i; if (vert[n] >= 0) return vert[n];
    const [d, gx, gy] = at(i, j), p = f2w(box[0] + i * STEP, box[1] + j * STEP, Y_WATER);
    pos.push(p.x, p.y, p.z); nor.push(0, 1, 0); D.push(d); G.push(gx, gy);
    return (vert[n] = D.length - 1);
  };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    if (Math.min(at(i, j)[0], at(i + 1, j)[0], at(i, j + 1)[0], at(i + 1, j + 1)[0]) > BANK) continue;
    const a = use(i, j), b = use(i + 1, j), c = use(i + 1, j + 1), e = use(i, j + 1);
    idx.push(a, e, c, a, c, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aD', new THREE.Float32BufferAttribute(D, 1)); g.setAttribute('aG', new THREE.Float32BufferAttribute(G, 2)); g.setIndex(idx);
  return g;
}

const col = (hex) => ({ value: new THREE.Color(hex) });
function waterMaterial(uT) {
  const m = new THREE.MeshLambertMaterial({ transparent: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uT, cDeep: col(0x244b63), cShal: col(0x4f8f94), cFoam: col(0xd6e6e4), cWet: col(0x5e4652), cRock: col(0x8d6f74), cSand: col(0xbea6a0), cLip: col(0xd9c5bb) });
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'attribute float aD; attribute vec2 aG; varying float vD; varying vec2 vG, vF;\nvoid main() { vD = aD; vG = aG; vF = (modelMatrix * vec4(position, 1.0)).xz * 100.0;');
    sh.fragmentShader = sh.fragmentShader
      .replace('void main() {', `uniform float uT; uniform vec3 cDeep, cShal, cFoam, cWet, cRock, cSand, cLip; varying float vD; varying vec2 vG, vF;
      float h21(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
      float waves(vec2 p) { return vn(p / 110.0 + vec2(uT * 0.21, uT * 0.33)) + 0.6 * vn(p / 46.0 - vec2(uT * 0.45, uT * 0.12)); }
      void main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 g = normalize(vG + 1e-5); float wob = (vn(vF / 70.0) - 0.5) * 16.0, d = vD + wob;
      if (d > ${BANK.toFixed(1)}) discard;
      vec2 slope = vec2(0.0);
      if (d < 0.0) {
        float w = waves(vF), deep = smoothstep(0.0, 190.0, -d);
        vec3 c = mix(cShal, cDeep, deep);
        c *= 1.0 - 0.38 * smoothstep(-75.0, -5.0, d) * smoothstep(-0.1, 0.6, dot(g, vec2(-0.9, -0.42))); // the bank on the side of the sun throws its shade
        c = mix(c, cFoam, 0.75 * smoothstep(-16.0 - 10.0 * sin(uT * 1.7 + vn(vF / 90.0) * 9.0), 0.0, d) * smoothstep(0.3, 0.75, vn(vF / 34.0 + uT * 0.25)));
        c = mix(c, cFoam, 0.3 * smoothstep(1.17, 1.32, w)); // glints on the crests
        diffuseColor.rgb = c;
        slope = vec2(waves(vF + vec2(14.0, 0.0)) - w, waves(vF + vec2(0.0, 14.0)) - w) * -0.9;
      } else {
        vec3 c = mix(cWet, cRock, smoothstep(10.0, 34.0, d));
        c *= 0.86 + 0.28 * vn(vec2(d * 0.16, (vF.x + vF.y) / 260.0)); // bands of the cut earth
        c *= 0.9 + 0.2 * vn(vF / 22.0);
        c = mix(c, cLip, smoothstep(52.0, 62.0, d));
        c = mix(c, cSand, smoothstep(68.0, 92.0, d));
        diffuseColor.rgb = c;
        diffuseColor.a = 1.0 - smoothstep(76.0, ${BANK.toFixed(1)}, d);
        slope = -g * 1.5 * (1.0 - smoothstep(46.0, 62.0, d));
      }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      normal = normalize((viewMatrix * vec4(slope.x, 1.0, slope.y, 0.0)).xyz);`);
  };
  m.customProgramCacheKey = () => 'outpost-river';
  return m;
}

// ---------- the bridges: drawn in field units (x along the way, y up, z across), one mesh per bridge and material
const paint = (g, hex) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const box = (sx, sy, sz, x, y, z, hex) => paint(new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z), hex);
/** A pointed pier head in the water beside the deck, pointing to the side `s`. */
const pier = (x, z, s) => paint(new THREE.CylinderGeometry(20, 28, 14, 4).scale(1, 1, 1.8).translate(x, Y_WATER + 4, z + s * 26), 0x756670);

function bridgeGeometry(b, segs) {
  const { len, w } = b, H = len / 2, W = w / 2, c = Math.cos(b.a), s = Math.sin(b.a);
  const wet = (x, z) => field(segs, b.x + x * c - z * s, b.y + x * s + z * c)[0];
  const solid = [], glow = [], shade = [];
  solid.push(box(len, 14, w, 0, Y_DECK - 7, 0, 0x6e6473)); // the road
  for (let x = -H + 60, i = 0; x < H - 30; x += 90, i++) solid.push(box(5, 1, w - 70, x, Y_DECK - 0.4, 0, 0x4a4153)); // joints
  for (let x = -H + 40; x < H - 60; x += 130) glow.push(box(52, 1, 8, x + 26, Y_DECK - 0.35, 0, 0x8ff2f6));
  for (const side of [-1, 1]) {
    solid.push(box(len, 9, 22, 0, Y_DECK + 3, side * (W - 11), 0xd9cec3)); // kerb
    solid.push(box(len, 1.2, 14, 0, Y_DECK, side * (W - 34), 0x9a8e98));
    for (const y of [22, 38]) solid.push(box(len - 30, 4.5, 5, 0, y, side * (W - 8), y > 30 ? 0xe6dccb : 0x565a66)); // the rail: a man reaches the top bar with his hand
    const n = Math.max(2, Math.round((len - 40) / 85));
    for (let i = 0; i <= n; i++) solid.push(box(7, 40, 7, -H + 20 + ((len - 40) * i) / n, 20, side * (W - 8), 0x565a66));
    for (const end of [-1, 1]) { // a post at every corner, outside the road
      const x = end * (H - 18), z = side * (W + 17);
      solid.push(box(34, 82, 34, x, 41, z, 0xd9cec3), box(42, 12, 42, x, 6, z, 0x6e6473), box(40, 7, 40, x, 84, z, 0x565a66));
      glow.push(box(16, 12, 16, x, 93, z, end < 0 ? 0xffc46e : 0x8ff2f6));
    }
    for (let x = -H + 120; x < H - 100; x += 190) if (wet(x, side * (W + 40)) < -50) solid.push(pier(x, side * W, side));
    for (let x = -H; x < H - 1; x += 60) { // shade on the water beside the deck
      const x1 = Math.min(H, x + 60); if (wet((x + x1) / 2, side * (W + 30)) > -10) continue;
      const q = new THREE.PlaneGeometry(x1 - x, 70).rotateX(-Math.PI / 2).translate((x + x1) / 2, Y_WATER + 0.2, side * (W + 35)), pa = q.attributes.position, a = new Float32Array(pa.count * 4);
      for (let i = 0; i < pa.count; i++) a.set([0.02, 0.02, 0.05, Math.abs(pa.getZ(i)) < W + 30 ? 0.5 : 0], i * 4);
      q.setAttribute('color', new THREE.BufferAttribute(a, 4)); shade.push(q);
    }
  }
  const merge = (list) => { if (!list.length) return null; const g = mergeGeometries(list, false); for (const p of list) p.dispose(); return g; };
  return { solid: merge(solid), glow: merge(glow), shade: merge(shade) };
}

/** The edge of a field that is not a rectangle: a low kerb along the outline (field units, closed). */
function kerb(pts, mat) {
  const list = pts.map((a, i) => {
    const b = pts[(i + 1) % pts.length], dx = b[0] - a[0], dy = b[1] - a[1];
    return paint(new THREE.BoxGeometry(Math.hypot(dx, dy) + 24, 26, 46).rotateY(-Math.atan2(dy, dx)).translate((a[0] + b[0]) / 2, 8, (a[1] + b[1]) / 2), 0xd9cec3);
  });
  const m = new THREE.Mesh(mergeGeometries(list, false), mat), o = f2w(0, 0, 0); for (const g of list) g.dispose();
  m.position.set(o.x, 0, o.z); m.scale.setScalar(WS); return m;
}

export function createOutpostRiver(parent) {
  const root = new THREE.Group(), uT = { value: 0 };
  root.userData.scenic = true; parent.add(root);
  let water = null, stone = null, lamp = null, dim = null;
  let seenR, seenB, key = '';
  const clear = () => { root.traverse((o) => o.geometry?.dispose()); root.clear(); };
  function build(river, bridges, outline) {
    water ??= waterMaterial(uT);
    stone ??= new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -4 });
    lamp ??= new THREE.MeshBasicMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -5 });
    dim ??= new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 });
    const segs = segments(river), wg = waterGeometry(segs);
    if (wg) { const m = new THREE.Mesh(wg, water); m.receiveShadow = true; m.renderOrder = -1; root.add(m); }
    if (outline) root.add(kerb(outline, stone));
    for (const b of bridges) {
      const g = bridgeGeometry(b, segs), at = new THREE.Group();
      at.position.copy(f2w(b.x, b.y, 0)); at.rotation.y = -b.a; at.scale.setScalar(WS);
      for (const [geo, mat, cast] of [[g.solid, stone, true], [g.glow, lamp, false], [g.shade, dim, false]]) if (geo) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = mat === stone; at.add(m); }
      root.add(at);
    }
  }
  return {
    group: root,
    /** city: the houses of the battle; now: milliseconds (performance.now()). Builds only when river or bridges change. */
    sync(city, now = 0) {
      const river = city?.$river, bridges = city?.$bridges, outline = city?.$outline;
      if (river !== seenR || bridges !== seenB) {
        seenR = river; seenB = bridges;
        const next = river || bridges ? JSON.stringify([river, bridges, outline]) : '';
        if (next !== key) { key = next; clear(); if (next) build(river || [], bridges || [], outline); }
      }
      if (!key) return;
      uT.value = (now / 1000) % 3600;
      lamp.color.setRGB(DAY_AIR.value.x, DAY_AIR.value.y, DAY_AIR.value.z);
    },
    dispose() { clear(); parent.remove(root); for (const m of [water, stone, lamp, dim]) m?.dispose(); },
  };
}
