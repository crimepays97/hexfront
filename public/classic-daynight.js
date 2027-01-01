// classic-daynight.js - the new Classic surface follows the day of the map: at night body.cu gets cu-night (the night values live in classic-tokens.css).
// Looks only. It reads the night share the sky is painted with (day-cycle.js SKYU.uNight, 0 by day and on maps or views without the cycle).
export const NIGHT_AT = 0.25; // share of night at which the surface turns, about 20:36 on the map: one switch, no grey mix in between

/** Options, Graphics "Light/dark": 'auto' (also without a choice) follows the map in a match and is dark outside it, 'light' and 'dark' hold everywhere. */
export const UI_STYLE = { mode: (() => { try { return localStorage.getItem('wf_uistyle') || 'auto'; } catch (e) { return 'auto'; } })() };

export function applyNight(body, night, mode = 'auto') {
  body.classList.toggle('cu-night', body.classList.contains('cu') && (mode === 'dark' || (mode !== 'light' && night >= NIGHT_AT)));
}

/** A surface outside a match (the map editor): there is no time of day to follow, 'auto' is dark. */
export const applyOutside = (el, mode) => applyNight(el, 1, mode);

let sky = null;
const paint = () => applyNight(document.body, sky ? sky.uNight.value : 0, UI_STYLE.mode);

export function setUiStyle(mode) {
  UI_STYLE.mode = mode;
  try { localStorage.setItem('wf_uistyle', mode); } catch (e) {}
  paint();
}

if (typeof document !== 'undefined') {
  let asked = false;
  setInterval(() => {
    const body = document.body;
    // loaded only once the new surface is up: day-cycle.js pulls in three.js, which the menu must not wait for
    if (!asked && body.classList.contains('cu')) { asked = true; import('./day-cycle.js').then((m) => { sky = m.SKYU; }, () => { asked = false; }); }
    paint();
  }, 500);
}
