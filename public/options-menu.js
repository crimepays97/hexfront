// options-menu.js - the big options window (Bene 22.12.2026): tabs Graphics, Sound, Keys, Gameplay. Its controls are built by tablet-system.js (markup) and
// wired by game.js as before, only their place changed; the key mapper is hotkeys.js. Opened by the gear in a match and by "Options" bottom left in the menu.
import { mountMapper, mapperKey } from './hotkeys.js';
import { BLOOD, FLOOR_GLOW } from './perf.js';
import { UI_STYLE, setUiStyle } from './classic-daynight.js';
import { UI, setUiScale } from './ui-scale.js';

const $ = (id) => document.getElementById(id);
let back = null; // the element that had the focus before

export function showTab(tab) {
  const w = $('optwin'); if (!w) return;
  w.dataset.tab = tab;
  for (const b of w.querySelectorAll('.ow-tabs button')) b.setAttribute('aria-selected', String(b.dataset.ow === tab));
  for (const s of w.querySelectorAll('[data-p]')) s.hidden = s.dataset.p !== tab;
  if (tab === 'keys') { if (window.hfKeyTab) window.hfKeyTab.mount($('optKeys')); else mountMapper($('optKeys')); } // a mode with keys of its own (Tauziehen, tug-keymap.js) brings its page
}

export function closeOptions() {
  const w = $('optwin'); if (!w || w.hidden) return;
  w.hidden = true; removeEventListener('keydown', onKey, true);
  const p = $('colPop'); if (p) p.hidden = true;
  back?.focus?.(); back = null;
}

function onKey(e) { // while the window is open no key reaches the game behind it
  e.stopPropagation();
  if ($('optwin').dataset.tab === 'keys' && (window.hfKeyTab ? window.hfKeyTab.key(e) : mapperKey(e))) return;
  if (e.key === 'Escape') { e.preventDefault(); closeOptions(); }
}

function wire(w) {
  w.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ow]');
    if (e.target === w) return closeOptions();
    if (!b) return;
    const k = b.dataset.ow;
    if (k === 'close') closeOptions();
    else if (k === 'help') { closeOptions(); setTimeout(() => { $('help').hidden = false; }, 0); }
    else showTab(k);
  });
  const floor = $('gfxFloorGlow'); floor.checked = FLOOR_GLOW.on;
  floor.onchange = () => { FLOOR_GLOW.on = floor.checked; try { localStorage.setItem('wf_floorglow', FLOOR_GLOW.on ? '1' : '0'); } catch (e) {} };
  const style = $('optUiStyle'); style.value = UI_STYLE.mode;
  style.onchange = () => setUiStyle(style.value);
  // the size is taken over when the slider is let go: the window itself grows and would run away under the mouse
  const size = $('optUiSize'), num = $('optUiSizeN'), say = () => { num.textContent = size.value + ' %'; };
  size.value = Math.round(UI.k * 100); say();
  size.oninput = say; size.onchange = () => { setUiScale(size.value / 100); say(); };
  const blood = $('optBlood');
  blood.checked = BLOOD.on;
  blood.onchange = () => { BLOOD.on = blood.checked; try { localStorage.setItem('wf_blood', BLOOD.on ? '1' : '0'); } catch (e) {} };
  import('./benchmark.js').then((m) => m.mountBenchButton($('optBench'), closeOptions));
  w.dataset.wired = '1';
}

/** Opens the window. In the menu the game code may still be loading: wait until it has wired the controls (window.hfOptionsReady, game.js). */
export async function openOptions(tab = 'gfx', wanted = () => true) {
  for (let i = 0; i < 200 && !window.hfOptionsReady; i++) await new Promise((r) => setTimeout(r, 100));
  const w = $('optwin'); if (!w || !wanted()) return; // the player went elsewhere while it loaded
  if (!w.dataset.wired) wire(w);
  if (w.hidden) { back = document.activeElement; w.hidden = false; addEventListener('keydown', onKey, true); }
  showTab(tab);
  w.querySelector('.ow-tabs [aria-selected="true"]')?.focus();
}
window.hfOptions = { open: openOptions, close: closeOptions };
