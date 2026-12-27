// trade-win.js - the window of the oil tower and the chip factory (Ben 19.12.2026): one layout for both, in four zones:
// PRODUCTION (what comes out), STOCK (what is in the store), SELL (a percent switch, a preview, one big button) and UPGRADE (what the next level brings).
// Pure HTML-string function like the rest of yard.js; the percent switch is a state of the page (ctx.sellPct), changed by the click `pct:<n>`.
import { RT, oilCostOf, oilRatesOf, oilSellOf } from './rt.js';
import { facMods } from './factions.js';
import { esc, num } from './hotbar.js';

export const SELL_STEPS = [25, 50, 75, 100];

const T = {
  de: {
    oil: { name: 'Ölbohrturm', unit: 'Öl', unitS: 'Öl/s', stock: 'Lager', out: 'Förderung', use: 'Verbrauch', net: 'Bilanz', pr: 'Preis je Öl', sold: 'Verkaufen' },
    chip: { name: 'Chipfabrik', unit: 'Chips', unitS: 'Chips/s', stock: 'Lager', out: 'Produktion', pr: 'Preis je Chip', sold: 'Verkaufen' },
    prod: 'Produktion', perMin: 'Pro Minute', each: 'je Stück', store: 'Lager', stock: 'Im Lager', sell: 'Verkaufen', up: 'Ausbau', level: (a, b) => `Stufe ${a} von ${b}`, share: 'Wie viel vom Lager?', of: (p) => `${p} % vom Lager`, amount: 'Menge', price: 'Preis', gain: 'Du bekommst',
    btn: (g) => `Verkaufen · +${g} $`, none: 'Nichts zu verkaufen', closeL: 'Schließen', max: 'Voll ausgebaut', next: (n) => `Nächste Stufe: ${n}`, build: (v) => `Ausbauen · ${v} $`, need: (v) => `Zu wenig Geld · ${v} $`,
    kra: (n, w, m) => `Krasny Vektor: ${w} Arbeiter = +${n} % Öl (höchstens +${m} %)`, kraPrice: (m) => `Krasny Vektor: ${m}-facher Ölpreis`, opec: 'OPEC: +50 % Förderung', per: 'je Sekunde', off: 'Gerade nicht möglich', perS: (a) => `${a}/s`,
  },
  en: {
    oil: { name: 'Oil tower', unit: 'oil', unitS: 'oil/s', stock: 'Stock', out: 'Output', use: 'Use', net: 'Balance', pr: 'Price per oil', sold: 'Sell' },
    chip: { name: 'Chip factory', unit: 'chips', unitS: 'chips/s', stock: 'Stock', out: 'Output', pr: 'Price per chip', sold: 'Sell' },
    prod: 'Production', perMin: 'Per minute', each: 'each', store: 'Store', stock: 'In store', sell: 'Sell', up: 'Upgrade', level: (a, b) => `Level ${a} of ${b}`, share: 'How much of the store?', of: (p) => `${p} % of the store`, amount: 'Amount', price: 'Price', gain: 'You get',
    btn: (g) => `Sell · +${g} $`, none: 'Nothing to sell', closeL: 'Close', max: 'Fully upgraded', next: (n) => `Next level: ${n}`, build: (v) => `Upgrade · ${v} $`, need: (v) => `Not enough money · ${v} $`,
    kra: (n, w, m) => `Krasny Vektor: ${w} workers = +${n} % oil (up to +${m} %)`, kraPrice: (m) => `Krasny Vektor: ${m} times the oil price`, opec: 'OPEC: +50 % output', per: 'per second', off: 'Not possible right now', perS: (a) => `${a}/s`,
  },
};

const dec = (v, lang) => (Math.round(v * 100) / 100).toLocaleString(lang === 'de' ? 'de' : 'en');
/** The pin button of a window header (Ben 19.12.2026): pinned windows stay open when the player clicks elsewhere. */
export const pinBtn = (ctx) => `<button type="button" class="yw-pin${ctx.pinned ? ' on' : ''}" data-act="pin" aria-pressed="${!!ctx.pinned}" title="${ctx.lang === 'de' ? (ctx.pinned ? 'Lösen' : 'Anpinnen') : (ctx.pinned ? 'Unpin' : 'Pin')}"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M9 3h6l-1 6 3 3v2H7v-2l3-3z"/><path d="M12 14v7"/></svg></button>`;
const btn = (act, label, cls = '', off = false) => `<button type="button" class="${cls}" data-act="${act}"${off ? ' disabled' : ''}>${label}</button>`;

/** The oil multiplier of a faction in the window (the same rule as oilMul in rt.js, here from what the page knows). */
export const oilFactor = (ctx) => {
  const m = facMods(ctx.faction), opec = ctx.research?.opec ? 0.5 : 0;
  return m.workerOil ? 1 + Math.min(ctx.workers || 0, RT.maxWorkers) * m.workerOil + opec : 1 + opec;
};

/** The numbers of the sell zone: how many units go at the chosen percent, what one costs, what comes back. */
export function sellPlan(ctx, key) {
  const have = Math.floor((key === 'oil' ? ctx.oil : ctx.chips) ?? 0), pct = SELL_STEPS.includes(ctx.sellPct) ? ctx.sellPct : 100;
  const unitPrice = key === 'oil' ? RT.oilPrice * oilSellOf(ctx.faction, ctx.alt) : RT.chipPrice;
  const n = pct === 100 ? have : Math.floor((have * pct) / 100);
  return { have, pct, n, unitPrice, gain: n * unitPrice };
}

/** The headline of the window, alone (the info window has its own bar). */
export function tradeTitle(ctx, key) { const l = ctx.lang === 'de' ? 'de' : 'en', oil = key === 'oil'; return `${T[l][key].name} · ${T[l].level(oil ? ctx.oilLv : ctx.chipLv, oil ? facMods(ctx.faction).oilMax : RT.chipRate.length - 1)}`; }
/** One window for 'oil' and 'chip'. */
export function tradeWindow(ctx, key) {
  const l = ctx.lang === 'de' ? 'de' : 'en', t = T[l], k = t[key], m = facMods(ctx.faction);
  const lv = key === 'oil' ? ctx.oilLv : ctx.chipLv, maxLv = key === 'oil' ? m.oilMax : RT.chipRate.length - 1;
  const rates = key === 'oil' ? oilRatesOf(ctx.faction, ctx.alt) : RT.chipRate, mul = key === 'oil' ? oilFactor(ctx) : m.chipMul;
  const out = rates[lv] * mul, use = key === 'oil' ? ctx.demand || 0 : 0, net = out - use;
  const costs = key === 'oil' ? oilCostOf(ctx.faction, ctx.alt) : RT.chipCost, next = lv < maxLv ? costs[lv] : undefined;
  const sp = sellPlan(ctx, key);
  const pips = Array.from({ length: maxLv }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('');
  let h = ctx.bare ? '' : `<div class="tw-head"><div><b class="tw-title">${esc(k.name)}</b><span class="tw-lv">${esc(t.level(lv, maxLv))}</span></div><span class="tw-pips" aria-hidden="true">${pips}</span>${ctx.canPin === false ? '' : pinBtn(ctx)}${btn('close', '×', 'tw-x')}</div>`;
  // zone 1: three tiles with the numbers that matter (what comes out, what the units burn, what is left)
  const tile = (lab, val, unit, cls = '') => `<div class="tw-tile"><span>${esc(lab)}</span><b class="${cls}">${val}</b><i>${esc(unit)}</i></div>`;
  h += `<section class="tw-zone tw-prod"><h4>${esc(t.prod)}</h4><div class="tw-tiles${key === 'oil' ? '' : ' two'}">` + tile(k.out, `+${dec(out, l)}`, k.unitS);
  if (key === 'oil') h += tile(k.use, `−${dec(use, l)}`, k.unitS) + tile(k.net, `${net >= 0 ? '+' : '−'}${dec(Math.abs(net), l)}`, k.unitS, net < 0 ? 'bad' : 'good');
  else h += tile(t.perMin, dec(out * 60, l), k.unit);
  h += `</div>`;
  if (key === 'oil' && m.workerOil) h += `<p class="tw-call">${esc(t.kra(Math.round(Math.min(ctx.workers || 0, RT.maxWorkers) * m.workerOil * 100), ctx.workers || 0, Math.round(RT.maxWorkers * m.workerOil * 100)))}</p>`;
  if (key === 'oil' && ctx.research?.opec) h += `<p class="tw-call">${esc(t.opec)}</p>`;
  h += `</section>`;
  // zone 3: sell
  h += `<section class="tw-zone tw-sell"><h4>${esc(t.store)} · ${esc(t.sell)}</h4><div class="tw-stock"><span>${esc(t.stock)}</span><b>${num(sp.have, l)}</b><span>${esc(k.unit)}</span></div><div class="tw-bar" aria-hidden="true"><u style="width:${sp.pct}%"></u></div><div class="tw-lab">${esc(t.share)}</div><div class="tw-seg" role="group" aria-label="${esc(t.share)}">${SELL_STEPS.map((p) => btn(`pct:${p}`, `${p} %`, p === sp.pct ? 'on' : '')).join('')}</div>` +
    `<div class="tw-calc"><div><b>${num(sp.n, l)}</b><span>${esc(k.unit)}</span></div><em>×</em><div><b>${num(sp.unitPrice, l)} $</b><span>${esc(t.each)}</span></div><em>=</em><div class="tw-res"><b>+${num(sp.gain, l)} $</b><span>${esc(t.gain)}</span></div></div>`;
  if (key === 'oil' && m.oilSell !== 1) h += `<p class="tw-call">${esc(t.kraPrice(oilSellOf(ctx.faction, ctx.alt)))}</p>`;
  h += btn('sell', esc(sp.n >= 1 ? t.btn(num(sp.gain, l)) : t.none), 'tw-go', !ctx.live || sp.n < 1) + `</section>`;
  // zone 4: upgrade
  h += `<section class="tw-zone"><h4>${esc(t.up)}</h4>`;
  if (next === undefined) h += `<p class="tw-note">${esc(t.max)}</p>`;
  else {
    const gain = (rates[lv + 1] - rates[lv]) * mul, ok = ctx.live && ctx.money >= next;
    h += `<div class="tw-up2"><div><span>${esc(t.level(lv, maxLv).split(' ')[0])} ${lv} → ${lv + 1}</span><b>${dec(out, l)} → ${dec(rates[lv + 1] * mul, l)} ${esc(k.unitS)}</b></div><em class="good">+${dec(gain, l)}</em></div>` +
      btn('upgrade', esc(ctx.money >= next ? t.build(num(next, l)) : t.need(num(next, l))), 'tw-up', !ok);
  }
  return h + `</section>`;
}

/** The click `pct:<n>` -> the new percent or null. */
export const pctOf = (act) => {
  if (!act?.startsWith('pct:')) return null;
  const p = Number(act.slice(4));
  return SELL_STEPS.includes(p) ? p : null;
};
