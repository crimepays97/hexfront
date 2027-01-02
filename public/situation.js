// situation.js - the situation cards ("Lagekarten") of the mode Classic (docs/features/probe-abwurf-akte.md). Pure rules, shared by browsers and tests.
// Three times a match three cards lie on the table. Both sides see the same three, each picks one unseen, then both are turned over.
// Only runs in a match with b.probe. Everything it knows is in b.sit; the orders replace objects instead of changing them (rtPreview works on a shallow copy).
import { FORT_KINDS, FORT_LV, UNITS } from "./sim.js";
import { tacPlace } from "./tac-new.js";
import { COMEBACK, LOOK, foot, look, moment, ownWeight, wheels, worth } from "./sit-look.js";
import { cityBox } from "./city.js";
import { pointsMult } from "./probe.js";
import { payIn } from "./ledger.js";
import { cardPrice, spotBase, TIER, tacOpen, TAC_KEYS } from "./rt-cards.js";

const S = 60, WAVE = 20 * S; // ticks of a second, of a wave (not from DT: sim.js and this file load each other)
export const SIT = {
  at: [185, 485, 845], // seconds: 3:05, 8:05, 14:05. Turned over 15 s later, exactly with a wave: a new order has the full 20 s
  think: 15, // seconds to choose
  show: 5, // the new "Classic" (Bene 28.12.2026): the match stands still for both while they choose; a side without a choice when the time is up gets a card at random (31.12.2026: no second countdown); both cards are shown so long before the match goes on
  window: [[150, 240], [400, 520], [700, 860]], // the new "Classic": from .. to in seconds; the cards come in between, as soon as the match asks for them (moment() in sit-look.js), at the latest at the end
  lock: 1.2, // a choice is final (Bene 31.12.2026); when both have chosen, the rest of the countdown is skipped, only this moment is left to see the locks close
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
    // only in the new "Classic" (Bene 27.12.2026)
    chef: { points: 1, secs: 45 }, // a commander point at once, no income for so long
    falle: { houses: 3, dmg: 250 }, // the next own houses the enemy takes blow up and belong to nobody
    einzug: { men: 8 }, // so many workers at most become foot soldiers
    keil: { secs: 60, n: 3, near: 300, speed: 0.15, armor: 5 }, // for vehicles driving at least n together
    wette: { stake: 50_000, win: 150_000, secs: 180 }, // more houses than the enemy at the end wins
    steuer: { secs: 90, pay: 15, max: 1000 }, // $/s for every house held
    pipe: { secs: 60, share: 0.5 }, // of the enemy's oil production
    knacker: { secs: 60, pen: 10 }, // Durchschlag more for foot soldiers
    adler: { secs: 75, range: 0.2 }, // for foot soldiers that stand
    tunnel: { men: 6 }, // the next foot soldiers bought come out at an own house
    leih: { secs: 90 }, // the strongest vehicles of the faction, for a while (LOAN)
    trommel: { warn: 10, secs: 30, dmg: 160, r: 130, every: 0.3 }, // shells on the town, for both sides; secs with the warning
    platz: { secs: 120, bonus: 0.3 }, // income bonus of the square instead of RT.bonus, for whoever holds it
    rache: { secs: 60, step: 0.01, max: 0.25 }, // more damage for every own unit lost
  },
};
export const SIT_KEYS = Object.keys(SIT.cards);
/** The cards only the new "Classic" has. */
export const ALT_ONLY = new Set(["chef", "falle", "einzug", "keil", "wette", "steuer", "pipe", "knacker", "adler", "tunnel", "leih", "trommel", "platz", "rache"]);
/** What the card "Leihgabe" lends: about 200,000 to 320,000 $ of vehicles for every faction. */
export const LOAN = { aegis: { mas: 1 }, krasny: { lob: 1 }, cartel: { shm: 2 }, freedom: { plz: 3 } };
/** The simplest foot soldier of a faction (card "Einberufung"); two recruits come on one card. */
const RECRUIT = { aegis: "ak", krasny: "rek", cartel: "uzi", freedom: "gue" };
const ORDER_CARDS = new Set(["rearm", "twice", "post", "market", "last"]); // about the standing order, its waves or the lifetime: nothing they could do without one (b.alt, squad.js)
/** The cards the new "Classic" does not have; "Dachkommando" and "Funkstille" are only left in the older mode (Bene 27.12.2026). */
export const NOT_ALT = new Set([...ORDER_CARDS, "roof", "hush"]);

export const sitStart = () => ({ n: 0, open: null, used: [], redone: [false, false], on: [{}, {}], third: [null, null], shown: null, got: [[], []], mine: [[], []] }); // got: the cards each side has played so far, oldest first
const roofs = (b, t) => b.units.filter((u) => u.team === t && !u.dead && !u.home && u.roof !== undefined && FORT_KINDS.has(u.t) && (u.lv ?? 1) < 3);
const missing = (b, t) => (b.tactics?.[t] ? TAC_KEYS.filter((k) => !b.tactics[t].includes(k) && tacOpen(k, b.factions?.[t])) : []);

/** Whether a side has the vehicles a card is about, on the field or in its order. */
const vehicles = (b, t, tier) => b.units.some((u) => u.team === t && !u.dead && u.born !== undefined && UNITS[u.t].armor && (TIER[u.card] ?? 0) >= tier) || Object.entries(b.queue[t]).some(([k, n]) => n > 0 && (TIER[k] ?? 0) >= tier && UNITS[k]?.armor);
const useful = (b, t, k) => (k === "roof" ? roofs(b, t).length > 0 : k === "third" ? missing(b, t).length > 0 : k === "bounty" ? vehicles(b, t, SIT.cards.bounty.tier) : k === "salvage" ? vehicles(b, t, 0) : true);

/** One card out of `pool` by weight; null when none has any. */
function pick(b, pool, weight) {
  const w = pool.map(weight), sum = w.reduce((a, v) => a + v, 0);
  if (!(sum > 0)) return null;
  let r = b.rng() * sum;
  for (let i = 0; i < pool.length; i++) if ((r -= w[i]) < 0) return pool[i];
  return pool.findLast((_, i) => w[i] > 0);
}
/** The new "Classic": two cards both sides see, and a third of each side's own that fits its situation (sit-look.js). Returns the hands of both. */
function drawAlt(b) {
  const s = b.sit, L = look(b), all = SIT_KEYS.filter((k) => !NOT_ALT.has(k)), both = [];
  const from = (pool, used, weight) => pick(b, pool.filter((k) => !used.includes(k)), weight) ?? pick(b, pool, weight); // each card once a match, unless nothing else fits
  while (both.length < 2) both.push(from(all.filter((k) => !COMEBACK.has(k) && !both.includes(k)), s.used, (k) => Math.sqrt(worth(b, 0, k, L) * worth(b, 1, k, L))) ?? all.find((k) => !COMEBACK.has(k) && !both.includes(k)));
  s.used = [...s.used, ...both];
  s.mine = [0, 1].map((t) => {
    const w = (k) => ownWeight(b, t, k, L), rest = all.filter((k) => !both.includes(k)), help = rest.filter((k) => COMEBACK.has(k)), got = [...s.used, ...s.mine[t]];
    const k = (L[t].behind >= LOOK.far ? from(help, got, w) : null) ?? from(rest, got, w) ?? rest[0];
    return [...s.mine[t], k];
  });
  const hands = [0, 1].map((t) => [...both, s.mine[t].at(-1)]);
  s.third = [0, 1].map((t) => { if (!hands[t].includes("third")) return s.third[t]; const m = missing(b, t); return m[Math.floor(b.rng() * m.length)]; });
  return hands;
}
/** The three cards side t may choose from. */
export const handOf = (o, t) => o.hands?.[t] ?? o.cards;
const deal = (b) => (b.alt ? { hands: drawAlt(b) } : { cards: draw(b) });

/** A card only comes up when it can do something for both sides, and each one once a match. */
function draw(b) {
  const both = (f) => f(0) && f(1), s = b.sit;
  const pool = SIT_KEYS.filter((k) => !ALT_ONLY.has(k) && both((t) => useful(b, t, k)) && !s.used.includes(k));
  const cards = [];
  while (cards.length < 3 && pool.length) cards.push(pool.splice(Math.floor(b.rng() * pool.length), 1)[0]);
  s.used = [...s.used, ...cards];
  if (cards.includes("third")) s.third = [0, 1].map((t) => { const m = missing(b, t); return m[Math.floor(b.rng() * m.length)]; });
  return cards;
}

/** The ticks since the start as the clock of the server counts them: those of the match and those it stood still for the cards (b.held). Orders, copies and the end of a match go by it. */
export const sitNow = (b) => b.tick + (b.held ?? 0);
const real = (b) => S * (b.spd ?? 1); // ticks of a second on the watch: at double speed there are twice as many
/** One tick in which the match stands still (b.hold): the time to choose, then both cards turned over. They take effect in the first step after it (sitStep). */
export function sitHold(b, ev) {
  b.held = (b.held ?? 0) + 1;
  const s = b.sit, now = sitNow(b); redraw(b, ev);
  const o = s.open;
  if (o) {
    if (now < (o.both === undefined ? o.end : o.both + SIT.lock * real(b))) return;
    s.open = null; s.play = [0, 1].map((t) => { const hand = handOf(o, t); return hand[o.picks[t] ?? Math.floor(b.rng() * hand.length)]; }); // nobody chose: any of the three
    s.shown = { keys: s.play, at: b.tick, from: now, till: now + SIT.show * real(b) };
    ev.push({ k: "sitshow", keys: s.play });
  } else if (!(now < s.shown?.till)) { b.hold = 0; ev.push({ k: "sitgo" }); }
}
function redraw(b, ev) { const s = b.sit; if (s.want === undefined) return; const t = s.want; delete s.want; if (!s.open) return;
  const o = s.open, third = s.third, d = deal(b), held = b.alt ? o.picks.map((p) => p !== null) : [false, false]; // who has chosen keeps cards and choice
  if (d.hands) { d.hands = d.hands.map((h, i) => (held[i] ? o.hands[i] : h)); s.mine = s.mine.map((m, i) => (held[i] ? m.slice(0, -1) : m)); s.third = s.third.map((v, i) => (held[i] ? third[i] : v)); }
  s.open = { ...o, ...d, picks: o.picks.map((p, i) => (held[i] ? p : null)) }; ev.push({ k: "sitredo", team: t });
}
/** Both cards take effect. */
function playBoth(b, keys, act) { const s = b.sit; s.got = (s.got ?? [[], []]).map((l, t) => [...l.filter((k) => k !== keys[t]), keys[t]]); keys.forEach((key, t) => play(b, t, key, act)); }

/** Whether this side may have new cards drawn now. */
export const redrawOk = (b, t) => !!b.sit?.open && !b.sit.redone[t] && b.sit.open.picks[t] === null && (b.alt || b.sit.open.picks[1 - t] === null) && b.town[t] < b.town[1 - t] && sitNow(b) < b.sit.open.at + SIT.redraw * real(b);

/** The orders `sit` (choose card i; once chosen it is locked) and `sitnew`. Returns an error code or null. */
export function sitApply(b, t, a) {
  const o = b.sit?.open;
  if (!o || sitNow(b) >= o.end) return "bad";
  if (a.type === "sit") {
    if (o.picks[t] !== null || !handOf(o, t)[a.i]) return "bad";
    const picks = o.picks.map((p, i) => (i === t ? a.i : p));
    b.sit = { ...b.sit, open: { ...o, picks, ...(picks.includes(null) ? {} : { both: sitNow(b) }) } };
    return null;
  }
  if (!redrawOk(b, t)) return "bad";
  b.sit = { ...b.sit, redone: b.sit.redone.map((v, i) => v || i === t), want: t }; // drawn in the next step, where the random numbers are
  return null;
}

/** "Leihgabe": wait: seconds to name the place (then they come from the base as before); fall: seconds on the parachute. */
export const LEND = { wait: 20, fall: 4 };
/** The order "lend": where the vehicles of the side's card come down. Not near the enemy's end, like the parachute drop. */
export function lendApply(b, t, a) {
  const l = b.sit?.lend, i = l ? l.findIndex((e) => e.t === t && e.x === undefined) : -1;
  if (i < 0) return "bad";
  const x = Math.max(200, Math.min(b.w - 200, tacPlace("para", t, a.x, b.w))), y = Math.max(120, Math.min(b.ch - 120, Math.round(a.y)));
  b.sit = { ...b.sit, lend: l.map((e, n) => (n === i ? { ...e, x, y, land: b.tick + LEND.fall * S } : e)) };
  return null;
}
function lendStep(b, ev, act) {
  const s = b.sit;
  if (!s.lend?.length) return;
  s.lend = s.lend.filter((e) => {
    if (e.x === undefined ? b.tick < e.by : b.tick < e.land) return true;
    const until = b.tick + e.secs * S;
    act.loan(e.t, e.units, until, e.x === undefined ? null : { x: e.x, y: e.y });
    s.on[e.t].leih = until;
    if (e.x !== undefined) ev.push({ k: "touch", x: e.x, y: e.y, team: e.t });
    return false;
  });
}

/** One tick, after the wave has appeared. `act` = the hands of rt.js: rearm(t), wave(t, order); for the new "Classic" bring(t, units), loan(t, units, until), away(u), shells(list). */
export function sitStep(b, ev, act) {
  const s = b.sit;
  if (!s) return;
  redraw(b, ev);
  if (s.play) { const keys = s.play; delete s.play; playBoth(b, keys, act); }
  if (b.alt) altStep(b, ev, act);
  lendStep(b, ev, act);
  if (s.n < SIT.at.length && !s.open && (b.alt ? due(b) : b.tick === SIT.at[s.n] * S)) {
    const at = sitNow(b), end = at + SIT.think * real(b);
    s.n++; s.open = { ...deal(b), at, end, picks: [null, null] }; ev.push({ k: "sitopen" });
    if (b.alt) { b.hold = 1; return; } // from the next step on the match stands still
  }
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
  const keys = [0, 1].map((t) => handOf(o, t)[o.picks[t] ?? 1]); // nobody chose: the middle one
  s.shown = { keys, at: b.tick };
  ev.push({ k: "sitshow", keys });
  playBoth(b, keys, act);
}

/** The new "Classic": is it time for the next cards? Within the window as soon as the match asks for them, at its end in any case. Looked at once a second. */
function due(b) {
  const [from, to] = SIT.window[b.sit.n];
  return b.tick % S === 0 && b.tick >= from * S && (b.tick >= to * S || moment(b));
}
/** What the cards of the new "Classic" do over time. */
function altStep(b, ev, act) {
  const s = b.sit, C = SIT.cards;
  if (b.tick % 6 === 0) {
    for (const u of b.units) {
      if (u.loan && !u.dead && b.tick >= u.loan) { act.away(u); continue; }
      if (!u.dead || u.home || u.sitFell || u.born === undefined || !u.card) continue;
      u.sitFell = 1; // counted once
      if (s.on[u.team].rache > b.tick) s.on[u.team].rage = (s.on[u.team].rage ?? 0) + 1;
    }
    const held = b.hz?.own.join() ?? ""; // when did a house last change hands
    if (s.held !== held) { if (s.held !== undefined) s.moved = b.tick; s.held = held; }
  }
  if (b.tick % 30 === 0) for (const t of [0, 1]) {
    const on = s.on[t];
    if (on.keil > b.tick) { const l = b.units.filter((u) => u.team === t && !u.dead && !u.home && !u.empty && wheels(u)); for (const u of l) { const g = l.filter((o) => (o.x - u.x) ** 2 + (o.y - u.y) ** 2 <= C.keil.near ** 2); if (g.length >= C.keil.n) for (const o of g) o.wg = Math.min(on.keil, b.tick + 31); } }
    if (on.adler > b.tick) for (const u of b.units) if (u.team === t && !u.dead && !u.home && foot(u)) { if (u.sx0 !== undefined && (u.x - u.sx0) ** 2 + (u.y - u.sy0) ** 2 < 36) u.eg = Math.min(on.adler, b.tick + 31); u.sx0 = u.x; u.sy0 = u.y; }
  }
  for (const t of [0, 1]) { const on = s.on[t]; if (!on.wette || b.tick < on.wette) continue; delete on.wette; if ((b.hz?.n[t] ?? 0) > (b.hz?.n[1 - t] ?? 0)) { payIn(b, t, on.stake * (C.wette.win / C.wette.stake)); ev.push({ k: "sitgain", team: t, x: b.w / 2, y: b.ch / 2, amount: on.stake * (C.wette.win / C.wette.stake) }); } }
}
/** The shells of "Trommelfeuer": evenly in time, anywhere in the town (a band across the whole field), on both sides (team -1 is nobody's friend). */
function barrage(b) {
  const C = SIT.cards.trommel, c = cityBox(b.city), out = [];
  for (let s = C.warn; s < C.secs; s += C.every) out.push({ tick: b.tick + Math.round(s * S), team: -1, gun: 1, sit: 1, r: C.r, dmg: C.dmg, house: 40, x: c.x0 + b.rng() * (c.x1 - c.x0), y: 60 + b.rng() * (b.ch - 120) });
  return out;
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
  else if (key === "einzug") { const n = Math.min(C.men, b.workers[t]), rek = b.factions?.[t] === "krasny", cards = rek ? Math.floor(n / 2) : n; b.workers[t] -= rek ? cards * 2 : n; b.free = b.free.map((v, i) => (i === t ? Math.min(v, b.workers[t]) : v)); act.bring(t, { [RECRUIT[b.factions?.[t]] ?? "ak"]: cards }); }
  else if (key === "falle") on.falle = C.houses;
  else if (key === "tunnel") on.tunnel = C.men;
  else {
    if (key === "market") payIn(b, t, C.money);
    if (key === "bounty" || key === "salvage") for (const u of b.units) if (u.dead) u.sitSeen ??= 1; // wrecks from before do not count
    if (key === "chef") on.pt = (on.pt ?? 0) + C.points;
    if (key === "rache") on.rage = 0;
    if (key === "wette") { on.stake = Math.min(C.stake, Math.max(0, b.money[t])); b.money[t] -= on.stake; }
    // the vehicles are dropped where the player says (Bene 02.01.2027): they wait for the order "lend", see lendStep
    if (key === "leih" && b.alt) b.sit.lend = [...(b.sit.lend ?? []), { t, units: LOAN[b.factions?.[t]] ?? LOAN.aegis, secs: C.secs, by: b.tick + LEND.wait * S }];
    else if (key === "leih") act.loan(t, LOAN[b.factions?.[t]] ?? LOAN.aegis, till);
    if (key === "trommel" && b.city?.length) act.shells(barrage(b));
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
const runs = (b, t, k) => !!b.alt && b.sit?.on[t]?.[k] > b.tick;
/** Commander points from "Chefsache". */
export const sitPoints = (b, p) => (b.alt ? b.sit?.on[p]?.pt ?? 0 : 0);
/** "Chefsache": no income at all for a while. */
export const sitDry = (b, p) => runs(b, p, "chef");
/** "Stadtsteuer": $/s on top of the income. */
export const sitTax = (b, p) => (runs(b, p, "steuer") ? Math.min(SIT.cards.steuer.max, (b.hz?.n?.[p] ?? 0) * SIT.cards.steuer.pay) : 0);
/** "König des Platzes": the income bonus of the square, for whoever holds it, no matter who played the card. */
export const sitSquare = (b, normal) => (runs(b, 0, "platz") || runs(b, 1, "platz") ? SIT.cards.platz.bonus : normal);
/** "Pipeline anzapfen": what side p has of the oil the two derricks make. */
export const sitOil = (b, p, made) => (b.alt && p < 2 ? made(p) * (runs(b, 1 - p, "pipe") ? 1 - SIT.cards.pipe.share : 1) + (runs(b, p, "pipe") ? made(1 - p) * SIT.cards.pipe.share : 0) : made(p));
/** Factor on a hit of `by` (the shooter, if there is one) on `o`. */
export function sitHit(b, o, by) {
  if (!by || by.team === o.team) return 1;
  const R = SIT.cards.rache;
  return runs(b, by.team, "rache") ? 1 + Math.min(R.max, (b.sit.on[by.team].rage ?? 0) * R.step) : 1;
}
/** "Panzerknacker": Durchschlag a foot soldier gets on top. */
export const sitPen = (b, u) => (foot(u) && runs(b, u.team, "knacker") ? SIT.cards.knacker.pen : 0);
/** "Sprengfalle": the house blows up under the enemy who has just taken it from side t. Counts one trap down. */
export function sitTrap(b, t) { const on = b.alt ? b.sit?.on[t] : null; if (!(on?.falle > 0)) return 0; on.falle--; return SIT.cards.falle.dmg; }
/** "Katakomben": the house the next foot soldiers come out of: an own one, not fought over, as near as can be to the middle of the spawn line (y) and rather far ahead; null for none. */
export function sitDoor(b, t, y) {
  const h = b.hz; if (!b.alt || !h || !(b.sit?.on[t].tunnel > 0)) return null;
  let best = null, top = Infinity;
  h.ids.forEach((id, k) => { const c = b.city[id]; if (h.own[k] !== t || h.ct[k] === 1 - t || h.cm?.[k] || c.dead) return; const v = Math.abs(c.y - y) - 0.3 * (t ? b.w - c.x : c.x); if (v < top) { top = v; best = c; } });
  return best && { x: best.x + (t ? 1 : -1) * (best.hw + 30), y: best.y };
}
/** Whether the other side sees the standing order of side t. */
export const orderSeen = (b, t) => (b.sit?.on[t].market ?? 0) > b.tick;

/** What a bot takes: a rough worth of each card in its situation, with a little chance so that it is not always the same one. */
export function botCard(b, t, rnd) {
  const o = b.sit?.open;
  if (!o || o.picks[t] !== null) return null;
  if (b.alt) { const L = look(b); let i = 1, top = -1; handOf(o, t).forEach((k, j) => { const v = worth(b, t, k, L) + rnd() * 0.3; if (v > top) { top = v; i = j; } }); return { type: "sit", i }; }
  const inOrder = Object.entries(b.queue[t]).filter(([, n]) => n > 0), n = inOrder.reduce((a, [, v]) => a + v, 0), foe = b.units.filter((u) => u.team !== t && !u.dead && UNITS[u.t].armor && (TIER[u.card] ?? 0) >= 3).length;
  const mine = b.units.filter((u) => u.team === t && !u.dead && UNITS[u.t].armor).length, ahead = (b.hz?.n?.[t] ?? 0) - (b.hz?.n?.[1 - t] ?? 0);
  const value = { rearm: 0, twice: 0.3 + n / 25, post: 0.8, grab: 0.5, red: ahead > 5 ? 1 : 0, bounty: foe * 0.2, market: 1, third: 0.4, last: 0.9, roof: 0.2 * roofs(b, t).length, hush: 0.4, salvage: mine * 0.12 };
  let best = 1, top = -1;
  o.cards.forEach((k, i) => { const v = value[k] + rnd() * 0.3; if (v > top) { top = v; best = i; } });
  return { type: "sit", i: best };
}
