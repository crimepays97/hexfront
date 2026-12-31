// @ts-nocheck - plain JS modules
// The time limit of the rules per picture (rt-session.js `budget`, V789): a browser too slow for the battle falls behind the clock instead of freezing,
// and it must play the very same match: the same ticks in the same order, the same events, the same sums, only spread over more calls.
import { describe, expect, it } from "vitest";
// @ts-ignore
import { createSession, MAX_STEPS } from "../public/rt-session.js";
// @ts-ignore
import * as rules from "../public/rt.js";
// @ts-ignore
import { mulberry32 } from "../public/sim.js";
// @ts-ignore
import { tugSum } from "../public/tug-sum.js";
// @ts-ignore
import { newTugMatch } from "../public/tug-match.js";
// @ts-ignore
import { TUG_LOADOUT } from "../public/tug-cards.js";

const { createRt, rtAdvance } = rules as any;
const LOADOUTS = [TUG_LOADOUT, TUG_LOADOUT], START = 10_000, LEAD = 3;
const msOf = (tick: number) => START + (tick * 1000) / 60;
const state = (seed: number, over: any = {}) => ({ ph: "play", seat: 0, seed, startAt: START, now: START, log: [], names: ["a", "b"], bots: [false, false], online: [true, true], winner: null, endTick: 0, tug: { v2: false, loadouts: LOADOUTS }, ...over });

/** A browser with this limit of time; the orders reach it late now and then, as in test/tug-sync.test.ts. Returns the session, the most ticks of one call and the spawns it showed. */
function play(seed: number, log: any[], end: number, budget: number) {
  let now = START;
  const s = createSession(() => now), rnd = mulberry32(seed + 7), queue: { at: number; e: any }[] = [], spawns: number[] = [];
  let at = 0, most = 0, calls = 0;
  for (const e of log) { at = Math.max(at, e.tick - LEAD + 20 + Math.floor(rnd() * 60)); queue.push({ at, e }); }
  s.budget = budget; s.setState(state(seed));
  const step = () => { s.catchUp(); const before = s.b.tick, ev: any[] = []; s.advance(ev); most = Math.max(most, s.b.tick - before); calls++; for (const x of ev) if (x.k === "spawn") spawns.push(x.u.id); };
  for (let tick = 0; tick < end; tick += 6) { now = msOf(tick); while (queue.length && queue[0].at <= tick) s.push(queue.shift()!.e); step(); }
  queue.length = 0; s.setState(state(seed, { ph: "over", endTick: end - 1, log }));
  for (let i = 0; i < 20_000 && (s.late !== null || s.b.tick < end) && !s.b.over; i++) step();
  return { s, most, calls, spawns };
}

describe("rules per picture with a limit of time", () => {
  it("plays the same match as without the limit, one tick a call when there is no time at all", () => {
    const END = 3000, seed = 4, M = newTugMatch({ seed, loadouts: LOADOUTS, bot: [0, 1] });
    while (M.b.tick < END && !M.b.over) M.f.step(M.f, []);
    const log = M.b.log.filter((e: any) => e.tick < END), ref = createRt(seed, { tug: { loadouts: LOADOUTS } }); ref.log = log.map((e: any) => ({ ...e })); rtAdvance(ref, END);
    const free = play(seed, log, END, 0), tight = play(seed, log, END, 1e-9), roomy = play(seed, log, END, 1e9);
    for (const c of [free, tight, roomy]) { expect(c.s.b.tick).toBe(ref.tick); expect(c.s.b.sums).toEqual(ref.sums); expect(tugSum(c.s.b)).toBe(tugSum(ref)); }
    expect(tight.most).toBe(1); // no time: exactly one tick a call, never none (the match would stand still)
    expect(tight.calls).toBeGreaterThan(free.calls);
    expect(roomy.most).toBeLessThanOrEqual(MAX_STEPS);
    expect([...new Set(tight.spawns)].sort((a, b) => a - b)).toEqual([...new Set(free.spawns)].sort((a, b) => a - b)); // every unit appears once in the picture, late or not
    expect(tight.spawns.length).toBe(new Set(tight.spawns).size);
  }, 120_000);
});
