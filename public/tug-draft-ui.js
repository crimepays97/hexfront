// tug-draft-ui.js - the screen of the card draft before a match of "Tauziehen" (rules: tug-draft.js). It only shows the state it is given and reports the choice.
import { TUG_TIER, TUG_STRIKES, STRIKE_PIC } from './tug-cards.js';
import { draftRounds, draftCards, DRAFT_ROUNDS, DRAFT_MS } from './tug-draft.js';
import { tugName, cardTip, STRIKE_WORDS } from './tug-labels.js';
import { tugPrice } from './tug.js';
import { sceneUrl } from './hotbar.js';

const T = {
  de: { head: 'Kartenwahl', round: (r, tier) => `Wahl ${r} von ${DRAFT_ROUNDS} · ${tier ? `Stufe ${tier}` : 'Taktikschlag'}`, ask: 'Nimm eine Karte. Die andere bekommt dein Gegner.', take: 'Nehmen', mine: 'Für dich', theirs: 'Für den Gegner', wait: 'Gegner wählt noch …', got: 'Vom Gegner bekommen', kept: 'Zuletzt genommen', you: 'Dein Deck', foe: (n) => `Deck von ${n}`, fromFoe: 'vom Gegner', fromYou: 'von dir', back: 'Zurück', secs: (s) => `${s} s` },
  en: { head: 'Card draft', round: (r, tier) => `Pick ${r} of ${DRAFT_ROUNDS} · ${tier ? `tier ${tier}` : 'tactical strike'}`, ask: 'Take one card. Your opponent gets the other one.', take: 'Take', mine: 'Yours', theirs: 'For your opponent', wait: 'Opponent is still choosing …', got: 'Received from opponent', kept: 'Last taken', you: 'Your deck', foe: (n) => `Deck of ${n}`, fromFoe: 'from opponent', fromYou: 'from you', back: 'Back', secs: (s) => `${s} s` },
};
const pic = (k) => `<i style="background-image:url(${sceneUrl(STRIKE_PIC[k] ?? k, 'aegis')})"></i>`;
const tierOf = (k) => TUG_TIER[k] ?? 5; // the tactical strikes stand behind the cards

/** side: the own seat; foe: the opponent's name; onPick(round, i); onLeave(): the button "back" (none: no button).
 *  instant: choose the first card at once (automated browsers). Returns { update({ picks, mine, left }), dispose() }. */
export function createDraftView(parent, { lang, seed, event, side, foe, onPick, onLeave, instant }) {
  const l = lang === 'de' ? 'de' : 'en', t = T[l], rounds = draftRounds(seed, event);
  const name = (k) => STRIKE_WORDS[l][k]?.[0] ?? tugName(k, l);
  const about = (k) => STRIKE_WORDS[l][k] ? `${STRIKE_WORDS[l][k][1]} · ${TUG_STRIKES[k].cool} s` : cardTip(k, l, true).split(' · ').slice(1).join(' · ');
  const price = (k) => `${(STRIKE_WORDS[l][k] ? TUG_STRIKES[k].price : tugPrice({ tug: { event } }, k)).toLocaleString(l)}\u00a0$`; // as the rules of this match charge it (the event included)
  const box = document.createElement('div'); box.className = 'tg-screen tg-draftwin'; box.tabIndex = -1;
  box.innerHTML = `<div class="tg-box tg-draft"><h2>${t.head}</h2><p class="tgr-round"></p><div class="tgr-time"><i></i><s></s></div><p class="tgr-ask"></p>`
    + `<div class="tgr-pair">${[0, 1].map((i) => `<button type="button" class="tgr-card" data-pick="${i}"></button>`).join('')}</div>`
    + `<div class="tgr-last" hidden></div><div class="tgr-decks"><div data-deck="${side}"></div><div data-deck="${1 - side}"></div></div>`
    + (onLeave ? `<footer><button type="button" data-leave="1">${t.back}</button></footer>` : '') + '</div>';
  parent.append(box);
  const $ = (q) => box.querySelector(q);
  let shown = -1, done = -1, mine = null, sent = -1, alive = true;
  const choose = (i) => {
    if (!alive || mine !== null || sent === shown || shown >= DRAFT_ROUNDS) return;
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
      b.querySelector('em').textContent = mine === null ? t.take : mine === i ? t.mine : t.theirs;
      b.disabled = mine !== null;
    }
    $('.tgr-ask').textContent = mine === null ? t.ask : t.wait;
  }
  function cards(r) {
    const pair = rounds[r][side];
    for (const b of box.querySelectorAll('[data-pick]')) {
      const k = pair[+b.dataset.pick];
      b.dataset.key = k;
      b.innerHTML = `<kbd>${+b.dataset.pick + 1}</kbd>${pic(k)}<b>${name(k)}</b><strong class="tgr-price">${price(k)}</strong><span>${about(k)}</span><em></em>`;
    }
    $('.tgr-round').textContent = t.round(r + 1, TUG_TIER[pair[0]] ?? 0);
  }
  const chip = (k, note) => `<span class="tgr-chip${note ? ' tgr-gift' : ''}" title="${name(k)} · ${price(k)}${note ? ' · ' + note : ''}">${pic(k)}<small>${name(k)}</small><u>${price(k)}</u></span>`;
  function history(picks) {
    const all = [0, 1].map((s) => draftCards(rounds, picks, s));
    for (const s of [0, 1]) {
      const d = box.querySelector(`[data-deck="${s}"]`), list = all[s].flatMap((c) => [[c.own, ''], [c.gift, s === side ? t.fromFoe : t.fromYou]]);
      list.sort((p, q) => tierOf(p[0]) - tierOf(q[0]));
      d.innerHTML = `<h3>${s === side ? t.you : t.foe(foe)}</h3><div>${list.map(([k, n]) => chip(k, n)).join('')}</div>`;
    }
    const last = all[side][picks.length - 1], el = $('.tgr-last');
    el.hidden = !last;
    if (last) el.innerHTML = `<figure class="tgr-kept">${pic(last.own)}<figcaption>${t.kept}<b>${name(last.own)} · ${price(last.own)}</b></figcaption></figure><figure class="tgr-got">${pic(last.gift)}<figcaption>${t.got}<b>${name(last.gift)} · ${price(last.gift)}</b></figcaption></figure>`;
  }
  return {
    update({ picks, mine: m, left }) {
      if (!alive) return;
      const r = picks.length;
      if (done !== r) { done = r; history(picks); }
      if (r < DRAFT_ROUNDS && shown !== r) { shown = r; mine = m ?? null; cards(r); mark(); box.focus({ preventScroll: true }); }
      else if (m !== null && m !== undefined && mine === null) { mine = m; mark(); }
      const s = Math.max(0, Math.min(DRAFT_MS / 1000, left));
      $('.tgr-time i').style.transform = `scaleX(${s / (DRAFT_MS / 1000)})`;
      $('.tgr-time s').textContent = t.secs(Math.ceil(s));
      if (instant) choose(0);
    },
    dispose() { alive = false; box.remove(); },
  };
}
