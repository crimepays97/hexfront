// ui2.js - the re-ordered in-game interface (Ben 21.12.2026, package docs/packages/ui-vorschlag.md). Switches the class `ui2` on <body> while playing
// on a window >= 821 px wide (below that the tablet layout stays as it is); ui2.css does the placing. `?ui1` turns the new order off.
// This module moves existing nodes only (their handlers hang on the nodes), it builds no game logic.

const OFF = typeof location !== 'undefined' && new URLSearchParams(location.search).has('ui1');
export const UI2_MIN = 821;
let screen = '';

const $ = (id) => document.getElementById(id);

/** Graphics menu, UI reset, language and the test buttons live behind the gear (one panel instead of ten buttons in the bar). */
function gearContents() {
  const menu = $('optMenu'); if (!menu) return;
  let box = $('optTop');
  if (!box) { box = document.createElement('div'); box.id = 'optTop'; menu.prepend(box); }
  for (const id of ['gfxBox', 'uiResetBtn', 'langBox']) { const e = $(id); if (e && e.parentElement !== box) box.append(e); }
  let dev = $('optDev');
  if (!dev) { dev = document.createElement('div'); dev.id = 'optDev'; menu.append(dev); }
  for (const id of ['cheat', 'cheatm']) { const e = $(id); if (e && e.parentElement !== dev) dev.append(e); }
}

/** One band at the bottom with four tabs (units, buildings, fortifications, tactics): only the menu of the open tab is shown (ui2.css), all four keep updating. */
const TABS = [['hotbar', 'Einheiten', 'Units'], ['yardbar', 'Gebäude', 'Buildings'], ['fortbar', 'Befestigungen', 'Fortifications'], ['tacbar', 'Taktik', 'Tactics']];
let tab = 0;
export function ui2Tab(i) { tab = i; document.body.dataset.u2tab = String(i); const t = $('bandtabs'); if (t) for (const b of t.children) b.classList.toggle('on', +b.dataset.t === i); }
function bandTabs() {
  const bars = $('bars'); if (!bars) return;
  let t = $('bandtabs');
  if (!t) {
    t = document.createElement('div'); t.id = 'bandtabs'; t.setAttribute('role', 'tablist');
    t.innerHTML = TABS.map(([id], i) => '<button type="button" role="tab" class="u2tab" data-t="' + i + '" data-bar="' + id + '"><b></b><span class="cnt"></span></button>').join('');
    t.addEventListener('click', (e) => { const b = e.target.closest('.u2tab'); if (b) ui2Tab(+b.dataset.t); });
    bars.append(t); ui2Tab(tab);
  }
  const en = document.documentElement.lang === 'en';
  for (const b of t.children) {
    const i = +b.dataset.t, name = TABS[i][en ? 2 : 1], el = b.firstChild;
    if (el.textContent !== name) el.textContent = name;
    const c = document.querySelector('#' + b.dataset.bar + ' .hb-ts'), cnt = c ? c.textContent.trim() : '', ce = b.lastChild;
    if (ce.textContent !== cnt) ce.textContent = cnt;
  }
  const wb = $('wavebar'); if (wb) { const l = en ? 'WAVES' : 'WELLEN'; if (wb.dataset.lbl !== l) wb.dataset.lbl = l; }
}
const zoomVar = () => document.documentElement.style.setProperty('--u2-z', Math.min(1.1, Math.max(0.7, innerWidth / 1680)).toFixed(3));

/** Tutorial highlight: opens the tab that holds `el` when its menu is hidden. Returns true if a tab was switched. */
export function ui2Reveal(el) {
  if (!ui2Active()) return false;
  const bar = el.closest('#hotbar,#fortbar,#tacbar,#yardbar'), i = bar ? TABS.findIndex((t) => t[0] === bar.id) : -1;
  if (i < 0 || i === tab) return false;
  ui2Tab(i); return true;
}

/** The camera view buttons (made in game.js on the body) stand in the strip under the minimap; back on the body when the old order is on. */
function viewButtons(on) {
  const strip = $('ministrip'); if (!strip) return;
  const bs = [document.querySelector('.cambtn[data-m="1"]'), $('viewbtn'), document.querySelector('.cambtn[data-m="3"]'), document.querySelector('.cambtn[data-m="4"]')];
  for (const b of bs) if (b && (b.parentNode === strip) !== on) (on ? strip : document.body).appendChild(b);
  if (on) bs.forEach((b, i) => { if (b && strip.children[i + 1] !== b) strip.insertBefore(b, strip.children[i + 1] || null); });
}

export function ui2Active() { return document.body.classList.contains('ui2'); }

/** Called from console.js update() and on resize: screen is the game screen ('play', 'spect', ...). */
export function ui2Sync(s) {
  if (typeof s === 'string') screen = s;
  const on = !OFF && (screen === 'play' || screen === 'spect') && window.innerWidth >= UI2_MIN;
  if (on) { gearContents(); bandTabs(); zoomVar(); }
  document.body.classList.toggle('ui2', on);
  viewButtons(on);
}
if (typeof addEventListener === 'function') addEventListener('resize', () => ui2Sync());
