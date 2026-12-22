// gfx-menu.js - the graphics dropdown in the toolbar (#tools, top right, left of the language): Performance / Normal / HQ.
// It replaces the two options "Performance-Modus" and "High-Quality-Modus" (AAA graphics, point 19). The storage keys stay: wf_perf and wf_hq
// (Performance = wf_perf 1; HQ = wf_hq 1; Normal = both 0), PERF.on / HQ.on in perf.js are set exactly as before, the switch at run time is game.js gfx() -> R.setQuality.
// game.js calls initGfxMenu(OPT, gfx, store) once from initOptions(); benchmark.js uses setLevel() to try the levels without storing them.
import { PERF, HQ } from './perf.js';
import { LEVELS } from './gfx-bench-logic.js';
import { resetLayout, isMoved } from './winmgr.js';

const TEXT = {
  de: { title: 'Grafik', perf: 'Performance', normal: 'Normal', hq: 'HQ', tip: 'Grafik-Stufe: Performance, Normal oder HQ (High Quality)', reset: 'UI zurücksetzen', resetTip: 'Alle Fenster und Leisten zurück an ihren Standardplatz und auf normale Größe' },
  en: { title: 'Graphics', perf: 'Performance', normal: 'Normal', hq: 'HQ', tip: 'Graphics level: Performance, Normal or HQ (high quality)', reset: 'Reset UI', resetTip: 'Put every window and bar back at its default place and size' },
};

/** The language the same way start.js reads it (setLang() in game.js writes wf_lang before it sets <html lang>). */
export function gfxLang() {
  try { const v = localStorage.getItem('wf_lang'); if (v === 'de' || v === 'en') return v; } catch (e) {}
  return (navigator.language || '').toLowerCase().startsWith('de') ? 'de' : 'en';
}
export const gfxText = () => TEXT[gfxLang()];

const RESET_IC = '<svg class="ui-i" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.600-5.900 M4 4v5h5"/></svg>';
/** Loads gfx-menu.css once (dropdown, benchmark button and the benchmark windows live in this one file). */
export function loadGfxCss() {
  if (typeof document === 'undefined' || document.getElementById('gfxCss')) return;
  const l = document.createElement('link');
  l.id = 'gfxCss'; l.rel = 'stylesheet'; l.href = new URL('./gfx-menu.css', import.meta.url).href;
  document.head.appendChild(l);
}

let ctx = null; // { OPT, gfx, store } from game.js
const listeners = new Set();

/** The level that is on right now: Performance excludes HQ (perf.js), neither = Normal. */
export const currentLevel = () => (PERF.on ? 'perf' : HQ.on ? 'hq' : 'normal');
/** Calls fn(level) after every change; returns the function that removes it. */
export const onLevel = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

/** Switches the level at run time (like the two checkboxes did). persist=false: only for the benchmark, nothing is stored. Returns false before initGfxMenu. */
export function setLevel(level, persist = true) {
  if (!ctx || !LEVELS.includes(level)) return false;
  const { OPT, gfx, store } = ctx;
  OPT.perf = PERF.on = level === 'perf';
  OPT.hq = HQ.on = level === 'hq';
  if (persist) { store.set('wf_perf', OPT.perf ? '1' : '0'); store.set('wf_hq', OPT.hq ? '1' : '0'); }
  gfx();
  for (const fn of listeners) fn(level);
  return true;
}

export function initGfxMenu(OPT, gfx, store) {
  ctx = { OPT, gfx, store };
  loadGfxCss();
  const tools = document.getElementById('tools');
  if (!tools || document.getElementById('gfxBox')) return;
  const box = document.createElement('div');
  box.id = 'gfxBox';
  box.innerHTML = '<button id="gfxBtn" type="button" aria-haspopup="true" aria-expanded="false"></button><div id="gfxMenu" role="menu" hidden>' +
    LEVELS.map((k) => '<button type="button" role="menuitemradio" data-g="' + k + '"></button>').join('') + '</div>';
  tools.insertBefore(box, tools.firstChild);
  const rb = document.createElement('button'); rb.id = 'uiResetBtn'; rb.type = 'button'; rb.onclick = () => resetLayout(); // next to the graphics menu (Ben 19.12.2026)
  box.after(rb);
  const mark = () => rb.classList.toggle('moved', isMoved()); // yellow as soon as something is not at its original place
  addEventListener('hf-layout-change', mark); addEventListener('hf-layout-reset', mark); mark();
  const btn = box.querySelector('#gfxBtn'), menu = box.querySelector('#gfxMenu');
  const close = () => { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
  const paint = () => {
    const t = gfxText(), cur = currentLevel();
    btn.innerHTML = '<span class="gx-p">' + t.title + ': </span>' + t[cur];
    btn.title = t.tip;
    const rb2 = document.getElementById('uiResetBtn'); if (rb2) { rb2.innerHTML = RESET_IC + 'UI'; rb2.title = t.resetTip; rb2.setAttribute('aria-label', t.reset); }
    for (const b of menu.children) { const k = b.dataset.g; b.textContent = t[k]; const on = k === cur; b.classList.toggle('sel', on); b.setAttribute('aria-checked', String(on)); }
  };
  btn.onclick = (e) => {
    e.stopPropagation();
    const inGear = document.body.classList.contains('ui2'); // new order: the graphics button sits inside the gear panel, which must stay open
    for (const id of ['langMenu', 'optMenu']) { const m = document.getElementById(id); if (m && !(inGear && id === 'optMenu')) m.hidden = true; }
    menu.hidden = !menu.hidden;
    btn.setAttribute('aria-expanded', String(!menu.hidden));
    if (!menu.hidden) (menu.querySelector('.sel') || menu.firstChild).focus();
  };
  menu.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; close(); setLevel(b.dataset.g); btn.focus(); };
  menu.addEventListener('keydown', (e) => {
    const k = [...menu.children], i = k.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { k[(i + 1) % k.length].focus(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { k[(i - 1 + k.length) % k.length].focus(); e.preventDefault(); }
    else if (e.key === 'Escape') { close(); btn.focus(); e.stopPropagation(); }
  });
  document.addEventListener('click', (e) => { if (!box.contains(e.target)) close(); }, true); // capture: the other menus stop the click on their own button
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] }); // setLang() -> applyLang()
  onLevel(paint);
  paint();
}
