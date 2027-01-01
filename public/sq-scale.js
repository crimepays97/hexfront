// sq-scale.js - Classic Alternativ: many units into the queue at once (Bene 26.12.2026). Shift held over a unit card opens a scale; the mouse (up and down) and the
// wheel set the number, letting go of Shift puts that many into the queue (Escape drops it). game.js says which cards count, what fits and what it costs.

const MAX = 50, STEP = 9; // most per gesture; pixels of mouse travel for one unit

/** o.host: the card bar; o.keyOf(card) -> unit key or null; o.max(key) -> how many more fit now; o.text(key, n) -> { name, cost, max }; o.add(key, n). */
export function queueScale(o) {
  let s = null, at = null; // s: the open scale { key, n, y, carry }; at: the card under the pointer
  const el = document.createElement('div'); el.id = 'sqscale'; el.hidden = true;
  el.innerHTML = '<span class="ss-name"></span><b class="ss-n"></b><div class="ss-bar"><i class="ss-max"></i><i class="ss-fill"></i></div><span class="ss-cost"></span><small></small>';
  document.body.append(el);
  const $ = (c) => el.querySelector(c);
  const paint = () => {
    const t = o.text(s.key, s.n);
    $('.ss-name').textContent = t.name; $('.ss-n').textContent = '+' + s.n; $('.ss-cost').textContent = t.cost; $('small').textContent = t.max;
    $('.ss-fill').style.height = (100 * s.n) / MAX + '%'; $('.ss-max').style.height = (100 * s.top) / MAX + '%';
  };
  const set = (n) => { s.top = Math.min(MAX, o.max(s.key)); s.n = Math.max(0, Math.min(s.top, n)); paint(); };
  const open = (y) => {
    if (s || !at?.card.isConnected) return;
    const r = at.card.getBoundingClientRect();
    s = { key: at.key, n: 0, top: 0, y, carry: 0 }; el.hidden = false; set(0); o.shown?.();
    const z = +getComputedStyle(el).zoom || 1, w = el.offsetWidth * z, h = el.offsetHeight * z;
    el.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) / z + 'px';
    el.style.top = Math.max(8, r.top - h - 8) / z + 'px';
  };
  const close = () => { s = null; el.hidden = true; };
  const commit = () => { if (!s) return false; const { key, n } = s; close(); if (n) o.add(key, n); return n > 0; };
  o.host.addEventListener('mouseover', (e) => { const card = e.target.closest('[data-card]'), key = card && o.keyOf(card); at = key ? { card, key, y: e.clientY } : null; });
  o.host.addEventListener('mouseleave', () => { at = null; });
  addEventListener('mousemove', (e) => {
    if (at) at.y = e.clientY;
    if (!s) { if (e.shiftKey && at) open(e.clientY); return; }
    if (!e.shiftKey) { commit(); return; } // Shift was let go outside the window
    s.carry += s.y - e.clientY; s.y = e.clientY;
    const k = Math.trunc(s.carry / STEP); if (k) { s.carry -= k * STEP; set(s.n + k); }
  });
  addEventListener('wheel', (e) => {
    if (!s) return; e.preventDefault(); e.stopPropagation();
    const d = e.deltaY || e.deltaX; if (d) set(s.n + (d < 0 ? 1 : -1)); // with Shift held a browser reports the wheel sideways
  }, { capture: true, passive: false });
  addEventListener('keydown', (e) => {
    if (e.key === 'Shift' && !e.repeat) open(at?.y ?? 0);
    else if (e.key === 'Escape' && s) { e.stopImmediatePropagation(); close(); }
  }, true);
  addEventListener('keyup', (e) => { if (e.key === 'Shift') commit(); });
  addEventListener('blur', close);
  /** A click on the card while a number stands on the scale takes it; true: the click is used up. */
  return { click: () => (s?.n ? commit() : (close(), false)), close };
}
