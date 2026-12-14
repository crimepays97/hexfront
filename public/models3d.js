// Hexfront 3D models. Every number comes from the former canvas drawing code in game.js
// (drawUnit, mkbase, groundBase), so sizes stay exactly as they were. Units are in field
// units; local x points forward, local y sideways, z is the height (as in bx()).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { UNITS, H, Q, ART_EL } from './sim.js';
import { RT, YARD } from './rt.js';
import { buildTank, buildAmx } from './model-tank.js';
import { buildApache } from './model-heli.js';
import { buildSoldier, poseSoldier } from './model-soldier.js';
const W = RT.w; // the real-time field is three times as long as the old one (sim.js W)
import { current, teamShades } from './colors.js';

export const WS = 0.01; // three.js units per field unit
const S = Q * WS; // model parts are scaled by Q, like bx() did
const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 14);

// field (x, y, height) -> three.js position; the field centre is the scene origin
export const f2w = (x, y, z = 0) => new THREE.Vector3((x - W / 2) * WS, z * WS, (y - H / 2) * WS);

// Hologram look for the solid world: a cool tint, a glowing rim, faint static scanlines, NO flicker (a pulse at 3-10 Hz strains the eyes).
// Shapes, colours and shading stay; only the shading of the surface changes.
export const HOLO = { uTime: { value: 0 } };
export function holoize(m, tint = 0.42, rim = 0.85) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = HOLO.uTime;
    sh.fragmentShader = "uniform float uTime;\n" + sh.fragmentShader.replace("#include <opaque_fragment>", `
      float hFr = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.2);
      float hScan = 0.97 + 0.03 * sin(gl_FragCoord.y * 1.7); // static and faint: no time term, so nothing moves or pulses (eye strain)
      float hFl = 1.0;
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
    m = holoize(new THREE.MeshLambertMaterial(col === 'vc' ? { vertexColors: true } : { color: col })); // 'vc': the colour comes from the vertices (merged parts)
    if (ghost) { m.transparent = true; m.opacity = 0.5; m.depthWrite = false; }
    mats.set(key, m);
  }
  return m;
}

function kit(parent, ghost, dyn, force) {
  const put = (geo, x, y, z, sx, sy, sz, col) => {
    const m = new THREE.Mesh(geo, mat(force || col, ghost));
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
export function buildUnit(k, en, ghost = false, armed = true, weapon = '') {
  const r = UNITS[k].rad;
  const g = new THREE.Group();
  const sh = teamShades(en ? current.enemy : current.own); // every part in the team colour (default: blue = mine, red = enemy)
  const C = sh.C;
  const { box } = kit(g, ghost, false, C);
  const T = sh.T, D = sh.D, G = '#2a2822', M = '#161616', TK = '#2b2a26';
  const dyn = {};
  if (k === 'sol') {
    Object.assign(dyn, buildSoldier({ g, mat: (col) => mat(col, ghost), S, sh, armed, weapon }));
  } else if (k === 'mg') { // sandbag ring with a machine gun on a tripod
    for (let i = 0; i < 12; i++) { const an = (i * Math.PI) / 6; if (i !== 0) box(Math.cos(an) * r, Math.sin(an) * r, 5, 7, 0, 6, i % 2 ? '#a39373' : '#958668', an); }
    box(0, 0, 3, 3, 0, 8, G); box(3, 0, 8, 3.5, 8, 3, M); box(12, 0, 12, 1.5, 9, 1.5, M); box(1, 5, 4, 4, 7, 3, G);
    box(-6, -5, 4, 5, 0, 6, D); box(-6, 5, 4, 5, 0, 6, D);
  } else if (k === 'mgx') { // fortified nest: concrete pad, a double ring of sandbags, a heavy gun, crates, and a camouflage net on posts over the back
    const SB = ['#a39373', '#958668', '#ab9b7a'], NET = ['#4f5a3a', '#5f6b45', '#6d6a4a', '#46512f', '#58603c'];
    box(0, 0, 2 * r + 16, 2 * r + 16, 0, 2, '#8d8a7c');
    for (let i = 0; i < 18; i++) { const an = (i * Math.PI) / 9; if (i === 9) continue; box(Math.cos(an) * r, Math.sin(an) * r, 6, 8, 2, 6, SB[i % 3], an); box(Math.cos(an + 0.17) * r, Math.sin(an + 0.17) * r, 6, 8, 8, 5, SB[(i + 1) % 3], an + 0.17); }
    for (let i = 0; i < 10; i++) { const an = (i * Math.PI) / 5 + 0.3; box(Math.cos(an) * (r + 7), Math.sin(an) * (r + 7), 5, 7, 2, 4, SB[(i + 2) % 3], an); } // outer low ring
    box(0, 0, 4, 4, 2, 10, G); box(4, 0, 10, 4.5, 11, 4, M); box(15, 0, 16, 2, 12.5, 2, M); box(23.5, 0, 2, 3, 12, 3, M); box(2, -2.5, 6, 2.5, 15, 2, '#3a3a36'); // gun on a post, with a shield plate
    box(6, 0, 2, 12, 9, 8, D);
    box(-9, -8, 6, 6, 2, 6, D); box(-9, 8, 6, 6, 2, 6, D); box(-13, 0, 5, 9, 2, 5, '#4d5b40'); // ammo crates
    // the net: posts at the back, patches sagging between them, frayed strips hanging at the edges
    for (const [px, py, h] of [[-r - 2, -r - 2, 24], [-r - 2, r + 2, 24], [r * 0.4, -r - 2, 27], [r * 0.4, r + 2, 27]]) box(px, py, 1.6, 1.6, 2, h, '#5a4a3c');
    const x0 = -r - 6, x1 = r * 0.4 + 6, y0 = -r - 6, y1 = r + 6, nx = 5, ny = 6;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const cx = x0 + ((i + 0.5) * (x1 - x0)) / nx, cy = y0 + ((j + 0.5) * (y1 - y0)) / ny;
      const sag = 3 * Math.sin((Math.PI * (i + 0.5)) / nx) * Math.sin((Math.PI * (j + 0.5)) / ny); // lowest in the middle
      box(cx, cy, (x1 - x0) / nx + 1.5, (y1 - y0) / ny + 1.5, 24 + (2 * (i + 0.5)) / nx - sag, 0.9, NET[(i * 3 + j * 2) % 5], ((i + j) % 3 - 1) * 0.08);
    }
    for (let j = 0; j < 8; j++) { const y = y0 + 2 + (j * (y1 - y0 - 4)) / 7; box(x1 + 0.5, y, 0.6, 2.6, 15 + (j % 3) * 2, 9 - (j % 3) * 2, NET[j % 5]); box(x0 - 0.5, y, 0.6, 2.6, 13 + (j % 2) * 3, 11 - (j % 2) * 3, NET[(j + 2) % 5]); }
  } else if (k === 'pak') { // sandbag half ring, two rocket tubes on a mount with a shield
    for (let i = 0; i < 12; i++) { const an = (i * Math.PI) / 6; if (i > 3 && i < 9) continue; box(Math.cos(an) * r, Math.sin(an) * r, 5, 7, 0, 6, i % 2 ? '#a39373' : '#958668', an); }
    box(0, 0, 4, 4, 0, 7, G); box(2, 0, 3, r * 1.7, 5, 7, D);
    for (const s of [-1, 1]) { box(4, s * 4, 22, 3.4, 9, 3.4, T); box(16, s * 4, 5, 4.6, 8.4, 4.6, '#39401f'); box(-8, s * 4, 2, 4, 8.6, 4, M); }
    box(-9, 8, 5, 4, 0, 5, D); box(-9, -8, 5, 4, 0, 5, D);
  } else if (k === 'mini') {
    Object.assign(dyn, buildAmx({ g, mat: (col) => mat(col, ghost), S, sh }));
  } else if (k === 'kol') {
    Object.assign(dyn, buildTank({ g, mat: (col) => mat(col, ghost), S, sh }));
  } else if (k === 'mor') {
    box(0, 0, 2 * r + 22, 2 * r + 22, 0, 2, '#7d776a'); box(0, 0, 2 * r + 4, 2 * r + 4, 2, 3, '#8d8a7c');
    for (let i = 0; i < 14; i++) { const an = (i * Math.PI) / 7; box(Math.cos(an) * (r + 8), Math.sin(an) * (r + 8), 5, 7.5, 2, 5.5, i % 2 ? '#a39373' : '#958668', an); }
    box(-r - 4, r * 0.6, 6, 6, 2, 5, '#4d5b40'); box(-r - 4, r * 0.6 + 7, 6, 6, 2, 5, '#4d5b40');
    const tg = new THREE.Group(); // the turret turns with u.ta, one field unit behind the centre
    tg.position.set(-S, 0, 0);
    g.add(tg);
    const kt = kit(tg, ghost, false, C);
    const Lb = r + 16, b0 = r * 0.5 + 1, ec = Math.cos(ART_EL), es = Math.sin(ART_EL);
    kt.box(0, 0, r * 1.3, r * 1.2, 6, 5, T); kt.box(b0 - 1, 0, 6, 7, 9, 3, G);
    const bg = new THREE.Group(); // barrel and muzzle brake slide back on recoil
    tg.add(bg);
    const kb = kit(bg, ghost, false, C);
    for (let i = 0; i < 8; i++) { const o = ((i + 0.5) * Lb) / 8; kb.box(b0 + o * ec, 0, (Lb / 8) * ec + 3.5, 4, 8 + o * es - (Lb / 16) * es, (Lb / 8) * es + 1, M); }
    kb.box(b0 + Lb * ec, 0, 5, 6, 8 + Lb * es - 2, 4, '#0a0a0a');
    Object.assign(dyn, { tg, bg, ec, es });
  } else if (k === 'dro') {
    Object.assign(dyn, buildApache({ g, mat: (col) => mat(col, ghost), S, sh }));
  } else { // flak
    box(0, -(r - 3), 2 * r + 6, 5, 0, 4, TK); box(0, r - 3, 2 * r + 6, 5, 0, 4, TK); box(0, 0, 2 * r + 4, 2 * r - 8, 2, 4, D);
    box(-r * 0.2, 0, r * 0.9, r * 1.1, 6, 4, T); box(r * 0.5 + (r + 10) / 2, -3, r + 10, 2, 8, 2, M); box(r * 0.5 + (r + 10) / 2, 3, r + 10, 2, 8, 2, M);
    box(-r * 0.7, 0, 3, 3, 10, 3, G);
    dyn.radar = box(-r * 0.7, 0, 2, r * 0.9, 13, 2, '#8a8f90');
  }
  return { group: g, dyn };
}

// A worker with a yellow helmet, the rock in front of them and a pickaxe that swings (arm.rotation.z).
export function buildWorker() {
  const g = new THREE.Group(), arm = new THREE.Group();
  const k = kit(g, false, false);
  k.box(-2, 0, 4, 7, 0, 5, '#2a2822'); k.box(-1, 0, 5, 8, 5, 7, '#d97b28'); k.box(-0.5, 0, 4.5, 4.5, 12, 3, '#c99a76'); k.box(-0.5, 0, 6, 6, 15, 2, '#f2c521');
  k.box(12, 0, 8, 10, 0, 5, '#8b8780', 0.4); k.box(15, 4, 5, 5, 0, 3, '#76726c', 0.9); k.box(10, -5, 4, 4, 0, 3, '#9a958d', 0.2);
  arm.position.set(0, 10 * S, 0);
  g.add(arm);
  const a = kit(arm, false, false);
  a.box(5, 0, 10, 1.4, -0.7, 1.4, '#6b4a2a'); a.box(10, 0, 2, 2, -5, 9, '#4b4f55');
  g.userData.arm = arm;
  return g;
}

// Per-frame pose of a unit model: u = game unit, t = performance.now().
export function poseUnit(m, u, t) {
  const d = m.dyn;
  if (d.tg) {
    d.tg.rotation.y = u.ang - (u.ta !== undefined ? u.ta : u.ang);
    const rc = (u.rc || 0) * 3;
    d.bg.position.set(-rc * d.ec * S, -rc * d.es * S, 0);
  }
  const mv = m.mv || 0, dist = m.dist || 0, gp = m.group, sc = gp.scale.x, mk = Math.min(1, mv / 8);
  if (d.legs) poseSoldier(d, mv, dist, u.rc || 0, t, m.s1 || 0, m.s2 || 0, !!u.tg || (u.rc || 0) > 0.05); // walking soldier, aiming while he has a target
  if (d.wheels) for (const w of d.wheels) w.rotation.z = -dist / 5; // wheels roll with the ground
  // Vehicles move calmly and physically: the body dips when it brakes and rises when it speeds up (acc), leans out of a turn (yr), and
  // rolls over the ground very slightly. Rotations are SET every frame (never added up).
  const yr = m.yr || 0, acc = m.acc || 0, clamp = (v, lim) => Math.max(-lim, Math.min(lim, v));
  if (u.t === 'kol' || u.t === 'mini' || u.t === 'flak') {
    gp.rotation.z = clamp(acc * 0.0005, 0.045) + mk * 0.006 * Math.sin(dist * 0.06); // nose up when speeding up, down when braking; a slow swell over the ground
    gp.rotation.x = clamp(yr * 0.04, 0.04); // leans out of a turn
  }
  if (u.t === 'dro') { // helicopter: nose down in fast flight, banks into a turn, hovers with a slow, small bob
    gp.rotation.z = -Math.min(0.2, mv / 110 * 0.2) + clamp(acc * 0.0006, 0.06);
    gp.rotation.x = clamp(yr * 0.22, 0.3);
    gp.position.y += Math.sin(t / 1100) * 0.35 * S * sc;
  }
  if (d.rg) d.rg.rotation.y = -t / 35;
  if (d.tr) d.tr.rotation.z = t / 25;
  if (d.radar) d.radar.rotation.y = -t / 400;
}

// ---------- bases ----------
// Room behind each field edge, and the building modules docked to the base there (field units):
// x = distance of the centre behind the edge, y = offset from the middle, w x d = footprint, h = height.
export const BASE_DEPTH = 900; // the yard behind the barracks
export const MODULES = {
  barracks: { x: 200, y: 0, w: 260, d: H - 80, h: 320 }, // spans the whole width of the field
};
/** Field position of a team's module (team 1 is rotated by 180 degrees). */
export const moduleAt = (name, team) => {
  const m = MODULES[name];
  return { ...m, fx: team ? W + m.x : -m.x, fy: H / 2 + (team ? -m.y : m.y) };
};
// ---------- the barracks ----------
// After the blocks of Prora: a long bare six-storey slab with taller cross wings, a headquarters with a tower and a
// portico in the middle, watch towers at the ends, and between the wings garages, concrete fins and balconies.
// Kit units; +x faces the field, the platform reaches to w/2 (the yard in front of the wings ends near w/2 + 55).
function buildBarracks(k, w, d, A) {
  const PLASTER = '#e6d6b8', SHADE = '#c6b699', DARK = '#8a8070', ROOF = '#4f5054', GLASS = '#29313a', FRAME = '#e2dccd',
    LIT = '#ffe39a', ASPHALT = '#5b636a', LINE = '#e8e4d8', GREEN = '#5f8a55', TRUNK = '#5a4a3c', OLIVE = '#6c7356', CANVAS = '#8a8a6a', RED = '#d9483b', SANDBAG = '#b7a67e', STEEL = '#8f9ba5', BLACK = '#232a30';
  // the front of one side lies turned away from the sun: the concrete carries a little light of its own
  for (const c of [PLASTER, SHADE]) mat(c).emissive.set(c).multiplyScalar(0.16);
  const FL = 40, TOP = 4 + 6 * FL, slabW = w * 0.5, back = -w / 2 + slabW / 2, face = back + slabW / 2, front = w / 2;
  const hash = (a, b, c) => Math.abs((a * 73856093) ^ (b * 19349663) ^ (c * 83492791)) % 97;
  // one window: pale frame, dark or lit glass; side 0 faces the field, +-1 faces sideways
  const win = (x, y, z, side = 0, seed = 1) => {
    const h = hash(Math.round(x), Math.round(y), Math.round(z) + seed), glass = h < 7 ? LIT : GLASS;
    if (side) { k.box(x, y, 12, 1.2, z - 2, 22, FRAME); k.box(x, y + side * 0.5, 8, 0.8, z, 18, glass); }
    else { k.box(x, y, 1.2, 12, z - 2, 22, FRAME); k.box(x + 0.5, y, 0.8, 8, z, 18, glass); if (h > 80) k.box(x + 1.2, y, 0.6, 13, z + 13, 6, SHADE); } // some blinds half down
  };
  const roof = (x, y, L, W2, z) => { k.box(x, y, L + 6, W2 + 6, z, 5, ROOF); k.box(x, y, L - 8, W2 - 8, z + 5, 3, SHADE); };
  const vents = (x, y, z, n) => { for (let i = 0; i < n; i++) { k.box(x, y + i * 16 - n * 8, 10, 9, z, 9, DARK); k.box(x, y + i * 16 - n * 8, 12, 11, z + 9, 2, ROOF); } };
  const mast = (x, y, z, h) => { k.box(x, y, 2, 2, z, h, STEEL); k.box(x, y, 2, 16, z + h * 0.7, 2, STEEL); k.box(x, y, 2, 10, z + h * 0.85, 2, STEEL); k.box(x, y, 4, 4, z + h, 4, RED); };
  const tree = (x, y, sc = 1) => { k.cyl(x, y, 2.5 * sc, 4, 10 * sc, TRUNK); for (let i = 0; i < 4; i++) k.cyl(x, y, (13 - i * 3) * sc, 4 + (8 + i * 9) * sc, 10 * sc, GREEN); };
  const lamp = (x, y) => { k.box(x, y, 2.4, 2.4, 4, 62, STEEL); k.box(x - 7, y, 16, 2.4, 66, 2.4, STEEL); k.box(x - 15, y, 8, 5, 63, 3, LIT); };
  const flag = (x, y, z, h) => { k.box(x, y, 3, 3, z, h, STEEL); k.box(x, y + 17, 2, 30, z + h - 20, 18, A); };
  const truck = (x, y) => { // a parked lorry, nose to the field
    for (const dx of [-20, 4, 22]) for (const s of [-1, 1]) k.box(x + dx, y + s * 13, 11, 5, 4, 11, BLACK);
    k.box(x - 7, y, 40, 25, 13, 8, OLIVE); k.box(x - 9, y, 36, 27, 21, 22, CANVAS); k.box(x + 22, y, 18, 25, 13, 24, OLIVE); k.box(x + 31.5, y, 1.5, 21, 25, 9, GLASS);
  };

  // the yard in front reaches almost to the field edge: road, lamps and trees stand on it
  k.box(front + 33, 0, 50, d + 16, 0, 4, SHADE);
  k.box(front + 58.5, 0, 1.5, d + 18, 0, 4.4, A);
  // ---- the long slab: windows, pilaster strips, cornice, roof clutter
  k.box(back, 0, slabW, d, 4, TOP - 4, PLASTER);
  k.box(back, 0, slabW + 3, d + 3, 4, 14, DARK); // plinth
  k.box(face + 1, 0, 2, d, 4 + FL * 2, 4, SHADE); k.box(face + 2, 0, 4, d, TOP - 8, 8, SHADE); // string course and cornice
  roof(back, 0, slabW, d, TOP);
  const wings = 9, step = d / wings, wingW = 62, HQ = 215;
  for (let j = 0; j <= wings; j++) { // the sections between the wings
    const y0 = j ? -d / 2 + step * (j - 0.5) + wingW / 2 : -d / 2, y1 = j < wings ? -d / 2 + step * (j + 0.5) - wingW / 2 : d / 2;
    const len = y1 - y0, mid = (y0 + y1) / 2, n = Math.floor(len / 21);
    if (j === 4 || j === 5 || n < 1) continue; // the headquarters covers these
    const kind = j === 2 || j === 7 ? 'garage' : j === 1 || j === 8 ? 'fins' : j === 3 || j === 6 ? 'balconies' : 'plain';
    for (let c = 0; c < n; c++) for (let fl = 1; fl < 6; fl++) win(face, y0 + (len / n) * (c + 0.5), 4 + fl * FL + 13, 0, j);
    if (kind === 'fins') for (let c = 0; c <= n; c += 2) k.box(face + 8, y0 + (len / n) * c, 15, 3.5, 4 + FL * 1.3, TOP - FL * 1.3 - 4, PLASTER);
    if (kind === 'balconies') for (let fl = 2; fl < 6; fl++) { k.box(face + 9, mid, 18, len - 26, 4 + fl * FL + 2, 5, SHADE); k.box(face + 17, mid, 2.5, len - 26, 4 + fl * FL + 7, 8, DARK); }
    vents(back - 20, mid - 40, TOP + 8, 4);
    if (j % 2) mast(back - 30, mid + 60, TOP + 8, 58); else { k.box(back, mid + 50, 40, 46, TOP + 8, 22, PLASTER); roof(back, mid + 50, 40, 46, TOP + 30); }
    if (kind === 'garage') { // vehicle hall with roll-up gates and lorries in front
      k.box(face + 27, mid, 54, len - 6, 4, 62, SHADE); roof(face + 27, mid, 54, len - 6, 66);
      for (let g = -2; g <= 2; g++) { const gy = mid + g * 48; k.box(face + 54.5, gy, 1.5, 38, 4, 46, DARK); for (let r = 0; r < 5; r++) k.box(face + 55.5, gy, 0.8, 36, 9 + r * 8, 1.4, STEEL); k.box(face + 55.5, gy, 1, 40, 52, 4, A); }
      truck(front + 6, mid - 72); truck(front + 6, mid - 24); truck(front + 6, mid + 72);
    } else { // ground floor in front, flat roof, doors with canopies
      k.box(face + 16, mid, 32, len - 4, 4, FL * 1.1, SHADE); k.box(face + 16, mid, 36, len - 2, 4 + FL * 1.1, 4, ROOF);
      for (let c = 0; c < n * 2; c++) win(face + 32, y0 + (len / (n * 2)) * (c + 0.5), 15, 0, j + 11);
      k.box(face + 33.5, mid, 2, 20, 4, 30, BLACK); k.box(face + 40, mid, 16, 34, 36, 3, ROOF);
      for (const s of [-1, 1]) { tree(front - 16, mid + s * 62, 1.15); tree(front - 40, mid + s * 92, 0.85); }
      k.box(front - 14, mid, 40, 22, 4, 0.8, DARK); // path to the door
    }
  }

  // ---- cross wings, and watch towers at the two ends
  for (let i = 0; i < wings; i++) {
    if (i === 4) continue;
    const y = -d / 2 + step * (i + 0.5), end = i === 0 || i === wings - 1;
    const wl = w - slabW, wx = face + wl / 2, high = end ? TOP + 66 : TOP + 26, tip = wx + wl / 2;
    k.box(wx, y, wl, wingW, 4, high - 4, PLASTER);
    k.box(wx, y, wl + 3, wingW + 3, 4, 14, DARK);
    roof(wx, y, wl, wingW, high);
    for (let fl = 0; fl < 6; fl++) {
      const z = 4 + fl * FL + 13;
      if (fl) for (const c of [-20, 20]) win(tip, y + c, z, 0, i);
      for (const side of [-1, 1]) for (let n = 0; n < Math.floor(wl / 22); n++) win(wx - wl / 2 + 14 + n * 22, y + side * (wingW / 2), z, side, i);
    }
    k.box(tip, y, 1.4, 14, 40, high - 60, GLASS); // the tall stair window
    for (let z = 58; z < high - 24; z += 20) k.box(tip + 0.4, y, 1, 14, z, 2.5, FRAME);
    k.box(tip + 1, y, 2, 22, 4, 32, BLACK); k.box(tip + 10, y, 20, 36, 38, 4, ROOF); // door and canopy
    k.box(tip + 14, y, 14, 34, 4, 3, SHADE); k.box(tip + 25, y, 10, 26, 4, 1.5, SHADE); // steps
    for (const s of [-1, 1]) k.box(tip + 1.5, y + s * (wingW / 2 - 4), 2.5, 2.5, 4, high - 6, DARK); // drain pipes
    if (end) { // watch tower: deck with parapet, searchlight, flag
      k.box(wx, y, wl + 16, wingW + 16, high + 8, 6, SHADE);
      for (const s of [-1, 1]) { k.box(wx, y + s * (wingW / 2 + 6), wl + 14, 3, high + 14, 12, DARK); k.box(wx + s * (wl / 2 + 6), y, 3, wingW + 14, high + 14, 12, DARK); }
      k.box(wx - 8, y, 34, 34, high + 14, 30, PLASTER); k.box(wx + 9.5, y, 1.5, 28, high + 24, 14, GLASS); roof(wx - 8, y, 34, 34, high + 44);
      k.cyl(wx + 30, y + 18, 3, high + 14, 14, STEEL); k.box(wx + 34, y + 18, 14, 14, high + 26, 12, BLACK); k.box(wx + 41.5, y + 18, 1.5, 10, high + 28, 8, LIT);
      flag(wx - 8, y, high + 52, 70);
    } else if (i % 2) { // water tank on legs
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) k.box(wx + sx * 14, y + sy * 14, 3, 3, high + 8, 18, DARK);
      k.cyl(wx, y, 21, high + 26, 30, STEEL); k.cyl(wx, y, 23, high + 56, 4, ROOF);
    } else {
      vents(wx + 10, y, high + 8, 3); mast(wx - 26, y + 14, high + 8, 46);
    }
  }

  // ---- headquarters in the middle
  const hx = -w / 2 + 82, hf = hx + 82, HT = 4 + 8 * FL; // block, its front face, its eaves
  k.box(hx, 0, 164, HQ * 2, 4, HT - 4, PLASTER);
  k.box(hx, 0, 168, HQ * 2 + 4, 4, 16, DARK);
  roof(hx, 0, 164, HQ * 2, HT);
  k.box(hf + 3, 0, 6, HQ * 2 + 6, HT - 12, 12, SHADE); // heavy cornice
  for (let c = 90; c <= HQ - 16; c += 22) for (const s of [-1, 1]) for (let fl = 3; fl < 8; fl++) win(hf, s * c, 4 + fl * FL + 8, 0, 40);
  for (let c = 79; c <= HQ; c += 44) for (const s of [-1, 1]) k.box(hf + 5, s * c, 10, 5, 118, HT - 130, SHADE); // concrete ribs
  for (const s of [-1, 1]) for (let fl = 2; fl < 8; fl++) for (let n = 0; n < 6; n++) win(hx - 60 + n * 24, s * HQ, 4 + fl * FL + 8, s, 41);
  // tower: stepped, windowless concrete, a stair slit, fins, the clock and a turning radar
  const tx = hf - 62, TT = HT + 138, tf = tx + 74;
  k.box(tx, 0, 148, 124, 4, TT - 4, SHADE);
  k.box(tx, 0, 160, 136, TT - 76, 76, PLASTER); // the overhanging head
  roof(tx, 0, 160, 136, TT);
  for (const s of [-1, 1]) { k.box(tf + 6, s * 42, 14, 12, 118, TT - 192, PLASTER); k.box(tf + 1, s * 22, 2, 8, 130, TT - 215, GLASS); }
  k.box(tf + 1, 0, 2, 16, 130, TT - 215, GLASS);
  for (let z = 146; z < TT - 90; z += 22) k.box(tf + 2, 0, 2, 54, z, 3, DARK);
  const disc = (r, x, z, col) => { const m = k.cyl(x, 0, r, z - 2, 4, col); m.rotation.z = Math.PI / 2; m.position.y = z * S; };
  disc(30, tx + 80, TT - 38, A); disc(25, tx + 81.5, TT - 38, FRAME);
  k.box(tx + 84.5, 0, 1, 3, TT - 38, 19, BLACK); k.box(tx + 84.5, 7, 1, 15, TT - 39.5, 3, BLACK); // hands
  for (let c = -48; c <= 48; c += 24) k.box(tx + 80.5, c, 1.5, 12, TT - 72, 6, GLASS);
  k.box(tx - 30, 0, 54, 54, TT + 8, 26, DARK); roof(tx - 30, 0, 54, 54, TT + 34);
  k.cyl(tx + 34, 0, 4, TT + 8, 30, STEEL);
  const dish = k.box(tx + 34, 0, 9, 78, TT + 38, 16, STEEL); dish.userData.dyn = true; dish.userData.rate = 0.0011;
  mast(tx - 30, 0, TT + 42, 108);
  for (const s of [-1, 1]) mast(tx - 50, s * 44, TT + 8, 40);
  // team banners beside the tower
  for (const s of [-1, 1]) { k.box(hf + 11.5, s * 101, 2, 30, 138, HT - 170, A); k.box(hf + 12.5, s * 101, 1, 12, 170, 36, FRAME); k.box(hf + 11, s * 101, 3, 36, HT - 34, 5, STEEL); }
  // portico: square concrete columns, a heavy slab, the gate behind, broad steps
  const px = front + 8;
  k.box(hf + 1, 0, 2, 92, 4, 80, BLACK);
  for (const c of [-30, -10, 10, 30]) k.box(hf + 2.5, c, 1, 2, 4, 78, STEEL);
  k.box(hf + 2, 0, 3, 108, 84, 8, FRAME);
  for (let c = 66; c < HQ - 20; c += 22) for (const s of [-1, 1]) win(hf, s * c, 30, 0, 42);
  for (let c = -189; c <= 189; c += 54) k.box(px, c, 13, 13, 4, 88, PLASTER);
  k.box((hf + px + 12) / 2, 0, px + 12 - hf, HQ * 2 - 12, 92, 20, PLASTER);
  k.box(px + 12.5, 0, 1.5, HQ * 2 - 12, 98, 6, A);
  for (let i = 0; i < 3; i++) k.box(px + 14 + i * 9, 0, 9, 250 - i * 16, 4, 6 - i * 2, SHADE);
  for (const s of [-1, 1]) {
    flag(px + 26, s * 150, 4, 150);
    k.box(px + 24, s * 72, 24, 24, 4, 30, PLASTER); k.box(px + 24, s * 72, 28, 28, 34, 4, ROOF); k.box(px + 36.5, s * 72, 1.5, 16, 18, 12, GLASS); // guard booth
    for (let n = 0; n < 6; n++) k.box(px + 38, s * (22 + n * 7), 7, 6.5, 30, 4, n % 2 ? FRAME : RED); // barrier
    for (let n = 0; n < 5; n++) { k.box(px + 36, s * (92 + n * 12), 9, 11, 4, 6, SANDBAG); if (n < 4) k.box(px + 36, s * (98 + n * 12), 9, 11, 10, 6, SANDBAG); }
    for (let n = 0; n < 3; n++) k.box(front - 30, s * (240 + n * 17), 14, 14, 4, 13, OLIVE); // crates
  }

  // ---- the road along the front with its lamps
  const road = front + 44;
  k.box(road, 0, 24, d, 4, 1, ASPHALT);
  for (let y = -d / 2 + 20; y < d / 2 - 10; y += 40) k.box(road, y, 2.5, 18, 5, 0.4, LINE);
  for (let y = -d / 2 + 70; y < d / 2; y += 190) if (Math.abs(y) > 90) lamp(road - 15, y);
}

// Both bases, the ground fence and posts. Static parts are merged per material.
// factories: level of each team's weapons factory, 0 = none; ecos: who has an economy building
export function buildBases(ME, oil = [0, 0], chip = [false, false], lab = [false, false], sat = [false, false]) {
  const root = new THREE.Group();
  const SAND = '#dfe6ec', SD = '#b9c4cd', CON = '#cfd8df', DK = '#4a5864', SL = '#93a1ad', WN = '#22313d', ACC = [current.own, current.enemy], CC = ['#c7d1d9', '#b4c0ca', '#d6dee4', '#a9b6c1', '#bec9d2'];
  for (const tm of [0, 1]) {
    const ang = tm ? Math.PI : 0, ca = Math.cos(ang), sa = Math.sin(ang), ax = tm ? W : 0, ay = H / 2, A = ACC[tm === ME ? 0 : 1];
    const add = (lx, ly, fn) => {
      const g = new THREE.Group();
      g.position.copy(f2w(ax + (lx * ca - ly * sa) * Q, ay + (lx * sa + ly * ca) * Q));
      g.rotation.y = -ang;
      root.add(g);
      fn(kit(g, false), g);
    };
    for (let j = -Math.floor((H / 2 - 168) / 52); j <= Math.floor((H / 2 - 168) / 52); j++) { if (!j) continue; add(16, j * 52, (k) => { k.box(0, 0, 14, 40, 0, 7, SAND); k.box(0, 0, 12, 38, 7, 2, SD); }); }
    // A module: a platform with a corridor to the base line; the building stands on it. Sizes in kit units.
    const dock = (name, build) => {
      const m = MODULES[name], w = m.w / Q, d = m.d / Q, h = m.h / Q;
      add(-m.x / Q, m.y / Q, (k) => {
        k.box(0, 0, w + 16, d + 16, 0, 4, SD);
        k.box(0, 0, w + 18, d + 18, 0, 1.5, A);
        const gap = m.x / Q - w / 2 - 8; // corridor from the platform to the field edge
        k.box(w / 2 + 8 + gap / 2, 0, gap, 34, 0, 3, CON);
        k.box(w / 2 + 8 + gap / 2, 0, gap, 4, 3, 1, A);
        build(k, w, d, h);
      });
    };
    // the only building every base starts with: the barracks, as wide as the field
    dock('barracks', (k, w, d) => buildBarracks(k, w, d, A));
    // the yard: four building sites, empty pads until bought
    const site = (key, build) => {
      const { back, side } = YARD[key];
      add(-back / Q, side / Q, (k) => {
        k.box(0, 0, 250, 250, 0, 3, SD);
        k.box(0, 0, 254, 254, 0, 1.2, A);
        k.box(0, 0, 232, 232, 3, 0.6, build ? CON : '#8b9aa6');
        k.box((back - MODULES.barracks.x - MODULES.barracks.w / 2) / Q / 2 + 62, 0, (back - MODULES.barracks.x - MODULES.barracks.w / 2) / Q - 125, 30, 0, 2, CON); // road to the barracks
        build?.(k);
      });
    };
    const lv = oil[tm];
    site('oil', lv ? (k) => {
      // derrick: taller with every level
      const top = 90 + lv * 28;
      for (let i = 0; i < 6; i++) { const s = 70 - i * 9, z = 4 + (top / 6) * i; for (const [sx, sy] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) k.box((sx * s) / 2, (sy * s) / 2, 6, 6, z, top / 6, DK); k.box(0, 0, s + 6, 4, z, 3, SL); k.box(0, 0, 4, s + 6, z, 3, SL); }
      k.box(0, 0, 22, 22, 4 + top, 10, A);
      k.box(55, -40, 10, 10, 4, 34, SL); k.box(55, -40, 70, 8, 38, 8, A); k.box(92, -40, 14, 14, 22, 26, DK); // pump jack
      if (lv >= 2) { k.cyl(-70, 58, 34, 4, 55, CON); k.cyl(-70, 58, 36, 40, 6, A); k.box(-35, 30, 70, 6, 10, 6, SL); } // storage tank
      if (lv >= 3) { k.cyl(10, 72, 34, 4, 72, CON); k.cyl(10, 72, 36, 56, 6, A); k.box(55, 40, 10, 10, 4, 34, SL); k.box(55, 40, 70, 8, 38, 8, A); k.box(92, 40, 14, 14, 22, 26, DK); } // second tank and pump
      if (lv >= 4) { k.cyl(-78, -66, 9, 4, 170, DK); k.cyl(-78, -66, 14, 174, 22, '#ff9b3d'); k.cyl(-78, -66, 7, 196, 18, '#ffd75a'); k.box(-30, -75, 60, 44, 4, 34, '#d3dce3'); k.box(-30, -75, 62, 46, 38, 5, A); } // flare and refinery block
    } : null);
    site('chip', chip[tm] ? (k) => {
      k.box(0, 0, 190, 190, 4, 46, '#e8eef2');
      k.box(0, 0, 194, 194, 50, 5, A);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { k.box(i * 56, j * 56, 38, 38, 55, 8, WN); k.box(i * 56, j * 56, 18, 18, 63, 4, A); }
      k.box(96, 0, 2, 40, 4, 30, DK);
      for (const s of [-1, 1]) k.cyl(-80, s * 80, 6, 55, 40, SL);
    } : null);
    site('lab', lab[tm] ? (k) => { // research center: a main hall, a tower and a dome of stacked discs
      k.box(20, 0, 110, 190, 4, 40, SAND); k.box(20, 0, 114, 194, 44, 5, A);
      for (const s of [-2, -1, 0, 1, 2]) k.box(76, s * 34, 1.5, 18, 14, 18, WN);
      k.box(-65, -55, 50, 50, 4, 110, '#d3dce3'); k.box(-65, -55, 54, 54, 114, 6, A); k.cyl(-65, -55, 3, 120, 40, SL);
      for (let i = 0; i < 4; i++) k.cyl(-60, 55, 46 - i * 10, 4 + i * 16, 16, i % 2 ? '#d6dee4' : '#e8eef2');
    } : null);
    site('sat', sat[tm] ? (k) => { // satellite station: a large dish on a mast and a control hut
      k.box(55, 60, 60, 70, 4, 34, SAND); k.box(55, 60, 64, 74, 38, 5, A);
      k.cyl(-20, -10, 26, 4, 30, CON); k.cyl(-20, -10, 10, 34, 46, SL);
      for (let i = 0; i < 4; i++) k.cyl(-20, -10, 30 + i * 18, 80 + i * 7, 7, i === 3 ? A : '#e8eef2'); // dish widening upwards
      k.cyl(-20, -10, 3, 108, 42, DK); k.cyl(-20, -10, 9, 150, 8, A);
      k.cyl(-80, 75, 3, 4, 80, SL); k.cyl(-80, 75, 20, 84, 4, CON);
    } : null);
    // ground fence: posts and two wires (groundBase)
    const HL = H / 2 / Q, back = (BASE_DEPTH - 30) / Q;
    for (let ly = -HL + 2; ly <= HL - 2; ly += 26) add(-back, ly, (k) => { k.box(0, 0, 2, 2, 0, 11, '#7c8a96'); });
    const w = (lx, ly) => [ax + (lx * ca - ly * sa) * Q, ay + (lx * sa + ly * ca) * Q];
    const pts = [];
    for (const z of [6 * Q, 10 * Q]) { const a = w(-back, -HL), b = w(-back, HL); pts.push(f2w(a[0], a[1], z), f2w(b[0], b[1], z)); }
    root.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#5f7a8c', transparent: true, opacity: 0.7 })));
  }
  const out = bake(root), spins = [];
  out.traverse((o) => { if (o.userData.rate) spins.push(o); });
  return { root: out, spins };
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
