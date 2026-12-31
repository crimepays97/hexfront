// tug-draft-ui.js - the screen of the card draft before a match of "Tauziehen" (rules: tug-draft.js). It only shows the state it is given and reports the choice.
import { TUG_TIER, TUG_STRIKES, TUG_TAGS, STRIKE_PIC } from './tug-cards.js';
import { draftRounds, draftCards, DRAFT_TIERS, DRAFT_ROUNDS, DRAFT_MS } from './tug-draft.js';
import { tugName, cardTip, STRIKE_WORDS } from './tug-labels.js';
import { tugLoadoutFor, tugPriceFor } from './tug.js';
import { reel, still, gearHtml } from './tug-reel.js';
import { sceneUrl } from './hotbar.js';
import { statIcon } from './stat-icons.js';
import { statsOf, WEAPONS } from './sim.js';
import { REKGUN } from './rek.js';
import { tugStats, roleStats } from './tug-stats.js';
import { metres } from './metres.js';

const T = {
  de: { round: (r) => `Wahl ${r} von ${DRAFT_ROUNDS}`, tier: (n) => (n ? `Stufe ${n}` : 'Taktikschlag'), ask: 'Nimm eine Karte. Die andere bekommt dein Gegner.', swap: '1 für dich<br>1 für Gegner', take: 'Nehmen', mine: '✔ Deine Karte', theirs: 'Geht an den Gegner ▶', wait: 'Gegner wählt noch …', got: 'Vom Gegner bekommen', kept: 'Zuletzt genommen', you: 'Dein Deck', foe: (n) => `Deck von ${n}`, them: 'Gegner', fromFoe: 'vom Gegner', fromYou: 'von dir', back: 'Zurück', secs: (s) => `${s} s`,
    head: 'Kartenwahl', strikes: 'Schläge', hp: 'Leben', dmg: 'Schaden', range: 'Weite', area: 'Radius', cool: 'Pause', boom: 'Explosion', heal: 'Heilt', slows: 'Bremst', tags: { armor: 'Panzer', air: 'Luft', group: 'Masse' }, of5: (n) => `${n} von 5` },
  en: { round: (r) => `Pick ${r} of ${DRAFT_ROUNDS}`, tier: (n) => (n ? `Tier ${n}` : 'Tactical strike'), ask: 'Take one card. Your opponent gets the other one.', swap: '1 for you<br>1 for foe', take: 'Take', mine: '✔ Your card', theirs: 'Goes to opponent ▶', wait: 'Opponent is still choosing …', got: 'Received from opponent', kept: 'Last taken', you: 'Your deck', foe: (n) => `Deck of ${n}`, them: 'Opponent', fromFoe: 'from opponent', fromYou: 'from you', back: 'Back', secs: (s) => `${s} s`,
    head: 'Card draft', strikes: 'Strikes', hp: 'Health', dmg: 'Damage', range: 'Range', area: 'Radius', cool: 'Cooldown', boom: 'Explosion', heal: 'Heals', slows: 'Slows', tags: { armor: 'Tanks', air: 'Air', group: 'Groups' }, of5: (n) => `${n} of 5` },
};
// the pictures of this screen (400 x 320, the whole figure or vehicle in the middle); a key without one keeps the picture of the hotbar (test/tug-draft-pics.test.ts)
export const SHOTS = {
  unit: new Set('ak apc bab bik bku btr dar dhe dro eli fco flame gl gue gur hal hmr jav kol lob mas med mini mol nar nin pkr plz rek rkt rpg rsn shm sic snk snp spr tec tgr uzi vol vos zar'.split(' ')),
  strike: new Set(['salvo', 'airstrike', 'emp', 'fire']),
};
export function draftPic(k) {
  const dir = SHOTS.strike.has(k) ? 'strike' : SHOTS.unit.has(k) ? 'unit' : null;
  return dir ? { url: `/img/tug/${dir}/${k}.webp`, cls: 'tgk-shot' } : { url: sceneUrl(STRIKE_PIC[k] ?? k, 'aegis'), cls: '' };
}
// the small squares have nothing behind them: the upper and lower edge of the picture go on as plain colour
const pic = (k) => { const p = draftPic(k); return `<i class="${p.cls}" style="background-image:url(${p.url})${p.cls ? ',linear-gradient(#5d4b33 50%,#241d13 50%)' : ''}"></i>`; };
const TIERS = [1, 2, 3, 4, 0]; // the fields of the screen; 0: the tactical strikes
const ROMAN = ['⚡', 'I', 'II', 'III', 'IV'];
const BOLT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4 14h6l-1 8 10-13h-6z"/></svg>';
const mark5 = (tier) => (tier ? ROMAN[tier] : BOLT);
const TAG_ICON = { armor: 'veh', air: 'air', group: 'men' };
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
const face = (k) => { const p = draftPic(k); return `<s class="${p.cls}" style="background-image:url(${p.url})"></s>`; };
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
  const marks = (k) => (STRIKE_WORDS[l][k] ? '' : gearHtml(gear(seed, k), 'tgr-gear', true, l, true));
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
  const tags = (k) => (TUG_TAGS[k] ?? []).map((g) => `<span>${statIcon(TAG_ICON[g])}<b>${t.tags[g]}</b></span>`).join('');
  const box = document.createElement('div'); box.className = 'tg-screen tg-draftwin'; box.tabIndex = -1;
  const steps = TIERS.map((tier) => `<div class="tgk-step" data-tier="${tier}" style="flex:${DRAFT_TIERS.filter((x) => x === tier).length}"><div>${DRAFT_TIERS.map((x, r) => (x === tier ? `<i data-round="${r}"></i>` : '')).join('')}</div><b>${mark5(tier)}</b></div>`).join('');
  box.innerHTML = `<div class="tg-box tg-draft" role="group" aria-label="${t.head}"><header class="tgk-head"><b class="tgk-num"></b><div class="tgk-title"><p class="tgr-round" aria-live="polite"></p><h2></h2></div>`
    + `<div class="tgk-steps" aria-hidden="true">${steps}</div><div class="tgr-time" role="timer"><s></s></div>`
    + (onLeave ? `<footer><button type="button" data-leave="1">${t.back}</button></footer>` : '') + '</header>'
    + `<div class="tgr-pair" aria-label="${t.ask}">${[0, 1].map((i) => `<button type="button" class="tgk-card" data-pick="${i}"></button>`).join('')}<div class="tgk-swap"><span aria-hidden="true">⇄</span><p class="tgr-ask"></p></div></div>`
    + '<section class="tgr-decks"></section></div>';
  parent.append(box);
  const $ = (q) => box.querySelector(q);
  let shown = -1, done = -1, mine = null, sent = -1, alive = true;
  let spinning = false, timers = [], reels = [], warned = '';
  /** Stops the machine: both cards stand as they are. */
  function settle() {
    timers.forEach(clearTimeout); reels.forEach((off) => off()); timers = []; reels = []; spinning = false;
    for (const b of box.querySelectorAll('[data-pick]')) b.classList.remove('tgr-spin', 'tgr-land');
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
    if (!alive || spinning || mine !== null || sent === shown || shown >= DRAFT_ROUNDS) return;
    sent = shown; mine = i; mark(); window.hexfront?.sound?.ui?.('order');
    onPick(shown, i);
  };
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.leave) onLeave(); else if (b.dataset.pick !== undefined) choose(+b.dataset.pick);
  });
  box.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === '1' || e.key === '2') choose(+e.key - 1);
    else if (e.key === 'Escape') onLeave?.();
  });
  function mark() {
    for (const b of box.querySelectorAll('[data-pick]')) {
      const i = +b.dataset.pick;
      b.classList.toggle('tgr-mine', mine === i); b.classList.toggle('tgr-theirs', mine !== null && mine !== i);
      b.querySelector('.tgk-flag').textContent = mine === null ? t.take : mine === i ? t.mine : t.theirs;
      b.disabled = spinning || mine !== null;
      b.setAttribute('aria-label', spinning ? t.head : [b.querySelector('.tgk-flag').textContent, b.dataset.about].join(' · '));
    }
    $('.tgr-ask').innerHTML = mine === null ? t.swap : t.wait;
    box.classList.toggle('tgk-waiting', mine !== null);
    $('.tgr-round').textContent = mine === null ? t.round(shown + 1) : t.wait;
  }
  function cards(r) {
    const pair = rounds[r][side], tier = DRAFT_TIERS[r];
    for (const b of box.querySelectorAll('[data-pick]')) {
      const k = pair[+b.dataset.pick], strike = !!STRIKE_WORDS[l][k], p = draftPic(k);
      b.dataset.key = k;
      b.dataset.about = [name(k), price(k), about(k), gearText(k)].filter(Boolean).join(' · ');
      b.innerHTML = `<span class="tgk-flag"></span><span class="tgk-art"><i class="tgk-pic ${p.cls}" style="background-image:url(${p.url})"></i><kbd>${+b.dataset.pick + 1}</kbd>${marks(k)}</span>`
        + `<span class="tgk-info"><b class="tgk-name">${name(k)}</b><span class="tgk-tags">${tags(k)}</span>${strike ? `<span class="tgk-about">${STRIKE_WORDS[l][k][1]}</span>` : ''}<span class="tgk-facts">${facts(k)}</span><strong class="tgk-price">${price(k).replace(/\s*\$$/, '')}<u>$</u></strong></span>`;
    }
    box.dataset.tier = tier;
    $('.tgk-num').innerHTML = mark5(tier);
    $('.tg-draft h2').textContent = t.tier(tier);
    for (const i of box.querySelectorAll('[data-round]')) { i.classList.toggle('done', +i.dataset.round < r); i.classList.toggle('cur', +i.dataset.round === r); }
    for (const d of box.querySelectorAll('.tgk-step')) d.classList.toggle('now', +d.dataset.tier === tier);
  }
  const label = (k, note) => [name(k), price(k), gearText(k), note].filter(Boolean).join(' · ');
  const slot = (k, note, cls = '') => (k ? `<span class="tgk-slot f${note ? ' tgk-gift' : ''}" role="img" aria-label="${label(k, note)}">${pic(k)}${note ? '<q aria-hidden="true">⇄</q>' : ''}</span>` : `<span class="tgk-slot${cls ? ' next' : ''}" aria-hidden="true">${cls}</span>`);
  function history(picks) {
    const all = [0, 1].map((s) => draftCards(rounds, picks, s).flatMap((c) => [[c.own, ''], [c.gift, s === side ? t.fromFoe : t.fromYou]]).sort((p, q) => (tierOf(p[0]) || 5) - (tierOf(q[0]) || 5)));
    const now = DRAFT_TIERS[picks.length];
    const fields = TIERS.map((tier) => {
      const size = DRAFT_TIERS.filter((x) => x === tier).length * 2, have = all[side].filter(([k]) => tierOf(k) === tier);
      const slots = Array.from({ length: size }, (_, i) => slot(have[i]?.[0], have[i]?.[1], tier === now && i - have.length === 0 ? '+' : tier === now && i - have.length === 1 ? '⇄' : ''));
      return `<div class="tgk-tier${tier === now ? ' now' : ''}" data-tier="${tier}"><h4>${tier ? `${t.tier(tier).split(' ')[0]} ${ROMAN[tier]}` : t.strikes}</h4><div>${slots.join('')}</div></div>`;
    });
    const last = draftCards(rounds, picks, side)[picks.length - 1];
    const note = last ? [[t.kept, last.own, ''], [t.got, last.gift, ' tgk-got']].map(([w, k, c]) => `<figure class="tgr-last${c}">${pic(k)}<figcaption>${w}: <b>${name(k)} · ${price(k)}</b></figcaption></figure>`).join('') : '';
    const foes = Array.from({ length: DRAFT_ROUNDS * 2 }, (_, i) => slot(all[1 - side][i]?.[0], all[1 - side][i]?.[1])).join('');
    $('.tgr-decks').innerHTML = `<div class="tgk-line"><h3>${t.you}</h3>${note}</div><div class="tgk-fields" data-deck="${side}">${fields.join('')}</div><div class="tgk-foe" data-deck="${1 - side}" role="group" aria-label="${t.foe(foe)}"><h3>${t.them}</h3>${foes}</div>`;
  }
  return {
    update({ picks, mine: m, left }) {
      if (!alive) return;
      const r = picks.length;
      if (done !== r) { done = r; history(picks); }
      if (r < DRAFT_ROUNDS && shown !== r) {
        shown = r; mine = m ?? null; settle(); cards(r); mark(); box.focus({ preventScroll: true });
        if (!instant && !still() && mine === null && left > DRAFT_MS / 1000 - 5) spin(); // a page loaded late in a round shows the cards at once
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
    dispose() { alive = false; settle(); box.remove(); },
  };
}
