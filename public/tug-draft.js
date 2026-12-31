// tug-draft.js - the card draft before a match of "Tauziehen" (test system). Pure data, no page: the room (game-room.ts), the screen and the tests read it.
// Each round offers each side its own pair of one tier; the side keeps one card, the other one goes to the opponent. The pairs come from the seed of the match
// (and its event), so every browser shows the same; only the choices have to travel. No card is in two pairs, so the two decks never share a card.
import { TUG_TIER, TUG_STRIKES } from './tug-cards.js';
import { TUG_EVENTS } from './tug-events.js';

export const DRAFT_MS = 15_000;
/** How long the screen shows both cards of a round; the time of the next round only starts after it (tug-draft-ui.js). */
export const DRAFT_REVEAL_MS = 4400;
/** The cards that fly (the room must not load the rules of the battle for this; test/tug-draft.test.ts checks them against those). */
export const UNIT_AIR = new Set(['dro', 'hal', 'dhe', 'vos']);
/** The tier of every round: 3 pairs of tier I, 2 of II, 2 of III, 1 of IV for each side, so a deck has 6 / 4 / 4 / 2 cards; the last round (0) is the two tactical strikes. */
export const DRAFT_TIERS = [1, 1, 1, 2, 2, 3, 3, 4, 0];
export const DRAFT_ROUNDS = DRAFT_TIERS.length;
const ORDER = Object.keys(TUG_TIER); // the cards of a deck stand in this order

function dice(seed) {
  let a = (seed ^ 0x6d2b79f5) >>> 0;
  return () => {
    a = (a + 0x9e3779b9) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 16), 0x21f0aaad);
    t = Math.imul(t ^ (t >>> 15), 0x735a2d97);
    return ((t ^ (t >>> 15)) >>> 0) / 4294967296;
  };
}

/** The pairs of every round: rounds[r] = [pair of side 0, pair of side 1]. In a no-fly match no aircraft are offered. */
export function draftRounds(seed, event) {
  const rnd = dice(seed), noAir = !!TUG_EVENTS[event]?.noAir;
  const pools = [0, 1, 2, 3, 4].map((tier) => {
    const list = tier ? ORDER.filter((k) => TUG_TIER[k] === tier && !(noAir && UNIT_AIR.has(k))) : Object.keys(TUG_STRIKES);
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    return list;
  });
  return DRAFT_TIERS.map((tier) => [0, 1].map(() => pools[tier].splice(0, 2)));
}
/** The choice made for a side that did not choose in time (0 or 1). */
export const autoPick = (seed, side, round) => (dice((seed ^ Math.imul(round * 2 + side + 1, 0x45d9f3b)) >>> 0)() < 0.5 ? 0 : 1);
/** What a side got in the finished rounds: `own` kept from its pair, `gift` left to it by the other side. picks[r] = [index of side 0, index of side 1]. */
export function draftCards(rounds, picks, side) {
  return picks.map((p, r) => ({ own: rounds[r][side][p[side]], gift: rounds[r][1 - side][1 - p[1 - side]] }));
}
/** The two decks after all rounds. */
export function draftDecks(rounds, picks) {
  return [0, 1].map((side) => {
    const have = new Set(draftCards(rounds, picks, side).flatMap((c) => [c.own, c.gift]));
    return ORDER.filter((k) => have.has(k));
  });
}

/** The two tactical strikes of each side: the one kept and the one left to it. */
export function draftStrikes(rounds, picks) {
  const r = DRAFT_TIERS.indexOf(0);
  return [0, 1].map((side) => { const c = draftCards(rounds, picks, side)[r]; return [c.own, c.gift]; });
}

/** The draft of a match in the room or against the computer. Plain data: { seed, event, picks, now: the choices of this round, until, from }. */
export function newDraft(seed, event, now, wait = 0) {
  return { seed, event, picks: [], now: [null, null], from: now, until: now + wait + DRAFT_MS, done: false };
}
/** A choice of `side` for round `round`; the next round starts when both have chosen. Returns a new object, or null when the choice does not count. */
export function draftPick(d, side, round, i, now) {
  if (d.done || round !== d.picks.length || (i !== 0 && i !== 1) || d.now[side] !== null) return null;
  const chosen = d.now.map((v, s) => (s === side ? i : v));
  return chosen.includes(null) ? { ...d, now: chosen } : settle(d, chosen, now);
}
/** The time of the round is over: whoever has not chosen gets a card by lot. */
export function draftTimeout(d, now) {
  if (d.done || now < d.until) return null;
  return settle(d, d.now.map((v, s) => v ?? autoPick(d.seed, s, d.picks.length)), now);
}
function settle(d, chosen, now) {
  const picks = [...d.picks, chosen], done = picks.length >= DRAFT_ROUNDS;
  return { ...d, picks, now: [null, null], until: done ? 0 : now + DRAFT_REVEAL_MS + DRAFT_MS, done };
}
