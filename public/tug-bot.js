// tug-bot.js - the computer opponent of "Tauziehen", one strength. It returns the actions it wants now (tug-match.js asks every half second).
// It reads only what a player sees: its own money, order and houses, and what stands on the field - never the enemy's money or order. It pays like a player.
import { UNITS } from './sim.js';
import { TUG, TUG_TIER, TUG_STRIKES, TUG_LVL, lvlPrice, tugRules } from './tug-cards.js';
import { tugNextUp, tugCheck, tugPrice, tugBanned } from './tug.js';
import { KEEP_DIRS } from './tug-keep.js';

/** Which cards answer what, the cheapest sensible first. */
const ANTI_AIR = ['ak', 'rpg', 'eli', 'rkt', 'tgr', 'hmr', 'jav', 'apc', 'dro', 'hal', 'vos'];
const ANTI_ARMOR = ['rpg', 'rkt', 'jav', 'kol', 'zar', 'shm', 'plz', 'dro', 'hal', 'mas'];
/** What it works towards, one after the other: ['army', money standing in the order], ['workers', count], ['tier', n], ['levels', all workers at n]. After the last one everything goes into the army. */
const PLAN = [['army', 72], ['workers', 3], ['keep', 1], ['army', 144], ['workers', 6], ['tier', 2], ['army', 400], ['keep', 2], ['levels', 2], ['tier', 3], ['keep', 3], ['army', 900], ['levels', 3], ['tier', 4], ['keep', 4], ['levels', 4]]; // 'keep': only the new rules (b.tug.v2)
const WEIGHT = [0, 1, 1.2, 1.2, 1]; // how the money of the order is spread over the tiers
const PRESSED = 900; // an enemy this near to the own house presses it

/** When it may start to save deliveries: in the first `open` ticks of every `every`, with at least `order` $ standing in the order. */
const LULL = { every: 2 * 60 * 60, open: 15 * 60, order: 200 };
const ENGAGED = 8; // it calls the assault when that many of its men have an enemy in reach
function engaged(b, team) {
  const foes = b.units.filter((u) => u.team !== team && !u.dead && u.born !== undefined);
  let n = 0;
  for (const u of b.units) {
    if (u.team !== team || u.dead || u.born === undefined || !foes.some((o) => Math.hypot(o.x - u.x, o.y - u.y) <= PRESSED)) continue;
    if (++n >= ENGAGED) break;
  }
  return n;
}

const menOf = (k) => TUG.men[k] ?? 1;

/** Cards' worth of the enemy on the field that fly / are vehicles. */
function threats(b, team) {
  let air = 0, armor = 0;
  for (const u of b.units) {
    if (u.team === team || u.dead || u.born === undefined) continue;
    const d = UNITS[u.t];
    if (d.air) air += 1 / menOf(u.card); else if (d.armor) armor += 1 / menOf(u.card);
  }
  return { air, armor };
}

/** Cards' worth of the enemy on the ground inside the own fire trench. */
function inTrench(b, team) {
  const { x, half } = tugRules(b.tug.v2).trench;
  let n = 0;
  for (const u of b.units) if (u.team !== team && !u.dead && u.born !== undefined && !UNITS[u.t].air && Math.abs(u.x - x[team]) <= half) n += 1 / menOf(u.card);
  return n;
}
const IGNITE = 6; // it lights the trench when that many cards of the enemy walk through it

/** Cards of the enemy on the ground where the wave of the own dam would catch them at once. */
function atDam(b, team) {
  const { at, back } = tugRules(true).damBreak, dir = team ? -1 : 1, x = team ? b.w - at : at;
  let n = 0;
  for (const u of b.units) if (u.team !== team && !u.dead && u.born !== undefined && !UNITS[u.t].air && (u.x - x) * dir >= -back && (u.x - x) * dir <= 900) n += 1 / menOf(u.card);
  return n;
}
const FLOODED = 6;

export function tugBot(b, team, rnd) {
  if (b.over) return [];
  const out = [], T = b.tug, tier = T.tier[team], workers = b.workers[team];
  let money = b.money[team];
  const queue = b.queue[team], mine = T.lo[team];
  const priceOf = (k) => tugPrice(b, k);
  const open = mine.filter((k) => TUG_TIER[k] <= tier && !tugBanned(b, k));
  const pick = (list) => list[Math.floor(rnd() * list.length)];
  const add = (k) => { out.push({ type: 'queue', key: k, d: 1 }); money -= priceOf(k); };
  if (b.tick >= T.trench[team].ready && inTrench(b, team) >= IGNITE) out.push({ type: 'ignite' });
  if (T.dam?.[team].at === null && atDam(b, team) >= FLOODED) out.push({ type: 'flood' });
  for (const key of T.strikes?.[team] ?? []) { // a tactical strike on the thickest group of the enemy (the EMP: of its vehicles)
    const S = TUG_STRIKES[key];
    if (!T.boon?.[team].free && (b.tick < (T.blastAt[team][key] ?? 0) || b.money[team] < S.price)) continue; // the drawn extra strike needs neither
    const foes = b.units.filter((u) => u.team !== team && !u.dead && u.born !== undefined && !UNITS[u.t].air && (key !== 'emp' || u.t !== 'sol'));
    let best = null, most = key === 'emp' ? 2 : 5;
    for (let i = 0, step = Math.ceil(foes.length / 60); i < foes.length; i += step) { const u = foes[i], n = foes.filter((o) => Math.hypot(o.x - u.x, o.y - u.y) <= S.r).length; if (n >= most) { most = n + 1; best = u; } }
    if (best) { out.push({ type: 'blast', key, x: Math.max(0, Math.min(b.w, best.x + (team === 0 ? -1 : 1) * 80 * S.delay)), y: best.y }); break; } // they walk towards him: aim ahead of them
  }
  const fort = (key) => {
    if (T.forts[team][key] || money < TUG.fortPrice) return false;
    out.push({ type: 'fort', key, x: 0, y: 0 }); money -= TUG.fortPrice; return true;
  };
  const value = (t) => mine.reduce((s, k) => s + (!t || TUG_TIER[k] === t ? (queue[k] ?? 0) * priceOf(k) : 0), 0);
  /** One card into the order: the tier that has the least money for its weight; false while it saves for that card. */
  const army = () => {
    const tiers = [1, 2, 3, 4].filter((t) => open.some((k) => TUG_TIER[k] === t));
    const t = tiers.reduce((a, c) => ((value(c) + TUG.price[c]) / WEIGHT[c] < (value(a) + TUG.price[a]) / WEIGHT[a] ? c : a));
    const can = open.filter((k) => TUG_TIER[k] === t && priceOf(k) <= money);
    if (!can.length) return false;
    add(pick(can));
    return true;
  };
  const near = b.units.filter((u) => u.team !== team && !u.dead && u.born !== undefined && Math.abs(u.x - (team === 0 ? TUG.hqX : b.w - TUG.hqX)) < PRESSED).length;

  // saving deliveries and the assault (new rules): it gathers a larger wave in a lull and sends it when pressed; the assault goes off in a fight
  const H = T.hold?.[team];
  if (H) {
    if (H.on && (near >= 4 || H.stored >= 2 || b.tick >= TUG.overtime)) out.push({ type: 'hold', on: false });
    else if (!H.on && !near && b.tick < TUG.overtime && b.tick % LULL.every < LULL.open && value() >= LULL.order) out.push({ type: 'hold', on: true });
    if (T.meter[team] >= 1 && (near >= 4 || engaged(b, team) >= ENGAGED)) out.push({ type: 'rush' });
  }

  // 1. answer what stands on the field: one counter card in the order for every three of the enemy's
  const seen = threats(b, team);
  for (const [n, list] of [[seen.air, ANTI_AIR], [seen.armor, ANTI_ARMOR]]) {
    const cards = open.filter((k) => list.includes(k));
    if (n <= 0 || !cards.length) continue; // nothing for it yet: the next tier brings it
    if (cards.reduce((s, k) => s + (queue[k] ?? 0), 0) >= Math.ceil(n / 3)) continue;
    const best = Math.max(...cards.map((k) => TUG_TIER[k]));
    let k = pick(cards.filter((c) => TUG_TIER[c] === best));
    if (money < priceOf(k)) k = cards.reduce((a, c) => (priceOf(c) < priceOf(a) ? c : a));
    if (money >= priceOf(k)) add(k);
    return out; // bought, or saving for it
  }
  // the fortifications (new rules): seal under pressure, a wall breaker against a grown house
  const K = T.keep?.[team];
  if (K && !tugCheck(b, team, { type: 'seal' }) && (near >= 8 || b.units.some((u) => u.team !== team && u.card === 'brk' && !u.dead))) out.push({ type: 'seal' });
  if (K && near < 8 && !tugCheck(b, team, { type: 'breaker' }) && value() >= 144) { out.push({ type: 'breaker' }); money -= TUG.breaker.price; }
  // 2. emplacements when the enemy stands before the house
  for (const [key, men] of [['mg', 8], ['pak', 16], ['mor', 24]]) if (near >= men) fort(key);
  // the enemy has clearly more on the field: the army first, no saving for later
  const men = (mine_) => b.units.reduce((s, u) => s + (!u.dead && u.born !== undefined && (u.team === team) === mine_ ? 1 / menOf(u.card) : 0), 0);
  if (men(false) > 6 + men(true) * 1.3) { army(); army(); army(); return out; }
  if (near >= 8) { army(); return out; }
  // a level for the card it orders most (new rules), once enough of it stands in the order
  if (T.lvl) {
    const k = open.filter((c) => (T.lvl[team][c] ?? 1) < TUG_LVL.max && (queue[c] ?? 0) >= 3).sort((p, q) => queue[q] - queue[p])[0];
    if (k && money >= lvlPrice(k, (T.lvl[team][k] ?? 1) + 1)) { out.push({ type: 'lvl', key: k }); return out; }
  }
  // 3. the next step of the plan
  for (const [what, n] of PLAN) {
    if (what === 'keep') {
      if (!K || K.level >= n || K.done || tier < TUG.keep.tierNeed[K.level + 1]) continue;
      if (money >= TUG.keep.price[K.level + 1]) out.push({ type: 'keep', ...(K.level === 1 ? { dir: KEEP_DIRS[Math.floor(rnd() * KEEP_DIRS.length)] } : {}) });
      return out;
    }
    if (what === 'army' ? value() >= n : what === 'workers' ? workers >= n : what === 'tier' ? tier >= n : T.wl[team].length && T.wl[team].every((l) => l >= n)) continue;
    if (what === 'army') army();
    else if (what === 'workers') { if (money >= tugRules(T.v2).workerPrice) out.push({ type: 'worker' }); }
    else if (what === 'tier') { if (money >= tugRules(T.v2).tierPrice[tier + 1]) out.push({ type: 'tierup' }); }
    else { const up = tugNextUp(b, team); if (up && money >= up.price) out.push({ type: 'workerup' }); }
    return out;
  }
  army();
  return out;
}
