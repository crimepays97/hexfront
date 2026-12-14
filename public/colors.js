// colors.js - the three player colours: UI (theme), own team, enemy team. Defaults are the look the game always had.
// UI: the theme is cyan. Every cyan literal in the CSS reads --ui-dh (hue shift in degrees) and --ui-sat (saturation factor),
// so one hue/saturation choice recolours the whole tablet, console, banner and start screen. Pure maths at the top (tested),
// DOM and storage below.
// The desert skin (skin.js) replaces the chosen UI colour by a fixed sand gold, so the same shift recolours the whole interface.
import { skin, onSkin } from './skin.js';

export const DEFAULTS = { ui: '#2cc4e6', own: '#2f78ff', enemy: '#ff3b3b' };
export const KEYS = { ui: 'wf_col_ui', own: 'wf_col_own', enemy: 'wf_col_enemy' };
// The shades of the default team colours as they were drawn before the colours became free (kept exactly).
const SHADES = { '#2f78ff': { T: '#4f6f96', D: '#34506f' }, '#ff3b3b': { T: '#93483d', D: '#6a2f28' } };

export const isHex = (s) => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rgbOf = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hexOf = (r, g, b) => '#' + [r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');

/** hex -> {h: 0..360, s: 0..1, l: 0..1} */
export function toHsl(hex) {
  const [r, g, b] = rgbOf(hex).map((v) => v / 255);
  const M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2;
  let h = 0, s = 0;
  if (M !== m) {
    const d = M - m;
    s = l > 0.5 ? d / (2 - M - m) : d / (M + m);
    h = M === r ? (g - b) / d + (g < b ? 6 : 0) : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
  }
  return { h, s, l };
}
/** {h, s, l} -> hex */
export function fromHsl(h, s, l) {
  h = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return hexOf((r + m) * 255, (g + m) * 255, (b + m) * 255);
}
/** hex -> {h: 0..360, s: 0..1, v: 0..1} (the colour wheel works in HSV: angle = hue, radius = saturation, slider = brightness) */
export function toHsv(hex) {
  const [r, g, b] = rgbOf(hex).map((v) => v / 255);
  const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m;
  let h = 0;
  if (d) h = 60 * (M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4);
  return { h, s: M ? d / M : 0, v: M };
}
export function fromHsv(h, s, v) {
  h = ((h % 360) + 360) % 360;
  const c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return hexOf((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

/** The UI theme change for a chosen colour: hue shift in degrees and saturation factor against the default cyan. */
export function uiShift(hex) {
  const d = toHsl(DEFAULTS.ui), c = toHsl(hex);
  let dh = c.h - d.h;
  if (dh > 180) dh -= 360;
  if (dh < -180) dh += 360;
  return { dh: Math.round(dh * 10) / 10, sat: Math.round(clamp(c.s / d.s, 0, 1.5) * 1000) / 1000 };
}
/** The same shift applied to one colour in JS (canvas drawings use it; the CSS does the same with calc()). */
export function shiftHex(hex, shift) {
  const c = toHsl(hex);
  return fromHsl(c.h + shift.dh, clamp(c.s * shift.sat, 0, 1), c.l);
}

/** All parts of a team in its colour: C = main (bars, plates), T = tinted parts, D = darker parts. */
export function teamShades(hex) {
  const key = hex.toLowerCase();
  if (SHADES[key]) return { C: key, ...SHADES[key] };
  const { h } = toHsl(key);
  return { C: key, T: fromHsl(h, 0.36, 0.43), D: fromHsl(h, 0.4, 0.3) };
}
/** Tint of the own/enemy half on the ground: the old look for the default colours, else the chosen colour at the same strength. */
export function zoneTint(hex) {
  const key = hex.toLowerCase();
  if (key === DEFAULTS.own) return 'rgba(70,120,210,.16)';
  if (key === DEFAULTS.enemy) return 'rgba(210,70,50,.16)';
  const [r, g, b] = rgbOf(key);
  return `rgba(${r},${g},${b},.16)`;
}
/** Life bar colour: the old look for the defaults (#3b82f6 / #ef4444), else the chosen colour. */
/** Too dark to be read on the usual dark bar background (black and near black). */
export const isDark = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255) < 45;
};

export function barColor(hex, own) {
  const key = hex.toLowerCase();
  if (own && key === DEFAULTS.own) return '#3b82f6';
  if (!own && key === DEFAULTS.enemy) return '#ef4444';
  return key;
}

// ---------- state, storage, DOM ----------
export const current = { ...DEFAULTS };
const listeners = new Set();
/** Calls fn(kind, hex) after every change (kind = 'ui' | 'own' | 'enemy'). */
export const onChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

export const DESERT_UI = '#d9b26a';
/** The UI colour in force: the chosen one, or the sand gold of the desert skin. */
export const effUi = () => (skin() === 'desert' ? DESERT_UI : current.ui);
function applyUi() {
  if (typeof document === 'undefined') return; // tests without a page
  const s = uiShift(effUi());
  const st = document.documentElement.style;
  st.setProperty('--ui-dh', String(s.dh));
  st.setProperty('--ui-sat', String(s.sat));
}
/** Light text colour of a team for the life lines and counters; the default colours keep their old CSS values (property removed). */
function applyTeams() {
  const st = document.documentElement.style;
  for (const [k, prop] of [['own', '--tx-own'], ['enemy', '--tx-foe']]) {
    if (current[k] === DEFAULTS[k]) st.removeProperty(prop);
    else { const { h, s } = toHsl(current[k]); st.setProperty(prop, fromHsl(h, s, 0.7)); }
  }
}
/** Sets one colour (kind = 'ui' | 'own' | 'enemy'); keep = false skips saving (while dragging). */
export function setColor(kind, hex, store, keep = true) {
  if (!DEFAULTS[kind] || !isHex(hex)) return;
  hex = hex.toLowerCase();
  current[kind] = hex;
  if (kind === 'ui') applyUi(); else applyTeams();
  if (keep && store) store.set(KEYS[kind], hex);
  for (const fn of listeners) fn(kind, hex);
}
export const resetColor = (kind, store) => setColor(kind, DEFAULTS[kind], store);
/** Reads the saved colours once at start (before the first render). */
export function loadColors(store) {
  for (const k of Object.keys(DEFAULTS)) { const v = store.get(KEYS[k]); if (isHex(v)) current[k] = v.toLowerCase(); }
  applyUi();
  applyTeams();
}
/** JS-side colour of a theme literal: only the cyan family follows the UI colour; green, amber and the rest stay. */
export function ui(hex) {
  const c = toHsl(hex);
  return c.s > 0.25 && c.h >= 165 && c.h <= 215 ? shiftHex(hex, uiShift(effUi())) : hex;
}
/** Cache key for drawings that use ui(): changes with the UI colour. */
export const uiKey = () => effUi();
onSkin(() => { applyUi(); for (const fn of listeners) fn('ui', effUi()); });
