// plaza-mark.js - over the statue of the big square (Bene 27.12.2026): the picture of the player who holds it, in the player's colour, and beside it one slim wheel:
// while it is locked the seconds that are left, while somebody takes it the picture and the name of that player and how far it is. Only a display, the rules are in plaza.js.
import { DT } from './sim.js';
import { PLAZA } from './plaza.js';
import { faceOf, faceInto } from './commander-ui.js';

const T = {
  de: { take: (n) => `${n} nimmt ein`, both: 'Umkämpft', halt: (n) => `${n}: angehalten`, you: 'Du nimmst ein', youHalt: 'Du: angehalten' },
  en: { take: (n) => `${n} is taking it`, both: 'Contested', halt: (n) => `${n}: on hold`, you: 'You are taking it', youHalt: 'You: on hold' },
};
/** What stands over the statue; null: nothing (nobody holds it, nobody takes it). moving: the taking goes on. Pure, for the tests. */
export function markModel(z, tick, { me, lang, names, moving = true }) {
  const t = T[lang === 'de' ? 'de' : 'en'], left = Math.ceil((z.lock - tick) * DT - 1e-6), locked = z.own >= 0 && left > 0, taking = !locked && z.take >= 0 && z.p > 0;
  if (z.own < 0 && !taking && !z.both) return null;
  const own = z.take === me;
  return {
    owner: z.own < 0 ? null : z.own,
    lock: locked ? { left, part: Math.min(1, ((z.lock - tick) * DT) / PLAZA.lock) } : null,
    take: taking ? { side: z.take, part: Math.min(1, z.p) } : null,
    say: z.both ? t.both : !taking ? '' : moving ? (own ? t.you : t.take(names?.[z.take] || '?')) : own ? t.youHalt : t.halt(names?.[z.take] || '?'),
    state: z.both ? 'both' : taking ? (moving ? 'take' : 'halt') : locked ? 'lock' : 'own',
  };
}

const R = 21, LEN = 2 * Math.PI * R; // the ring of the wheel, both wheels are the same
const wheel = (k) => `<div class="pm-w pm-${k}"><img alt="" draggable="false"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="${R}"/><circle class="pm-r" cx="24" cy="24" r="${R}" stroke-dasharray="${LEN}"/></svg><b></b></div>`;
let el = null, last = { p: -1, at: 0, moving: true };
/** Every frame. at: [x, y] on the screen (the point over the statue's head), or null: hide it. colors: of side 0 and 1. */
export function plazaMark(b, { at, me, lang, names, colors, avatars, now }) {
  const z = at && b?.plaza;
  if (z && z.p !== last.p) last = { p: z.p, at: now, moving: true }; else if (now - last.at > 700) last.moving = false; // nobody is on the square any more: what was begun stands still
  const m = z ? markModel(z, b.tick, { me, lang, names, moving: last.moving }) : null;
  if (!m) { if (el) el.hidden = true; return; }
  if (!el) { el = document.createElement('div'); el.id = 'plazamark'; el.innerHTML = `<div class="pm-row"><span class="pm-o"><img alt="" draggable="false"></span>${wheel('take')}${wheel('lock')}</div><span class="pm-s"></span>`; document.body.append(el); }
  el.hidden = false; el.style.transform = `translate(${Math.round(at[0])}px,${Math.round(at[1])}px) translate(-50%,-100%)`;
  const key = JSON.stringify([m.owner, m.take && [m.take.side, Math.floor(m.take.part * 100)], m.lock?.left, m.say, colors, avatars, b.factions]);
  if (el.dataset.k === key) return;
  el.dataset.k = key; el.dataset.s = m.state;
  const [o, take, lock] = el.firstChild.children, ring = (w, part, text) => { w.querySelector('.pm-r').style.strokeDashoffset = LEN * (1 - part); w.lastChild.textContent = text; };
  o.hidden = m.owner === null; if (m.owner !== null) { faceInto(o.firstChild, faceOf(b, m.owner, avatars)); o.style.setProperty('--c', colors[m.owner]); }
  take.hidden = !m.take; if (m.take) { faceInto(take.firstChild, faceOf(b, m.take.side, avatars), true); take.style.setProperty('--c', colors[m.take.side]); ring(take, m.take.part, ''); }
  lock.hidden = !m.lock; if (m.lock) { lock.style.setProperty('--c', colors[m.owner]); ring(lock, m.lock.part, m.lock.left); }
  const s = el.lastChild; s.hidden = !m.say; s.textContent = m.say + (m.take ? ` · ${Math.floor(m.take.part * 100)} %` : ''); s.style.setProperty('--c', m.take ? colors[m.take.side] : '#ffd21f');
}
