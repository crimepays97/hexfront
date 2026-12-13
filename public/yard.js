// yard.js - buildings in the yard behind the barracks: the two cards in the right menu and the window of a built building.
// Pure HTML-string functions plus click functions, like hotbar.js. ctx = { lang, money, live, oil, oilLv, chip, rate, demand }.
import { icon } from './tablet-icons.js';
import { RT } from './rt.js';
import { esc, num } from './hotbar.js';

const T = {
  de: { title: 'Gebäude', oil: 'Ölbohrturm', chip: 'Chipfabrik', level: (n) => `Stufe ${n}`, need: 'zu teuer', off: 'nicht im Kampf', build: 'Im Hof bauen', open: 'Öffnen',
    out: (n) => `Förderung ${n} Öl/s`, use: (n) => `Verbrauch ${n} Öl/s`, up: (n) => `Ausbau auf Stufe ${n}`, max: 'Voll ausgebaut', sell: (n) => `${n} Öl verkaufen`, all: 'Alles verkaufen', close: 'Schließen', later: 'Mikrochips: die Funktion folgt.' },
  en: { title: 'Buildings', oil: 'Oil tower', chip: 'Chip factory', level: (n) => `Level ${n}`, need: 'too expensive', off: 'not in battle', build: 'Build in the yard', open: 'Open',
    out: (n) => `Output ${n} oil/s`, use: (n) => `Demand ${n} oil/s`, up: (n) => `Upgrade to level ${n}`, max: 'Fully upgraded', sell: (n) => `Sell ${n} oil`, all: 'Sell all', close: 'Close', later: 'Microchips: what they do comes later.' },
};
export const yardText = (lang) => (lang === 'de' ? T.de : T.en);
const dec = (v, lang) => (Math.round(v * 10) / 10).toLocaleString(lang === 'de' ? 'de' : 'en');
const built = (c, key) => (key === 'oil' ? c.oilLv > 0 : !!c.chip);
const price = (key) => (key === 'oil' ? RT.oilCost[0] : RT.chipCost);

/** The two building cards. Built ones open their window, the others are bought with one click. */
export function yardCards(ctx) {
  const t = yardText(ctx.lang);
  return ['oil', 'chip'].map((key) => {
    const has = built(ctx, key), off = !ctx.live || (!has && ctx.money < price(key));
    const under = has ? (key === 'oil' ? t.level(ctx.oilLv) : '✓') : num(price(key), ctx.lang);
    const why = !ctx.live ? t.off : has ? t.open : ctx.money < price(key) ? t.need : t.build;
    return `<button type="button" class="hb-card${off ? ' hb-off' : ''}${has ? ' hb-on' : ''}" data-build="${key}" aria-disabled="${off}" title="${esc(`${t[key]} · ${under} · ${why}`)}">` +
      `<span class="hb-img">${icon(key === 'oil' ? 'oil' : 'chip', { size: 26 })}</span><span class="hb-name">${esc(t[key])}</span><span class="hb-price">${under}</span></button>`;
  }).join('');
}

/** The third menu, next to the fortifications: buildings (the yard behind the barracks), not on the battlefield. */
export function yardbar(ctx) {
  const t = yardText(ctx.lang);
  return `<div class="hb-tick hb-fort" title="${esc(t.title)}"><span class="hb-tl">${esc(t.title)}</span></div><div class="hb-cards" role="group" aria-label="${esc(t.title)}">${yardCards(ctx)}</div>`;
}

/** Click on a building card -> { type:'build', key } | { type:'open', key } | null. */
export function yardClick(ctx, key) {
  if (!ctx.live || (key !== 'oil' && key !== 'chip')) return null;
  if (built(ctx, key)) return { type: 'open', key };
  return ctx.money >= price(key) ? { type: 'build', key } : null;
}

const button = (act, label, off) => `<button type="button" data-act="${act}"${off ? ' disabled' : ''}>${esc(label)}</button>`;

/** Window of a built building. */
export function yardWindow(ctx, key) {
  const t = yardText(ctx.lang);
  const head = `<div class="yw-head"><b>${esc(t[key])}${key === 'oil' ? ` · ${esc(t.level(ctx.oilLv))}` : ''}</b>${button('close', '×', false)}</div>`;
  if (key === 'chip') return `${head}<p>${esc(t.later)}</p>`;
  const next = RT.oilCost[ctx.oilLv], have = Math.floor(ctx.oil);
  return `${head}<p>${esc(t.out(dec(RT.oilRate[ctx.oilLv], ctx.lang)))} · ${esc(t.use(dec(ctx.demand, ctx.lang)))}</p>` +
    (next === undefined ? `<p>${esc(t.max)}</p>` : button('upgrade', `${t.up(ctx.oilLv + 1)} (+${RT.oilRate[ctx.oilLv + 1] - RT.oilRate[ctx.oilLv]} Öl/s) · ${num(next, ctx.lang)} $`.replace('Öl', ctx.lang === 'de' ? 'Öl' : 'oil'), ctx.money < next)) +
    `<div class="yw-row">${button('sell', `${t.sell(RT.sellLot)} · +${num(RT.sellLot * RT.oilPrice, ctx.lang)} $`, have < RT.sellLot)}${button('sellAll', t.all, have < 1)}</div>`;
}

/** Click inside the window -> action for the server, { type:'close' } or null. */
export function yardWindowClick(ctx, act) {
  if (act === 'close') return { type: 'close' };
  if (!ctx.live) return null;
  if (act === 'upgrade') return { type: 'upgrade' };
  if (act === 'sell') return { type: 'sell', n: RT.sellLot };
  if (act === 'sellAll') return Math.floor(ctx.oil) >= 1 ? { type: 'sell', n: Math.floor(ctx.oil) } : null;
  return null;
}
