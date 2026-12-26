// op.js - the rules of the mode "Operation" (docs/features/operation.md): five rounds on the map of op-map.js. Before each the world stands still and both sides buy and give their three squads a goal;
// buildings held at the end of a round help in the next one, the winner of a round gets a reserve for the last: the battle for the citadel. Pure rules, no DOM: op-view.js is the page. How squads walk: op-path.js.
import { rtStep, spawnOf } from './rt.js';
import { REK, WIKI_CARDS, TIER, unitOpen, unitPrice, cardPrice } from './rt-cards.js';
import { gunner } from './duel-sim.js';
import { simUnit, BODY } from './sim.js';
import { nodesOf, researchCost } from './research-tree.js';
import { taker } from './houses.js';
import { mapFight, mapStrike, canStand } from './map-data.js';
import { operationMap, keySpots, startOf, GOALS, groundCost } from './op-map.js';

/** All numbers chosen by the AI. secs: length of the rounds, plan: time to plan (the first is longer), win: seconds the citadel has to be held in all, wave: seconds between two reserves, tier: the highest tier on sale in a round. */
export const OP = { secs: [150, 150, 150, 150, 240], plan: [90, 45, 45, 45, 60], budget: [2000000, 2400000, 2800000, 3200000, 6000000], reserve: 1200000, wave: 30, win: 90, cap: 80, tier: [2, 3, 3, 4, 4], squads: 3, turns: 1, strikes: 1 };
export const LAST = OP.secs.length - 1;
/** Not in this mode: they live from money, houses, tunnels or an airfield. */
const NOT = new Set(['smu', 'erp', 'bos', 'grb', 'bmb', 'rad', 'spw']);
export const opCards = (fac) => WIKI_CARDS.filter((k) => unitOpen(k, fac) && !NOT.has(k));
/** Is a card on sale in this round? Free units (GIFTS) do not ask. */
export const onSale = (k, round) => (TIER[k] ?? 1) <= OP.tier[round];
export const OP_TACS = ['strike', 'emp', 'gunship'];
/** Researches that change nothing here (they live from chips, oil, houses, scrap or tunnels); as a precondition they count as met. The hidden radio research needs a satellite station. */
export const OP_NO_RESEARCH = new Set(['fabrik', 'liefer', 'schmier', 'erpresserring', 'konto', 'fracht', 'gazprom', 'opec', 'stuetz', 'junta', 'recycling']);
/** Why a research cannot be had by this side: '' (it can, money aside), 'req', 'fork' or 'off'. */
export function researchWhy(M, team, key) {
  const all = nodesOf(M.facs[team]).filter((n) => !n.hide), nd = all.find((n) => n.k === key), have = M.res[team];
  if (!nd) return 'faction'; if (OP_NO_RESEARCH.has(key)) return 'off';
  if (nd.req.some((k) => !have[k] && !OP_NO_RESEARCH.has(k))) return 'req';
  return nd.fork && all.some((o) => o.fork === nd.fork && o.k !== key && have[o.k]) ? 'fork' : '';
}
/** The head quarters, while planning: paid from the budget of the round, at the usual price, at work at once and to the end of the operation. Returns null, or why not. */
export function research(M, team, key) {
  if (M.phase !== 'plan') return 'phase'; if (M.res[team][key]) return 'built'; const why = researchWhy(M, team, key); if (why) return why;
  const p = researchCost(key, M.facs[team]); if (M.money[team] < p) return 'money';
  M.money[team] -= p; M.res[team][key] = true; M.b.research = M.b.research.map((r, i) => (i === team ? { ...r, [key]: true } : r)); return null;
}
/** Where the men of a recruit card stand: three with the conscription decree. */
const spread = (M, team, k) => (k !== 'rek' ? [[0, 0]] : M.res[team].wehr ? REK.offWehr : REK.off);
const vehicle = (k) => spawnOf(k).t !== 'sol';
/** The free units: a vehicle (factory), a tank (foundry), men (inn). */
export const FREE = {
  aegis: { vehicle: ['hmr'], tank: ['kol'], men: ['ak', 'ak', 'ak', 'ak', 'gl', 'gl'] }, krasny: { vehicle: ['tgr'], tank: ['zar'], men: ['rek', 'rek', 'rpg'] },
  cartel: { vehicle: ['nar'], tank: ['shm'], men: ['uzi', 'uzi', 'uzi', 'uzi', 'uzi', 'sic'] }, freedom: { vehicle: ['tec'], tank: ['plz'], men: ['gue', 'gue', 'gue', 'gue', 'mol', 'mol'] },
};
/** What a building gives in the round after it was held: money, free units, heal (share of the full health), radio (the goals of the enemy squads), depot (new units may start there),
 *  off (share off the price of vehicles), strikes (more of them), cheap (share off the price of a strike). A favourite gives `full` to its faction and `some` to the others. */
export const GIFTS = {
  market: { money: 200000 }, factory: { free: 'vehicle' }, hospital: { heal: 0.5 }, police: { radio: 1 }, depot: { depot: 1 }, foundry: { free: 'tank' }, inn: { free: 'men' },
  fuel: { full: { off: 0.3 }, some: { off: 0.1 } }, relay: { full: { strikes: 1 }, some: { cheap: 0.3 } }, cityhall: { full: { money: 500000 }, some: { money: 150000 } }, scrapyard: { full: { free: 'tank' }, some: { money: 100000 } },
};
export const giftOf = (key, fac) => { const g = GIFTS[key.key]; return g.full ? (key.fac === fac ? g.full : g.some) : g; };

const out = (u) => u.dead || u.home || u.gone;
const mull = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** A match: facs [west, east], bots: the sides the computer plays. */
export function newMatch(facs, { seed = 1, bots = [1] } = {}) {
  const map = operationMap(facs), f = mapFight(map, seed), b = f.b, spots = keySpots(facs);
  b.gnss = [false, false]; b.fogD = b.w; // fog over the whole map: a side knows of an enemy only what its own units see (sim.js hideInFog)
  // only the key buildings can be taken: one entry of b.hz each (houses.js), with its own time
  const keys = spots.map((s) => { const n = map.items.findIndex((i) => i.a === s.a && i.x === s.x && i.y === s.y), mem = b.city.filter((c) => c.item === n).map((c) => c.id), l = mem.map((i) => b.city[i]), x0 = Math.min(...l.map((c) => c.x - c.hw)), x1 = Math.max(...l.map((c) => c.x + c.hw)), y0 = Math.min(...l.map((c) => c.y - c.hh)), y1 = Math.max(...l.map((c) => c.y + c.hh)); return { ...s, item: n, mem, bb: [x0, x1, y0, y1], to: { id: s.id, x: (x0 + x1) / 2, y: (y0 + y1) / 2, box: [(x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2] } }; });
  const n = keys.length, fill = (v) => new Array(n).fill(v), size = (i) => b.city[i].hw * b.city[i].hh;
  b.hz = { boss: [null, null], inside: [null, null], ids: keys.map((k) => k.mem.reduce((a, i) => (size(i) > size(a) ? i : a))), mem: keys.map((k) => k.mem), bb: keys.map((k) => k.bb), need: keys.map((k) => k.secs), own: fill(-1), ct: fill(-1), cs: fill(0), n: [0, 0], mult: [1, 1], kn: [fill(-1), fill(-1)] };
  const fast = new Set(keys.flatMap((k) => k.mem)); b.city.forEach((c) => { if (fast.has(c.id) || map.items[c.item]?.a === 'citadel') c.mh = c.hp = Infinity; }); // what is fought for cannot fall
  b.op = { squads: [0, 1].map(() => Array.from({ length: OP.squads }, () => ({ to: null, hold: false, from: null }))), ways: new Map(), grids: [], made: -1, cost: groundCost(map) };
  const M = { f, b, map, facs, keys, bots, rng: mull(seed * 7919 + 17), round: -1, phase: 'plan', left: 0, hold: [0, 0], inZone: [0, 0], money: [0, 0], res: [{}, {}], wins: [0, 0], log: [], bought: [], turns: [0, 0], strikes: [0, 0], gifts: [{}, {}], waves: [[], []], over: null, buyN: 0, rings: {} };
  f.step = (d, ev) => stepMatch(M, ev); f.tac = facs.map((fac) => ({ left: Object.fromEntries([...opCards(fac), ...OP_TACS].map((k) => [k, 1])), used: {} })); // what may appear: game.js loads its sounds
  openPlan(M);
  return M;
}
export const goalOfRound = (M, r = M.round) => GOALS[Math.min(r, LAST)];
const goalTo = (g) => ({ id: g.id, x: g.x, y: g.y, r: g.r });
export const alive = (M, team, squad) => M.b.units.filter((u) => u.team === team && u.sq !== undefined && !out(u) && (squad === undefined || u.sq === squad));
/** The tier points of a side's living units. */
export const power = (M, team) => alive(M, team).reduce((a, u) => a + (TIER[u.card] ?? 1), 0);

// ---- planning ----
function openPlan(M) {
  M.round++; M.phase = 'plan'; M.left = OP.plan[M.round]; M.hold = [0, 0]; M.inZone = [0, 0]; M.bought = []; M.turns = [OP.turns, OP.turns]; M.strikes = [OP.strikes, OP.strikes];
  for (const t of [0, 1]) {
    M.money[t] += OP.budget[M.round]; const g = (M.gifts[t] = { money: 0, off: 0, cheap: 0, heal: 0, radio: false, depots: [], free: [], from: [] });
    M.keys.forEach((k, i) => {
      if (M.b.hz.own[i] !== t) return; const q = giftOf(k, M.facs[t]); g.from.push(k.id);
      if (q.money) g.money += q.money; if (q.free) g.free.push(...FREE[M.facs[t]][q.free]); if (q.heal) g.heal += q.heal; if (q.radio) g.radio = true; if (q.depot) g.depots.push(k.id); if (q.off) g.off = Math.max(g.off, q.off); if (q.cheap) g.cheap = Math.max(g.cheap, q.cheap); if (q.strikes) M.strikes[t] += q.strikes;
    });
    M.money[t] += g.money; if (g.heal) for (const u of alive(M, t)) u.hp = Math.min(u.mh, u.hp + u.mh * g.heal);
    M.b.op.squads[t].forEach((s) => { s.to = goalTo(goalOfRound(M)); s.hold = false; if (!g.depots.includes(s.from)) s.from = null; });
    for (const k of g.free) put(M, t, 0, k);
  }
  for (const t of M.bots) botPlan(M, t); // it decides before the other side has done anything: it cannot know the plan of the player
}
const placeOf = (M, team, squad) => { const s = M.b.op.squads[team][squad], k = s.from && M.keys.find((q) => q.id === s.from); return k ? { x: k.to.x + (team ? 1 : -1) * (k.to.box[2] + 130), y: k.to.y } : startOf(team, squad); };
/** A free place near a point, in rings. */
function freeAt(M, k, team, at, taken = []) {
  const step = vehicle(k) ? 130 : 48, near = [...M.b.units.filter((u) => !out(u) && Math.abs(u.x - at.x) < 1500 && Math.abs(u.y - at.y) < 1500), ...taken];
  for (let r = 0; r < 24; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
    if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const x = at.x + i * step, y = at.y + j * step;
    if (canStand(M.map, M.b.city, k, x, y) && !near.some((u) => Math.hypot(u.x - x, u.y - y) < step * 0.5 + (BODY[u.t]?.[0] ?? 18) * 0.9)) return { x, y };
  }
  return { ...at };
}
/** Puts the unit(s) of a card on the field and returns them. */
function put(M, team, squad, k) {
  const b = M.b, at = freeAt(M, k, team, placeOf(M, team, squad)), offs = spread(M, team, k), fwd = team ? -1 : 1;
  return offs.map(([ox, oy]) => { const u = simUnit(b, { id: b.nid++, ...spawnOf(k), team, x: at.x + fwd * ox, y: at.y + oy }, M.rng() * 0.5); u.card = k; u.sq = squad; u.hid = true; u.ang = u.a = team ? Math.PI : 0; b.units.push(u); M.f.men.push({ u, side: team, k, cost: unitPrice(k, M.facs[team], M.res[team]) / offs.length, s: null }); return u; });
}
export const priceFor = (M, team, k) => Math.round((unitPrice(k, M.facs[team], M.res[team]) * (vehicle(k) ? 1 - M.gifts[team].off : 1)) / 1000) * 1000;
/** Buys one card for a squad. Returns null, or why not. */
export function buy(M, team, squad, k) {
  if (M.phase !== 'plan') return 'phase'; if (!opCards(M.facs[team]).includes(k)) return 'faction'; if (!onSale(k, M.round)) return 'tier';
  const p = priceFor(M, team, k); if (M.money[team] < p) return 'money'; if (alive(M, team).length + spread(M, team, k).length > OP.cap) return 'cap';
  M.money[team] -= p; M.bought.push({ team, squad, k, paid: p, us: put(M, team, squad, k) }); M.buyN++; return null;
}
/** Takes back the last one of this card bought for the squad in this round, for the full price. */
export function sell(M, team, squad, k) {
  if (M.phase !== 'plan') return 'phase'; const i = M.bought.findLastIndex((q) => q.team === team && q.squad === squad && q.k === k); if (i < 0) return 'none';
  const [q] = M.bought.splice(i, 1), gone = new Set(q.us); M.b.units = M.b.units.filter((u) => !gone.has(u)); M.f.men = M.f.men.filter((m) => !gone.has(m.u)); M.money[team] += q.paid; return null;
}
/** Where the new units of a squad start: null (in front of the base) or the id of a logistics centre that is held. */
export function setFrom(M, team, squad, id) {
  if (M.phase !== 'plan' || (id && !M.gifts[team].depots.includes(id))) return 'bad'; M.b.op.squads[team][squad].from = id;
  const mine = M.bought.filter((q) => q.team === team && q.squad === squad), all = new Set(mine.flatMap((q) => q.us)); M.b.units = M.b.units.filter((u) => !all.has(u));
  for (const q of mine) { const at = freeAt(M, q.k, team, placeOf(M, team, squad)), offs = spread(M, team, q.k); q.us.forEach((u, i) => { u.x = at.x + (team ? -1 : 1) * (offs[i]?.[0] ?? 0); u.y = at.y + (offs[i]?.[1] ?? 0); M.b.units.push(u); }); }
  return null;
}
/** What lies at a point of the map as a goal for a squad: a key building, the goal of the round, or just the place. */
export function targetAt(M, x, y) {
  const k = M.keys.find((q) => { const [cx, cy, hw, hh] = q.to.box; return Math.abs(x - cx) < hw + 90 && Math.abs(y - cy) < hh + 90; }); if (k) return k.to;
  const g = goalOfRound(M); if (Math.hypot(x - g.x, y - g.y) < g.r) return goalTo(g);
  if (x < 60 || y < 60 || x > M.map.w - 60 || y > M.map.h - 60 || !canStand(M.map, M.b.city, 'ak', x, y)) return null;
  return { id: `p${Math.round(x)},${Math.round(y)}`, x: Math.round(x), y: Math.round(y), r: 170 };
}
/** Gives a squad a goal: free while planning, once a round for all squads together while the round runs. */
export function order(M, team, squad, to) {
  if (!to || M.over) return 'bad'; const s = M.b.op.squads[team][squad];
  if (M.phase === 'fight') { if (s.to?.id === to.id) return null; if (M.turns[team] <= 0) return 'turns'; M.turns[team]--; }
  s.to = to; s.hold = false; s.hunt = null; return null;
}
/** Stop or go on: free, at any time. */
export function setHold(M, team, squad, on) { M.b.op.squads[team][squad].hold = !!on; }

// ---- the round ----
export function begin(M) {
  if (M.phase !== 'plan') return; M.phase = 'fight'; M.left = OP.secs[M.round]; for (const l of M.b.op.squads) for (const s of l) s.hunt = null;
  if (M.round === LAST) { M.b.gnss = [true, true]; M.waves = [0, 1].map((t) => Array.from({ length: M.wins[t] }, (_, i) => (i + 1) * OP.wave)); } // the last battle: no fog, and the reserves arrive one after the other
}
export const strikePrice = (M, team, key) => Math.round(cardPrice(key) * (1 - M.gifts[team].cheap));
export function strike(M, team, key, x, y) {
  if (M.phase !== 'fight') return 'phase'; if (!OP_TACS.includes(key)) return 'faction'; if (M.strikes[team] <= 0) return 'used'; const p = strikePrice(M, team, key); if (M.money[team] < p) return 'money';
  const e = mapStrike(M.f, team, key, x, y); if (e) return e; M.money[team] -= p; M.strikes[team]--; return null;
}
/** A reserve: bought by itself for OP.reserve, it joins the squads in turn. */
function reserve(M, team) { let left = OP.reserve, sq = 0; for (const k of basket(M, team, left)) { put(M, team, sq++ % OP.squads, k); left -= unitPrice(k, M.facs[team], {}); } M.log.push({ k: 'wave', team, t: M.b.tick }); }

export function stepMatch(M, ev = []) {
  const b = M.b; if (M.phase !== 'fight') return;
  for (const t of [0, 1]) { b.money[t] = 9e9; b.oil[t] = 9e5; b.town[t] = 0; }
  for (const t of [0, 1]) gunner(b, t, b.units.filter((u) => u.team !== t && !out(u) && !u.hid));
  rtStep(b, ev); M.left -= 1 / 60;
  if (b.tick % 30 === 0) for (const m of M.f.men) m.s = b.stat[m.u.id] ?? m.s; // rt.js folds the numbers of the dead away after a while
  if (b.tick % 6) return;
  const g = goalOfRound(M), v = [0, 0], last = M.round === LAST;
  for (const u of b.units) if (u.sq !== undefined && taker(u) && Math.hypot(u.x - g.x, u.y - g.y) < g.r) v[u.team] += TIER[u.card] ?? 1;
  M.inZone = v; if (v[0] !== v[1]) M.hold[v[0] > v[1] ? 0 : 1] += 0.1; // the stronger side in the area collects time
  if (b.tick % 30 === 0) hunt(M, g, v);
  if (last) for (const t of [0, 1]) while (M.waves[t].length && OP.secs[LAST] - M.left >= M.waves[t][0]) { M.waves[t].shift(); reserve(M, t); }
  for (const t of M.bots) botFight(M, t);
  const gone = [0, 1].map((t) => !alive(M, t).length && !(last && M.waves[t].length)), held = [0, 1].find((t) => gone[1 - t] && !gone[t] && (last || M.hold[t] > M.hold[1 - t]));
  if (last && M.hold.some((h) => h >= OP.win - 1e-6)) finish(M, 'held'); else if (held !== undefined) finish(M, 'alone', held); else if (gone[0] && gone[1]) finish(M, 'none'); else if (M.left <= 0) finish(M, 'time');
}
/** Both sides stand in the area, but the building in its middle hides them from each other: then the side that is behind goes round it to the enemy (its time is running out), and one that is three times as strong goes and finishes it.
 *  The squads walk to one of eight places round the middle, the one next to the enemy, so that only a few path fields are needed. A squad on hold or with another goal stays out of it. */
function hunt(M, g, v) {
  const b = M.b, lead = v[0] === v[1] ? -1 : v[0] > v[1] ? 0 : 1, crush = lead >= 0 && v[1 - lead] > 0 && v[lead] >= 3 * v[1 - lead], ring = (M.rings[g.id] ??= Array.from({ length: 8 }, (_, i) => ({ id: g.id + 'ring' + i, x: g.x + Math.cos(i * 0.7854) * g.r * 0.78, y: g.y + Math.sin(i * 0.7854) * g.r * 0.78, r: Math.max(150, g.r * 0.22) })));
  const inside = (t, r) => b.units.filter((u) => u.team === t && u.sq !== undefined && taker(u) && Math.hypot(u.x - g.x, u.y - g.y) < r), foes = [inside(1, g.r), inside(0, g.r)], near = (l, x, y) => l.reduce((a, c) => (Math.hypot(c.x - x, c.y - y) < Math.hypot(a.x - x, a.y - y) ? c : a));
  for (const t of [0, 1]) b.op.squads[t].forEach((s, i) => { // the way round leads out of the area for a moment, so who goes is looked for in a wider circle
    const men = inside(t, g.r * 1.4).filter((u) => u.sq === i); s.hunt = null; if (!foes[t].length || s.hold || s.to?.id !== g.id || !men.length || (lead >= 0 && (t === lead) !== crush)) return;
    const x = men.reduce((q, u) => q + u.x, 0) / men.length, y = men.reduce((q, u) => q + u.y, 0) / men.length, foe = near(foes[t], x, y);
    const across = (x - g.x) * (foe.x - g.x) < 0 && Math.abs(foe.x - g.x) > g.r * 0.3, front = y > g.y + g.r * 0.45 && Math.abs(x - g.x) < g.r * 0.4; s.hunt = across && !front ? ring[2] : near(ring, foe.x, foe.y); // round the south side: there the camera sees them, the north lies behind the building
  });
}
function finish(M, why, side) {
  const [a, c] = M.hold, w = side ?? (Math.abs(a - c) > 0.05 ? (a > c ? 0 : 1) : null), last = M.round === LAST; M.left = Math.max(0, M.left);
  M.result = { round: M.round, winner: w, why, hold: [a, c], left: [0, 1].map((t) => alive(M, t).length) }; M.log.push({ k: 'round', ...M.result }); if (w !== null && !last) M.wins[w]++;
  if (last) { const p = [power(M, 0), power(M, 1)]; M.over = { winner: w ?? (p[0] === p[1] ? null : p[0] > p[1] ? 0 : 1), why: w === null ? 'power' : why }; M.phase = 'over'; } else M.phase = 'result';
}
/** From the result of a round to the next plan. */
export function nextPlan(M) { if (M.phase === 'result') openPlan(M); }

// ---- the computer ----
/** What to buy for this much money: about half men, half vehicles, at least a third against what flies; never the same in every match. */
function basket(M, team, money) {
  const fac = M.facs[team], all = opCards(fac).filter((k) => onSale(k, M.round)), men = all.filter((k) => !vehicle(k)), cars = all.filter((k) => vehicle(k) && k !== 'med'), list = []; let left = money, room = OP.cap - alive(M, team).length;
  for (let n = 0; n < 200 && room > 2; n++) { const pool = (list.length % 2 ? cars : men).filter((k) => priceFor(M, team, k) <= Math.min(left, money * 0.45)), k = pool.length ? pool[Math.floor(M.rng() * pool.length)] : men.filter((q) => priceFor(M, team, q) <= left)[0]; if (!k) break; list.push(k); left -= priceFor(M, team, k); room -= k === 'rek' ? 3 : 1; }
  return list;
}
function botPlan(M, team) {
  const last = M.round === LAST, keep = last ? 0 : 150000, goal = goalTo(goalOfRound(M)), sq = M.b.op.squads[team], own = (i) => M.b.hz.own[i] === team;
  // the first squad goes for the goal, the third for a building, the second for one of both; its favourite is worth most, a far one less
  const wish = M.keys.map((k, i) => ({ k, v: own(i) ? -1 : (k.fac === M.facs[team] ? 3 : k.fac ? 0.6 : 1) * (0.6 + M.rng() * 0.8) - Math.abs(k.to.x - startOf(team, 1).x) / 9000 })).sort((a, c) => c.v - a.v);
  sq[0].to = goal; sq[1].to = !last && M.rng() < 0.45 ? wish[1].k.to : goal; sq[2].to = last ? goal : wish[0].k.to;
  if (M.round > 0 && !last) { const open = nodesOf(M.facs[team]).filter((n) => !n.hide && !M.res[team][n.k] && !researchWhy(M, team, n.k) && researchCost(n.k, M.facs[team]) <= M.money[team] * 0.3); if (open.length) research(M, team, open[Math.floor(M.rng() * open.length)].k); } // one research a round, if it costs no more than a third
  for (const [i, k] of basket(M, team, M.money[team] - keep).entries()) buy(M, team, [0, 0, 1, 1, 2][i % 5], k);
}
function botFight(M, team) {
  const b = M.b, t = OP.secs[M.round] - M.left; if (b.tick % 60) return;
  if (M.turns[team] > 0 && M.round !== LAST) { const s = b.op.squads[team].findIndex((q, i) => { const k = M.keys.findIndex((o) => o.id === q.to?.id); return k >= 0 && b.hz.own[k] === team && alive(M, team, i).length > 1; }); if (s >= 0) order(M, team, s, goalTo(goalOfRound(M))); } // the building is taken: on to the goal
  if (t < 25 || M.strikes[team] <= 0 || M.money[team] < strikePrice(M, team, 'strike')) return;
  const seen = b.units.filter((u) => u.team !== team && !out(u) && !u.hid), own = alive(M, team); let best = null, top = 3; // only what its own units see
  for (const u of seen) { const v = seen.reduce((a, o) => a + (Math.hypot(o.x - u.x, o.y - u.y) < 230 ? TIER[o.card] ?? 1 : 0), 0) - own.filter((o) => Math.hypot(o.x - u.x, o.y - u.y) < 260).length; if (v > top) { top = v; best = u; } }
  if (best) strike(M, team, 'strike', best.x, best.y);
}
/** Lets the computer plan a side of the player too (tests, a player who has done nothing). */
export const autoPlan = botPlan;
