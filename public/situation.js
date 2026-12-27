// situation.js - the situation cards ("Lagekarten") of the mode Classic (docs/features/probe-abwurf-akte.md). Pure rules, shared by browsers and tests.
// Three times a match three cards lie on the table. Both sides see the same three, each picks one unseen, then both are turned over.
// Only runs in a match with b.probe. Everything it knows is in b.sit; the orders replace objects instead of changing them (rtPreview works on a shallow copy).
import { FORT_KINDS, FORT_LV, UNITS } from "./sim.js";
import { cityBox } from "./city.js";
import { pointsMult } from "./probe.js";
import { payIn } from "./ledger.js";
import { cardPrice, spotBase, TIER, tacOpen } from "./rt-cards.js";

const S = 60, WAVE = 20 * S; // ticks of a second, of a wave (not from DT: sim.js and this file load each other)
export const SIT = {
  at: [185, 485, 845], // seconds: 3:05, 8:05, 14:05. Turned over 15 s later, exactly with a wave: a new order has the full 20 s
  think: 15, // seconds to choose
  redraw: 7, // in the first seconds the side that is behind may have three new cards drawn, once a match
  cards: { // what each card does; the texts in situation-ui.js read these numbers
    rearm: {}, // the whole standing order comes back at the full price, once
    twice: { after: 10 }, // the next wave appears a second time, so many seconds later
    post: { waves: 2, back: 100 }, // the next waves appear this far in front of the own edge of the town
    grab: { secs: 60, points: 10 }, // points for every house taken, times the act like every point
    red: { pays: 3, mult: 2 }, // the next payouts of the houses count so much, for both sides
    bounty: { points: 25, tier: 3 }, // for every enemy vehicle of this tier or higher that is destroyed, times the act, to the end
    market: { money: 500_000, secs: 120 }, // the enemy sees the standing order for this long
    third: {}, // a strike that was not chosen before the match
    last: { waves: 14, places: 5 }, // units stay so many waves instead of RT.lifeCycles, for fewer places in the order
    roof: {}, // every own emplacement on a roof one level up
    hush: { secs: 40, sight: 600 }, // the enemy sees no further than this from each of its units
    salvage: { secs: 120, share: 0.3 }, // of the price of every own vehicle that is destroyed
  },
};
export const SIT_KEYS = Object.keys(SIT.cards);
const ORDER_CARDS = new Set(["rearm", "twice", "post", "market", "last"]); // about the standing order, its waves or the lifetime: nothing they could do without one (b.alt, squad.js)

export const sitStart = () => ({ n: 0, open: null, used: [], redone: [false, false], on: [{}, {}], third: [null, null], shown: null, got: [[], []] }); // got: the cards each side has played so far, oldest first
const roofs = (b, t) => b.units.filter((u) => u.team === t && !u.dead && !u.home && u.roof !== undefined && FORT_KINDS.has(u.t) && (u.lv ?? 1) < 3);
const missing = (b, t) => (b.tactics?.[t] ? ["strike", "emp", "gunship", "nuke"].filter((k) => !b.tactics[t].includes(k) && tacOpen(k, b.factions?.[t])) : []);

/** Whether a side has the vehicles a card is about, on the field or in its order. */
const vehicles = (b, t, tier) => b.units.some((u) => u.team === t && !u.dead && u.born !== undefined && UNITS[u.t].armor && (TIER[u.card] ?? 0) >= tier) || Object.entries(b.queue[t]).some(([k, n]) => n > 0 && (TIER[k] ?? 0) >= tier && UNITS[k]?.armor);
const useful = (b, t, k) => (k === "roof" ? roofs(b, t).length > 0 : k === "third" ? missing(b, t).length > 0 : k === "bounty" ? vehicles(b, t, SIT.cards.bounty.tier) : k === "salvage" ? vehicles(b, t, 0) : true);

/** A card only comes up when it can do something for both sides, and each one once a match. */
function draw(b) {
  const both = (f) => f(0) && f(1), s = b.sit;
  const fit = SIT_KEYS.filter((k) => !(b.alt && ORDER_CARDS.has(k)) && both((t) => useful(b, t, k))), pool = fit.filter((k) => !s.used.includes(k));
  if (b.alt && pool.length < 3) pool.push(...fit.filter((k) => s.used.includes(k))); // fewer cards than draws: some come again
  const cards = [];
  while (cards.length < 3 && pool.length) cards.push(pool.splice(Math.floor(b.rng() * pool.length), 1)[0]);
  s.used = [...s.used, ...cards];
  if (cards.includes("third")) s.third = [0, 1].map((t) => { const m = missing(b, t); return m[Math.floor(b.rng() * m.length)]; });
  return cards;
}

/** Whether this side may have new cards drawn now. */
export const redrawOk = (b, t) => !!b.sit?.open && !b.sit.redone[t] && b.town[t] < b.town[1 - t] && b.tick < b.sit.open.at + SIT.redraw * S;

/** The orders `sit` (choose card i; may be changed until the cards are turned over) and `sitnew`. Returns an error code or null. */
export function sitApply(b, t, a) {
  const o = b.sit?.open;
  if (!o || b.tick >= o.end) return "bad";
  if (a.type === "sit") {
    if (!o.cards[a.i]) return "bad";
    b.sit = { ...b.sit, open: { ...o, picks: o.picks.map((p, i) => (i === t ? a.i : p)) } };
    return null;
  }
  if (!redrawOk(b, t)) return "bad";
  b.sit = { ...b.sit, redone: b.sit.redone.map((v, i) => v || i === t), want: t }; // drawn in the next step, where the random numbers are
  return null;
}

/** One tick, after the wave has appeared. `act` = the hands of rt.js: rearm(t), wave(t, order). */
export function sitStep(b, ev, act) {
  const s = b.sit;
  if (!s) return;
  if (s.want !== undefined) { const t = s.want; delete s.want; if (s.open) { s.open = { ...s.open, cards: draw(b), picks: [null, null] }; ev.push({ k: "sitredo", team: t }); } }
  if (s.n < SIT.at.length && b.tick === SIT.at[s.n] * S) { s.n++; s.open = { cards: draw(b), at: b.tick, end: b.tick + SIT.think * S, picks: [null, null] }; ev.push({ k: "sitopen" }); }
  for (const t of [0, 1]) {
    const on = s.on[t];
    if (on.red > 0 && b.tick % WAVE === 0) on.red--; // houseStep has paid this one
    if (on.twice) { // the wave that came now is the one that comes again
      if (b.tick === on.twice) on.again = { ...b.queue[t] };
      if (b.tick === on.twice + SIT.cards.twice.after * S) { act.wave(t, on.again); delete on.twice; delete on.again; }
    }
  }
  if (b.tick % 6 === 0 && s.on.some((o) => o.bounty || o.salvage)) for (const u of b.units) {
    if (!u.dead || u.home || u.sitSeen || !UNITS[u.t].armor) continue;
    u.sitSeen = 1;
    const C = SIT.cards, foe = s.on[1 - u.team], own = s.on[u.team];
    if (foe.bounty && (TIER[u.card ?? u.t] ?? 0) >= C.bounty.tier) { const p = C.bounty.points * pointsMult(b); b.town[1 - u.team] += p; ev.push({ k: "sitgain", team: 1 - u.team, x: u.x, y: u.y, pts: p }); }
    if (own.salvage > b.tick && u.card) { const m = spotBase(u.card, b.research[u.team]) * C.salvage.share; payIn(b, u.team, m); ev.push({ k: "sitgain", team: u.team, x: u.x, y: u.y, amount: m }); }
  }
  const o = s.open;
  if (!o || b.tick < o.end) return;
  s.open = null;
  const keys = [0, 1].map((t) => o.cards[o.picks[t] ?? 1]); // nobody chose: the middle one
  s.shown = { keys, at: b.tick };
  s.got = (s.got ?? [[], []]).map((l, t) => [...l.filter((k) => k !== keys[t]), keys[t]]);
  ev.push({ k: "sitshow", keys });
  keys.forEach((key, t) => play(b, t, key, act));
}

/** The card takes effect. */
export function play(b, t, key, act) {
  const on = b.sit.on[t], C = SIT.cards[key], till = C.secs ? b.tick + C.secs * S : 0;
  if (key === "rearm") act.rearm(t);
  else if (key === "twice") on.twice = b.tick + WAVE;
  else if (key === "post") on.post = C.waves;
  else if (key === "red") on.red = C.pays;
  else if (key === "third") b.tactics = b.tactics.map((l, i) => (i === t ? [...l, b.sit.third[t]] : l));
  else if (key === "last") on.last = true;
  else if (key === "roof") for (const u of roofs(b, t)) levelUp(u, 0);
  else {
    if (key === "market") payIn(b, t, C.money);
    if (key === "bounty" || key === "salvage") for (const u of b.units) if (u.dead) u.sitSeen ??= 1; // wrecks from before do not count
    on[key] = till || true;
  }
}

/** One level more for an emplacement; health grows by the ratio of the levels, the price paid counts for the refund. */
export function levelUp(u, cost) {
  const lv = (u.lv ?? 1) + 1, k = FORT_LV[lv].hp / FORT_LV[lv - 1].hp;
  u.paid = (u.paid ?? cardPrice(u.t)) + cost; u.lv = lv; u.mh *= k; u.hp *= k;
}

// ---- what the other rules ask; each gives the plain value when there is no card ----
/** Factor on the payout of the houses. Both sides may have chosen it: it still counts double once. */
export const sitPay = (b) => (b.sit?.on.some((o) => o.red > 0) ? SIT.cards.red.mult : 1);
/** Points for a house taken now. */
export const sitTake = (b, t) => (b.sit?.on[t].grab > b.tick ? SIT.cards.grab.points * pointsMult(b) : 0);
/** Where the next wave appears, or null for the usual place. */
export function sitPost(b, t) {
  if (!(b.sit?.on[t].post > 0) || !b.city?.length) return null;
  const box = cityBox(b.city);
  return { x: t ? box.x1 + SIT.cards.post.back : box.x0 - SIT.cards.post.back, y: b.spawnY[t] };
}
/** How far the units of this side can see at most. */
export const sitSight = (b, t) => (b.sit?.on[1 - t].hush > b.tick ? SIT.cards.hush.sight : Infinity);
/** Waves a unit of this player stays (`normal` = RT.lifeCycles), and the places the order loses. */
export const sitLife = (b, p, normal) => (b.alt ? Infinity : b.sit?.on[p].last ? SIT.cards.last.waves : normal);
export const sitPlaces = (b, p) => (b.sit?.on[p].last ? SIT.cards.last.places : 0);
/** Whether the other side sees the standing order of side t. */
export const orderSeen = (b, t) => (b.sit?.on[t].market ?? 0) > b.tick;

/** What a bot takes: a rough worth of each card in its situation, with a little chance so that it is not always the same one. */
export function botCard(b, t, rnd) {
  const o = b.sit?.open;
  if (!o || o.picks[t] !== null) return null;
  const inOrder = Object.entries(b.queue[t]).filter(([, n]) => n > 0), n = inOrder.reduce((a, [, v]) => a + v, 0), foe = b.units.filter((u) => u.team !== t && !u.dead && UNITS[u.t].armor && (TIER[u.card] ?? 0) >= 3).length;
  const mine = b.units.filter((u) => u.team === t && !u.dead && UNITS[u.t].armor).length, ahead = (b.hz?.n?.[t] ?? 0) - (b.hz?.n?.[1 - t] ?? 0);
  const worth = { rearm: 0, twice: 0.3 + n / 25, post: 0.8, grab: 0.5, red: ahead > 5 ? 1 : 0, bounty: foe * 0.2, market: 1, third: 0.4, last: 0.9, roof: 0.2 * roofs(b, t).length, hush: 0.4, salvage: mine * 0.12 };
  let best = 1, top = -1;
  o.cards.forEach((k, i) => { const v = worth[k] + rnd() * 0.3; if (v > top) { top = v; best = i; } });
  return { type: "sit", i: best };
}
