// unit-names.js - a player's own names for his units (Bene 26.12.2026). Only in his browser: the rules and the other side know nothing of them
// (the other side keeps seeing the star and the standard name of a veteran). Kept for the match (its seed), so that a reload does not lose them.
export const NAME_MAX = 20;
const KEY = 'nmt_names';
let seed, names = {};

function load(match) {
  if (match === seed) return;
  seed = match; names = {};
  try { const s = JSON.parse(sessionStorage.getItem(KEY)); if (s?.seed === match) names = s.names ?? {}; } catch { /* private window */ }
}
/** The own name of unit `id` in this match, or null. */
export const ownName = (match, id) => { load(match); return names[id] ?? null; };
/** Sets it; an empty name takes it away again. */
export function setOwnName(match, id, name) {
  load(match);
  const n = String(name ?? '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
  if (n) names[id] = n; else delete names[id];
  try { sessionStorage.setItem(KEY, JSON.stringify({ seed, names })); } catch { /* private window */ }
}
export const escName = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** A small field over the name line of the unit window: Enter or a click elsewhere keeps it, Esc leaves it as it was. */
export function editName(at, value, label, done) {
  document.querySelector('.ub-edit')?.remove();
  const i = document.createElement('input');
  i.className = 'ub-edit'; i.value = value; i.maxLength = NAME_MAX; i.setAttribute('aria-label', label); i.placeholder = label;
  const r = at.getBoundingClientRect();
  Object.assign(i.style, { left: r.left + 'px', top: r.top - 3 + 'px', width: Math.max(150, r.width) + 'px' });
  let open = true;
  const close = (keep) => { if (!open) return; open = false; i.remove(); if (keep) done(i.value); };
  i.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') close(true); else if (e.key === 'Escape') close(false); });
  i.addEventListener('keyup', (e) => e.stopPropagation());
  i.addEventListener('blur', () => close(true));
  document.body.append(i); i.focus(); i.select();
}
