// map-loading.js - the loading screen of a map (Bene 31.12.2026): while a match of the Classic is set up and its map is built, the whole screen shows an action picture
// of the map and its name; a thin line keeps running at the bottom instead of the turning ring. It goes only when everything is built and the pictures run without a jolt
// (smoothGate). The elements stay the two loading screens there were (#loadscreen in game.js, #spinload in loader.js: <b> title, <span> note, <i> ring); this file only dresses them.
// Styles: the end of hotbar.css (.mapload). Pictures: public/img/map/<name>.webp, 1920 x 1080.
import { mapName, VOSTOK } from './maps/list.js';

const ART = { '': 'sand-canyon', vostokgorod: 'vostokgorod', [VOSTOK]: 'vostokgorod', citadel: 'citadel' };
/** The picture of a map, '' for one without (Außenposten, the maps of the community): it gets a dark ground, never the picture of another map (Bene 01.01.2027). */
export const mapArt = (id) => (ART[id ?? ''] ? `/img/map/${ART[id ?? '']}.webp` : '');
/** Fetches the picture ahead of the screen, so it is there when the screen appears. */
export function mapArtWarm(id) { const src = mapArt(id); if (src && typeof Image !== 'undefined') new Image().src = src; }
/** Dresses a loading element as the screen of map `id` ('' the standard map), with a note under its name; id null takes the dress off again (the plain ring). */
export function mapDress(el, id, lang, note = '') {
  if (id === null || id === undefined) { el.classList.remove('mapload', 'ml-out'); el.style.removeProperty('--ml-pic'); return; }
  if (el.dataset.ml !== id) { el.dataset.ml = id; el.style.setProperty('--ml-pic', mapArt(id) ? `url("${mapArt(id)}")` : 'none'); }
  el.classList.add('mapload'); el.classList.remove('ml-out');
  const [b, s] = [el.querySelector('b'), el.querySelector('span')], name = mapName(id, lang);
  if (b.textContent !== name) b.textContent = name;
  if (s.textContent !== note) s.textContent = note;
}
/** Takes a dressed screen away softly: `gone` runs after the fade (at once for a plain one). */
export function mapFade(el, gone) {
  if (!el.classList.contains('mapload') || el.classList.contains('ml-out')) { if (!el.classList.contains('ml-out')) gone(); return; }
  el.classList.add('ml-out'); setTimeout(() => { el.classList.remove('ml-out'); gone(); }, FADE_MS);
}
export const FADE_MS = 250;
/** Do the pictures run without a jolt? feed(now) once a picture; ok() after `need` pictures in a row without one. A jolt is a picture that took longer than `ms` and longer than
 *  1.6 times the usual one (the median of the last 15): a slow computer that draws evenly passes, a fast one that stumbles does not. A page nobody sees counts as smooth. */
export function smoothGate(need = 12, ms = 50) {
  let last = 0, good = 0, took = [];
  return {
    feed(now) {
      if (last) { const dt = now - last, usual = took.length >= 5 ? [...took].sort((a, b) => a - b)[took.length >> 1] : 0; good = dt < Math.max(ms, usual * 1.6) ? good + 1 : 0; took.push(dt); if (took.length > 15) took.shift(); }
      last = now;
    },
    ok: () => good >= need || (typeof document !== 'undefined' && document.hidden),
    reset() { good = 0; last = 0; took = []; },
  };
}
