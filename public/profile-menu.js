// profile-menu.js - the window "Profile" of the main menu (account menu at the top right, Bene 27.12.2026). For now: the picture other players see in a match.
import { AVATARS, PIC_ZOOM, avatarUrl, ownAvatar, ownZoom, setAvatar, setZoom, zoomed, zoomStyle } from './avatars.js';
import { cardName } from './rt-cards.js';

const T = {
  de: { title: 'Profil', head: 'Profilbild', text: 'Dieses Bild sehen du und dein Gegner im Spiel.', none: 'Standard', dc: 'Dein Discord-Bild', fac: 'Ein Kämpfer deiner Fraktion', size: 'Größe', ok: 'Fertig' },
  en: { title: 'Profile', head: 'Profile picture', text: 'You and your opponent see this picture in the match.', none: 'Default', dc: 'Your Discord picture', fac: 'A fighter of your faction', size: 'Size', ok: 'Done' },
};
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/** A picture in the frame of the commander badge in the match. */
const badge = (url) => `<span class="pf-f" aria-hidden="true"><span><img src="${esc(url)}" alt="" draggable="false" style="${zoomStyle(url)}"></span></span>`;

/** box(title, html, class) opens the window of the start menu (start.js); discord: picture of the account or null; changed(): the menu paints its own small picture again. */
export function openProfileMenu({ box, lang, discord, changed }) {
  const l = lang === 'de' ? 'de' : 'en', t = T[l], name = (k) => cardName(k, l).replace(/\u00ad/g, '');
  const c = box(t.title, `<div class="pf-now"><span class="pf-big"></span><div><b>${t.head}</b><p>${t.text}</p><strong class="pf-name"></strong><label class="pf-zoom"><span>${t.size}</span><input type="range" min="${PIC_ZOOM.min * 100}" max="${PIC_ZOOM.max * 100}" step="5"><b></b></label></div></div><div class="pf-grid" role="group" aria-label="${t.head}">` +
    AVATARS.map((k) => `<button type="button" class="pf-p" data-pic="${k}" title="${esc(name(k))}" aria-label="${esc(name(k))}">${badge(avatarUrl(k))}</button>`).join('') +
    `</div><button type="button" class="st-b pf-none" data-pic="">${t.none}: ${discord ? t.dc : t.fac}</button><button type="button" class="st-b" data-rkx="1">${t.ok}</button>`, ' pf-box');
  const zoom = c.querySelector('.pf-zoom input');
  const paint = () => {
    const own = ownAvatar(), z = ownZoom(), mine = own ? avatarUrl(own) : discord; // without an own picture or one of the account there is nothing to size
    zoom.value = String(Math.round(z * 100)); c.querySelector('.pf-zoom b').textContent = `${Math.round(z * 100)} %`; c.querySelector('.pf-zoom').hidden = !mine;
    c.querySelectorAll('[data-pic]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.pic || null) === own)));
    c.querySelector('.pf-big').innerHTML = badge(mine ? zoomed(mine, z) : avatarUrl('ak'));
    c.querySelector('.pf-name').textContent = own ? name(own) : t.none;
  };
  c.querySelector('.pf-box').addEventListener('click', (e) => { const b = e.target.closest('[data-pic]'); if (!b) return; e.stopPropagation(); setAvatar(b.dataset.pic || null); paint(); changed(); });
  zoom.addEventListener('input', () => { setZoom(zoom.value / 100); paint(); changed(); });
  paint();
  (c.querySelector('[aria-pressed="true"]') ?? c.querySelector('button')).focus();
}
