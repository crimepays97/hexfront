// fortbar.js - second menu next to the unit bar: emplacements (click card, then click own half). Same look as hotbar.js.
// ctx = { L, lang, money, live, forts, maxForts, placing } ; hook data-card="KEY" on .hb-card (delegation on #fortbar).
import { FORT_CARDS, byPrice, fortCards, cardName, cardPrice, priceIn, fortOpen, needsJunta, tacOpen } from './rt-cards.js';
import { isWall, WALL } from './wall.js';
import { RT } from './rt.js';
import { esc, num, priceK, sceneArt, breakable } from './hotbar.js';

const T = {
  de: { title: 'Befestigungen', full: 'Höchstzahl erreicht', need: 'zu teuer', kind: 'höchstens ' + RT.maxPerFort + ' je Art', off: 'nicht im Kampf', pick: 'Klick, dann bis zur eigenen Front setzen', aim: 'Klick, dann das Ziel anklicken', put: 'wird gesetzt', row: 'klicken oder ziehen, Rechtsklick beendet' },
  en: { title: 'Fortifications', full: 'limit reached', need: 'too expensive', kind: 'at most ' + RT.maxPerFort + ' of a kind', off: 'not in battle', pick: 'Click, then place up to your front', aim: 'Click, then click the target', put: 'placing', row: 'click or drag, right click ends' },
};
const isFull = (c) => (Number(c.forts) || 0) >= (Number(c.maxForts) || 10);
const perKind = (c) => Number(c.maxPerFort) || 4;
const wallsOf = (c) => (c.kinds?.bag || 0) + (c.kinds?.hes || 0); // sandbags and HESCO have a limit of their own

export function fortbar(ctx) {
  const lang = ctx.lang === 'de' ? 'de' : 'en';
  const t = T[lang];
  const max = Number(ctx.maxForts) || 10, n = Number(ctx.forts) || 0, full = isFull(ctx), money = Number(ctx.money) || 0;
  const cards = (ctx.alt ? byPrice(fortCards(true), true) : FORT_CARDS).filter((k) => fortOpen(k, ctx.faction)).map((key) => {
    const price = priceIn(key, ctx.alt), sel = ctx.placing === key;
    const wall = isWall(key), most = wall ? WALL.max : perKind(ctx), have = wall ? wallsOf(ctx) : ctx.kinds?.[key] || 0, many = have >= most;
    const gate = needsJunta(key, ctx.faction, ctx.research), off = !ctx.live || gate || (full && !wall) || many || (money < price && !sel);
    const name = cardName(key, lang);
    const why = !ctx.live ? t.off : gate ? (lang === 'de' ? 'erst „Narco-Junta“ erforschen' : 'research “Narco junta” first') : full && !wall ? t.full : many ? (wall ? t.full : t.kind) : money < price ? t.need : sel ? (wall ? t.row : t.put) : t.pick;
    return `<button type="button" class="hb-card hb-u${off ? ' hb-off' : ''}${sel ? ' hb-sel' : ''}" data-card="${key}" aria-disabled="${off}"${sel ? ' aria-pressed="true"' : ''} aria-label="${esc(`${name} · ${num(price, lang)} $ · ${why}`)}">` +
      `${sceneArt(key, ctx.faction)}<span class="hb-cu-name">${esc(breakable(name))}</span><span class="hb-price">${priceK(price, lang)}</span><b class="hb-count hb-of">${have}/${most}</b></button>`;
  }).join('');
  return `<div class="hb-tick hb-fort${full ? ' hb-full' : ''}" title="${esc(full ? t.full : t.title)}"><span class="hb-tl">${esc(t.title)}</span><b class="hb-ts">${n}/${max}</b></div>` +
    `<div class="hb-cards" role="group" aria-label="${esc(t.title)}">${cards}</div>`;
}

const TT = { de: { title: 'Taktik', off: 'nicht im Kampf', need: 'zu teuer', aim: 'Klick, dann das Ziel anklicken', put: 'Ziel anklicken', used: 'schon eingesetzt', cool: (n) => `bereit in ${n} s` },
  en: { title: 'Tactics', off: 'not in battle', need: 'too expensive', aim: 'Click, then click the target', put: 'click the target', used: 'already used', cool: (n) => `ready in ${n} s` } };
export const TAC_CARDS = ['strike', 'emp', 'gunship', 'nuke', 'para', 'recon', 'drive', 'mines'];
const NOW = { de: 'Klick: sofort anfordern, du steuerst es selbst', en: 'Click to call it in; you control it' };
const blocked = (c, key) => (key === 'nuke' ? c.nukeNo : '') || ''; // the atom bomb: 'used' (one per match)
const cooling = (c, key) => (key === 'strike' ? c.strikeCd : key === 'emp' ? c.empCd : key === 'gunship' ? c.gunCd : c.tacCd?.[key]) || 0;
/** Third menu: tactics (for now only the air strike: click, then click the target). Never counts towards the emplacements. */
export function tacbar(ctx) {
  const lang = ctx.lang === 'de' ? 'de' : 'en', t = TT[lang], money = Number(ctx.money) || 0;
  const cards = TAC_CARDS.filter((key) => tacOpen(key, ctx.faction) && (!ctx.tactics || ctx.tactics.includes(key))).map((key) => { // only the two strikes chosen before the match
    const price = ctx.tacPrices?.[key] ?? priceIn(key, ctx.alt), sel = ctx.placing === key, cd = cooling(ctx, key), no = blocked(ctx, key), off = !ctx.live || cd > 0 || !!no || (money < price && !sel), name = cardName(key, lang);
    const why = !ctx.live ? t.off : no ? t[no] : cd > 0 ? t.cool(cd) : sel ? t.put : money < price ? t.need : key === 'gunship' ? NOW[lang] : t.aim;
    return `<button type="button" class="hb-card hb-u${off ? ' hb-off' : ''}${sel ? ' hb-sel' : ''}" data-card="${key}" aria-disabled="${off}"${sel ? ' aria-pressed="true"' : ''} aria-label="${esc(`${name} · ${num(price, lang)} $ · ${why}`)}">` +
      `${sceneArt(key, ctx.faction)}<span class="hb-cu-name">${esc(breakable(name))}</span><span class="hb-price">${no ? '✓' : cd > 0 ? `${cd} s` : priceK(price, lang)}</span></button>`;
  }).join('');
  return `<div class="hb-tick"><span class="hb-tl">${esc(t.title)}</span></div><div class="hb-cards" role="group" aria-label="${esc(t.title)}">${cards}</div>`;
}

/** Click: select/deselect a card (emplacements and tactics). Locked -> null. */
export function fortbarClick(ctx, el) {
  const card = el?.closest ? el.closest('[data-card]') : el;
  const key = card?.dataset?.card;
  if (!ctx.live || !(fortCards(ctx.alt).includes(key) || TAC_CARDS.includes(key))) return null;
  if (ctx.placing === key) return { type: 'fortSel', key };
  if (cooling(ctx, key) > 0 || blocked(ctx, key)) return null;
  if ((isWall(key) && wallsOf(ctx) >= WALL.max) || (!TAC_CARDS.includes(key) && !isWall(key) && (isFull(ctx) || (ctx.kinds?.[key] || 0) >= perKind(ctx))) || (Number(ctx.money) || 0) < (ctx.tacPrices?.[key] ?? priceIn(key, ctx.alt))) return null;
  return { type: 'fortSel', key };
}
