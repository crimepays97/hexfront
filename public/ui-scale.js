// ui-scale.js - the size of the interface (Bene 01.01.2027; options, tab gameplay): one factor for everything, on a PC only. The match reads it in classic-layout.js and tug-hud-pc.js,
// the menu in start-pc.css (--ui-menu) and units-pc.js. A change sends 'resize', so everything that measures the window measures anew.
export const UI_MIN = 0.7, UI_MAX = 1.3, UI_STEP = 0.05, KEY = 'wf_uiscale';
export const clampUi = (v) => { const n = +v; return v === null || v === '' || !Number.isFinite(n) || n <= 0 ? 1 : Math.round(Math.max(UI_MIN, Math.min(UI_MAX, n)) * 100) / 100; };
export const UI = { k: 1 };
try { UI.k = clampUi(localStorage.getItem(KEY)); } catch { /* private mode, tests */ }

/** The list of the start screen: as large as asked, but never longer than the window (560: title, edges and list at size 1 need about 230 + 560). */
export const menuScale = (k, vh) => Math.round(Math.min(k, Math.max(1, (vh - 230) / 560)) * 1000) / 1000;
const put = () => {
  const s = document.documentElement.style;
  s.setProperty('--ui-k', String(UI.k)); s.setProperty('--ui-menu', String(menuScale(UI.k, innerHeight)));
};
export function setUiScale(v) {
  UI.k = clampUi(v);
  try { localStorage.setItem(KEY, String(UI.k)); } catch { /* private mode */ }
  put(); dispatchEvent(new Event('resize'));
}
if (typeof document !== 'undefined' && document.documentElement?.style?.setProperty) { put(); addEventListener('resize', put); }
