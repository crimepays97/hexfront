// goal-pick.js - choosing the goal of the strategy "conquer" (conquer.js, Bene 28.12.2026): while the player chooses, every possible goal glows (map-view3d.js glow) and carries a small arrow
// that bobs up and down. Over the goal under the mouse a small banner says what the units will do there (Bene 01.01.2027; no other words over the field); what it gives stands in the info window. Only a display; the rules are in conquer.js.
import { BOONS, boonTitle } from './boons.js';
const NAMES = {
  de: { square: 'Stadtplatz', fuel: 'Tankstelle', mast: 'Funkmast', tower: 'Großer Funkturm', crate: 'Vorratsabwurf', house: 'Haus', block: 'Wohngebiet' },
  en: { square: 'Town square', fuel: 'Filling station', mast: 'Radio mast', tower: 'Great radio tower', crate: 'Supply drop', house: 'House', block: 'Residential area' },
};
export const goalName = (kind, lang) => BOONS[kind] ? boonTitle(kind, lang) : NAMES[lang === 'de' ? 'de' : 'en'][kind];

/** What the units will do at a goal, in a few words: "Häuserblock einnehmen", from the enemy "Fabrik erobern". foe: something of it belongs to the enemy. */
export function goalTask(goal, foe, lang) {
  const de = lang === 'de', name = goalName(goal.kind, lang);
  if (goal.kind === 'crate') return de ? `${name} sichern` : `Secure ${name.toLowerCase()}`;
  return de ? `${name} ${foe ? 'erobern' : 'einnehmen'}` : `${foe ? 'Capture' : 'Take'} ${name.toLowerCase()}`;
}
let flag = null;
/** Every frame. text: of the banner, or null; p: [x, y] on the screen, its lower tip; foe: in the colour of an attack. It stays inside the window. */
export function goalBanner(text, p, foe) {
  if (!text || !p) { if (flag) flag.hidden = true; return; }
  if (!flag) { flag = document.createElement('div'); flag.id = 'goalflag'; flag.setAttribute('role', 'status'); document.body.append(flag); }
  if (flag.hidden || flag.textContent !== text) { flag.hidden = false; flag.textContent = text; flag.style.animation = 'none'; void flag.offsetWidth; flag.style.animation = ''; flag.half = flag.offsetWidth / 2 + 8; }
  flag.classList.toggle('foe', !!foe);
  const x = Math.max(flag.half, Math.min(innerWidth - flag.half, p[0])), y = Math.max(56, Math.min(innerHeight - 8, p[1]));
  flag.style.left = `${Math.round(x)}px`; flag.style.top = `${Math.round(y)}px`;
}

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
