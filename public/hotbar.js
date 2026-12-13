// hotbar.js - unit bar at the bottom of the screen (Minecraft style). Pure HTML-string function plus click function, like tab-buy.js.
// ctx = { L, lang, money, queue: {key: n}, live, tickIn (s until next tick), tickSecs }.
// Hooks (delegation on #hotbar): data-card="KEY" on each .hb-card; left click -> hotbarClick(ctx, el, false), contextmenu -> hotbarClick(ctx, el, true).
// Stylesheet: hotbar.css (+ tablet-kit.css variables). Locked cards stay buttons (no `disabled`) so the right click still reaches us to take an order back.
import { icon } from './tablet-icons.js';
import { UNIT_CARDS, CARD_ICON, cardName, cardPrice } from './rt-cards.js';

export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
export const num = (v, lang) => Math.round(v).toLocaleString(lang === 'de' ? 'de' : 'en');

const T = {
  de: { tick: 'Nächster Tick', s: 's', title: 'Einheiten', tip: 'Klick: +1 bestellen · Rechtsklick: −1', need: 'zu teuer', off: 'nicht im Kampf' },
  en: { tick: 'Next tick', s: 's', title: 'Units', tip: 'Click: +1 order · Right click: −1', need: 'too expensive', off: 'not in battle' },
};

export function hotbar(ctx) {
  const lang = ctx.lang === 'de' ? 'de' : 'en';
  const t = T[lang];
  const q = ctx.queue || {};
  const money = Number(ctx.money) || 0;
  const secs = Math.max(0, Number(ctx.tickSecs) || 0);
  const left = Math.min(secs, Math.max(0, Number(ctx.tickIn) || 0));
  const pct = secs > 0 ? Math.round((1 - left / secs) * 100) : 0;
  const cards = UNIT_CARDS.map((key) => {
    const price = cardPrice(key), n = q[key] || 0, poor = money < price;
    const off = !ctx.live || poor;
    const name = cardName(key, lang);
    const why = !ctx.live ? t.off : poor ? t.need : t.tip;
    return `<button type="button" class="hb-card${off ? ' hb-off' : ''}${n > 0 ? ' hb-on' : ''}" data-card="${key}" aria-disabled="${off}" title="${esc(`${name} · ${num(price, lang)} $ · ${why}`)}">` +
      `<span class="hb-img">${icon(CARD_ICON[key], { size: 26 })}</span>` +
      `<span class="hb-name">${esc(name)}</span>` +
      `<span class="hb-price">${num(price, lang)}</span>` +
      (n > 0 ? `<b class="hb-count">${n}</b>` : '') + `</button>`;
  }).join('');
  return `<div class="hb-tick" title="${esc(t.tick)}"><span class="hb-tl">${esc(t.tick)}</span><b class="hb-ts">${Math.ceil(left)} ${t.s}</b>` +
    `<span class="hb-bar"><i style="width:${pct}%"></i></span></div><div class="hb-cards" role="group" aria-label="${esc(t.title)}">${cards}</div>`;
}

/** Click on a card. right = contextmenu. Returns { type:'queue', key, d } or null. */
export function hotbarClick(ctx, el, right) {
  const card = el?.closest ? el.closest('[data-card]') : el;
  const key = card?.dataset?.card;
  if (!ctx.live || !UNIT_CARDS.includes(key)) return null;
  if (right) return (ctx.queue?.[key] || 0) > 0 ? { type: 'queue', key, d: -1 } : null;
  return (Number(ctx.money) || 0) >= cardPrice(key) ? { type: 'queue', key, d: 1 } : null;
}
