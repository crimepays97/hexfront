// tug.js - the rules of "Tauziehen" (docs/packages/tauziehen.md): one narrow lane, a house with hit points per side, a standing order delivered every 20 s.
// A match is a match of rt.js with `b.tug` (createRt(seed, { tug: { loadouts } })); rt.js hands setup, orders and steps over to here, the fight itself is sim.js.
// b.tug holds plain data only (the match is copied), and orders replace its objects instead of changing them (rtPreview works on a shallow copy).
import { camoOf, STRIKE, strikeBombs, hbOf, hurt, simUnit, statsFor, statsOf, stepBattle, UNITS, WEAPONS } from './sim.js';
import { FLOOD, FRONT } from './tug-flood-data.js';
import { TANK_CARDS, eventOf, eventRules } from './tug-events.js';
import { REKGUN } from './rek.js';
import { TUG, TUG_CH, TUG_TIER, TUG_LOADOUT, TUG_LVL, TUG_STRIKES, TUG_BONUS, TUG_SCORE, strikesOk, loadoutOk, draftDeckOk, lvlFactor, lvlPrice, tugCardPrice, tugRules } from './tug-cards.js';
import { tugKey, tugStats } from './tug-stats.js';
import { COMBO, comboSpeed, fitFx, gearCode, gearPrice, gearRows, roll, tugRush } from './tug-gear.js';
import { FIT } from './fits.js';
import { keepInit, keepCheck, keepOrder, keepDeliver, keepBefore, keepMove, keepStep, sealed, buildFort } from './tug-keep.js';

const DT = 1 / 60;
const menOf = (key) => TUG.men[key] ?? 1;
const levelIncome = (lv) => TUG.workerIncome * 2 ** (lv - 1);
const round = (v) => Math.round(v * 100) / 100; // money in steps of 0.1: no float dust
const dirOf = (team) => (team === 0 ? 1 : -1);
const hqX = (b, team) => (team === 0 ? TUG.hqX : b.w - TUG.hqX); // b.w: the length of this match
const swap = (arr, i, v) => arr.map((x, k) => (k === i ? v : x));
/** What a card costs in this match (the event can halve tanks or infantry). */
export function tugPrice(b, key) {
  const card = tugCardPrice(b.tug.v2, key), e = eventRules(b);
  const base = card + Math.trunc(card * (gearPrice(b.tug.gear, key) - 1)); // the drawn gear: never more than its share of the card price
  if (e.tankPrice && TANK_CARDS.includes(key)) return round(base * e.tankPrice);
  if (e.infPrice && (key === 'rek' || WEAPONS[key])) return round(base * e.infPrice);
  return base;
}
/** The gear drawn for a card in this match, the same for both sides: [{ icon, label: { de, en }, plus }] (icon: a key of stat-icons.js). */
export function tugLoadout(b, card) { return tugLoadoutFor(b.tug?.gear, card); }
/** The same before the match exists (the card draft): from the seed of the match and the card. */
export function tugLoadoutFor(seed, card) { return gearRows(seed, card); }
/** The price of a card before the match exists (the card draft). */
export const tugPriceFor = (seed, card, event) => tugPrice({ tug: { v2: true, gear: seed, event } }, card);
/** Ticks between two deliveries in this match. */
export const tugTakt = (b) => eventRules(b).takt ?? tugRules(b.tug.v2).takt;
/** Ticks from now to the next delivery, and the length of that wait. The first one of the new rules comes early. */
export function tugDue(b) {
  const takt = tugTakt(b), first = tugRules(b.tug.v2).first ?? takt;
  return b.tick < first ? { rest: first - b.tick, span: first } : { rest: takt - ((b.tick - first) % takt), span: takt };
}
/** New rules: in overtime the traps of both sides are off, so that the end is decided on the field. */
export const tugTrapsOff = (b) => !!b.tug.v2 && b.tick >= TUG.overtime;
/** Why the event forbids this card; null when it does not. */
export const tugBanned = (b, key) => (eventRules(b).noAir && UNITS[key]?.air ? 'nofly' : null);

export function tugSetup(b, opts, seed = 1) {
  const lo = [0, 1].map((t) => [...(loadoutOk(opts.loadouts?.[t]) || (opts.v2 && draftDeckOk(opts.loadouts?.[t])) ? opts.loadouts[t] : TUG_LOADOUT)]);
  const rules = tugRules(opts.v2);
  b.w = rules.w; b.ch = opts.v2 ? rules.ch : TUG_CH;
  b.units = []; b.nid = 1;
  b.money = [0, 1].map(() => tugRules(opts.v2).start);
  b.queue = [{}, {}];
  b.workers = [0, 0]; b.free = [0, 0];
  b.gnss = [true, true]; // no fog
  const hq = [0, 1].map((team) => {
    const u = simUnit(b, { id: b.nid++, t: 'bun', team, x: hqX(b, team), y: b.ch / 2, hpMax: TUG.hqHp }, 0);
    u.hq = true;
    b.units.push(u);
    return u.id;
  });
  const trench = [0, 1].map(() => ({ ready: TUG.trench.first, until: 0 }));
  b.tug = { lo, tier: [1, 1], wl: [[], []], forts: [{}, {}], hq, out: [[], []], per: [0, 0], lost: [0, 0], hits: [], trench, ...(opts.v2 ? { mines: [{ ready: 0 }, { ready: 0 }], dam: [{ at: null }, { at: null }] } : {}), pay: [0, 1].map((t) => (TUG.levelPay[opts.levels?.[t]] ?? 1) * (opts.v2 ? rules.pay : 1)), v2: !!opts.v2, ...(opts.v2 ? { keep: keepInit(), lvl: [{}, {}], strikes: [0, 1].every((t) => strikesOk(opts.strikes?.[t])) ? opts.strikes.map((x) => [...x]) : null, blast: [], blastAt: [{}, {}], event: opts.event === undefined ? eventOf(seed) : opts.event } : {}) }; // the event of the match (new rules); opts.event: only the tests set it // v2: the new rules of the two player game (switch from the server) // wl: the level of every worker
  if (opts.v2) { b.tug.gear = seed; b.tug.combo = [0, 1].map(() => ({ n: 0, level: 0, until: 0 })); b.tug.bonus = { nextAt: TUG_BONUS.every, last: [null, null] }; b.tug.boon = [0, 1].map(() => ({ double: false, free: 0, rage: 0 })); b.tug.fence = [0, 1].map(() => ({ up: true, lockUntil: 0 })); b.tug.score = [0, 0]; }
  if (opts.v2) nests(b, rules);
  if (opts.v2) Object.assign(b.tug, { crate: null, crateAt: rules.crate.first, crateNr: 0, hold: [0, 1].map(() => ({ on: false, stored: 0 })), held: [[], []], meter: [0, 0], rush: [0, 0], tally: [0, 1].map(() => ({ kills: 0, crates: 0, rushes: 0, holds: 0, bestCombo: 0 })) });
  const pay = eventRules(b).pay;
  if (pay) b.tug.pay = b.tug.pay.map((p) => p * pay);
}

/** Why this order is refused now; null when it is fine. */
export function tugCheck(b, team, a) {
  if (b.over) return 'over';
  if (team !== 0 && team !== 1) return 'bad';
  const T = b.tug, money = b.money[team];
  if (a?.type === 'queue') {
    if (a.d === -1) return b.queue[team][a.key] > 0 ? null : 'none';
    if (a.d !== 1) return 'bad';
    if (!T.lo[team].includes(a.key)) return 'card';
    if (TUG_TIER[a.key] > T.tier[team]) return 'tier';
    return tugBanned(b, a.key) ?? (money < tugPrice(b, a.key) ? 'money' : null);
  }
  if (a?.type === 'hold') return !T.hold || typeof a.on !== 'boolean' ? 'bad' : T.hold[team].on === a.on ? 'none' : null;
  if (a?.type === 'rush') return !T.meter ? 'bad' : T.meter[team] < 1 ? 'cool' : null;
  if (a?.type === 'worker') return a.d === -1 ? 'bad' : b.workers[team] >= TUG.maxWorkers ? 'workers' : money < tugRules(b.tug.v2).workerPrice ? 'money' : null;
  if (a?.type === 'workerup') { const up = tugNextUp(b, team); return up ? (money < up.price ? 'money' : null) : b.workers[team] ? 'level' : 'noworker'; }
  if (a?.type === 'tierup') return T.tier[team] >= 4 ? 'top' : money < tugRules(b.tug.v2).tierPrice[T.tier[team] + 1] ? 'money' : null;
  if ((a?.type === 'flood' || a?.type === 'ignite') && tugTrapsOff(b)) return 'late';
  if (a?.type === 'flood') return !T.dam ? 'bad' : T.dam[team].at !== null ? 'used' : null;
  if (a?.type === 'ignite') return b.tick < T.trench[team].ready ? 'cool' : null;
  if (a?.type === 'fence') return !T.fence ? 'bad' : b.tick < T.fence[team].lockUntil ? 'cool' : null;
  if (a?.type === 'fort') return !Object.hasOwn(TUG.forts, a.key) ? 'bad' : T.forts[team][a.key] ? 'built' : money < TUG.fortPrice ? 'money' : null;
  if (a?.type === 'keep' || a?.type === 'breaker' || a?.type === 'seal') return keepCheck(b, team, a);
  if (a?.type === 'blast') {
    if (!T.strikes || !T.strikes[team].includes(a.key) || !(a.x >= 0 && a.x <= b.w && a.y >= 0 && a.y <= b.ch)) return 'bad';
    if (T.boon?.[team].free) return null; // the drawn extra strike
    return b.tick < (T.blastAt[team][a.key] ?? 0) ? 'cool' : money < TUG_STRIKES[a.key].price ? 'money' : null;
  }
  if (a?.type === 'lvl') {
    if (!T.lvl || !T.lo[team].includes(a.key)) return 'bad';
    const lv = T.lvl[team][a.key] ?? 1;
    return lv >= TUG_LVL.max ? 'maxlvl' : TUG_TIER[a.key] > T.tier[team] ? 'tier' : money < lvlPrice(a.key, lv + 1) ? 'money' : null;
  }
  return 'bad';
}

function one(b, team, a) {
  const err = tugCheck(b, team, a);
  if (err) return err;
  const T = b.tug;
  if (a.type === 'queue') {
    const q = { ...b.queue[team], [a.key]: (b.queue[team][a.key] ?? 0) + a.d };
    if (!q[a.key]) delete q[a.key];
    b.queue[team] = q;
    b.money[team] = round(b.money[team] - a.d * tugPrice(b, a.key) * (a.d === 1 ? 1 : TUG.refund));
  } else if (a.type === 'hold') {
    if (a.on) b.tug = { ...T, hold: swap(T.hold, team, { on: true, stored: 0 }) };
    else release(b, team, []);
  } else if (a.type === 'rush') {
    b.tug = { ...T, meter: swap(T.meter, team, 0), rush: swap(T.rush, team, b.tick + TUG.v2.rush.ticks) };
    tally(b, team, 'rushes', (n) => n + 1);
  } else if (a.type === 'worker') {
    b.money[team] = round(b.money[team] - tugRules(b.tug.v2).workerPrice);
    b.workers[team]++;
    b.tug = { ...T, wl: swap(T.wl, team, [...T.wl[team], 1]) };
  } else if (a.type === 'workerup') {
    const { i, price } = tugNextUp(b, team);
    b.money[team] = round(b.money[team] - price);
    b.tug = { ...T, wl: swap(T.wl, team, swap(T.wl[team], i, T.wl[team][i] + 1)) };
  } else if (a.type === 'tierup') {
    b.money[team] = round(b.money[team] - tugRules(b.tug.v2).tierPrice[T.tier[team] + 1]);
    b.tug = { ...T, tier: swap(T.tier, team, T.tier[team] + 1) };
  } else if (a.type === 'flood') {
    b.tug = { ...T, dam: swap(T.dam, team, { at: Math.max(1, b.tick), hit: [] }) };
  } else if (a.type === 'ignite') {
    b.tug = { ...T, trench: swap(T.trench, team, { ready: b.tick + TUG.trench.cool, until: b.tick + TUG.trench.burn }) };
  } else if (a.type === 'fence') {
    b.tug = { ...T, fence: swap(T.fence, team, { up: !T.fence[team].up, lockUntil: b.tick + TUG.v2.wire.cool }) };
  } else if (a.type === 'fort') {
    b.money[team] = round(b.money[team] - TUG.fortPrice);
    buildFort(b, team, a.key);
  } else if (a.type === 'blast') {
    const S = TUG_STRIKES[a.key], x = Math.round(a.x), y = Math.round(a.y), call = { id: b.nid++, team, x, y, tick: b.tick };
    const free = !!T.boon?.[team].free; // costs nothing and leaves the wait of this strike as it is
    if (!free) b.money[team] = round(b.money[team] - S.price);
    b.tug = { ...T, blast: [...T.blast, { ...call, key: a.key, at: b.tick + Math.round(S.delay * 60), left: S.shots }], ...(free ? { boon: swap(T.boon, team, { ...T.boon[team], free: T.boon[team].free - 1 }) } : { blastAt: swap(T.blastAt, team, { ...T.blastAt[team], [a.key]: b.tick + S.cool * 60 }) }) };
    // the pictures of the game: the jet of the air strike and the EMP (the EMP also works through sim.js); new arrays, rtPreview runs orders on a shallow copy
    if (a.key === 'airstrike') b.strikes = [...b.strikes.filter((s) => b.tick - s.tick < 900), { ...call, tick: b.tick - Math.round((STRIKE.from - S.delay) * 60), bombs: strikeBombs({ team, x, y }) }] /* its warning is shorter than that of the game: the picture joins in later */;
    else if (a.key === 'emp') b.emps = [...b.emps.filter((e) => b.tick - e.tick < 1200), call];
  } else if (a.type === 'lvl') {
    const lv = (T.lvl[team][a.key] ?? 1) + 1;
    b.money[team] = round(b.money[team] - lvlPrice(a.key, lv));
    b.tug = { ...T, lvl: swap(T.lvl, team, { ...T.lvl[team], [a.key]: lv }) }; // the units on the field follow in the next tick (levels)
  } else keepOrder(b, team, a);
  return null;
}
/** An order; `n` clicks in one message are applied one by one up to the first refusal. */
export function tugApply(b, team, a) {
  const n = a?.type === 'queue' && a.n > 1 ? a.n : 1;
  for (let i = 0; i < n; i++) {
    const err = one(b, team, a);
    if (err) return i === 0 ? err : null;
  }
  return null;
}

/** A number of the match summary of a side (new objects: rtPreview runs orders on a shallow copy). */
function tally(b, team, key, next) {
  const t = b.tug.tally[team];
  b.tug = { ...b.tug, tally: swap(b.tug.tally, team, { ...t, [key]: next(t[key]) }) };
}
/** Puts cards in front of the door of a side and sets how many leave per row. */
function send(b, team, keys) {
  const out = [...b.tug.out[team], ...keys];
  b.tug = { ...b.tug, out: swap(b.tug.out, team, out), per: swap(b.tug.per, team, Math.max(TUG.door.y.length, Math.ceil(out.length / TUG.door.rows))) };
}
/** Ends the saving of a side: everything saved goes out, together with `keys`. */
function release(b, team, keys) {
  const saved = b.tug.hold[team].stored, held = b.tug.held[team];
  b.tug = { ...b.tug, hold: swap(b.tug.hold, team, { on: false, stored: 0 }), held: swap(b.tug.held, team, []) };
  send(b, team, [...held, ...keys]);
  if (saved) tally(b, team, 'holds', (n) => n + 1);
}
/** Adds the standing order of a side, `times` over, to `into`; cards with a limit count those on the field, at the door and saved. */
function cargo(b, team, into, times) {
  const waiting = [...b.tug.out[team], ...(b.tug.held?.[team] ?? [])];
  for (const key of b.tug.lo[team]) {
    let have = TUG.alive[key] ? b.units.filter((u) => u.team === team && u.card === key && !u.dead && u.born !== undefined).length + waiting.filter((k) => k === key).length + into.filter((k) => k === key).length : 0;
    for (let n = (b.queue[team][key] ?? 0) * times; n > 0; n--) {
      if (TUG.alive[key] && have++ >= TUG.alive[key]) break;
      into.push(key);
    }
  }
  return into;
}

/** The delivery of a side: it goes to the door, or is saved while the side holds back. */
function delivery(b, team) {
  const load = [], breaker = [];
  keepDeliver(b, team, breaker); // a wall breaker is never saved: it leaves at once
  if (breaker.length) send(b, team, breaker);
  const twice = b.tug.boon?.[team].double ? 2 : 1, before = load.length;
  cargo(b, team, load, twice);
  if (twice > 1 && load.length > before) b.tug.boon = swap(b.tug.boon, team, { ...b.tug.boon[team], double: false });
  const h = b.tug.hold?.[team];
  if (!h?.on || !load.length) send(b, team, load);
  else if (h.stored >= TUG.v2.hold.max) release(b, team, load);
  else b.tug = { ...b.tug, hold: swap(b.tug.hold, team, { on: true, stored: h.stored + 1 }), held: swap(b.tug.held, team, [...b.tug.held[team], ...load]) };
}

/** The crate in the middle of the field (new rules). */
function crate(b) {
  if (!b.tug.v2) return;
  const C = TUG.v2.crate, c = b.tug.crate;
  if (!c) {
    if (b.tick < b.tug.crateAt) return;
    const nr = b.tug.crateNr + 1, y = Math.round(b.ch * (C.y[0] + (C.y[1] - C.y[0]) * roll(b.tug.gear, `crate${nr}`))); // own dice: b.rng is not touched
    b.tug = { ...b.tug, crateNr: nr, crate: { x: b.w / 2, y, at: b.tick, hold: [0, 0], by: null, takenAt: null, prize: { de: 'Gratis-Lieferung', en: 'Free delivery' } } };
    return;
  }
  if (c.by === null ? b.tick - c.at >= C.life : b.tick - c.takenAt >= C.stay) {
    b.tug = { ...b.tug, crate: null, crateAt: b.tick + C.again };
    return;
  }
  if (c.by !== null) return;
  const there = [false, false];
  for (const u of b.units) if (!u.dead && u.born !== undefined && !UNITS[u.t].air && (u.x - c.x) ** 2 + (u.y - c.y) ** 2 <= C.radius ** 2) there[u.team] = true;
  if (there[0] === there[1]) return; // nobody, or both: the count rests
  const team = there[0] ? 0 : 1, ticks = Math.round(c.hold[team] * C.take) + 1, next = { ...c, hold: swap(c.hold, team, ticks / C.take) };
  if (ticks >= C.take) {
    next.by = team;
    next.takenAt = b.tick;
    const free = cargo(b, team, [], 1);
    if (free.length) send(b, team, free);
    else {
      b.money[team] = round(b.money[team] + C.money);
      next.prize = { de: `${C.money} $`, en: `$${C.money}` };
    }
    tally(b, team, 'crates', (n) => n + 1);
  }
  b.tug = { ...b.tug, crate: next };
}

/** A destroyed bought unit fills the assault bar of the other side; the bar rests while its assault runs. */
function score(b, u) {
  const team = 1 - u.team, key = tugKey(u), R = TUG.v2.rush;
  tally(b, team, 'kills', (n) => n + 1);
  if (b.tick < b.tug.rush[team]) return;
  const points = R.weight[TUG_TIER[key] ?? 3] / menOf(key); // the wall breaker has no tier
  b.tug.meter = swap(b.tug.meter, team, Math.min(1, b.tug.meter[team] + points / (R.full * (1 + b.tug.tally[team].rushes))));
}

/** What a side did in this match. */
export function tugSummary(b, team) {
  const t = b.tug.tally?.[team];
  return { kills: t?.kills ?? 0, score: b.tug.score?.[team] ?? 0, bought: Object.values(b.queue[team]).reduce((s, n) => s + n, 0), crates: t?.crates ?? 0, rushes: t?.rushes ?? 0, holds: t?.holds ?? 0, bestCombo: t?.bestCombo ?? 0 };
}

/** The share of the full income at this tick (new rules: it runs up at the start). */
const rampOf = (b) => { const r = tugRules(b.tug.v2).ramp; return r ? r.from + (1 - r.from) * Math.min(1, b.tick / r.ticks) : 1; };
/** Money per second. */
export const tugRate = (b, team) => (TUG.income + b.tug.wl[team].reduce((s, lv) => s + levelIncome(lv), 0) + (b.tug.keep?.[team].dir === 'spark' && b.tug.keep[team].level >= 3 ? TUG.keep.pay : 0)) * b.tug.pay[team] * rampOf(b);
/** The worker the next level-up goes to (the lowest one under the unlocked tier) and its price; null when there is none. */
export function tugNextUp(b, team) {
  const wl = b.tug.wl[team], low = Math.min(...wl);
  return low < b.tug.tier[team] ? { i: wl.indexOf(low), level: low + 1, price: tugRules(b.tug.v2).workerUp[low + 1] } : null;
}

/** One card leaves the house; `n` is its place in the row. */
function deliver(b, team, key, n, ev) {
  const dir = dirOf(team), lanes = TUG.door.y.length, row = Math.floor(n / lanes), lane = TUG.door.y[n % lanes] + Math.floor(row / 3) * 12, back = (row % 3) * TUG.door.deep; // a huge row starts over beside itself: never behind the house; x below varies by 3 px per man, or ties always fall to the same side
  const kind = key === 'brk' ? { t: 'plz' } : key === 'rek' ? { t: 'sol', w: 'ak' } : WEAPONS[key] ? { t: 'sol', w: key } : { t: key };
  const ft = gearCode(b.tug.gear, key), gear = fitFx(ft);
  const hpMax = (key === 'rek' ? REKGUN.hp : tugStats(statsOf(kind.t, kind.w), key).hp) * (eventRules(b).hp ?? 1) * (gear?.hp ?? 1);
  for (let i = 0; i < menOf(key); i++) {
    const [ox, oy] = TUG.pair[i];
    const u = simUnit(b, { id: b.nid++, ...kind, team, x: hqX(b, team) + dir * (TUG.door.x - back + ox + (b.rng() - 0.5) * 6), y: b.ch / 2 + lane * (b.ch / TUG_CH) + oy, hpMax }, b.rng() * 0.5);
    u.card = key;
    u.born = b.tick;
    if (ft) u.ft = ft;
    levelUp(b, u);
    if (b.tug.v2) u.die = b.tick + lifeTicks(b, u);
    u.a = team === 0 ? 0 : Math.PI;
    b.st.spawned[team][key] = (b.st.spawned[team][key] ?? 0) + 1;
    b.units.push(u);
    ev.push({ k: 'spawn', u });
  }
}

/** How long a bought unit stays: its way over the whole lane at its speed, with reserve (tugRules(true).life). */
function lifeTicks(b, u) {
  const { factor, min } = tugRules(true).life, s = statsFor(b, u).s / (comboSpeed(b, u.team) * tugRush(b, u.team)); // a bonus of a moment does not shorten the stay
  return Math.max(min, s > 0 ? Math.round((factor * b.w * 60) / s) : min);
}
/** Whose time is up leaves the field; it counts for neither side as destroyed. */
function expire(b, ev) {
  for (const u of b.units) if (!u.dead && u.die <= b.tick) { u.hp = 0; u.dead = true; u.deadAt = b.tick; ev.push({ k: 'death', u }); }
}

/** The sandbag posts of the second line: weak emplacements on the ground, not reborn once destroyed. */
function nests(b, rules) {
  const N = rules.nest;
  for (const team of [0, 1]) for (const share of N.y) {
    const u = simUnit(b, { id: b.nid++, t: 'mg', team, x: team ? b.w - N.at : N.at, y: Math.round(b.ch * share), hpMax: N.hp }, 0.5);
    u.kv = `mg*${N.dmg}*${N.range}`;
    u.a = team === 0 ? 0 : Math.PI;
    b.units.push(u);
  }
}

/** The barbed wire: who walks through one that is up, friend or enemy, on the ground (before the step of the fight), and afterwards that step is cut. */
function wireBefore(b) {
  if (!b.tug.v2) return [];
  const W = tugRules(true).wire, at = [0, 1].filter((t) => b.tug.fence[t].up).map((t) => (t ? b.w - W.at : W.at));
  return b.units.filter((u) => !u.dead && u.born !== undefined && !UNITS[u.t].air && at.some((x) => Math.abs(u.x - x) <= W.half)).map((u) => [u, u.x, u.y]);
}
function wireMove(was) {
  const f = TUG.v2.wire.factor;
  for (const [u, x, y] of was) { u.x = x + (u.x - x) * f; u.y = y + (u.y - y) * f; }
}

/** A switch of the wire in this tick is reported to the display (orders have no list of events of their own). */
function fenceNews(b, ev) {
  b.tug.fence?.forEach((f, team) => { if (f.lockUntil - b.tick === TUG.v2.wire.cool - 1) ev.push({ k: 'fence', team, up: f.up }); });
}

/** A card's level: its units, also the running ones, carry it (u.tl); health grows at once, damage in strike(). */
function levelUp(b, u) {
  const lv = b.tug.lvl?.[u.team][u.card] ?? 1;
  if (lv === (u.tl ?? 1)) return;
  const f = lvlFactor(lv) / lvlFactor(u.tl);
  u.mh *= f; u.hp *= f; u.tl = lv;
}
const levels = (b) => { if (b.tug.lvl) for (const u of b.units) if (!u.dead && u.born !== undefined && u.card) levelUp(b, u); };

/** The bomb runner: whoever gets this near (beyond the body) sets him off. Full damage within `core`, half up to `radius`, the house takes `house`. */
export const BOOM = { trigger: 45, core: 60, radius: 140, damage: 220, house: 90 };
function boomers(b, ev) {
  for (const u of b.units) {
    if (u.dead || u.card !== 'spr' || u.hp <= 0) continue;
    const near = b.units.some((o) => o.team !== u.team && !o.dead && o.hp > 0 && !UNITS[o.t].air && !o.safe && !camoOf(b, o) && (o.x - u.x) ** 2 + (o.y - u.y) ** 2 <= (hbOf(o) + BOOM.trigger) ** 2);
    if (!near) continue;
    const wide = eventRules(b).blast ?? 1;
    for (const o of b.units) {
      if (o.team === u.team || o.dead || o.hp <= 0 || UNITS[o.t].air || o.safe) continue; // cloaked ones are hit too
      const d = Math.hypot(o.x - u.x, o.y - u.y) - (o.hq ? hbOf(o) : 0);
      if (d <= BOOM.radius * wide) hurt(b, o, o.hq ? BOOM.house : d <= BOOM.core * wide ? BOOM.damage : BOOM.damage / 2, u.id);
    }
    u.hp = 0; u.dead = true; u.deadAt = b.tick;
    b.tug.lost[u.team] += tugPrice(b, 'spr');
    ev.push({ k: 'nade', x: u.x, y: u.y, r: BOOM.radius * wide }, { k: 'death', u });
  }
}

/** The tactical strikes: warning on the tick of the order, hits at their time (never on aircraft or own units; a cloaked ninja is hit too). */
function blasts(b, ev) {
  const T = b.tug;
  if (!T.blast?.length) return;
  for (const s of T.blast) {
    const S = TUG_STRIKES[s.key], wide = eventRules(b).blast ?? 1, age = b.tick - s.at;
    if (b.tick === s.tick + 1) { // the first tick after the order
      if (s.key === 'airstrike') ev.push({ k: 'jet', x: s.x, y: s.y, team: s.team });
      else if (s.key === 'emp') ev.push({ k: 'empset', x: s.x, y: s.y, team: s.team });
      else ev.push({ k: 'keepaim', team: s.team, pts: [[s.x, s.y]] });
    }
    if (age === 0 && s.key === 'emp') ev.push({ k: 'emphit', x: s.x, y: s.y, team: s.team });
    if (age === 0 && s.key === 'fire') { // only the picture burns through sim.js (dps 0), the damage is here
      b.fires = [...(b.fires ?? []), { x: s.x, y: s.y, r: S.r, until: b.tick + S.shots * 30, team: s.team, src: null, dps: 0 }];
      ev.push({ k: 'molfire', x: s.x, y: s.y, r: S.r, T: S.shots / 2 });
    }
    if (age < 0 || s.left <= 0 || age % 30 !== 0) continue;
    s.left--;
    if (s.key !== 'fire') ev.push({ k: 'nade', x: s.x, y: s.y, r: S.r * wide });
    for (const o of b.units) {
      if (o.team === s.team || o.dead || o.hp <= 0 || UNITS[o.t].air || o.safe) continue;
      if (Math.hypot(o.x - s.x, o.y - s.y) - (o.hq ? hbOf(o) : 0) > S.r * wide) continue;
      const amount = o.hq ? S.house : S.dmg;
      if (amount) b.tug.hits.push([o.id, amount, `blast${s.team}`]);
    }
  }
  T.blast = T.blast.filter((s) => b.tick < s.at || s.left > 0);
}

/** The burning trenches: every half second each enemy on the ground inside the strip takes a hit. Aircraft, houses and emplacements are out of reach. */
function burn(b, ev) {
  if (tugTrapsOff(b)) return;
  const { x, half, every, damage, burn: long } = tugRules(b.tug.v2).trench;
  for (const team of [0, 1]) {
    const left = b.tug.trench[team].until - b.tick;
    if (left === long - 1) ev.push({ k: 'ignite', team }); // the first tick after the order
    if (left <= 0 || (long - left) % every !== 0) continue;
    for (const u of b.units) {
      if (u.team === team || u.dead || u.born === undefined || UNITS[u.t].air || Math.abs(u.x - x[team]) > half) continue;
      b.tug.hits.push([u.id, damage, `trench${team}`]);
    }
  }
}

/** The minefields and the broken dams (new rules): ground units of the enemy only, never a house. */
function traps(b) {
  const T = b.tug;
  if (!T.mines || tugTrapsOff(b)) return;
  const { mineField: M, damBreak: D } = tugRules(true);
  const enemies = (team) => b.units.filter((u) => u.team !== team && !u.dead && u.born !== undefined && !UNITS[u.t].air);
  for (const team of [0, 1]) {
    const dir = team ? -1 : 1, from = (at) => (team ? b.w - at : at);
    if (b.tick >= T.mines[team].ready) {
      const on = enemies(team).filter((u) => Math.abs(u.x - from(M.at)) <= M.half);
      if (on.length) {
        for (const u of on) b.tug.hits.push([u.id, M.damage, `mine${team}`]);
        T.mines = swap(T.mines, team, { ready: b.tick + M.reload });
      }
    }
    const d = T.dam[team];
    if (d.at === null) continue;
    const age = b.tick - d.at, frame = Math.floor((age * FLOOD.fps) / 60);
    if (frame >= FRONT.length || FRONT[frame] === FRONT[frame - 1]) continue; // the water has come to rest
    const caught = enemies(team).filter((u) => { const s = (u.x - from(D.at)) * dir; return s >= -D.back && s <= FRONT[frame] && !d.hit.includes(u.id); });
    if (!caught.length) continue;
    for (const u of caught) {
      b.tug.hits.push([u.id, D.damage, `dam${team}`]);
      u.x = Math.max(TUG.stop, Math.min(b.w - TUG.stop, u.x + dir * D.push));
    }
    T.dam = swap(T.dam, team, { ...d, hit: [...d.hit, ...caught.map((u) => u.id)] });
  }
}

/** The stage of a series of n kills. */
const stageOf = (n) => COMBO.stages.filter((s) => n >= s).length;
/** The points of a destroyed unit of the field, for the other side: { team, pts, mult, x, y } (TUG_SCORE); `worth`: its price in this match,
 *  `series`: the factor of the run of kills it belongs to (1 + stage, `combo`). */
function killScore(b, u, worth, series) {
  const team = 1 - u.team, mid = b.w / 2, way = team ? b.w - u.x : u.x; // way: how far from the shooter's own end
  const mult = Math.round((1 + (TUG_SCORE.top - 1) * Math.max(0, Math.min(1, (way - mid) / (b.w - TUG.stop - mid)))) * 10) / 10; // one decimal: the shown factor is the counted one
  return { team, pts: Math.round((worth * TUG_SCORE.per * mult) / TUG_SCORE.round) * TUG_SCORE.round * series, mult, series, x: u.x, y: u.y };
}

/** Kills of this tick count up for the other side; reaching a stage gives its bonus. Returns how long each side's run was before. */
function combo(b, down, ev) {
  const got = [0, 0], before = [0, 0];
  for (const u of down) if (u.born !== undefined) got[1 - u.team]++;
  for (const team of [0, 1]) {
    if (!got[team]) continue;
    const c = b.tug.combo[team], on = b.tick < c.until, chain = c.n && b.tick - c.last <= COMBO.window;
    const was = (before[team] = chain ? c.n : 0), n = was + got[team], stage = stageOf(n);
    let { level, until } = c;
    if (stage > stageOf(was)) {
      level = on ? Math.max(level, stage) : stage;
      until = b.tick + COMBO.ticks;
      ev.push({ k: 'combo', team, level: stage, n });
    }
    b.tug.combo = swap(b.tug.combo, team, { n, level, until, last: b.tick });
    if (b.tug.tally && n > b.tug.tally[team].bestCombo) tally(b, team, 'bestCombo', () => n);
  }
  return before;
}
/** The counter falls back when no kill follows in time, the bonus when its time is up. */
function comboEnd(b) {
  for (const team of [0, 1]) {
    const c = b.tug.combo[team], n = c.n && b.tick - c.last > COMBO.window ? 0 : c.n, level = c.level && b.tick >= c.until ? 0 : c.level;
    if (n !== c.n || level !== c.level) b.tug.combo = swap(b.tug.combo, team, { ...c, n, level });
  }
}

/** Drawn gear that mends (the workshop's rule, rt.js): while nobody has hit the unit for a while. */
function mend(b) {
  if (b.tick % FIT.every) return;
  for (const u of b.units) {
    if (!u.ft || u.dead || !(u.hp > 0) || u.hp >= u.mh || b.tick - (u.ht ?? -1e9) < FIT.calm / DT) continue;
    const g = fitFx(u.ft).regen;
    if (g) u.hp = Math.min(u.mh, u.hp + u.mh * g * FIT.every * DT);
  }
}

/** The bonus draw: every few minutes each side gets one thing of the pool, from the seed of the match (own dice: b.rng is not touched). */
function draw(b, ev) {
  const { nextAt } = b.tug.bonus;
  if (b.tick < nextAt) return;
  const nr = nextAt / TUG_BONUS.every;
  const keys = [0, 1].map((team) => {
    const pool = Object.keys(TUG_BONUS.pool).filter((k) => k !== 'strike' || b.tug.strikes);
    const key = pool[Math.floor(roll(b.tug.gear, `bonus${nr}:${team}`) * pool.length)], boon = { ...b.tug.boon[team] };
    if (key === 'crate') b.money[team] = round(b.money[team] + TUG_BONUS.pool.crate.money);
    else if (key === 'double') boon.double = true;
    else if (key === 'strike') boon.free++;
    else boon.rage = b.tick + TUG_BONUS.pool.rage.ticks;
    b.tug.boon = swap(b.tug.boon, team, boon);
    return key;
  });
  b.tug = { ...b.tug, bonus: { nextAt: nextAt + TUG_BONUS.every, last: keys } };
  ev.push({ k: 'bonus', keys });
}

/** The hits of this step, all at once: whoever shot first this tick, both sides fired. */
function strike(b, ev) {
  const hits = b.tug.hits;
  if (!hits.length) return;
  const byId = new Map(b.units.map((u) => [u.id, u]));
  const down = [];
  for (const [id, full, src] of hits) {
    const o = byId.get(id);
    if (!o || o.dead) continue;
    let amount = sealed(b, o, full, src);
    if (typeof src === 'number') {
      const by = byId.get(src);
      amount *= lvlFactor(by?.tl);
      if (by && b.tick < (b.tug.boon?.[by.team].rage ?? 0)) amount *= TUG_BONUS.pool.rage.factor;
    }
    if (!amount) continue;
    const s = (b.stat[src] ??= { dmg: 0, kills: 0 }), was = o.hp;
    s.dmg += Math.max(0, Math.min(was, amount));
    if (b.tug.v2 && !s.by) { const by = byId.get(src); if (by?.card) s.by = [by.team, by.card]; } // for the end screen (tug-recap.js), read by no rule
    o.hp -= amount;
    o.ht = b.tick;
    if (was > 0 && o.hp <= 0) { o.killer = src; s.kills++; down.push(o); }
  }
  hits.length = 0;
  const run = b.tug.combo ? combo(b, down, ev) : [0, 0]; // the place in the run of each side, counted on below
  for (const u of down) {
    u.dead = true;
    u.deadAt = b.tick;
    const death = { k: 'death', u };
    if (u.born !== undefined) {
      const worth = tugPrice(b, tugKey(u)) / menOf(tugKey(u));
      b.tug.lost[u.team] += worth;
      if (b.tug.meter) score(b, u); // the assault bar counts by tier, not by these points
      if (b.tug.score) {
        death.kill = killScore(b, u, worth, 1 + stageOf(++run[1 - u.team])); // the display shows it at the place of the kill
        b.tug.score = swap(b.tug.score, death.kill.team, b.tug.score[death.kill.team] + death.kill.pts);
      }
    }
    ev.push(death);
  }
}

/** One tick (1/60 s). */
export function tugStep(b, ev = []) {
  if (b.over) return;
  b.units.reverse(); // who moves and shoots first changes every tick: neither side is always the first (the mirror test)
  const was = keepBefore(b);
  levels(b);
  const wired = wireBefore(b);
  stepBattle(b, ev);
  boomers(b, ev);
  keepMove(b, was);
  wireMove(wired);
  fenceNews(b, ev);
  burn(b, ev);
  traps(b);
  blasts(b, ev);
  keepStep(b, ev);
  strike(b, ev);
  if (b.tug.combo) comboEnd(b);
  if (b.tug.bonus) draw(b, ev);
  if (b.tug.gear !== undefined) mend(b);
  expire(b, ev);
  crate(b);
  const houses = b.tug.hq.map((id) => b.units.find((u) => u.id === id));
  for (const u of houses) { u.x = hqX(b, u.team); u.y = b.ch / 2; } // a house is never pushed
  const wall = hqX(b, 1) - TUG.stop; // seen from team 0; mirrored for team 1
  for (const u of b.units) if (!u.dead && u.born !== undefined && (UNITS[u.t].noEnd || UNITS[u.t].foot || u.w === 'nin')) u.x = u.team === 0 ? Math.min(u.x, wall) : Math.max(u.x, b.w - wall);
  if (b.tick % 60 === 0) b.units = b.units.filter((u) => !u.dead || u.hq || b.tick - u.deadAt < 1800);

  if (b.tick % TUG.payTicks === 0) for (const team of [0, 1]) {
    const pay = tugRate(b, team) * TUG.payTicks * DT;
    b.money[team] = b.tug.v2 ? Math.round((b.money[team] + pay) * 1000) / 1000 : round(b.money[team] + pay); // v2 earns thirds: steps of 0.1 would lose some of it
    b.st.income[team] += pay;
  }
  const due = tugDue(b);
  if (due.rest === due.span && b.tick > 0) for (const team of [0, 1]) delivery(b, team);
  if (b.tick % TUG.door.ticks === 0) for (const team of [0, 1]) {
    b.tug.out[team].splice(0, b.tug.per[team]).forEach((key, n) => deliver(b, team, key, n, ev));
  }
  if (b.tick > TUG.overtime && b.tick % 60 === 0) for (const u of houses) u.hp -= u.mh * TUG.drain;

  const fallen = houses.map((u) => u.hp <= 0);
  if (!fallen[0] && !fallen[1]) return;
  for (const u of houses) if (u.hp <= 0 && !u.dead) { u.dead = true; u.deadAt = b.tick; ev.push({ k: 'death', u }); }
  // both in the same tick: whoever destroyed more (in money) wins, else it is a draw
  const [l0, l1] = b.tug.lost;
  b.winner = fallen[0] && fallen[1] ? (l1 > l0 ? 0 : l0 > l1 ? 1 : null) : fallen[0] ? 1 : 0;
  b.over = true;
  ev.push({ k: 'win', team: b.winner });
}
