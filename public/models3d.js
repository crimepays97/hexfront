// Hexfront 3D models. Every number comes from the former canvas drawing code in game.js
// (drawUnit, mkbase, groundBase), so sizes stay exactly as they were. Units are in field
// units; local x points forward, local y sideways, z is the height (as in bx()).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { UNITS, W, H, Q, ART_EL } from './sim.js';

export const WS = 0.01; // three.js units per field unit
const S = Q * WS; // model parts are scaled by Q, like bx() did
const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 14);

// field (x, y, height) -> three.js position; the field centre is the scene origin
export const f2w = (x, y, z = 0) => new THREE.Vector3((x - W / 2) * WS, z * WS, (y - H / 2) * WS);

// Hologram look for the solid world: a cool tint, a glowing rim, fine scanlines and a faint flicker.
// Shapes, colours and shading stay; only the shading of the surface changes.
export const HOLO = { uTime: { value: 0 } };
export function holoize(m, tint = 0.42, rim = 0.85) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = HOLO.uTime;
    sh.fragmentShader = "uniform float uTime;\n" + sh.fragmentShader.replace("#include <opaque_fragment>", `
      float hFr = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.2);
      float hScan = 0.9 + 0.1 * sin(gl_FragCoord.y * 1.7 + uTime * 2.2);
      float hFl = 0.975 + 0.025 * sin(uTime * 41.0);
      outgoingLight = mix(outgoingLight, outgoingLight * vec3(0.62, 0.98, 1.3) + vec3(0.0, 0.07, 0.11), ${tint.toFixed(3)});
      outgoingLight += vec3(0.1, 0.62, 0.95) * hFr * ${rim.toFixed(3)};
      outgoingLight *= hScan * hFl;
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => "holo" + tint + rim;
  return m;
}

const mats = new Map();
export function mat(col, ghost) {
  const key = col + (ghost ? 'g' : '');
  let m = mats.get(key);
  if (!m) {
    m = holoize(new THREE.MeshLambertMaterial({ color: col }));
    if (ghost) { m.transparent = true; m.opacity = 0.5; m.depthWrite = false; }
    mats.set(key, m);
  }
  return m;
}

function kit(parent, ghost, dyn) {
  const put = (geo, x, y, z, sx, sy, sz, col) => {
    const m = new THREE.Mesh(geo, mat(col, ghost));
    m.scale.set(sx * S, sz * S, sy * S);
    m.position.set(x * S, 0, y * S);
    m.castShadow = !ghost;
    m.receiveShadow = !ghost;
    parent.add(m);
    return m;
  };
  return {
    // bx(): lx/ly offset, L length (forward), Wd width, z/h from..height, da turn about its own centre
    box(lx, ly, L, Wd, z, h, col, da = 0) {
      const m = put(BOX, lx, ly, z, L, Wd, h, col);
      m.position.y = (z + h / 2) * S;
      m.rotation.y = -da;
      if (dyn) m.userData.dyn = true;
      return m;
    },
    cyl(lx, ly, r, z, h, col) {
      const m = put(CYL, lx, ly, z, r, r, h, col);
      m.scale.set(r * S, h * S, r * S);
      m.position.y = (z + h / 2) * S;
      return m;
    },
  };
}

// ---------- units ----------
// Returns {group, dyn}; group origin is the unit's ground point, group.rotation.y = -heading.
export function buildUnit(k, en, ghost = false) {
  const r = UNITS[k].rad;
  const g = new THREE.Group();
  const { box } = kit(g, ghost);
  const T = en ? '#93483d' : '#4f6f96', D = en ? '#6a2f28' : '#34506f', G = '#2a2822', M = '#161616', TK = '#2b2a26';
  const dyn = {};
  if (k === 'sol') {
    box(-3, 0, 3, 7, 1, 5, G); box(0, 0, 5, 9, 0, 7, D); box(0, 0, 4.5, 4.5, 7, 3, '#4a4f30'); box(6, 2.5, 10, 1.6, 4, 1.6, M);
  } else if (k === 'kol') {
    box(0, -(r - 3), 2 * r + 8, 6, 0, 5, TK); box(0, r - 3, 2 * r + 8, 6, 0, 5, TK); box(0, 0, 2 * r + 6, 2 * r - 8, 2, 5, D);
    box(-1, 0, r * 1.3, r, 7, 4.5, T); box(r * 0.65 + (r + 12) / 2, 0, r + 12, 3, 8.5, 2.6, M); box(-r * 0.3, -r * 0.25, 3, 3, 11.5, 1.5, G);
  } else if (k === 'mor') {
    box(0, 0, 2 * r + 22, 2 * r + 22, 0, 2, '#7d776a'); box(0, 0, 2 * r + 4, 2 * r + 4, 2, 3, '#8d8a7c');
    for (let i = 0; i < 14; i++) { const an = (i * Math.PI) / 7; box(Math.cos(an) * (r + 8), Math.sin(an) * (r + 8), 5, 7.5, 2, 5.5, i % 2 ? '#a39373' : '#958668', an); }
    box(-r - 4, r * 0.6, 6, 6, 2, 5, '#4d5b40'); box(-r - 4, r * 0.6 + 7, 6, 6, 2, 5, '#4d5b40');
    const tg = new THREE.Group(); // the turret turns with u.ta, one field unit behind the centre
    tg.position.set(-S, 0, 0);
    g.add(tg);
    const kt = kit(tg, ghost);
    const Lb = r + 16, b0 = r * 0.5 + 1, ec = Math.cos(ART_EL), es = Math.sin(ART_EL);
    kt.box(0, 0, r * 1.3, r * 1.2, 6, 5, T); kt.box(b0 - 1, 0, 6, 7, 9, 3, G);
    const bg = new THREE.Group(); // barrel and muzzle brake slide back on recoil
    tg.add(bg);
    const kb = kit(bg, ghost);
    for (let i = 0; i < 8; i++) { const o = ((i + 0.5) * Lb) / 8; kb.box(b0 + o * ec, 0, (Lb / 8) * ec + 3.5, 4, 8 + o * es - (Lb / 16) * es, (Lb / 8) * es + 1, M); }
    kb.box(b0 + Lb * ec, 0, 5, 6, 8 + Lb * es - 2, 4, '#0a0a0a');
    Object.assign(dyn, { tg, bg, ec, es });
  } else if (k === 'dro') {
    const Z = 26;
    box(-(r + 12), 0, 16, 2.8, Z + 3, 2.6, D); box(-(r + 19), 0, 2, 1.6, Z + 3, 7, D); box(0, 0, 5, 2 * r + 10, Z + 1, 2, M);
    box(0, 0, 2 * r + 10, r * 1.2, Z, 7, T); box(r * 0.7, 0, r * 0.8, r * 0.9, Z + 1, 5, '#1c2a34'); box(0, 0, 2, 2, Z + 7, 3, M);
    const R = r + 15, rg = new THREE.Group();
    rg.position.y = (Z + 10) * S;
    g.add(rg);
    const kr = kit(rg, ghost);
    for (let j = 0; j < 2; j++) { const b = kr.box(0, 0, 2 * R, 1.4, 0, 0.4, '#0a0a0a', (j * Math.PI) / 2); b.castShadow = false; }
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ color: '#141414', transparent: true, opacity: ghost ? 0.06 : 0.12, depthWrite: false, side: THREE.DoubleSide }));
    disc.rotation.x = -Math.PI / 2; disc.scale.setScalar(R * S);
    rg.add(disc);
    dyn.rg = rg;
  } else { // flak
    box(0, -(r - 3), 2 * r + 6, 5, 0, 4, TK); box(0, r - 3, 2 * r + 6, 5, 0, 4, TK); box(0, 0, 2 * r + 4, 2 * r - 8, 2, 4, D);
    box(-r * 0.2, 0, r * 0.9, r * 1.1, 6, 4, T); box(r * 0.5 + (r + 10) / 2, -3, r + 10, 2, 8, 2, M); box(r * 0.5 + (r + 10) / 2, 3, r + 10, 2, 8, 2, M);
    box(-r * 0.7, 0, 3, 3, 10, 3, G);
    dyn.radar = box(-r * 0.7, 0, 2, r * 0.9, 13, 2, '#8a8f90');
  }
  return { group: g, dyn };
}

// Per-frame pose of a unit model: u = game unit, t = performance.now().
export function poseUnit(m, u, t) {
  const d = m.dyn;
  if (d.tg) {
    d.tg.rotation.y = u.ang - (u.ta !== undefined ? u.ta : u.ang);
    const rc = (u.rc || 0) * 3;
    d.bg.position.set(-rc * d.ec * S, -rc * d.es * S, 0);
  }
  if (d.rg) d.rg.rotation.y = -t / 35;
  if (d.radar) d.radar.rotation.y = -t / 400;
}

// ---------- bases ----------
// Both bases, the ground fence and posts. Static parts are merged per material.
export function buildBases(ME) {
  const root = new THREE.Group();
  const SAND = '#a39373', SD = '#85785c', CON = '#8d8a7c', DK = '#2e2c27', SL = '#6d7378', WN = '#1c2730', ACC = ['#4f6f96', '#93483d'], CC = ['#6e4b3a', '#4d5b40', '#56626e', '#7a6a45', '#5e3f3a'];
  for (const tm of [0, 1]) {
    const ang = tm ? Math.PI : 0, ca = Math.cos(ang), sa = Math.sin(ang), ax = tm ? W : 0, ay = H / 2, A = ACC[tm === ME ? 0 : 1];
    const add = (lx, ly, fn) => {
      const g = new THREE.Group();
      g.position.copy(f2w(ax + (lx * ca - ly * sa) * Q, ay + (lx * sa + ly * ca) * Q));
      g.rotation.y = -ang;
      root.add(g);
      fn(kit(g, false), g);
    };
    for (let j = -7; j <= 7; j++) { if (!j) continue; add(16, j * 52, (k) => { k.box(0, 0, 14, 40, 0, 7, SAND); k.box(0, 0, 12, 38, 7, 2, SD); }); }
    for (const s of [-1, 1]) add(14, s * 24, (k) => { k.box(0, 0, 8, 8, 0, 14, CON); k.box(0, 0, 10, 10, 14, 2, DK); });
    for (const ly of [-372, -236, -112, 112, 236, 372]) add(14, ly, (k) => { for (const a of [-5, 5]) for (const b of [-5, 5]) k.box(a, b, 2.5, 2.5, 0, 26, DK); k.box(0, 0, 14, 14, 26, 9, SAND); k.box(0, 0, 14.6, 14.6, 29, 3, WN); k.box(0, 0, 18, 18, 35, 2, A); });
    add(-30, 0, (k) => { k.box(0, 0, 32, 38, 0, 10, CON); k.box(0, 0, 34, 40, 10, 2, SD); k.box(16.4, 0, 1.2, 10, 0, 7, DK); k.box(-6, 8, 2.5, 2.5, 12, 40, SL); k.box(6, -8, 1.5, 1.5, 12, 24, SL); const rd = k.box(-6, 8, 16, 2, 52, 2.5, '#9aa0a3'); rd.userData.dyn = true; rd.userData.rate = 1 / 500; });
    for (const s of [-1, 1]) add(-42, s * 75, (k) => { k.box(0, 0, 20, 56, 0, 13, SAND); k.box(0, 0, 22, 58, 13, 2.5, A); k.box(10.3, 0, 1, 6, 0, 8, DK); k.box(10.3, -17, 0.8, 7, 5, 4, WN); k.box(10.3, 17, 0.8, 7, 5, 4, WN); });
    for (const s of [-1, 1]) add(-58, s * 165, (k) => { k.box(0, 0, 36, 70, 0, 22, '#8e8668'); k.box(0, 0, 38, 72, 22, 3, '#5c6150'); k.box(0, 0, 38.4, 72.4, 18, 2, A); k.box(18.3, 0, 1, 44, 0, 16, '#23221e'); });
    for (let k2 = -2; k2 <= 2; k2++) add(-80, k2 * 22, (k) => { k.box(0, 0, 22, 10, 0, 8, CC[(k2 + 2) % 5]); if (k2 % 2) k.box(0, 0, 22, 10, 8, 8, CC[(k2 + 4) % 5]); });
    for (const s of [-1, 1]) add(-82, s * 105, (k) => { k.cyl(0, 0, 12, 0, 20, '#6c7176'); });
    for (const s of [-1, 1]) add(-14, s * 48, (k) => { k.box(0, 0, 2, 2, 0, 30, SL); k.box(0, 0, 7, 9, 30, 3, '#d6cf9c'); });
    add(-4, 36, (k) => { k.box(0, 0, 2, 2, 0, 56, SL); k.box(0, -9, 1, 16, 44, 10, A); });
    // ground fence: posts and two wires (groundBase)
    const HL = H / 2 / Q;
    for (let ly = -HL + 2; ly <= HL - 2; ly += 26) add(-100, ly, (k) => { k.box(0, 0, 2, 2, 0, 11, '#5a574d'); });
    const w = (lx, ly) => [ax + (lx * ca - ly * sa) * Q, ay + (lx * sa + ly * ca) * Q];
    const pts = [];
    for (const z of [6 * Q, 10 * Q]) { const a = w(-100, -HL), b = w(-100, HL); pts.push(f2w(a[0], a[1], z), f2w(b[0], b[1], z)); }
    root.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#1e1c18', transparent: true, opacity: 0.6 })));
  }
  const out = bake(root), spins = [];
  out.traverse((o) => { if (o.userData.rate) spins.push(o); });
  return { root: out, spins };
}

// Buildings scattered over the field (same footprints as always). Three kinds, so they read as
// deliberate places: flat-roofed houses, walled compounds with a house, and half-collapsed ruins.
export function buildRuins(list) {
  const root = new THREE.Group();
  const WALL = ['#cdb78f', '#c2aa80', '#d3bf98', '#b9a078'], ROOF = '#9d8a68', DOOR = '#3a2d20', GLASS = '#2a2f33', RUBBLE = '#a8946c';
  const house = (k, w, h, ht, sg, wall) => {
    k.box(0, 0, w, h, 0, ht, wall);
    k.box(0, 0, w + 3, h + 3, ht, 2.2, ROOF); // flat roof slab with a lip
    k.box(sg * (w / 2 + 0.4), 0, 1.2, Math.min(7, h * 0.35), 0, Math.min(9, ht * 0.65), DOOR);
    for (const sy of [-1, 1]) for (const f of [-0.27, 0.27]) k.box(f * w, sy * (h / 2 + 0.4), Math.min(6, w * 0.18), 1.2, ht * 0.45, Math.min(5, ht * 0.3), GLASS);
    k.box(-sg * w * 0.22, h * 0.18, w * 0.24, h * 0.28, ht + 2.2, 4, wall); // stairwell on the roof
  };
  list.forEach((b, i) => {
    const wall = WALL[i % 4], g = new THREE.Group(), sg = b.x + b.w / 2 < W / 2 ? 1 : -1, w = b.w, h = b.h;
    g.position.copy(f2w(b.x + w / 2, b.y + h / 2));
    root.add(g);
    const k = kit(g, false), kind = i % 3, ht = 12 + (i % 4) * 2;
    if (kind === 0) house(k, w, h, ht, sg, wall);
    else if (kind === 1) { // compound: low wall with a gate gap on the door side, small house at the back
      const T = 2, wh = 5.5;
      k.box(0, -h / 2 + T / 2, w, T, 0, wh, wall); k.box(0, h / 2 - T / 2, w, T, 0, wh, wall); k.box(-sg * (w / 2 - T / 2), 0, T, h - 2 * T, 0, wh, wall);
      for (const sy of [-1, 1]) k.box(sg * (w / 2 - T / 2), sy * (h / 2 - T - (h * 0.22) / 2 - T / 2 + 1), T, h * 0.22, 0, wh, wall);
      const hw = w * 0.5, hh = h * 0.55;
      const sub = new THREE.Group(); sub.position.set(-sg * w * 0.18 * WS, 0, 0); g.add(sub);
      house(kit(sub, false), hw, hh, ht - 2, sg, wall);
    } else { // ruin: a tall back wall, broken sides, rubble inside
      const T = 2.6;
      k.box(-sg * (w / 2 - T / 2), 0, T, h, 0, ht, wall);
      k.box(0, -h / 2 + T / 2, w - T, T, 0, ht * 0.55, wall);
      k.box(w * 0.12, h / 2 - T / 2, w * 0.5, T, 0, ht * 0.3, wall);
      k.box(sg * (w / 2 - T / 2), -h * 0.2, T, h * 0.4, 0, ht * 0.4, wall);
      for (let j = 0; j < 5; j++) { const r = ((i * 7 + j * 13) % 10) / 10; k.box((r - 0.5) * w * 0.6, (((j * 37 + i) % 10) / 10 - 0.5) * h * 0.6, 3 + r * 3, 3 + r * 2, 0, 2 + r * 2.5, RUBBLE, r * 3); }
    }
  });
  return bake(root);
}

// Merge every static mesh per material to keep the draw calls low (meshes marked dyn stay apart).
function bake(root) {
  root.updateMatrixWorld(true);
  const groups = new Map(), keep = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    if (o.userData.dyn) { keep.push(o); return; }
    const g = o.geometry.clone();
    g.applyMatrix4(o.matrixWorld);
    (groups.get(o.material) || groups.set(o.material, []).get(o.material)).push(g);
  });
  const out = new THREE.Group();
  for (const [m, gs] of groups) {
    const mesh = new THREE.Mesh(mergeGeometries(gs, false), m);
    mesh.castShadow = mesh.receiveShadow = true;
    out.add(mesh);
  }
  root.traverse((o) => { if (o.isLineSegments) out.add(o.clone()); });
  for (const m of keep) { // moving parts get a pivot at their place; the mesh turns inside it
    const wp = new THREE.Vector3(), wq = new THREE.Quaternion(), ws = new THREE.Vector3(), pq = new THREE.Quaternion();
    m.matrixWorld.decompose(wp, wq, ws);
    m.parent.getWorldQuaternion(pq);
    const pv = new THREE.Group(), c = new THREE.Mesh(m.geometry, m.material);
    pv.position.copy(wp); pv.quaternion.copy(pq);
    c.scale.copy(m.scale); c.userData.rate = m.userData.rate; c.castShadow = true;
    pv.add(c); out.add(pv);
  }
  return out;
}
