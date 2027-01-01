// hotbar.js - unit bar at the bottom of the screen (Minecraft style). Pure HTML-string function plus click function, like tab-buy.js.
// ctx = { L, lang, money, queue: {key: n}, maxQueue, live, tickIn (s until next tick), tickSecs }. Header "Einheiten n/30": the order holds at most maxQueue deployment points (as the emplacement menu counts its 5).
// Hooks (delegation on #hotbar): data-card="KEY" on each .hb-card; left click -> hotbarClick(ctx, el, false), contextmenu -> hotbarClick(ctx, el, true).
// Stylesheet: hotbar.css (+ tablet-kit.css variables). Locked cards stay buttons (no `disabled`) so the right click still reaches us to take an order back.
import { XP } from './xp.js';
import { VIP_W } from './vip.js';
import { icon } from './tablet-icons.js';
import { uiIcon } from './ui-icons.js';
import { ALT_CARDS, UNIT_FACTION, UNIT_CARDS, CARD_ICON, tierIn, TIER_PLACES, tierShut, placesOf, unitOpen, needsJunta, cardName, cardPrice, chipPrice, unitPrice, buildDiscount, unitChips, unitScrap } from './rt-cards.js';

export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
export const num = (v, lang) => Math.round(v).toLocaleString(lang === 'de' ? 'de' : 'en');
/** Price on a card: thousands as "62,7 K" (the last three digits are never shown); below 1000 as is. */
export const priceK = (v, lang) => {
  if (v < 1000) return num(v, lang);
  const k = Math.round(v / 100) / 10;
  return `${k.toLocaleString(lang === 'de' ? 'de' : 'en', { maximumFractionDigits: 1 })} K`;
};


const T = {
  de: { once: 'Strg + Klick: kommt genau einmal, mit der nächsten Welle, für ein Viertel des Preises', disc: (p) => `Rabatt ${p} % durch Fahrzeugfabrik / Flugplatz`, junta: 'erst „Narco-Junta“ erforschen', shut: (r, c) => `Tier ${r} ist noch gesperrt (freischalten für ${c} $)`, open: 'Freischalten', openAria: (r, c) => `Tier ${r} freischalten, kostet ${c} $`, tick: 'Nächster Tick', s: 's', title: 'Einheiten', tip: 'Klick: +1 Dauerbestellung (einmal bezahlt, jeder Tick) · Rechtsklick: −1 · mit Shift: 5', need: 'zu teuer', needChips: 'zu wenig Mikrochips', chipsAria: (n) => `${n} Mikrochips`, needScrap: 'zu wenig Schrott', scrapAria: (n) => `${n} Schrott`, full: 'Bestellung voll', sqTip: 'Klick: +1 in die Warteschlange · Strg + Klick: sofort spawnen · Rechtsklick: −1 · mit Shift: 5', sqFull: 'Warteschlange voll', field: 'nicht genug freie Punkte auf dem Feld', fieldTip: 'Punkte auf dem Feld: je Einheit Tier I 1, II 3, III 5, IV 7', spawn: 'Spawn', off: 'nicht im Kampf', places: (n) => (n === 1 ? 'belegt 1 Platz' : `belegt ${n} Plätze`) },
  en: { once: 'Ctrl + click: comes exactly once, with the next wave, for a quarter of the price', disc: (p) => `${p} % discount from vehicle factory / airfield`, junta: 'research “Narco junta” first', shut: (r, c) => `Tier ${r} is still locked (unlock for ${c} $)`, open: 'Unlock', openAria: (r, c) => `Unlock tier ${r}, costs ${c} $`, tick: 'Next tick', s: 's', title: 'Units', tip: 'Click: +1 standing order (paid once, every tick) · Right click: −1 · with Shift: 5', need: 'too expensive', needChips: 'not enough microchips', chipsAria: (n) => `${n} microchips`, needScrap: 'not enough scrap', scrapAria: (n) => `${n} scrap`, full: 'order full', sqTip: 'Click: +1 in the queue · Ctrl + click: spawn at once · Right click: −1 · with Shift: 5', sqFull: 'queue full', field: 'not enough free points on the field', fieldTip: 'Points on the field: per unit tier I 1, II 3, III 5, IV 7', spawn: 'Spawn', off: 'not in battle', places: (n) => (n === 1 ? 'takes 1 place' : `takes ${n} places`) },
};

// places the order takes: 1, 3, 5 or 7 by the tier (as queueTotal in rt.js)
const queueSum = (q, alt) => Object.entries(q || {}).reduce((a, [k, v]) => a + (v > 0 ? v * placesOf(k, alt) : 0), 0);


const TIER_ICON = { 1: CARD_ICON.ak, 2: CARD_ICON.tec, 3: CARD_ICON.kol, 4: CARD_ICON.mas };
const ROMAN = ['', 'I', 'II', 'III', 'IV'];

/** The action scene behind a unit card or the worker card: public/img/card/<key>.webp, rendered by tools/faction-scenes/cards.mjs. */
const OWN = new Set(['worker', 'mor', 'mg', 'pak', 'flak', 'camp', 'hq', 'oil', 'chip', 'sat', 'meth', 'fact', 'air']), DRAWN = new Set(['aegis', 'cartel', 'krasny', 'freedom']); // each faction has its own picture of these (its crew, its buildings); without one (tutorial) Terra Firma's
/** Units two factions share, with a picture of its own for one of them (Bene 27.12.2026): <key>-<faction>, in the bar and in the wiki. */
const ALSO = { krasny: ['spw'] };
export const picOf = (key, faction) => (ALSO[faction]?.includes(key) ? `${key}-${faction}` : key);
export const sceneUrl = (key, faction) => `/img/card/${OWN.has(key) ? `${key}-${key === 'meth' ? 'cartel' : key === 'chip' || !DRAWN.has(faction) || (key === 'worker' && faction === 'cartel') /* hires none */ ? 'aegis' : faction}` : picOf(key, faction)}.webp`;
/** The same scene upright (the picture of the command center): the cards of the new Classic show it over their whole height, the words on a veil at its foot (Bene 01.01.2027, classic-bar.css). Only units and the worker have one; the others fill the card with the picture of the bar. */
export const tallUrl = (key, faction) => (UNIT_CARDS.includes(key) ? `/img/wiki/card/${picOf(key, faction)}.webp` : key === 'worker' ? sceneUrl(key, faction).replace('/img/card/', '/img/wiki/card/') : null);
export const sceneArt = (key, faction) => { const tall = tallUrl(key, faction); return `<span class="hb-art hb-scene${tall ? ' hb-tall' : ''}" aria-hidden="true" style="background-image:url(${sceneUrl(key, faction)})${tall ? `;--tall:url(${tall})` : ''}"></span>`; };
export const MONEY_UNITS = new Set(['erp', 'smu', ...VIP_W]); // the boss raises the income; he has no card in the bar, only in the wiki // cards of units that bring the player money (a worker has its own card in yard.js): they wear the green dollar
export const usdMark = '<i class="hb-usd" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.5" class="u-c"/><circle cx="12" cy="12" r="8" class="u-r"/><path d="M12 5.2v1.9M12 16.9v1.9M15.2 9.3c-.4-1.200-1.600-1.800-3.200-1.800-1.900 0-3.100.9-3.100 2.3 0 3.200 6.400 1.600 6.400 4.700 0 1.500-1.300 2.500-3.300 2.500-1.800 0-3.100-.7-3.500-2" class="u-s"/></svg></i>';
export const HEAL_UNITS = new Set(['med']); // cards of units that heal: they wear the red cross at the top left (Bene 23.12.2026)
export const healMark = '<i class="hb-heal" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.5" class="h-c"/><path d="M9.6 5.2h4.8v4.4h4.4v4.8h-4.4v4.4H9.6v-4.4H5.2V9.6h4.4z" class="h-x"/></svg></i>';
export const TOOL_UNITS = new Set(['grb']); // cards of utility units (no fighting job of their own): they wear a wrench at the top left (Bene 23.12.2026)
export const toolMark = '<i class="hb-tool" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.5" class="t-c"/><path d="M14.6 5a4.6 4.6 0 0 0-4.3 6.3l-5 5a1.7 1.7 0 0 0 2.4 2.4l5-5A4.6 4.6 0 0 0 19 8.2l-2.7 2.7-2.6-.6-.6-2.6L15.8 5a4.6 4.6 0 0 0-1.2 0z" class="t-w"/></svg></i>';
export const BOLT = '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true"><path d="M9.500 1L3 9h4l-1.500 6L13 6.500H8.500z" fill="currentColor"/></svg>'; // the instant order of Classic (probe-army.js)
/** The space bar as a key: it stands in the spawn button, so that the player sees the key does the same (Bene 28.12.2026). */
const SPACE_KEY = '<svg class="sp-key" viewBox="0 0 46 20" width="30" height="13" aria-hidden="true"><rect x=".75" y=".75" width="44.5" height="18.5" rx="4"/><path d="M14 8v4.500h18V8"/></svg>';
/** "Classic Alternativ" (squad.js): the button that comes out over the menu as soon as a unit waits in the queue. ctx.squad = { m, c, s: price together, err: why they cannot appear, field, cap }; ctx.space: the space bar spawns (no card of the player lies on it). */
export function spawnButton(ctx) {
  const s = ctx.squad, n = Object.values(ctx.queue || {}).reduce((a, v) => a + v, 0);
  if (!s || !n) return '';
  const t = T[ctx.lang === 'de' ? 'de' : 'en'];
  return `${ctx.space ? SPACE_KEY + `<i class="sp-lbl">${ctx.lang === 'de' ? 'Leertaste' : 'Space'}</i>` : ''}<b>${t.spawn}</b><span>${n}</span><span class="sp-cost"><span>${priceK(s.m, ctx.lang)} $</span>${s.c ? `<span>${uiIcon('chip', 13)}${s.c}</span>` : ''}${s.s ? `<span>${uiIcon('scrap', 13)}${s.s}</span>` : ''}</span>`;
}
const OPEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V6.500a5 5 0 0 1 9.700-1.700l-2.300.9A2.500 2.500 0 0 0 9.500 6.500V10h9v10.500h-13V10zM12 12.500a1.700 1.700 0 0 0-.9 3.150V18h1.800v-2.350A1.700 1.700 0 0 0 12 12.500z"/></svg>';
const LOCK = '<i class="hb-lock" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 10V7.500a5 5 0 0 1 10 0V10h1.500v10.500h-13V10zM9.500 10h5V7.500a2.500 2.500 0 0 0-5 0z"/></svg></i>';
/** A long German card name breaks between its parts ("Kampf-panzer"), never in the middle of one. */
export const breakable = (name) => name.replace(/(?<=\p{L}{4})(panzer|schütze|gräber|soldat|faust|helikopter|boss|karre|gebäude|fabrik|lager|station|system|abwehr|turm)/gu, '\u00ad$1');
/** ctx.now = { count {key: n}, places, max, cost(key) } in Classic only; ctx.once: Ctrl is held, the cards show and take the instant order. */
export function hotbar(ctx) {
  const lang = ctx.lang === 'de' ? 'de' : 'en';
  const t = T[lang];
  const q = ctx.queue || {};
  const money = Number(ctx.money) || 0, chips = Number(ctx.chips) || 0, scrap = Number(ctx.scrap) || 0;
  const max = Number(ctx.maxQueue) || 0, total = queueSum(q, !!ctx.squad), full = max > 0 && total >= max;
  const card = (key) => {
    if (ctx.once && ctx.now) return onceCard(ctx, key, lang, t);
    const disc = buildDiscount(key, ctx.research), price = unitPrice(key, ctx.faction, ctx.research), n = q[key] || 0, cp = unitChips(key, ctx.faction, ctx.research), poor = money < price, noChips = chips < cp, sp = unitScrap(key, ctx.faction, ctx.research), noScrap = scrap < sp;
    const noField = !!ctx.squad && ctx.squad.field + (ctx.squad.queued ?? 0) + (ctx.squad.points?.(key) ?? placesOf(key, true)) > ctx.squad.cap, noRoom = noField || (max > 0 && total + placesOf(key, !!ctx.squad) > max);
    const gate = needsJunta(key, ctx.faction, ctx.research), shut = tierShut(key, ctx.research), off = !ctx.live || gate || shut || poor || noChips || noScrap || noRoom;
    const name = cardName(key, lang);
    const why = !ctx.live ? t.off : gate ? t.junta : shut ? t.shut(ROMAN[tierIn(key, true)], priceK(XP.tier[tierIn(key, true)], lang)) : noField ? t.field : noRoom ? (ctx.squad ? t.sqFull : t.full) : poor ? t.need : noChips ? t.needChips : noScrap ? t.needScrap : `${t.places(placesOf(key, ctx.research?.spot))} · ${ctx.squad ? t.sqTip : t.tip}`;
    return `<button type="button" class="hb-card hb-u${MONEY_UNITS.has(key) ? ' hb-money' : ''}${HEAL_UNITS.has(key) ? ' hb-healer' : ''}${TOOL_UNITS.has(key) ? ' hb-utility' : ''}${off ? ' hb-off' : ''}${shut || (gate && ctx.squad) ? ' hb-shut' : ''}${n > 0 ? ' hb-on' : ''}" data-card="${key}" aria-disabled="${off}" aria-label="${esc(`${name} · ${num(price, lang)} $${cp ? ` · ${t.chipsAria(cp)}` : ''}${sp ? ` · ${t.scrapAria(sp)}` : ''} · ${why}`)}">` +
      `${sceneArt(key, ctx.faction)}` + // the action scene fills the card (Bene 22.12.2026, V583); no name on the card: it stands in the hover window and in the aria label
      `<span class="hb-price">${priceK(price, lang)}</span><span class="hb-cu-name">${esc(breakable(name))}</span>` + (shut || (gate && ctx.squad) ? LOCK : '') + levelMark(ctx, key, lang) +
      (key === 'bos' ? '<i class="hb-vip" aria-hidden="true">VIP</i>' : '') + // the Cartel boss is the one card that is no ordinary unit: a gold VIP tag (Bene 20.12.2026)
      (disc ? `<i class="hb-disc" title="${esc(t.disc(disc))}">−${disc} %</i>` : '') +
      (cp ? `<i class="hb-chip${noChips ? ' hb-short' : ''}" data-ch>${uiIcon('chip', 12)}${cp}</i>` : '') +
      (sp ? `<i class="hb-chip${noScrap ? ' hb-short' : ''}">${uiIcon('scrap', 12)}${sp}</i>` : '') +
      (MONEY_UNITS.has(key) ? usdMark : '') + (HEAL_UNITS.has(key) ? healMark : '') + (TOOL_UNITS.has(key) ? toolMark : '') + (n > 0 ? `<b class="hb-count">${n}</b>` : '') + nowBadge(ctx, key) + `</button>`;
  };
  const cards = [1, 2, 3, 4].map((tier) => {
    const keys = UNIT_CARDS.filter((k) => k !== 'bos' /* the Cartel boss is no card (Bene 21.12.2026) */ && tierIn(k, ctx.research?.spot) === tier && unitOpen(k, ctx.faction) && (ctx.squad || !ALT_CARDS.has(k)) && !(k === 'uzi' && !ctx.faction && ctx.noHood));
    const open = !!ctx.open?.includes(tier), ordered = keys.reduce((a, k) => a + (q[k] > 0 ? q[k] : 0), 0), label = `Tier ${ROMAN[tier]}`;
    const up = ctx.live && ctx.tier?.next === tier; // the next one in order, it only costs money (type-levels.js tierBuy)
    const folded = !!ctx.folded?.has(tier), locked = keys.length > 0 && keys.every((k) => tierShut(k, ctx.research)); // folding: the new Classic on a PC (classic-bar.css)
    return `<div class="hb-tier hb-open${folded ? ' hb-fold' : ''}" style="--n:${keys.length + (tier === 1 && ctx.lead && !ctx.apart ? 1 : 0)}"><div class="hb-tb" data-fold="${tier}" aria-expanded="${!folded}" title="${esc(`${label}: ${t.places(TIER_PLACES[tier])}`)}">` +
      `<span class="hb-cu">${lang === 'de' ? 'Stufe' : 'Tier'} ${ROMAN[tier]}</span>` + (locked ? `<i class="hb-cu hb-cu-lock"></i>` : '') + (folded && ordered ? `<b class="hb-cu hb-cu-n">${ordered}</b>` : '') +
      `<span class="hb-ti">${icon(TIER_ICON[tier], { size: 24 })}</span><span class="hb-tier-l">${label}</span><b class="hb-pts hb-pts${tier}">+${TIER_PLACES[tier]}</b>` +
      `</div><div class="hb-row">${tier === 1 && ctx.lead && !ctx.apart ? `<span class="hb-lead">${ctx.lead}<b class="hb-pts hb-zero" title="${esc(t.places(0))}">+0</b></span>` : ''}${keys.map(card).join('')}${up ? `<b class="hb-tup hb-tup${tier}${ctx.money < ctx.tier.cost ? ' hb-tpoor' : ''}" role="button" data-tierup aria-label="${esc(t.openAria(ROMAN[tier], ctx.tier.cost.toLocaleString(lang === 'de' ? 'de-DE' : 'en-US')))}">${OPEN}<span>${t.open}<small>${priceK(ctx.tier.cost, lang)} $</small></span></b>` : ''}</div></div>`;
  }).join('');
  // the new surface: the workers are no fighting units, their card stands in a group of its own left of tier I
  const workers = ctx.apart && ctx.lead ? `<div class="hb-tier hb-open hb-workers" style="--n:1"><div class="hb-row">${ctx.lead}</div></div>` : '';
  const head = ctx.squad ? `<div class="hb-tick hb-fort${ctx.squad.field >= ctx.squad.cap ? ' hb-full' : ''}" title="${esc(t.fieldTip)}"><span class="hb-tl">${esc(t.title)}</span><b class="hb-ts">${ctx.squad.field}/${ctx.squad.cap}</b></div>` : max > 0 ? `<div class="hb-tick hb-fort${full ? ' hb-full' : ''}" title="${esc(full ? t.full : t.title)}"><span class="hb-tl">${esc(t.title)}</span><b class="hb-ts${max > (Number(ctx.baseQueue) || max) ? ' hb-boss' : ''}">${ctx.once && ctx.now ? `${ctx.now.places}/${ctx.now.max}` : `${total}/${max}`}</b></div>` : '';
  return head + `<div class="hb-cards" role="group" aria-label="${esc(t.title)}">${workers}${cards}</div>`;
}

/** The badge of rank in the window of the next level: as many golden stripes as the level. */
const chevrons = (n) => Array.from({ length: n }, (_, k) => { const y = 17 - n * 5 + k * 10; return `<path d="M4 ${y + 11} 20 ${y} 36 ${y + 11}V${y + 18}L20 ${y + 7} 4 ${y + 18}Z"/>`; }).join('');
/** The level of the unit type on its card. With a free commander point a small golden arrow shows; under the mouse it darkens the card and offers the next level with its price (Bene 26.12.2026, type-levels.js). */
function levelMark(ctx, key, lang) {
  const i = ctx.level?.(key); if (!i) return '';
  const own = i.lv > 1 ? `<i class="hb-lv">${i.lv > 2 ? '★' : 'II'}</i>` : ''; if (!i.ready && !i.wait) return own;
  const de = lang === 'de', to = i.lv + 1 > 2 ? '★' : 'II', can = ctx.live && (Number(ctx.money) || 0) >= i.cost, title = `${de ? 'Aufleveln auf' : 'Upgrade to'} ${to}: ${num(i.cost, lang)} $`;
  const arrow = '<i class="hb-lvar" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3 21 13H15.500V21H8.500V13H3Z"/></svg></i>', rank = `<svg class="hb-lvrank" viewBox="0 0 40 34" aria-hidden="true">${chevrons(i.lv + 1)}</svg>`;
  if (i.wait) return own + `<span class="hb-lvup hb-lvpoor hb-lvwait" data-lvwin>${arrow}<span class="hb-lvwin"><small>${de ? 'Stufe' : 'Level'} III</small>${rank}<b data-lvgate="${key}">${de ? 'ab Commander' : 'commander'} ${i.gate}</b></span></span>`; // a point is there, the commander level is not: grey, with the reason
  return own + `<span class="hb-lvup${can ? '' : ' hb-lvpoor'}" data-lvwin>${arrow}` +
    `<span class="hb-lvwin"><small>${de ? 'Stufe' : 'Level'} ${i.lv > 1 ? 'III' : 'II'}</small>${rank}<b role="button" data-lvup="${key}" aria-label="${esc(title)}">${priceK(i.cost, lang)}</b></span></span>`;
}

/** Click on a card. right = contextmenu. Returns { type:'queue', key, d } or null. */
const nowBadge = (ctx, key) => (ctx.now?.count[key] ? `<b class="hb-count hb-once">${BOLT}${ctx.now.count[key]}</b>` : '');
/** The card while Ctrl is held: a quarter of the price, once, with the next wave. */
function onceCard(ctx, key, lang, t) {
  const c = ctx.now.cost(key), off = !ctx.live || needsJunta(key, ctx.faction, ctx.research) || ctx.now.places + placesOf(key) > ctx.now.max || ctx.money < c.m || (ctx.chips || 0) < c.c || (ctx.scrap || 0) < c.s;
  return `<button type="button" class="hb-card hb-u hb-1x${off ? ' hb-off' : ''}" data-card="${key}" aria-disabled="${off}" aria-label="${esc(`${cardName(key, lang)} · ${num(c.m, lang)} $ · ${t.once}`)}">${sceneArt(key, ctx.faction)}<span class="hb-price">${priceK(c.m, lang)}</span><span class="hb-cu-name">${esc(cardName(key, lang))}</span>` +
    (c.c ? `<i class="hb-chip">${uiIcon('chip', 12)}${c.c}</i>` : '') + (c.s ? `<i class="hb-chip">${uiIcon('scrap', 12)}${c.s}</i>` : '') + nowBadge(ctx, key) + '</button>';
}

export function hotbarClick(ctx, el, right) {
  const card = el?.closest ? el.closest('[data-card]') : el;
  const key = card?.dataset?.card;
  if (!ctx.live || !UNIT_CARDS.includes(key)) return null;
  if (ctx.squad) return ctx.once && !right ? { type: 'deploy', units: { [key]: 1 } } : { type: 'squad', key, d: right ? -1 : 1 }; // Ctrl + click: at once, past the queue; // what does not fit is refused with its reason by the rules (rt.js deployCheck)
  if (ctx.once && ctx.now) return right && !ctx.now.count[key] ? null : { type: 'now', key, d: right ? -1 : 1 }; // what does not fit is refused with its reason by the simulation
  if (!right && needsJunta(key, ctx.faction, ctx.research)) return null;
  if (right) return (ctx.queue?.[key] || 0) > 0 ? { type: 'queue', key, d: -1 } : null; // with Shift the caller takes five
  if ((Number(ctx.maxQueue) || 0) > 0 && queueSum(ctx.queue) + placesOf(key) > Number(ctx.maxQueue)) return null; // no room left for it
  if ((Number(ctx.chips) || 0) < unitChips(key, ctx.faction, ctx.research)) return null;
  if ((Number(ctx.scrap) || 0) < unitScrap(key, ctx.faction, ctx.research)) return null;
  return (Number(ctx.money) || 0) >= unitPrice(key, ctx.faction, ctx.research) ? { type: 'queue', key, d: 1 } : null;
}
