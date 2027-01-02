// commander-ui.js - the badges of the two commanders beside the score box in the new "Classic" (Bene 26.12.2026): picture, commander level, XP as a bar at the foot, and for the own side the free points.
// Only a display: a point is spent on the unit cards of the order bar (hotbar.js levelMark). The rules are in type-levels.js.
import { commander } from './type-levels.js';
import { sceneUrl } from './hotbar.js';
import { zoomStyle } from './avatars.js';

export const FACE = { aegis: 'ak', krasny: 'snk', cartel: 'bos', freedom: 'gue' }; // without a profile picture: a fighter of the faction
const T = {
  de: { me: 'Dein Commander', foe: 'Gegnerischer Commander', lv: 'Stufe', max: 'höchste Stufe', pts: (n) => `${n} ${n === 1 ? 'freier Punkt' : 'freie Punkte'}: für Einheitenkarten (Pfeil) oder den Forschungsstern` },
  en: { me: 'Your commander', foe: 'Enemy commander', lv: 'level', max: 'highest level', pts: (n) => `${n} free ${n === 1 ? 'point' : 'points'}: for unit cards (arrow) or the research star` },
};
/** The picture fills the box beside the score as it is, without a frame of its own (Bene 27.12.2026). */
const badge = (w) => `<div class="cm-b ${w}" role="img"><i class="cm-pts" hidden></i><img class="cm-p" alt="" draggable="false"><u class="cm-x"><s></s></u><b></b></div>`;
/** What a badge shows; pure, for the tests. */
export function badgeModel(b, p, own, lang) {
  const c = commander(b, p), t = T[lang === 'de' ? 'de' : 'en'], n = (v) => v.toLocaleString(lang === 'de' ? 'de-DE' : 'en-US');
  return { lv: c.lv, part: c.part, points: own ? c.points : 0, title: `${own ? t.me : t.foe}, ${t.lv} ${c.lv}` + (!own ? '' : c.next === null ? ` · ${t.max}` : ` · ${n(c.xp)} / ${n(c.next)} XP`) + (own && c.points ? ` · ${t.pts(c.points)}` : '') };
}
/** The picture of a player: the own one, without it a fighter of the faction: [src, fallback]. */
export const faceOf = (b, p, avatars) => { const own = sceneUrl(FACE[b.factions?.[p]] ?? 'ak'); return [avatars?.[p] || own, own]; };
export function faceInto(img, [pic, own], round = false) { if (img.getAttribute('src') !== pic) { img.onerror = () => { img.onerror = null; img.style.cssText = ''; img.setAttribute('src', own); }; img.style.cssText = zoomStyle(pic, round); img.setAttribute('src', pic); } }
let was = null;
export function commanderBadges(b, { me, lang, show, avatars }) {
  const box = document.getElementById('scorebox'); if (!box) return;
  let el = document.getElementById('scCmd');
  if (!b?.cxp || !show) { if (el) el.hidden = true; return; }
  if (!el) { el = document.createElement('div'); el.id = 'scCmd'; el.innerHTML = badge('me') + badge('foe'); box.append(el); }
  el.hidden = false;
  [me, 1 - me].forEach((p, i) => {
    const d = el.children[i], m = badgeModel(b, p, i === 0, lang), key = JSON.stringify([m, avatars?.[p] ?? b.factions?.[p]]);
    if (d.dataset.k === key) return;
    d.dataset.k = key; d.setAttribute('aria-label', m.title); d.lastChild.textContent = m.lv;
    document.getElementById(i === 0 ? 'scNmMe' : 'scNmFoe')?.setAttribute('data-lv', `${lang === 'en' ? 'Level' : 'Stufe'} ${m.lv}`); // under the name in the new Classic (classic-bar.css)
    // XP: nobody needs every step of it, whole percents are enough
    d.querySelector('.cm-x s').style.width = `${Math.round(m.part * 100)}%`;
    faceInto(d.querySelector('.cm-p'), faceOf(b, p, avatars));
    const s = d.firstChild; s.hidden = !m.points; s.textContent = m.points > 3 ? `★ ${m.points}` : '★'.repeat(m.points);
    if (i === 0) { if (was?.b === b && m.lv > was.lv) { d.classList.remove('up'); void d.offsetWidth; d.classList.add('up'); } was = { b, lv: m.lv }; }
  });
}
