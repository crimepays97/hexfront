// duel-sim.js - the duel simulator (Bene 22.12.2026): two armies of free choice, with the faction and the researches of each side, fight in the empty room by the real rules (rt.js, sim.js).
// Pure rules, no DOM and no three: the page (duel-view.js) shows one fight on the stage of unit-stage.js; `Series` plays many fights without a picture for balancing.
import { createRt, rtApply, rtStep, spawnOf, RT, TACTICS } from './rt.js';
import { REK, WIKI_CARDS, FORT_CARDS, unitOpen, tacOpen, unitPrice, unitChips, unitScrap, cardPrice, priceIn } from './rt-cards.js';
import { nodesOf } from './research-tree.js';
import { ALT_RES } from './squad.js';
import { isTacNew, MINES, TAC_NEW } from './tac-new.js';
import { simUnit, statsFor, UNITS, BODY, EMP, GUNSHIP, NUKE, STRIKE } from './sim.js';

export const DUEL = { perTac: 3, perCard: 30, perTeam: 80, limit: 180, gap: 1500, gapMin: 300, gapMax: 4000, runs: 20 }; // most of one card and of all cards a side; time limit in seconds; distance of the front rows (all chosen by the AI)
export const DUEL_FORTS = FORT_CARDS.filter((k) => UNITS[k].d > 0);
/** The cards a side may field: its faction's, or without a faction all of them. AURORA has no army yet. */
export const duelCards = (fac) => [...WIKI_CARDS.filter((k) => !fac || unitOpen(k, fac)), ...DUEL_FORTS];
/** Researches that change nothing in a fight in an empty room (income, oil, chips, tunnels, unlocking cards): they can be switched on, because others need them. */
export const NO_EFFECT = new Set(['fabrik', 'schmier', 'erpresserring', 'konto', 'junta', 'opec', 'gazprom', 'stuetz']); // not 'recycling': a wreck then holds more scrap, so a Rebel stays at it longer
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
export const emptySide = (fac = null) => ({ fac, units: {}, res: {}, tac: {} });
export const newSetup = () => ({ gap: DUEL.gap, sides: [emptySide('aegis'), emptySide('krasny')] });
/** Anything (old storage, a pasted text) -> a setup the rules allow. */
export function cleanSetup(s) {
  const d = newSetup();
  if (!s || !Array.isArray(s.sides)) return d;
  const gap = Number.isFinite(+s.gap) ? Math.max(DUEL.gapMin, Math.min(DUEL.gapMax, Math.round(+s.gap / 100) * 100)) : DUEL.gap;
  return { gap, sides: [0, 1].map((i) => {
    const q = s.sides[i] ?? {}, fac = q.fac === null || ['aegis', 'cartel', 'krasny', 'freedom'].includes(q.fac) ? q.fac : d.sides[i].fac, units = {}, tac = {}; let all = 0, res = {};
    for (const k of duelCards(fac)) { const n = Math.min(DUEL.perCard, DUEL.perTeam - all, Math.max(0, Math.floor(+q.units?.[k] || 0))); if (n > 0) { units[k] = n; all += n; } }
    for (const n of duelNodes(fac)) if (q.res?.[n.k] && !res[n.k]) res = toggleResearch(res, n.k, fac);
    for (const k of duelTacs(fac)) { const n = Math.min(tacMax(k), Math.max(0, Math.floor(+q.tac?.[k] || 0))); if (n) tac[k] = n; }
    return { fac, units, res, tac };
  }) };
}
export const countOf = (side) => Object.values(side.units).reduce((a, n) => a + n, 0);
/** The strikes a side may call in, and how many of one (the atom bomb: one per match, as in the real rules). */
export const duelTacs = (fac) => TACTICS.filter((k) => tacOpen(k, fac) && k !== 'para' && k !== 'recon'); // the scan does nothing without fog, and the men of a drop belong to neither army
export const tacMax = (k) => (k === 'nuke' ? 1 : DUEL.perTac);
/** How often a side calls in tactical strikes. */
export const tacsOf = (side) => Object.values(side.tac ?? {}).reduce((a, n) => a + n, 0);
/** A duel can start: both sides bring units or strikes, and at least one of them units. */
export const canStart = (setup) => setup.sides.every((s) => countOf(s) + tacsOf(s) > 0) && setup.sides.some((s) => countOf(s) > 0);
export const priceOf = (k, side) => (WIKI_CARDS.includes(k) ? unitPrice(k, side.fac, { ...side.res, ...ALT_RES }) : priceIn(k, true)); // unit prices as in "Classic Alternativ"
/** What the army of a side costs: money, chips and scrap, with the discounts of its faction and researches; `res`: the researches themselves. */
export function costOf(side) {
  const c = { money: 0, chips: 0, scrap: 0, res: 0, tac: 0 };
  for (const [k, n] of Object.entries(side.units)) { c.money += n * priceOf(k, side); if (WIKI_CARDS.includes(k)) { c.chips += n * unitChips(k, side.fac, { ...side.res, ...ALT_RES }); c.scrap += n * unitScrap(k, side.fac, { ...side.res, ...ALT_RES }); } }
  for (const n of duelNodes(side.fac)) if (side.res[n.k]) c.res += n.c;
  for (const [k, n] of Object.entries(side.tac ?? {})) for (let i = 0; i < n; i++) c.tac += Math.round(priceIn(k, true) * (k === 'gunship' ? RT.tacGrow ** i : 1)); // as tacPrice in rt.js
  return c;
}

/** Puts both armies on the field: the short ranges in front, the long ones behind, emplacements in the first row. swap: side 0 starts on the right (to take out any advantage of a side of the field). */
export function setUp(setup, seed = 1, swap = false) {
  const sides = swap ? [setup.sides[1], setup.sides[0]] : setup.sides, b = createRt(seed, { factions: sides.map((s) => s.fac), city: false, houses: false });
  b.units = []; b.gnss = [true, true]; b.oilLv = [3, 3]; b.airLv = [5, 5]; b.chip = [false, false];
  b.research = sides.map((s) => ({ ...s.res, ...ALT_RES })); // damage of weapons and emplacements as in the new "Classic", like the prices
  const men = []; let card = 0;
  for (const team of [0, 1]) {
    const side = sides[team], fwd = team === 0 ? 1 : -1, list = [];
    for (const [k, n] of Object.entries(side.units)) for (let i = 0; i < n; i++) list.push(k);
    const probe = new Map(), look = (k) => { if (!probe.has(k)) { const s = WIKI_CARDS.includes(k) ? spawnOf(k) : { t: k }, u = simUnit(b, { id: 0, ...s, team, x: 0, y: 0 }, 0); u.card = k; probe.set(k, { r: UNITS[u.t].bld ? -1 : statsFor(b, u).r || 1, w: u.t === 'sol' ? 64 : 2 * (BODY[u.t]?.[1] ?? 50) + 50, l: u.t === 'sol' ? 70 : 2 * (BODY[u.t]?.[0] ?? 60) + 60 }); } return probe.get(k); };
    list.sort((a, c) => look(a).r - look(c).r || (a < c ? -1 : a > c ? 1 : 0));
    const rows = []; let row = null;
    for (const k of list) { const m = look(k); if (!row || row.w + m.w > 1300 || Math.abs(m.l - row.l) > 60) rows.push((row = { w: 0, l: 0, ks: [] })); row.ks.push(k); row.w += m.w; row.l = Math.max(row.l, m.l); }
    let back = setup.gap / 2;
    for (const q of rows) {
      let y = RT.h / 2 - q.w / 2; back += q.l / 2;
      for (const k of q.ks) {
        const m = look(k), x = RT.w / 2 - fwd * back; y += m.w / 2;
        card++; const offs = k === 'rek' ? (side.res.wehr ? REK.offWehr : REK.off) : [[0, 0]], cost = priceOf(k, side) / offs.length;
        for (const [ox, oy] of offs) {
          const u = simUnit(b, { id: b.nid++, ...(WIKI_CARDS.includes(k) ? spawnOf(k) : { t: k }), team, x: x + fwd * ox + (b.rng() - 0.5) * 30, y: y + oy + (b.rng() - 0.5) * 30 }, b.rng() * 0.5); // a little disorder: otherwise two equal armies kill each other to the last man in the same instant
          u.card = k; b.units.push(u); men.push({ u, side: swap ? 1 - team : team, k, cost, card, s: null });
        }
        y += m.w / 2;
      }
      back += q.l / 2;
    }
  }
  return { b, men, swap, over: null, t: 0, tac: sides.map((s) => ({ left: { ...s.tac }, used: {} })), seen: new Map(), cost: new Map(men.map((m) => [m.u.id, m.cost])) };
}
/** Takes one unit out of a fight, with the men it was ordered with (a squad is one card); the others stay where they are. Returns { side, k } of the card, or null. */
export function takeOut(f, id) {
  const m = f.men.find((q) => q.u.id === id); if (!m) return null;
  const gone = new Set(f.men.filter((q) => q.card === m.card).map((q) => q.u.id));
  f.men = f.men.filter((q) => !gone.has(q.u.id)); f.b.units = f.b.units.filter((u) => !gone.has(u.id));
  return { side: m.side, k: m.k };
}
const near = (a, x, y) => Math.hypot(a.x - x, a.y - y);
/** The gunship's gunner: fires each gun as soon as it is ready at the place where its shells hurt the most of `foes`. */
export function gunner(b, team, foes, cost = () => 1) {
  const g = b.gunships.find((s) => s.team === team && b.tick >= s.tick && b.tick < s.until);
  if (!g || !foes.length) return;
  GUNSHIP.guns.forEach((gun, i) => {
    if (b.tick < g.next[i]) return;
    const r = gun.r + gun.spread; let best = null, top = -1;
    for (const q of foes) { let v = 0; for (const o of foes) if (near(o, q.x, q.y) <= r) v += cost(o); if (v > top) { top = v; best = q; } }
    rtApply(b, team, { type: 'shot', gun: i, x: best.x, y: best.y });
  });
}
const LEAD = { strike: (STRIKE.from + STRIKE.to) / 2, emp: EMP.delay, nuke: NUKE.delay, drive: 5, mines: MINES.arm + 2 };
/** The simulated player calls in the strikes of a side: every half second it looks where a ready one pays most (the cost of the enemies hit, for the atom bomb less that of its own
 *  losses), leading marching units. The real cooldowns hold. The AI's choices: from 1 s on, a bomb that would cost more than it brings waits until 10 s. */
function tactician(f) {
  const b = f.b, cost = (u) => f.cost.get(u.id) ?? 0;
  for (const team of [0, 1]) {
    const T = f.tac[team], foes = b.units.filter((u) => u.team !== team && !out(u));
    gunner(b, team, foes, cost);
    if (b.tick < 60 || b.tick % 30 || !foes.length) continue;
    const at = (u, s, cap = 400) => { const p = f.seen.get(u.id), m = p ? Math.min(1, cap / Math.max(1, near(u, p.x, p.y) * 2 * s)) * 2 * s : 0; return { u, x: u.x + (p ? (u.x - p.x) * m : 0), y: u.y + (p ? (u.y - p.y) * m : 0) }; };
    for (const k of Object.keys(T.left)) {
      let a = { type: k };
      if (k !== 'gunship') {
        const E = foes.map((u) => at(u, LEAD[k], k === 'strike' ? 900 : 400)), // the air strike takes its time: marching units get further in that time
           own = k === 'nuke' ? b.units.filter((u) => u.team === team && !out(u)).map((u) => at(u, LEAD[k])) : [], fwd = team === 0 ? 1 : -1, step = Math.ceil(E.length / 40);
        const hit = (q, x, y) => { const d = near(q, x, y); return k === 'nuke' ? d <= NUKE.r || (q.u.hp <= NUKE.wave.dmg && d <= NUKE.wave.r) : d <= (k === 'emp' ? EMP.r : isTacNew(k) ? TAC_NEW[k].r : STRIKE.r); };
        let top = -Infinity;
        for (let i = 0; i < E.length; i += step) for (const off of k === 'nuke' ? [0, 800, 1800, 3000, 4000] : [0]) {
          const x = Math.max(0, Math.min(b.w, E[i].x + fwd * off)), y = E[i].y; let v = 0;
          for (const q of E) if (hit(q, x, y)) v += cost(q.u); for (const q of own) if (hit(q, x, y)) v -= cost(q.u);
          if (v > top) { top = v; a = { type: k, x: Math.round(x), y: Math.round(y) }; }
        }
        if (top <= 0 && b.tick < 600) continue;
      }
      if (rtApply(b, team, a) !== null) continue; // still recharging
      T.used[k] = (T.used[k] ?? 0) + 1; if (--T.left[k] <= 0) delete T.left[k];
    }
  }
  if (b.tick % 30 === 0) { f.seen.clear(); for (const u of b.units) f.seen.set(u.id, { x: u.x, y: u.y }); }
}
/** Something of this team is still on its way to the enemy. */
const inAir = (b, team) => b.tacs?.some((t) => t.team === team && t.key === 'drive' && b.tick - t.tick < 900) || b.nukes.some((n) => n.team === team && b.tick - n.tick < (NUKE.delay + (NUKE.wave.r - NUKE.r) / NUKE.wave.speed + 0.1) * 60) || b.strikes.some((s) => s.team === team && b.tick - s.tick < (STRIKE.to + 0.1) * 60) || b.gunships.some((g) => g.team === team && b.tick < g.until);
const out = (u) => u.dead || u.home || u.gone;
/** One tick of a fight. When it is decided f.over = { winner: 0 | 1 | null, t: seconds, left: [share of the value that is still alive per side], why }. */
export function duelStep(f, ev = []) {
  const b = f.b;
  for (const t of [0, 1]) { b.money[t] = 9e9; b.oil[t] = 9e5; b.town[t] = 0; }
  if (!f.over) tactician(f);
  rtStep(b, ev);
  if (b.tick % 30 === 0 || f.over) for (const m of f.men) m.s = b.stat[m.u.id] ?? m.s; // rt.js folds the numbers of the dead away after a while
  if (f.over || b.tick % 6) return;
  const on = [0, 0], left = [0, 0], all = [0, 0];
  for (const m of f.men) { all[m.side] += m.cost; if (!m.u.dead) left[m.side] += m.cost * Math.max(0, m.u.hp / m.u.mh); if (!out(m.u)) on[m.side]++; }
  const time = (b.tick >= DUEL.limit * 60 && !f.sand) || b.over; // sand: a map of the editor runs until one side is gone
  const teamOf = (i) => (f.swap ? 1 - i : i), bare = [0, 1].map((i) => !f.men.some((m) => m.side === i)); // bare: a side that only calls in strikes
  const goes = [0, 1].map((i) => on[i] > 0 || inAir(b, teamOf(i)) || (bare[i] && Object.keys(f.tac[teamOf(i)].left).length > 0));
  if (goes[0] && goes[1] && on[0] + on[1] > 0 && !time) return;
  for (const m of f.men) m.s = b.stat[m.u.id] ?? m.s;
  const share = [0, 1].map((i) => (all[i] ? left[i] / all[i] : 0)), alive = share.map((v, i) => (bare[i] ? !(left[1 - i] > 0) : v > 0));
  f.over = { winner: alive[0] === alive[1] ? null : alive[0] ? 0 : 1, t: b.tick / 60, left: share, value: left, why: time ? 'time' : alive[0] && alive[1] ? 'apart' : 'win' };
}
/** The numbers per side and card: how many stood there, how many live, damage dealt and kills. */
export function tally(f) {
  const t = [{}, {}];
  for (const m of f.men) { const c = (t[m.side][m.k] ??= { n: 0, alive: 0, dmg: 0, kills: 0, cost: 0 }); c.n++; c.cost += m.cost; if (!m.u.dead) c.alive++; c.dmg += m.s?.dmg ?? 0; c.kills += m.s?.kills ?? 0; }
  f.tac.forEach((T, team) => { for (const [k, n] of Object.entries(T.used)) { const s = f.b.stat[k + team]; t[f.swap ? 1 - team : team][k] = { n, alive: 0, dmg: s?.dmg ?? 0, kills: s?.kills ?? 0, cost: 0, tac: 1 }; } });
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
