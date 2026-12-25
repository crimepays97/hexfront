// op-icons.js - the pictograms of the mode Operation (Bene 25.12.2026: as little text and as many pictures as possible): what a building gives (op.js GIFTS) as chips with an icon,
// a number and the picture of the unit; the words only on pointing at them. Picture only, no rules.
import { FREE } from './op.js';

/** Line icons of 24 x 24. */
const PATHS = {
  money: '<rect x="2.5" y="6" width="19" height="12" rx="1.5"/><circle cx="12" cy="12" r="2.8"/><path d="M5.5 9.5v.1M18.5 14.5v.1"/>',
  heal: '<path d="M9.5 3.5h5v6h6v5h-6v6h-5v-6h-6v-5h6z"/>',
  eye: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  spawn: '<path d="M12 3v11M7.5 10l4.5 4.5L16.5 10"/><path d="M4 16v4.5h16V16"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  flag: '<path d="M6 21V3.5M6 4h12l-3 4.2 3 4.3H6"/>',
  arrow: '<path d="M4 12h15M13 6l6 6-6 6"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
  click: '<path d="M9 9l11 4-4.5 1.8L13.7 19z"/><path d="M9 3v2.5M3 9h2.5M4.8 4.8l1.8 1.8M13.2 4.8l-1.8 1.8"/>',
  mouse: '<rect x="6" y="3" width="12" height="18" rx="6"/><path d="M12 3v7M6 10h12"/>',
  undo: '<path d="M9 7H15a5 5 0 0 1 0 10H8"/><path d="M9 3.5 5.5 7 9 10.5"/>',
  cross: '<path d="M4 9h16M4 15h16M9 4v16M15 4v16"/>',
  box: '<path d="M3.5 7.5 12 3.5l8.5 4v9L12 20.5l-8.5-4z"/><path d="M3.5 7.5 12 11.5l8.5-4M12 11.5v9"/>',
  flask: '<path d="M9 3h6M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2.2h12.4a1.5 1.5 0 0 0 1.3-2.2L14 9V3M7.5 15h9"/>',
  star: '<path d="m12 3 2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-3-5.3 3 1.2-6-4.5-4.1 6-.7z"/>',
};
export const icon = (n, cls = '') => `<svg viewBox="0 0 24 24" class="op-i ${cls}" aria-hidden="true">${PATHS[n]}</svg>`;
/** The picture of a unit with how many of it. */
export const unitPic = (k, n = 0, title = '') => `<span class="op-u" style="background-image:url(/img/card/${k}.webp)"${title ? ` title="${title}"` : ''}>${n > 1 ? `<b>×${n}</b>` : ''}</span>`;
const counts = (list) => [...list.reduce((m, c) => m.set(c, (m.get(c) ?? 0) + 1), new Map())];
const chip = (title, ...parts) => `<span class="op-chip" title="${title}">${parts.join('')}</span>`;
const dots = (cls) => `<span class="op-abc ${cls}"><i>A</i><i>B</i><i>C</i></span>`;
/** gift: an entry of GIFTS (the full or the small one), fac: whose free units. f: { short, plain, num, g: the words }. */
export function giftChips(gift, fac, f) {
  const out = [], pct = (v) => Math.round(v * 100);
  if (gift.money) out.push(chip(f.g.money(f.num(gift.money)), icon('money'), `<em>+${f.short(gift.money)}</em>`));
  if (gift.free) { const l = counts(FREE[fac][gift.free]), words = f.g.free(l.map(([k, n]) => (n > 1 ? n + '× ' : '') + f.plain(k)).join(', ')); out.push(chip(words, icon('plus', 'op-ok'), ...l.map(([k, n]) => unitPic(k, n)))); }
  if (gift.heal) out.push(chip(f.g.heal(pct(gift.heal)), icon('heal', 'op-ok'), `<em>+${pct(gift.heal)} %</em>`));
  if (gift.radio) out.push(chip(f.g.radio, icon('eye'), dots('op-them')));
  if (gift.depot) out.push(chip(f.g.depot, dots('op-us'), icon('spawn', 'op-ok')));
  if (gift.off) out.push(chip(f.g.off(pct(gift.off)), unitPic(FREE[fac].vehicle[0]), `<em>−${pct(gift.off)} %</em>`));
  if (gift.strikes) out.push(chip(f.g.strikes, unitPic('strike'), `<em>+${gift.strikes}</em>`));
  if (gift.cheap) out.push(chip(f.g.cheap(pct(gift.cheap)), unitPic('strike'), `<em>−${pct(gift.cheap)} %</em>`));
  return out.join('');
}
