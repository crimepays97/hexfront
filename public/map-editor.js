// map-editor.js - the page of the map editor (main menu; docs/features/map-editor.md): palette on the left, the map in the picture, a test fight below. The rules are in map-data.js, the table of the
// assets in map-assets.js, the picture in map-view3d.js. A fight is the one of the duel simulator (duel-sim.js duelStep, unit-stage.js) on this map.
import { SHOW } from './unit-stage.js';
import { metres } from './metres.js';
import { RT } from './rt.js';
import { heightStroke, ramp as rampTo, levelUnder, heightField, heightAt, SLOPE } from './map-height.js';
import { duelCards, duelNodes, duelTacs, toggleResearch, tally } from './duel-sim.js';
import { cardName } from './rt-cards.js';
import { FACTIONS, logoSvg } from './factions.js';
import { createCardModel } from './card-model.js';
import { BODY, UNITS } from './sim.js';
import { current } from './colors.js';
import { classicMap } from './maps/classic.js';
import { ALT_STD } from './maps/alt-standard.js';
import { CLASSIC_V2 } from './maps/classic-v2.js';
import { CLASSIC_V3 } from './maps/classic-v3.js';
import { bigCityMap } from './maps/big-city.js';
import { ASSETS, GROUPS, LAYERS, LAYER_AT, FACS, footOf } from './map-assets.js';
import { CELL, LIM, newMap, cleanMap, sizeOf, cellOf, mapCity, mapFight, menOf, takeOver, mapStrike, reachOf, canStand, snapped, flushed, fits, brush, paintable, paint as paintCell, roadAt, roadGap, roadWidth, roadAnchors, anchorAt, itemBox } from './map-data.js';
import { newKnots, shapeRoad } from './road-knots.js';
import { roadPath } from './road-line.js';
import { createMapScene } from './map-view3d.js';
import { GROUNDS, groundStroke } from './map-ground.js';
import { groundThumb } from './ground-tex.js';
import { AREA, cleanZone, areaRim, boxKnots, ringKnots } from './take-area.js';
import { shapes, pickable, areaAt, turnPoint } from './map-town.js';
import { PICKS, NO_BOON, boonKey, boonRow } from './boons.js';
import { POST } from './outpost.js';
import { HOUSE } from './houses.js';
import { PLACE, basesOf, cleanBases } from './base-place.js';
import { STAMP, stampRect, cutStamp, cleanStamp, turnStamp, pasteStamp, stampAt, stampBoxes, stampDraw } from './map-stamp.js';
import { eastObject, eastReady, whenEast } from './east-assets.js';
import { materials, shapeOf, siteMesh, roadMesh, bridgeCell, paveCell, wholeItem, looksOf, lookOf } from './map-models.js';
import { makeWorldKit } from './world-kit.js';
import { Q } from './sim.js';
import { WS } from './models3d.js';
import * as THREE from 'three';
import { applyOutside, UI_STYLE } from './classic-daynight.js';
import { SKYU } from './day-cycle.js';
import { dressEditor } from './map-editor-look.js';

const T = {
  de: { title: 'Map-Editor', map: 'Karte', close: 'Schließen', publish: 'Veröffentlichen', sending: 'Wird veröffentlicht …', published: 'Veröffentlicht: Die Karte steht jetzt unter „Community-Karten“.', pubLarge: 'Die Karte ist zu groß zum Veröffentlichen.', pubBad: 'Der Server nimmt diese Karte nicht an.', pubFail: 'Veröffentlichen ist fehlgeschlagen. Versuche es später noch einmal.', name: 'Name der Karte', w: 'Breite', h: 'Höhe', undo: 'Rückgängig (Strg+Z)', redo: 'Wiederholen (Strg+Y)', save: 'Speichern', load: 'Laden', fresh: 'Neu', grid: 'Raster (G)', area: 'Bereich', areaHint: 'Bereich: Fläche auf dem Boden ziehen, danach malt und löscht jeder Pinsel nur darin. Nochmal B oder Esc hebt ihn auf.', ruler: 'Lineal', rulerHint: 'Lineal: Punkt A anklicken, dann Punkt B', units: 'Einheiten', pick: 'Auswählen', erase: 'Radieren', size: 'Pinsel', edge: 'Kante', hard: 'Hart', soft: 'Weich', power: 'Deckkraft', wipeTex: 'Textur radieren', texTip: 'Textur wählen und auf die Karte malen. Tasten + und −: Pinselgröße · Rechtsklick: Textur wegnehmen. Texturen ändern nur das Aussehen.', floors: 'Stockwerke', team: 'Team', turn: 'Drehen (R)', other: 'Variante (V)', del: 'Löschen (Entf)',
    homeW: 'Basis: Breite', homeAt: 'Basis: Lage', homeStd: 'Volle Breite',
    boon: 'Bonus', boonStd: 'Standard', boonNo: 'Keiner', boons: { gHeal: 'Heilung', gCheap: 'Einheiten billiger', gVeh: 'Fahrzeuge billiger', gOil: 'Öl', gXp: 'XP', gCash: 'Geld' }, zone: 'Einnahmebereich', zStd: 'Standard', zRing: 'Kreis', zForm: 'Form', zRad: 'Radius', zTip: 'Knoten ziehen · Punkt auf einer Kante ziehen: neuer Knoten · Rechtsklick: Knoten entfernen',
    own: 'Eigene', ownPick: 'Bereich ziehen', ownName: 'Name der Gruppe', ownSave: 'Als Asset speichern', ownNone: 'Noch keine eigenen Assets.', ownNeed: 'Ziehe zuerst einen Bereich um die Gruppe.', ownUnnamed: 'Gib der Gruppe erst einen Namen.', ownEmpty: 'In diesem Bereich liegt nichts.', ownMany: `Höchstens ${STAMP.many} eigene Assets.`, ownSaved: 'Asset gespeichert', ownDel: 'Asset löschen', ownFull: 'Der Speicher des Browsers ist voll.',
    hLabel: 'Höhe', hUp: 'Heben', hDown: 'Senken', hSmooth: 'Glätten', hLevel: 'Ebnen', hRamp: 'Rampe', hShow: 'Steilheit zeigen',
    turnAt: 'Drehung', shape: 'Verlauf', cells: 'Raster', curve: 'Kurve', finish: 'Fertig', noRoom: 'Kein Platz.', allRes: 'Alle Forschungen', all: 'Alle', test: 'Testen', pause: 'Pause', go: 'Weiter', back: 'Zurück zum Bauen', speed: 'Tempo', tac: 'Taktik', tacHint: 'Karte wählen, dann auf das Ziel klicken.', saved: 'Gespeichert', unnamed: 'Gib der Karte erst einen Namen.', classic: 'Endless Spawn 20s', classicAlt: 'Classic', copy: 'Vorlage', none: 'Noch keine Karten gespeichert.', export: 'Als Datei', import: 'Aus Datei', broken: 'Diese Datei ist keine Karte.', sure: 'Wirklich?', full: `Höchstens ${LIM.units} Einheiten und ${LIM.items} Objekte je Karte.`,
    need: 'Stelle zuerst für beide Teams Einheiten auf.', win: (n) => `Team ${n} gewinnt`, draw: 'Kein Sieger', after: (s) => `nach ${s} s`, unit: 'Einheit', alive: 'Überlebt', dmg: 'Schaden', kills: 'Abschüsse', quota: 'Der Speicher des Browsers ist voll. Sichere die Karte als Datei.', hint: 'Rechtsklick: löschen · Rechts ziehen: verschieben · Umschalt + rechts ziehen: drehen · Mausrad: Zoom · Umschalt: ohne Raster, beim Ziehen gerade Linie · Strg: bündig anheften', paused: 'angehalten' },
  en: { title: 'Map editor', map: 'Map', close: 'Close', publish: 'Publish', sending: 'Publishing …', published: 'Published: the map is now listed under “Community maps”.', pubLarge: 'The map is too large to publish.', pubBad: 'The server does not accept this map.', pubFail: 'Publishing failed. Try again later.', name: 'Name of the map', w: 'Width', h: 'Height', undo: 'Undo (Ctrl+Z)', redo: 'Redo (Ctrl+Y)', save: 'Save', load: 'Load', fresh: 'New', grid: 'Grid (G)', area: 'Area', areaHint: 'Area: drag a rectangle on the ground, then every brush paints and erases only inside it. B again or Esc removes it.', ruler: 'Ruler', rulerHint: 'Ruler: click point A, then point B', units: 'Units', pick: 'Select', erase: 'Erase', size: 'Brush', edge: 'Edge', hard: 'Hard', soft: 'Soft', power: 'Strength', wipeTex: 'Erase texture', texTip: 'Pick a texture and paint it on the map. Keys + and −: brush size · Right click: take the texture away. Textures only change the look.', floors: 'Storeys', team: 'Team', turn: 'Turn (R)', other: 'Variant (V)', del: 'Delete (Del)',
    homeW: 'Base: width', homeAt: 'Base: position', homeStd: 'Full width',
    boon: 'Bonus', boonStd: 'Default', boonNo: 'None', boons: { gHeal: 'Healing', gCheap: 'Units cheaper', gVeh: 'Vehicles cheaper', gOil: 'Oil', gXp: 'XP', gCash: 'Money' }, zone: 'Capture area', zStd: 'Default', zRing: 'Circle', zForm: 'Shape', zRad: 'Radius', zTip: 'Drag a knot · drag a point on an edge: new knot · right click: remove a knot',
    own: 'Own', ownPick: 'Drag an area', ownName: 'Name of the group', ownSave: 'Save as asset', ownNone: 'No assets of your own yet.', ownNeed: 'Drag an area round the group first.', ownUnnamed: 'Give the group a name first.', ownEmpty: 'Nothing lies in this area.', ownMany: `At most ${STAMP.many} assets of your own.`, ownSaved: 'Asset saved', ownDel: 'Delete asset', ownFull: 'The storage of the browser is full.',
    hLabel: 'Height', hUp: 'Raise', hDown: 'Lower', hSmooth: 'Smooth', hLevel: 'Level', hRamp: 'Ramp', hShow: 'Show slopes',
    turnAt: 'Rotation', shape: 'Course', cells: 'Grid', curve: 'Curve', finish: 'Done', noRoom: 'No room.', allRes: 'All research', all: 'All', test: 'Test', pause: 'Pause', go: 'Resume', back: 'Back to building', speed: 'Speed', tac: 'Tactics', tacHint: 'Pick a card, then click the target.', saved: 'Saved', unnamed: 'Give the map a name first.', classic: 'Endless Spawn 20s', classicAlt: 'Classic', copy: 'Template', none: 'No maps saved yet.', export: 'To file', import: 'From file', broken: 'This file is not a map.', sure: 'Sure?', full: `At most ${LIM.units} units and ${LIM.items} objects per map.`,
    need: 'Place units for both teams first.', win: (n) => `Team ${n} wins`, draw: 'No winner', after: (s) => `after ${s} s`, unit: 'Unit', alive: 'Survived', dmg: 'Damage', kills: 'Kills', quota: 'The storage of the browser is full. Keep the map as a file.', hint: 'Right click: delete · Right drag: move · Shift + right drag: turn · Wheel: zoom · Shift: off the grid, while dragging a straight line · Ctrl: attach flush', paused: 'paused' },
};
const DRAFT = 'wf_map', STORE = 'wf_maps', STAMPS = 'wf_stamps', pics = new Map();
let models = null;
const read = (key, d) => { try { return JSON.parse(localStorage.getItem(key)) ?? d; } catch { return d; } };

/** Opens the editor over the main menu; done() after closing. test: on the test system a map can be published. */
export function openMapEditor(lang, done, test = false) {
  const l = lang === 'de' ? 'de' : 'en', t = T[l], loc = l === 'de' ? 'de-DE' : 'en-US', num = (v) => Math.round(v).toLocaleString(loc), plain = (k) => cardName(k, l).replace(/\u00ad/g, ''), nameOf = (a) => a[l];
  let map = cleanMap(read(DRAFT, null)), fight = null, on = false, speed = 1, seed = 1, group = 'ground', tool = { t: 'pick' }, sel = null, opt = { rad: 200, hard: 0.5, power: 1, size: 1, fl: 1, fac: 'aegis', team: 0, shape: 'cells' }, draft = [], turnWas = null, turn = 0, variant = 1, note = '', noteT = 0, strike = null;
  const past = [], future = [], scene = createMapScene(() => map), view = SHOW.view, keys = new Set();
  const el = document.createElement('div'); el.id = 'mapedit'; el.lang = l; el.tabIndex = -1; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', t.title);
  el.style.setProperty('--c0', current.own); el.style.setProperty('--c1', current.enemy);
  const btn = (act, label, title = '', cls = '') => `<button type="button" data-act="${act}" class="${cls}"${title ? ` title="${title}"` : ''}>${label}</button>`, attr = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  el.innerHTML = `<svg class="me-rule" aria-hidden="true" hidden><line class="me-r0"/><line class="me-r1"/><circle r="6"/><circle r="6"/><text class="me-ra">A</text><text class="me-rb">B</text><text class="me-rd"></text></svg><svg class="me-rule me-area" aria-hidden="true" hidden><polygon/></svg><svg class="me-rule me-knots" aria-hidden="true"></svg><svg class="me-rule me-zone" aria-hidden="true"></svg><svg class="me-rule me-home" aria-hidden="true"></svg><svg class="me-rule me-ring" aria-hidden="true" hidden><polygon class="me-r0"/><polygon class="me-r1"/><polygon class="me-r2"/></svg><header class="me-top"><h2>${t.title}</h2><input class="me-name" type="text" maxlength="40" placeholder="${t.name}" aria-label="${t.name}"><label>${t.w}<input class="me-w" type="number" step="100" min="${LIM.w[0]}" max="${LIM.w[1]}"></label><label>${t.h}<input class="me-h" type="number" step="100" min="${LIM.h[0]}" max="${LIM.h[1]}"></label>
<span class="me-g">${btn('undo', '↶', t.undo)}${btn('redo', '↷', t.redo)}${btn('grid', '▦', t.grid)}${btn('ruler', '📏 ' + t.ruler, t.ruler + ' (L)')}${btn('area', '⬚ ' + t.area, t.area + ' (B)')}</span><span class="me-g">${btn('fresh', t.fresh)}${btn('load', t.load)}${btn('save', t.save, '', 'me-hot')}${test ? btn('publish', t.publish) : ''}</span>${btn('close', '✕ ' + t.close, '', 'me-x')}</header>
<section class="me-p"><nav class="me-tabs"></nav><div class="me-o"></div><div class="me-s"></div></section>
<div class="me-res" aria-live="polite" hidden></div><div class="me-box" hidden></div><div class="me-note" role="status" hidden></div>
<footer class="me-bar">${btn('run', '', '', 'me-go')}${btn('back', '↺ ' + t.back)}<span class="me-g" role="group" aria-label="${t.speed}">${[1, 2, 4].map((s) => `<button type="button" data-speed="${s}">${s}×</button>`).join('')}</span><span class="me-hint">${t.hint}</span></footer><input type="file" class="me-file" accept=".json,application/json" hidden>`;
  const $ = (s) => el.querySelector(s), say = (s) => { note = s; $('.me-note').textContent = s; $('.me-note').hidden = !s; clearTimeout(noteT); if (s) noteT = setTimeout(() => say(''), 3200); };

  // ---- the map: every change goes through here, so that it can be undone and is kept as a draft ----
  let draftT = 0;
  const keep = () => { clearTimeout(draftT); draftT = setTimeout(() => { try { localStorage.setItem(DRAFT, JSON.stringify(map)); } catch { /* full or private */ } }, 400); };
  const snap = () => { past.push(JSON.stringify(map)); if (past.length > 80) past.shift(); future.length = 0; };
  let holds = null; // the points a road can hold on to, until the map changes
  const after = (what) => { holds = null; if (what !== 'units') scene.sync(what); if (what !== 'ground' && what !== 'height') stand(); if (what !== 'height') keep(); bar(); }; // height: a stroke of a height tool under way, the rest follows when it ends
  /** Another map, or (diff: the parts that differ, takeOver) another state of this one: then only what differs is built. The whole land takes two seconds on a large map (V817). */
  const whole = (m, diff = null) => {
    map = m; holds = null; sel = null; laid = -1; draft = []; scene.way(null);
    if (!diff || diff.some((k) => ['w', 'h', 'layers', 'roads', 'height'].includes(k))) scene.sync('all'); else for (const k of ['items', 'ground']) if (diff.includes(k)) scene.sync(k);
    limits(); heads(); options(); if (!diff || diff.some((k) => k !== 'ground' && k !== 'name')) stand(); mark(); keep(); bar();
  };
  const go = (from, to) => { if (!from.length) return; to.push(JSON.stringify(map)); const m = JSON.parse(from.pop()); whole(m, takeOver(map, m)); };
  /** Shows the units of the map as they stand (or, for a test, starts the fight with them). */
  function stand() { fight = mapFight(map, seed); SHOW.scene = scene; SHOW.startDuel(fight); SHOW.duel.speed = speed; for (const u of fight.b.units) u.ang = u.a = u.team ? Math.PI : 0; }

  // ---- panel ----
  // the groups a player keeps as assets of their own (map-stamp.js): in this browser, under their names
  let stampsNow = null, stampName = '', stampCache = null;
  const stamps = () => { if (!stampsNow) { stampsNow = {}; const s = read(STAMPS, {}); if (s && typeof s === 'object' && !Array.isArray(s)) for (const [n, v] of Object.entries(s)) { const c = cleanStamp(v); if (c) stampsNow[n] = c; } } return stampsNow; };
  const keepStamps = () => { try { localStorage.setItem(STAMPS, JSON.stringify(stampsNow)); return true; } catch { say(t.ownFull); return false; } };
  /** The group in the hand, turned as often as R was pressed. */
  const stampNow = () => { if (stampCache?.name !== tool.name || stampCache.q !== tool.q) { let s = stamps()[tool.name]; for (let i = 0; s && i < (tool.q ?? 0); i++) s = turnStamp(s); stampCache = { name: tool.name, q: tool.q, s }; } return stampCache.s; };
  const picture = (key) => {
    if (key.startsWith('tex:')) return groundThumb(+key.slice(4));
    if (key.startsWith('stamp:')) { const s = stamps()[key.slice(6)], cv = document.createElement('canvas'); cv.width = cv.height = 184; if (s) stampDraw(cv.getContext('2d'), s, 184); return cv.toDataURL(); }
    models ??= createCardModel(); const [kind, id, fac, team] = key.split(':'), wrap = (o, turnBy = 0.75, fit = 0.7) => models.portrait({ o, fit, turn: turnBy });
    if (kind === 'unit') return models.portrait(id);
    const g = new THREE.Group();
    if (kind === 'road') { g.add(roadMesh(id, 300, 0.3)); return wrap(g, 1); }
    if (kind === 'plaza') { const k = makeWorldKit(Q * WS); for (const i of [0, 1]) for (const j of [0, 1]) paveCell(k, id, ((i - 1) * 100) / Q, ((j - 1) * 100) / Q, [!i, !!i, !j, !!j], i * 7 + j); g.add(new THREE.Mesh(k.done(), materials().one)); return wrap(g, 0.8, 0.8); }
    if (kind === 'bridge') { const k = makeWorldKit(Q * WS); for (const i of [0, 1]) bridgeCell(k, id, (i * 100) / Q, 0, 0, [!i, !!i, true, true], 34 / Q); g.add(new THREE.Mesh(k.done(), materials().one)); return wrap(g, 1); }
    if (kind === 'water') { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.08, 40), new THREE.MeshLambertMaterial({ color: '#2c6670' })), b = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.3, 0.07, 40), new THREE.MeshLambertMaterial({ color: '#c9b087' })); g.add(b, m); return wrap(g); }
    const a = ASSETS[id];
    if (a.col === 'house' || a.with) g.add(wholeItem({ a: id, x: 0, y: 0, r: 0, s: 7, fl: a.model ? a.fl : 2 })); else if (a.col === 'block') g.add(siteMesh(id, fac, +team).root); else if (a.east) g.add(eastObject(id, 0)); else g.add(new THREE.Mesh(shapeOf(id, 0), materials().one));
    return wrap(g, a.col === 'block' ? 0.7 : 0.9);
  };
  let painting = false;
  const paint = () => { const c = el.isConnected && el.querySelector('.me-k i:not(.ok):not(.wait)'); if (!c) { painting = false; return; } const k = c.dataset.p;
    if (ASSETS[k.split(':')[1]]?.east && !eastReady()) { c.classList.add('wait'); whenEast(() => { for (const w of el.querySelectorAll('.me-k i.wait')) w.classList.remove('wait'); if (!painting) { painting = true; requestAnimationFrame(paint); } }); requestAnimationFrame(paint); return; } // a piece of the town of Vostokgorod: its picture once that town is loaded
    c.classList.add('ok'); try { if (!pics.has(k)) pics.set(k, picture(k)); c.style.backgroundImage = `url(${pics.get(k)})`; } catch (e) { console.warn('map editor picture', k, e); } requestAnimationFrame(paint); };
  const card = (data, pic, label, sub = '') => `<button type="button" class="me-k" ${data} title="${attr(label)}"><i data-p="${pic}"></i><span>${label}</span>${sub}</button>`;
  function tabs() { $('.me-tabs').innerHTML = [...GROUPS, { id: 'unit', de: t.units, en: t.units }, { id: 'own', de: t.own, en: t.own }].map((g) => `<button type="button" data-tab="${g.id}">${nameOf(g)}</button>`).join(''); }
  function list() {
    let h = '';
    if (on) h = `<p class="me-t">${t.tacHint}</p><div class="me-l">${duelTacs(map.sides[opt.team].fac).map((k) => card(`data-tac="${k}"`, `unit:${k}`, plain(k))).join('')}</div>`;
    else if (group === 'unit') h = `<div class="me-l">${[...duelCards(map.sides[opt.team].fac), 'wire'].map((k) => card(`data-unit="${k}"`, `unit:${k}`, plain(k))).join('')}</div>`;
    else if (group === 'own') { const names = Object.keys(stamps()).sort((a, c) => a.localeCompare(c, loc)); h = `<div class="me-r"><input class="me-sn" type="text" maxlength="${STAMP.name}" placeholder="${t.ownName}" aria-label="${t.ownName}" value="${attr(stampName)}"></div><div class="me-r me-ow">${btn('ownpick', '⬚ ' + t.ownPick)}${btn('ownsave', t.ownSave, '', 'me-hot')}</div>` + (names.length ? `<div class="me-l">${names.map((n) => card(`data-stamp="${attr(n)}"`, `stamp:${attr(n)}`, attr(n))).join('')}</div>` : `<p class="me-t">${t.ownNone}</p>`); }
    else if (group === 'paint') h = `<p class="me-t">${t.texTip}</p><div class="me-l me-tex">${GROUNDS.map((g) => card(`data-tex="${g.id}"`, `tex:${g.id}`, nameOf(g))).join('')}</div>`;
    else {
      h = Object.entries(LAYERS).filter(([layer]) => LAYER_AT[layer] === group).map(([layer, kinds]) => `<div class="me-l">${Object.entries(kinds).map(([k, n]) => card(`data-layer="${layer}" data-kind="${k}"`, `${layer}:${k}`, n[l === 'de' ? 0 : 1])).join('')}</div>`).join('');
      const list = Object.values(ASSETS).filter((a) => a.g === group && !a.old && (a.id !== 'meth' || opt.fac === 'cartel') && (!a.step || RT.relief)); if (list.length) h += `<div class="me-l">${list.map((a) => card(`data-asset="${a.id}"`, `item:${a.id}:${a.fac ? opt.fac : ''}:${a.fac ? opt.team : ''}`, nameOf(a))).join('')}</div>`;
    }
    $('.me-s').innerHTML = h; if (!painting) { painting = true; requestAnimationFrame(paint); } press();
  }
  const slideText = (name) => (name === 'rad' ? num(opt.rad * 2) : num(opt[name] * 100) + ' %');
  /** Which way the chosen item (or the next one) is turned, in degrees. */
  const turnNow = () => (sel?.t === 'item' ? map.items[sel.n].r : turn);
  /** The choices above the list: what fits the group that is open. */
  function options() {
    const row = (label, name, vals, cur) => `<div class="me-r"><span>${label}</span>${vals.map(([v, s, tip]) => `<button type="button" data-opt="${name}" data-v="${v}" aria-pressed="${String(v) === String(cur)}"${tip ? ` title="${tip}"` : ''}>${s}</button>`).join('')}</div>`, teams = row(t.team, 'team', [[0, '1'], [1, '2']], opt.team), facs = (list, name, cur) => `<div class="me-r me-f">${list.map((f) => `<button type="button" data-opt="${name}" data-v="${f ?? ''}" aria-pressed="${f === cur}" title="${f ? FACTIONS[f][l].name : t.all}">${f ? logoSvg(f) : t.all}</button>`).join('')}</div>`;
    const side = map.sides[opt.team], act = sel || tool.t === 'item'; let h = '';
    if (on) h = teams;
    else {
      h = `<div class="me-r">${btn('pick', t.pick)}${group === 'paint' ? btn('wipetex', t.wipeTex) : btn('erase', t.erase)}</div>`;
      const slide = (name, label, min, max, step, v, more = '') => `<div class="me-r me-sl"><span>${label}</span><input type="range" data-slide="${name}" aria-label="${label}" min="${min}" max="${max}" step="${step}" value="${v}"><output>${slideText(name)}</output>${more}</div>`;
      if (group === 'ground' && RT.relief) h += `<div class="me-r"><span>${t.hLabel}</span>${['Up', 'Down', 'Smooth', 'Level', 'Ramp'].map((m) => `<button type="button" data-hgt="${m.toLowerCase()}">${t['h' + m]}</button>`).join('')}</div>`; // hills and valleys (map-height.js)
      if (tool.t === 'hgt') h += slide('rad', t.size, 25, 1000, 25, opt.rad) + (tool.m === 'ramp' ? '' : slide('hard', t.edge, 0, 100, 5, Math.round(opt.hard * 100)) + slide('power', t.power, 5, 100, 5, Math.round(opt.power * 100))) + `<div class="me-r"><button type="button" data-act="slopes">${t.hShow}</button><output class="me-z"></output></div>`;
      if (group === 'paint') { h += slide('rad', t.size, 25, 1000, 25, opt.rad) + slide('hard', t.edge, 0, 100, 5, Math.round(opt.hard * 100)) + `<div class="me-r"><span></span><button type="button" data-opt="hard" data-v="1">${t.hard}</button><button type="button" data-opt="hard" data-v="0">${t.soft}</button></div>` + slide('power', t.power, 5, 100, 5, Math.round(opt.power * 100)); }
      if (tool.t === 'curve' || (tool.t === 'layer' && tool.layer === 'road')) h += row(t.shape, 'shape', [['cells', t.cells], ['curve', t.curve]], opt.shape);
      if (tool.t !== 'hgt' && (Object.values(LAYER_AT).includes(group) || tool.t === 'erase' || sel?.t === 'road')) h += sel?.t === 'road' || tool.t === 'curve' ? row(t.size, 'size', [1, 2, 3, 5].map((n) => [n, n * 100]), sel?.t === 'road' ? map.roads[sel.n].n : lanes()) : row(t.size, 'size', [1, 2, 3, 5, 10].map((n) => [n, n * 100]), opt.size); // a curved road has at most five lanes, a brush goes to 1000
      if (draft.length) h += `<div class="me-r">${btn('dropway', '✕', 'Esc')}</div>`;
      const tall = ASSETS[sel?.t === 'item' ? map.items[sel.n].a : tool.a]; if (tall?.floors) h += row(t.floors, 'fl', Array.from({ length: tall.floors - (tall.minFl ?? 1) + 1 }, (_, i) => (tall.minFl ?? 1) + i).map((n) => [n, n]), sel?.t === 'item' ? map.items[sel.n].fl : opt.fl);
      const bi = zoneItem(); if (bi && pickable(ASSETS[bi.a])) { const std = usualBoon(bi), tip = (k) => boonRow(k, l).join(' '); h += row(t.boon, 'boon', [...(std ? [['std', t.boonStd, tip(std)]] : []), [NO_BOON, t.boonNo], ...PICKS.map((k) => [k, t.boons[k], tip(k)])], bi.boon ?? (std ? 'std' : NO_BOON)); } // what it gives its holder (boons.js)
      const zi = zoneItem(); if (zi) { const kind = zoneKind(zi); h += row(t.zone, 'zone', [['std', t.zStd], ['ring', t.zRing], ['form', t.zForm, t.zTip]], kind); if (kind === 'ring') h += `<div class="me-r me-sl"><span>${t.zRad}</span><input type="range" data-slide="zr" aria-label="${t.zRad}" min="${AREA.r[0]}" max="${AREA.r[1]}" step="10" value="${zi.zone.r}"><output>${metres(zi.zone.r, l)}</output></div>`; } // where the chosen building is taken (take-area.js)
      if (tool.t === 'stamp') h += `<div class="me-r">${btn('turn', t.turn)}${btn('dropstamp', t.ownDel)}</div>`;
      if (group === 'base') {
        const q = basesOf(map)[opt.team], line = (name, label, lo, hi, step, v) => `<div class="me-r me-sl"><span>${label}</span><input type="range" data-slide="${name}" aria-label="${label}" min="${lo}" max="${hi}" step="${step}" value="${v}"><output>${metres(v, l)}</output></div>`;
        h += facs(FACS, 'fac', opt.fac) + teams + line('hw', t.homeW, Math.min(PLACE.min, map.h), map.h, 100, q.w) + line('hy', t.homeAt, 0, map.h, 50, q.y) + (map.bases ? `<div class="me-r">${btn('homestd', t.homeStd)}</div>` : '');
      }
      if (group === 'unit') h += teams + facs([...FACS, null], 'side', side.fac) + `<div class="me-r"><button type="button" data-act="res" aria-pressed="${Object.keys(side.res).length > 0}">${t.allRes}</button></div>`;
      if (act && sel?.t !== 'unit' && sel?.t !== 'road') h += `<div class="me-r me-sl"><span>${t.turnAt}</span><input type="range" data-slide="turn" aria-label="${t.turnAt}" min="0" max="359" step="1" value="${turnNow()}"><output>${turnNow()}°</output></div>`;
      if (act || sel) h += `<div class="me-r">${act && sel?.t !== 'unit' && sel?.t !== 'road' ? btn('turn', t.turn) + btn('other', t.other) : ''}${sel ? btn('del', t.del) : ''}</div>`;
    }
    $('.me-o').innerHTML = h; $('.me-o').style.setProperty('--c', `var(--c${opt.team})`); press();
  }
  function press() {
    const set = (q, f) => { for (const b of el.querySelectorAll(q)) b.setAttribute('aria-pressed', String(!!f(b.dataset))); };
    set('[data-tab]', (d) => d.tab === group); set('[data-asset]', (d) => tool.t === 'item' && d.asset === tool.a); set('[data-unit]', (d) => tool.t === 'unit' && d.unit === tool.k); set('[data-layer]', (d) => (tool.t === 'layer' && d.layer === tool.layer && d.kind === tool.kind) || (tool.t === 'curve' && d.layer === 'road' && d.kind === tool.kind)); set('[data-tac]', (d) => d.tac === strike); set('[data-tex]', (d) => tool.t === 'tex' && +d.tex === tool.m); set('[data-stamp]', (d) => tool.t === 'stamp' && d.stamp === tool.name); set('[data-act=ownpick]', () => tool.t === 'area'); set('[data-act=wipetex]', () => tool.t === 'tex' && !tool.m); set('[data-hgt]', (d) => tool.t === 'hgt' && d.hgt === tool.m); set('[data-act=slopes]', () => slopesOn); set('[data-opt=hard]', (d) => +d.v === opt.hard);
    set('[data-act=ruler]', () => tool.t === 'ruler'); set('[data-act=area]', () => tool.t === 'area' || !!area); set('[data-act=pick]', () => tool.t === 'pick'); set('[data-act=erase]', () => tool.t === 'erase');
  }
  function heads() { $('.me-name').value = map.name; $('.me-w').value = map.w; $('.me-h').value = map.h; }
  let gridOn = true;
  function bar() {
    const d = SHOW.duel, run = !!d?.running && !fight.over; $('.me-go').textContent = run ? '⏸ ' + t.pause : on && !fight.over ? '▶ ' + t.go : '▶ ' + t.test; $('[data-act=back]').hidden = !on; $('[data-act=undo]').disabled = on || !past.length; $('[data-act=redo]').disabled = on || !future.length;
    $('[data-act=grid]').setAttribute('aria-pressed', String(gridOn)); for (const b of el.querySelectorAll('[data-speed]')) b.setAttribute('aria-pressed', String(+b.dataset.speed === speed));
    for (const q of ['.me-name', '.me-w', '.me-h', '[data-act=fresh]', '[data-act=load]']) $(q).disabled = on; el.classList.toggle('me-on', on); $('.me-tabs').hidden = on;
  }
  // ---- curved roads (Bene 31.12.2026): a click for A, a click for B, then knots to drag; ends hold on to the roads that are there ----
  // draft: [] or [A], A = { x, y, t: the direction the road it holds on to points in, or null }
  let held = null; // the point the pointer is holding on to, for the picture
  /** A point on the lines and middles of the grid, when it is switched on (Shift: off it for once). */
  const onGrid = ([x, y], free) => (gridOn && !free ? [Math.round(x / 50) * 50, Math.round(y / 50) * 50] : [Math.round(x), Math.round(y)]);
  /** Where an end of a road lands for the pointer at p: on the end or the middle line of a road nearby, else on the grid. skip: the road being shaped; from: its other end (Shift: in steps of 15 degrees from there). */
  function aimAt(p, { skip = -1, from = null, shift = false } = {}) {
    if (holds?.skip !== skip) holds = { skip, at: roadAnchors(map, skip) };
    const a = anchorAt(holds.at, p[0], p[1], Math.max(60, view.d / 35));
    if (a) return { x: a.x, y: a.y, t: a.end ? [a.dx, a.dy] : null, held: a };
    let [x, y] = p;
    if (from && shift) { const w = Math.round(Math.atan2(y - from.y, x - from.x) / (Math.PI / 12)) * (Math.PI / 12), l = Math.hypot(x - from.x, y - from.y); x = from.x + Math.cos(w) * l; y = from.y + Math.sin(w) * l; }
    else [x, y] = onGrid(p, shift);
    return { x: Math.round(Math.max(0, Math.min(map.w, x))), y: Math.round(Math.max(0, Math.min(map.h, y))), t: null, held: null };
  }
  const into = (t) => t && [-t[0], -t[1]]; // arriving at the other road's end
  const wayOf = (A, B) => { const k = newKnots([A.x, A.y], [B.x, B.y]); return shapeRoad(k.c, k.h, A.t, into(B.t), [map.w, map.h]); };
  /** A second point: the road from A to B becomes one of the map and is chosen, so that its knots can be dragged at once. */
  function layRoad(B) {
    const A = draft[0];
    if (Math.hypot(B.x - A.x, B.y - A.y) < Math.max(60, view.d / 70)) { dropWay(); return; } // a second click on A takes it back
    if ((map.roads?.length ?? 0) >= LIM.roads) { say(t.full); dropWay(); return; }
    snap(); (map.roads ??= []).push({ k: tool.kind, n: lanes(), ...wayOf(A, B) }); draft = []; held = null; scene.way(null); after('land'); sel = { t: 'road', n: map.roads.length - 1 }; mark(); options(); bar();
  }
  /** The knots of a road; one that was drawn point by point gets its points as knots, all of them held. */
  const knotsOf = (q) => { if (q.c) return q; const c = q.p.length <= LIM.knots ? q.p : Array.from({ length: LIM.knots }, (_, i) => q.p[Math.round((i * (q.p.length - 1)) / (LIM.knots - 1))]); return { ...q, c, h: c.map((_, i) => i).slice(1, -1) }; };
  /** The number of the knot of the chosen road under the pointer, or -1. */
  function knotAt(e) {
    if (sel?.t !== 'road' || on || act?.t === 'point') return -1; // while a knot is dragged the road is out of the list
    let best = -1, bd = 13;
    knotsOf(map.roads[sel.n]).c.forEach(([x, y], i) => { const q = scene.px(x, y), d = q ? Math.hypot(q[0] - e.clientX, q[1] - e.clientY) : bd; if (d < bd) { bd = d; best = i; } });
    return best;
  }
  /** The knot is taken: what stays as it is while it is dragged. An end that sits on another road keeps running on from it. */
  function grab(e, i) {
    const road = knotsOf(map.roads[sel.n]), around = roadAnchors(map, sel.n);
    const dir = ([x, y]) => { const a = anchorAt(around, x, y, 4); return a?.end ? [a.dx, a.dy] : null; };
    act = { t: 'point', i, road, from: road, was: JSON.stringify(map), moved: false, x: e.clientX, y: e.clientY, t0: dir(road.c[0]), t1: dir(road.c[road.c.length - 1]) };
  }
  function bendTo(e, p) {
    const q = act.from, last = q.c.length - 1, end = act.i === 0 || act.i === last;
    const a = end ? aimAt(p, { skip: holds?.skip ?? -1, shift: e.shiftKey }) : null, [x, y] = end ? [a.x, a.y] : onGrid(p, e.shiftKey);
    held = a?.held ?? null;
    if (act.i === 0) act.t0 = a.t; else if (act.i === last) act.t1 = a.t;
    const c = q.c.map((k, i) => (i === act.i ? [Math.max(0, Math.min(map.w, x)), Math.max(0, Math.min(map.h, y))] : k));
    act.road = { k: q.k, n: q.n, ...shapeRoad(c, end ? q.h : [...q.h, act.i], act.t0, into(act.t1), [map.w, map.h]) };
    scene.way(act.road);
  }
  /** A knot that was dragged is let go of again: it moves back onto the line of the others. */
  function release(i) {
    const q = knotsOf(map.roads[sel.n]); if (!q.h.includes(i)) return false;
    const around = roadAnchors(map, sel.n), dir = ([x, y]) => { const a = anchorAt(around, x, y, 4); return a?.end ? [a.dx, a.dy] : null; };
    snap(); map.roads[sel.n] = { k: q.k, n: q.n, ...shapeRoad(q.c, q.h.filter((k) => k !== i), dir(q.c[0]), into(dir(q.c[q.c.length - 1])), [map.w, map.h]) }; after('land'); bar(); return true;
  }
  /** The knots of the chosen road and, while a road is being laid or moved, the ends it can hold on to. */
  let knotsDrawn = '';
  function knotted() {
    const out = [], dot = (x, y, cls, r) => { const q = scene.px(x, y); if (q) out.push(`<circle class="${cls}" cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${r}"/>`); };
    const moving = act?.t === 'point', laying = !on && (tool.t === 'curve' || (moving && (act.i === 0 || act.i === act.from.c.length - 1)));
    if (laying) { if (!holds) holds = { skip: -1, at: roadAnchors(map) }; for (const a of holds.at.ends) dot(a.x, a.y, 'me-end', 5); }
    const road = on ? null : moving ? act.road : sel?.t === 'road' ? knotsOf(map.roads[sel.n]) : null;
    road?.c?.forEach(([x, y], i) => dot(x, y, i === 0 || i === road.c.length - 1 ? 'me-ab' : road.h.includes(i) ? 'me-knot me-held' : 'me-knot', i === 0 || i === road.c.length - 1 ? 8 : 7));
    if (draft.length) dot(draft[0].x, draft[0].y, 'me-ab', 8);
    if (held && !on && (tool.t === 'curve' || moving)) dot(held.x, held.y, 'me-grip', 12);
    const s = out.join(''); if (s !== knotsDrawn) $('.me-knots').innerHTML = knotsDrawn = s;
  }
  function endWay() { dropWay(); }
  function dropWay() { if (!draft.length) return; draft = []; held = null; scene.way(null); options(); }
  /** The road as it would be with B at the point under the pointer. */
  const lanes = () => Math.min(5, opt.size);
  const showWay = (B) => scene.way(draft.length && B && tool.t === 'curve' && Math.hypot(B.x - draft[0].x, B.y - draft[0].y) > 40 ? { k: tool.kind, n: lanes(), p: wayOf(draft[0], B).p } : null);
  let slopesOn = true, rampA = null; // the height tools: the slopes are coloured while one is in the hand; the first end of a ramp
  const heightBrush = () => heightStroke(map, tool.m, { radius: opt.rad, hard: opt.hard, strength: opt.power, clip: area });
  /** A building levels the ground under it (only on a map that has heights). */
  const settle = (i) => { const a = ASSETS[i.a]; if (map.height && (a.col === 'house' || a.col === 'block') && levelUnder(map, itemBox(i))) scene.sync('land'); };
  function use(next) { endWay(); held = null; rampA = null; scene.slopes(next.t === 'hgt' && slopesOn); tool = next; rule = { a: null, b: null }; laid = -1; tip = null; if (next.t !== 'pick') sel = null; scene.ghost(null, []); mark(); options(); press(); }

  // ---- ruler (Bene 30.12.2026): two points on the ground and the way between them, in metres like the ranges ----
  let rule = { a: null, b: null }, aim = null; // aim: the field point under the pointer, the loose end while B is not set
  const setPoint = (p) => { if (!rule.a || rule.b) rule = { a: p, b: null }; else rule.b = p; };
  function ruled() {
    const svg = $('.me-rule'), a = rule.a, b = rule.b ?? aim, P = tool.t === 'ruler' && a && scene.px(a[0], a[1]), R = P && b && scene.px(b[0], b[1]);
    svg.toggleAttribute('hidden', !P); if (!P) return;
    const Q2 = R || P, [c0, c1] = svg.querySelectorAll('circle'), put = (o, x, y) => { o.setAttribute('x', x); o.setAttribute('y', y); };
    for (const l of svg.querySelectorAll('line')) { l.setAttribute('x1', P[0]); l.setAttribute('y1', P[1]); l.setAttribute('x2', Q2[0]); l.setAttribute('y2', Q2[1]); }
    for (const [c, q] of [[c0, P], [c1, Q2]]) { c.setAttribute('cx', q[0]); c.setAttribute('cy', q[1]); }
    put($('.me-ra'), P[0], P[1] - 13); put($('.me-rb'), Q2[0], Q2[1] - 13); put($('.me-rd'), (P[0] + Q2[0]) / 2, (P[1] + Q2[1]) / 2 - 10);
    $('.me-rd').textContent = R ? metres(Math.hypot(b[0] - a[0], b[1] - a[1]), l) : ''; $('.me-rb').textContent = R ? 'B' : ''; c1.toggleAttribute('hidden', !R);
  }

  // ---- area (Bene 31.12.2026): a rectangle on the ground; while it is there, brushes and the eraser only work inside it ----
  let area = null, before = null; // area: [x0, y0, x1, y1] in field units; before: the tool to go back to after dragging it
  const inArea = (x, y) => !area || (x >= area[0] && y >= area[1] && x <= area[2] && y <= area[3]);
  const cellIn = (k) => { const [c, r] = cellOf(k); return inArea((c + 0.5) * CELL, (r + 0.5) * CELL); };
  const itemIn = (i) => { if (!area) return true; const [hw, hh] = footOf(ASSETS[i.a], i.r); return inArea(i.x - hw + 1, i.y - hh + 1) && inArea(i.x + hw - 1, i.y + hh - 1); };
  /** The rectangle between two points, on the lines of the grid unless free (Shift). */
  const rectOf = (a, b, free) => { const g = (v, max, up) => Math.max(0, Math.min(max, free ? Math.round(v) : (up ? Math.ceil(v / CELL) : Math.floor(v / CELL)) * CELL)); return [g(Math.min(a[0], b[0]), map.w), g(Math.min(a[1], b[1]), map.h), g(Math.max(a[0], b[0]), map.w, true), g(Math.max(a[1], b[1]), map.h, true)]; };
  function toggleArea() {
    if (area || tool.t === 'area') { area = null; if (tool.t === 'area') use(before); say(''); }
    else { before = tool.t === 'ruler' ? { t: 'pick' } : tool; use({ t: 'area' }); say(t.areaHint); }
    press(); el.focus({ preventScroll: true });
  }
  function framed() {
    const svg = $('.me-area'), p = [];
    if (area && !on) { const [x0, y0, x1, y1] = area, c = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; c.forEach((a, k) => { const b = c[(k + 1) % 4]; for (let i = 0; i < 16; i++) { const q = scene.px(a[0] + ((b[0] - a[0]) * i) / 16, a[1] + ((b[1] - a[1]) * i) / 16); if (q) p.push(q[0].toFixed(1) + ',' + q[1].toFixed(1)); } }); }
    svg.toggleAttribute('hidden', !p.length); if (p.length) svg.firstElementChild.setAttribute('points', p.join(' '));
  }

  // ---- the area in which a building is taken (Bene 31.12.2026, take-area.js): a circle or a shape with knots, for every building that is taken but no home ----
  const zoneItem = () => { const i = sel?.t === 'item' && !on ? map.items[sel.n] : null; return i && shapes(ASSETS[i.a]) ? i : null; };
  /** The bonus a building gives when the map chooses none (hospital, bazaar, the buildings of the east). */
  const usualBoon = (i) => boonKey(ASSETS[i.a]);
  const zoneKind = (i) => (i.zone?.p ? 'form' : i.zone ? 'ring' : 'std');
  /** The usual area of a building, as the shape its own one starts from. */
  const zoneStd = (i) => { const a = ASSETS[i.a]; return a.tower ? { r: POST.towerR } : { p: boxKnots(a.w / 2, a.h / 2, HOUSE.zone) }; };
  /** The grips of the chosen building's area on the field: the rim of a circle, the knots of a shape and the middles of its sides (a new knot). */
  function zoneGrips(i) {
    const z = i.zone, at = (x, y) => { const [px, py] = turnPoint(x, y, i.r ?? 0); return [i.x + px, i.y + py]; }, out = [];
    if (!z) return out;
    if (z.r !== undefined) return [{ t: 'r', x: i.x + z.r, y: i.y }];
    z.p.forEach((k, n) => { const [x, y] = at(k[0], k[1]); out.push({ t: 'k', i: n, x, y }); });
    if (z.p.length < AREA.knots[1]) z.p.forEach((k, n) => { const b = z.p[(n + 1) % z.p.length], [x, y] = at((k[0] + b[0]) / 2, (k[1] + b[1]) / 2); out.push({ t: 'm', i: n, x, y }); });
    return out;
  }
  function zoneAt(e) { const i = zoneItem(); if (!i || act) return null; let best = null, bd = 13; for (const g of zoneGrips(i)) { const q = scene.px(g.x, g.y), d = q ? Math.hypot(q[0] - e.clientX, q[1] - e.clientY) : bd; if (d < bd) { bd = d; best = g; } } return best; }
  /** A grip is dragged: the circle grows and shrinks, a knot moves (a point on a side becomes a knot). A shape that would cross itself or have no room is not taken. */
  function zoneDrag(e, p) {
    const i = map.items[sel.n], g = act.grip;
    if (g.t === 'r') { i.zone = cleanZone({ r: Math.round(Math.hypot(p[0] - i.x, p[1] - i.y) / 10) * 10 }); act.moved = true; const s = el.querySelector('[data-slide=zr]'); if (s) { s.value = i.zone.r; s.nextElementSibling.textContent = metres(i.zone.r, l); } return; }
    const [fx, fy] = gridOn && !e.shiftKey ? [Math.round(p[0] / 25) * 25, Math.round(p[1] / 25) * 25] : p, [lx, ly] = turnPoint(fx - i.x, fy - i.y, -(i.r ?? 0)), k = [Math.round(lx), Math.round(ly)];
    const base = g.t === 'm' ? [...i.zone.p.slice(0, g.i + 1), k, ...i.zone.p.slice(g.i + 1)] : i.zone.p, n = g.t === 'm' ? g.i + 1 : g.i, next = base.map((q, j) => (j === n ? k : q)), z = cleanZone({ p: next });
    if (z && z.p.length === next.length) { i.zone = z; act.grip = { t: 'k', i: n }; act.moved = true; }
  }
  // ---- the bases (Bene 31.12.2026, base-place.js): where each stands at its end of the field and how wide it spawns ----
  const HOME_X = RT.zone;
  /** The three grips of a base: its middle moves it, its ends make it wider or narrower. */
  const homeGrips = () => (on || group !== 'base' ? [] : basesOf(map).flatMap((q, n) => { const x = n ? map.w - HOME_X / 2 : HOME_X / 2; return [{ n, k: 'mid', x, y: q.y }, { n, k: 'lo', x, y: q.y - q.w / 2 }, { n, k: 'hi', x, y: q.y + q.w / 2 }]; }));
  function homeAt(e) { let best = null, bd = 15; for (const g of homeGrips()) { const q = scene.px(g.x, g.y), d = q ? Math.hypot(q[0] - e.clientX, q[1] - e.clientY) : bd; if (d < bd) { bd = d; best = g; } } return best; }
  function homeSet(n, q) { const list = basesOf(map).map((o, k) => (k === n ? { ...o, ...q } : o)), c = cleanBases(list, map.h); if (c) map.bases = c; else delete map.bases; return basesOf(map)[n]; }
  function homeDrag(p) {
    const g = act.grip, o = act.from, y = Math.max(0, Math.min(map.h, p[1])); act.moved = true;
    if (g.k === 'mid') homeSet(g.n, { y: o.y + p[1] - act.y0 });
    else { const far = g.k === 'lo' ? o.y + o.w / 2 : o.y - o.w / 2, w = Math.max(PLACE.min, Math.round(Math.abs(g.k === 'lo' ? far - y : y - far) / 100) * 100); homeSet(g.n, { w, y: g.k === 'lo' ? far - w / 2 : far + w / 2 }); }
    homeSlides();
  }
  /** The sliders follow the chosen side's base. */
  function homeSlides() { const q = basesOf(map)[opt.team]; for (const [name, v] of [['hw', q.w], ['hy', q.y]]) { const s = el.querySelector(`[data-slide=${name}]`); if (s) { if (document.activeElement !== s || act) s.value = v; s.nextElementSibling.textContent = metres(v, l); } } }
  function homeSlide(name, v) { turnWas ??= JSON.stringify(map); homeSet(opt.team, name === 'hw' ? { w: v } : { y: v }); homeSlides(); keep(); }
  let homeDrawn = '';
  function homed() {
    const out = [], edit = group === 'base';
    if (!on && (edit || map.bases)) {
      basesOf(map).forEach((q, n) => {
        const x0 = n ? map.w - HOME_X : 0, x1 = x0 + HOME_X, y0 = q.y - q.w / 2, side = (x, a, b) => Array.from({ length: 13 }, (_, i) => scene.px(x, a + ((b - a) * i) / 12)), pts = [...side(x0, y0, y0 + q.w), ...side(x1, y0 + q.w, y0)].filter(Boolean);
        if (pts.length > 2) out.push(`<polygon class="${edit ? '' : 'me-zs'}" style="--c:var(--c${n})" points="${pts.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}"/>`);
      });
      for (const g of homeGrips()) { const q = scene.px(g.x, g.y); if (q) out.push(`<circle style="--c:var(--c${g.n})" cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${g.k === 'mid' ? 9 : 7}"/>`); }
    }
    const s = out.join(''); if (s !== homeDrawn) $('.me-home').innerHTML = homeDrawn = s;
  }
  let zoneDrawn = '';
  function zoned() {
    const i = zoneItem(), out = [];
    if (i) {
      const ar = areaAt(i) ?? areaAt({ ...i, zone: zoneStd(i) }), pts = ar ? areaRim(ar, 40).map(([x, y]) => scene.px(x, y)).filter(Boolean) : [];
      if (pts.length > 2) out.push(`<polygon${i.zone ? '' : ' class="me-zs"'} points="${pts.map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ')}"/>`);
      for (const g of zoneGrips(i)) { const q = scene.px(g.x, g.y); if (q) out.push(`<circle class="${g.t === 'm' ? 'me-zm' : 'me-zk'}" cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${g.t === 'm' ? 5 : 7}"/>`); }
    }
    const s = out.join(''); if (s !== zoneDrawn) $('.me-zone').innerHTML = zoneDrawn = s;
  }
  function zoneRad(v) { const i = zoneItem(); if (!i?.zone || i.zone.r === undefined) return; turnWas ??= JSON.stringify(map); i.zone = cleanZone({ r: v }); const s = el.querySelector('[data-slide=zr]'); if (s) s.nextElementSibling.textContent = metres(i.zone.r, l); keep(); }
  // ---- groups as assets of the player's own (Bene 31.12.2026, map-stamp.js): what lies in the area is kept under a name and set down again from the tab "Eigene" ----
  function saveStamp() {
    const name = stampName.trim();
    if (!area) { say(t.ownNeed); if (tool.t !== 'area') ACTS.ownpick(); return; }
    if (!name) { say(t.ownUnnamed); $('.me-sn')?.focus(); return; }
    const all = stamps(), s = cutStamp(map, stampRect(map, [area[0], area[1]], [area[2], area[3]]));
    if (!s) return say(t.ownEmpty); if (!(name in all) && Object.keys(all).length >= STAMP.many) return say(t.ownMany);
    const was = all[name]; all[name] = s; if (!keepStamps()) { if (was) all[name] = was; else delete all[name]; return; }
    pics.delete('stamp:' + name); stampName = ''; stampCache = null; area = null; say(t.ownSaved); use({ t: 'stamp', name, q: 0 }); list();
  }

  /** The rim of the texture brush on the ground, dashed inside: where its soft edge begins. */
  function ringed() {
    const svg = $('.me-ring'), show = (tool.t === 'tex' || tool.t === 'hgt') && aim && !on && !cam; svg.toggleAttribute('hidden', !show); if (!show) return;
    const poly = (r) => { const p = []; for (let i = 0; i < 48; i++) { const q = scene.px(aim[0] + Math.cos(i * 0.1309) * r, aim[1] + Math.sin(i * 0.1309) * r); if (!q) return ''; p.push(q[0].toFixed(1) + ',' + q[1].toFixed(1)); } return p.join(' '); }, [a, b, c] = svg.children, rim = poly(opt.rad);
    a.setAttribute('points', rim); b.setAttribute('points', rim); c.setAttribute('points', opt.hard > 0 && opt.hard < 1 && tool.m !== 'ramp' ? poly(opt.rad * opt.hard) : '');
  }
  const brushOf = (id) => groundStroke(map, id, { radius: opt.rad, hard: opt.hard, strength: opt.power, clip: area });
  const setSlide = (name, v) => { opt[name] = name === 'rad' ? Math.max(25, Math.min(1000, v)) : v / 100; const i = el.querySelector(`[data-slide=${name}]`); if (i) { i.value = v; i.nextElementSibling.textContent = slideText(name); } press(); };

  // ---- test fight ----
  function run() {
    if (!on) { endWay();
      if (![0, 1].every((s) => map.units.some((u) => u.team === s))) return say(t.need);
      seed++; stand(); on = true; strike = null; sel = null; laid = -1; scene.ghost(null, []); mark(); options(); list();
    } else if (fight.over) { back(); return run(); }
    SHOW.duel.running = !SHOW.duel.running; result(); bar();
  }
  function back() { if (!on) return; on = false; strike = null; stand(); result(); options(); list(); bar(); }
  function result() {
    const o = on && fight.over, r = $('.me-res'); r.hidden = !o; if (!o) return;
    const sides = tally(fight);
    r.innerHTML = `<h3${o.winner !== null ? ` style="color:var(--c${o.winner})"` : ''}>${o.winner !== null ? t.win(o.winner + 1) : t.draw}</h3><p>${t.after(num(o.t))}</p><div class="me-tb">${[0, 1].map((i) => `<table style="--c:var(--c${i})"><thead><tr><th>${t.unit}</th><th>${t.alive}</th><th>${t.dmg}</th><th>${t.kills}</th></tr></thead><tbody>${Object.entries(sides[i]).sort((a, b) => b[1].dmg - a[1].dmg).map(([k, c]) => `<tr><td>${plain(k)}</td><td>${c.tac ? c.n + '×' : `${c.alive} / ${c.n}`}</td><td>${num(c.dmg)}</td><td>${c.kills}</td></tr>`).join('')}</tbody></table>`).join('')}</div>`;
  }
  SHOW.onOver = () => { if (el.isConnected) { result(); bar(); } };

  // ---- save, load, files ----
  const store = () => { const s = read(STORE, {}); return s && typeof s === 'object' && !Array.isArray(s) ? s : {}; }, write = (s) => { try { localStorage.setItem(STORE, JSON.stringify(s)); return true; } catch { say(t.quota); return false; } };
  function save() { endWay(); if (!map.name.trim()) { say(t.unnamed); $('.me-name').focus(); return; } const s = store(); s[map.name.trim()] = map; if (write(s)) say(t.saved); }
  /** The map goes to the server, for everybody on the test system to play. */
  async function publish() {
    endWay(); const name = map.name.trim(); if (!name) { say(t.unnamed); $('.me-name').focus(); return; }
    const b = $('[data-act=publish]'); let by = ''; try { by = (localStorage.getItem('wf_name') || '').trim().slice(0, 20); } catch { /* private */ }
    b.disabled = true; say(t.sending);
    try {
      const r = await fetch('/api/maps', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, by, map }) });
      say(r.ok && (await r.json()).id ? t.published : r.status === 413 ? t.pubLarge : r.status === 400 ? t.pubBad : t.pubFail);
    } catch { say(t.pubFail); }
    b.disabled = false;
  }
  function loads() {
    const b = $('.me-box'), s = store(), names = Object.keys(s).sort((a, c) => a.localeCompare(c, loc));
    b.innerHTML = `<h3>${t.load}</h3><div class="me-ls"><div><button type="button" data-tpl="classic"><b>${t.classic}</b><small>${t.copy}</small></button></div><div><button type="button" data-tpl="alt"><b>${t.classicAlt}</b><small>${t.copy}</small></button></div><div><button type="button" data-tpl="v2"><b>CLASSIC V2</b><small>${t.copy}</small></button></div><div><button type="button" data-tpl="v3"><b>Classic V3</b><small>${t.copy}</small></button></div><div><button type="button" data-tpl="citadel"><b>Citadel</b><small>${t.copy}</small></button></div><div><button type="button" data-tpl="vostokgorod"><b>Vostokgorod</b><small>${t.copy}</small></button></div><div><button type="button" data-tpl="big"><b>Big City Standard</b><small>${t.copy}</small></button></div>${names.length ? names.map((n) => `<div><button type="button" data-open="${attr(n)}"><b>${attr(n)}</b><small>${num(s[n].w)} × ${num(s[n].h)}</small></button><button type="button" data-drop="${attr(n)}" aria-label="${t.del}">✕</button></div>`).join('') : `<p>${t.none}</p>`}</div><div class="me-r">${btn('import', t.import)}${btn('export', t.export)}${btn('shut', t.close)}</div>`; b.hidden = false; b.querySelector('button').focus({ preventScroll: true });
  }
  // "Citadel" and "Vostokgorod" (up to half a megabyte) are fetched when they are picked, not with the game; a list closed meanwhile keeps the map that is open
  async function fileMap(name) { try { const r = await fetch(`/maps/${name}.json`); if (!r.ok) throw 0; const m = cleanMap(await r.json()); if ($('.me-box').hidden) return; snap(); shut(); whole(m); limits(true); } catch { say(t.broken); } }
  const shut = () => { $('.me-box').hidden = true; el.focus({ preventScroll: true }); };
  function toFile() { const a = document.createElement('a'), url = URL.createObjectURL(new Blob([JSON.stringify(map)], { type: 'application/json' })); a.href = url; a.download = (map.name.trim().replace(/[^\p{L}\p{N} _-]/gu, '') || 'map') + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
  $('.me-file').addEventListener('change', async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const m = JSON.parse(await f.text()); if (!m || !m.layers || !Array.isArray(m.items)) throw 0; snap(); shut(); whole(cleanMap(m)); limits(true); } catch { say(t.broken); } });

  // ---- camera ----
  const limits = (home) => { view.lim = [-300, map.w + 300, -300, map.h + 300]; view.max = Math.max(map.w, map.h * 1.4) * 1.6 + 800; if (home) Object.assign(view, { x: map.w / 2, y: map.h / 2, yaw: 0, pitch: 0.95, h: 0, d: Math.min(view.max, Math.max(map.h * 1.95, map.w * 1.42)) }); view.d = Math.min(view.d, view.max); want = view.d; wantH = view.h ??= 0; };
  const groundAt = (p) => heightAt(heightField(map), p[0], p[1]);
  let want = 0, wantH = 0 /* the height the camera looks at: it goes up to the hill that is zoomed in on and back down when zooming out */, alive = true, lastF = performance.now();
  const step = () => {
    if (!alive) return; const now = performance.now(), dt = Math.min(0.1, (now - lastF) / 1000); lastF = now; applyOutside(el, UI_STYLE.mode); view.shift = innerWidth > 900 ? -($('.me-p').offsetWidth - ($('.me-side')?.offsetWidth ?? 0)) / innerWidth : 0; view.shift = -view.shift;
    const glide = 1 - Math.exp(-dt * 14); if (Math.abs(want - view.d) > 1 || Math.abs(wantH - view.h) > 1) { view.d += (want - view.d) * glide; view.h += (wantH - view.h) * glide; } else if (view.grab?.wheel) delete view.grab;
    const x = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0), y = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0), q = (keys.has('e') ? 1 : 0) - (keys.has('q') ? 1 : 0);
    if (x || y) { const v = view.d * 0.9 * dt, c = Math.cos(view.yaw), s = Math.sin(view.yaw); delete view.grab; view.x = Math.max(view.lim[0], Math.min(view.lim[1], view.x + (x * c + y * s) * v)); view.y = Math.max(view.lim[2], Math.min(view.lim[3], view.y + (y * c - x * s) * v)); }
    if (q) view.yaw += q * dt * 1.6;
    ruled(); ringed(); framed(); knotted(); zoned(); homed(); requestAnimationFrame(step);
  };

  // ---- tools ----
  const boxOf = (s) => { if (!s) return []; if (s.t === 'unit') { const u = map.units[s.n], b = UNITS[fight.men.find((m) => m.u.from === s.n)?.u.t] && BODY[fight.men.find((m) => m.u.from === s.n).u.t]; return [[u.x, u.y, (b?.[0] ?? 22) + 6, (b?.[1] ?? 22) + 6]]; } if (s.t === 'road') return []; /* its knots are drawn over the picture (knotted) */ const i = map.items[s.n]; if (i.r % 90) return [[i.x, i.y, ASSETS[i.a].w / 2, ASSETS[i.a].h / 2, i.r]]; const [hw, hh] = footOf(ASSETS[i.a], i.r); return [[i.x, i.y, Math.max(14, hw), Math.max(14, hh)]]; };
  function mark() { scene.chosen(on ? [] : boxOf(sel)); reach(); }
  let preKey = '', preMen = [];
  let laid = -1, tip = null; // the unit put down last; where the pointer would put the next one
  /** The range (Bene 27.12.2026): of the unit at the pointer, else of the chosen one or of the one put down last. SHOW.reach = [lit up, thin line] is drawn by the picture of the match. */
  function reach(p = tip) {
    tip = p; const ring = (k, team, x, y) => { const r = reachOf(fight, k, team); return r && { x, y, ...r }; }, u = map.units[sel?.t === 'unit' ? sel.n : tool.t === 'unit' ? laid : -1], rest = u && ring(u.k, u.team, u.x, u.y);
    const w = !on && tool.t === 'unit' && tip, key = w ? [tool.k, opt.team, JSON.stringify(map.sides[opt.team])].join() : '';
    if (key !== preKey) { preKey = key; let id = 1e6; preMen = w ? menOf(fight.b, map.sides[opt.team], { k: tool.k, team: opt.team, x: 0, y: 0 }, () => id++, () => 0).map((u) => { u.ang = u.a = opt.team ? Math.PI : 0; return { u, x: u.x, y: u.y }; }) : []; }
    if (w) for (const m of preMen) { m.u.x = m.u.px = tip[0] + m.x; m.u.y = m.u.py = tip[1] + m.y; } SHOW.pre = w ? preMen.map((m) => m.u) : null; // its model hangs at the pointer until it is set down
    SHOW.reach = on ? null : tool.t === 'unit' && tip ? [ring(tool.k, opt.team, ...tip), rest] : [rest, null];
  }
  /** The unit under the pointer, as it is seen: near the line from its feet to its head, however high it stands. */
  const unitAt = (e) => { let best = -1, bd = 1; for (const u of fight.b.units) { const wide = Math.max(34, BODY[u.t]?.[0] ?? 0), a = scene.px(u.x, u.y, 0), h = scene.px(u.x, u.y, 60), s = scene.px(u.x + wide, u.y, 0), q = scene.px(u.x, u.y + wide, 0); if (!a || !h || !s || !q) continue; const r = Math.max(11, Math.hypot(s[0] - a[0], s[1] - a[1]), Math.hypot(q[0] - a[0], q[1] - a[1])), vx = h[0] - a[0], vy = h[1] - a[1], k = Math.max(0, Math.min(1, ((e.clientX - a[0]) * vx + (e.clientY - a[1]) * vy) / (vx * vx + vy * vy || 1))), d = Math.hypot(e.clientX - a[0] - k * vx, e.clientY - a[1] - k * vy) / r; if (d < bd) { bd = d; best = u.from; } } return best; };
  const itemAt = (e, x, y) => { let best = -1, bd = 1e9; map.items.forEach((i, n) => { const a = ASSETS[i.a]; if (a.col === 'house' || a.col === 'block') return; const [hw, hh] = footOf(a, i.r), m = Math.max(8, view.d / 160); if (Math.abs(i.x - x) < hw + m && Math.abs(i.y - y) < hh + m) { const d = Math.hypot(i.x - x, i.y - y); if (d < bd) { bd = d; best = n; } } }); if (best >= 0) return best; const seen = scene.decoAt(e.clientX, e.clientY); if (seen >= 0) return seen; const s = scene.solidAt(e.clientX, e.clientY); return s >= 0 ? s : map.items.findIndex((i) => { const [hw, hh] = footOf(ASSETS[i.a], i.r); return ASSETS[i.a].body && Math.abs(i.x - x) < hw && Math.abs(i.y - y) < hh; }); }; // last: the yard of a house
  const placed = (a, r, x, y, free, glue, skip) => (glue ? flushed(map, a, r, x, y, skip) : gridOn ? snapped(a, r, x, y, free) : [Math.round(x), Math.round(y)]);
  const newItem = (x, y, free, glue) => { const a = ASSETS[tool.a], r = turn, [px, py] = placed(a, r, x, y, free, glue), i = { a: a.id, x: px, y: py, r: r % 360, s: variant }; if (a.floors) i.fl = opt.fl; if (a.fac) { i.fac = opt.fac; i.team = opt.team; } return i; };
  const foot = (i) => { if (i.r % 90) return [i.x, i.y, Math.max(10, ASSETS[i.a].w / 2), Math.max(10, ASSETS[i.a].h / 2), i.r]; const [hw, hh] = footOf(ASSETS[i.a], i.r); return [i.x, i.y, Math.max(10, hw), Math.max(10, hh)]; }, cellBox = (k) => { const [c, r] = cellOf(k); return [(c + 0.5) * CELL, (r + 0.5) * CELL, CELL / 2, CELL / 2]; };
  let city = null; const solidNow = () => (city ??= mapCity(map, { relief: RT.relief }));
  /** What the tool shows under the pointer. */
  function hover(e, at) {
    let p = at ?? scene.at(e.clientX, e.clientY); if (p && !on && (tool.t === 'ruler' || tool.t === 'tex' || tool.t === 'unit')) p = onGrid(p, e.shiftKey); aim = p; if (tool.t !== 'curve') held = null;
    if (tool.t === 'hgt' && !on) { reach(null); scene.ghost(null, rampA ? [[rampA[0], rampA[1], 30, 30]] : []); const z = $('.me-z'); if (z) { const f = heightField(map), h = p ? heightAt(f, p[0], p[1]) : 0, far = rampA && p ? Math.hypot(p[0] - rampA[0], p[1] - rampA[1]) : 0, grade = far > 1 ? Math.abs(h - heightAt(f, rampA[0], rampA[1])) / far : 0; z.textContent = p ? metres(h, l) + (far > 1 ? ' · ' + Math.round(grade * 100) + ' %' : '') : ''; z.classList.toggle('me-bad', grade > SLOPE.steep); } return; } // while a ramp is laid: how steep it would be, red when vehicles could not climb it
    if (tool.t === 'ruler' || tool.t === 'area' || (tool.t === 'tex' && !on)) { reach(null); scene.ghost(null, []); return; } if (!p || on) { reach(null); scene.ghost(null, on && strike && p ? [[p[0], p[1], 60, 60]] : []); return; }
    if (tool.t === 'curve') { reach(null); if (!draft.length && knotAt(e) >= 0) { held = null; scene.ghost(null, []); return; } const q = aimAt(p, { from: draft[0], shift: e.shiftKey }), r = roadWidth(lanes()) / 2; held = q.held; showWay(q); scene.ghost(null, [[q.x, q.y, r, r]]); return; }
    if (tool.t === 'item') { const i = newItem(p[0], p[1], e.shiftKey, e.ctrlKey || e.metaKey); scene.ghost(i, [foot(i)], !fits(map, i) || !itemIn(i)); }
    else if (tool.t === 'layer') { const c = brush(map, p[0], p[1], opt.size).filter(cellIn); scene.ghost(null, c.map(cellBox), !c.some((k) => paintable(map, tool.layer, k))); }
    else if (tool.t === 'erase') scene.ghost(null, brush(map, p[0], p[1], opt.size).filter(cellIn).map(cellBox), true);
    else if (tool.t === 'stamp') { const s = stampNow(); if (!s) { scene.ghost(null, []); return; } const [x0, y0] = stampAt(s, p[0], p[1]), key = x0 + ',' + y0; if (stampCache.at !== key || stampCache.map !== map) { stampCache.at = key; stampCache.map = map; stampCache.ok = !!pasteStamp(map, s, x0, y0); } scene.ghost(null, stampBoxes(s, x0, y0), !stampCache.ok); }
    else if (tool.t === 'unit') { const b = BODY[UNITS[tool.k] ? tool.k : 'sol'] ?? [22, 22]; scene.ghost(null, [[p[0], p[1], b[0], b[1]]], !canStand(map, solidNow(), tool.k, p[0], p[1]) || !inArea(...p)); reach(p); }
    else scene.ghost(null, []);
  }
  let act = null; // the gesture that is under way
  function begin(e, p) {
    const [x, y] = p; city = null;
    if (tool.t === 'ruler') { setPoint(onGrid(p, e.shiftKey)); act = { t: 'ruler', x: e.clientX, y: e.clientY }; return; }
    if (tool.t === 'area') { if (!on) { area = null; act = { t: 'area', a: p, x: e.clientX, y: e.clientY }; } return; }
    if (on) { if (strike && x >= 0 && y >= 0 && x <= map.w && y <= map.h && !fight.over) { mapStrike(fight, opt.team, strike, x, y); fight.tac[opt.team].used[strike] = (fight.tac[opt.team].used[strike] ?? 0) + 1; if (!SHOW.duel.running) { SHOW.duel.running = true; bar(); } } return; }
    { const grip = homeAt(e); if (grip) { act = { t: 'home', grip, from: basesOf(map)[grip.n], y0: y, was: JSON.stringify(map), moved: false, x: e.clientX, y: e.clientY }; if (opt.team !== grip.n) { opt.team = grip.n; options(); } return; } } // a grip of a base goes before everything that lies there
    if (tool.t === 'curve') {
      if (draft.length) { layRoad(aimAt(p, { from: draft[0], shift: e.shiftKey })); return; }
      const i = knotAt(e); if (i >= 0) { grab(e, i); return; }
      const A = aimAt(p); draft = [{ x: A.x, y: A.y, t: A.t }]; held = A.held; sel = null; mark(); options(); act = { t: 'wayA', x: e.clientX, y: e.clientY }; return;
    }
    if (tool.t === 'pick') {
      const grip = zoneAt(e); if (grip) { act = { t: 'zone', grip, was: JSON.stringify(map), moved: false, x: e.clientX, y: e.clientY }; return; } // a grip of the chosen building's area goes before whatever lies there
      const knot = knotAt(e); if (knot >= 0) { grab(e, knot); return; } // a knot of the chosen road goes before whatever lies there
      const u = unitAt(e), n = u >= 0 ? -1 : itemAt(e, x, y), way = u >= 0 || n >= 0 ? -1 : roadAt(map, x, y);
      sel = way >= 0 ? { t: 'road', n: way } : u >= 0 ? { t: 'unit', n: u } : n >= 0 ? { t: 'item', n } : null; mark(); options();
      if (way >= 0) { act = { t: 'pan' }; view.grab = { ...ndc(e), x, y, z: groundAt(p) }; return; }
      if (sel) { const o = u >= 0 ? map.units[u] : map.items[n]; act = { t: 'move', dx: o.x - x, dy: o.y - y, x0: o.x, y0: o.y, was: JSON.stringify(map), moved: false }; } else act = { t: 'pan' }, (view.grab = { ...ndc(e), x, y, z: groundAt(p) });
      return;
    }
    if (tool.t === 'hgt' && tool.m === 'ramp') { // a click for the foot, a click for the top
      if (!rampA) { rampA = p; hover(e, p); return; }
      const was = JSON.stringify(map), a = rampA; rampA = null; if (rampTo(map, a[0], a[1], p[0], p[1], opt.rad * 2)) { past.push(was); if (past.length > 80) past.shift(); future.length = 0; after('land'); } hover(e, p); return;
    }
    if (tool.t === 'stamp') { // the group is set down: all of it or nothing
      const s = stampNow(), q = s && pasteStamp(map, s, ...stampAt(s, x, y)); if (!q) { say(t.noRoom); return; }
      snap(); const n = map.items.length; map = q; if (map.height) for (const i of map.items.slice(n)) { const a = ASSETS[i.a]; if (a.col === 'house' || a.col === 'block') levelUnder(map, itemBox(i)); }
      after('all'); hover(e, p); return;
    }
    act = { t: tool.t, was: JSON.stringify(map), n: 0, last: null, seen: new Set(), brush: tool.t === 'tex' ? brushOf(tool.m) : tool.t === 'hgt' ? heightBrush() : null }; paintAt(e, p);
  }
  function paintAt(e, [x, y]) {
    if (act.brush) { if (act.brush.to(...(act.t === 'hgt' ? [x, y] : onGrid([x, y], e.shiftKey)))) { act.did = true; after(act.t === 'hgt' ? 'height' : 'ground'); } return; }
    const from = act.last ?? [x, y], far = Math.hypot(x - from[0], y - from[1]), n = Math.max(1, Math.ceil(far / 45)); act.last = [x, y]; let did = 0, what = '';
    for (let j = 1; j <= n; j++) {
      const px = from[0] + ((x - from[0]) * j) / n, py = from[1] + ((y - from[1]) * j) / n;
      if (tool.t === 'layer') { for (const k of brush(map, px, py, opt.size)) if (cellIn(k) && paintCell(map, tool.layer, tool.kind, k)) { did++; what = 'land'; if (tool.layer === 'water' && map.height) { const [c, r] = cellOf(k); act.lake ??= heightAt(heightField(map), px, py); levelUnder(map, { x: (c + 0.5) * CELL, y: (r + 0.5) * CELL, hw: CELL / 2, hh: CELL / 2 }, 100, act.lake); } } } // a lake lies level: at the height where the stroke began
      else if (tool.t === 'item') { const i = newItem(px, py, e.shiftKey, e.ctrlKey || e.metaKey), key = i.x + ',' + i.y; if (act.n && !ASSETS[i.a].snap && Math.hypot(i.x - act.px, i.y - act.py) < Math.max(50, ASSETS[i.a].w)) continue; if (act.seen.has(key) || !itemIn(i) || !fits(map, i)) continue; if (map.items.length >= LIM.items) { say(t.full); break; } act.seen.add(key); act.n++; act.px = i.x; act.py = i.y; map.items.push(i); settle(i); variant = Math.floor(Math.random() * 1e6); did++; what = 'items'; }
      else if (tool.t === 'unit') { const [ux, uy] = onGrid([px, py], e.shiftKey); if (act.n && Math.hypot(ux - act.px, uy - act.py) < Math.max(60, 2.4 * (BODY[tool.k]?.[0] ?? 25))) continue; if (map.units.length >= LIM.units) { say(t.full); break; } if (!inArea(ux, uy) || !canStand(map, solidNow(), tool.k, ux, uy)) continue; act.n++; act.px = ux; act.py = uy; map.units.push({ k: tool.k, team: opt.team, x: ux, y: uy }); laid = map.units.length - 1; did++; what = 'units'; }
      else if (tool.t === 'erase') { const w = wipe(e, px, py); if (w) { did++; what = what && what !== w ? 'all' : w; } }
    }
    if (did) { act.did = true; if (tool.t !== 'unit') laid = -1; after(what); reach(); }
  }
  /** One stroke of the eraser takes away one kind of thing: what lay on top where it began. */
  function wipe(e, x, y) {
    const half = (opt.size * CELL) / 2, cells = brush(map, x, y, opt.size).filter(cellIn), near = (o, m = 0) => Math.abs(o.x - x) < half + m && Math.abs(o.y - y) < half + m;
    const kinds = { units: () => { const n = map.units.length; map.units = map.units.filter((u) => !near(u) || !inArea(u.x, u.y)); return n !== map.units.length && 'units'; }, items: () => { const n = map.items.length; map.items = map.items.filter((i) => { const [hw, hh] = footOf(ASSETS[i.a], i.r), big = ASSETS[i.a].snap; return !inArea(i.x, i.y) || !(Math.abs(i.x - x) < (big ? hw - 1 : half) && Math.abs(i.y - y) < (big ? hh - 1 : half)); }); return n !== map.items.length && 'items'; } };
    kinds.ways = () => { const n = map.roads?.length ?? 0; if (!n || !inArea(x, y)) return false; map.roads = map.roads.filter((q) => roadGap(q, x, y) > roadWidth(q.n) / 2 + half - 50); return n !== map.roads.length && 'land'; };
    for (const layer of ['bridge', 'road', 'plaza', 'water']) kinds[layer] = () => { let n = 0; for (const k of cells) if (k in map.layers[layer]) { delete map.layers[layer][k]; if (layer === 'water') delete map.layers.bridge[k]; n++; } return n && 'land'; };
    kinds.ground = () => act.t === 'erase' && groundStroke(map, 0, { radius: half, clip: area }).to(x, y) && 'ground';
    for (const k of act.kind ? [act.kind] : Object.keys(kinds)) { const r = kinds[k](); if (r) { act.kind = k; return r; } }
    return null;
  }
  /** Shift held during a stroke (Bene 31.12.2026): the pointer only counts along x or y, whichever it left the anchor on first, so a road stays straight. The anchor is
   *  where the stroke began, or where it was when Shift went down. */
  function straight(e, p) {
    if (act.t === 'pan' || act.t === 'area' || act.t === 'zone' || act.t === 'home') return p;
    if (!e.shiftKey) { act.pin = p; act.axis = null; return p; }
    const [ax, ay] = act.pin, dx = p[0] - ax, dy = p[1] - ay;
    if (act.axis == null) { if (Math.hypot(dx, dy) < CELL / 2) return act.pin; act.axis = Math.abs(dx) < Math.abs(dy) ? 1 : 0; }
    return act.axis ? [ax, p[1]] : [p[0], ay];
  }
  function drag(e, p) {
    if (act.t === 'ruler') { aim = p; return; }
    if (act.t === 'area') { if (Math.hypot(e.clientX - act.x, e.clientY - act.y) > 6) area = rectOf(act.a, p, e.shiftKey || !gridOn); return; }
    if (act.t === 'pan') { Object.assign(view.grab, ndc(e)); return; }
    if (act.t === 'zone') { if (act.moved || Math.hypot(e.clientX - act.x, e.clientY - act.y) >= 4) zoneDrag(e, p); return; }
    if (act.t === 'home') { if (act.moved || Math.hypot(e.clientX - act.x, e.clientY - act.y) >= 4) homeDrag(p); return; }
    if (act.t === 'wayA') { if (Math.hypot(e.clientX - act.x, e.clientY - act.y) > 8) act.far = { shift: e.shiftKey }; return hover(e, p); }
    if (act.t === 'point') { // the road is taken out of the picture while it is bent, and drawn as the ghost of itself
      if (!act.moved) { if (Math.hypot(e.clientX - act.x, e.clientY - act.y) < 5) return; act.moved = true; map.roads.splice(sel.n, 1); holds = { skip: -1, at: roadAnchors(map) }; scene.sync('land'); scene.chosen([]); }
      bendTo(e, p); return;
    }
    if (act.t !== 'move') return paintAt(e, p);
    let x = p[0] + act.dx, y = p[1] + act.dy; if (!act.moved && Math.hypot(x - act.x0, y - act.y0) < 6) return; act.moved = true;
    if (sel.t === 'unit') { [x, y] = onGrid([x, y], e.shiftKey); const u = map.units[sel.n]; act.ok = canStand(map, solidNow(), u.k, x, y); u.x = Math.round(x); u.y = Math.round(y); const men = fight.b.units.filter((m) => m.from === sel.n), mx = men.reduce((s, m) => s + m.x, 0) / men.length, my = men.reduce((s, m) => s + m.y, 0) / men.length; for (const m of men) { m.x += u.x - mx; m.y += u.y - my; m.px = m.x; m.py = m.y; } mark(); scene.ghost(null, boxOf(sel), !act.ok); }
    else { const i = map.items[sel.n], [px, py] = placed(ASSETS[i.a], i.r, x, y, e.shiftKey, e.ctrlKey || e.metaKey, sel.n), q = { ...i, x: px, y: py }; act.ok = fits(map, q, sel.n); act.to = [px, py]; scene.hide(sel.n); scene.ghost(q, [foot(q)], !act.ok); scene.chosen([]); }
  }
  function end() {
    const a = act; act = null; if (!a) return;
    if (a.t === 'ruler') { if (rule.a && !rule.b && aim && last && Math.hypot(last.clientX - a.x, last.clientY - a.y) > 8) setPoint(aim); } // pressed at A, dragged, let go at B
    else if (a.t === 'pan') delete view.grab;
    else if (a.t === 'home') { if (a.moved) { past.push(a.was); if (past.length > 80) past.shift(); future.length = 0; after('units'); options(); } }
    else if (a.t === 'zone') { if (a.moved) { past.push(a.was); if (past.length > 80) past.shift(); future.length = 0; after('units'); } }
    else if (a.t === 'point') {
      if (a.moved) { map.roads.splice(sel.n, 0, a.road); scene.way(null); past.push(a.was); future.length = 0; after('land'); mark(); bar(); }
      else if (tool.t === 'curve' && (a.i === 0 || a.i === a.road.c.length - 1)) { // a click on an end: the next road starts there and runs on from this one
        const [x, y] = a.road.c[a.i], p = roadPath(a.road.p, 25), [e0, e1] = a.i ? [p[p.length - 1], p[p.length - 2]] : [p[0], p[1]], l = Math.hypot(e0[0] - e1[0], e0[1] - e1[1]) || 1;
        draft = [{ x, y, t: [(e0[0] - e1[0]) / l, (e0[1] - e1[1]) / l] }]; sel = null; mark(); options();
      }
      held = null;
    }
    else if (a.t === 'wayA') { if (a.far && draft.length && aim) layRoad(aimAt(aim, { from: draft[0], shift: a.far.shift })); } // pressed at A, dragged, let go at B
    else if (a.t === 'area') { say(''); use(before); }
    else if (a.t === 'move') { scene.hide(-1); scene.ghost(null, []); if (a.moved && a.ok) { if (sel.t === 'item') { map.items[sel.n].x = a.to[0]; map.items[sel.n].y = a.to[1]; settle(map.items[sel.n]); } past.push(a.was); future.length = 0; after(sel.t === 'item' ? 'items' : 'units'); } else if (a.moved) { map = JSON.parse(a.was); stand(); } mark(); }
    else if (a.did) { past.push(a.was); if (past.length > 80) past.shift(); future.length = 0; if (a.t === 'hgt') after('land'); /* now the roads and the units follow the new ground */ bar(); }
  }
  /** Changes the chosen item, or what the tool is about to place. */
  function change(fn) {
    if (sel?.t !== 'item') return false; const q = { ...map.items[sel.n] }; fn(q); const a = ASSETS[q.a]; if (a.snap && gridOn) [q.x, q.y] = snapped(a, q.r, q.x, q.y); if (!fits(map, q, sel.n)) return 'no'; snap(); map.items[sel.n] = q; after('items'); mark(); return true;
  }
  const rotate = (back) => { // steps of 15 degrees; a chosen item skips the angles at which there is no room
    const by = back ? -15 : 15;
    if (tool.t === 'stamp') { tool.q = ((tool.q ?? 0) + (back ? 3 : 1)) % 4; if (last) hover(last); return; } // a group turns in quarters
    if (sel?.t !== 'item') turn = (turn + by + 360) % 360;
    else { let done = 'no'; for (let n = 1; n < 24 && done === 'no'; n++) done = change((q) => { q.r = (q.r + by * n + 3600) % 360; }); if (done === 'no') say(t.noRoom); }
    options(); if (last) hover(last);
  };
  /** The slider: any angle. One drag is one step for undo. */
  function turnTo(v) {
    if (sel?.t !== 'item') turn = v;
    else {
      const q = { ...map.items[sel.n], r: v }, a = ASSETS[q.a]; if (a.snap && gridOn) [q.x, q.y] = snapped(a, v, q.x, q.y);
      if (fits(map, q, sel.n)) { turnWas ??= JSON.stringify(map); map.items[sel.n] = q; after('items'); mark(); say(''); } else say(t.noRoom);
    }
    const i = el.querySelector('[data-slide=turn]'); if (i) i.nextElementSibling.textContent = v + '°';
  }
  const other = () => { if (!change((q) => { q.s = ASSETS[q.a].col === 'house' ? Math.floor(Math.random() * 1e6) : lookOf(q.a, q.s) + 1; })) variant++; if (last) hover(last); };
  const remove = () => { if (!sel || on) return; snap(); const list = { unit: 'units', item: 'items', road: 'roads' }[sel.t]; map[list].splice(sel.n, 1); const what = sel.t === 'road' ? 'land' : list; sel = null; after(what); mark(); options(); };
  function choose(name, v) {
    if (name === 'boon') { // the bonus of the chosen building
      const i = zoneItem(); if (!i) return; const want = v === 'std' || (v === NO_BOON && !usualBoon(i)) ? undefined : v; if (i.boon === want) return;
      snap(); if (want) i.boon = want; else delete i.boon; after('units'); mark(); return options();
    }
    if (name === 'zone') { // the area in which the chosen building is taken: its usual one, a circle, a shape
      const i = zoneItem(); if (!i || zoneKind(i) === v) return; snap(); const a = ASSETS[i.a];
      if (v === 'std') delete i.zone; else if (v === 'ring') i.zone = cleanZone({ r: a.tower ? POST.towerR : Math.round((Math.max(a.w, a.h) / 2 + HOUSE.zone) / 10) * 10 }); else i.zone = cleanZone({ p: i.zone?.r ? ringKnots(i.zone.r) : zoneStd(i).p ?? ringKnots(POST.towerR) });
      after('units'); return options();
    }
    if (name === 'side') { snap(); map.sides[opt.team] = { fac: v || null, res: {} }; after('units'); list(); }
    else if (name === 'hard') return setSlide('hard', v * 100); else if (name === 'shape') { opt.shape = v; const kind = tool.kind; return use(v === 'curve' ? { t: 'curve', kind } : { t: 'layer', layer: 'road', kind }); }
    else if (name === 'size' && sel?.t === 'road') { snap(); map.roads[sel.n].n = +v; opt.size = +v; after('land'); } else if (name === 'size') { opt.size = +v; showWay(); } else if (name === 'fl') { opt.fl = +v; change((q) => { if (ASSETS[q.a].floors) q.fl = +v; }); }
    else if (name === 'team') { opt.team = +v; if (group === 'base') change((q) => { if (ASSETS[q.a].fac) q.team = +v; }); list(); } else if (name === 'fac') { opt.fac = v; change((q) => { if (ASSETS[q.a].fac) q.fac = v; }); if (tool.a === 'meth' && v !== 'cartel') tool = { t: 'pick' }; list(); }
    options();
  }
  function research() { const s = map.sides[opt.team]; let r = {}; if (!Object.keys(s.res).length) { const forks = new Set(); for (const n of duelNodes(s.fac)) { if (n.fork && s.fac) { if (forks.has(n.fork)) continue; forks.add(n.fork); } if (!r[n.k]) r = toggleResearch(r, n.k, s.fac); } } snap(); s.res = r; after('units'); options(); }

  const close = () => { endWay(); alive = false; SHOW.reach = SHOW.pre = null; document.removeEventListener('click', onBar, true); removeEventListener('keyup', up); clearTimeout(draftT); try { localStorage.setItem(DRAFT, JSON.stringify(map)); } catch { /* full or private */ } SHOW.onOver = null; SHOW.stop(); delete view.grab; document.body.classList.remove('stage'); el.remove(); requestAnimationFrame(() => requestAnimationFrame(() => { SHOW.scene = null; scene.dispose(); })); done?.(); };
  const onBar = (e) => { if (e.target.closest?.('.mb button') && el.isConnected) close(); };
  document.addEventListener('click', onBar, true);
  const ACTS = { close, homestd: () => { snap(); delete map.bases; after('units'); options(); }, undo: () => go(past, future), redo: () => go(future, past), save, publish, load: loads, shut, import: () => $('.me-file').click(), export: toFile, run, back, turn: () => rotate(), dropway: dropWay, other, del: remove, res: research, pick: () => use({ t: 'pick' }), erase: () => use({ t: 'erase' }), wipetex: () => use({ t: 'tex', m: 0 }), slopes: () => { slopesOn = !slopesOn; scene.slopes(tool.t === 'hgt' && slopesOn); press(); }, area: toggleArea, ownsave: saveStamp, ownpick: () => { area = null; if (tool.t !== 'area') { before = { t: 'pick' }; use({ t: 'area' }); } press(); el.focus({ preventScroll: true }); }, dropstamp: () => { const b = $('[data-act=dropstamp]'); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = t.sure; return; } delete stamps()[tool.name]; keepStamps(); pics.delete('stamp:' + tool.name); stampCache = null; use({ t: 'pick' }); list(); }, ruler: () => { const off = tool.t === 'ruler'; use({ t: off ? 'pick' : 'ruler' }); say(off ? '' : t.rulerHint); el.focus({ preventScroll: true }); }, grid: () => { gridOn = !gridOn; scene.grid(gridOn); bar(); }, fresh: () => { snap(); const m = newMap(map.w, map.h); m.sides = map.sides; whole(m); } };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.act) ACTS[d.act]?.(); else if (d.tab) { group = d.tab; use({ t: 'pick' }); list(); }
    else if (d.asset) { const a = ASSETS[d.asset]; if (a.floors) opt.fl = a.fl ?? Math.min(opt.fl, a.floors); use({ t: 'item', a: d.asset }); } else if (d.unit) use({ t: 'unit', k: d.unit }); else if (d.tex) use({ t: 'tex', m: +d.tex }); else if (d.hgt) use({ t: 'hgt', m: d.hgt }); else if (d.layer) use(d.layer === 'road' && opt.shape === 'curve' ? { t: 'curve', kind: d.kind } : { t: 'layer', layer: d.layer, kind: d.kind }); else if (d.opt) choose(d.opt, d.v);
    else if (d.stamp !== undefined) use({ t: 'stamp', name: d.stamp, q: 0 });
    else if (d.tac) { strike = strike === d.tac ? null : d.tac; if (strike === 'gunship') { mapStrike(fight, opt.team, strike); strike = null; } press(); }
    else if (d.speed) { speed = +d.speed; SHOW.duel.speed = speed; bar(); }
    else if (d.tpl === 'citadel' || d.tpl === 'vostokgorod') fileMap(d.tpl);
    else if (d.tpl) { snap(); shut(); whole(cleanMap(({ alt: () => structuredClone(ALT_STD), v2: () => structuredClone(CLASSIC_V2), v3: () => structuredClone(CLASSIC_V3), big: bigCityMap }[d.tpl] ?? classicMap)())); limits(true); }
    else if (d.open !== undefined) { snap(); const m = cleanMap(store()[d.open]); shut(); whole(m); limits(true); }
    else if (d.drop !== undefined) { if (b.dataset.sure) { const s = store(); delete s[d.drop]; write(s); loads(); } else { b.dataset.sure = 1; b.textContent = t.sure; } }
  });
  $('.me-o').addEventListener('input', (e) => { const n = e.target.dataset.slide; if (n === 'turn') turnTo(+e.target.value); else if (n === 'zr') zoneRad(+e.target.value); else if (n === 'hw' || n === 'hy') homeSlide(n, +e.target.value); else if (n) setSlide(n, +e.target.value); });
  $('.me-o').addEventListener('change', (e) => { const n = e.target.dataset.slide; if (['turn', 'zr', 'hw', 'hy'].includes(n) && turnWas) { past.push(turnWas); if (past.length > 80) past.shift(); future.length = 0; turnWas = null; if (n === 'zr') after('units'); if (n[0] === 'h') options(); bar(); } });
  $('.me-s').addEventListener('input', (e) => { if (e.target.classList.contains('me-sn')) stampName = e.target.value; });
  $('.me-s').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.classList.contains('me-sn')) saveStamp(); });
  $('.me-o').addEventListener('change', (e) => { if (e.target.dataset.slide) el.focus({ preventScroll: true }); }); // the keys belong to the map again
  $('.me-name').addEventListener('input', (e) => { map.name = e.target.value; keep(); });
  for (const [q, k] of [['.me-w', 'w'], ['.me-h', 'h']]) $(q).addEventListener('change', (e) => { const v = sizeOf(e.target.value, LIM[k]); if (v !== map[k]) { snap(); whole(cleanMap({ ...map, [k]: v })); limits(true); } heads(); });
  el.addEventListener('keydown', (e) => {
    e.stopPropagation(); const k = e.key.toLowerCase(), typing = e.target.matches('input');
    if (act?.t === 'point') return; // while a knot is dragged the road is out of the list: no key may touch it
    if (draft.length && !typing) { // while a road is being drawn
      if (e.key === 'Escape') { dropWay(); return; }
      if (k === 'backspace' || k === 'delete' || ((e.ctrlKey || e.metaKey) && k === 'z')) { e.preventDefault(); dropWay(); return; }
    }
    if (e.key === 'Escape') { if (!$('.me-box').hidden) shut(); else if (typing) el.focus(); else if (strike) { strike = null; press(); } else if (area || tool.t === 'area') toggleArea(); else if (sel?.t === 'road') { sel = null; mark(); options(); } else if (tool.t === 'ruler' || (tool.t !== 'pick' && !on)) use({ t: 'pick' }); else if (sel) { sel = null; mark(); options(); } return; }
    if (typing) { if (e.key === 'Enter') el.focus({ preventScroll: true }); return; }
    if (e.key === 'Control' || e.key === 'Meta') { if (last && !act) hover({ ...last, ctrlKey: true }); return; } // the ghost jumps at once
    if (e.ctrlKey || e.metaKey) { if (on) return; if (k === 'z') { e.preventDefault(); (e.shiftKey ? ACTS.redo : ACTS.undo)(); } else if (k === 'y') { e.preventDefault(); ACTS.redo(); } else if (k === 's') { e.preventDefault(); save(); } return; }
    if (['w', 'a', 's', 'd', 'q', 'e', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { keys.add(k); e.preventDefault(); }
    else if (k === ' ' && !e.target.closest('button')) { e.preventDefault(); run(); } else if (k === 'g') ACTS.grid(); else if (k === 'l') ACTS.ruler(); else if (on) return; else if (k === 'b') toggleArea();
    else if ((tool.t === 'tex' || tool.t === 'hgt') && (k === '+' || k === '-')) setSlide('rad', opt.rad + (k === '+' ? 1 : -1) * (opt.rad < 200 || (opt.rad === 200 && k === '-') ? 25 : 50));
    else if (k === 'r') rotate(e.shiftKey); else if (k === 'v') other(); else if (k === 'delete' || k === 'backspace') { e.preventDefault(); remove(); }
  });
  const up = (e) => { keys.delete(e.key.toLowerCase()); if ((e.key === 'Control' || e.key === 'Meta') && last && !act) hover({ ...last, ctrlKey: false, metaKey: false }); }; addEventListener('keyup', up);
  const ndc = (e) => ({ cx: (e.clientX / innerWidth) * 2 - 1, cy: 1 - (e.clientY / innerHeight) * 2 }), free = (e) => e.target === el; let cam = null, last = null, tap = null, hold = null; // tap: a right click that has not moved yet
  /** A right click without dragging takes away what lies there: a unit, a piece, else the ground cell. */
  const zap = (e) => {
    if (tool.t === 'ruler') { rule = { a: null, b: null }; return; }
    if (tool.t === 'area') { toggleArea(); return; }
    if (draft.length) { dropWay(); return; }
    { const g = zoneAt(e); if (g?.t === 'k') { const i = map.items[sel.n], z = i.zone.p.length > AREA.knots[0] && cleanZone({ p: i.zone.p.filter((_, n) => n !== g.i) }); if (z) { snap(); i.zone = z; after('units'); } return; } } // a right click on a knot of an area takes it out
    const k = knotAt(e); if (k >= 0 && release(k)) return; // a right click on a dragged knot lets go of it
    const p = scene.at(e.clientX, e.clientY); if (!p || on || act) return;
    if (tool.t === 'tex') { const was = JSON.stringify(map); if (brushOf(0).to(...p)) { past.push(was); if (past.length > 80) past.shift(); future.length = 0; after('ground'); } return; }
    const was = JSON.stringify(map), size = opt.size, u = unitAt(e), n = u >= 0 ? -1 : itemAt(e, ...p), hit = u >= 0 ? map.units[u] : map.items[n]; let w = null;
    if (hit) { if (inArea(hit.x, hit.y)) { (u >= 0 ? map.units : map.items).splice(u >= 0 ? u : n, 1); w = u >= 0 ? 'units' : 'items'; } } // what is seen under the pointer goes first
    else { act = {}; opt.size = 1; w = wipe(e, p[0], p[1]); opt.size = size; act = null; }
    if (!w) return; past.push(was); if (past.length > 80) past.shift(); future.length = 0; sel = null; laid = -1; after(w); mark(); options(); bar(); hover(e);
  };
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('pointerdown', (e) => {
    if (!free(e)) return; el.focus({ preventScroll: true }); el.setPointerCapture(e.pointerId); const p = scene.at(e.clientX, e.clientY); want = view.d; wantH = view.h; delete view.grab;
    tap = e.button === 2 && !e.shiftKey ? { x: e.clientX, y: e.clientY } : null;
    if (e.button === 1 || (e.button === 2 && e.shiftKey)) { e.preventDefault(); cam = 'turn'; } else if (e.button === 2) { cam = 'pan'; hold = p ? { ...ndc(e), x: p[0], y: p[1], z: groundAt(p) } : null; } else if (e.button === 0 && p && !act) { begin(e, p); if (act) act.pin = p; }
  });
  el.addEventListener('pointermove', (e) => {
    last = { clientX: e.clientX, clientY: e.clientY, shiftKey: e.shiftKey, ctrlKey: e.ctrlKey, metaKey: e.metaKey, target: e.target };
    if (cam === 'turn') { view.yaw -= e.movementX * 0.006; view.pitch = Math.max(0.12, Math.min(1.52, view.pitch + e.movementY * 0.005)); return; }
    if (cam === 'pan') { if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 6) return; /* still a click: the picture stands still */ tap = null; if (hold) view.grab = Object.assign(hold, ndc(e)); return; }
    if (!free(e) && !act) { scene.ghost(null, []); reach(null); if (tool.t === 'tex') aim = null; return; }
    let q = null;
    if (act) { const p = scene.at(e.clientX, e.clientY); if (p) drag(e, (q = straight(e, p))); if (act?.t === 'move' || act?.t === 'pan' || act?.t === 'point' || act?.t === 'zone' || act?.t === 'home') return; }
    hover(e, q);
  });
  for (const ev of ['pointerup', 'pointercancel']) el.addEventListener(ev, (e) => { if (tap && ev === 'pointerup' && e.button === 2 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 6) zap({ clientX: tap.x, clientY: tap.y, target: e.target }); tap = null; if (cam) { cam = null; delete view.grab; } end(); });
  el.addEventListener('wheel', (e) => { if (!free(e)) return; e.preventDefault(); const p = scene.at(e.clientX, e.clientY); const out = e.deltaY > 0; want = Math.max(120, Math.min(view.max, want * (out ? 1.16 : 0.86))); wantH = out ? wantH / 1.16 : p ? groundAt(p) + (wantH - groundAt(p)) * 0.86 : wantH; if (p && !cam && act?.t !== 'pan') view.grab = { ...ndc(e), x: p[0], y: p[1], z: groundAt(p), wheel: true }; }, { passive: false });

  dressEditor(el, t);
  document.body.append(el); document.body.classList.add('stage');
  limits(true); heads(); tabs(); options(); list(); stand(); bar(); step(); el.focus({ preventScroll: true });
  if (typeof window !== 'undefined') window.__mapEditor = { get map() { return map; }, set map(m) { whole(cleanMap(m)); limits(true); }, get fight() { return fight; }, view, scene, look(o) { Object.assign(view, o); want = view.d; wantH = view.h; } }; // for developers and tests
}
