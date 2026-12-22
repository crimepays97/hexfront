// hotkeys.js - own key bindings for the cards of the bottom bars (Bene 22.12.2026): the store with presets per faction, the mapper in the options window and
// the keys in a match. A key on a card does what a click on it does (Shift: five units, Alt: one back); a key on a category opens it, then 1-9 pick the card.
import { UNIT_CARDS, FORT_CARDS, TIER, unitOpen, fortOpen, tacOpen, cardName } from './rt-cards.js';
import { LOGO } from './faction-logos.js';
const TRASH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 3h4M6 7l1 14h10l1-14M10 11v6M14 11v6"/></svg>';
import { sceneUrl } from './hotbar.js';
import { BUILDINGS, yardText } from './yard.js';
import { ui2Tab, ui2Active } from './ui2.js';

export const KEY_STORE = 'wf_keys';
export const FACS = [['aegis', 'Terra Firma'], ['cartel', 'La Familia'], ['krasny', 'Krasny Vektor'], ['freedom', 'Nunca Voltar']];
/** The bars in the order of their tabs in a match (ui2.js TABS): category, the element that holds it. */
export const CATS = [['units', 'hotbar'], ['build', 'yardbar'], ['forts', 'fortbar'], ['tac', 'tacbar']];
const TACS = ['strike', 'emp', 'gunship', 'nuke'];
/** What the game does with a key by itself. Every key can be bound (Bene 23.12.2026): the player's binding goes first, the mapper only says what it replaces.
 *  Only Esc stays free (it cancels) and Shift/Ctrl/Alt (Shift: five, Alt: one back). */
const GAME_KEYS = { KeyW: 'cam', KeyA: 'cam', KeyS: 'cam', KeyD: 'cam', KeyQ: 'cam', KeyE: 'cam', KeyR: 'cam', KeyF: 'cam', Home: 'cam', ArrowLeft: 'cam', ArrowRight: 'cam', ArrowUp: 'cam', ArrowDown: 'cam', Digit1: 'mode', Digit2: 'mode', Digit3: 'mode', KeyP: 'pause', KeyC: 'chat' };
const MODS = /^(Shift|Control|Alt|Meta|OS)/;

const T = {
  de: { cat: { units: 'Einheiten', build: 'Gebäude', forts: 'Befestigungen', tac: 'Taktik' }, std: 'Standard', preset: 'Preset', neu: 'Neu', del: 'Löschen', name: 'Name', reset: 'Alle Tasten leeren', key: 'Taste', none: 'keine', record: 'Taste zuweisen', press: 'Jetzt eine Taste drücken … (Esc bricht ab)', remove: 'Taste entfernen', pick: 'Klick auf eine Kategorie oder Karte, dann eine Taste zuweisen.', instead: (k, w) => `${k} steuert sonst ${w}; jetzt gilt deine Belegung.`, game: { cam: 'die Kamera', mode: 'die Strategie-Modi', pause: 'die Pause', chat: 'die Konsole' }, taken: (n, k) => `${k} war auf „${n}“ und liegt jetzt hier.`, saved: 'Änderungen werden sofort gespeichert.', help: 'Im Spiel: Taste = bestellen oder auswählen · Shift = 5 · Alt = 1 zurück · Kategorie-Taste, dann die Ziffer oder der Buchstabe auf der Karte.' },
  en: { cat: { units: 'Units', build: 'Buildings', forts: 'Fortifications', tac: 'Tactics' }, std: 'Default', preset: 'Preset', neu: 'New', del: 'Delete', name: 'Name', reset: 'Clear all keys', key: 'Key', none: 'none', record: 'Assign key', press: 'Press a key now … (Esc cancels)', remove: 'Remove key', pick: 'Click a category or a card, then assign a key.', instead: (k, w) => `${k} otherwise controls ${w}; your binding applies now.`, game: { cam: 'the camera', mode: 'the strategy modes', pause: 'pause', chat: 'the console' }, taken: (n, k) => `${k} was on “${n}” and is here now.`, saved: 'Changes are saved at once.', help: 'In a match: key = order or select · Shift = 5 · Alt = 1 back · category key, then the digit or letter on the card.' },
};
const lang = () => (document.documentElement.lang === 'en' ? 'en' : 'de');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- store ----------
export function loadKeys() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY_STORE) || 'null'); } catch (e) {}
  if (!s || typeof s !== 'object') s = {};
  s.presets ??= {}; s.active ??= {};
  return s;
}
const save = (s) => { try { localStorage.setItem(KEY_STORE, JSON.stringify(s)); } catch (e) {} };
/** The presets of a faction (at least one) and the one in use. */
export function presetsOf(s, fac) {
  const list = (s.presets[fac] ??= []);
  if (!list.length) list.push({ id: 'p1', name: '', map: {} });
  return { list, cur: list.find((p) => p.id === s.active[fac]) ?? list[0] };
}
/** Puts `code` on `id`; a key stands on one thing only. Returns the id that lost it, or null. */
export function bind(map, id, code) {
  const old = Object.keys(map).find((k) => k !== id && map[k] === code) ?? null;
  if (old) delete map[old];
  map[id] = code;
  return old;
}
/** `names`: what was printed on the key when it was bound (a German Z has the code KeyY). */
export const keyName = (code, names) => (!code ? '' : (!code.startsWith('Numpad') && names?.[code]) || code.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num ').replace(/^Arrow/, '').replace('Space', '␣').replace(/^(Comma|Period|Minus)$/, (m) => ({ Comma: ',', Period: '.', Minus: '-' }[m])));

/** The cards of a faction, per category, as ids "u:kol", "b:oil", "f:mg", "t:emp". */
export function cardsOf(fac, cat) {
  if (cat === 'units') return UNIT_CARDS.filter((k) => k !== 'bos' && unitOpen(k, fac)).sort((a, b) => TIER[a] - TIER[b]).map((k) => 'u:' + k);
  if (cat === 'forts') return FORT_CARDS.filter((k) => fortOpen(k, fac)).map((k) => 'f:' + k);
  if (cat === 'tac') return TACS.filter((k) => tacOpen(k, fac)).map((k) => 't:' + k);
  const b = BUILDINGS.filter((k) => (k !== 'meth' || fac === 'cartel') && (k !== 'chip' || fac === 'aegis') && (k !== 'silo' || fac === 'aegis' || fac === 'krasny'));
  return [...(fac === 'cartel' ? [] : ['b:worker']), ...b.map((k) => 'b:' + k)];
}
export function labelOf(id, l = lang()) {
  const [kind, k] = id.split(':');
  if (kind === 'c') return T[l].cat[k];
  if (kind === 'b') return yardText(l)[k] ?? k;
  return cardName(k, l).replace(/­/g, '');
}
const artOf = (id, fac) => sceneUrl(id.slice(2), fac);

// ---------- the mapper ----------
const M = { fac: 'aegis', sel: null, rec: false, note: '', host: null };

export function mountMapper(host) {
  M.host = host; M.rec = false; M.note = '';
  if (!host.dataset.wired) {
    host.dataset.wired = '1';
    host.addEventListener('click', (e) => {
      const b = e.target.closest('[data-k]'); if (!b) return;
      const s = loadKeys(), { list, cur } = presetsOf(s, M.fac), k = b.dataset.k, v = b.dataset.v;
      M.note = ''; M.rec = false;
      if (k === 'fac') { M.fac = v; M.sel = null; }
      else if (k === 'sel') { M.sel = v; M.rec = true; }
      else if (k === 'rec') M.rec = !!M.sel;
      else if (k === 'remove') { delete cur.map[M.sel]; save(s); }
      else if (k === 'reset') { cur.map = {}; save(s); }
      else if (k === 'new') { const id = 'p' + (1 + Math.max(0, ...list.map((p) => +p.id.slice(1) || 0))); list.push({ id, name: '', map: { ...cur.map } }); s.active[M.fac] = id; save(s); }
      else if (k === 'del' && list.length > 1) { list.splice(list.indexOf(cur), 1); s.active[M.fac] = list[0].id; save(s); }
      paint();
    });
    host.addEventListener('change', (e) => {
      const s = loadKeys(), { cur } = presetsOf(s, M.fac);
      if (e.target.dataset.k === 'preset') { s.active[M.fac] = e.target.value; save(s); }
      else if (e.target.dataset.k === 'name') { cur.name = e.target.value.trim().slice(0, 24); save(s); }
      else return;
      paint();
    });
  }
  paint();
}

/** A key while the key tab is open: true if the mapper took it. */
export function mapperKey(e) {
  if (!M.rec || !M.sel || MODS.test(e.code)) return false;
  e.preventDefault();
  if (e.code !== 'Escape') {
    const l = lang(), s = loadKeys(), { cur } = presetsOf(s, M.fac);
    if (e.key?.length === 1 && e.key !== ' ') (s.names ??= {})[e.code] = e.key.toUpperCase();
    const old = bind(cur.map, M.sel, e.code); save(s);
    const k = keyName(e.code, s.names), use = GAME_KEYS[e.code];
    M.note = [old ? T[l].taken(labelOf(old), k) : '', use ? T[l].instead(k, T[l].game[use]) : ''].filter(Boolean).join(' ');
  }
  M.rec = false; paint();
  return true;
}

function paint() {
  const t = T[lang()], s = loadKeys(), { list, cur } = presetsOf(s, M.fac), map = cur.map;
  const badge = (id) => (map[id] ? `<kbd>${esc(keyName(map[id], s.names))}</kbd>` : '');
  const pname = (p, i) => p.name || (i ? `${t.preset} ${i + 1}` : t.std);
  const card = (id) => `<button type="button" class="km-card${M.sel === id ? ' on' : ''}" data-k="sel" data-v="${id}" title="${esc(labelOf(id))}" style="background-image:url(${artOf(id, M.fac)})">${badge(id)}<span>${esc(labelOf(id))}</span></button>`;
  const bar = ([cat]) => `<div class="km-bar"><button type="button" class="km-cat${M.sel === 'c:' + cat ? ' on' : ''}" data-k="sel" data-v="c:${cat}">${esc(t.cat[cat])}${badge('c:' + cat)}</button><div class="km-row">${cardsOf(M.fac, cat).map(card).join('')}</div></div>`;
  M.host.innerHTML =
    `<div class="km-top"><div class="km-facs">${FACS.map(([f, n]) => `<button type="button" data-k="fac" data-v="${f}" aria-pressed="${f === M.fac}" aria-label="${n}" title="${n}"><svg viewBox="0 0 128 128" aria-hidden="true">${LOGO[f]}</svg></button>`).join('')}</div>` +
    `<div class="km-pre"><select data-k="preset" aria-label="${t.preset}">${list.map((p, i) => `<option value="${p.id}"${p === cur ? ' selected' : ''}>${esc(pname(p, i))}</option>`).join('')}</select>` +
    `<input data-k="name" type="text" maxlength="24" placeholder="${t.name}" value="${esc(cur.name)}"><button type="button" class="ow-btn" data-k="new">${t.neu}</button>` +
    `<button type="button" class="ow-btn" data-k="del"${list.length > 1 ? '' : ' disabled'}>${t.del}</button><button type="button" class="ow-btn km-trash" data-k="reset" aria-label="${t.reset}" title="${t.reset}">${TRASH}</button></div></div>` +
    `<div class="km-set${M.rec ? ' rec' : ''}" aria-live="polite">` + (M.sel
      ? `<b>${esc(labelOf(M.sel))}</b><span>${t.key}: <kbd>${esc(keyName(map[M.sel], s.names) || t.none)}</kbd></span><button type="button" class="ow-btn" data-k="rec">${M.rec ? t.press : t.record}</button><button type="button" class="ow-btn" data-k="remove"${map[M.sel] ? '' : ' disabled'}>${t.remove}</button>`
      : `<span>${t.pick}</span>`) + (M.note ? `<em>${esc(M.note)}</em>` : '') + '</div>' +
    `<div class="km-hud">${CATS.map(bar).join('')}</div>`;
}

// ---------- in a match ----------
/** After a category key: the keys for its 1st to 14th card (the labels are the counter style hk-pick in options.css). */
const PICK = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((d) => 'Digit' + d).concat('KeyT', 'KeyU', 'KeyI', 'KeyO');
let ctx = null, armed = null, armT = 0;
const disarm = () => { armed = null; clearTimeout(armT); delete document.body.dataset.hkArm; };
const current = () => presetsOf(loadKeys(), ctx.faction() ?? 'aegis').cur.map;
const elOf = (id) => { const [kind, k] = id.split(':'), bar = { u: 'hotbar', b: 'yardbar', f: 'fortbar', t: 'tacbar' }[kind]; return document.querySelector(`#${bar} [${kind === 'b' ? 'data-build' : 'data-card'}="${k}"]`) ?? (kind === 'b' ? document.querySelector(`#hotbar [data-build="${k}"]`) : null); }; // the worker card stands at the front of the units bar
const reveal = (cat) => { if (ui2Active()) ui2Tab(CATS.findIndex((c) => c[0] === cat)); };
const catOf = { u: 'units', b: 'build', f: 'forts', t: 'tac' };

function press(id, e) {
  reveal(id === 'b:worker' ? 'units' : catOf[id[0]]);
  const el = elOf(id);
  if (el) el.dispatchEvent(new MouseEvent(e.altKey ? 'contextmenu' : 'click', { bubbles: true, cancelable: true, shiftKey: e.shiftKey }));
}

/** game.js: live() says whether orders count now, faction() is the own one. Listens before the game's own keys. */
export function mountHotkeys(c) {
  ctx = c;
  addEventListener('keydown', (e) => {
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable || e.ctrlKey || e.metaKey || e.repeat || MODS.test(e.code) || !ctx.live()) return;
    const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (armed) {
      const n = PICK.indexOf(e.code.replace('Numpad', 'Digit'));
      if (n >= 0) { stop(); const el = document.querySelectorAll(`#${CATS.find((x) => x[0] === armed)[1]} :is([data-card],[data-build])`)[n]; disarm(); el?.dispatchEvent(new MouseEvent(e.altKey ? 'contextmenu' : 'click', { bubbles: true, cancelable: true, shiftKey: e.shiftKey })); return; }
      if (e.code === 'Escape') { stop(); disarm(); return; }
      disarm();
    }
    const map = current(), id = Object.keys(map).find((k) => map[k] === e.code);
    if (!id) return;
    stop();
    if (id.startsWith('c:')) { armed = id.slice(2); reveal(armed); document.body.dataset.hkArm = armed; armT = setTimeout(disarm, 4000); }
    else press(id, e);
  }, true);
}

/** After the bars are drawn: the bound key stands on its card. */
export function paintKeys() {
  if (!ctx) return;
  const map = current(), { names } = loadKeys();
  for (const el of document.querySelectorAll('#bars :is([data-card],[data-build]), #hotbar [data-card], #sidebars :is([data-card],[data-build])')) {
    const bar = el.closest('#hotbar,#fortbar,#tacbar,#yardbar')?.id; if (!bar) continue;
    const id = (el.dataset.build ? 'b' : { hotbar: 'u', fortbar: 'f', tacbar: 't', yardbar: 'b' }[bar]) + ':' + (el.dataset.card ?? el.dataset.build), k = keyName(map[id], names);
    if ((el.dataset.hk ?? '') !== k) { if (k) el.dataset.hk = k; else delete el.dataset.hk; }
  }
}
