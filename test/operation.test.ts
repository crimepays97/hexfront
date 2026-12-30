// @ts-nocheck
// The mode Operation (docs/features/operation.md): its map, what can be bought when, the orders of the squads, and a whole match to its end.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { PLAYABLE_IDS } from '../public/factions.js';
import { cleanMap } from '../public/map-data.js';
import { operationMap, keySpots, GOALS, OP_W, startOf } from '../public/op-map.js';
import { ASSETS } from '../public/map-assets.js';
import { wayLength } from '../public/op-path.js';
import { OP, LAST, GIFTS, FREE, opCards, onSale, newMatch, alive, buy, sell, setFrom, order, setHold, begin, stepMatch, nextPlan, targetAt, autoPlan, goalOfRound, strike, research, researchWhy, priceFor, OP_NO_RESEARCH } from '../public/op.js';

const run = (M, secs) => { for (let i = 0; i < secs * 60 && M.phase === 'fight'; i++) stepMatch(M, []); };
const own = (M, id, team) => { M.b.hz.own[M.keys.findIndex((k) => k.id === id)] = team; };
const spot = (M, key) => M.keys.find((k) => k.key === key);
/** Both sides have a squad that stays where it is, so that a round lasts as long as it may (with one side alone on the field it ends early). */
const guards = (M) => { buy(M, 0, 2, 'ak'); buy(M, 1, 2, 'rek'); for (const t of [0, 1]) setHold(M, t, 2, true); };

describe('the map of the mode Operation', () => {
  it('loses nothing in the check of the editor and has a favourite of each faction', () => {
    for (const a of PLAYABLE_IDS) for (const c of PLAYABLE_IDS) {
      const m = operationMap([a, c]), q = cleanMap(m); expect(q.items.length, `${a} ${c}`).toBe(m.items.length);
      const k = keySpots([a, c]); expect(k.filter((s) => s.fac).map((s) => s.fac).sort()).toEqual([a, c].sort()); for (const s of k) expect(GIFTS[s.key], s.key).toBeTruthy();
    }
  }, 60000);
  it('every goal and key building can be reached from both sides, about equally far', () => {
    const M = newMatch(['aegis', 'krasny'], { bots: [] });
    for (const g of GOALS) { const [w, e] = [0, 1].map((t) => wayLength(M.b, g, 1, startOf(t, 1).x, startOf(t, 1).y)); expect(w, g.id).toBeLessThan(1e5); expect(Math.abs(w - e) / w, g.id).toBeLessThan(0.12); }
    for (const k of M.keys) for (const t of [0, 1]) expect(wayLength(M.b, k.to, 1, startOf(t, 1).x, startOf(t, 1).y), k.id).toBeLessThan(1e5);
    const far = (id, t) => wayLength(M.b, spot(M, id).to, 1, startOf(t, 1).x, startOf(t, 1).y); expect(Math.abs(far('foundry', 0) - far('inn', 1)) / far('foundry', 0)).toBeLessThan(0.12); // the two far prizes are the same risk
  }, 60000);
});

it('the citadel is a monument that cannot fall, with room to pass on every side and statues of armed rulers', () => {
  const M = newMatch(['aegis', 'krasny'], { bots: [] }), n = M.map.items.findIndex((i) => i.a === 'citadel'), i = M.map.items[n], a = ASSETS.citadel; expect([i.x, i.y]).toEqual([OP_W / 2, M.map.h / 2]); expect(M.b.city.find((c) => c.item === n).hp).toBe(Infinity);
  expect(a.w * a.h).toBeGreaterThanOrEqual(6 * ASSETS.kasbah.w * ASSETS.kasbah.h); expect(M.map.items.filter((q) => /^statue[A-Z]/.test(q.a)).length).toBe(12); expect(M.map.items.filter((q) => q.a === 'sabreGate').length).toBe(2);
  for (const [x, y] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) expect(wayLength(M.b, { id: 'side' + x + y, x: i.x + x * (a.w / 2 + 150), y: i.y + y * (a.h / 2 + 250), r: 60 }, 2, startOf(0, 1).x, startOf(0, 1).y)).toBeLessThan(1e4); // a tank gets round it
}, 60000);

describe('planning', () => {
  it('opens the tiers round by round; free units do not ask', () => {
    const M = newMatch(['aegis', 'krasny'], { bots: [] });
    expect(buy(M, 0, 0, 'mas')).toBe('tier'); expect(buy(M, 0, 0, 'kol')).toBe('tier'); expect(buy(M, 0, 0, 'zar')).toBe('faction'); expect(buy(M, 0, 0, 'ak')).toBe(null);
    for (const f of PLAYABLE_IDS) { expect(opCards(f).some((k) => onSale(k, 0)), f).toBe(true); expect(opCards(f).every((k) => onSale(k, LAST)), f).toBe(true); for (const l of Object.values(FREE[f])) for (const k of l) expect(opCards(f), k).toContain(k); }
  });
  it('gives the full price back and never sells more than was bought', () => {
    const M = newMatch(['krasny', 'aegis'], { bots: [] }), m = M.money[0]; expect(buy(M, 0, 1, 'rek')).toBe(null); expect(alive(M, 0, 1).length).toBeGreaterThan(1); expect(M.money[0]).toBeLessThan(m);
    expect(sell(M, 0, 0, 'rek')).toBe('none'); expect(sell(M, 0, 1, 'rek')).toBe(null); expect(M.money[0]).toBe(m); expect(alive(M, 0).length).toBe(0); expect(sell(M, 0, 1, 'rek')).toBe('none');
  });
  it('starts at a logistics centre only while it is held', () => {
    const M = newMatch(['aegis', 'krasny'], { bots: [] }), d = spot(M, 'depot').id; expect(setFrom(M, 0, 0, d)).toBe('bad'); own(M, d, 0); guards(M); begin(M); run(M, 160); expect(M.phase).toBe('result'); nextPlan(M);
    expect(setFrom(M, 0, 0, d)).toBe(null); buy(M, 0, 0, 'ak'); const u = alive(M, 0, 0)[0], k = spot(M, 'depot').to; expect(Math.hypot(u.x - k.x, u.y - k.y)).toBeLessThan(700);
    own(M, d, 1); setHold(M, 0, 0, true); u.x = startOf(0, 0).x; u.y = startOf(0, 0).y; begin(M); run(M, 160); // the squad away from the centre, else it takes it back
    nextPlan(M); expect(M.b.op.squads[0][0].from).toBe(null);
  }, 60000);
  it('refuses a goal in the river and takes a building under the pointer', () => {
    const M = newMatch(['aegis', 'krasny'], { bots: [] }), wet = Object.keys(M.map.layers.water).map(Number).find((k) => !(k in M.map.layers.bridge) && !GOALS.some((g) => Math.hypot(Math.floor(k / 1000) * 100 + 50 - g.x, (k % 1000) * 100 + 50 - g.y) < g.r + 80));
    expect(targetAt(M, Math.floor(wet / 1000) * 100 + 50, (wet % 1000) * 100 + 50)).toBe(null); expect(order(M, 0, 0, null)).toBe('bad'); const k = spot(M, 'hospital').to; expect(targetAt(M, k.x, k.y)).toBe(k);
  });
});

describe('the round', () => {
  it('one new goal for all squads together, holding is free; a holding squad stays', () => {
    const M = newMatch(['aegis', 'krasny'], { bots: [] }); buy(M, 0, 0, 'ak'); buy(M, 0, 1, 'ak'); begin(M); const [a] = alive(M, 0, 0), [c] = alive(M, 0, 1); setHold(M, 0, 0, true); const x = a.x; run(M, 6);
    expect(Math.abs(a.x - x)).toBeLessThan(40); expect(c.x).toBeGreaterThan(x + 200); setHold(M, 0, 0, false); run(M, 5); expect(a.x).toBeGreaterThan(x + 150);
    expect(order(M, 0, 0, spot(M, 'hospital').to)).toBe(null); expect(order(M, 0, 1, spot(M, 'police').to)).toBe('turns');
  }, 60000);
  it('units do not expire: they live longer than the 140 s of the other modes and into the next round', () => {
    const M = newMatch(['aegis', 'krasny'], { bots: [] }); guards(M); const [u] = alive(M, 0, 2); begin(M); run(M, 160); expect(M.phase).toBe('result'); nextPlan(M); begin(M); run(M, 30); expect(alive(M, 0, 2)).toContain(u); expect(M.b.tick).toBeGreaterThan(175 * 60);
  }, 60000);
  it('the side that is behind goes round the citadel to an enemy it cannot see; a squad on hold and one with another goal stay', () => {
    const go = (hold, to) => { const M = newMatch(['aegis', 'krasny'], { bots: [] }), g = GOALS[LAST]; M.round = LAST; buy(M, 0, 0, 'ak'); buy(M, 1, 0, 'rek'); order(M, 0, 0, to?.(M) ?? g); order(M, 1, 0, g); setHold(M, 1, 0, true); if (hold) setHold(M, 0, 0, true); const [a] = alive(M, 0, 0); a.x = g.x - 800; a.y = g.y; alive(M, 1, 0).forEach((u, i) => { u.x = g.x + 800; u.y = g.y + i * 30; }); begin(M); const l = M.b.op.squads[0][0]; let hunted = false, x = a.x, south = 0; for (let i = 0; i < 40 * 60 && M.phase === 'fight' && !a.dead; i++) { stepMatch(M, []); hunted ||= !!l.hunt; x = Math.max(x, a.x); south = Math.max(south, a.y - g.y); } return { hunted, south, x: x - g.x }; };
    const free = go(false); expect(free.hunted).toBe(true); expect(free.x).toBeGreaterThan(-300); expect(free.south).toBeGreaterThan(450); const held = go(true); expect(held.hunted).toBe(false); expect(held.x).toBeLessThan(-700); expect(go(false, (M) => spot(M, 'hospital').to).hunted).toBe(false);
  }, 60000);
  it('a strike costs money of the round and there is one', () => {
    const M = newMatch(['aegis', 'krasny'], { bots: [] }); expect(strike(M, 0, 'strike', OP_W / 2, 1550)).toBe('phase'); buy(M, 0, 0, 'ak'); buy(M, 1, 0, 'rek'); begin(M); const m = M.money[0]; expect(strike(M, 0, 'strike', OP_W / 2, 1550)).toBe(null); expect(M.money[0]).toBeLessThan(m); expect(strike(M, 0, 'strike', OP_W / 2, 1550)).toBe('used');
  });
  it('nobody comes: no winner, no reserve', () => {
    const M = newMatch(['aegis', 'krasny'], { bots: [] }); begin(M); run(M, 160); expect(M.phase).toBe('result'); expect(M.result.winner).toBe(null); expect(M.wins).toEqual([0, 0]);
  });
});

describe('research in the head quarters', () => {
  it('is paid from the budget, only while planning, and keeps to the tree', () => {
    const M = newMatch(['aegis', 'krasny'], { bots: [] }); const had = M.money[0];
    expect(research(M, 0, 'javblock')).toBe('req'); expect(research(M, 0, 'napalm')).toBe('faction'); expect(research(M, 0, 'fabrik')).toBe('off');
    expect(research(M, 0, 'combat')).toBe(null); expect(M.money[0]).toBe(had - 250000); expect(M.b.research[0].combat).toBe(true); expect(M.b.research[1].combat).toBeUndefined(); expect(research(M, 0, 'combat')).toBe('built');
    guards(M); begin(M); expect(research(M, 0, 'lazarett')).toBe('phase'); run(M, OP.secs[0] + 5); nextPlan(M); expect(M.res[0].combat).toBe(true);
  }, 60000);
  it('a precondition without effect counts as met, the other top of a fork stays shut', () => {
    const M = newMatch(['aegis', 'krasny'], { bots: [] }); M.money[0] = 1e7; expect(OP_NO_RESEARCH.has('liefer')).toBe(true);
    expect(research(M, 0, 'stahl')).toBe(null); expect(researchWhy(M, 0, 'luftkampf')).toBe('req'); research(M, 0, 'combat'); research(M, 0, 'javblock'); expect(researchWhy(M, 0, 'luftkampf')).toBe('fork');
  }, 60000);
  it('reaches the men: health, three recruits to a card, cheaper cards', () => {
    const M = newMatch(['krasny', 'freedom'], { bots: [] }); M.money.fill(1e7);
    research(M, 0, 'wehr'); const n = alive(M, 0).length; buy(M, 0, 0, 'rek'); expect(alive(M, 0).length).toBe(n + 3);
    const was = priceFor(M, 1, 'gue'); research(M, 1, 'recruit'); expect(priceFor(M, 1, 'gue')).toBeLessThan(was);
    buy(M, 1, 0, 'gue'); research(M, 1, 'schule'); research(M, 1, 'kav'); expect(research(M, 1, 'volk')).toBe(null); const u = alive(M, 1, 0)[0], hp = u.mh; begin(M); run(M, 1); expect(u.mh).toBeGreaterThan(hp);
  }, 60000);
});

it('a whole match of the computer against itself comes to an end, with fog until the last round', () => {
  const M = newMatch(['cartel', 'freedom'], { seed: 5, bots: [0, 1] }); let n = 0;
  while (M.phase !== 'over' && n++ < 10) { expect(goalOfRound(M)).toBe(GOALS[M.round]); begin(M); expect(M.b.gnss[0]).toBe(M.round === LAST); run(M, OP.secs[M.round] + 5); if (M.phase === 'result') nextPlan(M); expect(M.b.units.every((u) => u.dead || u.home || (u.x >= -50 && u.x <= M.map.w + 50 && u.y >= -50 && u.y <= M.map.h + 50))).toBe(true); }
  expect(M.phase).toBe('over'); expect(M.round).toBe(LAST); expect(typeof autoPlan).toBe('function');
}, 120000);

it('is offered on live too, only against the computer', () => {
  const s = readFileSync('public/start.js', 'utf8'); expect(s).toMatch(/key: 'operation'[^}]*bot: true/); expect(s).not.toMatch(/key: 'operation'[^}]*test: true/); expect(s).toContain("m.test && !(el.dataset.test === '1' && (go === 'bot' || !m.bot))"); expect(s).toContain("el.dataset.test = me?.cheats ? '1' : ''");
});
