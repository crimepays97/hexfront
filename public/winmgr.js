// winmgr.js - windows that behave like windows (Ben 19.12.2026): every panel keeps its default place from the style sheet, the player can drag it by its header,
// the browser remembers the shift (localStorage), and one button puts everything back. The shift is the CSS property `translate`, so it never fights the layout
// (no left/top, no change to flex or zoom). A panel is kept inside the screen. Pure DOM, no game state.
const KEY = 'hf-ui-layout-v1';
const MIN_SEEN = 56; // at least this much of a panel must stay on the screen (its header can always be grabbed)

let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { saved = {}; }
const els = new Map(); // id -> element
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* private mode: the shift lasts for this visit only */ } dispatchEvent(new Event('hf-layout-change')); };
/** True as soon as any panel is not at its original place (the reset button turns yellow). */
export const isMoved = () => Object.keys(saved).length > 0;
const zoomOf = (el) => { const w = el.offsetWidth; return w ? el.getBoundingClientRect().width / w || 1 : 1; };

/** Sets the shift (in the panel's own pixels). */
function put(el, x, y) { el.style.translate = x || y ? `${x}px ${y}px` : ''; el._wx = x; el._wy = y; }

/** Moves the panel back inside the screen if its shift (or a smaller window) pushed it out. Returns true if it moved. */
export function keepInside(el) {
  if (!el.isConnected || el.hidden || !el.offsetWidth) return false;
  const r = el.getBoundingClientRect(), z = zoomOf(el), vw = innerWidth, vh = innerHeight;
  let dx = 0, dy = 0;
  if (r.right < MIN_SEEN) dx = MIN_SEEN - r.right; else if (r.left > vw - MIN_SEEN) dx = vw - MIN_SEEN - r.left;
  if (r.top < 0) dy = -r.top; else if (r.top > vh - MIN_SEEN) dy = vh - MIN_SEEN - r.top;
  if (!dx && !dy) return false;
  put(el, (el._wx || 0) + dx / z, (el._wy || 0) + dy / z);
  return true;
}

/** The saved shift of `id` onto a (re)built element. */
export function restore(el, id) {
  els.set(id, el); el._wid = id;
  const p = saved[id];
  if (p) put(el, p[0], p[1]); else put(el, 0, 0);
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
      if (el._wx || el._wy) saved[el._wid] = [Math.round(el._wx), Math.round(el._wy)]; else delete saved[el._wid];
      store();
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
}

/** Everything back to the default places; forgets what was saved. */
export function resetLayout() {
  saved = {}; store();
  for (const el of els.values()) put(el, 0, 0);
  dispatchEvent(new Event('hf-layout-reset'));
}

/** Copies the shift of one panel to another id (a window that is pinned keeps its place). */
export function copyPos(fromId, toEl, toId) {
  const f = els.get(fromId);
  restore(toEl, toId);
  if (f) { put(toEl, f._wx || 0, f._wy || 0); if (toEl._wx || toEl._wy) { saved[toId] = [Math.round(toEl._wx), Math.round(toEl._wy)]; store(); } }
}

/** Forgets one id (a pinned window that was closed). */
export function forget(id) { els.delete(id); if (saved[id]) { delete saved[id]; store(); } }

export const shiftOf = (id) => { const e = els.get(id); return e ? [e._wx || 0, e._wy || 0] : [0, 0]; };

addEventListener('resize', () => { for (const el of els.values()) keepInside(el); });
