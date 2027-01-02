import { statTag, initStatHint } from './stat-icons.js';
import { sceneUrl, tallUrl, priceK } from './hotbar.js';
import { cardName } from './rt-cards.js';
import { UNITS } from './sim.js';
import { metres } from './metres.js';
// unit-stats.js - the window of a clicked unit, docked bottom left next to the minimap (the order bar makes room): its 3D model, its values,
// the upgrades and researches that work on it, and its buttons.
let makeModel = null, modelOf = () => null;
/** game.js hands over the 3D preview (card-model.js), so that this file also loads without three.js (tests). */
export function setUnitModel(create, of) { makeModel = create; modelOf = of; }
const T = {
  de: { hp: 'Leben', armor: 'Panzerung', pen: 'Durchschlag', range: 'Reichweite', dmg: 'Schaden', shot: 'Schaden pro Schuss', kills: 'Abschüsse', life: 'Lebenszeit', level: 'Stufe', boosts: 'Upgrades & Forschung', none: 'Noch nichts wirksam', runs: 'wird erforscht,', shards: 'Diamantensplitter', owed: 'Abgeliefert, noch zu kassieren', stays: 'bleibt stehen', raze: 'Abreißen', leave: 'Stellung verlassen', up: (n) => `Ausbauen auf Stufe ${n}`, follow: 'Folgen', boss: 'Versteck besetzen', spawnOff: 'Als Spawn-Punkt wählen', spawnOn: 'Spawn-Punkt (aktiv)', baseOff: 'Aus der Basis spawnen', baseOn: 'Spawn an der Basis (aktiv)', setup: 'Hier aufbauen', pack: 'Abbauen' },
  en: { hp: 'Health', armor: 'Armor', pen: 'Penetration', range: 'Range', dmg: 'Damage dealt', shot: 'Damage per shot', kills: 'Kills', life: 'Time left', level: 'Level', boosts: 'Upgrades & research', none: 'Nothing active yet', runs: 'being researched,', shards: 'Diamond shards', owed: 'Delivered, still to collect', stays: 'stays', raze: 'Tear down', leave: 'Leave position', up: (n) => `Upgrade to level ${n}`, follow: 'Follow', boss: 'Occupy a hideout', spawnOff: 'Use as spawn point', spawnOn: 'Spawn point (active)', baseOff: 'Spawn at the base', baseOn: 'Spawning at the base (active)', setup: 'Set up here', pack: 'Pack up' },
};
let box = null, parts = null, model = null, shown = '', onLeave = null, onRaze = null, razeId = null, onFollow = null, onSpawn = null, onUp = null, onBoss = null, onTruck = null, onFocus = null;
const CAM = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.5a2 2 0 0 1 2-2h2.2l1.4-2h6.8l1.4 2H19a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="12.5" r="3.6"/></svg>';
export const CAMERA_ICON = CAM;

/** Without a lifetime (the new "Classic", type-levels.js typeInfo) the ring shows the level of the unit's type, a third for each. */
const rankRing = (r, t) => `<div class="ub-ring ub-lv" style="--deg:${r.lv * 120}deg" role="img" aria-label="${t.level} ${r.lv}"><b><i>${t.level}</i>${r.lv}</b></div>`;

let rename = null;
/** Short words for the narrow column, so that nearly every number keeps to one line and can be large. */
const SHORT = { dmg: ['Schaden', 'Damage'], speed: ['Tempo', 'Speed'] };
const LONG = { 'Schaden pro Schuss': 'dmg', 'Damage per shot': 'dmg', Bewegungstempo: 'speed', 'Move speed': 'speed' };
function shortRow(r, de) {
  const s = r.querySelector('span'), b = r.querySelector('b'), text = s.lastChild, k = LONG[text.textContent.trim()];
  text.textContent = k ? SHORT[k][de ? 0 : 1] : text.textContent.split(', ')[0];
  if (r.dataset.i === 'ground' || b.textContent.length > 30) b.textContent = b.textContent.replace(/^nur Bodeneinheiten$/, 'nur Boden').replace(/^ground units only$/, 'ground only').replace(/^Boden und Luft/, 'Boden + Luft').replace(/^ground and air/, 'ground + air').replace(/^(.{12,}?),.*$/, '$1');
}
/** The only units and buildings whose description the window keeps: what they do is not in their numbers (Bene 27.12.2026). Strikes and strategies keep theirs, too. */
const EXPLAIN = new Set(['wire', 'bag', 'hes', 'camp', 'tun', 'tex']);
const explained = (info) => (UNITS[info.card] || info.site ? EXPLAIN.has(info.card) : !info.unit);
/** Letters never get smaller than they can be read: what still does not fit makes the window higher, upwards over the field (new Classic, Bene 01.01.2027: everything at a glance, no scrolling). Each kind of content remembers its height. */
const room = { card: 0, sheet: 0, menu: 0, unit: 0 };
let tallNow = 0;
function tall(h) { if (h !== tallNow) { tallNow = h; if (h) box.style.setProperty('height', h + 'px', 'important'); else box.style.removeProperty('height'); } }
function grow(kind, over) { room[kind] = over > 0 && document.body.classList.contains('cu') ? Math.ceil(box.offsetHeight + over + 2) : 0; tall(room[kind]); }
/** An amount and its sign stay in one line. */
const whole = (html) => html.replace(/ ([$%])/g, '\u00a0$1');
/** A card of the order bar under the mouse (new Classic): on the left the model or its picture over the full height, on the right the numbers of the card one below the other, as large as they fit (Bene 26.12.2026).
 *  Units show nothing else; the other cards keep their explanation under the numbers, a strike has no numbers at all. */
function cardView(info) {
  const d = document.createElement('div'); d.innerHTML = info.html;
  for (const r of d.querySelectorAll('.ct-row[data-i=chips]')) r.remove(); // the microchips stand on the card itself (Bene 27.12.2026)
  if (!info.build) for (const r of d.querySelectorAll('.ct-row')) shortRow(r, info.lang === 'de');
  for (const r of d.querySelectorAll('.ct-row')) r.classList.toggle('ct-wide', r.textContent.replace(/\s+/g, ' ').trim().length > 19), r.classList.toggle('ct-keep', (r.querySelector('b')?.textContent.length ?? 0) <= 14); // too long for half a line: a line of its own, and its value may go on in the next (classic-bar.css; Bene 01.01.2027: nothing is cut off)
  box.classList.toggle('site', !!info.site); box.classList.toggle('bare', !d.querySelector('.ct-row')); // a building: its model over the whole width, the numbers under it (Bene 27.12.2026)
  fill(parts.head, `<div class="ub-name">${d.querySelector('.ct-name')?.innerHTML ?? ''}</div>`);
  const all = (q) => [...d.querySelectorAll(q)].map((e) => e.outerHTML).join(''), html = whole(`<div class="ub-col">${all('.mi-who,.ct-row')}${explained(info) ? all('.ct-desc,.ct-note') : ''}</div>`), fresh = parts.stats._h !== html;
  fill(parts.stats, html);
  for (const k of ['time', 'boosts', 'actions']) fill(parts[k], '');
  parts.model.parentElement.title = '';
  if (box.hidden !== false || !document.body.classList.contains('ub-open')) { box.hidden = false; open(true); }
  if (!fresh) tall(room.card);
  else { tall(0); const c = parts.stats.firstChild; for (let px = 18; px > 10; px -= 0.5) { c.style.fontSize = px + 'px'; if (c.scrollHeight <= c.clientHeight && c.scrollWidth <= c.clientWidth) break; } grow('card', c.scrollHeight - c.clientHeight); }
  showModel(info.model, info.site ? (d.querySelector('.ct-row') ? 'site' : 'full') : true);
  if (!info.model) parts.model.style.backgroundImage = `url(${info.img ?? sceneUrl(info.card === 'gun' ? 'mor' : info.card /* the base artillery is a howitzer */, info.faction)})`;
}
/** A sheet of numbers over the whole window (money-info.js): as large as the rows fit (info.min: never smaller, the window grows instead). It changes several times a second, so the size is only looked for when a row comes or goes. */
let sheetRows = '';
function sheetView(info) {
  fill(parts.head, `<div class="ub-name">${esc(info.title)}</div>${info.note ? `<b class="ub-note">${esc(info.note)}</b>` : ''}`);
  for (const k of ['time', 'boosts', 'actions']) fill(parts[k], '');
  fill(parts.stats, `<div class="ub-col"${sheetRows ? ` style="font-size:${sheetRows.split('|')[1]}px"` : ''}>${whole(info.sheet)}</div>`);
  if (box.hidden !== false || !document.body.classList.contains('ub-open')) { box.hidden = false; open(true); }
  tall(room.sheet);
  const c = parts.stats.firstChild, key = () => `${info.card === 'sit' ? info.title : info.min ?? ''}${c.children.length}/${c.clientHeight}`, n = key();
  if (sheetRows.split('|')[0] !== n || c.scrollHeight > c.clientHeight) { tall(0); let px = 21; for (; px > (info.min ?? (info.card === 'sit' ? 15.5 : 10.5)) /* a situation card is read in the middle of a match: rather a higher window than small letters (Bene 02.01.2027) */; px -= 0.5) { c.style.fontSize = px + 'px'; if (c.scrollHeight <= c.clientHeight && c.scrollWidth <= c.clientWidth && ![...c.querySelectorAll('.ct-row>span')].some((e) => e.scrollWidth > e.clientWidth)) break; } grow('sheet', c.scrollHeight - c.clientHeight); sheetRows = `${key()}|${px}`; }
  showModel(null);
}
/** A menu inside the window (new Classic, Bene 27.12.2026): the upgrades of a house and the buildings of the yard. info.menu: which one, info.act(event): a click on something with data-act, info.morph(el, html): changes only what differs. */
let onAct = null, menuFit = '';
function menuView(info) {
  fill(parts.head, `<div class="ub-name">${info.title}</div><button type="button" class="ub-x" data-act="close" aria-label="${info.lang === 'de' ? 'Schließen' : 'Close'}">×</button>`);
  for (const k of ['time', 'boosts', 'actions']) fill(parts[k], '');
  const el = parts.stats, html = whole(`<div class="im im-${info.menu}">${info.html}</div>`);
  if (el._h !== html) { info.morph(el, html); el._h = html; }
  if (box.hidden !== false || !document.body.classList.contains('ub-open')) { box.hidden = false; open(true); }
  tall(room.menu);
  const c = el.firstChild, key = () => `${info.menu}|${c.querySelectorAll('*').length}|${c.textContent.length >> 4}|${el.clientHeight}`, n = key();
  if (menuFit !== n) { // everything is readable without scrolling: in one column or in two, whichever leaves the larger letters
    tall(0);
    const best = (two) => { el.classList.toggle('im2', two); let f = 1; for (; f > 0.72; f -= 0.03) { el.style.setProperty('--imf', f.toFixed(2)); if (c.scrollHeight <= el.clientHeight && c.scrollWidth <= el.clientWidth) break; } return f * 1000 - Math.max(0, c.scrollHeight - el.clientHeight); };
    const one = best(false); if (one < 940 && best(true) <= one) best(false);
    grow('menu', c.scrollHeight - el.clientHeight); menuFit = key();
  }
  showModel(null);
}
/** The upgrades of a chosen unit flow one behind the other and get smaller until all of them stand there (Bene 01.01.2027: no scrolling); only looked for when the words or the room change. */
let boostFit = '';
function fitBoosts() {
  tall(room.unit);
  const el = parts.boosts, ul = el.querySelector('ul');
  const n = `${ul ? el._h.replace(/\d+ s</g, '<') : ''}|${parts.actions.offsetHeight}|${parts.stats.scrollHeight}`; if (n === boostFit) return; boostFit = n; tall(0);
  const over = () => parts.head.offsetHeight + parts.stats.scrollHeight + (ul ? ul.offsetHeight + 4 : el.scrollHeight) + parts.actions.offsetHeight + 14 - box.clientHeight;
  for (let px = 12; px >= 10; px -= 0.5) { el.style.setProperty('--bf', px + 'px'); if (!ul || over() <= 0) break; }
  grow('unit', over());
}
/** The turning 3D preview in the window; nothing when the thing has no model. */
function showModel(m, tall = false) { // tall: the hovered card, the model has the whole height of the window
  const cu = typeof document !== 'undefined' && document.body.classList.contains('cu'); // the new Classic: a narrow upright field (classic-bar.css)
  const want = m ? `${m.key}|${m.fac ?? ''}|${m.level}|${m.foe}|${tall}|${cu}` : '';
  if (!want && model) model.canvas.hidden = true;
  if (want === shown) { if (want && model) model.canvas.hidden = false; return; }
  shown = want;
  if (m && makeModel && modelOf(m.key)) { model ??= makeModel({ w: 176, h: 148, idle: true }); model.size(...(cu ? [123, 192] /* the field of 82 x 128 in classic-bar.css, half as large again: the band is enlarged on a big screen */ : tall === 'site' ? [370, 154] : tall === 'full' ? [370, 294] : tall ? [172, 296] : [176, 148])); if (!model.canvas.isConnected) parts.model.append(model.canvas); model.canvas.hidden = !model.show(m.key, m.fac, m.level, m.foe); }
  else if (model) model.canvas.hidden = true;
}
const PIC = { mgx: 'mg', tux: 'tun' }; // no card of their own: the picture of the nearest one
/** Several chosen units (the new Classic): a tile per type with its picture, how many, and the health they have left together. */
function groupView({ group, faction, lang }) {
  const n = group.reduce((s, g) => s + g.n, 0);
  onFocus = null;
  fill(parts.head, `<div class="ub-name">${n} ${lang === 'de' ? 'Einheiten' : 'units'}</div>`);
  for (const k of ['time', 'stats', 'actions']) fill(parts[k], '');
  fill(parts.boosts, `<div class="ub-tiles" style="--tc:${group.length > 8 ? 5 : 4};--tr:${Math.ceil(group.length / (group.length > 8 ? 5 : 4))}">${group.map((g) => `<div class="ub-tile${tallUrl(PIC[g.key] ?? g.key, faction) ? ' tall' : ''}" title="${esc(cardName(g.key, lang))}"><i style="background-image:url(${tallUrl(PIC[g.key] ?? g.key, faction) ?? sceneUrl(PIC[g.key] ?? g.key, faction)})"></i><b>${g.n}×</b><span>${esc(cardName(g.key, lang))}</span><u><s></s></u></div>`).join('')}</div>`);
  parts.boosts.querySelectorAll('.ub-tile s').forEach((e, i) => { const w = Math.round((100 * group[i].hp) / (group[i].mh || 1)) + '%'; if (e.style.width !== w) e.style.width = w; });
  if (box.hidden || !document.body.classList.contains('ub-open')) { box.hidden = false; open(true); }
  if (shown) { model?.hide(); shown = ''; }
  const rows = Math.ceil(group.length / (group.length > 8 ? 5 : 4)); tall(0); if (rows > 2 && document.body.classList.contains('cu')) tall(box.offsetHeight + (rows - 2) * 48);
}
const esc = (x) => String(x).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
/** A section is only rewritten when it changed: the canvas of the model stays where it is and buttons keep their clicks. */
function fill(el, html) { if (el._h !== html) { el.innerHTML = html; el._h = html; } }
function open(on) { document.body.classList.toggle('ub-open', on); if (!on) { model?.hide(); shown = ''; } }
/** info: { model: { key, fac, level, foe }, boosts: unit-boosts.js or null (an enemy: not shown), name, id, raze (price back in $ when the unit is an own emplacement that may be torn down, else undefined), hp, mh (health now and at most), range, min (minimum range, 0 = none), dmg, kills, left, total (seconds; left null = never expires), lang } or null to close. */
export function unitStats(info, razeFn, followFn, spawnFn, upFn, bossFn, leaveFn, truckFn) { // info.leave: a man behind sandbags or HESCO, he can be sent on
  onAct = info?.act || null; onFocus = info?.focus || null; onLeave = leaveFn || null; onTruck = truckFn || null; rename = info?.rename || null; // rename(line): opens the field over the name line
  onUp = upFn || null; onBoss = bossFn || null; onRaze = razeFn || null; onFollow = followFn || null; onSpawn = spawnFn || null; razeId = info ? info.id : null;
  if (!info) { if (box && !box.hidden) { box.hidden = true; open(false); } return; }
  if (!box) {
    box = document.createElement('div'); box.id = 'unitbox'; document.body.append(box); initStatHint();
    box.innerHTML = '<div class="ub-head"></div><div class="ub-main"><div class="ub-view"><div class="ub-model"></div><div class="ub-time"></div></div><div class="ub-stats"></div></div><div class="ub-boosts"></div><div class="ub-actions"></div>';
    parts = Object.fromEntries(['head', 'model', 'time', 'stats', 'boosts', 'actions'].map((k) => [k, box.querySelector('.ub-' + k)]));
    box.addEventListener('click', (e) => { if (onAct && e.target.closest?.('[data-act]')) { onAct(e); return; } if (e.target.closest?.('.ub-view')) onFocus?.(); if (e.target.closest?.('[data-ren]')) rename?.(e.target.closest('.ub-name')); if (e.target.closest?.('[data-leave]') && onLeave && razeId != null) onLeave(razeId); const tk = e.target.closest?.('[data-truck]'); if (tk && onTruck && razeId != null) onTruck(razeId, tk.dataset.truck === 'setup'); if (e.target.closest?.('[data-boss]') && onBoss) onBoss(); if (e.target.closest?.('[data-follow]') && onFollow && razeId != null) onFollow(razeId); if (e.target.closest?.('[data-raze]') && onRaze && razeId != null) onRaze(razeId); if (e.target.closest?.('[data-up]:not([disabled])') && onUp && razeId != null) onUp(razeId); if (e.target.closest?.('[data-spawn="off"]') && onSpawn && razeId != null) onSpawn(razeId); if (e.target.closest?.('[data-spawn="base"]') && onSpawn) onSpawn(-1); });
  }
  box.classList.toggle('empty', !!info.empty); box.classList.toggle('multi', !!info.group); box.classList.toggle('card', !!info.card);
  if (!info.site) box.classList.remove('site');
  if (parts.model.style.backgroundImage && !info.img) parts.model.style.backgroundImage = '';
  box.classList.toggle('sheet', !!info.sheet);
  box.classList.toggle('menu', !!info.menu);
  if (info.menu) { menuView(info); return; }
  if (info.sheet) { sheetView(info); return; }
  if (info.card) { cardView(info); return; }
  if (info.group) { groupView(info); return; }
  if (info.empty) { tall(0); // only the frame, with its headline bar (Bene 27.12.2026: the bar never goes away, without a word in it)
    fill(parts.head, '<div class="ub-name">&nbsp;</div>');
    for (const k of ['time', 'stats', 'boosts', 'actions']) fill(parts[k], '');
    if (box.hidden || document.body.classList.contains('ub-open')) { box.hidden = false; open(false); }
    if (model) model.canvas.hidden = true;
    parts.model.parentElement.title = '';
    return;
  }
  const L = info.lang === 'de' ? 'de' : 'en', t = T[L], num = (n) => Math.round(n).toLocaleString(info.lang === 'de' ? 'de-DE' : 'en-US');
  const timed = info.left != null, secs = timed ? Math.max(0, Math.ceil(info.left)) : 0, deg = timed ? Math.round(360 * Math.max(0, info.left / info.total)) : 360;
  fill(parts.head, `<div class="ub-name">${info.name}${info.rename ? `<button type="button" class="ub-ren" data-ren="1" title="${info.lang === 'de' ? 'Umbenennen' : 'Rename'}" aria-label="${info.lang === 'de' ? 'Umbenennen' : 'Rename'}">✎</button>` : ''}</div>`);
  fill(parts.time, info.rank ? rankRing(info.rank, t) : `<div class="ub-ring" style="--deg:${deg}deg" role="img" aria-label="${t.life}: ${timed ? secs + ' s' : t.stays}"><b>${timed ? secs + ' s' : '∞'}</b></div>`);
  fill(parts.stats, `<div class="ub-rows"><div><span>${statTag('hp', L, t.hp)}</span><b data-k="hp">${num(Math.min(Math.ceil(Math.max(0, info.hp) - 1e-6), Math.round(info.mh)))} / ${num(info.mh)}</b></div><div><span>${statTag('armor', L, t.armor)}</span><b data-k="armor">${num(info.armor || 0)}</b></div><div><span>${statTag('pen', L, t.pen)}</span><b data-k="pen">${num(info.pen || 0)}</b></div><div><span>${statTag('range', L, t.range)}</span><b data-k="range">${info.min ? `${metres(info.min, L, true)}–` : ''}${metres(info.range, L)}</b></div><div><span>${statTag('dmg', L, t.dmg)}</span><b data-k="dmg">${num(info.dmg)}</b></div><div><span>${statTag('kills', L, t.kills)}</span><b data-k="kills">${num(info.kills)}</b></div></div>` +
    (info.shards ? `<div class="ub-rows"><div><span>${info.owed ? t.owed : t.shards}</span><b data-k="shards">${info.shards} · ${num(info.shards * (info.shardValue || 10000))} $</b></div></div>` : ''));
  fill(parts.boosts, info.boosts ? `<h4>${t.boosts}</h4>` + (info.boosts.length ? `<ul>${info.boosts.map((b) => `<li class="ub-b-${b.kind}${b.left !== undefined ? ' run' : ''}"><b>${esc(b.name)}${b.left !== undefined ? `<i>${t.runs} ${b.left} s</i>` : ''}</b>${b.lines.map((x) => `<span>${esc(x)}</span>`).join('')}</li>`).join('')}</ul>` : `<p>${t.none}</p>`) : '');
  fill(parts.actions, (info.boss ? `<button type="button" class="ub-follow ub-up" data-boss="1"><span>${info.bossLabel || t.boss}</span></button>` : '') +
    (info.leave ? `<button type="button" class="ub-follow ub-up" data-leave="1"><span>${t.leave}</span></button>` : '') +
    (info.truck ? `<button type="button" class="ub-follow ub-up" data-truck="${info.truck}"><span>${t[info.truck]}</span></button>` : '') +
    (info.follow ? `<button type="button" class="ub-follow" data-follow="1">${CAM}<span>${t.follow}</span></button>` : '') +
    (info.spawn ? `<button type="button" class="ub-follow${info.spawn === 'on' ? ' on' : ''}" data-spawn="${info.spawn}"${info.spawn === 'on' ? ' disabled' : ''}><span>${info.spawn === 'on' ? t.spawnOn : t.spawnOff}</span></button><button type="button" class="ub-follow${info.base ? ' on' : ''}" data-spawn="${info.base ? 'baseon' : 'base'}"${info.base ? ' disabled' : ''}><span>${info.base ? t.baseOn : t.baseOff}</span></button>` : '') +
    (info.up ? `<button type="button" class="ub-follow ub-up" data-up="1"${info.up.can ? '' : ' disabled'}><span>${t.up(info.up.to)} · ${priceK(info.up.cost, info.lang)} $</span></button>` : '') +
    (info.up?.gain ? `<div class="ub-rows">${info.up.gain.map(([k, a, b]) => `<div><span>${k === 'd' ? t.shot : t.range}</span><b>${k === 'd' ? num(a) : metres(a, L)} → ${k === 'd' ? num(b) : metres(b, L)}</b></div>`).join('')}</div>` : '') +
    (info.raze !== undefined ? `<button type="button" class="ub-raze" data-raze="1">${t.raze} · +${num(info.raze)} $</button>` : ''));
  parts.actions.classList.toggle('ub-many', parts.actions.querySelectorAll('button').length > 1);
  parts.model.parentElement.title = info.lang === 'de' ? 'Kamera auf die Einheit' : 'Centre the camera on the unit';
  if (box.hidden !== false || !document.body.classList.contains('ub-open')) { box.hidden = false; open(true); }
  fitBoosts();
  showModel(info.model);
}
