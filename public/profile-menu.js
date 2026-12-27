// profile-menu.js - the window "Profile" of the main menu (account menu at the top right, Bene 27.12.2026). For now: the picture other players see in a match.
import { AVATARS, avatarUrl, BADGE_PATH, ownAvatar, setAvatar } from './avatars.js';
import { cardName } from './rt-cards.js';

const T = {
  de: { title: 'Profil', head: 'Profilbild', text: 'Dieses Bild sehen du und dein Gegner im Spiel.', none: 'Standard', dc: 'Dein Discord-Bild', fac: 'Ein Kämpfer deiner Fraktion', ok: 'Fertig' },
  en: { title: 'Profile', head: 'Profile picture', text: 'You and your opponent see this picture in the match.', none: 'Default', dc: 'Your Discord picture', fac: 'A fighter of your faction', ok: 'Done' },
};
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let n = 0;
const badge = (url) => { const id = 'pfC' + n++; return `<svg viewBox="0 0 66 70" aria-hidden="true"><clipPath id="${id}"><path d="${BADGE_PATH}"/></clipPath><path class="pf-bg" d="${BADGE_PATH}"/>${url ? `<image x="3" y="3" width="60" height="64" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})" href="${esc(url)}"/>` : ''}<path class="pf-e" d="${BADGE_PATH}"/><path class="pf-r" d="${BADGE_PATH}"/></svg>`; };

/** box(title, html, class) opens the window of the start menu (start.js); discord: picture of the account or null; changed(): the menu paints its own small picture again. */
export function openProfileMenu({ box, lang, discord, changed }) {
  const l = lang === 'de' ? 'de' : 'en', t = T[l], name = (k) => cardName(k, l).replace(/\u00ad/g, '');
  const c = box(t.title, `<div class="pf-now"><span class="pf-big"></span><div><b>${t.head}</b><p>${t.text}</p><strong class="pf-name"></strong></div></div><div class="pf-grid" role="group" aria-label="${t.head}">` +
    AVATARS.map((k) => `<button type="button" class="pf-p" data-pic="${k}" title="${esc(name(k))}" aria-label="${esc(name(k))}">${badge(avatarUrl(k))}</button>`).join('') +
    `</div><button type="button" class="st-b pf-none" data-pic="">${t.none}: ${discord ? t.dc : t.fac}</button><button type="button" class="st-b" data-rkx="1">${t.ok}</button>`, ' pf-box');
  const paint = () => {
    const own = ownAvatar();
    c.querySelectorAll('[data-pic]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.pic || null) === own)));
    c.querySelector('.pf-big').innerHTML = badge(own ? avatarUrl(own) : discord || avatarUrl('ak'));
    c.querySelector('.pf-name').textContent = own ? name(own) : t.none;
  };
  c.querySelector('.pf-box').addEventListener('click', (e) => { const b = e.target.closest('[data-pic]'); if (!b) return; e.stopPropagation(); setAvatar(b.dataset.pic || null); paint(); changed(); });
  paint();
  (c.querySelector('[aria-pressed="true"]') ?? c.querySelector('button')).focus();
}
