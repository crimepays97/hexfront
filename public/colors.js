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
  if (typeof document === 'undefined') return; // tests without a page
  const st = document.documentElement.style;
  for (const [k, prop] of [['own', '--tx-own'], ['enemy', '--tx-foe']]) {
    if (current[k] === DEFAULTS[k]) st.removeProperty(prop);
    else { const { h, s } = toHsl(current[k]); st.setProperty(prop, fromHsl(h, s, 0.7)); }
  }
}
// ---------- the enemy colour ----------
// By default the opponent is shown in the colour he chose for his own side. A colour picked in the menu holds for this match only,
// unless "always use this as the enemy colour" is ticked (then it is saved and wins over the opponent's choice).
export const FIX_KEY = 'wf_col_enemy_fixed';
let foeColor = null, enemyPick = null, enemySaved = null, enemyFixed = false;
const near = (a, b) => Math.hypot(...rgbOf(a).map((v, i) => v - rgbOf(b)[i])) < 90;
/** Which colour the enemy is drawn in. The opponent's colour is not taken when it looks like my own (both on the default blue). */
export function resolveEnemy({ own, pick, fixed, saved, foe }) {
  if (pick) return pick;
  if (fixed && saved) return saved;
  if (foe && !near(foe, own)) return foe;
  return near(DEFAULTS.enemy, own) ? DEFAULTS.own : DEFAULTS.enemy;
}
function applyEnemy() {
  const hex = resolveEnemy({ own: current.own, pick: enemyPick, fixed: enemyFixed, saved: enemySaved, foe: foeColor });
  if (hex === current.enemy) return;
  current.enemy = hex;
  applyTeams();
  for (const fn of listeners) fn('enemy', hex);
}
/** The own colour of the opponent, as the room reports it (null: unknown, a bot). */
export function setFoeColor(hex) { foeColor = isHex(hex) ? hex.toLowerCase() : null; applyEnemy(); }
/** A new match begins: a colour picked for the last one only is forgotten. */
export function newMatchColors() { enemyPick = null; applyEnemy(); }
export const isEnemyFixed = () => enemyFixed;
/** The tick box: keep the colour now shown as the enemy colour for every match, or go back to "this match only". */
export function fixEnemy(on, store) {
  enemyFixed = !!on;
  if (enemyFixed) { enemySaved = current.enemy; store.set(KEYS.enemy, enemySaved); } else enemyPick = current.enemy;
  store.set(FIX_KEY, enemyFixed ? '1' : '0');
  applyEnemy();
}

/** Sets one colour (kind = 'ui' | 'own' | 'enemy'); keep = false skips saving (while dragging). */
export function setColor(kind, hex, store, keep = true) {
  if (!DEFAULTS[kind] || !isHex(hex)) return;
  hex = hex.toLowerCase();
  if (kind === 'enemy') {
    enemyPick = hex;
    if (enemyFixed && keep && store) { enemySaved = hex; store.set(KEYS.enemy, hex); }
    applyEnemy();
    return;
  }
  current[kind] = hex;
  if (kind === 'ui') applyUi(); else applyTeams();
  if (keep && store) store.set(KEYS[kind], hex);
  for (const fn of listeners) fn(kind, hex);
  if (kind === 'own') applyEnemy();
}
export function resetColor(kind, store) {
  if (kind !== 'enemy') return setColor(kind, DEFAULTS[kind], store);
  enemyPick = null; // back to automatic: the opponent's own colour; with the box ticked, back to the default red
  if (enemyFixed) { enemySaved = DEFAULTS.enemy; store?.set(KEYS.enemy, enemySaved); }
  applyEnemy();
}
/** Reads the saved colours once at start (before the first render). */
export function loadColors(store) {
  for (const k of ['ui', 'own']) { const v = store.get(KEYS[k]); if (isHex(v)) current[k] = v.toLowerCase(); }
  const v = store.get(KEYS.enemy);
  enemySaved = isHex(v) ? v.toLowerCase() : null;
  enemyFixed = store.get(FIX_KEY) === '1';
  enemyPick = null; foeColor = null;
  current.enemy = resolveEnemy({ own: current.own, fixed: enemyFixed, saved: enemySaved });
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
