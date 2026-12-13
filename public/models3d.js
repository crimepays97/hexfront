// Hexfront 3D models. Every number comes from the former canvas drawing code in game.js
// (drawUnit, mkbase, groundBase), so sizes stay exactly as they were. Units are in field
// units; local x points forward, local y sideways, z is the height (as in bx()).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { UNITS, H, Q, ART_EL } from './sim.js';
import { RT, YARD } from './rt.js';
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
    m = holoize(new THREE.MeshLambertMaterial({ color: col }));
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
    box(-3, 0, 3, 7, 1, 5, G); box(0, 0, 5, 9, 0, 7, D); if (armed && weapon.startsWith('snp')) { box(0, 0, 4.4, 4.4, 7, 2.6, '#4a4f30'); box(0.2, 0, 5, 5, 9.4, 1.4, '#3c4128'); box(3.4, 0, 2.6, 3.6, 9.4, 0.8, '#3c4128'); } // camouflage cap with a peak instead of a helmet
    else if (armed && weapon.startsWith('uzi')) { box(0, 0, 4.4, 4.4, 7, 3, '#b98a66'); box(0.3, 0, 4.9, 4.9, 7.2, 1.5, '#d32f2f'); box(2.8, 0, 1.4, 3, 5.8, 1.6, '#d32f2f'); box(-0.2, 0, 4.6, 4.6, 10, 0.8, '#1b1b1b'); } // bare head, red bandana over the face, dark hair
    else box(0, 0, 4.5, 4.5, 7, 3, '#4a4f30');
    if (armed && weapon.startsWith('snp')) { box(11, 2.5, 21, 1.1, 5.4, 1.1, M); box(22.5, 2.5, 3, 1.7, 5.1, 1.7, M); box(6.5, 2.5, 7, 1.8, 7, 1.8, '#0f1417'); box(2, 2.5, 6, 2, 3.8, 2.6, '#4a3a26'); } // long barrel, scope, stock
    if (armed && weapon.startsWith('flame')) { box(-6, -2.4, 4, 4, 8, 10, '#8a3a22'); box(-6, 2.4, 4, 4, 8, 10, '#8a3a22'); box(11, 3.2, 10, 2, 8.6, 2, '#2b2f33'); box(17, 3.2, 3, 3, 8.2, 3, '#ff9b3d'); } // two fuel tanks and the nozzle
    if (armed && weapon.startsWith('pzf')) { box(3, 3.2, 22, 2.2, 10, 2.2, '#4a5238'); box(14, 3.2, 2, 3, 9.6, 3, '#c9c2ac'); box(-1, 4.6, 4, 2, 8, 3, M); } // Stinger: long thin tube with a seeker head and grip stock
    else if (armed && weapon.startsWith('uzi')) { box(7, 2.8, 6, 2.2, 6, 2.4, M); box(11, 2.8, 2.4, 1.1, 6.5, 1.1, M); box(6, 2.8, 1.6, 1.6, 2.4, 3.8, M); } // stubby Uzi with the magazine in the grip
    else if (armed && weapon.startsWith('gl')) { box(7, 2.8, 9, 3.6, 4.6, 3.6, '#2b2f33'); box(12.5, 2.8, 2, 4.4, 4.2, 4.4, M); box(3, 2.8, 5, 4.6, 2.4, 3, '#3a3f2a'); } // short fat barrel with a drum
    else if (armed && weapon.startsWith('jav')) { box(2, 3.4, 16, 5, 8.6, 5, '#5a6240'); box(11, 3.4, 3, 6.4, 8, 6.4, '#39401f'); box(-7, 3.4, 3, 6.4, 8, 6.4, '#39401f'); box(3, 0.4, 5, 3, 9, 4, M); } // thick launch tube with sight box
    else if (armed && !weapon.startsWith('snp') && !weapon.startsWith('gl') && !weapon.startsWith('jav') && !weapon.startsWith('pzf') && !weapon.startsWith('uzi')) box(6, 2.5, 10, 1.6, 4, 1.6, M);
  } else if (k === 'mg') { // sandbag ring with a machine gun on a tripod
    for (let i = 0; i < 12; i++) { const an = (i * Math.PI) / 6; if (i !== 0) box(Math.cos(an) * r, Math.sin(an) * r, 5, 7, 0, 6, i % 2 ? '#a39373' : '#958668', an); }
    box(0, 0, 3, 3, 0, 8, G); box(3, 0, 8, 3.5, 8, 3, M); box(12, 0, 12, 1.5, 9, 1.5, M); box(1, 5, 4, 4, 7, 3, G);
    box(-6, -5, 4, 5, 0, 6, D); box(-6, 5, 4, 5, 0, 6, D);
  } else if (k === 'pak') { // sandbag half ring, two rocket tubes on a mount with a shield
    for (let i = 0; i < 12; i++) { const an = (i * Math.PI) / 6; if (i > 3 && i < 9) continue; box(Math.cos(an) * r, Math.sin(an) * r, 5, 7, 0, 6, i % 2 ? '#a39373' : '#958668', an); }
    box(0, 0, 4, 4, 0, 7, G); box(2, 0, 3, r * 1.7, 5, 7, D);
    for (const s of [-1, 1]) { box(4, s * 4, 22, 3.4, 9, 3.4, T); box(16, s * 4, 5, 4.6, 8.4, 4.6, '#39401f'); box(-8, s * 4, 2, 4, 8.6, 4, M); }
    box(-9, 8, 5, 4, 0, 5, D); box(-9, -8, 5, 4, 0, 5, D);
  } else if (k === 'mini') { // wheeled hull with a rotary gun
    for (const s of [-1, 1]) for (const a of [-1, 0, 1]) box(a * (r * 0.75), s * (r - 2), 7, 4, 0, 6, TK);
    box(0, 0, 2 * r + 4, 2 * r - 8, 3, 5, D); box(r * 0.55, 0, r * 0.7, r * 1.2, 8, 3, T);
    box(-r * 0.25, 0, r, r * 0.9, 8, 5, T);
    for (const [y, z] of [[-1.6, 10], [1.6, 10], [0, 12]]) box(r * 0.25 + (r + 6) / 2, y, r + 6, 1.1, z, 1.1, M);
    box(-r * 0.25, 0, 4, 6, 13, 3, G);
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
    const Z = 26;
    box(-(r + 12), 0, 16, 2.8, Z + 3, 2.6, D); box(-(r + 19), 0, 2, 1.6, Z + 3, 7, D); box(0, 0, 5, 2 * r + 10, Z + 1, 2, M);
    box(0, 0, 2 * r + 10, r * 1.2, Z, 7, T); box(r * 0.7, 0, r * 0.8, r * 0.9, Z + 1, 5, '#1c2a34'); box(0, 0, 2, 2, Z + 7, 3, M);
    const R = r + 15, rg = new THREE.Group();
    rg.position.y = (Z + 10) * S;
    g.add(rg);
    const kr = kit(rg, ghost, false, C);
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
  if (d.rg) d.rg.rotation.y = -t / 35;
  if (d.radar) d.radar.rotation.y = -t / 400;
}

// ---------- bases ----------
// Room behind each field edge, and the building modules docked to the base there (field units):
// x = distance of the centre behind the edge, y = offset from the middle, w x d = footprint, h = height.
export const BASE_DEPTH = 900; // the yard behind the barracks
export const MODULES = {
  barracks: { x: 170, y: 0, w: 200, d: H - 80, h: 105 }, // spans the whole width of the field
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
    for (let j = -13; j <= 13; j++) { if (!j) continue; add(16, j * 52, (k) => { k.box(0, 0, 14, 40, 0, 7, SAND); k.box(0, 0, 12, 38, 7, 2, SD); }); }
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
    dock('barracks', (k, w, d, h) => {
      k.box(0, 0, w, d, 4, h * 0.65, SAND);
      k.box(0, 0, w + 6, d + 6, 4 + h * 0.65, 6, A);
      k.box(0, 0, w * 0.55, d - 40, 10 + h * 0.65, h * 0.2, '#d3dce3'); // roof storey
      for (let i = -4; i <= 4; i++) { // gates and windows along the whole front
        const y = (i * d) / 9.5;
        k.box(w / 2, y, 1.5, 34, 4, h * 0.42, DK);
        k.box(w / 2, y + d / 19, 1.2, 26, h * 0.3, h * 0.2, WN);
      }
      for (const s of [-1, 1]) { k.box(-w * 0.3, s * d * 0.47, 3, 3, h * 0.85, 40, SL); k.box(-w * 0.3, s * d * 0.47 + 12, 2, 22, h * 0.85 + 28, 12, A); } // flags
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
