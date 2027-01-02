// Hexfront 3D models. Every number comes from the former canvas drawing code in game.js
// (drawUnit, mkbase, groundBase), so sizes stay exactly as they were. Units are in field
// units; local x points forward, local y sideways, z is the height (as in bx()).
import { PERF } from './perf.js';
import { MAP } from './map-theme.js';
import { FLAGS } from './flag-skin.js';
import { flagRect } from './flag-design.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { unitSkin, skinned, skinless } from './unit-skin.js';
import { UNITS, Q, ART_EL } from './sim.js';
import { FH as H, FW as W, FEND, FBASE, FHOMES, homeEnd, homeY } from './field-view.js';
import { RT, YARD, YARD_SCALE, WORKS, WORKS_DUO } from './rt.js';
import { buildBabushka } from './model-babushka.js';
import { buildVolga } from './model-volga.js';
import { buildDaria, crashDaria } from './model-daria.js';
import { buildTigr } from './model-tigr.js';
import { buildHumr } from './model-humr.js';
import { buildVostok } from './model-vostok.js';
import { buildBtr } from './model-btr.js';
import { buildLobster } from './model-lobster.js';
import { WORKS_FACTIONS } from './research-tree.js';
import { ALT_FACTORY, ALT_AIRFIELD } from './base-works-alt.js';
import { buildFactory, buildAirfield, buildPad } from './base-military.js';
import { buildHq, HQ } from './base-hq.js';
import { drawRoads } from './base-roads.js';
import { parkUnits } from './base-units.js';
import { sceneryOf } from './base-scene.js';
import { lifeOf, gateLeaves } from './base-life.js';
import { DUO, laneSide, ESTATE_ROAD, ESTATE_WIDTH } from './estate.js';
import { PLACE } from './base-place.js';
import { AIRFIELD } from './sim.js';
import { terrainH } from './terrain.js';
import { buildAmx } from './model-mosquito.js';
import { buildTank } from './model-kampfpanzer.js';
import { buildZar } from './model-zar.js';
import { buildSherman } from './model-sherman.js';
import { buildApc } from './model-apc.js';
import { buildHalcon } from './model-halcon.js';
import { buildPkr } from './model-pkr.js';
import { buildPlz } from './model-plz.js';
import { RECOIL, poseRecoil, poseGun } from './tank-recoil.js';
import { buildFortNest } from './model-mgx.js';
import { buildShelter } from './model-shelter.js';
import { buildRecruit } from './model-recruit.js';
import { buildMastodon } from './model-mastodon.js';
import { buildTechnical, poseTechnical } from './model-technical.js';
import { buildNarco, poseNarco } from './model-narco.js';
import { buildSuv, poseSuv } from './model-suv.js';
import { buildBiker } from './model-biker.js';
import { TUG_FIGURES } from './model-tug-new.js'; // the new cards of "Tauziehen"
import { buildMedic } from './model-medic.js';
import { buildSpawnTruck, poseSpawnTruck } from './model-spawn.js';
import { buildRadar, poseRadar } from './model-radar.js';
import { buildApache } from './model-heli.js';
import { buildDiyHeli } from './model-diy-heli.js';
import { buildBomber } from './model-bomber.js';
import { buildArtillery, LV_SCALE } from './model-artillery.js';
import { parts, STEER } from './model-parts.js';
import { buildPak } from './model-pak.js';
import { FLAK } from './model-flak.js';
import { buildWire } from './model-wire.js';
import { buildWall } from './model-wall.js';
import { isWall } from './wall.js';
import { buildTunnel } from './model-tunnel.js';
import { buildCamp } from './model-camp.js';
import { buildMg } from './model-mg.js';
import { mgKrasny, pakKrasny, artKrasny } from './model-fort-krasny.js';
import { mgCartel, pakCartel, artCartel } from './model-fort-cartel.js';
import { mgFreedom, pakFreedom, artFreedom } from './model-fort-freedom.js';
import { buildChip } from './base-chip.js';
import { buildLab } from './base-lab.js';
import { buildOil } from './base-oil.js';
import { detailSat } from './base-sat.js';
import { buildSoldier, poseSoldier, poseGunner, CREW } from './model-soldier.js';
import { current, teamShades } from './colors.js';
import { skin } from './skin.js';
import { forKind } from './kind-mat.js';
import { fitVehicle, levelVehicle } from './model-level-veh.js';
import { desertBarracks } from './desert-barracks.js';
import { factionFront, gateAt, FRONT_FACTIONS } from './base-front.js';
import { CHECK_HALF, checkGate } from './base-front-more.js';

export const WS = 0.01; // three.js units per field unit
export const KIT = Q * WS, S = KIT; // model parts are scaled by Q, like bx() did
// development: ?old=mor,pak shows the former block model of these units (before/after pictures in the gallery)
const OLD = new Set(typeof location !== 'undefined' ? (new URLSearchParams(location.search).get('old') || '').split(',') : []);
const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 14);
// roof prism (ridge along the width axis) and pyramid: a box whose top face is pulled together, so it still merges with the other parts
const PRISM = new THREE.BoxGeometry(1, 1, 1), PYR = new THREE.BoxGeometry(1, 1, 1);
// a sandbag: a ball squared off towards a box (as in model-mgx.js), so bags lie flat on one another and still look filled
const BAGGEO = (() => {
  const geo = new THREE.SphereGeometry(0.5, 8, 5), p = geo.attributes.position, sq = (v, e) => Math.sign(v) * 0.5 * Math.pow(Math.min(1, Math.abs(v) * 2), e);
  for (let i = 0; i < p.count; i++) p.setXYZ(i, sq(p.getX(i), 0.5), sq(p.getY(i), 0.62), sq(p.getZ(i), 0.62));
  geo.computeVertexNormals();
  return geo;
})();
for (const [g, both] of [[PRISM, false], [PYR, true]]) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, 0); if (both) p.setZ(i, 0); }
  g.computeVertexNormals();
}

// field (x, y, height) -> three.js position; the field centre is the scene origin
export const f2w = (x, y, z = 0) => new THREE.Vector3((x - W / 2) * WS, (z + terrainH(x, y)) * WS, (y - H / 2) * WS); // the ground is not flat (terrain.js): z is the height above it

const mats = new Map();
let TINT = false; // while the bases are built in the desert skin, the cold grey-blue building colours turn into sand tones (team colours are saturated and stay)
const _tc = new THREE.Color(), _hsl = {};
function warm(col) {
  if (col === 'vc' || typeof col !== 'string') return col;
  _tc.set(col); _tc.getHSL(_hsl);
  if (_hsl.s > 0.32 || (_hsl.s > 0.08 && (_hsl.h < 0.4 || _hsl.h > 0.8))) return col; // only the cold grey-blues turn warm; olive, khaki and the saturated team colours stay
  _tc.setHSL(0.095, 0.3 + _hsl.s * 0.3, Math.min(0.92, _hsl.l * 0.97));
  return '#' + _tc.getHexString();
}
let METAL = null; // the lacquer of the Lobster: the same vertex colours, but it catches the light like metal
const metal = () => { if (!METAL) { METAL = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x8793a1, shininess: 36 }); METAL.userData.src = 'vc'; unitSkin(METAL, false); } return METAL; };
export function mat(col0, ghost) {
  const col = TINT ? warm(col0) : col0;
  const key = col + (ghost ? 'g' : '');
  let m = mats.get(key);
  if (!m) {
    m = new THREE.MeshLambertMaterial(col === 'vc' ? { vertexColors: true } : { color: col }); // 'vc': the colour comes from the vertices (merged parts)
    m.userData.src = col0; // the colour as the model names it, before the desert tint (hq-base.js reads the material from it)
    if (ghost) { m.transparent = true; m.opacity = 0.5; m.depthWrite = false; }
    unitSkin(m, false); // real surfaces, dust and grime (unit-skin.js)
    mats.set(key, m);
  }
  return m;
}

const BAG = new THREE.SphereGeometry(0.5, 12, 6); // a sandbag: a flattened ball, scaled per bag
export function kit(parent, ghost, dyn, force) {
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
    prism(lx, ly, L, Wd, z, h, col, da = 0) { const m = put(PRISM, lx, ly, z, L, Wd, h, col); m.position.y = (z + h / 2) * S; m.rotation.y = -da; return m; },
    bag(lx, ly, L, Wd, z, h, col, da = 0) { const m = put(BAGGEO, lx, ly, z, L, Wd, h, col); m.position.y = (z + h / 2) * S; m.rotation.y = -da; return m; },
    pyr(lx, ly, L, Wd, z, h, col, da = 0) { const m = put(PYR, lx, ly, z, L, Wd, h, col); m.position.y = (z + h / 2) * S; m.rotation.y = -da; return m; },
    cyl(lx, ly, r, z, h, col) {
      const m = put(CYL, lx, ly, z, r, r, h, col);
      m.scale.set(r * S, h * S, r * S);
      m.position.y = (z + h / 2) * S;
      return m;
    },
  };
}

// The buyable MG nest: the wall and the crates stay where they were built; tripod, gun and gunner turn together on the spot
// towards whatever is aimed at (poseUnit). The gun sits just above the top row of bags.
function buildMgNest({ g, ghost, sh }) {
  const M = '#17181a', ST = '#3a3d40', BR = '#d0a548', P = 0.6;
  const base = new THREE.Group(), tg = new THREE.Group(), gun = new THREE.Group();
  g.add(base, tg);
  tg.add(gun);
  const at = (parent) => {
    const k = kit(parent, ghost, false);
    const mesh = (geo, col) => { const m = new THREE.Mesh(geo, mat(col, ghost)); m.castShadow = m.receiveShadow = !ghost; parent.add(m); return m; };
    // a round bar from a to b, given as [x, y, height]
    const bar = (a, b, r, col) => {
      const d = new THREE.Vector3(b[0] - a[0], b[2] - a[2], b[1] - a[1]), m = mesh(CYL, col);
      m.scale.set(r * S, d.length() * S, r * S);
      m.position.set(((a[0] + b[0]) / 2) * S, ((a[2] + b[2]) / 2) * S, ((a[1] + b[1]) / 2) * S);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      return m;
    };
    return { box: k.box, cyl: k.cyl, mesh, bar };
  };
  const B = at(base), T = at(tg), G = at(gun);
  B.cyl(0, 0, 18, 0, P, '#8d8a7c'); // trodden ground
  // the wall: three rows of bags in a bond round the front, the back stays open
  for (let row = 0; row < 3; row++) {
    const R = 16 - row * 0.6, n = 9 - (row % 2), span = 2.05 - row * 0.12;
    for (let i = 0; i < n; i++) {
      const an = -span + (2 * span * i) / (n - 1), m = B.mesh(BAG, (i + row) % 3 ? sh.C : sh.T);
      m.scale.set(8.6 * S, 3.1 * S, 5 * S);
      m.position.set(Math.cos(an) * R * S, (P + 1.25 + row * 2.2) * S, Math.sin(an) * R * S);
      m.rotation.y = -(an + Math.PI / 2) + ((i * 5 + row * 3) % 4 - 1.5) * 0.05; // laid by hand, not by ruler
    }
  }
  // a stack of ammunition chests with lids and iron bands, beside the open end
  const chest = (x, y, z, l, w, h, da) => {
    B.box(x, y, l, w, z, h, sh.D, da);
    B.box(x, y, l + 0.5, w + 0.5, z + h - 1, 0.8, sh.T, da); // lid
    for (const o of [-l * 0.3, l * 0.3]) B.box(x + o * Math.cos(da), y + o * Math.sin(da), 0.7, w + 0.8, z + 0.2, h, M, da); // bands
  };
  chest(-9, 16.5, P, 8, 5, 3.4, 0.15); chest(-17, 14, P, 6.5, 5, 3.4, -0.35); chest(-10, 16.3, P + 3.4, 7, 4.6, 3, 0.05);
  chest(-12, -16, P, 7, 5, 3.4, -0.2);
  // tripod: two long legs to the front, one to the back, and the cradle the gun rests in
  for (const s of [-1, 1]) { T.bar([1.5, s * 1.2, 7.8], [8, s * 6, P], 0.55, M); T.box(8, s * 6, 2.2, 1.4, P, 0.8, ST, s * 0.6); }
  T.bar([1, 0, 7.2], [-9, 0, P], 0.6, M); T.box(-9, 0, 2, 2.4, P, 0.8, ST);
  T.cyl(1.5, 0, 1.5, 6.4, 2, ST);
  // the gun: thick water jacket, thin muzzle, receiver with cover and spade grips
  G.bar([4, 0, 10.2], [16.5, 0, 10.2], 1.55, M);
  for (const x of [4.6, 9, 15.8]) G.bar([x, 0, 10.2], [x + 0.8, 0, 10.2], 1.8, ST); // collars
  G.bar([16.5, 0, 10.2], [19.5, 0, 10.2], 0.6, ST); G.bar([19.3, 0, 10.2], [20.6, 0, 10.2], 1, M); // muzzle
  G.bar([6, 0, 11.6], [6, 0, 12.6], 0.55, ST); // filler cap
  G.box(0, 0, 8.4, 2.8, 8.8, 2.9, M); G.box(0.4, 0, 6.5, 2.2, 11.7, 0.5, ST);
  for (const s of [-1, 1]) G.bar([-4.2, s * 0.9, 10], [-5.6, s * 1.5, 10], 0.45, ST); // spade grips
  G.box(-5.6, 0, 0.7, 3.8, 9.4, 1.4, M);
  // the belt: cartridge by cartridge out of the box beside the tripod up into the breech
  for (let i = 0; i < 11; i++) { const f = i / 10; G.box(2.2 + Math.sin(f * 3) * 0.3, 1.8 + 2.6 * Math.sin((f * Math.PI) / 2), 0.55, 1.6, 9.8 - f * f * 6, 0.75, BR); }
  T.box(2.2, 4.8, 4.2, 2.8, P, 3.3, sh.D); T.box(2.2, 4.8, 4.6, 3.2, P + 3.3, 0.5, sh.T);
  // the gunner sits on a small chest behind the gun, legs stretched past the tripod, both hands on the grips
  T.box(-9.6, 0, 4.4, 5, P, 2.6, sh.D);
  const man = new THREE.Group(), drop = 2.2;
  man.position.set(-9.4 * S, (P - drop) * S, 0);
  tg.add(man);
  const d = buildSoldier({ g: man, mat: (col) => mat(col, ghost), S, sh, armed: false, grip: [[4, 1.5, 10 + drop - P], [4, -1.5, 10 + drop - P]] });
  poseSoldier(d, 0, 0, 0, 0, 0.3, 0.5, false);
  for (const l of d.legs) { l.hip.rotation.z = 1.4; l.knee.rotation.z = -0.55; l.foot.rotation.z = -0.85; l.hip.rotation.y = -0.28 * l.side; }
  return { nest: { base, tg, gun }, crew: [d] };
}

// The emplacements have their own look per faction (Bene 23.12.2026); Terra Firma, and whoever has no own one, gets model-mg/pak/artillery.js.
const FORT_LOOK = { krasny: { mg: mgKrasny, pak: pakKrasny, mor: artKrasny }, cartel: { mg: mgCartel, pak: pakCartel, mor: artCartel }, freedom: { mg: mgFreedom, pak: pakFreedom, mor: artFreedom } };
const fortOf = (fac, k) => FORT_LOOK[fac]?.[k] ?? { mg: buildMg, pak: buildPak, mor: buildArtillery }[k];

// ---------- units ----------
// Returns {group, dyn}; group origin is the unit's ground point, group.rotation.y = -heading.
export function buildUnit(k, en, ghost = false, armed = true, weapon = '') {
  const r = (UNITS[k] || UNITS.dro).rad; // (bmb: until the rules know the bomber, the helicopter's radius stands in)
  const g = new THREE.Group(); g.userData.team = en ? 1 : 0; // for the style Flat White (flat-view.js)
  const sh = teamShades(en ? current.enemy : current.own); // every part in the team colour (default: blue = mine, red = enemy)
  const C = sh.C;
  const { box } = kit(g, ghost, false, C);
  const T = sh.T, D = sh.D, G = '#2a2822', M = '#161616', TK = '#2b2a26';
  const dyn = {}, lvl = +(/~(\d)/.exec(weapon)?.[1] ?? 1); // '~2', '~3': a unit of level II or III of the new "Classic"
  const rank = lvl > 1 ? '~' + lvl : ''; // for the crews that are seen
  const facTok = /@(\w*)/.exec(weapon)?.[1] ?? '', crew = CREW[facTok || 'aegis'] ?? ''; // '@aurora': the fortifications are manned by that faction's standard man, without a faction by Terra Firma's (show room, tutorial); '@none': no men at all (card pictures)
  const fig = TUG_FIGURES[k === 'sol' ? weapon.split(/[~@+#]/)[0] : k];
  const fit = /#([a-z.]+)/.exec(weapon)?.[1] ?? ''; // the modules of the workshop (fits.js): model-fit.js for men, fitVehicle for vehicles
  if (fig) {
    Object.assign(dyn, fig.build({ g, mat: (col) => mat(col, ghost), box, S, sh, rank, armed }));
  } else if (k === 'sol') {
    Object.assign(dyn, buildSoldier({ g, mat: (col) => mat(col, ghost), S, sh, armed, weapon }));
  } else if ((k === 'mg' || k === 'pak' || k === 'mor') && /roof/.test(weapon)) { // the compact models of the emplacements on a house roof: half the size, no pit around them
    const inner = new THREE.Group();
    g.add(inner);
    inner.scale.setScalar(k === 'mor' ? 0.5 : 0.58);
    const o = { g: inner, mat: (col) => mat(col, ghost), S, sh, compact: true, lv: +(/L(\d)/.exec(weapon)?.[1] ?? 1) };
    Object.assign(dyn, fortOf(facTok, k)({ ...o, crew }, LV_SCALE));
  } else if (k === 'mg' && !OLD.has('mg')) {
    // Terra Firma: sandbag horseshoe, water-cooled machine gun on a tripod, seated gunner (model-mg.js); the others: model-fort-*.js
    Object.assign(dyn, fortOf(facTok, k)({ g, mat: (col) => mat(col, ghost), S, sh, crew, lv: +(/L(\d)/.exec(weapon)?.[1] ?? 1) }));
  } else if (k === 'mg') { // the former nest, kept for comparison (?old=mg)
    Object.assign(dyn, buildMgNest({ g, ghost, sh }));
  } else if (k === 'wire') { // barbed-wire barricade, see model-wire.js
    Object.assign(dyn, buildWire({ g, mat: (col) => mat(col, ghost), S }));
  } else if (isWall(k)) { // sandbags and HESCO, see model-wall.js; weapon = the look (its neighbours)
    Object.assign(dyn, buildWall({ g, mat: (col) => mat(col, ghost), S, kind: k, look: weapon }));
  } else if (k === 'tun' || k === 'tux' || k === 'tex') { // the Rebels' tunnel: entrance (tun) and camouflaged exit (tux), see model-tunnel.js
    Object.assign(dyn, buildTunnel({ g, mat: (col) => mat(col, ghost), S, sh, exit: k === 'tux', big: k === 'tex' }));
  } else if (k === 'camp') { // rally camp: depot with ammunition, lean-to and flag, see model-camp.js
    Object.assign(dyn, buildCamp({ g, mat: (col) => mat(col, ghost), S, sh }));
  } else if (k === 'mgx') { // fortified nest, see model-mgx.js
    Object.assign(dyn, buildFortNest({ g, mat, ghost, S, sh, R: r + 4, crew }));
  } else if (k === 'flak') { // air defense system, one look per faction, three levels (model-flak.js)
    Object.assign(dyn, (FLAK[facTok] ?? FLAK.aegis)({ g, mat: (col) => mat(col, ghost), S, sh, crew, lv: +(/L(\d)/.exec(weapon)?.[1] ?? 1) }));
  } else if (k === 'pak' && !OLD.has('pak')) { // twin missile launcher behind sandbags with its gunner, see model-pak.js
    Object.assign(dyn, fortOf(facTok, k)({ g, mat: (col) => mat(col, ghost), S, sh, crew, lv: +(/L(\d)/.exec(weapon)?.[1] ?? 1) }));
  } else if (k === 'pak') { // sandbag half ring, two rocket tubes on a mount with a shield
    for (let i = 0; i < 12; i++) { const an = (i * Math.PI) / 6; if (i > 3 && i < 9) continue; box(Math.cos(an) * r, Math.sin(an) * r, 5, 7, 0, 6, i % 2 ? '#a39373' : '#958668', an); }
    box(0, 0, 4, 4, 0, 7, G); box(2, 0, 3, r * 1.7, 5, 7, D);
    for (const s of [-1, 1]) { box(4, s * 4, 22, 3.4, 9, 3.4, T); box(16, s * 4, 5, 4.6, 8.4, 4.6, '#39401f'); box(-8, s * 4, 2, 4, 8.6, 4, M); }
    box(-9, 8, 5, 4, 0, 5, D); box(-9, -8, 5, 4, 0, 5, D);
  } else if (k === 'bun') { // the Cartel boss's hideout on a house roof, see model-shelter.js
    Object.assign(dyn, buildShelter({ g, mat: (col) => mat(col, ghost), S, sh, pool: weapon.startsWith('pool'), look: /@(\w+)/.exec(weapon)?.[1] })); // '@faction': the hideout of another VIP (vip.js, model-hideouts.js); `weapon` is 'pool' once the hideout has its pool (house-up.js)
  } else if (k === 'wrb') { // La Familia's recruiting house, see model-recruit.js; weapon = the measures of its house
    Object.assign(dyn, buildRecruit({ g, mat: (col) => mat(col, ghost), S, sh, look: weapon }));
  } else if (k === 'bsv') { // the Cartel boss's black SUV, see model-suv.js
    Object.assign(dyn, buildSuv({ g, mat: (col) => mat(col, ghost), S, sh, look: /@(\w+)/.exec(weapon || '')?.[1] }));
  } else if (k === 'nar') { // the Cartel's pickup with three Hoodlums, see model-narco.js
    Object.assign(dyn, buildNarco({ g, mat: (col) => mat(col, ghost), S, sh, rank }));
  } else if (k === 'tec') {
    Object.assign(dyn, buildTechnical({ g, mat: (col) => mat(col, ghost), S, sh, rank }));
  } else if (k === 'bik') { // guerilla biker (cartel special unit), see model-biker.js
    Object.assign(dyn, buildBiker({ g, mat: (col) => mat(col, ghost), S, sh, rank }));
  } else if (k === 'med') { // field ambulance of Aegis, see model-medic.js
    Object.assign(dyn, buildMedic({ g, mat: (col) => mat(col, ghost), S, sh }));
  } else if (k === 'rad') { // radar truck of AURORA with its turning dish, see model-radar.js
    Object.assign(dyn, buildRadar({ g, mat: (col) => mat(col, ghost), S, sh }));
  } else if (k === 'spw') { // the spawn truck, see model-spawn.js
    Object.assign(dyn, buildSpawnTruck({ g, mat: (col) => mat(col, ghost), S, sh }));
  } else if (k === 'mini') {
    Object.assign(dyn, buildAmx({ g, mat: (col) => mat(col, ghost), S, sh }));
  } else if (k === 'kol') {
    Object.assign(dyn, buildTank({ g, mat: (col) => mat(col, ghost), S, sh }));
  } else if (k === 'shm') { // the Sherman of the cartel, see model-sherman.js
    Object.assign(dyn, buildSherman({ g, mat: (col) => mat(col, ghost), S, sh }));
  } else if (k === 'apc') { // the M113 of the cartel, see model-apc.js
    Object.assign(dyn, buildApc({ g, mat: (col) => mat(col, ghost), S, sh }));
  } else if (k === 'hal') { // the H145M of the cartel, see model-halcon.js
    Object.assign(dyn, buildHalcon({ g, mat: (col) => mat(col, ghost), S, sh }));
  } else if (k === 'zar') { // the T-90 of Krasny Vektor, see model-zar.js
    Object.assign(dyn, buildZar({ g, mat: (col) => mat(col, ghost), S, sh }));
  } else if (k === 'pkr') { // the improvised armoured carrier of the Rebels, see model-pkr.js
    Object.assign(dyn, buildPkr({ g, mat: (col) => mat(col, ghost), S, sh }));
  } else if (k === 'plz') { // the improvised dozer tank of the Rebels, see model-plz.js
    Object.assign(dyn, buildPlz({ g, mat: (col) => mat(col, ghost), S, sh }));
  } else if (k === 'lob') { // Aegis flame tank, see model-lobster.js
    Object.assign(dyn, buildLobster({ g, mat: (col) => (col === 'vc' && !ghost ? metal() : mat(col, ghost)), S, sh }));
  } else if (k === 'vol') { // the Scud launcher of Krasny Vektor, see model-volga.js
    Object.assign(dyn, buildVolga({ g, mat: (col) => mat(col, ghost), S, sh }));
  } else if (k === 'dar') { // DARIA, the Tomahawk launcher of Terra Firma see model-daria.js
    Object.assign(dyn, buildDaria({ g, mat: (col) => mat(col, ghost), S, sh }));
  } else if (k === 'bab') { // rocket truck of Krasny Vektor, see model-babushka.js
    Object.assign(dyn, buildBabushka({ g, mat: (col) => mat(col, ghost), S, sh }));
  } else if (k === 'hmr') { // the armoured off-roader of Terra Firma, see model-humr.js
    Object.assign(dyn, buildHumr({ g, mat: (col) => mat(col, ghost), S, sh }));
  } else if (k === 'tgr') { // the jeep of Krasny Vektor, see model-tigr.js
    Object.assign(dyn, buildTigr({ g, mat: (col) => mat(col, ghost), S, sh }));
  } else if (k === 'btr') { // wheeled troop carrier of Krasny Vektor, see model-btr.js
    Object.assign(dyn, buildBtr({ g, mat: (col) => mat(col, ghost), S, sh }));
  } else if (k === 'mas') {
    Object.assign(dyn, buildMastodon({ g, mat: (col) => mat(col, ghost), S, sh }));
  } else if (k === 'mor' && !OLD.has('mor')) { // howitzer in a sandbag pit with its crew, see model-artillery.js
    Object.assign(dyn, fortOf(facTok, k)({ g, mat: (col) => mat(col, ghost), S, sh, crew, lv: +(/L(\d)/.exec(weapon)?.[1] ?? 1) }, LV_SCALE));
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
  } else if (k === 'vos') { // the gunship of Krasny Vektor, see model-vostok.js
    Object.assign(dyn, buildVostok({ g, mat: (col) => mat(col, ghost), S, sh }));
  } else if (k === 'dhe') { // the Rebels' DIY helicopter: tube frame, seated pilot, rotary minigun, see model-diy-heli.js
    Object.assign(dyn, buildDiyHeli({ g, mat: (col) => mat(col, ghost), S, sh, rank }));
  } else if (k === 'bmb') { // heavy bomber, see model-bomber.js
    Object.assign(dyn, buildBomber({ g, mat: (col) => mat(col, ghost), S, sh }));
  }
  if (k === 'sol' && !ghost) skinify(g);
  else if (!ghost && lvl > 1) levelVehicle(k, lvl, g, dyn, S, C);
  if (fit && k !== 'sol' && !ghost) fitVehicle(k, fit, g, dyn, S, C, lvl, !!UNITS[k]?.air);
  if ((facTok === 'none' || / nomen/.test(weapon)) && dyn.crew) { // card pictures show the fortification without its men
    const gone = []; g.traverse((o) => { if (o.userData.crew) gone.push(o); }); for (const o of gone) o.removeFromParent(); dyn.crew = [];
  }
  return { group: g, dyn };
}

// The burnt-out body of a destroyed ground vehicle: its own model, slumped and charred, the turret blown off its ring.
// seed (0..1) makes every wreck lie a little differently.
export const HAS_WRECK = { dar: 1, bsv: 1, nar: 1, vos: 1, hal: 1, tgr: 1, hmr: 1, apc: 1, vol: 1, bab: 1, btr: 1, pkr: 1, plz: 1, mas: 1, lob: 1, kol: 1, zar: 1, shm: 1, mini: 1, tec: 1, bik: 1, bku: 1, med: 1, rad: 1, spw: 1, dro: 1, dhe: 1, bmb: 1, mor: 1, pak: 1, mg: 1 };
const charred = ['#1d1a18', '#2b2522', '#3a2a20'].map((c) => new THREE.MeshLambertMaterial({ color: c }));
export function buildWreck(kind, seed, weapon = '', keep = false) { // weapon: '@faction' for the wreck of an emplacement, it keeps its faction's look; keep: userData.rig names the parts that move while it dies (death-fx.js)
  const { group, dyn } = buildUnit(kind, false, false, true, weapon), s = seed < 0.5 ? -1 : 1;
  let n = 0;
  const gone = [];
  group.traverse((o) => { if (o.userData.crew || (o.isMesh && o.material.transparent)) gone.push(o); }); // no crew in a wreck, no rotor disc, no glass glow
  for (const o of gone) o.removeFromParent();
  const burnt = dyn.nest ? dyn.nest.tg : kind === 'mor' ? dyn.tg : group; // of an emplacement only the gun burns out; sandbags and earth stay
  const at = (o) => ({ p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone() });
  const moving = keep ? Object.entries({ turret: dyn.tg ?? dyn.tec?.tg ?? dyn.dish, gun: dyn.gun ?? dyn.tec?.gun, missile: dyn.missile }).filter(([, o]) => o?.isObject3D).map(([name, o]) => [name, o, at(o)]) : [];
  const chars = [], load = dyn.rockets?.count ?? 0; // how it looked alive: paint and rockets
  burnt.traverse((o) => { if (o.isMesh) { const m = charred[n++ % charred.length]; if (keep) chars.push([o, m]); else o.material = m; o.castShadow = o.receiveShadow = true; } });
  const body = new THREE.Group(), wreck = new THREE.Group();
  const bodyAlive = keep ? at(body) : null;
  body.add(...group.children);
  const air = kind === 'dro' || kind === 'dhe' || (kind === 'vos' || kind === 'hal'), plane = kind === 'bmb', fort = !!dyn.nest || kind === 'mor';
  body.scale.set(1, fort ? 0.85 : 0.62, 1.06); // caved in (an emplacement only sags)
  body.rotation.set(0.07 * s, 0, -0.05 - 0.05 * seed);
  if (air) { // the helicopter lies on its side where it came down: nose dug in, tail up, the rotor bent, a blade torn off
    body.scale.set(1, 0.8, 1);
    body.rotation.set(s * 1.1, 0, -0.16 - 0.1 * seed);
    body.position.set(0, -7 * S, -s * 18.5 * S); // the body hangs 26 above its origin: bring it down and back over the spot
    if (dyn.rg) { dyn.rg.rotation.set(0.5 * s, seed * 3, 0.35); dyn.rg.scale.set(0.82, 1, 0.6); }
    if (dyn.tr) dyn.tr.rotation.set(0.6, 0.4, seed * 2);
  }
  if (dyn.nest) { // the gun knocked off its mount, pointing into the ground
    dyn.nest.tg.rotation.set(0.22 * s, s * (0.4 + seed), -0.16);
    dyn.nest.gun.rotation.z = -0.3; dyn.nest.gun.position.y -= 1.2 * S;
  }
  if (kind === 'mor' && dyn.bg) { dyn.bg.rotation.z = -0.95 - 0.1 * seed; dyn.tg.rotation.x = 0.12 * s; } // the barrel dropped on the trail
  if (plane) crashBomber(body, dyn, s, seed);
  if (dyn.daria) crashDaria(dyn, s, seed);
  wreck.add(body);
  if (dyn.tg && !fort) { // the turret sits askew beside its ring, the gun hanging
    dyn.tg.position.x += (seed * 6 - 5) * S;
    dyn.tg.position.z += s * (4 + seed * 4) * S;
    dyn.tg.position.y -= 1.5 * S;
    dyn.tg.rotation.set(0.32 * s, s * (0.5 + seed), -0.2);
  }
  if (dyn.gun) dyn.gun.rotation.z = -0.25;
  if (dyn.rockets) dyn.rockets.count = 0; // fired off or burnt
  if (dyn.wheels) dyn.wheels.forEach((w, i) => { if ((i + Math.floor(seed * 6)) % 3 === 0) { w.rotation.x = (i < 3 ? -1 : 1) * 1.1; w.position.y *= 0.35; } }); // some wheels broken off
  const k = kit(wreck, false, false, '#1d1a18');
  for (let i = 0; i < 7; i++) { // torn plates lying around
    const a = seed * 40 + i * 2.4, r = 17 + ((i * 7) % 9);
    const m = k.box(Math.cos(a) * r, Math.sin(a) * r, 3 + (i % 3) * 2, 2 + (i % 2) * 2, 0, 0.8, '#1d1a18', a * 1.7);
    m.material = charred[i % charred.length];
  }
  if (keep) {
    const parts = { body: { o: body, alive: bodyAlive, dead: at(body) } };
    for (const [name, o, alive] of moving) parts[name] = { o, alive, dead: at(o) };
    wreck.userData.rig = { parts, char: chars, plates: wreck.children.slice(1), rockets: dyn.rockets && load ? { o: dyn.rockets, n: load } : null };
  }
  return wreck;
}

// The bomber came down on its belly: the fuselage broke in two behind the wings, the nose dug into the ground, one wing was torn off
// and lies beside it, the propellers are bent or gone, a bay door hangs loose. (body = the wreck's group, dyn = buildBomber's parts)
function crashBomber(body, dyn, s, seed) {
  const sec = dyn.sec, S_ = S;
  body.scale.set(1, 1, 1);
  body.position.set(0, -23.5 * S_, 0); // the belly ended up almost on the ground
  body.rotation.set(0.1 * s, 0, -0.14 - 0.06 * seed); // nose down, a little rolled
  sec.tail.holder.rotation.set(-0.35 * s, 0.22 * s, 0.34 + 0.1 * seed); // the tail snapped off, kinked up and turned
  sec.tail.holder.position.y += 1.2 * S_;
  const lost = sec.wing[s].holder, kept = sec.wing[-s].holder; // one wing torn off at the root and thrown aside
  lost.rotation.set(0.28 * s, 0.35 * s, -0.12);
  lost.position.set(lost.position.x - 6 * S_, lost.position.y + 5 * S_, lost.position.z + s * 19 * S_);
  kept.rotation.set(0, 0, 0.1);
  dyn.props.forEach((p, i) => { // bent, twisted or gone
    p.userData.crew = false;
    if (i % 3 === 1) { p.visible = false; return; }
    p.rotation.set(i * 1.9, 0.3 * (i % 2 ? 1 : -1), 0.35 + 0.1 * i);
    p.scale.set(1, 0.75, 0.55 + 0.15 * (i % 2));
  });
  dyn.bay[0].rotation.x = 0.9; dyn.bay[1].rotation.x = -0.25; // one door hangs open, one is crooked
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
  // all colours into the vertices, so that the whole worker is one skinned mesh
  const vc = mat("vc");
  g.traverse((o) => {
    if (!o.isMesh || o.material === vc) return;
    const geo = o.geometry.clone(), c = o.material.color, n = geo.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    o.geometry = geo; o.material = vc;
  });
  skinify(g);
  return g;
}

// Per-frame pose of a unit model: u = game unit, t = performance.now().
/** Light vehicles with an automatic weapon: the hull shudders with the fire (looks only; chosen by the AI). */
const RATTLE = new Set(['tgr', 'hmr', 'apc', 'tec', 'nar', 'mini', 'btr', 'pkr']);
export function poseUnit(m, u, t) {
  const d = m.dyn;
  STEER.a = (m.mv || 0) > 6 ? Math.round(Math.max(-STEER.most, Math.min(STEER.most, (m.yr || 0) * STEER.gain)) * 50) / 50 : 0; // in steps, so that a steady bend uploads nothing new
  if (d.tg) {
    d.tg.rotation.y = d.fixed ? -(u.go || 0) : u.ang - (u.ta !== undefined ? u.ta : u.ang); // fixed: the Mastodon, its gun swings against the hull (u.go)
    const rc = (u.rc || 0) * 3 * (d.slide || 1);
    d.bg.position.set(-rc * d.ec * S, -rc * d.es * S, 0);
  }
  if (d.nest) { // the wall stays put, the gun and its gunner swing round smoothly to where the unit is aiming
    const n = d.nest, home = u.team === undefined ? u.ang : u.team === 1 ? Math.PI : 0, dt = n.lt ? Math.min(0.1, (t - n.lt) / 1000) : 0;
    n.lt = t;
    n.aim ??= u.ang;
    n.aim += Math.atan2(Math.sin(u.ang - n.aim), Math.cos(u.ang - n.aim)) * (1 - Math.exp(-dt * 12));
    n.base.rotation.y = u.ang - home;
    n.tg.rotation.y = u.ang - n.aim;
    n.S = S; n.gun.position.x = -(u.rc || 0) * 0.9 * S; // only the gun kicks back
  }
  if (d.tec) poseTechnical(d, u, t);
  else if (d.nar) poseNarco(d, u, t, m);
  else if (d.suv) poseSuv(d, u, t, m);
  else if (d.steer) for (const w of d.steer) w.rotation.y = Math.max(-0.55, Math.min(0.55, (u.yaw || 0) * 0.55)); // the ambulance and the radar truck steer their front wheels
  if (d.dish) poseRadar(d, u, t);
  if (d.crew && t) for (let i = 0; i < d.crew.length; i++) poseGunner(d.crew[i], t, (m.s1 || 0) * 31.7 + (m.s2 || 0) * 17.3 + i * 5.3, i === 0 && (!!u.tg || (u.rc || 0) > 0.05)); // gunners and sentries move their heads
  const mv = m.mv || 0, dist = m.dist || 0, gp = m.group, sc = gp.scale.x, mk = Math.min(1, mv / 8);
  if (d.legs) d.lod = !!m.lod;
  if (d.legs) d.guard = u.tac === 6 && !u.flee; // the strategy defensive stance (tactics.js)
  if (d.legs) d.rest = !!u.ic; // his weapon rests on the wall in front of him
  if (d.legs) poseSoldier(d, mv, m.gait ?? dist, u.rc || 0, t, m.s1 || 0, m.s2 || 0, !!u.tg || !!u.ic || d.guard || (u.rc || 0) > 0.05, m.gv || 0, u.lk || 0, m.gph, m.vr, u.cs || 0, m.cw || 0, m.dg ?? -1); // walking soldier, aiming while he has a target
  if (d.wheels && !PERF.on) for (const w of d.wheels) w.rotation.z = -dist / 5; // wheels roll with the ground
  // Vehicles move calmly and physically: the body dips when it brakes and rises when it speeds up (acc), leans out of a turn (yr), and
  // rolls over the ground very slightly. Rotations are SET every frame (never added up).
  const yr = m.yr || 0, acc = m.acc || 0, clamp = (v, lim) => Math.max(-lim, Math.min(lim, v));
  if (u.t === 'bsv' || u.t === 'nar' || (u.t === 'tgr' || u.t === 'hmr' || u.t === 'apc') || u.t === 'vol' || u.t === 'dar' || u.t === 'bab' || u.t === 'btr' || u.t === 'pkr' || u.t === 'plz' || u.t === 'kol' || (u.t === 'zar' || u.t === 'shm') || u.t === 'mas' || u.t === 'lob' || u.t === 'mini' || u.t === 'tec' || u.t === 'bik' || u.t === 'bku' || u.t === 'med' || u.t === 'rad' || u.t === 'spw') {
    const vg = [[0.006, 0.06], [0.004, 0.085], [0.008, 0.045], [0.005, 0.07], [0.007, 0.055]][(m.gv || 0) % 5]; // five ways to roll over the ground
    gp.rotation.order = 'YXZ'; // pitch and roll about its own axes, whichever way it heads
    const jolt = RATTLE.has(u.t) && !PERF.on ? Math.min(1, u.rc || 0) : 0; // an automatic weapon shakes a light hull while it fires
    gp.rotation.z = clamp(acc * 0.0005, 0.045) + mk * vg[0] * Math.sin(dist * vg[1]) + (m.tp || 0) + jolt * 0.006 * Math.sin(t * 0.071); // nose up when speeding up, down when braking; a slow swell over the ground; the slope it stands on (render3d.js)
    gp.rotation.x = clamp(yr * 0.04, 0.04) + (m.tr || 0) + jolt * 0.008 * Math.sin(t * 0.093 + 1.3); // leans out of a turn
  }
  if (u.t === 'bmb') { // aeroplane: steady flight, banks into a turn (more than a helicopter), nose a touch up when speeding up, no hovering bob
    gp.rotation.z = clamp(acc * 0.0003, 0.03);
    gp.rotation.x = clamp(yr * 0.5, 0.5);
  }
  if (u.t === 'dro' || u.t === 'dhe' || (u.t === 'vos' || u.t === 'hal')) { // helicopter: nose down in fast flight, banks into a turn, hovers with a slow, small bob
    if (!u.st) { // u.st: the stage of the end screen (Ben 19.12.2026): the helicopter stays level and does not bob, only the rotor turns
    gp.rotation.z = -Math.min(0.2, mv / 110 * 0.2) + clamp(acc * 0.0006, 0.06);
    gp.rotation.x = clamp(yr * 0.22, 0.3);
    gp.position.y += Math.sin(t / (950 + 80 * ((m.gv || 0) % 5)) + (m.gv || 0)) * 0.35 * S * sc; }
  }
  // every other unit rocks back a little on each shot: tanks and launchers hard, machine guns only a twitch
  const kv = d.legs ? 0 : { tec: 0.15, mini: 0.45, dro: 0.4, vos: 0.3, hal: 0.3, dhe: 0.25, mgx: 0.2, pak: 0.7, flak: 0.35 }[u.t] || 0;
  if (kv && u.rc && !u.calm) { gp.rotation.z += 0.03 * kv * u.rc; gp.translateX(-1.4 * kv * u.rc * S * sc); }
  if (u.t === 'mor' && d.piv) poseGun(m, d, u, UNITS.mor.cd, S, PERF.on); // the howitzer (tank-recoil.js)
  if (RECOIL[u.t] && d.piv) poseRecoil(m, d, u, UNITS[u.t].cd, S, sc, PERF.on); // the tanks: barrel, hull and empty case (tank-recoil.js)
  if (d.rg) d.rg.rotation.y = -t / 35;
  if (d.tr) d.tr.rotation.z = t / 25;
  if ((u.t === 'mini' || u.t === 'dhe') && d.gun) { // the minigun: barrels turn while it fires; raised for an aircraft, level for ground targets (the helicopter's looks down at the ground)
    if ((u.rc || 0) > 0.02 || (u.spn || 0) > 0.02) d.spin.rotation.x = t / 30; // also while it runs up and runs down (u.spn)
    const want = u.up && u.cd > 0 ? 0.45 : u.t === 'dhe' ? -0.12 : 0;
    d.gun.rotation.z += (want - d.gun.rotation.z) * 0.15;
  }
  if (d.radar) d.radar.rotation.y = -t / 400;
  if (d.spawn) poseSpawnTruck(d, u, t);
  // a vehicle that is small on the screen (m.lod, set by render3d.js): its crew leaves the scene and its running gear stands still. The scene graph
  // (about thirty bones in every crew rig) was the main cost of many vehicles: measured 21.12.2026, updateMatrixWorld and its friends took a third of the frame.
  if (!d.legs && m.lod !== undefined) {
    const far = !!m.lod;
    if (far !== !!m.vfar) {
      m.vfar = far;
      if (!m.crewN) { m.crewN = []; const walk = (o) => { for (const c of o.children) { if (c.userData && c.userData.crew) m.crewN.push([c, o]); else walk(c); } }; walk(m.group); }
      for (const [c, par] of m.crewN) { if (far) par.remove(c); else par.add(c); }
      if (!m.gearN) { m.gearN = []; m.group.traverse((o) => { if (o.isInstancedMesh && o.castShadow) m.gearN.push(o); }); }
      for (const o of m.gearN) o.castShadow = !far; // the shadow of wheels and track links is not seen from afar: half of the draw calls of a shadow pass less
    }
    if (far) return;
  }
  if (d.pose) d.pose(u, t, m); // the model's own moving parts (crew, reloading, tracks, wheels): see the model file
}

// ---------- bases ----------
// Room behind each field edge, and the building modules docked to the base there (field units):
// x = distance of the centre behind the edge, y = offset from the middle, w x d = footprint, h = height.
// The finer buildings of the yard, one file each (base-*.js): key of the site -> build({ P, g, A, tm, lv, S, mat, fx, machine }).
// P = parts(S) in the units of the old kit (the pad is 250 x 250), A = the team colour, fx = flags, rotors, lights, flames, steam,
// machine(make) = moving parts: make(group) builds them at the site after baking and returns tick(t, dt, on). ?old=chip shows the old one.
const NEW_SITE = { chip: buildChip, lab: buildLab, oil: buildOil };
const EXTRA_SITE = { sat: detailSat }; // finer detail added to a building that keeps its model
let END = null; // half the width of the front of the side being built (a map may place its bases, base-place.js)
export const BASE_DEPTH = 2350; // the yard behind the barracks
export const MODULES = {
  barracks: { x: 170, y: 0, w: 200, get d() { return 2 * (END ?? FEND) - 80; }, h: 105 }, // spans the whole width of its end of the field
};
/** Field position of a team's module (team 1 is rotated by 180 degrees). */
export const moduleAt = (name, team) => {
  const m = MODULES[name];
  return { ...m, fx: team ? W + m.x : -m.x, fy: homeY(team) + (team ? -m.y : m.y) };
};
// Both bases, the ground fence and posts. Static parts are merged per material.
// factories: level of each team's weapons factory, 0 = none; ecos: who has an economy building
/** One yard building at level 1 for the picture on its card: the whole base plus where this site's pad lies (the camera clips the rest away). */
export function siteModel(key, fac = null) { // fac: the player's faction, so the picture shows ITS works and head quarters (Ben 19.12.2026)
  const { root } = buildBases(0, [1, 0], [true, false], [true, false], [true, false], [0, 0], [true, false], [fac, null], [1, 0], [true, false]), air = key === 'air', { back, side } = key === 'hq' ? HQ : air ? WORKS.airfield : key === 'fact' ? WORKS.factory : YARD[key];
  return { root, at: f2w(-back, homeY(0) + side), half: (air ? 230 : key === 'hq' ? 165 : key === 'fact' ? 170 : 122) * S * YARD_SCALE };
}
/** One building of a base on its own, for the map editor: key as in siteModel, or 'front' (a piece of the barracks of the faction, `d` field units long). Returns make() -> { root, spins, pumps }: the building round (0, 0), looking along +x.
 *  enemy: in the colours of the enemy. */
export function siteSection(key, fac = null, enemy = false, d = 800, lv = 1) { // lv: the level of an oil tower, vehicle factory or drug lab
  const name = { lab: 'core', fact: 'factory', air: 'airfield', front: 'barracks' }[key] ?? key, B = MODULES.barracks, was = Object.getOwnPropertyDescriptor(B, 'd'); let sec;
  ONLY = { name }; if (key === 'front') Object.defineProperty(B, 'd', { get: () => d, configurable: true, enumerable: true });
  try { sec = buildBases(enemy ? 1 : 0, [lv, 0], [lv, 0], [true, false], [true, false], [0, 0], [lv > 1 ? lv : true, false], [fac, null], [lv, 0], [true, false]); } finally { ONLY = null; Object.defineProperty(B, 'd', { ...was, configurable: true }); }
  const { back, side } = key === 'front' ? { back: B.x, side: 0 } : key === 'hq' ? HQ : key === 'air' ? WORKS.airfield : key === 'fact' ? WORKS.factory : YARD[key], at = f2w(-back, homeY(0) + side);
  return () => { const m = standUp([sec], false), root = new THREE.Group(); m.root.position.copy(at).negate(); root.add(m.root); return { root, spins: m.spins, pumps: m.pumps }; };
}
/** Runs fn with the desert tint of the bases off: unit models standing in a base keep their own colours. */
export const untinted = (fn) => { const t0 = TINT; TINT = false; try { return fn(); } finally { TINT = t0; } };
let ONLY = null; // siteSection: build just this section
let SECTIONS = null; // the cache of the call that is running (buildBasesCached)
export function buildBases(...args) {
  TINT = skin() === 'desert';
  try { return buildBasesInner(...args); } finally { TINT = false; }
}
/** buildBases for the running match: `cache` (a Map the caller keeps) holds every section of the bases, built and merged, so that a new
 *  building or upgrade builds only the section it changes (performance, V627: building everything anew stopped the picture for 0.4 s). */
export function buildBasesCached(cache, ...args) {
  SECTIONS = cache;
  try { return buildBases(...args); } finally { SECTIONS = null; }
}
function buildBasesInner(ME, oil = [0, 0], chip = [false, false], lab = [false, false], sat = [false, false], air = [0, 0], meth = [false, false], facs = [null, null], fact = [0, 0], airB = [true, true]) {
  const cache = SECTIONS, used = [];
  let root, movers; // of the section being built; movers: the moving parts of the oil rigs (pump jacks, travelling block)
  const SAND = '#dfe6ec', SD = '#b9c4cd', CON = '#cfd8df', DK = '#4a5864', SL = '#93a1ad', WN = '#22313d', ACC = [current.own, current.enemy], CC = ['#c7d1d9', '#b4c0ca', '#d6dee4', '#a9b6c1', '#bec9d2'];
  const duo = oil.length === 4, SZ = duo ? DUO.size : 1, YS = YARD_SCALE * SZ; // two against two: every partner has his half of the base, the buildings a little smaller (estate.js DUO)
  const look = [ME, duo, current.own, current.enemy, skin(), PERF.on, MAP.id].join();
  for (const pl of duo ? [0, 1, 2, 3] : [0, 1]) {
    END = homeEnd(pl & 1);
    const tm = pl & 1, lane = (side) => laneSide(pl, side, duo); // pl: the player, tm: his side
    const ang = tm ? Math.PI : 0, ca = Math.cos(ang), sa = Math.sin(ang), ax = tm ? W : 0, ay = homeY(tm), A = ACC[tm === ME ? 0 : 1];
    // A section of this base (a yard building, the front row, the roads ...): built and merged on its own and kept while its state stays the
    // same. `state` must name everything the section depends on beyond the player, his faction, the colours and the look (see `look`).
    const part = (name, state, build) => {
      if (ONLY && (pl !== 0 || name !== ONLY.name)) return;
      const id = pl + ':' + name, key = `${look}|${facs[pl]}|${state}`;
      let c = cache?.get(id);
      if (!c || c.key !== key) { c?.fused?.dispose(); root = new THREE.Group(); movers = []; build(); c = { key, movers, ...bakePart(root, true, true) }; if (cache) { cache.set(id, c); if (c.fused) c.fused.userData.kept = true; } } // kept: the section owns its fused shape, the base that is taken down leaves it (render3d.js rebuildBases)
      used.push(c);
    };
    // small moving parts, created after baking (see below): flags that wave, rotors, blinking lights, flames, steam
    const fxOf = (g) => ({
      unit: (key, x, y, ang = 0, z = 0) => movers.push({ kind: 'unit', g, key, x, y, z, ang, enemy: tm !== ME, size: SZ / (FBASE?.s ?? 1) }), // (a base drawn larger, field-view.js: its men and vehicles keep their size) // a real unit model standing about in the base (base-units.js)
      flag: (x, y, z, len, hgt, dir = 0, phase = 0) => movers.push({ kind: 'flag', g, x, y, z, len, hgt, dir, phase, col: A, team: tm }),
      rotor: (x, y, z, len, rate, shape = 'cross') => movers.push({ kind: 'rotor', g, x, y, z, len, rate, shape }),
      blink: (x, y, z, col2, phase = 0) => movers.push({ kind: 'blink', g, x, y, z, col2, phase }),
      pulse: (x, y, z, wd, hgt, col2, phase = 0) => movers.push({ kind: 'pulse', g, x, y, z, wd, hgt, col2, phase }),
      steam: (x, y, z, phase = 0) => movers.push({ kind: 'steam', g, x, y, z, phase }),
      gate: (x, y) => movers.push({ kind: 'fn', g, team: pl, make: (at) => gateLeaves(at, x, y) }), // the Cartel boss's gate (base-life.js)
    });
    const add = (lx, ly, fn) => {
      const g = new THREE.Group();
      g.position.copy(f2w(ax + (lx * ca - ly * sa) * Q, ay + (lx * sa + ly * ca) * Q));
      g.rotation.y = -ang;
      root.add(g);
      fn(kit(g, false), g);
    };
    if (pl < 2) part('kerb', '', () => { for (let j = -Math.floor((END - 168) / 52); j <= Math.floor((END - 168) / 52); j++) { if (!j) continue; add(16, j * 52, (k) => { k.box(0, 0, 14, 40, 0, 7, SAND); k.box(0, 0, 12, 38, 7, 2, SD); }); } });
    // A module: a platform with a corridor to the base line; the building stands on it. Sizes in kit units.
    const dock = (name, build) => {
      const m = MODULES[name], w = m.w / Q, d = (duo ? m.d / 2 - 40 : m.d) / Q, h = m.h / Q;
      add(-m.x / Q, (duo ? (pl < 2 ? -1 : 1) * (m.d / 4 + 10) : m.y) / Q, (k, g) => {
        if (name === 'barracks' && skin() === 'desert' && FRONT_FACTIONS.includes(facs[pl])) { const t0 = TINT; TINT = false; try { factionFront(facs[pl], k, w, d, h, A, m.x / Q - w / 2 - 8, fxOf(g), { pl, duo, mid: duo ? (pl < 2 ? -1 : 1) * (m.d / 4 + 10) : m.y }); } finally { TINT = t0; } return; } // no sand tint: the colours of a faction stay its own // the front of the faction (base-front.js)
        if (name === 'barracks' && skin() === 'desert') { const gy = gateAt({ pl, duo, mid: duo ? (pl < 2 ? -1 : 1) * (m.d / 4 + 10) : m.y }); desertBarracks(k, w, d, h, A, m.x / Q - w / 2 - 8, fxOf(g), facs[pl] === 'freedom' && Math.abs(gy) < d / 2 - 250 ? [gy - CHECK_HALF, gy + CHECK_HALF, (kk, c) => checkGate(kk, c, gy, 'freedom')] : null); return; } // infantry, vehicle halls and helicopter pads instead of the grey slab
        k.box(0, 0, w + 16, d + 16, 0, 4, SD);
        k.box(0, 0, w + 18, d + 18, 0, 1.5, A);
        const gap = m.x / Q - w / 2 - 8; // corridor from the platform to the field edge
        k.box(w / 2 + 8 + gap / 2, 0, gap, 34, 0, 3, CON);
        k.box(w / 2 + 8 + gap / 2, 0, gap, 4, 3, 1, A);
        build(k, w, d, h);
      });
    };
    // the only building every base starts with: the barracks, as wide as the field
    part('barracks', '', () => dock('barracks', (k, w, d, h) => {
      k.box(0, 0, w, d, 4, h * 0.65, SAND);
      k.box(0, 0, w + 6, d + 6, 4 + h * 0.65, 6, A);
      k.box(0, 0, w * 0.55, d - 40, 10 + h * 0.65, h * 0.2, '#d3dce3'); // roof storey
      for (let i = -4; i <= 4; i++) { // gates and windows along the whole front
        const y = (i * d) / 9.5;
        k.box(w / 2, y, 1.5, 34, 4, h * 0.42, DK);
        k.box(w / 2, y + d / 19, 1.2, 26, h * 0.3, h * 0.2, WN);
      }
      for (const s of [-1, 1]) { k.box(-w * 0.3, s * d * 0.47, 3, 3, h * 0.85, 40, SL); k.box(-w * 0.3, s * d * 0.47 + 12, 2, 22, h * 0.85 + 28, 12, A); } // flags
    }));
    // the yard: four building sites, empty pads until bought
    const site = (key, build) => {
      const { back, side } = YARD[key];
      add(-back / Q, lane(side) / Q, (k, g) => {
        g.scale.setScalar(YS);
        const ds = skin() === 'desert', green = MAP.id !== 'desert'; // packed earth instead of grey-blue slabs in the desert, concrete in the green theme
        k.box(0, 0, 250, 250, 0, 3, green ? '#8b8d86' : ds ? '#b59a6e' : SD);
        k.box(0, 0, 254, 254, 0, 1.2, A);
        k.box(0, 0, 232, 232, 3, 0.6, green ? (build ? '#a9aba3' : '#8f928a') : ds ? (build ? '#c4ae85' : '#a8916a') : (build ? CON : '#8b9aa6'));
        const fine = build && !OLD.has(key) && (globalThis.__siteDraft?.[key] || NEW_SITE[key]); // __siteDraft: a building not wired in yet (gallery)
        if (fine) { const P = parts(S); fine({ P, g, A, tm, fac: facs[pl], lv: key === 'chip' ? Number(chip[pl]) || 1 : oil[pl], S, mat, fx: fxOf(g), machine: (make) => movers.push({ kind: 'fn', g, team: pl, make }) }); P.flush(g, mat); }
        else build?.(k, g);
        if (build && !fine && EXTRA_SITE[key] && !OLD.has(key)) { const P = parts(S); EXTRA_SITE[key]({ P, g, A, tm, S, mat }); P.flush(g, mat); }
      });
    };
    const lv = oil[pl];
    // level 5: a refinery on a second slab behind the site - three distillation columns with walkways and a pipe bridge to the derrick
    const refinery = (k, g, A, fx, tm) => {
      k.box(-186, 0, 122, 250, 0, 3, MAP.id !== 'desert' ? '#8b8d86' : skin() === 'desert' ? '#b59a6e' : SD); k.box(-186, 0, 126, 254, 0, 1.2, A);
      for (const [x, y, r, h] of [[-160, -92, 15, 190], [-200, -62, 19, 250], [-160, -30, 12, 150]]) {
        k.cyl(x, y, r, 3, h, CON); k.cyl(x, y, r * 0.55, 3 + h, 12, DK);
        for (let z = 50; z < h; z += 55) { k.cyl(x, y, r + 5, z, 3, DK); k.cyl(x, y, r + 1, z + 12, 7, A); } // ring walkways and team bands
        fx.blink(x, y, h + 20, '#ff3b2a', x / 60);
      }
      fx.steam(-200, -62, 266, tm);
      for (const y of [-6, 6]) { for (const x of [-150, -100, -52]) k.box(x, y, 4, 4, 3, 66, DK); k.box(-101, y, 110, 7, 69, 6, SL); } // pipe bridge
      k.box(-150, -62, 6, 70, 56, 6, SL);
    };
    // level 6: the big field - a second, twin derrick on the slab and two spherical pressure tanks
    const megaField = (k, g, A, fx, tm, top) => {
      const x0 = -185, y0 = 58, h = top * 0.82;
      for (let i = 0; i < 6; i++) { const s = 64 - i * 8, z = 3 + (h / 6) * i; for (const [sx, sy] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) k.box(x0 + (sx * s) / 2, y0 + (sy * s) / 2, 6, 6, z, h / 6, DK); k.box(x0, y0, s + 6, 4, z, 3, SL); k.box(x0, y0, 4, s + 6, z, 3, SL); }
      k.box(x0, y0, 22, 22, 3 + h, 10, A);
      movers.push({ kind: 'block', g, x: x0, y: y0, phase: tm * 2 + 1.7, top: h, col: A });
      fx.blink(x0, y0, h + 15, '#ff3b2a', tm + 1);
      for (const [x, y] of [[-100, -104], [-214, -10]]) {
        for (const [sx, sy] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) k.box(x + sx * 15, y + sy * 15, 4, 4, 3, 36, DK);
        const ball = new THREE.Mesh(PUFF, mat('#e8eef2')); ball.scale.setScalar(27 * S); ball.position.set(x * S, 52 * S, y * S); ball.castShadow = ball.receiveShadow = true; g.add(ball);
        k.cyl(x, y, 28.5, 49, 6, A); k.cyl(x, y, 4, 78, 8, DK);
      }
      fx.pulse(-78, -66, 236, 16, 30, '#ff9b3d', tm);
    };
    const pumpJack = (k, g, x, y, phase) => { // static: two legs, motor and well head; the walking beam and its rod move (see below)
      for (const s of [-7, 7]) k.box(x, y + s, 8, 4, 4, 40, SL);
      k.box(x - 38, y, 22, 20, 4, 16, DK); k.box(x + 42, y, 14, 14, 4, 8, DK);
      movers.push({ kind: 'pump', g, x, y, phase, col: A });
    };
    part('oil', lv, () => site('oil', lv ? (k, g) => {
      // derrick: taller with every level
      const top = 90 + lv * 28;
      for (let i = 0; i < 6; i++) { const s = 70 - i * 9, z = 4 + (top / 6) * i; for (const [sx, sy] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) k.box((sx * s) / 2, (sy * s) / 2, 6, 6, z, top / 6, DK); k.box(0, 0, s + 6, 4, z, 3, SL); k.box(0, 0, 4, s + 6, z, 3, SL); }
      k.box(0, 0, 22, 22, 4 + top, 10, A);
      pumpJack(k, g, 55, -40, tm);
      movers.push({ kind: 'block', g, x: 0, y: 0, phase: tm * 2, top, col: A }); // the block running up and down inside the derrick
      { // details: a control hut, barrels, pipes, a beacon on the crown and a flickering flare on level 4
        const fx = fxOf(g);
        k.box(-62, -36, 40, 28, 4, 22, SAND); k.box(-62, -36, 44, 32, 26, 3, A); k.box(-42, -36, 1.2, 12, 10, 10, WN);
        for (let b = 0; b < 4; b++) k.cyl(-96 + (b % 2) * 12, 22 + (b >> 1) * 12, 5, 4, 12, b % 2 ? '#8a5a3a' : '#4d5a3a');
        k.box(-8, 62, 70, 4, 6, 4, SL); k.box(26, 40, 4, 44, 6, 4, SL);
        fx.blink(0, 0, 4 + top + 12, '#ff3b2a', tm);
        if (lv >= 4) fx.pulse(-78, -66, 214, 10, 18, '#ffd75a', tm);
      }
      if (lv >= 2) { k.cyl(-70, 58, 34, 4, 55, CON); k.cyl(-70, 58, 36, 40, 6, A); k.box(-35, 30, 70, 6, 10, 6, SL); } // storage tank
      if (lv >= 3) { k.cyl(10, 72, 34, 4, 72, CON); k.cyl(10, 72, 36, 56, 6, A); pumpJack(k, g, 55, 40, tm + 2.4); } // second tank and pump
      if (lv >= 5) refinery(k, g, A, fxOf(g), tm);
      if (lv >= 6) megaField(k, g, A, fxOf(g), tm, top);
      if (lv >= 4) { k.cyl(-78, -66, 9, 4, 170, DK); k.cyl(-78, -66, 14, 174, 22, '#ff9b3d'); k.cyl(-78, -66, 7, 196, 18, '#ffd75a'); k.box(-30, -75, 60, 44, 4, 34, '#d3dce3'); k.box(-30, -75, 62, 46, 38, 5, A); } // flare and refinery block
    } : null));
    part('chip', [chip[pl]], () => site('chip', chip[pl] ? (k, g) => { // chip factory: a hall with a sawtooth roof, rooftop fans, two chimneys with steam, a loading dock
      const fx = fxOf(g);
      k.box(0, 0, 190, 190, 4, 80, '#e8eef2');
      k.box(0, 0, 194, 194, 84, 6, A);
      for (let i = -2; i <= 2; i++) { k.box(i * 36, 0, 26, 186, 90, 18, '#d6dee4'); k.box(i * 36 + 14, 0, 1.5, 176, 93, 11, WN); } // sawtooth roof with a glass front
      k.box(96, 0, 2, 44, 4, 46, DK); // gate
      for (const s of [-1, 1]) k.box(96, s * 62, 1.5, 36, 30, 26, WN); // windows
      k.box(97, 0, 3, 100, 54, 10, A); // sign over the gate
      for (const s of [-1, 1]) { k.box(-30, s * 55, 22, 22, 108, 8, SL); fx.rotor(-30, s * 55, 118, 24, 12, 'cross'); } // roof fans
      for (const s of [-1, 1]) { k.cyl(-80, s * 70, 10, 90, 90, CON); k.cyl(-80, s * 70, 11, 180, 6, A); fx.steam(-80, s * 70, 186, s + 1); } // chimneys with steam
      fx.blink(-80, 70, 192, '#ff3b2a', 1);
      k.box(-98, 0, 14, 120, 4, 56, '#d6dee4'); for (const s of [-1, 0, 1]) { k.box(-106, s * 38, 1.5, 28, 4, 42, DK); k.box(-107, s * 38, 1, 30, 46, 4, '#ffd75a'); } // loading dock: three shutters
      for (let j = -1; j <= 1; j++) k.box(-120 + 6, j * 38 + 2, 14, 16, 4, 15, j % 2 ? '#8a5a3a' : '#4d5a3a'); // crates by the dock
    } : null));
    part('core', [lab[pl], lv], () => { site('lab', lab[pl] ? (k, g) => { // research center: a main hall, a tower with a turning radar, a dome of stacked discs, a water tank
      const fx = fxOf(g);
      k.box(20, 0, 110, 190, 4, 72, SAND); k.box(20, 0, 114, 194, 76, 6, A);
      for (const s of [-2, -1, 0, 1, 2]) { k.box(76, s * 34, 1.5, 18, 34, 24, WN); k.box(76.4, s * 34, 1.2, 22, 31, 2.5, CON); } // windows with sills
      k.box(76, 0, 3, 24, 4, 44, DK); // door
      k.box(-65, -55, 50, 50, 4, 110, '#d3dce3'); k.box(-65, -55, 54, 54, 114, 6, A); k.cyl(-65, -55, 3, 120, 40, SL);
      for (let z = 20; z < 110; z += 22) k.box(-65, -55, 52, 52, z, 2, SL); // floor bands on the tower
      fx.rotor(-65, -55, 156, 44, 1.6, 'arm'); // the radar arm turns
      fx.blink(-65, -55, 164, '#ff3b2a', 0);
      for (let i = 0; i < 4; i++) k.cyl(-60, 55, 46 - i * 10, 4 + i * 16, 16, i % 2 ? '#d6dee4' : '#e8eef2');
      k.cyl(-60, 55, 4, 68, 22, SL); fx.blink(-60, 55, 92, '#ff3b2a', 2);
      k.cyl(60, 78, 16, 4, 40, CON); k.cyl(60, 78, 17, 44, 4, A); k.box(40, 62, 3, 3, 4, 40, SL); // water tank on legs
      k.box(48, -84, 40, 24, 4, 44, DK); k.box(48, -84, 38, 22, 48, 2, A); // equipment shed
      fx.rotor(30, 45, 90, 18, 10, 'cross'); k.box(30, 45, 18, 18, 82, 6, SL); // rooftop fan
    } : null); });
    if (meth[pl]) part('meth', meth[pl], () => site('meth', (k, g) => { // drug lab (Cartel only): the cream-and-brown camper from the desert, a chimney with a hood, a lamp, barrels and a canopy
      const fx = fxOf(g), CREAM = '#e6dcc0', BR = '#7a5a3a', RUST = '#8a4b2a';
      k.box(0, 0, 66, 150, 14, 52, CREAM); k.box(0, 0, 68, 152, 66, 5, '#d4c9aa'); // body and roof
      k.box(0, 0, 68, 152, 36, 7, BR); // brown stripe along the side
      k.box(0, -86, 62, 26, 14, 40, '#d9cfb3'); k.box(0, -99, 56, 4, 30, 18, WN); // cab-over front with a windscreen
      k.box(0, 80, 56, 12, 14, 52, '#cfc4a5'); // rear
      for (const s of [-1, 1]) {
        k.box(s * 34, -10, 2, 34, 40, 20, WN); k.box(s * 34, 38, 2, 22, 40, 20, WN); // windows
        for (const y of [-52, 48]) k.box(s * 33, y, 8, 26, 4, 22, DK); // wheels
      }
      k.box(34, -56, 3, 22, 14, 38, BR); // door
      k.cyl(-14, 20, 7, 71, 46, '#7f8a92'); k.cyl(-14, 20, 11, 113, 5, '#5a656d'); // chimney pipe and hood
      k.cyl(20, -30, 9, 71, 7, DK); k.box(16, 48, 24, 24, 71, 10, '#c9bf9f'); // roof vent and air conditioner
      for (const [x, y, c] of [[-48, 40, RUST], [-52, 56, '#3f6b3a'], [-46, 70, RUST]]) k.cyl(x, y, 9, 4, 22, c); // barrels
      for (const x of [-40, 40]) k.cyl(x, -112, 2, 4, 40, DK); k.box(0, -112, 90, 26, 44, 3, '#b9b19a'); // canopy over the front
      // detail at the level of the other yard buildings (docs/packages/modell-ueberarbeitung.md, W2): running gear, fittings, the cooking place under the canopy, gas and chemicals
      const TYRE = '#1c1c1e', HUB = '#8f8f88', GLASSW = '#bfe0d8', PROP = '#c8ccd0', YEL = '#d8b53a', BLUE = '#2f5f8a';
      for (const s of [-1, 1]) {
        for (const y of [-52, 48]) { k.box(s * 37.4, y, 1.2, 12, 9, 12, HUB); k.box(s * 38.2, y, 0.8, 4, 13, 4, DK); k.box(s * 34, y, 5, 30, 26, 3, '#cfc4a5'); } // hub caps and wheel arches
        k.box(s * 34.4, -10, 0.8, 38, 38.5, 1.6, '#f3ead0'); k.box(s * 34.4, -10, 0.8, 38, 60, 1.6, '#f3ead0'); k.box(s * 34.4, 38, 0.8, 26, 38.5, 1.6, '#f3ead0'); k.box(s * 34.4, 38, 0.8, 26, 60, 1.6, '#f3ead0'); // window frames
        k.box(s * 34.6, -19, 0.6, 12, 40.5, 19, '#c7b98e'); k.box(s * 34.6, 44, 0.6, 9, 40.5, 19, '#c7b98e'); // drawn curtains
        k.box(s * 34.2, 0, 1, 150, 16, 2, RUST); k.box(s * 34.3, 62, 0.8, 16, 20, 9, RUST); // rust along the sill and a rust patch
        k.box(s * 30, -100.5, 5, 2, 24, 5, '#f2eac4'); k.box(s * 30, 86.5, 5, 2, 30, 6, '#8e2a20'); // headlamps and tail lights
        k.box(s * 20, 0, 3, 140, 9, 4, DK); // frame rails under the body
      }
      k.box(0, -101, 66, 4, 12, 6, '#8f8f88'); k.box(0, 87, 62, 4, 12, 6, '#8f8f88'); k.box(0, 89.4, 16, 1, 20, 7, '#e8e4d4'); // bumpers and number plate
      k.box(35.8, -47, 1.2, 3, 32, 2, DK); k.box(40, -56, 8, 20, 8, 3, '#8f8f88'); k.box(46, -56, 6, 18, 3, 3, '#8f8f88'); // door handle, two steps
      k.box(35.6, -56, 0.8, 12, 38, 11, WN); k.box(0, -99.6, 1.5, 4, 30, 18, '#d9cfb3'); // door window, windscreen post
      for (const y of [-60, -20, 20, 60]) k.box(0, y, 60, 2.5, 71, 2, '#a89f84'); for (const x of [-27, 27]) k.box(x, 0, 2.5, 124, 72.5, 2, '#a89f84'); // roof rack
      for (const y of [-58, -44]) { k.cyl(22, y, 6, 74.5, 16, PROP); k.cyl(22, y, 3, 90.5, 3, DK); } k.box(22, -51, 3, 20, 82, 2, DK); // two propane bottles strapped on the rack
      k.box(-22, -56, 18, 26, 74.5, 9, BLUE); k.box(-22, -56, 19, 27, 83.5, 1.5, '#e8e4d4'); k.box(-20, -24, 16, 22, 74.5, 7, '#6b512c'); // plastic drum container and a crate on the rack
      k.cyl(-14, 20, 9, 71, 4, DK); for (const z of [84, 98]) k.cyl(-14, 20, 7.8, z, 2, '#5a656d'); k.box(-14, 31, 1.5, 22, 96, 1.5, DK); k.box(-14, 42, 1.5, 1.5, 71, 26, DK); // chimney collar, clamps and a stay
      for (let z = 20; z <= 62; z += 7) k.box(26, 86.6, 14, 1.2, z, 1.2, '#8f8f88'); for (const x of [19, 33]) k.box(x, 86.6, 1.2, 1.2, 14, 54, '#8f8f88'); // ladder at the rear
      k.cyl(-30, 60, 7, 71, 1.5, '#d9dcd8'); k.cyl(-30, 60, 1.2, 71, 8, DK); // small dish on the roof
      // under the canopy: the cooking table with glassware, a burner, crates and chairs
      k.box(0, -118, 44, 14, 18, 2, '#8a6a3c'); for (const [x, y] of [[-20, -123], [20, -123], [-20, -113], [20, -113]]) k.box(x, y, 2, 2, 4, 14, '#6b512c'); // table
      k.cyl(-12, -118, 4, 20, 7, GLASSW); k.cyl(-12, -118, 1.4, 27, 5, GLASSW); k.cyl(-2, -120, 3, 20, 5, '#9fd0e8'); k.cyl(-2, -120, 1.1, 25, 6, '#9fd0e8'); k.cyl(8, -116, 2.4, 20, 10, GLASSW); // flasks and a cylinder
      k.box(15, -119, 8, 8, 20, 3, DK); k.cyl(15, -119, 3, 23, 5, '#b7bcc0'); k.box(-6, -116, 12, 1.2, 26, 1.2, PROP); // burner with a pot, a glass tube between the flasks
      k.cyl(30, -116, 5, 4, 16, PROP); k.cyl(30, -116, 2, 20, 3, DK); k.box(24, -117, 10, 1.4, 16, 1.4, '#2a2a2a'); // gas bottle with its hose to the burner
      for (const x of [-34, 36]) { k.box(x, -121, 10, 10, 4, 9, '#d9d6c8'); k.box(x * 1.14, -121, 1.6, 10, 13, 10, '#d9d6c8'); } // two plastic chairs
      k.box(0, -112, 92, 28, 46.5, 1, BR); for (const x of [-40, 40]) k.box(x, -105, 2, 14, 43, 2, DK); // canopy edge strip and its struts to the camper
      // the chemicals: more drums with lids and bands, canisters, sacks, a generator with its cable, a waste pit
      for (const [x, y, c] of [[-48, 40, RUST], [-52, 56, '#3f6b3a'], [-46, 70, RUST]]) { k.cyl(x, y, 9.4, 25.5, 1.2, DK); k.cyl(x, y, 9.3, 11, 1.2, DK); k.cyl(x, y, 9.3, 18, 1.2, DK); } // lids and bands of the barrels
      for (const [x, y, c] of [[-62, 26, BLUE], [-66, 44, BLUE], [-64, 84, YEL]]) { k.cyl(x, y, 8, 4, 20, c); k.cyl(x, y, 8.3, 23, 1.2, DK); }
      k.cyl(-50, 92, 9, 4, 10, RUST); k.box(-50, 96, 12, 5, 4, 1.4, '#55602c'); // a tipped half drum and the spill beside it
      for (const [x, y] of [[-48, 10], [-56, 4], [-50, -2]]) { k.box(x, y, 7, 5, 4, 10, YEL); k.box(x, y, 3, 2, 14, 2, DK); } // canisters
      for (const [x, y, z] of [[52, 30, 4], [52, 44, 4], [53, 37, 10]]) k.box(x, y, 12, 13, z, 6, '#c9bf9f'); // sacks
      k.box(54, 70, 18, 26, 4, 14, '#3f6b3a'); k.box(54, 70, 20, 28, 18, 2, DK); k.cyl(54, 62, 2, 20, 8, DK); k.box(45.5, 70, 1.2, 14, 9, 6, DK); k.box(40, 70, 10, 1.6, 4, 1.6, '#2a2a2a'); // generator with exhaust, panel and cable
      k.box(60, -30, 22, 30, 4, 1.2, '#55602c'); k.box(60, -30, 26, 34, 4, 0.6, '#8f8a72'); // stained ground where the waste goes
      k.box(-36.4, -70, 1.2, 14, 30, 16, '#d8b53a'); k.box(-37.2, -70, 0.6, 3, 34, 9, DK); // warning sign on the wall
      fx.blink(-14, 20, 125, '#b8e03a', tm + 1.3);
      const lv = meth[pl] === true ? 1 : meth[pl]; // level of the drug lab (1 camper, 2 adds a container lab with a still, 3 a reaction tower and a crystal vault)
      const CRY = '#8fe3ff', CRY_D = '#3fa8d8', STEEL = '#8a949b', CONT = '#e9e4d2';
      if (lv >= 2) { // a white container lab on the right, linked by pipes; three steel vats with glass domes on the left, crates of finished shards
        k.box(96, -50, 34, 100, 3, 36, CONT); k.box(96, -50, 36, 102, 39, 3, '#cfc9b4'); // container and its roof
        for (let i = 0; i < 5; i++) k.box(79, -86 + i * 22, 1.4, 12, 18, 12, WN); // windows with blue light behind
        for (let i = 0; i < 4; i++) k.box(96, -96 + i * 28, 36, 2, 3, 36, '#b5af9a'); // ribs of the container
        k.box(112, -50, 1.4, 26, 3, 30, DK); k.box(112.8, -50, 0.8, 22, 6, 24, STEEL); // a door
        k.cyl(96, -2, 7, 39, 22, STEEL); k.cyl(96, -2, 9, 61, 3, DK); fx.steam?.(96, -2, 66, tm + 0.7); // a still on its roof with a vent
        for (const y of [-80, -30]) { k.cyl(88, y, 6, 42, 8, '#9fd0e8'); k.cyl(88, y, 4, 50, 3, CRY); } // glass domes
        k.box(70, -50, 30, 2.4, 20, 2.4, STEEL); k.box(56, -50, 2.4, 40, 20, 2.4, STEEL); // pipes to the camper
        for (const y of [-86, -64, -42]) { k.cyl(-100, y, 12, 3, 40, STEEL); k.cyl(-100, y, 10, 43, 3, DK); k.cyl(-100, y, 7, 46, 8, '#9fd0e8'); k.cyl(-100, y, 12.4, 18, 1.4, DK); k.cyl(-100, y, 12.4, 32, 1.4, DK); } // vats
        k.box(-100, -20, 4, 80, 14, 3, STEEL); // a pipe along the vats
        for (let i = 0; i < 3; i++) k.box(96, 22 + i * 12, 14, 10, 3 + (i % 2) * 8, 8, '#8a6a3c'); // crates with the shards
        for (let i = 0; i < 3; i++) k.cyl(96, 22 + i * 12, 2.4, 11 + (i % 2) * 8, 5, CRY); // a shard on each
      }
      if (lv >= 3) { // the reaction tower with blue windows and a glowing crystal on its crown, a vault with a guard post
        k.cyl(-96, 40, 26, 3, 120, '#aab3b9'); for (const z of [30, 58, 86, 112]) k.cyl(-96, 40, 27, z, 3, DK); // tower and its rings
        for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; k.box(-96 + Math.cos(a) * 26.6, 40 + Math.sin(a) * 26.6, 1.4, 5, 52, 26, CRY_D); } // lit window strips
        k.cyl(-96, 40, 22, 123, 4, DK);
        k.cyl(-96, 40, 4, 127, 7, CRY_D); k.cyl(-96, 40, 8, 134, 8, CRY); k.cyl(-96, 40, 11, 142, 10, CRY); k.cyl(-96, 40, 7, 152, 8, CRY); k.cyl(-96, 40, 3, 160, 8, '#d8f6ff'); // the crystal
        fx.blink(-96, 40, 172, '#8fe3ff', tm + 2.1); fx.blink(-96, 40, 130, '#8fe3ff', tm + 0.4);
        k.box(96, 52, 40, 60, 3, 44, '#9aa4aa'); k.box(96, 52, 42, 62, 47, 3, DK); k.box(116.4, 52, 1.4, 26, 3, 32, DK); // the vault
        for (let i = 0; i < 3; i++) k.box(96, 30 + i * 22, 40, 1.6, 3, 44, '#7a848a');
        k.box(120, 90, 4, 4, 3, 60, STEEL); k.box(120, 90, 22, 22, 63, 3, DK); k.box(120, 90, 20, 20, 66, 12, '#9aa4aa'); fx.blink(120, 90, 82, '#ff3b2a', tm); // guard tower with a lamp
        for (const y of [-6, 14]) k.box(110, y, 1.6, 18, 6, 6, '#c9bf9f'); // sandbags
      }
    }));
    part('sat', [sat[pl], lv], () => site('sat', sat[pl] ? (k, g) => { // satellite station: a radio telescope - truss pedestal with stairs, a yoke, a big tilted dish with a ribbed back and a feed on four legs
      const WH = '#eef2f5', v = (x, y, z) => new THREE.Vector3(x * S, z * S, y * S);
      const beam = (par, a, b, t, col) => { // a square bar from a to b (vectors in the parent's space)
        const m = new THREE.Mesh(BOX, mat(col, false)), d = b.clone().sub(a), len = d.length();
        m.position.copy(a).add(b).multiplyScalar(0.5); m.scale.set(len, t * S, t * S);
        m.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.normalize()); m.castShadow = m.receiveShadow = true; par.add(m); return m;
      };
      k.box(70, 70, 56, 66, 4, 30, SAND); k.box(70, 70, 60, 70, 34, 4, A); // control hut
      for (const [x, y] of [[-40, -40], [40, -40], [40, 40], [-40, 40]]) { k.box(x, y, 16, 16, 4, 6, CON); beam(g, v(x, y, 10), v(x * 0.3, y * 0.3, 52), 4, WH); } // four feet, legs leaning in
      for (const [a, b] of [[[-40, -40], [40, -40]], [[40, -40], [40, 40]], [[40, 40], [-40, 40]], [[-40, 40], [-40, -40]]]) beam(g, v(a[0], a[1], 12), v(b[0], b[1], 12), 3, WH); // ground ring
      k.box(0, 0, 30, 30, 50, 6, WH); k.box(0, 0, 22, 22, 56, 54, WH); k.box(0, 0, 34, 34, 108, 5, A); // the column and its turntable
      for (let i = 0; i < 4; i++) beam(g, v(16, -12 + (i % 2) * 24, 58 + i * 12), v(16, 12 - (i % 2) * 24, 70 + i * 12), 2, SL); // zigzag stairs up the side
      for (const s2 of [-1, 1]) { k.box(-2, s2 * 20, 16, 6, 112, 40, WH); } // the yoke
      const az = new THREE.Group(); az.position.copy(v(0, 0, 146)); az.rotation.y = 0.55; // turned a little to the side; it swings while the GNSS licence is on, so it is not baked
      movers.push({ kind: 'dish', g, team: pl, x: 0, y: 0, az });
      { const fx = fxOf(g); // a beacon on the column, a mast with a light, cable runs to the hut
        fx.blink(0, 0, 118, '#ff3b2a', tm); k.cyl(100, 30, 2, 4, 76, SL); fx.blink(100, 30, 82, '#ff3b2a', tm + 1); k.box(36, 55, 60, 3, 4, 2, DK); k.box(70, 45, 3, 28, 4, 2, DK);
        k.box(70, 70, 1.2, 14, 14, 10, WN); k.box(70, 70, 14, 1.2, 14, 10, WN); }
      const el = new THREE.Group(); el.rotation.z = 0.85; az.add(el); // tilted up towards the sky (dish opens along +y of el, leaning forward)
      el.rotation.order = 'YXZ';
      const R = 92, D = 32, pts = []; for (let i = 0; i <= 14; i++) { const r = (i / 14) * R; pts.push(new THREE.Vector2(Math.max(r, 0.5) * S, (D * (r / R) ** 2 + 12) * S)); }
      const dish = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), mat(WH, false)); dish.castShadow = dish.receiveShadow = true; el.add(dish);
      const back = new THREE.Mesh(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p.x, p.y - 0.8 * S)).reverse(), 40), mat(CON, false)); el.add(back); // the underside (the lathe shows one side only)
      const rim = new THREE.Mesh(new THREE.TorusGeometry(R * S, 1.6 * S, 6, 48), mat(A, false)); rim.rotation.x = Math.PI / 2; rim.position.y = (D + 12) * S; el.add(rim);
      const L = (x, y, z) => new THREE.Vector3(x * S, y * S, z * S); // el space: y = along the dish axis
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, c = Math.cos(a), s3 = Math.sin(a); beam(el, L(0, -8, 0), L(c * R * 0.97, D + 8, s3 * R * 0.97), 2.2, CON); beam(el, L(c * 30, 0, s3 * 30), L(c * R * 0.6, D * 0.36 + 7, s3 * R * 0.6), 1.6, CON); } // back truss
      const hub = new THREE.Mesh(BOX, mat(WH, false)); hub.scale.set(34 * S, 22 * S, 34 * S); hub.position.y = -4 * S; el.add(hub);
      for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4; beam(el, L(Math.cos(a) * R * 0.82, D * 0.67 + 12, Math.sin(a) * R * 0.82), L(0, 120, 0), 2.4, WH); } // the four feed legs
      const feed = new THREE.Mesh(BOX, mat(DK, false)); feed.scale.set(12 * S, 14 * S, 12 * S); feed.position.y = 124 * S; el.add(feed);
    } : null));
    // the weapons factory and the airfield at the back, each with its road to the barracks
    const mustBuild = WORKS_FACTIONS.includes(facs[pl] ?? ''); // the works show only once they have been bought; Cartel and Rebels have their own improvised ones (base-works-alt.js)
    const altOf = (key) => (key === 'factory' ? ALT_FACTORY : ALT_AIRFIELD)[facs[pl] ?? ''];
    for (const [key, make] of [['factory', buildFactory], ['airfield', buildAirfield]]) {
      if (mustBuild && !(key === 'factory' ? fact?.[pl] > 0 : airB?.[pl])) continue;
      const { back, side } = (duo ? WORKS_DUO : WORKS)[key];
      part(key, [fact?.[pl], airB?.[pl]], () => add(-back / Q, lane(side) / Q, (k, g) => {
        g.scale.setScalar(duo ? YS * 0.8 : YS);
        (altOf(key) ?? make)({ P: parts(S), g, A, tm, S, mat, fx: fxOf(g), lv: Math.max(1, fact?.[pl] ?? 0), fac: facs[pl] });
      }));
    }
    // the head quarters of the faction (base-hq.js), between the yard and the factory; AURORA has none yet
    if (facs[pl]) part('hq', '', () => add(-HQ.back / Q, lane(HQ.side) / Q, (k, g) => {
      g.scale.setScalar(YS);
      buildHq(facs[pl], { P: parts(S), g, A, tm, S, mat, fx: fxOf(g), machine: (make) => movers.push({ kind: 'fn', g, team: pl, make }) });
    }));
    // roads and paths between the buildings (each faction its own paving), the Cartel boss's road included, and the scenery of the open ground
    part('roads', air[pl], () => drawRoads(facs[pl], { add, kit, lane, duo, air: air[pl] || 0 }));
    part('scenery', '', () => sceneryOf(facs[pl], { add, lane, duo, A, tm, S, mat, fxOf }));
    part('life', '', () => lifeOf(facs[pl], { add, lane, duo, enemy: tm !== ME, size: SZ, machine: (g, make) => movers.push({ kind: 'fn', g, team: pl, make }) })); // the people who move (base-life.js)
    // the landing places of the bombers: one stands from the start, each upgrade of the airfield adds one
    part('pads', [air[pl], airB?.[pl]], () => { for (let i = 0; i <= (air[pl] || 0) && !(mustBuild && !airB?.[pl]) && !altOf('airfield'); i++) {
      const { back, side } = AIRFIELD.pads[i];
      add(-back / Q, lane(side) / Q, (k, g) => { g.scale.setScalar(SZ); buildPad({ P: parts(S), g, A, i, mat, fx: fxOf(g) }); });
    } });
    part('fence', '', () => {
    if (duo && pl > 1) for (let u = 330; u < BASE_DEPTH - 60; u += 26) add(-u / Q, 0, (k) => { k.box(0, 0, 2.4, 2.4, 0, 13, '#6f6a5c'); k.box(0, 0, 26 / Q, 0.7, 11, 0.8, '#8c8674'); k.box(0, 0, 26 / Q, 0.7, 6, 0.8, '#8c8674'); }); // the fence between the partners
    if (pl > 1) return;
    // ground fence: posts and two wires (groundBase)
    const HL = (FHOMES ? Math.max(END, PLACE.yard) : FEND) / Q, back = (BASE_DEPTH - 30) / Q;
    for (let ly = -HL + 2; ly <= HL - 2; ly += 26) add(-back, ly, (k) => { k.box(0, 0, 2, 2, 0, 11, '#7c8a96'); });
    const w = (lx, ly) => [ax + (lx * ca - ly * sa) * Q, ay + (lx * sa + ly * ca) * Q];
    const pts = [];
    for (const z of [6 * Q, 10 * Q]) { const a = w(-back, -HL), b = w(-back, HL); pts.push(f2w(a[0], a[1], z), f2w(b[0], b[1], z)); }
    root.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#5f7a8c', transparent: true, opacity: 0.7 })));
    });
  }
  END = null;
  return ONLY ? used[0] : standUp(used, true);
}
/** Puts sections together to something that stands on the field. keep: the machinery of a section is made once and travels with it (the bases); without, every call makes its own (map-models.js places a building several times). */
function standUp(used, keep) {
  const out = assemble(used), spins = [], all = used.flatMap((c) => c.movers);
  out.traverse((o) => { if (o.userData.rate) spins.push(o); });
  if (!PERF.on) parkUnits(all.filter((p) => p.kind === 'unit'), out);
  const pumps = all.filter((p) => p.kind !== 'unit').map((p) => { // added after baking, so they stay free to move
    if (FX_KINDS.has(p.kind)) return makeFx(p, out);
    if (p.kind === 'fn') { // a building's own machinery (base-*.js): make(group) builds it at the site after baking and returns tick(t, dt, on)
      let made = keep ? p.made : null;
      if (!made) { // once: a section that is kept brings its machinery (and its people) along
        const at = new THREE.Group(); at.position.copy(p.g.position); at.quaternion.copy(p.g.quaternion); at.scale.copy(p.g.scale);
        out.add(at);
        made = { at, tick: p.make(at) }; if (keep) p.made = made;
      }
      out.add(made.at);
      return { kind: 'fn', team: p.team, tick: made.tick };
    }
    const at = new THREE.Group(), part = new THREE.Group();
    at.position.copy(p.g.localToWorld(new THREE.Vector3(p.x * S, 0, p.y * S))); at.quaternion.copy(p.g.quaternion); at.scale.copy(p.g.scale);
    at.add(part); out.add(at);
    if (p.kind === 'dish') { at.position.copy(p.g.position); p.az.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); part.add(p.az); return { ...p, part }; }
    const k = kit(part, false), rod = kit(at, false).box(p.kind === 'pump' ? 42 : 0, 0, 3, 3, 0, 1, '#93a1ad');
    if (p.kind === 'pump') { part.position.y = 46 * S; k.box(0, 0, 88, 8, -4, 8, p.col); k.box(44, 0, 12, 12, -14, 22, p.col); k.box(-44, 0, 18, 18, -14, 16, '#4a5864'); }
    else { k.box(0, 0, 24, 24, -7, 14, p.col); k.box(0, 0, 10, 10, 7, 8, '#4a5864'); }
    return { ...p, part, rod };
  });
  return { root: out, spins, pumps };
}

// ---- small moving parts of the bases: flags, rotors, blinking lights, flames, steam (animated in render3d.js animateBases)
const FX_KINDS = new Set(['flag', 'rotor', 'blink', 'pulse', 'steam']);
const PUFF = new THREE.SphereGeometry(1, 8, 6), LIGHT = new THREE.BoxGeometry(1, 1, 1);
function makeFx(p, out) {
  const at = new THREE.Group();
  at.position.copy(p.g.localToWorld(new THREE.Vector3(p.x * S, p.z * S, p.y * S))); at.quaternion.copy(p.g.quaternion); at.scale.copy(p.g.scale);
  out.add(at);
  if (p.kind === 'flag') { // a cloth on a grid: the wave runs along it, growing towards the free end
    const geo = new THREE.PlaneGeometry(p.len * S, p.hgt * S, 10, 4);
    geo.translate((p.len * S) / 2, (-p.hgt * S) / 2, 0);
    const own = FLAGS.design[p.team], mat = new THREE.MeshLambertMaterial({ color: own ? 0xffffff : p.col, side: THREE.DoubleSide });
    if (own) { // the player's own design (flag-skin.js): the picture of the atlas, cut from the middle to the proportion of this flag
      mat.map = FLAGS.atlas; const [u0, u1, v0, v1] = flagRect(p.team, p.len / p.hgt), uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
    }
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.y = p.dir; mesh.castShadow = true; mesh.userData.flag = true; at.add(mesh); // flag: keeps its colours and the player's design in Flat White
    return { kind: 'flag', mesh, base: geo.attributes.position.array.slice(), phase: p.phase, len: p.len * S, hgt: p.hgt * S };
  }
  if (p.kind === 'rotor') {
    const part = new THREE.Group(), k = kit(part, false), dark = '#2b2b27';
    if (p.shape === 'tail') { k.box(0, 0, 1.5, 1.5, -p.len / 2, p.len, dark); k.box(0, 0, p.len, 1.5, -0.7, 1.4, dark); }
    else if (p.shape === 'arm') { k.box(p.len * 0.25, 0, p.len, 3, 0, 2, '#d9d2c0'); k.box(p.len * 0.7, 0, 3, 8, 0, 8, '#d9d2c0'); k.cyl(0, 0, 4, -2, 4, '#7a7568'); }
    else { k.box(0, 0, p.len, 3, 0, 0.8, dark); k.box(0, 0, 3, p.len, 0, 0.8, dark); k.cyl(0, 0, 3, -1, 3, '#33352a'); }
    at.add(part);
    return { kind: 'rotor', part, rate: p.rate, axis: p.shape === 'tail' ? 'z' : 'y' };
  }
  if (p.kind === 'blink') {
    const mesh = new THREE.Mesh(LIGHT, new THREE.MeshBasicMaterial({ color: p.col2 })); mesh.scale.setScalar(4 * S); at.add(mesh);
    return { kind: 'blink', mesh, phase: p.phase };
  }
  if (p.kind === 'pulse') { // a flame: scales in height
    const geo = new THREE.BoxGeometry(p.wd * S, p.hgt * S, p.wd * S); geo.translate(0, (p.hgt * S) / 2, 0);
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: p.col2, transparent: true, opacity: 0.85 })); at.add(mesh);
    return { kind: 'pulse', mesh, phase: p.phase };
  }
  const puffs = [0, 1, 2].map(() => { const m = new THREE.Mesh(PUFF, new THREE.MeshLambertMaterial({ color: '#f4efe4', transparent: true, opacity: 0.5, depthWrite: false })); at.add(m); return m; });
  return { kind: 'steam', puffs, phase: p.phase };
}

/** A figure of rigid parts as one skinned mesh per material: the parts keep moving as before and serve as its bones, but are no longer
 *  drawn themselves (layer 31, which the camera does not show). */
const SKINS = new Map();
export function skinify(root) {
  const by = new Map();
  root.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh && !o.userData.solo) (by.get(o.material) || by.set(o.material, []).get(o.material)).push(o); });
  for (const [m, parts] of by) {
    if (parts.length < 2) continue;
    const geos = parts.map((p, i) => {
      const g = p.geometry.clone(), n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
      for (let v = 0; v < n; v++) { si[v * 4] = i; sw[v * 4] = 1; }
      g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
      return g;
    });
    const shared = parts.every((p) => p.geometry.userData.tf) ? parts.map((p) => p.geometry.id).join() : null; // Terra Firma's parts are computed once: so is the body made of them
    let geo = shared && SKINS.get(shared);
    if (!geo) {
      geo = mergeGeometries(geos, false);
      if (geo && shared) { // and a plain body without the small things, for a man who is not close (render3d.js takes it)
        const low = mergeGeometries(parts.map((p, i) => {
          const g = p.geometry.userData.lite.clone(), n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
          for (let v = 0; v < n; v++) { si[v * 4] = i; sw[v * 4] = 1; }
          g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
          return g;
        }), false);
        geo.dispose = () => {}; low.dispose = () => {}; geo.userData.near = geo; geo.userData.plain = low; low.userData = geo.userData;
        SKINS.set(shared, geo);
      }
    }
    if (!geo) continue;
    const mesh = forKind(new THREE.SkinnedMesh(geo, m), 'skin');
    mesh.bind(new THREE.Skeleton(parts, parts.map(() => new THREE.Matrix4())), new THREE.Matrix4());
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.15, 0), 0.6);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.parts = parts;
    root.add(mesh);
    for (const p of parts) { p.layers.set(31); p.userData.bone = 1; } // bone: far-cost.js must not bring it back into the picture
  }
}

// Merge every static mesh per material to keep the draw calls low (meshes marked dyn stay apart). Two halves, so that a base can be kept in
// sections: bakePart merges one section, assemble puts sections together (copying ready shapes, which is cheap). `drop` takes the merged
// meshes out of the tree; the groups they stood in stay, the moving parts are placed by them.
/** May this material share one drawing with others that differ from it in colour only? (the plain colours of mat()) */
/** (02.01.2027) The step of unit-skin.js counts as plain: mat('vc') wears the very same one and reads the colour from the corner. Since V818 every colour of mat() has it, and asked only for "no hook
 *  of its own" this let nothing through any more: a base fell apart into one drawing per colour again, unseen, because it looks the same. test/base-draws.test.ts */
const unhooked = (m) => !Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile') || (skinned(m) && !m.userData.usSoft && (skinless(m) ?? THREE.Material.prototype.onBeforeCompile) === THREE.Material.prototype.onBeforeCompile);
const plain = (m) => m.isMeshLambertMaterial && !m.vertexColors && !m.transparent && m.opacity === 1 && !m.map && !m.emissiveMap && !m.alphaTest && !m.flatShading && m.side === THREE.FrontSide && m.emissive.getHex() === 0 && unhooked(m);
/** list: [material, geometry]. ONE geometry of them all, the colour of each material written to the corners of its parts: a section of a base is one
 *  drawing instead of one per colour (a base was 560 drawings, and as many again for its shadow). userData.runs: [first corner, corners, colour name] for hq-base.js. */
function fuse(list) {
  let n = 0, ni = 0; for (const [, g] of list) { n += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Uint16Array(n * 3), I = n > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), runs = [];
  let at = 0, ai = 0, last = null;
  for (const [m, g] of list) {
    const c = g.attributes.position.count, r = Math.round(m.color.r * 65535), gr = Math.round(m.color.g * 65535), bl = Math.round(m.color.b * 65535);
    P.set(g.attributes.position.array, at * 3); N.set(g.attributes.normal.array, at * 3);
    for (let i = at * 3, e = (at + c) * 3; i < e; i += 3) { C[i] = r; C[i + 1] = gr; C[i + 2] = bl; }
    if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i++) I[ai++] = a[i] + at; } else for (let i = 0; i < c; i++) I[ai++] = at + i;
    if (last && last[3] === m) last[1] += c; else runs.push(last = [at, c, String(m.userData.src || '#' + m.color.getHexString()), m]);
    at += c;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out.setAttribute('color', new THREE.BufferAttribute(C, 3, true)); out.setIndex(new THREE.BufferAttribute(I, 1));
  out.userData.runs = runs.map((q) => q.slice(0, 3));
  return out;
}
function bakePart(root, drop, one = false) {
  root.updateMatrixWorld(true);
  const groups = new Map(), keep = [], lines = [], done = [], mix = [];
  root.traverse((o) => {
    if (o.isLineSegments) lines.push(o);
    if (!o.isMesh) return;
    if (o.userData.dyn) { keep.push(o); return; }
    const g = new THREE.BufferGeometry().copy(o.geometry); // not o.geometry.clone(): for Box/Sphere/Cylinder... that builds a whole default shape first and overwrites it (about 0.5 s over the first match)
    g.applyMatrix4(o.matrixWorld);
    (groups.get(o.material) || groups.set(o.material, []).get(o.material)).push(g);
    done.push(o);
  });
  if (one) for (const [m, gs] of groups) if (plain(m) && gs.every((g) => g.attributes.normal && g.attributes.position.array instanceof Float32Array && g.attributes.normal.array instanceof Float32Array && !g.attributes.position.isInterleavedBufferAttribute && !g.attributes.normal.isInterleavedBufferAttribute)) { for (const g of gs) mix.push([m, g]); groups.delete(m); }
  for (const [m, gs] of groups) groups.set(m, mergeGeometries(gs, false));
  if (drop) for (const o of done) if (!o.children.length) o.removeFromParent();
  return { groups, keep, lines, fused: mix.length ? fuse(mix) : null };
}
function assemble(sections) {
  const all = new Map();
  for (const s of sections) for (const [m, g] of s.groups) (all.get(m) || all.set(m, []).get(m)).push(g);
  const out = new THREE.Group();
  for (const [m, gs] of all) {
    const mesh = new THREE.Mesh(mergeGeometries(gs, false), m); // always a copy: the base that is taken down frees its shapes, the sections keep theirs
    mesh.castShadow = mesh.receiveShadow = true;
    out.add(mesh);
  }
  for (const s of sections) if (s.fused) { // the plain colours of a section: one drawing (fuse)
    const mesh = new THREE.Mesh(s.fused.userData.kept ? s.fused : s.fused.clone(), mat('vc'));
    mesh.castShadow = mesh.receiveShadow = true;
    out.add(mesh);
  }
  for (const s of sections) for (const o of s.lines) out.add(o.clone());
  for (const s of sections) for (const m of s.keep) { // moving parts get a pivot at their place; the mesh turns inside it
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
export function bake(root) { return assemble([bakePart(root)]); }
