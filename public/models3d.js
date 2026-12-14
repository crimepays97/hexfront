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
  if (d.legs) poseSoldier(d, mv, dist, u.rc || 0, t, m.s1 || 0, m.s2 || 0); // walking soldier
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
    // the only building every base starts with: the barracks, as wide as the field, after the blocks of Prora:
    // a long bare six-storey slab and, at even steps, taller cross wings with blank end walls
    dock('barracks', (k, w, d) => {
      const PLASTER = '#a9a398', SHADE = '#8f897f', ROOF = '#55565a', GLASS = '#2b3238', FRAME = '#d9d6cd';
      const FL = 40, FLOORS = 6, TOP = 4 + FLOORS * FL; // storey height, eaves
      const slabW = w * 0.5, back = -w / 2 + slabW / 2; // the slab stands at the rear, the wings reach to the front
      // one window: a pale frame with dark glass, set into the wall facing +x (turn 0) or +-y
      const win = (x, y, z, side) => {
        if (side) { k.box(x, y, 12, 1.2, z - 2, 22, FRAME); k.box(x, y + side * 0.5, 8, 0.8, z, 18, GLASS); }
        else { k.box(x, y, 1.2, 12, z - 2, 22, FRAME); k.box(x + 0.5, y, 0.8, 8, z, 18, GLASS); }
      };
      const roof = (x, y, L, W2, z) => { k.box(x, y, L + 5, W2 + 5, z, 4, ROOF); k.box(x, y, L - 6, W2 - 6, z + 4, 3, SHADE); };
      k.box(back, 0, slabW, d, 4, TOP - 4, PLASTER);
      roof(back, 0, slabW, d, TOP);
      const wings = 9, step = d / wings, wingW = 62;
      for (let i = 0; i < wings; i++) {
        const y = -d / 2 + step * (i + 0.5), wl = w - slabW, wx = back + slabW / 2 + wl / 2, high = TOP + 26;
        k.box(wx, y, wl, wingW, 4, high - 4, PLASTER);
        roof(wx, y, wl, wingW, high);
        const face = wx + wl / 2;
        for (let fl = 0; fl < FLOORS; fl++) {
          const z = 4 + fl * FL + 13;
          for (const c of [-19, 19]) win(face, y + c, z, 0);                       // end wall: two window rows
          for (const side of [-1, 1]) for (let n = 0; n < Math.floor(wl / 22); n++) win(wx - wl / 2 + 14 + n * 22, y + side * (wingW / 2), z, side);
        }
        k.box(face, y, 1.4, 13, 14, high - 34, GLASS);                              // the tall stair window
        for (let z = 36; z < high - 26; z += 20) k.box(face + 0.4, y, 1, 13, z, 2.5, FRAME);
      }
      // the slab between the wings: a dense grid of windows and a low flat-roofed ground floor in front of it
      const face = back + slabW / 2;
      for (let i = 0; i <= wings; i++) {
        const y0 = i ? -d / 2 + step * (i - 0.5) + wingW / 2 : -d / 2, y1 = i < wings ? -d / 2 + step * (i + 0.5) - wingW / 2 : d / 2;
        const len = y1 - y0, n = Math.floor(len / 21);
        if (n < 1) continue;
        for (let c = 0; c < n; c++) for (let fl = 1; fl < FLOORS; fl++) win(face, y0 + (len / n) * (c + 0.5), 4 + fl * FL + 13, 0);
        const ax = face + 16, z = 4 + FL * 1.1;
        k.box(ax, (y0 + y1) / 2, 32, len - 4, 4, FL * 1.1, SHADE);
        k.box(ax, (y0 + y1) / 2, 35, len - 2, z, 3, ROOF);
        for (let c = 0; c < n * 2; c++) win(face + 32, y0 + (len / (n * 2)) * (c + 0.5), 14, 0);
      }
      for (const s2 of [-1, 1]) { // blank end walls of the slab, and the team colour on the flags
        k.box(back, s2 * (d / 2 + 3), slabW + 8, 8, 4, TOP + 14, SHADE);
        k.box(back, s2 * (d / 2 - 30), 3, 3, TOP + 7, 60, DK); k.box(back, s2 * (d / 2 - 30) + 14, 2, 26, TOP + 50, 15, A);
      }
    });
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
