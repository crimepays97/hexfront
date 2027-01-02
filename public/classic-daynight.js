// classic-daynight.js - the new surface light or dark (options, Graphics "Light/dark"): dark is body.cu with cu-night (the night values live in classic-tokens.css).
// Only the player decides (Bene 02.01.2027: no "automatic" that follows the time of day on the map any more). Without a choice it is dark, like the menu.
const KEY = 'wf_uistyle';
export const styleOf = (saved) => (saved === 'light' ? 'light' : 'dark');
export const UI_STYLE = { mode: (() => { try { return styleOf(localStorage.getItem(KEY)); } catch (e) { return 'dark'; } })() };

/** el: the page (body) or a surface of its own (the map editor). */
export const applyNight = (el, mode) => { el.classList.toggle('cu-night', el.classList.contains('cu') && mode === 'dark'); };

const paint = () => applyNight(document.body, UI_STYLE.mode);

export function setUiStyle(mode) {
  UI_STYLE.mode = styleOf(mode);
  try { localStorage.setItem(KEY, UI_STYLE.mode); } catch (e) {}
  paint();
}

if (typeof document !== 'undefined') setInterval(paint, 500); // the surface comes and goes with the match
