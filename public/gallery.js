// gallery.js - development gallery of every model of the game: units, emplacements, buildings, each in its own cell with its own camera.
// Not part of the game. Open /gallery.html, or drive it by URL (for screenshots):
//   k=kol,mas,dro     the items (see ITEMS; sets: all, row, units, forts, buildings)
//   state=idle|march|fire|dmg|dead     what the models do
//   t=1500            time frozen at this many ms (the slider does the same); without it time runs
//   draft=model-pak.js:buildPak:pak   a model that is not wired into the game yet: file, its build function, the unit whose numbers it uses (id: the function name)
//   site=chip:base-chip.js:buildChip   a building that is not wired in yet: site key, file, its build function (then k=chip shows it)
//   yaw, pitch, zoom  camera; true=1 the same scale in every cell; cols=n; team=1 enemy colour; bare=1 no controls
// window.__stats lists triangles, draw calls and moving parts per item; window.__ready is set after the first frame.
import * as THREE from 'three';
import { buildUnit, poseUnit, buildBases, buildWreck, HAS_WRECK, f2w, WS, moduleAt, mat } from './models3d.js';
import { current, teamShades } from './colors.js';
import { Q } from './sim.js';
import { buildArtillery } from './model-artillery.js';
import { animateBases } from './base-anim.js';
import { UNITS } from './sim.js';
import { sitePos, worksPos } from './rt.js';


const q = new URLSearchParams(location.search), num = (k, d) => (q.has(k) ? Number(q.get(k)) : d);

// ---- what can be shown ----
const unit = (k, name, w = '') => ({ id: w || k, name, kind: 'unit', k, w });
// a model that is not wired into the game yet (or one of its style variants): built here with the same arguments buildUnit() hands over
const draft = (id, name, k, build, style) => ({ id, name, kind: 'unit', k, w: '', build: (en) => { const g = new THREE.Group(); return { group: g, dyn: build({ g, mat: (col) => mat(col), S: Q * WS, sh: teamShades(en ? current.enemy : current.own), style }) }; } });
const base = (id, name, key, lv = 1, fac = null) => ({ id, name, kind: 'base', key, lv, fac });
export const ITEMS = [
  unit('sol', 'Sturmsoldat', 'ak'), unit('sol', 'Hoodlum', 'uzi'), unit('sol', 'Scharfschütze', 'snp'), unit('sol', 'Ochotnik', 'snk'), unit('sol', 'Grenadier', 'gl'), unit('sol', 'Scorcher', 'flame'), unit('sol', 'Javelin', 'jav'),
  unit('sol', 'Elitesoldat', 'eli'), unit('sol', 'Sicario', 'sic'), unit('sol', 'Francotirador', 'fco'), unit('sol', 'Kartellboss', 'bos'), unit('sol', 'Präsident', 'prs'), unit('sol', 'Ölbaron', 'oba'), unit('sol', 'Comandante', 'com'), unit('sol', 'Schmuggler', 'smu'), unit('sol', 'Erpresser', 'erp'), unit('sol', 'Guerillero', 'gue'), unit('sol', 'RPG-Schütze', 'rpg'), unit('sol', 'Berittener', 'gur'), unit('sol', 'Tunnelgräber', 'grb'), unit('sol', 'Panzerfaust', 'rkt'), unit('sol', 'Molotow', 'mol'), unit('sol', 'Heckenschütze', 'rsn'), unit('sol', 'Stinger', 'pzf'), unit('sol', 'Schrot', 'sg'),
  unit('tec', 'Technical'), unit('kol', 'Kampfpanzer'), unit('zar', 'Zar'), unit('vol', 'K2-Volga'), unit('tgr', 'Tigr'), unit('hmr', 'HUM-R'), unit('apc', 'Búfalo'), unit('shm', 'Matador'), unit('hal', 'Halcón'), unit('nar', 'Narco-Pickup'), unit('vos', 'Vostok-7'), unit('mini', 'Mosquito'), unit('mas', 'Mastodon'), unit('lob', 'Lobster'), unit('btr', 'BTR-97'), unit('bab', 'Babushka'), unit('dro', 'Cobra'), unit('dhe', 'DIY-Helikopter'), unit('bmb', 'Bomber'),
  unit('pkr', 'Panzerkarre'), unit('plz', 'Planierpanzer'), unit('bsv', 'Boss-SUV'), unit('bik', 'Macheten-Biker'), unit('med', 'Sanitäts-LKW'), unit('rad', 'Radar-LKW'), unit('spw', 'Spawn-LKW'),
  unit('mor', 'Artillerie'), unit('mg', 'MG-Nest'), unit('camp', 'Sammellager'), unit('pak', 'Panzerabwehr'), unit('mgx', 'Befestigtes Nest'), unit('wire', 'Stacheldraht'), unit('tun', 'Tunneleingang'), unit('tux', 'Tunnelausgang'), unit('tex', 'Großer Tunnelausgang'),
  draft('mor-accent', 'Artillerie neu: Akzent', 'mor', buildArtillery, 'accent'), draft('mor-team', 'Artillerie neu: Teamfarbe', 'mor', buildArtillery, 'team'), draft('mor-camo', 'Artillerie neu: Tarnflecken', 'mor', buildArtillery, 'camo'),
  base('barracks', 'Kaserne', 'barracks'), base('barracks-aegis', 'Kaserne Terra Magnum', 'barracks', 1, 'aegis'), base('barracks-krasny', 'Kaserne Krasny Vektor', 'barracks', 1, 'krasny'), base('barracks-cartel', 'Kaserne Kartell', 'barracks', 1, 'cartel'), base('barracks-aurora', 'Kaserne AURORA', 'barracks', 1, 'aurora'), base('factory2', 'Fahrzeugfabrik Stufe 2', 'factory', 2), base('factory3', 'Fahrzeugfabrik Stufe 3', 'factory', 3), base('factory-reb', 'Fahrzeugfabrik Rebellen', 'factory', 1, 'freedom'), base('airfield-reb', 'Flugplatz Rebellen', 'airfield', 1, 'freedom'), base('factory-car', 'Fahrzeugfabrik Kartell', 'factory', 1, 'cartel'), base('airfield-car', 'Flugplatz Kartell', 'airfield', 1, 'cartel'), base('oil1', 'Ölturm 1', 'oil', 1), base('oil2', 'Ölturm 2', 'oil', 2), base('oil3', 'Ölturm 3', 'oil', 3), base('oil4', 'Ölturm 4', 'oil', 4),
  base('oil5', 'Ölturm 5', 'oil', 5), base('oil6', 'Ölturm 6', 'oil', 6), base('chip', 'Chipfabrik', 'chip'), base('lab', 'Forschung', 'lab'), base('sat', 'Satellit', 'sat'), base('meth', 'Drogenlabor', 'meth'), base('meth2', 'Drogenlabor Stufe 2', 'meth', 2), base('meth3', 'Drogenlabor Stufe 3', 'meth', 3), base('oil7', 'Ölturm 7 (Monument)', 'oil', 7), base('hq-aegis', 'Hauptgebäude Terra Magnum', 'hq', 1, 'aegis'), base('hq-krasny', 'Hauptgebäude Krasny Vektor', 'hq', 1, 'krasny'), base('hq-cartel', 'Hauptgebäude Kartell', 'hq', 1, 'cartel'), base('hq-freedom', 'Hauptgebäude Rebellen', 'hq', 1, 'freedom'), base('factory', 'Fahrzeugfabrik', 'factory'), base('airfield', 'Flugfeld', 'airfield'),
];
const SETS = {
  row: ['ak', 'tec', 'kol', 'mini', 'mas', 'dro', 'mor', 'mg', 'pak', 'barracks', 'oil3', 'chip', 'lab', 'sat'],
  units: ['tec', 'kol', 'mini', 'mas', 'dro', 'bmb'], forts: ['mor', 'mg', 'pak', 'camp', 'mgx'], soldiers: ['uzi', 'ak', 'snp', 'gl', 'flame', 'jav'],
  buildings: ['barracks', 'oil1', 'oil3', 'oil6', 'chip', 'lab', 'sat'], world: ['barracks', 'oil1', 'oil2', 'oil3', 'oil4', 'oil5', 'oil6', 'oil7', 'chip', 'lab', 'sat', 'meth', 'factory', 'airfield'], oil: ['oil1', 'oil2', 'oil3', 'oil4', 'oil5', 'oil6'],
  art: ['mor-accent', 'mor-team', 'mor-camo'],
  all: ITEMS.map((i) => i.id),
};
const STATES = { idle: 'Ruhe', march: 'Marsch', fire: 'Feuern', dmg: 'Schaden', dead: 'Zerstört' };

// ---- scene ----
const cv = document.getElementById('cv'), R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true });
R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.setScissorTest(true);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#d8c9a8');
scene.add(new THREE.HemisphereLight('#fff1d6', '#9a8560', 1.25));
const sun = new THREE.DirectionalLight('#fff3dc', 3.1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; scene.add(sun, sun.target);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(40000, 800), new THREE.MeshLambertMaterial({ color: '#c9b78e' })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.0005; ground.receiveShadow = true; scene.add(ground);
const cam = new THREE.PerspectiveCamera(28, 1, 0.01, 400);
const world = new THREE.Group(); scene.add(world);

let cells = [], state = q.get('state') || 'idle', hold = q.has('t'), tNow = num('t', 0), yaw = num('yaw', 0.6), pitch = num('pitch', 0.32), zoom = num('zoom', 1), same = q.get('true') === '1';
const SLOT = 400;
let EMPTY = null; // cells stand this far apart in the scene (they never see each other)

function measure(root, dyn) {
  let tris = 0, calls = 0, inst = 0; // inst: instanced meshes (wheels, track links); each counts as a moving part
  root.traverse((o) => { if (o.isMesh && o.visible) { calls++; const g = o.geometry; tris += ((g.index ? g.index.count : g.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1); if (o.isInstancedMesh) inst++; } });
  let parts = 0; const seen = new Set();
  const walk = (v, depth) => { if (!v || depth > 3) return; if (v.isObject3D) { if (!seen.has(v)) { seen.add(v); parts++; } return; } if (Array.isArray(v)) v.forEach((x) => walk(x, depth + 1)); else if (typeof v === 'object') Object.values(v).forEach((x) => walk(x, depth + 1)); };
  walk(dyn, 0);
  return { tris: Math.round(tris), calls, parts: parts + inst };
}

function make(item, slot) {
  const holder = new THREE.Group(); holder.position.x = slot * SLOT; world.add(holder);
  const c = { item, holder, focus: new THREE.Vector3(slot * SLOT, 0, 0), rad: 0.3 };
  if (item.kind === 'unit') {
    const en = q.get('team') === '1';
    if (state === 'dead' && HAS_WRECK[item.k]) { c.wreck = buildWreck(item.k, 0.37); holder.add(c.wreck); c.stats = measure(c.wreck, {}); }
    else { c.m = item.build ? item.build(en) : item.k === 'sol' ? buildUnit('sol', en, false, true, item.w) : buildUnit(item.k, en, false, true, item.w || ''); holder.add(c.m.group); c.m.group.traverse((o) => { if (o.isSkinnedMesh) o.frustumCulled = false; }); c.stats = measure(c.m.group, c.m.dyn); }
    holder.position.x = 0; holder.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(holder), s = box.getSize(new THREE.Vector3()); holder.position.x = slot * SLOT; // measured at the origin: a skinned soldier's bounds follow its bones and would count the slot twice
    c.focus.set(slot * SLOT, (box.max.y + Math.max(0, box.min.y)) / 2, 0); c.rad = Math.max(s.x, s.y, s.z) * 0.62;
  } else {
    const on = (key) => [item.key === key, false], b = buildBases(0, [item.key === 'oil' ? item.lv : 0, 0], on('chip'), on('lab'), on('sat'), [item.key === 'airfield' ? 5 : 0, 0], [item.key === 'meth' ? (item.lv || 1) : 0, 0], [item.fac, null], [item.key === 'factory' ? (item.lv || 1) : 0, 0], [true, true]);
    holder.add(b.root); c.base = b; c.turn = Math.PI; c.stats = measure(b.root, { p: b.pumps.map((p) => p.part || p.mesh || p.puffs) });
    if (item.key === 'hq') { const p = worksPos(0, 'hq'); c.focus.copy(f2w(p.x, p.y, 70)); c.rad = num('rad', 4.6); } // the head quarters: the same place in every base
    else if (item.key !== 'barracks' && item.key !== 'factory' && item.key !== 'airfield') { EMPTY ??= (() => { const e = buildBases(0); return measure(e.root, { p: e.pumps.map((p) => p.part || p.mesh || p.puffs) }); })(); for (const k of ['tris', 'calls', 'parts']) c.stats[k] -= EMPTY[k]; } // the site alone, without the barracks every base has
    if (item.key === 'hq') { /* done above */ }
    else if (item.key === 'barracks') { const m = moduleAt('barracks', 0); c.focus.copy(f2w(m.fx, m.fy + num('off', 0), 60)); c.rad = num('rad', 3.4); } // off, rad: a close look along the row (development)
    else if (item.key === 'factory' || item.key === 'airfield') { const p = worksPos(0, item.key); c.focus.copy(f2w(p.x, p.y, 60)); c.rad = item.key === 'airfield' ? 5.2 : 5.5; } // they stand in every base, so their numbers are those of the whole base
    else { const p = sitePos(0, item.key), deep = item.key === 'oil' && item.lv >= 5; c.focus.copy(f2w(p.x - (deep ? 100 : 0), p.y, 90)); c.rad = deep ? 3.1 : 2.2; }
    c.focus.x += slot * SLOT;
  }
  return c;
}

function rebuild() {
  for (const c of cells) { world.remove(c.holder); c.holder.traverse((o) => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose?.(); }); }
  const want = (q.get('k') || 'row').split(',').flatMap((k) => SETS[k] || [k]);
  cells = want.map((id) => { const [k0, lv] = id.split('~'), it = ITEMS.find((i) => i.id === k0) || (/^\w+$/.test(k0) && { id: k0, name: k0, kind: 'unit', k: 'sol', w: k0 }); return it && lv ? { ...it, id, name: `${it.name} ${lv}`, w: `${it.w}~${lv}` } : it; }).filter(Boolean).map(make);
  window.__stats = cells.map((c) => ({ id: c.item.id, name: c.item.name, ...c.stats }));
  const L = document.getElementById('labels'); L.textContent = '';
  for (const c of cells) { c.label = document.createElement('div'); c.label.textContent = `${c.item.name} · ${c.stats.tris} Dreiecke · ${c.stats.calls} Aufrufe · ${c.stats.parts} bewegl.`; L.append(c.label); }
}

// the unit as the game would hand it to poseUnit, per state (looks only; nothing here is simulated)
function pose(c, t) {
  const m = c.m, k = c.item.k, U = UNITS[k], sec = t / 1000;
  if (!m) return;
  const moving = state === 'march' && U.s > 0, firing = state === 'fire', cd = Math.max(0.35, U.cd || 1), since = sec % cd;
  const u = { t: k, ang: 0, team: 0, cd: firing ? cd - since : 0, hp: state === 'dmg' ? 0.15 : 1, mh: 1 };
  if (firing) { u.rc = Math.max(0, 1 - since / 0.28); u.tg = {}; u.ta = 0.5 * Math.sin(sec * 0.7); u.ga = u.ta; u.go = 0.17 * Math.sin(sec * 0.7); if (k === 'mg' || k === 'pak') u.ang = u.ta; }
  else { u.rc = 0; u.ta = 0; }
  m.mv = moving ? U.s : 0; m.dist = moving ? sec * U.s : 0; m.gv = 0; m.s1 = 0.2; m.s2 = 0.6; m.yr = moving ? 0.4 * Math.sin(sec * 0.8) : 0; m.acc = 0;
  m.group.position.set(0, 0, 0); m.group.rotation.set(0, 0, 0);
  poseUnit(m, u, t); // calls the model's own pose(u, t, m) as well
}

function layout() {
  const W = innerWidth, H = innerHeight, n = cells.length || 1, cols = num('cols', Math.min(n, Math.max(1, Math.round(Math.sqrt((n * W) / H * 0.9))))), rows = Math.ceil(n / cols);
  return { W, H, cols, rows, cw: W / cols, ch: H / rows };
}

let lastT = 0;
function frame(now) {
  if (!hold) tNow = now;
  const { W, H, cols, cw, ch } = layout();
  R.setSize(W, H, false);
  const big = Math.max(...cells.map((c) => c.rad));
  const dt = Math.min(0.1, Math.max(0, (tNow - lastT) / 1000)); lastT = tNow;
  cells.forEach((c, i) => {
    pose(c, tNow);
    if (c.base) animateBases(c.base.pumps, tNow / 1000, [true, true], dt); // the buildings at work, the dish swinging
    const x = (i % cols) * cw, y = Math.floor(i / cols) * ch, rad = (same ? big : c.rad) / zoom;
    R.setViewport(x, H - y - ch, cw, ch); R.setScissor(x, H - y - ch, cw, ch);
    cam.aspect = cw / ch; cam.updateProjectionMatrix();
    const dist = (rad / Math.tan((cam.fov * Math.PI) / 360)) * (cam.aspect < 1 ? 1 / cam.aspect : 1) * 1.05;
    cam.position.set(c.focus.x + Math.sin(yaw + (c.turn || 0)) * Math.cos(pitch) * dist, c.focus.y + Math.sin(pitch) * dist, c.focus.z + Math.cos(yaw + (c.turn || 0)) * Math.cos(pitch) * dist); cam.lookAt(c.focus);
    sun.target.position.copy(c.focus); sun.position.set(c.focus.x - 1.3 * rad * 3, c.focus.y + 1.1 * rad * 3, c.focus.z + 0.6 * rad * 3);
    const sc = sun.shadow.camera; sc.left = sc.bottom = -rad * 2.2; sc.right = sc.top = rad * 2.2; sc.near = 0.01; sc.far = rad * 12; sc.updateProjectionMatrix();
    R.render(scene, cam);
    c.label.style.left = x + 6 + 'px'; c.label.style.top = y + ch - 24 + 'px';
  });
  if (!hold) document.getElementById('time').value = String(Math.round(tNow % 12000));
  window.__ready = true;
  requestAnimationFrame(frame);
}

// ---- controls ----
const $ = (id) => document.getElementById(id);
for (const k of Object.keys(SETS)) $('set').add(new Option(k, k));
for (const i of ITEMS) $('set').add(new Option(i.name, i.id));
for (const [k, v] of Object.entries(STATES)) $('state').add(new Option(v, k));
$('set').value = q.get('k') && [...$('set').options].some((o) => o.value === q.get('k')) ? q.get('k') : 'row'; $('state').value = state; $('true').checked = same;
$('set').onchange = () => { q.set('k', $('set').value); rebuild(); };
$('state').onchange = () => { state = $('state').value; rebuild(); };
$('time').oninput = () => { hold = true; tNow = Number($('time').value); $('hold').textContent = 'Weiter'; };
$('hold').onclick = () => { hold = !hold; $('hold').textContent = hold ? 'Weiter' : 'Einfrieren'; };
$('view').onchange = () => { [yaw, pitch] = $('view').value.split(',').map(Number); };
$('true').onchange = () => { same = $('true').checked; };
cv.addEventListener('pointermove', (e) => { if (e.buttons) { yaw -= e.movementX * 0.01; pitch = Math.max(0, Math.min(1.45, pitch + e.movementY * 0.008)); } });
cv.addEventListener('wheel', (e) => { zoom *= e.deltaY > 0 ? 0.9 : 1.1; });
if (q.get('bare') === '1') document.body.classList.add('bare');
if (hold) $('hold').textContent = 'Weiter';
for (const spec of q.getAll('draft')) { // models not wired into the game yet, loaded by name
  const [file, fn, k, style] = spec.split(':'), mod = await import('./' + file);
  ITEMS.push(draft(fn, fn, k, mod[fn], style));
}
for (const spec of q.getAll('site')) { // a building not wired into the game yet: site=chip:base-chip.js:buildChip
  const [key, file, fn] = spec.split(':'), mod = await import('./' + file);
  (globalThis.__siteDraft ??= {})[key] = mod[fn];
}
rebuild();
requestAnimationFrame(frame);
