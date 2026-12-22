// duel-sim.js - the duel simulator (Bene 22.12.2026): two armies of free choice, with the faction and the researches of each side, fight in the empty room by the real rules (rt.js, sim.js).
// Pure rules, no DOM and no three: the page (duel-view.js) shows one fight on the stage of unit-stage.js; `Series` plays many fights without a picture for balancing.
import { createRt, rtStep, spawnOf, RT } from './rt.js';
import { REK, UNIT_CARDS, FORT_CARDS, unitOpen, unitPrice, unitChips, unitScrap, cardPrice } from './rt-cards.js';
import { nodesOf } from './research-tree.js';
import { simUnit, statsFor, UNITS, BODY } from './sim.js';

export const DUEL = { perCard: 30, perTeam: 80, limit: 180, gap: 1500, gapMin: 300, gapMax: 4000, runs: 20 }; // most of one card and of all cards a side; time limit in seconds; distance of the front rows (all chosen by the AI)
export const DUEL_FORTS = FORT_CARDS.filter((k) => UNITS[k].d > 0);
/** The cards a side may field: its faction's, or without a faction all of them. AURORA has no army yet. */
export const duelCards = (fac) => [...UNIT_CARDS.filter((k) => !fac || unitOpen(k, fac)), ...DUEL_FORTS];
/** Researches that change nothing in a fight in an empty room (income, oil, chips, tunnels, unlocking cards): they can be switched on, because others need them. */
export const NO_EFFECT = new Set(['fabrik', 'schmier', 'erpresserring', 'konto', 'junta', 'opec', 'stuetz', 'recycling']);
/** ... and these only make cards cheaper: they change the costs shown. */
export const COST_ONLY = new Set(['liefer', 'recruit']);
export const duelNodes = (fac) => nodesOf(fac).filter((n) => !n.hide);
/** Switches a research on (with everything it needs; the other top of a fork goes off) or off (with everything that needs it). Returns a new set of keys as an object: only what a real match allows. */
export function toggleResearch(res, key, fac) {
  const nodes = duelNodes(fac), of = (k) => nodes.find((n) => n.k === k), out = { ...res };
  const off = (k) => { if (!out[k]) return; delete out[k]; for (const n of nodes) if (n.req.includes(k)) off(n.k); };
  const on = (k) => { const n = of(k); if (!n || out[k]) return; for (const r of n.req) on(r); if (n.fork && fac) for (const o of nodes) if (o.fork === n.fork && o.k !== k) off(o.k); out[k] = true; };
  if (out[key]) off(key); else on(key);
  return out;
}
export const emptySide = (fac = null) => ({ fac, units: {}, res: {} });
export const newSetup = () => ({ gap: DUEL.gap, sides: [emptySide('aegis'), emptySide('krasny')] });
/** Anything (old storage, a pasted text) -> a setup the rules allow. */
export function cleanSetup(s) {
  const d = newSetup();
  if (!s || !Array.isArray(s.sides)) return d;
  const gap = Number.isFinite(+s.gap) ? Math.max(DUEL.gapMin, Math.min(DUEL.gapMax, Math.round(+s.gap / 100) * 100)) : DUEL.gap;
  return { gap, sides: [0, 1].map((i) => {
    const q = s.sides[i] ?? {}, fac = q.fac === null || ['aegis', 'cartel', 'krasny', 'freedom'].includes(q.fac) ? q.fac : d.sides[i].fac, units = {}; let all = 0, res = {};
    for (const k of duelCards(fac)) { const n = Math.min(DUEL.perCard, DUEL.perTeam - all, Math.max(0, Math.floor(+q.units?.[k] || 0))); if (n > 0) { units[k] = n; all += n; } }
    for (const n of duelNodes(fac)) if (q.res?.[n.k] && !res[n.k]) res = toggleResearch(res, n.k, fac);
    return { fac, units, res };
  }) };
}
export const countOf = (side) => Object.values(side.units).reduce((a, n) => a + n, 0);
const priceOf = (k, side) => (UNIT_CARDS.includes(k) ? unitPrice(k, side.fac, side.res) : cardPrice(k));
/** What the army of a side costs: money, chips and scrap, with the discounts of its faction and researches; `res`: the researches themselves. */
export function costOf(side) {
  const c = { money: 0, chips: 0, scrap: 0, res: 0 };
  for (const [k, n] of Object.entries(side.units)) { c.money += n * priceOf(k, side); if (UNIT_CARDS.includes(k)) { c.chips += n * unitChips(k, side.fac, side.res); c.scrap += n * unitScrap(k, side.fac, side.res); } }
  for (const n of duelNodes(side.fac)) if (side.res[n.k]) c.res += n.c;
  return c;
}

/** Puts both armies on the field: the short ranges in front, the long ones behind, emplacements in the first row. swap: side 0 starts on the right (to take out any advantage of a side of the field). */
export function setUp(setup, seed = 1, swap = false) {
  const sides = swap ? [setup.sides[1], setup.sides[0]] : setup.sides, b = createRt(seed, { factions: sides.map((s) => s.fac), city: false, houses: false });
  b.units = []; b.gnss = [true, true]; b.oilLv = [3, 3]; b.airLv = [5, 5]; b.chip = [false, false];
  b.research = sides.map((s) => ({ ...s.res }));
  const men = [];
  for (const team of [0, 1]) {
    const side = sides[team], fwd = team === 0 ? 1 : -1, list = [];
    for (const [k, n] of Object.entries(side.units)) for (let i = 0; i < n; i++) list.push(k);
    const probe = new Map(), look = (k) => { if (!probe.has(k)) { const s = UNIT_CARDS.includes(k) ? spawnOf(k) : { t: k }, u = simUnit(b, { id: 0, ...s, team, x: 0, y: 0 }, 0); u.card = k; probe.set(k, { r: UNITS[u.t].bld ? -1 : statsFor(b, u).r || 1, w: u.t === 'sol' ? 64 : 2 * (BODY[u.t]?.[1] ?? 50) + 50, l: u.t === 'sol' ? 70 : 2 * (BODY[u.t]?.[0] ?? 60) + 60 }); } return probe.get(k); };
    list.sort((a, c) => look(a).r - look(c).r || (a < c ? -1 : a > c ? 1 : 0));
    const rows = []; let row = null;
    for (const k of list) { const m = look(k); if (!row || row.w + m.w > 1300 || Math.abs(m.l - row.l) > 60) rows.push((row = { w: 0, l: 0, ks: [] })); row.ks.push(k); row.w += m.w; row.l = Math.max(row.l, m.l); }
    let back = setup.gap / 2;
    for (const q of rows) {
      let y = RT.h / 2 - q.w / 2; back += q.l / 2;
      for (const k of q.ks) {
        const m = look(k), x = RT.w / 2 - fwd * back; y += m.w / 2;
        const offs = k === 'rek' ? (side.res.wehr ? REK.offWehr : REK.off) : [[0, 0]], cost = priceOf(k, side) / offs.length;
        for (const [ox, oy] of offs) {
          const u = simUnit(b, { id: b.nid++, ...(UNIT_CARDS.includes(k) ? spawnOf(k) : { t: k }), team, x: x + fwd * ox + (b.rng() - 0.5) * 30, y: y + oy + (b.rng() - 0.5) * 30 }, b.rng() * 0.5); // a little disorder: otherwise two equal armies kill each other to the last man in the same instant
          u.card = k; b.units.push(u); men.push({ u, side: swap ? 1 - team : team, k, cost, s: null });
        }
        y += m.w / 2;
      }
      back += q.l / 2;
    }
  }
  return { b, men, swap, over: null, t: 0 };
}
const out = (u) => u.dead || u.home || u.gone;
/** One tick of a fight. When it is decided f.over = { winner: 0 | 1 | null, t: seconds, left: [share of the value that is still alive per side], why }. */
export function duelStep(f, ev = []) {
  const b = f.b;
  for (const t of [0, 1]) { b.money[t] = 9e9; b.oil[t] = 9e5; b.town[t] = 0; }
  rtStep(b, ev);
  if (b.tick % 30 === 0 || f.over) for (const m of f.men) m.s = b.stat[m.u.id] ?? m.s; // rt.js folds the numbers of the dead away after a while
  if (f.over || b.tick % 6) return;
  const on = [0, 0], left = [0, 0], all = [0, 0];
  for (const m of f.men) { all[m.side] += m.cost; if (!m.u.dead) left[m.side] += m.cost * Math.max(0, m.u.hp / m.u.mh); if (!out(m.u)) on[m.side]++; }
  const time = b.tick >= DUEL.limit * 60 || b.over;
  if (on[0] && on[1] && !time) return;
  for (const m of f.men) m.s = b.stat[m.u.id] ?? m.s;
  const share = [0, 1].map((i) => (all[i] ? left[i] / all[i] : 0)), alive = share.map((v) => v > 0);
  f.over = { winner: alive[0] === alive[1] ? null : alive[0] ? 0 : 1, t: b.tick / 60, left: share, value: left, why: time ? 'time' : alive[0] && alive[1] ? 'apart' : 'win' };
}
/** The numbers per side and card: how many stood there, how many live, damage dealt and kills. */
export function tally(f) {
  const t = [{}, {}];
  for (const m of f.men) { const c = (t[m.side][m.k] ??= { n: 0, alive: 0, dmg: 0, kills: 0, cost: 0 }); c.n++; c.cost += m.cost; if (!m.u.dead) c.alive++; c.dmg += m.s?.dmg ?? 0; c.kills += m.s?.kills ?? 0; }
  return t;
}
/** Many fights without a picture. step(ms) computes for about that long and returns whether all are done; every second one with the sides of the field swapped. */
export class Series {
  constructor(setup, runs = DUEL.runs, seed = 100) { this.setup = structuredClone(setup); this.runs = runs; this.seed = seed; this.done = []; this.f = null; }
  step(ms = 12) {
    const end = performance.now() + ms;
    while (this.done.length < this.runs) {
      this.f ??= setUp(this.setup, this.seed + this.done.length, this.done.length % 2 === 1);
      while (!this.f.over) { for (let i = 0; i < 6 && !this.f.over; i++) duelStep(this.f, []); if (performance.now() > end && !this.f.over) return false; }
      this.done.push({ ...this.f.over, tally: tally(this.f) }); this.f = null;
      if (performance.now() > end) break;
    }
    return this.done.length >= this.runs;
  }
  sum() {
    const n = this.done.length, avg = (fn) => (n ? this.done.reduce((a, d) => a + fn(d), 0) / n : 0);
    return { n, wins: [0, 1].map((i) => this.done.filter((d) => d.winner === i).length), draws: this.done.filter((d) => d.winner === null).length, t: avg((d) => d.t), left: [0, 1].map((i) => avg((d) => d.left[i])), value: [0, 1].map((i) => avg((d) => d.value[i])) };
  }
}
