// tug-draft-ui.js - the screen of the card draft before a match of "Tauziehen" (rules: tug-draft.js). It only shows the state it is given and reports the choice.
import { TUG_TIER, TUG_STRIKES, TUG_TAGS, STRIKE_PIC } from './tug-cards.js';
import { draftRounds, draftCards, DRAFT_TIERS, DRAFT_ROUNDS, DRAFT_MS, DRAFT_REVEAL_MS } from './tug-draft.js';
import { tugName, cardTip, STRIKE_WORDS } from './tug-labels.js';
import { tugLoadoutFor, tugPriceFor } from './tug.js';
import { reel, still } from './tug-reel.js';
import { fitFx, gearCode } from './tug-gear.js';
import { sceneUrl } from './hotbar.js';
import { statIcon } from './stat-icons.js';
import { statsOf, WEAPONS, UNITS } from './sim.js';
import { REKGUN } from './rek.js';
import { tugStats, roleStats } from './tug-stats.js';
import { metres } from './metres.js';

const T = {
  de: { round: (r) => `Wahl ${r} von ${DRAFT_ROUNDS}`, tier: (n) => (n ? `Stufe ${n}` : 'Taktikschlag'), ask: 'Nimm eine Karte. Die andere bekommt dein Gegner.', title: 'Nimm eine der zwei Karten', swap: '1 für dich<br>1 für den Gegner', take: (n) => `Nehmen (Taste ${n})`, mine: '✔ Deine Karte', theirs: 'Geht an den Gegner', wait: 'Gegner wählt noch …', got: 'Vom Gegner bekommen', chosen: '✔ Deine Wahl', you: 'Dein Deck', next: 'kommt hierher', newest: 'neu', close: 'Klick oder Taste schließt', count: (n, all, last) => `${n} von ${all} Einheiten gewählt · die 2 Schläge kommen in Wahl ${last}`, now: (n, all) => `jetzt ${n} von ${all} Einheiten`, step: ['✓ fertig', 'jetzt', 'kommt'], strike: 'Schlag', left: 'noch', unit: 'Sekunden', kind: { men: 'Fußtruppen', veh: 'Fahrzeug', air: 'Luft' }, vs: 'stark gegen', both: 'Gilt nur in dieser Partie, für dich und den Gegner gleich. Ausgelost.', foe: (n) => `Deck von ${n}`, them: 'Gegner', fromFoe: 'vom Gegner', fromYou: 'von dir', back: 'Zurück', secs: (s) => `${s} s`,
    head: 'Kartenwahl', strikes: 'Schläge', hp: 'Leben', dmg: 'Schaden', range: 'Weite', area: 'Radius', cool: 'Pause', boom: 'Explosion', heal: 'Heilt', slows: 'Bremst', tags: { armor: 'Panzer', air: 'Luft', group: 'Masse' }, of5: (n) => `${n} von 5` },
  en: { round: (r) => `Pick ${r} of ${DRAFT_ROUNDS}`, tier: (n) => (n ? `Tier ${n}` : 'Tactical strike'), ask: 'Take one card. Your opponent gets the other one.', title: 'Take one of the two cards', swap: '1 for you<br>1 for your foe', take: (n) => `Take (key ${n})`, mine: '✔ Your card', theirs: 'Goes to opponent', wait: 'Opponent is still choosing …', got: 'Received from opponent', chosen: '✔ Your pick', you: 'Your deck', next: 'goes here', newest: 'new', close: 'Click or press a key to close', count: (n, all, last) => `${n} of ${all} units chosen · the 2 strikes come in pick ${last}`, now: (n, all) => `now ${n} of ${all} units`, step: ['✓ done', 'now', 'next'], strike: 'Strike', left: 'still', unit: 'seconds', kind: { men: 'Infantry', veh: 'Vehicle', air: 'Air' }, vs: 'strong against', both: 'Only in this match, the same for you and your opponent. Drawn by lot.', foe: (n) => `Deck of ${n}`, them: 'Opponent', fromFoe: 'from opponent', fromYou: 'from you', back: 'Back', secs: (s) => `${s} s`,
    head: 'Card draft', strikes: 'Strikes', hp: 'Health', dmg: 'Damage', range: 'Range', area: 'Radius', cool: 'Cooldown', boom: 'Explosion', heal: 'Heals', slows: 'Slows', tags: { armor: 'Tanks', air: 'Air', group: 'Groups' }, of5: (n) => `${n} of 5` },
};
// the pictures of this screen (400 x 320, the whole figure or vehicle in the middle); a key without one keeps the picture of the hotbar (test/tug-draft-pics.test.ts)
export const SHOTS = {
  unit: new Set('ak apc bab bik bku btr dar dhe dro eli fco flame gl gue gur hal hmr jav kol lob mas med mini mol nar nin pkr plz rek rkt rpg rsn shm sic snk snp spr tec tgr uzi vol vos zar'.split(' ')),
  strike: new Set(['salvo', 'airstrike', 'emp', 'fire']),
};
export function draftPic(k) {
  const dir = SHOTS.strike.has(k) ? 'strike' : SHOTS.unit.has(k) ? 'unit' : null;
  return dir ? { url: `/img/tug/cut/${dir}/${k}.webp`, cls: 'tgk-shot' } : { url: sceneUrl(STRIKE_PIC[k] ?? k, 'aegis'), cls: '' };
}
// the pictures are cut out; one background stands behind all of them
const pic = (k) => { const p = draftPic(k); return `<i class="${p.cls}" style="background-image:url(${p.url})${p.cls ? ',url(/img/tug/bg.webp)' : ''}"></i>`; };
// what a plus or minus mark does, in a sentence; [icon]: [key in fitFx, German, English]
const WHY = {
  dmg: ['dm', (n, up) => `Macht <b>${n} % ${up ? 'mehr' : 'weniger'} Schaden</b> als normal.`, (n, up) => `Deals <b>${n} % ${up ? 'more' : 'less'} damage</b> than normal.`],
  rate: ['rof', (n, up) => `Schießt <b>${n} % ${up ? 'öfter' : 'seltener'}</b> als normal.`, (n, up) => `Fires <b>${n} % ${up ? 'more' : 'less'} often</b> than normal.`],
  range: ['rm', (n, up) => `Schießt <b>${n} % ${up ? 'weiter' : 'kürzer'}</b> als normal.`, (n, up) => `Shoots <b>${n} % ${up ? 'farther' : 'shorter'}</b> than normal.`],
  speed: ['sm', (n, up) => `Ist <b>${n} % ${up ? 'schneller' : 'langsamer'}</b> als normal und kommt ${up ? 'früher' : 'später'} an der Front an.`, (n, up) => `Is <b>${n} % ${up ? 'faster' : 'slower'}</b> than normal and reaches the front ${up ? 'sooner' : 'later'}.`],
  hp: ['hp', (n, up) => `Hält <b>${n} % ${up ? 'mehr' : 'weniger'}</b> aus als normal.`, (n, up) => `Takes <b>${n} % ${up ? 'more' : 'less'}</b> than normal.`],
  armor: ['pz', (n) => `Jeder Treffer macht <b>${n} Schaden weniger</b>.`, (n) => `Every hit does <b>${n} less damage</b>.`],
  pen: ['pen', (n) => `Übergeht <b>${n} Panzerung</b> des Ziels.`, (n) => `Ignores <b>${n} armor</b> of the target.`],
  regen: ['regen', (n) => `Heilt sich um <b>${n} % Leben je Sekunde</b>.`, (n) => `Heals <b>${n} % health per second</b>.`],
};
// the reveal of a round (DRAFT_REVEAL_MS): the own card, then the one from the opponent beside it, then both fly to their place in the deck
const GIFT_AT = 1100, FLY_AT = 3400, FLY_MS = 750, CLOSE_GUARD = 300; // CLOSE_GUARD: the second click of a double click on a card does not close it
const UNIT_TOTAL = DRAFT_TIERS.filter(Boolean).length * 2;
const TIERS = [1, 2, 3, 4, 0]; // the fields of the screen; 0: the tactical strikes
const ROMAN = ['⚡', 'I', 'II', 'III', 'IV'];
const BOLT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4 14h6l-1 8 10-13h-6z"/></svg>';
const mark5 = (tier) => (tier ? ROMAN[tier] : BOLT);
// health, damage per second and range of every unit; the bars of a card show in which fifth of all units it stands
let table = null;
function barsOf(key) {
  table ??= Object.fromEntries(Object.keys(TUG_TIER).map((k) => {
    const d = roleStats(k === 'rek' ? REKGUN : tugStats(statsOf(WEAPONS[k] ? 'sol' : k, WEAPONS[k] ? k : undefined), k), k);
    return [k, { hp: d.hp, dmg: d.d && d.cd ? d.d / d.cd : 0, range: d.r, boom: !!d.boom }];
  }));
  const own = table[key], all = Object.values(table);
  const fifth = (f) => (own[f] ? Math.max(1, Math.ceil((all.filter((o) => o[f] <= own[f]).length / all.length) * 5)) : 0);
  return { hp: fifth('hp'), dmg: fifth('dmg'), range: fifth('range'), boom: own.boom };
}
const tierOf = (k) => TUG_TIER[k] ?? 0; // 0: a tactical strike
const LAND = [1400, 2200]; // ms until the left and the right reel stop
const face = (k) => { const p = draftPic(k); return `<s class="${p.cls}" style="background-image:url(${p.url})${p.cls ? ',url(/img/tug/bg.webp)' : ''}"></s>`; };
/** Other cards of the same kind rolling past, the result first. */
function faces(k) {
  const pool = Object.keys(TUG_TIER[k] ? TUG_TIER : TUG_STRIKES).filter((o) => o !== k && TUG_TIER[o] === TUG_TIER[k]);
  return [k, ...Array.from({ length: 11 }, () => pool[(Math.random() * pool.length) | 0] ?? k)].map(face);
}

/** The last seconds of a choice that is still open: the second to warn about (3, 2, 1), otherwise 0. */
export const warnSecond = (left, open) => (open && left > 0 && Math.ceil(left) <= 3 ? Math.ceil(left) : 0);
const PC = '(min-width:701px) and (min-height:541px) and (pointer:fine)'; // the big clock and its warning: PC only (tug-draft-ui.css)

/** side: the own seat; foe: the opponent's name; onPick(round, i); onLeave(): the button "back" (none: no button).
 *  gear(seed, card): the plus and minus marks of a card (standard: the rules, tugLoadoutFor).
 *  instant: choose the first card at once (automated browsers). Returns { update({ picks, mine, left }), dispose() }. */
export function createDraftView(parent, { lang, seed, event, side, foe, onPick, onLeave, instant, gear = tugLoadoutFor }) {
  const l = lang === 'de' ? 'de' : 'en', t = T[l], rounds = draftRounds(seed, event);
  const name = (k) => STRIKE_WORDS[l][k]?.[0] ?? tugName(k, l);
  const about = (k) => STRIKE_WORDS[l][k] ? `${STRIKE_WORDS[l][k][1]} · ${TUG_STRIKES[k].cool} s` : cardTip(k, l, true).split(' · ').slice(1).join(' · ');
  const price = (k) => `${(STRIKE_WORDS[l][k] ? TUG_STRIKES[k].price : tugPriceFor(seed, k, event)).toLocaleString(l)}\u00a0$`; // as the rules of this match charge it (the event included)
  /** The plus and minus marks; hovering one opens its explanation (styled, no tooltip of the browser). */
  function marks(k) {
    const list = STRIKE_WORDS[l][k] ? [] : gear(seed, k);
    if (!list.length) return '';
    const fx = fitFx(gearCode(seed, k)) ?? {};
    return `<u class="tgr-gear">${list.map((g) => {
      const [key, de, en] = WHY[g.icon] ?? [], v = fx[key] ?? 0, percent = !['pz', 'pen', 'regen'].includes(key);
      const n = percent ? Math.round(Math.abs(v - 1) * 100) : key === 'regen' ? Math.round(v * 1000) / 10 : v;
      const head = `${g.plus ? '+' : '−'} ${g.label[l]}`, why = v ? (l === 'de' ? de : en)(n.toLocaleString(l), percent ? v > 1 === (g.icon !== 'cd') : true) : '';
      return `<s class="${g.plus ? 'tg-plus' : 'tg-minus'}" role="img" aria-label="${head}. ${why.replace(/<\/?b>/g, '')}"><var>${statIcon(g.icon)}</var><small>${g.label[l]}</small><span class="tgk-tip" aria-hidden="true"><strong>${head}</strong><span>${why}</span><span class="tgk-note">${t.both}</span></span></s>`;
    }).join('')}</u>`;
  }
  const gearText = (k) => (STRIKE_WORDS[l][k] ? '' : gear(seed, k).map((g) => `${g.plus ? '+' : '−'} ${g.label[l]}`).join(', '));
  const row = (icon, word, value, label) => `<span class="tgk-row" role="img" aria-label="${word}: ${label}">${statIcon(icon)}<span class="tgk-word">${word}</span>${value}</span>`;
  const bar = (icon, word, n) => row(icon, word, `<span class="tgk-bar">${[1, 2, 3, 4, 5].map((x) => `<i${x <= n ? ' class="on"' : ''}></i>`).join('')}</span>`, t.of5(n));
  const num = (icon, word, value) => row(icon, word, `<strong>${value}</strong>`, value);
  /** The lines under the name: three bars for a unit, symbols with their numbers for a tactical strike. */
  function facts(k) {
    if (STRIKE_WORDS[l][k]) {
      const x = TUG_STRIKES[k];
      return num('dmg', t.dmg, x.dmg ? `${x.dmg}${x.shots > 1 ? ` × ${x.shots}` : ''}` : t.slows) + num('splash', t.area, metres(x.r, l)) + num('cd', t.cool, t.secs(x.cool));
    }
    const b = barsOf(k);
    return bar('hp', t.hp, b.hp) + (k === 'med' ? num('heal', t.dmg, t.heal) : b.boom ? num('splash', t.dmg, t.boom) : bar('dmg', t.dmg, b.dmg)) + bar('range', t.range, b.range);
  }
  /** One line under the name: what it is and what it is strong against; a tactical strike says what it does. */
  function kind(k) {
    if (STRIKE_WORDS[l][k]) return `<span class="tgk-about">${STRIKE_WORDS[l][k][1]}</span>`;
    const own = UNITS[k]?.air ? 'air' : WEAPONS[k] || k === 'rek' ? 'men' : 'veh', vs = (TUG_TAGS[k] ?? []).map((g) => t.tags[g]).join(', ');
    return `<span class="tgk-about">${statIcon(own)}<span>${t.kind[own]}${vs ? ` · ${t.vs} <b>${vs}</b>` : ''}</span></span>`;
  }
  const body = (k) => { const p = draftPic(k); return `<span class="tgk-art"><i class="tgk-pic ${p.cls}" style="background-image:url(${p.url})"></i>${marks(k)}</span>`
    + `<span class="tgk-info"><b class="tgk-name">${name(k)}</b>${kind(k)}<span class="tgk-facts">${facts(k)}</span><strong class="tgk-price">${price(k).replace(/\s*\$$/, '')}<u>$</u></strong></span>`; };
  const box = document.createElement('div'); box.className = 'tg-screen tg-draftwin'; box.tabIndex = -1;
  const steps = DRAFT_TIERS.map((tier, r) => `<div class="tgk-step" data-tier="${tier}" data-round="${r}"><i></i><b><span>${r + 1}.</span> <span>${tier ? `${t.tier(tier).split(' ')[0]} ${ROMAN[tier]}` : t.strike}</span></b><span class="tgk-state"></span></div>`).join('');
  box.innerHTML = `<div class="tg-box tg-draft" role="group" aria-label="${t.head}"><header class="tgk-head"><b class="tgk-num"></b><div class="tgk-title"><p class="tgr-round" aria-live="polite"></p><h2></h2></div>`
    + `<div class="tgk-steps" aria-hidden="true">${steps}</div><div class="tgk-clock"><span aria-hidden="true">${t.left}</span><div class="tgr-time" role="timer"><s></s></div><span aria-hidden="true">${t.unit}</span></div>`
    + (onLeave ? `<footer><button type="button" data-leave="1">${t.back}</button></footer>` : '') + '</header>'
    + `<div class="tgr-pair" aria-label="${t.ask}">${[0, 1].map((i) => `<button type="button" class="tgk-card" data-pick="${i}"></button>`).join('')}<div class="tgk-swap"><span aria-hidden="true">⇄</span><p class="tgr-ask"></p></div></div>`
    + '<section class="tgr-decks"></section></div>';
  parent.append(box);
  const $ = (q) => box.querySelector(q);
  let shown = -1, done = -1, mine = null, sent = -1, alive = true;
  let spinning = false, timers = [], reels = [], warned = '', peek = null, sheet = null, sheetTimers = [], opened = 0, after = null; // after: what follows the reveal of the last round
  /** Stops the machine: both cards stand as they are. */
  function settle() {
    timers.forEach(clearTimeout); reels.forEach((off) => off()); timers = []; reels = []; spinning = false;
    for (const b of box.querySelectorAll('[data-pick]')) b.classList.remove('tgr-spin', 'tgr-land');
  }
  function uncover() {
    sheetTimers.forEach(clearTimeout); sheetTimers = [];
    sheet?.remove(); sheet = null;
  }
  /** The reveal is over (its time or a click or key). */
  function closeReveal() { uncover(); const go = after; after = null; go?.(); }
  /** The round r is over: the own card large, then the one received beside it, then both fly into the deck. It goes by itself or with any click or key. */
  function reveal(r, picks) {
    uncover();
    const got = draftCards(rounds, picks, side)[r], tier = DRAFT_TIERS[r];
    const half = (w, k, c) => `<section class="${c}"><h2>${w}</h2><div class="tgk-card" data-tier="${tier}"><span class="tgk-art"><i class="tgk-pic ${draftPic(k).cls}" style="background-image:url(${draftPic(k).url})"></i></span><b class="tgk-name">${name(k)}</b><strong class="tgk-price">${price(k).replace(/\s*\$$/, '')}<u>$</u></strong></div></section>`;
    sheet = document.createElement('div'); sheet.className = 'tgk-reveal'; sheet.dataset.tier = tier;
    sheet.innerHTML = `<div role="status"><p class="tgk-rev-round">${t.round(r + 1)}</p><div class="tgk-sides">${half(t.chosen.replace('✔ ', ''), got.own, 'tgr-own')}${half(t.got, got.gift, 'tgr-gift')}</div>`
      + `<section class="tgr-decks">${deck(picks, t.now(units(picks), UNIT_TOTAL), false)}</section><p class="tgk-rev-hint">${t.close}</p></div>`;
    box.append(sheet);
    opened = performance.now();
    const gift = sheet.querySelector('.tgr-gift'), slots = ['.tgk-slot.new:not(.tgk-gift)', '.tgk-slot.new.tgk-gift'].map((q) => sheet.querySelector(q));
    gift.classList.add('tgr-hidden');
    for (const x of slots) x?.classList.add('tgr-wait');
    const sound = (k) => window.hexfront?.sound?.ui?.(k);
    sound('sitlock');
    sheetTimers.push(setTimeout(() => { gift.classList.remove('tgr-hidden'); gift.classList.add('tgr-in'); sound('sitfoelock'); }, GIFT_AT));
    sheetTimers.push(setTimeout(() => fly(slots), FLY_AT));
    sheetTimers.push(setTimeout(closeReveal, DRAFT_REVEAL_MS));
  }
  /** Both cards shrink into their slot of the deck; the slot shows its card when they arrive. */
  function fly(slots) {
    const land = (x) => x?.classList.remove('tgr-wait');
    [...sheet.querySelectorAll('.tgk-sides .tgk-card')].forEach((card, i) => {
      const to = slots[i];
      if (!to || !card.animate || still()) return land(to);
      const a = card.getBoundingClientRect(), b = to.getBoundingClientRect(), z = a.width / card.offsetWidth || 1;
      const dx = (b.left + b.width / 2 - a.left - a.width / 2) / z, dy = (b.top + b.height / 2 - a.top - a.height / 2) / z;
      card.classList.add('tgr-fly');
      card.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px,${dy}px) scale(${b.width / a.width})`, opacity: .9 }], { duration: FLY_MS, easing: 'cubic-bezier(.5,0,.25,1)', fill: 'forwards' });
      sheetTimers.push(setTimeout(() => { card.style.visibility = 'hidden'; land(to); }, FLY_MS));
    });
  }
  /** A new round: both reels roll and stop one after the other; no choice before that. */
  function spin() {
    spinning = true;
    for (const b of box.querySelectorAll('[data-pick]')) {
      const i = +b.dataset.pick;
      b.classList.add('tgr-spin');
      reels.push(reel(b.querySelector('.tgk-pic'), faces(b.dataset.key), LAND[i]));
      timers.push(setTimeout(() => {
        b.classList.remove('tgr-spin'); b.classList.add('tgr-land'); reels[i]?.();
        window.hexfront?.sound?.ui?.(i ? 'sitlock' : 'select');
        if (i === LAND.length - 1) { spinning = false; mark(); }
      }, LAND[i]));
    }
    mark();
  }
  const choose = (i) => {
    if (!alive || sheet || spinning || mine !== null || sent === shown || shown >= DRAFT_ROUNDS) return;
    sent = shown; mine = i; mark(); window.hexfront?.sound?.ui?.('order');
    onPick(shown, i);
  };
  const dismiss = () => { if (performance.now() - opened > CLOSE_GUARD) closeReveal(); };
  box.addEventListener('click', (e) => {
    if (sheet) { dismiss(); return; }
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.leave) onLeave(); else if (b.dataset.pick !== undefined) choose(+b.dataset.pick);
  });
  box.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (sheet) { if (!e.repeat) dismiss(); return; }
    if (e.key === '1' || e.key === '2') choose(+e.key - 1);
    else if (e.key === 'Escape') onLeave?.();
  });
  // the card under the pointer shows what a click would do with both
  box.addEventListener('pointerover', (e) => {
    const b = e.target.closest?.('[data-pick]'), i = b ? +b.dataset.pick : null;
    if (i !== peek) { peek = i; if (shown >= 0) mark(); }
  });
  function mark() {
    for (const b of box.querySelectorAll('[data-pick]')) {
      const i = +b.dataset.pick;
      b.classList.toggle('tgr-mine', mine === i); b.classList.toggle('tgr-theirs', mine !== null && mine !== i);
      const away = mine === null && !spinning && peek !== null && peek !== i;
      b.classList.toggle('tgr-away', away);
      b.querySelector('.tgk-flag').textContent = mine === null ? (away ? t.theirs : t.take(i + 1)) : mine === i ? t.mine : t.theirs;
      b.disabled = spinning || mine !== null;
      b.setAttribute('aria-label', spinning ? t.head : [b.querySelector('.tgk-flag').textContent, b.dataset.about].join(' · '));
    }
    $('.tgr-ask').innerHTML = mine === null ? t.swap : t.wait;
    box.classList.toggle('tgk-waiting', mine !== null);
    $('.tgr-round').textContent = `${t.round(shown + 1)} · ${t.tier(DRAFT_TIERS[shown])}`;
    $('.tg-draft h2').textContent = mine === null ? t.title : t.wait;
  }
  function cards(r) {
    const pair = rounds[r][side], tier = DRAFT_TIERS[r];
    for (const b of box.querySelectorAll('[data-pick]')) {
      const k = pair[+b.dataset.pick];
      b.dataset.key = k;
      b.dataset.about = [name(k), price(k), about(k), gearText(k)].filter(Boolean).join(' · ');
      b.innerHTML = `<span class="tgk-flag"></span>${body(k)}`;
    }
    box.dataset.tier = tier;
    $('.tgk-num').innerHTML = mark5(tier);
    for (const d of box.querySelectorAll('.tgk-step')) {
      const x = +d.dataset.round, state = x < r ? 0 : x === r ? 1 : 2;
      d.classList.toggle('done', state === 0); d.classList.toggle('cur', state === 1);
      d.querySelector('.tgk-state').textContent = t.step[state];
    }
  }
  const label = (k, note) => [name(k), price(k), gearText(k), note].filter(Boolean).join(' · ');
  const slot = (k, note, { cls = '', named = false, text = '' } = {}) => (k
    ? `<span class="tgk-slot f${note ? ' tgk-gift' : ''}${cls}" role="img" aria-label="${label(k, note)}">${pic(k)}${note ? '<q aria-hidden="true">⇄</q>' : ''}${named ? `<b aria-hidden="true">${name(k)}</b>` : ''}</span>`
    : `<span class="tgk-slot${cls}" aria-hidden="true">${text}</span>`);
  const cardsOf = (picks, s) => draftCards(rounds, picks, s).flatMap((c, r) => [[c.own, '', r], [c.gift, s === side ? t.fromFoe : t.fromYou, r]]).sort((p, q) => (tierOf(p[0]) || 5) - (tierOf(q[0]) || 5));
  const units = (picks) => cardsOf(picks, side).filter(([k]) => tierOf(k)).length;
  /** The own deck by tiers and strikes; the two cards of the last round are marked. ahead: show where the next one goes. */
  function deck(picks, count, ahead) {
    const mineNow = cardsOf(picks, side), now = ahead ? DRAFT_TIERS[picks.length] : undefined;
    const fields = TIERS.map((tier) => {
      const size = DRAFT_TIERS.filter((x) => x === tier).length * 2, have = mineNow.filter(([k]) => tierOf(k) === tier);
      const slots = Array.from({ length: size }, (_, i) => {
        const [k, note, r] = have[i] ?? [], next = tier === now && i === have.length;
        return slot(k, note, { named: true, cls: k ? (r === picks.length - 1 ? ' new' : '') : next ? ' next' : '', text: next ? t.next : '' });
      });
      return `<div class="tgk-tier${tier === (ahead ? now : DRAFT_TIERS[picks.length - 1]) ? ' now' : ''}" data-tier="${tier}"><h4>${tier ? `${t.tier(tier).split(' ')[0]} ${ROMAN[tier]}` : `${BOLT} ${t.strikes}`}</h4><div>${slots.join('')}</div></div>`;
    });
    return `<div class="tgk-line"><h3>${t.you}</h3><span>${count}</span></div><div class="tgk-fields" data-deck="${side}">${fields.join('')}</div>`;
  }
  function history(picks) {
    const theirs = cardsOf(picks, 1 - side);
    const foes = Array.from({ length: DRAFT_ROUNDS * 2 }, (_, i) => slot(theirs[i]?.[0], theirs[i]?.[1])).join('');
    $('.tgr-decks').innerHTML = `${deck(picks, t.count(units(picks), UNIT_TOTAL, DRAFT_ROUNDS), picks.length < DRAFT_ROUNDS)}<div class="tgk-foe" data-deck="${1 - side}" role="group" aria-label="${t.foe(foe)}"><h3>${t.them}</h3>${foes}</div>`;
  }
  return {
    update({ picks, mine: m, left }) {
      if (!alive) return;
      const r = picks.length;
      if (done !== r) { done = r; history(picks); }
      if (r < DRAFT_ROUNDS && shown !== r) {
        const after = shown >= 0 && shown === r - 1; // the round before was on this screen
        shown = r; mine = m ?? null; peek = null; settle(); uncover(); cards(r); mark(); box.focus({ preventScroll: true });
        const fresh = !instant && mine === null && left > DRAFT_MS / 1000 - 5; // a page loaded late in a round shows the cards at once
        if (fresh && after && !box.closest('.tu-on')) reveal(r - 1, picks);
        else if (fresh && !still()) spin();
      } else if (m !== null && m !== undefined && mine === null) { mine = m; settle(); mark(); }
      const s = Math.max(0, Math.min(DRAFT_MS / 1000, left));
      const clock = $('.tgr-time');
      clock.style.setProperty('--p', s / (DRAFT_MS / 1000));
      clock.setAttribute('aria-label', t.secs(Math.ceil(s)));
      $('.tgr-time s').textContent = Math.ceil(s);
      const warn = window.matchMedia?.(PC).matches && !box.closest('.tu-on') ? warnSecond(s, r < DRAFT_ROUNDS && mine === null) : 0;
      clock.classList.toggle('tgr-urgent', warn > 0);
      if (warn && warned !== `${r}:${warn}`) { // once per second; the game's own sound follows the effects volume and mute
        warned = `${r}:${warn}`; window.hexfront?.sound?.ui?.('sitlast');
        clock.classList.remove('tgr-beat'); void clock.offsetWidth; clock.classList.add('tgr-beat');
      }
      if (instant) choose(0);
    },
    /** The last round is over: it is revealed like the others, then go() starts the match. */
    finish(picks, go) {
      if (!alive) return;
      done = picks.length; settle(); history(picks);
      if (instant || box.closest('.tu-on')) return go();
      after = go; reveal(picks.length - 1, picks); box.focus({ preventScroll: true });
    },
    dispose() { alive = false; after = null; settle(); uncover(); box.remove(); },
  };
}
