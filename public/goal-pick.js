// goal-pick.js - choosing the goal of the strategy "conquer" (conquer.js, Bene 28.12.2026): while the player chooses, every possible goal glows (map-view3d.js glow) and carries a small arrow
// that bobs up and down. No words over the field (Bene); what a goal is and gives stands in the info window while the mouse is over it. Only a display; the rules are in conquer.js.
import { BOONS, boonTitle } from './boons.js';
const NAMES = {
  de: { square: 'Stadtplatz', fuel: 'Tankstelle', mast: 'Funkmast', tower: 'Großer Funkturm', crate: 'Vorratsabwurf', house: 'Haus', block: 'Häuserblock' },
  en: { square: 'Town square', fuel: 'Filling station', mast: 'Radio mast', tower: 'Great radio tower', crate: 'Supply drop', house: 'House', block: 'City block' },
};
export const goalName = (kind, lang) => BOONS[kind] ? boonTitle(kind, lang) : NAMES[lang === 'de' ? 'de' : 'en'][kind];

let root = null, pickFn = null, over = null;
/** The goal whose arrow is under the mouse (its id), or null. */
export const arrowHover = () => (root && !root.hidden ? over : null);
function build() {
  root = document.createElement('div'); root.id = 'goalpick';
  const hud = document.getElementById('hud'); if (hud?.parentNode === document.body) hud.before(root); else document.body.append(root); // under the panels
  const of = (e) => e.target.closest?.('[data-goal]')?.dataset.goal ?? null;
  root.addEventListener('click', (e) => { const id = of(e); if (id) { e.stopPropagation(); pickFn?.(id); } });
  root.addEventListener('mouseover', (e) => { over = of(e); }); root.addEventListener('mouseleave', () => { over = null; }); root.addEventListener('mouseout', () => { over = null; });
}
/** Every frame. goals: goalsOf(...) or null (nobody chooses). at(g): [x, y] on the screen or null; hover: id of the goal under the mouse; onPick(id). */
export function goalArrows(goals, { at, hover, lang, onPick } = {}) {
  if (!goals) { if (root && !root.hidden) { root.hidden = true; over = null; } return; }
  if (!root) build();
  pickFn = onPick; root.hidden = false;
  while (root.children.length < goals.length) { const e = document.createElement('button'); e.type = 'button'; e.className = 'gp'; e.innerHTML = '<svg viewBox="0 0 14 12" aria-hidden="true"><path d="M1 1h12L7 11z"/></svg>'; root.append(e); }
  for (let i = 0; i < root.children.length; i++) {
    const e = root.children[i], g = goals[i], p = g && at(g); e.hidden = !p; if (!p) continue;
    if (e.dataset.goal !== g.id) { e.dataset.goal = g.id; e.setAttribute('aria-label', goalName(g.kind, lang)); }
    e.classList.toggle('on', g.id === hover); e.style.transform = `translate(${Math.round(p[0])}px,${Math.round(p[1])}px) translate(-50%,-100%)`;
  }
}
