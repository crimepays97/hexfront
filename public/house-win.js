// house-win.js - the small window of a clicked house: health, who holds it, and the upgrades (house-up.js). Same look as the building windows (yard.css).
import { esc, num, priceK } from './hotbar.js';
import { icon } from './tablet-icons.js';
import { CARD_ICON, cardName } from './rt-cards.js';
import { UP, upPrice, upsOf, complexOf } from './house-up.js';

const T = {
  de: { house: 'Haus', floors: (n) => `${n} Stockwerk${n > 1 ? 'e' : ''}`, hp: 'HP', mine: 'Gehört dir', foe: 'Gehört dem Gegner', free: 'Niemand hält es', wreck: 'Eingestürzt', close: 'Schließen',
    up: 'Ausbau', locked: 'Nur ein Haus, das du hältst, lässt sich ausbauen.', garrison: 'Besatzung', bunker: 'Bunker', built: 'gebaut', off: 'nicht im Kampf', need: 'zu teuer',
    hint: { mor: 'Artillerie auf dem Dach', mg: 'MG-Nest auf dem Dach', pak: 'Panzerabwehr auf dem Dach', camp: 'Bis zu 5 Soldaten ziehen ein', bunker: 'Stahlplatten: doppelte HP' },
    note: 'Alles auf dem Dach hat 200 mehr Reichweite. Bodeneinheiten schießen nicht aufs Dach, nur Luftfahrzeuge.' },
  en: { house: 'House', floors: (n) => `${n} floor${n > 1 ? 's' : ''}`, hp: 'HP', mine: 'You hold it', foe: 'The enemy holds it', free: 'Nobody holds it', wreck: 'Collapsed', close: 'Close',
    up: 'Upgrades', locked: 'Only a house you hold can be upgraded.', garrison: 'Garrison', bunker: 'Bunker', built: 'built', off: 'not in battle', need: 'too expensive',
    hint: { mor: 'Artillery on the roof', mg: 'Machine gun nest on the roof', pak: 'Anti-tank on the roof', camp: 'Up to 5 soldiers move in', bunker: 'Steel plates: double HP' },
    note: 'Everything on the roof has 200 more range. Ground units do not shoot at the roof, only aircraft do.' },
};
const ORDER = ['mor', 'mg', 'pak', 'camp', 'bunker'];

/** ctx: { b (state with the pending orders), i (building index), team, live, money, lang } -> HTML of the window, or '' when there is no such house. */
export function houseWindow(ctx) {
  const t = T[ctx.lang === 'de' ? 'de' : 'en'], b = ctx.b, c = b?.city?.[ctx.i];
  if (!c || c.stall) return '';
  const k = complexOf(b, ctx.i), own = k < 0 ? -1 : b.hz.own[k], mine = own === ctx.team, has = upsOf(b, ctx.i);
  const pct = Math.max(0, Math.min(100, Math.round((100 * Math.max(0, c.hp)) / c.mh)));
  const garr = b.units.filter((u) => u.gar === ctx.i && !u.dead).length;
  const head = `<div class="yw-head"><b>${esc(t.house)} · ${esc(t.floors(c.fl))}</b><button type="button" data-act="close">×</button></div>`;
  const state = c.dead ? t.wreck : own < 0 ? t.free : mine ? t.mine : t.foe;
  const hp = `<div class="hw-hp${pct < 35 ? ' low' : ''}" role="img" aria-label="${esc(t.hp)} ${pct} %"><i style="width:${pct}%"></i></div><p class="hw-line"><span>${esc(t.hp)}</span><b>${num(Math.max(0, c.hp), ctx.lang)} / ${num(c.mh, ctx.lang)}</b></p><p class="hw-line"><span>${esc(state)}</span>${has.camp ? `<b>${esc(t.garrison)} ${garr}/${UP.garrison}</b>` : ''}</p>`;
  if (c.dead) return head + hp;
  if (!mine) return head + hp + `<p class="hw-note">${esc(t.locked)}</p>`;
  const cards = ORDER.map((key) => {
    const done = !!has[key], price = upPrice(key), off = !ctx.live || done || ctx.money < price;
    const name = key === 'bunker' ? t.bunker : cardName(key, ctx.lang === 'de' ? 'de' : 'en');
    const why = !ctx.live ? t.off : done ? t.built : ctx.money < price ? t.need : t.hint[key];
    return `<button type="button" class="hb-card hb-u hw-up${key === 'bunker' ? ' hw-bunker' : ''}${off ? ' hb-off' : ''}${done ? ' hb-on' : ''}" data-act="up:${key}"${off ? ' disabled' : ''} title="${esc(t.hint[key])}" aria-label="${esc(`${name} · ${num(price, ctx.lang)} $ · ${why}`)}">` +
      `<span class="hb-img">${icon(key === 'bunker' ? 'bunker' : CARD_ICON[key], { size: 26 })}</span><span class="hb-name">${esc(name)}</span><span class="hb-price">${done ? '✓' : priceK(price, ctx.lang)}</span></button>`;
  }).join('');
  return head + hp + `<p class="hw-line"><b>${esc(t.up)}</b></p><div class="hw-ups">${cards}</div><p class="hw-note">${esc(t.note)}</p>`;
}

/** Click in the window -> { type:'close' } | { type:'houseup', i, key } | null. */
export function houseWindowClick(ctx, act) {
  if (act === 'close') return { type: 'close' };
  if (!ctx.live || !act?.startsWith('up:')) return null;
  const key = act.slice(3);
  return ORDER.includes(key) ? { type: 'houseup', i: ctx.i, key } : null;
}
