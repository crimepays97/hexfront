// Hexfront three.js renderer: the battlefield as a model on a table in the desert.
// The rectangular battlefield (W x H field units, exactly as before) sits on the island. Game logic stays in game.js; this file only
// draws the state it is handed and answers questions about the camera (picking, projection).
import { createRacketFx, knock, shiftOf } from './racket-fx.js';
import { PERF, FLOOR_GLOW, HQ, BLOOD } from './perf.js';
import { DAY_AIR, SKYU, hazeOf, lightAt, setSky } from './day-cycle.js'; // the hour of the day
import { leaving } from './leave-guard.js';
import { REAL } from './real.js'; // the column of smoke of a fire comes from real-fx.js (burn) while REAL is on
import { WIND } from './world-plants.js'; // the one wind: the smoke of fires and wrecks drifts with it (Ben 19.12.2026)
import { hqSet, hqReady, hqWanted } from './hq-tex.js';
import { hqFxAttach, hqFxSet, hqFxFrame } from './hq-fx/index.js'; // picture effects of the high-quality mode (docs/packages/aaa-grafik.md)
import { makeGrade } from './hq-fx/grade.js'; // colour grading "Dusk": its own switch, not bound to the high-quality mode
import { hqBases } from './hq-base.js';
import * as THREE from 'three';
import { fogFrag, fogGlide, lowFrag, lowVert, LOW, LOW_FAST, mistTexture, MIST, MIST_LIT } from './fog-veil.js';
import { onePass } from './one-pass.js';
import { trimFar, lookFrom, inSight } from './far-cost.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { sharpenPass } from './sharpen.js';
import { createSimView } from './sim-view.js';
import { createFlatView, FLAT_LOOK } from './flat-view.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UNITS as U, statsOf, Q, ART_FA, BODY } from './sim.js';
import { RT } from './rt.js';
import { FH, FW as W, FEND, FSHAPE, FBASE, baseField, halfAt, homeY } from './field-view.js';
import { skinOf, FORT_CARDS } from './rt-cards.js';
import { WIRE } from './wire.js';
import { isWall, wallIndex, wallLook, wallLinks, DIRS as WDIR } from './wall.js';
import { createPlots } from './plot-lines.js';
import { createRadarFx } from './radar-fx.js';
import { createLevelFx, levelPop } from './level-fx.js';
let H = FH; // its width: set by sizeField() when the view is built (two against two is wider, field-view.js)
import { current, onChange, zoneTint } from './colors.js';
import { skin, onSkin } from './skin.js';
import { createFinales } from './finale-scenes.js';
import { DESERT, DETAIL, detailize, mkbgDesert, paintGroundDesert, buildDesert, skyTexture } from './desert3d.js';
import { quickMatrices } from './quick-matrices.js';
import { buildCity, paintTown } from './city3d.js';
import { createOutpostRiver } from './outpost-river.js';
import { dressOutpost } from './outpost-map.js';
import { forceScenery } from './map-theme.js';
import { simEdge } from './sim-edge.js'; // the land runs out into a grid
import { LOOK2050, mkbg2050, paintGround2050, paintTown2050, paintMap2050, build2050Land } from './world-2050.js'; // the scenery style 2050
import { LOOK_OUTPOST, mkbgOutpost, paintGroundOutpost, paintTownOutpost, paintMapOutpost, buildOutpostLand } from './world-outpost.js'; // the scenery style Outpost
import { createMapScene } from './map-view3d.js';
import { GROUND_ORDER } from './ground-paint.js';
import { createPostLook } from './outpost-look.js';
import { LOOK_OST, OST, buildOstLand, ostTick, ostUse, createOstFx, ostPrepare, ostReady } from './ost-world.js';
import { createPost } from './ost/post.js';
import { skyEnv } from './ost/tex.js'; // the world Ost of the map Vostokgorod
import { glowUnit, glowSet, glowGround } from './team-glow.js'; // units shimmer in the colour of their side
import { groundTone } from './scene-tone.js';
const DEAD_THINGS = new Set(['wire', 'tun', 'tux', 'tex', 'bun', 'wrb']); // no shimmer: they are no men and no machines
import { recruitLook } from './recruit-house.js';
import { isFlat, MAP, roofLift, wallTop, unitGrow } from './map-theme.js'; // which surroundings the field wears (chosen at random for every match, picture only)
import { TERRA_LOOK, mkbgTerra, paintGroundTerra, paintTownTerra, buildTerra } from './world-terra.js';
import { createStrikeFx } from './strike-fx.js';
import { createCrateFx } from './crate-fx.js';
import { createGunshipFx } from './gunship-fx.js';
import { createNukeFx } from './nuke-fx.js';
import { nukeLight } from './nuke-light.js'; // what the blast does to the light of the map
import { createFalloutFx } from './fallout-fx.js';
import { createBombFx } from './bomb-fx.js';
import { createMolotovFx } from './molotov-fx.js';
import { createHealFx } from './heal-fx.js'; // the beams of the ambulance
import { attachFlames, flamesBegin, flamesEnd, flamesSetHq, flameFire, flamePuff } from './flame-kit.js'; // one flame look for every fire (docs/packages/aaa-grafik/feuer.md)
import { createRocketFx } from './rocket-fx.js';
import { GUN_LENGTH } from './model-heli.js';
import { heliSway, HELIS } from './heli-sway.js';
import { CENTRE, planeLift, notePlane, forgetPlane, planeZ, planeNear } from './plane-height.js';
import { tyreTracks } from './tyre-tracks.js';
import { headlights, lampsAt } from './headlights.js';
import { footTracks } from './foot-tracks.js';
import { cloudShade } from './cloud-shade.js';
import { hqGround } from './hq-ground.js';
import { reliefTick, reliefOff } from './relief.js';
import { createShotFx } from './shot-fx.js';
import { createTunnelView } from './tunnel-view.js';
import { buildWorkerShow, createYardCrew } from './yard-crew.js';
import { buildSite } from './site-model.js';
import { createTankShells } from './tank-shells.js';
const MANNED = new Set(['mg', 'pak', 'flak', 'mor', 'mgx']); // fortifications with a crew: it wears its faction's standard man (CREW in model-soldier.js)
import { createYardLife } from './yard-life.js';
import { createRoom } from './stage-room.js';
import { makeDebris } from './debris-fx.js';
import { createEmpFx } from './emp-fx.js';
import { createTacNewFx } from './tac-new-fx.js';
import { fallWrecks, AIR } from './wreck-fall.js';
import { makeDeaths, DEATHS } from './death-fx.js';
import { bakeWreck, freeOwned } from './wreck-bake.js';
import { poseDeath } from './soldier-death.js';
import { animateBases } from './base-anim.js';
import { GATE_CARS, LIFE_VIEW } from './base-life.js';
import { SKIN_ROLL } from './model-soldier.js';
/** How a machine lies on a slope (Bene 01.01.2027: "wheels and feet need to interact with the ground below them"). Field units, radians; chosen by the AI. */
const SLOPE = { len: 26, wide: 15, most: 0.7, spring: 7 };
/** How deep running gear sinks into the ground, in model units (a road wheel is about 10 high): standing and driving. Looks only; chosen by the AI. */
const SINK = { still: 0.5, move: 1.7 };
import { terrainH, setFlatSide, getFlatSide, getRelief, groundHit } from './terrain.js';
import { hugDisc, hugLine } from './ground-ring.js';
import { onFlags } from './flag-skin.js';
import { createFarBatch } from './far-batch.js';
import { buildWorker, buildWreck, HAS_WRECK, WS, f2w, buildUnit, poseUnit, buildBasesCached, BASE_DEPTH } from './models3d.js';
import { skinCopy } from './unit-skin.js';
import { killFeed } from './tug-combo-hud.js';

// The island has the shape of the field plus a margin: a rounded rectangle, or what the map says (field-view.js: FSHAPE). Change W / H in sim.js and the island follows.
const PAD = 90, OX = -BASE_DEPTH, OY = -PAD; let GW, GH; // room for the building modules behind both bases // margin around the field (field units), ground texture size
let TS; // ground texture resolution: pixels per field unit (kept apart from field units; the floor must stay below 8192 px wide)
let TW, TH;
let HX, HZ; // island half sizes in world units (WS = 0.01)
let RC; // corner radius
/** Half width of the table at field x, the margin included. A shaped table is rounded at its two ends only. */
function tableHalf(x) {
  if (!FSHAPE) return H / 2 + PAD;
  const c = FSHAPE.corner, d = Math.max(0, Math.min(x - OX, W + BASE_DEPTH - x));
  return halfAt(x) + PAD - (d < c ? c - Math.sqrt(c * c - (c - d) * (c - d)) : 0);
}
/** The ground of the island as a grid (one cell a field unit hundred), corners pulled onto the rounded outline, lifted by the relief (terrain.js). The texture mapping is the one of the flat shape. */
function groundGeometry(fine = 1) { // fine 2: a point every 50 field units, the grid of the heights of a map (map-height.js); the cells are cut the same way as there
  const nx = Math.round(2 * HX * fine), rows = [], pos = [], uv = [], idx = [];
  if (fine === 1) for (let j = 0, n = Math.round(2 * HZ); j <= n; j++) rows.push(-HZ + (2 * HZ * j) / n);
  else { rows.push(-HZ); for (let y = H + 50; y >= -50; y -= 50) rows.push((H / 2 - y) * WS); rows.push(HZ); } // exactly on the points of the heights (the rim of PAD is no multiple of 50): else the ground stands above the roads here and there
  const nz = rows.length - 1;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    let px = -HX + (2 * HX * i) / nx, py = rows[j];
    const ax = Math.abs(px), az = Math.abs(py), qx = ax - (HX - RC), qz = az - (HZ - RC);
    if (FSHAPE) py *= (tableHalf(px / WS + W / 2) * WS) / HZ; // every column as wide as the table is there
    else if (qx > 0 && qz > 0) { const d = Math.hypot(qx, qz); if (d > RC) { const s = RC / d; px = Math.sign(px) * (HX - RC + qx * s); py = Math.sign(py) * (HZ - RC + qz * s); } }
    pos.push(px, py, terrainH(px / WS + W / 2, -py / WS + H / 2) * WS);
    uv.push((px + HX) / (2 * HX), (py + HZ) / (2 * HZ));
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, b, d, a, d, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
let render3dLast = 0;
function outline(sx = 1, n = 12) { // closed outline of the island as [x, z] points, counter-clockwise from above
  const o = [], x = HX * sx, z = HZ * sx, c = RC * sx;
  if (FSHAPE) { // the shaped table: fine steps round its corners, coarse ones in between
    const r = FSHAPE.corner, end = W + BASE_DEPTH, xs = [], bend = (i) => r * (1 - Math.cos((i / n) * (Math.PI / 2)));
    for (let i = 0; i <= n; i++) xs.push(OX + bend(i));
    for (let fx = OX + r + 400; fx < end - r; fx += 400) xs.push(fx);
    for (let i = n; i >= 0; i--) xs.push(end - bend(i));
    const pt = (fx, s) => [(fx - W / 2) * 0.01 * sx, s * tableHalf(fx) * 0.01 * sx];
    return [...[...xs].reverse().map((fx) => pt(fx, 1)), ...xs.map((fx) => pt(fx, -1))];
  }
  for (const [cx, cz, a0] of [[x - c, z - c, 0], [-x + c, z - c, 0.5], [-x + c, -z + c, 1], [x - c, -z + c, 1.5]])
    for (let i = 0; i <= n; i++) { const a = (a0 + (i / n) * 0.5) * Math.PI; o.push([cx + Math.cos(a) * c, cz + Math.sin(a) * c]); }
  return o;
}
function loft(pts, levels, jitter = 0, seed = 7) { // open band around the outline; levels = [{ y, s }] (s scales the outline); jitter roughens all but the first level
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pos = [], idx = [], N = pts.length;
  levels.forEach((lv, j) => pts.forEach(([x, z]) => { const k = j && jitter ? 1 + (rnd() - 0.5) * jitter : 1; pos.push(x * lv.s * k, lv.y + (j && jitter ? (rnd() - 0.5) * 0.55 : 0), z * lv.s * k); }));
  for (let j = 0; j < levels.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N, c = a + N, d = b + N; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export const ASCEND_MS = 1600; // a unit whose time is up is pulled into the sky as a hologram
const usc = (t) => USC * unitGrow(t); // the scale of one kind: larger in the style 2050 (map-theme.js)
const USC = 2.88; // scale of the unit bodies against the field (1 = real size; the field itself grew 1.5x in the rules, W and H in sim.js)
const SHAKE_MAX = 22, SHAKE_GAIN = 0.09; // how hard the table can shake at most, and how far that moves the camera
const ZMIN = 0.5, ZNEAR = 24, FOV = 28, TILT = 0.5; // zoom range (distance factor of the orbit camera; 24 since Bene 29.12.2026, 14 before: closer than that it looks into the houses), field of view, elevation of the flat (narrow window) view
const zMax = () => ZNEAR * Math.max(1, W / RT.wAlt); // a field longer than the Classic is drawn smaller to fit the window: the eye may come as close to a man as there
// Fixed room: the camera never depends on the field. Only the field follows W / H and is scaled to fit the footprint.
const FX = 8.85, FZ = 6.23; // half sizes of the field footprint (world units)
let K; // field scale
const HGY = 0; // height of the field plane (y = 0)
let HL; const BACK = (BASE_DEPTH - 30) / Q; // BACK: back line of a base
/** Everything that follows from the width of the field. */
function sizeField() { H = FH; GW = W + 2 * BASE_DEPTH; TS = Math.min(0.5, 8000 / GW); TW = Math.round(GW * TS); HX = (GW / 2) * 0.01; GH = H + 2 * PAD; TH = Math.round(GH * TS); HZ = (GH / 2) * 0.01; RC = Math.min(HX, HZ) * 0.14; K = Math.min(FX / HX, FZ / HZ); HL = FEND / Q; }
sizeField();


// ---------- ground zones ----------
function mkzone(col, x0, x1) {
  const z = document.createElement('canvas');
  z.width = Math.round(W * TS); z.height = Math.round(H * TS);
  const q = z.getContext('2d');
  q.scale(TS, TS);
  q.fillStyle = col; q.fillRect(0, 0, W, H);
  q.globalCompositeOperation = 'destination-in';
  let g = q.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.25, '#000'); g.addColorStop(0.75, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
  q.fillStyle = g; q.fillRect(0, 0, W, H);
  g = q.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.3, '#000'); g.addColorStop(0.7, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
  q.fillStyle = g; q.fillRect(0, 0, W, H);
  return z;
}

// ---------- small helpers ----------
const softTex = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();
const rgb = (s) => new THREE.Color('rgb(' + s + ')');
const FLAT = new THREE.CircleGeometry(1, 40);
const BOX = new THREE.BoxGeometry(1, 1, 1);

/** Harder shadow edges (Bene 29.12.2026): the soft filter of three.js spreads an edge over three texels of the map; light.shadow.radius, which that filter does not use, now says how much of it is left (1: all). Before the first shader is built. */
function hardShadows() {
  const C = THREE.ShaderChunk, src = C.shadowmap_pars_fragment, end = ') * ( 1.0 / 9.0 );'; if (src.includes('hardShadows')) return;
  const from = src.indexOf('SHADOWMAP_TYPE_PCF_SOFT'), at = src.indexOf(end, from), to = src.indexOf('SHADOWMAP_TYPE_VSM', from); // the second place with this line belongs to the point lights
  if (from < 0 || at < 0 || at > to) return console.warn('hardShadows: another three.js'); // soft edges as before
  C.shadowmap_pars_fragment = src.slice(0, at + end.length) + ' if ( shadowRadius < 1.0 ) shadow = clamp( ( shadow - 0.5 ) / shadowRadius + 0.5, 0.0, 1.0 ); // hardShadows\n' + src.slice(at + end.length);
}

export function createRenderer(cv, opts) {
  sizeField(); // the width may have been set since this file was loaded (two against two)
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' });
  renderer.debug.checkShaderErrors = /[?&]debug\b/.test(location.search) && !/[?&]nolog\b/.test(location.search); // (02.01.2027) four questions to the graphics card for every new shader, each of which waits until it has done all its work: only for developers
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); }); // let the browser restore the context instead of leaving a dead canvas
  cv.addEventListener('webglcontextrestored', () => { leaving(); location.reload(); }); // the game's own reload: no question
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap; hardShadows();
  renderer.setClearColor(0x1c150c); // warm dark like the page behind it: no blue flash before the first picture
  let shadowTick = 0;
  let ostPost = null, ostFx = null, ostT = 0, ostWait = 0; const ostSize = new THREE.Vector2(), ostWas = new THREE.Vector2(); // ostFx: the clouds of the battle (smoke, dust and explosions with real depth, ost-world.js)
  ostUse(renderer, (objs) => { // the world Ost is shown when its shaders are ready, not built in the middle of a picture
    ostPost ??= createPost(renderer, scene, camera, { sun: new THREE.Vector3().fromArray(OST.sun).normalize(), air: new THREE.Color(OST.air), unit: OST.unit * K }); ostFx ??= createOstFx(ostPost);
    ostEnv ??= skyEnv(renderer); let was = null; // built as they will be drawn: with the sky of the world Ost as their mirror picture and without the haze of the desert (else every one of them is built twice)
    return Promise.all([ostPost.warm(), warm(objs.map((o) => [o, o.material]), (on) => { if (on) { was = [scene.environment, scene.fog]; scene.environment = ostEnv; scene.fog = noHaze; } else [scene.environment, scene.fog] = was; })]);
  });
  const scene = new THREE.Scene(); quickMatrices(scene); // hidden and unmoved parts cost no matrix work
  scene.fog = new THREE.Fog(0x010204, 70, 150);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.3, 1500);
  const HG = new THREE.Group(); // everything that belongs to the field turns as one; room and light stay fixed
  scene.add(HG); HG.position.y = HGY; 
  const ZG = new THREE.Group(); // field content (ground, bases, units): fixed in the hologram; the camera orbits around it
  HG.add(ZG);

  // light: warm sun with shadows, cool sky
  const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x6b5a3c, 1.55); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0d6, 2.5);
  sun.position.set(-9, 16, -7); // shadows fall to the lower right, like the old blobs
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  const sc = sun.shadow.camera, ext = Math.hypot(HX, HZ) * K * 1.05; // shadow box in world units (the hologram is scaled by K)
  sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 60;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  scene.add(sun); scene.add(sun.target);
  // High-quality mode (Ben 18.12.2026: shadows sharper and longer): the sun stands lower (HQ_SUN of its height, a little brighter, so the ground
  // keeps its light) and the shadow map no longer covers the whole field but what the camera looks at: the same 4096 texels on a quarter of the
  // width when zoomed in. The box grows in steps of root two and its middle moves in whole texels, so the shadow edges do not crawl when the
  // camera pans. The normal mode does the same since V730 (Bene 29.12.2026), at the height setDesign gave the sun: there the box is what the picture
  // really shows of the ground (seen()), down to an eighth of the field, and the edges are harder (SH_EDGE, hardShadows). A closing scene keeps the whole field.
  const SH_EDGE = 0.45, SH_MIN = 0.125; // softness of a shadow edge (1: three.js as it comes), smallest box as a share of the whole field
  /** How far from the middle of the picture the ground is seen (its far corners), for a camera dist away; endless when the horizon is in the picture. */
  const seen = (centre, dist) => {
    const el = Math.asin(Math.min(1, Math.max(0, (camera.position.y - centre.y) / dist))), half = camera.fov * Math.PI / 360, a = el - half; if (!(a > 0.02)) return Infinity;
    const h = dist * Math.sin(el), far = h / Math.tan(a) - dist * Math.cos(el), side = h / Math.sin(a) * Math.cos(half) * Math.tan(half) * camera.aspect;
    return Math.hypot(far, side) * 1.12;
  };
  const HQ_SUN = 0.72, HQ_SUN_GAIN = 1.15, sunBase = sun.position.clone(), _sd = new THREE.Vector3(), _sr = new THREE.Vector3(), _su = new THREE.Vector3(), _sc = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _sv = new THREE.Vector3();
  let sunInt = sun.intensity, shE = ext;
  const finKit = { sunK: 1 }; // sunK: how much of the sun of the field a closing scene leaves on (this function sets the intensity in every frame, after the scene)
  function shadowFit(centre, dist, fix = 0) { // fix: this half width whatever the mode (the empty room of unit-stage.js)
    const hq = HQ.on && !isFlat(); _sd.copy(sunBase); if (hq && !dayOn) _sd.y *= HQ_SUN; const len = sunBase.length(); _sd.normalize(); let e = ext; _sc.set(0, 0, 0);
    sun.shadow.radius = hq || finT !== null ? 1 : SH_EDGE;
    if ((hq || fix || finT === null) && centre) {
      e = Math.min(ext, hq ? Math.max(ext * 0.22, dist * 1.5) : Math.max(ext * SH_MIN, dist ? seen(centre, dist) : ext * 0.5)); e = fix || Math.min(ext, ext * Math.pow(2, Math.ceil(Math.log2(e / ext) * 2) / 2));
      if (e < ext) { _sr.crossVectors(_up, _sd).normalize(); _su.crossVectors(_sd, _sr); const tx = (2 * e) / 4096; _sc.addScaledVector(_sr, Math.round(centre.dot(_sr) / tx) * tx).addScaledVector(_su, Math.round(centre.dot(_su) / tx) * tx); }
    }
    sun.target.position.copy(_sc); sun.position.copy(_sc).addScaledVector(_sd, len); sun.target.updateMatrixWorld(); sun.intensity = sunInt * (hq && !dayOn ? HQ_SUN_GAIN : 1) * (1 - 0.72 * glare) * (1 + 1.3 * flash) * finKit.sunK; sun.shadow.autoUpdate = finKit.sunK > 0; // switched off: its big shadow map is not drawn either
    if (e !== shE) { shE = e; sc.left = -e; sc.right = e; sc.top = e; sc.bottom = -e; sc.updateProjectionMatrix(); }
  }

  // ----- island and light cone -----
  const gcv = document.createElement('canvas');
  gcv.width = TW; gcv.height = TH;
  const gctx = gcv.getContext('2d');
  const gtex = new THREE.CanvasTexture(gcv);
  gtex.colorSpace = THREE.SRGBColorSpace; gtex.anisotropy = 8;
  const baseOf = (g) => { const gp = g.attributes.position; return Float32Array.from({ length: gp.count * 2 }, (_, i) => gp.array[3 * (i >> 1) + (i & 1)]); };
  const gg = groundGeometry(); let groundBase = baseOf(gg), groundFine = 1;
  const ground = new THREE.Mesh(gg, detailize(new THREE.MeshLambertMaterial({ map: gtex }), 0.45, 2.0, 55, 14, 0.5)); // the desert look adds fine ground detail on top (DETAIL.on)
  const groundHq = hqGround(ground.material); // high-quality mode: sand and packed earth in the sharpness of the houses (hq-ground.js)
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  ZG.add(ground);
  // ----- the two bases and ruins -----
  let basesG = null, baseSpins = [], basePumps = [];
  let seat = 0, homeYaw = 0;
  let oil = [0, 0];
  let extra = [[false, false], [false, false], [false, false]]; // chip factory, research center, satellite station
  // yard buildings of both teams; rebuilt only when something was built or upgraded
  let facs = [null, null]; // the faction of each team: its head quarters (base-hq.js)
  function setBuildings(o, e = [[false, false], [false, false], [false, false], [0, 0]], f = [null, null]) {
    f = o.map((_, i) => f?.[i] ?? null); const fk = String(f);
    if (String(o) === String(oil) && String(e) === String(extra) && fk === String(facs)) return;
    oil = [...o]; extra = e.map((x) => [...x]); facs = f;
    rebuildBases();
  }
  function setSeat(me) {
    seat = me; homeYaw = me ? Math.PI : 0; // the standard view looks from the own side
    rebuildBases();
    repaint(); sideMarks?.();
  }
  let sideMarks = null; // tells the style Flat White whose workers are whose (below, once they exist)
  const KD = { outline, loft, halfZ: (x) => tableHalf(x / WS + W / 2) * WS, HX, HZ, TS, TW, TH, GW, GH, OX, OY, W, H, RT, Q, HL, BACK, zoneTint, current, mkzone };
  let river = null; // river and bridges of the large map (outpost-river.js)
  let mapG = null; // the town of a match that is played on a map of the editor (city.$map, map-view3d.js)
  let desert = null, envId = null, cityKey = null; // desert: the surroundings that stand now (of the theme envId); cityKey: the houses whose ground is painted into the texture
  // the themes (map-theme.js): their light, their ground and what stands round the field. The names of the desert stay where the code means "the surroundings".
  const LOOKS = { desert: { ...DESERT, fog: 0xf0dfc4, fogOfWar: 0xeadfca, track: 0xe6cfa8, mk: mkbgDesert, ground: DESERT.ground, paint: paintGroundDesert, town: paintTown, build: buildDesert }, terra: { ...TERRA_LOOK, track: 0x7d8a52, mk: mkbgTerra, paint: paintGroundTerra, town: paintTownTerra, build: buildTerra }, y2050: { ...LOOK2050, mk: mkbg2050, paint: paintGround2050, town: paintTown2050, map: paintMap2050, build: build2050Land }, outpost: { ...DESERT, ...LOOK_OUTPOST, mk: mkbgOutpost, paint: paintGroundOutpost, town: paintTownOutpost, map: paintMapOutpost, build: buildOutpostLand }, flat: { ...DESERT, ...FLAT_LOOK, mk: mkbgDesert, paint: paintGroundDesert, town: paintTown, build: buildDesert }, ost: { ...DESERT, ...LOOK_OST, mk: mkbgDesert, paint: paintGroundDesert, town: () => {}, build: () => buildOstLand() } };
  const look = () => LOOKS[MAP.id] || LOOKS.desert, bgs = {};
  function repaint() { // the ground in the look that is on now
    const L = look(); bgs[MAP.id] = bgs[MAP.id] || L.mk(KD); L.paint(gctx, bgs[MAP.id].canvas, seat, KD); if (cityKey && !cityKey.$map) L.town(gctx, cityKey, KD); else if (mapG) { L.map?.(gctx, mapG.city, KD); if (mapG.city.$zones) L.town(gctx, mapG.city, KD); } // (the large map: paving round its houses as in a town)
    gtex.needsUpdate = true;
  }
  const skyTex = skyTexture(), desertFog = new THREE.Fog(DESERT.fog, 45, 170);
  function dropSurroundings() { // another theme: the old surroundings go, with what they hold on the graphics card
    if (!desert) return;
    for (const root of [desert.field, desert.env]) { ZG.remove(root); root.traverse((o) => { if (o.geometry) o.geometry.dispose(); for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) m.map?.dispose(); /* the materials themselves are not disposed: their shaders may still be in the making (compileAsync), and both themes share them anyway */ if (o.isInstancedMesh) o.dispose(); }); }
    desert = null;
  }
  let wasFlat = false, qLast = null, ostEnv = null; const noHaze = new THREE.Fog(0xffffff, 1e6, 2e6);
  function applySkin() { // the look of the theme: what is shown, the light, the haze, the ground
    const L = look();
    if (envId !== MAP.id) dropSurroundings();
    if (!desert) { desert = L.build(KD); envId = MAP.id; simEdge(desert.env, { hx: HX, hz: HZ, scale: K, haze: L.fog, theme: MAP.id }); desert.field.userData.scenic = desert.env.userData.scenic = true; ZG.add(desert.field, desert.env); }
    DETAIL.on.value = 1; DETAIL.tone.value.fromArray(groundTone());
    desert.field.visible = desert.env.visible = true; ground.visible = !L.sunDir; // (the world Ost brings its own ground)
    scene.fog = L.sunDir ? noHaze : desertFog; scene.background = skyTex; // (the world Ost: its air is laid over the finished picture, ost/post.js. Not null: without a fog every material of the game was built a second time, in the first pictures of the match)
    scene.environment = L.sunDir ? (ostEnv ??= skyEnv(renderer)) : null; scene.environmentIntensity = L.sunDir ? 0.55 : 1;
    desertFog.color.set(L.fog); TRK_SAND.set(L.track);
    hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi ?? 1.25;
    sun.color.set(L.sun); sun.intensity = L.sunInt ?? 3.1; sun.position.set(-13, 11, -6); if (L.sunDir) sun.position.fromArray(L.sunDir).multiplyScalar(18); sunBase.copy(sun.position); sunInt = sun.intensity;
    bloom.strength = isFlat() ? 0 : 0.1; // white would glow
    if (wasFlat !== isFlat()) { wasFlat = isFlat(); if (qLast) R.setQuality(qLast); } // no pictures and none of their effects in Flat White
    fogU.uCol.value.set(L.veil ?? 0x0c0f15); fogU.uMist.value.set(L.mist ?? MIST); fogU.uLit.value.set(L.mistLit ?? MIST_LIT); fogU.uAlpha.value = L.veilA ?? 0.9; fogU.uGain.value.set(L.veilGain ?? 1, L.veilCover ?? 1); // (a world whose picture is brightened afterwards may ask for a darker or thinner veil) // the fog takes the colour of the air: dusty in the desert, clear over the meadows
    rebuildBases(); // the barracks looks different in the desert
    repaint();
  }
  onSkin(applySkin);
  // the day (day-cycle.js, option "Tag und Nacht"): sun or moon, sky, haze and fog of war for this hour. null: the look without the cycle comes back
  // an atom bomb (nuke-light.js): a white-violet flash, then some seconds of deep orange under a dark sky
  let glare = 0, flash = 0, flashCol = [1, 1, 1], glareOld = null; const GLARE = new THREE.Color(0xff8614), GLARE_AIR = new THREE.Vector3(0.95, 0.55, 0.2), FLASH = new THREE.Color(), FLASH_AIR = new THREE.Vector3();
  function glareOff() { if (!glareOld) return; sun.color.copy(glareOld.s); hemi.color.copy(glareOld.c); hemi.intensity = glareOld.i; desertFog.color.copy(glareOld.f); DAY_AIR.value.copy(glareOld.a); glareOld = null; }
  function glareOn() { if (glare < 0.004 && flash < 0.004) return; glareOld = { s: sun.color.clone(), c: hemi.color.clone(), i: hemi.intensity, f: desertFog.color.clone(), a: DAY_AIR.value.clone() }; DAY_AIR.value.lerp(GLARE_AIR, 0.85 * glare); hemi.color.lerp(GLARE, 0.8 * glare); hemi.intensity *= 1 - 0.35 * glare; desertFog.color.lerp(new THREE.Color(0x4a2404), 0.85 * glare); sun.color.lerp(GLARE, 0.85 * glare);
    FLASH.setRGB(...flashCol, THREE.SRGBColorSpace); DAY_AIR.value.lerp(FLASH_AIR.set(flashCol[0] * 1.6, flashCol[1] * 1.6, flashCol[2] * 1.6), flash); sun.color.lerp(FLASH, flash); hemi.color.lerp(FLASH, flash); hemi.intensity *= 1 + 1.6 * flash; desertFog.color.lerp(FLASH, 0.8 * flash); SKYU.uGlare.value = glare; SKYU.uFlash.value = flash; SKYU.uFlashC.value.set(...flashCol); }
  let dayOn = false; const dayDir = new THREE.Vector3();
  function daylight(hour) {
    if (hour === null) {
      if (!dayOn) return; dayOn = false; setSky(null); desertFog.color.set(look().fog);
      hemi.color.set(look().sky); hemi.groundColor.set(look().ground); hemi.intensity = look().hemi ?? 1.25; sun.color.set(look().sun); sunInt = look().sunInt ?? 3.1; sunBase.set(-13, 11, -6); return;
    }
    dayOn = true; const l = lightAt(hour); setSky(l); hazeOf(look().fog, l, desertFog.color);
    hemi.color.copy(l.sky); hemi.groundColor.copy(l.ground); hemi.intensity = l.amb; sun.color.copy(l.sun); look().light?.(hemi, sun); sunInt = l.int; sunBase.copy(dayDir.fromArray(l.dir)).multiplyScalar(HX * K * 1.03 * Math.abs(l.dir[0]) + HZ * K * 1.03 * Math.abs(l.dir[2]) + 2.5); // just far enough for the field: the rocks outside throw no shadow over it when the sun is low
  }
  const fin = createFinales(Object.assign(finKit, { simMats: () => simView.mats, renderer, scene, camera, K, HX, HZ, PY: -0.14, hemi, sun, getDesert: () => desert })); let finT = null; // the closing scene (finale-scenes.js)
  const baseSections = new Map(); // the sections of the bases as they were built: only the one that changes is built again
  let basesDue = !!opts?.lazyBases; const born = performance.now(); // lazyBases: the view is first built for a room (Tauziehen), where no base is seen; they are built for the first picture of the field
  function rebuildBases() {
    if (basesDue) return;
    const old = basesG;
    const b = baseField(() => buildBasesCached(baseSections, seat, oil, extra[0], extra[1], extra[2], extra[3], extra[4], facs, extra[5], extra[6]));
    b.root.scale.setScalar(FBASE?.s ?? 1); b.root.position.z = (FBASE?.dy ?? 0) * 0.01; // (a map with larger bases further out, field-view.js)
    // taken down after the new one is built: what it carries over has left the old tree by then
    if (old) { ZG.remove(old); old.traverse((o) => { if (o.geometry && !o.geometry.userData.kept) o.geometry.dispose(); /* kept: a section's own shape, it goes on in the new base (models3d.js fuse) */ if (o.isSkinnedMesh) o.skeleton.dispose(); if (o.isInstancedMesh) o.dispose(); }); }
    basesG = b.root; baseSpins = b.spins; basePumps = b.pumps; onePass(basesG);
    if (hqReady()) hqBases(basesG, true);
    ZG.add(basesG);
  }
  const t0 = performance.now(); setSeat(0); window.__hfGroundMs = performance.now() - t0; window.__hfGroundPx = [TW, TH];
  let cver = 0; // bumps when a team colour changes: units and the placement ghost are rebuilt in the new colour
  onChange((k) => { if (k === 'own' || k === 'enemy') { cver++; ghostKey = ''; setSeat(seat); } });
  onFlags(() => rebuildBases()); // a player's own flag appears or changes: the flags of the bases are made anew (the cloths on the houses read the same picture by themselves)

  // ----- dynamic content -----
  const dyn = new THREE.Group();
  const spots = glowGround(ZG), glowOn = () => MAP.id === 'desert' && (!roomSt || !!roomSt.scene) && finT === null; // not in the show room and the closing scenes; the field of Tauziehen is a room with a scene
  const lamps = headlights(dyn); // headlights of the ground vehicles (headlights.js)
  const tyres = tyreTracks(dyn), feet = footTracks(dyn, f2w(0, 0, 0.8).y, f2w(0, 0, 0), f2w(W, H, 0)); // footprints of the infantry (foot-tracks.js)
  const clouds = cloudShade(dyn, f2w(0, 0, 0).y + 4.5, f2w(0, 0, 0), f2w(W, H, 0)); // high-quality mode: shadows of drifting clouds (cloud-shade.js)
  ZG.add(dyn);
  const tunnelView = createTunnelView({ dyn, USC }); // the Rebels' tunnel: x-ray outlines of the men underground and the line on the ground (tunnel-view.js)
  const debris = makeDebris(ZG); // solid pieces thrown out by destroyed machines (debris-fx.js): looks only, seeded by the unit id
  const unitMap = new Map();
  // workers of both teams: they stand in three lines behind the factory and hack at rocks
  const crews = [new THREE.Group(), new THREE.Group()];
  dyn.add(...crews);
  // the oil rigs at work: the walking beam nods and drags its polished rod, the block in the derrick runs up and down
  const picks = []; // where a pickaxe just hit the rock: game.js plays the sound and empties the list
  function syncWorkers(team, n, t) {
    const list = crews[team].children;
    while (list.length > n) crews[team].remove(list[list.length - 1]);
    const bulk = n - list.length > 1; // several at once (joining a running match): no shared beat either
    while (list.length < n) { const w = buildWorker(); w.userData.t0 = t - (bulk ? Math.random() * 2000 : 0); w.userData.hits = 0; crews[team].add(w); }
    list.forEach((w, i) => {
      const dist = 420 + (i % 5) * 70, off = -126 + Math.floor(i / 5) * 28; // in the middle of the yard, between the building sites
      w.scale.setScalar(USC); // as large as a soldier
      w.position.copy(f2w(team ? W + dist : -dist, homeY(team & 1) + (team ? -off : off)));
      w.rotation.y = team ? 0 : -Math.PI; // facing away from the field
      const phase = (t - w.userData.t0) / 260, hits = Math.floor(phase / Math.PI); // each swings from the moment it was hired
      w.userData.arm.rotation.z = 0.35 + 0.95 * Math.abs(Math.sin(phase));
      if (hits > w.userData.hits) { w.userData.hits = hits; const dist2 = 420 + (i % 5) * 70; if (picks.length < 60) picks.push({ x: team ? W + dist2 : -dist2, y: homeY(team & 1) + (team ? -off : off) }); }
    });
  }
  const rowE = []; // the blocks of a drawn row, kept for the next one
  let ghostE = null, ghostKey = '', ghost2E = null, ghost2Key = ''; // the second ghost: the entrance of a tunnel while its exit is being placed
  const ringCache = new Map();
  const mkRing = (col, op = 0.9) => {
    const m = new THREE.LineLoop(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: col, dashSize: 8 * WS, gapSize: 6 * WS, transparent: true, opacity: op }));
    m.visible = false; m.renderOrder = 5;
    dyn.add(m);
    return m;
  };
  const plots = createPlots(dyn, f2w, WS); // the grid of the emplacements and the outlines of the own buildings
  const ringInfo = mkRing(0xffffff), ringGhost = mkRing(0xfff0b4);
  // the sight of the selected unit (Ben 18.12.2026): a thin, cool, solid ring that does not pulse, so it cannot be mistaken for the warm orange range glow
  const ringSight = new THREE.LineLoop(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x8fd6ff, transparent: true, opacity: 0.8 }));
  ringSight.visible = false; ringSight.renderOrder = 5; dyn.add(ringSight);
  // inside the range of the selected unit the table glows orange: a warm gradient laid over the field (like an overlay layer),
  // a little stronger towards the edge, with soft bands drifting slowly outwards (a slow shimmer, no flicker)
  const rangeGlow = new THREE.Mesh(new THREE.CircleGeometry(1, 96), new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uL: { value: 30 }, uC: { value: new THREE.Vector3(1.0, 0.68, 0.2) }, uIn: { value: 0 } }, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT; uniform float uL; uniform vec3 uC; uniform float uIn; varying vec2 vP;
      void main(){
        float d = length(vP);
        if (d < uIn) discard; // the dead zone inside the minimum range is drawn by its own red disc
        float band = 0.5 + 0.5 * sin(d * 10.0 - uT * 1.1); // soft bands drifting outwards
        float pulse = 0.84 + 0.16 * sin(uT * 8.37758); // up and down every 0.75 s (the selected unit lights up in the same beat, selLit)
        float lines = 0.86 + 0.14 * sin(vP.y * uL); // faint rows of the projector below the glass
        float rim = smoothstep(0.86, 0.99, d) * smoothstep(1.0, 0.99, d); // the cone of light is brightest at its edge
        float s = ((0.12 + 0.15 * d * d + 0.07 * band) * lines + 0.38 * rim) * smoothstep(1.0, 0.985, d) * pulse;
        gl_FragColor = vec4(uC * s, s * 0.42); // premultiplied: more light added than taken away, so it shines through the table (kept subtle)
      }`,
  }));
  const evenDisc = rangeGlow.geometry; Object.assign(rangeGlow.material, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -40 }); // (also copied to the red ones below)
  rangeGlow.rotation.x = -Math.PI / 2; rangeGlow.visible = false; rangeGlow.renderOrder = 4; dyn.add(rangeGlow);
  // the same light in red: closer than this (the minimum range) the selected unit cannot fire
  const minGlow = new THREE.Mesh(rangeGlow.geometry, rangeGlow.material.clone());
  minGlow.material.uniforms.uC.value.set(1.0, 0.1, 0.07); minGlow.rotation.x = -Math.PI / 2; minGlow.visible = false; minGlow.renderOrder = 4; dyn.add(minGlow);
  const levelFx = createLevelFx(dyn); // a unit rises to level II or III (level-fx.js)
  const radarFx = createRadarFx({ dyn, f2w, WS }); // the radar truck of AURORA: disc, turning line and pings (radar-fx.js)
  // and over the ground an air strike is coming down on: red for the enemy's, blinking white for one's own
  const dangerGlows = [0, 1, 2, 3, 4, 5].map(() => { /* six: an air strike has two marks, and both sides may call one at once */ const m = new THREE.Mesh(rangeGlow.geometry, minGlow.material.clone()); m.rotation.x = -Math.PI / 2; m.visible = false; m.renderOrder = 4; dyn.add(m); return m; });
  // the selected unit lights up in the same 0.75 s beat: every mesh of it gets an additive orange skin as a child
  const selMat = new THREE.MeshBasicMaterial({ color: 0xffad33, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthFunc: THREE.LessEqualDepth });
  let selE = null;
  // every unit of a double-clicked kind glows like the selected one (game.js MARK): the same pulsing skin, kept per unit in e.mskins
  const markE = new Set();
  function markLit(ids, now) {
    const want = new Set();
    if (ids && ids.size) for (const [u, e] of unitMap) if (ids.has(u.id)) want.add(e);
    for (const e of [...markE]) if (!want.has(e)) { for (const m of e.mskins || []) m.parent && m.parent.remove(m); e.mskins = null; markE.delete(e); }
    for (const e of want) if (!markE.has(e)) { markE.add(e); e.mskins = []; const ms = []; e.group.traverse((o) => { if (o.isMesh && o.material !== selMat) ms.push(o); }); for (const o of ms) { const k = new THREE.Mesh(o.geometry, selMat); k.renderOrder = 6; o.add(k); e.mskins.push(k); } }
  }
  function selLit(e, now) {
    if (e !== selE) {
      if (selE) for (const m of selE.skins || []) m.parent && m.parent.remove(m);
      if (selE) selE.skins = null;
      selE = e;
      if (e) { e.skins = []; const ms = []; e.group.traverse((o) => { if (o.isMesh && o.material !== selMat) ms.push(o); }); for (const o of ms) { const k = new THREE.Mesh(o.geometry, selMat); k.renderOrder = 6; o.add(k); e.skins.push(k); } }
    }
    selMat.opacity = 0.12 + 0.12 * (0.5 + 0.5 * Math.sin((now / 1000) * 8.37758));
  }
  // ----- fog of war (Bene 31.12.2026): the enemy half lies under a bank of mist over a dark veil, the ground stays readable; own units cut clear holes as far as they see.
  // The look and the shader: fog-veil.js. When the GNSS licence starts, a radar sweep wipes it away. One sheet over the whole picture: houses and trees in the fog are dark too.
  const FOG_N = 48, RCF = RC / 0.01; // most holes; corner radius of the island in field units
  let fogSide = -1, fogD = -1, fogSweep = 0, fogWas = false; const fogGrid = fogGlide();
  const fogU = { uAir: DAY_AIR, uGain: { value: new THREE.Vector2(1, 1) }, uT: { value: 0 }, uH: { value: Array.from({ length: FOG_N }, () => new THREE.Vector3()) }, uN: { value: 0 },
    uSide: { value: 1 }, uIsl: { value: new THREE.Vector4(-BASE_DEPTH, -PAD, W + BASE_DEPTH, H + PAD) }, uRC: { value: RCF }, uShape: { value: new THREE.Vector2(FSHAPE?.end ?? 0, FSHAPE?.r ?? 0) }, uSweep: { value: 0 }, uCol: { value: new THREE.Color(0x0c0f15) }, uAlpha: { value: 0.9 }, uMist: { value: new THREE.Color(MIST) }, uLit: { value: new THREE.Color(MIST_LIT) }, uSun: { value: new THREE.Vector2(1, 0) }, uRich: { value: 1 }, uGK: { value: 1 }, uNoise: { value: mistTexture() },
    uD: { value: 0 }, uGR: { value: new THREE.Vector4(0, 0, 0, 0) }, uGS: { value: new THREE.Vector2(1, 1) }, uGrid: { value: new THREE.DataTexture(new Uint8Array([255]), 1, 1, THREE.RedFormat, THREE.UnsignedByteType) },
    uOn: { value: 1 }, uFwd: { value: new THREE.Matrix4() }, uInv: { value: new THREE.Matrix4() }, uEye: { value: new THREE.Vector3() } };
  const fogSheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: fogU, transparent: true, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec2 vN; void main(){ vN = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: fogFrag({ holes: FOG_N, ws: WS, w: W, h: H, pad: PAD, depth: BASE_DEPTH }) }));
  fogSheet.visible = false; fogSheet.renderOrder = 3; fogSheet.frustumCulled = false; fogSheet.raycast = () => {}; dyn.add(fogSheet);
  const fogInv = new THREE.Matrix4();
  fogSheet.onBeforeRender = (r, s, cam3) => { // from a point of the picture back into the field, for this camera
    fogInv.copy(dyn.matrixWorld).invert();
    fogU.uInv.value.multiplyMatrices(fogInv, cam3.matrixWorld).multiply(cam3.projectionMatrixInverse);
    fogU.uEye.value.setFromMatrixPosition(cam3.matrixWorld).applyMatrix4(fogInv);
    fogU.uFwd.value.multiplyMatrices(cam3.projectionMatrix, cam3.matrixWorldInverse).multiply(dyn.matrixWorld);
    fogSheet.material.uniformsNeedUpdate = true;
  };
  const lowG = new THREE.InstancedBufferGeometry().copy(fogSheet.geometry); lowG.setAttribute('aH', new THREE.InstancedBufferAttribute(new Float32Array(LOW), 1)); // the fog on the ground: what is higher stands out of it
  const fogLow = new THREE.Mesh(lowG, new THREE.ShaderMaterial({ uniforms: fogU, transparent: true, depthWrite: false, depthTest: true, vertexShader: lowVert, fragmentShader: lowFrag({ holes: FOG_N, ws: WS, w: W, h: H, pad: PAD, depth: BASE_DEPTH }) }));
  fogLow.renderOrder = 3; fogLow.frustumCulled = false; fogLow.raycast = () => {}; fogLow.onBeforeRender = () => { fogLow.material.uniformsNeedUpdate = true; }; fogSheet.add(fogLow); // drawn after the veil, which sets the matrices of this camera
  /** A map with heights came or went (map-view3d.js sets them, terrain.js): the ground takes the finer grid of the heights, or the coarse one again, and is lifted anew. */
  function mapRelief() {
    const fine = getRelief() ? 2 : 1;
    if (fine !== groundFine) { groundFine = fine; const g = groundGeometry(fine); ground.geometry.dispose(); ground.geometry = g; groundBase = baseOf(g); }
    reRelief();
  }
  function reRelief() { // the relief changed (the fogged half went flat): lift ground and scenery anew
    const p = ground.geometry.attributes.position, q = groundBase;
    for (let i = 0; i < p.count; i++) p.setZ(i, terrainH(q[2 * i] / WS + W / 2, -q[2 * i + 1] / WS + H / 2) * WS);
    p.needsUpdate = true; ground.geometry.computeVertexNormals(); ground.geometry.computeBoundingSphere();
    if (cityG) cityG.relief();
  }
  const fogShow = (v) => { fogSheet.visible = v; if (!v && getFlatSide()) { setFlatSide(0); reRelief(); } };
  function fogTurn(side) { // side 0: fog right of the middle (x > W/2); the fogged half of the ground lies flat
    fogU.uSide.value = side === 0 ? 1 : -1;
    setFlatSide(side === 0 ? 1 : -1); reRelief();
  }
  /** fog = { side, holes: [[x, y, r]] } or null. A fog that goes away is wiped off by a radar sweep (1.4 s). lang: not read (the veil carries no words). */
  function syncFog(fog, lang, now, ME) {
    if (fog) {
      const d = fog.d || 0; if (fog.side !== fogSide || d !== fogD) { fogSide = fog.side; fogD = d; fogU.uD.value = d; fogTurn(fogSide); }
      const g = fog.grid;
      if (g) {
        const { tex, k } = fogGrid.take(g, now); fogU.uGrid.value = tex; fogU.uGK.value = k; // the borders glide from one grid to the next
        fogU.uGR.value.set(g.x0, g.y0, g.x1, g.y1); fogU.uGS.value.set(g.cols, g.rows);
      } else fogU.uGR.value.set(0, 0, 0, 0);
      const hs = fogU.uH.value, n = Math.min(FOG_N, fog.holes.length);
      for (let i = 0; i < n; i++) hs[i].set(fog.holes[i][0], fog.holes[i][1], fog.holes[i][2]);
      fogU.uN.value = n; fogU.uSweep.value = 0; fogSweep = 0; fogWas = true; fogShow(true);
    } else if (fogWas) { fogWas = false; fogSweep = now; }
    if (!fog && fogSweep) {
      const k = (now - fogSweep) / 1400;
      if (k >= 1) { fogSweep = 0; fogGrid.drop(); fogShow(false); } else fogU.uSweep.value = Math.max(0.001, k);
    }
    fogU.uT.value = now / 1000; fogU.uRich.value = PERF.on ? 0 : 1; lowG.instanceCount = PERF.on ? LOW_FAST : LOW.length; fogU.uOn.value = PERF.on ? LOW.length / LOW_FAST * 0.9 : 1; // performance mode: the veil alone, without the drifting mist
    fogU.uSun.value.set(sun.position.x - sun.target.position.x, sun.position.z - sun.target.position.z).normalize();
  }

  /** A unit coming out of the fog: its meshes get their own see-through copies of their materials while a < 1, the shared ones again after. */
  const lodV = new THREE.Vector3();
  const FARB = !/[?&]nofarbatch/.test(location.search), farBatch = createFarBatch(scene, { len: 40 * Q * WS, high: 18 * Q * WS }); // far stage in batches; ?nofarbatch switches it off (to compare)
  const VFAR = new Set(['kol', 'zar', 'shm', 'plz', 'btr', 'pkr', 'tgr', 'hmr', 'apc', 'lob', 'mas', 'mini', 'vol', 'bab', 'tec', 'nar', 'bsv', 'med', 'rad', 'spw']); // vehicles that get the far stage (crew away, running gear frozen)
  let LOD_VEH_PX = 60; // vehicles shorter than this on the screen (CSS pixels)
  const TF_NEAR = 64; // CSS pixels: a Terra Firma soldier smaller than this is drawn without pouch straps, laces and the like (model-tf.js)
  /** Small things far away cost no shadow, the smallest are left out (far-cost.js). */
  let looked = false; // has trim() noted what the camera sees? (before that every flag moves)
  const flagSeen = (mesh) => !looked || inSight(mesh, 0.4); // some room to spare on top of the margin of far-cost.js (the field is about 16 world units long): the camera moves on for some pictures before trim() looks again
  function trim() {
    looked = true;
    const px1 = cv.height / renderer.getPixelRatio() / (2 * Math.tan((camera.fov * Math.PI) / 360));
    lookFrom(camera); if (basesG) trimFar(basesG, camera, px1, true); if (cityG) trimFar(cityG.root, camera, px1); if (mapG) trimFar(mapG.scene.root, camera, px1, 'kinds');
  }
  let LOD_PX = 30; // soldiers lower than this on the screen (CSS pixels) are drawn as one baked mesh
  // The see-through copies of a unit's materials are kept and used again (Bene 01.01.2027): thrown away after every fade, their shaders were thrown away too and compiled anew with the next
  // unit that came out of the fog, ten times a second in a battle, 40 % of the time of a picture.
  const GHOSTS = new WeakMap(); // material -> its free copies, each made at version v of the original (a switch of the picture quality makes them stale)
  function ghostOf(m0) {
    for (let l = GHOSTS.get(m0), m1; (m1 = l?.pop()); ) { if (m1.userData.v0 === m0.version) return m1; m1.dispose(); }
    const m1 = skinCopy(m0, m0.clone()); m1.transparent = true; m1.depthWrite = false; m1.userData.o0 = m0.opacity ?? 1; m1.userData.v0 = m0.version; return m1;
  }
  function ghostBack(m0, m1) { let l = GHOSTS.get(m0); if (!l) GHOSTS.set(m0, (l = [])); l.push(m1); }
  function unitFade(e, a) {
    if (a >= 0.999) { if (e.fm) { for (const [o, m0] of e.fm) o.material = m0; for (const [m0, m1] of e.fmOf) ghostBack(m0, m1); e.fm = e.fmOf = null; } return; }
    if (!e.fm) { e.fm = []; const of = (e.fmOf = new Map()); e.group.traverse((o) => { if (o.isMesh && o.material && !Array.isArray(o.material) && o.material !== selMat) { const m0 = o.material; let m1 = of.get(m0); if (!m1) of.set(m0, (m1 = ghostOf(m0))); e.fm.push([o, m0]); o.material = m1; } }); }
    for (const m1 of e.fmOf.values()) m1.opacity = m1.userData.o0 * a;
  }

  const freeUnit = (e) => {
    const drop = (o) => { if (o.isMesh && o.material !== selMat) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); o.skeleton?.dispose(); };
    e.group.traverse(drop);
    if (e.crewN) for (const [c] of e.crewN) if (!c.parent) c.traverse(drop); // a small vehicle has taken its crew out of the picture (poseUnit): it dies without them in the tree
  };
  const layDisc = (m, x, y, r, z) => { m.geometry = hugDisc(m, x, y, r) ?? evenDisc; m.position.copy(f2w(x, y, z)); m.scale.setScalar(r * WS); }; // on hills it follows the ground
  const setRing = (m, x, y, r) => {
    const hug = hugLine(m, x, y, r, WS); if (hug) { m.geometry = hug; m.position.copy(f2w(x, y, 3)); m.visible = true; return; }
    let g = ringCache.get(r);
    if (!g) { const pts = []; for (let i = 0; i < 72; i++) { const a = (i * Math.PI) / 36; pts.push(new THREE.Vector3(Math.cos(a) * r * WS, 0, Math.sin(a) * r * WS)); } g = new THREE.BufferGeometry().setFromPoints(pts); const l = new THREE.Line(g); l.computeLineDistances(); g.setAttribute('lineDistance', l.geometry.getAttribute('lineDistance')); ringCache.set(r, g); }
    m.geometry = g; m.position.copy(f2w(x, y, 3)); m.visible = true;
  };

  // the town in the middle: built once per match (and per skin), the falls are played from the tick of the battle
  let cityG = null;
  // the town is built per theme as well: rebuilt when the theme changes
  const sameTown = (a, b) => a.length === b.length && a[0].x === b[0].x && a[0].y === b[0].y && a[a.length - 1].x === b[b.length - 1].x && a[a.length - 1].seed === b[b.length - 1].seed;
  function syncCity(city, tick, PT, dt, dc, hz, hk, me, nukes, boon) {
    const zoned = dressOutpost(city), ost = city?.$map?.style === 'ost'; forceScenery(zoned ? 'outpost' : ost ? 'ost' : null); // the large map: its houses are drawn like a town, always in the style Outpost
    const drawn = city?.$map, key = city && city.length && (!drawn || zoned || ost) ? city : null, sk = MAP.id;
    ground.renderOrder = drawn ? GROUND_ORDER : 0; // a drawn map paints its ground: sand, paint, then everything that lies on it
    if (mapG && (mapG.map !== drawn || mapG.sk !== sk)) { mapG.scene.leave(); mapG.scene.dispose(); mapG = null; }
    if (drawn && !mapG && !ost) { mapG = { map: drawn, sk, city, scene: null }; const shown = zoned ? { ...drawn, layers: { ...drawn.layers, water: {}, bridge: {} } } : drawn; mapG.scene = createMapScene(() => shown, { bare: true }); // (river and bridges of the large map: outpost-river.js)
      mapG.scene.join({ ZG, relief: mapRelief, scene }); if (look().map) repaint(); }
    if (cityG && key && cityKey && cityKey !== key && cityG.sk === sk && sameTown(cityKey, key)) { cityG.rebind(key); cityKey = key; } // the same town of another match (the menu backdrop -> the match): no rebuild, the houses stand again
    if (cityG && (cityKey !== key || cityG.sk !== sk)) { ZG.remove(cityG.root); cityG.dispose(); cityG = null; }
    if (!cityG && key) { cityG = buildCity(key); cityG.sk = sk; ZG.add(cityG.root); }
    if (cityKey !== key) { cityKey = key; repaint(); } // the ground of the town is part of the ground texture
    if (cityG) cityG.sync(dc); // the decoration the vehicles have flattened
    (river ??= createOutpostRiver(ZG)).sync(city, performance.now());
    if (cityG) cityG.flags(hz, hk, me, performance.now(), current, boon); // who holds which house
    const puff = PT && ((c, d) => { // a falling house throws dust out at its foot and a cloud up above it (picture only)
      if (ostFx && c.ost !== undefined && MAP.id === 'ost') { ostFx.dust(c); return; } // the world Ost: a cloud with real depth instead
      const n = Math.min(6, Math.ceil(d * 150 * (dt || 0.016))), w = c.hw + 20, h = c.hh + 20;
      for (let i = 0; i < n && PT.length < 560; i++) { const an = Math.random() * 6.283, up = Math.random() < 0.4; PT.push({ x: c.x + Math.cos(an) * w * (up ? 0.5 : 1), y: c.y + Math.sin(an) * h * (up ? 0.5 : 1), vx: Math.cos(an) * (up ? 12 : 70 + Math.random() * 60), vy: Math.sin(an) * (up ? 12 : 70 + Math.random() * 60), h: up ? 30 + Math.random() * 60 : 6, vh: up ? 40 + Math.random() * 40 : 10 + Math.random() * 14, l: 1.6 + Math.random(), m: 2.6, s: 34 + Math.random() * 30, c: Math.random() < 0.5 ? '201,176,135' : '168,146,112' }); }
    });
    if (cityG) cityG.update(tick || 0, puff, nukes);
    if (mapG) mapG.scene.match({ city, hz, hk, ME: me, dc, ctick: tick, puff, dt, nukes }, performance.now());
  }

  // the big square of Classic Alternativ: a dashed line round it. White: nobody's, yellow: both sides on it, green: the own, red: the enemy's (red chosen by the AI)
  const PLZ = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 120);
  PLZ.frustumCulled = false; PLZ.visible = false; PLZ.renderOrder = 4; ZG.add(PLZ); let plzAt = '';
  function syncPlaza(z, me) {
    PLZ.visible = !!z; if (!z) return; // who holds and takes it: plaza-mark.js
    const at = [z.x0, z.x1, z.y0, z.y1, W, FH].join();
    if (at !== plzAt) {
      plzAt = at; let n = 0; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), size = new THREE.Vector3(), W = 26; // line width, field units
      for (const [ax, ay, bx, by] of [[z.x0, z.y0, z.x1, z.y0], [z.x1, z.y0, z.x1, z.y1], [z.x1, z.y1, z.x0, z.y1], [z.x0, z.y1, z.x0, z.y0]]) {
        const len = Math.hypot(bx - ax, by - ay), count = Math.max(1, Math.round(len / 130)), dash = (len / count) * 0.6;
        for (let i = 0; i < count && n < 120; i++) { const t = (i + 0.5) / count; size.set((ax === bx ? W : dash) * WS, 1, (ax === bx ? dash : W) * WS); m.compose(f2w(ax + (bx - ax) * t, ay + (by - ay) * t, 3), q, size); PLZ.setMatrixAt(n++, m); }
      }
      PLZ.count = n; PLZ.instanceMatrix.needsUpdate = true;
    }
    PLZ.material.color.set(z.both ? '#ffd21f' : z.own < 0 ? '#ffffff' : z.own === me ? '#35d457' : '#ff4a35');
  }

  const syncPosts = createPostLook(ZG); // the filling stations and radio masts in front of the town

  // tank tracks: two dark strips per step that fade into the sand within about 25 s (one instanced mesh)
  const TRK = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 700);
  TRK.userData.scenic = true; TRK.frustumCulled = false; TRK.count = 0; TRK.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(700 * 3), 3); ZG.add(TRK);
  const _tm = new THREE.Matrix4(), _tq = new THREE.Quaternion(), _ts = new THREE.Vector3(), _tc = new THREE.Color(), TRK_DARK = new THREE.Color(0x2a1f14), TRK_SAND = new THREE.Color(0xcdb58c), _ax = new THREE.Vector3(0, 1, 0);
  function syncTracks(TR, now) {
    let n = 0;
    for (const t of TR) {
      const age = (now - t.t) / 1000; if (age > 26) continue;
      _tq.setFromAxisAngle(_ax, -t.a); _ts.set(24 * WS, 1, 9 * WS); _tm.compose(f2w(t.x, t.y, 0.9), _tq, _ts); TRK.setMatrixAt(n, _tm);
      _tc.copy(TRK_DARK).lerp(TRK_SAND, Math.min(1, age / 26)); TRK.setColorAt(n, _tc); n++;
    }
    TRK.count = PERF.on ? 0 : n; TRK.instanceMatrix.needsUpdate = true; if (TRK.instanceColor) TRK.instanceColor.needsUpdate = true;
  }

  // light of explosions and gunfire: a small pool of point lights, always in the scene (so the shaders never change); intensity 0 when idle
  const LIGHTS = Array.from({ length: 5 }, () => { const l = new THREE.PointLight(0xffaa55, 0, 10, 2); ZG.add(l); return { l, i: 0, t0: 0, d: 1 }; });
  function flashLight(x, y, z, col, inten, dur) {
    if (PERF.on) return; // performance mode (Bene 18.12.2026): no light flashes of muzzles and explosions
    const now = performance.now(); let best = null, bv = 1e9;
    for (const s of LIGHTS) { const cur = s.i * Math.max(0, 1 - (now - s.t0) / (s.d * 1000)); if (cur < bv) { bv = cur; best = s; } }
    if (!best || bv >= inten) return;
    best.i = inten; best.t0 = now; best.d = dur; best.l.color.set(col); best.l.position.copy(f2w(x, y, z));
  }
  function stepLights(now) { for (const s of LIGHTS) { const q = Math.max(0, 1 - (now - s.t0) / (s.d * 1000)); s.l.intensity = s.i * q * q; } }

  // Tauziehen: hundreds of shots keep every light burning and the whole field washed out white, so all lights of muzzles and blasts together (hq-fx included) stay under one sum
  const TUG_LIGHT_SUM = 14;
  function capTugLights() {
    const l = LIGHTS.map((s) => s.l).concat(ZG.children.filter((o) => o.userData.hqfx)), sum = l.reduce((n, o) => n + o.intensity, 0);
    if (sum > TUG_LIGHT_SUM) for (const o of l) o.intensity *= TUG_LIGHT_SUM / sum;
  }

  // decals: craters, wrecks, blood pools
  const decals = new Map();
  const flatMat = (col, op) => new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mWr = flatMat(0x140f0a, 0.45), mSoot = flatMat(0x120d08, 0.2);
  // craters (Ben 20.12.2026): painted once per size class and variant, drawn as one flat picture each: ragged edge, raised rim, dark deep middle, thrown earth and debris. The size c.r of the simulation sets the class: a spot, a crater, a deep hole.
  const CRATER_TEX = new Map();
  function craterTex(cls, v) {
    const key = cls + ':' + v; let t = CRATER_TEX.get(key); if (t) return t;
    const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), cx = N / 2;
    let seed = (cls + 1) * 7919 + v * 104729; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    const inner = [0.46, 0.38, 0.3][cls]; // the crater as a part of the picture's half width; the rest is halo and thrown earth
    const edge = (k, jag) => { const ph = [rnd() * 6, rnd() * 6, rnd() * 6]; const p = []; for (let i = 0; i <= 48; i++) { const a = (i / 48) * 6.2832, w = 1 + jag * (0.5 * Math.sin(a * 3 + ph[0]) + 0.3 * Math.sin(a * 5 + ph[1]) + 0.2 * Math.sin(a * 9 + ph[2])); p.push([cx + Math.cos(a) * cx * inner * k * w, cx + Math.sin(a) * cx * inner * k * w]); } return p; };
    const fill = (pts, style) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = style; g.fill(); };
    const rad = (r0, r1, stops) => { const gr = g.createRadialGradient(cx, cx, cx * r0, cx, cx, cx * r1); for (const [o, col] of stops) gr.addColorStop(o, col); return gr; };
    g.clearRect(0, 0, N, N);
    g.fillStyle = rad(inner * 0.8, 1, [[0, 'rgba(24,16,8,0.4)'], [0.5, 'rgba(24,16,8,0.14)'], [1, 'rgba(24,16,8,0)']]); g.fillRect(0, 0, N, N); // the scorch around it
    if (cls > 0) for (let i = 0; i < 7 + cls * 5; i++) { const a = rnd() * 6.2832, w = 0.05 + rnd() * 0.07, l0 = inner * 1.1, l1 = Math.min(0.97, l0 + 0.18 + rnd() * (0.25 + cls * 0.1)); const gr = g.createLinearGradient(cx + Math.cos(a) * cx * l0, cx + Math.sin(a) * cx * l0, cx + Math.cos(a) * cx * l1, cx + Math.sin(a) * cx * l1); gr.addColorStop(0, 'rgba(30,20,10,0.32)'); gr.addColorStop(1, 'rgba(30,20,10,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(cx + Math.cos(a - w) * cx * l0, cx + Math.sin(a - w) * cx * l0); g.lineTo(cx + Math.cos(a) * cx * l1, cx + Math.sin(a) * cx * l1); g.lineTo(cx + Math.cos(a + w) * cx * l0, cx + Math.sin(a + w) * cx * l0); g.closePath(); g.fill(); } // soft tapered rays of thrown earth
    if (cls > 0) { fill(edge(1.28, 0.35), 'rgba(150,118,78,0.45)'); fill(edge(1.12, 0.3), 'rgba(96,74,48,0.55)'); } // the raised rim of earth
    fill(edge(1, cls ? 0.3 : 0.45), rad(0, inner * 1.05, [[0, 'rgba(6,4,2,0.95)'], [0.6, 'rgba(18,11,6,0.85)'], [1, 'rgba(40,27,15,0.7)']])); // the hole
    if (cls === 2) fill(edge(0.55, 0.3), 'rgba(0,0,0,0.6)'); // deeper in the middle
    for (let i = 0; i < 10 + cls * 10; i++) { const a = rnd() * 6.2832, d = cx * inner * (1.2 + rnd() * (1.0 + cls * 0.5)), r = 0.8 + rnd() * (1 + cls * 0.7); g.fillStyle = rnd() < 0.6 ? 'rgba(34,24,14,0.6)' : 'rgba(150,122,86,0.5)'; g.beginPath(); g.arc(cx + Math.cos(a) * d, cx + Math.sin(a) * d, r, 0, 6.2832); g.fill(); } // clods and debris
    t = new THREE.CanvasTexture(c); t.anisotropy = 4; CRATER_TEX.set(key, t); return t;
  }
  const craterMats = new Map();
  const craterMat = (cls, v) => { const k = cls + ':' + v; let m = craterMats.get(k); if (!m) craterMats.set(k, (m = new THREE.MeshBasicMaterial({ map: craterTex(cls, v), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))); return m; };
  const CRATER_PLANE = new THREE.PlaneGeometry(2, 2), CRATER_SPAN = [2.17, 2.63, 3.33]; // how many radii of the crater the picture covers (1 / inner)
  function craterDecal(c, h) { // c.r: 5-10 spot (grenade), 12-34 crater (shell, mortar), 80+ deep hole (atom bomb)
    const cls = c.r < 11 ? 0 : c.r < 50 ? 1 : 2, v = Math.floor(h) % 4, o = new THREE.Mesh(CRATER_PLANE, craterMat(cls, v));
    o.rotation.x = -Math.PI / 2; o.rotation.z = (h % 628) / 100; o.scale.setScalar(c.r * CRATER_SPAN[cls] * WS); o.position.copy(f2w(c.x, c.y, 0.15)); return o;
  }
  function flatDisc(m, x, y, r, lift) { const o = new THREE.Mesh(FLAT, m); o.rotation.x = -Math.PI / 2; o.scale.setScalar(r * WS); o.position.copy(f2w(x, y, lift)); return o; }
  const flying = new Map(); // wreck -> its group, while the atom bomb still has it in the air
  function syncDecals(CR, WR, tick) {
    const live = new Set([...CR, ...WR]);
    for (const [o, g] of decals) if (!live.has(o) && !o.cp) { dyn.remove(g); freeOwned(g); decals.delete(o); } // freeOwned: the merged geometry of a baked wreck (wreck-bake.js)
    for (const c of CR) if (!decals.has(c)) { // a scar stays: scorched ring, the crater itself and scattered bits (a burnt vehicle leaves only the scorch)
      const g = new THREE.Group(), h = Math.abs(Math.sin(c.x * 12.9898 + c.y * 78.233)) * 43758.5453; if (c.soot) g.add(flatDisc(mSoot, c.x, c.y, c.r * 1.3, 0.1)); else g.add(craterDecal(c, h)); // a burnt vehicle leaves only the scorch
      g.userData.scenic = true; dyn.add(g); decals.set(c, g); }
    for (const w of WR) if (!decals.has(w)) { const g = new THREE.Group(); g.userData.scenic = true; g.userData.team = 2; g.add(flatDisc(mWr, w.x, w.y, HAS_WRECK[w.kind] ? 24 : 8, 0.18));
      let live = null; // a vehicle that has just died keeps its parts and plays its own destruction (death-fx.js); afterwards it is merged like any wreck
      if (HAS_WRECK[w.kind]) { const moves = !PERF.on && deaths.wants(w, tick), raw = buildWreck(w.kind, ((w.x * 7.31 + w.y * 3.17) % 100) / 100, MANNED.has(w.kind) ? (w.lv > 1 ? 'L' + w.lv : '') + '@' + (w.fac || '') : '', moves), body = moves ? raw : bakeWreck(raw, !!AIR[w.kind]); body.scale.setScalar(usc(w.kind)); body.position.copy(f2w(w.x, w.y)); body.rotation.y = -w.a; body.userData.fall = w; g.add(body); if (moves) live = body; }
      dyn.add(g); if (live) deaths.add(w, live); decals.set(w, g); if (w.nuke) flying.set(w, g); }
    for (const [w, g] of flying) { // the hull tumbles through the air; its scorch mark shows where it comes down
      const q = Math.min(1, (performance.now() - w.t0) / (NUKE_FLY * 1000)), disc = g.children[0], body = g.children[1];
      disc.visible = q >= 1;
      if (body) {
        body.position.copy(f2w(w.fx + (w.x - w.fx) * q, w.fy + (w.y - w.fy) * q, 420 * 4 * q * (1 - q)));
        body.rotation.set(q * Math.PI * 4, -w.a, q * Math.PI * 2);
      }
      if (q >= 1 || !decals.has(w)) flying.delete(w);
    }
  }

  // corpses: a soldier sags at the knees and falls over as a whole body (same size and weapon as alive), lies 30 s, a blood pool grows
  const OLD_DEATH = (new URLSearchParams(location.search).get('old') || '').split(',').includes('death');
  const HELI_UP = 0.5, HELI_BELLY = 0.55, HELI_CLEAR = 0.4; // world units: extra flying height (least); height of the belly of a helicopter / bomber over its own origin; clearance over the highest roof
  let airT = -1, airTop = 0; // the roof of the highest standing house, once per frame (aircraft fly above it all the time)
  const airLift = () => Math.max(HELI_UP, airTop + HELI_CLEAR - HELI_BELLY); // the lift of every aircraft
  const FLY = 0.7; // seconds in the air after a grenade
  const NUKE_FLY = 1.9; // ... after an atom bomb
  const HURL = 0.55, BOUNCE = 0.35; // after a tank shell: seconds of the long flight and of the one bounce behind it
  // the loose limbs of a man flung by a tank shell: they flail in the air and come to rest sprawled (seed: his own random numbers)
  function flail(body, a, s) {
    const d = body.dyn; if (!d?.legs) return;
    const air = Math.max(0, 1 - a / (HURL + BOUNCE)), wave = (i) => Math.sin(a * (17 + 7 * s[i]) + s[i + 1] * 6.283) * air;
    const rest = 0.18 + 0.82 * air; // at rest he lies flat: legs nearly straight, arms and weapon on his chest, nothing sticking into the ground or up into the air
    d.legs.forEach((l, i) => { l.hip.rotation.z = (i ? -0.55 : 0.75) * rest + 1.1 * wave(i); l.knee.rotation.z = -0.5 * rest - 0.8 * Math.abs(wave(i + 2)); l.foot.rotation.z = 0.4 * wave(i + 1) - 0.5 * (1 - air); l.foot.rotation.y = 0; });
    if (d.ag) { d.ag.rotation.z = 0.9 * air + 1.6 * wave(3); d.ag.rotation.x = 0.8 * wave(4); }
    if (d.la) { d.la.rotation.z = -1.2 * air - 0.1 + 1.6 * wave(5); d.la.rotation.x = -0.9 * wave(2); }
    d.up.rotation.z = 0.35 * air + 0.3 * wave(1); d.up.rotation.x = 0.25 * wave(4);
  }
  const corpses = new Map();
  // What a corpse owns alone (skinned body geometry and bone texture, limb hulls, blood pool, the stump of a beheaded man) is released when it is removed.
  // Geometries every soldier shares (the unit cubes of the kit...) are found once by building two soldiers and comparing: those stay.
  let sharedGeo = null;
  const geoSet = (root) => { const s = new Set(); root.traverse((o) => { if (o.geometry) s.add(o.geometry); }); return s; };
  function freeCorpse(e) {
    if (!sharedGeo) { const a = geoSet(buildUnit('sol', false, false, true, 'ak').group), b = geoSet(buildUnit('sol', true, false, true, 'uzi').group); sharedGeo = new Set([...a].filter((g) => b.has(g))); }
    e.g.traverse((o) => { if (o.geometry && !sharedGeo.has(o.geometry)) o.geometry.dispose(); if (o.skeleton) o.skeleton.dispose(); });
    const st = e._sd && e._sd.stump; if (st) { st.geometry.dispose(); st.material.dispose(); }
  }
  const FREEZE = 6; // seconds after the landing: pose, pool and weapon no longer change (soldier-death.js timelines end well before)
  const _cdir = new THREE.Vector3(), _cax = new THREE.Vector3();
  const mBlood1 = flatMat(0x5f0a0c, 0.82), mBlood2 = flatMat(0x3c0508, 0.75), mDrop = flatMat(0x6e0c0e, 0.8);
  function syncCorpses(CP, ME, now) {
    const live = new Set(CP);
    for (const [c, e] of corpses) if (!live.has(c)) { dyn.remove(e.g); freeCorpse(e); corpses.delete(c); }
    for (const c of CP) {
      let e = corpses.get(c);
      if (e && e.frozen) continue; // lies still for good: no posing, no allocation, no matrix walk
      if (!e) {
        SKIN_ROLL.seed = c.id; SKIN_ROLL.n = 0; // the fallen man keeps his look
        const g = new THREE.Group(), pivot = new THREE.Group(), body = buildUnit('sol', c.team !== ME, false, true, c.w || '');
        SKIN_ROLL.seed = null;
        body.group.scale.setScalar(usc('sol')); pivot.add(body.group); g.add(pivot);
        const shape = new THREE.Shape(), br = c.br;
        for (let i = 0; i < 12; i++) { const an = (i * Math.PI) / 6; const p = [Math.cos(an) * br[i], Math.sin(an) * br[i]]; i ? shape.lineTo(p[0], p[1]) : shape.moveTo(p[0], p[1]); }
        const pool = new THREE.Mesh(new THREE.ShapeGeometry(shape), mBlood1);
        pool.rotation.x = -Math.PI / 2; pool.position.copy(f2w(c.x + Math.cos(c.fd) * 11, c.y + Math.sin(c.fd) * 11, 0.1)); pool.position.sub(f2w(c.x, c.y, 0));
        const pool2 = new THREE.Mesh(pool.geometry, mBlood2); pool2.rotation.x = -Math.PI / 2; pool2.scale.setScalar(0.55); pool2.position.copy(pool.position); pool2.position.y += 0.002;
        g.add(pool, pool2);
        g.position.copy(f2w(c.x, c.y, 0));
        g.userData.scenic = true; g.userData.team = 2; dyn.add(g);
        e = { g, pivot, pool, pool2, man: body };
        corpses.set(c, e);
      }
      let a = (now - c.t0) / 1000, k = Math.min(1, a / 0.7), th = (k * k * Math.PI) / 2;
      e.pivot.scale.y = 1 - 0.12 * Math.sin(Math.min(1, a / 0.7) * Math.PI); // the knees give way while falling
      const body = e.pivot.children[0];
      if (c.nuke) { // the atom bomb: high up and far out, turning over and over
        const q = Math.min(1, a / NUKE_FLY), mid = 14 * WS * (1 - q);
        e.g.position.copy(f2w(c.fx + (c.x - c.fx) * q, c.fy + (c.y - c.fy) * q, 0));
        e.pivot.position.y = 560 * 4 * q * (1 - q) * WS * (0.6 + c.s[0] * 0.6) + mid; body.position.y = -mid;
        e.pivot.scale.y = 1;
        th = q * (6 * Math.PI + Math.PI / 2);
        flail(e.man, a, c.s);
        a -= NUKE_FLY;
      } else if (c.tank) { // hit by a tank shell: thrown far back, two somersaults, one bounce, then he skids to rest
        const q = Math.min(1, a / HURL), q2 = Math.max(0, Math.min(1, (a - HURL) / BOUNCE)), at = 0.8 * q + 0.2 * (1 - (1 - q2) ** 2), mid = 14 * WS * (1 - q);
        e.g.position.copy(f2w(c.fx + (c.x - c.fx) * at, c.fy + (c.y - c.fy) * at, 0));
        e.pivot.position.y = (110 * 4 * q * (1 - q) + 24 * 4 * q2 * (1 - q2)) * WS + mid; body.position.y = -mid;
        e.pivot.scale.y = 1;
        th = q * ((4 * Math.PI) / 0.97 + Math.PI / 2); // the factor below is 0.97: two whole turns, then flat like the others
        flail(e.man, a, c.s);
        a -= HURL + BOUNCE;
      } else if (c.fx !== undefined) { // blown away by a grenade: an arc with one somersault, turning around the middle of the body until it lands
        const q = Math.min(1, a / FLY), mid = 14 * WS * (1 - q);
        e.g.position.copy(f2w(c.fx + (c.x - c.fx) * q, c.fy + (c.y - c.fy) * q, 0));
        e.pivot.position.y = 80 * 4 * q * (1 - q) * WS + mid; body.position.y = -mid;
        th = q * (2 * Math.PI + Math.PI / 2);
        a -= FLY; // the blood only starts where the body comes down
      }
      const gr = Math.min(1, Math.max(0, (a - 0.35) / 2.2));
      const dir = _cdir.set(Math.cos(c.fd), 0, Math.sin(c.fd)), axis = _cax.set(0, 1, 0).cross(dir).normalize();
      e.pivot.quaternion.setFromAxisAngle(axis, th * 0.97);
      if (!OLD_DEATH) poseDeath(e, a, c, usc('sol')); // how he goes down depends on what hit him (soldier-death.js); ?old=death shows the former plank fall
      const R = c.R * Math.pow(gr, 0.6) * WS;
      e.pool.visible = e.pool2.visible = gr > 0 && BLOOD.on; e.pool.scale.setScalar(Math.max(R, 1e-4)); e.pool2.scale.setScalar(Math.max(R * 0.55, 1e-4));
      if (a >= FREEZE) { e.g.updateMatrixWorld(true); e.g.matrixWorldAutoUpdate = false; e.frozen = true; } // the subtree keeps its last matrices
    }
  }

  // ----- effects: tracers, flashes, particles, mortar shells -----
  const BEAMS = 1500;
  const mkBeam = (mat) => { const m = new THREE.InstancedMesh(BOX, mat, BEAMS); m.count = 0; m.frustumCulled = false; dyn.add(m); return m; };
  const glowBeams = mkBeam(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
  const coreBeams = mkBeam(new THREE.MeshBasicMaterial({ color: 0xfff2c0 }));
  const smokeBeams = mkBeam(new THREE.MeshBasicMaterial({ color: 0x6d7278, transparent: true, opacity: 0.6, depthWrite: false })); // normal blending: shows against the bright field, where a glow does not
  const rocketBeams = mkBeam(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Color(), X = new THREE.Vector3(1, 0, 0);
  function beam(mesh, a, b, thick, col) {
    if (mesh.count >= BEAMS) return;
    _b.subVectors(b, a); const len = _b.length() || 1e-4; _b.divideScalar(len);
    _q.setFromUnitVectors(X, _b); _s.set(len, thick, thick);
    _a.addVectors(a, b).multiplyScalar(0.5);
    _m.compose(_a, _q, _s);
    mesh.setMatrixAt(mesh.count, _m);
    if (col) mesh.setColorAt(mesh.count, col);
    mesh.count++;
  }
  const NP = 700;
  const parts = [];
  for (let i = 0; i < NP; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, transparent: true, depthWrite: false })); s.visible = false; dyn.add(s); parts.push(s); }
  const fxMeshes = new Map(); // S.fx entries that draw something flat or glowing
  const gradTex = (stops) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach(([o, col]) => r.addColorStop(o, col)); g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const blastTex = gradTex([[0, 'rgba(255,200,90,1)'], [1, 'rgba(255,90,20,0)']]);
  // no flat rings on the ground round a blast or an area hit (Bene 23.12.2026): smoke, dust, fire and the crater show it
  const shells = new Map();
  /** Builds the shaders of an effect that is not visible yet, in the background: the bomb falls for 5 s, by then they are ready (else the picture froze at the blast). */
  function warmUp(o) { const t = renderer.getRenderTarget(); try { renderer.setRenderTarget(composer.readBuffer); renderer.compileAsync(o, camera, scene).catch(() => {}); } catch { /* built at the blast then */ } renderer.setRenderTarget(t); }
  const healFx = createHealFx(dyn, WS), healAt = (u, truck) => { const e = unitMap.get(u); return e ? e.group.position.clone().setY(e.group.position.y + (truck ? 25 : U[u.t]?.air ? 0 : u.t === 'sol' ? 9 : 11) * Q * WS * USC) : null; }; // from the roof of the truck to the middle of the unit (its group is hidden while far-batch.js draws it)
  const crateFx = createCrateFx(dyn), racketFx = createRacketFx(dyn), strikeFx = createStrikeFx(dyn), gunshipFx = createGunshipFx(dyn), nukeFx = createNukeFx(dyn, warmUp), falloutFx = createFalloutFx(dyn), molotovFx = createMolotovFx(dyn, f2w); // the fire of the Molotov thrower (molotov-fx.js)
  attachFlames(dyn, { hq: HQ.on, skip: () => PERF.on }); // the flames of every fire: one instanced mesh, empty (and not drawn) while nothing burns or in the performance mode
  const flameAt = (x, y, h, size, power, dt) => { if (!PERF.on) { const p = f2w(x, y, h); flameFire(p.x, p.y, p.z, size * WS, power, dt); shot.burn(p, size, power, dt); } }; // a fire at a field point: size = radius of its foot (field units), power 1 = a wreck
  const bombFx = createBombFx(dyn, f2w, (...a) => flashLight(...a)); // the bomber's bombs and their explosions (bomb-fx.js)
  const rocketFx = createRocketFx(dyn, f2w, (...a) => flashLight(...a)); // the rockets of the Babushka (rocket-fx.js)
  const tankShells = createTankShells({ dyn, S: Q * WS, scale: USC }); // empty cases thrown out by the tanks (tank-recoil.js)
  const shot = createShotFx({ dyn, unitMap, flash: (...a) => flashLight(...a) }); // muzzle anchors, flashes, tracers, casings, impacts (shot-fx.js)
  const deaths = makeDeaths({ burst: (x, y, z, k) => shot.burst(x, y, z, k), emit: shot.emit, CELL: shot.CELL, sparks: shot.kit.sparks, flameAt: (x, y, h, size, power, dt) => flameAt(x, y, h, size, power, dt), debris: (o) => debris.burst(o) });
  // the yard: workers at their work site (yard-crew.js) and the traffic between the buildings (yard-life.js); ?old=workers shows the former figures
  const OLD_CREW = (new URLSearchParams(location.search).get('old') || '').split(',').includes('workers');
  const yardG = new THREE.Group(); dyn.add(yardG);
  const yardCrew = OLD_CREW ? null : createYardCrew({ parent: yardG, usc: USC, picks, fx: shot }), yardLife = OLD_CREW ? null : createYardLife({ parent: yardG, usc: USC, fx: shot });
  const tacNewFx = createTacNewFx(dyn); // parachutes, their plane and the own mines (tac-new-fx.js)
  const empFx3 = createEmpFx(dyn); // the EMP on the ground: marker, dome, shock ring, arcs (emp-fx.js)
  let boom = 0; // 0..1: the table shaking under an atom bomb, on top of the ordinary shake and past its limit
  const SHELL_N = 18;
  const shellBody = new THREE.SphereGeometry(1, 10, 8);

  function wpShell(s, k) {
    const FA = ART_FA, HZ = 1800, dX = s.x1 - s.x0, dY = s.y1 - s.y0;
    k = Math.max(0, Math.min(1, k));
    if (k < FA) { const q = 1 - (1 - k / FA) ** 2, dl = Math.hypot(dX, dY) || 1, hd = (HZ / Math.tan((78 * Math.PI) / 180)) * q; return [s.x0 + (dX / dl) * hd, s.y0 + (dY / dl) * hd, (s.z0 || 6) + HZ * q]; } // shot out of the barrel: fastest at the muzzle
    const q = (k - FA) / (1 - FA);
    return [s.x1 - dX * 0.1 * (1 - q), s.y1 - dY * 0.1 * (1 - q), HZ * (1 - Math.max(0, 2 * q - 1) ** 4)]; // stays high for half the way down, then slams down at twice the speed
  }
  const shellPos = (s, k) => { const w = wpShell(s, k), p = f2w(w[0], w[1], w[2]); return k < ART_FA ? p.add(shot.shellOff(s, k, k > 0 ? f2w(s.x0, s.y0, s.z0 || 6) : p, ART_FA)) : p; }; // the picture leaves the muzzle of the model (shot-fx.js)

  const nadeGeo = new THREE.SphereGeometry(1, 8, 6), nadeMat = new THREE.MeshBasicMaterial({ color: 0x55603a }), missileMat = new THREE.MeshBasicMaterial({ color: 0xd9d4c4 });
  const lobbed = new Map();
  // the Stinger's missile: a dark body with a red nose along its flight, a flame behind it and a smoke trail that widens
  function stinger(o) {
    const high = planeZ(o.tg), z = high === undefined ? o.z : o.z * (1 + (high / 75 - 1) * Math.min(1, o.z / 75)); // 75: the height the rules let it climb to (STINGER.air)
    const T = (o.trail ??= []), p = f2w(o.x, o.y, z), last = T[T.length - 1];
    if (!last || !last.equals(p)) T.push(p);
    if (T.length > 24) T.shift();
    for (let i = 1; !PERF.on && i < T.length; i++) beam(smokeBeams, T[i - 1], T[i], (3 + 9 * (1 - i / T.length)) * WS);
    if (T.length < 2) return;
    const dir = p.clone().sub(T[T.length - 2]).normalize(), at = (d) => p.clone().addScaledVector(dir, d * WS);
    beam(rocketBeams, at(-14), at(10), 7 * WS, rgb('40,48,58'));
    beam(rocketBeams, at(10), at(17), 6 * WS, rgb('230,50,35'));
    beam(rocketBeams, at(-28), at(-14), 6 * WS, rgb('255,150,30'));
  }
  function syncLobbed(nades, missiles, beams, sting) {
    const live = new Set([...nades, ...missiles.filter((o) => !o.sting)]);
    for (const [o, m] of lobbed) if (!live.has(o)) { dyn.remove(m); lobbed.delete(o); }
    for (const o of missiles) if (o.sting) sting(o);
    for (const o of live) {
      let m = lobbed.get(o);
      if (!m) { m = new THREE.Mesh(nadeGeo, o.T ? nadeMat : missileMat); m.scale.setScalar((o.T ? 4.5 : 6) * WS); dyn.add(m); lobbed.set(o, m); }
      if (o.T) { // grenade: a flat lob
        const k = Math.min(1, o.t / o.T), h = 14 + 0.22 * Math.hypot(o.x1 - o.x0, o.y1 - o.y0) * 4 * k * (1 - k) - 14 * k;
        m.position.copy(f2w(o.x0 + (o.x1 - o.x0) * k, o.y0 + (o.y1 - o.y0) * k, h));
      } else {
        m.position.copy(f2w(o.x, o.y, o.z));
        const last = o.trail?.[o.trail.length - 1];
        o.trail ??= [];
        if (!last || last.x !== o.x || last.y !== o.y || last.z !== o.z) o.trail.push({ x: o.x, y: o.y, z: o.z });
        if (o.trail.length > 18) o.trail.shift();
        for (let i = 1; i < o.trail.length; i++) { const a = o.trail[i - 1], c = o.trail[i]; beams(f2w(a.x, a.y, a.z), f2w(c.x, c.y, c.z), i / o.trail.length); }
      }
    }
  }

  // units whose time is up: a see-through copy rises, gets thin and tall and is gone, inside a column of light
  const ascending = new Map(), holoModels = new Map();
  function syncAscend(list, ME, now, beam) {
    const live = new Set(list);
    for (const [a, g] of ascending) if (!live.has(a)) { dyn.remove(g); ascending.delete(a); }
    for (const a of list) {
      const q = Math.min(1, (now - a.t0) / ASCEND_MS), lift = 520 * q * q;
      let g = ascending.get(a);
      if (!g && ascending.size < 80) { // a whole wave leaves at once: one model per kind, copied
        const en = a.team !== ME, key = a.k + (a.w || '') + en + cver;
        if (!holoModels.has(key)) holoModels.set(key, buildUnit(a.k, en, true, a.k !== 'sol' || !!a.w, a.w).group);
        g = holoModels.get(key).clone(); g.rotation.set(0, -a.a, 0); dyn.add(g); ascending.set(a, g);
      }
      if (g) { g.position.copy(f2w(a.x, a.y, lift)); { const s = usc(a.k); g.scale.set(s * (1 - 0.8 * q), s * (1 + 1.6 * q), s * (1 - 0.8 * q)); } }
      beam(f2w(a.x, a.y, 0), f2w(a.x, a.y, 60 + lift), 1 - q);
    }
  }

  function syncShells(list, bat) {
    const live = new Set(bat ? list : []);
    for (const [s, e] of shells) if (!live.has(s)) { dyn.remove(e.g); shells.delete(s); }
    for (const s of live) {
      let e = shells.get(s);
      if (!e) {
        const g = new THREE.Group();
        const body = new THREE.Mesh(shellBody, new THREE.MeshBasicMaterial({ color: 0x2b2822 }));
        const nose = new THREE.Mesh(shellBody, new THREE.MeshBasicMaterial({ color: 0x8d8166 }));
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color: 0xffbe5a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
        const trail = Array.from({ length: SHELL_N }, () => { const t = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color: rgb('205,198,182'), transparent: true, depthWrite: false })); g.add(t); return t; });
        const shadow = new THREE.Mesh(FLAT, new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.visible = false;
        g.add(body, nose, glow, shadow);
        dyn.add(g);
        e = { g, body, nose, glow, trail, shadow };
        shells.set(s, e);
      }
      const f = Math.min(1, s.t / s.T), FA = ART_FA;
      const h = shellPos(s, f), hb = shellPos(s, f - 0.006), dir = h.clone().sub(hb);
      if (dir.lengthSq() < 1e-12) dir.set(1, 0, 0);
      dir.normalize();
      e.body.position.copy(h); e.body.scale.set(7 * 1.6 * WS, 3.2 * 1.6 * WS, 3.2 * 1.6 * WS); e.body.quaternion.setFromUnitVectors(X, dir);
      e.nose.position.copy(h).addScaledVector(dir, 3.5 * 1.6 * WS); e.nose.scale.set(3 * 1.6 * WS, 2.2 * 1.6 * WS, 2.2 * 1.6 * WS); e.nose.quaternion.copy(e.body.quaternion);
      e.glow.position.copy(hb); e.glow.scale.setScalar(2 * 16 * WS);
      if (f >= FA) { const w0 = wpShell(s, f), lo = 1 - w0[2] / 1800; e.shadow.visible = true; e.shadow.position.copy(f2w(w0[0], w0[1], 0.3)); e.shadow.scale.set((2 + 6 * lo * lo) * 1.8 * WS, (2 + 6 * lo * lo) * 1.8 * WS, 1); e.shadow.material.opacity = 0.05 + 0.5 * lo * lo; }
      else e.shadow.visible = false;
      for (let i = 0; i < SHELL_N; i++) {
        const t = e.trail[i], kk = Math.max(0, f - (i + 1) * 0.011);
        if ((kk < FA) !== (f < FA)) { t.visible = false; continue; }
        const q = 1 - (i + 1) / SHELL_N;
        t.visible = true; t.position.copy(shellPos(s, kk)); t.scale.setScalar((1.5 + 4 * (1 - q)) * 2 * 1.4 * WS); t.material.opacity = 0.5 * q;
      }
    }
  }

  // flame throwers: a stream of soft fire clouds that shoots out of the nozzle, rolls on to the target and bursts there
  const fireTex = [1, 2, 3].map((seed) => { // soft, torn cloud: round falloff broken up by value noise (like the fog)
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const g = c.getContext('2d'), img = g.createImageData(96, 96);
    const hash = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453; return v - Math.floor(v); };
    const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v); return (hash(i, j) * (1 - s) + hash(i + 1, j) * s) * (1 - t) + (hash(i, j + 1) * (1 - s) + hash(i + 1, j + 1) * s) * t; };
    for (let y = 0; y < 96; y++) for (let x = 0; x < 96; x++) {
      const n = 0.55 * noise(x / 22, y / 22) + 0.3 * noise(x / 11, y / 11) + 0.15 * noise(x / 5.5, y / 5.5);
      const d = Math.hypot(x - 47.5, y - 47.5) / 47.5 + (n - 0.5) * 0.7, k = Math.max(0, 1 - d), p = (y * 96 + x) * 4;
      img.data[p] = img.data[p + 1] = img.data[p + 2] = 255;
      img.data[p + 3] = 255 * Math.min(1, k * k * (3 - 2 * k) * (0.5 + n));
    }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
  const fire = [], FIRE_MAX = 1200, FIRE_SPEED = 1100; // field units per second: how fast the front leaves the nozzle
  function syncFlames(jets) {
    const now = performance.now() / 1000, list = jets ? [...jets].map(([id, f]) => ((f.id = id), f)).filter((f) => !f.hide) : [];
    const most = Math.max(7, Math.floor(FIRE_MAX / Math.max(1, list.length) / 2.4));
    let used = 0;
    // one cloud at (x, y, h): radius in field units, colour, opacity, glowing (additive) or solid (shows on the light floor)
    const puff = (x, y, h, size, r, gr, b, o, glow, rot) => {
      if (used >= FIRE_MAX || o <= 0.01) return;
      let s = fire[used];
      if (!s) { s = new THREE.Sprite(new THREE.SpriteMaterial({ map: fireTex[used % 3], transparent: true, depthWrite: false })); dyn.add(s); fire.push(s); }
      used++; s.visible = true; s.position.copy(f2w(x, y, h)); s.scale.setScalar(size * 2 * WS);
      const m = s.material;
      m.blending = glow ? THREE.AdditiveBlending : THREE.NormalBlending; m.color.setRGB(r, gr, b); m.opacity = o; m.rotation = rot;
    };
    const fp = (x, y, h, size, age, seed, kind, a) => { const w = f2w(x, y, h); flamePuff(w.x, w.y, w.z, size * WS, age, seed, kind, a); }; // flame-kit.js: one torn ball (kind 1) or tongue (kind 0) of fire
    for (const f of list) {
      const dx = f.x2 - f.x, dy = f.y2 - f.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, a = Math.min(1, f.l / 0.18);
      const nz = shot.nozzle(f.id), sx = nz ? nz.x : f.x + ux * 14, sy = nz ? nz.y : f.y + uy * 14, h0 = nz ? nz.h : 14, len = Math.max(1, Math.hypot(f.x2 - sx, f.y2 - sy)); // out of the nozzle of the model (shot-fx.js)
      f.reach = Math.min(len, (f.reach || 0) + Math.min(0.05, now - (f.at || now)) * FIRE_SPEED); f.at = now;
      const hot = f.hot ? 1 : 0, big = hot ? 1.55 : 1; // the Lobster's jet: broader, denser and whiter, it burns hotter than the Scorcher's
      const front = f.reach / len, n = Math.min(most, Math.max(10, Math.round(len / (hot ? 15 : 18)))), flow = (now * 1100 * n / len / 3) % 1;
      for (let k = 0; k < n; k++) {
        const q = (k + flow) / n;
        if (q > front) break;
        const wob = (Math.sin(now * 11 + k * 1.7 + f.seed) + 0.6 * Math.sin(now * 23 - k * 2.9)) * q * 11;
        const x = sx + ux * len * q - uy * wob, y = sy + uy * len * q + ux * wob, h = h0 + (9 - h0) * q + Math.sin(now * 9 + k * 1.3 + f.seed) * q * 7;
        const tip = front < 1 ? 1 + 0.8 * Math.max(0, 1 - (front - q) * 5) : 1; // the front rolls up while it is still flying
        const size = (9 + 50 * Math.pow(q, 0.8)) * tip * big, rot = k * 1.9 + now * (k % 2 ? 2.2 : -1.8), soft = a * Math.min(1, 0.35 + k / 3);
        if (!PERF.on) { // flame-kit.js: round, torn balls of fire, white hot at the nozzle, cooler towards the target (performance mode: the old clouds below)
          const sd = f.seed + k * 7.3, ag = (hot ? 0.06 : 0.12) + (hot ? 0.5 : 0.62) * q;
          fp(x, y, h, size * 0.9, ag, sd, 1, soft * (0.8 - 0.3 * q)); if (q < 0.6) fp(x, y, h + 1, size * 0.5, ag * 0.45, sd + 1, 1, soft * (0.9 - q));
          continue;
        }
        puff(x, y, h, size * 1.5, 1, 0.4 - 0.3 * q + hot * 0.12, 0.03, soft * (hot ? 0.24 : 0.16), true, -rot); // warm haze around the stream
        puff(x, y, h, size, 1, 0.66 - 0.5 * q + hot * 0.16, 0.06 - 0.04 * q, soft * (0.66 - 0.28 * q), false, rot); // orange to deep red
        if (q < 0.7) puff(x, y, h + 1, size * 0.55, 1, 0.82 - 0.4 * q, 0.45 - 0.5 * q, soft * (0.75 - q), true, rot * 1.4); // bright core
        if (hot && q < 0.8) puff(x, y, h + 2, size * 0.36, 1, 0.97 - 0.2 * q, 0.85 - 0.6 * q, soft * (0.9 - q), true, -rot * 1.8); // white heat
        if (hot && q < 0.2) puff(x, y, h + 2, size * 0.5, 0.35, 0.6, 1, soft * (0.8 - q * 3), true, rot * 2); // blue root
      }
      if (PERF.on) puff(sx, sy, 14, 15 * big, 1, 0.75 + hot * 0.15, 0.45 + hot * 0.35, a * 0.8, true, now * 6); // glow at the nozzle
      else fp(sx, sy, 14, 11 * big, 0.02, f.seed, 1, a * 0.9);
      const hit = Math.max(0, Math.min(1, (front - 0.85) / 0.15)) * a; // the burst only once the fire has arrived
      if (hit <= 0) continue;
      const beat = 1 + 0.1 * Math.sin(now * 13 + f.seed);
      if (!PERF.on) { // the burst at the target: tongues of fire roll up round it, a bright heart, thin smoke (performance mode: the old clouds below)
        for (let i = 0; i < 9; i++) { const up = (now * 1.3 + i / 9 + f.seed) % 1, an = i * 0.9 + now * 1.4; fp(f.x2 + Math.cos(an) * 22 * (0.5 + up), f.y2 + Math.sin(an) * 22 * (0.5 + up), 6 + up * 30, (13 + 13 * up) * beat * big, up * 0.7, f.seed + i * 3.1, 0, hit * Math.min(1, up * 6)); }
        fp(f.x2, f.y2, 14, 30 * beat * big, 0.08, f.seed + 9, 1, hit * 0.85);
        for (let i = 0; i < 3; i++) { const up = (now * 0.6 + i / 3 + f.seed * 0.37) % 1; puff(f.x2 + up * 34, f.y2 - up * 20, 40 + up * 90, 30 + 40 * up, 0.16, 0.13, 0.12, hit * 0.3 * Math.sin(Math.PI * up), false, i * 2 + now * 0.4); }
        continue;
      }
      puff(f.x2, f.y2, 8, 150 * beat * big, 1, 0.4 + hot * 0.15, 0.06, hit * 0.26, true, now * 0.5); // glow on the ground
      for (let i = 0; i < 7; i++) { // clouds of fire rolling up around the target
        const up = (now * 1.3 + i / 7 + f.seed) % 1, an = i * 0.9 + now * 1.4, fade = Math.sin(Math.PI * Math.min(1, up * 0.9 + 0.1));
        puff(f.x2 + Math.cos(an) * 20 * (0.5 + up), f.y2 + Math.sin(an) * 20 * (0.5 + up), 8 + up * 70, (30 + 34 * up) * beat * big, 1, 0.55 - 0.42 * up + hot * 0.14, 0.03, hit * fade * 0.6, false, an);
      }
      for (let i = 0; !PERF.on && i < 3; i++) { // thin smoke drifting off
        const up = (now * 0.6 + i / 3 + f.seed * 0.37) % 1;
        puff(f.x2 + up * 34, f.y2 - up * 20, 40 + up * 90, 30 + 40 * up, 0.16, 0.13, 0.12, hit * 0.3 * Math.sin(Math.PI * up), false, i * 2 + now * 0.4);
      }
      puff(f.x2, f.y2, 14, 36 * beat * big, 1, 0.75 + hot * 0.2, 0.35 + hot * 0.4, hit * (hot ? 0.8 : 0.6), true, -now * 3);
    }
    for (let i = used; i < fire.length; i++) fire[i].visible = false;
  }

  // building sites: a scaffold growing with the progress, dust and welding sparks around it
  const scaffolds = [];
  function syncSites(sites, PT, dt) {
    let i = 0;
    for (const s of sites || []) {
      let g = scaffolds[i];
      if (!g) {
        g = new THREE.Group();
        const box = new THREE.BoxGeometry(1, 1, 1);
        g.add(new THREE.LineSegments(new THREE.EdgesGeometry(box), new THREE.LineBasicMaterial({ color: 0xffc94a, transparent: true, opacity: 0.95 })));
        g.add(new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: 0xffb030, transparent: true, opacity: 0.14, depthWrite: false })));
        for (let k = 1; k < 4; k++) { const floor = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(1, 1)), g.children[0].material); floor.rotation.x = -Math.PI / 2; floor.position.y = k / 4 - 0.5; g.add(floor); }
        dyn.add(g); scaffolds.push(g);
      }
      i++;
      const q = 1 - s.left / RT.buildTicks, size = s.u ? 120 : 200, high = (s.u ? 75 : 130) * (0.12 + 0.88 * q);
      g.visible = true; g.position.copy(f2w(s.x, s.y, high / 2)); g.scale.set(size * WS, high * WS, size * WS);
      if (Math.random() < dt * (s.u ? 8 : 22)) PT.push({ x: s.x + (Math.random() - 0.5) * size, y: s.y + (Math.random() - 0.5) * size, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30, h: 4, vh: 22, l: 0.9, m: 0.9, s: s.u ? 6 : 11, k: 0, c: '190,170,135' });
      if (Math.random() < dt * (s.u ? 5 : 14)) { const x = s.x + (Math.random() - 0.5) * size * 0.8, y = s.y + (Math.random() - 0.5) * size * 0.8; for (let k = 0; k < 4; k++) PT.push({ x, y, vx: (Math.random() - 0.5) * 120, vy: (Math.random() - 0.5) * 120, h: high, vh: 20 + Math.random() * 40, l: 0.3, m: 0.3, s: 4, k: 1 }); }
    }
    for (; i < scaffolds.length; i++) scaffolds[i].visible = false;
  }

  // turns the gun of the shooting helicopter onto its target and remembers where the rounds start and end
  function aimGun(f) {
    let me = null, foe = null, air = false;
    for (const [u, e] of unitMap) { if (u.id === f.src) me = e; if (u.id === f.tg) { foe = e; air = !!U[u.t].air; } }
    f.to = foe ? foe.group.position.clone() : f2w(f.x2, f.y2, 0);
    f.to.y += (air ? 26 : 5) * WS * USC; // the body of what is shot at
    const gun = me?.dyn.gun;
    if (!gun) { f.from = f2w(f.x, f.y, 70); return; }
    me.group.updateMatrix();
    const d = f.to.clone().applyMatrix4(me.group.matrix.clone().invert()).sub(gun.position);
    gun.rotation.set(0, Math.atan2(-d.z, d.x), Math.atan2(d.y, Math.hypot(d.x, d.z)));
    gun.updateMatrix();
    f.from = new THREE.Vector3(GUN_LENGTH * WS, 0, 0).applyMatrix4(gun.matrix).applyMatrix4(me.group.matrix);
  }
  function syncFx(S, ME, PT, CR, WR, dt) {
    const live = new Set(S.fx);
    for (const [f, e] of fxMeshes) if (!live.has(f)) { dyn.remove(e.g); fxMeshes.delete(f); }
    for (const f of S.fx) {
      if (PERF.on && (f.wave || f.sp || f.spl || f.dust)) continue; // performance mode (Bene 18.12.2026): no explosions, smoke and dust; the crater stays
      if (f.wave) { // pressure wave of a grenade: earth thrown outward, each clod its own way, so no ring forms
        if (!f.p) {
          f.p = 1;
          for (let i = 0; i < 18; i++) { const an = Math.random() * 6.283, v = f.wave * (0.6 + 2.4 * Math.random()), l = 0.3 + Math.random() * 0.3; PT.push({ x: f.x, y: f.y, vx: Math.cos(an) * v, vy: Math.sin(an) * v, l, m: l, s: 4 + Math.random() * 5, k: 0, c: '190,160,120', flat: 1 }); }
        }
      } else if (f.dust) { // dust thrown up where a round went into the ground: it billows out, rises and settles
        if (!f.p) {
          f.p = 1;
          for (let i = 0; i < 6; i++) { const an = Math.random() * 6.283, v = 15 + Math.random() * 45, l = 1.1 + Math.random() * 0.9; PT.push({ x: f.x, y: f.y, vx: Math.cos(an) * v, vy: Math.sin(an) * v, h: 4, vh: 30 + Math.random() * 60, l, m: l, s: 8 + Math.random() * 6, k: 0, c: i % 2 ? '165,140,105' : '200,180,145' }); }
        }
      } else if (f.sp && REAL && shot.real?.ready) { f.p = 1; // the old orange glow disc and fireballs: the real blast of shot-fx.js draws the burst
      } else if (f.sp) {
        if (!f.p) {
          f.p = 1;
          const hv = f.sp >= U.mor.sp;
          for (let i = 0; i < (hv ? 18 : 8); i++) PT.push({ x: f.x, y: f.y, vx: (Math.random() - 0.5) * (hv ? 190 : 100), vy: (Math.random() - 0.5) * (hv ? 190 : 100), l: 0.9, m: 0.9, s: hv ? 9 : 6, k: 1 });
          for (let i = 0; i < (hv ? 10 : 4); i++) PT.push({ x: f.x + (Math.random() - 0.5) * (hv ? 30 : 0), y: f.y + (Math.random() - 0.5) * (hv ? 30 : 0), vx: (Math.random() - 0.5) * 30, vy: -10 - Math.random() * 20, l: hv ? 3 : 2, m: hv ? 3 : 2, s: hv ? 12 : 7, k: 0 });
        }
        let e = fxMeshes.get(f);
        if (!e) { const g = new THREE.Group(), d = new THREE.Mesh(FLAT, new THREE.MeshBasicMaterial({ map: blastTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); d.rotation.x = -Math.PI / 2; d.scale.setScalar(f.sp * 0.8 * WS); d.position.copy(f2w(f.x, f.y, 1)); g.add(d); dyn.add(g); e = { g, d }; fxMeshes.set(f, e); }
        e.d.material.opacity = Math.max(0, f.l / 0.3);
      } else if (f.spl) { // the outer part of an area blast: sand kicked up all over it
        if (!f.p) {
          f.p = 1;
          const R0 = U.mor.sp;
          for (let i = 0; i < 28; i++) { const an = Math.random() * 6.283, r = R0 * (0.3 + Math.random()), v = ((f.spl - R0) / 0.7) * (0.2 + 1.1 * Math.random()), l = 0.45 + Math.random() * 0.5; PT.push({ x: f.x + Math.cos(an) * r, y: f.y + Math.sin(an) * r, vx: Math.cos(an) * v, vy: Math.sin(an) * v, l, m: l, s: 5 + Math.random() * 6, k: 0, c: '205,170,115', flat: 1 }); }
        }
      } else if (f.mg) { // a short burst of small rounds, one behind the other, out of the gun under the helicopter into its target
        if (!f.from) aimGun(f);
        const done = (1 - f.l / f.m) * 1.6, at = (q) => f.from.clone().lerp(f.to, q);
        for (let i = 0; !PERF.on && i < 4; i++) {
          const q = done - i * 0.2;
          if (q <= 0 || q > 1) continue;
          const a = at(Math.max(0, q - 0.05)), c = at(q);
          beam(glowBeams, a, c, 3.2 * WS * 1.3, rgb('255,170,60')); beam(coreBeams, a, c, 1.5 * WS * 1.3); // looks like the other machine gun rounds
        }
        if (done < 0.75) beam(glowBeams, f.from, at(0.025), 7 * WS, rgb('255,210,120')); // muzzle flash
      } else if (f.x2 !== undefined) {
        const col = f.c !== ME ? rgb('255,120,80') : rgb('120,180,255');
        if (!PERF.on) beam(glowBeams, f2w(f.x, f.y, f.z ?? 10), f2w(f.x2, f.y2, f.z ?? 10), 4 * WS * 1.6, col);
        let e = fxMeshes.get(f);
        if (!e) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color: rgb('255,220,140'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); sp.position.copy(f2w(f.x, f.y, f.z ?? 10)); dyn.add(sp); e = { g: sp }; fxMeshes.set(f, e); }
        e.g.scale.setScalar((1 + (5 * f.l) / 0.1) * 2.2 * WS * 1.6);
      }
    }
    if (S.ph === 'bat' && !window.__hqSmoke) for (const w of WR) if (w.fire && !w.falling) flameAt(w.x, w.y, 4, 14, 0.7, dt); // flame-kit.js (the high-quality mode: hq-fx/smoke.js)
    if (S.ph === 'bat' && !window.__hqSmoke && !REAL) for (const w of WR) if (Math.random() < 0.12) PT.push({ x: w.x + (Math.random() - 0.5) * 6, y: w.y, vx: 6 + (Math.random() - 0.5) * 8, vy: -14 - Math.random() * 10, l: 2.2, m: 2.2, s: 4, k: 0, wd: 1 });
    // particles: smoke (dark, rises) and fire (additive); positions in field units, one per sprite
    const kd = Math.pow(0.93, dt * 60);
    if (shot.veilAt) for (const p of PT) if (!p.fs) { p.fs = 1; if (p.k !== 1 && !p.burn && shot.veilAt(p.x, p.y)) p.l = 0; } // smoke, dust and soil that rise in the fog of war stay unseen (Bene 01.01.2027)
    if (REAL && !PERF.on && shot.real?.ready) for (const p of PT) if (p.k === 1 && !p.burn && !p.d && p.l > 0) p.l = 0; // the old fireball and flash sprites: the real blasts of shot-fx.js (burst) replace them
    if (REAL && !PERF.on) for (const p of PT) { // smoke and dust of the field particles become real puffs (real-fx.js): lit, billowing, drifting with the wind
      if (p.k || p.burn || p.rx || p.l <= 0) continue;
      const q = f2w(p.x, p.y, p.h ?? 5), c = p.c ? p.c.split(',').map((v) => Math.min(1, +v / 255)) : [0.1, 0.1, 0.1];
      if (shot.legacy({ x: q.x, y: q.y, z: q.z, vx: p.vx, vy: p.vh ?? 18, vz: -p.vy, g: p.d ? 200 : 0, dr: p.d ? 1.2 : 0.7, life: p.l, s0: p.s * 1.6, s1: p.s * (p.d ? 3 : 5), c, a: p.d ? 0.6 : 0.5, pw: 1.8, wd: p.wd }, p.d ? 'd' : 's')) { p.rx = 1; p.l = 0; }
    }
    for (const p of PT) {
      if (p.h === undefined) { p.h = p.k ? 6 : 5; p.vh = p.k ? 20 + Math.random() * 70 : 16 + Math.random() * 10; }
      if (p.wd) { const g = 0.25 + 0.55 * Math.max(0.1, WIND.gust.value), pu = 6 * g + 0.5 * g * p.h; p.x += WIND.dir.value.x * pu * dt; p.y -= WIND.dir.value.y * pu * dt; } // smoke of fires and wrecks: the higher it climbs, the more the wind takes it (field y runs against the scene's z)
      p.l -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.h = Math.max(1, p.h + p.vh * dt);
      if (p.d) { const gr = p.d === 2 ? 340 : 300, ka = Math.pow(p.d === 2 ? 0.995 : 0.985, dt * 60); p.vx *= ka; p.vy *= ka; if (p.h <= 1 && p.vh <= 0) { p.vx *= 0.5; p.vy *= 0.5; p.vh = 0; } else p.vh -= gr * dt; } // soil and rocks of a shell in the ground: thrown up, fall, lie still
      else if (p.k) { p.vx *= kd; p.vy *= kd; p.vh -= 140 * dt; if (p.h <= 1) p.vh = 0; }
      else if (p.vh > 3) p.vh *= Math.pow(0.97, dt * 60);
    }
    for (let i = PT.length - 1; i >= 0; i--) if (PT[i].l <= 0 || (PERF.on && !PT[i].k && !PT[i].burn && !PT[i].d && PT[i].c !== '120,235,140')) PT.splice(i, 1); // performance mode: smoke and dust go, healing stays
    if (PT.length > 700) PT.splice(0, PT.length - 700);
    for (let i = 0; i < NP; i++) {
      const s = parts[i], p = PT[i];
      if (!p) { s.visible = false; continue; }
      const t = p.l / p.m, m = s.material;
      if (p.burn && !PERF.on) { s.visible = false; const q = f2w(p.x, p.y, p.h); flamePuff(q.x, q.y, q.z, Math.max(0, p.s * t) * WS, 1 - t, p.sd ??= Math.random() * 50, 1, 0.95); continue; } // fire: a torn ball of fire of flame-kit.js (hot core, orange, dark red, out)
      s.visible = true; s.position.copy(f2w(p.x, p.y, p.h));
      s.scale.setScalar(Math.max(0, p.s * (p.d ? 0.75 + 0.25 * Math.min(1, t * 2) : p.k ? t : 1 + (1 - t) * 2.5)) * 2 * WS);
      if (p.d) { m.blending = THREE.NormalBlending; m.color.copy(rgb(p.c)); m.opacity = Math.min(1, t * 3) * (p.d === 2 ? 0.95 : 0.8); continue; }
      if (p.burn) { m.blending = THREE.NormalBlending; m.color.setRGB(1, 0.12 + 0.38 * t, 0.01); m.opacity = 0.45 + 0.5 * t; } // flames must show on the light floor
      else if (p.k) { m.blending = THREE.AdditiveBlending; m.color.setRGB(1, 0.55, 0.16); m.opacity = t * 0.8; }
      else { m.blending = THREE.NormalBlending; if (p.c) { m.color.copy(rgb(p.c)); m.opacity = t * 0.45; } else { m.color.setRGB(0.06, 0.06, 0.06); m.opacity = t * 0.4; } }
    }
  }

  // ----- camera: free orbit over the emitter plane. Position on a sphere around the middle of the field (target), the pointer never moves it -----
  const PMIN = (5 * Math.PI) / 180, PMAX = (88 * Math.PI) / 180, TILT0 = (35 * Math.PI) / 180, PANX = HX * K + 1, PANZ = HZ * K + 1; // pitch limits (never below the field plane), default elevation, pan limit = extent of the island plus a margin (world units)
  // yaw: free turn (no stop); tilt/pitch: elevation over the field plane; zoom: distance factor (distance = D / zoom); px/py: target shift in the field plane (world units).
  // yawT/tiltT/zoom/px/py are the wanted values, yaw/tilt/zs/(smoothed pan) follow softly.
  const cam = { yaw: 0, yawT: 0, tilt: TILT0, tiltT: TILT0, zoom: 1, zs: 1, px: 0, py: 0 };
  Object.defineProperty(cam, 'pitch', { get: () => cam.tilt, set: (v) => { cam.tilt = v; } });
  Object.defineProperty(cam, 'pitchT', { get: () => cam.tiltT, set: (v) => { cam.tiltT = v; } });
  const sp = { x: 0, z: 0 }; // smoothed target shift
  const def = { D: 22, pitch: TILT0, shift: 0 }; // default view: distance at zoom 1, elevation, shift of the picture (NDC y, positive = up) so that the middle of the field sits above the screen UI
  let lastPh = null, mode = 'none';
  const clampPitch = (p) => Math.max(PMIN, Math.min(PMAX, p));
  const clampPan = () => { cam.px = Math.max(-PANX, Math.min(PANX, cam.px)); cam.py = Math.max(-PANZ, Math.min(PANZ, cam.py)); };
  let vw = 1, vh = 1, shake = 0, quake = 0; // quake: the shake as the camera shows it, eased in and capped
  const camPos = new THREE.Vector3(), _p = new THREE.Vector3();
  const rc = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -HGY), _v = new THREE.Vector3();
  const tcam = new THREE.PerspectiveCamera(FOV, 1, 0.3, 1500); // the camera at the WANTED values, for exact zoom-to-cursor and grab-panning independent of the soft follow
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  function poseCam(c, yaw, pitch, zoom, tx, tz) {
    const d = def.D / zoom, cp = Math.cos(pitch);
    c.position.set(tx + d * cp * Math.sin(yaw), HGY + d * Math.sin(pitch), tz + d * cp * Math.cos(yaw));
    c.lookAt(tx, HGY, tz); c.updateMatrixWorld(true);
  }
  // Where the canvas lies on the page is asked once a picture, not for every point (Bene 31.12.2026): each asking makes the browser lay the whole page out again when anything on it was moved since the last one.
  // While the table shook, every badge over a house was moved and asked in turn, in every picture: 7 ms of a picture went into that alone.
  let cvR = null; const cvRect = () => (cvR ??= cv.getBoundingClientRect());
  addEventListener('resize', () => { cvR = null; }); addEventListener('scroll', () => { cvR = null; }, true);
  const ndc = (cx, cy) => { const r = cvRect(); return { x: ((cx - r.left) / r.width) * 2 - 1, y: -(((cy - r.top) / r.height) * 2 - 1) }; };
  function wantedPose() { poseCam(tcam, cam.yawT, cam.tiltT, cam.zoom, cam.px, cam.py); tcam.projectionMatrix.copy(camera.projectionMatrix); tcam.projectionMatrixInverse.copy(camera.projectionMatrixInverse); }
  function groundAt(c, n) { rc.setFromCamera(n, c); return rc.ray.intersectPlane(plane, _v) ? _v.clone() : null; }
  function fit(flat) { // default view: all four field corners in the window at any aspect ratio with a thin margin; wide: the field sits in the upper/middle part (screen UI below), flat: above the tablet in the page
    camera.fov = FOV; camera.clearViewOffset(); camera.updateProjectionMatrix();
    const pitch = flat ? TILT : TILT0;
    let pts, maxW, top, bot;
    if (!flat) {
      pts = [-1, 1].flatMap((sx) => [-1, 1].map((sz) => V3(sx * HX * K * 0.99, HGY + 0.7, sz * H * WS * K / 2)));
      maxW = 0.98; top = 0.95; bot = -0.62; // the island incl. the base modules fills the width (2 % margin)
    } else {
      const tb = document.getElementById('tablet'), tt = tb && tb.offsetParent !== null ? tb.getBoundingClientRect().top : vh * 0.62;
      top = 1 - (2 * 64) / vh; bot = Math.max(-0.5, 1 - (2 * Math.min(tt, vh * 0.8)) / vh + 0.06); maxW = 0.97;
      pts = [];
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) pts.push(V3(sx * FX * 1.08, HGY + 0.3, sy * FZ * 1.12));
    }
    let d = 40, x0 = 0, x1 = 0, y0 = 0, y1 = 0;
    for (let it = 0; it < 40; it++) {
      camera.position.set(0, HGY + d * Math.sin(pitch), d * Math.cos(pitch)); camera.lookAt(0, HGY, 0); camera.updateMatrixWorld(true);
      x0 = y0 = 1e9; x1 = y1 = -1e9;
      for (const p of pts) { _p.copy(p).project(camera); x0 = Math.min(x0, _p.x); x1 = Math.max(x1, _p.x); y0 = Math.min(y0, _p.y); y1 = Math.max(y1, _p.y); }
      const k = Math.max((x1 - x0) / (2 * maxW), (y1 - y0) / Math.max(0.3, top - bot));
      if (Math.abs(k - 1) < 0.0005) break;
      d *= k;
    }
    const h = y1 - y0, cyT = flat ? (top + bot) / 2 : Math.min(0.52, top - h / 2); // high up: the console must not cover the own yard and the spawn arrow
    def.D = d; def.pitch = pitch; def.shift = cyT - (y0 + y1) / 2;
    camera.setViewOffset(vw, vh, 0, (def.shift * vh) / 2, vw, vh); // shifts the whole picture up (positive) without turning the camera: orbit stays around the middle of the field
  }
  // ----- follow: the camera sits in the unit (spectator behind a soldier's eyes, driver seat of a vehicle) and looks where it looks or shoots -----
  let FL = null; const _fb = new THREE.Box3(), _fv = new THREE.Vector3(), _fw = new THREE.Vector3(), _fp = new THREE.Vector3(), _fq = new THREE.Vector3();
  const FOLLOW_FOV = 72, angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  function endFollow() { if (!FL) return; const e = unitMap.get(FL.u); if (e) e.group.visible = true; for (const [m, sd] of FL.dbl || []) { m.side = sd; m.needsUpdate = true; } for (const [o, m0] of FL.gl || []) { o.material.dispose?.(); o.material = m0; } FL = null; camera.up.set(0, 1, 0); camera.near = 0.3; R.resize(); window.dispatchEvent(new CustomEvent('hexfront-follow-end')); }
  function followStep(dt) {
    if (!FL) return;
    const u = FL.u, e = unitMap.get(u);
    if (!e || u.dead || u.home) { endFollow(); return; }
    const air = !!U[u.t]?.air, sol = u.t === 'sol';
    if (FL.h === undefined) { e.group.visible = true; e.group.updateMatrixWorld(true); _fb.setFromObject(e.group); FL.h = Math.max(0.01, _fb.max.y - _fb.min.y); FL.len = Math.max(_fb.max.x - _fb.min.x, _fb.max.z - _fb.min.z); if (sol && e.dyn?.S) { const mw = e.group.matrixWorld.elements; FL.h = 18 * e.dyn.S * Math.hypot(mw[4], mw[5], mw[6]); FL.len = FL.h; } /* a soldier: his real height (the box above may be the baked far body) */ }
    e.group.getWorldPosition(_fp); e.group.visible = true; // the model stays: from the eye only the hands, the weapon and the barrel are in view (the inside of the hull is not drawn)
    if (air && e.dyn?.eye) { // the pilot's seat: the camera rides on the eye point of the fuselage and banks and pitches with it, a little downward so the panel is in view
      const eye = e.dyn.eye; eye.updateWorldMatrix(true, false); eye.getWorldPosition(_fp);
      eye.userData.nose.getWorldPosition(_fw).sub(_fp).normalize(); eye.userData.crown.getWorldPosition(_fv).sub(_fp).normalize();
      const a = 0.03, ca = Math.cos(a), sa = Math.sin(a);
      if (!FL.dbl) { FL.dbl = []; if (!eye.userData.solid) e.group.traverse((o) => { if (o.isMesh) for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m && m.side !== THREE.DoubleSide && !FL.dbl.some((q) => q[0] === m)) { FL.dbl.push([m, m.side]); m.side = THREE.DoubleSide; m.needsUpdate = true; } }); } // a model whose skin is one closed solid around the seat (Halcon): only the outer faces are drawn, so the skin is see-through from inside
      if (!FL.gl) { // from inside the glass of the model is not drawn: the windscreen and the windows are open to the eye (the cockpit brings its own thin panes)
        FL.gl = [];
        const cut = (m) => { const c = m.clone(); c.vertexColors = true; c.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n if (vColor.b < 0.12 && vColor.b > 2.5 * vColor.r && vColor.b > 1.3 * vColor.g) discard;'); }; c.customProgramCacheKey = () => 'noglass'; return c; };
        e.group.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.material && !Array.isArray(o.material) && o.material.vertexColors && o.geometry?.attributes?.color) { FL.gl.push([o, o.material]); o.material = cut(o.material); } });
      }
      camera.up.copy(_fv); camera.position.copy(_fp);
      camera.lookAt(_fp.x + _fw.x * ca - _fv.x * sa, _fp.y + _fw.y * ca - _fv.y * sa, _fp.z + _fw.z * ca - _fv.z * sa);
      if (camera.fov !== FOLLOW_FOV || camera.near > 0.005) { camera.fov = FOLLOW_FOV; camera.near = 0.004; /* the cockpit is only a few hundredths of a world unit in front of the eye */ camera.updateProjectionMatrix(); }
      tilt.uniforms.uAmt.value = 0; camera.updateMatrixWorld(true); return;
    }
    if (e.dyn?.nest?.S) { // an emplacement: the camera sits behind the gun, a little above it, and looks along the barrel
      const n = e.dyn.nest;
      n.gun.updateWorldMatrix(true, false); n.gun.getWorldPosition(_fp); { const aim = n.aim ?? u.ang, p0 = f2w(u.x, u.y, 0), p1 = f2w(u.x + Math.cos(aim) * 100, u.y + Math.sin(aim) * 100, 0); _fw.set(p1.x - p0.x, 0, p1.z - p0.z).normalize(); } // the barrel's direction in the world: from the field angle the gun is aiming at
      _fb.setFromObject(n.gun);
      if (FL.top === undefined) FL.top = _fb.max.y - _fp.y;
      if (!FL.dbl) { FL.dbl = []; e.group.traverse((o) => { if (o.isMesh) for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m && m.side !== THREE.DoubleSide && !FL.dbl.some((q) => q[0] === m)) { FL.dbl.push([m, m.side]); m.side = THREE.DoubleSide; m.needsUpdate = true; } }); }
      camera.up.set(0, 1, 0);
      { // from the real extent of the gun (all eight corners of its box, along the barrel): the camera sits behind and above it and looks to the muzzle
        let lo = 1e9, hi = -1e9;
        for (const cx of [_fb.min.x, _fb.max.x]) for (const cz of [_fb.min.z, _fb.max.z]) { const d = (cx - _fp.x) * _fw.x + (cz - _fp.z) * _fw.z; lo = Math.min(lo, d); hi = Math.max(hi, d); }
        const len = Math.max(0.0001, hi - lo), back = lo + len * 0.02, up = _fb.max.y + len * 0.3;
        camera.position.set(_fp.x + _fw.x * back, up, _fp.z + _fw.z * back);
        camera.lookAt(_fp.x + _fw.x * (hi + len * 0.9), _fb.min.y + (_fb.max.y - _fb.min.y) * 0.25, _fp.z + _fw.z * (hi + len * 0.9));
      }
      if (camera.fov !== FOLLOW_FOV || camera.near > 0.05) { camera.fov = FOLLOW_FOV; camera.near = 0.02; camera.updateProjectionMatrix(); }
      tilt.uniforms.uAmt.value = 0; camera.updateMatrixWorld(true); return;
    }
    camera.up.set(0, 1, 0);
    const tg = u.tg && !u.tg.dead ? u.tg : null, mv = Math.hypot(e.vx || 0, e.vy || 0);
    const head = sol && mv > 12 ? Math.atan2(e.vy, e.vx) : u.ang + (u.yaw || 0); // where it faces: a walking soldier looks along his path
    let want = tg ? Math.atan2(tg.y - u.y, tg.x - u.x) : head + (sol ? u.lk || 0 : 0), pit = air ? -0.1 : -0.03;
    if (tg) { const d = Math.max(60, Math.hypot(tg.x - u.x, tg.y - u.y)), dz = (U[tg.t]?.air ? planeZ(tg.id) ?? 100 : 0) - (air ? planeZ(u.id) ?? 100 : 0); pit = Math.max(planeZ(u.id) === undefined ? -0.45 : -1, /* a plane looks steeply down */ Math.min(0.45, Math.atan2(dz, d) - (dz ? 0 : 0.02))); }
    if (FL.yaw === undefined) { FL.yaw = want; FL.pit = pit; }
    const k = 1 - Math.pow(1 - (sol ? 0.14 : 0.1), Math.min(0.1, dt || 0.016) * 60);
    FL.yaw += angDiff(want, FL.yaw) * k; FL.pit += (pit - FL.pit) * k;
    const hy = sol ? FL.yaw : u.ang + (u.yaw || 0), hx = Math.cos(hy), hz = Math.sin(hy), fw = sol ? 0.1 * FL.h : 0.2 * FL.len;
    if (!FL.dbl) { FL.dbl = []; e.group.traverse((o) => { if (o.isMesh) for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m && m.side !== THREE.DoubleSide && !FL.dbl.some((q) => q[0] === m)) { FL.dbl.push([m, m.side]); m.side = THREE.DoubleSide; m.needsUpdate = true; } }); } // from inside the body the inner faces would not be drawn (parts of arm and weapon vanished): both sides are drawn while following
    camera.position.set(_fp.x + hx * fw, _fp.y + FL.h * ((sol ? 0.95 : air ? 0.55 : 0.68)), _fp.z + hz * fw);
    let pv = FL.pit + (sol ? 0.1 : -0.05), yv = FL.yaw;
    if (sol && e.dyn?.wg?.getWorldPosition) { // the camera turns about half way towards the grip of the weapon: the gun, the hands and the arms lie in the lower part of the picture and run out of its edge
      e.dyn.wg.getWorldPosition(_fw); _fw.sub(camera.position);
      const wy = Math.atan2(_fw.z, _fw.x), wp = Math.atan2(_fw.y, Math.hypot(_fw.x, _fw.z));
      FL.ky = (FL.ky ?? 0) + (angDiff(wy, FL.yaw) * 0.3 - (FL.ky ?? 0)) * 0.1; FL.kp = (FL.kp ?? 0) + ((wp - pv) * 0.2 - (FL.kp ?? 0)) * 0.1; // smoothed against the sway of the walk
      yv += Math.max(-0.7, Math.min(0.7, FL.ky)); pv += Math.max(-0.6, Math.min(0.6, FL.kp));
    } /* looks a little down: the weapon is in the picture */ _fv.set(Math.cos(yv) * Math.cos(pv), Math.sin(pv), Math.sin(yv) * Math.cos(pv));
    camera.lookAt(camera.position.x + _fv.x, camera.position.y + _fv.y, camera.position.z + _fv.z);
    if (camera.fov !== FOLLOW_FOV || camera.near > 0.05) { camera.fov = FOLLOW_FOV; camera.near = 0.02; camera.updateProjectionMatrix(); }
    tilt.uniforms.uAmt.value = 0; camera.updateMatrixWorld(true);
  }
  // ----- glows: pulsing light over a unit or a building (empty oil, a purchase that failed for lack of a resource) -----
  const GLOW = { pool: [], once: [], tex: null };
  function glowSprite(i) {
    if (!GLOW.tex) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); GLOW.tex = new THREE.CanvasTexture(c); }
    if (!GLOW.pool[i]) { const m = new THREE.SpriteMaterial({ map: GLOW.tex, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }), s = new THREE.Sprite(m); s.renderOrder = 20; dyn.add(s); GLOW.pool[i] = s; }
    return GLOW.pool[i];
  }
  function glowStep(list, now) {
    const all = [];
    if (list) { const k = 0.5 + 0.5 * Math.sin((now / 1000) * Math.PI * 2 - Math.PI / 2); for (const g of list) all.push({ ...g, a: 0.15 + 0.85 * k }); }
    GLOW.once = GLOW.once.filter((o) => now - o.t0 < o.dur);
    for (const o of GLOW.once) all.push({ x: o.x, y: o.y, z: o.z, size: o.size, col: o.col, a: Math.sin(Math.PI * ((now - o.t0) / o.dur)) });
    const n = Math.min(all.length, 300); // 300: every house a side holds may glow while the boss's hideout is picked
    for (let i = 0; i < n; i++) { const g = all[i], s = glowSprite(i); s.visible = true; s.position.copy(f2w(g.x, g.y, g.z || 20)); s.scale.setScalar(g.size * WS * 1.6); s.material.color.set(g.col); s.material.opacity = Math.max(0, Math.min(1, g.a)); }
    for (let i = n; i < GLOW.pool.length; i++) GLOW.pool[i].visible = false;
  }
  const wrapYaw = (y, ref) => y + Math.PI * 2 * Math.round((ref - y) / (Math.PI * 2));
  // the free camera does not go through houses: if it ends up inside a building it is lifted above the roof (it glides on over the house), the view stays on the same point
  let colCity = null; const _cw = new THREE.Vector3();
  function camHouses() {
    if (!colCity || FL) return;
    const k = WS * K, m = 16 * k, p = camera.position; let lift = -1; // k: field unit -> scene unit (the field group HG is scaled by K)
    for (const c of colCity) {
      if (c.dead || c.stall) continue;
      _cw.set((c.x - W / 2) * WS, 0, (c.y - H / 2) * WS); HG.localToWorld(_cw);
      const top = _cw.y + (wallTop(c) * Q * WS + 0.3) * K + m;
      if (p.y < top && Math.abs(p.x - _cw.x) < c.hw * k + m && Math.abs(p.z - _cw.z) < c.hh * k + m && top > lift) lift = top;
    }
    if (lift > 0) { p.y = lift; camera.lookAt(sp.x, HGY, sp.z); camera.updateMatrixWorld(true); }
  }
  // ----- the empty room of the firing demonstration (stage-room.js): the field is hidden, one unit stands big in the picture -----
  const room = createRoom({ scene, sun, hemi, ZG, dyn, camera, K, hide: () => [ground, basesG, desert?.field, desert?.env, cityG?.root, mapG?.scene.root, yardG, ...crews] }); let roomSt = null;
  let sharp = null; // while a map is built the picture is sharp up to its edges: the blur it had before
  const toWorld = (x, y, z) => ZG.localToWorld(f2w(x, y, z === undefined ? 0 : z - terrainH(x, y))) /* z: a height of its own, not above the ground */, toField = (p) => { const q = ZG.worldToLocal(_cw.copy(p)); return [q.x / WS + W / 2, q.z / WS + H / 2]; };
  let digger = null; // the worker of the show room, built when he is first shown
  function showDigger() {
    const fac = roomSt.u.fac ?? null, st = roomSt.u.site, id = [st, fac, st && roomSt.u.lv].join(); if (digger && digger.id !== id) { digger.group.removeFromParent(); digger = null; }
    if (!digger) { digger = st ? buildSite(st, fac, roomSt.u.lv) : buildWorkerShow(fac); digger.id = id; if (st) { const h = new THREE.Group(); h.add(digger.group); digger.group = h; h.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); } else digger.group.scale.setScalar(USC); digger.group.position.copy(f2w(W / 2, H / 2, 0)); if (st) digger.group.position.y = 0; }
    if (!digger.group.parent) { dyn.add(digger.group); digger.group.updateWorldMatrix(true, true); /* the camera measures him before the first picture is drawn */ }
    if (digger.pose(performance.now())) { const p = digger.group.position.clone(); p.x += digger.hit * USC; if (picks.length < 60) picks.push({ x: W / 2, y: H / 2 }); p.y += 4 * WS * USC; shot.kit.puffs(p, 2, 6, 8, 9, 0.7, [0.62, 0.55, 0.45], 0.4, shot.CELL.dust); shot.kit.debris(p, 4, 45, 80, [0.5, 0.48, 0.45], 1.2); }
    return digger;
  }
  function roomLook() { if (roomSt.scene) { for (const [u, e] of unitMap) if (u.hq) e.group.visible = false; /* Tauziehen: the head quarters are drawn by tug-scene.js, the machine gun posts by tug-lines.js */ sharp ??= tilt.uniforms.uAmt.value; tilt.uniforms.uAmt.value = 0; room.lookFree(roomSt.view, toWorld, toField); return; } for (const [u, e] of unitMap) if (u.unseen) e.group.visible = false; /* the enemy of the show is there for the shots, never in the picture */ if (roomSt.frame) { const F = roomSt.frame; room.lookFrame(ZG.localToWorld(f2w(F.x, F.y, 0)), F.r * WS * K, F.up * WS * K, roomSt.view); } else if (roomSt.all) { const l = []; for (const [u, e] of unitMap) if (!u.dead && !u.home) l.push(e); room.lookAll(l, roomSt.view, roomSt.fresh); if (l.length) roomSt.fresh = false; } else room.look(roomSt.u?.worker || roomSt.u?.site ? showDigger() : unitMap.get(roomSt.u), roomSt.view, Math.min(1, quake / SHAKE_MAX)); tilt.uniforms.uAmt.value = 0; }
  function place() {
    HG.rotation.y = 0; HG.scale.setScalar(K); HG.updateWorldMatrix(true, false); ZG.updateWorldMatrix(false, false); // only these two: the parts below them follow when the picture is drawn
    const tNow = performance.now(), fdt = Math.min(0.5, (tNow - (render3dLast || tNow)) / 1000); render3dLast = tNow;
    const ez = (f) => 1 - Math.pow(1 - f, fdt * 60); // frame-rate independent easing: a slow frame rate must not stall the camera
    if (Math.abs(cam.yawT) > Math.PI * 4) { const s = Math.PI * 2 * Math.round(cam.yawT / (Math.PI * 2)); cam.yawT -= s; cam.yaw -= s; } // keep the numbers small, the turn is endless
    cam.tiltT = clampPitch(cam.tiltT); clampPan(); cam.zoom = Math.min(zMax(), Math.max(ZMIN, cam.zoom));
    const sm = (a, b, f, eps) => (Math.abs(b - a) < eps ? b : a + (b - a) * ez(f));
    cam.yaw = sm(cam.yaw, cam.yawT, 0.2, 1e-4); cam.tilt = sm(cam.tilt, cam.tiltT, 0.2, 1e-4); cam.zs = sm(cam.zs, cam.zoom, 0.12, 5e-4);
    sp.x = sm(sp.x, cam.px, 0.18, 1e-4); sp.z = sm(sp.z, cam.py, 0.18, 1e-4);
    const nr = cam.zs > 12 ? 0.12 : 0.3; if (!FL && camera.near === (nr === 0.3 ? 0.12 : 0.3)) { camera.near = nr; camera.updateProjectionMatrix(); } // very close: nothing in front of the camera is cut open (the show room and the follow view have their own limit)
    poseCam(camera, cam.yaw, cam.tilt, cam.zs, sp.x, sp.z);
    camHouses();
    // a soft, slow sway instead of a new random jump every frame; heavy fire adds up only as far as SHAKE_MAX
    quake += (Math.min(shake, SHAKE_MAX) - quake) * 0.18;
    const calm = simReveal > 0 || finT !== null; // the briefing and the closing scene replay shots and blasts: no camera shake there (it read as flicker)
    if (boom > 0 && !calm) { const t = performance.now() / 1000, amp = boom * 90 * SHAKE_GAIN * WS; camera.position.x += amp * (Math.sin(t * 53) + 0.6 * Math.sin(t * 89 + 2)) / 1.6; camera.position.y += amp * 0.5 * Math.sin(t * 71 + 1); camera.position.z += amp * (Math.sin(t * 61 + 4) + 0.6 * Math.sin(t * 37)) / 1.6; }
    if (finT !== null) fin.apply(finT, camera);
    if (roomSt) { roomLook(); return; }
    if (quake > 0.3 && !calm) { const t = performance.now() / 1000, amp = quake * SHAKE_GAIN * WS; camera.position.x += amp * (Math.sin(t * 41) + 0.5 * Math.sin(t * 67 + 1.3)) / 1.5; camera.position.z += amp * (Math.sin(t * 47 + 2.1) + 0.5 * Math.sin(t * 29)) / 1.5; camera.lookAt(sp.x, HGY, sp.z); camera.updateMatrixWorld(true); }
  }
  const _pl = new THREE.Plane(), _lv = new THREE.Vector3();
  function pick(cx, cy) { // client coordinates -> field x, y (or null when the ray misses the ground)
    rc.setFromCamera(ndc(cx, cy), camera);
    if (getRelief()) { const o = HG.worldToLocal(_v.copy(rc.ray.origin)), a = [o.x / WS + W / 2, o.z / WS + H / 2, o.y / WS], d = HG.worldToLocal(_v.copy(rc.ray.origin).add(rc.ray.direction)), q = groundHit(...a, d.x / WS + W / 2 - a[0], d.z / WS + H / 2 - a[1], d.y / WS - a[2]); return q && [q[0], q[1]]; } // hills: the ground that is seen there
    if (!rc.ray.intersectPlane(plane, _v)) return null;
    HG.worldToLocal(_v);
    let x = _v.x / WS + W / 2, y = _v.z / WS + H / 2;
    for (let i = 0; i < 3; i++) { // the ground is not flat: meet it at the height found, again
      _lv.set(0, terrainH(x, y) * WS, 0); HG.localToWorld(_lv); _pl.set(plane.normal, -_lv.y);
      if (!rc.ray.intersectPlane(_pl, _v)) break;
      HG.worldToLocal(_v); x = _v.x / WS + W / 2; y = _v.z / WS + H / 2;
    }
    return [x, y];
  }
  function projC(x, y, z = 0) { // field point -> client pixel
    const r = cvRect(), v = f2w(x, y, z).applyMatrix4(ZG.matrixWorld).project(camera);
    return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height, v.z]; // v.z outside -1..1: the point is behind the camera (or past its far plane), its pixels are mirrored nonsense (Bene 18.12.2026: the spawn arrow drew a line across the field)
  }
  /** Where the areas of a drawn unit are on screen (the workshop, unit-stage-view.js: its slots are picked on the model): slot -> [x, y] in client pixels.
   *  A soldier: weapon, the sight on it, chest, belt, back; a vehicle: gun, hull, rear deck, roof. Read from where the model stands in this picture, so they follow its pose. */
  const SPOT_AT = new WeakMap(), _wb = new THREE.Box3(), _ws = new THREE.Vector3(), _wo = new THREE.Vector3(), _wf = new THREE.Vector3(), _wd = new THREE.Vector3(), _wp = new THREE.Vector3(), _wq = new THREE.Quaternion(), _wm = new THREE.Vector3();
  function fitSpots(u) {
    const e = unitMap.get(u); if (!e || !e.group.visible) return null;
    const g = e.group, r = cvRect(), now = performance.now(), out = {}, d = e.dyn || {};
    let m = SPOT_AT.get(e); // how big it is: measured anew for a moment, until it stands in its pose
    if (!m) SPOT_AT.set(e, m = { t0: now, t: -1e9, H: 0, L: 0 });
    if (now - m.t > (now - m.t0 < 1500 ? 200 : 1e9)) { g.updateWorldMatrix(true, true); g.traverse((o) => { if (o.isSkinnedMesh) o.boundingBox = null; }); _wb.setFromObject(g).getSize(_ws); m.H = _ws.y; m.L = Math.max(_ws.x, _ws.z); m.t = now; }
    const H = m.H, L = m.L, fwdOf = (o, to) => to.set(1, 0, 0).applyQuaternion(o.getWorldQuaternion(_wq)).normalize();
    g.getWorldPosition(_wo); fwdOf(g, _wf); _wf.y = 0; _wf.normalize(); _wd.set(-_wf.z, 0, _wf.x); // base, forward, sideways
    const put = (k, from, f, up, side = 0, dir = _wf) => { _wp.copy(from).addScaledVector(dir, f).addScaledVector(_wd, side); _wp.y += up; _wp.project(camera); out[k] = [r.left + ((_wp.x + 1) / 2) * r.width, r.top + ((1 - _wp.y) / 2) * r.height]; };
    if (u.t === 'sol') {
      if (d.wg?.parent) { d.wg.getWorldPosition(_wm); const gf = fwdOf(d.wg, new THREE.Vector3()); put('w', _wm, 0.3 * H, 0.02 * H, 0, gf); put('a', _wm, 0.1 * H, 0.1 * H, 0, gf); }
      else { put('w', _wo, 0.18 * H, 0.58 * H); put('a', _wo, 0.06 * H, 0.95 * H); }
      put('p', _wo, 0.05 * H, 0.6 * H, -0.1 * H); put('e', _wo, 0, 0.4 * H, 0.13 * H); put('t', _wo, -0.26 * H, 0.76 * H);
    } else {
      const gun = d.bg ?? d.tec?.gun, tur = d.tg ?? d.tec?.tg;
      if (gun?.isObject3D) { _wb.setFromObject(gun); if (_wb.isEmpty()) put('w', _wo, 0.4 * L, 0.42 * H); else put('w', _wb.getCenter(_wm), 0, 0); } else put('w', _wo, 0.4 * L, 0.42 * H); // the middle of the barrel, wherever the turret points
      put('b', _wo, 0.14 * L, 0.3 * H); put('e', _wo, -0.36 * L, 0.55 * H);
      if (tur?.isObject3D) { tur.getWorldPosition(_wm); _wm.y = _wo.y; put('t', _wm, -0.1 * L, 0.92 * H); } else put('t', _wo, -0.08 * L, 0.95 * H);
    }
    return out;
  }
  let startAt = null; // where the picture of a match begins: { x, y, zoom } over the own base (Bene 30.12.2026); null: the whole field (watching, tutorial, demonstrations)
  function startView() {
    cam.zoom = 1; cam.px = cam.py = 0;
    if (!startAt || roomSt || mode === 'flat') return; // (a narrow window: the flat view of the whole field)
    R.focus(startAt.x, startAt.y, startAt.zoom); cam.zoom = Math.min(zMax(), Math.max(ZMIN, cam.zoom)); cam.zs = cam.zoom; sp.x = cam.px; sp.z = cam.py; // there at once, no flight across the field
    cam.yaw = cam.yawT = 0; // straight: the backdrop of the menu sways and left every match at another angle
  }
  function homeView() { cam.yawT = wrapYaw(homeYaw, cam.yawT); cam.tiltT = def.pitch; cam.zoom = 1; cam.px = cam.py = 0; }
  window.addEventListener('keydown', (e) => { if (e.key === 'Home' && !e.ctrlKey && !e.metaKey && !(e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))) { homeView(); e.preventDefault(); } });
  const NOOP = () => {};
  // low end GPUs: a smaller picture (without multisampling) and no shadows
  let resScale = 1, msaa = 2, sizedFor = null, gradeOn = true, grade = null, smaaOn = true, smaa = null, crisp = null; // smaaOn: the switch in the options; smaa, crisp (the sharpening): its passes (see resize)
  const R = {
    setQuality(q) { qLast = q; let { scale = 1, shadows = true, hq = false, dof = true, tex = hq || !PERF.on, smaa: edge = true, grade: tone = true } = q; smaaOn = edge; gradeOn = tone; const flat = isFlat(); if (flat) tex = false; // tex: the real surfaces of buildings and ground, in the normal mode as well (Bene 26.12.2026); only the performance mode goes without
      tilt.enabled = dof; // depth of field (options, Bene 26.12.2026): the soft top and bottom edge; hq-fx/dof.js follows this switch
      const hqChanged = hq !== HQ.on; HQ.on = hq; resScale = scale; flamesSetHq(hq);
      if (tex !== hqWanted()) { if (!tex) hqBases(basesG, false); hqSet(tex, { anisotropy: renderer.capabilities.getMaxAnisotropy(), warm: warmSurfaces }).then((ok) => { if (ok) hqBases(basesG, true); }); } // asked of hq-tex.js itself, not of HQ.on: the options set HQ.on before they call this (game.js), so a comparison with HQ.on never saw a change and the surfaces never loaded in the real game (found 18.12.2026) // real surfaces on the buildings (hq-tex.js): fetched on first use, freed when the mode goes off
      sun.castShadow = shadows;
      hqFxSet(hq && !flat); // hq-fx: every effect of the high-quality mode goes on or off with it
      const samples = scale < 1 ? 0 : hq ? 4 : 2; ao.enabled = hq || (flat && !PERF.on); /* white bodies live from their shade */ if (!ao.enabled) for (const t of [ao.normalRenderTarget, ao.gtaoRenderTarget, ao.pdRenderTarget, ao.gtaoNoiseTexture, ao.pdNoiseTexture]) t && t.dispose(); // the corner-shadow pass makes its targets and noise images on its first picture and keeps them: freed here, made again by the next picture of the mode (found 18.12.2026: 6 textures stayed after the mode went off)
      msaa = samples; // set on the targets in resize(), which also knows how big the window is
      if (hqChanged || hq) { const an = hq ? renderer.capabilities.getMaxAnisotropy() : 0; scene.traverse((o) => { if (!o.isMesh) return; for (const m of Array.isArray(o.material) ? o.material : [o.material]) for (const k of ['map', 'normalMap', 'roughnessMap', 'bumpMap']) { const t = m?.[k]; if (t && t.anisotropy !== (hq ? an : Math.min(t.anisotropy, 8))) { t.anisotropy = hq ? an : 8; t.needsUpdate = true; } } }); }
      R.resize();
    },
    quality: () => ({ scale: resScale, shadows: sun.castShadow, pixelRatio: renderer.getPixelRatio() }),
    cam, unitScale: USC, ZMIN, get ZMAX() { return zMax(); }, pick, projC, airZ: () => airLift() / WS, flameAt,
    setSeat,
    setBuildings,
    picks,
    pxPerUnit(x, y, z = 0) { const a = projC(x, y, z), b = projC(x + 1, y, z); return Math.hypot(a[0] - b[0], a[1] - b[1]); },
    spots: fitSpots,
    panPx(dx, dy, x, y) { // grab-drag: the ground point under (x, y) follows the pointer by (dx, dy); (x, y) defaults to the picture centre
      const r = cvRect(), ax = x === undefined ? r.left + r.width / 2 : x, ay = y === undefined ? r.top + r.height / 2 : y;
      wantedPose();
      const p1 = groundAt(tcam, ndc(ax, ay)), p2 = groundAt(tcam, ndc(ax + dx, ay + dy));
      if (!p1 || !p2) return;
      cam.px += p1.x - p2.x; cam.py += p1.z - p2.z; clampPan();
    },
    zoomAt(cx, cy, f) { // zoom towards the cursor: the ground point under it stays under it
      const z0 = cam.zoom, z1 = Math.min(zMax(), Math.max(ZMIN, z0 * f));
      if (z1 === z0) return;
      const n = ndc(cx, cy);
      wantedPose(); const P = groundAt(tcam, n);
      cam.zoom = z1;
      if (P) { for (let i = 0; i < 3; i++) { wantedPose(); const P2 = groundAt(tcam, n); if (!P2) break; cam.px += P.x - P2.x; cam.py += P.z - P2.z; clampPan(); } }
      // zooming in and out both keep the point under the cursor (Bene 22.12.2026): no drawing back to the middle of the picture
    },
    goalGlow(goals, hover) { mapG?.scene.glow(goals, hover, performance.now()); }, // the goals to choose from (goal-pick.js)
    pulse(x, y, size, col = '#ff6a3a', dur = 900, z = 30) { GLOW.once.push({ x, y, z, size, col, dur, t0: performance.now() }); }, // one soft flash over a field point
    follow(u) { if (!u) { endFollow(); return; } FL = { u }; camera.near = 0.02; }, // the camera rides in this unit until endFollow / R.follow(null)
    following: () => (FL ? FL.u : null),
    zoomTo(z) { R.zoomAt(innerWidth / 2, innerHeight / 3, z / cam.zoom); },
    /** Puts a field point in the middle of the window (focus() aims a little higher, above the bars). */
    centre(x, y) { this.focus(x, y); const v = f2w(x, y, 0).clone().applyMatrix4(ZG.matrixWorld);
      for (let i = 0; i < 4; i++) { wantedPose(); const P = groundAt(tcam, { x: 0, y: 0 }); if (!P) break; cam.px += v.x - P.x; cam.py += v.z - P.z; clampPan(); } },
    /** Brings a field point (z: height over the ground) to a place of the window (client pixels), close enough to see what stands there and steep enough to look into the streets. */
    show(x, y, { z = 0, zoom, cx, cy }) {
      const v = f2w(x, y, z).clone().applyMatrix4(ZG.matrixWorld), n = ndc(cx, cy), flat = new THREE.Plane(new THREE.Vector3(0, 1, 0), -v.y), hit = new THREE.Vector3();
      cam.zoom = Math.min(zMax(), Math.max(ZMIN, zoom)); cam.tiltT = clampPitch(Math.max(cam.tiltT, 0.85)); cam.px = v.x; cam.py = v.z;
      for (let i = 0; i < 6; i++) { wantedPose(); rc.setFromCamera(n, tcam); if (!rc.ray.intersectPlane(flat, hit)) break; cam.px += v.x - hit.x; cam.py += v.z - hit.z; clampPan(); }
    },
    focus(x, y, zoom) { const v = f2w(x, y, 0).clone().applyMatrix4(ZG.matrixWorld); cam.zoom = zoom ?? cam.zoom; cam.px = v.x; cam.py = v.z; clampPan(); }, // (no zoom: it stays) glide to a field point (the briefing)
    mode() { return mode; }, // 'wide' (orbit over the emitter, UI on the screen) | 'flat' (window narrower than 700 px: flat view of the field, tablet below)
    // thin stand-ins for the former 3D instruments (the keys and the money are DOM now); game.js may still call them until it is rewired
    setInstruments: NOOP, keyHover: NOOP, keyPress: NOOP, pickKey() { return null; }, keyScreen() { return null; },
    orbit(yaw, tilt) { if (yaw !== undefined) cam.yawT = yaw; if (tilt !== undefined) cam.tiltT = clampPitch(tilt); }, // yaw: endless; tilt: elevation, clamped to 5..88 degrees
    reset(yaw) { homeView(); if (yaw !== undefined) cam.yawT = wrapYaw(yaw, cam.yawT); }, // standard view (yaw stays, or the given one)
    home: homeView, // standard view with the home yaw of the seat
    startAt(at) { startAt = at; },
    snapYaw(y) { cam.yaw = cam.yawT = y; },
    resize() {
      vw = cv.clientWidth || 1050; vh = cv.clientHeight || 600;
      // keep the GPU buffers within a budget: big windows / browser zoom must not exhaust video memory (black patches)
      // SMAA (options, Bene 31.12.2026: ragged edges in the match, then "not sharp enough"; on by default): the picture gets the pixels of the screen, up to 4K
      // (before: 2.4 million, stretched over 8 on 4K), instead of multisampling SMAA smooths the edges of the finished picture, and a mild sharpening follows.
      // Measured on a RTX 4070 at 4K in a quiet match: about 11 ms a picture instead of 8.7.
      // The performance mode, a lowered resolution, the high-quality mode (it has its own, hq-fx/aa.js) and the world Ost (drawOst goes past the composer) stay as they were.
      sizedFor = MAP.id;
      const wide = smaaOn && sizedFor !== 'ost' && !HQ.on && !PERF.on && resScale === 1 && vw >= 700;
      const pr = Math.max(0.5, Math.min(devicePixelRatio || 1, HQ.on ? 2.5 : 1.5, Math.sqrt((HQ.on ? 6500000 : wide ? 8300000 : 2400000) / (vw * vh)))) * resScale;
      for (const t of [composer.renderTarget1, composer.renderTarget2]) { const n = wide ? 0 : msaa; if (t.samples !== n) { t.samples = n; t.dispose(); } }
      if (smaa) smaa.enabled = crisp.enabled = wide;
      renderer.setPixelRatio(pr); composer.setPixelRatio(pr);
      renderer.setSize(vw, vh, false); composer.setSize(vw, vh); bloom.setSize(vw, vh);
      tilt.uniforms.uPx.value.set(1 / (vw * pr), 1 / (vh * pr)); tilt.uniforms.uAmt.value = 2.6 * pr * Math.max(0.6, vh / 800);
      camera.aspect = vw / vh; camera.updateProjectionMatrix();
      const m = vw >= 700 ? 'wide' : 'flat', changed = m !== mode;
      mode = m;
      fit(m === 'flat');
      if (changed) { cam.tiltT = cam.tilt = def.pitch; window.dispatchEvent(new CustomEvent('hexfront-mode', { detail: m })); }
      place();
    },
    /** Performance mode (Bene 18.12.2026): the picture is drawn at up to 60 a second, but everything that is animated (units, effects) only moves in every second frame, 30 a second.
     *  A frame in between does just this: the camera moves on and the scene is drawn again as it stands. */
    camFrame(st) {
      cvR = null; shake = st.shk; boom = st.boom || 0;
      place();
      followStep(st.dt || 0);
      if (simReveal < 1) drawScene();
      if (simReveal > 0) drawModel(simReveal); // the in-between frame draws the model view too: without it the normal scene covered the uncovered part every second frame (flicker during the wipe to the analysis and the closing scene)
    },
    /** The empty room: { u, view, run } shows this unit alone, { all: true, view, run, fresh } every unit (the duel simulator), null brings the field back. run: another number = another scene; fresh: the camera jumps there. */
    roomZoom: () => def.D / room.dist,
    room(s) { if (!s?.u?.worker && !s?.u?.site) digger?.group.removeFromParent(); const was = roomSt?.scene, sc = s?.scene; if (was && was !== sc) { was.detach(); room.leave(); if (sharp !== null) { tilt.uniforms.uAmt.value = sharp; sharp = null; } } if (s) { daylight(null); room.enter(!!sc); if (sc && was !== sc) sc.attach({ scene, ZG, camera, canvas: cv, toField, dist: () => room.dist }); } else if (roomSt) { room.leave(); shadowFit(null, 0); R.resize(); } if (s && roomSt && s.run === roomSt.run) s.fresh = roomSt.fresh; if (s?.run !== roomSt?.run) { shot.clear(); tyres.clear(); feet.clear(); for (const o of LIGHTS) { o.i = 0; o.l.intensity = 0; } } roomSt = s; },
    /** True when the match scene is built and its shaders are linked (the loading screen waits for it). */
    warm() { return shaderGate.live && shaderGate.done && !shaderGate.queue; },
    /** The events of a step of the battle, for the clouds of the world Ost (nothing elsewhere and in performance mode). */
    /** A match on the map of the world Ost is being set up: its quarter is built now, bit by bit. */
    ostPrepare,
    /** The world Ost is still being built (the match shows a waiting ring over the last picture until it stands). */
    get building() { return MAP.id === 'ost' && !PERF.on && !(ostReady() && ostPost?.ready); },
    ostEvents(ev) {
      for (const e of ev) if (e.kill) killFeed.push(e.kill); // "Tauziehen": the points of the kills, for the numbers on the screen (tug-combo.js)
      if (killFeed.length > 200) killFeed.splice(0, killFeed.length - 200);
      if (ostFx && MAP.id === 'ost' && !PERF.on) ostFx.events(ev);
    },
    frame(st) {
      cvR = null;
      if (basesDue && !roomSt) { basesDue = false; rebuildBases(); }
      if (envId !== MAP.id && finT === null) applySkin(); // another match, another surroundings (map-theme.js)
      ostTick(performance.now() / 1000, simReveal > 0);
      const { S, ME, L, ghost, ghost2, ring, ring2, CR, WR, CP, PT, dt, workers = [0, 0], fac } = st, now = performance.now(), t = now;
      shake = st.shk; boom = st.boom || 0; colCity = st.city || null;
      if (S.ph !== lastPh) { if (S.ph === 'bat') startView(); lastPh = S.ph; }
      glareOff(); SKYU.uGlare.value = SKYU.uFlash.value = 0; if (roomSt || finT !== null) glare = flash = 0;
      if ((!roomSt || window.__hf3d?.hour !== undefined) && finT === null) daylight(isFlat() || MAP.id === 'ost' ? null : window.__hf3d?.hour ?? st.hour ?? null); // __hf3d.hour: a fixed hour for pictures
      lamps.begin(window.__hf3d?.lamps ?? (roomSt || finT !== null || isFlat() || MAP.id === 'ost' ? 0 : lampsAt(window.__hf3d?.hour ?? st.hour ?? null))); // __hf3d.lamps: a fixed strength for pictures
      place();
      for (const o of baseSpins) o.rotation.y = -now * o.userData.rate;
      GATE_CARS.length = 0; for (const u of L || []) if (u.t === 'bsv' && u.est !== undefined) GATE_CARS.push(f2w(u.x, u.y, 0)); // the boss's gate opens for his car on the country road
      LIFE_VIEW.cam = camera; LIFE_VIEW.h = cv.height / renderer.getPixelRatio(); // the walking people of the bases show only close up
      animateBases(basePumps, now / 1000, st.gnss || [], dt, flagSeen);
      DETAIL.on.value = skin() === 'desert' && !PERF.on ? 1 : 0; // performance mode: no fine ground detail texture
      if (desert && desert.env.visible) desert.update(now / 1000); // dust drifts over the field
      if (!yardCrew) syncWorkers(0, st.workers[0], t);
      if (!yardCrew) syncWorkers(1, st.workers[1], t);
      // units
      racketFx(S.ph === 'bat' && !roomSt ? L : [], st.ctick || 0, st.hz, st.city); // the racketeers go to the doors of their houses
      const seen = new Set(), farList = [], solList = [], spotOn = glowOn() && FLOOR_GLOW.on && !PERF.on; spots.begin();
      const row = Array.isArray(ghost) ? ghost : null; // a row of field works being drawn: all of it shows
      const wix = L.some((u) => isWall(u.t)) || (row ? row.length : ghost && isWall(ghost.t)) ? wallIndex(L, st.grid && ghost) : null; // sandbags and HESCO join up with their neighbours (wall.js), the one being placed included
      const hopOf = (u) => { // how far a unit is on top of a block it climbs over: 0..1
        if (!wix || u.ic || U[u.t]?.air || U[u.t]?.bld || u.gar !== undefined || u.roof !== undefined || !isWall(wix.at(u.team, u.x, u.y))) return 0;
        const x = Math.floor(u.x / 100) * 100 + 50, y = Math.floor(u.y / 100) * 100 + 50, { mask } = wallLinks({ team: u.team, x, y }, wix); let d = 1e9;
        for (let i = 0; i < 8; i++) if (mask >> i & 1) { const [dx, dy] = WDIR[i], l = Math.max(0, Math.min(50, ((u.x - x) * dx + (u.y - y) * dy) / (dx * dx + dy * dy))); d = Math.min(d, Math.hypot(u.x - x - dx * l, u.y - y - dy * l)); }
        return d < 30 ? 1 : 0;
      };
      for (const u of L) {
        if (PERF.on && u.rc) u.rc = 0; // performance mode (Bene 18.12.2026): no recoil animation when a unit fires (rc is only drawn)
        const en = u.team !== ME;
        let e = unitMap.get(u);
        const wk = isWall(u.t) ? wallLook(u, wix) : u.t === 'bun' ? (u.pool ? 'pool' : '') + (u.vfac ? '@' + u.vfac : '') : u.t === 'wrb' ? recruitLook(u, Q * USC, roofLift(u.rz || 0)) : skinOf(u) + (MANNED.has(u.t) ? '@' + (fac?.[u.own ?? u.team] || '') : ''), kind = u.t + (wk || '') + (u.ghost ? '+g' : ''); // a tunnel end that is not built yet is drawn as a ghost
        if (!e || e.en !== en || e.k !== kind || e.cv !== cver) { const was = e; if (e) { unitFade(e, 1); dyn.remove(e.group); freeUnit(e); /* the old picture (a new level, say) gives back what was its own */ } SKIN_ROLL.seed = u.id; SKIN_ROLL.n = 0; e = buildUnit(u.t, en, !!u.ghost, u.t !== 'sol' || !!u.w, wk); SKIN_ROLL.seed = null; onePass(e.group); if (!u.ghost && !isWall(u.t) && !DEAD_THINGS.has(u.t)) glowUnit(e, en ? 1 : 0); e.en = en; e.k = kind; e.cv = cver; dyn.add(e.group); e.group.scale.setScalar(usc(u.t)); unitMap.set(u, e); shot.rig(e, u.t, u.w);
          e.xl = u.xl || 1; if (was && e.xl > (was.xl || 1)) { for (const p of ['lx', 'ly', 'vx', 'vy', 'mv', 'mvs', 'dist', 'gait', 'la', 'yr', 'lmv', 'acc', 's1', 's2', 'gv']) if (was[p] !== undefined) e[p] = was[p]; // it keeps running in step
            const s = Q * WS * USC, big = u.t !== 'sol'; levelFx.rise(e, e.xl, { r: (big ? 27 : 10) * s, h: (big ? 26 : 19) * s }, now); } }
        seen.add(u);
        u.ang = isWall(u.t) ? 0 : u.a !== undefined ? u.a : u.t === 'wire' && u.wa !== undefined ? Math.atan2(WIRE.dirs[u.wa & 3][1], WIRE.dirs[u.wa & 3][0]) : u.team === 1 ? Math.PI : 0; // a barricade lies as it was turned when it was placed
        e.fort = !en && (FORT_CARDS.includes(u.card) || u.t === 'mgx' || u.roof !== undefined); // an own emplacement: orange in the analysis view
        e.group.scale.setScalar(u.yard ? USC * (u.t === 'sol' ? 1.2 : 1.6) : u.roof !== undefined ? USC : usc(u.t)); // the base is drawn larger, to see and click who is there
        if (e.lvT) e.group.scale.multiplyScalar(levelPop((now - e.lvT) / 1000)); // the swell of a new level
        if (u.cons > 0) e.group.scale.y *= 0.08 + 0.92 * (1 - u.cons / RT.buildTicks); // an emplacement under construction rises out of the ground
        const lag = u.lag ?? shiftOf(u), ux = u.x + (lag?.x || 0), uy = u.y + (lag?.y || 0); // lag: the show room draws between two steps of the simulation (unit-stage.js)
        e.group.position.copy(f2w(ux, uy, roofLift(u.rz || 0))); e.group.rotation.set(0, -(u.ang + (lag?.a || 0) + (u.yaw || 0)), 0); // start level every frame, poseUnit adds pitch and roll
        if (e.lx === undefined) { e.lx = ux; e.ly = uy; e.vx = 0; e.vy = 0; e.mv = 0; e.dist = 0; } // how fast and how far this unit really advances: drives the gait and the wheels
        { const ddx = ux - e.lx, ddy = uy - e.ly; e.lx = ux; e.ly = uy;
          if (dt > 0 && Math.hypot(ddx, ddy) < 80) { const a = Math.min(1, dt * 5); e.vx += (ddx / dt - e.vx) * a; e.vy += (ddy / dt - e.vy) * a; } // smoothed velocity: jostling back and forth cancels out
          e.mv = Math.hypot(e.vx, e.vy); if (e.mv < 4) e.mv = 0;
          // wheels turn no faster than at the marching bonus of before (2.535), however much the field and the bonus grow
          e.dist += Math.min(e.mv, statsOf(u.t, u.w).s * 2.535 * (st.speed || 1)) * dt;
          // the legs: a unit that runs faster (far from the enemy) steps only 20 % quicker than at its normal speed, at any game speed
          e.gait = (e.gait || 0) + Math.min(e.mv, statsOf(u.t, u.w).s * 1.2 * (st.speed || 1)) * dt; }
        { // turn rate and acceleration (smoothed): vehicles lean and dip with them
          if (e.la === undefined) { e.la = u.ang; e.yr = 0; e.lmv = 0; e.acc = 0; e.mvs = 0; }
          let da = u.ang - e.la; da = Math.atan2(Math.sin(da), Math.cos(da)); e.la = u.ang;
          if (dt > 0) { const a2 = Math.min(1, dt * 4); e.yr += (Math.max(-3, Math.min(3, da / dt)) - e.yr) * a2; e.mvs += (e.mv - e.mvs) * Math.min(1, dt * 1.5); e.acc += ((e.mvs - e.lmv) / dt - e.acc) * Math.min(1, dt * 3); } // the speed is smoothed once more before it is differentiated: a position that only changes on the 20 Hz ticks made the nose of helicopters and heavy vehicles nod (Ben 21.12.2026; at constant speed +-0.75 degrees before, +-0.06 after)
          e.lmv = e.mvs;
        }
        e.tp = e.tr = 0;
        if (getRelief() && u.t !== 'sol' && !u.yard && !u.rz && u.roof === undefined && !U[u.t]?.air && !isWall(u.t)) { // a machine lies on the slope under it (looks only): nose, tail and both sides feel the ground
          const c = Math.cos(u.ang + (u.yaw || 0)), s = Math.sin(u.ang + (u.yaw || 0)), L = SLOPE.len, Wd = SLOPE.wide;
          const hF = terrainH(ux + c * L, uy + s * L), hB = terrainH(ux - c * L, uy - s * L), hR = terrainH(ux - s * Wd, uy + c * Wd), hL = terrainH(ux + s * Wd, uy - c * Wd), k = Math.min(1, dt * SLOPE.spring);
          const wp = Math.max(-SLOPE.most, Math.min(SLOPE.most, Math.atan2(hF - hB, 2 * L))), wr = Math.max(-SLOPE.most, Math.min(SLOPE.most, Math.atan2(hL - hR, 2 * Wd)));
          if (e.sp === undefined || !(dt > 0)) { e.sp = wp; e.sr = wr; } else { e.sp += (wp - e.sp) * k; e.sr += (wr - e.sr) * k; } // on springs: it settles into a new slope instead of snapping to it
          e.tp = e.sp; e.tr = e.sr; e.group.position.y += ((hF + hB + hL + hR) / 4 - terrainH(ux, uy)) * WS; // carried by its four ends, not by the point under its middle
        }
        if (u.t !== 'sol' && !u.yard && !u.rz && u.roof === undefined && !U[u.t]?.air && !isWall(u.t) && !DEAD_THINGS.has(u.t) && U[u.t]?.s > 0 && !PERF.on) { // wheels and tracks press into the sand, deeper while they churn it (Bene 01.01.2027)
          const want = SINK.still + (SINK.move - SINK.still) * Math.min(1, e.mv / 20); e.snk = e.snk === undefined ? want : e.snk + (want - e.snk) * Math.min(1, dt * 3);
          e.group.position.y -= e.snk * e.group.scale.y * 0.01;
        }
        if (e.s1 === undefined) { const h1 = Math.sin(u.id * 12.9898) * 43758.5453, h2 = Math.sin(u.id * 78.233 + 1.7) * 12345.678; e.s1 = h1 - Math.floor(h1); e.s2 = h2 - Math.floor(h2); e.gv = u.id % 5; } // two random values per unit (from its id)
        if (wix || e.hop) { e.hop = (e.hop || 0) + (hopOf(u) - (e.hop || 0)) * Math.min(1, dt * 9); if (e.hop < 0.01) e.hop = 0; e.group.position.y += 11 * USC * Q * WS * e.hop; }
        if (u.ic) e.ick = Math.min(1, (e.ick || 0) + dt * 2); else if (e.ick) e.ick = Math.max(0, e.ick - dt * 2);
        if (u.t === 'sol' && !u.yard) { // every soldier stands a little off his slot and wanders from side to side while running
          const k = Math.min(1, e.mv / 14), own = 1 - Math.max(e.ick || 0, lag?.at || 0); // behind a block he keeps to his place
          e.group.translateX((e.s1 - 0.5) * 18 * WS * own);
          e.group.translateZ(((e.s2 - 0.5) * 18 * own + Math.sin((t / 1000) * (0.6 + e.s1 * 0.5) + e.s2 * 6.28) * 5 * k) * WS);
        }
        if (u.t === 'sol') { // a soldier who is small on the screen is drawn as one baked mesh (farPose in model-soldier.js); the selected one never
          const mw = e.group.matrixWorld.elements, wy = Math.hypot(mw[4], mw[5], mw[6]), wd = Math.hypot(mw[12] - camera.position.x, mw[13] - camera.position.y, mw[14] - camera.position.z); // his height and distance in the world, from the last frame
          const px = (18 * e.dyn.S * wy * (cv.height / renderer.getPixelRatio())) * camera.projectionMatrix.elements[5] / (2 * wd);
          lodV.set(mw[12], mw[13], mw[14]).project(camera); // outside the picture he is not posed either
          if (e.dyn.tf) { // Terra Firma's detailed man: the small things only when he is big on the screen (or selected or followed)
            const sm = e.skin ??= e.group.children.find((c) => c.isSkinnedMesh), k = sm?.geometry.userData.plain && (px < TF_NEAR && u.id !== st.sel && !(FL && FL.u === u) ? 'plain' : 'near');
            if (k && sm.geometry !== sm.geometry.userData[k]) sm.geometry = sm.geometry.userData[k];
          }
          e.px = px; const far = u.id !== st.sel && !(st.marks && st.marks.has(u.id)) && !(FL && FL.u === u) && ((e.lod ? px < LOD_PX + 6 : px < LOD_PX) || Math.abs(lodV.x) > 1.2 || Math.abs(lodV.y) > 1.3);
          if (far !== !!e.lod) { e.lod = far; if (e.fm) unitFade(e, 1); } // a fading unit gets its see-through materials anew for the other body
        }
        if (VFAR.has(u.t) && !u.ghost) { // a vehicle that is small on the screen: no crew, running gear stands still (poseUnit); the selected one never
          if (e.farOn) { e.group.updateMatrix(); e.group.matrixWorld.multiplyMatrices(e.group.parent.matrixWorld, e.group.matrix); } // a resting far vehicle (far-batch.js) has no world matrix of its own: take it from its position
          const mw = e.group.matrixWorld.elements, wy = Math.hypot(mw[4], mw[5], mw[6]), wd = Math.hypot(mw[12] - camera.position.x, mw[13] - camera.position.y, mw[14] - camera.position.z);
          const px = (40 * Q * WS * wy * (cv.height / renderer.getPixelRatio())) * camera.projectionMatrix.elements[5] / (2 * wd); // a vehicle is about 40 field units long
          lodV.set(mw[12], mw[13], mw[14]).project(camera);
          const far = u.id !== st.sel && !(st.marks && st.marks.has(u.id)) && !(FL && FL.u === u) && ((e.lod ? px < LOD_VEH_PX + 8 : px < LOD_VEH_PX) || Math.abs(lodV.x) > 1.2 || Math.abs(lodV.y) > 1.3);
          e.lod = far; e.px = px;
        }
        poseUnit(e, u, t); if (u.w === 'erp') knock(e, u);
        if (e.eject) { e.eject = false; if ((st.fade ? st.fade.get(u) ?? 1 : 1) > 0.999) tankShells.eject(e, u); } // the empty case of a tank (tank-recoil.js); not out of the fog
        unitFade(e, (st.fade ? st.fade.get(u) ?? 1 : 1) * (u.cam ? (u.team === ME ? 0.34 : 0.2) + 0.06 * Math.sin(now / 420 + u.id) : 1)); // a camouflaged Hedge sniper (Volksheer) shimmers see-through
        if (u.t === 'sol' && FARB && e.dyn && e.dyn.far && e.dyn.fmesh && !u.ghost && !(u.cons > 0)) solList.push(e); // a soldier in the far stage: his baked mesh is drawn in a batch
        if (e.lod && VFAR.has(u.t) && !u.ghost && !(u.cons > 0) && FARB) farList.push(e); // far stage: drawn in batches (far-batch.js)
        if (BODY[u.t] && !u.yard && !u.ghost && !(u.cons > 0) && !(u.hp <= 0) && !u.gone && (st.fade ? st.fade.get(u) ?? 1 : 1) > 0.999) lamps.lamp(u.t, ux, uy, u.ang + (lag?.a || 0) + (u.yaw || 0));
        if ((u.t === 'tec' || u.t === 'nar' || u.t === 'bsv') && !u.yard && (st.fade ? st.fade.get(u) ?? 1 : 1) > 0.999) tyres.drive(e, u, t, PT);
        if (!u.yard && !u.rz && !u.roof && !u.gar && !u.ghost && u.hp > 0 && !U[u.t]?.air && !(u.cam && u.w === 'nin') && (st.fade ? st.fade.get(u) ?? 1 : 1) > 0.999) feet.walk(e, u, t / 1000, u.t !== 'sol'); // soldiers leave prints, every ground unit treads the ground darker; // only on the ground and only who is in full view: prints must not give away a unit in the fog
        if (spotOn && !u.yard && !u.ghost && u.hp > 0 && !(u.cam && u.w === 'nin') && !u.rz && u.roof === undefined && u.gar === undefined && !U[u.t]?.air && !isWall(u.t) && !DEAD_THINGS.has(u.t) && (st.fade ? st.fade.get(u) ?? 1 : 1) > 0.999) spots.add(e.group.position, f2w(0, 0, 1).y, (u.t === 'sol' ? 17 : 44) * Q * WS * USC, en ? 1 : 0); // like the prints: nobody in the fog is given away
        // a helicopter flies higher than it used to and climbs over a house under it (looks only: the rules let aircraft fly over houses)
        if ((u.t === 'dro' || u.t === 'dhe' || (u.t === 'vos' || u.t === 'hal') || u.t === 'bmb') && !u.yard) {
          if (airT !== t) { airT = t; airTop = 0; for (const c of st.city || []) if (!c.dead) airTop = Math.max(airTop, wallTop(c) * Q * WS + (c.stall ? 0 : 0.3)); } // storeys and roof fittings of the highest house
          const want = airLift(), nt = performance.now();
          e.lift ??= want;
          e.lift += (want - e.lift) * Math.min(1, ((nt - (e.lt ?? nt)) / 1000) * (want > e.lift ? 3.5 : 1.8)); e.lt = nt;
          const alt = u.alt ?? 1, plane = !HELIS.has(u.t); // a bomber on its airfield sits on the ground (sim.js: u.alt)
          e.group.position.y += (plane ? planeLift(e.lift, CENTRE * WS) : e.lift) * alt - (1 - alt) * 20 * Q * WS * USC;
          if (plane) notePlane(u.id, u.x, u.y, (e.group.position.y - f2w(u.x, u.y, 0).y) / WS + CENTRE);
        }
        // a helicopter comes down when its crew has to get out
        const down = u.evac;
        if (down !== undefined && U[u.t].air) e.group.position.y = -Math.min(1, down / 1.5) * 24 * Q * WS;
        // a helicopter drifts, yaws and tilts, hovering as well as fighting (heli-sway.js, looks only); not on the stage of the end screen
        if (HELIS.has(u.t) && !u.yard && !u.st) {
          const w = heliSway(t / 1000, e.s1, e.s2, e.mvs), calm = down === undefined ? 1 : Math.max(0, 1 - down / 1.5), c = Math.cos(u.ang), s = Math.sin(u.ang), p = e.group.position;
          p.x += (c * w.fwd - s * w.side) * calm * WS; p.z += (s * w.fwd + c * w.side) * calm * WS; p.y += w.up * calm * WS;
          const r = e.group.rotation; r.order = 'YXZ'; // roll and pitch about its own axes, whichever way it heads
          r.y -= w.yaw * calm; r.x += w.roll * calm; r.z += w.pitch * calm;
        }
      }
      farBatch.run(farList); farBatch.runSoldiers(solList);
      tyres.draw(t); lamps.draw(); feet.draw(t / 1000, st.tick || 0); clouds.draw(t / 1000, skin() === 'desert' && simReveal <= 0, camera); groundHq(); if (!HQ.on) { if (skin() === 'desert') reliefTick(sun, false); else reliefOff(); } /* the high-quality mode: hq-fx/facade-depth.js */
      spots.end();
      for (const [u, e] of unitMap) if (!seen.has(u)) { unitFade(e, 1); dyn.remove(e.group); freeUnit(e); unitMap.delete(u); forgetPlane(u.id); }
      { let se = null; if (st.sel != null) for (const [u, e] of unitMap) if (u.id === st.sel) { se = e; break; } selLit(se, now); markLit(st.marks, now); }
      // placement preview
      for (let i = 0; i < Math.max(row?.length ?? 0, rowE.length); i++) {
        const w = row?.[i], e = rowE[i] ?? (rowE[i] = { key: '', m: null });
        if (!w) { if (e.m) e.m.group.visible = false; continue; }
        const look = wallLook(w, wix), key = w.t + look + (w.team !== ME ? 'e' : 'm');
        if (key !== e.key) { if (e.m) dyn.remove(e.m.group); e.m = buildUnit(w.t, w.team !== ME, false, true, look); e.key = key; dyn.add(e.m.group); e.m.group.scale.setScalar(USC); } // solid: see-through sand on sand cannot be seen
        e.m.group.visible = true; e.m.group.position.copy(f2w(w.x, w.y)); poseUnit(e.m, { ang: 0 }, t);
      }
      if (ghost && !row) {
        const gw = isWall(ghost.t) ? wallLook(ghost, wix) : (ghost.w || '') + (MANNED.has(ghost.t) ? '@' + (fac?.[ghost.own ?? ghost.team] || '') : ''), key = ghost.t + gw + (ghost.team !== ME ? 'e' : 'm'); 
        if (key !== ghostKey) { if (ghostE) dyn.remove(ghostE.group); ghostE = buildUnit(ghost.t, ghost.team !== ME, true, true, gw); ghostKey = key; dyn.add(ghostE.group); ghostE.group.scale.setScalar(usc(ghost.t)); }
        const ang = isWall(ghost.t) ? 0 : ghost.ang !== undefined ? ghost.ang : ghost.team === 1 ? Math.PI : 0;
        ghostE.group.visible = true; ghostE.group.position.copy(f2w(ghost.x, ghost.y)); ghostE.group.rotation.y = -ang;
        poseUnit(ghostE, { ang }, t);
        if (ghost.t === 'wire' || isWall(ghost.t)) ringGhost.visible = false; else setRing(ringGhost, ghost.x, ghost.y, statsOf(ghost.t, ghost.w).r);
      } else { if (ghostE) ghostE.group.visible = false; ringGhost.visible = false; }
      if (ghost2) {
        const key = ghost2.t + (ghost2.team !== ME ? 'e' : 'm');
        if (key !== ghost2Key) { if (ghost2E) dyn.remove(ghost2E.group); ghost2E = buildUnit(ghost2.t, ghost2.team !== ME, true, true); ghost2Key = key; dyn.add(ghost2E.group); ghost2E.group.scale.setScalar(usc(ghost2.t)); }
        const ang = ghost2.team === 1 ? Math.PI : 0;
        ghost2E.group.visible = true; ghost2E.group.position.copy(f2w(ghost2.x, ghost2.y)); ghost2E.group.rotation.y = -ang;
        poseUnit(ghost2E, { ang }, t);
      } else if (ghost2E) ghost2E.group.visible = false;
      plots.set(st.grid, st.plots); plots.line(st.line);
      if (st.ringRest) setRing(ringGhost, st.ringRest.x, st.ringRest.y, st.ringRest.r); // map editor: the unit put down last, while the next one hangs at the pointer
      if (ring) setRing(ringInfo, ring.x, ring.y, ring.r); else ringInfo.visible = false;
      rangeGlow.visible = !!(ring && st.glow); // only for a selected unit, not for the strike target
      if (rangeGlow.visible) { layDisc(rangeGlow, ring.x, ring.y, ring.r, 1.5); rangeGlow.material.uniforms.uT.value = now / 1000; rangeGlow.material.uniforms.uL.value = ring.r / 9; rangeGlow.material.uniforms.uIn.value = (ring.min || 0) / ring.r; }
      dangerGlows.forEach((m, i) => {
        const d = S.ph === 'bat' ? st.danger?.[i] : null;
        m.visible = !!d;
        if (d) { // own: white, on and off about three times a second
          if (d.own) m.material.uniforms.uC.value.setScalar(Math.sin(now / 1000 * 19) > 0 ? 1 : 0.25); else m.material.uniforms.uC.value.set(1.0, 0.1, 0.07);
          layDisc(m, d.x, d.y, d.r, 1.7); m.material.uniforms.uT.value = now / 1000; m.material.uniforms.uL.value = d.r / 9; }
      });
      minGlow.visible = rangeGlow.visible && !!ring.min;
      if (minGlow.visible) { layDisc(minGlow, ring.x, ring.y, ring.min, 1.6); minGlow.material.uniforms.uT.value = now / 1000; minGlow.material.uniforms.uL.value = ring.min / 9; }
      levelFx.update(now, renderer.getPixelRatio());
      radarFx.update(st.radar?.trucks || [], st.radar?.pings || [], now);
      if (ring2) setRing(ringSight, ring2.x, ring2.y, ring2.r); else ringSight.visible = false; // sight of the selected unit, fainter
      if (roomSt?.scene) roomSt.scene.frame({ ...st, running: roomSt.running }, now);
      if (!roomSt) syncCity(st.city, st.ctick, PT, dt, st.dc, st.hz, st.hk, st.ME, st.nukes, st.boon); syncPlaza(st.plaza, st.ME); syncPosts(roomSt ? null : st.posts ?? null, st.ME === 1 ? [current.enemy, current.own] : [current.own, current.enemy], now); syncTracks(st.TR || [], now); stepLights(now);
      syncDecals(CR, WR, st.ctick || 0); fallWrecks(decals, st.ctick || 0, PT, dt, WS, (airLift() - HELI_UP) / WS, planeLift(airLift() / WS, CENTRE)); deaths.step(st.ctick || 0, PT, st.cue); syncCorpses(PERF.on ? [] : CP, ME, now); syncFog(st.fog || null, st.lang || 'de', now, ME); // performance mode: no bodies and no blood pools
      glowBeams.count = coreBeams.count = smokeBeams.count = rocketBeams.count = 0;
      { const o = f2w(0, 0), at = st.fogAt; shot.veilAt = at ? (x, y) => at(x, y) > 0.3 : null; shot.veil = at ? (x, z) => at((x - o.x) / WS, (z - o.z) / WS) > 0.3 : null; } // 0.3: the units have begun to fade there
      shot.frame(dt); tankShells.step(Math.min(0.05, dt) * shot.slow);
      if (yardCrew && !roomSt) for (const T of yardCrew.teams.slice(oil.length)) T.g.visible = false;
      if (yardLife && !roomSt) for (const T of yardLife.teams.slice(oil.length)) T.g.visible = false;
      if (yardCrew && !roomSt) for (const tm of oil.length === 4 ? [0, 1, 2, 3] : [0, 1]) { // after shot.frame, which starts the effect quads of this frame: dust and sparks of the yard go into them
        const y = st.yard, yt = ((st.ctick || 0) * 1000) / 60; // the time of the match, so both browsers show the same
        yardCrew.sync(tm, st.workers[tm] || 0, yt, camera, ME, oil.length === 4, st.fac?.[tm]);
        yardLife.sync(tm, { oil: oil[tm], chip: extra[0][tm], lab: extra[1][tm], sat: extra[2][tm], meth: !!(extra[4] && extra[4][tm]), gnss: !!(st.gnss && st.gnss[tm]), dry: !!(y && y.dry[tm]), works: y ? y.works[tm] : null }, yt, camera, ME, oil.length === 4);
      }
      flamesBegin(dt, now / 1000, camera.position);
      syncFx(S, ME, PT, CR, WR, dt);
      for (const l of debris.update(dt, now)) if (PT.length < 520) for (let i = 0; i < (l.big ? 5 : 2); i++) PT.push({ x: l.x + (Math.random() - 0.5) * 14, y: l.y + (Math.random() - 0.5) * 10, vx: (Math.random() - 0.5) * 30, vy: -4 - Math.random() * 8, h: 4, vh: 14 + Math.random() * 16, l: 0.9, m: 0.9, s: l.big ? 22 : 12, c: '201,176,135' }); // a puff of dust where a piece first hits the ground
      debris.landed.length = 0;
      syncFlames(S.ph === 'bat' ? S.fl : null);
      healFx(S.ph === 'bat' ? L || [] : [], now, dt, healAt);
      syncSites(S.ph === 'bat' ? S.sites : null, PT, dt);
      syncShells(S.sh || [], S.ph === 'bat');
      syncAscend(S.ph === 'bat' ? S.up || [] : [], ME, now, (a, c, q) => { beam(glowBeams, a, c, 9 * q * WS, rgb('120,230,255')); });
      tunnelView.frame(S.ph === 'bat' ? st.tun || null : null, { PT, dt, now, speed: st.speed || 1, fogAt: st.fogAt });
      shot.city = st.city || null; // the grenades clear the roofs
      const lobNew = S.ph === 'bat' && shot.lobbed(S.na || [], S.mi || [], dt * shot.slow); // grenades and Javelin missiles: shot-fx.js; the former picture with ?fxold=1
      syncLobbed(S.ph === 'bat' && !lobNew ? S.na || [] : [], S.ph !== 'bat' ? [] : lobNew ? (S.mi || []).filter((o) => o.sting) : S.mi || [], (a, c, q) => { beam(glowBeams, a, c, 7 * q * WS, rgb('255,160,60')); beam(coreBeams, a, c, 2.6 * q * WS); }, stinger);
      crateFx(S.ph === 'bat' ? st.drop : null, st.ctick || 0, now); // the supply crate of Classic (probe.js)
      empFx3(S.ph === 'bat' ? st.emps : null, st.ctick || 0);
      tacNewFx(S.ph === 'bat' ? st.tacs : null, st.ctick || 0, ME, S.ph === 'bat' ? st.lend : null);
      strikeFx(S.ph === 'bat' ? st.air : null, ME, (a, c) => { beam(glowBeams, a, c, 9 * WS, rgb('255,140,40')); beam(coreBeams, a, c, 3.5 * WS); });
      { const age = nukeFx(S.ph === 'bat' ? st.nukes : null, st.tick), L = nukeLight(roomSt || finT !== null ? -1 : age); glare = L.dusk; flash = L.flash; flashCol = L.col; } glareOn();
      falloutFx(S.ph === 'bat' ? st.fallout : null, st.tick, now);
      molotovFx.update(S.ph === 'bat' ? st.fires : null, st.ctick || 0, now, st.fogAt);
      bombFx.update(now, shot.slow); rocketFx.update(now, shot.slow);
      flamesEnd();
      gunshipFx(S.ph === 'bat' ? st.gunship : null, ME, (a, c, q) => { if (PERF.on) return; beam(glowBeams, a, c, 4 * q * WS, rgb('255,160,60')); beam(coreBeams, a, c, 1.5 * q * WS); });
      if (S.ph === 'bat' && S.bu && !shot.bullets(S.bu, dt * shot.slow) && !PERF.on) for (const b of S.bu) { // the former beams, only with ?fxold=1
        const a = f2w(b.x - b.vx * b.tl, b.y - b.vy * b.tl, b.z - (b.vz || 0) * b.tl), c = f2w(b.x, b.y, b.z);
        beam(glowBeams, a, c, (b.big || b.rk ? 6 : 3.2) * WS * 1.3, rgb(b.rk ? '255,110,30' : '255,170,60')); beam(coreBeams, a, c, (b.big || b.rk ? 2.6 : 1.5) * WS * 1.3);
        if (b.mini) { // the minigun: a whole swarm of tracers round every round (drawn only)
          const v = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / v, uy = b.vy / v, gone = 1000 - b.l * v; // how far the round has flown
          for (const [side, back] of [[15, 25], [-13, 55], [6, 85], [-19, 110], [21, 135], [-5, 20], [11, 65]]) {
            if (gone < back) continue;
            const wide = Math.min(1, (gone - back) / 150), x = b.x - ux * back - uy * side * wide, y = b.y - uy * back + ux * side * wide;
            const p = f2w(x - ux * 30, y - uy * 30, b.z), q = f2w(x, y, b.z);
            beam(glowBeams, p, q, 4.2 * WS * 1.3, rgb('255,150,40')); beam(rocketBeams, p, q, 2 * WS * 1.3, rgb('255,135,20'));
          }
        }
      }
      shot.flush();
      for (const m of [glowBeams, coreBeams, smokeBeams, rocketBeams]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
      if (roomSt) shadowFit(room.target, 0, Math.min(ext, Math.max(0.6, room.dist * (roomSt.scene ? 1.35 : 1.1)))); else _sv.set(sp.x, HGY, sp.z), shadowFit(FL ? camera.position : _sv, FL ? 0 : camera.position.distanceTo(_sv));
      if (roomSt) looked = false; else if (shadowTick % 8 === 0) trim(); // (in the show room nothing looks: every flag moves there)
      renderer.shadowMap.needsUpdate = (shadowTick++ & 1) === 0 || finT !== null; /* in the closing scenes every frame: the nursery moves round the table, a map one frame old made its shadows flicker (Bene 27.12.2026) */ // the shadow map is redrawn every second frame: half the shadow cost, nobody sees the lag
      glowStep(st.glows, now);
      followStep(dt);
      grade.frame(gradeOn && !PERF.on && !isFlat() && skin() === 'desert'); // the switch in the options; off in the performance mode, Flat White and the hologram look
      hqFxFrame(st, now, dt, t); // hq-fx: the effects of the high-quality mode, before the picture is drawn
      if (roomSt?.scene && document.getElementById('tug')) capTugLights();
      // a new match scene (units appear): its shaders are built before it is drawn for the first time, in small slices (a few objects per frame, renderer.compile) and then linked
      // in parallel (compileAsync). Before, the first draw built about 50 programs in one go and froze the page for up to 1.5 s, exactly while the "both ready" flash plays.
      // The page stays free in between; the first picture waits (at most 3 s).
      // Asked of the units handed in (L), not of the models made for them: a unit may be drawn without one of its own.
      // Tauziehen waits for the real surfaces (hq-tex.js): they change every material, and compiled before they arrived all of them were built a second time, in one frozen picture.
      const tug = !!roomSt?.scene && !!document.getElementById('tug'), texDue = tug && hqWanted() && !hqReady() && now - born < 6000;
      const units = !texDue && L.length > 0;
      if (units !== shaderGate.live) {
        shaderGate.live = units;
        if (shaderGate.live) { shaderGate.t0 = performance.now(); shaderGate.done = false; shaderGate.queue = shaderChunks(scene, 0); }
      }
      if (!shaderGate.done && shaderGate.queue) {
        const tq = performance.now();
        const prevRT = renderer.getRenderTarget(); renderer.setRenderTarget(composer.readBuffer); // the programs depend on the target (colour space, tone mapping): compile for the one the scene is really drawn into
        try { while (shaderGate.queue.length && performance.now() - tq < 7) renderer.compile(shaderGate.queue.shift(), camera, scene); } catch { shaderGate.queue.length = 0; }
        if (!shaderGate.queue.length) { shaderGate.queue = null; try { renderer.compileAsync(scene, camera).then(() => { shaderGate.done = true; }, () => { shaderGate.done = true; }); } catch { shaderGate.done = true; } }
        renderer.setRenderTarget(prevRT);
      }
      if (!texDue && simReveal < 1 && (!shaderGate.t0 || shaderGate.done || performance.now() - shaderGate.t0 > (tug ? 6000 : 3000))) drawScene();
      if (simReveal > 0) drawModel(simReveal); // the briefing at the end: the scene as a model
      else if (simWait >= 0 && unitMap.size && ++simWait > 1500) { simWait = -1; drawWhite(0); simView.draw(0, vw, vh); simView.dispose(); simView.warmEdges(); } // once, 1.5 s into the match: the shaders of the model view compile now, behind a scissor of width 0, not as a 130 ms freeze when the briefing begins
    },
    /** How far the model view is uncovered (0: the game as it is, 1: all of it). */
    /** The closing scene at time t seconds (null: off, the game's look comes back). colors: [own, enemy] for the armbands. */
    /** Loads and builds the closing scene of this match (finale-scenes.js) while the briefing runs; finaleScene: what finale.js needs to know of it. */
    async finalePrep(kind) { await fin.prep(kind); warmFinale(); }, get finaleScene() { return fin.scene; },
    finale(t, colors) { if (t === null) { if (finT !== null) { finT = null; fin.stop(); applySkin(); } return; } if (finT === null) { daylight(null); fin.start(colors); } finT = t; },
    /** The model view over the left part k of the picture (0 = off). dark: the dark measuring table (camera mode Analysis, the gunship), else white like the style Flat White (the end of a match). */
    sim(k, dark) { if (k > 0) { simReveal = k; simDark = !!dark; } else if (simReveal) { simReveal = 0; simView.dispose(); } },
  };
  /** The lamps of the closing scene change the shaders of everything on the field; built in one go at its first picture that froze the page for 4 to 7 s (measured 26.12.2026, the generals too).
   *  So: built during the briefing, a few objects a frame; the lamps are only on while a slice is built, nothing of it is seen. */
  async function warmFinale() {
    // compile() counts the lamps inside the given object on top of those of the scene: a group with lamps in it is taken apart, else the shaders are built for lamps that never burn
    const lit = (o) => { let l = false; o.traverse((c) => { l ||= !!c.isLight; }); return l; }, apart = (o) => (o.isLight ? [] : lit(o) ? o.children.filter((c) => c.visible).flatMap(apart) : [o]);
    const all = shaderChunks(scene, 0).flatMap(apart), S = fin.scene, own = new Set(); let on = false;
    const under = (f) => { if (finT !== null) return false; const h = hemi.intensity, s = sun.intensity, rt = renderer.getRenderTarget(); fin.start(); on = true; try { f(); } catch (e) { console.warn('finale', e.message); } fin.stop(); on = false; hemi.intensity = h; sun.intensity = s; renderer.setRenderTarget(rt); return true; };
    under(() => scene.children.forEach((o) => { if (o.visible && o.userData.real) { shaderChunks(o, 0).flatMap(apart).forEach((c) => { own.add(c); }); } }));
    const jobs = [...all.map((o) => [o, false]), ...[...own].flatMap((o) => [[o, false], [o, true]])]; // true: drawn straight to the screen by the model view (another program)
    while (jobs.length) {
      await new Promise((r) => requestAnimationFrame(r)); if (S !== fin.scene) return;
      if (!under(() => { const t = performance.now(); while (jobs.length && performance.now() - t < 6) { const [o, bare] = jobs.pop(); renderer.setRenderTarget(bare ? null : composer.readBuffer); renderer.compile(o, camera, scene); } })) return;
    }
  }
  let simReveal = 0, simWait = 0, simDark = false;
  const shaderGate = { t0: 0, done: false, live: false, queue: null };
  /** The scene cut into pieces of a few objects (a piece is compiled in well under a frame): big groups are split up to two levels deep. */
  const shaderChunks = (o, d) => (d < 2 && o.children.length > 6 ? o.children.flatMap((c) => shaderChunks(c, d + 1)) : [o]).filter((c) => c.visible);
  const simView = createSimView({ renderer, scene, camera, parent: ZG, f2w, flashLights: () => LIGHTS.map((s) => s.l).concat(ZG.children.filter((o) => o.userData.hqfx)), units: () => unitMap.values(), houses: () => takenHouses(true) });

  const flatView = createFlatView({ scene, camera, parent: ZG, f2w });
  sideMarks = () => { crews.forEach((g, i) => { g.userData.team = i === (seat & 1) ? 0 : 1; }); yardCrew?.teams.forEach((T, i) => { T.g.userData.team = (i & 1) === (seat & 1) ? 0 : 1; }); flatView.reset(); }; sideMarks();
  /** Builds the shaders of [object, material] pairs ahead of time: a few at a time, linked side by side by the graphics driver while the game goes on. A shader that is first
   *  asked for by a picture stops that picture until it is done, one after the other: on Vostokgorod up to four seconds in one go (measured 30.12.2026). dress(true/false): what
   *  the materials wear only for this. Settles when all are ready (or after 12 s). */
  async function warm(pairs, dress = null) {
    const seen = new Set(), progs = new Set(), jobs = pairs.filter(([o, m]) => { const k = [m.uuid, o.isInstancedMesh ? (o.instanceColor ? 2 : 1) : 0, o.receiveShadow, !!o.geometry?.attributes.color, !!o.isSkinnedMesh].join(); return !seen.has(k) && seen.add(k); });
    while (jobs.length) {
      const list = jobs.splice(0, 3).map(([o, m]) => Object.create(o, { material: { value: m } })), rt = renderer.getRenderTarget();
      dress?.(true, list); renderer.setRenderTarget(composer.readBuffer);
      try { for (const m of renderer.compile({ traverse: (f) => list.forEach(f), traverseVisible() {} }, camera, scene)) { const p = renderer.properties.get(m).currentProgram; if (p) progs.add(p); } } catch (e) { console.warn('warm', e.message); }
      dress?.(false, list); renderer.setRenderTarget(rt); await new Promise((r) => setTimeout(r, 0));
    }
    for (const t0 = performance.now(); performance.now() - t0 < 12000 && [...progs].some((p) => !p.isReady());) await new Promise((r) => setTimeout(r, 30));
    for (const p of progs) if (p.program && p.isReady()) { await new Promise((r) => requestAnimationFrame(r)); if (p.program) { p.getUniforms(); p.getAttributes(); } } // (02.01.2027) the first question for its inputs waits for the graphics card, too: one a picture, not all in the picture that shows the first of them
  }
  /** The real surfaces of buildings and ground (hq-tex.js) change the shader of every material that wears them: built before they are put on. */
  function warmSurfaces(mats, put) {
    const pairs = [], grounds = new Set(); hqBases(basesG, true); mapG?.scene.surfaces(true); // (the bases and the moving parts of a map wear copies of their own)
    scene.traverse((o) => { if (o.isMesh) for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m && (mats.has(m) || m.userData.hqTry)) { pairs.push([o, m]); if (m.userData.hqTry) grounds.add(m); } });
    hqBases(basesG, false); mapG?.scene.surfaces(false);
    return warm(pairs, (on, list) => { for (const { material: m } of list) if (grounds.has(m)) m.userData.hqTry(on); else put(m, on); });
  }
  function takenHouses(free) { return (cityG ?? mapG?.scene.town)?.owned(free) ?? []; }
  const drawModel = (k) => { if (simDark) simView.draw(k, vw, vh); else drawWhite(k); };
  /** The model view at the end of a match (Bene 31.12.2026): the look of the style Flat White, through the composer so that it has the soft shade in the corners, over the
   *  left part (reveal) of the picture already on the screen. The houses of a taken complex wear the colour of who holds them. */
  function drawWhite(reveal) {
    const lamps = LIGHTS.map((s) => s.l).concat(ZG.children.filter((o) => o.userData.hqfx)), was = [hemi.color.getHex(), hemi.groundColor.getHex(), hemi.intensity, sun.color.getHex(), sun.intensity, scene.fog, bloom.strength, ao.enabled, fogSheet.visible, lamps.map((l) => l.intensity)];
    hemi.color.set(FLAT_LOOK.sky); hemi.groundColor.set(FLAT_LOOK.ground); hemi.intensity = FLAT_LOOK.hemi; sun.color.set(FLAT_LOOK.sun); sun.intensity = FLAT_LOOK.sunInt;
    scene.fog = null; bloom.strength = 0; ao.enabled = !PERF.on; fogSheet.visible = false; for (const l of lamps) l.intensity = 0; // (intensity, not visible: a light switched off makes every shader compile anew)
    renderer.setRenderTarget(null); renderer.setScissorTest(true); renderer.setScissor(0, 0, Math.ceil(vw * Math.min(1, reveal)), vh); // only the last pass draws onto the screen, so only it is cut
    flatView.wear(takenHouses());
    try { composer.render(); } finally {
      flatView.strip(); renderer.setScissorTest(false);
      hemi.color.setHex(was[0]); hemi.groundColor.setHex(was[1]); hemi.intensity = was[2]; sun.color.setHex(was[3]); sun.intensity = was[4]; scene.fog = was[5]; bloom.strength = was[6]; ao.enabled = was[7]; fogSheet.visible = was[8];
      lamps.forEach((l, i) => { l.intensity = was[9][i]; });
    }
  }
  /** One picture through the composer; in the style Flat White the scene wears white for it (not in the show room and the closing scenes). */
  /** The world Ost: one picture the way the style probe puts it together (ost/post.js): the air of a wet November, the dark where things meet, a plain film look. */
  function drawOst() {
    renderer.getDrawingBufferSize(ostSize); if (!ostSize.equals(ostWas)) { ostWas.copy(ostSize); ostPost.resize(ostSize.x, ostSize.y, 1); }
    const u = OST.unit * K, high = Math.max(1, camera.position.y / u / OST.clear) ** 0.75; // from high above the air is thinned, or the commander would look into a grey wall: the look of the probe holds up to OST.clear metres
    const now = performance.now() / 1000; ostFx.update(Math.min(0.1, Math.max(0, now - (ostT || now)))); ostT = now;
    ostPost.shared.uOrg.value.set(0, HGY, -OST.zMid * u); // where the metres of the quarter begin in this picture
    ostPost.U.uUnit.value = u; ostPost.fog.set(OST.fog[0] / high, OST.fog[1], OST.fog[2] / high, 0); ostPost.render(performance.now() / 1000);
  }
  function drawScene() {
    glowSet(glowOn() ? 1 : 0, current.own, current.enemy);
    if (MAP.id !== sizedFor) R.resize(); // another map in the next match: the size of the picture depends on it
    if (MAP.id === 'ost' && !PERF.on && !roomSt && finT === null) { if (ostPost?.ready && (ostReady() || performance.now() - ostWait > 15000)) drawOst(); else ostWait ||= performance.now(); return; } // (until the quarter stands the last picture stays: an empty field without its air would flash up)
    if (!isFlat() || roomSt || finT !== null) { composer.render(); return; }
    flatView.wear(); try { composer.render(); } finally { flatView.strip(); }
  }

  // post: bloom only on really bright things (rim, projector, sparks)
  const AO = { radius: 0.08, strength: 0.85, size: 0.5, clear: 0.92 }; // world units (a house is about 0.3 high), how dark, share of the picture's size, what counts as unshaded
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 2 }));
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);
  // High-quality mode only (Ben 18.12.2026: what else makes it look better): soft shade where things meet - under eaves, in corners, at the foot of walls,
  // under vehicles and crates (ambient occlusion from the depth of the picture, GTAOPass of three.js). Worked out at half the size of the picture.
  // See-through things (fog, tracks, glows, smoke) and sprites are left out of its depth picture, or they would cast such shade themselves.
  const ao = new GTAOPass(scene, camera, 1, 1, undefined, { radius: AO.radius, distanceExponent: 1, thickness: 0.6, distanceFallOff: 1, scale: 1, samples: 12, screenSpaceRadius: false }); ao.blendIntensity = AO.strength; ao.enabled = HQ.on;
  // open, flat ground comes out of the pass a little grey (about 5 %); everything lighter than AO.clear counts as unshaded, so only real corners darken
  ao.blendMaterial.fragmentShader = 'uniform float intensity; uniform sampler2D tDiffuse; varying vec2 vUv; void main() { float a = clamp(texture2D(tDiffuse, vUv).r / ' + AO.clear.toFixed(2) + ', 0.0, 1.0); gl_FragColor = vec4(vec3(mix(1.0, a * a, intensity)), 1.0); }';
  { const size = ao.setSize.bind(ao); ao.setSize = (w, h) => size(Math.max(1, Math.round(w * AO.size)), Math.max(1, Math.round(h * AO.size)));
    // only lit, solid bodies with normals go into its depth picture: overlays, glows, fog, tracks, sprites and things placed by a shader of their own stay out
    const hide = ao.overrideVisibility.bind(ao), body = (m) => m && (m.isMeshLambertMaterial || m.isMeshStandardMaterial || m.isMeshPhongMaterial) && !m.transparent && m.depthWrite && m.depthTest && m.visible && m.colorWrite;
    let sky = null; const show = ao.restoreVisibility.bind(ao); ao.restoreVisibility = () => { show(); scene.background = sky; }; // the picture of the sky is drawn as a plane standing at the middle of the field when every material is swapped: it has to be out for this pass
    ao.overrideVisibility = () => { hide(); sky = scene.background; scene.background = null; scene.traverse((o) => { if (!o.visible || !(o.isMesh || o.isSprite)) return; if (o.isSprite || o.isInstancedMesh || !o.geometry.attributes.normal || !(Array.isArray(o.material) ? o.material.some(body) : body(o.material))) o.visible = false; }); }; }
  // some flat pieces of the town carry normals of length zero (lit evenly on purpose): as a direction that is no number at all, and the shade pass would blacken the whole piece. They count as facing the camera.
  ao.normalMaterial.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('gl_FragColor = vec4( packNormalToRGB( normal )', 'if (!(dot(vNormal, vNormal) > 1e-8) || !(dot(normal, normal) > 0.5)) normal = vec3(0.0, 0.0, 1.0);\n gl_FragColor = vec4( packNormalToRGB( normal )'); };
  composer.addPass(ao);
  // a single NaN or infinite pixel (half float buffer) is spread into a black square by the bloom blur: scrub the picture before it
  composer.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); if (any(isnan(c)) || any(isinf(c))) c = vec4(0.0, 0.0, 0.0, 1.0); gl_FragColor = vec4(min(c.rgb, vec3(24.0)), c.a); }' }));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.55, 0.5, 0.92);
  composer.addPass(bloom);
  // tilt-shift: the picture is sharp in a band across the middle and softly blurred towards the top and bottom edge - the field looks like a model on a table
  const tilt = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uPx: { value: new THREE.Vector2(1 / 1000, 1 / 600) }, uAmt: { value: 2.6 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D tDiffuse; uniform vec2 uPx; uniform float uAmt; varying vec2 vUv; void main(){ float d = abs(vUv.y - 0.5); float r = smoothstep(0.17, 0.5, d) * uAmt; vec4 c = texture2D(tDiffuse, vUv); if (r < 0.08) { gl_FragColor = c; return; } float n = 1.0; for (int i = 0; i < 12; i++) { float a = float(i) * 0.5236; vec2 o = vec2(cos(a), sin(a)) * r * uPx; c += texture2D(tDiffuse, vUv + o); c += texture2D(tDiffuse, vUv + o * 0.5); n += 2.0; } gl_FragColor = c / n; }' });
  composer.addPass(tilt);
  grade = makeGrade(THREE); composer.addPass(grade.pass);
  composer.addPass(new OutputPass());
  hqFxAttach({ THREE, renderer, scene, camera, composer, sun, hemi, ZG, dyn, f2w, skin, cam, lightParent: ZG, flashLights: LIGHTS, units: () => unitMap, following: () => FL, anchors: { bloom, tilt, ao, grade: grade.pass }, W, H }); // hq-fx: what the effects may touch
  smaa = new SMAAPass(1, 1); smaa.enabled = false; composer.addPass(smaa); // behind the output pass: it needs the picture as the screen shows it
  crisp = sharpenPass(THREE, 0.45); crisp.enabled = false; composer.addPass(crisp);
  applySkin(); // the saved choice
  R.flash = flashLight; R.shot = shot;
  R.bomb = { ...bombFx, drop(ev, hex) { // a bomb of the Nordstar leaves the plane where it is drawn
    const h = ev.strike ? undefined : planeZ(ev.src) ?? planeNear(ev.x, ev.y, 160);
    bombFx.drop(h === undefined ? ev : { ...ev, z0: h - 20 }, hex);
  } };
  // a rocket of the Vostok-7 starts at the mouth of its pod, wherever the helicopter has drifted to: left and right as the rules say, inner and outer in turn
  const podStart = (e, u, ev) => {
    const a = u.a ?? (u.team === 1 ? Math.PI : 0), side = Math.sign(Math.cos(a) * (ev.y0 - u.y) - Math.sin(a) * (ev.x0 - u.x)) || 1;
    e.podN = (e.podN || 0) + 1;
    const p = e.dyn.pods[((e.podN - 1) >> 1) & 1].clone(); p.z *= side;
    e.group.updateMatrix(); p.applyMatrix4(e.group.matrix);
    const o = f2w(0, 0, 0), x0 = (p.x - o.x) / WS, y0 = (p.z - o.z) / WS;
    return { ...ev, x0, y0, z0: (p.y - f2w(x0, y0, 0).y) / WS };
  };
  R.rocket = { ...rocketFx, launch(ev) { // the rocket leaves the model of the vehicle that fires it
    let from = null, me = null;
    for (const [u, e] of unitMap) if (u.id === ev.src) { from = { u, model: e.dyn }; me = e; break; }
    let e = ev.pod && me?.dyn.pods ? podStart(me, from.u, ev) : ev;
    const high = e.z1 > 6 ? planeNear(e.x1, e.y1) : undefined; // a rocket sent after a plane flies up to it
    if (high !== undefined) e = { ...e, z1: high };
    rocketFx.launch(e, from);
  } };
  { const ev0 = shot.ev, taps = []; shot.ev = (e) => { for (const f of taps) f(e); return ev0(e); }; window.__hqfx.ctx().events = { on: (f) => taps.push(f), off: (f) => { const k = taps.indexOf(f); if (k >= 0) taps.splice(k, 1); } }; } // hq-fx: dyn-light.js listens to the events of the simulation (grenade, Javelin, shell hits) that have no light of their own; with no listener nothing changes
  R.debris = debris.burst; R.debrisClear = () => { debris.clear(); deaths.clear(); };
  R.dies = (kind) => !!DEATHS[kind]; // this vehicle has a destruction of its own (death-fx.js)
  window.__hf3d = { ost: () => ostPost, composer, craterDecal, R, camera, cam, HG, K, HGY, ZG, def, tcam, renderer, corpses, decals, scene, lodPx: (v) => (v === undefined ? LOD_PX : (LOD_PX = v)), lodVeh: (v) => (v === undefined ? LOD_VEH_PX : (LOD_VEH_PX = v)) }; // measuring hook for tests and the camera tools
  R.resize();
  return R;
}
