// classic-layout.js - the default places of the panels in the new "Classic" (Bene 26.12.2026): the unit window is a fixed frame bottom left with the money above it,
// the minimap stands bottom right above the order bar with the strategy bar on top. Places are in ui2.css (body.laycl), this file only sets the measures.
// What the player moves or sizes himself is kept apart from the other modes (winmgr.js setProfile).
import { setProfile } from './winmgr.js';
import { UI } from './ui-scale.js';

export const BOX = { w: 372, h: 330 }; // the unit window at size 1
/** Sizes for a window of this width: lay = strategy and minimap, box = the unit window (the money above it is as wide as the window). A big screen gets big panels (Bene's picture), a small one readable ones. */
export function layoutSizes(vw, vh) {
  const cap = (vh - 60) / 620; // everything on the left (unit window and money) must fit below the top bar
  return { lay: Math.max(0.8, Math.min(1.6, vw / 1810, cap * 1.3)), box: Math.max(0.7, Math.min(1.05, Math.max(0.82, vw / 2900), cap)) };
}
export const CU_SCALE = 0.8; // the whole match surface of the new Classic stands at this size
/** cuz = --cu-z: the new surface is drawn for 1600 x 900 and keeps its share of the width (a wide, flat window loses map height only, classic-bar.css). All of it as in a window 1/CU_SCALE as large, shown at CU_SCALE. k: the size the player chose (ui-scale.js).
 * band = --cu-b: the band at the bottom fills the width already, so above 1 it grows only where the window is wider than the band; up = --cu-r: what stands on the band (strategy, minimap) keeps its foot on it. */
export function cuSizes(vw, vh, k = 1) {
  const w = vw / CU_SCALE, h = vh / CU_SCALE, { lay, box } = layoutSizes(w, h);
  const base = CU_SCALE * Math.min(1.6, w / 1600, h / 590), cuz = k > 1 ? Math.max(base, Math.min(k * base, vh / 510)) : k * base; // 510: the strategy bar on the band, up to the upper edge
  const band = k > 1 ? Math.max(base, Math.min(cuz, vw / 1600)) : cuz;
  return { cuz, band, up: band / cuz, lay: k * CU_SCALE * lay, box: k * CU_SCALE * box };
}
let on = false, bar = null, watch = null;
function measure() {
  if (!on) return;
  const z = cuSizes(innerWidth, innerHeight, UI.k);
  document.documentElement.style.setProperty('--cu-z', z.cuz.toFixed(3));
  document.documentElement.style.setProperty('--cu-b', z.band.toFixed(3)); document.documentElement.style.setProperty('--cu-r', z.up.toFixed(4));
  const { lay, box } = z, s = document.documentElement.style;
  s.setProperty('--lay', lay.toFixed(3)); s.setProperty('--ubz', box.toFixed(3));
  s.setProperty('--layc', ((BOX.w * box) / 232).toFixed(3)); s.setProperty('--ubw', Math.round(BOX.w * box) + 'px'); s.setProperty('--ubh', Math.round(BOX.h * box) + 'px');
  const wave = document.getElementById('wavebar'), h = bar?.getBoundingClientRect().height || 0; // without waves the row on top is missing: keep its place free, so that the minimap stands still
  s.setProperty('--barh', Math.round(h && wave?.hidden ? h + 54 : h) + 'px');
}
/** Called in every frame of a match: true in the new Classic. */
export function classicLayout(want) {
  want = want && document.body.classList.contains('ui2');
  document.body.classList.toggle('cu', want && matchMedia('(hover:hover) and (pointer:fine) and (min-height:521px)').matches); // the new surface (classic-tokens.css): the Classic on a PC only
  if (want === on) return on;
  on = want; document.body.classList.toggle('laycl', on);
  setProfile(on ? '@classic' : '', { 'u2:mini': [1, 1], 'u2:tmbar': [1, 1] });
  bar = document.getElementById('bars');
  if (on && bar && !document.getElementById('cuHelp')) { // "?" at the right end of the band: the help text, as the entry in the options
    const q = document.createElement('button'); q.id = 'cuHelp'; q.type = 'button'; q.textContent = '?'; q.title = document.documentElement.lang === 'en' ? 'Help' : 'Hilfe'; q.setAttribute('aria-label', q.title);
    q.onclick = () => { const h = document.getElementById('help'); if (h) h.hidden = !h.hidden; };
    bar.append(q);
  }
  if (on && !watch) { watch = new ResizeObserver(measure); if (bar) watch.observe(bar); addEventListener('resize', measure); }
  measure();
  return on;
}
