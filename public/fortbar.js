// fortbar.js - second menu next to the unit bar: emplacements (click card, then click own half). Same look as hotbar.js.
// ctx = { L, lang, money, live, forts, maxForts, placing } ; hook data-card="KEY" on .hb-card (delegation on #fortbar).
import { icon } from './tablet-icons.js';
import { FORT_CARDS, CARD_ICON, cardName, cardPrice } from './rt-cards.js';
import { esc, num } from './hotbar.js';
import { yardCards } from './yard.js';

const T = {
  de: { title: 'Befestigungen', full: 'Höchstzahl erreicht', need: 'zu teuer', off: 'nicht im Kampf', pick: 'Klick, dann auf die eigene Hälfte setzen', put: 'wird gesetzt' },
  en: { title: 'Fortifications', full: 'limit reached', need: 'too expensive', off: 'not in battle', pick: 'Click, then place on your half', put: 'placing' },
};
const isFull = (c) => (Number(c.forts) || 0) >= (Number(c.maxForts) || 5);

export function fortbar(ctx) {
  const lang = ctx.lang === 'de' ? 'de' : 'en';
  const t = T[lang];
  const max = Number(ctx.maxForts) || 5, n = Number(ctx.forts) || 0, full = isFull(ctx), money = Number(ctx.money) || 0;
  const cards = FORT_CARDS.map((key) => {
    const price = cardPrice(key), sel = ctx.placing === key;
    const off = !ctx.live || full || (money < price && !sel);
    const name = cardName(key, lang);
    const why = !ctx.live ? t.off : full ? t.full : money < price ? t.need : sel ? t.put : t.pick;
    return `<button type="button" class="hb-card${off ? ' hb-off' : ''}${sel ? ' hb-sel' : ''}" data-card="${key}" aria-disabled="${off}"${sel ? ' aria-pressed="true"' : ''} title="${esc(`${name} · ${num(price, lang)} $ · ${why}`)}">` +
      `<span class="hb-img">${icon(CARD_ICON[key], { size: 26 })}</span><span class="hb-name">${esc(name)}</span><span class="hb-price">${num(price, lang)}</span></button>`;
  }).join('');
  return `<div class="hb-tick hb-fort${full ? ' hb-full' : ''}" title="${esc(full ? t.full : t.title)}"><span class="hb-tl">${esc(t.title)}</span><b class="hb-ts">${n}/${max}</b></div>` +
    `<div class="hb-cards" role="group" aria-label="${esc(t.title)}">${cards}<span class="hb-sep"></span>${yardCards({ ...ctx, lang, money })}</div>`;
}

/** Click: select/deselect a card. Locked -> null. */
export function fortbarClick(ctx, el) {
  const card = el?.closest ? el.closest('[data-card]') : el;
  const key = card?.dataset?.card;
  if (!ctx.live || !FORT_CARDS.includes(key)) return null;
  if (ctx.placing === key) return { type: 'fortSel', key };
  if (isFull(ctx) || (Number(ctx.money) || 0) < cardPrice(key)) return null;
  return { type: 'fortSel', key };
}
