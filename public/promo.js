// promo.js - the promotion of the own commander in the new "Classic" (Bene 28.12.2026): his picture in a ring, the new level struck into it, and what it brings. Only a display; the rules are in type-levels.js.
// The sound is uiSnd('promo') in game.js: a drum hit and a short rising fanfare, timed to the strike of the number (PROMO.hit).
import { commander, tierInfo } from './type-levels.js';
import { XP } from './xp.js';
import { faceInto, faceOf } from './commander-ui.js';

export const PROMO = { show: 3600, out: 400, hit: 420 }; // ms: how long it stands, how long it fades, when the number strikes
const T = {
  de: { up: 'Commander befördert', lv: 'Stufe', pts: (n) => `${n} ${n === 1 ? 'freier Punkt' : 'freie Punkte'}`, use: 'Für eine Einheitenstufe', tier: (r) => `Tier ${r} ist jetzt kaufbar`, top: 'Einheiten-Stufe III ist jetzt möglich' },
  en: { up: 'Commander promoted', lv: 'Level', pts: (n) => `${n} free ${n === 1 ? 'point' : 'points'}`, use: 'For a unit level', tier: (r) => `Tier ${r} can be bought now`, top: 'Unit level III is now possible' },
};
/** What the window says about the new level; pure, for the tests. */
export function promoModel(b, p, lv, lang) {
  const t = T[lang === 'de' ? 'de' : 'en'], n = commander(b, p).points, i = tierInfo(b, p);
  return { lv, title: t.up, level: `${t.lv} ${lv}`, points: n ? t.pts(n) : '', use: lv === XP.gate[2] ? t.top : i.ready ? t.tier(['', 'I', 'II', 'III', 'IV'][i.next]) : n ? t.use : '' };
}
let el = null, timer = 0;
export function promoHide() { clearTimeout(timer); if (el) el.hidden = true; }
/** Shows the promotion; a second one while the first still stands starts it anew. */
export function promoShow(b, p, lv, { lang, avatars }) {
  if (!el) {
    el = document.createElement('div'); el.id = 'promo'; el.setAttribute('role', 'status');
    el.innerHTML = '<div class="pr-face"><i class="pr-rays"></i><img alt="" draggable="false"><i class="pr-ring"></i><b></b></div><div class="pr-txt"><small></small><strong></strong><span class="pr-pts"></span><span class="pr-use"></span></div>';
    document.body.append(el);
  }
  const m = promoModel(b, p, lv, lang), q = (s) => el.querySelector(s);
  faceInto(q('img'), faceOf(b, p, avatars));
  q('b').textContent = m.lv; q('small').textContent = m.title; q('strong').textContent = m.level;
  q('.pr-pts').textContent = m.points && `★ ${m.points}`; q('.pr-use').textContent = m.use;
  el.hidden = true; el.className = ''; void el.offsetWidth; el.hidden = false; el.className = 'on';
  clearTimeout(timer); timer = setTimeout(() => { el.className = 'on out'; timer = setTimeout(promoHide, PROMO.out); }, PROMO.show);
}
