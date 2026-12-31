// level-info.js - what the info window shows in the new "Classic" while the mouse is over the golden arrow of a unit card (Bene 27.12.2026): the next level of the type, every number before and after, and the price.
// Same kind of sheet as match-info.js. The numbers come from the rules (cardStats, unitPrice, typeInfo), never from the text.
import { cardStats } from './card-tip.js';
import { kmh } from './metres.js';
import { cardName, unitPrice } from './rt-cards.js';
import { commander, typeInfo } from './type-levels.js';
import { statIcon } from './stat-icons.js';
import { priceK } from './hotbar.js';

const T = {
  de: { lv: 'Stufe', hp: 'Leben', dmg: 'Schaden', speed: 'Tempo', one: 'Kaufpreis', cost: 'Aufstieg', point: '1 Punkt', all: 'Gilt sofort für alle Einheiten dieses Typs, auch auf dem Feld.', poor: 'Es fehlen', gate: 'Erst ab Commander-Stufe', now: 'Deine Stufe' },
  en: { lv: 'Level', hp: 'Health', dmg: 'Damage', speed: 'Speed', one: 'Unit price', cost: 'Upgrade', point: '1 point', all: 'Counts at once for every unit of this type, on the field too.', poor: 'Missing', gate: 'Needs commander level', now: 'Your level' },
};
export const ROMAN = ['', 'I', 'II', 'III'];
export function levelInfo(b, p, key, lang) {
  const i = typeInfo(b, p, key); if (i.top) return null;
  const l = lang === 'de' ? 'de' : 'en', t = T[l], num = (v) => (Math.round(v * 10) / 10).toLocaleString(l === 'de' ? 'de-DE' : 'en-US'), r = b.research[p], fac = b.factions?.[p], to = i.lv + 1;
  const a = cardStats(key, r, fac, i.lv), z = cardStats(key, r, fac, to), at = (lv) => unitPrice(key, fac, { ...r, ul: { ...r.ul, [key]: lv } }), miss = i.cost - b.money[p];
  const row = (ic, k, v, w, c = '') => `<div class="ct-row li-row${c}"><span>${ic ? statIcon(ic) : ''}${k}</span><b><s>${v}</s><i>›</i>${w}</b></div>`;
  return { card: 'lv' + key, title: cardName(key, l), lang, sheet: `<div class="li-top"><span>${t.lv}</span><s>${ROMAN[i.lv]}</s><i>›</i><b>${ROMAN[to]}</b></div>` +
    ['hp', 'dmg', 'speed'].filter((k) => a?.[k]).map((k) => row(k, t[k], ...[a, z].map((s) => (k === 'speed' ? kmh(s[k], l) : num(s[k]))))).join('') + row('money', t.one, `${num(at(i.lv))} $`, `${num(at(to))} $`, ' li-up') +
    `<div class="ct-row li-cost"><span>${t.cost}</span><b>${t.point} · ${priceK(i.cost, l)} $</b></div>${miss > 0 ? `<div class="ct-row li-miss"><span>${t.poor}</span><b>${priceK(miss, l)} $</b></div>` : ''}${i.wait ? `<div class="ct-row li-miss"><span>${t.gate}</span><b>${i.gate}</b></div><div class="ct-row"><span>${t.now}</span><b>${commander(b, p).lv}</b></div>` : ''}<p class="mi-p">${t.all}</p>` };
}
