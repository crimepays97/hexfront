// tug.js - the rules of "Tauziehen" (docs/packages/tauziehen.md): one narrow lane, a house with hit points per side, a standing order delivered every 20 s.
// A match is a match of rt.js with `b.tug` (createRt(seed, { tug: { loadouts } })); rt.js hands setup, orders and steps over to here, the fight itself is sim.js.
// b.tug holds plain data only (the match is copied), and orders replace its objects instead of changing them (rtPreview works on a shallow copy).
import { simUnit, statsOf, stepBattle, UNITS, WEAPONS } from './sim.js';
import { TANK_CARDS, eventOf, eventRules } from './tug-events.js';
import { REKGUN } from './rek.js';
import { TUG, TUG_TIER, TUG_LOADOUT, loadoutOk, tugRules } from './tug-cards.js';
import { TUG_FOCUS, tugKey, tugStats } from './tug-stats.js';
import { keepInit, keepCheck, keepOrder, keepDeliver, keepBefore, keepMove, keepStep, sealed, buildFort } from './tug-keep.js';

const DT = 1 / 60;
const FOCUS_WAIT = 120; // ticks between two changes of the target choice: no endless clicking
const menOf = (key) => TUG.men[key] ?? 1;
const priceOf = (key) => (key === 'brk' ? TUG.breaker.price : TUG.price[TUG_TIER[key]]);
const levelIncome = (lv) => TUG.workerIncome * 2 ** (lv - 1);
const round = (v) => Math.round(v * 100) / 100; // money in steps of 0.1: no float dust
const dirOf = (team) => (team === 0 ? 1 : -1);
const hqX = (b, team) => (team === 0 ? TUG.hqX : b.w - TUG.hqX); // b.w: the length of this match
const swap = (arr, i, v) => arr.map((x, k) => (k === i ? v : x));
/** What a card costs in this match (the event can halve tanks or infantry). */
export function tugPrice(b, key) {
  const base = priceOf(key), e = eventRules(b);
  if (e.tankPrice && TANK_CARDS.includes(key)) return round(base * e.tankPrice);
  if (e.infPrice && (key === 'rek' || WEAPONS[key])) return round(base * e.infPrice);
  return base;
}
/** Ticks between two deliveries in this match. */
export const tugTakt = (b) => eventRules(b).takt ?? tugRules(b.tug.v2).takt;
/** Why the event forbids this card; null when it does not. */
export const tugBanned = (b, key) => (eventRules(b).noAir && UNITS[key]?.air ? 'nofly' : null);

export function tugSetup(b, opts, seed = 1) {
  const lo = [0, 1].map((t) => [...(loadoutOk(opts.loadouts?.[t]) ? opts.loadouts[t] : TUG_LOADOUT)]);
  const rules = tugRules(opts.v2);
  b.w = rules.w; b.ch = TUG.ch;
  b.units = []; b.nid = 1;
  b.money = [TUG.start, TUG.start];
  b.queue = [{}, {}];
  b.workers = [0, 0]; b.free = [0, 0];
  b.gnss = [true, true]; // no fog
  const hq = [0, 1].map((team) => {
    const u = simUnit(b, { id: b.nid++, t: 'bun', team, x: hqX(b, team), y: TUG.ch / 2, hpMax: TUG.hqHp }, 0);
    u.hq = true;
    b.units.push(u);
    return u.id;
  });
  const trench = [0, 1].map(() => ({ ready: TUG.trench.first, until: 0 }));
  b.tug = { lo, tier: [1, 1], wl: [[], []], forts: [{}, {}], hq, out: [[], []], per: [0, 0], lost: [0, 0], hits: [], trench, pay: [0, 1].map((t) => (TUG.levelPay[opts.levels?.[t]] ?? 1) * (opts.v2 ? rules.pay : 1)), v2: !!opts.v2, ...(opts.v2 ? { keep: keepInit(), focus: [null, null], focusAt: [0, 0], event: opts.event === undefined ? eventOf(seed) : opts.event } : {}) }; // the event of the match (new rules); opts.event: only the tests set it // v2: the new rules of the two player game (switch from the server) // wl: the level of every worker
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
  if (a?.type === 'worker') return a.d === -1 ? 'bad' : b.workers[team] >= TUG.maxWorkers ? 'workers' : money < TUG.workerPrice ? 'money' : null;
  if (a?.type === 'workerup') { const up = tugNextUp(b, team); return up ? (money < up.price ? 'money' : null) : b.workers[team] ? 'level' : 'noworker'; }
  if (a?.type === 'tierup') return T.tier[team] >= 4 ? 'top' : money < TUG.tierPrice[T.tier[team] + 1] ? 'money' : null;
  if (a?.type === 'ignite') return b.tick < T.trench[team].ready ? 'cool' : null;
  if (a?.type === 'fort') return !Object.hasOwn(TUG.forts, a.key) ? 'bad' : T.forts[team][a.key] ? 'built' : money < TUG.fortPrice ? 'money' : null;
  if (a?.type === 'keep' || a?.type === 'breaker' || a?.type === 'seal') return keepCheck(b, team, a);
  if (a?.type === 'focus') return !T.focus || !TUG_FOCUS.includes(a.key) ? 'bad' : (T.focus[team] ?? 'std') === a.key ? 'same' : b.tick < T.focusAt[team] ? 'focuswait' : null;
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
  } else if (a.type === 'worker') {
    b.money[team] = round(b.money[team] - TUG.workerPrice);
    b.workers[team]++;
    b.tug = { ...T, wl: swap(T.wl, team, [...T.wl[team], 1]) };
  } else if (a.type === 'workerup') {
    const { i, price } = tugNextUp(b, team);
    b.money[team] = round(b.money[team] - price);
    b.tug = { ...T, wl: swap(T.wl, team, swap(T.wl[team], i, T.wl[team][i] + 1)) };
  } else if (a.type === 'tierup') {
    b.money[team] = round(b.money[team] - TUG.tierPrice[T.tier[team] + 1]);
    b.tug = { ...T, tier: swap(T.tier, team, T.tier[team] + 1) };
  } else if (a.type === 'ignite') {
    b.tug = { ...T, trench: swap(T.trench, team, { ready: b.tick + TUG.trench.cool, until: b.tick + TUG.trench.burn }) };
  } else if (a.type === 'fort') {
    b.money[team] = round(b.money[team] - TUG.fortPrice);
    buildFort(b, team, a.key);
  } else if (a.type === 'focus') {
    b.tug = { ...T, focus: swap(T.focus, team, a.key === 'std' ? null : a.key), focusAt: swap(T.focusAt, team, b.tick + FOCUS_WAIT) };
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

/** Money per second. */
export const tugRate = (b, team) => (TUG.income + b.tug.wl[team].reduce((s, lv) => s + levelIncome(lv), 0) + (b.tug.keep?.[team].dir === 'spark' && b.tug.keep[team].level >= 3 ? TUG.keep.pay : 0)) * b.tug.pay[team];
/** The worker the next level-up goes to (the lowest one under the unlocked tier) and its price; null when there is none. */
export function tugNextUp(b, team) {
  const wl = b.tug.wl[team], low = Math.min(...wl);
  return low < b.tug.tier[team] ? { i: wl.indexOf(low), level: low + 1, price: TUG.workerUp[low + 1] } : null;
}

/** One card leaves the house; `n` is its place in the row. */
function deliver(b, team, key, n, ev) {
  const dir = dirOf(team), lanes = TUG.door.y.length, row = Math.floor(n / lanes), lane = TUG.door.y[n % lanes] + Math.floor(row / 3) * 12, back = (row % 3) * TUG.door.deep; // a huge row starts over beside itself: never behind the house; x below varies by 3 px per man, or ties always fall to the same side
  const kind = key === 'brk' ? { t: 'plz' } : key === 'rek' ? { t: 'sol', w: 'ak' } : WEAPONS[key] ? { t: 'sol', w: key } : { t: key };
  const hpMax = (key === 'rek' ? REKGUN.hp : tugStats(statsOf(kind.t, kind.w), key).hp) * (eventRules(b).hp ?? 1);
  for (let i = 0; i < menOf(key); i++) {
    const [ox, oy] = TUG.pair[i];
    const u = simUnit(b, { id: b.nid++, ...kind, team, x: hqX(b, team) + dir * (TUG.door.x - back + ox + (b.rng() - 0.5) * 6), y: TUG.ch / 2 + lane + oy, hpMax }, b.rng() * 0.5);
    u.card = key;
    u.born = b.tick;
    u.a = team === 0 ? 0 : Math.PI;
    b.st.spawned[team][key] = (b.st.spawned[team][key] ?? 0) + 1;
    b.units.push(u);
    ev.push({ k: 'spawn', u });
  }
}

/** The burning trenches: every half second each enemy on the ground inside the strip takes a hit. Aircraft, houses and emplacements are out of reach. */
function burn(b, ev) {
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

/** The hits of this step, all at once: whoever shot first this tick, both sides fired. */
function strike(b, ev) {
  const hits = b.tug.hits;
  if (!hits.length) return;
  const byId = new Map(b.units.map((u) => [u.id, u]));
  const down = [];
  for (const [id, full, src] of hits) {
    const o = byId.get(id);
    if (!o || o.dead) continue;
    const amount = sealed(b, o, full, src);
    if (!amount) continue;
    const s = (b.stat[src] ??= { dmg: 0, kills: 0 }), was = o.hp;
    s.dmg += Math.max(0, Math.min(was, amount));
    if (b.tug.v2 && !s.by) { const by = byId.get(src); if (by?.card) s.by = [by.team, by.card]; } // for the end screen (tug-recap.js), read by no rule
    o.hp -= amount;
    o.ht = b.tick;
    if (was > 0 && o.hp <= 0) { o.killer = src; s.kills++; down.push(o); }
  }
  hits.length = 0;
  for (const u of down) {
    u.dead = true;
    u.deadAt = b.tick;
    if (u.born !== undefined) b.tug.lost[u.team] += tugPrice(b, tugKey(u)) / menOf(tugKey(u));
    ev.push({ k: 'death', u });
  }
}

/** One tick (1/60 s). */
export function tugStep(b, ev = []) {
  if (b.over) return;
  b.units.reverse(); // who moves and shoots first changes every tick: neither side is always the first (the mirror test)
  const was = keepBefore(b);
  stepBattle(b, ev);
  keepMove(b, was);
  burn(b, ev);
  keepStep(b, ev);
  strike(b, ev);
  const houses = b.tug.hq.map((id) => b.units.find((u) => u.id === id));
  for (const u of houses) { u.x = hqX(b, u.team); u.y = TUG.ch / 2; } // a house is never pushed
  const wall = hqX(b, 1) - TUG.stop; // seen from team 0; mirrored for team 1
  for (const u of b.units) if (!u.dead && u.born !== undefined && (UNITS[u.t].noEnd || UNITS[u.t].foot)) u.x = u.team === 0 ? Math.min(u.x, wall) : Math.max(u.x, b.w - wall);
  if (b.tick % 60 === 0) b.units = b.units.filter((u) => !u.dead || u.hq || b.tick - u.deadAt < 1800);

  if (b.tick % TUG.payTicks === 0) for (const team of [0, 1]) {
    const pay = tugRate(b, team) * TUG.payTicks * DT;
    b.money[team] = b.tug.v2 ? Math.round((b.money[team] + pay) * 1000) / 1000 : round(b.money[team] + pay); // v2 earns thirds: steps of 0.1 would lose some of it
    b.st.income[team] += pay;
  }
  if (b.tick % tugTakt(b) === 0) for (const team of [0, 1]) {
    const out = b.tug.out[team];
    keepDeliver(b, team, out);
    for (const key of b.tug.lo[team]) {
      let have = TUG.alive[key] ? b.units.filter((u) => u.team === team && u.card === key && !u.dead && u.born !== undefined).length + out.filter((k) => k === key).length : 0;
      for (let n = b.queue[team][key] ?? 0; n > 0; n--) {
        if (TUG.alive[key] && have++ >= TUG.alive[key]) break;
        out.push(key);
      }
    }
    b.tug = { ...b.tug, per: swap(b.tug.per, team, Math.max(TUG.door.y.length, Math.ceil(out.length / TUG.door.rows))) };
  }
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
