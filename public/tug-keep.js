// tug-keep.js - the fortifications on the houses of "Tauziehen" (docs/packages/tauziehen-befestigungen.md): four stages in one of three directions, the
// wall breaker against them, the seal. Only in the new rules (b.tug.v2; else b.tug.keep does not exist). Plain data, objects are replaced by orders and steps.
// No dice: targets go by distance, ties to the smaller id; both browsers compute the same.
import { camoOf, simUnit, statsOf, UNITS } from './sim.js';
import { TUG } from './tug-cards.js';
import { focusKind, tugStats } from './tug-stats.js';
import { eventRules } from './tug-events.js';

const DT = 1 / 60;
export const KEEP_DIRS = ['wall', 'guns', 'spark'];
const dirOf = (team) => (team === 0 ? 1 : -1);
const hqX = (b, team) => (team === 0 ? TUG.hqX : b.w - TUG.hqX);
const set = (b, team, patch) => { b.tug = { ...b.tug, keep: b.tug.keep.map((k, i) => (i === team ? { ...k, ...patch } : k)) }; };
const house = (b, team) => b.units.find((u) => u.id === b.tug.hq[team]);
// the event of the match: how far the works and the wall breaker shoot, how long they pause
const reach = (b, r) => r * (eventRules(b).range ?? 1);
const pause = (b, ticks) => Math.round(ticks * (eventRules(b).rate ?? 1));

/** done: the tick the running build ends (0: none); seal / sealAt: end of the seal and when it is ready again; stun / immune: a hit of a wall breaker;
 *  brk / brkAt: a wall breaker waits for the delivery, and when the next may be ordered; next: tower, arc or salvo ready; aim: a salvo in the air. */
export const keepInit = () => [0, 1].map(() => ({ level: 0, dir: null, done: 0, seal: 0, sealAt: 0, stun: 0, immune: 0, brk: false, brkAt: 0, next: 0, aim: null }));

/** Wall breakers of a side: alive and on their way out of the house. */
export const breakers = (b, team) => b.units.filter((u) => u.team === team && u.card === 'brk' && !u.dead).length + b.tug.out[team].filter((k) => k === 'brk').length;

export function keepCheck(b, team, a) {
  const k = b.tug.keep?.[team], money = b.money[team], K = TUG.keep, B = TUG.breaker;
  if (!k) return 'bad';
  if (a.type === 'keep') {
    if (k.done) return 'building';
    if (k.level >= 4) return 'top';
    if (k.level === 1 ? !KEEP_DIRS.includes(a.dir) : a.dir !== undefined) return 'bad';
    if (b.tug.tier[team] < K.tierNeed[k.level + 1]) return 'keeptier';
    return money < K.price[k.level + 1] ? 'money' : null;
  }
  if (a.type === 'breaker') {
    if (b.tug.keep[1 - team].level < B.need) return 'nokeep';
    if (k.brk) return 'ordered';
    if (breakers(b, team) >= B.alive) return 'brkmax';
    if (b.tick < k.brkAt) return 'brkcool';
    return money < B.price ? 'money' : null;
  }
  if (k.dir !== 'wall' || k.level < 4) return 'noseal';
  return b.tick < k.sealAt ? 'sealcool' : null;
}

export function keepOrder(b, team, a) {
  const k = b.tug.keep[team];
  const pay = (n) => { b.money[team] = Math.round((b.money[team] - n) * 1000) / 1000; };
  if (a.type === 'keep') { pay(TUG.keep.price[k.level + 1]); set(b, team, { done: b.tick + TUG.keep.build, ...(a.dir ? { dir: a.dir } : {}) }); }
  else if (a.type === 'breaker') { pay(TUG.breaker.price); set(b, team, { brk: true }); }
  else set(b, team, { seal: b.tick + TUG.keep.seal.ticks, sealAt: b.tick + TUG.keep.seal.cool });
}

/** At a delivery: the ordered wall breakers go into the row of the house. */
export function keepDeliver(b, team, out) {
  if (!b.tug.keep?.[team].brk) return;
  out.push('brk');
  set(b, team, { brk: false, brkAt: b.tick + TUG.breaker.again });
}

/** How much harder the emplacements of a side hit and how far (0: as they are). */
export function fortBoost(k) {
  if (!k?.level) return { dmg: 1, range: 0 };
  const G = TUG.keep.guns;
  return k.dir === 'guns' && k.level > 1 ? { dmg: G.dmg[k.level], range: k.level > 2 ? G.range : 0 } : { dmg: TUG.keep.dmg, range: 0 };
}
/** The stats key of an emplacement under this boost (tug-stats.js). */
export const fortKey = (key, k) => { const { dmg, range } = fortBoost(k); return dmg === 1 && !range ? key : `${key}*${dmg}*${range}`; };
/** Every emplacement of a side, also one bought later, wears the boost. */
function dress(b, team) {
  const k = b.tug.keep?.[team];
  for (const [key, id] of Object.entries(b.tug.forts[team])) {
    const u = b.units.find((o) => o.id === id), kv = fortKey(key, k);
    if (u && kv !== key) u.kv = kv;
  }
}

/** An emplacement on the roof (bought, or a gift of the double mount). */
export function buildFort(b, team, key) {
  const p = TUG.forts[key];
  const u = simUnit(b, { id: b.nid++, t: key, team, x: hqX(b, team) + dirOf(team) * p.x, y: TUG.ch / 2 + p.y, hpMax: tugStats(statsOf(key), key).hp }, 0.5);
  u.card = key;
  u.safe = true; // on the house: nobody aims at it, nothing hurts it
  u.rz = TUG.roofZ;
  u.a = team === 0 ? 0 : Math.PI;
  b.units.push(u);
  b.tug = { ...b.tug, forts: b.tug.forts.map((f, i) => (i === team ? { ...f, [key]: u.id } : f)) };
  dress(b, team);
}

function finish(b, team, ev) {
  const k = b.tug.keep[team], level = k.level + 1, hp = level === 1 ? TUG.keep.hp.base : TUG.keep.hp[k.dir][level], h = house(b, team);
  set(b, team, { level, done: 0, next: b.tick });
  h.mh += hp; h.hp += hp; // no full repair: both grow by the same
  if (k.dir === 'guns' && level === 2) for (const key of Object.keys(TUG.forts)) if (!b.tug.forts[team][key]) buildFort(b, team, key);
  dress(b, team);
  ev.push({ k: 'keepdone', team, level, dir: k.dir });
}

const liked = (b, team, u) => focusKind(u, UNITS[u.t]) === b.tug.focus?.[team];
/** The enemies of a house that stand within `r` of it, the nearest first; the kind the side has chosen before the others. */
function near(b, team, r, ground, blind) { // blind: an area hit, it also catches what cannot be aimed at
  const x = hqX(b, team), y = TUG.ch / 2, list = [];
  for (const u of b.units) {
    if (u.team === team || u.dead || u.safe || u.born === undefined || u.hp <= 0 || (ground && UNITS[u.t].air) || (!blind && camoOf(b, u))) continue;
    const d = (u.x - x) * (u.x - x) + (u.y - y) * (u.y - y);
    if (d <= r * r) list.push([d, u.id, u, liked(b, team, u) ? 0 : 1]);
  }
  return list.sort((p, q) => p[3] - q[3] || p[0] - q[0] || p[1] - q[1]).map((p) => p[2]);
}

/** Where to drop a salvo: the enemy with the most neighbours. */
function cluster(list, r) {
  let best = null, most = -1;
  for (const u of list) {
    const n = list.reduce((s, o) => s + ((o.x - u.x) * (o.x - u.x) + (o.y - u.y) * (o.y - u.y) <= r * r ? 1 : 0), 0);
    if (n > most || (n === most && u.id < best.id)) { most = n; best = u; }
  }
  return best;
}

/** Before the fight of a tick: where stand those whose step the fortifications rule (slowed by a mast, held by the coil, the wall breakers). */
export function keepBefore(b) {
  if (!b.tug.keep) return null;
  const was = [];
  const masts = [0, 1].map((t) => { const k = b.tug.keep[t]; return k.dir === 'spark' && k.level >= 2 && b.tick >= k.stun; });
  for (const u of b.units) {
    if (u.dead || u.born === undefined) continue;
    const foe = 1 - u.team, slow = masts[foe] && !UNITS[u.t].air && Math.abs(u.x - hqX(b, foe)) <= TUG.keep.mast.range;
    if (u.card === 'brk' || u.held > b.tick || slow) was.push([u, u.x, u.y, slow]);
  }
  return was;
}
export function keepMove(b, was) {
  if (!was) return;
  for (const [u, x, y, slow] of was) {
    if (u.held > b.tick) { u.x = x; u.y = y; u.cd = Math.max(u.cd, (u.held - b.tick) * DT); continue; }
    if (u.card === 'brk') { // it drives on its own up to its range and shoots at nothing but the house (from keepStep)
      const dir = dirOf(u.team), stop = hqX(b, 1 - u.team) - dir * reach(b, TUG.breaker.range);
      const step = tugStats(statsOf(u.t), 'brk').s * (eventRules(b).speed ?? 1) * DT * (slow ? TUG.keep.mast.factor : 1), nx = x + dir * step;
      u.x = (nx - stop) * dir > 0 ? (dir > 0 ? Math.max(x, stop) : Math.min(x, stop)) : nx;
      u.y = y; u.a = u.team === 0 ? 0 : Math.PI; u.vx = (u.x - x) / DT; u.vy = 0; u.cd = 99; u.tg = null;
    } else if (slow) { u.x = x + (u.x - x) * TUG.keep.mast.factor; u.y = y + (u.y - y) * TUG.keep.mast.factor; }
  }
}

/** A hit of a wall breaker: emplacements, towers and special works of that house stand still for a moment. */
function breach(b, team, ev) {
  const k = b.tug.keep[team], B = TUG.breaker;
  if (b.tick < k.immune) return;
  set(b, team, { stun: b.tick + B.stun, immune: b.tick + B.stun + B.immune, aim: null });
  for (const id of Object.values(b.tug.forts[team])) { const u = b.units.find((o) => o.id === id); if (u) u.cd = Math.max(u.cd, B.stun * DT); }
  ev.push({ k: 'breach', team, x: hqX(b, team), y: TUG.ch / 2 });
}

/** The builds, the seals, the wall breakers and every work of the houses; hits go into b.tug.hits and land together with all others. */
export function keepStep(b, ev) {
  if (!b.tug.keep) return;
  const K = TUG.keep, B = TUG.breaker;
  for (const team of [0, 1]) {
    if (b.tug.keep[team].done && b.tick >= b.tug.keep[team].done) finish(b, team, ev);
    if (b.tug.keep[team].seal - K.seal.ticks === b.tick - 1) ev.push({ k: 'keepseal', team });
  }
  for (const u of b.units) {
    if (u.card !== 'brk' || u.dead || u.held > b.tick) continue;
    const foe = 1 - u.team;
    if (Math.abs(hqX(b, foe) - u.x) > reach(b, B.range) + 1) continue; // still on its way
    if (u.shot > b.tick) continue;
    u.shot = b.tick + pause(b, B.every);
    b.tug.hits.push([b.tug.hq[foe], B.damage, `brk${u.team}`]);
    ev.push({ k: 'keepshot', team: u.team, id: u.id, x: hqX(b, foe), y: TUG.ch / 2 });
    breach(b, foe, ev);
  }
  for (const team of [0, 1]) {
    const k = b.tug.keep[team], h = house(b, team), src = `keep${team}`;
    if (k.level < 2) continue;
    if (k.dir === 'wall' && b.tick % 30 === 0 && b.tick <= TUG.overtime && b.tick - (h.ht ?? -1e9) >= K.repair.quiet) h.hp = Math.min(h.mh, h.hp + K.repair.rate[k.level] / 2);
    if (b.tick < k.stun) continue;
    if (k.dir === 'wall' && k.level >= 3 && b.tick % 30 === 0) {
      const list = near(b, team, reach(b, K.towers.range));
      for (let i = 0; i < K.towers.n && list.length; i++) {
        const o = list[Math.min(i, list.length - 1)];
        b.tug.hits.push([o.id, K.towers.dps / 2 / (eventRules(b).rate ?? 1), src]);
        ev.push({ k: 'keeptower', team, tower: i, x: o.x, y: o.y });
      }
    } else if (k.dir === 'spark' && k.level >= 3 && b.tick >= k.next) {
      const W = k.level === 3 ? K.arc : K.coil, list = near(b, team, reach(b, W.range)).slice(0, W.n);
      if (!list.length) continue;
      for (const o of list) {
        b.tug.hits.push([o.id, W.damage, src]);
        if (W.hold && UNITS[o.t].armor && !UNITS[o.t].air) o.held = b.tick + W.hold;
      }
      set(b, team, { next: b.tick + pause(b, W.every) });
      ev.push({ k: 'keeparc', team, level: k.level, pts: list.map((o) => [o.x, o.y]) });
    } else if (k.dir === 'guns' && k.level >= 4) {
      const S = K.salvo, range = reach(b, S.range), radius = S.radius * (eventRules(b).blast ?? 1);
      if (k.aim && b.tick >= k.aim.at) {
        for (const [x, y] of k.aim.pts) for (const o of near(b, team, range + 2 * radius, true, true)) if ((o.x - x) * (o.x - x) + (o.y - y) * (o.y - y) <= radius * radius) b.tug.hits.push([o.id, S.damage, src]);
        ev.push({ k: 'keepsalvo', team, pts: k.aim.pts });
        set(b, team, { aim: null });
      } else if (!k.aim && b.tick >= k.next) {
        const all = near(b, team, range, true), want = all.filter((u) => liked(b, team, u)), c = cluster(want.length ? want : all, radius);
        if (!c) continue;
        const pts = [-1, 0, 1].map((i) => [c.x, c.y + i * S.spread]);
        set(b, team, { aim: { at: b.tick + S.delay, pts }, next: b.tick + pause(b, S.every) });
        ev.push({ k: 'keepaim', team, pts });
      }
    }
  }
}

/** What reaches a house of this hit: the seal stops everything, a wall breaker still gets half through. */
export const sealed = (b, o, amount, src) => (o.hq && b.tug.keep?.[o.team].seal > b.tick ? (String(src).startsWith('brk') ? amount / 2 : 0) : amount);
