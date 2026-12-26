// winmgr.js - windows that behave like windows (Ben 19.12.2026): every panel keeps its default place from the style sheet, the player can drag it by its header,
// the browser remembers the shift (localStorage), and one button puts everything back. The shift is the CSS property `translate`, so it never fights the layout
// (no left/top, no change to flex or zoom). A panel is kept inside the screen. Pure DOM, no game state.
const KEY = 'hf-ui-layout-v1';
const MIN_SEEN = 56; // at least this much of a panel must stay on the screen (its header can always be grabbed)

const listen = (...a) => { if (typeof addEventListener === 'function') addEventListener(...a); }; // tests import this file without a browser
let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { saved = {}; }
const els = new Map(); // id -> element
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* private mode: the shift lasts for this visit only */ } dispatchEvent(new Event('hf-layout-change')); };
/** True as soon as any panel is not at its original place (the reset button turns yellow). */
export const isMoved = () => Object.keys(saved).length > 0;
const zoomOf = (el) => { if (el._wo?.hud) return 1; const w = el.offsetWidth; return w ? el.getBoundingClientRect().width / w / (el._ws || 1) || 1 : 1; }; // zoom of the surroundings, without the player's own size

/** Sets the shift (in the panel's own pixels). */
function put(el, x, y) {
  el._wx = x; el._wy = y;
  if (el._wo?.hud) { el.style.setProperty('--ux', x + 'px'); el.style.setProperty('--uy', y + 'px'); } // ui2.css places these panels
  if (!el._wo?.band) el.style.translate = x || y ? `${x}px ${y}px` : '';
}
/** Sets the size the player chose (1 = normal). HUD panels read it as --us in ui2.css, windows get the CSS property `scale`. */
function putSize(el, f) {
  el._ws = f; const o = el._wo; if (!o) return;
  if (o.hud) el.style.setProperty('--us', String(f));
  else { el.style.transformOrigin = o.ox * 100 + '% ' + o.oy * 100 + '%'; el.style.scale = f === 1 ? '' : String(f); }
}
/** Writes shift and size of a panel to the memory: [x, y] or [x, y, size]; nothing when it stands as delivered. */
function remember(el) {
  const x = Math.round(el._wx || 0), y = Math.round(el._wy || 0), f = el._ws || 1;
  const k = keyOf(el, el._wid);
  if (f !== 1) saved[k] = [x, y, f]; else if (x || y) saved[k] = [x, y]; else delete saved[k];
  store();
}

/** Moves the panel back inside the screen if its shift (or a smaller window) pushed it out. Returns true if it moved. */
export function keepInside(el) {
  if (!el.isConnected || el.hidden || !el.offsetWidth) return false;
  if (el._wo?.band) { const x = bandX(el._wx || 0); if (x === el._wx) return false; put(el, x, 0); return true; }
  const r = el.getBoundingClientRect(), z = zoomOf(el), vw = innerWidth, vh = innerHeight;
  let dx = 0, dy = 0;
  if (r.right < MIN_SEEN) dx = MIN_SEEN - r.right; else if (r.left > vw - MIN_SEEN) dx = vw - MIN_SEEN - r.left;
  if (r.top < 0) dy = -r.top; else if (r.top > vh - MIN_SEEN) dy = vh - MIN_SEEN - r.top;
  if (!dx && !dy) return false;
  put(el, (el._wx || 0) + dx / z, (el._wy || 0) + dy / z);
  return true;
}

// The HUD panels of the new Classic have other default places, so what the player moved there is remembered under its own name (classic-layout.js).
let profile = '';
const keyOf = (el, id) => (el._wo?.hud ? id + profile : id);
/** Switches the memory of the HUD panels. fixed: id -> [ox, oy], the fixed point of panels that stand at another edge there. */
export function setProfile(name, fixed = {}) {
  profile = name;
  for (const [id, el] of els) {
    if (!el._wo?.hud) continue;
    el._wo0 ??= el._wo; el._wo = name && fixed[id] ? { ...el._wo0, ox: fixed[id][0], oy: fixed[id][1] } : el._wo0;
    restore(el, id); keepInside(el);
  }
}
/** The saved shift of `id` onto a (re)built element. */
export function restore(el, id) {
  els.set(id, el); el._wid = id;
  const p = saved[keyOf(el, id)];
  if (p) put(el, p[0], p[1]); else put(el, 0, 0);
  putSize(el, clampSize(p?.[2]));
}

/** Makes a panel draggable by whatever inside it matches `handle` (not by buttons or fields in it). Delegated: the header may be rebuilt at any time. */
export function draggable(el, id, handle) {
  restore(el, id);
  el.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.target.closest(handle) || e.target.closest('button,a,input,select,textarea,[data-act],[data-tier]')) return;
    e.preventDefault();
    const z = zoomOf(el), sx = e.clientX, sy = e.clientY, ox = el._wx || 0, oy = el._wy || 0;
    el.classList.add('dragging');
    const move = (m) => put(el, ox + (m.clientX - sx) / z, oy + (m.clientY - sy) / z);
    const up = () => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      el.classList.remove('dragging'); keepInside(el);
      remember(el);
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
}

/** Everything back to the default places; forgets what was saved. */
export function resetLayout() {
  saved = {}; store();
  for (const el of els.values()) { put(el, 0, 0); putSize(el, 1); }
  dispatchEvent(new Event('hf-layout-reset'));
}

/** Copies the shift of one panel to another id (a window that is pinned keeps its place). */
export function copyPos(fromId, toEl, toId) {
  const f = els.get(fromId);
  restore(toEl, toId);
  if (f) { put(toEl, f._wx || 0, f._wy || 0); putSize(toEl, f._ws || 1); if (toEl._wx || toEl._wy || toEl._ws !== 1) remember(toEl); }
}

/** Forgets one id (a pinned window that was closed). */
export function forget(id) { els.delete(id); if (saved[id]) { delete saved[id]; store(); } }

export const shiftOf = (id) => { const e = els.get(id); return e ? [e._wx || 0, e._wy || 0] : [0, 0]; };

listen('resize', () => { for (const el of els.values()) keepInside(el); });

// ---------- size by dragging a corner (Bene 22.12.2026, docs/features/ui-groesse.md) ----------
// Two small grips (one pair for all panels) appear while the mouse is at the edge of a panel: the corner changes the size, the dots move it.
export const SIZE_MIN = 0.6, SIZE_MAX = 1.6; // chosen by the AI
const EDGE = 12, GRIP = 17, HIDE_MS = 350; // px around the edge that wakes the grips, size of a grip (a quarter smaller since 22.12.2026, Bene), how long they stay (chosen by the AI)
export function clampSize(f) { return Number.isFinite(f) ? Math.min(SIZE_MAX, Math.max(SIZE_MIN, f)) : 1; }
/** Size of a panel by id (the money canvas is drawn sharper when it is bigger). */
export const sizeOf = (id) => els.get(id)?._ws || 1;
const bandX = (x) => Math.max(profile ? 0 : -240, Math.min(x, Math.max(0, innerWidth - 248 - 8 - 420))); // the buying band stays at the bottom, only its left edge moves

/**
 * Lets the player change the size of a panel. o: { ox, oy } fixed point (0..1 of width and height; the grip sits at the opposite corner),
 * hud: placed by ui2.css through --ux/--uy/--us and movable by its own grip, band: the buying band (height decides, left edge moves).
 */
export function sizable(el, o, id) {
  el._wo = o;
  restore(el, id || el._wid);
}

let grips = null, cur = null, busy = false, hideT = 0;
const px = (n) => Math.round(n) + 'px';
function makeGrips() {
  const mk = (id) => { const g = document.createElement('div'); g.id = id; g.className = 'ui-grip'; g.hidden = true; for (const t of ['mousedown', 'click', 'dblclick']) g.addEventListener(t, (e) => e.stopPropagation()); document.body.append(g); return g; };
  return { size: mk('uiGripSize'), move: mk('uiGripMove') };
}
function cornerOf(o, r) { return [o.ox > 0.5 ? r.left : r.right, o.oy > 0.5 ? r.top : r.bottom]; }
function placeGrips() {
  if (!cur) return;
  const r = cur.getBoundingClientRect(), o = cur._wo, [x, y] = cornerOf(o, r), h = GRIP / 2;
  const at = (g, gx, gy) => { g.style.left = px(Math.max(0, Math.min(innerWidth - GRIP, gx - h))); g.style.top = px(Math.max(0, Math.min(innerHeight - GRIP, gy - h))); g.hidden = false; };
  at(grips.size, x, y);
  grips.size.dataset.dir = (o.ox > 0.5) === (o.oy > 0.5) ? 'nwse' : 'nesw';
  if (o.hud) at(grips.move, r.left, r.top); else grips.move.hidden = true;
}
function showGrips(el) {
  clearTimeout(hideT); hideT = 0;
  if (cur !== el || !grips || grips.size.hidden) {
    grips ||= makeGrips(); cur = el;
    const en = document.documentElement.lang === 'en';
    grips.size.title = en ? 'Drag: bigger or smaller' : 'Ziehen: größer oder kleiner';
    grips.move.title = en ? 'Drag: move' : 'Ziehen: verschieben';
  }
  placeGrips();
}
function hideGrips() { hideT = 0; cur = null; if (grips) grips.size.hidden = grips.move.hidden = true; }

const seen = (el) => el._wo && el.isConnected && !el.hidden && el.offsetWidth > 0 && (!el._wo.hud || document.body.classList.contains('ui2'));
const atEdge = (r, x, y) => x > r.left - EDGE && x < r.right + EDGE && y > r.top - EDGE && y < r.bottom + EDGE && !(x > r.left + EDGE && x < r.right - EDGE && y > r.top + EDGE && y < r.bottom - EDGE);
const inside = (r, x, y) => x > r.left && x < r.right && y > r.top && y < r.bottom;
/** The panel whose edge the mouse touches; windows lie above the HUD, foreign menus above everything keep the grips away. */
function panelAt(x, y, t) {
  const list = [...els.values()].filter(seen).sort((a, b) => (a._wo.hud ? 1 : 0) - (b._wo.hud ? 1 : 0));
  if (!(t === document.body || t === document.documentElement || t.tagName === 'CANVAS' || t.id === 'hud' || list.some((el) => el.contains(t)))) return null;
  let best = null, bd = Infinity; // panels may overlap: the one whose grip is nearest wins, so a covered panel can still be pulled out
  for (const el of list) {
    const r = el.getBoundingClientRect();
    if (!atEdge(r, x, y)) { if (!el._wo.hud && inside(r, x, y)) break; continue; }
    if (!el._wo.hud) return el;
    const [cx, cy] = cornerOf(el._wo, r), d = Math.min(Math.hypot(cx - x, cy - y), Math.hypot(r.left - x, r.top - y));
    if (d < bd) { bd = d; best = el; }
  }
  return best;
}
let raf = 0, lastMove = null;
listen('pointermove', (e) => {
  if (busy || e.pointerType === 'touch' || e.buttons) return;
  lastMove = e;
  raf ||= requestAnimationFrame(() => {
    raf = 0; const m = lastMove, t = m.target;
    if (busy || !(t instanceof Element)) return;
    if (t.classList.contains('ui-grip')) { clearTimeout(hideT); hideT = 0; return; }
    const el = panelAt(m.clientX, m.clientY, t);
    if (el) showGrips(el); else if (cur && !hideT) hideT = setTimeout(hideGrips, HIDE_MS);
  });
}, { passive: true });

// caught first on the window: a grip lies beside its window, "click elsewhere closes it" must not see this click
listen('pointerdown', (e) => {
  const g = e.target instanceof Element && e.target.closest('.ui-grip'), el = cur;
  if (!g || !el || e.button !== 0) return;
  e.preventDefault(); e.stopImmediatePropagation();
  busy = true; clearTimeout(hideT); hideT = 0; g.classList.add('on');
  const o = el._wo, r = el.getBoundingClientRect(), f0 = el._ws || 1, x0 = el._wx || 0, y0 = el._wy || 0, sx = e.clientX, sy = e.clientY, sizing = g === grips.size;
  const [cx, cy] = cornerOf(o, r), ax = r.left + r.width * o.ox, ay = r.top + r.height * o.oy, vx = o.band ? 0 : cx - ax, vy = cy - ay, vv = vx * vx + vy * vy || 1;
  const cap = Math.min(SIZE_MAX, Math.max(1, Math.min((innerWidth - 16) / (r.width / f0), (innerHeight - 16) / (r.height / f0)))); // never bigger than the window
  const move = (m) => {
    const dx = m.clientX - sx, dy = m.clientY - sy;
    if (sizing) {
      let f = Math.round(Math.min(o.band ? SIZE_MAX : cap, clampSize(f0 * (1 + (dx * vx + dy * vy) / vv))) * 100) / 100;
      if (Math.abs(f - 1) < 0.035) f = 1; // catches at the normal size
      putSize(el, f); g.dataset.pct = Math.round(f * 100) + ' %';
    } else if (o.band) put(el, bandX(x0 + dx), 0); else put(el, x0 + dx, y0 + dy);
    placeGrips();
  };
  const up = () => {
    removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
    busy = false; g.classList.remove('on'); delete g.dataset.pct;
    keepInside(el); remember(el); placeGrips(); hideT = setTimeout(hideGrips, HIDE_MS);
  };
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}, true);
listen('hf-layout-reset', hideGrips);
